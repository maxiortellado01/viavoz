import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Layers,
  Loader2,
  Mic,
  Play,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {FLASHCARDS, GUIDED_READINGS} from '../data/learningContent';
import {useVoiceCapture} from '../hooks/useVoiceCapture';
import {
  evaluatePronunciation,
  speakText,
  stopSpeaking,
} from '../services/speechService';
import type {
  FlashcardItem,
  FlashcardProgress,
  LearningLang,
  TranslationResult,
  TutorProgressStore,
} from '../types';
import {TutorView} from './TutorView';

interface LearningViewProps {
  language: LearningLang;
  isOnline: boolean;
  forceOffline: boolean;
  completedReadings: string[];
  flashcardProgress: Record<string, FlashcardProgress>;
  tutorStore: TutorProgressStore;
  onToggleReadingComplete: (id: string) => void;
  onUpdateFlashcardProgress: (progress: FlashcardProgress) => void;
  onRecordStepAttempt: (params: {
    language: LearningLang;
    stepId: string;
    score: number;
    passed: boolean;
    xpEarned: number;
    isVoice: boolean;
    isOffline: boolean;
  }) => void;
  onLessonComplete: (summary: {
    language: LearningLang;
    totalXpEarned: number;
    accuracyPct: number;
  }) => void;
  onAwardRoleplayXp: (language: LearningLang, xp: number) => void;
  onChangeDailyGoal: (xp: 30 | 50 | 100) => void;
  onBuyStreakFreeze: () => void;
  onCompleteStory: (storyId: string, language: LearningLang, xp: number) => void;
  onAwardShadowingXp: (language: LearningLang, xp: number) => void;
  onApplyPlacementLevel: (language: LearningLang, targetUnit: number) => void;
  favoriteTranslations: TranslationResult[];
}

export const LearningView: React.FC<LearningViewProps> = ({
  language,
  isOnline,
  forceOffline,
  completedReadings,
  flashcardProgress,
  tutorStore,
  onToggleReadingComplete,
  onUpdateFlashcardProgress,
  onRecordStepAttempt,
  onLessonComplete,
  onAwardRoleplayXp,
  onChangeDailyGoal,
  onBuyStreakFreeze,
  onCompleteStory,
  onAwardShadowingXp,
  onApplyPlacementLevel,
  favoriteTranslations,
}) => {
  const [activity, setActivity] = useState<'tutor' | 'readings' | 'flashcards'>(
    'tutor',
  );
  const [slowMode, setSlowMode] = useState(false);
  const [showSpanish, setShowSpanish] = useState(true);

  const readings = useMemo(
    () => GUIDED_READINGS.filter((r) => r.language === language),
    [language],
  );
  const allCards = useMemo(
    () => FLASHCARDS.filter((c) => c.language === language),
    [language],
  );

  const [selectedReadingId, setSelectedReadingId] = useState<string>(
    readings[0]?.id || '',
  );
  const [activeSentenceIdx, setActiveSentenceIdx] = useState<number | null>(
    null,
  );
  const [isPlayingAll, setIsPlayingAll] = useState(false);
  const playAllAbortRef = useRef(false);

  const [cardCategory, setCardCategory] = useState<string>('Todas');
  const [cardIdx, setCardIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [spokenResult, setSpokenResult] = useState<{
    transcript: string;
    score: number;
    feedback: string;
  } | null>(null);

  const effectiveOffline = !isOnline || forceOffline;

  useEffect(() => {
    setSelectedReadingId(readings[0]?.id || '');
    setActiveSentenceIdx(null);
    setIsPlayingAll(false);
    playAllAbortRef.current = true;
    stopSpeaking();
    setCardCategory('Todas');
    setCardIdx(0);
    setIsFlipped(false);
    setSpokenResult(null);
  }, [language, readings]);

  useEffect(() => {
    return () => {
      playAllAbortRef.current = true;
      stopSpeaking();
    };
  }, []);

  const currentReading = useMemo(
    () => readings.find((r) => r.id === selectedReadingId) || readings[0],
    [readings, selectedReadingId],
  );

  const favoriteCards = useMemo<FlashcardItem[]>(
    () =>
      favoriteTranslations
        .map((tr) => {
          const target =
            language === 'zh' ? tr.chineseSimplified : tr.englishText;
          const romanization =
            language === 'zh' ? tr.chinesePinyin : tr.englishPhonetic;
          return {
            id: `fav-${language}-${tr.id}`,
            language,
            category: 'Favoritas',
            es: tr.sourceEs,
            target,
            romanization,
            exampleTarget: target,
            exampleEs: tr.contextNote || 'Frase marcada con estrella en el Traductor.',
            voiceTip:
              'Escúchala a 0.75x primero y luego practica tu pronunciación en voz alta.',
          };
        })
        .filter((c) => Boolean(c.target)),
    [favoriteTranslations, language],
  );

  const combinedCards = useMemo(
    () => [...allCards, ...favoriteCards],
    [allCards, favoriteCards],
  );

  const categories = useMemo(() => {
    const set = new Set(allCards.map((c) => c.category));
    const list = ['Todas', ...Array.from(set)];
    if (favoriteCards.length > 0) {
      list.push('Favoritas');
    }
    return list;
  }, [allCards, favoriteCards.length]);

  const filteredCards = useMemo(() => {
    if (cardCategory === 'Todas') return combinedCards;
    return combinedCards.filter((c) => c.category === cardCategory);
  }, [cardCategory, combinedCards]);

  const currentCard = filteredCards[cardIdx] || filteredCards[0];

  const completedCount = useMemo(
    () => readings.filter((r) => completedReadings.includes(r.id)).length,
    [completedReadings, readings],
  );

  const masteredCount = useMemo(
    () =>
      allCards.filter((c) => (flashcardProgress[c.id]?.masteryLevel || 0) >= 3)
        .length,
    [allCards, flashcardProgress],
  );

  const handleStopReading = useCallback(() => {
    playAllAbortRef.current = true;
    setIsPlayingAll(false);
    setActiveSentenceIdx(null);
    stopSpeaking();
  }, []);

  const handlePlaySentence = async (idx: number, text: string) => {
    playAllAbortRef.current = true;
    setIsPlayingAll(false);
    setActiveSentenceIdx(idx);
    await speakText(text, language, {
      slow: slowMode,
      useOnlineTTS: !effectiveOffline,
    });
    setActiveSentenceIdx((curr) => (curr === idx ? null : curr));
  };

  const handlePlayAllReading = async () => {
    if (!currentReading) return;
    if (isPlayingAll) {
      handleStopReading();
      return;
    }

    playAllAbortRef.current = false;
    setIsPlayingAll(true);

    for (let i = 0; i < currentReading.sentences.length; i++) {
      if (playAllAbortRef.current) break;
      setActiveSentenceIdx(i);
      await speakText(currentReading.sentences[i].target, language, {
        slow: slowMode,
        useOnlineTTS: !effectiveOffline,
      });
    }

    if (!playAllAbortRef.current) {
      setActiveSentenceIdx(null);
      setIsPlayingAll(false);
    }
  };

  const handlePracticeVoiceResult = useCallback(
    (transcript: string) => {
      if (!currentCard) return;
      const evalResult = evaluatePronunciation(
        transcript,
        currentCard.target,
        language,
      );
      setSpokenResult({
        transcript,
        score: evalResult.score,
        feedback: evalResult.feedback,
      });
      setIsFlipped(true);

      const prev = flashcardProgress[currentCard.id];
      const nextMastery: 0 | 1 | 2 | 3 =
        evalResult.score >= 85
          ? 3
          : evalResult.score >= 55
            ? 2
            : prev?.masteryLevel || 1;

      onUpdateFlashcardProgress({
        cardId: currentCard.id,
        language,
        masteryLevel: nextMastery,
        attempts: (prev?.attempts || 0) + 1,
        lastScore: evalResult.score,
        lastReviewedAt: Date.now(),
      });
    },
    [currentCard, flashcardProgress, language, onUpdateFlashcardProgress],
  );

  const practiceVoice = useVoiceCapture({
    language,
    preferOffline: effectiveOffline,
    onResult: handlePracticeVoiceResult,
  });

  const handleMarkCard = (masteryLevel: 1 | 3) => {
    if (!currentCard) return;
    const prev = flashcardProgress[currentCard.id];
    onUpdateFlashcardProgress({
      cardId: currentCard.id,
      language,
      masteryLevel,
      attempts: (prev?.attempts || 0) + 1,
      lastScore: prev?.lastScore,
      lastReviewedAt: Date.now(),
    });
    setSpokenResult(null);
    setIsFlipped(false);
    setCardIdx((i) => (i + 1) % filteredCards.length);
  };

  const accentBg =
    language === 'zh'
      ? 'bg-[#B91C1C] hover:bg-[#991B1B]'
      : 'bg-[#1D4ED8] hover:bg-[#1E40AF]';
  const accentText =
    language === 'zh'
      ? 'text-[#B91C1C] dark:text-red-400'
      : 'text-[#1D4ED8] dark:text-blue-400';
  const accentSoft =
    language === 'zh'
      ? 'bg-red-50 text-[#B91C1C] dark:bg-red-950/60 dark:text-red-300'
      : 'bg-blue-50 text-[#1D4ED8] dark:bg-blue-950/60 dark:text-blue-300';

  return (
    <div className="space-y-5">
      {/* Header summary & Activity switch */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            {language === 'en'
              ? 'Aprender Inglés · Profesor, Lectura y Voz'
              : 'Aprender Chino Simplificado · 简体中文'}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400 tabular-nums">
            <span>
              {completedCount}/{readings.length} lecturas
            </span>
            <span aria-hidden="true"> · </span>
            <span>
              {masteredCount}/{allCards.length} tarjetas
            </span>
            <span aria-hidden="true"> · </span>
            <span>{tutorStore[language].xp} XP acumulados</span>
          </p>
        </div>

        <div
          className="inline-flex flex-wrap rounded-xl bg-slate-200/70 dark:bg-slate-800 p-1 self-start"
          role="tablist"
          aria-label="Modo de estudio"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activity === 'tutor'}
            onClick={() => {
              handleStopReading();
              setActivity('tutor');
            }}
            className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              activity === 'tutor'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <GraduationCap className="h-4 w-4" aria-hidden="true" />
            Ruta Duolingo
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activity === 'readings'}
            onClick={() => setActivity('readings')}
            className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              activity === 'readings'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            Lecturas
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activity === 'flashcards'}
            onClick={() => {
              handleStopReading();
              setActivity('flashcards');
            }}
            className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
              activity === 'flashcards'
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Layers className="h-4 w-4" aria-hidden="true" />
            Tarjetas y voz
          </button>
        </div>
      </div>

      {/* ACTIVITY 0: DUOLINGO-STYLE PROGRESSIVE PATH */}
      {activity === 'tutor' && (
        <TutorView
          language={language}
          isOnline={isOnline}
          forceOffline={forceOffline}
          tutorStore={tutorStore}
          onRecordStepAttempt={onRecordStepAttempt}
          onLessonComplete={onLessonComplete}
          onAwardRoleplayXp={onAwardRoleplayXp}
          onChangeDailyGoal={onChangeDailyGoal}
          onBuyStreakFreeze={onBuyStreakFreeze}
          onCompleteStory={onCompleteStory}
          onAwardShadowingXp={onAwardShadowingXp}
          onApplyPlacementLevel={onApplyPlacementLevel}
          favoriteTranslations={favoriteTranslations}
        />
      )}

      {/* ACTIVITY 1: GUIDED READINGS */}
      {activity === 'readings' && currentReading && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Reading Selector */}
          <div className="space-y-2.5 lg:col-span-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1">
              Lecciones de lectura
            </h2>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
              {readings.map((r) => {
                const isSelected = r.id === currentReading.id;
                const isDone = completedReadings.includes(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => {
                      handleStopReading();
                      setSelectedReadingId(r.id);
                    }}
                    className={`w-full text-left rounded-2xl border p-4 transition-colors ${
                      isSelected
                        ? 'border-slate-900 dark:border-blue-400 bg-white dark:bg-slate-900 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 hover:bg-white dark:hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        {r.level} · {r.durationSec}s
                      </span>
                      {isDone && (
                        <CheckCircle2
                          className="h-4 w-4 shrink-0 text-[#047857] dark:text-emerald-400"
                          aria-label="Completada"
                        />
                      )}
                    </div>
                    <p className="mt-1 text-sm font-bold text-slate-900 dark:text-slate-100">
                      {r.titleEs}
                    </p>
                    <p className={`mt-0.5 text-xs font-medium ${accentText}`}>
                      {r.titleTarget}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reading Stage */}
          <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-6 shadow-xs lg:col-span-8">
            <div className="flex flex-col gap-3 pb-4 border-b border-slate-100 dark:border-slate-800 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {currentReading.level} · {currentReading.sentences.length}{' '}
                  oraciones · {currentReading.durationSec}s
                </p>
                <h2 className="mt-1 text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                  {currentReading.titleEs}
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  {currentReading.summaryEs}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onToggleReadingComplete(currentReading.id)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  completedReadings.includes(currentReading.id)
                    ? 'border-[#047857] dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 text-[#047857] dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {completedReadings.includes(currentReading.id)
                  ? 'Completada'
                  : 'Marcar completada'}
              </button>
            </div>

            {/* Reading Audio Toolbar */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handlePlayAllReading()}
                className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white transition-colors whitespace-nowrap ${accentBg}`}
              >
                {isPlayingAll ? (
                  <>
                    <Square className="h-4 w-4 fill-current" />
                    Detener lectura
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    Escuchar lectura completa
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setSlowMode((s) => !s)}
                aria-pressed={slowMode}
                className={`min-h-[44px] rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  slowMode
                    ? 'border-[#1D4ED8] bg-blue-50 dark:bg-blue-950/60 text-[#1D4ED8] dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                Velocidad: {slowMode ? '0.75x (Lento)' : '1.0x (Normal)'}
              </button>

              <button
                type="button"
                onClick={() => setShowSpanish((s) => !s)}
                aria-pressed={showSpanish}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap"
              >
                {showSpanish ? 'Ocultar español' : 'Mostrar español'}
              </button>
            </div>

            {/* Sentences List */}
            <ol className="mt-5 divide-y divide-slate-100 dark:divide-slate-800">
              {currentReading.sentences.map((sentence, idx) => {
                const isActive = activeSentenceIdx === idx;
                return (
                  <li
                    key={sentence.id}
                    className={`py-4 px-3 -mx-3 rounded-2xl transition-colors ${
                      isActive
                        ? language === 'zh'
                          ? 'bg-red-50/70 dark:bg-red-950/40'
                          : 'bg-blue-50/70 dark:bg-blue-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1.5 flex-1">
                        <p
                          className={`font-bold text-slate-900 dark:text-slate-100 leading-snug ${
                            language === 'zh'
                              ? 'text-xl sm:text-2xl tracking-wide'
                              : 'text-base sm:text-lg'
                          }`}
                        >
                          {sentence.target}
                        </p>
                        <p
                          className={`text-xs sm:text-sm ${
                            language === 'zh'
                              ? 'font-medium text-[#B91C1C] dark:text-red-400'
                              : 'font-mono text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {sentence.romanization}
                        </p>
                        {showSpanish && (
                          <p className="text-sm text-slate-700 dark:text-slate-300">
                            {sentence.es}
                          </p>
                        )}
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Nota oral: {sentence.tip}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          void handlePlaySentence(idx, sentence.target)
                        }
                        aria-label={`Escuchar oración ${idx + 1}`}
                        className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl transition-colors shrink-0 ${
                          isActive
                            ? accentSoft
                            : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                        }`}
                      >
                        <Volume2 className="h-5 w-5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>
      )}

      {/* ACTIVITY 2: FLASHCARDS & VOICE PRACTICE */}
      {activity === 'flashcards' && currentCard && (
        <div className="space-y-5">
          {/* Category Filter */}
          <div className="flex flex-wrap items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCardCategory(cat);
                  setCardIdx(0);
                  setIsFlipped(false);
                  setSpokenResult(null);
                }}
                className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  cardCategory === cat
                    ? 'bg-slate-900 dark:bg-blue-600 text-white'
                    : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            {/* Flashcard Stage */}
            <div className="lg:col-span-7 space-y-4">
              <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-7 shadow-xs">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>
                    {currentCard.category} · Tarjeta {cardIdx + 1} de{' '}
                    {filteredCards.length}
                  </span>
                  <span>
                    Dominio:{' '}
                    {flashcardProgress[currentCard.id]?.masteryLevel || 0}/3
                  </span>
                </div>

                <div className="mt-6 min-h-[170px] flex flex-col justify-center">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Español
                  </p>
                  <p className="mt-1 text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
                    {currentCard.es}
                  </p>

                  {isFlipped ? (
                    <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      <p
                        className={`font-bold text-slate-900 dark:text-slate-100 ${
                          language === 'zh'
                            ? 'text-3xl sm:text-4xl tracking-wide'
                            : 'text-2xl sm:text-3xl'
                        }`}
                      >
                        {currentCard.target}
                      </p>
                      <p
                        className={`text-sm sm:text-base ${
                          language === 'zh'
                            ? 'font-medium text-[#B91C1C] dark:text-red-400'
                            : 'font-mono text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {currentCard.romanization}
                      </p>
                      <p className="pt-2 text-sm text-slate-700 dark:text-slate-300">
                        Ejemplo: <strong>{currentCard.exampleTarget}</strong> —{' '}
                        {currentCard.exampleEs}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Tip vocal: {currentCard.voiceTip}
                      </p>
                    </div>
                  ) : (
                    <div className="mt-6">
                      <button
                        type="button"
                        onClick={() => setIsFlipped(true)}
                        className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-800 px-4 py-2 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700"
                      >
                        <RotateCcw className="h-4 w-4" />
                        Mostrar respuesta y fonética
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void speakText(currentCard.target, language, {
                          slow: false,
                          useOnlineTTS: !effectiveOffline,
                        })
                      }
                      className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${accentSoft}`}
                    >
                      <Volume2 className="h-4 w-4" />
                      Escuchar
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        void speakText(currentCard.target, language, {
                          slow: true,
                          useOnlineTTS: !effectiveOffline,
                        })
                      }
                      className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                    >
                      Lento 0.75x
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setIsFlipped(false);
                        setSpokenResult(null);
                        setCardIdx(
                          (i) =>
                            (i - 1 + filteredCards.length) %
                            filteredCards.length,
                        );
                      }}
                      aria-label="Tarjeta anterior"
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                    >
                      <ChevronLeft className="h-5 w-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsFlipped(false);
                        setSpokenResult(null);
                        setCardIdx((i) => (i + 1) % filteredCards.length);
                      }}
                      aria-label="Siguiente tarjeta"
                      className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                    >
                      <ChevronRight className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Panel: Voice Pronunciation Practice & Mastery */}
            <aside className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs lg:col-span-5 space-y-5">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Práctica de pronunciación
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Pulsa el micrófono y di la frase en{' '}
                  {language === 'zh' ? 'chino mandarín' : 'inglés'} para evaluar tu claridad.
                </p>

                <button
                  type="button"
                  onClick={() => void practiceVoice.start()}
                  disabled={practiceVoice.isProcessing}
                  className={`mt-4 w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold text-white transition-colors ${
                    practiceVoice.isRecording
                      ? 'bg-[#B91C1C] hover:bg-[#991B1B]'
                      : accentBg
                  } disabled:opacity-60`}
                >
                  {practiceVoice.isProcessing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Analizando pronunciación...
                    </>
                  ) : practiceVoice.isRecording ? (
                    <>
                      <Square className="h-4 w-4 fill-current" />
                      Detener prueba de voz
                    </>
                  ) : (
                    <>
                      <Mic className="h-5 w-5" />
                      Practicar en voz alta
                    </>
                  )}
                </button>

                {practiceVoice.error && (
                  <p className="mt-3 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-900 dark:text-amber-200">
                    {practiceVoice.error}
                  </p>
                )}

                {spokenResult && (
                  <div className="mt-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 p-4 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-500 dark:text-slate-400">
                        Resultado oral
                      </span>
                      <span
                        className={`tabular-nums ${
                          spokenResult.score >= 80
                            ? 'text-[#047857] dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {spokenResult.score}% coincidencia
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      “{spokenResult.transcript}”
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {spokenResult.feedback}
                    </p>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Evaluar recuerdo de esta tarjeta
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleMarkCard(1)}
                    className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                  >
                    Seguir repasando
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMarkCard(3)}
                    className="min-h-[44px] rounded-xl bg-[#047857] px-3 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#065F46]"
                  >
                    La domino
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </div>
      )}
    </div>
  );
};
