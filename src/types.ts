export type CurrencyCode = string;
export type Locale = 'ru' | 'en';

export interface RatesSnapshot {
  base: 'USD';
  rates: Record<CurrencyCode, number>;
  updatedAt: string;
  receivedAt: string;
  nextUpdateAt?: string;
  source: string;
  isManual?: boolean;
}

export interface SavedState {
  schemaVersion: 2;
  rates: RatesSnapshot;
  currencies: [CurrencyCode, CurrencyCode, CurrencyCode];
  amounts: [string, string, string];
  sourceIndex: number;
  locale: Locale;
  savedAt: string;
}
