import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdir, readFile, stat } from 'node:fs/promises';
import { parseFrontMatter } from '../scripts/build-articles.mjs';

const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const css = await readFile(new URL('../src/styles.css', import.meta.url), 'utf8');
const mainJs = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
const favicon = await readFile(new URL('../public/favicon.svg', import.meta.url), 'utf8');
const productionHeaders = await readFile(new URL('../public/_headers', import.meta.url), 'utf8');
const wranglerConfig = await readFile(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
const assistantDocs = await readFile(new URL('../docs/portfolio-assistant.md', import.meta.url), 'utf8');
const pagesWorkerBuildScript = await readFile(new URL('../scripts/build-pages-worker.mjs', import.meta.url), 'utf8');
const packageJson = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const socialCard = await readFile(new URL('../public/og-card-v16.png', import.meta.url));
const localReviewReport = await readFile(new URL('../public/evidence/local-review-intelligence-evaluation-report.json', import.meta.url));
const localReviewReportJson = JSON.parse(localReviewReport);
const localReviewHybridReport = await readFile(new URL('../public/evidence/local-review-intelligence-hybrid-evaluation-report.json', import.meta.url));
const localReviewHybridReportJson = JSON.parse(localReviewHybridReport);

const siteUrl = 'https://joshua-nwachinemere.pages.dev/';
const socialCardUrl = `${siteUrl}og-card-v16.png`;
const projectNames = [
  'Volyx Lens',
  'Local Review Intelligence',
  'Football Forecasting Lab',
  'Bug Hunter',
  'Telegram Social Video Downloader',
];
const projectIds = [
  'project-lens',
  'project-local-ai',
  'project-football',
  'project-bug-hunter',
  'project-downloader',
];
const maturityLabels = [
  'Active product build',
  'Versioned evaluation',
  'Rolling-origin evaluation',
  'Reference implementation',
  'Live demo',
];
const repositoryUrls = [
  'https://github.com/dk3yyyy/volyx-lens',
  'https://github.com/dk3yyyy/local_AI_agent',
  'https://github.com/dk3yyyy/football_predictor',
  'https://github.com/dk3yyyy/telegram-social-video-downloader',
  'https://github.com/dk3yyyy/bug-hunter',
];
const pullRequestUrls = [
  'https://github.com/ag2ai/faststream/pull/2976',
  'https://github.com/pydantic/pydantic-ai-harness/pull/520',
  'https://github.com/ag2ai/faststream/pull/2984',
  'https://github.com/openai/openai-agents-python/pull/3991',
  'https://github.com/pydantic/pydantic-ai-harness/pull/503',
  'https://github.com/generative-computing/mellea/pull/1471',
  'https://github.com/generative-computing/mellea/pull/1469',
  'https://github.com/ag2ai/faststream/pull/2961',
  'https://github.com/apache/arrow-rs/pull/10486',
  'https://github.com/vega/altair/pull/4089',
  'https://github.com/faststream-community/faststream_fastapi/pull/2',
  'https://github.com/calkit/calkit/pull/1028',
  'https://github.com/microsoft/agent-framework/pull/7391',
];
const contactEmail = 'joshua0nwachinemere@gmail.com';
const retiredEmail = 'josh0victor@outlook.com';
const mailto = `mailto:${contactEmail}?subject=AI%20Engineer%20opportunity`;

const occurrences = (source, value) => source.split(value).length - 1;
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const textOnly = html
  .replace(/<script[\s\S]*?<\/script>/gi, '')
  .replace(/<style[\s\S]*?<\/style>/gi, '')
  .replace(/<[^>]+>/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

test('uses the approved semantic landmarks, navigation, and deep links', () => {
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
  assert.match(html, /<a class="skip-link" href="#main">Skip to main content<\/a>/);
  assert.match(html, /<main id="main">/);
  for (const id of ['top', 'work', ...projectIds, 'contributions', 'background', 'writing', 'contact']) {
    assert.equal(occurrences(html, `id="${id}"`), 1, `Expected one #${id}`);
  }
  const nav = html.match(/<nav class="primary-nav"[\s\S]*?<\/nav>/)?.[0] ?? '';
  for (const label of ['Work', 'Open source', 'Writing', 'About', 'CV', 'Contact']) {
    assert.ok(nav.includes(`>${label}</a>`), `Missing navigation label: ${label}`);
  }
  const positions = ['#work', '#contributions', '%BASE_URL%writing/', '%BASE_URL%about/', 'Joshua_Nwachinemere_CV.pdf', '#contact']
    .map((target) => nav.indexOf(target));
  assert.ok(positions.every((position) => position >= 0));
  assert.deepEqual(positions, [...positions].sort((a, b) => a - b));
  assert.ok(nav.includes('<a href="%BASE_URL%writing/">Writing</a>'), 'Writing should open the writing index page, not the homepage section');
  assert.ok(nav.includes('<a href="%BASE_URL%about/">About</a>'), 'About should open the About page, not the homepage section');
  assert.doesNotMatch(nav, /href="#writing"|href="#background"/);
});

test('the primary navigation is a floating curved glass pill', () => {
  assert.match(css, /\.header-inner\s*\{[^}]*border-radius:\s*999px/);
  assert.match(css, /\.header-inner\s*\{[^}]*backdrop-filter:\s*blur\(/);
  assert.match(css, /\.header-inner\s*\{[^}]*background:\s*var\(--glass-bg\)/);
  assert.match(css, /\.site-header\s*\{[^}]*position:\s*fixed/);
  assert.match(mainJs, /classList\.toggle\('is-scrolled', window\.scrollY > 8\)/);
});

test('follows the system light and dark themes without a manual control', () => {
  assert.match(html, /<meta name="color-scheme" content="light dark" \/>/);
  assert.match(html, /<meta name="theme-color" content="#fafafa" media="\(prefers-color-scheme: light\)" \/>/);
  assert.match(html, /<meta name="theme-color" content="#111110" media="\(prefers-color-scheme: dark\)" \/>/);
  assert.doesNotMatch(html, /theme-control|theme-toggle|theme-icon-|theme-menu|data-theme-option/);
  assert.match(css, /prefers-color-scheme:\s*dark/);
  assert.doesNotMatch(mainJs, /localStorage/);
});

test('hero and availability copy are exact and direct', async () => {
  assert.ok(html.includes('<p class="availability"><span class="availability-dot" aria-hidden="true"></span>Open to AI Engineer roles</p>'));
  assert.match(html, /<h1 id="hero-title"><span class="sr-only">Joshua Nwachinemere, AI Engineer\. I build intelligent AI systems\.<\/span><span class="hero-word-line" aria-hidden="true"><span class="hero-word" data-hero-word><span class="hero-kicker">I build<\/span>Intelligent<\/span><\/span> <mark aria-hidden="true">AI systems\.<\/mark><\/h1>/);
  assert.ok(textOnly.includes('Retrieval, context and evaluation, with answers you can inspect and the checks that prove them.'));
  assert.match(html, /<div class="hero-projects" role="group" aria-label="Selected projects">/);
  assert.equal((html.match(/class="hero-project"/g) || []).length, 3);
  assert.equal(html.includes('<a class="button button-primary" href="#work">View selected work</a>'), true);
  assert.match(html, /<a class="button button-secondary" href="%BASE_URL%Joshua_Nwachinemere_CV\.pdf" target="_blank" rel="noreferrer">Download CV<\/a>/);
  const externalEssays = JSON.parse(await readFile(new URL('../articles/external.json', import.meta.url), 'utf8'));
  const localEssayFiles = (await readdir(new URL('../articles/', import.meta.url))).filter((name) => name.endsWith('.md'));
  const localEssays = (await Promise.all(localEssayFiles.map(async (name) => parseFrontMatter(
    await readFile(new URL(`../articles/${name}`, import.meta.url), 'utf8'), name,
  ).data))).filter((data) => data.draft !== true);
  const essayCount = localEssays.length + externalEssays.length;
  assert.match(html, new RegExp(`<p class="hero-note"><b>5<\\/b> projects <span aria-hidden="true">·<\\/span> <b>13<\\/b> upstream PRs <span aria-hidden="true">·<\\/span> <b>${essayCount}<\\/b> essays<\\/p>`));
});

test('production remains indexable while HTML revalidation stays enabled', () => {
  const globalBlock = productionHeaders.split(/\n\n+/)[0] ?? '';
  assert.equal(globalBlock.split('\n')[0].trim(), '/*');
  assert.doesNotMatch(globalBlock, /X-Robots-Tag/i);
  assert.match(productionHeaders, /Cache-Control: no-cache/);
});

test('production config avoids unsupported Pages bindings and keeps AI routing fail-closed', () => {
  assert.match(wranglerConfig, /"ASSISTANT_ENV"\s*:\s*"production"/);
  assert.doesNotMatch(wranglerConfig, /"ASSISTANT_ENV"\s*:\s*"preview"/);
  assert.doesNotMatch(wranglerConfig, /"ratelimits"\s*:/);
  assert.match(wranglerConfig, /"ai"\s*:/);
  assert.match(wranglerConfig, /"binding"\s*:\s*"AI"/);
});

test('Cloudflare builds pin compatible tooling and prebundle Pages Functions', () => {
  assert.equal(packageJson.devDependencies.wrangler, '4.118.0');
  assert.match(packageJson.scripts.postbuild, /build:pages-functions/);
  assert.equal(packageJson.scripts['build:pages-functions'], 'node scripts/build-pages-worker.mjs');
  assert.match(pagesWorkerBuildScript, /'--outdir'/);
  assert.match(pagesWorkerBuildScript, /outputDirectory, '_worker\.js'/);
  assert.doesNotMatch(pagesWorkerBuildScript, /'--outfile'/);
});

test('assistant deployment documentation matches the production fail-closed configuration', () => {
  assert.doesNotMatch(assistantDocs, /checked-in Wrangler configuration is preview-only/i);
  assert.doesNotMatch(assistantDocs, /hostname may route without a production limiter/i);
  assert.match(assistantDocs, /production model routing fails closed with `503` until a supported edge limiter is configured/i);
});

test('includes a grounded corner chatbot with an accessible popup and explicit scope controls', () => {
  const assistant = html.match(/<aside[^>]+data-assistant[\s\S]*?<\/aside>/)?.[0] ?? '';
  assert.match(assistant, /data-assistant/);
  assert.match(assistant, /class="assistant-launcher"/);
  assert.match(assistant, /aria-controls="assistant-panel"/);
  assert.match(assistant, /aria-expanded="false"/);
  assert.match(assistant, /id="assistant-panel"/);
  assert.match(assistant, /role="dialog"/);
  assert.match(assistant, /aria-modal="false"/);
  assert.match(assistant, /<h2 id="assistant-title" tabindex="-1">Ask Joshua<\/h2>/);
  assert.match(assistant, /class="assistant-close"/);
  assert.match(assistant, /role="log"/);
  assert.match(assistant, /aria-live="polite"/);
  assert.match(assistant, /maxlength="500"/);
  assert.match(assistant, /Answers are assembled from reviewed portfolio evidence/);
  assert.match(assistant, /The guide is not a secure channel/);
  assert.match(assistant, /Answers are assembled from reviewed portfolio evidence/);
  assert.equal((assistant.match(/data-question=/g) || []).length, 4);
  assert.match(assistant, /data-question="What bots and automation has Joshua built\?">Bots and automation</);
  assert.match(css, /\.assistant-widget \{[^}]*position: fixed;/);
  assert.match(css, /\.assistant-panel \{[^}]*position: absolute;/);
  assert.match(css, /\.assistant-conversation \{[^}]*overflow-y: auto;/);
});

test('renders exactly three featured and two additional projects in source order', () => {
  assert.equal((html.match(/class="project-card project-card--primary(?: project-card--[a-z]+)?"/g) || []).length, 3);
  for (const kind of ['lens', 'review', 'football']) {
    assert.ok(html.includes(`class="project-card project-card--primary project-card--${kind}"`), `Missing project tint modifier: ${kind}`);
  }
  assert.equal((html.match(/class="more-work-item"/g) || []).length, 2);
  assert.equal((html.match(/<h3[^>]*data-project-name/g) || []).length, 3);
  assert.equal((html.match(/class="more-work-item"/g) || []).length, 2);
  const positions = projectNames.map((name) => html.indexOf(name));
  assert.ok(positions.every((position) => position >= 0));
  assert.deepEqual(positions, [...positions].sort((a, b) => a - b));
  assert.doesNotMatch(html, /role="tab(?:list|panel)?"|aria-selected=|data-tab/i);
});

test('project cards keep their underlined title without a separate arrow and center their contents', () => {
  assert.doesNotMatch(html, /class="card-arrow"/);
  assert.doesNotMatch(html, /↗/);
  assert.match(css, /\.card-body \{[^}]*text-align: center;/);
  assert.match(css, /\.card-title \{[^}]*justify-content: center;/);
  assert.match(css, /\.card-foot \{[^}]*justify-content: center;/);
});

test('project maturity and evaluation evidence remain exact', () => {
  for (const label of ['Live product', 'Evaluation', 'Research']) {
    assert.ok(textOnly.includes(label), `Expected maturity label: ${label}`);
  }
  assert.equal((html.match(/class="project-card-link"/g) || []).length, 3);
  assert.ok(textOnly.includes('Recall@5 on 25 answerable cases'));
  assert.ok(textOnly.includes('0.913'));
  assert.ok(textOnly.includes('0.770'));
  assert.ok(textOnly.includes('Nothing is captured until you switch it on.'));
  assert.match(html, /href="%BASE_URL%evaluation\/">Read the evaluation report<\/a>/);
  assert.equal(createHash('sha256').update(localReviewReport).digest('hex'), '2e2f76e4d74b6ddedb1e37039fbd603d10116d14e01849f04b1df94530193341');
  assert.equal(localReviewReportJson.schema_version, 3);
  assert.equal(localReviewReportJson.provenance.git_commit, '25b65ff85f243f731fa6c376eaefb133c6f4e7e7');
  assert.equal(localReviewReportJson.provenance.git_dirty, false);
  assert.equal(localReviewReportJson.diagnostics.raw_responses_included, false);
  assert.deepEqual(localReviewReportJson.results.rag, {
    abstention_case_count: 5,
    abstention_recall: 1,
    answer_success_rate: 0.88,
    answerable_case_count: 25,
    case_count: 30,
    citation_validity: 0.88,
    expected_action_accuracy: 0.9,
    reference_term_support_proxy: 0.86,
    retrieval_recall: 0.9133333333333333,
  });
  assert.equal(createHash('sha256').update(localReviewHybridReport).digest('hex'), 'fd4595041ce9bab81175fc9f29983698c663402395e1af96fb300db543890f65');
  assert.equal(localReviewHybridReportJson.schema_version, 4);
  assert.equal(localReviewHybridReportJson.results.hybrid_retrieval.recall_at_k, 0.9233333333333333);
  assert.equal(localReviewHybridReportJson.results.semantic_retrieval.recall_at_k, 0.9133333333333333);
  assert.equal(localReviewHybridReportJson.results.bm25_baseline.recall_at_k, 0.77);
  assert.equal(localReviewHybridReportJson.results.rag.answer_success_rate, 0.96);
});

test('adds honest, accessible visual product evidence without the rejected control token', async () => {
  const expectedMedia = [
    ['project-lens', '%BASE_URL%images/volyx-lens-current-e3d14fb2.jpg', 'Current Volyx Lens landing page with the app-chrome hero and a cited answer'],
    ['project-football', '%BASE_URL%images/football-forecasting-dashboard-12cff076.jpg', 'Football Forecasting Lab match-intelligence dashboard with synthetic demo provenance and fixture probabilities'],
  ];
  for (const [projectId, source, alt] of expectedMedia) {
    const projectStart = html.indexOf(`id="${projectId}"`);
    const project = projectStart >= 0 ? html.slice(projectStart, html.indexOf('</article>', projectStart)) : '';
    assert.ok(project.includes(`src="${source}"`), `Missing media source for ${projectId}`);
    assert.ok(project.includes(`alt="${alt}"`), `Missing descriptive alt text for ${projectId}`);
    assert.match(project, /<figcaption[\s\S]+<\/figcaption>/);
  }
  const localStart = html.indexOf('id="project-local-ai"');
  const localProject = localStart >= 0 ? html.slice(localStart, html.indexOf('</article>', localStart)) : '';
  assert.ok(localProject.includes('<video '), 'Missing the Local Review Intelligence demo video');
  assert.match(localProject, /<source src="%BASE_URL%videos\/local-review-intelligence-demo\.mp4" type="video\/mp4" \/>/);
  assert.ok(localProject.includes('poster="%BASE_URL%images/local-review-intelligence-dashboard-ef7c0e0e-480.webp"'));
  assert.ok(localProject.includes('aria-label="Silent demo of the Local Review Intelligence dashboard answering a question from cited reviews"'));
  assert.match(localProject, /<figcaption[\s\S]+<\/figcaption>/);
  const lensImage = await stat(new URL('../public/images/volyx-lens-current-e3d14fb2.jpg', import.meta.url));
  const localDashboardImage = await stat(new URL('../public/images/local-review-intelligence-dashboard-ef7c0e0e.jpg', import.meta.url));
  const footballDashboardImage = await stat(new URL('../public/images/football-forecasting-dashboard-12cff076.jpg', import.meta.url));
  const localDemoVideo = await stat(new URL('../public/videos/local-review-intelligence-demo.mp4', import.meta.url));
  assert.ok(lensImage.size > 10_000);
  assert.ok(localDashboardImage.size > 10_000);
  assert.ok(footballDashboardImage.size > 10_000);
  assert.ok(localDemoVideo.size > 100_000);
  assert.doesNotMatch(html, /class="visual-link"/);
  assert.doesNotMatch(textOnly, /INSUFFICIENT_EVIDENCE/);
});

test('keeps the repository URLs and all thirteen contribution rows visible', () => {
  for (const url of repositoryUrls.concat(['https://volyxlens.pages.dev/'])) {
    assert.ok(html.includes(url), `Missing ${url}`);
  }
  for (const url of pullRequestUrls) assert.ok(html.includes(url), `Missing ${url}`);
  assert.equal((html.match(/class="contribution-row"/g) || []).length, 13);
  assert.equal(pullRequestUrls.filter((url) => html.includes(url)).length, 13);
  assert.ok(textOnly.includes('Pull requests accepted by other maintainers, including OpenAI and Microsoft.'));
  const breakdown = html.match(/<div class="ledger-breakdown">[\s\S]*?<\/div>/)?.[0] ?? '';
  assert.ok(breakdown.includes('<strong>9</strong> repositories'));
  assert.ok(breakdown.includes('<b>4</b><span>agent platforms</span>'));
  assert.ok(breakdown.includes('<b>2</b><span>streaming</span>'));
  assert.ok(breakdown.includes('<b>3</b><span>data tooling</span>'));
  const contributionSection = html.match(/<section[^>]+id="contributions"[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.doesNotMatch(contributionSection, /<details|\shidden(?:=|\s)/i);
});

test('keeps the smaller backend projects next to the featured work', () => {
  assert.ok(html.includes('id="additional-work"'));
  assert.ok(html.includes('id="contributions"'));
  assert.ok(html.indexOf('id="additional-work"') < html.indexOf('id="contributions"'));
});

test('keeps project actions focused on demos, source, and explanatory evidence', () => {
  assert.doesNotMatch(html, /href="[^"]*\/actions(?:[/?#][^"]*)?"/i);
  assert.doesNotMatch(textOnly, /View CI|View release checks/i);
  assert.match(textOnly, /Live site/);
  assert.equal((textOnly.match(/\bSource\b/g) || []).length >= 2, true);
  const lens = html.match(/<article[^>]+id="project-lens"[\s\S]*?<\/article>/)?.[0] ?? '';
  assert.match(lens, /<a class="project-card-link" href="%BASE_URL%work\/volyx-lens\/">/);
  assert.match(lens, /<a href="https:\/\/volyxlens\.pages\.dev\/" target="_blank" rel="noreferrer" aria-label="Open the Volyx Lens live site">Live site<\/a>/);
});

test('includes the approved background, contact, and footer copy', () => {
  for (const heading of ['Background', 'Let’s build intelligent AI systems.']) {
    assert.ok(textOnly.includes(heading));
  }
  assert.ok(textOnly.includes('Founder, VolyxAI'));
  assert.ok(textOnly.includes('November 2025 to September 2026'));
  assert.ok(textOnly.includes('Technical Support Engineer'));
  assert.ok(textOnly.includes('Python Automation Developer'));
  assert.ok(!/\b(?:November 2025|2023)–present\b/.test(textOnly));
  assert.ok(textOnly.includes('I’m Joshua Nwachinemere, an AI Engineer based in the UK, studying for an MSc in Artificial Intelligence at Northumbria University (expected September 2027).'));
  assert.ok(textOnly.includes('I’m looking for AI Engineer or Applied AI Engineer work on Python services, retrieval and context systems, multimodal or voice workflows, and evaluation.'));
  assert.ok(!textOnly.includes('Open to part-time work during study'));
  assert.ok(!textOnly.includes('future full-time graduate roles'));
  assert.ok(textOnly.includes('© 2026 Joshua Nwachinemere'));
  assert.ok(textOnly.includes('AI Engineer · Python and applied AI'));
  assert.ok(textOnly.includes('Back to top'));
});

test('features every essay in the writing list, newest first, and no duplicate cross-posted platforms', async () => {
  const externalEssays = JSON.parse(await readFile(new URL('../articles/external.json', import.meta.url), 'utf8'));
  const articleFiles = (await readdir(new URL('../articles/', import.meta.url))).filter((name) => name.endsWith('.md'));
  const localEssays = (await Promise.all(articleFiles.map(async (name) => {
    const source = await readFile(new URL(`../articles/${name}`, import.meta.url), 'utf8');
    return parseFrontMatter(source, name).data;
  })))
    .filter((data) => data.draft !== true)
    .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))
    .map(({ title, slug, date }) => ({ title, href: `%BASE_URL%writing/${slug}/`, date, external: false }));
  const writingEssays = [
    ...localEssays,
    ...externalEssays.map(({ title, url, date }) => ({ title, href: url, date, external: true })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const writingSection = html.match(/<section[^>]+id="writing"[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.ok(writingSection, 'Missing #writing section');
  assert.equal((writingSection.match(/class="writing-item writing-row"/g) || []).length, writingEssays.length);
  const positions = writingEssays.map(({ href }) => writingSection.indexOf(href));
  assert.ok(positions.every((position) => position >= 0), 'Missing an expected essay link');
  assert.deepEqual(positions, [...positions].sort((a, b) => a - b));
  writingEssays.forEach(({ title, href, external }, index) => {
    assert.ok(writingSection.includes(title), `Missing essay title: ${title}`);
    const anchor = external
      ? `<a class="writing-item writing-row" href="${href}" target="_blank" rel="noreferrer"><span>${String(index + 1).padStart(2, '0')}</span>`
      : `<a class="writing-item writing-row" href="${href}"><span>${String(index + 1).padStart(2, '0')}</span>`;
    assert.ok(writingSection.includes(anchor), `Unexpected writing-list row for: ${title}`);
  });
  const protectedHashnode = externalEssays.filter(({ url }) => url.startsWith('https://joshua-nwachinemere.hashnode.dev/'));
  assert.ok(protectedHashnode.length >= 5, 'Existing Hashnode essays must stay linked');
  for (const { title, url } of protectedHashnode) {
    assert.ok(writingSection.includes(`href="${url}" target="_blank" rel="noreferrer"`), `Missing protected canonical href: ${url} (${title})`);
  }
  assert.doesNotMatch(writingSection, /medium\.com|hackernoon\.com|dev\.to/i);
  const backgroundPosition = html.indexOf('id="background"');
  const writingPosition = html.indexOf('id="writing"');
  const contactPosition = html.indexOf('id="contact"');
  assert.ok(writingPosition >= 0 && writingPosition < backgroundPosition && backgroundPosition < contactPosition);
});

test('visible portfolio copy stays capability-led rather than limitation-led', () => {
  assert.doesNotMatch(textOnly, /measured limitations|not presented as conventional employment|not employment with the upstream projects|Degrade without hiding failure|reports its loss|The model did not beat the benchmark|ad-hoc signed test builds|notarized releases|Active pre-release|Experimental evaluation/i);
  assert.doesNotMatch(html, /<dt>Limitations<\/dt>|<dt>Scope<\/dt>/i);
  assert.ok(textOnly.includes('Each project has a check that would fail if the output were wrong.'));
  assert.ok(textOnly.includes('Citations you can check'));
  assert.ok(textOnly.includes('Evaluation with a baseline'));
});

test('shows a focused and verifiable certification set', () => {
  const certificationSection = html.match(/<div class="credential-links certifications">[\s\S]*?<\/div>/)?.[0] ?? '';
  const expected = [
    ['Scientific Computing with Python', 'https://www.freecodecamp.org/certification/joshua_nwachinemere/scientific-computing-with-python-v7'],
    ['Google AI Professional Certificate', 'https://www.coursera.org/account/accomplishments/professional-cert/L1UIFMPUME30'],
    ['Model Context Protocol: Advanced Topics', 'https://verify.skilljar.com/c/fwqra86yief7'],
  ];
  assert.ok(certificationSection, 'Missing certifications block');
  assert.equal((certificationSection.match(/<a\b/g) ?? []).length, 3, 'Certification set must contain exactly three links');
  for (const [name, url] of expected) {
    assert.ok(certificationSection.includes(name), `Missing credential named ${name}`);
    assert.ok(certificationSection.includes(`href="${url}"`), `Missing verification URL: ${url}`);
  }
  assert.doesNotMatch(certificationSection, /Google AI Specialization|Google Cybersecurity|Claude Code in Action|Introduction to Model Context Protocol|AI Fluency/i);
});

test('forbids the retired concept, unsupported claims, and unapproved projects', () => {
  assert.doesNotMatch(textOnly, /\b(?:dossier|interviewer|proof[- ]note|alternative[- ]concept|candidate brief|evidence edition|decision packet)\b/i);
  assert.doesNotMatch(textOnly, /\b(?:customers?|users served|revenue|commercial outcomes?|production scale|industry-leading|senior|staff|principal)\b/i);
  assert.doesNotMatch(textOnly, /\b\d[\d,]*\s+(?:customers?|users?)\b/i);
  assert.doesNotMatch(textOnly, /Noughtline|Tic Tac Toe|VirusTotal(?: Bot| Telegram Bot)?|Telegram User Counter/i);
  assert.doesNotMatch(textOnly, /\b(?:Nigeria|Lagos|Abuja|Owerri, Nigeria)\b/i);
  assert.doesNotMatch(textOnly, /UK-based|authori[sz]ed to work|no sponsorship required|unrestricted (?:UK|US)|US work authori[sz]ation/i);
  assert.doesNotMatch(html, /href="[^"]*volyxai\.com/i);
});

test('preserves private functional email, base-safe CV, canonical, and structured metadata', () => {
  const emailLinks = [...html.matchAll(/<a[^>]+href="(mailto:[^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
  assert.ok(emailLinks.length >= 1);
  for (const [, href, label] of emailLinks) {
    assert.equal(href, mailto);
    assert.equal(label.replace(/\s*<span[^>]*>↗<\/span>\s*$/, '').trim(), 'Email me');
  }
  assert.equal(occurrences(textOnly, 'Email me'), emailLinks.length);
  assert.doesNotMatch(html.replaceAll(mailto, ''), new RegExp(escapeRegex(contactEmail), 'i'));
  assert.doesNotMatch(html, new RegExp(escapeRegex(retiredEmail), 'i'));
  assert.doesNotMatch(html, /aria-label="[^"]*@|content="[^"]*@/i);
  assert.match(html, /href="%BASE_URL%Joshua_Nwachinemere_CV\.pdf"/);
  assert.ok(html.includes(`<link rel="canonical" href="${siteUrl}"`));
  assert.doesNotMatch(html, /<meta name="robots"[^>]*noindex/i);
  assert.match(html, /"@type": "ProfilePage"/);
  assert.match(html, /"@type": "Person"/);
});

test('the person graph names every verified profile and keeps the description short', () => {
  const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1] ?? '';
  assert.ok(description.startsWith('Joshua Nwachinemere is an AI Engineer in the UK.'));
  assert.ok(description.length <= 160, `meta description is ${description.length} characters`);

  const jsonLd = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const person = jsonLd['@graph'].find((node) => node['@type'] === 'Person');
  assert.equal(person.name, 'Joshua Nwachinemere');
  assert.equal(person.alternateName, 'dk3yyyy');
  assert.equal(person.jobTitle, 'AI Engineer');
  assert.equal(person.identifier.propertyID, 'ORCID');
  assert.equal(person.identifier.value, '0009-0000-7388-3586');
  for (const url of [
    'https://github.com/dk3yyyy',
    'https://www.linkedin.com/in/joshua-nwachinemere/',
    'https://joshua-nwachinemere.hashnode.dev',
    'https://dev.to/dk3yyyy',
    'https://medium.com/@joshua-nwachinemere',
    'https://hackernoon.com/u/dk3yyyy',
    'https://orcid.org/0009-0000-7388-3586',
    'https://himalayas.app/@joshuanwachinemere',
    'https://www.crunchbase.com/person/joshua-nwachinemere',
  ]) assert.ok(person.sameAs.includes(url), `sameAs should include ${url}`);
});

test('publishes production-aligned social metadata and the approved landing-page card', () => {
  assert.equal(socialCard.subarray(1, 4).toString(), 'PNG');
  assert.equal(socialCard.readUInt32BE(16), 1200);
  assert.equal(socialCard.readUInt32BE(20), 630);
  assert.ok(html.includes(`<meta property="og:url" content="${siteUrl}"`));
  assert.ok(html.includes(`<meta property="og:image" content="${socialCardUrl}"`));
  assert.ok(html.includes(`<meta property="og:image:secure_url" content="${socialCardUrl}"`));
  assert.match(html, /<meta property="og:image:type" content="image\/png"/);
  assert.match(html, /<meta property="og:image:width" content="1200"/);
  assert.match(html, /<meta property="og:image:height" content="630"/);
  assert.match(html, /<meta property="og:image:alt" content="Portrait of Joshua Nwachinemere, AI Engineer, beside the words I build intelligent AI systems"/);
  assert.ok(html.includes(`<meta name="twitter:image" content="${socialCardUrl}"`));
  assert.match(html, /<meta name="twitter:image:alt" content="Portrait of Joshua Nwachinemere, AI Engineer, beside the words I build intelligent AI systems"/);
  assert.doesNotMatch(html, /og-card-v(?:[1-9]|1[0-5])\.png/);
});

test('all external new-tab links are protected and fragments resolve uniquely', () => {
  const targets = [...html.matchAll(/<a[^>]*target="_blank"[^>]*>/g)].map((match) => match[0]);
  assert.ok(targets.length >= 20);
  for (const anchor of targets) assert.match(anchor, /rel="noreferrer"/);
  const fragments = [...html.matchAll(/href="#([^"]+)"/g)].map((match) => match[1]);
  for (const fragment of new Set(fragments)) {
    assert.equal(occurrences(html, `id="${fragment}"`), 1, `Fragment #${fragment} must resolve once`);
  }
});

test('CV and identity artifacts remain intact', async () => {
  const pdf = await stat(new URL('../public/Joshua_Nwachinemere_CV.pdf', import.meta.url));
  const docx = await stat(new URL('../public/Joshua_Nwachinemere_CV.docx', import.meta.url));
  assert.ok(pdf.size > 1_000);
  assert.ok(docx.size > 1_000);
});

test('uses the approved JN monogram favicon in the portfolio visual system', () => {
  assert.match(html, /<link rel="icon" href="\/favicon\.svg\?v=8" type="image\/svg\+xml" \/>/);
  assert.match(favicon, /<title id="title">Joshua Nwachinemere monogram<\/title>/);
  assert.match(favicon, /<desc id="desc">A black JN monogram on the portfolio moss tile<\/desc>/);
  assert.match(favicon, /fill="#C7D5B2"/);
  assert.match(favicon, /fill="#111110"/);
  assert.match(favicon, />JN<\/text>/);
  assert.doesNotMatch(favicon, /Terminal window|terminal prompt/);
});

test('hero pipeline shows two real evaluation cases whose figures match the published report', async () => {
  const { PIPELINE } = await import('../src/pipeline-data.js');
  const observations = localReviewReportJson.observations.rag;
  assert.equal(PIPELINE.dots.length, localReviewReportJson.provenance.review_count);
  assert.deepEqual(PIPELINE.cases.map(({ id }) => id), ['undercooked-centers', 'parking-abstention']);
  for (const pipelineCase of PIPELINE.cases) {
    const observed = observations.find(({ case_id: id }) => id === pipelineCase.id);
    assert.ok(observed, `${pipelineCase.id} must be in the report`);
    assert.equal(pipelineCase.retrieved.length, localReviewReportJson.configuration.evidence_limit);
    pipelineCase.retrieved.forEach((review, index) => assert.ok(observed.retrieved_source_ids[index].startsWith(review.id), `${pipelineCase.id} retrieval order`));
    assert.equal(pipelineCase.hits.length, 5);
    assert.equal(pipelineCase.bert[0][0], '[CLS]');
    assert.equal(pipelineCase.bert.at(-1)[0], '[SEP]');
  }
  const answered = PIPELINE.cases[0];
  const answeredReport = observations.find(({ case_id: id }) => id === answered.id);
  assert.equal(answeredReport.outcome, 'answered');
  assert.equal(answered.cited, answeredReport.cited_source_ids.length);
  assert.equal(answered.stream.join(''), answeredReport.answer);
  const abstained = PIPELINE.cases[1];
  const abstainedReport = observations.find(({ case_id: id }) => id === abstained.id);
  assert.equal(abstainedReport.outcome, 'model_abstention_confirmed_after_repair');
  assert.equal(abstainedReport.repair_attempted, true);
  assert.equal(abstainedReport.cited_source_ids.length, 0);
  assert.equal(abstained.answer, abstainedReport.answer);
});

test('hero pipeline shows the real layer counts and the app instructions verbatim', async () => {
  const pipelineJs = await readFile(new URL('../src/pipeline.js', import.meta.url), 'utf8');
  const { PIPELINE } = await import('../src/pipeline-data.js');
  // Llama 3.2 3B has 28 decoder layers; mxbai-embed-large is a 24-layer encoder.
  assert.match(pipelineJs, /'<i><\/i>'\.repeat\(28\)/);
  assert.match(pipelineJs, /'<i><\/i>'\.repeat\(24\)/);
  assert.match(pipelineJs, /<small>28 layers<\/small>/);
  assert.match(pipelineJs, /<small>24 transformer layers<\/small>/);
  assert.doesNotMatch(pipelineJs, /repeat\(6\)/);
  assert.doesNotMatch(css, /\.p-layers i:nth-child\(n\+5\)/, 'phones show every layer, not a clipped stack');
  // The WordPiece line and the prompt instructions are the real ones.
  assert.ok(pipelineJs.includes('Answer only from the supplied reviews.'));
  assert.ok(pipelineJs.includes('Every factual claim cites a review number, like [1].'));
  assert.ok(pipelineJs.includes('If the reviews do not answer it, reply INSUFFICIENT_EVIDENCE.'));
  // The vector grid matches the vector it claims: 64 columns by 16 rows = 1,024 cells.
  assert.match(pipelineJs, /cols = 64, rows = 16/);
  assert.match(pipelineJs, /width="512" height="128"/);
  // Both cases name the token count that the data holds.
  for (const pipelineCase of PIPELINE.cases) {
    assert.ok(pipelineJs.includes(`${pipelineCase.bert.length} tokens`), `${pipelineCase.id} token count`);
  }
  assert.equal(PIPELINE.cases[0].stream.length, 72);
  assert.ok(pipelineJs.includes('72 tokens, one at a time'));
  // Focus tokens exist on both cases, so case 2's "parking" is highlighted like case 1's pieces.
  for (const pipelineCase of PIPELINE.cases) {
    assert.ok(pipelineCase.focus.bert.length > 0 && pipelineCase.focus.llama.length > 0, `${pipelineCase.id} focus`);
  }
  assert.deepEqual(PIPELINE.cases[1].check, { term: 'parking', text: 'not mentioned in any of the 5' });
});

test('hero pipeline hit labels never print over each other', async () => {
  const { cloud } = await import('../src/pipeline.js');
  const { PIPELINE } = await import('../src/pipeline-data.js');
  const width = 5.6;
  for (const pipelineCase of PIPELINE.cases) {
    const svg = cloud(pipelineCase);
    const labels = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)" text-anchor="(start|end)">(\d+)<\/text>/g)].map(([, x, y, anchor, n]) => {
      const left = anchor === 'start' ? Number(x) : Number(x) - width;
      return { n, left, right: left + width, top: Number(y) - 7.6, bottom: Number(y) + 2.8 };
    });
    assert.equal(labels.length, 5);
    for (const label of labels) {
      assert.ok(label.left >= 0 && label.right <= 360 && label.top >= 0 && label.bottom <= 150, `label ${label.n} stays inside the cloud`);
    }
    for (let i = 0; i < labels.length; i += 1) {
      for (let j = i + 1; j < labels.length; j += 1) {
        const a = labels[i];
        const b = labels[j];
        const overlapping = Math.min(a.right, b.right) > Math.max(a.left, b.left) && Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top);
        assert.ok(!overlapping, `labels ${a.n} and ${b.n} overlap in ${pipelineCase.id}`);
      }
    }
  }
});

test('phone hero actions have no one-sided gutter', () => {
  const rule = css.match(/\.hero-actions \{[^}]*\}/g) ?? [];
  for (const declaration of rule) {
    assert.doesNotMatch(declaration, /padding-right|padding-left|padding:/, `one-sided padding makes the button stack look off-centre: ${declaration}`);
  }
});

test('the phone launcher stays compact and the last ledger row keeps the stacked layout', () => {
  const start = css.indexOf('.assistant-widget { right: 14px');
  const phone = css.slice(css.lastIndexOf('@media', start), start + 900);
  assert.match(phone, /@media \(max-width: 620px\)/);
  assert.match(phone, /\.assistant-launcher \{ width: 46px/);
  assert.match(phone, /\.assistant-launcher > span:last-child \{ display: none; \}/);
  // The overlap hide applies at every width: short desktop windows put the launcher
  // over the pipeline's play/pause button and report link, not only over phone buttons.
  assert.match(css, /^\.assistant-widget--over-actions \{ pointer-events: none; \}$/m);
  assert.match(css, /^\.assistant-widget--over-actions \.assistant-launcher \{ opacity: 0; visibility: hidden; pointer-events: none; \}$/m);
  assert.doesNotMatch(css, /max-height: 820px/);
  assert.doesNotMatch(css, /\.ledger-list li:last-child a \{/);
});

test('hero pipeline has a still fallback, a pause control and stops when not watched', async () => {
  const pipelineJs = await readFile(new URL('../src/pipeline.js', import.meta.url), 'utf8');
  const figure = html.match(/<figure class="pipeline"[\s\S]*?<\/figure>/)?.[0] ?? '';
  assert.ok(figure.includes('class="p-static"'), 'Still frame for no JavaScript and reduced motion');
  assert.match(figure, /data-pipe-toggle[^>]*aria-label="Play the pipeline animation"[^>]*hidden/);
  assert.match(figure, /aria-describedby="pipeline-description"/);
  assert.match(figure, /href="%BASE_URL%evaluation\/">Open the evaluation report<\/a>/);
  assert.match(mainJs, /import '\.\/pipeline\.js';/);
  assert.match(pipelineJs, /prefers-reduced-motion: reduce/);
  assert.match(pipelineJs, /visibilitychange/);
  assert.match(pipelineJs, /IntersectionObserver/);
  assert.doesNotMatch(pipelineJs, /setInterval|innerHTML\s*=\s*[^;]*\+\s*(?:location|document\.cookie)/);
  assert.match(css, /\.pipeline\.is-paused \.pipe-stage \*/);
});

test('the assistant never triggers iOS Safari focus zoom', () => {
  const touchRule = css.match(/@media \(hover: none\) and \(pointer: coarse\), \(max-width: 620px\) \{\s*\.assistant-input-row textarea \{ font-size: (\d+)px/);
  assert.ok(touchRule, 'Touch screens need their own question-box font size');
  assert.ok(Number(touchRule[1]) >= 16, 'iOS zooms into fields under 16px');
  assert.doesNotMatch(html, /name="viewport"[^>]*(?:maximum-scale|user-scalable=no)/, 'Pinch zoom must stay available');
  assert.match(html, /<h2 id="assistant-title" tabindex="-1">Ask Joshua<\/h2>/);
  assert.match(mainJs, /touchScreen\.matches && assistantTitle\) assistantTitle\.focus/);
  assert.doesNotMatch(mainJs, /if \(open\) window\.requestAnimationFrame\(\(\) => assistantInput\?\.focus\(\)\)/);
});

test('the email button offers the address when no mail app answers', () => {
  assert.match(html, /<p class="email-fallback" data-email-fallback role="status" hidden>/);
  assert.match(html, /<button class="email-copy" type="button">Copy email address<\/button>/);
  // The address stays out of static markup, so scrapers and the private-email test keep their guarantee.
  assert.doesNotMatch(html, /email-address">[^<]*@/);
  // A mailto that never hands off leaves the page visible; only then is the fallback
  // revealed, and scrolled into view in case it opened below the fold.
  assert.match(mainJs, /if \(document\.visibilityState !== 'visible' \|\| !emailFallback\) return;\s*emailFallback\.hidden = false;/);
  assert.match(mainJs, /emailFallback\.scrollIntoView\(\{ block: 'nearest' \}\)/);
  assert.match(mainJs, /replace\(\/\^mailto:\/, ''\)\.split\('\?'\)\[0\]/);
  assert.match(mainJs, /navigator\.clipboard\.writeText\(address\)/);
  assert.match(css, /\.email-fallback\[hidden\] \{ display: none; \}/);
});


test('the hero word rotates only through phrases the projects back, and only while the hero is playing', async () => {
  const { readFile } = await import('node:fs/promises');
  const source = await readFile(new URL('../src/hero-words.js', import.meta.url), 'utf8');
  const main = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  const { HERO_WORDS } = await import('../src/hero-words.js');
  assert.deepEqual(HERO_WORDS, ['Intelligent', 'Context-aware', 'Self-checking', 'Privacy-first', 'Human-guided', 'Well-tested']);
  assert.match(main, /import '\.\/hero-words\.js';/);
  // Shares the pipeline's state: its pause button, off-screen pausing and reduced motion.
  assert.match(source, /classList\.contains\('is-live'\)/);
  assert.match(source, /classList\.contains\('is-paused'\)/);
  assert.match(source, /visibilitychange/);
  assert.doesNotMatch(source, /setInterval/);
});


test('review pass: real evidence vignettes, current numbers and fair wording', () => {
  // the citation vignette shows a real Local Review answer, not a code example
  assert.match(html, /The grease problem in negative reviews is severe\. \[1\]\[2\]\[3\]/);
  assert.doesNotMatch(html, /Guests report a cold center/);
  assert.ok(html.includes('<span>[1] review_9671a6</span><span>[2] review_e58826</span><span>[3] review_182d10</span>'));
  assert.doesNotMatch(html, /The retry limit moved into config\.js/);
  assert.match(html, /data-count-to="0\.923"/);
  assert.match(html, /53\.03% against a 44\.47% majority baseline/);
  assert.doesNotMatch(html, /bookmaker|log loss|worse than the bookmaker's/i);
  assert.ok(html.includes('Hybrid Recall@5 0.923'));
  // the homepage metric panel carries no provenance caveat under the bars
  assert.doesNotMatch(html, /class="metric-source"/);
  assert.doesNotMatch(html, /uncommitted changes|13 December 2026 run/);
  assert.ok(html.includes('held-out'));
  assert.doesNotMatch(html, /so it did not beat the market/);
  // open source leads with who merged the work, Microsoft second
  assert.match(html, /<p class="ledger-names">OpenAI<br>Microsoft<br>Pydantic<br>Apache Arrow<\/p>/);
  assert.match(html, /<h3>merged my contributions<\/h3>/);
  assert.ok(textOnly.includes('Pull requests accepted by other maintainers, including OpenAI and Microsoft.'));
  assert.doesNotMatch(html, /class="ledger-number"/);
  const order = [...html.matchAll(/class="contribution-row" href="([^"]+)"/g)].map((m) => m[1]);
  assert.match(order[0], /openai-agents-python\/pull\/3991$/);
  assert.match(order[1], /microsoft\/agent-framework\/pull\/7391$/);
  // Bug Hunter (AI) before the Telegram downloader; MSc first in Background
  assert.ok(html.indexOf('id="project-bug-hunter"') < html.indexOf('id="project-downloader"'));
  const bg = html.slice(html.indexOf('id="background"'));
  assert.ok(bg.indexOf('MSc Artificial Intelligence') < bg.indexOf('Founder, VolyxAI'));
  assert.equal((html.match(/class="card-metric"/g) || []).length, 3);
  assert.doesNotMatch(html, /class="writing-arrow"/);
});

test('markup has no inline style attributes', () => {
  assert.doesNotMatch(html, /\sstyle="/);
});

test('scroll animations play once and never hide content without motion', async () => {
  const reveal = await readFile(new URL('../src/reveal.js', import.meta.url), 'utf8');
  const main = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /import '\.\/reveal\.js';/);
  assert.match(reveal, /prefers-reduced-motion: reduce/);
  assert.match(reveal, /observer\.unobserve\(entry\.target\)/);
  assert.doesNotMatch(reveal, /setInterval/);
  // hidden states exist only behind html[data-motion], which reduced motion never sets
  for (const rule of css.match(/[^}]*opacity: 0[^}]*\}/g).filter((r) => /\.reveal|is-in/.test(r))) {
    assert.match(rule, /html\[data-motion\]/, rule);
  }
  assert.match(css, /\.p-typed span \{ white-space: normal; \}/);
  assert.match(css, /\.pipe-caption \{ margin-right: 54px; \}/);
});


test('a hand-drawn arrow points at the evaluation report link', () => {
  assert.match(html, /class="pipe-eval"><a class="text-link" href="%BASE_URL%evaluation\/">Open the evaluation report<\/a><svg class="eval-arrow"/);
  assert.match(html, /d="M8 64 C 46 72, 98 62, 128 22"/);
  assert.match(css, /\.pipe-eval \{ position: relative; display: inline-block; margin-left: auto; \}/);
  assert.match(css, /html\[data-motion\] \.eval-arrow \.eval-shaft \{/);
  assert.doesNotMatch(css, /\.eval-arrow \{[^}]*scaleX\(-1\)/, 'the arrow should stay unmirrored and point at the right-aligned link');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.eval-arrow \.eval-shaft, \.eval-arrow \.eval-head \{ stroke-dashoffset: 0; animation: none; \} \}/);
});

test('the guide robot is drawn once, decorative, and has a pose for every mood', () => {
  assert.equal((html.match(/<svg class="guide"/g) ?? []).length, 1, 'the panel header gets a copy from the script');
  assert.match(html, /<span class="assistant-launcher-mark" aria-hidden="true">\s*<svg class="guide"/);
  assert.match(html, /data-guide-seat aria-hidden="true"/);
  for (const mood of ['idle', 'reading', 'thinking', 'happy', 'sorry']) {
    assert.ok(css.includes(`[data-mood="${mood}"]`), `missing pose for ${mood}`);
    assert.ok(mainJs.includes(`setMood('${mood}'`), `mood never used: ${mood}`);
  }
});
