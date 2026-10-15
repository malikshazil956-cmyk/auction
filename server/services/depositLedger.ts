import crypto from 'crypto';
import { query, queryOne, run, transaction } from '../db/index';
import { createAuditLog } from './audit';

export interface ClientBalanceSummary {
  verifiedBalanceJpy: number;
  pendingDepositsJpy: number;
  activeHoldsJpy: number;
  availableBalanceJpy: number;
  requiredDepositJpy: number;
  isEligibleForBidding: boolean;
}

export async function getClientBalanceSummary(clientId: string): Promise<ClientBalanceSummary> {
  const user = await queryOne<{ required_deposit_jpy: number }>(
    'SELECT required_deposit_jpy FROM users WHERE id = ?',
    [clientId]
  );
  const requiredDeposit = user ? user.required_deposit_jpy : 100000;

  // Calculate sum of verified ledger transactions
  const verifiedRows = await query<{ total: number | null }>(
    `SELECT SUM(amount_jpy) as total FROM deposit_ledger 
     WHERE client_id = ? AND status = 'verified'`,
    [clientId]
  );
  const verifiedBalance = verifiedRows[0]?.total || 0;

  // Calculate sum of pending deposit receipts
  const pendingRows = await query<{ total: number | null }>(
    `SELECT SUM(amount_jpy) as total FROM deposit_ledger 
     WHERE client_id = ? AND status = 'pending_verification' AND type = 'deposit_received'`,
    [clientId]
  );
  const pendingDeposits = pendingRows[0]?.total || 0;

  // Calculate sum of active holds on bid requests
  const holdRows = await query<{ total: number | null }>(
    `SELECT SUM(deposit_hold_amount_jpy) as total FROM bid_requests 
     WHERE client_id = ? AND status IN ('pending', 'approved', 'locked', 'bid_placed')`,
    [clientId]
  );
  const activeHolds = holdRows[0]?.total || 0;

  const availableBalance = verifiedBalance - activeHolds;
  const isEligibleForBidding = availableBalance >= requiredDeposit;

  return {
    verifiedBalanceJpy: verifiedBalance,
    pendingDepositsJpy: pendingDeposits,
    activeHoldsJpy: activeHolds,
    availableBalanceJpy: availableBalance,
    requiredDepositJpy: requiredDeposit,
    isEligibleForBidding
  };
}

export async function recordDepositTransaction(params: {
  clientId: string;
  type: 'deposit_received' | 'deduction_applied' | 'refund' | 'adjustment';
  amountJpy: number;
  referenceNumber: string;
  notes?: string;
  proofFilePath?: string;
  actorId: string;
  actorEmail?: string;
  actorRole?: string;
  autoVerify?: boolean;
}): Promise<string> {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const status = params.autoVerify ? 'verified' : 'pending_verification';

  // Ensure deductions and refunds are negative integers in the ledger
  let finalAmount = Math.abs(params.amountJpy);
  if (params.type === 'deduction_applied' || params.type === 'refund') {
    finalAmount = -finalAmount;
  } else if (params.type === 'adjustment') {
    finalAmount = params.amountJpy; // can be + or -
  }

  await run(
    `INSERT INTO deposit_ledger (
      id, client_id, type, status, amount_jpy, reference_number, proof_file_path, notes,
      recorded_by, verified_by, verified_at, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      params.clientId,
      params.type,
      status,
      finalAmount,
      params.referenceNumber,
      params.proofFilePath || null,
      params.notes || null,
      params.actorId,
      params.autoVerify ? params.actorId : null,
      params.autoVerify ? now : null,
      now
    ]
  );

  await createAuditLog({
    actor_id: params.actorId,
    actor_email: params.actorEmail,
    actor_role: params.actorRole,
    action: `deposit.${params.type}`,
    target_type: 'deposit_ledger',
    target_id: id,
    details: {
      clientId: params.clientId,
      amountJpy: finalAmount,
      referenceNumber: params.referenceNumber,
      status
    }
  });

  return id;
}

export async function verifyDepositTransaction(
  depositId: string,
  verifiedByAdminId: string,
  verifiedByEmail: string,
  status: 'verified' | 'rejected',
  adminNotes?: string
): Promise<void> {
  const existing = await queryOne<{ id: string; client_id: string; amount_jpy: number; status: string }>(
    'SELECT id, client_id, amount_jpy, status FROM deposit_ledger WHERE id = ?',
    [depositId]
  );

  if (!existing) {
    throw new Error('Deposit ledger record not found');
  }

  if (existing.status !== 'pending_verification') {
    throw new Error(`Deposit has already been processed with status: ${existing.status}`);
  }

  const now = new Date().toISOString();
  await run(
    `UPDATE deposit_ledger 
     SET status = ?, verified_by = ?, verified_at = ?, notes = COALESCE(? || CHAR(10) || notes, notes)
     WHERE id = ?`,
    [status, verifiedByAdminId, now, adminNotes || null, depositId]
  );

  await createAuditLog({
    actor_id: verifiedByAdminId,
    actor_email: verifiedByEmail,
    actor_role: 'admin',
    action: `deposit.verify_${status}`,
    target_type: 'deposit_ledger',
    target_id: depositId,
    details: {
      clientId: existing.client_id,
      amountJpy: existing.amount_jpy,
      newStatus: status
    }
  });
}

// Atomically check available funds and reserve hold for a bid request
export async function atomicReserveBidHold(
  clientId: string,
  bidRequestId: string,
  requiredDepositAmount: number
): Promise<boolean> {
  return await transaction(async () => {
    // Check current balance inside transaction
    const balance = await getClientBalanceSummary(clientId);

    if (balance.availableBalanceJpy < requiredDepositAmount) {
      throw new Error(
        `Insufficient available deposit. Available: ¥${balance.availableBalanceJpy.toLocaleString()}, Required: ¥${requiredDepositAmount.toLocaleString()}`
      );
    }

    // Set hold on the bid request
    await run(
      'UPDATE bid_requests SET deposit_hold_amount_jpy = ? WHERE id = ?',
      [requiredDepositAmount, bidRequestId]
    );

    return true;
  });
}

// Safely release hold on terminal bid transition
export async function releaseBidHold(bidRequestId: string): Promise<void> {
  await run(
    'UPDATE bid_requests SET deposit_hold_amount_jpy = 0 WHERE id = ?',
    [bidRequestId]
  );
}
