import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { buildEvaluationPage } from '../scripts/build-evaluation-page.mjs';

const page = await readFile(new URL('../public/evaluation/index.html', import.meta.url), 'utf8');
const widths = await readFile(new URL('../public/evaluation/widths.css', import.meta.url), 'utf8');
const report = JSON.parse(await readFile(new URL('../public/evidence/local-review-intelligence-evaluation-report.json', import.meta.url), 'utf8'));
const data = JSON.parse(await readFile(new URL('../public/evidence/local-review-intelligence-cases.json', import.meta.url), 'utf8'));
const css = await readFile(new URL('../public/evaluation/evaluation.css', import.meta.url), 'utf8');
const homeCss = await readFile(new URL('../src/styles.css', import.meta.url), 'utf8');

test('the committed report page is exactly what the generator builds from the data', async () => {
  const built = await buildEvaluationPage();
  assert.equal(page, built.html, 'public/evaluation/index.html is stale: run npm run build:evaluation');
  assert.equal(widths, built.widthCss);
});

test('companion data matches the published report it describes', () => {
  assert.equal(data.source.git_commit, report.provenance.git_commit);
  assert.equal(data.source.cases_sha256, report.provenance.cases_sha256);
  assert.equal(data.source.dataset_sha256, report.provenance.dataset_sha256);
  assert.deepEqual(new Set(data.cases.map((c) => c.id)), new Set(report.observations.rag.map((o) => o.case_id)));
  for (const o of report.observations.rag) {
    for (const id of [...o.retrieved_source_ids, ...o.relevant_source_ids, ...o.cited_source_ids]) assert.ok(data.reviews[id], `missing title for ${id}`);
  }
});

test('every case appears once, and the outcome tiles add up to the reported results', () => {
  for (const o of report.observations.rag) {
    assert.equal((page.match(new RegExp(`id="case-${o.case_id}"`, 'g')) || []).length, 1, o.case_id);
  }
  const count = (kind) => (page.match(new RegExp(`class="tile tile--${kind}"`, 'g')) || []).length;
  const rag = report.results.rag;
  assert.equal(count('first') + count('repaired') + count('declined') + count('missed') + count('blocked') + count('wrong'), rag.case_count);
  assert.equal(count('first') + count('repaired'), Math.round(rag.answer_success_rate * rag.answerable_case_count));
  assert.equal(count('declined'), Math.round(rag.abstention_recall * rag.abstention_case_count));
  assert.equal(count('first'), report.diagnostics.outcomes.answered);
});

test('headline numbers on the page come from the report', () => {
  assert.match(page, /data-count="0\.913">0\.913</);
  assert.match(page, /Semantic search put 91\.3% of the relevant reviews in its top five; keyword search \(BM25\) found 77%\./);
  assert.match(page, /<span data-count="22" data-digits="0">22<\/span><small> of 25<\/small>/);
  assert.match(page, /Commit <code>25b65ff<\/code> · clean tree/);
});

test('headline counts are labelled as final, with the first-attempt figures beside them', () => {
  const o = report.observations.rag;
  const expected = new Map(data.cases.map((c) => [c.id, c.expected_action]));
  const firstAnswered = o.filter((x) => expected.get(x.case_id) !== 'abstain' && x.outcome === 'answered').length;
  const firstDeclined = o.filter((x) => expected.get(x.case_id) === 'abstain' && x.outcome.startsWith('model_abstention') && x.initial_failure_reason === 'clean_abstention').length;
  assert.match(page, new RegExp(`First attempt: <b>${firstAnswered} of 25</b>`));
  assert.match(page, new RegExp(`First attempt: <b>${firstDeclined} of 5</b>`));
  assert.match(page, new RegExp(`First attempt: <b>${firstAnswered + firstDeclined} of 30</b>`));
  assert.match(page, /Final count after the one repair attempt/);
  assert.ok(page.includes('Figures above are final counts, after at most one repair attempt'));
});

test('later runs are shown with honest provenance', () => {
  for (const run of data.later_runs) {
    assert.ok(page.includes(run.report_url));
    if (run.git_dirty) assert.ok(page.includes(`<code>${run.git_commit.slice(0, 7)}</code> <span class="flag">uncommitted changes</span>`), run.id);
  }
  assert.match(page, /two ran with uncommitted changes/);
});

test('the page works under the site CSP and without JavaScript', () => {
  assert.doesNotMatch(page, /\sstyle="/);
  assert.doesNotMatch(page, /<script(?![^>]*\ssrc=)[^>]*>/);
  assert.match(page, /<script type="module" src="\/evaluation\/evaluation\.js"><\/script>/);
  assert.match(page, /href="\/evidence\/local-review-intelligence-evaluation-report\.json" download>Download the raw report \(JSON\)<\/a>/);
  // Every case is in the HTML itself, so nothing depends on JavaScript to be read.
  assert.equal((page.match(/<article class="case case--/g) || []).length, report.results.rag.case_count);
});


test('outcome colours are shared by tiles, legend and case pills, never colour alone', () => {
  for (const kind of ['first', 'repaired', 'declined', 'missed', 'blocked']) {
    const token = new RegExp(`var\\(--outcome-${kind}-bg\\)`);
    assert.match(css, new RegExp(`\\.tile--${kind} \\{[^}]*background: ${token.source}`), `tile--${kind} should use its semantic fill`);
    assert.match(css, new RegExp(`\\.pill--${kind} \\{[^}]*background: ${token.source}`), `pill--${kind} should use its semantic fill`);
    if (kind !== 'blocked') assert.match(css, new RegExp(`\\.swatch\\.tile--${kind} \\{[^}]*border:`), `swatch--${kind} should keep a border alongside its fill`);
  }
  assert.match(css, /\.tile--declined::after/);
  assert.match(css, /\.tile--missed \{[^}]*dashed/);
  assert.equal((homeCss.match(/\.evidence-preview--(?:context|citation|evaluation) \{/g) || []).length, 6, 'each evidence preview needs a light and dark tint');
});

test('case disclosures use the custom chevron summary', () => {
  const count = (page.match(/<summary><span class="chev" aria-hidden="true"><\/span><span>Retrieved reviews/g) || []).length;
  assert.equal(count, 30);
});
