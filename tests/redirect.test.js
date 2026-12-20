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
  const response = await onRequest({
    request: new Request('https://joshuanwachinemere.dev/api/ask', { method: 'POST', body: '{}' }),
    next: passthrough,
  });
  assert.equal(response.status, 200);
});
