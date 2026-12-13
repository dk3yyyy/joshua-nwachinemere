import { chromium } from 'playwright';
import { readFile, writeFile, unlink } from 'node:fs/promises';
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

const targets = [
  [512, 'public/icons/icon-512.png'],
  [192, 'public/icons/icon-192.png'],
  [180, 'public/apple-touch-icon.png'],
];

const browser = await chromium.launch({ headless: true });
for (const [size, target] of targets) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await page.goto('file://' + tmp, { waitUntil: 'load' });
  await page.screenshot({ path: target, omitBackground: true });
  await page.close();
}
await browser.close();
await unlink(tmp);
console.log('rendered', targets.map(([, t]) => t).join(', '));
