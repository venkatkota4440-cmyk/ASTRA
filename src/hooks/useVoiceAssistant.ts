import { useCallback, useEffect, useRef, useState } from 'react';
import { Language } from '../types';

export type VoiceRecognitionStatus = 'idle' | 'listening' | 'error' | 'unsupported';

export type VoiceRecognitionErrorCode =
  | 'unsupported'
  | 'permission_denied'
  | 'no_speech'
  | 'no_microphone'
  | 'network'
  | 'unknown';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export function getVoiceLocale(language: Language): 'te-IN' | 'en-IN' {
  return language === 'te' ? 'te-IN' : 'en-IN';
}

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function checkSynthesisSupport(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

function cleanTextForSpeech(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-•*]\s+/gm, '')
    .replace(/\n{2,}/g, '. ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface UseVoiceAssistantOptions {
  language: Language;
  onFinalTranscript?: (text: string) => void;
}

export function useVoiceAssistant({
  language,
  onFinalTranscript,
}: UseVoiceAssistantOptions) {
  const [recognitionSupported] = useState<boolean>(() => Boolean(getSpeechRecognitionCtor()));
  const [synthesisSupported] = useState<boolean>(() => checkSynthesisSupport());

  // Speech Recognition state
  const [status, setStatus] = useState<VoiceRecognitionStatus>(() =>
    getSpeechRecognitionCtor() ? 'idle' : 'unsupported'
  );
  const [interimTranscript, setInterimTranscript] = useState('');
  const [recognitionError, setRecognitionError] =
    useState<VoiceRecognitionErrorCode | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const cancelledRef = useRef(false);
  const onFinalRef = useRef(onFinalTranscript);
  onFinalRef.current = onFinalTranscript;

  // Speech Synthesis state
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [speakingMessageId, setSpeakingMessageId] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [synthesisError, setSynthesisError] = useState(false);
  const [usedFallbackVoice, setUsedFallbackVoice] = useState(false);
  const utteranceSeqRef = useRef(0);

  // Load browser voices cleanly
  useEffect(() => {
    if (!synthesisSupported) return;
    const synth = window.speechSynthesis;
    const updateVoices = () => {
      try {
        setVoices(synth.getVoices());
      } catch {
        setVoices([]);
      }
    };
    updateVoices();
    synth.addEventListener?.('voiceschanged', updateVoices);
    return () => {
      synth.removeEventListener?.('voiceschanged', updateVoices);
    };
  }, [synthesisSupported]);

  // Cancel any active recognition or speech on unmount
  useEffect(() => {
    return () => {
      try {
        cancelledRef.current = true;
        recognitionRef.current?.abort();
        recognitionRef.current = null;
      } catch {
        // Ignore teardown errors
      }
      if (synthesisSupported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore teardown errors
        }
      }
    };
  }, [synthesisSupported]);

  // Stop active listening and clear stale voice notices when language changes so locale stays honest
  useEffect(() => {
    if (recognitionRef.current && status === 'listening') {
      cancelledRef.current = true;
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors
      }
      recognitionRef.current = null;
      setInterimTranscript('');
      setStatus('idle');
    }
    setRecognitionError(null);
    setSynthesisError(false);
    setUsedFallbackVoice(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [language]);

  const mapRecognitionError = (code: string): VoiceRecognitionErrorCode => {
    if (code === 'not-allowed' || code === 'service-not-allowed') return 'permission_denied';
    if (code === 'no-speech') return 'no_speech';
    if (code === 'audio-capture') return 'no_microphone';
    if (code === 'network') return 'network';
    return 'unknown';
  };

  const stopSpeech = useCallback(() => {
    utteranceSeqRef.current += 1;
    if (!synthesisSupported) return;
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore cancel errors
    }
    setSpeakingMessageId(null);
    setIsPaused(false);
    setUsedFallbackVoice(false);
  }, [synthesisSupported]);

  const startListening = useCallback(() => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setStatus('unsupported');
      setRecognitionError('unsupported');
      return;
    }

    // Stop speech playback before opening mic to avoid echo feedback
    stopSpeech();

    try {
      recognitionRef.current?.abort();
    } catch {
      // Ignore stale abort errors
    }

    setRecognitionError(null);
    setInterimTranscript('');
    cancelledRef.current = false;

    const recognition = new Ctor();
    recognition.lang = getVoiceLocale(language);
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 1;

    let finalCollected = '';
    let latestInterim = '';

    recognition.onstart = () => {
      setStatus('listening');
    };

    recognition.onresult = (event) => {
      if (cancelledRef.current) return;
      let rebuiltFinal = '';
      let rebuiltInterim = '';
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i];
        const piece = (result[0]?.transcript || '').trim();
        if (!piece) continue;
        if (result.isFinal) {
          rebuiltFinal = rebuiltFinal ? `${rebuiltFinal} ${piece}` : piece;
        } else {
          rebuiltInterim = rebuiltInterim ? `${rebuiltInterim} ${piece}` : piece;
        }
      }
      finalCollected = rebuiltFinal;
      latestInterim = rebuiltInterim;
      setInterimTranscript(
        rebuiltFinal && rebuiltInterim
          ? `${rebuiltFinal} ${rebuiltInterim}`
          : rebuiltFinal || rebuiltInterim
      );
    };

    recognition.onerror = (event) => {
      if (cancelledRef.current || event.error === 'aborted') {
        setStatus('idle');
        return;
      }
      const mapped = mapRecognitionError(event.error);
      setRecognitionError(mapped);
      setStatus('error');
    };

    recognition.onend = () => {
      recognitionRef.current = null;
      if (cancelledRef.current) {
        setInterimTranscript('');
        setStatus('idle');
        return;
      }
      // Prefer finalized transcript; if user manually stops before isFinal fires, preserve interim words for editing
      const cleaned = finalCollected.trim() || latestInterim.trim();
      if (cleaned) {
        onFinalRef.current?.(cleaned);
      }
      setInterimTranscript('');
      setStatus((prev) => (prev === 'error' ? 'error' : 'idle'));
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setRecognitionError('unknown');
      setStatus('error');
    }
  }, [language, stopSpeech]);

  const stopListening = useCallback(() => {
    if (!recognitionRef.current) return;
    try {
      recognitionRef.current.stop();
    } catch {
      setStatus('idle');
    }
  }, []);

  const cancelListening = useCallback(() => {
    cancelledRef.current = true;
    try {
      recognitionRef.current?.abort();
    } catch {
      // Ignore abort errors
    }
    recognitionRef.current = null;
    setInterimTranscript('');
    setRecognitionError(null);
    setStatus(recognitionSupported ? 'idle' : 'unsupported');
  }, [recognitionSupported]);

  const clearRecognitionError = useCallback(() => {
    setRecognitionError(null);
    if (status === 'error') {
      setStatus(recognitionSupported ? 'idle' : 'unsupported');
    }
  }, [recognitionSupported, status]);

  const pickVoiceForLanguage = useCallback(
    (targetLang: Language): { voice: SpeechSynthesisVoice | null; exact: boolean } => {
      const locale = getVoiceLocale(targetLang).toLowerCase();
      const prefix = targetLang === 'te' ? 'te' : 'en';

      const exactMatch = voices.find((v) => v.lang.toLowerCase() === locale);
      if (exactMatch) return { voice: exactMatch, exact: true };

      const prefixMatch = voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
      if (prefixMatch) return { voice: prefixMatch, exact: targetLang === 'en' };

      return { voice: null, exact: false };
    },
    [voices]
  );

  const hasExactLocaleVoice = pickVoiceForLanguage(language).exact;

  const speak = useCallback(
    (messageId: string, rawText: string, targetLang: Language) => {
      if (!synthesisSupported) return;
      const cleaned = cleanTextForSpeech(rawText);
      if (!cleaned) return;

      const seq = utteranceSeqRef.current + 1;
      utteranceSeqRef.current = seq;

      setSynthesisError(false);
      setUsedFallbackVoice(false);

      try {
        const synth = window.speechSynthesis;
        if (synth.speaking || synth.pending) {
          synth.cancel();
        }

        const utterance = new window.SpeechSynthesisUtterance(cleaned);
        utterance.lang = getVoiceLocale(targetLang);
        utterance.rate = targetLang === 'te' ? 0.94 : 0.98;
        utterance.pitch = 1;

        const chosen = pickVoiceForLanguage(targetLang);
        if (chosen.voice) {
          utterance.voice = chosen.voice;
        }
        if (targetLang === 'te' && !chosen.exact) {
          setUsedFallbackVoice(true);
        }

        utterance.onstart = () => {
          if (utteranceSeqRef.current !== seq) return;
          setSpeakingMessageId(messageId);
          setIsPaused(false);
        };
        utterance.onpause = () => {
          if (utteranceSeqRef.current !== seq) return;
          setIsPaused(true);
        };
        utterance.onresume = () => {
          if (utteranceSeqRef.current !== seq) return;
          setIsPaused(false);
        };
        utterance.onend = () => {
          if (utteranceSeqRef.current !== seq) return;
          setSpeakingMessageId((cur) => (cur === messageId ? null : cur));
          setIsPaused(false);
        };
        utterance.onerror = (event) => {
          if (utteranceSeqRef.current !== seq) return;
          const errCode = (event as SpeechSynthesisErrorEvent | undefined)?.error;
          setSpeakingMessageId((cur) => (cur === messageId ? null : cur));
          setIsPaused(false);
          if (errCode === 'canceled' || errCode === 'interrupted') {
            return;
          }
          setSynthesisError(true);
        };

        setSpeakingMessageId(messageId);
        setIsPaused(false);
        synth.speak(utterance);
      } catch {
        if (utteranceSeqRef.current !== seq) return;
        setSpeakingMessageId(null);
        setIsPaused(false);
        setSynthesisError(true);
      }
    },
    [synthesisSupported, pickVoiceForLanguage]
  );

  const pauseSpeech = useCallback(() => {
    if (!synthesisSupported) return;
    try {
      window.speechSynthesis.pause();
      setIsPaused(true);
    } catch {
      // Ignore pause errors
    }
  }, [synthesisSupported]);

  const resumeSpeech = useCallback(() => {
    if (!synthesisSupported) return;
    try {
      window.speechSynthesis.resume();
      setIsPaused(false);
    } catch {
      // Ignore resume errors
    }
  }, [synthesisSupported]);

  const clearSynthesisError = useCallback(() => {
    setSynthesisError(false);
  }, []);

  const clearFallbackVoiceNote = useCallback(() => {
    setUsedFallbackVoice(false);
  }, []);

  return {
    locale: getVoiceLocale(language),
    recognitionSupported,
    synthesisSupported,
    hasExactLocaleVoice,
    status,
    isListening: status === 'listening',
    interimTranscript,
    recognitionError,
    startListening,
    stopListening,
    cancelListening,
    clearRecognitionError,
    speakingMessageId,
    isSpeaking: speakingMessageId !== null,
    isPaused,
    synthesisError,
    usedFallbackVoice,
    clearSynthesisError,
    clearFallbackVoiceNote,
    speak,
    pauseSpeech,
    resumeSpeech,
    stopSpeech,
  };
}
