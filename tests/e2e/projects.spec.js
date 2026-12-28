import { readFile } from 'node:fs/promises';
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

test('the football game plays five fixed matches and adds up the score', async ({ page }) => {
  test.setTimeout(120000);
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const matches = JSON.parse(await readFile(new URL('../../public/work/football-forecasting-lab/matches.json', import.meta.url), 'utf8'));
  const fixedMatches = matches.slice(0, 5);
  await page.route('**/matches.json', (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify(fixedMatches),
  }));
  await page.goto('./');
  const source = page.getByRole('link', { name: 'View Football Forecasting Lab repository' });
  await expect(source).toHaveAttribute('href', 'https://github.com/dk3yyyy/football_predictor');
  await expect(source).toContainText('Source');
  await page.locator('#project-football .project-card-link').click();
  await expect(page).toHaveURL(/\/work\/football-forecasting-lab\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Football forecasts you can trust.');
  const scenarios = [
    { result: 'home', guess: 0, totals: ['3/5', '2/5', '3/5'], verdict: 'You beat my model!' },
    { result: 'draw', guess: 1, totals: ['2/5', '2/5', '3/5'], verdict: 'You matched my model.' },
    { result: 'away', guess: 2, totals: ['0/5', '2/5', '3/5'], verdict: 'My model wins this one.' },
  ];
  for (const [index, scenario] of scenarios.entries()) {
    for (let round = 1; round <= 5; round += 1) {
      await expect(page.locator('[data-round]')).toContainText(`Match ${round} of 5`);
      await expect(page.locator('[data-score]')).toHaveText('?');
      const home = await page.locator('[data-home]').textContent();
      const away = await page.locator('[data-away]').textContent();
      const match = fixedMatches.find((item) => item.home === home && item.away === away);
      expect(match, `${home} v ${away}`).toBeTruthy();
      await page.locator('.guess').nth(scenario.guess).click();
      await expect(page.locator('[data-score]')).toHaveText(`${match.score[0]} – ${match.score[1]}`);
      await expect(page.locator('.chances .is-result')).toHaveCount(1);
      const result = match.score[0] > match.score[1] ? 'home' : match.score[0] < match.score[1] ? 'away' : 'draw';
      const expectedMarks = [scenario.result === result, match.modelPick === result, match.bookmaker === result];
      const marks = await page.locator('.pick').evaluateAll((picks) => picks.map((pick) => pick.classList.contains('is-right')));
      expect(marks, `${home} v ${away}`).toEqual(expectedMarks);
      if (index === 0 && round === 1) {
        for (const colorScheme of ['light', 'dark']) {
          await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
          const axe = await new AxeBuilder({ page }).analyze();
          expect(axe.violations, colorScheme).toEqual([]);
        }
      }
      await page.locator('.game .button').click();
    }
    await expect(page.locator('.finals strong')).toHaveText(scenario.totals);
    await expect(page.locator('.game-ask')).toHaveText(scenario.verdict);
    await page.locator('.game').getByRole('button', { name: 'Play again' }).click();
  }
  await expect(page.locator('[data-round]')).toContainText('Match 1 of 5');
  const seasons = {
    s3: ['Learns', 'Learns', 'Tunes', 'Tested', 'Hidden', 'Hidden', 'Hidden'],
    s4: ['Learns', 'Learns', 'Learns', 'Tunes', 'Tested', 'Hidden', 'Hidden'],
    s5: ['Learns', 'Learns', 'Learns', 'Learns', 'Tunes', 'Tested', 'Hidden'],
    s6: ['Learns', 'Learns', 'Learns', 'Learns', 'Learns', 'Tunes', 'Tested'],
  };
  for (const [season, expected] of Object.entries(seasons)) {
    await page.locator(`#${season}`).check();
    const tested = await page.locator('.strip li').evaluateAll((all) => all.map((li) => getComputedStyle(li, '::after').content.replaceAll('"', '')));
    expect(tested, season).toEqual(expected);
  }
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('link', { name: 'Download all 1,520 forecasts' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('forecasts.csv');
  expect((await readFile(await download.path(), 'utf8')).trim().split('\n')).toHaveLength(1521);
  for (const width of [320, 390, 760, 761, 960, 1366]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${width}px`).toBe(true);
  }
  expect(errors).toEqual([]);
});

test('without JavaScript the football game shows one finished example', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('./work/football-forecasting-lab/');
  await expect(page.locator('[data-round]')).toHaveText('Example · August 2022');
  await expect(page.locator('[data-score]')).toHaveText('4 – 1');
  await expect(page.locator('.chances .is-result')).toHaveCount(1);
  await expect(page.locator('.game button')).toHaveCount(0);
  await context.close();
});

test('a wrong football guess uses the right article before a vowel-initial team', async ({ page }) => {
  const matches = JSON.parse(await readFile(new URL('../../public/work/football-forecasting-lab/matches.json', import.meta.url), 'utf8'));
  const homeWinners = matches.filter((match) => match.score[0] > match.score[1]);
  const fixture = ['Arsenal', 'Aston Villa'].map((team) => homeWinners.find((match) => match.home === team));
  expect(fixture.every(Boolean)).toBe(true);
  await page.route('**/matches.json', (route) => route.fulfill({
    contentType: 'application/json',
    body: JSON.stringify(fixture),
  }));
  await page.goto('./work/football-forecasting-lab/');
  const seen = [];
  for (let round = 0; round < fixture.length; round += 1) {
    const home = await page.locator('[data-home]').textContent();
    expect(seen).not.toContain(home);
    expect(home).toMatch(/^(Arsenal|Aston Villa)$/);
    seen.push(home);
    await page.locator('.guesses .guess').nth(1).click(); // guess a draw: wrong, the home side won
    await expect(page.locator('.game-ask')).toHaveText(`It was an ${home} win. Before kick-off, my model said:`);
    if (round < fixture.length - 1) await page.locator('.picks button').click();
  }
  expect(seen.sort()).toEqual(['Arsenal', 'Aston Villa']);
});
