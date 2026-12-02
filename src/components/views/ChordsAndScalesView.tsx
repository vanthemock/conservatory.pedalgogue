import React from 'react';
import { Plus, Play, Volume2, SlidersHorizontal, Pin } from 'lucide-react';
import { InspectorDrawer } from '../ui/InspectorDrawer';
import { SendActionMenu } from '../ui/SendActionMenu';
import {
  AtlasSortMode,
  STRING_SET_PRESETS,
  TopToneFilter,
  computeSisterChordAliases,
  filterAndSortAtlasVoicings,
  scanStationaryFretPocketMap
} from '../../utils/chordAtlasEngine';
import {
  FretboardView,
  GrabFilter,
  GripCandidate,
  MarkerStyle,
  NeckType,
  ScaleView,
  WorkstationMode
} from '../../types/pedalSteel';
import {
  Chord,
  Scale,
  CHORD_FORMULAS,
  SUIT_INLAY_MAP,
  FUNCTION_NAMES,
  findChordPositions,
  findScalePockets,
  findHarmonizedScaleTracks,
  chordSlotToNnsItem,
  PedalSteelGuitar,
  getChromaticScaleForKey,
  Note,
  VOICING_TYPE_CATALOG,
  VOICING_CATEGORY_GROUPS,
  BARRY_HARRIS_STRING_GROUPS,
  buildBarryHarris4NotePathway,
  buildDiatonic7th4NotePathway,
  buildScaleDiatonicChordFamily,
  buildFullNeckDiagonalPathways,
  getScaleDiagonalOctaveOptions,
  DiagonalOctaveId,
  resolveBarryHarrisScaleVariant,
  FULL_NECK_SKELETON_PRESETS,
  classifyVoicingTypes,
  resolveVoicingBadgeLabel,
  getScaleDisplayName
} from '../../utils/musicTheory';
import { getChromaticDegreeMeta } from '../../utils/chartStudioEngine';
import {
  findDynamicStationaryScalePockets,
  isStructuralScaleRole
} from '../../utils/scaleMapsEngine';
import { soundEngine } from '../../services/soundEngine';
import { showStudioToast } from '../../utils/studioToast';

interface ChordsAndScalesViewProps {
  currentNeck: NeckType;
  psg: PedalSteelGuitar;
  activeMode: WorkstationMode;
  rootNote: string;
  chordType: string;
  bassFilter: string;
  onBassFilterChange?: (bass: string) => void;
  grabFilter: GrabFilter;
  onGrabFilterChange: (filter: GrabFilter) => void;
  scaleType: string;
  scaleView: ScaleView;
  harmonizedStrings: string;
  onHarmonizedStringsChange?: (str: string) => void;
  fourStrEngine?: 'bh6dim' | 'diatonic7th';
  onFourStrEngineChange?: (engine: 'bh6dim' | 'diatonic7th') => void;
  isReverseLookup: boolean;
  analyzedFret: number;
  highlightedFret: number;
  includeSlants: boolean;
  onToggleSlants?: (include: boolean) => void;
  maxSlantSpan: number;
  onMaxSlantSpanChange?: (span: number) => void;
  mutedStrings: Set<number>;
  activeGripOverride: GripCandidate | null;
  onClearActiveGrip?: () => void;
  markerStyle?: MarkerStyle;
  fbView?: FretboardView;
  fbMaxFret?: number;
  highlightedPocketFrets?: number[];
  scaleSpotlightRoles?: Set<string> | null;
  onScaleSpotlightRolesChange?: (roles: Set<string> | null) => void;
  onSelectGrip: (grip: GripCandidate) => void;
  onSelectScalePocket: (fret: number, validFrets: number[], mechList: string[], scaleObj: Scale) => void;
  onStampGripToTab: (grip: GripCandidate, label?: string) => void;
  onStampScaleRunToTab?: (grips: { grip: GripCandidate; label: string }[], summaryToastLabel: string) => void;
  onStampGripToChart?: (grip: GripCandidate, label?: string) => void;
  onSendGripToProgression?: (grip: GripCandidate, label?: string) => void;
  onPlayHarmonizedPathway: (steps: any[], scaleObj: Scale) => void;
  onSelectRootAndQuality?: (root: string, quality: string, switchToChordMode?: boolean) => void;
}

export const ChordsAndScalesView: React.FC<ChordsAndScalesViewProps> = ({
  currentNeck,
  psg,
  activeMode,
  rootNote,
  chordType,
  bassFilter,
  onBassFilterChange,
  grabFilter,
  onGrabFilterChange,
  scaleType,
  scaleView,
  harmonizedStrings,
  onHarmonizedStringsChange,
  fourStrEngine: fourStrEngineProp,
  onFourStrEngineChange,
  isReverseLookup,
  analyzedFret,
  highlightedFret,
  includeSlants,
  onToggleSlants,
  maxSlantSpan,
  onMaxSlantSpanChange,
  mutedStrings,
  activeGripOverride,
  onClearActiveGrip,
  markerStyle = 'suits',
  fbView = 'both',
  fbMaxFret = 15,
  highlightedPocketFrets = [],
  scaleSpotlightRoles = null,
  onScaleSpotlightRolesChange,
  onSelectGrip,
  onSelectScalePocket,
  onStampGripToTab,
  onStampScaleRunToTab,
  onStampGripToChart,
  onSendGripToProgression,
  onPlayHarmonizedPathway,
  onSelectRootAndQuality
}) => {
  const [pedalFilter, setPedalFilter] = React.useState<'all' | 'open' | 'pedals' | 'latched'>('all');
  const [fretZoneFilter, setFretZoneFilter] = React.useState<'all' | 'low' | 'mid' | 'high'>('all');
  const [showFiltersDrawer, setShowFiltersDrawer] = React.useState<boolean>(false);
  const [mobileVoicingLayout, setMobileVoicingLayout] = React.useState<'deck' | 'list'>('deck');
  const [allowRootless, setAllowRootless] = React.useState<boolean>(false);
  const [stringSetId, setStringSetId] = React.useState<string>('all');
  const [topToneFilter, setTopToneFilter] = React.useState<TopToneFilter>('any');
  const [atlasSortBy, setAtlasSortBy] = React.useState<AtlasSortMode>('essential');
  const [pinnedGrips, setPinnedGrips] = React.useState<GripCandidate[]>([]);
  const [reverseScanScope, setReverseScanScope] = React.useState<'pocket_all' | 'latched_only'>('pocket_all');
  const [reverseDiatonicOnly, setReverseDiatonicOnly] = React.useState<boolean>(false);
  const [showSisterGuide, setShowSisterGuide] = React.useState<boolean>(false);
  const [showBhReferenceDrawer, setShowBhReferenceDrawer] = React.useState<boolean>(false);
  const [showHarmReferenceDrawer, setShowHarmReferenceDrawer] = React.useState<boolean>(false);
  const [showRunsReferenceDrawer, setShowRunsReferenceDrawer] = React.useState<boolean>(false);

  // Stationary Scale Pockets Filter, View & Sort State
  const [pocketViewMode, setPocketViewMode] = React.useState<'all' | 'dynamic' | 'static'>('all');
  const [activeDegreeSpotlightNum, setActiveDegreeSpotlightNum] = React.useState<number | null>(null);
  const [showPocketFiltersDrawer, setShowPocketFiltersDrawer] = React.useState<boolean>(false);
  const [pocketMechFilter, setPocketMechFilter] = React.useState<'all' | 'open' | 'single' | 'active'>('all');
  const [pocketZoneFilter, setPocketZoneFilter] = React.useState<'all' | 'low' | 'mid' | 'octave'>('all');
  const [pocketSortBy, setPocketSortBy] = React.useState<'score' | 'fret' | 'pulls'>('score');

  // 4-Str Harmonized Engine State ('bh6dim' | 'diatonic7th') synced with Fretboard Docked Sub-Bar
  const [internalFourStrEngine, setInternalFourStrEngine] = React.useState<'bh6dim' | 'diatonic7th'>('diatonic7th');
  const fourStrEngine = fourStrEngineProp ?? internalFourStrEngine;
  const setFourStrEngine = (next: 'bh6dim' | 'diatonic7th') => {
    setInternalFourStrEngine(next);
    onFourStrEngineChange?.(next);
  };
  const bhGroupOptions = BARRY_HARRIS_STRING_GROUPS;
  const bhStringGroup = bhGroupOptions.some(o => o.value === harmonizedStrings)
    ? harmonizedStrings
    : (bhGroupOptions[0]?.value || 'auto');

  const refKeyCenter = rootNote || 'C';
  const isScale = activeMode === 'scale';
  const targetFret = analyzedFret >= 0 ? analyzedFret : highlightedFret;

  const gripIdentityKey = (g: GripCandidate): string =>
    `${g.fret}|${g.mechLabel}|${g.strings.join(',')}`;

  const handleTogglePinGrip = (grip: GripCandidate) => {
    const key = gripIdentityKey(grip);
    setPinnedGrips(prev => {
      if (prev.some(item => gripIdentityKey(item) === key)) {
        return prev.filter(item => gripIdentityKey(item) !== key);
      }
      if (prev.length >= 4) {
        showStudioToast('Pin tray holds up to 4 voicings — unpin one to add another');
        return [...prev.slice(1), grip];
      }
      return [...prev, grip];
    });
  };

  // ===========================================================================
  // 1. Reverse Fret Scan Mode (By Fret — Stationary Pocket Songbook)
  // ===========================================================================
  if (!isScale && isReverseLookup) {
    const allPocketEntries = scanStationaryFretPocketMap({
      fret: targetFret,
      psg,
      keyCenter: refKeyCenter,
      mutedStrings,
      allowRootless,
      includeAllCombinations: reverseScanScope === 'pocket_all'
    });
    const visiblePocketEntries = reverseDiatonicOnly
      ? allPocketEntries.filter(e => e.isDiatonic)
      : allPocketEntries;

    return (
      <div className="luthier-surface p-3.5 sm:p-4 space-y-3" data-testid="reverse-fret-lookup-workbench">
        <div
          className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b"
          style={{ borderColor: 'var(--pg-border)' }}
        >
          <div>
            <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--pg-text-main)' }}>
              Fret {targetFret} Stationary Pocket Songbook · {visiblePocketEntries.length} playable
            </h2>
            <p className="text-[11px]" style={{ color: 'var(--pg-text-muted)' }}>
              Every chord reachable at Fret {targetFret} without moving the bar, badged in Key of {refKeyCenter}.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
            <div className="inline-flex rounded-lg luthier-well p-0.5 text-[11px]">
              <button
                type="button"
                data-testid="reverse-scope-pocket-all"
                onClick={() => setReverseScanScope('pocket_all')}
                className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                  reverseScanScope === 'pocket_all'
                    ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                All Moves @ Fr {targetFret}
              </button>
              <button
                type="button"
                data-testid="reverse-scope-latched-only"
                onClick={() => setReverseScanScope('latched_only')}
                className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                  reverseScanScope === 'latched_only'
                    ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)]'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Latched Pedals Only
              </button>
            </div>

            <button
              type="button"
              data-testid="reverse-diatonic-only-btn"
              onClick={() => setReverseDiatonicOnly(prev => !prev)}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                reverseDiatonicOnly
                  ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                  : 'luthier-btn'
              }`}
            >
              Diatonic 1–7 Only
            </button>

            <button
              type="button"
              data-testid="reverse-allow-rootless-btn"
              onClick={() => setAllowRootless(prev => !prev)}
              className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                allowRootless
                  ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                  : 'luthier-btn'
              }`}
            >
              {allowRootless ? 'Band (Rootless ON)' : 'Band (Rootless)'}
            </button>
          </div>
        </div>

        {visiblePocketEntries.length === 0 ? (
          <div className="p-6 text-center luthier-well text-xs" style={{ color: 'var(--pg-text-muted)' }}>
            No matching chords found at Fret {targetFret}. Click another fret header or switch off Diatonic filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5">
            {visiblePocketEntries.slice(0, 32).map((entry, idx) => {
              const g = entry.grip;
              const isPinned = pinnedGrips.some(p => gripIdentityKey(p) === gripIdentityKey(g));
              return (
                <GripCard
                  key={`${g.fret}-${g.mechLabel}-${entry.chordSymbol}-${idx}`}
                  grip={g}
                  psg={psg}
                  songKeyCenter={refKeyCenter}
                  markerStyle={markerStyle}
                  isSelected={
                    activeGripOverride?.fret === g.fret &&
                    activeGripOverride?.mechLabel === g.mechLabel &&
                    activeGripOverride?.strings.join(',') === g.strings.join(',')
                  }
                  isPinned={isPinned}
                  onTogglePin={handleTogglePinGrip}
                  onSelectGrip={onSelectGrip}
                  onStampGripToTab={onStampGripToTab}
                  onStampGripToChart={onStampGripToChart}
                  onSendGripToProgression={onSendGripToProgression}
                />
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ===========================================================================
  // 2. Stage 3 — Chord Atlas Voicings Workbench
  // ===========================================================================
  if (!isScale) {
    const chord = new Chord(rootNote, chordType, bassFilter);
    const atlasMaxFret = fbMaxFret && fbMaxFret > 15 ? fbMaxFret : 15;
    const allPositions = findChordPositions(
      chord,
      psg,
      pedalFilter === 'latched',
      grabFilter,
      includeSlants,
      maxSlantSpan,
      mutedStrings,
      {
        maxFret: atlasMaxFret,
        allowRootless,
        pedalFilter,
        fretZoneFilter,
        maxResults: 84
      }
    );

    const positions = filterAndSortAtlasVoicings(allPositions, {
      stringSetId,
      topToneFilter,
      sortBy: atlasSortBy,
      barFret: highlightedFret
    });

    const activeNns = chordSlotToNnsItem({ root: rootNote, type: chordType, bass: bassFilter }, refKeyCenter);
    const activeDegMeta = getChromaticDegreeMeta(activeNns.degree, activeNns.quality);
    const activeVoicingSpec =
      grabFilter in VOICING_TYPE_CATALOG ? VOICING_TYPE_CATALOG[grabFilter as keyof typeof VOICING_TYPE_CATALOG] : undefined;
    const hasActiveFilterOrGrip =
      grabFilter !== 'all' ||
      pedalFilter !== 'all' ||
      fretZoneFilter !== 'all' ||
      bassFilter !== 'any' ||
      stringSetId !== 'all' ||
      topToneFilter !== 'any' ||
      allowRootless ||
      includeSlants ||
      Boolean(activeGripOverride);

    const resetAtlasFilters = () => {
      onGrabFilterChange('all');
      setPedalFilter('all');
      setFretZoneFilter('all');
      setStringSetId('all');
      setTopToneFilter('any');
      setAllowRootless(false);
      onBassFilterChange?.('any');
      onToggleSlants?.(false);
    };

    return (
      <div className="luthier-surface p-3.5 sm:p-4 space-y-3 min-h-[420px]" data-testid="primary-voicings-container">
        {/* Clean Chord Atlas Header Bar */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b"
          style={{ borderColor: 'var(--pg-border)' }}
        >
          <div className="flex items-center gap-2.5 flex-wrap">
            <span
              style={{ backgroundColor: activeDegMeta.colorHex, borderColor: activeDegMeta.borderHex }}
              className="px-2 py-0.5 rounded-md border font-mono font-bold text-[11px] text-white shadow-xs"
              title={`Scale Degree ${activeNns.degree || '1'}${activeNns.quality || ''} (${activeDegMeta.romanLabel} — ${activeDegMeta.functionalRole}) in Key of ${refKeyCenter}`}
            >
              {activeNns.degree || '1'}{activeNns.quality || ''} · {activeDegMeta.romanLabel}
            </span>
            <h2
              className="font-display text-lg font-semibold"
              style={{ color: 'var(--pg-text-main)' }}
              data-testid="available-grips-header-title"
              title={`All playable fretboard positions and pedal/lever combinations for ${chord.name}`}
            >
              {chord.name}
            </h2>
            <span
              className="px-2 py-0.5 rounded luthier-well text-[11px] font-mono text-amber-300 font-semibold"
              title="Interval formula"
            >
              {(CHORD_FORMULAS[chordType]?.intervals || ['1', '3', '5']).join(' · ')}
            </span>
            <span
              className="text-xs font-mono tabular-nums"
              style={{ color: 'var(--pg-text-muted)' }}
            >
              {positions.length}{positions.length !== allPositions.length ? ` of ${allPositions.length}` : ''} voicings (Fr 0–{atlasMaxFret})
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            {/* Compact Pulls Quick Filter */}
            <div
              className="inline-flex items-center p-0.5 rounded-lg luthier-well text-[11px]"
              role="group"
              aria-label="Quick Pedals Filter"
            >
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'open', label: 'Open' },
                  { id: 'pedals', label: 'Pedals' }
                ] as const
              ).map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPedalFilter(p.id)}
                  className={`px-2 py-0.5 rounded font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    pedalFilter === p.id
                      ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* Inline Active Advanced Filter Badges */}
            {grabFilter !== 'all' && (
              <button
                type="button"
                onClick={() => onGrabFilterChange('all')}
                className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-[10.5px] font-mono font-bold cursor-pointer"
              >
                {activeVoicingSpec?.shortBadge || `${grabFilter}-Str`} ×
              </button>
            )}
            {stringSetId !== 'all' && (
              <button
                type="button"
                onClick={() => setStringSetId('all')}
                className="px-2 py-0.5 rounded-full bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-[10.5px] font-mono font-bold cursor-pointer"
              >
                Strings {stringSetId.replace(/-/g, '·')} ×
              </button>
            )}
            {topToneFilter !== 'any' && (
              <button
                type="button"
                onClick={() => setTopToneFilter('any')}
                className="px-2 py-0.5 rounded-full bg-purple-500/20 border border-purple-400/50 text-purple-200 text-[10.5px] font-mono font-bold cursor-pointer"
              >
                Top: {topToneFilter} ×
              </button>
            )}
            {bassFilter !== 'any' && (
              <button
                type="button"
                onClick={() => onBassFilterChange?.('any')}
                className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[10.5px] font-mono font-bold cursor-pointer"
              >
                Bass: {bassFilter} ×
              </button>
            )}
            {fretZoneFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setFretZoneFilter('all')}
                className="px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/50 text-sky-200 text-[10.5px] font-mono font-bold cursor-pointer"
              >
                Zone: {fretZoneFilter} ×
              </button>
            )}

            {hasActiveFilterOrGrip && (
              <button
                type="button"
                data-testid="clear-active-grip-filter-btn"
                onClick={() => {
                  resetAtlasFilters();
                  onClearActiveGrip?.();
                }}
                className="luthier-btn px-2 py-1 text-[11px] font-semibold text-amber-300"
                title="Clear active grip spotlight and reset all filters"
              >
                Reset
              </button>
            )}

            <button
              type="button"
              data-testid="toggle-grip-filters-drawer-btn"
              onClick={() => setShowFiltersDrawer(prev => !prev)}
              className={`luthier-btn px-2.5 py-1 text-[11px] font-semibold ${
                showFiltersDrawer || hasActiveFilterOrGrip
                  ? 'border-[var(--pg-accent-amber)] text-amber-300'
                  : ''
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters</span>
            </button>
          </div>
        </div>

        {/* Surface Right-Hand Grips + Band Rootless + Ergonomic Sort Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
          <div className="flex flex-wrap items-center gap-1.5">
            <div
              className="flex flex-wrap items-center gap-0.5 p-0.5 rounded-lg luthier-well max-w-full"
              role="group"
              aria-label="Right-Hand Pick Grip Size"
              data-testid="atlas-right-hand-grip-pills"
            >
              {(
                [
                  { id: 'all', label: 'Full Pocket' },
                  { id: '3', label: '3-Str (T·I·M)' },
                  { id: '4', label: '4-Str Grips' },
                  { id: 'shell', label: 'Shells' },
                  { id: 'drop_2', label: 'Drop 2' }
                ] as const
              ).map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`atlas-grip-pill-${opt.id}`}
                  onClick={() => onGrabFilterChange(opt.id as GrabFilter)}
                  className={`px-2 py-0.5 rounded font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    grabFilter === opt.id
                      ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)]'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              data-testid="atlas-allow-rootless-btn"
              aria-pressed={allowRootless}
              onClick={() => setAllowRootless(prev => !prev)}
              title="Rootless OK: Include rootless 7th/9th/11th/13th upper-structure pockets assuming bass covers the root"
              className={`px-2.5 py-1 rounded-lg border font-bold cursor-pointer transition-colors ${
                allowRootless
                  ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                  : 'luthier-btn text-slate-300'
              }`}
            >
              {allowRootless ? 'Rootless OK ✓' : 'Rootless OK'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="atlasSortSelect"
              className="text-[10.5px] uppercase tracking-wider font-bold"
              style={{ color: 'var(--pg-text-muted)' }}
            >
              Sort:
            </label>
            <select
              id="atlasSortSelect"
              data-testid="atlas-sort-select"
              value={atlasSortBy}
              onChange={e => setAtlasSortBy(e.target.value as AtlasSortMode)}
              className="py-1 px-2 rounded-lg border text-[11px] font-bold cursor-pointer"
              style={{
                backgroundColor: 'var(--pg-bg-recessed)',
                borderColor: 'var(--pg-border)',
                color: 'var(--pg-text-main)'
              }}
            >
              <option value="essential">Essential Pockets First</option>
              <option value="proximity">Near Bar (Fret {highlightedFret})</option>
              <option value="fret_asc">Fret Ascending (0 → {atlasMaxFret})</option>
              <option value="fewest_pulls">Fewest Pedals / Levers</option>
            </select>
          </div>
        </div>

        {/* Sticky Pin & Compare Tray */}
        {pinnedGrips.length > 0 && (
          <div
            data-testid="atlas-pinned-tray"
            className="p-2.5 rounded-xl bg-slate-950/90 border border-amber-500/40 flex flex-wrap items-center justify-between gap-2 font-mono text-xs"
          >
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-amber-300 inline-flex items-center gap-1">
                <Pin className="w-3 h-3" /> Compare ({pinnedGrips.length}/4):
              </span>
              {pinnedGrips.map((pgGrip, idx) => (
                <div
                  key={`${gripIdentityKey(pgGrip)}-${idx}`}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px]"
                >
                  <button
                    type="button"
                    onClick={() => onSelectGrip(pgGrip)}
                    className="font-bold text-sky-300 hover:text-white cursor-pointer"
                    title="Audition & highlight on fretboard"
                  >
                    Fr {pgGrip.fret} · {pgGrip.mechLabel} ({pgGrip.chord?.name || chord.name})
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTogglePinGrip(pgGrip)}
                    className="text-slate-400 hover:text-rose-400 font-bold cursor-pointer px-0.5"
                    aria-label="Unpin voicing"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="pinned-stamp-all-tab-btn"
                onClick={() => {
                  if (onStampScaleRunToTab) {
                    onStampScaleRunToTab(
                      pinnedGrips.map(pgGrip => ({ grip: pgGrip, label: pgGrip.chord?.name || chord.name })),
                      `Pinned ${pinnedGrips.length} Voicings`
                    );
                  } else {
                    pinnedGrips.forEach(pgGrip => onStampGripToTab(pgGrip, pgGrip.chord?.name || chord.name));
                  }
                }}
                className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-amber-300 text-[10.5px] font-bold cursor-pointer"
              >
                + All to Tab
              </button>
              <button
                type="button"
                onClick={() => setPinnedGrips([])}
                className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-400 hover:text-white text-[10.5px] cursor-pointer"
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {/* Advanced Voicing Filters in Non-Blocking Slide-Over Drawer */}
        <InspectorDrawer
          isOpen={showFiltersDrawer}
          onClose={() => setShowFiltersDrawer(false)}
          title="Voicing Filters"
          subtitle={`Narrow ${chord.name} voicings by architecture, inversion, pulls, fret zone, or slants`}
          testId="stage3-unified-grip-filter-bar"
          footer={
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={resetAtlasFilters}
                className="luthier-btn px-3 py-1.5 text-xs"
              >
                Reset All Filters
              </button>
              <button
                type="button"
                onClick={() => setShowFiltersDrawer(false)}
                className="luthier-btn-brass px-3.5 py-1.5 text-xs"
              >
                Done ({positions.length})
              </button>
            </div>
          }
        >
          <div className="space-y-4 font-ui text-xs">
            {/* 1. Voicing Type Dropdown (#selectVoicingType) — Available Across All Tiers */}
            <div
              id="filterSectionVoicingTaxonomy14"
              className="space-y-1.5"
              role="group"
              aria-label="Voicing Type Filter"
              data-testid="filter-group-voicing-size"
            >
              <label
                htmlFor="selectVoicingType"
                className="block text-[10.5px] font-semibold uppercase tracking-[0.12em]"
                style={{ color: 'var(--pg-text-muted)' }}
              >
                  Voicing Architecture
                </label>
                <div className="flex items-center gap-2">
                  <select
                    id="selectVoicingType"
                    aria-label="Voicing Type"
                    data-testid="select-voicing-type"
                    value={grabFilter}
                    onChange={e => {
                      const nextVal = e.target.value as GrabFilter;
                      onGrabFilterChange(nextVal);
                      const spec =
                        nextVal in VOICING_TYPE_CATALOG
                          ? VOICING_TYPE_CATALOG[nextVal as keyof typeof VOICING_TYPE_CATALOG]
                          : undefined;
                      if (spec) {
                        showStudioToast(
                          `Voicing: ${spec.label} (${spec.shortBadge}) — ${spec.formula}`,
                          { duration: 2400 }
                        );
                      }
                    }}
                    className="flex-1 py-1.5 px-2.5 rounded-lg border text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: 'var(--pg-bg-recessed)',
                      borderColor: 'var(--pg-border)',
                      color: 'var(--pg-text-main)'
                    }}
                  >
                    <option value="all">All Voicings (Full &amp; Sub-Grips)</option>
                    {VOICING_CATEGORY_GROUPS.map(group => (
                      <optgroup key={group.category} label={group.category}>
                        {group.items.map(spec => (
                          <option key={spec.id} value={spec.id}>
                            {spec.label} ({spec.shortBadge})
                          </option>
                        ))}
                      </optgroup>
                    ))}
                    <optgroup label="Quick Size Filters">
                      <option value="4">4-Note Grips (Any 4 Voices)</option>
                      <option value="3">3-Note Grips (Any 3 Voices)</option>
                    </optgroup>
                  </select>
                  {activeVoicingSpec && (
                    <button
                      type="button"
                      data-testid="voicing-spec-info-pill"
                      onClick={() =>
                        showStudioToast(
                          `${activeVoicingSpec.label}: ${activeVoicingSpec.description} (${activeVoicingSpec.formula})`,
                          { duration: 3000 }
                        )
                      }
                      className="luthier-btn px-2 py-1.5 text-[11px] font-mono text-amber-300"
                    >
                      {activeVoicingSpec.shortBadge}
                    </button>
                  )}
                </div>
            </div>

            {/* 1b. Right-Hand String-Set Preset Projections */}
            <div
              className="space-y-1.5"
              role="group"
              aria-label="String Set Preset Filter"
              data-testid="filter-group-string-set"
            >
              <div
                className="text-[10.5px] font-semibold uppercase tracking-[0.12em]"
                style={{ color: 'var(--pg-text-muted)' }}
              >
                Right-Hand String Set
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {STRING_SET_PRESETS.filter(
                  p => p.stringIndices.length === 0 || Math.max(...p.stringIndices) < psg.notes.length
                ).map(preset => (
                  <button
                    key={preset.id}
                    type="button"
                    data-testid={`string-set-pill-${preset.id}`}
                    onClick={() => setStringSetId(stringSetId === preset.id && preset.id !== 'all' ? 'all' : preset.id)}
                    title={preset.label}
                    className={`px-2 py-1 rounded-md border text-[11px] font-mono font-semibold transition-colors cursor-pointer ${
                      stringSetId === preset.id
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent font-bold'
                        : 'luthier-btn'
                    }`}
                  >
                    {preset.shortLabel}
                  </button>
                ))}
              </div>
            </div>

            {/* 1c. Top Melody Voice Filter */}
            <div
              className="space-y-1.5"
              role="group"
              aria-label="Top Melody Note Filter"
              data-testid="filter-group-top-tone"
            >
              <div
                className="text-[10.5px] font-semibold uppercase tracking-[0.12em]"
                style={{ color: 'var(--pg-text-muted)' }}
              >
                Top Melody Note (Lead Voice)
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'any', label: 'Any Top' },
                    { id: 'R', label: 'Root Top' },
                    { id: '3', label: '3rd / 4th Top' },
                    { id: '5', label: '5th Top' },
                    { id: '7_6', label: '6th / 7th Top' },
                    { id: 'ext', label: '9th / 11th / 13th Top' }
                  ] as const
                ).map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`top-tone-pill-${opt.id}`}
                    onClick={() => setTopToneFilter(topToneFilter === opt.id && opt.id !== 'any' ? 'any' : opt.id)}
                    className={`px-2 py-1 rounded-md border text-[11px] font-semibold transition-colors cursor-pointer ${
                      topToneFilter === opt.id
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent font-bold'
                        : 'luthier-btn'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Inversion / Bass Filter */}
            {onBassFilterChange && (
              <div
                className="space-y-1.5"
                role="group"
                aria-label="Inversion Filter"
                data-testid="filter-group-inversion"
              >
                <div
                  className="text-[10.5px] font-semibold uppercase tracking-[0.12em]"
                  style={{ color: 'var(--pg-text-muted)' }}
                >
                  Inversion &amp; Bass Voice
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { id: 'any', label: 'Any Bass' },
                    { id: 'R', label: 'Root' },
                    { id: '3', label: '1st Inv' },
                    { id: '5', label: '2nd Inv' },
                    { id: '7', label: '3rd Inv' }
                  ].map(inv => (
                    <button
                      key={inv.id}
                      type="button"
                      data-testid={`inversion-pill-${inv.id}`}
                      onClick={() => onBassFilterChange(bassFilter === inv.id && inv.id !== 'any' ? 'any' : inv.id)}
                      className={`px-2.5 py-1 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                        bassFilter === inv.id
                          ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent font-bold'
                          : 'luthier-btn'
                      }`}
                    >
                      {inv.label}
                    </button>
                  ))}
                  <select
                    aria-label="Slash Bass Note"
                    value={bassFilter.startsWith('note:') ? bassFilter : ''}
                    onChange={e => onBassFilterChange(e.target.value || 'any')}
                    className="py-1 px-2 rounded-md border text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: 'var(--pg-bg-recessed)',
                      borderColor: bassFilter.startsWith('note:') ? 'var(--pg-accent-amber)' : 'var(--pg-border)',
                      color: 'var(--pg-text-main)'
                    }}
                  >
                    <option value="">/Slash...</option>
                    {getChromaticScaleForKey(rootNote).map(n => (
                      <option key={n} value={`note:${n}`}>
                        /{n} Bass
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* 3. Pulls (Mechanics) */}
            <div
              className="space-y-1.5"
              role="group"
              aria-label="Mechanics Filter"
              data-testid="filter-group-mechanics"
            >
              <div
                className="text-[10.5px] font-semibold uppercase tracking-[0.12em]"
                style={{ color: 'var(--pg-text-muted)' }}
              >
                Pedals &amp; Knee Levers
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all', label: 'All' },
                  { id: 'open', label: 'Open (Pedals Up)' },
                  { id: 'pedals', label: 'Pedals / Levers' },
                  { id: 'latched', label: 'Match Active Pedals' }
                ].map(p => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPedalFilter((pedalFilter === p.id && p.id !== 'all' ? 'all' : p.id) as any)}
                    className={`px-2.5 py-1 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                      pedalFilter === p.id
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent font-bold'
                        : 'luthier-btn'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 4. Fret Zone */}
            <div
              className="space-y-1.5 tabular-nums"
              role="group"
              aria-label="Fret Zone Filter"
              data-testid="filter-group-fret-zone"
            >
              <div
                className="text-[10.5px] font-semibold uppercase tracking-[0.12em]"
                style={{ color: 'var(--pg-text-muted)' }}
              >
                Neck Zone
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all', label: 'All Frets' },
                  { id: 'low', label: 'Low (0–4)' },
                  { id: 'mid', label: 'Mid (5–9)' },
                  { id: 'high', label: 'High (10+)' }
                ].map(z => (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => setFretZoneFilter((fretZoneFilter === z.id && z.id !== 'all' ? 'all' : z.id) as any)}
                    className={`px-2.5 py-1 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                      fretZoneFilter === z.id
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent font-bold'
                        : 'luthier-btn'
                    }`}
                  >
                    {z.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 5. Bar Slants */}
            {onToggleSlants && (
              <div
                className="space-y-1.5"
                role="group"
                aria-label="Bar Slants Filter"
                data-testid="filter-group-bar-slants"
              >
                <div
                  className="text-[10.5px] font-semibold uppercase tracking-[0.12em]"
                  style={{ color: 'var(--pg-text-muted)' }}
                >
                  Bar Slants
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    { id: 'off', label: 'Straight Bar Only', slant: false, span: maxSlantSpan },
                    { id: '1', label: 'Include ±1 Fret', slant: true, span: 1 },
                    { id: '2', label: 'Include ±2 Frets', slant: true, span: 2 }
                  ].map(sl => {
                    const isAct =
                      sl.id === 'off'
                        ? !includeSlants
                        : includeSlants && maxSlantSpan === sl.span;
                    return (
                      <button
                        key={sl.id}
                        type="button"
                        data-testid={`slant-filter-pill-${sl.id}`}
                        onClick={() => {
                          onToggleSlants(sl.slant);
                          if (sl.slant && onMaxSlantSpanChange) {
                            onMaxSlantSpanChange(sl.span);
                          }
                        }}
                        className={`px-2.5 py-1 rounded-md border text-xs font-semibold transition-colors cursor-pointer ${
                          isAct
                            ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent font-bold'
                            : 'luthier-btn'
                        }`}
                      >
                        {sl.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </InspectorDrawer>

        {positions.length === 0 ? (
          <div className="p-6 text-center rounded-lg bg-slate-950/60 border border-slate-800 space-y-2">
            <p className="text-xs text-slate-400">
              No voicings match the current filter combination for {chord.name}.
            </p>
            <button
              type="button"
              onClick={resetAtlasFilters}
              title="Reset all voicing, inversion, pedal, and fret zone filters to show all available voicings"
              className="px-3 py-1.5 rounded-md bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white cursor-pointer"
            >
              Reset Voicing Filters
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="sm:hidden flex items-center justify-between gap-2 font-mono text-[11px]">
              <span className="text-slate-400">
                <strong className="text-amber-300">{positions.length}</strong> Voicings —{' '}
                {mobileVoicingLayout === 'deck' ? 'Swipe Deck' : 'Vertical List'}
              </span>
              <div
                data-testid="mobile-voicing-layout-toggle"
                className="inline-flex rounded-lg luthier-well p-0.5 text-[10.5px]"
              >
                <button
                  type="button"
                  onClick={() => setMobileVoicingLayout('deck')}
                  className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                    mobileVoicingLayout === 'deck' ? 'luthier-btn-brass' : 'text-slate-400'
                  }`}
                >
                  Deck
                </button>
                <button
                  type="button"
                  onClick={() => setMobileVoicingLayout('list')}
                  className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                    mobileVoicingLayout === 'list' ? 'luthier-btn-brass' : 'text-slate-400'
                  }`}
                >
                  List
                </button>
              </div>
            </div>
            <div
              data-testid="chord-voicings-container"
              className={
                mobileVoicingLayout === 'deck'
                  ? 'flex overflow-x-auto snap-x snap-mandatory gap-2.5 pb-2 studio-scroll sm:flex-wrap sm:overflow-visible sm:pb-0'
                  : 'grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5'
              }
            >
              {positions.map((grip, gIdx) => (
                <div
                  key={`${grip.fret}-${grip.mechLabel}-${grip.strings.join('.')}-${gIdx}`}
                  className={mobileVoicingLayout === 'deck' ? 'snap-center shrink-0 w-[268px] sm:w-auto' : undefined}
                >
                  <GripCard
                    grip={grip}
                    psg={psg}
                    chord={chord}
                    songKeyCenter={refKeyCenter}
                    markerStyle={markerStyle}
                    isSelected={
                      activeGripOverride?.fret === grip.fret &&
                      activeGripOverride?.mechLabel === grip.mechLabel &&
                      activeGripOverride?.strings.join(',') === grip.strings.join(',')
                    }
                    isPinned={pinnedGrips.some(p => gripIdentityKey(p) === gripIdentityKey(grip))}
                    onTogglePin={handleTogglePinGrip}
                    onSelectGrip={onSelectGrip}
                    onStampGripToTab={onStampGripToTab}
                    onStampGripToChart={onStampGripToChart}
                    onSendGripToProgression={onSendGripToProgression}
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ===========================================================================
  // 3. Scales Explorer Mode: 4 Distinct Pedagogical Sub-Views
  //    (1) 📦 5F Pockets ('pockets')
  //    (2) 🎶 2 & 3-Str Tracks ('harmonized')
  //    (3) 🎹 4-Str Harmonized ('bh4note')
  //    (4) 🗺 Full-Neck Map ('single')
  // ===========================================================================
  const effectiveBhScaleType =
    scaleView === 'bh4note' && fourStrEngine === 'bh6dim'
      ? resolveBarryHarrisScaleVariant(scaleType)
      : scaleType;
  const scale = new Scale(rootNote, effectiveBhScaleType);

  const scaleDegreeNumberMap: Record<string, string> = {
    R: '1',
    m2: 'b2',
    M2: '2',
    m3: 'b3',
    M3: '3',
    P4: '4',
    d5: 'b5',
    P5: '5',
    A5: '#5',
    M6: '6',
    d7: 'bb7',
    m7: 'b7',
    M7: '7'
  };

  // ===========================================================================
  // SUB-VIEW 3: 🎹 4-Str Harmonized ('bh4note') — Barry Harris 6th-Dim & Diatonic 7th
  //   (Primary String-Set, Engine Toggle, Step Scrubber & Transport are docked directly inside the Main Fretboard Cabinet)
  // ===========================================================================
  if (scaleView === 'bh4note') {
    const pathwayData =
      fourStrEngine === 'diatonic7th'
        ? buildDiatonic7th4NotePathway(new Scale(rootNote, scaleType), psg, bhStringGroup)
        : buildBarryHarris4NotePathway(scale, psg, bhStringGroup);
    const steps = pathwayData.steps || [];

    const pathwayMeta = pathwayData as { isDominant7Dim?: boolean; isMinor6Dim?: boolean };
    const systemBadgeLabel =
      fourStrEngine === 'diatonic7th'
        ? '7-Step Diatonic 7th Chords (Drop 2 / Close)'
        : pathwayMeta.isDominant7Dim
        ? '8-Step Barry Harris Dom7-Dim (I7 ↔ vii°7)'
        : pathwayMeta.isMinor6Dim
        ? '8-Step Barry Harris Minor 6th-Dim (Im6 ↔ vii°7)'
        : '8-Step Barry Harris Major 6th-Dim (I6 ↔ vii°7)';

    const headerTitle =
      fourStrEngine === 'diatonic7th'
        ? `${rootNote} ${getScaleDisplayName(scaleType)} — 7-Step Diatonic 7th Pathway`
        : `${scale.rootName} ${
            pathwayMeta.isDominant7Dim
              ? 'Dominant 7th Diminished'
              : pathwayMeta.isMinor6Dim
              ? 'Minor 6th Diminished'
              : 'Major 6th Diminished'
          } — 8-Step Pathway`;

    return (
      <div className="console-unit p-3.5 space-y-3" data-testid="bh-4note-harmonized-view">
        {/* Compact Collapsible Reference Drawer Header (Zero Duplicate Top-Level Dropdowns) */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 font-mono text-[11px] font-extrabold">
              {systemBadgeLabel}
            </span>
            <h2 className="text-sm font-console font-bold text-white">
              {headerTitle} · <span className="text-sky-300">{pathwayData.stringGroupLabel}</span>
            </h2>
          </div>

          <button
            type="button"
            data-testid="toggle-scale-reference-drawer-btn"
            onClick={() => setShowBhReferenceDrawer(prev => !prev)}
            className="min-h-[42px] sm:min-h-0 px-3 py-1 rounded-md bg-slate-950 hover:bg-slate-900 border border-sky-500/50 text-xs font-mono font-bold text-sky-300 cursor-pointer touch-manipulation"
          >
            {showBhReferenceDrawer
              ? '▴ Hide Tablature Grid & Voicing Cards'
              : `▼ Show Tablature Grid & Voicing Cards (${steps.length})`}
          </button>
        </div>

        {showBhReferenceDrawer && (
          <div className="space-y-4 pt-2 border-t border-slate-800">
            {/* Synchronized 7/8-Step Horizontal 10/12-String Tablature Pathway */}
            <div
              className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5"
              data-testid="bh-4note-pathway-staff"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
                <div className="text-xs font-bold text-sky-400">
                  {steps.length}-Chord Tablature Pathway ({pathwayData.stringGroupLabel})
                </div>
              </div>

              <div className="studio-scroll overflow-x-auto rounded border border-slate-800 bg-slate-900/90 p-2 font-mono text-[11px] tabular-nums">
                <div className="min-w-[640px]">
                  <div className="flex items-center border-b border-slate-800 pb-1.5 mb-1 text-[10px] font-bold">
                    <div className="pathway-sticky-str-col w-14 sm:w-20 shrink-0 text-sky-400 bg-slate-900 pr-1 border-r border-slate-800">
                      Step
                    </div>
                    {steps.map((st: any, idx: number) => {
                      const isDim = st.harmonyFamily === 'dim7';
                      return (
                        <div
                          key={idx}
                          onClick={() => onSelectGrip(st.gripCandidate)}
                          className="flex-1 min-w-[74px] text-center cursor-pointer hover:bg-slate-800/70 rounded py-0.5 px-1"
                          title={`Step ${st.stepNum}: ${st.chordSymbol} (${st.inversionLabel}) @ Fret ${st.fret} (${st.mechLabel})`}
                        >
                          <div className="flex items-center justify-center gap-1">
                            <span
                              className={`px-1.5 py-0.2 rounded text-[10px] font-extrabold ${
                                isDim ? 'dim-passing' : 'bg-emerald-600 text-white'
                              }`}
                            >
                              {st.scaleDegreeLabel}
                            </span>
                            <span className="text-white font-extrabold">{st.chordSymbol.split(' ')[0]}</span>
                          </div>
                          <div className="text-[9.5px] text-amber-300 mt-0.5">
                            Fret {st.fret} · {st.mechLabel}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {Array.from({ length: psg.notes.length }, (_, s) => (
                    <div key={s} className="flex items-center border-b border-slate-800/40 last:border-b-0">
                      <div
                        className="pathway-sticky-str-col w-14 sm:w-20 shrink-0 text-[10px] font-bold text-slate-300 bg-slate-900 pr-1 border-r border-slate-800"
                        title={`String ${s + 1} (Open: ${psg.notes[s]})`}
                      >
                        S{s + 1} <span className="hidden sm:inline text-slate-500">{psg.notes[s]}</span>
                      </div>
                      {steps.map((st: any, idx: number) => {
                        const hitCell = st.cellNotes.find((c: any) => c.sIdx === s);
                        if (hitCell && hitCell.data?.note) {
                          const pulling = (st.mechList || []).filter((m: string) => psg.pedals[m]?.[s]);
                          const pullSuffix = pulling.length
                            ? `(${pulling.map((m: string) => m.replace('_Half', '½').replace('_Full', '')).join('+')})`
                            : '';
                          const roleCss = `${hitCell.role} ${String(hitCell.role).includes('°') ? 'dim-passing' : ''}`;
                          return (
                            <div
                              key={idx}
                              onClick={() => onSelectGrip(st.gripCandidate)}
                              className="flex-1 min-w-[74px] text-center cursor-pointer py-0.5"
                              title={`String ${s + 1}, Fret ${st.fret}${pullSuffix}: ${hitCell.data.note.getNameWithOctave()} (${hitCell.role})`}
                            >
                              <span className={`px-1.5 py-0.5 rounded font-extrabold text-[10px] ${roleCss}`}>
                                {st.fret}{pullSuffix}
                              </span>
                            </div>
                          );
                        }
                        return (
                          <div key={idx} className="flex-1 min-w-[74px] text-center text-slate-700 py-0.5">
                            ────
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Interactive Degree Voicing Cards (Uniform 22px Single-Column Fingerboard Slices) */}
            <div className="space-y-2.5 pt-1" data-testid="bh-8-degree-cards-grid">
              <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400 font-mono">
                {steps.length}-Degree Harmonized Voicing Cards · Full Fingerboard Slices
              </h3>
              <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-3 items-start">
                {steps.map((st: any) => {
                  const isDim = st.harmonyFamily === 'dim7';
                  return (
                    <div
                      key={st.stepNum}
                      data-testid={`bh-degree-card-${st.stepNum}`}
                      className={`p-2.5 rounded-xl border space-y-1.5 flex flex-col w-full sm:w-[214px] ${
                        isDim
                          ? 'bg-indigo-950/25 border-amber-400/50'
                          : 'bg-slate-950/95 border-emerald-500/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 font-mono text-[11px] px-0.5">
                        <span
                          className={`px-1.5 py-0.5 rounded font-extrabold text-[10px] ${
                            isDim ? 'dim-passing' : 'bg-emerald-600 text-white'
                          }`}
                        >
                          #{st.stepNum} · Deg {st.scaleDegreeLabel}
                        </span>
                        <div className="flex items-center gap-1 min-w-0">
                          <span className="text-[10px] font-bold text-slate-300 truncate">
                            {st.inversionLabel}
                          </span>
                          <button
                            type="button"
                            onClick={e => {
                              e.stopPropagation();
                              onSelectGrip(st.gripCandidate);
                              document.getElementById('fretboardTable')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                            }}
                            className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-sky-600 text-sky-300 hover:text-white border border-slate-700 text-[9px] font-bold cursor-pointer shrink-0"
                            title="Spotlight this voicing on the main fingerboard and scroll to neck"
                          >
                            ↑ Neck
                          </button>
                        </div>
                      </div>

                      <GripCard
                        grip={st.gripCandidate}
                        psg={psg}
                        markerStyle={markerStyle}
                        isSlimNeck={true}
                        customTitle={`${st.chordSymbol.split(' ')[0]} (${st.degreeNoteName})`}
                        isSelected={
                          activeGripOverride?.fret === st.gripCandidate.fret &&
                          activeGripOverride?.mechLabel === st.gripCandidate.mechLabel &&
                          activeGripOverride?.strings.join(',') === st.gripCandidate.strings.join(',')
                        }
                        onSelectGrip={onSelectGrip}
                        onStampGripToTab={onStampGripToTab}
                        onStampGripToChart={onStampGripToChart}
                        onSendGripToProgression={onSendGripToProgression}
                      />

                      <div
                        className="px-1.5 py-1 rounded luthier-well text-[10px] font-mono text-amber-300 leading-snug"
                        title={st.borrowPivotHint}
                      >
                        {st.borrowPivotHint}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ===========================================================================
  // SUB-VIEW 2: 🎶 2 & 3-Str Tracks ('harmonized') — Interactive Dyad & Triad Pathways
  //   (Primary String-Set, Step Scrubber & Transport are docked directly inside the Main Fretboard Cabinet)
  // ===========================================================================
  if (scaleView === 'harmonized') {
    const harmData = findHarmonizedScaleTracks(scale, psg, harmonizedStrings);
    const tracks = harmData.degreeTracks || [];
    const pathways = harmData.pathways || [];
    const sisterInfo = harmData.sisterInfo;

    return (
      <div className="console-unit p-3.5 space-y-3" data-testid="harmonized-scale-tracks-view">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            className="text-sm font-console font-bold text-white"
            title={`Harmonized dyad and triad scale pathways for ${scale.rootName} ${getScaleDisplayName(scale.type)}`}
          >
            {scale.rootName} {getScaleDisplayName(scale.type)} · 2 &amp; 3-String Harmonized Tracks
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            {sisterInfo && (
              <button
                type="button"
                data-testid="toggle-sister-pairs-guide-btn"
                onClick={() => setShowSisterGuide(prev => !prev)}
                className="luthier-btn min-h-[42px] sm:min-h-0 px-2.5 py-1 text-xs font-semibold text-amber-300 touch-manipulation"
              >
                Sister Pairs &amp; Pivot Guide {showSisterGuide ? '▴' : '▾'}
              </button>
            )}

            <button
              type="button"
              data-testid="toggle-scale-reference-drawer-btn"
              onClick={() => setShowHarmReferenceDrawer(prev => !prev)}
              className="min-h-[42px] sm:min-h-0 px-3 py-1 rounded-md bg-slate-950 hover:bg-slate-900 border border-sky-500/50 text-xs font-mono font-bold text-sky-300 cursor-pointer touch-manipulation"
            >
              {showHarmReferenceDrawer
                ? '▴ Hide Tablature Grid & Voicing Cards'
                : `▼ Show Tablature Grid & Voicing Cards (${tracks.length})`}
            </button>
          </div>
        </div>

        {sisterInfo && showSisterGuide && (
          <div
            className="p-3.5 rounded-lg bg-slate-950 border border-amber-500/30 space-y-1.5 text-xs"
            title="Pedal steel sister-pair relationship: shows how this string pair connects to inverted or octave-doubled string pairs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-amber-300">{sisterInfo.title}</span>
              <span className="font-mono text-amber-200/90">
                Sister Pairs: {sisterInfo.sisters}
              </span>
            </div>
            <p className="text-slate-300 leading-relaxed">{sisterInfo.tip}</p>
          </div>
        )}

        {showHarmReferenceDrawer && (
          <div className="space-y-4 pt-2 border-t border-slate-800">
            {pathways.map(pw => (
              <HarmonizedPathwayStaff
                key={pw.id}
                pathway={pw}
                scaleObj={scale}
                psg={psg}
                onSelectGrip={onSelectGrip}
                onStampGripToTab={onStampGripToTab}
                onStampScaleRunToTab={onStampScaleRunToTab}
                onStampGripToChart={onStampGripToChart}
                onPlayHarmonizedPathway={onPlayHarmonizedPathway}
              />
            ))}

            {tracks.length > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-slate-800">
                <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400">
                  Scale Degree Breakdown &amp; Same-Pitch Pivots — Slim-Neck Vertical Slices ({tracks.length} Degrees)
                </h3>
                <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-3 items-start">
                  {tracks.map(tr => {
                    const b = tr.best;
                    const stringsArr = Array(psg.notes.length).fill(0);
                    b.cellNotes.forEach((c: any) => {
                      stringsArr[c.sIdx] = scale.contains(c.data) || 'R';
                    });
                    const tempPsg = psg.getCopy();
                    const act: Record<string, boolean> = {};
                    (b.mechList || []).forEach((m: string) => { act[m] = true; });
                    tempPsg.applyActuatedState(act);
                    const degreeGrip: GripCandidate = {
                      fret: b.fret,
                      isSlant: false,
                      mechList: b.mechList || [],
                      mechLabel: b.mechLabel || 'Open',
                      strings: stringsArr,
                      stringFrets: stringsArr.map(r => (r ? b.fret : null)),
                      bassStringIdx: b.cellNotes[b.cellNotes.length - 1]?.sIdx ?? 0,
                      notesData: tempPsg.getNotesAt(b.fret)
                    };
                    const degRoleCss = `${tr.degreeRole} ${String(tr.degreeRole).includes('°') ? 'dim-passing' : ''}`;
                    return (
                      <div
                        key={tr.degreeIdx}
                        data-testid={`scale-degree-card-${tr.degreeIdx + 1}`}
                        data-degree-num={tr.degreeIdx + 1}
                        data-degree-roman={tr.degreeRoman}
                        data-chord-symbol={tr.degreeNoteName}
                        data-chord-root={tr.degreeNoteName}
                        data-fret={degreeGrip.fret}
                        data-mech-label={degreeGrip.mechLabel}
                        className="scale-degree-card diatonic-degree-pill p-2 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5 flex flex-col w-full sm:w-auto"
                      >
                        <div className="flex items-center justify-between gap-2 font-mono text-[11px] px-1 tabular-nums">
                          <span className={`px-1.5 py-0.5 rounded font-bold ${degRoleCss}`}>
                            {tr.degreeRoman} ({tr.degreeNoteName})
                          </span>
                          <div className="flex items-center gap-1 min-w-0">
                            {b.altPivotText && (
                              <span
                                className="text-[10px] font-mono text-emerald-400 truncate max-w-[140px]"
                                title={b.altPivotText}
                              >
                                {b.altPivotText}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                onSelectGrip(degreeGrip);
                                document.getElementById('fretboardTable')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                              }}
                              className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-sky-600 text-sky-300 hover:text-white border border-slate-700 text-[9px] font-bold cursor-pointer shrink-0"
                              title="Spotlight this harmonized dyad/triad on the main fingerboard and scroll to neck"
                            >
                              ↑ Neck
                            </button>
                          </div>
                        </div>
                        <GripCard
                          grip={degreeGrip}
                          psg={psg}
                          markerStyle={markerStyle}
                          isSlimNeck={true}
                          customTitle={`${tr.degreeRoman} (${tr.degreeNoteName})`}
                          isSelected={
                            activeGripOverride?.fret === degreeGrip.fret &&
                            activeGripOverride?.mechLabel === degreeGrip.mechLabel &&
                            activeGripOverride?.strings.join(',') === degreeGrip.strings.join(',')
                          }
                          onSelectGrip={onSelectGrip}
                          onStampGripToTab={onStampGripToTab}
                          onStampGripToChart={onStampGripToChart}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  // ===========================================================================
  // SUB-VIEW 4: 🗺 Full-Neck Map ('single') — Full-Neck Mastery Workbench
  //   (Skeleton & Degree Filters + Diagonal Express Run Overlays are docked directly inside the Main Fretboard Cabinet)
  // ===========================================================================
  if (scaleView === 'single' || scaleView === 'runs') {
    const diagonalPathways = buildFullNeckDiagonalPathways(scale, psg, 'two_octave');
    const diatonicFamily = buildScaleDiatonicChordFamily(scale);
    const isRunsDrawerOpen = scaleView === 'runs' ? true : showRunsReferenceDrawer;

    return (
      <div className="luthier-surface p-3.5 space-y-3.5" data-testid="full-neck-map-workbench">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-semibold" style={{ color: 'var(--pg-text-main)' }}>
            {scale.rootName} {getScaleDisplayName(scale.type)} ·{' '}
            {scaleView === 'runs' ? 'Connected Scale Runs & Diagonal Pathways' : 'Native Diatonic Chord Family'}
          </h2>
          <button
            type="button"
            data-testid="toggle-scale-reference-drawer-btn"
            onClick={() => setShowRunsReferenceDrawer(prev => !prev)}
            className="min-h-[42px] sm:min-h-0 px-3 py-1 rounded-md bg-slate-950 hover:bg-slate-900 border border-sky-500/50 text-xs font-mono font-bold text-sky-300 cursor-pointer touch-manipulation"
          >
            {isRunsDrawerOpen
              ? '▴ Hide Diagonal Run Tablature Grids'
              : `▼ Show Diagonal Run Tablature Grids (${diagonalPathways.length})`}
          </button>
        </div>

        {/* Native Diatonic Chord Family & Parent Scale Reference Strip */}
        {diatonicFamily.length > 0 && (
          <div
            className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2"
            data-testid="full-neck-diatonic-chord-family-module"
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 font-mono">
              {diatonicFamily.map(item => (
                <div
                  key={item.degreeNumber}
                  data-testid={`diatonic-family-card-${item.degreeNumber}`}
                  data-degree-num={item.degreeNumber}
                  data-degree-roman={item.romanLabel}
                  data-chord-symbol={item.chordSymbol}
                  data-chord-root={item.rootName}
                  data-chord-type={item.chordType}
                  onClick={() => {
                    const ch = new Chord(item.rootName, item.chordType, 'any');
                    const foundGrips = findChordPositions(ch, psg, false, 'all', false, 1, mutedStrings);
                    if (foundGrips[0]) {
                      onSelectGrip(foundGrips[0]);
                    }
                  }}
                  className="scale-degree-card diatonic-degree-pill p-2.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-sky-500/60 cursor-pointer flex flex-col justify-between gap-2 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="px-1.5 py-0.2 rounded bg-sky-500/20 border border-sky-400/50 text-sky-300 text-[10px] font-extrabold">
                        {item.romanLabel}
                      </span>
                      <span className="text-[10px] text-amber-300 font-bold">
                        {item.seventhSymbol}
                      </span>
                    </div>
                    <div className="text-sm font-console font-extrabold text-white mt-1">
                      {item.chordSymbol}
                    </div>
                  </div>
                  {onSelectRootAndQuality && (
                    <button
                      type="button"
                      data-testid={`open-diatonic-chord-btn-${item.degreeNumber}`}
                      onClick={e => {
                        e.stopPropagation();
                        onSelectRootAndQuality(item.rootName, item.chordType, true);
                      }}
                      className="min-h-[36px] w-full px-1.5 py-1 rounded bg-slate-950 hover:bg-sky-600 text-sky-300 hover:text-white border border-slate-700 text-[9.5px] font-bold transition-colors cursor-pointer touch-manipulation"
                      title={`Open ${item.chordSymbol} in Chord Explorer`}
                    >
                      Chord Explorer ➔
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Collapsible Printable Diagonal Run Tablature Grids */}
        {isRunsDrawerOpen && (
          <div
            className="space-y-3 pt-2 border-t border-slate-800"
            data-testid="full-neck-diagonal-pathways-module"
          >
            {diagonalPathways.map(dp => (
              <div
                key={dp.id}
                data-testid={`diagonal-pathway-card-${dp.id}`}
                className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <div>
                    <div className="text-xs font-bold text-sky-400">{dp.name}</div>
                    <p className="text-[11px] text-slate-400">{dp.subtitle}</p>
                  </div>
                </div>

                <div className="studio-scroll overflow-x-auto rounded border border-slate-800 bg-slate-900/90 p-2 font-mono text-[10.5px] tabular-nums">
                  <div className="min-w-[560px]">
                    <div className="flex items-center border-b border-slate-800 pb-1 mb-1 text-[9.5px] font-bold text-amber-300">
                      <div className="pathway-sticky-str-col w-14 shrink-0 text-sky-400 bg-slate-900 pr-1 border-r border-slate-800">
                        Note
                      </div>
                      {dp.steps.map((st, idx) => (
                        <div key={idx} className="flex-1 min-w-[44px] text-center">
                          <span className="text-white">{st.noteName}</span>{' '}
                          <span className="text-slate-400">({scaleDegreeNumberMap[st.role] || st.role})</span>
                        </div>
                      ))}
                    </div>
                    {Array.from({ length: psg.notes.length }, (_, s) => (
                      <div key={s} className="flex items-center border-b border-slate-800/40 last:border-b-0">
                        <div className="pathway-sticky-str-col w-14 shrink-0 text-[10px] font-bold text-slate-400 bg-slate-900 pr-1 border-r border-slate-800">
                          S{s + 1}
                        </div>
                        {dp.steps.map((st, idx) => {
                          if (st.sIdx === s) {
                            const roleCss = `${st.role} ${String(st.role).includes('°') ? 'dim-passing' : ''}`;
                            const pullTag = st.mechList.length > 0 ? `(${st.mechLabel})` : '';
                            return (
                              <div
                                key={idx}
                                onClick={() => {
                                  const stringsArr = Array(psg.notes.length).fill(0);
                                  stringsArr[st.sIdx] = st.role || 'R';
                                  const tempPsg = psg.getCopy();
                                  const act: Record<string, boolean> = {};
                                  (st.mechList || []).forEach(m => { act[m] = true; });
                                  tempPsg.applyActuatedState(act);
                                  onSelectGrip({
                                    fret: st.fret,
                                    isSlant: false,
                                    mechList: st.mechList,
                                    mechLabel: st.mechLabel,
                                    strings: stringsArr,
                                    stringFrets: stringsArr.map(r => (r ? st.fret : null)),
                                    bassStringIdx: st.sIdx,
                                    notesData: tempPsg.getNotesAt(st.fret)
                                  });
                                }}
                                className="flex-1 min-w-[44px] text-center py-0.5 cursor-pointer"
                              >
                                <span className={`px-1 py-0.2 rounded font-extrabold text-[10px] ${roleCss}`}>
                                  {st.fret}{pullTag}
                                </span>
                              </div>
                            );
                          }
                          return (
                            <div key={idx} className="flex-1 min-w-[44px] text-center text-slate-700 py-0.5">
                              ───
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  // ===========================================================================
  // SUB-VIEW 1: Stationary Pockets ('pockets') — Dynamic Pedals-In-Place + 5-Fret Boxes
  // ===========================================================================
  const allPockets = findScalePockets(scale, psg, mutedStrings, false, fbMaxFret);
  const allDynamicPockets = findDynamicStationaryScalePockets({
    scale,
    psg,
    mutedStrings,
    maxFret: fbMaxFret
  });
  const engagedMechKeys = Object.keys(psg.actuated).filter(k => psg.actuated[k]);

  const filteredDynamicPockets = allDynamicPockets.filter(dpk => {
    if (pocketZoneFilter === 'low' && dpk.anchorFret > 5) return false;
    if (pocketZoneFilter === 'mid' && (dpk.anchorFret < 4 || dpk.anchorFret > 10)) return false;
    if (pocketZoneFilter === 'octave' && dpk.anchorFret < 9) return false;
    return true;
  });

  const filteredPockets = allPockets
    .filter(pk => {
      if (pocketMechFilter === 'open' && pk.mechList.length > 0) return false;
      if (pocketMechFilter === 'single' && pk.mechList.length > 1) return false;
      if (pocketMechFilter === 'active') {
        if (engagedMechKeys.length === 0) {
          if (pk.mechList.length > 0) return false;
        } else {
          const matchesActive =
            pk.mechList.length === engagedMechKeys.length &&
            pk.mechList.every(m => engagedMechKeys.includes(m));
          if (!matchesActive) return false;
        }
      }
      if (pocketZoneFilter === 'low' && pk.centerFret > 5) return false;
      if (pocketZoneFilter === 'mid' && (pk.centerFret < 4 || pk.centerFret > 10)) return false;
      if (pocketZoneFilter === 'octave' && pk.centerFret < 9) return false;
      return true;
    })
    .slice()
    .sort((a, b) => {
      if (pocketSortBy === 'fret') {
        return a.centerFret - b.centerFret || a.mechList.length - b.mechList.length;
      }
      if (pocketSortBy === 'pulls') {
        return a.mechList.length - b.mechList.length || a.centerFret - b.centerFret;
      }
      return (b.score || 0) - (a.score || 0) || a.centerFret - b.centerFret;
    });

  const visibleDynamicCount = pocketViewMode === 'static' ? 0 : filteredDynamicPockets.length;
  const visibleStaticCount = pocketViewMode === 'dynamic' ? 0 : filteredPockets.length;
  const totalVisiblePocketCount = visibleDynamicCount + visibleStaticCount;

  const hasActivePocketFilter =
    pocketMechFilter !== 'all' || pocketZoneFilter !== 'all' || pocketSortBy !== 'score';

  const buildPocketScaleRunGrips = (pk: any): { grip: GripCandidate; label: string }[] => {
    const tempPsg = psg.getCopy();
    const act: Record<string, boolean> = {};
    (pk.mechList || []).forEach((m: string) => { act[m] = true; });
    tempPsg.applyActuatedState(act);

    const hits: { midi: number; sIdx: number; fret: number; role: string; noteName: string }[] = [];
    const seenMidi = new Set<number>();
    pk.validFrets.forEach((f: number) => {
      const notesAtF = tempPsg.getNotesAt(f);
      for (let s = tempPsg.notes.length - 1; s >= 0; s--) {
        const d = notesAtF[s];
        const role = pk.matrix[f]?.[s];
        if (role && d?.note && !seenMidi.has(d.note.num)) {
          seenMidi.add(d.note.num);
          hits.push({
            midi: d.note.num,
            sIdx: s,
            fret: f,
            role: String(role),
            noteName: d.note.getName()
          });
        }
      }
    });
    hits.sort((a, b) => a.midi - b.midi);
    return hits.slice(0, 8).map(h => {
      const stringsArr = Array(psg.notes.length).fill(0);
      stringsArr[h.sIdx] = h.role;
      const g: GripCandidate = {
        fret: h.fret,
        isSlant: false,
        mechList: pk.mechList || [],
        mechLabel: pk.mechLabel || 'Open',
        strings: stringsArr,
        stringFrets: stringsArr.map(r => (r ? h.fret : null)),
        bassStringIdx: h.sIdx,
        notesData: tempPsg.getNotesAt(h.fret)
      };
      return { grip: g, label: `${h.noteName} (${scaleDegreeNumberMap[h.role] || h.role})` };
    });
  };

  return (
    <div className="luthier-surface p-4 space-y-3" data-testid="scale-pockets-workbench">
      {/* Header + Collapsible Pocket Filter Bar */}
      <div className="flex flex-col gap-2.5 pb-2.5 border-b" style={{ borderColor: 'var(--pg-border)' }}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <h2
              className="font-display text-lg font-semibold"
              style={{ color: 'var(--pg-text-main)' }}
              data-testid="scale-pockets-header-title"
              title={`Stationary scale pockets for ${scale.rootName} ${getScaleDisplayName(scale.type)}`}
            >
              {scale.rootName} {getScaleDisplayName(scale.type)} · {totalVisiblePocketCount} Pockets
            </h2>
            {(filteredPockets.length !== allPockets.length || pocketViewMode !== 'all') && (
              <span className="text-xs font-mono tabular-nums" style={{ color: 'var(--pg-text-muted)' }}>
                ({visibleDynamicCount} dynamic · {visibleStaticCount} static)
              </span>
            )}
            <div className="inline-flex items-center gap-1 flex-wrap ml-1" role="group" aria-label="Scale Degrees">
              {buildScaleDiatonicChordFamily(scale).map(item => {
                const isDegSpotAct =
                  activeDegreeSpotlightNum === item.degreeNumber &&
                  scaleSpotlightRoles !== null &&
                  scaleSpotlightRoles.size > 0;
                return (
                  <button
                    key={`${item.rootName}-${item.degreeNumber}-${item.chordType}`}
                    type="button"
                    data-testid={`scale-header-degree-pill-${item.degreeNumber}`}
                    data-degree-num={item.degreeNumber}
                    data-degree-roman={item.romanLabel}
                    data-chord-symbol={item.chordSymbol}
                    data-chord-root={item.rootName}
                    data-chord-type={item.chordType}
                    aria-pressed={isDegSpotAct}
                    onClick={() => {
                      soundEngine.init();
                      const ch = new Chord(item.rootName, item.chordType, 'any');
                      ch.tones.forEach((t, tIdx) => {
                        soundEngine.playNote(new Note(t.note.num + 12), {
                          delay: tIdx * 0.035,
                          duration: 0.72
                        });
                      });
                      if (onScaleSpotlightRolesChange) {
                        if (isDegSpotAct) {
                          setActiveDegreeSpotlightNum(null);
                          onScaleSpotlightRolesChange(null);
                        } else {
                          const roleSet = new Set<string>();
                          ch.tones.forEach(t => {
                            const r = scale.contains(t.note);
                            if (r && typeof r === 'string') roleSet.add(r);
                          });
                          setActiveDegreeSpotlightNum(item.degreeNumber);
                          onScaleSpotlightRolesChange(roleSet.size > 0 ? roleSet : null);
                        }
                      }
                    }}
                    title={`Scale Degree ${item.romanLabel} (${item.chordSymbol}) — Click to audition & spotlight its chord tones on the neck`}
                    className={`scale-degree-card diatonic-degree-pill px-2 py-0.5 rounded-md border text-[10.5px] font-mono font-semibold cursor-pointer transition-colors ${
                      isDegSpotAct
                        ? 'bg-amber-500 text-slate-950 border-amber-300 font-extrabold shadow-xs'
                        : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] hover:border-[var(--pg-border-bright)] text-sky-300'
                    }`}
                  >
                    {item.romanLabel} · {item.chordSymbol}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap font-mono text-xs">
            <div
              className="inline-flex items-center rounded-lg luthier-well p-0.5 text-[11px]"
              role="group"
              aria-label="Pocket View Style"
              data-testid="pocket-style-mode-group"
            >
              {[
                { id: 'all', label: 'All Pockets' },
                { id: 'dynamic', label: '⚡ Pedals-In-Place' },
                { id: 'static', label: '5-Fret Boxes' }
              ].map(m => (
                <button
                  key={m.id}
                  type="button"
                  data-testid={`pocket-style-${m.id}-btn`}
                  onClick={() => setPocketViewMode(m.id as 'all' | 'dynamic' | 'static')}
                  className={`px-2 py-0.5 rounded font-bold cursor-pointer transition-colors ${
                    pocketViewMode === m.id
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
              data-testid="toggle-pocket-filters-drawer-btn"
              onClick={() => setShowPocketFiltersDrawer(prev => !prev)}
              className={`luthier-btn min-h-[42px] sm:min-h-0 px-2.5 py-1 text-[11px] font-semibold touch-manipulation ${
                showPocketFiltersDrawer || hasActivePocketFilter
                  ? 'border-[var(--pg-accent-amber)] text-amber-300'
                  : ''
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filter Pockets ({filteredPockets.length}) {showPocketFiltersDrawer ? '▴' : '▾'}</span>
            </button>

            {!showPocketFiltersDrawer && pocketMechFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setPocketMechFilter('all')}
                className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[10.5px] font-bold cursor-pointer"
              >
                Mech: {pocketMechFilter} ×
              </button>
            )}
            {!showPocketFiltersDrawer && pocketZoneFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setPocketZoneFilter('all')}
                className="px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/50 text-sky-200 text-[10.5px] font-bold cursor-pointer"
              >
                Zone: {pocketZoneFilter} ×
              </button>
            )}
            {hasActivePocketFilter && (
              <button
                type="button"
                onClick={() => {
                  setPocketMechFilter('all');
                  setPocketZoneFilter('all');
                  setPocketSortBy('score');
                }}
                className="px-2.5 py-1 rounded-md bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/60 text-[11px] font-extrabold text-rose-200 cursor-pointer"
              >
                ✕ Reset
              </button>
            )}
          </div>
        </div>

        {/* Collapsible Pocket Filter Matrix */}
        {showPocketFiltersDrawer && (
          <div
            className="flex flex-wrap items-center gap-2 pt-1 font-mono text-xs"
            data-testid="pocket-filters-drawer"
          >
            {/* Mechanics */}
            <div className="inline-flex items-center p-1 rounded-lg bg-slate-950 border border-slate-800">
              <span className="px-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-400 select-none">
                Mechanics:
              </span>
              {[
                { id: 'all', label: 'All' },
                { id: 'open', label: 'Open Only' },
                { id: 'single', label: 'Single Pull' },
                { id: 'active', label: 'Active Pedals' }
              ].map(m => (
                <button
                  key={m.id}
                  type="button"
                  data-testid={`pocket-mech-filter-${m.id}`}
                  onClick={() => setPocketMechFilter(m.id as any)}
                  className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                    pocketMechFilter === m.id
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Neck Zone */}
            <div className="inline-flex items-center p-1 rounded-lg bg-slate-950 border border-slate-800">
              <span className="px-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-400 select-none">
                Neck Zone:
              </span>
              {[
                { id: 'all', label: 'All' },
                { id: 'low', label: 'Low (0–5)' },
                { id: 'mid', label: 'Mid (4–10)' },
                { id: 'octave', label: 'Octave+ (9–16)' }
              ].map(z => (
                <button
                  key={z.id}
                  type="button"
                  data-testid={`pocket-zone-filter-${z.id}`}
                  onClick={() => setPocketZoneFilter(z.id as any)}
                  className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                    pocketZoneFilter === z.id
                      ? 'bg-sky-600 text-white font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {z.label}
                </button>
              ))}
            </div>

            {/* Sort By */}
            <div className="inline-flex items-center p-1 rounded-lg bg-slate-950 border border-slate-800">
              <span className="px-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400 select-none">
                Sort By:
              </span>
              {[
                { id: 'score', label: 'Ergonomic Score' },
                { id: 'fret', label: 'Lowest Fret' },
                { id: 'pulls', label: 'Minimal Pulls' }
              ].map(s => (
                <button
                  key={s.id}
                  type="button"
                  data-testid={`pocket-sort-${s.id}`}
                  onClick={() => setPocketSortBy(s.id as any)}
                  className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                    pocketSortBy === s.id
                      ? 'bg-emerald-600 text-white font-bold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {totalVisiblePocketCount === 0 ? (
        <div className="p-6 text-center rounded-lg bg-slate-950/60 border border-slate-800 space-y-2">
          <p className="text-xs text-slate-400">
            No stationary pockets match the current filter combination.
          </p>
          <button
            type="button"
            onClick={() => {
              setPocketViewMode('all');
              setPocketMechFilter('all');
              setPocketZoneFilter('all');
              setPocketSortBy('score');
            }}
            className="px-3 py-1.5 rounded-md bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white cursor-pointer"
          >
            Reset Pocket Filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Dynamic "Pedals-In-Place" Stationary Anchor Pockets (3-Fret Bar-Anchor Boxes) */}
          {pocketViewMode !== 'static' && filteredDynamicPockets.length > 0 && (
            <div className="space-y-2" data-testid="dynamic-pedals-in-place-section">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span className="font-bold text-amber-300 uppercase tracking-wider text-[11px]">
                  ⚡ Pedals-In-Place Anchor Boxes (±1 Fret + Pedals/Levers)
                </span>
                <span className="text-[10.5px] text-slate-400">
                  Keep bar anchored &amp; pull pedals/levers inside the pocket — ghost hints light up on the neck!
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {filteredDynamicPockets.map(dpk => {
                  const suitInfo = SUIT_INLAY_MAP[dpk.anchorFret];
                  const minF = dpk.validFrets[0];
                  const maxF = dpk.validFrets[dpk.validFrets.length - 1];
                  const isSpot =
                    highlightedPocketFrets.length > 0 &&
                    highlightedPocketFrets[0] === minF &&
                    highlightedPocketFrets[highlightedPocketFrets.length - 1] === maxF &&
                    highlightedFret === dpk.anchorFret;
                  const openPsg = psg.getCopy();
                  openPsg.applyActuatedState({});

                  return (
                    <div
                      key={`dyn-${dpk.anchorFret}`}
                      role="button"
                      tabIndex={0}
                      data-testid={`dynamic-pocket-card-f${dpk.anchorFret}`}
                      onClick={() => onSelectScalePocket(dpk.anchorFret, dpk.validFrets, [], scale)}
                      onKeyDown={e => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectScalePocket(dpk.anchorFret, dpk.validFrets, [], scale);
                        }
                      }}
                      className={`p-2 rounded-lg border cursor-pointer space-y-1.5 transition-colors ${
                        isSpot
                          ? 'bg-amber-950/30 border-amber-400 ring-1 ring-amber-400/50'
                          : 'bg-slate-950 border-slate-800 hover:border-amber-400/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 font-mono text-[11px] tabular-nums">
                        <span className="font-bold text-amber-300 truncate">
                          ⚡ Anchor Fr {dpk.anchorFret} (Fr {minF}–{maxF}){' '}
                          {suitInfo ? (
                            <span className={suitInfo.color}>
                              {markerStyle === 'dots' ? suitInfo.dotSymbol : suitInfo.symbol}
                            </span>
                          ) : null}
                        </span>
                        <span className="text-[10px] font-bold text-cyan-300 truncate max-w-[140px]">
                          Open + {dpk.mechsUsed.slice(0, 3).join(' · ')}
                        </span>
                      </div>

                      <table
                        className="pocket-fretboard-chunk is-slim-neck w-full border-collapse select-none font-mono text-[9.5px] tabular-nums"
                        style={{ tableLayout: 'fixed', width: '100%' }}
                      >
                        <colgroup>
                          <col style={{ width: '34px' }} />
                          {dpk.validFrets.map(f => (
                            <col key={f} style={{ width: 'calc((100% - 34px) / 3)' }} />
                          ))}
                        </colgroup>
                        <thead>
                          <tr className="bg-slate-950/95 border-b border-slate-700/80 text-[9px] font-mono">
                            <th className="py-0.5 px-1 text-left text-sky-400 font-bold border-r border-slate-700/80">
                              Str
                            </th>
                            {dpk.validFrets.map(f => (
                              <th
                                key={f}
                                className={`py-0.5 px-0.5 text-center font-bold border-r border-slate-800 last:border-r-0 ${
                                  f === dpk.anchorFret
                                    ? 'bg-amber-500/20 text-amber-300 border-t-2 border-t-amber-400 font-extrabold'
                                    : 'text-slate-300'
                                }`}
                              >
                                Fr {f}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {Array.from({ length: psg.notes.length }, (_, s) => {
                            const isMuted = mutedStrings.has(s);
                            return (
                              <tr
                                key={s}
                                className={`h-[17px] border-b border-slate-800/35 last:border-b-0 ${
                                  isMuted ? 'opacity-25' : ''
                                }`}
                              >
                                <th className="px-1 py-0 text-left font-mono text-[8.5px] font-bold text-slate-300 bg-slate-950/90 border-r border-slate-700/80 leading-none">
                                  S{s + 1}
                                </th>
                                {dpk.validFrets.map(f => {
                                  const role = dpk.openCellRoles[f]?.[s];
                                  const pullHint = dpk.pullCellHints[f]?.[s]?.[0];
                                  const cellD = openPsg.getNoteAt(s, f);
                                  const nName = cellD?.note ? scale.spellNote(cellD.note) : '';
                                  const degStr = role
                                    ? scaleDegreeNumberMap[String(role)] || String(role)
                                    : '';
                                  const isRoleActive =
                                    !scaleSpotlightRoles ||
                                    scaleSpotlightRoles.size === 0 ||
                                    (role && scaleSpotlightRoles.has(String(role)));
                                  const tierCss = role
                                    ? isStructuralScaleRole(String(role))
                                      ? 'scale-structural-tone'
                                      : 'scale-passing-tone'
                                    : '';
                                  return (
                                    <td
                                      key={f}
                                      className={`pocket-fret-cell relative h-[17px] p-0 text-center align-middle border-r border-slate-700/45 ${
                                        f === dpk.anchorFret ? 'bg-amber-500/[0.06]' : ''
                                      }`}
                                    >
                                      {role ? (
                                        <span
                                          className={`note-pill relative z-10 inline-flex items-center justify-center px-1 py-0 rounded-[3px] text-[8px] font-mono font-extrabold leading-[13px] ${role} ${tierCss} ${
                                            isRoleActive ? '' : 'opacity-25'
                                          }`}
                                        >
                                          {fbView === 'note'
                                            ? nName
                                            : fbView === 'interval'
                                            ? degStr
                                            : `${nName}·${degStr}`}
                                        </span>
                                      ) : pullHint ? (
                                        <span
                                          className="scale-ghost-pull-pill relative z-10 inline-flex items-center justify-center px-1 py-0 rounded-[3px] text-[7.5px] font-mono font-extrabold leading-[13px]"
                                          title={`Press ${pullHint.mechLabel} -> ${pullHint.targetNoteName} (${pullHint.targetRole})`}
                                        >
                                          {pullHint.delta > 0 ? '↗' : '↘'}
                                          {pullHint.mechLabel}·
                                          {scaleDegreeNumberMap[pullHint.targetRole] || pullHint.targetRole}
                                        </span>
                                      ) : (
                                        <span className="relative z-10 text-slate-600/45 text-[8px] leading-none">
                                          ·
                                        </span>
                                      )}
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Classic Static 5-Fret Stationary Box Pockets */}
          {pocketViewMode !== 'dynamic' && filteredPockets.length > 0 && (
            <div className="space-y-2">
              {pocketViewMode === 'all' && filteredDynamicPockets.length > 0 && (
                <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400 font-mono">
                  Static 5-Fret Latched Boxes ({filteredPockets.length})
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {filteredPockets.map((pk, idx) => {
                  const suitInfo = SUIT_INLAY_MAP[pk.centerFret];
                  const minF = pk.validFrets[0];
                  const maxF = pk.validFrets[pk.validFrets.length - 1];
                  const fretRangeText = `Frets ${minF}–${maxF} · Root @ F${pk.centerFret}`;
                  const isPocketSpotlighted =
                    highlightedPocketFrets.length > 0 &&
                    highlightedPocketFrets[0] === minF &&
                    highlightedPocketFrets[highlightedPocketFrets.length - 1] === maxF &&
                    highlightedFret === pk.centerFret;

                  const tempPsg = psg.getCopy();
                  const act: Record<string, boolean> = {};
                  (pk.mechList || []).forEach((m: string) => { act[m] = true; });
                  tempPsg.applyActuatedState(act);

                  return (
                    <div
                      key={`${pk.centerFret}-${pk.mechLabel}-${idx}`}
                      role="button"
                      tabIndex={0}
                      data-testid={`scale-pocket-card-f${pk.centerFret}`}
                      data-slim-neck="true"
                      onClick={() => onSelectScalePocket(pk.centerFret, pk.validFrets, pk.mechList, scale)}
                      onKeyDown={e => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectScalePocket(pk.centerFret, pk.validFrets, pk.mechList, scale);
                        }
                      }}
                      title={`Click to spotlight Frets ${minF}–${maxF} (${pk.mechLabel}) on the neck and play the ascending ${scale.rootName} ${getScaleDisplayName(scale.type)} scale`}
                      className={`p-2 rounded-lg border cursor-pointer space-y-1.5 transition-colors ${
                        isPocketSpotlighted
                          ? 'bg-sky-950/35 border-sky-400 ring-1 ring-sky-400/50'
                          : 'bg-slate-950 border-slate-800 hover:border-sky-500'
                      }`}
                    >
                      {/* Top Card Header with Direct [ Vol ] and [ + Tab ] Actions */}
                      <div className="flex items-center justify-between gap-1.5 font-mono text-[11px] tabular-nums">
                        <span className="font-bold text-sky-400 truncate">
                          {fretRangeText}{' '}
                          {suitInfo ? (
                            <span className={suitInfo.color}>
                              {markerStyle === 'dots' ? suitInfo.dotSymbol : suitInfo.symbol}
                            </span>
                          ) : null}
                        </span>

                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            className="font-bold text-amber-300 text-[10.5px] mr-0.5"
                            title={`Engaged pedals/levers for this pocket: ${pk.mechLabel}`}
                          >
                            {pk.mechLabel}
                          </span>
                          <button
                            type="button"
                            data-testid={`pocket-audition-btn-f${pk.centerFret}`}
                            onClick={e => {
                              e.stopPropagation();
                              soundEngine.init();
                              onSelectScalePocket(pk.centerFret, pk.validFrets, pk.mechList, scale);
                            }}
                            title={`Audition ascending ${scale.rootName} ${getScaleDisplayName(scale.type)} pocket and spotlight Frets ${minF}–${maxF} on the neck`}
                            aria-label={`Audition Frets ${minF} to ${maxF} scale pocket`}
                            className="min-h-[42px] min-w-[42px] sm:min-h-0 sm:min-w-0 p-1.5 sm:p-1 rounded bg-slate-900 hover:bg-sky-600 text-sky-300 hover:text-white border border-slate-700 transition-colors cursor-pointer inline-flex items-center justify-center touch-manipulation"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            data-testid={`pocket-stamp-tab-btn-f${pk.centerFret}`}
                            onClick={e => {
                              e.stopPropagation();
                              const runGrips = buildPocketScaleRunGrips(pk);
                              if (onStampScaleRunToTab) {
                                onStampScaleRunToTab(
                                  runGrips,
                                  `F${minF}–F${maxF} (${pk.mechLabel}) Scale Pocket`
                                );
                              } else {
                                runGrips.forEach(item => onStampGripToTab(item.grip, item.label));
                              }
                            }}
                            title={`Stamp ascending Frets ${minF}–${maxF} (${pk.mechLabel}) scale run to Tab Writer`}
                            className="min-h-[42px] sm:min-h-0 px-2 py-0.5 rounded bg-slate-900 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/40 text-[10px] font-bold transition-colors cursor-pointer inline-flex items-center gap-0.5 touch-manipulation"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Tab</span>
                          </button>
                        </div>
                      </div>

                      {/* Authentic 5-Fret Slim-Neck Fingerboard Chunk Table */}
                      <table
                        className="pocket-fretboard-chunk is-slim-neck w-full border-collapse select-none font-mono text-[9.5px] tabular-nums"
                        style={{ tableLayout: 'fixed', width: '100%' }}
                        data-testid={`pocket-fretboard-chunk-f${pk.centerFret}`}
                      >
                        <colgroup>
                          <col style={{ width: '34px' }} />
                          {pk.validFrets.map((f: number) => (
                            <col key={f} style={{ width: 'calc((100% - 34px) / 5)' }} />
                          ))}
                        </colgroup>
                        <thead>
                          <tr className="bg-slate-950/95 border-b border-slate-700/80 text-[9px] font-mono">
                            <th
                              className="py-0.5 px-1 text-left text-sky-400 font-bold border-r border-slate-700/80"
                              title="String Number"
                            >
                              Str
                            </th>
                            {pk.validFrets.map((f: number) => {
                              const suit = SUIT_INLAY_MAP[f];
                              const isRootFret = f === pk.centerFret;
                              return (
                                <th
                                  key={f}
                                  title={`Fret ${f}${isRootFret ? ' (Pocket Center Root Fret)' : ''}${suit ? ` · ${suit.name} Inlay` : ''}`}
                                  className={`py-0.5 px-0.5 text-center font-bold border-r border-slate-800 last:border-r-0 ${
                                    isRootFret
                                      ? 'bg-amber-500/20 text-amber-300 border-t-2 border-t-amber-400 font-extrabold'
                                      : 'text-slate-300'
                                  }`}
                                >
                                  Fr {f}
                                  {suit ? (
                                    <span className={`ml-0.5 ${suit.color}`}>
                                      {markerStyle === 'dots' ? suit.dotSymbol : suit.symbol}
                                    </span>
                                  ) : null}
                                </th>
                              );
                            })}
                          </tr>
                        </thead>
                        <tbody>
                          {Array.from({ length: psg.notes.length }, (_, s) => {
                            const isMuted = mutedStrings.has(s);
                            const hasToneOnString = pk.validFrets.some((f: number) => Boolean(pk.matrix[f]?.[s]));
                            return (
                              <tr
                                key={s}
                                data-testid={`pocket-chunk-row-s${s + 1}`}
                                className={`h-[17px] border-b border-slate-800/35 last:border-b-0 ${
                                  isMuted ? 'opacity-25' : !hasToneOnString ? 'opacity-45' : ''
                                }`}
                              >
                                <th
                                  className="px-1 py-0 text-left font-mono text-[8.5px] font-bold text-slate-300 bg-slate-950/90 border-r border-slate-700/80 leading-none"
                                  title={`String ${s + 1} (${Note.formatNoteString(psg.notes[s])})`}
                                >
                                  S{s + 1}
                                </th>
                                {pk.validFrets.map((f: number) => {
                                  const role = pk.matrix[f]?.[s];
                                  const cellD = tempPsg.getNoteAt(s, f);
                                  const nName = cellD?.note ? scale.spellNote(cellD.note) : '';
                                  const degStr = role ? (scaleDegreeNumberMap[String(role)] || String(role)) : '';
                                  const cellLabel =
                                    fbView === 'note'
                                      ? nName
                                      : fbView === 'interval'
                                      ? degStr
                                      : `${nName}·${degStr}`;
                                  const fretBorder =
                                    f === 12
                                      ? 'border-r-2 border-r-teal-400/70'
                                      : f === 0
                                      ? 'border-l-4 border-l-slate-300 border-r border-r-slate-600/45'
                                      : 'border-r border-r-slate-600/45';
                                  const isRoleSpot =
                                    !scaleSpotlightRoles ||
                                    scaleSpotlightRoles.size === 0 ||
                                    (role && scaleSpotlightRoles.has(String(role)));
                                  const tierCss = role
                                    ? isStructuralScaleRole(String(role))
                                      ? 'scale-structural-tone'
                                      : 'scale-passing-tone'
                                    : '';
                                  const rCss = role
                                    ? `${role} ${String(role).includes('°') ? 'dim-passing' : ''} ${tierCss} ${
                                        isRoleSpot ? '' : 'opacity-25'
                                      }`
                                    : '';
                                  return (
                                    <td
                                      key={f}
                                      title={
                                        role
                                          ? `String ${s + 1}, Fret ${f}: ${cellD?.note?.getNameWithOctave() || nName} (${FUNCTION_NAMES[String(role)] || role})`
                                          : `String ${s + 1}, Fret ${f}: Outside scale`
                                      }
                                      className={`pocket-fret-cell relative h-[17px] p-0 text-center align-middle ${fretBorder} ${
                                        s >= 5 ? 'wound-string' : ''
                                      } ${f === pk.centerFret ? 'bg-amber-500/[0.06]' : ''}`}
                                      style={{ '--wire-w': `${(1.0 + s * 0.1).toFixed(2)}px` } as React.CSSProperties}
                                    >
                                      {role ? (
                                        <span
                                          className={`note-pill relative z-10 inline-flex items-center justify-center px-1 py-0 rounded-[3px] text-[8px] font-mono font-extrabold leading-[13px] shadow-xs ${rCss}`}
                                        >
                                          {cellLabel}
                                        </span>
                                      ) : (
                                        <span className="relative z-10 text-slate-600/55 text-[8px] leading-none">·</span>
                                      )}
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ===========================================================================
// GripCard — Unbroken Single-Column Fingerboard Slice Across All Viewports
//   - Renders all 10 (or 12) strings (S1 at top through S10/S12 at bottom)
//   - Supports Slim-Neck style (`isSlimNeck`) with uniform 17px string rows
// ===========================================================================
const GripCard: React.FC<{
  grip: GripCandidate;
  psg: PedalSteelGuitar;
  chord?: Chord;
  songKeyCenter?: string;
  customTitle?: string;
  markerStyle?: MarkerStyle;
  isSlimNeck?: boolean;
  isSelected: boolean;
  isPinned?: boolean;
  onTogglePin?: (grip: GripCandidate) => void;
  onSelectGrip: (grip: GripCandidate) => void;
  onStampGripToTab: (grip: GripCandidate, label?: string) => void;
  onStampGripToChart?: (grip: GripCandidate, label?: string) => void;
  onSendGripToProgression?: (grip: GripCandidate, label?: string) => void;
}> = ({
  grip,
  psg,
  chord,
  songKeyCenter = 'C',
  customTitle,
  markerStyle = 'suits',
  isSlimNeck = false,
  isSelected,
  isPinned = false,
  onTogglePin,
  onSelectGrip,
  onStampGripToTab,
  onStampGripToChart,
  onSendGripToProgression
}) => {
  const [mutedCardStrings, setMutedCardStrings] = React.useState<Set<number>>(() => new Set());
  const gripResetSig = `${grip.fret}|${grip.mechLabel}|${grip.strings.join(',')}`;
  React.useEffect(() => {
    setMutedCardStrings(new Set());
  }, [gripResetSig]);

  const effectiveGrip = React.useMemo<GripCandidate>(() => {
    if (mutedCardStrings.size === 0) return grip;
    const nextStrings = grip.strings.map((r, sIdx) => (mutedCardStrings.has(sIdx) ? 0 : r));
    const nextFrets = (grip.stringFrets || []).map((f, sIdx) => (mutedCardStrings.has(sIdx) ? null : f));
    let bassStringIdx = grip.bassStringIdx;
    let lowestMidi = Infinity;
    nextStrings.forEach((r, sIdx) => {
      if (!r) return;
      const f = nextFrets[sIdx] ?? grip.fret;
      const nd = grip.notesData?.[sIdx] || psg.getNoteAt(sIdx, f);
      if (nd?.note && nd.note.num < lowestMidi) {
        lowestMidi = nd.note.num;
        bassStringIdx = sIdx;
      }
    });
    return {
      ...grip,
      strings: nextStrings,
      stringFrets: nextFrets,
      bassStringIdx,
      bassMidi: Number.isFinite(lowestMidi) ? lowestMidi : grip.bassMidi,
      isRootless: !nextStrings.some(r => r === 'R')
    };
  }, [grip, mutedCardStrings, psg]);

  const handleToggleVoiceRow = (sIdx: number) => {
    if (!grip.strings[sIdx]) return;
    const activeCount = effectiveGrip.strings.filter(Boolean).length;
    const isCurrentlyMuted = mutedCardStrings.has(sIdx);
    if (!isCurrentlyMuted && activeCount <= 2) {
      showStudioToast('Keep at least 2 sounding voices in a grip');
      return;
    }
    const nextMuted = new Set(mutedCardStrings);
    if (isCurrentlyMuted) nextMuted.delete(sIdx);
    else nextMuted.add(sIdx);
    setMutedCardStrings(nextMuted);

    const previewStrings = grip.strings.map((r, idx) => (nextMuted.has(idx) ? 0 : r));
    const previewFrets = (grip.stringFrets || []).map((f, idx) => (nextMuted.has(idx) ? null : f));
    const previewGrip: GripCandidate = {
      ...grip,
      strings: previewStrings,
      stringFrets: previewFrets,
      isRootless: !previewStrings.some(r => r === 'R')
    };
    soundEngine.init();
    onSelectGrip(previewGrip);
  };

  const minFret = effectiveGrip.fret;
  const maxFret = effectiveGrip.isSlant && effectiveGrip.maxFret !== undefined ? effectiveGrip.maxFret : effectiveGrip.fret;
  const fretCols: number[] = [];
  for (let f = minFret; f <= maxFret; f++) fretCols.push(f);

  const fretBadgeText =
    effectiveGrip.isSlant && maxFret !== minFret ? `Fret ${minFret}–${maxFret}` : `Fret ${effectiveGrip.fret}`;
  const suitInfo = SUIT_INLAY_MAP[effectiveGrip.fret];
  const targetChord = effectiveGrip.chord || chord;
  const chordTitle = customTitle || (targetChord ? targetChord.name : '');
  const cardNns = targetChord
    ? chordSlotToNnsItem(
        {
          root: targetChord.rootName,
          type: targetChord.typeName || targetChord.type || 'M',
          bass: targetChord.bassSpec || targetChord.bassFilter || 'any'
        },
        songKeyCenter || 'C'
      )
    : null;
  const cardDegMeta = cardNns ? getChromaticDegreeMeta(cardNns.degree, cardNns.quality) : null;
  const voicingBadge = effectiveGrip.voicingBadgeLabel || effectiveGrip.polychordLabel;

  const sisterAliases = React.useMemo(
    () => (customTitle ? [] : computeSisterChordAliases(effectiveGrip, psg, 3)),
    [customTitle, effectiveGrip, psg]
  );

  // Collect active voices from lowest string (highest index) to highest string (lowest index)
  const activeVoices: { sIdx: number; role: string | number; noteName: string; fret: number; isBass: boolean; pulled: string }[] = [];
  for (let s = psg.notes.length - 1; s >= 0; s--) {
    const role = effectiveGrip.strings[s];
    if (role) {
      const f = effectiveGrip.stringFrets && effectiveGrip.stringFrets[s] !== null && effectiveGrip.stringFrets[s] !== undefined
        ? effectiveGrip.stringFrets[s]!
        : effectiveGrip.fret;
      const cellD = effectiveGrip.notesData?.[s] || psg.getNoteAt(s, f);
      const nName = cellD?.note ? cellD.note.getNameWithOctave() : '';
      const pullingMechs = (effectiveGrip.mechList || []).filter(m => psg.pedals[m]?.[s]);
      const pulled = pullingMechs.length > 0
        ? pullingMechs.map(m => m.replace('_Half', '½').replace('_Full', '')).join('+')
        : '';
      activeVoices.push({
        sIdx: s,
        role,
        noteName: nName,
        fret: f,
        isBass: effectiveGrip.bassStringIdx === s,
        pulled
      });
    }
  }

  const cardTooltip = `${chordTitle ? `${chordTitle} — ` : ''}${fretBadgeText}${suitInfo ? ` (${suitInfo.name} Inlay ${suitInfo.symbol})` : ''} · Pedals/Levers: ${effectiveGrip.mechLabel}${voicingBadge ? ` · Voicing: ${voicingBadge}` : ''} · Click card to play/latch or click individual strings to toggle voices`;

  return (
    <div
      onClick={() => onSelectGrip(effectiveGrip)}
      title={cardTooltip}
      data-testid={`grip-card-f${effectiveGrip.fret}`}
      data-pg-context-type="grip-card"
      data-pg-context-payload={JSON.stringify({
        fret: effectiveGrip.fret,
        mechLabel: effectiveGrip.mechLabel,
        chordName: chordTitle || effectiveGrip.chord?.name || '',
        grip: effectiveGrip
      })}
      className={`${
        effectiveGrip.isSlant ? 'w-full sm:w-[234px]' : 'w-full sm:w-[218px]'
      } shrink-0 p-2.5 rounded-lg border transition-colors cursor-pointer flex flex-col justify-between gap-2 ${
        isSelected
          ? 'luthier-surface border-[var(--pg-accent-amber)] ring-1 ring-[var(--pg-accent-amber)]'
          : 'luthier-surface hover:border-[var(--pg-border-bright)]'
      }`}
    >
      <div className="space-y-1.5">
        {/* Primary Card Header: Left = Chord Name & Quality + NNS Roman Pill, Right = Fret · Quick Sound + Pin */}
        <div className="flex items-center justify-between gap-1 font-mono text-[10.5px] tabular-nums">
          <div className="flex items-center gap-1 min-w-0">
            {chordTitle && (
              <span
                data-testid="grip-card-chord-name"
                className="font-console font-extrabold text-[13.5px] leading-tight text-white truncate"
              >
                {chordTitle}
              </span>
            )}
            {cardDegMeta && !customTitle && (
              <span
                style={{ backgroundColor: cardDegMeta.colorHex }}
                className="px-1.5 py-0.2 rounded text-[9.5px] font-console font-black text-white shrink-0"
                title={`${cardNns?.degree || '1'}${cardNns?.quality || ''} (${cardDegMeta.romanLabel} — ${cardDegMeta.functionalRole})`}
              >
                {cardDegMeta.romanLabel}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0 text-right">
            <span className={`font-extrabold ${effectiveGrip.isSlant ? 'text-purple-400' : 'text-sky-400'}`}>
              {fretBadgeText}
            </span>
            {suitInfo && (
              <span
                className={`text-[10px] font-serif leading-none ${suitInfo.color}`}
                title={`Fret ${effectiveGrip.fret} Inlay: ${suitInfo.name}`}
              >
                {markerStyle === 'dots' ? suitInfo.dotSymbol : suitInfo.symbol}
              </span>
            )}
            {onTogglePin && (
              <button
                type="button"
                data-testid="grip-card-pin-btn"
                onClick={e => {
                  e.stopPropagation();
                  onTogglePin(effectiveGrip);
                }}
                className={`p-0.5 rounded border transition-colors cursor-pointer ${
                  isPinned
                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                    : 'bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-amber-300 border-slate-700'
                }`}
                title={isPinned ? 'Remove from Pin & Compare tray' : 'Pin voicing to Pin & Compare tray'}
                aria-label="Pin voicing"
              >
                <Pin className="w-3 h-3" />
              </button>
            )}
            <button
              type="button"
              data-testid="grip-card-audition-btn"
              onClick={e => {
                e.stopPropagation();
                soundEngine.init();
                onSelectGrip(effectiveGrip);
              }}
              className="p-0.5 rounded bg-slate-900 hover:bg-sky-600 text-sky-300 hover:text-white border border-slate-700 transition-colors cursor-pointer"
              title="Audition & latch this voicing on the neck"
              aria-label="Audition grip"
            >
              <Volume2 className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Dedicated Unclipped Mechanism / Slant / Rootless Banner */}
        <div className="flex flex-wrap items-center justify-between gap-1 font-mono text-[10px]">
          <span
            data-testid="grip-card-mech-badge"
            className={`px-1.5 py-0.5 rounded border font-bold break-words ${
              effectiveGrip.isSlant
                ? 'bg-purple-950/60 border-purple-500/40 text-purple-200'
                : effectiveGrip.mechList.length > 0
                ? 'bg-amber-950/60 border-amber-500/40 text-amber-300'
                : 'bg-slate-900 border-slate-700 text-slate-300'
            }`}
            title={`Full Pedal / Knee Lever Engagement: ${effectiveGrip.mechLabel}`}
          >
            {effectiveGrip.mechLabel}
          </span>
          <div className="flex items-center gap-1">
            {effectiveGrip.isRootless && (
              <span
                className="px-1 py-0.2 rounded bg-sky-950/70 border border-sky-500/40 text-[9px] font-extrabold text-sky-300"
                title="Rootless Band Voicing — bassist supplies the chord root"
              >
                Rootless
              </span>
            )}
            {mutedCardStrings.size > 0 && (
              <button
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  setMutedCardStrings(new Set());
                }}
                className="px-1 py-0.2 rounded bg-rose-950/70 border border-rose-500/40 text-[9px] font-bold text-rose-200 cursor-pointer"
                title="Restore muted strings on this grip"
              >
                Edited · Reset
              </button>
            )}
          </div>
        </div>

        {/* Classified Voicing Type Tag Pill */}
        {voicingBadge && (
          <div className="voicing-card-badges flex flex-wrap items-center justify-between gap-[5px]">
            <span
              data-testid="grip-card-voicing-badge"
              className="px-1.5 py-0.2 rounded bg-emerald-950/60 border border-emerald-500/40 text-[9.5px] font-mono font-extrabold text-emerald-300 truncate"
              title={`Voicing Architecture: ${voicingBadge}`}
            >
              {voicingBadge}
            </span>
            <span className="text-[9px] font-mono text-slate-400 tabular-nums shrink-0">
              S{activeVoices.map(v => v.sIdx + 1).reverse().join('·')}
            </span>
          </div>
        )}

        {/* Unbroken Single-Column Fingerboard Slice (Interactive String Row Toggling) */}
        <div
          className={`grip-card-slice-column ${isSlimNeck ? 'is-slim-neck' : ''} rounded border border-slate-800 bg-slate-950 overflow-hidden tabular-nums`}
          data-testid="grip-card-fingerboard-slice"
        >
          <div className="flex items-center bg-slate-900 border-b border-slate-800 text-[9px] font-mono uppercase text-slate-400">
            <div
              className="w-7 shrink-0 px-0.5 py-0.5 font-bold text-sky-400 text-center border-r border-slate-800"
              title="String Number (Click active string rows to toggle voices)"
            >
              Str
            </div>
            <div className="flex-1 flex items-center justify-center">
              {fretCols.map(f => {
                const fSuit = SUIT_INLAY_MAP[f];
                return (
                  <div
                    key={f}
                    className="flex-1 text-center font-bold text-slate-300 py-0.5"
                    title={`Fret ${f}${fSuit ? ` (${fSuit.name} Inlay)` : ''}`}
                  >
                    Fr {f}{fSuit ? <span className={`ml-0.5 ${fSuit.color}`}>{markerStyle === 'dots' ? fSuit.dotSymbol : fSuit.symbol}</span> : null}
                  </div>
                );
              })}
            </div>
            <div
              className="w-11 shrink-0 px-1 py-0.5 text-right text-slate-400 border-l border-slate-800"
              title="Active Pedal / Knee Lever Semitone Pull on String"
            >
              Pull
            </div>
          </div>

          <div className="divide-y divide-slate-800/50">
            {Array.from({ length: psg.notes.length }, (_, s) => {
              const originalRole = grip.strings[s];
              const isMutedByUser = Boolean(originalRole && mutedCardStrings.has(s));
              const role = effectiveGrip.strings[s];
              const targetFretForStr =
                grip.stringFrets && grip.stringFrets[s] !== null && grip.stringFrets[s] !== undefined
                  ? grip.stringFrets[s]
                  : grip.fret;
              const pullingMechs = (grip.mechList || []).filter(m => psg.pedals[m]?.[s]);

              if (!originalRole) {
                return (
                  <div
                    key={s}
                    data-testid={`grip-slice-row-s${s + 1}`}
                    data-played="false"
                    className={`grip-slice-string-row is-unplayed ${s >= 5 ? 'wound-string' : ''} font-mono`}
                    style={{ '--wire-w': `${(1.1 + s * 0.12).toFixed(2)}px` } as React.CSSProperties}
                    title={`String ${s + 1} (Open: ${Note.formatNoteString(psg.notes[s])}) — Unplayed string`}
                  >
                    <span className="font-bold text-slate-400 z-10 bg-slate-950/90 pr-1">
                      S{s + 1}
                    </span>
                    <span className="text-slate-500/70 text-[10px] z-10 mx-auto">·</span>
                  </div>
                );
              }

              let pullTag = <span className="text-slate-600">·</span>;
              let pullTooltip = 'No pedal/lever pull on this string';
              if (pullingMechs.length > 0) {
                const deltaSum = pullingMechs.reduce((acc, m) => acc + (psg.pedals[m]?.[s] || 0), 0);
                const sign = deltaSum > 0 ? `+${deltaSum}` : `${deltaSum}`;
                const shortMech = pullingMechs.map(m => m.replace('_Half', '½').replace('_Full', '')).join('+');
                pullTag = <span className="text-amber-300 font-bold">{sign}{shortMech}</span>;
                pullTooltip = `Pulled ${sign} semitone(s) by ${pullingMechs.join(' + ')}`;
              }

              return (
                <div
                  key={s}
                  data-testid={`grip-slice-row-s${s + 1}`}
                  data-played={isMutedByUser ? 'false' : 'true'}
                  onClick={e => {
                    e.stopPropagation();
                    handleToggleVoiceRow(s);
                  }}
                  title={
                    isMutedByUser
                      ? `Click to restore String ${s + 1} into this grip`
                      : `Click to mute/remove String ${s + 1} from this grip`
                  }
                  className={`grip-slice-string-row cursor-pointer transition-opacity text-[9.5px] font-mono ${
                    isMutedByUser ? 'opacity-35 bg-slate-950 line-through' : 'is-played bg-slate-900/80 hover:bg-slate-800/80'
                  }`}
                  style={{ '--wire-w': `${(1.1 + s * 0.12).toFixed(2)}px` } as React.CSSProperties}
                >
                  <div
                    className="w-6 shrink-0 font-bold text-slate-200 text-left pr-1 border-r border-slate-800/80 z-10"
                    title={`String ${s + 1} (Open Tuning: ${Note.formatNoteString(psg.notes[s])})`}
                  >
                    S{s + 1}
                  </div>
                  <div className="flex-1 flex items-center justify-center px-1 z-10">
                    {fretCols.map(colFret => {
                      if (targetFretForStr === colFret) {
                        const cellD = grip.notesData?.[s] || psg.getNoteAt(s, colFret);
                        const nName = cellD?.note ? cellD.note.getName() : '';
                        const fullNote = cellD?.note ? cellD.note.getNameWithOctave() : '';
                        const isBass = !isMutedByUser && effectiveGrip.bassStringIdx === s;
                        const roleCss = `${originalRole} ${String(originalRole).includes('°') ? 'dim-passing' : ''}`;
                        return (
                          <div
                            key={colFret}
                            title={`String ${s + 1}, Fret ${colFret}: ${fullNote} — ${FUNCTION_NAMES[String(originalRole)] || originalRole}${isBass ? ' (Lowest Bass Note)' : ''} · Click row to toggle`}
                            className={`fret-cell ${s >= 5 ? 'wound-string' : ''} flex-1 flex items-center justify-center py-0 px-0.5`}
                            style={{ '--wire-h': `${(1.1 + s * 0.12).toFixed(2)}px` } as any}
                          >
                            <span
                              className={`note-pill px-1 py-0 rounded-[3px] font-extrabold text-[8.5px] leading-[13px] whitespace-nowrap ${
                                role ? roleCss : 'bg-slate-800 text-slate-400'
                              } ${isBass ? 'bass-anchor-ring' : ''}`}
                            >
                              {nName}·{originalRole}
                            </span>
                          </div>
                        );
                      }
                      return (
                        <div
                          key={colFret}
                          title={`String ${s + 1}, Fret ${colFret}: Slant offset`}
                          className={`fret-cell ${s >= 5 ? 'wound-string' : ''} flex-1 flex items-center justify-center py-0 px-0.5`}
                          style={{ '--wire-h': `${(1.1 + s * 0.12).toFixed(2)}px` } as any}
                        >
                          <span className="note-pill text-[8px] text-slate-600/60">─</span>
                        </div>
                      );
                    })}
                  </div>
                  <div
                    className="w-11 shrink-0 pl-1 text-right border-l border-slate-800/80 truncate z-10"
                    title={pullTooltip}
                  >
                    {pullTag}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Pocket Equivalents ("Also functions as...") */}
        {sisterAliases.length > 0 && (
          <div
            data-testid="grip-card-sister-aliases"
            className="text-[9.5px] font-mono text-slate-400 bg-slate-950/70 border border-slate-800/80 rounded px-1.5 py-0.5 truncate"
            title={`Harmonic equivalents served by these same pitches: ${sisterAliases.join(' · ')}`}
          >
            Also: <strong className="text-sky-300">{sisterAliases.join(' · ')}</strong>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1 pt-1.5 border-t border-slate-800/80 text-[10px] font-mono tabular-nums w-full">
        <div className="flex items-center justify-between gap-1 w-full">
          <span
            className="text-slate-400 truncate text-[9.5px]"
            title={`${activeVoices.length} sounding strings · Lowest bass voice on String ${(effectiveGrip.bassStringIdx ?? 0) + 1}`}
          >
            {activeVoices.length}v · Bass S{(effectiveGrip.bassStringIdx ?? 0) + 1}
          </span>
          <span className="text-[9px] text-slate-500 truncate">
            {fretBadgeText}
          </span>
        </div>
        <div
          className="voicing-card-actions flex flex-wrap items-center justify-between gap-1 w-full"
          onClick={e => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              soundEngine.init();
              onSelectGrip(effectiveGrip);
            }}
            className="luthier-btn-brass flex-1 min-w-[54px] min-h-[34px] sm:min-h-0 px-2 py-1 text-[11px] font-bold whitespace-nowrap touch-manipulation"
            title="Play and latch this voicing on the neck"
          >
            <Play className="w-3 h-3 fill-current" />
            <span>Play</span>
          </button>
          <SendActionMenu
            compact
            activeMode="chord"
            label="Send"
            onSendToVoiceLeading={
              onSendGripToProgression
                ? () => onSendGripToProgression(effectiveGrip, chordTitle)
                : undefined
            }
            onSendToTab={() => onStampGripToTab(effectiveGrip, chordTitle)}
            onSendToCharts={
              onStampGripToChart
                ? () => onStampGripToChart(effectiveGrip, chordTitle)
                : undefined
            }
          />
        </div>
      </div>
    </div>
  );
};

// ===========================================================================
// HarmonizedPathwayStaff — Interactive 2 & 3-String Pathway with Inline
// Stationary-Pivot Swapper & Sticky Left String Column
// ===========================================================================
const HarmonizedPathwayStaff: React.FC<{
  pathway: any;
  scaleObj: Scale;
  psg: PedalSteelGuitar;
  onSelectGrip: (grip: GripCandidate) => void;
  onStampGripToTab: (grip: GripCandidate, label?: string) => void;
  onStampScaleRunToTab?: (grips: { grip: GripCandidate; label: string }[], summaryToastLabel: string) => void;
  onStampGripToChart?: (grip: GripCandidate, label?: string) => void;
  onPlayHarmonizedPathway: (steps: any[], scaleObj: Scale) => void;
}> = ({
  pathway,
  scaleObj,
  psg,
  onSelectGrip,
  onStampGripToTab,
  onStampScaleRunToTab,
  onStampGripToChart,
  onPlayHarmonizedPathway
}) => {
  const [swappedSteps, setSwappedSteps] = React.useState<Record<number, boolean>>({});

  // Resolve effective step (Slide Position vs Stationary Pedal Pivot when swapped)
  const effectiveSteps = React.useMemo(() => {
    return (pathway.steps || []).map((st: any, idx: number) => {
      if (swappedSteps[idx] && st.altPivotStep) {
        return {
          ...st,
          fret: st.altPivotStep.fret,
          mechList: st.altPivotStep.mechList,
          mechLabel: st.altPivotStep.mechLabel,
          cellNotes: st.altPivotStep.cellNotes,
          isSwappedPivot: true,
          originalFret: st.fret,
          originalMechLabel: st.mechLabel
        };
      }
      return {
        ...st,
        isSwappedPivot: false
      };
    });
  }, [pathway.steps, swappedSteps]);

  const buildGripFromPathwayStep = (st: any): GripCandidate => {
    const stringsArr = Array(psg.notes.length).fill(0);
    (st.cellNotes || []).forEach((c: any) => {
      stringsArr[c.sIdx] = scaleObj.contains(c.data) || 'R';
    });
    const tempPsg = psg.getCopy();
    const act: Record<string, boolean> = {};
    (st.mechList || []).forEach((m: string) => { act[m] = true; });
    tempPsg.applyActuatedState(act);
    return {
      fret: st.fret,
      isSlant: false,
      mechList: st.mechList || [],
      mechLabel: st.mechLabel || 'Open',
      strings: stringsArr,
      stringFrets: stringsArr.map(r => (r ? st.fret : null)),
      bassStringIdx: st.cellNotes?.[st.cellNotes.length - 1]?.sIdx ?? 0,
      notesData: tempPsg.getNotesAt(st.fret)
    };
  };

  return (
    <div className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 space-y-2.5" data-testid={`harmonized-pathway-${pathway.id}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
        <div>
          <div className="text-xs font-bold text-sky-400">{pathway.name}</div>
          <p className="text-xs text-slate-400">{pathway.subtitle || ''}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 font-mono">
          <button
            type="button"
            data-testid={`play-harmonized-run-btn-${pathway.id}`}
            onClick={() => {
              soundEngine.init();
              onPlayHarmonizedPathway(effectiveSteps, scaleObj);
            }}
            title="Audition the entire harmonized scale pathway from Degree I to VII (including any swapped stationary pivots)"
            className="min-h-[42px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer touch-manipulation"
          >
            <Play className="w-3 h-3" />
            <span>Play Run</span>
          </button>

          <button
            type="button"
            data-testid={`stamp-harmonized-run-tab-btn-${pathway.id}`}
            onClick={() => {
              const runGrips = effectiveSteps.map((st: any) => ({
                grip: buildGripFromPathwayStep(st),
                label: `${st.degreeRoman} (${st.degreeNoteName || ''})`
              }));
              if (onStampScaleRunToTab) {
                onStampScaleRunToTab(runGrips, `${pathway.name} (${effectiveSteps.length} steps)`);
              } else {
                runGrips.forEach((item: any) => onStampGripToTab(item.grip, item.label));
              }
            }}
            title="Stamp all steps of this harmonized scale run into the Tab Writer"
            className="min-h-[42px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-xs font-bold text-amber-300 cursor-pointer touch-manipulation"
          >
            <Plus className="w-3 h-3" />
            <span>Stamp Run to Tab</span>
          </button>

          {onStampGripToChart && effectiveSteps[0] && (
            <button
              type="button"
              data-testid={`stamp-harmonized-run-chart-btn-${pathway.id}`}
              onClick={() => {
                onStampGripToChart(buildGripFromPathwayStep(effectiveSteps[0]), pathway.name);
              }}
              title="Stamp harmonized scale run into Chart Writer via Universal Target Picker"
              className="min-h-[42px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-indigo-500/40 text-xs font-bold text-indigo-300 cursor-pointer touch-manipulation"
            >
              <Plus className="w-3 h-3" />
              <span>Stamp Run to Chart</span>
            </button>
          )}
        </div>
      </div>

      <div className="studio-scroll overflow-x-auto snap-x snap-proximity rounded border border-slate-800 bg-slate-900/90 p-2 font-mono text-[11px] tabular-nums">
        <div className="min-w-[580px]">
          {/* Degree Header Row with Sticky Left Column */}
          <div className="flex items-center border-b border-slate-800 pb-1 mb-1 text-[10px] font-bold text-amber-300">
            <div className="pathway-sticky-str-col w-14 sm:w-16 shrink-0 text-sky-400 bg-slate-900 pr-1 border-r border-slate-800" title="Scale Degree & Active Pedals">
              Degree
            </div>
            {effectiveSteps.map((st: any, idx: number) => (
              <div
                key={idx}
                onClick={() => onSelectGrip(buildGripFromPathwayStep(st))}
                title={`Click to audition Degree ${st.degreeRoman} at Fret ${st.fret} (${st.mechLabel})`}
                className="flex-1 min-w-[74px] text-center cursor-pointer hover:text-white px-1 snap-center"
              >
                <div>
                  {st.degreeRoman} <span className="text-slate-400">({st.mechLabel})</span>
                </div>
                {st.altPivotStep && (
                  <button
                    type="button"
                    data-testid={`swap-pivot-btn-${pathway.id}-${idx}`}
                    onClick={e => {
                      e.stopPropagation();
                      const nextSwapped = !swappedSteps[idx];
                      setSwappedSteps(prev => ({ ...prev, [idx]: nextSwapped }));
                      const targetSt = nextSwapped ? st.altPivotStep : pathway.steps[idx];
                      onSelectGrip(buildGripFromPathwayStep({ ...st, ...targetSt }));
                    }}
                    className={`mt-0.5 px-1.5 py-0.5 rounded border text-[9px] font-extrabold transition-colors cursor-pointer ${
                      st.isSwappedPivot
                        ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                        : 'bg-slate-950 hover:bg-amber-500/20 border-amber-500/40 text-amber-300'
                    }`}
                    title={
                      st.isSwappedPivot
                        ? `Swapped to Stationary Pivot @ Fret ${st.fret}(${st.mechLabel}) — Click to revert to Fret ${st.originalFret}(${st.originalMechLabel})`
                        : `Click to swap this step in place to Stationary Pedal Pivot: ${st.altPivotText}`
                    }
                  >
                    {st.isSwappedPivot
                      ? `✓ Pivot Fr ${st.fret}(${st.mechLabel})`
                      : st.altPivotText}
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* String Lines with Sticky Left Column */}
          {Array.from({ length: psg.notes.length }, (_, s) => (
            <div key={s} className="flex items-center border-b border-slate-800/40 last:border-b-0">
              <div
                className="pathway-sticky-str-col w-14 sm:w-16 shrink-0 text-[10px] font-bold text-slate-300 bg-slate-900 pr-1 border-r border-slate-800"
                title={`String ${s + 1} (Open Tuning: ${psg.notes[s]})`}
              >
                S{s + 1} <span className="hidden sm:inline text-slate-500">{psg.notes[s]}</span>
              </div>
              {effectiveSteps.map((st: any, idx: number) => {
                const hitCell = st.cellNotes?.find((c: any) => c.sIdx === s);
                if (hitCell && hitCell.data?.note) {
                  const pulling = (st.mechList || []).filter((m: string) => psg.pedals[m]?.[s]);
                  const pullSuffix = pulling.length ? `(${pulling.map((m: string) => m.replace('_Half', '½').replace('_Full', '')).join('+')})` : '';
                  const role = scaleObj.contains(hitCell.data) || 'R';
                  const roleCss = `${role} ${String(role).includes('°') ? 'dim-passing' : ''}`;
                  return (
                    <div
                      key={idx}
                      onClick={() => onSelectGrip(buildGripFromPathwayStep(st))}
                      title={`String ${s + 1}, Fret ${st.fret}${pullSuffix}: ${hitCell.data.note.getNameWithOctave()} (${FUNCTION_NAMES[String(role)] || role})`}
                      className="flex-1 min-w-[74px] text-center cursor-pointer py-0.5 snap-center"
                    >
                      <span className={`px-1.5 py-0.5 rounded font-extrabold text-[10px] ${roleCss}`}>
                        {st.fret}{pullSuffix}
                      </span>
                    </div>
                  );
                }
                return (
                  <div key={idx} className="flex-1 min-w-[74px] text-center text-slate-700 py-0.5 snap-center">
                    ────
                  </div>
                );
              })}
            </div>
          ))}

          {/* Notes / Pivot Row */}
          <div className="flex items-center pt-1.5 mt-1 border-t border-slate-800 text-[9px] text-emerald-300">
            <div className="pathway-sticky-str-col w-14 sm:w-16 shrink-0 font-bold text-slate-400 bg-slate-900 pr-1 border-r border-slate-800">
              Notes
            </div>
            {effectiveSteps.map((st: any, idx: number) => {
              const notesStr = (st.cellNotes || []).map((c: any) => c.data?.note?.getName() || '').join('+');
              return (
                <div
                  key={idx}
                  onClick={() => onSelectGrip(buildGripFromPathwayStep(st))}
                  title={`Sounding notes: ${notesStr}${st.altPivotText ? ` · ${st.altPivotText}` : ''}`}
                  className="flex-1 min-w-[74px] text-center px-1 cursor-pointer"
                >
                  <div className="font-bold text-slate-200">{notesStr}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

