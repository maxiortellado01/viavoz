import OfflineAiWorker from '../workers/offlineAi.worker.ts?worker';

export interface OfflinePackState {
  voiceReady: boolean;
  esEnReady: boolean;
  enZhReady: boolean;
  isDownloading: boolean;
  progressPct: number;
  progressLabel: string;
  downloadedAt: number | null;
  error: string | null;
}

export interface DeviceVoiceStatus {
  enReady: boolean;
  zhReady: boolean;
  esReady: boolean;
  enVoiceName: string | null;
  zhVoiceName: string | null;
}

const STORAGE_KEY = 'viavoz-offline-pack-v1';

let workerInstance: Worker | null = null;
const pendingRequests = new Map<
  string,
  {
    resolve: (val: unknown) => void;
    reject: (err: Error) => void;
    onProgress?: (stage: string, progress: number, file: string) => void;
  }
>();

function getWorker(): Worker {
  if (!workerInstance) {
    workerInstance = new OfflineAiWorker();
    workerInstance.onmessage = (event: MessageEvent) => {
      const {type, requestId, stage, file, progress, result, error} =
        event.data as {
          type: string;
          requestId: string;
          stage?: string;
          file?: string;
          progress?: number;
          result?: unknown;
          error?: string;
        };

      const entry = pendingRequests.get(requestId);
      if (!entry) return;

      if (type === 'PROGRESS') {
        entry.onProgress?.(stage || '', progress || 0, file || '');
        return;
      }

      if (type === 'STAGE_DONE') {
        if (stage === 'voice') saveFlags({voiceReady: true});
        if (stage === 'es-en') saveFlags({esEnReady: true});
        if (stage === 'en-zh') saveFlags({enZhReady: true});
        return;
      }

      if (type === 'RESULT') {
        pendingRequests.delete(requestId);
        entry.resolve(result);
        return;
      }

      if (type === 'ERROR') {
        pendingRequests.delete(requestId);
        entry.reject(new Error(error || 'Error en el paquete offline.'));
      }
    };
  }
  return workerInstance;
}

function getOrtBaseUrl(): string {
  if (typeof window === 'undefined') return '/ort/';
  return new URL(`${import.meta.env.BASE_URL}ort/`, window.location.href).toString();
}

function callWorker<T>(
  type: string,
  payload?: Record<string, unknown>,
  onProgress?: (stage: string, progress: number, file: string) => void,
): Promise<T> {
  const requestId = `req-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const worker = getWorker();
  return new Promise<T>((resolve, reject) => {
    pendingRequests.set(requestId, {
      resolve: resolve as (v: unknown) => void,
      reject,
      onProgress,
    });
    worker.postMessage({
      type,
      requestId,
      payload: {
        ...payload,
        ortBaseUrl: getOrtBaseUrl(),
      },
    });
  });
}

function loadFlags(): Partial<OfflinePackState> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<OfflinePackState>) : {};
  } catch {
    return {};
  }
}

function saveFlags(partial: Partial<OfflinePackState>): void {
  try {
    const prev = loadFlags();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({...prev, ...partial}));
  } catch {
    // ignore
  }
}

export function getInitialPackState(): OfflinePackState {
  const saved = loadFlags();
  return {
    voiceReady: Boolean(saved.voiceReady),
    esEnReady: Boolean(saved.esEnReady),
    enZhReady: Boolean(saved.enZhReady),
    isDownloading: false,
    progressPct:
      saved.voiceReady && saved.esEnReady && saved.enZhReady ? 100 : 0,
    progressLabel:
      saved.voiceReady && saved.esEnReady && saved.enZhReady
        ? 'Paquete completo descargado en este dispositivo'
        : 'Pendiente de descarga',
    downloadedAt: saved.downloadedAt || null,
    error: null,
  };
}

export function isOfflineAiPackReady(): boolean {
  const s = getInitialPackState();
  return s.voiceReady && s.esEnReady && s.enZhReady;
}

export async function downloadOfflinePack(
  onUpdate: (state: OfflinePackState) => void,
): Promise<OfflinePackState> {
  const stageBase: Record<string, number> = {
    voice: 0,
    'es-en': 34,
    'en-zh': 68,
  };
  const stageLabels: Record<string, string> = {
    voice: 'Descargando reconocimiento de voz (ES / EN / 中文)...',
    'es-en': 'Descargando traductor Español → Inglés...',
    'en-zh': 'Descargando traductor → Chino Simplificado...',
  };

  onUpdate({
    ...getInitialPackState(),
    isDownloading: true,
    progressPct: 2,
    progressLabel: 'Preparando motor WebAssembly para modo sin conexión...',
    error: null,
  });

  // Pre-warm ONNX WASM assets in cache so they remain available offline
  const ortBase = getOrtBaseUrl();
  try {
    await Promise.allSettled([
      fetch(`${ortBase}ort-wasm-simd-threaded.asyncify.mjs`),
      fetch(`${ortBase}ort-wasm-simd-threaded.asyncify.wasm`),
    ]);
  } catch {
    // ignore
  }

  try {
    await callWorker('DOWNLOAD_ALL', {}, (stage, progress) => {
      const base = stageBase[stage] ?? 0;
      const pct = Math.min(99, Math.round(base + (progress / 100) * 32));
      onUpdate({
        ...getInitialPackState(),
        isDownloading: true,
        progressPct: Math.max(3, pct),
        progressLabel: stageLabels[stage] || 'Descargando paquete offline...',
        error: null,
      });
    });

    const now = Date.now();
    saveFlags({
      voiceReady: true,
      esEnReady: true,
      enZhReady: true,
      downloadedAt: now,
    });

    const finalState: OfflinePackState = {
      voiceReady: true,
      esEnReady: true,
      enZhReady: true,
      isDownloading: false,
      progressPct: 100,
      progressLabel: 'Paquete completo descargado y listo sin internet',
      downloadedAt: now,
      error: null,
    };
    onUpdate(finalState);
    return finalState;
  } catch (err) {
    const failedState: OfflinePackState = {
      ...getInitialPackState(),
      isDownloading: false,
      error:
        err instanceof Error
          ? err.message
          : 'No se pudo completar la descarga. Verifica tu conexión e intenta de nuevo.',
    };
    onUpdate(failedState);
    return failedState;
  }
}

export async function clearOfflinePack(): Promise<OfflinePackState> {
  try {
    localStorage.removeItem(STORAGE_KEY);
    if (typeof caches !== 'undefined') {
      await caches.delete('transformers-cache');
      await caches.delete('huggingface-models-cache');
    }
  } catch {
    // ignore
  }
  return getInitialPackState();
}

export async function transcribeAudioOffline(
  audioBlob: Blob,
  language: 'es' | 'en' | 'zh',
): Promise<string> {
  const arrayBuffer = await audioBlob.arrayBuffer();
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext: typeof AudioContext})
      .webkitAudioContext;
  const ctx = new AudioCtx({sampleRate: 16000});
  try {
    const decoded = await ctx.decodeAudioData(arrayBuffer);
    const channel = decoded.getChannelData(0);
    const res = await callWorker<{text: string}>('TRANSCRIBE_AUDIO', {
      audio: channel,
      language,
      allowRemote: false,
    });
    return res.text;
  } finally {
    await ctx.close().catch(() => undefined);
  }
}

export async function translateTextOfflineAI(
  text: string,
  target: 'en' | 'zh' | 'both',
): Promise<{
  englishText: string;
  chineseSimplified: string;
  chinesePinyin: string;
}> {
  return callWorker('TRANSLATE_TEXT', {
    text,
    target,
    allowRemote: false,
  });
}

export function getDeviceVoiceStatus(): DeviceVoiceStatus {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return {
      enReady: false,
      zhReady: false,
      esReady: false,
      enVoiceName: null,
      zhVoiceName: null,
    };
  }
  const voices = window.speechSynthesis.getVoices();
  const enVoice =
    voices.find((v) => v.lang.toLowerCase().startsWith('en-us')) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('en'));
  const zhVoice =
    voices.find((v) => v.lang.toLowerCase().startsWith('zh-cn')) ||
    voices.find((v) => v.lang.toLowerCase().startsWith('zh'));
  const esVoice = voices.find((v) => v.lang.toLowerCase().startsWith('es'));

  return {
    enReady: Boolean(enVoice),
    zhReady: Boolean(zhVoice),
    esReady: Boolean(esVoice),
    enVoiceName: enVoice?.name || null,
    zhVoiceName: zhVoice?.name || null,
  };
}
