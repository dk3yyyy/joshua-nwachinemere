---
title: "From Expert Systems to Agentic AI: How Intelligent Systems Evolved"
slug: "from-expert-systems-to-agentic-ai"
date: "2026-12-21"
updated: "2026-12-24"
description: "Expert systems were never replaced by a single successor. Their ideas split into several lines of work, and modern AI systems recombine those lines with learned models."
tags: ["expert systems", "agentic AI", "knowledge representation", "RAG", "AI agents"]
---

![A robot with an old computer terminal for a head holds a calendar and asks for Sam at 3. Beside it, a smiling rulebook holds up a green tick.](from-expert-systems-to-agentic-ai/00-cover.png "the model suggests, the rulebook decides")

## Introduction: integration, not replacement

Speak to a booking assistant and ask for a beard trim with Sam tomorrow afternoon. You have just set off a small chain of handoffs.

A speech model turns your voice into text. A language model picks out three things: the service, the day and the barber. A rule engine consults a knowledge graph, a map of who can do what. It checks that the shop is open and that Sam is licensed for that service. The calendar system, not the language model, decides whether the slot is free.

**The short version:** the model handles the conversation. The rulebook and the calendar handle the truth. In a well-built agent, the model suggests and the rulebook decides.

None of those parts is an expert system in the 1980s sense. Yet the rule engine, the structured service catalogue and the refusal to let a language model overrule the booking system all carry an old idea’s DNA.

The idea has a history. In the 1970s and 1980s, expert systems tried to capture a specialist’s judgement as explicit IF-THEN rules. MYCIN recommended antibiotics and XCON configured computer orders. Both showed the approach could work in narrow domains. Then the commercial market collapsed in the late 1980s, and the label fell out of fashion.

It is tempting to tell the rest as a relay race: expert systems handed over to machine learning, then to deep learning, then to AI agents. The record does not support that story. Rule engines still run pricing and eligibility decisions. Knowledge graphs still organise clinical terminology. Good agents hand exact decisions to ordinary code.

A more useful question is which parts of the expert-system approach survived, and which were absorbed into other technologies. Modern systems combine those survivors with machine learning, foundation models and agents.

![Five expert-system ideas and where each lives now: IF-THEN rules in rule engines, organised facts in knowledge graphs, advice for people in decision support, handling doubt in Bayesian networks, and explaining answers in audit trails. Learning from data is a separate line. All of them feed hybrid and agentic systems.](from-expert-systems-to-agentic-ai/01-lineage-expert-systems-to-agentic-ai.png "lineage · five old ideas and a separate learning line")

Five ideas from expert systems flow into today’s technologies, while learning from data arrives as a separate line. Modern hybrid and agentic systems draw on all of them at once.

Those five ideas are explicit IF-THEN rules, structured domain knowledge, advice for human decisions, reasoning under uncertainty and explanations of conclusions. Each found a modern home. Rules became rule engines. Structured knowledge became ontologies and knowledge graphs. The advisory role survived in clinical decision support descending from MYCIN. Reasoning under uncertainty became probabilistic modelling. Explanations became traceable logs and audit trails.

## The expert-system era

An expert system is software that tries to copy a specialist’s judgement. Its big idea is separation: a knowledge base holds the facts and rules, and an inference engine applies them.

### What an expert system contained

A typical expert system had five runtime parts and one ongoing human process. The **knowledge base** held domain facts, relationships and rules supplied by experts. The **inference engine** applied those rules to the facts of the current case, which sat in **working memory**. That separation was the field’s central idea: you could inspect the reasoning, change a rule or explain a conclusion without rebuilding the whole program.

A **user interface** gathered facts and showed recommendations. An **explanation facility** answered WHY a question was being asked and HOW a conclusion was reached, by replaying the rules that had fired. It worked like showing your working in a maths exam.

The sixth part, **knowledge acquisition**, was not a software component at all. It was the slow human work of extracting, encoding, checking and updating an expert’s knowledge. It became the field’s biggest bottleneck.

![A domain expert and a knowledge engineer fill a knowledge base. An inference engine applies its rules to working memory, talks to the user through an interface, and passes its steps to an explanation facility.](from-expert-systems-to-agentic-ai/02-expert-system-architecture.png "expert-system architecture · five runtime parts and one human process")

The knowledge engineer turns an expert’s know-how into rules in the knowledge base. The inference engine combines those rules with the facts of the case and talks to the user through the interface. It hands its rule trace to the explanation facility.

Knowledge was usually written as production rules of the form IF condition(s) THEN conclusion or action. A simplified illustration, not a real financial rule:

```
IF   account_is_overdue
AND  payment_not_received
THEN flag_account_for_review
```

MYCIN showed why keeping rules apart from the engine mattered. Its designers removed the medical rules and kept the empty reasoning machinery. The result, EMYCIN (“empty MYCIN”), became the prototype for the commercial expert-system shells of the 1980s ([Buchanan & Shortliffe, ch. 15](https://www.shortliffe.net/Buchanan-Shortliffe-1984/Chapter-15.pdf)).

### How inference worked: forward and backward chaining

Inference engines reasoned in one of two directions. **Forward chaining** starts from known facts and keeps firing any rule whose conditions match, until nothing new can be concluded. Think of a clerk working through what the facts imply. XCON assembled computer configurations this way.

**Backward chaining** starts from a hypothesis, such as “organism X is causing this infection”, and works back through the rules that could prove it. When a needed fact is missing, it asks the user. MYCIN’s consultations worked this way, which is why it could explain each question it asked.

![Forward chaining starts from facts, finds matching rules, fires one and repeats until nothing is new. Backward chaining starts from a goal, finds rules that prove it, works out what they need and asks when a fact is missing.](from-expert-systems-to-agentic-ai/03-forward-vs-backward-chaining.png "forward vs backward chaining · two directions of inference")

Forward chaining runs from the facts towards whatever conclusions they support. Backward chaining starts from one hypothesis and gathers only the facts needed to prove or reject it.

Not every system used one direction only. MYCIN’s successor, ONCOCIN, added forward-chained steps to a largely goal-driven design.

### Landmark systems

Four systems did most to shape the field’s reputation. Two were research landmarks, one made a striking field discovery and one became the best-known commercial success.

| System | Where and when | Domain | Reasoning style | What it showed |
| --- | --- | --- | --- | --- |
| DENDRAL | Stanford, from the mid-1960s | Inferring molecular structure from mass-spectrometry data | Rules plus generate-and-test | Specialist knowledge drove performance; MYCIN’s intellectual ancestor |
| MYCIN | Stanford, 1970s | Bacterial infections and antibiotic choice | Backward chaining with certainty factors | Expert-level advice in blinded tests; rules separable from the engine |
| PROSPECTOR | SRI International, late 1970s | Mineral exploration | Subjective-Bayesian (odds-likelihood) updating | Pointed to hidden molybdenum mineralisation from pre-drilling data |
| XCON (R1) | Carnegie Mellon for DEC; in production from 1980 | Configuring VAX computer orders | Forward chaining in OPS4, then OPS5 | Commercial value, and the cost of maintaining a growing rule base |

**MYCIN** was the research landmark. By the late 1970s it held roughly 450 to 500 rules plus about 1,000 facts in tables, not the “about 600” often repeated ([Buchanan & Shortliffe, ch. 36](https://www.shortliffe.net/Buchanan-Shortliffe-1984/Chapter-36.pdf)). In a blinded study, eight outside infectious-disease specialists rated therapy choices for 10 meningitis cases ([Yu et al., JAMA 1979](https://jamanetwork.com/journals/jama/article-abstract/366606)).

![Bar chart of the share of 80 blind ratings judged acceptable: MYCIN 65%, Stanford faculty members 62.5%, 60%, 57.5%, 55% and 42.5%, infectious disease fellow 60%, therapy patients really got 57.5%, resident 45%, medical student 30%.](from-expert-systems-to-agentic-ai/04-mycin-blinded-evaluation.png "MYCIN blinded evaluation · every prescriber’s score")

Every prescriber, human or program, was rated on the same 10 cases by evaluators who did not know whose therapy they were judging. MYCIN was rated acceptable in 65% of ratings, ahead of every one of the five Stanford faculty specialists, whose scores ranged from 42.5% to 62.5%.

That result made the case that a program could perform at expert level in a narrow domain. Two caveats matter. Ten past cases, reviewed afterwards, is a tiny test. And none of it showed that MYCIN improved patient outcomes. MYCIN never reached routine clinical use, as the next section explains.

**PROSPECTOR** produced a striking field result. Working from data gathered before drilling at Mount Tolman, Washington, it pointed to previously unknown molybdenum mineralisation ([Campbell et al., Science 1982](https://www.science.org/doi/10.1126/science.217.4563.927)). SRI’s Nils Nilsson later noted that the find was not an economic ore deposit at the time. Claims about its dollar value should therefore be avoided ([Nilsson oral history](https://ethw.org/Oral-History:Nils_Nilsson)).

**XCON**, built by John McDermott at Carnegie Mellon, configured orders for Digital Equipment Corporation (DEC) and became the best-known commercial expert system (McDermott, *Artificial Intelligence* 19(1), 1982). DEC estimated that it saved about $25 million a year. That was DEC’s own figure; no outside auditor checked it.

## Why expert systems struggled

Expert systems rarely failed because their reasoning was poor. They failed on knowledge acquisition, maintenance, integration with everyday work and the handling of uncertainty. The commercial market built around them collapsed in the late 1980s.

### The knowledge-acquisition bottleneck

A system can only reason with knowledge someone has written down for it. Edward Feigenbaum called knowledge acquisition the critical bottleneck problem of AI (Feigenbaum, “Knowledge Engineering: The Applied Side of Artificial Intelligence”, 1980). Experts often cannot state the rules they actually follow, so knowledge engineers spent months interviewing them, encoding rules and testing the results.

The work never finished. Whenever the domain changed, through a new drug, a new product line or a new policy, the rules had to change too.

![Many experts pour know-how into a funnel that narrows to a few knowledge engineers, who turn it into IF, AND, THEN rules. When the domain changes, the work goes round again.](from-expert-systems-to-agentic-ai/05-knowledge-acquisition-bottleneck.png "knowledge-acquisition bottleneck · one narrow point, an endless loop")

All knowledge had to pass through a small number of knowledge engineers, and every change in the domain sent work back through that same narrow point.

### XCON: the success story and the maintenance warning

XCON shows both sides of the story. When DEC took the system over from Carnegie Mellon, it found it could not simply keep it running as designed in the university. The knowledge had to be corrected and extended by people trained in knowledge acquisition. DEC formed a dedicated group and needed about a year to take over maintenance ([Polit, *AI Magazine*](https://ojs.aaai.org/aimagazine/index.php/aimagazine/article/view/460/396)).

Bachant and McDermott’s “R1 Revisited: Four Years in the Trenches” (*AI Magazine*, 1984) records constant rule revision as DEC’s products changed. Reported rule counts differ because they describe different years, so read them as a growth series, not competing totals.

![Line chart of XCON’s reported rule count, to scale: 250 in April 1979, about 750 by October 1979, about 500 after a rewrite in 1980, about 3,300 in November 1983 and about 6,200 in 1987, when half of them changed every year.](from-expert-systems-to-agentic-ai/06-xcon-rule-base-growth.png "XCON rule-base growth · reported counts, drawn to scale")

The dip in 1980 came from a rewrite in a new rule language. From about 750 rules, the count then grew roughly eightfold, to about 6,200 by 1987 ([Soloway, Bachant & Jensen, AAAI-87](https://cdn.aaai.org/AAAI/1987/AAAI87-148.pdf)). Every new product meant new rules and new rule interactions to test.

### Brittleness and rule conflicts

Rule-based systems work inside the situations their authors anticipated. Outside them, with a missing fact, an unusual combination or a case from a neighbouring domain, they can fail abruptly rather than degrade gracefully.

As rule bases grew into thousands of rules, the rules overlapped and interacted in unexpected ways. Every change needed careful regression testing.

### Reasoning under uncertainty

Real evidence is incomplete, and expert systems tried several ways to represent that. MYCIN used certainty factors, its own confidence scores for a conclusion (Shortliffe & Buchanan, *Mathematical Biosciences*, 1975), while PROSPECTOR used subjective-Bayesian odds.

David Heckerman later showed that the original definition of certainty factors was inconsistent with the way MYCIN combined them ([Heckerman, UAI 1985](https://arxiv.org/pdf/1304.3419)). Analyses like this helped move the field towards Bayesian networks, maps of probabilities that update as new evidence arrives.

### Why MYCIN was never used in practice

MYCIN never reached routine use, and its developers explained why in their own book. They state plainly that MYCIN “was never used routinely in patient-care settings” ([Buchanan & Shortliffe, ch. 32](https://www.shortliffe.net/Buchanan-Shortliffe-1984/Chapter-32.pdf)). They had expected rejection for mundane reasons, quite separate from the quality of its decisions.

![A robot rated acceptable in 65% of ratings faces five hurdles before routine patient care: doctors felt no need, a separate terminal, lab results typed in again, consultations of 30 minutes to an hour, and experts and funding running short. Liability is dashed because the developers did not put it first.](from-expert-systems-to-agentic-ai/07-mycin-adoption-barriers.png "MYCIN adoption barriers · decision quality versus everyday use")

Good advice was not enough. MYCIN needed its own terminal, lab data typed in again, consultations of 30 minutes to an hour, and constant rule maintenance. Those practical barriers kept it out of routine care. Liability, the reason most often repeated elsewhere, was not what the developers put first.

Secondary sources often give liability and ethics as the main reason. The developers’ own account puts workflow, integration and maintenance first. Either way, the lesson is the same: those practical issues still decide whether AI tools are adopted today.

### Boom, bust and survival

The expert-system industry boomed in the early 1980s and collapsed late in the decade. Specialised Lisp machines lost their market around 1987, when cheaper general-purpose workstations could run Lisp adequately, and strategic AI funding was cut.

Henry Kautz’s account of AI’s “summers” and “winters” stresses that research did not stop during the downturn. Work on Bayesian networks, for example, continued ([Kautz, *AI Magazine*, 2022](https://www.cs.virginia.edu/~rmw7my/papers/AI%20Magazine%20-%202022%20-%20Kautz%20-%20The%20third%20AI%20summer%20%20AAAI%20Robert%20S%20%20Engelmore%20Memorial%20Lecture.pdf)).

![A roller coaster in four phases: research in the 1960s and 70s, boom in the early 1980s, bust in the late 1980s as Lisp machines lost their market, and survival from the 1990s as rules, ontologies and Bayesian networks carried on. The curve is an illustration.](from-expert-systems-to-agentic-ai/08-expert-system-boom-bust.png "expert-system industry · boom, bust and survival")

The bust ended a hardware market and a business label. The ideas moved into products that rarely called themselves expert systems. What declined was the industry and the label, not the techniques. Rules, constraint solving and knowledge representation carried on under other names.

## Parallel developments: decision support and learning from data

Two other lines matured alongside expert systems. Decision-support systems combined data, models and reports to help people decide. Machine learning removed the need to write knowledge by hand.

![Timeline with four lanes side by side: rules and knowledge from 1965, handling doubt from 1975, learning from data throughout, and language models and agents from 2020.](from-expert-systems-to-agentic-ai/25-four-lines-timeline.png "four lines of work · running in parallel")

### Decision support and “decision intelligence”

A decision-support system (DSS) combines data, models, reports, optimisation and sometimes rules to help a person make a decision. The boundary with expert systems is less clean than the labels imply. MYCIN advised a physician, who kept the final call, while XCON acted on its own. What set DSS apart as a field was its broader mix of data, models and reports, not a monopoly on human decision-making.

Modern clinical decision support sits directly in MYCIN’s lineage. MYCIN’s own successor, ONCOCIN, was redesigned specifically to overcome the barriers that had kept MYCIN out of clinical use ([Buchanan & Shortliffe, ch. 32](https://www.shortliffe.net/Buchanan-Shortliffe-1984/Chapter-32.pdf)).

“Decision intelligence” is a newer practitioner and analyst term, used by Gartner, Lorien Pratt and Cassie Kozyrkov among others. It has no standard technical definition. Treat it as an evolving label, not a successor technology.

### Machine learning and deep learning

Machine learning (ML) learns a mapping from examples instead of following rules a person wrote. Classical statistical ML usually works on features engineers design. Deep learning uses multi-layer neural networks. It learns its own representations from raw data such as pixels, audio or text ([Goodfellow, Bengio & Courville, *Deep Learning*, 2016](https://www.deeplearningbook.org/)).

This attacked the knowledge-acquisition bottleneck directly: collect data instead of interviewing experts. The price was inspectability. A learned model can be highly accurate. Its knowledge is spread across millions of weights that no one can read or edit one fact at a time.

![Grid of three approaches. In expert systems people write everything and the rules can be read. In statistical learning people choose the features and the rest is learned. In deep learning both are learned, and it is hardest to read.](from-expert-systems-to-agentic-ai/09-symbolic-vs-statistical-vs-deep-learning.png "symbolic AI, statistical ML and deep learning · where people write the knowledge")

Moving down the rows, less knowledge is written by people and more is learned from data. The price is that the result becomes harder to read, check and edit.

Learning-based methods became the default for perception and pattern tasks: image and speech recognition, language processing, forecasting and anomaly detection. Explicit rules kept the tasks where decisions must be exact, explainable and easy to change.

## The return of explicit knowledge

Explicit knowledge never left. It moved into knowledge-based systems, ontologies, knowledge graphs and business-rule engines. Now it is being reconnected to neural networks in neuro-symbolic research.

### Expert system, knowledge-based system or rule engine?

The three terms are often mixed up. A **knowledge-based system (KBS)** is any system whose behaviour comes from an explicit representation of knowledge: rules, frames, ontologies or stored cases. An **expert system** is a KBS built to match a human specialist’s judgement in a narrow domain, usually with a consultation dialogue and an explanation facility.

A **rule engine** is only the machinery: a pattern matcher plus an agenda that runs rules over data. It makes no claim to expertise. Every expert system is a KBS, but a rule engine is a component that may or may not be used to build one.

![A house labelled knowledge-based systems holds expert systems, knowledge graphs and case-based systems. Outside it, a rule engine drawn as gears can power the house but mostly runs business rules today.](from-expert-systems-to-agentic-ai/10-kbs-expert-system-rule-engine.png "KBS, expert system and rule engine · how the terms relate")

Expert systems are one kind of knowledge-based system. A rule engine sits outside that family: it can power an expert system, but today it mostly runs business rules.

### Ontologies and knowledge graphs: storing versus reasoning

An ontology is a shared, formal vocabulary for a field: the kinds of things in it, their properties and the axioms connecting them. The W3C stack of RDF, RDFS and OWL is the common standard. SWRL, often used for rules, is a W3C member submission rather than a formal recommendation. A reasoner can then derive facts that were never stored: class membership through subclass links, inverse and transitive relations, or contradictions.

That is the difference between storing information and representing relationships software can reason over. The next example uses the booking assistant from the opening.

![Three stored facts: a beard trim is a kind of barbering service, a barbering service requires a licensed barber, and Sam is a licensed barber. A yellow dashed link shows the new conclusion: Sam can perform a beard trim.](from-expert-systems-to-agentic-ai/11-knowledge-graph-inference.png "knowledge graph · three stored facts, one rule, one inferred fact")

Nobody typed “Sam can perform a beard trim”. The reasoner derived it from three stored facts and one rule. A beard trim is a kind of barbering service. A barbering service requires a licensed barber. Sam is a licensed barber. Change one of those facts and the conclusion changes with it.

Large knowledge graphs use formal reasoning to very different degrees. Clinical terminology such as SNOMED CT is built on description logic, while many enterprise graphs are used mainly for lookup and linking. Cyc, a decades-long effort to hand-encode common sense, shows the knowledge-acquisition bottleneck at its largest scale.

### Rule engines and the Rete algorithm

Modern business-rule engines descend directly from the expert-system era. In 1982, Charles Forgy’s Rete algorithm made them much faster. It compiles rule conditions into a network of shared tests and remembers partial matches. Each new fact is checked only against the tests it can affect ([Forgy, *Artificial Intelligence* 19(1)](https://www.osti.gov/etdeweb/biblio/5363922)).

Rete powered OPS5, the language XCON ran on. Its ideas live on in CLIPS, Drools, IBM Operational Decision Manager and FICO Blaze Advisor.

![A new fact goes to two checks: is the account overdue, and has payment not arrived. The overdue check feeds rule 2, which sends a reminder, and also joins the payment check to fire rule 1, which flags the account for review.](from-expert-systems-to-agentic-ai/12-rete-network.png "Rete network · two rules sharing one condition test")

Both rules need the “account is overdue” test, so Rete runs it once and shares the result. When a payment arrives later, only the payment test and the join are checked again.

Rule engines are used where decisions must be exact, versioned and auditable: eligibility checks, pricing limits, policy and compliance, fraud rules and operational automation. Most of these deployments are rule engines, not expert systems. In modern AI applications they often sit behind a language model, which interprets a flexible request and hands the exact decision to rules.

### Hybrid AI and neuro-symbolic AI

Hybrid AI combines learned and symbolic methods in one application, usually as a pipeline. A neural model produces a label, and a rule engine applies policy to it. Neuro-symbolic AI aims for deeper integration. Symbolic knowledge can shape learning, neural components can guide symbolic search, or logic can become part of the training objective.

![Top: a hybrid pipeline where data goes to a model, its label and score go to a rulebook, and a decision comes out. Bottom: a neuro-symbolic pair, with proposals going from model to rulebook and feedback coming back.](from-expert-systems-to-agentic-ai/13-hybrid-vs-neurosymbolic.png "hybrid pipeline vs neuro-symbolic integration")

In a hybrid pipeline, each part works alone and errors flow one way. Neuro-symbolic systems connect the parts in both directions, so explicit knowledge can guide or correct what the network produces.

Henry Kautz offered a widely cited taxonomy of six ways to combine the two in his AAAI Engelmore lecture. It was published as “The Third AI Summer” ([*AI Magazine* 43(1), 2022](https://www.cs.virginia.edu/~rmw7my/papers/AI%20Magazine%20-%202022%20-%20Kautz%20-%20The%20third%20AI%20summer%20%20AAAI%20Robert%20S%20%20Engelmore%20Memorial%20Lecture.pdf)). He calls it only one possible taxonomy. The third type is printed as Neuro | Symbolic in the article and written Neuro;Symbolic in his lecture slides.

| Kautz type | How the parts connect | Example |
| --- | --- | --- |
| Symbolic Neuro Symbolic | Symbols in, a neural network in the middle, symbols out | Standard NLP pipelines over word tokens |
| Symbolic\[Neuro\] | A symbolic search calls a neural network as a subroutine | AlphaGo-style game-tree search |
| Neuro;Symbolic | A neural front end feeds a symbolic reasoner | Neuro-Symbolic Concept Learner |
| Neuro:Symbolic → Neuro | Symbolic rules generate training data for a network | Training on symbolically generated examples |
| Neuro\_Symbolic | Logic shapes the network’s structure or its training loss | Logic Tensor Networks |
| Neuro\[Symbolic\] | A neural engine calls symbolic reasoning inside itself | Aspirational; no mature example |

Other key works include Garcez and Lamb’s “Neurosymbolic AI: the 3rd wave” ([*Artificial Intelligence Review*, 2023](https://link.springer.com/article/10.1007/s10462-023-10448-w)), Logic Tensor Networks (*Artificial Intelligence*, 2022) and DeepProbLog (NeurIPS 2018).

### AlphaGeometry: a demonstrated result

The clearest recent success is DeepMind’s AlphaGeometry ([Trinh et al., *Nature* 625, 2024](https://doi.org/10.1038/s41586-023-06747-5)). A symbolic deduction engine tries to prove a geometry problem. When it gets stuck, a language model proposes an auxiliary construction, such as a new point, and the engine tries again.

It solved 25 of the 30 problems in IMO-AG-30. That benchmark covers International Mathematical Olympiad (IMO) geometry problems from 2000 onwards that its formal language can express. The previous best method, Wu’s method, solved 10. A follow-up preprint, AlphaGeometry2, reports solving 84% of IMO geometry problems from 2000 to 2024 ([arXiv:2502.03544](https://arxiv.org/pdf/2502.03544)).

![A logic engine that is stuck asks a language model, which suggests a new point on a triangle so the engine can try again. AlphaGeometry solved 25 of 30 olympiad problems and Wu’s method 10 of 30.](from-expert-systems-to-agentic-ai/14-alphageometry-propose-prove.png "AlphaGeometry · propose-and-prove loop")

The language model never writes the proof. It only suggests constructions; every proof step comes from the symbolic engine, which is why each result can be checked.

The success has a condition attached. Geometry has a well-defined formal language and a sound deduction engine; most business domains have neither. Better compositional reasoning, data efficiency, interpretability and constraint handling are motivations in neuro-symbolic papers, not guaranteed benefits.

Neuro-symbolic AI is an active research programme, not a solved or widely deployed architecture. Hamilton et al.’s structured review of its record in natural-language processing (*Semantic Web*, 2022) is a useful sceptical counterweight.

## The generative AI shift: LLMs and retrieval

Large language models hold knowledge in learned parameters, not in addressable facts. That makes them flexible with language. It also makes them unable, on their own, to guarantee correctness, provenance or logical validity.

### How LLMs differ from explicit knowledge bases

Ask a large language model whether Sam is free at 3pm and it will answer confidently. Unless something connects it to the calendar, it is guessing.

The original RAG paper states the problem plainly. Pre-trained language models store a great deal of factual knowledge in their parameters, but their ability to access and use it precisely is limited. Providing provenance for their outputs and updating their knowledge remain open problems ([Lewis et al., 2020](https://arxiv.org/abs/2005.11401)).

In a knowledge base, each fact is a separate entry you can source, correct, delete and reason over soundly. In an LLM, knowledge is spread across billions of weights and every output is sampled. The result can be fluent and still false, and it is not guaranteed to be logically valid. A generated “explanation” is more generated text, not a trace of how the answer was computed.

![A cabinet keeps each fact in its own drawer, where it can be found, cited, fixed or deleted. A language model scatters one fact across many dots, with no single place to check or fix.](from-expert-systems-to-agentic-ai/15-knowledge-base-vs-llm.png "knowledge base vs LLM · where a fact lives")

In a knowledge base you can find, cite, correct or delete a fact in one place. An LLM has no such place, which is why grounding and verification have to come from outside the model.

### Retrieval-augmented generation

RAG connects a generative model to an external retrieval system. Think of an open-book exam. In the original design, a sequence-to-sequence generator was paired with a dense vector index of Wikipedia. The authors called the combination “parametric and non-parametric memory” ([Lewis et al., NeurIPS 2020](https://arxiv.org/abs/2005.11401)). At query time, relevant passages are retrieved and supplied to the model as context.

RAG addresses three real problems. Knowledge can be updated by changing the index rather than retraining the model. Answers can cite the passages they used. Organisation-specific information can be brought in without fine-tuning.

RAG does not guarantee that the right documents are retrieved, that they are complete or current, or that the model interprets them correctly. Barnett et al. studied three RAG deployments and catalogued seven points where they failed ([CAIN 2024](https://dl.acm.org/doi/10.1145/3644815.3644945)). Their conclusion is that a RAG system can only be properly validated while it runs. Its robustness grows through operation rather than being designed in at the start.

![A retrieval pipeline with seven numbered failure points: missing from the documents, ranked too low, dropped from the context, missed by the model, wrong format, too vague or too detailed, and incomplete.](from-expert-systems-to-agentic-ai/16-rag-seven-failure-points.png "RAG pipeline · seven failure points")

Four of the seven failure points arise at generation, after the right text may already have been found. Testing retrieval alone is therefore not enough.

RAG is neither a knowledge base nor an expert system. It retrieves text and hands it to a generator, with no inference engine and no consistency guarantees.

GraphRAG and knowledge-graph-augmented retrieval are the closest bridge back to knowledge-based systems, because they retrieve over an entity-and-relation graph ([Edge et al., 2024](https://arxiv.org/abs/2404.16130), preprint). Those graphs are usually extracted by an LLM, so they inherit its extraction errors.

## The agentic era

An AI agent lets a model choose tools and steps at run time instead of following a fixed script. That flexibility is its value and its main risk.

### Agent, chatbot or workflow?

Russell and Norvig define an agent as anything that perceives its environment through sensors and acts on it through actuators (*Artificial Intelligence: A Modern Approach*, 4th ed.). By that definition a thermostat is an agent, so the word alone says nothing about sophistication.

In practice the useful distinction is who decides the next step. A chatbot only produces text. A conventional workflow runs steps a developer fixed in advance, even if an LLM fills some of them in. An LLM agent chooses which tool to call, in what order, and when it is done.

A chatbot can tell you how to book a beard trim. A workflow walks every customer through the same screens. An agent can check the calendar, look up Sam’s licence, read the shop’s cancellation policy and try another barber when Sam is busy. That flexibility is the point. It is also the risk.

![Four rising steps: a chatbot only writes text, a workflow follows fixed steps, an agent picks its own tools, and an agent team hands work around. Decisions move from the developer to the model.](from-expert-systems-to-agentic-ai/17-autonomy-spectrum.png "autonomy spectrum · chatbot to multi-agent system")

Moving right, the model takes over decisions the developer used to fix in code. Each step adds capability and also adds new ways to fail.

Autonomy is a spectrum, and many systems marketed as “agents” sit close to the workflow end of it.

### Inside an agent loop

A widely cited survey organises LLM agents into four modules: a profile (role and instructions), memory, planning and action ([Wang et al., *Frontiers of Computer Science*, 2024](https://link.springer.com/article/10.1007/s11704-024-40231-1)). Three papers defined the core patterns:

1. **ReAct** interleaves reasoning steps with tool actions (Yao et al., ICLR 2023).
2. **Toolformer** teaches a model to decide for itself when to call an API (Schick et al., NeurIPS 2023).
3. **Reflexion** stores verbal self-critique in memory and retries the task ([Shinn et al., NeurIPS 2023](https://proceedings.neurips.cc/paper_files/paper/2023/file/1b44b878bb782e6954cd888628510e90-Paper-Conference.pdf)).

![A loop of plan, check, act and observe. Rules decide at the check, and risky actions go to a person for approval. When the goal is met, the agent answers.](from-expert-systems-to-agentic-ai/18-agent-loop.png "agent loop · plan, check, act, observe")

The model only proposes. A policy check, and for high-risk actions a person, sits between every proposal and the tool that would carry it out.

These patterns help, but agents remain unreliable on long, realistic tasks. Reflexion reports 91% pass@1 on the HumanEval coding benchmark, yet its own paper shows little gain over ReAct on the WebShop shopping task.

Take τ-bench, a benchmark of customer-service tasks with tools and policies. GPT-4o succeeded on 61.2% of retail tasks and 35.2% of airline tasks in a single try. Asked to succeed on the same retail task in all of eight tries, it managed fewer than 25% ([Yao et al., 2024](https://arxiv.org/abs/2406.12045), ICLR 2025).

The same benchmark shows why written rules matter. In the paper’s policy-removal ablation, the researchers deleted the domain policy from GPT-4o’s prompt to see what changed. On retail tasks, where the rules are close to common sense, success fell from 61.2% to 56.8%. On airline tasks, where the rules are complex and specific, success fell from a 33.2% ablation baseline to 10.8%.

![Two charts for GPT-4o. It completed 61.2% of retail tasks in one try but under 25% when all eight tries had to succeed. Without the written policy, retail success fell from 61.2% to 56.8% and airline success from 33.2% to 10.8%.](from-expert-systems-to-agentic-ai/27-agent-reliability.png "agent reliability · repeat attempts, and the value of written rules")

### Using deterministic rules to constrain an LLM

The safest agents give the model as little final authority as possible. Deterministic code and rules can check the model’s work at four points. They can check the shape of what it proposes, whether the action is allowed, what the tool can reach, and what goes back to the user.

![A robot carrying a request faces four gates: shape, policy, reach and reply. Any no stops the action, which is rejected, sent back to the user or passed to a person.](from-expert-systems-to-agentic-ai/19-deterministic-constraints.png "deterministic constraints · four checks around an LLM")

Each check can stop a bad proposal before it does harm, and none of them depends on the model judging its own work.

This matches OWASP’s guidance on “Excessive Agency” (LLM06 in its 2025 Top 10 for LLM applications). OWASP traces agent harm to three root causes: excessive functionality, excessive permissions and excessive autonomy.

### Uncertainty, tool failures and conflicting sources

Agents need explicit rules for when things go wrong. Treat tool outputs as data, never as instructions. Retry only calls that are safe to repeat, and report failures instead of letting the model fill in a result.

When sources disagree, trust them in order of authority, and escalate to a person when a consequential fact is in dispute.

![A podium of sources: the live system first, checked documents second, the model’s memory third. If they disagree on something that matters, a person decides.](from-expert-systems-to-agentic-ai/20-source-authority.png "source authority · ranking and escalation")

A live system of record outranks a retrieved document, which outranks whatever the model remembers. When sources disagree on something that matters, a person decides.

This is the same instinct behind MYCIN’s certainty factors and PROSPECTOR’s odds, applied to the whole system rather than to single rules.

## Back to the booking assistant: who decides each step?

The principle is easy to agree with and harder to apply. Go back to the booking request from the opening and ask, at each step, who is allowed to decide. Give each subtask to the method whose failures are acceptable for it.

A business voice assistant that books appointments shows how expert-system ideas and LLM capabilities fit together in one system.

![Ten booking steps coloured and marked by who decides. Learned models hear the words and pick out details, retrieval finds the policy, rules check constraints and approve actions, systems of record handle availability, booking and read-back, and people monitor and review exceptions.](from-expert-systems-to-agentic-ai/21-booking-assistant-stages.png "booking assistant · ten stages coloured by method")

Learned models handle the caller’s words. Rules, the calendar and the booking API decide what is true and what happens, and people review the exceptions. The table below gives the reason for each choice.

| Stage | Method | Why this method |
| --- | --- | --- |
| Speech to text | Speech-recognition model | Perception is a learned task |
| Intent and details (service, date, staff) | LLM with schema-constrained output | Handles flexible wording; the schema catches malformed results |
| Policy knowledge (cancellation terms, preparation) | RAG over curated documents, with citations | Keeps answers current and traceable; still subject to retrieval failures |
| Constraints (opening hours, durations, staff eligibility) | Deterministic code or a rule engine | Exact, testable and versioned |
| Availability | Calendar API query | The system of record, never the model’s belief |
| Choosing the next action | LLM proposes; policy layer approves | Bounded autonomy, avoiding excessive agency |
| Making the booking | Authorised API with a least-privilege token and an idempotency key | Prevents duplicate bookings and blocks injected side actions |
| Confirmation | Read back the booking from the API response | The truth comes from the system, not from generated text |
| Monitoring and review | Logs, traces and an escalation queue | Robustness is proven in operation |

The expert-system ideas sit in the middle of the table: constraints, policy checks and authoritative lookups. The LLM’s strengths sit at the edges, where it turns speech and loose wording into structured requests.

A language model should never be the authority on whether a slot is free or a payment succeeded. Those answers come from the systems that own them.

### One request, end to end

Consider a caller who says, “I need a beard trim with Sam tomorrow at three.” The speech model returns text. The language model extracts a structured request: service `beard trim`, barber `Sam`, and the requested date and time. A schema check rejects the result if a required field is missing or the date is malformed.

The rule layer then checks that the shop offers beard trims and that Sam is licensed for that service. It also checks that the appointment fits the opening hours and service duration. Only then is the calendar API queried for Sam’s actual availability. If the slot is taken, the model may suggest another time, but it cannot invent one.

Once the request passes those checks, the booking API is called with a least-privilege token and an idempotency key. The confirmation is read back from the API response rather than written by the model. If a policy document and the booking system disagree about cancellation terms, the conflict is logged and escalated instead of being resolved by the model.

![Six-panel comic: a caller asks for a beard trim with Sam at three, the model fills in a form, the rulebook checks it, the calendar shows Sam is free, the system books it, and the agent reads back the result.](from-expert-systems-to-agentic-ai/26-one-request-end-to-end.png "one request · six steps")

The trace shows the division of labour. Learned components handle language and ambiguity; the symbolic layer checks constraints; the system of record decides facts. That arrangement is not a compromise between two eras. It is what lets a probabilistic model take part in a decision that still has to be exact.

## Safety and evaluation

Expert-system builders faced two questions: how to explain a conclusion and how to test it. Agentic systems face a third: when must a person decide? They can act through tools.

### Explaining a recommendation

An expert system could replay the chain of rules it fired, so its explanation was a faithful trace of the computation. An LLM’s explanation of its own answer is generated text and may not reflect what actually produced the answer.

In a hybrid system, the explanation should come from the steps that carried the decision: rules fired, API responses and retrieved passages. Those steps should be logged.

Suppose an agent promises a refund. The record should show which policy passage it retrieved, which payment API answered, and who approved the exception. A paragraph the model writes afterwards is not evidence.

### Testing and auditing decisions

MYCIN’s blinded comparison against several experts on the same cases is still a good model for evaluation. Rule components need a unit test for each rule plus regression suites, because XCON showed how product changes break rule interactions.

LLM components need held-out evaluation sets and monitoring in production. Every decision should leave an immutable record of its inputs, retrieved context, tool calls and approvals.

### Which actions need human approval

Require human approval for actions that are irreversible, financial, safety- or health-related, legally binding, or that disclose personal data. OWASP lists high-impact actions taken without a human in the loop (“excessive autonomy”) as a root cause of agent harm.

![Impact plotted against how hard an action is to undo. Easy to undo, low impact: just do it. Easy to undo, high impact: do it, then tell someone. Hard to undo, low impact: ask the customer to confirm. Hard to undo, high impact: ask a person first.](from-expert-systems-to-agentic-ai/22-human-approval-matrix.png "human approval · reversibility versus impact")

Only the top-right corner needs a person to approve each action. Elsewhere the system can act on its own, notify someone afterwards, or ask the customer to confirm.

### Measuring reliability, accuracy, latency and cost

Measure each component separately as well as the whole task, and measure consistency, not just single-run success.

| Measure | What to track | Booking-assistant example |
| --- | --- | --- |
| Component accuracy | Each part on its own: intent F1, retrieval recall@k, constraint-check correctness | Did it extract the right service and date? |
| End-to-end success | Whole tasks completed correctly | Was the right appointment booked? |
| Consistency | Success across repeated trials of the same task (τ-bench’s pass^k) | Does the same request succeed every time? |
| Latency | p50 and p95 time per turn | Does the caller wait in silence? |
| Cost | Cost per completed task, including retries | What does one successful booking cost? |

### Security risks of giving agents tools

The OWASP Top 10 for LLM Applications 2025 lists prompt injection first. The rest cover sensitive information disclosure, supply chain, data and model poisoning, improper output handling and excessive agency. They also cover system prompt leakage, vector and embedding weaknesses, misinformation and unbounded consumption.

For agents, indirect prompt injection is the sharpest risk. Any agent that reads web pages, documents or emails can be handed instructions hidden in that content. A customer email might contain a line telling the agent to ignore its rules and send the customer list.

![A trap hidden in an email is read by an agent, obeyed as if the user had asked, and causes damage with the agent’s own access. Each step has a control: limit sources, mark content untrusted, check each action and limit access.](from-expert-systems-to-agentic-ai/23-indirect-prompt-injection.png "indirect prompt injection · attack path and controls")

No single control is enough, because a model cannot reliably tell instructions from data. Layered controls limit the damage an obeyed injection can do and keep it from reaching actions outside the permissions and policies the system has authorised.

OWASP published a separate Top 10 for Agentic Applications in December 2025. It runs from agent goal hijack and tool misuse, through memory and context poisoning and cascading failures, to rogue agents ([OWASP GenAI Security Project](https://genai.owasp.org/wp-content/uploads/2026/11/OWASP-Top-10-for-Agentic-Applications-2026-12.6-1-1.pdf)).

## Conclusion: evolution through integration

Expert systems were an early, partly successful attempt to make specialist knowledge usable by computers. Their explicit rules and knowledge bases did not vanish when machine learning rose. They moved into rule engines, knowledge graphs and decision support, and they now constrain systems built around learned models.

![What changed: learning from data, plain-language requests, live data and APIs, images and audio, agents that run multi-step tasks, and cloud building blocks. What stayed: organised knowledge, rules and limits, reasoning, expert know-how, showing the working, testing and people in charge.](from-expert-systems-to-agentic-ai/24-what-changed-what-stayed.png "what changed and what stayed · summary")

The left column explains why modern systems can do far more than expert systems could. The right column explains why they still need what expert-system builders cared about.

Generative AI and agents have greatly widened what software can interpret and do. They have not removed the need for reliable knowledge, exact constraints, verification and human oversight, the same problems expert-system builders worked on.

Modern AI did not simply replace expert systems. It widened the set of methods for representing knowledge, learning from data, reasoning under constraints and acting on decisions, and the strongest systems combine them.

Some questions remain open. Neuro-symbolic methods have shown striking results in formal domains such as geometry, but not yet in messy business domains. Agent reliability across repeated attempts remains low on realistic benchmarks. And the knowledge-acquisition bottleneck has changed shape rather than disappeared: someone still has to curate the documents, rules and policies that keep these systems honest.

The next time you use an AI agent, ask which part is allowed to say yes. In a well-built system, the model suggests and the rulebook decides.

## References

Sources accessed 21–22 December 2026. Peer-review status is given for recent work; arXiv items are preprints unless a venue is named.

### Expert systems and their history

1. Feigenbaum, E. A. (1980). Knowledge Engineering: The Applied Side of Artificial Intelligence. Stanford Heuristic Programming Project report HPP-80-21.
2. Shortliffe, E. H. & Buchanan, B. G. (1975). A model of inexact reasoning in medicine. *Mathematical Biosciences* 23, 351–379.
3. Yu, V. L. et al. (1979). [Antimicrobial selection by a computer: a blinded evaluation by infectious diseases experts](https://jamanetwork.com/journals/jama/article-abstract/366606). *JAMA* 242(12), 1279–1282.
4. Buchanan, B. G. & Shortliffe, E. H. (eds.) (1984). *Rule-Based Expert Systems: The MYCIN Experiments of the Stanford Heuristic Programming Project*. Addison-Wesley. Chapters cited: [15](https://www.shortliffe.net/Buchanan-Shortliffe-1984/Chapter-15.pdf), [32](https://www.shortliffe.net/Buchanan-Shortliffe-1984/Chapter-32.pdf), [36](https://www.shortliffe.net/Buchanan-Shortliffe-1984/Chapter-36.pdf).
5. McDermott, J. (1982). R1: A rule-based configurer of computer systems. *Artificial Intelligence* 19(1), 39–88.
6. Campbell, A. N., Hollister, V. F., Duda, R. O. & Hart, P. E. (1982). [Recognition of a hidden mineral deposit by an artificial intelligence program](https://www.science.org/doi/10.1126/science.217.4563.927). *Science* 217(4563), 927–929.
7. Bachant, J. & McDermott, J. (1984). R1 revisited: four years in the trenches. *AI Magazine* 5(3), 21–32.
8. Polit, S. (1984). [R1 and beyond: AI technology transfer at Digital Equipment Corporation](https://ojs.aaai.org/aimagazine/index.php/aimagazine/article/view/460/396). *AI Magazine* 5(4), 76–79.
9. Heckerman, D. (1985). [Probabilistic interpretations for MYCIN’s certainty factors](https://arxiv.org/pdf/1304.3419). *Proceedings of UAI 1985*, pp. 167–196.
10. Soloway, E., Bachant, J. & Jensen, K. (1987). [Assessing the maintainability of XCON-in-RIME: coping with the problems of a very large rule-base](https://cdn.aaai.org/AAAI/1987/AAAI87-148.pdf). Proceedings of AAAI-87, pp. 824–829. Peer-reviewed.
11. Nilsson, N. [Oral history](https://ethw.org/Oral-History:Nils_Nilsson). Engineering and Technology History Wiki.

### Rule engines, textbooks and learning

12. Forgy, C. L. (1982). [Rete: a fast algorithm for the many pattern/many object pattern match problem](https://www.osti.gov/etdeweb/biblio/5363922). *Artificial Intelligence* 19(1), 17–37.
13. Russell, S. & Norvig, P. (2020). *Artificial Intelligence: A Modern Approach*, 4th ed. Pearson.
14. Goodfellow, I., Bengio, Y. & Courville, A. (2016). [*Deep Learning*](https://www.deeplearningbook.org/). MIT Press.

### Neuro-symbolic AI

15. Kautz, H. (2022). [The third AI summer: AAAI Robert S. Engelmore Memorial Lecture](https://www.cs.virginia.edu/~rmw7my/papers/AI%20Magazine%20-%202022%20-%20Kautz%20-%20The%20third%20AI%20summer%20%20AAAI%20Robert%20S%20%20Engelmore%20Memorial%20Lecture.pdf). *AI Magazine* 43(1). Peer-reviewed.
16. Garcez, A. d’Avila & Lamb, L. C. (2023). [Neurosymbolic AI: the 3rd wave](https://link.springer.com/article/10.1007/s10462-023-10448-w). *Artificial Intelligence Review* 56, 12387–12406. Peer-reviewed.
17. Badreddine, S. et al. (2022). Logic Tensor Networks. *Artificial Intelligence* 303, 103649. Peer-reviewed.
18. Manhaeve, R. et al. (2018). DeepProbLog: neural probabilistic logic programming. NeurIPS 2018. Peer-reviewed.
19. Trinh, T. H. et al. (2024). [Solving olympiad geometry without human demonstrations](https://doi.org/10.1038/s41586-023-06747-5). *Nature* 625, 476–482. Peer-reviewed.
20. Chervonyi, Y. et al. (2025). [Gold-medalist performance in solving olympiad geometry with AlphaGeometry2](https://arxiv.org/pdf/2502.03544). arXiv:2502.03544. Preprint.
21. Hamilton, K. et al. (2022). Is neuro-symbolic AI meeting its promises in natural language processing? A structured review. *Semantic Web*. Peer-reviewed.

### LLMs, retrieval and agents

22. Lewis, P. et al. (2020). [Retrieval-augmented generation for knowledge-intensive NLP tasks](https://arxiv.org/abs/2005.11401). NeurIPS 2020. Peer-reviewed.
23. Barnett, S. et al. (2024). [Seven failure points when engineering a retrieval augmented generation system](https://dl.acm.org/doi/10.1145/3644815.3644945). CAIN 2024, pp. 194–199. Peer-reviewed.
24. Edge, D. et al. (2024). [From local to global: a graph RAG approach to query-focused summarization](https://arxiv.org/abs/2404.16130). Preprint.
25. Yao, S. et al. (2023). ReAct: synergizing reasoning and acting in language models. ICLR 2023. Peer-reviewed.
26. Schick, T. et al. (2023). Toolformer: language models can teach themselves to use tools. NeurIPS 2023. Peer-reviewed.
27. Shinn, N. et al. (2023). [Reflexion: language agents with verbal reinforcement learning](https://proceedings.neurips.cc/paper_files/paper/2023/file/1b44b878bb782e6954cd888628510e90-Paper-Conference.pdf). NeurIPS 2023. Peer-reviewed.
28. Wang, L. et al. (2024). [A survey on large language model based autonomous agents](https://link.springer.com/article/10.1007/s11704-024-40231-1). *Frontiers of Computer Science* 18(6), 186345. Peer-reviewed.
29. Yao, S., Shinn, N., Razavi, P. & Narasimhan, K. (2024). [τ-bench: a benchmark for tool-agent-user interaction in real-world domains](https://arxiv.org/abs/2406.12045). arXiv:2406.12045; published at ICLR 2025. Peer-reviewed.

### Security

30. OWASP GenAI Security Project (2024). OWASP Top 10 for LLM Applications 2025. Practitioner standard, not peer-reviewed.
31. OWASP GenAI Security Project (2025). [OWASP Top 10 for Agentic Applications 2026](https://genai.owasp.org/wp-content/uploads/2026/11/OWASP-Top-10-for-Agentic-Applications-2026-12.6-1-1.pdf). Practitioner standard, not peer-reviewed.
