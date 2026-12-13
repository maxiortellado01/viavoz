import {env, pipeline} from '@huggingface/transformers';
import {pinyin} from 'pinyin-pro';

function resolveOrtBaseUrl(): string {
  const base = import.meta.env.BASE_URL || '/';
  if (base.startsWith('/')) {
    return new URL(`${base}ort/`, self.location.origin).toString();
  }
  const workerUrl = new URL(self.location.href);
  const rootPath = workerUrl.pathname.includes('/assets/')
    ? workerUrl.pathname.replace(/\/assets\/.*$/, '/')
    : '/';
  return new URL(`${rootPath}ort/`, self.location.origin).toString();
}

function configureOnnxWasm(ortBaseUrl?: string) {
  const ortBase = (ortBaseUrl || resolveOrtBaseUrl()).replace(/\/?$/, '/');
  if (env.backends?.onnx?.wasm) {
    env.backends.onnx.wasm.wasmPaths = {
      mjs: `${ortBase}ort-wasm-simd-threaded.asyncify.mjs`,
      wasm: `${ortBase}ort-wasm-simd-threaded.asyncify.wasm`,
    };
    env.backends.onnx.wasm.numThreads = 1;
  }
}

env.allowLocalModels = false;
env.useBrowserCache = true;
configureOnnxWasm();

type AsrPipeline = (
  audio: Float32Array,
  options?: {language?: string; task?: string},
) => Promise<{text: string}>;

type TranslationPipeline = (
  text: string,
) => Promise<Array<{translation_text: string}>>;

let asrInstance: AsrPipeline | null = null;
let esEnInstance: TranslationPipeline | null = null;
let enZhInstance: TranslationPipeline | null = null;

interface ProgressPayload {
  status?: string;
  file?: string;
  progress?: number;
  loaded?: number;
  total?: number;
}

function postProgress(
  requestId: string,
  stage: 'voice' | 'es-en' | 'en-zh',
  info: ProgressPayload,
) {
  self.postMessage({
    type: 'PROGRESS',
    requestId,
    stage,
    file: info.file || '',
    progress: typeof info.progress === 'number' ? info.progress : 0,
    status: info.status || '',
  });
}

async function ensureVoiceModel(requestId: string, allowRemote: boolean) {
  env.allowRemoteModels = allowRemote;
  if (!asrInstance) {
    const loaded = await pipeline(
      'automatic-speech-recognition',
      'Xenova/whisper-tiny',
      {
        dtype: 'q8',
        device: 'wasm',
        progress_callback: (info: ProgressPayload) =>
          postProgress(requestId, 'voice', info),
      },
    );
    asrInstance = loaded as unknown as AsrPipeline;
  }
  return asrInstance;
}

async function ensureEsEnModel(requestId: string, allowRemote: boolean) {
  env.allowRemoteModels = allowRemote;
  if (!esEnInstance) {
    const loaded = await pipeline('translation', 'Xenova/opus-mt-es-en', {
      dtype: 'q8',
      device: 'wasm',
      progress_callback: (info: ProgressPayload) =>
        postProgress(requestId, 'es-en', info),
    });
    esEnInstance = loaded as unknown as TranslationPipeline;
  }
  return esEnInstance;
}

async function ensureEnZhModel(requestId: string, allowRemote: boolean) {
  env.allowRemoteModels = allowRemote;
  if (!enZhInstance) {
    const loaded = await pipeline('translation', 'Xenova/opus-mt-en-zh', {
      dtype: 'q8',
      device: 'wasm',
      progress_callback: (info: ProgressPayload) =>
        postProgress(requestId, 'en-zh', info),
    });
    enZhInstance = loaded as unknown as TranslationPipeline;
  }
  return enZhInstance;
}

self.onmessage = async (event: MessageEvent) => {
  const {type, requestId, payload} = event.data as {
    type: string;
    requestId: string;
    payload?: Record<string, unknown>;
  };

  if (typeof payload?.ortBaseUrl === 'string' && payload.ortBaseUrl) {
    configureOnnxWasm(payload.ortBaseUrl);
  }

  try {
    if (type === 'DOWNLOAD_ALL') {
      await ensureVoiceModel(requestId, true);
      self.postMessage({type: 'STAGE_DONE', requestId, stage: 'voice'});

      await ensureEsEnModel(requestId, true);
      self.postMessage({type: 'STAGE_DONE', requestId, stage: 'es-en'});

      await ensureEnZhModel(requestId, true);
      self.postMessage({type: 'STAGE_DONE', requestId, stage: 'en-zh'});

      self.postMessage({type: 'RESULT', requestId, result: {ok: true}});
      return;
    }

    if (type === 'TRANSCRIBE_AUDIO') {
      const audio = payload?.audio as Float32Array;
      const language =
        payload?.language === 'en'
          ? 'english'
          : payload?.language === 'zh'
            ? 'chinese'
            : 'spanish';
      const allowRemote = Boolean(payload?.allowRemote);

      const asr = await ensureVoiceModel(requestId, allowRemote);
      const out = await asr(audio, {
        language,
        task: 'transcribe',
      });

      self.postMessage({
        type: 'RESULT',
        requestId,
        result: {text: (out?.text || '').trim()},
      });
      return;
    }

    if (type === 'TRANSLATE_TEXT') {
      const text = String(payload?.text || '').trim();
      const target = String(payload?.target || 'both');
      const allowRemote = Boolean(payload?.allowRemote);

      const esEn = await ensureEsEnModel(requestId, allowRemote);
      const enRes = await esEn(text);
      const englishText = (enRes?.[0]?.translation_text || '').trim();

      let chineseSimplified = '';
      let chinesePinyin = '';

      if (target === 'zh' || target === 'both') {
        const enZh = await ensureEnZhModel(requestId, allowRemote);
        const zhRes = await enZh(englishText || text);
        chineseSimplified = (zhRes?.[0]?.translation_text || '').trim();
        if (chineseSimplified) {
          chinesePinyin = pinyin(chineseSimplified, {toneType: 'symbol'});
        }
      }

      self.postMessage({
        type: 'RESULT',
        requestId,
        result: {
          englishText,
          chineseSimplified,
          chinesePinyin,
        },
      });
      return;
    }
  } catch (error) {
    self.postMessage({
      type: 'ERROR',
      requestId,
      error:
        error instanceof Error
          ? error.message
          : 'Error ejecutando el paquete offline local.',
    });
  }
};
