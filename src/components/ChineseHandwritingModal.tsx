import {
  Check,
  Eraser,
  Loader2,
  PenTool,
  Search,
  Star,
  Undo2,
  Volume2,
  X,
} from 'lucide-react';
import React, {useCallback, useEffect, useRef, useState} from 'react';
import {apiUrl, hasOnlineAiBackend} from '../services/apiConfig';
import {speakText, stopSpeaking} from '../services/speechService';
import type {TranslationResult} from '../types';

interface ChineseHandwritingModalProps {
  isOnline: boolean;
  forceOffline: boolean;
  onSaveTranslation: (item: TranslationResult) => void;
  onClose: () => void;
}

interface HanziCandidate {
  hanzi: string;
  pinyin: string;
  meaningEs: string;
  usageTip: string;
}

interface Point {
  x: number;
  y: number;
}

interface OfflineHanziEntry extends HanziCandidate {}

const OFFLINE_HANZI_ENTRIES: OfflineHanziEntry[] = [
  {hanzi: '出', pinyin: 'chū', meaningEs: 'Salir / Salida', usageTip: 'Aparece en 出口 (chūkǒu, salida) en metro y aeropuertos.'},
  {hanzi: '入', pinyin: 'rù', meaningEs: 'Entrar / Entrada', usageTip: 'Aparece en 入口 (rùkǒu, entrada) en estaciones y edificios.'},
  {hanzi: '口', pinyin: 'kǒu', meaningEs: 'Boca / Puerta o acceso', usageTip: 'Muy común en 出口 (salida), 入口 (entrada) y 口 (acceso).'},
  {hanzi: '门', pinyin: 'mén', meaningEs: 'Puerta', usageTip: 'Indica puertas de embarque, metro o tiendas.'},
  {hanzi: '厕', pinyin: 'cè', meaningEs: 'Baño / Aseo', usageTip: 'Combinado en 厕所 (cèsuǒ), cartel estándar de baño público.'},
  {hanzi: '男', pinyin: 'nán', meaningEs: 'Hombre / Caballeros', usageTip: 'En puertas de baños y vestidores masculinos.'},
  {hanzi: '女', pinyin: 'nǚ', meaningEs: 'Mujer / Damas', usageTip: 'En puertas de baños y vestidores femeninos.'},
  {hanzi: '水', pinyin: 'shuǐ', meaningEs: 'Agua', usageTip: 'En botellas, grifos o carteles de agua potable/caliente.'},
  {hanzi: '火', pinyin: 'huǒ', meaningEs: 'Fuego / Tren', usageTip: 'Presente en 火车 (tren), 火锅 (hot pot) o salidas de incendio.'},
  {hanzi: '禁', pinyin: 'jìn', meaningEs: 'Prohibido', usageTip: 'En señales como 禁止吸烟 (prohibido fumar) o 禁止拍照 (sin fotos).'},
  {hanzi: '止', pinyin: 'zhǐ', meaningEs: 'Detener / Prohibir', usageTip: 'Frecuente junto a 禁 en carteles de restricción.'},
  {hanzi: '危', pinyin: 'wēi', meaningEs: 'Peligro', usageTip: 'Parte de 危险 (wēixiǎn, peligro) en obras o electricidad.'},
  {hanzi: '险', pinyin: 'xiǎn', meaningEs: 'Riesgo / Peligro', usageTip: 'Combinado con 危 forma 危险 (peligro) o 保险 (seguro).'},
  {hanzi: '推', pinyin: 'tuī', meaningEs: 'Empujar', usageTip: 'Etiqueta pegada en puertas que se abren empujando.'},
  {hanzi: '拉', pinyin: 'lā', meaningEs: 'Tirar / Jalar', usageTip: 'Etiqueta pegada en puertas que se abren jalando.'},
  {hanzi: '开', pinyin: 'kāi', meaningEs: 'Abrir / Encender / Abierto', usageTip: 'En interruptores, tiendas abiertas (营业/开) y agua caliente (开水).'},
  {hanzi: '关', pinyin: 'guān', meaningEs: 'Cerrar / Apagar', usageTip: 'En botones de ascensor (cerrar puerta) o interruptores.'},
  {hanzi: '买', pinyin: 'mǎi', meaningEs: 'Comprar', usageTip: 'En taquillas de boletos (买票) y comercios.'},
  {hanzi: '卖', pinyin: 'mài', meaningEs: 'Vender / En venta', usageTip: 'En carteles de rebajas o máquinas expendedoras.'},
  {hanzi: '钱', pinyin: 'qián', meaningEs: 'Dinero', usageTip: 'En cajeros, pagos y 多少钱 (¿cuánto cuesta?).'},
  {hanzi: '元', pinyin: 'yuán', meaningEs: 'Yuan (moneda RMB)', usageTip: 'Símbolo escrito en casi todos los precios de menús y tiendas.'},
  {hanzi: '茶', pinyin: 'chá', meaningEs: 'Té', usageTip: 'En menús de bebidas (红茶 té negro, 绿茶 té verde).'},
  {hanzi: '饭', pinyin: 'fàn', meaningEs: 'Arroz cocido / Comida', usageTip: 'En 米饭 (arroz blanco), 炒饭 (arroz frito) y 饭店 (restaurante).'},
  {hanzi: '面', pinyin: 'miàn', meaningEs: 'Fideos / Tallarines', usageTip: 'En restaurantes locales: 牛肉面 (fideos con res).'},
  {hanzi: '肉', pinyin: 'ròu', meaningEs: 'Carne', usageTip: 'Sufijo clave para identificar platos con carne en el menú.'},
  {hanzi: '鱼', pinyin: 'yú', meaningEs: 'Pescado', usageTip: 'En cartas de restaurante y alergias alimentarias.'},
  {hanzi: '鸡', pinyin: 'jī', meaningEs: 'Pollo', usageTip: 'Muy común en 鸡肉 (carne de pollo) o 鸡蛋 (huevo).'},
  {hanzi: '牛', pinyin: 'niú', meaningEs: 'Res / Vaca', usageTip: 'En 牛肉 (carne de res) y 牛奶 (leche de vaca).'},
  {hanzi: '猪', pinyin: 'zhū', meaningEs: 'Cerdo', usageTip: 'Clave si evitas 猪肉 (carne de cerdo).'},
  {hanzi: '菜', pinyin: 'cài', meaningEs: 'Verdura / Plato de comida', usageTip: 'En 菜单 (menú) y 青菜 (verduras verdes).'},
  {hanzi: '辣', pinyin: 'là', meaningEs: 'Picante', usageTip: 'Imprescindible en restaurantes: 不要辣 (sin picante).'},
  {hanzi: '热', pinyin: 'rè', meaningEs: 'Caliente', usageTip: 'En bebidas (热茶 té caliente) o grifos de ducha.'},
  {hanzi: '冰', pinyin: 'bīng', meaningEs: 'Hielo / Frío', usageTip: 'Para pedir bebidas con o sin hielo (加冰 / 去冰).'},
  {hanzi: '酒', pinyin: 'jiǔ', meaningEs: 'Alcohol / Licor / Hotel', usageTip: 'En 啤酒 (cerveza), 红酒 (vino) y 酒店 (hotel).'},
  {hanzi: '药', pinyin: 'yào', meaningEs: 'Medicina / Farmacia', usageTip: 'En 药店 (farmacia) y cajas de medicamentos.'},
  {hanzi: '医', pinyin: 'yī', meaningEs: 'Médico / Salud', usageTip: 'Parte de 医院 (hospital) y 医生 (médico).'},
  {hanzi: '院', pinyin: 'yuàn', meaningEs: 'Institución / Patio', usageTip: 'En 医院 (hospital) y edificios públicos.'},
  {hanzi: '警', pinyin: 'jǐng', meaningEs: 'Policía / Alerta', usageTip: 'En 警察 (policía) y señales de emergencia.'},
  {hanzi: '车', pinyin: 'chē', meaningEs: 'Vehículo / Coche / Tren', usageTip: 'En 车站 (estación), 出租车 (taxi) y 停车 (estacionar).'},
  {hanzi: '站', pinyin: 'zhàn', meaningEs: 'Estación / Parada', usageTip: 'En nombres de estaciones de metro y autobús.'},
  {hanzi: '机', pinyin: 'jī', meaningEs: 'Máquina / Avión', usageTip: 'En 机场 (aeropuerto), 手机 (celular) y 登机口 (puerta de embarque).'},
  {hanzi: '票', pinyin: 'piào', meaningEs: 'Boleto / Ticket', usageTip: 'En 火车票 (boleto de tren) o 门票 (entrada).'},
  {hanzi: '路', pinyin: 'lù', meaningEs: 'Camino / Avenida / Línea', usageTip: 'Al final de nombres de calles y rutas de autobús.'},
  {hanzi: '街', pinyin: 'jiē', meaningEs: 'Calle', usageTip: 'En direcciones y mapas urbanos.'},
  {hanzi: '东', pinyin: 'dōng', meaningEs: 'Este (punto cardinal)', usageTip: 'En salidas de metro (东口) y nombres de estaciones.'},
  {hanzi: '南', pinyin: 'nán', meaningEs: 'Sur', usageTip: 'En estaciones como 北京南站 (Estación Sur).'},
  {hanzi: '西', pinyin: 'xī', meaningEs: 'Oeste', usageTip: 'En direcciones y estaciones (西站).'},
  {hanzi: '北', pinyin: 'běi', meaningEs: 'Norte', usageTip: 'En 北京 (Beijing) y señales cardinales.'},
  {hanzi: '大', pinyin: 'dà', meaningEs: 'Grande', usageTip: 'En tamaños de café/comida (大杯 vaso grande) o 大门.'},
  {hanzi: '小', pinyin: 'xiǎo', meaningEs: 'Pequeño', usageTip: 'En porciones (小份) o tamaños de bebida.'},
  {hanzi: '多', pinyin: 'duō', meaningEs: 'Mucho / Cuánto', usageTip: 'En 多少 (cuánto) y más cantidad.'},
  {hanzi: '少', pinyin: 'shǎo', meaningEs: 'Poco / Menos', usageTip: 'En 少糖 (menos azúcar) o 少辣 (poco picante).'},
  {hanzi: '好', pinyin: 'hǎo', meaningEs: 'Bueno / Bien', usageTip: 'En 你好 (hola) y señales de confirmación.'},
  {hanzi: '不', pinyin: 'bù', meaningEs: 'No (negación)', usageTip: 'Delante de verbos/adjetivos: 不要 (no quiero).'},
  {hanzi: '是', pinyin: 'shì', meaningEs: 'Ser / Sí', usageTip: 'Verbo esencial en letreros e indicaciones.'},
  {hanzi: '有', pinyin: 'yǒu', meaningEs: 'Tener / Haber', usageTip: 'En letreros de disponibilidad.'},
  {hanzi: '无', pinyin: 'wú', meaningEs: 'Sin / Ninguno', usageTip: 'En 无糖 (sin azúcar), 免费/无 (sin costo/libre de).'},
  {hanzi: '人', pinyin: 'rén', meaningEs: 'Persona', usageTip: 'En 入口/人行道 (paso peatonal) y baños.'},
  {hanzi: '中', pinyin: 'zhōng', meaningEs: 'Centro / Medio / China', usageTip: 'En 中国 (China), 中文 (idioma chino) y tamaño mediano (中杯).'},
  {hanzi: '国', pinyin: 'guó', meaningEs: 'País / Nación', usageTip: 'En 中国 (China) o 国际 (internacional).'},
  {hanzi: '天', pinyin: 'tiān', meaningEs: 'Día / Cielo', usageTip: 'En 今天 (hoy), 明天 (mañana) y 天安门.'},
  {hanzi: '山', pinyin: 'shān', meaningEs: 'Montaña', usageTip: 'En nombres de parques, templos y estaciones.'},
  {hanzi: '一', pinyin: 'yī', meaningEs: 'Uno (1)', usageTip: 'Primer piso, cantidad o línea 1.'},
  {hanzi: '二', pinyin: 'èr', meaningEs: 'Dos (2)', usageTip: 'Segundo piso, números de mesa o ruta.'},
  {hanzi: '三', pinyin: 'sān', meaningEs: 'Tres (3)', usageTip: 'Número 3 en precios, pisos y menús.'},
  {hanzi: '四', pinyin: 'sì', meaningEs: 'Cuatro (4)', usageTip: 'Número 4.'},
  {hanzi: '五', pinyin: 'wǔ', meaningEs: 'Cinco (5)', usageTip: 'Número 5.'},
  {hanzi: '六', pinyin: 'liù', meaningEs: 'Seis (6)', usageTip: 'Número 6.'},
  {hanzi: '七', pinyin: 'qī', meaningEs: 'Siete (7)', usageTip: 'Número 7.'},
  {hanzi: '八', pinyin: 'bā', meaningEs: 'Ocho (8)', usageTip: 'Número 8 (considerado de buena suerte en China).'},
  {hanzi: '九', pinyin: 'jiǔ', meaningEs: 'Nueve (9)', usageTip: 'Número 9.'},
  {hanzi: '十', pinyin: 'shí', meaningEs: 'Diez (10)', usageTip: 'Número 10; base para 11–99.'},
  {hanzi: '百', pinyin: 'bǎi', meaningEs: 'Cien (100)', usageTip: 'En precios y distancias.'},
  {hanzi: '千', pinyin: 'qiān', meaningEs: 'Mil (1,000)', usageTip: 'En precios altos o distancias.'},
  {hanzi: '万', pinyin: 'wàn', meaningEs: 'Diez mil (10,000)', usageTip: 'Unidad numérica clave en precios de China.'},
  {hanzi: '谢', pinyin: 'xiè', meaningEs: 'Agradecer', usageTip: 'En 谢谢 (gracias).'},
  {hanzi: '请', pinyin: 'qǐng', meaningEs: 'Por favor / Invitar', usageTip: 'Al inicio de carteles corteses: 请排队 (haga fila, por favor).'},
];

const GRID_SIZE = 24;
const RENDER_SIZE = 96;

interface NormalizedGlyph {
  bitmap: Float32Array;
  aspectRatio: number;
  inkMass: number;
}

const templateCache = new Map<string, NormalizedGlyph>();

function normalizeCanvasToGrid(canvas: HTMLCanvasElement): NormalizedGlyph | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const w = canvas.width;
  const h = canvas.height;
  const img = ctx.getImageData(0, 0, w, h).data;

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const lum = (img[idx] + img[idx + 1] + img[idx + 2]) / 3;
      const alpha = img[idx + 3];
      if (alpha > 40 && lum < 200) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;

  const boxW = Math.max(1, maxX - minX + 1);
  const boxH = Math.max(1, maxY - minY + 1);
  const aspectRatio = boxW / boxH;

  const normCanvas = document.createElement('canvas');
  normCanvas.width = GRID_SIZE;
  normCanvas.height = GRID_SIZE;
  const nCtx = normCanvas.getContext('2d');
  if (!nCtx) return null;

  nCtx.fillStyle = '#ffffff';
  nCtx.fillRect(0, 0, GRID_SIZE, GRID_SIZE);

  const inner = GRID_SIZE - 4;
  const scale = Math.min(inner / boxW, inner / boxH);
  const drawW = Math.max(1, boxW * scale);
  const drawH = Math.max(1, boxH * scale);
  const dx = (GRID_SIZE - drawW) / 2;
  const dy = (GRID_SIZE - drawH) / 2;

  nCtx.drawImage(canvas, minX, minY, boxW, boxH, dx, dy, drawW, drawH);

  const normData = nCtx.getImageData(0, 0, GRID_SIZE, GRID_SIZE).data;
  const raw = new Float32Array(GRID_SIZE * GRID_SIZE);
  let inkMass = 0;

  for (let i = 0; i < GRID_SIZE * GRID_SIZE; i++) {
    const idx = i * 4;
    const darkness = Math.max(
      0,
      1 - (normData[idx] + normData[idx + 1] + normData[idx + 2]) / (3 * 255),
    );
    raw[i] = darkness;
    inkMass += darkness;
  }

  // Slight 3x3 softening so slightly shifted hand-drawn strokes overlap templates cleanly
  const blurred = new Float32Array(GRID_SIZE * GRID_SIZE);
  for (let y = 0; y < GRID_SIZE; y++) {
    for (let x = 0; x < GRID_SIZE; x++) {
      let sum = 0;
      let weight = 0;
      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          const nx = x + kx;
          const ny = y + ky;
          if (nx >= 0 && nx < GRID_SIZE && ny >= 0 && ny < GRID_SIZE) {
            const wgt = kx === 0 && ky === 0 ? 4 : 1;
            sum += raw[ny * GRID_SIZE + nx] * wgt;
            weight += wgt;
          }
        }
      }
      blurred[y * GRID_SIZE + x] = sum / weight;
    }
  }

  return {bitmap: blurred, aspectRatio, inkMass};
}

function getTemplateGlyph(char: string): NormalizedGlyph | null {
  const cached = templateCache.get(char);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = RENDER_SIZE;
  canvas.height = RENDER_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, RENDER_SIZE, RENDER_SIZE);
  ctx.fillStyle = '#000000';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font =
    '600 72px "Noto Sans SC", "PingFang SC", "Microsoft YaHei", "Hiragino Sans GB", sans-serif';
  ctx.fillText(char, RENDER_SIZE / 2, RENDER_SIZE / 2 + 2);

  const glyph = normalizeCanvasToGrid(canvas);
  if (glyph) {
    templateCache.set(char, glyph);
  }
  return glyph;
}

function recognizeOfflineHanzi(drawCanvas: HTMLCanvasElement): HanziCandidate[] {
  const userGlyph = normalizeCanvasToGrid(drawCanvas);
  if (!userGlyph) return [];

  const scored: Array<{entry: OfflineHanziEntry; score: number}> = [];

  for (const entry of OFFLINE_HANZI_ENTRIES) {
    const tmpl = getTemplateGlyph(entry.hanzi);
    if (!tmpl) continue;

    let dot = 0;
    let normU = 0;
    let normT = 0;
    for (let i = 0; i < userGlyph.bitmap.length; i++) {
      const u = userGlyph.bitmap[i];
      const t = tmpl.bitmap[i];
      dot += u * t;
      normU += u * u;
      normT += t * t;
    }

    const cosine =
      normU > 0 && normT > 0 ? dot / (Math.sqrt(normU) * Math.sqrt(normT)) : 0;

    // Penalize severe aspect-ratio mismatch (e.g., horizontal 一 vs vertical)
    const arDiff = Math.abs(
      Math.log((userGlyph.aspectRatio + 0.25) / (tmpl.aspectRatio + 0.25)),
    );
    const score = cosine - arDiff * 0.16;

    scored.push({entry, score});
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, 4).map((s) => s.entry);
}

export const ChineseHandwritingModal: React.FC<ChineseHandwritingModalProps> = ({
  isOnline,
  forceOffline,
  onSaveTranslation,
  onClose,
}) => {
  const effectiveOffline = !isOnline || forceOffline;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<Point[][]>([]);
  const activeStrokeRef = useRef<Point[] | null>(null);

  const [strokeCount, setStrokeCount] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [candidates, setCandidates] = useState<HanziCandidate[]>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [recognitionSource, setRecognitionSource] = useState<
    'ai' | 'offline' | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [savedHanzi, setSavedHanzi] = useState<string | null>(null);

  const drawStrokesOnContext = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      width: number,
      height: number,
      strokes: Point[][],
      strokeColor: string,
      lineWidth: number,
    ) => {
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = lineWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (const stroke of strokes) {
        if (stroke.length === 0) continue;
        ctx.beginPath();
        ctx.moveTo(stroke[0].x, stroke[0].y);
        if (stroke.length === 1) {
          ctx.lineTo(stroke[0].x + 0.1, stroke[0].y + 0.1);
        } else {
          for (let i = 1; i < stroke.length; i++) {
            ctx.lineTo(stroke[i].x, stroke[i].y);
          }
        }
        ctx.stroke();
      }
    },
    [],
  );

  const redrawVisibleCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const allStrokes = activeStrokeRef.current
      ? [...strokesRef.current, activeStrokeRef.current]
      : strokesRef.current;

    drawStrokesOnContext(
      ctx,
      canvas.width,
      canvas.height,
      allStrokes,
      '#0F172A',
      12,
    );
  }, [drawStrokesOnContext]);

  useEffect(() => {
    redrawVisibleCanvas();
  }, [redrawVisibleCanvas]);

  const getCanvasPoint = (
    e: React.PointerEvent<HTMLCanvasElement>,
  ): Point | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const pt = getCanvasPoint(e);
    if (!pt) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unavailable
    }
    activeStrokeRef.current = [pt];
    setError(null);
    redrawVisibleCanvas();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!activeStrokeRef.current) return;
    e.preventDefault();
    const pt = getCanvasPoint(e);
    if (!pt) return;
    activeStrokeRef.current.push(pt);
    redrawVisibleCanvas();
  };

  const finishStroke = () => {
    if (!activeStrokeRef.current) return;
    if (activeStrokeRef.current.length > 0) {
      strokesRef.current = [...strokesRef.current, activeStrokeRef.current];
      setStrokeCount(strokesRef.current.length);
    }
    activeStrokeRef.current = null;
    redrawVisibleCanvas();
  };

  const handleUndo = () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokeCount(strokesRef.current.length);
    setError(null);
    redrawVisibleCanvas();
  };

  const handleClear = () => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    setStrokeCount(0);
    setCandidates([]);
    setSelectedIdx(0);
    setRecognitionSource(null);
    setError(null);
    redrawVisibleCanvas();
  };

  const buildCleanExportCanvas = (): HTMLCanvasElement => {
    const out = document.createElement('canvas');
    out.width = 256;
    out.height = 256;
    const ctx = out.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, 256, 256);
      const scale = 256 / 320;
      const scaledStrokes = strokesRef.current.map((s) =>
        s.map((p) => ({x: p.x * scale, y: p.y * scale})),
      );
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 11;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const stroke of scaledStrokes) {
        if (stroke.length === 0) continue;
        ctx.beginPath();
        ctx.moveTo(stroke[0].x, stroke[0].y);
        if (stroke.length === 1) {
          ctx.lineTo(stroke[0].x + 0.1, stroke[0].y + 0.1);
        } else {
          for (let i = 1; i < stroke.length; i++) {
            ctx.lineTo(stroke[i].x, stroke[i].y);
          }
        }
        ctx.stroke();
      }
    }
    return out;
  };

  const handleRecognize = async () => {
    if (strokesRef.current.length === 0) {
      setError('Dibuja primero un carácter chino con el dedo o ratón.');
      return;
    }

    setError(null);
    setIsAnalyzing(true);
    setSavedHanzi(null);

    const exportCanvas = buildCleanExportCanvas();

    try {
      if (!effectiveOffline && hasOnlineAiBackend()) {
        try {
          const dataUrl = exportCanvas.toDataURL('image/png');
          const base64 = dataUrl.split(',')[1] || '';
          const res = await fetch(apiUrl('/api/hanzi-draw'), {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({imageBase64: base64}),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              candidates?: HanziCandidate[];
            };
            if (Array.isArray(data.candidates) && data.candidates.length > 0) {
              setCandidates(data.candidates);
              setSelectedIdx(0);
              setRecognitionSource('ai');
              return;
            }
          }
        } catch {
          // Fall through cleanly to offline bitmap recognizer
        }
      }

      const offlineMatches = recognizeOfflineHanzi(exportCanvas);
      if (offlineMatches.length === 0) {
        setError('No se detectaron trazos claros. Intenta dibujar más grande.');
        return;
      }
      setCandidates(offlineMatches);
      setSelectedIdx(0);
      setRecognitionSource('offline');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const selectedCandidate = candidates[selectedIdx] || null;

  const handleListen = async (hanzi: string) => {
    setIsSpeaking(true);
    try {
      await speakText(hanzi, 'zh', {
        slow: false,
        useOnlineTTS: !effectiveOffline,
      });
    } finally {
      setIsSpeaking(false);
    }
  };

  const handleSaveCandidate = (cand: HanziCandidate) => {
    onSaveTranslation({
      id: `tr-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      sourceEs: cand.meaningEs,
      targetLang: 'zh',
      englishText: '',
      englishPhonetic: '',
      chineseSimplified: cand.hanzi,
      chinesePinyin: cand.pinyin,
      contextNote: cand.usageTip,
      source: recognitionSource === 'ai' ? 'ai' : 'offline-exact',
      isFavorite: true,
      createdAt: Date.now(),
    });
    setSavedHanzi(cand.hanzi);
  };

  const handleClose = () => {
    stopSpeaking();
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Pizarra para dibujar caracteres chinos"
    >
      <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xl space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 dark:bg-red-950/60 text-[#B91C1C] dark:text-red-400">
              <PenTool className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Dibujar carácter chino (汉字)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Copia con el dedo cualquier símbolo de un cartel o menú para ver su Pinyin y significado
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar pizarra"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-12 md:items-start">
          {/* Left: Canvas Pad */}
          <div className="md:col-span-6 flex flex-col items-center space-y-3">
            <div className="relative w-full max-w-[320px] aspect-square rounded-2xl border-2 border-slate-300 dark:border-slate-700 bg-white overflow-hidden shadow-xs">
              {/* Clean Tianzige guide SVG behind transparent canvas */}
              <svg
                viewBox="0 0 100 100"
                className="pointer-events-none absolute inset-0 h-full w-full text-slate-200"
                aria-hidden="true"
              >
                <line
                  x1="50"
                  y1="0"
                  x2="50"
                  y2="100"
                  stroke="currentColor"
                  strokeWidth="0.6"
                  strokeDasharray="2.5 2.5"
                />
                <line
                  x1="0"
                  y1="50"
                  x2="100"
                  y2="50"
                  stroke="currentColor"
                  strokeWidth="0.6"
                  strokeDasharray="2.5 2.5"
                />
                <line
                  x1="0"
                  y1="0"
                  x2="100"
                  y2="100"
                  stroke="currentColor"
                  strokeWidth="0.4"
                  strokeDasharray="2 3"
                />
                <line
                  x1="100"
                  y1="0"
                  x2="0"
                  y2="100"
                  stroke="currentColor"
                  strokeWidth="0.4"
                  strokeDasharray="2 3"
                />
              </svg>

              <canvas
                ref={canvasRef}
                width={320}
                height={320}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={finishStroke}
                onPointerCancel={finishStroke}
                onPointerLeave={finishStroke}
                className="relative z-10 h-full w-full touch-none cursor-crosshair"
              />

              {strokeCount === 0 && (
                <span className="pointer-events-none absolute bottom-3 left-0 right-0 text-center text-xs font-medium text-slate-400">
                  Dibuja un carácter aquí
                </span>
              )}
            </div>

            <div className="flex w-full max-w-[320px] items-center gap-2">
              <button
                type="button"
                onClick={handleUndo}
                disabled={strokeCount === 0}
                className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 whitespace-nowrap"
              >
                <Undo2 className="h-4 w-4" />
                Deshacer
              </button>
              <button
                type="button"
                onClick={handleClear}
                disabled={strokeCount === 0 && candidates.length === 0}
                className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 disabled:opacity-40 whitespace-nowrap"
              >
                <Eraser className="h-4 w-4" />
                Limpiar
              </button>
            </div>

            <button
              type="button"
              onClick={() => void handleRecognize()}
              disabled={strokeCount === 0 || isAnalyzing}
              className="w-full max-w-[320px] min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#B91C1C] px-5 text-sm font-bold text-white hover:bg-[#991B1B] disabled:opacity-45 whitespace-nowrap"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analizando trazos...
                </>
              ) : (
                <>
                  <Search className="h-4 w-4" />
                  Buscar carácter
                </>
              )}
            </button>
          </div>

          {/* Right: Candidates & Details */}
          <div className="md:col-span-6 space-y-4">
            {error && (
              <p
                role="alert"
                className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200"
              >
                {error}
              </p>
            )}

            {candidates.length > 0 && selectedCandidate ? (
              <>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold">
                      Posibles coincidencias
                    </span>
                    <span>
                      {recognitionSource === 'ai'
                        ? 'Reconocimiento IA en línea'
                        : 'Diccionario visual offline'}
                    </span>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    {candidates.map((cand, idx) => (
                      <button
                        key={`${cand.hanzi}-${idx}`}
                        type="button"
                        onClick={() => {
                          setSelectedIdx(idx);
                          setSavedHanzi(null);
                        }}
                        className={`min-h-[64px] flex flex-col items-center justify-center rounded-2xl border p-2 transition-colors ${
                          idx === selectedIdx
                            ? 'border-[#B91C1C] bg-red-50 dark:bg-red-950/50 text-[#B91C1C] dark:text-red-300'
                            : 'border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-950 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className="text-2xl font-bold leading-none">
                          {cand.hanzi}
                        </span>
                        <span className="mt-1 text-[11px] font-medium truncate max-w-full">
                          {cand.pinyin}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-4xl font-extrabold text-slate-900 dark:text-white leading-none">
                        {selectedCandidate.hanzi}
                      </p>
                      <p className="mt-1.5 text-base font-semibold text-[#B91C1C] dark:text-red-400">
                        {selectedCandidate.pinyin}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleListen(selectedCandidate.hanzi)}
                      className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-red-50 dark:bg-red-950/60 px-4 text-xs font-bold text-[#B91C1C] dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/60 whitespace-nowrap"
                    >
                      <Volume2 className="h-4 w-4" />
                      {isSpeaking ? 'Sonando...' : 'Escuchar'}
                    </button>
                  </div>

                  <div>
                    <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                      {selectedCandidate.meaningEs}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {selectedCandidate.usageTip}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSaveCandidate(selectedCandidate)}
                    disabled={savedHanzi === selectedCandidate.hanzi}
                    className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap ${
                      savedHanzi === selectedCandidate.hanzi
                        ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-[#047857] dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700'
                    }`}
                  >
                    {savedHanzi === selectedCandidate.hanzi ? (
                      <>
                        <Check className="h-4 w-4" />
                        Guardado en tus favoritas
                      </>
                    ) : (
                      <>
                        <Star className="h-4 w-4" />
                        Guardar carácter en favoritas
                      </>
                    )}
                  </button>
                </div>
              </>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-950 p-5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 space-y-2">
                <p className="font-semibold text-slate-800 dark:text-slate-100">
                  Consejo rápido de dibujo
                </p>
                <p>
                  Dibuja un solo carácter centrándolo en la cuadrícula (por ejemplo <strong>出</strong> de salida, <strong>厕</strong> de baño o <strong>水</strong> de agua) y pulsa <strong>Buscar carácter</strong>.
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Con internet reconoce miles de caracteres por visión IA; sin internet consulta el diccionario visual integrado de señales y menús.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
