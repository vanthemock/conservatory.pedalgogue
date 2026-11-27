import React from 'react';
import { HelpCircle, X } from 'lucide-react';
import { WorkstationMode } from '../../types/pedalSteel';
import { PedalSteelGuitar } from '../../utils/musicTheory';
import { getStudioModeMeta } from '../../constants/studioNavigation';

export interface WhisperBarProps {
  activeMode: WorkstationMode;
  psg: PedalSteelGuitar;
  highlightedFret: number;
  engagedMechsLabel: string;
  isDismissed: boolean;
  onDismiss: () => void;
  onRestore: () => void;
  onOpenManual?: () => void;
}

export const WhisperBar: React.FC<WhisperBarProps> = ({
  activeMode,
  psg,
  highlightedFret,
  engagedMechsLabel,
  isDismissed,
  onDismiss,
  onRestore,
  onOpenManual
}) => {
  const modeMeta = getStudioModeMeta(activeMode);

  const liveMechanicalLine = React.useMemo(() => {
    if (activeMode === 'quiz') return null;
    const activeMechs = Object.keys(psg.actuated || {}).filter(k => psg.actuated[k]);
    if (activeMechs.length === 0) return null;

    const cells = psg.getNotesAt(highlightedFret);
    const changes: string[] = [];
    cells.forEach((cell, idx) => {
      if (!cell || cell.delta === 0) return;
      const fromName = cell.openFretNote?.getName(true) || '';
      const toName = cell.note?.getName(true) || '';
      const signDelta = cell.delta > 0 ? `+${cell.delta}` : `${cell.delta}`;
      if (fromName && toName) {
        changes.push(`S${idx + 1} ${fromName} to ${toName} (${signDelta})`);
      }
    });

    if (changes.length === 0) {
      return `${engagedMechsLabel} engaged at Fret ${highlightedFret}`;
    }
    return `${engagedMechsLabel} engaged at Fret ${highlightedFret}: ${changes.join(', ')}`;
  }, [activeMode, psg, highlightedFret, engagedMechsLabel]);

  if (isDismissed) {
    return (
      <div className="no-print flex justify-end pt-1" data-testid="whisper-bar-collapsed">
        <button
          type="button"
          onClick={onRestore}
          className="luthier-btn px-2.5 py-1 text-[11px]"
          style={{ color: 'var(--pg-text-muted)' }}
          title="Show plain-English studio whisper hint"
        >
          <HelpCircle className="w-3.5 h-3.5" style={{ color: 'var(--pg-accent-amber)' }} />
          <span>Show Guidance</span>
        </button>
      </div>
    );
  }

  return (
    <div
      data-testid="whisper-bar"
      className="no-print luthier-whisper px-3.5 py-2 flex items-center justify-between gap-3 text-xs font-ui"
    >
      <div className="flex items-center gap-2.5 min-w-0">
        <span
          className="w-1.5 h-1.5 rounded-full shrink-0"
          style={{
            backgroundColor: liveMechanicalLine
              ? 'var(--pg-accent-amber)'
              : 'var(--pg-accent-teal)'
          }}
        />
        <p className="truncate leading-snug" style={{ color: 'var(--pg-text-muted)' }}>
          <strong className="font-semibold mr-1.5" style={{ color: 'var(--pg-text-main)' }}>
            {liveMechanicalLine ? 'Mechanism:' : `${modeMeta.name}:`}
          </strong>
          <span>{liveMechanicalLine || modeMeta.whisperDefault}</span>
        </p>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {onOpenManual && (
          <button
            type="button"
            onClick={onOpenManual}
            className="text-[11px] font-semibold underline-offset-2 hover:underline cursor-pointer"
            style={{ color: 'var(--pg-accent-amber)' }}
          >
            Guide
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Hide whisper guidance line"
          className="p-1 rounded hover:bg-[var(--pg-bg-elevated)] cursor-pointer transition-colors"
          style={{ color: 'var(--pg-text-muted)' }}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
