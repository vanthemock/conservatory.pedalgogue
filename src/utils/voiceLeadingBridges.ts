import {
  ChordSlot,
  GripCandidate,
  NoteDuration,
  ProgressionPathStep,
  TabStep
} from '../types/pedalSteel';
import {
  CHROMATIC_FLAT,
  CHROMATIC_SMART,
  Chord,
  Note,
  PedalSteelGuitar,
  computeProgressionVoiceLeading,
  isSmartFlatKey
} from './musicTheory';
import { gripCandidateToTabNotes } from './appWorkbenchHelpers';

export interface PassingBridgeSuggestion {
  id: string;
  kind: 'chromatic_approach' | 'diminished_passing' | 'secondary_dominant' | 'tritone_sub';
  title: string;
  rationale: string;
  slot: ChordSlot;
  previewFret: number | null;
  previewMechLabel: string;
}

/**
 * Generates up to 3 authentic pedal-steel passing-chord bridge insertions between
 * two consecutive progression slots (`prevSlot -> nextSlot`), solved near the active pocket.
 */
export function suggestPassingBridges(
  prevSlot: ChordSlot,
  nextSlot: ChordSlot,
  prevGrip: GripCandidate | undefined,
  nextGrip: GripCandidate | undefined,
  keyRoot = 'C',
  psg?: PedalSteelGuitar
): PassingBridgeSuggestion[] {
  const preferFlats = isSmartFlatKey(keyRoot) || Note.globalPreferFlats;
  const scaleArr = preferFlats ? CHROMATIC_FLAT : CHROMATIC_SMART;
  const nextRootPc = Note.pitchClassFromName(nextSlot.root || 'C');
  const prevRootPc = Note.pitchClassFromName(prevSlot.root || 'C');
  const anchorFret = nextGrip?.fret ?? prevGrip?.fret ?? 3;
  const dirFromPrev = prevGrip && nextGrip && nextGrip.fret < prevGrip.fret ? -1 : 1;

  const suggestions: PassingBridgeSuggestion[] = [];
  const seenKey = new Set<string>();

  const tryPush = (
    id: string,
    kind: PassingBridgeSuggestion['kind'],
    title: string,
    rationale: string,
    candidateSlot: ChordSlot
  ) => {
    const sig = `${candidateSlot.root}|${candidateSlot.type}|${candidateSlot.bass}`;
    if (seenKey.has(sig)) return;
    seenKey.add(sig);

    let previewFret: number | null = null;
    let previewMechLabel = 'Open';
    if (psg) {
      const solved = computeProgressionVoiceLeading(
        [candidateSlot],
        psg,
        'locked',
        '4',
        anchorFret,
        {},
        { allowRootless: true }
      );
      if (solved[0]) {
        previewFret = solved[0].fret;
        previewMechLabel = solved[0].mechLabel || 'Open';
      }
    }

    suggestions.push({
      id,
      kind,
      title,
      rationale,
      slot: candidateSlot,
      previewFret,
      previewMechLabel
    });
  };

  // 1. Chromatic Approach Slide (+/- 1 semitone into target chord)
  const approachPc = (nextRootPc + (dirFromPrev > 0 ? 11 : 1)) % 12;
  const approachRoot = scaleArr[approachPc];
  const approachType = nextSlot.type || 'M';
  const approachChord = new Chord(approachRoot, approachType, 'R');
  tryPush(
    'chromatic_approach',
    'chromatic_approach',
    `${approachChord.name} (Chromatic Approach)`,
    `Smooth 1-fret pickup bar slide into ${new Chord(nextSlot.root, nextSlot.type, nextSlot.bass).name}.`,
    { root: approachRoot, type: approachType, bass: 'R', beats: 1 }
  );

  // 2. Diminished 7th Passing Lever (#iv°7 / chromatic bass connection)
  const dimStepPc =
    ((nextRootPc - prevRootPc + 12) % 12) === 2
      ? (prevRootPc + 1) % 12
      : (nextRootPc + 11) % 12;
  const dimRoot = scaleArr[dimStepPc];
  tryPush(
    'diminished_passing',
    'diminished_passing',
    `${dimRoot}°7 (Dim7 Passing)`,
    `Pedal-steel dim7 lever pivot walking chromatically into ${nextSlot.root}.`,
    { root: dimRoot, type: 'dim7', bass: 'R', beats: 1 }
  );

  // 3. Secondary Dominant V7/target or Tritone Sub bII7
  const secDomPc = (nextRootPc + 7) % 12;
  const secDomRoot = scaleArr[secDomPc];
  if (secDomPc !== prevRootPc) {
    tryPush(
      'secondary_dominant',
      'secondary_dominant',
      `${secDomRoot}7 (Secondary V7/${nextSlot.root})`,
      `Classic 3rd↔♭7 guide-tone turnaround resolving to ${nextSlot.root}.`,
      { root: secDomRoot, type: 'dom7', bass: 'R', beats: 1 }
    );
  } else {
    const tritonePc = (nextRootPc + 1) % 12;
    const tritoneRoot = scaleArr[tritonePc];
    tryPush(
      'tritone_sub',
      'tritone_sub',
      `${tritoneRoot}7 (Tritone Sub ♭II7)`,
      `Chromatic descending bass & shared 3rd/7th tritone resolution into ${nextSlot.root}.`,
      { root: tritoneRoot, type: 'dom7', bass: 'R', beats: 1 }
    );
  }

  return suggestions.slice(0, 3);
}

/**
 * Maps a Voice-Leading slot's beat length (`1 | 2 | 3 | 4`) to a standard notation duration + dotted flag.
 */
export function slotBeatsToDuration(beats?: number): { duration: NoteDuration; dotted?: boolean } {
  if (beats === 1) return { duration: 'q' };
  if (beats === 3) return { duration: 'h', dotted: true };
  if (beats === 4) return { duration: 'w' };
  return { duration: 'h' };
}

/**
 * Converts a solved progression path into `TabStep[]` for Tab & Staff Studio,
 * honoring per-slot beat durations and optional `Auto-Tie Common Tones` on stationary strings.
 */
export function buildProgressionTabSteps(
  path: ProgressionPathStep[],
  slots: ChordSlot[],
  psg: PedalSteelGuitar,
  exportTies: boolean
): TabStep[] {
  return path.map((entry, idx) => {
    const rawNotes = gripCandidateToTabNotes(entry, psg);
    if (exportTies && idx > 0) {
      const prevEntry = path[idx - 1];
      Object.entries(rawNotes).forEach(([sKey, currNote]) => {
        const sIdx = Number(sKey);
        const prevActive = Boolean(prevEntry.strings?.[sIdx]);
        const prevCell = prevEntry.notesData?.[sIdx] || psg.getNoteAt(sIdx, prevEntry.stringFrets?.[sIdx] ?? prevEntry.fret);
        const prevMidi = prevCell?.note?.num;
        if (prevActive && prevMidi !== undefined && currNote.midi === prevMidi) {
          currNote.tie = true;
          currNote.art = 'tie';
        }
      });
    }
    const { duration, dotted } = slotBeatsToDuration(slots[idx]?.beats);
    return {
      type: 'note',
      duration,
      ...(dotted ? { dotted: true } : {}),
      chordLabel: entry.chord?.name || `Step ${idx + 1}`,
      notes: rawNotes
    };
  });
}
