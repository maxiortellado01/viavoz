import {GoogleGenAI, ThinkingLevel, Type} from '@google/genai';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import {fileURLToPath} from 'url';
import {createServer as createViteServer} from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({limit: '15mb'}));

const STATIC_ALLOWED_ORIGINS = new Set<string>([
  'https://localhost',
  'http://localhost',
  'capacitor://localhost',
  'http://127.0.0.1',
  'https://127.0.0.1',
]);

if (process.env.APP_URL) {
  try {
    STATIC_ALLOWED_ORIGINS.add(new URL(process.env.APP_URL).origin);
  } catch {
    // ignore malformed APP_URL
  }
}

function isAllowedCorsOrigin(origin: string | undefined): boolean {
  if (!origin) return false;
  if (STATIC_ALLOWED_ORIGINS.has(origin)) return true;
  try {
    const parsed = new URL(origin);
    if (
      (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

app.use('/api', (req, res, next) => {
  const origin = req.headers.origin;
  if (isAllowedCorsOrigin(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin!);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  next();
});

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getErrorStatus(error: unknown): {status: number; message: string} {
  const err = error as {status?: number; message?: string};
  const status = typeof err?.status === 'number' ? err.status : 500;
  const message =
    err?.message || 'Error al comunicarse con el servicio de traducción.';
  return {status, message};
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    hasApiKey: Boolean(
      process.env.GEMINI_API_KEY &&
        process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY',
    ),
  });
});

app.post('/api/translate', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'La clave GEMINI_API_KEY no está configurada en el servidor. Puedes seguir usando el modo offline.',
    });
    return;
  }

  const rawText = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  const target =
    req.body?.target === 'en' ||
    req.body?.target === 'zh' ||
    req.body?.target === 'both'
      ? req.body.target
      : 'both';

  if (!rawText) {
    res.status(400).json({error: 'Escribe o dicta una frase en español.'});
    return;
  }

  if (rawText.length > 600) {
    res
      .status(400)
      .json({error: 'El texto supera el máximo de 600 caracteres por consulta.'});
    return;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Traduce del español al inglés y al chino mandarín simplificado la siguiente expresión o pregunta de viaje/conversación: "${rawText}". Target solicitado: ${target}.`,
      config: {
        thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
        systemInstruction:
          'Eres un intérprete experto de español a inglés estadounidense y chino mandarín simplificado (简体中文) para viajeros y estudiantes hispanohablantes. ' +
          'Proporciona traducciones naturales, claras y listas para decir en voz alta. ' +
          'En englishPhonetic escribe una guía breve combinando IPA y pronunciación aproximada para hispanohablantes (por ejemplo: "/wɛər ɪz.../ · uer is..."). ' +
          'En chineseSimplified usa exclusivamente caracteres chinos simplificados. ' +
          'En chinesePinyin incluye marcas tonales precisas (ej. "wǒ xiǎng yào..."). ' +
          'En contextNote incluye un consejo práctico de 1 oración corta en español sobre tono, cortesía o uso en viaje.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            englishText: {type: Type.STRING},
            englishPhonetic: {type: Type.STRING},
            chineseSimplified: {type: Type.STRING},
            chinesePinyin: {type: Type.STRING},
            contextNote: {type: Type.STRING},
          },
          required: [
            'englishText',
            'englishPhonetic',
            'chineseSimplified',
            'chinesePinyin',
            'contextNote',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    res.json({
      sourceEs: rawText,
      englishText: parsed.englishText || '',
      englishPhonetic: parsed.englishPhonetic || '',
      chineseSimplified: parsed.chineseSimplified || '',
      chinesePinyin: parsed.chinesePinyin || '',
      contextNote: parsed.contextNote || '',
    });
  } catch (error) {
    const {status, message} = getErrorStatus(error);
    res.status(status).json({error: message});
  }
});

app.post('/api/tutor', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'El profesor en línea requiere GEMINI_API_KEY. Seguirá respondiendo con el modo offline.',
    });
    return;
  }

  const question =
    typeof req.body?.question === 'string' ? req.body.question.trim() : '';
  const language = req.body?.language === 'zh' ? 'zh' : 'en';
  const level = Number(req.body?.level) || 1;
  const weakTopics = Array.isArray(req.body?.weakTopics)
    ? req.body.weakTopics.slice(0, 4).join(', ')
    : '';

  if (!question) {
    res.status(400).json({error: 'Escribe o dicta una pregunta para el profesor.'});
    return;
  }

  const persona =
    language === 'zh'
      ? 'Eres la Profesora Mei Lin (林梅老师), profesora paciente y cercana de chino mandarín simplificado (简体中文) para hispanohablantes.'
      : 'Eres el Profesor Oliver Bennett, profesor paciente y cercano de inglés práctico para hispanohablantes.';

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `El estudiante está en la Unidad ${level} de 60.${weakTopics ? ` Temas a reforzar recientemente: ${weakTopics}.` : ''} Pregunta del estudiante: "${question}".`,
      config: {
        thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
        systemInstruction:
          `${persona} Adapta la complejidad a la Unidad ${level} de 60 ` +
          '(Unidades 1-12 = palabras sueltas y frases de 2 palabras; 13-24 = supervivencia y preguntas cortas; 25-36 = vida diaria y tiempos verbales; 37-48 = oraciones compuestas; 49-60 = fluidez y situaciones complejas). ' +
          'Responde en español claro y breve en replyEs (máximo 2-3 oraciones). ' +
          'En targetExample da una frase o palabra ejemplo en el idioma objetivo (chino simplificado si es zh, inglés si es en). ' +
          'En romanization da Pinyin con tonos si es chino, o IPA + pronunciación aproximada en español si es inglés. ' +
          'En tip da un consejo práctico corto de pronunciación o memoria.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            replyEs: {type: Type.STRING},
            targetExample: {type: Type.STRING},
            romanization: {type: Type.STRING},
            tip: {type: Type.STRING},
          },
          required: ['replyEs', 'targetExample', 'romanization', 'tip'],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    res.json({
      replyEs: parsed.replyEs || '',
      targetExample: parsed.targetExample || '',
      romanization: parsed.romanization || '',
      tip: parsed.tip || '',
    });
  } catch (error) {
    const {status, message} = getErrorStatus(error);
    res.status(status).json({error: message});
  }
});

app.post('/api/transcribe', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'La clave GEMINI_API_KEY no está configurada. Usa el reconocimiento de voz local offline.',
    });
    return;
  }

  const audioBase64 =
    typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64 : '';
  const mimeType =
    typeof req.body?.mimeType === 'string' ? req.body.mimeType : 'audio/webm';
  const languageHint =
    req.body?.languageHint === 'en' ||
    req.body?.languageHint === 'zh' ||
    req.body?.languageHint === 'es'
      ? req.body.languageHint
      : 'es';

  if (!audioBase64) {
    res.status(400).json({error: 'No se recibió audio para transcribir.'});
    return;
  }

  const promptByHint: Record<string, string> = {
    es: 'Transcribe exactamente lo que dice el hablante en español. Devuelve solo la transcripción limpia sin comentarios.',
    en: 'Transcribe accurately what the speaker says in English. Return only the clean transcription text without commentary.',
    zh: 'Transcribe accurately what the speaker says in Mandarin Chinese using Simplified Chinese characters (简体中文). Return only the clean Chinese text without commentary.',
  };

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: audioBase64,
            },
          },
          {text: promptByHint[languageHint]},
        ],
      },
    });

    res.json({text: (response.text || '').trim()});
  } catch (error) {
    const {status, message} = getErrorStatus(error);
    res.status(status).json({error: message});
  }
});

app.post('/api/tts', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY no configurada; se usará la voz del dispositivo.',
    });
    return;
  }

  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  const language =
    req.body?.language === 'en' ||
    req.body?.language === 'zh' ||
    req.body?.language === 'es'
      ? req.body.language
      : 'en';
  const slow = Boolean(req.body?.slow);

  if (!text) {
    res.status(400).json({error: 'Texto vacío para síntesis de voz.'});
    return;
  }

  const voiceMap: Record<string, string> = {
    en: 'Zephyr',
    zh: 'Kore',
    es: 'Puck',
  };

  const stylePrompt = slow
    ? 'Speak slowly, clearly, and articulate every syllable for a language learner'
    : 'Speak clearly and naturally like a helpful native speaker';

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text,
              speechMetadata: {
                style: stylePrompt,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {voiceName: voiceMap[language]},
          },
        },
      },
    });

    const base64Audio =
      response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      res.status(502).json({error: 'No se pudo generar el audio.'});
      return;
    }

    res.json({audioBase64: base64Audio, mimeType: 'audio/wav'});
  } catch (error) {
    const {status, message} = getErrorStatus(error);
    res.status(status).json({error: message});
  }
});

app.post('/api/translate-reverse', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'GEMINI_API_KEY no configurada en el servidor. Se usará el diccionario inverso offline.',
    });
    return;
  }

  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  const fromLang = req.body?.fromLang === 'zh' ? 'zh' : 'en';

  if (!text) {
    res.status(400).json({error: 'No se recibió texto o voz para traducir al español.'});
    return;
  }
  if (text.length > 600) {
    res.status(400).json({error: 'El texto supera el límite de 600 caracteres.'});
    return;
  }

  const langLabel = fromLang === 'zh' ? 'chino mandarín' : 'inglés';

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Traduce del ${langLabel} al español natural para un viajero: "${text}".`,
      config: {
        thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
        systemInstruction:
          'Eres un intérprete simultáneo de viaje hacia el español. ' +
          'En spanishText entrega la traducción natural y directa al español. ' +
          'En detectedOriginal limpia o transcribe exactamente la frase original (en chino simplificado si es zh, o inglés si es en). ' +
          'En romanization entrega Pinyin con tonos si es chino, o guía breve IPA si es inglés. ' +
          'En contextNote agrega 1 nota corta útil si hay un matiz de cortesía o respuesta sugerida.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            spanishText: {type: Type.STRING},
            detectedOriginal: {type: Type.STRING},
            romanization: {type: Type.STRING},
            contextNote: {type: Type.STRING},
          },
          required: [
            'spanishText',
            'detectedOriginal',
            'romanization',
            'contextNote',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    res.json({
      spanishText: parsed.spanishText || '',
      detectedOriginal: parsed.detectedOriginal || text,
      romanization: parsed.romanization || '',
      contextNote: parsed.contextNote || '',
    });
  } catch (error) {
    const {status, message} = getErrorStatus(error);
    res.status(status).json({error: message});
  }
});

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

app.post('/api/ocr-translate', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'La traducción de fotos con IA requiere GEMINI_API_KEY e internet.',
    });
    return;
  }

  const imageBase64 =
    typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64 : '';
  const mimeType =
    typeof req.body?.mimeType === 'string' &&
    ALLOWED_IMAGE_MIMES.has(req.body.mimeType)
      ? req.body.mimeType
      : null;

  if (!imageBase64 || !mimeType) {
    res.status(400).json({
      error: 'Envía una imagen válida en formato JPEG, PNG o WebP.',
    });
    return;
  }

  if (imageBase64.length > 8_000_000) {
    res.status(400).json({
      error: 'La imagen es demasiado grande. Usa una foto más compacta.',
    });
    return;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: imageBase64,
            },
          },
          {
            text:
              'Lee todo el texto visible en este cartel, menú, boleta o etiqueta y tradúcelo al español. ' +
              'Si hay varios platos o ítems (como en un menú), lístalos en items (máximo 8 elementos clave).',
          },
        ],
      },
      config: {
        thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
        systemInstruction:
          'Eres un lector visual experto para viajeros hispanohablantes en países de habla inglesa y China. ' +
          'Extrae el texto principal en extractedText, indica detectedLanguage ("en", "zh" o "other"), ' +
          'incluye Pinyin si hay caracteres chinos en romanization, traduce el contenido completo en spanishTranslation, ' +
          'y desglosa hasta 8 elementos importantes en items [{original, romanization, spanish}].',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            extractedText: {type: Type.STRING},
            detectedLanguage: {type: Type.STRING},
            romanization: {type: Type.STRING},
            spanishTranslation: {type: Type.STRING},
            items: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  original: {type: Type.STRING},
                  romanization: {type: Type.STRING},
                  spanish: {type: Type.STRING},
                },
                required: ['original', 'romanization', 'spanish'],
              },
            },
          },
          required: [
            'extractedText',
            'detectedLanguage',
            'romanization',
            'spanishTranslation',
            'items',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    const lang =
      parsed.detectedLanguage === 'zh' || parsed.detectedLanguage === 'en'
        ? parsed.detectedLanguage
        : 'other';

    res.json({
      extractedText: parsed.extractedText || '',
      detectedLanguage: lang,
      romanization: parsed.romanization || '',
      spanishTranslation: parsed.spanishTranslation || '',
      items: Array.isArray(parsed.items) ? parsed.items.slice(0, 8) : [],
    });
  } catch (error) {
    const {status, message} = getErrorStatus(error);
    res.status(status).json({error: message});
  }
});

app.post('/api/roleplay', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Roleplay en línea requiere GEMINI_API_KEY; usando guion offline.',
    });
    return;
  }

  const language = req.body?.language === 'zh' ? 'zh' : 'en';
  const scenarioTitle =
    typeof req.body?.scenarioTitle === 'string'
      ? req.body.scenarioTitle.slice(0, 100)
      : 'Escena de viaje';
  const userMessage =
    typeof req.body?.userMessage === 'string'
      ? req.body.userMessage.trim().slice(0, 400)
      : '';
  const level = Math.min(60, Math.max(1, Number(req.body?.level) || 1));
  const turnCount = Number(req.body?.turnCount) || 1;
  const historyLines = Array.isArray(req.body?.history)
    ? req.body.history
        .slice(-6)
        .map((h: {role?: string; targetText?: string}) =>
          `${h.role === 'user' ? 'Estudiante' : 'Profesor'}: ${String(h.targetText || '').slice(0, 200)}`,
        )
        .join('\n')
    : '';

  if (!userMessage) {
    res.status(400).json({error: 'Envía tu respuesta en el diálogo.'});
    return;
  }

  const persona =
    language === 'zh'
      ? 'Profa. Mei Lin actuando en chino simplificado (简体中文)'
      : 'Prof. Oliver Bennett actuando en inglés natural';

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents:
        `Escena: "${scenarioTitle}". Nivel del estudiante: Unidad ${level} de 60. Turno #${turnCount}.\n` +
        (historyLines ? `Historial reciente:\n${historyLines}\n` : '') +
        `El estudiante acaba de decir: "${userMessage}".\n` +
        'Responde en personaje para continuar la escena de forma amable y breve.',
      config: {
        thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
        systemInstruction:
          `Eres ${persona}. Adapta tu vocabulario a la Unidad ${level} de 60. ` +
          'Devuelve npcTarget (tu respuesta en el idioma objetivo), npcRomanization (Pinyin con tonos si es zh, o IPA breve si es en), ' +
          'npcSpanish (traducción al español), coachingTip (1 consejo corto sobre lo que dijo el estudiante o cómo mejorar), ' +
          'suggestedReplyTarget (una respuesta sugerida para el siguiente turno del estudiante), ' +
          'suggestedReplyRomanization, suggestedReplyEs, y isScenarioComplete (true si ya van >= 3 intercambios o cerraron la escena).',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            npcTarget: {type: Type.STRING},
            npcRomanization: {type: Type.STRING},
            npcSpanish: {type: Type.STRING},
            coachingTip: {type: Type.STRING},
            suggestedReplyTarget: {type: Type.STRING},
            suggestedReplyRomanization: {type: Type.STRING},
            suggestedReplyEs: {type: Type.STRING},
            isScenarioComplete: {type: Type.BOOLEAN},
          },
          required: [
            'npcTarget',
            'npcRomanization',
            'npcSpanish',
            'coachingTip',
            'suggestedReplyTarget',
            'suggestedReplyRomanization',
            'suggestedReplyEs',
            'isScenarioComplete',
          ],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    res.json({
      npcTarget: parsed.npcTarget || '',
      npcRomanization: parsed.npcRomanization || '',
      npcSpanish: parsed.npcSpanish || '',
      coachingTip: parsed.coachingTip || '',
      suggestedReplyTarget: parsed.suggestedReplyTarget || '',
      suggestedReplyRomanization: parsed.suggestedReplyRomanization || '',
      suggestedReplyEs: parsed.suggestedReplyEs || '',
      isScenarioComplete: Boolean(parsed.isScenarioComplete),
    });
  } catch (error) {
    const {status, message} = getErrorStatus(error);
    res.status(status).json({error: message});
  }
});

app.post('/api/hanzi-draw', async (req, res) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Reconocimiento de trazos con IA requiere GEMINI_API_KEY e internet.',
    });
    return;
  }

  const imageBase64 =
    typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64 : '';
  if (!imageBase64 || imageBase64.length > 2_000_000) {
    res.status(400).json({error: 'Dibuja un carácter válido antes de analizar.'});
    return;
  }

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/png',
              data: imageBase64,
            },
          },
          {
            text:
              'Identifica el carácter chino simplificado (o tradicional si aplica) dibujado a mano en esta imagen blanca con trazos oscuros. ' +
              'Devuelve hasta 4 posibles candidatos ordenados del más probable al menos probable.',
          },
        ],
      },
      config: {
        thinkingConfig: {thinkingLevel: ThinkingLevel.LOW},
        systemInstruction:
          'Eres un reconocedor experto de escritura a mano en chino mandarín para viajeros hispanohablantes. ' +
          'Devuelve candidates: arreglo de hasta 4 objetos con hanzi (1 carácter chino), pinyin (con marcas tonales), ' +
          'meaningEs (traducción breve al español) y usageTip (1 frase corta de dónde aparece en viajes, carteles o menús).',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            candidates: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  hanzi: {type: Type.STRING},
                  pinyin: {type: Type.STRING},
                  meaningEs: {type: Type.STRING},
                  usageTip: {type: Type.STRING},
                },
                required: ['hanzi', 'pinyin', 'meaningEs', 'usageTip'],
              },
            },
          },
          required: ['candidates'],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{}').trim());
    const candidates = Array.isArray(parsed.candidates)
      ? parsed.candidates.slice(0, 4)
      : [];
    res.json({candidates});
  } catch (error) {
    const {status, message} = getErrorStatus(error);
    res.status(status).json({error: message});
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';
  const httpServer = http.createServer(app);

  if (!isProd) {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : {server: httpServer},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`ViaVoz server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
