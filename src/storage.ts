import { calculateAmounts, formatAmount } from './conversion';
import type { CurrencyCode, Locale, RatesSnapshot, SavedState } from './types';

const DB_NAME = 'tri-currency';
const STORE_NAME = 'state';
const DB_VERSION = 2;
const STATE_KEY = 'current';
const BACKUP_KEY = 'tri-currency-backup-v2';

export const fallbackRates: RatesSnapshot = { base: 'USD', rates: { USD: 1, RUB: 92, VND: 25_400, EUR: 0.92, GBP: 0.79, JPY: 150, CNY: 7.2, KRW: 1_400, THB: 35, INR: 83, CAD: 1.38, AUD: 1.52, CHF: 0.9, SGD: 1.34, HKD: 7.8, TRY: 34, AED: 3.67, KZT: 480, PLN: 4, ZAR: 18, BRL: 5, MXN: 18 }, updatedAt: '2024-01-01T00:00:00.000Z', receivedAt: '2024-01-01T00:00:00.000Z', source: 'fallback' };
export const defaultState = (): SavedState => ({ schemaVersion: 2, rates: fallbackRates, currencies: ['RUB', 'VND', 'USD'], amounts: ['1000', '276 087', '10,87'], sourceIndex: 0, locale: 'ru', savedAt: new Date().toISOString() });
function canUseIndexedDb(): boolean { return typeof indexedDB !== 'undefined'; }
function openDb(): Promise<IDBDatabase> { return new Promise((resolve, reject) => { const request = indexedDB.open(DB_NAME, DB_VERSION); request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(STORE_NAME)) request.result.createObjectStore(STORE_NAME); }; request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error ?? new Error('IndexedDB unavailable')); }); }
function normalizeState(value: unknown): SavedState | null {
  if (!value || typeof value !== 'object') return null;
  const candidate = value as Partial<SavedState> & { rates?: RatesSnapshot & { rubPerUsd?: number; vndPerUsd?: number } };
  if (candidate.schemaVersion === 2 && candidate.rates?.rates && Array.isArray(candidate.currencies) && Array.isArray(candidate.amounts)) return candidate as SavedState;
  if (candidate.rates?.rubPerUsd && candidate.rates?.vndPerUsd) {
    const oldRates: RatesSnapshot = {
      ...fallbackRates,
      rates: { ...fallbackRates.rates, RUB: candidate.rates.rubPerUsd, VND: candidate.rates.vndPerUsd },
      updatedAt: candidate.rates.updatedAt ?? fallbackRates.updatedAt,
      receivedAt: candidate.rates.receivedAt ?? fallbackRates.receivedAt,
      source: candidate.rates.source || 'legacy',
    };
    const values = calculateAmounts(['RUB', 'VND', 'USD'], 0, '1000', oldRates);
    const migratedAmounts: [string, string, string] = [
      '1000',
      formatAmount(values[1], 'VND', 'ru'),
      formatAmount(values[2], 'USD', 'ru'),
    ];
    return { schemaVersion: 2, rates: oldRates, currencies: ['RUB', 'VND', 'USD'], amounts: migratedAmounts, sourceIndex: 0, locale: 'ru', savedAt: new Date().toISOString() };
  }
  return null;
}
function readBackup(): SavedState | null { try { const value = localStorage.getItem(BACKUP_KEY); return value ? normalizeState(JSON.parse(value)) : null; } catch { return null; } }
export async function loadState(): Promise<SavedState | null> {
  const backup = readBackup();
  if (canUseIndexedDb()) {
    try {
      const db = await openDb();
      const state = await new Promise<SavedState | undefined>((resolve, reject) => { const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(STATE_KEY); request.onsuccess = () => resolve(request.result as SavedState | undefined); request.onerror = () => reject(request.error); });
      db.close();
      const normalized = normalizeState(state);
      if (normalized && (!backup || normalized.savedAt >= backup.savedAt)) return normalized;
    } catch { /* use backup */ }
  }
  return backup;
}
export async function saveState(state: SavedState): Promise<void> { try { localStorage.setItem(BACKUP_KEY, JSON.stringify(state)); } catch { /* memory state remains usable */ } if (!canUseIndexedDb()) return; try { const db = await openDb(); await new Promise<void>((resolve, reject) => { const transaction = db.transaction(STORE_NAME, 'readwrite'); transaction.objectStore(STORE_NAME).put(state, STATE_KEY); transaction.oncomplete = () => resolve(); transaction.onerror = () => reject(transaction.error); transaction.onabort = () => reject(transaction.error ?? new Error('Transaction aborted')); }); db.close(); } catch { /* backup already exists */ } }
export function sanitizeAmounts(amounts: string[]): [string, string, string] { return [amounts[0] || '0', amounts[1] || '0', amounts[2] || '0']; }
export function sanitizeLocale(locale: unknown): Locale { return locale === 'en' ? 'en' : 'ru'; }
export function sanitizeCurrencies(currencies: string[], rates: RatesSnapshot): [CurrencyCode, CurrencyCode, CurrencyCode] { const available = Object.keys(rates.rates); const valid = currencies.map((code) => available.includes(code) ? code : 'USD'); return [valid[0] || 'RUB', valid[1] || 'VND', valid[2] || 'USD']; }
