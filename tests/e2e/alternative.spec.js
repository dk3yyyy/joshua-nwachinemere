import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const projects = [
  'Volyx Lens',
  'Local Review Intelligence',
  'Football Forecasting Lab',
  'Telegram Social Video Downloader',
  'Bug Hunter',
];
const widths = [320, 390, 768, 1024, 1366];

function monitorRuntime(page) {
  const errors = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  page.on('requestfailed', (request) => {
    if (new URL(request.url()).origin !== new URL(page.url()).origin) return;
    const failure = request.failure()?.errorText ?? '';
    if (failure.includes('ERR_ABORTED')) return;
    errors.push(`request: ${request.method()} ${request.url()} ${failure}`);
  });
  return errors;
}

async function expectNoOverflow(page, label) {
  const geometry = await page.evaluate(() => ({
    page: [document.documentElement.scrollWidth, document.documentElement.clientWidth],
    boxes: [...document.querySelectorAll('.hero, .hero-projects, .project-card, .ledger, .writing-list')].map((node) => ({
      className: node.className,
      scrollWidth: node.scrollWidth,
      clientWidth: node.clientWidth,
    })),
  }));
  expect(geometry.page[0], `${label} page overflow`).toBeLessThanOrEqual(geometry.page[1] + 1);
  for (const box of geometry.boxes) {
    expect(box.scrollWidth, `${label} ${box.className} overflow`).toBeLessThanOrEqual(box.clientWidth + 1);
  }
}

test('portfolio content, links, accessibility and runtime are clean', async ({ page }) => {
  const errors = monitorRuntime(page);
  await page.setViewportSize({ width: 1366, height: 900 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);

  await expect(page.getByRole('heading', { level: 1, name: 'Joshua Nwachinemere, AI Engineer. I build intelligent AI systems.' })).toBeVisible();
  await expect(page.locator('.hero-project')).toHaveCount(3);
  await expect(page.locator('.project-card--primary')).toHaveCount(3);
  await expect(page.locator('.more-work-item')).toHaveCount(2);
  for (const project of projects.slice(0, 3)) {
    await expect(page.getByRole('heading', { name: project, exact: true })).toBeVisible();
  }
  for (const project of projects.slice(3)) {
    await expect(page.getByText(project, { exact: true }).first()).toBeVisible();
  }
  await expect(page.locator('.contribution-row')).toHaveCount(13);
  await expect(page.locator('.contribution-row:visible')).toHaveCount(13);
  await expect(page.locator('body')).not.toContainText('joshua0nwachinemere@gmail.com');
  await expect(page.locator('body')).not.toContainText('josh0victor@outlook.com');
  await expect(page.getByRole('link', { name: 'Email me', exact: true })).toHaveAttribute(
    'href',
    'mailto:joshua0nwachinemere@gmail.com?subject=AI%20Engineer%20opportunity',
  );
  await expect(page.locator('meta[name="theme-color"][media="(prefers-color-scheme: light)"]')).toHaveAttribute('content', '#fafafa');
  await expect(page.locator('meta[name="theme-color"][media="(prefers-color-scheme: dark)"]')).toHaveAttribute('content', '#111110');
  await expect(page.locator('.theme-control, .theme-toggle')).toHaveCount(0);

  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
  expect(errors).toEqual([]);
});

test('the assistant launcher does not cover the hero actions on a tall phone', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('./');
  await expect(page.locator('.hero-actions')).toBeInViewport();
  await expect(page.locator('.assistant-launcher')).toBeHidden();
  const hitsWidget = await page.evaluate(() => {
    const el = document.querySelector('.assistant-launcher');
    const rect = el.getBoundingClientRect();
    const target = document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2);
    return Boolean(target?.closest('[data-assistant]'));
  });
  expect(hitsWidget).toBe(false);
  await page.evaluate(() => window.scrollTo(0, 120));
  await expect(page.locator('[data-assistant]')).not.toHaveClass(/assistant-widget--over-actions/);
  await expect(page.locator('.assistant-launcher')).toBeVisible();
});

test('the assistant launcher reacts when late layout shifts hero actions under it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 1200 });
  await page.goto('./');
  const assistant = page.locator('[data-assistant]');
  const launcher = page.locator('.assistant-launcher');
  await expect(launcher).toBeVisible();
  await expect(assistant).not.toHaveClass(/assistant-widget--over-actions/);
  await page.evaluate(() => {
    const style = document.createElement('style');
    style.id = 'late-layout';
    style.textContent = '.hero-inner { padding-top: 300px; }';
    document.head.append(style);
  });
  await expect(assistant).toHaveClass(/assistant-widget--over-actions/);
  await expect(launcher).toBeHidden();
  await page.evaluate(() => document.getElementById('late-layout')?.remove());
  await expect(launcher).toBeVisible();
  await expect(assistant).not.toHaveClass(/assistant-widget--over-actions/);
});

test('closing the assistant when the launcher is suppressed keeps focus visible', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  const assistant = page.locator('[data-assistant]');
  const launcher = page.locator('.assistant-launcher');
  await launcher.click();
  await expect(assistant.getByRole('dialog')).toBeVisible();
  await page.evaluate(() => window.scrollTo({ top: 80, behavior: 'instant' }));
  await page.keyboard.press('Escape');
  await expect(assistant.getByRole('dialog')).toBeHidden();
  await expect(page.locator('.hero-actions .button-primary')).toBeFocused();
  await expect(launcher).toBeHidden();
});

test('assistant opens, answers from local evidence, and closes accessibly', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');

  const assistant = page.locator('[data-assistant]');
  const launcher = assistant.getByRole('button', { name: 'Ask Joshua', exact: true });
  await expect(launcher).toBeVisible();
  await expect(launcher).toHaveAttribute('aria-expanded', 'false');
  await expect(assistant.getByRole('dialog')).toBeHidden();

  await launcher.click();
  await expect(launcher).toHaveAttribute('aria-expanded', 'true');
  await expect(assistant.getByRole('dialog')).toBeVisible();
  await expect(assistant.getByRole('heading', { name: 'Ask Joshua' })).toBeVisible();

  await assistant.getByRole('button', { name: 'RAG and evaluation' }).click();
  await expect(assistant.getByText(/Hybrid Recall@5 of 0\.923/)).toBeVisible();
  await expect(assistant.getByRole('link', { name: /Local Review Intelligence/ })).toHaveAttribute('href', '#project-local-ai');

  await assistant.getByRole('button', { name: 'Bots and automation' }).click();
  await expect(assistant.getByText(/Telegram social-video workflow/)).toBeVisible();
  await expect(assistant.getByText(/unique users/)).toBeVisible();
  await expect(assistant.getByRole('link', { name: /User Count Telegram Bot/ })).toHaveAttribute('href', 'https://github.com/dk3yyyy/user_count');

  const input = assistant.getByLabel('Ask a question about Joshua');
  await input.fill('What is Joshua’s home address?');
  await page.keyboard.press('Control+Enter');
  await expect(assistant.getByText(/can’t answer that from the verified evidence/)).toBeVisible();
  // Keyboards and mice return to the box; touch screens close the keyboard so the answer shows.
  const touchScreen = await page.evaluate(() => matchMedia('(hover: none) and (pointer: coarse)').matches);
  if (touchScreen) await expect(input).not.toBeFocused();
  else await expect(input).toBeFocused();
  await expect(input).toHaveValue('');

  await page.keyboard.press('Escape');
  await expect(assistant.getByRole('dialog')).toBeHidden();
  await expect(launcher).toBeFocused();
});

test('responsive layout keeps the page and major regions inside the viewport', async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const errors = monitorRuntime(page);
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await expectNoOverflow(page, `${width}px`);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('.project-card--primary')).toHaveCount(3);
    await expect(page.locator('.contribution-row')).toHaveCount(13);
    const layout = await page.evaluate(() => ({
      heroHeight: document.querySelector('.hero').getBoundingClientRect().height,
      headlineTop: document.querySelector('.hero h1').getBoundingClientRect().top,
      pipelineBottom: document.querySelector('.pipe-stage').getBoundingClientRect().bottom,
      cardColumns: getComputedStyle(document.querySelector('.project-grid')).gridTemplateColumns.split(' ').length,
      ledgerColumns: getComputedStyle(document.querySelector('.ledger')).gridTemplateColumns.split(' ').length,
    }));
    if (width >= 1024) {
      // Side by side: words and pipeline share one compact first screen.
      expect(layout.heroHeight).toBeLessThan(760);
    } else {
      // Stacked: the headline and the whole pipeline still fit the first screen.
      expect(layout.headlineTop).toBeGreaterThanOrEqual(0);
      expect(layout.pipelineBottom).toBeLessThanOrEqual(900);
    }
    expect(layout.cardColumns).toBe(width >= 1024 ? 3 : width >= 768 ? 2 : 1);
    expect(layout.ledgerColumns).toBe(width >= 900 ? 2 : 1);
    await testInfo.attach(`portfolio-${width}`, { body: await page.screenshot(), contentType: 'image/png' });
    await page.waitForLoadState('networkidle');
  }
  expect(errors).toEqual([]);
});

test('mobile navigation is keyboard operable and closes with Escape', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const menu = page.locator('.menu-button');
  await expect(menu).toBeVisible();
  await menu.focus();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('#primary-nav')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeFocused();
});

test('all content remains available without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Joshua Nwachinemere, AI Engineer. I build intelligent AI systems.' })).toBeVisible();
  for (const project of projects) {
    // Phones hide the hero's project shortcuts; the projects themselves must still show.
    await expect(page.getByText(project, { exact: true }).filter({ visible: true }).first()).toBeVisible();
  }
  await expect(page.locator('[data-assistant]')).toBeHidden();
  await context.close();
});

test('reduced motion and forced colours remain usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', forcedColors: 'active' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  await expectNoOverflow(page, 'reduced motion');
  expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('the lost robot searches the 404 page and rests with reduced motion', async ({ page }) => {
  await page.goto('./404.html');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page doesn’t exist.');
  await expect(page.locator('.lit-3')).toHaveCSS('opacity', '1', { timeout: 10000 });
  await expect(page.locator('.lit-1')).toHaveCSS('opacity', '1', { timeout: 10000 });
  for (const width of [320, 390, 640, 641, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const clear = await page.evaluate(() => {
      const scene = document.querySelector('.scene').getBoundingClientRect();
      const copy = document.querySelector('.copy').getBoundingClientRect();
      return document.documentElement.scrollWidth <= innerWidth + 1 && (scene.right <= copy.left || scene.bottom <= copy.top);
    });
    expect(clear, `${width}px`).toBe(true);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.lit-2')).toHaveCSS('opacity', '1');
  await expect(page.locator('.lit-1')).toHaveCSS('opacity', '0');
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
});

test('the guide robot reads along and is pleased with the answer', async ({ page }) => {
  await page.goto('./');
  const widget = page.locator('[data-assistant]');
  await page.evaluate(() => window.scrollTo(0, 1500));
  await expect(widget).toHaveAttribute('data-mood', 'idle');
  await page.locator('.assistant-launcher').click();
  await expect(page.locator('.assistant-seat .guide')).toBeVisible();
  await page.locator('#assistant-question').fill('Who is Joshua?');
  await expect(widget).toHaveAttribute('data-mood', 'reading');
  await page.locator('.assistant-submit').click();
  await expect(widget).toHaveAttribute('data-mood', 'happy');
  await expect(page.locator('.assistant-message--thinking')).toHaveCount(0);
  await expect(widget).toHaveAttribute('data-mood', 'idle', { timeout: 6000 });
});

test('the guide robot thinks and the waiting message stays until a delayed answer arrives', async ({ page, baseURL }) => {
  const url = new URL('./', baseURL);
  url.hostname = 'preview.localhost';
  let release;
  const hold = new Promise((resolve) => { release = resolve; });
  await page.route('**/api/ask', async (route) => {
    await hold;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ outcome: 'invalid', answer: 'Delayed answer', citations: [], suggestedQuestions: [] }),
    });
  });
  await page.goto(url.href);
  const widget = page.locator('[data-assistant]');
  await page.locator('.assistant-launcher').click();
  await expect(widget).toHaveAttribute('data-mood', 'happy');
  await page.locator('#assistant-question').fill('Who is Joshua?');
  await expect(widget).toHaveAttribute('data-mood', 'reading');
  await page.locator('.assistant-submit').click();
  await expect(widget).toHaveAttribute('data-mood', 'thinking');
  const thinking = page.locator('.assistant-message--thinking');
  await expect(thinking).toBeVisible();
  await expect(thinking).toContainText('Looking through Joshua’s work');
  await page.waitForTimeout(300);
  await expect(thinking).toBeVisible();
  await expect(widget).toHaveAttribute('data-mood', 'thinking');
  release();
  await expect(widget).toHaveAttribute('data-mood', 'happy');
  await expect(thinking).toHaveCount(0);
  await expect(page.getByText('Delayed answer', { exact: true })).toBeVisible();
  await expect(widget).toHaveAttribute('data-mood', 'idle', { timeout: 6000 });
});

test('the assistant launcher stays off the pipeline controls on short laptop windows', async ({ page }) => {
  for (const size of [{ width: 1366, height: 650 }, { width: 1440, height: 700 }, { width: 1024, height: 690 }]) {
    await page.setViewportSize(size);
    await page.goto('./');
    const assistant = page.locator('[data-assistant]');
    await expect(assistant, `${size.width}x${size.height}`).toHaveClass(/assistant-widget--over-actions/);
    await expect(page.locator('.assistant-launcher')).toBeHidden();
    // Both pipeline controls sit under the launcher's corner and stay clickable.
    const hits = await page.evaluate(() => {
      const toggle = document.querySelector('[data-pipe-toggle]').getBoundingClientRect();
      const report = document.querySelector('.pipe-eval a').getBoundingClientRect();
      const at = (x, y) => document.elementFromPoint(x, y);
      return {
        toggle: Boolean(at(toggle.left + toggle.width / 2, toggle.top + toggle.height / 2)?.closest('[data-pipe-toggle]')),
        report: Boolean(at(report.left + report.width - 4, report.top + report.height / 2)?.closest('.pipe-eval a')),
      };
    });
    expect(hits).toEqual({ toggle: true, report: true });
  }

  // The pause button really pauses, and the launcher comes back once it scrolls clear.
  await page.setViewportSize({ width: 1366, height: 650 });
  await page.goto('./');
  await page.locator('[data-pipe-toggle]').click();
  await expect(page.locator('[data-pipe-toggle]')).toHaveAttribute('data-state', 'paused');
  await expect(page.locator('.assistant-launcher')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('[data-assistant] .assistant-panel')).toBeHidden();
  await page.evaluate(() => window.scrollTo(0, 400));
  await expect(page.locator('[data-assistant]')).not.toHaveClass(/assistant-widget--over-actions/);
  await expect(page.locator('.assistant-launcher')).toBeVisible();
});

test('closing the assistant returns focus to the pipeline control under the launcher', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto('./');
  const launcher = page.locator('.assistant-launcher');
  await expect(launcher).toBeVisible();
  await launcher.click();
  await expect(page.locator('[data-assistant] [role="dialog"]')).toBeVisible();
  // Shrink the window while the panel is open so the launcher would land on the toggle.
  await page.setViewportSize({ width: 1366, height: 650 });
  await page.waitForTimeout(100);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-assistant] [role="dialog"]')).toBeHidden();
  await expect(page.locator('[data-pipe-toggle]')).toBeFocused();
  await expect(launcher).toBeHidden();
});

test('an open panel keeps the launcher off the control it would cover', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto('./');
  const assistant = page.locator('[data-assistant]');
  const launcher = page.locator('.assistant-launcher');
  const dialog = assistant.locator('[role="dialog"]');
  await launcher.click();
  await expect(dialog).toBeVisible();
  // Shrink the window while the panel is open: the pause button comes under the
  // launcher's corner, so the launcher hides rather than sitting on top of it.
  await page.setViewportSize({ width: 1366, height: 650 });
  await expect(assistant).toHaveClass(/assistant-widget--over-actions/);
  await expect(launcher).toBeHidden();
  await expect(dialog).toBeVisible();
  // A real click on the pause button pauses the pipeline (and dismisses the panel).
  const toggle = await page.locator('[data-pipe-toggle]').boundingBox();
  await page.mouse.click(toggle.x + toggle.width / 2, toggle.y + toggle.height / 2);
  await expect(page.locator('[data-pipe-toggle]')).toHaveAttribute('data-state', 'paused');
  await expect(page.locator('.pipeline')).toHaveClass(/is-paused/);
  await expect(dialog).toBeHidden();
});

test('hiding the launcher while it has focus moves focus to the control underneath', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto('./');
  const launcher = page.locator('.assistant-launcher');
  await launcher.focus();
  await expect(launcher).toBeFocused();
  await page.setViewportSize({ width: 1366, height: 650 });
  await expect(page.locator('[data-pipe-toggle]')).toBeFocused();
  await expect(launcher).toBeHidden();
});

test('focus returns to the specific hero button under the launcher, not always the primary one', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('./');
  const assistant = page.locator('[data-assistant]');
  const launcher = page.locator('.assistant-launcher');
  // Scroll past the hero buttons far enough that the launcher is visible, then open.
  await page.evaluate(() => window.scrollTo({ top: 400, behavior: 'instant' }));
  await expect(launcher).toBeVisible();
  await launcher.click();
  await expect(assistant.locator('[role="dialog"]')).toBeVisible();
  // With the panel open the launcher is shown; scroll so it sits only on "Download CV".
  await page.evaluate(() => window.scrollTo({ top: 80, behavior: 'instant' }));
  await page.keyboard.press('Escape');
  await expect(assistant.locator('[role="dialog"]')).toBeHidden();
  await expect(page.locator('.hero-actions .button-secondary')).toBeFocused();
  await expect(page.locator('.hero-actions .button-secondary')).toHaveText('Download CV');
  await expect(launcher).toBeHidden();
});

test('a suggestion answer leaves an unsent draft alone, while a typed question still clears', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('./');
  const assistant = page.locator('[data-assistant]');
  await assistant.locator('.assistant-launcher').click();
  const input = assistant.getByLabel('Ask a question about Joshua');
  const draft = 'What is his education? (not sent yet)';
  await input.fill(draft);
  await assistant.getByRole('button', { name: 'Who is Joshua?' }).click();
  await expect(assistant.locator('.assistant-message--answer')).toHaveCount(2);
  await expect(input).toHaveValue(draft);
  // A question typed into the box still leaves it as soon as it is sent.
  await input.fill('Who is Joshua?');
  await page.keyboard.press('Enter');
  await expect(input).toHaveValue('');
  await expect(assistant.locator('.assistant-message--answer')).toHaveCount(3);
});

test('Enter that commits an IME composition does not send the half-typed question', async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('./');
  const assistant = page.locator('[data-assistant]');
  await assistant.locator('.assistant-launcher').click();
  const input = assistant.locator('#assistant-question');
  await input.focus();
  const cdp = await context.newCDPSession(page);
  await cdp.send('Input.imeSetComposition', { text: 'who is', selectionStart: 6, selectionEnd: 6 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 229, nativeVirtualKeyCode: 229 });
  await cdp.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 229, nativeVirtualKeyCode: 229 });
  await expect(assistant.locator('.assistant-message--question')).toHaveCount(0);
  await expect(input).toHaveValue('who is');
  await expect(assistant.locator('.assistant-form')).not.toHaveAttribute('data-busy', 'true');
  // Once the composition is committed, Enter sends the question as usual.
  await cdp.send('Input.insertText', { text: ' Who is Joshua?' });
  await input.press('Enter');
  await expect(assistant.locator('.assistant-message--question .assistant-copy')).toHaveText(['Who is Joshua?']);
  await expect(assistant.locator('.assistant-message--answer')).toHaveCount(2);
  await expect(input).toHaveValue('');
});

test('the email fallback is scrolled into view when it would open below the fold', async ({ page }, testInfo) => {
  const mobile = testInfo.project.name === 'mobile';
  await page.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 });
  await page.goto('./');
  await page.evaluate(() => {
    const button = document.querySelector('.closing-actions a[href^="mailto:"]');
    const bottom = button.getBoundingClientRect().bottom + window.scrollY;
    window.scrollTo({ top: bottom - window.innerHeight + 23, behavior: 'instant' });
  });
  await page.locator('.closing-actions a[href^="mailto:"]').click();
  const fallback = page.locator('[data-email-fallback]');
  await expect(fallback).toBeVisible({ timeout: 4000 });
  await expect(fallback).toBeInViewport({ ratio: 1 });
});

test('copying the email address twice keeps the second confirmation for its full two seconds', async ({ page }) => {
  await page.addInitScript(() => {
    window.__copiedEmails = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (text) => { window.__copiedEmails.push(text); } },
    });
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('./');
  await page.evaluate(() => { document.querySelector('[data-email-fallback]').hidden = false; });
  const copy = page.locator('[data-email-fallback] .email-copy');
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

test('the mobile menu can reach every link on a short landscape screen', async ({ page }) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto('./');
  await page.locator('.menu-button').click();
  const nav = page.locator('#primary-nav');
  await expect(nav).toBeVisible();
  const scrolls = await nav.evaluate((el) => ({
    overflowY: getComputedStyle(el).overflowY,
    extra: el.scrollHeight - el.clientHeight,
    bottom: el.getBoundingClientRect().bottom,
    vh: innerHeight,
  }));
  expect(scrolls.bottom).toBeLessThanOrEqual(scrolls.vh);
  expect(scrolls.overflowY).toBe('auto');
  expect(scrolls.extra).toBeGreaterThan(0);
  const contact = nav.getByRole('link', { name: 'Contact' });
  await contact.scrollIntoViewIfNeeded();
  await expect(contact).toBeInViewport();
  await contact.click();
  await expect(page.locator('.menu-button')).toHaveAttribute('aria-expanded', 'false');
  await expect(page).toHaveURL(/#contact$/);
});
