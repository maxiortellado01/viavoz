import {
  BookOpenText,
  CheckCircle2,
  ChevronRight,
  Lock,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {INTERACTIVE_STORIES} from '../data/interactiveStories';
import {
  playErrorFeedback,
  playLevelUpFeedback,
  playSuccessFeedback,
  playTapFeedback,
} from '../services/feedbackService';
import {speakText, stopSpeaking} from '../services/speechService';
import type {InteractiveStory, LearningLang} from '../types';

interface InteractiveStoriesModalProps {
  language: LearningLang;
  unlockedLevel: number;
  completedStoryIds: string[];
  isOnline: boolean;
  forceOffline: boolean;
  onCompleteStory: (storyId: string, language: LearningLang, xp: number) => void;
  onClose: () => void;
}

export const InteractiveStoriesModal: React.FC<InteractiveStoriesModalProps> = ({
  language,
  unlockedLevel,
  completedStoryIds,
  isOnline,
  forceOffline,
  onCompleteStory,
  onClose,
}) => {
  const effectiveOffline = !isOnline || forceOffline;
  const stories = useMemo(
    () => INTERACTIVE_STORIES.filter((s) => s.language === language),
    [language],
  );

  const [activeStory, setActiveStory] = useState<InteractiveStory | null>(null);
  const [visibleLinesCount, setVisibleLinesCount] = useState(1);
  const [showTranslations, setShowTranslations] = useState(false);
  const [answeredCheckpoints, setAnsweredCheckpoints] = useState<
    Record<number, {selectedId: string; correct: boolean}>
  >({});
  const [finishedStory, setFinishedStory] = useState(false);

  const accentBtn =
    language === 'zh'
      ? 'bg-[#B91C1C] hover:bg-[#991B1B] text-white'
      : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white';
  const accentText =
    language === 'zh'
      ? 'text-[#B91C1C] dark:text-red-400'
      : 'text-[#1D4ED8] dark:text-blue-400';

  const openStory = (story: InteractiveStory) => {
    playTapFeedback();
    setActiveStory(story);
    setVisibleLinesCount(1);
    setAnsweredCheckpoints({});
    setFinishedStory(false);
    void speakText(story.lines[0].targetText, language, {
      slow: false,
      useOnlineTTS: !effectiveOffline,
    });
  };

  const currentVisibleLines = activeStory
    ? activeStory.lines.slice(0, visibleLinesCount)
    : [];
  const lastRevealedIdx = visibleLinesCount - 1;
  const blockingCheckpoint = activeStory?.checkpoints.find(
    (cp) =>
      cp.afterLineIndex === lastRevealedIdx &&
      !answeredCheckpoints[cp.afterLineIndex]?.correct,
  );

  const handleAnswerCheckpoint = (afterLineIndex: number, optionId: string) => {
    if (!activeStory) return;
    const cp = activeStory.checkpoints.find(
      (c) => c.afterLineIndex === afterLineIndex,
    );
    if (!cp) return;
    const isCorrect = cp.correctOptionId === optionId;
    if (isCorrect) {
      playSuccessFeedback();
    } else {
      playErrorFeedback();
    }
    setAnsweredCheckpoints((prev) => ({
      ...prev,
      [afterLineIndex]: {selectedId: optionId, correct: isCorrect},
    }));
  };

  const handleNextLine = () => {
    if (!activeStory || blockingCheckpoint) return;

    if (visibleLinesCount >= activeStory.lines.length) {
      playLevelUpFeedback();
      setFinishedStory(true);
      onCompleteStory(activeStory.id, language, activeStory.xpReward);
      return;
    }

    playTapFeedback();
    const nextIdx = visibleLinesCount;
    setVisibleLinesCount(nextIdx + 1);
    const nextLine = activeStory.lines[nextIdx];
    if (nextLine) {
      void speakText(nextLine.targetText, language, {
        slow: false,
        useOnlineTTS: !effectiveOffline,
      });
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#F7F8FA] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100"
      role="dialog"
      aria-modal="true"
      aria-label="Cuentos cortos interactivos"
    >
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <BookOpenText className={`h-5 w-5 shrink-0 ${accentText}`} />
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold truncate">
              {activeStory
                ? activeStory.titleEs
                : `Cuentos Interactivos · ${language === 'zh' ? 'Chino' : 'Inglés'}`}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              {activeStory
                ? `${activeStory.titleTarget} · ${activeStory.settingEs}`
                : 'Historias breves en audio con preguntas de comprensión'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {activeStory && (
            <button
              type="button"
              onClick={() => setShowTranslations((v) => !v)}
              className="min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold"
            >
              {showTranslations ? 'Ocultar español' : 'Ver español'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              if (activeStory) {
                setActiveStory(null);
              } else {
                onClose();
              }
            }}
            aria-label={activeStory ? 'Volver a cuentos' : 'Cerrar cuentos'}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-5">
        {!activeStory ? (
          <div className="mx-auto max-w-2xl space-y-3">
            {stories.map((story) => {
              const isDone = completedStoryIds.includes(story.id);
              const isLocked = unlockedLevel < story.minUnit;
              return (
                <button
                  key={story.id}
                  type="button"
                  onClick={() => {
                    if (!isLocked) openStory(story);
                  }}
                  disabled={isLocked}
                  className={`w-full rounded-3xl border p-4 sm:p-5 text-left transition-colors flex items-center justify-between gap-4 ${
                    isLocked
                      ? 'border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900/50 opacity-65 cursor-not-allowed'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/80'
                  }`}
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className={`font-semibold ${accentText}`}>
                        {story.levelLabel}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{story.settingEs}</span>
                    </div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {story.titleEs}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {story.titleTarget} · +{story.xpReward} XP
                    </p>
                  </div>

                  {isLocked ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 shrink-0">
                      <Lock className="h-4 w-4" />
                      U{story.minUnit}
                    </span>
                  ) : isDone ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                      <CheckCircle2 className="h-5 w-5" />
                      Leído
                    </span>
                  ) : (
                    <ChevronRight className="h-5 w-5 text-slate-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        ) : finishedStory ? (
          <div className="mx-auto max-w-md py-10 text-center space-y-5">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400">
              <Sparkles className="h-8 w-8" />
            </div>
            <h3 className="text-2xl font-extrabold">¡Cuento completado!</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Entrenaste comprensión auditiva con “{activeStory.titleEs}” y
              sumaste <strong>+{activeStory.xpReward} XP</strong> y{' '}
              <strong>+15 gemas</strong>.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => setActiveStory(null)}
                className={`flex-1 min-h-[48px] rounded-2xl font-bold text-sm ${accentBtn}`}
              >
                Elegir otro cuento
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[48px] rounded-2xl border border-slate-300 dark:border-slate-700 px-5 text-sm font-semibold"
              >
                Volver al curso
              </button>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-2xl space-y-4 pb-24">
            {currentVisibleLines.map((line, idx) => {
              const cp = activeStory.checkpoints.find(
                (c) => c.afterLineIndex === idx,
              );
              const cpState = answeredCheckpoints[idx];
              return (
                <React.Fragment key={line.id}>
                  <article
                    className={`rounded-2xl border p-4 space-y-1.5 ${
                      line.isNarrator
                        ? 'border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/60'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                        {line.speaker}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          void speakText(line.targetText, language, {
                            slow: false,
                            useOnlineTTS: !effectiveOffline,
                          })
                        }
                        aria-label={`Escuchar línea de ${line.speaker}`}
                        className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                      {line.targetText}
                    </p>
                    <p className={`text-xs font-medium ${accentText}`}>
                      {line.romanization}
                    </p>
                    {(showTranslations || line.isNarrator) && (
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 pt-0.5">
                        {line.spanishText}
                      </p>
                    )}
                  </article>

                  {cp && (
                    <div className="rounded-2xl border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 p-4 space-y-3">
                      <p className="text-sm font-bold text-amber-950 dark:text-amber-200">
                        {cp.questionEs}
                      </p>
                      <div className="space-y-2">
                        {cp.options.map((opt) => {
                          const picked = cpState?.selectedId === opt.id;
                          const isRight =
                            cpState?.correct && opt.id === cp.correctOptionId;
                          const isWrong = picked && !cpState?.correct;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              disabled={Boolean(cpState?.correct)}
                              onClick={() =>
                                handleAnswerCheckpoint(idx, opt.id)
                              }
                              className={`w-full min-h-[44px] rounded-xl border px-3.5 py-2 text-left text-xs sm:text-sm font-semibold transition-colors ${
                                isRight
                                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-900 dark:text-emerald-200'
                                  : isWrong
                                    ? 'border-rose-500 bg-rose-50 dark:bg-rose-950/60 text-rose-900 dark:text-rose-200'
                                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>
                      {cpState && (
                        <p
                          className={`text-xs font-medium ${
                            cpState.correct
                              ? 'text-emerald-800 dark:text-emerald-300'
                              : 'text-rose-700 dark:text-rose-300'
                          }`}
                        >
                          {cpState.correct
                            ? cp.explanationEs
                            : 'Intenta otra opción mirando el diálogo de arriba.'}
                        </p>
                      )}
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        )}
      </main>

      {activeStory && !finishedStory && (
        <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4">
          <div className="mx-auto max-w-2xl flex items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Línea {visibleLinesCount} de {activeStory.lines.length}
            </span>
            <button
              type="button"
              disabled={Boolean(blockingCheckpoint)}
              onClick={handleNextLine}
              className={`min-h-[48px] rounded-2xl px-6 text-sm font-bold disabled:opacity-40 ${accentBtn}`}
            >
              {visibleLinesCount >= activeStory.lines.length
                ? 'Finalizar cuento'
                : 'Continuar'}
            </button>
          </div>
        </footer>
      )}
    </div>
  );
};
