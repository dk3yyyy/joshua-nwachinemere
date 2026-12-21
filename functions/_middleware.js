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

export async function onRequest(context) {
  const url = new URL(context.request.url);

  if (url.hostname === PRODUCTION_HOST || url.hostname === WWW_HOST) {
    return Response.redirect(CANONICAL_ORIGIN + url.pathname + url.search, 301);
  }

  const response = await context.next();
  if (url.pathname.startsWith('/api/')) return response;

  const headers = new Headers(response.headers);
  headers.set('Cross-Origin-Resource-Policy', 'cross-origin');
  return new Response(NO_BODY_STATUS.has(response.status) ? null : response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
