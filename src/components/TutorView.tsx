import {
  Award,
  BookMarked,
  BookOpenText,
  CalendarClock,
  Check,
  Compass,
  Crown,
  Flame,
  Gem,
  Headphones,
  Loader2,
  Lock,
  MessageSquare,
  Mic,
  Music,
  PenTool,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  SignpostBig,
  Sparkles,
  Target,
  Users,
  Volume2,
  Zap,
} from 'lucide-react';
import React, {useEffect, useMemo, useState} from 'react';
import {CULTURAL_NOTES} from '../data/culturalNotes';
import {INTERACTIVE_STORIES} from '../data/interactiveStories';
import {
  ACHIEVEMENTS,
  CHINESE_CURRICULUM,
  CURRICULUM_SECTIONS,
  ENGLISH_CURRICULUM,
  PROFESSOR_PROFILES,
  buildAdaptiveReviewExercises,
  buildLessonExercises,
  buildSrsReviewExercises,
  computeLevelFromProgress,
  getDueReviewSteps,
} from '../data/tutorCurriculum';
import {useVoiceCapture} from '../hooks/useVoiceCapture';
import {apiUrl, hasOnlineAiBackend} from '../services/apiConfig';
import {playSuccessFeedback, playTapFeedback} from '../services/feedbackService';
import {translateOffline} from '../services/offlineEngine';
import {
  isOfflineAiPackReady,
  translateTextOfflineAI,
} from '../services/offlinePackManager';
import {speakText, stopSpeaking} from '../services/speechService';
import type {
  LearningLang,
  LessonExercise,
  TranslationResult,
  TutorLessonStep,
  TutorProgressStore,
} from '../types';
import {AudioPodcastModal} from './AudioPodcastModal';
import {ChineseSignsModal} from './ChineseSignsModal';
import {ChineseToneAndWritingModal} from './ChineseToneAndWritingModal';
import {DuolingoLessonModal} from './DuolingoLessonModal';
import {InteractiveStoriesModal} from './InteractiveStoriesModal';
import {LightningChallengeModal} from './LightningChallengeModal';
import {PlacementTestModal} from './PlacementTestModal';
import {RoleplayModal} from './RoleplayModal';
import {ShadowingModal} from './ShadowingModal';
import {SurvivalMissionsModal} from './SurvivalMissionsModal';

interface TutorViewProps {
  language: LearningLang;
  isOnline: boolean;
  forceOffline: boolean;
  tutorStore: TutorProgressStore;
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

const WINDING_OFFSETS = [0, -36, 0, 36];

function findSectionIdForUnit(unitNumber: number): number {
  const found = CURRICULUM_SECTIONS.find(
    (s) => unitNumber >= s.startUnit && unitNumber <= s.endUnit,
  );
  return found?.id ?? 1;
}

export const TutorView: React.FC<TutorViewProps> = ({
  language,
  isOnline,
  forceOffline,
  tutorStore,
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
  const curriculum =
    language === 'zh' ? CHINESE_CURRICULUM : ENGLISH_CURRICULUM;
  const profile = PROFESSOR_PROFILES[language];
  const langProgress = tutorStore[language];
  const effectiveOffline = !isOnline || forceOffline;

  const unlockedLevel = useMemo(
    () =>
      computeLevelFromProgress(curriculum, langProgress.completedStepIds),
    [curriculum, langProgress.completedStepIds],
  );

  const activeSectionId = useMemo(
    () => findSectionIdForUnit(unlockedLevel),
    [unlockedLevel],
  );

  const [selectedSectionId, setSelectedSectionId] =
    useState<number>(activeSectionId);

  const [activeLesson, setActiveLesson] = useState<{
    title: string;
    exercises: LessonExercise[];
  } | null>(null);
  const [showRoleplay, setShowRoleplay] = useState(false);
  const [showShadowing, setShowShadowing] = useState(false);
  const [showStories, setShowStories] = useState(false);
  const [showPodcast, setShowPodcast] = useState(false);
  const [showPlacementTest, setShowPlacementTest] = useState(false);
  const [showChineseSigns, setShowChineseSigns] = useState(false);
  const [showMissions, setShowMissions] = useState(false);
  const [showLightning, setShowLightning] = useState(false);
  const [chineseLabMode, setChineseLabMode] = useState<
    'tones' | 'writing' | null
  >(null);

  const [questionText, setQuestionText] = useState('');
  const [isAsking, setIsAsking] = useState(false);
  const [tutorReply, setTutorReply] = useState<{
    replyEs: string;
    targetExample: string;
    romanization: string;
    tip: string;
  } | null>(null);

  useEffect(() => {
    setActiveLesson(null);
    setShowRoleplay(false);
    setShowShadowing(false);
    setShowStories(false);
    setShowPodcast(false);
    setShowPlacementTest(false);
    setShowChineseSigns(false);
    setShowMissions(false);
    setShowLightning(false);
    setChineseLabMode(null);
    setTutorReply(null);
    setSelectedSectionId(findSectionIdForUnit(unlockedLevel));
    stopSpeaking();
  }, [language]);

  useEffect(() => {
    const handleBack = (e: Event) => {
      if (
        activeLesson ||
        showRoleplay ||
        showShadowing ||
        showStories ||
        showPodcast ||
        showPlacementTest ||
        showChineseSigns ||
        showMissions ||
        showLightning ||
        chineseLabMode
      ) {
        e.preventDefault();
        stopSpeaking();
        setActiveLesson(null);
        setShowRoleplay(false);
        setShowShadowing(false);
        setShowStories(false);
        setShowPodcast(false);
        setShowPlacementTest(false);
        setShowChineseSigns(false);
        setShowMissions(false);
        setShowLightning(false);
        setChineseLabMode(null);
      }
    };
    window.addEventListener('viavoz:android-back', handleBack);
    return () => window.removeEventListener('viavoz:android-back', handleBack);
  }, [
    activeLesson,
    showRoleplay,
    showShadowing,
    showStories,
    showPodcast,
    showPlacementTest,
    showChineseSigns,
    showMissions,
    showLightning,
    chineseLabMode,
  ]);

  const selectedSection = useMemo(
    () =>
      CURRICULUM_SECTIONS.find((s) => s.id === selectedSectionId) ??
      CURRICULUM_SECTIONS[0],
    [selectedSectionId],
  );

  const visibleUnits = useMemo(
    () =>
      curriculum.filter(
        (u) =>
          u.level >= selectedSection.startUnit &&
          u.level <= selectedSection.endUnit,
      ),
    [curriculum, selectedSection],
  );

  const sectionCulturalNotes = useMemo(
    () =>
      CULTURAL_NOTES.filter(
        (n) => n.language === language && n.sectionId === selectedSectionId,
      ),
    [language, selectedSectionId],
  );

  const dueReviewSteps = useMemo(
    () =>
      getDueReviewSteps(
        curriculum,
        langProgress.completedStepIds,
        langProgress.reviewSchedule,
      ),
    [curriculum, langProgress.completedStepIds, langProgress.reviewSchedule],
  );

  const allStepsFlat = useMemo(
    () => curriculum.flatMap((l) => l.steps),
    [curriculum],
  );

  const nextRecommendedStepId = useMemo(() => {
    const firstIncomplete = allStepsFlat.find(
      (s) => !langProgress.completedStepIds.includes(s.id),
    );
    return firstIncomplete?.id || allStepsFlat[allStepsFlat.length - 1]?.id;
  }, [allStepsFlat, langProgress.completedStepIds]);

  const handleStartNode = (step: TutorLessonStep, unitTitle: string) => {
    stopSpeaking();
    const exercises = buildLessonExercises(curriculum, step, language);
    setActiveLesson({
      title: `${unitTitle} · ${step.es}`,
      exercises,
    });
  };

  const handleStartAdaptiveReview = () => {
    stopSpeaking();
    const exercises = buildAdaptiveReviewExercises(
      curriculum,
      langProgress.weakStepIds,
      language,
    );
    if (exercises.length === 0) return;
    setActiveLesson({
      title: 'Repaso personalizado con tu profesor',
      exercises,
    });
  };

  const handleStartSrsReview = () => {
    stopSpeaking();
    const exercises = buildSrsReviewExercises(
      curriculum,
      dueReviewSteps,
      language,
    );
    if (exercises.length === 0) return;
    setActiveLesson({
      title: 'Repaso inteligente por memoria espaciada',
      exercises,
    });
  };

  const handleAskProfessor = async (rawQuestion?: string) => {
    const q = (rawQuestion ?? questionText).trim();
    if (!q) return;

    setIsAsking(true);

    const weakTitles = allStepsFlat
      .filter((s) => langProgress.weakStepIds.includes(s.id))
      .map((s) => s.es);

    const runOfflineReply = async () => {
      if (isOfflineAiPackReady()) {
        try {
          const neural = await translateTextOfflineAI(q, language);
          const targetExample =
            language === 'zh'
              ? neural.chineseSimplified
              : neural.englishText;
          const romanization =
            language === 'zh' ? neural.chinesePinyin : '';
          if (targetExample) {
            setTutorReply({
              replyEs: `Respuesta adaptada a tu Unidad ${unlockedLevel} de 60 (modo offline): así puedes expresarlo de forma directa.`,
              targetExample,
              romanization,
              tip: 'Escúchalo a 0.75x si quieres practicar cada sílaba despacio.',
            });
            return;
          }
        } catch {
          // fallback to dictionary matcher
        }
      }

      const fallback = translateOffline(q, language, []);
      setTutorReply({
        replyEs: `Respuesta de tu profesor en modo offline (Unidad ${unlockedLevel} de 60): aquí tienes la expresión práctica más cercana.`,
        targetExample:
          language === 'zh'
            ? fallback.chineseSimplified
            : fallback.englishText,
        romanization:
          language === 'zh'
            ? fallback.chinesePinyin
            : fallback.englishPhonetic,
        tip: fallback.contextNote,
      });
    };

    try {
      if (effectiveOffline || !hasOnlineAiBackend()) {
        await runOfflineReply();
        return;
      }

      const res = await fetch(apiUrl('/api/tutor'), {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          question: q,
          language,
          level: unlockedLevel,
          weakTopics: weakTitles,
        }),
      });

      if (!res.ok) {
        await runOfflineReply();
        return;
      }

      const data = (await res.json()) as {
        replyEs: string;
        targetExample: string;
        romanization: string;
        tip: string;
      };
      setTutorReply(data);
    } catch {
      await runOfflineReply();
    } finally {
      setIsAsking(false);
    }
  };

  const askVoice = useVoiceCapture({
    language: 'es',
    preferOffline: effectiveOffline,
    onResult: (transcript) => {
      setQuestionText(transcript);
      void handleAskProfessor(transcript);
    },
  });

  const accentBtn =
    language === 'zh'
      ? 'bg-[#B91C1C] hover:bg-[#991B1B] text-white'
      : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white';
  const accentText =
    language === 'zh'
      ? 'text-[#B91C1C] dark:text-red-400'
      : 'text-[#1D4ED8] dark:text-blue-400';
  const accentSoft =
    language === 'zh'
      ? 'bg-red-50 text-[#B91C1C] dark:bg-red-950/60 dark:text-red-300'
      : 'bg-blue-50 text-[#1D4ED8] dark:bg-blue-950/60 dark:text-blue-300';

  const unitBannerStyle = (lvl: number, isUnlocked: boolean) => {
    if (!isUnlocked) {
      return 'border-slate-300 dark:border-slate-800 bg-slate-200/70 dark:bg-slate-900/60 text-slate-600 dark:text-slate-400';
    }
    if (language === 'zh') {
      const palette = [
        'border-[#991B1B] bg-[#B91C1C] text-white',
        'border-amber-700 bg-amber-600 text-white',
        'border-[#065F46] bg-[#047857] text-white',
        'border-rose-800 bg-rose-700 text-white',
        'border-indigo-900 bg-indigo-700 text-white',
      ];
      return palette[(lvl - 1) % palette.length];
    }
    const palette = [
      'border-[#065F46] bg-[#047857] text-white',
      'border-[#1E3A8A] bg-[#1D4ED8] text-white',
      'border-amber-700 bg-amber-600 text-white',
      'border-teal-800 bg-teal-700 text-white',
      'border-indigo-900 bg-indigo-700 text-white',
    ];
    return palette[(lvl - 1) % palette.length];
  };

  const totalSteps = allStepsFlat.length;
  const completedCount = langProgress.completedStepIds.length;
  const dailyGoalTarget = tutorStore.dailyGoalXp || 50;
  const dailyGoalPct = Math.min(
    100,
    Math.round((tutorStore.todayXp / dailyGoalTarget) * 100),
  );
  const yesterdayKey = new Date(Date.now() - 86_400_000)
    .toISOString()
    .slice(0, 10);
  const protectedYesterday = tutorStore.lastFrozenDate === yesterdayKey;

  const langStories = useMemo(
    () => INTERACTIVE_STORIES.filter((s) => s.language === language),
    [language],
  );
  const langStoriesDone = useMemo(
    () =>
      langStories.filter((s) =>
        (tutorStore.completedStoryIds || []).includes(s.id),
      ).length,
    [langStories, tutorStore.completedStoryIds],
  );

  return (
    <div className="space-y-6">
      {/* Duolingo-Style Top Progress & Streak Summary */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-sm font-extrabold text-white ${
                language === 'zh' ? 'bg-[#B91C1C]' : 'bg-[#1D4ED8]'
              }`}
              aria-hidden="true"
            >
              {language === 'zh' ? '林梅' : 'OB'}
            </div>
            <div className="space-y-1">
              <p className={`text-xs font-semibold ${accentText}`}>
                {profile.roleTitle}
              </p>
              <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100">
                {profile.name}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
                {profile.greetingEs}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              void speakText(profile.greetingEs, 'es', {
                slow: false,
                useOnlineTTS: !effectiveOffline,
              })
            }
            className={`min-h-[44px] self-start inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0 ${accentSoft}`}
          >
            <Volume2 className="h-4 w-4" />
            Oír al profesor
          </button>
        </div>

        {/* Clean Metrics Strip (Streak · Daily XP · Current Unit · Total Lessons) */}
        <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 dark:border-slate-800 sm:grid-cols-4">
          <div className="rounded-2xl bg-[#F7F8FA] dark:bg-slate-950 p-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Racha diaria
            </p>
            <p className="mt-1 inline-flex items-center gap-1.5 text-lg font-extrabold text-orange-500 tabular-nums">
              <Flame className="h-5 w-5 fill-orange-500" />
              {tutorStore.streakDays}{' '}
              {tutorStore.streakDays === 1 ? 'día' : 'días'}
            </p>
          </div>

          <div className="rounded-2xl bg-[#F7F8FA] dark:bg-slate-950 p-3">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span>Meta hoy</span>
              <span>
                {tutorStore.todayXp}/{dailyGoalTarget} XP
              </span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-amber-500 transition-all"
                style={{width: `${dailyGoalPct}%`}}
              />
            </div>
          </div>

          <div className="rounded-2xl bg-[#F7F8FA] dark:bg-slate-950 p-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Unidad actual
            </p>
            <p className="mt-1 text-lg font-extrabold text-slate-900 dark:text-slate-100 tabular-nums">
              {unlockedLevel} de {curriculum.length}
            </p>
          </div>

          <div className="rounded-2xl bg-[#F7F8FA] dark:bg-slate-950 p-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Lecciones ({langProgress.xp} XP)
            </p>
            <p className="mt-1 text-lg font-extrabold text-[#047857] dark:text-emerald-400 tabular-nums">
              {completedCount}/{totalSteps}
            </p>
          </div>
        </div>

        {/* Daily Goal Selector & Streak Freeze Protection */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Meta diaria:
            </span>
            {([
              {xp: 30 as const, label: '30 XP · 5 min'},
              {xp: 50 as const, label: '50 XP · 10 min'},
              {xp: 100 as const, label: '100 XP · 15 min'},
            ]).map((g) => (
              <button
                key={g.xp}
                type="button"
                onClick={() => {
                  playTapFeedback();
                  onChangeDailyGoal(g.xp);
                }}
                className={`min-h-[36px] rounded-xl px-3 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                  dailyGoalTarget === g.xp
                    ? accentBtn
                    : 'border border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                }`}
              >
                {g.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 text-xs font-semibold tabular-nums">
              <span className="inline-flex items-center gap-1 text-cyan-600 dark:text-cyan-400">
                <ShieldCheck className="h-4 w-4" />
                Protectores: {tutorStore.streakFreezes}/3
              </span>
              <span className="text-slate-300 dark:text-slate-700">·</span>
              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                <Gem className="h-4 w-4" />
                {tutorStore.gems} gemas
              </span>
            </div>

            <button
              type="button"
              disabled={tutorStore.gems < 50 || tutorStore.streakFreezes >= 3}
              onClick={() => {
                playSuccessFeedback();
                onBuyStreakFreeze();
              }}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-cyan-300 dark:border-cyan-800 bg-cyan-50 dark:bg-cyan-950/50 px-3 text-xs font-bold text-cyan-900 dark:text-cyan-200 disabled:opacity-45 whitespace-nowrap"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {tutorStore.streakFreezes >= 3
                ? 'Protectores al máximo'
                : 'Canjear Congelador (50 gemas)'}
            </button>
          </div>
        </div>

        {protectedYesterday && (
          <p className="rounded-2xl border border-cyan-200 dark:border-cyan-800 bg-cyan-50 dark:bg-cyan-950/40 px-3.5 py-2.5 text-xs font-medium text-cyan-900 dark:text-cyan-200">
            Tu Congelador de Racha protegió tu racha ayer durante tu día sin conexión.
          </p>
        )}
      </section>

      {/* Adaptive Weak-Spots Training Prompt */}
      {langProgress.weakStepIds.length > 0 && (
        <section className="rounded-3xl border border-amber-300 dark:border-amber-800/80 bg-amber-50/80 dark:bg-amber-950/30 p-4 sm:p-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Target className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-amber-950 dark:text-amber-200">
                Repaso personalizado · {langProgress.weakStepIds.length} tema(s)
                por reforzar
              </h3>
              <p className="text-xs text-amber-900/80 dark:text-amber-200/80">
                Tu profesor preparó una lección corta mezclando tus fallos
                recientes de voz y escritura.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleStartAdaptiveReview}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-2xl border-b-4 border-amber-700 bg-amber-500 px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-amber-600 active:border-b-0 active:translate-y-[2px] whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-4 w-4" />
            Practicar puntos débiles
          </button>
        </section>
      )}

      {/* Interactive Practice Labs: SRS, Roleplay, Shadowing, Stories, Chinese Tone/Writing */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#047857] dark:text-emerald-400 flex items-center gap-1.5">
              <CalendarClock className="h-4 w-4 shrink-0" />
              Repaso Espaciado (SRS)
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
              {dueReviewSteps.length > 0
                ? `${dueReviewSteps.length} palabra(s) listas para repasar hoy`
                : langProgress.completedStepIds.length > 0
                  ? 'Memoria al día · Próximo repaso programado'
                  : 'Completa lecciones para activar repasos'}
            </p>
          </div>
          <button
            type="button"
            disabled={dueReviewSteps.length === 0}
            onClick={handleStartSrsReview}
            className="min-h-[42px] rounded-xl bg-[#047857] px-3.5 text-xs font-bold text-white hover:bg-[#059669] disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            Repasar
          </button>
        </div>

        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className={`text-xs font-semibold flex items-center gap-1.5 ${accentText}`}>
              <Users className="h-4 w-4 shrink-0" />
              Roleplay Situación Real
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Dialoga en cafetería, hotel o taxi con tu profesor
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowRoleplay(true)}
            className={`min-h-[42px] rounded-xl px-3.5 text-xs font-bold whitespace-nowrap shrink-0 ${accentBtn}`}
          >
            Simular
          </button>
        </div>

        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className={`text-xs font-semibold flex items-center gap-1.5 ${accentText}`}>
              <Mic className="h-4 w-4 shrink-0" />
              Evaluador de Pronunciación
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Repite frases y revisa palabra por palabra
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowShadowing(true)}
            className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-800 px-3.5 text-xs font-bold text-slate-800 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            Practicar
          </button>
        </div>

        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
              <BookOpenText className="h-4 w-4 shrink-0" />
              Cuentos Interactivos
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
              {langStoriesDone}/{langStories.length} historias de viaje con audio
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowStories(true)}
            className="min-h-[42px] rounded-xl bg-amber-600 px-3.5 text-xs font-bold text-white hover:bg-amber-700 whitespace-nowrap shrink-0"
          >
            Leer
          </button>
        </div>

        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1.5">
              <Headphones className="h-4 w-4 shrink-0" />
              Modo Solo Audio (Podcast)
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Repasa caminando sin mirar la pantalla
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowPodcast(true)}
            className="min-h-[42px] rounded-xl bg-indigo-600 px-3.5 text-xs font-bold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0"
          >
            Escuchar
          </button>
        </div>

        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-[#047857] dark:text-emerald-400 flex items-center gap-1.5">
              <Compass className="h-4 w-4 shrink-0" />
              Misiones de 5 min
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Aduana, hotel, alergias y taxi paso a paso
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowMissions(true)}
            className="min-h-[42px] rounded-xl bg-[#047857] px-3.5 text-xs font-bold text-white hover:bg-[#059669] whitespace-nowrap shrink-0"
          >
            Entrenar
          </button>
        </div>

        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
              <Zap className="h-4 w-4 shrink-0" />
              Reto Relámpago 60s
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Escucha y responde rápido con rachas x2/x3
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowLightning(true)}
            className="min-h-[42px] rounded-xl bg-amber-500 px-3.5 text-xs font-bold text-white hover:bg-amber-600 whitespace-nowrap shrink-0"
          >
            Jugar
          </button>
        </div>

        {language === 'zh' && (
          <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#B91C1C] dark:text-red-400 flex items-center gap-1.5">
                <Music className="h-4 w-4 shrink-0" />
                Tonos, Trazos y Carteles 中文
              </p>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                Oído tonal, pizarra y señales de calle en China
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setChineseLabMode('tones')}
                className="min-h-[38px] rounded-xl bg-red-50 dark:bg-red-950/60 px-3 text-xs font-bold text-[#B91C1C] dark:text-red-300"
              >
                Tonos
              </button>
              <button
                type="button"
                onClick={() => setChineseLabMode('writing')}
                aria-label="Abrir pizarra de trazos"
                className="min-h-[38px] inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 text-xs font-bold text-slate-700 dark:text-slate-200"
              >
                <PenTool className="h-3.5 w-3.5" />
                Trazos
              </button>
              <button
                type="button"
                onClick={() => setShowChineseSigns(true)}
                className="min-h-[38px] inline-flex items-center gap-1 rounded-xl bg-[#B91C1C] px-3 text-xs font-bold text-white hover:bg-[#991B1B]"
              >
                <SignpostBig className="h-3.5 w-3.5" />
                Carteles
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 5-Stage Selector (Etapas de 12 unidades para navegar las 60 unidades sin saturación) */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Etapas del curso · 60 Unidades
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {selectedSection.titleEs} · {selectedSection.subtitleEs}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPlacementTest(true)}
              className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-500" />
              Test de nivel
            </button>

            {selectedSectionId !== activeSectionId && (
              <button
                type="button"
                onClick={() => setSelectedSectionId(activeSectionId)}
                className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${accentSoft}`}
              >
                <Compass className="h-3.5 w-3.5" />
                Ir a mi unidad actual (U{unlockedLevel})
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {CURRICULUM_SECTIONS.map((sec) => {
            const isSelected = sec.id === selectedSectionId;
            const isSecUnlocked = unlockedLevel >= sec.startUnit;
            const secUnits = curriculum.filter(
              (u) => u.level >= sec.startUnit && u.level <= sec.endUnit,
            );
            const doneUnits = secUnits.filter((u) =>
              u.steps.every((s) => langProgress.completedStepIds.includes(s.id)),
            ).length;
            const isSecCompleted = doneUnits === secUnits.length;

            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setSelectedSectionId(sec.id)}
                className={`min-h-[52px] flex flex-col items-start justify-between rounded-2xl border p-2.5 text-left transition-colors ${
                  isSelected
                    ? language === 'zh'
                      ? 'border-[#B91C1C] bg-red-50/70 dark:bg-red-950/40 text-[#B91C1C] dark:text-red-300'
                      : 'border-[#1D4ED8] bg-blue-50/70 dark:bg-blue-950/40 text-[#1D4ED8] dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1 text-xs font-bold">
                  <span>Etapa {sec.id}</span>
                  {!isSecUnlocked ? (
                    <Lock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  ) : isSecCompleted ? (
                    <Crown className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                  ) : (
                    <span className="text-[11px] font-semibold tabular-nums opacity-80">
                      {doneUnits}/12
                    </span>
                  )}
                </div>
                <span className="mt-1 text-[11px] opacity-80 tabular-nums">
                  U{sec.startUnit}–U{sec.endUnit}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main 2-Column Duolingo Workspace: Left Winding Path | Right Professor & Achievements */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* LEFT: Winding Unit & Lesson Path (12 Units of selected Etapa) */}
        <div className="lg:col-span-7 space-y-8">
          {visibleUnits.map((unit) => {
            const isUnitUnlocked = unit.level <= unlockedLevel;
            const doneInUnit = unit.steps.filter((s) =>
              langProgress.completedStepIds.includes(s.id),
            ).length;

            return (
              <section key={unit.level} className="space-y-6">
                {/* Unit Banner */}
                <div
                  className={`rounded-3xl border-b-4 p-4 sm:p-5 flex items-center justify-between gap-4 ${unitBannerStyle(
                    unit.level,
                    isUnitUnlocked,
                  )}`}
                >
                  <div>
                    <p className="text-xs font-semibold opacity-90 tabular-nums">
                      {isUnitUnlocked
                        ? `${doneInUnit}/${unit.steps.length} lecciones completadas`
                        : `Bloqueada · Completa la Unidad ${unit.level - 1}`}
                    </p>
                    <h3 className="mt-0.5 text-base sm:text-lg font-extrabold">
                      {unit.titleEs}
                    </h3>
                    <p className="text-xs opacity-90">{unit.subtitleEs}</p>
                  </div>

                  {!isUnitUnlocked ? (
                    <Lock className="h-6 w-6 shrink-0 opacity-80" />
                  ) : doneInUnit === unit.steps.length ? (
                    <Crown className="h-7 w-7 shrink-0 text-amber-300" />
                  ) : null}
                </div>

                {/* Winding Circular Nodes */}
                <div className="flex flex-col items-center gap-6 py-2">
                  {unit.steps.map((step, sIdx) => {
                    const isDone = langProgress.completedStepIds.includes(
                      step.id,
                    );
                    const isWeak = langProgress.weakStepIds.includes(step.id);
                    const isCurrent = step.id === nextRecommendedStepId;
                    const bestScore = langProgress.bestScores[step.id];
                    const offsetX =
                      WINDING_OFFSETS[sIdx % WINDING_OFFSETS.length];

                    const nodeColor = !isUnitUnlocked
                      ? 'border-slate-300 dark:border-slate-800 bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                      : isDone
                        ? 'border-[#065F46] bg-[#047857] hover:bg-[#059669] text-white'
                        : isCurrent
                          ? language === 'zh'
                            ? 'border-[#7F1D1D] bg-[#B91C1C] hover:bg-[#991B1B] text-white'
                            : 'border-[#1E3A8A] bg-[#1D4ED8] hover:bg-[#1E40AF] text-white'
                          : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700';

                    return (
                      <div
                        key={step.id}
                        className="flex flex-col items-center text-center transition-transform"
                        style={{transform: `translateX(${offsetX}px)`}}
                      >
                        {isCurrent && isUnitUnlocked && (
                          <span
                            className={`mb-2 rounded-xl border px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide shadow-xs ${
                              language === 'zh'
                                ? 'border-red-200 dark:border-red-800 bg-white dark:bg-slate-900 text-[#B91C1C] dark:text-red-400'
                                : 'border-blue-200 dark:border-blue-800 bg-white dark:bg-slate-900 text-[#1D4ED8] dark:text-blue-400'
                            }`}
                          >
                            Empezar aquí
                          </span>
                        )}

                        <button
                          type="button"
                          disabled={!isUnitUnlocked}
                          onClick={() => handleStartNode(step, unit.titleEs)}
                          aria-label={`Lección ${step.es}: ${
                            !isUnitUnlocked
                              ? 'Bloqueada'
                              : isDone
                                ? 'Completada, repasar'
                                : 'Comenzar'
                          }`}
                          className={`relative flex h-20 w-20 items-center justify-center rounded-full border-b-[6px] transition-all ${
                            isUnitUnlocked
                              ? 'active:border-b-0 active:translate-y-[4px]'
                              : ''
                          } ${
                            isCurrent && isUnitUnlocked
                              ? 'ring-4 ring-offset-4 ring-offset-[#F7F8FA] dark:ring-offset-[#0B1120] ring-blue-400/50 dark:ring-blue-500/40'
                              : ''
                          } ${nodeColor}`}
                        >
                          {!isUnitUnlocked ? (
                            <Lock className="h-7 w-7" />
                          ) : isDone ? (
                            <Check className="h-8 w-8 stroke-[3]" />
                          ) : (
                            <Play className="h-7 w-7 fill-current ml-0.5" />
                          )}
                        </button>

                        <div className="mt-2 max-w-[180px]">
                          <p className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-tight">
                            {step.es}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {step.target}
                            {bestScore !== undefined
                              ? ` · ${bestScore}%`
                              : ` · +${step.xpReward} XP`}
                          </p>
                          {isWeak && isUnitUnlocked && (
                            <p className="mt-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                              Por reforzar
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}

          {/* Cultural Notes & False Friends for Selected Stage */}
          {sectionCulturalNotes.length > 0 && (
            <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <BookMarked className={`h-4 w-4 ${accentText}`} />
                <h3 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                  Notas culturales y falsos amigos · Etapa {selectedSectionId}
                </h3>
              </div>

              <div className="space-y-3">
                {sectionCulturalNotes.map((note) => (
                  <article
                    key={note.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 p-4 space-y-1.5"
                  >
                    <p className={`text-xs font-semibold ${accentText}`}>
                      {note.kind === 'falso-amigo'
                        ? 'Falso amigo'
                        : note.kind === 'etiqueta'
                          ? 'Etiqueta de trato'
                          : 'Dato cultural'}
                    </p>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      {note.titleEs}
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {note.summaryEs}
                    </p>
                    <div className="pt-1.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                          {note.exampleTarget}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {note.exampleRomanization} · {note.exampleEs}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          void speakText(note.exampleTarget, language, {
                            slow: false,
                            useOnlineTTS: !effectiveOffline,
                          })
                        }
                        aria-label={`Escuchar ${note.exampleTarget}`}
                        className={`min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl shrink-0 ${accentSoft}`}
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* RIGHT: Ask the Professor + Achievements */}
        <div className="space-y-5 lg:col-span-5 lg:sticky lg:top-20">
          {/* Ask the Professor */}
          <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-3.5">
            <div className="flex items-center gap-2">
              <MessageSquare className={`h-4 w-4 ${accentText}`} />
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Pregunta a {language === 'zh' ? 'Profa. Mei Lin' : 'Prof. Oliver'}
              </h3>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Pídele ejemplos adaptados a tu Unidad {unlockedLevel} de 60, dudas
              de tonos/pronunciación o cómo decir cualquier frase.
            </p>

            <div className="flex gap-2">
              <input
                type="text"
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleAskProfessor();
                }}
                placeholder="Ej. ¿Cómo pido un taxi en voz alta?"
                className="min-h-[44px] flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-950 px-3.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void askVoice.start()}
                aria-label="Dictar pregunta al profesor"
                className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border ${
                  askVoice.isRecording
                    ? 'border-[#B91C1C] bg-[#B91C1C] text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'
                }`}
              >
                <Mic className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => void handleAskProfessor()}
                disabled={!questionText.trim() || isAsking}
                aria-label="Enviar pregunta"
                className={`min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl ${accentBtn} disabled:opacity-40`}
              >
                {isAsking ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </button>
            </div>

            {tutorReply && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 p-4 space-y-2">
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                  {tutorReply.replyEs}
                </p>
                <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                  {tutorReply.targetExample}
                </p>
                {tutorReply.romanization && (
                  <p className={`text-xs font-medium ${accentText}`}>
                    {tutorReply.romanization}
                  </p>
                )}
                {tutorReply.tip && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Tip: {tutorReply.tip}
                  </p>
                )}
                <button
                  type="button"
                  onClick={() =>
                    void speakText(tutorReply.targetExample, language, {
                      slow: false,
                      useOnlineTTS: !effectiveOffline,
                    })
                  }
                  className={`min-h-[38px] inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${accentSoft}`}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Escuchar ejemplo
                </button>
              </div>
            )}
          </section>

          {/* Achievements (Logros) */}
          <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="h-4 w-4 text-amber-500" />
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Logros de aprendizaje
                </h3>
              </div>
              <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                {tutorStore.unlockedAchievements.length}/{ACHIEVEMENTS.length}
              </span>
            </div>

            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {ACHIEVEMENTS.map((ach) => {
                const unlocked = tutorStore.unlockedAchievements.includes(
                  ach.id,
                );
                return (
                  <li
                    key={ach.id}
                    className={`py-2.5 flex items-start justify-between gap-3 ${
                      unlocked ? '' : 'opacity-55'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        {unlocked ? (
                          <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                        ) : (
                          <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        )}
                        <span>{ach.title}</span>
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {ach.description}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-semibold whitespace-nowrap shrink-0 tabular-nums ${
                        unlocked
                          ? 'text-[#047857] dark:text-emerald-400'
                          : 'text-slate-400'
                      }`}
                    >
                      {unlocked
                        ? `Desbloqueado · +${ach.xpBonus}`
                        : `+${ach.xpBonus} XP`}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>

      {/* Duolingo Interactive Lesson Modal */}
      {activeLesson && (
        <DuolingoLessonModal
          language={language}
          lessonTitle={activeLesson.title}
          exercises={activeLesson.exercises}
          isOnline={isOnline}
          forceOffline={forceOffline}
          currentStreakDays={tutorStore.streakDays}
          onRecordAttempt={onRecordStepAttempt}
          onLessonComplete={onLessonComplete}
          onClose={() => setActiveLesson(null)}
        />
      )}

      {showRoleplay && (
        <RoleplayModal
          language={language}
          unlockedLevel={unlockedLevel}
          isOnline={isOnline}
          forceOffline={forceOffline}
          onAwardXp={(xp) => onAwardRoleplayXp(language, xp)}
          onClose={() => setShowRoleplay(false)}
        />
      )}

      {chineseLabMode && (
        <ChineseToneAndWritingModal
          isOnline={isOnline}
          forceOffline={forceOffline}
          initialMode={chineseLabMode}
          onClose={() => setChineseLabMode(null)}
        />
      )}

      {showShadowing && (
        <ShadowingModal
          language={language}
          unlockedLevel={unlockedLevel}
          isOnline={isOnline}
          forceOffline={forceOffline}
          onAwardXp={(xp) => onAwardShadowingXp(language, xp)}
          onClose={() => setShowShadowing(false)}
        />
      )}

      {showStories && (
        <InteractiveStoriesModal
          language={language}
          unlockedLevel={unlockedLevel}
          completedStoryIds={tutorStore.completedStoryIds || []}
          isOnline={isOnline}
          forceOffline={forceOffline}
          onCompleteStory={onCompleteStory}
          onClose={() => setShowStories(false)}
        />
      )}

      {showPodcast && (
        <AudioPodcastModal
          language={language}
          unlockedLevel={unlockedLevel}
          weakStepIds={langProgress.weakStepIds}
          favoriteTranslations={favoriteTranslations}
          isOnline={isOnline}
          forceOffline={forceOffline}
          onClose={() => setShowPodcast(false)}
        />
      )}

      {showPlacementTest && (
        <PlacementTestModal
          language={language}
          currentUnlockedLevel={unlockedLevel}
          isOnline={isOnline}
          forceOffline={forceOffline}
          onApplyPlacementLevel={(lang, targetUnit) => {
            onApplyPlacementLevel(lang, targetUnit);
            setSelectedSectionId(findSectionIdForUnit(targetUnit));
          }}
          onClose={() => setShowPlacementTest(false)}
        />
      )}

      {showChineseSigns && (
        <ChineseSignsModal
          isOnline={isOnline}
          forceOffline={forceOffline}
          onClose={() => setShowChineseSigns(false)}
        />
      )}

      {showMissions && (
        <SurvivalMissionsModal
          language={language}
          isOnline={isOnline}
          forceOffline={forceOffline}
          onAwardXp={(xp) => onAwardRoleplayXp(language, xp)}
          onClose={() => setShowMissions(false)}
        />
      )}

      {showLightning && (
        <LightningChallengeModal
          language={language}
          unlockedLevel={unlockedLevel}
          onAwardXp={(xp) => onAwardRoleplayXp(language, xp)}
          onClose={() => setShowLightning(false)}
        />
      )}
    </div>
  );
};
