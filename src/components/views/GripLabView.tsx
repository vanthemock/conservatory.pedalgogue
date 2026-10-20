import React from 'react';
import { GripCandidate } from '../../types/pedalSteel';
import { Chord, PedalSteelGuitar, CHROMATIC_SHARP, chordSlotToNnsItem } from '../../utils/musicTheory';
import { getChromaticDegreeMeta } from '../../utils/chartStudioEngine';
import { soundEngine } from '../../services/soundEngine';
import { VerticalGripSlice } from '../VerticalGripSlice';
import { ModularSection, ModuleLayoutToolbar, useModuleLayout } from '../ModularSection';

interface GripLabViewProps {
  psg: PedalSteelGuitar;
  selectedStrings: Record<number, number>;
  onSelectStrings: (map: Record<number, number>) => void;
  highlightedFret: number;
  onFretChange: (fret: number) => void;
  activeLensChord: Chord | null;
  onSelectLensChord: (chord: Chord) => void;
  onStampGripToTab: (grip: GripCandidate, label?: string) => void;
  onStampGripToChart?: (grip: GripCandidate, label?: string) => void;
}

const DEFAULT_GRIP_LAB_MODULES = ['selected_grip', 'direct_matches', 'rootless_matches'];

export const GripLabView: React.FC<GripLabViewProps> = ({
  psg,
  selectedStrings,
  onSelectStrings,
  highlightedFret,
  onFretChange,
  activeLensChord,
  onSelectLensChord,
  onStampGripToTab,
  onStampGripToChart
}) => {
  const [gripKeyCenter, setGripKeyCenter] = React.useState<string>('G');
  const layout = useModuleLayout('grip_lab', DEFAULT_GRIP_LAB_MODULES);

  const sKeys = Object.keys(selectedStrings).map(Number).sort((a, b) => a - b);
  const activeEntries = sKeys.map(sIdx => {
    const f = selectedStrings[sIdx];
    const d = psg.getNoteAt(sIdx, f);
    const pullingMechs = Object.keys(psg.actuated).filter(m => psg.actuated[m] && psg.pedals[m]?.[sIdx]);
    return {
      stringIdx: sIdx,
      fret: f,
      note: d.note,
      delta: d.delta,
      pullingMechs
    };
  }).filter(e => e.note !== null);

  let bassEntry = activeEntries[0] || null;
  activeEntries.forEach(e => {
    if (e.note && bassEntry?.note && e.note.num < bassEntry.note.num) {
      bassEntry = e;
    }
  });

  const uniquePCs = [...new Set(activeEntries.map(e => e.note!.getPitchClass()))];
  const directMatches: any[] = [];
  const rootlessMatches: any[] = [];

  const ALL_QUALS = [
    'M', 'm', '6', 'm6', '6/9', 'm6/9', 'aug', 'dim', 'dom7', 'M7', 'm7',
    'm7b5', 'dim7', 'm(maj7)', '7sus4', 'dom9', 'maj9', 'm9', 'm11', 'dom13',
    'maj13', 'm13', '13sus4', 'maj7s11', 'maj7s5', '7b5', '7s5', '7b9', '7s9', '7s11', '7alt'
  ];
  const CHROMATIC = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

  if (activeEntries.length >= 2) {
    CHROMATIC.forEach(rName => {
      const rootPCVal = ((new Chord(rName, 'M').rootNote.num % 12) + 12) % 12;
      const rootPresent = uniquePCs.includes(rootPCVal);

      ALL_QUALS.forEach(q => {
        const c = new Chord(rName, q, 'any');
        const rolesForEntries = activeEntries.map(e => c.contains(e.note));
        if (rolesForEntries.some(r => !r)) return;

        const presentRoleSet = new Set(rolesForEntries);
        const hitEssentials = c.essentialTones.filter(req => presentRoleSet.has(req));
        const totalTonesInDef = c.tones.length;

        if (rootPresent && hitEssentials.length === c.essentialTones.length) {
          const bassRole = c.contains(bassEntry.note);
          let invLabel = 'Root Position';
          if (bassRole === 'M3' || bassRole === 'm3' || bassRole === 'P4') invLabel = '1st Inv (3rd)';
          else if (bassRole === 'P5' || bassRole === 'd5' || bassRole === 'A5') invLabel = '2nd Inv (5th)';
          else if (bassRole === 'm7' || bassRole === 'M7' || bassRole === 'd7' || bassRole === 'M6') invLabel = '3rd Inv (7th/6th)';
          else if (bassRole !== 'R') invLabel = `${bassRole} Bass`;

          const score = (presentRoleSet.size * 22) - (totalTonesInDef - presentRoleSet.size) * 6 + (bassRole === 'R' ? 8 : 0);
          directMatches.push({
            chord: c,
            invLabel,
            bassRole,
            rolesByString: Object.fromEntries(activeEntries.map((e, i) => [e.stringIdx, rolesForEntries[i]])),
            score
          });
        } else if (!rootPresent && uniquePCs.length >= 3) {
          const nonRootEssentials = c.essentialTones.filter(t => t !== 'R');
          const hitNonRoot = nonRootEssentials.filter(req => presentRoleSet.has(req));
          if (hitNonRoot.length === nonRootEssentials.length && presentRoleSet.size >= 3) {
            const slashSymbol = `${c.name} (no R) / ${bassEntry.note?.getName()}`;
            const score = (presentRoleSet.size * 18) - (totalTonesInDef - presentRoleSet.size) * 5;
            rootlessMatches.push({
              chord: c,
              invLabel: `Rootless (${slashSymbol})`,
              rolesByString: Object.fromEntries(activeEntries.map((e, i) => [e.stringIdx, rolesForEntries[i]])),
              score
            });
          }
        }
      });
    });

    directMatches.sort((a, b) => b.score - a.score);
    rootlessMatches.sort((a, b) => b.score - a.score);
  }

  const effectiveLens = activeLensChord || directMatches[0]?.chord || rootlessMatches[0]?.chord || null;
  const activeMechs = Object.keys(psg.actuated).filter(m => psg.actuated[m]);
  const activeMechLabel = activeMechs.join(' + ') || 'Open';

  const buildGripCandidateForLens = (lensChord: Chord | null): GripCandidate | null => {
    if (!activeEntries.length) return null;
    const minFret = Math.min(...activeEntries.map(e => e.fret));
    const maxFret = Math.max(...activeEntries.map(e => e.fret));
    const isSlant = maxFret > minFret;
    const stringsArr: (string | number)[] = Array(psg.notes.length).fill(0);
    const stringFretsArr: (number | null)[] = Array(psg.notes.length).fill(null);
    const notesDataArr: any[] = Array(psg.notes.length).fill(null);

    activeEntries.forEach(e => {
      stringsArr[e.stringIdx] = lensChord ? (lensChord.contains(e.note) || 'R') : 'R';
      stringFretsArr[e.stringIdx] = e.fret;
      notesDataArr[e.stringIdx] = psg.getNoteAt(e.stringIdx, e.fret);
    });

    return {
      fret: minFret,
      maxFret,
      isSlant,
      mechList: activeMechs,
      mechLabel: activeMechLabel,
      strings: stringsArr,
      stringFrets: stringFretsArr,
      bassStringIdx: bassEntry?.stringIdx ?? 0,
      notesData: notesDataArr,
      chord: lensChord || undefined
    };
  };

  const activeGripCandidate = buildGripCandidateForLens(effectiveLens);

  const handleSlideGrip = (delta: number) => {
    if (!sKeys.length) return;
    const nextMap: Record<number, number> = {};
    sKeys.forEach(k => {
      nextMap[k] = Math.max(0, Math.min(24, selectedStrings[k] + delta));
    });
    onSelectStrings(nextMap);
    onFretChange(Math.max(0, Math.min(24, highlightedFret + delta)));
  };

  const handleQuickGrab = (indices: number[]) => {
    const nextMap: Record<number, number> = {};
    indices.forEach(idx => {
      if (idx < psg.notes.length) nextMap[idx] = highlightedFret;
    });
    onSelectStrings(nextMap);
  };

  const renderModule = (modId: string, idx: number) => {
    const commonProps = {
      id: modId,
      isCollapsed: Boolean(layout.collapsed[modId]),
      onToggleCollapse: () => layout.toggleCollapse(modId),
      onMoveUp: () => layout.moveModule(modId, -1),
      onMoveDown: () => layout.moveModule(modId, 1),
      canMoveUp: idx > 0,
      canMoveDown: idx < layout.order.length - 1,
      onDragStart: layout.setDraggedId,
      onDragOver: layout.setDragOverId,
      onDrop: (targetId: string) => {
        if (layout.draggedId) layout.reorderModules(layout.draggedId, targetId);
        layout.setDraggedId(null);
        layout.setDragOverId(null);
      },
      onDragEnd: () => {
        layout.setDraggedId(null);
        layout.setDragOverId(null);
      },
      isDragging: layout.draggedId === modId,
      isDragOver: layout.dragOverId === modId && layout.draggedId !== modId
    };

    if (modId === 'selected_grip') {
      return (
        <ModularSection
          key={modId}
          {...commonProps}
          title={`Selected Grip Voices (${activeEntries.length} Strings) — Active Vertical Fretboard Slice`}
          subtitle="Live harmonic lens & right-hand grab inspector"
          accentColor="sky"
        >
          {activeEntries.length === 0 ? (
            <div className="text-xs text-slate-400">
              Click 2 or more notes directly on the fretboard above (or use Quick Grabs) to analyze your grip.
            </div>
          ) : (
            <div className="flex flex-wrap items-start gap-4">
              {activeGripCandidate && (
                <VerticalGripSlice
                  fret={activeGripCandidate.fret}
                  isSlant={activeGripCandidate.isSlant}
                  maxFret={activeGripCandidate.maxFret}
                  mechs={activeGripCandidate.mechList}
                  strings={activeGripCandidate.strings}
                  stringFrets={activeGripCandidate.stringFrets}
                  totalStrings={psg.notes.length}
                  psg={psg}
                  notesData={activeGripCandidate.notesData}
                  bassStringIdx={activeGripCandidate.bassStringIdx}
                  compact={false}
                  isSelected={true}
                  label={effectiveLens ? effectiveLens.name : 'Custom Grip'}
                  onStrum={() => {
                    soundEngine.init();
                    soundEngine.strumGrip(
                      activeGripCandidate.notesData || psg.getNotesAt(activeGripCandidate.fret),
                      activeGripCandidate.strings
                    );
                  }}
                  onStampToTab={() => onStampGripToTab(activeGripCandidate, effectiveLens?.name)}
                  onStampToChart={
                    onStampGripToChart
                      ? () => onStampGripToChart(activeGripCandidate, effectiveLens?.name)
                      : undefined
                  }
                />
              )}
            </div>
          )}
        </ModularSection>
      );
    }

    if (modId === 'direct_matches') {
      if (activeEntries.length < 2 || directMatches.length === 0) return null;
      return (
        <ModularSection
          key={modId}
          {...commonProps}
          title={`Direct Chord & Inversion Matches — Full Vertical Slices (${directMatches.length})`}
          subtitle={`Ranked harmonic interpretations in Key of ${gripKeyCenter}`}
          accentColor="emerald"
        >
          <div className="flex flex-wrap gap-3 items-start">
            {directMatches.slice(0, 12).map((m, mIdx) => {
              const isSelected = effectiveLens?.name === m.chord.name;
              const matchCand = buildGripCandidateForLens(m.chord);
              if (!matchCand) return null;
              const nns = chordSlotToNnsItem({ root: m.chord.rootName, type: m.chord.type, bass: 'any' }, gripKeyCenter);
              const degMeta = getChromaticDegreeMeta(nns.degree, nns.quality);
              return (
                <div
                  key={mIdx}
                  className={`p-2 rounded-xl border transition-colors flex flex-col gap-1.5 ${
                    isSelected
                      ? 'border-emerald-400 bg-emerald-950/25'
                      : 'border-slate-800 bg-slate-950/90 hover:border-sky-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 font-mono text-[11px] px-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        style={{ backgroundColor: degMeta.colorHex }}
                        className="px-1.5 py-0.2 rounded font-console font-black text-[10px] text-white shrink-0"
                        title={`${nns.degree}${nns.quality} (${degMeta.romanLabel} — ${degMeta.functionalRole}) in Key of ${gripKeyCenter}`}
                      >
                        {nns.degree}{nns.quality}
                      </span>
                      <span className="font-extrabold text-white truncate">{m.chord.name}</span>
                    </div>
                    <span className="text-[10px] text-amber-300 truncate max-w-[80px]" title={m.invLabel}>
                      {m.invLabel}
                    </span>
                  </div>
                  <VerticalGripSlice
                    fret={matchCand.fret}
                    isSlant={matchCand.isSlant}
                    maxFret={matchCand.maxFret}
                    mechs={matchCand.mechList}
                    strings={matchCand.strings}
                    stringFrets={matchCand.stringFrets}
                    totalStrings={psg.notes.length}
                    psg={psg}
                    notesData={matchCand.notesData}
                    bassStringIdx={matchCand.bassStringIdx}
                    compact={false}
                    isSelected={isSelected}
                    label={m.chord.name}
                    onSelect={() => {
                      onSelectLensChord(m.chord);
                      soundEngine.init();
                      soundEngine.strumGrip(matchCand.notesData || psg.getNotesAt(matchCand.fret), matchCand.strings);
                    }}
                    onStrum={() => {
                      onSelectLensChord(m.chord);
                      soundEngine.init();
                      soundEngine.strumGrip(matchCand.notesData || psg.getNotesAt(matchCand.fret), matchCand.strings);
                    }}
                    onStampToTab={() => onStampGripToTab(matchCand, m.chord.name)}
                    onStampToChart={
                      onStampGripToChart
                        ? () => onStampGripToChart(matchCand, m.chord.name)
                        : undefined
                    }
                  />
                </div>
              );
            })}
          </div>
        </ModularSection>
      );
    }

    if (modId === 'rootless_matches') {
      if (activeEntries.length < 2 || rootlessMatches.length === 0) return null;
      return (
        <ModularSection
          key={modId}
          {...commonProps}
          title={`Rootless & Implied-Bass Voicings — Full Vertical Slices (${rootlessMatches.length})`}
          subtitle="Upper-structure and implied root harmonic matches"
          accentColor="purple"
        >
          <div className="flex flex-wrap gap-3 items-start">
            {rootlessMatches.slice(0, 8).map((m, mIdx) => {
              const isSelected = effectiveLens?.name === m.chord.name;
              const matchCand = buildGripCandidateForLens(m.chord);
              if (!matchCand) return null;
              const nns = chordSlotToNnsItem({ root: m.chord.rootName, type: m.chord.type, bass: 'any' }, gripKeyCenter);
              const degMeta = getChromaticDegreeMeta(nns.degree, nns.quality);
              return (
                <div
                  key={mIdx}
                  className={`p-2 rounded-xl border transition-colors flex flex-col gap-1.5 ${
                    isSelected
                      ? 'border-purple-400 bg-purple-950/25'
                      : 'border-slate-800 bg-slate-950/90 hover:border-purple-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 font-mono text-[11px] px-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        style={{ backgroundColor: degMeta.colorHex }}
                        className="px-1.5 py-0.2 rounded font-console font-black text-[10px] text-white shrink-0"
                        title={`${nns.degree}${nns.quality} (${degMeta.romanLabel} — ${degMeta.functionalRole}) in Key of ${gripKeyCenter}`}
                      >
                        {nns.degree}{nns.quality}
                      </span>
                      <span className="font-extrabold text-purple-300 truncate">{m.chord.name}</span>
                    </div>
                    <span className="text-[10px] text-amber-300 truncate max-w-[80px]" title={m.invLabel}>
                      No R · {m.chord.rootName}
                    </span>
                  </div>
                  <VerticalGripSlice
                    fret={matchCand.fret}
                    isSlant={matchCand.isSlant}
                    maxFret={matchCand.maxFret}
                    mechs={matchCand.mechList}
                    strings={matchCand.strings}
                    stringFrets={matchCand.stringFrets}
                    totalStrings={psg.notes.length}
                    psg={psg}
                    notesData={matchCand.notesData}
                    bassStringIdx={matchCand.bassStringIdx}
                    compact={false}
                    isSelected={isSelected}
                    label={`${m.chord.name} (no R)`}
                    onSelect={() => {
                      onSelectLensChord(m.chord);
                      soundEngine.init();
                      soundEngine.strumGrip(matchCand.notesData || psg.getNotesAt(matchCand.fret), matchCand.strings);
                    }}
                    onStrum={() => {
                      onSelectLensChord(m.chord);
                      soundEngine.init();
                      soundEngine.strumGrip(matchCand.notesData || psg.getNotesAt(matchCand.fret), matchCand.strings);
                    }}
                    onStampToTab={() => onStampGripToTab(matchCand, m.chord.name)}
                    onStampToChart={
                      onStampGripToChart
                        ? () => onStampGripToChart(matchCand, m.chord.name)
                        : undefined
                    }
                  />
                </div>
              );
            })}
          </div>
        </ModularSection>
      );
    }

    return null;
  };

  return (
    <div className="space-y-3">
      {/* Header & Quick Grabs Control Console */}
      <div className="console-unit p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-console font-bold text-white">
                Interactive Grip &amp; Voicing Lab
              </h2>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className="text-xs font-mono font-bold text-emerald-400">
                {effectiveLens ? `Active Lens: ${effectiveLens.name}` : 'Select 2+ notes on neck above'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Latch pedals/levers in Bay 2, then click individual notes on the fretboard to inspect your grip and harmonic matches as full vertical fretboard slices.
            </p>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap font-mono">
            <div
              className="flex items-center gap-1.5 mr-2 px-2 py-0.5 rounded-md bg-amber-950/30 border border-amber-500/30"
              title="Select the Song Key to see how each matched grip functions as a Nashville Number (1–7) and Roman Numeral (I–vii°)"
            >
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Song Key (NNS / Roman):
              </span>
              <select
                value={gripKeyCenter}
                onChange={e => setGripKeyCenter(e.target.value)}
                aria-label="Song Key for Nashville Number and Roman Numeral Analysis"
                className="px-1.5 py-0.5 rounded bg-slate-900 border border-amber-500/40 text-xs font-bold text-amber-300 cursor-pointer"
              >
                {CHROMATIC_SHARP.map(k => (
                  <option key={k} value={k}>
                    Key of {k}
                  </option>
                ))}
              </select>
            </div>
            <span className="text-xs font-semibold text-slate-400 mr-1" title="1-click right-hand string grab presets at the highlighted fret">
              Quick Grabs:
            </span>
            {[
              { label: 'S3·4·5', str: [2, 3, 4], tip: 'Select upper 3-string triad grab (Strings 3, 4, 5)' },
              { label: 'S4·5·6', str: [3, 4, 5], tip: 'Select mid-register 3-string triad grab (Strings 4, 5, 6)' },
              { label: 'S5·6·8', str: [4, 5, 7], tip: 'Select classic open-voiced triad grab (Strings 5, 6, 8)' },
              { label: 'S3·4·5·6', str: [2, 3, 4, 5], tip: 'Select adjacent 4-string right-hand grab (Strings 3, 4, 5, 6)' },
              { label: 'S3·5·6·8', str: [2, 4, 5, 7], tip: 'Select wide 4-string chord grab (Strings 3, 5, 6, 8)' }
            ].map(qg => (
              <button
                key={qg.label}
                type="button"
                onClick={() => handleQuickGrab(qg.str)}
                title={qg.tip}
                className="px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-emerald-300 cursor-pointer"
              >
                {qg.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleSlideGrip(-1)}
              className="px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-sky-300 cursor-pointer"
              title="Slide selected grip down 1 fret"
            >
              ◀ -1f
            </button>
            <button
              type="button"
              onClick={() => handleSlideGrip(1)}
              className="px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-sky-300 cursor-pointer"
              title="Slide selected grip up 1 fret"
            >
              +1f ▶
            </button>
            <button
              type="button"
              onClick={() => {
                if (!activeGripCandidate) return;
                onStampGripToTab(activeGripCandidate, effectiveLens?.name);
              }}
              title="Stamp the selected Grip Lab voicing into the Tab Writer"
              className="px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-xs font-bold text-amber-300 cursor-pointer"
            >
              + Tab
            </button>
            {onStampGripToChart && (
              <button
                type="button"
                onClick={() => {
                  if (!activeGripCandidate) return;
                  onStampGripToChart(activeGripCandidate, effectiveLens?.name);
                }}
                title="Stamp the selected Grip Lab voicing into the Chart Writer"
                className="px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-indigo-500/40 text-xs font-bold text-indigo-300 cursor-pointer"
              >
                + Chart
              </button>
            )}
            <button
              type="button"
              onClick={() => onSelectStrings({})}
              title="Clear all selected strings in the Grip Lab"
              className="px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-semibold text-slate-400 hover:text-red-300 cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>

        <ModuleLayoutToolbar
          label="Grip Lab Modules"
          onExpandAll={layout.expandAll}
          onCollapseAll={layout.collapseAll}
          onResetLayout={layout.resetLayout}
        />
      </div>

      {/* Reorderable & Collapsible Grip Lab Modules */}
      <div className="space-y-3">
        {layout.order.map((modId, idx) => renderModule(modId, idx))}
      </div>
    </div>
  );
};
