import {RefreshCw} from 'lucide-react';
import React from 'react';
import type {UpdateStatus} from '../hooks/useAppUpdater';

interface AppUpdateNoticeProps {
  status: UpdateStatus;
  onApplyUpdate: () => void;
}

export const AppUpdateNotice: React.FC<AppUpdateNoticeProps> = ({
  status,
  onApplyUpdate,
}) => {
  if (status !== 'ready') return null;

  return (
    <div
      role="status"
      className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 px-4 py-3 text-sm text-slate-900 dark:text-blue-100"
    >
      <div className="flex items-center gap-2.5">
        <RefreshCw className="h-4 w-4 shrink-0 text-[#1D4ED8] dark:text-blue-400" aria-hidden="true" />
        <span>
          Nueva actualización descargada desde el servidor. Aplica para ver los cambios.
        </span>
      </div>
      <button
        type="button"
        onClick={onApplyUpdate}
        className="min-h-[38px] rounded-xl bg-[#1D4ED8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1E40AF] whitespace-nowrap shrink-0"
      >
        Actualizar ahora
      </button>
    </div>
  );
};
