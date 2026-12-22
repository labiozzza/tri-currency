import './styles.css';
import { calculateAmounts, formatAmount, formatInputValue, fromUsd, parseAmount, toUsd } from './conversion';
import { persistRates, refreshRates, shouldRefresh } from './rates';
import { defaultState, loadState, sanitizeAmounts, sanitizeCurrencies, sanitizeLocale, saveState } from './storage';
import type { CurrencyCode, Locale, RatesSnapshot, SavedState } from './types';

const COPY: Record<Locale, Record<string, string>> = {
  ru: { manual: 'КУРС', manualTitle: 'РУЧНОЙ КУРС', manualCopy: 'Укажите курс каждой выбранной валюты к доллару США.', save: 'СОХРАНИТЬ', cancel: 'ОТМЕНА', refresh: 'ОБНОВИТЬ КУРС', select: 'Выберите валюту', clear: 'ОЧИСТИТЬ', calculator: 'КАЛЬК', calculatorTitle: 'КАЛЬКУЛЯТОР', calculatorApply: 'ПРИМЕНИТЬ', calculatorCancel: 'ЗАКРЫТЬ', invalidCalc: 'ПРОВЕРЬТЕ ВЫРАЖЕНИЕ', calculated: 'ПЕРЕСЧИТАНО', base: 'БАЗОВАЯ', telegram: 'Мой телеграм канал — рассказываю, как иду к финансовой свободе — подписывайся', invalid: 'Введите положительные курсы', saved: 'КУРС СОХРАНЁН', help: 'ПОМОЩЬ', helpTitle: 'КАК ДОБАВИТЬ PWA', iphone: 'IPHONE', android: 'ANDROID', installStep1: 'Открой сайт в Safari.', installStep2: 'Нажми «Поделиться».', installStep3: 'Выбери «На экран Домой» и подтверди.', installStep4: 'Запускай конвертер с иконки как приложение.', androidStep1: 'Открой сайт в Chrome.', androidStep2: 'Нажми ⋮ в правом верхнем углу.', androidStep3: 'Выбери «Установить приложение» или «Добавить на главный экран».', androidStep4: 'Подтверди установку и запускай с иконки.' },
  en: { manual: 'RATE', manualTitle: 'MANUAL RATE', manualCopy: 'Set the rate of each selected currency against the US dollar.', save: 'SAVE', cancel: 'CANCEL', refresh: 'REFRESH RATES', select: 'Choose a currency', clear: 'CLEAR', calculator: 'CALC', calculatorTitle: 'CALCULATOR', calculatorApply: 'APPLY', calculatorCancel: 'CLOSE', invalidCalc: 'CHECK THE EXPRESSION', calculated: 'CALCULATED', base: 'BASE', telegram: 'My Telegram channel — sharing my journey to financial freedom — subscribe', invalid: 'Enter positive rates', saved: 'RATE SAVED', help: 'HELP', helpTitle: 'HOW TO ADD THE PWA', iphone: 'IPHONE', android: 'ANDROID', installStep1: 'Open the site in Safari.', installStep2: 'Tap Share.', installStep3: 'Choose “Add to Home Screen” and confirm.', installStep4: 'Launch the converter from its icon like an app.', androidStep1: 'Open the site in Chrome.', androidStep2: 'Tap ⋮ in the top right.', androidStep3: 'Choose “Install app” or “Add to Home screen”.', androidStep4: 'Confirm and launch it from the icon.' },
};

const EXTRA_COPY: Record<Locale, Record<string, string>> = {
  ru: {
    settings: 'НАСТРОЙКИ', about: 'О ПРОЕКТЕ', settingsTitle: 'НАСТРОЙКИ ВИДА', aboutTitle: 'О MONEYFLIP',
    theme: 'Тема оформления', themeSystem: 'Авто · по системе', themeLight: 'Светлая', themeDark: 'Тёмная', themeRetro: 'DOOM ретро',
    catLabel: 'Декоративный котик и анимация', motionNote: 'Уменьшение движения учитывается по настройкам устройства.',
    aboutBody: 'Компактный конвертер валют. Курсы и суммы сохраняются на этом устройстве для работы офлайн.',
    language: 'Язык', rateLive: 'Актуальный курс', rateCached: 'Сохранённый курс', rateOffline: 'Офлайн · последний сохранённый курс',
    rateManual: 'Ручной курс', rateFallback: 'Резервный курс · дата недоступна', dateUnavailable: 'дата недоступна',
    updated: 'Курсы обновлены', updateFailed: 'Не удалось обновить курсы', offline: 'Нет подключения', copied: 'СКОПИРОВАНО',
  },
  en: {
    settings: 'SETTINGS', about: 'ABOUT', settingsTitle: 'DISPLAY SETTINGS', aboutTitle: 'ABOUT MONEYFLIP',
    theme: 'Theme', themeSystem: 'Auto · system', themeLight: 'Light', themeDark: 'Dark', themeRetro: 'DOOM retro',
    catLabel: 'Decorative cat and animation', motionNote: 'The device Reduce Motion setting is respected.',
    aboutBody: 'A compact currency converter. Rates and amounts are saved on this device for offline use.',
    language: 'Language', rateLive: 'Current rate', rateCached: 'Saved rate', rateOffline: 'Offline · last saved rate',
    rateManual: 'Manual rate', rateFallback: 'Fallback rate · date unavailable', dateUnavailable: 'date unavailable',
    updated: 'Rates updated', updateFailed: 'Could not update rates', offline: 'No connection', copied: 'COPIED',
  },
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
type AppTheme = 'system' | 'light' | 'dark' | 'retro';
interface UiPreferences { theme: AppTheme; catEnabled: boolean; }
const PREFS_KEY = 'tri-currency-ui-prefs-v1';
let preferences: UiPreferences = { theme: 'system', catEnabled: true };
let ratesUpdatedThisSession = false;
type CatSheet = 'run' | 'jump' | 'idle' | 'play' | 'angry';
type CatMode = 'walk-right' | 'walk-left' | 'jump-down' | 'jump-up' | 'play' | 'angry' | 'idle-sit' | 'idle-groom' | 'idle-lie';
type CatFrameScale = { x: number; y: number };
const CAT_FRAMES: Record<CatSheet, string[]> = {
  run: [0, 1, 2, 3, 4].map((frame) => `./cat/run-${frame}.png`),
  jump: [0, 1, 2, 3].map((frame) => `./cat/jump-${frame}.png`),
  idle: [0, 1, 2].map((frame) => `./cat/idle-${frame}.png`),
  play: [0, 1, 2, 3].map((frame) => `./cat/play-${frame}.png`),
  angry: [2, 3, 0, 1].map((frame) => `./cat/angry-${frame}.png`),
};
const CAT_FRAME_SCALES: Record<CatSheet, CatFrameScale[]> = {
  run: [{ x: 1, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 1 }],
  jump: [{ x: 0.86, y: 1.18 }, { x: 1.15, y: 1.02 }, { x: 0.98, y: 1.03 }, { x: 0.96, y: 1.03 }],
  idle: [{ x: 1, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 1 }],
  play: [{ x: 1.56, y: 1.47 }, { x: 1.5, y: 1.47 }, { x: 1.51, y: 1.47 }, { x: 1.52, y: 1.47 }],
  angry: [{ x: 1, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 1 }, { x: 1, y: 1 }],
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
const CAT_PLAY_SCALE_X = 1.56;
const CAT_PLAY_VISUAL_EXTRA_X = (CAT_WIDTH * CAT_PLAY_SCALE_X - CAT_WIDTH) / 2;
const CAT_SIT_MS = 3200;
const CAT_GROOM_MS = 1100;
const CAT_LIE_MS = 1500;
const CAT_IDLE_PAUSE_MIN_MS = 2000;
const CAT_IDLE_PAUSE_MAX_MS = 4500;
const CAT_SETTLE_MS = 350;
const app = document.querySelector<HTMLDivElement>('#app')!;
const t = (key: string): string => COPY[state.locale][key] ?? EXTRA_COPY[state.locale][key] ?? key;

function currencyName(code: CurrencyCode): string { try { return new Intl.DisplayNames([state.locale === 'ru' ? 'ru' : 'en'], { type: 'currency' }).of(code) ?? code; } catch { return code; } }
function currencySymbol(code: CurrencyCode): string { try { return new Intl.NumberFormat('en-US', { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol' }).formatToParts(1).find((part) => part.type === 'currency')?.value ?? code; } catch { return code; } }
function flagFor(code: CurrencyCode): string { return FLAGS[code] ?? '◈'; }
function availableCodes(): string[] { return [...new Set([...COMMON_CODES, ...Object.keys(state.rates.rates).sort()])].filter((code) => state.rates.rates[code] || code === 'USD'); }
function getInput(index: number): HTMLInputElement { return document.querySelector<HTMLInputElement>(`#amount-${index}`)!; }
function getCard(index: number): HTMLElement { return document.querySelector<HTMLElement>(`[data-slot="${index}"]`)!; }

function motionReduced(): boolean { return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false; }
function readPreferences(): UiPreferences {
  try {
    const value = JSON.parse(localStorage.getItem(PREFS_KEY) ?? 'null') as Partial<UiPreferences> | null;
    const theme = value?.theme === 'light' || value?.theme === 'dark' || value?.theme === 'retro' ? value.theme : 'system';
    return { theme, catEnabled: typeof value?.catEnabled === 'boolean' ? value.catEnabled : true };
  } catch { return { theme: 'system', catEnabled: true }; }
}
function persistPreferences(): void { try { localStorage.setItem(PREFS_KEY, JSON.stringify(preferences)); } catch { /* app remains usable if storage is unavailable */ } }
function applyTheme(theme: AppTheme): void {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme === 'light' ? 'light' : theme === 'dark' || theme === 'retro' ? 'dark' : 'light dark';
}
function setTheme(theme: AppTheme): void {
  preferences.theme = theme;
  applyTheme(theme);
  persistPreferences();
}
function setCatEnabled(enabled: boolean): void {
  preferences.catEnabled = enabled;
  persistPreferences();
  const cat = document.querySelector<HTMLDivElement>('#cat');
  if (!cat) return;
  cat.hidden = !enabled;
  cat.setAttribute('aria-hidden', String(!enabled));
  cat.tabIndex = enabled ? 0 : -1;
  if (enabled) {
    startCatLife();
  } else {
    window.clearTimeout(catTimer);
    window.clearTimeout(catPlayTimer);
    window.clearTimeout(catClickTimer);
    window.clearTimeout(catAngryTimer);
    window.clearInterval(catFrameTimer);
    catFrameTimer = 0;
    catLifeToken += 1;
    catPlaying = false;
    cancelCatMotion();
  }
}
function renderRateStatus(): void {
  const target = document.querySelector<HTMLElement>('#rate-status-text');
  const meta = document.querySelector<HTMLElement>('#rate-meta');
  if (!target || !meta) return;
  const source = state.rates.source;
  let label: string;
  if (state.rates.isManual || source === 'manual') label = t('rateManual');
  else if (source === 'fallback') label = t('rateFallback');
  else if (!navigator.onLine) label = t('rateOffline');
  else label = ratesUpdatedThisSession ? t('rateLive') : t('rateCached');
  const updated = source === 'fallback' || !state.rates.updatedAt ? '' : new Intl.DateTimeFormat(state.locale === 'ru' ? 'ru-RU' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(state.rates.updatedAt));
  target.textContent = updated ? label + ' · ' + updated : label;
  meta.dataset.source = source === 'fallback' ? 'fallback' : state.rates.isManual || source === 'manual' ? 'manual' : !navigator.onLine ? 'offline' : ratesUpdatedThisSession ? 'live' : 'cached';
  meta.classList.toggle('is-offline', !navigator.onLine && source !== 'manual' && source !== 'fallback');
}

function renderShell(): void {
  applyTheme(preferences.theme);
  app.innerHTML = '<main class="app-shell">' +
    '<header class="topbar"><div class="brand"><span class="brand-mark" aria-hidden="true">◉</span><span>MoneyFlip</span></div>' +
    '<label class="locale-picker" aria-label="' + t('language') + '"><select id="locale-select" aria-label="' + t('language') + '"><option value="ru" ' + (state.locale === 'ru' ? 'selected' : '') + '>RU</option><option value="en" ' + (state.locale === 'en' ? 'selected' : '') + '>EN</option></select></label>' +
    '<div class="top-controls">' +
    '<button class="control-button" id="manual-button" type="button"><span data-i18n="manual">' + t('manual') + '</span></button>' +
    '<button class="refresh-button" id="refresh-button" type="button" aria-label="' + t('refresh') + '" title="' + t('refresh') + '"><span class="online-led" id="online-led" aria-hidden="true"></span><span class="refresh-glyph" aria-hidden="true">↻</span></button>' +
    '<button class="icon-button" id="settings-button" type="button" aria-label="' + t('settings') + '" title="' + t('settings') + '">⚙</button>' +
    '<button class="icon-button" id="about-button" type="button" aria-label="' + t('about') + '" title="' + t('about') + '">i</button>' +
    '<button class="icon-button" id="help-button" type="button" aria-label="' + t('help') + '" title="' + t('help') + '">?</button>' +
    '</div></header>' +
    '<div class="rate-meta" id="rate-meta" role="status" aria-live="polite" aria-atomic="true"><span class="rate-dot" aria-hidden="true"></span><span id="rate-status-text"></span></div>' +
    '<section class="currency-list" id="currency-list" aria-label="Currency converter"></section>' +
    '<div class="cat' + (preferences.catEnabled ? '' : ' is-disabled') + '" id="cat" data-mode="walk-right" data-side="right" role="button" tabindex="' + (preferences.catEnabled ? '0' : '-1') + '" aria-hidden="' + String(!preferences.catEnabled) + '" aria-label="' + (state.locale === 'ru' ? 'Декоративный котик' : 'Decorative cat') + '"' + (preferences.catEnabled ? '' : ' hidden') + '><img class="cat-sprite" id="cat-sprite" src="./cat/idle-0.png" alt="" draggable="false" /></div></main>' +
    '<div class="toast" id="toast" role="status" aria-live="polite"></div>' +
    '<dialog id="manual-dialog" aria-labelledby="manual-title"><form method="dialog" id="manual-form"><div class="dialog-heading"><h2 id="manual-title" data-i18n="manualTitle">' + t('manualTitle') + '</h2><button class="dialog-close" id="manual-close" type="button" aria-label="' + t('cancel') + '">×</button></div><p class="dialog-copy" data-i18n="manualCopy">' + t('manualCopy') + '</p><div id="manual-fields"></div><div class="dialog-actions"><button class="secondary-button" id="manual-cancel" type="button" data-i18n="cancel">' + t('cancel') + '</button><button class="primary-button" id="manual-save" type="submit" value="default" data-i18n="save">' + t('save') + '</button></div></form></dialog>' +
    '<dialog id="calculator-dialog" aria-labelledby="calculator-title"><form method="dialog" id="calculator-form"><div class="dialog-heading"><h2 id="calculator-title" data-i18n="calculatorTitle">' + t('calculatorTitle') + '</h2><button class="dialog-close" id="calculator-close" type="button" aria-label="' + t('calculatorCancel') + '">×</button></div><input id="calculator-display" class="calculator-display" type="text" readonly aria-label="' + t('calculatorTitle') + '" /><div class="calculator-keypad" aria-label="' + t('calculatorTitle') + '">' +
    '<button class="calculator-key calculator-key-command" type="button" data-calc-key="AC">AC</button><button class="calculator-key calculator-key-command" type="button" data-calc-key="backspace">⌫</button><button class="calculator-key calculator-key-operator" type="button" data-calc-key="(">(</button><button class="calculator-key calculator-key-operator" type="button" data-calc-key=")">)</button>' +
    '<button class="calculator-key" type="button" data-calc-key="7">7</button><button class="calculator-key" type="button" data-calc-key="8">8</button><button class="calculator-key" type="button" data-calc-key="9">9</button><button class="calculator-key calculator-key-operator" type="button" data-calc-key="/">÷</button>' +
    '<button class="calculator-key" type="button" data-calc-key="4">4</button><button class="calculator-key" type="button" data-calc-key="5">5</button><button class="calculator-key" type="button" data-calc-key="6">6</button><button class="calculator-key calculator-key-operator" type="button" data-calc-key="*">×</button>' +
    '<button class="calculator-key" type="button" data-calc-key="1">1</button><button class="calculator-key" type="button" data-calc-key="2">2</button><button class="calculator-key" type="button" data-calc-key="3">3</button><button class="calculator-key calculator-key-operator" type="button" data-calc-key="-">−</button>' +
    '<button class="calculator-key calculator-key-zero" type="button" data-calc-key="0">0</button><button class="calculator-key" type="button" data-calc-key=".">,</button><button class="calculator-key calculator-key-operator" type="button" data-calc-key="+">+</button><button class="calculator-key calculator-key-equals" type="button" data-calc-key="=">=</button></div><div class="dialog-actions"><button class="secondary-button" id="calculator-cancel" type="button" data-i18n="calculatorCancel">' + t('calculatorCancel') + '</button><button class="primary-button" id="calculator-apply" type="button" data-i18n="calculatorApply">' + t('calculatorApply') + '</button></div></form></dialog>' +
    '<dialog id="settings-dialog" aria-labelledby="settings-title"><form method="dialog"><div class="dialog-heading"><h2 id="settings-title" data-i18n="settingsTitle">' + t('settingsTitle') + '</h2><button class="dialog-close" id="settings-close" type="button" aria-label="' + t('cancel') + '">×</button></div>' +
    '<label class="setting-row" for="theme-select"><span data-i18n="theme">' + t('theme') + '</span><select id="theme-select"><option value="system" data-i18n="themeSystem"' + (preferences.theme === 'system' ? ' selected' : '') + '>' + t('themeSystem') + '</option><option value="light" data-i18n="themeLight"' + (preferences.theme === 'light' ? ' selected' : '') + '>' + t('themeLight') + '</option><option value="dark" data-i18n="themeDark"' + (preferences.theme === 'dark' ? ' selected' : '') + '>' + t('themeDark') + '</option><option value="retro" data-i18n="themeRetro"' + (preferences.theme === 'retro' ? ' selected' : '') + '>' + t('themeRetro') + '</option></select></label>' +
    '<label class="setting-row setting-toggle" for="cat-enabled"><span data-i18n="catLabel">' + t('catLabel') + '</span><input id="cat-enabled" type="checkbox" ' + (preferences.catEnabled ? 'checked' : '') + ' /></label><p class="dialog-copy" data-i18n="motionNote">' + t('motionNote') + '</p><div class="dialog-actions"><button class="primary-button" id="settings-done" type="button" data-i18n="cancel">' + t('cancel') + '</button></div></form></dialog>' +
    '<dialog id="about-dialog" aria-labelledby="about-title"><form method="dialog"><div class="dialog-heading"><h2 id="about-title" data-i18n="aboutTitle">' + t('aboutTitle') + '</h2><button class="dialog-close" id="about-close" type="button" aria-label="' + t('cancel') + '">×</button></div><p class="dialog-copy" data-i18n="aboutBody">' + t('aboutBody') + '</p><a class="about-telegram" href="https://t.me/+Qa71W34me6xlYmFi" target="_blank" rel="noreferrer"><span aria-hidden="true">✈</span> Telegram</a><div class="dialog-actions"><button class="primary-button" id="about-done" type="button" data-i18n="cancel">' + t('cancel') + '</button></div></form></dialog>' +
    '<dialog id="help-dialog" aria-labelledby="help-title"><form method="dialog" class="help-dialog-form"><div class="dialog-heading"><h2 id="help-title" data-i18n="helpTitle">' + t('helpTitle') + '</h2><button class="dialog-close" id="help-close" type="button" aria-label="' + t('cancel') + '">×</button></div>' +
    '<div class="help-tabs" role="tablist"><button class="help-tab is-active" id="help-tab-iphone" type="button" data-help-tab="iphone" role="tab" aria-selected="true" aria-controls="help-panel-iphone" data-i18n="iphone">' + t('iphone') + '</button><button class="help-tab" id="help-tab-android" type="button" data-help-tab="android" role="tab" aria-selected="false" aria-controls="help-panel-android" data-i18n="android">' + t('android') + '</button></div>' +
    '<section class="help-panel" id="help-panel-iphone" role="tabpanel" aria-labelledby="help-tab-iphone"><ol><li data-i18n="installStep1">' + t('installStep1') + '</li><li data-i18n="installStep2">' + t('installStep2') + '</li><li data-i18n="installStep3">' + t('installStep3') + '</li><li data-i18n="installStep4">' + t('installStep4') + '</li></ol></section>' +
    '<section class="help-panel" id="help-panel-android" role="tabpanel" aria-labelledby="help-tab-android" hidden><ol><li data-i18n="androidStep1">' + t('androidStep1') + '</li><li data-i18n="androidStep2">' + t('androidStep2') + '</li><li data-i18n="androidStep3">' + t('androidStep3') + '</li><li data-i18n="androidStep4">' + t('androidStep4') + '</li></ol></section><div class="dialog-actions"><button class="secondary-button" id="help-done" type="button" data-i18n="cancel">' + t('cancel') + '</button></div></form></dialog>';
}

function renderCards(): void {
  const codes = availableCodes();
  const list = document.querySelector<HTMLDivElement>('#currency-list')!;
  list.innerHTML = state.currencies.map((code, index) =>
    '<article class="currency-card" data-slot="' + index + '">' +
    '<div class="card-head"><span class="slot-index" aria-hidden="true">0' + (index + 1) + '</span><div class="currency-picker" title="' + currencyName(code) + '"><span class="currency-picker-label">' + flagFor(code) + ' ' + code + '</span><span class="currency-picker-chevron" aria-hidden="true">⌄</span>' +
    '<select class="currency-select" data-currency-index="' + index + '" aria-label="' + t('select') + ' ' + (index + 1) + ': ' + currencyName(code) + '">' +
    codes.map((option) => '<option value="' + option + '"' + (option === code ? ' selected' : '') + '>' + flagFor(option) + ' ' + option + ' · ' + currencyName(option) + '</option>').join('') + '</select></div></div>' +
    '<div class="amount-row"><input id="amount-' + index + '" class="amount-input" data-input-index="' + index + '" inputmode="decimal" enterkeyhint="done" autocomplete="off" spellcheck="false" aria-label="' + currencyName(code) + ' amount" aria-describedby="rate-status-text" value="' + (currentAmounts[index] ?? '0') + '" />' +
    '<div class="amount-actions"><button class="calculator-button" type="button" data-calculator-index="' + index + '" aria-label="' + t('calculator') + ' ' + (index + 1) + '" title="' + t('calculator') + '"><span class="mini-calculator" aria-hidden="true"><span class="mini-calculator-screen"></span><span class="mini-calculator-keys"><i></i><i></i><i></i><i></i></span></span></button>' +
    '<button class="clear-button" type="button" data-clear-index="' + index + '" aria-label="' + t('clear') + ' ' + (index + 1) + '">×</button><span class="currency-symbol" aria-hidden="true">' + currencySymbol(code) + '</span></div></div>' +
    '<div class="card-footer"><span class="rate-line">1 USD = ' + formatAmount(code === 'USD' ? 1 : state.rates.rates[code] ?? 1, code, state.locale) + ' ' + code + '</span></div></article>').join('');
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

function renderAmounts(): void {
  state.currencies.forEach((_, index) => {
    const input = getInput(index);
    if (document.activeElement !== input) input.value = currentAmounts[index];
  });
}
function animateDerived(sourceIndex: number): void {
  if (motionReduced()) return;
  state.currencies.forEach((_, index) => {
    if (index === sourceIndex) return;
    const card = getCard(index);
    card.classList.remove('is-changing');
    void card.offsetWidth;
    card.classList.add('is-changing');
    window.setTimeout(() => card.classList.remove('is-changing'), 420);
  });
}
function handleInput(sourceIndex: number): void {
  const input = getInput(sourceIndex);
  const raw = formatInputValue(input.value);
  input.value = raw;
  const values = calculateAmounts(state.currencies, sourceIndex, raw, state.rates);
  currentAmounts = values.map((value, index) => index === sourceIndex ? raw : formatAmount(value, state.currencies[index], state.locale)) as [string, string, string];
  state.sourceIndex = sourceIndex;
  renderAmounts();
  void saveCurrent();
  animateDerived(sourceIndex);
  catPlay(sourceIndex);
}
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
  if (dialog && !dialog.open) { setHelpTab('iphone'); dialog.showModal(); }
}
function openDialog(selector: string): void { const dialog = document.querySelector<HTMLDialogElement>(selector); if (dialog && !dialog.open) dialog.showModal(); }
function closeDialog(selector: string): void { document.querySelector<HTMLDialogElement>(selector)?.close(); }
function closeHelpDialog(): void { closeDialog('#help-dialog'); }
document.addEventListener('click', (event) => {
  if (!(event.target instanceof HTMLElement)) return;
  const keyButton = event.target.closest<HTMLButtonElement>('[data-calc-key]');
  if (keyButton) { handleCalculatorKey(keyButton.dataset.calcKey ?? ''); return; }
  if (event.target.closest('#calculator-close, #calculator-cancel')) { closeCalculator(); return; }
  if (event.target.closest('#calculator-apply')) { applyCalculator(); return; }
  if (event.target.closest('#help-button')) { openHelpDialog(); return; }
  if (event.target.closest('#help-close, #help-done')) { closeHelpDialog(); return; }
  if (event.target.closest('#settings-button')) { openDialog('#settings-dialog'); return; }
  if (event.target.closest('#settings-close, #settings-done')) { closeDialog('#settings-dialog'); return; }
  if (event.target.closest('#about-button')) { openDialog('#about-dialog'); return; }
  if (event.target.closest('#about-close, #about-done')) { closeDialog('#about-dialog'); return; }
  if (event.target.closest('#manual-close, #manual-cancel')) { closeDialog('#manual-dialog'); return; }
  const helpTab = event.target.closest<HTMLButtonElement>('[data-help-tab]')?.dataset.helpTab;
  if (helpTab === 'iphone' || helpTab === 'android') setHelpTab(helpTab);
});

function handleCurrencyChange(index: number, code: string): void { const usd = toUsd(state.currencies[index], parseAmount(currentAmounts[index]), state.rates); state.currencies[index] = code; state.sourceIndex = index; currentAmounts = state.currencies.map((currency) => formatAmount(fromUsd(currency, usd, state.rates), currency, state.locale)) as [string, string, string]; void saveCurrent(); renderCards(); renderAmounts(); animateDerived(index); catPlay(index); }
async function saveCurrent(): Promise<void> { state = { ...state, amounts: [...currentAmounts] as [string, string, string], savedAt: new Date().toISOString() }; await saveState(state); }
function attachLongPress(input: HTMLInputElement, index: number): void { let timer: number | undefined; const clear = () => { if (timer) window.clearTimeout(timer); timer = undefined; }; input.addEventListener('pointerdown', () => { clear(); timer = window.setTimeout(() => { timer = undefined; void copyAmount(index); }, 650); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach((eventName) => input.addEventListener(eventName, clear)); }
async function copyAmount(index: number): Promise<void> {
  const text = currentAmounts[index] + ' ' + state.currencies[index];
  try { await navigator.clipboard.writeText(text); showToast(t('copied')); }
  catch { showToast(t('copied')); }
}
function showToast(message: string): void { const toast = document.querySelector<HTMLDivElement>('#toast')!; toast.textContent = message; toast.classList.add('is-visible'); window.setTimeout(() => toast.classList.remove('is-visible'), 1500); }

function renderConnection(): void {
  const online = navigator.onLine;
  const button = document.querySelector<HTMLButtonElement>('#refresh-button');
  button?.classList.toggle('is-offline', !online);
  button?.setAttribute('aria-disabled', String(!online));
  if (button) { button.title = online ? t('refresh') : t('offline'); button.setAttribute('aria-label', online ? t('refresh') : t('offline')); }
  document.querySelector<HTMLSpanElement>('#online-led')?.classList.toggle('is-offline', !online);
  renderRateStatus();
}
async function updateRates(force = false): Promise<void> {
  if (!navigator.onLine) { showToast(t('offline')); renderRateStatus(); return; }
  if (isRefreshing) return;
  isRefreshing = true;
  const button = document.querySelector<HTMLButtonElement>('#refresh-button');
  button?.classList.add('is-loading');
  try {
    const rates = await refreshRates(force);
    state = { ...state, rates, savedAt: new Date().toISOString() };
    ratesUpdatedThisSession = true;
    const sourceRaw = currentAmounts[state.sourceIndex];
    const values = calculateAmounts(state.currencies, state.sourceIndex, sourceRaw, rates);
    currentAmounts = values.map((value, index) => index === state.sourceIndex ? sourceRaw : formatAmount(value, state.currencies[index], state.locale)) as [string, string, string];
    state.amounts = [...currentAmounts] as [string, string, string];
    await persistRates(state, rates);
    renderCards();
    renderAmounts();
    renderRateStatus();
    showToast(t('updated'));
    animateDerived(state.sourceIndex);
  } catch {
    renderRateStatus();
    showToast(t('updateFailed'));
  } finally {
    isRefreshing = false;
    button?.classList.remove('is-loading');
  }
}

function openManualDialog(): void {
  const dialog = document.querySelector<HTMLDialogElement>('#manual-dialog')!;
  const fields = document.querySelector<HTMLDivElement>('#manual-fields')!;
  fields.innerHTML = state.currencies.map((code, index) => '<label class="manual-field" for="manual-' + index + '">' + flagFor(code) + ' ' + code + '<input id="manual-' + index + '" type="text" inputmode="decimal" value="' + (state.rates.rates[code] ?? 1) + '" autocomplete="off" /></label>').join('');
  dialog.showModal();
  document.querySelector<HTMLInputElement>('#manual-0')?.focus();
}
async function saveManualRate(event: SubmitEvent): Promise<void> {
  event.preventDefault();
  const nextRates = { ...state.rates.rates };
  for (let index = 0; index < 3; index += 1) {
    const value = parseAmount(document.querySelector<HTMLInputElement>('#manual-' + index)!.value);
    if (!(value > 0)) { showToast(t('invalid')); return; }
    nextRates[state.currencies[index]] = value;
  }
  nextRates.USD = 1;
  const now = new Date().toISOString();
  state.rates = { ...state.rates, rates: nextRates, updatedAt: now, receivedAt: now, nextUpdateAt: undefined, source: 'manual', isManual: true };
  const values = calculateAmounts(state.currencies, state.sourceIndex, currentAmounts[state.sourceIndex], state.rates);
  currentAmounts = values.map((value, index) => index === state.sourceIndex ? currentAmounts[index] : formatAmount(value, state.currencies[index], state.locale)) as [string, string, string];
  state.amounts = [...currentAmounts] as [string, string, string];
  await saveState(state);
  renderCards();
  renderAmounts();
  renderRateStatus();
  closeDialog('#manual-dialog');
  showToast(t('saved'));
}

function applyLocale(locale: Locale): void {
  state.locale = locale;
  document.documentElement.lang = locale;
  document.querySelectorAll<HTMLElement>('[data-i18n]').forEach((element) => {
    const key = element.dataset.i18n;
    if (key) element.textContent = t(key);
  });
  const localeSelect = document.querySelector<HTMLSelectElement>('#locale-select');
  if (localeSelect) localeSelect.setAttribute('aria-label', t('language'));
  const refreshButton = document.querySelector<HTMLButtonElement>('#refresh-button');
  if (refreshButton) { refreshButton.title = t('refresh'); refreshButton.setAttribute('aria-label', t('refresh')); }
  document.querySelector<HTMLButtonElement>('#settings-button')?.setAttribute('aria-label', t('settings'));
  document.querySelector<HTMLButtonElement>('#about-button')?.setAttribute('aria-label', t('about'));
  document.querySelector<HTMLButtonElement>('#help-button')?.setAttribute('aria-label', t('help'));
  document.title = locale === 'ru' ? 'MoneyFlip — конвертер валют' : 'MoneyFlip — currency converter';
  renderCards();
  renderAmounts();
  renderRateStatus();
  void saveCurrent();
}

function setCatFrame(sheet: CatSheet, frame: number): void {
  const sprite = document.querySelector<HTMLImageElement>('#cat-sprite');
  if (!sprite) return;
  const frames = CAT_FRAMES[sheet];
  const frameIndex = ((frame % frames.length) + frames.length) % frames.length;
  const source = frames[frameIndex];
  const key = `${sheet}:${frameIndex}`;
  if (sprite.dataset.frame === key) return;
  const scale = CAT_FRAME_SCALES[sheet][frameIndex] ?? { x: 1, y: 1 };
  sprite.style.setProperty('--cat-frame-scale-x', String(scale.x));
  sprite.style.setProperty('--cat-frame-scale-y', String(scale.y));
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
  const controlledJump = mode.startsWith('jump') && cat.classList.contains('is-jump-controlled');
  if (!controlledJump && (mode === 'walk-right' || mode === 'walk-left' || mode === 'play' || mode === 'angry' || mode.startsWith('jump'))) catFrameTimer = window.setInterval(update, mode.startsWith('jump') ? 130 : mode === 'play' ? CAT_PLAY_FRAME_MS : mode === 'angry' ? CAT_ANGRY_FRAME_MS : 150);
}
const CAT_INTERACTIVE_SELECTOR = '.currency-card select, .currency-card input, .currency-card button, .top-controls button, .locale-picker select, .about-telegram, .dialog-actions button';

function clampCatPoint(point: { x: number; y: number }, shell: DOMRect): { x: number; y: number } {
  return {
    x: Math.max(0, Math.min(shell.width - CAT_WIDTH, point.x)),
    y: Math.max(0, Math.min(shell.height - CAT_HEIGHT, point.y)),
  };
}

function catPointIsClear(point: { x: number; y: number }, shell: DOMRect, allowAmountInputOverlap = false): boolean {
  const sprite = { left: shell.left + point.x, top: shell.top + point.y, right: shell.left + point.x + CAT_WIDTH, bottom: shell.top + point.y + CAT_HEIGHT };
  return [...document.querySelectorAll<HTMLElement>(CAT_INTERACTIVE_SELECTOR)].every((element) => {
    if (allowAmountInputOverlap && element.matches('.amount-input')) return true;
    const rect = element.getBoundingClientRect();
    return sprite.right <= rect.left - CAT_SAFE_GAP || sprite.left >= rect.right + CAT_SAFE_GAP || sprite.bottom <= rect.top - CAT_SAFE_GAP || sprite.top >= rect.bottom + CAT_SAFE_GAP;
  });
}

function safeCatPoint(slot: number, preferred: { x: number; y: number }, shell: DOMRect, includeCardFallback = true, allowAmountInputOverlap = false): { x: number; y: number } | undefined {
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
    if (catPointIsClear(point, shell, allowAmountInputOverlap)) return point;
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
function amountTextWidth(input: HTMLInputElement, value = input.value): number {
  const styles = getComputedStyle(input);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return value.length * Number.parseFloat(styles.fontSize || '32');
  context.font = `${styles.fontStyle} ${styles.fontWeight} ${styles.fontSize} ${styles.fontFamily}`;
  const letterSpacing = Number.parseFloat(styles.letterSpacing) || 0;
  return Math.max(0, context.measureText(value).width + Math.max(0, value.length - 1) * letterSpacing);
}
function amountCatPlacement(slot: number): { point: { x: number; y: number }; side: 'left' | 'right' } | undefined {
  const card = getCard(slot);
  const input = card?.querySelector<HTMLInputElement>('.amount-input');
  if (!card || !input) return undefined;
  const shell = app.querySelector<HTMLElement>('.app-shell')!.getBoundingClientRect();
  const inputRect = input.getBoundingClientRect();
  const styles = getComputedStyle(input);
  const fontSize = Number.parseFloat(styles.fontSize) || 32;
  const symbolGap = Math.max(4, fontSize * 0.3);
  const amountValue = currentAmounts[slot] ?? input.value;
  const numberEnd = inputRect.left - shell.left + Math.min(inputRect.width, amountTextWidth(input, amountValue));
  const actions = card.querySelector<HTMLElement>('.amount-actions')?.getBoundingClientRect();
  const maxBeforeActions = actions ? actions.left - shell.left - CAT_WIDTH - CAT_SAFE_GAP - CAT_PLAY_VISUAL_EXTRA_X : shell.width - CAT_WIDTH - CAT_PLAY_VISUAL_EXTRA_X;
  const y = Math.max(0, Math.min(shell.height - CAT_HEIGHT, inputRect.top - shell.top + (inputRect.height - CAT_HEIGHT) / 2));
  const rightOfNumber = { x: Math.min(shell.width - CAT_WIDTH, numberEnd + symbolGap + CAT_PLAY_VISUAL_EXTRA_X), y };
  if (rightOfNumber.x <= maxBeforeActions && catPointIsClear(rightOfNumber, shell, true)) {
    return { point: rightOfNumber, side: 'left' };
  }
  const leftOfNumber = { x: Math.max(0, inputRect.left - shell.left - CAT_WIDTH - symbolGap), y };
  if (catPointIsClear(leftOfNumber, shell, true)) return { point: leftOfNumber, side: 'right' };
  const safeRight = { x: Math.max(0, Math.min(maxBeforeActions, rightOfNumber.x)), y };
  const point = safeCatPoint(slot, safeRight, shell, false, true);
  return point ? { point, side: point.x >= numberEnd ? 'left' : 'right' } : undefined;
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
      x: Math.round(start.x + (landing.x - start.x) * eased),
      y: Math.round(start.y + (landing.y - start.y) * eased - Math.sin(progress * Math.PI) * arcHeight),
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
  if (!preferences.catEnabled || motionReduced()) return;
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
  const amountPlacement = amountCatPlacement(target);
  const landing = amountPlacement?.point ?? cardCatPoint(target, jumpMode, currentCatEdge);
  if (!landing) return;
  catPlaying = true;
  const jumpSide = facingSideBetween(startX, landing.x, currentCatSide);
  const landingEdge = edgeForCatPoint(target, landing);
  const landingSide = amountPlacement?.side ?? facingSideAtEdge(landingEdge);
  const schedulePlay = (callback: () => void, delay: number): void => {
    window.clearTimeout(catPlayTimer);
    catPlayTimer = window.setTimeout(() => {
      if (token !== catLifeToken) return;
      callback();
    }, delay);
  };
  animateCatJump({ x: startX, y: startY }, landing, jumpMode, jumpSide, startSlot, target, startEdge, landingEdge, token, () => {
    setCatPoint(landing, 'play', landingSide, target, landingEdge);
    schedulePlay(() => {
      if (token !== catLifeToken) return;
      catPlaying = false;
      setCatPoint(landing, 'idle-sit', facingSideAtEdge(landingEdge), target, landingEdge);
      catTimer = window.setTimeout(() => { if (token === catLifeToken) startCatLife(true); }, CAT_SIT_MS);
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
  if (!preferences.catEnabled || motionReduced()) return;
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

document.addEventListener('pointerdown', (event) => {
  if (event.target instanceof HTMLElement && event.target.closest('#cat')) handleCatClick(event.detail || 1);
});
document.addEventListener('keydown', (event) => {
  if ((event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLElement && event.target.closest('#cat')) {
    event.preventDefault();
    handleCatClick();
  }
});

function startCatLife(preservePosition = false): void {
  if (!preferences.catEnabled) return;
  window.clearTimeout(catTimer);
  window.clearTimeout(catPlayTimer);
  cancelCatMotion();
  catPlaying = false;
  const token = ++catLifeToken;
  if (motionReduced()) { moveCatToCard(currentCatSlot, 'idle-sit', currentCatSide, currentCatEdge); return; }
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
  if (!preservePosition) {
    cat?.classList.add('is-initializing');
    moveCatToCard(currentCatSlot, 'idle-sit', currentCatSide, currentCatEdge);
    window.requestAnimationFrame(() => cat?.classList.remove('is-initializing'));
  }
  idleAtCard(currentCatSlot);
}

async function init(): Promise<void> {
  const stored = await loadState();
  if (stored) state = { ...stored, locale: sanitizeLocale(stored.locale), currencies: sanitizeCurrencies(stored.currencies, stored.rates), amounts: sanitizeAmounts(stored.amounts), sourceIndex: Math.max(0, Math.min(2, stored.sourceIndex)) };
  preferences = readPreferences();
  currentAmounts = [...state.amounts] as [string, string, string];
  renderShell();
  renderCards();
  renderConnection();
  document.querySelector<HTMLButtonElement>('#refresh-button')!.addEventListener('click', () => { if (!navigator.onLine) { showToast(t('offline')); return; } void updateRates(true); });
  document.querySelector<HTMLButtonElement>('#manual-button')!.addEventListener('click', openManualDialog);
  document.querySelector<HTMLSelectElement>('#locale-select')!.addEventListener('change', (event) => applyLocale((event.target as HTMLSelectElement).value as Locale));
  document.querySelector<HTMLSelectElement>('#theme-select')!.addEventListener('change', (event) => setTheme((event.target as HTMLSelectElement).value as AppTheme));
  document.querySelector<HTMLInputElement>('#cat-enabled')!.addEventListener('change', (event) => setCatEnabled((event.target as HTMLInputElement).checked));
  document.querySelector<HTMLFormElement>('#manual-form')!.addEventListener('submit', (event) => void saveManualRate(event));
  window.addEventListener('online', () => { renderConnection(); void updateRates(); });
  window.addEventListener('offline', renderConnection);
  window.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener('change', () => { if (preferences.catEnabled) startCatLife(true); });
  window.addEventListener('pageshow', () => { if (shouldRefresh(state.rates)) void updateRates(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && shouldRefresh(state.rates)) void updateRates(); });
  window.setInterval(() => { if (shouldRefresh(state.rates)) void updateRates(); }, 15 * 60 * 1000);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  if (preferences.catEnabled) startCatLife();
  if (navigator.onLine && (shouldRefresh(state.rates) || state.rates.source === 'fallback')) void updateRates();
}
void init();
