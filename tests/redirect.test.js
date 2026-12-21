import assert from 'node:assert/strict';
import test from 'node:test';

const { onRequest } = await import('../functions/_middleware.js');

const passthrough = () => new Response('page', { status: 200 });

test('the pages.dev host redirects to the custom domain permanently', async () => {
  const response = await onRequest({
    request: new Request('https://joshua-nwachinemere.pages.dev/'),
    next: passthrough,
  });
  assert.equal(response.status, 301);
  assert.equal(response.headers.get('location'), 'https://joshuanwachinemere.dev/');
});

test('the redirect keeps the path and query string', async () => {
  const response = await onRequest({
    request: new Request('https://joshua-nwachinemere.pages.dev/work?from=bookmark&x=1'),
    next: passthrough,
  });
  assert.equal(response.headers.get('location'), 'https://joshuanwachinemere.dev/work?from=bookmark&x=1');
});

test('the www host redirects to the apex domain permanently', async () => {
  const response = await onRequest({
    request: new Request('https://www.joshuanwachinemere.dev/evaluation/?ref=profile'),
    next: passthrough,
  });
  assert.equal(response.status, 301);
  assert.equal(response.headers.get('location'), 'https://joshuanwachinemere.dev/evaluation/?ref=profile');
});

test('the custom domain is served, not redirected', async () => {
  const response = await onRequest({
    request: new Request('https://joshuanwachinemere.dev/work'),
    next: passthrough,
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('location'), null);
});

test('preview deployments still serve their own build', async () => {
  for (const host of [
    'a33d2f3b.joshua-nwachinemere.pages.dev',
    'hero-pipeline.joshua-nwachinemere.pages.dev',
  ]) {
    const response = await onRequest({
      request: new Request(`https://${host}/`),
      next: passthrough,
    });
    assert.equal(response.status, 200, host);
    assert.equal(response.headers.get('location'), null, host);
  }
});

test('the assistant endpoint is untouched', async () => {
  const apiResponse = () => new Response('{}', {
    status: 200,
    headers: { 'cross-origin-resource-policy': 'same-origin', 'content-type': 'application/json' },
  });
  const response = await onRequest({
    request: new Request('https://joshuanwachinemere.dev/api/ask', { method: 'POST', body: '{}' }),
    next: apiResponse,
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cross-origin-resource-policy'), 'same-origin');
});

test('static assets stay embeddable cross-origin, even when the edge cache returns an older policy', async () => {
  const staleAsset = () => new Response('png-bytes', {
    status: 200,
    headers: {
      'content-type': 'image/png',
      'cache-control': 'public, max-age=604800',
      'cross-origin-resource-policy': 'same-origin',
    },
  });
  for (const path of [
    '/images/writing/how-neural-networks-learned-to-change-the-world/01-where-neural-networks-fit.png',
    '/og-card-v14.png',
    '/writing/how-neural-networks-learned-to-change-the-world/',
  ]) {
    const response = await onRequest({
      request: new Request(`https://joshuanwachinemere.dev${path}`),
      next: staleAsset,
    });
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get('cross-origin-resource-policy'), 'cross-origin', path);
    assert.equal(response.headers.get('cache-control'), 'public, max-age=604800', path);
    assert.equal(await response.text(), 'png-bytes', path);
  }
});

test('not-modified static responses keep an empty body', async () => {
  const notModified = () => new Response(null, {
    status: 304,
    headers: { etag: '"abc"', 'cross-origin-resource-policy': 'same-origin' },
  });
  const response = await onRequest({
    request: new Request('https://joshuanwachinemere.dev/images/writing/x/01.png'),
    next: notModified,
  });
  assert.equal(response.status, 304);
  assert.equal(response.headers.get('cross-origin-resource-policy'), 'cross-origin');
  assert.equal(response.headers.get('etag'), '"abc"');
  assert.equal(response.body, null);
});
