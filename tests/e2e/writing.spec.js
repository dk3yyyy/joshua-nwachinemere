import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const SLUG = 'how-neural-networks-learned-to-change-the-world';
const ESSAY = `/writing/${SLUG}/`;

test('the home page lists the self-hosted essay first and opens it', async ({ page }) => {
  const errors = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('requestfailed', (request) => {
    const failure = request.failure()?.errorText ?? '';
    if (!failure.includes('ERR_ABORTED')) errors.push(`request: ${request.url()} ${failure}`);
  });

  await page.goto('./');
  const rows = page.locator('#writing .writing-row');
  await expect(rows).toHaveCount(6);
  await expect(rows.first()).toContainText('How neural networks learned to change the world');
  await expect(rows.first()).toContainText('Essay');
  await expect(rows.first()).toHaveAttribute('href', ESSAY);
  await expect(page.locator('#writing')).toContainText('A Million-Token Context Is Not Memory');

  await rows.first().click();
  await expect(page).toHaveURL(new RegExp(`${ESSAY}$`));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How neural networks learned to change the world');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`${ESSAY}$`));
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article');
  await expect(page.locator('.figure')).toHaveCount(9);
  await expect(page.locator('.prose table tbody tr')).toHaveCount(6);
  await expect(page.locator('.toc a')).toHaveCount(12);
  await expect(page.locator('#frequently-asked-questions')).toBeVisible();
  await expect(page.locator('#frequently-asked-questions ~ h3')).toHaveCount(6);

  const article = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
  const post = article['@graph'].find((node) => node['@type'] === 'BlogPosting');
  const faq = article['@graph'].find((node) => node['@type'] === 'FAQPage');
  expect(post).toMatchObject({ headline: 'How neural networks learned to change the world' });
  expect(post.dateModified).toContain('2026-12-21');
  expect(faq.mainEntity).toHaveLength(6);
  expect(faq.mainEntity[0]).toMatchObject({ '@type': 'Question', name: 'What is a neural network?' });
  expect(errors).toEqual([]);
});

test('the essay page is accessible in light and dark colour schemes', async ({ page }) => {
  for (const colorScheme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme });
    await page.goto(`./${ESSAY.slice(1)}`);
    await page.evaluate(() => document.fonts.ready);
    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations, colorScheme).toEqual([]);
  }
});

test('contents links jump to their sections and figures actually load', async ({ page }) => {
  await page.goto(`./${ESSAY.slice(1)}`);
  await page.locator('.toc a', { hasText: 'The costs' }).click();
  await expect(page).toHaveURL(/#the-costs$/);
  await expect(page.locator('#the-costs')).toBeInViewport();

  const figures = page.locator('.figure img');
  await page.locator('#further-reading').scrollIntoViewIfNeeded();
  for (let index = 0; index < await figures.count(); index += 1) {
    await expect.poll(() => figures.nth(index).evaluate((image) => image.complete && image.naturalWidth > 0)).toBe(true);
  }
});

test('no sideways scrolling on small or large screens', async ({ page }) => {
  for (const width of [320, 390, 768, 1024, 1366]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(`./${ESSAY.slice(1)}`);
    const geometry = await page.evaluate(() => {
      const table = document.querySelector('.table-wrap');
      return {
        page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        table: table ? table.scrollWidth - table.clientWidth : 0,
      };
    });
    expect(geometry.page, `${width}px page overflow`).toBeLessThanOrEqual(1);
    if (width <= 560) expect(geometry.table, `${width}px table scrolls inside its wrapper`).toBeGreaterThan(0);
  }
});
