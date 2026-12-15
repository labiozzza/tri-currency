import type { Currency, RatesSnapshot, SavedState } from './types';

const DB_NAME = 'tri-currency';
const STORE_NAME = 'state';
const DB_VERSION = 1;
const STATE_KEY = 'current';
const BACKUP_KEY = 'tri-currency-backup-v1';

export const fallbackRates: RatesSnapshot = { rubPerUsd: 92, vndPerUsd: 25_400, updatedAt: '2024-01-01T00:00:00.000Z', receivedAt: '2024-01-01T00:00:00.000Z', source: 'Резервный справочный курс' };
export const defaultState = (): SavedState => ({ schemaVersion: 1, rates: fallbackRates, amounts: { RUB: '1000', VND: '254000', USD: '10.87' }, sourceCurrency: 'RUB', savedAt: new Date().toISOString() });

function canUseIndexedDb(): boolean { return typeof indexedDB !== 'undefined'; }
function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE_NAME);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Не удалось открыть IndexedDB'));
  });
}
function readBackup(): SavedState | null {
  try { const value = localStorage.getItem(BACKUP_KEY); if (!value) return null; const parsed = JSON.parse(value) as SavedState; return parsed?.schemaVersion === 1 && parsed.rates ? parsed : null; } catch { return null; }
}

export async function loadState(): Promise<SavedState | null> {
  if (canUseIndexedDb()) {
    try {
      const db = await openDb();
      const state = await new Promise<SavedState | undefined>((resolve, reject) => { const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).get(STATE_KEY); request.onsuccess = () => resolve(request.result as SavedState | undefined); request.onerror = () => reject(request.error); });
      db.close(); if (state) return state;
    } catch { /* use the localStorage backup */ }
  }
  return readBackup();
}
export async function saveState(state: SavedState): Promise<void> {
  try { localStorage.setItem(BACKUP_KEY, JSON.stringify(state)); } catch { /* in-memory state remains usable */ }
  if (!canUseIndexedDb()) return;
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => { const transaction = db.transaction(STORE_NAME, 'readwrite'); transaction.objectStore(STORE_NAME).put(state, STATE_KEY); transaction.oncomplete = () => resolve(); transaction.onerror = () => reject(transaction.error); transaction.onabort = () => reject(transaction.error ?? new Error('Транзакция отменена')); });
    db.close();
  } catch { /* the backup was already written */ }
}
export function sanitizeAmounts(amounts: Record<Currency, string>): Record<Currency, string> { return { RUB: amounts.RUB || '0', VND: amounts.VND || '0', USD: amounts.USD || '0' }; }
