// Send the project's pages.dev host to the custom domain, permanently.
//
// Only the exact production host is redirected. Preview deployments live on
// <hash>.joshua-nwachinemere.pages.dev and <branch>.joshua-nwachinemere.pages.dev,
// and those must keep serving the build under review rather than bouncing to
// production.

const PRODUCTION_HOST = 'joshua-nwachinemere.pages.dev';
const WWW_HOST = 'www.joshuanwachinemere.dev';
const CANONICAL_ORIGIN = 'https://joshuanwachinemere.dev';

export async function onRequest(context) {
  const url = new URL(context.request.url);

  if (url.hostname === PRODUCTION_HOST || url.hostname === WWW_HOST) {
    return Response.redirect(CANONICAL_ORIGIN + url.pathname + url.search, 301);
  }

  return context.next();
}
