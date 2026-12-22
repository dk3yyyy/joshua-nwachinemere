#!/usr/bin/env node
/**
 * Builds a Markdown representation of every HTML page into dist/md/.
 *
 * `functions/_middleware.js` serves these files when an agent sends
 * `Accept: text/markdown`. Each file follows the same shape as Cloudflare's
 * Markdown for Agents output: YAML frontmatter from the page's meta tags, the
 * main content as Markdown, then the page's JSON-LD in a fenced block.
 */
import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { NodeHtmlMarkdown } from 'node-html-markdown';
import { parse } from 'node-html-parser';

const DEFAULT_ORIGIN = 'https://joshua-nwachinemere.pages.dev';
const SKIPPED_FILES = new Set(['404.html']);
const REMOVED_SELECTORS = [
  'script',
  'style',
  'noscript',
  'svg',
  'button',
  'form',
  'nav',
  '.table-hint',
  'template',
  'iframe',
  'canvas',
  'video',
  'audio',
  '[aria-hidden="true"]',
  '[hidden]',
];

const nhm = new NodeHtmlMarkdown({
  bulletMarker: '-',
  emDelimiter: '_',
  strongDelimiter: '**',
  codeBlockStyle: 'fenced',
  maxConsecutiveNewlines: 2,
});

function metaContent(doc, selector) {
  const node = doc.querySelector(selector);
  return node?.getAttribute('content')?.trim() || '';
}

function resolveUrl(value, base) {
  const trimmed = value.trim();
  if (!trimmed) return value;
  try {
    return new URL(trimmed, base).href;
  } catch {
    return value;
  }
}

function frontmatterBlock(title, description, image) {
  const lines = [];
  if (title) lines.push(`title: ${JSON.stringify(title)}`);
  if (description) lines.push(`description: ${JSON.stringify(description)}`);
  if (image) lines.push(`image: ${JSON.stringify(image)}`);
  return lines.length ? `---\n${lines.join('\n')}\n---\n\n` : '';
}

/**
 * Convert one built HTML page to Markdown. Exported so tests can exercise it
 * without running a full build.
 */
export function pageToMarkdown(html, pageUrl = `${DEFAULT_ORIGIN}/`) {
  const doc = parse(html, { comment: false });

  const title =
    metaContent(doc, 'meta[name="title"]') ||
    metaContent(doc, 'meta[property="og:title"]') ||
    doc.querySelector('title')?.textContent.trim() ||
    '';
  const description =
    metaContent(doc, 'meta[name="description"]') ||
    metaContent(doc, 'meta[property="og:description"]');
  const image = metaContent(doc, 'meta[property="og:image"]');
  try {
    const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href');
    if (canonical) pageUrl = canonical;
  } catch {
    // Keep the supplied page URL.
  }

  const jsonLd = doc
    .querySelectorAll('script[type="application/ld+json"]')
    .map((node) => node.textContent.trim())
    .filter(Boolean)
    .join('\n');

  const root = doc.querySelector('main') || doc.querySelector('article') || doc.querySelector('body');
  if (!root) throw new Error(`No content root found in ${pageUrl}`);

  for (const selector of REMOVED_SELECTORS) {
    for (const node of root.querySelectorAll(selector)) node.remove();
  }

  for (const link of root.querySelectorAll('a[href]')) {
    link.setAttribute('href', resolveUrl(link.getAttribute('href'), pageUrl));
  }
  for (const imageNode of root.querySelectorAll('img[src]')) {
    imageNode.setAttribute('src', resolveUrl(imageNode.getAttribute('src'), pageUrl));
    imageNode.removeAttribute('srcset');
  }

  const body = nhm
    .translate(root.innerHTML)
    // node-html-markdown percent-encodes underscores in hrefs to protect them
    // from Markdown emphasis rules. Restore them in link destinations; the
    // pages do not contain literal %5F sequences elsewhere.
    .replace(/(\]\()([^\s)]+)(\))/g, (match, open, url, close) => open + url.replaceAll('%5F', '_') + close)
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  const sections = [frontmatterBlock(title, description, image) + body];
  if (jsonLd) sections.push('```json\n' + jsonLd + '\n```');
  return sections.join('\n\n').trimEnd() + '\n';
}

/** Where dist/md/ gets the Markdown copy for a dist-relative HTML path. */
export function markdownRelativePath(htmlRelativePath) {
  const normalized = htmlRelativePath.split(sep).join('/');
  if (normalized === 'index.html') return 'index.md';
  if (normalized.endsWith('/index.html')) return normalized.slice(0, -'index.html'.length) + 'index.md';
  return normalized.slice(0, -'.html'.length) + '.md';
}

function isSkipped(relativePath) {
  if (SKIPPED_FILES.has(relativePath)) return true;
  return /^google[a-z0-9]+\.html$/i.test(basename(relativePath));
}

async function collectHtml(directory) {
  const entries = await readdir(directory);
  const files = [];
  for (const entry of entries) {
    const full = join(directory, entry);
    const info = await stat(full);
    if (info.isDirectory()) files.push(...await collectHtml(full));
    else if (entry.endsWith('.html')) files.push(full);
  }
  return files;
}

async function main() {
  const outputDirectory = resolve(process.env.PAGES_OUTPUT_DIR || 'dist');
  const markdownDirectory = join(outputDirectory, 'md');
  const origin = (process.env.SITE_ORIGIN?.trim() || DEFAULT_ORIGIN).replace(/\/+$/, '');

  await rm(markdownDirectory, { recursive: true, force: true });
  await mkdir(markdownDirectory, { recursive: true });

  const written = [];
  for (const htmlPath of await collectHtml(outputDirectory)) {
    const htmlRelative = relative(outputDirectory, htmlPath);
    if (isSkipped(htmlRelative) || htmlRelative.startsWith(`md${sep}`)) continue;
    const markdownRelative = markdownRelativePath(htmlRelative);
    const pagePath = '/' + htmlRelative.split(sep).join('/').replace(/index\.html$/, '');
    const markdown = pageToMarkdown(await readFile(htmlPath, 'utf8'), new URL(pagePath, origin).href);
    const target = join(markdownDirectory, markdownRelative);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, markdown);
    written.push(markdownRelative);
  }

  console.log(`[markdown] wrote ${written.length} page(s) to dist/md: ${written.sort().join(', ')}`);
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  await main();
}
