import {
  Camera,
  Image as ImageIcon,
  Loader2,
  Volume2,
  WifiOff,
  X,
} from 'lucide-react';
import React, {useRef, useState} from 'react';
import {apiUrl, hasOnlineAiBackend} from '../services/apiConfig';
import {
  runOfflineImageOcr,
  type OfflineOcrLang,
} from '../services/offlineOcrService';
import {speakText} from '../services/speechService';
import type {OcrTranslationResult} from '../types';

interface CameraOcrModalProps {
  isOnline: boolean;
  forceOffline: boolean;
  onClose: () => void;
}

async function compressImageToJpegBase64(file: File): Promise<{
  base64: string;
  previewUrl: string;
}> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Archivo de imagen inválido.'));
    el.src = dataUrl;
  });

  const maxSide = 1280;
  let {width, height} = img;
  if (width > maxSide || height > maxSide) {
    if (width >= height) {
      height = Math.round((height * maxSide) / width);
      width = maxSide;
    } else {
      width = Math.round((width * maxSide) / height);
      height = maxSide;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo procesar la foto.');
  }
  ctx.drawImage(img, 0, 0, width, height);
  const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.82);
  const base64 = compressedDataUrl.split(',')[1] || '';
  return {base64, previewUrl: compressedDataUrl};
}

export const CameraOcrModal: React.FC<CameraOcrModalProps> = ({
  isOnline,
  forceOffline,
  onClose,
}) => {
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [offlineOcrLang, setOfflineOcrLang] = useState<OfflineOcrLang>('eng');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [offlineStatus, setOfflineStatus] = useState<{
    pct: number;
    label: string;
  } | null>(null);
  const [usedOfflineEngine, setUsedOfflineEngine] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<OcrTranslationResult | null>(null);

  const effectiveOffline = !isOnline || forceOffline;

  const analyzeOffline = async (dataUrl: string, lang: OfflineOcrLang) => {
    setIsAnalyzing(true);
    setErrorMsg(null);
    setResult(null);
    setUsedOfflineEngine(true);
    try {
      const offlineRes = await runOfflineImageOcr(
        dataUrl,
        lang,
        (pct, label) => setOfflineStatus({pct, label}),
      );
      setResult(offlineRes);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo leer el cartel sin conexión.',
      );
    } finally {
      setIsAnalyzing(false);
      setOfflineStatus(null);
    }
  };

  const handleFileSelected = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setErrorMsg(null);
    setResult(null);
    setUsedOfflineEngine(false);

    try {
      const {base64, previewUrl: url} = await compressImageToJpegBase64(file);
      setPreviewUrl(url);

      if (effectiveOffline || !hasOnlineAiBackend()) {
        await analyzeOffline(url, offlineOcrLang);
        return;
      }

      setIsAnalyzing(true);
      const res = await fetch(apiUrl('/api/ocr-translate'), {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: 'image/jpeg',
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        // Fallback seamlessly to local offline OCR when API is temporarily unavailable
        if (res.status >= 500 || res.status === 503) {
          await analyzeOffline(url, offlineOcrLang);
          return;
        }
        setErrorMsg(
          (data as {error?: string})?.error ||
            'No se pudo leer el texto de la imagen.',
        );
        return;
      }

      setResult(data as OcrTranslationResult);
    } catch {
      if (previewUrl) {
        await analyzeOffline(previewUrl, offlineOcrLang);
      } else {
        setErrorMsg('No se pudo analizar la foto en este momento.');
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Traductor de carteles y menús por foto"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Traducir Cartel, Menú o Etiqueta
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              Saca una foto en inglés o chino y obtén la traducción al español
              (con respaldo OCR local sin internet).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Offline OCR language selector */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 p-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
            <WifiOff className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            Idioma si escaneas sin red:
          </span>
          <div className="inline-flex rounded-xl bg-slate-200/70 dark:bg-slate-800 p-0.5">
            <button
              type="button"
              onClick={() => setOfflineOcrLang('eng')}
              className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors ${
                offlineOcrLang === 'eng'
                  ? 'bg-white dark:bg-slate-950 text-[#1D4ED8] dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Inglés (Rápido)
            </button>
            <button
              type="button"
              onClick={() => setOfflineOcrLang('chi_sim')}
              className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors ${
                offlineOcrLang === 'chi_sim'
                  ? 'bg-white dark:bg-slate-950 text-[#B91C1C] dark:text-red-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Chino 简体
            </button>
          </div>
        </div>

        {/* Hidden native camera & gallery file inputs */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={(e) => void handleFileSelected(e)}
          className="hidden"
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => void handleFileSelected(e)}
          className="hidden"
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            disabled={isAnalyzing}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#1D4ED8] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50"
          >
            <Camera className="h-5 w-5" />
            Sacar foto con cámara
          </button>

          <button
            type="button"
            onClick={() => galleryInputRef.current?.click()}
            disabled={isAnalyzing}
            className="min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-800 px-4 py-3 text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50"
          >
            <ImageIcon className="h-5 w-5" />
            Elegir de la galería
          </button>
        </div>

        {previewUrl && (
          <div className="space-y-2">
            <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950">
              <img
                src={previewUrl}
                alt="Vista previa del cartel o menú"
                className="max-h-56 w-full object-contain"
              />
            </div>

            {!isAnalyzing && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => void analyzeOffline(previewUrl, offlineOcrLang)}
                  className="min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Re-escanear local en {offlineOcrLang === 'chi_sim' ? 'Chino' : 'Inglés'}
                </button>
              </div>
            )}
          </div>
        )}

        {isAnalyzing && (
          <div className="rounded-2xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 p-4 space-y-2">
            <div className="flex items-center justify-center gap-2 text-sm font-semibold text-[#1D4ED8] dark:text-blue-400">
              <Loader2 className="h-5 w-5 animate-spin" />
              {offlineStatus
                ? `${offlineStatus.label} (${offlineStatus.pct}%)`
                : 'Leyendo texto y traduciendo al español...'}
            </div>
            {offlineStatus && (
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full bg-[#1D4ED8] transition-all"
                  style={{width: `${offlineStatus.pct}%`}}
                />
              </div>
            )}
          </div>
        )}

        {errorMsg && (
          <p className="rounded-2xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 p-3.5 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
            {errorMsg}
          </p>
        )}

        {result && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#047857] dark:text-emerald-400">
                  {usedOfflineEngine
                    ? 'Traducción OCR offline (en tu dispositivo)'
                    : 'Traducción al español'}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    void speakText(result.spanishTranslation, 'es', {
                      slow: false,
                      useOnlineTTS: !effectiveOffline,
                    })
                  }
                  className="min-h-[36px] inline-flex items-center gap-1 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Escuchar
                </button>
              </div>
              <p className="text-base sm:text-lg font-bold text-slate-900 dark:text-white whitespace-pre-line">
                {result.spanishTranslation}
              </p>
              {result.extractedText && (
                <p className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 whitespace-pre-line">
                  Original detectado: {result.extractedText}
                </p>
              )}
              {result.romanization && (
                <p className="text-xs font-medium text-[#B91C1C] dark:text-red-400">
                  {result.romanization}
                </p>
              )}
            </div>

            {result.items.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  Desglose del menú o cartel
                </h3>
                <ul className="divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4">
                  {result.items.map((item, idx) => (
                    <li
                      key={`${item.original}-${idx}`}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-white">
                          {item.spanish}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {item.original}
                          {item.romanization ? ` · ${item.romanization}` : ''}
                        </p>
                      </div>
                      {result.detectedLanguage !== 'other' && (
                        <button
                          type="button"
                          onClick={() =>
                            void speakText(
                              item.original,
                              result.detectedLanguage === 'zh' ? 'zh' : 'en',
                              {slow: false, useOnlineTTS: !effectiveOffline},
                            )
                          }
                          aria-label={`Escuchar ${item.original}`}
                          className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 shrink-0"
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
