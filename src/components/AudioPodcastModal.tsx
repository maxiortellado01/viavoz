import {
  Headphones,
  Pause,
  Play,
  Repeat,
  SkipBack,
  SkipForward,
  Turtle,
  X,
} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {OFFLINE_PHRASEBOOK} from '../data/offlinePhrasebook';
import {
  CHINESE_CURRICULUM,
  ENGLISH_CURRICULUM,
} from '../data/tutorCurriculum';
import {playTapFeedback} from '../services/feedbackService';
import {speakText, stopSpeaking} from '../services/speechService';
import type {LearningLang, TranslationResult} from '../types';

interface AudioPodcastModalProps {
  language: LearningLang;
  unlockedLevel: number;
  weakStepIds: string[];
  favoriteTranslations: TranslationResult[];
  isOnline: boolean;
  forceOffline: boolean;
  onClose: () => void;
}

interface AudioTrackItem {
  id: string;
  es: string;
  target: string;
  romanization: string;
}

type PlaylistSource = 'unlocked' | 'weak' | 'travel' | 'favorites';

export const AudioPodcastModal: React.FC<AudioPodcastModalProps> = ({
  language,
  unlockedLevel,
  weakStepIds,
  favoriteTranslations,
  isOnline,
  forceOffline,
  onClose,
}) => {
  const effectiveOffline = !isOnline || forceOffline;
  const curriculum =
    language === 'zh' ? CHINESE_CURRICULUM : ENGLISH_CURRICULUM;

  const [source, setSource] = useState<PlaylistSource>('unlocked');
  const [trackIdx, setTrackIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [phaseLabel, setPhaseLabel] = useState<string>('Listo para escuchar');
  const [pauseSec, setPauseSec] = useState<1.5 | 2.5>(1.5);
  const [repeatSlow, setRepeatSlow] = useState(true);
  const [loopPlaylist, setLoopPlaylist] = useState(true);

  const runIdRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const wakeLockRef = useRef<{release: () => Promise<void>} | null>(null);
  const mediaHandlersRef = useRef<{
    togglePlay: () => void;
    skip: (delta: number) => void;
    stop: () => void;
    playFromSafe: () => void;
  }>({
    togglePlay: () => {},
    skip: () => {},
    stop: () => {},
    playFromSafe: () => {},
  });

  const tracks = useMemo<AudioTrackItem[]>(() => {
    if (source === 'favorites' && favoriteTranslations.length > 0) {
      return favoriteTranslations
        .map((f) => ({
          id: f.id,
          es: f.sourceEs,
          target: language === 'zh' ? f.chineseSimplified : f.englishText,
          romanization:
            language === 'zh' ? f.chinesePinyin : f.englishPhonetic,
        }))
        .filter((t) => Boolean(t.target));
    }

    if (source === 'weak' && weakStepIds.length > 0) {
      const weakSet = new Set(weakStepIds);
      const list = curriculum
        .flatMap((u) => u.steps)
        .filter((s) => weakSet.has(s.id))
        .map((s) => ({
          id: s.id,
          es: s.es,
          target: s.target,
          romanization: s.romanization,
        }));
      if (list.length > 0) return list;
    }

    if (source === 'travel') {
      return OFFLINE_PHRASEBOOK.slice(0, 20).map((p) => ({
        id: p.id,
        es: p.es,
        target: language === 'zh' ? p.zh : p.en,
        romanization: language === 'zh' ? p.zhPinyin : p.enPhonetic,
      }));
    }

    const unlocked = curriculum
      .filter((u) => u.level <= unlockedLevel)
      .slice(-6)
      .flatMap((u) => u.steps);

    return unlocked.slice(-18).map((s) => ({
      id: s.id,
      es: s.es,
      target: s.target,
      romanization: s.romanization,
    }));
  }, [
    curriculum,
    favoriteTranslations,
    language,
    source,
    unlockedLevel,
    weakStepIds,
  ]);

  const safeIdx = tracks.length > 0 ? trackIdx % tracks.length : 0;
  const currentTrack = tracks[safeIdx] ?? null;

  const releaseWakeLock = () => {
    if (wakeLockRef.current) {
      void wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
  };

  const stopPlayback = () => {
    runIdRef.current += 1;
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    stopSpeaking();
    releaseWakeLock();
    setIsPlaying(false);
    setPhaseLabel('En pausa');
  };

  useEffect(() => {
    return () => {
      runIdRef.current += 1;
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      stopSpeaking();
      releaseWakeLock();
      if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
        try {
          navigator.mediaSession.playbackState = 'none';
          navigator.mediaSession.setActionHandler('play', null);
          navigator.mediaSession.setActionHandler('pause', null);
          navigator.mediaSession.setActionHandler('previoustrack', null);
          navigator.mediaSession.setActionHandler('nexttrack', null);
          navigator.mediaSession.setActionHandler('stop', null);
        } catch {
          // ignore mediaSession cleanup error
        }
      }
    };
  }, []);

  const waitMs = (ms: number, runId: number): Promise<boolean> =>
    new Promise((resolve) => {
      if (runIdRef.current !== runId) {
        resolve(false);
        return;
      }
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        resolve(runIdRef.current === runId);
      }, ms);
    });

  const playFromIndex = async (startIndex: number) => {
    if (tracks.length === 0) return;

    const myRunId = runIdRef.current + 1;
    runIdRef.current = myRunId;
    setIsPlaying(true);

    try {
      const nav = navigator as unknown as {
        wakeLock?: {
          request: (type: 'screen') => Promise<{release: () => Promise<void>}>;
        };
      };
      if (nav.wakeLock) {
        wakeLockRef.current = await nav.wakeLock.request('screen');
      }
    } catch {
      // wakeLock optional
    }

    let i = startIndex;
    while (runIdRef.current === myRunId) {
      const item = tracks[i];
      if (!item) break;
      setTrackIdx(i);

      setPhaseLabel('1. Escucha en Español...');
      await speakText(item.es, 'es', {
        slow: false,
        useOnlineTTS: !effectiveOffline,
      });
      if (runIdRef.current !== myRunId) break;

      setPhaseLabel('2. Tu turno mental...');
      const okPause = await waitMs(pauseSec * 1000, myRunId);
      if (!okPause) break;

      setPhaseLabel(
        `3. Pronunciación en ${language === 'zh' ? 'Chino' : 'Inglés'}`,
      );
      await speakText(item.target, language, {
        slow: false,
        useOnlineTTS: !effectiveOffline,
      });
      if (runIdRef.current !== myRunId) break;

      if (repeatSlow) {
        const okMid = await waitMs(550, myRunId);
        if (!okMid) break;
        setPhaseLabel('4. Repetición lenta (0.75x)');
        await speakText(item.target, language, {
          slow: true,
          useOnlineTTS: !effectiveOffline,
        });
        if (runIdRef.current !== myRunId) break;
      }

      const okEnd = await waitMs(900, myRunId);
      if (!okEnd) break;

      if (i + 1 < tracks.length) {
        i += 1;
      } else if (loopPlaylist) {
        i = 0;
      } else {
        setIsPlaying(false);
        setPhaseLabel('Lista completada');
        releaseWakeLock();
        break;
      }
    }
  };

  const handleTogglePlay = () => {
    playTapFeedback();
    if (isPlaying) {
      stopPlayback();
    } else {
      void playFromIndex(safeIdx);
    }
  };

  const handleSkip = (delta: number) => {
    if (tracks.length === 0) return;
    playTapFeedback();
    const next = (safeIdx + delta + tracks.length) % tracks.length;
    setTrackIdx(next);
    if (isPlaying) {
      void playFromIndex(next);
    } else {
      stopSpeaking();
      setPhaseLabel('Listo para escuchar');
    }
  };

  const handleChangeSource = (nextSource: PlaylistSource) => {
    stopPlayback();
    setSource(nextSource);
    setTrackIdx(0);
    setPhaseLabel('Listo para escuchar');
  };

  mediaHandlersRef.current = {
    togglePlay: handleTogglePlay,
    skip: handleSkip,
    stop: stopPlayback,
    playFromSafe: () => void playFromIndex(safeIdx),
  };

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) {
      return;
    }
    try {
      const ms = navigator.mediaSession;
      if (currentTrack) {
        ms.metadata = new MediaMetadata({
          title: currentTrack.target,
          artist: `${currentTrack.es}${currentTrack.romanization ? ` · ${currentTrack.romanization}` : ''}`,
          album: `ViaVoz Podcast · ${language === 'zh' ? 'Chino' : 'Inglés'}`,
        });
      }
      ms.playbackState = isPlaying ? 'playing' : 'paused';
      ms.setActionHandler('play', () => {
        if (!isPlaying) mediaHandlersRef.current.playFromSafe();
      });
      ms.setActionHandler('pause', () => {
        mediaHandlersRef.current.stop();
      });
      ms.setActionHandler('previoustrack', () => {
        mediaHandlersRef.current.skip(-1);
      });
      ms.setActionHandler('nexttrack', () => {
        mediaHandlersRef.current.skip(1);
      });
      ms.setActionHandler('stop', () => {
        mediaHandlersRef.current.stop();
      });
    } catch {
      // ignore unsupported MediaSession operations on older Android WebViews
    }
  }, [currentTrack, isPlaying, language]);

  const accentBtn =
    language === 'zh'
      ? 'bg-[#B91C1C] hover:bg-[#991B1B] text-white'
      : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white';
  const accentText =
    language === 'zh'
      ? 'text-[#B91C1C] dark:text-red-400'
      : 'text-[#1D4ED8] dark:text-blue-400';

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#F7F8FA] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100"
      role="dialog"
      aria-modal="true"
      aria-label="Modo Solo Audio para escuchar caminando"
    >
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <Headphones className={`h-5 w-5 shrink-0 ${accentText}`} />
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold truncate">
              Modo Solo Audio · Podcast de Repaso
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Español → pausa → {language === 'zh' ? 'Chino' : 'Inglés'} sin
              mirar la pantalla
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            stopPlayback();
            onClose();
          }}
          aria-label="Cerrar modo audio"
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      <main className="flex-1 overflow-y-auto px-4 py-5">
        <div className="mx-auto max-w-xl space-y-5">
          {/* Playlist Source Tabs */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleChangeSource('unlocked')}
              className={`min-h-[40px] rounded-xl px-3 text-xs font-semibold whitespace-nowrap ${
                source === 'unlocked'
                  ? accentBtn
                  : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
              }`}
            >
              Mis unidades (U1–U{unlockedLevel})
            </button>

            <button
              type="button"
              onClick={() => handleChangeSource('travel')}
              className={`min-h-[40px] rounded-xl px-3 text-xs font-semibold whitespace-nowrap ${
                source === 'travel'
                  ? accentBtn
                  : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
              }`}
            >
              Viaje esencial
            </button>

            {weakStepIds.length > 0 && (
              <button
                type="button"
                onClick={() => handleChangeSource('weak')}
                className={`min-h-[40px] rounded-xl px-3 text-xs font-semibold whitespace-nowrap ${
                  source === 'weak'
                    ? accentBtn
                    : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                }`}
              >
                Puntos débiles ({weakStepIds.length})
              </button>
            )}

            {favoriteTranslations.length > 0 && (
              <button
                type="button"
                onClick={() => handleChangeSource('favorites')}
                className={`min-h-[40px] rounded-xl px-3 text-xs font-semibold whitespace-nowrap ${
                  source === 'favorites'
                    ? accentBtn
                    : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900'
                }`}
              >
                Mis favoritas ({favoriteTranslations.length})
              </button>
            )}
          </div>

          {/* Now Playing Stage */}
          {currentTrack ? (
            <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center space-y-4">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                Frase {safeIdx + 1} de {tracks.length} ·{' '}
                <span className={accentText}>{phaseLabel}</span>
              </div>

              <div className="py-2 space-y-2">
                <p className="text-base sm:text-lg font-bold text-slate-600 dark:text-slate-300">
                  {currentTrack.es}
                </p>
                <p
                  className={`font-extrabold ${
                    language === 'zh'
                      ? 'text-3xl sm:text-4xl'
                      : 'text-2xl sm:text-3xl'
                  }`}
                >
                  {currentTrack.target}
                </p>
                {currentTrack.romanization && (
                  <p className={`text-sm font-medium ${accentText}`}>
                    {currentTrack.romanization}
                  </p>
                )}
              </div>

              {/* Player Transport Controls */}
              <div className="flex items-center justify-center gap-4 pt-2">
                <button
                  type="button"
                  onClick={() => handleSkip(-1)}
                  aria-label="Frase anterior"
                  className="min-h-[52px] min-w-[52px] inline-flex items-center justify-center rounded-2xl border border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-800"
                >
                  <SkipBack className="h-5 w-5" />
                </button>

                <button
                  type="button"
                  onClick={handleTogglePlay}
                  aria-label={isPlaying ? 'Pausar audio' : 'Reproducir lista'}
                  className={`min-h-[64px] min-w-[140px] inline-flex items-center justify-center gap-2 rounded-2xl px-6 text-base font-bold ${accentBtn}`}
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-6 w-6 fill-current" />
                      Pausar
                    </>
                  ) : (
                    <>
                      <Play className="h-6 w-6 fill-current" />
                      Escuchar
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleSkip(1)}
                  aria-label="Siguiente frase"
                  className="min-h-[52px] min-w-[52px] inline-flex items-center justify-center rounded-2xl border border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-800"
                >
                  <SkipForward className="h-5 w-5" />
                </button>
              </div>
            </section>
          ) : (
            <p className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center text-sm text-slate-500">
              No hay frases en esta lista todavía.
            </p>
          )}

          {/* Audio Preferences */}
          <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => setPauseSec((p) => (p === 1.5 ? 2.5 : 1.5))}
              className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-800 px-3 text-xs font-semibold tabular-nums"
            >
              Pausa mental: {pauseSec}s
            </button>

            <button
              type="button"
              onClick={() => setRepeatSlow((v) => !v)}
              aria-pressed={repeatSlow}
              className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${
                repeatSlow
                  ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-800'
              }`}
            >
              <Turtle className="h-4 w-4" />
              Eco lento 0.75x: {repeatSlow ? 'Sí' : 'No'}
            </button>

            <button
              type="button"
              onClick={() => setLoopPlaylist((v) => !v)}
              aria-pressed={loopPlaylist}
              className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold ${
                loopPlaylist
                  ? 'border-[#1D4ED8] bg-blue-50 dark:bg-blue-950/50 text-[#1D4ED8] dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-800'
              }`}
            >
              <Repeat className="h-4 w-4" />
              Bucle: {loopPlaylist ? 'Sí' : 'No'}
            </button>
          </section>

          <p className="text-center text-xs text-slate-500 dark:text-slate-400">
            Compatible con botones de auriculares Bluetooth y controles en pantalla bloqueada.
          </p>
        </div>
      </main>
    </div>
  );
};
