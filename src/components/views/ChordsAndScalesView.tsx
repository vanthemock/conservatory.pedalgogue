import React from 'react';
import { LayoutGrid, List, Plus, Play } from 'lucide-react';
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
  nnsChordItemToChordSlot,
  PedalSteelGuitar,
  CHROMATIC_SMART,
  getChromaticScaleForKey,
  getSmartKeySignatureMeta,
  Note
} from '../../utils/musicTheory';
import { getChromaticDegreeMeta } from '../../utils/chartStudioEngine';
import {
  ModularSection,
  ModuleLayoutToolbar,
  useModuleLayout,
  ModuleLayoutConfig
} from '../ModularSection';

const DEFAULT_CHORDS_SCALES_LAYOUT: ModuleLayoutConfig[] = [
  { id: 'nns_key_ribbon', title: 'Song Key Chord Family & Nashville 1–7 Explorer Ribbon', defaultCollapsed: true },
  { id: 'primary_voicings', title: 'Available Fretboard Grips, Pockets & Harmonized Pathways', defaultCollapsed: false }
];

interface ChordsAndScalesViewProps {
  currentNeck: NeckType;
  psg: PedalSteelGuitar;
  activeMode: WorkstationMode;
  rootNote: string;
  chordType: string;
  bassFilter: string;
  grabFilter: GrabFilter;
  onGrabFilterChange: (filter: GrabFilter) => void;
  scaleType: string;
  scaleView: ScaleView;
  harmonizedStrings: string;
  isReverseLookup: boolean;
  analyzedFret: number;
  highlightedFret: number;
  includeSlants: boolean;
  maxSlantSpan: number;
  mutedStrings: Set<number>;
  activeGripOverride: GripCandidate | null;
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
  grabFilter,
  onGrabFilterChange,
  scaleType,
  scaleView,
  harmonizedStrings,
  isReverseLookup,
  analyzedFret,
  highlightedFret,
  includeSlants,
  maxSlantSpan,
  mutedStrings,
  activeGripOverride,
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
  const [pinnedSongKey, setPinnedSongKey] = React.useState<string | null>(null);
  const refKeyCenter = pinnedSongKey || rootNote || 'C';
  const layout = useModuleLayout('pedalgogue_layout_chords_scales_v2', DEFAULT_CHORDS_SCALES_LAYOUT);

  const isScale = activeMode === 'scale';
  const targetFret = analyzedFret >= 0 ? analyzedFret : highlightedFret;

  // 1. Reverse Fret Scan Mode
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
          found.push({
            fret: targetFret,
            isSlant: false,
            mechList: Object.keys(psg.actuated).filter(m => psg.actuated[m]),
            mechLabel: Object.keys(psg.actuated).filter(m => psg.actuated[m]).join(' + ') || 'Open',
            strings: ev.strings,
            stringFrets: ev.strings.map((role: any) => role ? targetFret : null),
            bassStringIdx: ev.bassStringIdx,
            bassMidi: ev.bassMidi,
            score: ev.score,
            notesData,
            chord: c
          });
        }
      });
    });

    found.sort((a, b) => (b.score || 0) - (a.score || 0));

    return (
      <div className="console-unit p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <h2 className="text-base font-console font-bold text-white">
              Fret {targetFret} Reverse Chord Lookup ({found.length})
            </h2>
            <p className="text-xs text-slate-400">
              Showing chords playable at Fret {targetFret} with your currently engaged pedals and levers as full vertical fretboard slices.
            </p>
          </div>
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

  // 2. Chords Explorer View
  if (!isScale) {
    const chord = new Chord(rootNote, chordType, bassFilter);
    // Pass respectActiveMechs = (pedalFilter === 'latched') so clicking a chord card with pedals
    // NEVER makes the rest of the chord cards disappear unless the user explicitly filters to 'latched'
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
      if (fretZoneFilter === 'mid' && (g.fret < 5 || g.fret > 8)) return false;
      if (fretZoneFilter === 'high' && g.fret < 9) return false;
      return true;
    });

    const activeNns = chordSlotToNnsItem({ root: rootNote, type: chordType, bass: bassFilter }, refKeyCenter);
    const activeDegMeta = getChromaticDegreeMeta(activeNns.degree, activeNns.quality);

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-end">
          <ModuleLayoutToolbar
            onExpandAll={layout.expandAll}
            onCollapseAll={layout.collapseAll}
            onResetLayout={layout.resetLayout}
          />
        </div>
        {layout.order.map((sectionId, idx) => {
          if (sectionId === 'nns_key_ribbon') {
            return (
              <ModularSection
                key={sectionId}
                id={sectionId}
                title={`Key of ${refKeyCenter} — Diatonic Chords (1–7)`}
                badge={`${activeNns.degree}${activeNns.quality} (${activeDegMeta.romanLabel})`}
                isCollapsed={Boolean(layout.collapsed[sectionId])}
                onToggleCollapse={() => layout.toggleCollapse(sectionId)}
                onMoveUp={() => layout.moveSection(sectionId, 'up')}
                onMoveDown={() => layout.moveSection(sectionId, 'down')}
                isFirst={idx === 0}
                isLast={idx === layout.order.length - 1}
                onDragStart={layout.handleDragStart}
                onDragOver={layout.handleDragOver}
                onDrop={layout.handleDrop}
              >
                <div className="p-3 space-y-2 font-mono text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <select
                        value={refKeyCenter}
                        onChange={e => setPinnedSongKey(e.target.value)}
                        title="Choose a Song Key Center (1 = I) to explore all diatonic, secondary dominant, and borrowed chords in that key"
                        className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-300 font-bold text-xs cursor-pointer"
                      >
                        {CHROMATIC_SMART.map(k => {
                          const kMeta = getSmartKeySignatureMeta(k);
                          return (
                            <option key={k} value={k}>
                              Song Key: {k} ({kMeta.signatureBadge} · 1 = {k})
                            </option>
                          );
                        })}
                      </select>
                      {refKeyCenter !== rootNote && (
                        <button
                          type="button"
                          onClick={() => setPinnedSongKey(null)}
                          className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] text-sky-300 font-bold cursor-pointer"
                          title={`Sync Song Key back to your selected root note (${rootNote})`}
                        >
                          Sync Key to {rootNote}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { deg: '1', qual: '', label: '1 (I)', role: 'Tonic' },
                      { deg: '2', qual: '-', label: '2- (ii)', role: 'Predom' },
                      { deg: '3', qual: '-', label: '3- (iii)', role: 'Mediant' },
                      { deg: '4', qual: '', label: '4 (IV)', role: 'Subdom' },
                      { deg: '5', qual: '7', label: '57 (V7)', role: 'Dom7' },
                      { deg: '6', qual: '-', label: '6- (vi)', role: 'Rel Min' },
                      { deg: '4', qual: '-', label: '4- (iv)', role: 'Borrowed iv' },
                      { deg: 'b7', qual: '', label: 'b7 (bVII)', role: 'Backdoor' },
                      { deg: '2', qual: '7', label: '27 (V7/V)', role: 'Sec Dom' }
                    ].map(item => {
                      const meta = getChromaticDegreeMeta(item.deg, item.qual);
                      const slot = nnsChordItemToChordSlot(
                        { id: item.label, degree: item.deg, quality: item.qual },
                        refKeyCenter
                      );
                      const isCurr = slot.root === rootNote && slot.type === chordType;
                      const chordNameDisplay = `${slot.root}${
                        slot.type === 'M' ? '' : slot.type === 'dom7' ? '7' : slot.type
                      }`;
                      return (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => {
                            setPinnedSongKey(refKeyCenter);
                            onSelectRootAndQuality?.(slot.root, slot.type);
                          }}
                          style={{
                            backgroundColor: isCurr ? meta.colorHex : meta.bgSoftHex,
                            borderColor: isCurr ? '#ffffff' : meta.borderHex
                          }}
                          className={`px-2.5 py-1 rounded-md border text-[11px] font-bold text-white transition-transform cursor-pointer flex items-center gap-1.5 ${
                            isCurr ? 'scale-105 ring-1 ring-white shadow' : 'hover:scale-102'
                          }`}
                          title={`Load ${chordNameDisplay} — ${item.label} in Key of ${refKeyCenter} (${meta.functionalRole} · ${meta.steelPivotHint})`}
                        >
                          <span>{item.label}</span>
                          <span className="text-amber-300 font-extrabold">→ {chordNameDisplay}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </ModularSection>
            );
          }

          return (
            <ModularSection
              key={sectionId}
              id={sectionId}
              title={`${chord.name} — ${positions.length} Grips`}
              badge={`${activeDegMeta.functionalRole} (${activeDegMeta.romanLabel})`}
              isCollapsed={Boolean(layout.collapsed[sectionId])}
              onToggleCollapse={() => layout.toggleCollapse(sectionId)}
              onMoveUp={() => layout.moveSection(sectionId, 'up')}
              onMoveDown={() => layout.moveSection(sectionId, 'down')}
              isFirst={idx === 0}
              isLast={idx === layout.order.length - 1}
              onDragStart={layout.handleDragStart}
              onDragOver={layout.handleDragOver}
              onDrop={layout.handleDrop}
            >
              <div className="p-4 space-y-3.5 min-h-[420px]" data-testid="primary-voicings-container">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      style={{ backgroundColor: activeDegMeta.colorHex, borderColor: activeDegMeta.borderHex }}
                      className="px-2 py-0.5 rounded-md border font-console font-black text-xs text-white shadow-xs"
                      title={`Scale Degree ${activeNns.degree}${activeNns.quality} (${activeDegMeta.romanLabel} — ${activeDegMeta.functionalRole}) in Song Key of ${refKeyCenter} · Pivot: ${activeDegMeta.steelPivotHint}`}
                    >
                      {activeNns.degree}{activeNns.quality} ({activeDegMeta.romanLabel})
                    </span>
                    <h2
                      className="text-base font-console font-bold text-white"
                      data-testid="available-grips-header-title"
                      title={`All playable fretboard positions and pedal/lever combinations for ${chord.name}`}
                    >
                      {chord.name}{' '}
                      <span className="text-xs font-mono text-amber-300 font-semibold">
                        ({(CHORD_FORMULAS[chordType]?.intervals || ['1', '3', '5']).join('–')})
                      </span>{' '}
                      · {positions.length} Grips
                    </h2>
                    {positions.length !== allPositions.length && (
                      <span
                        className="text-xs font-mono text-slate-400 tabular-nums"
                        title={`Displaying ${positions.length} filtered voicings out of ${allPositions.length} total positions`}
                      >
                        (of {allPositions.length})
                      </span>
                    )}
                  </div>

                  {/* Three Labeled Segmented Controls: Size | Pulls | Zone (Horizontal scroll strip on mobile, wrap on desktop) */}
                  <div className="flex items-center gap-2 overflow-x-auto max-w-full studio-scroll pb-1 sm:pb-0 sm:flex-wrap font-mono">
                    {/* 1. Size */}
                    <div
                      className="inline-flex items-center p-0.5 rounded-lg bg-slate-950 border border-slate-800 text-xs shrink-0"
                      role="group"
                      aria-label="Voicing Size Filter"
                      data-testid="filter-group-voicing-size"
                    >
                      <span className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 select-none">
                        Size:
                      </span>
                      {[
                        { id: 'all', label: 'All', tip: 'Show full multi-string chord grips across all available strings' },
                        { id: '4', label: '4', tip: 'Trim each grip to a 4-string right-hand grab (Thumb, Index, Middle, Ring)' },
                        { id: '3', label: '3', tip: 'Trim each grip to a 3-string right-hand triad grab (Thumb, Index, Middle)' },
                        { id: 'shell', label: 'Shell', tip: 'Isolate essential harmonic shell tones (Root, 3rd, and 7th/6th)' }
                      ].map(b => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => onGrabFilterChange((grabFilter === b.id && b.id !== 'all' ? 'all' : b.id) as GrabFilter)}
                          title={b.tip}
                          className={`px-2 py-1 rounded-md font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            grabFilter === b.id ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {b.label}
                        </button>
                      ))}
                    </div>

                    {/* 2. Pulls */}
                    <div
                      className="inline-flex items-center p-0.5 rounded-lg bg-slate-950 border border-slate-800 text-xs shrink-0"
                      role="group"
                      aria-label="Mechanics Filter"
                      data-testid="filter-group-mechanics"
                    >
                      <span className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 select-none">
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
                          className={`px-2 py-1 rounded-md font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            pedalFilter === p.id ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>

                    {/* 3. Zone */}
                    <div
                      className="inline-flex items-center p-0.5 rounded-lg bg-slate-950 border border-slate-800 text-xs tabular-nums shrink-0"
                      role="group"
                      aria-label="Fret Zone Filter"
                      data-testid="filter-group-fret-zone"
                    >
                      <span className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 select-none">
                        Zone:
                      </span>
                      {[
                        { id: 'all', label: 'All', tip: 'Show voicings across the full first octave (Frets 0–11)' },
                        { id: 'low', label: 'Low', tip: 'Filter to low-register voicings (Frets 0–4)' },
                        { id: 'mid', label: 'Mid', tip: 'Filter to mid-neck sweet spot voicings (Frets 5–8)' },
                        { id: 'high', label: 'High', tip: 'Filter to upper-register voicings (Fret 9 and above)' }
                      ].map(z => (
                        <button
                          key={z.id}
                          type="button"
                          onClick={() => setFretZoneFilter((fretZoneFilter === z.id && z.id !== 'all' ? 'all' : z.id) as any)}
                          title={z.tip}
                          className={`px-2 py-1 rounded-md font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            fretZoneFilter === z.id ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {z.label}
                        </button>
                      ))}
                    </div>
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
                      }}
                      title="Reset all grab, pedal, and fret zone filters to show all available voicings"
                      className="px-3 py-1.5 rounded-md bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white cursor-pointer"
                    >
                      Reset Voicing Filters
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2.5">
                    {positions.map((grip, gIdx) => (
                      <GripCard
                        key={`${grip.fret}-${grip.mechLabel}-${gIdx}`}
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
            </ModularSection>
          );
        })}
      </div>
    );
  }


  // 3. Scales View (5-Fret Pockets vs Harmonized Pairs)
  const scale = new Scale(rootNote, scaleType);

  if (scaleView === 'harmonized') {
    const harmData = findHarmonizedScaleTracks(scale, psg, harmonizedStrings);
    const tracks = harmData.degreeTracks || [];
    const pathways = harmData.pathways || [];
    const sisterInfo = harmData.sisterInfo;

    return (
      <div className="console-unit p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
          <div>
            <h2
              className="text-base font-console font-bold text-white"
              title={`Harmonized dyad and triad scale pathways for ${scale.rootName} ${scale.type}`}
            >
              {scale.rootName} {scale.type} — Harmonized Scale Pathways
            </h2>
            <p className="text-xs text-slate-400">
              Explore authentic pedal steel linear dyad and triad runs with sister-pair roadmap comparisons.
            </p>
          </div>
        </div>

        {sisterInfo && (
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
                return (
                  <div
                    key={tr.degreeIdx}
                    className="p-2 rounded-xl bg-slate-950/90 border border-slate-800 space-y-1.5 flex flex-col"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] px-1 tabular-nums">
                      <span className={`px-1.5 py-0.5 rounded font-bold ${tr.degreeRole}`}>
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
        <div>
          <h2
            className="text-base font-console font-bold text-white"
            title={`5-Fret stationary scale pockets for ${scale.rootName} ${scale.type}`}
          >
            {scale.rootName} {scale.type} — 5-Fret Scale Pockets ({pockets.length})
          </h2>
          <p className="text-xs text-slate-400">
            Click any 5-fret scale pocket card to engage its pedals, highlight the 5-fret box on the neck, and audition the scale.
          </p>
        </div>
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
                title={`Click to highlight Frets ${pk.validFrets[0]}–${pk.validFrets[pk.validFrets.length - 1]} (${pk.mechLabel}) on the neck and play the ascending ${scale.rootName} ${scale.type} scale`}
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
                        return (
                          <span
                            key={f}
                            title={r ? `String ${s + 1}, Fret ${f}: Interval Role ${FUNCTION_NAMES[String(r)] || r}` : `String ${s + 1}, Fret ${f}: Outside scale`}
                            className={`text-center px-0.5 font-bold ${
                              r ? `${r} rounded` : 'text-slate-700'
                            }`}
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
}> = ({ grip, psg, chord, songKeyCenter = 'C', customTitle, markerStyle = 'suits', isSelected, onSelectGrip, onStampGripToTab, onStampGripToChart, onSendGripToProgression }) => {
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

  const cardTooltip = `${chordTitle ? `${chordTitle} — ` : ''}${fretBadgeText}${suitInfo ? ` (${suitInfo.name} Inlay ${suitInfo.symbol})` : ''} · Pedals/Levers: ${grip.mechLabel} · Click to latch on fretboard and strum`;

  // Full Vertical Fretboard Slice Card View (Realistic Fret Width)
  return (
    <div
      onClick={() => onSelectGrip(grip)}
      title={cardTooltip}
      data-testid={`grip-card-f${grip.fret}`}
      className={`${
        grip.isSlant ? 'w-full sm:w-[216px]' : 'w-full sm:w-[192px]'
      } shrink-0 p-2 rounded-lg border transition-colors cursor-pointer flex flex-col justify-between gap-1.5 overflow-hidden ${
        isSelected
          ? 'bg-sky-950/35 border-sky-400 ring-1 ring-sky-400/50'
          : 'bg-slate-950 border-slate-800 hover:border-sky-500/70'
      }`}
    >
      <div className="space-y-1.5">
        {/* Primary Card Header: Left = Chord Name & Quality + NNS Roman Pill, Right = Fret · Pedal/Lever */}
        <div className="flex items-center justify-between gap-1 font-mono text-[10.5px] tabular-nums">
          <div className="flex items-center gap-1 min-w-0">
            {chordTitle && (
              <span
                data-testid="grip-card-chord-name"
                className="font-console font-extrabold text-[14px] leading-tight text-white truncate"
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
              className="text-[10px] font-bold text-amber-300 truncate max-w-[68px]"
              title={`Pedals / Knee Levers: ${grip.mechLabel}`}
            >
              {grip.mechLabel}
            </span>
          </div>
        </div>

        {/* Narrow Fret-Proportional Matrix Table */}
        <div className="rounded border border-slate-800 bg-slate-950 overflow-hidden tabular-nums">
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
                        return (
                          <div
                            key={colFret}
                            title={`String ${s + 1}, Fret ${colFret}: ${fullNote} — ${FUNCTION_NAMES[String(role)] || role}${isBass ? ' (Lowest Bass Note)' : ''}`}
                            className={`fret-cell ${s >= 5 ? 'wound-string' : ''} flex-1 flex items-center justify-center py-0.5 px-0.5 border-x border-slate-800/50`}
                            style={{ '--wire-h': `${(1.1 + s * 0.12).toFixed(2)}px` } as any}
                          >
                            <span
                              className={`note-pill px-1 py-0.2 rounded font-extrabold text-[8.5px] leading-tight whitespace-nowrap ${role} ${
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
                    stringFrets: stringsArr.map(r => r ? st.fret : null),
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
                    stringFrets: stringsArr.map(r => r ? st.fret : null),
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
                          stringFrets: stringsArr.map(r => r ? st.fret : null),
                          bassStringIdx: st.cellNotes[st.cellNotes.length - 1].sIdx,
                          notesData: psg.getNotesAt(st.fret)
                        });
                      }}
                      title={`String ${s + 1}, Fret ${st.fret}${pullSuffix}: ${hitCell.data.note.getNameWithOctave()} (${FUNCTION_NAMES[String(role)] || role})`}
                      className="flex-1 min-w-[68px] text-center cursor-pointer py-0.5 snap-center"
                    >
                      <span className={`px-1.5 py-0.5 rounded font-extrabold text-[10px] ${role}`}>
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
                      stringFrets: stringsArr.map(r => r ? st.fret : null),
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
