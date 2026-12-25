import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), 'utf8');
const page = await read('public/work/volyx-lens/index.html');

test('the Volyx Lens page is complete, versioned and safe under the CSP', async () => {
  const css = await read('public/work/project.css');
  const hash = createHash('sha256').update(css).digest('hex').slice(0, 10);
  assert.ok(page.includes(`/work/project.css?v=${hash}`), 'project.css version must be its content hash');
  assert.match(page, /<link rel="canonical" href="https:\/\/joshua-nwachinemere\.pages\.dev\/work\/volyx-lens\/" \/>/);
  assert.equal((page.match(/<h1/g) ?? []).length, 1);
  assert.doesNotMatch(page, /<script|\sstyle="|\son\w+="/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  for (const tag of ['g', 'svg', 'section', 'div', 'li', 'label']) {
    const opened = (page.match(new RegExp(`<${tag}[ >]`, 'g')) ?? []).length;
    assert.equal(opened, (page.match(new RegExp(`</${tag}>`, 'g')) ?? []).length, `every <${tag}> is closed`);
  }
});

test('every result on the Volyx Lens page links to where it comes from', () => {
  const results = page.slice(page.indexOf('<ul class="results">'), page.indexOf('<div class="shots">'));
  const items = results.match(/<li[\s\S]*?<\/li>/g) ?? [];
  assert.equal(items.length, 4);
  for (const item of items) assert.match(item, /href="https:\/\/github\.com\/dk3yyyy\/volyx-lens/);
});

test('the homepage and sitemap lead to the Volyx Lens page', async () => {
  assert.match(await read('index.html'), /<a class="project-card-link" href="%BASE_URL%work\/volyx-lens\/">/);
  assert.match(await read('public/sitemap.xml'), /\/work\/volyx-lens\/<\/loc>/);
});

const FOOTBALL = 'public/work/football-forecasting-lab';
const football = await read(`${FOOTBALL}/index.html`);
const forecasts = (await read(`${FOOTBALL}/forecasts.csv`)).trim().split('\n').slice(1).map((line) => {
  const [date, , home, away, homeWin, draw, awayWin, result] = line.split(',');
  const chances = { home: Number(homeWin), draw: Number(draw), away: Number(awayWin) };
  const pick = Object.keys(chances).reduce((best, key) => (chances[key] > chances[best] ? key : best));
  return { date, home, away, chances, pick, result };
});

test('the football page is versioned, linked and safe under the CSP', async () => {
  for (const file of ['page.css', 'game.js']) {
    const hash = createHash('sha256').update(await read(`${FOOTBALL}/${file}`)).digest('hex').slice(0, 10);
    assert.ok(football.includes(`/${file}?v=${hash}`), `${file} version must be its content hash`);
  }
  const shared = createHash('sha256').update(await read('public/work/project.css')).digest('hex').slice(0, 10);
  assert.ok(football.includes(`/work/project.css?v=${shared}`));
  assert.doesNotMatch(football, /\sstyle="|\son\w+="|<script(?![^>]*\bsrc=)/);
  const home = await read('index.html');
  assert.match(home, /<a class="project-card-link" href="%BASE_URL%work\/football-forecasting-lab\/">/);
  const card = home.match(/<article[^>]*id="project-football"[\s\S]*?<\/article>/)?.[0] ?? '';
  assert.match(card, /href="https:\/\/github\.com\/dk3yyyy\/football_predictor"[^>]*aria-label="View Football Forecasting Lab repository">Source<\/a>/);
  assert.match(await read('public/sitemap.xml'), /\/work\/football-forecasting-lab\/<\/loc>/);
});

test('the football numbers on the page follow from the downloadable forecasts', () => {
  assert.equal(forecasts.length, 1520);
  const right = forecasts.filter((row) => row.pick === row.result).length;
  assert.equal((right / 15.2).toFixed(1), '53.0');
  assert.equal((forecasts.filter((row) => row.result === 'home').length / 15.2).toFixed(1), '44.5');
  const groups = [[0, 0.45, 'Slight favourite'], [0.45, 0.55, 'Likely'], [0.55, 0.65, 'Strong'], [0.65, 1.01, 'Very strong']];
  for (const [low, high, name] of groups) {
    const rows = forecasts.filter((row) => row.chances[row.pick] >= low && row.chances[row.pick] < high);
    const said = Math.round((rows.reduce((sum, row) => sum + row.chances[row.pick], 0) / rows.length) * 100);
    const was = Math.round((rows.filter((row) => row.pick === row.result).length / rows.length) * 100);
    const line = football.match(new RegExp(`<th scope="row">${name}</th><td>(\\d+)%.*?<td class="good">(\\d+)%`));
    assert.deepEqual([Number(line[1]), Number(line[2])], [said, was], name);
    assert.ok(Math.abs(said - was) <= 2, `${name}: the page says every group is within two points`);
  }
});

test('every match in the game is a real test match with the model\u2019s own forecast', async () => {
  const matches = JSON.parse(await read(`${FOOTBALL}/matches.json`));
  assert.equal(matches.length, 120);
  for (const match of matches) {
    const row = forecasts.find((item) => item.date === match.date && item.home === match.home && item.away === match.away);
    assert.ok(row, `${match.home} v ${match.away} is not in the forecasts`);
    const [home, away] = match.score;
    assert.equal(home > away ? 'home' : home < away ? 'away' : 'draw', row.result);
    assert.equal(match.modelPick, row.pick);
    assert.equal(match.model.reduce((a, b) => a + b), 100);
    ['home', 'draw', 'away'].forEach((key, i) => assert.ok(Math.abs(match.model[i] - row.chances[key] * 100) < 1));
  }
});
