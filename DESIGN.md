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
- **Hero**: two columns from 1100px. Left: status line, two-line display with
  highlight, lede, three project links, primary and secondary action, compact
  proof line. Right: the pipeline, drawn straight onto the page over the same
  dotted field as the project previews, with a thin eight-part progress line,
  a one-line caption, a small pause button, the case name and a link to the
  evaluation report. Below 1100px the columns stack; on phones the pipeline
  sits between the headline and the lede so it is still on the first screen.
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

Each element enters in 250–350ms with ease-out and leaves faster with ease-in;
staggers are 50–110ms; the citation check is the deliberate peak and ending.
It pauses when scrolled off screen or when the tab is hidden, and the pause
button stops it outright (WCAG 2.2.2). With `prefers-reduced-motion`, or
without JavaScript, the finished citation check shows as a still frame and
plays only if the visitor presses play. Otherwise the only transitions are
short hover lifts on cards and links, and the assistant's open/close state.

## States

Hover: 1–3px lift, border darkens, link underlines. Focus: 2px ink ring with 3px
offset. Disabled: reduced opacity and wait cursor on the assistant submit.
Assistant busy: visible `Checking…` label plus `aria-busy="true"`. Images load
lazily with intrinsic dimensions reserved.

## Truth constraints

All figures are the existing verified claims: five projects, thirteen merged
upstream PRs, five essays, the 30-case retrieval evaluation and the 1,140-match
forecasting evaluation. No invented metrics, customers or outcomes.
