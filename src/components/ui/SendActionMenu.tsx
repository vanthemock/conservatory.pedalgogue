import React from 'react';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import { WorkstationMode } from '../../types/pedalSteel';
import { STUDIO_MODE_META } from '../../constants/studioNavigation';

export interface SendActionMenuProps {
  activeMode: WorkstationMode;
  onSendToChordAtlas?: () => void;
  onSendToIdentifier?: () => void;
  onSendToVoiceLeading?: () => void;
  onSendToCharts?: () => void;
  onSendToTab?: () => void;
  progressionCount?: number;
  tabStepCount?: number;
  label?: string;
  compact?: boolean;
  align?: 'left' | 'right';
}

export const SendActionMenu: React.FC<SendActionMenuProps> = ({
  activeMode,
  onSendToChordAtlas,
  onSendToIdentifier,
  onSendToVoiceLeading,
  onSendToCharts,
  onSendToTab,
  progressionCount,
  tabStepCount,
  label = 'Send',
  compact = false,
  align = 'right'
}) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement | null>(null);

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

  const actions: Array<{
    id: WorkstationMode;
    title: string;
    detail: string;
    badge?: number;
    testId: string;
    onClick: () => void;
  }> = [];

  if (onSendToIdentifier && activeMode !== 'gripanalyzer') {
    actions.push({
      id: 'gripanalyzer',
      title: STUDIO_MODE_META.gripanalyzer.name,
      detail: 'Identify interval roles and alternate roots',
      testId: 'send-action-gripanalyzer',
      onClick: onSendToIdentifier
    });
  }
  if (onSendToVoiceLeading && activeMode !== 'progression') {
    actions.push({
      id: 'progression',
      title: STUDIO_MODE_META.progression.name,
      detail: 'Append to active chord progression',
      badge: progressionCount,
      testId: 'send-action-progression',
      onClick: onSendToVoiceLeading
    });
  }
  if (onSendToCharts && activeMode !== 'nnschart') {
    actions.push({
      id: 'nnschart',
      title: STUDIO_MODE_META.nnschart.name,
      detail:
        activeMode === 'progression'
          ? 'Export full progression into a Nashville chart'
          : 'Stamp grip onto a Nashville chart bar',
      testId: 'send-action-nnschart',
      onClick: onSendToCharts
    });
  }
  if (onSendToTab && activeMode !== 'tabwriter') {
    actions.push({
      id: 'tabwriter',
      title: STUDIO_MODE_META.tabwriter.name,
      detail:
        activeMode === 'progression'
          ? 'Export full progression into staff & tab score'
          : 'Add beat directly to staff and tab score',
      badge: tabStepCount,
      testId: 'send-action-tabwriter',
      onClick: onSendToTab
    });
  }
  if (onSendToChordAtlas && activeMode !== 'chord') {
    actions.push({
      id: 'chord',
      title: STUDIO_MODE_META.chord.name,
      detail: 'Browse matching voicings across the neck',
      testId: 'send-action-chord',
      onClick: onSendToChordAtlas
    });
  }

  if (actions.length === 0) return null;

  return (
    <div className="relative inline-block" ref={rootRef}>
      <button
        type="button"
        data-testid="send-action-menu-trigger"
        aria-expanded={isOpen}
        onClick={e => {
          e.stopPropagation();
          setIsOpen(prev => !prev);
        }}
        className={`luthier-btn ${
          compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1.5 text-xs'
        }`}
      >
        <ArrowUpRight className="w-3.5 h-3.5" style={{ color: 'var(--pg-accent-amber)' }} />
        <span>{label}</span>
        <ChevronDown className="w-3 h-3 opacity-60" />
      </button>

      {isOpen && (
        <div
          data-testid="send-action-menu-popover"
          onClick={e => e.stopPropagation()}
          className={`luthier-popover absolute ${
            align === 'left' ? 'left-0' : 'right-0'
          } mt-1.5 w-64 p-1.5 z-50 space-y-0.5 font-ui`}
        >
          <div
            className="px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--pg-text-muted)' }}
          >
            {activeMode === 'progression' ? 'Export Full Progression' : 'Send Selection To'}
          </div>
          {actions.map(act => (
            <button
              key={act.id}
              type="button"
              data-testid={act.testId}
              onClick={e => {
                e.stopPropagation();
                setIsOpen(false);
                act.onClick();
              }}
              className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-left transition-colors cursor-pointer hover:bg-[var(--pg-bg-elevated)]"
            >
              <div className="min-w-0">
                <div
                  className="text-xs font-semibold truncate"
                  style={{ color: 'var(--pg-text-main)' }}
                >
                  {act.title}
                </div>
                <div
                  className="text-[11px] truncate"
                  style={{ color: 'var(--pg-text-muted)' }}
                >
                  {act.detail}
                </div>
              </div>
              {typeof act.badge === 'number' && (
                <span
                  className="px-1.5 py-0.5 rounded-full text-[10px] font-mono tabular-nums shrink-0"
                  style={{
                    backgroundColor: 'var(--pg-accent-wash)',
                    color: 'var(--pg-accent-amber)'
                  }}
                >
                  {act.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
