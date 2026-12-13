import { chromium } from 'playwright';
import { createHash } from 'node:crypto';
import { readFile, writeFile, unlink, rename, readdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';

const svg = await readFile(resolve('public/favicon.svg'), 'utf8');

// The source SVG has no width/height, so a bare file:// page renders it at its
// intrinsic 64px and leaves the rest of the canvas transparent. Scale it to the
// viewport for every size instead.
const html = `<!doctype html><meta charset="utf-8">
<style>html,body{margin:0;height:100%;width:100%;background:transparent}svg{display:block;width:100%;height:100%}</style>
${svg}`;

const tmp = resolve('.icon-render.html');
await writeFile(tmp, html);

// Manifest icons are served immutable, so the name carries a content hash. The
// move to the moss palette shipped under stable names, and browsers and the CDN
// kept serving the yellow icon for a year.
const manifestPath = resolve('public/site.webmanifest');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));

const targets = [
  [512, 'icon-512'],
  [192, 'icon-192'],
  [180, 'apple-touch-icon'],
];

const browser = await chromium.launch({ headless: true });
for (const [size, stem] of targets) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await page.goto('file://' + tmp, { waitUntil: 'load' });

  if (stem === 'apple-touch-icon') {
    // iOS paints transparent corners black, so this one is composited onto the
    // tile colour. It is referenced by a versioned link and cached for an hour,
    // not immutable, so the name stays stable.
    await page.evaluate(() => {
      document.body.style.background = '#C7D5B2';
    });
    await page.screenshot({ path: resolve(`public/${stem}.png`) });
  } else {
    const rendered = resolve(`public/icons/${stem}.png`);
    await page.screenshot({ path: rendered, omitBackground: true });
    const digest = createHash('sha256').update(await readFile(rendered)).digest('hex').slice(0, 8);
    const name = `${stem}-${digest}.png`;
    await rename(rendered, resolve(`public/icons/${name}`));
    for (const entry of await readdir(resolve('public/icons'))) {
      if (entry.startsWith(`${stem}-`) && entry.endsWith('.png') && entry !== name) {
        await rm(resolve(`public/icons/${entry}`));
      }
    }
    for (const icon of manifest.icons) {
      if (icon.src.split('/').pop().startsWith(`${stem}-`)) icon.src = `/icons/${name}`;
    }
    console.log(stem, '->', name);
  }
  await page.close();
}
await browser.close();
await unlink(tmp);

await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log('rendered', targets.map(([, t]) => t).join(', '));
