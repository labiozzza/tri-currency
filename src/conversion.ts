import type { Currency, RatesSnapshot } from './types';

export function parseAmount(raw: string): number {
  const normalized = raw.replace(/\s/g, '').replace(',', '.').replace(/[^\d.]/g, '');
  const dot = normalized.indexOf('.');
  const cleaned = dot < 0 ? normalized : `${normalized.slice(0, dot + 1)}${normalized.slice(dot + 1).replaceAll('.', '')}`;
  const value = Number.parseFloat(cleaned);
  return Number.isFinite(value) && value >= 0 ? value : 0;
}
export function toUsd(currency: Currency, value: number, rates: RatesSnapshot): number { if (currency === 'USD') return value; if (currency === 'RUB') return value / rates.rubPerUsd; return value / rates.vndPerUsd; }
export function fromUsd(currency: Currency, usd: number, rates: RatesSnapshot): number { if (currency === 'USD') return usd; if (currency === 'RUB') return usd * rates.rubPerUsd; return usd * rates.vndPerUsd; }
export function calculateAmounts(source: Currency, rawValue: string, rates: RatesSnapshot): Record<Currency, number> { const usd = toUsd(source, parseAmount(rawValue), rates); return { RUB: fromUsd('RUB', usd, rates), VND: fromUsd('VND', usd, rates), USD: fromUsd('USD', usd, rates) }; }
export function formatAmount(value: number, currency: Currency): string { if (!Number.isFinite(value)) return '0'; return new Intl.NumberFormat('ru-RU', { useGrouping: true, maximumFractionDigits: currency === 'VND' ? 0 : 2, minimumFractionDigits: 0 }).format(Math.max(0, value)); }
export function formatInputValue(raw: string): string { return raw.replace(/\s/g, '').replace('.', ',').replace(/[^\d,]/g, ''); }
