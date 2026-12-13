import {
  ArrowLeftRight,
  Headphones,
  Loader2,
  Mic,
  PauseCircle,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import React, {useEffect, useRef, useState} from 'react';
import {useVoiceCapture} from '../hooks/useVoiceCapture';
import {useWakeLock} from '../hooks/useWakeLock';
import {apiUrl, hasOnlineAiBackend} from '../services/apiConfig';
import {
  translateOffline,
  translateReverseOffline,
} from '../services/offlineEngine';
import {
  isOfflineAiPackReady,
  translateTextOfflineAI,
} from '../services/offlinePackManager';
import {speakText, stopSpeaking} from '../services/speechService';
import type {TranslationResult} from '../types';

interface ConversationModalProps {
  isOnline: boolean;
  forceOffline: boolean;
  slowSpeech: boolean;
  initialPartnerLang?: 'en' | 'zh';
  history: TranslationResult[];
  onSaveTranslation: (item: TranslationResult) => void;
  onClose: () => void;
}

interface TurnCard {
  id: string;
  speaker: 'me' | 'other';
  sourceText: string;
  translatedMain: string;
  romanization: string;
  translatedLang: 'es' | 'en' | 'zh';
}

export const ConversationModal: React.FC<ConversationModalProps> = ({
  isOnline,
  forceOffline,
  slowSpeech,
  initialPartnerLang = 'en',
  history,
  onSaveTranslation,
  onClose,
}) => {
  const [partnerLang, setPartnerLang] = useState<'en' | 'zh'>(initialPartnerLang);
  const [handsFree, setHandsFree] = useState(false);
  const [autoTurnLabel, setAutoTurnLabel] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [turns, setTurns] = useState<TurnCard[]>([]);
  const [manualOtherText, setManualOtherText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handsFreeRef = useRef(false);
  const mountedRef = useRef(true);
  const autoTimerRef = useRef<number | null>(null);
  const startOtherMicRef = useRef<() => Promise<void>>(async () => {});
  const startMyMicRef = useRef<() => Promise<void>>(async () => {});

  useWakeLock(true);

  useEffect(() => {
    handsFreeRef.current = handsFree;
    if (!handsFree) {
      setAutoTurnLabel(null);
      if (autoTimerRef.current !== null) {
        window.clearTimeout(autoTimerRef.current);
        autoTimerRef.current = null;
      }
    }
  }, [handsFree]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      handsFreeRef.current = false;
      if (autoTimerRef.current !== null) {
        window.clearTimeout(autoTimerRef.current);
      }
      stopSpeaking();
    };
  }, []);

  const effectiveOffline = !isOnline || forceOffline;
  const offlineAiReady = isOfflineAiPackReady();

  const handleMySpeech = async (spanishText: string) => {
    const clean = spanishText.trim();
    if (!clean) return;
    setIsBusy(true);
    setErrorMsg(null);

    try {
      let mainText = '';
      let rom = '';

      if (!effectiveOffline && hasOnlineAiBackend()) {
        try {
          const res = await fetch(apiUrl('/api/translate'), {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({text: clean, target: partnerLang}),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              englishText: string;
              englishPhonetic: string;
              chineseSimplified: string;
              chinesePinyin: string;
              contextNote: string;
            };
            mainText =
              partnerLang === 'zh' ? data.chineseSimplified : data.englishText;
            rom = partnerLang === 'zh' ? data.chinesePinyin : data.englishPhonetic;

            onSaveTranslation({
              id: `tr-${Date.now()}`,
              sourceEs: clean,
              targetLang: partnerLang,
              englishText: data.englishText,
              englishPhonetic: data.englishPhonetic,
              chineseSimplified: data.chineseSimplified,
              chinesePinyin: data.chinesePinyin,
              contextNote: data.contextNote,
              source: 'ai',
              isFavorite: false,
              createdAt: Date.now(),
            });
          }
        } catch {
          // fallback offline
        }
      }

      if (!mainText) {
        if (offlineAiReady) {
          try {
            const neural = await translateTextOfflineAI(clean, partnerLang);
            mainText =
              partnerLang === 'zh'
                ? neural.chineseSimplified
                : neural.englishText;
            rom = partnerLang === 'zh' ? neural.chinesePinyin : '';
          } catch {
            // fallback phrasebook
          }
        }
        if (!mainText) {
          const local = translateOffline(clean, partnerLang, history);
          if (local.source === 'offline-unmatched') {
            setErrorMsg(local.contextNote);
            return;
          }
          mainText =
            partnerLang === 'zh' ? local.chineseSimplified : local.englishText;
          rom =
            partnerLang === 'zh' ? local.chinesePinyin : local.englishPhonetic;
        }
      }

      if (!mainText) {
        setErrorMsg(
          'No se pudo traducir esta frase. Descarga el Paquete Offline en APK / Offline o conecta un Servidor IA.',
        );
        return;
      }

      const card: TurnCard = {
        id: `t-${Date.now()}`,
        speaker: 'me',
        sourceText: clean,
        translatedMain: mainText,
        romanization: rom,
        translatedLang: partnerLang,
      };
      setTurns((prev) => [card, ...prev]);

      await speakText(mainText, partnerLang, {
        slow: slowSpeech,
        useOnlineTTS: !effectiveOffline,
      });

      if (mountedRef.current && handsFreeRef.current) {
        setAutoTurnLabel(
          `Turno automático: escuchando ${partnerLang === 'zh' ? 'Chino' : 'Inglés'}...`,
        );
        autoTimerRef.current = window.setTimeout(() => {
          if (mountedRef.current && handsFreeRef.current) {
            void startOtherMicRef.current();
          }
        }, 450);
      }
    } catch {
      setErrorMsg('No se pudo traducir tu frase.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleOtherSpeech = async (foreignText: string) => {
    const clean = foreignText.trim();
    if (!clean) return;
    setIsBusy(true);
    setErrorMsg(null);

    try {
      let spanishText = '';
      let original = clean;
      let rom = '';

      if (!effectiveOffline && hasOnlineAiBackend()) {
        try {
          const res = await fetch(apiUrl('/api/translate-reverse'), {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({text: clean, fromLang: partnerLang}),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              spanishText: string;
              detectedOriginal: string;
              romanization: string;
            };
            spanishText = data.spanishText;
            original = data.detectedOriginal || clean;
            rom = data.romanization;
          }
        } catch {
          // fallback offline
        }
      }

      if (!spanishText) {
        const local = translateReverseOffline(clean, partnerLang, history);
        spanishText = local.spanishText;
        original = local.detectedOriginal;
        rom = local.romanization;
      }

      const card: TurnCard = {
        id: `t-${Date.now()}`,
        speaker: 'other',
        sourceText: original,
        translatedMain: spanishText,
        romanization: rom,
        translatedLang: 'es',
      };
      setTurns((prev) => [card, ...prev]);
      setManualOtherText('');

      await speakText(spanishText, 'es', {
        slow: slowSpeech,
        useOnlineTTS: !effectiveOffline,
      });

      if (mountedRef.current && handsFreeRef.current) {
        setAutoTurnLabel('Turno automático: te toca hablar en Español...');
        autoTimerRef.current = window.setTimeout(() => {
          if (mountedRef.current && handsFreeRef.current) {
            void startMyMicRef.current();
          }
        }, 450);
      }
    } catch {
      setErrorMsg('No se pudo traducir la respuesta al español.');
    } finally {
      setIsBusy(false);
    }
  };

  const myMic = useVoiceCapture({
    language: 'es',
    preferOffline: effectiveOffline,
    onResult: (t) => void handleMySpeech(t),
  });

  const otherMic = useVoiceCapture({
    language: partnerLang,
    preferOffline: effectiveOffline,
    onResult: (t) => void handleOtherSpeech(t),
  });

  useEffect(() => {
    startMyMicRef.current = myMic.start;
    startOtherMicRef.current = otherMic.start;
  }, [myMic.start, otherMic.start]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#F7F8FA] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100"
      role="dialog"
      aria-modal="true"
      aria-label="Modo Conversación Bidireccional"
    >
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <ArrowLeftRight className="h-5 w-5 text-[#1D4ED8] dark:text-blue-400 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold truncate">
              Conversación Ida y Vuelta
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Español ↔ {partnerLang === 'zh' ? 'Chino Mandarín' : 'Inglés'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setHandsFree((v) => !v)}
            aria-pressed={handsFree}
            className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
              handsFree
                ? 'border-[#047857] bg-emerald-50 dark:bg-emerald-950/60 text-[#047857] dark:text-emerald-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Headphones className="h-4 w-4" />
            <span className="hidden sm:inline">Manos libres:</span>{' '}
            {handsFree ? 'Sí' : 'No'}
          </button>

          <div className="flex rounded-xl bg-slate-100 dark:bg-slate-900 p-1">
            <button
              type="button"
              onClick={() => setPartnerLang('en')}
              className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold whitespace-nowrap ${
                partnerLang === 'en'
                  ? 'bg-white dark:bg-slate-800 text-[#1D4ED8] dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Inglés
            </button>
            <button
              type="button"
              onClick={() => setPartnerLang('zh')}
              className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold whitespace-nowrap ${
                partnerLang === 'zh'
                  ? 'bg-white dark:bg-slate-800 text-[#B91C1C] dark:text-red-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              中文 Chino
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setHandsFree(false);
              stopSpeaking();
              onClose();
            }}
            aria-label="Cerrar conversación"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </header>

      {handsFree && (
        <div className="border-b border-emerald-200 dark:border-emerald-800 bg-emerald-50/90 dark:bg-emerald-950/40 px-4 py-2 flex items-center justify-between gap-2 text-xs text-emerald-900 dark:text-emerald-200">
          <span className="font-semibold">
            {autoTurnLabel ||
              'Manos libres activo: tras cada audio se activará el micrófono del otro idioma.'}
          </span>
          <button
            type="button"
            onClick={() => {
              setHandsFree(false);
              myMic.stop();
              otherMic.stop();
              stopSpeaking();
            }}
            className="min-h-[32px] inline-flex items-center gap-1 rounded-lg bg-white dark:bg-slate-900 px-2.5 font-bold text-emerald-800 dark:text-emerald-300 shrink-0"
          >
            <PauseCircle className="h-3.5 w-3.5" />
            Pausar
          </button>
        </div>
      )}

      {/* Other Person Zone (Top) */}
      <div className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Otra persona habla en {partnerLang === 'zh' ? 'Chino (中文)' : 'Inglés'} → Español
          </p>
          <button
            type="button"
            onClick={() =>
              otherMic.isRecording
                ? otherMic.stop()
                : void otherMic.start()
            }
            disabled={isBusy}
            className={`min-h-[48px] inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold text-white transition-colors whitespace-nowrap ${
              otherMic.isRecording
                ? 'bg-[#B91C1C]'
                : partnerLang === 'zh'
                  ? 'bg-[#B91C1C] hover:bg-[#991B1B]'
                  : 'bg-[#047857] hover:bg-[#065F46]'
            }`}
          >
            {otherMic.isRecording ? (
              <>
                <Square className="h-4 w-4 fill-current" />
                Detener escucha
              </>
            ) : (
              <>
                <Mic className="h-4 w-4" />
                Escuchar {partnerLang === 'zh' ? 'Chino' : 'Inglés'}
              </>
            )}
          </button>
        </div>

        <div className="flex gap-2">
          <input
            type="text"
            value={manualOtherText}
            onChange={(e) => setManualOtherText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleOtherSpeech(manualOtherText);
            }}
            placeholder={
              partnerLang === 'zh'
                ? 'O escribe / pega texto en chino o pinyin...'
                : 'O pide que escriba aquí en inglés...'
            }
            className="min-h-[44px] flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-950 px-3 text-sm"
          />
          <button
            type="button"
            disabled={!manualOtherText.trim() || isBusy}
            onClick={() => void handleOtherSpeech(manualOtherText)}
            className="min-h-[44px] rounded-xl bg-slate-900 dark:bg-slate-700 px-4 text-xs font-semibold text-white disabled:opacity-40 whitespace-nowrap"
          >
            Traducir a ES
          </button>
        </div>
      </div>

      {/* Conversation Transcript */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {(isBusy || myMic.isProcessing || otherMic.isProcessing) && (
          <div className="flex items-center justify-center gap-2 py-2 text-xs font-semibold text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Procesando interpretación...
          </div>
        )}

        {(errorMsg || myMic.error || otherMic.error) && (
          <p className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-900 dark:text-amber-200">
            {errorMsg || myMic.error || otherMic.error}
          </p>
        )}

        {turns.length === 0 ? (
          <div className="mx-auto max-w-md py-12 text-center space-y-2">
            <p className="text-base font-bold text-slate-700 dark:text-slate-200">
              Listo para conversar cara a cara
            </p>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Pulsa “Hablar en Español” abajo para que te escuchen en el otro idioma, o “Escuchar {partnerLang === 'zh' ? 'Chino' : 'Inglés'}” arriba para entender al instante lo que te respondan.
            </p>
          </div>
        ) : (
          turns.map((t) => (
            <div
              key={t.id}
              className={`mx-auto max-w-2xl rounded-2xl border p-4 space-y-1.5 ${
                t.speaker === 'me'
                  ? 'border-blue-200 dark:border-blue-900 bg-white dark:bg-slate-900'
                  : 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {t.speaker === 'me'
                    ? `Tú dijiste: “${t.sourceText}”`
                    : `Dijo en ${partnerLang === 'zh' ? 'Chino' : 'Inglés'}: “${t.sourceText}”`}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void speakText(t.translatedMain, t.translatedLang, {
                      slow: slowSpeech,
                      useOnlineTTS: !effectiveOffline,
                    })
                  }
                  className="min-h-[36px] inline-flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-semibold"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Oír
                </button>
              </div>
              <p className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
                {t.translatedMain}
              </p>
              {t.romanization && (
                <p className="text-xs font-medium text-[#1D4ED8] dark:text-blue-400">
                  {t.romanization}
                </p>
              )}
            </div>
          ))
        )}
      </div>

      {/* My Speech Zone (Bottom Thumb Zone) */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 pb-safe">
        <div className="mx-auto max-w-xl flex items-center justify-center">
          <button
            type="button"
            onClick={() =>
              myMic.isRecording ? myMic.stop() : void myMic.start()
            }
            disabled={isBusy}
            className={`w-full min-h-[54px] inline-flex items-center justify-center gap-2.5 rounded-2xl px-6 text-base font-bold text-white transition-colors ${
              myMic.isRecording
                ? 'bg-[#B91C1C]'
                : 'bg-[#1D4ED8] hover:bg-[#1E40AF]'
            }`}
          >
            {myMic.isRecording ? (
              <>
                <Square className="h-5 w-5 fill-current" />
                Toca para traducir lo que dijiste
              </>
            ) : (
              <>
                <Mic className="h-5 w-5" />
                Hablar en Español → {partnerLang === 'zh' ? '中文' : 'Inglés'}
              </>
            )}
          </button>
        </div>
      </footer>
    </div>
  );
};
