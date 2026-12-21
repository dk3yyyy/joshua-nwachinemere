// Send the project's pages.dev host to the custom domain, permanently.
//
// Only the exact production host is redirected. Preview deployments live on
// <hash>.joshua-nwachinemere.pages.dev and <branch>.joshua-nwachinemere.pages.dev,
// and those must keep serving the build under review rather than bouncing to
// production.

const PRODUCTION_HOST = 'joshua-nwachinemere.pages.dev';
const WWW_HOST = 'www.joshuanwachinemere.dev';
const CANONICAL_ORIGIN = 'https://joshuanwachinemere.dev';

// Static assets are hotlinked by the cross-posted copies of the essays (Hashnode,
// dev.to, Medium), so browsers must be allowed to load them cross-origin.
// public/_headers sets Cross-Origin-Resource-Policy: cross-origin for new
// responses; mirroring it here also covers assets still served from an older
// edge-cache entry. The assistant API keeps its own same-origin policy.
const NO_BODY_STATUS = new Set([101, 204, 205, 304]);
const MARKDOWN_TYPE = 'text/markdown';
const HTML_TYPES = new Set(['text/html', 'application/xhtml+xml']);

function mergeVary(value, token) {
  const parts = (value || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.includes('*')) return '*';
  if (!parts.some((part) => part.toLowerCase() === token.toLowerCase())) parts.push(token);
  return parts.join(', ');
}

function markdownPreference(accept) {
  if (!accept) return 0;
  let markdownQ = 0;
  let htmlQ = 0;
  for (const part of accept.split(',')) {
    const [rawType, ...params] = part.split(';');
    const type = rawType.trim().toLowerCase();
    if (!type) continue;
    let q = 1;
    for (const param of params) {
      const match = /^q\s*=\s*([0-9.]+)$/i.exec(param.trim());
      if (match) q = Number(match[1]);
    }
    if (!Number.isFinite(q)) q = 0;
    if (type === MARKDOWN_TYPE) markdownQ = Math.max(markdownQ, q);
    else if (HTML_TYPES.has(type)) htmlQ = Math.max(htmlQ, q);
  }
  return markdownQ > 0 && markdownQ >= htmlQ ? markdownQ : 0;
}

// Candidate asset paths for the Markdown copy of an HTML route. Routes with an
// extension other than .html (images, XML, JSON) never get a Markdown variant.
function markdownCandidates(pathname) {
  if (pathname.startsWith('/md/')) return [];
  if (pathname.endsWith('.html')) return [`/md${pathname.slice(0, -5)}.md`];
  if (pathname.endsWith('/')) {
    const candidates = [`/md${pathname}index.md`];
    if (pathname !== '/') candidates.push(`/md${pathname.slice(0, -1)}.md`);
    return candidates;
  }
  if (/\.[a-z0-9]+$/i.test(pathname)) return [];
  return [`/md${pathname}/index.md`, `/md${pathname}.md`];
}

async function serveMarkdown(context, url) {
  const assets = context.env?.ASSETS;
  if (!assets || typeof assets.fetch !== 'function') return null;
  for (const candidate of markdownCandidates(url.pathname)) {
    const asset = await assets.fetch(new Request(new URL(candidate, url.origin)));
    if (!asset.ok) continue;
    const text = await asset.text();
    const headers = new Headers(asset.headers);
    headers.set('content-type', 'text/markdown; charset=utf-8');
    headers.set('vary', mergeVary(headers.get('vary'), 'Accept'));
    headers.set('cross-origin-resource-policy', 'cross-origin');
    headers.set('x-markdown-tokens', String(Math.floor(new TextEncoder().encode(text).length / 4)));
    headers.delete('content-length');
    headers.delete('content-encoding');
    headers.delete('etag');
    headers.delete('last-modified');
    return new Response(context.request.method === 'HEAD' ? null : text, { status: 200, headers });
  }
  return null;
}

export async function onRequest(context) {
  const url = new URL(context.request.url);

  if (url.hostname === PRODUCTION_HOST || url.hostname === WWW_HOST) {
    return Response.redirect(CANONICAL_ORIGIN + url.pathname + url.search, 301);
  }
  if (url.pathname.startsWith('/api/')) return context.next();
  // The Markdown copies are internal assets for Accept negotiation, not pages.
  // Blocking direct requests keeps them out of search results and stops a
  // markdown request for /md/... from trying to negotiate another copy.
  if (url.pathname.startsWith('/md/')) {
    return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } });
  }

  const method = context.request.method;
  if ((method === 'GET' || method === 'HEAD') && markdownPreference(context.request.headers.get('accept'))) {
    const markdown = await serveMarkdown(context, url);
    if (markdown) return markdown;
  }

  const response = await context.next();
  const headers = new Headers(response.headers);
  headers.set('Cross-Origin-Resource-Policy', 'cross-origin');
  if (/^text\/html\b/i.test(headers.get('content-type') || '')) {
    headers.set('Vary', mergeVary(headers.get('Vary'), 'Accept'));
  }
  return new Response(NO_BODY_STATUS.has(response.status) ? null : response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
