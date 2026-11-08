import { useCallback, useEffect, useState } from 'react';
import {
  PWA_CORE_ASSET_URLS,
  PWA_OFFLINE_CACHE_NAME,
  detectPlatformInstallGuide,
  evaluateOfflineShellCacheUrls,
  extractSameOriginBundleAssetsFromHtml,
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
        const sameOriginUrls = new Set<string>(PWA_CORE_ASSET_URLS);
        const externalFontUrls = new Set<string>();

        // 1. Collect loaded scripts, stylesheets, and icons from the live DOM,
        //    strictly separating same-origin assets from external Google Fonts CDNs.
        document
          .querySelectorAll<HTMLScriptElement | HTMLLinkElement>(
            'script[src], link[rel="stylesheet"][href], link[rel="icon"][href], link[rel="apple-touch-icon"][href]'
          )
          .forEach(el => {
            const rawUrl = (el as HTMLScriptElement).src || (el as HTMLLinkElement).href;
            if (!rawUrl) return;
            try {
              const parsed = new URL(rawUrl, window.location.origin);
              if (parsed.origin === window.location.origin) {
                sameOriginUrls.add(parsed.pathname + parsed.search);
              } else if (
                parsed.hostname.includes('fonts.googleapis.com') ||
                parsed.hostname.includes('fonts.gstatic.com')
              ) {
                externalFontUrls.add(parsed.href);
              }
            } catch {}
          });

        // 2. Fetch /index.html and discover any built /assets/* JS & CSS bundles
        try {
          const indexRes = await fetch('/index.html', { cache: 'no-cache' });
          if (indexRes.ok) {
            const htmlText = await indexRes.text();
            for (const bundlePath of extractSameOriginBundleAssetsFromHtml(htmlText)) {
              sameOriginUrls.add(bundlePath);
            }
          }
        } catch {}

        const cache = await window.caches.open(PWA_OFFLINE_CACHE_NAME);
        let storedCount = 0;

        // 3. Cache same-origin app shell & bundles first so a CDN hiccup can NEVER abort core caching
        await Promise.all(
          Array.from(sameOriginUrls).map(async urlPath => {
            try {
              const res = await fetch(urlPath, { cache: 'no-cache' });
              if (res.ok && res.type !== 'opaque') {
                await cache.put(urlPath, res.clone());
                storedCount += 1;
              }
            } catch {}
          })
        );

        // 4. Independently cache Google Fonts using explicit CORS mode (never storing opaque status 0 responses!)
        for (const fontUrl of externalFontUrls) {
          try {
            const res = await fetch(fontUrl, { mode: 'cors', credentials: 'omit' });
            if (res.ok && res.type !== 'opaque') {
              await cache.put(fontUrl, res.clone());
              storedCount += 1;
            }
          } catch {
            // Ignore font CDN errors offline or under strict firewall; system fonts act as fallback
          }
        }

        const totalCount = (await inspectCacheStorageCount()) || storedCount;
        setIsServiceWorkerReady(true);
        if (!silent) {
          showStudioToast(
            `✓ Offline Ready (${totalCount} verified studio assets, copedents & synth engine stored locally)`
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
          } else if (navigator.onLine) {
            navigator.serviceWorker.register('/sw.js').catch(() => {});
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

    // Verify existing cache on mount; if online and shell isn't cached yet, warm same-origin shell silently
    inspectCacheStorageCount().then(count => {
      if (navigator.onLine && count === 0) {
        warmOfflineCache(true).catch(() => {});
      }
    });

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, [inspectCacheStorageCount, warmOfflineCache]);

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

