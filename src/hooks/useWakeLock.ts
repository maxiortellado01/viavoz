import {useEffect} from 'react';

interface WakeLockSentinelLike {
  release: () => Promise<void>;
}

export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined') return;
    const nav = navigator as Navigator & {
      wakeLock?: {request: (type: 'screen') => Promise<WakeLockSentinelLike>};
    };
    if (!nav.wakeLock) return;

    let disposed = false;
    let sentinel: WakeLockSentinelLike | null = null;

    const acquire = async () => {
      if (disposed || document.visibilityState !== 'visible') return;
      try {
        if (sentinel) return;
        const next = await nav.wakeLock!.request('screen');
        if (disposed) {
          void next.release().catch(() => {});
          return;
        }
        sentinel = next;
      } catch {
        // Ignore on unsupported Android WebViews or low-power mode
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        sentinel = null;
        void acquire();
      }
    };

    void acquire();
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', handleVisibility);
      if (sentinel) {
        void sentinel.release().catch(() => {});
        sentinel = null;
      }
    };
  }, [active]);
}
