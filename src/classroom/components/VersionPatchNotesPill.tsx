import React, { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { APP_VERSION, PATCH_NOTES } from '../../constants/changelog';

interface VersionPatchNotesPillProps {
  /** Optional placement hint for the popover */
  placement?: 'top-right' | 'top-left';
  compact?: boolean;
}

export const VersionPatchNotesPill: React.FC<VersionPatchNotesPillProps> = ({
  placement = 'top-right',
  compact = false
}) => {
  const [open, setOpen] = useState(false);
  const closeTimerRef = useRef<number | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const clearCloseTimer = () => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const handleMouseEnter = () => {
    clearCloseTimer();
    setOpen(true);
  };

  const handleMouseLeave = () => {
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
    }, 180);
  };

  const handleTouchStart = () => {
    clearLongPressTimer();
    longPressTimerRef.current = window.setTimeout(() => {
      setOpen(true);
    }, 450);
  };

  const handleTouchEnd = () => {
    clearLongPressTimer();
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  useEffect(() => {
    return () => {
      clearCloseTimer();
      clearLongPressTimer();
    };
  }, []);

  const popoverPositionClass =
    placement === 'top-left' ? 'bottom-full right-0 mb-2' : 'bottom-full left-0 mb-2';

  return (
    <div
      ref={containerRef}
      className="relative inline-flex items-center"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <button
        type="button"
        onClick={() => setOpen(prev => !prev)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchEnd}
        aria-expanded={open}
        aria-label={`Version ${APP_VERSION} patch notes`}
        title="Hover or long-press for patch notes"
        className={`inline-flex items-center gap-1.5 rounded-full border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)]/90 text-[var(--pg-text-muted)] hover:text-[var(--pg-accent-amber)] hover:border-[var(--pg-border-accent)] transition select-none ${
          compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
        } font-mono`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/80 shrink-0" />
        <span>v{APP_VERSION}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Patch Notes"
          className={`absolute ${popoverPositionClass} z-50 w-80 sm:w-96 max-h-80 overflow-y-auto rounded-xl border border-[var(--pg-border-accent)] bg-[var(--pg-bg-elevated)] shadow-2xl p-3.5 text-left space-y-3`}
        >
          <div className="flex items-center justify-between border-b border-[var(--pg-border)] pb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-[var(--pg-accent-amber)]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>What&apos;s New</span>
            </div>
            <span className="text-[10px] font-mono text-[var(--pg-text-muted)]">
              v{APP_VERSION}
            </span>
          </div>

          <div className="space-y-3">
            {PATCH_NOTES.map(entry => (
              <div key={entry.version} className="space-y-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-bold text-[var(--pg-text-main)]">
                    v{entry.version} — {entry.summary}
                  </span>
                  <span className="text-[10px] font-mono text-[var(--pg-text-muted)] shrink-0">
                    {entry.date}
                  </span>
                </div>
                <ul className="list-disc pl-4 space-y-1 text-[11px] leading-relaxed text-[var(--pg-text-muted)]">
                  {entry.notes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
