import './styles.css';
import { calculateAmounts, formatAmount, formatInputValue, parseAmount } from './conversion';
import { persistRates, refreshRates, shouldRefresh } from './rates';
import { defaultState, loadState, saveState, sanitizeAmounts } from './storage';
import type { Currency, RatesSnapshot, SavedState } from './types';

const CURRENCIES: Array<{ code: Currency; name: string; flag: string; symbol: string }> = [
  { code: 'RUB', name: 'Российский рубль', flag: '🇷🇺', symbol: '₽' },
  { code: 'VND', name: 'Вьетнамский донг', flag: '🇻🇳', symbol: '₫' },
  { code: 'USD', name: 'Доллар США', flag: '🇺🇸', symbol: '$' },
];

let state: SavedState = defaultState();
let currentAmounts: Record<Currency, string> = { ...state.amounts };
let isRefreshing = false;
let lastFocused: Currency = 'RUB';
const app = document.querySelector<HTMLDivElement>('#app')!;

function renderShell(): void {
  app.innerHTML = `
    <main class="app-shell">
      <header class="topbar"><div class="brand-lockup"><div class="brand-mark" aria-hidden="true"><span></span><span></span><span></span></div><div><p class="eyebrow">ЛИЧНЫЙ КОНВЕРТЕР</p><h1>TriCurrency</h1></div></div><div class="connection-pill" id="connection-pill"><span class="status-dot"></span><span id="connection-label">Проверяем сеть</span></div></header>
      <section class="intro"><div><p class="eyebrow accent">КУРСЫ ВАЛЮТ</p><h2>Считайте в поездке<br /><em>без лишних мыслей.</em></h2></div><button class="icon-button" id="reset-button" title="Сбросить суммы" aria-label="Сбросить суммы">↺</button></section>
      <section class="currency-list" id="currency-list" aria-label="Суммы в валютах"></section>
      <section class="rate-panel"><div class="rate-panel-heading"><div><p class="eyebrow">АКТУАЛЬНОСТЬ</p><h3 id="rate-status">Загружаем сохранённый курс</h3></div><button class="refresh-button" id="refresh-button"><span id="refresh-icon">↻</span><span>Обновить</span></button></div><div class="rate-meta"><span class="meta-icon">◷</span><span id="rate-meta-text"></span></div><div class="ratios" id="ratios"></div></section>
      <section class="offline-card"><div class="offline-icon">✓</div><div><strong>Готово к офлайн-работе</strong><p>Суммы и последний курс хранятся на этом устройстве.</p></div><span class="offline-check">●</span></section>
      <div class="bottom-actions"><button class="text-button" id="manual-button">Задать курс вручную</button><a class="source-link" href="https://www.exchangerate-api.com" target="_blank" rel="noreferrer">Источник курса ↗</a></div><p class="disclaimer">Курс справочный и может отличаться от курса банка или обменного пункта.</p>
    </main><div class="toast" id="toast" role="status" aria-live="polite"></div>
    <dialog id="manual-dialog"><form method="dialog" id="manual-form"><div class="dialog-heading"><div><p class="eyebrow accent">РУЧНОЙ РЕЖИМ</p><h3>Задать курс</h3></div><button class="dialog-close" value="cancel" aria-label="Закрыть">×</button></div><p class="dialog-copy">Укажите, сколько рублей и донгов соответствует одному доллару США.</p><label>RUB за 1 USD<input id="manual-rub" type="text" inputmode="decimal" autocomplete="off" /></label><label>VND за 1 USD<input id="manual-vnd" type="text" inputmode="decimal" autocomplete="off" /></label><div class="dialog-actions"><button class="secondary-button" value="cancel">Отмена</button><button class="primary-button" id="manual-save" value="default">Сохранить курс</button></div></form></dialog>`;
}
function getInput(code: Currency): HTMLInputElement { return document.querySelector<HTMLInputElement>(`#amount-${code}`)!; }
function renderCards(): void {
  const list = document.querySelector<HTMLDivElement>('#currency-list')!;
  list.innerHTML = CURRENCIES.map(({ code, name, flag, symbol }) => `<article class="currency-card ${code === 'RUB' ? 'is-primary' : ''}" data-currency="${code}"><div class="card-top"><div class="currency-title"><span class="flag">${flag}</span><div><strong>${name}</strong><span class="currency-code">${code}</span></div></div><button class="copy-button" data-copy="${code}" title="Скопировать сумму" aria-label="Скопировать сумму в ${code}">▣</button></div><div class="amount-row"><input id="amount-${code}" class="amount-input" data-input="${code}" inputmode="decimal" autocomplete="off" spellcheck="false" aria-label="Сумма в ${name}" /><span class="currency-symbol">${symbol}</span></div><div class="card-footer"><span>${code === 'USD' ? 'Базовая валюта' : 'Автоматически пересчитано'}</span><span class="source-dot"></span></div></article>`).join('');
  CURRENCIES.forEach(({ code }) => { const input = getInput(code); input.value = currentAmounts[code]; input.addEventListener('focus', () => { lastFocused = code; }); input.addEventListener('input', () => handleInput(code)); input.addEventListener('blur', () => { input.value = formatAmount(parseAmount(input.value), code); currentAmounts[code] = input.value; void saveCurrent(); }); });
  document.querySelectorAll<HTMLButtonElement>('[data-copy]').forEach((button) => button.addEventListener('click', () => void copyAmount(button.dataset.copy as Currency)));
}
function renderAmounts(): void { CURRENCIES.forEach(({ code }) => { getInput(code).value = currentAmounts[code]; }); }
function handleInput(source: Currency): void {
  const input = getInput(source); const raw = formatInputValue(input.value); input.value = raw; const values = calculateAmounts(source, raw, state.rates);
  currentAmounts = { RUB: formatAmount(values.RUB, 'RUB'), VND: formatAmount(values.VND, 'VND'), USD: formatAmount(values.USD, 'USD') }; currentAmounts[source] = raw;
  CURRENCIES.filter(({ code }) => code !== source).forEach(({ code }) => { getInput(code).value = currentAmounts[code]; }); state.sourceCurrency = source; lastFocused = source; void saveCurrent();
}
async function saveCurrent(): Promise<void> { state = { ...state, amounts: sanitizeAmounts(currentAmounts), sourceCurrency: lastFocused, savedAt: new Date().toISOString() }; await saveState(state); }
async function copyAmount(code: Currency): Promise<void> { const text = `${currentAmounts[code]} ${code}`; try { await navigator.clipboard.writeText(text); showToast(`Скопировано: ${text}`); } catch { showToast('Не удалось скопировать сумму'); } }
function showToast(message: string): void { const toast = document.querySelector<HTMLDivElement>('#toast')!; toast.textContent = message; toast.classList.add('is-visible'); window.setTimeout(() => toast.classList.remove('is-visible'), 2200); }
function formatDate(value?: string): string { if (!value) return 'дата неизвестна'; return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value)); }
function renderRateInfo(): void { const { rates } = state; const isFallback = rates.source === 'Резервный справочный курс'; document.querySelector<HTMLHeadingElement>('#rate-status')!.textContent = isFallback ? 'Используется резервный курс' : rates.isManual ? 'Используется ручной курс' : 'Курс сохранён на устройстве'; document.querySelector<HTMLSpanElement>('#rate-meta-text')!.textContent = `Актуален на ${formatDate(rates.updatedAt)} · получен ${formatDate(rates.receivedAt)}`; document.querySelector<HTMLDivElement>('#ratios')!.innerHTML = `<span>1 USD = ${formatAmount(rates.rubPerUsd, 'RUB')} ₽</span><i></i><span>1 USD = ${formatAmount(rates.vndPerUsd, 'VND')} ₫</span>`; }
function renderConnection(): void { const online = navigator.onLine; const pill = document.querySelector<HTMLDivElement>('#connection-pill')!; pill.classList.toggle('is-offline', !online); document.querySelector<HTMLSpanElement>('#connection-label')!.textContent = online ? 'В сети' : 'Офлайн'; }
async function updateRates(force = false): Promise<void> {
  if (!navigator.onLine) { showToast('Нет сети — работаем с сохранённым курсом'); return; } if (isRefreshing) return; isRefreshing = true;
  const button = document.querySelector<HTMLButtonElement>('#refresh-button')!; button.disabled = true; button.classList.add('is-loading');
  try { const rates = await refreshRates(force); const oldAmounts = currentAmounts; state = { ...state, rates, amounts: oldAmounts, savedAt: new Date().toISOString() }; await persistRates(state, rates); const values = calculateAmounts(state.sourceCurrency, oldAmounts[state.sourceCurrency], rates); currentAmounts = { RUB: formatAmount(values.RUB, 'RUB'), VND: formatAmount(values.VND, 'VND'), USD: formatAmount(values.USD, 'USD') }; renderAmounts(); renderRateInfo(); showToast('Курс обновлён'); }
  catch (error) { const message = error instanceof Error && error.message.includes('недавно') ? 'Курс уже проверялся недавно' : 'Не удалось обновить — сохранённый курс на месте'; showToast(message); }
  finally { isRefreshing = false; button.disabled = false; button.classList.remove('is-loading'); }
}
function openManualDialog(): void { const dialog = document.querySelector<HTMLDialogElement>('#manual-dialog')!; document.querySelector<HTMLInputElement>('#manual-rub')!.value = String(state.rates.rubPerUsd).replace('.', ','); document.querySelector<HTMLInputElement>('#manual-vnd')!.value = String(state.rates.vndPerUsd).replace('.', ','); dialog.showModal(); }
async function saveManualRate(event: SubmitEvent): Promise<void> { event.preventDefault(); const rub = parseAmount(document.querySelector<HTMLInputElement>('#manual-rub')!.value); const vnd = parseAmount(document.querySelector<HTMLInputElement>('#manual-vnd')!.value); if (!(rub > 0) || !(vnd > 0)) { showToast('Введите положительные курсы'); return; } const now = new Date().toISOString(); const rates: RatesSnapshot = { rubPerUsd: rub, vndPerUsd: vnd, updatedAt: now, receivedAt: now, source: 'Введён вручную', isManual: true }; const values = calculateAmounts(state.sourceCurrency, currentAmounts[state.sourceCurrency], rates); state = { ...state, rates, amounts: { RUB: formatAmount(values.RUB, 'RUB'), VND: formatAmount(values.VND, 'VND'), USD: formatAmount(values.USD, 'USD') }, savedAt: now }; currentAmounts = state.amounts; await saveState(state); renderAmounts(); renderRateInfo(); document.querySelector<HTMLDialogElement>('#manual-dialog')!.close(); showToast('Ручной курс сохранён'); }
function resetAmounts(): void { currentAmounts = { RUB: '0', VND: '0', USD: '0' }; state.sourceCurrency = 'RUB'; renderAmounts(); void saveCurrent(); }
async function init(): Promise<void> {
  const stored = await loadState(); if (stored) state = stored; currentAmounts = sanitizeAmounts(state.amounts); renderShell(); renderCards(); renderAmounts(); renderRateInfo(); renderConnection();
  document.querySelector<HTMLButtonElement>('#refresh-button')!.addEventListener('click', () => void updateRates(true)); document.querySelector<HTMLButtonElement>('#reset-button')!.addEventListener('click', resetAmounts); document.querySelector<HTMLButtonElement>('#manual-button')!.addEventListener('click', openManualDialog); document.querySelector<HTMLFormElement>('#manual-form')!.addEventListener('submit', (event) => void saveManualRate(event));
  window.addEventListener('online', () => { renderConnection(); void updateRates(); }); window.addEventListener('offline', renderConnection); window.addEventListener('pageshow', () => { if (shouldRefresh(state.rates)) void updateRates(); }); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && shouldRefresh(state.rates)) void updateRates(); }); window.setInterval(() => { if (shouldRefresh(state.rates)) void updateRates(); }, 15 * 60 * 1000); if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => undefined); if (navigator.onLine && (shouldRefresh(state.rates) || state.rates.source === 'Резервный справочный курс')) void updateRates();
}
void init();
