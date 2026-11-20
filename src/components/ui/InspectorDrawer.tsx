import React from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export interface InspectorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  testId?: string;
}

export const InspectorDrawer: React.FC<InspectorDrawerProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  children,
  footer,
  testId = 'studio-inspector-drawer'
}) => {
  React.useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="no-print fixed inset-0 z-[9980] flex justify-end items-end md:items-stretch"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      data-testid={testId}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[2px] transition-opacity"
        onClick={onClose}
      />

      {/* Drawer Panel: Right rail on desktop, clean bottom sheet on mobile */}
      <div className="luthier-drawer relative z-10 w-full md:w-[min(94vw,400px)] max-h-[85dvh] md:max-h-full md:h-full flex flex-col rounded-t-2xl md:rounded-none overflow-hidden">
        <div
          className="px-5 py-4 flex items-start justify-between gap-3 shrink-0"
          style={{ borderBottom: '1px solid var(--pg-border)' }}
        >
          <div className="min-w-0">
            <h2
              className="font-display text-lg font-semibold leading-tight"
              style={{ color: 'var(--pg-text-main)' }}
            >
              {title}
            </h2>
            {subtitle && (
              <p
                className="font-ui text-xs mt-1 leading-snug"
                style={{ color: 'var(--pg-text-muted)' }}
              >
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title}`}
            className="luthier-btn w-8 h-8 shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto studio-scroll px-5 py-4 space-y-4">
          {children}
        </div>

        {footer && (
          <div
            className="px-5 py-3 shrink-0"
            style={{
              borderTop: '1px solid var(--pg-border)',
              backgroundColor: 'var(--pg-bg-recessed)'
            }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
