import React from 'react';
import { Play, Plus, RotateCcw, ArrowLeft, ArrowRight, Bookmark } from 'lucide-react';
import { GripCandidate } from '../../types/pedalSteel';
import { Chord, Note, PedalSteelGuitar, CHROMATIC_SMART, chordSlotToNnsItem, getChromaticScaleForKey, getSmartKeySignatureMeta, isSmartFlatKey } from '../../utils/musicTheory';
import { getChromaticDegreeMeta } from '../../utils/chartStudioEngine';
import { soundEngine } from '../../services/soundEngine';
import { VerticalGripSlice } from '../VerticalGripSlice';
import { analyzeGripChordCandidates } from '../../utils/workspaceUxEngine';
import { showStudioToast } from '../../utils/studioToast';
import { useStudioActionRegistry } from '../../contexts/StudioContexts';
import { InspectorDrawer } from '../ui/InspectorDrawer';
import { SendActionMenu } from '../ui/SendActionMenu';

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
  onSendGripToProgression?: (grip: GripCandidate, label?: string) => void;
  onOpenInChordAtlas?: (root: string, quality: string) => void;
}

interface QueuedGripItem {
  id: string;
  label: string;
  grip: GripCandidate;
}

export const GripLabView: React.FC<GripLabViewProps> = ({
  psg,
  selectedStrings,
  onSelectStrings,
  highlightedFret,
  onFretChange,
  activeLensChord,
  onSelectLensChord,
  onStampGripToTab,
  onStampGripToChart,
  onSendGripToProgression,
  onOpenInChordAtlas
}) => {
  const [gripKeyCenter, setGripKeyCenter] = React.useState<string>('G');
  const actionRegistry = useStudioActionRegistry();
  const [bassContextRoot, setBassContextRoot] = React.useState<string | null>(null);
  const [rhythmChordType, setRhythmChordType] = React.useState<string>('M');
  const [playBassRootWithGrip, setPlayBassRootWithGrip] = React.useState<boolean>(true);
  const [queuedGrips, setQueuedGrips] = React.useState<QueuedGripItem[]>([]);
  const [dragQueueIdx, setDragQueueIdx] = React.useState<number | null>(null);
  const [showQueueDrawer, setShowQueueDrawer] = React.useState<boolean>(false);
  const [showMatchDiagrams, setShowMatchDiagrams] = React.useState<boolean>(true);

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
    const impliedBassPc =
      bassContextRoot && bassContextRoot.trim().length > 0
        ? ((new Chord(bassContextRoot, 'M').rootNote.num % 12) + 12) % 12
        : null;

    CHROMATIC.forEach(rName => {
      const rootPCVal = ((new Chord(rName, 'M').rootNote.num % 12) + 12) % 12;
      const rootPresentOnNeck = uniquePCs.includes(rootPCVal);
      const rootProvidedByBass = impliedBassPc !== null && impliedBassPc === rootPCVal;

      ALL_QUALS.forEach(q => {
        const c = new Chord(rName, q, 'any');
        const rolesForEntries = activeEntries.map(e => c.contains(e.note));
        if (rolesForEntries.some(r => !r)) return;

        const presentRoleSet = new Set([
          ...(rootProvidedByBass ? ['R'] : []),
          ...rolesForEntries
        ]);
        const hitEssentials = c.essentialTones.filter(req => presentRoleSet.has(req));
        const totalTonesInDef = c.tones.length;

        if ((rootPresentOnNeck || rootProvidedByBass) && hitEssentials.length === c.essentialTones.length) {
          const bassRole = rootProvidedByBass ? 'R' : c.contains(bassEntry.note);
          let invLabel = rootProvidedByBass && !rootPresentOnNeck
            ? `Complete ${c.name} w/ Implied ${bassContextRoot} Bass`
            : 'Root Position';
          if (!rootProvidedByBass) {
            if (bassRole === 'M3' || bassRole === 'm3' || bassRole === 'P4') invLabel = '1st Inv (3rd)';
            else if (bassRole === 'P5' || bassRole === 'd5' || bassRole === 'A5') invLabel = '2nd Inv (5th)';
            else if (bassRole === 'm7' || bassRole === 'M7' || bassRole === 'd7' || bassRole === 'M6') invLabel = '3rd Inv (7th/6th)';
            else if (bassRole !== 'R') invLabel = `${bassRole} Bass`;
          }

          const impliedBassBonus = rootProvidedByBass ? 65 : 0;
          const exactCompleteBonus = presentRoleSet.size === totalTonesInDef ? 25 : 0;
          const score =
            presentRoleSet.size * 22 -
            (totalTonesInDef - presentRoleSet.size) * 8 +
            (bassRole === 'R' ? 8 : 0) +
            impliedBassBonus +
            exactCompleteBonus;
          directMatches.push({
            chord: c,
            invLabel,
            bassRole,
            isImpliedBassComplete: rootProvidedByBass && !rootPresentOnNeck,
            rolesByString: Object.fromEntries(activeEntries.map((e, i) => [e.stringIdx, rolesForEntries[i]])),
            score
          });
        } else if (!rootPresentOnNeck && uniquePCs.length >= 2) {
          const nonRootEssentials = c.essentialTones.filter(t => t !== 'R');
          const hitNonRoot = nonRootEssentials.filter(req => presentRoleSet.has(req));
          if (hitNonRoot.length === nonRootEssentials.length && presentRoleSet.size >= 2) {
            const slashSymbol = `${c.name} (no R) / ${bassEntry.note?.getName()}`;
            const score = presentRoleSet.size * 18 - (totalTonesInDef - presentRoleSet.size) * 5;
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
    const notesData = cand.notesData || psg.getNotesAt(cand.fret);
    if (bassContextRoot && playBassRootWithGrip) {
      soundEngine.strumGripWithBass(notesData, cand.strings, new Note(`${bassContextRoot}2`).num);
      return;
    }
    soundEngine.strumGrip(notesData, cand.strings);
  };

  // Nudge fret -1f / +1f smoothly across the 12th-fret boundary (0..24) while preserving actuated pedals/levers
  const handleSlideGrip = (delta: number) => {
    const nextFret = Math.max(0, Math.min(24, highlightedFret + delta));
    if (sKeys.length > 0) {
      const nextMap: Record<number, number> = {};
      sKeys.forEach(k => {
        nextMap[k] = Math.max(0, Math.min(24, selectedStrings[k] + delta));
      });
      onSelectStrings(nextMap);
    }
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
      : effectiveLens?.name || `Fret ${activeGripCandidate.fret} (${activeGripCandidate.mechLabel})`;
    const nextCount = queuedGrips.length + 1;
    setQueuedGrips(prev => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        label,
        grip: {
          ...activeGripCandidate,
          strings: [...activeGripCandidate.strings],
          stringFrets: activeGripCandidate.stringFrets ? [...activeGripCandidate.stringFrets] : [],
          mechList: [...activeGripCandidate.mechList]
        }
      }
    ]);
    showStudioToast(`Queued ${label} (${nextCount} in Queue)`, {
      actionLabel: 'View Queue',
      onAction: () => setShowQueueDrawer(true),
      duration: 2600
    });
  };

  const renderMatchTile = (m: any, mIdx: number, isRootless: boolean) => {
      const cardKey = `${isRootless ? 'rl' : 'dir'}-${mIdx}-${m.chord.name}`;
      const isSelected = effectiveLens?.name === m.chord.name;
      const matchCand = buildGripCandidateForLens(m.chord);
      if (!matchCand) return null;
      const nns = chordSlotToNnsItem(
        { root: m.chord.rootName, type: m.chord.typeName || m.chord.type || 'M', bass: 'any' },
        gripKeyCenter
      );
      const degMeta = getChromaticDegreeMeta(nns.degree, nns.quality);

      if (showMatchDiagrams) {
        return (
          <div
            key={cardKey}
            data-testid={`grip-lab-match-card-${mIdx}`}
            data-pg-context-type="griplab-card"
            data-chord-symbol={m.chord.name}
            data-chord-root={m.chord.rootName}
            data-chord-type={m.chord.typeName || m.chord.type || 'M'}
            data-pg-context-payload={JSON.stringify({
              chordName: m.chord.name,
              chordRoot: m.chord.rootName,
              chordQuality: m.chord.typeName || m.chord.type || 'M',
              fret: matchCand.fret,
              grip: matchCand
            })}
            className="flex flex-col gap-1"
          >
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
              label={`${isRootless ? `${m.chord.name} (no R)` : m.chord.name} · ${m.invLabel}`}
              nnsBadge={`${nns.degree || '1'}${nns.quality ?? ''}`}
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
        );
      }

      return (
        <button
          key={cardKey}
          type="button"
          data-testid={`grip-lab-match-card-${mIdx}`}
          data-pg-context-type="griplab-card"
          data-chord-symbol={m.chord.name}
          data-chord-root={m.chord.rootName}
          data-chord-type={m.chord.typeName || m.chord.type || 'M'}
          onClick={() => {
            onSelectLensChord(m.chord);
            auditionGripWithOptionalBass(matchCand);
          }}
          className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
            isSelected
              ? 'bg-amber-500/15 border-[var(--pg-accent-amber)]'
              : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] hover:border-[var(--pg-border-bright)]'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              style={{ backgroundColor: degMeta.colorHex }}
              className="px-1.5 py-0.5 rounded font-mono font-bold text-[10px] text-white shrink-0"
            >
              {nns.degree || '1'}{nns.quality ?? ''}
            </span>
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate" style={{ color: 'var(--pg-text-main)' }}>
                {m.chord.name}{isRootless ? ' (no root)' : ''}
              </div>
              <div className="text-[11px] font-mono truncate" style={{ color: 'var(--pg-text-muted)' }}>
                {m.invLabel}
              </div>
            </div>
          </div>
          <span className="text-[10.5px] font-mono text-amber-300 shrink-0">
            {isSelected ? 'Active Lens' : 'Preview'}
          </span>
        </button>
      );
    };

  React.useEffect(() => {
    actionRegistry.current.gripLab = {
      slideGrip: (delta: number) => handleSlideGrip(delta),
      queueCurrentGrip: () => handleQueueCurrentGrip(),
      clearGrip: () => onSelectStrings({}),
      clearSelectedStrings: () => onSelectStrings({}),
      setImpliedBassRoot: (root: string | null) => {
        setBassContextRoot(root);
      },
      setImpliedBassNote: (root: string) => {
        setBassContextRoot(root);
      },
      disableImpliedBass: () => {
        setBassContextRoot(null);
      },
      setBassToLowestSelected: () => {
        if (activeEntries.length === 0) return;
        const lowest = [...activeEntries].sort((a, b) => (a.note?.num ?? 0) - (b.note?.num ?? 0))[0];
        const rName = lowest?.note?.getName() || 'C';
        setBassContextRoot(rName);
      },
      setBassMajor3rdBelow: () => {
        if (activeEntries.length === 0) return;
        const lowest = [...activeEntries].sort((a, b) => (a.note?.num ?? 0) - (b.note?.num ?? 0))[0];
        const targetPc = ((lowest?.note?.getPitchClass() ?? 0) - 4 + 12) % 12;
        const rName = CHROMATIC_SMART[targetPc] || 'C';
        setBassContextRoot(rName);
      },
      auditionWithImpliedBass: () => {
        if (activeGripCandidate) {
          auditionGripWithOptionalBass(activeGripCandidate);
        }
      },
      strumActiveGrip: () => {
        if (activeGripCandidate) {
          auditionGripWithOptionalBass(activeGripCandidate);
        }
      },
      arpeggiateActiveGrip: () => {
        if (!activeGripCandidate) return;
        soundEngine.init();
        const notesAtFret = activeGripCandidate.notesData || psg.getNotesAt(activeGripCandidate.fret);
        const notes = activeGripCandidate.strings
          .map(sIdx => notesAtFret[Number(sIdx)]?.note)
          .filter((n): n is Note => Boolean(n));
        notes.forEach((n, idx) => {
          soundEngine.playNote(n, { delay: idx * 0.14, duration: 0.65 });
        });
      },
      getState: () => ({
        lensName: effectiveLens?.name || 'No notes selected',
        bassContextRoot,
        activeGripCandidate,
        selectedCount: activeEntries.length
      })
    };
  }, [actionRegistry, activeEntries, activeGripCandidate, bassContextRoot, effectiveLens, psg]);

  React.useEffect(
    () => () => {
      actionRegistry.current.gripLab = undefined;
    },
    [actionRegistry]
  );

  const primaryNns = effectiveLens
    ? chordSlotToNnsItem(
        {
          root: effectiveLens.rootName,
          type: (effectiveLens as any).typeName || (effectiveLens as any).type || 'M',
          bass: 'any'
        },
        gripKeyCenter
      )
    : null;
  const primaryDegMeta = primaryNns ? getChromaticDegreeMeta(primaryNns.degree, primaryNns.quality) : null;
  const quickGrabSets = React.useMemo(() => {
    const len = psg.notes.length;
    const candidates = [
      { label: 'Strings 3–5', indices: [2, 3, 4] },
      { label: 'Strings 4–6', indices: [3, 4, 5] },
      { label: 'Strings 5–6–8', indices: [4, 5, 7] },
      { label: 'Strings 6–8–10', indices: [5, 7, 9] }
    ];
    return candidates.filter(c => c.indices.every(i => i < len));
  }, [psg.notes.length]);

  return (
    <div className="space-y-3" data-testid="chord-identifier-inspector">
      {/* Bespoke Mobile Thumb String-Tap Picker (< 768px) */}
      <div
        data-testid="mobile-grip-string-picker"
        className="md:hidden luthier-surface p-2.5 space-y-2 font-mono text-[11px]"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center rounded-lg luthier-well overflow-hidden shrink-0">
            <button
              type="button"
              data-testid="mobile-grip-fret-prev"
              onClick={() => handleSlideGrip(-1)}
              className="px-2 py-1 text-slate-200 hover:bg-slate-800 font-bold cursor-pointer"
              aria-label="Fret down"
            >
              ◀
            </button>
            <span className="px-2 text-[11px] font-black text-amber-300 tabular-nums">
              Bar Fr {highlightedFret}
            </span>
            <button
              type="button"
              data-testid="mobile-grip-fret-next"
              onClick={() => handleSlideGrip(1)}
              className="px-2 py-1 text-slate-200 hover:bg-slate-800 font-bold cursor-pointer"
              aria-label="Fret up"
            >
              ▶
            </button>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="mobile-grip-strum-btn"
              onClick={() => {
                if (activeGripCandidate) {
                  auditionGripWithOptionalBass(activeGripCandidate);
                } else {
                  soundEngine.init();
                  soundEngine.strumGrip(
                    psg.getNotesAt(highlightedFret),
                    psg.notes.map((_, i) => (selectedStrings[i] !== undefined ? 1 : 0))
                  );
                }
              }}
              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px] cursor-pointer"
            >
              Strum
            </button>
            {sKeys.length > 0 && (
              <button
                type="button"
                onClick={() => onSelectStrings({})}
                className="px-2 py-1 rounded-lg luthier-btn text-[10.5px] font-bold"
              >
                Clear
              </button>
            )}
          </div>
        </div>
        <div
          className={`grid gap-1 ${
            psg.notes.length >= 12 ? 'grid-cols-6' : 'grid-cols-5'
          }`}
        >
          {psg.notes.map((_, sIdx) => {
            const pickedFret = selectedStrings[sIdx];
            const isActive = pickedFret !== undefined;
            const targetFret = pickedFret ?? highlightedFret;
            const cellD = psg.getNoteAt(sIdx, targetFret);
            const noteLabel = cellD?.note ? cellD.note.getName() : '·';
            const pulledMechs = Object.keys(psg.actuated).filter(
              m => psg.actuated[m] && psg.pedals[m]?.[sIdx]
            );
            return (
              <button
                key={sIdx}
                type="button"
                data-testid={`mobile-grip-str-btn-${sIdx}`}
                onClick={() => {
                  const next = { ...selectedStrings };
                  if (next[sIdx] !== undefined) {
                    delete next[sIdx];
                  } else {
                    next[sIdx] = highlightedFret;
                    const d = psg.getNoteAt(sIdx, highlightedFret);
                    if (d?.note) {
                      soundEngine.init();
                      soundEngine.playNote(d.note, {
                        startNote: d.openFretNote,
                        stringIdx: sIdx,
                        fret: highlightedFret
                      });
                    }
                  }
                  onSelectStrings(next);
                }}
                className={`min-h-[42px] px-1 py-1 rounded-lg border flex flex-col items-center justify-center leading-tight cursor-pointer transition-all ${
                  isActive
                    ? 'bg-amber-500 text-slate-950 border-amber-300 font-black shadow-xs'
                    : 'bg-slate-900/90 text-slate-300 border-slate-700'
                }`}
              >
                <span className="text-[9.5px] opacity-80">
                  S{sIdx + 1}
                  {pulledMechs.length > 0 ? `·${pulledMechs.join('')}` : ''}
                </span>
                <span className="text-xs font-extrabold">{noteLabel}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Empty / Single-String Guided Readout */}
      {activeEntries.length < 2 ? (
        <div
          data-testid="grip-lab-empty-state"
          className="luthier-surface p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b" style={{ borderColor: 'var(--pg-border)' }}>
            <span
              className="text-[11px] font-semibold uppercase tracking-[0.14em]"
              style={{ color: 'var(--pg-text-muted)' }}
            >
              Chord Identifier
            </span>

            <div className="inline-flex items-center gap-1 luthier-well p-0.5 text-xs font-mono">
              <button
                type="button"
                data-testid="grip-lab-nudge-down"
                onClick={() => handleSlideGrip(-1)}
                className="px-2 py-1 rounded hover:bg-[var(--pg-bg-elevated)] text-slate-300 cursor-pointer"
                title="Slide down 1 fret"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 font-semibold text-amber-300 tabular-nums">
                Fret {highlightedFret}
              </span>
              <button
                type="button"
                data-testid="grip-lab-nudge-up"
                onClick={() => handleSlideGrip(1)}
                className="px-2 py-1 rounded hover:bg-[var(--pg-bg-elevated)] text-slate-300 cursor-pointer"
                title="Slide up 1 fret"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-2xl font-semibold leading-tight" style={{ color: 'var(--pg-text-main)' }}>
              Tap strings on the neck
            </h2>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--pg-text-muted)' }}>
              Select 2 to 4 strings on the fingerboard and engage pedals or knee levers to identify the chord name, interval roles, and upper-structure harmonies.
            </p>
          </div>

          {activeEntries.length === 1 && (
            <div className="flex items-center justify-between gap-2 px-3 py-2 luthier-well text-xs font-mono">
              <span>
                1 string picked: <strong className="text-amber-300">S{activeEntries[0].stringIdx + 1} · {activeEntries[0].note?.getNameWithOctave()}</strong>
              </span>
              <button
                type="button"
                data-testid="grip-lab-clear-btn"
                onClick={() => onSelectStrings({})}
                className="luthier-btn px-2 py-0.5 text-[11px]"
              >
                Clear
              </button>
            </div>
          )}

          <div className="space-y-2 pt-2 border-t" style={{ borderColor: 'var(--pg-border)' }}>
            <div
              className="text-[10.5px] font-semibold uppercase tracking-[0.12em]"
              style={{ color: 'var(--pg-text-muted)' }}
            >
              Quick Grabs at Fret {highlightedFret}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {quickGrabSets.map(set => (
                <button
                  key={set.label}
                  type="button"
                  onClick={() => handleQuickGrab(set.indices)}
                  className="luthier-btn px-2.5 py-1 text-xs"
                >
                  {set.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Live Identified Chord Readout Hero */}
          <div
            id="gripLabLensBanner"
            data-testid="grip-lab-sticky-header"
            data-lens-name={effectiveLens?.name || 'Custom Grip'}
            className="griplab-lens-box luthier-surface p-4 space-y-3.5"
          >
            {/* Top Utility Row: Nashville Key, Fret Stepper & Clear */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b" style={{ borderColor: 'var(--pg-border)' }}>
              <div className="flex items-center gap-1.5">
                {primaryNns && primaryDegMeta && (
                  <span
                    style={{ backgroundColor: primaryDegMeta.colorHex }}
                    className="px-2 py-0.5 rounded font-mono font-bold text-[11px] text-white"
                    title={`${primaryNns.degree || '1'}${primaryNns.quality || ''} (${primaryDegMeta.romanLabel}) in Key of ${gripKeyCenter}`}
                  >
                    {primaryNns.degree || '1'}{primaryNns.quality || ''} · {primaryDegMeta.romanLabel}
                  </span>
                )}
                <select
                  value={gripKeyCenter}
                  onChange={e => {
                    const nextK = e.target.value;
                    Note.setGlobalPreferFlats(isSmartFlatKey(nextK));
                    setGripKeyCenter(nextK);
                  }}
                  aria-label="Song Key for Nashville Analysis"
                  className="px-2 py-1 rounded-md border text-[11px] font-mono font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--pg-bg-recessed)',
                    borderColor: 'var(--pg-border)',
                    color: 'var(--pg-text-main)'
                  }}
                >
                  {CHROMATIC_SMART.map(k => (
                    <option key={k} value={k}>
                      Key of {k} ({getSmartKeySignatureMeta(k).signatureBadge})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <div className="inline-flex items-center luthier-well p-0.5 text-[11px] font-mono">
                  <button
                    type="button"
                    data-testid="grip-lab-nudge-down"
                    onClick={() => handleSlideGrip(-1)}
                    className="px-1.5 py-0.5 rounded hover:bg-[var(--pg-bg-elevated)] text-slate-300 cursor-pointer"
                    title="Slide grip down 1 fret"
                  >
                    <ArrowLeft className="w-3 h-3" />
                  </button>
                  <span className="px-1.5 font-semibold text-amber-300 tabular-nums">
                    Fr {highlightedFret}
                  </span>
                  <button
                    type="button"
                    data-testid="grip-lab-nudge-up"
                    onClick={() => handleSlideGrip(1)}
                    className="px-1.5 py-0.5 rounded hover:bg-[var(--pg-bg-elevated)] text-slate-300 cursor-pointer"
                    title="Slide grip up 1 fret"
                  >
                    <ArrowRight className="w-3 h-3" />
                  </button>
                </div>

                <button
                  type="button"
                  data-testid="grip-lab-clear-btn"
                  onClick={() => onSelectStrings({})}
                  title="Clear selected strings (Esc / Backspace)"
                  className="luthier-btn px-2 py-1 text-[11px]"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Clear</span>
                </button>
              </div>
            </div>

            {/* Hero Identified Chord Name + Standardized Vertical Fingerboard Slice */}
            <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
              <div className="flex-1 min-w-0 space-y-3 w-full">
                <div className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2 flex-wrap">
                    <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight" style={{ color: 'var(--pg-text-main)' }}>
                      {bassContextRoot && bassContextCandidates[0]
                        ? bassContextCandidates[0].chordSymbol
                        : effectiveLens?.name || 'Custom Voicing'}
                    </h2>
                    <span className="text-xs font-mono text-amber-300 font-semibold">
                      {activeMechLabel}
                    </span>
                  </div>
                  <p className="text-xs font-mono" style={{ color: 'var(--pg-text-muted)' }}>
                    {bassContextRoot && bassContextCandidates[0]
                      ? bassContextCandidates[0].contextSummary
                      : directMatches[0]?.invLabel ||
                        rootlessMatches[0]?.invLabel ||
                        `${activeEntries.length} selected strings`}
                  </p>
                </div>

                {/* Sounding Voices & Interval Roles */}
                <div
                  data-testid="grip-lab-mobile-summary-chip"
                  data-lens-name={effectiveLens?.name || 'Custom Grip'}
                  className="flex flex-wrap gap-1.5 font-mono text-[11px]"
                >
                  {activeEntries
                    .slice()
                    .reverse()
                    .map(e => {
                      const role = effectiveLens ? effectiveLens.contains(e.note) || '' : '';
                      return (
                        <span
                          key={e.stringIdx}
                          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md luthier-well"
                        >
                          <span style={{ color: 'var(--pg-text-muted)' }}>S{e.stringIdx + 1}</span>
                          <span className="font-semibold" style={{ color: 'var(--pg-text-main)' }}>
                            {e.note?.getNameWithOctave()}
                          </span>
                          {role && (
                            <span className={`px-1 py-0.2 rounded text-[10px] font-bold ${role}`}>
                              {role}
                            </span>
                          )}
                        </span>
                      );
                    })}
                </div>

                {/* Actions Row: Play + Queue + Send */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => activeGripCandidate && auditionGripWithOptionalBass(activeGripCandidate)}
                      className="luthier-btn-live px-3.5 py-1.5 text-xs"
                      title="Play selected strings with optional implied bass note"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Play</span>
                    </button>
                    <button
                      type="button"
                      data-testid="grip-lab-queue-grip-btn"
                      onClick={handleQueueCurrentGrip}
                      disabled={!activeGripCandidate}
                      className="luthier-btn px-2.5 py-1.5 text-xs"
                      title="Save grip into your scratchpad queue"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Save</span>
                    </button>
                    <button
                      type="button"
                      data-testid="grip-lab-queue-drawer-toggle"
                      onClick={() => setShowQueueDrawer(true)}
                      className="luthier-btn px-2.5 py-1.5 text-xs"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>Queue ({queuedGrips.length})</span>
                    </button>
                  </div>

                  {activeGripCandidate && (
                    <SendActionMenu
                      activeMode="gripanalyzer"
                      label="Send"
                      onSendToTab={() => onStampGripToTab(activeGripCandidate, effectiveLens?.name)}
                      onSendToCharts={
                        onStampGripToChart
                          ? () => onStampGripToChart(activeGripCandidate, effectiveLens?.name)
                          : undefined
                      }
                      onSendToVoiceLeading={
                        onSendGripToProgression
                          ? () => onSendGripToProgression(activeGripCandidate, effectiveLens?.name)
                          : undefined
                      }
                      onSendToChordAtlas={
                        onOpenInChordAtlas && effectiveLens
                          ? () =>
                              onOpenInChordAtlas(
                                effectiveLens.rootName,
                                (effectiveLens as any).typeName || (effectiveLens as any).type || 'M'
                              )
                          : undefined
                      }
                    />
                  )}
                </div>
              </div>

              {activeGripCandidate && (
                <div className="shrink-0 self-center sm:self-start" data-testid="grip-lab-hero-vertical-slice">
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
                    isSelected={true}
                    label={
                      bassContextRoot && bassContextCandidates[0]
                        ? bassContextCandidates[0].chordSymbol
                        : effectiveLens?.name || 'Custom'
                    }
                    nnsBadge={primaryNns ? `${primaryNns.degree || '1'}${primaryNns.quality ?? ''}` : undefined}
                    nnsColorHex={primaryDegMeta?.colorHex}
                    onStrum={() => auditionGripWithOptionalBass(activeGripCandidate)}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Interactive Implied Bass Context Bar */}
          <div
            data-testid="grip-lab-bass-context-bar"
            data-implied-bass={bassContextRoot || 'None'}
            className="implied-bass-wrapper luthier-surface p-3.5 space-y-2.5 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className="text-[10.5px] font-semibold uppercase tracking-[0.12em]"
                style={{ color: 'var(--pg-text-muted)' }}
              >
                Test Over Bass Note
              </span>
              <div className="flex items-center gap-2">
                {bassContextRoot && (
                  <label className="inline-flex items-center gap-1.5 text-[11px] cursor-pointer select-none" style={{ color: 'var(--pg-text-muted)' }}>
                    <input
                      type="checkbox"
                      checked={playBassRootWithGrip}
                      onChange={e => setPlayBassRootWithGrip(e.target.checked)}
                      className="rounded text-amber-500"
                    />
                    <span>Sound {bassContextRoot}2 Bass</span>
                  </label>
                )}
                <button
                  type="button"
                  data-testid="bass-context-none-btn"
                  onClick={() => setBassContextRoot(null)}
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${
                    bassContextRoot === null
                      ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold'
                      : 'luthier-btn'
                  }`}
                >
                  None
                </button>
              </div>
            </div>

            <div className="grid grid-cols-6 sm:grid-cols-12 gap-1 luthier-well p-1 font-mono">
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
                  title={`Hear and analyze grip over ${r} bass`}
                  className={`py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
                    bassContextRoot !== null && Note.pitchClassFromName(bassContextRoot) === Note.pitchClassFromName(r)
                      ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>

            {bassContextRoot && (
              <div
                data-testid="grip-lab-bass-context-results"
                className="p-2.5 luthier-well space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-semibold text-amber-300">
                    Over {bassContextRoot} Bass
                  </span>
                  <select
                    data-testid="bass-context-rhythm-quality"
                    value={rhythmChordType}
                    onChange={e => setRhythmChordType(e.target.value)}
                    className="px-2 py-0.5 rounded border text-[11px] font-mono"
                    style={{
                      backgroundColor: 'var(--pg-bg-card)',
                      borderColor: 'var(--pg-border)',
                      color: 'var(--pg-text-main)'
                    }}
                  >
                    <option value="M">{bassContextRoot} Major</option>
                    <option value="m">{bassContextRoot} Minor</option>
                    <option value="dom7">{bassContextRoot}7</option>
                    <option value="M7">{bassContextRoot}Maj7</option>
                    <option value="m7">{bassContextRoot}m7</option>
                    <option value="maj9">{bassContextRoot}Maj9</option>
                    <option value="dom9">{bassContextRoot}9</option>
                    <option value="m9">{bassContextRoot}m9</option>
                  </select>
                </div>
                {bassContextCandidates.length === 0 ? (
                  <p className="text-[11px]" style={{ color: 'var(--pg-text-muted)' }}>
                    Upper-structure polychord over {bassContextRoot} bass.
                  </p>
                ) : showMatchDiagrams ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {bassContextCandidates.slice(0, 4).map((opt, bIdx) => {
                      const bassCand = buildGripCandidateForLens(opt.chord);
                      if (!bassCand) return null;
                      const isSel = effectiveLens?.name === opt.chord.name;
                      return (
                        <div key={opt.id} data-testid={`grip-lab-bass-card-${bIdx}`}>
                          <VerticalGripSlice
                            fret={bassCand.fret}
                            isSlant={bassCand.isSlant}
                            maxFret={bassCand.maxFret}
                            mechs={bassCand.mechList}
                            strings={bassCand.strings}
                            stringFrets={bassCand.stringFrets}
                            totalStrings={psg.notes.length}
                            psg={psg}
                            notesData={bassCand.notesData}
                            bassStringIdx={bassCand.bassStringIdx}
                            compact={true}
                            scale={0.9}
                            isSelected={isSel}
                            label={opt.chordSymbol}
                            onStrum={() => {
                              onSelectLensChord(opt.chord);
                              auditionGripWithOptionalBass(bassCand);
                            }}
                          />
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {bassContextCandidates.slice(0, 4).map((opt, bIdx) => {
                      const bassCand = buildGripCandidateForLens(opt.chord);
                      if (!bassCand) return null;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          data-testid={`grip-lab-bass-card-${bIdx}`}
                          onClick={() => {
                            onSelectLensChord(opt.chord);
                            auditionGripWithOptionalBass(bassCand);
                          }}
                          className={`px-2.5 py-1 rounded-md border text-xs font-mono font-semibold cursor-pointer ${
                            effectiveLens?.name === opt.chord.name
                              ? 'bg-amber-500/20 border-[var(--pg-accent-amber)] text-amber-300'
                              : 'luthier-btn'
                          }`}
                        >
                          {opt.chordSymbol}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Direct & Rootless Chord Matches */}
          {(directMatches.length > 0 || rootlessMatches.length > 0) && (
            <div className="luthier-surface p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[10.5px] font-semibold uppercase tracking-[0.12em]"
                  style={{ color: 'var(--pg-text-muted)' }}
                >
                  Matching Interpretations ({directMatches.length + rootlessMatches.length})
                </span>
                <button
                  type="button"
                  onClick={() => setShowMatchDiagrams(prev => !prev)}
                  className="luthier-btn px-2 py-0.5 text-[11px]"
                >
                  {showMatchDiagrams ? 'Compact List' : 'Grip Slices'}
                </button>
              </div>

              {directMatches.length > 0 && (
                <div className={showMatchDiagrams ? 'flex flex-wrap gap-2.5' : 'space-y-1.5'}>
                  {directMatches.slice(0, 8).map((m, mIdx) => renderMatchTile(m, mIdx, false))}
                </div>
              )}

              {rootlessMatches.length > 0 && (
                <div className="space-y-1.5 pt-2 border-t" style={{ borderColor: 'var(--pg-border)' }}>
                  <div
                    className="text-[10px] font-semibold uppercase tracking-[0.12em]"
                    style={{ color: 'var(--pg-text-muted)' }}
                  >
                    Rootless / Upper-Structure
                  </div>
                  <div className={showMatchDiagrams ? 'flex flex-wrap gap-2.5' : 'space-y-1.5'}>
                    {rootlessMatches.slice(0, 6).map((m, mIdx) => renderMatchTile(m, mIdx, true))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Saved / Queued Grips Non-Blocking Inspector Drawer */}
      <InspectorDrawer
        isOpen={showQueueDrawer}
        onClose={() => setShowQueueDrawer(false)}
        title="Saved Grip Queue"
        subtitle="Reorder grips or stamp them directly into Tab & Staff Studio"
        testId="grip-lab-saved-queue"
        footer={
          queuedGrips.length > 0 ? (
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setQueuedGrips([])}
                className="luthier-btn px-3 py-1.5 text-xs"
              >
                Clear Queue
              </button>
              <button
                type="button"
                data-testid="stamp-all-queued-grips-btn"
                onClick={() => {
                  queuedGrips.forEach(item => onStampGripToTab(item.grip, item.label));
                  setShowQueueDrawer(false);
                }}
                className="luthier-btn-brass px-3.5 py-1.5 text-xs"
              >
                + Stamp All ({queuedGrips.length}) to Tab
              </button>
            </div>
          ) : undefined
        }
      >
        {queuedGrips.length === 0 ? (
          <p className="text-xs" style={{ color: 'var(--pg-text-muted)' }}>
            No grips queued yet. Identify a chord and click Save to collect voicings here.
          </p>
        ) : (
          <div className="space-y-2">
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
                className="p-2.5 rounded-lg luthier-well flex items-center gap-3 cursor-grab active:cursor-grabbing"
              >
                <div className="shrink-0">
                  <VerticalGripSlice
                    fret={item.grip.fret}
                    isSlant={item.grip.isSlant}
                    maxFret={item.grip.maxFret}
                    mechs={item.grip.mechList}
                    strings={item.grip.strings}
                    stringFrets={item.grip.stringFrets}
                    totalStrings={psg.notes.length}
                    psg={psg}
                    notesData={item.grip.notesData}
                    bassStringIdx={item.grip.bassStringIdx}
                    compact={true}
                    scale={0.78}
                    onStrum={() => auditionGripWithOptionalBass(item.grip)}
                  />
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="text-xs font-semibold truncate" style={{ color: 'var(--pg-text-main)' }}>
                    {qIdx + 1}. {item.label}
                  </div>
                  <div className="text-[10.5px] font-mono text-amber-300">
                    Fret {item.grip.fret} · {item.grip.mechLabel}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => auditionGripWithOptionalBass(item.grip)}
                      className="luthier-btn px-2 py-0.5 text-[10.5px]"
                    >
                      Play
                    </button>
                    <button
                      type="button"
                      onClick={() => onStampGripToTab(item.grip, item.label)}
                      className="luthier-btn px-2 py-0.5 text-[10.5px] text-amber-300"
                    >
                      + Tab
                    </button>
                    <button
                      type="button"
                      onClick={() => setQueuedGrips(prev => prev.filter((_, i) => i !== qIdx))}
                      className="luthier-btn px-2 py-0.5 text-[10.5px]"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </InspectorDrawer>
    </div>
  );
};

