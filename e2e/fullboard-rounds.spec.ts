import { test, expect } from '@playwright/test';

test('blackout accumulates across three rounds in the local UI', async ({ page }) => {
  await page.goto('/');
  await page.getByText('Play Local', { exact: true }).click();
  await page.getByRole('button', { name: 'Full Board', exact: true }).click();
  await page.getByRole('button', { name: 'Start Game', exact: true }).click();
  for (const [left, right] of [[1,2], [3,4]]) {
    for (const column of [left,right,left,right,left,right,left]) {
      await page.getByRole('grid').locator('[aria-label="Column ' + column + '"]').first().click();
    }
    await page.getByRole('button', { name: /next round/i }).click();
    await expect(page.getByRole('grid').locator('[aria-label*="blocked"]')).toHaveCount(left === 1 ? 7 : 14);
  }
  await expect(page.getByRole('grid').locator('[aria-label="Column 1, blocked"]')).toHaveCount(4);
});

test('custom rounds can be selected from a preset value', async ({ page }) => {
  await page.goto('/');
  await page.getByText('Play Local', { exact: true }).click();
  const card = page.locator('.setting-card').filter({ has: page.getByText('Rounds', { exact: true }) });
  await card.getByRole('button', { name:'Custom', exact:true }).click();
  const count = card.getByRole('spinbutton');
  await count.fill('2');
  await expect(count).toHaveValue('2');
});
