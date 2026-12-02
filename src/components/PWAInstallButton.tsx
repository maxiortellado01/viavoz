import {Smartphone} from 'lucide-react';
import React from 'react';
import {isCapacitorNativeAndroid} from '../services/nativeSpeechBridge';

interface PWAInstallButtonProps {
  onOpenOfflineHub?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  onOpenOfflineHub,
}) => {
  const isNativeApk = isCapacitorNativeAndroid();

  return (
    <button
      type="button"
      onClick={onOpenOfflineHub}
      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 transition-colors hover:bg-slate-50 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
    >
      <Smartphone
        className={`h-4 w-4 shrink-0 ${
          isNativeApk
            ? 'text-[#047857] dark:text-emerald-400'
            : 'text-[#1D4ED8] dark:text-blue-400'
        }`}
        aria-hidden="true"
      />
      {isNativeApk ? 'APK Android' : 'Obtener APK'}
    </button>
  );
};
