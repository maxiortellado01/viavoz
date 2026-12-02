import {
  Award,
  Flame,
  Play,
  RotateCcw,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {OFFLINE_PHRASEBOOK} from '../data/offlinePhrasebook';
import {
  CHINESE_CURRICULUM,
  ENGLISH_CURRICULUM,
} from '../data/tutorCurriculum';
import {
  playErrorFeedback,
  playLevelUpFeedback,
  playSuccessFeedback,
} from '../services/feedbackService';
import {speakText, stopSpeaking} from '../services/speechService';
import type {LearningLang} from '../types';

interface LightningChallengeModalProps {
  language: LearningLang;
  unlockedLevel: number;
  onAwardXp: (xp: number) => void;
  onClose: () => void;
}

interface ChallengeItem {
  id: string;
  target: string;
  romanization: string;
  es: string;
}

interface ChallengeRound {
  item: ChallengeItem;
  options: ChallengeItem[];
}

function buildPool(language: LearningLang, unlockedLevel: number): ChallengeItem[] {
  const curriculum =
    language === 'zh' ? CHINESE_CURRICULUM : ENGLISH_CURRICULUM;
  const fromUnits = curriculum
    .filter((u) => u.level <= Math.max(unlockedLevel + 4, 15))
    .flatMap((u) =>
      u.steps.map((s) => ({
        id: s.id,
        target: s.target,
        romanization: s.romanization,
        es: s.es,
      })),
    );

  const fromTravel = OFFLINE_PHRASEBOOK.map((p) => ({
    id: `pb-${p.id}`,
    target: language === 'zh' ? p.zh : p.en,
    romanization: language === 'zh' ? p.zhPinyin : p.enPhonetic,
    es: p.es,
  }));

  const seen = new Set<string>();
  const combined: ChallengeItem[] = [];
  for (const item of [...fromUnits, ...fromTravel]) {
    const key = item.es.trim().toLowerCase();
    if (!seen.has(key) && item.target && item.es) {
      seen.add(key);
      combined.push(item);
    }
  }
  return combined;
}

function generateRound(
  pool: ChallengeItem[],
  excludeId?: string,
): ChallengeRound {
  const candidates = pool.filter((x) => x.id !== excludeId);
  const sourcePool = candidates.length >= 4 ? candidates : pool;
  const targetIdx = Math.floor(Math.random() * sourcePool.length);
  const targetItem = sourcePool[targetIdx];

  const distractors: ChallengeItem[] = [];
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  for (const item of shuffled) {
    if (item.id !== targetItem.id && item.es !== targetItem.es) {
      distractors.push(item);
      if (distractors.length === 3) break;
    }
  }

  const options = [targetItem, ...distractors].sort(() => Math.random() - 0.5);
  return {item: targetItem, options};
}

export const LightningChallengeModal: React.FC<
  LightningChallengeModalProps
> = ({language, unlockedLevel, onAwardXp, onClose}) => {
  const pool = useMemo(
    () => buildPool(language, unlockedLevel),
    [language, unlockedLevel],
  );
  const bestStorageKey = `viavoz-lightning-best-${language}`;

  const [bestScore, setBestScore] = useState<number>(() => {
    try {
      const raw = Number(localStorage.getItem(bestStorageKey) || '0');
      return Number.isFinite(raw) ? raw : 0;
    } catch {
      return 0;
    }
  });
  const [stage, setStage] = useState<'ready' | 'playing' | 'finished'>('ready');
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [round, setRound] = useState<ChallengeRound>(() => generateRound(pool));
  const [flashState, setFlashState] = useState<{
    pickedId: string;
    ok: boolean;
  } | null>(null);
  const [awardedXp, setAwardedXp] = useState(0);

  const scoreRef = useRef(0);
  const awardedRef = useRef(false);

  const speakRoundAudio = useCallback(
    (text: string) => {
      void speakText(text, language, {
        slow: false,
        useOnlineTTS: false,
      });
    },
    [language],
  );

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const finishGame = useCallback(() => {
    stopSpeaking();
    setStage('finished');
    if (awardedRef.current) return;
    awardedRef.current = true;

    const finalScore = scoreRef.current;
    const xp = finalScore > 0 ? Math.min(60, Math.max(10, finalScore * 2)) : 5;
    setAwardedXp(xp);
    onAwardXp(xp);
    playLevelUpFeedback();

    if (finalScore > bestScore) {
      setBestScore(finalScore);
      try {
        localStorage.setItem(bestStorageKey, String(finalScore));
      } catch {
        // ignore storage error
      }
    }
  }, [bestScore, bestStorageKey, onAwardXp]);

  useEffect(() => {
    if (stage !== 'playing') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          finishGame();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stage, finishGame]);

  const handleStart = () => {
    awardedRef.current = false;
    scoreRef.current = 0;
    setScore(0);
    setStreak(0);
    setCorrectCount(0);
    setAnsweredCount(0);
    setSecondsLeft(60);
    setFlashState(null);
    const first = generateRound(pool);
    setRound(first);
    setStage('playing');
    speakRoundAudio(first.item.target);
  };

  const handlePickOption = (picked: ChallengeItem) => {
    if (stage !== 'playing' || flashState) return;
    const isOk = picked.id === round.item.id;
    setFlashState({pickedId: picked.id, ok: isOk});
    setAnsweredCount((c) => c + 1);

    if (isOk) {
      playSuccessFeedback();
      const nextStreak = streak + 1;
      const multiplier = nextStreak >= 6 ? 3 : nextStreak >= 3 ? 2 : 1;
      const nextScore = scoreRef.current + multiplier;
      scoreRef.current = nextScore;
      setScore(nextScore);
      setStreak(nextStreak);
      setCorrectCount((c) => c + 1);
    } else {
      playErrorFeedback();
      setStreak(0);
    }

    window.setTimeout(() => {
      setFlashState(null);
      const nextRound = generateRound(pool, round.item.id);
      setRound(nextRound);
      if (stage === 'playing') {
        speakRoundAudio(nextRound.item.target);
      }
    }, 360);
  };

  const multiplier = streak >= 6 ? 3 : streak >= 3 ? 2 : 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/80 p-3 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Reto Relámpago 60 segundos"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xl space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400">
              <Zap className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                Reto Relámpago 60s · Oído Rápido
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {language === 'zh' ? 'Chino Mandarín' : 'Inglés'} · Mejor marca: {bestScore} pts
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onClose();
            }}
            aria-label="Cerrar reto relámpago"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Ready screen */}
        {stage === 'ready' && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 p-6 text-center space-y-4">
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
              Escucha frases a velocidad real durante <strong className="text-slate-900 dark:text-white">60 segundos</strong> y toca su significado en español lo más rápido posible. Encadena aciertos para activar combos <strong className="text-amber-600 dark:text-amber-400">x2</strong> y <strong className="text-amber-600 dark:text-amber-400">x3</strong>.
            </p>
            <button
              type="button"
              onClick={handleStart}
              className="min-h-[52px] inline-flex items-center gap-2 rounded-2xl bg-amber-500 px-6 text-sm font-extrabold text-white hover:bg-amber-600 border-b-4 border-amber-700 active:border-b-0 active:translate-y-[2px]"
            >
              <Play className="h-5 w-5" />
              ¡Empezar los 60 segundos!
            </button>
          </div>
        )}

        {/* Active Gameplay */}
        {stage === 'playing' && (
          <div className="space-y-4">
            {/* Timer + Score + Combo strip */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs sm:text-sm font-bold tabular-nums">
                <span
                  className={
                    secondsLeft <= 10
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-slate-700 dark:text-slate-200'
                  }
                >
                  Tiempo: {secondsLeft}s
                </span>
                <div className="flex items-center gap-3">
                  {streak >= 2 && (
                    <span className="inline-flex items-center gap-1 text-orange-500">
                      <Flame className="h-4 w-4 fill-orange-500" />
                      Combo x{multiplier}
                    </span>
                  )}
                  <span className="text-[#1D4ED8] dark:text-blue-400">
                    {score} pts
                  </span>
                </div>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className={`h-full transition-all duration-500 ${
                    secondsLeft <= 10 ? 'bg-rose-500' : 'bg-amber-500'
                  }`}
                  style={{width: `${Math.round((secondsLeft / 60) * 100)}%`}}
                />
              </div>
            </div>

            {/* Audio Prompt Card */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 p-5 text-center space-y-3">
              <button
                type="button"
                onClick={() => speakRoundAudio(round.item.target)}
                className="mx-auto min-h-[54px] inline-flex items-center gap-2.5 rounded-2xl bg-[#1D4ED8] px-6 text-sm font-bold text-white hover:bg-[#1E40AF]"
              >
                <Volume2 className="h-5 w-5" />
                Escuchar frase
              </button>
              <p className="text-base font-bold text-slate-800 dark:text-slate-100">
                {round.item.target}
              </p>
              {round.item.romanization && (
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {round.item.romanization}
                </p>
              )}
            </div>

            {/* 4 Spanish Answer Choices */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {round.options.map((opt) => {
                const isPicked = flashState?.pickedId === opt.id;
                const isTrueCorrect = opt.id === round.item.id;
                let cls =
                  'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 hover:border-amber-500';
                if (flashState) {
                  if (isTrueCorrect) {
                    cls =
                      'border-[#047857] bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200';
                  } else if (isPicked && !flashState.ok) {
                    cls =
                      'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200';
                  }
                }
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={Boolean(flashState)}
                    onClick={() => handlePickOption(opt)}
                    className={`min-h-[56px] rounded-2xl border px-4 py-2.5 text-sm font-semibold text-left transition-colors ${cls}`}
                  >
                    {opt.es}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Finished Summary */}
        {stage === 'finished' && (
          <div className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-6 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500 text-white">
              <Award className="h-7 w-7" />
            </div>
            <div>
              <h3 className="text-xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                ¡Tiempo! {score} puntos
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 tabular-nums">
                {correctCount}/{answeredCount} aciertos · +{awardedXp} XP ganados · Récord: {bestScore} pts
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={handleStart}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 text-xs font-bold text-slate-800 dark:text-slate-100"
              >
                <RotateCcw className="h-4 w-4" />
                Jugar de nuevo
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] rounded-xl bg-amber-500 px-5 text-xs font-bold text-white hover:bg-amber-600"
              >
                Volver al curso
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
