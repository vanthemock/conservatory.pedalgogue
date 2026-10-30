import React from 'react';
import { Plus, Play, Volume2 } from 'lucide-react';
import {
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
  onSelectGrip: (grip: GripCandidate) => void;
  onSelectScalePocket: (fret: number, validFrets: number[], mechList: string[], scaleObj: Scale) => void;
  onStampGripToTab: (grip: GripCandidate, label?: string) => void;
  onStampGripToChart?: (grip: GripCandidate, label?: string) => void;
  onSendGripToProgression?: (grip: GripCandidate, label?: string) => void;
  onPlayHarmonizedPathway: (steps: any[], scaleObj: Scale) => void;
  onSelectRootAndQuality?: (root: string, quality: string) => void;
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
  onSelectGrip,
  onSelectScalePocket,
  onStampGripToTab,
  onStampGripToChart,
  onSendGripToProgression,
  onPlayHarmonizedPathway,
  onSelectRootAndQuality
}) => {
  const [pedalFilter, setPedalFilter] = React.useState<'all' | 'open' | 'pedals' | 'latched'>('all');
  const [fretZoneFilter, setFretZoneFilter] = React.useState<'all' | 'low' | 'mid' | 'high'>('all');
  const [showFiltersDrawer, setShowFiltersDrawer] = React.useState<boolean>(false);
  const [showSisterGuide, setShowSisterGuide] = React.useState<boolean>(false);

  const bhGroupOptions = BARRY_HARRIS_STRING_GROUPS;
  const [bhStringGroup, setBhStringGroup] = React.useState<string>(bhGroupOptions[0]?.value || 'auto');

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
          <div className="flex flex-wrap gap-2.5">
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
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5">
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
  // 3. Scales View: (A) 4-Note Harmonized Barry Harris 6th-Dim, (B) Harmonized Pairs, (C) 5-Fret Pockets
  // ===========================================================================
  const effectiveBhScaleType =
    scaleView === 'bh4note' && scaleType !== 'bhMajor6Dim' && scaleType !== 'bhMinor6Dim'
      ? scaleType.toLowerCase().includes('minor')
        ? 'bhMinor6Dim'
        : 'bhMajor6Dim'
      : scaleType;
  const scale = new Scale(rootNote, effectiveBhScaleType);

  if (scaleView === 'bh4note') {
    const bhData = buildBarryHarris4NotePathway(scale, psg, bhStringGroup);
    const steps = bhData.steps || [];

    return (
      <div className="console-unit p-4 space-y-4" data-testid="bh-4note-harmonized-view">
        {/* Top Header + 4-String Group Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 font-mono text-[11px] font-extrabold">
                8-Note Bebop / 6th-Diminished System
              </span>
              <h2 className="text-base font-console font-bold text-white">
                {scale.rootName} {bhData.isMinor6Dim ? 'Minor 6th Diminished' : 'Major 6th Diminished'} — 4-Note Harmonized Pathway
              </h2>
            </div>
            <p className="text-xs text-slate-400">
              Alternates Tonic <strong className="text-emerald-300">{bhData.tonicChordSymbol}</strong> chord inversions on Degrees{' '}
              <strong className="text-white">1, 3, 5, 6</strong> with{' '}
              <strong className="text-amber-300">
                {bhData.dimChordSymbol} (rootless {bhData.dom7b9Symbol})
              </strong>{' '}
              diminished passing voicings on Degrees <strong className="text-amber-300">2°, 4°, ♭6°, 7°</strong>.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap font-mono text-xs">
            <label className="text-[11px] font-bold text-sky-400">4-String Group:</label>
            <select
              aria-label="Barry Harris 4-String Group"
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

        {/* Part 1 — Synchronized 8-Step Horizontal 10/12-String Tablature Pathway */}
        <div
          className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5"
          data-testid="bh-4note-pathway-staff"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
            <div>
              <div className="text-xs font-bold text-sky-400">
                8-Chord Alternating {bhData.tonicChordSymbol} / {bhData.dimChordSymbol} Tablature Pathway ({bhData.stringGroupLabel})
              </div>
              <p className="text-[11px] text-slate-400">
                Click any column or card below to latch its pedals/levers on the Fretboard and hear the 4-voice chord.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 font-mono">
              <button
                type="button"
                data-testid="bh-play-pathway-btn"
                onClick={() => {
                  soundEngine.init();
                  onPlayHarmonizedPathway(steps, scale);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer shadow-xs"
                title="Audition all 8 alternating 6th and diminished 7th chords ascending up the neck"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Play 8-Chord Pathway</span>
              </button>

              <button
                type="button"
                data-testid="bh-send-to-tab-btn"
                onClick={() => {
                  steps.forEach(st => {
                    onStampGripToTab(st.gripCandidate, `${st.chordSymbol} (${st.scaleDegreeLabel})`);
                  });
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-xs font-bold text-amber-300 cursor-pointer"
                title="Stamp all 8 Barry Harris 4-note voicings into the Tab Writer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Send to Tab Writer</span>
              </button>

              {onSendGripToProgression && (
                <button
                  type="button"
                  data-testid="bh-send-to-prog-btn"
                  onClick={() => {
                    steps.forEach(st => {
                      onSendGripToProgression(st.gripCandidate, st.chordSymbol);
                    });
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-cyan-500/40 text-xs font-bold text-cyan-300 cursor-pointer"
                  title="Append all 8 alternating 6th and diminished chords to Progression Lab"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Send to Progression Lab</span>
                </button>
              )}
            </div>
          </div>

          <div className="studio-scroll overflow-x-auto rounded border border-slate-800 bg-slate-900/90 p-2 font-mono text-[11px] tabular-nums">
            <div className="min-w-[660px]">
              {/* Degree & Chord Symbol Header Row */}
              <div className="flex items-center border-b border-slate-800 pb-1.5 mb-1 text-[10px] font-bold">
                <div className="w-20 shrink-0 text-sky-400 sticky left-0 z-10 bg-slate-900 pr-1 border-r border-slate-800">
                  Step / Deg
                </div>
                {steps.map((st, idx) => {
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

              {/* 10/12-String Tablature Rows */}
              {Array.from({ length: psg.notes.length }, (_, s) => (
                <div key={s} className="flex items-center border-b border-slate-800/40 last:border-b-0">
                  <div
                    className="w-20 shrink-0 text-[10px] font-bold text-slate-400 sticky left-0 z-10 bg-slate-900 pr-1 border-r border-slate-800"
                    title={`String ${s + 1} (Open: ${psg.notes[s]})`}
                  >
                    S{s + 1} <span className="text-slate-500">{psg.notes[s]}</span>
                  </div>
                  {steps.map((st, idx) => {
                    const hitCell = st.cellNotes.find(c => c.sIdx === s);
                    if (hitCell && hitCell.data?.note) {
                      const pulling = (st.mechList || []).filter(m => psg.pedals[m]?.[s]);
                      const pullSuffix = pulling.length
                        ? `(${pulling.map(m => m.replace('_Half', '½').replace('_Full', '')).join('+')})`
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

        {/* Part 2 — 8 Interactive Degree Voicing Cards (Full Vertical Slices) */}
        <div className="space-y-2.5 pt-1" data-testid="bh-8-degree-cards-grid">
          <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400 font-mono">
            8-Degree Alternating Tonic 6th &amp; Diminished 7th Voicing Cards ({steps.length} Steps)
          </h3>
          <div className="flex flex-wrap gap-3 items-start">
            {steps.map(st => {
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

  if (scaleView === 'harmonized') {
    const harmData = findHarmonizedScaleTracks(scale, psg, harmonizedStrings);
    const tracks = harmData.degreeTracks || [];
    const pathways = harmData.pathways || [];
    const sisterInfo = harmData.sisterInfo;

    return (
      <div className="console-unit p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
          <h2
            className="text-base font-console font-bold text-white"
            title={`Harmonized dyad and triad scale pathways for ${scale.rootName} ${getScaleDisplayName(scale.type)}`}
          >
            {scale.rootName} {getScaleDisplayName(scale.type)} · Harmonized Scale Pathways
          </h2>
          {sisterInfo && (
            <button
              type="button"
              data-testid="toggle-sister-pairs-guide-btn"
              onClick={() => setShowSisterGuide(prev => !prev)}
              className="px-2.5 py-1 rounded-md bg-slate-950 hover:bg-slate-900 border border-amber-500/40 text-xs font-mono font-bold text-amber-300 cursor-pointer"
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
            onPlayRun={() => onPlayHarmonizedPathway(pw.steps, scale)}
          />
        ))}

        {tracks.length > 0 && (
          <div className="space-y-2.5 pt-2 border-t border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-sky-400">
              Scale Degree Breakdown &amp; Same-Pitch Pivots — Full Vertical Slices ({tracks.length} Degrees)
            </h3>
            <div className="flex flex-wrap gap-3 items-start">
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
                    className="p-2 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5 flex flex-col"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] px-1 tabular-nums">
                      <span className={`px-1.5 py-0.5 rounded font-bold ${degRoleCss}`}>
                        {tr.degreeRoman} ({tr.degreeNoteName})
                      </span>
                      {b.altPivotText && (
                        <span
                          className="text-[10px] font-mono text-emerald-400 truncate max-w-[90px]"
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

  // 5-Fret Scale Pockets (pass respectActiveMechs = false so clicking a pocket card with pedals keeps all pockets visible)
  const pockets = findScalePockets(scale, psg, mutedStrings, false);

  return (
    <div className="console-unit p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
        <h2
          className="text-base font-console font-bold text-white"
          data-testid="scale-pockets-header-title"
          title={`5-Fret stationary scale pockets for ${scale.rootName} ${getScaleDisplayName(scale.type)}`}
        >
          {scale.rootName} {getScaleDisplayName(scale.type)} · {pockets.length} Pockets
        </h2>
      </div>

      {pockets.length === 0 ? (
        <div className="p-4 text-xs text-slate-400">
          No complete 5-fret pockets found for this scale with current constraints.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {pockets.map((pk, idx) => {
            const suitInfo = SUIT_INLAY_MAP[pk.centerFret];
            const fretRangeText = `Frets ${pk.validFrets[0]}–${pk.validFrets[pk.validFrets.length - 1]} · Root @ F${pk.centerFret}`;
            return (
              <div
                key={`${pk.centerFret}-${pk.mechLabel}-${idx}`}
                onClick={() => onSelectScalePocket(pk.centerFret, pk.validFrets, pk.mechList, scale)}
                title={`Click to highlight Frets ${pk.validFrets[0]}–${pk.validFrets[pk.validFrets.length - 1]} (${pk.mechLabel}) on the neck and play the ascending ${scale.rootName} ${getScaleDisplayName(scale.type)} scale`}
                className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 hover:border-sky-500 cursor-pointer space-y-2.5 transition-colors"
              >
                <div className="flex items-center justify-between font-mono text-xs tabular-nums">
                  <span className="font-bold text-sky-400">
                    {fretRangeText} {suitInfo ? <span className={suitInfo.color}>{markerStyle === 'dots' ? suitInfo.dotSymbol : suitInfo.symbol}</span> : null}
                  </span>
                  <span className="font-bold text-amber-300" title={`Engaged pedals/levers for this pocket: ${pk.mechLabel}`}>
                    {pk.mechLabel}
                  </span>
                </div>
                <div className="bg-slate-900/90 p-2 rounded border border-slate-800 font-mono text-[10px] space-y-0.5 tabular-nums">
                  <div className="grid grid-cols-6 gap-1 text-slate-400 font-bold border-b border-slate-800 pb-0.5">
                    <span title="String Number">Str</span>
                    {pk.validFrets.map(f => (
                      <span
                        key={f}
                        title={`Fret ${f}${f === pk.centerFret ? ' (Pocket Center Root Fret)' : ''}`}
                        className={`text-center ${f === pk.centerFret ? 'text-sky-300 underline font-extrabold' : ''}`}
                      >
                        F{f}
                      </span>
                    ))}
                  </div>
                  {Array.from({ length: psg.notes.length }, (_, s) => (
                    <div key={s} className="grid grid-cols-6 gap-1 items-center">
                      <span className="text-slate-400" title={`String ${s + 1} (${psg.notes[s]})`}>
                        S{s + 1}
                      </span>
                      {pk.validFrets.map(f => {
                        const r = pk.matrix[f]?.[s];
                        const rCss = r ? `${r} ${String(r).includes('°') ? 'dim-passing' : ''} rounded` : 'text-slate-700';
                        return (
                          <span
                            key={f}
                            title={r ? `String ${s + 1}, Fret ${f}: Interval Role ${FUNCTION_NAMES[String(r)] || r}` : `String ${s + 1}, Fret ${f}: Outside scale`}
                            className={`text-center px-0.5 font-bold ${rCss}`}
                          >
                            {r || '·'}
                          </span>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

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

        {/* Mobile Compact Active-Strings-Only Strip (< 640px) */}
        <div className="sm:hidden rounded border border-slate-800 bg-slate-900/90 p-1.5 flex flex-wrap gap-1 font-mono text-[9.5px] tabular-nums">
          {activeVoices
            .slice()
            .reverse()
            .map(v => {
              const roleCss = `${v.role} ${String(v.role).includes('°') ? 'dim-passing' : ''}`;
              return (
                <span
                  key={v.sIdx}
                  className={`px-1.5 py-0.5 rounded font-bold ${roleCss} ${v.isBass ? 'bass-anchor-ring' : ''}`}
                >
                  S{v.sIdx + 1}:{v.noteName.replace(/\d+$/, '')}·{v.role}
                </span>
              );
            })}
        </div>

        {/* Narrow Fret-Proportional Matrix Table (Desktop & Tablet >= 640px) */}
        <div className="hidden sm:block rounded border border-slate-800 bg-slate-950 overflow-hidden tabular-nums">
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
              className="w-10 shrink-0 px-1 py-0.5 text-right text-slate-400 border-l border-slate-800"
              title="Active Pedal / Knee Lever Semitone Pull on String"
            >
              Pull
            </div>
          </div>

          <div className="divide-y divide-slate-800/60">
            {Array.from({ length: psg.notes.length }, (_, s) => {
              const role = grip.strings[s];
              const targetFretForStr =
                grip.stringFrets && grip.stringFrets[s] !== null && grip.stringFrets[s] !== undefined
                  ? grip.stringFrets[s]
                  : grip.fret;
              const pullingMechs = (grip.mechList || []).filter(m => psg.pedals[m]?.[s]);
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
                  className={`flex items-center text-[9px] font-mono ${
                    role ? 'bg-slate-900/75' : 'bg-slate-950/60 opacity-60'
                  }`}
                >
                  <div
                    className={`w-7 shrink-0 px-0.5 py-0.5 font-bold text-center border-r border-slate-800 ${
                      role ? 'text-slate-200' : 'text-slate-500'
                    }`}
                    title={`String ${s + 1} (Open Tuning: ${Note.formatNoteString(psg.notes[s])})`}
                  >
                    S{s + 1}
                  </div>
                  <div className="flex-1 flex items-stretch justify-center min-h-[17px] bg-slate-950/40">
                    {fretCols.map(colFret => {
                      if (role && targetFretForStr === colFret) {
                        const cellD = grip.notesData?.[s] || psg.getNoteAt(s, colFret);
                        const nName = cellD?.note ? cellD.note.getName() : '';
                        const fullNote = cellD?.note ? cellD.note.getNameWithOctave() : '';
                        const isBass = grip.bassStringIdx === s;
                        const roleCss = `${role} ${String(role).includes('°') ? 'dim-passing' : ''}`;
                        return (
                          <div
                            key={colFret}
                            title={`String ${s + 1}, Fret ${colFret}: ${fullNote} — ${FUNCTION_NAMES[String(role)] || role}${isBass ? ' (Lowest Bass Note)' : ''}`}
                            className={`fret-cell ${s >= 5 ? 'wound-string' : ''} flex-1 flex items-center justify-center py-0.5 px-0.5 border-x border-slate-800/50`}
                            style={{ '--wire-h': `${(1.1 + s * 0.12).toFixed(2)}px` } as any}
                          >
                            <span
                              className={`note-pill px-1 py-0.2 rounded font-extrabold text-[8.5px] leading-tight whitespace-nowrap ${roleCss} ${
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
                          title={`String ${s + 1}, Fret ${colFret}: Not played in this grip`}
                          className={`fret-cell ${s >= 5 ? 'wound-string' : ''} flex-1 flex items-center justify-center py-0.5 px-0.5 border-x border-slate-800/30`}
                          style={{ '--wire-h': `${(1.1 + s * 0.12).toFixed(2)}px` } as any}
                        >
                          <span className="note-pill text-[8px] text-slate-600/60">─</span>
                        </div>
                      );
                    })}
                  </div>
                  <div
                    className="w-10 shrink-0 px-0.5 py-0.5 text-right border-l border-slate-800/80 truncate"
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
            className="sm:hidden min-h-[38px] px-1.5 py-1 rounded bg-sky-600 hover:bg-sky-500 font-bold text-white text-[10px] text-center whitespace-nowrap cursor-pointer"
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
            className="min-h-[38px] sm:min-h-0 px-1 py-1 sm:py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 font-bold text-amber-300 text-[10px] sm:text-[9.5px] text-center whitespace-nowrap cursor-pointer"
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

const HarmonizedPathwayStaff: React.FC<{
  pathway: any;
  scaleObj: Scale;
  psg: PedalSteelGuitar;
  onSelectGrip: (grip: GripCandidate) => void;
  onStampGripToTab: (grip: GripCandidate, label?: string) => void;
  onPlayRun: () => void;
}> = ({ pathway, scaleObj, psg, onSelectGrip, onStampGripToTab, onPlayRun }) => {
  return (
    <div className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
        <div>
          <div className="text-xs font-bold text-sky-400">{pathway.name}</div>
          <p className="text-xs text-slate-400">{pathway.subtitle || ''}</p>
        </div>
        <div className="flex items-center gap-1.5 font-mono">
          <button
            type="button"
            onClick={onPlayRun}
            title="Audition the entire harmonized scale pathway from Degree I to VII"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer"
          >
            <Play className="w-3 h-3" />
            <span>Play Run</span>
          </button>
          <button
            type="button"
            onClick={() => {
              pathway.steps.forEach((st: any) => {
                const stringsArr = Array(psg.notes.length).fill(0);
                st.cellNotes.forEach((c: any) => { stringsArr[c.sIdx] = scaleObj.contains(c.data) || 'R'; });
                onStampGripToTab(
                  {
                    fret: st.fret,
                    mechList: st.mechList,
                    mechLabel: st.mechLabel,
                    strings: stringsArr,
                    stringFrets: stringsArr.map(r => (r ? st.fret : null)),
                    bassStringIdx: st.cellNotes[st.cellNotes.length - 1].sIdx,
                    notesData: psg.getNotesAt(st.fret)
                  },
                  st.degreeRoman
                );
              });
            }}
            title="Stamp all steps of this harmonized scale run into the Tab Writer"
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-xs font-bold text-amber-300 cursor-pointer"
          >
            <Plus className="w-3 h-3" />
            <span>Stamp Run to Tab</span>
          </button>
        </div>
      </div>

      <div className="studio-scroll overflow-x-auto snap-x snap-proximity rounded border border-slate-800 bg-slate-900/90 p-2 font-mono text-[11px] tabular-nums">
        <div className="min-w-[580px]">
          {/* Degree Header Row */}
          <div className="flex items-center border-b border-slate-800 pb-1 mb-1 text-[10px] font-bold text-amber-300">
            <div className="w-16 shrink-0 text-sky-400 sticky left-0 z-10 bg-slate-900 pr-1 border-r border-slate-800" title="Scale Degree & Active Pedals">
              Degree
            </div>
            {pathway.steps.map((st: any, idx: number) => (
              <div
                key={idx}
                onClick={() => {
                  const stringsArr = Array(psg.notes.length).fill(0);
                  st.cellNotes.forEach((c: any) => { stringsArr[c.sIdx] = scaleObj.contains(c.data) || 'R'; });
                  onSelectGrip({
                    fret: st.fret,
                    isSlant: false,
                    mechList: st.mechList,
                    mechLabel: st.mechLabel,
                    strings: stringsArr,
                    stringFrets: stringsArr.map(r => (r ? st.fret : null)),
                    bassStringIdx: st.cellNotes[st.cellNotes.length - 1].sIdx,
                    notesData: psg.getNotesAt(st.fret)
                  });
                }}
                title={`Click to audition Degree ${st.degreeRoman} at Fret ${st.fret} (${st.mechLabel})`}
                className="flex-1 min-w-[68px] text-center cursor-pointer hover:text-white px-1 snap-center"
              >
                {st.degreeRoman} <span className="text-slate-400">({st.mechLabel})</span>
              </div>
            ))}
          </div>

          {/* String Lines */}
          {Array.from({ length: psg.notes.length }, (_, s) => (
            <div key={s} className="flex items-center border-b border-slate-800/40 last:border-b-0">
              <div
                className="w-16 shrink-0 text-[10px] font-bold text-slate-400 sticky left-0 z-10 bg-slate-900 pr-1 border-r border-slate-800"
                title={`String ${s + 1} (Open Tuning: ${psg.notes[s]})`}
              >
                S{s + 1} <span className="text-slate-500">{psg.notes[s]}</span>
              </div>
              {pathway.steps.map((st: any, idx: number) => {
                const hitCell = st.cellNotes?.find((c: any) => c.sIdx === s);
                if (hitCell && hitCell.data?.note) {
                  const pulling = (st.mechList || []).filter((m: string) => psg.pedals[m]?.[s]);
                  const pullSuffix = pulling.length ? `(${pulling.map((m: string) => m.replace('_Half', '½').replace('_Full', '')).join('+')})` : '';
                  const role = scaleObj.contains(hitCell.data) || 'R';
                  const roleCss = `${role} ${String(role).includes('°') ? 'dim-passing' : ''}`;
                  return (
                    <div
                      key={idx}
                      onClick={() => {
                        const stringsArr = Array(psg.notes.length).fill(0);
                        st.cellNotes.forEach((c: any) => { stringsArr[c.sIdx] = scaleObj.contains(c.data) || 'R'; });
                        onSelectGrip({
                          fret: st.fret,
                          isSlant: false,
                          mechList: st.mechList,
                          mechLabel: st.mechLabel,
                          strings: stringsArr,
                          stringFrets: stringsArr.map(r => (r ? st.fret : null)),
                          bassStringIdx: st.cellNotes[st.cellNotes.length - 1].sIdx,
                          notesData: psg.getNotesAt(st.fret)
                        });
                      }}
                      title={`String ${s + 1}, Fret ${st.fret}${pullSuffix}: ${hitCell.data.note.getNameWithOctave()} (${FUNCTION_NAMES[String(role)] || role})`}
                      className="flex-1 min-w-[68px] text-center cursor-pointer py-0.5 snap-center"
                    >
                      <span className={`px-1.5 py-0.5 rounded font-extrabold text-[10px] ${roleCss}`}>
                        {st.fret}{pullSuffix}
                      </span>
                    </div>
                  );
                }
                return (
                  <div key={idx} className="flex-1 min-w-[68px] text-center text-slate-700 py-0.5 snap-center">
                    ────
                  </div>
                );
              })}
            </div>
          ))}

          {/* Notes / Pivot Row */}
          <div className="flex items-center pt-1.5 mt-1 border-t border-slate-800 text-[9px] text-emerald-300">
            <div className="w-16 shrink-0 font-bold text-slate-400 sticky left-0 z-10 bg-slate-900 pr-1 border-r border-slate-800">Notes/Pivot</div>
            {pathway.steps.map((st: any, idx: number) => {
              const notesStr = (st.cellNotes || []).map((c: any) => c.data?.note?.getName() || '').join('+');
              return (
                <div
                  key={idx}
                  onClick={() => {
                    const stringsArr = Array(psg.notes.length).fill(0);
                    st.cellNotes.forEach((c: any) => { stringsArr[c.sIdx] = scaleObj.contains(c.data) || 'R'; });
                    onSelectGrip({
                      fret: st.fret,
                      isSlant: false,
                      mechList: st.mechList,
                      mechLabel: st.mechLabel,
                      strings: stringsArr,
                      stringFrets: stringsArr.map(r => (r ? st.fret : null)),
                      bassStringIdx: st.cellNotes[st.cellNotes.length - 1].sIdx,
                      notesData: psg.getNotesAt(st.fret)
                    });
                  }}
                  title={`Sounding notes: ${notesStr}${st.altPivotText ? ` · ${st.altPivotText}` : ''}`}
                  className="flex-1 min-w-[68px] text-center px-1 cursor-pointer"
                >
                  <div className="font-bold text-slate-200">{notesStr}</div>
                  {st.altPivotText && <div className="text-amber-300 truncate">{st.altPivotText}</div>}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
