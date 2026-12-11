/**
 * Word-by-word reading highlight inside the article, without changing the DOM, using the
 * CSS Custom Highlight API. Two layers: every word already spoken ("listen-read") and the
 * word being spoken now ("listen-word"). Browsers without the API show no in-article
 * highlight; the player's caption still shows the progress.
 */

const READ = 'listen-read';
const CURRENT = 'listen-word';
const STYLE_ID = 'listen-highlight-style';

function supported(): boolean {
  return typeof CSS !== 'undefined' && 'highlights' in CSS && typeof Highlight !== 'undefined';
}

/** Adds the highlight colours once (the CSS build pipeline drops ::highlight rules). */
function ensureStyle(): void {
  if (document.getElementById(STYLE_ID)) return;
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent =
    `::highlight(${READ}) { background-color: #a7f3d0; }` +
    `::highlight(${CURRENT}) { background-color: #34d399; color: #022c22; }`;
  document.head.appendChild(style);
}

/** Removes both highlight layers. */
export function clearReadingHighlight(): void {
  if (!supported()) return;
  CSS.highlights.delete(READ);
  CSS.highlights.delete(CURRENT);
}

/**
 * Paints the highlight: `read` = every word spoken so far, `current` = the word being spoken.
 * Ranges that are no longer in the page (the article re-rendered) are skipped.
 */
export function paintReadingHighlight(read: Iterable<Range>, current: Range | null): void {
  if (!supported()) return;
  ensureStyle();
  const live = (r: Range) => r.startContainer.isConnected && r.endContainer.isConnected;
  CSS.highlights.set(READ, new Highlight(...[...read].filter(live)));
  if (current && live(current)) CSS.highlights.set(CURRENT, new Highlight(current));
  else CSS.highlights.delete(CURRENT);
}

const ZERO_WIDTH = /[​-‍﻿]/;
const PUNCTUATION_EDGES = /^[\s"'(\[\u0964.,!?;:-]+|[\s"')\]\u0964.,!?;:-]+$/g;
const BLOCKS = 'p,h1,h2,h3,h4,h5,h6,li,blockquote,div,section,article,td';

/** Character normalisation shared by page text and spoken words, so they compare equal. */
function normChar(c: string): string {
  if (/\s/.test(c)) return ' ';
  if (/[“”„‟"″]/.test(c)) return '"';
  if (/[‘’‚‛'′]/.test(c)) return "'";
  if (/[–—―]/.test(c)) return '-';
  return c.toLowerCase();
}

function normWord(word: string): string {
  let out = '';
  for (const c of word) if (!ZERO_WIDTH.test(c)) out += normChar(c);
  return out.trim();
}

/** The visible text under `root` as one normalised string, plus where each char came from. */
function indexText(root: Element) {
  const chars: string[] = [];
  const origin: { node: Text; offset: number }[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) =>
      node.parentElement?.closest('[data-listen-skip], script, style')
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT,
  });
  let lastBlock: Element | null = null;
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    // Text in a new block (heading → paragraph) is separated by a space; inline pieces are not.
    const block = node.parentElement?.closest(BLOCKS) ?? null;
    if (block !== lastBlock && chars.length > 0 && chars[chars.length - 1] !== ' ') {
      chars.push(' ');
      origin.push({ node, offset: 0 });
    }
    lastBlock = block;
    const value = node.data;
    for (let i = 0; i < value.length; i++) {
      if (ZERO_WIDTH.test(value[i])) continue;
      const c = normChar(value[i]);
      if (c === ' ' && (chars.length === 0 || chars[chars.length - 1] === ' ')) continue;
      chars.push(c);
      origin.push({ node, offset: i });
    }
  }
  return { text: chars.join(''), origin };
}

/**
 * Finds each spoken word in the article and returns a Range for it (null when a word is
 * not shown on the page). `sentences` are word lists in reading order, exactly as the
 * player speaks them, so word i here is word i in the audio timing.
 */
export function mapWordsToPage(root: Element | null, sentences: string[][]): (Range | null)[] {
  const result: (Range | null)[] = [];
  if (!root || typeof document === 'undefined') {
    for (const words of sentences) for (let i = 0; i < words.length; i++) result.push(null);
    return result;
  }
  const { text, origin } = indexText(root);
  const rangeAt = (start: number, length: number) => {
    const end = start + length - 1;
    const range = document.createRange();
    range.setStart(origin[start].node, origin[start].offset);
    range.setEnd(origin[end].node, Math.min(origin[end].offset + 1, origin[end].node.data.length));
    return range;
  };

  let cursor = 0;
  for (const words of sentences) {
    const normalized = words.map(normWord);
    // Locate the sentence by its first few words: after the previous sentence, else anywhere.
    const anchor = normalized.slice(0, Math.min(3, normalized.length)).join(' ');
    let pos = anchor ? text.indexOf(anchor, cursor) : -1;
    if (pos < 0 && anchor) pos = text.indexOf(anchor);
    if (pos < 0) {
      for (let i = 0; i < words.length; i++) result.push(null);
      continue;
    }
    // Then each word in order, close to the previous one.
    for (const word of normalized) {
      let found = word;
      let at = word ? text.indexOf(word, pos) : -1;
      if (at < 0 || at - pos > 40) {
        // The script can differ in punctuation (e.g. a full stop added after the headline).
        found = word.replace(PUNCTUATION_EDGES, '');
        at = found ? text.indexOf(found, pos) : -1;
      }
      if (at < 0 || at - pos > 40) {
        result.push(null);
        continue;
      }
      result.push(rangeAt(at, found.length));
      pos = at + found.length;
    }
    cursor = pos;
  }
  return result;
}

/** Nearest ancestor that scrolls vertically (the article window), or null. */
function scrollParent(el: Element | null): HTMLElement | null {
  for (let node = el?.parentElement ?? null; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (/(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight) return node;
  }
  return null;
}

/**
 * Gently keeps the spoken word in view: scrolls only when it leaves the comfortable middle
 * band of the article window, and never while the reader is scrolling by hand.
 */
export function keepInView(range: Range | null, userScrolledAt: number): void {
  if (!range || !range.startContainer.isConnected || Date.now() - userScrolledAt < 4000) return;
  const container = scrollParent(range.startContainer.parentElement);
  const rect = range.getBoundingClientRect();
  const box = container?.getBoundingClientRect() ?? { top: 0, height: window.innerHeight };
  const relative = (rect.top - box.top) / box.height;
  if (relative > 0.15 && relative < 0.75) return;
  const delta = rect.top - (box.top + box.height * 0.35);
  if (container) container.scrollBy({ top: delta, behavior: 'smooth' });
  else window.scrollBy({ top: delta, behavior: 'smooth' });
}
