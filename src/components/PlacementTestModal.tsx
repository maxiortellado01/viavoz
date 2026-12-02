import {
  Award,
  CheckCircle2,
  Compass,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {playSuccessFeedback, playTapFeedback} from '../services/feedbackService';
import {speakText, stopSpeaking} from '../services/speechService';
import type {LearningLang} from '../types';

interface PlacementQuestion {
  id: string;
  stageLabel: string;
  promptEs: string;
  targetAudio?: string;
  targetDisplay: string;
  romanization?: string;
  options: Array<{id: string; label: string}>;
  correctId: string;
}

const EN_PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  {
    id: 'en-q1',
    stageLabel: 'Etapa 1 · Básico',
    promptEs: '¿Qué responde mejor a "How much is this?" en una tienda?',
    targetAudio: 'How much is this?',
    targetDisplay: 'How much is this?',
    options: [
      {id: 'a', label: 'Son las tres de la tarde'},
      {id: 'b', label: '¿Cuánto cuesta esto?'},
      {id: 'c', label: '¿Dónde está el hotel?'},
      {id: 'd', label: 'Necesito un médico'},
    ],
    correctId: 'b',
  },
  {
    id: 'en-q2',
    stageLabel: 'Etapa 1 · Básico',
    promptEs: '¿Cómo dices "La cuenta, por favor" al terminar de comer?',
    targetDisplay: 'Pedir la cuenta en un restaurante',
    options: [
      {id: 'a', label: 'The check, please.'},
      {id: 'b', label: 'Where is the exit?'},
      {id: 'c', label: 'Nice to meet you.'},
      {id: 'd', label: 'I am allergic to nuts.'},
    ],
    correctId: 'a',
  },
  {
    id: 'en-q3',
    stageLabel: 'Etapa 2 · Supervivencia',
    promptEs: '¿Qué significa "Could you speak a little slower?"?',
    targetAudio: 'Could you speak a little slower?',
    targetDisplay: 'Could you speak a little slower?',
    options: [
      {id: 'a', label: '¿Puede hablar un poco más despacio?'},
      {id: 'b', label: '¿Puede repetir la habitación?'},
      {id: 'c', label: '¿Tiene una mesa cerca de la ventana?'},
      {id: 'd', label: '¿A qué hora sale el último tren?'},
    ],
    correctId: 'a',
  },
  {
    id: 'en-q4',
    stageLabel: 'Etapa 2 · Supervivencia',
    promptEs: 'Completa la frase correcta para el metro:',
    targetDisplay: '"Which line goes _____ the airport?"',
    options: [
      {id: 'a', label: 'from'},
      {id: 'b', label: 'to'},
      {id: 'c', label: 'with'},
      {id: 'd', label: 'between'},
    ],
    correctId: 'b',
  },
  {
    id: 'en-q5',
    stageLabel: 'Etapa 3 · Vida Diaria',
    promptEs: '¿Cuál oración expresa correctamente un hecho pasado?',
    targetDisplay: '"Ayer perdí mi equipaje en la estación."',
    options: [
      {id: 'a', label: 'Yesterday I lose my luggage at the station.'},
      {id: 'b', label: 'Yesterday I lost my luggage at the station.'},
      {id: 'c', label: 'Tomorrow I lost my luggage at the station.'},
      {id: 'd', label: 'Yesterday I will lose my luggage.'},
    ],
    correctId: 'b',
  },
  {
    id: 'en-q6',
    stageLabel: 'Etapa 4 · Fluidez',
    promptEs: '¿Qué quiere decir "I would rather stay one more night if possible"?',
    targetAudio: 'I would rather stay one more night if possible.',
    targetDisplay: 'I would rather stay one more night if possible.',
    options: [
      {id: 'a', label: 'Prefiero quedarme una noche más si es posible'},
      {id: 'b', label: 'No puedo quedarme ninguna noche aquí'},
      {id: 'c', label: 'Ya pagué todas las noches de la semana'},
      {id: 'd', label: 'El vuelo se retrasó hasta mañana por la noche'},
    ],
    correctId: 'a',
  },
];

const ZH_PLACEMENT_QUESTIONS: PlacementQuestion[] = [
  {
    id: 'zh-q1',
    stageLabel: 'Etapa 1 · Básico',
    promptEs: '¿Qué significa la expresión "谢谢 (Xièxie)"?',
    targetAudio: '谢谢',
    targetDisplay: '谢谢',
    romanization: 'Xièxie',
    options: [
      {id: 'a', label: 'Lo siento'},
      {id: 'b', label: 'Gracias'},
      {id: 'c', label: '¿Cuánto cuesta?'},
      {id: 'd', label: 'Entrada'},
    ],
    correctId: 'b',
  },
  {
    id: 'zh-q2',
    stageLabel: 'Etapa 1 · Básico',
    promptEs: '¿Qué número representa "十 (Shí)"?',
    targetAudio: '十',
    targetDisplay: '十',
    romanization: 'Shí',
    options: [
      {id: 'a', label: 'Cinco (5)'},
      {id: 'b', label: 'Ocho (8)'},
      {id: 'c', label: 'Diez (10)'},
      {id: 'd', label: 'Cien (100)'},
    ],
    correctId: 'c',
  },
  {
    id: 'zh-q3',
    stageLabel: 'Etapa 2 · Supervivencia',
    promptEs: 'Si buscas el baño y ves "洗手间在哪里？", ¿qué pregunta es?',
    targetAudio: '洗手间在哪里？',
    targetDisplay: '洗手间在哪里？',
    romanization: 'Xǐshǒujiān zài nǎlǐ?',
    options: [
      {id: 'a', label: '¿Cuánto cuesta la habitación?'},
      {id: 'b', label: '¿Dónde está el baño?'},
      {id: 'c', label: '¿Puedo pagar con tarjeta?'},
      {id: 'd', label: '¿A qué hora abre el metro?'},
    ],
    correctId: 'b',
  },
  {
    id: 'zh-q4',
    stageLabel: 'Etapa 2 · Supervivencia',
    promptEs: '¿Cómo pides "No muy picante" en un restaurante?',
    targetDisplay: 'Sin picante / poco picante',
    options: [
      {id: 'a', label: '不要辣 (Bùyào là)'},
      {id: 'b', label: '多少钱 (Duōshǎo qián)'},
      {id: 'c', label: '没关系 (Méi guānxi)'},
      {id: 'd', label: '早上好 (Zǎoshang hǎo)'},
    ],
    correctId: 'a',
  },
  {
    id: 'zh-q5',
    stageLabel: 'Etapa 3 · Vida Diaria',
    promptEs: '¿Qué significa "我明天要去机场 (Wǒ míngtiān yào qù jīchǎng)"?',
    targetAudio: '我明天要去机场',
    targetDisplay: '我明天要去机场',
    romanization: 'Wǒ míngtiān yào qù jīchǎng',
    options: [
      {id: 'a', label: 'Ayer llegué del aeropuerto'},
      {id: 'b', label: 'Mañana voy al aeropuerto'},
      {id: 'c', label: 'Vivo cerca de la estación de tren'},
      {id: 'd', label: 'Hoy no tengo tiempo para salir'},
    ],
    correctId: 'b',
  },
  {
    id: 'zh-q6',
    stageLabel: 'Etapa 4 · Fluidez',
    promptEs: '¿Qué expresa "如果可以的话，我想换一个房间"?',
    targetAudio: '如果可以的话，我想换一个房间',
    targetDisplay: '如果可以的话，我想换一个房间',
    romanization: 'Rúguǒ kěyǐ dehuà, wǒ xiǎng huàn yí gè fángjiān',
    options: [
      {id: 'a', label: 'Si es posible, me gustaría cambiar de habitación'},
      {id: 'b', label: 'La habitación ya está limpia y lista'},
      {id: 'c', label: '¿Incluye desayuno este precio?'},
      {id: 'd', label: 'Lléveme directo al hospital más cercano'},
    ],
    correctId: 'a',
  },
];

interface PlacementTestModalProps {
  language: LearningLang;
  currentUnlockedLevel: number;
  isOnline: boolean;
  forceOffline: boolean;
  onApplyPlacementLevel: (language: LearningLang, targetUnit: number) => void;
  onClose: () => void;
}

export const PlacementTestModal: React.FC<PlacementTestModalProps> = ({
  language,
  currentUnlockedLevel,
  isOnline,
  forceOffline,
  onApplyPlacementLevel,
  onClose,
}) => {
  const effectiveOffline = !isOnline || forceOffline;
  const questions = useMemo(
    () => (language === 'zh' ? ZH_PLACEMENT_QUESTIONS : EN_PLACEMENT_QUESTIONS),
    [language],
  );

  const [stepIdx, setStepIdx] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [pickedOptionId, setPickedOptionId] = useState<string | null>(null);

  const isDone = stepIdx >= questions.length;
  const currentQ = questions[stepIdx] ?? null;

  const recommendedUnit = useMemo(() => {
    if (correctCount >= 6) return 37;
    if (correctCount === 5) return 25;
    if (correctCount >= 3) return 13;
    return 1;
  }, [correctCount]);

  const recommendedStageTitle = useMemo(() => {
    if (recommendedUnit >= 37) return 'Etapa 4 · Conversación Fluida (Unidad 37)';
    if (recommendedUnit >= 25) return 'Etapa 3 · Vida Diaria y Tiempo (Unidad 25)';
    if (recommendedUnit >= 13) return 'Etapa 2 · Supervivencia y Ciudad (Unidad 13)';
    return 'Etapa 1 · Fundamentos (Unidad 1)';
  }, [recommendedUnit]);

  const handleSelectOption = (optionId: string) => {
    if (pickedOptionId || !currentQ) return;
    setPickedOptionId(optionId);
    if (optionId === currentQ.correctId) {
      playSuccessFeedback();
      setCorrectCount((c) => c + 1);
    } else {
      playTapFeedback();
    }
  };

  const handleNext = () => {
    setPickedOptionId(null);
    setStepIdx((i) => i + 1);
  };

  const accentBtn =
    language === 'zh'
      ? 'bg-[#B91C1C] hover:bg-[#991B1B] text-white'
      : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white';
  const accentText =
    language === 'zh'
      ? 'text-[#B91C1C] dark:text-red-400'
      : 'text-[#1D4ED8] dark:text-blue-400';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/75 p-3 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Test rápido de nivel"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xl space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 dark:bg-slate-800">
              <Compass className={`h-5 w-5 ${accentText}`} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100">
                Test Rápido de Nivel ·{' '}
                {language === 'zh' ? 'Chino Mandarín' : 'Inglés'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                6 preguntas breves para saltar a la etapa adecuada si ya tienes
                base
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              onClose();
            }}
            aria-label="Cerrar test de nivel"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!isDone && currentQ && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                <span>{currentQ.stageLabel}</span>
                <span>
                  Pregunta {stepIdx + 1} de {questions.length}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className={`h-full transition-all ${
                    language === 'zh' ? 'bg-[#B91C1C]' : 'bg-[#1D4ED8]'
                  }`}
                  style={{
                    width: `${Math.round(((stepIdx + 1) / questions.length) * 100)}%`,
                  }}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 p-4 space-y-2">
              <p className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {currentQ.promptEs}
              </p>

              <div className="flex items-center justify-between gap-3 pt-1">
                <div>
                  <p className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                    {currentQ.targetDisplay}
                  </p>
                  {currentQ.romanization && (
                    <p className={`text-xs font-semibold ${accentText}`}>
                      {currentQ.romanization}
                    </p>
                  )}
                </div>

                {currentQ.targetAudio && (
                  <button
                    type="button"
                    onClick={() =>
                      void speakText(currentQ.targetAudio || '', language, {
                        slow: false,
                        useOnlineTTS: !effectiveOffline,
                      })
                    }
                    aria-label="Escuchar frase de la pregunta"
                    className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shrink-0"
                  >
                    <Volume2 className={`h-4 w-4 ${accentText}`} />
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {currentQ.options.map((opt) => {
                const isPicked = pickedOptionId === opt.id;
                const isRight = opt.id === currentQ.correctId;
                const reveal = Boolean(pickedOptionId);

                let style =
                  'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700';
                if (reveal) {
                  if (isRight) {
                    style =
                      'border-[#047857] bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200';
                  } else if (isPicked) {
                    style =
                      'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200';
                  }
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={reveal}
                    onClick={() => handleSelectOption(opt.id)}
                    className={`min-h-[48px] flex items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 text-left text-xs sm:text-sm font-semibold transition-colors ${style}`}
                  >
                    <span>{opt.label}</span>
                    {reveal && isRight && (
                      <CheckCircle2 className="h-4 w-4 text-[#047857] dark:text-emerald-400 shrink-0" />
                    )}
                    {reveal && isPicked && !isRight && (
                      <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {pickedOptionId && (
              <button
                type="button"
                onClick={handleNext}
                className={`w-full min-h-[48px] rounded-2xl text-sm font-bold ${accentBtn}`}
              >
                {stepIdx + 1 >= questions.length
                  ? 'Ver resultado y nivel recomendado'
                  : 'Siguiente pregunta'}
              </button>
            )}
          </div>
        )}

        {isDone && (
          <div className="space-y-4 text-center py-2">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-[#047857] dark:text-emerald-400">
              <Award className="h-8 w-8" />
            </div>

            <div className="space-y-1">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                Resultado: {correctCount} de {questions.length} respuestas
                correctas
              </p>
              <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white">
                {recommendedStageTitle}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {recommendedUnit > currentUnlockedLevel
                  ? `Puedes desbloquear directamente hasta la Unidad ${recommendedUnit} de 60 (manteniendo todas las anteriores listas para repasar cuando quieras).`
                  : recommendedUnit === 1
                    ? 'Empezar desde la Unidad 1 te dará una base sólida paso a paso con tu profesor.'
                    : `Ya estás en la Unidad ${currentUnlockedLevel} o más arriba, así que tu progreso actual se mantiene intacto.`}
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row pt-2">
              {recommendedUnit > currentUnlockedLevel ? (
                <button
                  type="button"
                  onClick={() => {
                    playSuccessFeedback();
                    onApplyPlacementLevel(language, recommendedUnit);
                    onClose();
                  }}
                  className={`flex-1 min-h-[48px] rounded-2xl px-4 text-sm font-bold ${accentBtn}`}
                >
                  Desbloquear hasta Unidad {recommendedUnit}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className={`flex-1 min-h-[48px] rounded-2xl px-4 text-sm font-bold ${accentBtn}`}
                >
                  Volver a mi ruta (Unidad {currentUnlockedLevel})
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="min-h-[48px] rounded-2xl border border-slate-200 dark:border-slate-700 px-4 text-sm font-semibold text-slate-700 dark:text-slate-200"
              >
                Cerrar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
