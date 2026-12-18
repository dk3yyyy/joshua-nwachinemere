# DESIGN.md — portfolio visual system

Status: current for the 2026 moss editorial rebuild. Source of truth for tokens
is `src/styles.css`; this file records the decisions behind them.

## World

An off-white ground with near-black type and one moss signal. The page is
centred, editorial and deliberately held to a single light surface. There is no
glass, no dark theme toggle and no generated texture. The work leads; the
typography frames it.

## Colour

| Token | Value | Use |
|---|---|---|
| `--bg` | `#fafafa` | page ground |
| `--surface` | `#ffffff` | cards, panels, assistant |
| `--ink` | `#111110` | primary text, borders on dark controls |
| `--muted` | `#64645d` | secondary copy, metadata |
| `--border` | `#e7e4dd` | default rules |
| `--border-strong` | `#d8d4cb` | card edges, controls |
| `--accent` | `#C7D5B2` | highlight, filled primary action, logo tile |
| `--accent-deep` | `#66784E` | accent borders, progress fill |
| `--field` | `#f4f2ec` | dotted preview fields, quiet panels |

Yellow is a highlighter, not a surface. It appears on the word `checked.`, the
primary action, the logo tile and small evidence marks. Everything else is ink,
paper or a hairline rule.

## Type

- Display: **Cal Sans**, 400, self-hosted.
- Body and labels: **Archivo** variable, 100–900, self-hosted.
- Data and file paths: `ui-monospace` with Archivo fallback.
- Display ceiling `70px`; body measure roughly `60ch`; labels do not go below
  `10px`.

## Space and shape

Page `min(1280px, 100vw - 64px)`, 16px gutters on phones. Section rhythm 88px
desktop, 66px tablet, 55px phone. Cards use 18px outer radii and 10–12px inner
radii. Borders are `1px` solid; depth is a low shadow, never a glossy layer.

## Components

- **Masthead**: sticky 64px bar, moss JN tile, quiet nav, black contact pill.
- **Hero**: two columns from 1024px. Left: status line, a small "I build" above a
  two-line display: a word that rotates through phrases the projects back
  (Intelligent, Context-aware, Self-checking, Privacy-first, Human-guided,
  Well-tested), moving only while the pipeline plays, then "AI systems." in the
  highlight, lede, three project links, primary and secondary action, compact
  proof line. Right: a small "A real evaluation run, step by step" label, then
  the pipeline drawn straight onto the page over the same dotted field as the
  project previews, with a thin eight-part progress line, a one-line caption, a
  small play/pause button, the case name and a link to the evaluation report.
  Whenever the hero stacks (below 1024px) the pipeline sits right after the
  headline so both are on the first screen; phones drop the label and the
  project links.
- **Project cards**: dotted preview field, moss category tag, numbered title,
  short description, footer with stack and plain-text links.
- **Additional work**: two ruled rows under the three featured cards.
- **Evidence**: three cards with small, inspectable mock panels and a results
  link for the evaluation.
- **Open-source ledger**: two-pane sheet with a large `13`, a two-column list
  and a profile link.
- **Writing and background**: essay list on the left, compact background card on
  the right.
- **Closing**: centred invitation to email, CV, LinkedIn and GitHub.
- **Assistant**: white popup with moss seal tile, restrained message bubbles
  and an explicit busy state.

## Motion

The hero pipeline is the one moving element. It loops through two real
Local Review Intelligence evaluation cases, starting on a line-drawn slim MacBook whose
Dynamic Island widens while the command runs: `undercooked-centers` (keyboard,
command, tokenisation, embedding, retrieval, prompt, language model, citation
check) and `parking-abstention` (tokenisation to an abstention check), about
45 seconds in total. Every token ID, review, answer and outcome is real; only
the dot positions and vector shades are illustrative, and the page says so.

The opening never shows an empty screen: the question starts typing within a
quarter of a second, then Enter is pressed, the cursor drops to a new line and
the Dynamic Island widens with a green activity dot while the pipeline runs.
Each technical step gets one moment of emphasis: the pieces of "undercooked"
pulse as their token IDs land, the IDs flow into the embedding model before the
vector fills in with a shine and a count to 1,024, and a search ring spreads
from the query before the five hits land and the other 118 reviews fade back.
Each element enters in 250–350ms with ease-out and leaves faster with ease-in;
staggers are 50–110ms; the citation check is the deliberate peak and ending.
Typing and token streaming are driven by the timeline, not by per-character CSS
animations, so pausing can never strand a character.
One rule decides whether it runs: motion is allowed, the visitor has not paused
it, and it is on screen in a visible tab. So it pauses off screen and in hidden
tabs, the pause button stops it outright (WCAG 2.2.2), and the button always
shows the visitor's choice; paused, it becomes a filled play button. With `prefers-reduced-motion`, or
without JavaScript, the finished citation check shows as a still frame and
plays only if the visitor presses play. Otherwise the only transitions are
short hover lifts on cards and links, and the assistant's open/close state.

Below the hero, motion is one-shot: sections, cards and rows rise in the first
time they scroll into view, and the three evidence cards act out their point
(switches turn on and the microphone timer runs; sources light up and the check
is drawn; benchmark bars grow while their numbers count up). Open-source rows
land with a merged tick and the contact highlight sweeps across "checked.".
Nothing loops, content already on screen at load never hides, and with reduced
motion or without JavaScript every element is simply in its final state.

## States

Hover: 1–3px lift, border darkens, link underlines. Focus: 2px ink ring with 3px
offset. Disabled: reduced opacity and wait cursor on the assistant submit.
Assistant busy: visible `Checking…` label plus `aria-busy="true"`. Images load
lazily with intrinsic dimensions reserved.

## Truth constraints

All figures are the existing verified claims: five projects, thirteen merged
upstream PRs, five essays, the 30-case retrieval evaluation and the 1,140-match
forecasting evaluation. No invented metrics, customers or outcomes.
