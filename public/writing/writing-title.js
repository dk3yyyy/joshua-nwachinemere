// A small hand writes the word "Writing" once when /writing/ opens, then moves away.
// Each letter is drawn along its pen strokes, clipped to the letter's real shape, so
// the written word lands exactly on the heading, which then takes over. The heading
// text is always in the page; with reduced motion or without JavaScript it is simply there.
(() => {
  'use strict';

  // Shapes are Google Sans Bold at 1000 units to the em, baseline at 0.
  const LETTERS = {
    W: {
      shape: 'M206 0 16 -716H166L264 -314L276 -239H284L300 -314L426 -716H559L682 -314L698 -241H706L718 -314L815 -716H965L780 0H635L513 -432L497 -509H489L473 -432L345 0Z',
      strokes: ['M88 -760 L268 -20 L490 -690 L712 -20 L892 -760'],
    },
    r: {
      shape: 'M63 0V-510H186V-442H194Q207 -466 228 -484Q250 -503 279 -514Q308 -525 341 -525Q361 -525 377 -522Q393 -519 405 -514V-383Q384 -391 364 -396Q343 -402 320 -402Q281 -402 252 -382Q224 -363 209 -330Q194 -296 194 -254V0Z',
      strokes: ['M133 -560 L133 20', 'M133 -250 C140 -400 230 -480 420 -455'],
    },
    i: {
      shape: 'M63 0V-510H194V0ZM129 -566Q94 -566 69 -591Q44 -616 44 -651Q44 -686 69 -710Q94 -735 129 -735Q164 -735 188 -710Q213 -686 213 -651Q213 -616 188 -591Q164 -566 129 -566Z',
      strokes: ['M128 -545 L128 20', 'M128 -655 L128 -645'],
    },
    t: {
      shape: 'M25 -398V-510H119V-398ZM283 8Q204 8 159 -38Q114 -83 114 -163V-654H245V-187Q245 -150 260 -132Q275 -115 309 -115Q325 -115 339 -120Q353 -124 374 -137V-9Q352 -1 330 4Q307 8 283 8ZM240 -398V-510H370V-398Z',
      strokes: ['M190 -680 L190 -170 C190 -60 260 -45 390 -62', 'M10 -455 L390 -455'],
    },
    n: {
      shape: 'M63 0V-510H186V-446H194Q217 -483 259 -504Q301 -526 350 -526Q444 -526 491 -469Q538 -412 538 -317V0H407V-301Q407 -351 382 -378Q356 -404 312 -404Q276 -404 250 -384Q223 -365 208 -332Q194 -300 194 -260V0Z',
      strokes: ['M133 -560 L133 20', 'M133 -270 C140 -400 200 -462 300 -462 C420 -462 468 -390 468 -290 L468 20'],
    },
    g: {
      shape: 'M298 232Q229 232 178 210Q128 189 96 155Q64 121 51 84L174 34Q190 71 222 94Q255 116 298 116Q359 116 396 78Q433 41 433 -30V-70H425Q401 -36 362 -18Q323 0 273 0Q211 0 156 -32Q102 -64 68 -123Q35 -182 35 -263Q35 -345 68 -404Q102 -462 156 -494Q211 -526 273 -526Q323 -526 362 -508Q401 -491 425 -456H433V-510H559V-35Q559 47 527 107Q495 167 436 200Q378 232 298 232ZM300 -119Q335 -119 366 -136Q396 -152 414 -184Q433 -217 433 -263Q433 -311 414 -343Q396 -375 366 -391Q335 -407 300 -407Q265 -407 234 -391Q203 -375 184 -343Q166 -311 166 -263Q166 -216 184 -184Q203 -151 234 -135Q265 -119 300 -119Z',
      strokes: ['M480 -300 C480 -400 400 -462 300 -462 C180 -462 105 -370 105 -258 C105 -145 180 -60 295 -60 C400 -60 480 -130 480 -230', 'M489 -545 L489 -20 C489 110 410 168 300 168 C200 168 130 130 85 60'],
    },
  };

  const HAND = `
    <path class="hand-sleeve" d="M84 47 L113 12 L146 38 L116 74 Z"/>
    <path class="hand-cuff" d="M80 43 L109 8 Q112 5 115 8 L120 12 Q123 15 120 18 L92 52 Q89 55 86 52 L81 48 Q78 46 80 43 Z"/>
    <path class="hand-paper" d="M46 -43 C62 -48 79 -36 89 -20 L106 10 L82 40 L62 27 C50 32 36 27 31 17 C26 9 27 2 33 -3 Z"/>
    <path fill="none" d="M31 9 C39 4 48 7 52 14 M37 21 C44 15 53 18 57 25"/>
    <g transform="rotate(36.87)"><path class="hand-pencil" d="M-5 -14 L-5 -84 L5 -84 L5 -14 Z"/><path class="hand-rubber" d="M-5 -84 L-5 -91 Q-5 -95 -1 -95 L1 -95 Q5 -95 5 -91 L5 -84 Z"/><path class="hand-paper" d="M-5 -14 L0 0 L5 -14 Z"/><path class="hand-lead" d="M-1.8 -5 L0 0 L1.8 -5 Z"/></g>
    <path class="hand-paper" d="M54 -44 C43 -47 29 -38 17 -29 C10 -23 15 -14 23 -18 C33 -23 42 -25 53 -24"/>
    <path class="hand-paper" d="M66 3 C52 5 38 0 27 -6 C19 -11 24 -20 33 -16 C44 -12 54 -12 64 -14"/>`;

  const SPEED = 5.6; // units per millisecond along a stroke
  const LIFT = 55; // milliseconds between strokes
  const ARRIVE = 380;
  const LEAVE = 480;

  const title = document.querySelector('[data-writing-title]');
  const text = title?.querySelector('.title-text');
  if (!text) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const word = [...text.textContent];
  let done = false;
  let abort = () => {};
  const finish = () => {
    if (done) return;
    done = true;
    title.dataset.state = 'written';
    document.dispatchEvent(new Event('writing:written'));
  };
  if (reduced.matches || !word.every((c) => LETTERS[c])) {
    finish();
    return;
  }
  // Turning reduced motion on while the font loads or the hand writes stops the
  // animation at once and shows the real heading.
  reduced.addEventListener('change', () => {
    if (!reduced.matches) return;
    abort();
    finish();
  });

  const make = (name, attributes = {}, parent = null) => {
    const node = document.createElementNS('http://www.w3.org/2000/svg', name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    parent?.append(node);
    return node;
  };

  function write() {
    const size = parseFloat(getComputedStyle(title).fontSize);
    const box = title.getBoundingClientRect();
    const range = document.createRange();
    const lefts = word.map((_, i) => {
      range.setStart(text.firstChild, i);
      range.setEnd(text.firstChild, i + 1);
      return ((range.getBoundingClientRect().left - box.left) / size) * 1000;
    });
    const marker = document.createElement('span');
    marker.className = 'title-baseline';
    text.append(marker);
    const baseline = marker.getBoundingClientRect().bottom - box.top;
    marker.remove();

    const svg = make('svg', { class: 'title-ink', viewBox: '0 -800 3400 1100', 'aria-hidden': 'true' }, title);
    svg.style.top = `${baseline / size - 0.8}em`;

    const strokes = word.flatMap((letter, i) => {
      const { shape, strokes: lines } = LETTERS[letter];
      const group = make('g', { transform: `translate(${lefts[i]} 0)` }, svg);
      make('path', { d: shape }, make('clipPath', { id: `title-letter-${i}` }, group));
      const clipped = make('g', { 'clip-path': `url(#title-letter-${i})` }, group);
      return lines.map((d) => {
        const path = make('path', { d, class: 'title-stroke', visibility: 'hidden' }, clipped);
        const length = path.getTotalLength();
        path.setAttribute('stroke-dasharray', `${length} ${length + 400}`);
        return { path, length, left: lefts[i] };
      });
    });

    const hand = make('g', { class: 'title-hand' }, svg);
    hand.innerHTML = HAND;
    // Little, but never too small to read as a hand on phones.
    const scale = Math.max(7.6, 66000 / 150 / size);
    const place = (x, y, opacity = 1) => {
      hand.setAttribute('transform', `translate(${x} ${y}) scale(${scale})`);
      hand.setAttribute('opacity', opacity);
    };
    const at = (stroke, distance) => {
      const p = stroke.path.getPointAtLength(distance);
      return { x: p.x + stroke.left, y: p.y };
    };

    // One list of steps: arrive, then draw and lift for every stroke, then leave.
    const first = at(strokes[0], 0);
    const last = at(strokes.at(-1), strokes.at(-1).length);
    const steps = [{ time: ARRIVE, run: (t) => { const e = 1 - (1 - t) ** 3; place(first.x + 700 * (1 - e), first.y + 600 * (1 - e), t); } }];
    strokes.forEach((stroke, i) => {
      steps.push({ time: Math.max(50, stroke.length / SPEED), run: (t) => {
        const distance = stroke.length * t;
        stroke.path.setAttribute('visibility', 'visible');
        stroke.path.setAttribute('stroke-dashoffset', stroke.length - distance);
        const p = at(stroke, distance);
        place(p.x, p.y);
      } });
      const next = strokes[i + 1];
      if (!next) return;
      const from = at(stroke, stroke.length);
      const to = at(next, 0);
      steps.push({ time: LIFT, run: (t) => place(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t - 60 * Math.sin(Math.PI * t)) });
    });
    steps.push({ time: LEAVE, start: finish, run: (t) => { const e = t * t; place(last.x + 800 * e, last.y + 500 * e, 1 - t); } });

    title.dataset.state = 'writing';
    let index = 0;
    let elapsed = 0;
    let previous = 0;
    let raf = 0;
    abort = () => {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      svg.remove();
    };
    const tick = (now) => {
      // Long gaps (a hidden tab, a busy page) pause the hand instead of skipping letters.
      elapsed += previous ? Math.min(now - previous, 40) : 0;
      previous = now;
      while (index < steps.length && elapsed >= steps[index].time) {
        elapsed -= steps[index].time;
        steps[index].run(1);
        index += 1;
        steps[index]?.start?.();
      }
      if (index === steps.length) { svg.remove(); raf = 0; return; }
      steps[index].run(elapsed / steps[index].time);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  }

  // The letters are placed from the real heading, so its font has to be ready. If it is
  // slow, show the heading as normal rather than keep the visitor waiting.
  title.dataset.state = 'waiting';
  const slow = new Promise((resolve) => { setTimeout(resolve, 1200, 'slow'); });
  Promise.race([document.fonts.load('700 1em "Google Sans"', 'Writing'), slow])
    .then((result) => {
      if (done || reduced.matches) { finish(); return; }
      if (result === 'slow' || !result.length) finish(); else write();
    })
    .catch(finish);
})();
