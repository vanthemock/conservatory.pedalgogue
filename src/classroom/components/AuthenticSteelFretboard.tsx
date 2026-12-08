// ============================================================================
// PEDALGOGUE CONSERVATORY — AUTHENTIC OG LUTHIER FRETBOARD WRAPPER
// Mounts src/components/Fretboard.tsx everywhere Conservatory needs a steel neck:
// LivePedalSteelDock, PedalSteelBridgeDrawer, and inline classroom figures.
// ============================================================================

import React, { useEffect, useMemo, useState } from 'react';
import { Fretboard } from '../../components/Fretboard';
import {
  FretboardView,
  GripCandidate,
  MobileFretboardMode,
  NeckType,
  NoteCellData,
  WorkstationMode
} from '../../types/pedalSteel';
import { Chord, Note, PedalSteelGuitar, Scale } from '../../utils/musicTheory';
import { soundEngine } from '../../services/soundEngine';
import { useConservatoryStudioBus } from '../conservatoryConceptBus';
import type { ConservatoryConceptPayload } from '../../types/studioBridge';
import { getKeySignature, spellMidiInKey } from '../../theory/spelledPitch';

interface AuthenticSteelFretboardProps {
  currentNeck: NeckType;
  psg: PedalSteelGuitar;
  activeKey?: string;
  highlightedFret: number;
  onFretChange?: (fret: number) => void;
  highlightedPocketFrets?: number[];
  activeGripOverride?: GripCandidate | null;
  selectedStrings: Record<number, number>;
  onSelectStrings?: React.Dispatch<React.SetStateAction<Record<number, number>>>;
  activeMode?: WorkstationMode;
  scaleType?: string;
  chordType?: string;
  activePresetKey?: string;
  onSelectPresetKey?: (presetKey: string) => void;
  onPedalToggle?: (mech: string) => void;
  onReleaseAllMechs?: () => void;
  onOpenCopedentStudio?: () => void;
  compact?: boolean;
  minimalChrome?: boolean;
  maxFret?: number;
  centsOffset?: number;
  conceptTitle?: string;
}

export const AuthenticSteelFretboard: React.FC<AuthenticSteelFretboardProps> = ({
  currentNeck,
  psg,
  activeKey = 'C',
  highlightedFret,
  onFretChange,
  highlightedPocketFrets = [],
  activeGripOverride = null,
  selectedStrings,
  onSelectStrings,
  activeMode = 'gripanalyzer',
  scaleType = 'ionian',
  chordType = 'M',
  activePresetKey,
  onSelectPresetKey,
  onPedalToggle,
  onReleaseAllMechs,
  onOpenCopedentStudio,
  compact = false,
  minimalChrome = false,
  maxFret = 15,
  centsOffset = 0,
  conceptTitle = 'Pedal Steel Fingerboard Selection'
}) => {
  const bus = useConservatoryStudioBus();
  const [fbView, setFbView] = useState<FretboardView>('both');
  const [fbMaxFret, setFbMaxFret] = useState<number>(maxFret);
  const [mutedStrings, setMutedStrings] = useState<Set<number>>(() => new Set());
  const [mobileMode, setMobileMode] = useState<MobileFretboardMode>('scroll');

  useEffect(() => {
    if (highlightedFret > fbMaxFret) {
      setFbMaxFret(Math.min(24, Math.max(highlightedFret + 2, 18)));
    }
  }, [highlightedFret, fbMaxFret]);

  const isMobileScreen =
    typeof window !== 'undefined' ? window.innerWidth < 768 : false;

  const musicalObject = useMemo(() => {
    if (activeMode === 'scale') {
      return new Scale(activeKey || 'C', scaleType || 'ionian');
    }
    return new Chord(activeKey || 'C', chordType || 'M', 'any');
  }, [activeMode, activeKey, scaleType, chordType]);

  const buildCurrentConceptPayload = (): ConservatoryConceptPayload => {
    const activeMechs = Object.keys(psg.actuated || {}).filter(k => psg.actuated[k]);
    const midis: number[] = [];
    const stringIndices: number[] = [];

    if (activeGripOverride && Array.isArray(activeGripOverride.strings)) {
      activeGripOverride.strings.forEach((role, sIdx) => {
        if (!role) return;
        const f = activeGripOverride.stringFrets?.[sIdx] ?? activeGripOverride.fret;
        const cell = activeGripOverride.notesData?.[sIdx] || psg.getNoteAt(sIdx, f);
        if (cell?.note) {
          midis.push(cell.note.num);
          stringIndices.push(sIdx);
        }
      });
    } else {
      Object.entries(selectedStrings).forEach(([sStr, f]) => {
        const sIdx = Number(sStr);
        const cell = psg.getNoteAt(sIdx, f);
        if (cell?.note) {
          midis.push(cell.note.num);
          stringIndices.push(sIdx);
        }
      });
    }

    const ks = getKeySignature(activeKey || 'C', 'major');
    const noteNames = midis.map(m => spellMidiInKey(m, ks).letter);

    return {
      kind: 'chord',
      title: activeGripOverride?.chord?.name || conceptTitle,
      subtitle: `${currentNeck.toUpperCase()} · Fret ${highlightedFret}${activeMechs.length ? ` · ${activeMechs.join('+')}` : ''}`,
      root: activeGripOverride?.chord?.rootName || noteNames[0] || activeKey,
      chordQuality: activeGripOverride?.chord?.typeName || activeGripOverride?.chord?.type || chordType,
      chordSymbol: activeGripOverride?.chord?.name,
      midis: midis.sort((a, b) => a - b),
      recommendedNeck: currentNeck,
      fret: activeGripOverride?.fret ?? highlightedFret,
      mechs: activeMechs,
      stringIndices
    };
  };

  const handleStrum = (fretOverride?: number) => {
    soundEngine.init();
    const fTarget = typeof fretOverride === 'number' ? fretOverride : highlightedFret;
    const picked = Object.entries(selectedStrings);
    if (picked.length > 0 && !activeGripOverride) {
      const notes = picked
        .map(([sStr, f]) => {
          const sIdx = Number(sStr);
          if (mutedStrings.has(sIdx)) return null;
          const useFret = typeof fretOverride === 'number' ? fTarget : f;
          const cell = psg.getNoteAt(sIdx, useFret);
          return cell?.note ? { sIdx, fret: useFret, cell } : null;
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
        .sort((a, b) => a.cell.note!.num - b.cell.note!.num);
      notes.forEach((n, idx) => {
        soundEngine.playNote(n.cell.note!, {
          startNote: n.cell.openFretNote || undefined,
          delay: idx * 0.035,
          duration: 1.4,
          centsOffset,
          stringIdx: n.sIdx,
          fret: n.fret,
          ignoreSatbMixer: true
        });
      });
      return;
    }

    if (activeGripOverride && Array.isArray(activeGripOverride.strings)) {
      const notes = activeGripOverride.strings
        .map((role, sIdx) => {
          if (!role || mutedStrings.has(sIdx)) return null;
          const f = activeGripOverride.stringFrets?.[sIdx] ?? activeGripOverride.fret;
          const cell = activeGripOverride.notesData?.[sIdx] || psg.getNoteAt(sIdx, f);
          return cell?.note ? { sIdx, fret: f, cell } : null;
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
        .sort((a, b) => a.cell.note!.num - b.cell.note!.num);
      notes.forEach((n, idx) => {
        soundEngine.playNote(n.cell.note!, {
          startNote: n.cell.openFretNote || undefined,
          delay: idx * 0.035,
          duration: 1.4,
          centsOffset,
          stringIdx: n.sIdx,
          fret: n.fret,
          ignoreSatbMixer: true
        });
      });
    }
  };

  return (
    <div className="authentic-og-fretboard-wrap rounded-xl overflow-hidden">
      <Fretboard
        currentNeck={currentNeck}
        psg={psg}
        activeMode={activeMode}
        musicalObject={musicalObject}
        highlightedFret={highlightedFret}
        highlightedPocketFrets={highlightedPocketFrets}
        activeGripOverride={activeGripOverride}
        selectedStrings={selectedStrings}
        mutedStrings={mutedStrings}
        fbView={fbView}
        fbMaxFret={fbMaxFret}
        isMobileMode={isMobileScreen}
        mobileFretboardMode={mobileMode}
        markerStyle="suits"
        isSlimNeck={compact}
        hideTopControls={minimalChrome}
        progressionCount={bus.studioCounts.progressionCount}
        tabStepCount={bus.studioCounts.tabStepCount}
        activePresetKey={activePresetKey}
        onSelectPresetKey={onSelectPresetKey}
        onPedalToggle={onPedalToggle}
        onReleaseAllMechs={onReleaseAllMechs}
        onOpenCopedentStudio={onOpenCopedentStudio}
        onFbViewChange={setFbView}
        onFbMaxFretChange={setFbMaxFret}
        onMobileFretboardModeChange={setMobileMode}
        onToggleStringMute={sIdx => {
          setMutedStrings(prev => {
            const next = new Set(prev);
            if (next.has(sIdx)) next.delete(sIdx);
            else next.add(sIdx);
            return next;
          });
        }}
        onFretClick={fret => {
          onFretChange?.(fret);
          if (onSelectStrings && Object.keys(selectedStrings).length > 0) {
            const moved: Record<number, number> = {};
            Object.keys(selectedStrings).forEach(s => {
              moved[Number(s)] = fret;
            });
            onSelectStrings(moved);
          }
          handleStrum(fret);
        }}
        onCellClick={(stringIdx, fret, cellData: NoteCellData) => {
          onFretChange?.(fret);
          const isDeselecting = selectedStrings[stringIdx] === fret;
          if (!isDeselecting && cellData?.note) {
            soundEngine.init();
            soundEngine.playNote(cellData.note, {
              startNote: cellData.openFretNote || undefined,
              duration: 1.1,
              centsOffset,
              stringIdx,
              fret,
              ignoreSatbMixer: true
            });
          }
          onSelectStrings?.(prev => {
            const next = { ...prev };
            if (next[stringIdx] === fret) delete next[stringIdx];
            else next[stringIdx] = fret;
            return next;
          });
        }}
        onStrumGrip={() => handleStrum()}
        onClearGrip={() => {
          onSelectStrings?.({});
        }}
        onStampToTab={() => bus.transferConcept('tabwriter', buildCurrentConceptPayload())}
        onTransportToGripLab={() => bus.transferConcept('gripanalyzer', buildCurrentConceptPayload())}
        onTransportToChords={() => bus.transferConcept('chord', buildCurrentConceptPayload())}
        onTransportToProgression={() => bus.transferConcept('progression', buildCurrentConceptPayload())}
        onTransportToChart={() => bus.transferConcept('nnschart', buildCurrentConceptPayload())}
      />
    </div>
  );
};
