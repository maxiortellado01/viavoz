import {
  CheckCircle2,
  Eraser,
  Music,
  PenTool,
  RotateCcw,
  Volume2,
  X,
} from 'lucide-react';
import React, {useRef, useState} from 'react';
import {
  playErrorFeedback,
  playSuccessFeedback,
} from '../services/feedbackService';
import {speakText} from '../services/speechService';

interface ChineseToneAndWritingModalProps {
  isOnline: boolean;
  forceOffline: boolean;
  initialMode?: 'tones' | 'writing';
  onClose: () => void;
}

interface ToneRound {
  baseLabel: string;
  items: Array<{
    tone: 1 | 2 | 3 | 4;
    hanzi: string;
    pinyin: string;
    meaningEs: string;
  }>;
}

const TONE_ROUNDS: ToneRound[] = [
  {
    baseLabel: 'Sílaba "ma"',
    items: [
      {tone: 1, hanzi: '妈', pinyin: 'mā', meaningEs: 'mamá (1.º plano alto)'},
      {tone: 2, hanzi: '麻', pinyin: 'má', meaningEs: 'cáñamo (2.º sube)'},
      {tone: 3, hanzi: '马', pinyin: 'mǎ', meaningEs: 'caballo (3.º baja-sube)'},
      {tone: 4, hanzi: '骂', pinyin: 'mà', meaningEs: 'regañar (4.º cae firme)'},
    ],
  },
  {
    baseLabel: 'Sílaba "shi"',
    items: [
      {tone: 1, hanzi: '诗', pinyin: 'shī', meaningEs: 'poema (1.º plano)'},
      {tone: 2, hanzi: '十', pinyin: 'shí', meaningEs: 'diez (2.º sube)'},
      {tone: 3, hanzi: '史', pinyin: 'shǐ', meaningEs: 'historia (3.º baja-sube)'},
      {tone: 4, hanzi: '是', pinyin: 'shì', meaningEs: 'ser / sí (4.º cae)'},
    ],
  },
  {
    baseLabel: 'Sílaba "yi"',
    items: [
      {tone: 1, hanzi: '一', pinyin: 'yī', meaningEs: 'uno (1.º plano alto)'},
      {tone: 2, hanzi: '移', pinyin: 'yí', meaningEs: 'mover (2.º sube)'},
      {tone: 3, hanzi: '椅', pinyin: 'yǐ', meaningEs: 'silla (3.º baja-sube)'},
      {tone: 4, hanzi: '意', pinyin: 'yì', meaningEs: 'significado (4.º cae)'},
    ],
  },
  {
    baseLabel: 'Sílaba "wen"',
    items: [
      {tone: 1, hanzi: '温', pinyin: 'wēn', meaningEs: 'tibio (1.º plano)'},
      {tone: 2, hanzi: '文', pinyin: 'wén', meaningEs: 'idioma / texto (2.º sube)'},
      {tone: 3, hanzi: '吻', pinyin: 'wěn', meaningEs: 'beso (3.º baja-sube)'},
      {tone: 4, hanzi: '问', pinyin: 'wèn', meaningEs: 'preguntar (4.º cae)'},
    ],
  },
];

const TRACE_CHARS = [
  {char: '你', pinyin: 'nǐ', es: 'tú', hint: 'Empieza por el lado izquierdo (亻) de arriba a abajo.'},
  {char: '好', pinyin: 'hǎo', es: 'bien / bueno', hint: 'Izquierda 女 (mujer) y derecha 子 (hijo).'},
  {char: '水', pinyin: 'shuǐ', es: 'agua', hint: 'Trazo vertical central primero, luego izquierda y derecha.'},
  {char: '人', pinyin: 'rén', es: 'persona', hint: 'Primero la diagonal izquierda, luego la derecha apoyada.'},
  {char: '大', pinyin: 'dà', es: 'grande', hint: 'Línea horizontal arriba y luego las dos piernas.'},
  {char: '中', pinyin: 'zhōng', es: 'centro / China', hint: 'Rectángulo primero y cierra con el eje vertical al final.'},
  {char: '我', pinyin: 'wǒ', es: 'yo', hint: 'Lado izquierdo primero, luego gran curva con gancho a la derecha.'},
  {char: '谢', pinyin: 'xiè', es: 'gracias', hint: 'Tres columnas finas de izquierda a derecha.'},
  {char: '钱', pinyin: 'qián', es: 'dinero', hint: 'Izquierda metal (钅) y derecha dos trazos cortos + diagonal.'},
  {char: '吃', pinyin: 'chī', es: 'comer', hint: 'Cuadradito de boca (口) a la izquierda y derecha 乞.'},
];

export const ChineseToneAndWritingModal: React.FC<
  ChineseToneAndWritingModalProps
> = ({isOnline, forceOffline, initialMode = 'tones', onClose}) => {
  const [tab, setTab] = useState<'tones' | 'writing'>(initialMode);
  const effectiveOffline = !isOnline || forceOffline;

  // Tones quiz state
  const [roundIdx, setRoundIdx] = useState(0);
  const [targetIdx, setTargetIdx] = useState(0);
  const [pickedTone, setPickedTone] = useState<number | null>(null);
  const [toneScore, setToneScore] = useState({ok: 0, total: 0});

  const currentRound = TONE_ROUNDS[roundIdx];
  const currentTarget = currentRound.items[targetIdx] ?? currentRound.items[0];

  const handlePlayTargetTone = () => {
    void speakText(currentTarget.hanzi, 'zh', {
      slow: true,
      useOnlineTTS: !effectiveOffline,
    });
  };

  const handlePickTone = (tone: number) => {
    if (pickedTone !== null) return;
    setPickedTone(tone);
    const isOk = tone === currentTarget.tone;
    setToneScore((s) => ({
      ok: s.ok + (isOk ? 1 : 0),
      total: s.total + 1,
    }));
    if (isOk) playSuccessFeedback();
    else playErrorFeedback();
  };

  const handleNextTone = () => {
    setPickedTone(null);
    const nextRound = Math.floor(Math.random() * TONE_ROUNDS.length);
    const nextItem = Math.floor(
      Math.random() * TONE_ROUNDS[nextRound].items.length,
    );
    setRoundIdx(nextRound);
    setTargetIdx(nextItem);
    const item = TONE_ROUNDS[nextRound].items[nextItem];
    void speakText(item.hanzi, 'zh', {
      slow: true,
      useOnlineTTS: !effectiveOffline,
    });
  };

  // Writing canvas state
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const [charIdx, setCharIdx] = useState(0);
  const [hasDrawn, setHasDrawn] = useState(false);

  const activeChar = TRACE_CHARS[charIdx];

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const {x, y} = getPointerPos(e);
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    isDrawingRef.current = true;
    setHasDrawn(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const {x, y} = getPointerPos(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const onPointerUp = () => {
    isDrawingRef.current = false;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Tonos y escritura de chino mandarín"
    >
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Laboratorio de Tonos y Escritura 中文
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Entrena tu oído para los 4 tonos y dibuja caracteres con el dedo.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 dark:bg-slate-950 p-1">
          <button
            type="button"
            onClick={() => setTab('tones')}
            className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl text-xs sm:text-sm font-semibold ${
              tab === 'tones'
                ? 'bg-white dark:bg-slate-800 text-[#B91C1C] dark:text-red-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Music className="h-4 w-4" />
            Entrenador de 4 Tonos
          </button>
          <button
            type="button"
            onClick={() => setTab('writing')}
            className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl text-xs sm:text-sm font-semibold ${
              tab === 'writing'
                ? 'bg-white dark:bg-slate-800 text-[#B91C1C] dark:text-red-400 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <PenTool className="h-4 w-4" />
            Pizarra de Trazos
          </button>
        </div>

        {tab === 'tones' ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              <span>{currentRound.baseLabel}</span>
              <span>
                Aciertos: {toneScore.ok}/{toneScore.total}
              </span>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 p-5 text-center space-y-3">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Escucha la sílaba y elige el tono que oíste
              </p>
              <button
                type="button"
                onClick={handlePlayTargetTone}
                className="min-h-[52px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#B91C1C] px-6 py-3 text-sm font-bold text-white hover:bg-[#991B1B]"
              >
                <Volume2 className="h-5 w-5" />
                Escuchar tono objetivo
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {currentRound.items.map((item) => {
                const isSelected = pickedTone === item.tone;
                const isCorrect = item.tone === currentTarget.tone;
                let style =
                  'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800';
                if (pickedTone !== null) {
                  if (isCorrect) {
                    style =
                      'border-[#047857] bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200';
                  } else if (isSelected) {
                    style =
                      'border-[#B91C1C] bg-red-50 dark:bg-red-950/50 text-red-900 dark:text-red-200';
                  }
                }

                return (
                  <button
                    key={`${item.tone}-${item.hanzi}`}
                    type="button"
                    onClick={() => handlePickTone(item.tone)}
                    className={`min-h-[64px] rounded-2xl border-2 p-3 text-left transition-colors ${style}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-lg font-bold">
                        {item.hanzi} · {item.pinyin}
                      </span>
                      <span className="text-xs font-bold opacity-75">
                        Tono {item.tone}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs opacity-80">
                      {item.meaningEs}
                    </p>
                  </button>
                );
              })}
            </div>

            {pickedTone !== null && (
              <div className="flex items-center justify-between gap-3 pt-1">
                <span
                  className={`text-xs font-bold ${
                    pickedTone === currentTarget.tone
                      ? 'text-[#047857] dark:text-emerald-400'
                      : 'text-[#B91C1C] dark:text-red-400'
                  }`}
                >
                  {pickedTone === currentTarget.tone
                    ? `¡Exacto! Era ${currentTarget.hanzi} (${currentTarget.pinyin})`
                    : `Era ${currentTarget.hanzi} (${currentTarget.pinyin}, tono ${currentTarget.tone})`}
                </span>
                <button
                  type="button"
                  onClick={handleNextTone}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-slate-900 dark:bg-slate-700 px-4 text-xs font-bold text-white whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Siguiente sonido
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-base font-bold text-slate-900 dark:text-white">
                  {activeChar.char} ({activeChar.pinyin}) · {activeChar.es}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {activeChar.hint}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  void speakText(activeChar.char, 'zh', {
                    slow: true,
                    useOnlineTTS: !effectiveOffline,
                  })
                }
                className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-red-50 dark:bg-red-950/60 px-3 text-xs font-bold text-[#B91C1C] dark:text-red-300 shrink-0"
              >
                <Volume2 className="h-4 w-4" />
                Oír
              </button>
            </div>

            {/* Interactive Tianzige (田字格) Writing Box */}
            <div className="relative mx-auto aspect-square w-full max-w-[280px] overflow-hidden rounded-3xl border-2 border-slate-300 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-950 select-none">
              {/* Guide crosshair grid */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
              >
                <div className="absolute left-1/2 top-0 bottom-0 w-px border-l border-dashed border-slate-300 dark:border-slate-700" />
                <div className="absolute top-1/2 left-0 right-0 h-px border-t border-dashed border-slate-300 dark:border-slate-700" />
              </div>

              {/* Faint ghost character to trace over */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center text-[170px] font-bold leading-none text-slate-300/60 dark:text-slate-700/60"
              >
                {activeChar.char}
              </div>

              <canvas
                ref={canvasRef}
                width={280}
                height={280}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                style={{touchAction: 'none'}}
                className="relative z-10 h-full w-full cursor-crosshair"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={clearCanvas}
                className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <Eraser className="h-4 w-4" />
                Limpiar pizarra
              </button>

              <div className="flex items-center gap-2">
                {hasDrawn && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#047857] dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4" />
                    Trazo practicado
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    clearCanvas();
                    setCharIdx((i) => (i + 1) % TRACE_CHARS.length);
                  }}
                  className="min-h-[44px] rounded-xl bg-[#B91C1C] px-4 text-xs font-bold text-white hover:bg-[#991B1B]"
                >
                  Siguiente carácter →
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
