import { Router, Response } from 'express';
import { queryOne } from '../db/index';
import { AuthenticatedRequest, authenticateToken, requireApprovedClientOrAdmin } from '../middleware/auth';
import { getExchangeRateStatus } from '../services/currencyService';

const router = Router();

router.use(authenticateToken);
router.use(requireApprovedClientOrAdmin);

router.post('/calculate', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.user!;
    const { vehiclePriceJpy, destinationPort, shippingType = 'RORO', customCommissionJpy } = req.body;

    const price = Number(vehiclePriceJpy);
    if (!price || price < 0) {
      return res.status(400).json({ error: 'Valid vehicle price in JPY is required.' });
    }

    const feeSettingRow = await queryOne<{ value_json: string }>(
      "SELECT value_json FROM system_settings WHERE key = 'fees_config'"
    );
    const fees = feeSettingRow ? JSON.parse(feeSettingRow.value_json) : {};

    // Determine commission: client custom override or default
    const effectiveCommission = user.custom_commission_jpy
      ? user.custom_commission_jpy
      : (fees.default_commission_jpy || 85000);

    const inlandTransport = fees.inland_transport_base_jpy || 25000;
    const exportDeregistration = fees.export_deregistration_jpy || 35000;

    let oceanFreight = null;
    let portAvailable = false;

    if (destinationPort) {
      const portObj = (fees.ports || []).find((p: any) => p.port.toLowerCase() === String(destinationPort).toLowerCase());
      if (portObj) {
        portAvailable = true;
        oceanFreight = shippingType === 'Container' ? portObj.base_freight_container_jpy : portObj.base_freight_roro_jpy;
      }
    }

    const isComplete = portAvailable && oceanFreight !== null;
    const subtotalJpy = isComplete
      ? (price + effectiveCommission + inlandTransport + exportDeregistration + (oceanFreight || 0))
      : null;

    // Get currency status (honest status without fake conversions)
    const fxStatus = await getExchangeRateStatus();

    let convertedAmounts: Record<string, { amount: number | null; status: string }> = {
      USD: { amount: null, status: fxStatus.rates.USD ? 'Calculated' : 'Data unavailable' },
      EUR: { amount: null, status: fxStatus.rates.EUR ? 'Calculated' : 'Data unavailable' },
      AUD: { amount: null, status: fxStatus.rates.AUD ? 'Calculated' : 'Data unavailable' }
    };

    if (subtotalJpy && fxStatus.rates.USD) {
      convertedAmounts.USD.amount = Math.round(subtotalJpy * (fxStatus.rates.USD as number));
    }
    if (subtotalJpy && fxStatus.rates.EUR) {
      convertedAmounts.EUR.amount = Math.round(subtotalJpy * (fxStatus.rates.EUR as number));
    }
    if (subtotalJpy && fxStatus.rates.AUD) {
      convertedAmounts.AUD.amount = Math.round(subtotalJpy * (fxStatus.rates.AUD as number));
    }

    res.json({
      isComplete,
      missingInputs: isComplete ? [] : (!destinationPort ? ['Destination Port selection required'] : ['Port rate unavailable']),
      baseCurrency: 'JPY',
      breakdown: {
        vehiclePriceJpy: price,
        companyCommissionJpy: effectiveCommission,
        inlandTransportJpy: inlandTransport,
        exportDeregistrationJpy: exportDeregistration,
        oceanFreightJpy: oceanFreight,
        totalLandedCostJpy: subtotalJpy
      },
      destinationPort: destinationPort || null,
      shippingType,
      exchangeRates: {
        providerConfigured: fxStatus.provider_configured,
        notice: fxStatus.notice,
        converted: convertedAmounts
      },
      availablePorts: (fees.ports || []).filter((p: any) => p.active).map((p: any) => p.port)
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
