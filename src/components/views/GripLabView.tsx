import React from 'react';
import { GripCandidate } from '../../types/pedalSteel';
import { Chord, Note, PedalSteelGuitar, CHROMATIC_SMART, chordSlotToNnsItem, getChromaticScaleForKey, getSmartKeySignatureMeta, isSmartFlatKey } from '../../utils/musicTheory';
import { getChromaticDegreeMeta } from '../../utils/chartStudioEngine';
import { soundEngine } from '../../services/soundEngine';
import { VerticalGripSlice } from '../VerticalGripSlice';
import { ModularSection, useModuleLayout } from '../ModularSection';
import { analyzeGripChordCandidates } from '../../utils/workspaceUxEngine';
import { showStudioToast } from '../../utils/studioToast';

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

interface QueuedGripItem {
  id: string;
  label: string;
  grip: GripCandidate;
}

const DEFAULT_GRIP_LAB_MODULES = ['direct_matches', 'rootless_matches'];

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
  const [bassContextRoot, setBassContextRoot] = React.useState<string | null>(null);
  const [rhythmChordType, setRhythmChordType] = React.useState<string>('M');
  const [playBassRootWithGrip, setPlayBassRootWithGrip] = React.useState<boolean>(true);
  const [queuedGrips, setQueuedGrips] = React.useState<QueuedGripItem[]>([]);
  const [dragQueueIdx, setDragQueueIdx] = React.useState<number | null>(null);
  const [showBassPopover, setShowBassPopover] = React.useState<boolean>(false);
  const [showQueueDrawer, setShowQueueDrawer] = React.useState<boolean>(false);
  const [expandedCardRoles, setExpandedCardRoles] = React.useState<Record<string, boolean>>({});
  const layout = useModuleLayout('grip_lab_v2', DEFAULT_GRIP_LAB_MODULES);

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
  const CHROMATIC = getChromaticScaleForKey();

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

  // Compute Bass / Rhythm Section Context harmonic interpretations when bassContextRoot is set
  const rawGripForContext = buildGripCandidateForLens(activeLensChord);
  const bassContextCandidates = React.useMemo(() => {
    if (!bassContextRoot || !rawGripForContext || activeEntries.length < 2) return [];
    return analyzeGripChordCandidates({
      grip: rawGripForContext,
      psg,
      keyRoot: gripKeyCenter,
      bassContextRoot,
      rhythmChordType
    }).filter(opt => opt.kind === 'bass_context');
  }, [bassContextRoot, rhythmChordType, rawGripForContext, psg, gripKeyCenter, activeEntries.length]);

  const effectiveLens =
    (bassContextRoot && bassContextCandidates[0]?.chord) ||
    activeLensChord ||
    directMatches[0]?.chord ||
    rootlessMatches[0]?.chord ||
    null;

  const activeGripCandidate = buildGripCandidateForLens(effectiveLens);

  const auditionGripWithOptionalBass = (cand: GripCandidate) => {
    soundEngine.init();
    if (bassContextRoot && playBassRootWithGrip) {
      soundEngine.playWalkingBassNote(new Note(`${bassContextRoot}2`), 1.15);
    }
    soundEngine.strumGrip(cand.notesData || psg.getNotesAt(cand.fret), cand.strings);
  };

  // Nudge fret -1f / +1f smoothly across the 12th-fret boundary (0..24) while preserving actuated pedals/levers
  const handleSlideGrip = (delta: number) => {
    const preservedActuated = { ...psg.actuated };
    const nextFret = Math.max(0, Math.min(24, highlightedFret + delta));
    if (sKeys.length > 0) {
      const nextMap: Record<number, number> = {};
      sKeys.forEach(k => {
        nextMap[k] = Math.max(0, Math.min(24, selectedStrings[k] + delta));
      });
      onSelectStrings(nextMap);
    }
    psg.applyActuatedState(preservedActuated);
    onFretChange(nextFret);
  };

  const handleQuickGrab = (indices: number[]) => {
    const nextMap: Record<number, number> = {};
    indices.forEach(idx => {
      if (idx < psg.notes.length) nextMap[idx] = highlightedFret;
    });
    onSelectStrings(nextMap);
  };

  const handleQueueCurrentGrip = () => {
    if (!activeGripCandidate) return;
    const label = bassContextRoot && bassContextCandidates[0]
      ? bassContextCandidates[0].chordSymbol
      : effectiveLens?.name || `F${activeGripCandidate.fret} (${activeGripCandidate.mechLabel})`;
    const nextCount = queuedGrips.length + 1;
    setQueuedGrips(prev => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label,
        grip: {
          ...activeGripCandidate,
          strings: [...activeGripCandidate.strings],
          stringFrets: activeGripCandidate.stringFrets ? [...activeGripCandidate.stringFrets] : undefined,
          mechList: [...activeGripCandidate.mechList]
        }
      }
    ]);
    showStudioToast(`✓ Queued ${label} (${nextCount} in Queue)`, {
      icon: '📋',
      actionLabel: 'View Queue ▾',
      onAction: () => setShowQueueDrawer(true),
      duration: 2600
    });
  };

  const renderStringSparkline = (grip: GripCandidate) => {
    const total = psg.notes.length;
    return (
      <svg
        viewBox={`0 0 64 ${total * 4 + 4}`}
        className="w-16 h-10 rounded bg-slate-950 border border-slate-800 shrink-0"
        aria-label="10-line string voicing sparkline"
      >
        {Array.from({ length: total }, (_, sIdx) => {
          const y = 3 + sIdx * 4;
          const role = grip.strings[sIdx];
          const isActive = Boolean(role);
          return (
            <g key={sIdx}>
              <line
                x1={4}
                y1={y}
                x2={60}
                y2={y}
                stroke={isActive ? '#38bdf8' : '#334155'}
                strokeWidth={isActive ? 1.8 : 0.75}
              />
              {isActive && (
                <circle
                  cx={32}
                  cy={y}
                  r={2.1}
                  fill={role === 'R' ? '#f59e0b' : '#10b981'}
                />
              )}
            </g>
          );
        })}
      </svg>
    );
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

    const renderCompactOrExpandedMatchCard = (m: any, mIdx: number, isRootless: boolean) => {
      const cardKey = `${isRootless ? 'rl' : 'dir'}-${mIdx}-${m.chord.name}`;
      const isSelected = effectiveLens?.name === m.chord.name;
      const isExpanded = Boolean(expandedCardRoles[cardKey]);
      const matchCand = buildGripCandidateForLens(m.chord);
      if (!matchCand) return null;
      const nns = chordSlotToNnsItem({ root: m.chord.rootName, type: m.chord.type, bass: 'any' }, gripKeyCenter);
      const degMeta = getChromaticDegreeMeta(nns.degree, nns.quality);
      const roleTokens = activeEntries
        .slice()
        .reverse()
        .map(e => {
          const r = m.rolesByString?.[e.stringIdx] || m.chord.contains(e.note) || 'R';
          return `S${e.stringIdx + 1}:${e.note?.getName() || ''}(${r})`;
        });

      return (
        <div
          key={cardKey}
          data-testid={`grip-lab-match-card-${mIdx}`}
          className={`p-2.5 rounded-xl border transition-colors flex flex-col gap-2 w-full sm:w-[240px] ${
            isSelected
              ? isRootless
                ? 'border-purple-400 bg-purple-950/25'
                : 'border-emerald-400 bg-emerald-950/25'
              : 'border-slate-800 bg-slate-950/90 hover:border-sky-500'
          }`}
        >
          <div
            onClick={() => {
              onSelectLensChord(m.chord);
              auditionGripWithOptionalBass(matchCand);
            }}
            className="cursor-pointer space-y-1.5"
          >
            <div className="flex items-center justify-between gap-1.5 font-mono text-xs">
              <div className="flex items-center gap-1.5 min-w-0">
                <span
                  style={{ backgroundColor: degMeta.colorHex }}
                  className="px-1.5 py-0.2 rounded font-console font-black text-[10px] text-white shrink-0"
                  title={`${nns.degree}${nns.quality} (${degMeta.romanLabel} — ${degMeta.functionalRole}) in Key of ${gripKeyCenter}`}
                >
                  {nns.degree}{nns.quality}
                </span>
                <span className={`font-extrabold truncate ${isRootless ? 'text-purple-300' : 'text-white'}`}>
                  {m.chord.name}
                </span>
              </div>
              <span className="text-[10px] text-amber-300 truncate max-w-[90px]" title={m.invLabel}>
                {isRootless ? `No R · ${m.chord.rootName}` : m.invLabel}
              </span>
            </div>

            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
              <span>Fret {matchCand.fret} · {matchCand.mechLabel}</span>
              <span>{activeEntries.length} voices</span>
            </div>

            <div className="flex flex-wrap gap-1 pt-0.5">
              {roleTokens.map((tok, tIdx) => (
                <span
                  key={tIdx}
                  className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] font-mono font-bold text-sky-300"
                >
                  {tok}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-800/80 font-mono text-[10px]">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  onSelectLensChord(m.chord);
                  auditionGripWithOptionalBass(matchCand);
                }}
                className="px-2 py-0.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer"
              >
                ▶ Strum
              </button>
              <button
                type="button"
                onClick={() => onStampGripToTab(matchCand, m.chord.name)}
                className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-amber-300 font-bold cursor-pointer"
              >
                + Tab
              </button>
              {onStampGripToChart && (
                <button
                  type="button"
                  onClick={() => onStampGripToChart(matchCand, m.chord.name)}
                  className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-indigo-500/40 text-indigo-300 font-bold cursor-pointer"
                >
                  + Chart
                </button>
              )}
            </div>
            <button
              type="button"
              data-testid={`grip-lab-card-roles-toggle-${mIdx}`}
              onClick={() =>
                setExpandedCardRoles(prev => ({ ...prev, [cardKey]: !prev[cardKey] }))
              }
              className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 font-bold cursor-pointer"
            >
              {isExpanded ? '▴ Hide Slice' : '▾ String Roles'}
            </button>
          </div>

          {isExpanded && (
            <div className="pt-1">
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
                label={isRootless ? `${m.chord.name} (no R)` : m.chord.name}
                nnsBadge={degMeta.romanLabel}
                nnsColorHex={degMeta.colorHex}
                onSelect={() => {
                  onSelectLensChord(m.chord);
                  auditionGripWithOptionalBass(matchCand);
                }}
                onStrum={() => {
                  onSelectLensChord(m.chord);
                  auditionGripWithOptionalBass(matchCand);
                }}
                onStampToTab={() => onStampGripToTab(matchCand, m.chord.name)}
                onStampToChart={
                  onStampGripToChart
                    ? () => onStampGripToChart(matchCand, m.chord.name)
                    : undefined
                }
              />
            </div>
          )}
        </div>
      );
    };

    if (modId === 'direct_matches') {
      if (activeEntries.length < 2 || directMatches.length === 0) return null;
      return (
        <ModularSection
          key={modId}
          {...commonProps}
          title={`Direct Chord & Inversion Matches (${directMatches.length})`}
          accentColor="emerald"
        >
          <div className="flex flex-wrap gap-3 items-start">
            {directMatches.slice(0, 12).map((m, mIdx) => renderCompactOrExpandedMatchCard(m, mIdx, false))}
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
          title={`Rootless & Implied-Bass Voicings (${rootlessMatches.length})`}
          accentColor="purple"
        >
          <div className="flex flex-wrap gap-3 items-start">
            {rootlessMatches.slice(0, 8).map((m, mIdx) => renderCompactOrExpandedMatchCard(m, mIdx, true))}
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
        <div
          data-testid="grip-lab-sticky-header"
          className="sticky top-[52px] z-20 -mx-2 px-2 py-1.5 rounded-lg bg-slate-950/95 backdrop-blur-md border border-slate-800/80 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <h2 className="text-base font-console font-bold text-white">
              Grip Lab
            </h2>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-xs font-mono font-bold text-emerald-400">
              {effectiveLens ? `Lens: ${effectiveLens.name}` : 'Lens: No notes selected'}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap font-mono">
            <div
              className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-amber-950/30 border border-amber-500/30"
              title="Select the Song Key to see how each matched grip functions as a Nashville Number (1–7) and Roman Numeral (I–vii°)"
            >
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Song Key:
              </span>
              <select
                value={gripKeyCenter}
                onChange={e => {
                  const nextK = e.target.value;
                  Note.setGlobalPreferFlats(isSmartFlatKey(nextK));
                  setGripKeyCenter(nextK);
                }}
                aria-label="Song Key for Nashville Number and Roman Numeral Analysis"
                className="px-1.5 py-0.5 rounded bg-slate-900 border border-amber-500/40 text-xs font-bold text-amber-300 cursor-pointer"
              >
                {CHROMATIC_SMART.map(k => {
                  const kMeta = getSmartKeySignatureMeta(k);
                  return (
                    <option key={k} value={k}>
                      Key of {k} ({kMeta.signatureBadge})
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Distinct 3-String Triads vs 4-String Voicings Quick Grabs (Swipeable 40px strip on mobile) */}
            <div className="flex items-center gap-1.5 overflow-x-auto max-w-full studio-scroll pb-0.5 sm:pb-0">
              <div
                data-testid="grip-lab-triad-grabs"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950 border border-slate-800 shrink-0"
              >
                <span className="text-[10px] font-bold uppercase text-emerald-400 mr-0.5">
                  3-Str Triads:
                </span>
                {[
                  { label: 'S3·4·5', str: [2, 3, 4], tip: 'Select upper 3-string triad grab (Strings 3, 4, 5)' },
                  { label: 'S4·5·6', str: [3, 4, 5], tip: 'Select mid-register 3-string triad grab (Strings 4, 5, 6)' },
                  { label: 'S5·6·8', str: [4, 5, 7], tip: 'Select classic open-voiced triad grab (Strings 5, 6, 8)' }
                ].map(qg => (
                  <button
                    key={qg.label}
                    type="button"
                    onClick={() => handleQuickGrab(qg.str)}
                    title={qg.tip}
                    className="min-h-[38px] sm:min-h-0 px-2.5 py-1 rounded-md bg-slate-900 hover:bg-emerald-900/50 border border-emerald-500/30 text-xs font-bold text-emerald-300 cursor-pointer shrink-0"
                  >
                    {qg.label}
                  </button>
                ))}
              </div>

              <div
                data-testid="grip-lab-4note-grabs"
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950 border border-slate-800 shrink-0"
              >
                <span className="text-[10px] font-bold uppercase text-sky-400 mr-0.5">
                  4-Str Voicings:
                </span>
                {[
                  { label: 'S3·4·5·6', str: [2, 3, 4, 5], tip: 'Select adjacent 4-string right-hand grab (Strings 3, 4, 5, 6)' },
                  { label: 'S3·5·6·8', str: [2, 4, 5, 7], tip: 'Select wide 4-string chord grab (Strings 3, 5, 6, 8)' }
                ].map(qg => (
                  <button
                    key={qg.label}
                    type="button"
                    onClick={() => handleQuickGrab(qg.str)}
                    title={qg.tip}
                    className="min-h-[38px] sm:min-h-0 px-2.5 py-1 rounded-md bg-slate-900 hover:bg-sky-900/50 border border-sky-500/30 text-xs font-bold text-sky-300 cursor-pointer shrink-0"
                  >
                    {qg.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              data-testid="grip-lab-nudge-down"
              onClick={() => handleSlideGrip(-1)}
              className="px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-sky-300 cursor-pointer"
              title="Slide selected grip down 1 fret (preserves active pedals across 12th fret)"
            >
              ◀ -1f
            </button>
            <button
              type="button"
              data-testid="grip-lab-nudge-up"
              onClick={() => handleSlideGrip(1)}
              className="px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs font-bold text-sky-300 cursor-pointer"
              title="Slide selected grip up 1 fret (preserves active pedals across 12th fret)"
            >
              +1f ▶
            </button>
            <button
              type="button"
              data-testid="grip-lab-implied-bass-toggle"
              onClick={() => setShowBassPopover(prev => !prev)}
              className={`px-2.5 py-1 rounded-md border text-xs font-bold cursor-pointer transition-colors ${
                bassContextRoot || showBassPopover
                  ? 'bg-indigo-600 text-white border-indigo-400'
                  : 'bg-slate-900 hover:bg-slate-800 border-indigo-500/40 text-indigo-300'
              }`}
              title="Analyze active grip over an implied Bass / Rhythm Section root"
            >
              🎸 Implied Bass: {bassContextRoot || 'None'} {showBassPopover ? '▴' : '▾'}
            </button>

            <button
              type="button"
              data-testid="grip-lab-queue-grip-btn"
              onClick={handleQueueCurrentGrip}
              disabled={!activeGripCandidate}
              title="Save/Queue this grip card to compare sparklines or reorder before stamping to Tab Writer"
              className="px-2.5 py-1 rounded-md bg-emerald-950/80 hover:bg-emerald-800 disabled:opacity-40 border border-emerald-500/40 text-xs font-bold text-emerald-300 cursor-pointer"
            >
              + Queue
            </button>
            <button
              type="button"
              data-testid="grip-lab-queue-drawer-toggle"
              onClick={() => setShowQueueDrawer(prev => !prev)}
              className={`px-2.5 py-1 rounded-md border text-xs font-bold cursor-pointer ${
                showQueueDrawer && queuedGrips.length > 0
                  ? 'bg-emerald-600 text-white border-emerald-400'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-emerald-300'
              }`}
            >
              📋 Grip Queue ({queuedGrips.length}) {showQueueDrawer ? '▴' : '▾'}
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
            {activeEntries.length > 0 && (
              <button
                type="button"
                data-testid="grip-lab-clear-btn"
                onClick={() => onSelectStrings({})}
                title="Clear all selected strings in the Grip Lab (Esc / Backspace)"
                className="px-2.5 py-1 rounded-md bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400 text-xs font-bold text-rose-200 cursor-pointer"
              >
                ✕ Clear Grip ({activeEntries.length})
              </button>
            )}
          </div>
        </div>

        {/* Compact 1-Line Floating Chip Summary of Selected Strings & Primary Match (Hidden when 0 strings selected) */}
        {activeEntries.length > 0 && (
          <div
            data-testid="grip-lab-mobile-summary-chip"
            className="px-3 py-1.5 rounded-lg bg-slate-950/90 border border-emerald-500/30 flex items-center justify-between gap-2 font-mono text-xs overflow-x-auto studio-scroll"
          >
            <div className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-[10px] font-extrabold uppercase text-slate-400">Selected:</span>
              <span className="text-sky-300 font-bold">
                {activeEntries
                  .slice()
                  .reverse()
                  .map(e => `S${e.stringIdx + 1}(${e.note?.getNameWithOctave() || ''})`)
                  .join(' · ')}
              </span>
            </div>
            {effectiveLens && (
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-extrabold whitespace-nowrap shrink-0">
                → {effectiveLens.name}
              </span>
            )}
          </div>
        )}

        {/* Collapsible Implied Bass / Rhythm Section Context Popover */}
        {(showBassPopover || bassContextRoot) && (
          <div
            data-testid="grip-lab-bass-context-bar"
            className="pt-2.5 border-t border-slate-800/80 space-y-2.5 text-xs font-mono"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-300 px-2 py-0.5 rounded bg-indigo-950/60 border border-indigo-500/40">
                  Bass Root:
                </span>
                <button
                  type="button"
                  data-testid="bass-context-none-btn"
                  onClick={() => setBassContextRoot(null)}
                  className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer transition-colors ${
                    bassContextRoot === null
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                  }`}
                >
                  None
                </button>
                <div className="inline-flex flex-wrap items-center gap-0.5 bg-slate-950 p-0.5 rounded-lg border border-slate-800">
                  {getChromaticScaleForKey(gripKeyCenter).map(r => (
                    <button
                      key={r}
                      type="button"
                      data-testid={`bass-context-root-${r}`}
                      onClick={() => {
                        setBassContextRoot(r);
                        if (playBassRootWithGrip) {
                          soundEngine.init();
                          soundEngine.playWalkingBassNote(new Note(`${r}2`), 0.85);
                        }
                      }}
                      title={`Analyze active grip over a ${r} Bass / Rhythm Section root`}
                      className={`px-2 py-0.5 rounded text-xs font-bold cursor-pointer transition-colors ${
                        bassContextRoot !== null && Note.pitchClassFromName(bassContextRoot) === Note.pitchClassFromName(r)
                          ? 'bg-indigo-500 text-white shadow-xs'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>

                {bassContextRoot && (
                  <>
                    <select
                      data-testid="bass-context-rhythm-quality"
                      value={rhythmChordType}
                      onChange={e => setRhythmChordType(e.target.value)}
                      className="px-2 py-1 rounded bg-slate-900 border border-indigo-500/40 text-indigo-200 text-xs"
                      title="Optional Rhythm Section Chord Quality"
                    >
                      <option value="M">{bassContextRoot} Major</option>
                      <option value="m">{bassContextRoot} Minor</option>
                      <option value="dom7">{bassContextRoot}7 (Dom7)</option>
                      <option value="M7">{bassContextRoot}Maj7</option>
                      <option value="m7">{bassContextRoot}m7</option>
                      <option value="maj9">{bassContextRoot}Maj9</option>
                      <option value="dom9">{bassContextRoot}9</option>
                      <option value="m9">{bassContextRoot}m9</option>
                    </select>
                    <label className="inline-flex items-center gap-1.5 text-[11px] text-indigo-200 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={playBassRootWithGrip}
                        onChange={e => setPlayBassRootWithGrip(e.target.checked)}
                        className="rounded text-indigo-500"
                      />
                      <span>Sound {bassContextRoot}2 Bass Note on Strum</span>
                    </label>
                  </>
                )}
              </div>
            </div>

            {bassContextRoot && (
              <div
                data-testid="grip-lab-bass-context-results"
                className="p-3 rounded-xl bg-indigo-950/35 border border-indigo-500/50 space-y-2 font-mono text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-indigo-300 uppercase tracking-wider">
                    🎸 Over {bassContextRoot} Bass / Rhythm Context
                  </span>
                  <span className="px-2 py-0.5 rounded bg-indigo-900/70 text-[10px] text-amber-300 font-bold">
                    Band Root: {bassContextRoot}
                  </span>
                </div>
                {bassContextCandidates.length === 0 ? (
                  <p className="text-slate-300 text-[11px]">
                    Selected grip pitches form a polychord / tension cluster against {bassContextRoot} bass.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    <div className="text-sm font-extrabold text-white">
                      {bassContextCandidates[0].chordSymbol}
                    </div>
                    <p className="text-[11px] text-indigo-200">
                      {bassContextCandidates[0].contextSummary}
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {bassContextCandidates.slice(0, 4).map(opt => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            onSelectLensChord(opt.chord);
                            if (activeGripCandidate) auditionGripWithOptionalBass(activeGripCandidate);
                          }}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                            effectiveLens?.name === opt.chord.name
                              ? 'bg-indigo-600 border-indigo-300 text-white'
                              : 'bg-slate-900 hover:bg-indigo-900/60 border-slate-700 text-indigo-200'
                          }`}
                        >
                          {opt.dropdownLabel}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Saved / Queued Grips Tray with 10-Line Sparkline & Drag-and-Drop Reordering */}
        {queuedGrips.length > 0 && showQueueDrawer && (
          <div
            data-testid="grip-lab-saved-queue"
            className="pt-2.5 border-t border-slate-800/80 space-y-2 font-mono text-xs"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11px] font-bold uppercase text-emerald-300">
                Queued Grip Lab Voicings ({queuedGrips.length}) — Drag cards to reorder:
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="stamp-all-queued-grips-btn"
                  onClick={() => {
                    queuedGrips.forEach(item => onStampGripToTab(item.grip, item.label));
                  }}
                  className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold cursor-pointer"
                >
                  + Stamp All ({queuedGrips.length}) to Tab
                </button>
                <button
                  type="button"
                  onClick={() => setQueuedGrips([])}
                  className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-400 hover:text-rose-300 cursor-pointer"
                >
                  Clear Queue
                </button>
              </div>
            </div>
            <div className="flex items-center gap-2.5 flex-wrap">
              {queuedGrips.map((item, qIdx) => (
                <div
                  key={item.id}
                  data-testid={`queued-grip-card-${qIdx}`}
                  draggable
                  onDragStart={() => setDragQueueIdx(qIdx)}
                  onDragOver={e => e.preventDefault()}
                  onDrop={() => {
                    if (dragQueueIdx === null || dragQueueIdx === qIdx) return;
                    setQueuedGrips(prev => {
                      const next = [...prev];
                      const [moved] = next.splice(dragQueueIdx, 1);
                      next.splice(qIdx, 0, moved);
                      return next;
                    });
                    setDragQueueIdx(null);
                  }}
                  className="p-2 rounded-lg bg-slate-950 border border-slate-800 hover:border-emerald-500/60 flex items-center gap-2.5 cursor-grab active:cursor-grabbing"
                  title="Drag to reorder queued grip, or click to audition"
                >
                  {renderStringSparkline(item.grip)}
                  <div className="space-y-0.5">
                    <div className="font-bold text-white">{qIdx + 1}. {item.label}</div>
                    <div className="text-[10px] text-amber-300">
                      Fret {item.grip.fret} · {item.grip.mechLabel}
                    </div>
                    <div className="flex items-center gap-1 pt-0.5">
                      <button
                        type="button"
                        onClick={() => auditionGripWithOptionalBass(item.grip)}
                        className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-sky-600 text-[10px] text-white cursor-pointer"
                      >
                        Hear
                      </button>
                      <button
                        type="button"
                        onClick={() => onStampGripToTab(item.grip, item.label)}
                        className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-amber-500 hover:text-slate-950 text-[10px] text-amber-300 cursor-pointer"
                      >
                        +Tab
                      </button>
                      <button
                        type="button"
                        onClick={() => setQueuedGrips(prev => prev.filter((_, i) => i !== qIdx))}
                        className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-rose-900 text-[10px] text-slate-400 hover:text-white cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Reorderable & Collapsible Grip Lab Modules */}
      <div className="space-y-3">
        {layout.order.map((modId, idx) => renderModule(modId, idx))}
      </div>
    </div>
  );
};

