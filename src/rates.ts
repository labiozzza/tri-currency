import type { RatesSnapshot } from './types';
import { loadState, saveState } from './storage';

const API_URL = 'https://open.er-api.com/v6/latest/USD';
const TIMEOUT_MS = 10_000;
const MIN_REQUEST_INTERVAL_MS = 60_000;
let lastRequestAt = 0;
let activeRequest: Promise<RatesSnapshot> | null = null;
interface ApiResponse { result?: string; rates?: { RUB?: unknown; VND?: unknown }; time_last_update_unix?: unknown; time_next_update_unix?: unknown; }
function isPositiveFinite(value: unknown): value is number { return typeof value === 'number' && Number.isFinite(value) && value > 0; }
function validateResponse(payload: ApiResponse): RatesSnapshot {
  const rub = payload.rates?.RUB; const vnd = payload.rates?.VND; const updatedUnix = payload.time_last_update_unix; const nextUnix = payload.time_next_update_unix;
  if (payload.result && payload.result !== 'success') throw new Error('Провайдер не подтвердил курс');
  if (!isPositiveFinite(rub) || !isPositiveFinite(vnd) || !isPositiveFinite(updatedUnix)) throw new Error('Ответ API неполный');
  return { rubPerUsd: rub, vndPerUsd: vnd, updatedAt: new Date(updatedUnix * 1000).toISOString(), receivedAt: new Date().toISOString(), nextUpdateAt: isPositiveFinite(nextUnix) ? new Date(nextUnix * 1000).toISOString() : undefined, source: 'open.er-api.com' };
}
async function requestOnce(): Promise<RatesSnapshot> { const controller = new AbortController(); const timeout = window.setTimeout(() => controller.abort(), TIMEOUT_MS); try { const response = await fetch(API_URL, { signal: controller.signal, headers: { Accept: 'application/json' } }); if (!response.ok) throw new Error(`HTTP ${response.status}`); return validateResponse(await response.json() as ApiResponse); } finally { window.clearTimeout(timeout); } }
async function requestWithRetry(): Promise<RatesSnapshot> { let delay = 500; let lastError: unknown; for (let attempt = 0; attempt < 3; attempt += 1) { try { return await requestOnce(); } catch (error) { lastError = error; if (attempt < 2) await new Promise((resolve) => window.setTimeout(resolve, delay)); delay *= 2; } } throw lastError instanceof Error ? lastError : new Error('Не удалось получить курс'); }
export function shouldRefresh(rates: RatesSnapshot): boolean { return !rates.isManual && (!rates.nextUpdateAt || Date.now() >= Date.parse(rates.nextUpdateAt)); }
export async function refreshRates(force = false): Promise<RatesSnapshot> { if (activeRequest) return activeRequest; if (!force && Date.now() - lastRequestAt < MIN_REQUEST_INTERVAL_MS) throw new Error('Обновление уже выполнялось недавно'); lastRequestAt = Date.now(); activeRequest = requestWithRetry().then(async (next) => { const current = await loadState(); if (current?.rates && !current.rates.isManual && Date.parse(next.updatedAt) < Date.parse(current.rates.updatedAt)) throw new Error('Провайдер вернул более старый курс'); return next; }).finally(() => { activeRequest = null; }); return activeRequest; }
export async function persistRates(state: Awaited<ReturnType<typeof loadState>>, rates: RatesSnapshot): Promise<void> { if (!state) return; await saveState({ ...state, rates, savedAt: new Date().toISOString() }); }
