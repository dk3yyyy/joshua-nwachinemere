// Five real matches: guess the result, then see what the model and the bookmakers picked.
// The matches come from matches.json, 120 chosen at random from the 1,520 test matches.
// Without this script the page shows one finished round as an example.
(() => {
  'use strict';

  const game = document.querySelector('[data-game]');
  if (!game) return;
  const ROUNDS = 5;
  const RESULTS = ['home', 'draw', 'away'];
  const part = (name) => game.querySelector(`[data-${name}]`);
  const body = part('body');
  const score = part('score');
  let matches = [];
  let queue = [];
  let round = 0;
  let right = { you: 0, model: 0, bookmaker: 0 };

  const make = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const resultOf = ({ score: [home, away] }) => (home > away ? 'home' : home < away ? 'away' : 'draw');
  const label = (match, result) => (result === 'draw' ? 'Draw' : `${match[result]} win`);
  const monthOf = (date) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

  function heading(text, focus) {
    const title = make('p', 'game-ask', text);
    title.tabIndex = -1;
    if (focus) requestAnimationFrame(() => title.focus({ preventScroll: true }));
    return title;
  }

  function deal() {
    // Work through all 120 before any match comes round again.
    if (queue.length < ROUNDS) {
      queue = [...matches];
      // Fisher-Yates: every match has the same chance of appearing in any position.
      for (let i = queue.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [queue[i], queue[j]] = [queue[j], queue[i]];
      }
    }
    round = 0;
    right = { you: 0, model: 0, bookmaker: 0 };
  }

  function ask(focus = true) {
    const match = queue.pop();
    round += 1;
    part('round').textContent = `Match ${round} of ${ROUNDS} · ${monthOf(match.date)}`;
    part('home').textContent = match.home;
    part('away').textContent = match.away;
    score.textContent = '?';
    const choices = make('div', 'guesses');
    for (const result of RESULTS) {
      const button = make('button', 'guess', label(match, result));
      button.type = 'button';
      button.addEventListener('click', () => reveal(match, result));
      choices.append(button);
    }
    body.replaceChildren(heading('Who won?', focus), choices);
  }

  function reveal(match, guess) {
    const result = resultOf(match);
    const picks = { you: guess, model: match.modelPick, bookmaker: match.bookmaker };
    score.textContent = `${match.score[0]} – ${match.score[1]}`;
    const list = make('ul', 'chances');
    RESULTS.forEach((outcome, i) => {
      const row = make('li', outcome === result ? 'is-result' : '');
      const track = make('span', 'chance');
      const fill = make('i');
      fill.style.width = `${match.model[i]}%`;
      track.append(fill);
      row.append(make('span', '', label(match, outcome)), track, make('span', '', `${match.model[i]}%`));
      list.append(row);
    });
    const row = make('div', 'picks');
    for (const [who, name] of [['you', 'You'], ['model', 'My model'], ['bookmaker', 'Bookmakers']]) {
      const correct = picks[who] === result;
      if (correct) right[who] += 1;
      const pick = make('span', `pick${correct ? ' is-right' : ''}`);
      const mark = make('i', '', correct ? '✓' : '×');
      mark.setAttribute('aria-hidden', 'true');
      pick.append(mark, make('b', '', name), make('span', 'sr-only', correct ? 'got it right' : 'missed it'));
      row.append(pick);
    }
    const next = make('button', 'button button-primary', round < ROUNDS ? 'Next match' : 'See the score');
    next.type = 'button';
    next.addEventListener('click', () => (round < ROUNDS ? ask() : finish()));
    row.append(next);
    const outcome = result === 'draw' ? 'a draw' : `${/^[aeiou]/i.test(match[result]) ? 'an' : 'a'} ${match[result]} win`;
    const title = guess === result ? 'You got it! Here’s what my model said before kick-off:' : `It was ${outcome}. Before kick-off, my model said:`;
    body.replaceChildren(heading(title, true), list, row);
  }

  function finish() {
    part('round').textContent = 'Full time';
    const list = make('ul', 'finals');
    for (const [who, name, tint] of [['you', 'You', 'bg-sand'], ['model', 'My model', 'bg-sage'], ['bookmaker', 'Bookmakers', 'bg-blue']]) {
      const item = make('li', tint);
      item.append(make('strong', '', `${right[who]}/${ROUNDS}`), make('small', '', name));
      list.append(item);
    }
    const verdict = right.you > right.model ? 'You beat my model!' : right.you === right.model ? 'You matched my model.' : 'My model wins this one.';
    const end = make('div', 'game-end');
    const again = make('button', 'button button-primary', 'Play again');
    again.type = 'button';
    again.addEventListener('click', () => { deal(); ask(); });
    end.append(make('p', '', 'Five matches is mostly luck. Over 1,520, the real skill shows, so read on.'), again);
    body.replaceChildren(heading(verdict, true), list, end);
  }

  fetch(game.dataset.game)
    .then((response) => (response.ok ? response.json() : Promise.reject(new Error('No matches'))))
    .then((data) => { matches = data; deal(); ask(false); })
    .catch(() => { /* The finished example stays. */ });
})();
