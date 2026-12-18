// One-shot entrance animations below the hero. Sections, cards and rows rise in the
// first time they scroll into view, and the evidence vignettes act out their point:
// switches turn on and the microphone timer runs, sources light up and the check is
// drawn, benchmark bars grow while their numbers count up.
//
// Nothing loops. With reduced motion, or without JavaScript, everything is already
// in its final state: html[data-motion] is never set, so the CSS hides nothing.

const GROUPS = [
  ['.section-heading', 0],
  ['.project-card', 90],
  ['.more-work-item', 70],
  ['.evidence-card', 110],
  ['.ledger-intro', 0],
  ['.contribution-row', 40],
  ['.writing-item', 60],
  ['.background-card', 0],
  ['.closing-inner', 0],
];

const mq = typeof window !== 'undefined' && typeof window.matchMedia === 'function'
  ? window.matchMedia('(prefers-reduced-motion: reduce)')
  : null;

let observer = null;
// Running counters, keyed by their element, holding the function that cancels them.
const counters = new Map();

function finalCounterText(el) {
  if (el.hasAttribute('data-count-to')) return Number(el.dataset.countTo).toFixed(3);
  return `00:${String(Math.round(Number(el.dataset.countTime))).padStart(2, '0')}`;
}

function writeFinalCounters(root = document) {
  for (const cancel of [...counters.values()]) cancel();
  counters.clear();
  root.querySelectorAll('[data-count-to], [data-count-time]').forEach((el) => {
    el.textContent = finalCounterText(el);
  });
}

function countUp(el, { to, decimals = 3, time = false, duration = 900, delay = 0 }) {
  const render = (value) => {
    el.textContent = time ? `00:${String(Math.round(value)).padStart(2, '0')}` : value.toFixed(decimals);
  };

  // A new run on the same element supersedes the old one.
  counters.get(el)?.();

  let raf = 0;
  let cancelled = false;
  const start = performance.now() + delay;

  const cancel = () => {
    if (cancelled) return;
    cancelled = true;
    cancelAnimationFrame(raf);
    counters.delete(el);
    render(to);
  };

  const frame = (now) => {
    if (cancelled) return;
    const t = Math.min(1, Math.max(0, (now - start) / duration));
    render(to * (1 - Math.pow(1 - t, 3)));
    if (t < 1) raf = requestAnimationFrame(frame);
    else counters.delete(el);
  };

  render(0);
  counters.set(el, cancel);
  raf = requestAnimationFrame(frame);
  return cancel;
}

function play(el, { stagger = true } = {}) {
  if (el.dataset.played) return;
  el.dataset.played = 'true';
  el.classList.add('is-in');
  if (!el.classList.contains('evidence-card')) return;

  // Focused cards play at once; scrolled ones keep their row stagger.
  const base = stagger ? (parseFloat(getComputedStyle(el).getPropertyValue('--d')) || 0) : 0;
  el.querySelectorAll('[data-count-to]').forEach((n, i) => countUp(n, {
    to: Number(n.dataset.countTo),
    duration: 900,
    delay: stagger ? base + 400 + i * 150 : 0,
  }));
  el.querySelectorAll('[data-count-time]').forEach((n) => countUp(n, {
    to: Number(n.dataset.countTime),
    time: true,
    duration: 1300,
    delay: stagger ? base + 1150 : 0,
  }));
}

function getObserver() {
  if (!observer) {
    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        play(entry.target);
      }
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
  }
  return observer;
}

function stopMotion(root = document) {
  observer?.disconnect();
  delete document.documentElement.dataset.motion;
  root.querySelectorAll('.reveal:not(.is-in)').forEach((el) => el.classList.add('is-in'));
  writeFinalCounters(root);
}

export function initReveal(root = document) {
  if (typeof IntersectionObserver !== 'function') return;
  if (mq?.matches) {
    stopMotion(root);
    return;
  }
  document.documentElement.dataset.motion = 'on';
  const io = getObserver();

  // Read every rect first, then write classes and --d offsets, so the first paint
  // does not force a layout recalculation between each element.
  const items = [];
  for (const [selector, step] of GROUPS) {
    root.querySelectorAll(selector).forEach((el, i) => {
      if (el.closest('.hero')) return;
      const r = el.getBoundingClientRect();
      items.push({
        el,
        step,
        i,
        // Anything already on screen at load is shown at once, so nothing flashes away.
        onScreen: r.top < window.innerHeight && r.bottom > 0,
      });
    });
  }

  for (const { el, step, i, onScreen } of items) {
    el.style.setProperty('--d', `${step * i}ms`);
    if (onScreen) {
      // Already visible at load: it is settled, never wrapped in a hidden state.
      el.dataset.played = 'true';
      if (el.classList.contains('reveal') && !el.classList.contains('is-in')) el.classList.add('is-in');
      continue;
    }
    if (el.classList.contains('is-in') || el.dataset.played) continue;
    el.classList.add('reveal');
    io.observe(el);
  }
}

function handleFocusIn(event) {
  if (mq?.matches) return;
  const el = event.target instanceof Element ? event.target.closest('.reveal') : null;
  if (!el) return;
  // Only keyboard focus jumps the entrance. A mouse press focuses the link too, and
  // moving the row between mousedown and mouseup would swallow the click.
  try {
    if (!event.target.matches(':focus-visible')) return;
  } catch {
    return;
  }
  observer?.unobserve(el);
  if (el.classList.contains('evidence-card')) play(el, { stagger: false });
  else el.classList.add('is-in');
}

function handleBeforePrint() {
  delete document.documentElement.dataset.motion;
  writeFinalCounters();
}

function handleMotionChange(event) {
  if (event.matches) stopMotion();
  else initReveal();
}

if (typeof document !== 'undefined') {
  document.addEventListener('focusin', handleFocusIn);
  window.addEventListener('beforeprint', handleBeforePrint);
  mq?.addEventListener('change', handleMotionChange);
  initReveal();
}
