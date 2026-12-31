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

  const images = page.locator('.about-portrait img, .about-photo img');
  await expect(images).toHaveCount(4);
  for (let index = 0; index < 4; index += 1) {
    await images.nth(index).scrollIntoViewIfNeeded();
    await expect.poll(async () => images.nth(index).evaluate((image) => (
      image.complete && image.naturalWidth > 0 ? image.currentSrc : ''
    ))).toMatch(/-480\.webp$|-800\.webp$|-1080\.webp$|-1200\.webp$|-1600\.webp$/);
  }
  await expect(page.locator('.about-portrait img')).toHaveAttribute('width', '1600');
  await expect(page.locator('.about-portrait img')).toHaveAttribute('height', '2000');

  const graph = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent())['@graph'];
  const about = graph.find((node) => node['@type'] === 'AboutPage');
  expect(about?.primaryImageOfPage?.width).toBe(1600);
  expect(about?.image?.map((image) => image.url)).toEqual(expect.arrayContaining([
    expect.stringContaining('joshua-nwachinemere-portrait.jpg'),
    expect.stringContaining('joshua-nwachinemere-at-work.jpg'),
    expect.stringContaining('joshua-nwachinemere-presenting.jpg'),
    expect.stringContaining('joshua-nwachinemere-grainger-market.jpg'),
  ]));
  const person = graph.find((node) => node['@type'] === 'Person');
  expect(Array.isArray(person?.image)).toBe(true);
  expect(person?.image?.map((image) => image.url)).toEqual(expect.arrayContaining([
    expect.stringContaining('joshua-nwachinemere-portrait-square.jpg'),
    expect.stringContaining('joshua-nwachinemere-portrait.jpg'),
  ]));

  // Let the last scroll reveal settle before auditing contrast.
  await expect.poll(async () => page.locator('.about-personal .about-copy').evaluate((element) => (
    getComputedStyle(element).opacity
  ))).toBe('1');

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
  expect(errors).toEqual([]);
});

test('the hero portrait is fetched once from the preloaded candidate', async ({ page }) => {
  const requests = [];
  page.on('request', (request) => {
    if (/\/about\/media\/joshua-nwachinemere-portrait-\d+\.webp$/.test(request.url())) requests.push(request.url());
  });
  await page.goto('./about/', { waitUntil: 'networkidle' });
  await page.waitForTimeout(450);
  expect([...new Set(requests)]).toHaveLength(1);
  expect(requests).toHaveLength(1);
});

test('a 3x phone chooses the lighter 1080w portrait once', async ({ browser }, testInfo) => {
  const context = await browser.newContext({
    baseURL: testInfo.project.use.baseURL,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 3,
  });
  const page = await context.newPage();
  const requests = [];
  page.on('request', (request) => {
    if (/\/about\/media\/joshua-nwachinemere-portrait-\d+\.webp$/.test(request.url())) requests.push(request.url());
  });
  await page.goto('./about/', { waitUntil: 'networkidle' });
  const portrait = page.locator('.about-portrait img');
  await expect.poll(() => portrait.evaluate((image) => image.currentSrc.split('/').pop()))
    .toBe('joshua-nwachinemere-portrait-1080.webp');
  expect(requests).toEqual([expect.stringMatching(/\/joshua-nwachinemere-portrait-1080\.webp$/)]);
  await context.close();
});

test('a robot and an alien take turns behind the surname, meet, and swap sides', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto('./about/');
  const name = page.getByRole('heading', { level: 1, name: 'Joshua Nwachinemere.' });
  const robot = page.locator('.about-robot--robot');
  const alien = page.locator('.about-robot--alien');
  const act = async (value, robotOut, alienOut) => {
    await expect(name).toHaveAttribute('data-act', value, { timeout: 12000 });
    await expect(robot).toBeVisible({ visible: robotOut });
    await expect(alien).toBeVisible({ visible: alienOut });
  };
  const robotIsLeft = () => page.evaluate(() => {
    const left = (selector) => document.querySelector(selector).getBoundingClientRect().left;
    return left('.about-robot--robot') < left('.about-robot--alien');
  });
  await act('robot', true, false);
  await act('alien', false, true);
  await act('both', true, true);
  expect(await robotIsLeft()).toBe(true);
  await act('robot', true, false);
  await act('alien', false, true);
  await act('both', true, true);
  expect(await robotIsLeft(), 'they swap sides every round').toBe(false);
  for (const width of [320, 390, 880, 881, 1180, 1366, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const fits = await page.evaluate(() => {
      const mark = document.querySelector('.hero-line--last mark');
      return mark.getBoundingClientRect().right <= mark.closest('.hero-line').getBoundingClientRect().right + 1
        && document.documentElement.scrollWidth <= innerWidth + 1;
    });
    expect(fits, `surname fits at ${width}px`).toBe(true);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./about/');
  await page.waitForTimeout(2000);
  await expect(robot).toBeHidden();
  await expect(alien).toBeHidden();
});

test('turning on reduced motion after load hides the friends and restarts when off', async ({ page }) => {
  await page.goto('./about/');
  const name = page.getByRole('heading', { level: 1, name: 'Joshua Nwachinemere.' });
  const friendVisible = () => page.evaluate(() => [...document.querySelectorAll('.about-robot')].some((node) => getComputedStyle(node).display !== 'none'));
  await expect(name).toHaveAttribute('data-act', /robot|alien|both/, { timeout: 6000 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => name.evaluate((node) => node.dataset.act || '')).toBe('');
  expect(await friendVisible()).toBe(false);
  await page.waitForTimeout(1500);
  expect(await friendVisible()).toBe(false);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect.poll(friendVisible, { timeout: 6000 }).toBe(true);
  await expect(name).toHaveAttribute('data-act', /robot|alien|both/, { timeout: 6000 });
});

test('the About page plays its hero entrance once and settles at rest', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('./about/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('html')).toHaveClass(/has-motion/);
  await expect(page.locator('html')).toHaveClass(/has-intro/);
  await expect(page.locator('.intro-veil')).toHaveCount(0);
  await expect(page.locator('.hero-line-inner').first()).toHaveCSS('animation-name', 'about-hero-rise');
  await expect(page.locator('.about-portrait picture')).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.about-portrait img')).toHaveCSS('animation-name', 'none');

  await expect(page.locator('html')).not.toHaveClass(/has-intro/, { timeout: 3000 });
  await expect(page.locator('.hero-line').first()).toBeVisible();
  await expect(page.locator('.hero-line-inner').first()).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.about-portrait img')).toHaveCSS('transform', 'none');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  expect(errors).toEqual([]);
});

test('About photos load unclipped without scrolling, then wipe in when scrolled into view', async ({ page }) => {
  await page.goto('./about/');
  await expect(page.locator('html')).toHaveClass(/has-reveal/);
  const photos = page.locator('.about-photo');
  await expect(photos).toHaveCount(3);
  for (let index = 0; index < 3; index += 1) {
    const photo = photos.nth(index);
    await expect.poll(async () => photo.locator('img').evaluate((image) => (
      image.complete && image.naturalWidth > 0 ? image.currentSrc : ''
    ))).toMatch(/-480\.webp$|-800\.webp$|-1200\.webp$|-1600\.webp$/);
    expect(await photo.evaluate((element) => getComputedStyle(element.querySelector('picture')).clipPath)).toBe('none');
  }
  for (let index = 0; index < 3; index += 1) {
    const photo = photos.nth(index);
    await photo.scrollIntoViewIfNeeded();
    await expect(photo).toHaveClass(/is-inview/);
    await expect(photo.locator('picture')).toHaveCSS('animation-name', 'about-photo-reveal');
    await expect.poll(async () => photo.locator('picture').evaluate((element) => (
      getComputedStyle(element).clipPath
    ))).toBe('none');
  }
});

test('the tech stack floats in three opposing rows and pauses on hover', async ({ page }, testInfo) => {
  await page.goto('./about/');
  const stack = page.locator('.about-stack');
  await stack.scrollIntoViewIfNeeded();
  await expect(stack.locator('.stack-row')).toHaveCount(3);
  await expect(stack.locator('.stack-chip')).toHaveCount(48);
  await expect.poll(async () => stack.locator('.stack-icon img').evaluateAll((images) => (
    images.every((image) => image.complete && image.naturalWidth > 0)
  ))).toBe(true);

  const row = stack.locator('.stack-row--a .stack-track');
  const before = await row.evaluate((element) => getComputedStyle(element).transform);
  await page.waitForTimeout(350);
  const after = await row.evaluate((element) => getComputedStyle(element).transform);
  expect(after).not.toBe(before);

  if (testInfo.project.name === 'desktop') {
    await stack.locator('.stack-stage').hover();
    const paused = await row.evaluate((element) => getComputedStyle(element).animationPlayState);
    expect(paused).toBe('paused');
  }
});

test('reduced motion skips the entrance, reveals and transform animations', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('/about/');
  await expect(page.locator('html')).not.toHaveClass(/has-motion|has-intro|has-reveal/);
  await expect(page.locator('.intro-veil')).toHaveCount(0);
  await expect(page.locator('h1')).toBeVisible();
  const state = await page.evaluate(() => ({
    line: getComputedStyle(document.querySelector('.hero-line-inner')).animationName,
    photoClip: getComputedStyle(document.querySelector('.about-photo picture')).clipPath,
    photoTransform: getComputedStyle(document.querySelector('.about-photo img')).transform,
    portraitClip: getComputedStyle(document.querySelector('.about-portrait picture')).clipPath,
    progress: getComputedStyle(document.querySelector('.scroll-progress')).display,
    stackTrack: getComputedStyle(document.querySelector('.stack-track')).animationName,
    duplicateGroup: getComputedStyle(document.querySelector('.stack-group + .stack-group')).display,
  }));
  expect(state).toEqual({ line: 'none', photoClip: 'none', photoTransform: 'none', portraitClip: 'none', progress: 'none', stackTrack: 'none', duplicateGroup: 'none' });
  await context.close();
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
  await expect(page.locator('.background-portrait img')).toHaveAttribute('alt', 'Portrait of Joshua Nwachinemere, AI Engineer, in an olive green jumper and cap');
  const more = page.locator('.background-head .page-link');
  await expect(more).toHaveAttribute('href', '/about/');
  await more.scrollIntoViewIfNeeded();
  await expect.poll(async () => page.locator('.background-portrait img').evaluate((image) => (
    image.complete && image.naturalWidth > 0 ? image.currentSrc : ''
  ))).toMatch(/joshua-nwachinemere-portrait-(?:240|480)\.webp$/);
  await more.click();
  await expect(page).toHaveURL(/\/about\/$/);
});

test('a fresh 1x desktop visit picks the 240w Background thumbnail', async ({ browser }, testInfo) => {
  const context = await browser.newContext({
    baseURL: testInfo.project.use.baseURL,
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const requests = [];
  page.on('request', (request) => {
    if (/\/about\/media\/joshua-nwachinemere-portrait-(?:240|480)\.webp$/.test(request.url())) requests.push(request.url());
  });
  await page.goto('./');
  const thumbnail = page.locator('.background-portrait img');
  await thumbnail.scrollIntoViewIfNeeded();
  await expect.poll(() => thumbnail.evaluate((image) => (
    image.complete && image.naturalWidth > 0 ? image.currentSrc : ''
  ))).toMatch(/joshua-nwachinemere-portrait-240\.webp$/);
  expect(requests.length).toBeGreaterThan(0);
  expect(requests.every((url) => url.endsWith('-240.webp'))).toBe(true);
  await context.close();
});

test('the About email fallback scrolls into view and repeated copies keep their confirmation', async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === 'mobile';
  await page.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 1280, height: 720 });
  await page.addInitScript(() => {
    window.__copiedEmails = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (text) => { window.__copiedEmails.push(text); } },
    });
  });
  await page.goto('./about/');
  const contactEmail = page.locator('.about-actions a[href^="mailto:"]').last();
  await contactEmail.scrollIntoViewIfNeeded();
  await page.evaluate(() => {
    const link = [...document.querySelectorAll('.about-actions a[href^="mailto:"]')].at(-1);
    const bottom = link.getBoundingClientRect().bottom + window.scrollY;
    window.scrollTo({ top: Math.max(0, bottom - window.innerHeight + 23), behavior: 'instant' });
  });
  await contactEmail.click();
  const fallback = page.locator('[data-email-fallback]').last();
  await expect(fallback).toBeVisible({ timeout: 4000 });
  await expect.poll(() => fallback.evaluate((node) => {
    const rect = node.getBoundingClientRect();
    return rect.top >= -1 && rect.bottom <= window.innerHeight + 1;
  })).toBe(true);

  const copy = fallback.locator('.email-copy');
  await copy.click();
  await expect(copy).toHaveText('Copied');
  await page.waitForTimeout(1500);
  await copy.click();
  await expect(copy).toHaveText('Copied');
  await page.waitForTimeout(700); // 2.2s after the first click: the stale timer would have fired
  await expect(copy).toHaveText('Copied');
  await expect(copy).toHaveText('Copy email address', { timeout: 2500 });
  expect(await page.evaluate(() => window.__copiedEmails)).toEqual([
    'joshua0nwachinemere@gmail.com',
    'joshua0nwachinemere@gmail.com',
  ]);
});
