import './styles.css';
import { calculateAmounts, formatAmount, formatInputValue, fromUsd, parseAmount, toUsd } from './conversion';
import { persistRates, refreshRates, shouldRefresh } from './rates';
import { defaultState, loadState, sanitizeAmounts, sanitizeCurrencies, sanitizeLocale, saveState } from './storage';
import type { CurrencyCode, Locale, RatesSnapshot, SavedState } from './types';

const COPY: Record<Locale, Record<string, string>> = {
  ru: { manual: 'КУРС', manualTitle: 'РУЧНОЙ КУРС', manualCopy: 'Укажите курс каждой выбранной валюты к доллару США.', save: 'СОХРАНИТЬ', cancel: 'ОТМЕНА', refresh: 'ОБНОВИТЬ КУРС', select: 'Выберите валюту', clear: 'ОЧИСТИТЬ', calculator: 'КАЛЬК', calculatorTitle: 'КАЛЬКУЛЯТОР', calculatorApply: 'ПРИМЕНИТЬ', calculatorCancel: 'ЗАКРЫТЬ', invalidCalc: 'ПРОВЕРЬТЕ ВЫРАЖЕНИЕ', calculated: 'ПЕРЕСЧИТАНО', base: 'БАЗОВАЯ', telegram: 'Мой телеграм канал — рассказываю, как иду к финансовой свободе — подписывайся', invalid: 'Введите положительные курсы', saved: 'КУРС СОХРАНЁН', help: 'ПОМОЩЬ', helpTitle: 'КАК ДОБАВИТЬ PWA', iphone: 'IPHONE', android: 'ANDROID', installStep1: 'Открой сайт в Safari.', installStep2: 'Нажми «Поделиться».', installStep3: 'Выбери «На экран Домой» и подтверди.', installStep4: 'Запускай конвертер с иконки как приложение.', androidStep1: 'Открой сайт в Chrome.', androidStep2: 'Нажми ⋮ в правом верхнем углу.', androidStep3: 'Выбери «Установить приложение» или «Добавить на главный экран».', androidStep4: 'Подтверди установку и запускай с иконки.' },
  en: { manual: 'RATE', manualTitle: 'MANUAL RATE', manualCopy: 'Set the rate of each selected currency against the US dollar.', save: 'SAVE', cancel: 'CANCEL', refresh: 'REFRESH RATES', select: 'Choose a currency', clear: 'CLEAR', calculator: 'CALC', calculatorTitle: 'CALCULATOR', calculatorApply: 'APPLY', calculatorCancel: 'CLOSE', invalidCalc: 'CHECK THE EXPRESSION', calculated: 'CALCULATED', base: 'BASE', telegram: 'My Telegram channel — sharing my journey to financial freedom — subscribe', invalid: 'Enter positive rates', saved: 'RATE SAVED', help: 'HELP', helpTitle: 'HOW TO ADD THE PWA', iphone: 'IPHONE', android: 'ANDROID', installStep1: 'Open the site in Safari.', installStep2: 'Tap Share.', installStep3: 'Choose “Add to Home Screen” and confirm.', installStep4: 'Launch the converter from its icon like an app.', androidStep1: 'Open the site in Chrome.', androidStep2: 'Tap ⋮ in the top right.', androidStep3: 'Choose “Install app” or “Add to Home screen”.', androidStep4: 'Confirm and launch it from the icon.' },
};

const FLAGS: Record<string, string> = { RUB: '🇷🇺', VND: '🇻🇳', USD: '🇺🇸', EUR: '🇪🇺', GBP: '🇬🇧', JPY: '🇯🇵', CNY: '🇨🇳', KRW: '🇰🇷', THB: '🇹🇭', INR: '🇮🇳', CAD: '🇨🇦', AUD: '🇦🇺', CHF: '🇨🇭', SGD: '🇸🇬', HKD: '🇭🇰', TRY: '🇹🇷', AED: '🇦🇪', KZT: '🇰🇿', PLN: '🇵🇱', ZAR: '🇿🇦', BRL: '🇧🇷', MXN: '🇲🇽' };
const COMMON_CODES = ['RUB', 'VND', 'USD', 'EUR', 'GBP', 'JPY', 'CNY', 'KRW', 'THB', 'INR'];

let state: SavedState = defaultState();
let currentAmounts: [string, string, string] = [...state.amounts] as [string, string, string];
let isRefreshing = false;
let catTimer = 0;
let catPlayTimer = 0;
let catFrameTimer = 0;
let catLifeToken = 0;
let catPlaying = false;
let catClickTimer = 0;
let catAngryTimer = 0;
let catMotionFrame = 0;
let currentCatSlot = 0;
let currentCatSide: 'left' | 'right' = 'left';
let currentCatEdge: 'left' | 'right' = 'left';
let calculatorIndex: number | null = null;
let calculatorExpression = '';
let calculatorHasEdited = false;
type CatSheet = 'run' | 'jump' | 'idle' | 'play' | 'angry';
type CatMode = 'walk-right' | 'walk-left' | 'jump-down' | 'jump-up' | 'play' | 'angry' | 'idle-sit' | 'idle-groom' | 'idle-lie';
const CAT_FRAMES: Record<CatSheet, string[]> = {
  run: [0, 1, 2, 3, 4].map((frame) => `./cat/run-${frame}.png`),
  jump: [0, 1, 2, 3].map((frame) => `./cat/jump-${frame}.png`),
  idle: [0, 1, 2].map((frame) => `./cat/idle-${frame}.png`),
  play: [0, 1, 2, 3].map((frame) => `./cat/play-${frame}.png`),
  angry: [2, 3, 0, 1].map((frame) => `./cat/angry-${frame}.png`),
};
const CAT_WIDTH = 46;
const CAT_HEIGHT = 32;
const CAT_RUN_MS = 3000;
const CAT_JUMP_LAUNCH_MS = 240;
const CAT_JUMP_TRAVEL_MS = 900;
const CAT_JUMP_LAND_MS = 260;
const CAT_JUMP_SETTLE_MS = 180;
const CAT_PLAY_HOLD_MS = 2800;
const CAT_PLAY_FRAME_MS = 180;
const CAT_ANGRY_FRAME_MS = 220;
const CAT_ANGRY_HOLD_MS = 2600;
const CAT_CLICK_WINDOW_MS = 340;
const CAT_FLEE_RUN_MS = 1200;
const CAT_SAFE_GAP = 4;
const CAT_SIT_MS = 3200;
const CAT_GROOM_MS = 1100;
const CAT_LIE_MS = 1500;
const CAT_IDLE_PAUSE_MIN_MS = 2000;
const CAT_IDLE_PAUSE_MAX_MS = 4500;
const CAT_SETTLE_MS = 350;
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
  app.innerHTML = `<main class="app-shell"><header class="topbar"><div class="top-controls"><button class="control-button" id="manual-button" type="button"><span data-i18n="manual">${t('manual')}</span></button><button class="refresh-button" id="refresh-button" type="button" aria-label="${t('refresh')}" title="${t('refresh')}"><span class="online-led" id="online-led"></span><span class="refresh-glyph">↻</span></button></div><label class="locale-picker" aria-label="Language"><span>◎</span><select id="locale-select"><option value="ru" ${state.locale === 'ru' ? 'selected' : ''}>RU</option><option value="en" ${state.locale === 'en' ? 'selected' : ''}>EN</option></select></label></header><section class="currency-list" id="currency-list" aria-label="Currency converter"></section><footer class="footer"><span class="telegram-mark" aria-hidden="true">✈</span><a href="https://t.me/+Qa71W34me6xlYmFi" target="_blank" rel="noreferrer" data-i18n="telegram">${t('telegram')}</a></footer><div class="cat is-initializing" id="cat" data-mode="walk-right" data-side="right" role="button" tabindex="0" aria-label="Котик"><img class="cat-sprite" id="cat-sprite" alt="" draggable="false" /></div></main><div class="toast" id="toast" role="status" aria-live="polite"></div><dialog id="manual-dialog"><form method="dialog" id="manual-form"><div class="dialog-heading"><h2 data-i18n="manualTitle">${t('manualTitle')}</h2><button class="dialog-close" value="cancel" aria-label="${t('cancel')}">×</button></div><p class="dialog-copy" data-i18n="manualCopy">${t('manualCopy')}</p><div id="manual-fields"></div><div class="dialog-actions"><button class="secondary-button" value="cancel" data-i18n="cancel">${t('cancel')}</button><button class="primary-button" id="manual-save" value="default" data-i18n="save">${t('save')}</button></div></form></dialog><dialog id="calculator-dialog"><form method="dialog" id="calculator-form"><div class="dialog-heading"><h2 data-i18n="calculatorTitle">${t('calculatorTitle')}</h2><button class="dialog-close" id="calculator-close" type="button" aria-label="${t('calculatorCancel')}">×</button></div><input id="calculator-display" class="calculator-display" type="text" readonly aria-label="${t('calculatorTitle')}" /><div class="calculator-keypad" aria-label="${t('calculatorTitle')}"><button class="calculator-key calculator-key-command" type="button" data-calc-key="AC">AC</button><button class="calculator-key calculator-key-command" type="button" data-calc-key="backspace">⌫</button><button class="calculator-key calculator-key-operator" type="button" data-calc-key="(">(</button><button class="calculator-key calculator-key-operator" type="button" data-calc-key=")">)</button><button class="calculator-key" type="button" data-calc-key="7">7</button><button class="calculator-key" type="button" data-calc-key="8">8</button><button class="calculator-key" type="button" data-calc-key="9">9</button><button class="calculator-key calculator-key-operator" type="button" data-calc-key="/">÷</button><button class="calculator-key" type="button" data-calc-key="4">4</button><button class="calculator-key" type="button" data-calc-key="5">5</button><button class="calculator-key" type="button" data-calc-key="6">6</button><button class="calculator-key calculator-key-operator" type="button" data-calc-key="*">×</button><button class="calculator-key" type="button" data-calc-key="1">1</button><button class="calculator-key" type="button" data-calc-key="2">2</button><button class="calculator-key" type="button" data-calc-key="3">3</button><button class="calculator-key calculator-key-operator" type="button" data-calc-key="-">−</button><button class="calculator-key calculator-key-zero" type="button" data-calc-key="0">0</button><button class="calculator-key" type="button" data-calc-key=".">,</button><button class="calculator-key calculator-key-operator" type="button" data-calc-key="+">+</button><button class="calculator-key calculator-key-equals" type="button" data-calc-key="=">=</button></div><div class="dialog-actions"><button class="secondary-button" id="calculator-cancel" type="button" data-i18n="calculatorCancel">${t('calculatorCancel')}</button><button class="primary-button" id="calculator-apply" type="button" data-i18n="calculatorApply">${t('calculatorApply')}</button></div></form></dialog>`;
  const topbar = document.querySelector<HTMLElement>('.topbar');
  topbar?.insertAdjacentHTML('beforeend', `<a class="telegram-link" href="https://t.me/+Qa71W34me6xlYmFi" target="_blank" rel="noreferrer"><span aria-hidden="true">✈</span><span data-i18n="telegram">${t('telegram')}</span></a>`);
  document.querySelector<HTMLElement>('.footer')?.remove();
  document.querySelector<HTMLElement>('.top-controls')?.insertAdjacentHTML('beforeend', `<button class="help-button" id="help-button" type="button" aria-label="${t('help')}" title="${t('help')}">?</button>`);
  app.insertAdjacentHTML('beforeend', `<dialog id="help-dialog"><form method="dialog" class="help-dialog-form"><div class="dialog-heading"><h2 data-i18n="helpTitle">${t('helpTitle')}</h2><button class="dialog-close" id="help-close" type="button" aria-label="${t('cancel')}">×</button></div><div class="help-tabs" role="tablist"><button class="help-tab is-active" id="help-tab-iphone" type="button" data-help-tab="iphone" role="tab" aria-selected="true" aria-controls="help-panel-iphone" data-i18n="iphone">${t('iphone')}</button><button class="help-tab" id="help-tab-android" type="button" data-help-tab="android" role="tab" aria-selected="false" aria-controls="help-panel-android" data-i18n="android">${t('android')}</button></div><section class="help-panel" id="help-panel-iphone" role="tabpanel" aria-labelledby="help-tab-iphone"><ol><li data-i18n="installStep1">${t('installStep1')}</li><li data-i18n="installStep2">${t('installStep2')}</li><li data-i18n="installStep3">${t('installStep3')}</li><li data-i18n="installStep4">${t('installStep4')}</li></ol></section><section class="help-panel" id="help-panel-android" role="tabpanel" aria-labelledby="help-tab-android" hidden><ol><li data-i18n="androidStep1">${t('androidStep1')}</li><li data-i18n="androidStep2">${t('androidStep2')}</li><li data-i18n="androidStep3">${t('androidStep3')}</li><li data-i18n="androidStep4">${t('androidStep4')}</li></ol></section><div class="dialog-actions"><button class="secondary-button" id="help-done" type="button" data-i18n="cancel">${t('cancel')}</button></div></form></dialog>`);
}

function renderCards(): void {
  const codes = availableCodes();
  const list = document.querySelector<HTMLDivElement>('#currency-list')!;
  list.innerHTML = state.currencies.map((code, index) => `<article class="currency-card" data-slot="${index}"><div class="card-head"><span class="slot-index">0${index + 1}</span><select class="currency-select" data-currency-index="${index}" aria-label="${t('select')} ${index + 1}">${codes.map((option) => `<option value="${option}" ${option === code ? 'selected' : ''}>${flagFor(option)} ${option} · ${currencyName(option)}</option>`).join('')}</select><span class="currency-name">${currencyName(code)}</span></div><div class="amount-row"><input id="amount-${index}" class="amount-input" data-input-index="${index}" inputmode="decimal" autocomplete="off" spellcheck="false" aria-label="${currencyName(code)} amount" value="${currentAmounts[index] ?? '0'}" /><div class="amount-actions"><button class="calculator-button" type="button" data-calculator-index="${index}" aria-label="${t('calculator')} ${index + 1}" title="${t('calculator')}"><span class="mini-calculator" aria-hidden="true"><span class="mini-calculator-screen"></span><span class="mini-calculator-keys"><i></i><i></i><i></i><i></i></span></span></button><button class="clear-button" type="button" data-clear-index="${index}" aria-label="${t('clear')} ${index + 1}">×</button><span class="currency-symbol">${currencySymbol(code)}</span></div></div><div class="card-footer"><span class="rate-line">1 USD = ${formatAmount(code === 'USD' ? 1 : state.rates.rates[code] ?? 1, code, state.locale)} ${code}</span></div></article>`).join('');
  state.currencies.forEach((_, index) => {
    const input = getInput(index);
    input.addEventListener('input', () => handleInput(index));
    input.addEventListener('select', () => catPlay(index));
    input.addEventListener('blur', () => { currentAmounts[index] = formatAmount(parseAmount(input.value), state.currencies[index], state.locale); input.value = currentAmounts[index]; void saveCurrent(); });
    attachLongPress(input, index);
  });
  document.querySelectorAll<HTMLSelectElement>('[data-currency-index]').forEach((select) => select.addEventListener('change', () => handleCurrencyChange(Number(select.dataset.currencyIndex), select.value)));
  document.querySelectorAll<HTMLButtonElement>('[data-calculator-index]').forEach((button) => button.addEventListener('click', () => openCalculator(Number(button.dataset.calculatorIndex))));
  document.querySelectorAll<HTMLButtonElement>('[data-clear-index]').forEach((button) => button.addEventListener('click', () => clearAmount(Number(button.dataset.clearIndex))));
}

function renderAmounts(): void { state.currencies.forEach((_, index) => { const input = getInput(index); if (document.activeElement !== input) input.value = currentAmounts[index]; }); }
function animateDerived(sourceIndex: number): void { state.currencies.forEach((_, index) => { if (index === sourceIndex) return; const card = getCard(index); card.classList.remove('is-changing'); void card.offsetWidth; card.classList.add('is-changing'); window.setTimeout(() => card.classList.remove('is-changing'), 700); }); }
function animateCounters(sourceIndex: number, values: number[]): void {
  state.currencies.forEach((currency, index) => {
    if (index === sourceIndex) return;
    if (counterAnimations[index]) window.cancelAnimationFrame(counterAnimations[index]!);
    const input = getInput(index);
    const card = getCard(index);
    card.classList.add('is-counter-running');
    window.setTimeout(() => card.classList.remove('is-counter-running'), 700);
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
function evaluateCalculatorExpression(expression: string): number | undefined {
  const normalized = expression.replace(/\s/g, '').replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  if (!normalized) return undefined;
  const tokens = normalized.match(/(?:\d+(?:\.\d*)?|\.\d+|[()+\-*/])/g);
  if (!tokens || tokens.join('') !== normalized) return undefined;
  let cursor = 0;
  const parseFactor = (): number => {
    const token = tokens[cursor];
    if (token === '+' || token === '-') {
      cursor += 1;
      const value = parseFactor();
      return token === '-' ? -value : value;
    }
    if (token === '(') {
      cursor += 1;
      const value = parseExpression();
      if (tokens[cursor] !== ')') throw new Error('parenthesis');
      cursor += 1;
      return value;
    }
    if (!token || !/^\d+(?:\.\d*)?$|^\.\d+$/.test(token)) throw new Error('number');
    cursor += 1;
    return Number(token);
  };
  const parseTerm = (): number => {
    let value = parseFactor();
    while (tokens[cursor] === '*' || tokens[cursor] === '/') {
      const operator = tokens[cursor++];
      const right = parseFactor();
      value = operator === '*' ? value * right : value / right;
    }
    return value;
  };
  const parseExpression = (): number => {
    let value = parseTerm();
    while (tokens[cursor] === '+' || tokens[cursor] === '-') {
      const operator = tokens[cursor++];
      const right = parseTerm();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  };
  try {
    const result = parseExpression();
    return cursor === tokens.length && Number.isFinite(result) ? result : undefined;
  } catch {
    return undefined;
  }
}
function updateCalculatorDisplay(): void {
  const display = document.querySelector<HTMLInputElement>('#calculator-display');
  if (display) display.value = calculatorExpression;
}
function openCalculator(index: number): void {
  const dialog = document.querySelector<HTMLDialogElement>('#calculator-dialog');
  if (!dialog) return;
  calculatorIndex = index;
  calculatorExpression = getInput(index).value;
  calculatorHasEdited = false;
  updateCalculatorDisplay();
  if (!dialog.open) dialog.showModal();
}
function closeCalculator(): void {
  const dialog = document.querySelector<HTMLDialogElement>('#calculator-dialog');
  if (dialog?.open) dialog.close();
  calculatorIndex = null;
  calculatorExpression = '';
  calculatorHasEdited = false;
}
function handleCalculatorKey(key: string): void {
  if (calculatorIndex === null) return;
  if (key === 'AC') {
    calculatorExpression = '0';
    calculatorHasEdited = true;
  } else if (key === 'backspace') {
    calculatorHasEdited = true;
    calculatorExpression = calculatorExpression.slice(0, -1) || '0';
  } else if (key === '=') {
    const result = evaluateCalculatorExpression(calculatorExpression);
    if (result === undefined) {
      showToast(t('invalidCalc'));
      return;
    }
    calculatorExpression = formatAmount(result, state.currencies[calculatorIndex], state.locale);
    calculatorHasEdited = true;
  } else if (/^\d$/.test(key) || key === '.') {
    if (!calculatorHasEdited) {
      calculatorExpression = '';
      calculatorHasEdited = true;
    }
    if (key === '.') {
      const currentToken = calculatorExpression.split(/[+\-×÷()]/).pop() ?? '';
      if (currentToken.includes('.')) return;
      if (!currentToken || calculatorExpression.endsWith('(')) calculatorExpression += '0';
    }
    calculatorExpression += key;
  } else if (['+', '-', '*', '/'].includes(key)) {
    if (!calculatorHasEdited) calculatorHasEdited = true;
    const operator = key === '*' ? '×' : key === '/' ? '÷' : key === '-' ? '−' : '+';
    calculatorExpression = calculatorExpression.replace(/[+\-×÷]$/, '') || '0';
    calculatorExpression += operator;
  } else if (key === '(' || key === ')') {
    if (!calculatorHasEdited) {
      calculatorExpression = '';
      calculatorHasEdited = true;
    }
    calculatorExpression += key;
  }
  updateCalculatorDisplay();
}
function applyCalculator(): void {
  if (calculatorIndex === null) return;
  const result = evaluateCalculatorExpression(calculatorExpression);
  if (result === undefined) {
    showToast(t('invalidCalc'));
    return;
  }
  const index = calculatorIndex;
  getInput(index).value = formatAmount(result, state.currencies[index], state.locale);
  handleInput(index);
  closeCalculator();
}
function setHelpTab(tab: 'iphone' | 'android'): void {
  document.querySelectorAll<HTMLButtonElement>('[data-help-tab]').forEach((button) => {
    const active = button.dataset.helpTab === tab;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-selected', String(active));
  });
  document.querySelector<HTMLElement>('#help-panel-iphone')?.toggleAttribute('hidden', tab !== 'iphone');
  document.querySelector<HTMLElement>('#help-panel-android')?.toggleAttribute('hidden', tab !== 'android');
}
function openHelpDialog(): void {
  const dialog = document.querySelector<HTMLDialogElement>('#help-dialog');
  if (!dialog) return;
  setHelpTab('iphone');
  if (!dialog.open) dialog.showModal();
}
function closeHelpDialog(): void { document.querySelector<HTMLDialogElement>('#help-dialog')?.close(); }
document.addEventListener('click', (event) => {
  if (!(event.target instanceof HTMLElement)) return;
  const keyButton = event.target.closest<HTMLButtonElement>('[data-calc-key]');
  if (keyButton) {
    handleCalculatorKey(keyButton.dataset.calcKey ?? '');
    return;
  }
  if (event.target.closest('#calculator-close, #calculator-cancel')) {
    closeCalculator();
    return;
  }
  if (event.target.closest('#calculator-apply')) {
    applyCalculator();
    return;
  }
  if (event.target.closest('#help-button')) {
    openHelpDialog();
    return;
  }
  if (event.target.closest('#help-close, #help-done')) {
    closeHelpDialog();
    return;
  }
  const helpTab = event.target.closest<HTMLButtonElement>('[data-help-tab]')?.dataset.helpTab;
  if (helpTab === 'iphone' || helpTab === 'android') setHelpTab(helpTab);
});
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

function setCatFrame(sheet: CatSheet, frame: number): void {
  const sprite = document.querySelector<HTMLImageElement>('#cat-sprite');
  if (!sprite) return;
  const frames = CAT_FRAMES[sheet];
  const frameIndex = ((frame % frames.length) + frames.length) % frames.length;
  const source = frames[frameIndex];
  const key = `${sheet}:${frameIndex}`;
  if (sprite.dataset.frame === key) return;
  sprite.src = source;
  sprite.dataset.frame = key;
}
function setCatMode(mode: CatMode): void {
  const cat = document.querySelector<HTMLDivElement>('#cat');
  const interactionMode = mode === 'play' || mode === 'angry' || mode.startsWith('jump') || mode.startsWith('walk');
  if (!cat || (catPlaying && !interactionMode)) return;
  cat.dataset.mode = mode;
  cat.dataset.side = currentCatSide;
  cat.classList.remove('is-walking', 'is-jumping', 'is-playing', 'is-angry', 'is-idle-sit', 'is-idle-groom', 'is-idle-lie');
  if (mode.startsWith('walk')) cat.classList.add('is-walking');
  if (mode.startsWith('jump')) cat.classList.add('is-jumping');
  if (mode === 'play') cat.classList.add('is-playing');
  if (mode === 'angry') cat.classList.add('is-angry');
  if (mode === 'idle-sit') cat.classList.add('is-idle-sit');
  if (mode === 'idle-groom') cat.classList.add('is-idle-groom');
  if (mode === 'idle-lie') cat.classList.add('is-idle-lie');
  window.clearInterval(catFrameTimer);
  window.clearTimeout(catPlayTimer);
  catFrameTimer = 0;
  catPlayTimer = 0;
  let frame = 0;
  const update = () => {
    if (mode === 'idle-sit') setCatFrame('idle', 0);
    else if (mode === 'idle-groom') setCatFrame('idle', 1);
    else if (mode === 'idle-lie') setCatFrame('idle', 2);
    else if (mode === 'play') setCatFrame('play', frame++);
    else if (mode === 'angry') setCatFrame('angry', frame++);
    else setCatFrame(mode.startsWith('jump') ? 'jump' : 'run', frame++);
  };
  update();
  if (mode === 'walk-right' || mode === 'walk-left' || mode === 'play' || mode === 'angry' || mode.startsWith('jump')) catFrameTimer = window.setInterval(update, mode.startsWith('jump') ? 130 : mode === 'play' ? CAT_PLAY_FRAME_MS : mode === 'angry' ? CAT_ANGRY_FRAME_MS : 150);
}
const CAT_INTERACTIVE_SELECTOR = '.currency-card select, .currency-card input, .currency-card button, .top-controls button, .locale-picker select, .telegram-link, .footer a';

function clampCatPoint(point: { x: number; y: number }, shell: DOMRect): { x: number; y: number } {
  return {
    x: Math.max(0, Math.min(shell.width - CAT_WIDTH, point.x)),
    y: Math.max(0, Math.min(shell.height - CAT_HEIGHT, point.y)),
  };
}

function catPointIsClear(point: { x: number; y: number }, shell: DOMRect): boolean {
  const sprite = { left: shell.left + point.x, top: shell.top + point.y, right: shell.left + point.x + CAT_WIDTH, bottom: shell.top + point.y + CAT_HEIGHT };
  return [...document.querySelectorAll<HTMLElement>(CAT_INTERACTIVE_SELECTOR)].every((element) => {
    const rect = element.getBoundingClientRect();
    return sprite.right <= rect.left - CAT_SAFE_GAP || sprite.left >= rect.right + CAT_SAFE_GAP || sprite.bottom <= rect.top - CAT_SAFE_GAP || sprite.top >= rect.bottom + CAT_SAFE_GAP;
  });
}

function safeCatPoint(slot: number, preferred: { x: number; y: number }, shell: DOMRect, includeCardFallback = true): { x: number; y: number } | undefined {
  const card = getCard(slot);
  if (!card) return undefined;
  const cardRect = card.getBoundingClientRect();
  const bottomY = cardRect.bottom - shell.top - CAT_HEIGHT - 7;
  const leftX = cardRect.left - shell.left + 7;
  const rightX = cardRect.left - shell.left + cardRect.width - CAT_WIDTH - 7;
  const candidates = includeCardFallback ? [
    preferred,
    { x: preferred.x, y: bottomY },
    { x: leftX, y: bottomY },
    { x: rightX, y: bottomY },
    { x: leftX, y: bottomY - CAT_HEIGHT - CAT_SAFE_GAP },
    { x: rightX, y: bottomY - CAT_HEIGHT - CAT_SAFE_GAP },
  ] : [preferred];
  const seen = new Set<string>();
  for (const candidate of candidates) {
    const point = clampCatPoint(candidate, shell);
    const key = `${point.x}:${point.y}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (catPointIsClear(point, shell)) return point;
  }
  return undefined;
}

function cardCatPoint(slot: number, mode: CatMode, edge: 'left' | 'right', yOffset = 0): { x: number; y: number } | undefined {
  const card = getCard(slot);
  if (!card) return undefined;
  const shell = app.querySelector<HTMLElement>('.app-shell')!.getBoundingClientRect();
  const cardRect = card.getBoundingClientRect();
  const amountRect = card.querySelector('.amount-row')?.getBoundingClientRect();
  const rightSide = edge === 'right';
  const x = Math.max(0, Math.min(shell.width - CAT_WIDTH, cardRect.left - shell.left + (rightSide ? cardRect.width - CAT_WIDTH - 7 : 7)));
  const yBase = mode === 'play' && amountRect ? amountRect.top - shell.top + amountRect.height / 2 - CAT_HEIGHT / 2 : cardRect.top - shell.top + cardRect.height - CAT_HEIGHT - 7;
  const y = Math.max(0, Math.min(shell.height - CAT_HEIGHT, yBase + yOffset));
  return safeCatPoint(slot, { x, y }, shell);
}

function jumpModeBetween(fromSlot: number, toSlot: number): 'jump-up' | 'jump-down' {
  const from = getCard(fromSlot)?.getBoundingClientRect();
  const to = getCard(toSlot)?.getBoundingClientRect();
  if (!from || !to) return 'jump-up';
  const verticalDelta = to.top - from.top;
  if (Math.abs(verticalDelta) > 8) return verticalDelta > 0 ? 'jump-down' : 'jump-up';
  return 'jump-up';
}

function facingSideBetween(startX: number, targetX: number, fallback: 'left' | 'right'): 'left' | 'right' {
  if (Math.abs(targetX - startX) < 2) return fallback;
  return targetX > startX ? 'right' : 'left';
}

function edgeForCatPoint(slot: number, point: { x: number; y: number }): 'left' | 'right' {
  const card = getCard(slot);
  const shell = app.querySelector<HTMLElement>('.app-shell')?.getBoundingClientRect();
  if (!card || !shell) return currentCatEdge;
  const rect = card.getBoundingClientRect();
  const center = rect.left - shell.left + rect.width / 2;
  return point.x + CAT_WIDTH / 2 < center ? 'left' : 'right';
}

function facingSideAtEdge(edge: 'left' | 'right'): 'left' | 'right' {
  return edge === 'left' ? 'right' : 'left';
}
function setCatCoordinates(point: { x: number; y: number }, slot = currentCatSlot, edge = currentCatEdge): void {
  const cat = document.querySelector<HTMLDivElement>('#cat');
  if (!cat) return;
  currentCatSlot = slot;
  currentCatEdge = edge;
  cat.style.setProperty('--cat-x', String(point.x) + 'px');
  cat.style.setProperty('--cat-y', String(point.y) + 'px');
}
function setCatPoint(point: { x: number; y: number }, mode: CatMode, side: 'left' | 'right', slot = currentCatSlot, edge = currentCatEdge): void {
  const cat = document.querySelector<HTMLDivElement>('#cat');
  const interactionMode = mode === 'play' || mode === 'angry' || mode.startsWith('jump') || mode.startsWith('walk');
  if (!cat || (catPlaying && !interactionMode)) return;
  currentCatSide = side;
  setCatCoordinates(point, slot, edge);
  setCatMode(mode);
}
function moveCatToCard(slot: number, mode: CatMode = 'walk-right', side: 'left' | 'right' = currentCatSide, edge: 'left' | 'right' = side, yOffset = 0): void {
  const point = cardCatPoint(slot, mode, edge, yOffset);
  if (!point) return;
  setCatPoint(point, mode, side, slot, edge);
}
function amountTextWidth(input: HTMLInputElement): number {
  const styles = getComputedStyle(input);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return input.value.length * Number.parseFloat(styles.fontSize || '32');
  context.font = styles.font;
  const letterSpacing = Number.parseFloat(styles.letterSpacing) || 0;
  return Math.max(0, context.measureText(input.value).width + Math.max(0, input.value.length - 1) * letterSpacing);
}
function amountCatPoint(slot: number): { x: number; y: number } | undefined {
  const card = getCard(slot);
  const input = card?.querySelector<HTMLInputElement>('.amount-input');
  if (!card || !input) return undefined;
  const shell = app.querySelector<HTMLElement>('.app-shell')!.getBoundingClientRect();
  const inputRect = input.getBoundingClientRect();
  const maxXInInput = Math.max(0, inputRect.width - CAT_WIDTH);
  const textEnd = Math.min(maxXInInput, amountTextWidth(input) + 7);
  const actions = card.querySelector<HTMLElement>('.amount-actions')?.getBoundingClientRect();
  const maxBeforeActions = actions ? actions.left - shell.left - CAT_WIDTH - CAT_SAFE_GAP : shell.width - CAT_WIDTH;
  const x = Math.max(0, Math.min(shell.width - CAT_WIDTH, Math.min(inputRect.left - shell.left + textEnd, maxBeforeActions)));
  const y = Math.max(0, Math.min(shell.height - CAT_HEIGHT, inputRect.bottom - shell.top + CAT_SAFE_GAP));
  return safeCatPoint(slot, { x, y }, shell, false);
}

function cancelCatMotion(): void {
  if (catMotionFrame) window.cancelAnimationFrame(catMotionFrame);
  catMotionFrame = 0;
  document.querySelector<HTMLDivElement>('#cat')?.classList.remove('is-jump-controlled');
}

function animateCatJump(
  start: { x: number; y: number },
  landing: { x: number; y: number },
  mode: 'jump-up' | 'jump-down',
  side: 'left' | 'right',
  startSlot: number,
  landingSlot: number,
  startEdge: 'left' | 'right',
  landingEdge: 'left' | 'right',
  token: number,
  onLanded: () => void,
): void {
  const cat = document.querySelector<HTMLDivElement>('#cat');
  if (!cat) return;
  cancelCatMotion();
  cat.classList.add('is-jump-controlled');
  const total = CAT_JUMP_LAUNCH_MS + CAT_JUMP_TRAVEL_MS + CAT_JUMP_LAND_MS;
  const arcHeight = Math.min(86, Math.max(48, 42 + Math.abs(landing.y - start.y) * 0.18));
  const started = performance.now();
  setCatPoint(start, mode, side, startSlot, startEdge);
  setCatFrame('jump', 0);
  const tick = (now: number) => {
    const progress = Math.min(1, Math.max(0, (now - started) / total));
    const eased = progress * progress * (3 - 2 * progress);
    const point = {
      x: start.x + (landing.x - start.x) * eased,
      y: start.y + (landing.y - start.y) * eased - Math.sin(progress * Math.PI) * arcHeight,
    };
    setCatCoordinates(point, progress < 1 ? startSlot : landingSlot, progress < 1 ? startEdge : landingEdge);
    if (progress >= 0.86) setCatFrame('jump', 3);
    else if (progress >= 0.48) setCatFrame('jump', 2);
    else if (progress >= 0.14) setCatFrame('jump', 1);
    else setCatFrame('jump', 0);
    if (progress < 1) {
      catMotionFrame = window.requestAnimationFrame(tick);
      return;
    }
    catMotionFrame = 0;
    window.clearTimeout(catPlayTimer);
    catPlayTimer = window.setTimeout(() => {
      if (token !== catLifeToken) return;
      cat.classList.remove('is-jump-controlled');
      onLanded();
    }, CAT_JUMP_SETTLE_MS);
  };
  catMotionFrame = window.requestAnimationFrame(tick);
}

function catPlay(sourceIndex: number): void {
  window.clearTimeout(catTimer);
  window.clearTimeout(catPlayTimer);
  cancelCatMotion();
  catPlaying = false;
  const token = ++catLifeToken;
  const targets = state.currencies.map((_, index) => index).filter((index) => index !== sourceIndex);
  const target = targets[Math.floor(Math.random() * targets.length)];
  const cat = document.querySelector<HTMLDivElement>('#cat');
  if (!cat || target === undefined) return;
  const startX = Number.parseFloat(cat.style.getPropertyValue('--cat-x')) || 0;
  const startY = Number.parseFloat(cat.style.getPropertyValue('--cat-y')) || 0;
  const startSlot = currentCatSlot;
  const startEdge = currentCatEdge;
  const jumpMode = jumpModeBetween(currentCatSlot, target);
  const landing = amountCatPoint(target) ?? cardCatPoint(target, jumpMode, currentCatEdge);
  if (!landing) return;
  catPlaying = true;
  const jumpSide = facingSideBetween(startX, landing.x, currentCatSide);
  const landingEdge = edgeForCatPoint(target, landing);
  const schedulePlay = (callback: () => void, delay: number): void => {
    window.clearTimeout(catPlayTimer);
    catPlayTimer = window.setTimeout(() => {
      if (token !== catLifeToken) return;
      callback();
    }, delay);
  };
  animateCatJump({ x: startX, y: startY }, landing, jumpMode, jumpSide, startSlot, target, startEdge, landingEdge, token, () => {
    setCatPoint(landing, 'play', facingSideAtEdge(landingEdge), target, landingEdge);
    schedulePlay(() => {
      if (token !== catLifeToken) return;
      catPlaying = false;
      setCatPoint(landing, 'idle-sit', facingSideAtEdge(landingEdge), target, landingEdge);
      catTimer = window.setTimeout(() => { if (token === catLifeToken) startCatLife(); }, CAT_SIT_MS);
    }, CAT_PLAY_HOLD_MS);
  });
}

function currentCatPoint(): { x: number; y: number } {
  const cat = document.querySelector<HTMLDivElement>('#cat');
  const shell = app.querySelector<HTMLElement>('.app-shell')?.getBoundingClientRect();
  const rect = cat?.getBoundingClientRect();
  if (shell && rect) return { x: rect.left - shell.left, y: rect.top - shell.top };
  return {
    x: Number.parseFloat(cat?.style.getPropertyValue('--cat-x') ?? '') || 0,
    y: Number.parseFloat(cat?.style.getPropertyValue('--cat-y') ?? '') || 0,
  };
}

function catBecomeAngry(): void {
  window.clearTimeout(catTimer);
  window.clearTimeout(catPlayTimer);
  window.clearTimeout(catAngryTimer);
  cancelCatMotion();
  catLifeToken += 1;
  catPlaying = true;
  const point = currentCatPoint();
  const cat = document.querySelector<HTMLDivElement>('#cat');
  cat?.classList.add('is-snap');
  setCatCoordinates(point, currentCatSlot, currentCatEdge);
  void cat?.offsetWidth;
  setCatPoint(point, 'angry', currentCatSide, currentCatSlot, currentCatEdge);
  cat?.classList.remove('is-snap');
  setCatFrame('angry', 0);
  catAngryTimer = window.setTimeout(() => {
    catPlaying = false;
    setCatPoint(currentCatPoint(), 'idle-sit', currentCatSide, currentCatSlot, currentCatEdge);
    catTimer = window.setTimeout(startCatLife, CAT_SIT_MS);
  }, CAT_ANGRY_HOLD_MS);
}

function fleeCat(): void {
  window.clearTimeout(catTimer);
  window.clearTimeout(catPlayTimer);
  window.clearTimeout(catAngryTimer);
  cancelCatMotion();
  const token = ++catLifeToken;
  const cat = document.querySelector<HTMLDivElement>('#cat');
  const targets = [0, 1, 2].filter((slot) => slot !== currentCatSlot);
  const target = targets[Math.floor(Math.random() * targets.length)];
  if (!cat || target === undefined) return;
  const escapeEdge: 'left' | 'right' = currentCatEdge === 'left' ? 'right' : 'left';
  const runMode: CatMode = escapeEdge === 'right' ? 'walk-right' : 'walk-left';
  const runPoint = cardCatPoint(currentCatSlot, runMode, escapeEdge);
  const landingEdge: 'left' | 'right' = Math.random() < 0.5 ? 'left' : 'right';
  const jumpMode = jumpModeBetween(currentCatSlot, target);
  const landing = cardCatPoint(target, jumpMode, landingEdge);
  if (!runPoint || !landing) return;
  const jumpSide = facingSideBetween(runPoint.x, landing.x, escapeEdge);
  catPlaying = true;
  cat.classList.add('is-fleeing');
  const schedule = (callback: () => void, delay: number): void => {
    window.clearTimeout(catPlayTimer);
    catPlayTimer = window.setTimeout(() => {
      if (token !== catLifeToken) return;
      callback();
    }, delay);
  };
  setCatPoint(runPoint, runMode, escapeEdge, currentCatSlot, escapeEdge);
  schedule(() => {
    animateCatJump(runPoint, landing, jumpMode, jumpSide, currentCatSlot, target, escapeEdge, landingEdge, token, () => {
      catPlaying = false;
      cat.classList.remove('is-fleeing');
      setCatPoint(landing, 'idle-sit', facingSideAtEdge(landingEdge), target, landingEdge);
      catTimer = window.setTimeout(() => { if (token === catLifeToken) startCatLife(); }, CAT_SIT_MS);
    });
  }, CAT_FLEE_RUN_MS);
}

function handleCatClick(clickCount = 1): void {
  if (clickCount >= 2) {
    window.clearTimeout(catClickTimer);
    catClickTimer = 0;
    fleeCat();
    return;
  }
  if (catClickTimer) {
    window.clearTimeout(catClickTimer);
    catClickTimer = 0;
    fleeCat();
    return;
  }
  catBecomeAngry();
  catClickTimer = window.setTimeout(() => { catClickTimer = 0; }, CAT_CLICK_WINDOW_MS);
}

document.addEventListener('click', (event) => {
  if (event.target instanceof HTMLElement && event.target.closest('#cat')) handleCatClick(event instanceof MouseEvent ? event.detail : 1);
});
document.addEventListener('keydown', (event) => {
  if ((event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLElement && event.target.closest('#cat')) {
    event.preventDefault();
    handleCatClick();
  }
});

function startCatLife(): void {
  window.clearTimeout(catTimer);
  window.clearTimeout(catPlayTimer);
  cancelCatMotion();
  catPlaying = false;
  const token = ++catLifeToken;
  const randomSide = (): 'left' | 'right' => Math.random() < 0.5 ? 'left' : 'right';
  const randomOtherCard = (slot: number): number => {
    const candidates = [0, 1, 2].filter((candidate) => candidate !== slot);
    return candidates[Math.floor(Math.random() * candidates.length)] ?? slot;
  };
  const randomIdlePause = (): number => CAT_IDLE_PAUSE_MIN_MS + Math.random() * (CAT_IDLE_PAUSE_MAX_MS - CAT_IDLE_PAUSE_MIN_MS);
  const schedule = (callback: () => void, delay: number) => {
    window.clearTimeout(catTimer);
    catTimer = window.setTimeout(() => { if (token === catLifeToken) callback(); }, delay);
  };
  const idleAtCard = (slot: number) => {
    if (currentCatSlot !== slot) return;
    setCatMode('idle-sit');
    schedule(() => {
      if (currentCatSlot !== slot) return;
      setCatMode('idle-groom');
      schedule(() => {
        if (currentCatSlot !== slot) return;
        setCatMode('idle-lie');
        schedule(() => moveToRandomPosition(slot), CAT_LIE_MS + randomIdlePause());
      }, CAT_GROOM_MS);
    }, CAT_SIT_MS);
  };
  const jumpToCard = (target: number, travelSide: 'left' | 'right', landingEdge: 'left' | 'right') => {
    const cat = document.querySelector<HTMLDivElement>('#cat');
    const landingMode = jumpModeBetween(currentCatSlot, target);
    const landing = cardCatPoint(target, landingMode, landingEdge);
    if (!cat || !landing) return;
    const startX = Number.parseFloat(cat.style.getPropertyValue('--cat-x')) || 0;
    const startY = Number.parseFloat(cat.style.getPropertyValue('--cat-y')) || 0;
    const startSlot = currentCatSlot;
    const startEdge = currentCatEdge;
    const jumpSide = facingSideBetween(startX, landing.x, travelSide);
    animateCatJump({ x: startX, y: startY }, landing, landingMode, jumpSide, startSlot, target, startEdge, landingEdge, token, () => {
      setCatPoint(landing, 'idle-sit', facingSideAtEdge(landingEdge), target, landingEdge);
      schedule(() => idleAtCard(target), CAT_SETTLE_MS);
    });
  };
  const moveToRandomPosition = (slot: number) => {
    if (currentCatSlot !== slot) return;
    if (Math.random() < 0.45) {
      const oppositeEdge = currentCatEdge === 'left' ? 'right' : 'left';
      const edge = Math.random() < 0.75 ? oppositeEdge : randomSide();
      const mode: CatMode = edge === 'right' ? 'walk-right' : 'walk-left';
      moveCatToCard(slot, mode, edge, edge);
      schedule(() => idleAtCard(slot), CAT_RUN_MS + 50);
      return;
    }
    const target = randomOtherCard(slot);
    const travelSide = target > slot ? 'right' : 'left';
    jumpToCard(target, travelSide, randomSide());
  };
  const cat = document.querySelector<HTMLDivElement>('#cat');
  cat?.classList.add('is-initializing');
  moveCatToCard(currentCatSlot, 'idle-sit', currentCatSide, currentCatEdge);
  window.requestAnimationFrame(() => cat?.classList.remove('is-initializing'));
  idleAtCard(currentCatSlot);
}

async function init(): Promise<void> { const stored = await loadState(); if (stored) state = { ...stored, locale: sanitizeLocale(stored.locale), currencies: sanitizeCurrencies(stored.currencies, stored.rates), amounts: sanitizeAmounts(stored.amounts), sourceIndex: Math.max(0, Math.min(2, stored.sourceIndex)) }; currentAmounts = [...state.amounts] as [string, string, string]; renderShell(); renderCards(); renderConnection(); document.querySelector<HTMLButtonElement>('#refresh-button')!.addEventListener('click', () => { if (!navigator.onLine) { showToast('connection lost'); return; } void updateRates(true); }); document.querySelector<HTMLButtonElement>('#manual-button')!.addEventListener('click', openManualDialog); document.querySelector<HTMLSelectElement>('#locale-select')!.addEventListener('change', (event) => applyLocale((event.target as HTMLSelectElement).value as Locale)); document.querySelector<HTMLFormElement>('#manual-form')!.addEventListener('submit', (event) => void saveManualRate(event)); window.addEventListener('online', () => { renderConnection(); void updateRates(); }); window.addEventListener('offline', renderConnection); window.addEventListener('pageshow', () => { if (shouldRefresh(state.rates)) void updateRates(); }); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && shouldRefresh(state.rates)) void updateRates(); }); window.setInterval(() => { if (shouldRefresh(state.rates)) void updateRates(); }, 15 * 60 * 1000); if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => undefined); startCatLife(); if (navigator.onLine && (shouldRefresh(state.rates) || state.rates.source === 'fallback')) void updateRates(); }
void init();
