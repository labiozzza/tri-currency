import { expect, test, type Page } from '@playwright/test';

async function useStableRates(page: Page) {
  await page.route('https://open.er-api.com/v6/latest/USD', async (route) => {
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ result: 'success', rates: { RUB: 92, VND: 25400, EUR: 0.92, USD: 1 }, time_last_update_unix: 1704067200, time_next_update_unix: 4102444800 }) });
  });
}

async function catCollisions(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const cat = document.querySelector<HTMLElement>('#cat');
    if (!cat) return ['missing-cat'];
    const catRect = cat.getBoundingClientRect();
    return [...document.querySelectorAll<HTMLElement>('.currency-card select, .currency-card input, .currency-card button, .top-controls button, .locale-picker select, .telegram-link, .footer a')]
      .filter((element) => {
        const rect = element.getBoundingClientRect();
        return catRect.right > rect.left - 4 && catRect.left < rect.right + 4 && catRect.bottom > rect.top - 4 && catRect.top < rect.bottom + 4;
      })
      .map((element) => `${element.className || element.tagName}#${element.id}`);
  });
}

test('converts and keeps the compact three-card layout', async ({ page }) => {
  await useStableRates(page);
  await page.goto('/');
  await expect(page.locator('[data-slot="0"]')).toBeVisible();
  await expect(page.locator('[data-slot="1"]')).toBeVisible();
  await expect(page.locator('[data-calculator-index="0"] .mini-calculator')).toBeVisible();
  await expect(page.locator('.topbar .telegram-link')).toBeVisible();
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
  await page.getByRole('button', { name: 'RATE' }).click();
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
  await page.waitForTimeout(3200);
  for (let sample = 0; sample < 4; sample += 1) {
    await expect(await catCollisions(page)).toEqual([]);
    await page.waitForTimeout(180);
  }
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
  await expect.poll(() => page.locator('#cat-sprite').getAttribute('src'), { timeout: 1000 }).toMatch(/angry-2\.png$/);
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
  await page.locator('#amount-0').fill('920');
  await expect.poll(() => page.locator('#cat').getAttribute('data-mode'), { timeout: 1000 }).toBe('jump-down');
});
