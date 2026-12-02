import {
  CheckCircle2,
  Cloud,
  Download,
  ExternalLink,
  Loader2,
  Maximize2,
  RefreshCw,
  Search,
  Server,
  Smartphone,
  Trash2,
  Type as TypeIcon,
  Upload,
  Vibrate,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import React, {useEffect, useMemo, useRef, useState} from 'react';
import {OFFLINE_PHRASEBOOK} from '../data/offlinePhrasebook';
import type {UpdateStatus} from '../hooks/useAppUpdater';
import {
  clearApiBaseUrl,
  getApiBaseUrl,
  setApiBaseUrl,
  testApiHealth,
} from '../services/apiConfig';
import type {GoogleUserSummary} from '../services/googleDriveSync';
import {
  checkLatestApkRelease,
  getApkBuildInfo,
  getNativeAndroidTtsLanguages,
  hasNativeAndroidSpeechRecognition,
  hasNativeAndroidTts,
  isCapacitorNativeAndroid,
  type ApkReleaseCheckResult,
} from '../services/nativeSpeechBridge';
import {translateOffline} from '../services/offlineEngine';
import {
  clearOfflinePack,
  downloadOfflinePack,
  getDeviceVoiceStatus,
  getInitialPackState,
  type DeviceVoiceStatus,
  type OfflinePackState,
} from '../services/offlinePackManager';
import {speakText} from '../services/speechService';
import {
  exportAppBackup,
  importAppBackup,
  type ViaVozBackupPayload,
} from '../services/storage';
import type {PhraseCategory} from '../types';

interface OfflineHubViewProps {
  isOnline: boolean;
  forceOffline: boolean;
  onToggleForceOffline: () => void;
  slowSpeech: boolean;
  soundEffects: boolean;
  hapticsEnabled: boolean;
  largeText: boolean;
  autoDriveBackup: boolean;
  onToggleSoundEffects: () => void;
  onToggleHaptics: () => void;
  onToggleLargeText: () => void;
  onToggleAutoDriveBackup: () => void;
  onBackupRestored: (payload: ViaVozBackupPayload) => void;
  updateStatus: UpdateStatus;
  onCheckUpdates: () => void;
  onApplyUpdate: () => void;
  googleUser: GoogleUserSummary | null;
  hasDriveToken: boolean;
  onOpenGoogleDrive: () => void;
}

const CATEGORIES: Array<'Todas' | PhraseCategory> = [
  'Todas',
  'Aeropuerto',
  'Transporte',
  'Hotel',
  'Restaurante',
  'Compras',
  'Emergencias',
  'Conversación',
  'Trabajo',
];

const BUILDER_STARTERS = [
  {id: 'where', label: '¿Dónde está...', prefixEs: '¿Dónde está'},
  {id: 'want', label: 'Quiero...', prefixEs: 'Quiero'},
  {id: 'need', label: 'Necesito...', prefixEs: 'Necesito'},
  {id: 'price', label: '¿Cuánto cuesta...', prefixEs: '¿Cuánto cuesta'},
  {id: 'have', label: '¿Tienen...', prefixEs: '¿Tienen'},
  {id: 'without', label: 'Sin...', prefixEs: 'Sin'},
];

const BUILDER_ITEMS = [
  'el baño',
  'agua',
  'café',
  'el metro',
  'el aeropuerto',
  'la cuenta',
  'el menú',
  'Wi-Fi',
  'un taxi',
  'un médico',
  'ayuda',
  'picante',
];

export const OfflineHubView: React.FC<OfflineHubViewProps> = ({
  isOnline,
  forceOffline,
  onToggleForceOffline,
  slowSpeech,
  soundEffects,
  hapticsEnabled,
  largeText,
  autoDriveBackup,
  onToggleSoundEffects,
  onToggleHaptics,
  onToggleLargeText,
  onToggleAutoDriveBackup,
  onBackupRestored,
  updateStatus: _updateStatus,
  onCheckUpdates: _onCheckUpdates,
  onApplyUpdate: _onApplyUpdate,
  googleUser,
  hasDriveToken,
  onOpenGoogleDrive,
}) => {
  const backupInputRef = useRef<HTMLInputElement>(null);
  const apkBuildInfo = useMemo(() => getApkBuildInfo(), []);
  const [repoInput, setRepoInput] = useState(() => apkBuildInfo.repoSlug);
  const [checkingApk, setCheckingApk] = useState(false);
  const [apkCheckResult, setApkCheckResult] =
    useState<ApkReleaseCheckResult | null>(null);
  const [apiUrlInput, setApiUrlInput] = useState(() => getApiBaseUrl());
  const [testingApiUrl, setTestingApiUrl] = useState(false);
  const [apiUrlFeedback, setApiUrlFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [packState, setPackState] = useState<OfflinePackState>(() =>
    getInitialPackState(),
  );
  const [voiceStatus, setVoiceStatus] = useState<DeviceVoiceStatus>(() =>
    getDeviceVoiceStatus(),
  );
  const [backupFeedback, setBackupFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<
    'Todas' | PhraseCategory
  >('Todas');
  const [starterIdx, setStarterIdx] = useState(0);
  const [itemIdx, setItemIdx] = useState(0);
  const [largeCard, setLargeCard] = useState<{
    es: string;
    en: string;
    zh: string;
    zhPinyin: string;
  } | null>(null);

  const [nativeApkVoice, setNativeApkVoice] = useState<{
    isNative: boolean;
    ttsReady: boolean;
    micReady: boolean;
    langCount: number;
  }>({
    isNative: isCapacitorNativeAndroid(),
    ttsReady: hasNativeAndroidTts(),
    micReady: hasNativeAndroidSpeechRecognition(),
    langCount: 0,
  });

  useEffect(() => {
    const handleBack = (e: Event) => {
      if (largeCard) {
        e.preventDefault();
        setLargeCard(null);
      }
    };
    window.addEventListener('viavoz:android-back', handleBack);
    return () => window.removeEventListener('viavoz:android-back', handleBack);
  }, [largeCard]);

  useEffect(() => {
    const refreshVoices = () => {
      setVoiceStatus(getDeviceVoiceStatus());
    };
    refreshVoices();
    if (isCapacitorNativeAndroid() && hasNativeAndroidTts()) {
      void getNativeAndroidTtsLanguages().then((langs) => {
        setNativeApkVoice({
          isNative: true,
          ttsReady: true,
          micReady: hasNativeAndroidSpeechRecognition(),
          langCount: langs.length,
        });
      });
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
      return () => {
        window.speechSynthesis.removeEventListener(
          'voiceschanged',
          refreshVoices,
        );
      };
    }
    return undefined;
  }, []);

  const handleCheckApkRelease = async () => {
    setCheckingApk(true);
    const result = await checkLatestApkRelease(repoInput);
    setApkCheckResult(result);
    setCheckingApk(false);
  };

  const handleSaveAndTestApiUrl = async () => {
    setApiUrlFeedback(null);
    setTestingApiUrl(true);
    try {
      const check = await testApiHealth(apiUrlInput);
      if (!check.ok) {
        setApiUrlFeedback({
          ok: false,
          message: check.error || 'No se pudo validar el servidor.',
        });
        return;
      }
      const saved = setApiBaseUrl(check.url);
      setApiUrlInput(saved);
      setApiUrlFeedback({
        ok: true,
        message: check.hasApiKey
          ? '¡Servidor conectado y listo con Gemini IA en línea!'
          : 'Servidor conectado (sin GEMINI_API_KEY activa; usará respaldo offline).',
      });
    } catch (err) {
      setApiUrlFeedback({
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo guardar la dirección del servidor.',
      });
    } finally {
      setTestingApiUrl(false);
    }
  };

  const handleClearApiUrl = () => {
    clearApiBaseUrl();
    setApiUrlInput('');
    setApiUrlFeedback({
      ok: true,
      message: 'Modo 100% offline local activado en el APK (sin servidor remoto).',
    });
  };

  const packComplete =
    packState.voiceReady && packState.esEnReady && packState.enZhReady;

  const handleDownloadPack = async () => {
    await downloadOfflinePack((next) => setPackState(next));
  };

  const handleClearPack = async () => {
    const cleared = await clearOfflinePack();
    setPackState(cleared);
  };

  const handleExportBackup = async () => {
    try {
      const payload = await exportAppBackup();
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `viavoz-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setBackupFeedback({
        ok: true,
        message: 'Respaldo descargado con todo tu progreso, XP y frases favoritas.',
      });
    } catch {
      setBackupFeedback({
        ok: false,
        message: 'No se pudo generar el archivo de respaldo.',
      });
    }
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const restored = await importAppBackup(text);
      onBackupRestored(restored);
      setBackupFeedback({
        ok: true,
        message: '¡Progreso restaurado! Se recuperaron tus unidades, XP y favoritos.',
      });
    } catch (err) {
      setBackupFeedback({
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo leer el archivo de respaldo.',
      });
    }
  };

  const composedPhrase = useMemo(() => {
    const starter = BUILDER_STARTERS[starterIdx];
    const item = BUILDER_ITEMS[itemIdx];
    const suffix = starter.prefixEs.startsWith('¿') ? '?' : '';
    const fullEs = `${starter.prefixEs} ${item}${suffix}`;
    return translateOffline(fullEs, 'both', []);
  }, [starterIdx, itemIdx]);

  const filteredPhrases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return OFFLINE_PHRASEBOOK.filter((p) => {
      if (selectedCategory !== 'Todas' && p.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        p.es.toLowerCase().includes(q) ||
        p.en.toLowerCase().includes(q) ||
        p.zh.toLowerCase().includes(q) ||
        p.zhPinyin.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, selectedCategory]);

  return (
    <div className="space-y-6">
      {/* Header & Offline Mode Switch */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Paquetes Offline para Android · Voz y Texto
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400 tabular-nums">
            {OFFLINE_PHRASEBOOK.length} frases integradas · Paquete descargable de voz e IA local · Voces de inglés y chino
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleForceOffline}
          aria-pressed={forceOffline}
          className={`min-h-[44px] self-start rounded-xl border px-4 py-2 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap ${
            forceOffline
              ? 'border-amber-500 dark:border-amber-600 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          {forceOffline
            ? 'Modo Offline Rápido: Activo'
            : 'Probar todo sin conexión'}
        </button>
      </div>

      {/* Downloadable Offline Pack + Android Voice Setup */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Downloadable Neural Offline Pack (ASR + ES->EN + EN->ZH) */}
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs lg:col-span-7 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                1. Paquete Descargable (Voz + Traducción Libre Offline)
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                Descárgalo una vez con Wi-Fi (~150 MB) para dictar con el micrófono y traducir cualquier oración de español a inglés y chino simplificado sin internet.
              </p>
            </div>
            {packComplete && (
              <CheckCircle2
                className="h-6 w-6 shrink-0 text-[#047857] dark:text-emerald-400"
                aria-label="Paquete listo"
              />
            )}
          </div>

          <ul className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
            <li className="py-2.5 flex items-center justify-between gap-2">
              <span className="text-slate-700 dark:text-slate-300">
                Reconocimiento de voz offline (ES / EN / 中文)
              </span>
              <span
                className={`text-xs font-semibold ${packState.voiceReady ? 'text-[#047857] dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}
              >
                {packState.voiceReady ? 'Descargado' : 'Pendiente (~42 MB)'}
              </span>
            </li>
            <li className="py-2.5 flex items-center justify-between gap-2">
              <span className="text-slate-700 dark:text-slate-300">
                Traductor offline Español → Inglés
              </span>
              <span
                className={`text-xs font-semibold ${packState.esEnReady ? 'text-[#047857] dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}
              >
                {packState.esEnReady ? 'Descargado' : 'Pendiente (~55 MB)'}
              </span>
            </li>
            <li className="py-2.5 flex items-center justify-between gap-2">
              <span className="text-slate-700 dark:text-slate-300">
                Traductor offline → Chino Simplificado + Pinyin
              </span>
              <span
                className={`text-xs font-semibold ${packState.enZhReady ? 'text-[#047857] dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'}`}
              >
                {packState.enZhReady ? 'Descargado' : 'Pendiente (~55 MB)'}
              </span>
            </li>
          </ul>

          {packState.isDownloading && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700 dark:text-slate-300 tabular-nums">
                <span>{packState.progressLabel}</span>
                <span>{packState.progressPct}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full bg-[#1D4ED8] transition-all"
                  style={{width: `${packState.progressPct}%`}}
                />
              </div>
            </div>
          )}

          {packState.error && (
            <p className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200">
              {packState.error}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {!packComplete ? (
              <button
                type="button"
                onClick={() => void handleDownloadPack()}
                disabled={packState.isDownloading || !isOnline}
                className="min-h-[48px] inline-flex items-center gap-2 rounded-2xl bg-[#1D4ED8] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50"
              >
                {packState.isDownloading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Descargando paquete...
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4" />
                    {isOnline
                      ? 'Descargar paquete offline completo'
                      : 'Conéctate a Wi-Fi para descargar'}
                  </>
                )}
              </button>
            ) : (
              <>
                <span className="text-xs font-semibold text-[#047857] dark:text-emerald-400">
                  Paquete guardado en este dispositivo · Listo sin internet
                </span>
                <button
                  type="button"
                  onClick={() => void handleClearPack()}
                  className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Liberar espacio
                </button>
              </>
            )}
          </div>
        </div>

        {/* Android Install + System TTS Voices Check */}
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs lg:col-span-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                2. Voces y App en Android
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                Verifica las voces de salida sin conexión instaladas en tu teléfono Android.
              </p>
            </div>
            <Smartphone className="h-5 w-5 shrink-0 text-slate-400 dark:text-slate-500" />
          </div>

          <div className="space-y-2.5 text-xs sm:text-sm">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 px-3.5 py-2.5">
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  Voz Inglés (en-US)
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {voiceStatus.enReady
                    ? voiceStatus.enVoiceName || 'Detectada en el dispositivo'
                    : 'No detectada aún'}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  void speakText('Hello, your English offline voice is ready.', 'en', {
                    slow: slowSpeech,
                    useOnlineTTS: false,
                  })
                }
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Probar
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 px-3.5 py-2.5">
              <div>
                <p className="font-semibold text-slate-900 dark:text-slate-100">
                  Voz Chino Mandarín (zh-CN)
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {voiceStatus.zhReady
                    ? voiceStatus.zhVoiceName || 'Detectada en el dispositivo'
                    : 'Actívala en Ajustes de Android'}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  void speakText('你好，中文离线语音已准备好。', 'zh', {
                    slow: slowSpeech,
                    useOnlineTTS: false,
                  })
                }
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-[#B91C1C] dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Probar
              </button>
            </div>
          </div>

          {nativeApkVoice.isNative && (
            <div className="rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 px-3.5 py-2.5 text-xs text-emerald-900 dark:text-emerald-200">
              <strong>Motor nativo Android APK activo:</strong>{' '}
              {nativeApkVoice.ttsReady ? 'Voz nativa lista' : 'Voz estándar'} ·{' '}
              {nativeApkVoice.micReady
                ? 'Micrófono nativo offline listo'
                : 'Micrófono estándar'}
              {nativeApkVoice.langCount > 0
                ? ` · ${nativeApkVoice.langCount} idiomas detectados`
                : ''}
            </div>
          )}

          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            En Android: el APK conecta directamente el motor de voz y micrófono nativos del teléfono. Si no escuchas el chino sin internet, abre{' '}
            <strong className="text-slate-700 dark:text-slate-200">
              Ajustes → Sistema / Idiomas → Síntesis de voz → Instalar datos de voz
            </strong>{' '}
            y descarga <strong className="text-slate-700 dark:text-slate-200">Chino (China)</strong> e{' '}
            <strong className="text-slate-700 dark:text-slate-200">Inglés</strong>.
          </p>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
            <span>
              Estado del entorno:{' '}
              <strong className="text-slate-900 dark:text-slate-100">
                {nativeApkVoice.isNative
                  ? 'APK nativo ejecutándose en Android'
                  : 'Vista previa · Compila el APK abajo'}
              </strong>
            </span>
            <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              v{apkBuildInfo.version} · #{apkBuildInfo.buildNumber}
            </span>
          </div>
        </div>
      </section>

      {/* Sound/Haptics Settings + Progress Backup + Native Android APK */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Sound, Haptics & Backup */}
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
              3. Preferencias y Copia de Seguridad
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Guarda o restaura tus 60 unidades, racha y favoritos antes de cambiar de teléfono.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onToggleSoundEffects}
              aria-pressed={soundEffects}
              className={`min-h-[42px] inline-flex items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                soundEffects
                  ? 'border-[#047857] bg-emerald-50 dark:bg-emerald-950/40 text-[#047857] dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {soundEffects ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
              Sonidos en lecciones: {soundEffects ? 'Sí' : 'No'}
            </button>

            <button
              type="button"
              onClick={onToggleHaptics}
              aria-pressed={hapticsEnabled}
              className={`min-h-[42px] inline-flex items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                hapticsEnabled
                  ? 'border-[#1D4ED8] bg-blue-50 dark:bg-blue-950/40 text-[#1D4ED8] dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <Vibrate className="h-4 w-4" />
              Vibración táctil: {hapticsEnabled ? 'Sí' : 'No'}
            </button>

            <button
              type="button"
              onClick={onToggleLargeText}
              aria-pressed={largeText}
              className={`min-h-[42px] inline-flex items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                largeText
                  ? 'border-[#1D4ED8] bg-blue-50 dark:bg-blue-950/40 text-[#1D4ED8] dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              <TypeIcon className="h-4 w-4" />
              Texto grande (Viaje): {largeText ? 'Sí' : 'No'}
            </button>
          </div>

          <input
            ref={backupInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleImportBackup(e)}
            className="hidden"
          />

          <div className="flex flex-wrap gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => void handleExportBackup()}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-slate-900 dark:bg-slate-700 px-4 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Download className="h-4 w-4" />
              Exportar respaldo (.json)
            </button>

            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
            >
              <Upload className="h-4 w-4" />
              Restaurar respaldo
            </button>
          </div>

          <div className="rounded-2xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/70 dark:bg-blue-950/30 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Cloud className="h-4 w-4 text-[#1D4ED8] dark:text-blue-400 shrink-0" />
                  {googleUser
                    ? `Cuenta Google: ${googleUser.email || googleUser.displayName}`
                    : 'Guardar en Google Drive (carpeta mivoz)'}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {googleUser && hasDriveToken
                    ? 'Conectado para guardar o restaurar tu progreso en la carpeta mivoz.'
                    : 'Inicia sesión con tu cuenta para no perder tu progreso al cambiar de celular.'}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenGoogleDrive}
                className="min-h-[40px] rounded-xl bg-[#1D4ED8] px-3.5 text-xs font-semibold text-white hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
              >
                {googleUser && hasDriveToken ? 'Sincronizar mivoz' : 'Conectar Google'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-blue-200/70 dark:border-blue-900/60 pt-2">
              <span className="text-xs text-slate-700 dark:text-slate-300">
                Auto-respaldo al avanzar o guardar favoritos
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={autoDriveBackup}
                onClick={onToggleAutoDriveBackup}
                className={`min-h-[34px] rounded-xl border px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  autoDriveBackup
                    ? 'border-[#047857] bg-emerald-50 dark:bg-emerald-950/50 text-[#047857] dark:text-emerald-300'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {autoDriveBackup ? 'Activado' : 'Manual'}
              </button>
            </div>
          </div>

          {backupFeedback && (
            <p
              className={`rounded-xl border px-3 py-2 text-xs ${
                backupFeedback.ok
                  ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                  : 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
              }`}
            >
              {backupFeedback.message}
            </p>
          )}
        </div>

        {/* Native Android APK (Capacitor + GitHub Releases) */}
        <div className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                4. APK Nativo para Android (ViaVoz.apk)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Compilación automática en GitHub cada vez que subes cambios.
              </p>
            </div>
            <span className="rounded-lg border border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-950 px-2.5 py-1 font-mono text-xs text-slate-700 dark:text-slate-300 tabular-nums shrink-0">
              Build #{apkBuildInfo.buildNumber}
            </span>
          </div>

          <ol className="list-decimal pl-5 space-y-1 text-xs text-slate-600 dark:text-slate-300">
            <li>Sube el proyecto a tu repositorio en GitHub (<strong className="text-slate-800 dark:text-slate-100">main</strong>).</li>
            <li>GitHub Actions compila automáticamente <strong className="text-slate-800 dark:text-slate-100">ViaVoz.apk</strong> con voz nativa, cámara, botón atrás y accesos directos.</li>
            <li>Descarga <strong className="text-slate-800 dark:text-slate-100">ViaVoz.apk</strong> directo desde la pestaña <strong className="text-slate-800 dark:text-slate-100">Releases</strong> de tu repositorio e instálalo en tu celular (sin desinstalar versiones previas).</li>
          </ol>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <label
              htmlFor="github-apk-repo"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Comprobar si hay un nuevo APK en tu GitHub
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="github-apk-repo"
                type="text"
                value={repoInput}
                onChange={(e) => setRepoInput(e.target.value)}
                placeholder="tu-usuario/viavoz"
                className="min-h-[42px] flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void handleCheckApkRelease()}
                disabled={!isOnline || checkingApk || !repoInput.trim()}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50 whitespace-nowrap"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${checkingApk ? 'animate-spin' : ''}`}
                />
                Buscar APK nuevo
              </button>
            </div>

            {apkCheckResult && (
              <div
                className={`rounded-xl border px-3 py-2.5 text-xs space-y-2 ${
                  apkCheckResult.found
                    ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                    : 'border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                }`}
              >
                {apkCheckResult.found ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span>
                      <strong>{apkCheckResult.releaseTitle}</strong>
                      {apkCheckResult.latestBuild &&
                      apkCheckResult.latestBuild === apkBuildInfo.buildNumber
                        ? ' · Ya tienes esta compilación'
                        : ' · Lista para descargar'}
                    </span>
                    {(apkCheckResult.downloadUrl ||
                      apkCheckResult.releasePageUrl) && (
                      <a
                        href={
                          apkCheckResult.downloadUrl ||
                          apkCheckResult.releasePageUrl
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-[#047857] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#065F46] whitespace-nowrap"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Descargar ViaVoz.apk
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                ) : (
                  <p>{apkCheckResult.error}</p>
                )}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <label
              htmlFor="apk-backend-url"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              <Server className="h-3.5 w-3.5 text-[#1D4ED8] dark:text-blue-400" />
              Servidor IA en línea para el APK (opcional)
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pega la URL HTTPS de tu servidor publicado para usar Gemini IA, cámara IA y voz HD desde el APK instalado en tu celular.
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                id="apk-backend-url"
                type="url"
                value={apiUrlInput}
                onChange={(e) => setApiUrlInput(e.target.value)}
                placeholder="https://tu-viavoz.run.app"
                className="min-h-[42px] flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#1D4ED8] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => void handleSaveAndTestApiUrl()}
                disabled={!isOnline || testingApiUrl || !apiUrlInput.trim()}
                className="min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 dark:bg-blue-600 px-3.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
              >
                {testingApiUrl ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                Probar y guardar
              </button>
              {apiUrlInput.trim() && (
                <button
                  type="button"
                  onClick={handleClearApiUrl}
                  className="min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  Solo offline
                </button>
              )}
            </div>

            {apiUrlFeedback && (
              <p
                role="status"
                className={`rounded-xl border px-3 py-2 text-xs ${
                  apiUrlFeedback.ok
                    ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                    : 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
                }`}
              >
                {apiUrlFeedback.message}
              </p>
            )}
          </div>

          <p className="rounded-xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 px-3 py-2 text-xs text-slate-600 dark:text-slate-300">
            En tu celular Android mantén pulsado el ícono de ViaVoz para abrir directo <strong className="text-slate-800 dark:text-slate-100">Traducir Foto</strong>, <strong className="text-slate-800 dark:text-slate-100">Conversación</strong> o <strong className="text-slate-800 dark:text-slate-100">Tarjeta de Emergencia</strong>.
          </p>
        </div>
      </section>

      {/* 2-Tap Offline Sentence Builder */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Constructor rápido en 2 toques (100% offline)
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Combina un inicio y un elemento para obtener traducción y voz al instante sin escribir.
          </p>
        </div>

        <div className="space-y-2.5">
          <div className="flex flex-wrap gap-2">
            {BUILDER_STARTERS.map((st, idx) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStarterIdx(idx)}
                className={`min-h-[40px] rounded-xl px-3.5 py-1.5 text-xs sm:text-sm font-semibold transition-colors ${
                  starterIdx === idx
                    ? 'bg-[#1D4ED8] text-white'
                    : 'border border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {BUILDER_ITEMS.map((item, idx) => (
              <button
                key={item}
                type="button"
                onClick={() => setItemIdx(idx)}
                className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  itemIdx === idx
                    ? 'bg-slate-900 dark:bg-blue-600 text-white'
                    : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        {/* Composed Output */}
        <div className="grid grid-cols-1 gap-3 pt-2 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 p-4 flex flex-col justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#1D4ED8] dark:text-blue-400">
                Inglés · {composedPhrase.sourceEs}
              </p>
              <p className="mt-1 text-lg font-bold text-slate-900 dark:text-slate-100">
                {composedPhrase.englishText}
              </p>
              <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
                {composedPhrase.englishPhonetic}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                void speakText(composedPhrase.englishText, 'en', {
                  slow: slowSpeech,
                  useOnlineTTS: false,
                })
              }
              className="min-h-[42px] self-start inline-flex items-center gap-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60"
            >
              <Volume2 className="h-4 w-4" />
              Escuchar inglés
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 p-4 flex flex-col justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-[#B91C1C] dark:text-red-400">
                Chino simplificado · 简体中文
              </p>
              <p className="mt-1 text-xl font-bold text-slate-900 dark:text-slate-100">
                {composedPhrase.chineseSimplified}
              </p>
              <p className="mt-1 text-sm font-medium text-[#B91C1C] dark:text-red-400">
                {composedPhrase.chinesePinyin}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                void speakText(composedPhrase.chineseSimplified, 'zh', {
                  slow: slowSpeech,
                  useOnlineTTS: false,
                })
              }
              className="min-h-[42px] self-start inline-flex items-center gap-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 text-xs font-semibold text-[#B91C1C] dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/60"
            >
              <Volume2 className="h-4 w-4" />
              Escuchar chino
            </button>
          </div>
        </div>
      </section>

      {/* Searchable Offline Phrasebook */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xs space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            Frasario completo de bolsillo
          </h2>
          <div className="relative w-full sm:w-80">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar en español, inglés o pinyin..."
              className="min-h-[44px] w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-[#F7F8FA] dark:bg-slate-950 pl-10 pr-4 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-[#1D4ED8] focus:bg-white dark:focus:bg-slate-950 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-slate-900 dark:bg-blue-600 text-white'
                  : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {filteredPhrases.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
            No encontramos coincidencias para “{searchQuery}”. Prueba otra palabra clave.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {filteredPhrases.map((phrase) => (
              <li
                key={phrase.id}
                className="py-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1 flex-1 min-w-0">
                  <p className="text-xs text-slate-400 dark:text-slate-500">{phrase.category}</p>
                  <p className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100">
                    {phrase.es}
                  </p>
                  <p className="text-sm text-[#1D4ED8] dark:text-blue-400 font-medium">
                    {phrase.en}{' '}
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400 font-normal">
                      · {phrase.enPhonetic}
                    </span>
                  </p>
                  <p className="text-base text-slate-900 dark:text-slate-100 font-semibold">
                    {phrase.zh}{' '}
                    <span className="text-sm font-medium text-[#B91C1C] dark:text-red-400">
                      · {phrase.zhPinyin}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      void speakText(phrase.en, 'en', {
                        slow: slowSpeech,
                        useOnlineTTS: false,
                      })
                    }
                    className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 px-3.5 py-2 text-xs font-bold text-[#1D4ED8] dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/60"
                  >
                    <Volume2 className="h-4 w-4" />
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void speakText(phrase.zh, 'zh', {
                        slow: slowSpeech,
                        useOnlineTTS: false,
                      })
                    }
                    className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-red-50 dark:bg-red-950/60 px-3.5 py-2 text-xs font-bold text-[#B91C1C] dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/60"
                  >
                    <Volume2 className="h-4 w-4" />
                    中文
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLargeCard({
                        es: phrase.es,
                        en: phrase.en,
                        zh: phrase.zh,
                        zhPinyin: phrase.zhPinyin,
                      })
                    }
                    aria-label="Mostrar en pantalla completa"
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
                  >
                    <Maximize2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {largeCard && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-between bg-slate-950 p-6 text-white"
          role="dialog"
          aria-modal="true"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-300">{largeCard.es}</span>
            <button
              type="button"
              onClick={() => setLargeCard(null)}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
              aria-label="Cerrar"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
          <div className="mx-auto max-w-2xl text-center space-y-6">
            <div>
              <p className="text-3xl sm:text-5xl font-bold leading-tight">
                {largeCard.zh}
              </p>
              <p className="mt-2 text-lg sm:text-2xl text-amber-300 font-medium">
                {largeCard.zhPinyin}
              </p>
            </div>
            <div className="pt-4 border-t border-white/15">
              <p className="text-2xl sm:text-3xl font-semibold text-blue-300">
                {largeCard.en}
              </p>
            </div>
          </div>
          <div className="mx-auto flex w-full max-w-md gap-3">
            <button
              type="button"
              onClick={() =>
                void speakText(largeCard.en, 'en', {
                  slow: slowSpeech,
                  useOnlineTTS: false,
                })
              }
              className="flex-1 min-h-[48px] rounded-2xl bg-[#1D4ED8] text-sm font-semibold text-white"
            >
              Escuchar EN
            </button>
            <button
              type="button"
              onClick={() =>
                void speakText(largeCard.zh, 'zh', {
                  slow: slowSpeech,
                  useOnlineTTS: false,
                })
              }
              className="flex-1 min-h-[48px] rounded-2xl bg-[#B91C1C] text-sm font-semibold text-white"
            >
              Escuchar 中文
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
