import React from 'react';
import {
  Sliders,
  Volume2,
  VolumeX,
  Share2,
  BookOpen,
  Sun,
  Moon,
  Smartphone,
  PanelBottom,
  Minimize2,
  Maximize2,
  Radio,
  Palette,
  Search,
  Sparkles
} from 'lucide-react';
import { MarkerStyle, NeckType, ThemePalette, WorkstationMode } from '../types/pedalSteel';
import { WorkspaceDensityMode } from '../utils/workspaceUxEngine';

export const PALETTE_OPTIONS: {
  id: ThemePalette;
  label: string;
  shortLabel: string;
  dotClass: string;
  darkDesc: string;
  lightDesc: string;
  swatchesDark: string[];
  swatchesLight: string[];
}[] = [
  {
    id: 'pool',
    label: '8-Ball Green',
    shortLabel: '8-Ball',
    dotClass: 'bg-emerald-500',
    darkDesc: '8-Ball Dark Billiard Felt (#0d281e)',
    lightDesc: '8-Ball Chalked Baize (#e5ece6)',
    swatchesDark: ['#0d281e', '#d97706', '#f43f5e', '#10b981', '#f8fafc'],
    swatchesLight: ['#e5ece6', '#b45309', '#e11d48', '#059669', '#1e293b']
  },
  {
    id: 'vegas',
    label: 'Vegas Baize',
    shortLabel: 'Vegas',
    dotClass: 'bg-amber-500',
    darkDesc: 'Vegas Casino Baize Dark (#0b2219)',
    lightDesc: 'Vintage Poker Parchment (#ede9dc)',
    swatchesDark: ['#0b2219', '#f59e0b', '#f43f5e', '#10b981', '#fef3c7'],
    swatchesLight: ['#ede9dc', '#d97706', '#be123c', '#047857', '#292524']
  },
  {
    id: 'speedway',
    label: 'Speedway Red',
    shortLabel: 'Speedway',
    dotClass: 'bg-rose-500',
    darkDesc: 'Rockabilly Speedway Dark (#1a0f0f)',
    lightDesc: 'Classic Diner Enamel (#f1e7e7)',
    swatchesDark: ['#1a0f0f', '#fbbf24', '#e11d48', '#f43f5e', '#f8fafc'],
    swatchesLight: ['#f1e7e7', '#d97706', '#be123c', '#9f1239', '#262626']
  },
  {
    id: 'tiki',
    label: 'Tiki Lagoon',
    shortLabel: 'Tiki',
    dotClass: 'bg-cyan-400',
    darkDesc: 'Tiki Lagoon Dark (#081d24)',
    lightDesc: 'Cabana Seafoam (#e2eff2)',
    swatchesDark: ['#081d24', '#f59e0b', '#f43f5e', '#06b6d4', '#ecfeff'],
    swatchesLight: ['#e2eff2', '#d97706', '#e11d48', '#0891b2', '#164e63']
  },
  {
    id: 'studio',
    label: 'Studio Slate',
    shortLabel: 'Studio',
    dotClass: 'bg-sky-400',
    darkDesc: 'Midnight Studio Slate (#090d16)',
    lightDesc: 'Studio Warm Parchment (#f4f1ea)',
    swatchesDark: ['#090d16', '#f59e0b', '#f43f5e', '#0ea5e9', '#f8fafc'],
    swatchesLight: ['#f4f1ea', '#b45309', '#e11d48', '#0284c7', '#0f172a']
  }
];

interface HeaderProps {
  currentNeck: NeckType;
  onNeckChange: (neck: NeckType) => void;
  activeMode: WorkstationMode;
  onModeChange: (mode: WorkstationMode) => void;
  tabCount: number;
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

export const Header: React.FC<HeaderProps> = ({
  currentNeck,
  onNeckChange,
  activeMode,
  onModeChange,
  tabCount,
  isMobileMode,
  onToggleMobileMode,
  theme,
  onToggleTheme,
  palette,
  onPaletteChange,
  isMidiOpen,
  onToggleMidi,
  hasMidiDevice,
  audioEnabled,
  onToggleAudio,
  onTogglePedalDock,
  onShareLink,
  onOpenCopedentStudio,
  onOpenManual,
  activeContextLabel = 'C Major',
  highlightedFret = 0,
  engagedMechsLabel = 'Open',
  liveAudioText = '',
  isConsoleCompact = false,
  onToggleConsoleCompact,
  densityMode = 'focused',
  onToggleDensityMode,
  onOpenCommandModal
}) => {
  const [mobileToolsOpen, setMobileToolsOpen] = React.useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = React.useState(false);

  const activePaletteMeta = PALETTE_OPTIONS.find(p => p.id === palette) || PALETTE_OPTIONS[0];

  const modeGroups: {
    groupLabel: string;
    items: { id: WorkstationMode; label: string; count?: number; tip: string }[];
  }[] = [
    {
      groupLabel: 'Explore',
      items: [
        {
          id: 'chord',
          label: 'Chords',
          tip: 'Chord & Voicings Explorer: Find open, pedal/lever, and slanted bar grips for 30 chord types across the neck (Alt+1)'
        },
        {
          id: 'scale',
          label: 'Scales',
          tip: 'Scales, Pockets & Harmonized Pairs: Explore 25 scales in stationary 5-fret pockets or horizontal harmonized string pairs (Alt+2)'
        },
        {
          id: 'gripanalyzer',
          label: 'Grip Lab',
          tip: 'Interactive Grip & Voicing Lab: Click any notes on the fretboard while engaging pedals/levers to identify exact chords, inversions, and rootless voicings (Alt+3)'
        }
      ]
    },
    {
      groupLabel: 'Arrange',
      items: [
        {
          id: 'progression',
          label: 'Progression Lab',
          tip: 'Progression Lab & Voice-Leading: Analyze chord progressions, test Nashville numbers, and compute minimal-bar-movement voice-leading paths (Alt+4)'
        },
        {
          id: 'nnschart',
          label: 'Chart Writer',
          tip: 'Nashville Number System Chart Writer: Write, print, and save authentic NNS charts with split bars, diamonds, pushes, and stamped pedal steel grips and tabs (Alt+5)'
        },
        {
          id: 'tabwriter',
          label: 'Tab Writer',
          count: tabCount,
          tip: '10/12-String Tablature Writer: Compose pedal steel arrangements with partial ties, pedal bends, bar slides, ASCII copy, and Standard MIDI (.mid) export (Alt+6)'
        }
      ]
    },
    {
      groupLabel: 'Practice',
      items: [
        {
          id: 'righthand',
          label: 'Picking Drills',
          tip: 'Right-Hand Picking Permutation Drills: Practice 4- and 5-string T·I·M·R fingerpicking patterns synced to your active fret and engaged pedals (Alt+7)'
        },
        {
          id: 'quiz',
          label: 'Trainer',
          tip: 'Fretboard, Copedent & Ear Trainer: Test note radar, changer mechanics, grip anatomy, same-fret pedal pivots, and ear dictation (Alt+8)'
        }
      ]
    }
  ];

  const necks: { id: NeckType; label: string; tip: string }[] = [
    {
      id: 'c6',
      label: 'C6',
      tip: 'Switch to 10-String C6 Neck (D4–C2 tuning with Floor Pedals P5–P8 & Knee Levers)'
    },
    {
      id: 'e9',
      label: 'E9',
      tip: 'Switch to 10-String E9 Chromatic Neck (F#4–B2 tuning with Floor Pedals A, B, C & Knee Levers)'
    },
    {
      id: 'u12',
      label: 'U12',
      tip: 'Switch to 12-String Universal E9/B6 Neck (12 strings combining E9th and B6th tunings on a single neck)'
    }
  ];

  return (
    <div className="sticky top-0 z-40 no-print">
      {/* Row 1: Primary Navigation Bar with Mid-Century Pinstripe Script & Playing Card Suit Motifs */}
      <header className="hotrod-header no-print">
        <div className="max-w-[1640px] mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-4">
          {/* Zone 1: Unambiguous Mid-Century Pinstripe Script Headstock Emblem */}
          <div className="flex items-center shrink-0 select-none">
            <div
              className="headstock-badge inline-flex items-center gap-1.5 sm:gap-2 shrink-0"
              title="Pedalgogue — C6, E9 & U12 Pedal Steel Guitar Workstation"
            >
              <span className="inline-flex items-center gap-0.5 sm:gap-1 text-[10px] sm:text-xs font-serif tracking-tighter" aria-hidden="true">
                <span className="text-rose-500 drop-shadow-xs">♦</span>
                <span className="text-amber-200 drop-shadow-xs">♠</span>
              </span>
              <span className="text-xl sm:text-[26px] leading-none pinstripe-wordmark" aria-label="Pedalgogue">
                Pedal<span className="pinstripe-g">g</span>o<span className="pinstripe-g">g</span>ue
              </span>
              <span className="inline-flex items-center gap-0.5 sm:gap-1 text-[10px] sm:text-xs font-serif tracking-tighter" aria-hidden="true">
                <span className="text-emerald-400 drop-shadow-xs">♣</span>
                <span className="text-rose-500 drop-shadow-xs">♥</span>
              </span>
            </div>
          </div>

          {/* Zone 2 (Desktop): Primary Workstation Mode Links Grouped by Workflow Pillar */}
          <nav
            className="hidden lg:flex items-center gap-4 xl:gap-5 overflow-x-auto studio-scroll py-1 min-w-0"
            aria-label="Workstation Modes"
          >
            {modeGroups.map((group, gIdx) => (
              <React.Fragment key={group.groupLabel}>
                {gIdx > 0 && (
                  <span
                    aria-hidden="true"
                    className="h-4 w-px bg-slate-800 shrink-0 inline-block"
                  />
                )}
                <div className="flex items-center gap-3.5 xl:gap-4 shrink-0">
                  {group.items.map(m => {
                    const isAct = activeMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => onModeChange(m.id)}
                        title={m.tip}
                        className={`relative py-1.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isAct
                            ? 'text-amber-400'
                            : 'text-slate-400 hover:text-slate-100'
                        }`}
                      >
                        <span>{m.label}</span>
                        {m.count !== undefined && m.count > 0 && (
                          <span
                            className="ml-1.5 text-[11px] font-mono text-sky-400 tabular-nums"
                            title={`${m.count} beat step(s) currently transcribed in Tab Writer`}
                          >
                            ({m.count})
                          </span>
                        )}
                        {isAct && (
                          <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-400 rounded-full" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </React.Fragment>
            ))}
          </nav>

          {/* Zone 3: Quick Find & Copedent Studio Actions */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {onOpenCommandModal && (
              <button
                type="button"
                onClick={onOpenCommandModal}
                data-testid="open-command-modal-btn"
                aria-label="Quick Find and Workspace Layout Customizer"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 hover:text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Open Quick-Start Guide, Chord/Scale Jump Search & Workspace Layout Customizer (Ctrl+K)"
              >
                <Search className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden xl:inline">Quick Find</span>
                <kbd className="hidden md:inline-block px-1 py-0.2 rounded bg-slate-950 border border-slate-700 text-[10px] font-mono text-slate-400">
                  Ctrl+K
                </kbd>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenCopedentStudio}
              className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
              title="Open Copedent Configuration Studio: Load standard E9th, C6th, and Universal 12-string copedent presets or customize open string tunings and pedal/lever semitone pulls"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Copedent Studio</span>
              <span className="sm:hidden">Copedent</span>
            </button>
          </div>
        </div>

        {/* Tablet/Mobile Horizontal Mode Strip (< lg) */}
        <nav
          className="lg:hidden px-3 sm:px-6 py-1.5 border-t border-slate-800/70 flex items-center gap-3 overflow-x-auto studio-scroll"
          aria-label="Workstation Modes Mobile"
        >
          {modeGroups.flatMap(g => g.items).map(m => {
            const isAct = activeMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onModeChange(m.id)}
                className={`relative py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isAct ? 'text-amber-400' : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <span>{m.label}</span>
                {m.count !== undefined && m.count > 0 && (
                  <span className="ml-1 text-[10px] font-mono text-sky-400 tabular-nums">
                    ({m.count})
                  </span>
                )}
                {isAct && (
                  <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-400 rounded-full" />
                )}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Row 2: Instrument Command & Live Harmonic Status */}
      <div className="no-print bg-slate-950/90 border-b border-slate-800/90 backdrop-blur-md">
        <div className="max-w-[1640px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2.5">
          {/* Left: Tri-Neck Segmented Switch & Live Musical Context */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <div
              className="inline-flex items-center p-0.5 rounded-lg bg-slate-900 border border-slate-800"
              role="group"
              aria-label="Neck Selector"
            >
              {necks.map(n => {
                const active = currentNeck === n.id;
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => onNeckChange(n.id)}
                    title={n.tip}
                    className={`px-3 py-1 rounded-md text-xs font-bold font-mono transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-amber-500 text-slate-950 font-extrabold shadow-xs'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {n.label}
                  </button>
                );
              })}
            </div>

            {/* Live Musical Context */}
            <div className="hidden md:flex items-center gap-2 text-xs text-slate-400 font-mono tabular-nums whitespace-nowrap">
              <span
                className="text-slate-200 font-semibold"
                title="Currently selected harmonic target (Chord or Scale)"
              >
                {activeContextLabel}
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span title="Current steel bar fret position on the neck">
                Fret <strong className="text-sky-400">{highlightedFret}</strong>
              </span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span title="Currently engaged floor pedals and knee levers">
                Changers: <strong className="text-amber-400">{engagedMechsLabel}</strong>
              </span>
              {liveAudioText && (
                <>
                  <span aria-hidden="true" className="text-slate-600">·</span>
                  <span
                    className="text-emerald-400 font-semibold"
                    title="Last auditioned note pitch and frequency in Hz"
                  >
                    {liveAudioText}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Right: Workspace Density, Studio Utilities & Collapsible Palette Selector */}
          <div className="flex items-center gap-1.5 flex-wrap font-mono">
            {onToggleDensityMode && activeMode !== 'quiz' && (
              <button
                type="button"
                onClick={onToggleDensityMode}
                data-testid="toggle-density-mode-btn"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  densityMode === 'focused'
                    ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                    : 'bg-sky-500/15 border-sky-500/50 text-sky-300'
                }`}
                title={
                  densityMode === 'focused'
                    ? 'Focused View Active (De-cluttered layout with primary voicings above the fold) — Click to switch to Full Studio View'
                    : 'Full Studio View Active (All 3 Console Bays & Ribbons expanded) — Click to switch to Focused View'
                }
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{densityMode === 'focused' ? 'View: Focused' : 'View: Full Studio'}</span>
              </button>
            )}

            {onToggleConsoleCompact && activeMode !== 'quiz' && (
              <button
                type="button"
                onClick={onToggleConsoleCompact}
                className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isConsoleCompact
                    ? 'bg-sky-500/15 border-sky-500/50 text-sky-300'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-300'
                }`}
                title="Cycle the Hardware Console between 1-Line Compact Ribbon, 2-Bay Split, and Full 3-Bay Rack"
              >
                {isConsoleCompact ? (
                  <>
                    <Maximize2 className="w-3.5 h-3.5 text-sky-400" />
                    <span className="hidden xl:inline">Expand Console</span>
                  </>
                ) : (
                  <>
                    <Minimize2 className="w-3.5 h-3.5 text-slate-400" />
                    <span className="hidden xl:inline">Compact Console</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={onToggleAudio}
              className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                audioEnabled
                  ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/40 text-emerald-300'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-400'
              }`}
              title="Toggle the Pedal Steel Web Audio Synthesizer On or Off"
            >
              {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>{audioEnabled ? 'Synth: On' : 'Synth: Off'}</span>
            </button>

            {isMobileMode ? (
              <>
                <button
                  type="button"
                  onClick={onToggleMobileMode}
                  title="Exit compact 5-fret mobile window mode and restore full desktop fretboard"
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-bold bg-amber-500 text-slate-950 border border-amber-400 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>MOBILE: ON</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMobileToolsOpen(!mobileToolsOpen)}
                  title="Show or hide additional studio utility controls"
                  className="px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-sky-300 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  TOOLS {mobileToolsOpen ? '▲' : '▼'}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onToggleMidi}
                  className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isMidiOpen || hasMidiDevice
                      ? 'bg-indigo-600/25 border-indigo-500/60 text-indigo-200'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-300'
                  }`}
                  title="Open Web MIDI Controller & Virtual Keyboard Converter to translate MIDI notes or chords into playable pedal steel grips"
                >
                  <Radio className="w-3.5 h-3.5 text-indigo-400" />
                  <span>MIDI</span>
                </button>

                <button
                  type="button"
                  onClick={onTogglePedalDock}
                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  title="Toggle the sticky bottom Pedal & Knee Lever Dock for thumb-friendly pedal switching while scrolling"
                >
                  <PanelBottom className="w-3.5 h-3.5 text-amber-400" />
                  <span className="hidden 2xl:inline">Pedal Dock</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleMobileMode}
                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  title="Toggle 5-Fret Mobile Window Mode (zoomed-in pocket view & vertical neck orientation)"
                >
                  <Smartphone className="w-3.5 h-3.5 text-slate-400" />
                  <span className="hidden 2xl:inline">Mobile</span>
                </button>

                <button
                  type="button"
                  onClick={onShareLink}
                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  title="Copy a shareable permalink encoding your active neck, copedent, chord/scale, and Tab Writer arrangement"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span className="hidden 2xl:inline">Share</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenManual}
                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-sky-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  title="Open the searchable 9-Chapter Pedalgogue Reference Manual & Pedal Steel Guide"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Manual</span>
                </button>
              </>
            )}

            {/* Light / Dark Mode Switch */}
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title={`Switch between Dark Mode (${activePaletteMeta.darkDesc}) and Light Mode (${activePaletteMeta.lightDesc})`}
            >
              {theme === 'light' ? (
                <>
                  <Moon className="w-3.5 h-3.5 text-slate-300" />
                  <span>Dark</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-400" />
                  <span>Light</span>
                </>
              )}
            </button>

            {/* Subtle Collapsible Aesthetic Palette Selector (Defaults to Icon-Only at Far Right) */}
            <div
              className="inline-flex items-center rounded-md bg-slate-900 border border-slate-800 p-0.5 text-[11px]"
              role="group"
              aria-label="Aesthetic Color Palette"
            >
              {isPaletteOpen && (
                <div className="inline-flex items-center gap-0.5 pl-0.5 pr-1 border-r border-slate-800 mr-0.5">
                  {PALETTE_OPTIONS.map(p => {
                    const isSelected = palette === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          onPaletteChange(p.id);
                          setIsPaletteOpen(false);
                        }}
                        title={`Switch to ${p.label} palette — ${theme === 'light' ? p.lightDesc : p.darkDesc}`}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold transition-all whitespace-nowrap cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-500/20 text-amber-300 border border-emerald-500/45 shadow-xs'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${p.dotClass}`} />
                        <span>{p.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsPaletteOpen(prev => !prev)}
                className={`inline-flex items-center justify-center p-1 rounded transition-colors cursor-pointer ${
                  isPaletteOpen
                    ? 'bg-slate-800 text-amber-400'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title={`Color Palette (${activePaletteMeta.label}) — Click to ${isPaletteOpen ? 'collapse' : 'expand'} color scheme options`}
                aria-expanded={isPaletteOpen}
                aria-label="Toggle Color Palette Selector"
              >
                <Palette className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Secondary Utility Drawer */}
        {isMobileMode && mobileToolsOpen && (
          <div className="px-4 py-2 border-t border-slate-800/80 bg-slate-950 flex flex-wrap items-center gap-1.5 font-mono">
            {onOpenCommandModal && (
              <button
                type="button"
                onClick={onOpenCommandModal}
                title="Open Quick-Start & Layout Customizer"
                className="px-2.5 py-1 rounded bg-slate-900 border border-amber-500/50 text-[11px] font-bold text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Quick Start &amp; Layout
              </button>
            )}
            <button
              type="button"
              onClick={onToggleTheme}
              title="Switch between Dark Studio and Daylight Theme"
              className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] font-bold text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {theme === 'light' ? 'Dark Mode' : 'Light Mode'}
            </button>
            <button
              type="button"
              onClick={onToggleMidi}
              title="Open Web MIDI Controller & Virtual Keyboard Converter"
              className="px-2.5 py-1 rounded bg-slate-900 border border-indigo-500/50 text-[11px] font-bold text-indigo-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              MIDI In
            </button>
            <button
              type="button"
              onClick={onTogglePedalDock}
              title="Toggle Sticky Bottom Pedal & Knee Lever Dock"
              className="px-2.5 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] font-bold text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Pedal Dock
            </button>
            <button
              type="button"
              onClick={onShareLink}
              title="Copy shareable permalink"
              className="px-2.5 py-1 rounded bg-slate-900 border border-amber-500/40 text-[11px] font-bold text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Share Link
            </button>
            <button
              type="button"
              onClick={onOpenManual}
              title="Open Pedalgogue Reference Manual"
              className="px-2.5 py-1 rounded bg-slate-900 border border-sky-500/40 text-[11px] font-bold text-sky-300 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Manual
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
