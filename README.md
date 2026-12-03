# SEO Checker v1.0.0

A small, zero-dependency, front-end SEO checker. Paste a page's HTML and get a
plain-English report — right in the browser. Nothing leaves the browser.

## How to use

1. Open `index.html` (or the standalone `demo-standalone.html`).
2. Paste the full HTML source of a page (in your browser: right-click,
   **View Page Source**, then copy all) and click **Check SEO**.
3. Or click **Load demo HTML** to try it with a built-in example page.

There is no server and no URL fetching in this version — the check works with
pasted HTML only. (Fetching a live URL needs a server; that is a later step.)

## What it checks

- Title tag (30–60 characters), meta description (50–160), H1 (exactly one),
  heading order, empty headings
- Charset and viewport meta tags
- Image alt-text coverage, links (empty href, useless anchor text, internal /
  external / other counts)
- Visible word count, top keywords, suggested keywords (words in the title or
  H1 that barely appear in the body), keyword in title / H1 / first 100 words
- Keyword stuffing (above 10% density, at least 8 uses; the page's topic word
  is reported as info only — repeating your topic is natural)
- Readability (Flesch Reading Ease), Open Graph tags, Twitter card, favicon,
  JSON-LD structured data, `lang` attribute, canonical link, robots meta

## Scoring

Score starts at 100 and loses **5 points per error** and **2 points per
warning**, plus a gradual thin-content penalty (up to 40 points for pages
under 150 words, easing quadratically to 0 at 150 words). Pages with no
visible text score at most 30.

Labels: **90+ Technically excellent, 80–89 Good, 60–79 Needs work,
below 60 Poor.**

> Technical checklist only — not a Google ranking prediction. The score
> describes how well the page follows this checklist, not where it will rank.

If the pasted input does not look like HTML, the tool says so and shows **no
score** — a number for non-HTML input would be meaningless.

## Files

- `seo-tool.js` — the analyzer (`window.SeoTool.analyze(html)`,
  `window.SeoTool.version`)
- `index.html` — the web UI (loads `seo-tool.js`)
- `demo-standalone.html` — the same page with the JS inlined (one file,
  shareable anywhere)
- `samples/` — three test pages (tech-blog, recipe, product)
- `assets/` — icon and banner (grayish-white glass)

## Known limitations

- Text hidden with a CSS **class** (e.g. `class="hidden"` with a stylesheet
  rule) still counts — a parsed document has no applied styles to detect it.
  Inline `display:none` / `visibility:hidden`, `[hidden]` and `aria-hidden`
  are excluded.
- Text that merely **mentions** a tag (a paragraph containing `<div>` as an
  example) passes the input-format check — inherent to any heuristic.
- Word count between 300 and 1000 words makes no difference to the score
  (content depth is an info note only); text quality plays no role beyond the
  Flesch readability note.
