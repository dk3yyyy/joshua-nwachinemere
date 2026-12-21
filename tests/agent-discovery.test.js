import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile, stat } from 'node:fs/promises';

const headers = await readFile(new URL('../public/_headers', import.meta.url), 'utf8');
const catalog = await readFile(new URL('../public/.well-known/api-catalog', import.meta.url), 'utf8');
const openapi = await readFile(new URL('../public/api/openapi.json', import.meta.url), 'utf8');

const { onRequest } = await import('../functions/_middleware.js');

const ORIGIN = 'https://joshua-nwachinemere.pages.dev';
const LINK_VALUE = '</.well-known/api-catalog>; rel="api-catalog", </api/openapi.json>; rel="service-desc"';

function block(path) {
  const match = headers.match(new RegExp(`^${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\n((?:  .+\\n?)+)`, 'm'));
  assert.ok(match, `Missing _headers block for ${path}`);
  return match[1];
}

test('the homepage advertises its machine-readable resources with Link', () => {
  for (const path of ['/', '/index.html', '/md/index.md']) {
    assert.match(block(path), new RegExp(`^  Link: ${LINK_VALUE.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'm'), path);
  }
});

test('the api catalog is valid linkset JSON and points at the API description', async () => {
  assert.match(block('/.well-known/api-catalog'), /^  Content-Type: application\/linkset\+json; profile="https:\/\/www\.rfc-editor\.org\/info\/rfc9727"$/m);
  const document = JSON.parse(catalog);
  assert.ok(Array.isArray(document.linkset));
  const entry = document.linkset.find((item) => item.anchor === `${ORIGIN}/api/ask`);
  assert.ok(entry, 'linkset entry for /api/ask');
  const description = entry['service-desc']?.[0];
  assert.equal(description?.href, `${ORIGIN}/api/openapi.json`);
  assert.ok(description?.type);

  const openapiPath = new URL(description.href).pathname;
  const publicPath = openapiPath.replace(/^\//, '');
  assert.ok((await stat(new URL(`../public/${publicPath}`, import.meta.url))).isFile());
});

test('the OpenAPI description matches the ask endpoint', () => {
  const document = JSON.parse(openapi);
  assert.match(document.openapi, /^3\./);
  assert.equal(document.servers?.[0]?.url, ORIGIN);
  const path = document.paths?.['/api/ask'];
  assert.ok(path?.post);
  const { requestBody, responses } = path.post;
  const question = requestBody.content['application/json'].schema.properties.question;
  assert.equal(question.maxLength, 500);
  for (const status of ['200', '400', '413', '415', '429', '503']) {
    assert.ok(responses[status], `response ${status}`);
  }
  assert.deepEqual(responses['200'].content['application/json'].schema, { $ref: '#/components/schemas/Answer' });
  assert.ok(document.components.schemas.Answer.required.includes('citations'));
  assert.ok(path.get.responses['405']);
});

test('Link headers on HTML responses survive the middleware', async () => {
  const response = await onRequest({
    request: new Request('https://joshuanwachinemere.dev/', { headers: { accept: 'text/html' } }),
    env: {},
    next: () => new Response('<!doctype html>', {
      status: 200,
      headers: { 'content-type': 'text/html; charset=utf-8', link: LINK_VALUE },
    }),
  });
  assert.equal(response.headers.get('link'), LINK_VALUE);
  assert.equal(response.headers.get('vary'), 'Accept');
});
