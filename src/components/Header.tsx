import React from 'react';
import {
  Volume2,
  VolumeX,
  Sliders,
  Piano,
  Smartphone,
  Share2,
  BookOpen,
  Sun,
  Moon,
  Palette,
  Minimize2,
  Maximize2,
  Search,
  Layers,
  Settings,
  Compass,
  Trash2,
  Check
} from 'lucide-react';
import { MarkerStyle, NeckType, ThemePalette, WorkstationMode } from '../types/pedalSteel';
import { WorkspaceDensityMode } from '../utils/workspaceUxEngine';

interface HeaderProps {
  currentNeck: NeckType;
  onNeckChange: (neck: NeckType) => void;
  activeMode: WorkstationMode;
  onModeChange: (mode: WorkstationMode) => void;
  tabCount: number;
  progressionCount?: number;
  pulsingModeBadge?: WorkstationMode | null;
  isAudioPlayingPulse?: boolean;
  onClearTab?: () => void;
  onStartTour?: () => void;
  isMobileMode: boolean;
  onToggleMobileMode: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  palette: ThemePalette;
  onPaletteChange: (palette: ThemePalette) => void;
  markerStyle: MarkerStyle;
  onMarkerStyleChange: (style: MarkerStyle) => void;
  isMidiOpen: boolean;
  onToggleMidi: () => void;
  hasMidiDevice: boolean;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  onTogglePedalDock: () => void;
  onShareLink: () => void;
  onOpenCopedentStudio: () => void;
  onOpenManual: () => void;
  activeContextLabel?: string;
  highlightedFret?: number;
  engagedMechsLabel?: string;
  liveAudioText?: string;
  isConsoleCompact?: boolean;
  onToggleConsoleCompact?: () => void;
  presetLabel?: string;
  densityMode?: WorkspaceDensityMode;
  onToggleDensityMode?: () => void;
  onOpenCommandModal?: () => void;
}

const MODE_GROUPS: {
  groupId: string;
  groupLabel: string;
  items: {
    id: WorkstationMode;
    label: string;
    shortcut: string;
    tip: string;
  }[];
}[] = [
  {
    groupId: 'explore',
    groupLabel: 'Explore',
    items: [
      {
        id: 'chord',
        label: 'Chords',
        shortcut: 'Alt+1',
        tip: 'Chords Explorer (Alt+1): Find all playable pedal, lever, and bar-slant chord grips across the neck'
      },
      {
        id: 'scale',
        label: 'Scales',
        shortcut: 'Alt+2',
        tip: 'Scales Explorer (Alt+2): Map 5-fret stationary scale pockets and harmonized dyad/triad pathways'
      }
    ]
  },
  {
    groupId: 'labs',
    groupLabel: 'Labs',
    items: [
      {
        id: 'gripanalyzer',
        label: 'Grip Lab',
        shortcut: 'Alt+3',
        tip: 'Grip Lab (Alt+3): Click any combination of strings on the neck to identify chord names, interval roles, and harmonic lenses'
      },
      {
        id: 'progression',
        label: 'Progression Lab',
        shortcut: 'Alt+4',
        tip: 'Progression Lab (Alt+4): Sequence chords and solve smooth minimal-bar-movement voice-leading paths'
      },
      {
        id: 'righthand',
        label: 'Picking Drills',
        shortcut: 'Alt+7',
        tip: 'Right-Hand Picking Drills (Alt+7): Practice rolls, blocking, chimes, and string-skipping patterns with animated string visualizers'
      },
      {
        id: 'quiz',
        label: 'Trainer',
        shortcut: 'Alt+8',
        tip: 'Trainer & Quiz (Alt+8): Interactive fretboard, copedent, NNS, and ear-training drills'
      }
    ]
  },
  {
    groupId: 'write',
    groupLabel: 'Write',
    items: [
      {
        id: 'nnschart',
        label: 'Chart Writer',
        shortcut: 'Alt+5',
        tip: 'Nashville Number Chart Writer (Alt+5): Build, transpose, play back, and print Nashville Number System song charts'
      },
      {
        id: 'tabwriter',
        label: 'Tab Writer',
        shortcut: 'Alt+6',
        tip: 'Tablature & Staff Writer (Alt+6): Stamp fretboard grips into 10/12-string pedal steel tab and grand staff notation'
      }
    ]
  }
];

const PALETTE_OPTIONS: { id: ThemePalette; label: string; dotClass: string; tip: string }[] = [
  { id: 'pool', label: '8-Ball', dotClass: 'bg-emerald-400', tip: 'Pool Hall / 8-Ball Felt Green & Chrome' },
  { id: 'vegas', label: 'Vegas', dotClass: 'bg-amber-400', tip: 'Bakersfield & Vegas Neon Gold & Crimson' },
  { id: 'speedway', label: 'Speedway', dotClass: 'bg-sky-400', tip: 'Daytona Speedway Cobalt & Racing Orange' },
  { id: 'tiki', label: 'Tiki', dotClass: 'bg-teal-400', tip: 'Polynesian Tiki Lounge Turquoise & Coral' },
  { id: 'studio', label: 'Studio', dotClass: 'bg-slate-300', tip: 'Nashville Studio Brushed Aluminum & Slate' }
];

export const Header: React.FC<HeaderProps> = ({
  currentNeck,
  onNeckChange,
  activeMode,
  onModeChange,
  tabCount,
  progressionCount = 0,
  pulsingModeBadge = null,
  isAudioPlayingPulse = false,
  onClearTab,
  onStartTour,
  isMobileMode,
  onToggleMobileMode,
  theme,
  onToggleTheme,
  palette,
  onPaletteChange,
  markerStyle,
  onMarkerStyleChange,
  isMidiOpen,
  onToggleMidi,
  hasMidiDevice,
  audioEnabled,
  onToggleAudio,
  onTogglePedalDock,
  onShareLink,
  onOpenCopedentStudio,
  onOpenManual,
  activeContextLabel,
  highlightedFret = 0,
  engagedMechsLabel = 'Open',
  liveAudioText,
  isConsoleCompact = false,
  onToggleConsoleCompact,
  presetLabel,
  densityMode = 'focused',
  onToggleDensityMode,
  onOpenCommandModal
}) => {
  const [isSettingsOpen, setIsSettingsOpen] = React.useState(false);
  const settingsRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!isSettingsOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setIsSettingsOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [isSettingsOpen]);

  const neckShortLabel =
    currentNeck === 'c6' ? 'C6 (10-Str)' : currentNeck === 'e9' ? 'E9 (10-Str)' : 'U12 (12-Str)';

  return (
    <header className="no-print sticky top-0 z-40 backdrop-blur-md bg-slate-950/95 border-b border-slate-800/90 shadow-md">
      <div className="max-w-[1640px] mx-auto px-3 sm:px-6 py-2 flex flex-col gap-1.5">
        {/* Tier 1: Brand + Neck Selector | Grouped Mode Navigation | Focused Primary Controls + Settings Drawer */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Left: Brand + Neck Selector + Copedent Studio */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <div
              className="flex items-center gap-2"
              title="Pedalgogue — Interactive Pedal Steel Guitar Harmony, Copedent & Tablature Workstation"
            >
              <div className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24]" />
              <div>
                <h1 className="text-base sm:text-lg font-console font-bold tracking-tight text-white leading-none">
                  PEDAL<span className="text-amber-400">GOGUE</span>
                </h1>
              </div>
            </div>

            {/* Neck Selector: C6 / E9 / U12 */}
            <div
              className="inline-flex rounded-lg bg-slate-900 p-0.5 border border-slate-800"
              role="group"
              aria-label="Pedal Steel Neck Tuning Selector"
            >
              <button
                type="button"
                onClick={() => onNeckChange('c6')}
                title="Switch to C6 10-String Neck (Texas Swing, Jazz & Extended Chord Voicings)"
                className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  currentNeck === 'c6'
                    ? 'bg-amber-500 text-slate-950 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                C6
              </button>
              <button
                type="button"
                onClick={() => onNeckChange('e9')}
                title="Switch to E9 10-String Neck (Nashville Country, Pop & Chromatic Pedals A/B/C)"
                className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  currentNeck === 'e9'
                    ? 'bg-sky-500 text-slate-950 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                E9
              </button>
              <button
                type="button"
                onClick={() => onNeckChange('u12')}
                title="Switch to U12 12-String Universal Neck (Combined E9 + B6 Extended Range)"
                className={`px-2.5 py-1 rounded-md text-xs font-mono font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  currentNeck === 'u12'
                    ? 'bg-purple-500 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                U12
              </button>
            </div>

            {/* Copedent Studio Button */}
            <button
              type="button"
              onClick={onOpenCopedentStudio}
              data-testid="header-copedent-studio-btn"
              title="Open Copedent Studio: Customize open string tunings, floor pedals, knee levers, half-stops, and tuning splits"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-xs font-mono font-semibold text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Copedent Studio</span>
            </button>
          </div>

          {/* Center: Grouped Primary Navigation (Explore | Labs | Write) */}
          <nav
            className="flex items-center gap-1.5 overflow-x-auto max-w-full py-0.5 studio-scroll"
            aria-label="Workstation Mode Navigation"
          >
            {MODE_GROUPS.map(group => (
              <div
                key={group.groupId}
                className="inline-flex items-center gap-0.5 bg-slate-900/90 p-0.5 rounded-lg border border-slate-800 shrink-0"
                role="group"
                aria-label={`${group.groupLabel} Tools`}
              >
                <span className="px-1.5 text-[9.5px] font-mono font-extrabold uppercase tracking-wider text-slate-500 select-none hidden xl:inline">
                  {group.groupLabel}
                </span>
                {group.items.map(m => {
                  const isActive = activeMode === m.id;
                  const isTab = m.id === 'tabwriter';
                  const isProg = m.id === 'progression';
                  const isPulsing = pulsingModeBadge === m.id;

                  return (
                    <div key={m.id} className="inline-flex items-center">
                      <button
                        type="button"
                        onClick={() => onModeChange(m.id)}
                        title={m.tip}
                        data-testid={`nav-mode-${m.id}`}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-sky-600 text-white shadow-xs'
                            : isPulsing
                            ? 'bg-amber-500/25 text-amber-200 ring-2 ring-amber-400 animate-pulse'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                        }`}
                      >
                        <span>{m.label}</span>
                        {isProg && progressionCount > 0 && (
                          <span
                            data-testid="nav-progression-count-badge"
                            className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-extrabold tabular-nums transition-transform ${
                              isPulsing
                                ? 'bg-amber-400 text-slate-950 scale-110 ring-2 ring-white'
                                : isActive
                                ? 'bg-sky-900/90 text-sky-200 border border-sky-300/40'
                                : 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30'
                            }`}
                            title={`${progressionCount} chord slots in Progression Lab`}
                          >
                            {progressionCount}
                          </span>
                        )}
                        {isTab && tabCount > 0 && (
                          <span
                            data-testid="nav-tab-count-badge"
                            className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-extrabold tabular-nums transition-transform ${
                              isPulsing
                                ? 'bg-amber-400 text-slate-950 scale-110 ring-2 ring-white'
                                : isActive
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            }`}
                            title={`Saved in Browser — ${tabCount} active beat ${tabCount === 1 ? 'step' : 'steps'} in Tab Writer`}
                          >
                            {tabCount}
                          </span>
                        )}
                      </button>
                      {isTab && tabCount > 0 && onClearTab && (
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            onClearTab();
                          }}
                          data-testid="header-clear-tab-btn"
                          title={`Clear all ${tabCount} steps in Tab Writer and start a fresh blank tab`}
                          className="ml-0.5 px-1 py-0.5 rounded text-[10px] font-mono text-slate-500 hover:text-rose-300 hover:bg-rose-950/50 transition-colors cursor-pointer"
                          aria-label="Clear Tab Writer steps"
                        >
                          ×
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* Right: Essential Studio Controls + Consolidated Settings Menu */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {/* Quick Find / Command Palette Button */}
            {onOpenCommandModal && (
              <button
                type="button"
                onClick={onOpenCommandModal}
                data-testid="header-quick-find-btn"
                title="Open Studio Command & Quick-Start Launcher (Ctrl+K): Jump to any chord, scale, fret, copedent preset, or workflow goal"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-xs font-mono font-bold text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Quick Find</span>
                <kbd className="hidden xl:inline px-1 py-0.2 rounded bg-slate-950 border border-slate-700 text-[9px] text-slate-400">
                  Ctrl+K
                </kbd>
              </button>
            )}

            {/* Audio Synth Toggle with Real-Time Visual Playback Indicator */}
            <button
              type="button"
              onClick={onToggleAudio}
              data-testid="header-synth-toggle-btn"
              data-audio-playing={isAudioPlayingPulse ? 'true' : 'false'}
              title={
                audioEnabled
                  ? 'WebAudio Pedal Steel Synthesizer is ENABLED (Click any fret or string to hear notes; click here to mute)'
                  : 'WebAudio Synthesizer is MUTED (Click to enable sound)'
              }
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-mono font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                !audioEnabled
                  ? 'bg-slate-900 text-slate-500 border-slate-800'
                  : isAudioPlayingPulse
                  ? 'bg-emerald-500/30 text-emerald-200 border-emerald-400 ring-2 ring-emerald-400/50 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
              }`}
            >
              {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{audioEnabled ? 'Synth: On' : 'Muted'}</span>
              {audioEnabled && (
                <span
                  aria-hidden="true"
                  className="inline-flex items-end gap-0.5 h-3 ml-0.5"
                  title={isAudioPlayingPulse ? 'Audio voice active' : 'Audio synth ready'}
                >
                  <span
                    className={`w-0.5 rounded-full transition-all duration-150 ${
                      isAudioPlayingPulse ? 'h-3 bg-emerald-300 animate-bounce' : 'h-1.5 bg-emerald-500/60'
                    }`}
                  />
                  <span
                    className={`w-0.5 rounded-full transition-all duration-150 ${
                      isAudioPlayingPulse ? 'h-2.5 bg-sky-300 animate-pulse' : 'h-2 bg-emerald-500/60'
                    }`}
                  />
                  <span
                    className={`w-0.5 rounded-full transition-all duration-150 ${
                      isAudioPlayingPulse ? 'h-3 bg-amber-300 animate-bounce' : 'h-1 bg-emerald-500/60'
                    }`}
                  />
                </span>
              )}
            </button>

            {/* 3-Step Guided Tour Trigger */}
            {onStartTour && (
              <button
                type="button"
                onClick={onStartTour}
                data-testid="header-guided-tour-btn"
                title="Launch the 3-Step Interactive Spotlight Tour of Pedalgogue"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-mono text-sky-300 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Tour</span>
              </button>
            )}

            {/* Studio Manual Quick Button */}
            <button
              type="button"
              onClick={onOpenManual}
              data-testid="header-manual-btn"
              title="Open Pedalgogue Studio Manual, Jargon Glossary & Feature Guide (?)"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-mono text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Manual</span>
            </button>

            {/* Consolidated Studio Utilities & Appearance Drawer Button */}
            <div className="relative" ref={settingsRef}>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(prev => !prev)}
                data-testid="header-settings-menu-btn"
                aria-expanded={isSettingsOpen}
                title="Open Studio Settings: Theme Palettes, Light/Dark Mode, MIDI Input, Mobile/Music Stand Mode, Console Density & Share Link"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-mono font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSettingsOpen
                    ? 'bg-sky-600 text-white border-sky-400'
                    : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
                }`}
              >
                <Settings className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Studio Options</span>
              </button>

              {isSettingsOpen && (
                <div
                  data-testid="header-settings-popover"
                  className="
                    absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-slate-950 border border-slate-700
                    shadow-2xl p-3.5 z-50 space-y-3.5 font-mono text-xs
                  "
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="font-console font-bold text-white text-sm">
                      Studio Options &amp; Appearance
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsSettingsOpen(false)}
                      className="text-slate-400 hover:text-white px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 cursor-pointer"
                    >
                      Done
                    </button>
                  </div>

                  {/* Section 1: Workspace Layout & Density */}
                  <div className="space-y-1.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Workspace Layout &amp; Stand Modes
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {onToggleDensityMode && (
                        <button
                          type="button"
                          onClick={onToggleDensityMode}
                          className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border font-bold cursor-pointer ${
                            densityMode === 'focused'
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                              : 'bg-slate-900 border-slate-800 text-slate-300'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Layers className="w-3.5 h-3.5" />
                            <span>{densityMode === 'focused' ? 'Focus View' : 'Full Studio'}</span>
                          </span>
                          {densityMode === 'focused' && <Check className="w-3 h-3" />}
                        </button>
                      )}

                      {onToggleConsoleCompact && (
                        <button
                          type="button"
                          onClick={onToggleConsoleCompact}
                          className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border font-bold cursor-pointer ${
                            isConsoleCompact
                              ? 'bg-sky-500/15 border-sky-500/40 text-sky-300'
                              : 'bg-slate-900 border-slate-800 text-slate-300'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            {isConsoleCompact ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
                            <span>{isConsoleCompact ? 'Compact Bar' : 'Full Console'}</span>
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={onToggleMobileMode}
                        className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border font-bold cursor-pointer ${
                          isMobileMode
                            ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                            : 'bg-slate-900 border-slate-800 text-slate-300'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <Smartphone className="w-3.5 h-3.5" />
                          <span>Music Stand / Mobile</span>
                        </span>
                        {isMobileMode && <Check className="w-3 h-3" />}
                      </button>

                      <button
                        type="button"
                        onClick={onTogglePedalDock}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold cursor-pointer"
                      >
                        <span>Floating Pedal Dock</span>
                      </button>
                    </div>
                  </div>

                  {/* Section 2: Fretboard Inlay Markers & Light/Dark Theme */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Display &amp; Aesthetic Palette
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={onToggleTheme}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold cursor-pointer"
                      >
                        {theme === 'light' ? <Moon className="w-3.5 h-3.5 text-slate-300" /> : <Sun className="w-3.5 h-3.5 text-amber-300" />}
                        <span>{theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onMarkerStyleChange(markerStyle === 'suits' ? 'dots' : 'suits')}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold cursor-pointer"
                        title="Toggle between Playing Card Suit Inlays (♦ ♠ ♣ ♥) and Classic Fret Dots (●)"
                      >
                        {markerStyle === 'suits' ? 'Inlays: Suits ♦♠' : 'Inlays: Dots ●'}
                      </button>
                    </div>

                    <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
                      <Palette className="w-3.5 h-3.5 text-slate-400 ml-1 shrink-0" />
                      {PALETTE_OPTIONS.map(p => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => onPaletteChange(p.id)}
                          title={p.tip}
                          className={`flex-1 inline-flex items-center justify-center gap-1 px-1.5 py-1 rounded text-[10.5px] font-bold transition-all cursor-pointer ${
                            palette === p.id
                              ? 'bg-slate-700 text-white shadow-xs ring-1 ring-slate-500'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${p.dotClass}`} />
                          <span>{p.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Section 3: MIDI, Share, Clear Tab */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Hardware MIDI &amp; Session Actions
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onToggleMidi();
                          setIsSettingsOpen(false);
                        }}
                        className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-bold cursor-pointer ${
                          isMidiOpen
                            ? 'bg-purple-600 text-white border-purple-400'
                            : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
                        }`}
                      >
                        <Piano className="w-3.5 h-3.5" />
                        <span>MIDI Converter</span>
                        {hasMidiDevice && <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onShareLink();
                          setIsSettingsOpen(false);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5 text-sky-400" />
                        <span>Copy Share Link</span>
                      </button>
                    </div>

                    {onClearTab && tabCount > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          onClearTab();
                          setIsSettingsOpen(false);
                        }}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/50 border border-rose-500/40 text-rose-200 font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Clear Tab Writer Scratchpad ({tabCount} steps)</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tier 2: Compact Contextual Status Bar */}
        <div
          className="pt-1 border-t border-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums"
          aria-label="Active Instrument Status Bar"
        >
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-amber-400 font-bold">{neckShortLabel}</span>
            {presetLabel && (
              <>
                <span aria-hidden="true" className="text-slate-700">·</span>
                <span className="text-slate-300">{presetLabel}</span>
              </>
            )}
            <span aria-hidden="true" className="text-slate-700">|</span>
            <span className="text-slate-400">
              Target:{' '}
              <strong className="text-white">
                {activeMode === 'quiz' ? 'Blind / Interactive Quiz' : activeContextLabel || 'C Major'}
              </strong>
            </span>
            <span aria-hidden="true" className="text-slate-700">·</span>
            <span className="text-slate-400">
              Bar:{' '}
              <strong className="text-sky-300">Fret {highlightedFret}</strong>
            </span>
            <span aria-hidden="true" className="text-slate-700">·</span>
            <span className="text-slate-400">
              Pedals/Levers:{' '}
              <strong className={engagedMechsLabel !== 'Open' ? 'text-orange-300' : 'text-emerald-300'}>
                {activeMode === 'quiz' ? 'Interactive' : engagedMechsLabel}
              </strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            {liveAudioText && (
              <span
                data-testid="header-live-audio-readout"
                className={`px-2 py-0.5 rounded border font-semibold transition-all ${
                  isAudioPlayingPulse
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 shadow-xs'
                    : 'bg-sky-950/60 border-sky-500/30 text-sky-300'
                }`}
              >
                {liveAudioText}
              </span>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
