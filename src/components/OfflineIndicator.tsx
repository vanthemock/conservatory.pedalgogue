import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="offline-indicator"
      className="no-print fixed bottom-[calc(var(--pg-bottom-shell-h,var(--pg-dock-height,88px))+env(safe-area-inset-bottom,0px)+12px)] md:bottom-4 left-3 md:left-4 z-50 flex items-center gap-2 rounded-xl bg-amber-500/95 border border-amber-300 px-3.5 py-2 text-xs font-mono font-extrabold text-slate-950 shadow-2xl backdrop-blur-md"
    >
      <span className="h-2 w-2 rounded-full bg-slate-950 animate-pulse shrink-0" />
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline Mode — Cached studio &amp; WebAudio synth active.</span>
    </div>
  );
};
