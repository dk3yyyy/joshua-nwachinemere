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

const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function countUp(el, { to, decimals = 3, time = false, duration = 1100, delay = 0 }) {
  const render = (value) => {
    el.textContent = time ? `00:${String(Math.round(value)).padStart(2, '0')}` : value.toFixed(decimals);
  };
  render(0);
  const start = performance.now() + delay;
  const frame = (now) => {
    const t = Math.min(1, Math.max(0, (now - start) / duration));
    render(to * (1 - Math.pow(1 - t, 3)));
    if (t < 1) requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

function play(el) {
  el.classList.add('is-in');
  if (!el.classList.contains('evidence-card')) return;
  const base = parseFloat(getComputedStyle(el).getPropertyValue('--d')) || 0;
  el.querySelectorAll('[data-count-to]').forEach((n, i) => countUp(n, { to: Number(n.dataset.countTo), delay: base + 400 + i * 150 }));
  el.querySelectorAll('[data-count-time]').forEach((n) => countUp(n, { to: Number(n.dataset.countTime), time: true, duration: 1300, delay: base + 1150 }));
}

export function initReveal(root = document) {
  if (reduced || typeof IntersectionObserver !== 'function') return;
  document.documentElement.dataset.motion = 'on';

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      play(entry.target);
    }
  }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });

  for (const [selector, step] of GROUPS) {
    root.querySelectorAll(selector).forEach((el, i) => {
      if (el.closest('.hero')) return;
      el.style.setProperty('--d', `${step * (selector === '.contribution-row' ? i % 13 : i % 4)}ms`);
      // Anything already on screen at load is shown at once, so nothing flashes away.
      if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
      el.classList.add('reveal');
      observer.observe(el);
    });
  }
}

if (typeof document !== 'undefined') initReveal();
