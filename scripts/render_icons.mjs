import { chromium } from 'playwright';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 512, height: 512 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(resolve('public/favicon.svg')).href, { waitUntil: 'networkidle' });
await page.screenshot({ path: 'public/icons/icon-512.png', omitBackground: true });

for (const [size, target] of [[192, 'public/icons/icon-192.png'], [180, 'public/apple-touch-icon.png']]) {
  await page.setViewportSize({ width: size, height: size });
  await page.screenshot({ path: target, omitBackground: true });
}

await browser.close();
console.log('rendered icon-512, icon-192 and apple-touch-icon');
