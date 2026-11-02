/**
 * Utility functions for clean text extraction, HTML entity decoding,
 * and editorial paragraph formatting for Bengali and English news articles.
 */

export function stripExcerptEllipsis(str: string | null | undefined): string {
  if (!str) return '';
  return str
    .replace(/\s*\[\s*(?:…|\.{2,}|&hellip;|&#8230;?)\s*\]/gi, '')
    .replace(/\s*\[…\]/gi, '')
    .replace(/\s*\[\.\.\.\]/gi, '')
    .replace(/\s*(?:…|\.{3,})\s*$/g, '')
    .trim();
}

export function decodeHtmlEntities(str: string | null | undefined): string {
  if (!str) return '';
  const decoded = str
    .replace(/&lsquo;/g, '‘')
    .replace(/&rsquo;/g, '’')
    .replace(/&ldquo;/g, '“')
    .replace(/&rdquo;/g, '”')
    .replace(/&sbquo;/g, '‚')
    .replace(/&bdquo;/g, '„')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#039;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&hellip;/g, '...')
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&#8216;/g, '‘')
    .replace(/&#8217;/g, '’')
    .replace(/&#8220;/g, '“')
    .replace(/&#8221;/g, '”')
    .replace(/&#8211;/g, '–')
    .replace(/&#8212;/g, '—')
    .replace(/&#8230;/g, '...')
    .replace(/&#(\d+);/g, (_, dec) => {
      try {
        return String.fromCharCode(parseInt(dec, 10));
      } catch {
        return '';
      }
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      try {
        return String.fromCharCode(parseInt(hex, 16));
      } catch {
        return '';
      }
    });

  return stripExcerptEllipsis(decoded);
}

export function cleanArticleLeadingAndTrailing(text: string, title?: string): string {
  let cleaned = stripExcerptEllipsis(text.trim());
  if (title) {
    const cleanTitle = title.trim();
    if (cleaned.startsWith(cleanTitle)) {
      cleaned = cleaned.slice(cleanTitle.length).trim();
      cleaned = cleaned.replace(
        /^[\s,–—\-|]*(বিনোদন|অনলাইন|আন্তর্জাতিক|জাতীয়|ডেস্ক|প্রতিবেদক)[\s\S]*?\d{4}-\d{2}-\d{2}\s*/i,
        '',
      );
    }
  }
  // Strip trailing publisher / wire attribution scrap
  cleaned = cleaned.replace(/\s*(সূত্র:[\s\S]*?$|©[\s\S]*?$)/i, '');
  return stripExcerptEllipsis(cleaned);
}

export function formatArticleParagraphs(
  rawText: string,
  title?: string,
  summary?: string,
): string[] {
  if (!rawText) {
    return summary ? [decodeHtmlEntities(summary)] : [];
  }

  const decoded = decodeHtmlEntities(rawText);
  const cleaned = cleanArticleLeadingAndTrailing(decoded, title);

  // 1. If text has double or single newlines, try splitting on them
  let paragraphs = cleaned.split(/\n\s*\n/).map((p) => stripExcerptEllipsis(p.trim())).filter(Boolean);
  if (paragraphs.length <= 1 && cleaned.includes('\n')) {
    paragraphs = cleaned.split(/\n+/).map((p) => stripExcerptEllipsis(p.trim())).filter(Boolean);
  }

  // 2. Filter out raw JSON-LD or publisher boilerplate
  const filtered = paragraphs.filter((p) => {
    if (!p || p.length < 20) return false;
    if (
      p.startsWith('{') ||
      p.includes('@context') ||
      p.includes('schema.org') ||
      p.includes('"@type"') ||
      p.includes('itemListElement')
    ) {
      return false;
    }
    if (
      p.includes('গুগল পছন্দে যুক্ত করুন') ||
      p.includes('আরও পড়ুন') ||
      p.includes('এই মুহূর্তে পাঠকপ্রিয়') ||
      p.includes('পরবর্তী সংবাদ প্রস্তুত হচ্ছে') ||
      p.includes('ইমপ্রেস টেলিফিল্ম') ||
      p.includes('সর্বস্বত্ব সংরক্ষিত') ||
      p.includes('লাইভ টিভি') ||
      p.includes('খুঁজুন অনুসরণ করুন') ||
      p.includes('রেডিও ভূমি') ||
      p.includes('আইস্ক্রিন') ||
      p.includes('channeli.tv') ||
      p.includes('channelionline') ||
      (p.includes('রাজনীতি') && p.includes('অর্থনীতি') && p.includes('খেলা')) ||
      p.includes('All rights reserved') ||
      p.includes('developed by')
    ) {
      return false;
    }
    return true;
  });

  // 3. If after filtering we have only 1 large paragraph (> 250 chars) with no natural breaks,
  // split into balanced paragraphs by sentence boundaries
  if (filtered.length <= 1) {
    const textToBreak = filtered.length === 1 ? filtered[0] : cleaned;
    if (textToBreak.length > 250) {
      const rawSentences = textToBreak.match(/[^।!?.\n]+[।!?.]*["'”’]?/g) || [textToBreak];
      const grouped: string[] = [];
      let current: string[] = [];
      let charCount = 0;
      let inQuote = false;

      for (const rawS of rawSentences) {
        const s = rawS.trim();
        if (!s) continue;

        current.push(s);
        charCount += s.length;

        const opens = (s.match(/[‘“]/g) || []).length;
        const closes = (s.match(/[’”]/g) || []).length;
        if (opens > closes) inQuote = true;
        if (closes > opens) inQuote = false;

        if (!inQuote && (charCount >= 250 || current.length >= 3)) {
          grouped.push(current.join(' '));
          current = [];
          charCount = 0;
        }
      }

      if (current.length > 0) {
        if (grouped.length > 0 && current.join(' ').length < 120) {
          grouped[grouped.length - 1] += ' ' + current.join(' ');
        } else {
          grouped.push(current.join(' '));
        }
      }

      if (grouped.length > 1) {
        return grouped;
      }
    }
  }

  if (filtered.length === 0 && summary) {
    return [decodeHtmlEntities(summary)];
  }

  const finalParagraphs = filtered.length > 0 ? filtered : [cleaned];
  return finalParagraphs.map((p) => stripExcerptEllipsis(p)).filter(Boolean);
}
