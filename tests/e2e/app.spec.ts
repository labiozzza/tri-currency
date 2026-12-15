import { expect, test, type Page } from '@playwright/test';

async function useStableRates(page: Page) {
  await page.route('https://open.er-api.com/v6/latest/USD', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ result: 'success', rates: { RUB: 92, VND: 25400 }, time_last_update_unix: 1704067200, time_next_update_unix: 4102444800 }),
    });
  });
}

test('converts from RUB and keeps the three cards visible', async ({ page }) => {
  await useStableRates(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'TriCurrency' })).toBeVisible();
  await page.locator('#amount-RUB').fill('920');
  await expect(page.locator('#amount-USD')).toHaveValue('10');
  await expect(page.locator('#amount-VND')).toHaveValue('254\u00a0000');
});

test('manual rate dialog recalculates amounts', async ({ page }) => {
  await useStableRates(page);
  await page.goto('/');
  await page.locator('#amount-USD').fill('1');
  await page.getByRole('button', { name: 'Задать курс вручную' }).click();
  await page.locator('#manual-rub').fill('100');
  await page.locator('#manual-vnd').fill('25000');
  await page.getByRole('button', { name: 'Сохранить курс' }).click();
  await expect(page.locator('#amount-RUB')).toHaveValue('100');
  await expect(page.locator('#amount-VND')).toHaveValue('25\u00a0000');
});
