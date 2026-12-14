---
layout: page
title: "TokenTeller: which tokenizer is actually the most efficient?"
description: A small Python package for comparing LLM tokenizers on your own text. I used it to show that the most compact tokenizer changes with the kind of text you feed it.
importance: 6
category: software
img: assets/img/tokenteller/comparison.png
github: https://github.com/harrisoncbrammell/tokenteller
---

Before a language model reads a word, a tokenizer chops the text into pieces. Those pieces decide how much context fits in the model's window, how long a request takes, and, if you pay per token, what it costs. Everyone knows tokenizers differ. Far fewer people have measured how much they differ on the text they care about.

TokenTeller is the tool I built to measure that. You point it at a dataset and a few tokenizers, it runs a set of metrics, and it writes out the results. The headline from my test run is that there is no single best tokenizer: the winner depends on the text.

---

## What a tokenizer does, and what is worth measuring

A tokenizer splits text into subword pieces from a fixed vocabulary. Common words stay whole, rare words get broken into fragments, and anything the vocabulary cannot cover becomes an "unknown" token. A few quantities say how well that went:

| Metric                         | What it tells you                                                                               |
| ------------------------------ | ----------------------------------------------------------------------------------------------- |
| **Token count**                | How many tokens a piece of text becomes. Fewer means more fits in the context window.           |
| **Fertility**                  | Tokens per word. Closer to 1 means words mostly stay whole.                                     |
| **Pieces per word**            | How many fragments a word is split into, plus the worst case.                                   |
| **Compression ratio**          | Tokens per character, a rough measure of how compactly the text is encoded.                     |
| **Normalized sequence length** | Token count relative to a baseline tokenizer, so `1.1` means 10% more tokens than the baseline. |
| **OOV rate**                   | The share of tokens that are "unknown."                                                         |
| **Estimated cost**             | Token count times a per-1,000-token price.                                                      |

I use GPT-2's tokenizer as the baseline for normalized length, so every number reads as "more or fewer tokens than GPT-2."

---

## How it is built

The package splits the problem into three kinds of pluggable piece:

- **Dataset drivers** stream text records, with a Hugging Face driver included.
- **Model drivers** wrap a tokenizer behind one `tokenize` call that returns tokens, IDs and counts. The included driver loads any Hugging Face tokenizer.
- **Test drivers** are the metrics. Each one takes a model and a dataset, runs over the records, and returns a per-record result plus a summary row.

An `Experiment` object collects the tests, runs them with a progress bar, and returns one report. Adding a new metric means writing one small class, and the same goes for a new dataset or tokenizer. The point was that a team could benchmark tokenizers on its own text without rewriting the harness, instead of trusting a generic leaderboard.

---

## What I found

I compared four tokenizers: GPT-2 byte-pair encoding, a SentencePiece tokenizer from OpenLLaMA, T5, and BERT's WordPiece (`bert-base-uncased`). Each ran on 100 random records from three different kinds of text: English Wikipedia, Common Crawl web pages, and OpenSubtitles dialogue. The records were drawn from a pool of the first 10,000 streamed records with a fixed random seed, so the run can be repeated.

{% include figure.liquid loading="eager" path="assets/img/tokenteller/comparison.png" class="img-fluid rounded z-depth-1" caption="Top: token count relative to GPT-2 (lower is more compact). Bottom left: average subword pieces per word. Bottom right: how often each tokenizer produced the fewest tokens for an individual record." %}

The ranking flips with the data:

- **Wikipedia:** WordPiece produced the fewest tokens for 98 of 100 articles, about 10% fewer than GPT-2.
- **Common Crawl:** WordPiece still led on 67 records, with GPT-2 winning 31, and the gap was small (0.98 of GPT-2's length).
- **OpenSubtitles:** GPT-2 won 88 records, and WordPiece fell to 9. On short conversational lines WordPiece used about 6% more tokens than GPT-2.

That reversal is the whole argument for measuring on your own data. A tokenizer that looks best on encyclopedic prose can be worse on dialogue.

### Caveats worth knowing

- **Fewer tokens is not the same as a better model.** Compactness saves context and money, but a tokenizer is tuned to its model. This measures efficiency only.
- **The comparison is not perfectly even.** `bert-base-uncased` lowercases its input and has a smaller vocabulary than GPT-2, which affects its token counts. I report it as is, and treat the result as a measurement of these tokenizers, not a verdict on the algorithms.
- **The cost numbers are illustrative.** The per-token prices in the example scripts are placeholders, not any provider's real rates. Use the token counts and plug in your own price.
- **It is one sample.** A hundred records per dataset with one seed is enough to show the pattern, not to put error bars on it.

<!-- TODO (Harrison): add the real story. What made you build this? Was it for a class, and are you comfortable saying so? What surprised you most in the results? Your CV also lists a talk at the Applied Statistics and Machine Learning Research Symposium at Tuskegee with co-authors R. Dunn, F. Abate and P. Rimal, and the title says "Interactive". The repo is a Python package, so is there a UI that isn't pushed? Add what you presented and who worked on what. -->

---

## What I would do next

- Add a **fairness mode** that normalizes casing and Unicode before comparing, so the lowercasing effect can be separated from real tokenization differences.
- Report **confidence intervals** by running many seeds, instead of one sample per dataset.
- Add **non-English text.** Tokenizers trained mostly on English tend to fragment other languages much more, which is where the cost and context differences get large.
- Put the results behind a small **interactive page** where you paste text and see how each tokenizer splits it.

---

## Resources

The package, the example scripts for each dataset, the result CSVs and the chart script are on GitHub:

**[github.com/harrisoncbrammell/tokenteller](https://github.com/harrisoncbrammell/tokenteller)**

The setup steps and the commands for rerunning each experiment are in the README. The first run is slow because Hugging Face downloads the datasets and tokenizers.
