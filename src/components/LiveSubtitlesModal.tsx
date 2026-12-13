import {
  Captions,
  Check,
  Copy,
  Loader2,
  Mic,
  Pause,
  Send,
  Star,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {useVoiceCapture} from '../hooks/useVoiceCapture';
import {useWakeLock} from '../hooks/useWakeLock';
import {apiUrl, hasOnlineAiBackend} from '../services/apiConfig';
import {translateReverseOffline} from '../services/offlineEngine';
import {
  createBrowserRecognition,
  speakText,
  stopSpeaking,
  type SpeechRecognitionLike,
} from '../services/speechService';
import type {TranslationResult} from '../types';

interface LiveSubtitlesModalProps {
  isOnline: boolean;
  forceOffline: boolean;
  slowSpeech: boolean;
  initialSpokenLang?: 'en' | 'zh';
  history: TranslationResult[];
  onSaveTranslation: (item: TranslationResult) => void;
  onClose: () => void;
}

interface SubtitleEntry {
  id: string;
  spokenLang: 'en' | 'zh';
  originalText: string;
  romanization: string;
  spanishText: string;
  contextNote: string;
  source: 'ai' | 'offline-exact' | 'offline-similar';
  timestamp: string;
  saved?: boolean;
}

interface ContinuousSpeechResultEvent {
  resultIndex?: number;
  results: ArrayLike<
    ArrayLike<{transcript: string}> & {isFinal?: boolean}
  >;
}

export const LiveSubtitlesModal: React.FC<LiveSubtitlesModalProps> = ({
  isOnline,
  forceOffline,
  slowSpeech,
  initialSpokenLang = 'en',
  history,
  onSaveTranslation,
  onClose,
}) => {
  const effectiveOffline = !isOnline || forceOffline;
  const [spokenLang, setSpokenLang] = useState<'en' | 'zh'>(initialSpokenLang);
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [manualText, setManualText] = useState('');
  const [isTranslatingCount, setIsTranslatingCount] = useState(0);
  const [entries, setEntries] = useState<SubtitleEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const isListeningRef = useRef(false);
  const restartTimerRef = useRef<number | null>(null);
  const lastFinalIndexRef = useRef(-1);
  const interimTextRef = useRef('');
  const spokenLangRef = useRef<'en' | 'zh'>(initialSpokenLang);
  const feedEndRef = useRef<HTMLDivElement | null>(null);

  useWakeLock(isListening);

  useEffect(() => {
    spokenLangRef.current = spokenLang;
  }, [spokenLang]);

  useEffect(() => {
    feedEndRef.current?.scrollIntoView({behavior: 'smooth', block: 'end'});
  }, [entries.length, interimText]);

  const hasBrowserSpeech =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as {SpeechRecognition?: unknown}).SpeechRecognition ||
        (window as unknown as {webkitSpeechRecognition?: unknown})
          .webkitSpeechRecognition,
    );

  const translateSegment = useCallback(
    async (rawText: string, lang: 'en' | 'zh') => {
      const clean = rawText.trim();
      if (!clean) return;

      const timestamp = new Date().toLocaleTimeString('es-ES', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
      const id = `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

      setIsTranslatingCount((c) => c + 1);
      try {
        if (!effectiveOffline && hasOnlineAiBackend()) {
          try {
            const res = await fetch(apiUrl('/api/translate-reverse'), {
              method: 'POST',
              headers: {'Content-Type': 'application/json'},
              body: JSON.stringify({text: clean, fromLang: lang}),
            });
            if (res.ok) {
              const data = (await res.json()) as {
                spanishText?: string;
                detectedOriginal?: string;
                romanization?: string;
                contextNote?: string;
              };
              const spanishText = data.spanishText?.trim();
              if (spanishText) {
                setEntries((prev) => [
                  ...prev,
                  {
                    id,
                    spokenLang: lang,
                    originalText: data.detectedOriginal || clean,
                    romanization: data.romanization || '',
                    spanishText,
                    contextNote: data.contextNote || '',
                    source: 'ai',
                    timestamp,
                  },
                ]);
                return;
              }
            }
          } catch {
            // Fall through cleanly to offline reverse matcher
          }
        }

        const offline = translateReverseOffline(clean, lang, history);
        setEntries((prev) => [
          ...prev,
          {
            id,
            spokenLang: lang,
            originalText: offline.detectedOriginal || clean,
            romanization: offline.romanization,
            spanishText: offline.spanishText,
            contextNote: offline.contextNote,
            source: offline.source,
            timestamp,
          },
        ]);
      } finally {
        setIsTranslatingCount((c) => Math.max(0, c - 1));
      }
    },
    [effectiveOffline, history],
  );

  const stopContinuousListening = useCallback(() => {
    isListeningRef.current = false;
    setIsListening(false);
    if (restartTimerRef.current !== null) {
      window.clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
    if (recognitionRef.current) {
      const rec = recognitionRef.current;
      recognitionRef.current = null;
      rec.onresult = null;
      rec.onerror = null;
      rec.onend = null;
      try {
        rec.stop();
      } catch {
        // ignore stop errors
      }
    }
    const leftover = interimTextRef.current.trim();
    interimTextRef.current = '';
    setInterimText('');
    if (leftover && lastFinalIndexRef.current < 0) {
      void translateSegment(leftover, spokenLangRef.current);
    }
  }, [translateSegment]);

  const startContinuousListening = useCallback(
    (langToUse: 'en' | 'zh') => {
      const rec = createBrowserRecognition(langToUse);
      if (!rec) {
        setError(
          'Tu dispositivo no admite escucha continua directa. Usa el botón de capturar frase o escribe abajo.',
        );
        isListeningRef.current = false;
        setIsListening(false);
        return;
      }

      rec.continuous = true;
      rec.interimResults = true;
      lastFinalIndexRef.current = -1;
      interimTextRef.current = '';
      setInterimText('');
      setError(null);
      recognitionRef.current = rec;
      isListeningRef.current = true;
      setIsListening(true);

      let fatalError = false;

      rec.onresult = (event) => {
        const ev = event as unknown as ContinuousSpeechResultEvent;
        const interimParts: string[] = [];

        for (let i = 0; i < ev.results.length; i++) {
          const res = ev.results[i];
          const text = (res?.[0]?.transcript || '').trim();
          if (!text) continue;

          if (res?.isFinal) {
            if (i > lastFinalIndexRef.current) {
              lastFinalIndexRef.current = i;
              void translateSegment(text, spokenLangRef.current);
            }
          } else {
            interimParts.push(text);
          }
        }

        const joinedInterim = interimParts.join(' ').trim();
        interimTextRef.current = joinedInterim;
        setInterimText(joinedInterim);
      };

      rec.onerror = (ev) => {
        if (
          ev.error === 'not-allowed' ||
          ev.error === 'service-not-allowed' ||
          ev.error === 'audio-capture'
        ) {
          fatalError = true;
          setError(
            'Permiso de micrófono denegado o no disponible. Actívalo en los ajustes o usa el modo de captura manual.',
          );
          stopContinuousListening();
        }
      };

      rec.onend = () => {
        recognitionRef.current = null;
        if (!isListeningRef.current || fatalError) {
          setIsListening(false);
          return;
        }
        const pending = interimTextRef.current.trim();
        if (pending && lastFinalIndexRef.current < 0) {
          interimTextRef.current = '';
          setInterimText('');
          void translateSegment(pending, spokenLangRef.current);
        }
        restartTimerRef.current = window.setTimeout(() => {
          if (isListeningRef.current) {
            startContinuousListening(spokenLangRef.current);
          }
        }, 220);
      };

      try {
        rec.start();
      } catch {
        setError('No se pudo iniciar el micrófono en modo continuo.');
        stopContinuousListening();
      }
    },
    [stopContinuousListening, translateSegment],
  );

  useEffect(() => {
    return () => {
      isListeningRef.current = false;
      if (restartTimerRef.current !== null) {
        window.clearTimeout(restartTimerRef.current);
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const fallbackVoice = useVoiceCapture({
    language: spokenLang,
    preferOffline: effectiveOffline,
    onResult: (transcript) => {
      void translateSegment(transcript, spokenLang);
    },
  });

  const handleToggleListening = () => {
    if (isListening) {
      stopContinuousListening();
    } else {
      startContinuousListening(spokenLang);
    }
  };

  const handleSwitchSpokenLang = (nextLang: 'en' | 'zh') => {
    if (nextLang === spokenLang) return;
    const wasListening = isListening;
    if (wasListening) {
      stopContinuousListening();
    }
    setSpokenLang(nextLang);
    spokenLangRef.current = nextLang;
    if (wasListening) {
      window.setTimeout(() => {
        startContinuousListening(nextLang);
      }, 150);
    }
  };

  const handleClose = () => {
    stopContinuousListening();
    fallbackVoice.stop();
    stopSpeaking();
    onClose();
  };

  const handleCopyTranscript = async () => {
    if (entries.length === 0) return;
    const content = entries
      .map(
        (e) =>
          `[${e.timestamp}] ${e.spanishText}\n(${e.originalText}${e.romanization ? ` · ${e.romanization}` : ''})`,
      )
      .join('\n\n');
    try {
      await navigator.clipboard.writeText(content);
      setCopiedAll(true);
      window.setTimeout(() => setCopiedAll(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSaveEntry = (entry: SubtitleEntry) => {
    const result: TranslationResult = {
      id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sourceEs: entry.spanishText,
      targetLang: entry.spokenLang,
      englishText: entry.spokenLang === 'en' ? entry.originalText : '',
      englishPhonetic: entry.spokenLang === 'en' ? entry.romanization : '',
      chineseSimplified: entry.spokenLang === 'zh' ? entry.originalText : '',
      chinesePinyin: entry.spokenLang === 'zh' ? entry.romanization : '',
      contextNote:
        entry.contextNote || 'Guardado desde Subtítulos en vivo.',
      source: entry.source,
      isFavorite: true,
      createdAt: Date.now(),
    };
    onSaveTranslation(result);
    setEntries((prev) =>
      prev.map((item) => (item.id === entry.id ? {...item, saved: true} : item)),
    );
  };

  const handleSpeak = async (
    text: string,
    lang: 'es' | 'en' | 'zh',
    key: string,
  ) => {
    setSpeakingId(key);
    try {
      await speakText(text, lang, {
        slow: slowSpeech,
        useOnlineTTS: !effectiveOffline,
      });
    } finally {
      setSpeakingId((prev) => (prev === key ? null : prev));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-slate-950/95 text-white"
      role="dialog"
      aria-modal="true"
      aria-label="Subtítulos en vivo al español"
    >
      {/* Top Header */}
      <header className="border-b border-slate-800 bg-slate-900/90 px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Captions className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold truncate">
                Subtítulos en vivo
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Escucha inglés o chino de forma continua y lee en español al instante
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar subtítulos en vivo"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-slate-800 text-slate-200 hover:bg-slate-700 shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </header>

      {/* Controls Bar */}
      <div className="border-b border-slate-800 bg-slate-900/60 px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-slate-800 p-1">
            <button
              type="button"
              onClick={() => handleSwitchSpokenLang('en')}
              className={`min-h-[40px] rounded-lg px-3.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                spokenLang === 'en'
                  ? 'bg-[#1D4ED8] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Oír Inglés → Español
            </button>
            <button
              type="button"
              onClick={() => handleSwitchSpokenLang('zh')}
              className={`min-h-[40px] rounded-lg px-3.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
                spokenLang === 'zh'
                  ? 'bg-[#B91C1C] text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Oír Chino 中文 → Español
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {entries.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={() => void handleCopyTranscript()}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-200 hover:bg-slate-700 whitespace-nowrap"
                >
                  {copiedAll ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copiar todo
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setEntries([])}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-red-300 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Limpiar
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Live Subtitle Feed */}
      <main className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
        <div className="mx-auto max-w-4xl space-y-3">
          {error && (
            <p
              role="alert"
              className="rounded-2xl border border-amber-700/70 bg-amber-950/60 px-4 py-3 text-xs sm:text-sm text-amber-200"
            >
              {error}
            </p>
          )}

          {entries.length === 0 && !interimText ? (
            <div className="rounded-3xl border border-dashed border-slate-700 bg-slate-900/50 p-8 text-center space-y-2">
              <p className="text-base font-semibold text-slate-200">
                {isListening
                  ? spokenLang === 'zh'
                    ? 'Escuchando chino mandarín en tiempo real...'
                    : 'Escuchando inglés en tiempo real...'
                  : 'Pulsa "Escuchar en vivo" cuando alguien hable o durante un anuncio'}
              </p>
              <p className="text-xs sm:text-sm text-slate-400 max-w-lg mx-auto">
                Ideal para aeropuertos, indicaciones rápidas, clases o recepciones de hotel. La pantalla permanecerá encendida mientras escuchas.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {entries.map((entry) => (
                <article
                  key={entry.id}
                  className="rounded-2xl border border-slate-800 bg-slate-900 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
                    <span className="font-mono tabular-nums">
                      {entry.timestamp} ·{' '}
                      {entry.spokenLang === 'zh' ? 'Chino 中文' : 'Inglés'} ·{' '}
                      {entry.source === 'ai' ? 'IA en línea' : 'Offline'}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          void handleSpeak(
                            entry.spanishText,
                            'es',
                            `es-${entry.id}`,
                          )
                        }
                        aria-label="Escuchar en español"
                        className="min-h-[34px] inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 text-xs font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        {speakingId === `es-${entry.id}` ? '...' : 'Oír ES'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveEntry(entry)}
                        disabled={entry.saved}
                        aria-label="Guardar en favoritos"
                        className={`min-h-[34px] inline-flex items-center gap-1 rounded-lg px-2.5 text-xs font-medium whitespace-nowrap ${
                          entry.saved
                            ? 'bg-amber-950/60 text-amber-300'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        <Star
                          className={`h-3.5 w-3.5 ${
                            entry.saved ? 'fill-amber-400 text-amber-400' : ''
                          }`}
                        />
                        {entry.saved ? 'Guardada' : 'Guardar'}
                      </button>
                    </div>
                  </div>

                  <p className="text-lg sm:text-xl font-bold leading-snug text-white">
                    {entry.spanishText}
                  </p>

                  <p className="text-xs sm:text-sm text-slate-300">
                    {entry.originalText}
                    {entry.romanization ? (
                      <span className="ml-2 text-amber-300">
                        ({entry.romanization})
                      </span>
                    ) : null}
                  </p>
                </article>
              ))}
            </div>
          )}

          {interimText && (
            <div className="rounded-2xl border border-indigo-500/50 bg-indigo-950/40 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-indigo-300">
                Captando en vivo...
              </p>
              <p className="mt-1 text-base font-medium text-indigo-100">
                {interimText}
              </p>
            </div>
          )}

          {isTranslatingCount > 0 && (
            <div className="inline-flex items-center gap-2 text-xs text-slate-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Traduciendo segmento...
            </div>
          )}

          <div ref={feedEndRef} />
        </div>
      </main>

      {/* Bottom Sticky Dock: Continuous Mic + Phrase Capture / Manual Input */}
      <footer className="border-t border-slate-800 bg-slate-900 px-4 py-3.5 sm:px-6">
        <div className="mx-auto max-w-4xl space-y-2.5">
          <div className="flex flex-col gap-2 sm:flex-row">
            {hasBrowserSpeech && (
              <button
                type="button"
                onClick={handleToggleListening}
                className={`flex-1 min-h-[50px] inline-flex items-center justify-center gap-2.5 rounded-2xl px-5 text-sm font-bold transition-colors whitespace-nowrap ${
                  isListening
                    ? 'bg-[#B91C1C] text-white hover:bg-[#991B1B]'
                    : 'bg-indigo-600 text-white hover:bg-indigo-500'
                }`}
              >
                {isListening ? (
                  <>
                    <Pause className="h-4 w-4" />
                    Pausar subtítulos en vivo
                  </>
                ) : (
                  <>
                    <Mic className="h-5 w-5" />
                    Escuchar en vivo ({spokenLang === 'zh' ? '中文' : 'EN'})
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (isListening) stopContinuousListening();
                void fallbackVoice.start();
              }}
              disabled={fallbackVoice.isProcessing}
              className="min-h-[50px] inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800 px-4 text-xs sm:text-sm font-semibold text-slate-100 hover:bg-slate-700 disabled:opacity-50 whitespace-nowrap"
            >
              {fallbackVoice.isProcessing ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Mic className="h-4 w-4 text-emerald-400" />
              )}
              {fallbackVoice.isRecording
                ? `Detener (${fallbackVoice.elapsedSec}s)`
                : 'Capturar frase'}
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!manualText.trim()) return;
              const txt = manualText.trim();
              setManualText('');
              void translateSegment(txt, spokenLang);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={manualText}
              onChange={(e) => setManualText(e.target.value)}
              placeholder={
                spokenLang === 'zh'
                  ? 'O escribe / pega chino o Pinyin aquí...'
                  : 'O escribe / pega una frase en inglés aquí...'
              }
              className="flex-1 min-h-[44px] rounded-xl border border-slate-700 bg-slate-950 px-3.5 text-sm text-white placeholder:text-slate-500 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!manualText.trim()}
              aria-label="Traducir texto al español"
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-700 px-4 text-xs sm:text-sm font-semibold text-white hover:bg-slate-600 disabled:opacity-40 whitespace-nowrap"
            >
              <Send className="h-4 w-4" />
              Traducir
            </button>
          </form>
        </div>
      </footer>
    </div>
  );
};
