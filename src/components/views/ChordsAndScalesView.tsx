import React from 'react';
import { Plus, Play, Volume2 } from 'lucide-react';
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
  resolveBarryHarrisScaleVariant,
  FULL_NECK_SKELETON_PRESETS,
  classifyVoicingTypes,
  resolveVoicingBadgeLabel,
  getScaleDisplayName
} from '../../utils/musicTheory';
import { getChromaticDegreeMeta } from '../../utils/chartStudioEngine';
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
  const [showSisterGuide, setShowSisterGuide] = React.useState<boolean>(false);

  // 5-Fret Pockets Filter & Sort State
  const [showPocketFiltersDrawer, setShowPocketFiltersDrawer] = React.useState<boolean>(false);
  const [pocketMechFilter, setPocketMechFilter] = React.useState<'all' | 'open' | 'single' | 'active'>('all');
  const [pocketZoneFilter, setPocketZoneFilter] = React.useState<'all' | 'low' | 'mid' | 'octave'>('all');
  const [pocketSortBy, setPocketSortBy] = React.useState<'score' | 'fret' | 'pulls'>('score');

  // 4-Str Harmonized Engine State ('bh6dim' | 'diatonic7th')
  const [fourStrEngine, setFourStrEngine] = React.useState<'bh6dim' | 'diatonic7th'>('bh6dim');
  const bhGroupOptions = BARRY_HARRIS_STRING_GROUPS;
  const [bhStringGroup, setBhStringGroup] = React.useState<string>(bhGroupOptions[0]?.value || 'auto');

  // Full-Neck Map Skeleton Preset State
  const [activeSkeletonPresetId, setActiveSkeletonPresetId] = React.useState<string>('all');

  const refKeyCenter = rootNote || 'C';
  const isScale = activeMode === 'scale';
  const targetFret = analyzedFret >= 0 ? analyzedFret : highlightedFret;

  // ===========================================================================
  // 1. Reverse Fret Scan Mode (🔍 Fret Lookup)
  // ===========================================================================
  if (!isScale && isReverseLookup) {
    const notesData = psg.getNotesAt(targetFret);
    const found: GripCandidate[] = [];
    const quals = ['M', 'm', '6', 'm6', 'dom7', 'M7', 'm7', 'm7b5', 'dim7', 'aug', 'dom9', 'maj9', 'm9', 'dom13'];

    const activeRoots = getChromaticScaleForKey(rootNote);
    activeRoots.forEach(rName => {
      quals.forEach(q => {
        const c = new Chord(rName, q, 'any');
        const ev = c.evaluateVoicingAtFret(notesData, mutedStrings);
        if (ev) {
          const cand: GripCandidate = {
            fret: targetFret,
            isSlant: false,
            mechList: Object.keys(psg.actuated).filter(m => psg.actuated[m]),
            mechLabel: Object.keys(psg.actuated).filter(m => psg.actuated[m]).join(' + ') || 'Open',
            strings: ev.strings,
            stringFrets: ev.strings.map((role: any) => (role ? targetFret : null)),
            bassStringIdx: ev.bassStringIdx,
            bassMidi: ev.bassMidi,
            score: ev.score,
            notesData,
            chord: c
          };
          const activeMidis: number[] = [];
          const activeRoles: string[] = [];
          ev.strings.forEach((role: any, sIdx: number) => {
            if (role && notesData[sIdx]?.note) {
              activeMidis.push(notesData[sIdx].note!.num);
              activeRoles.push(String(role));
            }
          });
          const rootPc = c.rootNote.getPitchClass();
          const tags = classifyVoicingTypes(activeMidis, activeRoles, rootPc);
          cand.voicingBadgeLabel = resolveVoicingBadgeLabel(tags, activeMidis, activeRoles, rootPc).badgeLabel;
          found.push(cand);
        }
      });
    });

    found.sort((a, b) => (b.score || 0) - (a.score || 0));

    return (
      <div className="console-unit p-4 space-y-3" data-testid="reverse-fret-lookup-workbench">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <h2 className="text-base font-console font-bold text-white">
            🔍 Fret {targetFret} Reverse Chord Lookup · {found.length} Chords
          </h2>
        </div>

        {found.length === 0 ? (
          <div className="p-6 text-center rounded-lg bg-slate-950/60 border border-slate-800 text-xs text-slate-400">
            No complete chords found at Fret {targetFret}. Click another fret header on the fretboard above.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5">
            {found.slice(0, 28).map((g, idx) => (
              <GripCard
                key={`${g.fret}-${g.mechLabel}-${idx}`}
                grip={g}
                psg={psg}
                songKeyCenter={refKeyCenter}
                markerStyle={markerStyle}
                isSelected={
                  activeGripOverride?.fret === g.fret &&
                  activeGripOverride?.mechLabel === g.mechLabel &&
                  activeGripOverride?.strings.join(',') === g.strings.join(',')
                }
                onSelectGrip={onSelectGrip}
                onStampGripToTab={onStampGripToTab}
                onStampGripToChart={onStampGripToChart}
                onSendGripToProgression={onSendGripToProgression}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  // ===========================================================================
  // 2. Stage 3 — Unified Voicing & Grip Workbench (Chords Explorer Mode)
  // ===========================================================================
  if (!isScale) {
    const chord = new Chord(rootNote, chordType, bassFilter);
    const allPositions = findChordPositions(
      chord,
      psg,
      pedalFilter === 'latched',
      grabFilter,
      includeSlants,
      maxSlantSpan,
      mutedStrings
    );

    const positions = allPositions.filter(g => {
      if (pedalFilter === 'open' && g.mechList && g.mechList.length > 0) return false;
      if (pedalFilter === 'pedals' && (!g.mechList || g.mechList.length === 0)) return false;
      if (fretZoneFilter === 'low' && g.fret > 4) return false;
      if (fretZoneFilter === 'mid' && (g.fret < 5 || g.fret > 9)) return false;
      if (fretZoneFilter === 'high' && g.fret < 10) return false;
      return true;
    });

    const activeNns = chordSlotToNnsItem({ root: rootNote, type: chordType, bass: bassFilter }, refKeyCenter);
    const activeDegMeta = getChromaticDegreeMeta(activeNns.degree, activeNns.quality);
    const activeVoicingSpec = VOICING_TYPE_CATALOG[grabFilter];
    const hasActiveFilterOrGrip =
      grabFilter !== 'all' ||
      pedalFilter !== 'all' ||
      fretZoneFilter !== 'all' ||
      bassFilter !== 'any' ||
      includeSlants ||
      Boolean(activeGripOverride);

    return (
      <div className="console-unit p-4 space-y-3.5 min-h-[420px]" data-testid="primary-voicings-container">
        {/* Stage 3 Header & Unified Grip Filter Bar */}
        <div className="flex flex-col gap-2.5 pb-3 border-b border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                style={{ backgroundColor: activeDegMeta.colorHex, borderColor: activeDegMeta.borderHex }}
                className="px-2 py-0.5 rounded-md border font-console font-black text-xs text-white shadow-xs"
                title={`Scale Degree ${activeNns.degree}${activeNns.quality} (${activeDegMeta.romanLabel} — ${activeDegMeta.functionalRole}) in Song Key of ${refKeyCenter}`}
              >
                {activeNns.degree}{activeNns.quality} ({activeDegMeta.romanLabel})
              </span>
              <h2
                className="text-base font-console font-bold text-white"
                data-testid="available-grips-header-title"
                title={`All playable fretboard positions and pedal/lever combinations for ${chord.name}`}
              >
                {chord.name} · {positions.length} Grips
              </h2>
              <span className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[11px] font-mono text-amber-300 font-semibold">
                {(CHORD_FORMULAS[chordType]?.intervals || ['1', '3', '5']).join('–')}
              </span>
              {positions.length !== allPositions.length && (
                <span
                  className="text-xs font-mono text-slate-400 tabular-nums"
                  title={`Displaying ${positions.length} filtered voicings out of ${allPositions.length} total positions`}
                >
                  (of {allPositions.length})
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap font-mono text-xs">
              <button
                type="button"
                data-testid="toggle-grip-filters-drawer-btn"
                onClick={() => setShowFiltersDrawer(prev => !prev)}
                className={`px-2.5 py-1 rounded-md border text-[11px] font-bold cursor-pointer transition-colors ${
                  showFiltersDrawer || hasActiveFilterOrGrip
                    ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                🎛 Filters{hasActiveFilterOrGrip ? ' (Active)' : ''} {showFiltersDrawer ? '▴' : '▾'}
              </button>

              {/* Inline Active Filter Chips when collapsed */}
              {!showFiltersDrawer && grabFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => onGrabFilterChange('all')}
                  className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-[10.5px] font-bold cursor-pointer"
                >
                  {activeVoicingSpec?.shortBadge || grabFilter} ×
                </button>
              )}
              {!showFiltersDrawer && bassFilter !== 'any' && (
                <button
                  type="button"
                  onClick={() => onBassFilterChange?.('any')}
                  className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[10.5px] font-bold cursor-pointer"
                >
                  Bass: {bassFilter} ×
                </button>
              )}
              {!showFiltersDrawer && pedalFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setPedalFilter('all')}
                  className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-200 text-[10.5px] font-bold cursor-pointer"
                >
                  Pulls: {pedalFilter} ×
                </button>
              )}
              {!showFiltersDrawer && fretZoneFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setFretZoneFilter('all')}
                  className="px-2 py-0.5 rounded-full bg-sky-500/20 border border-sky-400/50 text-sky-200 text-[10.5px] font-bold cursor-pointer"
                >
                  Zone: {fretZoneFilter} ×
                </button>
              )}

              {hasActiveFilterOrGrip && (
                <button
                  type="button"
                  data-testid="clear-active-grip-filter-btn"
                  onClick={() => {
                    onGrabFilterChange('all');
                    setPedalFilter('all');
                    setFretZoneFilter('all');
                    onBassFilterChange?.('any');
                    onToggleSlants?.(false);
                    onClearActiveGrip?.();
                  }}
                  className="px-2.5 py-1 rounded-md bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/60 text-[11px] font-mono font-extrabold text-rose-200 cursor-pointer transition-colors"
                  title="Clear active grip spotlight and reset all voicing, inversion, pull, zone, and slant filters"
                >
                  ✕ Clear Filters
                </button>
              )}
            </div>
          </div>

          {/* Unified Grip Filter Bar: Voicing Type | Inversion | Pulls | Zone | Bar Slants (Collapsible on mobile, visible on desktop or when expanded) */}
          <div
            className={`${showFiltersDrawer ? 'flex' : 'hidden md:flex'} flex-wrap items-center gap-2 font-mono text-xs`}
            data-testid="stage3-unified-grip-filter-bar"
          >
            {/* 1. Voicing Type Dropdown (#selectVoicingType) + Compact [ⓘ] Spec Pill */}
            <div
              className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-950 border border-slate-800"
              role="group"
              aria-label="Voicing Type Filter"
              data-testid="filter-group-voicing-size"
            >
              <label
                htmlFor="selectVoicingType"
                className="px-1.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400 select-none"
              >
                Voicing:
              </label>
              <select
                id="selectVoicingType"
                aria-label="Voicing Type"
                data-testid="select-voicing-type"
                value={grabFilter}
                onChange={e => {
                  const nextVal = e.target.value as GrabFilter;
                  onGrabFilterChange(nextVal);
                  const spec = VOICING_TYPE_CATALOG[nextVal];
                  if (spec) {
                    showStudioToast(
                      `Voicing: ${spec.label} (${spec.shortBadge}) — Formula: ${spec.formula}`,
                      { icon: '🎛', duration: 2400 }
                    );
                  }
                }}
                className="py-1 px-2 rounded bg-slate-900 border border-emerald-500/40 text-xs font-bold text-emerald-300 cursor-pointer"
                title="Filter grips by 14 jazz, country, shell, rootless, quartal, cluster, or spread voicing architectures"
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
                      { icon: 'ⓘ', duration: 3000 }
                    )
                  }
                  title={`${activeVoicingSpec.label} (${activeVoicingSpec.shortBadge}) · Formula: ${activeVoicingSpec.formula} · ${activeVoicingSpec.description}`}
                  className="px-1.5 py-0.5 rounded bg-emerald-950/70 border border-emerald-500/40 text-[10px] font-bold text-emerald-300 cursor-pointer"
                >
                  ⓘ {activeVoicingSpec.shortBadge}
                </button>
              )}
            </div>

            {/* 2. Inversion / Bass Filter (Relocated from Stage 1) */}
            {onBassFilterChange && (
              <div
                className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-950 border border-slate-800 shrink-0"
                role="group"
                aria-label="Inversion Filter"
                data-testid="filter-group-inversion"
              >
                <span className="px-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-400 select-none">
                  Inversion:
                </span>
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
                    className={`px-2 py-0.5 rounded font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      bassFilter === inv.id
                        ? 'bg-amber-500 text-slate-950 font-bold'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {inv.label}
                  </button>
                ))}
                <select
                  aria-label="Slash Bass Note"
                  value={bassFilter.startsWith('note:') ? bassFilter : ''}
                  onChange={e => onBassFilterChange(e.target.value || 'any')}
                  className={`py-0.5 px-1.5 rounded bg-slate-900 border text-[11px] font-bold cursor-pointer ${
                    bassFilter.startsWith('note:')
                      ? 'border-amber-400 text-amber-300'
                      : 'border-slate-700 text-slate-400'
                  }`}
                  title="Filter to slash-chord grips with a specific concert pitch in the lowest bass voice"
                >
                  <option value="">/Slash...</option>
                  {getChromaticScaleForKey(rootNote).map(n => (
                    <option key={n} value={`note:${n}`}>
                      /{n} Bass
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* 3. Pulls (Mechanics) */}
            <div
              className="inline-flex items-center p-1 rounded-lg bg-slate-950 border border-slate-800 shrink-0"
              role="group"
              aria-label="Mechanics Filter"
              data-testid="filter-group-mechanics"
            >
              <span className="px-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 select-none">
                Pulls:
              </span>
              {[
                { id: 'all', label: 'All', tip: 'Show all open and pedal/lever voicings across the neck' },
                { id: 'open', label: 'Open', tip: 'Show only pedals-up (no floor pedals or knee levers engaged) positions' },
                { id: 'pedals', label: 'Pedals', tip: 'Show only voicings that use floor pedals or knee levers' },
                { id: 'latched', label: 'Active', tip: 'Filter strictly to voicings matching your currently engaged pedals/levers in the Pedal Bay' }
              ].map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPedalFilter((pedalFilter === p.id && p.id !== 'all' ? 'all' : p.id) as any)}
                  title={p.tip}
                  className={`px-2 py-0.5 rounded font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    pedalFilter === p.id ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {/* 4. Zone */}
            <div
              className="inline-flex items-center p-1 rounded-lg bg-slate-950 border border-slate-800 tabular-nums shrink-0"
              role="group"
              aria-label="Fret Zone Filter"
              data-testid="filter-group-fret-zone"
            >
              <span className="px-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 select-none">
                Zone:
              </span>
              {[
                { id: 'all', label: 'All', tip: 'Show voicings across the full first octave (Frets 0–11)' },
                { id: 'low', label: 'Low (0–4)', tip: 'Filter to low-register voicings (Frets 0–4)' },
                { id: 'mid', label: 'Mid (5–9)', tip: 'Filter to mid-neck sweet spot voicings (Frets 5–9)' },
                { id: 'high', label: 'High (10+)', tip: 'Filter to upper-register voicings (Fret 10 and above)' }
              ].map(z => (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setFretZoneFilter((fretZoneFilter === z.id && z.id !== 'all' ? 'all' : z.id) as any)}
                  title={z.tip}
                  className={`px-2 py-0.5 rounded font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    fretZoneFilter === z.id ? 'bg-sky-600 text-white font-bold' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {z.label}
                </button>
              ))}
            </div>

            {/* 5. Bar Slants (Relocated from Stage 1) */}
            {onToggleSlants && (
              <div
                className="inline-flex items-center p-1 rounded-lg bg-slate-950 border border-slate-800 shrink-0"
                role="group"
                aria-label="Bar Slants Filter"
                data-testid="filter-group-bar-slants"
              >
                <span className="px-1.5 text-[10px] font-bold uppercase tracking-wider text-purple-400 select-none">
                  ╱╲ Slants:
                </span>
                {[
                  { id: 'off', label: 'Off', slant: false, span: maxSlantSpan },
                  { id: '1', label: '±1f', slant: true, span: 1 },
                  { id: '2', label: '±2f', slant: true, span: 2 }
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
                      className={`px-2 py-0.5 rounded font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        isAct
                          ? 'bg-purple-600 text-white font-bold'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {sl.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {positions.length === 0 ? (
          <div className="p-6 text-center rounded-lg bg-slate-950/60 border border-slate-800 space-y-2">
            <p className="text-xs text-slate-400">
              No voicings match the current filter combination for {chord.name}.
            </p>
            <button
              type="button"
              onClick={() => {
                onGrabFilterChange('all');
                setPedalFilter('all');
                setFretZoneFilter('all');
                onBassFilterChange?.('any');
                onToggleSlants?.(false);
              }}
              title="Reset all voicing, inversion, pedal, and fret zone filters to show all available voicings"
              className="px-3 py-1.5 rounded-md bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white cursor-pointer"
            >
              Reset Voicing Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:flex sm:flex-wrap gap-2.5">
            {positions.map((grip, gIdx) => (
              <GripCard
                key={`${grip.fret}-${grip.mechLabel}-${grip.strings.join('.')}-${gIdx}`}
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
                onSelectGrip={onSelectGrip}
                onStampGripToTab={onStampGripToTab}
                onStampGripToChart={onStampGripToChart}
                onSendGripToProgression={onSendGripToProgression}
              />
            ))}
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
  // ===========================================================================
  if (scaleView === 'bh4note') {
    const pathwayData =
      fourStrEngine === 'diatonic7th'
        ? buildDiatonic7th4NotePathway(new Scale(rootNote, scaleType), psg, bhStringGroup)
        : buildBarryHarris4NotePathway(scale, psg, bhStringGroup);
    const steps = pathwayData.steps || [];

    const systemBadgeLabel =
      fourStrEngine === 'diatonic7th'
        ? '7-Step Diatonic 7th Chords (Drop 2 / Close)'
        : pathwayData.isDominant7Dim
        ? '8-Step Barry Harris Dom7-Dim (I7 ↔ vii°7)'
        : pathwayData.isMinor6Dim
        ? '8-Step Barry Harris Minor 6th-Dim (Im6 ↔ vii°7)'
        : '8-Step Barry Harris Major 6th-Dim (I6 ↔ vii°7)';

    const headerTitle =
      fourStrEngine === 'diatonic7th'
        ? `${rootNote} ${getScaleDisplayName(scaleType)} — 7-Step Diatonic 7th Pathway`
        : `${scale.rootName} ${
            pathwayData.isDominant7Dim
              ? 'Dominant 7th Diminished'
              : pathwayData.isMinor6Dim
              ? 'Minor 6th Diminished'
              : 'Major 6th Diminished'
          } — 8-Step Pathway`;

    return (
      <div className="console-unit p-4 space-y-4" data-testid="bh-4note-harmonized-view">
        {/* Top Header + 2-Way Harmonization Engine Switch + 4-String Group Selector */}
        <div className="flex flex-col gap-3 pb-3 border-b border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 font-mono text-[11px] font-extrabold">
                {systemBadgeLabel}
              </span>
              <h2 className="text-base font-console font-bold text-white">
                {headerTitle}
              </h2>
            </div>

            <div className="flex items-center gap-2 flex-wrap font-mono text-xs">
              <label htmlFor="bhStringGroupSelect" className="text-[11px] font-bold text-sky-400">
                4-String Group:
              </label>
              <select
                id="bhStringGroupSelect"
                aria-label="4-String Group"
                data-testid="bh-string-group-select"
                value={bhStringGroup}
                onChange={e => setBhStringGroup(e.target.value)}
                className="py-1 px-2.5 rounded-md bg-slate-950 border border-sky-500/50 text-xs font-bold text-white cursor-pointer"
              >
                {bhGroupOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 2-Way Harmonization Engine Switch */}
          <div
            className="flex flex-wrap items-center justify-between gap-2"
            data-testid="harmonized-4note-engine-switch"
          >
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-slate-950 border border-slate-800 font-mono text-xs">
              <span className="px-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-400 select-none">
                Engine:
              </span>
              <button
                type="button"
                data-testid="engine-switch-bh6dim-btn"
                onClick={() => setFourStrEngine('bh6dim')}
                className={`min-h-[42px] sm:min-h-0 px-2.5 py-1 rounded font-bold transition-colors cursor-pointer touch-manipulation ${
                  fourStrEngine === 'bh6dim'
                    ? 'bg-amber-500 text-slate-950 font-extrabold shadow-xs'
                    : 'text-slate-300 hover:text-white'
                }`}
                title="8-Note Barry Harris 6th/7th-Diminished System: alternates Tonic 6th/m6/7th inversions (1,3,5,6) with vii°7 passing diminished voicings (2°,4°,b6°,7°)"
              >
                🎩 Barry Harris 6th-Dim (8-Step: 6th ↔ vii°7)
              </button>
              <button
                type="button"
                data-testid="engine-switch-diatonic7th-btn"
                onClick={() => setFourStrEngine('diatonic7th')}
                className={`min-h-[42px] sm:min-h-0 px-2.5 py-1 rounded font-bold transition-colors cursor-pointer touch-manipulation ${
                  fourStrEngine === 'diatonic7th'
                    ? 'bg-sky-600 text-white font-extrabold shadow-xs'
                    : 'text-slate-300 hover:text-white'
                }`}
                title="7-Step Diatonic 7th Chords: harmonizes every scale degree (I..vii) as a 4-note Drop 2 or 4-Way Close 7th chord along the selected 4-string set"
              >
                🎼 Diatonic 7th Chords (7-Step: Imaj7..viiø7)
              </button>
            </div>

            <span className="text-[11px] font-mono text-slate-400">
              {fourStrEngine === 'diatonic7th' ? (
                <>
                  Diatonic 4-note 7th chords (<strong className="text-sky-300">Drop 2 / Close</strong>) on{' '}
                  <strong className="text-white">{pathwayData.stringGroupLabel}</strong>
                </>
              ) : (
                <>
                  Tonic <strong className="text-emerald-300">{pathwayData.tonicChordSymbol}</strong> (1,3,5,6) ↔{' '}
                  <strong className="text-amber-300">
                    {pathwayData.dimChordSymbol} ({pathwayData.dom7b9Symbol})
                  </strong>{' '}
                  (2°,4°,♭6°,7°)
                </>
              )}
            </span>
          </div>
        </div>

        {/* Part 1 — Synchronized 7/8-Step Horizontal 10/12-String Tablature Pathway */}
        <div
          className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5"
          data-testid="bh-4note-pathway-staff"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
            <div className="text-xs font-bold text-sky-400">
              {steps.length}-Chord Tablature Pathway ({pathwayData.stringGroupLabel})
            </div>

            <div className="flex flex-wrap items-center gap-1.5 font-mono">
              <button
                type="button"
                data-testid="bh-play-pathway-btn"
                onClick={() => {
                  soundEngine.init();
                  onPlayHarmonizedPathway(steps, scale);
                }}
                className="min-h-[42px] sm:min-h-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer shadow-xs touch-manipulation"
                title={`Audition all ${steps.length} harmonized 4-note chords ascending up the neck`}
              >
                <Play className="w-3.5 h-3.5" />
                <span>Play {steps.length}-Chord Pathway</span>
              </button>

              <button
                type="button"
                data-testid="bh-send-to-tab-btn"
                onClick={() => {
                  if (onStampScaleRunToTab) {
                    onStampScaleRunToTab(
                      steps.map((st: any) => ({
                        grip: st.gripCandidate,
                        label: `${st.chordSymbol} (${st.scaleDegreeLabel})`
                      })),
                      `${headerTitle} (${steps.length} chords)`
                    );
                  } else {
                    steps.forEach((st: any) => {
                      onStampGripToTab(st.gripCandidate, `${st.chordSymbol} (${st.scaleDegreeLabel})`);
                    });
                  }
                }}
                className="min-h-[42px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-xs font-bold text-amber-300 cursor-pointer touch-manipulation"
                title={`Stamp all ${steps.length} 4-note voicings into Tab Writer`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Send to Tab Writer</span>
              </button>

              {onStampGripToChart && steps[0] && (
                <button
                  type="button"
                  data-testid="bh-send-to-chart-btn"
                  onClick={() => {
                    onStampGripToChart(steps[0].gripCandidate, `${scale.rootName} ${getScaleDisplayName(scale.type)} 4-Str Run`);
                  }}
                  className="min-h-[42px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-indigo-500/40 text-xs font-bold text-indigo-300 cursor-pointer touch-manipulation"
                  title="Stamp harmonized 4-note voicing to Chart Writer via Universal Target Picker"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Stamp to Chart</span>
                </button>
              )}

              {onSendGripToProgression && (
                <button
                  type="button"
                  data-testid="bh-send-to-prog-btn"
                  onClick={() => {
                    steps.forEach((st: any) => {
                      onSendGripToProgression(st.gripCandidate, st.chordSymbol);
                    });
                  }}
                  className="min-h-[42px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-cyan-500/40 text-xs font-bold text-cyan-300 cursor-pointer touch-manipulation"
                  title={`Append all ${steps.length} chords to Progression Lab`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Send to Progression Lab</span>
                </button>
              )}
            </div>
          </div>

          <div className="studio-scroll overflow-x-auto rounded border border-slate-800 bg-slate-900/90 p-2 font-mono text-[11px] tabular-nums">
            <div className="min-w-[640px]">
              {/* Degree & Chord Symbol Header Row */}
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
                        F{st.fret} · {st.mechLabel}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 10/12-String Tablature Rows with Sticky Left String Column */}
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

        {/* Part 2 — Interactive Degree Voicing Cards (Unbroken Single-Column Fingerboard Slices) */}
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
                    <span className="text-[10px] font-bold text-slate-300 truncate">
                      {st.inversionLabel}
                    </span>
                  </div>

                  <GripCard
                    grip={st.gripCandidate}
                    psg={psg}
                    markerStyle={markerStyle}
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
                    className="px-1.5 py-1 rounded bg-slate-900/90 border border-slate-800 text-[10px] font-mono text-amber-200/90 leading-snug"
                    title={st.borrowPivotHint}
                  >
                    💡 {st.borrowPivotHint}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ===========================================================================
  // SUB-VIEW 2: 🎶 2 & 3-Str Tracks ('harmonized') — Interactive Dyad & Triad Pathways
  // ===========================================================================
  if (scaleView === 'harmonized') {
    const harmData = findHarmonizedScaleTracks(scale, psg, harmonizedStrings);
    const tracks = harmData.degreeTracks || [];
    const pathways = harmData.pathways || [];
    const sisterInfo = harmData.sisterInfo;

    return (
      <div className="console-unit p-4 space-y-4" data-testid="harmonized-scale-tracks-view">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
          <h2
            className="text-base font-console font-bold text-white"
            title={`Harmonized dyad and triad scale pathways for ${scale.rootName} ${getScaleDisplayName(scale.type)}`}
          >
            {scale.rootName} {getScaleDisplayName(scale.type)} · 2 &amp; 3-String Harmonized Tracks
          </h2>
          {sisterInfo && (
            <button
              type="button"
              data-testid="toggle-sister-pairs-guide-btn"
              onClick={() => setShowSisterGuide(prev => !prev)}
              className="min-h-[42px] sm:min-h-0 px-2.5 py-1 rounded-md bg-slate-950 hover:bg-slate-900 border border-amber-500/40 text-xs font-mono font-bold text-amber-300 cursor-pointer touch-manipulation"
            >
              📘 Sister Pairs &amp; Pivot Guide {showSisterGuide ? '▴' : '▾'}
            </button>
          )}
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
              Scale Degree Breakdown &amp; Same-Pitch Pivots — Full Vertical Slices ({tracks.length} Degrees)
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
                    className="p-2 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5 flex flex-col w-full sm:w-auto"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] px-1 tabular-nums">
                      <span className={`px-1.5 py-0.5 rounded font-bold ${degRoleCss}`}>
                        {tr.degreeRoman} ({tr.degreeNoteName})
                      </span>
                      {b.altPivotText && (
                        <span
                          className="text-[10px] font-mono text-emerald-400 truncate max-w-[115px]"
                          title={b.altPivotText}
                        >
                          {b.altPivotText}
                        </span>
                      )}
                    </div>
                    <GripCard
                      grip={degreeGrip}
                      psg={psg}
                      markerStyle={markerStyle}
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
    );
  }

  // ===========================================================================
  // SUB-VIEW 4: 🗺 Full-Neck Map ('single') — Full-Neck Mastery Workbench
  //   Module A: Interactive Scale-Degree & Skeleton Spotlight Filter
  //   Module B: Nut-to-Octave Diagonal Express Pathways (Fret 0 -> Fret 15)
  //   Module C: Diatonic Chord Family & Parent Scale Reference Strip
  // ===========================================================================
  if (scaleView === 'single') {
    const allScaleToneRoles = scale.getAllToneTypes();
    const diagonalPathways = buildFullNeckDiagonalPathways(scale, psg);
    const diatonicFamily = buildScaleDiatonicChordFamily(scale);

    const handleSelectSkeletonPreset = (presetId: string) => {
      setActiveSkeletonPresetId(presetId);
      const preset = FULL_NECK_SKELETON_PRESETS.find(p => p.id === presetId);
      if (!preset || !preset.roles) {
        onScaleSpotlightRolesChange?.(null);
        return;
      }
      const nextSet = new Set<string>(
        allScaleToneRoles.filter(r => preset.roles!.includes(r))
      );
      onScaleSpotlightRolesChange?.(nextSet.size > 0 ? nextSet : null);
    };

    const handleToggleIndividualRole = (roleKey: string) => {
      setActiveSkeletonPresetId('custom');
      const currentSet =
        scaleSpotlightRoles && scaleSpotlightRoles.size > 0
          ? new Set<string>(scaleSpotlightRoles)
          : new Set<string>(allScaleToneRoles);
      if (currentSet.has(roleKey)) {
        currentSet.delete(roleKey);
      } else {
        currentSet.add(roleKey);
      }
      if (currentSet.size === 0 || currentSet.size === allScaleToneRoles.length) {
        setActiveSkeletonPresetId('all');
        onScaleSpotlightRolesChange?.(null);
      } else {
        onScaleSpotlightRolesChange?.(currentSet);
      }
    };

    return (
      <div className="console-unit p-4 space-y-4" data-testid="full-neck-map-workbench">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
          <h2 className="text-base font-console font-bold text-white">
            🗺 {scale.rootName} {getScaleDisplayName(scale.type)} · Full-Neck Map &amp; Diagonal Pathways
          </h2>
          {scaleSpotlightRoles && scaleSpotlightRoles.size > 0 && (
            <button
              type="button"
              onClick={() => {
                setActiveSkeletonPresetId('all');
                onScaleSpotlightRolesChange?.(null);
              }}
              className="px-2.5 py-1 rounded-md bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/60 text-xs font-mono font-bold text-rose-200 cursor-pointer"
            >
              ✕ Reset Degree Filter
            </button>
          )}
        </div>

        {/* MODULE A — Interactive Scale-Degree & Skeleton Spotlight Filter */}
        <div
          className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5"
          data-testid="full-neck-skeleton-filter-module"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-emerald-400">
              🎯 Module A · Scale-Degree &amp; Skeleton Spotlight Filter
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              Dims unselected degrees to 20% opacity on the 24-fret neck above
            </span>
          </div>

          {/* Quick Skeleton Presets */}
          <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
              Skeleton:
            </span>
            {FULL_NECK_SKELETON_PRESETS.map(preset => {
              const isAct =
                preset.id === 'all'
                  ? (!scaleSpotlightRoles || scaleSpotlightRoles.size === 0) && activeSkeletonPresetId === 'all'
                  : activeSkeletonPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  data-testid={`skeleton-preset-pill-${preset.id}`}
                  onClick={() => handleSelectSkeletonPreset(preset.id)}
                  title={preset.description}
                  className={`min-h-[42px] sm:min-h-0 px-2.5 py-1 rounded-md border text-[11px] font-bold transition-colors cursor-pointer touch-manipulation ${
                    isAct
                      ? 'bg-emerald-600 border-emerald-300 text-white shadow-xs'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Individual Scale Degree Toggles */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1 font-mono text-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
              Degrees:
            </span>
            {allScaleToneRoles.map((roleKey, idx) => {
              const isHighlighted =
                !scaleSpotlightRoles || scaleSpotlightRoles.size === 0 || scaleSpotlightRoles.has(roleKey);
              const degNum = scaleDegreeNumberMap[roleKey] || roleKey;
              const noteObj = scale.tones[idx]?.note;
              const noteLabel = noteObj ? noteObj.getName() : '';
              const roleCss = `${roleKey} ${String(roleKey).includes('°') ? 'dim-passing' : ''}`;
              return (
                <button
                  key={roleKey}
                  type="button"
                  data-testid={`degree-toggle-pill-${roleKey}`}
                  onClick={() => handleToggleIndividualRole(roleKey)}
                  title={`Toggle Degree ${degNum} (${noteLabel} — ${FUNCTION_NAMES[roleKey] || roleKey}) on the 24-fret neck`}
                  className={`min-h-[42px] sm:min-h-0 px-2.5 py-1 rounded-md font-extrabold text-[11px] transition-all cursor-pointer touch-manipulation ${roleCss} ${
                    isHighlighted
                      ? 'ring-2 ring-white/80 opacity-100 shadow-xs'
                      : 'opacity-30 hover:opacity-75'
                  }`}
                >
                  {degNum === '1' ? '1 (R)' : degNum} · {noteLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* MODULE B — Nut-to-Octave Diagonal Express Pathways (Fret 0 -> Fret 15) */}
        <div
          className="space-y-3"
          data-testid="full-neck-diagonal-pathways-module"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-sky-400">
              🚀 Module B · Nut-to-Octave Diagonal Express Pathways (Fret 0 → Fret 15)
            </h3>
          </div>

          <div className="space-y-3">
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
                  <div className="flex flex-wrap items-center gap-1.5 font-mono">
                    <button
                      type="button"
                      data-testid={`play-diagonal-run-btn-${dp.id}`}
                      onClick={() => {
                        soundEngine.init();
                        dp.steps.forEach((st, idx) => {
                          setTimeout(() => {
                            const tempPsg = psg.getCopy();
                            const act: Record<string, boolean> = {};
                            (st.mechList || []).forEach(m => { act[m] = true; });
                            tempPsg.applyActuatedState(act);
                            const cellD = tempPsg.getNoteAt(st.sIdx, st.fret);
                            if (cellD?.note) {
                              soundEngine.playNote(cellD.note, {
                                stringIdx: st.sIdx,
                                fret: st.fret,
                                duration: 0.45
                              });
                            }
                          }, idx * 210);
                        });
                      }}
                      className="min-h-[42px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer touch-manipulation"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Play Diagonal Run</span>
                    </button>

                    <button
                      type="button"
                      data-testid={`stamp-diagonal-run-btn-${dp.id}`}
                      onClick={() => {
                        const runGrips = dp.steps.map(st => {
                          const stringsArr = Array(psg.notes.length).fill(0);
                          stringsArr[st.sIdx] = st.role || 'R';
                          const tempPsg = psg.getCopy();
                          const act: Record<string, boolean> = {};
                          (st.mechList || []).forEach(m => { act[m] = true; });
                          tempPsg.applyActuatedState(act);
                          const g: GripCandidate = {
                            fret: st.fret,
                            isSlant: false,
                            mechList: st.mechList,
                            mechLabel: st.mechLabel,
                            strings: stringsArr,
                            stringFrets: stringsArr.map(r => (r ? st.fret : null)),
                            bassStringIdx: st.sIdx,
                            notesData: tempPsg.getNotesAt(st.fret)
                          };
                          return { grip: g, label: `${st.noteName} (${st.role})` };
                        });
                        if (onStampScaleRunToTab) {
                          onStampScaleRunToTab(runGrips, `${dp.name} (${dp.steps.length} notes)`);
                        } else {
                          runGrips.forEach(item => onStampGripToTab(item.grip, item.label));
                        }
                      }}
                      className="min-h-[42px] sm:min-h-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-xs font-bold text-amber-300 cursor-pointer touch-manipulation"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Send to Tab</span>
                    </button>
                  </div>
                </div>

                {/* Horizontal 10/12-String Tablature Strip with Sticky Left String Column */}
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
        </div>

        {/* MODULE C — Diatonic Chord Family & Parent Scale Reference Strip */}
        {diatonicFamily.length > 0 && (
          <div
            className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5"
            data-testid="full-neck-diatonic-chord-family-module"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-amber-400">
                🎹 Module C · Native Diatonic Chord Family ({scale.rootName} {getScaleDisplayName(scale.type)})
              </span>
              <span className="text-[11px] font-mono text-slate-400">
                Click any chord to spotlight on neck, or open its full voicings in Chord Explorer
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 font-mono">
              {diatonicFamily.map(item => (
                <div
                  key={item.degreeNumber}
                  data-testid={`diatonic-family-card-${item.degreeNumber}`}
                  onClick={() => {
                    const ch = new Chord(item.rootName, item.chordType, 'any');
                    const foundGrips = findChordPositions(ch, psg, false, 'all', false, 1, mutedStrings);
                    if (foundGrips[0]) {
                      onSelectGrip(foundGrips[0]);
                    }
                  }}
                  className="p-2.5 rounded-lg bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-sky-500/60 cursor-pointer flex flex-col justify-between gap-2 transition-colors"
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
      </div>
    );
  }

  // ===========================================================================
  // SUB-VIEW 1: 📦 5F Pockets ('pockets') — Filtered, FBView-Synced & Actionable
  // ===========================================================================
  const allPockets = findScalePockets(scale, psg, mutedStrings, false);
  const engagedMechKeys = Object.keys(psg.actuated).filter(k => psg.actuated[k]);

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
      // Ergonomic Score: favor full coverage + fewer pulls + sweet-spot fret zones
      const scoreA = a.coverage * 10 - a.mechList.length * 4 - (a.centerFret > 14 ? 3 : 0);
      const scoreB = b.coverage * 10 - b.mechList.length * 4 - (b.centerFret > 14 ? 3 : 0);
      return scoreB - scoreA || a.centerFret - b.centerFret;
    });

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
    <div className="console-unit p-4 space-y-3" data-testid="scale-pockets-workbench">
      {/* Header + Collapsible Pocket Filter Bar */}
      <div className="flex flex-col gap-2.5 pb-2.5 border-b border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <h2
              className="text-base font-console font-bold text-white"
              data-testid="scale-pockets-header-title"
              title={`5-Fret stationary scale pockets for ${scale.rootName} ${getScaleDisplayName(scale.type)}`}
            >
              {scale.rootName} {getScaleDisplayName(scale.type)} · {filteredPockets.length} Pockets
            </h2>
            {filteredPockets.length !== allPockets.length && (
              <span className="text-xs font-mono text-slate-400 tabular-nums">
                (of {allPockets.length})
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap font-mono text-xs">
            <button
              type="button"
              data-testid="toggle-pocket-filters-drawer-btn"
              onClick={() => setShowPocketFiltersDrawer(prev => !prev)}
              className={`min-h-[42px] sm:min-h-0 px-2.5 py-1 rounded-md border text-[11px] font-bold cursor-pointer transition-colors touch-manipulation ${
                showPocketFiltersDrawer || hasActivePocketFilter
                  ? 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              🎛 Filter Pockets ({filteredPockets.length}) {showPocketFiltersDrawer ? '▴' : '▾'}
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

      {filteredPockets.length === 0 ? (
        <div className="p-6 text-center rounded-lg bg-slate-950/60 border border-slate-800 space-y-2">
          <p className="text-xs text-slate-400">
            No 5-fret pockets match the current filter combination.
          </p>
          <button
            type="button"
            onClick={() => {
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
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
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
                data-testid={`scale-pocket-card-f${pk.centerFret}`}
                onClick={() => onSelectScalePocket(pk.centerFret, pk.validFrets, pk.mechList, scale)}
                title={`Click to spotlight Frets ${minF}–${maxF} (${pk.mechLabel}) on the neck and play the ascending ${scale.rootName} ${getScaleDisplayName(scale.type)} scale`}
                className={`p-3 rounded-lg border cursor-pointer space-y-2 transition-colors ${
                  isPocketSpotlighted
                    ? 'bg-sky-950/35 border-sky-400 ring-1 ring-sky-400/50'
                    : 'bg-slate-950 border-slate-800 hover:border-sky-500'
                }`}
              >
                {/* Top Card Header with Direct [ 🔊 ] and [ + Tab ] Actions */}
                <div className="flex items-center justify-between gap-1.5 font-mono text-xs tabular-nums">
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
                      className="font-bold text-amber-300 text-[11px] mr-0.5"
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
                      className="min-h-[42px] sm:min-h-0 px-2 py-1 rounded bg-slate-900 hover:bg-amber-500 text-amber-300 hover:text-slate-950 border border-amber-500/40 text-[10.5px] font-bold transition-colors cursor-pointer inline-flex items-center gap-0.5 touch-manipulation"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Tab</span>
                    </button>
                  </div>
                </div>

                {/* Single-Column Fingerboard Slice Mini-Grid Synced with fbView & Proportional String Heights */}
                <div className="grip-card-slice-column rounded border border-slate-800 bg-slate-900/90 overflow-hidden font-mono text-[10px] tabular-nums">
                  <div className="grid grid-cols-6 gap-1 px-1.5 py-1 bg-slate-950 text-slate-400 font-bold border-b border-slate-800 text-[9.5px]">
                    <span title="String Number">Str</span>
                    {pk.validFrets.map((f: number) => (
                      <span
                        key={f}
                        title={`Fret ${f}${f === pk.centerFret ? ' (Pocket Center Root Fret)' : ''}`}
                        className={`text-center ${f === pk.centerFret ? 'text-sky-300 underline font-extrabold' : ''}`}
                      >
                        F{f}
                      </span>
                    ))}
                  </div>
                  {Array.from({ length: psg.notes.length }, (_, s) => {
                    const hasActiveScaleToneOnString = pk.validFrets.some((f: number) => Boolean(pk.matrix[f]?.[s]));
                    if (!hasActiveScaleToneOnString) {
                      return (
                        <div
                          key={s}
                          className="grip-slice-string-row is-unplayed"
                          title={`String ${s + 1} (${psg.notes[s]}): No scale tones in this pocket`}
                        >
                          <span className="font-mono font-bold text-slate-400 z-10 bg-slate-950/90 pr-1">
                            S{s + 1}
                          </span>
                        </div>
                      );
                    }
                    return (
                      <div
                        key={s}
                        className="grip-slice-string-row is-played grid grid-cols-6 gap-1 items-center border-b border-slate-800/40 last:border-b-0"
                      >
                        <span className="text-slate-300 font-bold" title={`String ${s + 1} (${psg.notes[s]})`}>
                          S{s + 1}
                        </span>
                        {pk.validFrets.map((f: number) => {
                          const r = pk.matrix[f]?.[s];
                          if (!r) {
                            return (
                              <span
                                key={f}
                                title={`String ${s + 1}, Fret ${f}: Outside scale`}
                                className="text-center text-slate-700"
                              >
                                ·
                              </span>
                            );
                          }
                          const cellD = tempPsg.getNoteAt(s, f);
                          const nName = cellD?.note ? cellD.note.getName() : '';
                          const degStr = scaleDegreeNumberMap[String(r)] || String(r);
                          const cellLabel =
                            fbView === 'note'
                              ? nName
                              : fbView === 'interval'
                              ? degStr
                              : `${nName}·${degStr}`;
                          const rCss = `${r} ${String(r).includes('°') ? 'dim-passing' : ''} rounded`;
                          return (
                            <span
                              key={f}
                              title={`String ${s + 1}, Fret ${f}: ${cellD?.note?.getNameWithOctave() || nName} (${FUNCTION_NAMES[String(r)] || r})`}
                              className={`text-center px-0.5 py-0.2 font-extrabold text-[9px] leading-tight truncate ${rCss}`}
                            >
                              {cellLabel}
                            </span>
                          );
                        })}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ===========================================================================
// GripCard — Unbroken Single-Column Fingerboard Slice Across All Viewports
//   - Renders all 10 (or 12) strings (S1 at top through S10/S12 at bottom)
//   - Played strings (.grip-slice-string-row.is-played): min-height 22px with Note·Role pill + pull delta
//   - Unplayed strings (.grip-slice-string-row.is-unplayed): compressed 9px string-wire line preserving physical string-skip geometry
// ===========================================================================
const GripCard: React.FC<{
  grip: GripCandidate;
  psg: PedalSteelGuitar;
  chord?: Chord;
  songKeyCenter?: string;
  customTitle?: string;
  markerStyle?: MarkerStyle;
  isSelected: boolean;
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
  isSelected,
  onSelectGrip,
  onStampGripToTab,
  onStampGripToChart,
  onSendGripToProgression
}) => {
  const minFret = grip.fret;
  const maxFret = grip.isSlant && grip.maxFret !== undefined ? grip.maxFret : grip.fret;
  const fretCols: number[] = [];
  for (let f = minFret; f <= maxFret; f++) fretCols.push(f);

  const fretBadgeText = grip.isSlant && maxFret !== minFret ? `Fret ${minFret}–${maxFret}` : `Fret ${grip.fret}`;
  const suitInfo = SUIT_INLAY_MAP[grip.fret];
  const targetChord = grip.chord || chord;
  const chordTitle = customTitle || (targetChord ? targetChord.name : '');
  const cardNns = targetChord
    ? chordSlotToNnsItem(
        { root: targetChord.rootName, type: targetChord.type, bass: targetChord.bassFilter || 'any' },
        songKeyCenter || 'C'
      )
    : null;
  const cardDegMeta = cardNns ? getChromaticDegreeMeta(cardNns.degree, cardNns.quality) : null;
  const voicingBadge = grip.voicingBadgeLabel || grip.polychordLabel;

  // Collect active voices from lowest string (highest index) to highest string (lowest index)
  const activeVoices: { sIdx: number; role: string | number; noteName: string; fret: number; isBass: boolean; pulled: string }[] = [];
  for (let s = psg.notes.length - 1; s >= 0; s--) {
    const role = grip.strings[s];
    if (role) {
      const f = grip.stringFrets && grip.stringFrets[s] !== null && grip.stringFrets[s] !== undefined
        ? grip.stringFrets[s]!
        : grip.fret;
      const cellD = grip.notesData?.[s] || psg.getNoteAt(s, f);
      const nName = cellD?.note ? cellD.note.getNameWithOctave() : '';
      const pullingMechs = (grip.mechList || []).filter(m => psg.pedals[m]?.[s]);
      const pulled = pullingMechs.length > 0
        ? pullingMechs.map(m => m.replace('_Half', '½').replace('_Full', '')).join('+')
        : '';
      activeVoices.push({
        sIdx: s,
        role,
        noteName: nName,
        fret: f,
        isBass: grip.bassStringIdx === s,
        pulled
      });
    }
  }

  const cardTooltip = `${chordTitle ? `${chordTitle} — ` : ''}${fretBadgeText}${suitInfo ? ` (${suitInfo.name} Inlay ${suitInfo.symbol})` : ''} · Pedals/Levers: ${grip.mechLabel}${voicingBadge ? ` · Voicing: ${voicingBadge}` : ''} · Click to latch on fretboard and strum`;

  return (
    <div
      onClick={() => onSelectGrip(grip)}
      title={cardTooltip}
      data-testid={`grip-card-f${grip.fret}`}
      className={`${
        grip.isSlant ? 'w-full sm:w-[222px]' : 'w-full sm:w-[198px]'
      } shrink-0 p-2 rounded-lg border transition-colors cursor-pointer flex flex-col justify-between gap-1.5 overflow-hidden ${
        isSelected
          ? 'bg-sky-950/35 border-sky-400 ring-1 ring-sky-400/50'
          : 'bg-slate-950 border-slate-800 hover:border-sky-500/70'
      }`}
    >
      <div className="space-y-1.5">
        {/* Primary Card Header: Left = Chord Name & Quality + NNS Roman Pill, Right = Fret · Pedal/Lever + 1-tap [🔊] */}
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
                title={`${cardNns?.degree}${cardNns?.quality} (${cardDegMeta.romanLabel} — ${cardDegMeta.functionalRole})`}
              >
                {cardDegMeta.romanLabel}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1 shrink-0 text-right">
            <span className={`font-extrabold ${grip.isSlant ? 'text-purple-400' : 'text-sky-400'}`}>
              {fretBadgeText}
            </span>
            {suitInfo && (
              <span
                className={`text-[10px] font-serif leading-none ${suitInfo.color}`}
                title={`Fret ${grip.fret} Inlay: ${suitInfo.name}`}
              >
                {markerStyle === 'dots' ? suitInfo.dotSymbol : suitInfo.symbol}
              </span>
            )}
            <span className="text-slate-600">·</span>
            <span
              className="text-[10px] font-bold text-amber-300 truncate max-w-[54px]"
              title={`Pedals / Knee Levers: ${grip.mechLabel}`}
            >
              {grip.mechLabel}
            </span>
            <button
              type="button"
              data-testid="grip-card-audition-btn"
              onClick={e => {
                e.stopPropagation();
                soundEngine.init();
                onSelectGrip(grip);
              }}
              className="p-0.5 rounded bg-slate-900 hover:bg-sky-600 text-sky-300 hover:text-white border border-slate-700 transition-colors cursor-pointer"
              title="Audition & latch this voicing on the neck"
              aria-label="Audition grip"
            >
              <Volume2 className="w-3 h-3" />
            </button>
          </div>
        </div>

        {/* Classified Voicing Type Tag Pill */}
        {voicingBadge && (
          <div className="flex items-center justify-between gap-1">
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

        {/* Unbroken Single-Column Fingerboard Slice (All Viewports: S1..S10/12 with Proportional String Scaling) */}
        <div
          className="grip-card-slice-column rounded border border-slate-800 bg-slate-950 overflow-hidden tabular-nums"
          data-testid="grip-card-fingerboard-slice"
        >
          <div className="flex items-center bg-slate-900 border-b border-slate-800 text-[9px] font-mono uppercase text-slate-400">
            <div
              className="w-7 shrink-0 px-0.5 py-0.5 font-bold text-sky-400 text-center border-r border-slate-800"
              title="String Number"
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
                    F{f}{fSuit ? <span className={`ml-0.5 ${fSuit.color}`}>{markerStyle === 'dots' ? fSuit.dotSymbol : fSuit.symbol}</span> : null}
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
              const role = grip.strings[s];
              const targetFretForStr =
                grip.stringFrets && grip.stringFrets[s] !== null && grip.stringFrets[s] !== undefined
                  ? grip.stringFrets[s]
                  : grip.fret;
              const pullingMechs = (grip.mechList || []).filter(m => psg.pedals[m]?.[s]);

              if (!role) {
                return (
                  <div
                    key={s}
                    data-testid={`grip-slice-row-s${s + 1}`}
                    data-played="false"
                    className="grip-slice-string-row is-unplayed font-mono"
                    title={`String ${s + 1} (Open: ${Note.formatNoteString(psg.notes[s])}) — Unplayed string`}
                  >
                    <span className="font-bold text-slate-400 z-10 bg-slate-950/90 pr-1">
                      S{s + 1}
                    </span>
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
                  data-played="true"
                  className="grip-slice-string-row is-played bg-slate-900/80 text-[9.5px] font-mono"
                >
                  <div
                    className="w-6 shrink-0 font-bold text-slate-200 text-left pr-1 border-r border-slate-800/80"
                    title={`String ${s + 1} (Open Tuning: ${Note.formatNoteString(psg.notes[s])})`}
                  >
                    S{s + 1}
                  </div>
                  <div className="flex-1 flex items-center justify-center px-1">
                    {fretCols.map(colFret => {
                      if (targetFretForStr === colFret) {
                        const cellD = grip.notesData?.[s] || psg.getNoteAt(s, colFret);
                        const nName = cellD?.note ? cellD.note.getName() : '';
                        const fullNote = cellD?.note ? cellD.note.getNameWithOctave() : '';
                        const isBass = grip.bassStringIdx === s;
                        const roleCss = `${role} ${String(role).includes('°') ? 'dim-passing' : ''}`;
                        return (
                          <div
                            key={colFret}
                            title={`String ${s + 1}, Fret ${colFret}: ${fullNote} — ${FUNCTION_NAMES[String(role)] || role}${isBass ? ' (Lowest Bass Note)' : ''}`}
                            className={`fret-cell ${s >= 5 ? 'wound-string' : ''} flex-1 flex items-center justify-center py-0.5 px-0.5`}
                            style={{ '--wire-h': `${(1.1 + s * 0.12).toFixed(2)}px` } as any}
                          >
                            <span
                              className={`note-pill px-1.5 py-0.2 rounded font-extrabold text-[9px] leading-tight whitespace-nowrap ${roleCss} ${
                                isBass ? 'bass-anchor-ring' : ''
                              }`}
                            >
                              {nName}·{role}
                            </span>
                          </div>
                        );
                      }
                      return (
                        <div
                          key={colFret}
                          title={`String ${s + 1}, Fret ${colFret}: Slant offset`}
                          className={`fret-cell ${s >= 5 ? 'wound-string' : ''} flex-1 flex items-center justify-center py-0.5 px-0.5`}
                          style={{ '--wire-h': `${(1.1 + s * 0.12).toFixed(2)}px` } as any}
                        >
                          <span className="note-pill text-[8px] text-slate-600/60">─</span>
                        </div>
                      );
                    })}
                  </div>
                  <div
                    className="w-11 shrink-0 pl-1 text-right border-l border-slate-800/80 truncate"
                    title={pullTooltip}
                  >
                    {pullTag}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-1 pt-1.5 border-t border-slate-800/80 text-[10px] font-mono tabular-nums w-full">
        <div className="flex items-center justify-between gap-1 w-full">
          <span
            className="text-slate-400 truncate text-[9.5px]"
            title={`${activeVoices.length} sounding strings · Lowest bass voice on String ${(grip.bassStringIdx ?? 0) + 1}`}
          >
            {activeVoices.length}v · Bass S{(grip.bassStringIdx ?? 0) + 1}
          </span>
          <span className="text-[9px] text-slate-500 truncate">
            F{grip.fret}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 w-full">
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              onSelectGrip(grip);
            }}
            className="sm:hidden min-h-[42px] px-1.5 py-1 rounded bg-sky-600 hover:bg-sky-500 font-bold text-white text-[10px] text-center whitespace-nowrap cursor-pointer touch-manipulation"
            title="Strum and latch this grip on the neck"
          >
            ▶ Strum
          </button>
          {onSendGripToProgression && (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                onSendGripToProgression(grip, chordTitle);
              }}
              className="hidden sm:block px-1 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-cyan-500/40 font-bold text-cyan-300 text-[9.5px] text-center whitespace-nowrap cursor-pointer"
              title="Append this chord to Progression Lab"
            >
              + Prog
            </button>
          )}
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              onStampGripToTab(grip, chordTitle);
            }}
            className="min-h-[42px] sm:min-h-0 px-1 py-1 sm:py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 font-bold text-amber-300 text-[10px] sm:text-[9.5px] text-center whitespace-nowrap cursor-pointer touch-manipulation"
            title="Stamp this chord voicing into the active beat column of the Tab Writer"
          >
            + Tab
          </button>
          {onStampGripToChart && (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                onStampGripToChart(grip, chordTitle);
              }}
              className="hidden sm:block px-1 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-indigo-500/40 font-bold text-indigo-300 text-[9.5px] text-center whitespace-nowrap cursor-pointer"
              title="Stamp this chord voicing into the active measure of Chart Writer"
            >
              + Chart
            </button>
          )}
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
                        ? `Swapped to Stationary Pivot @ F${st.fret}(${st.mechLabel}) — Click to revert to F${st.originalFret}(${st.originalMechLabel})`
                        : `Click to swap this step in place to Stationary Pedal Pivot: ${st.altPivotText}`
                    }
                  >
                    {st.isSwappedPivot
                      ? `✓ Pivot F${st.fret}(${st.mechLabel})`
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

