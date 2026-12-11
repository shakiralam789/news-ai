/**
 * Voices a reader can pick for "Listen to this article".
 * AI voices are Gemini prebuilt voices; keep the ids in sync with
 * backend/src/articles/speech-voices.ts. "device" uses the browser's own voice.
 */
export const AI_VOICES = [
  { id: 'Kore', gender: 'Female', tone: 'Firm & clear' },
  { id: 'Aoede', gender: 'Female', tone: 'Warm & relaxed' },
  { id: 'Leda', gender: 'Female', tone: 'Youthful' },
  { id: 'Charon', gender: 'Male', tone: 'Informative' },
  { id: 'Puck', gender: 'Male', tone: 'Upbeat' },
  { id: 'Orus', gender: 'Male', tone: 'Firm' },
] as const;

export type AiVoiceId = (typeof AI_VOICES)[number]['id'];
export type VoiceChoice = AiVoiceId | 'device';
export type ListenMode = 'summary' | 'full';

export const DEFAULT_VOICE: VoiceChoice = 'Kore';
