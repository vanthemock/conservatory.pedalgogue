import React from 'react';

interface WakeLockSentinelLike {
  released?: boolean;
  release: () => Promise<void>;
}

/**
 * Keeps mobile/tablet screens awake via the Screen Wake Lock API during
 * Bandstand viewing or active playback, releasing automatically when idle.
 */
export function useScreenWakeLock(enabled: boolean): {
  isSupported: boolean;
  isLocked: boolean;
} {
  const sentinelRef = React.useRef<WakeLockSentinelLike | null>(null);
  const [isLocked, setIsLocked] = React.useState(false);
  const isSupported =
    typeof navigator !== 'undefined' &&
    Boolean((navigator as unknown as { wakeLock?: { request?: unknown } }).wakeLock?.request);

  React.useEffect(() => {
    if (!enabled || !isSupported || typeof document === 'undefined') {
      if (sentinelRef.current) {
        sentinelRef.current.release().catch(() => {});
        sentinelRef.current = null;
      }
      setIsLocked(false);
      return;
    }

    let cancelled = false;

    const acquire = async () => {
      if (cancelled || document.visibilityState !== 'visible') return;
      try {
        const wl = (navigator as unknown as { wakeLock: { request: (t: 'screen') => Promise<WakeLockSentinelLike> } }).wakeLock;
        const sent = await wl.request('screen');
        if (cancelled) {
          sent.release().catch(() => {});
          return;
        }
        sentinelRef.current = sent;
        setIsLocked(true);
      } catch {
        if (!cancelled) setIsLocked(false);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        acquire();
      }
    };

    acquire();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (sentinelRef.current) {
        sentinelRef.current.release().catch(() => {});
        sentinelRef.current = null;
      }
      setIsLocked(false);
    };
  }, [enabled, isSupported]);

  return { isSupported, isLocked };
}
