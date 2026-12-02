import React from 'react';
import { Sliders, ChevronDown, ChevronUp, Info, Volume2, Lock, Unlock, Square } from 'lucide-react';
import { NeckType, ScaleView, WorkstationMode } from '../types/pedalSteel';
import { useViewportClampedPopover } from '../utils/popoverPosition';
import {
  CHORD_QUALITY_CATEGORIES,
  DiatonicRibbonMode,
  buildDiatonicRibbonSteps,
  getQualityFormulaText
} from '../utils/chordAtlasEngine';
import {
  getRelativeMajorMinorToggle,
  getScaleWorksOverLabel
} from '../utils/scaleMapsEngine';
import {
  CHROMATIC_SMART,
  CHROMATIC_SHARP,
  CHROMATIC_FLAT,
  CHORD_TYPES,
  CHORD_FORMULAS,
  SCALE_TYPES,
  SCALE_GROUPS,
  SCALE_FORMULAS,
  QUICK_SCALE_PILLS,
  BARRY_HARRIS_STRING_GROUPS,
  FUNCTION_NAMES,
  Scale,
  Note,
  PedalSteelGuitar,
  getSmartKeySignatureMeta,
  normalizeSmartKeyRoot,
  getScaleDisplayName
} from '../utils/musicTheory';
import { COPEDENT_PRESETS } from '../constants/copedents';
import { ConsoleLayoutMode } from '../utils/workspaceUxEngine';
import { soundEngine } from '../services/soundEngine';
import { showStudioToast } from '../utils/studioToast';

interface ThreeBayConsoleProps {
  currentNeck: NeckType;
  psg: PedalSteelGuitar;
  activeMode: WorkstationMode;
  rootNote: string;
  onRootNoteChange: (r: string) => void;
  chordType: string;
  onChordTypeChange: (t: string) => void;
  scaleType: string;
  onScaleTypeChange: (s: string) => void;
  scaleView: ScaleView;
  onScaleViewChange: (v: ScaleView) => void;
  harmonizedStrings: string;
  onHarmonizedStringsChange: (hs: string) => void;
  bassFilter: string;
  onBassFilterChange: (b: string) => void;
  includeSlants: boolean;
  onToggleSlants: (sl: boolean) => void;
  maxSlantSpan: number;
  onMaxSlantSpanChange: (span: number) => void;
  isReverseLookup: boolean;
  onToggleReverseLookup: () => void;
  activePresetKey: string;
  onSelectPresetKey: (key: string) => void;
  onPedalToggle: (mech: string) => void;
  onReleaseAllMechs: () => void;
  bendGlissando: boolean;
  onToggleGlissando: () => void;
  useJustIntonation: boolean;
  onToggleJustIntonation: () => void;
  isMobileMode: boolean;
  mobileActiveBay: '1' | '2' | '3' | 'none';
  onMobileActiveBayChange: (bay: '1' | '2' | '3' | 'none') => void;
  activeToneTypes: string[];
  activeChordSymbol?: string;
  isConsoleCompact?: boolean;
  onToggleConsoleCompact?: () => void;
  consoleLayoutMode?: ConsoleLayoutMode;
  onConsoleLayoutModeChange?: (mode: ConsoleLayoutMode) => void;
  highlightedFret?: number;
  sectionFilter?: 'target_harmony_only' | 'roles_tuning_only' | 'all';
  defaultRolesCollapsed?: boolean;
  onOpenModeSplash?: () => void;
}

const QUICK_CHORD_PILLS: { id: string; label: string; formula: string; tip: string }[] = [
  { id: 'M', label: 'Maj', formula: '1 - 3 - 5', tip: 'Major Triad (Formula: 1 - 3 - 5 · Root, Major 3rd, Perfect 5th)' },
  { id: 'm', label: 'm', formula: '1 - b3 - 5', tip: 'Minor Triad (Formula: 1 - b3 - 5 · Root, Minor 3rd, Perfect 5th)' },
  { id: '6', label: '6', formula: '1 - 3 - 5 - 6', tip: 'Major 6th (Formula: 1 - 3 - 5 - 6 · Root, Major 3rd, Perfect 5th, Major 6th — Classic C6 & Western Swing tonic)' },
  { id: 'dom7', label: '7', formula: '1 - 3 - 5 - b7', tip: 'Dominant 7th (Formula: 1 - 3 - 5 - b7 · Root, Major 3rd, Perfect 5th, Minor 7th)' },
  { id: 'M7', label: 'Maj7', formula: '1 - 3 - 5 - 7', tip: 'Major 7th (Formula: 1 - 3 - 5 - 7 · Root, Major 3rd, Perfect 5th, Major 7th)' },
  { id: 'm7', label: 'm7', formula: '1 - b3 - 5 - b7', tip: 'Minor 7th (Formula: 1 - b3 - 5 - b7 · Root, Minor 3rd, Perfect 5th, Minor 7th)' },
  { id: 'dom9', label: '9', formula: '1 - 3 - 5 - b7 - 9', tip: 'Dominant 9th (Formula: 1 - 3 - 5 - b7 - 9 · Root, Major 3rd, Perfect 5th, Minor 7th, Major 9th)' },
  { id: 'dim7', label: 'dim7', formula: '1 - b3 - b5 - bb7', tip: 'Diminished 7th (Formula: 1 - b3 - b5 - bb7 · Root, Minor 3rd, Diminished 5th, Diminished 7th)' }
];

export const ThreeBayConsole: React.FC<ThreeBayConsoleProps> = ({
  currentNeck,
  psg,
  activeMode,
  rootNote,
  onRootNoteChange,
  chordType,
  onChordTypeChange,
  scaleType,
  onScaleTypeChange,
  scaleView,
  onScaleViewChange,
  harmonizedStrings,
  onHarmonizedStringsChange,
  isReverseLookup,
  onToggleReverseLookup,
  activePresetKey,
  onSelectPresetKey,
  onReleaseAllMechs,
  bendGlissando,
  onToggleGlissando,
  useJustIntonation,
  onToggleJustIntonation,
  isMobileMode,
  mobileActiveBay,
  onMobileActiveBayChange,
  activeToneTypes,
  activeChordSymbol,
  consoleLayoutMode = 'two_bay',
  onConsoleLayoutModeChange,
  highlightedFret = 0,
  sectionFilter = 'all',
  defaultRolesCollapsed = true,
  onOpenModeSplash
}) => {
  const [isRolesDrawerCollapsed, setIsRolesDrawerCollapsed] = React.useState<boolean>(defaultRolesCollapsed);
  const [showJargonGlossary, setShowJargonGlossary] = React.useState<boolean>(false);
  const [enharmonicMode, setEnharmonicMode] = React.useState<'smart' | 'sharp' | 'flat'>('smart');
  const [showDiatonicRibbon, setShowDiatonicRibbon] = React.useState<boolean>(false);
  const [diatonicRibbonMode, setDiatonicRibbonMode] = React.useState<DiatonicRibbonMode>('triads');
  const [isQualityPopoverOpen, setIsQualityPopoverOpen] = React.useState<boolean>(false);
  const qualityPopoverRef = React.useRef<HTMLDivElement | null>(null);
  const qualityPopoverStyle = useViewportClampedPopover(
    qualityPopoverRef,
    isQualityPopoverOpen,
    420,
    12,
    'right'
  );
  const [isScalePopoverOpen, setIsScalePopoverOpen] = React.useState<boolean>(false);
  const scalePopoverRef = React.useRef<HTMLDivElement | null>(null);
  const scalePopoverStyle = useViewportClampedPopover(
    scalePopoverRef,
    isScalePopoverOpen,
    460,
    12,
    'right'
  );
  const [isScalePlaying, setIsScalePlaying] = React.useState<boolean>(false);
  const [scalePlayDirection, setScalePlayDirection] = React.useState<'upDown' | 'asc' | 'desc'>('upDown');
  const [scaleLoop, setScaleLoop] = React.useState<boolean>(false);
  const [scaleBpm, setScaleBpm] = React.useState<number>(110);
  const [isScaleDroneOn, setIsScaleDroneOn] = React.useState<boolean>(false);
  const [isSongKeyLocked, setIsSongKeyLocked] = React.useState<boolean>(false);
  const [lockedSongKeyRoot, setLockedSongKeyRoot] = React.useState<string>(rootNote);

  React.useEffect(() => {
    if (!isQualityPopoverOpen && !isScalePopoverOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (qualityPopoverRef.current && !qualityPopoverRef.current.contains(e.target as Node)) {
        setIsQualityPopoverOpen(false);
      }
      if (scalePopoverRef.current && !scalePopoverRef.current.contains(e.target as Node)) {
        setIsScalePopoverOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsQualityPopoverOpen(false);
        setIsScalePopoverOpen(false);
      }
    };
    window.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onKey);
    };
  }, [isQualityPopoverOpen, isScalePopoverOpen]);

  React.useEffect(() => {
    if (activeMode === 'scale' && isScaleDroneOn) {
      soundEngine.init();
      soundEngine.startTonicDrone(rootNote);
    } else if (!isScaleDroneOn || activeMode !== 'scale') {
      if (soundEngine.isDroneActive()) {
        soundEngine.stopTonicDrone();
      }
    }
    return () => {
      if (soundEngine.isDroneActive()) {
        soundEngine.stopTonicDrone();
      }
    };
  }, [activeMode, isScaleDroneOn, rootNote]);

  React.useEffect(() => {
    if (activeMode !== 'scale' && isScalePlaying) {
      soundEngine.stopSequenceScheduler();
      setIsScalePlaying(false);
    }
  }, [activeMode, isScalePlaying]);

  React.useEffect(() => {
    if (!isSongKeyLocked) {
      setLockedSongKeyRoot(rootNote);
    }
  }, [rootNote, isSongKeyLocked]);

  const isScaleMode = activeMode === 'scale';
  const isGripMode = activeMode === 'gripanalyzer';

  const activeMechs = Object.keys(psg.actuated).filter(m => psg.actuated[m]);
  const engagedLabel = activeMechs.length > 0 ? activeMechs.join(' + ') : 'Open (No Pedals)';
  const fretNotes = psg.getNotesAt(highlightedFret);
  const pulledStringEntries = fretNotes
    .map((d, sIdx) => ({
      sIdx,
      delta: d.delta,
      openNote: d.openFretNote?.getName() || psg.notes[sIdx]?.replace(/\d+$/, '') || '',
      soundingNote: d.note?.getName() || ''
    }))
    .filter(item => item.delta !== 0);

  if (consoleLayoutMode === 'hidden' && sectionFilter === 'all') {
    return (
      <div
        className="console-unit px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 font-mono text-xs"
        data-testid="console-hidden-bar"
      >
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-console font-bold text-amber-400">Console Minimized</span>
          <span className="text-slate-400">·</span>
          <span className="font-bold text-white">
            {isScaleMode ? `${rootNote} ${getScaleDisplayName(scaleType)}` : activeChordSymbol || `${rootNote} ${chordType}`}
          </span>
          <span className="text-slate-400">·</span>
          <span className="text-sky-300 font-bold">{engagedLabel}</span>
        </div>
        {onConsoleLayoutModeChange && (
          <button
            type="button"
            onClick={() => onConsoleLayoutModeChange('two_bay')}
            className="px-2.5 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer"
          >
            Show Harmony Console
          </button>
        )}
      </div>
    );
  }

  const activeQualityFormula = React.useMemo(() => {
    const q = QUICK_CHORD_PILLS.find(p => p.id === chordType);
    if (q) return q.formula;
    return CHORD_FORMULAS[chordType]?.formula || '';
  }, [chordType]);

  const activeScaleFormula = React.useMemo(() => {
    return SCALE_FORMULAS[scaleType] || '1 – 2 – 3 – 4 – 5 – 6 – 7';
  }, [scaleType]);

  const isExtendedQualityActive = React.useMemo(
    () => !QUICK_CHORD_PILLS.some(p => p.id === chordType),
    [chordType]
  );

  const isExtendedScaleActive = React.useMemo(
    () => !QUICK_SCALE_PILLS.some(p => p.id === scaleType),
    [scaleType]
  );

  const totalScaleCount = React.useMemo(
    () => SCALE_GROUPS.reduce((sum, g) => sum + g.items.length, 0),
    []
  );

  const chromaticRootList = React.useMemo(() => {
    if (enharmonicMode === 'sharp') return CHROMATIC_SHARP;
    if (enharmonicMode === 'flat') return CHROMATIC_FLAT;
    return CHROMATIC_SMART;
  }, [enharmonicMode]);

  const [longPressFormula, setLongPressFormula] = React.useState<string | null>(null);
  const longPressTimerRef = React.useRef<number | null>(null);

  const handleTouchFormulaStart = (formulaText: string) => {
    if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);
    longPressTimerRef.current = window.setTimeout(() => {
      setLongPressFormula(formulaText);
    }, 300);
  };

  const handleTouchFormulaEnd = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  React.useEffect(() => {
    if (activeMode === 'righthand' || activeMode === 'quiz') {
      setIsRolesDrawerCollapsed(true);
    }
  }, [activeMode]);

  const effectiveSongKey = isSongKeyLocked ? lockedSongKeyRoot : rootNote;

  // Render Target Harmony & Scale Command Bar (Stage 1: Unified Harmony & Key Bar)
  const renderTargetHarmonyBar = () => (
    <section
      className="luthier-surface p-2.5 sm:p-3 space-y-2"
      aria-label="Target Chord and Scale Command Bar"
      data-testid="target-harmony-command-bar"
    >
      {/* Row 1: 12 Single-Label Chromatic Root Pills + Enharmonic Toggle + Quick Quality/Scale Pills */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Left: 12 Uniform Chromatic Root Buttons + Enharmonic Toggle */}
        <div className="flex items-center gap-2 flex-wrap w-full lg:w-auto">
          {longPressFormula && (
            <button
              type="button"
              data-testid="mobile-formula-micro-pill"
              onClick={() => setLongPressFormula(null)}
              className="px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 font-mono text-[10px] font-extrabold shadow-md cursor-pointer"
            >
              {longPressFormula} ×
            </button>
          )}

          {/* 12 Uniform Single-Label Chromatic Root Pills */}
          <div className="inline-flex items-center gap-1 flex-wrap sm:flex-nowrap w-full sm:w-auto">
            <div
              id="rootNoteGrid"
              className="grid grid-cols-6 sm:grid-cols-12 items-center gap-1 luthier-well p-1 flex-1 sm:flex-initial"
              role="group"
              aria-label="Key Signature and Root Pitch Selector"
            >
              {chromaticRootList.map(r => {
                const rMeta = getSmartKeySignatureMeta(r, isScaleMode ? scaleType : chordType);
                const isSelectedRoot = Note.pitchClassFromName(rootNote) === Note.pitchClassFromName(r);
                const displayLabel = r.replace('#', '♯').replace('b', '♭');
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => onRootNoteChange(r)}
                    data-testid={`root-note-btn-${normalizeSmartKeyRoot(r)}`}
                    data-tooltip={rMeta.description}
                    title={rMeta.description}
                    className={`min-h-[42px] min-w-[42px] sm:min-h-0 sm:min-w-0 sm:w-8 px-1.5 py-1 rounded text-xs font-mono font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 flex items-center justify-center touch-manipulation ${
                      isSelectedRoot
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] shadow-xs'
                        : 'hover:bg-[var(--pg-bg-elevated)] text-slate-300 border border-transparent hover:border-[var(--pg-border)]'
                    }`}
                  >
                    <span>{displayLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Single Right-End Enharmonic [ ♯ / ♭ ] Root Spelling Toggle */}
            <button
              type="button"
              data-testid="enharmonic-root-toggle-btn"
              onClick={() => {
                setEnharmonicMode(prev => {
                  const next = prev === 'smart' ? 'sharp' : prev === 'sharp' ? 'flat' : 'smart';
                  Note.setGlobalPreferFlats(next === 'flat');
                  return next;
                });
              }}
              title="Cycle root note accidental display: Smart Key Signatures (Db/Eb/F#/Ab/Bb) → All Sharps (♯) → All Flats (♭)"
              className={`min-h-[42px] min-w-[42px] sm:min-h-0 sm:min-w-0 px-2 py-1 rounded-lg border text-[11px] font-mono font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors touch-manipulation ${
                enharmonicMode !== 'smart'
                  ? 'bg-indigo-600 border-indigo-400 text-white'
                  : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] text-slate-300 hover:text-white'
              }`}
            >
              {enharmonicMode === 'sharp' ? '♯ Only' : enharmonicMode === 'flat' ? '♭ Only' : '♯/♭'}
            </button>
          </div>
        </div>

        {/* Right: Quick Chord Qualities + [+ More] + Voicings|By Fret + Diatonic Key Drawer OR Scale Selector */}
        <div className="flex items-center gap-1.5 flex-wrap flex-1 justify-end w-full lg:w-auto">
          {!isScaleMode ? (
            <>
              {/* 8 Primary Chord Quality Pills */}
              <div
                id="quickChordPills"
                className={`grid grid-cols-4 sm:inline-flex items-center gap-1 luthier-well p-1 w-full sm:w-auto transition-opacity ${
                  isReverseLookup ? 'opacity-40 pointer-events-none' : 'opacity-100'
                }`}
                role="group"
                aria-label="Quick Chord Quality Selector"
              >
                {QUICK_CHORD_PILLS.map(q => {
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => onChordTypeChange(q.id)}
                      onTouchStart={() => handleTouchFormulaStart(`${q.label} · ${q.formula}`)}
                      onTouchEnd={handleTouchFormulaEnd}
                      onTouchCancel={handleTouchFormulaEnd}
                      data-testid={`quick-quality-btn-${q.id}`}
                      data-formula-tooltip={`${q.label} · ${q.formula}`}
                      data-tooltip={`${q.label} · ${q.formula}`}
                      aria-label={`${q.label} (${q.formula})`}
                      title={`${q.tip} (${q.formula})`}
                      className={`min-h-[42px] min-w-[42px] sm:min-h-0 sm:min-w-0 px-2.5 py-1 rounded text-xs font-mono font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center justify-center touch-manipulation ${
                        chordType === q.id
                          ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] shadow-xs'
                          : 'hover:bg-[var(--pg-bg-elevated)] text-slate-300 border border-transparent hover:border-[var(--pg-border)]'
                      }`}
                    >
                      <span>{q.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Categorized Touch Quality Picker Popover */}
              <div
                id="moreQualitiesPopover"
                ref={qualityPopoverRef}
                data-formula-tooltip={activeQualityFormula ? `${chordType} · ${activeQualityFormula}` : undefined}
                data-tooltip={activeQualityFormula ? `${CHORD_TYPES[chordType]?.name || chordType} · Formula: ${activeQualityFormula}` : undefined}
                className={`relative inline-flex w-full sm:w-auto transition-opacity ${
                  isReverseLookup ? 'opacity-40 pointer-events-none' : 'opacity-100'
                }`}
              >
                <button
                  type="button"
                  data-testid="chord-quality-popover-btn"
                  aria-expanded={isQualityPopoverOpen}
                  onClick={() => setIsQualityPopoverOpen(prev => !prev)}
                  title={`Browse all ${Object.keys(CHORD_TYPES).length} chord qualities by category with formulas (Active: ${activeQualityFormula})`}
                  className={`min-h-[42px] sm:min-h-0 w-full sm:w-auto inline-flex items-center justify-center gap-1.5 py-1 px-2.5 rounded-lg border text-xs font-mono font-bold cursor-pointer transition-colors touch-manipulation ${
                    isExtendedQualityActive || isQualityPopoverOpen
                      ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent shadow-xs'
                      : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] text-slate-200 hover:border-[var(--pg-border-bright)]'
                  }`}
                >
                  <span>
                    {isExtendedQualityActive
                      ? `${CHORD_TYPES[chordType]?.symbol || chordType} (${activeQualityFormula})`
                      : `+ All (${Object.keys(CHORD_TYPES).length})`}
                  </span>
                  <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isQualityPopoverOpen ? 'rotate-180' : ''}`} />
                </button>

                {isQualityPopoverOpen && (
                  <div
                    data-testid="chord-quality-popover-grid"
                    style={qualityPopoverStyle}
                    className="absolute top-full mt-1.5 p-3 rounded-xl bg-slate-950/98 border border-slate-700 shadow-2xl space-y-3 z-[220] max-h-[70vh] overflow-y-auto studio-scroll"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        Chord Quality Atlas ({Object.keys(CHORD_TYPES).length})
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        Tap any quality to view fretboard grips
                      </span>
                    </div>
                    {CHORD_QUALITY_CATEGORIES.map(grp => (
                      <div key={grp.category} className="space-y-1.5">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                          {grp.category}
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {grp.types.map(tId => {
                            const spec = CHORD_TYPES[tId];
                            if (!spec) return null;
                            const isAct = chordType === tId;
                            return (
                              <button
                                key={tId}
                                type="button"
                                data-testid={`popover-quality-${tId}`}
                                onClick={() => {
                                  onChordTypeChange(tId);
                                  setIsQualityPopoverOpen(false);
                                }}
                                className={`min-h-[38px] px-2 py-1 rounded-lg border text-left transition-all cursor-pointer ${
                                  isAct
                                    ? 'bg-amber-500 text-slate-950 border-amber-300 font-extrabold shadow-xs'
                                    : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-200'
                                }`}
                              >
                                <div className="text-xs font-mono font-extrabold leading-tight">
                                  {spec.symbol || 'Maj'} <span className="text-[10px] opacity-75 font-normal">{spec.name.replace(/ \(.*\)/, '')}</span>
                                </div>
                                <div className={`text-[9.5px] font-mono ${isAct ? 'text-slate-900 font-bold' : 'text-slate-400'}`}>
                                  {getQualityFormulaText(tId)}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Explicit 2-Way Mode Switch: [ Voicings | By Fret ] */}
              {!isGripMode && (
                <div
                  className="inline-flex items-center rounded-lg luthier-well p-0.5 text-xs shrink-0"
                  role="group"
                  aria-label="Chord Explorer Mode Switch"
                  data-testid="chord-explorer-mode-switch"
                >
                  <button
                    type="button"
                    onClick={() => {
                      if (isReverseLookup) onToggleReverseLookup();
                    }}
                    className={`min-h-[42px] sm:min-h-0 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap touch-manipulation ${
                      !isReverseLookup
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold shadow-xs'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Voicings
                  </button>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isReverseLookup}
                    data-testid="toggle-reverse-fret-scan-switch"
                    onClick={() => {
                      if (!isReverseLookup) {
                        showStudioToast(
                          'By Fret Scan — Tap any fret header (0–24) or pedal to list chords at that fret',
                          { duration: 2400 }
                        );
                      }
                      onToggleReverseLookup();
                    }}
                    title="Scans the currently highlighted fret and lists all playable chords matching your engaged pedals/levers."
                    className={`min-h-[42px] sm:min-h-0 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap touch-manipulation ${
                      isReverseLookup
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold shadow-xs'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    By Fret{isReverseLookup ? ` (${highlightedFret})` : ''}
                  </button>
                </div>
              )}

              {/* Diatonic Key Inspector Drawer Trigger */}
              {!isGripMode && (
                <button
                  type="button"
                  data-testid="stage1-diatonic-ribbon-toggle"
                  onClick={() => setShowDiatonicRibbon(prev => !prev)}
                  title="Browse Nashville 1–7 diatonic chords in the active key"
                  className="luthier-btn min-h-[42px] sm:min-h-0 px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap shrink-0 touch-manipulation"
                >
                  <span>Key of {normalizeSmartKeyRoot(effectiveSongKey)} (1–7)</span>
                </button>
              )}
            </>
          ) : (
            <div className="flex items-center gap-1.5 flex-wrap w-full lg:w-auto justify-end">
              {/* 6 One-Tap Quick Scale Pills */}
              <div
                id="quickScalePills"
                className="grid grid-cols-3 sm:inline-flex items-center gap-1 luthier-well p-1 w-full sm:w-auto"
                role="group"
                aria-label="Quick Scale Family Selector"
              >
                {QUICK_SCALE_PILLS.map(sp => {
                  const isActiveQuick =
                    scaleType === sp.id ||
                    (sp.id === 'bhMajor6Dim' && scaleType === 'bhMinor6Dim');
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => onScaleTypeChange(sp.id)}
                      onTouchStart={() => handleTouchFormulaStart(`${sp.label} · ${sp.formula}`)}
                      onTouchEnd={handleTouchFormulaEnd}
                      onTouchCancel={handleTouchFormulaEnd}
                      data-testid={`quick-scale-btn-${sp.id}`}
                      data-scale-type={sp.id}
                      data-scale-label={sp.label}
                      data-scale-formula={sp.formula}
                      data-formula-tooltip={`${sp.label} · ${sp.formula}`}
                      data-tooltip={`${sp.tip}`}
                      title={sp.tip}
                      className={`scale-quick-pill min-h-[42px] min-w-[42px] sm:min-h-0 sm:min-w-0 px-2 py-1 rounded text-xs font-mono font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center justify-center touch-manipulation ${
                        isActiveQuick
                          ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] shadow-xs'
                          : 'hover:bg-[var(--pg-bg-elevated)] text-slate-300 border border-transparent hover:border-[var(--pg-border)]'
                      }`}
                    >
                      <span>{sp.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Floating Categorized Scale Catalog Popover (All Scales + Formulas + Works-Over) */}
              <div
                ref={scalePopoverRef}
                data-formula-tooltip={`${getScaleDisplayName(scaleType)} · ${activeScaleFormula}`}
                data-tooltip={`${getScaleDisplayName(scaleType)} · Formula: ${activeScaleFormula}`}
                className="relative inline-flex flex-1 sm:flex-initial"
              >
                <button
                  type="button"
                  id="selectScaleType"
                  data-testid="scale-type-popover-btn"
                  aria-expanded={isScalePopoverOpen}
                  onClick={() => setIsScalePopoverOpen(prev => !prev)}
                  title={`${getScaleDisplayName(scaleType)} (${activeScaleFormula}) · ${getScaleWorksOverLabel(scaleType)}`}
                  className={`min-h-[42px] sm:min-h-0 w-full sm:w-auto inline-flex items-center justify-between gap-1.5 py-1 px-2.5 rounded-lg border text-xs font-mono font-bold cursor-pointer transition-colors touch-manipulation ${
                    isExtendedScaleActive || isScalePopoverOpen
                      ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent shadow-xs'
                      : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] text-slate-100 hover:border-[var(--pg-border-bright)]'
                  }`}
                >
                  <span className="truncate max-w-[200px]">
                    {getScaleDisplayName(scaleType)} ({totalScaleCount})
                  </span>
                  <ChevronDown className={`w-3.5 h-3.5 shrink-0 transition-transform ${isScalePopoverOpen ? 'rotate-180' : ''}`} />
                </button>

                {isScalePopoverOpen && (
                  <div
                    data-testid="scale-type-popover-grid"
                    style={scalePopoverStyle}
                    className="absolute top-full mt-1.5 p-3 rounded-xl bg-slate-950/98 border border-slate-700 shadow-2xl space-y-3 z-[220] max-h-[70vh] overflow-y-auto studio-scroll"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                        Scale Atlas ({totalScaleCount})
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        {getScaleWorksOverLabel(scaleType)}
                      </span>
                    </div>
                    {SCALE_GROUPS.map(grp => (
                      <div key={grp.group} className="space-y-1.5">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-sky-400">
                          {grp.group}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {grp.items.map(item => {
                            const isAct = scaleType === item.id;
                            const formula = SCALE_FORMULAS[item.id] || '';
                            const worksOver = getScaleWorksOverLabel(item.id);
                            return (
                              <button
                                key={item.id}
                                type="button"
                                data-testid={`popover-scale-${item.id}`}
                                onClick={() => {
                                  onScaleTypeChange(item.id);
                                  setIsScalePopoverOpen(false);
                                }}
                                className={`min-h-[42px] px-2.5 py-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                                  isAct
                                    ? 'bg-amber-500 text-slate-950 border-amber-300 font-extrabold shadow-xs'
                                    : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-200'
                                }`}
                              >
                                <div className="text-[11px] font-mono font-extrabold leading-tight">
                                  {item.name}
                                </div>
                                <div className={`text-[9.5px] font-mono mt-0.5 ${isAct ? 'text-slate-900 font-bold' : 'text-amber-300/90'}`}>
                                  {formula}
                                </div>
                                <div className={`text-[9px] font-mono ${isAct ? 'text-slate-900/90' : 'text-sky-300/80'}`}>
                                  {worksOver}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 1-Tap Relative Major / Minor Toggle */}
              {(() => {
                const relTarget = getRelativeMajorMinorToggle(rootNote, scaleType);
                if (!relTarget) return null;
                return (
                  <button
                    type="button"
                    data-testid="scale-relative-toggle-btn"
                    onClick={() => {
                      onRootNoteChange(relTarget.targetRoot);
                      onScaleTypeChange(relTarget.targetScaleType);
                    }}
                    title={relTarget.tooltip}
                    className="luthier-btn min-h-[42px] sm:min-h-0 px-2 py-1 text-[11px] font-mono font-bold text-sky-300 whitespace-nowrap shrink-0 touch-manipulation"
                  >
                    {relTarget.buttonLabel}
                  </button>
                );
              })()}

              {/* Scale Practice Transport (Play/Stop, Direction, Loop, BPM, Tonic Drone) */}
              <div
                data-testid="scale-practice-transport"
                className="inline-flex flex-wrap items-center gap-1 rounded-lg luthier-well p-0.5 font-mono text-[10.5px]"
              >
                <button
                  type="button"
                  data-testid="play-scale-up-down-btn"
                  onClick={() => {
                    if (isScalePlaying) {
                      soundEngine.stopSequenceScheduler();
                      soundEngine.stopAllVoices();
                      setIsScalePlaying(false);
                      return;
                    }
                    soundEngine.init();
                    soundEngine.stopAllVoices();
                    const sc = new Scale(rootNote, scaleType);
                    const rootMidi = 60 + Note.pitchClassFromName(rootNote);
                    const semitoneOffsets = Array.from(
                      new Set(
                        sc.tones.map(
                          t => (t.note.getPitchClass() - sc.rootNote.getPitchClass() + 12) % 12
                        )
                      )
                    ).sort((a, b) => a - b);
                    const ascMidis = [...semitoneOffsets.map(semi => rootMidi + semi), rootMidi + 12];
                    const descMidis = [...ascMidis].reverse();
                    const runMidis =
                      scalePlayDirection === 'asc'
                        ? ascMidis
                        : scalePlayDirection === 'desc'
                        ? descMidis
                        : [...ascMidis, ...descMidis.slice(1)];
                    const stepSec = Math.max(0.14, 60 / scaleBpm / 2);
                    const events = runMidis.map((m, idx) => ({
                      stepIndex: idx,
                      timeOffsetSec: idx * stepSec,
                      durationSec: stepSec * 1.15,
                      triggerAudio: (audioTime: number) => {
                        soundEngine.playNote(new Note(m), {
                          audioTime,
                          duration: stepSec * 1.2
                        });
                      }
                    }));
                    setIsScalePlaying(true);
                    soundEngine.startSequenceScheduler({
                      events,
                      totalDurationSec: runMidis.length * stepSec + 0.15,
                      loop: scaleLoop,
                      onComplete: () => {
                        setIsScalePlaying(false);
                      }
                    });
                  }}
                  title={
                    isScalePlaying
                      ? 'Stop scale playback'
                      : `Audition ${rootNote} ${getScaleDisplayName(scaleType)} (${activeScaleFormula}) · ${getScaleWorksOverLabel(scaleType)}`
                  }
                  className={`min-h-[38px] sm:min-h-0 inline-flex items-center gap-1 px-2 py-1 rounded font-bold cursor-pointer whitespace-nowrap touch-manipulation ${
                    isScalePlaying
                      ? 'bg-rose-600 hover:bg-rose-500 text-white'
                      : 'luthier-btn-live text-xs'
                  }`}
                >
                  {isScalePlaying ? (
                    <>
                      <Square className="w-3 h-3 fill-current" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Play</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  data-testid="scale-play-dir-btn"
                  onClick={() =>
                    setScalePlayDirection(prev =>
                      prev === 'upDown' ? 'asc' : prev === 'asc' ? 'desc' : 'upDown'
                    )
                  }
                  title="Cycle playback direction: Up & Down (↑↓) / Ascending (↑) / Descending (↓)"
                  className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold cursor-pointer"
                >
                  {scalePlayDirection === 'upDown' ? '↑↓' : scalePlayDirection === 'asc' ? '↑' : '↓'}
                </button>

                <button
                  type="button"
                  data-testid="scale-play-bpm-btn"
                  onClick={() =>
                    setScaleBpm(prev => (prev === 80 ? 110 : prev === 110 ? 140 : 80))
                  }
                  title="Cycle scale playback tempo (80 / 110 / 140 BPM)"
                  className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-amber-300 font-bold cursor-pointer tabular-nums"
                >
                  {scaleBpm}
                </button>

                <button
                  type="button"
                  data-testid="scale-play-loop-btn"
                  aria-pressed={scaleLoop}
                  onClick={() => setScaleLoop(prev => !prev)}
                  title="Toggle continuous loop during scale playback"
                  className={`px-1.5 py-0.5 rounded border font-bold cursor-pointer ${
                    scaleLoop
                      ? 'bg-sky-600 border-sky-400 text-white'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-400'
                  }`}
                >
                  Loop
                </button>

                <button
                  type="button"
                  data-testid="scale-drone-toggle-btn"
                  aria-pressed={isScaleDroneOn}
                  onClick={() => setIsScaleDroneOn(prev => !prev)}
                  title={`Toggle sustained ${rootNote} root-fifth practice drone for intonation & scale shedding`}
                  className={`px-1.5 py-0.5 rounded border font-bold cursor-pointer ${
                    isScaleDroneOn
                      ? 'bg-emerald-600 border-emerald-400 text-white'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-400'
                  }`}
                >
                  Drone
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Row 2 for Scale Maps: 4 Consolidated Topology Tabs */}
      {isScaleMode && (
        <div
          className="pt-1.5 border-t flex flex-wrap items-center justify-between gap-2 text-xs"
          style={{ borderColor: 'var(--pg-border)' }}
        >
          <div
            className="scale-topology-grid inline-flex flex-wrap rounded-lg luthier-well p-0.5 text-xs max-w-full"
            role="group"
            aria-label="Scale Mapping Mode"
          >
            <button
              type="button"
              onClick={() => onScaleViewChange('pockets')}
              data-testid="scale-view-btn-pockets"
              title="Stationary Pockets: Pedals-in-place anchor boxes & 5-fret pockets without chasing the bar"
              className={`min-h-[42px] sm:min-h-0 px-2.5 py-1 rounded font-semibold cursor-pointer whitespace-nowrap shrink-0 touch-manipulation ${
                scaleView === 'pockets'
                  ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Stationary Pockets
            </button>
            <button
              type="button"
              onClick={() => onScaleViewChange('runs')}
              data-testid="scale-view-btn-runs"
              title="Scale Runs & Full-Neck Map: Vertical Box, Linear, Diagonal & Hybrid runs plus full-neck Target Tone explorer"
              className={`min-h-[42px] sm:min-h-0 px-2.5 py-1 rounded font-semibold cursor-pointer whitespace-nowrap shrink-0 touch-manipulation ${
                scaleView === 'runs' || scaleView === 'single'
                  ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Scale Runs &amp; Licks
            </button>
            <button
              type="button"
              onClick={() => onScaleViewChange('harmonized')}
              data-testid="scale-view-btn-harmonized"
              title="Harmonized 2-String Dyads & 3-String Triad Pathways across pedal-steel string pairs"
              className={`min-h-[42px] sm:min-h-0 px-2.5 py-1 rounded font-semibold cursor-pointer whitespace-nowrap shrink-0 touch-manipulation ${
                scaleView === 'harmonized'
                  ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              2 &amp; 3-Str Harmonized
            </button>
            <button
              type="button"
              onClick={() => onScaleViewChange('bh4note')}
              data-testid="scale-view-btn-bh4note"
              title="4-String Chord-Scale Harmonizer: Diatonic 7th Chords & Barry Harris 6th-Diminished 4-voice pathways"
              className={`min-h-[42px] sm:min-h-0 px-2.5 py-1 rounded font-semibold cursor-pointer whitespace-nowrap shrink-0 touch-manipulation ${
                scaleView === 'bh4note'
                  ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              4-Str Chord-Scales
            </button>
          </div>
          <span className="hidden md:inline text-[10.5px] font-mono text-sky-300/85">
            {getScaleWorksOverLabel(scaleType)}
          </span>
        </div>
      )}

      {/* Inline 1-Line Diatonic Key Ribbon (Triads / 7ths / Borrowed + Key Lock) */}
      {!isScaleMode && !isGripMode && showDiatonicRibbon && (
        <div
          data-testid="stage1-diatonic-ribbon-expanded"
          className="pt-2 border-t flex flex-wrap items-center justify-between gap-2 text-xs font-mono"
          style={{ borderColor: 'var(--pg-border)' }}
        >
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[11px] font-bold text-amber-300">
              Key of {normalizeSmartKeyRoot(effectiveSongKey)}:
            </span>
            <div className="inline-flex rounded-lg luthier-well p-0.5 text-[10.5px]">
              {(
                [
                  { id: 'triads', label: 'Triads' },
                  { id: 'sevenths', label: '7ths' },
                  { id: 'borrowed', label: 'Borrowed & II7/VI7' }
                ] as const
              ).map(m => (
                <button
                  key={m.id}
                  type="button"
                  data-testid={`diatonic-mode-${m.id}`}
                  onClick={() => setDiatonicRibbonMode(m.id)}
                  className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                    diatonicRibbonMode === m.id
                      ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)]'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              data-testid="stage1-song-key-lock-btn"
              onClick={() => {
                setIsSongKeyLocked(prev => {
                  const next = !prev;
                  if (next) setLockedSongKeyRoot(rootNote);
                  return next;
                });
              }}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[10.5px] font-semibold cursor-pointer ${
                isSongKeyLocked
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : 'luthier-btn'
              }`}
            >
              {isSongKeyLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
              <span>{isSongKeyLocked ? `Locked (${normalizeSmartKeyRoot(lockedSongKeyRoot)})` : 'Lock Key'}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap flex-1 justify-end">
            {buildDiatonicRibbonSteps(effectiveSongKey, diatonicRibbonMode, enharmonicMode).map(step => {
              const isActiveDeg =
                Note.pitchClassFromName(rootNote) === Note.pitchClassFromName(step.degRoot) &&
                chordType === step.chordType;
              return (
                <button
                  key={step.nns}
                  type="button"
                  data-testid={`diatonic-ribbon-btn-${step.nns}`}
                  data-degree-num={step.nns}
                  data-degree-roman={step.roman}
                  data-chord-symbol={`${step.degRoot}${step.shortQuality === 'Maj' ? '' : step.shortQuality}`}
                  data-chord-root={step.degRoot}
                  data-chord-type={step.chordType}
                  onClick={() => {
                    if (!isSongKeyLocked) {
                      setIsSongKeyLocked(true);
                      setLockedSongKeyRoot(effectiveSongKey);
                    }
                    onRootNoteChange(step.degRoot);
                    onChordTypeChange(step.chordType);
                  }}
                  title={`${step.roman} — ${step.degRoot} ${step.shortQuality} (${step.roleLabel})`}
                  className={`diatonic-degree-pill px-2.5 py-1 rounded-lg border text-left transition-all cursor-pointer flex items-center gap-1.5 ${
                    isActiveDeg
                      ? 'bg-amber-500/25 border-[var(--pg-accent-amber)] shadow-xs'
                      : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] hover:border-[var(--pg-border-bright)]'
                  }`}
                >
                  <span className="text-[10.5px] font-extrabold text-amber-300">{step.nns}</span>
                  <span className="text-xs font-bold" style={{ color: 'var(--pg-text-main)' }}>
                    {step.degRoot}{step.shortQuality === 'Maj' ? '' : step.shortQuality}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );

  // Render Interval Roles, Active String Pulls & Tuning Reference Drawer (Placed BELOW the Pedal Bay)
  const renderRolesAndTuningDrawer = () => (
    <section
      className="console-unit overflow-hidden"
      aria-label="Interval Roles, String Pulls and Tuning Reference"
      data-testid="roles-pulls-tuning-drawer"
    >
      {/* Collapsible Header Bar */}
      <div className="px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 bg-slate-950/70">
        <button
          type="button"
          onClick={() => setIsRolesDrawerCollapsed(prev => !prev)}
          data-testid="toggle-roles-tuning-drawer-btn"
          aria-expanded={!isRolesDrawerCollapsed}
          className="flex items-center gap-2 text-left cursor-pointer group"
        >
          <span className="text-xs font-console font-bold text-emerald-400 tracking-wide group-hover:underline">
            Roles &amp; Tuning
          </span>
          <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10.5px] font-mono text-slate-300">
            {activeToneTypes.length} Interval Roles ·{' '}
            {pulledStringEntries.length > 0
              ? `${pulledStringEntries.length} Active Pull${pulledStringEntries.length === 1 ? '' : 's'}`
              : 'All Pedals Up'}
          </span>
          <span className="inline-flex items-center justify-center p-1 rounded bg-slate-900 border border-slate-700 text-sky-300 group-hover:text-white">
            {isRolesDrawerCollapsed ? (
              <ChevronDown className="w-3 h-3" />
            ) : (
              <ChevronUp className="w-3 h-3" />
            )}
          </span>
        </button>

        {/* Always-Visible Quick Audio & Temperament Pills with Full Human-Readable Tooltips */}
        <div className="flex items-center gap-1.5 flex-wrap font-mono text-[11px]">
          <button
            type="button"
            onClick={onToggleGlissando}
            title="Pedal Pitch-Bend Glissando: When ON, pressing a pedal or knee lever produces an audible smooth pitch slide into the target note"
            className={`px-2.5 py-0.5 rounded border font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              bendGlissando
                ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
            }`}
          >
            Gliss
          </button>
          <button
            type="button"
            onClick={onToggleJustIntonation}
            title={
              useJustIntonation
                ? 'Just Intonation (JI Sweetened): Applies authentic pedal steel cabinet-drop and sweetened Major 3rd / Perfect 5th cent offsets for beatless country/swing chords'
                : 'Equal Temperament (ET 440 Hz): Standard 12-tone equal temperament tuning matching piano and guitar'
            }
            className={`px-2.5 py-0.5 rounded border font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              useJustIntonation
                ? 'bg-amber-500 text-slate-950 border-amber-400'
                : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
            }`}
          >
            {useJustIntonation ? 'JI Sweetened' : 'ET 440 Hz'}
          </button>
          <button
            type="button"
            onClick={() => {
              setIsRolesDrawerCollapsed(false);
              setShowJargonGlossary(prev => !prev);
            }}
            data-testid="toggle-jargon-glossary-btn"
            title="View plain-English explanations for LKL, LKV, LKR, RKL, RKR, Half-Stops, and Pedal Steel terminology"
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border font-bold cursor-pointer whitespace-nowrap shrink-0 ${
              showJargonGlossary
                ? 'bg-sky-600 text-white border-sky-400'
                : 'bg-slate-900 text-sky-300 border-slate-800 hover:border-slate-700'
            }`}
          >
            <Info className="w-3 h-3" />
            <span>Glossary</span>
          </button>
        </div>
      </div>

      {/* Expandable Body */}
      {!isRolesDrawerCollapsed && (
        <div className="p-3 border-t border-slate-800/80 space-y-3 text-xs font-mono">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Left Column: Harmonic Interval Roles Color Legend */}
            <div className="p-2.5 rounded-lg bg-slate-950/90 border border-slate-800/80 space-y-1.5">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Harmonic Interval Roles on Fretboard ({activeChordSymbol || `${rootNote} ${isScaleMode ? getScaleDisplayName(scaleType) : chordType}`}):
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeToneTypes.map(role => (
                  <span
                    key={role}
                    title={`Interval Role ${role}: ${FUNCTION_NAMES[role] || role}`}
                    className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold ${role} whitespace-nowrap`}
                  >
                    {role} = {FUNCTION_NAMES[role] || role}
                  </span>
                ))}
              </div>
            </div>

            {/* Right Column: Active String Pulls at Highlighted Fret */}
            <div className="p-2.5 rounded-lg bg-slate-950/90 border border-slate-800/80 space-y-1.5 tabular-nums">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Active String Pulls @ Fret {highlightedFret} ({engagedLabel}):
                </span>
                {pulledStringEntries.length > 0 && (
                  <button
                    type="button"
                    onClick={onReleaseAllMechs}
                    className="text-[10px] text-amber-300 hover:underline cursor-pointer"
                  >
                    Release All Pedals
                  </button>
                )}
              </div>
              {pulledStringEntries.length === 0 ? (
                <div className="text-[11px] text-slate-400">
                  No strings currently pulled. Click any Floor Pedal (P1–P8 / A–C) or Knee Lever (LKL–RKR) in the bay above to bend pitches in real time.
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {pulledStringEntries.map(p => (
                    <span
                      key={p.sIdx}
                      className={`px-2 py-0.5 rounded text-[11px] font-bold border whitespace-nowrap ${
                        p.delta > 0
                          ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                          : 'bg-sky-500/20 text-sky-300 border-sky-400/50'
                      }`}
                      title={`String ${p.sIdx + 1}: Pulled ${p.delta > 0 ? `+${p.delta}` : p.delta} semitone(s) from ${p.openNote} to ${p.soundingNote}`}
                    >
                      S{p.sIdx + 1}: {p.openNote}→{p.soundingNote} ({p.delta > 0 ? `+${p.delta}` : p.delta}st)
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Inline Pedal Steel Mechanical Jargon Glossary */}
          {showJargonGlossary && (
            <div
              data-testid="jargon-glossary-panel"
              className="p-3 rounded-lg bg-slate-950 border border-sky-500/40 space-y-2 text-[11px]"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                <span className="font-console font-bold text-sky-300">
                  Pedal Steel Mechanical &amp; Tuning Quick Reference
                </span>
                <button
                  type="button"
                  onClick={() => setShowJargonGlossary(false)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-slate-300">
                <div className="space-y-1">
                  <div className="font-bold text-amber-300">Left Knee Levers</div>
                  <div><strong className="text-white">LKL</strong>: Left Knee Moving Left (E9: raises F# strings 4 &amp; 8 to G)</div>
                  <div><strong className="text-white">LKV</strong>: Left Knee Vertical / Upward (E9: lowers B strings 5 &amp; 10 to Bb)</div>
                  <div><strong className="text-white">LKR</strong>: Left Knee Moving Right (E9: lowers E strings 4 &amp; 8 to Eb)</div>
                </div>
                <div className="space-y-1">
                  <div className="font-bold text-amber-300">Right Knee Levers &amp; Stops</div>
                  <div><strong className="text-white">RKL</strong>: Right Knee Moving Left (E9: raises F# string 1/2 to G/G#)</div>
                  <div><strong className="text-white">RKR</strong>: Right Knee Moving Right (E9: lowers D# string 2 to D/C# with ½ stop)</div>
                  <div><strong className="text-white">½ (Half-Stop)</strong>: Physical feel-stop halfway through lever/pedal travel</div>
                </div>
                <div className="space-y-1">
                  <div className="font-bold text-amber-300">Tuning &amp; Voicing Terms</div>
                  <div><strong className="text-white">ET 440 Hz</strong>: Standard Equal Temperament (matches keyboards/fretted guitars)</div>
                  <div><strong className="text-white">JI Sweetened</strong>: Pure Just Intonation intervals (sweetens Major 3rds -14¢)</div>
                  <div><strong className="text-white">Bar Slant</strong>: Angling the steel bar across adjacent frets for split intervals</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );

  if (isMobileMode) {
    if (
      sectionFilter === 'roles_tuning_only' ||
      activeMode === 'nnschart' ||
      activeMode === 'righthand'
    ) {
      return null;
    }
    const effectiveBay = mobileActiveBay;
    const toggleBay = (bay: '1' | '2' | '3') => {
      onMobileActiveBayChange(effectiveBay === bay ? 'none' : bay);
    };
    return (
      <div className="space-y-1.5" data-testid="mobile-three-bay-drawer-bar">
        <div
          className="mobile-root-harmony-bar mobile-harmony-bar p-1 rounded-xl bg-slate-950/95 border border-slate-800 font-mono text-[11px]"
          data-testid="mobile-root-harmony-bar"
        >
          {/* 1. Root Selector Pill */}
          <select
            value={rootNote}
            onChange={e => onRootNoteChange(e.target.value)}
            aria-label="Mobile Root Key"
            data-testid="mobile-root-select"
            className="w-full min-w-0 max-w-full min-h-[36px] px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-amber-300 font-bold text-xs cursor-pointer truncate"
          >
            {chromaticRootList.map(r => (
              <option key={r} value={r} className="bg-slate-950 text-slate-100">
                Root: {r}
              </option>
            ))}
          </select>

          {/* 2. Harmony / Scale Selector Pill */}
          {isScaleMode ? (
            <select
              value={scaleType}
              onChange={e => onScaleTypeChange(e.target.value)}
              aria-label="Mobile Scale Selector"
              data-testid="mobile-scale-select"
              className="w-full min-w-0 max-w-full min-h-[36px] px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-sky-300 font-bold text-xs cursor-pointer truncate"
            >
              {SCALE_GROUPS.map(grp => (
                <optgroup key={grp.group} label={grp.group}>
                  {grp.items.map(item => (
                    <option key={item.id} value={item.id} className="bg-slate-950 text-slate-100">
                      {item.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          ) : (
            <select
              value={chordType}
              onChange={e => onChordTypeChange(e.target.value)}
              aria-label="Mobile Chord Harmony"
              data-testid="mobile-harmony-select"
              className="w-full min-w-0 max-w-full min-h-[36px] px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-sky-300 font-bold text-xs cursor-pointer truncate"
            >
              <optgroup label="Core Steel Qualities (8)">
                {QUICK_CHORD_PILLS.map(q => (
                  <option key={q.id} value={q.id} className="bg-slate-950 text-slate-100">
                    Harmony: {q.label}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Extended, Add9, Suspended &amp; Altered">
                {Object.entries(CHORD_TYPES)
                  .filter(([k]) => !QUICK_CHORD_PILLS.some(q => q.id === k))
                  .map(([k, v]) => (
                    <option key={k} value={k} className="bg-slate-950 text-slate-100">
                      Harmony: {v.symbol}
                    </option>
                  ))}
              </optgroup>
            </select>
          )}

          {/* 3. Compact Grid Toggle (Zero Pedals Dropdown) */}
          <button
            type="button"
            data-testid="mobile-bay-tab-1"
            onClick={() => toggleBay('1')}
            title="Expand or collapse full touch grid for Roots, Qualities, Fret Lookup & Enharmonic spelling"
            className={`min-h-[36px] px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              effectiveBay === '1'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'bg-slate-900/90 border border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            Grid {effectiveBay === '1' ? '▴' : '▾'}
          </button>
        </div>

        {/* Fast Horizontal Scrollable 12-Root & Quick Quality/Scale Pill Ribbons */}
        {effectiveBay !== '1' && (
          <div className="space-y-1">
            <div
              data-testid="mobile-root-ribbon"
              className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5 font-mono text-[11px]"
            >
              {chromaticRootList.map(r => (
                <button
                  key={r}
                  type="button"
                  data-testid={`mobile-root-pill-${r}`}
                  onClick={() => onRootNoteChange(r)}
                  className={`min-w-[34px] min-h-[30px] px-2 rounded-lg border font-bold shrink-0 cursor-pointer transition-colors ${
                    rootNote === r
                      ? 'bg-amber-500 text-slate-950 border-amber-300 shadow-xs'
                      : 'bg-slate-900/90 text-slate-300 border-slate-700'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            <div
              data-testid="mobile-quality-ribbon"
              className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5 font-mono text-[10.5px]"
            >
              {isScaleMode
                ? QUICK_SCALE_PILLS.map(sc => (
                    <button
                      key={sc.id}
                      type="button"
                      data-testid={`mobile-scale-pill-${sc.id}`}
                      onClick={() => onScaleTypeChange(sc.id)}
                      className={`min-h-[28px] px-2.5 rounded-lg border font-bold shrink-0 whitespace-nowrap cursor-pointer transition-colors ${
                        scaleType === sc.id
                          ? 'bg-sky-600 text-white border-sky-400'
                          : 'bg-slate-900/90 text-slate-300 border-slate-700'
                      }`}
                    >
                      {sc.label}
                    </button>
                  ))
                : QUICK_CHORD_PILLS.map(q => (
                    <button
                      key={q.id}
                      type="button"
                      data-testid={`mobile-quality-pill-${q.id}`}
                      onClick={() => onChordTypeChange(q.id)}
                      className={`min-h-[28px] px-2.5 rounded-lg border font-bold shrink-0 whitespace-nowrap cursor-pointer transition-colors ${
                        chordType === q.id
                          ? 'bg-sky-600 text-white border-sky-400'
                          : 'bg-slate-900/90 text-slate-300 border-slate-700'
                      }`}
                    >
                      {q.label}
                    </button>
                  ))}
            </div>
          </div>
        )}

        {/* Inline 4 Scale Sub-Modes on Mobile when Grid Drawer is Closed */}
        {isScaleMode && effectiveBay !== '1' && (
          <div
            className="scale-topology-grid grid grid-cols-2 gap-1 rounded-xl bg-slate-950/95 p-1 border border-slate-800 text-[11px] font-mono"
            role="group"
            aria-label="Scale Mapping Mode"
          >
            <button
              type="button"
              onClick={() => onScaleViewChange('pockets')}
              data-testid="scale-view-btn-pockets"
              className={`min-h-[34px] px-2 py-1 rounded-lg font-bold cursor-pointer whitespace-nowrap ${
                scaleView === 'pockets' ? 'bg-sky-600 text-white' : 'bg-slate-900 text-slate-300'
              }`}
            >
              Pockets
            </button>
            <button
              type="button"
              onClick={() => onScaleViewChange('runs')}
              data-testid="scale-view-btn-runs"
              className={`min-h-[34px] px-2 py-1 rounded-lg font-bold cursor-pointer whitespace-nowrap ${
                scaleView === 'runs' || scaleView === 'single'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-900 text-emerald-300'
              }`}
            >
              Runs &amp; Licks
            </button>
            <button
              type="button"
              onClick={() => onScaleViewChange('harmonized')}
              data-testid="scale-view-btn-harmonized"
              className={`min-h-[34px] px-2 py-1 rounded-lg font-bold cursor-pointer whitespace-nowrap ${
                scaleView === 'harmonized' ? 'bg-sky-600 text-white' : 'bg-slate-900 text-slate-300'
              }`}
            >
              2 &amp; 3-Str
            </button>
            <button
              type="button"
              onClick={() => onScaleViewChange('bh4note')}
              data-testid="scale-view-btn-bh4note"
              className={`min-h-[34px] px-2 py-1 rounded-lg font-bold cursor-pointer whitespace-nowrap ${
                scaleView === 'bh4note'
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-900 text-amber-300'
              }`}
            >
              4-Str Chords
            </button>
          </div>
        )}

        {effectiveBay === '1' && renderTargetHarmonyBar()}
        {effectiveBay === '3' && renderRolesAndTuningDrawer()}
      </div>
    );
  }

  if (sectionFilter === 'target_harmony_only') {
    return renderTargetHarmonyBar();
  }

  if (sectionFilter === 'roles_tuning_only') {
    return renderRolesAndTuningDrawer();
  }

  return (
    <div className="space-y-2.5">
      {renderTargetHarmonyBar()}
      {renderRolesAndTuningDrawer()}
    </div>
  );
};

