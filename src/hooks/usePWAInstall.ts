import { useCallback, useEffect, useState } from 'react';
import {
  PWA_CORE_ASSET_URLS,
  PWA_OFFLINE_CACHE_NAME,
  detectPlatformInstallGuide,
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
  const [cachedResourceCount, setCachedResourceCount] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_OFFLINE_WARMED);
      return saved ? parseInt(saved, 10) || 0 : 0;
    } catch {
      return 0;
    }
  });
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
      let total = 0;
      for (const k of keys) {
        const cache = await window.caches.open(k);
        const reqs = await cache.keys();
        total += reqs.length;
      }
      if (total > 0) {
        setCachedResourceCount(total);
        try {
          localStorage.setItem(STORAGE_KEY_OFFLINE_WARMED, String(total));
        } catch {}
      }
      return total;
    } catch {
      return 0;
    }
  }, []);

  useEffect(() => {
    // Detect standalone mode (already installed)
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    // Detect iOS and iframe context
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

    // Register / inspect Service Worker & Cache Storage
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistration().then(reg => {
        if (reg) {
          setIsServiceWorkerReady(true);
        }
      }).catch(() => {});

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

  const warmOfflineCache = useCallback(async (): Promise<number> => {
    if (typeof window === 'undefined') return 0;
    setIsWarmingCache(true);
    try {
      const urlsToCache = new Set<string>(PWA_CORE_ASSET_URLS);

      // Collect currently loaded same-origin scripts, stylesheets, and icons from DOM
      document
        .querySelectorAll<HTMLScriptElement | HTMLLinkElement>('script[src], link[rel="stylesheet"][href], link[rel="icon"][href], link[rel="apple-touch-icon"][href]')
        .forEach(el => {
          const rawUrl = (el as HTMLScriptElement).src || (el as HTMLLinkElement).href;
          if (rawUrl) {
            try {
              const parsed = new URL(rawUrl, window.location.origin);
              if (parsed.origin === window.location.origin || parsed.hostname.includes('fonts.g')) {
                urlsToCache.add(parsed.href);
              }
            } catch {}
          }
        });

      let storedCount = 0;
      if ('caches' in window) {
        const cache = await window.caches.open(PWA_OFFLINE_CACHE_NAME);
        await Promise.all(
          Array.from(urlsToCache).map(async url => {
            try {
              const res = await fetch(url, { cache: 'reload' });
              if (res.ok || res.type === 'opaque') {
                await cache.put(url, res.clone());
                storedCount += 1;
              }
            } catch {}
          })
        );
      }

      const totalCount = (await inspectCacheStorageCount()) || Math.max(storedCount, urlsToCache.size);
      setCachedResourceCount(totalCount);
      setIsServiceWorkerReady(true);
      try {
        localStorage.setItem(STORAGE_KEY_OFFLINE_WARMED, String(totalCount));
      } catch {}
      showStudioToast(
        `Offline cache updated (${totalCount} studio assets, copedents & synth engine stored locally)`
      );
      return totalCount;
    } finally {
      setIsWarmingCache(false);
    }
  }, [inspectCacheStorageCount]);

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    isServiceWorkerReady,
    cachedResourceCount,
    isWarmingCache,
    platformGuide,
    install,
    warmOfflineCache,
  };
}
