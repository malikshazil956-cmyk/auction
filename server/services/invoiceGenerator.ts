import crypto from 'crypto';
import { queryOne, run, transaction } from '../db/index';
import { recordDepositTransaction, releaseBidHold } from './depositLedger';
import { createAuditLog } from './audit';

export interface GenerateInvoiceParams {
  bidRequestId: string;
  destinationPort: string;
  shippingType: 'RORO' | 'Container';
  dueDateDays?: number;
  applyDepositJpy?: number;
  actorId: string;
  actorEmail?: string;
  actorRole?: string;
}

export async function generateInvoiceForWonLot(params: GenerateInvoiceParams): Promise<string> {
  return await transaction(async () => {
    // 1. Fetch bid request and lot
    const bid = await queryOne<{
      id: string;
      lot_id: string;
      client_id: string;
      status: string;
      hammer_price_jpy: number | null;
      deposit_hold_amount_jpy: number;
    }>(
      `SELECT id, lot_id, client_id, status, hammer_price_jpy, deposit_hold_amount_jpy 
       FROM bid_requests WHERE id = ?`,
      [params.bidRequestId]
    );

    if (!bid) {
      throw new Error('Bid request not found');
    }

    if (bid.status !== 'won') {
      throw new Error(`Cannot generate invoice: Bid request status is '${bid.status}', must be 'won'.`);
    }

    if (!bid.hammer_price_jpy || bid.hammer_price_jpy <= 0) {
      throw new Error('Cannot generate invoice: Winning hammer price has not been recorded.');
    }

    // Check if invoice already exists for this bid request
    const existingInvoice = await queryOne<{ id: string; invoice_number: string }>(
      'SELECT id, invoice_number FROM invoices WHERE bid_request_id = ?',
      [bid.id]
    );
    if (existingInvoice) {
      throw new Error(`Invoice already issued for this won lot: ${existingInvoice.invoice_number}`);
    }

    // 2. Fetch lot details
    const lot = await queryOne<{
      id: string;
      lot_number: string;
      auction_house: string;
      make: string;
      model: string;
      year: number;
      chassis_code: string;
    }>('SELECT id, lot_number, auction_house, make, model, year, chassis_code FROM auction_lots WHERE id = ?', [bid.lot_id]);

    if (!lot) {
      throw new Error('Auction lot record not found');
    }

    // 3. Fetch client custom commission or default fees
    const client = await queryOne<{ custom_commission_jpy: number | null }>(
      'SELECT custom_commission_jpy FROM users WHERE id = ?',
      [bid.client_id]
    );

    const feeSettingRow = await queryOne<{ value_json: string }>(
      "SELECT value_json FROM system_settings WHERE key = 'fees_config'"
    );
    const feesConfig = feeSettingRow ? JSON.parse(feeSettingRow.value_json) : {};

    const commission = client?.custom_commission_jpy || feesConfig.default_commission_jpy || 85000;
    const inlandTransport = feesConfig.inland_transport_base_jpy || 25000;
    const exportDereg = feesConfig.export_deregistration_jpy || 35000;
    
    // Find port freight
    const portObj = (feesConfig.ports || []).find((p: any) => p.port.toLowerCase() === params.destinationPort.toLowerCase());
    const freight = params.shippingType === 'Container'
      ? (portObj?.base_freight_container_jpy || 220000)
      : (portObj?.base_freight_roro_jpy || 120000);

    // 4. Fetch company bank details snapshot
    const bankRow = await queryOne<{ value_json: string }>(
      "SELECT value_json FROM system_settings WHERE key = 'company_bank_details'"
    );
    const bankSnapshot = bankRow ? bankRow.value_json : '{}';

    // 5. Construct line items
    const lineItems = [
      {
        description: `Vehicle Hammer Price: ${lot.year} ${lot.make} ${lot.model} (Lot #${lot.lot_number}, Chassis: ${lot.chassis_code})`,
        amount_jpy: bid.hammer_price_jpy
      },
      {
        description: `Company Export Service & Auction Commission`,
        amount_jpy: commission
      },
      {
        description: `Inland Transportation from ${lot.auction_house} to Port`,
        amount_jpy: inlandTransport
      },
      {
        description: `Export Deregistration, Custom Clearance & Documentation`,
        amount_jpy: exportDereg
      },
      {
        description: `Ocean Freight (${params.shippingType} to ${params.destinationPort})`,
        amount_jpy: freight
      }
    ];

    const subtotalJpy = lineItems.reduce((acc, item) => acc + item.amount_jpy, 0);

    // Apply deposit if requested or available
    let depositApplied = 0;
    if (params.applyDepositJpy && params.applyDepositJpy > 0) {
      depositApplied = Math.min(params.applyDepositJpy, subtotalJpy);
    } else if (bid.deposit_hold_amount_jpy > 0) {
      depositApplied = Math.min(bid.deposit_hold_amount_jpy, subtotalJpy);
    }

    const amountDueJpy = subtotalJpy - depositApplied;

    const invoiceId = crypto.randomUUID();
    const invoiceNumYear = new Date().getFullYear();
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    const invoiceNumber = `INV-${invoiceNumYear}-${randomSuffix}`;

    const now = new Date();
    const dueDate = new Date(now.getTime() + (params.dueDateDays || 5) * 24 * 60 * 60 * 1000);

    await run(
      `INSERT INTO invoices (
        id, invoice_number, client_id, bid_request_id, lot_id, status, subtotal_jpy,
        deposit_applied_jpy, amount_due_jpy, currency, due_date, line_items_json,
        company_bank_details_snapshot, issued_at, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, 'issued', ?, ?, ?, 'JPY', ?, ?, ?, ?, ?, ?)`,
      [
        invoiceId,
        invoiceNumber,
        bid.client_id,
        bid.id,
        lot.id,
        subtotalJpy,
        depositApplied,
        amountDueJpy,
        dueDate.toISOString().split('T')[0],
        JSON.stringify(lineItems),
        bankSnapshot,
        now.toISOString(),
        now.toISOString(),
        now.toISOString()
      ]
    );

    // If deposit was applied, record deduction in deposit ledger and release hold
    if (depositApplied > 0) {
      await recordDepositTransaction({
        clientId: bid.client_id,
        type: 'deduction_applied',
        amountJpy: depositApplied,
        referenceNumber: `APPLIED-TO-${invoiceNumber}`,
        notes: `Deposit applied to invoice ${invoiceNumber} for won lot ${lot.lot_number}`,
        actorId: params.actorId,
        actorEmail: params.actorEmail,
        actorRole: params.actorRole,
        autoVerify: true
      });
    }

    // Release any remaining hold on the bid request
    await releaseBidHold(bid.id);

    // Create corresponding shipment record in 'pending_booking' status
    const shipmentId = crypto.randomUUID();
    await run(
      `INSERT INTO shipments (
        id, client_id, lot_id, invoice_id, shipping_type, destination_port, destination_country,
        status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'International', 'pending_booking', ?, ?)`,
      [
        shipmentId,
        bid.client_id,
        lot.id,
        invoiceId,
        params.shippingType,
        params.destinationPort,
        now.toISOString(),
        now.toISOString()
      ]
    );

    await createAuditLog({
      actor_id: params.actorId,
      actor_email: params.actorEmail,
      actor_role: params.actorRole,
      action: 'invoice.create',
      target_type: 'invoice',
      target_id: invoiceId,
      details: {
        invoiceNumber,
        clientId: bid.client_id,
        subtotalJpy,
        depositApplied,
        amountDueJpy
      }
    });

    return invoiceId;
  });
}
