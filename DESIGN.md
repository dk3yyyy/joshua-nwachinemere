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

Supporting tints stay muted and semantic, never decorative. On `/evaluation/`,
sage marks first-attempt answers, dusty blue repaired answers, warm ochre
declines, pale clay misses and ink blocked cases (each also has a border,
strike or dashed edge), the headline score cards carry soft corner washes and
the two case answers use their outcome tint. Across the portfolio, the same
sage/blue/sand trio colours the hero project chips, the project-card preview
fields and category tags, the ledger breakdown and the evidence preview
fields. Writing pages and the essay author card use low-contrast sage/blue
washes with sage table headers; the closing sections on `/` and `/about/` sit
on a soft sage wash.

## Type

- Display and body: **Google Sans** variable, 400–700, self-hosted.
- Display headings use weight 700 to match the thickness of the previous Cal Sans display cut.
- Data and file paths: `ui-monospace` with Google Sans fallback.
- Display ceiling `70px`; body measure roughly `60ch`; labels do not go below
  `10px`.

## Space and shape

Page `min(1280px, 100vw - 64px)`, 16px gutters on phones. Section rhythm 88px
desktop, 66px tablet, 55px phone. Cards use 18px outer radii and 10–12px inner
radii. Borders are `1px` solid; depth is a low shadow, never a glossy layer.

## Components

- **Masthead**: sticky 64px bar, moss JN tile, quiet nav, black contact pill.
- **Hero**: two columns from 1024px. Left: status line, a two-line display: a small
  "I build" on the baseline in front of a word that rotates through phrases the
  projects back (Intelligent, Context-aware, Self-checking, Privacy-first,
  Human-guided, Well-tested), moving only while the pipeline plays, then "AI
  systems." in the highlight, lede, three project links, primary and secondary
  action, compact
  proof line. Right: a small "A real evaluation run, step by step" label, then
  the pipeline drawn straight onto the page over the same dotted field as the
  project previews, with a thin eight-part progress line, a one-line caption, a
  small play/pause button, the case name and a link to the evaluation report,
  with a hand-drawn arrow rising from the space below to point at that link
  (drawn once when motion is allowed, otherwise already drawn).
  Whenever the hero stacks (below 1024px) the pipeline sits right after the
  headline so both are on the first screen; phones drop the label and the
  project links.
- **Project cards**: dotted preview field, moss category tag, numbered title,
  short description, one key-number pill (mono, moss dot: `v0.9.0 · checksums
  and SBOMs`, `Recall@5 0.923 vs 0.770 for BM25`, `53.03% on 1,520 held-out
  matches`), footer with stack and plain-text links. On hover (fine pointers)
  the card lifts and its screenshot zooms to 1.035.
- **Additional work**: two ruled rows under the three featured cards, AI work
  first: 04 Bug Hunter, 05 Telegram Social Video Downloader.
- **Evidence**: three cards whose mock panels show real, checkable content:
  Explicit context (toggle switches: Screen on, Microphone on with a timer,
  Meeting audio off), Citations you can check (a verbatim Local Review answer,
  "The grease problem in negative reviews is severe. [1][2][3]", its three
  source IDs and "3 of 3 citations verified"), Evaluation with a baseline
  (three Recall@5 bars: hybrid 0.923 from the clean 21 December rerun,
  semantic 0.913 and BM25 0.770 from the clean 1 August report; answer
  success 0.84 to 0.96; the forecasting result with the 0-of-3 folds caveat;
  links to every run and to the evaluation report).
- **Open-source ledger**: two-pane sheet led by who merged the work (OpenAI,
  Microsoft, Pydantic, Apache Arrow in the display face, then "merged my
  contributions"), never by a large count; a two-column list ordered OpenAI
  first and Microsoft second, each row ending in a moss merged tick; a profile
  link.
- **Writing and background**: essay list on the left, compact background card
  on the right, current study (MSc) first, then work newest first, then the
  BTech.
- **Closing**: centred invitation to email, CV, LinkedIn and GitHub.
- **Evaluation report page** (`/evaluation/`): a standalone page, linked from the
  hero ("Open the evaluation report") and the evidence section ("Read the
  evaluation report"), that turns the published run into something readable:
  hero ("30 questions. Every answer checked." with run facts as pills and a
  raw-JSON download), four headline cards (Recall@5 with its BM25 bar, valid
  answers, declined unanswerables, right action), a 30-tile grid coloured by
  outcome with a filterable legend and an inspector for each tile, the two
  homepage cases in full, retrieval-vs-baseline bars, every case with its
  retrieved reviews and answer, later runs with their provenance, and a
  reproduce block. It is generated from the report JSON and its companion
  case data by `scripts/build-evaluation-page.mjs` (run before every build);
  nothing on it is typed by hand, and a test fails if it drifts from the data.
- **About friends**: a small robot and an alien in a matching suit (sage hands and
  skin, sand and blue lights) hide behind the surname on `/about/`. They loop while
  the name is on screen: robot waves, alien waves, both come up and high-five, then
  they swap sides for the next round.
  Absent with reduced motion or without JavaScript.
- **Project pages** (`/work/<project>/`, shared `public/work/project.css`): the idea as
  the headline, a demo to play with, the problem, how it works in illustrated steps,
  one hard decision, results that each link to their source, and what is next.
  Plain words for non-engineers, sage/blue/sand/clay illustrations in the line style of
  the laptop and robots. Demos are form controls and CSS where they can be; the football
  guessing game needs a small script, and shows a finished example without it.
- **Guide robot**: the assistant's face, in the launcher and the panel header, set by
  `data-mood` on the widget: idle (blinks, looks around), reading (eyes follow the
  typing), thinking, happy, sorry. In the corner the alien takes a short turn every
  24 seconds. While an answer is on its way the chat says so in words as well.
- **Assistant**: white popup with moss seal tile, restrained message bubbles
  and an explicit busy state.

## Motion

The hero pipeline is the one moving element. It loops through two real
Local Review Intelligence evaluation cases, starting on a line-drawn slim MacBook whose
Dynamic Island widens while the command runs: `undercooked-centers` (keyboard,
command, tokenisation, embedding, retrieval, prompt, language model, citation
check) and `parking-abstention` (tokenisation to an abstention check), about
47 seconds in total. Every token ID, review, answer and outcome is real; only
the dot positions and vector shades are illustrative, and the page says so.
The counts the captions quote are the ones the page can back up: 13 and 10
WordPiece tokens, 24 transformer layers for mxbai-embed-large, 28 for Llama 3.2,
72 generated tokens (the full published answer), and a 64 × 16 grid that holds all 1,024 vector numbers.

The opening never shows an empty screen: the question starts typing within a
quarter of a second, then Enter is pressed, the cursor drops to a new line and
the Dynamic Island widens with a green activity dot while the pipeline runs.
Each technical step gets one moment of emphasis: the pieces of "undercooked"
pulse as their token IDs land and a line names what WordPiece did to the word
("parking" plays the same role in case 2), the token/ID table feeds the
embedding model card whose 24 layers light in a wave before the vector fills
in with a shine and a count to 1,024, and a search ring spreads from the query
before the five hits land, the rows arrive and the other 118 reviews fade back.
The prompt card shows the app's instructions (shortened to one line each), with
the second tokenisation beneath it; the language model draws all 28 layers, the
whole question as its attention row, and case 2 ends with the "not mentioned in
any of the 5" check.
Each element enters in 250–350ms with ease-out and leaves faster with ease-in;
staggers are 25–110ms; the citation check is the deliberate peak and ending.
Typing and token streaming are driven by the timeline, not by per-character CSS
animations, so pausing can never strand a character. Narrow containers stack
the paired scenes instead of hiding content: the token/ID table keeps its two
columns, phones get all 28 layer bars in a 4 × 7 grid, and the citation check
shows both the answer and the retrieved reviews. Phone scenes drop the long
in-scene notes to keep the fixed stage; the illustrative disclaimer moves to the
foot there, and the caption block reserves its tallest height so the page below
does not move between steps.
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

`/writing/` has the one other loop: a dotted field beside the title whose dots
gather into a small drawing for each piece, in list order, and mark that piece's
number in the list. Hovering or focusing a piece draws it straight away. It loops
continuously with no pause control, stops off-screen and in hidden tabs, and with
reduced motion shows a still drawing. Colours are the sage, blue and sand family
plus a clay for warmth (`--fig-*` in `writing-figure.css`). New pieces get a plain
page drawing until they are given their own in `writing-figure.js`.

The `/writing/` title is written once, on load, by a small line-drawn hand with a
pencil (sage sleeve, sand pencil, clay rubber). It takes about three seconds, lands exactly on the real
heading, then leaves; the first dot drawing waits for it. With reduced motion,
without JavaScript or when the font is slow, the heading is simply there.

Essays stay quiet: a thin progress bar, the current section marked in the contents, and
one figure per essay that plays once when reached, with a "Play again" button. Those
figures are the original artwork uncovered bit by bit, so they always end as the finished
picture; the A* map runs the essay's real algorithm above its picture, and its button
switches to Pause while it plays and Resume while it is held. Nothing loops beside text
people are reading. With reduced motion (including when it is turned on mid-essay) or in
print, only the pictures show.

## States

Hover: 1–3px lift, border darkens, link underlines. Focus: 2px ink ring with 3px
offset. Disabled: reduced opacity and wait cursor on the assistant submit.
Assistant busy: visible `Checking…` label plus `aria-busy="true"`. Images load
lazily with intrinsic dimensions reserved.

Page not found: a lost robot searches with a torch, and each digit of "404" fills
with sage when the beam reaches it, then a question mark pops up. One 9-second CSS
loop, no JavaScript. With reduced motion the beam rests on the middle digit.

## Truth constraints

All figures are verified claims, and each links to where it came from: five
projects, thirteen merged upstream PRs (shown by name, not led by the count),
nine essays, the 30-case Local Review evaluation (Recall@5 hybrid 0.923,
semantic 0.913, BM25 0.770; structured answers raised answer success from 0.84
to 0.96, all in the repository's evaluation runs; the hero animates the
published 25b65ff run) and the 1,520-match forecasting evaluation (53.03%,
against a 44.47% majority baseline and 55.03% bookmaker closing odds, with 0 of
4 folds beating the bookmaker). A number only appears next to a link that shows it. The
evaluation page discloses provenance as recorded: later runs made with
uncommitted changes are labelled so, and timings from different machines are not
compared. No invented metrics, customers or outcomes.
