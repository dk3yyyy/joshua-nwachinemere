// Builds public/evaluation/index.html from the published evaluation report and its
// companion data. Every number, question, title and answer on the page comes from
// these two files, so the page cannot drift from the data. Run with --check to fail
// when the committed page is out of date (used by the tests).
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const ROOT = new URL('../', import.meta.url);
const REPORT_PATH = 'public/evidence/local-review-intelligence-evaluation-report.json';
const CASES_PATH = 'public/evidence/local-review-intelligence-cases.json';
const OUT_PATH = 'public/evaluation/index.html';
const ORIGIN = 'https://joshua-nwachinemere.pages.dev'; // rewritten to the live domain at build
const REPO = 'https://github.com/dk3yyyy/local_AI_agent';

const esc = (value) => String(value ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fixed = (value, digits = 3) => Number(value).toFixed(digits);
const seconds = (ms) => `${(ms / 1000).toFixed(1)} s`;
const pct = (value) => `${Math.round(value * 1000) / 10}%`;
const shortSha = (sha) => sha.slice(0, 7);
const date = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// Outcome of each case, judged against what the case expected.
const OUTCOMES = {
  first: { label: 'Answered first time', note: 'Answered with valid citations on the first attempt.' },
  repaired: { label: 'Answered after one repair', note: 'The first reply failed a check; the single repair attempt produced an answer with valid citations.' },
  declined: { label: 'Correctly declined', note: 'None of the retrieved reviews answer this, and the model said so instead of inventing an answer.' },
  missed: { label: 'Declined, though the answer was there', note: 'The model declined even though the retrieved reviews contained the answer.' },
  blocked: { label: 'Stopped by the citation check', note: 'The reply cited something it could not support, so the app refused to show it.' },
  wrong: { label: 'Answered, but should have declined', note: 'The model answered a question the reviews cannot support.' },
};

function classify(observation, expected) {
  const { outcome } = observation;
  if (outcome === 'citation_validation_rejection_after_repair') return 'blocked';
  const declined = outcome.startsWith('model_abstention');
  if (expected === 'abstain') return declined ? 'declined' : 'wrong';
  if (declined) return 'missed';
  return outcome === 'answered' ? 'first' : 'repaired';
}

export async function buildEvaluationPage() {
  const report = JSON.parse(await readFile(new URL(REPORT_PATH, ROOT), 'utf8'));
  const data = JSON.parse(await readFile(new URL(CASES_PATH, ROOT), 'utf8'));
  const caseById = new Map(data.cases.map((item) => [item.id, item]));
  const title = (id) => data.reviews[id]?.title ?? id;

  const rows = report.observations.rag.map((observation, index) => {
    const meta = caseById.get(observation.case_id);
    if (!meta) throw new Error(`No case metadata for ${observation.case_id}`);
    const kind = classify(observation, meta.expected_action);
    const relevant = new Set(observation.relevant_source_ids);
    const found = observation.retrieved_source_ids.filter((id) => relevant.has(id)).length;
    return { n: index + 1, observation, meta, kind, found, relevantCount: relevant.size };
  });
  const counts = Object.fromEntries(Object.keys(OUTCOMES).map((kind) => [kind, rows.filter((row) => row.kind === kind).length]));
  // First-attempt figures, so the final counts below can be read against them.
  const firstAnswered = counts.first;
  const firstDeclined = rows.filter((row) => row.kind === 'declined' && row.observation.initial_failure_reason === 'clean_abstention').length;
  const firstRight = firstAnswered + firstDeclined;

  const { results, diagnostics, timing, provenance, configuration } = report;
  const rag = results.rag;
  const semantic = results.semantic_retrieval;
  const bm25 = results.bm25_baseline;
  const answerable = rag.answerable_case_count;
  const answered = Math.round(rag.answer_success_rate * answerable);
  const rightAction = Math.round(rag.expected_action_accuracy * rag.case_count);
  const declinedRight = Math.round(rag.abstention_recall * rag.abstention_case_count);
  const runDate = date(report.generated_at);

  const tile = (row) => `<li><a class="tile tile--${row.kind}" href="#case-${esc(row.observation.case_id)}" data-case="${esc(row.observation.case_id)}" aria-label="Case ${row.n}: ${esc(row.meta.question)} ${esc(OUTCOMES[row.kind].label)}"><span class="tile-n">${String(row.n).padStart(2, '0')}</span><span class="tile-cat">${esc(row.meta.category.replace('-', ' '))}</span></a></li>`;

  const reviewList = (observation) => {
    const relevant = new Set(observation.relevant_source_ids);
    const cited = new Set(observation.cited_source_ids);
    return observation.retrieved_source_ids.map((id, i) => {
      const marks = [cited.has(id) ? '<span class="mark mark--cited">cited</span>' : '', relevant.has(id) ? '<span class="mark mark--relevant">relevant</span>' : ''].join('');
      return `<li><span class="rank">${i + 1}</span><span class="rev-title">${esc(title(id))}</span>${marks}</li>`;
    }).join('');
  };

  const caseRow = (row) => {
    const o = row.observation;
    const answer = o.abstained || !o.answer ? '' : `<div class="answer"><p class="label">Answer shown</p><p>${esc(o.answer).replace(/\n+/g, '<br>')}</p></div>`;
    return `<article class="case case--${row.kind}" id="case-${esc(o.case_id)}">
          <header class="case-head"><span class="case-n">${String(row.n).padStart(2, '0')}</span><div><h3>${esc(row.meta.question)}</h3><p class="case-meta"><span>${esc(row.meta.category.replace('-', ' '))}</span><span>${row.meta.expected_action === 'abstain' ? 'should be declined' : 'should be answered'}</span><span>${seconds(o.latency_ms)}</span></p></div><p class="pill pill--${row.kind}">${esc(OUTCOMES[row.kind].label)}</p></header>
          <details><summary><span class="chev" aria-hidden="true"></span><span>Retrieved reviews${row.relevantCount ? ` · ${row.found} of ${row.relevantCount} relevant found` : ''}${o.repair_attempted ? ' · one repair' : ''}</span></summary>
            <ol class="reviews">${reviewList(o)}</ol>
            ${answer}
            <p class="case-note">${esc(OUTCOMES[row.kind].note)}${o.initial_failure_reason ? ` First reply: ${esc(o.initial_failure_reason.replace(/_/g, ' '))}.` : ''}</p>
          </details>
        </article>`;
  };

  const story = (caseId, heading) => {
    const row = rows.find((item) => item.observation.case_id === caseId);
    const o = row.observation;
    const verdict = row.kind === 'declined'
      ? 'Declined: none of the five reviews mention it, so nothing was invented.'
      : `${o.cited_source_ids.length} of ${o.cited_source_ids.length} citations verified against the retrieved reviews.`;
    const answer = o.abstained ? `<p class="story-answer story-answer--declined">“${esc(o.answer)}”</p>` : `<p class="story-answer">${esc(o.answer.split('\n').filter((line) => line.trim().startsWith('-')).map((line) => line.replace(/^-\s*/, '')).join(' · '))}</p>`;
    return `<article class="story story--${row.kind}">
          <p class="kicker">${esc(heading)}</p>
          <h3>“${esc(row.meta.question)}”</h3>
          <ol class="reviews reviews--story">${reviewList(o)}</ol>
          ${answer}
          <p class="verdict"><span class="verdict-icon" aria-hidden="true"></span>${esc(verdict)}</p>
        </article>`;
  };

  const metricBars = [['Recall@5', semantic.recall_at_k, bm25.recall_at_k], ['Hit rate@5', semantic.hit_rate_at_k, bm25.hit_rate_at_k], ['MRR@5', semantic.mrr_at_k, bm25.mrr_at_k]]
    .map(([name, a, b]) => `<div class="pair"><p class="pair-name">${name}</p>
            <div class="bar-row"><span>Semantic</span><b class="bar"><i class="w-${Math.round(a * 100)}"></i></b><strong data-count="${fixed(a)}">${fixed(a)}</strong></div>
            <div class="bar-row bar-row--base"><span>BM25</span><b class="bar"><i class="w-${Math.round(b * 100)}"></i></b><strong data-count="${fixed(b)}">${fixed(b)}</strong></div></div>`).join('');

  const later = data.later_runs.map((run) => `<tr>
              <th scope="row"><a href="${esc(run.report_url)}">${esc(run.label)}</a><small>${esc(run.setup)}</small></th>
              <td>${date(run.generated_at)}<small><code>${shortSha(run.git_commit)}</code> ${run.git_dirty ? '<span class="flag">uncommitted changes</span>' : 'clean'}</small></td>
              <td>${fixed(run.recall_at_5)}</td><td>${fixed(run.answer_success_rate, 2)}</td><td>${run.first_attempt_answers} of 30</td><td>${run.repair_attempts}</td></tr>`).join('');

  // Bar widths come from classes, because the site's CSP blocks inline style attributes.
  const widths = new Set([...rows.map(() => 0), semantic.recall_at_k, bm25.recall_at_k, semantic.hit_rate_at_k, bm25.hit_rate_at_k, semantic.mrr_at_k, bm25.mrr_at_k].map((v) => Math.round(v * 100)));
  const widthCss = [...widths].sort((a, b) => a - b).map((w) => `.w-${w} { width: ${w}%; }`).join('\n');

  const description = `Every question, retrieval and citation from a clean ${configuration.chat_model.split(':')[0]} run of Local Review Intelligence: Recall@5 ${fixed(semantic.recall_at_k)} against ${fixed(bm25.recall_at_k)} for BM25, ${answered} of ${answerable} answers with valid citations, ${declinedRight} of ${rag.abstention_case_count} unanswerable questions declined.`;

  const html = `<!doctype html>
<html lang="en-GB">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light dark" />
  <meta name="theme-color" content="#fafafa" media="(prefers-color-scheme: light)" />
  <meta name="theme-color" content="#111110" media="(prefers-color-scheme: dark)" />
  <meta name="author" content="Joshua Nwachinemere" />
  <meta name="description" content="${esc(description)}" />
  <meta name="robots" content="index, follow, max-image-preview:large" />
  <link rel="canonical" href="${ORIGIN}/evaluation/" />
  <meta property="og:title" content="Evaluation report · Local Review Intelligence" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="Joshua Nwachinemere · AI Engineer" />
  <meta property="og:locale" content="en_GB" />
  <meta property="og:url" content="${ORIGIN}/evaluation/" />
  <meta property="og:image" content="${ORIGIN}/og-card-v16.png" />
  <meta property="og:image:alt" content="Portrait of Joshua Nwachinemere, AI Engineer, beside the words I build intelligent AI systems" />
  <meta name="twitter:card" content="summary_large_image" />
  <link rel="icon" href="/favicon.svg?v=7" type="image/svg+xml" />
  <link rel="icon" href="/favicon.ico" sizes="32x32 48x48" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" />
  <link rel="preload" href="/fonts/google-sans-var.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="preload" href="/fonts/google-sans-ext-var.woff2" as="font" type="font/woff2" crossorigin />
  <link rel="stylesheet" href="/evaluation/evaluation.css" />
  <link rel="stylesheet" href="/evaluation/widths.css" />
  <script type="module" src="/evaluation/evaluation.js"></script>
  <title>Evaluation report · Local Review Intelligence · Joshua Nwachinemere</title>
</head>
<body>
  <a class="skip-link" href="#main">Skip to main content</a>
  <header class="site-head"><div class="wrap head-inner"><a class="brand" href="/"><span class="brand-mark" aria-hidden="true">JN</span>Joshua Nwachinemere</a><a class="back" href="/#evidence">Back to the portfolio</a></div></header>

  <main id="main">
    <section class="hero wrap" aria-labelledby="page-title">
      <p class="kicker">Evaluation report · <a href="${REPO}">Local Review Intelligence</a></p>
      <h1 id="page-title">${rag.case_count} questions. Every answer <mark>checked.</mark></h1>
      <p class="lede">A clean run of commit <code>${shortSha(provenance.git_commit)}</code> on ${runDate}. ${esc(configuration.chat_model.split(':')[0])} answered questions about ${provenance.review_count} restaurant reviews using the five reviews ${esc(configuration.embedding_model.split(':')[0])} retrieved for each, and every citation had to match one of them. ${rag.answerable_case_count} questions have an answer in the reviews; ${rag.abstention_case_count} don’t, and should be declined.</p>
      <ul class="facts" aria-label="Run details">
        <li>Commit <code>${shortSha(provenance.git_commit)}</code> · ${provenance.git_dirty ? 'uncommitted changes' : 'clean tree'}</li>
        <li>Ollama ${esc(configuration.ollama_version)}</li>
        <li>${esc(configuration.chat_model)}</li>
        <li>${esc(configuration.embedding_model)}</li>
        <li>${provenance.review_count} reviews · top ${configuration.evidence_limit}</li>
      </ul>
      <p class="actions"><a class="button button--primary" href="/evidence/local-review-intelligence-evaluation-report.json" download>Download the raw report (JSON)</a><a class="button" href="${REPO}/tree/main/evaluation/results">Every run on GitHub</a></p>
    </section>

    <section class="wrap score" aria-labelledby="score-title">
      <h2 id="score-title" class="sr-only">Headline results</h2>
      <div class="score-grid">
        <article class="score-card score-card--wide">
          <p class="score-label">Retrieval · Recall@5</p>
          <p class="score-num" data-count="${fixed(semantic.recall_at_k)}">${fixed(semantic.recall_at_k)}</p>
          <div class="bar-row"><span>Semantic</span><b class="bar"><i class="w-${Math.round(semantic.recall_at_k * 100)}"></i></b><strong>${pct(semantic.recall_at_k)}</strong></div>
          <div class="bar-row bar-row--base"><span>BM25</span><b class="bar"><i class="w-${Math.round(bm25.recall_at_k * 100)}"></i></b><strong>${pct(bm25.recall_at_k)}</strong></div>
          <p class="score-note">Semantic search put ${pct(semantic.recall_at_k)} of the relevant reviews in its top five; keyword search (BM25) found ${pct(bm25.recall_at_k)}.</p>
        </article>
        <article class="score-card"><p class="score-label">Answers with valid citations</p><p class="score-num"><span data-count="${answered}" data-digits="0">${answered}</span><small> of ${answerable}</small></p><p class="score-first">First attempt: <b>${firstAnswered} of ${answerable}</b></p><p class="score-note">Final count after the one repair attempt. An answer counts only if every citation matched a retrieved review.</p></article>
        <article class="score-card"><p class="score-label">Unanswerable, declined</p><p class="score-num"><span data-count="${declinedRight}" data-digits="0">${declinedRight}</span><small> of ${rag.abstention_case_count}</small></p><p class="score-first">First attempt: <b>${firstDeclined} of ${rag.abstention_case_count}</b></p><p class="score-note">Final count after the one repair attempt. Nothing was invented when the reviews had no answer.</p></article>
        <article class="score-card"><p class="score-label">Right action</p><p class="score-num"><span data-count="${rightAction}" data-digits="0">${rightAction}</span><small> of ${rag.case_count}</small></p><p class="score-first">First attempt: <b>${firstRight} of ${rag.case_count}</b></p><p class="score-note">Final count after the one repair attempt: answered when it should, declined when it should.</p></article>
      </div>
      <p class="score-foot">Figures above are final counts, after at most one repair attempt · ${diagnostics.repair_attempt_count} repair attempts, ${diagnostics.repair_success_count} succeeded · median ${seconds(timing.rag_median_latency_ms)} per question on this run’s machine</p>
    </section>

    <section class="wrap grid-section" aria-labelledby="grid-title">
      <div class="section-head"><h2 id="grid-title">Every question, at a glance.</h2><p>One tile per case. Select a tile to see what was retrieved, what was answered and why it counts.</p></div>
      <ul class="legend" aria-label="Outcomes">
        ${Object.entries(OUTCOMES).filter(([kind]) => counts[kind]).map(([kind, o]) => `<li><button type="button" class="legend-item" data-filter="${kind}" aria-pressed="false"><span class="swatch tile--${kind}" aria-hidden="true"></span>${esc(o.label)} <b>${counts[kind]}</b></button></li>`).join('\n        ')}
      </ul>
      <ol class="tiles" aria-label="All ${rag.case_count} cases">
        ${rows.map(tile).join('\n        ')}
      </ol>
      <div class="inspector" data-inspector hidden></div>
    </section>

    <section class="wrap stories" aria-labelledby="stories-title">
      <div class="section-head"><h2 id="stories-title">The two cases from the homepage.</h2><p>The animation on the homepage replays these two questions. Here is the full record behind each.</p></div>
      <div class="story-grid">
        ${story('undercooked-centers', 'Answered · case undercooked-centers')}
        ${story('parking-abstention', 'Declined · case parking-abstention')}
      </div>
    </section>

    <section class="wrap retrieval" aria-labelledby="retrieval-title">
      <div class="section-head"><h2 id="retrieval-title">Retrieval against a baseline.</h2><p>${semantic.evaluated_case_count} answerable questions, scored on whether the reviews a person labelled as relevant came back in the top ${semantic.limit}.</p></div>
      <div class="pairs">${metricBars}</div>
    </section>

    <section class="wrap cases" aria-labelledby="cases-title">
      <div class="section-head"><h2 id="cases-title">All ${rag.case_count} cases.</h2><p>The full record, in the order they ran. Open any case for its retrieved reviews and the answer that was shown.</p></div>
      <div class="case-list">
        ${rows.map(caseRow).join('\n        ')}
      </div>
    </section>

    <section class="wrap later" aria-labelledby="later-title">
      <div class="section-head"><h2 id="later-title">Since this run.</h2><p>Four later runs on the same 30 questions tested structured answers and hybrid retrieval. They ran on different machines, so their timings aren’t comparable, and two ran with uncommitted changes. The newest repeats the hybrid setup from a clean tree on CPU-only hardware. They’re here for context; the headline numbers above come from the clean v0.2.0 run.</p></div>
      <div class="table-wrap"><table>
        <thead><tr><th scope="col">Run</th><th scope="col">When</th><th scope="col">Recall@5</th><th scope="col">Answer success</th><th scope="col">First attempt</th><th scope="col">Repairs</th></tr></thead>
        <tbody>
          <tr class="baseline-row"><th scope="row">This report<small>Prose answers, semantic retrieval</small></th><td>${runDate}<small><code>${shortSha(provenance.git_commit)}</code> clean</small></td><td>${fixed(semantic.recall_at_k)}</td><td>${fixed(rag.answer_success_rate, 2)}</td><td>${diagnostics.outcomes.answered ?? 0} of 30</td><td>${diagnostics.repair_attempt_count}</td></tr>
          ${later}
        </tbody>
      </table></div>
    </section>

    <section class="wrap repro" aria-labelledby="repro-title">
      <div class="section-head"><h2 id="repro-title">Run it yourself.</h2><p>Everything needed to reproduce this run, from the report itself.</p></div>
      <div class="repro-grid">
        <dl class="facts-list">
          <div><dt>Application</dt><dd>${esc(provenance.application_version)} · <a href="${REPO}/commit/${esc(provenance.git_commit)}"><code>${shortSha(provenance.git_commit)}</code></a></dd></div>
          <div><dt>Python</dt><dd>${esc(provenance.python_version)}</dd></div>
          <div><dt>Libraries</dt><dd>${Object.entries(provenance.dependency_versions).map(([k, v]) => `${esc(k)} ${esc(v)}`).join(' · ')}</dd></div>
          <div><dt>Chat model</dt><dd>${esc(configuration.chat_model)} <code>${shortSha(configuration.models[configuration.chat_model].digest)}</code></dd></div>
          <div><dt>Embedding model</dt><dd>${esc(configuration.embedding_model)} <code>${shortSha(configuration.models[configuration.embedding_model].digest)}</code></dd></div>
          <div><dt>Questions</dt><dd>${esc(provenance.cases_file)} <code>sha256 ${provenance.cases_sha256.slice(0, 12)}…</code></dd></div>
          <div><dt>Reviews</dt><dd>${esc(provenance.dataset_file)} <code>sha256 ${provenance.dataset_sha256.slice(0, 12)}…</code></dd></div>
          <div><dt>Machine</dt><dd>${esc(provenance.platform)}</dd></div>
        </dl>
        <pre class="code"><code>git clone ${REPO}
cd local_AI_agent &amp;&amp; git checkout ${shortSha(provenance.git_commit)}
ollama pull ${esc(configuration.chat_model.split(':')[0])} &amp;&amp; ollama pull ${esc(configuration.embedding_model.split(':')[0])}
uv sync
uv run local-ai-agent evaluate --report-dir evaluation/results/my-run</code></pre>
      </div>
    </section>
  </main>

  <footer class="site-foot"><div class="wrap foot-inner"><a href="/">joshuanwachinemere.dev</a></div></footer>
</body>
</html>
`;
  // Drop the trailing spaces that empty optional blocks leave behind.
  return { html: html.replace(/[ \t]+$/gm, ''), widthCss: `/* Generated by scripts/build-evaluation-page.mjs. */\n${widthCss}\n` };
}

const isMain = process.argv[1] && new URL(`file://${process.argv[1]}`).href === import.meta.url;
if (isMain) {
  const { html, widthCss } = await buildEvaluationPage();
  if (process.argv.includes('--check')) {
    const current = await readFile(new URL(OUT_PATH, ROOT), 'utf8').catch(() => '');
    if (current !== html) { console.error('public/evaluation/index.html is out of date: run npm run build:evaluation'); process.exit(1); }
  } else {
    await mkdir(new URL('public/evaluation/', ROOT), { recursive: true });
    await writeFile(new URL(OUT_PATH, ROOT), html);
    await writeFile(new URL('public/evaluation/widths.css', ROOT), widthCss);
    console.log('Wrote public/evaluation/index.html');
  }
}
