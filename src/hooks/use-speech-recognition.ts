import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';

/** Minimal typing for the Web Speech API (not in TypeScript's DOM types). */
interface RecognitionResultEvent {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
}
interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((e: RecognitionResultEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type RecognitionCtor = new () => Recognition;

function getRecognitionCtor(): RecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

const noopSubscribe = () => () => {};

const ERROR_MESSAGES: Record<string, string> = {
  'not-allowed': 'Microphone access is blocked. Allow it in your browser to search by voice.',
  'service-not-allowed': 'Microphone access is blocked. Allow it in your browser to search by voice.',
  'no-speech': "Didn't hear anything. Tap the mic and try again.",
  'audio-capture': 'No microphone found.',
  network: 'Voice recognition needs an internet connection.',
};

/**
 * Speech-to-text with the browser's built-in recognition (Chrome, Edge, Safari).
 * `onFinal` receives the transcript when the user stops speaking.
 */
export function useSpeechRecognition({ lang, onFinal }: { lang: 'bn' | 'en'; onFinal: (text: string) => void }) {
  // Same value on server and first client render (false), so no hydration mismatch.
  const supported = useSyncExternalStore(noopSubscribe, () => Boolean(getRecognitionCtor()), () => false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<Recognition | null>(null);
  const onFinalRef = useRef(onFinal);

  useEffect(() => {
    onFinalRef.current = onFinal;
  }, [onFinal]);

  useEffect(() => () => recognitionRef.current?.abort(), []);

  const start = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;
    recognitionRef.current?.abort();

    const recognition = new Ctor();
    recognition.lang = lang === 'bn' ? 'bn-BD' : 'en-US';
    recognition.interimResults = true;
    recognition.continuous = false; // stops by itself when the user pauses
    recognition.maxAlternatives = 1;

    let finalText = '';
    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript;
        else interim += result[0].transcript;
      }
      setTranscript((finalText + interim).trim());
    };
    recognition.onerror = (event) => {
      if (event.error !== 'aborted') setError(ERROR_MESSAGES[event.error] || 'Voice search failed. Please try again.');
    };
    recognition.onend = () => {
      setListening(false);
      recognitionRef.current = null;
      const text = finalText.trim();
      if (text) onFinalRef.current(text);
    };

    recognitionRef.current = recognition;
    setError(null);
    setTranscript('');
    setListening(true);
    try {
      recognition.start();
    } catch {
      setListening(false);
      setError('Voice search failed. Please try again.');
    }
  }, [lang]);

  const stop = useCallback(() => recognitionRef.current?.stop(), []);

  return { supported, listening, transcript, error, start, stop, clearError: () => setError(null) };
}
