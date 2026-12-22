import { expect, test, type Page } from '@playwright/test';

async function useStableRates(page: Page) {
  await page.route('https://open.er-api.com/v6/latest/USD', async (route) => {
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ result: 'success', rates: { RUB: 92, VND: 25400, EUR: 0.92, USD: 1 }, time_last_update_unix: 1797897600, time_next_update_unix: 4102444800 }) });
  });
}

async function catCollisions(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const cat = document.querySelector<HTMLElement>('#cat');
    if (!cat) return ['missing-cat'];
    const catRect = cat.getBoundingClientRect();
    return [...document.querySelectorAll<HTMLElement>('.currency-card select, .currency-card input, .currency-card button, .top-controls button, .locale-picker select, #about-button, .about-telegram')]
      .filter((element) => !(cat.dataset.mode === 'play' && element.matches('.amount-input')))
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        return catRect.right > rect.left - 4 && catRect.left < rect.right + 4 && catRect.bottom > rect.top - 4 && catRect.top < rect.bottom + 4;
      })
      .map((element) => `${element.className || element.tagName}#${element.id}`);
  });
}

async function catPlayPlacement(page: Page) {
  return page.evaluate(() => {
    const cat = document.querySelector<HTMLElement>('#cat');
    const sprite = document.querySelector<HTMLElement>('#cat-sprite');
    if (!cat || !sprite) return undefined;
    const catRect = cat.getBoundingClientRect();
    const inputs = [...document.querySelectorAll<HTMLInputElement>('.amount-input')];
    const target = inputs.reduce((best, input) => {
      const rect = input.getBoundingClientRect();
      const distance = Math.abs(rect.top + rect.height / 2 - (catRect.top + catRect.height / 2));
      return distance < best.distance ? { input, distance } : best;
    }, { input: inputs[0], distance: Number.POSITIVE_INFINITY }).input;
    if (!target) return undefined;
    const inputRect = target.getBoundingClientRect();
    const styles = getComputedStyle(target);
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    if (!context) return undefined;
    context.font = `${styles.fontStyle} ${styles.fontWeight} ${styles.fontSize} ${styles.fontFamily}`;
    const letterSpacing = Number.parseFloat(styles.letterSpacing) || 0;
    const numberEnd = inputRect.left + context.measureText(target.value).width + Math.max(0, target.value.length - 1) * letterSpacing;
    const spriteRect = sprite.getBoundingClientRect();
    const actions = target.closest('.currency-card')?.querySelector<HTMLElement>('.amount-actions')?.getBoundingClientRect();
    return {
      mode: cat.dataset.mode,
      verticalDelta: catRect.top + catRect.height / 2 - (inputRect.top + inputRect.height / 2),
      visualGap: spriteRect.left - numberEnd,
      clearOfActions: actions ? spriteRect.right <= actions.left - 4 || spriteRect.left >= actions.right + 4 || spriteRect.bottom <= actions.top - 4 || spriteRect.top >= actions.bottom + 4 : false,
    };
  });
}

test('converts and keeps the compact three-card layout', async ({ page }) => {
  await useStableRates(page);
  await page.goto('/');
  await expect(page.locator('[data-slot="0"]')).toBeVisible();
  await expect(page.locator('[data-slot="1"]')).toBeVisible();
  await expect(page.locator('[data-calculator-index="0"] .mini-calculator')).toBeVisible();
  await expect(page.locator('#about-button')).toBeVisible();
  await page.locator('#about-button').click();
  await expect(page.locator('#about-dialog')).toBeVisible();
  await expect(page.locator('.about-telegram')).toBeVisible();
  await page.locator('#about-done').click();
  await expect(page.locator('.footer')).toHaveCount(0);
  await page.locator('#amount-0').fill('920');
  await expect(page.locator('#amount-2')).toHaveValue('10');
  await expect(page.locator('#amount-1')).toHaveValue('254\u00a0000');
});

test('switches currencies, changes locale and saves a manual rate', async ({ page }) => {
  await useStableRates(page);
  await page.goto('/');
  await page.locator('[data-currency-index="0"]').selectOption('EUR');
  await expect(page.locator('[data-currency-index="0"]')).toHaveValue('EUR');
  await page.locator('#locale-select').selectOption('en');
  await expect(page.locator('#locale-select')).toHaveValue('en');
  await page.getByRole('button', { name: 'RATE', exact: true }).click();
  await page.locator('#manual-0').fill('1');
  await page.locator('#manual-1').fill('25000');
  await page.locator('#manual-2').fill('1');
  await page.getByRole('button', { name: 'SAVE' }).click();
  await expect(page.getByText('RATE SAVED')).toBeVisible();
});

test('remembers selected currencies after reload', async ({ page }) => {
  await useStableRates(page);
  await page.goto('/');
  await page.locator('[data-currency-index="0"]').selectOption('EUR');
  await page.reload();
  await expect(page.locator('[data-currency-index="0"]')).toHaveValue('EUR');
});

test('migrates legacy localStorage rates into a consistent SavedState v2', async ({ page }) => {
  const legacy = {
    rates: { rubPerUsd: 92, vndPerUsd: 25400, updatedAt: '2024-01-01T00:00:00.000Z', receivedAt: '2024-01-01T00:00:00.000Z', source: 'legacy' },
  };
  await page.addInitScript((value) => localStorage.setItem('tri-currency-backup-v2', JSON.stringify(value)), legacy);
  await useStableRates(page);
  await page.goto('/');
  await expect(page.locator('#rate-meta')).toHaveAttribute('data-source', 'live');
  await expect(page.locator('#amount-0')).toHaveValue('1000');
  await expect(page.locator('#amount-1')).toHaveValue('276\u00a0087');
  await expect(page.locator('#amount-2')).toHaveValue('10,87');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('tri-currency-backup-v2') ?? 'null'));
  expect(saved.schemaVersion).toBe(2);
});

test('opens install instructions and switches platform tabs', async ({ page }) => {
  await useStableRates(page);
  await page.goto('/');
  await page.locator('#help-button').click();
  await expect(page.locator('#help-dialog')).toBeVisible();
  await expect(page.locator('#help-panel-iphone')).toBeVisible();
  await page.locator('[data-help-tab="android"]').click();
  await expect(page.locator('#help-panel-android')).toBeVisible();
  await expect(page.locator('#help-panel-iphone')).toBeHidden();
  await expect(page.locator('#help-panel-android')).toContainText('Chrome');
});

test('clears a focused amount with the inline button', async ({ page }) => {
  await useStableRates(page);
  await page.goto('/');
  await page.locator('[data-clear-index="0"]').click();
  await expect(page.locator('#amount-0')).toHaveValue('');
  await expect(page.locator('#amount-1')).toHaveValue('0');
});

test('keeps the cat sprite clear of interactive elements', async ({ page }) => {
  await useStableRates(page);
  await page.goto('/');
  await page.waitForTimeout(500);
  for (let sample = 0; sample < 8; sample += 1) {
    await expect(await catCollisions(page)).toEqual([]);
    await page.waitForTimeout(180);
  }
  await page.locator('#amount-0').fill('920');
  await expect.poll(() => page.locator('#cat').getAttribute('data-mode'), { timeout: 2200 }).toBe('play');
  const placement = await catPlayPlacement(page);
  expect(placement?.mode).toBe('play');
  expect(Math.abs(placement?.verticalDelta ?? 999)).toBeLessThanOrEqual(2);
  expect(placement?.visualGap ?? -1).toBeGreaterThanOrEqual(4);
  expect(placement?.visualGap ?? 99).toBeLessThanOrEqual(14);
  expect(placement?.clearOfActions).toBe(true);
  await page.waitForTimeout(1700);
  for (let sample = 0; sample < 4; sample += 1) {
    await expect(await catCollisions(page)).toEqual([]);
    await page.waitForTimeout(180);
  }
});

test('keeps the cat at the number after play ends', async ({ page }) => {
  await useStableRates(page);
  await page.goto('/');
  const cat = page.locator('#cat');
  await expect(page.locator('#amount-0')).toHaveValue('1000');
  await page.locator('#amount-0').fill('920');
  await expect.poll(() => cat.getAttribute('data-mode'), { timeout: 2200 }).toBe('play');
  const playPoint = await cat.boundingBox();
  expect(playPoint).not.toBeNull();

  await page.waitForTimeout(3000);
  const settledPoint = await cat.boundingBox();
  expect(settledPoint).not.toBeNull();
  expect(Math.abs(settledPoint!.x - playPoint!.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(settledPoint!.y - playPoint!.y)).toBeLessThanOrEqual(1);

  await page.waitForTimeout(3400);
  const afterLifeRestart = await cat.boundingBox();
  expect(afterLifeRestart).not.toBeNull();
  expect(Math.abs(afterLifeRestart!.x - playPoint!.x)).toBeLessThanOrEqual(1);
  expect(Math.abs(afterLifeRestart!.y - playPoint!.y)).toBeLessThanOrEqual(1);
});

test('opens the calculator with the current amount and applies the result', async ({ page }) => {
  await useStableRates(page);
  await page.goto('/');
  await expect(page.locator('#amount-0')).toHaveValue('1000');
  const amount = page.locator('#amount-0');
  await amount.fill('1200');
  await page.locator('[data-calculator-index="0"]').click();
  await expect(page.locator('#calculator-dialog')).toBeVisible();
  await expect(page.locator('#calculator-display')).toHaveValue(await amount.inputValue());
  await page.locator('[data-calc-key="AC"]').click();
  await page.locator('[data-calc-key="2"]').click();
  await page.locator('[data-calc-key="+"]').click();
  await page.locator('[data-calc-key="3"]').click();
  await page.locator('[data-calc-key="="]').click();
  await expect(page.locator('#calculator-display')).toHaveValue('5');
  await page.locator('#calculator-apply').click();
  await expect(page.locator('#calculator-dialog')).not.toBeVisible();
  await expect(page.locator('#amount-0')).toHaveValue('5');
});

test('makes the cat angry on one click and flee on two clicks', async ({ page }) => {
  await useStableRates(page);
  await page.goto('/');
  const cat = page.locator('#cat');
  await expect(cat).toBeVisible();
  await cat.click();
  await expect.poll(() => cat.getAttribute('data-mode'), { timeout: 1000 }).toBe('angry');
  await expect.poll(() => page.locator('#cat-sprite').evaluate((sprite) => getComputedStyle(sprite).animationName), { timeout: 1000 }).toBe('cat-angry');
  await expect.poll(() => page.locator('#cat-sprite').getAttribute('src'), { timeout: 1000 }).toMatch(/angry-[0-3]\.png$/);
  await cat.click({ clickCount: 2, delay: 80 });
  await expect.poll(() => cat.getAttribute('data-mode'), { timeout: 1000 }).toMatch(/^walk-/);
});

test('interrupts a jump immediately when the cat is touched', async ({ page }) => {
  await useStableRates(page);
  await page.setViewportSize({ width: 375, height: 720 });
  await page.goto('/');
  await page.locator('#amount-0').fill('920');
  await page.waitForTimeout(100);
  await page.locator('#cat').dispatchEvent('pointerdown', { bubbles: true, detail: 1 });
  await expect.poll(() => page.locator('#cat').getAttribute('data-mode'), { timeout: 500 }).toBe('angry');
  await expect(page.locator('#cat-sprite')).toHaveAttribute('src', /angry-2\.png$/);
});

test('follows a real upward-then-downward arc between stacked cards', async ({ page }) => {
  await useStableRates(page);
  await page.setViewportSize({ width: 375, height: 720 });
  await page.goto('/');
  const cat = page.locator('#cat');
  const start = await cat.boundingBox();
  await page.locator('#amount-0').fill('920');
  await expect.poll(() => cat.getAttribute('data-mode'), { timeout: 1000 }).toBe('jump-down');
  await page.waitForTimeout(300);
  const apex = await cat.boundingBox();
  expect(start).not.toBeNull();
  expect(apex).not.toBeNull();
  expect(apex!.y).toBeLessThan(start!.y);
  await page.waitForTimeout(1250);
  const landing = await cat.boundingBox();
  expect(landing).not.toBeNull();
  expect(landing!.y).toBeGreaterThan(start!.y);
});

test('uses a downward jump when the target card is below', async ({ page }) => {
  await useStableRates(page);
  await page.setViewportSize({ width: 375, height: 720 });
  await page.goto('/');
  await expect(page.locator('#amount-0')).toHaveValue('1000');
  await page.locator('#amount-0').fill('920');
  await expect.poll(() => page.locator('#cat').getAttribute('data-mode'), { timeout: 1000 }).toBe('jump-down');
});


test('preserves long-press copy on the amount field', async ({ page }) => {
  await useStableRates(page);
  await page.goto('/');
  const amount = page.locator('#amount-0');
  await amount.dispatchEvent('pointerdown', { pointerId: 1, pointerType: 'touch', isPrimary: true, button: 0 });
  await page.waitForTimeout(700);
  await expect(page.locator('#toast')).toHaveClass(/is-visible/);
  await expect(page.locator('#toast')).toContainText('СКОПИРОВАНО');
  await amount.dispatchEvent('pointerup', { pointerId: 1, pointerType: 'touch', isPrimary: true, button: 0 });
});

test('manual rate Cancel and X close without saving; Save marks the rate manual', async ({ page }) => {
  await useStableRates(page);
  await page.goto('/');
  await expect(page.locator('#rate-meta')).toHaveAttribute('data-source', 'live');

  await page.locator('#manual-button').click();
  await page.locator('#manual-0').fill('1');
  await page.locator('#manual-cancel').click();
  await expect(page.locator('#manual-dialog')).not.toBeVisible();
  await expect(page.locator('#rate-meta')).toHaveAttribute('data-source', 'live');

  await page.locator('#manual-button').click();
  await expect(page.locator('#manual-0')).toHaveValue('92');
  await page.locator('#manual-0').fill('2');
  await page.locator('#manual-close').click();
  await expect(page.locator('#manual-dialog')).not.toBeVisible();
  await expect(page.locator('#rate-meta')).toHaveAttribute('data-source', 'live');

  await page.locator('#manual-button').click();
  await expect(page.locator('#manual-0')).toHaveValue('92');
  await page.locator('#manual-0').fill('92');
  await page.locator('#manual-1').fill('25400');
  await page.locator('#manual-2').fill('1');
  await page.locator('#manual-save').click();
  await expect(page.locator('#rate-meta')).toHaveAttribute('data-source', 'manual');
});

test('currency source switches update exact values immediately without stale animation', async ({ page }) => {
  await useStableRates(page);
  await page.goto('/');
  await expect(page.locator('#rate-meta')).toHaveAttribute('data-source', 'live');
  await page.locator('#amount-0').fill('920');
  await expect(page.locator('#amount-2')).toHaveValue('10');
  await expect(page.locator('#amount-1')).toHaveValue('254\u00a0000');

  await page.locator('#amount-1').fill('127000');
  await expect(page.locator('#amount-0')).toHaveValue('460');
  await expect(page.locator('#amount-2')).toHaveValue('5');

  await page.locator('#amount-2').fill('20');
  await expect(page.locator('#amount-0')).toHaveValue('1\u00a0840');
  await expect(page.locator('#amount-1')).toHaveValue('508\u00a0000');
  await page.waitForTimeout(600);
  await expect(page.locator('#amount-0')).toHaveValue('1\u00a0840');
  await expect(page.locator('#amount-1')).toHaveValue('508\u00a0000');
});

test('system, light, dark and retro themes plus cat preference persist across reload', async ({ page }) => {
  await useStableRates(page);
  await page.goto('/');
  expect(await page.evaluate(() => innerWidth)).toBe(390);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'system');
  await page.emulateMedia({ colorScheme: 'dark' });
  const autoBg = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--surface-0').trim());
  expect(autoBg).toBe('#101418');

  await page.locator('#settings-button').click();
  await page.locator('#theme-select').selectOption('light');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--surface-0').trim())).toBe('#f5f7fb');
  await page.locator('#theme-select').selectOption('dark');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--surface-0').trim())).toBe('#101418');
  await page.locator('#theme-select').selectOption('retro');
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--surface-0').trim())).toBe('#111713');
  await page.locator('#cat-enabled').uncheck();
  await expect(page.locator('#cat')).toBeHidden();
  await page.locator('#settings-done').click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'retro');
  await page.locator('#settings-button').click();
  await expect(page.locator('#theme-select')).toHaveValue('retro');
  await expect(page.locator('#cat-enabled')).not.toBeChecked();
  await page.locator('#theme-select').selectOption('system');
  await page.locator('#cat-enabled').check();
  await expect(page.locator('#cat')).toBeVisible();
});

test('supports reduced motion without moving the decorative cat', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await useStableRates(page);
  await page.goto('/');
  const cat = page.locator('#cat');
  await expect(cat).toBeVisible();
  await expect(cat).toHaveAttribute('data-mode', 'idle-sit');
  const motion = await page.evaluate(() => {
    const catElement = document.querySelector<HTMLElement>('#cat')!;
    const sprite = document.querySelector<HTMLElement>('#cat-sprite')!;
    return { transition: getComputedStyle(catElement).transitionDuration, animation: getComputedStyle(sprite).animationName };
  });
  expect(motion.transition).toBe('0s');
  expect(motion.animation).toBe('none');
});

test('serves the saved app and accepts input after an offline warm reload', async ({ page, context }) => {
  await useStableRates(page);
  await page.goto('/');
  await expect(page.locator('#rate-meta')).toHaveAttribute('data-source', 'live');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await page.locator('#amount-0').fill('920');
  await expect(page.locator('#amount-2')).toHaveValue('10');
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('#rate-meta')).toHaveAttribute('data-source', 'offline');
  await expect(page.locator('#amount-0')).toHaveValue('920');
  await page.locator('#amount-1').fill('50800');
  await expect(page.locator('#amount-0')).toHaveValue('184');
  await expect(page.locator('#amount-2')).toHaveValue('2');
});

test('preserves selected currencies and amounts when theme settings reload', async ({ page }) => {
  await useStableRates(page);
  await page.goto('/');
  await expect(page.locator('#rate-meta')).toHaveAttribute('data-source', 'live');
  await page.locator('[data-currency-index="0"]').selectOption('EUR');
  await page.locator('#amount-0').fill('920');
  await page.locator('#settings-button').click();
  await page.locator('#theme-select').selectOption('retro');
  await page.locator('#cat-enabled').uncheck();
  await page.locator('#settings-done').click();
  await page.reload();
  await expect(page.locator('[data-currency-index="0"]')).toHaveValue('EUR');
  await expect(page.locator('#amount-0')).toHaveValue('920');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'retro');
  await expect(page.locator('#cat')).toBeHidden();
});

test('keeps every returned currency selectable', async ({ page }) => {
  const rates: Record<string, number> = { USD: 1, RUB: 92, VND: 25400, EUR: .92, GBP: .79, JPY: 150, CNY: 7.2, KRW: 1400, THB: 35, INR: 83 };
  for (let a = 65; a < 91 && Object.keys(rates).length < 166; a += 1) {
    for (let b = 65; b < 91 && Object.keys(rates).length < 166; b += 1) {
      for (let c = 65; c < 91 && Object.keys(rates).length < 166; c += 1) {
        const code = String.fromCharCode(a, b, c);
        if (!(code in rates)) rates[code] = 2;
      }
    }
  }
  await page.route('https://open.er-api.com/v6/latest/USD', async (route) => {
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ result: 'success', rates, time_last_update_unix: 1797897600, time_next_update_unix: 4102444800 }) });
  });
  await page.goto('/');
  await expect(page.locator('#rate-meta')).toHaveAttribute('data-source', 'live');
  await expect(page.locator('[data-currency-index="0"] option')).toHaveCount(166);
  await page.locator('[data-currency-index="0"]').selectOption('EUR');
  await expect(page.locator('[data-currency-index="0"]')).toHaveValue('EUR');
});

test('keeps the desktop layout inside its maximum width', async ({ page }) => {
  await useStableRates(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const metrics = await page.evaluate(() => {
    const shell = document.querySelector<HTMLElement>('.app-shell')!.getBoundingClientRect();
    const cards = [...document.querySelectorAll<HTMLElement>('.currency-card')].map((card) => card.getBoundingClientRect());
    const amount = document.querySelector<HTMLInputElement>('#amount-1')!;
    const style = getComputedStyle(amount);
    const context = document.createElement('canvas').getContext('2d')!;
    context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const letterSpacing = Number.parseFloat(style.letterSpacing) || 0;
    const textWidth = context.measureText(amount.value).width + Math.max(0, amount.value.length - 1) * letterSpacing;
    return { width: shell.width, columns: getComputedStyle(document.querySelector<HTMLElement>('#currency-list')!).gridTemplateColumns, cards: cards.length, noOverlap: cards.every((card, index) => index === 0 || card.left > cards[index - 1].right), amountTextFits: textWidth <= amount.clientWidth };
  });
  expect(metrics.width).toBeLessThanOrEqual(1240);
  expect(metrics.cards).toBe(3);
  expect(metrics.noOverlap).toBe(true);
  expect(metrics.amountTextFits).toBe(true);
  await page.screenshot({ path: '/tmp/converse-implementation-checkpoints/results/moneyflip-desktop-1440.png', fullPage: true });
  await page.setViewportSize({ width: 800, height: 900 });
  const tablet = await page.evaluate(() => {
    const amount = document.querySelector<HTMLInputElement>('#amount-1')!;
    const style = getComputedStyle(amount);
    const context = document.createElement('canvas').getContext('2d')!;
    context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const letterSpacing = Number.parseFloat(style.letterSpacing) || 0;
    const textWidth = context.measureText(amount.value).width + Math.max(0, amount.value.length - 1) * letterSpacing;
    return { columns: getComputedStyle(document.querySelector<HTMLElement>('#currency-list')!).gridTemplateColumns.split(' ').length, amountTextFits: textWidth <= amount.clientWidth };
  });
  expect(tablet.columns).toBe(2);
  expect(tablet.amountTextFits).toBe(true);
});

test('captures the iPhone 13 390px layout', async ({ page }) => {
  await useStableRates(page);
  await page.goto('/');
  await expect(page.locator('#currency-list .currency-card')).toHaveCount(3);
  const controls = await page.locator('.control-button, .refresh-button, .icon-button, .calculator-button, .clear-button').evaluateAll((elements) => elements.map((element) => ({ w: element.getBoundingClientRect().width, h: element.getBoundingClientRect().height })));
  expect(controls.every((control) => control.w >= 44 && control.h >= 44)).toBe(true);
  expect(await page.evaluate(() => innerWidth)).toBe(390);
  await page.screenshot({ path: '/tmp/converse-implementation-checkpoints/results/moneyflip-iphone13-390.png', fullPage: true });
});
