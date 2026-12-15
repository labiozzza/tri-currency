import type { CurrencyCode, RatesSnapshot } from './types';

const ZERO_DECIMAL_CURRENCIES = new Set(['BIF', 'CLP', 'DJF', 'GNF', 'ISK', 'JPY', 'KMF', 'KRW', 'PYG', 'RWF', 'UGX', 'VND', 'VUV', 'XAF', 'XOF', 'XPF']);

export function parseAmount(raw: string): number {
  const normalized = raw.replace(/\s/g, '').replace(',', '.').replace(/[^\d.]/g, '');
  const dot = normalized.indexOf('.');
  const cleaned = dot < 0 ? normalized : `${normalized.slice(0, dot + 1)}${normalized.slice(dot + 1).replaceAll('.', '')}`;
  const value = Number.parseFloat(cleaned);
  return Number.isFinite(value) && value >= 0 ? value : 0;
}
function rateFor(currency: CurrencyCode, rates: RatesSnapshot): number { return currency === 'USD' ? 1 : rates.rates[currency] ?? 1; }
export function toUsd(currency: CurrencyCode, value: number, rates: RatesSnapshot): number { return value / rateFor(currency, rates); }
export function fromUsd(currency: CurrencyCode, usd: number, rates: RatesSnapshot): number { return usd * rateFor(currency, rates); }
export function calculateAmounts(currencies: CurrencyCode[], sourceIndex: number, rawValue: string, rates: RatesSnapshot): number[] { const usd = toUsd(currencies[sourceIndex] ?? 'USD', parseAmount(rawValue), rates); return currencies.map((currency) => fromUsd(currency, usd, rates)); }
export function fractionDigits(currency: CurrencyCode): number { return ZERO_DECIMAL_CURRENCIES.has(currency) ? 0 : 2; }
export function formatAmount(value: number, currency: CurrencyCode, locale: 'ru' | 'en' = 'ru'): string { if (!Number.isFinite(value)) return '0'; return new Intl.NumberFormat(locale === 'ru' ? 'ru-RU' : 'en-US', { useGrouping: true, maximumFractionDigits: fractionDigits(currency), minimumFractionDigits: 0 }).format(Math.max(0, value)); }
export function formatInputValue(raw: string): string { return raw.replace(/\s/g, '').replace('.', ',').replace(/[^\d,]/g, ''); }
