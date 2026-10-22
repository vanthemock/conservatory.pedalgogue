import React from 'react';
import { Search, Sliders, Compass, Sparkles, Check, Layers } from 'lucide-react';
import {
  ConsoleLayoutMode,
  QUICK_START_GOALS,
  QuickStartGoalPreset,
  StudioCommandItem,
  WorkspaceDensityMode,
  searchStudioCommands
} from '../utils/workspaceUxEngine';
import { NeckType, WorkstationMode } from '../types/pedalSteel';

interface StudioCommandModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentNeck: NeckType;
  activeMode: WorkstationMode;
  densityMode: WorkspaceDensityMode;
  consoleLayoutMode: ConsoleLayoutMode;
  isFretboardCollapsed: boolean;
  showPipelineBar: boolean;
  pedalDockVisible: boolean;
  showQuickStartBanner: boolean;
  onSelectGoal: (goal: QuickStartGoalPreset) => void;
  onExecuteCommand: (cmd: StudioCommandItem) => void;
  onChangeDensityMode: (density: WorkspaceDensityMode) => void;
  onChangeConsoleLayoutMode: (mode: ConsoleLayoutMode) => void;
  onToggleFretboardCollapsed: () => void;
  onTogglePipelineBar: () => void;
  onTogglePedalDock: () => void;
  onToggleQuickStartBanner: () => void;
}

export const StudioCommandModal: React.FC<StudioCommandModalProps> = ({
  isOpen,
  onClose,
  currentNeck,
  activeMode,
  densityMode,
  consoleLayoutMode,
  isFretboardCollapsed,
  showPipelineBar,
  pedalDockVisible,
  showQuickStartBanner,
  onSelectGoal,
  onExecuteCommand,
  onChangeDensityMode,
  onChangeConsoleLayoutMode,
  onToggleFretboardCollapsed,
  onTogglePipelineBar,
  onTogglePedalDock,
  onToggleQuickStartBanner
}) => {
  const [query, setQuery] = React.useState('');
  const [activeTab, setActiveTab] = React.useState<'quickstart' | 'search' | 'customize'>('quickstart');
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const commandResults = searchStudioCommands(query, currentNeck);

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4 no-print"
      onClick={onClose}
      data-testid="studio-command-modal"
    >
      <div
        className="w-full max-w-3xl rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Top Modal Header with Unified Top-Right Close ("X") */}
        <div className="px-5 py-3.5 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <Compass className="w-4 h-4 text-amber-400 shrink-0" />
            <h2 className="text-sm sm:text-base font-console font-bold text-white truncate">
              Studio Quick-Start, Command Search &amp; Workspace Customizer
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            data-testid="close-command-modal-btn"
            className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center text-lg font-bold leading-none shrink-0 cursor-pointer"
          >
            ×
          </button>
        </div>

        {/* Search Input Bar */}
        <div className="p-3.5 bg-slate-950/60 border-b border-slate-800">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              data-testid="quick-jump-input"
              onChange={e => {
                setQuery(e.target.value);
                if (e.target.value.trim().length > 0 && activeTab !== 'search') {
                  setActiveTab('search');
                }
              }}
              onKeyDown={e => {
                if (e.key === 'Escape') onClose();
                if (e.key === 'Enter' && commandResults.length > 0) {
                  onExecuteCommand(commandResults[0]);
                  onClose();
                }
              }}
              placeholder="Jump to any chord (e.g. G7, Cmaj9, F#m7), scale (D dorian), fret (Fret 7), preset, or mode..."
              aria-label="Search chords, scales, frets, presets, or modes"
              className="w-full pl-10 pr-24 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-amber-400 font-mono"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 text-xs font-mono text-slate-400 hover:text-white cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          {/* Segmented Section Tabs */}
          <div className="flex items-center gap-1.5 mt-3 font-mono text-xs">
            <button
              type="button"
              data-testid="command-tab-goals"
              onClick={() => setActiveTab('quickstart')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                activeTab === 'quickstart'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
              }`}
            >
              1. Guided Quick-Start
            </button>
            <button
              type="button"
              data-testid="command-tab-layout"
              onClick={() => setActiveTab('customize')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                activeTab === 'customize'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
              }`}
            >
              2. Customize Layout &amp; Density
            </button>
            <button
              type="button"
              data-testid="command-tab-jump"
              onClick={() => setActiveTab('search')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer ${
                activeTab === 'search'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
              }`}
            >
              3. Quick Jump ({commandResults.length})
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto studio-scroll space-y-5 flex-1">
          {activeTab === 'quickstart' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-console font-bold text-white">
                    Choose a Workflow Goal (Auto-Configures Your Workspace)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Each preset streamlines the screen so you only see the controls needed for your immediate musical task.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {QUICK_START_GOALS.map(goal => {
                  const isCurrent = activeMode === goal.targetMode;
                  return (
                    <button
                      key={goal.id}
                      type="button"
                      onClick={() => {
                        onSelectGoal(goal);
                        onClose();
                      }}
                      className={`p-4 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                        isCurrent
                          ? 'bg-slate-800/90 border-amber-400'
                          : 'bg-slate-950/80 hover:bg-slate-800/60 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-mono text-amber-400 font-semibold">
                            {goal.badgeText}
                          </span>
                          {isCurrent && (
                            <span className="text-[11px] font-mono text-emerald-400 font-semibold">
                              Active
                            </span>
                          )}
                        </div>
                        <div className="text-sm font-console font-bold text-white">
                          {goal.title}
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {goal.subtitle}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono text-sky-400">
                        <span>Launch streamlined workspace</span>
                        <span>→</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'customize' && (
            <div className="space-y-5">
              {/* Experience Density Selector */}
              <div className="space-y-2">
                <h3 className="text-sm font-console font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>Workspace Complexity &amp; Density Preset</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Switch between a calm, de-cluttered layout and the full multi-panel studio view at any time. All functionality remains 100% accessible in both modes.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onChangeDensityMode('focused')}
                    className={`p-3.5 rounded-xl border text-left cursor-pointer transition-colors ${
                      densityMode === 'focused'
                        ? 'bg-slate-800 border-amber-400'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-console font-bold text-amber-400">
                        Focused Mode (Recommended)
                      </span>
                      {densityMode === 'focused' && <Check className="w-4 h-4 text-amber-400" />}
                    </div>
                    <p className="text-xs text-slate-300 mt-1">
                      Keeps the Fretboard and primary results above the fold. Tucks secondary matrices and Bay 3 inspectors into clean collapsible drawers.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => onChangeDensityMode('studio')}
                    className={`p-3.5 rounded-xl border text-left cursor-pointer transition-colors ${
                      densityMode === 'studio'
                        ? 'bg-slate-800 border-sky-400'
                        : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-console font-bold text-sky-400">
                        Full Studio Mode
                      </span>
                      {densityMode === 'studio' && <Check className="w-4 h-4 text-sky-400" />}
                    </div>
                    <p className="text-xs text-slate-300 mt-1">
                      Expands all 3 Hardware Console bays (Harmony, Pedals/Levers, String Pulls &amp; Temperament) and secondary harmonic ribbons simultaneously.
                    </p>
                  </button>
                </div>
              </div>

              {/* Hardware Console Layout Mode */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <h3 className="text-sm font-console font-bold text-white flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-sky-400" />
                  <span>Hardware Console Ergonomics</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono text-xs">
                  {[
                    {
                      id: 'compact' as ConsoleLayoutMode,
                      title: '1-Line Compact Ribbon',
                      desc: 'Minimal single-row bar for maximum vertical score & card space'
                    },
                    {
                      id: 'two_bay' as ConsoleLayoutMode,
                      title: '2-Bay Split (Harmony + Pedals)',
                      desc: 'Clean side-by-side Root/Chord picker and Pedal/Lever treadles'
                    },
                    {
                      id: 'three_bay' as ConsoleLayoutMode,
                      title: 'Full 3-Bay Rack',
                      desc: 'Adds Bay 3 live string-pull inspector, JI temperament & role legend'
                    }
                  ].map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeConsoleLayoutMode(opt.id)}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                        consoleLayoutMode === opt.id
                          ? 'bg-slate-800 border-sky-400 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="font-bold text-sky-300">{opt.title}</div>
                      <p className="text-[11px] font-sans text-slate-400 mt-1">{opt.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Global Panel Visibility Toggles */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <h3 className="text-sm font-console font-bold text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-400" />
                  <span>Show / Hide Global Studio Panels</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-mono">
                  <button
                    type="button"
                    onClick={onToggleFretboardCollapsed}
                    className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-700 flex items-center justify-between cursor-pointer"
                  >
                    <span className="text-slate-200">Interactive Neck Fretboard</span>
                    <span className={!isFretboardCollapsed ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                      {!isFretboardCollapsed ? 'Visible' : 'Collapsed'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onTogglePipelineBar}
                    className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-700 flex items-center justify-between cursor-pointer"
                  >
                    <span className="text-slate-200">Cross-Mode Workflow Pipeline Bar</span>
                    <span className={showPipelineBar ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                      {showPipelineBar ? 'Visible' : 'Hidden'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onTogglePedalDock}
                    className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-700 flex items-center justify-between cursor-pointer"
                  >
                    <span className="text-slate-200">Floating Bottom Pedal Dock</span>
                    <span className={pedalDockVisible ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                      {pedalDockVisible ? 'Visible' : 'Hidden'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleQuickStartBanner}
                    className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-slate-700 flex items-center justify-between cursor-pointer"
                  >
                    <span className="text-slate-200">Top Orientation Guide Bar</span>
                    <span className={showQuickStartBanner ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                      {showQuickStartBanner ? 'Visible' : 'Hidden'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'search' && (
            <div className="space-y-2">
              {commandResults.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-400">
                  No matching chords, scales, frets, or modes found. Try typing &ldquo;G7&rdquo;, &ldquo;C maj9&rdquo;, &ldquo;D dorian&rdquo;, or &ldquo;Fret 5&rdquo;.
                </div>
              ) : (
                <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-slate-950 overflow-hidden">
                  {commandResults.map((cmd, idx) => (
                    <button
                      key={cmd.id}
                      type="button"
                      data-testid={`quick-jump-result-${idx}`}
                      onClick={() => {
                        onExecuteCommand(cmd);
                        onClose();
                      }}
                      className="w-full px-4 py-2.5 text-left hover:bg-slate-800/80 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-console font-bold text-white truncate">
                          {cmd.label}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {cmd.detail}
                        </div>
                      </div>
                      <span className="text-[11px] font-mono text-amber-400 uppercase shrink-0">
                        {cmd.category} →
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
