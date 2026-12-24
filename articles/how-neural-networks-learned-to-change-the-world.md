---
title: "How neural networks learned to change the world"
slug: "how-neural-networks-learned-to-change-the-world"
date: "2026-12-20"
updated: "2026-12-24"
description: "Behind chatbots, weather forecasts and Nobel-winning science sits one surprisingly simple idea. Here is how it works, where it came from, and what it still gets wrong."
tags: ["neural networks", "deep learning", "artificial intelligence"]
---

In July 1958, the US Navy showed reporters a machine that had learned to tell left from right. A news report carried by *The New York Times* said the Navy expected it would one day “walk, talk, see, write, reproduce itself and be conscious of its existence.”

That machine was Frank Rosenblatt’s perceptron, one of the first artificial neural networks. The promise was wildly premature. Funding dried up, the idea fell out of fashion, and for decades neural networks were a fringe interest.

Then, in October 2024, two Nobel Prizes went to neural-network research in the same week. The [physics prize](https://www.nobelprize.org/prizes/physics/2024/press-release/) honoured John Hopfield and Geoffrey Hinton for the foundations of machine learning. Half of the [chemistry prize](https://www.nobelprize.org/prizes/chemistry/2024/press-release/) went to the creators of AlphaFold, a neural network that predicts the 3D shapes of proteins.

Between those two moments, neural networks went from a written-off idea to the engine of modern AI. They power chatbots used by more than a billion people a week and the face unlock on your phone. Increasingly, they also power the weather forecast you checked this morning.

**The short version:** a neural network is a simple arithmetic loop repeated at enormous scale. Multiply inputs by weights, add them up, bend the result, compare it with the answer, nudge the weights, and repeat. In 1958 that loop was a curiosity. In 2024 it won Nobel Prizes.

## What a neural network actually is

The terms get muddled, so start with where things sit. Artificial intelligence is the broad goal of machines doing things that need intelligence. Machine learning is the part of AI where systems learn from examples instead of following hand-written rules.

Neural networks are one family of machine-learning models. Deep learning simply means neural networks with many layers, and it is the kind behind almost every AI headline since 2012.

![Four nested boxes showing deep learning inside neural networks, inside machine learning, inside artificial intelligence](how-neural-networks-learned-to-change-the-world/01-where-neural-networks-fit.png "Where neural networks fit · four nested fields")

### The artificial neuron

A neural network is built from tiny units called artificial neurons. Each one does something almost embarrassingly simple. It takes in a few numbers and multiplies each by a “weight”. It adds them up with a small offset called a bias, then passes the total through an activation function.

![Diagram of one artificial neuron: three inputs multiplied by weights, summed with a bias, passed through an activation function to an output](how-neural-networks-learned-to-change-the-world/02-one-artificial-neuron.png "One artificial neuron · inputs, weights, sum, activation")

Think of the weights as volume knobs on a mixing desk. A large weight turns an input up; a weight near zero mutes it. The activation function then decides how strongly the neuron “fires”. A popular choice, ReLU, simply turns any negative number into zero.

That last step matters more than it looks. Without it, any stack of neurons collapses into one straight-line calculation, however many you add. With it, a network can bend to fit the curves and tangles of real data.

### From neurons to networks

One neuron is not much use. The power comes from wiring thousands, or billions, of them together in layers.

![A small network with an input layer, two hidden layers and an output layer, each layer building on the one before](how-neural-networks-learned-to-change-the-world/03-a-small-neural-network.png "A small network · input, two hidden layers, output")

Data enters at the input layer: pixel brightness values, words turned into numbers, sensor readings. Each hidden layer builds on the one before, finding simple patterns first and combining them into more abstract ideas. The output layer gives the answer, such as “cat” or the next word in a sentence.

All the weights and biases together are called parameters, and they are the network’s knowledge. GPT-3, released in 2020, had 175 billion of them.

### Is it really like a brain?

Only loosely. Neural networks were inspired by biology the way aeroplanes were inspired by birds: they share a principle, not a mechanism. Real neurons talk in timed electrical spikes and learn continuously from a handful of examples. Artificial ones pass plain numbers and learn offline from millions.

The efficiency gap is striking. The human brain has about 86 billion neurons. By one rough estimate cited by [NIST](https://www.nist.gov/blogs/taking-measure/brain-inspired-computing-can-help-us-create-faster-more-energy-efficient), it does an exaflop’s worth of work on about 20 watts. Training a frontier AI model takes data centres drawing many megawatts, with the largest runs now above 100 megawatts (Epoch AI, 2025).

## How a network learns

A brand-new network knows nothing. Its weights start as random numbers, so its first guesses are nonsense. Learning means adjusting those weights, a tiny amount at a time, until the guesses get good.

The process is a loop with four steps.

![The training loop: forward pass, loss, backpropagation, update weights, then repeat](how-neural-networks-learned-to-change-the-world/04-the-training-loop.png "The training loop · four repeating steps")

First comes the forward pass. An example, say a photo of a cat, flows through the network and produces a guess. Second, a loss function scores how wrong that guess was.

Third comes backpropagation, the clever part. Using the chain rule from calculus, the network works backwards from the error and calculates how much each weight contributed to it. It is a precise game of blame.

Finally, every weight is nudged slightly in the direction that would have reduced the error. Then the loop runs again on the next batch of examples, millions or billions of times. Backpropagation was popularised by David Rumelhart, Geoffrey Hinton and Ronald Williams in a 1986 *Nature* paper, and it still trains almost every network today.

Language models use the same loop with a different kind of label. Text is split into tokens, and each token is mapped to a list of numbers called an embedding. The model is trained on raw text by predicting the next token: the next token in the text is the answer. That self-supervised objective turns books and web pages into training examples without hand-labelling. After pretraining, instruction tuning trains the model on demonstrations of following instructions. Reinforcement learning from human feedback then adjusts the weights using a learned preference reward ([Ouyang et al., 2022](https://arxiv.org/abs/2203.02155)). The model still generates one token at a time, but its training objective is no longer just next-token prediction.

### Walking down a foggy mountain

The nudging step is called gradient descent. Picture yourself on a mountainside in thick fog, trying to reach the valley floor. You cannot see the bottom, but you can feel which way the ground slopes, so you take a step downhill, feel again, and repeat.

![A curve of loss against weight value with arrows stepping downhill along the curve toward the lowest point](how-neural-networks-learned-to-change-the-world/05-gradient-descent.png "Gradient descent · each step follows the downhill slope")

The mountain is the network’s error, and the valley floor is the set of weights that makes the fewest mistakes. The learning rate scales each step: the step is roughly the learning rate multiplied by the slope, so it shrinks as the slope flattens. Too large and you overshoot the valley; too small and training takes forever.

### Learning, not memorising

There is a trap. A network can ace its training examples by memorising them, then fail on anything new, like a student who memorises past exam answers. This is called overfitting.

To catch it, engineers hold back test data the network never sees during training. Tricks such as dropout, which randomly switches off neurons during training, push the network towards general patterns rather than rote recall.

### Why it suddenly worked in 2012

Most of these ideas are decades old. What was missing was data and computing power. In 2012, a network called AlexNet brought both together. It trained on ImageNet’s 1.2 million labelled photos using two gaming graphics cards for five to six days.

Its winning entry in that year’s ImageNet contest, an ensemble of seven networks, had a top-5 error rate of 15.3%. That means the right label was missing from its five best guesses for 15.3% of photos. The runner-up managed 26.2% ([Dive into Deep Learning](https://d2l.ai/chapter_convolutional-modern/alexnet.html)). The gap was so large that the field changed direction almost overnight. Graphics chips built for video games turned out to be ideal for the enormous number of multiplications neural networks need.

## The main designs

Not every network is wired the same way. Over the decades, researchers found that certain layouts suit certain kinds of data. Two matter most for understanding modern AI.

### Networks that see

Convolutional neural networks (CNNs) are built for images. Instead of connecting every pixel to every neuron, they slide small filters across the picture, looking for the same pattern everywhere. Yann LeCun used them from the late 1980s to read handwritten digits on bank cheques.

![Stages of a vision network: pixels, then edges, then shapes, then parts, then a prediction of cat](how-neural-networks-learned-to-change-the-world/06-how-a-vision-network-builds-a-picture.png "How a vision network builds up a picture · four stages")

Early layers react to edges and blobs of colour. Middle layers combine those into curves and textures. Deeper layers respond to parts such as eyes and ears, and the final layers name the whole object.

Nobody programs these stages: they emerge from training. When researchers looked inside AlexNet, its first-layer filters had turned themselves into edge and colour detectors.

### Networks that pay attention

In 2017, a team of Google researchers published a paper with a cheeky title: [“Attention Is All You Need”](https://arxiv.org/abs/1706.03762). It introduced the transformer, the design behind ChatGPT, Gemini and Claude.

The key idea is self-attention. When the network processes a word, it compares that word with other words in the passage and decides which ones matter most for understanding it. In an encoder such as BERT, every word can look both backwards and forwards. In the decoder-only transformers behind ChatGPT, Gemini and Claude, causal masking blocks future words. At each position, the model can attend only to itself and earlier tokens.

![Bidirectional self-attention over the words The, cat, sat, because, it, was, tired, with lines from it to every word; the line to cat is thickest](how-neural-networks-learned-to-change-the-world/07-self-attention.png "Bidirectional self-attention · one word weighing every other word; decoder-only models mask future words")

On its own, “it” is ambiguous. Attention lets the network link it strongly to “cat”, much as you tune in to your own name across a noisy room. Because attention for every position can be computed in parallel across a sequence, transformers train efficiently on graphics chips. That is what made today’s giant language models possible.

### The rest of the family

| Design | Good at | Example |
| --- | --- | --- |
| Convolutional network (CNN) | Images, video, medical scans | Face unlock, AlexNet |
| Recurrent network (RNN, LSTM) | Sequences such as speech | Pre-2017 machine translation |
| Transformer | Language, code, images, proteins | ChatGPT, Gemini, Claude |
| Diffusion model | Generating images, video and weather | Image generators, GenCast |
| Graph neural network | Connected data such as molecules | GraphCast weather model |
| Mixture-of-experts | Huge models at lower running cost | DeepSeek-V3 |

## Eighty years of hype, winters and comebacks

The story of neural networks is a cycle of big promises, cold winters and unexpected comebacks.

![Timeline of ten selected milestones from 1943 to 2026: McCulloch and Pitts, the perceptron, the Perceptrons critique, backpropagation, AlexNet, AlphaGo, the transformer, ChatGPT, two Nobel Prizes, and reasoning models and agents; the chart marks the 1969 setback only, while the second AI winter is discussed in the text](how-neural-networks-learned-to-change-the-world/08-ten-milestones-1943-to-2026.png "Ten selected milestones, 1943 to 2026 · the 1969 setback is shown; the 1990s winter is in the text")

It began in 1943, when Warren McCulloch and Walter Pitts described the neuron as a simple logic switch. Rosenblatt’s perceptron followed in 1958, along with that famously over-the-top newspaper story.

In 1969, Marvin Minsky and Seymour Papert published [*Perceptrons*](https://mitpress.mit.edu/9780262630221/perceptrons/). It showed that single-layer networks could not solve even simple problems, such as telling whether exactly one of two inputs is switched on. The book is often credited with cooling funding and interest for more than a decade. Historians debate how much it, rather than wider funding cuts, brought on the first “AI winter”.

The comeback began with backpropagation in 1986, which made networks with hidden layers trainable. LeCun’s cheque-reading networks proved they could do real work. But by the 1990s other methods were winning again, and a second winter set in. Hinton and a small group kept working through it.

Then came AlexNet in 2012, and the dam broke. In 2016, DeepMind’s [AlphaGo](https://deepmind.google/research/alphago/) beat Go champion Lee Sedol 4–1 in Seoul, in a match watched, according to DeepMind, by over 200 million people. Its 37th move in game two, a placement professionals would never have chosen, stunned commentators.

The transformer arrived in 2017. ChatGPT launched in November 2022, reaching a million users in five days and about 100 million monthly users within two months. In 2024 came the two Nobel Prizes. In July 2025, systems from Google DeepMind and OpenAI each reached gold-medal level at the International Mathematical Olympiad, though only DeepMind’s result was officially graded.

## Neural networks in an ordinary day

You have probably used several neural networks today without noticing any of them.

![Six everyday uses of neural networks: morning weather forecast, commute driverless taxi, work chatbots and coding, phone face unlock and photos, evening recommendations, clinic reading scans](how-neural-networks-learned-to-change-the-world/09-a-day-with-neural-networks.png "A day with neural networks · six everyday uses")

**The forecast.** GenCast, a Google DeepMind model, can produce each of its 15-day forecasts in about eight minutes on a single chip. It runs the 50 or more forecasts in an ensemble side by side. In results published in *Nature* in December 2024, it beat Europe’s leading physics-based ensemble forecast on 97.2% of 1,320 targets. The European Centre for Medium-Range Weather Forecasts now runs its own AI model, which uses about 1,000 times less energy per forecast.

**The commute.** [Waymo’s driverless taxis](https://waymo.com/blog/2026/12/2026-year-in-review/) gave about 925,000 paid rides a week by December 2026, and the company [passed 20 million lifetime rides](https://waymo.com/blog/2026/02/waymo-raises-usd16-billion-investment-round) in December 2025. It is not all smooth: in November 2026, Waymo paused driverless freeway rides after [California regulators intervened](https://apnews.com/article/waymo-driverless-vehicle-california-freeway-ban-37bcd5371a4699a1850b7666b271946b) following a series of incidents.

**The working day.** ChatGPT had [1.2 billion weekly users by September 2026](https://www.theverge.com/ai-artificial-intelligence/1002265/chatgpt-now-has-1-2-billion-weekly-users-openai-says). [More than 80% of US high school and college students](https://hai.stanford.edu/ai-index/2026-ai-index-report) use AI for schoolwork. Coding assistants improved just as fast. On SWE-bench Verified, a benchmark of real GitHub issues, top models went from solving about 60% of tasks to nearly all of them in a single year ([Stanford AI Index 2026](https://hai.stanford.edu/ai-index/2026-ai-index-report)). OpenAI [stopped reporting it in February 2026](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/), saying the benchmark was increasingly contaminated and many of its tests rejected correct fixes.

**The phone.** Face unlock, photo search, voice assistants and instant translation all run on neural networks. Google switched its translator to a neural network in 2016.

**The evening.** Netflix, YouTube, Spotify and TikTok use neural networks to decide what you see next. It may be the most economically important use of all, and the least visible.

**The clinic.** By June 2026, the US Food and Drug Administration had listed 1,614 AI-enabled medical devices, about three-quarters of them in radiology ([Sequenex analysis](https://sequenex.com/fda-ai-medical-device-authorizations-analysis/)). It authorised 335 in 2025 alone, against six in 2015, though authorisation is not proof of patient benefit.

Businesses are following, if unevenly. [McKinsey’s 2026 survey](https://www.mckinsey.com/our-insights/the-state-of-ai) found nearly nine in ten respondents say their organisation uses AI in at least one business function. 44% now scale it across the enterprise, up from 38% a year earlier, but still a minority.

## A new microscope for science

The most striking results may be in science, where neural networks are now cracking problems that resisted researchers for decades. When the 2024 physics prize was announced, Ellen Moons, chair of the Nobel Committee for Physics, described the breadth. Physicists now use neural networks “in a vast range of areas, such as developing new materials with specific properties” ([Nobel Prize](https://www.nobelprize.org/prizes/physics/2024/press-release/)).

Proteins are the molecular machines of life, and their function depends on the 3D shape they fold into. Working out a single shape by experiment could take years. By the 2020s, scientists had determined about 200,000 structures this way.

AlphaFold2 changed that. Google DeepMind’s network has predicted more than 200 million protein structures. More than three million researchers in over 190 countries have used it ([Google DeepMind, 2025](https://deepmind.google/blog/alphafold-five-years-of-impact/)). Biologist Andrei Lupas said it gave his team their structure “in half an hour, after we had spent a decade trying everything” ([*Nature*, 2020](https://www.nature.com/articles/d41586-020-03348-4)). AlphaFold 3, released in 2024, goes further, modelling how proteins bind to DNA, RNA and drug-like molecules.

Weather is another example. Traditional forecasts run physics equations on supercomputers. Neural networks such as GraphCast and GenCast learn the patterns from decades of past weather instead. They now match or beat the physics models on most measures. In 2025, Google’s WeatherNext model predicted five days ahead that Hurricane Melissa would hit Jamaica at Category 5 strength. Its confidence was about 80%, according to [Google DeepMind](https://deepmind.google/blog/how-weathernext-helped-the-national-hurricane-center-better-predict-hurricane-melissas-historic-landfall-in-jamaica/). The US National Hurricane Center used its guidance.

Even mathematics, long seen as a human stronghold, is moving. In 2025, AI systems working in plain language reached gold-medal level at the International Mathematical Olympiad. They solved problems in the same four-and-a-half-hour sessions as the teenage contestants.

## Strange and surprising

For all their power, neural networks behave in ways that still surprise the people who build them.

### The panda that became a gibbon

In 2014, researchers [took a photo of a panda](https://arxiv.org/abs/1412.6572) that a top image network labelled correctly with 57.7% confidence. They added a pattern of noise too faint for any human to see. The network then called it a gibbon, with 99.3% confidence. These “adversarial examples” show that networks do not see the way we do.

### Gold in maths, stumped by a clock

The same generation of AI that won Olympiad gold reads an analogue clock correctly only about half the time. Humans manage 90.1%, according to the [Stanford AI Index 2026](https://hai.stanford.edu/ai-index/2026-ai-index-report). Researchers call this the “jagged frontier”. Brilliance in one task says little about competence in the next.

### It plans its rhymes

Neural networks are often called black boxes, because they are trained rather than programmed and nobody wrote down how they work. In 2025, Anthropic built a kind of microscope to trace the internal steps of its Claude 3.5 Haiku model ([Anthropic](https://www.anthropic.com/research/tracing-thoughts-language-model); [MIT Technology Review](https://www.technologyreview.com/2025/03/27/1113916/anthropic-can-now-track-the-bizarre-inner-workings-of-a-large-language-model)).

When writing a rhyming couplet, the model chose the rhyme word, “rabbit”, before writing the line that led to it. It used the same internal concepts across English, French and Chinese. And when asked how it added two numbers, it described the schoolbook method, while inside it was doing something quite different.

### Confident and wrong

Language models sometimes state falsehoods fluently and confidently, which is called hallucination. They are trained to produce plausible text, not verified truth. The interpretability work above suggests one cause: an internal “I know this” signal that sometimes fires when it should not.

### Do they understand?

This is the deepest disagreement in the field. Geoffrey Hinton argues large models genuinely understand in a meaningful sense. Yann LeCun, another pioneer, calls them a dead end for human-level intelligence because they lack a model of the physical world. Critics who coined the phrase “stochastic parrots” argue they only remix statistical patterns in text. The evidence so far complicates each view without settling any of them.

## The costs

The same features that make neural networks powerful also create real problems, and some of them are growing.

**Energy.** The human brain runs on about 20 watts; AI runs on data centres. The [International Energy Agency](https://www.iea.org/reports/key-questions-on-energy-and-ai/executive-summary) estimates data centres used about 485 terawatt-hours of electricity in 2025, up 17% in a year. It projects roughly 950 terawatt-hours by 2030, about 3% of the world’s total. Efficiency is improving fast, though, and some AI models, such as weather forecasters, use far less energy than the systems they replace.

**Bias.** A network learns whatever patterns are in its data, including unfair ones. That matters when AI helps decide who gets a job interview, a loan or a correct face match.

**Opacity.** Because networks are trained rather than programmed, it is hard to explain any single decision. Companies are also sharing less: the average score on the [Foundation Model Transparency Index](https://crfm.stanford.edu/fmti/December-2025/index.html) fell from 58 in 2024 to 40 in 2025, out of 100.

**Deepfakes.** The models that generate images, voices and video can also produce convincing fakes of real people.

**Jobs.** The [Stanford AI Index 2026](https://hai.stanford.edu/ai-index/2026-ai-index-report) reports employment falling first for young, entry-level workers in AI-exposed roles such as software development and customer service. Jobs for US software developers aged 22 to 25 are down close to 20% from their 2022 peak. The pattern fits AI displacement, but researchers caution that it does not prove AI is the cause.

**Incidents.** [Documented AI incidents](https://hai.stanford.edu/ai-index/2026-ai-index-report) rose from 233 in 2024 to 362 in 2025. Because the count tracks reported incidents, part of the rise may reflect better reporting. Hinton has estimated a [10 to 20% chance](https://www.theguardian.com/technology/2024/dec/27/godfather-of-ai-raises-odds-of-the-technology-wiping-out-humanity-over-next-30-years) that AI causes human extinction within 30 years, an estimate other experts dispute.

Regulators are responding, slowly. The EU’s AI Act bans some uses outright and sets rules for general-purpose models, with extra duties for the most powerful. In 2026, though, the EU delayed its rules for high-risk uses such as hiring and credit scoring until December 2027 ([Regulation (EU) 2026/1744](https://eur-lex.europa.eu/eli/reg/2026/1744/oj)). The UK relies on existing regulators plus its AI Security Institute, which tests frontier models.

## What comes next

The experts agree that neural networks are still improving fast. They disagree sharply about where that leads.

The big AI labs are betting on more of the same, done smarter. “Reasoning” models now think step by step before answering, the approach behind the 2025 Olympiad gold. AI agents go further, planning and carrying out multi-step tasks across software. Both are still early: in [McKinsey’s 2026 survey](https://www.mckinsey.com/our-insights/the-state-of-ai), about two in ten organisations were scaling AI agents across the business. Among large companies, 40% were scaling them in at least one function, up from 27% a year earlier.

Efficiency is the other race. Mixture-of-experts designs switch on only part of a model for each word: DeepSeek-V3 has 671 billion parameters but uses just 37 billion at a time. Meanwhile, the cost of running a model as capable as the original ChatGPT fell more than 280-fold. That drop ran from November 2022 to October 2024 (Stanford AI Index 2025).

The sceptics’ camp is led by Yann LeCun, who left Meta to co-found AMI Labs, which raised $1.03 billion in March 2026 ([TechCrunch](https://techcrunch.com/2026/03/09/yann-lecuns-ami-labs-raises-1-03-billion-to-build-world-models/)). He argues that language models will never reach human-level intelligence because they learn from text rather than from the physical world. He is betting on “world models” instead. Early results, such as the LeWorldModel research he co-authored, are promising but limited to small simulated tasks, so it remains an unproven research bet.

A third group, including Hinton, worries less about which approach wins and more about whether we can stay in control of whichever does. With incidents rising and transparency falling, that question may matter most of all.

## Simple maths, enormous scale

Strip away the hype and a neural network is something you could explain on a napkin. Multiply, add, squash, compare with the right answer, nudge the numbers, repeat. Rosenblatt would have recognised almost all of it in 1958.

What changed was scale: more data, faster chips and better designs, stacked over eighty years of stubborn research. That simple loop, run billions of times, now folds proteins, forecasts storms, drives cars and holds conversations.

It also hallucinates, absorbs our biases, eats electricity and still cannot reliably read a clock. Understanding how it works is the best way to judge both the promise and the limits, and to ask better questions about where it goes next.

## Frequently asked questions

### What is a token?

Large language models do not read whole words. Text is split into tokens, which may be whole words, parts of words or punctuation, and each token is converted into a number. Models then work on those tokens.

### What is an embedding?

An embedding is a list of numbers representing a token, word or image. Training arranges similar meanings near each other in that high-dimensional space, so the vector for “cat” ends up closer to “kitten” than to “bicycle”.

### How does next-token prediction become an assistant?

A language model is pretrained by predicting the next token in raw text. Instruction tuning then trains it on demonstrations of following requests, and reinforcement learning from human feedback adjusts the weights using a learned preference reward. The model still generates one token at a time, but its training objective is no longer just next-token prediction.

### What is a parameter?

Parameters are the weights and biases inside the network. A larger model has more of them: GPT-3 had 175 billion. Training adjusts those parameters; inference uses them without changing them.

### What is the difference between training and inference?

Training runs the learning loop, comparing predictions with targets and updating weights. Inference uses the finished weights to answer a prompt without further learning. ChatGPT answering a question is inference, even though the surrounding system is constantly being updated.

### Why do graphics chips matter?

A neural network’s core operation is multiplying matrices of numbers. Graphics chips are built to perform many of those multiplications in parallel, which made it practical to train much larger networks in 2012 and after.

## Further reading

1. [Nobel Prize in Physics 2024, press release](https://www.nobelprize.org/prizes/physics/2024/press-release/)
1. [Nobel Prize in Chemistry 2024, press release](https://www.nobelprize.org/prizes/chemistry/2024/press-release/)
1. [Stanford HAI, The 2026 AI Index Report](https://hai.stanford.edu/ai-index/2026-ai-index-report)
1. [McKinsey, The state of AI in 2026](https://www.mckinsey.com/our-insights/the-state-of-ai)
1. [International Energy Agency, Key Questions on Energy and AI (2026)](https://www.iea.org/reports/key-questions-on-energy-and-ai/executive-summary)
1. [Google DeepMind, GenCast predicts weather with state-of-the-art accuracy](https://deepmind.google/blog/gencast-predicts-weather-and-the-risks-of-extreme-conditions-with-sota-accuracy/)
1. [Google DeepMind, AlphaFold: five years of impact](https://deepmind.google/blog/alphafold-five-years-of-impact/)
1. [Anthropic, Tracing the thoughts of a large language model](https://www.anthropic.com/research/tracing-thoughts-language-model)
1. [Vaswani et al., Attention Is All You Need (2017)](https://arxiv.org/abs/1706.03762)
1. [Goodfellow, Shlens and Szegedy, Explaining and Harnessing Adversarial Examples](https://arxiv.org/abs/1412.6572)
1. [Dive into Deep Learning, the AlexNet chapter](https://d2l.ai/chapter_convolutional-modern/alexnet.html)
1. [Stanford CS231n, an introduction to neural networks](https://cs231n.github.io/neural-networks-1/)
1. [Sequenex, analysis of FDA AI device authorisations](https://sequenex.com/fda-ai-medical-device-authorizations-analysis/)
1. [Google DeepMind, AlphaGo](https://deepmind.google/research/alphago/)
