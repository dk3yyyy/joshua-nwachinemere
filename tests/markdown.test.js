import assert from 'node:assert/strict';
import test from 'node:test';

import { markdownRelativePath, pageToMarkdown } from '../scripts/build-markdown.mjs';

const { onRequest } = await import('../functions/_middleware.js');

const PAGE_URL = 'https://joshuanwachinemere.dev/page/';
const SAMPLE_HTML = `<!doctype html>
<html lang="en-GB">
<head>
  <title>Fallback title</title>
  <meta name="description" content="A &amp; B" />
  <meta property="og:title" content="Page title" />
  <meta property="og:image" content="https://example.com/card.png" />
  <script type="application/ld+json">{"@type":"WebPage"}</script>
</head>
<body>
  <header class="site-header">Site header</header>
  <main>
    <h1>Hello</h1>
    <p>See <a href="/work">the work</a>.</p>
    <p class="table-hint">Scroll sideways to see all columns.</p>
    <div aria-hidden="true">Decorative text</div>
    <div hidden>Hidden text</div>
    <ul><li>One</li><li>Two</li></ul>
    <img src="/chart.png" alt="Chart" srcset="/chart@2x.png 2x" />
    <button>Play</button>
  </main>
  <footer>Site footer</footer>
</body>
</html>`;

test('pageToMarkdown emits frontmatter, clean body and JSON-LD', () => {
  const markdown = pageToMarkdown(SAMPLE_HTML, PAGE_URL);
  assert.match(markdown, /^---\ntitle: "Page title"\ndescription: "A & B"\nimage: "https:\/\/example\.com\/card\.png"\n---\n\n# Hello\n/);
  assert.match(markdown, /\n\nSee \[the work\]\(https:\/\/joshuanwachinemere\.dev\/work\)\./);
  assert.match(markdown, /- One\n- Two/);
  assert.match(markdown, /!\[Chart\]\(https:\/\/joshuanwachinemere\.dev\/chart\.png\)/);
  assert.doesNotMatch(markdown, /Decorative text|Hidden text|Scroll sideways|Site header|Site footer|source set|srcset|Play/);
  assert.match(markdown, /```json\n\{"@type":"WebPage"\}\n```\n$/);
});

test('pageToMarkdown restores underscores in link destinations', () => {
  const markdown = pageToMarkdown(
    '<main><p><a href="https://github.com/dk3yyyy/local_AI_agent">repo</a></p></main>',
    PAGE_URL,
  );
  assert.match(markdown, /\(https:\/\/github\.com\/dk3yyyy\/local_AI_agent\)/);
  assert.doesNotMatch(markdown, /%5F/);
});

test('markdownRelativePath mirrors the page URL tree', () => {
  assert.equal(markdownRelativePath('index.html'), 'index.md');
  assert.equal(markdownRelativePath('privacy.html'), 'privacy.md');
  assert.equal(markdownRelativePath('evaluation/index.html'), 'evaluation/index.md');
  assert.equal(markdownRelativePath('writing/some-essay/index.html'), 'writing/some-essay/index.md');
});

function markdownAssets(files, calls) {
  return {
    fetch: async (request) => {
      const path = new URL(request.url).pathname;
      calls.push(path);
      if (!(path in files)) return new Response('missing', { status: 404 });
      return new Response(files[path], {
        status: 200,
        headers: {
          'content-type': 'text/plain; charset=utf-8',
          'cache-control': 'no-cache',
          vary: 'accept-encoding',
          'cross-origin-resource-policy': 'same-origin',
        },
      });
    },
  };
}

function htmlResponse() {
  return new Response('<!doctype html><p>page</p>', {
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8', vary: 'accept-encoding' },
  });
}

test('Accept: text/markdown returns the markdown asset with markdown headers', async () => {
  const calls = [];
  let nextCalled = false;
  const markdown = '# Joshua Nwachinemere\n';
  const response = await onRequest({
    request: new Request('https://joshuanwachinemere.dev/', { headers: { accept: 'text/markdown' } }),
    env: { ASSETS: markdownAssets({ '/md/index.md': markdown }, calls) },
    next: () => {
      nextCalled = true;
      return htmlResponse();
    },
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'text/markdown; charset=utf-8');
  assert.equal(response.headers.get('x-markdown-tokens'), String(Math.floor(Buffer.byteLength(markdown) / 4)));
  assert.equal(response.headers.get('vary'), 'accept-encoding, Accept');
  assert.equal(response.headers.get('cross-origin-resource-policy'), 'cross-origin');
  assert.equal(await response.text(), markdown);
  assert.equal(nextCalled, false);
  assert.deepEqual(calls, ['/md/index.md']);
});

test('browsers and clients without text/markdown still get HTML, marked as varying on Accept', async () => {
  const calls = [];
  let nextCalled = false;
  const response = await onRequest({
    request: new Request('https://joshuanwachinemere.dev/', {
      headers: { accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8' },
    }),
    env: { ASSETS: markdownAssets({ '/md/index.md': '# hi' }, calls) },
    next: () => {
      nextCalled = true;
      return htmlResponse();
    },
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'text/html; charset=utf-8');
  assert.equal(response.headers.get('vary'), 'accept-encoding, Accept');
  assert.equal(await response.text(), '<!doctype html><p>page</p>');
  assert.equal(nextCalled, true);
  assert.deepEqual(calls, []);
});

for (const accept of [
  'text/html;q=1, text/markdown;q=0.5',
  'text/markdown;q=0, text/html',
  '*/*',
]) {
  test(`Accept: ${accept} keeps HTML`, async () => {
    let nextCalled = false;
    const response = await onRequest({
      request: new Request('https://joshuanwachinemere.dev/', { headers: { accept } }),
      env: { ASSETS: markdownAssets({ '/md/index.md': '# hi' }, []) },
      next: () => {
        nextCalled = true;
        return htmlResponse();
      },
    });
    assert.equal(nextCalled, true);
    assert.equal(response.headers.get('content-type'), 'text/html; charset=utf-8');
  });
}

test('a missing markdown asset falls back to HTML', async () => {
  const calls = [];
  const response = await onRequest({
    request: new Request('https://joshuanwachinemere.dev/', { headers: { accept: 'text/markdown' } }),
    env: { ASSETS: markdownAssets({}, calls) },
    next: htmlResponse,
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'text/html; charset=utf-8');
  assert.equal(response.headers.get('vary'), 'accept-encoding, Accept');
  assert.deepEqual(calls, ['/md/index.md']);
});

test('markdown routes resolve extensionless and directory pages', async () => {
  const calls = [];
  const response = await onRequest({
    request: new Request('https://joshuanwachinemere.dev/privacy', { headers: { accept: 'text/markdown' } }),
    env: { ASSETS: markdownAssets({ '/md/privacy.md': '# Privacy\n' }, calls) },
    next: htmlResponse,
  });
  assert.equal(response.headers.get('content-type'), 'text/markdown; charset=utf-8');
  assert.equal(await response.text(), '# Privacy\n');
  assert.deepEqual(calls, ['/md/privacy/index.md', '/md/privacy.md']);

  const evaluationCalls = [];
  const evaluation = await onRequest({
    request: new Request('https://joshuanwachinemere.dev/evaluation/', { headers: { accept: 'text/markdown' } }),
    env: { ASSETS: markdownAssets({ '/md/evaluation/index.md': '# Evaluation\n' }, evaluationCalls) },
    next: htmlResponse,
  });
  assert.equal(await evaluation.text(), '# Evaluation\n');
  assert.deepEqual(evaluationCalls, ['/md/evaluation/index.md']);
});

test('HEAD with Accept: text/markdown returns headers and no body', async () => {
  const markdown = '# Heading\n';
  const response = await onRequest({
    request: new Request('https://joshuanwachinemere.dev/', {
      method: 'HEAD',
      headers: { accept: 'text/markdown' },
    }),
    env: { ASSETS: markdownAssets({ '/md/index.md': markdown }, []) },
    next: htmlResponse,
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'text/markdown; charset=utf-8');
  assert.equal(response.headers.get('x-markdown-tokens'), '2');
  assert.equal(response.body, null);
});

test('direct requests to the markdown asset tree are not served', async () => {
  const calls = [];
  let nextCalled = false;
  const response = await onRequest({
    request: new Request('https://joshuanwachinemere.dev/md/index.md', {
      headers: { accept: 'text/markdown' },
    }),
    env: { ASSETS: markdownAssets({ '/md/index.md': '# hi' }, calls) },
    next: () => {
      nextCalled = true;
      return htmlResponse();
    },
  });
  assert.equal(response.status, 404);
  assert.equal(nextCalled, false);
  assert.deepEqual(calls, []);
});

test('non-GET requests and file routes ignore Accept: text/markdown', async () => {
  const calls = [];
  for (const request of [
    new Request('https://joshuanwachinemere.dev/', { method: 'POST', headers: { accept: 'text/markdown' } }),
    new Request('https://joshuanwachinemere.dev/images/og.png', { headers: { accept: 'text/markdown' } }),
    new Request('https://joshuanwachinemere.dev/sitemap.xml', { headers: { accept: 'text/markdown' } }),
  ]) {
    let nextCalled = false;
    await onRequest({
      request,
      env: { ASSETS: markdownAssets({ '/md/index.md': '# hi' }, calls) },
      next: () => {
        nextCalled = true;
        return htmlResponse();
      },
    });
    assert.equal(nextCalled, true, request.url);
  }
  assert.deepEqual(calls, []);
});
