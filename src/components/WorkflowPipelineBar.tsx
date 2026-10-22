import React from 'react';
import { ArrowRight, Volume2, Plus, Sparkles } from 'lucide-react';
import { WorkstationMode } from '../types/pedalSteel';
import {
  MODE_UX_METADATA,
  QuickStartGoalPreset,
  getPillarForMode
} from '../utils/workspaceUxEngine';

interface WorkflowPipelineBarProps {
  activeMode: WorkstationMode;
  activeContextLabel: string;
  highlightedFret: number;
  engagedMechsLabel: string;
  progressionCount: number;
  tabStepCount: number;
  showQuickStartGoals?: boolean;
  onSelectGoal?: (goal: QuickStartGoalPreset) => void;
  onDismissQuickStartGoals?: () => void;
  onModeChange: (mode: WorkstationMode) => void;
  onStrumActive: () => void;
  onSendCurrentChordToProgression: () => void;
  onStampCurrentToChart: () => void;
  onStampCurrentToTab: () => void;
  onOpenCommandModal: () => void;
}

export const WorkflowPipelineBar: React.FC<WorkflowPipelineBarProps> = ({
  activeMode,
  activeContextLabel,
  highlightedFret,
  engagedMechsLabel,
  progressionCount,
  tabStepCount,
  showQuickStartGoals = true,
  onSelectGoal,
  onDismissQuickStartGoals,
  onModeChange,
  onStrumActive,
  onSendCurrentChordToProgression,
  onStampCurrentToChart,
  onStampCurrentToTab,
  onOpenCommandModal
}) => {
  const modeMeta = MODE_UX_METADATA[activeMode];
  const pillar = getPillarForMode(activeMode);

  return (
    <div
      className="console-unit px-3 py-1.5 no-print flex flex-wrap items-center justify-between gap-2"
      aria-label="Active Workflow & Cross-Mode Pipeline"
      data-testid="workflow-pipeline-bar"
    >
      {/* Left: Pillar Context + Concise Orientation Tip */}
      <div className="flex items-center gap-2 text-xs min-w-0 flex-1 overflow-hidden">
        <span className="font-mono font-bold text-amber-400 whitespace-nowrap shrink-0">
          {pillar.label}
        </span>
        <span aria-hidden="true" className="text-slate-600 shrink-0">·</span>
        <span className="font-console font-bold text-white whitespace-nowrap shrink-0">
          {modeMeta.label}
        </span>
        {showQuickStartGoals && (
          <>
            <span aria-hidden="true" className="text-slate-600 hidden md:inline shrink-0">·</span>
            <p className="text-slate-300 truncate hidden md:block text-[11.5px]">
              {modeMeta.quickStartTip}
            </p>
          </>
        )}
      </div>

      {/* Right: Horizontal Cross-Mode Integration Pipeline Actions */}
      <div className="flex items-center gap-1.5 flex-wrap font-mono text-xs min-w-0 max-w-full">
        {activeMode !== 'quiz' && (
          <button
            type="button"
            onClick={onStrumActive}
            title={`Audition ${activeContextLabel} at Fret ${highlightedFret} (${engagedMechsLabel})`}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-600 hover:bg-sky-500 text-white font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Audition F{highlightedFret}</span>
          </button>
        )}

        {(activeMode === 'chord' || activeMode === 'scale' || activeMode === 'gripanalyzer') && (
          <>
            {activeMode !== 'gripanalyzer' && (
              <button
                type="button"
                onClick={() => onModeChange('gripanalyzer')}
                title="Inspect currently selected fret notes in Grip Lab"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 hover:text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>→ Grip Lab</span>
              </button>
            )}

            <button
              type="button"
              onClick={onSendCurrentChordToProgression}
              data-testid="pipeline-to-progression-btn"
              title={`Append ${activeContextLabel} to Progression Lab (${progressionCount} slots)`}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 hover:text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
            >
              <Plus className="w-3 h-3" />
              <span>To Progression ({progressionCount})</span>
            </button>

            <button
              type="button"
              onClick={onStampCurrentToChart}
              data-testid="pipeline-to-chart-btn"
              title={`Stamp active Fret ${highlightedFret} (${engagedMechsLabel}) voicing directly into Chart Writer`}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-indigo-300 hover:text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              <span>To Chart Writer</span>
            </button>

            <button
              type="button"
              onClick={onStampCurrentToTab}
              data-testid="pipeline-to-tab-btn"
              title={`Append active Fret ${highlightedFret} (${engagedMechsLabel}) voicing to Tab Writer (${tabStepCount} steps)`}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-300 hover:text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
            >
              <Plus className="w-3 h-3" />
              <span>To Tab ({tabStepCount})</span>
            </button>
          </>
        )}

        {activeMode === 'progression' && (
          <>
            <button
              type="button"
              onClick={() => onModeChange('nnschart')}
              title="Open Nashville Chart Writer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-indigo-300 hover:text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Chart Writer</span>
              <ArrowRight className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onModeChange('tabwriter')}
              title="Open Tab Writer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-300 hover:text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
            >
              <span>Tab Writer ({tabStepCount})</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </>
        )}

        {(activeMode === 'nnschart' || activeMode === 'tabwriter' || activeMode === 'righthand') && (
          <>
            {modeMeta.horizontalLinks.map(link => (
              <button
                key={link.targetMode}
                type="button"
                onClick={() => onModeChange(link.targetMode)}
                title={link.description}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sky-300 hover:text-white font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{link.actionLabel}</span>
                <ArrowRight className="w-3 h-3" />
              </button>
            ))}
          </>
        )}

        <button
          type="button"
          onClick={onOpenCommandModal}
          data-testid="pipeline-open-command-btn"
          title="Open Quick-Start Goals, Chord/Scale Jump Search & Workspace Layout Customizer (Ctrl+K)"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-950 hover:bg-slate-800 border border-amber-500/40 text-amber-300 font-semibold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Sparkles className="w-3 h-3" />
          <span>Quick Start / Layout</span>
        </button>
      </div>
    </div>
  );
};
