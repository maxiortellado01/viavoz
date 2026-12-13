import {CHINESE_CURRICULUM} from '../data/chinese60Units';
import {ENGLISH_CURRICULUM} from '../data/english60Units';
import {
  OFFLINE_LEXICON,
  OFFLINE_PHRASEBOOK,
  type LexiconEntry,
} from '../data/offlinePhrasebook';
import type {TargetMode, TranslationResult} from '../types';

interface CurriculumPair {
  variantsEs: string[];
  en: string;
  enPhonetic: string;
  zh: string;
  zhPinyin: string;
  unitTitle: string;
}

let cachedCurriculumPairs: CurriculumPair[] | null = null;

function getCurriculumPairs(): CurriculumPair[] {
  if (cachedCurriculumPairs) return cachedCurriculumPairs;
  const pairs: CurriculumPair[] = [];

  for (let u = 0; u < ENGLISH_CURRICULUM.length; u++) {
    const enUnit = ENGLISH_CURRICULUM[u];
    const zhUnit = CHINESE_CURRICULUM[u];
    if (!enUnit || !zhUnit) continue;

    for (let s = 0; s < enUnit.steps.length; s++) {
      const enStep = enUnit.steps[s];
      const zhStep = zhUnit.steps[s];
      if (!enStep || !zhStep) continue;

      const variants = new Set<string>();
      for (const raw of [enStep.es, zhStep.es]) {
        const full = normalizeSpanish(raw);
        if (full) variants.add(full);
        for (const part of raw.split('/')) {
          const normPart = normalizeSpanish(part);
          if (normPart) variants.add(normPart);
        }
      }

      pairs.push({
        variantsEs: Array.from(variants),
        en: enStep.target,
        enPhonetic: enStep.romanization,
        zh: zhStep.target,
        zhPinyin: zhStep.romanization,
        unitTitle: enUnit.titleEs,
      });
    }
  }

  cachedCurriculumPairs = pairs;
  return pairs;
}

export function normalizeSpanish(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¿?¡!.,;:"'()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeForeignText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¿?¡!.,;:"'()，。？！、]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function findLexiconMatch(rawFragment: string): LexiconEntry | null {
  const norm = normalizeSpanish(rawFragment)
    .replace(/^(el|la|los|las|un|una|unos|unas|mi|mis|su)\s+/, '')
    .trim();
  if (!norm) return null;

  for (const entry of OFFLINE_LEXICON) {
    for (const alias of entry.es) {
      if (normalizeSpanish(alias) === norm) {
        return entry;
      }
    }
  }
  return null;
}

interface PatternRule {
  regex: RegExp;
  build: (entry: LexiconEntry) => {
    en: string;
    enPhonetic: string;
    zh: string;
    zhPinyin: string;
    note: string;
  };
}

const COMPOSITIONAL_PATTERNS: PatternRule[] = [
  {
    regex:
      /^(?:disculpe\s+|perdon\s+|por favor\s+)?donde\s+(?:esta|queda|hay)\s+(.+?)(?:\s+por favor)?$/,
    build: (item) => ({
      en: `Where is ${item.en}, please?`,
      enPhonetic: `uer is ${item.enPhonetic}, plis`,
      zh: `请问，${item.zh}在哪里？`,
      zhPinyin: `Qǐngwèn, ${item.zhPinyin} zài nǎlǐ?`,
      note: 'Oración compuesta offline usando el patrón de ubicación.',
    }),
  },
  {
    regex:
      /^(?:quiero|quisiera|me gustaria|dame|deme|por favor)\s+(.+?)(?:\s+por favor)?$/,
    build: (item) => ({
      en: `I would like ${item.en}, please.`,
      enPhonetic: `ai ud laik ${item.enPhonetic}, plis`,
      zh: `请给我${item.zh}。`,
      zhPinyin: `Qǐng gěi wǒ ${item.zhPinyin}.`,
      note: 'Oración compuesta offline usando el patrón de solicitud amable.',
    }),
  },
  {
    regex: /^(?:necesito|busco)\s+(.+?)(?:\s+por favor)?$/,
    build: (item) => ({
      en: `I need ${item.en}, please.`,
      enPhonetic: `ai nid ${item.enPhonetic}, plis`,
      zh: `我需要${item.zh}。`,
      zhPinyin: `Wǒ xūyào ${item.zhPinyin}.`,
      note: 'Oración compuesta offline usando el patrón de necesidad.',
    }),
  },
  {
    regex: /^cuanto\s+(?:cuesta|vale|es)\s+(.+?)(?:\s+por favor)?$/,
    build: (item) => ({
      en: `How much is ${item.en}?`,
      enPhonetic: `jau mach is ${item.enPhonetic}`,
      zh: `${item.zh}多少钱？`,
      zhPinyin: `${item.zhPinyin} duōshǎo qián?`,
      note: 'Oración compuesta offline para consultar precios.',
    }),
  },
  {
    regex: /^(?:tiene|tienen|hay)\s+(.+?)(?:\s+por favor)?$/,
    build: (item) => ({
      en: `Do you have ${item.en}?`,
      enPhonetic: `du yu jav ${item.enPhonetic}`,
      zh: `请问有${item.zh}吗？`,
      zhPinyin: `Qǐngwèn yǒu ${item.zhPinyin} ma?`,
      note: 'Oración compuesta offline para preguntar disponibilidad.',
    }),
  },
  {
    regex: /^sin\s+(.+?)(?:\s+por favor)?$/,
    build: (item) => ({
      en: `Without ${item.en}, please.`,
      enPhonetic: `uiz-aut ${item.enPhonetic}, plis`,
      zh: `请不要${item.zh}。`,
      zhPinyin: `Qǐng bùyào ${item.zhPinyin}.`,
      note: 'Oración compuesta offline para excluir un ingrediente o elemento.',
    }),
  },
];

function tokenSimilarity(a: string, b: string): number {
  const stopWords = new Set([
    'el',
    'la',
    'los',
    'las',
    'un',
    'una',
    'unos',
    'unas',
    'de',
    'del',
    'a',
    'al',
    'en',
    'y',
    'o',
    'por',
    'para',
    'con',
    'sin',
    'favor',
    'mi',
    'mis',
    'tu',
    'tus',
    'su',
    'sus',
    'me',
    'te',
    'se',
    'nos',
    'le',
    'lo',
    'es',
    'son',
    'soy',
    'esta',
    'estan',
    'estoy',
    'hay',
    'tiene',
    'tengo',
    'quiero',
    'quiere',
    'necesito',
    'necesita',
    'puedo',
    'puede',
    'como',
    'donde',
    'cuando',
    'cuanto',
    'cuanta',
    'cual',
    'que',
    'muy',
    'mas',
    'menos',
    'si',
    'no',
  ]);
  const tokensA = normalizeSpanish(a)
    .split(' ')
    .filter((w) => w.length > 1 && !stopWords.has(w));
  const tokensB = normalizeSpanish(b)
    .split(' ')
    .filter((w) => w.length > 1 && !stopWords.has(w));

  if (tokensA.length === 0 || tokensB.length === 0) return 0;

  let matches = 0;
  for (const t of tokensA) {
    if (
      tokensB.some(
        (tb) =>
          tb === t || (t.length >= 5 && tb.length >= 5 && tb.slice(0, 5) === t.slice(0, 5)),
      )
    ) {
      matches += 1;
    }
  }
  return matches / Math.max(tokensA.length, tokensB.length);
}

export function translateOffline(
  sourceEs: string,
  targetLang: TargetMode,
  cachedHistory: TranslationResult[] = [],
): TranslationResult {
  const cleaned = sourceEs.trim();
  const norm = normalizeSpanish(cleaned);
  const now = Date.now();
  const id = `tr-${now}-${Math.random().toString(36).slice(2, 7)}`;

  // 1. Check cached history
  const historyMatch = cachedHistory.find(
    (item) => normalizeSpanish(item.sourceEs) === norm,
  );
  if (historyMatch) {
    return {
      ...historyMatch,
      id,
      targetLang,
      source: 'offline-exact',
      createdAt: now,
    };
  }

  // 2. Check exact match in built-in phrasebook & aliases
  for (const phrase of OFFLINE_PHRASEBOOK) {
    if (
      normalizeSpanish(phrase.es) === norm ||
      phrase.aliases?.some((alias) => normalizeSpanish(alias) === norm)
    ) {
      return {
        id,
        sourceEs: cleaned,
        targetLang,
        englishText: phrase.en,
        englishPhonetic: phrase.enPhonetic,
        chineseSimplified: phrase.zh,
        chinesePinyin: phrase.zhPinyin,
        contextNote:
          phrase.note || 'Frase exacta del diccionario offline de viaje.',
        source: 'offline-exact',
        isFavorite: false,
        createdAt: now,
      };
    }
  }

  // 3. Check direct single-term lexicon lookup
  const directTerm = findLexiconMatch(cleaned);
  if (directTerm) {
    return {
      id,
      sourceEs: cleaned,
      targetLang,
      englishText:
        directTerm.en.charAt(0).toUpperCase() + directTerm.en.slice(1),
      englishPhonetic: directTerm.enPhonetic,
      chineseSimplified: directTerm.zh,
      chinesePinyin: directTerm.zhPinyin,
      contextNote: 'Término del vocabulario offline esencial.',
      source: 'offline-exact',
      isFavorite: false,
      createdAt: now,
    };
  }

  // 4. Compositional travel pattern engine
  for (const pattern of COMPOSITIONAL_PATTERNS) {
    const match = norm.match(pattern.regex);
    if (match && match[1]) {
      const lex = findLexiconMatch(match[1]);
      if (lex) {
        const built = pattern.build(lex);
        return {
          id,
          sourceEs: cleaned,
          targetLang,
          englishText: built.en,
          englishPhonetic: built.enPhonetic,
          chineseSimplified: built.zh,
          chinesePinyin: built.zhPinyin,
          contextNote: built.note,
          source: 'offline-composed',
          isFavorite: false,
          createdAt: now,
        };
      }
    }
  }

  // 4b. Check exact match across the 60-unit curricula (180 paired phrases)
  for (const pair of getCurriculumPairs()) {
    if (pair.variantsEs.includes(norm)) {
      return {
        id,
        sourceEs: cleaned,
        targetLang,
        englishText: pair.en,
        englishPhonetic: pair.enPhonetic,
        chineseSimplified: pair.zh,
        chinesePinyin: pair.zhPinyin,
        contextNote: `Frase del curso offline (${pair.unitTitle}).`,
        source: 'offline-exact',
        isFavorite: false,
        createdAt: now,
      };
    }
  }

  // 5. High-confidence fuzzy similarity search in phrasebook
  let bestPhrase = OFFLINE_PHRASEBOOK[0];
  let bestScore = 0;

  for (const phrase of OFFLINE_PHRASEBOOK) {
    let score = tokenSimilarity(cleaned, phrase.es);
    if (phrase.aliases) {
      for (const alias of phrase.aliases) {
        score = Math.max(score, tokenSimilarity(cleaned, alias));
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestPhrase = phrase;
    }
  }

  if (bestScore >= 0.6) {
    return {
      id,
      sourceEs: cleaned,
      targetLang,
      englishText: bestPhrase.en,
      englishPhonetic: bestPhrase.enPhonetic,
      chineseSimplified: bestPhrase.zh,
      chinesePinyin: bestPhrase.zhPinyin,
      contextNote: `Frase offline equivalente a "${bestPhrase.es}".`,
      source: 'offline-similar',
      isFavorite: false,
      createdAt: now,
    };
  }

  // 6. Honest unmatched state (never fabricate an unrelated English/Chinese phrase)
  return {
    id,
    sourceEs: cleaned,
    targetLang,
    englishText: '',
    englishPhonetic: '',
    chineseSimplified: '',
    chinesePinyin: '',
    contextNote:
      'Esta frase libre no está en el diccionario básico sin conexión. Para traducir cualquier texto libre en tu celular, descarga el Paquete Offline en APK / Offline o conecta un Servidor IA.',
    source: 'offline-unmatched',
    isFavorite: false,
    createdAt: now,
  };
}

export interface ReverseTranslationOutput {
  spanishText: string;
  detectedOriginal: string;
  romanization: string;
  contextNote: string;
  source: 'ai' | 'offline-exact' | 'offline-similar';
  unmatched?: boolean;
}

export function translateReverseOffline(
  foreignText: string,
  fromLang: 'en' | 'zh',
  cachedHistory: TranslationResult[] = [],
): ReverseTranslationOutput {
  const cleaned = foreignText.trim();
  const norm = normalizeForeignText(cleaned);

  // 1. Check cached history
  for (const item of cachedHistory) {
    const candidate =
      fromLang === 'zh'
        ? normalizeForeignText(item.chineseSimplified)
        : normalizeForeignText(item.englishText);
    if (candidate && (candidate === norm || candidate.includes(norm))) {
      return {
        spanishText: item.sourceEs,
        detectedOriginal:
          fromLang === 'zh' ? item.chineseSimplified : item.englishText,
        romanization:
          fromLang === 'zh' ? item.chinesePinyin : item.englishPhonetic,
        contextNote: 'Encontrado al instante en tu historial guardado offline.',
        source: 'offline-exact',
      };
    }
  }

  // 2. Check phrasebook exact or substring
  for (const p of OFFLINE_PHRASEBOOK) {
    const cand =
      fromLang === 'zh'
        ? normalizeForeignText(p.zh)
        : normalizeForeignText(p.en);
    const pinyinNorm = normalizeForeignText(p.zhPinyin);
    if (
      cand === norm ||
      (fromLang === 'zh' && pinyinNorm === norm) ||
      (norm.length >= 2 && cand.includes(norm))
    ) {
      return {
        spanishText: p.es,
        detectedOriginal: fromLang === 'zh' ? p.zh : p.en,
        romanization: fromLang === 'zh' ? p.zhPinyin : p.enPhonetic,
        contextNote:
          p.note || 'Coincidencia del frasario offline de viaje.',
        source: 'offline-exact',
      };
    }
  }

  // 3. Check all 60-unit curricula steps (180 per language)
  const curriculum = fromLang === 'zh' ? CHINESE_CURRICULUM : ENGLISH_CURRICULUM;
  for (const unit of curriculum) {
    for (const step of unit.steps) {
      const cand = normalizeForeignText(step.target);
      const rom = normalizeForeignText(step.romanization);
      if (
        cand === norm ||
        rom === norm ||
        (norm.length >= 2 && cand.includes(norm))
      ) {
        return {
          spanishText: step.es,
          detectedOriginal: step.target,
          romanization: step.romanization,
          contextNote: `Coincidencia exacta de la ${unit.titleEs}.`,
          source: 'offline-exact',
        };
      }
    }
  }

  // 4. Lexicon match + word overlap
  for (const entry of OFFLINE_LEXICON) {
    const cand =
      fromLang === 'zh'
        ? normalizeForeignText(entry.zh)
        : normalizeForeignText(entry.en);
    if (cand === norm || norm.includes(cand)) {
      return {
        spanishText: entry.es[0],
        detectedOriginal: fromLang === 'zh' ? entry.zh : entry.en,
        romanization: fromLang === 'zh' ? entry.zhPinyin : entry.enPhonetic,
        contextNote: 'Término identificado en el vocabulario esencial offline.',
        source: 'offline-similar',
      };
    }
  }

  // Token overlap fallback for English
  if (fromLang === 'en') {
    const tokens = norm.split(' ').filter((w) => w.length >= 3);
    let bestEs = '';
    let bestHits = 0;
    let bestRom = '';
    for (const p of OFFLINE_PHRASEBOOK) {
      const pNorm = normalizeForeignText(p.en);
      let hits = 0;
      for (const t of tokens) {
        if (pNorm.includes(t)) hits += 1;
      }
      if (hits > bestHits) {
        bestHits = hits;
        bestEs = p.es;
        bestRom = p.enPhonetic;
      }
    }
    if (bestHits > 0) {
      return {
        spanishText: `Posible significado: "${bestEs}"`,
        detectedOriginal: cleaned,
        romanization: bestRom,
        contextNote:
          'Coincidencia parcial offline. Con internet obtendrás la traducción literal completa.',
        source: 'offline-similar',
      };
    }
  }

  return {
    spanishText:
      'No encontré esa frase completa en el diccionario offline. Pide a la persona hablar por frases cortas o conéctate para traducción libre.',
    detectedOriginal: cleaned,
    romanization: '',
    contextNote: 'Frase fuera del diccionario inverso local.',
    source: 'offline-similar',
    unmatched: true,
  };
}
