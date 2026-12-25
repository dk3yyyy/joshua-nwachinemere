# joshuanwachinemere.dev

<p align="center">
  <img src="https://joshuanwachinemere.dev/about/media/joshua-nwachinemere-portrait-480.webp" width="240" alt="Portrait of Joshua Nwachinemere, AI Engineer, in an olive green jumper and cap" />
</p>

Hi, I’m Joshua Nwachinemere. This is the source for [my portfolio and writing site](https://joshuanwachinemere.dev).

I’m an AI Engineer in the UK, studying for an MSc in Artificial Intelligence at Northumbria University. I build Python systems for retrieval, context and evaluation. Most of my work starts with the same question: how do I know this answer is right? That question shapes what I put on the site: projects linked to their source, evaluation pages with the full run records, and claims I can point back to.

The site is built with Vite and deployed on Cloudflare Pages. Most of it is static HTML, CSS and JavaScript. Two Pages Functions power the portfolio guide and the MCP endpoint. I generate the essay pages, evaluation page, sitemap, RSS feed and CV from sources in this repository so they stay in step.

## What lives here

- `index.html` — the homepage: selected work, evidence snippets, open-source contributions, writing and contact.
- `articles/` — Markdown sources for my self-hosted essays, plus `external.json` for pieces published elsewhere.
- `public/` — static assets, including `/evaluation/`, `/about/` (bio and [photos](https://joshuanwachinemere.dev/about/)), `/writing/`, `/feed.xml`, headers and redirects.
- `functions/` — Cloudflare Pages Functions for the portfolio guide, API routes and MCP server.
- `src/` — front-end JavaScript, assistant evidence and styles.
- `scripts/` — generators for the CV, articles, evaluation page, sitemap and social card.
- `tests/` — unit and Playwright checks.

## Running it locally

```bash
npm ci
npm run dev
```

To preview a production build locally:

```bash
npm run build
npm run preview
```

## Writing an essay

I keep self-hosted essays in `articles/<slug>.md`. The slug must be lowercase words joined by hyphens. A file starts like this:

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

Add `draft: true` to keep an essay out of the build. Add `updated: "YYYY-MM-DD"` to set `dateModified`; otherwise it uses the publication date.

Figures go in `articles/<slug>/`. I support PNG and JPEG images; the generator copies them to `public/images/writing/<slug>/` and writes their intrinsic dimensions into the `<img>` tags. Pipe tables, ordered and unordered lists, bold and italic text, inline code and links all work. `$$ ... $$` blocks render as static MathML with KaTeX, so the equations need no client-side script and work under the site CSP. Fenced code blocks get syntax highlighting at build time; Python is registered, and a supported example can include Copy and Run controls. `##` headings become the contents list. A `## Frequently asked questions` section with `###` questions and one-paragraph answers adds an `FAQPage` node alongside the `BlogPosting` JSON-LD.

Run `npm run build:articles` (it also runs before `npm run build`). It rewrites `public/writing/<slug>/index.html` and the `/writing/` index, and keeps the homepage writing list and essay count, the sitemap entries and the CSP script hashes in step, including the About page’s JSON-LD. `npm run build:articles -- --check` fails if any generated file is stale.

Essays published elsewhere stay as outbound links in `articles/external.json`; the writing list merges both and sorts newest first. The lines between `<!-- writing:start -->` and `<!-- writing:end -->` in `index.html` and `public/sitemap.xml` are generated, so I edit the article files instead.

### Cross-posting

I publish on this site first, then repost the same Markdown elsewhere with the canonical URL pointing to `https://joshuanwachinemere.dev/writing/<slug>/`:

- **Hashnode:** in the article settings, choose *Are you republishing?* → *Add original URL* and paste the essay URL.
- **dev.to:** add `canonical_url: https://joshuanwachinemere.dev/writing/<slug>/` to the front matter, or use the Canonical URL field in post settings.
- **Medium:** use *Import a story* with the essay URL; Medium sets the canonical link.

Search engines then treat the copy on this domain as the original. My homepage writing list points only at the canonical page. The Markdown keeps its figures pointed at `https://joshuanwachinemere.dev/images/writing/<slug>/...`. `public/_headers` serves static files with `Cross-Origin-Resource-Policy: cross-origin` so those images load inside cross-posted copies.

## Checks and builds

```bash
npm run check
```

This runs the unit tests, the Python CV artifact tests and the Playwright browser checks. Production files are written to `dist/`.

I can also rebuild the CV on its own:

```bash
python scripts/build_cv.py
```

The DOCX and PDF are byte-reproducible by default. If I need a deliberate release timestamp, I set `SOURCE_DATE_EPOCH`; otherwise the generator uses the fixed date encoded in `scripts/build_cv.py`.

## How I keep claims honest

- Every project claim is based on my own public repositories.
- I leave out customer, scale and performance claims I cannot support with a source or a reproducible run.
- I keep project visuals terminal/workflow-led; my own portraits live on the [About page](https://joshuanwachinemere.dev/about/) and the main social card.
- You can reach me at [joshua0nwachinemere@gmail.com](mailto:joshua0nwachinemere@gmail.com).

## Deployment

The site is a static Vite build deployed to Cloudflare Pages. Publishing, production metadata and host-level security headers are separate release steps.

### Markdown for agents

`npm run build` also writes a Markdown copy of every HTML page to `dist/md/`. `functions/_middleware.js` serves that copy when a request sends `Accept: text/markdown` or weights it at least as highly as `text/html`, with:

- `Content-Type: text/markdown; charset=utf-8`
- `Vary: Accept` on both the Markdown and HTML responses
- `x-markdown-tokens` (bytes divided by four)
- YAML frontmatter (`title`, `description`, `image`), the page’s main content and its JSON-LD in a trailing `json` fence

Browsers and clients that do not ask for `text/markdown` still get HTML. Direct requests to `/md/...` return 404 so raw Markdown copies stay out of search results. To check a route:

```sh
curl -s -D - -H 'Accept: text/markdown' https://joshuanwachinemere.dev/ | head -20
```

`node scripts/build-markdown.mjs` regenerates the files from an existing `dist/`, and `tests/markdown.test.js` covers the conversion and negotiation rules.

### Agent discovery

The homepage sends `Link` headers (RFC 8288) advertising the site’s machine-readable API description:

- `</.well-known/api-catalog>; rel="api-catalog"` points to the API catalog at `public/.well-known/api-catalog` (RFC 9727). It is linkset JSON with one anchor, `https://joshuanwachinemere.dev/api/ask`, and a `service-desc` link.
- `</api/openapi.json>; rel="service-desc"` points to the OpenAPI 3 description of the portfolio assistant endpoint (`POST /api/ask`).

`public/_headers` sets the catalog’s `application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"` content type, and `scripts/set-site-origin.mjs` rewrites the catalog URLs with the rest of the site. `tests/agent-discovery.test.js` checks the headers, catalog and OpenAPI paths against the endpoint.

### WebMCP

`src/webmcp.js` registers two browser tools on page load with whichever WebMCP surface the browser exposes (`window.toolManager`, `document.modelContext` or `navigator.modelContext`):

- `ask_portfolio` sends a question (up to 500 characters) to `POST /api/ask` and returns the answer with citations.
- `open_portfolio_page` navigates to a portfolio page or homepage section.

Each tool has a description, JSON Schema input and output, and an `execute` callback. Registration passes an `AbortController` signal; `pagehide` aborts it so the browser drops the tools. `tests/webmcp.test.js` covers the tools, the AbortController path and the three manager locations.

### MCP server

`/.well-known/mcp/server-card.json` advertises the Streamable HTTP MCP server at `/mcp` with one capability (`tools`). `functions/mcp.js` is a stateless endpoint that handles `initialize`, `ping`, `tools/list` and `tools/call`; `ask_portfolio` calls the same handler as `POST /api/ask`. GET returns 405. `tests/mcp-server.test.js` covers the card and JSON-RPC methods.

### Custom domain

Every canonical URL, `og:url`, `og:image`, `twitter:image`, sitemap entry, robots directive and assistant citation base comes from one build-time switch:

```sh
SITE_ORIGIN=https://joshuanwachinemere.dev npm run build
```

Without `SITE_ORIGIN`, the build keeps the `https://joshua-nwachinemere.pages.dev` origin, so local builds, previews and tests are unaffected.

The production Pages environment sets `SITE_ORIGIN=https://joshuanwachinemere.dev`, so every deploy from `main` publishes the domain in the canonical, `og:url`, `og:image`, sitemap, robots and assistant citations. `joshuanwachinemere.dev` and `www.joshuanwachinemere.dev` are attached to the project and proxied to `joshua-nwachinemere.pages.dev`, with an active Cloudflare certificate. The `pages.dev` host remains as a fallback, and `dk3yyyy/joshua-portfolio` on GitHub Pages redirects to the domain.

If I ever move the site to another domain:

1. Add the hostname under **Workers & Pages → `joshua-nwachinemere` → Custom domains** and let Cloudflare create the `CNAME` record.
2. Set `SITE_ORIGIN=<new origin>` in the Pages production environment variables.
3. Push a commit to `main` (the deploy retry endpoint is unavailable), then confirm `/`, `/privacy`, `/sitemap.xml` and the current `og-card` all return 200 on the new host.
4. The social card prints the host on it. Regenerate it with `SITE_ORIGIN=<new origin> npm run build:assets`, save it under a new filename, then update the `og:image`/`twitter:image` references and the site tests. The filename bump busts cached previews.
