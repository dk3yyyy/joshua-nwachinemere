// Quiet reading help for essay pages: a progress bar, the current section marked in the
// contents, and one figure per essay that comes to life the first time it is reached.
// Nothing loops. The essay is complete without this file, and with reduced motion every
// figure is simply the original picture.
(() => {
  'use strict';

  const prose = document.querySelector('.prose');
  if (!prose) return;

  /* ---- where the reader is ---- */
  const bar = document.querySelector('[data-reading-progress]');
  const contents = document.querySelector('.toc');
  const sections = [...document.querySelectorAll('.toc a[href^="#"]')]
    .map((link) => ({ link, heading: document.getElementById(decodeURIComponent(link.hash.slice(1))) }))
    .filter(({ heading }) => heading);
  let current = null;
  let queued = false;
  // Contents links land a heading below the sticky header by the page's scroll padding plus
  // the heading's scroll margin. Mark a section once it reaches that line, so a clicked link
  // is the section that stays highlighted.
  const headingLine = (() => {
    const root = getComputedStyle(document.documentElement);
    const style = sections[0] ? getComputedStyle(sections[0].heading) : null;
    return (parseFloat(root.scrollPaddingTop) || 0) + (parseFloat(style?.scrollMarginTop) || 0) + 1;
  })();

  function update() {
    queued = false;
    const box = prose.getBoundingClientRect();
    const distance = box.height - window.innerHeight * 0.6;
    const read = distance > 0 ? Math.min(1, Math.max(0, (window.innerHeight * 0.4 - box.top) / distance)) : 1;
    if (bar) bar.style.transform = `scaleX(${read})`;

    const passed = sections.filter(({ heading }) => heading.getBoundingClientRect().top < headingLine).at(-1) ?? null;
    if (passed === current) return;
    current?.link.removeAttribute('aria-current');
    current = passed;
    if (!current) return;
    current.link.setAttribute('aria-current', 'location');
    // Long contents lists scroll by themselves, so keep the marked line in view.
    if (contents.scrollHeight > contents.clientHeight + 4) {
      contents.scrollTop = current.link.offsetTop - contents.clientHeight / 2;
    }
  }
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  update();

  /* ---- figures that come to life ---- */
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (reduceMotion.matches || !('IntersectionObserver' in window)) return;

  // Covers sit over part of the finished picture and shrink away, so the picture seems to
  // draw itself and always ends as the original artwork. Boxes are fractions of the
  // picture: left, top, right, bottom. Each stop is [seconds, how much is still covered].
  const sweep = (seconds) => [[0, 1], [seconds, 0]];
  const PICTURES = {
    '06-xcon-rule-base-growth': { paint: '#6d3de0', covers: [{ box: [0.113, 0.17, 0.835, 0.837], to: 'right', stops: sweep(3.2) }] },
    'figure-10-poisson-vs-nb': { paint: '#ffffff', covers: [{ box: [0.083, 0.21, 0.72, 0.796], to: 'right', stops: sweep(3.2) }] },
    '05-gradient-descent': {
      paint: '#ffffff',
      covers: [{
        box: [0.085, 0.2, 0.89, 0.83], to: 'right',
        // Stops just after each step down the slope, then shows the far side.
        stops: [[0, 0.876], [0.5, 0.876], [0.95, 0.795], [1.25, 0.795], [1.7, 0.692], [2, 0.692], [2.45, 0.58], [2.75, 0.58], [3.2, 0.46], [3.9, 0.46], [5, 0]],
      },
      // Labels wait for their moment instead of being cut in half during a pause.
      { box: [0.18, 0.34, 0.31, 0.4], to: 'right', stops: [[0, 1], [0.5, 1], [0.95, 0]] },
      { box: [0.3, 0.23, 0.71, 0.305], to: 'right', stops: [[0, 1], [3.9, 1], [4.8, 0]] },
      { box: [0.365, 0.775, 0.64, 0.83], to: 'right', stops: [[0, 1], [3.2, 1], [3.9, 0]] }],
    },
    '06-multiplication': {
      paint: '#cff3ea',
      covers: [[0.045, 0.225], [0.228, 0.409], [0.411, 0.59], [0.594, 0.771], [0.776, 0.955]]
        .map(([left, right], i) => ({ box: [left, 0.15, right, 0.814], to: 'up', stops: [[0, 1], [0.2 + i * 0.45, 1], [1.2 + i * 0.45, 0]] })),
    },
  };

  function replayButton(figure, label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'figure-replay';
    button.textContent = label;
    figure.querySelector('figcaption')?.append(button);
    return button;
  }

  function unveil(figure, picture, { paint, covers }) {
    const stage = document.createElement('div');
    stage.className = 'figure-stage';
    picture.replaceWith(stage);
    stage.append(picture);
    const pieces = covers.map(({ box: [left, top, right, bottom], to, stops }) => {
      const cover = document.createElement('span');
      cover.className = 'figure-cover';
      Object.assign(cover.style, {
        left: `${left * 100}%`, top: `${top * 100}%`, width: `${(right - left) * 100}%`, height: `${(bottom - top) * 100}%`,
        background: paint, transformOrigin: to === 'up' ? 'top' : 'right',
      });
      const axis = to === 'up' ? 'scaleY' : 'scaleX';
      const total = stops.at(-1)[0];
      const frames = stops.map(([at, covered]) => ({ offset: at / total, transform: `${axis}(${covered})`, easing: 'cubic-bezier(.45, 0, .3, 1)' }));
      cover.style.transform = frames[0].transform;
      stage.append(cover);
      return { cover, frames, total };
    });
    let stopped = false;
    return {
      play() {
        if (stopped || reduceMotion.matches) return;
        pieces.forEach(({ cover, frames, total }) => {
          cover.getAnimations().forEach((animation) => animation.cancel());
          cover.animate(frames, { duration: total * 1000, fill: 'forwards' });
        });
      },
      stop() {
        stopped = true;
        pieces.forEach(({ cover }) => {
          cover.getAnimations().forEach((animation) => animation.cancel());
          cover.remove();
        });
      },
    };
  }

  // The A* essay's trap map, searched live with the essay's own rules: lowest f first,
  // then lowest h, then first in; neighbours up, right, down, left; every move costs 1.
  function searchTrapMap() {
    const rows = ['.....', '.###.', 'S..#G', '##.#.', '...#.'];
    const start = [2, 0];
    const goal = [2, 4];
    const key = ([r, c]) => `${r},${c}`;
    const guess = ([r, c]) => Math.abs(r - goal[0]) + Math.abs(c - goal[1]);
    const cost = new Map([[key(start), 0]]);
    const parent = new Map();
    const waiting = [{ cell: start, f: guess(start), h: guess(start), order: 0 }];
    const steps = [];
    let order = 0;
    while (waiting.length) {
      waiting.sort((a, b) => a.f - b.f || a.h - b.h || a.order - b.order);
      const { cell, f } = waiting.shift();
      const g = cost.get(key(cell));
      if (f > g + guess(cell)) continue;
      const added = [];
      const done = key(cell) === key(goal);
      if (!done) {
        for (const [dr, dc] of [[-1, 0], [0, 1], [1, 0], [0, -1]]) {
          const next = [cell[0] + dr, cell[1] + dc];
          if ((rows[next[0]]?.[next[1]] ?? '#') === '#') continue;
          if (g + 1 >= (cost.get(key(next)) ?? Infinity)) continue;
          cost.set(key(next), g + 1);
          parent.set(key(next), cell);
          order += 1;
          waiting.push({ cell: next, f: g + 1 + guess(next), h: guess(next), order });
          added.push(key(next));
        }
      }
      steps.push({ cell: key(cell), g, h: guess(cell), added });
      if (done) break;
    }
    const path = [];
    for (let cell = goal; cell; cell = parent.get(key(cell))) path.unshift(key(cell));
    return { rows, goal: key(goal), steps, path };
  }

  function trapMap(figure, picture, onStateChange = () => {}) {
    const { rows, goal, steps, path } = searchTrapMap();
    const live = document.createElement('div');
    live.className = 'live-map';
    const grid = document.createElement('div');
    grid.className = 'live-grid';
    grid.setAttribute('aria-hidden', 'true');
    const cells = new Map();
    rows.forEach((row, r) => [...row].forEach((mark, c) => {
      const cell = document.createElement('span');
      cell.className = 'live-cell';
      if (mark === '#') cell.classList.add('is-wall');
      if (mark === 'S' || mark === 'G') { cell.classList.add('is-end'); cell.textContent = mark; }
      cells.set(`${r},${c}`, cell);
      grid.append(cell);
    }));
    const notes = document.createElement('div');
    notes.className = 'live-notes';
    const heading = document.createElement('p');
    heading.className = 'live-heading';
    const detail = document.createElement('p');
    notes.append(heading, detail);
    live.append(grid, notes);
    picture.before(live);

    const events = [];
    steps.forEach((step, i) => events.push({
      at: 700 + i * 620,
      run: () => {
        cells.forEach((cell) => cell.classList.remove('is-now'));
        const cell = cells.get(step.cell);
        cell.classList.remove('is-waiting');
        cell.classList.add('is-explored', 'is-now');
        step.added.forEach((id) => cells.get(id).classList.add('is-waiting'));
        heading.textContent = `Step ${i + 1} of ${steps.length}`;
        detail.textContent = `${step.g} steps so far + a guess of ${step.h} = ${step.g + step.h}`.replace(/^1 steps/, '1 step');
      },
    }));
    const end = 700 + steps.length * 620 + 300;
    path.forEach((id, i) => events.push({ at: end + i * 90, run: () => cells.get(id).classList.add('is-path') }));
    events.push({
      at: end + path.length * 90,
      run: () => {
        cells.get(goal).classList.remove('is-now');
        heading.textContent = 'Found it';
        detail.textContent = `The shortest path is ${path.length - 1} steps, found after opening ${steps.length} squares.`;
      },
    });

    let timer = null;
    let remaining = 0;
    let scheduledAt = 0;
    let next = 0;
    let stopped = false;
    let state = 'idle';
    const setState = (value) => {
      state = value;
      onStateChange(value);
    };
    const reset = () => {
      clearTimeout(timer);
      timer = null;
      next = 0;
      remaining = 0;
      cells.forEach((cell) => cell.classList.remove('is-waiting', 'is-explored', 'is-path', 'is-now'));
      heading.textContent = 'Watch it search';
      detail.textContent = 'A* always opens the waiting square with the lowest total: steps so far plus the guess to the goal.';
    };
    const schedule = (delay) => {
      remaining = delay;
      scheduledAt = performance.now();
      timer = setTimeout(runNext, delay);
    };
    const runNext = () => {
      const event = events[next];
      event.run();
      next += 1;
      if (next === events.length) {
        setState('done');
        return;
      }
      schedule(events[next].at - event.at);
    };
    const play = () => {
      if (stopped || reduceMotion.matches) return;
      reset();
      setState('playing');
      schedule(events[0].at);
    };
    const pause = () => {
      if (stopped || state !== 'playing') return;
      clearTimeout(timer);
      timer = null;
      remaining = Math.max(0, remaining - (performance.now() - scheduledAt));
      setState('paused');
    };
    const resume = () => {
      if (stopped || state !== 'paused') return;
      setState('playing');
      schedule(remaining);
    };
    const toggle = () => {
      if (stopped || reduceMotion.matches) return;
      if (state === 'playing') pause();
      else if (state === 'paused') resume();
      else play();
    };
    const stop = () => {
      stopped = true;
      clearTimeout(timer);
      live.remove();
    };
    reset();
    return {
      play,
      toggle,
      stop,
      label: () => (state === 'playing' ? 'Pause' : state === 'paused' ? 'Resume' : 'Play again'),
    };
  }

  const watcher = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      watcher.unobserve(target);
      const image = target.querySelector('img');
      const autoplay = plays.get(target);
      if (image.complete) autoplay();
      else image.addEventListener('load', autoplay, { once: true });
    }
  }, { threshold: 0.55 });
  const plays = new Map();
  const stops = [];
  let reduced = false;
  function stopMotion() {
    reduced = true;
    watcher.disconnect();
    stops.forEach((stop) => stop());
    stops.length = 0;
  }
  reduceMotion.addEventListener?.('change', (event) => { if (event.matches) stopMotion(); });

  for (const figure of document.querySelectorAll('.prose .figure')) {
    const picture = figure.querySelector('picture');
    const name = figure.querySelector('img')?.getAttribute('src')?.split('/').pop() ?? '';
    const isMap = name.startsWith('06-trap-map-steps');
    const recipe = Object.entries(PICTURES).find(([start]) => name.startsWith(start))?.[1];
    if (!picture || (!isMap && !recipe)) continue;
    // A picture that is already on screen is left alone rather than covered up again.
    if (!isMap && figure.getBoundingClientRect().top < window.innerHeight * 0.8 && figure.getBoundingClientRect().bottom > 0) continue;
    let replay = null;
    let controller;
    let started = false;
    const updateLabel = () => { if (replay && controller.label) replay.textContent = controller.label(); };
    controller = isMap ? trapMap(figure, picture, updateLabel) : unveil(figure, picture, recipe);
    replay = replayButton(figure, controller.label ? controller.label() : 'Play again');
    replay.addEventListener('click', () => {
      started = true;
      if (controller.toggle) controller.toggle();
      else controller.play();
      updateLabel();
    });
    // Autoplay may wait for a slow picture to load. Once the reader has used the button,
    // that pending callback must leave their playing, paused or stopped state alone.
    const autoplay = () => {
      if (reduced || started) return;
      started = true;
      controller.play();
      updateLabel();
    };
    plays.set(figure, autoplay);
    stops.push(() => {
      controller.stop();
      replay.remove();
    });
    watcher.observe(figure);
  }
})();
