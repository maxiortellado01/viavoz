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
import {
  translateOffline,
  translateReverseOffline,
} from '../services/offlineEngine';
import {
  isOfflineAiPackReady,
  translateTextOfflineAI,
} from '../services/offlinePackManager';
import {speakText, stopSpeaking} from '../services/speechService';
import type {
  EmergencyCardData,
  TranslationDirection,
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

type TranslatorPair = 'en' | 'zh';
type PairDirection = 'es-to-foreign' | 'foreign-to-es';

const QUICK_PROMPTS_BY_DIRECTION: Record<TranslationDirection, string[]> = {
  'es-en': [
    '¿Dónde está el baño, por favor?',
    'La cuenta, por favor',
    '¿Cuánto cuesta esto?',
    '¿Cuál es la contraseña del Wi-Fi?',
    'Necesito un taxi al aeropuerto',
  ],
  'en-es': [
    'How much does this cost?',
    'Check, please',
    'Where is the subway station?',
    'Do you take credit cards?',
    'Wait here, please',
  ],
  'es-zh': [
    '¿Dónde está el baño, por favor?',
    'Sin picante, por favor',
    'La cuenta, por favor',
    '¿Cuánto cuesta esto?',
    'Necesito un taxi al aeropuerto',
  ],
  'zh-es': [
    '多少钱？',
    '厕所在哪里？',
    '请给我菜单',
    '不要辣',
    '可以刷卡吗？',
  ],
};

function matchesPair(item: TranslationResult, pair: TranslatorPair): boolean {
  if (item.direction === 'es-en' || item.direction === 'en-es') {
    return pair === 'en';
  }
  if (item.direction === 'es-zh' || item.direction === 'zh-es') {
    return pair === 'zh';
  }
  if (pair === 'en') {
    return item.targetLang !== 'zh' && Boolean(item.englishText);
  }
  return (
    (item.targetLang === 'zh' || item.targetLang === 'both') &&
    Boolean(item.chineseSimplified)
  );
}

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
  const [activeTranslator, setActiveTranslator] =
    useState<TranslatorPair>('en');
  const [directionByLang, setDirectionByLang] = useState<{
    en: PairDirection;
    zh: PairDirection;
  }>({
    en: 'es-to-foreign',
    zh: 'es-to-foreign',
  });
  const [draftsByLang, setDraftsByLang] = useState<{en: string; zh: string}>({
    en: '',
    zh: '',
  });
  const [resultsByLang, setResultsByLang] = useState<{
    en: TranslationResult | null;
    zh: TranslationResult | null;
  }>(() => ({
    en: history.find((item) => matchesPair(item, 'en')) || null,
    zh: history.find((item) => matchesPair(item, 'zh')) || null,
  }));

  const [isTranslating, setIsTranslating] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [speakingLang, setSpeakingLang] = useState<string | null>(null);
  const [historyTab, setHistoryTab] = useState<'recent' | 'favorites'>('recent');
  const [fullscreenCard, setFullscreenCard] = useState<{
    lang: 'es' | 'en' | 'zh';
    main: string;
    sub: string;
    sourceNote: string;
  } | null>(null);
  const [showConversation, setShowConversation] = useState(false);
  const [showCameraOcr, setShowCameraOcr] = useState(false);
  const [showEmergency, setShowEmergency] = useState(false);
  const [showLiveSubtitles, setShowLiveSubtitles] = useState(false);
  const [showHandwriting, setShowHandwriting] = useState(false);

  const pairDirection = directionByLang[activeTranslator];
  const isReverse = pairDirection === 'foreign-to-es';
  const sourceLang: 'es' | 'en' | 'zh' = isReverse ? activeTranslator : 'es';
  const directionKey: TranslationDirection = isReverse
    ? activeTranslator === 'en'
      ? 'en-es'
      : 'zh-es'
    : activeTranslator === 'en'
      ? 'es-en'
      : 'es-zh';
  const sourceText = draftsByLang[activeTranslator];
  const activeResult = resultsByLang[activeTranslator];

  const setSourceText = useCallback(
    (next: string) => {
      setDraftsByLang((prev) => ({...prev, [activeTranslator]: next}));
    },
    [activeTranslator],
  );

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

  const resolveOfflineForward = useCallback(
    async (clean: string, pair: TranslatorPair): Promise<TranslationResult> => {
      const dir: TranslationDirection = pair === 'en' ? 'es-en' : 'es-zh';
      const quickMatch = translateOffline(clean, pair, history);
      if (quickMatch.source === 'offline-exact') {
        return {...quickMatch, direction: dir};
      }

      if (offlineAiReady) {
        try {
          const neural = await translateTextOfflineAI(clean, pair);
          if (neural.englishText || neural.chineseSimplified) {
            return {
              id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
              sourceEs: clean,
              targetLang: pair,
              direction: dir,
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

      return {...quickMatch, direction: dir};
    },
    [history, offlineAiReady],
  );

  const resolveOfflineReverse = useCallback(
    (clean: string, pair: TranslatorPair): TranslationResult => {
      const dir: TranslationDirection = pair === 'en' ? 'en-es' : 'zh-es';
      const offline = translateReverseOffline(clean, pair, history);

      if (offline.unmatched) {
        return {
          id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          sourceEs: clean,
          targetLang: pair,
          direction: dir,
          englishText: pair === 'en' ? clean : '',
          englishPhonetic: '',
          chineseSimplified: pair === 'zh' ? clean : '',
          chinesePinyin: '',
          contextNote: `Esta frase libre en ${pair === 'en' ? 'inglés' : 'chino'} no está en el diccionario básico sin conexión. Para traducir frases inversas abiertas, conéctate a internet (con Servidor IA) o usa frases más cortas.`,
          source: 'offline-unmatched',
          isFavorite: false,
          createdAt: Date.now(),
        };
      }

      return {
        id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        sourceEs: offline.spanishText,
        targetLang: pair,
        direction: dir,
        englishText: pair === 'en' ? offline.detectedOriginal || clean : '',
        englishPhonetic: pair === 'en' ? offline.romanization : '',
        chineseSimplified: pair === 'zh' ? offline.detectedOriginal || clean : '',
        chinesePinyin: pair === 'zh' ? offline.romanization : '',
        contextNote: offline.contextNote,
        source: offline.source,
        isFavorite: false,
        createdAt: Date.now(),
      };
    },
    [history],
  );

  const runTranslation = useCallback(
    async (
      textToTranslate: string,
      overridePair?: TranslatorPair,
      overrideDirection?: PairDirection,
    ) => {
      const clean = textToTranslate.trim();
      if (!clean) return;

      const pair = overridePair ?? activeTranslator;
      const dirMode = overrideDirection ?? directionByLang[pair];
      const reverse = dirMode === 'foreign-to-es';
      const dir: TranslationDirection = reverse
        ? pair === 'en'
          ? 'en-es'
          : 'zh-es'
        : pair === 'en'
          ? 'es-en'
          : 'es-zh';

      const storeResult = (res: TranslationResult, saveToHistory: boolean) => {
        setResultsByLang((prev) => ({...prev, [pair]: res}));
        if (saveToHistory) {
          onSaveTranslation(res);
        }
      };

      setTranslateError(null);
      setIsTranslating(true);

      if (effectiveOffline || !hasOnlineAiBackend()) {
        const offlineRes = reverse
          ? resolveOfflineReverse(clean, pair)
          : await resolveOfflineForward(clean, pair);
        storeResult(offlineRes, offlineRes.source !== 'offline-unmatched');
        setIsTranslating(false);
        return;
      }

      try {
        if (reverse) {
          const res = await fetch(apiUrl('/api/translate-reverse'), {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({text: clean, fromLang: pair}),
          });

          if (!res.ok) {
            if (res.status === 404 || res.status === 503) {
              const offlineRes = resolveOfflineReverse(clean, pair);
              storeResult(offlineRes, offlineRes.source !== 'offline-unmatched');
              return;
            }
            const payload = (await res.json().catch(() => ({}))) as {
              error?: string;
            };
            throw new Error(payload.error || 'Error de red al traducir.');
          }

          const data = (await res.json()) as {
            spanishText: string;
            detectedOriginal: string;
            romanization: string;
            contextNote: string;
          };

          const detected = data.detectedOriginal || clean;
          const result: TranslationResult = {
            id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            sourceEs: data.spanishText || clean,
            targetLang: pair,
            direction: dir,
            englishText: pair === 'en' ? detected : '',
            englishPhonetic: pair === 'en' ? data.romanization || '' : '',
            chineseSimplified: pair === 'zh' ? detected : '',
            chinesePinyin: pair === 'zh' ? data.romanization || '' : '',
            contextNote: data.contextNote || '',
            source: 'ai',
            isFavorite: false,
            createdAt: Date.now(),
          };
          storeResult(result, true);
        } else {
          const res = await fetch(apiUrl('/api/translate'), {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({text: clean, target: pair}),
          });

          if (!res.ok) {
            if (res.status === 404 || res.status === 503) {
              const offlineRes = await resolveOfflineForward(clean, pair);
              storeResult(offlineRes, offlineRes.source !== 'offline-unmatched');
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
            targetLang: pair,
            direction: dir,
            englishText: pair === 'en' ? data.englishText : '',
            englishPhonetic: pair === 'en' ? data.englishPhonetic : '',
            chineseSimplified: pair === 'zh' ? data.chineseSimplified : '',
            chinesePinyin: pair === 'zh' ? data.chinesePinyin : '',
            contextNote: data.contextNote || '',
            source: 'ai',
            isFavorite: false,
            createdAt: Date.now(),
          };
          storeResult(result, true);
        }
      } catch (err) {
        const offlineRes = reverse
          ? resolveOfflineReverse(clean, pair)
          : await resolveOfflineForward(clean, pair);
        storeResult(offlineRes, offlineRes.source !== 'offline-unmatched');
        setTranslateError(
          err instanceof Error
            ? `${err.message} Se usó el motor offline.`
            : 'Sin respuesta del servidor; se usó el modo offline.',
        );
      } finally {
        setIsTranslating(false);
      }
    },
    [
      activeTranslator,
      directionByLang,
      effectiveOffline,
      onSaveTranslation,
      resolveOfflineForward,
      resolveOfflineReverse,
    ],
  );

  const handleVoiceResult = useCallback(
    (transcript: string) => {
      setSourceText(transcript);
      void runTranslation(transcript);
    },
    [runTranslation, setSourceText],
  );

  const voice = useVoiceCapture({
    language: sourceLang,
    preferOffline: effectiveOffline,
    onResult: handleVoiceResult,
  });

  const handleSwitchTranslator = (pair: TranslatorPair) => {
    if (pair === activeTranslator) return;
    stopSpeaking();
    setTranslateError(null);
    setActiveTranslator(pair);
    setResultsByLang((prev) => ({
      ...prev,
      [pair]: prev[pair] || history.find((item) => matchesPair(item, pair)) || null,
    }));
  };

  const handleSelectDirection = (nextDir: PairDirection) => {
    if (nextDir === pairDirection) return;
    setTranslateError(null);
    setDirectionByLang((prev) => ({...prev, [activeTranslator]: nextDir}));
  };

  const handleSwapDirection = () => {
    const nextDir: PairDirection = isReverse ? 'es-to-foreign' : 'foreign-to-es';
    setTranslateError(null);
    setDirectionByLang((prev) => ({...prev, [activeTranslator]: nextDir}));

    if (activeResult && activeResult.source !== 'offline-unmatched') {
      const flippedText = isReverse
        ? activeResult.sourceEs
        : activeTranslator === 'en'
          ? activeResult.englishText
          : activeResult.chineseSimplified;
      if (flippedText.trim()) {
        setDraftsByLang((prev) => ({
          ...prev,
          [activeTranslator]: flippedText.trim(),
        }));
      }
    }
  };

  const handlePlayAudio = async (
    text: string,
    lang: 'es' | 'en' | 'zh',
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

  const pairHistory = useMemo(() => {
    return history.filter((item) => matchesPair(item, activeTranslator));
  }, [activeTranslator, history]);

  const displayedHistory = useMemo(() => {
    if (historyTab === 'favorites') {
      return pairHistory.filter((item) => item.isFavorite);
    }
    return pairHistory.slice(0, 12);
  }, [historyTab, pairHistory]);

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
        return 'Diccionario offline · Frase equivalente';
      case 'offline-unmatched':
        return 'Diccionario básico · Frase libre sin traducir';
    }
  };

  const isChineseSection = activeTranslator === 'zh';
  const foreignLabel = isChineseSection ? 'Chino (中文)' : 'Inglés';
  const foreignShort = isChineseSection ? '中文' : 'EN';
  const quickPrompts = QUICK_PROMPTS_BY_DIRECTION[directionKey];

  const inputTitle = isReverse
    ? isChineseSection
      ? 'Chino (中文) · Habla o escribe para traducir al español'
      : 'Inglés · Habla o escribe para traducir al español'
    : isChineseSection
      ? 'Español · Habla o escribe para traducir al chino'
      : 'Español · Habla o escribe para traducir al inglés';

  const inputPlaceholder =
    directionKey === 'es-en'
      ? 'Ej. ¿Dónde está la estación de metro más cercana?'
      : directionKey === 'en-es'
        ? 'Ej. Where is the nearest subway station?'
        : directionKey === 'es-zh'
          ? 'Ej. ¿Cuánto cuesta el boleto al aeropuerto?'
          : 'Ej. 请问地铁站在哪里？ (o en Pinyin: qingwen ditie zhan zai nali)';

  const micLabel = isReverse
    ? isChineseSection
      ? 'Hablar en chino (中文)'
      : 'Hablar en inglés'
    : effectiveOffline && offlineAiReady
      ? 'Hablar en español (Offline)'
      : 'Hablar en español';

  const showReverseResult = activeResult
    ? activeResult.direction
      ? activeResult.direction.endsWith('-es')
      : isReverse
    : false;

  const historyDirectionTag = (item: TranslationResult) => {
    if (item.direction === 'en-es') return 'EN → ES';
    if (item.direction === 'zh-es') return '中文 → ES';
    return activeTranslator === 'en' ? 'ES → EN' : 'ES → 中文';
  };

  return (
    <div className="space-y-5">
      {/* Top Separator: 2 Completely Separate Bidirectional Translators + Utility Controls */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-200/80 dark:bg-slate-800 p-1.5 w-full lg:w-auto lg:min-w-[430px]"
          role="tablist"
          aria-label="Apartados de traducción"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTranslator === 'en'}
            onClick={() => handleSwitchTranslator('en')}
            className={`min-h-[46px] rounded-xl px-3 sm:px-5 py-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 flex items-center justify-center gap-2 ${
              activeTranslator === 'en'
                ? 'bg-[#1D4ED8] text-white shadow-xs'
                : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            <span>Inglés ↔ Español</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTranslator === 'zh'}
            onClick={() => handleSwitchTranslator('zh')}
            className={`min-h-[46px] rounded-xl px-3 sm:px-5 py-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0 flex items-center justify-center gap-2 ${
              activeTranslator === 'zh'
                ? 'bg-[#B91C1C] text-white shadow-xs'
                : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            <span>Chino (中文) ↔ Español</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleSlowSpeech}
            aria-pressed={slowSpeech}
            className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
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
            className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              forceOffline
                ? 'border-amber-500 dark:border-amber-600 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {forceOffline ? 'Modo Offline: Activado' : 'Usar solo Offline'}
          </button>
        </div>
      </div>

      {/* Quick Travel Tools Row */}
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => setShowConversation(true)}
          className="flex-1 min-w-[185px] min-h-[48px] flex items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-[#1D4ED8] dark:hover:border-blue-500 transition-colors whitespace-nowrap"
        >
          <ArrowLeftRight className="h-4 w-4 text-[#1D4ED8] dark:text-blue-400 shrink-0" />
          Conversación ({foreignShort} ↔ ES)
        </button>

        <button
          type="button"
          onClick={() => setShowLiveSubtitles(true)}
          className="flex-1 min-w-[185px] min-h-[48px] flex items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-indigo-500 dark:hover:border-indigo-400 transition-colors whitespace-nowrap"
        >
          <Captions className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
          Subtítulos ({foreignShort} → ES)
        </button>

        <button
          type="button"
          onClick={() => setShowCameraOcr(true)}
          className="flex-1 min-w-[185px] min-h-[48px] flex items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-[#047857] dark:hover:border-emerald-500 transition-colors whitespace-nowrap"
        >
          <Camera className="h-4 w-4 text-[#047857] dark:text-emerald-400 shrink-0" />
          Traducir Cartel / Menú
        </button>

        {isChineseSection && (
          <button
            type="button"
            onClick={() => setShowHandwriting(true)}
            className="flex-1 min-w-[185px] min-h-[48px] flex items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-[#B91C1C] dark:hover:border-red-500 transition-colors whitespace-nowrap"
          >
            <PenTool className="h-4 w-4 text-[#B91C1C] dark:text-red-400 shrink-0" />
            Dibujar Chino 汉字
          </button>
        )}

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
        {/* Left column: Bidirectional Direction Switcher + Input + Single Result */}
        <div className="space-y-5 lg:col-span-7">
          <section
            aria-label={`Traductor ${foreignLabel} y Español`}
            className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-xs space-y-4"
          >
            {/* Bidirectional Direction Bar */}
            <div
              className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5 rounded-2xl bg-slate-100 dark:bg-slate-800/90 p-1.5"
              role="group"
              aria-label={`Dirección de traducción ${foreignLabel}`}
            >
              <button
                type="button"
                onClick={() => handleSelectDirection('es-to-foreign')}
                aria-pressed={!isReverse}
                className={`min-h-[44px] rounded-xl px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap truncate ${
                  !isReverse
                    ? isChineseSection
                      ? 'bg-white dark:bg-slate-950 text-[#B91C1C] dark:text-red-400 shadow-xs'
                      : 'bg-white dark:bg-slate-950 text-[#1D4ED8] dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Español → {foreignLabel}
              </button>

              <button
                type="button"
                onClick={handleSwapDirection}
                title="Invertir dirección de idiomas"
                aria-label="Invertir dirección de idiomas"
                className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => handleSelectDirection('foreign-to-es')}
                aria-pressed={isReverse}
                className={`min-h-[44px] rounded-xl px-2.5 sm:px-3 py-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap truncate ${
                  isReverse
                    ? isChineseSection
                      ? 'bg-white dark:bg-slate-950 text-[#B91C1C] dark:text-red-400 shadow-xs'
                      : 'bg-white dark:bg-slate-950 text-[#1D4ED8] dark:text-blue-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {foreignLabel} → Español
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="translator-source-input"
                  className="text-sm font-semibold text-slate-800 dark:text-slate-100"
                >
                  {inputTitle}
                </label>
                {sourceText && (
                  <button
                    type="button"
                    onClick={() => {
                      setSourceText('');
                      setTranslateError(null);
                    }}
                    className="min-h-[36px] rounded-lg px-2.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-100 whitespace-nowrap shrink-0"
                  >
                    Limpiar
                  </button>
                )}
              </div>

              <textarea
                id="translator-source-input"
                rows={3}
                value={sourceText}
                onChange={(e) => setSourceText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void runTranslation(sourceText);
                  }
                }}
                placeholder={inputPlaceholder}
                className={`mt-2.5 w-full resize-none rounded-2xl border border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-950 p-3.5 text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-950 focus:outline-none ${
                  isChineseSection
                    ? 'focus:border-[#B91C1C]'
                    : 'focus:border-[#1D4ED8]'
                }`}
              />

              {/* Quick sample phrases for the active pair + direction */}
              <div className="mt-3 flex flex-wrap gap-2">
                {quickPrompts.map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    onClick={() => {
                      setSourceText(phrase);
                      void runTranslation(phrase);
                    }}
                    className={`min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors ${
                      isChineseSection
                        ? 'hover:border-[#B91C1C] dark:hover:border-red-400 hover:text-[#B91C1C] dark:hover:text-red-300'
                        : 'hover:border-[#1D4ED8] dark:hover:border-blue-400 hover:text-[#1D4ED8] dark:hover:text-blue-300'
                    }`}
                  >
                    {phrase}
                  </button>
                ))}
              </div>
            </div>

            {(voice.error || translateError) && (
              <p
                role="alert"
                className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200"
              >
                {voice.error || translateError}
              </p>
            )}

            {!offlineAiReady && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-300">
                <span>
                  {!hasOnlineAiBackend()
                    ? 'Modo diccionario básico activo: descarga el Paquete Offline (o configura Servidor IA) para traducir cualquier oración libre.'
                    : '¿Quieres traducir voz y texto libre sin internet en Android?'}
                </span>
                <button
                  type="button"
                  onClick={onOpenOfflineHub}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#1D4ED8] dark:text-blue-400 hover:underline whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  {!hasOnlineAiBackend()
                    ? 'Activar en APK / Offline'
                    : 'Descargar Paquete Offline'}
                </button>
              </div>
            )}

            {/* Primary Thumb Controls */}
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => void voice.start()}
                disabled={voice.isProcessing}
                className={`flex-1 min-h-[48px] inline-flex items-center justify-center gap-2.5 rounded-2xl px-5 py-3 text-sm font-semibold transition-all active:scale-[0.99] whitespace-nowrap ${
                  voice.isRecording
                    ? 'bg-slate-900 dark:bg-slate-700 text-white'
                    : isChineseSection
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
                    {micLabel}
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

          {/* Translation Output Card */}
          {activeResult ? (
            <section aria-label="Resultado de traducción" className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-500 dark:text-slate-400">
                <span>
                  {sourceLabel(activeResult.source)}
                  <span aria-hidden="true"> · </span>
                  <span>
                    “
                    {showReverseResult
                      ? isChineseSection
                        ? activeResult.chineseSimplified || activeResult.sourceEs
                        : activeResult.englishText || activeResult.sourceEs
                      : activeResult.sourceEs}
                    ”
                  </span>
                </span>
                {activeResult.source !== 'offline-unmatched' && (
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(activeResult.id)}
                    className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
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
                )}
              </div>

              {activeResult.source === 'offline-unmatched' ? (
                <article className="rounded-3xl border border-amber-300 dark:border-amber-800 bg-amber-50/90 dark:bg-amber-950/40 p-5 space-y-3">
                  <p className="text-sm font-bold text-amber-950 dark:text-amber-100">
                    Frase libre no disponible en el diccionario básico
                  </p>
                  <p className="text-xs sm:text-sm leading-relaxed text-amber-900 dark:text-amber-200">
                    {activeResult.contextNote}
                  </p>
                  <button
                    type="button"
                    onClick={onOpenOfflineHub}
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#1D4ED8] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#1E40AF] whitespace-nowrap"
                  >
                    <Download className="h-4 w-4" />
                    Ir a APK / Offline para activar traductor libre
                  </button>
                </article>
              ) : showReverseResult ? (
                /* Reverse Output: Spanish Translation Card */
                <>
                  <article className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#047857] dark:text-emerald-400">
                      <span>
                        Español · Traducción desde {foreignLabel}
                      </span>
                      <span className="font-mono text-slate-400 dark:text-slate-500">
                        {foreignShort} → ES
                      </span>
                    </div>

                    <p className="mt-2.5 text-xl sm:text-2xl font-bold leading-snug text-slate-900 dark:text-slate-100">
                      {activeResult.sourceEs}
                    </p>

                    {(activeResult.englishText ||
                      activeResult.chineseSimplified) && (
                      <p className="mt-2 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                        Original:{' '}
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {isChineseSection
                            ? activeResult.chineseSimplified
                            : activeResult.englishText}
                        </span>
                        {(isChineseSection
                          ? activeResult.chinesePinyin
                          : activeResult.englishPhonetic) && (
                          <span className="ml-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                            (
                            {isChineseSection
                              ? activeResult.chinesePinyin
                              : activeResult.englishPhonetic}
                            )
                          </span>
                        )}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void handlePlayAudio(
                            activeResult.sourceEs,
                            'es',
                            `res-es-${activeResult.id}`,
                          )
                        }
                        className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 px-4 py-2 text-sm font-semibold text-[#047857] dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors whitespace-nowrap"
                      >
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                        {speakingLang === `res-es-${activeResult.id}`
                          ? 'Reproduciendo...'
                          : 'Escuchar español'}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void handleCopy(activeResult.sourceEs, 'es')
                        }
                        className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap"
                      >
                        {copiedKey === 'es' ? (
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
                            lang: 'es',
                            main: activeResult.sourceEs,
                            sub: isChineseSection
                              ? activeResult.chinesePinyin ||
                                activeResult.chineseSimplified
                              : activeResult.englishText,
                            sourceNote: isChineseSection
                              ? activeResult.chineseSimplified
                              : activeResult.englishText,
                          })
                        }
                        className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap"
                      >
                        <Maximize2 className="h-4 w-4" aria-hidden="true" />
                        Mostrar grande
                      </button>
                    </div>
                  </article>

                  {activeResult.contextNote && (
                    <p className="px-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      Nota de uso: {activeResult.contextNote}
                    </p>
                  )}
                </>
              ) : activeTranslator === 'en' ? (
                /* Forward Output: English Only */
                <>
                  <article className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
                      <span>Inglés · Estados Unidos</span>
                      <span className="font-mono text-slate-400 dark:text-slate-500">
                        ES → EN
                      </span>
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
                          : 'Escuchar inglés'}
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
                            sourceNote: activeResult.sourceEs,
                          })
                        }
                        className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap"
                      >
                        <Maximize2 className="h-4 w-4" aria-hidden="true" />
                        Mostrar grande
                      </button>
                    </div>
                  </article>

                  {activeResult.contextNote && (
                    <p className="px-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      Nota de uso: {activeResult.contextNote}
                    </p>
                  )}
                </>
              ) : (
                /* Forward Output: Chinese Only */
                <>
                  <article className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs">
                    <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#B91C1C] dark:text-red-400">
                      <span>Chino Mandarín Simplificado · 简体中文</span>
                      <span className="font-mono text-slate-400 dark:text-slate-500">
                        ES → 中文
                      </span>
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
                          : 'Escuchar chino'}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void handleCopy(
                            activeResult.chinesePinyin
                              ? `${activeResult.chineseSimplified} (${activeResult.chinesePinyin})`
                              : activeResult.chineseSimplified,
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
                            sourceNote: activeResult.sourceEs,
                          })
                        }
                        className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap"
                      >
                        <Maximize2 className="h-4 w-4" aria-hidden="true" />
                        Mostrar grande
                      </button>
                    </div>
                  </article>

                  {activeResult.contextNote && (
                    <p className="px-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      Nota de uso: {activeResult.contextNote}
                    </p>
                  )}
                </>
              )}
            </section>
          ) : (
            <section className="rounded-3xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/60 p-6 text-center">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                {isChineseSection
                  ? isReverse
                    ? 'Dicta, escribe o pega una frase en chino para ver su traducción al español con audio.'
                    : 'Dicta con el micrófono o toca una frase rápida para traducir al chino mandarín con Pinyin y audio.'
                  : isReverse
                    ? 'Dicta, escribe o pega una frase en inglés para ver su traducción al español con audio.'
                    : 'Dicta con el micrófono o toca una frase rápida para traducir al inglés con pronunciación y audio.'}
              </p>
            </section>
          )}
        </div>

        {/* Right column: Filtered Offline History for Active Apartado */}
        <aside className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs lg:col-span-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Historial · {foreignLabel}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Guardado en este dispositivo sin conexión
              </p>
            </div>
            <div className="inline-flex rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5 shrink-0">
              <button
                type="button"
                onClick={() => setHistoryTab('recent')}
                className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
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
                className={`min-h-[36px] rounded-md px-3 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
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
                ? `Aún no guardas frases favoritas en ${foreignLabel}. Toca la estrella en cualquier traducción para tenerla siempre a mano.`
                : `Tus traducciones de ${foreignLabel} ↔ Español quedan guardadas aquí automáticamente para consultarlas sin internet.`}
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {displayedHistory.map((item) => {
                const itemIsReverse =
                  item.direction === 'en-es' || item.direction === 'zh-es';
                const foreignText =
                  activeTranslator === 'zh'
                    ? item.chineseSimplified
                    : item.englishText;
                const primaryLine = itemIsReverse
                  ? foreignText || item.sourceEs
                  : item.sourceEs;
                const secondaryLine = itemIsReverse
                  ? item.sourceEs
                  : foreignText;

                return (
                  <li key={item.id} className="py-3 first:pt-2 last:pb-1">
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setDirectionByLang((prev) => ({
                            ...prev,
                            [activeTranslator]: itemIsReverse
                              ? 'foreign-to-es'
                              : 'es-to-foreign',
                          }));
                          setDraftsByLang((prev) => ({
                            ...prev,
                            [activeTranslator]: primaryLine,
                          }));
                          setResultsByLang((prev) => ({
                            ...prev,
                            [activeTranslator]: item,
                          }));
                        }}
                        className="text-left flex-1 min-w-0 group"
                      >
                        <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 dark:text-slate-500">
                          <span className="font-mono">
                            {historyDirectionTag(item)}
                          </span>
                        </div>
                        <p
                          className={`mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100 truncate ${
                            isChineseSection
                              ? 'group-hover:text-[#B91C1C] dark:group-hover:text-red-400'
                              : 'group-hover:text-[#1D4ED8] dark:group-hover:text-blue-400'
                          }`}
                        >
                          {primaryLine}
                        </p>
                        {activeTranslator === 'en' ? (
                          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 truncate">
                            {secondaryLine}
                          </p>
                        ) : (
                          <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-300 truncate">
                            {secondaryLine}
                            {item.chinesePinyin && (
                              <>
                                {' · '}
                                <span className="text-[#B91C1C] dark:text-red-400">
                                  {item.chinesePinyin}
                                </span>
                              </>
                            )}
                          </p>
                        )}
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        {itemIsReverse ? (
                          <button
                            type="button"
                            onClick={() =>
                              void handlePlayAudio(
                                item.sourceEs,
                                'es',
                                `hist-es-${item.id}`,
                              )
                            }
                            title="Escuchar en español"
                            aria-label={`Escuchar ${item.sourceEs} en español`}
                            className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl text-xs font-bold text-[#047857] dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/60"
                          >
                            ES
                          </button>
                        ) : activeTranslator === 'en' ? (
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
                        ) : (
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
                        )}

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
                );
              })}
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
                : fullscreenCard.lang === 'es'
                  ? 'Español'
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
              {fullscreenCard.sourceNote}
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
          initialPartnerLang={activeTranslator}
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
          initialSpokenLang={activeTranslator}
          history={history}
          onSaveTranslation={onSaveTranslation}
          onClose={() => setShowLiveSubtitles(false)}
        />
      )}

      {showHandwriting && (
        <ChineseHandwritingModal
          isOnline={isOnline}
          forceOffline={forceOffline}
          onSaveTranslation={(saved) => {
            const enriched: TranslationResult = {
              ...saved,
              direction: 'zh-es',
            };
            onSaveTranslation(enriched);
            setActiveTranslator('zh');
            setDirectionByLang((prev) => ({...prev, zh: 'foreign-to-es'}));
            setDraftsByLang((prev) => ({
              ...prev,
              zh: saved.chineseSimplified || saved.sourceEs,
            }));
            setResultsByLang((prev) => ({...prev, zh: enriched}));
          }}
          onClose={() => setShowHandwriting(false)}
        />
      )}
    </div>
  );
};
