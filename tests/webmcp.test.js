import assert from 'node:assert/strict';
import test from 'node:test';

import {
  ASK_TOOL_NAME,
  OPEN_TOOL_NAME,
  createPortfolioTools,
  findToolManager,
  initWebMCP,
  registerPortfolioTools,
} from '../src/webmcp.js';

const ORIGIN = 'https://example.test';

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

test('portfolio tools carry names, descriptions, JSON schemas and executors', () => {
  const tools = createPortfolioTools();
  assert.deepEqual(tools.map(({ name }) => name), [ASK_TOOL_NAME, OPEN_TOOL_NAME]);
  for (const tool of tools) {
    assert.match(tool.name, /^[A-Za-z0-9_.-]{1,128}$/);
    assert.ok(tool.description.length > 20);
    assert.equal(tool.inputSchema.type, 'object');
    assert.equal(typeof tool.execute, 'function');
    assert.equal(tool.naturalLanguageProperties.inputSchema, tool.inputSchema);
    assert.ok(tool.naturalLanguageProperties.description);
    assert.equal(tool.naturalLanguageProperties.outputSchema.type, 'object');
  }
});

test('ask_portfolio posts the question to the assistant and returns its answer', async () => {
  let captured;
  const controller = new AbortController();
  const payload = {
    outcome: 'answered',
    answer: 'Joshua builds privacy-focused AI assistants and retrieval systems.',
    citations: [{ id: 'volyx-lens', title: 'Volyx Lens', href: 'https://joshuanwachinemere.dev/#project-lens' }],
    evidenceIds: ['volyx-lens'],
    suggestedQuestions: [],
  };
  const tools = createPortfolioTools({
    fetchImpl: async (url, init) => {
      captured = { url, init };
      return jsonResponse(payload);
    },
    origin: () => ORIGIN,
  });
  const ask = tools.find(({ name }) => name === ASK_TOOL_NAME);
  const result = await ask.execute({ question: '  What does Joshua build?  ' }, { signal: controller.signal });

  assert.equal(captured.url, '/api/ask');
  assert.equal(captured.init.method, 'POST');
  assert.equal(captured.init.headers['Content-Type'], 'application/json');
  assert.equal(captured.init.signal, controller.signal);
  assert.deepEqual(JSON.parse(captured.init.body), { question: 'What does Joshua build?' });
  assert.deepEqual(result, payload);
});

test('ask_portfolio rejects blank input and surfaces API errors', async () => {
  const tools = createPortfolioTools({
    fetchImpl: async () => jsonResponse({ error: 'Too many assistant requests. Try again shortly.' }, 429),
  });
  const ask = tools.find(({ name }) => name === ASK_TOOL_NAME);
  await assert.rejects(() => ask.execute({ question: '   ' }), TypeError);
  await assert.rejects(() => ask.execute({ question: 'x'.repeat(501) }), RangeError);
  await assert.rejects(
    () => ask.execute({ question: 'What does Joshua build?' }),
    /Too many assistant requests/,
  );
});

test('open_portfolio_page navigates to an allowed page and rejects others', async () => {
  let navigated = null;
  const tools = createPortfolioTools({
    navigate: (url) => {
      navigated = url;
    },
    origin: () => ORIGIN,
  });
  const open = tools.find(({ name }) => name === OPEN_TOOL_NAME);
  const result = await open.execute({ path: '/writing/' });
  assert.equal(navigated, `${ORIGIN}/writing/`);
  assert.deepEqual(result, { url: `${ORIGIN}/writing/` });
  await open.execute({ path: '/#writing' });
  assert.equal(navigated, `${ORIGIN}/#writing`);
  await open.execute({ path: '/about/' });
  assert.equal(navigated, `${ORIGIN}/about/`);
  await open.execute({ path: '/writing/a-search-the-mathematics-behind-intelligent-pathfinding/' });
  assert.equal(navigated, `${ORIGIN}/writing/a-search-the-mathematics-behind-intelligent-pathfinding/`);
  await open.execute({ path: '/writing/counting-people-not-just-fitting-models/' });
  assert.equal(navigated, `${ORIGIN}/writing/counting-people-not-just-fitting-models/`);
  await assert.rejects(() => open.execute({ path: 'https://evil.example/' }), RangeError);
  await assert.rejects(() => open.execute({}), RangeError);
});

test('findToolManager picks whichever WebMCP surface is present', () => {
  const manager = { registerTool: () => Promise.resolve() };
  assert.equal(findToolManager({ document: { modelContext: manager } }), manager);
  assert.equal(findToolManager({ navigator: { modelContext: manager } }), manager);
  assert.equal(findToolManager({ toolManager: manager }), manager);

  const pretender = { getTools: async () => [] };
  assert.equal(findToolManager({ document: { modelContext: pretender }, toolManager: manager }), manager);
  assert.equal(findToolManager({}), null);
});

test('registerPortfolioTools passes a registration signal and unregisters on abort', async () => {
  const live = new Map();
  const manager = {
    registerTool(tool, options) {
      assert.ok(options.signal instanceof AbortSignal);
      live.set(tool.name, tool);
      options.signal.addEventListener('abort', () => live.delete(tool.name));
      return Promise.resolve();
    },
  };
  const registration = registerPortfolioTools(manager);
  await Promise.all(registration.registrations);
  assert.deepEqual([...live.keys()].sort(), [ASK_TOOL_NAME, OPEN_TOOL_NAME]);
  registration.controller.abort();
  assert.equal(registration.signal.aborted, true);
  assert.equal(live.size, 0);
});

test('initWebMCP registers on page load and aborts the tools on pagehide', async () => {
  const registered = [];
  const aborted = [];
  const manager = {
    registerTool(tool, options) {
      registered.push(tool.name);
      options.signal.addEventListener('abort', () => aborted.push(tool.name));
      return Promise.resolve();
    },
  };
  const listeners = {};
  const scope = {
    document: { modelContext: manager },
    location: { origin: ORIGIN, assign() {} },
    fetch: async () => jsonResponse({ outcome: 'answered', answer: 'ok' }),
    addEventListener(type, handler) {
      listeners[type] = handler;
    },
  };
  const registration = initWebMCP(scope);
  assert.ok(registration);
  await Promise.all(registration.registrations);
  assert.deepEqual(registered, [ASK_TOOL_NAME, OPEN_TOOL_NAME]);
  listeners.pagehide();
  assert.equal(registration.signal.aborted, true);
  assert.deepEqual(aborted.sort(), [ASK_TOOL_NAME, OPEN_TOOL_NAME]);
  assert.equal(initWebMCP({ document: {} }), null);
});
