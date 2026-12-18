import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const source = (name) => readFile(new URL(`../src/${name}`, import.meta.url), 'utf8');

test('reveal.js reacts to keyboard focus, printing and runtime motion changes', async () => {
  const reveal = await source('reveal.js');

  assert.match(reveal, /addEventListener\('focusin'/, 'focus should reveal the row it lands on');
  assert.match(reveal, /addEventListener\('beforeprint'/, 'printing should force final states');
  assert.match(reveal, /matchMedia\('\(prefers-reduced-motion: reduce\)'\)/);
  assert.match(reveal, /addEventListener\('change'/, 'the media query list needs a change listener');
  assert.doesNotMatch(reveal, /setInterval/);

  // Entrance nodes are revealed once, and their counters can be stopped.
  assert.match(reveal, /dataset\.played/);
  assert.match(reveal, /cancelAnimationFrame/);
  assert.match(reveal, /data-count-to/);
  assert.match(reveal, /data-count-time/);
  // The stagger is plain index order, not a modulo loop.
  assert.doesNotMatch(reveal, /%\s*4\b|%\s*13\b/, 'stagger should use the plain index');
});

test('styles.css keeps hidden states behind html[data-motion] and covers focus and print', async () => {
  const css = await source('styles.css');

  assert.match(css, /html\[data-motion\] \.reveal:has\(:focus-visible\) \{[^}]*opacity: 1 !important/);
  assert.match(css, /i\[data-v="923"\] \{ width: 92\.3%; \}/);
  assert.match(css, /i\[data-v="913"\] \{ width: 91\.3%; \}/);
  assert.match(css, /i\[data-v="770"\] \{ width: 77%; \}/);
  assert.match(css, /\.pipe-caption \{ margin-right: 54px; \}/);

  // No entrance rule may hide content unless JavaScript has opted into motion.
  const hidden = (css.match(/[^}]*opacity: 0[^}]*\}/g) ?? []).filter((rule) => /\.reveal|is-in/.test(rule));
  assert.ok(hidden.length > 0, 'expected some entrance hidden states to inspect');
  for (const rule of hidden) {
    assert.match(rule, /html\[data-motion\]/, rule);
  }

  // Print shows final states even when data-motion is still present.
  const print = css.slice(css.lastIndexOf('@media print'));
  assert.match(print, /\.reveal \{ opacity: 1 !important; transform: none !important; \}/);
  assert.match(print, /\.closing-inner\.reveal mark \{ background-size: 100% 100% !important; color: #141414 !important;/);
  assert.match(print, /\.metric-bar i \{ transform: none !important; animation: none !important; \}/);
});

test('hero-words.js sizes the slot from the longest word', async () => {
  const hero = await source('hero-words.js');

  assert.match(hero, /Math\.max\([^)]*HERO_WORDS/);
  assert.doesNotMatch(hero, /widthOf\(HERO_WORDS\[index\]\)/, 'slot width must not follow the current word');
});
