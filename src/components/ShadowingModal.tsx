import {
  AlertCircle,
  Award,
  Check,
  Loader2,
  Mic,
  Square,
  Turtle,
  Volume2,
  X,
} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {
  CHINESE_CURRICULUM,
  ENGLISH_CURRICULUM,
  PROFESSOR_PROFILES,
} from '../data/tutorCurriculum';
import {useVoiceCapture} from '../hooks/useVoiceCapture';
import {
  playErrorFeedback,
  playSuccessFeedback,
  playTapFeedback,
} from '../services/feedbackService';
import {
  evaluatePronunciation,
  speakText,
  stopSpeaking,
} from '../services/speechService';
import type {LearningLang, PronunciationEvaluation} from '../types';

interface ShadowingModalProps {
  language: LearningLang;
  unlockedLevel: number;
  isOnline: boolean;
  forceOffline: boolean;
  onAwardXp: (xp: number) => void;
  onClose: () => void;
}

export const ShadowingModal: React.FC<ShadowingModalProps> = ({
  language,
  unlockedLevel,
  isOnline,
  forceOffline,
  onAwardXp,
  onClose,
}) => {
  const effectiveOffline = !isOnline || forceOffline;
  const profile = PROFESSOR_PROFILES[language];
  const curriculum =
    language === 'zh' ? CHINESE_CURRICULUM : ENGLISH_CURRICULUM;

  const practicePhrases = useMemo(() => {
    const unlockedUnits = curriculum.filter((u) => u.level <= unlockedLevel + 1);
    const pool = unlockedUnits.slice(-4).flatMap((u) =>
      u.steps.map((s) => ({
        id: s.id,
        es: s.es,
        target: s.target,
        romanization: s.romanization,
        tip: s.pronunciationTip,
      })),
    );
    return pool.slice(-10).reverse();
  }, [curriculum, unlockedLevel]);

  const [selectedIdx, setSelectedIdx] = useState(0);
  const [customTarget, setCustomTarget] = useState('');
  const [useCustom, setUseCustom] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [evaluation, setEvaluation] = useState<PronunciationEvaluation | null>(
    null,
  );
  const [awardedPhraseKeys, setAwardedPhraseKeys] = useState<string[]>([]);

  const currentItem = practicePhrases[selectedIdx] ?? practicePhrases[0];
  const targetText = useCustom
    ? customTarget.trim() || currentItem.target
    : currentItem.target;
  const targetRomanization = useCustom ? '' : currentItem.romanization;

  const handleEvaluate = (spoken: string) => {
    setTranscript(spoken);
    const result = evaluatePronunciation(spoken, targetText, language);
    setEvaluation(result);

    if (result.score >= 70) {
      playSuccessFeedback();
      const key = `${language}:${targetText}`;
      if (!awardedPhraseKeys.includes(key)) {
        setAwardedPhraseKeys((prev) => [...prev, key]);
        onAwardXp(15);
      }
    } else {
      playErrorFeedback();
    }
  };

  const voice = useVoiceCapture({
    language,
    preferOffline: effectiveOffline,
    onResult: handleEvaluate,
  });

  const accentBtn =
    language === 'zh'
      ? 'bg-[#B91C1C] hover:bg-[#991B1B] text-white'
      : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white';
  const accentText =
    language === 'zh'
      ? 'text-[#B91C1C] dark:text-red-400'
      : 'text-[#1D4ED8] dark:text-blue-400';

  const selectPhrase = (index: number) => {
    playTapFeedback();
    setUseCustom(false);
    setSelectedIdx(index);
    setEvaluation(null);
    setTranscript('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#F7F8FA] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100"
      role="dialog"
      aria-modal="true"
      aria-label="Evaluador de pronunciación"
    >
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-bold truncate">
            Evaluador de Pronunciación (Shadowing)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {profile.name} · Comparación palabra por palabra
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            stopSpeaking();
            onClose();
          }}
          aria-label="Cerrar evaluador"
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-5">
        <div className="mx-auto max-w-2xl space-y-5">
          {/* Phrase Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="font-semibold">Frases de tu nivel</span>
              <button
                type="button"
                onClick={() => {
                  setUseCustom((v) => !v);
                  setEvaluation(null);
                  setTranscript('');
                }}
                className={`min-h-[34px] font-semibold underline-offset-4 hover:underline ${accentText}`}
              >
                {useCustom ? 'Usar frase del curso' : 'Escribir frase propia'}
              </button>
            </div>

            {useCustom ? (
              <input
                type="text"
                value={customTarget}
                onChange={(e) => {
                  setCustomTarget(e.target.value);
                  setEvaluation(null);
                }}
                placeholder={
                  language === 'zh'
                    ? 'Escribe caracteres chinos (ej. 我想喝水)...'
                    : 'Escribe una frase en inglés para practicar...'
                }
                className="min-h-[46px] w-full rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 text-sm"
              />
            ) : (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {practicePhrases.map((p, i) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => selectPhrase(i)}
                    className={`min-h-[40px] rounded-xl border px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      i === selectedIdx
                        ? accentBtn + ' border-transparent'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {p.es}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Target Phrase Card */}
          <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            {!useCustom && (
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Significado: {currentItem.es}
              </p>
            )}

            <p
              className={`font-extrabold leading-snug ${
                language === 'zh'
                  ? 'text-3xl sm:text-4xl'
                  : 'text-2xl sm:text-3xl'
              }`}
            >
              {targetText}
            </p>

            {targetRomanization && (
              <p className={`text-sm font-medium ${accentText}`}>
                {targetRomanization}
              </p>
            )}

            {!useCustom && currentItem.tip && (
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Consejo: {currentItem.tip}
              </p>
            )}

            <div className="flex flex-wrap gap-2.5 pt-2">
              <button
                type="button"
                onClick={() =>
                  void speakText(targetText, language, {
                    slow: false,
                    useOnlineTTS: !effectiveOffline,
                  })
                }
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-800 px-4 text-xs sm:text-sm font-semibold"
              >
                <Volume2 className="h-4 w-4 text-[#1D4ED8] dark:text-blue-400" />
                Escuchar modelo
              </button>

              <button
                type="button"
                onClick={() =>
                  void speakText(targetText, language, {
                    slow: true,
                    useOnlineTTS: !effectiveOffline,
                  })
                }
                className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-800 px-4 text-xs sm:text-sm font-semibold"
              >
                <Turtle className="h-4 w-4 text-emerald-500" />
                Escuchar 0.75x
              </button>
            </div>
          </section>

          {/* Record Button */}
          <button
            type="button"
            disabled={voice.isProcessing}
            onClick={() => void voice.start()}
            className={`w-full min-h-[58px] inline-flex items-center justify-center gap-2.5 rounded-2xl px-5 text-base font-bold text-white transition-colors ${
              voice.isRecording ? 'bg-[#B91C1C]' : accentBtn
            } disabled:opacity-50`}
          >
            {voice.isProcessing ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Analizando tu pronunciación...
              </>
            ) : voice.isRecording ? (
              <>
                <Square className="h-4 w-4 fill-current" />
                Detener y evaluar ({voice.elapsedSec}s)
              </>
            ) : (
              <>
                <Mic className="h-5 w-5" />
                Repetir en voz alta ({language === 'zh' ? 'Chino' : 'Inglés'})
              </>
            )}
          </button>

          {voice.error && (
            <p className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3 text-xs text-amber-900 dark:text-amber-200">
              {voice.error}
            </p>
          )}

          {/* Evaluation Breakdown */}
          {evaluation && (
            <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Precisión detectada ·{' '}
                    <span className="tabular-nums">
                      {evaluation.matchedCount}/{evaluation.totalCount}{' '}
                      {language === 'zh' ? 'caracteres' : 'palabras'}
                    </span>
                  </p>
                  <p
                    className={`text-2xl font-extrabold tabular-nums ${
                      evaluation.score >= 85
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : evaluation.score >= 55
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {evaluation.score}%
                  </p>
                </div>

                {evaluation.score >= 70 && (
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    <Award className="h-4 w-4" />
                    Aprobado (+15 XP)
                  </div>
                )}
              </div>

              {transcript && (
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Tu voz detectada:{' '}
                  <strong className="text-slate-900 dark:text-white">
                    “{transcript}”
                  </strong>
                </p>
              )}

              {/* Word-by-word / Character-by-character tokens (never hue-only: paired with icon) */}
              <div className="flex flex-wrap gap-2">
                {evaluation.tokenMatches.map((tm, idx2) => (
                  <span
                    key={`${tm.token}-${idx2}`}
                    className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-sm font-bold ${
                      tm.matched
                        ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300'
                        : 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200'
                    }`}
                  >
                    {tm.matched ? (
                      <Check className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    )}
                    {tm.token}
                  </span>
                ))}
              </div>

              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200">
                {evaluation.feedback}
              </p>
            </section>
          )}
        </div>
      </main>
    </div>
  );
};
