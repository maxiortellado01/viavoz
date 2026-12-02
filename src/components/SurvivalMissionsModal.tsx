import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Mic,
  Send,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {
  SURVIVAL_MISSIONS,
  getMissionContent,
  type SurvivalMission,
} from '../data/survivalMissions';
import {useVoiceCapture} from '../hooks/useVoiceCapture';
import {
  playErrorFeedback,
  playLevelUpFeedback,
  playSuccessFeedback,
  playTapFeedback,
} from '../services/feedbackService';
import {evaluatePronunciation, speakText} from '../services/speechService';
import type {LearningLang} from '../types';

interface SurvivalMissionsModalProps {
  language: LearningLang;
  isOnline: boolean;
  forceOffline: boolean;
  onAwardXp: (xp: number) => void;
  onClose: () => void;
}

type MissionPhase = 'pick' | 'phrases' | 'checks' | 'speak' | 'done';

export const SurvivalMissionsModal: React.FC<SurvivalMissionsModalProps> = ({
  language,
  isOnline,
  forceOffline,
  onAwardXp,
  onClose,
}) => {
  const effectiveOffline = !isOnline || forceOffline;
  const [selectedMission, setSelectedMission] =
    useState<SurvivalMission | null>(null);
  const [phase, setPhase] = useState<MissionPhase>('pick');
  const [checkIdx, setCheckIdx] = useState(0);
  const [pickedOption, setPickedOption] = useState<string | null>(null);
  const [correctChecks, setCorrectChecks] = useState(0);
  const [spokenInput, setSpokenInput] = useState('');
  const [speakFeedback, setSpeakFeedback] = useState<{
    passed: boolean;
    message: string;
  } | null>(null);

  const content = useMemo(
    () => (selectedMission ? getMissionContent(selectedMission, language) : null),
    [selectedMission, language],
  );

  const checkSpeechAnswer = (raw: string) => {
    if (!content) return;
    const clean = raw.trim();
    if (!clean) return;

    const evalRes = evaluatePronunciation(clean, content.finalTarget, language);
    const norm = clean
      .toLowerCase()
      .replace(/[.,!?¡¿。？！]/g, '')
      .trim();
    const matchesVariant = content.acceptedVariants.some((v) =>
      norm.includes(v.toLowerCase()),
    );
    const passed = evalRes.score >= 60 || matchesVariant;

    if (passed) {
      playLevelUpFeedback();
      setSpeakFeedback({
        passed: true,
        message: '¡Misión completada! Frase clave clara y lista para tu viaje.',
      });
    } else {
      playErrorFeedback();
      setSpeakFeedback({
        passed: false,
        message: `Casi listo. Intenta decir o escribir: "${content.finalTarget}"`,
      });
    }
  };

  const voice = useVoiceCapture({
    language,
    preferOffline: effectiveOffline,
    onResult: (transcript) => {
      setSpokenInput(transcript);
      checkSpeechAnswer(transcript);
    },
  });

  const handleStartMission = (mission: SurvivalMission) => {
    playTapFeedback();
    setSelectedMission(mission);
    setPhase('phrases');
    setCheckIdx(0);
    setPickedOption(null);
    setCorrectChecks(0);
    setSpokenInput('');
    setSpeakFeedback(null);
  };

  const handlePickOption = (optionId: string) => {
    if (!content || pickedOption) return;
    setPickedOption(optionId);
    const current = content.checks[checkIdx];
    if (optionId === current.correctId) {
      playSuccessFeedback();
      setCorrectChecks((c) => c + 1);
    } else {
      playErrorFeedback();
    }
  };

  const handleNextCheck = () => {
    if (!content) return;
    playTapFeedback();
    if (checkIdx + 1 < content.checks.length) {
      setCheckIdx((i) => i + 1);
      setPickedOption(null);
    } else {
      setPhase('speak');
      void speakText(content.finalTarget, language, {
        slow: false,
        useOnlineTTS: !effectiveOffline,
      });
    }
  };

  const handleFinishMission = () => {
    playLevelUpFeedback();
    onAwardXp(40);
    setPhase('done');
  };

  const currentCheck =
    content && phase === 'checks' ? content.checks[checkIdx] : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 p-3 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Misiones Rápidas de Supervivencia"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xl space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-[#047857] dark:text-emerald-400">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                {selectedMission
                  ? `Misión: ${selectedMission.titleEs}`
                  : 'Misiones Rápidas de 5 min (Modo Supervivencia)'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {language === 'zh' ? 'Chino Mandarín' : 'Inglés'} · Entrenamiento directo sin desbloquear unidades
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar misiones rápidas"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Phase 0: Mission Picker */}
        {phase === 'pick' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {SURVIVAL_MISSIONS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => handleStartMission(m)}
                className="min-h-[96px] rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 p-4 text-left hover:border-[#047857] dark:hover:border-emerald-500 transition-colors flex flex-col justify-between gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {m.titleEs}
                  </span>
                  <span className="rounded-lg bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 text-[11px] font-bold text-[#047857] dark:text-emerald-300 tabular-nums">
                    {m.durationLabel} · +40 XP
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-400">
                  {m.subtitleEs}
                </p>
              </button>
            ))}
          </div>
        )}

        {/* Phase 1: 5 Key Phrases */}
        {phase === 'phrases' && content && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>Paso 1 de 3 · Tus 5 frases clave</span>
              <span>Escucha cada una antes del reto</span>
            </div>

            <ul className="divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 px-4">
              {content.phrases.map((p) => (
                <li
                  key={p.es}
                  className="py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {p.es}
                    </p>
                    <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                      {p.target}
                    </p>
                    <p className="text-xs font-mono text-[#1D4ED8] dark:text-blue-400">
                      {p.romanization}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {p.tip}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      void speakText(p.target, language, {
                        slow: false,
                        useOnlineTTS: !effectiveOffline,
                      })
                    }
                    aria-label={`Escuchar ${p.target}`}
                    className="min-h-[44px] min-w-[44px] shrink-0 inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#1D4ED8] dark:text-blue-300"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedMission(null);
                  setPhase('pick');
                }}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300"
              >
                Otras misiones
              </button>
              <button
                type="button"
                onClick={() => {
                  playTapFeedback();
                  setPhase('checks');
                  const first = content.checks[0];
                  if (first) {
                    void speakText(first.speakerLineTarget, language, {
                      slow: false,
                      useOnlineTTS: !effectiveOffline,
                    });
                  }
                }}
                className="min-h-[46px] inline-flex items-center gap-2 rounded-2xl bg-[#047857] px-5 text-sm font-bold text-white hover:bg-[#059669]"
              >
                Ir a prueba de oído
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Phase 2: 3 Comprehension Checks */}
        {phase === 'checks' && content && currentCheck && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
              <span>
                Paso 2 de 3 · Situación {checkIdx + 1} de {content.checks.length}
              </span>
              <span>Aciertos: {correctChecks}</span>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {currentCheck.promptEs}
                </p>
                <button
                  type="button"
                  onClick={() =>
                    void speakText(currentCheck.speakerLineTarget, language, {
                      slow: false,
                      useOnlineTTS: !effectiveOffline,
                    })
                  }
                  className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold text-[#1D4ED8] dark:text-blue-300 shrink-0"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Escuchar
                </button>
              </div>
              <p className="text-lg font-bold text-slate-900 dark:text-white">
                “{currentCheck.speakerLineTarget}”
              </p>
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {currentCheck.speakerLineRomanization}
              </p>
            </div>

            <div className="space-y-2">
              {currentCheck.options.map((opt) => {
                const isPicked = pickedOption === opt.id;
                const isCorrect = opt.id === currentCheck.correctId;
                let style =
                  'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 hover:border-[#1D4ED8]';
                if (pickedOption) {
                  if (isCorrect) {
                    style =
                      'border-[#047857] bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200';
                  } else if (isPicked) {
                    style =
                      'border-rose-500 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200';
                  } else {
                    style =
                      'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 text-slate-400';
                  }
                }
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={Boolean(pickedOption)}
                    onClick={() => handlePickOption(opt.id)}
                    className={`w-full min-h-[50px] rounded-2xl border px-4 py-2.5 text-left text-sm font-semibold transition-colors ${style}`}
                  >
                    {opt.labelEs}
                  </button>
                );
              })}
            </div>

            {pickedOption && (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5">
                <p className="text-xs text-slate-700 dark:text-slate-300">
                  {currentCheck.explanationEs}
                </p>
                <button
                  type="button"
                  onClick={handleNextCheck}
                  className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 text-xs font-bold text-white whitespace-nowrap shrink-0"
                >
                  Siguiente
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Phase 3: Final Voice/Text Check */}
        {phase === 'speak' && content && (
          <div className="space-y-4">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Paso 3 de 3 · Prueba final de supervivencia
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 p-4 space-y-2">
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {content.finalPromptEs}
              </p>
              <p className="text-lg font-bold text-[#1D4ED8] dark:text-blue-300">
                {content.finalTarget}
              </p>
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {content.finalRomanization}
              </p>
              <button
                type="button"
                onClick={() =>
                  void speakText(content.finalTarget, language, {
                    slow: true,
                    useOnlineTTS: !effectiveOffline,
                  })
                }
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Escuchar modelo lento
              </button>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() =>
                  void (voice.isRecording ? voice.stop() : voice.start())
                }
                className={`min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl px-5 text-sm font-bold text-white transition-colors ${
                  voice.isRecording
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-[#1D4ED8] hover:bg-[#1E40AF]'
                }`}
              >
                {voice.isRecording ? (
                  <>
                    <Square className="h-4 w-4" />
                    Detener micrófono
                  </>
                ) : (
                  <>
                    <Mic className="h-4 w-4" />
                    Decir con micrófono
                  </>
                )}
              </button>

              <div className="flex flex-1 gap-2">
                <input
                  type="text"
                  value={spokenInput}
                  onChange={(e) => setSpokenInput(e.target.value)}
                  placeholder="O escríbelo aquí..."
                  className="min-h-[46px] flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-950 px-3 text-sm text-slate-900 dark:text-slate-100 focus:border-[#1D4ED8] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => checkSpeechAnswer(spokenInput)}
                  disabled={!spokenInput.trim()}
                  className="min-h-[46px] min-w-[46px] inline-flex items-center justify-center rounded-xl bg-slate-900 dark:bg-slate-700 text-white disabled:opacity-45"
                  aria-label="Comprobar respuesta"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </div>

            {voice.error && (
              <p className="text-xs text-rose-600 dark:text-rose-400">
                {voice.error}
              </p>
            )}

            {speakFeedback && (
              <p
                className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                  speakFeedback.passed
                    ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                    : 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                }`}
              >
                {speakFeedback.message}
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleFinishMission}
                className="min-h-[46px] inline-flex items-center gap-2 rounded-2xl bg-[#047857] px-5 text-sm font-bold text-white hover:bg-[#059669]"
              >
                <CheckCircle2 className="h-4 w-4" />
                Completar misión (+40 XP)
              </button>
            </div>
          </div>
        )}

        {/* Phase 4: Summary */}
        {phase === 'done' && selectedMission && (
          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/80 dark:bg-emerald-950/40 p-6 text-center space-y-4">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#047857] text-white">
              <Award className="h-7 w-7" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                ¡Listo para {selectedMission.titleEs}!
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 tabular-nums">
                Sumaste +40 XP y +10 gemas · Aciertos en oído: {correctChecks}/3
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setSelectedMission(null);
                  setPhase('pick');
                }}
                className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 text-xs font-bold text-slate-800 dark:text-slate-100"
              >
                Hacer otra misión
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] rounded-xl bg-[#047857] px-5 text-xs font-bold text-white"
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
