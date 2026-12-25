#!/usr/bin/env node
// Builds the writing section of the portfolio from the Markdown files in articles/.
//
// Each articles/<slug>.md becomes a self-hosted essay page at public/writing/<slug>/index.html
// with its own canonical URL, Open Graph metadata and BlogPosting structured data. The same
// run keeps the #writing list in index.html, the hero essay count, public/sitemap.xml,
// public/feed.xml (RSS 2.0) and the inline-script hashes in the Content-Security-Policy
// (public/_headers) in step.
//
// Images referenced from an article live next to its Markdown (articles/<slug>/<file>) and
// are copied to public/images/writing/<slug>/<file>. Entries published elsewhere (Hashnode,
// dev.to, ...) are listed in articles/external.json and stay outbound links.
//
// Run with --check to fail when any generated file is stale (used by the tests).
import { createHash } from 'node:crypto';
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises';
import { basename, dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { Marked, Renderer } from 'marked';
import katex from 'katex';
import hljs from 'highlight.js/lib/core';
import python from 'highlight.js/lib/languages/python';

hljs.registerLanguage('python', python);

const ROOT = new URL('../', import.meta.url);
const ORIGIN = 'https://joshua-nwachinemere.pages.dev'; // rewritten to the live domain at build
const AUTHOR = 'Joshua Nwachinemere';
const SITE_NAME = 'Joshua Nwachinemere · AI Engineer';
const WRITING_TITLE = 'Joshua Nwachinemere · Writing';
const WRITING_DESCRIPTION = 'All writing by Joshua Nwachinemere: essays and notes on AI engineering, expert systems, neural networks, pathfinding, footfall forecasting, retrieval, agent memory and tool contracts.';
const OG_IMAGE = '/og-card-v16.png';
const WORDS_PER_MINUTE = 220;

const EXTERNAL_PATH = 'articles/external.json';
const INDEX_PATH = 'index.html';
const SITEMAP_PATH = 'public/sitemap.xml';
const HEADERS_PATH = 'public/_headers';
const FEED_PATH = 'public/feed.xml';

const WRITING_START = '<!-- writing:start -->';
const WRITING_END = '<!-- writing:end -->';
const REQUIRED_FIELDS = ['title', 'slug', 'date', 'description'];
const LINK_ARROW = '<svg class="link-arrow" viewBox="0 0 18 12" aria-hidden="true" focusable="false"><path d="M1 6h15M11.5 1.5 16 6l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>';

const esc = (value) => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Split highlighted code into one block-level span per line so narrow screens
// can soft-wrap with a hanging indent. If a highlight span crosses a newline
// (for example a triple-quoted string), leave the markup untouched and let the
// code block scroll horizontally instead.
function wrapCodeLines(html) {
  const lines = html.split('\n');
  const wrapped = [];
  for (const line of lines) {
    let depth = 0;
    for (const match of line.matchAll(/<span\b[^>]*>|<\/span>/g)) {
      depth += match[0].startsWith('</') ? -1 : 1;
      if (depth < 0) return null;
    }
    if (depth !== 0) return null;
    const plain = line.replace(/<[^>]+>/g, '');
    const indent = plain.match(/^ */)[0].length;
    const cls = indent ? `code-line indent-${indent}` : 'code-line';
    wrapped.push(`<span class="${cls}">${line}</span>`);
  }
  return wrapped.join('\n');
}

function jsonForScript(value) {
  return JSON.stringify(value, null, 2)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function parseFrontMatter(source, label) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) throw new Error(`${label}: missing front matter between --- lines`);
  const data = {};
  for (const line of match[1].split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const pair = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (!pair) throw new Error(`${label}: cannot parse front matter line: ${line}`);
    const [, key, raw] = pair;
    const value = raw.trim();
    if (!value) data[key] = '';
    else if (value.startsWith('[') || value.startsWith('"') || value === 'true' || value === 'false') {
      try {
        data[key] = JSON.parse(value);
      } catch {
        throw new Error(`${label}: ${key} must be a JSON-style string, array or boolean`);
      }
    } else data[key] = value;
  }
  return { data, body: match[2] };
}

const slugify = (text) => String(text)
  .normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'section';

const isValidDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value)
  && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));

const formatLongDate = (iso) => new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
  day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
});

const formatMonth = (value) => {
  const iso = value.length === 7 ? `${value}-01` : value;
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-GB', {
    month: 'short', year: 'numeric', timeZone: 'UTC',
  });
};

const formatRfc822 = (iso) => new Date(`${iso}T00:00:00Z`).toUTCString();

function absoluteHtmlUrls(html) {
  return html
    .replace(/\b(src|href)=(["'])\/(?!\/)([^"']*)\2/g, (_, attr, quote, path) => `${attr}=${quote}${ORIGIN}/${path}${quote}`)
    .replace(/\bsrcset=(["'])([^"']*)\1/g, (_, quote, value) => {
      const candidates = value.split(',').map((candidate) => {
        const [url, ...descriptor] = candidate.trim().split(/\s+/);
        const absolute = url.startsWith('/') && !url.startsWith('//') ? `${ORIGIN}${url}` : url;
        return [absolute, ...descriptor].filter(Boolean).join(' ');
      }).join(', ');
      return `srcset=${quote}${candidates}${quote}`;
    });
}

const cdata = (value) => `<![CDATA[${String(value ?? '').replace(/]]>/g, ']]]]><![CDATA[>')}]]>`;

function feedContentHtml(html) {
  const withoutControls = html
    .replace(/<div class="code-bar">[\s\S]*?<\/div>\n?/g, '')
    .replace(/<div class="code-output"[^>]*><\/div>\n?/g, '');
  return absoluteHtmlUrls(withoutControls);
}

function renderFeed(articles) {
  const latestUpdated = articles.map((article) => article.updated).sort().at(-1);
  const items = articles.map((article) => {
    const categories = article.tags.map((tag) => `      <category>${esc(tag)}</category>`).join('\n');
    return `    <item>
      <title>${esc(article.title)}</title>
      <link>${article.canonical}</link>
      <guid isPermaLink="true">${article.canonical}</guid>
      <pubDate>${formatRfc822(article.date)}</pubDate>
      <dc:creator>${esc(AUTHOR)}</dc:creator>
${categories ? `${categories}\n` : ''}      <description>${esc(article.description)}</description>
      <content:encoded>${cdata(feedContentHtml(article.bodyHtml))}</content:encoded>
    </item>`;
  }).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(WRITING_TITLE)}</title>
    <link>${ORIGIN}/writing/</link>
    <description>${esc(WRITING_DESCRIPTION)}</description>
    <language>en-gb</language>
    <atom:link href="${ORIGIN}/feed.xml" rel="self" type="application/rss+xml" />
${latestUpdated ? `    <lastBuildDate>${formatRfc822(latestUpdated)}</lastBuildDate>\n` : ''}${items}
  </channel>
</rss>
`;
}

function imageSize(buffer, label) {
  if (buffer.length > 24 && buffer.toString('ascii', 1, 4) === 'PNG') {
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  }
  if (buffer.length > 4 && buffer[0] === 0xff && buffer[1] === 0xd8) {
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
  }
  throw new Error(`${label}: only PNG and JPEG images are supported`);
}

const figureVariantWidths = (width) => [...new Set([480, 800, 1200, Math.min(1440, width)])]
  .filter((value) => value <= width)
  .sort((a, b) => a - b);

function stripHtml(html) {
  return html
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number.parseInt(code, 10)));
}

function inlineScripts(html) {
  return [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
}

const scriptHash = (source) => createHash('sha256').update(source).digest('base64');
const bytesHash = (bytes) => createHash('sha256').update(bytes).digest('hex');
const FIGURE_MANIFEST = 'articles/figure-variants.json';
const assetVersions = new Map();
async function assetVersion(root, path) {
  const key = `${root}|${path}`;
  if (!assetVersions.has(key)) {
    const bytes = await readFile(new URL(path, root));
    assetVersions.set(key, createHash('sha256').update(bytes).digest('hex').slice(0, 10));
  }
  return assetVersions.get(key);
}

async function readArticle(file, root) {
  const label = `articles/${file}`;
  const source = await readFile(new URL(label, root), 'utf8');
  const { data, body } = parseFrontMatter(source, label);
  for (const field of REQUIRED_FIELDS) {
    if (typeof data[field] !== 'string' || !data[field].trim()) {
      throw new Error(`${label}: front matter needs a non-empty "${field}"`);
    }
  }
  const { title, description, date, slug } = data;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new Error(`${label}: slug must be lowercase words joined by hyphens`);
  if (!isValidDate(date)) throw new Error(`${label}: date must look like YYYY-MM-DD`);
  if (data.updated !== undefined && !isValidDate(data.updated)) throw new Error(`${label}: updated must look like YYYY-MM-DD`);
  if (data.tags !== undefined && !(Array.isArray(data.tags) && data.tags.every((tag) => typeof tag === 'string'))) {
    throw new Error(`${label}: tags must be an array of strings`);
  }
  if (data.draft === true) return null;

  const ctx = { toc: [], ids: new Set(), images: [], faq: [], inFaq: false, currentFaq: null };
  const marked = new Marked({ gfm: true, breaks: false });
  marked.use({
    renderer: {
      heading(token) {
        const inner = this.parser.parseInline(token.tokens);
        const text = stripHtml(inner).replace(/\s+/g, ' ').trim();
        const base = slugify(text);
        let id = base;
        for (let n = 2; ctx.ids.has(id); n += 1) id = `${base}-${n}`;
        ctx.ids.add(id);
        if (token.depth === 2) {
          ctx.toc.push({ id, text });
          // A "Frequently asked questions" section (h3 questions, one-paragraph answers)
          // becomes FAQPage structured data; see renderArticlePage.
          ctx.inFaq = /^frequently asked questions$/i.test(text);
          ctx.currentFaq = null;
        } else if (token.depth === 3 && ctx.inFaq) {
          ctx.currentFaq = { question: text, answer: '' };
          ctx.faq.push(ctx.currentFaq);
        }
        return `<h${token.depth} id="${id}">${inner}</h${token.depth}>\n`;
      },
      paragraph(token) {
        if (token.tokens.length === 1 && token.tokens[0].type === 'image') {
          return this.image(token.tokens[0]) + '\n';
        }
        if (ctx.inFaq && ctx.currentFaq && !ctx.currentFaq.answer) {
          ctx.currentFaq.answer = stripHtml(this.parser.parseInline(token.tokens))
            .replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
        }
        return false;
      },
      image(token) {
        const href = token.href;
        if (!new RegExp(`^${escapeRegExp(slug)}/[A-Za-z0-9][A-Za-z0-9._-]*$`).test(href)) {
          throw new Error(`${label}: figure paths must look like ${slug}/<file>: ${href}`);
        }
        if (!['.png', '.jpg', '.jpeg'].includes(extname(href).toLowerCase())) {
          throw new Error(`${label}: unsupported figure type: ${href}`);
        }
        const destRoot = `/images/writing/${slug}/${basename(href)}`;
        const lazy = ctx.images.length > 0;
        const { width, height } = ctx.imageSizes.get(href);
        ctx.images.push({ source: `articles/${href}`, dest: `public${destRoot}`, width });
        const caption = token.title ? `\n<figcaption>${esc(token.title)}</figcaption>` : '';
        const loading = lazy ? ' loading="lazy"' : '';
        const stem = basename(href, extname(href));
        const widths = figureVariantWidths(width);
        const srcset = widths.map((value) => `${destRoot.replace(basename(href), `${stem}-${value}.webp`)} ${value}w`).join(', ');
        return `<figure class="figure">\n<picture>\n<source type="image/webp" srcset="${srcset}" sizes="(max-width: 760px) calc(100vw - 40px), 720px" />\n<img src="${destRoot}" alt="${esc(token.text)}" width="${width}" height="${height}"${loading} decoding="async" />\n</picture>${caption}\n</figure>`;
      },
      link(token) {
        if (/^(?:javascript|data|vbscript|file):/i.test(token.href)) {
          throw new Error(`${label}: unsupported link protocol: ${token.href}`);
        }
        const external = /^https?:\/\//i.test(token.href);
        const inner = this.parser.parseInline(token.tokens);
        return `<a href="${esc(token.href)}"${external ? ' target="_blank" rel="noreferrer"' : ''}>${inner}</a>`;
      },
      table(token) {
        return `<div class="table-wrap" tabindex="0">${Renderer.prototype.table.call(this, token)}</div>\n<p class="table-hint">Scroll sideways to see all columns.</p>\n`;
      },
      code(token) {
        const info = (token.lang || '').trim().split(/\s+/)[0].toLowerCase();
        const text = token.text ?? '';
        if (!info || !hljs.getLanguage(info)) {
          return `<pre tabindex="0"><code>${esc(text)}</code></pre>\n`;
        }
        const highlighted = hljs.highlight(text, { language: info, ignoreIllegals: true }).value;
        const rendered = wrapCodeLines(highlighted) ?? highlighted;
        const label = info.charAt(0).toUpperCase() + info.slice(1);
        const runner = info === 'python' && /astar\(\s*grid_neighbours,\s*START,\s*GOAL,\s*manhattan\s*\)/.test(text)
          ? 'astar-trap'
          : '';
        const runButton = runner
          ? `<button type="button" class="code-run" aria-label="Run code example"><svg class="icon-play" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M8 5.5v13l11-6.5z"/></svg><span class="code-run-label">Run</span></button>`
          : '';
        return `<div class="code-block"${runner ? ` data-runner="${runner}"` : ''}>
<div class="code-bar">
<span class="code-lang"><span class="code-lang-icon" aria-hidden="true">&lt;/&gt;</span>${esc(label)}</span>
<span class="code-actions"><button type="button" class="code-copy" aria-label="Copy code" title="Copy code"><svg class="icon-copy" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="8" y="8" width="11" height="11" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg><svg class="icon-check" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m5 12 4 4L19 6"/></svg></button>${runButton}<span class="code-status sr-only" role="status" aria-live="polite"></span></span>
</div>
<pre tabindex="0"><code class="hljs language-${esc(info)}">${rendered}</code></pre>${runner ? '\n<div class="code-output" aria-live="polite" hidden></div>' : ''}
</div>
`;
      },
      html(token) {
        return esc(token.text);
      },
    },
  });

  // Display equations: $$ ... $$ blocks become static MathML via KaTeX at build time.
  // MathML needs no site JavaScript or inline styles, so it works under the site CSP
  // and keeps the equations readable to assistive technology.
  marked.use({
    extensions: [{
      name: 'mathBlock',
      level: 'block',
      start(src) {
        const index = src.indexOf('$$');
        return index < 0 ? undefined : index;
      },
      tokenizer(src) {
        const match = /^\$\$([\s\S]+?)\$\$[ \t]*(?:\n+|$)/.exec(src);
        if (!match) return undefined;
        return { type: 'mathBlock', raw: match[0], text: match[1].trim() };
      },
      renderer(token) {
        const html = katex.renderToString(token.text, {
          displayMode: true,
          output: 'mathml',
          throwOnError: true,
        });
        return `<div class="math-block" tabindex="0">${html}</div>\n`;
      },
    }],
  });

  // Resolve and measure every figure before rendering, so the <img> elements can carry width/height.
  ctx.imageSizes = new Map();
  const figureRefs = [...body.matchAll(/!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)].map((match) => match[1]);
  for (const href of figureRefs) {
    if (ctx.imageSizes.has(href)) continue;
    const bytes = await readFile(resolve(new URL('articles/', root).pathname, href)).catch(() => {
      throw new Error(`${label}: figure not found: articles/${href}`);
    });
    ctx.imageSizes.set(href, imageSize(bytes, `${label}: ${href}`));
  }

  const bodyHtml = marked.parse(body).trim().replace(/<pre>/g, '<pre tabindex="0">');
  const proseHtml = bodyHtml.replace(/<p class="table-hint">[^<]*<\/p>/g, '');
  const words = stripHtml(proseHtml).split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.round(words / WORDS_PER_MINUTE));
  const faq = ctx.faq.filter((item) => item.question && item.answer);

  return {
    kind: 'local',
    slug, title, description, date,
    updated: data.updated ?? date,
    tags: data.tags ?? [],
    bodyHtml, toc: ctx.toc, images: ctx.images, faq, words, minutes,
    assets: {
      css: await assetVersion(root, 'public/writing/article.css'),
      codeBlocks: await assetVersion(root, 'public/writing/code-blocks.js'),
      essay: await assetVersion(root, 'public/writing/essay.js'),
    },
    path: `public/writing/${slug}/index.html`,
    canonical: `${ORIGIN}/writing/${slug}/`,
  };
}

function renderArticlePage(article) {
  const titleTag = `${article.title} · ${AUTHOR}`;
  const image = article.images[0] ? `${ORIGIN}${article.images[0].dest.replace(/^public/, '')}` : `${ORIGIN}${OG_IMAGE}`;
  const published = `${article.date}T00:00:00+00:00`;
  const modified = `${article.updated}T00:00:00+00:00`;
  const graph = [{
    '@type': 'BlogPosting',
    '@id': `${article.canonical}#article`,
    headline: article.title,
    description: article.description,
    datePublished: published,
    dateModified: modified,
    inLanguage: 'en-GB',
    url: article.canonical,
    mainEntityOfPage: { '@type': 'WebPage', '@id': article.canonical },
    author: { '@type': 'Person', name: AUTHOR, url: `${ORIGIN}/` },
    publisher: { '@type': 'Person', name: AUTHOR, url: `${ORIGIN}/` },
    image,
    wordCount: article.words,
    timeRequired: `PT${article.minutes}M`,
    keywords: article.tags.join(', '),
    isPartOf: { '@type': 'WebSite', name: SITE_NAME, url: `${ORIGIN}/` },
  }];
  if (article.faq.length) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${article.canonical}#faq`,
      mainEntity: article.faq.map(({ question, answer }) => ({
        '@type': 'Question',
        name: question,
        acceptedAnswer: { '@type': 'Answer', text: answer },
      })),
    });
  }
  const jsonLd = { '@context': 'https://schema.org', '@graph': graph };
  const jsonLdBlock = jsonForScript(jsonLd).split('\n').map((line) => `    ${line}`).join('\n');
  const toc = article.toc
    .map(({ id, text }) => `            <li><a href="#${id}">${esc(text)}</a></li>`)
    .join('\n');
  const tagMeta = article.tags
    .map((tag) => `  <meta property="article:tag" content="${esc(tag)}" />`)
    .join('\n');

  return `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  <meta name="theme-color" content="#fafafa" media="(prefers-color-scheme: light)" />
  <meta name="theme-color" content="#111110" media="(prefers-color-scheme: dark)" />
  <meta name="author" content="${AUTHOR}" />
  <meta name="description" content="${esc(article.description)}" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <link rel="canonical" href="${article.canonical}" />
  <meta property="og:title" content="${esc(article.title)}" />
  <meta property="og:description" content="${esc(article.description)}" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="${SITE_NAME}" />
  <meta property="og:locale" content="en_GB" />
  <meta property="og:url" content="${article.canonical}" />
  <meta property="og:image" content="${ORIGIN}${OG_IMAGE}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="Portrait of Joshua Nwachinemere, AI Engineer, beside the words I build intelligent AI systems" />
  <meta property="article:published_time" content="${published}" />
  <meta property="article:modified_time" content="${modified}" />
  <meta property="article:author" content="${AUTHOR}" />
${tagMeta}
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(article.title)}" />
  <meta name="twitter:description" content="${esc(article.description)}" />
  <meta name="twitter:image" content="${ORIGIN}${OG_IMAGE}" />
  <meta name="twitter:image:alt" content="Portrait of Joshua Nwachinemere, AI Engineer, beside the words I build intelligent AI systems" />
  <link rel="icon" href="/favicon.svg?v=8" type="image/svg+xml" />
  <link rel="icon" href="/favicon.ico?v=2" sizes="32x32 48x48" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=2" sizes="180x180" />
  <link rel="manifest" href="/site.webmanifest" />
  <link rel="alternate" type="application/rss+xml" title="${WRITING_TITLE}" href="${ORIGIN}/feed.xml">
  <link rel="preload" href="/fonts/google-sans-var.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="/fonts/google-sans-ext-var.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="stylesheet" href="/writing/article.css?v=${article.assets.css}" />
  <script type="application/ld+json">
${jsonLdBlock}
  </script>
  <title>${esc(titleTag)}</title>
</head>
<body>
  <a class="skip-link" href="#main">Skip to main content</a>
  <span class="reading-progress" data-reading-progress aria-hidden="true"></span>
  <header class="site-head"><div class="wrap head-inner"><a class="brand" href="/"><span class="brand-mark" aria-hidden="true">JN</span>${AUTHOR}</a><a class="back" href="/writing/">All writing</a></div></header>

  <main id="main">
    <article class="essay">
      <header class="essay-head wrap">
        <p class="kicker">Essay · <time datetime="${article.date}">${formatLongDate(article.date)}</time></p>
        <h1>${esc(article.title)}</h1>
        <p class="lede">${esc(article.description)}</p>
        <p class="byline"><span>By ${AUTHOR}</span><span aria-hidden="true">·</span><span>${article.minutes} min read</span></p>
      </header>
      <div class="essay-grid wrap">
        <nav class="toc" aria-label="Contents">
          <p class="toc-title">Contents</p>
          <ol>
${toc}
          </ol>
        </nav>
        <div class="prose">
${article.bodyHtml}
        </div>
      </div>
    </article>

    <aside class="essay-foot wrap" aria-label="About the author">
      <div class="foot-card">
        <div>
          <p class="kicker">Written by</p>
          <h2>${AUTHOR}</h2>
          <p>AI Engineer in the UK, building Python systems for retrieval, context and evaluation.</p>
        </div>
        <p class="foot-actions"><a class="button button--primary" href="/#contact">Get in touch</a><a class="button" href="/writing/">More writing</a></p>
      </div>
    </aside>
  </main>

  <footer class="site-foot"><div class="wrap foot-inner"><p>© 2026 ${AUTHOR}</p><p><a href="/">joshuanwachinemere.dev</a></p></div></footer>
  <script src="/writing/code-blocks.js?v=${article.assets.codeBlocks}" defer></script>
  <script src="/writing/essay.js?v=${article.assets.essay}" defer></script>
</body>
</html>
`;
}

function renderWritingIndex(entries, { cssVersion, figureCss, figureJs, titleJs }) {
  const rows = entries.map((entry, index) => {
    const number = String(index + 1).padStart(2, '0');
    const local = entry.kind === 'local';
    const href = local ? `/writing/${entry.slug}/` : entry.url;
    const meta = local ? `Essay · ${formatMonth(entry.date)}` : `${entry.source} · ${formatMonth(entry.date)}`;
    const description = local && entry.description
      ? `\n            <span class="writing-index-desc">${esc(entry.description)}</span>`
      : '';
    const attrs = local ? '' : ' target="_blank" rel="noreferrer"';
    const rowArrow = `<span class="writing-index-arrow" aria-hidden="true">${LINK_ARROW}</span>`;
    return `        <li>
          <a class="writing-index-row" href="${esc(href)}"${attrs}>
            <span class="writing-index-num">${number}</span>
            <span class="writing-index-main">
            <span class="writing-index-title">${esc(entry.title)}</span>${description}
            </span>
            <span class="writing-index-meta">${esc(meta)}${rowArrow}</span>
          </a>
        </li>`;
  }).join('\n');
  const canonical = `${ORIGIN}/writing/`;
  const description = WRITING_DESCRIPTION;
  const count = entries.length;
  return `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  <meta name="theme-color" content="#fafafa" media="(prefers-color-scheme: light)" />
  <meta name="theme-color" content="#111110" media="(prefers-color-scheme: dark)" />
  <meta name="author" content="${AUTHOR}" />
  <meta name="description" content="${esc(description)}" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <link rel="canonical" href="${canonical}" />
  <meta property="og:title" content="Writing · ${AUTHOR}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="${SITE_NAME}" />
  <meta property="og:locale" content="en_GB" />
  <meta property="og:url" content="${canonical}" />
  <meta property="og:image" content="${ORIGIN}${OG_IMAGE}" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta property="og:image:alt" content="Portrait of Joshua Nwachinemere, AI Engineer, beside the words I build intelligent AI systems" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="Writing · ${AUTHOR}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${ORIGIN}${OG_IMAGE}" />
  <meta name="twitter:image:alt" content="Portrait of Joshua Nwachinemere, AI Engineer, beside the words I build intelligent AI systems" />
  <link rel="icon" href="/favicon.svg?v=8" type="image/svg+xml" />
  <link rel="icon" href="/favicon.ico?v=2" sizes="32x32 48x48" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=2" sizes="180x180" />
  <link rel="manifest" href="/site.webmanifest" />
  <link rel="alternate" type="application/rss+xml" title="${WRITING_TITLE}" href="${ORIGIN}/feed.xml">
  <link rel="preload" href="/fonts/google-sans-var.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="/fonts/google-sans-ext-var.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="stylesheet" href="/writing/article.css?v=${cssVersion}" />
  <link rel="stylesheet" href="/writing/writing-figure.css?v=${figureCss}" />
  <script src="/writing/writing-title.js?v=${titleJs}" defer></script>
  <script src="/writing/writing-figure.js?v=${figureJs}" defer></script>
  <title>Writing · ${AUTHOR}</title>
</head>
<body>
  <a class="skip-link" href="#main">Skip to main content</a>
  <header class="site-head"><div class="wrap head-inner"><a class="brand" href="/"><span class="brand-mark" aria-hidden="true">JN</span>${AUTHOR}</a><a class="back" href="/">Home</a></div></header>

  <main id="main">
    <article class="writing-index">
      <header class="essay-head writing-head wrap">
        <p class="kicker">Articles &amp; essays</p>
        <h1 data-writing-title><span class="title-text">Writing</span></h1>
        <p class="lede">Essays on footfall forecasting, pathfinding and search, expert systems and agents, neural networks, retrieval, agent memory, tool contracts and voice state.</p>
        <figure class="writing-figure" data-writing-figure>
          <canvas aria-hidden="true"></canvas>
          <figcaption><span data-figure-caption></span></figcaption>
        </figure>
      </header>
      <div class="wrap">
        <p class="writing-index-count">${count} pieces · newest first</p>
        <ol class="writing-index-list" aria-label="All writing">
${rows}
        </ol>
      </div>
    </article>
  </main>

  <footer class="site-foot"><div class="wrap foot-inner"><p>© 2026 ${AUTHOR}</p><p><a href="/">joshuanwachinemere.dev</a></p></div></footer>
</body>
</html>
`;
}

function writingRow(entry, index) {
  const number = String(index + 1).padStart(2, '0');
  const arrow = `<span class="row-arrow" aria-hidden="true">${LINK_ARROW}</span>`;
  if (entry.kind === 'local') {
    return `<a class="writing-item writing-row" href="%BASE_URL%writing/${entry.slug}/"><span>${number}</span><span><strong>${esc(entry.title)}</strong><small>Essay · ${formatMonth(entry.date)}</small></span>${arrow}</a>`;
  }
  return `<a class="writing-item writing-row" href="${esc(entry.url)}" target="_blank" rel="noreferrer"><span>${number}</span><span><strong>${esc(entry.title)}</strong><small>${esc(entry.source)} · ${formatMonth(entry.date)}</small></span>${arrow}</a>`;
}

function updateWritingList(html, entries) {
  if (!html.includes(WRITING_START) || !html.includes(WRITING_END)) {
    throw new Error('index.html: missing the writing:start / writing:end markers');
  }
  const indent = '              ';
  const block = [WRITING_START, ...entries.map((entry, index) => `${indent}${writingRow(entry, index)}`), `${indent}${WRITING_END}`].join('\n');
  const pattern = new RegExp(`${escapeRegExp(WRITING_START)}[\\s\\S]*?${escapeRegExp(WRITING_END)}`);
  let updated = html.replace(pattern, () => block);
  const hero = /(<p class="hero-note">[\s\S]*?<b>)\d+(<\/b> essays)/;
  if (!hero.test(updated)) throw new Error('index.html: could not find the hero essay count');
  updated = updated.replace(hero, (_, before, after) => `${before}${entries.length}${after}`);
  return updated;
}

function updateSitemap(xml, articles) {
  if (!xml.includes(WRITING_START) || !xml.includes(WRITING_END)) {
    throw new Error('public/sitemap.xml: missing the writing:start / writing:end markers');
  }
  const urls = articles.map((article) => {
    const image = article.images[0]
      ? `    <image:image>\n      <image:loc>${ORIGIN}${article.images[0].dest.replace(/^public/, '')}</image:loc>\n    </image:image>\n`
      : '';
    return [
      '  <url>',
      `    <loc>${article.canonical}</loc>`,
      `    <lastmod>${article.updated}</lastmod>`,
      '    <changefreq>monthly</changefreq>',
      '    <priority>0.7</priority>',
      image.trimEnd(),
      '  </url>',
    ].filter((line) => line !== '').join('\n');
  }).join('\n');
  const block = ['  ' + WRITING_START, urls, '  ' + WRITING_END].filter((part) => part !== '').join('\n');
  const pattern = new RegExp(`  ${escapeRegExp(WRITING_START)}[\\s\\S]*?  ${escapeRegExp(WRITING_END)}`);
  return xml.replace(pattern, () => block);
}

function updateCsp(headers, htmlDocuments) {
  const hashes = new Set();
  for (const html of htmlDocuments) {
    for (const script of inlineScripts(html)) hashes.add(scriptHash(script));
  }
  if (!/script-src [^;]*/.test(headers)) throw new Error('public/_headers: Content-Security-Policy has no script-src directive');
  const directive = ['script-src', "'self'", ...[...hashes].sort().map((hash) => `'sha256-${hash}'`)].join(' ');
  return headers.replace(/script-src [^;]*/, () => directive);
}

export async function verifyFigureVariants(article, image, manifest, root) {
  const key = image.source.replace(/^articles\//, '');
  const record = manifest[key];
  if (!record) {
    throw new Error(`${article.slug}: ${key} is missing from ${FIGURE_MANIFEST}; run npm run build:assets`);
  }
  const sourceBytes = await readFile(new URL(image.source, root));
  if (bytesHash(sourceBytes) !== record.source_sha256) {
    throw new Error(`${article.slug}: responsive WebP variants for ${key} are stale; run npm run build:assets`);
  }
  const expectedWidths = figureVariantWidths(image.width);
  const recordedWidths = Object.keys(record.variants ?? {}).map(Number).sort((a, b) => a - b);
  if (expectedWidths.join(',') !== recordedWidths.join(',')) {
    throw new Error(`${article.slug}: ${key} has unexpected variant widths in ${FIGURE_MANIFEST}; run npm run build:assets`);
  }
  const destDir = dirname(image.dest).replace(/^public/, '');
  const stem = basename(image.source, extname(image.source));
  for (const width of expectedWidths) {
    const expectedPath = `${destDir}/${stem}-${width}.webp`;
    const variant = record.variants?.[String(width)];
    if (!variant || variant.path !== expectedPath) {
      throw new Error(`${article.slug}: ${expectedPath} is not recorded in ${FIGURE_MANIFEST}; run npm run build:assets`);
    }
    const variantBytes = await readFile(new URL(`public${variant.path}`, root)).catch(() => null);
    if (!variantBytes) {
      throw new Error(`${article.slug}: missing responsive WebP variant ${variant.path}; run npm run build:assets`);
    }
    if (bytesHash(variantBytes) !== variant.sha256) {
      throw new Error(`${article.slug}: responsive WebP variant ${variant.path} does not match its recorded source; run npm run build:assets`);
    }
  }
  return sourceBytes;
}

export async function buildArticles(root = ROOT) {
  const files = await readdir(new URL('articles/', root));
  const articles = [];
  for (const file of files.filter((name) => name.endsWith('.md')).sort()) {
    const article = await readArticle(file, root);
    if (article) articles.push(article);
  }
  articles.sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug));
  for (const article of articles) {
    if (articles.filter((other) => other.slug === article.slug).length > 1) {
      throw new Error(`articles/: duplicate slug: ${article.slug}`);
    }
  }

  const external = JSON.parse(await readFile(new URL(EXTERNAL_PATH, root), 'utf8'));
  if (!Array.isArray(external)) throw new Error(`${EXTERNAL_PATH}: expected an array`);
  for (const entry of external) {
    if (!entry.title || !entry.url || !entry.source || !/^\d{4}-\d{2}(?:-\d{2})?$/.test(entry.date ?? '')) {
      throw new Error(`${EXTERNAL_PATH}: every entry needs title, url, source and a YYYY-MM or YYYY-MM-DD date`);
    }
    if (!/^https?:\/\//i.test(entry.url)) throw new Error(`${EXTERNAL_PATH}: url must be http(s): ${entry.url}`);
  }
  const entries = [
    ...articles.map((article) => ({ kind: 'local', slug: article.slug, title: article.title, date: article.date, description: article.description })),
    ...external.map((entry) => ({ kind: 'external', ...entry })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const figureManifest = JSON.parse(await readFile(new URL(FIGURE_MANIFEST, root), 'utf8').catch(() => {
    throw new Error(`${FIGURE_MANIFEST}: cannot read the figure variant manifest; run npm run build:assets`);
  }));
  const outputs = [];
  for (const article of articles) {
    outputs.push({ path: article.path, contents: renderArticlePage(article) });
    for (const image of article.images) {
      outputs.push({
        path: image.dest,
        contents: await verifyFigureVariants(article, image, figureManifest, root),
        copyFrom: image.source,
      });
    }
  }
  outputs.push({
    path: 'public/writing/index.html',
    contents: renderWritingIndex(entries, {
      cssVersion: await assetVersion(root, 'public/writing/article.css'),
      figureCss: await assetVersion(root, 'public/writing/writing-figure.css'),
      titleJs: await assetVersion(root, 'public/writing/writing-title.js'),
      figureJs: await assetVersion(root, 'public/writing/writing-figure.js'),
    }),
  });
  outputs.push({
    path: FEED_PATH,
    contents: renderFeed(articles),
  });

  const indexHtml = await readFile(new URL(INDEX_PATH, root), 'utf8');
  const aboutHtml = await readFile(new URL('public/about/index.html', root), 'utf8');
  const updatedIndex = updateWritingList(indexHtml, entries);
  const updatedSitemap = updateSitemap(await readFile(new URL(SITEMAP_PATH, root), 'utf8'), articles);
  const updatedHeaders = updateCsp(
    await readFile(new URL(HEADERS_PATH, root), 'utf8'),
    [updatedIndex, aboutHtml, ...outputs.filter((output) => output.path.endsWith('.html')).map((output) => output.contents)],
  );

  outputs.push(
    { path: INDEX_PATH, contents: updatedIndex },
    { path: SITEMAP_PATH, contents: updatedSitemap },
    { path: HEADERS_PATH, contents: updatedHeaders },
  );
  return { articles, entries, outputs };
}

async function currentContents(path) {
  return readFile(path).catch((error) => (error.code === 'ENOENT' ? null : Promise.reject(error)));
}

const same = (current, expected) => current !== null
  && (Buffer.isBuffer(expected) ? Buffer.compare(current, expected) === 0 : current.toString('utf8') === expected);

const isMain = process.argv[1] && new URL(`file://${resolve(process.argv[1])}`).href === import.meta.url;
if (isMain) {
  const { articles, entries, outputs } = await buildArticles();
  const root = fileURLToPath(ROOT);
  if (process.argv.includes('--check')) {
    const stale = [];
    for (const output of outputs) {
      if (!same(await currentContents(resolve(root, output.path)), output.contents)) stale.push(output.path);
    }
    if (stale.length) {
      console.error(`Out of date: ${stale.join(', ')}\nRun: npm run build:articles`);
      process.exit(1);
    }
    console.log(`[articles] ${articles.length} article page(s) and generated files are current`);
  } else {
    let written = 0;
    for (const output of outputs) {
      const target = resolve(root, output.path);
      if (same(await currentContents(target), output.contents)) continue;
      await mkdir(dirname(target), { recursive: true });
      await writeFile(target, output.contents);
      written += 1;
    }
    console.log(`[articles] ${articles.length} article page(s), ${entries.length} writing entries, ${written} file(s) updated`);
  }
}
