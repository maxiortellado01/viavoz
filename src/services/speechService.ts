import type {LearningLang, PronunciationEvaluation} from '../types';
import {apiUrl, hasOnlineAiBackend} from './apiConfig';
import {
  hasNativeAndroidTts,
  speakWithNativeAndroid,
  stopNativeAndroidSpeech,
} from './nativeSpeechBridge';

const ttsCache = new Map<string, string>();
let activeAudioEl: HTMLAudioElement | null = null;

export function stopSpeaking(): void {
  if (activeAudioEl) {
    activeAudioEl.pause();
    activeAudioEl.currentTime = 0;
    activeAudioEl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  void stopNativeAndroidSpeech();
}

function speakWithBrowser(
  text: string,
  lang: 'en' | 'zh' | 'es',
  slow: boolean,
): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve();
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const bcpMap = {
      en: 'en-US',
      zh: 'zh-CN',
      es: 'es-ES',
    };
    const targetBcp = bcpMap[lang];
    utterance.lang = targetBcp;
    utterance.rate = slow ? 0.72 : 0.98;

    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => v.lang.toLowerCase() === targetBcp.toLowerCase()) ||
      voices.find((v) =>
        v.lang.toLowerCase().startsWith(targetBcp.slice(0, 2).toLowerCase()),
      );

    if (preferred) {
      utterance.voice = preferred;
    }

    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    window.speechSynthesis.speak(utterance);
  });
}

async function speakWithDeviceFallback(
  text: string,
  lang: 'en' | 'zh' | 'es',
  slow: boolean,
): Promise<void> {
  if (hasNativeAndroidTts()) {
    const spokeNative = await speakWithNativeAndroid(text, lang, slow);
    if (spokeNative) return;
  }
  await speakWithBrowser(text, lang, slow);
}

export async function speakText(
  text: string,
  lang: 'en' | 'zh' | 'es',
  options: {slow?: boolean; useOnlineTTS?: boolean} = {},
): Promise<'ai' | 'device'> {
  const slow = Boolean(options.slow);
  const useOnlineTTS = Boolean(options.useOnlineTTS);
  stopSpeaking();

  if (!text.trim()) return 'device';

  if (useOnlineTTS && hasOnlineAiBackend()) {
    const cacheKey = `${lang}:${slow ? 'slow' : 'norm'}:${text}`;
    let audioSrc = ttsCache.get(cacheKey);

    if (!audioSrc) {
      try {
        const res = await fetch(apiUrl('/api/tts'), {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({text, language: lang, slow}),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            audioBase64?: string;
            mimeType?: string;
          };
          if (data.audioBase64) {
            audioSrc = `data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`;
            ttsCache.set(cacheKey, audioSrc);
          }
        }
      } catch {
        // Fall through cleanly to offline device voice
      }
    }

    if (audioSrc) {
      await new Promise<void>((resolve) => {
        const audio = new Audio(audioSrc);
        activeAudioEl = audio;
        audio.onended = () => {
          if (activeAudioEl === audio) activeAudioEl = null;
          resolve();
        };
        audio.onerror = () => {
          if (activeAudioEl === audio) activeAudioEl = null;
          void speakWithDeviceFallback(text, lang, slow).then(resolve);
        };
        audio.play().catch(() => {
          void speakWithDeviceFallback(text, lang, slow).then(resolve);
        });
      });
      return 'ai';
    }
  }

  await speakWithDeviceFallback(text, lang, slow);
  return 'device';
}

export interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((ev: {results: ArrayLike<ArrayLike<{transcript: string}>>}) => void) | null;
  onerror: ((ev: {error: string}) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function createBrowserRecognition(
  lang: 'es' | 'en' | 'zh',
): SpeechRecognitionLike | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
  if (!Ctor) return null;

  const rec = new Ctor();
  rec.lang = lang === 'zh' ? 'zh-CN' : lang === 'en' ? 'en-US' : 'es-ES';
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  rec.continuous = false;
  return rec;
}

export function evaluatePronunciation(
  spoken: string,
  target: string,
  lang: LearningLang,
): PronunciationEvaluation {
  const cleanSpoken = spoken.trim();

  if (lang === 'zh') {
    const stripPunct = (s: string) =>
      s.replace(/[\s，。？！、,.?!:：""'']/g, '').trim();
    const a = stripPunct(cleanSpoken);
    const b = stripPunct(target);
    const charsB = Array.from(b);

    if (!cleanSpoken || charsB.length === 0) {
      return {
        score: 0,
        matchedCount: 0,
        totalCount: charsB.length,
        tokenMatches: charsB.map((token) => ({token, matched: false})),
        feedback: 'No se detectó voz clara. Intenta acercarte al micrófono.',
      };
    }

    const tokenMatches = charsB.map((ch) => ({
      token: ch,
      matched: a.includes(ch),
    }));
    const matchedCount = tokenMatches.filter((t) => t.matched).length;
    const score = Math.round((matchedCount / charsB.length) * 100);

    if (score >= 85) {
      return {
        score,
        matchedCount,
        totalCount: charsB.length,
        tokenMatches,
        feedback: 'Excelente pronunciación y claridad tonal en cada carácter.',
      };
    }
    if (score >= 55) {
      return {
        score,
        matchedCount,
        totalCount: charsB.length,
        tokenMatches,
        feedback:
          'Buen intento. Escucha el audio lento (0.75x) para afinar los caracteres marcados en ámbar.',
      };
    }
    return {
      score,
      matchedCount,
      totalCount: charsB.length,
      tokenMatches,
      feedback:
        'Sigue practicando: repite sílaba por sílaba mirando el Pinyin y los tonos.',
    };
  }

  const rawWordsTarget = target
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean);

  const normalizeToken = (s: string) =>
    s.toLowerCase().replace(/[^a-z0-9']/g, '');

  const spokenSet = new Set(
    cleanSpoken
      .split(/\s+/)
      .map(normalizeToken)
      .filter(Boolean),
  );

  if (!cleanSpoken || rawWordsTarget.length === 0) {
    return {
      score: 0,
      matchedCount: 0,
      totalCount: rawWordsTarget.length,
      tokenMatches: rawWordsTarget.map((token) => ({token, matched: false})),
      feedback: 'No se detectó voz. Intenta acercarte al micrófono.',
    };
  }

  const tokenMatches = rawWordsTarget.map((displayToken) => {
    const norm = normalizeToken(displayToken);
    return {
      token: displayToken,
      matched: !norm || spokenSet.has(norm),
    };
  });

  const matchedCount = tokenMatches.filter((t) => t.matched).length;
  const score = Math.round((matchedCount / rawWordsTarget.length) * 100);

  if (score >= 85) {
    return {
      score,
      matchedCount,
      totalCount: rawWordsTarget.length,
      tokenMatches,
      feedback: 'Pronunciación muy clara y precisa palabra por palabra.',
    };
  }
  if (score >= 55) {
    return {
      score,
      matchedCount,
      totalCount: rawWordsTarget.length,
      tokenMatches,
      feedback:
        'Se entiende bien. Refuerza las palabras marcadas en ámbar usando 0.75x.',
    };
  }
  return {
    score,
    matchedCount,
    totalCount: rawWordsTarget.length,
    tokenMatches,
    feedback: 'Inténtalo otra vez escuchando primero la guía fonética.',
  };
}
