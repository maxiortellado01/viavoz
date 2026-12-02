import {
  ArrowLeftRight,
  Camera,
  Captions,
  Check,
  Copy,
  Download,
  Loader2,
  Maximize2,
  Mic,
  PenTool,
  Send,
  ShieldAlert,
  Square,
  Star,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {useVoiceCapture} from '../hooks/useVoiceCapture';
import {apiUrl, hasOnlineAiBackend} from '../services/apiConfig';
import type {AppShortcutTarget} from '../services/nativeSpeechBridge';
import {translateOffline} from '../services/offlineEngine';
import {
  isOfflineAiPackReady,
  translateTextOfflineAI,
} from '../services/offlinePackManager';
import {speakText, stopSpeaking} from '../services/speechService';
import type {
  EmergencyCardData,
  TargetMode,
  TranslationResult,
} from '../types';
import {CameraOcrModal} from './CameraOcrModal';
import {ChineseHandwritingModal} from './ChineseHandwritingModal';
import {ConversationModal} from './ConversationModal';
import {EmergencyCardModal} from './EmergencyCardModal';
import {LiveSubtitlesModal} from './LiveSubtitlesModal';

interface TranslatorViewProps {
  isOnline: boolean;
  forceOffline: boolean;
  slowSpeech: boolean;
  onToggleForceOffline: () => void;
  onToggleSlowSpeech: () => void;
  onOpenOfflineHub: () => void;
  history: TranslationResult[];
  emergencyCard: EmergencyCardData;
  onSaveEmergencyCard: (next: EmergencyCardData) => void;
  onSaveTranslation: (item: TranslationResult) => void;
  onToggleFavorite: (id: string) => void;
  onDeleteHistory: (id: string) => void;
  pendingShortcut?: AppShortcutTarget | null;
  onConsumeShortcut?: () => void;
}

const QUICK_TRAVEL_PROMPTS = [
  '¿Dónde está el baño, por favor?',
  'La cuenta, por favor',
  '¿Cuánto cuesta esto?',
  'Sin picante, por favor',
  '¿Cuál es la contraseña del Wi-Fi?',
  'Necesito un taxi al aeropuerto',
];

export const TranslatorView: React.FC<TranslatorViewProps> = ({
  isOnline,
  forceOffline,
  slowSpeech,
  onToggleForceOffline,
  onToggleSlowSpeech,
  onOpenOfflineHub,
  history,
  emergencyCard,
  onSaveEmergencyCard,
  onSaveTranslation,
  onToggleFavorite,
  onDeleteHistory,
  pendingShortcut,
  onConsumeShortcut,
}) => {
  const [sourceText, setSourceText] = useState('');
  const [targetMode, setTargetMode] = useState<TargetMode>('both');
  const [activeResult, setActiveResult] = useState<TranslationResult | null>(
    () => history[0] || null,
  );
  const [isTranslating, setIsTranslating] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [speakingLang, setSpeakingLang] = useState<string | null>(null);
  const [historyTab, setHistoryTab] = useState<'recent' | 'favorites'>('recent');
  const [fullscreenCard, setFullscreenCard] = useState<{
    lang: 'en' | 'zh';
    main: string;
    sub: string;
    es: string;
  } | null>(null);
  const [showConversation, setShowConversation] = useState(false);
  const [showCameraOcr, setShowCameraOcr] = useState(false);
  const [showEmergency, setShowEmergency] = useState(false);
  const [showLiveSubtitles, setShowLiveSubtitles] = useState(false);
  const [showHandwriting, setShowHandwriting] = useState(false);

  useEffect(() => {
    if (!pendingShortcut) return;
    stopSpeaking();
    setFullscreenCard(null);
    setShowConversation(pendingShortcut === 'conversation');
    setShowCameraOcr(pendingShortcut === 'ocr');
    setShowEmergency(pendingShortcut === 'emergency');
    setShowLiveSubtitles(false);
    setShowHandwriting(false);
    onConsumeShortcut?.();
  }, [pendingShortcut, onConsumeShortcut]);

  useEffect(() => {
    const handleBack = (e: Event) => {
      if (
        fullscreenCard ||
        showConversation ||
        showCameraOcr ||
        showEmergency ||
        showLiveSubtitles ||
        showHandwriting
      ) {
        e.preventDefault();
        stopSpeaking();
        setFullscreenCard(null);
        setShowConversation(false);
        setShowCameraOcr(false);
        setShowEmergency(false);
        setShowLiveSubtitles(false);
        setShowHandwriting(false);
      }
    };
    window.addEventListener('viavoz:android-back', handleBack);
    return () => window.removeEventListener('viavoz:android-back', handleBack);
  }, [
    fullscreenCard,
    showConversation,
    showCameraOcr,
    showEmergency,
    showLiveSubtitles,
    showHandwriting,
  ]);

  const effectiveOffline = !isOnline || forceOffline;
  const offlineAiReady = isOfflineAiPackReady();

  const resolveOfflineResult = useCallback(
    async (clean: string): Promise<TranslationResult> => {
      const quickMatch = translateOffline(clean, targetMode, history);
      if (quickMatch.source === 'offline-exact') {
        return quickMatch;
      }

      if (offlineAiReady) {
        try {
          const neural = await translateTextOfflineAI(clean, targetMode);
          if (neural.englishText || neural.chineseSimplified) {
            return {
              id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              sourceEs: clean,
              targetLang: targetMode,
              englishText: neural.englishText || quickMatch.englishText,
              englishPhonetic: '',
              chineseSimplified:
                neural.chineseSimplified || quickMatch.chineseSimplified,
              chinesePinyin: neural.chinesePinyin || quickMatch.chinesePinyin,
              contextNote:
                'Traducido localmente en tu dispositivo con el Paquete Offline (sin internet).',
              source: 'offline-neural',
              isFavorite: false,
              createdAt: Date.now(),
            };
          }
        } catch {
          // Fall through cleanly to local phrasebook matcher
        }
      }

      return quickMatch;
    },
    [history, offlineAiReady, targetMode],
  );

  const runTranslation = useCallback(
    async (textToTranslate: string) => {
      const clean = textToTranslate.trim();
      if (!clean) return;

      setTranslateError(null);
      setIsTranslating(true);

      if (effectiveOffline || !hasOnlineAiBackend()) {
        const offlineRes = await resolveOfflineResult(clean);
        setActiveResult(offlineRes);
        onSaveTranslation(offlineRes);
        setIsTranslating(false);
        return;
      }

      try {
        const res = await fetch(apiUrl('/api/translate'), {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({text: clean, target: targetMode}),
        });

        if (!res.ok) {
          if (res.status === 404 || res.status === 503) {
            const offlineRes = await resolveOfflineResult(clean);
            setActiveResult(offlineRes);
            onSaveTranslation(offlineRes);
            return;
          }
          const payload = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          throw new Error(payload.error || 'Error de red al traducir.');
        }

        const data = (await res.json()) as {
          sourceEs: string;
          englishText: string;
          englishPhonetic: string;
          chineseSimplified: string;
          chinesePinyin: string;
          contextNote: string;
        };

        const result: TranslationResult = {
          id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          sourceEs: data.sourceEs || clean,
          targetLang: targetMode,
          englishText: data.englishText,
          englishPhonetic: data.englishPhonetic,
          chineseSimplified: data.chineseSimplified,
          chinesePinyin: data.chinesePinyin,
          contextNote: data.contextNote,
          source: 'ai',
          isFavorite: false,
          createdAt: Date.now(),
        };

        setActiveResult(result);
        onSaveTranslation(result);
      } catch (err) {
        const offlineRes = await resolveOfflineResult(clean);
        setActiveResult(offlineRes);
        onSaveTranslation(offlineRes);
        setTranslateError(
          err instanceof Error
            ? `${err.message} Se usó el motor offline.`
            : 'Sin respuesta del servidor; se usó el modo offline.',
        );
      } finally {
        setIsTranslating(false);
      }
    },
    [effectiveOffline, onSaveTranslation, resolveOfflineResult, targetMode],
  );

  const handleVoiceResult = useCallback(
    (transcript: string) => {
      setSourceText(transcript);
      void runTranslation(transcript);
    },
    [runTranslation],
  );

  const voice = useVoiceCapture({
    language: 'es',
    preferOffline: effectiveOffline,
    onResult: handleVoiceResult,
  });

  const handlePlayAudio = async (
    text: string,
    lang: 'en' | 'zh',
    key: string,
  ) => {
    setSpeakingLang(key);
    try {
      await speakText(text, lang, {
        slow: slowSpeech,
        useOnlineTTS: !effectiveOffline,
      });
    } finally {
      setSpeakingLang((prev) => (prev === key ? null : prev));
    }
  };

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const displayedHistory = useMemo(() => {
    if (historyTab === 'favorites') {
      return history.filter((item) => item.isFavorite);
    }
    return history.slice(0, 12);
  }, [history, historyTab]);

  const currentFavoriteState = useMemo(() => {
    if (!activeResult) return false;
    return (
      history.find((h) => h.id === activeResult.id)?.isFavorite ??
      activeResult.isFavorite
    );
  }, [activeResult, history]);

  const formatTimer = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const rem = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  };

  const sourceLabel = (source: TranslationResult['source']) => {
    switch (source) {
      case 'ai':
        return 'Traducción IA en línea';
      case 'offline-neural':
        return 'Paquete Offline · Traducción local en dispositivo';
      case 'offline-exact':
        return 'Diccionario offline · Coincidencia exacta';
      case 'offline-composed':
        return 'Motor offline · Oración compuesta';
      case 'offline-similar':
        return 'Diccionario offline · Frase cercana';
    }
  };

  return (
    <div className="space-y-5">
      {/* Workspace Toolbar: Target selector + Quick travel controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          className="inline-flex rounded-xl bg-slate-200/70 dark:bg-slate-800 p-1 self-start"
          role="group"
          aria-label="Idioma de destino"
        >
          {(
            [
              {id: 'both', label: 'Ambos (EN + 中文)'},
              {id: 'en', label: 'Español → Inglés'},
              {id: 'zh', label: 'Español → Chino'},
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTargetMode(opt.id)}
              className={`min-h-[40px] rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                targetMode === opt.id
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleSlowSpeech}
            aria-pressed={slowSpeech}
            className={`min-h-[40px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              slowSpeech
                ? 'border-[#1D4ED8] bg-blue-50 dark:bg-blue-950/60 text-[#1D4ED8] dark:text-blue-300'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            Voz lenta {slowSpeech ? '0.75x activa' : '1.0x'}
          </button>

          <button
            type="button"
            onClick={onToggleForceOffline}
            aria-pressed={forceOffline}
            className={`min-h-[40px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              forceOffline
                ? 'border-amber-500 dark:border-amber-600 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {forceOffline ? 'Modo Offline: Activado' : 'Usar solo Offline'}
          </button>
        </div>
      </div>

      {/* Quick Travel Tools Row: Conversation · Live Subtitles · Camera OCR · Draw Hanzi · Emergency Card */}
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => setShowConversation(true)}
          className="flex-1 min-w-[185px] min-h-[48px] flex items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-[#1D4ED8] dark:hover:border-blue-500 transition-colors whitespace-nowrap"
        >
          <ArrowLeftRight className="h-4 w-4 text-[#1D4ED8] dark:text-blue-400 shrink-0" />
          Conversación (Ida y Vuelta)
        </button>

        <button
          type="button"
          onClick={() => setShowLiveSubtitles(true)}
          className="flex-1 min-w-[185px] min-h-[48px] flex items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-indigo-500 dark:hover:border-indigo-400 transition-colors whitespace-nowrap"
        >
          <Captions className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          Subtítulos en vivo
        </button>

        <button
          type="button"
          onClick={() => setShowCameraOcr(true)}
          className="flex-1 min-w-[185px] min-h-[48px] flex items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-[#047857] dark:hover:border-emerald-500 transition-colors whitespace-nowrap"
        >
          <Camera className="h-4 w-4 text-[#047857] dark:text-emerald-400 shrink-0" />
          Traducir Cartel / Menú
        </button>

        <button
          type="button"
          onClick={() => setShowHandwriting(true)}
          className="flex-1 min-w-[185px] min-h-[48px] flex items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-[#B91C1C] dark:hover:border-red-500 transition-colors whitespace-nowrap"
        >
          <PenTool className="h-4 w-4 text-[#B91C1C] dark:text-red-400 shrink-0" />
          Dibujar Chino 汉字
        </button>

        <button
          type="button"
          onClick={() => setShowEmergency(true)}
          className="flex-1 min-w-[185px] min-h-[48px] flex items-center justify-center gap-2 rounded-2xl border border-red-200 dark:border-red-900/70 bg-red-50/70 dark:bg-red-950/30 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#B91C1C] dark:text-red-300 hover:bg-red-100/70 dark:hover:bg-red-950/60 transition-colors whitespace-nowrap"
        >
          <ShieldAlert className="h-4 w-4 shrink-0" />
          Tarjeta de Emergencia
        </button>
      </div>

      {/* Main 2-column responsive layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left column: Input + Results */}
        <div className="space-y-5 lg:col-span-7">
          {/* Spanish Input Card */}
          <section
            aria-label="Entrada en español"
            className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="source-es-input"
                className="text-sm font-semibold text-slate-800 dark:text-slate-100"
              >
                Español · Habla o escribe tu frase
              </label>
              {sourceText && (
                <button
                  type="button"
                  onClick={() => {
                    setSourceText('');
                    setTranslateError(null);
                  }}
                  className="min-h-[36px] rounded-lg px-2.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-100"
                >
                  Limpiar
                </button>
              )}
            </div>

            <textarea
              id="source-es-input"
              rows={3}
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void runTranslation(sourceText);
                }
              }}
              placeholder="Ej. ¿Dónde está la estación de metro más cercana?"
              className="mt-2.5 w-full resize-none rounded-2xl border border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-950 p-3.5 text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#1D4ED8] focus:bg-white dark:focus:bg-slate-950 focus:outline-none"
            />

            {/* Quick travel phrases */}
            <div className="mt-3 flex flex-wrap gap-2">
              {QUICK_TRAVEL_PROMPTS.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => {
                    setSourceText(phrase);
                    void runTranslation(phrase);
                  }}
                  className="min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors hover:border-[#1D4ED8] dark:hover:border-blue-400 hover:text-[#1D4ED8] dark:hover:text-blue-300"
                >
                  {phrase}
                </button>
              ))}
            </div>

            {(voice.error || translateError) && (
              <p
                role="alert"
                className="mt-3 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200"
              >
                {voice.error || translateError}
              </p>
            )}

            {!offlineAiReady && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-300">
                <span>
                  ¿Quieres traducir voz y texto libre sin internet en Android?
                </span>
                <button
                  type="button"
                  onClick={onOpenOfflineHub}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  Descargar Paquete Offline
                </button>
              </div>
            )}

            {/* Primary Thumb Controls */}
            <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => void voice.start()}
                disabled={voice.isProcessing}
                className={`flex-1 min-h-[48px] inline-flex items-center justify-center gap-2.5 rounded-2xl px-5 py-3 text-sm font-semibold transition-all active:scale-[0.99] whitespace-nowrap ${
                  voice.isRecording
                    ? 'bg-[#B91C1C] text-white hover:bg-[#991B1B]'
                    : 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF]'
                } disabled:opacity-60`}
              >
                {voice.isProcessing ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                    {effectiveOffline
                      ? 'Transcribiendo offline...'
                      : 'Transcribiendo voz...'}
                  </>
                ) : voice.isRecording ? (
                  <>
                    <Square className="h-4 w-4 fill-current" aria-hidden="true" />
                    <span>
                      Detener grabación ·{' '}
                      <span className="font-mono tabular-nums">
                        {formatTimer(voice.elapsedSec)}
                      </span>
                    </span>
                  </>
                ) : (
                  <>
                    <Mic className="h-5 w-5" aria-hidden="true" />
                    {effectiveOffline && offlineAiReady
                      ? 'Hablar en español (Offline)'
                      : 'Hablar en español'}
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => void runTranslation(sourceText)}
                disabled={!sourceText.trim() || isTranslating}
                className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-900 dark:bg-slate-800 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800 dark:hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0"
              >
                {isTranslating ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="h-4 w-4" aria-hidden="true" />
                )}
                Traducir
              </button>
            </div>
          </section>

          {/* Translation Output Cards */}
          {activeResult ? (
            <section aria-label="Resultado de traducción" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {sourceLabel(activeResult.source)}
                  <span aria-hidden="true"> · </span>
                  <span>“{activeResult.sourceEs}”</span>
                </span>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(activeResult.id)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    currentFavoriteState
                      ? 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <Star
                    className={`h-4 w-4 ${currentFavoriteState ? 'fill-amber-500 text-amber-500' : ''}`}
                    aria-hidden="true"
                  />
                  {currentFavoriteState ? 'Guardada' : 'Guardar frase'}
                </button>
              </div>

              {/* English Card */}
              {(targetMode === 'both' || targetMode === 'en') && (
                <article className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
                    <span>Inglés · Estados Unidos</span>
                    <span className="font-mono text-slate-400 dark:text-slate-500">EN-US</span>
                  </div>

                  <p className="mt-2.5 text-xl sm:text-2xl font-bold leading-snug text-slate-900 dark:text-slate-100">
                    {activeResult.englishText}
                  </p>

                  {activeResult.englishPhonetic && (
                    <p className="mt-2 font-mono text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                      {activeResult.englishPhonetic}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void handlePlayAudio(
                          activeResult.englishText,
                          'en',
                          `res-en-${activeResult.id}`,
                        )
                      }
                      className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 px-4 py-2 text-sm font-semibold text-[#1D4ED8] dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors whitespace-nowrap"
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                      {speakingLang === `res-en-${activeResult.id}`
                        ? 'Reproduciendo...'
                        : 'Escuchar'}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void handleCopy(activeResult.englishText, 'en')
                      }
                      className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap"
                    >
                      {copiedKey === 'en' ? (
                        <>
                          <Check className="h-4 w-4 text-[#047857] dark:text-emerald-400" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          Copiar
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setFullscreenCard({
                          lang: 'en',
                          main: activeResult.englishText,
                          sub: activeResult.englishPhonetic,
                          es: activeResult.sourceEs,
                        })
                      }
                      className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap"
                    >
                      <Maximize2 className="h-4 w-4" aria-hidden="true" />
                      Mostrar grande
                    </button>
                  </div>
                </article>
              )}

              {/* Chinese Simplified Card */}
              {(targetMode === 'both' || targetMode === 'zh') && (
                <article className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#B91C1C] dark:text-red-400">
                    <span>Chino Mandarín Simplificado · 简体中文</span>
                    <span className="font-mono text-slate-400 dark:text-slate-500">ZH-CN</span>
                  </div>

                  <p className="mt-2.5 text-2xl sm:text-3xl font-bold leading-snug tracking-wide text-slate-900 dark:text-slate-100">
                    {activeResult.chineseSimplified}
                  </p>

                  {activeResult.chinesePinyin && (
                    <p className="mt-2 text-base font-medium text-[#B91C1C] dark:text-red-400">
                      {activeResult.chinesePinyin}
                    </p>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void handlePlayAudio(
                          activeResult.chineseSimplified,
                          'zh',
                          `res-zh-${activeResult.id}`,
                        )
                      }
                      className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-red-50 dark:bg-red-950/60 px-4 py-2 text-sm font-semibold text-[#B91C1C] dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/60 transition-colors whitespace-nowrap"
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                      {speakingLang === `res-zh-${activeResult.id}`
                        ? 'Reproduciendo...'
                        : 'Escuchar'}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        void handleCopy(
                          `${activeResult.chineseSimplified} (${activeResult.chinesePinyin})`,
                          'zh',
                        )
                      }
                      className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap"
                    >
                      {copiedKey === 'zh' ? (
                        <>
                          <Check className="h-4 w-4 text-[#047857] dark:text-emerald-400" />
                          Copiado
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          Copiar
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setFullscreenCard({
                          lang: 'zh',
                          main: activeResult.chineseSimplified,
                          sub: activeResult.chinesePinyin,
                          es: activeResult.sourceEs,
                        })
                      }
                      className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap"
                    >
                      <Maximize2 className="h-4 w-4" aria-hidden="true" />
                      Mostrar grande
                    </button>
                  </div>
                </article>
              )}

              {activeResult.contextNote && (
                <p className="px-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                  Nota de uso: {activeResult.contextNote}
                </p>
              )}
            </section>
          ) : (
            <section className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/60 p-6 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Dicta con el micrófono o toca una frase rápida para ver al instante la traducción al inglés y chino simplificado con Pinyin y audio.
              </p>
            </section>
          )}
        </div>

        {/* Right column: Saved & Offline-Cached History */}
        <aside className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Historial sin conexión
            </h2>
            <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5">
              <button
                type="button"
                onClick={() => setHistoryTab('recent')}
                className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                  historyTab === 'recent'
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Recientes
              </button>
              <button
                type="button"
                onClick={() => setHistoryTab('favorites')}
                className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-semibold transition-colors ${
                  historyTab === 'favorites'
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Favoritas
              </button>
            </div>
          </div>

          {displayedHistory.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              {historyTab === 'favorites'
                ? 'Aún no guardas frases favoritas. Toca la estrella en cualquier traducción para tenerla siempre a mano.'
                : 'Tus traducciones recientes quedan guardadas aquí automáticamente para consultarlas sin internet.'}
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {displayedHistory.map((item) => (
                <li key={item.id} className="py-3 first:pt-2 last:pb-1">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSourceText(item.sourceEs);
                        setActiveResult(item);
                      }}
                      className="text-left flex-1 min-w-0 group"
                    >
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400 truncate">
                        {item.sourceEs}
                      </p>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 truncate">
                        {item.englishText}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-300 truncate">
                        {item.chineseSimplified} ·{' '}
                        <span className="text-[#B91C1C] dark:text-red-400">
                          {item.chinesePinyin}
                        </span>
                      </p>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          void handlePlayAudio(
                            item.englishText,
                            'en',
                            `hist-en-${item.id}`,
                          )
                        }
                        title="Escuchar en inglés"
                        aria-label={`Escuchar ${item.englishText} en inglés`}
                        className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-xs font-bold text-[#1D4ED8] dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60"
                      >
                        EN
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handlePlayAudio(
                            item.chineseSimplified,
                            'zh',
                            `hist-zh-${item.id}`,
                          )
                        }
                        title="Escuchar en chino"
                        aria-label={`Escuchar ${item.chineseSimplified} en chino`}
                        className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-xs font-bold text-[#B91C1C] dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60"
                      >
                        中文
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFavorite(item.id)}
                        aria-label="Alternar favorito"
                        className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Star
                          className={`h-4 w-4 ${item.isFavorite ? 'fill-amber-500 text-amber-500' : ''}`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteHistory(item.id)}
                        aria-label="Eliminar del historial"
                        className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-red-600 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>

      {/* Fullscreen "Show to Local" Card Modal */}
      {fullscreenCard && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-between bg-slate-950 p-6 text-white"
          role="dialog"
          aria-modal="true"
          aria-label="Tarjeta en pantalla completa"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-300">
              {fullscreenCard.lang === 'zh'
                ? 'Chino Mandarín Simplificado'
                : 'Inglés'}
            </span>
            <button
              type="button"
              onClick={() => setFullscreenCard(null)}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
              aria-label="Cerrar pantalla completa"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <div className="mx-auto max-w-2xl text-center space-y-5">
            <p className="text-4xl sm:text-6xl font-bold leading-tight tracking-wide">
              {fullscreenCard.main}
            </p>
            {fullscreenCard.sub && (
              <p className="text-lg sm:text-2xl text-amber-300 font-medium">
                {fullscreenCard.sub}
              </p>
            )}
            <p className="text-sm sm:text-base text-slate-400">
              {fullscreenCard.es}
            </p>
          </div>

          <div className="mx-auto flex w-full max-w-md gap-3">
            <button
              type="button"
              onClick={() =>
                void handlePlayAudio(
                  fullscreenCard.main,
                  fullscreenCard.lang,
                  'fullscreen',
                )
              }
              className="flex-1 min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#1D4ED8] text-base font-semibold text-white hover:bg-[#1E40AF]"
            >
              <Volume2 className="h-5 w-5" />
              Reproducir voz
            </button>
          </div>
        </div>
      )}

      {showConversation && (
        <ConversationModal
          isOnline={isOnline}
          forceOffline={forceOffline}
          slowSpeech={slowSpeech}
          history={history}
          onSaveTranslation={onSaveTranslation}
          onClose={() => setShowConversation(false)}
        />
      )}

      {showCameraOcr && (
        <CameraOcrModal
          isOnline={isOnline}
          forceOffline={forceOffline}
          onClose={() => setShowCameraOcr(false)}
        />
      )}

      {showEmergency && (
        <EmergencyCardModal
          data={emergencyCard}
          isOnline={isOnline}
          forceOffline={forceOffline}
          onSaveData={onSaveEmergencyCard}
          onClose={() => setShowEmergency(false)}
        />
      )}

      {showLiveSubtitles && (
        <LiveSubtitlesModal
          isOnline={isOnline}
          forceOffline={forceOffline}
          slowSpeech={slowSpeech}
          history={history}
          onSaveTranslation={onSaveTranslation}
          onClose={() => setShowLiveSubtitles(false)}
        />
      )}

      {showHandwriting && (
        <ChineseHandwritingModal
          isOnline={isOnline}
          forceOffline={forceOffline}
          onSaveTranslation={onSaveTranslation}
          onClose={() => setShowHandwriting(false)}
        />
      )}
    </div>
  );
};
