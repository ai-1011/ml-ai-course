# Latent Space Lab · 潜空间实验室

> A comprehensive ML/AI course — from first principles to Agentic AI. Math derivations + runnable code + curated video lectures + interactive labs.

**Read online 👉 https://ai-1011.github.io/ml-ai-course/**

Open it in any phone, tablet, or desktop browser — nothing to install.

🌐 **Languages:** English is the default. Use the **`中文` / `EN`** switch in the top bar of any page to toggle, or go straight to the Chinese edition at [`/zh/`](https://ai-1011.github.io/ml-ai-course/zh/).

---

## What this course covers

Starting from the first-principles question "what is machine learning?", it walks all the way to the frontier of 2026: large language model training and Agentic AI system design. Every chapter includes **detailed math derivations**, **from-scratch code**, **curated videos with viewing guides**, and **hands-on interactive labs with chapter quizzes**.

| # | Chapter | Core interactive lab |
|---|---------|----------------------|
| 00 | Prologue · 70 Years of AI | Draggable/zoomable infinite-canvas timeline (57 milestones) |
| 01 | Intro to ML & Core Concepts | Linear-regression gradient-descent lab |
| 02 | Classical ML Algorithms | Decision-boundary showdown (logistic regression / kNN / decision tree) |
| 03 | Deep Learning Foundations | Train a real neural net in the browser |
| 04 | CNNs & Computer Vision | Convolution-kernel lab |
| 05 | Sequence Models & the Birth of Attention | Attention alignment heatmap |
| 06 | The Transformer Architecture | Self-attention step calculator |
| 07 | Large Language Models I: Pretraining | Scaling calculator |
| 08 | Large Language Models II: Alignment & Fine-tuning | LoRA VRAM calculator |
| 09 | LLM Inference & Deployment | KV-cache + inference-cost calculators |
| 10 | RAG & Vector Retrieval | Semantic vs. keyword retrieval lab |
| 11 | Agentic AI System Design | Agent-loop step simulator |
| 12 | Multimodal & Frontier | Diffusion-model denoising lab |
| 13 | In Practice: Post-training a Small Model | Pixel-art JSON validator |
| Appendix | Sources Worth Tracking | — |

Plus: site-wide search, a learning-progress & mistake tracker, and a spoken audio guide per chapter.

## How to use it

- **📖 Written lessons**: each chapter is a complete, in-depth tutorial with every formula derived step by step — just read in order.
- **🎬 Video cards**: embedded inline where relevant, each with a viewing guide and timestamped highlights (from 3Blue1Brown, Karpathy, StatQuest, Welch Labs, Anthropic, etc.).
- **🧪 Interactive labs**: tweakable visual playgrounds — turn up the learning rate yourself and watch gradient descent diverge.
- **✏️ Chapter quizzes**: every question has a detailed explanation; progress is saved locally in your browser.

## About the videos

The course videos are **curated external YouTube videos** (not original to this project), embedded for online viewing (requires internet). Each video has an English viewing guide and key timestamps in the surrounding text.

## Running locally (with offline video backup)

```bash
git clone https://github.com/ai-1011/ml-ai-course.git
cd ml-ai-course
python3 -m http.server 8765
# open http://localhost:8765
```

> The repo does not include video files (too large). When running locally, videos fall back to YouTube streaming automatically. For an offline backup, use `yt-dlp` to download the videos by the IDs in each page into the `videos/` directory (filename `<YouTube_ID>.mp4`); the pages will prefer the local files automatically.

## Tech stack

A pure static site: hand-written HTML / CSS / vanilla JavaScript, zero build, zero dependencies. Math is rendered with MathJax; every interactive lab is implemented with native Canvas + JS. Design theme "Latent Space Lab" — arXiv serif typography × terminal phosphor × CV bounding-box aesthetics. The English site lives at the repo root; a complete Chinese edition lives under [`/zh/`](zh/), kept in sync page-for-page.

## License

The course text, code, and interactive labs are original content. Embedded YouTube videos are the property of their respective authors and are referenced here for educational purposes only.
