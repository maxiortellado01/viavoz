import {
  CheckCircle2,
  CloudDownload,
  CloudUpload,
  ExternalLink,
  FolderOpen,
  Loader2,
  LogOut,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import React, {useCallback, useEffect, useState} from 'react';
import {
  DRIVE_FILE_NAME,
  DRIVE_FOLDER_NAME,
  compareDriveBackupFreshness,
  getHostedAppUrlForOAuth,
  inspectDriveMivozBackup,
  restoreProgressFromDriveMivoz,
  saveProgressToDriveMivoz,
  signInWithGoogleForDrive,
  signOutGoogle,
  type DriveFolderInspection,
  type GoogleUserSummary,
} from '../services/googleDriveSync';
import {
  isNativeCapacitorRuntime,
  openExternalUrl,
} from '../services/nativeSpeechBridge';
import type {ViaVozBackupPayload} from '../services/storage';

interface GoogleDriveSyncModalProps {
  user: GoogleUserSummary | null;
  hasDriveToken: boolean;
  isOnline: boolean;
  autoDriveBackup: boolean;
  autoSyncStatus: 'idle' | 'saving' | 'saved' | 'error';
  lastAutoSyncTime: string | null;
  onToggleAutoDriveBackup: () => void;
  onAuthUpdated: (user: GoogleUserSummary | null, hasToken: boolean) => void;
  onBackupRestored: (payload: ViaVozBackupPayload) => void;
  onSyncCompleted?: () => void;
  onClose: () => void;
}

type PendingAction = 'save' | 'restore' | null;

function formatDriveDate(iso?: string): string {
  if (!iso) return 'reciente';
  try {
    return new Date(iso).toLocaleString('es-ES', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

export const GoogleDriveSyncModal: React.FC<GoogleDriveSyncModalProps> = ({
  user,
  hasDriveToken,
  isOnline,
  autoDriveBackup,
  autoSyncStatus,
  lastAutoSyncTime,
  onToggleAutoDriveBackup,
  onAuthUpdated,
  onBackupRestored,
  onSyncCompleted,
  onClose,
}) => {
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isInspecting, setIsInspecting] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [inspection, setInspection] = useState<DriveFolderInspection | null>(
    null,
  );
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const runInspect = useCallback(async () => {
    if (!hasDriveToken || !isOnline) return;
    setIsInspecting(true);
    try {
      const info = await inspectDriveMivozBackup();
      setInspection(info);
    } catch (err) {
      setFeedback({
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo revisar tu carpeta mivoz en Google Drive.',
      });
    } finally {
      setIsInspecting(false);
    }
  }, [hasDriveToken, isOnline]);

  useEffect(() => {
    if (user && hasDriveToken && isOnline) {
      void runInspect();
    } else {
      setInspection(null);
    }
  }, [user, hasDriveToken, isOnline, runInspect]);

  const handleSignIn = async () => {
    if (!isOnline) {
      setFeedback({
        ok: false,
        message: 'Necesitas conexión a internet para iniciar sesión con Google.',
      });
      return;
    }
    setFeedback(null);
    setPendingAction(null);
    setIsLoggingIn(true);
    try {
      const res = await signInWithGoogleForDrive();
      if (res.redirected) {
        setFeedback({
          ok: true,
          message: 'Abriendo inicio de sesión seguro de Google...',
        });
        return;
      }
      if (res.user) {
        onAuthUpdated(res.user, res.hasDriveToken);
        setFeedback({
          ok: true,
          message: `Sesión iniciada como ${res.user.email || res.user.displayName}.`,
        });
      }
    } catch (err) {
      setFeedback({
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'No se pudo iniciar sesión con Google.',
      });
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSignOut = async () => {
    setPendingAction(null);
    setFeedback(null);
    await signOutGoogle();
    setInspection(null);
    onAuthUpdated(null, false);
  };

  const handleConfirmAction = async () => {
    if (!pendingAction) return;
    const action = pendingAction;
    setPendingAction(null);
    setIsExecuting(true);
    setFeedback(null);

    try {
      if (action === 'save') {
        const saved = await saveProgressToDriveMivoz();
        setInspection({
          folderExists: true,
          folderId: saved.folderId,
          fileExists: true,
          fileId: saved.fileId,
          modifiedTime: saved.modifiedTime,
        });
        onSyncCompleted?.();
        setFeedback({
          ok: true,
          message: `Progreso guardado correctamente en Google Drive → ${DRIVE_FOLDER_NAME}/${DRIVE_FILE_NAME}.`,
        });
      } else {
        const restored = await restoreProgressFromDriveMivoz();
        onBackupRestored(restored.payload);
        onSyncCompleted?.();
        setFeedback({
          ok: true,
          message:
            '¡Progreso restaurado desde Google Drive! Se cargaron tus unidades, XP, racha y favoritos.',
        });
      }
    } catch (err) {
      setFeedback({
        ok: false,
        message:
          err instanceof Error
            ? err.message
            : 'Ocurrió un error al sincronizar con Google Drive.',
      });
    } finally {
      setIsExecuting(false);
    }
  };

  const freshness = inspection?.fileExists
    ? compareDriveBackupFreshness(inspection.modifiedTime)
    : 'no-drive-backup';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 p-3 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="google-drive-modal-title"
    >
      <div className="max-h-[90vh] overflow-y-auto w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-[#1D4ED8] dark:text-blue-400">
              <FolderOpen className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="google-drive-modal-title"
                className="text-base sm:text-lg font-bold text-slate-900 dark:text-slate-100"
              >
                Cuenta Google · Carpeta {DRIVE_FOLDER_NAME}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Cada persona guarda su progreso en su propio Google Drive
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar ventana de Google Drive"
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Signed-out or expired Drive token -> Official Sign in with Google button */}
        {(!user || !hasDriveToken) && (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 p-4 space-y-3">
            {user && !hasDriveToken ? (
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                Conectado como <strong>{user.email || user.displayName}</strong>.
                Confirma el acceso con Google para leer y guardar en tu carpeta{' '}
                <strong>{DRIVE_FOLDER_NAME}</strong> en esta sesión.
              </p>
            ) : (
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                Inicia sesión con tu cuenta de Google para crear o abrir la
                carpeta <strong>{DRIVE_FOLDER_NAME}</strong> en tu Google Drive
                y no perder tus 60 unidades, racha ni frases guardadas.
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => void handleSignIn()}
                disabled={isLoggingIn || !isOnline}
                className="inline-flex min-h-[44px] items-center gap-3 rounded-full border border-[#747775] bg-white px-4 py-2 text-sm font-medium text-[#1F1F1F] shadow-xs transition-colors hover:bg-slate-50 disabled:opacity-50"
              >
                <span className="h-[18px] w-[18px] shrink-0" aria-hidden="true">
                  <svg
                    version="1.1"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    className="block h-full w-full"
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                    <path fill="none" d="M0 0h48v48H0z" />
                  </svg>
                </span>
                <span>
                  {isLoggingIn
                    ? 'Conectando...'
                    : user
                      ? 'Conectar Google Drive'
                      : 'Sign in with Google'}
                </span>
              </button>

              {user && (
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="min-h-[44px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-3 text-xs font-semibold text-slate-600 dark:text-slate-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Cambiar cuenta
                </button>
              )}
            </div>

            {isNativeCapacitorRuntime() && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2.5 text-xs text-slate-600 dark:text-slate-300 space-y-2">
                <p>
                  En el APK Android, si Google bloquea la ventana integrada, puedes iniciar sesión abriendo tu versión web en Chrome o usar la copia <strong className="text-slate-800 dark:text-slate-100">.json</strong> en APK / Offline.
                </p>
                {getHostedAppUrlForOAuth() && (
                  <button
                    type="button"
                    onClick={() => void openExternalUrl(getHostedAppUrlForOAuth())}
                    className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 px-3 text-xs font-semibold text-[#1D4ED8] dark:text-blue-300"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Abrir versión web en Chrome
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Signed-in + active Drive permission */}
        {user && hasDriveToken && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 p-3.5">
              <div className="flex items-center gap-3 min-w-0">
                {user.photoURL ? (
                  <img
                    src={user.photoURL}
                    alt={user.displayName}
                    referrerPolicy="no-referrer"
                    className="h-10 w-10 rounded-full border border-slate-200 dark:border-slate-700 shrink-0"
                  />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1D4ED8] text-sm font-bold text-white shrink-0">
                    {user.displayName.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                    {user.displayName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {user.email}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
                Salir
              </button>
            </div>

            {/* Drive folder status + freshness comparison */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Estado en Google Drive ({DRIVE_FOLDER_NAME}/
                  {DRIVE_FILE_NAME})
                </span>
                <button
                  type="button"
                  onClick={() => void runInspect()}
                  disabled={isInspecting || !isOnline}
                  aria-label="Actualizar estado de Drive"
                  className="min-h-[32px] inline-flex items-center gap-1 rounded-lg px-2 text-xs font-semibold text-[#1D4ED8] dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 disabled:opacity-40"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${isInspecting ? 'animate-spin' : ''}`}
                  />
                  Revisar
                </button>
              </div>

              {isInspecting ? (
                <p className="text-xs text-slate-500 flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Consultando carpeta {DRIVE_FOLDER_NAME}...
                </p>
              ) : inspection?.fileExists ? (
                <>
                  <p className="text-xs text-[#047857] dark:text-emerald-400 flex items-center gap-1.5 font-medium">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    Copia encontrada en carpeta {DRIVE_FOLDER_NAME} (
                    {formatDriveDate(inspection.modifiedTime)}).
                  </p>

                  {freshness === 'drive-newer' && !pendingAction && (
                    <div className="rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 p-3 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs text-blue-950 dark:text-blue-100 flex items-center gap-1.5">
                        <Sparkles className="h-4 w-4 shrink-0 text-[#1D4ED8] dark:text-blue-400" />
                        Hay una copia más reciente en Drive que en este dispositivo.
                      </p>
                      <button
                        type="button"
                        onClick={() => setPendingAction('restore')}
                        className="min-h-[36px] rounded-xl bg-[#1D4ED8] px-3 text-xs font-bold text-white hover:bg-[#1E40AF] whitespace-nowrap"
                      >
                        Revisar y restaurar
                      </button>
                    </div>
                  )}

                  {freshness === 'local-newer' && !pendingAction && (
                    <p className="text-xs text-amber-700 dark:text-amber-300">
                      Tienes avances recientes en este celular que aún no se guardaron en Drive.
                    </p>
                  )}
                </>
              ) : inspection?.folderExists ? (
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  La carpeta <strong>{DRIVE_FOLDER_NAME}</strong> existe, pero
                  aún no tiene tu archivo de progreso.
                </p>
              ) : (
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  Al guardar por primera vez se creará la carpeta{' '}
                  <strong>{DRIVE_FOLDER_NAME}</strong> automáticamente en tu
                  Google Drive.
                </p>
              )}
            </div>

            {/* Auto-Backup Toggle inside Drive Panel */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-[#F7F8FA] dark:bg-slate-950 p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Auto-respaldo en {DRIVE_FOLDER_NAME}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {autoSyncStatus === 'saving'
                    ? 'Subiendo progreso automáticamente...'
                    : autoSyncStatus === 'saved' && lastAutoSyncTime
                      ? `Último guardado automático: ${formatDriveDate(lastAutoSyncTime)}`
                      : 'Sube tus cambios automáticamente al terminar lecciones o marcar favoritos.'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={autoDriveBackup}
                onClick={onToggleAutoDriveBackup}
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                  autoDriveBackup
                    ? 'bg-[#047857]'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
                aria-label="Activar o desactivar auto-respaldo en Google Drive"
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                    autoDriveBackup ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Explicit Confirmation Dialog before any Drive overwrite or local restore */}
            {pendingAction ? (
              <div className="rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 p-4 space-y-3">
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-950 dark:text-amber-100 space-y-1">
                    <p className="font-bold">
                      {pendingAction === 'save'
                        ? inspection?.fileExists
                          ? `¿Sobrescribir progreso en Google Drive (${DRIVE_FOLDER_NAME})?`
                          : `¿Crear carpeta "${DRIVE_FOLDER_NAME}" y guardar progreso en Google Drive?`
                        : `¿Cargar progreso desde Google Drive (${DRIVE_FOLDER_NAME})?`}
                    </p>
                    <p>
                      {pendingAction === 'save'
                        ? inspection?.fileExists
                          ? `Se actualizará "${DRIVE_FILE_NAME}" (copia actual del ${formatDriveDate(
                              inspection.modifiedTime,
                            )}) con tus unidades, XP, racha y favoritos actuales de este dispositivo.`
                          : `Se creará la carpeta "${DRIVE_FOLDER_NAME}" con el archivo "${DRIVE_FILE_NAME}" en tu Google Drive.`
                        : 'Se reemplazará el progreso local de este dispositivo con el archivo guardado en tu Google Drive.'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 justify-end">
                  <button
                    type="button"
                    onClick={() => setPendingAction(null)}
                    className="min-h-[40px] rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleConfirmAction()}
                    disabled={isExecuting}
                    className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl bg-[#1D4ED8] px-4 text-xs font-bold text-white hover:bg-[#1E40AF] disabled:opacity-50"
                  >
                    {isExecuting && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    {pendingAction === 'save'
                      ? 'Confirmar y guardar en Drive'
                      : 'Confirmar y restaurar'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setPendingAction('save')}
                  disabled={isExecuting || !isOnline}
                  className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#1D4ED8] px-4 text-xs sm:text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50"
                >
                  <CloudUpload className="h-4 w-4" />
                  Guardar en Drive ({DRIVE_FOLDER_NAME})
                </button>

                <button
                  type="button"
                  onClick={() => setPendingAction('restore')}
                  disabled={
                    isExecuting || !isOnline || !inspection?.fileExists
                  }
                  className="min-h-[46px] inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-45"
                >
                  <CloudDownload className="h-4 w-4 text-[#047857] dark:text-emerald-400" />
                  Recuperar de Drive
                </button>
              </div>
            )}
          </div>
        )}

        {feedback && (
          <p
            role="status"
            className={`rounded-2xl border px-3.5 py-2.5 text-xs ${
              feedback.ok
                ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                : 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200'
            }`}
          >
            {feedback.message}
          </p>
        )}
      </div>
    </div>
  );
};
