// ============================================================================
// PEDALGOGUE CONSERVATORY — HORIZONTAL "SEND TO PEDALGOGUE" TRIGGER PILL
// Mirrors SendActionMenu.tsx visual grammar for instant 1-click transfers
// ============================================================================

import React from 'react';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import type { ConservatoryConceptPayload } from '../../types/studioBridge';
import {
  getAvailableTargetsForConcept,
  useConservatoryStudioBus
} from '../conservatoryConceptBus';

interface ConceptSendMenuProps {
  payload: ConservatoryConceptPayload;
  label?: string;
  compact?: boolean;
  align?: 'left' | 'right';
}

export const ConceptSendMenu: React.FC<ConceptSendMenuProps> = ({
  payload,
  label = 'Send to Pedalgogue',
  compact = true,
  align = 'right'
}) => {
  const bus = useConservatoryStudioBus();
  const [isOpen, setIsOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement | null>(null);
  const targets = React.useMemo(() => getAvailableTargetsForConcept(payload), [payload]);

  React.useEffect(() => {
    if (!isOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);

  return (
    <div className="relative inline-block" ref={rootRef}>
      <button
        type="button"
        aria-expanded={isOpen}
        title="Transfer to Pedalgogue Workstation (or right-click / long-press card)"
        onClick={e => {
          e.stopPropagation();
          setIsOpen(prev => !prev);
        }}
        className={`luthier-btn inline-flex items-center gap-1 font-bold border border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] text-[var(--pg-accent-amber)] rounded-lg hover:brightness-110 transition ${
          compact ? 'px-2 py-1 text-[10.5px]' : 'px-2.5 py-1.5 text-xs'
        }`}
      >
        <ArrowUpRight className="w-3 h-3 shrink-0" />
        <span>{label}</span>
        <ChevronDown className="w-3 h-3 opacity-70 shrink-0" />
      </button>

      {isOpen && (
        <div
          onClick={e => e.stopPropagation()}
          className={`luthier-popover absolute ${
            align === 'left' ? 'left-0' : 'right-0'
          } mt-1.5 w-72 p-1.5 z-50 space-y-0.5 font-ui shadow-2xl border border-[var(--pg-border)] rounded-xl bg-[var(--pg-bg-card)]`}
        >
          <div className="px-2.5 py-1 text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--pg-text-muted)] border-b border-[var(--pg-border)] mb-1 flex items-center justify-between">
            <span>Transfer Concept</span>
            <span className="text-[var(--pg-accent-amber)]">Right-Click Ready</span>
          </div>
          {targets.map(item => (
            <div key={item.target} className="flex items-stretch gap-1">
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  setIsOpen(false);
                  bus.transferConcept(item.target, payload, { openInFullScreen: false });
                }}
                className="flex-1 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-left transition-colors hover:bg-[var(--pg-bg-elevated)]"
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-[var(--pg-text-main)] truncate">
                    {item.label}
                  </div>
                  <div className="text-[10px] text-[var(--pg-text-muted)] truncate">
                    {item.detail}
                  </div>
                </div>
                <span className="px-1.5 py-0.5 rounded bg-[var(--pg-accent-wash)] text-[var(--pg-accent-amber)] font-mono text-[9.5px] font-bold shrink-0">
                  {item.badge}
                </span>
              </button>
              {item.target !== 'satb_studio' && (
                <button
                  type="button"
                  title="Open in Full Studio Screen"
                  onClick={e => {
                    e.stopPropagation();
                    setIsOpen(false);
                    bus.transferConcept(item.target, payload, { openInFullScreen: true });
                  }}
                  className="px-1.5 rounded-lg border border-transparent hover:border-[var(--pg-border)] hover:bg-[var(--pg-bg-elevated)] text-[10px] font-mono text-[var(--pg-text-muted)]"
                >
                  ⤢
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
