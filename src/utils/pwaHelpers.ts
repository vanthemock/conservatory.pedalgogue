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
  isOnline: boolean
): OfflineReadinessSummary {
  if (!isOnline) {
    return {
      status: 'offline-active',
      badgeLabel: 'Offline Mode Active',
      detailText: `Running 100% locally from cached studio assets (${Math.max(1, cachedResourceCount)} resources + WebAudio synth engine).`,
    };
  }

  if (isServiceWorkerReady || cachedResourceCount > 0) {
    return {
      status: 'ready',
      badgeLabel: 'Offline Ready',
      detailText: `Service Worker & Cache Storage active (${Math.max(1, cachedResourceCount)} app & font resources stored for offline use).`,
    };
  }

  return {
    status: 'warming',
    badgeLabel: 'Offline Cache Standby',
    detailText: 'Click "Store / Refresh Offline Cache Now" to snapshot all current studio scripts, styles, and icons for offline use.',
  };
}

