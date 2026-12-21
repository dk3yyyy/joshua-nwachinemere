import { onRequestPost as askPortfolio } from './api/ask.js';

const SERVER_INFO = { name: 'joshuanwachinemere.dev portfolio', version: '1.0.0' };
const TOOL_NAME = 'ask_portfolio';
const TOOL_DESCRIPTION =
  'Answer a question about Joshua Nwachinemere using the portfolio’s reviewed evidence. Returns an answer with citations, or an explicit abstention when the portfolio does not cover the question. Questions are limited to 500 characters.';
const TOOL_INPUT_SCHEMA = {
  type: 'object',
  properties: {
    question: {
      type: 'string',
      minLength: 1,
      maxLength: 500,
      description: 'Question about Joshua Nwachinemere’s work, projects, background, writing or availability.',
    },
  },
  required: ['question'],
  additionalProperties: false,
};
const SUPPORTED_PROTOCOL_VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const MAX_BODY_BYTES = 32_768;

const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

function rpcError(id, code, message) {
  return { jsonrpc: '2.0', id: id ?? null, error: { code, message } };
}

function rpcResult(id, result) {
  return { jsonrpc: '2.0', id, result };
}

async function readBoundedText(request) {
  const declaredLength = Number(request.headers.get('content-length') || 0);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return { error: 'Request body is too large.', status: 413 };
  }

  const mediaType = request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase();
  if (mediaType !== 'application/json') {
    return { error: 'Send an application/json request.', status: 415 };
  }
  if (!request.body) return { error: 'Send a JSON-RPC request body.', status: 400 };

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytesRead = 0;
  let text = '';
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytesRead += value.byteLength;
      if (bytesRead > MAX_BODY_BYTES) {
        await reader.cancel();
        return { error: 'Request body is too large.', status: 413 };
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
  } finally {
    reader.releaseLock();
  }
  return { text };
}

async function callAskTool(request, env, question) {
  const headers = new Headers({ 'content-type': 'application/json' });
  const ip = request.headers.get('cf-connecting-ip');
  if (ip) headers.set('cf-connecting-ip', ip);
  const synthetic = new Request('https://portfolio.internal/api/ask', {
    method: 'POST',
    headers,
    body: JSON.stringify({ question }),
  });
  const response = await askPortfolio({ request: synthetic, env });
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    // Treated as an error result below.
  }
  if (!response.ok) {
    return {
      content: [{ type: 'text', text: payload?.error || 'The portfolio assistant is unavailable.' }],
      isError: true,
    };
  }
  if (!payload || typeof payload.answer !== 'string') {
    return {
      content: [{ type: 'text', text: 'The portfolio assistant returned an unreadable response.' }],
      isError: true,
    };
  }
  const lines = [payload.answer];
  for (const citation of Array.isArray(payload.citations) ? payload.citations : []) {
    if (citation?.title && citation?.href) lines.push(`${citation.title}: ${citation.href}`);
  }
  return { content: [{ type: 'text', text: lines.join('\n') }] };
}

async function handleMessage(message, request, env) {
  const { id, method, params } = message;
  if (method === 'initialize') {
    const requested = params?.protocolVersion;
    const protocolVersion = SUPPORTED_PROTOCOL_VERSIONS.includes(requested)
      ? requested
      : '2025-06-18';
    return rpcResult(id, {
      protocolVersion,
      capabilities: { tools: {} },
      serverInfo: SERVER_INFO,
      instructions: 'Ask questions about Joshua Nwachinemere’s work, projects, background and availability. Answers cite reviewed portfolio evidence.',
    });
  }
  if (method === 'ping') return rpcResult(id, {});
  if (method === 'tools/list') {
    return rpcResult(id, {
      tools: [
        {
          name: TOOL_NAME,
          description: TOOL_DESCRIPTION,
          inputSchema: TOOL_INPUT_SCHEMA,
          annotations: { title: 'Ask about Joshua', readOnlyHint: true },
        },
      ],
    });
  }
  if (method === 'tools/call') {
    if (params?.name !== TOOL_NAME) {
      return rpcError(id, -32602, `Unknown tool: ${String(params?.name)}`);
    }
    const question = params?.arguments?.question;
    if (typeof question !== 'string' || !question.trim()) {
      return rpcError(id, -32602, 'Invalid arguments: "question" must be a non-empty string.');
    }
    try {
      const result = await callAskTool(request, env, question);
      return rpcResult(id, result);
    } catch {
      return rpcError(id, -32603, 'The portfolio assistant failed to answer.');
    }
  }
  return rpcError(id, -32601, `Method not found: ${method}`);
}

export async function onRequestPost({ request, env = {} }) {
  const body = await readBoundedText(request);
  if (body.error) return json({ error: body.error }, body.status);

  let message;
  try {
    message = JSON.parse(body.text);
  } catch {
    return json(rpcError(null, -32700, 'Parse error'), 400);
  }
  if (!message || typeof message !== 'object' || Array.isArray(message) || typeof message.method !== 'string') {
    return json(rpcError(null, -32600, 'Invalid Request'), 400);
  }

  // JSON-RPC notifications have no id and expect no response body.
  if (!Object.prototype.hasOwnProperty.call(message, 'id')) {
    return new Response(null, { status: 202, headers: { 'cache-control': 'no-store' } });
  }

  return json(await handleMessage(message, request, env));
}

export function onRequestGet() {
  return new Response(JSON.stringify({ error: 'Use POST for MCP requests.' }), {
    status: 405,
    headers: { ...JSON_HEADERS, allow: 'POST' },
  });
}
