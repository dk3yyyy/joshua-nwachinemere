import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { access, readFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = (path, encoding = 'utf8') => readFile(new URL(path, root), encoding);
const exists = async (path) => access(new URL(path, root)).then(() => true, () => false);

const html = await read('index.html');
const privacy = await read('public/privacy.html');
const robots = await read('public/robots.txt');
const sitemap = await read('public/sitemap.xml');
const css = await read('src/styles.css');

test('ships the purpose-built social card and complete icon metadata', async () => {
  for (const path of [
    'public/og-card-v16.png',
    'public/favicon.ico',
    'public/apple-touch-icon.png',
    'public/site.webmanifest',
  ]) assert.equal(await exists(path), true, `Missing ${path}`);

  const manifest = JSON.parse(await read('public/site.webmanifest'));
  for (const icon of manifest.icons) {
    assert.match(icon.src, /^\/icons\/icon-\d+-[0-9a-f]{8}\.png$/, `${icon.src} needs a content hash: these are served immutable`);
    assert.equal(await exists(`public${icon.src}`), true, `Missing public${icon.src}`);
  }

  const card = await read('public/og-card-v16.png', null);
  assert.equal(card.subarray(1, 4).toString(), 'PNG');
  assert.equal(card.readUInt32BE(16), 1200);
  assert.equal(card.readUInt32BE(20), 630);
  assert.ok(card.length > 100_000, 'the homepage card should embed the portrait, not just text');
  assert.match(html, /og-card-v16\.png/);
  assert.doesNotMatch(html, /og-card-v(?:[1-9]|1[0-5])\.png/);
  const socialCardSource = await read('design/social-card-v16.html');
  assert.match(socialCardSource, /font-family:\s*'Google Sans'/);
  assert.match(socialCardSource, /joshua-nwachinemere-portrait-800\.webp/);
  assert.match(socialCardSource, /Portrait of Joshua Nwachinemere, AI Engineer/);
  assert.match(socialCardSource, /preload|object-fit:\s*cover/);
  assert.doesNotMatch(socialCardSource, /Cal Sans|Archivo/);
  assert.doesNotMatch(html, /\sstyle="/);
  assert.match(html, /rel="apple-touch-icon"[^>]+apple-touch-icon\.png/);
  assert.match(html, /rel="manifest"[^>]+site\.webmanifest/);
});

test('uses responsive project imagery and self-hosted licensed fonts', async () => {
  assert.ok((html.match(/<picture>/g) ?? []).length >= 2);
  assert.ok((html.match(/type="image\/webp"/g) ?? []).length >= 2);
  assert.ok((html.match(/srcset=/g) ?? []).length >= 2);
  assert.ok(html.includes('videos/local-review-intelligence-demo.mp4'));
  assert.doesNotMatch(css, /fonts\.googleapis\.com|fonts\.gstatic\.com/);
  assert.match(css, /font-family: 'Google Sans'/);
  assert.doesNotMatch(css, /Cal Sans|Archivo/);
  for (const file of [
    'public/fonts/google-sans-var.woff2',
    'public/fonts/google-sans-ext-var.woff2',
    'public/fonts/licenses/OFL-Google-Sans.txt',
    'public/fonts/azeret-mono-400.woff2',
    'public/fonts/licenses/OFL-Azeret-Mono.txt',
  ]) assert.equal(await exists(file), true, `Missing ${file}`);
});

test('the 404 page shows the lost robot without scripts or inline styles', async () => {
  const [page, css] = await Promise.all([read('public/404.html'), read('public/404.css')]);
  assert.match(page, /<span class="sr-only">Error 404<\/span>\s*<svg viewBox="0 0 360 330" aria-hidden="true" focusable="false">/);
  assert.equal((page.match(/class="lit lit-\d"/g) ?? []).length, 3);
  assert.doesNotMatch(page, /<script|\sstyle="/);
  assert.match(css, /prefers-reduced-motion: reduce/);
});

test('adds a static 404 and hardened same-origin headers without blocking production indexing', async () => {
  const [headers, notFound, sitemap] = await Promise.all([read('public/_headers'), read('public/404.html'), read('public/sitemap.xml')]);
  for (const directive of [
    'Content-Security-Policy:',
    "connect-src 'self'",
    "frame-ancestors 'none'",
    'Permissions-Policy:',
    'Strict-Transport-Security:',
    'Cross-Origin-Opener-Policy:',
    'Cache-Control: public, max-age=31536000, immutable',
  ]) assert.ok(headers.includes(directive), `Missing header directive: ${directive}`);
  const blockFor = (path) => headers.split(/\n\n+/).map((block) => block.trim()).find((block) => block.split('\n')[0].trim() === path) ?? '';
  assert.doesNotMatch(blockFor('/*'), /X-Robots-Tag/i, 'global headers must not noindex the site');
  for (const path of ['/', '/about/', '/writing/*', '/work/*', '/evaluation/', '/privacy']) {
    assert.doesNotMatch(blockFor(path), /X-Robots-Tag/i, `${path} must stay indexable`);
  }
  assert.match(blockFor('/feed.xml'), /X-Robots-Tag: noindex/);
  assert.match(blockFor('/feed.xml'), /Content-Type: application\/rss\+xml/);
  assert.match(blockFor('/work/football-forecasting-lab/forecasts.csv'), /X-Robots-Tag: noindex/);
  assert.match(blockFor('/work/football-forecasting-lab/forecasts.csv'), /Content-Type: text\/csv/);
  assert.doesNotMatch(sitemap, /feed\.xml|forecasts\.csv/);
  assert.doesNotMatch(headers, /unsafe-inline/);
  const jsonLd = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? '';
  const hash = createHash('sha256').update(jsonLd).digest('base64');
  assert.ok(headers.includes(`sha256-${hash}`), 'CSP hash must match the JSON-LD block');
  assert.match(notFound, /<title>Page not found · Joshua Nwachinemere<\/title>/);
});

test('preserves the current thirteen-contribution chatbot surface', () => {
  assert.match(html, /data-assistant/);
  assert.match(html, /<h2 id="assistant-title" tabindex="-1">Ask Joshua<\/h2>/);
  assert.match(html, /Answers are assembled from reviewed portfolio evidence/);
  assert.equal((html.match(/class="contribution-row"/g) ?? []).length, 13);
  assert.match(html, /<b>13<\/b> upstream PRs/);
});


test('every page uses the same floating glass pill header', async () => {
  for (const path of ['public/writing/article.css', 'public/evaluation/evaluation.css', 'public/privacy.css', 'public/about/about.css']) {
    const sheet = await read(path);
    const block = sheet.match(/\.site-head \.head-inner\s*\{[^}]*\}/)?.[0] ?? '';
    assert.match(block, /border-radius:\s*999px/, `${path} header should be a curved pill`);
    assert.match(block, /backdrop-filter:\s*blur\(/, `${path} header should have a frosted glass backdrop`);
    assert.match(block, /background:\s*var\(--glass-bg\)/, `${path} header should share the glass surface`);
    assert.match(block, /box-shadow:\s*var\(--glass-frame\)/, `${path} header should share the glass frame`);
  }
  assert.match(privacy, /<a href="\/writing\/">Writing<\/a>/, 'privacy page nav Writing should open the writing index');
});

test('publishes a privacy page with per-page metadata, robots and sitemap coverage', () => {
  assert.match(privacy, /<title>Privacy · Joshua Nwachinemere<\/title>/);
  assert.match(privacy, /<meta name="description" content="How this portfolio handles data:/);
  assert.match(privacy, /<link rel="canonical" href="https:\/\/joshua-nwachinemere\.pages\.dev\/privacy"/);
  assert.match(privacy, /<meta name="robots" content="index, follow, max-image-preview:large"/);
  assert.doesNotMatch(privacy, /No first-party cookies, no analytics, no trackers|No third-party trackers, no advertising cookies/);
  assert.doesNotMatch(privacy, /<script[^>]+(?:googletagmanager|plausible|umami|analytics)/i);
  assert.match(robots, /Sitemap: https:\/\/joshua-nwachinemere\.pages\.dev\/sitemap\.xml/);
  assert.match(robots, /User-agent: \*\nContent-Signal: ai-train=no, search=yes, ai-input=yes\nAllow: \//);
  assert.match(robots, /Disallow: \/api\//);
  assert.match(sitemap, /<loc>https:\/\/joshua-nwachinemere\.pages\.dev\/privacy<\/loc>/);
  assert.doesNotMatch(sitemap, /2026-11-09/);
  assert.match(sitemap, /<lastmod>2026-12-22<\/lastmod>/);
  assert.match(html, /<a class="footer-page-link" href="\/privacy">Privacy<\/a>/);
  const footerPages = html.match(/<nav class="footer-pages"[\s\S]*?<\/nav>/)?.[0] ?? '';
  assert.ok(footerPages);
  assert.doesNotMatch(footerPages, /<svg|link-arrow/);
});
