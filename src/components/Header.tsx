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
  Search,
  Layers,
  Settings,
  Trash2,
  Check,
  ChevronDown,
  HelpCircle,
  Gauge,
  X
} from 'lucide-react';
import { MarkerStyle, NeckType, ThemePalette, WorkstationMode } from '../types/pedalSteel';
import { WorkspaceDensityMode } from '../utils/workspaceUxEngine';
import { COPEDENT_PRESETS } from '../constants/copedents';
import { PWAInstallButton } from './PWAInstallButton';
import { PG_VERSION_MANIFEST, initPedalgogueVersionBadge } from '../constants/versionManifest';
import { PG_SYNTH_PATCHES, soundEngine, TimbreProfileId } from '../services/soundEngine';
import { Note } from '../utils/musicTheory';
import { showStudioToast } from '../utils/studioToast';
import { connectMidiOnUserClick } from '../utils/debloatTierEngine';
import { buildStudioBackupBundle, mirrorStudioStorageToIdb, restoreStudioBackupBundle } from '../utils/studioBackupAndIdb';
import { useViewportClampedPopover } from '../utils/popoverPosition';
import { useStudioActionRegistry } from '../contexts/StudioContexts';
import {
  LUTHIER_FINISHES,
  NECK_CATALOG,
  STUDIO_AREAS,
  STUDIO_MODE_META,
  StudioAreaId,
  getStudioAreaForMode,
  getStudioModeMeta
} from '../constants/studioNavigation';
import { BrandCrestMark, PedalTreadleIcon } from './ui/InstrumentIcons';
import { SegmentedControl } from './ui/SegmentedControl';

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
  activePresetKey?: string;
  onSelectPresetKey?: (presetKey: string) => void;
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
  isTunerOpen?: boolean;
  onOpenTuner?: () => void;
  onQuickStartRig?: (neck: NeckType, defaultPresetKey: string) => void;
}

const HeaderSynthTriggerButton: React.FC<{
  audioEnabled: boolean;
  isSynthPopoverOpen: boolean;
  externalPulse?: boolean;
  onToggle: () => void;
}> = ({ audioEnabled, isSynthPopoverOpen, externalPulse = false, onToggle }) => {
  const [localPulse, setLocalPulse] = React.useState(false);
  const pulseTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    const unsub = soundEngine.subscribeAudioPulse((durationMs: number) => {
      setLocalPulse(true);
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = setTimeout(() => {
        setLocalPulse(false);
      }, durationMs);
    });
    return () => {
      unsub();
      if (pulseTimerRef.current) clearTimeout(pulseTimerRef.current);
    };
  }, []);

  const isPulsing = audioEnabled && (localPulse || externalPulse);

  return (
    <button
      type="button"
      id="btnHeaderSynth"
      onClick={onToggle}
      data-testid="header-synth-toggle-btn"
      data-tip-key="sound-settings-btn"
      data-audio-playing={isPulsing ? 'true' : 'false'}
      aria-expanded={isSynthPopoverOpen}
      aria-label={audioEnabled ? 'Studio Sound and Synthesizer Settings' : 'Studio Sound Muted'}
      title="Synthesizer Voice, Output & Sweetened Tuning"
      style={{
        backgroundColor: isSynthPopoverOpen
          ? 'var(--pg-bg-elevated)'
          : isPulsing
          ? 'rgba(52, 168, 120, 0.16)'
          : 'transparent',
        borderColor: isPulsing
          ? 'rgba(52, 168, 120, 0.45)'
          : isSynthPopoverOpen
          ? 'var(--pg-border-bright)'
          : 'var(--pg-border)',
        color: !audioEnabled
          ? 'var(--pg-text-muted)'
          : isPulsing
          ? 'var(--pg-accent-teal-bright)'
          : 'var(--pg-text-main)'
      }}
      className="luthier-btn h-8 px-2 sm:px-2.5 text-xs font-ui shrink-0"
    >
      {audioEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
      <span className="hidden lg:inline">Sound</span>
      {isPulsing && (
        <span
          aria-hidden="true"
          className="w-1.5 h-1.5 rounded-full animate-pulse"
          style={{ backgroundColor: 'var(--pg-accent-teal-bright)' }}
        />
      )}
    </button>
  );
};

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
  isConsoleCompact = false,
  onToggleConsoleCompact,
  presetLabel,
  activePresetKey,
  onSelectPresetKey,
  densityMode = 'focused',
  onToggleDensityMode,
  onOpenCommandModal,
  bendGlissando = true,
  onToggleGlissando,
  useJustIntonation = false,
  onToggleJustIntonation,
  tooltipsEnabled = true,
  onToggleTooltips,
  rootNote = 'C',
  highlightedFret = 0,
  engagedMechsLabel = 'Open',
  isTunerOpen = false,
  onOpenTuner,
  onQuickStartRig
}) => {
  const backupFileInputRef = React.useRef<HTMLInputElement | null>(null);
  const actionRegistry = useStudioActionRegistry();
  const [isInstrumentOpen, setIsInstrumentOpen] = React.useState(false);
  const [isSynthPopoverOpen, setIsSynthPopoverOpen] = React.useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = React.useState(false);
  const [isChangelogOpen, setIsChangelogOpen] = React.useState(false);
  const [activeTimbre, setActiveTimbre] = React.useState<TimbreProfileId>(soundEngine.timbreProfile);

  const instrumentRef = React.useRef<HTMLDivElement | null>(null);
  const synthPopoverRef = React.useRef<HTMLDivElement | null>(null);
  const settingsRef = React.useRef<HTMLDivElement | null>(null);

  const instrumentPopoverStyle = useViewportClampedPopover(
    instrumentRef,
    isInstrumentOpen,
    360,
    12,
    'left'
  );
  const synthPopoverStyle = useViewportClampedPopover(
    synthPopoverRef,
    isSynthPopoverOpen,
    340,
    12,
    'right'
  );
  const settingsPopoverStyle = useViewportClampedPopover(
    settingsRef,
    isSettingsOpen,
    376,
    12,
    'right'
  );

  // Remember the user's most recent sub-mode per Studio Area so switching back feels effortless
  const lastModeByAreaRef = React.useRef<Record<StudioAreaId, WorkstationMode>>({
    play: 'chord',
    build: 'gripanalyzer',
    compose: 'nnschart',
    practice: 'quiz'
  });

  const activeArea = getStudioAreaForMode(activeMode);
  const activeModeMeta = getStudioModeMeta(activeMode);

  React.useEffect(() => {
    lastModeByAreaRef.current[activeArea.id] = activeMode;
  }, [activeArea.id, activeMode]);

  React.useEffect(() => {
    actionRegistry.current.openChangelogModal = () => setIsChangelogOpen(true);
    initPedalgogueVersionBadge(
      (msg, opts) => {
        const cleanMsg = msg.replace(/^[\u2728\s]+/, '');
        showStudioToast(cleanMsg, {
          actionLabel: opts?.actionLabel,
          onAction: opts?.onAction,
          duration: 3600
        });
      },
      () => setIsChangelogOpen(true)
    );
    return () => {
      actionRegistry.current.openChangelogModal = undefined;
    };
  }, [actionRegistry]);

  React.useEffect(() => {
    if (!isInstrumentOpen && !isSynthPopoverOpen && !isSettingsOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (instrumentRef.current && !instrumentRef.current.contains(e.target as Node)) {
        setIsInstrumentOpen(false);
      }
      if (synthPopoverRef.current && !synthPopoverRef.current.contains(e.target as Node)) {
        setIsSynthPopoverOpen(false);
      }
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setIsSettingsOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsInstrumentOpen(false);
        setIsSynthPopoverOpen(false);
        setIsSettingsOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEscape);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [isInstrumentOpen, isSynthPopoverOpen, isSettingsOpen]);

  const activeNeckEntry =
    NECK_CATALOG.find(n => n.id === currentNeck) || NECK_CATALOG[0];

  const neckPresets = React.useMemo(
    () =>
      Object.entries(COPEDENT_PRESETS).filter(
        ([, preset]) => preset.neck === currentNeck
      ),
    [currentNeck]
  );

  const shortPresetLabel = React.useMemo(() => {
    const raw =
      (activePresetKey && COPEDENT_PRESETS[activePresetKey]?.label) ||
      presetLabel ||
      'Studio Default';
    return raw.split('—')[0].split('(')[0].trim();
  }, [activePresetKey, presetLabel]);

  const handleSelectArea = (areaId: StudioAreaId) => {
    const targetArea = STUDIO_AREAS.find(a => a.id === areaId);
    if (!targetArea) return;
    if (activeArea.id === areaId) return;
    const remembered = lastModeByAreaRef.current[areaId];
    const targetMode =
      remembered && targetArea.modes.includes(remembered)
        ? remembered
        : targetArea.modes[0];
    onModeChange(targetMode);
  };

  return (
    <header className="no-print sticky top-0 z-[120] w-full max-w-full font-ui">
      {/* TIER 1: Single-Row 52px Luthier Studio Rail */}
      <div className="luthier-header">
        <div className="max-w-[1640px] w-full mx-auto px-3 sm:px-6 h-[52px] flex items-center justify-between gap-2 sm:gap-4 min-w-0">
          {/* Left: Inlaid Brand Mark + Editorial Wordmark + Unified Instrument & Copedent Switcher */}
          <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0 shrink-0">
            <div
              className="flex items-center gap-2 shrink-0 select-none"
              title="Pedalgogue — Pedal & Lap Steel Workbench"
            >
              <BrandCrestMark className="w-6 h-6 shrink-0" />
              <h1
                className="hidden sm:block font-display text-[19px] font-semibold leading-none tracking-tight"
                style={{ color: 'var(--pg-text-main)' }}
              >
                Pedalgogue
              </h1>
            </div>

            <div
              aria-hidden="true"
              className="hidden sm:block h-4 w-px shrink-0"
              style={{ backgroundColor: 'var(--pg-border)' }}
            />

            {/* Unified Instrument & Copedent Popover */}
            <div className="relative" ref={instrumentRef}>
              <button
                type="button"
                data-testid="header-instrument-switcher-btn"
                aria-expanded={isInstrumentOpen}
                onClick={() => {
                  setIsInstrumentOpen(prev => !prev);
                  setIsSynthPopoverOpen(false);
                  setIsSettingsOpen(false);
                }}
                title="Switch Pedal Steel Neck Tuning, Artist Copedent Preset, or Open Copedent Studio"
                className="luthier-btn h-8 px-2.5 text-xs max-w-[190px] sm:max-w-[235px]"
                style={{
                  backgroundColor: isInstrumentOpen
                    ? 'var(--pg-bg-elevated)'
                    : 'var(--pg-bg-recessed)',
                  borderColor: isInstrumentOpen
                    ? 'var(--pg-border-accent)'
                    : 'var(--pg-border)'
                }}
              >
                <span
                  className="font-mono font-bold text-[11px] px-1.5 py-0.5 rounded shrink-0"
                  style={{
                    backgroundColor: 'var(--pg-accent-wash)',
                    color: 'var(--pg-accent-amber)'
                  }}
                >
                  {activeNeckEntry.shortLabel}
                </span>
                <span
                  className="truncate font-medium hidden min-[440px]:inline"
                  style={{ color: 'var(--pg-text-main)' }}
                >
                  {shortPresetLabel}
                </span>
                <ChevronDown
                  className="w-3.5 h-3.5 shrink-0 opacity-65"
                  style={{ color: 'var(--pg-text-muted)' }}
                />
              </button>

              {isInstrumentOpen && (
                <div
                  data-testid="header-instrument-popover"
                  style={instrumentPopoverStyle}
                  className="luthier-popover absolute left-0 mt-2 w-[min(92vw,410px)] p-3.5 z-50 space-y-3 font-ui"
                >
                  <div
                    className="flex items-center justify-between pb-2"
                    style={{ borderBottom: '1px solid var(--pg-border)' }}
                  >
                    <div>
                      <div
                        className="font-display text-sm font-semibold"
                        style={{ color: 'var(--pg-text-main)' }}
                      >
                        Instrument &amp; Copedent
                      </div>
                      <div
                        className="text-[11px]"
                        style={{ color: 'var(--pg-text-muted)' }}
                      >
                        Choose a neck architecture or artist setup
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsInstrumentOpen(false)}
                      aria-label="Close instrument switcher"
                      className="luthier-btn w-7 h-7"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* 4 Neck Cards */}
                  <div className="space-y-1.5">
                    <div
                      className="text-[10.5px] font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--pg-text-muted)' }}
                    >
                      Neck Architecture
                    </div>
                    <div
                      className="grid grid-cols-2 gap-1.5"
                      role="group"
                      aria-label="Pedal Steel and Lap Steel Neck Tuning Selector"
                    >
                      {NECK_CATALOG.map(neck => {
                        const isSelected = currentNeck === neck.id;
                        return (
                          <button
                            key={neck.id}
                            type="button"
                            data-testid={
                              neck.id === 'lap'
                                ? 'header-lap-steel-selector-btn'
                                : `header-neck-${neck.id}-btn`
                            }
                            aria-pressed={isSelected}
                            onClick={() => onNeckChange(neck.id)}
                            className="p-2 rounded-lg border text-left transition-all cursor-pointer"
                            style={{
                              backgroundColor: isSelected
                                ? 'var(--pg-accent-wash)'
                                : 'var(--pg-bg-recessed)',
                              borderColor: isSelected
                                ? 'var(--pg-border-accent)'
                                : 'var(--pg-border)'
                            }}
                          >
                            <div className="flex items-center justify-between">
                              <span
                                className="font-mono font-bold text-xs"
                                style={{
                                  color: isSelected
                                    ? 'var(--pg-accent-amber)'
                                    : 'var(--pg-text-main)'
                                }}
                              >
                                {neck.name}
                              </span>
                              {isSelected && (
                                <Check
                                  className="w-3.5 h-3.5 shrink-0"
                                  style={{ color: 'var(--pg-accent-amber)' }}
                                />
                              )}
                            </div>
                            <div
                              className="text-[10.5px] mt-0.5 leading-snug"
                              style={{ color: 'var(--pg-text-muted)' }}
                            >
                              {neck.subtitle}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Filtered Copedent / Artist Presets for Active Neck */}
                  {onSelectPresetKey && neckPresets.length > 0 && (
                    <div className="space-y-1.5">
                      <div
                        className="text-[10.5px] font-semibold uppercase tracking-wider"
                        style={{ color: 'var(--pg-text-muted)' }}
                      >
                        {activeNeckEntry.shortLabel} Copedent Presets ({neckPresets.length})
                      </div>
                      <div className="max-h-44 overflow-y-auto studio-scroll space-y-1 pr-1">
                        {neckPresets.map(([presetKey, preset]) => {
                          const isSelected = activePresetKey === presetKey;
                          return (
                            <button
                              key={presetKey}
                              type="button"
                              onClick={() => {
                                onSelectPresetKey(presetKey);
                                setIsInstrumentOpen(false);
                              }}
                              className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-left text-xs transition-colors cursor-pointer"
                              style={{
                                backgroundColor: isSelected
                                  ? 'var(--pg-bg-elevated)'
                                  : 'transparent',
                                borderColor: isSelected
                                  ? 'var(--pg-border-accent)'
                                  : 'transparent',
                                color: isSelected
                                  ? 'var(--pg-text-main)'
                                  : 'var(--pg-text-muted)'
                              }}
                            >
                              <span className="truncate font-medium">{preset.label}</span>
                              {isSelected && (
                                <Check
                                  className="w-3.5 h-3.5 shrink-0"
                                  style={{ color: 'var(--pg-accent-amber)' }}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Customize Copedent / Tuning Action */}
                  <div
                    className="pt-2"
                    style={{ borderTop: '1px solid var(--pg-border)' }}
                  >
                    <button
                      id="btnEditCopedent"
                      type="button"
                      data-testid="header-copedent-studio-btn"
                      data-tip-key="btn-copedent-studio"
                      onClick={() => {
                        setIsInstrumentOpen(false);
                        onOpenCopedentStudio();
                      }}
                      className="luthier-btn-brass w-full h-9 text-xs"
                    >
                      <PedalTreadleIcon className="w-4 h-4" />
                      <span>
                        {currentNeck === 'lap'
                          ? 'Customize Open Tuning and Pulls...'
                          : 'Customize Copedent and Splits...'}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Center (Desktop >= 1024px): 4 Clean Studio Area Tabs with Brass Underline */}
          <nav
            id="headerModeNav"
            aria-label="Primary Studio Areas"
            role="tablist"
            className="hidden lg:flex items-center justify-center gap-1 xl:gap-2 h-full"
          >
            {STUDIO_AREAS.map(area => {
              const isAreaActive = activeArea.id === area.id;
              return (
                <button
                  key={area.id}
                  type="button"
                  role="tab"
                  aria-selected={isAreaActive}
                  data-testid={`nav-job-${area.legacyJobId}`}
                  title={`${area.label} — ${area.summary}`}
                  onClick={() => handleSelectArea(area.id)}
                  style={{
                    color: isAreaActive
                      ? 'var(--pg-text-main)'
                      : 'var(--pg-text-muted)'
                  }}
                  className="relative h-full px-3 lg:px-4 inline-flex items-center text-[13px] font-semibold tracking-tight transition-colors cursor-pointer whitespace-nowrap hover:text-[var(--pg-text-main)]"
                >
                  <span>{area.label}</span>
                  {isAreaActive && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-2 bottom-0 h-[2px] rounded-full"
                      style={{ backgroundColor: 'var(--pg-accent-amber)' }}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: 5 Quiet Studio Utility Controls (Single Row, Zero Wraps) */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Offline status badge portal target (renders only when offline) */}
            <div id="pg-header-offline-slot" className="inline-flex items-center shrink-0" />

            {/* 1. Command Palette (⌘K) */}
            {onOpenCommandModal && (
              <button
                id="btnCommandPaletteKbd"
                type="button"
                onClick={onOpenCommandModal}
                data-testid="header-quick-find-btn"
                aria-label="Quick Jump and Search"
                title="Jump to any chord, scale, fret, or studio mode (Ctrl+K / ⌘K)"
                className="luthier-btn h-8 px-2 text-xs inline-flex shrink-0"
                style={{ color: 'var(--pg-text-muted)' }}
              >
                <Search className="w-3.5 h-3.5" />
                <span className="font-mono text-[11px] hidden xl:inline">⌘K</span>
              </button>
            )}

            {/* 2. Studio Sound & Tuning Popover */}
            <div className="relative" ref={synthPopoverRef}>
              <HeaderSynthTriggerButton
                audioEnabled={audioEnabled}
                isSynthPopoverOpen={isSynthPopoverOpen}
                externalPulse={isAudioPlayingPulse}
                onToggle={() => {
                  setIsSynthPopoverOpen(prev => {
                    const next = !prev;
                    if (next) {
                      setIsInstrumentOpen(false);
                      setIsSettingsOpen(false);
                    }
                    return next;
                  });
                }}
              />

              {isSynthPopoverOpen && (
                <div
                  data-testid="header-synth-popover"
                  style={synthPopoverStyle}
                  className="luthier-popover absolute right-0 mt-2 w-[min(92vw,340px)] max-h-[82dvh] overflow-y-auto studio-scroll p-4 z-50 space-y-3.5 font-ui text-xs"
                >
                  <div
                    className="flex items-center justify-between pb-2.5"
                    style={{ borderBottom: '1px solid var(--pg-border)' }}
                  >
                    <span
                      className="font-display text-base font-semibold"
                      style={{ color: 'var(--pg-text-main)' }}
                    >
                      Sound &amp; Tuning
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsSynthPopoverOpen(false)}
                      className="luthier-btn px-2.5 py-1 text-[11px]"
                    >
                      Done
                    </button>
                  </div>

                  {/* Output Switch */}
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-medium"
                      style={{ color: 'var(--pg-text-muted)' }}
                    >
                      Synthesizer Output
                    </span>
                    <button
                      type="button"
                      data-testid="synth-popover-mute-btn"
                      onClick={onToggleAudio}
                      className={`px-3 py-1 rounded-lg border text-[11.5px] font-semibold cursor-pointer transition-colors ${
                        audioEnabled ? 'luthier-btn-live' : 'luthier-btn'
                      }`}
                    >
                      {audioEnabled ? 'Active (Mute)' : 'Muted (Enable)'}
                    </button>
                  </div>

                  {/* 6 WebAudio Timbre Patches */}
                  <div className="space-y-1.5">
                    <div
                      className="text-[10.5px] font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--pg-text-muted)' }}
                    >
                      Instrument Voice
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
                            className="px-2.5 py-1.5 rounded-lg border text-[11.5px] font-semibold text-left truncate cursor-pointer transition-colors"
                            style={
                              isCurrent
                                ? {
                                    backgroundColor: 'var(--pg-accent-amber)',
                                    color: 'var(--pg-accent-amber-ink)',
                                    borderColor: 'transparent'
                                  }
                                : {
                                    backgroundColor: 'var(--pg-bg-recessed)',
                                    color: 'var(--pg-text-muted)',
                                    borderColor: 'var(--pg-border)'
                                  }
                            }
                          >
                            {patch.shortLabel}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Changer Gliss & Sweetened Temperament */}
                  {(onToggleGlissando || onToggleJustIntonation) && (
                    <div
                      className="space-y-1.5 pt-2.5"
                      style={{ borderTop: '1px solid var(--pg-border)' }}
                    >
                      <div
                        className="text-[10.5px] font-semibold uppercase tracking-wider"
                        style={{ color: 'var(--pg-text-muted)' }}
                      >
                        Pedal Feel &amp; Temperament
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {onToggleGlissando && (
                          <button
                            type="button"
                            onClick={onToggleGlissando}
                            data-testid="synth-popover-gliss-btn"
                            className="flex items-center justify-between px-2.5 py-1.5 rounded-lg border font-semibold cursor-pointer text-[11.5px]"
                            style={{
                              backgroundColor: bendGlissando
                                ? 'var(--pg-accent-wash)'
                                : 'var(--pg-bg-recessed)',
                              borderColor: bendGlissando
                                ? 'var(--pg-border-accent)'
                                : 'var(--pg-border)',
                              color: bendGlissando
                                ? 'var(--pg-accent-amber)'
                                : 'var(--pg-text-muted)'
                            }}
                          >
                            <span>Pull Gliss</span>
                            <span className="font-mono text-[10.5px]">
                              {bendGlissando ? 'ON' : 'OFF'}
                            </span>
                          </button>
                        )}
                        {onToggleJustIntonation && (
                          <button
                            type="button"
                            onClick={onToggleJustIntonation}
                            data-testid="synth-popover-ji-btn"
                            className="flex items-center justify-between px-2.5 py-1.5 rounded-lg border font-semibold cursor-pointer text-[11.5px]"
                            style={{
                              backgroundColor: useJustIntonation
                                ? 'var(--pg-accent-wash)'
                                : 'var(--pg-bg-recessed)',
                              borderColor: useJustIntonation
                                ? 'var(--pg-border-accent)'
                                : 'var(--pg-border)',
                              color: useJustIntonation
                                ? 'var(--pg-accent-amber)'
                                : 'var(--pg-text-muted)'
                            }}
                          >
                            <span>Tuning</span>
                            <span className="font-mono text-[10.5px]">
                              {useJustIntonation ? 'JI Sweet' : 'ET 440'}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* iPadOS / Mobile Audio Session Reset Control */}
                  <div
                    className="pt-2.5 flex items-center justify-between gap-2"
                    style={{ borderTop: '1px solid var(--pg-border)' }}
                  >
                    <span
                      className="text-[10.5px] font-medium"
                      style={{ color: 'var(--pg-text-muted)' }}
                    >
                      Silent on iPad/iOS?
                    </span>
                    <button
                      type="button"
                      data-testid="reset-audio-engine-btn"
                      onClick={async () => {
                        const ok = await soundEngine.rebuildAudioContext('manual');
                        soundEngine.playNote(new Note(60), { duration: 0.35 });
                        showStudioToast(
                          ok
                            ? 'Audio engine reset & unlocked'
                            : 'Audio session reset requested'
                        );
                      }}
                      className="luthier-btn px-2.5 py-1 text-[11px] font-semibold cursor-pointer"
                    >
                      Reset Audio Engine
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 3. Hardware MIDI & Converter */}
            <button
              id="btnHeaderMidiQuick"
              type="button"
              onClick={onToggleMidi}
              data-testid="header-midi-btn"
              aria-label="MIDI Input and File Converter"
              title={
                hasMidiDevice
                  ? 'MIDI Input Connected — Configure controller or convert .MID files'
                  : 'Connect Hardware MIDI Controller or Convert a .MID File'
              }
              className="luthier-btn h-8 px-2 hidden min-[480px]:inline-flex text-xs shrink-0"
              style={{
                backgroundColor: isMidiOpen
                  ? 'var(--pg-accent-wash)'
                  : 'transparent',
                borderColor: isMidiOpen
                  ? 'var(--pg-border-accent)'
                  : 'var(--pg-border)',
                color: isMidiOpen
                  ? 'var(--pg-accent-amber)'
                  : 'var(--pg-text-main)'
              }}
            >
              <Piano className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">MIDI</span>
              {hasMidiDevice && (
                <span
                  aria-hidden="true"
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: 'var(--pg-accent-teal-bright)' }}
                />
              )}
            </button>

            {/* 3B. Copedent-Aware Sweetened-JI Tuner */}
            {onOpenTuner && (
              <button
                type="button"
                onClick={onOpenTuner}
                data-testid="header-tuner-btn"
                aria-label="Open Pedal Steel Sweetened Tuner"
                title="Copedent-Aware Sweetened JI & Equal 440Hz Pedal Steel Tuner"
                className="luthier-btn h-8 px-2 text-xs shrink-0"
                style={{
                  backgroundColor: isTunerOpen ? 'var(--pg-accent-wash)' : 'transparent',
                  borderColor: isTunerOpen ? 'var(--pg-border-accent)' : 'var(--pg-border)',
                  color: isTunerOpen ? 'var(--pg-accent-amber)' : 'var(--pg-text-main)'
                }}
              >
                <Gauge className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">Tuner</span>
              </button>
            )}

            {/* 4. Player's Guide */}
            <button
              type="button"
              onClick={onOpenManual}
              data-testid="header-manual-btn"
              data-tip-key="help-handbook-btn"
              aria-label="Open Player Guide"
              title="Open the Pedalgogue Player Guide"
              className="luthier-btn h-8 px-2 text-xs hidden sm:inline-flex shrink-0"
              style={{ color: 'var(--pg-text-muted)' }}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Guide</span>
            </button>

            {/* 5. Studio Options & Appearance Drawer Trigger */}
            <div className="relative" ref={settingsRef}>
              <button
                id="btnStudioOptions"
                type="button"
                onClick={() => {
                  setIsSettingsOpen(prev => {
                    const next = !prev;
                    if (next) {
                      setIsInstrumentOpen(false);
                      setIsSynthPopoverOpen(false);
                    }
                    return next;
                  });
                }}
                data-testid="header-settings-menu-btn"
                aria-expanded={isSettingsOpen}
                aria-label="Studio Appearance and Utilities"
                title="Finishes, Daylight Mode, Share Link & Studio Options"
                className="luthier-btn h-8 w-8 p-0 shrink-0"
                style={{
                  backgroundColor: isSettingsOpen
                    ? 'var(--pg-accent-wash)'
                    : 'transparent',
                  borderColor: isSettingsOpen
                    ? 'var(--pg-border-accent)'
                    : 'var(--pg-border)',
                  color: isSettingsOpen
                    ? 'var(--pg-accent-amber)'
                    : 'var(--pg-text-main)'
                }}
              >
                <Settings className="w-3.5 h-3.5" />
              </button>

              {isSettingsOpen && (
                <div
                  data-testid="header-settings-popover"
                  style={settingsPopoverStyle}
                  className="luthier-popover absolute right-0 mt-2 w-[min(92vw,376px)] p-4 z-50 space-y-3.5 font-ui text-xs max-h-[82dvh] overflow-y-auto studio-scroll"
                >
                  <div
                    className="flex items-center justify-between pb-2.5 gap-2"
                    style={{ borderBottom: '1px solid var(--pg-border)' }}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="font-display text-base font-semibold"
                        style={{ color: 'var(--pg-text-main)' }}
                      >
                        Studio Preferences
                      </span>
                      <button
                        type="button"
                        data-testid="studio-options-version-badge"
                        onClick={() => {
                          setIsSettingsOpen(false);
                          setIsChangelogOpen(true);
                        }}
                        className="px-2 py-0.5 rounded-full font-mono text-[10px] font-bold cursor-pointer"
                        style={{
                          backgroundColor: 'var(--pg-accent-wash)',
                          color: 'var(--pg-accent-amber)'
                        }}
                      >
                        v{PG_VERSION_MANIFEST.version}
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsSettingsOpen(false)}
                      className="luthier-btn px-2.5 py-1 text-[11px]"
                    >
                      Done
                    </button>
                  </div>

                  {/* Mobile Quick Actions (Guide & Search) */}
                  <div className="grid grid-cols-2 gap-1.5 sm:hidden">
                    <button
                      type="button"
                      onClick={() => {
                        setIsSettingsOpen(false);
                        onOpenManual();
                      }}
                      className="luthier-btn h-8 text-xs"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>Player Guide</span>
                    </button>
                    {onOpenCommandModal && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsSettingsOpen(false);
                          onOpenCommandModal();
                        }}
                        className="luthier-btn h-8 text-xs"
                      >
                        <Search className="w-3.5 h-3.5" />
                        <span>Quick Jump</span>
                      </button>
                    )}
                  </div>

                  {/* Display Mode & Luthier Finish */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[10.5px] font-semibold uppercase tracking-wider"
                        style={{ color: 'var(--pg-text-muted)' }}
                      >
                        Lighting &amp; Finish
                      </span>
                      <SegmentedControl<'dark' | 'light'>
                        ariaLabel="Lighting Theme"
                        value={theme}
                        onChange={next => {
                          if (next !== theme) onToggleTheme();
                        }}
                        items={[
                          { id: 'dark', label: 'Dark Lacquer' },
                          { id: 'light', label: 'Parchment' }
                        ]}
                      />
                    </div>

                    <div className="grid grid-cols-5 gap-1">
                      {LUTHIER_FINISHES.map(finish => {
                        const isSelected = palette === finish.id;
                        const swatch =
                          theme === 'light' ? finish.lightSwatch : finish.darkSwatch;
                        return (
                          <button
                            key={finish.id}
                            type="button"
                            onClick={() => onPaletteChange(finish.id)}
                            title={`${finish.label} — ${finish.description}`}
                            className="flex flex-col items-center gap-1 py-1.5 px-1 rounded-lg border transition-all cursor-pointer"
                            style={{
                              backgroundColor: isSelected
                                ? 'var(--pg-bg-elevated)'
                                : 'var(--pg-bg-recessed)',
                              borderColor: isSelected
                                ? 'var(--pg-border-accent)'
                                : 'var(--pg-border)'
                            }}
                          >
                            <span
                              className="w-4 h-4 rounded-full border border-white/20"
                              style={{ backgroundColor: swatch }}
                            />
                            <span
                              className="text-[10px] font-medium truncate w-full text-center"
                              style={{
                                color: isSelected
                                  ? 'var(--pg-text-main)'
                                  : 'var(--pg-text-muted)'
                              }}
                            >
                              {finish.label.split(' ')[0]}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center justify-between pt-0.5">
                      <span
                        className="text-[11.5px] font-medium"
                        style={{ color: 'var(--pg-text-muted)' }}
                      >
                        Fretboard Position Inlays
                      </span>
                      <SegmentedControl<MarkerStyle>
                        ariaLabel="Fretboard Position Inlays"
                        value={markerStyle}
                        onChange={onMarkerStyleChange}
                        items={[
                          { id: 'suits', label: 'Suits' },
                          { id: 'dots', label: 'Classic Dots' }
                        ]}
                      />
                    </div>
                  </div>

                  {/* Workspace Layout Controls */}
                  <div
                    className="space-y-1.5 pt-2.5"
                    style={{ borderTop: '1px solid var(--pg-border)' }}
                  >
                    <div
                      className="text-[10.5px] font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--pg-text-muted)' }}
                    >
                      Stage &amp; Ergonomics
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {onToggleDensityMode && (
                        <button
                          type="button"
                          onClick={onToggleDensityMode}
                          className="luthier-btn h-8 px-2.5 justify-between text-[11.5px]"
                          style={
                            densityMode === 'focused'
                              ? {
                                  backgroundColor: 'var(--pg-accent-wash)',
                                  borderColor: 'var(--pg-border-accent)'
                                }
                              : undefined
                          }
                        >
                          <span className="inline-flex items-center gap-1.5 truncate">
                            <Layers className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              {densityMode === 'focused' ? 'Focused Stage' : 'Full Studio'}
                            </span>
                          </span>
                        </button>
                      )}

                      {onToggleConsoleCompact && (
                        <button
                          type="button"
                          onClick={onToggleConsoleCompact}
                          className="luthier-btn h-8 px-2.5 justify-between text-[11.5px]"
                        >
                          <span className="truncate">
                            {isConsoleCompact ? 'Compact Console' : 'Expanded Console'}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={onToggleMobileMode}
                        className="luthier-btn h-8 px-2.5 justify-between text-[11.5px]"
                        style={
                          isMobileMode
                            ? {
                                backgroundColor: 'var(--pg-accent-wash)',
                                borderColor: 'var(--pg-border-accent)'
                              }
                            : undefined
                        }
                      >
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <Smartphone className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">Touch Layout</span>
                        </span>
                        {isMobileMode && <Check className="w-3 h-3 shrink-0" />}
                      </button>

                      <button
                        type="button"
                        onClick={onTogglePedalDock}
                        className="luthier-btn h-8 px-2.5 justify-start text-[11.5px]"
                      >
                        <span className="truncate">Floating Pedal Dock</span>
                      </button>
                    </div>
                  </div>

                  {/* Quick Tools: Share, MIDI, Copedent, Tips */}
                  <div
                    className="space-y-1.5 pt-2.5"
                    style={{ borderTop: '1px solid var(--pg-border)' }}
                  >
                    <div
                      className="text-[10.5px] font-semibold uppercase tracking-wider"
                      style={{ color: 'var(--pg-text-muted)' }}
                    >
                      Connections &amp; Sharing
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        data-testid="studio-popover-share-btn"
                        onClick={() => {
                          onShareLink();
                          setIsSettingsOpen(false);
                        }}
                        className="luthier-btn h-8 px-2.5 text-[11.5px]"
                      >
                        <Share2 className="w-3.5 h-3.5" style={{ color: 'var(--pg-accent-amber)' }} />
                        <span>Share Permalink</span>
                      </button>

                      <button
                        type="button"
                        data-testid="studio-popover-connect-midi-btn"
                        onClick={async () => {
                          await connectMidiOnUserClick();
                          onToggleMidi();
                          setIsSettingsOpen(false);
                        }}
                        className="luthier-btn h-8 px-2.5 text-[11.5px]"
                      >
                        <Piano className="w-3.5 h-3.5" />
                        <span>Connect MIDI</span>
                      </button>

                      <button
                        type="button"
                        data-testid="studio-popover-copedent-btn"
                        onClick={() => {
                          onOpenCopedentStudio();
                          setIsSettingsOpen(false);
                        }}
                        className="luthier-btn h-8 px-2.5 text-[11.5px]"
                      >
                        <Sliders className="w-3.5 h-3.5" />
                        <span>{currentNeck === 'lap' ? 'Edit Tuning' : 'Edit Copedent'}</span>
                      </button>

                      {onToggleTooltips && (
                        <button
                          type="button"
                          data-testid="studio-popover-tips-toggle-btn"
                          onClick={onToggleTooltips}
                          className="luthier-btn h-8 px-2.5 text-[11.5px]"
                        >
                          <span>Hover Tips: {tooltipsEnabled ? 'On' : 'Off'}</span>
                        </button>
                      )}
                    </div>

                    {onClearTab && tabCount > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          onClearTab();
                          setIsSettingsOpen(false);
                        }}
                        className="luthier-btn w-full h-8 text-[11.5px]"
                        style={{
                          borderColor: 'rgba(217, 93, 93, 0.35)',
                          color: 'var(--pg-accent-flame)'
                        }}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Clear Tab Score ({tabCount} steps)</span>
                      </button>
                    )}

                    <PWAInstallButton
                      variant="settings"
                      onActionComplete={() => setIsSettingsOpen(false)}
                    />
                  </div>

                  {/* 1-Click Rig Quick-Start Presets & Studio Data Backup */}
                  <div
                    className="space-y-2 pt-2.5"
                    style={{ borderTop: '1px solid var(--pg-border)' }}
                  >
                    {onQuickStartRig && (
                      <div className="space-y-1">
                        <div
                          className="text-[10.5px] font-semibold uppercase tracking-wider"
                          style={{ color: 'var(--pg-text-muted)' }}
                        >
                          1-Click Rig Quick-Start
                        </div>
                        <div className="grid grid-cols-4 gap-1 font-mono text-[10.5px]">
                          {(
                            [
                              { neck: 'e9' as NeckType, preset: 'e9_default', label: 'E9 Country' },
                              { neck: 'c6' as NeckType, preset: 'c6_default', label: 'C6 Swing' },
                              { neck: 'u12' as NeckType, preset: 'u12_default', label: 'U12 Univ' },
                              { neck: 'lap' as NeckType, preset: 'lap_6_c6_std', label: 'Lap 6-Str' }
                            ] as const
                          ).map(r => (
                            <button
                              key={r.neck}
                              type="button"
                              data-testid={`rig-quickstart-${r.neck}`}
                              onClick={() => {
                                onQuickStartRig(r.neck, r.preset);
                                setIsSettingsOpen(false);
                              }}
                              className={`luthier-btn h-7 px-1 text-[10px] font-bold justify-center ${
                                currentNeck === r.neck ? 'border-[var(--pg-accent-amber)] text-amber-300' : ''
                              }`}
                            >
                              {r.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1">
                      <div
                        className="text-[10.5px] font-semibold uppercase tracking-wider"
                        style={{ color: 'var(--pg-text-muted)' }}
                      >
                        Studio Data Backup (.JSON + IndexedDB)
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          data-testid="studio-export-backup-btn"
                          onClick={() => {
                            const bundle = buildStudioBackupBundle();
                            const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `pedalgogue-backup-${new Date().toISOString().slice(0, 10)}.pedalgogue.json`;
                            a.click();
                            URL.revokeObjectURL(url);
                            mirrorStudioStorageToIdb().catch(() => {});
                            showStudioToast('Exported full Studio Backup (.pedalgogue.json)');
                          }}
                          className="luthier-btn h-8 px-2 text-[11px]"
                        >
                          Export Backup (.json)
                        </button>
                        <button
                          type="button"
                          data-testid="studio-import-backup-btn"
                          onClick={() => backupFileInputRef.current?.click()}
                          className="luthier-btn h-8 px-2 text-[11px]"
                        >
                          Import Backup
                        </button>
                        <input
                          ref={backupFileInputRef}
                          type="file"
                          accept=".json,application/json"
                          className="hidden"
                          onChange={e => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = () => {
                              const res = restoreStudioBackupBundle(String(reader.result || ''));
                              if (res.ok) {
                                mirrorStudioStorageToIdb().catch(() => {});
                                showStudioToast(`Restored ${res.restoredKeys} Studio keys — reloading...`);
                                setTimeout(() => window.location.reload(), 650);
                              } else {
                                showStudioToast(res.error || 'Could not import backup file');
                              }
                            };
                            reader.readAsText(file);
                            e.target.value = '';
                          }}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* TIER 2: Integrated Quiet Mode Strip (Evocative Sub-Mode Switcher + Plain-English Tagline) */}
      <div className="luthier-subbar">
        <div className="max-w-[1640px] w-full mx-auto px-3 sm:px-6">
          {/* Desktop >= 1024px: 1-line sub-mode tabs left, quiet tagline right */}
          <div className="hidden lg:flex items-center justify-between gap-4 h-9">
            <div
              className="inline-flex items-center gap-1"
              role="group"
              aria-label={`${activeArea.label} Modes`}
            >
              {activeArea.modes.map(modeId => {
                const meta = getStudioModeMeta(modeId);
                const isActive = activeMode === modeId;
                const isTab = modeId === 'tabwriter';
                const isProg = modeId === 'progression';
                const isPulsing = pulsingModeBadge === modeId;
                const showProgBadge =
                  isProg && progressionCount > 0 && (progressionCount !== 7 || isPulsing);

                return (
                  <div key={modeId} className="inline-flex items-center">
                    <button
                      type="button"
                      onClick={() => onModeChange(modeId)}
                      data-testid={`nav-mode-${modeId}`}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                        isPulsing && !isActive ? 'animate-pulse' : ''
                      }`}
                      style={
                        isActive
                          ? {
                              backgroundColor: 'var(--pg-bg-elevated)',
                              color: 'var(--pg-text-main)',
                              border: '1px solid var(--pg-border-bright)'
                            }
                          : {
                              color: 'var(--pg-text-muted)',
                              border: '1px solid transparent'
                            }
                      }
                    >
                      <span>{meta.name}</span>
                      {showProgBadge && (
                        <span
                          data-testid="nav-progression-count-badge"
                          className="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold tabular-nums"
                          style={{
                            backgroundColor: 'var(--pg-accent-wash)',
                            color: 'var(--pg-accent-amber)'
                          }}
                          title={`${progressionCount} chord steps in Voice-Leading Studio`}
                        >
                          {progressionCount}
                        </span>
                      )}
                      {isTab && tabCount > 0 && (
                        <span
                          data-testid="nav-tab-count-badge"
                          className="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold tabular-nums"
                          style={{
                            backgroundColor: 'var(--pg-accent-wash)',
                            color: 'var(--pg-accent-amber)'
                          }}
                          title={`${tabCount} active steps in Tab & Staff Studio`}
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
                        title={`Clear all ${tabCount} steps in Tab & Staff Studio`}
                        aria-label="Clear Tab Score steps"
                        className="ml-0.5 p-1 rounded hover:bg-[var(--pg-bg-elevated)] transition-colors cursor-pointer"
                        style={{ color: 'var(--pg-text-muted)' }}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <p
              data-testid="header-job-summary"
              className="text-xs truncate"
              style={{ color: 'var(--pg-text-muted)' }}
            >
              {activeModeMeta.tagline}
            </p>
          </div>

          {/* Tablet 768–1023px: Overflow-free 4-Area Grid + 2-Mode Switch */}
          <div className="hidden md:block lg:hidden py-1.5 space-y-1.5">
            <div className="grid grid-cols-4 gap-1">
              {STUDIO_AREAS.map(area => {
                const isAreaActive = activeArea.id === area.id;
                return (
                  <button
                    key={area.id}
                    type="button"
                    data-testid={`mobile-nav-area-${area.id}`}
                    onClick={() => handleSelectArea(area.id)}
                    className="py-1.5 rounded-md text-xs font-semibold text-center transition-colors cursor-pointer"
                    style={
                      isAreaActive
                        ? {
                            backgroundColor: 'var(--pg-accent-amber)',
                            color: 'var(--pg-accent-amber-ink)'
                          }
                        : {
                            backgroundColor: 'var(--pg-bg-recessed)',
                            color: 'var(--pg-text-muted)'
                          }
                    }
                  >
                    {area.label}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-1">
              {activeArea.modes.map(modeId => {
                const meta = getStudioModeMeta(modeId);
                const isActive = activeMode === modeId;
                return (
                  <button
                    key={modeId}
                    type="button"
                    data-testid={`mobile-nav-mode-${modeId}`}
                    onClick={() => onModeChange(modeId)}
                    className="py-1.5 px-2 rounded-md border text-[11.5px] font-semibold truncate text-center transition-colors cursor-pointer"
                    style={
                      isActive
                        ? {
                            backgroundColor: 'var(--pg-bg-elevated)',
                            borderColor: 'var(--pg-border-bright)',
                            color: 'var(--pg-text-main)'
                          }
                        : {
                            backgroundColor: 'transparent',
                            borderColor: 'var(--pg-border)',
                            color: 'var(--pg-text-muted)'
                          }
                    }
                  >
                    {meta.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile < 768px: Sleek Single-Line Active Mode Breadcrumb & State Readout (Primary nav lives in Thumb Dock) */}
          <div
            data-testid="mobile-header-breadcrumb"
            className="md:hidden h-7 flex items-center justify-between gap-2 font-ui text-[11px]"
          >
            <div className="flex items-center gap-1.5 min-w-0 truncate">
              <span
                className="font-bold uppercase tracking-wider text-[10px]"
                style={{ color: 'var(--pg-accent-amber)' }}
              >
                {activeArea.label}
              </span>
              <span style={{ color: 'var(--pg-text-muted)' }}>/</span>
              <span className="font-semibold truncate" style={{ color: 'var(--pg-text-main)' }}>
                {activeModeMeta.name}
              </span>
            </div>
            <div className="flex items-center gap-1.5 font-mono text-[10.5px] shrink-0">
              <span
                className="px-1.5 py-0.2 rounded font-bold"
                style={{
                  backgroundColor: 'var(--pg-bg-recessed)',
                  color: 'var(--pg-text-main)'
                }}
              >
                Key {rootNote}
              </span>
              <span
                className="px-1.5 py-0.2 rounded font-bold"
                style={{
                  backgroundColor: 'var(--pg-accent-wash)',
                  color: 'var(--pg-accent-amber)'
                }}
              >
                Fr {highlightedFret}
                {engagedMechsLabel && engagedMechsLabel !== 'Open' ? ` · ${engagedMechsLabel}` : ''}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* What's New / Semantic Version Changelog Modal */}
      {isChangelogOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            id="pgChangelogModal"
            data-testid="pg-changelog-modal"
            className="fixed inset-0 bg-black/75 backdrop-blur-xs z-[9990] flex items-center justify-center p-4"
            onClick={e => {
              if (e.target === e.currentTarget) setIsChangelogOpen(false);
            }}
          >
            <div className="luthier-popover max-w-2xl w-full p-5 space-y-4 font-ui text-xs max-h-[85vh] overflow-y-auto studio-scroll">
              <div
                className="flex items-center justify-between pb-3"
                style={{ borderBottom: '1px solid var(--pg-border)' }}
              >
                <div>
                  <h2
                    className="font-display text-lg font-semibold flex items-center gap-2"
                    style={{ color: 'var(--pg-text-main)' }}
                  >
                    <span>Release Notes</span>
                    <span
                      className="px-2 py-0.5 rounded-full font-mono text-xs font-bold"
                      style={{
                        backgroundColor: 'var(--pg-accent-wash)',
                        color: 'var(--pg-accent-amber)'
                      }}
                    >
                      v{PG_VERSION_MANIFEST.version}
                    </span>
                  </h2>
                  <p
                    className="text-xs mt-0.5"
                    style={{ color: 'var(--pg-text-muted)' }}
                  >
                    {PG_VERSION_MANIFEST.releaseTitle} · {PG_VERSION_MANIFEST.updatedAt}
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="close-changelog-modal-btn"
                  onClick={() => setIsChangelogOpen(false)}
                  className="luthier-btn px-3 py-1.5 text-xs"
                >
                  Close
                </button>
              </div>

              <div className="space-y-3">
                {PG_VERSION_MANIFEST.changelog.map(entry => (
                  <div
                    key={entry.version}
                    className="luthier-well p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span
                          className="px-2 py-0.5 rounded font-mono text-[11px] font-bold"
                          style={{
                            backgroundColor: 'var(--pg-accent-wash)',
                            color: 'var(--pg-accent-amber)'
                          }}
                        >
                          v{entry.version}
                        </span>
                        <span
                          className="font-semibold text-sm"
                          style={{ color: 'var(--pg-text-main)' }}
                        >
                          {entry.title}
                        </span>
                      </div>
                      <span
                        className="font-mono text-[11px]"
                        style={{ color: 'var(--pg-text-muted)' }}
                      >
                        {entry.date}
                      </span>
                    </div>
                    <ul
                      className="space-y-1 list-disc pl-4 leading-relaxed"
                      style={{ color: 'var(--pg-text-muted)' }}
                    >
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

// Re-export StudioAreaId type cleanly if needed by callers
export type { StudioAreaId };
