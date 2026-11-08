import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { WifiOff, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { OFFLINE_TOAST_DURATION_MS } from '../utils/pwaHelpers';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const [showToast, setShowToast] = useState<boolean>(() => !isOnline);
  const [headerSlot, setHeaderSlot] = useState<HTMLElement | null>(null);

  // Locate the header badge slot when offline
  useEffect(() => {
    if (isOnline || typeof document === 'undefined') {
      return;
    }
    const slot = document.getElementById('pg-header-offline-slot');
    setHeaderSlot(slot);
  }, [isOnline]);

  // Trigger the 2.4s toast whenever the app enters offline mode
  useEffect(() => {
    if (isOnline) {
      setShowToast(false);
      return;
    }
    setShowToast(true);
  }, [isOnline]);

  // Auto-collapse the toast into the small badge after 2.4s (OFFLINE_TOAST_DURATION_MS)
  useEffect(() => {
    if (isOnline || !showToast) {
      return;
    }
    const timer = window.setTimeout(() => {
      setShowToast(false);
    }, OFFLINE_TOAST_DURATION_MS);

    return () => window.clearTimeout(timer);
  }, [isOnline, showToast]);

  if (isOnline) return null;

  const badgeButton = (
    <button
      type="button"
      onClick={() => setShowToast(true)}
      data-testid="offline-badge"
      data-offline-phase={showToast ? 'toast' : 'badge'}
      aria-label="Working Offline — Click to show status details"
      title="⚡ Working Offline — Cached studio & WebAudio synth active (Click to show status banner)"
      className="no-print inline-flex items-center justify-center gap-1 px-1.5 sm:px-2 py-1 min-h-[36px] md:min-h-0 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-[11px] font-mono font-extrabold text-amber-300 transition-all whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
      <span className="hidden sm:inline">⚡ Working Offline</span>
      <span
        aria-hidden="true"
        className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0"
      />
    </button>
  );

  return (
    <>
      {/* Small persistent badge: docked in Header utility bar (or compact corner fallback if Header is hidden) */}
      {headerSlot ? (
        createPortal(badgeButton, headerSlot)
      ) : (
        !showToast && (
          <div className="no-print fixed bottom-[calc(var(--pg-bottom-shell-h,var(--pg-dock-height,88px))+env(safe-area-inset-bottom,0px)+10px)] md:bottom-3 left-3 z-40">
            {badgeButton}
          </div>
        )
      )}

      {/* Temporary 2.4s Toast Box */}
      {showToast && (
        <div
          role="status"
          aria-live="polite"
          data-testid="offline-indicator"
          className="no-print fixed bottom-[calc(var(--pg-bottom-shell-h,var(--pg-dock-height,88px))+env(safe-area-inset-bottom,0px)+12px)] md:bottom-4 left-3 md:left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-500/95 border border-amber-300 px-3.5 py-2 text-xs font-mono font-extrabold text-slate-950 shadow-2xl backdrop-blur-md transition-all"
        >
          <span className="h-2 w-2 rounded-full bg-slate-950 animate-pulse shrink-0" />
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Offline Mode — Cached studio &amp; WebAudio synth active.</span>
          <button
            type="button"
            onClick={() => setShowToast(false)}
            aria-label="Minimize offline notification to badge"
            title="Minimize to compact badge"
            className="ml-1 p-0.5 rounded hover:bg-slate-950/15 text-slate-950/80 hover:text-slate-950 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </>
  );
};
