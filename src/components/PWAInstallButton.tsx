import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, CheckCircle2, Smartphone, Monitor, HardDriveDownload, X, ExternalLink, WifiOff } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { getOfflineCacheSummary, resolveHeaderOfflinePillState } from '../utils/pwaHelpers';

interface PWAInstallButtonProps {
  variant?: 'header' | 'settings';
  onActionComplete?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
  onActionComplete,
}) => {
  const {
    isInstallable,
    isInstalled,
    isServiceWorkerReady,
    isShellVerified,
    cachedResourceCount,
    isWarmingCache,
    platformGuide,
    install,
    warmOfflineCache,
  } = usePWAInstall();
  const isOnline = useOnlineStatus();
  const [showModal, setShowModal] = useState(false);

  // If already running as an installed standalone PWA on header, or when offline (where the compact ⚡ Working Offline badge is shown in header), hide the header install button
  if ((isInstalled || !isOnline) && variant === 'header') {
    return null;
  }

  const offlineSummary = getOfflineCacheSummary(
    cachedResourceCount,
    isServiceWorkerReady,
    isOnline,
    isShellVerified
  );

  const pillState = resolveHeaderOfflinePillState({
    isOnline,
    isShellVerified,
    cachedResourceCount,
  });

  const handlePrimaryClick = async () => {
    if (!isShellVerified && isOnline) {
      await warmOfflineCache(false);
    }
    if (isInstallable) {
      const accepted = await install();
      if (accepted) {
        onActionComplete?.();
        return;
      }
    }
    setShowModal(true);
  };

  return (
    <>
      {variant === 'header' ? (
        <button
          type="button"
          onClick={handlePrimaryClick}
          data-testid="pwa-install-btn"
          data-offline-pill-state={pillState.state}
          aria-label={isInstallable ? 'Install App' : pillState.pillLabel}
          title={pillState.popoverText}
          className={`inline-flex items-center justify-center gap-1 px-1.5 sm:px-2 py-1 min-h-[36px] md:min-h-0 rounded-md border text-xs font-mono font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
            isInstallable
              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 border-amber-300 shadow-xs'
              : pillState.state === 'offline-ready'
              ? 'bg-slate-900 hover:bg-slate-800 text-emerald-300 border-emerald-500/40'
              : 'bg-slate-900 hover:bg-slate-800 text-sky-300 border-sky-500/40'
          }`}
        >
          {pillState.state === 'offline-ready' && !isInstallable ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          ) : (
            <Download className="w-3.5 h-3.5 shrink-0" />
          )}
          <span className="hidden lg:inline">
            {isInstallable
              ? 'Install App'
              : isWarmingCache
              ? 'Caching...'
              : pillState.shortLabel}
          </span>
          {isShellVerified && (
            <span
              aria-hidden="true"
              className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
              title={pillState.popoverText}
            />
          )}
        </button>
      ) : (
        <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Install App &amp; Offline Storage
            </span>
            <span
              data-testid="settings-offline-status-badge"
              className={`px-1.5 py-0.5 rounded text-[10px] font-extrabold ${
                offlineSummary.status === 'ready'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : offlineSummary.status === 'offline-active'
                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                  : 'bg-slate-800 text-slate-300 border border-slate-700'
              }`}
            >
              {offlineSummary.badgeLabel}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              data-testid="settings-pwa-install-btn"
              onClick={handlePrimaryClick}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-300 font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              <span>{isInstalled ? 'Installed Guide' : 'Install App'}</span>
            </button>
            <button
              type="button"
              data-testid="settings-pwa-cache-btn"
              disabled={isWarmingCache}
              onClick={async () => {
                await warmOfflineCache();
              }}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 font-bold cursor-pointer disabled:opacity-50"
            >
              <HardDriveDownload className="w-3.5 h-3.5 shrink-0" />
              <span>{isWarmingCache ? 'Caching...' : 'Save Offline'}</span>
            </button>
          </div>
        </div>
      )}

      {showModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-modal-title"
            data-testid="pwa-install-modal"
            className="fixed inset-0 z-[9990] flex items-center justify-center bg-black/75 backdrop-blur-xs p-3 sm:p-4 font-mono"
            onClick={() => setShowModal(false)}
          >
            <div
              className="w-full max-w-lg rounded-2xl bg-slate-950 border border-amber-500/50 p-4 sm:p-5 shadow-2xl space-y-4 text-xs text-slate-200 max-h-[88dvh] overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <img
                    src="/pwa-192x192.png"
                    alt="Pedalgogue Icon"
                    className="w-10 h-10 rounded-xl border border-amber-500/50 shrink-0"
                  />
                  <div>
                    <h2 id="pwa-modal-title" className="text-sm sm:text-base font-console font-bold text-white">
                      Install Pedalgogue &amp; Offline Studio
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      Chrome, Android, Chromebook &amp; iOS Home Screen PWA
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  aria-label="Close Install & Offline Modal"
                  data-testid="pwa-modal-close-btn"
                  className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Offline Storage Readiness Card */}
              <div className="rounded-xl bg-slate-900/90 border border-emerald-500/40 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-extrabold text-emerald-300">
                    {!isOnline ? (
                      <WifiOff className="w-4 h-4 text-amber-400" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    )}
                    <span>{offlineSummary.badgeLabel}</span>
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-950 border border-slate-800 text-slate-300 font-bold">
                    100% Client-Side Audio &amp; Theory
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  {offlineSummary.detailText} All C6, E9 &amp; U12 copedents, custom Tab Writer scores, and the WebAudio synthesizer run locally without requiring an internet connection.
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    data-testid="pwa-warm-cache-btn"
                    disabled={isWarmingCache}
                    onClick={async () => {
                      await warmOfflineCache();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <HardDriveDownload className="w-4 h-4 shrink-0" />
                    <span>
                      {isWarmingCache
                        ? 'Caching Studio Assets...'
                        : 'Store / Refresh Offline Cache Now'}
                    </span>
                  </button>

                  {isInstallable && (
                    <button
                      type="button"
                      data-testid="pwa-native-prompt-btn"
                      onClick={async () => {
                        const ok = await install();
                        if (ok) setShowModal(false);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4 shrink-0" />
                      <span>Trigger Native Install Prompt</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Platform-Specific Guide + All Platforms Quick Reference */}
              <div className="space-y-2.5">
                <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-3 space-y-2">
                  <div className="flex items-center gap-1.5 text-amber-300 font-extrabold">
                    <Smartphone className="w-4 h-4 shrink-0" />
                    <span>{platformGuide.headline}</span>
                  </div>
                  <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-300 leading-relaxed">
                    {platformGuide.steps.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ol>
                  {platformGuide.iframeNote && (
                    <div className="mt-2 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-200 flex items-start gap-2">
                      <ExternalLink className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <span>{platformGuide.iframeNote}</span>
                    </div>
                  )}
                </div>

                {/* Quick Reference Grid for Android / Desktop Chrome / iOS */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="rounded-xl bg-slate-900/50 border border-slate-800/90 p-2.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-sky-300 font-bold text-[11px]">
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Android Chrome</span>
                    </div>
                    <p className="text-[10.5px] text-slate-400 leading-snug">
                      Tap Chrome <strong>⋮</strong> menu → <strong>Install app</strong> (or <strong>Add to Home screen</strong>) for full standalone screen &amp; offline launch.
                    </p>
                  </div>
                  <div className="rounded-xl bg-slate-900/50 border border-slate-800/90 p-2.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-amber-300 font-bold text-[11px]">
                      <Monitor className="w-3.5 h-3.5" />
                      <span>Desktop Chrome &amp; iOS</span>
                    </div>
                    <p className="text-[10.5px] text-slate-400 leading-snug">
                      <strong>Chrome:</strong> Click address-bar Install icon.<br />
                      <strong>iOS Safari:</strong> Tap <strong>Share</strong> → <strong>Add to Home Screen</strong>.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end pt-1 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
