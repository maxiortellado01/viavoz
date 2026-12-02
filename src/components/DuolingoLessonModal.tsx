import {
  CheckCircle2,
  Flame,
  Heart,
  Loader2,
  Mic,
  RotateCcw,
  Square,
  Trophy,
  Turtle,
  Volume2,
  X,
} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {PROFESSOR_PROFILES} from '../data/tutorCurriculum';
import {useVoiceCapture} from '../hooks/useVoiceCapture';
import {
  playErrorFeedback,
  playLevelUpFeedback,
  playSuccessFeedback,
  playTapFeedback,
} from '../services/feedbackService';
import {normalizeSpanish} from '../services/offlineEngine';
import {
  evaluatePronunciation,
  speakText,
  stopSpeaking,
} from '../services/speechService';
import type {
  LearningLang,
  LessonExercise,
  PronunciationTokenMatch,
} from '../types';

interface DuolingoLessonModalProps {
  language: LearningLang;
  lessonTitle: string;
  exercises: LessonExercise[];
  isOnline: boolean;
  forceOffline: boolean;
  currentStreakDays: number;
  onRecordAttempt: (params: {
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
  onClose: () => void;
}

function shuffle<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const DuolingoLessonModal: React.FC<DuolingoLessonModalProps> = ({
  language,
  lessonTitle,
  exercises,
  isOnline,
  forceOffline,
  currentStreakDays,
  onRecordAttempt,
  onLessonComplete,
  onClose,
}) => {
  const profile = PROFESSOR_PROFILES[language];
  const effectiveOffline = !isOnline || forceOffline;

  const [queue, setQueue] = useState<LessonExercise[]>(() => exercises);
  const [idx, setIdx] = useState(0);
  const [hearts, setHearts] = useState(5);
  const [practiceNoHearts, setPracticeNoHearts] = useState(false);

  const [totalChecked, setTotalChecked] = useState(0);
  const [correctChecks, setCorrectChecks] = useState(0);
  const [earnedXp, setEarnedXp] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);

  // Per-exercise interactive states
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [chosenTileIds, setChosenTileIds] = useState<string[]>([]);
  const [typedText, setTypedText] = useState('');
  const [speakFallbackToType, setSpeakFallbackToType] = useState(false);

  // Match-pairs state
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [selectedRightId, setSelectedRightId] = useState<string | null>(null);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [pairErrorIds, setPairErrorIds] = useState<{
    left: string;
    right: string;
  } | null>(null);

  // Checked feedback state
  const [feedback, setFeedback] = useState<{
    passed: boolean;
    score: number;
    headline: string;
    detail: string;
    transcript?: string;
    tokenMatches?: PronunciationTokenMatch[];
  } | null>(null);

  const currentExercise = queue[idx];
  const initialCount = exercises.length;

  const shuffledRightPairs = useMemo(() => {
    if (!currentExercise?.pairs) return [];
    return shuffle(currentExercise.pairs);
  }, [currentExercise]);

  const resetExerciseInputs = useCallback(() => {
    setSelectedOptionId(null);
    setChosenTileIds([]);
    setTypedText('');
    setSpeakFallbackToType(false);
    setSelectedLeftId(null);
    setSelectedRightId(null);
    setMatchedPairIds([]);
    setPairErrorIds(null);
    setFeedback(null);
    stopSpeaking();
  }, []);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  // Auto-play listening prompt when entering a listen-choice audio challenge
  useEffect(() => {
    if (
      currentExercise &&
      !isCompleted &&
      currentExercise.type === 'listen-choice' &&
      currentExercise.promptEs.startsWith('Escucha')
    ) {
      const timer = window.setTimeout(() => {
        void speakText(currentExercise.target, language, {
          slow: false,
          useOnlineTTS: !effectiveOffline,
        });
      }, 220);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [currentExercise, effectiveOffline, isCompleted, language]);

  const registerOutcome = useCallback(
    (
      passed: boolean,
      score: number,
      isVoice: boolean,
      detail: string,
      transcript?: string,
      tokenMatches?: PronunciationTokenMatch[],
    ) => {
      if (!currentExercise) return;

      const xp = passed ? currentExercise.xpReward : 0;
      setTotalChecked((c) => c + 1);
      if (passed) {
        playSuccessFeedback();
        setCorrectChecks((c) => c + 1);
        setEarnedXp((x) => x + xp);
      } else {
        playErrorFeedback();
        if (!practiceNoHearts) {
          setHearts((h) => Math.max(0, h - 1));
        }
        // Re-queue missed exercise at end for reinforcement (max 1 extra retry per id)
        setQueue((prev) => {
          const retryId = `${currentExercise.id}-retry`;
          if (
            currentExercise.id.endsWith('-retry') ||
            prev.some((item) => item.id === retryId)
          ) {
            return prev;
          }
          return [...prev, {...currentExercise, id: retryId}];
        });
      }

      onRecordAttempt({
        language,
        stepId: currentExercise.stepId,
        score,
        passed,
        xpEarned: xp,
        isVoice,
        isOffline: effectiveOffline,
      });

      setFeedback({
        passed,
        score,
        transcript,
        tokenMatches,
        headline: passed
          ? `¡Excelente! +${xp} XP`
          : 'Casi — repasaremos esta al final',
        detail,
      });
    },
    [
      currentExercise,
      effectiveOffline,
      language,
      onRecordAttempt,
      practiceNoHearts,
    ],
  );

  // Voice capture for 'speak' exercises
  const voice = useVoiceCapture({
    language,
    preferOffline: effectiveOffline,
    onResult: (transcript) => {
      if (!currentExercise || feedback) return;
      const evalRes = evaluatePronunciation(
        transcript,
        currentExercise.target,
        language,
      );
      const passed = evalRes.score >= 65;
      registerOutcome(
        passed,
        evalRes.score,
        true,
        passed
          ? `${profile.name.split(' ')[1]}: ${evalRes.feedback}`
          : `Intenta acercarte a "${currentExercise.target}" (${currentExercise.romanization}). ${currentExercise.professorTip}`,
        transcript,
        evalRes.tokenMatches,
      );
    },
  });

  // Match-pairs handler
  const handleSelectPair = (side: 'left' | 'right', id: string) => {
    if (feedback || matchedPairIds.includes(id)) return;
    if (side === 'left') {
      const nextLeft = selectedLeftId === id ? null : id;
      setSelectedLeftId(nextLeft);
      if (nextLeft && selectedRightId) {
        evaluatePair(nextLeft, selectedRightId);
      }
    } else {
      const nextRight = selectedRightId === id ? null : id;
      setSelectedRightId(nextRight);
      const targetRow = currentExercise?.pairs?.find((p) => p.id === id);
      if (targetRow) {
        void speakText(targetRow.target, language, {
          slow: false,
          useOnlineTTS: !effectiveOffline,
        });
      }
      if (selectedLeftId && nextRight) {
        evaluatePair(selectedLeftId, nextRight);
      }
    }
  };

  const evaluatePair = (leftId: string, rightId: string) => {
    if (!currentExercise?.pairs) return;
    if (leftId === rightId) {
      const nextMatched = [...matchedPairIds, leftId];
      setMatchedPairIds(nextMatched);
      setSelectedLeftId(null);
      setSelectedRightId(null);

      if (nextMatched.length === currentExercise.pairs.length) {
        registerOutcome(
          true,
          100,
          false,
          `Conectaste todos los pares correctamente. ${currentExercise.professorTip}`,
        );
      }
    } else {
      playErrorFeedback();
      setPairErrorIds({left: leftId, right: rightId});
      if (!practiceNoHearts) {
        setHearts((h) => Math.max(0, h - 1));
      }
      window.setTimeout(() => {
        setPairErrorIds(null);
        setSelectedLeftId(null);
        setSelectedRightId(null);
      }, 550);
    }
  };

  const handleCheck = () => {
    if (!currentExercise || feedback) return;

    if (currentExercise.type === 'listen-choice') {
      if (!selectedOptionId) return;
      const passed = selectedOptionId === currentExercise.correctOptionId;
      registerOutcome(
        passed,
        passed ? 100 : 35,
        false,
        passed
          ? currentExercise.professorTip
          : `Respuesta esperada: "${currentExercise.target}" (${currentExercise.romanization}).`,
      );
      return;
    }

    if (currentExercise.type === 'word-bank') {
      if (!currentExercise.wordTiles || !currentExercise.expectedSequence) return;
      const chosenWords = chosenTileIds
        .map((id) => currentExercise.wordTiles?.find((t) => t.id === id)?.text)
        .filter(Boolean) as string[];
      const passed =
        chosenWords.length === currentExercise.expectedSequence.length &&
        chosenWords.every(
          (w, idx2) => w === currentExercise.expectedSequence?.[idx2],
        );

      registerOutcome(
        passed,
        passed ? 100 : 40,
        false,
        passed
          ? currentExercise.professorTip
          : `Orden correcto: "${currentExercise.expectedSequence.join(' ')}" (${currentExercise.romanization}).`,
      );
      return;
    }

    if (
      currentExercise.type === 'type-answer' ||
      (currentExercise.type === 'speak' && speakFallbackToType)
    ) {
      if (!typedText.trim()) return;
      const norm = normalizeSpanish(typedText).replace(/\s+/g, ' ').trim();
      const compact = norm.replace(/\s+/g, '');
      const variants = currentExercise.acceptedVariants || [];
      const matchedVariant = variants.some((v) => {
        const nv = normalizeSpanish(v);
        return nv === norm || nv.replace(/\s+/g, '') === compact;
      });
      const targetNorm = normalizeSpanish(currentExercise.target);
      const exactTarget =
        targetNorm === norm ||
        targetNorm.replace(/\s+/g, '') === compact ||
        currentExercise.target.replace(/[？?！!。.,\s]/g, '').toLowerCase() ===
          typedText.replace(/[？?！!。.,\s]/g, '').toLowerCase();

      const passed = matchedVariant || exactTarget;
      registerOutcome(
        passed,
        passed ? 100 : 40,
        false,
        passed
          ? currentExercise.professorTip
          : `Se escribe: "${currentExercise.target}" (${currentExercise.romanization}).`,
      );
    }
  };

  const handleContinue = () => {
    if (idx + 1 >= queue.length) {
      const accuracyPct =
        totalChecked > 0 ? Math.round((correctChecks / totalChecked) * 100) : 100;
      playLevelUpFeedback();
      setIsCompleted(true);
      onLessonComplete({
        language,
        totalXpEarned: earnedXp,
        accuracyPct,
      });
      return;
    }
    playTapFeedback();
    setIdx((i) => i + 1);
    resetExerciseInputs();
  };

  const handleSkip = () => {
    if (!currentExercise || feedback) return;
    setQueue((prev) => {
      if (currentExercise.id.endsWith('-skip')) return prev;
      return [...prev, {...currentExercise, id: `${currentExercise.id}-skip`}];
    });
    if (idx + 1 >= queue.length) {
      handleContinue();
    } else {
      setIdx((i) => i + 1);
      resetExerciseInputs();
    }
  };

  const progressPct = isCompleted
    ? 100
    : Math.min(100, Math.round((idx / Math.max(1, queue.length)) * 100));

  const canCheck = useMemo(() => {
    if (!currentExercise || feedback) return false;
    switch (currentExercise.type) {
      case 'listen-choice':
        return Boolean(selectedOptionId);
      case 'word-bank':
        return chosenTileIds.length > 0;
      case 'type-answer':
        return typedText.trim().length > 0;
      case 'speak':
        return speakFallbackToType && typedText.trim().length > 0;
      case 'match-pairs':
        return false; // Auto-completes when all pairs match
    }
  }, [
    chosenTileIds.length,
    currentExercise,
    feedback,
    selectedOptionId,
    speakFallbackToType,
    typedText,
  ]);

  const accentBtn =
    language === 'zh'
      ? 'bg-[#B91C1C] hover:bg-[#991B1B] border-[#7F1D1D] text-white'
      : 'bg-[#1D4ED8] hover:bg-[#1E40AF] border-[#1E3A8A] text-white';

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#F7F8FA] text-[#0F172A] dark:bg-[#0B1120] dark:text-slate-100"
      role="dialog"
      aria-modal="true"
      aria-label={`Lección: ${lessonTitle}`}
    >
      {/* Top Progress & Hearts Bar */}
      <header className="mx-auto flex w-full max-w-3xl items-center gap-4 px-4 pt-4 pb-3 sm:px-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Salir de la lección"
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800"
        >
          <X className="h-6 w-6" />
        </button>

        <div className="flex-1">
          <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-[#047857] dark:bg-emerald-500 transition-all duration-300"
              style={{width: `${progressPct}%`}}
            />
          </div>
        </div>

        <div
          className="inline-flex items-center gap-1.5 text-sm font-bold text-rose-600 dark:text-rose-400 tabular-nums shrink-0"
          title="Vidas en esta sesión"
        >
          <Heart className="h-5 w-5 fill-rose-500 text-rose-500" />
          <span>{practiceNoHearts ? '∞' : hearts}</span>
        </div>
      </header>

      {/* Out of Hearts Soft Recovery Prompt */}
      {!isCompleted && hearts === 0 && !practiceNoHearts ? (
        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-6 text-center space-y-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
            <Heart className="h-8 w-8" />
          </div>
          <h2 className="text-2xl font-bold">¡Te quedaste sin vidas!</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {profile.name} te recomienda activar el modo práctica libre para terminar la lección y reforzar tus fallos sin perder tu avance.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 w-full max-w-sm">
            <button
              type="button"
              onClick={() => setPracticeNoHearts(true)}
              className="flex-1 min-h-[48px] rounded-2xl border-b-4 border-[#065F46] bg-[#047857] px-5 py-3 text-sm font-bold text-white hover:bg-[#059669] active:border-b-0 active:translate-y-[2px]"
            >
              Seguir en modo práctica
            </button>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-700 dark:text-slate-200"
            >
              Salir
            </button>
          </div>
        </main>
      ) : isCompleted ? (
        /* Lesson Victory Celebration */
        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-6 text-center space-y-6">
          <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
            <Trophy className="h-10 w-10" />
          </div>

          <div className="space-y-1.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Lección completada · {initialCount} retos superados
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold">
              ¡Buen trabajo con {language === 'zh' ? 'Profa. Mei Lin' : 'Prof. Oliver'}!
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {lessonTitle}
            </p>
          </div>

          <div className="grid w-full max-w-md grid-cols-3 gap-3">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">XP ganados</p>
              <p className="mt-1 text-xl font-extrabold text-amber-500 tabular-nums">
                +{earnedXp}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Precisión</p>
              <p className="mt-1 text-xl font-extrabold text-emerald-500 tabular-nums">
                {totalChecked > 0
                  ? Math.round((correctChecks / totalChecked) * 100)
                  : 100}
                %
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Racha</p>
              <p className="mt-1 inline-flex items-center gap-1 text-xl font-extrabold text-orange-500 tabular-nums">
                <Flame className="h-5 w-5 fill-orange-500" />
                {Math.max(1, currentStreakDays)}d
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full max-w-md min-h-[52px] rounded-2xl border-b-4 border-[#065F46] bg-[#047857] px-6 py-3 text-base font-bold text-white hover:bg-[#059669] active:border-b-0 active:translate-y-[2px]"
          >
            Continuar en la ruta
          </button>
        </main>
      ) : currentExercise ? (
        /* Active Exercise Stage */
        <>
          <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center overflow-y-auto px-4 py-4 sm:px-6">
            <div className="space-y-6">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {lessonTitle} · {profile.name}
                </p>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100">
                  {currentExercise.promptEs}
                </h2>
              </div>

              {/* 1. LISTEN & CHOICE */}
              {currentExercise.type === 'listen-choice' && (
                <div className="space-y-5">
                  {currentExercise.promptEs.startsWith('Escucha') && (
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          void speakText(currentExercise.target, language, {
                            slow: false,
                            useOnlineTTS: !effectiveOffline,
                          })
                        }
                        className={`min-h-[56px] inline-flex items-center gap-2.5 rounded-2xl border-b-4 px-6 py-3 text-base font-bold transition-all active:border-b-0 active:translate-y-[2px] ${accentBtn}`}
                      >
                        <Volume2 className="h-5 w-5" />
                        Escuchar
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          void speakText(currentExercise.target, language, {
                            slow: true,
                            useOnlineTTS: !effectiveOffline,
                          })
                        }
                        aria-label="Escuchar despacio"
                        className="min-h-[56px] inline-flex items-center gap-2 rounded-2xl border-2 border-b-4 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-3 text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 active:border-b-2 active:translate-y-[2px]"
                      >
                        <Turtle className="h-5 w-5 text-emerald-500" />
                        0.75x
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {currentExercise.options?.map((opt, oIdx) => {
                      const isSelected = selectedOptionId === opt.id;
                      const isCorrectOpt =
                        feedback && opt.id === currentExercise.correctOptionId;
                      const isWrongSelected =
                        feedback && isSelected && !feedback.passed;

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={Boolean(feedback)}
                          onClick={() => {
                            setSelectedOptionId(opt.id);
                            if (!currentExercise.promptEs.startsWith('Escucha')) {
                              void speakText(opt.label, language, {
                                slow: false,
                                useOnlineTTS: !effectiveOffline,
                              });
                            }
                          }}
                          className={`min-h-[64px] text-left rounded-2xl border-2 border-b-4 p-4 transition-all flex items-center gap-3 ${
                            isCorrectOpt
                              ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200'
                              : isWrongSelected
                                ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200'
                                : isSelected
                                  ? 'border-[#1D4ED8] dark:border-blue-400 bg-blue-50 dark:bg-blue-950/50 text-slate-900 dark:text-white'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                            {oIdx + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm sm:text-base font-bold leading-snug">
                              {opt.label}
                            </p>
                            {opt.sub && (
                              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                {opt.sub}
                              </p>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 2. WORD BANK (Assemble Sentence) */}
              {currentExercise.type === 'word-bank' && (
                <div className="space-y-5">
                  <button
                    type="button"
                    onClick={() =>
                      void speakText(currentExercise.target, language, {
                        slow: false,
                        useOnlineTTS: !effectiveOffline,
                      })
                    }
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Volume2 className="h-4 w-4 text-[#1D4ED8] dark:text-blue-400" />
                    Escuchar pista de audio
                  </button>

                  {/* Answer Tray */}
                  <div className="min-h-[84px] rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/70 p-3 flex flex-wrap items-center gap-2">
                    {chosenTileIds.length === 0 ? (
                      <span className="text-xs sm:text-sm text-slate-400 dark:text-slate-500 px-1">
                        Toca las fichas de abajo en el orden correcto...
                      </span>
                    ) : (
                      chosenTileIds.map((tileId) => {
                        const tile = currentExercise.wordTiles?.find(
                          (t) => t.id === tileId,
                        );
                        if (!tile) return null;
                        return (
                          <button
                            key={tile.id}
                            type="button"
                            disabled={Boolean(feedback)}
                            onClick={() =>
                              setChosenTileIds((prev) =>
                                prev.filter((id) => id !== tile.id),
                              )
                            }
                            className="min-h-[44px] rounded-xl border-2 border-b-4 border-[#1D4ED8] dark:border-blue-500 bg-blue-50 dark:bg-blue-950/60 px-3.5 py-1.5 text-center transition-all"
                          >
                            <span className="block text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                              {tile.text}
                            </span>
                            {tile.sub && (
                              <span className="block text-[11px] font-medium text-[#B91C1C] dark:text-red-400">
                                {tile.sub}
                              </span>
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* Available Tiles */}
                  <div className="flex flex-wrap gap-2.5">
                    {currentExercise.wordTiles?.map((tile) => {
                      const isUsed = chosenTileIds.includes(tile.id);
                      return (
                        <button
                          key={tile.id}
                          type="button"
                          disabled={isUsed || Boolean(feedback)}
                          onClick={() =>
                            setChosenTileIds((prev) => [...prev, tile.id])
                          }
                          className={`min-h-[46px] rounded-xl border-2 border-b-4 px-3.5 py-1.5 text-center transition-all ${
                            isUsed
                              ? 'border-slate-200 dark:border-slate-800 bg-slate-200/70 dark:bg-slate-800/50 text-transparent select-none'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 active:border-b-2 active:translate-y-[2px]'
                          }`}
                        >
                          <span className="block text-sm sm:text-base font-bold">
                            {tile.text}
                          </span>
                          {tile.sub && (
                            <span
                              className={`block text-[11px] font-medium ${
                                isUsed
                                  ? 'text-transparent'
                                  : 'text-[#B91C1C] dark:text-red-400'
                              }`}
                            >
                              {tile.sub}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 3. MATCH PAIRS */}
              {currentExercise.type === 'match-pairs' && currentExercise.pairs && (
                <div className="grid grid-cols-2 gap-3 sm:gap-4">
                  {/* Spanish Left Column */}
                  <div className="space-y-2.5">
                    {currentExercise.pairs.map((p) => {
                      const isMatched = matchedPairIds.includes(p.id);
                      const isSelected = selectedLeftId === p.id;
                      const isErr = pairErrorIds?.left === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          disabled={isMatched || Boolean(feedback)}
                          onClick={() => handleSelectPair('left', p.id)}
                          className={`w-full min-h-[60px] rounded-2xl border-2 border-b-4 px-3.5 py-2.5 text-left text-xs sm:text-sm font-bold transition-all ${
                            isMatched
                              ? 'border-emerald-500/40 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 opacity-60'
                              : isErr
                                ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                                : isSelected
                                  ? 'border-[#1D4ED8] dark:border-blue-400 bg-blue-50 dark:bg-blue-950/50'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {p.es}
                        </button>
                      );
                    })}
                  </div>

                  {/* Target Right Column */}
                  <div className="space-y-2.5">
                    {shuffledRightPairs.map((p) => {
                      const isMatched = matchedPairIds.includes(p.id);
                      const isSelected = selectedRightId === p.id;
                      const isErr = pairErrorIds?.right === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          disabled={isMatched || Boolean(feedback)}
                          onClick={() => handleSelectPair('right', p.id)}
                          className={`w-full min-h-[60px] rounded-2xl border-2 border-b-4 px-3.5 py-2.5 text-left transition-all ${
                            isMatched
                              ? 'border-emerald-500/40 bg-emerald-50/60 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 opacity-60'
                              : isErr
                                ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                                : isSelected
                                  ? 'border-[#1D4ED8] dark:border-blue-400 bg-blue-50 dark:bg-blue-950/50'
                                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          <p className="text-sm sm:text-base font-bold leading-snug">
                            {p.target}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {p.sub}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 4. SPEAK OR TYPE FALLBACK */}
              {currentExercise.type === 'speak' && (
                <div className="space-y-5">
                  <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-2">
                    <p
                      className={`font-extrabold text-slate-900 dark:text-slate-100 ${
                        language === 'zh'
                          ? 'text-3xl sm:text-4xl tracking-wide'
                          : 'text-2xl sm:text-3xl'
                      }`}
                    >
                      {currentExercise.target}
                    </p>
                    <p
                      className={`text-sm font-medium ${
                        language === 'zh'
                          ? 'text-[#B91C1C] dark:text-red-400'
                          : 'font-mono text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {currentExercise.romanization}
                    </p>
                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() =>
                          void speakText(currentExercise.target, language, {
                            slow: false,
                            useOnlineTTS: !effectiveOffline,
                          })
                        }
                        className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 px-3.5 py-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-blue-300"
                      >
                        <Volume2 className="h-4 w-4" />
                        Escuchar modelo
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void speakText(currentExercise.target, language, {
                            slow: true,
                            useOnlineTTS: !effectiveOffline,
                          })
                        }
                        className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                      >
                        <Turtle className="h-4 w-4 text-emerald-500" />
                        0.75x
                      </button>
                    </div>
                  </div>

                  {!speakFallbackToType ? (
                    <div className="space-y-3">
                      <button
                        type="button"
                        disabled={voice.isProcessing || Boolean(feedback)}
                        onClick={() => void voice.start()}
                        className={`w-full min-h-[58px] inline-flex items-center justify-center gap-2.5 rounded-2xl border-b-4 px-5 py-3 text-base font-bold transition-all active:border-b-0 active:translate-y-[2px] ${
                          voice.isRecording
                            ? 'bg-[#B91C1C] border-[#7F1D1D] text-white'
                            : accentBtn
                        } disabled:opacity-55`}
                      >
                        {voice.isProcessing ? (
                          <>
                            <Loader2 className="h-5 w-5 animate-spin" />
                            Evaluando pronunciación...
                          </>
                        ) : voice.isRecording ? (
                          <>
                            <Square className="h-4 w-4 fill-current" />
                            Detener y calificar
                          </>
                        ) : (
                          <>
                            <Mic className="h-5 w-5" />
                            Pulsa para hablar ({language === 'zh' ? 'Chino' : 'Inglés'})
                          </>
                        )}
                      </button>

                      {voice.error && (
                        <p className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-900 dark:text-amber-200">
                          {voice.error}
                        </p>
                      )}

                      {!feedback && (
                        <button
                          type="button"
                          onClick={() => setSpeakFallbackToType(true)}
                          className="w-full py-2 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                        >
                          No puedo usar micrófono ahora · Responder escribiendo
                        </button>
                      )}
                    </div>
                  ) : (
                    <input
                      type="text"
                      value={typedText}
                      disabled={Boolean(feedback)}
                      onChange={(e) => setTypedText(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && canCheck) handleCheck();
                      }}
                      placeholder={
                        language === 'zh'
                          ? 'Escribe en caracteres o pinyin...'
                          : 'Escribe la frase en inglés...'
                      }
                      className="min-h-[52px] w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                    />
                  )}
                </div>
              )}

              {/* 5. TYPE ANSWER */}
              {currentExercise.type === 'type-answer' && (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() =>
                      void speakText(currentExercise.target, language, {
                        slow: true,
                        useOnlineTTS: !effectiveOffline,
                      })
                    }
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    <Volume2 className="h-4 w-4 text-[#1D4ED8] dark:text-blue-400" />
                    Escuchar pista lenta
                  </button>

                  <input
                    type="text"
                    value={typedText}
                    disabled={Boolean(feedback)}
                    onChange={(e) => setTypedText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && canCheck) handleCheck();
                    }}
                    placeholder={
                      language === 'zh'
                        ? 'Escribe en chino simplificado o pinyin (ej. ni hao)...'
                        : 'Escribe en inglés...'
                    }
                    className="min-h-[54px] w-full rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
              )}
            </div>
          </main>

          {/* Bottom Feedback & Action Footer */}
          <footer
            className={`border-t px-4 py-4 sm:px-6 ${
              feedback
                ? feedback.passed
                  ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60'
                  : 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/60'
                : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950'
            }`}
          >
            <div className="mx-auto flex w-full max-w-2xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              {feedback ? (
                <>
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 font-extrabold text-sm sm:text-base">
                      {feedback.passed ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      ) : (
                        <RotateCcw className="h-5 w-5 text-rose-600 dark:text-rose-400 shrink-0" />
                      )}
                      <span
                        className={
                          feedback.passed
                            ? 'text-emerald-800 dark:text-emerald-200'
                            : 'text-rose-800 dark:text-rose-200'
                        }
                      >
                        {feedback.headline}
                      </span>
                    </div>
                    {feedback.transcript && (
                      <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        Escuchamos: “{feedback.transcript}”
                      </p>
                    )}
                    {feedback.tokenMatches &&
                      feedback.tokenMatches.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {feedback.tokenMatches.map((tm, tIdx) => (
                            <span
                              key={`${tm.token}-${tIdx}`}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-xs font-bold ${
                                tm.matched
                                  ? 'border-emerald-300 dark:border-emerald-700 bg-white/80 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                  : 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200'
                              }`}
                            >
                              {tm.matched ? '✓' : '!'} {tm.token}
                            </span>
                          ))}
                        </div>
                      )}
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                      {feedback.detail}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleContinue}
                    className={`min-h-[48px] rounded-2xl border-b-4 px-7 py-3 text-sm font-bold text-white transition-all active:border-b-0 active:translate-y-[2px] whitespace-nowrap shrink-0 ${
                      feedback.passed
                        ? 'border-[#065F46] bg-[#047857] hover:bg-[#059669]'
                        : 'border-rose-800 bg-rose-600 hover:bg-rose-700'
                    }`}
                  >
                    Continuar
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleSkip}
                    className="min-h-[44px] rounded-2xl border border-slate-200 dark:border-slate-700 bg-transparent px-5 py-2.5 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    Saltar por ahora
                  </button>

                  {currentExercise.type !== 'match-pairs' &&
                    (currentExercise.type !== 'speak' || speakFallbackToType) && (
                      <button
                        type="button"
                        disabled={!canCheck}
                        onClick={handleCheck}
                        className="min-h-[48px] rounded-2xl border-b-4 border-[#065F46] bg-[#047857] px-8 py-3 text-sm font-bold text-white hover:bg-[#059669] disabled:border-slate-300 dark:disabled:border-slate-800 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 active:border-b-0 active:translate-y-[2px]"
                      >
                        Comprobar
                      </button>
                    )}
                </>
              )}
            </div>
          </footer>
        </>
      ) : null}
    </div>
  );
};
