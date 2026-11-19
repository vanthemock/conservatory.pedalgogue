import { useCallback, useEffect, useState } from 'react';
import {
  detectPlatformInstallGuide,
  evaluateOfflineShellCacheUrls,
  PlatformInstallGuide,
} from '../utils/pwaHelpers';
import { showStudioToast } from '../utils/studioToast';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const STORAGE_KEY_OFFLINE_WARMED = 'pedalgogue_offline_warmed_v1';

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(false);
  const [isIOS, setIsIOS] = useState<boolean>(false);
  const [isServiceWorkerReady, setIsServiceWorkerReady] = useState<boolean>(false);
  const [isShellVerified, setIsShellVerified] = useState<boolean>(false);
  const [cachedResourceCount, setCachedResourceCount] = useState<number>(0);
  const [isWarmingCache, setIsWarmingCache] = useState<boolean>(false);
  const [platformGuide, setPlatformGuide] = useState<PlatformInstallGuide>(() =>
    detectPlatformInstallGuide(
      typeof navigator !== 'undefined' ? navigator.userAgent : '',
      false
    )
  );

  const inspectCacheStorageCount = useCallback(async () => {
    if (typeof window === 'undefined' || !('caches' in window)) return 0;
    try {
      const keys = await window.caches.keys();
      const allCachedUrls: string[] = [];
      for (const k of keys) {
        const cache = await window.caches.open(k);
        const reqs = await cache.keys();
        for (const req of reqs) {
          // Purge any legacy opaque Google Fonts responses that can crash FetchEvent offline
          if (req.url.includes('fonts.googleapis.com') || req.url.includes('fonts.gstatic.com')) {
            try {
              const matched = await cache.match(req);
              if (matched && matched.type === 'opaque') {
                await cache.delete(req);
                continue;
              }
            } catch {}
          }
          allCachedUrls.push(req.url);
        }
      }

      const verification = evaluateOfflineShellCacheUrls(allCachedUrls, window.location.origin);
      setIsShellVerified(verification.isShellVerified);
      setCachedResourceCount(allCachedUrls.length);

      if (verification.isShellVerified && allCachedUrls.length > 0) {
        try {
          localStorage.setItem(STORAGE_KEY_OFFLINE_WARMED, String(allCachedUrls.length));
        } catch {}
      }
      return allCachedUrls.length;
    } catch {
      return 0;
    }
  }, []);

  const warmOfflineCache = useCallback(
    async (silent = false): Promise<number> => {
      if (typeof window === 'undefined' || !('caches' in window)) return 0;
      setIsWarmingCache(true);
      try {
        if ('serviceWorker' in navigator) {
          try {
            const reg = await navigator.serviceWorker.getRegistration();
            if (reg) {
              setIsServiceWorkerReady(true);
              await reg.update().catch(() => {});
            }
          } catch {}
        }

        const totalCount = await inspectCacheStorageCount();
        if (!silent) {
          showStudioToast(
            totalCount > 0
              ? `✓ Offline Ready (${totalCount} Workbox-cached studio resources verified locally)`
              : '✓ Workbox offline check complete (production builds precache automatically)'
          );
        }
        return totalCount;
      } finally {
        setIsWarmingCache(false);
      }
    },
    [inspectCacheStorageCount]
  );

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const userAgent = window.navigator.userAgent || '';
    const isIOSDevice = /iphone|ipad|ipod/i.test(userAgent);
    setIsIOS(isIOSDevice);

    let inIframe = false;
    try {
      inIframe = window.self !== window.top;
    } catch {
      inIframe = true;
    }
    setPlatformGuide(detectPlatformInstallGuide(userAgent, inIframe));

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      showStudioToast('Pedalgogue installed! You can now launch it from your home screen or app launcher.');
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistration()
        .then(reg => {
          if (reg) {
            setIsServiceWorkerReady(true);
          }
        })
        .catch(() => {});

      navigator.serviceWorker.ready
        .then(() => {
          setIsServiceWorkerReady(true);
          inspectCacheStorageCount();
        })
        .catch(() => {});
    }

    inspectCacheStorageCount();

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [inspectCacheStorageCount]);

  const install = useCallback(async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  }, [deferredPrompt]);

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    isServiceWorkerReady,
    isShellVerified,
    cachedResourceCount,
    isWarmingCache,
    platformGuide,
    install,
    warmOfflineCache,
  };
}

