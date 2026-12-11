'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Headphones, Loader2, Lock, Pause, Play, Settings2, SkipBack, SkipForward, Square } from 'lucide-react';
import { API_BASE } from '../../lib/api';
import { AI_VOICES, DEFAULT_VOICE, type ListenMode, type VoiceChoice } from '../../lib/speech-voices';
import { isBrowserSpeechSupported, loadBrowserVoices, pickBrowserVoice, splitSentences } from '../../lib/browser-speech';
import { clearReadingHighlight, keepInView, mapWordsToPage, paintReadingHighlight } from '../../lib/text-highlight';
import { useAuth } from '../../providers/auth-context';

const PREFS_KEY = 'bir_listen_prefs';
/** How many segments after the playing one are downloaded in advance. */
export const BUFFER_AHEAD = 2;
const PLAN_TIMEOUT_MS = 8_000;
/** A segment's audio, or its timing (which waits for generation to finish). */
const SEGMENT_TIMEOUT_MS = 60_000;
/** The device voice cuts off long utterances in some browsers; longer sentences are split. */
const DEVICE_PIECE_CHARS = 200;
const SPEEDS = [0.75, 1, 1.25, 1.5] as const;

interface ListenPrefs {
  voice: VoiceChoice;
  speed: number;
  mode: ListenMode;
}

const DEFAULT_PREFS: ListenPrefs = { voice: DEFAULT_VOICE, speed: 1, mode: 'full' };

function loadPrefs(): ListenPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const saved = JSON.parse(localStorage.getItem(PREFS_KEY) || '{}') as Partial<ListenPrefs> & { readMode?: ListenMode };
    const validVoice = saved.voice === 'device' || AI_VOICES.some((v) => v.id === saved.voice);
    return {
      voice: validVoice ? (saved.voice as VoiceChoice) : DEFAULT_PREFS.voice,
      speed: SPEEDS.includes(saved.speed as (typeof SPEEDS)[number]) ? (saved.speed as number) : 1,
      // Saved as `readMode`: the old `mode` field held a default of 'summary', not a choice.
      mode: saved.readMode === 'summary' ? 'summary' : 'full',
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

// ─── Reading plan and timing (shapes returned by the backend) ───────────────────────────
interface PlanSentence {
  text: string;
  words: string[];
}
interface PlanSegment {
  sentences: PlanSentence[];
}
interface SegmentTiming {
  duration: number;
  sentences: { start: number; end: number; words: [number, number][] }[];
}

/** The plan with global numbering: sentence s and word w are positions in the whole article. */
interface Reading {
  segments: PlanSegment[];
  sentences: { segment: number; local: number; firstWord: number; words: string[] }[];
  segmentFirstSentence: number[];
  segmentFirstWord: number[];
  wordSentence: number[];
  totalWords: number;
  /** True when the plan came from the server (AI audio exists for it). */
  fromServer: boolean;
  /** Server audio version, added to audio URLs so a browser never replays outdated audio. */
  version: string;
  /** Listen ticket from the plan; audio and timing URLs need it (signed-in users only). */
  ticket: string;
}

function buildReading(segments: PlanSegment[], fromServer: boolean, version = '', ticket = ''): Reading {
  const reading: Reading = {
    version,
    ticket,
    segments,
    sentences: [],
    segmentFirstSentence: [],
    segmentFirstWord: [],
    wordSentence: [],
    totalWords: 0,
    fromServer,
  };
  segments.forEach((segment, s) => {
    reading.segmentFirstSentence.push(reading.sentences.length);
    reading.segmentFirstWord.push(reading.totalWords);
    segment.sentences.forEach((sentence, local) => {
      const index = reading.sentences.length;
      reading.sentences.push({ segment: s, local, firstWord: reading.totalWords, words: sentence.words });
      for (let i = 0; i < sentence.words.length; i++) reading.wordSentence.push(index);
      reading.totalWords += sentence.words.length;
    });
  });
  return reading;
}

type Status = 'idle' | 'loading' | 'buffering' | 'playing' | 'paused';
type Engine = 'ai' | 'device';

/** One listening session. Async work from a replaced or stopped session is ignored. */
interface Session {
  reading: Reading;
  voice: VoiceChoice;
  engine: Engine;
  controller: AbortController;
  /** Downloaded segment audio (object URLs), kept only around the playing segment. */
  audio: Map<number, Promise<string>>;
  objectUrls: Map<number, string>;
  timing: Map<number, Promise<SegmentTiming | null>>;
  timingReady: Map<number, SegmentTiming>;
  /** Segment loaded in the <audio> element and whether it is the live stream. */
  segment: number;
  streamed: boolean;
  /** Bumped on every jump/segment load so a slower earlier load can't take over. */
  loadSeq: number;
  /** Bumped when the device voice restarts, so old utterance callbacks are ignored. */
  deviceSeq: number;
  /** Last word marked as spoken; -1 after a jump (next word is marked alone). */
  lastWord: number;
}

/** fetch with a timeout and one retry for network errors / server errors (not 503 quota). */
async function fetchWithRetry(url: string, signal: AbortSignal): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.any([signal, AbortSignal.timeout(SEGMENT_TIMEOUT_MS)]) });
      if (res.ok || res.status === 503 || res.status < 500 || attempt > 0) return res;
    } catch (err) {
      if (signal.aborted || attempt > 0) throw err;
    }
    await new Promise((r) => setTimeout(r, 800));
  }
}

/** Keeps memory small: drops downloaded audio far behind or ahead of segment `index`. */
function releaseAround(session: Session, index: number): void {
  for (const [i, url] of session.objectUrls) {
    if (i < index - 1 || i > index + BUFFER_AHEAD) {
      URL.revokeObjectURL(url);
      session.objectUrls.delete(i);
      session.audio.delete(i);
    }
  }
}

interface ArticleListenPlayerProps {
  articleId: string;
  /** Language the article is shown in; it is read in the same language. */
  lang: 'bn' | 'en';
  /** Displayed text, read by the device voice if the server has no script for it. */
  title: string;
  summary: string;
  content: string;
  /** False while the article text is still loading or being translated. */
  ready: boolean;
  /**
   * Set when the article was opened from voice-search results: reading starts once for
   * each new token. Normal browsing passes null and the reader presses play.
   */
  autoPlayToken?: number | null;
}

/**
 * "Listen to this article", like a video player:
 *  - The first segment (the headline) streams from the server while Gemini is still
 *    generating it, so sound starts in about a second; later segments are generated and
 *    downloaded ahead of time (BUFFER_AHEAD) while earlier ones play.
 *  - Every spoken word is highlighted in the article as it is spoken, from word timings
 *    the server derives from the audio (or the browser voice's own word events).
 *  - Previous/next sentence jump using those timings.
 *  - If the AI voice fails at any point, the browser's voice continues from that sentence.
 */
export function ArticleListenPlayer({
  articleId,
  lang,
  title,
  summary,
  content,
  ready,
  autoPlayToken = null,
}: ArticleListenPlayerProps) {
  const { user, isLoading: authLoading } = useAuth();
  const signedIn = !!user;
  const [prefs, setPrefs] = useState<ListenPrefs>(loadPrefs);
  const [status, setStatus] = useState<Status>('idle');
  const [engine, setEngine] = useState<Engine | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [currentWord, setCurrentWord] = useState(-1);
  /** Snapshot of the spoken words, for rendering the caption. */
  const [readWords, setReadWords] = useState<ReadonlySet<number>>(() => new Set());
  const [buffered, setBuffered] = useState(0);
  const [reading, setReading] = useState<Reading | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const sessionRef = useRef<Session | null>(null);
  const prefsRef = useRef(prefs);
  const textRef = useRef({ title, summary, content });
  /** Words spoken in this session (kept through pause, jumps and voice changes). */
  const readWordsRef = useRef(new Set<number>());
  const wordRangesRef = useRef<(Range | null)[]>([]);
  const userScrolledAtRef = useRef(0);
  const lastScrollRef = useRef(0);
  const autoPlayedRef = useRef<number | null>(null);
  const tickTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    textRef.current = { title, summary, content };
  }, [title, summary, content]);

  useEffect(() => {
    try {
      const { mode, ...rest } = prefs;
      localStorage.setItem(PREFS_KEY, JSON.stringify({ ...rest, readMode: mode }));
    } catch {
      // storage full or blocked: preferences just won't persist
    }
  }, [prefs]);

  // Don't fight the reader: no auto-scroll for a few seconds after they scroll themselves.
  useEffect(() => {
    const mark = () => {
      userScrolledAtRef.current = Date.now();
    };
    window.addEventListener('wheel', mark, { passive: true });
    window.addEventListener('touchmove', mark, { passive: true });
    return () => {
      window.removeEventListener('wheel', mark);
      window.removeEventListener('touchmove', mark);
    };
  }, []);

  /** Redraws the in-article highlight (all spoken words + the current word). */
  const paint = useCallback((word: number) => {
    const ranges = wordRangesRef.current;
    // The article may have re-rendered (e.g. translation finished): find the words again.
    if (ranges.some((r) => r && !r.startContainer.isConnected)) {
      const session = sessionRef.current;
      if (session) {
        wordRangesRef.current = mapWordsToPage(
          containerRef.current?.closest('[data-listen-root]') ?? null,
          session.reading.sentences.map((s) => s.words),
        );
      }
    }
    const current = wordRangesRef.current;
    const read: Range[] = [];
    for (const w of readWordsRef.current) {
      const range = current[w];
      if (range) read.push(range);
    }
    const now = word >= 0 ? current[word] ?? null : null;
    paintReadingHighlight(read, now);
    if (now && Date.now() - lastScrollRef.current > 800) {
      lastScrollRef.current = Date.now();
      keepInView(now, userScrolledAtRef.current);
    }
  }, []);

  /**
   * Marks word `word` as being spoken. When playback moves on normally, the words in between
   * are marked too (a frame can skip a short word); after a jump only this word is marked.
   */
  const markWord = useCallback(
    (session: Session, word: number) => {
      if (sessionRef.current !== session || word === session.lastWord) return;
      const read = readWordsRef.current;
      if (session.lastWord >= 0 && word > session.lastWord && word - session.lastWord <= 8) {
        for (let w = session.lastWord + 1; w <= word; w++) read.add(w);
      } else {
        read.add(word);
      }
      session.lastWord = word;
      setCurrentWord(word);
      setReadWords(new Set(read));
      paint(word);
    },
    [paint],
  );

  const stopTicking = () => {
    if (tickTimerRef.current !== null) clearInterval(tickTimerRef.current);
    tickTimerRef.current = null;
  };

  /** Ends the session and clears everything it showed. */
  const stop = useCallback(() => {
    const session = sessionRef.current;
    sessionRef.current = null;
    stopTicking();
    if (session) {
      session.controller.abort();
      session.objectUrls.forEach((url) => URL.revokeObjectURL(url));
    }
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    if (isBrowserSpeechSupported()) window.speechSynthesis.cancel();
    readWordsRef.current = new Set();
    clearReadingHighlight();
    setReading(null);
    setCurrentWord(-1);
    setReadWords(new Set());
    setBuffered(0);
    setStatus('idle');
    setEngine(null);
    setNotice(null);
  }, []);

  /** Reached the end: keep the highlighted article, drop the "current word". */
  const finish = useCallback(
    (session: Session) => {
      if (sessionRef.current !== session) return;
      stopTicking();
      session.controller.abort();
      setStatus('idle');
      setCurrentWord(-1);
      paint(-1);
    },
    [paint],
  );

  // ─── Network ────────────────────────────────────────────────────────────────────────
  const speechUrl = useCallback(
    (index: number, voice: VoiceChoice, suffix = '') => {
      const params = new URLSearchParams({ voice, lang, mode: prefsRef.current.mode });
      const { version, ticket } = sessionRef.current?.reading ?? {};
      if (version) params.set('v', version);
      if (ticket) params.set('t', ticket);
      return `${API_BASE}/articles/${articleId}/speech/${index}${suffix}?${params}`;
    },
    [articleId, lang],
  );

  /** Recomputes the light "buffered" part of the progress bar. */
  const updateBuffered = useCallback((session: Session) => {
    if (sessionRef.current !== session) return;
    const { reading: r } = session;
    let s = 0;
    while (s < r.segments.length && session.timingReady.has(s)) s++;
    setBuffered(s >= r.segments.length ? 1 : r.segmentFirstWord[s] / Math.max(r.totalWords, 1));
  }, []);

  const loadTiming = useCallback(
    (session: Session, index: number): Promise<SegmentTiming | null> => {
      const existing = session.timing.get(index);
      if (existing) return existing;
      const job = fetchWithRetry(speechUrl(index, session.voice, '/timing'), session.controller.signal)
        .then(async (res) => {
          if (!res.ok) return null;
          const timing = (await res.json()) as SegmentTiming;
          session.timingReady.set(index, timing);
          updateBuffered(session);
          return timing;
        })
        .catch(() => null);
      session.timing.set(index, job);
      return job;
    },
    [speechUrl, updateBuffered],
  );

  /** Downloads a whole segment in advance (for gap-free playback later). */
  const prefetchAudio = useCallback(
    (session: Session, index: number): Promise<string> => {
      const existing = session.audio.get(index);
      if (existing) return existing;
      const job = fetchWithRetry(speechUrl(index, session.voice), session.controller.signal).then(async (res) => {
        if (!res.ok) {
          const body = await res.json().catch(() => null);
          throw new Error(body?.code || `HTTP ${res.status}`);
        }
        const url = URL.createObjectURL(await res.blob());
        session.objectUrls.set(index, url);
        return url;
      });
      job.catch(() => undefined); // handled when the segment is played
      session.audio.set(index, job);
      return job;
    },
    [speechUrl],
  );

  // ─── Device voice (browser speechSynthesis): exact word events from the engine ───────
  const speakWithDevice = useCallback(
    async (session: Session, fromSentence: number, reason?: string) => {
      if (sessionRef.current !== session) return;
      stopTicking();
      session.engine = 'device';
      session.controller.abort(); // AI downloads are no longer needed
      audioRef.current?.pause();
      setEngine('device');
      if (reason) setNotice(reason);
      if (!isBrowserSpeechSupported()) {
        setNotice(`${reason ? `${reason} ` : ''}This browser can't read aloud.`);
        setStatus('idle');
        return;
      }
      const seq = ++session.deviceSeq;
      const voices = await loadBrowserVoices();
      if (sessionRef.current !== session || seq !== session.deviceSeq) return;
      const voice = pickBrowserVoice(voices, lang);
      if (lang === 'bn' && !voice) {
        setNotice(`${reason ? `${reason} ` : ''}This device has no Bangla voice installed. Switch to English articles to listen.`);
        setStatus('idle');
        return;
      }

      // Utterances: one per sentence, long sentences split between words.
      const { reading: r } = session;
      const pieces: { text: string; words: number[]; offsets: number[] }[] = [];
      for (let s = fromSentence; s < r.sentences.length; s++) {
        const sentence = r.sentences[s];
        let piece = { text: '', words: [] as number[], offsets: [] as number[] };
        sentence.words.forEach((word, i) => {
          if (piece.text && piece.text.length + word.length + 1 > DEVICE_PIECE_CHARS) {
            pieces.push(piece);
            piece = { text: '', words: [], offsets: [] };
          }
          if (piece.text) piece.text += ' ';
          piece.offsets.push(piece.text.length);
          piece.words.push(sentence.firstWord + i);
          piece.text += word;
        });
        if (piece.words.length) pieces.push(piece);
      }

      const synth = window.speechSynthesis;
      synth.cancel();
      session.lastWord = -1;
      setStatus('playing');
      setBuffered(1);
      let index = 0;
      const speakNext = () => {
        if (sessionRef.current !== session || seq !== session.deviceSeq) return;
        if (index >= pieces.length) return finish(session);
        const piece = pieces[index];
        const utterance = new SpeechSynthesisUtterance(piece.text);
        utterance.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
        if (voice) utterance.voice = voice;
        utterance.rate = prefsRef.current.speed;
        const stale = () => sessionRef.current !== session || seq !== session.deviceSeq;
        utterance.onstart = () => {
          if (!stale()) markWord(session, piece.words[0]);
        };
        utterance.onboundary = (e) => {
          if (stale() || e.name !== 'word') return;
          let k = 0;
          while (k + 1 < piece.offsets.length && piece.offsets[k + 1] <= e.charIndex) k++;
          markWord(session, piece.words[k]);
        };
        utterance.onend = () => {
          if (stale()) return;
          // Voices that send no word events still advance per piece.
          markWord(session, piece.words[piece.words.length - 1]);
          index += 1;
          speakNext();
        };
        utterance.onerror = (e) => {
          if (stale() || e.error === 'interrupted' || e.error === 'canceled') return;
          setNotice('The device voice stopped unexpectedly.');
          setStatus('idle');
        };
        synth.speak(utterance);
      };
      speakNext();
    },
    [lang, finish, markWord],
  );

  // ─── AI voice: segment audio + word timing ───────────────────────────────────────────
  /** Reads the audio clock and marks the word being spoken there. False = stop following. */
  const followAudio = useCallback((): boolean => {
    const session = sessionRef.current;
    const audio = audioRef.current;
    if (!session || !audio || session.engine !== 'ai' || audio.paused) return false;
    const timing = session.timingReady.get(session.segment);
    if (timing) {
      const t = audio.currentTime;
      const firstSentence = session.reading.segmentFirstSentence[session.segment];
      let found = -1;
      timing.sentences.forEach((sentence, local) => {
        const global = session.reading.sentences[firstSentence + local];
        if (!global) return;
        sentence.words.forEach(([start], i) => {
          if (start <= t + 0.03) found = global.firstWord + i;
        });
      });
      if (found >= 0) markWord(session, found);
    }
    return true;
  }, [markWord]);

  /**
   * Follows the audio every 40 ms. The position always comes from the audio clock and the
   * word timings; the interval only decides how often it is read. (Animation frames would
   * stall in a background tab while the audio keeps playing.)
   */
  const startTicking = useCallback(() => {
    if (tickTimerRef.current !== null) return;
    tickTimerRef.current = setInterval(() => {
      if (!followAudio() && tickTimerRef.current !== null) {
        clearInterval(tickTimerRef.current);
        tickTimerRef.current = null;
      }
    }, 40);
  }, [followAudio]);

  /**
   * Plays segment `index` from sentence `fromSentence` (global; null = its start). Uses the
   * downloaded audio if there is any, otherwise the live stream from the server.
   */
  const playSegment = useCallback(
    async (session: Session, index: number, fromSentence: number | null) => {
      if (sessionRef.current !== session) return;
      const { reading: r } = session;
      if (index >= r.segments.length) return finish(session);
      const seq = ++session.loadSeq;
      const current = () => sessionRef.current === session && seq === session.loadSeq && session.engine === 'ai';
      const audio = audioRef.current;
      if (!audio) return;

      const timingJob = loadTiming(session, index);
      let src: string;
      if (session.audio.has(index)) {
        setStatus((s) => (s === 'loading' ? s : 'buffering'));
        try {
          src = await session.audio.get(index)!;
        } catch {
          if (!current()) return;
          return speakWithDevice(
            session,
            fromSentence ?? r.segmentFirstSentence[index],
            'The AI voice is unavailable right now, so your device voice is reading instead.',
          );
        }
      } else {
        src = speechUrl(index, session.voice); // live stream: starts with Gemini's first audio
      }
      if (!current()) return;

      // Jumping into the middle of a segment needs its timing to find the sentence start.
      let offset = 0;
      const local = fromSentence !== null ? r.sentences[fromSentence].local : 0;
      if (local > 0) {
        setStatus('buffering');
        const timing = await timingJob;
        if (!current()) return;
        offset = timing?.sentences[local]?.start ?? 0;
      }

      session.segment = index;
      session.streamed = !session.audio.has(index);
      session.lastWord = -1;
      audio.src = src;
      audio.playbackRate = prefsRef.current.speed;
      if (offset > 0) {
        await new Promise<void>((resolve) => {
          if (audio.readyState >= 1) resolve();
          else audio.addEventListener('loadedmetadata', () => resolve(), { once: true });
        });
        if (!current()) return;
        audio.currentTime = offset;
      }
      setEngine('ai');
      try {
        await audio.play();
      } catch (err) {
        if (!current()) return;
        if ((err as DOMException)?.name === 'NotAllowedError') {
          setStatus('paused');
          setNotice('Press play to listen.');
          return;
        }
        if ((err as DOMException)?.name === 'AbortError') return; // replaced by a newer load
        return speakWithDevice(
          session,
          fromSentence ?? r.segmentFirstSentence[index],
          'The AI voice could not play, so your device voice is reading instead.',
        );
      }
      if (!current()) return;
      setStatus('playing');
      startTicking();

      // Buffer ahead, nearest first, and free audio we no longer need.
      for (let next = index + 1; next <= index + BUFFER_AHEAD && next < r.segments.length; next++) {
        void prefetchAudio(session, next);
        void loadTiming(session, next);
      }
      releaseAround(session, index);
    },
    [finish, loadTiming, prefetchAudio, speakWithDevice, speechUrl, startTicking],
  );

  // ─── Session control ────────────────────────────────────────────────────────────────
  /** Gets the sentences and words to read: from the server, else from the displayed text. */
  const loadReading = useCallback(
    async (signal: AbortSignal): Promise<Reading | 'signin' | null> => {
      const { mode } = prefsRef.current;
      try {
        const params = new URLSearchParams({ lang, mode });
        const token = localStorage.getItem('bir_token');
        const res = await fetch(`${API_BASE}/articles/${articleId}/speech/plan?${params}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          signal: AbortSignal.any([signal, AbortSignal.timeout(PLAN_TIMEOUT_MS)]),
        });
        // Listening is for signed-in users: no device-voice fallback for guests either.
        if (res.status === 401) return 'signin';
        if (res.ok) {
          const body = (await res.json()) as { segments?: PlanSegment[]; version?: string; ticket?: string };
          if (body.segments?.length) {
            return buildReading(body.segments, true, body.version ?? '', body.ticket ?? '');
          }
        }
      } catch {
        if (signal.aborted) return null;
      }
      const { title: t, summary: s, content: c } = textRef.current;
      const body = mode === 'full' ? c || s : s;
      const sentences = splitSentences(body && body !== t ? `${t}\n${body}` : t).map((text) => ({
        text,
        words: text.split(/\s+/).filter(Boolean),
      }));
      return sentences.length ? buildReading([{ sentences }], false) : buildReading([], false);
    },
    [articleId, lang],
  );

  /**
   * Starts a new session from sentence `fromSentence`. `keepRead` keeps the words already
   * highlighted (used when only the voice changes).
   */
  const start = useCallback(
    async (fromSentence = 0, keepRead = false) => {
      const kept = keepRead ? readWordsRef.current : new Set<number>();
      const previous = sessionRef.current?.reading;
      stop();
      readWordsRef.current = kept;
      const controller = new AbortController();
      const voice = prefsRef.current.voice;
      setStatus('loading');

      const r = keepRead && previous ? previous : await loadReading(controller.signal);
      if (controller.signal.aborted || !r) return;
      if (r === 'signin') {
        setNotice('Your session has expired. Sign in again to listen.');
        setStatus('idle');
        return;
      }
      if (r.totalWords === 0) {
        setNotice('There is no text to read yet.');
        setStatus('idle');
        return;
      }
      const session: Session = {
        reading: r,
        voice,
        engine: voice === 'device' || !r.fromServer ? 'device' : 'ai',
        controller,
        audio: new Map(),
        objectUrls: new Map(),
        timing: new Map(),
        timingReady: new Map(),
        segment: 0,
        streamed: false,
        loadSeq: 0,
        deviceSeq: 0,
        lastWord: -1,
      };
      sessionRef.current = session;
      setReading(r);
      setReadWords(new Set(kept));
      wordRangesRef.current = mapWordsToPage(
        containerRef.current?.closest('[data-listen-root]') ?? null,
        r.sentences.map((s) => s.words),
      );
      paint(-1);

      const target = Math.min(fromSentence, r.sentences.length - 1);
      if (session.engine === 'device') {
        await speakWithDevice(
          session,
          target,
          voice !== 'device' ? 'The AI voice is unavailable for this article, so your device voice is reading.' : undefined,
        );
      } else {
        // Prefetch the next segment right away: segment 0 (the headline) is short.
        if (r.segments.length > 1 && target === 0) {
          void prefetchAudio(session, 1);
          void loadTiming(session, 1);
        }
        await playSegment(session, r.sentences[target].segment, target);
      }
    },
    [stop, loadReading, paint, speakWithDevice, prefetchAudio, loadTiming, playSegment],
  );

  const currentSentence = (): number => {
    const session = sessionRef.current;
    if (!session) return 0;
    const word = session.lastWord >= 0 ? session.lastWord : currentWord;
    if (word >= 0) return session.reading.wordSentence[word] ?? 0;
    return session.reading.segmentFirstSentence[session.segment] ?? 0;
  };

  /** Jumps to the start of sentence `target` and plays from there. */
  const jumpTo = (target: number) => {
    const session = sessionRef.current;
    if (!session) return;
    const r = session.reading;
    if (target < 0 || target >= r.sentences.length) return;
    setNotice(null);
    if (session.engine === 'device') {
      void speakWithDevice(session, target);
      return;
    }
    const sentence = r.sentences[target];
    const timing = session.timingReady.get(sentence.segment);
    const audio = audioRef.current;
    if (audio && sentence.segment === session.segment && timing && audio.src) {
      // Same segment and its timing is known: just move the playhead.
      session.loadSeq++;
      session.lastWord = -1;
      audio.currentTime = timing.sentences[sentence.local]?.start ?? 0;
      markWord(session, sentence.firstWord);
      if (audio.paused) {
        void audio.play().then(() => {
          setStatus('playing');
          startTicking();
        });
      }
      return;
    }
    void playSegment(session, sentence.segment, target);
  };

  const pause = () => {
    const session = sessionRef.current;
    if (!session) return;
    if (session.engine === 'ai') audioRef.current?.pause();
    else if (isBrowserSpeechSupported()) window.speechSynthesis.pause();
    stopTicking();
    setStatus('paused');
  };

  const resume = () => {
    const session = sessionRef.current;
    if (!session) return void start();
    setNotice(null);
    if (session.engine === 'ai' && audioRef.current?.src) {
      audioRef.current
        .play()
        .then(() => {
          if (sessionRef.current !== session) return;
          setStatus('playing');
          startTicking();
        })
        .catch(() => setNotice('Your browser blocked playback. Press play again.'));
    } else if (session.engine === 'device' && isBrowserSpeechSupported()) {
      window.speechSynthesis.resume();
      setStatus('playing');
    } else {
      void start(currentSentence());
    }
  };

  const updatePrefs = (patch: Partial<ListenPrefs>) => {
    const next = { ...prefsRef.current, ...patch };
    prefsRef.current = next;
    setPrefs(next);
    if (patch.speed !== undefined && audioRef.current) audioRef.current.playbackRate = patch.speed;
    if (!sessionRef.current) return;
    // New voice: continue from the current sentence. New mode: different text, start over.
    if (patch.voice !== undefined) void start(currentSentence(), true);
    else if (patch.mode !== undefined) void start(0);
  };

  // Stop when the article or its language changes, when the window closes, and on sign-out.
  useEffect(() => stop, [articleId, lang, signedIn, stop]);

  // Auto-play only for articles opened from voice-search results: once per open.
  useEffect(() => {
    if (!ready || !signedIn || autoPlayToken === null || autoPlayedRef.current === autoPlayToken) return;
    // Marked inside the timer so React's dev double-mount (which clears it) still plays once.
    const timer = setTimeout(() => {
      autoPlayedRef.current = autoPlayToken;
      void start(0);
    }, 0);
    return () => clearTimeout(timer);
  }, [ready, signedIn, autoPlayToken, start]);

  // ─── View ───────────────────────────────────────────────────────────────────────────
  const voiceInfo = AI_VOICES.find((v) => v.id === prefs.voice);
  const statusLine =
    status === 'loading'
      ? 'Starting...'
      : status === 'buffering'
        ? 'Buffering...'
        : engine === 'device'
          ? 'Device voice'
          : engine === 'ai'
            ? `AI voice · ${prefs.voice}`
            : prefs.voice === 'device'
              ? 'Device voice'
              : `AI voice · ${voiceInfo?.id} (${voiceInfo?.gender})`;

  const total = reading?.totalWords ?? 0;
  const progress = total ? (currentWord >= 0 ? (currentWord + 1) / total : readWords.size ? 1 : 0) : 0;
  const sentenceIndex = reading && currentWord >= 0 ? reading.wordSentence[currentWord] : -1;
  const captionSentence = reading && sentenceIndex >= 0 ? reading.sentences[sentenceIndex] : null;
  const active = status !== 'idle' && reading !== null;
  const canPrev = active && sentenceIndex > 0;
  const canNext = active && reading !== null && sentenceIndex < reading.sentences.length - 1;

  const navButton =
    'p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-emerald-100 disabled:opacity-35 disabled:hover:bg-transparent disabled:cursor-not-allowed cursor-pointer';

  if (!signedIn) {
    if (authLoading) return null;
    const back = `/?article=${encodeURIComponent(articleId)}`;
    return (
      <div data-listen-skip className="mb-5 flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3">
        <div className="w-10 h-10 shrink-0 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
          <Lock className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-slate-800">Listen to this article</div>
          <div className="text-xs text-slate-500">Voice reading is available to registered users.</div>
        </div>
        <Link
          href={`/login?redirect=${encodeURIComponent(back)}`}
          className="shrink-0 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
        >
          Sign in
        </Link>
        <Link
          href={`/register?redirect=${encodeURIComponent(back)}`}
          className="shrink-0 rounded-lg px-2 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
        >
          Register
        </Link>
      </div>
    );
  }

  return (
    <div ref={containerRef} data-listen-skip className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-3">
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={() => jumpTo(sentenceIndex - 1)}
          disabled={!canPrev}
          className={navButton}
          aria-label="Previous sentence"
          title="Previous sentence"
        >
          <SkipBack className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => (status === 'playing' ? pause() : status === 'paused' ? resume() : void start(0))}
          disabled={!ready || status === 'loading'}
          className="relative w-10 h-10 shrink-0 rounded-full bg-emerald-700 text-white flex items-center justify-center shadow-sm hover:bg-emerald-800 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          aria-label={status === 'playing' ? 'Pause reading' : 'Listen to this article'}
        >
          {status === 'loading' ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : status === 'playing' ? (
            <Pause className="w-4 h-4" />
          ) : status === 'buffering' ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Play className="w-4 h-4 ml-0.5" />
          )}
        </button>
        <button
          type="button"
          onClick={() => jumpTo(sentenceIndex + 1)}
          disabled={!canNext}
          className={navButton}
          aria-label="Next sentence"
          title="Next sentence"
        >
          <SkipForward className="w-4 h-4" />
        </button>

        <div className="flex-1 min-w-0 ml-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
            <Headphones className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span className="truncate">Listen to this article</span>
            <span className="font-normal text-slate-500 truncate">· {statusLine}</span>
          </div>
          {/* Played (dark) and buffered (light) parts, like a video player. */}
          <div className="relative mt-1.5 h-1.5 rounded-full bg-emerald-100 overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 bg-emerald-300 transition-[width] duration-500"
              style={{ width: `${Math.round(Math.max(buffered, progress) * 100)}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 bg-emerald-600 transition-[width] duration-200"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
        </div>

        {status !== 'idle' && (
          <button type="button" onClick={stop} className={navButton} aria-label="Stop reading" title="Stop">
            <Square className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setShowSettings((v) => !v)}
          className={`p-2 rounded-lg cursor-pointer ${showSettings ? 'bg-emerald-100 text-emerald-800' : 'text-slate-500 hover:text-slate-800 hover:bg-emerald-100'}`}
          aria-label="Voice settings"
          aria-expanded={showSettings}
        >
          <Settings2 className="w-4 h-4" />
        </button>
      </div>

      {/* The sentence being read, with its spoken words highlighted (also works if the page match fails). */}
      {captionSentence && (
        <p className="mt-2 text-[13px] leading-relaxed text-slate-700" aria-live="off">
          {captionSentence.words.map((word, i) => {
            const w = captionSentence.firstWord + i;
            const cls =
              w === currentWord
                ? 'bg-emerald-300 text-emerald-950 rounded px-0.5'
                : readWords.has(w)
                  ? 'bg-emerald-100 text-emerald-900'
                  : '';
            return (
              <React.Fragment key={w}>
                <span className={cls}>{word}</span>{' '}
              </React.Fragment>
            );
          })}
        </p>
      )}
      {notice && <p className="mt-2 text-[11px] text-amber-700">{notice}</p>}

      {showSettings && (
        <div className="mt-3 pt-3 border-t border-emerald-200 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <label className="flex flex-col gap-1">
            <span className="font-semibold text-slate-600">Voice</span>
            <select
              value={prefs.voice}
              onChange={(e) => updatePrefs({ voice: e.target.value as VoiceChoice })}
              className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800"
            >
              <optgroup label="AI voices (natural)">
                {AI_VOICES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.id} · {v.gender}, {v.tone}
                  </option>
                ))}
              </optgroup>
              <option value="device">Device voice (built-in)</option>
            </select>
          </label>

          <div className="flex flex-col gap-1">
            <span className="font-semibold text-slate-600">Read</span>
            <div className="flex rounded-lg border border-slate-200 bg-white overflow-hidden">
              {(['full', 'summary'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => updatePrefs({ mode: m })}
                  className={`flex-1 px-2 py-1.5 cursor-pointer ${prefs.mode === m ? 'bg-emerald-700 text-white font-semibold' : 'text-slate-700 hover:bg-slate-50'}`}
                  aria-pressed={prefs.mode === m}
                >
                  {m === 'summary' ? 'Summary' : 'Full article'}
                </button>
              ))}
            </div>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-semibold text-slate-600">Speed</span>
            <select
              value={prefs.speed}
              onChange={(e) => updatePrefs({ speed: Number(e.target.value) })}
              className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800"
            >
              {SPEEDS.map((s) => (
                <option key={s} value={s}>
                  {s}×
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      <audio
        ref={audioRef}
        hidden
        preload="auto"
        onWaiting={() => {
          if (sessionRef.current?.engine === 'ai' && !audioRef.current?.paused) setStatus('buffering');
        }}
        onPlaying={() => {
          if (sessionRef.current?.engine === 'ai') {
            setStatus('playing');
            startTicking();
          }
        }}
        onEnded={() => {
          const session = sessionRef.current;
          if (!session || session.engine !== 'ai') return;
          // The segment's last words can end between two clock reads: they were spoken.
          const r = session.reading;
          const lastOfSegment =
            (r.segmentFirstWord[session.segment + 1] ?? r.totalWords) - 1;
          if (session.lastWord >= 0 && session.lastWord < lastOfSegment) markWord(session, lastOfSegment);
          void playSegment(session, session.segment + 1, null);
        }}
        onError={() => {
          const session = sessionRef.current;
          const audio = audioRef.current;
          if (!session || session.engine !== 'ai' || !audio?.getAttribute('src')) return;
          const from = currentSentence();
          if (session.streamed) {
            // The live stream failed (e.g. browser can't stream WAV): try the downloaded file.
            session.streamed = false;
            void prefetchAudio(session, session.segment)
              .then(() => playSegment(session, session.segment, from))
              .catch(() =>
                speakWithDevice(session, from, 'The AI voice is unavailable right now, so your device voice is reading instead.'),
              );
            return;
          }
          void speakWithDevice(session, from, 'The AI voice stopped, so your device voice continues from here.');
        }}
      />
    </div>
  );
}
