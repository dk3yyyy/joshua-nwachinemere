// Copy and Run controls for fenced code blocks on essay pages.
// No dependencies and no inline styles: everything here is served from the same origin.
(() => {
  'use strict';

  async function copyText(text) {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const helper = document.createElement('textarea');
    helper.className = 'sr-only';
    helper.value = text;
    helper.setAttribute('readonly', '');
    document.body.appendChild(helper);
    helper.select();
    const ok = document.execCommand('copy');
    helper.remove();
    if (!ok) throw new Error('Copy failed');
  }

  function setupCopy(button) {
    const block = button.closest('.code-block');
    const code = block?.querySelector('pre code');
    const status = block?.querySelector('.code-status');
    if (!code) return;
    let resetTimer;
    button.addEventListener('click', async () => {
      clearTimeout(resetTimer);
      try {
        await copyText(code.textContent ?? '');
        button.classList.add('is-copied');
        button.setAttribute('aria-label', 'Code copied');
        button.title = 'Copied';
        if (status) status.textContent = 'Copied to clipboard';
      } catch {
        if (status) status.textContent = 'Could not copy automatically';
      }
      resetTimer = window.setTimeout(() => {
        button.classList.remove('is-copied');
        button.setAttribute('aria-label', 'Copy code');
        button.title = 'Copy code';
        if (status) status.textContent = '';
      }, 1800);
    });
  }

  // --- Runnable example: the 5x5 trap map from the essay --------------------
  // This mirrors the printed Python exactly, including the tie-breaking rule
  // (f, then h, then insertion order) and the lazy duplicate-entry check.

  const ROWS = ['.....', '.###.', 'S..#G', '##.#.', '...#.'];
  const keyOf = ([r, c]) => `${r},${c}`;

  function findCell(ch) {
    for (let r = 0; r < ROWS.length; r += 1) {
      const c = ROWS[r].indexOf(ch);
      if (c >= 0) return [r, c];
    }
    return null;
  }

  const START = findCell('S');
  const GOAL = findCell('G');

  function manhattan([r, c]) {
    return Math.abs(r - GOAL[0]) + Math.abs(c - GOAL[1]);
  }

  function gridNeighbours([r, c]) {
    const out = [];
    for (const [dr, dc] of [[-1, 0], [0, 1], [1, 0], [0, -1]]) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < ROWS.length && nc >= 0 && nc < ROWS[0].length && ROWS[nr][nc] !== '#') {
        out.push([[nr, nc], 1]);
      }
    }
    return out;
  }

  function heapLess(a, b) {
    return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
  }

  function heapPush(heap, item) {
    heap.push(item);
    let i = heap.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (heapLess(heap[i], heap[parent]) < 0) {
        [heap[i], heap[parent]] = [heap[parent], heap[i]];
        i = parent;
      } else break;
    }
  }

  function heapPop(heap) {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const left = 2 * i + 1;
        const right = left + 1;
        let smallest = i;
        if (left < heap.length && heapLess(heap[left], heap[smallest]) < 0) smallest = left;
        if (right < heap.length && heapLess(heap[right], heap[smallest]) < 0) smallest = right;
        if (smallest === i) break;
        [heap[i], heap[smallest]] = [heap[smallest], heap[i]];
        i = smallest;
      }
    }
    return top;
  }

  function astarTrap() {
    const g = new Map([[keyOf(START), 0]]);
    const parent = new Map([[keyOf(START), null]]);
    let counter = 0;
    const frontier = [[manhattan(START), manhattan(START), counter, START]];
    let expanded = 0;

    while (frontier.length) {
      const [f, , , node] = heapPop(frontier);
      const nodeKey = keyOf(node);
      if (f > g.get(nodeKey) + manhattan(node) + 1e-9) continue;
      expanded += 1;
      if (node[0] === GOAL[0] && node[1] === GOAL[1]) {
        const path = [];
        let current = node;
        while (current !== null) {
          path.push(current);
          current = parent.get(keyOf(current));
        }
        return { path: path.reverse(), cost: g.get(keyOf(GOAL)), expanded };
      }
      for (const [nxt, cost] of gridNeighbours(node)) {
        const newG = g.get(nodeKey) + cost;
        const nxtKey = keyOf(nxt);
        if (newG < (g.has(nxtKey) ? g.get(nxtKey) : Infinity) - 1e-9) {
          g.set(nxtKey, newG);
          parent.set(nxtKey, node);
          counter += 1;
          heapPush(frontier, [newG + manhattan(nxt), manhattan(nxt), counter, nxt]);
        }
      }
    }
    return { path: null, cost: Infinity, expanded };
  }

  const RUNNERS = {
    'astar-trap': () => {
      const { path, cost, expanded } = astarTrap();
      if (!path) return 'No path found.';
      const cells = path.map(([r, c]) => `(${r}, ${c})`).join(', ');
      return `cost: ${cost.toFixed(1)} expanded: ${expanded}\npath: [${cells}]`;
    },
  };

  function setupRun(button) {
    const block = button.closest('.code-block');
    const output = block?.querySelector('.code-output');
    const runnerName = block?.dataset.runner;
    const runner = runnerName ? RUNNERS[runnerName] : null;
    const label = button.querySelector('.code-run-label');
    if (!output || !runner) return;

    let running = false;
    button.addEventListener('click', () => {
      if (running) return;
      running = true;
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
      if (label) label.textContent = 'Running…';

      window.setTimeout(() => {
        let text;
        try {
          text = runner();
        } catch (error) {
          text = `Run failed: ${error instanceof Error ? error.message : 'unknown error'}`;
        }
        output.replaceChildren();
        const heading = document.createElement('div');
        heading.className = 'code-output-label';
        heading.textContent = 'Output';
        const result = document.createElement('div');
        result.className = 'code-output-text';
        result.textContent = text;
        output.append(heading, result);
        output.hidden = false;
        running = false;
        button.disabled = false;
        button.removeAttribute('aria-busy');
        if (label) label.textContent = 'Run';
      }, 220);
    });
  }

  for (const button of document.querySelectorAll('.code-block .code-copy')) setupCopy(button);
  for (const button of document.querySelectorAll('.code-block .code-run')) setupRun(button);
})();
