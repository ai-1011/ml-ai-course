/* ============================================================
   Seventy Years of AI — Infinite-Canvas Timeline
   Interaction: drag to pan · scroll to zoom (centered on cursor) · click a node for details
        legend toggles swimlanes · quick jump between eras · touch one-finger drag / two-finger pinch
   ============================================================ */

const TL_CATEGORIES = [
  { key: 'Symbolic AI & Early AI', color: '#9aa3b5' },
  { key: 'Classical Machine Learning',     color: '#f0b94d' },
  { key: 'Neural Networks & Deep Learning', color: '#b8f04d' },
  { key: 'NLP & Large Language Models',  color: '#c792ea' },
  { key: 'Reinforcement Learning',         color: '#ef7b6d' },
  { key: 'Generative Models',         color: '#64b5f6' },
  { key: 'Agents', color: '#6fd7c8' },
];

/* y: year (decimals allowed to nudge horizontal position), c: swimlane, i: importance 1-3, t: title, d: detail */
const TL_EVENTS = [
  // —— Symbolic AI & Early AI ——
  { y: 1943, c: 0, i: 3, t: 'McCulloch-Pitts Neuron', d: 'Neurophysiologist McCulloch and logician Pitts proposed the first mathematical model of a neuron: a weighted sum of inputs passed through a threshold to output 0/1. They proved that a network of such units can compute any logical function — the idea of "neuron = computational unit" began here, and the neurons in every deep network today are still its direct descendants (only with the threshold replaced by a differentiable activation function).' },
  { y: 1948, c: 0, i: 2, t: 'Shannon\'s Information Theory', d: 'Shannon\'s "A Mathematical Theory of Communication" founded information theory: measuring information in bits and uncertainty in entropy. Less well known is that, within the paper, Shannon himself constructed n-gram models that generate text letter by letter / word by word according to conditional probabilities — the first language model in history. The equivalence between "predicting the next symbol" and "compression" (the origin of the LLM-as-compression perspective in Chapter 7) was already spelled out in this paper, 70 years before GPT.' },
  { y: 1950, c: 0, i: 3, t: 'The Turing Test', d: 'In his paper "Computing Machinery and Intelligence," Turing sidestepped the philosophical quagmire of "can machines think" and proposed an operational criterion: if a human interrogator cannot tell machine from human through conversation, the machine passes the test. After 2024, frontier LLMs have been able to reliably fool most human judges in time-limited Turing tests.' },
  { y: 1956, c: 0, i: 3, t: 'The Dartmouth Conference', d: 'McCarthy, Minsky, Shannon, and others organized a summer workshop at Dartmouth College, where the term "Artificial Intelligence" was officially born. The proposal optimistically declared: "Every aspect of learning … can in principle be so precisely described that a machine can be made to simulate it." This conference marked the founding of AI as an independent discipline.' },
  { y: 1966, c: 0, i: 2, t: 'The ELIZA Chatbot', d: 'MIT\'s Weizenbaum wrote the first chatbot using pattern matching plus template substitution, playing the role of a psychotherapist. It had no understanding whatsoever, yet many users formed emotional attachments to it — the "ELIZA effect" (the human tendency to overestimate the intelligence of conversational systems) remains an important concept when discussing LLMs today.' },
  { y: 1972, c: 0, i: 1, t: 'The Prolog Language', d: 'A programming language based on first-order logic, the flagship tool of symbolic AI: knowledge is represented as facts and rules, and inference is handed off to a unified resolution engine. It represents the route exactly opposite to "learning from data": intelligence = logical reasoning.' },
  { y: 1980, c: 0, i: 2, t: 'Commercialization of Expert Systems', d: 'DEC deployed the expert system XCON to configure computer orders, saving tens of millions of dollars a year and igniting the expert-systems industry of the 1980s. In essence it was an "if-then rule base + inference engine." But the rules were hand-written by human experts, so maintenance costs exploded and the system could not handle situations outside the rules — this fundamental flaw directly caused the second AI winter, and conversely demonstrated the necessity of "automatically learning from data."' },
  { y: 1997.0, c: 0, i: 2, t: 'Deep Blue Defeats Kasparov', d: 'IBM\'s Deep Blue beat the world chess champion 3.5:2.5. Note: Deep Blue relied on the symbolic route of brute-force search (200 million positions per second) plus a hand-crafted evaluation function, with no learning at all. Contrasted with AlphaGo 19 years later, which learned through self-play, the divergence between the two routes is plain to see.' },

  // —— Classical Machine Learning ——
  { y: 1959, c: 1, i: 2, t: 'Samuel\'s Checkers & the Term "Machine Learning"', d: 'IBM\'s Arthur Samuel wrote a checkers program that kept getting stronger through self-play, and coined the term "Machine Learning," defining it as "the field of study that gives computers the ability to learn without being explicitly programmed." It was also the earliest prototype of reinforcement-learning ideas.' },
  { y: 1984, c: 1, i: 1, t: 'CART Decision Trees', d: 'Breiman et al.\'s "Classification and Regression Trees" systematized the decision-tree method: recursively selecting the optimal split using Gini impurity / squared error. Extremely interpretable, it became the cornerstone of later random forests and gradient boosting (covered in detail in Chapter 2).' },
  { y: 1995, c: 1, i: 3, t: 'Support Vector Machines (SVM)', d: 'Cortes and Vapnik proposed the soft-margin SVM: maximizing the classification margin is equivalent to a convex quadratic program, and with the kernel trick it can operate in an infinite-dimensional feature space without explicitly computing coordinates. Theoretically elegant (statistical learning theory / VC dimension) and powerful on small data, it dominated machine learning from 1995 to 2012.' },
  { y: 1997.6, c: 1, i: 1, t: 'AdaBoost', d: 'Freund & Schapire proved that combining a bunch of "weak learners" — each only slightly better than random guessing — weighted by their error rates can boost them into an arbitrarily strong learner. The boosting idea later evolved into gradient boosting (GBDT/XGBoost) and remains the king of tabular data to this day.' },
  { y: 2001, c: 1, i: 2, t: 'Random Forests', d: 'Breiman proposed random forests: Bagging (bootstrap sampling) plus considering only a random subset of features at each split, letting hundreds of mutually decorrelated decision trees vote. Requiring almost no tuning and resistant to overfitting, it is the classic baseline you "run first when you get the data."' },
  { y: 2014.0, c: 1, i: 2, t: 'XGBoost', d: 'Tianqi Chen\'s gradient-boosting implementation: a second-order Taylor-expansion optimization objective, regularized leaf weights, histogram acceleration, and sparsity awareness. It swept Kaggle competitions for years, proving that on small-to-medium tabular data tree models still trounce neural networks — a conclusion that largely still holds in 2026.' },

  // —— Neural Networks & Deep Learning ——
  { y: 1957, c: 2, i: 3, t: 'The Perceptron', d: 'Rosenblatt proposed the perceptron: the first neuron model that could "learn" its weights from data, with the update rule w ← w + η(y-ŷ)x being exactly the prototype of the gradient updates you learn in Chapter 1. The media breathlessly reported on an "electronic brain that could walk, talk, and be conscious" — AI\'s first over-promise.' },
  { y: 1969, c: 2, i: 2, t: 'The Book "Perceptrons"', d: 'Minsky and Papert rigorously proved that a single-layer perceptron cannot even learn XOR (linearly inseparable), and pessimistically assessed the prospects of training multi-layer networks. The book drained the funding for neural-network research, and connectionism entered an ice age of more than a decade — even though the cure (multiple layers + backpropagation) was later shown to have been there all along.' },
  { y: 1982, c: 2, i: 2, t: 'Hopfield Networks', d: 'Physicist Hopfield analyzed recurrent neural networks through the lens of an energy function, proving they converge to energy minima and can serve as associative memory. He brought the tools of statistical physics into neural-network research, drawing a large cohort of physicists into the field. Hopfield consequently shared the 2024 Nobel Prize in Physics with Hinton.' },
  { y: 1986, c: 2, i: 3, t: 'Backpropagation', d: 'Rumelhart, Hinton, and Williams published in Nature, popularizing backpropagation (an efficient implementation of the chain rule over layered networks, fully derived in Chapter 3). Multi-layer networks became trainable from then on, directly answering the 1969 XOR critique. The autograd in every deep-learning framework today is still this same algorithm.' },
  { y: 1989, c: 2, i: 3, t: 'Convolutional Neural Networks (CNN)', d: 'LeCun used backpropagation at Bell Labs to train a convolutional network to recognize handwritten ZIP codes. The convolutional layer encodes "translation invariance" directly into the architecture (an inductive bias), using orders of magnitude fewer parameters than a fully connected layer. Its successor LeNet-5 was used by U.S. banks for check recognition — deep learning\'s earliest large-scale commercial deployment.' },
  { y: 1997.3, c: 2, i: 3, t: 'LSTM', d: 'Hochreiter and Schmidhuber proposed Long Short-Term Memory: a "cell state" controlled by input/forget/output gates that lets gradients flow across hundreds of time steps, mitigating the vanishing gradients of RNNs (derived in Chapter 5). Before the Transformer appeared, it dominated speech recognition and machine translation for twenty years.' },
  { y: 2006, c: 2, i: 2, t: 'The Deep Learning Revival', d: 'Hinton proposed using restricted Boltzmann machines for layer-by-layer unsupervised pre-training to initialize deep networks, and rebranded the craft as "Deep Learning." Although layer-wise pre-training itself was soon superseded (ReLU + better initialization sufficed), it reignited the community\'s confidence in deep networks.' },
  { y: 2007, c: 2, i: 1, t: 'CUDA Released', d: 'NVIDIA opened up gaming graphics cards as general-purpose parallel computing devices. The core operation of neural networks (matrix multiplication) happens to be exactly the shape GPUs excel at — this release, seemingly unrelated to AI, supplied the last of the three ingredients of "algorithms × data × compute." After AlexNet won in 2012 trained on two gaming cards, NVIDIA\'s fate was rewritten from a gaming company to an AI compute company.' },
  { y: 2009, c: 2, i: 3, t: 'The ImageNet Dataset', d: 'Fei-Fei Li\'s team released a dataset of 14 million labeled images across 22,000 categories, and from 2010 on held the ILSVRC competition. It vindicated a counter-consensus judgment: what constrains AI is not algorithms but the scale of data. Without ImageNet there would have been no ignition point in 2012.' },
  { y: 2012, c: 2, i: 3, t: 'The AlexNet Moment', d: 'Hinton\'s student Krizhevsky, using an 8-layer CNN trained on two GTX 580s, cut the ImageNet error rate from 26% to 15.3%, leading the runner-up by a landslide. The singularity of the deep-learning revolution: the three ingredients of algorithms (ReLU, Dropout) × data (ImageNet) × compute (GPU/CUDA) came together for the first time.' },
  { y: 2014.8, c: 2, i: 2, t: 'The Adam Optimizer', d: 'Kingma & Ba combined momentum (first moment) with an adaptive learning rate (second moment) plus bias correction. Insensitive to hyperparameters and ready out of the box, it (along with its improved version AdamW) remains the default optimizer for training LLMs to this day. Derived term by term in Chapter 3.' },
  { y: 2015.2, c: 2, i: 2, t: 'Batch Normalization', d: 'Standardize, then rescale and shift, the activations of each mini-batch. It smooths the loss surface, allows large learning rates, and brings a built-in regularization effect, making it routine to train networks of 50+ layers. Later variants LayerNorm/RMSNorm are standard components of the Transformer.' },
  { y: 2015.9, c: 2, i: 3, t: 'ResNet (Residual Networks)', d: 'Kaiming He et al. proposed residual connections: letting each layer learn a "correction" F(x) rather than the full mapping, with the identity shortcut opening a highway for gradients, a 152-layer network won ImageNet in one stroke. Residual connections have since become an essential structure in almost every deep architecture (including the Transformer).' },
  { y: 2016.7, c: 2, i: 2, t: 'PyTorch Released', d: 'Facebook open-sourced the dynamic-graph framework PyTorch: define-by-run, with a native Python debugging experience, and quickly won over the research community (writing static graphs in the earlier TensorFlow 1.x felt like torture). The outcome of the framework wars deeply shaped the pace of research iteration over the following decade.' },
  { y: 2020.9, c: 2, i: 3, t: 'AlphaFold 2', d: 'DeepMind used an attention architecture to predict protein structures to near-experimental accuracy, ending a 50-year open problem in biology. For the first time, deep learning proved its worth by "solving a major scientific problem," and Hassabis and Jumper received the 2024 Nobel Prize in Chemistry.' },
  { y: 2024.8, c: 2, i: 2, t: 'The Year of the Nobel Prizes', d: 'The Physics prize went to Hopfield and Hinton (founders of neural networks), and the Chemistry prize to the AlphaFold team. The academic establishment, at the highest level, acknowledged that deep learning is now part of fundamental science. Yet the theme of Hinton\'s acceptance speech was AI risk — an intriguing footnote.' },

  // —— NLP & Large Language Models ——
  { y: 2013.0, c: 3, i: 2, t: 'word2vec', d: 'Mikolov used a shallow "predict the context" network to map words to dense vectors, and the famous king − man + woman ≈ queen showed that semantic relationships are encoded as vector arithmetic. "Distributed representations" became the lingua franca of NLP from then on, and are also the origin of embedding-based retrieval in Chapter 10.' },
  { y: 2014.6, c: 3, i: 2, t: 'Seq2Seq', d: 'Sutskever et al. did machine translation with "an encoder LSTM compresses the input sequence → a decoder LSTM generates the output sequence." The bottleneck was obvious: the entire sentence was squeezed into a single fixed-length vector. This bottleneck directly gave rise to the attention mechanism.' },
  { y: 2015.5, c: 3, i: 2, t: 'The Attention Mechanism', d: 'Bahdanau et al. let the decoder "look back" at all positions of the input sequence and draw on them with weights when generating each word — the fixed-vector bottleneck was broken. This was the spark of the Transformer idea: since attention is so useful, could we use attention alone? (Derived in Chapter 5.)' },
  { y: 2017.5, c: 3, i: 3, t: 'Transformer', d: 'Google\'s eight-author "Attention Is All You Need" threw out all recurrence and convolution, using only self-attention + feed-forward layers. Training is fully parallelizable, long-range dependencies are reached in a single step, and its scaling properties are excellent. Looking back from 2026: GPT, Claude, Gemini, diffusion-model backbones, AlphaFold … are all its descendants. This course derives it line by line and implements it from scratch in Chapter 6.' },
  { y: 2018.4, c: 3, i: 2, t: 'GPT-1: Generative Pre-Training', d: 'OpenAI proposed "first pre-train on massive unlabeled text with next-word prediction, then fine-tune on downstream tasks." Its 117 million parameters were not large, but the route was hugely significant: supervised data was no longer the bottleneck — the internet itself is the training set.' },
  { y: 2018.8, c: 3, i: 3, t: 'BERT', d: 'Google pre-trained a bidirectional Transformer with a fill-in-the-blank objective (MLM), topping the leaderboards on 11 NLP tasks. For the next three years "BERT + fine-tuning" was the standard paradigm of NLP in industry, until it was replaced by the GPT paradigm of "one large model + prompts."' },
  { y: 2020.3, c: 3, i: 3, t: 'GPT-3 & In-Context Learning', d: '175 billion parameters (100× larger than GPT-2) brought a qualitative leap: without updating any weights, it could perform new tasks just from a few examples given in the prompt (in-context learning). "Scale itself gives rise to emergent abilities" went from conjecture to observed fact, and the global arms race began here.' },
  { y: 2020.0, c: 3, i: 2, t: 'Scaling Laws', d: 'Kaplan et al. found that loss decreases smoothly as a power law in the number of parameters, the amount of data, and compute, holding across seven orders of magnitude. For the first time AI had an extrapolatable "law of engineering" — how much intelligence a given amount of compute could buy became predictable, directly changing the logic of investment. Chapter 7 includes the full derivation with the Chinchilla correction.' },
  { y: 2022.2, c: 3, i: 3, t: 'InstructGPT / RLHF', d: 'OpenAI used three steps — "SFT → train a reward model → PPO reinforcement learning" — to tune GPT-3 from a "text-completion machine" into an "instruction-following assistant." It was the key step that turned alignment from a paper into a product, and Chapter 8 derives the entire pipeline step by step.' },
  { y: 2022.9, c: 3, i: 3, t: 'ChatGPT', d: 'Launched on November 30, 2022, reaching 1 million users in 5 days and 100 million monthly actives in 2 months — the fastest-growing consumer product in history. Technically it was just GPT-3.5 + RLHF + a chat interface, but it let all of humanity touch a large model with their own hands for the first time, turning AI from a research topic into a societal one.' },
  { y: 2023.2, c: 3, i: 3, t: 'GPT-4 & LLaMA', d: 'GPT-4 was released in March: multimodal, scoring in the top 10% of humans on professional exams, yet its technical report no longer disclosed architectural details — frontier research entered the closed-source era. Around the same time, Meta open-sourced the LLaMA weights, spawning a vast open-source ecosystem (Alpaca, Vicuna, Mistral …), establishing the dual-track open/closed-source landscape.' },
  { y: 2024.7, c: 3, i: 3, t: 'o1: Reasoning Models', d: 'OpenAI o1 used reinforcement learning to train a long chain-of-thought that "thinks first, then answers," lifting its math/coding ability up a notch and demonstrating a new scaling dimension: test-time compute (the longer it thinks, the more accurate it gets). The question of "what to do after pre-training scaling slows down" got its first answer.' },
  { y: 2025.1, c: 3, i: 3, t: 'DeepSeek-R1', d: 'A Chinese team reproduced and open-sourced a reasoning model at extremely low training cost, proving that pure RL (GRPO, with no process supervision) can give rise to reflection and self-correction behaviors. The week of its release it triggered a single-day 17% plunge in NVIDIA\'s stock price — a rare moment of a technical report moving macro markets. The gap between open and closed source was greatly narrowed.' },

  // —— Reinforcement Learning ——
  { y: 1992, c: 4, i: 2, t: 'TD-Gammon', d: 'IBM\'s Tesauro used temporal-difference learning + a neural network trained by self-play to build a backgammon program that reached top human level and even discovered new opening strategies unknown to humans. The recipe of "self-play + value-function approximation" shone brilliantly in AlphaGo 24 years later.' },
  { y: 2013.8, c: 4, i: 3, t: 'DQN: Deep Reinforcement Learning', d: 'DeepMind used a CNN to learn to play 49 Atari games directly from pixels, surpassing the human play-testers\' level. Two engineering tricks — experience replay and a target network — made "deep network + Q-learning" converge stably for the first time. This paper directly led to Google\'s $600 million acquisition of DeepMind.' },
  { y: 2016.2, c: 4, i: 3, t: 'AlphaGo', d: 'Beat Lee Sedol 4:1. Monte Carlo tree search + policy/value networks + self-play reinforcement learning. Move 37, the "shoulder hit," was described by professional players as "a move humans could not think of in ten thousand years" — the first time a machine showed creativity in a domain widely agreed to require intuition. Its successor AlphaZero used no human game records at all, self-teaching from scratch in 40 days to sweep Go, chess, and shogi.' },
  { y: 2017.7, c: 4, i: 2, t: 'The PPO Algorithm', d: 'OpenAI proposed Proximal Policy Optimization: using a clipped objective function to limit the size of each policy update — simple, stable, and insensitive to hyperparameters. It later became the default algorithm for RLHF — it is behind the conversational model you use every day (derived in Chapter 8, including its successor GRPO).' },

  // —— Generative Models ——
  { y: 2013.9, c: 5, i: 2, t: 'VAE (Variational Autoencoder)', d: 'Kingma proposed a generative model trained with variational inference: encode data into a probability distribution in latent space, then decode to reconstruct. The reparameterization trick makes the sampling operation backpropagatable. "Latent space" (the source of this course\'s website name) became a core term in generative modeling from then on.' },
  { y: 2014.4, c: 5, i: 3, t: 'GAN (Generative Adversarial Network)', d: 'Goodfellow proposed having a generator and a discriminator play against each other: the generator learns to forge, the discriminator learns to detect forgeries, and at the Nash equilibrium the generated distribution equals the real distribution. For the next five years it was the king of image generation (StyleGAN\'s faces were indistinguishable from real ones), until it was replaced by the more stably trained diffusion models.' },
  { y: 2020.6, c: 5, i: 3, t: 'DDPM (Diffusion Models)', d: 'Ho et al. took the diffusion process of "gradually add noise, then learn to gradually denoise" to SOTA image quality. The training objective is essentially a regression problem of predicting the noise, far more stable than GAN\'s adversarial game. Stable Diffusion, Midjourney, and Sora are all based on this framework (derived in Chapter 12).' },
  { y: 2021.0, c: 5, i: 2, t: 'CLIP', d: 'OpenAI did contrastive learning on 400 million image-text pairs, embedding images and text into the same vector space. Zero-shot image classification only requires writing the class names as sentences and comparing similarities. It is the universal glue connecting vision and language: the text encoders of text-to-image models and the visual alignment of multimodal LLMs both rely on it.' },
  { y: 2022.7, c: 5, i: 3, t: 'Stable Diffusion Open-Sourced', d: 'Doing diffusion in a compressed latent space (rather than pixel space), it runs on consumer-grade graphics cards and is fully open source. Text-to-image capability fell into everyone\'s hands for the first time, and the AIGC industry (along with copyright controversies) erupted simultaneously.' },
  { y: 2024.1, c: 5, i: 2, t: 'Sora Video Generation', d: 'OpenAI demonstrated minute-long, multi-shot, broadly physically plausible text-to-video, with an architecture of diffusion + Transformer (DiT) operating on spatiotemporal patches. The claim that "video generation models are world simulators" sparked heated debate: does generating pixels equal understanding physics?' },

  // —— Agents ——
  { y: 2021.5, c: 6, i: 2, t: 'Codex & Copilot', d: 'OpenAI continued training GPT on GitHub code to produce Codex, which Microsoft packaged as GitHub Copilot. "AI writing code" went from a joke to an everyday tool — and was also the embryo of later Agentic Coding: you have to learn to write code first before you can talk about working autonomously.' },
  { y: 2022.8, c: 6, i: 2, t: 'The ReAct Paradigm', d: '"Reasoning + Acting": have the LLM alternately output thoughts (reasoning about what to do next) and actions (calling tools, querying search engines), using the observed results to correct subsequent reasoning. This simple prompting framework is the prototype of almost every modern Agent loop (implemented in Chapter 11).' },
  { y: 2023.3, c: 6, i: 2, t: 'AutoGPT & Tool Calling', d: 'AutoGPT had GPT-4 autonomously decompose goals and execute in a loop, racking up 100,000 GitHub stars in two weeks — and although its actual success rate was pitifully low, it ignited the Agent narrative. In June of the same year, OpenAI launched native Function Calling, turning tool use from prompt-engineering black magic into a first-class API citizen.' },
  { y: 2024.83, c: 6, i: 2, t: 'Computer Use', d: 'Anthropic released the ability for Claude to directly view screenshots, move the mouse, and type on the keyboard — the Agent is no longer limited to predefined tools but treats the entire graphical interface as a universal tool. Reliability is not yet perfect, but the direction is clear: everything in the digital world is operable.' },
  { y: 2024.9, c: 6, i: 2, t: 'The MCP Protocol', d: 'Anthropic open-sourced the Model Context Protocol: a standardized interface between Agents and external tools/data sources (analogous to USB-C). Widely adopted across the industry in 2025, the tool ecosystem moved from "a private format per vendor" toward interoperability. Chapter 11 walks you through writing an MCP server.' },
  { y: 2025.5, c: 6, i: 3, t: 'The First Year of Agentic Coding', d: 'Tools like Claude Code and Cursor made "describe a task → AI autonomously edits code → runs tests → opens a PR" an everyday reality for tens of millions of developers. The reliability of long-horizon tasks (hours of autonomous work) improved dramatically, and the division of labor in software engineering was substantively rewritten — the very course you are reading was itself built iteratively by an Agent.' },
  { y: 2026.2, c: 6, i: 2, t: 'Now: Long-Horizon & Multi-Agent', d: 'Frontier focus: long-horizon Agents that can work continuously for days, multi-Agent collaborative orchestration, memory and context engineering, and reinforcement learning with verifiable rewards (RLVR). The timeline does not end here — drag right, and the blank space belongs to you, who come next.' },
];

const TL_ERAS = [
  { from: 1974, to: 1980.5, label: 'First AI Winter', color: 'rgba(100,140,220,0.07)' },
  { from: 1987, to: 1993.5, label: 'Second AI Winter', color: 'rgba(100,140,220,0.07)' },
  { from: 2012, to: 2017.4, label: 'Deep Learning Revolution', color: 'rgba(184,240,77,0.05)' },
  { from: 2017.4, to: 2022.8, label: 'The Transformer Era', color: 'rgba(199,146,234,0.05)' },
  { from: 2022.8, to: 2027.5, label: 'The LLM & Agent Era', color: 'rgba(111,215,200,0.06)' },
];

function initTimeline() {
  const canvas = document.getElementById('tl-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const detail = document.getElementById('tl-detail');
  const DPR = window.devicePixelRatio || 1;

  const LANE_H = 64, TOP = 56, BOTTOM = 34;
  const H = TOP + TL_CATEGORIES.length * LANE_H + BOTTOM;
  let W = 0;
  function size() {
    W = canvas.clientWidth;
    canvas.width = W * DPR; canvas.height = H * DPR;
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  size();

  // View state: pxPerYear controls zoom, panX controls panning (extends infinitely)
  let pxPerYear = Math.max(6, (W - 60) / (2028 - 1940));
  const fitScale = pxPerYear;
  let panX = 30 + 1940 * pxPerYear; // place the year 1940 at x=30
  let hidden = new Set();           // swimlanes turned off via the legend
  let hover = null, selected = null;
  let nodePos = [];                 // record node screen coordinates each frame for hit testing

  const xOf = year => year * pxPerYear - (panX - 30) - 1940 * fitScale * 0 + 0; // placeholder, rewritten below
  function yearToX(year) { return year * pxPerYear - panX + 30; }
  function xToYear(x) { return (x - 30 + panX) / pxPerYear; }
  function laneY(c) { return TOP + c * LANE_H + LANE_H / 2; }

  // Initial: pan so that 1940 sits at the left edge
  panX = 1940 * pxPerYear;

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const yearL = xToYear(0), yearR = xToYear(W);

    // Era color bands
    for (const era of TL_ERAS) {
      const x1 = yearToX(era.from), x2 = yearToX(era.to);
      if (x2 < 0 || x1 > W) continue;
      ctx.fillStyle = era.color;
      ctx.fillRect(x1, TOP - 18, x2 - x1, TL_CATEGORIES.length * LANE_H + 18);
      ctx.fillStyle = 'rgba(233,235,223,0.35)';
      ctx.font = '500 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(era.label, Math.max(x1 + 6, 6), TOP - 24);
    }

    // Year grid (density adapts to zoom; the canvas extends infinitely to both sides)
    let stepY = 10;
    if (pxPerYear > 28) stepY = 5;
    if (pxPerYear > 70) stepY = 2;
    if (pxPerYear > 140) stepY = 1;
    const startYear = Math.floor(yearL / stepY) * stepY;
    ctx.font = '400 10.5px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    for (let yr = startYear; yr <= yearR + stepY; yr += stepY) {
      const x = yearToX(yr);
      ctx.strokeStyle = yr % 50 === 0 ? 'rgba(233,235,223,0.13)' : 'rgba(233,235,223,0.05)';
      ctx.beginPath(); ctx.moveTo(x, TOP - 10); ctx.lineTo(x, H - BOTTOM + 4); ctx.stroke();
      ctx.fillStyle = 'rgba(233,235,223,0.4)';
      ctx.fillText(String(yr), x, H - BOTTOM + 18);
    }

    // Swimlanes
    for (let c = 0; c < TL_CATEGORIES.length; c++) {
      const y = laneY(c);
      ctx.strokeStyle = hidden.has(c) ? 'rgba(233,235,223,0.03)' : 'rgba(233,235,223,0.08)';
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      ctx.fillStyle = hidden.has(c) ? 'rgba(233,235,223,0.18)' : TL_CATEGORIES[c].color;
      ctx.font = '600 10.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(TL_CATEGORIES[c].key, 8, y - LANE_H / 2 + 14);
    }

    // Event nodes
    nodePos = [];
    TL_EVENTS.forEach((ev, idx) => {
      if (hidden.has(ev.c)) return;
      const x = yearToX(ev.y);
      if (x < -60 || x > W + 60) return;
      const y = laneY(ev.c);
      const col = TL_CATEGORIES[ev.c].color;
      const r = ev.i === 3 ? 7.5 : ev.i === 2 ? 5.5 : 4;
      const isSel = selected === idx, isHov = hover === idx;
      nodePos.push({ idx, x, y, r: r + 5 });

      if (isSel || isHov) {
        ctx.beginPath(); ctx.arc(x, y, r + 7, 0, Math.PI * 2);
        ctx.fillStyle = col.replace(')', ',0.18)').replace('rgb', 'rgba').replace('#', '#');
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fill();
      }
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = isSel ? '#fff' : col;
      ctx.shadowColor = col; ctx.shadowBlur = isSel || isHov ? 14 : (ev.i === 3 ? 7 : 0);
      ctx.fill();
      ctx.shadowBlur = 0;

      // Labels: important nodes are always shown, minor ones appear after zooming in
      const showLabel = ev.i === 3 || pxPerYear > 16 || isHov || isSel;
      if (showLabel) {
        const above = (idx % 2 === 0);
        ctx.font = (ev.i === 3 ? '600 ' : '400 ') + '11px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = isSel ? '#fff' : (isHov ? col : 'rgba(233,235,223,0.78)');
        ctx.fillText(ev.t, x, above ? y - r - 8 : y + r + 16);
      }
    });

    // Edge hint
    ctx.fillStyle = 'rgba(233,235,223,0.25)';
    ctx.font = '400 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('Drag to pan · Scroll to zoom · Click a node for details', W - 10, 14);
  }

  function pick(mx, my) {
    for (const n of nodePos) {
      if ((mx - n.x) ** 2 + (my - n.y) ** 2 <= n.r ** 2) return n.idx;
    }
    return null;
  }

  function showDetail(idx) {
    const ev = TL_EVENTS[idx];
    const cat = TL_CATEGORIES[ev.c];
    detail.innerHTML = `
      <div class="tl-d-head">
        <span class="tl-d-year">${Math.floor(ev.y)}</span>
        <span class="tl-d-cat" style="color:${cat.color};border-color:${cat.color}">${cat.key}</span>
      </div>
      <div class="tl-d-title">${ev.t}</div>
      <div class="tl-d-body">${ev.d}</div>`;
    detail.classList.add('show');
  }

  // —— Mouse interaction ——
  let dragging = false, lastX = 0, moved = 0;
  canvas.addEventListener('mousedown', e => { dragging = true; lastX = e.clientX; moved = 0; });
  window.addEventListener('mouseup', () => { dragging = false; });
  window.addEventListener('mousemove', e => {
    const rect = canvas.getBoundingClientRect();
    if (dragging) {
      panX -= (e.clientX - lastX);
      moved += Math.abs(e.clientX - lastX);
      lastX = e.clientX;
      draw();
      return;
    }
    if (e.target === canvas) {
      const h = pick(e.clientX - rect.left, e.clientY - rect.top);
      if (h !== hover) { hover = h; canvas.style.cursor = h !== null ? 'pointer' : 'grab'; draw(); }
    }
  });
  canvas.addEventListener('click', e => {
    if (moved > 5) return; // a drag does not count as a click
    const rect = canvas.getBoundingClientRect();
    const h = pick(e.clientX - rect.left, e.clientY - rect.top);
    if (h !== null) { selected = h; showDetail(h); draw(); }
  });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const anchor = xToYear(mx);
    const k = Math.exp(-e.deltaY * 0.0016);
    pxPerYear = Math.min(Math.max(pxPerYear * k, fitScale * 0.4), 320);
    panX = anchor * pxPerYear - mx + 30;
    draw();
  }, { passive: false });

  // —— Touch ——
  let touches = null;
  canvas.addEventListener('touchstart', e => { touches = [...e.touches].map(t => t.clientX); }, { passive: true });
  canvas.addEventListener('touchmove', e => {
    const now = [...e.touches].map(t => t.clientX);
    if (touches && now.length === 1 && touches.length === 1) {
      panX -= (now[0] - touches[0]);
    } else if (touches && now.length === 2 && touches.length === 2) {
      const d0 = Math.abs(touches[1] - touches[0]), d1 = Math.abs(now[1] - now[0]);
      if (d0 > 0) {
        const mid = (now[0] + now[1]) / 2 - canvas.getBoundingClientRect().left;
        const anchor = xToYear(mid);
        pxPerYear = Math.min(Math.max(pxPerYear * (d1 / d0), fitScale * 0.4), 320);
        panX = anchor * pxPerYear - mid + 30;
      }
    }
    touches = now;
    draw();
    e.preventDefault();
  }, { passive: false });

  // —— Legend toggles ——
  const legend = document.getElementById('tl-legend');
  TL_CATEGORIES.forEach((cat, c) => {
    const chip = document.createElement('button');
    chip.className = 'tl-chip';
    chip.style.setProperty('--chip', cat.color);
    chip.textContent = cat.key;
    chip.addEventListener('click', () => {
      hidden.has(c) ? hidden.delete(c) : hidden.add(c);
      chip.classList.toggle('off', hidden.has(c));
      draw();
    });
    legend.appendChild(chip);
  });

  // —— Era jump (with easing animation) ——
  let anim = null;
  function flyTo(yearCenter, scale) {
    const t0 = performance.now();
    const p0 = panX, s0 = pxPerYear;
    const s1 = scale, p1 = yearCenter * s1 - W / 2 + 30;
    cancelAnimationFrame(anim);
    (function tick(t) {
      const u = Math.min((t - t0) / 600, 1);
      const e = 1 - Math.pow(1 - u, 3); // ease-out cubic
      pxPerYear = s0 + (s1 - s0) * e;
      panX = p0 + (p1 - p0) * e;
      draw();
      if (u < 1) anim = requestAnimationFrame(tick);
    })(t0);
  }
  document.querySelectorAll('[data-tl-jump]').forEach(btn => {
    btn.addEventListener('click', () => {
      const [yr, sc] = btn.dataset.tlJump.split(',').map(Number);
      flyTo(yr, sc === 0 ? fitScale : sc);
    });
  });

  window.addEventListener('resize', () => { size(); draw(); });
  canvas.style.cursor = 'grab';
  draw();
}

document.addEventListener('DOMContentLoaded', initTimeline);
