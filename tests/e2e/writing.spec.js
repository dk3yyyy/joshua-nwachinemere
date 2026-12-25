import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const SLUG = 'how-neural-networks-learned-to-change-the-world';
const ESSAY = `/writing/${SLUG}/`;
const AGENT_SLUG = 'from-expert-systems-to-agentic-ai';
const AGENT_ESSAY = `/writing/${AGENT_SLUG}/`;
const ASTAR_SLUG = 'a-search-the-mathematics-behind-intelligent-pathfinding';
const ASTAR_ESSAY = `/writing/${ASTAR_SLUG}/`;
const FOOTFALL_SLUG = 'counting-people-not-just-fitting-models';
const FOOTFALL_ESSAY = `/writing/${FOOTFALL_SLUG}/`;

test('the home page lists the self-hosted essays first and opens one', async ({ page }) => {
  const errors = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('requestfailed', (request) => {
    const failure = request.failure()?.errorText ?? '';
    if (!failure.includes('ERR_ABORTED')) errors.push(`request: ${request.url()} ${failure}`);
  });

  await page.goto('./');
  const rows = page.locator('#writing .writing-row');
  await expect(rows).toHaveCount(10);
  await expect(rows.first()).toContainText('The intelligence paradox: why AI can solve complex problems but fail at simple tasks');
  await expect(rows.first()).toContainText('Essay');
  await expect(rows.first()).toHaveAttribute('href', '/writing/the-intelligence-paradox/');
  const footfallRow = page.locator(`#writing .writing-row[href="${FOOTFALL_ESSAY}"]`);
  await expect(footfallRow).toContainText('Counting People, Not Just Fitting Models');
  await expect(footfallRow).toContainText('Essay');
  const agentRow = page.locator(`#writing .writing-row[href="${AGENT_ESSAY}"]`);
  await expect(agentRow).toContainText('From Expert Systems to Agentic AI: How Intelligent Systems Evolved');
  await expect(agentRow).toContainText('Essay');
  const neuralRow = page.locator(`#writing .writing-row[href="${ESSAY}"]`);
  await expect(neuralRow).toContainText('How neural networks learned to change the world');
  await expect(neuralRow).toContainText('Essay');
  await expect(page.locator('#writing')).toContainText('A Million-Token Context Is Not Memory');

  await neuralRow.click();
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
  expect(post.dateModified).toContain('2026-12-24');
  expect(faq.mainEntity).toHaveLength(6);
  expect(faq.mainEntity[0]).toMatchObject({ '@type': 'Question', name: 'What is a token?' });
  expect(errors).toEqual([]);
});

test('the header Writing link opens the writing index page', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('./');
  const menu = page.locator('.menu-button');
  if (await menu.isVisible()) await menu.click();
  const link = page.locator('#primary-nav').getByRole('link', { name: 'Writing', exact: true });
  await expect(link).toHaveAttribute('href', '/writing/');
  await expect(link).toBeVisible();
  await link.click();
  await expect(page).toHaveURL(/\/writing\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Writing');
  expect(errors).toEqual([]);
});

test('the /writing/ index lists all writing and links to each piece', async ({ page }) => {
  const errors = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  const response = await page.goto('./writing/');
  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Writing');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/writing\/$/);
  const rows = page.locator('.writing-index-row');
  await expect(rows).toHaveCount(10);
  await expect(rows.first()).toContainText('The intelligence paradox: why AI can solve complex problems but fail at simple tasks');
  await expect(rows.first()).toHaveAttribute('href', '/writing/the-intelligence-paradox/');
  await expect(rows.nth(1)).toContainText('Counting People, Not Just Fitting Models');
  await expect(rows.nth(1)).toHaveAttribute('href', '/writing/counting-people-not-just-fitting-models/');
  await expect(rows.nth(2)).toContainText('A* Search: The Mathematics Behind Intelligent Pathfinding');
  await expect(rows.nth(3)).toContainText('From Expert Systems to Agentic AI: How Intelligent Systems Evolved');
  await expect(rows.nth(4)).toContainText('How neural networks learned to change the world');
  await expect(rows.nth(5)).toContainText('A Million-Token Context Is Not Memory');
  await expect(rows.nth(5)).toHaveAttribute('target', '_blank');
  await expect(page.locator('a.back')).toHaveAttribute('href', '/');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
  expect(errors).toEqual([]);
});

test('a hand writes the title once, then leaves the real heading', async ({ page }) => {
  await page.goto('./writing/');
  const title = page.getByRole('heading', { level: 1, name: 'Writing' });
  await expect(title).toHaveAttribute('data-state', 'writing');
  await expect(title.locator('.title-hand')).toHaveCount(1);
  await expect(title).toHaveAttribute('data-state', 'written', { timeout: 10000 });
  await expect(title.locator('.title-text')).toHaveCSS('opacity', '1');
  await expect(title.locator('svg')).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./writing/');
  await expect(title.locator('svg')).toHaveCount(0);
  await expect(title.locator('.title-text')).toHaveCSS('opacity', '1');
});

test('hovering a row while the hand writes keeps that drawing when the title lands', async ({ page, isMobile }) => {
  test.skip(isMobile, 'mouse hover is a desktop interaction');
  await page.goto('./writing/');
  const title = page.getByRole('heading', { level: 1, name: 'Writing' });
  const rows = page.locator('.writing-index-row');
  await expect(title).toHaveAttribute('data-state', 'writing');
  await rows.nth(2).hover();
  await expect(rows.nth(2)).toHaveClass(/is-drawn/);
  await expect(title).toHaveAttribute('data-state', 'written', { timeout: 10000 });
  await expect(title.locator('svg')).toHaveCount(0);
  await expect(rows.nth(2)).toHaveClass(/is-drawn/);
  await expect(rows.first()).not.toHaveClass(/is-drawn/);
});

test('turning on reduced motion during the hand stops it and reveals the heading', async ({ page }) => {
  await page.goto('./writing/');
  const title = page.getByRole('heading', { level: 1, name: 'Writing' });
  await expect(title).toHaveAttribute('data-state', 'writing');
  await expect(title.locator('.title-hand')).toHaveCount(1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(title).toHaveAttribute('data-state', 'written', { timeout: 1000 });
  await expect(title.locator('svg')).toHaveCount(0, { timeout: 1000 });
  await expect(title.locator('.title-text')).toHaveCSS('opacity', '1');
});

test('turning on reduced motion while the title font loads skips the hand', async ({ page }) => {
  await page.route('**/fonts/google-sans-var.woff2*', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 700));
    await route.continue();
  });
  await page.goto('./writing/', { waitUntil: 'domcontentloaded' });
  const title = page.getByRole('heading', { level: 1, name: 'Writing' });
  await expect(title).toHaveAttribute('data-state', 'waiting');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(title).toHaveAttribute('data-state', 'written', { timeout: 1000 });
  await expect(title.locator('svg')).toHaveCount(0);
  await page.waitForTimeout(900);
  await expect(title.locator('svg')).toHaveCount(0);
  await expect(title).toHaveAttribute('data-state', 'written');
});

test('the writing drawing follows the list, loops continuously and stays still with reduced motion', async ({ page }) => {
  await page.goto('./writing/');
  const rows = page.locator('.writing-index-row');
  await expect(page.locator('.writing-figure button')).toHaveCount(0);
  await expect(rows.first()).toHaveClass(/is-drawn/, { timeout: 10000 });
  await expect(rows.nth(1)).toHaveClass(/is-drawn/, { timeout: 8000 });
  await expect(rows.nth(2)).toHaveClass(/is-drawn/, { timeout: 8000 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./writing/');
  await expect(page.locator('.writing-figure button')).toHaveCount(0);
  await page.waitForTimeout(5500);
  await expect(rows.first()).toHaveClass(/is-drawn/);
  const painted = await page.locator('.writing-figure canvas').evaluate((c) => c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some((v) => v > 0));
  expect(painted).toBe(true);
  for (const width of [320, 390, 760, 761, 960, 1366]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${width}px`).toBe(true);
  }
});

test('the drawing stops off-screen and resumes when it returns', async ({ page }) => {
  await page.goto('./writing/');
  const rows = page.locator('.writing-index-row');
  const canvas = page.locator('.writing-figure canvas');
  await expect(rows.first()).toHaveClass(/is-drawn/, { timeout: 10000 });
  await page.waitForTimeout(150);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(400);
  const frozen = await canvas.evaluate((c) => c.toDataURL());
  await page.waitForTimeout(900);
  expect(await canvas.evaluate((c) => c.toDataURL()), 'the canvas must not keep moving off-screen').toBe(frozen);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(450);
  expect(await canvas.evaluate((c) => c.toDataURL()), 'returning to the canvas should resume the drawing').not.toBe(frozen);
});

test('reduced motion repaints the still drawing when another piece is focused', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./writing/');
  const rows = page.locator('.writing-index-row');
  const canvas = page.locator('.writing-figure canvas');
  await expect(rows.first()).toHaveClass(/is-drawn/);
  const first = await canvas.evaluate((c) => c.toDataURL());
  await page.keyboard.press('Tab');
  let focused = 0;
  for (let i = 0; i < 20 && focused <= 0; i += 1) {
    focused = await page.evaluate(() => [...document.querySelectorAll('.writing-index-row')].indexOf(document.activeElement));
    if (focused <= 0) await page.keyboard.press('Tab');
  }
  expect(focused).toBeGreaterThan(0);
  await expect(rows.nth(focused)).toHaveClass(/is-drawn/);
  await expect.poll(() => canvas.evaluate((c) => c.toDataURL()), { timeout: 3000 }).not.toBe(first);
});

test('the drawing starts coloured when the figure stylesheet applies after the script', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route('**/writing/writing-figure.css*', async (route) => {
    const response = await route.fetch();
    const body = await response.text();
    await route.fulfill({
      response,
      body: route.request().url().includes('colors=1') ? body : body.replace(/:root\s*\{[\s\S]*?\}/g, ''),
    });
  });
  await page.goto('./writing/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveAttribute('data-state', 'written');
  const canvas = page.locator('.writing-figure canvas');
  const read = () => canvas.evaluate((c) => {
    const data = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let coloured = 0;
    let black = 0;
    for (let i = 0; i < data.length; i += 4) {
      if (!data[i + 3]) continue;
      if (data[i] > 30 || data[i + 1] > 30 || data[i + 2] > 30) coloured += 1;
      else black += 1;
    }
    return { coloured, black };
  });
  const before = await read();
  expect(before.coloured, 'no coloured dots before the tokens arrive').toBe(0);
  expect(before.black, 'must not paint black dots while tokens are missing').toBe(0);
  await page.evaluate(() => {
    const link = [...document.querySelectorAll('link[rel="stylesheet"]')].find((node) => /\/writing\/writing-figure\.css/.test(node.getAttribute('href') || ''));
    link.setAttribute('href', `${link.getAttribute('href')}&colors=1`);
  });
  await expect.poll(async () => (await read()).coloured, { timeout: 4000 }).toBeGreaterThan(100);
});

test('hovering another piece does not cancel a focused row when the pointer leaves', async ({ page, isMobile }) => {
  test.skip(isMobile, 'mouse hover is a desktop interaction');
  await page.goto('./writing/');
  const rows = page.locator('.writing-index-row');
  await expect(rows.first()).toHaveClass(/is-drawn/, { timeout: 10000 });
  await page.keyboard.press('Tab');
  let focused = -1;
  for (let i = 0; i < 20 && focused < 0; i += 1) {
    focused = await page.evaluate(() => [...document.querySelectorAll('.writing-index-row')].indexOf(document.activeElement));
    if (focused < 0) await page.keyboard.press('Tab');
  }
  expect(focused).toBeGreaterThanOrEqual(0);
  await expect(rows.nth(focused)).toHaveClass(/is-drawn/);
  const hovered = (focused + 2) % await rows.count();
  await rows.nth(hovered).hover();
  await expect(rows.nth(hovered)).toHaveClass(/is-drawn/);
  await page.mouse.move(0, 0);
  await expect(rows.nth(focused)).toHaveClass(/is-drawn/);
  await page.waitForTimeout(5200);
  await expect(rows.nth(focused)).toHaveClass(/is-drawn/);
  await expect(rows.nth(hovered)).not.toHaveClass(/is-drawn/);
});

test('the intelligence paradox essay renders its cover, seventeen inline figures, table and captions', async ({ page }) => {
  const errors = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('./writing/the-intelligence-paradox/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The intelligence paradox: why AI can solve complex problems but fail at simple tasks');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/writing\/the-intelligence-paradox\/$/);
  await expect(page.locator('.figure')).toHaveCount(18);
  await expect(page.locator('.prose .table-wrap')).toHaveCount(1);
  await expect(page.locator('.toc a')).toHaveCount(8);
  await expect(page.locator('.figure img[src*="01-cover.png"]')).toHaveCount(1);
  await expect(page.locator('.figure img[src*="10-desk.png"]')).toHaveCount(1);
  await expect(page.locator('.prose')).toContainText('AI reads tokens, not letters');
  await expect(page.locator('.prose')).toContainText('Four questions are more useful before you hand over a task.');

  const article = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
  const post = article['@graph'].find((node) => node['@type'] === 'BlogPosting');
  expect(post).toMatchObject({
    headline: 'The intelligence paradox: why AI can solve complex problems but fail at simple tasks',
    datePublished: '2026-12-24T00:00:00+00:00',
  });
  expect(article['@graph'].some((node) => node['@type'] === 'FAQPage')).toBe(false);

  await page.evaluate(() => document.fonts.ready);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
  expect(errors).toEqual([]);
});

test('the expert-systems essay renders its figures, tables, code block and schema', async ({ page }) => {
  const errors = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`./${AGENT_ESSAY.slice(1)}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('From Expert Systems to Agentic AI: How Intelligent Systems Evolved');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`${AGENT_ESSAY}$`));
  await expect(page.locator('.lede')).toContainText('Expert systems were never replaced by a single successor.');
  await expect(page.locator('.figure')).toHaveCount(28);
  await expect(page.locator('.figure img[src*="00-cover.png"]')).toHaveCount(1);
  await expect(page.locator('.figure img[src*="25-four-lines-timeline.png"]')).toHaveCount(1);
  await expect(page.locator('.figure img[src*="26-one-request-end-to-end.png"]')).toHaveCount(1);
  await expect(page.locator('.figure img[src*="27-agent-reliability.png"]')).toHaveCount(1);
  await expect(page.locator('.prose .table-wrap')).toHaveCount(4);
  await expect(page.locator('.prose pre code')).toContainText('THEN flag_account_for_review');
  await expect(page.locator('.prose ol')).toHaveCount(6);
  await expect(page.locator('.prose ol').nth(0).locator('li')).toHaveCount(3);
  await expect(page.locator('.prose ol').nth(1).locator('li')).toHaveCount(11);
  await expect(page.locator('.toc a')).toHaveCount(11);

  const article = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
  const post = article['@graph'].find((node) => node['@type'] === 'BlogPosting');
  expect(post).toMatchObject({
    headline: 'From Expert Systems to Agentic AI: How Intelligent Systems Evolved',
    timeRequired: 'PT30M',
  });
  expect(article['@graph'].some((node) => node['@type'] === 'FAQPage')).toBe(false);

  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
  expect(errors).toEqual([]);
});

test('the footfall essay renders its figures, tables, maths and code', async ({ page }) => {
  const errors = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`./${FOOTFALL_ESSAY.slice(1)}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Counting People, Not Just Fitting Models');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`${FOOTFALL_ESSAY}$`));
  await expect(page.locator('.figure')).toHaveCount(17);
  await expect(page.locator('.prose .table-wrap')).toHaveCount(3);
  await expect(page.locator('.prose .math-block')).toHaveCount(6);
  await expect(page.locator('.prose .math-block math')).toHaveCount(6);
  await expect(page.locator('.prose .code-block')).toHaveCount(1);
  await expect(page.locator('.prose pre code')).toContainText('SYNTHETIC DATA ONLY');
  await expect(page.locator('.toc a')).toHaveCount(12);
  await expect(page.locator('.figure img[src*="cover.png"]')).toHaveCount(1);
  await expect(page.locator('.figure img[src*="figure-16-forecast-intervals.png"]')).toHaveCount(1);

  const article = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
  const post = article['@graph'].find((node) => node['@type'] === 'BlogPosting');
  expect(post).toMatchObject({
    headline: 'Counting People, Not Just Fitting Models',
    datePublished: '2026-12-22T00:00:00+00:00',
  });
  expect(post.timeRequired).toMatch(/^PT\d+M$/);
  expect(article['@graph'].some((node) => node['@type'] === 'FAQPage')).toBe(false);

  await page.evaluate(() => document.fonts.ready);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
  expect(errors).toEqual([]);
});

test('the A* essay renders its diagrams, tables, code and typeset mathematics', async ({ page }) => {
  const errors = [];
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`./${ASTAR_ESSAY.slice(1)}`);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('A* Search: The Mathematics Behind Intelligent Pathfinding');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`${ASTAR_ESSAY}$`));
  await expect(page.locator('.figure')).toHaveCount(13);
  await expect(page.locator('.prose .table-wrap')).toHaveCount(7);
  await expect(page.locator('.prose .math-block')).toHaveCount(6);
  await expect(page.locator('.prose pre code')).toContainText('def astar(neighbours, start, goal, h)');
  await expect(page.locator('.prose .math-block math')).toHaveCount(6);
  await expect(page.locator('.toc a')).toHaveCount(12);
  await expect(page.locator('.figure img[src*="05-astar-loop-flowchart.png"]')).toHaveAttribute('alt', /More neighbours|neighbour/);
  await expect(page.locator('.figure img[src*="05-astar-loop-flowchart.png"]')).toHaveCount(1);
  await expect(page.locator('a.back')).toHaveAttribute('href', '/writing/');

  const proseText = await page.locator('.prose').innerText();
  for (const raw of ['\\sum_', '\\begin{aligned}', '\\sqrt{', '\\le ', '\\,']) {
    expect(proseText).not.toContain(raw);
  }

  const article = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
  const post = article['@graph'].find((node) => node['@type'] === 'BlogPosting');
  expect(post).toMatchObject({
    headline: 'A* Search: The Mathematics Behind Intelligent Pathfinding',
    datePublished: '2026-12-21T00:00:00+00:00',
  });
  expect(post.timeRequired).toMatch(/^PT\d+M$/);
  expect(article['@graph'].some((node) => node['@type'] === 'FAQPage')).toBe(false);

  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
  expect(errors).toEqual([]);
});

test('the A* code card copies the printed script and runs the trap-map example', async ({ page }) => {
  await page.addInitScript(() => {
    window.__copiedCode = null;
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (text) => { window.__copiedCode = text; } },
    });
  });
  await page.goto(`./${ASTAR_ESSAY.slice(1)}`);
  const card = page.locator('.code-block[data-runner="astar-trap"]');
  await expect(card).toHaveCount(1);
  await expect(card.locator('pre')).toHaveAttribute('tabindex', '0');
  await expect(card.locator('.code-lang')).toHaveText('</>Python');
  await expect(card.locator('.code-copy')).toHaveAttribute('aria-label', 'Copy code');
  await expect(card.locator('.code-run')).toHaveText('Run');
  expect(await card.locator('pre').evaluate((pre) => pre.scrollWidth <= pre.clientWidth + 1), 'code should wrap instead of clipping').toBe(true);

  const copy = card.locator('.code-copy');
  await copy.click();
  await expect(copy).toHaveClass(/is-copied/);
  await expect(card.locator('.code-status')).toHaveText('Copied to clipboard');
  const copied = await page.evaluate(() => window.__copiedCode);
  expect(copied).toContain('def astar(neighbours, start, goal, h):');
  expect(copied).toContain('return None, math.inf, expanded');
  expect(copied).toBe(await card.locator('pre code').textContent());

  const run = card.locator('.code-run');
  const output = card.locator('.code-output');
  await expect(output).toBeHidden();
  await run.click();
  await expect(output).toBeVisible();
  await expect(output).toContainText('cost: 8.0 expanded: 13');
  await expect(output).toContainText('path: [(2, 0), (1, 0), (0, 0), (0, 1), (0, 2), (0, 3), (0, 4), (1, 4), (2, 4)]');
  await expect(run).toBeEnabled();
  await expect(run.locator('.code-run-label')).toHaveText('Run');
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
  for (const essay of [ESSAY, AGENT_ESSAY, ASTAR_ESSAY, FOOTFALL_ESSAY]) {
    for (const width of [320, 390, 768, 1024, 1366]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`./${essay.slice(1)}`);
      const geometry = await page.evaluate(() => {
        const table = document.querySelector('.table-wrap');
        return {
          page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          table: table ? table.scrollWidth - table.clientWidth : 0,
        };
      });
      expect(geometry.page, `${width}px ${essay} page overflow`).toBeLessThanOrEqual(1);
      if (width <= 560) expect(geometry.table, `${width}px ${essay} table scrolls inside its wrapper`).toBeGreaterThan(0);
    }
  }
});

const ASTAR = './writing/a-search-the-mathematics-behind-intelligent-pathfinding/';
const reach = (page, selector) => page.evaluate((query) => {
  const box = document.querySelector(query).getBoundingClientRect();
  window.scrollTo({ top: box.top + window.scrollY - 90, behavior: 'instant' });
}, selector);

test('an essay shows progress, marks the section and searches the A* map live', async ({ page }) => {
  test.setTimeout(60000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(ASTAR);
  await expect(page.locator('.toc [aria-current]')).toHaveCount(0);
  const contentsLink = page.locator('.toc a[href="#the-robot-the-star-and-a-correction"]');
  await contentsLink.click();
  await expect(page.locator('.toc [aria-current]')).toHaveText('The robot, the star and a correction');
  await reach(page, '.live-map');
  await expect(page.locator('.toc [aria-current]')).toHaveText('A* on a trap map, step by step');
  await expect(page.locator('.live-heading')).toHaveText(/Step \d+ of 13/, { timeout: 5000 });
  await page.getByRole('button', { name: 'Pause' }).click();
  const paused = await page.locator('.live-heading').textContent();
  await page.waitForTimeout(1500);
  await expect(page.locator('.live-heading')).toHaveText(paused);
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(page.locator('.live-heading')).not.toHaveText(paused);
  await expect(page.locator('.live-heading')).toHaveText('Found it', { timeout: 20000 });
  await expect(page.locator('.live-notes')).toContainText('8 steps, found after opening 13 squares');
  await expect(page.locator('.live-cell.is-path')).toHaveCount(9);
  await page.getByRole('button', { name: 'Play again' }).click();
  await expect(page.locator('.live-heading')).toHaveText('Watch it search');
  const read = await page.locator('.reading-progress').evaluate((bar) => Number(bar.style.transform.match(/[\d.]+/)[0]));
  expect(read).toBeGreaterThan(0.1);
  expect(read).toBeLessThan(0.9);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  const axe = await new AxeBuilder({ page }).analyze();
  expect(axe.violations).toEqual([]);
  expect(errors).toEqual([]);
});

test('a reader can pause the map before its picture finishes loading', async ({ page }) => {
  test.setTimeout(30000);
  let releaseImage;
  const imageGate = new Promise((resolve) => { releaseImage = resolve; });
  await page.route(/\/06-trap-map-steps[^/]*\.(?:png|webp|avif)/, async (route) => {
    await imageGate;
    await route.continue();
  });
  await page.goto(ASTAR, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.figure-replay')).toHaveText('Play again');
  await reach(page, '.live-map');
  await page.getByRole('button', { name: 'Play again' }).click();
  await expect(page.locator('.live-heading')).toHaveText(/Step \d+ of 13/, { timeout: 5000 });
  await page.getByRole('button', { name: 'Pause' }).click();
  const paused = await page.locator('.live-heading').textContent();
  const imageLoaded = page.waitForFunction(() => document.querySelector('img[src*="06-trap-map-steps"]')?.complete === true);
  releaseImage();
  await imageLoaded;
  await page.waitForTimeout(900);
  await expect(page.locator('.live-heading')).toHaveText(paused);
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();
});

test('turning on reduced motion mid-essay stops the figures and shows the original pictures', async ({ page }) => {
  test.setTimeout(60000);
  await page.goto(ASTAR);
  await reach(page, '.live-map');
  await expect(page.locator('.live-heading')).toHaveText(/Step \d+ of 13/, { timeout: 5000 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.live-map')).toHaveCount(0);
  await expect(page.locator('.figure-replay')).toHaveCount(0);
  await expect(page.locator('img[src*="06-trap-map-steps"]').first()).toBeVisible();

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('./writing/the-intelligence-paradox/');
  const covers = page.locator('.figure-cover');
  await expect(covers).toHaveCount(5);
  await reach(page, '.figure:has(.figure-cover)');
  await expect.poll(() => covers.first().evaluate((cover) => cover.getAnimations().length), { timeout: 5000 }).toBeGreaterThan(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(covers).toHaveCount(0);
  await expect(page.locator('.figure-replay')).toHaveCount(0);
  await expect(page.locator('.figure-stage img')).toBeVisible();
});

test('pictures uncover once and finish whole, and reduced motion leaves them alone', async ({ page }) => {
  const url = './writing/the-intelligence-paradox/';
  await page.goto(url);
  const covers = page.locator('.figure-cover');
  await expect(covers).toHaveCount(5);
  await reach(page, '.figure:has(.figure-cover)');
  await expect.poll(() => covers.evaluateAll((all) => all.every((cover) => cover.getBoundingClientRect().height < 0.5)), { timeout: 10000 }).toBe(true);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(url);
  await expect(covers).toHaveCount(0);
  await expect(page.locator('.figure-replay')).toHaveCount(0);
});
