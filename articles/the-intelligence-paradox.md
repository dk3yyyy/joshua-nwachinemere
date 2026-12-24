---
title: "The intelligence paradox: why AI can solve complex problems but fail at simple tasks"
slug: "the-intelligence-paradox"
date: "2026-12-24"
description: "AI can win maths olympiad gold and still miscount strawberry. Why human difficulty is a poor guide to machine difficulty, and what to check before trusting a result."
tags: ["AI evaluation", "large language models", "reasoning", "benchmarks", "tokenization"]
---

![Cover illustration: a proud robot on a podium marked 35 out of 42, beside the same kind of robot looking baffled by a giant strawberry](the-intelligence-paradox/01-cover.png "Same technology, two very different results · a gold-medal maths score beside a strawberry it cannot count")

In July 2025, an AI system solved five of the six problems at the International Mathematical Olympiad. An advanced version of Google DeepMind’s Gemini Deep Think scored 35 points out of 42, [graded by the olympiad’s own coordinators](https://deepmind.google/blog/advanced-version-of-gemini-with-deep-think-officially-achieves-gold-medal-standard-at-the-international-mathematical-olympiad/) to the same criteria as the students. That was exactly the gold medal mark, which [72 of the 630 contestants](https://www.imo-official.org/results/individual/year/2025/) reached.

Two months earlier, researchers had published a much less flattering test. They gave 15 leading AI models the same tasks in two ways. When every instruction came at once, the models averaged about 90%. When the same instructions arrived bit by bit over a conversation, [they averaged 65%](https://arxiv.org/abs/2505.06120).

So is AI brilliant or hopeless? Both results are real. The confusion comes from the words “easy” and “hard”, which describe how a task feels to a person. AI systems find different things difficult, for reasons that can be explained, measured and often fixed.

One caution before the evidence. Many famous AI failures come from models released in 2023 and 2024, so this article names the model each time. A result about GPT-3.5 says little about the systems of late 2026.

## Easy for whom?

The mismatch is older than chatbots. In 1988 the roboticist Hans Moravec observed that computers could manage adult-level intelligence tests far more readily than [the perception and movement of a one-year-old](https://en.wikipedia.org/wiki/Moravec%27s_paradox).

Language models have their own version. A task feels hard to a person when it takes years of training. It tends to be hard for a language model when one of these is true:

- **The model can’t see what it needs.** Text is converted before the model reads it, and details get lost on the way.
- **Many exact steps must all be right.** One slip early on ruins the answer.
- **The problem differs from the training examples.** Even one odd detail can be enough.
- **The work stretches over a long exchange.** Facts get buried, and early guesses stick.

![Four-part map of tasks by difficulty for people and AI: easy for both; easy for people but hard for AI, such as counting repeated letters; hard for both, such as five-digit multiplication and banking with many policies. Placement is illustrative, based on tests in this article from 2023 to 2026](the-intelligence-paradox/02-two-maps.png "Two maps of difficulty · easy for people is not the same as easy for AI")

The mismatch shows up at work too. In a [field experiment with 758 consultants](https://doi.org/10.1287/orsc.2025.21838) from Boston Consulting Group, those using GPT-4 on suitable tasks finished 12.2% more of them, 25.1% faster. The researchers also set one task chosen to sit just outside GPT-4’s abilities. There, 84.5% of the people working without AI got the right answer. With AI, only 60% to 70.6% did.

![Bar chart of correct answers on a consulting task outside GPT-4's ability: 84.5% without AI, 70.6% with GPT-4, and 60% with GPT-4 and a prompting guide](the-intelligence-paradox/03-consultants.png "Past the edge of its ability · AI help lowered the hit rate on one task")

The authors call this uneven boundary the jagged frontier. Tasks that look equally difficult to a person can fall on opposite sides of it, and nothing warns you when you cross.

## AI reads tokens, not letters

Ask a person how many r’s are in “strawberry” and they look at ten letters. A language model never receives the letters. Its text is first cut into tokens, which are common chunks of text, and each chunk is swapped for a number.

Running the word through [OpenAI’s published tokenisers](https://github.com/openai/tiktoken) shows what that means. In the middle of a sentence, “strawberry” is a single token. The tokeniser used by GPT-4 turns it into 73700, and the one used by GPT-4o turns it into 101830. The three r’s appear in neither number. The word only breaks into pieces when it stands alone, and even then the pieces are “str, aw, berry” for one tokeniser and “st, raw, berry” for the other.

![The ten letters of strawberry, with three r's highlighted, above the single token number 101830 that the model receives](the-intelligence-paradox/04-strawberry.png "Three r’s go in, one token comes out · why models miss letters they never see")

### Numbers get chopped up too

The same tokenisers split long numbers into groups of three, starting from the left. So 1234567 becomes 123, 456 and 7. People group digits from the right, as in 1,234,567, because that keeps the units, thousands and millions lined up.

[Researchers tested whether this matters](https://arxiv.org/abs/2402.14903) by adding commas, which forces the grouping to start from the right. In tests with eight worked examples, on sums with numbers of seven to nine digits, GPT-3.5 went from 75.6% to 97.8% correct. GPT-4 went from 84.4% to 98.9%. The models were unchanged. Only the way the numbers were written was different.

![Addition accuracy when numbers are split from the left or the right, with eight worked examples. GPT-3.5 rises from 75.6% to 97.8% and GPT-4 from 84.4% to 98.9%](the-intelligence-paradox/05-digit-groups.png "Same model, same sum, different grouping · cutting numbers from the right helps")

### Tokens are only part of the story

A [2024 study of letter counting](https://arxiv.org/abs/2412.18626) found that models could recognise which letters a word contained and still fail to count them. Mistakes were most closely tied to repeated letters, and most of the models tested could not handle words where a letter appeared more than twice. “Strawberry” has three r’s.

Spelling is one problem and counting is another. The strawberry question is also now so famous that it makes a poor test, because a newer model may simply have learned the answer.

## Where reasoning holds, and where it slips

### One slip ruins a long calculation

Long multiplication needs patience more than insight. Every small step must be right, and there are a lot of them. In [tests published in 2023](https://arxiv.org/abs/2305.18654), GPT-4 worked without tools and got 99% of two-digit by two-digit problems right. With three digits it managed 59%. With four digits it managed 4%, and with five it got none.

![GPT-4 multiplication accuracy by number of digits: 100% for one digit, 99% for two, 59% for three, 4% for four and 0% for five](the-intelligence-paradox/06-multiplication.png "Two more digits, and GPT-4 falls off a cliff · accuracy without tools")

Small error rates add up quickly. Suppose a system gets each step right 98% of the time. Over 30 steps, the chance of a perfect run is only about 55%.

### One irrelevant detail can derail it

Here is a problem from a [2024 study by Apple researchers](https://arxiv.org/abs/2410.05229), slightly reworded. Oliver picks 44 kiwis on Friday and 58 on Saturday. On Sunday he picks double Friday’s number, but five of them are a bit smaller than average. How many kiwis does he have?

![Three crates of kiwis holding 44, 58 and 88. The right total is 190, but o1-mini answered 185 after taking away five small kiwis](the-intelligence-paradox/07-kiwis.png "Five small kiwis fooled the model · small kiwis still count")

The answer is 190, because small kiwis still count. OpenAI’s o1-mini subtracted the five and said 185. Across a full set of questions with a distracting detail added, GPT-4o scored 63.1%, against 95.2% on the original school maths benchmark. The reasoning model o1-preview held up better but still fell from 94.9% to 77.4%.

Another claim from the same paper needs more care. It reported that models also got worse when only the names and numbers in a question changed. A [2026 re-analysis of 20 open models](https://arxiv.org/abs/2605.28700) found a statistically significant change in just 8 of them, and traced part of the effect to the new questions using larger numbers. The re-analysis did not cover the distracting-detail questions.

### Some facts only work in one direction

GPT-4 could name a celebrity’s parent [79% of the time](https://arxiv.org/abs/2309.12288). Given the parent and asked for the famous child, it managed 33%. Both questions rest on the same fact, but a fact the model had learnt in one order was not reliably available in the other.

![A thick arrow from famous child to parent marked 79%, and a thin arrow back marked 33%](the-intelligence-paradox/08-reversal.png "The same fact, asked from both ends · 79% one way, 33% the other")

### Some walls have already fallen

ARC-AGI is a set of puzzles designed to be easy for people and hard for AI. GPT-4o scored 5% on the first version in 2024. By December 2026, [three frontier models had near-perfect scores on all three versions](https://arcprize.org/blog/arc-prize-2026-results-analysis), according to the organisation that runs it. Any list of things AI can’t do needs a date on it.

## A long context is not a memory

Four different things get called AI “memory”. Picture someone working at a desk:

- **The context window is the desk.** It is everything the model can work with in one go.
- **Attention is the lamp.** It decides which papers on the desk get the most light.
- **Retrieval is the trip to the bookshelf.** The system searches for useful pages and puts them on the desk.
- **Persistent memory is the notebook in the drawer.** It survives after the desk is cleared, but only if the product has one.

A bigger desk helps with none of the other three.

![Illustration of a desk as the context window, a lamp as attention, a bookshelf as retrieval and a notebook in a drawer as persistent memory](the-intelligence-paradox/10-desk.png "Four things people call AI memory · a desk, a lamp, a bookshelf and a notebook")

### Information gets lost in the middle

In [one well-known experiment](https://arxiv.org/abs/2307.03172), GPT-3.5-Turbo was given 20 documents, one of which held the answer. With that document first, it got 75.8% right. With the document tenth, it got 53.8%. With no documents at all, it got 56.1%. Burying the answer in the middle was slightly worse than not providing it.

![Line chart of GPT-3.5-Turbo accuracy by position of the answer in 20 documents: 75.8% when first, 57.2% at the fifth, 53.8% at the tenth, 55.4% at the fifteenth and 63.2% at the twentieth, against 56.1% with no documents](the-intelligence-paradox/09-lost-in-the-middle.png "Lost in the middle · burying the answer can be worse than providing no document")

Later models handle position better when the question and the answer share the same words. Take the shared words away and the problem returns. In a [2025 test](https://arxiv.org/abs/2502.05167), GPT-4o scored 99.3% on short texts, 69.7% at 32,000 tokens and 56.0% at 128,000.

![Area chart of GPT-4o accuracy falling from 99.3% on short texts to 69.7% at 32,000 tokens and 56.0% at 128,000 tokens](the-intelligence-paradox/11-long-text.png "The longer the text, the more it misses · GPT-4o when wording does not match literally")

### Conversations drift

The 90% to 65% drop from the start of this article has the same flavour. The models hadn’t lost much ability: their best attempts were only about 16% worse. Their consistency collapsed, with the gap between best and worst attempts [more than doubling](https://arxiv.org/abs/2505.06120). They tended to guess before they had all the facts, and then hold on to the guess.

![A robot on a straight road to a flag, marked all at once and 90%, beside a dizzy robot on a tangled road, marked bit by bit and 65%](the-intelligence-paradox/12-conversation.png "Same instructions, two ways to deliver them · 90% at once, 65% bit by bit")

This one can be improved. Researchers reported in 2026 that extra training brought small open models back to [92% to 100% of their single-message performance](https://arxiv.org/abs/2605.24432).

### Better notes beat a bigger brain

The clearest recent example comes from the third ARC-AGI test, which asks a system to work out the rules of an unfamiliar game. OpenAI’s GPT-6.2 Astra scored 56%. With an add-on that let it carry its working from one move to the next, the same model [scored 100%](https://arcprize.org/blog/arc-prize-2026-results-analysis).

## Tools help, marking your own homework doesn’t

### Hand the sums to a calculator

In [a 2022 study](https://arxiv.org/abs/2211.10435), researchers took school maths problems and swapped in very large numbers. OpenAI’s Codex model, reasoning step by step in words, got 23.1% right. When the same model wrote a short program and let the computer run it, it got 61.2%.

In many cases the model already knew what to calculate. It was failing at the calculating, which is a job computers solved decades ago.

![Codex accuracy on sums with large numbers: 5.0% answering straight away, 23.1% thinking in words, 61.2% writing and running a program](the-intelligence-paradox/13-calculator.png "It knew the sum, it needed a calculator · letting Codex run its own code")

### “Are you sure?” makes things worse

Asking a model to check its own answer sounds sensible. When [researchers tried it](https://arxiv.org/abs/2310.01798) on school maths, with no outside feedback, GPT-4 dropped from 95.5% to 91.5% after one round of review and 89.0% after two. It talked itself out of correct answers more often than it fixed wrong ones.

![Accuracy after zero, one and two rounds of self-checking. GPT-4 falls from 95.5% to 91.5% to 89.0%; GPT-3.5 from 75.9% to 75.1% to 74.7%; and Llama 2 70B from 62.0% to 43.5% to 36.5%](the-intelligence-paradox/14-self-check.png "“Check your answer” made things worse · unaided self-correction on school maths")

A check works when it brings in something new, such as a test that runs, a source to compare against, a rule or a person.

![A loop of four steps around a robot: plan, act, check against something outside, and note what changed](the-intelligence-paradox/16-agent-loop.png "A dependable agent checks outside itself · plan, act, check, note")

### A model can’t always tell you how it got there

Anthropic researchers traced how Claude 3.5 Haiku [adds 36 and 59](https://transformer-circuits.pub/2025/attribution-graphs/biology.html). Inside the model, one path estimated the rough size of the answer while another worked out the last digit, and the two combined to give 95. Asked how it did the sum, the model described adding the ones and carrying the 1, the method taught in school.

![Diagram of 36 plus 59 splitting into a rough-size path about 92 and a last-digit path ending in 5 that combine to 95, above the model's claim that it carried the 1](the-intelligence-paradox/15-two-paths.png "Right answer, wrong explanation · the stated method was not the path it took")

The answer was right and the explanation was wrong. So a neat explanation is weak evidence that the work behind it was sound.

### Tools are not a cure

A [2026 benchmark](https://arxiv.org/abs/2603.04370) asked AI agents to handle banking requests using 698 policy documents. Even when agents were handed exactly the documents they needed, the best one completed only 39.7% of the tasks. Finding the right page is one job. Applying it correctly, step after step, is another.

## What engineers can do

### Test it more than once

A demo shows that something can work. Users need it to work every time. One [customer service benchmark](https://arxiv.org/abs/2406.12045) measures this by running each task repeatedly and counting only the tasks that succeed on every attempt. In its retail test, GPT-4o completed 61.2% of tasks on a single attempt, but fewer than 25% on all eight.

![Two grids of 100 dots. 61 are filled for retail tasks completed by GPT-4o on one attempt, and fewer than 25 for tasks completed on all eight attempts](the-intelligence-paradox/17-eight-attempts.png "Working once is not working every time · 61 in 100 on one try, fewer than 25 in 100 on all eight")

The pattern was still there in 2026. On the banking benchmark above, the best single-attempt score was 25.5%. The best score for getting the same task right four times running was 13.4%.

### Match the fix to the failure

| What you see | Likely cause | What to do |
| --- | --- | --- |
| Wrong counts or sums | Hidden letters, or too many exact steps | Send the task to code |
| Misses a fact in a long document | The fact is buried, or worded differently | Send less text, put key facts first or last, and test by position |
| Drifts during a long chat | An early guess that stuck | Restate every requirement in one message, or start again from a summary |
| Confident but wrong | Nothing outside the model to check against | Add a test, a source or a human review |
| Worked in the demo, fails in use | Results vary from run to run | Repeat each test and report how often every run succeeds |

### Check the test before blaming the model

A failure can come from the model, from the product around it or from the test itself. A model with no calculator, a reply cut off by a length limit and a badly worded question can all look like the same mistake. Work out which one you have before you try to fix it.

## What the evidence supports

Four points stand on solid ground. AI difficulty doesn’t follow human difficulty. The way text and numbers are cut into tokens causes some simple mistakes, though not all of them. Results get less dependable over long documents, long conversations and repeated attempts. Tools and outside checks help, while unaided self-checking made results worse in the models tested.

Two questions are still open. The research behind this article found no independent 2026 test showing whether the newest models still miscount letters or fail long multiplication without tools. It’s also unclear how much of the recent progress comes from better models and how much from better notes, tools and set-up around them.

The paradox gets smaller once you stop asking whether AI is clever. Four questions are more useful before you hand over a task. Can the model see what it needs? How many steps must be exactly right? What can it check its answer against? And would it get the same result if you asked eight times?

![Four cards asking: can it see it; how many exact steps; what checks it; would it do it again](the-intelligence-paradox/18-four-questions.png "Four questions before you hand over a task · can it see it, how many exact steps, what checks it, would it do it again")

## References

- ARC Prize Foundation (2026) [ARC Prize 2026 results and analysis](https://arcprize.org/blog/arc-prize-2026-results-analysis).
- Berglund, L. et al. (2024) [The reversal curse](https://arxiv.org/abs/2309.12288). ICLR 2024.
- Chen, T., Wu, S. and Leskovec, J. (2026) [Found in Conversation](https://arxiv.org/abs/2605.24432). NeurIPS 2026.
- Dell’Acqua, F. et al. (2026) [Navigating the jagged technological frontier](https://doi.org/10.1287/orsc.2025.21838). Organization Science, 37(2), pp. 403-423.
- Długosz, D.A., Oliveira, A.L. and Díaz-Rodríguez, N. (2026) [The importance of being statistically earnest](https://arxiv.org/abs/2605.28700). Preprint.
- Dziri, N. et al. (2023) [Faith and fate: limits of transformers on compositionality](https://arxiv.org/abs/2305.18654). NeurIPS 2023.
- Fu, T. et al. (2024) [Why do large language models struggle to count letters?](https://arxiv.org/abs/2412.18626) Preprint.
- Gao, L. et al. (2023) [PAL: program-aided language models](https://arxiv.org/abs/2211.10435). ICML 2023.
- Google DeepMind (2025) [Gemini Deep Think at the International Mathematical Olympiad](https://deepmind.google/blog/advanced-version-of-gemini-with-deep-think-officially-achieves-gold-medal-standard-at-the-international-mathematical-olympiad/).
- Huang, J. et al. (2024) [Large language models cannot self-correct reasoning yet](https://arxiv.org/abs/2310.01798). ICLR 2024.
- International Mathematical Olympiad (2025) [Individual results](https://www.imo-official.org/results/individual/year/2025/).
- Laban, P. et al. (2026) [LLMs get lost in multi-turn conversation](https://arxiv.org/abs/2505.06120). ICLR 2026.
- Lindsey, J. et al. (2025) [On the biology of a large language model](https://transformer-circuits.pub/2025/attribution-graphs/biology.html). Anthropic.
- Liu, N.F. et al. (2024) [Lost in the middle](https://arxiv.org/abs/2307.03172). TACL, 12.
- Mirzadeh, I. et al. (2025) [GSM-Symbolic](https://arxiv.org/abs/2410.05229). ICLR 2025.
- Modarressi, A. et al. (2025) [NoLiMa: long-context evaluation beyond literal matching](https://arxiv.org/abs/2502.05167). ICML 2025.
- Moravec, H. (1988) Mind Children. Harvard University Press. Quoted in [Wikipedia](https://en.wikipedia.org/wiki/Moravec%27s_paradox).
- OpenAI, [tiktoken](https://github.com/openai/tiktoken) tokeniser library. Token splits in this article were produced with it in December 2026.
- Singh, A.K. and Strouse, D.J. (2024) [Tokenization counts](https://arxiv.org/abs/2402.14903). Preprint.
- [τ-Knowledge](https://arxiv.org/abs/2603.04370) (2026). Preprint. Source of the banking benchmark.
- Yao, S. et al. (2024) [τ-bench](https://arxiv.org/abs/2406.12045). Preprint. Source of the retail benchmark.
