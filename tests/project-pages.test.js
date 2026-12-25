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
