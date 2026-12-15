import './styles.css';
import { calculateAmounts, formatAmount, formatInputValue, fromUsd, parseAmount, toUsd } from './conversion';
import { persistRates, refreshRates, shouldRefresh } from './rates';
import { defaultState, loadState, sanitizeAmounts, sanitizeCurrencies, sanitizeLocale, saveState } from './storage';
import type { CurrencyCode, Locale, RatesSnapshot, SavedState } from './types';

const COPY: Record<Locale, Record<string, string>> = {
  ru: { manual: 'КУРС', manualTitle: 'РУЧНОЙ КУРС', manualCopy: 'Укажите курс каждой выбранной валюты к доллару США.', save: 'СОХРАНИТЬ', cancel: 'ОТМЕНА', refresh: 'ОБНОВИТЬ КУРС', select: 'Выберите валюту', clear: 'ОЧИСТИТЬ', calculated: 'ПЕРЕСЧИТАНО', base: 'БАЗОВАЯ', telegram: 'Мой телеграм канал — рассказываю, как иду к финансовой свободе — подписывайся', invalid: 'Введите положительные курсы', saved: 'КУРС СОХРАНЁН' },
  en: { manual: 'RATE', manualTitle: 'MANUAL RATE', manualCopy: 'Set the rate of each selected currency against the US dollar.', save: 'SAVE', cancel: 'CANCEL', refresh: 'REFRESH RATES', select: 'Choose a currency', clear: 'CLEAR', calculated: 'CALCULATED', base: 'BASE', telegram: 'My Telegram channel — sharing my journey to financial freedom — subscribe', invalid: 'Enter positive rates', saved: 'RATE SAVED' },
};

const FLAGS: Record<string, string> = { RUB: '🇷🇺', VND: '🇻🇳', USD: '🇺🇸', EUR: '🇪🇺', GBP: '🇬🇧', JPY: '🇯🇵', CNY: '🇨🇳', KRW: '🇰🇷', THB: '🇹🇭', INR: '🇮🇳', CAD: '🇨🇦', AUD: '🇦🇺', CHF: '🇨🇭', SGD: '🇸🇬', HKD: '🇭🇰', TRY: '🇹🇷', AED: '🇦🇪', KZT: '🇰🇿', PLN: '🇵🇱', ZAR: '🇿🇦', BRL: '🇧🇷', MXN: '🇲🇽' };
const COMMON_CODES = ['RUB', 'VND', 'USD', 'EUR', 'GBP', 'JPY', 'CNY', 'KRW', 'THB', 'INR'];

let state: SavedState = defaultState();
let currentAmounts: [string, string, string] = [...state.amounts] as [string, string, string];
let isRefreshing = false;
let catTimer = 0;
let catPlayTimer = 0;
let catFrameTimer = 0;
let currentCatSlot = 0;
let currentCatSide: 'left' | 'right' = 'left';
const counterAnimations: Array<number | undefined> = [undefined, undefined, undefined];
const app = document.querySelector<HTMLDivElement>('#app')!;
const t = (key: string): string => COPY[state.locale][key] ?? key;

function currencyName(code: CurrencyCode): string { try { return new Intl.DisplayNames([state.locale === 'ru' ? 'ru' : 'en'], { type: 'currency' }).of(code) ?? code; } catch { return code; } }
function currencySymbol(code: CurrencyCode): string { try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol' }).formatToParts(1).find((part) => part.type === 'currency')?.value ?? code; } catch { return code; } }
function flagFor(code: CurrencyCode): string { return FLAGS[code] ?? '◈'; }
function availableCodes(): string[] { return [...new Set([...COMMON_CODES, ...Object.keys(state.rates.rates).sort()])].filter((code) => state.rates.rates[code] || code === 'USD'); }
function getInput(index: number): HTMLInputElement { return document.querySelector<HTMLInputElement>(`#amount-${index}`)!; }
function getCard(index: number): HTMLElement { return document.querySelector<HTMLElement>(`[data-slot="${index}"]`)!; }

function renderShell(): void {
  app.innerHTML = `<main class="app-shell"><header class="topbar"><div class="top-controls"><button class="control-button" id="manual-button" type="button"><span data-i18n="manual">${t('manual')}</span></button><button class="refresh-button" id="refresh-button" type="button" aria-label="${t('refresh')}" title="${t('refresh')}"><span class="online-led" id="online-led"></span><span class="refresh-glyph">↻</span></button></div><label class="locale-picker" aria-label="Language"><span>◎</span><select id="locale-select"><option value="ru" ${state.locale === 'ru' ? 'selected' : ''}>RU</option><option value="en" ${state.locale === 'en' ? 'selected' : ''}>EN</option></select></label></header><section class="currency-list" id="currency-list" aria-label="Currency converter"></section><footer class="footer"><span class="telegram-mark" aria-hidden="true">✈</span><a href="https://t.me/+Qa71W34me6xlYmFi" target="_blank" rel="noreferrer" data-i18n="telegram">${t('telegram')}</a></footer></main><div class="cat" id="cat" data-mode="walk-right" aria-hidden="true"><div class="cat-sprite" id="cat-sprite" role="presentation"></div></div><div class="toast" id="toast" role="status" aria-live="polite"></div><dialog id="manual-dialog"><form method="dialog" id="manual-form"><div class="dialog-heading"><h2 data-i18n="manualTitle">${t('manualTitle')}</h2><button class="dialog-close" value="cancel" aria-label="${t('cancel')}">×</button></div><p class="dialog-copy" data-i18n="manualCopy">${t('manualCopy')}</p><div id="manual-fields"></div><div class="dialog-actions"><button class="secondary-button" value="cancel" data-i18n="cancel">${t('cancel')}</button><button class="primary-button" id="manual-save" value="default" data-i18n="save">${t('save')}</button></div></form></dialog>`;
}

function renderCards(): void {
  const codes = availableCodes();
  const list = document.querySelector<HTMLDivElement>('#currency-list')!;
  list.innerHTML = state.currencies.map((code, index) => `<article class="currency-card" data-slot="${index}"><div class="card-head"><span class="slot-index">0${index + 1}</span><select class="currency-select" data-currency-index="${index}" aria-label="${t('select')} ${index + 1}">${codes.map((option) => `<option value="${option}" ${option === code ? 'selected' : ''}>${flagFor(option)} ${option} · ${currencyName(option)}</option>`).join('')}</select><span class="currency-name">${currencyName(code)}</span></div><div class="amount-row"><input id="amount-${index}" class="amount-input" data-input-index="${index}" inputmode="decimal" autocomplete="off" spellcheck="false" aria-label="${currencyName(code)} amount" value="${currentAmounts[index] ?? '0'}" /><button class="clear-button" type="button" data-clear-index="${index}" aria-label="${t('clear')} ${index + 1}">×</button><span class="currency-symbol">${currencySymbol(code)}</span></div><div class="card-footer"><span class="rate-line">1 USD = ${formatAmount(code === 'USD' ? 1 : state.rates.rates[code] ?? 1, code, state.locale)} ${code}</span></div></article>`).join('');
  state.currencies.forEach((_, index) => {
    const input = getInput(index);
    input.addEventListener('input', () => handleInput(index));
    input.addEventListener('select', () => catPlay(index));
    input.addEventListener('blur', () => { currentAmounts[index] = formatAmount(parseAmount(input.value), state.currencies[index], state.locale); input.value = currentAmounts[index]; void saveCurrent(); });
    attachLongPress(input, index);
  });
  document.querySelectorAll<HTMLSelectElement>('[data-currency-index]').forEach((select) => select.addEventListener('change', () => handleCurrencyChange(Number(select.dataset.currencyIndex), select.value)));
  document.querySelectorAll<HTMLButtonElement>('[data-clear-index]').forEach((button) => button.addEventListener('click', () => clearAmount(Number(button.dataset.clearIndex))));
}

function renderAmounts(): void { state.currencies.forEach((_, index) => { const input = getInput(index); if (document.activeElement !== input) input.value = currentAmounts[index]; }); }
function animateDerived(sourceIndex: number): void { state.currencies.forEach((_, index) => { if (index === sourceIndex) return; const card = getCard(index); card.classList.remove('is-changing'); void card.offsetWidth; card.classList.add('is-changing'); window.setTimeout(() => card.classList.remove('is-changing'), 700); }); }
function animateCounters(sourceIndex: number, values: number[]): void {
  state.currencies.forEach((currency, index) => {
    if (index === sourceIndex) return;
    if (counterAnimations[index]) window.cancelAnimationFrame(counterAnimations[index]!);
    const input = getInput(index);
    const from = parseAmount(input.value);
    const to = values[index] ?? 0;
    const started = performance.now();
    const duration = 520;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      input.value = formatAmount(from + (to - from) * eased, currency, state.locale);
      if (progress < 1) counterAnimations[index] = window.requestAnimationFrame(tick);
      else { input.value = currentAmounts[index]; counterAnimations[index] = undefined; }
    };
    counterAnimations[index] = window.requestAnimationFrame(tick);
  });
}
function handleInput(sourceIndex: number): void { const input = getInput(sourceIndex); const raw = formatInputValue(input.value); input.value = raw; const values = calculateAmounts(state.currencies, sourceIndex, raw, state.rates); currentAmounts = values.map((value, index) => index === sourceIndex ? raw : formatAmount(value, state.currencies[index], state.locale)) as [string, string, string]; state.sourceIndex = sourceIndex; void saveCurrent(); animateCounters(sourceIndex, values); animateDerived(sourceIndex); catPlay(sourceIndex); }
function clearAmount(index: number): void { const input = getInput(index); input.focus(); input.value = ''; handleInput(index); }
function handleCurrencyChange(index: number, code: string): void { const usd = toUsd(state.currencies[index], parseAmount(currentAmounts[index]), state.rates); state.currencies[index] = code; state.sourceIndex = index; currentAmounts = state.currencies.map((currency) => formatAmount(fromUsd(currency, usd, state.rates), currency, state.locale)) as [string, string, string]; void saveCurrent(); renderCards(); renderAmounts(); animateDerived(index); catPlay(index); }
async function saveCurrent(): Promise<void> { state = { ...state, amounts: [...currentAmounts] as [string, string, string], savedAt: new Date().toISOString() }; await saveState(state); }
function attachLongPress(input: HTMLInputElement, index: number): void { let timer: number | undefined; const clear = () => { if (timer) window.clearTimeout(timer); timer = undefined; }; input.addEventListener('pointerdown', () => { clear(); timer = window.setTimeout(() => { timer = undefined; void copyAmount(index); }, 650); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach((eventName) => input.addEventListener(eventName, clear)); }
async function copyAmount(index: number): Promise<void> { const text = `${currentAmounts[index]} ${state.currencies[index]}`; try { await navigator.clipboard.writeText(text); showToast('copied'); } catch { showToast('copied'); } }
function showToast(message: string): void { const toast = document.querySelector<HTMLDivElement>('#toast')!; toast.textContent = message; toast.classList.add('is-visible'); window.setTimeout(() => toast.classList.remove('is-visible'), 1500); }

function renderConnection(): void { const online = navigator.onLine; const button = document.querySelector<HTMLButtonElement>('#refresh-button')!; button.classList.toggle('is-offline', !online); button.setAttribute('aria-disabled', String(!online)); button.title = online ? t('refresh') : 'connection lost'; document.querySelector<HTMLSpanElement>('#online-led')!.classList.toggle('is-offline', !online); }
async function updateRates(force = false): Promise<void> { if (!navigator.onLine) { showToast('connection lost'); return; } if (isRefreshing) return; isRefreshing = true; const button = document.querySelector<HTMLButtonElement>('#refresh-button')!; button.classList.add('is-loading'); try { const rates = await refreshRates(force); state = { ...state, rates, savedAt: new Date().toISOString() }; const sourceRaw = currentAmounts[state.sourceIndex]; const values = calculateAmounts(state.currencies, state.sourceIndex, sourceRaw, rates); currentAmounts = values.map((value, index) => index === state.sourceIndex ? sourceRaw : formatAmount(value, state.currencies[index], state.locale)) as [string, string, string]; state.amounts = [...currentAmounts] as [string, string, string]; await persistRates(state, rates); renderCards(); renderAmounts(); showToast('UPDATED'); animateDerived(state.sourceIndex); } catch { showToast('UPDATE FAILED'); } finally { isRefreshing = false; button.classList.remove('is-loading'); } }

function openManualDialog(): void { const dialog = document.querySelector<HTMLDialogElement>('#manual-dialog')!; const fields = document.querySelector<HTMLDivElement>('#manual-fields')!; fields.innerHTML = state.currencies.map((code, index) => `<label class="manual-field">${flagFor(code)} ${code} <input id="manual-${index}" type="text" inputmode="decimal" value="${state.rates.rates[code] ?? 1}" autocomplete="off" /></label>`).join(''); dialog.showModal(); }
async function saveManualRate(event: SubmitEvent): Promise<void> { event.preventDefault(); const nextRates = { ...state.rates.rates }; for (let index = 0; index < 3; index += 1) { const value = parseAmount(document.querySelector<HTMLInputElement>(`#manual-${index}`)!.value); if (!(value > 0)) { showToast(t('invalid')); return; } nextRates[state.currencies[index]] = value; } nextRates.USD = 1; const now = new Date().toISOString(); state.rates = { ...state.rates, rates: nextRates, updatedAt: now, receivedAt: now, nextUpdateAt: undefined, source: 'manual', isManual: true }; const values = calculateAmounts(state.currencies, state.sourceIndex, currentAmounts[state.sourceIndex], state.rates); currentAmounts = values.map((value, index) => index === state.sourceIndex ? currentAmounts[index] : formatAmount(value, state.currencies[index], state.locale)) as [string, string, string]; state.amounts = [...currentAmounts] as [string, string, string]; await saveState(state); renderCards(); renderAmounts(); document.querySelector<HTMLDialogElement>('#manual-dialog')!.close(); showToast(t('saved')); }

function applyLocale(locale: Locale): void { state.locale = locale; document.documentElement.lang = locale; document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((element) => { const key = element.dataset.i18n; if (key) element.textContent = t(key); }); renderCards(); renderAmounts(); void saveCurrent(); }

function setCatFrame(sheet: 'run' | 'jump', frame: number): void { const sprite = document.querySelector<HTMLDivElement>('#cat-sprite'); if (!sprite) return; const frames = sheet === 'run' ? 5 : 4; sprite.style.backgroundImage = `url('./cat-${sheet}-sprite.png')`; sprite.style.backgroundSize = `${frames * 100}% 100%`; sprite.style.backgroundPosition = `${(frame / (frames - 1)) * 100}% 50%`; }
function setCatMode(mode: 'walk-right' | 'walk-left' | 'jump-down' | 'jump-up' | 'play'): void {
  const cat = document.querySelector<HTMLDivElement>('#cat');
  if (!cat) return;
  cat.dataset.mode = mode;
  cat.classList.remove('is-walking', 'is-jumping', 'is-playing');
  if (mode.startsWith('walk')) cat.classList.add('is-walking');
  if (mode.startsWith('jump')) cat.classList.add('is-jumping');
  if (mode === 'play') cat.classList.add('is-playing');
  window.clearInterval(catFrameTimer);
  let frame = 0;
  const update = () => { const active = cat.dataset.mode || mode; const sheet = active.startsWith('jump') ? 'jump' : 'run'; const maxFrame = sheet === 'jump' ? 4 : 5; setCatFrame(sheet, frame % maxFrame); frame += 1; };
  update();
  if (mode === 'walk-right' || mode === 'walk-left' || mode === 'play' || mode.startsWith('jump')) catFrameTimer = window.setInterval(update, mode.startsWith('jump') ? 130 : 150);
  if (mode.startsWith('jump')) { window.clearTimeout(catPlayTimer); catPlayTimer = window.setTimeout(() => setCatMode(currentCatSide === 'right' ? 'walk-left' : 'walk-right'), 650); }
}
function moveCatToCard(slot: number, mode: 'walk-right' | 'walk-left' | 'jump-down' | 'jump-up' | 'play' = 'walk-right'): void {
  const cat = document.querySelector<HTMLDivElement>('#cat');
  const card = getCard(slot);
  if (!cat || !card) return;
  const shell = app.querySelector<HTMLElement>('.app-shell')!.getBoundingClientRect();
  const cardRect = card.getBoundingClientRect();
  const amountRect = card.querySelector('.amount-row')?.getBoundingClientRect();
  const rightSide = currentCatSide === 'right';
  const x = Math.max(0, Math.min(shell.width - 42, cardRect.left - shell.left + (rightSide ? cardRect.width - 50 : 8)));
  const yBase = mode === 'play' && amountRect ? amountRect.top - shell.top + amountRect.height / 2 - 14 : cardRect.top - shell.top + cardRect.height - 35;
  const y = Math.max(0, Math.min(shell.height - 28, yBase));
  cat.style.setProperty('--cat-x', `${x}px`);
  cat.style.setProperty('--cat-y', `${y}px`);
  setCatMode(mode);
  currentCatSlot = slot;
  if (mode === 'play') { window.clearTimeout(catPlayTimer); catPlayTimer = window.setTimeout(() => setCatMode(currentCatSide === 'right' ? 'walk-left' : 'walk-right'), 1700); }
}
function catPlay(sourceIndex: number): void { const targetIndex = (sourceIndex + 1) % 3; currentCatSide = targetIndex > sourceIndex ? 'right' : 'left'; moveCatToCard(targetIndex, 'play'); }
function startCatLife(): void {
  const path = [0, 1, 2, 1, 0, 1];
  let pathIndex = 0;
  const step = () => {
    const target = path[pathIndex % path.length];
    const mode = target > currentCatSlot ? 'jump-down' : target < currentCatSlot ? 'jump-up' : currentCatSide === 'right' ? 'walk-right' : 'walk-left';
    if (target !== currentCatSlot) currentCatSide = currentCatSide === 'right' ? 'left' : 'right';
    moveCatToCard(target, mode);
    pathIndex += 1;
  };
  step();
  catTimer = window.setInterval(step, 3000);
}

async function init(): Promise<void> { const stored = await loadState(); if (stored) state = { ...stored, locale: sanitizeLocale(stored.locale), currencies: sanitizeCurrencies(stored.currencies, stored.rates), amounts: sanitizeAmounts(stored.amounts), sourceIndex: Math.max(0, Math.min(2, stored.sourceIndex)) }; currentAmounts = [...state.amounts] as [string, string, string]; renderShell(); renderCards(); renderConnection(); document.querySelector<HTMLButtonElement>('#refresh-button')!.addEventListener('click', () => { if (!navigator.onLine) { showToast('connection lost'); return; } void updateRates(true); }); document.querySelector<HTMLButtonElement>('#manual-button')!.addEventListener('click', openManualDialog); document.querySelector<HTMLSelectElement>('#locale-select')!.addEventListener('change', (event) => applyLocale((event.target as HTMLSelectElement).value as Locale)); document.querySelector<HTMLFormElement>('#manual-form')!.addEventListener('submit', (event) => void saveManualRate(event)); window.addEventListener('online', () => { renderConnection(); void updateRates(); }); window.addEventListener('offline', renderConnection); window.addEventListener('pageshow', () => { if (shouldRefresh(state.rates)) void updateRates(); }); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && shouldRefresh(state.rates)) void updateRates(); }); window.setInterval(() => { if (shouldRefresh(state.rates)) void updateRates(); }, 15 * 60 * 1000); if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => undefined); startCatLife(); if (navigator.onLine && (shouldRefresh(state.rates) || state.rates.source === 'fallback')) void updateRates(); }
void init();
