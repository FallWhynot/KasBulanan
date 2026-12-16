import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

export type UpdateCheckStatus =
  | 'idle'
  | 'checking'
  | 'available'
  | 'up-to-date'
  | 'offline'
  | 'unsupported';

const AUTO_CHECK_INTERVAL_MS = 30 * 60 * 1000;

export interface PwaUpdaterState {
  appVersion: string;
  needRefresh: boolean;
  offlineReady: boolean;
  isDismissed: boolean;
  isUpdating: boolean;
  checkStatus: UpdateCheckStatus;
  lastCheckedAt: number | null;
  applyUpdate: () => Promise<void>;
  checkForUpdate: () => Promise<void>;
  dismissBanner: () => void;
}

export function usePwaUpdater(): PwaUpdaterState {
  const [needRefresh, setNeedRefresh] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [checkStatus, setCheckStatus] = useState<UpdateCheckStatus>('idle');
  const [lastCheckedAt, setLastCheckedAt] = useState<number | null>(null);

  const registrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const updateSWRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(
    null
  );

  const triggerBackgroundCheck = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) return;
    const reg = registrationRef.current;
    if (!reg) return;
    try {
      await reg.update();
      setLastCheckedAt(Date.now());
    } catch {
      // Abaikan kegagalan jaringan saat pengecekan latar belakang.
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      setCheckStatus('unsupported');
      return;
    }

    const updateSW = registerSW({
      immediate: true,
      onNeedRefresh() {
        setNeedRefresh(true);
        setIsDismissed(false);
        setCheckStatus('available');
      },
      onOfflineReady() {
        setOfflineReady(true);
      },
      onRegisteredSW(_swUrl, registration) {
        if (!registration) return;
        registrationRef.current = registration;
        void registration.update().catch(() => undefined);
      },
    });

    updateSWRef.current = updateSW;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void triggerBackgroundCheck();
      }
    };

    const handleOnline = () => {
      void triggerBackgroundCheck();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('online', handleOnline);
    const intervalId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void triggerBackgroundCheck();
      }
    }, AUTO_CHECK_INTERVAL_MS);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('online', handleOnline);
      window.clearInterval(intervalId);
    };
  }, [triggerBackgroundCheck]);

  const checkForUpdate = useCallback(async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setCheckStatus('offline');
      return;
    }

    const reg =
      registrationRef.current ??
      ('serviceWorker' in navigator
        ? ((await navigator.serviceWorker.getRegistration()) ?? null)
        : null);

    if (!reg) {
      setCheckStatus('unsupported');
      return;
    }

    registrationRef.current = reg;
    setCheckStatus('checking');

    try {
      await reg.update();
      setLastCheckedAt(Date.now());

      if (reg.waiting) {
        setNeedRefresh(true);
        setIsDismissed(false);
        setCheckStatus('available');
        return;
      }

      if (reg.installing) {
        const installingWorker = reg.installing;
        installingWorker.addEventListener('statechange', () => {
          if (
            installingWorker.state === 'installed' &&
            navigator.serviceWorker.controller
          ) {
            setNeedRefresh(true);
            setIsDismissed(false);
            setCheckStatus('available');
          }
        });
        return;
      }

      setCheckStatus(needRefresh ? 'available' : 'up-to-date');
    } catch {
      setCheckStatus('offline');
    }
  }, [needRefresh]);

  const applyUpdate = useCallback(async () => {
    setIsUpdating(true);
    let reloaded = false;
    const doReload = () => {
      if (reloaded) return;
      reloaded = true;
      window.location.reload();
    };

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('controllerchange', doReload, {
        once: true,
      });
    }

    const fallbackTimer = window.setTimeout(doReload, 1800);

    try {
      const reg = registrationRef.current;
      if (reg?.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
      }
      if (updateSWRef.current) {
        await updateSWRef.current(true);
      } else {
        window.clearTimeout(fallbackTimer);
        doReload();
      }
    } catch {
      window.clearTimeout(fallbackTimer);
      doReload();
    }
  }, []);

  const dismissBanner = useCallback(() => {
    setIsDismissed(true);
  }, []);

  return {
    appVersion: __APP_VERSION__,
    needRefresh,
    offlineReady,
    isDismissed,
    isUpdating,
    checkStatus,
    lastCheckedAt,
    applyUpdate,
    checkForUpdate,
    dismissBanner,
  };
}
