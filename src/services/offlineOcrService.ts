import {CHINESE_SURVIVAL_SIGNS} from '../data/chineseSurvivalSigns';
import {OFFLINE_LEXICON, OFFLINE_PHRASEBOOK} from '../data/offlinePhrasebook';
import type {OcrTranslationResult} from '../types';
import {translateReverseOffline} from './offlineEngine';

export type OfflineOcrLang = 'eng' | 'chi_sim';

interface LexiconGlossaryMatch {
  token: string;
  spanish: string;
  romanization: string;
}

const ENGLISH_STOP_WORDS = new Set([
  'the',
  'a',
  'an',
  'of',
  'for',
  'to',
  'in',
  'on',
  'at',
  'and',
  'or',
  'with',
  'is',
  'are',
  'this',
  'that',
  'your',
  'our',
]);

function translateEnglishLineOffline(line: string): {
  spanish: string;
  romanization: string;
} {
  const direct = translateReverseOffline(line, 'en', []);
  if (direct.source === 'offline-exact') {
    return {
      spanish: direct.spanishText,
      romanization: direct.romanization,
    };
  }

  // Word/phrase glossary fallback for menus and street signs
  const normWords = line
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !ENGLISH_STOP_WORDS.has(w));

  const hits: LexiconGlossaryMatch[] = [];
  const used = new Set<string>();

  for (const word of normWords) {
    if (used.has(word)) continue;
    for (const entry of OFFLINE_LEXICON) {
      const enNorm = entry.en.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
      const enTokens = enNorm.split(/\s+/);
      if (enTokens.includes(word)) {
        used.add(word);
        hits.push({
          token: word,
          spanish: entry.es[0],
          romanization: entry.enPhonetic,
        });
        break;
      }
    }
    if (hits.length === used.size) continue;

    // Also inspect phrasebook short entries
    for (const phrase of OFFLINE_PHRASEBOOK) {
      const pNorm = phrase.en.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
      if (pNorm.split(/\s+/).includes(word) && phrase.es.length <= 24) {
        used.add(word);
        hits.push({
          token: word,
          spanish: phrase.es,
          romanization: phrase.enPhonetic,
        });
        break;
      }
    }
  }

  if (hits.length > 0) {
    return {
      spanish: hits.map((h) => h.spanish).join(' · '),
      romanization: hits.map((h) => h.romanization).join(' · '),
    };
  }

  if (direct.source === 'offline-similar' && !direct.spanishText.startsWith('No encontré')) {
    return {
      spanish: direct.spanishText,
      romanization: direct.romanization,
    };
  }

  return {
    spanish: 'Texto detectado sin coincidencia exacta en el diccionario local',
    romanization: '',
  };
}

function translateChineseLineOffline(line: string): {
  spanish: string;
  romanization: string;
} {
  const cleaned = line.replace(/\s+/g, '');

  // 1. Check exact or contained survival signs first
  const signMatches = CHINESE_SURVIVAL_SIGNS.filter(
    (s) => cleaned.includes(s.hanzi) || s.hanzi.includes(cleaned),
  );
  if (signMatches.length > 0) {
    return {
      spanish: signMatches.map((m) => m.es).join(' · '),
      romanization: signMatches.map((m) => m.pinyin).join(' · '),
    };
  }

  // 2. Check reverse offline engine (phrasebook + 60-unit Chinese curriculum + lexicon)
  const direct = translateReverseOffline(cleaned, 'zh', []);
  if (!direct.spanishText.startsWith('No encontré')) {
    return {
      spanish: direct.spanishText,
      romanization: direct.romanization,
    };
  }

  // 3. Partial lexicon character matching inside the Chinese line
  const parts: Array<{es: string; pinyin: string}> = [];
  for (const entry of OFFLINE_LEXICON) {
    if (entry.zh && cleaned.includes(entry.zh)) {
      parts.push({es: entry.es[0], pinyin: entry.zhPinyin});
    }
  }
  if (parts.length > 0) {
    return {
      spanish: parts.map((p) => p.es).join(' · '),
      romanization: parts.map((p) => p.pinyin).join(' · '),
    };
  }

  return {
    spanish: 'Caracteres detectados (consulta la Guía de Carteles Chinos o conéctate para traducción completa)',
    romanization: '',
  };
}

export async function runOfflineImageOcr(
  imageDataUrl: string,
  ocrLang: OfflineOcrLang,
  onProgress?: (pct: number, status: string) => void,
): Promise<OcrTranslationResult> {
  onProgress?.(5, 'Cargando motor OCR local...');
  const {createWorker} = await import('tesseract.js');

  const worker = await createWorker(ocrLang, 1, {
    logger: (m: {status?: string; progress?: number}) => {
      if (typeof m.progress === 'number') {
        const pct = Math.min(99, Math.max(5, Math.round(m.progress * 100)));
        const label =
          m.status === 'recognizing text'
            ? 'Leyendo caracteres en la foto...'
            : m.status === 'loading language traineddata'
              ? ocrLang === 'chi_sim'
                ? 'Preparando idioma chino offline...'
                : 'Preparando idioma inglés offline...'
              : 'Procesando imagen en tu dispositivo...';
        onProgress?.(pct, label);
      }
    },
  });

  try {
    const {
      data: {text},
    } = await worker.recognize(imageDataUrl);

    const rawLines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length >= (ocrLang === 'chi_sim' ? 1 : 2))
      .slice(0, 12);

    if (rawLines.length === 0) {
      throw new Error(
        'No se detectó texto legible en modo offline. Acerca un poco más la cámara al cartel con buena luz.',
      );
    }

    const detectedLanguage: 'en' | 'zh' =
      ocrLang === 'chi_sim' ? 'zh' : 'en';

    const items = rawLines.map((line) => {
      const translated =
        detectedLanguage === 'zh'
          ? translateChineseLineOffline(line)
          : translateEnglishLineOffline(line);
      return {
        original: line,
        romanization: translated.romanization,
        spanish: translated.spanish,
      };
    });

    const summaryTranslations = items
      .filter((i) => !i.spanish.startsWith('Texto detectado sin') && !i.spanish.startsWith('Caracteres detectados'))
      .map((i) => i.spanish);

    const spanishTranslation =
      summaryTranslations.length > 0
        ? summaryTranslations.join('\n')
        : 'Texto extraído de la foto en modo offline. Revisa el desglose línea por línea abajo.';

    return {
      extractedText: rawLines.join('\n'),
      detectedLanguage,
      romanization: items
        .map((i) => i.romanization)
        .filter(Boolean)
        .slice(0, 3)
        .join(' · '),
      spanishTranslation,
      items,
    };
  } finally {
    await worker.terminate().catch(() => {});
  }
}
