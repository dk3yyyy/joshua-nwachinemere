// The hero headline reads "I build <word> AI systems." and the word rotates through
// phrases that each describe something the projects actually do. It moves only while
// the hero pipeline is playing, so the pipeline's pause button, off-screen pausing and
// reduced motion all apply to it as well. Without JavaScript it reads "Intelligent".

export const HERO_WORDS = [
  'Intelligent',
  'Context-aware',
  'Self-checking',
  'Privacy-first',
  'Human-guided',
  'Well-tested',
];

const HOLD_MS = 2400;

export function initHeroWords(slot, pipelineRoot) {
  if (!slot || !pipelineRoot) return;

  // Measure words on a canvas in the headline's own font, so measuring never adds
  // anything to the page that could widen it.
  const context = document.createElement('canvas').getContext('2d');

  const fill = (layer, word) => {
    const kicker = document.createElement('span');
    kicker.className = 'hero-kicker';
    kicker.textContent = 'I build';
    const text = document.createElement('span');
    text.className = 'hero-word-text';
    text.textContent = word;
    layer.replaceChildren(kicker, text);
  };

  const current = document.createElement('span');
  const incoming = document.createElement('span');
  current.className = 'hero-word-layer is-current';
  incoming.className = 'hero-word-layer is-below';
  fill(current, HERO_WORDS[0]);
  fill(incoming, HERO_WORDS[1]);
  slot.textContent = '';
  slot.append(current, incoming);
  slot.classList.add('is-enhanced');

  let index = 0;
  let front = current;
  let back = incoming;
  let timer = null;

  const widthOf = (word) => {
    const style = getComputedStyle(slot);
    if (!context) return slot.scrollWidth;
    context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const spacing = parseFloat(style.letterSpacing) || 0;
    return Math.ceil(context.measureText(word).width + spacing * word.length);
  };
  // The slot is as wide as the longest word plus the "I build" prefix, so an incoming
  // longer word is never clipped mid-transition and the headline never re-wraps.
  const fit = () => {
    const kicker = slot.querySelector('.hero-kicker');
    const prefix = kicker
      ? kicker.getBoundingClientRect().width + (parseFloat(getComputedStyle(kicker).marginRight) || 0)
      : 0;
    slot.style.width = `${Math.ceil(Math.max(...HERO_WORDS.map(widthOf)) + prefix)}px`;
  };

  function step() {
    index = (index + 1) % HERO_WORDS.length;
    fill(back, HERO_WORDS[index]);
    back.className = 'hero-word-layer is-below';
    void back.offsetWidth; // start the incoming word from below
    front.className = 'hero-word-layer is-above';
    back.className = 'hero-word-layer is-current';
    [front, back] = [back, front];
    fit();
    timer = window.setTimeout(step, HOLD_MS);
  }

  const running = () => pipelineRoot.classList.contains('is-live')
    && !pipelineRoot.classList.contains('is-paused')
    && !document.hidden;

  function sync() {
    if (running() && timer === null) timer = window.setTimeout(step, HOLD_MS);
    if (!running() && timer !== null) { window.clearTimeout(timer); timer = null; }
  }

  fit();
  document.fonts?.ready.then(fit);
  window.addEventListener('resize', fit);
  new MutationObserver(sync).observe(pipelineRoot, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', sync);
  sync();
}

if (typeof document !== 'undefined') {
  initHeroWords(document.querySelector('[data-hero-word]'), document.querySelector('[data-pipeline]'));
}
