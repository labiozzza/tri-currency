export type Currency = 'RUB' | 'VND' | 'USD';

export interface RatesSnapshot {
  rubPerUsd: number;
  vndPerUsd: number;
  updatedAt: string;
  receivedAt: string;
  nextUpdateAt?: string;
  source: string;
  isManual?: boolean;
}

export interface SavedState {
  schemaVersion: 1;
  rates: RatesSnapshot;
  amounts: Record<Currency, string>;
  sourceCurrency: Currency;
  savedAt: string;
}
