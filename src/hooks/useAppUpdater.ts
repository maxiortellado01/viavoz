import {useCallback, useEffect, useState} from 'react';
import {registerSW} from 'virtual:pwa-register';
import {isNativeCapacitorRuntime} from '../services/nativeSpeechBridge';

export type UpdateStatus =
  | 'idle'
  | 'checking'
  | 'up-to-date'
  | 'ready'
  | 'unsupported';

let swRegistration: ServiceWorkerRegistration | null = null;
let updateSWFn: ((reloadPage?: boolean) => Promise<void>) | null = null;
const listeners = new Set<(status: UpdateStatus) => void>();
let currentStatus: UpdateStatus = 'idle';
let initialized = false;

function notify(status: UpdateStatus) {
  currentStatus = status;
  listeners.forEach((cb) => cb(status));
}

export function initAppUpdater() {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  // Inside the native Android APK, assets are bundled inside Capacitor directly.
  if (isNativeCapacitorRuntime()) {
    notify('unsupported');
    return;
  }

  if (!('serviceWorker' in navigator)) {
    notify('unsupported');
    return;
  }

  updateSWFn = registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      swRegistration = registration;

      window.setInterval(() => {
        if (navigator.onLine) {
          void registration.update();
        }
      }, 30 * 60 * 1000);
    },
    onNeedRefresh() {
      notify('ready');
    },
    onOfflineReady() {
      if (currentStatus === 'idle') {
        notify('up-to-date');
      }
    },
  });

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    notify('ready');
  });

  const handleResumeCheck = () => {
    if (
      document.visibilityState === 'visible' &&
      navigator.onLine &&
      swRegistration
    ) {
      void swRegistration.update();
    }
  };

  window.addEventListener('online', () => {
    if (swRegistration) void swRegistration.update();
  });
  document.addEventListener('visibilitychange', handleResumeCheck);
}

export function useAppUpdater() {
  const [status, setStatus] = useState<UpdateStatus>(currentStatus);

  useEffect(() => {
    initAppUpdater();
    setStatus(currentStatus);
    const handler = (s: UpdateStatus) => setStatus(s);
    listeners.add(handler);
    return () => {
      listeners.delete(handler);
    };
  }, []);

  const checkForUpdates = useCallback(async () => {
    if (isNativeCapacitorRuntime() || !('serviceWorker' in navigator)) {
      notify('unsupported');
      return;
    }
    notify('checking');
    try {
      const reg =
        swRegistration || (await navigator.serviceWorker.getRegistration());
      if (reg) {
        swRegistration = reg;
        await reg.update();
        if (reg.waiting) {
          notify('ready');
          return;
        }
      }
      notify('up-to-date');
    } catch {
      notify('idle');
    }
  }, []);

  const applyUpdate = useCallback(async () => {
    if (updateSWFn) {
      await updateSWFn(true);
    } else {
      window.location.reload();
    }
  }, []);

  return {
    status,
    checkForUpdates,
    applyUpdate,
  };
}
