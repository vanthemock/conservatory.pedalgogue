import React from 'react';
import { createPortal } from 'react-dom';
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
  Check,
  Monitor,
  ChevronDown
} from 'lucide-react';
import { MarkerStyle, NeckType, ThemePalette, WorkstationMode } from '../types/pedalSteel';
import { WorkspaceDensityMode } from '../utils/workspaceUxEngine';
import { CHROMATIC_SMART, SCALE_TYPES, CHORD_TYPES, getScaleDisplayName } from '../utils/musicTheory';
import { PWAInstallButton } from './PWAInstallButton';
import { PG_VERSION_MANIFEST, initPedalgogueVersionBadge } from '../constants/versionManifest';
import { PG_SYNTH_PATCHES, soundEngine, TimbreProfileId } from '../services/soundEngine';
import { showStudioToast } from '../utils/studioToast';
import {
  JOB_GROUPS,
  StudioTier,
  applyStudioTier,
  connectMidiOnUserClick,
  getActiveJobGroupForMode,
  getStoredStudioTier
} from '../utils/debloatTierEngine';

const QUICK_CHORD_PILLS: { id: string; label: string }[] = [
  { id: 'M', label: 'Maj' },
  { id: 'm', label: 'Min' },
  { id: 'dom7', label: '7' },
  { id: 'M7', label: 'Maj7' },
  { id: 'm7', label: 'm7' },
  { id: '6', label: '6' },
  { id: 'dom9', label: '9' },
  { id: 'm7b5', label: 'm7b5' }
];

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
  isMusicStandMode?: boolean;
  onToggleMusicStandMode?: () => void;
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
  rootNote?: string;
  onRootNoteChange?: (root: string) => void;
  chordType?: string;
  onChordTypeChange?: (type: string) => void;
  scaleType?: string;
  onScaleTypeChange?: (scale: string) => void;
  bendGlissando?: boolean;
  onToggleGlissando?: () => void;
  useJustIntonation?: boolean;
  onToggleJustIntonation?: () => void;
  onOpenModeSplash?: () => void;
  tipLensActive?: boolean;
  onToggleTipLens?: () => void;
  tooltipsEnabled?: boolean;
  onToggleTooltips?: () => void;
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
  isMusicStandMode = false,
  onToggleMusicStandMode,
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
  isConsoleCompact = false,
  onToggleConsoleCompact,
  densityMode = 'focused',
  onToggleDensityMode,
  onOpenCommandModal,
  rootNote = 'C',
  onRootNoteChange,
  chordType = 'M',
  onChordTypeChange,
  scaleType = 'Major (Ionian)',
  onScaleTypeChange,
  bendGlissando = true,
  onToggleGlissando,
  useJustIntonation = false,
  onToggleJustIntonation,
  onOpenModeSplash,
  tipLensActive = false,
  onToggleTipLens,
  tooltipsEnabled = true,
  onToggleTooltips
}) => {
  const [isSettingsOpen, setIsSettingsOpen] = React.useState(false);
  const [isSynthPopoverOpen, setIsSynthPopoverOpen] = React.useState(false);
  const [isChangelogOpen, setIsChangelogOpen] = React.useState(false);
  const [studioTier, setStudioTier] = React.useState<StudioTier>(() => getStoredStudioTier());
  const [activeTimbre, setActiveTimbre] = React.useState<TimbreProfileId>(soundEngine.timbreProfile);
  const [isQuickHarmonyOpen, setIsQuickHarmonyOpen] = React.useState(false);
  const settingsRef = React.useRef<HTMLDivElement | null>(null);
  const synthPopoverRef = React.useRef<HTMLDivElement | null>(null);
  const quickHarmonyRef = React.useRef<HTMLDivElement | null>(null);

  const handleSelectStudioTier = React.useCallback((nextTier: StudioTier) => {
    const resolved = applyStudioTier(nextTier, false, {
      onToast: msg => showStudioToast(msg, { duration: 2800 })
    });
    setStudioTier(resolved);
  }, []);

  React.useEffect(() => {
    const onTierSync = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail?.tier === 'pro' || detail?.tier === 'essentials') {
        setStudioTier(detail.tier);
      }
    };
    window.addEventListener('pedalgogue:studio-tier-sync', onTierSync);
    return () => window.removeEventListener('pedalgogue:studio-tier-sync', onTierSync);
  }, []);

  React.useEffect(() => {
    (window as any).openChangelogModal = () => setIsChangelogOpen(true);
    initPedalgogueVersionBadge(
      (msg, opts) => {
        showStudioToast(msg, {
          icon: '✨',
          actionLabel: opts?.actionLabel,
          onAction: opts?.onAction,
          duration: 3600
        });
      },
      () => setIsChangelogOpen(true)
    );
  }, []);

  React.useEffect(() => {
    if (!isSettingsOpen && !isQuickHarmonyOpen && !isSynthPopoverOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setIsSettingsOpen(false);
      }
      if (synthPopoverRef.current && !synthPopoverRef.current.contains(e.target as Node)) {
        setIsSynthPopoverOpen(false);
      }
      if (quickHarmonyRef.current && !quickHarmonyRef.current.contains(e.target as Node)) {
        setIsQuickHarmonyOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [isSettingsOpen, isQuickHarmonyOpen, isSynthPopoverOpen]);

  const shortTargetReadout = React.useMemo(() => {
    if (activeMode === 'scale') {
      const displayScale = getScaleDisplayName(scaleType);
      const shortScale = displayScale.split('(')[0].trim();
      return `${rootNote} ${shortScale}`;
    }
    const qPill = QUICK_CHORD_PILLS.find(p => p.id === chordType);
    return `${rootNote} ${qPill ? qPill.label : chordType}`;
  }, [activeMode, rootNote, chordType, scaleType]);

  return (
    <header className="no-print sticky top-0 z-40 w-full max-w-full backdrop-blur-md bg-slate-950/95 border-b border-slate-800/90 shadow-md">
      <div className="max-w-[1640px] w-full mx-auto px-2 sm:px-5 min-h-[52px] py-1.5 sm:py-2 flex flex-col justify-center">
        {/* Adaptive Studio Header: Single-Row on Wide Desktop (>=1360px), 2-Tier Wrap on Tablet/Laptop (768px-1359px), Compact App Bar on Mobile (<768px) — Zero Horizontal Scrollbars */}
        <div className="flex flex-wrap items-center justify-between gap-x-1.5 sm:gap-x-2.5 gap-y-1.5 w-full min-w-0">
          {/* Left: Suit-Crest / Brand + Version Pill + Compact Neck Segmented Pill + Copedent Studio (Desktop) */}
          <div className="order-1 flex items-center gap-1 sm:gap-2 shrink-0 min-w-0">
            <div
              className="flex items-center gap-1.5 shrink-0"
              title="Pedalgogue — Interactive Pedal Steel Guitar Harmony, Copedent & Tablature Workstation"
            >
              {/* Suit-crest icon on mobile (<768px), glowing dot + wordmark on >=768px */}
              <span
                aria-hidden="true"
                className="md:hidden inline-flex items-center px-1.5 py-1 rounded-md bg-slate-900 border border-amber-500/40 text-[10px] font-mono font-extrabold text-amber-400 tracking-tighter shrink-0"
              >
                ♥♠
              </span>
              <div className="hidden md:block w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_#fbbf24] shrink-0" />
              <div className="hidden md:flex items-center gap-1.5 shrink-0">
                <h1 className="text-base lg:text-lg font-console font-bold tracking-tight text-white leading-none">
                  PEDAL<span className="text-amber-400">GOGUE</span>
                </h1>
              </div>
              <button
                type="button"
                id="pgVersionBadge"
                data-testid="header-version-pill"
                onClick={() => setIsChangelogOpen(true)}
                title={`What's New in Pedalgogue v${PG_VERSION_MANIFEST.version} — ${PG_VERSION_MANIFEST.releaseTitle}`}
                className="inline-flex items-center px-1.5 py-0.5 rounded-full bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-[10px] font-mono font-extrabold text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                v{PG_VERSION_MANIFEST.version}
              </button>
            </div>

            {/* Neck Selector: C6 / E9 / U12 / Lap (Lap is Pro Studio only) */}
            <div
              className="inline-flex items-center rounded-lg bg-slate-900 p-0.5 border border-slate-800 min-h-[36px] md:min-h-0 shrink-0"
              role="group"
              aria-label="Pedal Steel & Lap Steel Neck Tuning Selector"
            >
              <button
                type="button"
                onClick={() => onNeckChange('c6')}
                title="Switch to C6 10-String Neck (Texas Swing, Jazz & Extended Chord Voicings)"
                className={`px-1.5 sm:px-2 py-1 rounded-md text-[11px] sm:text-xs font-mono font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[32px] md:min-h-0 ${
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
                className={`px-1.5 sm:px-2 py-1 rounded-md text-[11px] sm:text-xs font-mono font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[32px] md:min-h-0 ${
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
                className={`px-1.5 sm:px-2 py-1 rounded-md text-[11px] sm:text-xs font-mono font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[32px] md:min-h-0 ${
                  currentNeck === 'u12'
                    ? 'bg-purple-500 text-white shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                U12
              </button>
              <button
                type="button"
                data-testid="header-lap-steel-selector-btn"
                onClick={() => onNeckChange('lap')}
                title="Switch to Lap Steel, Dobro & Non-Pedal Console Neck (6, 7, 8, 9, or 10 Strings)"
                className={`px-1.5 sm:px-2 py-1 rounded-md text-[11px] sm:text-xs font-mono font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer min-h-[32px] md:min-h-0 ${
                  currentNeck === 'lap'
                    ? 'bg-emerald-500 text-slate-950 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Lap
              </button>
            </div>

            {/* Copedent / Tuning Studio Button */}
            <button
              id="btnEditCopedent"
              type="button"
              onClick={onOpenCopedentStudio}
              data-testid="header-copedent-studio-btn"
              data-tip-key="btn-copedent-studio"
              title={
                currentNeck === 'lap'
                  ? 'Open Tuning Studio: Customize open string tunings (6–10 strings) and behind-bar pulls'
                  : 'Open Copedent & Tuning Setup Modal (Customize Strings, Pedals, Knee Levers & Splits)'
              }
              className="hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-xs font-mono font-semibold text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{currentNeck === 'lap' ? '🎛️ Tuning' : '🎛️ Copedent'}</span>
            </button>
          </div>

          {/* Center (Mobile < 768px): Active Root & Target Readout Pill -> Opens Quick Root & Harmony Sheet */}
          <div className="md:hidden order-2 relative flex-1 flex justify-center min-w-0" ref={quickHarmonyRef}>
            <button
              type="button"
              data-testid="mobile-quick-harmony-pill"
              onClick={() => setIsQuickHarmonyOpen(prev => !prev)}
              aria-expanded={isQuickHarmonyOpen}
              title="Tap to open Quick Root, Chord & Scale Sheet from anywhere on the page"
              className="inline-flex items-center justify-center gap-1 px-2 py-1 min-h-[36px] max-w-full min-w-0 rounded-full bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-[11px] font-mono font-extrabold text-amber-300 truncate shadow-xs cursor-pointer"
            >
              <span className="truncate min-w-0">
                <strong className="text-white">{shortTargetReadout}</strong> · Fret {highlightedFret}
              </span>
              {engagedMechsLabel && engagedMechsLabel !== 'Open' && (
                <span className="hidden min-[380px]:inline-block px-1 py-0.2 rounded bg-amber-500 text-slate-950 text-[9.5px] font-black shrink-0 max-w-[64px] truncate">
                  {engagedMechsLabel}
                </span>
              )}
              <ChevronDown className="w-3 h-3 text-slate-400 shrink-0" />
            </button>

            {isQuickHarmonyOpen && (
              <div
                data-testid="quick-root-harmony-sheet"
                className="fixed inset-x-2 top-[56px] z-50 rounded-2xl bg-slate-950/98 border border-amber-500/50 shadow-2xl p-3.5 space-y-3 font-mono text-xs max-h-[80dvh] overflow-y-auto"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <span className="font-console font-bold text-white text-sm">
                    Quick Root &amp; Harmony Sheet
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsQuickHarmonyOpen(false)}
                    className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-slate-200 font-bold cursor-pointer"
                  >
                    Done
                  </button>
                </div>

                {/* 6x2 Root Note Grid */}
                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase text-amber-400">
                    Root Key (6 × 2 Touch Grid)
                  </div>
                  <div className="grid grid-cols-6 gap-1.5">
                    {CHROMATIC_SMART.map(n => {
                      const active = rootNote === n;
                      return (
                        <button
                          key={n}
                          type="button"
                          onClick={() => onRootNoteChange?.(n)}
                          className={`min-h-[42px] rounded-lg font-extrabold text-xs border transition-all cursor-pointer ${
                            active
                              ? 'bg-amber-500 text-slate-950 border-amber-300 shadow'
                              : 'bg-slate-900 text-slate-200 border-slate-700'
                          }`}
                        >
                          {n}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 4x2 Quick Chord Quality Grid */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-sky-400">
                      Chord Quality (4 × 2 Quick Grid)
                    </span>
                    <select
                      aria-label="All 30 Chord Qualities"
                      value={chordType}
                      onChange={e => onChordTypeChange?.(e.target.value)}
                      className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[11px] text-amber-300 font-bold"
                    >
                      {Object.keys(CHORD_TYPES).map(k => (
                        <option key={k} value={k}>
                          {k} — {CHORD_TYPES[k].name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {QUICK_CHORD_PILLS.map(p => {
                      const active = chordType === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => onChordTypeChange?.(p.id)}
                          className={`min-h-[40px] rounded-lg font-bold text-xs border transition-all cursor-pointer ${
                            active
                              ? 'bg-sky-600 text-white border-sky-300 shadow'
                              : 'bg-slate-900 text-slate-300 border-slate-700'
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Scale Selector */}
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase text-emerald-400">
                    Scale / Mode Formula
                  </span>
                  <select
                    aria-label="Quick Scale Formula"
                    value={scaleType}
                    onChange={e => onScaleTypeChange?.(e.target.value)}
                    className="w-full p-2 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-white"
                  >
                    {Object.keys(SCALE_TYPES).map(s => (
                      <option key={s} value={s}>
                        {getScaleDisplayName(s)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Center / Dedicated Tier 2 (Desktop & Tablet >= 768px): 4 Top-Level Job Tabs + Active 2-Way Sub-Mode Pill & Job Summary */}
          <nav
            id="headerModeNav"
            className="hidden md:flex order-4 w-full items-center justify-between flex-wrap gap-2 pt-1.5 border-t border-slate-800/70 min-w-0"
            aria-label="Workstation Mode Navigation"
          >
            {/* 4 Top-Level Job Tabs: Explore | Workshop | Practice | Write */}
            <div
              className="inline-flex items-center gap-1 bg-slate-900/95 p-0.5 rounded-lg border border-slate-800"
              role="tablist"
              aria-label="Primary Studio Jobs"
            >
              {JOB_GROUPS.map(job => {
                const activeJob = getActiveJobGroupForMode(activeMode);
                const isJobActive = activeJob.id === job.id;
                const defaultSubMode = job.subModes[0].id;
                return (
                  <button
                    key={job.id}
                    type="button"
                    role="tab"
                    aria-selected={isJobActive}
                    data-testid={`nav-job-${job.id}`}
                    onClick={() => {
                      if (!isJobActive) {
                        onModeChange(defaultSubMode);
                      }
                    }}
                    title={`${job.label}: ${job.summary}`}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                      isJobActive
                        ? 'bg-amber-500 text-slate-950 shadow-xs'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                    }`}
                  >
                    <span aria-hidden="true">{job.icon}</span>
                    <span>{job.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Job's 2-Way Sub-Mode Pill + Plain-English Job Summary */}
            {(() => {
              const activeJob = getActiveJobGroupForMode(activeMode);
              return (
                <div className="inline-flex items-center gap-2.5 flex-wrap">
                  <div
                    className="inline-flex items-center gap-0.5 bg-slate-900/90 p-0.5 rounded-lg border border-slate-700/80"
                    role="group"
                    aria-label={`${activeJob.label} Sub-Modes`}
                  >
                    {activeJob.subModes.map(sub => {
                      const isActive = activeMode === sub.id;
                      const isTab = sub.id === 'tabwriter';
                      const isProg = sub.id === 'progression';
                      const isPulsing = pulsingModeBadge === sub.id;
                      const showProgBadge =
                        isProg && progressionCount > 0 && (progressionCount !== 7 || isPulsing);

                      return (
                        <div key={sub.id} className="inline-flex items-center">
                          <button
                            type="button"
                            onClick={() => onModeChange(sub.id)}
                            data-testid={`nav-mode-${sub.id}`}
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-mono font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                              isActive
                                ? 'bg-sky-600 text-white shadow-xs'
                                : isPulsing
                                ? 'bg-amber-500/25 text-amber-200 ring-2 ring-amber-400 animate-pulse'
                                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                            }`}
                          >
                            <span>{sub.label}</span>
                            {showProgBadge && (
                              <span
                                data-testid="nav-progression-count-badge"
                                className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-extrabold tabular-nums transition-transform ${
                                  isPulsing
                                    ? 'bg-amber-400 text-slate-950 scale-110 ring-2 ring-white'
                                    : isActive
                                    ? 'bg-sky-900/90 text-sky-200 border border-sky-300/40'
                                    : 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 opacity-60'
                                }`}
                                title={`${progressionCount} chord slots in Progression`}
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
                                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/40 opacity-60'
                                }`}
                                title={`Saved in Browser — ${tabCount} active beat ${
                                  tabCount === 1 ? 'step' : 'steps'
                                } in Tab Writer`}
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
                  <span
                    data-testid="header-job-summary"
                    className="hidden lg:inline text-[11px] font-mono text-slate-400"
                  >
                    {activeJob.summary}
                  </span>
                </div>
              );
            })()}
          </nav>

          {/* Right: 5 Clean Header Controls ([ Essentials | Pro Studio ], 🔊 Sound, ? Guide, ⚙ Studio + Pro quick-badges) */}
          <div className="order-3 min-[1360px]:order-3 flex items-center gap-1 sm:gap-1.5 shrink-0">
            {/* [ Essentials | Pro Studio ] Experience Switch */}
            <div
              className="pg-tier-switch"
              role="group"
              aria-label="Studio Experience Tier"
              data-testid="studio-tier-switch"
            >
              <button
                type="button"
                data-set-studio-tier="essentials"
                data-testid="studio-tier-essentials-btn"
                aria-pressed={studioTier === 'essentials'}
                onClick={() => handleSelectStudioTier('essentials')}
                title="Essentials View: Clean everyday controls (12 frets, core chords & scales, 1-click Strum)"
                className={`pg-tier-btn ${studioTier === 'essentials' ? 'is-active' : ''}`}
              >
                Essentials
              </button>
              <button
                type="button"
                data-set-studio-tier="pro"
                data-testid="studio-tier-pro-btn"
                aria-pressed={studioTier === 'pro'}
                onClick={() => handleSelectStudioTier('pro')}
                title="Pro Studio View: Unlock deep 14-type voicing taxonomy, Barry Harris 6th-Dim, multi-voice V1–V4 tab layers, ⌘K & temperament tools"
                className={`pg-tier-btn ${studioTier === 'pro' ? 'is-active' : ''}`}
              >
                Pro Studio
              </button>
            </div>

            {/* Quick Find / Command Palette Button (Pro Studio only) */}
            {onOpenCommandModal && (
              <button
                id="btnCommandPaletteKbd"
                data-pg-keep-pro="1"
                type="button"
                onClick={onOpenCommandModal}
                data-testid="header-quick-find-btn"
                aria-label="Quick Find"
                title="Open Studio Command & Quick-Start Launcher (Ctrl+K / ⌘K): Jump to any chord, scale, fret, copedent preset, or workflow goal"
                className="pg-pro-only inline-flex items-center justify-center gap-1 px-1.5 sm:px-2 py-1 min-h-[36px] md:min-h-0 rounded-md bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-xs font-mono font-bold text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">⌘K</span>
              </button>
            )}

            {/* Studio Sound / Synth Button (#btnHeaderSynth) */}
            <div className="relative" ref={synthPopoverRef}>
              <button
                type="button"
                id="btnHeaderSynth"
                onClick={() => setIsSynthPopoverOpen(prev => !prev)}
                data-testid="header-synth-toggle-btn"
                data-tip-key="sound-settings-btn"
                data-audio-playing={isAudioPlayingPulse ? 'true' : 'false'}
                aria-expanded={isSynthPopoverOpen}
                aria-label={audioEnabled ? 'Studio Sound & Synth Settings' : 'Studio Sound Muted'}
                className={`inline-flex items-center justify-center gap-1 px-1.5 sm:px-2 py-1 min-h-[36px] md:min-h-0 rounded-md border text-xs font-mono font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  !audioEnabled
                    ? 'bg-slate-900 text-slate-500 border-slate-800'
                    : isAudioPlayingPulse
                    ? 'bg-emerald-500/30 text-emerald-200 border-emerald-400 ring-2 ring-emerald-400/50 shadow-[0_0_12px_rgba(16,185,129,0.35)]'
                    : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/25'
                }`}
              >
                {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
                <span className="hidden md:inline">Sound</span>
              </button>

              {isSynthPopoverOpen && (
                <div
                  data-testid="header-synth-popover"
                  className="absolute right-0 mt-2 w-[min(92vw,340px)] rounded-xl bg-slate-950 border border-emerald-500/50 shadow-2xl p-3.5 z-50 space-y-3 font-mono text-xs"
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <span className="font-console font-bold text-white text-sm">
                      Studio Sound &amp; Sweetened Tuning
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsSynthPopoverOpen(false)}
                      className="text-slate-400 hover:text-white px-2 py-0.5 rounded bg-slate-900 border border-slate-800 cursor-pointer"
                    >
                      Done
                    </button>
                  </div>

                  {/* Audio Mute / Enable Switch */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-300">Synthesizer Output</span>
                    <button
                      type="button"
                      data-testid="synth-popover-mute-btn"
                      onClick={onToggleAudio}
                      className={`px-3 py-1 rounded-lg border font-extrabold cursor-pointer transition-colors ${
                        audioEnabled
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                          : 'bg-rose-950/60 border-rose-500/50 text-rose-300'
                      }`}
                    >
                      {audioEnabled ? '🔊 Enabled (Click to Mute)' : '🔇 Muted (Click to Enable)'}
                    </button>
                  </div>

                  {/* 6-Timbre WebAudio Synthesizer Selector */}
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                      Instrument Timbre (6 WebAudio Models)
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {PG_SYNTH_PATCHES.map(patch => {
                        const isCurrent = activeTimbre === patch.id;
                        return (
                          <button
                            key={patch.id}
                            type="button"
                            data-testid={`header-synth-timbre-${patch.id}`}
                            onClick={() => {
                              soundEngine.timbreProfile = patch.id;
                              setActiveTimbre(patch.id);
                            }}
                            title={patch.synthesisArchitecture}
                            className={`px-2 py-1.5 rounded-lg border text-[11px] font-bold text-left truncate cursor-pointer transition-colors ${
                              isCurrent
                                ? 'bg-amber-500 text-slate-950 border-amber-300 shadow-xs'
                                : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-800'
                            }`}
                          >
                            {patch.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Changer Glissando & Newman/Emmons Sweetened Temperament */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-800">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                      Tone &amp; Sweetened Tuning
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {onToggleGlissando && (
                        <button
                          type="button"
                          onClick={onToggleGlissando}
                          data-testid="synth-popover-gliss-btn"
                          className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border font-bold cursor-pointer ${
                            bendGlissando
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                              : 'bg-slate-900 border-slate-800 text-slate-300'
                          }`}
                        >
                          <span>Changer Gliss</span>
                          <span>{bendGlissando ? 'ON' : 'OFF'}</span>
                        </button>
                      )}
                      {onToggleJustIntonation && (
                        <button
                          type="button"
                          onClick={onToggleJustIntonation}
                          data-testid="synth-popover-ji-btn"
                          className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border font-bold cursor-pointer ${
                            useJustIntonation
                              ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                              : 'bg-slate-900 border-slate-800 text-slate-300'
                          }`}
                        >
                          <span>Temperament</span>
                          <span>{useJustIntonation ? 'JI Sweet' : 'ET 440Hz'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Pro Studio Quick MIDI & Diagnostics + Visible Share Button */}
            <button
              id="btnHeaderMidiQuick"
              data-pg-keep-pro="1"
              type="button"
              onClick={onToggleMidi}
              data-testid="header-midi-btn"
              aria-label="MIDI Input & File Converter"
              title={
                hasMidiDevice
                  ? 'MIDI Input Connected — Click to configure hardware MIDI input or convert a .MID file to Pedal Steel Tab'
                  : 'Open Hardware MIDI Input & .MID File-to-Tab Converter'
              }
              className={`pg-pro-only hidden min-[420px]:inline-flex items-center justify-center gap-1 px-2 py-1 min-h-[36px] md:min-h-0 rounded-md border text-xs font-mono font-bold cursor-pointer transition-colors ${
                isMidiOpen
                  ? 'bg-purple-600 text-white border-purple-400'
                  : hasMidiDevice
                  ? 'bg-emerald-950/80 text-emerald-300 border-emerald-500/50 hover:bg-emerald-900/60'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border-slate-700'
              }`}
            >
              <Piano className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">MIDI</span>
            </button>

            <button
              type="button"
              onClick={onShareLink}
              data-testid="header-share-btn"
              aria-label="Copy Direct Share Permalink"
              title="Copy 1-Click Permalink URL encoding active Neck, Copedent, Root/Chord/Scale, Fret, and engaged Pedals"
              className="hidden sm:inline-flex items-center justify-center gap-1 px-2 py-1 min-h-[36px] md:min-h-0 rounded-md bg-slate-900 hover:bg-slate-800 border border-sky-500/40 text-xs font-mono font-bold text-sky-300 hover:text-sky-200 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Share</span>
            </button>

            <div id="pg-header-offline-slot" data-pg-keep-pro="1" className="pg-pro-only inline-flex items-center shrink-0" />
            <div data-pg-keep-pro="1" className="pg-pro-only inline-flex items-center shrink-0">
              <PWAInstallButton variant="header" />
            </div>

            {onToggleTooltips && (
              <button
                type="button"
                id="btnHeaderTipsToggle"
                data-pg-keep-pro="1"
                onClick={onToggleTooltips}
                data-testid="header-tooltips-toggle-btn"
                data-tip-key="tooltips-mute-toggle"
                aria-pressed={tooltipsEnabled}
                aria-label={tooltipsEnabled ? 'Hover Tooltips ON (Click to mute)' : 'Hover Tooltips OFF (Click to enable)'}
                title={
                  tooltipsEnabled
                    ? 'Hover Tooltips: ON — Click to mute hover tooltips across the studio'
                    : 'Hover Tooltips: OFF — Click to re-enable hover tooltips'
                }
                className={`pg-pro-only hidden sm:inline-flex items-center justify-center gap-1 px-2 py-1 rounded-md border text-xs font-mono font-extrabold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  tooltipsEnabled
                    ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/40 text-emerald-300'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-500 line-through'
                }`}
              >
                <span aria-hidden="true">💬</span>
                <span className="hidden xl:inline">{tooltipsEnabled ? 'Tips: ON' : 'Tips: OFF'}</span>
              </button>
            )}

            {/* Studio Manual & Player's Guide Button (? Guide) */}
            <button
              type="button"
              onClick={onOpenManual}
              data-testid="header-manual-btn"
              data-tip-key="help-handbook-btn"
              aria-label="Open Studio Manual (?)"
              title="Open the complete 10-chapter Pedalgogue Player's Guide (or see active mode Quick Tip inside the mode toolbar)"
              className="inline-flex items-center justify-center gap-1 px-2 py-1 min-h-[36px] md:min-h-0 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-mono font-extrabold text-amber-300 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>?</span>
              <span className="hidden lg:inline">Guide</span>
            </button>

            {/* Consolidated Studio Utilities & Appearance Drawer Button (⚙) */}
            <div className="relative" ref={settingsRef}>
              <button
                id="btnStudioOptions"
                type="button"
                onClick={() => setIsSettingsOpen(prev => !prev)}
                data-testid="header-settings-menu-btn"
                aria-expanded={isSettingsOpen}
                aria-label="Studio Options"
                title="Global Display, Audio Synthesizer & Notation Options"
                className={`inline-flex items-center justify-center gap-1 px-1.5 sm:px-2 py-1 min-h-[36px] md:min-h-0 rounded-md border text-xs font-mono font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isSettingsOpen
                    ? 'bg-sky-600 text-white border-sky-400'
                    : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
                }`}
              >
                <Settings className="w-3.5 h-3.5" />
              </button>

              {isSettingsOpen && (
                <div
                  data-testid="header-settings-popover"
                  className="
                    absolute right-0 mt-2 w-[min(92vw,384px)] rounded-xl bg-slate-950 border border-slate-700
                    shadow-2xl p-3.5 z-50 space-y-3.5 font-mono text-xs max-h-[82dvh] overflow-y-auto
                  "
                >
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2 gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-console font-bold text-white text-sm">
                        Studio Options &amp; Appearance
                      </span>
                      <button
                        type="button"
                        data-testid="studio-options-version-badge"
                        onClick={() => {
                          setIsSettingsOpen(false);
                          setIsChangelogOpen(true);
                        }}
                        className="px-1.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/40 text-[10px] font-extrabold text-amber-300 cursor-pointer"
                      >
                        v{PG_VERSION_MANIFEST.version}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsSettingsOpen(false)}
                      className="text-slate-400 hover:text-white px-2 py-0.5 rounded bg-slate-900 border border-slate-800 cursor-pointer"
                    >
                      Done
                    </button>
                  </div>

                  {/* Mobile Quick Actions (Copedent Studio & Manual) */}
                  <div className="grid grid-cols-2 gap-1.5 md:hidden">
                    <button
                      type="button"
                      onClick={() => {
                        onOpenCopedentStudio();
                        setIsSettingsOpen(false);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-amber-500/20 border border-amber-500/50 text-amber-300 font-bold cursor-pointer"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      <span>{currentNeck === 'lap' ? 'Tuning' : 'Copedent'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onOpenManual();
                        setIsSettingsOpen(false);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-slate-900 border border-slate-700 text-amber-300 font-bold cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Manual &amp; Tour</span>
                    </button>
                  </div>

                  {/* Section 1: Workspace Layout & Stand Modes */}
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
                          <span>Mobile Ergonomics</span>
                        </span>
                        {isMobileMode && <Check className="w-3 h-3" />}
                      </button>

                      <button
                        type="button"
                        onClick={onTogglePedalDock}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 font-bold cursor-pointer"
                      >
                        <span>Thumb Pedal Dock</span>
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

                  {/* Section 2B: Changer Glissando & Temperament Tuning */}
                  {(onToggleGlissando || onToggleJustIntonation) && (
                    <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Audio Changer Gliss &amp; Tuning Temperament
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {onToggleGlissando && (
                          <button
                            type="button"
                            onClick={onToggleGlissando}
                            data-testid="studio-options-gliss-btn"
                            className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border font-bold cursor-pointer ${
                              bendGlissando
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                : 'bg-slate-900 border-slate-800 text-slate-300'
                            }`}
                          >
                            <span>Changer Gliss</span>
                            <span>{bendGlissando ? 'ON' : 'OFF'}</span>
                          </button>
                        )}
                        {onToggleJustIntonation && (
                          <button
                            type="button"
                            onClick={onToggleJustIntonation}
                            data-testid="studio-options-ji-btn"
                            className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg border font-bold cursor-pointer ${
                              useJustIntonation
                                ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                                : 'bg-slate-900 border-slate-800 text-slate-300'
                            }`}
                          >
                            <span>Tuning</span>
                            <span>{useJustIntonation ? 'JI Sweet' : 'ET 440Hz'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Section 3: MIDI, Share, Hover Tips & Clear Tab */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      Hardware MIDI, Permalink &amp; Hover Tips
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        data-testid="studio-popover-connect-midi-btn"
                        onClick={async () => {
                          await connectMidiOnUserClick();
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
                        <span>🎹 Connect MIDI</span>
                      </button>

                      <button
                        type="button"
                        data-testid="studio-popover-share-btn"
                        onClick={() => {
                          onShareLink();
                          setIsSettingsOpen(false);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5 text-sky-400" />
                        <span>🔗 Share Permalink</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      {onToggleTooltips && (
                        <button
                          type="button"
                          data-testid="studio-popover-tips-toggle-btn"
                          onClick={onToggleTooltips}
                          className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-bold cursor-pointer ${
                            tooltipsEnabled
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                              : 'bg-slate-900 border-slate-800 text-slate-400'
                          }`}
                        >
                          <span>💬 Hover Tips: {tooltipsEnabled ? 'ON' : 'OFF'}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        data-testid="studio-popover-copedent-btn"
                        onClick={() => {
                          onOpenCopedentStudio();
                          setIsSettingsOpen(false);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-amber-300 font-bold cursor-pointer"
                      >
                        <Sliders className="w-3.5 h-3.5" />
                        <span>{currentNeck === 'lap' ? 'Edit Tuning' : 'Edit Copedent'}</span>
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

                    {/* Section 4: Install App & Offline Storage */}
                    <PWAInstallButton
                      variant="settings"
                      onActionComplete={() => setIsSettingsOpen(false)}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* What's New / Semantic Version Changelog Modal */}
      {isChangelogOpen && typeof document !== 'undefined' && createPortal(
        <div
          id="pgChangelogModal"
          data-testid="pg-changelog-modal"
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[9990] flex items-center justify-center p-4"
          onClick={e => {
            if (e.target === e.currentTarget) setIsChangelogOpen(false);
          }}
        >
          <div className="bg-slate-950 border border-amber-500/40 rounded-2xl max-w-2xl w-full shadow-2xl p-5 space-y-4 font-mono text-xs max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-base font-console font-bold text-white flex items-center gap-2">
                  <span>What&apos;s New in Pedalgogue</span>
                  <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-extrabold">
                    v{PG_VERSION_MANIFEST.version}
                  </span>
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {PG_VERSION_MANIFEST.releaseTitle} · Updated {PG_VERSION_MANIFEST.updatedAt}
                </p>
              </div>
              <button
                type="button"
                data-testid="close-changelog-modal-btn"
                onClick={() => setIsChangelogOpen(false)}
                className="px-3 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="space-y-3">
              {PG_VERSION_MANIFEST.changelog.map(entry => (
                <div
                  key={entry.version}
                  className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-extrabold">
                        v{entry.version}
                      </span>
                      <span className="font-bold text-white text-sm">{entry.title}</span>
                    </div>
                    <span className="text-[10px] text-slate-400">{entry.date}</span>
                  </div>
                  <ul className="space-y-1 text-slate-300 list-disc pl-4">
                    {entry.highlights.map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>,
        document.body
      )}
    </header>
  );
};

