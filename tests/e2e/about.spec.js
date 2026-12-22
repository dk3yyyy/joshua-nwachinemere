import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('the About page loads the portrait, work photo and personal photo from the WebP set', async ({ page }) => {
  const errors = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('requestfailed', (request) => {
    const failure = request.failure()?.errorText ?? '';
    if (!failure.includes('ERR_ABORTED')) errors.push(`request: ${request.url()} ${failure}`);
  });

  const response = await page.goto('./about/');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle('About Joshua Nwachinemere · AI Engineer');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Joshua Nwachinemere.');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/about\/$/);
  await expect(page.locator('.site-head .head-inner')).toHaveCSS('border-radius', '999px');
  await expect(page.locator('a.back')).toHaveAttribute('href', '/');

  const images = page.locator('.about img');
  await expect(images).toHaveCount(3);
  for (let index = 0; index < 3; index += 1) {
    await images.nth(index).scrollIntoViewIfNeeded();
    await expect.poll(async () => images.nth(index).evaluate((image) => (
      image.complete && image.naturalWidth > 0 ? image.currentSrc : ''
    ))).toMatch(/-480\.webp$|-800\.webp$|-1200\.webp$|-1600\.webp$/);
  }
  await expect(page.locator('.about-portrait img')).toHaveAttribute('width', '1600');
  await expect(page.locator('.about-portrait img')).toHaveAttribute('height', '2000');

  const graph = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())['@graph'];
  expect(graph.find((node) => node['@type'] === 'AboutPage')?.primaryImageOfPage?.width).toBe(1600);
  expect(graph.find((node) => node['@type'] === 'Person')?.image?.url).toContain('joshua-nwachinemere-portrait-square.jpg');

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
  expect(errors).toEqual([]);
});

test('the homepage About navigation and Background card open the About page', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('./');
  const menu = page.locator('.menu-button');
  if (await menu.isVisible()) await menu.click();
  await page.locator('#primary-nav').getByRole('link', { name: 'About', exact: true }).click();
  await expect(page).toHaveURL(/\/about\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Joshua Nwachinemere.');
  expect(errors).toEqual([]);

  await page.goto('./');
  await expect(page.locator('.background-portrait img')).toHaveAttribute('alt', 'Portrait of Joshua Nwachinemere, AI Engineer');
  const more = page.locator('.background-more a');
  await expect(more).toHaveAttribute('href', '/about/');
  await more.scrollIntoViewIfNeeded();
  await expect.poll(async () => page.locator('.background-portrait img').evaluate((image) => (
    image.complete && image.naturalWidth > 0 ? image.currentSrc : ''
  ))).toMatch(/joshua-nwachinemere-portrait-480\.webp$/);
  await more.click();
  await expect(page).toHaveURL(/\/about\/$/);
});
