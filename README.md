<p align="center">
  <img src="assets/seo-icon.svg" alt="SEO Checker logo" width="200" height="200">
</p>

<h1 align="center">seo-tool</h1>

<p align="center">Paste a page's HTML, get a 0–100 SEO score with findings. Zero dependencies, runs entirely in the browser.</p>

<p align="center">The docs and UI are in English; the technical checks work on pages in any language, while the word-level metrics (keyword stemming, stop words, readability) are tuned for English.</p>

<p align="center">
  <a href="https://d1yak0.github.io/seo-tool/"><strong>Explore the live demo »</strong></a>
</p>

<p align="center">
  <a href="https://github.com/D1YAK0/seo-tool/releases"><img src="https://img.shields.io/badge/version-1.0.0-blue" alt="version 1.0.0"></a>
  <a href="https://d1yak0.github.io/seo-tool/"><img src="https://img.shields.io/badge/demo-live-brightgreen" alt="live demo"></a>
  <img src="https://img.shields.io/badge/size-31%20KB-blueviolet" alt="31 KB">
  <img src="https://img.shields.io/badge/gzip-10%20KB-blueviolet" alt="10 KB gzipped">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-green" alt="MIT license"></a>
</p>

<p align="center">
  <img src="assets/seo-banner.svg" alt="SEO Checker banner — glass magnifier and chart on light gray" width="100%">
</p>

```html
<script src="seo-tool.js"></script>
<script>
  const report = SeoTool.analyze(document.documentElement.outerHTML);
  console.log(report.score);     // 0–100
  console.log(report.findings);  // errors, warnings, info
</script>
```

Or open the [live demo](https://d1yak0.github.io/seo-tool/), paste any page's HTML, and click **Check SEO** — no code needed.

## Table of contents

- [Quick start](#quick-start)
- [Status](#status)
- [Features](#features)
- [What's included](#whats-included)
- [How it works](#how-it-works)
- [Scoring](#scoring)
- [API](#api)
- [How to use](#how-to-use)
- [Honest notes](#honest-notes)
- [Bugs and feature requests](#bugs-and-feature-requests)
- [Contact](#contact)
- [Versioning](#versioning)
- [Copyright and license](#copyright-and-license)

## Quick start

Several quick start options are available:

- **Live demo (easiest):** [d1yak0.github.io/seo-tool](https://d1yak0.github.io/seo-tool/) — paste HTML, click Check SEO. Nothing to install.
- **CDN:**
  ```html
  <script src="https://cdn.jsdelivr.net/gh/D1YAK0/seo-tool@main/seo-tool.js"></script>
  ```
- **Download the latest release:** [seo-tool.zip](https://github.com/D1YAK0/seo-tool/archive/refs/heads/main.zip)
- **Clone the repo:** `git clone https://github.com/D1YAK0/seo-tool.git` — then open `index.html` in a browser.
- **Install with npm:** `npm install seo-tool` — not published yet. Until then, use the CDN link above.

## Status

**v1.0.0 — stable.** Verified in a real browser (headless Chrome, Dec 2026): the final test suite passes 53/53 logic and UI checks, with no console errors. Sample pages score 100 (tech blog), 84 (recipe) and 57 (product); the built-in demo scores 63; an empty page scores exactly 30.

## Features

Everything the checker does, in plain language:

- **Title and description** — title tag (30–60 characters), meta description (50–160 characters).
- **Headings** — exactly one H1, heading order with no jumps, no empty headings.
- **Meta and social** — charset and viewport meta tags, Open Graph tags (one combined check), Twitter card, favicon, JSON-LD structured data, `lang` attribute, canonical link, robots meta.
- **Images and links** — alt-text coverage as a percentage, empty `href`, useless anchor text ("click here"), and internal / external / other link counts (`mailto:` and `tel:` are "other", not internal).
- **Words and keywords** — visible word count (navigation, footer and hidden text excluded), top keywords, suggested keywords (words in the title or H1 that barely appear in the body), and the primary keyword checked in the title, H1 and first 100 words.
- **Keyword stuffing** — above 10% density with at least 8 uses. The page's topic word is reported as info only — repeating your topic is natural, not an error.
- **Readability** — Flesch Reading Ease and sentence count (`Mr.` and decimals don't split sentences).
- **Top fixes** — the findings that move the score most, listed first.
- **Copy report** — one click copies the full report as plain text.
- **Input guard** — pasted plain text (not HTML) gets no score at all, just "Not a page." A number for non-HTML input would be meaningless.
- **No server, no tracking** — everything runs in the browser. Nothing is uploaded, nothing is stored, no telemetry.

## What's included

Within the download you'll find the following files:

```
seo-tool/
├── seo-tool.js         # the analyzer (31 KB, 10 KB gzip)
├── index.html          # the web UI (GitHub Pages)
├── README.md           # documentation
├── LICENSE             # MIT
└── assets/
    ├── seo-icon.svg    # icon (1024×1024)
    └── seo-banner.svg  # banner (1200×630)
```

## How it works

### 1. Parse

The pasted HTML is parsed with `DOMParser`. If the input doesn't look like HTML at all (no real elements beyond the `html`/`head`/`body` shell), the report is flagged `notHtml` and no score is shown.

### 2. Visible text

Only visible text is counted. Navigation and footer are excluded — unless they sit inside `<main>` or `<article>`, where they are real content. `template`, `[hidden]`, `aria-hidden` and inline `display:none` / `visibility:hidden` are excluded too. Text hidden with a CSS **class** still counts: a parsed document has no applied styles to detect it (see [Honest notes](#honest-notes)).

### 3. Words and keywords

Text is tokenized after normalizing curly quotes, expanding contractions (`don't` → `do not`) and stripping possessive `'s` (`site's` → `site`). Stop words are removed and words are stemmed (`coffees` → `coffee`, `houses` → `house`), so a keyword matches its plural in the title. The primary keyword is the most frequent word that also appears in the title or H1 — searched across the whole word list, not just the top 10 — and it must appear at least twice in the body, so a word that only shows up once in a heading can't become the "topic". If no title/H1 word appears in the body, the report says so with an info note instead of warning about an arbitrary word.

### 4. Checks and score

Every check produces a finding — `{ severity, check, message, fix }` — and the score is computed from them (see [Scoring](#scoring)). Findings are ordered errors first, then warnings, then info.

## Scoring

Score starts at 100 and loses **5 points per error** and **2 points per warning**, plus a gradual thin-content penalty of up to **40 points** for pages under 150 words (easing quadratically to 0 at 150 words). Pages with no visible text score at most **30**. The score is floored at 0.

| Score | Label |
| --- | --- |
| 90+ | Technically excellent |
| 80–89 | Good |
| 60–79 | Needs work |
| below 60 | Poor |

> Technical checklist only — not a Google ranking prediction. The score describes how well the page follows this checklist, not where it will rank.

## API

| Call | Does what |
| --- | --- |
| `SeoTool.analyze(html)` | Analyze a page's HTML, returns the report below |
| `SeoTool.version` | `'1.0.0'` |

### Report shape

```js
{
  score: 87,                       // 0–100
  notHtml: false,
  findings: [ { severity, check, message, fix } ],
  wordCount: 361,
  imageCount: 3,
  linkCount: 5,
  headingCount: 4,
  altCoverage: 100,                // %
  internalLinks: 3,
  externalLinks: 1,
  otherLinks: 1,
  sentenceCount: 19,
  readability: { score: 82.1, label: 'Easy' },
  keywords: [ { word, count, density } ],
  suggested: [ /* words in the title/H1 that barely appear in the body */ ],
  topKeyword: 'website',
  primaryKeywordFromTopic: true
}
```

`severity` is `'error'`, `'warning'`, `'info'` or `'pass'`. A thin-content finding also carries `points` — the exact penalty it applied. When `notHtml` is `true`, there is no score.

## How to use

1. Get your page's HTML. In your browser: right-click → **View Page Source** → select all and copy. Or click **Load demo HTML** to try it with a sample.
2. Paste the HTML into the box and click **Check SEO**.
3. Read the score (0–100) and the verdict, then the findings list. Errors first, then warnings, then info.
4. Start with the **Top fixes**. Those move the score most.
5. Use **Copy report** to save or share the results.

**Good to know:** the score is a technical checklist only — not a Google ranking prediction. This version works with pasted HTML only (no URL fetch yet). Labels: 90+ Technically excellent, 80–89 Good, 60–79 Needs work, below 60 Poor. A page with no visible text scores at most 30.

## Honest notes

- **Text hidden with a CSS class still counts.** A parsed document has no applied styles to detect it — only inline styles, `[hidden]` and `aria-hidden` are excluded.
- **Text that merely mentions a tag passes the input-format check.** A paragraph containing `<div>` as an example looks like HTML to any heuristic.
- **Word count between 300 and 1000 words makes no difference to the score.** Content depth is an info note only; text quality plays no role beyond the Flesch readability note.
- **The score is a guide, not a grade.** A page can score 100 and still have real problems no automated check can see (unclear wording, confusing navigation). Use it to catch the mechanical stuff fast.
- **No URL fetching in this version.** Fetching a live URL needs a server; the check works with pasted HTML only.

## Bugs and feature requests

Have a bug or a feature request? Please first search for existing and closed issues. If your problem or idea is not addressed yet, [please open a new issue](https://github.com/D1YAK0/seo-tool/issues/new).

## Contact

Questions, ideas, or commercial use — email me: **diyako1968@gmail.com**

## Versioning

For transparency into the release cycle and in striving to maintain backward compatibility, seo-tool is maintained under [the Semantic Versioning guidelines](https://semver.org/). See [the Releases section](https://github.com/D1YAK0/seo-tool/releases) for changelogs.

## Copyright and license

Code and documentation copyright 2026 D1YAK0. Code released under the [MIT License](LICENSE).
