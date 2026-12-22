# Joshua Nwachinemere | Portfolio

A fast, responsive portfolio for Joshua Nwachinemere, an AI Engineer building Python systems for retrieval, context engineering, multimodal and voice applications, model integrations, backend services, and ML evaluation workflows.

## Run locally

```bash
npm ci
npm run dev
```

## Write an article

Self-hosted essays live in `articles/` as Markdown. Each one becomes its own page at `/writing/<slug>/` with a canonical URL, Open Graph metadata and `BlogPosting` structured data.

1. Create `articles/<slug>.md` (the slug must be lowercase words joined by hyphens):

   ```markdown
   ---
   title: "Your title"
   slug: "your-title"
   date: "2026-12-20"
   description: "One or two sentences: shown under the title, in search results and on social cards."
   tags: ["retrieval", "evaluation"]
   ---

   Opening paragraph.

   ## First section

   Body text with [a citation](https://example.com).

   ![What the diagram shows](your-title/diagram.png "Caption · optional subtitle")

   1. Reference one
   1. Reference two
   ```

   Add `draft: true` to keep an article out of the build. `updated: "YYYY-MM-DD"` changes `dateModified`; it defaults to `date`.

2. Put figures in `articles/<slug>/`. PNG and JPEG are supported. The generator copies them to `public/images/writing/<slug>/` and writes their intrinsic size into the `<img>` tags. Pipe tables, ordered and unordered lists, bold, italics, inline code and links all work; `$$ ... $$` blocks are rendered at build time with KaTeX as static MathML (no inline styles or client-side maths script, so they work under the site CSP); fenced code blocks in a supported language are syntax-highlighted at build time (Python is registered) and get a Copy button plus a Run button when a browser runner is registered for the example; `##` headings become the page's contents list. A `## Frequently asked questions` section with `###` questions and one-paragraph answers also adds an `FAQPage` node (next to the `BlogPosting` node) to the page's JSON-LD.

3. Run `npm run build:articles` (it also runs before `npm run build`) and `npm run check`. The generator rewrites `public/writing/<slug>/index.html` and the `/writing/` index, and keeps the writing list and hero essay count in `index.html`, the essay URLs in `public/sitemap.xml` and the CSP script hashes in `public/_headers` in step (including the About page's JSON-LD). `npm run build:articles -- --check` fails when any of them is stale.

Essays published elsewhere stay outbound entries in `articles/external.json`; the writing list merges both, newest first. The lines between `<!-- writing:start -->` and `<!-- writing:end -->` in `index.html` and `public/sitemap.xml` are generated, so edit the article files instead.

### Cross-posting

Publish on this site first, then repost the same Markdown elsewhere with each copy's canonical URL pointing at `https://joshuanwachinemere.dev/writing/<slug>/`:

- **Hashnode:** in the editor's article settings, under *Are you republishing?*, choose *Add original URL* and paste the essay URL.
- **dev.to:** add `canonical_url: https://joshuanwachinemere.dev/writing/<slug>/` to the post's front matter (or fill in the Canonical URL field in post settings).
- **Medium:** use *Import a story* with the essay URL, which sets the canonical link automatically.

Search engines then treat the copy on your domain as the original, so keep the home-page writing list pointing only at that canonical page. Pasting the article's Markdown keeps its figures pointed at `https://joshuanwachinemere.dev/images/writing/<slug>/...`; `public/_headers` therefore serves static files with `Cross-Origin-Resource-Policy: cross-origin` (a `same-origin` policy would make browsers block those images inside the cross-posted copies).

## Verify and build

```bash
npm run check
```

The production files are generated in `dist/`.

### Regenerate the CV artifacts

```bash
python scripts/build_cv.py
```

DOCX and PDF generation is byte-reproducible by default. Set `SOURCE_DATE_EPOCH` only when an intentional release timestamp is required; otherwise the generator uses the documented fixed source date encoded in `scripts/build_cv.py`.

## Content principles

- Project claims are based on Joshua's original public repositories.
- The site avoids unsupported customer, scale, and performance claims.
- The visual identity is face-free and uses a terminal/workflow motif.
- Contact: `joshua0nwachinemere@gmail.com`

## Deployment

The project is a static Vite site. It is ready for a root-domain deployment on Cloudflare Pages, Netlify, Vercel, or another static host. A GitHub Pages project-site deployment needs an explicit Vite `base` path first. Publishing, production metadata, and host-level security headers remain separate release steps that require approval.

### Markdown for agents

`npm run build` writes a Markdown copy of every HTML page to `dist/md/`. `functions/_middleware.js` serves it when a request sends `Accept: text/markdown` (or weights it at least as high as `text/html`), with:

- `Content-Type: text/markdown; charset=utf-8`
- `Vary: Accept` on both the Markdown and HTML responses
- `x-markdown-tokens` (bytes divided by four)
- YAML frontmatter (`title`, `description`, `image`), the page's main content, and its JSON-LD in a trailing `json` fence

Browsers and clients without `text/markdown` keep getting HTML. Direct requests to `/md/...` return 404, so the raw Markdown copies stay out of search results. Check a route with:

```sh
curl -s -D - -H 'Accept: text/markdown' https://joshuanwachinemere.dev/ | head -20
```

`node scripts/build-markdown.mjs` regenerates the files from an existing `dist/`, and `tests/markdown.test.js` covers the conversion and negotiation rules.

### Agent discovery

The homepage sends `Link` headers (RFC 8288) advertising the site's machine-readable API description:

- `</.well-known/api-catalog>; rel="api-catalog"` points to the API catalog at `public/.well-known/api-catalog` (RFC 9727). It is linkset JSON with one anchor, `https://joshuanwachinemere.dev/api/ask`, and a `service-desc` link.
- `</api/openapi.json>; rel="service-desc"` points to the OpenAPI 3 description of the portfolio assistant endpoint (`POST /api/ask`).

`public/_headers` sets the catalog's `application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"` content type, and `scripts/set-site-origin.mjs` rewrites the catalog's URLs with the rest of the site. `tests/agent-discovery.test.js` checks the headers, the catalog and that the OpenAPI paths match the endpoint.

### WebMCP

`src/webmcp.js` registers two browser tools on page load, using whichever WebMCP surface the browser exposes (`window.toolManager`, `document.modelContext`, or `navigator.modelContext`):

- `ask_portfolio` sends a question (up to 500 characters) to `POST /api/ask` and returns the answer with citations.
- `open_portfolio_page` navigates to a portfolio page or homepage section.

Each tool carries a description, JSON Schema input and output, and an `execute` callback. Registration passes an `AbortController` signal; `pagehide` aborts it so the browser drops the tools. `tests/webmcp.test.js` covers the tools, the AbortController path and the three manager locations.

### MCP server

`/.well-known/mcp/server-card.json` advertises the Streamable HTTP MCP server at `/mcp` with one capability (`tools`). `functions/mcp.js` is a stateless endpoint that handles `initialize`, `ping`, `tools/list` and `tools/call`, where `ask_portfolio` calls the same handler as `POST /api/ask`. GET returns 405. `tests/mcp-server.test.js` covers the card and JSON-RPC methods.

### Custom domain

Every canonical URL, `og:url`, `og:image`, `twitter:image`, sitemap entry, robots directive and the assistant's citation base comes from one build-time switch:

```sh
SITE_ORIGIN=https://joshuanwachinemere.dev npm run build
```

Without `SITE_ORIGIN` the build keeps the `https://joshua-nwachinemere.pages.dev` origin, so local builds, previews and tests are unaffected.

**Current state:** the production Pages environment sets `SITE_ORIGIN=https://joshuanwachinemere.dev`, so every deploy of `main` publishes the domain in the canonical, `og:url`, `og:image`, sitemap, robots and assistant citations. `joshuanwachinemere.dev` and `www.joshuanwachinemere.dev` are attached to the project, proxied to `joshua-nwachinemere.pages.dev`, with an active Cloudflare certificate. The `pages.dev` host still serves the same deployment as a fallback, and `dk3yyyy/joshua-portfolio` on GitHub Pages redirects to the domain.

To attach a different domain later:

1. Add the hostname under **Workers & Pages → `joshua-nwachinemere` → Custom domains** and let Cloudflare create the `CNAME` record.
2. Set `SITE_ORIGIN=<new origin>` in the Pages production environment variables.
3. Push any commit to `main` (the deploy retry endpoint is not available), then confirm `/`, `/privacy`, `/sitemap.xml` and the current `og-card` all return 200 on the new host.
4. The social card has the host printed on it. Regenerate it with `SITE_ORIGIN=<new origin> npm run build:assets`, save the result under a new filename, and update the `og:image`/`twitter:image` references plus the site tests — the filename bump is what busts cached previews.

