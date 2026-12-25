import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('the homepage card opens the Volyx Lens page, which is accessible', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto('./');
  await page.locator('#project-lens .project-card-link').click();
  await expect(page).toHaveURL(/\/work\/volyx-lens\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You choose what your AI sees and hears.');
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    for (const id of ['them', 'you', 'both']) {
      await page.locator(`#echo-${id}`).check();
      const axe = await new AxeBuilder({ page }).analyze();
      expect(axe.violations, `${colorScheme}, ${id}`).toEqual([]);
    }
  }
});

test('the switches decide what gets sent', async ({ page }) => {
  await page.goto('./work/volyx-lens/');
  const request = page.locator('.request');
  await expect(request.getByText('A picture of your screen')).toBeVisible();
  await expect(request.getByText('What they said, as text')).toBeHidden();
  await page.locator('#on-call').check();
  await expect(request.getByText('What they said, as text')).toBeVisible();
  for (const id of ['screen', 'mic', 'call']) await page.locator(`#on-${id}`).uncheck();
  await expect(request.getByText('Just your question.')).toBeVisible();
  await expect(request.getByText('A picture of your screen')).toBeHidden();
});

test('the echo demo explains each case, and nothing overflows', async ({ page }) => {
  await page.goto('./work/volyx-lens/');
  await expect(page.locator('.verdict--both')).toBeVisible();
  await page.getByLabel('Only them').check();
  await expect(page.locator('.verdict--them')).toContainText('Left out');
  await expect(page.locator('.wave--you')).toBeHidden();
  await page.getByLabel('Only you').check();
  await expect(page.locator('.verdict--you')).toContainText('Kept');
  await expect(page.locator('.verdict:visible')).toHaveCount(1);
  for (const width of [320, 390, 760, 761, 960, 1366]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${width}px`).toBe(true);
  }
});
