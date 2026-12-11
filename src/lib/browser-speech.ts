/**
 * Helpers for the browser's built-in text-to-speech (speechSynthesis), used when the
 * AI voice is unavailable or the reader picks "Device voice".
 */

export function isBrowserSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/** Voices load asynchronously in Chrome; wait briefly for them. */
export function loadBrowserVoices(timeoutMs = 1500): Promise<SpeechSynthesisVoice[]> {
  if (!isBrowserSpeechSupported()) return Promise.resolve([]);
  const synth = window.speechSynthesis;
  const now = synth.getVoices();
  if (now.length > 0) return Promise.resolve(now);
  return new Promise((resolve) => {
    const done = () => {
      synth.removeEventListener('voiceschanged', done);
      resolve(synth.getVoices());
    };
    synth.addEventListener('voiceschanged', done);
    setTimeout(done, timeoutMs);
  });
}

/** Best installed voice for the language: Bangla (bn-*) or English (prefers Google/US voices). */
export function pickBrowserVoice(voices: SpeechSynthesisVoice[], lang: 'bn' | 'en'): SpeechSynthesisVoice | undefined {
  if (lang === 'bn') {
    return voices.find((v) => v.lang.toLowerCase() === 'bn-bd') || voices.find((v) => v.lang.toLowerCase().startsWith('bn'));
  }
  const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  return (
    english.find((v) => /google/i.test(v.name) && /en-us/i.test(v.lang)) ||
    english.find((v) => /en-us/i.test(v.lang)) ||
    english[0]
  );
}

/**
 * Splits text into short pieces at sentence (and if needed comma) boundaries.
 * Chrome stops long utterances after ~15 s, so speech is queued piece by piece.
 */
export function splitForSpeech(text: string, maxLength = 200): string[] {
  const sentences = text
    .replace(/\s+/g, ' ')
    .split(/(?<=[।.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const pieces: string[] = [];
  for (const sentence of sentences) {
    if (sentence.length <= maxLength) {
      pieces.push(sentence);
      continue;
    }
    let current = '';
    for (const part of sentence.split(/(?<=[,;:])\s+/)) {
      if ((current + ' ' + part).trim().length > maxLength && current) {
        pieces.push(current.trim());
        current = part;
      } else {
        current = `${current} ${part}`;
      }
    }
    if (current.trim()) pieces.push(current.trim());
  }
  return pieces;
}

/** Splits text into sentences (Bangla dari and . ! ?), the same way the backend does. */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[।.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Says a short message with the device voice (e.g. "No news found"). */
export async function speakShort(text: string, lang: 'bn' | 'en'): Promise<void> {
  if (!isBrowserSpeechSupported()) return;
  const voice = pickBrowserVoice(await loadBrowserVoices(), lang);
  if (lang === 'bn' && !voice) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
  if (voice) utterance.voice = voice;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}
