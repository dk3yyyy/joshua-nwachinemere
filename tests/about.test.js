import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = (path, encoding = 'utf8') => readFile(new URL(path, root), encoding);
const ORIGIN = 'https://joshua-nwachinemere.pages.dev';

const page = await read('public/about/index.html');
const css = await read('public/about/about.css');
const home = await read('index.html');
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

test('the About page is self-canonical and presents the portrait + four photos', async () => {
  assert.match(page, /<title>About Joshua Nwachinemere · AI Engineer<\/title>/);
  assert.match(page, new RegExp(`<link rel="canonical" href="${ORIGIN}/about/" />`));
  assert.match(page, /<meta name="description" content="About Joshua Nwachinemere,[^"]+"/);
  assert.ok(page.match(/<meta name="description" content="([^"]+)"/)[1].length <= 160);
  assert.match(page, /<meta property="og:url" content="https:\/\/joshua-nwachinemere\.pages\.dev\/about\/" \/>/);
  assert.match(page, /<meta property="og:type" content="profile" \/>/);
  assert.match(page, /<meta property="og:image" content="https:\/\/joshua-nwachinemere\.pages\.dev\/og-card-v14\.png" \/>/);
  assert.match(page, /<h1 id="about-title">\s*<span class="hero-line"><span class="hero-line-inner">Joshua<\/span><\/span>\s*<span class="hero-line hero-line--last"><span class="hero-line-inner"><mark>Nwachinemere\.<\/mark><\/span><\/span>\s*<\/h1>/);
  assert.equal((page.match(/<picture>/g) ?? []).length, 4);
  assert.match(page, /<section class="about-section about-stack" aria-labelledby="stack-title">/);
  assert.match(page, /<h2 id="stack-title">The stack behind the work\.<\/h2>/);
  assert.equal((page.match(/class="stack-chip /g) ?? []).length, 48, 'three rows of eight chips, duplicated for the loop');
  assert.equal((page.match(/<section/g) ?? []).length, 7, 'hero, background, work, presenting, stack, outside and contact');
  assert.match(page, /alt="Joshua Nwachinemere, AI Engineer, seated at a table by a window"/);
  assert.match(page, /alt="Joshua Nwachinemere working on a laptop at a desk with two monitors in a Northumbria University workspace"/);
  assert.match(page, /alt="Joshua Nwachinemere standing at a desk beside a projector screen in a classroom"/);
  assert.match(page, /alt="Joshua Nwachinemere standing outside Grainger Market in Newcastle"/);
  assert.match(page, /<link rel="stylesheet" href="\/about\/about\.css\?v=[0-9a-f]{10}" \/>/);
  assert.doesNotMatch(page, /\sstyle="/);
  assert.equal((page.match(/<script/g) ?? []).length, 2, 'only the About animation script and JSON-LD');
  assert.match(page, /<script src="\/about\/about\.js\?v=[0-9a-f]{10}"><\/script>/);
  assert.match(page, /<script type="application\/ld\+json">/);
  assert.doesNotMatch(page, /<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>/);
  const script = await read('public/about/about.js');
  assert.match(script, /prefers-reduced-motion/);
  assert.match(script, /IntersectionObserver/);
});

test('the About page and homepage use high-quality portrait files and responsive WebPs', async () => {
  const expected = [
    ['joshua-nwachinemere-portrait.jpg', 1600, 2000],
    ['joshua-nwachinemere-at-work.jpg', 1600, 1067],
    ['joshua-nwachinemere-presenting.jpg', 1600, 2000],
    ['joshua-nwachinemere-grainger-market.jpg', 1600, 2000],
  ];
  for (const [file, width, height] of expected) {
    const bytes = await read(`public/images/about/${file}`, null);
    assert.deepEqual(jpegSize(bytes), { width, height }, `${file} dimensions`);
    const info = await stat(new URL(`public/images/about/${file}`, root));
    assert.ok(info.size > 250_000 && info.size < 700_000, `${file} should be high quality but web-sized (${info.size} bytes)`);
    for (const variant of [480, 800, 1200, 1600]) {
      const webp = `public/images/about/${file.replace(/\.jpg$/, `-${variant}.webp`)}`;
      assert.ok((await stat(new URL(webp, root))).size > 10_000, `${webp} should exist`);
    }
    assert.ok(page.includes(`/images/about/${file}`), `About page should reference ${file}`);
    assert.equal((page.match(new RegExp(file.replace('.', '\\.'), 'g')) ?? []).length >= 1, true);
  }
  assert.ok(css.includes('.about-hero h1'), 'About styles should be present');
  const square = await read('public/images/about/joshua-nwachinemere-portrait-square.jpg', null);
  assert.deepEqual(jpegSize(square), { width: 1600, height: 1600 });
  const squareInfo = await stat(new URL('public/images/about/joshua-nwachinemere-portrait-square.jpg', root));
  assert.ok(squareInfo.size > 250_000 && squareInfo.size < 700_000);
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
  assert.match(page, /<p class="sr-only">Tech stack: Python, FastAPI, PostgreSQL, SQLite, Redis, Docker, n8n, SQLAlchemy, React, Electron, Swift, JavaScript, Vite, Streamlit, scikit-learn, Pytest, OpenAI, Anthropic, Google Gemini, Microsoft Azure, Ollama, Cloudflare, GitHub Actions and LangChain\.<\/p>/);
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
  const crumbs = graph.find((node) => node['@type'] === 'BreadcrumbList');
  assert.ok(about && person && website && crumbs);
  assert.equal(about.url, `${ORIGIN}/about/`);
  assert.equal(about.mainEntity['@id'], `${ORIGIN}/#person`);
  assert.equal(about.primaryImageOfPage.url, `${ORIGIN}/images/about/joshua-nwachinemere-portrait.jpg`);
  assert.deepEqual({ width: about.primaryImageOfPage.width, height: about.primaryImageOfPage.height }, { width: 1600, height: 2000 });
  assert.equal(person['@id'], `${ORIGIN}/#person`);
  assert.equal(person.name, 'Joshua Nwachinemere');
  assert.equal(person.image['@type'], 'ImageObject');
  assert.equal(person.image.url, `${ORIGIN}/images/about/joshua-nwachinemere-portrait-square.jpg`);
  assert.deepEqual({ width: person.image.width, height: person.image.height }, { width: 1600, height: 1600 });
  assert.equal(person.identifier.value, '0009-0000-7388-3586');
  assert.equal(crumbs.itemListElement[1].item, `${ORIGIN}/about/`);

  const homeGraph = JSON.parse(home.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
  const homePerson = homeGraph.find((node) => node['@type'] === 'Person');
  assert.equal(homePerson.image.url, `${ORIGIN}/images/about/joshua-nwachinemere-portrait-square.jpg`);
  assert.match(home, /<nav class="primary-nav"[\s\S]*?<a href="%BASE_URL%about\/">About<\/a>/);
  assert.match(home, /<picture class="background-portrait">[\s\S]*?joshua-nwachinemere-portrait\.jpg[\s\S]*?alt="Portrait of Joshua Nwachinemere, AI Engineer"/);
  assert.match(home, /href="%BASE_URL%about\/">More about me and photos/);
});

test('the About page is in the sitemap, WebMCP pages, CSP hashes and cache rules', () => {
  const aboutJsonLd = page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
  const hash = createHash('sha256').update(aboutJsonLd).digest('base64');
  const homeJsonLd = home.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
  const homeHash = createHash('sha256').update(homeJsonLd).digest('base64');
  assert.ok(headers.includes(`'sha256-${hash}'`), 'About JSON-LD needs its CSP hash');
  assert.ok(headers.includes(`'sha256-${homeHash}'`), 'Home JSON-LD needs its refreshed CSP hash');
  assert.match(headers, /^\/about\/\n {2}Cache-Control: no-cache$/m);
  assert.match(sitemap, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9" xmlns:image="http:\/\/www\.google\.com\/schemas\/sitemap-image\/1\.1">/);
  assert.match(sitemap, /<loc>https:\/\/joshua-nwachinemere\.pages\.dev\/about\/<\/loc>\s*<lastmod>2026-12-22<\/lastmod>/);
  for (const file of ['joshua-nwachinemere-portrait.jpg', 'joshua-nwachinemere-at-work.jpg', 'joshua-nwachinemere-presenting.jpg', 'joshua-nwachinemere-grainger-market.jpg']) {
    assert.ok(sitemap.includes(`<image:loc>${ORIGIN}/images/about/${file}</image:loc>`), `sitemap image ${file}`);
  }
  assert.doesNotMatch(privacy, /href="\/#background"/);
  assert.match(privacy, /<a href="\/about\/">About<\/a>/);
});
