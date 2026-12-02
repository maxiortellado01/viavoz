import {
  CheckCircle2,
  HelpCircle,
  Maximize2,
  Search,
  SignpostBig,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import React, {useMemo, useState} from 'react';
import {
  CHINESE_SURVIVAL_SIGNS,
  type ChineseSignCategory,
  type ChineseSurvivalSign,
} from '../data/chineseSurvivalSigns';
import {playSuccessFeedback, playTapFeedback} from '../services/feedbackService';
import {speakText, stopSpeaking} from '../services/speechService';

interface ChineseSignsModalProps {
  isOnline: boolean;
  forceOffline: boolean;
  onClose: () => void;
}

const CATEGORIES: Array<'Todas' | ChineseSignCategory> = [
  'Todas',
  'Baños y Accesos',
  'Metro y Transporte',
  'Tiendas y Restaurante',
  'Salud y Seguridad',
];

function shufflePick<T>(arr: T[], count: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

export const ChineseSignsModal: React.FC<ChineseSignsModalProps> = ({
  isOnline,
  forceOffline,
  onClose,
}) => {
  const effectiveOffline = !isOnline || forceOffline;

  const [mode, setMode] = useState<'guide' | 'quiz'>('guide');
  const [selectedCategory, setSelectedCategory] = useState<
    'Todas' | ChineseSignCategory
  >('Todas');
  const [searchQuery, setSearchQuery] = useState('');
  const [zoomSign, setZoomSign] = useState<ChineseSurvivalSign | null>(null);

  // Quiz state
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [selectedAnswerId, setSelectedAnswerId] = useState<string | null>(null);
  const [quizSeed, setQuizSeed] = useState(0);

  const filteredSigns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CHINESE_SURVIVAL_SIGNS.filter((sign) => {
      if (
        selectedCategory !== 'Todas' &&
        sign.category !== selectedCategory
      ) {
        return false;
      }
      if (!q) return true;
      return (
        sign.es.toLowerCase().includes(q) ||
        sign.hanzi.includes(q) ||
        sign.pinyin.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedCategory]);

  const quizQuestions = useMemo(() => {
    const picked = shufflePick(CHINESE_SURVIVAL_SIGNS, 8);
    return picked.map((target) => {
      const distractors = shufflePick(
        CHINESE_SURVIVAL_SIGNS.filter((s) => s.id !== target.id),
        3,
      );
      const options = shufflePick([target, ...distractors], 4);
      return {target, options};
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizSeed]);

  const currentQuestion = quizQuestions[quizIndex] ?? null;
  const quizFinished = quizIndex >= quizQuestions.length;

  const handleAnswerQuiz = (chosenId: string) => {
    if (selectedAnswerId || !currentQuestion) return;
    setSelectedAnswerId(chosenId);
    if (chosenId === currentQuestion.target.id) {
      playSuccessFeedback();
      setQuizScore((s) => s + 1);
    } else {
      playTapFeedback();
    }
  };

  const handleNextQuiz = () => {
    setSelectedAnswerId(null);
    setQuizIndex((i) => i + 1);
  };

  const handleRestartQuiz = () => {
    setQuizIndex(0);
    setQuizScore(0);
    setSelectedAnswerId(null);
    setQuizSeed((s) => s + 1);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#F7F8FA] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100"
      role="dialog"
      aria-modal="true"
      aria-label="Guía de carteles de calle y metro en China"
    >
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <SignpostBig className="h-5 w-5 shrink-0 text-[#B91C1C] dark:text-red-400" />
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold truncate">
              Carteles Esenciales en China · 汉字路标
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {CHINESE_SURVIVAL_SIGNS.length} señales clave de baño, metro,
              tiendas y emergencias
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            stopSpeaking();
            onClose();
          }}
          aria-label="Cerrar guía de carteles"
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-5">
        <div className="mx-auto max-w-4xl space-y-5">
          {/* Mode Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl bg-slate-200/80 dark:bg-slate-800 p-1">
              <button
                type="button"
                onClick={() => setMode('guide')}
                className={`min-h-[40px] rounded-lg px-4 text-xs sm:text-sm font-semibold transition-colors ${
                  mode === 'guide'
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                Guía visual ({CHINESE_SURVIVAL_SIGNS.length})
              </button>
              <button
                type="button"
                onClick={() => setMode('quiz')}
                className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-lg px-4 text-xs sm:text-sm font-semibold transition-colors ${
                  mode === 'quiz'
                    ? 'bg-white dark:bg-slate-950 text-[#B91C1C] dark:text-red-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <HelpCircle className="h-4 w-4" />
                Quiz rápido
              </button>
            </div>
          </div>

          {mode === 'guide' && (
            <>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`min-h-[38px] rounded-xl px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                        selectedCategory === cat
                          ? 'bg-[#B91C1C] text-white'
                          : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar baño, salida, 出口..."
                    className="min-h-[42px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-3 text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#B91C1C] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredSigns.map((sign) => (
                  <article
                    key={sign.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                          {sign.category}
                        </span>
                        <button
                          type="button"
                          onClick={() => setZoomSign(sign)}
                          aria-label={`Ampliar cartel ${sign.hanzi}`}
                          className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-300"
                        >
                          <Maximize2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <p className="mt-1 text-3xl font-extrabold tracking-wide text-slate-900 dark:text-white">
                        {sign.hanzi}
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-[#B91C1C] dark:text-red-400">
                        {sign.pinyin}
                      </p>
                      <p className="mt-1.5 text-sm font-bold text-slate-900 dark:text-slate-100">
                        {sign.es}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                        {sign.tip}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() =>
                          void speakText(sign.hanzi, 'zh', {
                            slow: false,
                            useOnlineTTS: !effectiveOffline,
                          })
                        }
                        className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-50 dark:bg-red-950/60 px-3 text-xs font-bold text-[#B91C1C] dark:text-red-300"
                      >
                        <Volume2 className="h-4 w-4" />
                        Escuchar
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void speakText(sign.hanzi, 'zh', {
                            slow: true,
                            useOnlineTTS: !effectiveOffline,
                          })
                        }
                        className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200"
                      >
                        0.75x
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          {mode === 'quiz' && (
            <section className="mx-auto max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
              {quizFinished ? (
                <div className="text-center space-y-4 py-4">
                  <p className="text-sm font-semibold text-[#047857] dark:text-emerald-400">
                    ¡Entrenamiento visual completado!
                  </p>
                  <p className="text-3xl font-extrabold tabular-nums">
                    {quizScore}/{quizQuestions.length} aciertos
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                    Cuanto más reconozcas estos caracteres de un vistazo, más
                    fácil te orientarás en metros, aeropuertos y calles.
                  </p>
                  <button
                    type="button"
                    onClick={handleRestartQuiz}
                    className="min-h-[46px] rounded-2xl bg-[#B91C1C] px-6 text-sm font-bold text-white hover:bg-[#991B1B]"
                  >
                    Practicar otra ronda
                  </button>
                </div>
              ) : currentQuestion ? (
                <>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>
                      Señal {quizIndex + 1} de {quizQuestions.length}
                    </span>
                    <span>Aciertos: {quizScore}</span>
                  </div>

                  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 p-6 text-center space-y-2">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      ¿Qué significa este cartel en la calle?
                    </p>
                    <p className="text-5xl font-extrabold tracking-wider text-slate-900 dark:text-white py-2">
                      {currentQuestion.target.hanzi}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        void speakText(currentQuestion.target.hanzi, 'zh', {
                          slow: false,
                          useOnlineTTS: !effectiveOffline,
                        })
                      }
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-red-50 dark:bg-red-950/50 px-3 text-xs font-semibold text-[#B91C1C] dark:text-red-300"
                    >
                      <Volume2 className="h-4 w-4" />
                      Oír pista
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5">
                    {currentQuestion.options.map((opt) => {
                      const isPicked = selectedAnswerId === opt.id;
                      const isRight = opt.id === currentQuestion.target.id;
                      const showFeedback = Boolean(selectedAnswerId);

                      let btnStyle =
                        'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100';
                      if (showFeedback) {
                        if (isRight) {
                          btnStyle =
                            'border-[#047857] bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200';
                        } else if (isPicked) {
                          btnStyle =
                            'border-rose-500 bg-rose-50 dark:bg-rose-950/50 text-rose-900 dark:text-rose-200';
                        }
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={Boolean(selectedAnswerId)}
                          onClick={() => handleAnswerQuiz(opt.id)}
                          className={`min-h-[48px] flex items-center justify-between rounded-2xl border px-4 py-2.5 text-left text-sm font-semibold transition-colors ${btnStyle}`}
                        >
                          <span>{opt.es}</span>
                          {showFeedback && isRight && (
                            <CheckCircle2 className="h-4 w-4 text-[#047857] dark:text-emerald-400 shrink-0" />
                          )}
                          {showFeedback && isPicked && !isRight && (
                            <XCircle className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {selectedAnswerId && (
                    <div className="space-y-3 pt-1">
                      <p className="text-xs text-slate-600 dark:text-slate-300">
                        <strong>{currentQuestion.target.hanzi}</strong> (
                        {currentQuestion.target.pinyin}):{' '}
                        {currentQuestion.target.tip}
                      </p>
                      <button
                        type="button"
                        onClick={handleNextQuiz}
                        className="w-full min-h-[46px] rounded-2xl bg-[#B91C1C] text-sm font-bold text-white hover:bg-[#991B1B]"
                      >
                        {quizIndex + 1 >= quizQuestions.length
                          ? 'Ver puntuación final'
                          : 'Siguiente cartel'}
                      </button>
                    </div>
                  )}
                </>
              ) : null}
            </section>
          )}
        </div>
      </main>

      {zoomSign && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-between bg-slate-950 p-6 text-white"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-300">{zoomSign.category}</span>
            <button
              type="button"
              onClick={() => setZoomSign(null)}
              aria-label="Cerrar vista ampliada"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-white/10"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
          <div className="mx-auto max-w-xl text-center space-y-4">
            <p className="text-6xl sm:text-7xl font-extrabold tracking-wider">
              {zoomSign.hanzi}
            </p>
            <p className="text-2xl font-semibold text-amber-300">
              {zoomSign.pinyin}
            </p>
            <p className="text-xl font-bold text-white">{zoomSign.es}</p>
            <p className="text-sm text-slate-300">{zoomSign.tip}</p>
          </div>
          <div className="mx-auto flex w-full max-w-sm gap-3">
            <button
              type="button"
              onClick={() =>
                void speakText(zoomSign.hanzi, 'zh', {
                  slow: false,
                  useOnlineTTS: !effectiveOffline,
                })
              }
              className="flex-1 min-h-[48px] rounded-2xl bg-[#B91C1C] text-sm font-bold"
            >
              Escuchar normal
            </button>
            <button
              type="button"
              onClick={() =>
                void speakText(zoomSign.hanzi, 'zh', {
                  slow: true,
                  useOnlineTTS: !effectiveOffline,
                })
              }
              className="flex-1 min-h-[48px] rounded-2xl border border-white/20 bg-white/10 text-sm font-bold"
            >
              Lento 0.75x
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
