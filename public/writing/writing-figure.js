// The dotted field beside the title on /writing/. Its dots gather into a small drawing
// for each piece, in list order, then drift back and form the next one. Hovering or
// focusing a piece draws it straight away. Decorative: the page is complete without it.
//
// A new piece needs no work here: it gets the page drawing until it has its own entry
// in FIGURES, keyed by the last part of its address.
(() => {
  'use strict';

  // Drawings live on a 100 × 68 sheet. Each dot is [x, y, colour, size, order], where
  // order (0 to 1) sets when the pulse that follows the drawing reaches it.
  const dot = (x, y, colour = 'line', size = 1, order = x / 100) => [x, y, colour, size, order];

  function line(x1, y1, x2, y2, colour, size, from = 0, to = 1, gap = 2.7) {
    const steps = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / gap));
    return Array.from({ length: steps + 1 }, (_, i) => {
      const t = i / steps;
      return dot(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, colour, size, from + (to - from) * t);
    });
  }

  function path(points, colour, size, gap) {
    const lengths = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
    const total = lengths.reduce((a, b) => a + b, 0);
    let run = 0;
    return points.slice(1).flatMap((p, i) => {
      const part = line(...points[i], ...p, colour, size, run / total, (run + lengths[i]) / total, gap);
      run += lengths[i];
      return i ? part.slice(1) : part;
    });
  }

  function ring(x, y, r, colour, size, order, gap = 2.6) {
    const n = Math.max(6, Math.round((2 * Math.PI * r) / gap));
    return Array.from({ length: n }, (_, i) => {
      const a = (i / n) * 2 * Math.PI;
      return dot(x + Math.cos(a) * r, y + Math.sin(a) * r, colour, size, order);
    });
  }

  function disc(x, y, r, colour, order) {
    const out = [dot(x, y, colour, 1.2, order)];
    for (let radius = r; radius > 1.5; radius -= r / Math.round(r / 3)) out.push(...ring(x, y, radius, colour, 1.2, order, 2.9));
    return out;
  }

  // Fill any outline with evenly staggered dots.
  function fill(inside, colour, size = 1, gap = 3, order = (x, y) => y / 68) {
    const out = [];
    for (let row = 0, y = 2; y < 67; y += gap * 0.87, row += 1) {
      for (let x = 2 + (row % 2) * (gap / 2); x < 99; x += gap) {
        if (!inside(x, y)) continue;
        out.push(dot(x, y, typeof colour === 'function' ? colour(x, y, row) : colour, size, order(x, y)));
      }
    }
    return out;
  }

  const ellipse = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1;

  function strawberry() {
    const half = (y) => {
      const t = (y - 17) / 47;
      if (t < 0 || t > 1) return 0;
      return 23 * (t < 0.3 ? Math.sqrt(1 - ((0.3 - t) / 0.34) ** 2) : Math.cos(((t - 0.3) / 0.7) * (Math.PI / 2)) ** 0.75);
    };
    const leaves = [[30, 22], [40, 28], [60, 28], [70, 22]];
    const underLeaf = (x, y) => y < 22 && Math.abs(x - 50) < 9;
    let n = 0;
    const body = fill((x, y) => Math.abs(x - 50) < half(y) && !underLeaf(x, y), () => (n++ % 7 === 3 ? 'sand' : 'clay'), 1.15, 3.1);
    return [...body, ...leaves.flatMap(([x, y]) => line(50, 14, x, y, 'sage', 1.4, 0, 0.1, 2.3)), ...line(50, 14, 50, 21, 'sage', 1.4, 0, 0.1, 2.3), ...path([[50, 14], [51, 9], [55, 4]], 'sage', 1.4, 2.3)];
  }

  function footsteps() {
    const feet = [[17, 47], [33, 22], [67, 47], [83, 22]];
    const prints = feet.flatMap(([x, y], i) => fill(
      (px, py) => ellipse(px, py, x + 4, y, 8.6, 5.8) || ellipse(px, py, x - 10, y, 3.9, 4.4),
      i < 2 ? 'blue' : 'sage', 1, 2.3, () => i / 4 + 0.1,
    ));
    return [...prints, ...line(49, 5, 49, 63, 'sand', 1.3, 0.45, 0.5, 3.6)];
  }

  function pathfinding() {
    const wall = [...line(38, 14, 38, 50, 'line', 1.7), ...line(41, 14, 41, 50, 'line', 1.7), ...line(64, 22, 64, 62, 'line', 1.7), ...line(67, 22, 67, 62, 'line', 1.7)];
    const route = path([[13, 34], [30, 52], [39.5, 57], [50, 48], [56, 24], [65.5, 14], [76, 22], [87, 34]], 'sage', 1.45, 2.8);
    return [...wall, ...route, ...ring(11, 34, 5, 'blue', 1.2, 0), ...ring(89, 34, 5, 'sand', 1.2, 1), dot(89, 34, 'sand', 2, 1)];
  }

  function decisionTree() {
    const taken = [...line(45, 15, 33, 25, 'sage', 1.4, 0.1, 0.4), ...line(30, 37, 37, 51, 'sage', 1.4, 0.6, 0.9)];
    const rest = [[55, 15, 67, 25], [26, 37, 19, 51], [70, 37, 64, 51], [74, 37, 81, 51]].flatMap((p) => line(...p, 'line', 0.9));
    const box = (x, y, colour, order) => fill((px, py) => Math.abs(px - x) < 6 && Math.abs(py - y) < 4.6, colour, 1.15, 2.6, () => order);
    return [...taken, ...rest, ...box(50, 9, 'blue', 0), ...box(28, 31, 'sage', 0.5), ...box(72, 31, 'line', 0.5), ...box(16, 57, 'line', 1), ...box(39, 57, 'sand', 1), ...box(61, 57, 'line', 1), ...box(84, 57, 'line', 1)];
  }

  function network() {
    const layers = [[12, [14, 34, 54]], [37, [14, 34, 54]], [62, [14, 34, 54]], [87, [24, 44]]];
    const colours = ['blue', 'sage', 'sage', 'sand'];
    const links = layers.slice(1).flatMap(([x, ys], i) => layers[i][1].flatMap((y1) => ys.flatMap((y2) => line(layers[i][0] + 6, y1, x - 6, y2, 'line', 0.7, i / 3 + 0.05, (i + 1) / 3 - 0.05, 2.9))));
    const nodes = layers.flatMap(([x, ys], i) => ys.flatMap((y) => disc(x, y, 4, colours[i], i / 3)));
    return [...links, ...nodes];
  }

  function longContext() {
    const ends = [86, 74, 82, 66, 86, 78, 58, 84, 72];
    return ends.flatMap((end, i) => line(16, 8 + i * 6.5, end, 8 + i * 6.5, i === 5 ? 'sand' : i % 3 === 1 ? 'blue' : 'line', i === 5 ? 1.7 : 0.9, i / 9, (i + 1) / 9, i === 5 ? 2.5 : 3));
  }

  function plug() {
    const body = fill((x, y) => (x > 28 && x < 45 && Math.abs(y - 34) < 13) || ellipse(x, y, 29, 34, 8, 13), 'sage', 1.15, 2.9, (x) => x / 100);
    const pins = [27, 41].flatMap((y) => line(47, y, 56, y, 'sand', 1.5, 0.47, 0.56, 2.3));
    const socket = fill((x, y) => x > 64 && x < 84 && Math.abs(y - 34) < 17 && !(x < 74 && (Math.abs(y - 27) < 2.6 || Math.abs(y - 41) < 2.6)), 'blue', 1.15, 2.9, (x) => x / 100);
    return [...body, ...pins, ...socket, ...path([[21, 34], [14, 36], [9, 43], [3, 46]], 'sage', 1.4), ...path([[85, 34], [92, 32], [98, 24]], 'blue', 1.4)];
  }

  function iceberg() {
    const edge = (y) => (y < 22 ? [50 - (y - 5) * 0.75, 53 + (y - 5) * 0.62] : [24 + Math.max(0, y - 36) * 0.72, 79 - Math.max(0, y - 32) * 0.62]);
    const ice = fill((x, y) => y > 5 && y < 65 && Math.abs(y - 22) > 1.6 && x > edge(y)[0] && x < edge(y)[1], (x, y) => (y < 22 ? 'sage' : 'blue'), 1.1, 3);
    const sea = Array.from({ length: 36 }, (_, i) => dot(3 + i * 2.7, 22 + Math.sin(i * 0.8) * 0.9, 'sand', 1, 0.32));
    return [...ice, ...sea];
  }

  function handoff() {
    const arrow = (x, order) => [[x, 34, x + 11, 34], [x + 6, 28.5, x + 11, 34], [x + 6, 39.5, x + 11, 34]].flatMap((p) => line(...p, 'line', 1.2, order, order + 0.1, 2.4));
    return [...disc(14, 34, 9.4, 'sage', 0), ...arrow(26, 0.2), ...disc(50, 34, 9.4, 'blue', 0.45), ...arrow(62, 0.65), ...disc(86, 34, 9.4, 'clay', 0.95)];
  }

  function voice() {
    const heights = [3, 6, 11, 7, 14, 21, 12, 25, 18, 9, 22, 28, 15, 20, 10, 17, 8, 12, 5, 3];
    const bars = heights.flatMap((h, i) => { const x = 7.25 + i * 4.5; return line(x, 34 - h, x, 34 + h, x > 27 && x < 72 ? 'sage' : 'blue', 1.15, x / 100, x / 100, 3); });
    return [...bars, ...line(27.5, 3, 27.5, 65, 'sand', 1.1, 0.27, 0.27, 3.6), ...line(72.5, 3, 72.5, 65, 'sand', 1.1, 0.72, 0.72, 3.6)];
  }

  function page() {
    const outline = path([[31, 6], [58, 6], [70, 18], [70, 62], [31, 62], [31, 6]], 'line', 1.2);
    const fold = path([[58, 6], [58, 18], [70, 18]], 'sage', 1.2);
    return [...outline, ...fold, ...[28, 36, 44, 52].flatMap((y, i) => line(38, y, i === 3 ? 52 : 63, y, i === 1 ? 'sage' : 'blue', 1.1))];
  }

  const FIGURES = {
    'the-intelligence-paradox': [strawberry, 'A strawberry, the word AI miscounted'],
    'counting-people-not-just-fitting-models': [footsteps, 'Footsteps past a sensor'],
    'a-search-the-mathematics-behind-intelligent-pathfinding': [pathfinding, 'The way around two walls'],
    'from-expert-systems-to-agentic-ai': [decisionTree, 'Rules branching to a decision'],
    'how-neural-networks-learned-to-change-the-world': [network, 'A signal crossing a network'],
    'a-million-token-context-is-not-memory': [longContext, 'One line worth remembering'],
    'mcp-made-tools-connectable-it-did-not-make-them-understandable': [plug, 'A plug finding its socket'],
    'the-hidden-complexity-of-rag': [iceberg, 'Most of RAG, under the surface'],
    'the-handoff-problem-why-multi-model-ai-pipelines-quietly-corrupt-good-research': [handoff, 'A result changing hands'],
    'the-two-boundaries-where-voice-agents-quietly-corrupt-state': [voice, 'A voice between two boundaries'],
  };

  const root = document.querySelector('[data-writing-figure]');
  const canvas = root?.querySelector('canvas');
  const context = canvas?.getContext('2d');
  const rows = [...document.querySelectorAll('.writing-index-row')];
  if (!context || !rows.length) return;

  const caption = root.querySelector('[data-figure-caption]');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const MOVE = 900;
  const PULSE = 1500;
  const HOLD = 4800;

  // The resting field: every dot has a home on the lattice it returns to.
  const dots = [];
  for (let y = 2; y <= 66; y += 3.2) {
    for (let x = 2; x <= 98; x += 3.2) dots.push({ hx: x, hy: y, x, y, fx: x, fy: y, size: 0.55, fs: 0.55, colour: 'field', was: 'field', order: 0, wait: 0, tx: x, ty: y, ts: 0.55 });
  }

  const cache = new Map();
  // Give each point of a drawing the nearest free dot, so the field parts and gathers
  // instead of flying across itself.
  function assign(slug) {
    if (cache.has(slug)) return cache.get(slug);
    const points = (FIGURES[slug]?.[0] ?? page)();
    const free = new Set(dots.keys());
    const chosen = new Map();
    for (const point of points) {
      let best = -1;
      let distance = Infinity;
      for (const i of free) {
        const d = (dots[i].hx - point[0]) ** 2 + (dots[i].hy - point[1]) ** 2;
        if (d < distance) { distance = d; best = i; }
      }
      if (best < 0) break;
      free.delete(best);
      chosen.set(best, point);
    }
    cache.set(slug, chosen);
    return chosen;
  }

  let colours = {};
  let coloursReady = false;
  let scale = 1;
  let shown = -1;
  let elapsed = 0;
  let lastFrame = 0;
  let frame = 0;
  let timer = 0;
  let visible = true;
  let held = false;
  let hovered = -1;
  let focused = -1;

  const TOTAL = MOVE + 350 + PULSE + 400;
  const visibleNow = () => visible && !document.hidden;

  const COLOUR_NAMES = ['field', 'line', 'sage', 'blue', 'sand', 'clay'];
  const readColours = () => {
    const style = getComputedStyle(document.documentElement);
    const next = {};
    for (const name of COLOUR_NAMES) {
      const value = style.getPropertyValue(`--fig-${name}`).trim();
      if (!value) return false;
      next[name] = value;
    }
    colours = next;
    coloursReady = true;
    return true;
  };

  const ease = (t) => 1 - (1 - t) ** 3;

  function draw(now) {
    frame = 0;
    if (!coloursReady) return;
    if (lastFrame) elapsed += Math.max(0, now - lastFrame);
    lastFrame = 0;
    const time = reduced.matches ? TOTAL : elapsed;
    context.clearRect(0, 0, canvas.width, canvas.height);
    for (const d of dots) {
      const t = reduced.matches ? 1 : ease(Math.min(1, Math.max(0, (time - d.wait) / MOVE)));
      d.x = d.fx + (d.tx - d.fx) * t;
      d.y = d.fy + (d.ty - d.fy) * t;
      d.size = d.fs + (d.ts - d.fs) * t;
      let radius = d.size;
      if (d.colour !== 'field' && !reduced.matches) {
        const beat = (time - MOVE - 350) / PULSE - d.order * 0.8;
        if (beat > 0 && beat < 0.2) radius *= 1 + 0.55 * Math.sin((beat / 0.2) * Math.PI);
      }
      context.fillStyle = colours[t < 0.35 ? d.was : d.colour];
      context.beginPath();
      context.arc(d.x * scale, d.y * scale, radius * scale, 0, 2 * Math.PI);
      context.fill();
    }
    // Once the drawing has settled (or with reduced motion) nothing moves, so stop
    // asking for frames. Leaving the screen cancels the pending frame instead.
    if (!reduced.matches && elapsed < TOTAL && visibleNow()) {
      lastFrame = now;
      frame = requestAnimationFrame(draw);
    }
  }

  const redraw = () => { if (!frame) frame = requestAnimationFrame(draw); };

  // Stop only the animation loop when the canvas is off-screen or the tab is hidden.
  // Elapsed time stays frozen so returning continues from the same point instead of
  // jumping ahead. With reduced motion a single still frame is still wanted.
  function syncFrames() {
    if (!visibleNow()) {
      if (frame) { cancelAnimationFrame(frame); frame = 0; }
      lastFrame = 0;
    } else if (reduced.matches) redraw();
    else if (elapsed < TOTAL) redraw();
  }

  function show(index) {
    if (index === shown) return;
    shown = index;
    const slug = new URL(rows[index].href).pathname.split('/').filter(Boolean).pop();
    const chosen = assign(slug);
    dots.forEach((d, i) => {
      const point = chosen.get(i);
      d.fx = d.x; d.fy = d.y; d.fs = d.size; d.was = d.colour;
      [d.tx, d.ty, d.colour, d.ts, d.order] = point ? [point[0], point[1], point[2], point[3] * 0.86, point[4]] : [d.hx, d.hy, 'field', 0.55, 0];
      d.wait = d.hx * 3;
    });
    rows.forEach((row, i) => row.classList.toggle('is-drawn', i === index));
    caption.textContent = FIGURES[slug]?.[1] ?? 'A new page';
    elapsed = reduced.matches ? TOTAL : 0;
    lastFrame = 0;
    redraw();
  }

  // One rule for moving on: motion allowed, not held by a hovered or focused piece,
  // on screen, in a visible tab.
  function schedule() {
    clearTimeout(timer);
    if (!started || reduced.matches || held || !visibleNow() || !coloursReady) return;
    timer = setTimeout(() => { show((shown + 1) % rows.length); schedule(); }, HOLD);
  }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 3);
    const width = Math.round(canvas.clientWidth * ratio);
    if (!width) return;
    const height = Math.round(width * 0.68);
    if (width === canvas.width && height === canvas.height) return;
    canvas.width = width;
    canvas.height = height;
    scale = width / 100;
    redraw();
  }

  // Keep pointer hover and keyboard focus separate so leaving one never cancels the other.
  function hold() {
    const index = hovered >= 0 ? hovered : focused;
    held = index >= 0;
    if (held) show(index);
    syncFrames();
    schedule();
  }
  rows.forEach((row, index) => {
    row.addEventListener('pointerenter', (event) => {
      if (event.pointerType !== 'mouse') return;
      hovered = index;
      hold();
    });
    row.addEventListener('pointerleave', () => {
      if (hovered !== index) return;
      hovered = -1;
      hold();
    });
    row.addEventListener('focus', () => {
      if (!row.matches(':focus-visible')) return;
      focused = index;
      hold();
    });
    row.addEventListener('blur', () => {
      if (focused !== index) return;
      focused = -1;
      hold();
    });
  });
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; syncFrames(); schedule(); }, { threshold: 0.2 }).observe(canvas);
  new ResizeObserver(resize).observe(canvas);
  document.addEventListener('visibilitychange', () => { syncFrames(); schedule(); });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { readColours(); redraw(); });
  reduced.addEventListener('change', () => {
    if (reduced.matches) elapsed = TOTAL;
    syncFrames();
    if (visibleNow()) redraw();
    schedule();
  });

  // Let the hand finish writing the title before the first drawing gathers.
  const title = document.querySelector('[data-writing-title]');
  let handDone = !['waiting', 'writing'].includes(title?.dataset.state);
  let started = false;
  function begin() {
    if (started || !handDone || !coloursReady) return;
    started = true;
    // A piece held while the hand was writing keeps its drawing once the title lands.
    show(hovered >= 0 ? hovered : focused >= 0 ? focused : 0);
    schedule();
  }
  function handFinished() {
    handDone = true;
    if (coloursReady) begin();
  }
  if (!handDone) document.addEventListener('writing:written', handFinished, { once: true });

  // The figure stylesheet may apply after this deferred script on a first visit. Do
  // not paint with the canvas default (black): wait for the stylesheet's load event
  // (or window load) and start once the --fig-* tokens exist. A failed stylesheet
  // stops here rather than retrying.
  let styleFailed = false;
  function startWhenReady() {
    if (coloursReady || styleFailed) return;
    if (!readColours()) return;
    if (handDone) begin();
    else if (!frame) redraw();
  }
  const figureStyle = [...document.querySelectorAll('link[rel="stylesheet"]')].find((link) => /\/writing\/writing-figure\.css(?:\?|$)/.test(link.getAttribute('href') || ''));
  figureStyle?.addEventListener('error', () => { styleFailed = true; });
  figureStyle?.addEventListener('load', startWhenReady);
  window.addEventListener('load', startWhenReady);

  const ready = readColours();
  resize();
  if (handDone) {
    if (ready) begin();
    else if (document.readyState === 'complete') startWhenReady();
  } else if (ready) {
    redraw();
  }
})();
