export type InstallPlatformType =
  | 'android-chrome'
  | 'ios-safari'
  | 'desktop-chrome'
  | 'other';

export interface PlatformInstallGuide {
  platform: InstallPlatformType;
  headline: string;
  steps: string[];
  iframeNote: string | null;
}

export const PWA_OFFLINE_CACHE_NAME = 'pedalgogue-offline-shell-v1';

export const PWA_CORE_ASSET_URLS: string[] = [
  '/',
  '/index.html',
  '/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/pwa-maskable-512x512.png',
  '/apple-touch-icon.png',
  '/manifest.webmanifest',
];

export function detectPlatformInstallGuide(
  userAgent: string,
  isInIframe: boolean
): PlatformInstallGuide {
  const ua = (userAgent || '').toLowerCase();
  const isIOS = /iphone|ipad|ipod/.test(ua);
  const isAndroid = /android/.test(ua);
  const isChromium = /chrome|chromium|crios|edg/.test(ua);

  const iframeNote = isInIframe
    ? 'Tip: If your browser hides the native install prompt inside a preview frame, open the standalone app URL in a new browser tab first to trigger one-tap Chrome/Android installation.'
    : null;

  if (isAndroid) {
    return {
      platform: 'android-chrome',
      headline: 'Install on Android (Chrome)',
      steps: [
        'Tap "Trigger Native Install Prompt" below if available, or tap the Chrome ⋮ menu (top-right).',
        'Select "Add to Home screen" or "Install app".',
        'Confirm "Install" to add Pedalgogue to your Android app drawer with full offline audio & copedent support.',
      ],
      iframeNote,
    };
  }

  if (isIOS) {
    return {
      platform: 'ios-safari',
      headline: 'Install on iPhone / iPad (Safari)',
      steps: [
        'Tap the Share button (square with upward arrow) in the Safari toolbar.',
        'Scroll down the share sheet and tap "Add to Home Screen".',
        'Tap "Add" in the top-right corner to launch Pedalgogue full-screen like a native studio app.',
      ],
      iframeNote,
    };
  }

  if (isChromium) {
    return {
      platform: 'desktop-chrome',
      headline: 'Install on Chrome / Edge (Desktop & Chromebook)',
      steps: [
        'Click the Install icon (monitor with down-arrow) on the right side of the Chrome address bar, or click Chrome ⋮ → "Cast, save, and share" → "Install page as app...".',
        'Confirm "Install" to launch Pedalgogue in its own standalone studio window and enable offline access.',
      ],
      iframeNote,
    };
  }

  return {
    platform: 'other',
    headline: 'Install or Save for Offline Use',
    steps: [
      'Open this application in Google Chrome (Desktop or Android) or Safari (iOS) for standalone home-screen installation.',
      'Use "Store / Refresh Offline Cache Now" below to snapshot the entire workstation, copedents, and synth engine for offline use in this browser.',
    ],
    iframeNote,
  };
}

export interface OfflineReadinessSummary {
  status: 'offline-active' | 'ready' | 'warming';
  badgeLabel: string;
  detailText: string;
}

export const OFFLINE_TOAST_DURATION_MS = 2400;

export type OfflineIndicatorPhase = 'hidden' | 'toast' | 'badge';

export function resolveOfflineIndicatorPhase(
  isOnline: boolean,
  elapsedOfflineMs: number,
  manuallyDismissedToast = false
): OfflineIndicatorPhase {
  if (isOnline) {
    return 'hidden';
  }
  if (manuallyDismissedToast || elapsedOfflineMs >= OFFLINE_TOAST_DURATION_MS) {
    return 'badge';
  }
  return 'toast';
}

export function getOfflineCacheSummary(
  cachedResourceCount: number,
  isServiceWorkerReady: boolean,
  isOnline: boolean,
  isShellVerified?: boolean
): OfflineReadinessSummary {
  if (!isOnline) {
    return {
      status: 'offline-active',
      badgeLabel: 'Offline Mode Active',
      detailText: `Running 100% locally from cached studio assets (${Math.max(1, cachedResourceCount)} resources + WebAudio synth engine).`,
    };
  }

  const verifiedReady =
    typeof isShellVerified === 'boolean'
      ? isShellVerified
      : isServiceWorkerReady || cachedResourceCount > 0;

  if (verifiedReady) {
    return {
      status: 'ready',
      badgeLabel: 'Offline Ready',
      detailText: `Pedalgogue is saved in your browser cache (${Math.max(1, cachedResourceCount)} verified app & font resources). Keep this tab open or add to Home Screen to use without Wi-Fi.`,
    };
  }

  return {
    status: 'warming',
    badgeLabel: 'Cache for Offline',
    detailText: 'Click "Store / Refresh Offline Cache Now" to snapshot all current studio scripts, styles, and icons for offline use.',
  };
}

/**
 * Extracts built Vite/bundled same-origin JS & CSS asset paths (e.g. /assets/index-*.js)
 * from index.html markup so pre-caching never misses the main application bundle.
 */
export function extractSameOriginBundleAssetsFromHtml(html: string): string[] {
  if (!html) return [];
  const results = new Set<string>();
  const attrRegex = /(?:src|href)=["'](\/(?:assets|src)\/[^"']+)["']/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(html)) !== null) {
    if (match[1]) {
      results.add(match[1]);
    }
  }
  return Array.from(results);
}

/**
 * Guard against returning a cached opaque (status 0, mode 'no-cors') Google Fonts response
 * to a standard CORS stylesheet or font request, which crashes FetchEvent with net::ERR_FAILED.
 */
export function shouldServeCachedFontResponse(params: {
  isCachedOpaque: boolean;
  requestMode: string;
}): boolean {
  if (params.isCachedOpaque && params.requestMode !== 'no-cors') {
    return false;
  }
  return true;
}

/**
 * Evaluates URLs present in CacheStorage to verify that BOTH the HTML entry shell
 * ('/' or '/index.html') AND at least one core JS/CSS app bundle are actually cached.
 */
export function evaluateOfflineShellCacheUrls(
  cachedUrls: string[],
  origin = 'http://localhost:3000'
): {
  isShellVerified: boolean;
  hasIndexHtml: boolean;
  hasAppBundle: boolean;
  validAssetCount: number;
} {
  let hasIndexHtml = false;
  let hasAppBundle = false;
  let validAssetCount = 0;

  for (const raw of cachedUrls) {
    try {
      const parsed = new URL(raw, origin);
      if (parsed.origin !== origin) continue;
      validAssetCount += 1;
      const pathname = parsed.pathname;
      if (pathname === '/' || pathname === '/index.html') {
        hasIndexHtml = true;
      }
      if (
        pathname.startsWith('/assets/') ||
        pathname.endsWith('.js') ||
        pathname.endsWith('.tsx') ||
        pathname.endsWith('.ts') ||
        pathname.endsWith('.css')
      ) {
        hasAppBundle = true;
      }
    } catch {
      // Ignore malformed URLs
    }
  }

  return {
    isShellVerified: hasIndexHtml && hasAppBundle,
    hasIndexHtml,
    hasAppBundle,
    validAssetCount,
  };
}

export interface HeaderOfflinePillState {
  state: 'working-offline' | 'offline-ready' | 'cache-incomplete';
  pillLabel: string;
  shortLabel: string;
  popoverText: string;
}

/**
 * Computes the truthful 3-state Offline Status Pill required by Section 3.2:
 * - When Actively Offline (navigator.onLine === false): "⚡ Working Offline"
 * - When Online & Cache-Verified (isShellVerified === true): "✓ Offline Ready"
 * - When Online & Cache Incomplete (!isShellVerified): "📥 Cache for Offline"
 */
export function resolveHeaderOfflinePillState(params: {
  isOnline: boolean;
  isShellVerified: boolean;
  cachedResourceCount?: number;
}): HeaderOfflinePillState {
  if (!params.isOnline) {
    return {
      state: 'working-offline',
      pillLabel: '⚡ Working Offline',
      shortLabel: 'Working Offline',
      popoverText:
        'Working Offline — Running 100% locally from cached studio assets and the client-side WebAudio synthesizer.',
    };
  }

  if (params.isShellVerified) {
    return {
      state: 'offline-ready',
      pillLabel: '✓ Offline Ready',
      shortLabel: 'Offline Ready',
      popoverText:
        'Pedalgogue is saved in your browser cache. Keep this tab open or add to Home Screen to use without Wi-Fi.',
    };
  }

  return {
    state: 'cache-incomplete',
    pillLabel: '📥 Cache for Offline',
    shortLabel: 'Cache for Offline',
    popoverText:
      'Click to pre-cache the core HTML, JS, CSS, and copedent engine so Pedalgogue works without Wi-Fi.',
  };
}


