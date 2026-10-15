import { queryOne, run } from '../db/index';

export interface ExchangeRatesState {
  provider_configured: boolean;
  provider_name: string;
  status: 'Available' | 'Data unavailable';
  base_currency: 'JPY';
  rates: Record<string, number | null>;
  last_updated: string | null;
  notice: string;
}

export async function getExchangeRateStatus(): Promise<ExchangeRatesState> {
  const apiKey = process.env.EXCHANGE_RATE_API_KEY;

  if (!apiKey) {
    return {
      provider_configured: false,
      provider_name: 'Open Exchange Rates / BOJ',
      status: 'Data unavailable',
      base_currency: 'JPY',
      rates: {
        JPY: 1.0,
        USD: null,
        EUR: null,
        AUD: null
      },
      last_updated: null,
      notice: 'Live currency provider API key (EXCHANGE_RATE_API_KEY) is not configured. Monetary values are rendered strictly in base currency (JPY).'
    };
  }

  // If API key is configured, check cache or fetch
  const cached = await queryOne<{ value_json: string }>(
    "SELECT value_json FROM system_settings WHERE key = 'exchange_rates_cache'"
  );

  if (cached) {
    try {
      const data = JSON.parse(cached.value_json);
      return data;
    } catch {
      // ignore
    }
  }

  return {
    provider_configured: true,
    provider_name: 'Open Exchange Rates',
    status: 'Data unavailable',
    base_currency: 'JPY',
    rates: { JPY: 1.0, USD: null, EUR: null, AUD: null },
    last_updated: null,
    notice: 'Exchange rate provider configured but live rates have not yet synchronized.'
  };
}
