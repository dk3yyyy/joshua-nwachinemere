// Evaluation report page: tile inspector, outcome filter and one-shot motion.
// The page is complete without this file; it only adds interaction.
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const tiles = document.querySelector('.tiles');
const inspector = document.querySelector('[data-inspector]');

// Selecting a tile shows that case's full record under the grid.
function inspect(link) {
  const article = document.getElementById(`case-${link.dataset.case}`);
  if (!article || !inspector) return;
  tiles.querySelectorAll('.tile[aria-current]').forEach((tile) => tile.removeAttribute('aria-current'));
  link.setAttribute('aria-current', 'true');
  inspector.replaceChildren(...[...article.cloneNode(true).children]);
  inspector.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
  inspector.querySelector('details')?.setAttribute('open', '');
  const jump = document.createElement('a');
  jump.href = `#case-${link.dataset.case}`;
  jump.className = 'back';
  jump.textContent = 'Open it in the full list';
  inspector.append(jump);
  inspector.hidden = false;
  inspector.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
}
tiles?.addEventListener('click', (event) => {
  const link = event.target.closest('.tile');
  if (!link) return;
  event.preventDefault();
  inspect(link);
});

// Legend buttons filter the grid to one outcome.
document.querySelectorAll('.legend-item').forEach((button) => {
  button.addEventListener('click', () => {
    const active = button.getAttribute('aria-pressed') === 'true';
    document.querySelectorAll('.legend-item').forEach((item) => item.setAttribute('aria-pressed', 'false'));
    tiles.classList.toggle('is-filtered', !active);
    tiles.querySelectorAll('.tile').forEach((tile) => tile.classList.toggle('is-match', !active && tile.classList.contains(`tile--${button.dataset.filter}`)));
    if (!active) button.setAttribute('aria-pressed', 'true');
    // A filter that hides the open case closes the inspector too, instead of leaving
    // a filtered-out case on screen with aria-current on an invisible tile.
    const selected = tiles.querySelector('.tile[aria-current="true"]');
    if (tiles.classList.contains('is-filtered') && selected && !selected.classList.contains('is-match')) {
      selected.removeAttribute('aria-current');
      if (inspector) {
        inspector.hidden = true;
        inspector.replaceChildren();
      }
    }
  });
});

// One-shot motion: tiles cascade in, bars grow and numbers count up the first time
// each block is seen. Reduced motion skips all of it.
function countUp(node) {
  const target = Number(node.dataset.count);
  const digits = node.dataset.digits ? Number(node.dataset.digits) : 3;
  const start = performance.now();
  const step = (now) => {
    // The first animation frame can carry a timestamp slightly earlier than the start
    // captured above; clamp it so the first paint is never a negative number.
    const t = Math.min(1, Math.max(0, (now - start) / 1000));
    node.textContent = (target * (1 - Math.pow(1 - t, 3))).toFixed(digits);
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

if (!reduced && 'IntersectionObserver' in window) {
  document.documentElement.dataset.motion = 'on';
  tiles?.querySelectorAll('.tile').forEach((tile, i) => tile.style.setProperty('--d', `${i * 22}ms`));
  const blocks = [tiles, ...document.querySelectorAll('.score-card, .pair')].filter(Boolean);
  blocks.forEach((block) => { if (block !== tiles) block.setAttribute('data-grow', ''); });
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      entry.target.classList.add('is-in');
      entry.target.querySelectorAll('[data-count]').forEach(countUp);
    }
  }, { threshold: 0.25 });
  blocks.forEach((block) => observer.observe(block));
}
