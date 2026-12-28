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

test('a filter that hides the open case also closes the inspector', async ({ page }) => {
  await page.goto('./evaluation/');
  const inspector = page.locator('[data-inspector]');
  await page.locator('.tiles').scrollIntoViewIfNeeded();

  // Open a first-time case, then filter to a different outcome: the inspector closes
  // and no invisible tile keeps aria-current.
  await page.locator('.tile[data-case="crispy-crust"]').click();
  await expect(inspector).toBeVisible();
  await page.locator('.legend-item[data-filter="declined"]').click();
  await expect(inspector).toBeHidden();
  await expect(page.locator('.tile[aria-current]')).toHaveCount(0);
  await expect(page.locator('.tile.is-match')).toHaveCount(5);

  // Clearing the filter shows the whole grid again.
  await page.locator('.legend-item[data-filter="declined"]').click();
  await expect(page.locator('.tiles')).not.toHaveClass(/is-filtered/);
  await expect(page.locator('.tile:visible')).toHaveCount(30);

  // A case that matches the chosen outcome stays open while switching to its filter...
  await page.locator('.tile[data-case="parking-abstention"]').click();
  await expect(inspector).toBeVisible();
  await page.locator('.legend-item[data-filter="declined"]').click();
  await expect(inspector).toBeVisible();
  await expect(page.locator('.tile[aria-current="true"]')).toHaveCount(1);
  await expect(page.locator('.tile[aria-current="true"]')).toHaveAttribute('data-case', 'parking-abstention');

  // ...and a filter it does not match closes it again.
  await page.locator('.legend-item[data-filter="repaired"]').click();
  await expect(inspector).toBeHidden();
  await expect(page.locator('.tile[aria-current]')).toHaveCount(0);
});

test('headline counters never paint a negative number on their first frame', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.addInitScript(() => {
    window.__negativeCounters = [];
    new MutationObserver(() => {
      for (const node of document.querySelectorAll('[data-count]')) {
        const text = node.textContent.trim();
        if (text.startsWith('-')) window.__negativeCounters.push(text);
      }
    }).observe(document, { subtree: true, childList: true, characterData: true });
    // The first animation frame can carry a timestamp earlier than the moment the
    // observer callback captured its start time; reproduce that reliably.
    const raf = window.requestAnimationFrame.bind(window);
    let skew = true;
    window.requestAnimationFrame = (callback) => raf((time) => {
      if (!skew) return callback(time);
      skew = false;
      return callback(time - 120);
    });
  });
  await page.goto('./evaluation/');
  await expect(page.locator('.score-num [data-count]').first()).toHaveText('22');
  await page.waitForTimeout(1200);
  expect(await page.evaluate(() => window.__negativeCounters)).toEqual([]);
});
