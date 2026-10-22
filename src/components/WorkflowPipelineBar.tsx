import React from 'react';
import { ArrowRight, Volume2, Plus, Sparkles } from 'lucide-react';
import { GripCandidate, TabStep, WorkstationMode } from '../types/pedalSteel';
import {
  QuickStartGoalPreset,
  formatHighlightedSelectionSummary
} from '../utils/workspaceUxEngine';

interface WorkflowPipelineBarProps {
  activeMode: WorkstationMode;
  activeContextLabel: string;
  highlightedFret: number;
  engagedMechsLabel: string;
  activeSelectionCandidate: GripCandidate;
  activeTabStep?: TabStep;
  tabCursorIdx?: number;
  progressionCount: number;
  activeProgressionStepLabel?: string;
  tabStepCount: number;
  showQuickStartGoals?: boolean;
  onSelectGoal?: (goal: QuickStartGoalPreset) => void;
  onDismissQuickStartGoals?: () => void;
  onModeChange: (mode: WorkstationMode) => void;
  onStrumActive: () => void;
  onTransportToGripLab: () => void;
  onTransportToChords: () => void;
  onTransportToProgression: () => void;
  onTransportToChart: () => void;
  onTransportToTab: () => void;
  onOpenCommandModal: () => void;
}

export const WorkflowPipelineBar: React.FC<WorkflowPipelineBarProps> = ({
  activeMode,
  activeContextLabel,
  highlightedFret,
  engagedMechsLabel,
  activeSelectionCandidate,
  activeTabStep,
  tabCursorIdx = 0,
  progressionCount,
  activeProgressionStepLabel,
  tabStepCount,
  onStrumActive,
  onTransportToGripLab,
  onTransportToChords,
  onTransportToProgression,
  onTransportToChart,
  onTransportToTab,
  onOpenCommandModal
}) => {
  if (activeMode === 'quiz') return null;

  const selectionSummary = formatHighlightedSelectionSummary({
    activeMode,
    candidate: activeSelectionCandidate,
    activeContextLabel,
    activeTabStep,
    tabCursorIdx,
    progressionCount,
    activeProgressionStepLabel
  });

  return (
    <div
      className="console-unit px-3 py-1.5 no-print flex flex-wrap items-center justify-between gap-2"
      aria-label="Active Selection & Cross-Mode Voicing Transport Bar"
      data-testid="workflow-pipeline-bar"
    >
      {/* Left: Active Highlighted Element Summary + Audition */}
      <div className="flex items-center gap-2 text-xs min-w-0 flex-1 flex-wrap">
        <button
          type="button"
          onClick={onStrumActive}
          data-testid="pipeline-audition-btn"
          title={`Audition highlighted selection at Fret ${highlightedFret} (${engagedMechsLabel})`}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-600 hover:bg-sky-500 text-white font-mono font-bold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Volume2 className="w-3.5 h-3.5" />
          <span>Audition F{activeSelectionCandidate?.fret ?? highlightedFret}</span>
        </button>

        <div
          className="flex items-center gap-1.5 min-w-0 flex-wrap font-mono"
          data-testid="pipeline-selection-summary"
        >
          <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 font-bold text-[11px] whitespace-nowrap shrink-0">
            {selectionSummary.sourceBadge}
          </span>
          <span className="font-bold text-white whitespace-nowrap shrink-0">
            {selectionSummary.summaryText}
          </span>
          <span aria-hidden="true" className="text-slate-600 hidden sm:inline shrink-0">
            ·
          </span>
          <span
            className="text-emerald-300 text-[11px] truncate hidden sm:inline"
            title={`Active highlighted notes ready to transport: ${selectionSummary.stringBadges}`}
          >
            {selectionSummary.stringBadges}
          </span>
        </div>
      </div>

      {/* Right: Contextual Element-Transport Actions Across Modes */}
      <div className="flex items-center gap-1.5 flex-wrap font-mono text-xs min-w-0 max-w-full">
        <span className="text-[10.5px] uppercase tracking-wider text-slate-400 font-semibold hidden xl:inline mr-0.5">
          Send Selection:
        </span>

        {activeMode !== 'gripanalyzer' && (
          <button
            type="button"
            onClick={onTransportToGripLab}
            data-testid="pipeline-to-grip-lab-btn"
            title={`Move the ${selectionSummary.noteCount} highlighted notes at Fret ${activeSelectionCandidate?.fret ?? highlightedFret} (${activeSelectionCandidate?.mechLabel || engagedMechsLabel}) directly into Grip Lab`}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-emerald-300 hover:text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>→ To Grip Lab</span>
          </button>
        )}

        {activeMode !== 'chord' && (
          <button
            type="button"
            onClick={onTransportToChords}
            data-testid="pipeline-to-chords-btn"
            title={`Move ${selectionSummary.summaryText} into Chords Explorer`}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sky-300 hover:text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>→ To Chords</span>
          </button>
        )}

        {activeMode !== 'progression' && (
          <button
            type="button"
            onClick={onTransportToProgression}
            data-testid="pipeline-to-progression-btn"
            title={`Send exact highlighted voicing at Fret ${activeSelectionCandidate?.fret ?? highlightedFret} (${activeSelectionCandidate?.mechLabel || engagedMechsLabel}) to Progression Lab (${progressionCount} slots)`}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 hover:text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
          >
            <Plus className="w-3 h-3" />
            <span>To Progression ({progressionCount})</span>
          </button>
        )}

        {activeMode !== 'nnschart' && (
          <button
            type="button"
            onClick={onTransportToChart}
            data-testid="pipeline-to-chart-btn"
            title={`Stamp active Fret ${activeSelectionCandidate?.fret ?? highlightedFret} (${activeSelectionCandidate?.mechLabel || engagedMechsLabel}) voicing directly into Chart Writer`}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-indigo-300 hover:text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>To Chart Writer</span>
          </button>
        )}

        {activeMode !== 'tabwriter' && (
          <button
            type="button"
            onClick={onTransportToTab}
            data-testid="pipeline-to-tab-btn"
            title={`Stamp active Fret ${activeSelectionCandidate?.fret ?? highlightedFret} (${activeSelectionCandidate?.mechLabel || engagedMechsLabel}) highlighted notes into Tab Writer (${tabStepCount} steps)`}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-300 hover:text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
          >
            <Plus className="w-3 h-3" />
            <span>To Tab ({tabStepCount})</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenCommandModal}
          data-testid="pipeline-open-command-btn"
          title="Open Quick-Start Goals, Chord/Scale Jump Search & Workspace Layout Customizer (Ctrl+K)"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-950 hover:bg-slate-800 border border-amber-500/40 text-amber-300 font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Sparkles className="w-3 h-3" />
          <span className="hidden sm:inline">Quick Start / Layout</span>
          <ArrowRight className="w-3 h-3 sm:hidden" />
        </button>
      </div>
    </div>
  );
};

