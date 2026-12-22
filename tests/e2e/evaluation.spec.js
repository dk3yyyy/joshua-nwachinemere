import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('the report page is accessible and the homepage links to it', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Read the evaluation report' }).click();
  await expect(page).toHaveURL(/\/evaluation\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('30 questions. Every answer checked.');
  await expect(page.locator('.tile')).toHaveCount(30);
  await expect(page.locator('article.case')).toHaveCount(30);
  await page.locator('.tiles').scrollIntoViewIfNeeded();
  await expect(page.locator('.tiles')).toHaveClass(/\bis-in\b/);
  await expect(page.locator('.tile').last()).toHaveCSS('opacity', '1');
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
});

test('selecting a tile shows that case, and the legend filters the grid', async ({ page }) => {
  await page.goto('./evaluation/');
  await page.locator('.tiles').scrollIntoViewIfNeeded();
  await page.locator('.tile[data-case="parking-abstention"]').click();
  const inspector = page.locator('[data-inspector]');
  await expect(inspector).toBeVisible();
  await expect(inspector).toContainText('Is customer parking available at the restaurant?');
  await expect(inspector).toContainText('Correctly declined');
  await page.locator('.legend-item[data-filter="declined"]').click();
  await expect(page.locator('.tile.is-match')).toHaveCount(5);
});

test('no sideways scrolling on small or large screens', async ({ page }) => {
  for (const width of [320, 390, 768, 1366]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./evaluation/');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${width}px`).toBe(true);
  }
});

test.describe('reduced motion report page', () => {
  test('everything is visible at once', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./evaluation/');
    expect(await page.evaluate(() => document.documentElement.dataset.motion)).toBeUndefined();
    await expect(page.locator('.tile').first()).toHaveCSS('opacity', '1');
  });
});
