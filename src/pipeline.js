// Hero pipeline: one real question at a time moves through the retrieval pipeline,
// then the next case plays. Two real evaluation cases alternate in a loop:
// an answer with verified citations, and a confirmed abstention.
// Without JavaScript, or with reduced motion, the static frame in index.html stays.
import { PIPELINE } from './pipeline-data.js';

const STEPS = {
  1: { title: 'The question', text: 'A real question, typed into the app as one command.' },
  2: { title: 'Press Enter', text: 'Enter sends it. The island lights up while the pipeline runs.' },
  3: { title: 'Tokenisation', text: ['WordPiece cuts the text into 13 tokens. “Undercooked” is not in the 30,522-token vocabulary, so it becomes three pieces.', 'Same tokenizer, 10 tokens: [CLS], is, customer, parking, available, at, the, restaurant, ?, [SEP]. No pieces this time.'] },
  4: { title: 'Embedding', text: ['mxbai-embed-large runs the token IDs through 24 layers and returns one vector of 1,024 numbers.', 'mxbai-embed-large turns the new question into one vector of 1,024 numbers.'] },
  5: { title: 'Retrieval', text: ['123 reviews sit in ChromaDB, stored whole, one vector each. Vector distance ranks them, and the nearest 5 come back.', 'The 5 closest reviews come back. None of them mentions parking.'] },
  6: { title: 'Prompt', text: ['Instructions, the question and those 5 reviews become one prompt, tokenised again for Llama 3.2 and its 128,256-token vocabulary.', 'Instructions, the question and those 5 reviews become one prompt, tokenised again by Llama 3.2. The question alone is 8 tokens.'] },
  7: { title: 'Language model', text: ['Llama 3.2 reads the prompt through 28 layers and writes 72 tokens, one at a time.', 'No review supports an answer, so Llama 3.2 declines: reply 1 finds no supporting review.'] },
  8: { title: ['Citation check', 'Abstention check'], text: ['Every [n] in the answer must match a supplied review. All 4 do; review 5 was not cited.', 'An early “no answer” is treated as suspect, so the app asks once more. Reply 2 is still nothing; the abstention is accepted.'] },
};

// The three instructions that travel with every prompt, shortened to one line each
// from the app's ANSWER_PROMPT (local_AI_agent/agent.py).
const RULES = [
  'Answer only from the supplied reviews.',
  'Every factual claim cites a review number, like [1].',
  'If the reviews do not answer it, reply INSUFFICIENT_EVIDENCE.',
];

// One loop: case 1 from the keyboard, then case 2 from tokenisation. Durations in ms.
// The question starts typing immediately, so the first frame is never an empty screen.
const SEQUENCE = [
  [0, 1, 2300], [0, 2, 2000], [0, 3, 3800], [0, 4, 3000], [0, 5, 3400], [0, 6, 2900], [0, 7, 4200], [0, 8, 4600],
  [1, 3, 3000], [1, 4, 2500], [1, 5, 3300], [1, 6, 2800], [1, 7, 3400], [1, 8, 5800],
];

const esc = (value) => String(value).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const pick = (value, caseIndex) => (Array.isArray(value) ? value[caseIndex] : value);

// Room a one-digit hit label takes in the 360-unit cloud at 13px: labels of hits lying
// close together would otherwise print over each other.
const HIT_LABEL = { width: 8.4, height: 14 };

function labelBox(ax, ay, side) {
  const left = side === 'right' ? ax : ax - HIT_LABEL.width;
  const top = ay - 10;
  return { left, right: left + HIT_LABEL.width, top, bottom: top + HIT_LABEL.height };
}

// The five hits sit in a tight cluster around the query, so a label goes on the ray
// out from the query first (clear of the cluster), then beside the dot, then across it,
// kept inside the cloud and clear of labels already placed.
function labelSpot(x, y, qx, qy, placed) {
  const dx = x - qx;
  const dy = y - qy;
  const len = Math.hypot(dx, dy) || 1;
  const side = dx >= 0 ? 'right' : 'left';
  const flip = side === 'right' ? 'left' : 'right';
  const radial = (distance, anchorSide) => ({ ax: x + (dx / len) * distance, ay: y + (dy / len) * distance, side: anchorSide });
  const beside = (anchorSide, offset) => ({ ax: x + (anchorSide === 'right' ? 7 : -7), ay: y + offset, side: anchorSide });
  const candidates = [
    radial(13, side), radial(13, flip),
    beside(side, 3.5), beside(flip, 3.5),
    beside(side, -5), beside(flip, -5),
    beside(side, 11), beside(flip, 11),
    radial(21, side), radial(21, flip),
  ];
  for (const candidate of candidates) {
    const box = labelBox(candidate.ax, candidate.ay, candidate.side);
    if (box.left < 2 || box.right > 358 || box.top < 1 || box.bottom > 148) continue;
    const clash = placed.some((other) => Math.min(box.right, other.right) > Math.max(box.left, other.left)
      && Math.min(box.bottom, other.bottom) > Math.max(box.top, other.top));
    if (!clash) return { ...candidate, box };
  }
  const fallback = { ax: x + (side === 'right' ? 7 : -7), ay: y + 3.5, side };
  return { ...fallback, box: labelBox(fallback.ax, fallback.ay, fallback.side) };
}

export function cloud(c) {
  const [qx, qy] = c.query;
  const hits = c.hits.map((index) => PIPELINE.dots[index]);
  const dots = PIPELINE.dots
    .map(([x, y], index) => (c.hits.includes(index) ? '' : `<circle class="p-dot" cx="${x}" cy="${y}" r="2.6"/>`))
    .join('');
  const links = hits.map(([x, y]) => `<line class="p-link" x1="${qx}" y1="${qy}" x2="${x}" y2="${y}" pathLength="1"/>`).join('');
  const placed = [];
  const marks = hits.map(([x, y], rank) => {
    const spot = labelSpot(x, y, qx, qy, placed);
    placed.push(spot.box);
    return `<g class="p-hit"><circle cx="${x}" cy="${y}" r="3.6"/><text x="${+spot.ax.toFixed(1)}" y="${+(spot.ay + 3.2).toFixed(1)}" text-anchor="${spot.side === 'right' ? 'start' : 'end'}">${rank + 1}</text></g>`;
  }).join('');
  const ping = `<circle class="p-ping" cx="${qx}" cy="${qy}" r="8"/>`;
  return `<svg class="p-cloud" viewBox="0 0 360 150" aria-hidden="true">${dots}${ping}${links}${marks}<g class="p-query"><circle cx="${qx}" cy="${qy}" r="8"/><circle cx="${qx}" cy="${qy}" r="3"/></g></svg>`;
}

function attention(tokens, focus = []) {
  // Every token of the question in one row, sized to its text, in the film's 500-unit space.
  const words = tokens.map(([t]) => t.trim());
  const widthOf = (t) => Math.max(28, t.length * 6.4 + 14);
  const gap = 8;
  const widths = words.map(widthOf);
  const total = widths.reduce((a, b) => a + b, 0) + gap * (words.length - 1);
  let x = Math.max(0, (500 - total) / 2);
  const xs = widths.map((w) => { const centre = x + w / 2; x += w + gap; return centre; });
  const last = words.length - 2;
  const pairs = [[1, 0], [2, 1], [3, 1], [last, last - 1], [last, 1], [last - 1, 2], [last, 0], [2, 0]]
    .filter(([a, b]) => a !== b && a >= 0 && b >= 0 && a <= last && b <= last);
  const arcs = pairs.map(([a, b]) => {
    const h = 12 + Math.abs(a - b) * 7;
    return `<path class="p-arc" d="M${xs[a].toFixed(1)} 50 Q${((xs[a] + xs[b]) / 2).toFixed(1)} ${50 - h} ${xs[b].toFixed(1)} 50"/>`;
  }).join('');
  const boxes = words.map((t, i) => `<g class="p-tok${focus.includes(t) ? ' is-piece' : ''}"><rect x="${(xs[i] - widths[i] / 2).toFixed(1)}" y="54" width="${widths[i].toFixed(1)}" height="22" rx="5"/><text x="${xs[i].toFixed(1)}" y="69" text-anchor="middle">${esc(t)}</text></g>`).join('');
  return `<svg class="p-attn" viewBox="0 0 500 80" aria-hidden="true">${arcs}${boxes}</svg>`;
}

function renderCase(c, caseIndex) {
  const command = `local-ai-agent ask "${c.question}"`;
  const typed = [...command].map((ch) => `<span>${esc(ch)}</span>`).join('');
  const focusBert = Array.isArray(c.focus && c.focus.bert) ? c.focus.bert : [];
  const focusLlama = (Array.isArray(c.focus && c.focus.llama) ? c.focus.llama : []).map((t) => t.trim());
  const chips = c.bert.map(([t, id]) => {
    const kind = t.startsWith('[') ? ' is-special' : (focusBert.includes(t) ? ' is-piece' : '');
    return `<li class="p-chip${kind}"><span>${esc(t)}</span><b>${id}</b></li>`;
  }).join('');
  const pieces = (focusBert.length ? focusBert : c.bert.map(([t]) => t)).filter((t) => t.startsWith('##'));
  const splitWord = focusBert.join('').replace(/##/g, '');
  const pieceLine = pieces.length && splitWord
    ? `<p class="p-piece"><b>WordPiece</b> splits “${esc(splitWord)}” into ${focusBert.map((t) => esc(t)).join(' + ')}. The “##” marks a piece that continues the previous word.</p>`
    : '';
  const tokenNote = pieces.length
    ? `<b>${c.bert.length} tokens</b> from a 30,522-token vocabulary. [CLS] and [SEP] mark the start and end.`
    : `<b>${c.bert.length} tokens</b> from a 30,522-token vocabulary, including [CLS] and [SEP], which mark the start and end.`;
  const ids = c.bert.map(([t, id]) => `<p class="p-idrow"><span>${esc(t)}</span><b>${id}</b></p>`).join('');
  const hits = c.retrieved.map((r, i) => `<li class="p-row"><span class="p-rank">${i + 1}</span><strong>${esc(r.title)}</strong><small>${esc(r.id)}</small></li>`).join('');
  const context = c.retrieved.map((r, i) => `<li><b>[${i + 1}]</b>${esc(r.title)}</li>`).join('');
  const rules = RULES.map((r) => `<p class="p-rule">${esc(r)}</p>`).join('');
  const llama = c.llama.map(([t, id]) => `<li class="p-chip${focusLlama.includes(t.trim()) ? ' is-piece' : ''}"><span>${esc(t.trim())}</span><b>${id}</b></li>`).join('');
  const llamaFocusTokens = c.llama.map(([t]) => t).filter((t) => focusLlama.includes(t.trim()));
  const llamaNote = focusLlama.length > 1
    ? `Tokenised again by Llama 3.2, which has its own 128,256-token vocabulary: <b>“${esc(splitWord)}” becomes ${focusLlama.length} pieces</b> here, ${llamaFocusTokens.map((t) => `‘${esc(t)}’`).join(' + ')}.`
    : `Tokenised again by Llama 3.2, which has its own 128,256-token vocabulary: <b>${c.llama.length} tokens</b> for this question.`;
  const modelBars = '<i></i>'.repeat(24);
  const layers = '<i></i>'.repeat(28);

  let stream;
  let check;
  if (c.abstain) {
    const hitCount = c.retrieved.length;
    const subject = c.check && c.check.term ? c.check.term : 'the question';
    stream = `<p class="p-stream-head"><b>Llama 3.2, reply 1</b><span>no supporting review</span></p><p class="p-declines"><span class="p-x" aria-hidden="true">–</span>Declines to answer: none of the ${hitCount} reviews mention ${esc(subject)}.</p>`;
    check = `<ol class="p-flow">
        <li><b>Reply 1</b><span>No answer found in the ${hitCount} retrieved reviews.</span></li>
        <li><b>Repair</b><span>An early “no answer” is treated as suspect, so the app asks once more.</span></li>
        <li><b>Reply 2</b><span>Still no answer. Abstention confirmed.</span></li>
      </ol>
      <p class="p-quote">Shown in the app: “${esc(c.answer)}”</p>
      <p class="p-verdict"><span class="p-tick" aria-hidden="true">✓</span>Nothing invented</p>`;
  } else {
    let index = 0;
    const tokens = c.stream.map((t) => {
      const breaks = (t.match(/\n/g) || []).length;
      const span = `<span>${esc(t.replace(/\n/g, ''))}</span>`;
      const br = '<br>'.repeat(breaks).replace(/<br>/g, `<br data-at="${index}">`);
      index += 1;
      return span + br;
    }).join('');
    stream = `<p class="p-stream-head"><b>Llama 3.2</b><span>${c.stream.length} tokens, one at a time</span></p><p class="p-stream-text">${tokens}</p>`;
    const answers = c.answers.map((a, i) => `<p class="p-ans">${esc(a)}<span class="p-cite">${i + 1}</span></p>`).join('');
    const sources = c.retrieved.map((r, i) => (i < c.cited
      ? `<p class="p-src"><span class="p-num">[${i + 1}]</span>${esc(r.title)}<span class="p-tick" aria-hidden="true">✓</span></p>`
      : `<p class="p-src is-miss"><span class="p-num">[${i + 1}]</span>${esc(r.title)}<small>not cited</small></p>`)).join('');
    check = `<div class="p-check"><div class="p-col"><p class="p-col-title">Answer</p>${answers}</div><div class="p-col p-col--src"><p class="p-col-title">Retrieved reviews</p>${sources}</div></div>
      <p class="p-verdict"><span class="p-tick" aria-hidden="true">✓</span>${c.cited} of ${c.cited} citations verified</p>`;
  }

  return `
    <div class="p-scene p-scene--laptop" data-steps="1 2">
      <div class="p-laptop-wrap">${PIPELINE.laptop}<div class="p-screen"><p><span class="p-sign">$</span> <span class="p-typed">${typed}</span><span class="p-newline"></span><span class="p-cursor"></span></p></div></div>
    </div>
    <div class="p-scene p-scene--tokens" data-steps="3">
      <p class="p-sentence">${esc(c.question)}</p>
      <ul class="p-chips">${chips}</ul>
      ${pieceLine}
      <p class="p-note">${tokenNote}</p>
    </div>
    <div class="p-scene p-scene--embed" data-steps="4">
      <div class="p-embed-top">
        <div class="p-idwrap">
          <p class="p-label">tokens → IDs</p>
          <div class="p-idlist">${ids}</div>
        </div>
        <div class="p-model"><strong>mxbai-embed-large</strong><small>24 transformer layers</small><div class="p-mbars">${modelBars}</div></div>
      </div>
      <div class="p-vec">
        <p class="p-vecline"><b data-count>1,024</b><span>numbers · one vector</span></p>
        <div class="p-vector-wrap"><canvas class="p-vector" width="512" height="128" data-seed="${caseIndex + 7}"></canvas></div>
      </div>
      <p class="p-note">Shades are illustrative. Every review was embedded by the same model when the index was built.</p>
    </div>
    <div class="p-scene p-scene--retrieve" data-steps="5">
      <div class="p-retrieve">
        ${cloud(c)}
        <div class="p-retrieve-side">
          <ol class="p-rows">${hits}</ol>
          <p class="p-note"><b>123 reviews</b>, stored whole, one vector each, no chunking. ChromaDB ranks them by vector distance. Positions are illustrative.</p>
          ${c.check ? `<p class="p-pcheck"><span>“${esc(c.check.term)}”</span><b>${esc(c.check.text)}</b></p>` : ''}
        </div>
      </div>
    </div>
    <div class="p-scene p-scene--prompt" data-steps="6">
      <div class="p-card">
        <p class="p-label">Prompt</p>
        <div class="p-block"><span>Instructions</span>${rules}</div>
        <div class="p-block"><span>Question</span><p>${esc(c.question)}</p></div>
        <div class="p-block"><span>Retrieved reviews</span><ol class="p-context">${context}</ol></div>
      </div>
      <ul class="p-chips p-chips--small">${llama}</ul>
      <p class="p-note">${llamaNote}</p>
    </div>
    <div class="p-scene p-scene--model" data-steps="7">
      <div class="p-lm">
        <div class="p-layers"><strong>Llama 3.2</strong><small>28 layers</small><div class="p-lbars">${layers}</div></div>
        <div class="p-lm-main">${attention(c.llama, focusLlama)}<div class="p-stream">${stream}</div></div>
      </div>
    </div>
    <div class="p-scene p-scene--check" data-steps="8">${check}</div>`;
}

function drawVector(canvas) {
  const css = getComputedStyle(canvas);
  const low = css.getPropertyValue('--field').trim();
  const mid = css.getPropertyValue('--accent').trim();
  const high = css.getPropertyValue('--accent-deep').trim();
  const context = canvas.getContext('2d');
  if (!context) return;
  const cols = 64, rows = 16, w = canvas.width / cols, h = canvas.height / rows;
  let seed = Number(canvas.dataset.seed) * 7919;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  context.clearRect(0, 0, canvas.width, canvas.height);
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const v = random();
      context.globalAlpha = v > 0.55 ? 0.55 + v * 0.45 : 1;
      context.fillStyle = v > 0.82 ? high : v > 0.55 ? mid : low;
      context.fillRect(c * w + 1, r * h + 1, w - 2, h - 2);
    }
  }
  context.globalAlpha = 1;
}

export function initPipeline(root) {
  const stage = root.querySelector('[data-pipe-stage]');
  const segments = [...root.querySelectorAll('[data-pipe-rail] i')];
  const title = root.querySelector('[data-pipe-title]');
  const text = root.querySelector('[data-pipe-text]');
  const caseLabel = root.querySelector('[data-pipe-case]');
  const toggle = root.querySelector('[data-pipe-toggle]');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (!stage || !toggle) return;
  const staticFrame = stage.innerHTML;
  const starts = SEQUENCE.reduce((list, entry, i) => (list.push(i ? list[i - 1] + SEQUENCE[i - 1][2] : 0), list), []);
  const total = starts.at(-1) + SEQUENCE.at(-1)[2];

  let elapsed = 0;
  let last = null;
  let frame = 0;
  let current = -1;
  let renderedCase = -1;
  let running = false;
  let userPaused = false; // the visitor pressed pause
  let optedIn = false; // a reduced-motion visitor pressed play
  let visible = false;
  let breaks = [];
  let counter = null;
  let typedSpans = [];
  let streamSpans = [];
  const revealed = new WeakMap();

  const indexAt = (time) => {
    let i = 0;
    while (i < SEQUENCE.length - 1 && time >= starts[i + 1]) i += 1;
    return i;
  };

  function showCase(caseIndex) {
    stage.innerHTML = renderCase(PIPELINE.cases[caseIndex], caseIndex);
    renderedCase = caseIndex;
    for (const selector of ['.p-typed span', '.p-scene--tokens .p-chip', '.p-idrow', '.p-mbars i', '.p-link', '.p-hit', '.p-row', '.p-block', '.p-chips--small .p-chip', '.p-tok', '.p-arc', '.p-layers i', '.p-stream-text span', '.p-ans', '.p-src', '.p-flow li']) {
      stage.querySelectorAll(selector).forEach((el, i) => el.style.setProperty('--i', i));
    }
    stage.querySelectorAll('canvas').forEach(drawVector);
    breaks = [...stage.querySelectorAll('.p-stream-text br')];
    counter = stage.querySelector('[data-count]');
    typedSpans = [...stage.querySelectorAll('.p-typed span')];
    streamSpans = [...stage.querySelectorAll('.p-stream-text span')];
    caseLabel.textContent = `Real case ${caseIndex + 1} of 2: ${PIPELINE.cases[caseIndex].id}`;
  }

  function setIndex(i) {
    const [caseIndex, step] = SEQUENCE[i];
    if (caseIndex !== renderedCase) showCase(caseIndex);
    current = i;
    stage.dataset.case = String(caseIndex + 1);
    stage.dataset.step = '';
    void stage.offsetWidth; // restart this step's animations
    stage.dataset.step = String(step);
    if (step === 1) reveal(typedSpans, 0);
    if (step === 7) reveal(streamSpans, 0, { newest: true });
    for (const scene of stage.querySelectorAll('.p-scene')) {
      scene.classList.toggle('is-active', scene.dataset.steps.split(' ').includes(String(step)));
    }
    segments.forEach((segment, n) => {
      segment.classList.toggle('is-skipped', caseIndex === 1 && n < 2);
      segment.style.setProperty('--p', n < step - 1 ? 1 : 0);
    });
    title.textContent = pick(STEPS[step].title, caseIndex);
    text.textContent = pick(STEPS[step].text, caseIndex);
  }

  // Typing and token streaming are driven from the timeline rather than by dozens of
  // tiny CSS animations, so pausing can never strand a character half-shown.
  function reveal(spans, count, { newest = false } = {}) {
    const shown = Math.max(0, Math.min(spans.length, count));
    if (revealed.get(spans) === shown) return;
    revealed.set(spans, shown);
    spans.forEach((span, index) => {
      span.classList.toggle('is-on', index < shown);
      if (newest) span.classList.toggle('is-newest', index === shown - 1);
    });
  }

  function tick(now) {
    if (!running) return;
    if (last !== null) elapsed += now - last;
    last = now;
    if (elapsed >= total) elapsed -= total; // loop
    const i = indexAt(elapsed);
    if (i !== current) setIndex(i);
    const [, step, duration] = SEQUENCE[i];
    const into = elapsed - starts[i];
    segments[step - 1]?.style.setProperty('--p', Math.min(1, into / duration));
    if (step === 4 && counter) {
      // Count up while the vector fills in (1.3s to 2.2s into the step).
      const share = Math.min(1, Math.max(0, (into - 1300) / 900));
      counter.textContent = Math.round(1024 * share).toLocaleString('en-GB');
    }
    if (step === 1) reveal(typedSpans, Math.floor((into - 100) / 24) + 1);
    if (step === 7) {
      const shown = (into - 500) / 46;
      reveal(streamSpans, Math.floor(shown) + 1, { newest: true });
      breaks.forEach((br) => br.classList.toggle('is-on', shown >= Number(br.dataset.at)));
    }
    frame = window.requestAnimationFrame(tick);
  }

  // One rule decides whether the timeline runs, so the button, the paused styling and
  // the motion can never disagree: motion is allowed (no reduced-motion preference, or
  // the visitor opted in), the visitor has not paused it, and it is on screen in a
  // visible tab.
  const motionAllowed = () => !reduced.matches || optedIn;
  const shouldRun = () => motionAllowed() && !userPaused && visible && !document.hidden;

  function goLive() {
    root.classList.add('is-live');
    if (current === -1) setIndex(0);
  }

  function goStatic() {
    running = false;
    window.cancelAnimationFrame(frame);
    root.classList.remove('is-live', 'is-paused');
    stage.innerHTML = staticFrame;
    stage.dataset.step = '';
    delete stage.dataset.case;
    renderedCase = -1;
    current = -1;
    elapsed = 0;
    title.textContent = 'Citation check';
    text.textContent = 'Every [n] in the answer must match a supplied review. All 4 do; review 5 was not cited.';
    caseLabel.textContent = 'Real case 1 of 2: undercooked-centers';
    segments.forEach((segment) => segment.style.setProperty('--p', 1));
  }

  function sync() {
    const run = shouldRun();
    if (run && !running) {
      goLive();
      running = true;
      last = null;
      frame = window.requestAnimationFrame(tick);
    } else if (!run && running) {
      running = false;
      window.cancelAnimationFrame(frame);
    }
    root.classList.toggle('is-paused', !run);
    // The button shows the visitor's choice, not whether the animation happens to be
    // off screen right now.
    const playing = motionAllowed() && !userPaused;
    toggle.dataset.state = playing ? 'playing' : 'paused';
    toggle.setAttribute('aria-label', playing ? 'Pause the pipeline animation' : 'Play the pipeline animation');
    toggle.title = playing ? 'Pause' : 'Play';
  }

  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    if (!motionAllowed()) {
      optedIn = true; // motion only when a reduced-motion visitor asks for it
      userPaused = false;
      goLive();
    } else {
      userPaused = !userPaused;
    }
    sync();
  });

  document.addEventListener('visibilitychange', sync);

  const observer = new IntersectionObserver((entries) => {
    visible = entries.some((entry) => entry.isIntersecting);
    sync();
  }, { threshold: 0.2 });
  observer.observe(stage);

  reduced.addEventListener('change', () => {
    optedIn = false;
    userPaused = false;
    if (reduced.matches) goStatic();
    else goLive();
    sync();
  });

  if (!reduced.matches) goLive();
  sync();
}

if (typeof document !== 'undefined') {
  const pipelineRoot = document.querySelector('[data-pipeline]');
  if (pipelineRoot && typeof IntersectionObserver === 'function') initPipeline(pipelineRoot);
}
