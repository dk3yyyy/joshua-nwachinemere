import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile, stat } from 'node:fs/promises';

import { onRequestGet, onRequestPost } from '../functions/mcp.js';

const card = JSON.parse(await readFile(new URL('../public/.well-known/mcp/server-card.json', import.meta.url), 'utf8'));
const headers = await readFile(new URL('../public/_headers', import.meta.url), 'utf8');

function rpc(method, params, id = 1) {
  const message = { jsonrpc: '2.0', method };
  if (params !== undefined) message.params = params;
  if (id !== undefined) message.id = id;
  return new Request('https://joshuanwachinemere.dev/mcp', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(message),
  });
}

test('the MCP server card describes the live endpoint and tools capability', async () => {
  assert.equal(card.serverInfo.name, 'joshuanwachinemere.dev portfolio');
  assert.match(card.serverInfo.version, /^\d+\.\d+\.\d+$/);
  assert.equal(card.transport.type, 'streamable-http');
  assert.match(card.transport.endpoint, /^https:\/\/[^/]+\/mcp$/);
  assert.deepEqual(card.capabilities, { tools: {} });
  assert.ok(card.description.length > 20);
  assert.ok((await stat(new URL('../functions/mcp.js', import.meta.url))).isFile());
  assert.match(headers, /^\/\.well-known\/mcp\/server-card\.json\n  Cache-Control: public, max-age=3600$/m);
});

test('initialize returns protocol version, tools capability and server info', async () => {
  const response = await onRequestPost({
    request: rpc('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'test', version: '1.0.0' },
    }),
    env: {},
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.jsonrpc, '2.0');
  assert.equal(body.id, 1);
  assert.equal(body.result.protocolVersion, '2025-06-18');
  assert.deepEqual(body.result.capabilities, { tools: {} });
  assert.deepEqual(body.result.serverInfo, card.serverInfo);
});

test('notifications return 202 without a body', async () => {
  const request = new Request('https://joshuanwachinemere.dev/mcp', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }),
  });
  const response = await onRequestPost({ request, env: {} });
  assert.equal(response.status, 202);
  assert.equal(await response.text(), '');
});

test('tools/list exposes ask_portfolio with its input schema', async () => {
  const response = await onRequestPost({ request: rpc('tools/list'), env: {} });
  assert.equal(response.status, 200);
  const { result } = await response.json();
  assert.equal(result.tools.length, 1);
  const [tool] = result.tools;
  assert.equal(tool.name, 'ask_portfolio');
  assert.ok(tool.description.length > 20);
  assert.deepEqual(tool.inputSchema.required, ['question']);
  assert.equal(tool.inputSchema.properties.question.maxLength, 500);
});

test('tools/call answers through the portfolio assistant', async () => {
  const response = await onRequestPost({
    request: rpc('tools/call', { name: 'ask_portfolio', arguments: { question: 'What does Joshua build?' } }),
    env: {},
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.id, 1);
  assert.ok(Array.isArray(body.result.content));
  assert.equal(body.result.content[0].type, 'text');
  assert.ok(body.result.content[0].text.length > 0);
  assert.equal(body.result.isError, undefined);
});

test('tools/call rejects unknown tools and blank questions', async () => {
  const unknown = await (await onRequestPost({
    request: rpc('tools/call', { name: 'delete_everything', arguments: {} }),
    env: {},
  })).json();
  assert.equal(unknown.error.code, -32602);
  assert.match(unknown.error.message, /Unknown tool/);

  const blank = await (await onRequestPost({
    request: rpc('tools/call', { name: 'ask_portfolio', arguments: { question: '   ' } }),
    env: {},
  })).json();
  assert.equal(blank.error.code, -32602);
});

test('malformed requests and unknown methods get JSON-RPC errors', async () => {
  const malformed = await onRequestPost({
    request: new Request('https://joshuanwachinemere.dev/mcp', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{nope',
    }),
    env: {},
  });
  assert.equal(malformed.status, 400);
  assert.equal((await malformed.json()).error.code, -32700);

  const unknown = await (await onRequestPost({ request: rpc('tools/nope'), env: {} })).json();
  assert.equal(unknown.error.code, -32601);

  const wrongType = await onRequestPost({
    request: new Request('https://joshuanwachinemere.dev/mcp', {
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
      body: 'hello',
    }),
    env: {},
  });
  assert.equal(wrongType.status, 415);

  const get = onRequestGet();
  assert.equal(get.status, 405);
  assert.equal(get.headers.get('allow'), 'POST');
});
