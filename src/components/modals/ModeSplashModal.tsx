import React, { useEffect, useRef, useState } from 'react';
import { PedalSteelGuitar } from '../../utils/musicTheory';
import {
  CanonicalOnboardingModeId,
  getDynamicCopedentPullSummary,
  inferTooltipFromElement,
  normalizeOnboardingModeKey,
  PG_SPLASH_TUTORIALS,
  PG_TOOLTIP_REGISTRY,
  PG_USER_MANUAL_CHAPTERS,
  TooltipEntry,
} from '../../utils/onboardingAndTooltips';

interface ModeSplashAndTooltipHostProps {
  activeSplashModeId: CanonicalOnboardingModeId | null;
  onCloseSplash: () => void;
  onOpenManualChapter: (chapterId: string) => void;
  onTriggerSplash: (modeId: CanonicalOnboardingModeId, force?: boolean) => void;
  psg: PedalSteelGuitar;
  tipLensActive?: boolean;
}

interface ActiveTooltipState {
  entry: TooltipEntry;
  dynamicLine: string | null;
  left: number;
  top: number;
  visible: boolean;
}

declare global {
  interface Window {
    maybeShowModeSplash?: (modeId: string, force?: boolean) => void;
    PG_SPLASH_TUTORIALS?: typeof PG_SPLASH_TUTORIALS;
    PG_TOOLTIP_REGISTRY?: typeof PG_TOOLTIP_REGISTRY;
    PG_USER_MANUAL_CHAPTERS?: typeof PG_USER_MANUAL_CHAPTERS;
  }
}

export const ModeSplashAndTooltipHost: React.FC<ModeSplashAndTooltipHostProps> = ({
  activeSplashModeId,
  onCloseSplash,
  onOpenManualChapter,
  onTriggerSplash,
  psg,
  tipLensActive = false,
}) => {
  const splashCardRef = useRef<HTMLDivElement | null>(null);
  const tooltipElRef = useRef<HTMLDivElement | null>(null);
  const [tooltipState, setTooltipState] = useState<ActiveTooltipState>({
    entry: { title: '', body: '' },
    dynamicLine: null,
    left: -9999,
    top: -9999,
    visible: false,
  });

  // Expose registries & global trigger helper on window for runtime & inspection
  useEffect(() => {
    window.PG_SPLASH_TUTORIALS = PG_SPLASH_TUTORIALS;
    window.PG_TOOLTIP_REGISTRY = PG_TOOLTIP_REGISTRY;
    window.PG_USER_MANUAL_CHAPTERS = PG_USER_MANUAL_CHAPTERS;
    window.maybeShowModeSplash = (modeId: string, force = false) => {
      const canonical = normalizeOnboardingModeKey(modeId);
      onTriggerSplash(canonical, force);
    };
  }, [onTriggerSplash]);

  // Allow Esc key to dismiss active splash card
  useEffect(() => {
    if (!activeSplashModeId) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        try {
          localStorage.setItem('pg_splash_seen_' + activeSplashModeId, '1');
        } catch {
          // ignore storage errors
        }
        onCloseSplash();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeSplashModeId, onCloseSplash]);

  // Universal Smart Tooltip Engine (140ms hover on desktop, 400ms long-press on touch, or instant on Tip Lens)
  useEffect(() => {
    let hoverTimer: number | null = null;
    let touchTimer: number | null = null;
    let touchDismissTimer: number | null = null;
    let touchTriggered = false;

    const clearTimers = () => {
      if (hoverTimer !== null) {
        window.clearTimeout(hoverTimer);
        hoverTimer = null;
      }
      if (touchTimer !== null) {
        window.clearTimeout(touchTimer);
        touchTimer = null;
      }
    };

    const hideTooltip = () => {
      clearTimers();
      setTooltipState((prev) => (prev.visible ? { ...prev, visible: false } : prev));
    };

    const showTooltipForElement = (target: HTMLElement) => {
      try {
        if (
          !tipLensActive &&
          (localStorage.getItem('pg_tooltips_enabled') === '0' ||
            document.body.dataset.tooltips === 'off')
        ) {
          return false;
        }
      } catch (_err) {
        // ignore storage errors
      }
      const resolved = inferTooltipFromElement(target);
      if (!resolved) return false;

      const dynamicLine = resolved.mechId
        ? getDynamicCopedentPullSummary(resolved.mechId, psg)
        : null;

      const rect = target.getBoundingClientRect();
      const tipWidth = 284;
      const tipHeightEst = dynamicLine ? 112 : 88;
      const pad = 10;

      let left = rect.left + rect.width / 2 - tipWidth / 2;
      left = Math.max(pad, Math.min(left, window.innerWidth - tipWidth - pad));

      let top = rect.top - tipHeightEst - 8;
      if (top < pad) {
        top = rect.bottom + 8;
      }

      setTooltipState({
        entry: resolved.entry,
        dynamicLine,
        left: Math.round(left),
        top: Math.round(top),
        visible: true,
      });
      return true;
    };

    const findInteractiveTarget = (eventTarget: EventTarget | null): HTMLElement | null => {
      if (!(eventTarget instanceof HTMLElement)) return null;
      return eventTarget.closest(
        '[data-tip-key], [data-tooltip], [data-testid], button, select, [role="button"], [role="tab"]'
      ) as HTMLElement | null;
    };

    const onPointerOver = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const target = findInteractiveTarget(e.target);
      if (!target) {
        hideTooltip();
        return;
      }
      clearTimers();
      hoverTimer = window.setTimeout(() => {
        showTooltipForElement(target);
      }, 140);
    };

    const onPointerOut = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const related = e.relatedTarget instanceof HTMLElement ? findInteractiveTarget(e.relatedTarget) : null;
      const current = findInteractiveTarget(e.target);
      if (current && related === current) return;
      hideTooltip();
    };

    const onPointerDown = (e: PointerEvent) => {
      const target = findInteractiveTarget(e.target);
      if (!target) {
        hideTooltip();
        return;
      }

      if (e.pointerType === 'touch') {
        touchTriggered = false;
        clearTimers();
        touchTimer = window.setTimeout(() => {
          const shown = showTooltipForElement(target);
          if (shown) {
            touchTriggered = true;
            if (touchDismissTimer !== null) window.clearTimeout(touchDismissTimer);
            touchDismissTimer = window.setTimeout(hideTooltip, 2800);
          }
        }, 400);
      } else if (!tipLensActive) {
        // Clicking with mouse hides any open hover tooltip so it never covers popovers
        hideTooltip();
      }
    };

    const onPointerUpOrCancel = () => {
      if (touchTimer !== null) {
        window.clearTimeout(touchTimer);
        touchTimer = null;
      }
    };

    const onClickCapture = (e: MouseEvent) => {
      if (touchTriggered) {
        e.preventDefault();
        e.stopPropagation();
        touchTriggered = false;
        return;
      }
      if (tipLensActive) {
        const target = findInteractiveTarget(e.target);
        if (target && target.getAttribute('data-testid') !== 'header-tip-lens-btn') {
          const shown = showTooltipForElement(target);
          if (shown) {
            e.preventDefault();
            e.stopPropagation();
          }
        }
      }
    };

    const onScroll = () => {
      hideTooltip();
    };

    const onContextMenuCapture = () => {
      hideTooltip();
    };

    (window as any).hideSmartTooltipImmediately = hideTooltip;

    document.addEventListener('pointerover', onPointerOver, { passive: true });
    document.addEventListener('pointerout', onPointerOut, { passive: true });
    document.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('pointerup', onPointerUpOrCancel, { passive: true });
    document.addEventListener('pointercancel', onPointerUpOrCancel, { passive: true });
    document.addEventListener('touchmove', onScroll, { passive: true });
    document.addEventListener('click', onClickCapture, true);
    document.addEventListener('contextmenu', onContextMenuCapture, true);
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('wheel', onScroll, { passive: true });
    window.addEventListener('keydown', onScroll, { passive: true });

    return () => {
      clearTimers();
      if (touchDismissTimer !== null) window.clearTimeout(touchDismissTimer);
      document.removeEventListener('pointerover', onPointerOver);
      document.removeEventListener('pointerout', onPointerOut);
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('pointerup', onPointerUpOrCancel);
      document.removeEventListener('pointercancel', onPointerUpOrCancel);
      document.removeEventListener('touchmove', onScroll);
      document.removeEventListener('click', onClickCapture, true);
      document.removeEventListener('contextmenu', onContextMenuCapture, true);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('wheel', onScroll);
      window.removeEventListener('keydown', onScroll);
    };
  }, [psg, tipLensActive]);

  const splashCfg = activeSplashModeId ? PG_SPLASH_TUTORIALS[activeSplashModeId] : null;

  const handleGotIt = () => {
    if (activeSplashModeId) {
      try {
        localStorage.setItem('pg_splash_seen_' + activeSplashModeId, '1');
      } catch {
        // ignore
      }
    }
    onCloseSplash();
  };

  const handleOpenGuideChapter = () => {
    if (activeSplashModeId && splashCfg) {
      try {
        localStorage.setItem('pg_splash_seen_' + activeSplashModeId, '1');
      } catch {
        // ignore
      }
      onCloseSplash();
      onOpenManualChapter(splashCfg.manualChapterId);
    }
  };

  const handleMuteAllSplashes = () => {
    if (activeSplashModeId) {
      try {
        localStorage.setItem('pg_splash_seen_' + activeSplashModeId, '1');
        localStorage.setItem('pg_splash_mute_all', '1');
      } catch {
        // ignore
      }
    }
    onCloseSplash();
  };

  return (
    <>
      {/* Singleton Smart Tooltip (#pgSmartTooltip) */}
      <div
        id="pgSmartTooltip"
        ref={tooltipElRef}
        role="tooltip"
        aria-hidden={!tooltipState.visible}
        className={tooltipState.visible ? 'is-visible' : ''}
        style={{
          left: `${tooltipState.left}px`,
          top: `${tooltipState.top}px`,
        }}
      >
        <div className="pg-tip-head">
          <span className="pg-tip-title">{tooltipState.entry.title}</span>
          {tooltipState.entry.kbd && <kbd className="pg-tip-kbd">{tooltipState.entry.kbd}</kbd>}
        </div>
        <div className="pg-tip-body">{tooltipState.entry.body}</div>
        {tooltipState.dynamicLine && (
          <div className="pg-tip-dynamic">{tooltipState.dynamicLine}</div>
        )}
      </div>

      {/* Per-Mode Quick-Start Splash Card (#pgModeSplashCard) */}
      {splashCfg && (
        <div
          id="pgModeSplashCard"
          className="pg-splash-backdrop"
          role="dialog"
          aria-modal="false"
          aria-labelledby="pg-splash-heading"
          data-testid="pg-mode-splash-card"
        >
          <div className="pg-splash-card" ref={splashCardRef}>
            <div className="pg-splash-header">
              <span className="pg-splash-icon" aria-hidden="true">
                {splashCfg.icon}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 id="pg-splash-heading" className="pg-splash-title">
                    {splashCfg.title}
                  </h3>
                  <button
                    type="button"
                    onClick={handleGotIt}
                    data-testid="pg-splash-close-x"
                    aria-label="Close quick-start tip"
                    className="text-slate-400 hover:text-white text-xs px-2 py-1 rounded hover:bg-slate-800/80 transition-colors"
                  >
                    ✕
                  </button>
                </div>
                <p className="pg-splash-tagline">{splashCfg.tagline}</p>
              </div>
            </div>

            <div className="pg-splash-steps">
              {splashCfg.steps.map((stepText, idx) => (
                <div key={idx} className="pg-splash-step">
                  <span className="pg-splash-step-num">{idx + 1}</span>
                  <span>{stepText}</span>
                </div>
              ))}
            </div>

            <div className="pg-splash-protip">
              <strong>💡 Try this:</strong> {splashCfg.proTip}
            </div>

            <div className="pg-splash-footer">
              <button
                type="button"
                onClick={handleGotIt}
                data-testid="pg-splash-got-it-btn"
                className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs tracking-wide transition-colors cursor-pointer"
              >
                Got It — Let&apos;s Play
              </button>
              <button
                type="button"
                onClick={handleOpenGuideChapter}
                data-testid="pg-splash-open-guide-btn"
                className="px-3 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-amber-300 border border-amber-500/30 font-bold text-xs transition-colors cursor-pointer"
              >
                📖 Open Full Chapter in Guide
              </button>
              <button
                type="button"
                onClick={handleMuteAllSplashes}
                data-testid="pg-splash-mute-all-btn"
                className="ml-auto text-[11px] text-slate-400 hover:text-slate-200 underline underline-offset-2 cursor-pointer"
              >
                Don&apos;t show startup tips on other modes
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
