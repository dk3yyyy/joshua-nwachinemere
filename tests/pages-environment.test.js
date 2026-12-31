import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import test from 'node:test';

const execFileAsync = promisify(execFile);
const script = new URL('../scripts/apply-pages-environment.mjs', import.meta.url);
const sourceHeaders = await readFile(new URL('../public/_headers', import.meta.url), 'utf8');

async function runForBranch(branch, headersSource = sourceHeaders) {
  const directory = await mkdtemp(join(tmpdir(), 'portfolio-pages-env-'));
  await writeFile(join(directory, '_headers'), headersSource);
  try {
    await execFileAsync(process.execPath, [script.pathname], {
      env: {
        ...process.env,
        CF_PAGES_BRANCH: branch,
        CF_PAGES_PRODUCTION_BRANCH: 'main',
        PAGES_OUTPUT_DIR: directory,
      },
    });
    return await readFile(join(directory, '_headers'), 'utf8');
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

test('Pages preview builds remain noindex while production keeps pages indexable', async () => {
  const [previewHeaders, productionHeaders] = await Promise.all([
    runForBranch('feature/assistant-update'),
    runForBranch('main'),
  ]);
  const blockFor = (headers, path) => headers.split(/\n\n+/).map((block) => block.trim()).find((block) => block.split('\n')[0].trim() === path) ?? '';
  assert.match(blockFor(previewHeaders, '/*'), /X-Robots-Tag: noindex, nofollow/);
  assert.doesNotMatch(blockFor(productionHeaders, '/*'), /X-Robots-Tag/i);
  for (const path of ['/feed.xml', '/work/football-forecasting-lab/forecasts.csv']) {
    assert.match(blockFor(previewHeaders, path), /X-Robots-Tag: noindex/, `preview keeps ${path} excluded`);
    assert.match(blockFor(productionHeaders, path), /X-Robots-Tag: noindex/, `production keeps ${path} excluded`);
  }
});

test('Pages preview noindex survives CRLF header files', async () => {
  const crlfHeaders = sourceHeaders.replace(/\r?\n/g, '\r\n');
  const [previewHeaders, productionHeaders] = await Promise.all([
    runForBranch('feature/crlf', crlfHeaders),
    runForBranch('main', crlfHeaders),
  ]);
  assert.match(previewHeaders, /^\/\*\n  X-Robots-Tag: noindex, nofollow\r?\n/);
  assert.match(previewHeaders, /\/feed\.xml\r\n(?:.*\r\n)*?  X-Robots-Tag: noindex\r?\n/);
  assert.doesNotMatch(productionHeaders.split(/\r?\n\r?\n/)[0], /X-Robots-Tag/);
  assert.match(productionHeaders, /\/feed\.xml\r\n(?:.*\r\n)*?  X-Robots-Tag: noindex\r?\n/);
  assert.match(productionHeaders, /\/work\/football-forecasting-lab\/forecasts\.csv\r\n(?:.*\r\n)*?  X-Robots-Tag: noindex\r?\n/);
});
