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

const heroWord = (page) => page.locator('[data-hero-word] .hero-word-layer.is-current .hero-word-text').textContent();

test('the hero word changes while the hero plays and stops when it is paused', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('[data-hero-word] .hero-word-layer.is-current .hero-word-text')).toHaveText('Intelligent');
  await expect(page.locator('[data-hero-word] .hero-word-layer.is-current .hero-word-text')).not.toHaveText('Intelligent', { timeout: 4000 });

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
    await expect(page.locator('[data-hero-word] .hero-word-layer.is-current .hero-word-text')).toHaveText('Intelligent');
    await expect(page.getByRole('heading', { level: 1, name: 'Joshua Nwachinemere, AI Engineer. I build intelligent AI systems.' })).toBeVisible();
  });
});

test('evidence cards play once on scroll and land on the real numbers', async ({ page }) => {
  await page.goto('./');

  // Before scrolling, motion is on and the evidence card is still hidden by it.
  const initial = await page.evaluate(() => {
    const card = document.querySelector('.evidence-card.reveal');
    return {
      motion: document.documentElement.dataset.motion,
      hasCard: Boolean(card),
      opacity: card ? getComputedStyle(card).opacity : null,
    };
  });
  expect(initial.motion).toBe('on');
  expect(initial.hasCard).toBe(true);
  expect(initial.opacity).toBe('0');

  await page.locator('#evidence').scrollIntoViewIfNeeded();
  await page.locator('#evidence .evidence-card').nth(2).scrollIntoViewIfNeeded();
  const card = page.locator('#evidence .evidence-card').nth(2);
  await expect(card).toHaveClass(/is-in/, { timeout: 5000 });

  // The numbers count up: catch a mid-flight value (or a CSS animation still
  // running in the card) instead of only checking the end state.
  const midFlight = await page.waitForFunction(() => {
    const counter = document.querySelector('[data-count-to="0.923"]');
    const text = counter?.textContent?.trim();
    if (text && text !== '0.000' && text !== '0.923') return true;
    const card = counter?.closest('.evidence-card');
    return Boolean(card?.getAnimations({ subtree: true }).some((animation) => animation.playState === 'running'));
  }, null, { timeout: 3000, polling: 25 }).then(() => true).catch(() => false);
  expect(midFlight).toBe(true);

  await expect(card).toHaveCSS('opacity', '1', { timeout: 5000 });
  await expect(page.locator('[data-count-to="0.923"]')).toHaveText('0.923', { timeout: 5000 });
  await expect(page.locator('[data-count-time="6"]')).toHaveText('00:06', { timeout: 5000 });
  await expect(page.locator('.mini-verified')).toHaveCSS('opacity', '1', { timeout: 5000 });
});

test('print shows the final states without waiting for the entrance', async ({ page }) => {
  await page.goto('./');
  await page.emulateMedia({ media: 'print' });

  await expect(page.locator('.mini-answer')).toHaveCSS('opacity', '1');
  await expect(page.locator('.mini-verified')).toHaveCSS('opacity', '1');
  const barTransform = await page.locator('.metric-line .metric-bar i').first()
    .evaluate((el) => getComputedStyle(el).transform);
  expect(['none', 'matrix(1, 0, 0, 1, 0, 0)']).toContain(barTransform);
  await expect(page.locator('.closing-inner mark')).toHaveCSS('background-size', '100% 100%');
  const hidden = await page.evaluate(() => [...document.querySelectorAll('.reveal:not(.is-in)')]
    .filter((el) => getComputedStyle(el).opacity === '0').length);
  expect(hidden).toBe(0);
});

test('without JavaScript every card and number is already final', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto('./');
  await expect(page.locator('.evidence-card').first()).toHaveCSS('opacity', '1');
  await expect(page.locator('[data-count-to="0.923"]')).toHaveText('0.923');
  await expect(page.locator('[data-count-time="6"]')).toHaveText('00:06');
  await expect(page.locator('html[data-motion]')).toHaveCount(0);
  await context.close();
});

test('keyboard focus reveals its card at once', async ({ page }) => {
  await page.goto('./');
  const link = page.locator('.project-card-link').first();
  await link.focus();
  const revealed = await page.waitForFunction(() => {
    const card = document.querySelector('.project-card-link')?.closest('.project-card');
    return Boolean(card) && parseFloat(getComputedStyle(card).opacity) >= 0.9;
  }, null, { timeout: 250, polling: 20 }).then(() => true).catch(() => false);
  expect(revealed).toBe(true);
});

test('the evaluation report link stays right-aligned when the pipeline meta wraps on mobile', async ({ page }) => {
  for (const width of [320, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('./');
    const boxes = await page.evaluate(() => {
      const meta = document.querySelector('.pipe-meta').getBoundingClientRect();
      const link = document.querySelector('.pipe-eval').getBoundingClientRect();
      const arrow = document.querySelector('.eval-arrow');
      return { meta: { left: meta.left, right: meta.right, width: meta.width }, link: { left: link.left, right: link.right }, arrowTransform: getComputedStyle(arrow).transform };
    });
    expect(boxes.link.right, `${width}px link right edge`).toBeGreaterThan(boxes.meta.left + boxes.meta.width / 2);
    expect(Math.abs(boxes.link.right - boxes.meta.right), `${width}px link flush with meta right`).toBeLessThanOrEqual(1);
    expect(boxes.arrowTransform, `${width}px arrow stays unmirrored`).not.toContain('-1');
  }
});

test('turning reduced motion on mid-visit settles everything at once', async ({ page }) => {
  await page.goto('./');
  await page.locator('#evidence .evidence-card').nth(2).scrollIntoViewIfNeeded();
  // Let the counter get underway so there is an animation to cancel.
  await page.waitForFunction(() => {
    const text = document.querySelector('[data-count-to="0.923"]')?.textContent?.trim();
    return Boolean(text) && text !== '0.923';
  }, null, { timeout: 3000, polling: 25 }).catch(() => {});

  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.waitForFunction(() => !document.documentElement.dataset.motion, null, { timeout: 2000 });
  expect(await page.evaluate(() => document.querySelectorAll('.reveal:not(.is-in)').length)).toBe(0);
  await expect(page.locator('[data-count-to="0.923"]')).toHaveText('0.923');
  await expect(page.locator('[data-count-time="6"]')).toHaveText('00:06');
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
