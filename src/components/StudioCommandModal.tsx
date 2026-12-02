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
  pedalDockVisible: boolean;
  showQuickStartBanner: boolean;
  onSelectGoal: (goal: QuickStartGoalPreset) => void;
  onExecuteCommand: (cmd: StudioCommandItem) => void;
  onChangeDensityMode: (density: WorkspaceDensityMode) => void;
  onChangeConsoleLayoutMode: (mode: ConsoleLayoutMode) => void;
  onToggleFretboardCollapsed: () => void;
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
  pedalDockVisible,
  showQuickStartBanner,
  onSelectGoal,
  onExecuteCommand,
  onChangeDensityMode,
  onChangeConsoleLayoutMode,
  onToggleFretboardCollapsed,
  onTogglePedalDock,
  onToggleQuickStartBanner
}) => {
  const [query, setQuery] = React.useState('');
  const [activeTab, setActiveTab] = React.useState<'quickstart' | 'search' | 'customize'>('quickstart');
  const [selectedResultIdx, setSelectedResultIdx] = React.useState<number>(0);
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
      setSelectedResultIdx(0);
    }
  }, [isOpen]);

  const commandResults = searchStudioCommands(query, currentNeck);

  React.useEffect(() => {
    setSelectedResultIdx(0);
  }, [query]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[9990] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 no-print"
      onClick={onClose}
      data-testid="studio-command-modal"
    >
      <div
        className="luthier-popover w-full max-w-3xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div
          className="px-5 py-3.5 border-b flex items-center justify-between gap-4"
          style={{ backgroundColor: 'var(--pg-bg-recessed)', borderColor: 'var(--pg-border)' }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Compass className="w-4 h-4 text-amber-400 shrink-0" />
            <h2 className="font-display text-base sm:text-lg font-semibold truncate" style={{ color: 'var(--pg-text-main)' }}>
              Quick Jump, Workflows &amp; Studio Layout
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            data-testid="close-command-modal-btn"
            className="luthier-btn w-8 h-8 justify-center text-base font-bold leading-none shrink-0"
          >
            ×
          </button>
        </div>

        {/* Search Input Bar */}
        <div className="p-3.5 border-b" style={{ backgroundColor: 'var(--pg-bg-surface)', borderColor: 'var(--pg-border)' }}>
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
                if (e.key === 'Escape') {
                  onClose();
                } else if (e.key === 'ArrowDown' && commandResults.length > 0) {
                  e.preventDefault();
                  if (activeTab !== 'search') setActiveTab('search');
                  setSelectedResultIdx(prev => (prev + 1) % commandResults.length);
                } else if (e.key === 'ArrowUp' && commandResults.length > 0) {
                  e.preventDefault();
                  if (activeTab !== 'search') setActiveTab('search');
                  setSelectedResultIdx(prev => (prev - 1 + commandResults.length) % commandResults.length);
                } else if (e.key === 'Enter' && commandResults.length > 0) {
                  const chosen = commandResults[Math.min(selectedResultIdx, commandResults.length - 1)] || commandResults[0];
                  onExecuteCommand(chosen);
                  onClose();
                }
              }}
              placeholder="Jump to any chord (G7, Cmaj9), scale (D dorian), fret (Fret 7), preset, or mode..."
              aria-label="Search chords, scales, frets, presets, or modes"
              className="w-full pl-10 pr-24 py-2 rounded-xl border text-xs sm:text-sm focus:outline-none focus:border-[var(--pg-accent-amber)] font-mono"
              style={{
                backgroundColor: 'var(--pg-bg-recessed)',
                borderColor: 'var(--pg-border)',
                color: 'var(--pg-text-main)'
              }}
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
          <div className="inline-flex items-center gap-1 mt-3 p-0.5 rounded-lg luthier-well font-ui text-xs">
            <button
              type="button"
              data-testid="command-tab-goals"
              onClick={() => setActiveTab('quickstart')}
              className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
                activeTab === 'quickstart'
                  ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              1. Guided Workflows
            </button>
            <button
              type="button"
              data-testid="command-tab-layout"
              onClick={() => setActiveTab('customize')}
              className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
                activeTab === 'customize'
                  ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              2. Studio Layout
            </button>
            <button
              type="button"
              data-testid="command-tab-jump"
              onClick={() => setActiveTab('search')}
              className={`px-3 py-1.5 rounded-md font-semibold transition-colors cursor-pointer ${
                activeTab === 'search'
                  ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold'
                  : 'text-slate-300 hover:text-white'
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
                  <h3 className="font-display text-base font-semibold" style={{ color: 'var(--pg-text-main)' }}>
                    Choose a Workflow Goal (Auto-Configures Your Workspace)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Each preset tailors the neck geometry and panels for your immediate musical task.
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
                          ? 'luthier-surface border-[var(--pg-accent-amber)]'
                          : 'luthier-well hover:border-slate-600'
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
                        <div className="font-display text-sm font-semibold" style={{ color: 'var(--pg-text-main)' }}>
                          {goal.title}
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed">
                          {goal.subtitle}
                        </p>
                      </div>
                      <div className="pt-2 border-t flex items-center justify-between text-[11px] font-mono text-amber-300" style={{ borderColor: 'var(--pg-border)' }}>
                        <span>Launch workspace</span>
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
              {/* Harmony Selector Ribbon Mode */}
              <div className="space-y-2">
                <h3 className="font-display text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--pg-text-main)' }}>
                  <Sliders className="w-4 h-4 text-amber-400" />
                  <span>Harmony Selector Bar Style</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-mono text-xs">
                  {[
                    {
                      id: 'compact' as ConsoleLayoutMode,
                      title: 'Compact Harmony Ribbon',
                      desc: 'Streamlined root and quality bar for maximum vertical card and score room'
                    },
                    {
                      id: 'three_bay' as ConsoleLayoutMode,
                      title: 'Full Studio Harmony Bar',
                      desc: 'Expanded chord quality strip with Scale Maps sub-mode selector and Diatonic Key of C reference'
                    }
                  ].map(opt => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangeConsoleLayoutMode(opt.id)}
                      className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                        consoleLayoutMode === opt.id
                          ? 'luthier-surface border-[var(--pg-accent-amber)]'
                          : 'luthier-well hover:border-slate-600'
                      }`}
                    >
                      <div className="font-bold text-amber-300">{opt.title}</div>
                      <p className="text-[11px] font-sans text-slate-400 mt-1">{opt.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Global Panel Visibility Toggles */}
              <div className="space-y-2 pt-3 border-t" style={{ borderColor: 'var(--pg-border)' }}>
                <h3 className="font-display text-sm font-semibold flex items-center gap-2" style={{ color: 'var(--pg-text-main)' }}>
                  <Layers className="w-4 h-4 text-emerald-400" />
                  <span>Workspace Panels</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-mono">
                  <button
                    type="button"
                    onClick={onToggleFretboardCollapsed}
                    className="luthier-well p-2.5 hover:border-slate-600 flex items-center justify-between cursor-pointer"
                  >
                    <span style={{ color: 'var(--pg-text-main)' }}>Interactive Neck Fretboard</span>
                    <span className={!isFretboardCollapsed ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                      {!isFretboardCollapsed ? 'Visible' : 'Collapsed'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onTogglePedalDock}
                    className="luthier-well p-2.5 hover:border-slate-600 flex items-center justify-between cursor-pointer"
                  >
                    <span style={{ color: 'var(--pg-text-main)' }}>Optional Bottom Mode Dock</span>
                    <span className={pedalDockVisible ? 'text-emerald-400 font-bold' : 'text-slate-500'}>
                      {pedalDockVisible ? 'Visible' : 'Hidden'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={onToggleQuickStartBanner}
                    className="luthier-well p-2.5 hover:border-slate-600 flex items-center justify-between cursor-pointer"
                  >
                    <span style={{ color: 'var(--pg-text-main)' }}>Bottom Whisper Guide Bar</span>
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
                <div className="divide-y divide-slate-800/80 rounded-xl luthier-well overflow-hidden">
                  {commandResults.map((cmd, idx) => {
                    const isKbSel = idx === selectedResultIdx;
                    return (
                      <button
                        key={cmd.id}
                        type="button"
                        data-testid={`quick-jump-result-${idx}`}
                        onMouseEnter={() => setSelectedResultIdx(idx)}
                        onClick={() => {
                          onExecuteCommand(cmd);
                          onClose();
                        }}
                        className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          isKbSel ? 'bg-[var(--pg-bg-elevated)]' : 'hover:bg-[var(--pg-bg-elevated)]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-semibold truncate" style={{ color: 'var(--pg-text-main)' }}>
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
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
