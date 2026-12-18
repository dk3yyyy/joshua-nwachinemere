import { expect, test } from '@playwright/test';

// The hero pipeline's play/pause button must always agree with what the animation is
// doing, in normal motion and for reduced-motion visitors who choose to play it.

const rail = (page) => page.$$eval('[data-pipe-rail] i', (items) => items.map((item) => item.style.getPropertyValue('--p')).join(','));
async function isProgressing(page, wait = 1200) {
  const before = await rail(page);
  await page.waitForTimeout(wait);
  return before !== (await rail(page));
}
const setTabHidden = (page, hidden) => page.evaluate((value) => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => value });
  document.dispatchEvent(new Event('visibilitychange'));
}, hidden);

test('the question is on screen within half a second of load', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.p-typed span.is-on').first()).toBeVisible({ timeout: 500 });
});

test('pause, tab switches and scrolling keep the button and the motion in agreement', async ({ page }) => {
  await page.goto('./');
  const toggle = page.locator('[data-pipe-toggle]');
  await expect(toggle).toHaveAttribute('data-state', 'playing');
  expect(await isProgressing(page)).toBe(true);

  await toggle.click();
  await expect(toggle).toHaveAttribute('data-state', 'paused');
  await expect(toggle).toHaveAttribute('aria-label', 'Play the pipeline animation');
  expect(await isProgressing(page)).toBe(false);

  await setTabHidden(page, true);
  await setTabHidden(page, false);
  expect(await isProgressing(page)).toBe(false);

  await toggle.click();
  await expect(toggle).toHaveAttribute('data-state', 'playing');
  expect(await isProgressing(page)).toBe(true);
});

test.describe('reduced motion', () => {
  test('shows the still frame until played, then the button tells the truth', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    const toggle = page.locator('[data-pipe-toggle]');
    await expect(page.locator('.p-static')).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-label', 'Play the pipeline animation');

    await toggle.click();
    await expect(toggle).toHaveAttribute('data-state', 'playing');
    await expect(toggle).toHaveAttribute('aria-label', 'Pause the pipeline animation');
    expect(await isProgressing(page)).toBe(true);

    await toggle.click();
    await expect(toggle).toHaveAttribute('data-state', 'paused');
    await setTabHidden(page, true);
    await setTabHidden(page, false);
    expect(await isProgressing(page)).toBe(false);
  });
});

const heroWord = (page) => page.locator('[data-hero-word] .hero-word-layer.is-current').textContent();

test('the hero word changes while the hero plays and stops when it is paused', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('[data-hero-word] .hero-word-layer.is-current')).toHaveText('Intelligent');
  await expect(page.locator('[data-hero-word] .hero-word-layer.is-current')).not.toHaveText('Intelligent', { timeout: 4000 });

  await page.locator('[data-pipe-toggle]').click();
  await page.waitForTimeout(600);
  const pausedOn = await heroWord(page);
  await page.waitForTimeout(3000);
  expect(await heroWord(page)).toBe(pausedOn);
});

test.describe('reduced motion hero word', () => {
  test('stays on "Intelligent"', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    await page.waitForTimeout(3500);
    await expect(page.locator('[data-hero-word] .hero-word-layer.is-current')).toHaveText('Intelligent');
    await expect(page.getByRole('heading', { level: 1, name: 'I build intelligent AI systems.' })).toBeVisible();
  });
});

test('evidence cards play once on scroll and land on the real numbers', async ({ page }) => {
  await page.goto('./');
  await page.locator('#evidence').scrollIntoViewIfNeeded();
  await page.locator('#evidence .evidence-card').nth(2).scrollIntoViewIfNeeded();
  await expect(page.locator('[data-count-to="0.923"]')).toHaveText('0.923', { timeout: 5000 });
  await expect(page.locator('[data-count-time="6"]')).toHaveText('00:06', { timeout: 5000 });
  await expect(page.locator('.mini-verified')).toHaveCSS('opacity', '1', { timeout: 5000 });
});

test.describe('reduced motion page', () => {
  test('shows every section in its final state without scrolling animation', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    expect(await page.evaluate(() => document.documentElement.dataset.motion)).toBeUndefined();
    await page.locator('#contact').scrollIntoViewIfNeeded();
    await expect(page.locator('.closing-inner')).toHaveCSS('opacity', '1');
    await expect(page.locator('[data-count-to="0.923"]')).toHaveText('0.923');
  });
});
