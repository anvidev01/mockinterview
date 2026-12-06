import { useCallback, useEffect, useRef, useState } from 'react';
import { getLocaleConfig } from '@/domains/studio/catalog/localeCatalog';
import type {
  PracticeLocale,
  TranscriptSegment,
} from '@/domains/interview/types/interview.types';

export function formatOffsetTimestamp(offsetMs: number): string {
  const safeSeconds = Math.max(0, Math.floor(offsetMs / 1000));
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `[${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}]`;
}

export interface UseLiveCaptionsResult {
  segments: TranscriptSegment[];
  activeCaption: string;
  speechSynthesisSupported: boolean;
  isSpeakingPrompt: boolean;
  speakPrompt: (text: string, locale: PracticeLocale) => void;
  stopSpeaking: () => void;
  recordInterviewerSegment: (params: {
    text: string;
    startOffsetMs: number;
    endOffsetMs?: number;
    locale: PracticeLocale;
  }) => TranscriptSegment;
  recordCandidateSegment: (params: {
    text: string;
    startOffsetMs: number;
    endOffsetMs: number;
    locale: PracticeLocale;
  }) => TranscriptSegment;
  setLiveCandidateCaption: (text: string) => void;
  clearSegments: () => void;
}

export function useLiveCaptions(): UseLiveCaptionsResult {
  const [segments, setSegments] = useState<TranscriptSegment[]>([]);
  const [activeCaption, setActiveCaption] = useState<string>('');
  const [isSpeakingPrompt, setIsSpeakingPrompt] = useState<boolean>(false);

  const speechSynthesisSupported =
    typeof window !== 'undefined' &&
    typeof window.speechSynthesis !== 'undefined' &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  const mountedRef = useRef(true);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore synthesis cancel errors in restricted environments.
      }
    }
    if (mountedRef.current) {
      setIsSpeakingPrompt(false);
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore cleanup errors.
        }
      }
    };
  }, []);

  const speakPrompt = useCallback(
    (text: string, locale: PracticeLocale) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      setActiveCaption(cleaned);

      if (!speechSynthesisSupported) {
        return;
      }

      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(cleaned);
        utterance.lang = getLocaleConfig(locale).ttsLang;
        utterance.rate = 0.98;
        utterance.onstart = () => {
          if (mountedRef.current) setIsSpeakingPrompt(true);
        };
        utterance.onend = () => {
          if (mountedRef.current) setIsSpeakingPrompt(false);
        };
        utterance.onerror = () => {
          if (mountedRef.current) setIsSpeakingPrompt(false);
        };
        setIsSpeakingPrompt(true);
        window.speechSynthesis.speak(utterance);
      } catch {
        if (mountedRef.current) {
          setIsSpeakingPrompt(false);
        }
      }
    },
    [speechSynthesisSupported]
  );

  const recordInterviewerSegment = useCallback(
    (params: {
      text: string;
      startOffsetMs: number;
      endOffsetMs?: number;
      locale: PracticeLocale;
    }): TranscriptSegment => {
      const estimatedEnd =
        params.endOffsetMs ??
        params.startOffsetMs + Math.max(2500, params.text.split(/\s+/).length * 380);
      const segment: TranscriptSegment = {
        id: `seg-int-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        speaker: 'interviewer',
        text: params.text.trim(),
        startOffsetMs: Math.max(0, Math.round(params.startOffsetMs)),
        endOffsetMs: Math.max(Math.round(params.startOffsetMs), Math.round(estimatedEnd)),
        locale: params.locale,
      };
      setSegments((prev) => [...prev, segment]);
      setActiveCaption(segment.text);
      return segment;
    },
    []
  );

  const recordCandidateSegment = useCallback(
    (params: {
      text: string;
      startOffsetMs: number;
      endOffsetMs: number;
      locale: PracticeLocale;
    }): TranscriptSegment => {
      const segment: TranscriptSegment = {
        id: `seg-cand-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        speaker: 'candidate',
        text: params.text.trim(),
        startOffsetMs: Math.max(0, Math.round(params.startOffsetMs)),
        endOffsetMs: Math.max(Math.round(params.startOffsetMs), Math.round(params.endOffsetMs)),
        locale: params.locale,
      };
      setSegments((prev) => [...prev, segment]);
      setActiveCaption(segment.text);
      return segment;
    },
    []
  );

  const setLiveCandidateCaption = useCallback((text: string) => {
    setActiveCaption(text);
  }, []);

  const clearSegments = useCallback(() => {
    setSegments([]);
    setActiveCaption('');
  }, []);

  return {
    segments,
    activeCaption,
    speechSynthesisSupported,
    isSpeakingPrompt,
    speakPrompt,
    stopSpeaking,
    recordInterviewerSegment,
    recordCandidateSegment,
    setLiveCandidateCaption,
    clearSegments,
  };
}

interface SpeechRecognitionAltLike {
  transcript: string;
}

interface SpeechRecognitionResLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAltLike | undefined;
}

interface SpeechRecognitionEvtLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResLike | undefined;
  };
}

interface SpeechRecognitionErrLike {
  error: string;
}

interface SpeechRecognitionInstLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEvtLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtorLike = new () => SpeechRecognitionInstLike;

function getLocaleSpeechCtor(): SpeechRecognitionCtorLike | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtorLike;
    webkitSpeechRecognition?: SpeechRecognitionCtorLike;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export interface UseLocaleDictationResult {
  isSupported: boolean;
  isListening: boolean;
  transcript: string;
  error: string | null;
  activeLang: string;
  startListening: (overrideLang?: string) => void;
  stopListening: () => void;
  resetTranscript: () => void;
}

export function useLocaleDictation(defaultLang = 'en-IN'): UseLocaleDictationResult {
  const [isSupported] = useState<boolean>(() => getLocaleSpeechCtor() !== null);
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [activeLang, setActiveLang] = useState(defaultLang);

  const recognitionRef = useRef<SpeechRecognitionInstLike | null>(null);
  const committedRef = useRef('');

  useEffect(() => {
    setActiveLang(defaultLang);
  }, [defaultLang]);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors.
        }
        recognitionRef.current = null;
      }
    };
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore stop errors.
      }
    }
    setIsListening(false);
  }, []);

  const startListening = useCallback(
    (overrideLang?: string) => {
      const Ctor = getLocaleSpeechCtor();
      if (!Ctor) {
        setError('Browser speech dictation is unavailable here; type your response directly.');
        setIsListening(false);
        return;
      }

      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore prior cleanup errors.
        }
      }

      const targetLang = overrideLang ?? defaultLang;
      setActiveLang(targetLang);

      try {
        const rec = new Ctor();
        rec.continuous = true;
        rec.interimResults = true;
        rec.lang = targetLang;

        rec.onresult = (event) => {
          let interim = '';
          let committed = committedRef.current;
          for (let i = event.resultIndex; i < event.results.length; i += 1) {
            const res = event.results[i];
            const text = res?.[0]?.transcript?.trim() ?? '';
            if (!text) continue;
            if (res?.isFinal) {
              committed = committed ? `${committed} ${text}` : text;
            } else {
              interim = interim ? `${interim} ${text}` : text;
            }
          }
          committedRef.current = committed;
          setTranscript(interim ? (committed ? `${committed} ${interim}` : interim) : committed);
        };

        rec.onerror = (event) => {
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            setError('Microphone permission denied; type your response directly.');
          } else if (event.error !== 'aborted') {
            setError(`Dictation paused (${event.error}). Keep typing anytime.`);
          }
          setIsListening(false);
        };

        rec.onend = () => {
          setIsListening(false);
        };

        recognitionRef.current = rec;
        setError(null);
        setIsListening(true);
        rec.start();
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Could not start speech dictation; type your response directly.'
        );
        setIsListening(false);
      }
    },
    [defaultLang]
  );

  const resetTranscript = useCallback(() => {
    committedRef.current = '';
    setTranscript('');
    setError(null);
  }, []);

  return {
    isSupported,
    isListening,
    transcript,
    error,
    activeLang,
    startListening,
    stopListening,
    resetTranscript,
  };
}
