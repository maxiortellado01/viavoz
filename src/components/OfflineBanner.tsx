import {WifiOff} from 'lucide-react';
import React from 'react';

interface OfflineBannerProps {
  isOnline: boolean;
  forceOffline: boolean;
  onDisableForceOffline?: () => void;
}

export const OfflineBanner: React.FC<OfflineBannerProps> = ({
  isOnline,
  forceOffline,
  onDisableForceOffline,
}) => {
  if (isOnline && !forceOffline) return null;

  return (
    <div
      role="status"
      className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 dark:border-amber-800/80 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-950 dark:text-amber-200"
    >
      <div className="flex items-center gap-2.5">
        <WifiOff className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-400" aria-hidden="true" />
        <span>
          {!isOnline
            ? 'Sin conexión a internet · Diccionario offline y voz del dispositivo activos.'
            : 'Modo Offline Rápido activado · Traducciones y prácticas se resuelven localmente.'}
        </span>
      </div>
      {isOnline && forceOffline && onDisableForceOffline && (
        <button
          type="button"
          onClick={onDisableForceOffline}
          className="min-h-[36px] rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 px-3 py-1 text-xs font-semibold text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
        >
          Volver a modo en línea
        </button>
      )}
    </div>
  );
};
