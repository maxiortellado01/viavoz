import {useCallback, useEffect, useRef, useState} from 'react';
import {apiUrl, hasOnlineAiBackend} from '../services/apiConfig';
import {
  hasNativeAndroidSpeechRecognition,
  recognizeWithNativeAndroid,
  stopNativeAndroidRecognition,
} from '../services/nativeSpeechBridge';
import {
  isOfflineAiPackReady,
  transcribeAudioOffline,
} from '../services/offlinePackManager';
import {
  createBrowserRecognition,
  type SpeechRecognitionLike,
} from '../services/speechService';

interface UseVoiceCaptureOptions {
  language: 'es' | 'en' | 'zh';
  preferOffline: boolean;
  onResult: (transcript: string) => void;
}

export function useVoiceCapture({
  language,
  preferOffline,
  onResult,
}: UseVoiceCaptureOptions) {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const nativeActiveRef = useRef(false);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const latestTranscriptRef = useRef('');

  const cleanup = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    mediaRecorderRef.current = null;
    recognitionRef.current = null;
    nativeActiveRef.current = false;
    setIsRecording(false);
    setElapsedSec(0);
  }, []);

  useEffect(() => {
    return () => {
      cleanup();
    };
  }, [cleanup]);

  const runBrowserRecognition = useCallback((): boolean => {
    const rec = createBrowserRecognition(language);
    if (!rec) return false;

    latestTranscriptRef.current = '';
    recognitionRef.current = rec;
    setIsRecording(true);
    setError(null);
    setElapsedSec(0);

    timerRef.current = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);

    rec.onresult = (event) => {
      let text = '';
      for (let i = 0; i < event.results.length; i++) {
        text += event.results[i][0]?.transcript || '';
      }
      latestTranscriptRef.current = text.trim();
      if (latestTranscriptRef.current) {
        onResult(latestTranscriptRef.current);
      }
    };

    rec.onerror = (ev) => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
        setError('Permiso de micrófono denegado. Actívalo o escribe tu frase.');
      } else if (ev.error !== 'aborted') {
        setError(
          'El reconocimiento sin red del navegador no respondió. Descarga el Paquete Offline de Voz en la pestaña Offline para dictar 100% sin internet.',
        );
      }
      cleanup();
    };

    rec.onend = () => {
      cleanup();
    };

    try {
      rec.start();
      return true;
    } catch {
      cleanup();
      return false;
    }
  }, [cleanup, language, onResult]);

  const stop = useCallback(() => {
    if (nativeActiveRef.current) {
      void stopNativeAndroidRecognition();
      cleanup();
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      cleanup();
      return;
    }

    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== 'inactive'
    ) {
      mediaRecorderRef.current.stop();
    }
  }, [cleanup]);

  const start = useCallback(async () => {
    setError(null);

    if (isRecording || isProcessing) {
      stop();
      return;
    }

    const offlinePackReady = isOfflineAiPackReady();

    // When running inside Capacitor Android APK and offline (or without WebView media recording),
    // prefer native Android SpeechRecognition directly first.
    if (
      hasNativeAndroidSpeechRecognition() &&
      (preferOffline || typeof MediaRecorder === 'undefined')
    ) {
      nativeActiveRef.current = true;
      setIsRecording(true);
      setElapsedSec(0);
      timerRef.current = window.setInterval(() => {
        setElapsedSec((s) => s + 1);
      }, 1000);
      const nativeText = await recognizeWithNativeAndroid(language);
      cleanup();
      if (nativeText) {
        onResult(nativeText);
        return;
      }
      if (!offlinePackReady) {
        const started = runBrowserRecognition();
        if (!started) {
          setError(
            'No se captó voz en el micrófono nativo de Android. Intenta hablar más cerca o escribe tu frase.',
          );
        }
        return;
      }
    }

    // If offline and the local Whisper voice pack is NOT downloaded yet,
    // try native browser SpeechRecognition first.
    if (preferOffline && !offlinePackReady) {
      const started = runBrowserRecognition();
      if (!started) {
        setError(
          'Para traducir voz sin internet, descarga el Paquete Offline (Voz + Texto) en la pestaña Offline o escribe la frase.',
        );
      }
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      const started = runBrowserRecognition();
      if (!started) {
        setError(
          'Este dispositivo no admite grabación de micrófono en el navegador.',
        );
      }
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      streamRef.current = stream;

      const preferredMime = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';

      const recorder = preferredMime
        ? new MediaRecorder(stream, {mimeType: preferredMime})
        : new MediaRecorder(stream);

      chunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        const mimeType = recorder.mimeType || preferredMime || 'audio/webm';
        const blob = new Blob(chunksRef.current, {type: mimeType});
        cleanup();

        if (blob.size < 400) {
          return;
        }

        setIsProcessing(true);
        try {
          if ((preferOffline || !hasOnlineAiBackend()) && offlinePackReady) {
            const text = await transcribeAudioOffline(blob, language);
            if (text) {
              onResult(text);
            } else {
              setError('No se detectó voz clara. Intenta hablar más cerca.');
            }
            return;
          }

          if (!hasOnlineAiBackend()) {
            throw new Error(
              'En el APK, configura la URL del servidor IA o descarga el Paquete Offline en APK / Offline.',
            );
          }

          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const result = String(reader.result || '');
              const comma = result.indexOf(',');
              resolve(comma >= 0 ? result.slice(comma + 1) : result);
            };
            reader.onerror = () => reject(reader.error);
            reader.readAsDataURL(blob);
          });

          const res = await fetch(apiUrl('/api/transcribe'), {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({
              audioBase64: base64,
              mimeType: mimeType.split(';')[0],
              languageHint: language,
            }),
          });

          if (!res.ok) {
            if (
              (res.status === 404 || res.status === 503) &&
              isOfflineAiPackReady()
            ) {
              const offlineText = await transcribeAudioOffline(blob, language);
              if (offlineText) {
                onResult(offlineText);
              } else {
                setError('No se detectó voz clara. Intenta hablar más cerca.');
              }
              return;
            }
            const payload = (await res.json().catch(() => ({}))) as {
              error?: string;
            };
            throw new Error(
              payload.error || 'No se pudo transcribir el audio.',
            );
          }

          const data = (await res.json()) as {text?: string};
          const clean = (data.text || '').trim();
          if (clean) {
            onResult(clean);
          } else {
            setError('No se escuchó voz clara. Intenta hablar más cerca.');
          }
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : 'Error al transcribir el audio.',
          );
        } finally {
          setIsProcessing(false);
        }
      };

      recorder.start();
      setIsRecording(true);
      setElapsedSec(0);
      timerRef.current = window.setInterval(() => {
        setElapsedSec((s) => s + 1);
      }, 1000);
    } catch {
      const started = runBrowserRecognition();
      if (!started) {
        setError(
          'Permiso de micrófono denegado o no disponible. Puedes escribir tu frase directamente.',
        );
      }
    }
  }, [
    cleanup,
    isProcessing,
    isRecording,
    language,
    onResult,
    preferOffline,
    runBrowserRecognition,
    stop,
  ]);

  return {
    isRecording,
    isProcessing,
    elapsedSec,
    error,
    clearError: () => setError(null),
    start,
    stop,
  };
}
