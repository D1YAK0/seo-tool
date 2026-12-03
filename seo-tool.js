
/* SEO Checker v1.0.0 — standalone analyzer, zero dependencies.
 * Paste any page's HTML, get an SEO report in the browser.
 * Scoring: 100 - (error x 5) - (warning x 2) - thin-content penalty
 * (up to 40 points, easing quadratically to 0 at 150 words — small near 150,
 * steep only for very short pages). Pages with no visible text score at most 30.
 * Labels: 90+ Technically excellent, 80-89 Good, 60-79 Needs work, below 60 Poor.
 * Exposes: window.SeoTool.analyze(html) -> report object, window.SeoTool.version.
 */
(function (global) {
  'use strict';

  var STOP_WORDS = [
    'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'else', 'when', 'at', 'by',
    'for', 'with', 'about', 'against', 'between', 'into', 'through', 'during',
    'before', 'after', 'above', 'below', 'to', 'from', 'up', 'down', 'in', 'out',
    'on', 'off', 'over', 'under', 'again', 'further', 'once', 'here', 'there',
    'all', 'any', 'both', 'each', 'few', 'more', 'most', 'other', 'some', 'such',
    'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 'can',
    'will', 'just', 'should', 'now', 'is', 'am', 'are', 'was', 'were', 'be', 'been',
    'being', 'have', 'has', 'had', 'having', 'do', 'does', 'did', 'doing', 'would',
    'could', 'shall', 'may', 'might', 'must', 'of', 'as', 'it', 'its', 'this',
    'that', 'these', 'those', 'you', 'your', 'yours', 'he', 'she', 'we', 'they',
    'them', 'his', 'her', 'their', 'our', 'us', 'him', 'i', 'me', 'my', 'what',
    'which', 'who', 'whom', 'how', 'why', 'where',
    'one', 'two', 'three', 'also', 'like', 'get', 'gets', 'got', 'make', 'makes',
    'made', 'take', 'takes', 'took', 'see', 'sees', 'saw', 'know', 'knows', 'knew',
    'think', 'thinks', 'thought', 'thing', 'things', 'way', 'ways', 'go', 'goes',
    'went', 'come', 'comes', 'came', 'say', 'says', 'said', 'tell', 'tells', 'told',
    'use', 'uses', 'used', 'using', 'work', 'works', 'worked', 'new', 'first', 'last',
    'long', 'great', 'good', 'best', 'much', 'many', 'little', 'well', 'even', 'still',
    'yet', 'already', 'often', 'always', 'never', 'sometimes', 'really', 'actually',
    'probably', 'around', 'via', 'per', 'among', 'within', 'without', 'toward',
    'towards', 'upon', 'every', 'everyone', 'everything', 'anyone', 'anything',
    'someone', 'something', 'another', 'either', 'neither', 'whether', 'although',
    'though', 'because', 'since', 'until', 'while', 'unless', 'however', 'therefore',
    'thus', 'hence', 'amongst', 'across', 'along', 'behind', 'beside', 'beyond',
    'inside', 'outside', 'underneath', 'onto', 'whose', 'whatever', 'whenever',
    'wherever', 'whoever', 'whomever', 'ours', 'theirs', 'yourself', 'himself',
    'herself', 'itself', 'ourselves', 'themselves', 'please', 'thanks', 'hello'
  ];

  /* Contractions, expanded before tokenizing so they never become keywords
     ("don't" -> "do not", "it's" -> "it is"). Possessive 's is stripped
     separately ("site's" -> "site"). */
  var CONTRACTIONS = {
    "don't": 'do not', "can't": 'can not', "won't": 'will not',
    "isn't": 'is not', "aren't": 'are not', "wasn't": 'was not', "weren't": 'were not',
    "doesn't": 'does not', "didn't": 'did not', "hasn't": 'has not', "haven't": 'have not',
    "hadn't": 'had not', "wouldn't": 'would not', "couldn't": 'could not', "shouldn't": 'should not',
    "mustn't": 'must not', "needn't": 'need not',
    "i'm": 'i am', "you're": 'you are', "he's": 'he is', "she's": 'she is', "it's": 'it is',
    "we're": 'we are', "they're": 'they are',
    "i've": 'i have', "you've": 'you have', "we've": 'we have', "they've": 'they have',
    "i'll": 'i will', "you'll": 'you will', "he'll": 'he will', "she'll": 'she will',
    "we'll": 'we will', "they'll": 'they will',
    "i'd": 'i would', "you'd": 'you would', "he'd": 'he would', "she'd": 'she would',
    "we'd": 'we would', "they'd": 'they would',
    "that's": 'that is', "there's": 'there is', "here's": 'here is', "what's": 'what is',
    "who's": 'who is', "how's": 'how is', "where's": 'where is', "when's": 'when is',
    "why's": 'why is', "let's": 'let us'
  };

  var USELESS_ANCHORS = [
    'click here', 'read more', 'here', 'click', 'learn more', 'more',
    'click this', 'this link', 'link', 'go', 'go here'
  ];

  function normalizeQuotes(text) {
    return (text || '').replace(/[\u2018\u2019\u02BC]/g, "'").replace(/[\u201C\u201D]/g, '"');
  }

  function wordsOf(text) {
    var t = normalizeQuotes(text || '').toLowerCase();
    /* Expand contractions first ("don't" -> "do not", "it's" -> "it is") so
       their parts hit the stop-words list and never become keywords. */
    t = t.replace(/\b[a-z]+(?:n't|'ll|'re|'ve|'d|'m)\b/g, function (m) {
      return CONTRACTIONS[m] || m;
    });
    /* Remaining 's is possessive ("site's" -> "site"); known contractions
       ("he's", "that's") expand instead. */
    t = t.replace(/\b([a-z]+)'s\b/g, function (m, w) {
      return CONTRACTIONS[m] || w;
    });
    return t.match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) || [];
  }

  /* Simple stemmer for keyword matching: "coffees" matches "coffee", "stories" matches "story". */
  function stem(w) {
    w = (w || '').toLowerCase();
    if (w.length <= 3) return w;
    if (w.slice(-2) === "'s") w = w.slice(0, -2);
    if (w.slice(-3) === 'ies' && w.length > 4) return w.slice(0, -3) + 'y';
    if (w.slice(-2) === 'es' && /(s|x|z|ch|sh)$/.test(w.slice(0, -2))) return w.slice(0, -2);
    if (w.slice(-1) === 's' && w.slice(-2) !== 'ss' && w.slice(-2) !== 'us' && w.slice(-2) !== 'is') return w.slice(0, -1);
    return w;
  }

  /* All candidate stems of a word, for matching plurals whose singular ends
     in "e" ("houses" -> "house" as well as "hous"). Two words match if ANY
     candidate stem overlaps. */
  function stemVariants(w) {
    w = (w || '').toLowerCase();
    var out = [w];
    function push(v) { if (v && out.indexOf(v) === -1) out.push(v); }
    if (w.length > 3) {
      if (w.slice(-3) === 'ies' && w.length > 4) push(w.slice(0, -3) + 'y');
      if (w.slice(-1) === 's' && w.slice(-2) !== 'ss' && w.slice(-2) !== 'us' && w.slice(-2) !== 'is') push(w.slice(0, -1));
      if (w.slice(-2) === 'es') push(w.slice(0, -2));
    }
    return out;
  }
  function stemsMatch(a, b) {
    if (stem(a) === stem(b)) return true;
    var va = stemVariants(a), vb = stemVariants(b);
    for (var i = 0; i < va.length; i++) {
      for (var j = 0; j < vb.length; j++) {
        if (va[i] === vb[j]) return true;
      }
    }
    return false;
  }

  function countSyllables(word) {
    word = (word || '').toLowerCase().replace(/[^a-z]/g, '');
    if (!word) return 0;
    if (word.length <= 3) return 1;
    var groups = word.match(/[aeiouy]+/g);
    var n = groups ? groups.length : 1;
    if (word.slice(-1) === 'e' && word.slice(-2) !== 'ee') n -= 1;
    if (word.slice(-2) === 'le' && word.length > 2 && !/[aeiouy]/.test(word[word.length - 3])) n += 1;
    return Math.max(n, 1);
  }

  function fleschLabel(score) {
    if (score >= 90) return 'Very easy';
    if (score >= 80) return 'Easy';
    if (score >= 70) return 'Fairly easy';
    if (score >= 60) return 'Standard';
    if (score >= 50) return 'Fairly difficult';
    if (score >= 30) return 'Difficult';
    return 'Very difficult';
  }

  function analyze(html) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var findings = [];
    var score = 100;

    function add(severity, check, message, fix) {
      findings.push({ severity: severity, check: check, message: message, fix: fix });
      if (severity === 'error') score -= 5;
      else if (severity === 'warning') score -= 2;
    }
    /* A finding that deducts a custom number of points (used by the gradual
       thin-content penalty). The points are stated in the message itself. */
    function deduct(points, check, message, fix) {
      findings.push({ severity: 'warning', check: check, message: message, fix: fix, points: points });
      score -= points;
    }
    function pass(check, message) {
      findings.push({ severity: 'pass', check: check, message: message, fix: 'No action needed.' });
    }
    function info(check, message, fix) {
      findings.push({ severity: 'info', check: check, message: message, fix: fix });
    }

    /* --- Input format: plain text pasted instead of HTML ---
       Robust check: parse with DOMParser and accept the input when it
       produces any real element beyond the html/head/body shell — so
       fragments using <strong>, <em>, <br>, <button>, <form> ... all count
       as HTML, not just the tags a regex happens to list. An empty page
       skeleton (<html><head></head><body></body></html>) has no elements
       but is still HTML, so structural tags count too. A widened tag list
       is kept as a fallback in case DOMParser is unavailable.
       NOTE (known limitation): text that merely MENTIONS a tag (a blog
       paragraph containing "<div>" as an example) parses as that element
       and passes the check — inherent to any heuristic. */
    var looksLikeHtml = false;
    try {
      var bodyEls = doc.body ? doc.body.querySelectorAll('*').length : 0;
      var headEls = doc.head ? doc.head.querySelectorAll('*').length : 0;
      looksLikeHtml = (bodyEls + headEls) > 0;
    } catch (e) {
      looksLikeHtml = /<\s*[a-z][a-z0-9-]*(\s[^>]*)?[\s>\/]/i.test(html);
    }
    if (!looksLikeHtml) {
      looksLikeHtml = /<\s*(!doctype|html|head|body)\b/i.test(html);
    }
    var notHtml = !!(html.trim() && !looksLikeHtml);
    if (notHtml) {
      add('error', 'Input format', 'This does not look like HTML, so the page checks below do not apply.',
        'Paste the full page source (in your browser: right-click, View Page Source, then copy all).');
    }

    /* --- Meta basics --- */
    var hasCharset = !!doc.querySelector('meta[charset]');
    if (!hasCharset) {
      /* The older http-equiv form is also a valid way to declare the charset. */
      doc.querySelectorAll('meta[http-equiv]').forEach(function (m) {
        var equiv = (m.getAttribute('http-equiv') || '').toLowerCase();
        var content = m.getAttribute('content') || '';
        if (equiv === 'content-type' && /charset\s*=/i.test(content)) hasCharset = true;
      });
    }
    if (!hasCharset) {
      add('warning', 'Charset', 'This page has no charset meta tag.',
        'Add <meta charset="UTF-8"> as the first tag inside <head>.');
    } else {
      pass('Charset', 'Charset meta tag is present.');
    }
    if (!doc.querySelector('meta[name="viewport"]')) {
      add('error', 'Viewport', 'This page has no viewport meta tag, so it will not display well on mobile.',
        'Add <meta name="viewport" content="width=device-width, initial-scale=1.0">.');
    } else {
      pass('Viewport', 'Viewport meta tag is present.');
    }

    /* --- Title tag --- */
    var titleEl = doc.querySelector('title');
    var title = titleEl ? (titleEl.textContent || '').trim() : '';
    if (!title) {
      add('error', 'Title tag', 'This page has no <title> tag.',
        'Add a <title> of 30-60 characters that describes the page.');
    } else if (title.length < 30) {
      add('warning', 'Title tag', 'The title is only ' + title.length + ' characters: "' + title + '".',
        'Make the title 30-60 characters so it reads well in search results.');
    } else if (title.length > 60) {
      add('warning', 'Title tag', 'The title is ' + title.length + ' characters, so search results will cut it off.',
        'Shorten the title to under 60 characters.');
    } else {
      pass('Title tag', 'Title is ' + title.length + ' characters: "' + title + '".');
    }

    /* --- Meta description --- */
    var descEl = doc.querySelector('meta[name="description"]');
    var desc = descEl ? ((descEl.getAttribute('content') || '').trim()) : '';
    if (!desc) {
      add('warning', 'Meta description', 'This page has no meta description.',
        'Add <meta name="description" content="..."> with 50-160 characters.');
    } else if (desc.length < 50) {
      add('warning', 'Meta description', 'The meta description is only ' + desc.length + ' characters.',
        'Expand the meta description to 50-160 characters.');
    } else if (desc.length > 160) {
      add('warning', 'Meta description', 'The meta description is ' + desc.length + ' characters, so search results will cut it off.',
        'Shorten the meta description to under 160 characters.');
    } else {
      pass('Meta description', 'Meta description is ' + desc.length + ' characters.');
    }

    /* --- H1 heading: 0 = error, 2+ = warning --- */
    var h1s = doc.querySelectorAll('h1');
    var h1Text = h1s.length ? (h1s[0].textContent || '').trim() : '';
    if (h1s.length === 0) {
      add('error', 'H1 heading', 'This page has no H1 heading.',
        'Add one H1 that states the main topic of the page.');
    } else if (h1s.length > 1) {
      add('warning', 'H1 heading', 'This page has ' + h1s.length + ' H1 headings, but it should have exactly one.',
        'Keep a single H1 and use H2/H3 for the other headings.');
    } else {
      pass('H1 heading', 'Exactly one H1: "' + h1Text.slice(0, 80) + '".');
    }

    /* --- Title identical to H1 --- */
    if (title && h1Text) {
      if (title.toLowerCase() === h1Text.toLowerCase()) {
        info('Title vs H1', 'The title tag is identical to the H1 heading.',
          'Consider making the title and H1 different so the page can target two wordings.');
      } else {
        pass('Title vs H1', 'The title and H1 are different.');
      }
    }

    /* --- Heading order + empty headings --- */
    var headings = doc.querySelectorAll('h1, h2, h3, h4, h5, h6');
    var prevLevel = 0, skipped = [];
    headings.forEach(function (h) {
      var level = parseInt(h.tagName.slice(1), 10);
      if (prevLevel && level > prevLevel + 1) {
        skipped.push('H' + prevLevel + ' is followed by H' + level);
      }
      prevLevel = level;
    });
    if (skipped.length) {
      add('warning', 'Heading order', 'Headings skip levels: ' + skipped.join('; ') + '.',
        'Do not skip heading levels — follow H1 with H2, H2 with H3, and so on.');
    } else {
      pass('Heading order', headings.length + ' headings, in the correct order.');
    }
    var emptyHeadings = 0;
    headings.forEach(function (h) {
      if (!(h.textContent || '').trim()) emptyHeadings++;
    });
    if (emptyHeadings) {
      add('warning', 'Empty headings', emptyHeadings + ' heading(s) have no text.',
        'Write text for every heading, or remove the empty ones.');
    } else {
      pass('Empty headings', 'Every heading has text.');
    }

    /* --- Images: alt coverage --- */
    var imgs = doc.querySelectorAll('img');
    var noAlt = 0;
    imgs.forEach(function (img) {
      var alt = img.getAttribute('alt');
      if (alt === null || !alt.trim()) noAlt++;
    });
    var altCoverage = imgs.length ? Math.round((imgs.length - noAlt) / imgs.length * 100) : null;
    if (imgs.length === 0) {
      pass('Image alt text', 'This page has no images.');
    } else if (noAlt > 0) {
      add('warning', 'Image alt text', noAlt + ' of ' + imgs.length + ' image(s) have no alt text (' + altCoverage + '% covered).',
        'Add a short alt text to every image that describes what it shows.');
    } else {
      pass('Image alt text', 'All ' + imgs.length + ' image(s) have alt text.');
    }

    /* --- Links: empty href + useless anchor text + internal/external counts --- */
    var links = doc.querySelectorAll('a');
    var badLinks = 0, uselessLinks = 0, internalLinks = 0, externalLinks = 0, otherLinks = 0;
    links.forEach(function (a) {
      var href = a.getAttribute('href');
      var text = (a.textContent || '').trim().toLowerCase();
      if (href === null) {
        /* A named anchor (<a name="...">) is not a link — never flag it. */
        if (!a.hasAttribute('name')) badLinks++;
      } else if (!href.trim() || href.trim() === '#') {
        badLinks++;
      } else if (/^(mailto|tel|sms|javascript):/i.test(href.trim())) {
        otherLinks++;
      } else if (/^https?:\/\//i.test(href) || href.indexOf('//') === 0) {
        externalLinks++;
      } else {
        internalLinks++;
      }
      if (USELESS_ANCHORS.indexOf(text) !== -1) uselessLinks++;
    });
    if (links.length === 0) {
      pass('Links', 'This page has no links.');
    } else if (badLinks > 0) {
      add('warning', 'Links', badLinks + ' of ' + links.length + ' link(s) have an empty or missing destination.',
        'Give every link a real href, or remove links that go nowhere.');
    } else {
      pass('Links', 'All ' + links.length + ' link(s) have a destination (' + internalLinks + ' internal, ' + externalLinks + ' external' + (otherLinks ? ', ' + otherLinks + ' other' : '') + ').');
    }
    if (uselessLinks > 0) {
      add('warning', 'Anchor text', uselessLinks + ' link(s) use useless anchor text like "click here" or "read more".',
        'Describe the destination in the link text, e.g. "Download the free SEO guide".');
    } else if (links.length > 0) {
      pass('Anchor text', 'Link texts describe their destinations.');
    }

    /* --- Visible text: word count, keywords, readability --- */
    var bodyClone = doc.body ? doc.body.cloneNode(true) : null;
    var visibleText = '';
    if (bodyClone) {
      /* Site chrome and hidden text are not page content: drop nav, footer,
         templates, and anything hidden (hidden attribute, aria-hidden, or
         inline display:none / visibility:hidden) before counting words.
         BUT a <nav> or <footer> that lives inside <main> or <article> — or
         one that wraps a <main> or <article> — can hold real content, so
         only remove site chrome that sits outside main/article. */
      bodyClone.querySelectorAll('script, style, noscript, template').forEach(function (n) { n.remove(); });
      bodyClone.querySelectorAll('nav, footer').forEach(function (n) {
        if (!n.closest('main, article') && !n.querySelector('main, article')) n.remove();
      });
      bodyClone.querySelectorAll('[hidden], [aria-hidden="true"]').forEach(function (n) { n.remove(); });
      bodyClone.querySelectorAll('[style]').forEach(function (n) {
        var s = (n.getAttribute('style') || '').toLowerCase().replace(/\s+/g, '');
        if (s.indexOf('display:none') !== -1 || s.indexOf('visibility:hidden') !== -1) n.remove();
      });
      /* Join text nodes with spaces: raw textContent merges words across
         block boundaries ("Test" + "This" -> "TestThis"), which undercounts
         words and creates junk keyword tokens. */
      var walker = doc.createTreeWalker(bodyClone, 4);
      var parts = [];
      var tn;
      while ((tn = walker.nextNode())) parts.push(tn.nodeValue);
      visibleText = normalizeQuotes(parts.join(' '));
    }
    var allWords = wordsOf(visibleText);
    var wordCount = allWords.length;
    if (wordCount === 0) {
      add('error', 'Word count', 'This page has no visible text at all.',
        'Add real content to the page — search engines cannot rank an empty page.');
      /* No thin-content penalty here: the word-count error above is the only
         penalty for an empty page. The score is capped at 30 at the end of
         analyze() instead, so the footer formula stays exact. */
    } else if (wordCount < 150) {
      /* GRADUAL thin-content penalty: 40 points at 0 words, easing
         quadratically to exactly 0 at 150 words — penalty =
         40 * (1 - words/150)^2. The curve is gentle near 150 words (a
         100-word page loses only ~4 points, 148-149 words lose 0) and grows
         only for very short pages. No cliff: the score changes smoothly
         with word count. The penalty is computed only for words < 150;
         150+ words means no penalty at all. */
      var thinPenalty = Math.round(40 * Math.pow(1 - wordCount / 150, 2));
      if (thinPenalty > 0) {
        deduct(thinPenalty, 'Thin content',
          'The page has only ' + wordCount + (wordCount === 1 ? ' word' : ' words') + ' of visible text. Thin-content penalty: −' + thinPenalty + ' points.',
          'Add useful content so the page has at least 150 words.');
      } else {
        pass('Word count', 'The page has ' + wordCount + (wordCount === 1 ? ' word' : ' words') + ' of visible text.');
      }
    } else {
      pass('Word count', 'The page has ' + wordCount + (wordCount === 1 ? ' word' : ' words') + ' of visible text.');
      /* Content depth is information only — it never changes the score. */
      if (wordCount >= 1000) {
        info('Content depth', 'This page has ' + wordCount + (wordCount === 1 ? ' word' : ' words') + ' — comprehensive depth for a content page.',
          'Long, thorough pages can cover a topic fully; keep the content useful, not padded.');
      } else if (wordCount >= 300) {
        info('Content depth', 'This page has ' + wordCount + (wordCount === 1 ? ' word' : ' words') + ' — adequate depth for a content page.',
          'No action needed — 300-1000 words is a solid length for most pages.');
      }
    }

    var freq = Object.create(null);
    allWords.forEach(function (w) {
      if (w.length < 3 || STOP_WORDS.indexOf(w) !== -1) return;
      freq[w] = (freq[w] || 0) + 1;
    });
    /* Full frequency list, most frequent first (ties broken alphabetically).
       The top 10 are shown in the report; the whole list is searched when
       picking the primary keyword, so a topic word that ranks 50th still wins
       over the most frequent word when it appears in the title or H1. */
    var allKeywords = Object.keys(freq).map(function (w) {
      return { word: w, count: freq[w], density: wordCount ? (freq[w] / wordCount * 100) : 0 };
    }).sort(function (a, b) { return (b.count - a.count) || (a.word < b.word ? -1 : a.word > b.word ? 1 : 0); });
    var keywords = allKeywords.slice(0, 10);
    var topKeyword = keywords.length ? keywords[0].word : null;

    /* Primary keyword: the most frequent word that ALSO appears in the title
       or H1 — the page's topic word, not just the most repeated word.
       Only fall back to the plain most-frequent word when no title/H1 word
       appears in the body at all. */
    var primaryKeyword = topKeyword;
    var primaryKeywordFromTopic = false;
    if (allKeywords.length) {
      var focusWords = wordsOf(title + ' ' + h1Text);
      for (var ki = 0; ki < allKeywords.length; ki++) {
        var kw = allKeywords[ki];
        /* A topic word must appear in the content, not just once in a heading:
           a word seen only once (e.g. only in the H1) is not evidence of a
           topic, so it cannot become the primary keyword. */
        if (kw.count < 2) continue;
        if (focusWords.some(function (fw) { return stemsMatch(fw, kw.word); })) { primaryKeyword = kw.word; primaryKeywordFromTopic = true; break; }
      }
    }
    topKeyword = primaryKeyword;

    /* --- Keyword placement (top keyword in title / H1 / first 100 words) --- */
    if (topKeyword) {
      if (!primaryKeywordFromTopic) {
        /* The primary keyword is only the most frequent word — it was chosen
           by the tool, not by the page, so warnings built on it ("tea is not
           in the title") would be misleading. One info note instead. */
        info('Topic keyword', 'No clear topic keyword found — consider adding your main keyword to the title and H1.',
          'Pick the main topic of the page and use that word in the title, the H1, and the first paragraph.');
      } else {
        /* Compare stems, so "coffees" in the text matches "coffee" in the title
           and "houses" matches "house" (singular ending in "e"). */
        var titleWords = wordsOf(title);
        var h1Words = wordsOf(h1Text);
        var first100 = allWords.slice(0, 100);
        var inTitle = titleWords.some(function (w) { return stemsMatch(w, topKeyword); });
        var inH1 = h1Words.some(function (w) { return stemsMatch(w, topKeyword); });
        var inIntro = first100.some(function (w) { return stemsMatch(w, topKeyword); });
        if (!title) {
          /* A missing title is already a 5-point error; do not pile on. */
        } else if (inTitle) {
          pass('Keyword in title', 'Your top keyword "' + topKeyword + '" appears in the title.');
        } else {
          add('warning', 'Keyword in title', 'Your top keyword "' + topKeyword + '" does not appear in the title.',
            'Use your main keyword in the title tag.');
        }
        if (h1s.length === 0) {
          /* A missing H1 is already a 5-point error; do not pile on. */
        } else if (inH1) {
          pass('Keyword in H1', 'Your top keyword "' + topKeyword + '" appears in the H1.');
        } else {
          add('warning', 'Keyword in H1', 'Your top keyword "' + topKeyword + '" does not appear in the H1.',
            'Use your main keyword in the H1 heading.');
        }
        if (inIntro) {
          pass('Keyword in intro', 'Your top keyword "' + topKeyword + '" appears in the first 100 words.');
        } else {
          add('warning', 'Keyword in intro', 'Your top keyword "' + topKeyword + '" does not appear in the first 100 words.',
            'Mention your main keyword early, in the first paragraph.');
        }
      }
    }

    /* --- Keyword stuffing. A topic word naturally repeats: it is reported as
           info only and never costs points. Any other word above 10% density
           (used at least 8 times) is a warning. --- */
    var stuffedAll = keywords.filter(function (k) { return k.count >= 8 && k.density > 10; });
    var stuffedTopic = stuffedAll.filter(function (k) { return k.word === topKeyword; });
    var stuffed = stuffedAll.filter(function (k) { return k.word !== topKeyword; });
    if (stuffedTopic.length) {
      info('Topic repetition',
        'The topic word "' + topKeyword + '" appears ' + stuffedTopic[0].count + 'x (' + stuffedTopic[0].density.toFixed(2) + '%). Repeating your topic is natural and costs no points.',
        'No action needed unless the text sounds repetitive when you read it aloud.');
    }
    if (stuffed.length) {
      add('warning', 'Keyword stuffing',
        'These keywords look stuffed: ' + stuffed.map(function (k) {
          return '"' + k.word + '" ' + k.count + 'x (' + k.density.toFixed(2) + '%)';
        }).join(', ') + '.',
        'Use these words less often and write naturally; aim for under 10% density.');
    }

    /* --- Readability (Flesch Reading Ease) --- */
    var readability = null;
    /* Protect abbreviations (Mr., Dr., e.g.) and decimals (3.14) so they do not split sentences. */
    var sentText = (visibleText || '')
      .replace(/\b(Mr|Mrs|Ms|Dr|St|Prof|Sr|Jr|vs|etc|e\.g|i\.e)\./gi, '$1§')
      .replace(/(\d)\.(\d)/g, '$1§$2');
    var sentences = sentText.split(/[.!?]+/).map(function (s) { return s.trim(); }).filter(function (s) { return s.length > 0; });
    if (wordCount >= 100 && sentences.length >= 3) {
      var totalSyllables = 0;
      allWords.forEach(function (w) { totalSyllables += countSyllables(w); });
      var flesch = 206.835 - 1.015 * (wordCount / sentences.length) - 84.6 * (totalSyllables / wordCount);
      flesch = Math.round(flesch * 10) / 10;
      if (flesch > 100) flesch = 100;
      if (flesch < 0) flesch = 0;
      readability = { score: flesch, label: fleschLabel(flesch) };
      info('Readability', 'Flesch Reading Ease is ' + flesch + ' (' + readability.label + ').',
        'Shorter sentences and simpler words raise the score; 60-70 is standard for web pages.');
    }

    /* --- Suggested keywords: words from title/H1 that rarely appear in the body --- */
    var suggested = [];
    var bodyStemSet = Object.create(null);
    Object.keys(freq).forEach(function (w) {
      bodyStemSet[stem(w)] = true;
      stemVariants(w).forEach(function (v) { bodyStemSet[v] = true; });
    });
    var focusWords = wordsOf(title + ' ' + h1Text);
    focusWords.forEach(function (w) {
      if (w.length < 3 || STOP_WORDS.indexOf(w) !== -1) return;
      var inBody = stemVariants(w).some(function (v) { return bodyStemSet[v]; }) || !!bodyStemSet[stem(w)];
      if (suggested.indexOf(w) === -1 && !inBody) suggested.push(w);
    });

    /* --- Social / technical extras (info only) --- */
    if (!doc.querySelector('meta[name="robots"]')) {
      info('Robots meta', 'No robots meta tag, so search engines use their defaults for this page.',
        'Add <meta name="robots" content="index, follow"> if you want to be explicit.');
    } else {
      pass('Robots meta', 'A robots meta tag is present.');
    }
    if (!doc.querySelector('link[rel="canonical"]')) {
      info('Canonical link', 'No canonical link, so search engines may index duplicate versions of this page.',
        'Add <link rel="canonical" href="..."> with the page URL.');
    } else {
      pass('Canonical link', 'A canonical link is present.');
    }
    var ogTags = ['og:title', 'og:description', 'og:image'];
    var ogMissing = ogTags.filter(function (p) { return !doc.querySelector('meta[property="' + p + '"]'); });
    if (ogMissing.length === 0) {
      pass('Open Graph tags', 'og:title, og:description and og:image are all present.');
    } else {
      /* One combined warning: missing OG tags are one problem, not three. */
      add('warning', 'Open Graph tags', 'Missing ' + ogMissing.join(', ') + ', so link previews will be incomplete.',
        'Add ' + ogMissing.map(function (p) { return '<meta property="' + p + '" content="...">'; }).join(' ') + '.');
    }
    if (!doc.querySelector('meta[name="twitter:card"]')) {
      info('Twitter card', 'No Twitter card meta tag, so previews on X/Twitter will be plain.',
        'Add <meta name="twitter:card" content="summary_large_image">.');
    } else {
      pass('Twitter card', 'A Twitter card meta tag is present.');
    }
    if (!doc.querySelector('link[rel~="icon"]')) {
      info('Favicon', 'No favicon link, so the browser tab shows a generic icon.',
        'Add <link rel="icon" href="/favicon.ico">.');
    } else {
      pass('Favicon', 'A favicon link is present.');
    }
    if (!doc.querySelector('script[type="application/ld+json"]')) {
      info('Structured data', 'No JSON-LD structured data, so search engines get no rich-result hints.',
        'Add a <script type="application/ld+json"> block describing the page (e.g. Article or Product).');
    } else {
      pass('Structured data', 'JSON-LD structured data is present.');
    }
    var lang = doc.documentElement ? (doc.documentElement.getAttribute('lang') || '') : '';
    if (!lang.trim()) {
      info('Language', 'The <html> tag has no lang attribute.',
        'Set lang="en" (or the page language) on the <html> tag.');
    } else {
      pass('Language', 'Page language is set to "' + lang + '".');
    }

    /* A page with no visible text scores at most 30 — a documented hard cap
       for the 0-word case only, applied after all other deductions. */
    if (wordCount === 0 && score > 30) {
      score = 30;
      info('Score cap', 'Pages with no visible text score at most 30.',
        'Add real content to the page — search engines cannot rank an empty page.');
    }
    if (score < 0) score = 0;
    return {
      score: score,
      notHtml: notHtml,
      findings: findings,
      wordCount: wordCount,
      imageCount: imgs.length,
      linkCount: links.length,
      headingCount: headings.length,
      altCoverage: altCoverage,
      internalLinks: internalLinks,
      externalLinks: externalLinks,
      otherLinks: otherLinks,
      sentenceCount: sentences.length,
      readability: readability,
      keywords: keywords,
      suggested: suggested,
      topKeyword: topKeyword,
      primaryKeywordFromTopic: primaryKeywordFromTopic
    };
  }

  global.SeoTool = { analyze: analyze, version: '1.0.0' };
})(window);

