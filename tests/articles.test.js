import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { buildArticles, parseFrontMatter, verifyFigureVariants } from '../scripts/build-articles.mjs';

const root = new URL('../', import.meta.url);
const ORIGIN = 'https://joshua-nwachinemere.pages.dev';
const built = await buildArticles();
const { articles, entries, outputs } = built;
const byPath = new Map(outputs.map((output) => [output.path, output.contents]));
const indexHtml = byPath.get('index.html');
const sitemap = byPath.get('public/sitemap.xml');
const headers = byPath.get('public/_headers');
const feed = byPath.get('public/feed.xml');
const external = JSON.parse(await readFile(new URL('articles/external.json', root), 'utf8'));

const inlineScripts = (html) => [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
const sha256 = (value) => createHash('sha256').update(value).digest('base64');

test('the committed writing output is exactly what the generator builds from articles/', async () => {
  assert.ok(articles.length >= 1, 'Expected at least one Markdown article in articles/');
  for (const output of outputs) {
    const current = await readFile(new URL(output.path, root)).catch(() => null);
    assert.ok(current, `${output.path} is missing: run npm run build:articles`);
    if (Buffer.isBuffer(output.contents)) {
      assert.equal(Buffer.compare(current, output.contents), 0, `${output.path} is stale: run npm run build:articles`);
    } else {
      assert.equal(current.toString('utf8'), output.contents, `${output.path} is stale: run npm run build:articles`);
    }
  }
});

test('building is deterministic and front matter keeps quoted, listed and boolean values', async () => {
  const again = await buildArticles();
  assert.deepEqual(
    again.outputs.map(({ path, contents }) => [path, Buffer.isBuffer(contents) ? contents.toString('base64') : contents]),
    outputs.map(({ path, contents }) => [path, Buffer.isBuffer(contents) ? contents.toString('base64') : contents]),
  );
  const { data, body } = parseFrontMatter('---\ntitle: "A title"\ndraft: false\ntags: ["one", "two"]\ndate: 2026-01-02\n---\n\nHello\n', 'fixture.md');
  assert.equal(data.title, 'A title');
  assert.equal(data.draft, false);
  assert.deepEqual(data.tags, ['one', 'two']);
  assert.equal(data.date, '2026-01-02');
  assert.match(body, /Hello/);
  assert.throws(() => parseFrontMatter('no front matter', 'fixture.md'), /front matter/);
});

test('each local essay is a self-canonical page with BlogPosting structured data', () => {
  for (const article of articles) {
    const page = byPath.get(article.path);
    const canonical = `${ORIGIN}/writing/${article.slug}/`;
    assert.equal(article.canonical, canonical);
    assert.ok(page.includes(`<link rel="canonical" href="${canonical}" />`), article.slug);
    assert.ok(page.includes(`<meta property="og:url" content="${canonical}" />`), article.slug);
    assert.ok(page.includes('<meta property="og:type" content="article" />'), article.slug);
    assert.ok(page.includes(`<title>${article.title} · Joshua Nwachinemere</title>`), article.slug);
    assert.ok(page.includes(`<h1>${article.title}</h1>`), article.slug);
    assert.ok(page.includes(`<time datetime="${article.date}">`), article.slug);
    assert.ok(page.includes(`<span>${article.minutes} min read</span>`), article.slug);
    assert.ok(page.includes('href="/writing/"'), `${article.slug} should link to the /writing/ index`);

    const jsonLd = JSON.parse(page.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1] ?? 'null');
    assert.equal(jsonLd['@context'], 'https://schema.org');
    assert.ok(Array.isArray(jsonLd['@graph']), 'structured data lives in an @graph');
    const post = jsonLd['@graph'].find((node) => node['@type'] === 'BlogPosting');
    assert.ok(post, 'missing BlogPosting node');
    assert.equal(post.headline, article.title);
    assert.equal(post.description, article.description);
    assert.ok(post.datePublished.startsWith(article.date));
    assert.ok(post.dateModified.startsWith(article.updated));
    assert.equal(post.url, canonical);
    assert.equal(post.mainEntityOfPage['@id'], canonical);
    assert.equal(post.author.name, 'Joshua Nwachinemere');
    assert.equal(post.wordCount, article.words);
    assert.equal(post.timeRequired, `PT${article.minutes}M`);
    for (const tag of article.tags) assert.ok(page.includes(`<meta property="article:tag" content="${tag}" />`), tag);

    const faqNode = jsonLd['@graph'].find((node) => node['@type'] === 'FAQPage');
    if (article.faq.length) {
      assert.ok(faqNode, `${article.slug}: FAQPage node is missing`);
      assert.equal(faqNode['@id'], `${canonical}#faq`);
      assert.equal(faqNode.mainEntity.length, article.faq.length);
      article.faq.forEach(({ question, answer }, index) => {
        const entry = faqNode.mainEntity[index];
        assert.equal(entry['@type'], 'Question');
        assert.equal(entry.name, question);
        assert.equal(entry.acceptedAnswer['@type'], 'Answer');
        assert.equal(entry.acceptedAnswer.text, answer);
        assert.ok(answer.length >= 40, `${article.slug}: FAQ answer for "${question}" is too thin`);
        assert.ok(page.includes(`<h3 id="${question.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}">${question}</h3>`), `${article.slug}: FAQ question heading missing: ${question}`);
      });
    } else {
      assert.equal(faqNode, undefined, `${article.slug}: FAQPage node without a FAQ section`);
    }
  }
});

test('the FAQ section in the Markdown is what produces the FAQPage data', async () => {
  for (const article of articles) {
    const source = await readFile(new URL(`articles/${article.slug}.md`, root), 'utf8');
    const { body } = parseFrontMatter(source, `${article.slug}.md`);
    const section = body.match(/^## Frequently asked questions\s*$([\s\S]*?)(?=^## |(?![\s\S]))/m);
    if (!section) {
      assert.equal(article.faq.length, 0, `${article.slug}: FAQ data without a FAQ section`);
      continue;
    }
    const questions = [...section[1].matchAll(/^### (.+)$/gm)].map((match) => match[1].trim());
    const answers = section[1]
      .split(/^### .+$/gm).slice(1)
      .map((chunk) => chunk.replace(/^## .*$/gm, '').replace(/\s+/g, ' ').trim());
    assert.ok(questions.length >= 3, `${article.slug}: a useful FAQ has at least three questions`);
    assert.deepEqual(article.faq.map(({ question }) => question), questions);
    assert.deepEqual(article.faq.map(({ answer }) => answer), answers);
    assert.ok(article.faq.every(({ answer }) => answer.split(/\s+/).length >= 8), `${article.slug}: every FAQ answer should stand on its own`);
    const page = byPath.get(article.path);
    assert.equal((page.match(/<h3 id="[^"]+">[^<]+\?<\/h3>/g) ?? []).length >= questions.length, true, `${article.slug}: FAQ questions render as headings`);
  }
});

test('essay bodies keep their figures, tables, contents links and external references intact', async () => {
  for (const article of articles) {
    const page = byPath.get(article.path);
    const source = await readFile(new URL(`articles/${article.slug}.md`, root), 'utf8');
    const { body } = parseFrontMatter(source, `${article.slug}.md`);

    const markdownImages = [...body.matchAll(/!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)];
    assert.equal((page.match(/<figure class="figure">/g) ?? []).length, markdownImages.length, `${article.slug}: figure count`);
    assert.equal((page.match(/<figcaption>/g) ?? []).length, markdownImages.length, `${article.slug}: every figure needs a caption`);
    assert.doesNotMatch(page, /<p>\s*<figure/, `${article.slug}: figures must not be wrapped in <p>`);
    for (const [, href] of markdownImages) {
      const name = href.split('/').pop();
      assert.ok(page.includes(`src="/images/writing/${article.slug}/${name}"`), `${article.slug}: missing figure ${name}`);
      const asset = outputs.find((output) => output.path === `public/images/writing/${article.slug}/${name}`);
      assert.ok(asset, `${article.slug}: figure ${name} is not copied into public/`);
      const sourceImage = await readFile(new URL(`articles/${href}`, root));
      assert.equal(Buffer.compare(sourceImage, asset.contents), 0, `${article.slug}: figure ${name} drifted from its source`);
    }
    assert.equal((page.match(/<picture>/g) ?? []).length, markdownImages.length, `${article.slug}: every figure needs a picture element`);
    for (const [, srcset] of page.matchAll(/<source type="image\/webp" srcset="([^"]+)"/g)) {
      for (const candidate of srcset.split(',')) {
        const webpPath = candidate.trim().split(/\s+/)[0];
        const info = await stat(new URL(`../public${webpPath}`, import.meta.url));
        assert.ok(info.size > 0, `${article.slug}: missing WebP variant ${webpPath}`);
      }
    }
    assert.match(page, /<img [^>]*width="\d+" height="\d+"/, `${article.slug}: figures carry intrinsic dimensions`);
    assert.ok(page.includes('loading="lazy"') || markdownImages.length <= 1, `${article.slug}: later figures should load lazily`);

    if (/^\|.*\|$/m.test(body)) {
      assert.match(page, /<div class="table-wrap" tabindex="0"><table>/, `${article.slug}: markdown table`);
      assert.match(page, /<\/table>\s*<\/div>/, `${article.slug}: table wrapper must close`);
      assert.match(page, /<\/div>\s*<p class="table-hint">Scroll sideways to see all columns\.<\/p>/, `${article.slug}: table needs a scroll hint`);
    }

    const h2Count = (body.match(/^## /gm) ?? []).length;
    const tocBlock = page.match(/<nav class="toc"[\s\S]*?<\/nav>/)?.[0] ?? '';
    assert.equal((tocBlock.match(/<li><a href="#/g) ?? []).length, h2Count, `${article.slug}: one contents link per section`);
    for (const [, id] of tocBlock.matchAll(/href="#([^"]+)"/g)) {
      assert.ok(page.includes(`id="${id}"`), `${article.slug}: contents link #${id} has no target`);
    }

    const externalLinks = (body.match(/\]\(https?:\/\//g) ?? []).length;
    assert.equal((page.match(/<a href="https?:\/\/[^"]+" target="_blank" rel="noreferrer">/g) ?? []).length, externalLinks, `${article.slug}: outbound citations open safely in a new tab`);
    assert.doesNotMatch(page, /href="(?:javascript|data|vbscript|file):/i);
    assert.doesNotMatch(page, /\sstyle="/, `${article.slug}: inline styles are blocked by the CSP`);
    assert.doesNotMatch(page, /<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>/, `${article.slug}: only the JSON-LD block may be inline`);
  }
});

test('the /writing/ index lists every local essay and external piece in order', () => {
  const page = byPath.get('public/writing/index.html');
  assert.ok(page, 'public/writing/index.html is missing from build outputs');
  assert.ok(page.includes(`<link rel="canonical" href="${ORIGIN}/writing/" />`), 'writing index needs a canonical URL');
  assert.ok(page.includes('<title>Writing · Joshua Nwachinemere</title>'));
  assert.equal((page.match(/class="writing-index-row"/g) ?? []).length, entries.length, 'writing index should list every entry once');
  entries.forEach((entry, index) => {
    const number = String(index + 1).padStart(2, '0');
    const href = entry.kind === 'local' ? `/writing/${entry.slug}/` : entry.url;
    assert.ok(page.includes(`<span class="writing-index-num">${number}</span>`), `writing index missing position ${number}`);
    assert.ok(page.includes(`href="${href}"`), `writing index missing link for ${entry.title}`);
    assert.ok(page.includes(entry.title), `writing index missing title ${entry.title}`);
    const local = entry.kind === 'local';
    assert.equal(page.includes(`href="${href}" target="_blank" rel="noreferrer"`), !local, `${entry.title}: external links only should open in a new tab`);
  });
  assert.equal((page.match(/class="writing-index-arrow"/g) ?? []).length, entries.length, 'every writing-index row needs a straight arrow');
  assert.doesNotMatch(page, /↗/, 'no slanted external arrows');
});

test('the /writing/ index has the dotted-field drawing, wired for the CSP and motion settings', async () => {
  const page = byPath.get('public/writing/index.html');
  assert.match(page, /<script src="\/writing\/writing-figure\.js\?v=[0-9a-f]{10}" defer><\/script>/);
  assert.match(page, /<link rel="stylesheet" href="\/writing\/writing-figure\.css\?v=[0-9a-f]{10}" \/>/);
  assert.match(page, /<canvas aria-hidden="true"><\/canvas>/);
  assert.match(page, /<figcaption><span data-figure-caption><\/span><\/figcaption>/);
  assert.doesNotMatch(page, /data-figure-toggle|figure-toggle|Pause the drawings|Play the drawings/);
  assert.match(page, /<h1 data-writing-title><span class="title-text">Writing<\/span><\/h1>/);
  assert.match(page, /<script src="\/writing\/writing-title\.js\?v=[0-9a-f]{10}" defer><\/script>/);
  assert.doesNotMatch(page, /\sstyle="/);
  const script = await readFile(new URL('../public/writing/writing-figure.js', import.meta.url), 'utf8');
  assert.match(script, /prefers-reduced-motion: reduce/);
  assert.match(script, /visibilitychange/);
  assert.doesNotMatch(script, /figure-toggle|data-figure-toggle|Pause the drawings|Play the drawings|syncToggle|\bpaused\b/);
  const figureCss = await readFile(new URL('../public/writing/writing-figure.css', import.meta.url), 'utf8');
  assert.doesNotMatch(figureCss, /figure-toggle/);
  for (const entry of entries) {
    const slug = entry.kind === 'local' ? entry.slug : new URL(entry.url).pathname.split('/').filter(Boolean).pop();
    if (!script.includes(`'${slug}'`)) console.log(`note: ${slug} uses the default page drawing`);
  }
});

test('the home page writing list, hero count and sitemap follow the articles folder', () => {
  assert.equal(entries.length, articles.length + external.length);
  const dates = entries.map(({ date }) => date);
  assert.deepEqual(dates, [...dates].sort((a, b) => b.localeCompare(a)));
  assert.match(indexHtml, new RegExp(`<b>${entries.length}</b> essays</p>`), 'hero essay count');
  const writingSection = indexHtml.match(/<div class="writing-list">[\s\S]*?<\/div>/)?.[0] ?? '';
  assert.equal((writingSection.match(/class="writing-item writing-row"/g) ?? []).length, entries.length);
  entries.forEach((entry, index) => {
    const number = String(index + 1).padStart(2, '0');
    if (entry.kind === 'local') {
      assert.ok(indexHtml.includes(`<a class="writing-item writing-row" href="%BASE_URL%writing/${entry.slug}/"><span>${number}</span>`), `Missing local row for ${entry.slug}`);
    } else {
      assert.ok(indexHtml.includes(`href="${entry.url}" target="_blank" rel="noreferrer"><span>${number}</span>`), `Missing external row for ${entry.url}`);
    }
  });
  for (const article of articles) {
    assert.ok(sitemap.includes(`<loc>${article.canonical}</loc>`), `sitemap is missing ${article.canonical}`);
    assert.match(sitemap, new RegExp(`<loc>${article.canonical.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</loc>\\s*<lastmod>${article.updated}</lastmod>`));
    if (article.images[0]) {
      assert.ok(sitemap.includes(`<image:loc>${ORIGIN}${article.images[0].dest.replace(/^public/, '')}</image:loc>`), `sitemap is missing the lead image for ${article.slug}`);
    }
  }
});

test('the home page, writing index and every essay advertise the RSS feed', () => {
  const autodiscovery = `<link rel="alternate" type="application/rss+xml" title="Joshua Nwachinemere · Writing" href="${ORIGIN}/feed.xml">`;
  assert.ok(indexHtml.includes(autodiscovery), 'homepage needs the RSS autodiscovery link');
  const writingIndex = byPath.get('public/writing/index.html');
  assert.ok(writingIndex.includes(autodiscovery), 'writing index needs the RSS autodiscovery link');
  for (const article of articles) {
    assert.ok(byPath.get(article.path).includes(autodiscovery), `${article.slug}: essay page needs the RSS autodiscovery link`);
  }
});

test('the RSS feed is generated from local articles, newest first, with no external entries', () => {
  assert.ok(feed, 'public/feed.xml is missing from build outputs');
  assert.ok(outputs.some((output) => output.path === 'public/feed.xml'), 'build outputs must include public/feed.xml');
  assert.match(feed, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<rss version="2\.0" /);
  assert.match(feed, /<channel>/);
  assert.match(feed, /<title>Joshua Nwachinemere · Writing<\/title>/);
  assert.match(feed, new RegExp(`<link>${ORIGIN}/writing/</link>`));
  assert.match(feed, /<description>All writing by Joshua Nwachinemere:/);
  assert.match(feed, /<language>en-gb<\/language>/);
  const latestUpdated = articles.map((article) => article.updated).sort().at(-1);
  assert.ok(feed.includes(`<lastBuildDate>${new Date(`${latestUpdated}T00:00:00Z`).toUTCString()}</lastBuildDate>`), 'channel date should come from the newest article update');
  const itemLinks = [...feed.matchAll(/<item>[\s\S]*?<link>([^<]+)<\/link>[\s\S]*?<\/item>/g)].map((match) => match[1]);
  assert.deepEqual(itemLinks, articles.map((article) => article.canonical), 'feed items should match local articles newest first');
  assert.equal((feed.match(/<item>/g) ?? []).length, articles.length, 'feed should contain one item per local article');
  for (const entry of external) {
    assert.ok(!feed.includes(`<link>${entry.url}</link>`), `external entry should not appear as a feed item: ${entry.title}`);
  }
});

test('the feed carries full absolute article content and all required metadata', () => {
  const expert = articles.find(({ slug }) => slug === 'from-expert-systems-to-agentic-ai');
  assert.ok(expert, 'expert-systems essay is missing');
  const item = (feed.match(/<item>[\s\S]*?<\/item>/g) ?? []).find((block) => block.includes('<title>From Expert Systems to Agentic AI: How Intelligent Systems Evolved</title>'));
  assert.ok(item, 'expert-systems item is missing from the feed');
  assert.ok(item.includes(`<link>${expert.canonical}</link>`));
  assert.ok(item.includes(`<guid isPermaLink="true">${expert.canonical}</guid>`));
  assert.ok(item.includes('<pubDate>Mon, 21 Dec 2026 00:00:00 GMT</pubDate>'));
  assert.ok(item.includes('<dc:creator>Joshua Nwachinemere</dc:creator>'));
  assert.ok(item.includes('<description>Expert systems were never replaced by a single successor.'));
  for (const tag of expert.tags) assert.ok(item.includes(`<category>${tag}</category>`), `missing category ${tag}`);
  assert.match(item, /<content:encoded><!\[CDATA\[[\s\S]*<h2 id="introduction-integration-not-replacement">/);
  assert.ok(item.includes(`<img src="${ORIGIN}/images/writing/from-expert-systems-to-agentic-ai/`), 'content needs absolute image URLs');
  assert.doesNotMatch(feed, /\s(?:src|href)=["']\/(?!\/)/, 'feed must not contain root-relative src or href attributes');
  assert.doesNotMatch(feed, /\bsrcset=["']\/(?!\/)/, 'feed must not contain root-relative srcset URLs');
  assert.doesNotMatch(feed, /<button\b|class="code-bar"|class="code-copy"|class="code-run"|class="code-output"/, 'feed content must not include dead code toolbars or hidden controls');
  assert.match(feed, /<div class="code-block"[^>]*>\s*<pre tabindex="0"><code class="hljs language-python">/, 'feed content should keep the code block itself');
  for (const article of articles) {
    assert.ok(feed.includes(`<guid isPermaLink="true">${article.canonical}</guid>`), `${article.slug}: missing permalink guid`);
  }
});

test('the feed is served as RSS with caching and convenience aliases', async () => {
  assert.match(headers, /^\/feed\.xml\n {2}Content-Type: application\/rss\+xml; charset=utf-8\n {2}Cache-Control: public, max-age=300$/m);
  const redirects = await readFile(new URL('../public/_redirects', import.meta.url), 'utf8');
  for (const from of ['/feed', '/rss', '/rss.xml']) {
    assert.match(redirects, new RegExp(`^${from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} /feed\\.xml 301$`, 'm'), `${from} should redirect to /feed.xml`);
  }
});

test('the Content-Security-Policy hashes cover every inline script on the home, About and essay pages', async () => {
  const aboutHtml = await readFile(new URL('../public/about/index.html', import.meta.url), 'utf8');
  const pages = [indexHtml, aboutHtml, ...articles.map((article) => byPath.get(article.path))];
  const expected = new Set(pages.flatMap((page) => inlineScripts(page)).map(sha256));
  const scriptSrc = headers.match(/script-src ([^;]+);/)?.[1] ?? '';
  const listed = new Set([...scriptSrc.matchAll(/'sha256-([^']+)'/g)].map((match) => match[1]));
  assert.deepEqual([...listed].sort(), [...expected].sort(), 'public/_headers hashes must match the shipped inline scripts');
  assert.match(scriptSrc, /^'self' /);
  assert.match(headers, /style-src 'self';/);
  assert.doesNotMatch(headers, /unsafe-inline/);
});

test('the expert-systems essay keeps corrected alt text and continuous reference numbering', () => {
  const article = articles.find(({ slug }) => slug === 'from-expert-systems-to-agentic-ai');
  assert.ok(article, 'expert-systems essay is missing from articles/');
  const page = byPath.get(article.path);
  assert.equal((page.match(/<figure class="figure">/g) ?? []).length, 28);
  assert.ok(page.includes(`"image": "${ORIGIN}/images/writing/${article.slug}/00-cover.png"`), 'the new cover should be the article image in structured data');
  assert.ok(sitemap.includes(`<image:loc>${ORIGIN}/images/writing/${article.slug}/00-cover.png</image:loc>`), 'the new cover should be the lead image in the sitemap');
  const altOf = (file) => {
    const match = page.match(new RegExp(`<img src="/images/writing/${article.slug}/${file}" alt="([^"]*)"`));
    assert.ok(match, `missing figure ${file}`);
    return match[1];
  };
  const alt00 = altOf('00-cover.png');
  assert.match(alt00, /old computer terminal for a head holds a calendar/);
  assert.match(alt00, /smiling rulebook holds up a green tick/);

  const alt25 = altOf('25-four-lines-timeline.png');
  assert.match(alt25, /rules and knowledge from 1965/);
  assert.match(alt25, /language models and agents from 2020/);

  const alt26 = altOf('26-one-request-end-to-end.png');
  assert.match(alt26, /Six-panel comic/);
  assert.match(alt26, /agent reads back the result/);

  const alt27 = altOf('27-agent-reliability.png');
  assert.match(alt27, /61\.2% of retail tasks/);
  assert.match(alt27, /33\.2% to 10\.8%/);

  const alt07 = altOf('07-mycin-adoption-barriers.png');
  assert.match(alt07, /30 minutes to an hour/);
  assert.match(alt07, /Liability is dashed because the developers did not put it first/);
  assert.doesNotMatch(alt07, /30-minute|liability concerns kept MYCIN/i);

  const alt11 = altOf('11-knowledge-graph-inference.png');
  assert.match(alt11, /beard trim is a kind of barbering service/);
  assert.match(alt11, /barbering service requires a licensed barber/);
  assert.doesNotMatch(alt11, /beard trim requires a licensed barber/);

  const alt21 = altOf('21-booking-assistant-stages.png');
  assert.match(alt21, /rules check constraints and approve actions/);
  assert.match(alt21, /people monitor and review exceptions/);
  assert.doesNotMatch(alt21, /action approval is human review/i);

  const alt22 = altOf('22-human-approval-matrix.png');
  assert.match(alt22, /ask the customer to confirm/);
  assert.doesNotMatch(alt22, /mid-range/i);

  const alt24 = altOf('24-what-changed-what-stayed.png');
  assert.match(alt24, /agents that run multi-step tasks/);
  assert.doesNotMatch(alt24, /generated text/);

  const references = page.slice(page.indexOf('id="references"'));
  assert.deepEqual([...references.matchAll(/<ol(?: start="(\d+)")?>/g)].map((m) => Number(m[1] ?? 1)), [1, 12, 15, 22, 30]);
  assert.equal((references.match(/<li>/g) ?? []).length, 31);
});

test('the A* essay renders display maths as static MathML and keeps all its figures and tables', () => {
  const article = articles.find(({ slug }) => slug === 'a-search-the-mathematics-behind-intelligent-pathfinding');
  assert.ok(article, 'A* essay is missing from articles/');
  const page = byPath.get(article.path);
  assert.equal((page.match(/<figure class="figure">/g) ?? []).length, 13);
  assert.equal((page.match(/<figcaption>Figure \d+:/g) ?? []).length, 13);
  assert.equal((page.match(/<div class="table-wrap" tabindex="0"><table>/g) ?? []).length, 7);
  assert.equal((page.match(/<div class="math-block" tabindex="0">/g) ?? []).length, 6);
  assert.equal((page.match(/<math [^>]*display="block"/g) ?? []).length, 6);
  assert.doesNotMatch(page, /\sstyle="/, 'maths must not emit inline styles blocked by the CSP');
  const withoutAnnotations = page.replace(/<annotation[\s\S]*?<\/annotation>/g, '');
  assert.doesNotMatch(withoutAnnotations, /\$\$|\\begin\{aligned\}|\\sum_|\\sqrt\{/, 'raw LaTeX must not be visible as page text');
  assert.equal((page.match(/<div class="math-block" tabindex="0">/g) ?? []).length, 6);
  assert.ok(page.includes('<div class="code-block" data-runner="astar-trap">'), 'Python code card should expose its runnable example');
  assert.ok(page.includes('<pre tabindex="0"><code class="hljs language-python">'), 'Python code block should be keyboard-scrollable and build-time highlighted');
  assert.ok(page.includes('<button type="button" class="code-copy" aria-label="Copy code"'), 'code card should have a copy button');
  assert.ok(page.includes('<button type="button" class="code-run" aria-label="Run code example"'), 'code card should have a run button');
  assert.match(page, /<link rel="stylesheet" href="\/writing\/article\.css\?v=[0-9a-f]{10}" \/>/, 'essay styles should use a content-hashed URL so stale cached CSS cannot hide new styling');
  assert.match(page, /<script src="\/writing\/code-blocks\.js\?v=[0-9a-f]{10}" defer><\/script>/, 'essay pages should load the cache-busted code-block controls');
  assert.match(page, /<span class="hljs-keyword">def<\/span>/);
  assert.match(page, /<span class="hljs-comment"># best known cost from the start<\/span>/);
  const altOf = (file) => page.match(new RegExp(`<img src="/images/writing/${article.slug}/${file}" alt="([^"]*)"`))?.[1];
  assert.match(altOf('05-astar-loop-flowchart.png') ?? '', /More neighbours/);
  assert.match(altOf('03-four-grid-heuristics.png') ?? '', /dx = 4 and dy = 2/);
  const tocBlock = page.match(/<nav class="toc"[\s\S]*?<\/nav>/)?.[0] ?? '';
  assert.ok(tocBlock.includes('href="#references">References</a>'));
});

test('responsive figure verification rejects missing or stale variants', async () => {
  const article = articles.find(({ slug }) => slug === 'a-search-the-mathematics-behind-intelligent-pathfinding');
  const image = article.images.find(({ source }) => source.endsWith('01-weighted-directed-graph.png'));
  const manifest = JSON.parse(await readFile(new URL('articles/figure-variants.json', root), 'utf8'));
  const key = image.source.replace(/^articles\//, '');
  const record = manifest[key];
  const temp = await mkdtemp(join(tmpdir(), 'figure-variants-'));
  const tempUrl = pathToFileURL(`${temp}/`);
  try {
    const destinationSource = join(temp, image.source);
    await mkdir(dirname(destinationSource), { recursive: true });
    await copyFile(new URL(image.source, root), destinationSource);
    for (const variant of Object.values(record.variants)) {
      const destination = join(temp, 'public', variant.path.replace(/^\//, ''));
      await mkdir(dirname(destination), { recursive: true });
      await copyFile(new URL(`../public${variant.path}`, import.meta.url), destination);
    }

    const sourceBytes = await verifyFigureVariants(article, image, manifest, tempUrl);
    assert.equal(Buffer.compare(sourceBytes, await readFile(new URL(image.source, root))), 0);

    const staleManifest = structuredClone(manifest);
    staleManifest[key].source_sha256 = '0'.repeat(64);
    await assert.rejects(verifyFigureVariants(article, image, staleManifest, tempUrl), /are stale; run npm run build:assets/);
    await assert.rejects(verifyFigureVariants(article, image, {}, tempUrl), /missing from articles\/figure-variants\.json/);

    const [firstVariant] = Object.values(record.variants);
    const variantFile = join(temp, 'public', firstVariant.path.replace(/^\//, ''));
    await writeFile(variantFile, 'stale');
    await assert.rejects(verifyFigureVariants(article, image, manifest, tempUrl), /does not match its recorded source/);
    await rm(variantFile);
    await assert.rejects(verifyFigureVariants(article, image, manifest, tempUrl), /missing responsive WebP variant/);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
});

test('the intelligence paradox keeps its cover, seventeen inline figures, captions and reference list', () => {
  const article = articles.find(({ slug }) => slug === 'the-intelligence-paradox');
  assert.ok(article, 'intelligence-paradox essay is missing from articles/');
  const page = byPath.get(article.path);
  assert.equal(article.date, '2026-12-24');
  assert.equal((page.match(/<figure class="figure">/g) ?? []).length, 18);
  assert.equal((page.match(/<figcaption>/g) ?? []).length, 18);
  assert.equal((page.match(/<div class="table-wrap" tabindex="0"><table>/g) ?? []).length, 1);
  assert.equal((page.match(/<li><a href="#/g) ?? []).length, 8);
  assert.match(page, /<img src="\/images\/writing\/the-intelligence-paradox\/01-cover\.png" alt="Cover illustration:/);
  assert.ok(page.includes('src="/images/writing/the-intelligence-paradox/10-desk.png"'));
  assert.ok(page.includes('src="/images/writing/the-intelligence-paradox/09-lost-in-the-middle.png"'));
  assert.ok(page.includes('src="/images/writing/the-intelligence-paradox/16-agent-loop.png"'));
  assert.match(page, /id="references"/);
  assert.ok(page.includes('https://arxiv.org/abs/2505.06120'));
  assert.ok(page.includes('https://arcprize.org/blog/arc-prize-2026-results-analysis'));
});

test('the footfall essay keeps its cover, 16 figures, display maths, tables and code', () => {
  const article = articles.find(({ slug }) => slug === 'counting-people-not-just-fitting-models');
  assert.ok(article, 'footfall essay is missing from articles/');
  const page = byPath.get(article.path);
  assert.equal(article.date, '2026-12-22');
  assert.equal((page.match(/<figure class="figure">/g) ?? []).length, 17);
  assert.equal((page.match(/<figcaption>/g) ?? []).length, 17);
  assert.equal((page.match(/<div class="math-block" tabindex="0">/g) ?? []).length, 6);
  assert.equal((page.match(/<div class="table-wrap" tabindex="0"><table>/g) ?? []).length, 3);
  assert.equal((page.match(/<div class="code-block">/g) ?? []).length, 1);
  assert.equal((page.match(/<li><a href="#/g) ?? []).length, 12);
  assert.match(page, /<link rel="stylesheet" href="\/writing\/article\.css\?v=[0-9a-f]{10}" \/>/);
  assert.match(page, /<script src="\/writing\/code-blocks\.js\?v=[0-9a-f]{10}" defer><\/script>/);
  assert.ok(page.includes('src="/images/writing/counting-people-not-just-fitting-models/cover.png"'));
  assert.ok(page.includes('src="/images/writing/counting-people-not-just-fitting-models/figure-16-forecast-intervals.png"'));
  assert.ok(page.includes('SYNTHETIC DATA ONLY'));
  assert.ok(page.includes('Not every zero means nobody came'));
  const withoutAnnotations = page.replace(/<annotation[\s\S]*?<\/annotation>/g, '');
  assert.doesNotMatch(withoutAnnotations, /\$\$|\\operatorname|\\frac|\\begin\{/);
  assert.match(page, /<div class="math-block" tabindex="0"><span class="katex"><math [^>]*display="block"/);
});

test('static resources stay embeddable so cross-posted copies can hotlink the essay figures', () => {
  // Hashnode, dev.to and Medium copies load the figures straight from /images/writing/...
  // A same-origin Cross-Origin-Resource-Policy would make browsers show them as broken.
  assert.match(headers, /^ {2}Cross-Origin-Resource-Policy: cross-origin$/m);
  assert.doesNotMatch(headers, /Cross-Origin-Resource-Policy: same-origin/);
  assert.match(headers, /Cross-Origin-Opener-Policy: same-origin/);
});

test('essays load the reading helpers, and each living figure still exists', async () => {
  const script = await readFile(new URL('../public/writing/essay.js', import.meta.url), 'utf8');
  assert.match(script, /prefers-reduced-motion: reduce/);
  assert.match(script, /reduceMotion\.addEventListener/);
  const names = ['06-trap-map-steps', '06-xcon-rule-base-growth', 'figure-10-poisson-vs-nb', '05-gradient-descent', '06-multiplication'];
  const pages = articles.map((article) => byPath.get(article.path));
  for (const page of pages) {
    assert.match(page, /<script src="\/writing\/essay\.js\?v=[0-9a-f]{10}" defer><\/script>/);
    assert.match(page, /data-reading-progress aria-hidden="true"/);
  }
  for (const name of names) {
    assert.ok(script.includes(name), `${name} has no recipe`);
    assert.equal(pages.filter((page) => page.includes(`/${name}`)).length, 1, `${name} should be in exactly one essay`);
  }
});
