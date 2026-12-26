import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = (path, encoding = 'utf8') => readFile(new URL(path, root), encoding);
const ORIGIN = 'https://joshua-nwachinemere.pages.dev';
const MEDIA = '/about/media/';

const page = await read('public/about/index.html');
const css = await read('public/about/about.css');
const home = await read('index.html');
const homeCss = await read('src/styles.css');
const sitemap = await read('public/sitemap.xml');
const headers = await read('public/_headers');
const privacy = await read('public/privacy.html');

function jpegSize(buffer) {
  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) { offset += 1; continue; }
    const marker = buffer[offset + 1];
    const length = buffer.readUInt16BE(offset + 2);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { width: buffer.readUInt16BE(offset + 7), height: buffer.readUInt16BE(offset + 5) };
    }
    offset += 2 + length;
  }
  throw new Error('JPEG size marker not found');
}

function pngSize(buffer) {
  assert.equal(buffer.subarray(1, 4).toString(), 'PNG');
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

const parseSrcset = (value) => value.split(',').map((part) => part.trim()).sort();
const attr = (html, selector) => {
  const tag = html.match(selector)?.[0] ?? '';
  return tag;
};
const hash10 = (buffer) => createHash('sha256').update(buffer).digest('hex').slice(0, 10);

function luminance(hex) {
  const rgb = [1, 3, 5].map((index) => Number.parseInt(hex.slice(index, index + 2), 16) / 255)
    .map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
}
function contrastRatio(a, b) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high + 0.05) / (low + 0.05);
}

test('the About page is self-canonical and presents the portrait + four photos', async () => {
  assert.match(page, /<title>About Joshua Nwachinemere · AI Engineer<\/title>/);
  assert.match(page, new RegExp(`<link rel="canonical" href="${ORIGIN}/about/" />`));
  assert.match(page, /<meta name="description" content="About Joshua Nwachinemere,[^"]+"/);
  const description = page.match(/<meta name="description" content="([^"]+)"/)[1];
  assert.ok(description.length <= 160);
  assert.match(description, /studying for an MSc in Artificial Intelligence/);
  assert.match(page, /<meta property="og:url" content="https:\/\/joshua-nwachinemere\.pages\.dev\/about\/" \/>/);
  assert.match(page, /<meta property="og:type" content="profile" \/>/);
  assert.match(page, /<meta property="og:image" content="https:\/\/joshua-nwachinemere\.pages\.dev\/about\/og-card\.png" \/>/);
  assert.match(page, /<meta property="og:image:width" content="1200" \/>/);
  assert.match(page, /<meta property="og:image:height" content="630" \/>/);
  assert.match(page, /<meta property="og:image:alt" content="About Joshua Nwachinemere, AI Engineer, portrait in an olive green jumper and cap" \/>/);
  assert.match(page, /<meta name="twitter:image:alt" content="About Joshua Nwachinemere, AI Engineer, portrait in an olive green jumper and cap" \/>/);
  assert.match(page, /<meta name="twitter:image" content="https:\/\/joshua-nwachinemere\.pages\.dev\/about\/og-card\.png" \/>/);
  assert.match(page, /<h1 id="about-title">\s*<span class="hero-line"><span class="hero-line-inner">Joshua<\/span><\/span>\s*<span class="hero-line hero-line--last"><span class="hero-line-inner"><mark>Nwachinemere\.<\/mark><\/span><\/span>\s*(?:<svg class="(?:about-robot about-robot--(?:robot|alien)|robot-spark)" [^>]*aria-hidden="true" focusable="false">[\s\S]*?<\/svg>\s*){3}<\/h1>/);
  const name = page.slice(page.indexOf('<h1 id="about-title">'), page.indexOf('</h1>'));
  assert.equal((name.match(/<g[ >]/g) ?? []).length, (name.match(/<\/g>/g) ?? []).length, 'every group in the drawings is closed');
  assert.equal((page.match(/<picture>/g) ?? []).length, 4);
  assert.match(page, /<section class="about-section about-stack" aria-labelledby="stack-title">/);
  assert.match(page, /<h2 id="stack-title">The stack behind the work\.<\/h2>/);
  assert.equal((page.match(/class="stack-chip /g) ?? []).length, 48, 'three rows of eight chips, duplicated for the loop');
  assert.equal((page.match(/<section/g) ?? []).length, 7, 'hero, background, work, presenting, stack, outside and contact');
  assert.match(page, /alt="Joshua Nwachinemere, AI Engineer, in an olive green jumper and cap, seated at a table by a window"/);
  assert.match(page, /alt="Joshua Nwachinemere working on a laptop at a desk with three monitors in a Northumbria University workspace"/);
  assert.match(page, /alt="Joshua Nwachinemere standing at a desk beside a projector screen in a classroom"/);
  assert.match(page, /alt="Joshua Nwachinemere standing outside Grainger Market in Newcastle"/);
  assert.match(page, /<link rel="stylesheet" href="\/about\/about\.css\?v=[0-9a-f]{10}" \/>/);
  assert.doesNotMatch(page, /\sstyle="/);
  assert.equal((page.match(/<script/g) ?? []).length, 2, 'only the About animation script and JSON-LD');
  assert.match(page, /<script src="\/about\/about\.js\?v=[0-9a-f]{10}"><\/script>/);
  assert.match(page, /<script type="application\/ld\+json">/);
  assert.doesNotMatch(page, /<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>/);
  assert.doesNotMatch(page, /aria-label="Joshua Nwachinemere, back to portfolio"/);
  const script = await read('public/about/about.js');
  assert.match(script, /prefers-reduced-motion/);
  assert.match(script, /IntersectionObserver/);
  assert.equal((await readFile(new URL('public/about/og-card.png', root))).readUInt32BE(16), 1200);
});

test('the About copy matches the CV dates and current study status', () => {
  assert.match(page, /From 2023 to September 2026 I built Python automation for clients/);
  assert.match(page, /where I built controlled AI workflows for operations teams until September 2026/);
  assert.match(page, /Technical Support Engineer for small businesses from May 2025 to September 2026/);
  assert.match(page, /I’m studying for an <strong>MSc in Artificial Intelligence<\/strong> at Northumbria University, expected in September 2027\./);
  assert.match(page, /I’m studying for an MSc in Artificial Intelligence at Northumbria University, expected September 2027/);
  assert.doesNotMatch(page, /Since 2023|where I build|finishing an MSc|finishing an <strong>MSc/);
  const visible = page.replace(/<script[\s\S]*?<\/script>/g, '');
  const phraseCount = [...visible.matchAll(/retrieval, context and evaluation/g)].length;
  assert.equal(phraseCount, 2, 'hero lede and one work paragraph only');
  assert.match(home, /studying for an MSc in Artificial Intelligence at Northumbria University \(expected September 2027\)/);
  assert.doesNotMatch(home, /finishing an MSc/);
  assert.match(page, /<h2 id="work-title">How I build: evidence first\.<\/h2>/);
});

test('the About page and homepage use high-quality portrait files and responsive WebPs', async () => {
  const expected = [
    ['joshua-nwachinemere-portrait.jpg', 1600, 2000],
    ['joshua-nwachinemere-at-work.jpg', 1600, 1067],
    ['joshua-nwachinemere-presenting.jpg', 1600, 2000],
    ['joshua-nwachinemere-grainger-market.jpg', 1600, 2000],
  ];
  for (const [file, width, height] of expected) {
    const bytes = await read(`public/about/media/${file}`, null);
    assert.deepEqual(jpegSize(bytes), { width, height }, `${file} dimensions`);
    const info = await stat(new URL(`public/about/media/${file}`, root));
    assert.ok(info.size > 250_000 && info.size < 700_000, `${file} should be high quality but web-sized (${info.size} bytes)`);
    for (const variant of [480, 800, 1200, 1600]) {
      const webp = `public/about/media/${file.replace(/\.jpg$/, `-${variant}.webp`)}`;
      assert.ok((await stat(new URL(webp, root))).size > 8_000, `${webp} should exist`);
    }
    assert.ok(page.includes(`${MEDIA}${file}`), `About page should reference ${file}`);
  }
  for (const width of [240, 480, 800, 1080, 1200, 1600]) {
    assert.ok((await stat(new URL(`public/about/media/joshua-nwachinemere-portrait-${width}.webp`, root))).size > 6_000);
  }
  for (const width of [1080, 1200]) {
    const size = (await stat(new URL(`public/about/media/joshua-nwachinemere-portrait-${width}.webp`, root))).size;
    assert.ok(size < 90_000, `portrait-${width}.webp should stay light (${size} bytes)`);
  }
  assert.ok(css.includes('.about-hero h1'), 'About styles should be present');
  const square = await read('public/about/media/joshua-nwachinemere-portrait-square.jpg', null);
  assert.deepEqual(jpegSize(square), { width: 1600, height: 1600 });
  const squareInfo = await stat(new URL('public/about/media/joshua-nwachinemere-portrait-square.jpg', root));
  assert.ok(squareInfo.size > 250_000 && squareInfo.size < 700_000);
  assert.match(home, /srcset="%BASE_URL%about\/media\/joshua-nwachinemere-portrait-240\.webp 240w, %BASE_URL%about\/media\/joshua-nwachinemere-portrait-480\.webp 480w"/);
  assert.ok(!(await readFile(new URL('public/about/media/joshua-nwachinemere-at-work-480.webp', root))).equals(Buffer.alloc(0)));
});

test('the portrait preload exactly matches the hero picture request', () => {
  const preload = attr(page, /<link rel="preload"[^>]+as="image"[^>]*>/);
  const picture = page.match(/<figure class="about-portrait">[\s\S]*?<\/figure>/)?.[0] ?? '';
  const source = attr(picture, /<source type="image\/webp"[^>]*>/);
  const get = (tag, name) => tag.match(new RegExp(`${name}="([^"]+)"`))?.[1] ?? '';
  assert.ok(preload && source);
  assert.equal(get(preload, 'imagesizes'), get(source, 'sizes'), 'preload imagesizes must equal the picture sizes');
  assert.deepEqual(parseSrcset(get(preload, 'imagesrcset')), parseSrcset(get(source, 'srcset')), 'preload imagesrcset must match the hero picture candidates');
  assert.match(preload, /portrait-1080\.webp 1080w/, 'the preload should offer the 3x phone candidate');
  assert.equal(get(preload, 'imagesizes'), '(max-width: 880px) min(100vw - 40px, 360px), 388px');
  assert.equal(get(source, 'sizes'), '(max-width: 880px) min(100vw - 40px, 360px), 388px');
  assert.match(page, /<source(?=[^>]*joshua-nwachinemere-presenting-1600\.webp)(?=[^>]*sizes="\(max-width: 880px\) min\(88vw, 360px\), 400px")[^>]*\/>/);
  assert.match(page, /<source(?=[^>]*joshua-nwachinemere-grainger-market-1600\.webp)(?=[^>]*sizes="\(max-width: 880px\) min\(88vw, 360px\), 400px")[^>]*\/>/);
});

test('the floating tech stack uses real, locally hosted brand icons', async () => {
  const slugs = ['python', 'fastapi', 'postgresql', 'sqlite', 'redis', 'docker', 'n8n', 'sqlalchemy', 'react', 'electron', 'swift', 'javascript', 'vite', 'streamlit', 'scikitlearn', 'pytest', 'openai', 'anthropic', 'googlegemini', 'azure', 'ollama', 'cloudflare', 'githubactions', 'langchain'];
  for (const slug of slugs) {
    const icon = await read(`public/about/tech/${slug}.svg`);
    assert.match(icon, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 24 24"/, `${slug} needs a 24px SVG mark`);
    assert.match(icon, /<path /, `${slug} needs a vector path`);
    assert.doesNotMatch(icon, /<script|onload=/i);
    assert.ok(page.includes(`/about/tech/${slug}.svg`), `stack should show ${slug}`);
    assert.match(css, new RegExp(`\\.tech--${slug} \\{ --tech: #[0-9A-Fa-f]{6}; \\}`), `${slug} needs its brand colour`);
  }
  assert.match(page, /<p class="sr-only">Tech stack: Python, FastAPI, PostgreSQL, SQLite, Redis, Docker, n8n, SQLAlchemy, React, Electron, Swift, JavaScript, Vite, Streamlit, scikit-learn, pytest, OpenAI, Anthropic, Google Gemini, Microsoft Azure, Ollama, Cloudflare, GitHub Actions and LangChain\.<\/p>/);
  assert.match(css, /\.has-motion \.stack-track \{[^}]*animation: about-stack-scroll/);
  assert.match(css, /@keyframes about-stack-bob/);
  assert.match(css, /\.has-motion \.stack-stage:hover \.stack-track/);
});

test('the Person and AboutPage graph points Google at the real portrait', () => {
  const jsonLd = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(jsonLd['@context'], 'https://schema.org');
  const graph = jsonLd['@graph'];
  const about = graph.find((node) => node['@type'] === 'AboutPage');
  const person = graph.find((node) => node['@type'] === 'Person');
  const website = graph.find((node) => node['@type'] === 'WebSite');
  assert.ok(about && person && website);
  assert.equal(graph.some((node) => node['@type'] === 'BreadcrumbList'), false, 'no invisible breadcrumb schema');
  assert.equal(about.url, `${ORIGIN}/about/`);
  assert.equal(about.mainEntity['@id'], `${ORIGIN}/#person`);
  assert.match(about.description, /studying for an MSc in Artificial Intelligence/);
  assert.equal(about.primaryImageOfPage.url, `${ORIGIN}${MEDIA}joshua-nwachinemere-portrait.jpg`);
  assert.deepEqual({ width: about.primaryImageOfPage.width, height: about.primaryImageOfPage.height }, { width: 1600, height: 2000 });
  assert.match(about.primaryImageOfPage.caption, /olive green jumper and cap by a window/);
  assert.deepEqual(about.image.map((image) => image.url.replace(`${ORIGIN}${MEDIA}`, '')), [
    'joshua-nwachinemere-portrait.jpg',
    'joshua-nwachinemere-at-work.jpg',
    'joshua-nwachinemere-presenting.jpg',
    'joshua-nwachinemere-grainger-market.jpg',
  ], 'AboutPage should list every photo on the page');
  assert.equal(person['@id'], `${ORIGIN}/#person`);
  assert.equal(person.name, 'Joshua Nwachinemere');

  const expectedPersonImages = [
    ['joshua-nwachinemere-portrait-square.jpg', 1600, 1600, /olive green jumper and cap/],
    ['joshua-nwachinemere-portrait.jpg', 1600, 2000, /olive green jumper and cap by a window/],
    ['joshua-nwachinemere-at-work.jpg', 1600, 1067, /Northumbria University workspace/],
    ['joshua-nwachinemere-presenting.jpg', 1600, 2000, /projector screen/],
    ['joshua-nwachinemere-grainger-market.jpg', 1600, 2000, /Grainger Market/],
  ];
  const checkPersonImages = (personNode, label) => {
    assert.equal(personNode.image.length, expectedPersonImages.length, `${label} Person should list every real photo`);
    expectedPersonImages.forEach(([file, width, height, caption], index) => {
      const image = personNode.image[index];
      assert.equal(image['@type'], 'ImageObject');
      assert.equal(image.url, `${ORIGIN}${MEDIA}${file}`);
      assert.equal(image.contentUrl, `${ORIGIN}${MEDIA}${file}`);
      assert.deepEqual({ width: image.width, height: image.height }, { width, height }, `${file} dimensions`);
      assert.match(image.caption, caption, `${file} needs a descriptive caption`);
    });
  };
  checkPersonImages(person, 'About');
  assert.equal(person.identifier.value, '0009-0000-7388-3586');
  assert.ok(person.sameAs.includes('https://himalayas.app/@joshuanwachinemere'));
  assert.ok(person.sameAs.includes('https://www.crunchbase.com/person/joshua-nwachinemere'));

  const homeGraph = JSON.parse(home.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  const homePerson = homeGraph.find((node) => node['@type'] === 'Person');
  const homeProfile = homeGraph.find((node) => node['@type'] === 'ProfilePage');
  checkPersonImages(homePerson, 'Home');
  assert.equal(homeProfile.primaryImageOfPage.url, `${ORIGIN}${MEDIA}joshua-nwachinemere-portrait.jpg`);
  assert.deepEqual({ width: homeProfile.primaryImageOfPage.width, height: homeProfile.primaryImageOfPage.height }, { width: 1600, height: 2000 });
  assert.match(homeProfile.primaryImageOfPage.caption, /olive green jumper and cap by a window/);
  assert.equal(homeProfile.dateModified, '2026-12-25T00:00:00+00:00');
  assert.equal(about.dateModified, '2026-12-25T00:00:00+00:00');
  assert.match(home, /<nav class="primary-nav"[\s\S]*?<a href="%BASE_URL%about\/">About<\/a>/);
  assert.match(home, /<picture class="background-portrait">[\s\S]*?joshua-nwachinemere-portrait\.jpg[\s\S]*?alt="Portrait of Joshua Nwachinemere, AI Engineer, in an olive green jumper and cap"/);
  assert.match(home, /class="page-link page-link--card" href="%BASE_URL%about\/">About me <svg class="link-arrow"/);
  assert.match(home, /class="footer-pages" aria-label="More pages"/);
  const footerPages = home.match(/<nav class="footer-pages"[\s\S]*?<\/nav>/)?.[0] ?? '';
  for (const [href, label] of [['%BASE_URL%about/', 'About'], ['%BASE_URL%writing/', 'Writing'], ['%BASE_URL%evaluation/', 'Evaluation'], ['/privacy', 'Privacy']]) {
    assert.ok(footerPages.includes(`class="footer-page-link" href="${href}">${label}</a>`), `footer page link ${label}`);
  }
  assert.doesNotMatch(footerPages, /<svg|link-arrow/);
  assert.match(home, /class="section-heading-top">\s*<h2 id="writing-title">Writing<\/h2>\s*<a class="page-link" href="%BASE_URL%writing\/">All writing <svg class="link-arrow"/);
  assert.equal((home.match(/class="row-arrow" aria-hidden="true"/g) ?? []).length, 10, 'each writing row needs a persistent arrow');
  assert.doesNotMatch(home, /↗|background-more/);
});

test('the About page is in the sitemap, CSP hashes and non-overlapping cache rules', async () => {
  const aboutJsonLd = page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
  const hash = createHash('sha256').update(aboutJsonLd).digest('base64');
  const homeJsonLd = home.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
  const homeHash = createHash('sha256').update(homeJsonLd).digest('base64');
  assert.ok(headers.includes(`'sha256-${hash}'`), 'About JSON-LD needs its CSP hash');
  assert.ok(headers.includes(`'sha256-${homeHash}'`), 'Home JSON-LD needs its refreshed CSP hash');

  assert.match(headers, /^\/about\/\n {2}Cache-Control: no-cache$/m);
  assert.match(headers, /^\/about\/index\.html\n {2}Cache-Control: no-cache$/m);
  assert.match(headers, /^\/about\/about\.css\n {2}Cache-Control: public, max-age=31536000, immutable$/m);
  assert.match(headers, /^\/about\/about\.js\n {2}Cache-Control: public, max-age=31536000, immutable$/m);
  assert.match(headers, /^\/about\/media\/\*\n {2}Cache-Control: no-cache$/m);
  assert.match(headers, /^\/about\/tech\/\*\n {2}Cache-Control: no-cache$/m);
  assert.doesNotMatch(headers, /^\/about\/\*\n/m, 'no overlapping /about/* rule');
  assert.match(headers, /^\/images\/\*\n {2}Cache-Control: public, max-age=604800$/m);

  const cssVersion = page.match(/about\.css\?v=([0-9a-f]{10})/)[1];
  const jsVersion = page.match(/about\.js\?v=([0-9a-f]{10})/)[1];
  assert.equal(cssVersion, hash10(await read('public/about/about.css', null)), 'about.css version must be its content hash');
  assert.equal(jsVersion, hash10(await read('public/about/about.js', null)), 'about.js version must be its content hash');

  assert.match(headers, /^\/about\/about\.css\n {2}Cache-Control: public, max-age=31536000, immutable$/m);
  assert.match(sitemap, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9" xmlns:image="http:\/\/www\.google\.com\/schemas\/sitemap-image\/1\.1">/);
  assert.match(sitemap, /<loc>https:\/\/joshua-nwachinemere\.pages\.dev\/<\/loc>\s*<lastmod>2026-12-25<\/lastmod>/);
  assert.match(sitemap, /<loc>https:\/\/joshua-nwachinemere\.pages\.dev\/privacy<\/loc>\s*<lastmod>2026-12-22<\/lastmod>/);
  assert.match(sitemap, /<loc>https:\/\/joshua-nwachinemere\.pages\.dev\/about\/<\/loc>\s*<lastmod>2026-12-25<\/lastmod>/);
  for (const file of ['joshua-nwachinemere-portrait.jpg', 'joshua-nwachinemere-portrait-square.jpg', 'joshua-nwachinemere-at-work.jpg', 'joshua-nwachinemere-presenting.jpg', 'joshua-nwachinemere-grainger-market.jpg']) {
    assert.ok(sitemap.includes(`<image:loc>${ORIGIN}${MEDIA}${file}</image:loc>`), `sitemap image ${file}`);
  }
  for (const title of [
    'Portrait of Joshua Nwachinemere, AI Engineer',
    'Headshot of Joshua Nwachinemere, AI Engineer',
    'Joshua Nwachinemere at work at Northumbria University',
    'Joshua Nwachinemere presenting in a classroom',
    'Joshua Nwachinemere outside Grainger Market in Newcastle',
  ]) assert.ok(sitemap.includes(`<image:title>${title}</image:title>`), `sitemap image title ${title}`);
  assert.ok(sitemap.includes(`<image:loc>${ORIGIN}/og-card-v16.png</image:loc>`), 'homepage sitemap should list the portrait card');
  assert.ok(sitemap.includes(`<image:loc>${ORIGIN}${MEDIA}joshua-nwachinemere-portrait.jpg</image:loc>\n      <image:title>Portrait of Joshua Nwachinemere, AI Engineer</image:title>\n      <image:caption>Joshua Nwachinemere, AI Engineer, in an olive green jumper and cap by a window</image:caption>`), 'homepage sitemap should carry the portrait caption');
  assert.doesNotMatch(privacy, /href="\/#background"/);
  assert.match(privacy, /<a href="\/about\/">About<\/a>/);
});

test('About controls and links meet non-text contrast and layout regressions stay fixed', () => {
  for (const [sheet, light, dark] of [[css, '#8a8376', '#777163'], [homeCss, '#8a8376', '#777163']]) {
    assert.match(sheet, new RegExp(`--control-border: ${light}`));
    assert.match(sheet, new RegExp(`--control-border: ${dark}`));
  }
  for (const [fg, bg] of [['#8a8376', '#fafafa'], ['#8a8376', '#f4f2ec'], ['#777163', '#111110'], ['#777163', '#1f1e1a']]) {
    assert.ok(contrastRatio(fg, bg) >= 3, `${fg} on ${bg} should reach 3:1 non-text contrast`);
  }
  assert.match(css, /\.about-section--surface \{ background: var\(--surface\); \}/);
  assert.doesNotMatch(css, /\.about-section--surface \{[^}]*border-bottom/);
  assert.doesNotMatch(css, /\.about-stack \{[^}]*border-bottom/);
  assert.match(css, /@media \(max-width: 335px\) \{\s*\.site-head \.brand-name \{ position: absolute;/);
  assert.doesNotMatch(css, /@media \(max-width: 380px\) \{\s*\.site-head \.brand-name/);
  assert.match(css, /\.about-story \{ display: grid; grid-template-columns: minmax\(0, \.82fr\) minmax\(0, 1\.18fr\)/);
  assert.match(css, /\.about-story h2 \{ font-size: clamp\(32px, 3\.2vw, 42px\); \}/);
  assert.match(homeCss, /\.background-head \{ display: flex; align-items: center;/);
  assert.match(css, /@media \(max-width: 880px\) \{[\s\S]*?\.about-portrait \{ justify-self: center;/);
  assert.match(css, /\.about-presenting-photo, \.about-personal-photo \{ justify-self: center;/);
  assert.match(page, /<h2 id="contact-title">Let’s build <mark>intelligent AI systems\.<\/mark><\/h2>/);
  assert.match(home, /<h2 id="contact-title">Let’s build <mark>intelligent AI systems\.<\/mark><\/h2>/);
});

test('the About portrait paints immediately and email links stay usable without JavaScript', async () => {
  const script = await read('public/about/about.js');
  const privacyCss = await read('public/privacy.css');
  assert.doesNotMatch(css, /about-portrait-reveal|about-portrait-settle/);
  assert.match(css, /scroll-padding-top: 84px/);
  assert.equal((page.match(/<!--email_off--><a /g) ?? []).length, 2);
  assert.equal((page.match(/data-email-fallback/g) ?? []).length, 2);
  assert.match(page, /<p class="email-fallback" data-email-fallback role="status" hidden>/);
  assert.match(script, /initEmailFallbacks/);
  assert.match(script, /navigator\.clipboard\.writeText/);
  assert.equal((privacy.match(/<!--email_off-->/g) ?? []).length, 2);
  assert.match(privacyCss, /@media \(prefers-reduced-motion: reduce\) \{\s*html \{ scroll-behavior: auto; \}/);
});
