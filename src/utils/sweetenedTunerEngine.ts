import { PedalSteelGuitar } from './musicTheory';

export type TunerTemperament = 'sweetened_ji' | 'equal';

export interface SweetenedTuningTarget {
  id: string;
  kind: 'open' | 'pull';
  stringIndex: number;
  stringNumber: number;
  mechId: string | null;
  label: string;
  noteName: string;
  midi: number;
  equalHz: number;
  sweetenedCentsOffset: number;
  targetHz: number;
}

const SEMITONE_JI_CENTS: Record<number, number> = {
  0: 0.0,     // Root (R)
  1: +12.0,   // b2 / b9
  2: +3.9,    // M2 / 9
  3: +15.6,   // m3
  4: -13.7,   // M3 (sweetened sweet-3rd target)
  5: -2.0,    // P4
  6: -10.0,   // TT / b5
  7: +2.0,    // P5
  8: +13.7,   // m6 / #5
  9: -15.6,   // M6
  10: -17.5,  // m7 (dominant 7th)
  11: -11.7   // M7
};

function midiToHz(midi: number, centsOffset: number, a4Hz = 440): number {
  return a4Hz * Math.pow(2, (midi - 69 + centsOffset / 100) / 12);
}

/**
 * Infers the primary tonic pitch class for Sweetened JI compensation from open strings.
 */
function inferNeckTonicPitchClass(psg: PedalSteelGuitar, fallbackRoot?: string): number {
  const s0 = psg.notes?.[0] || '';
  const openList = psg.notes || [];
  // E9 signature: high F#4 + Eb4 + G#4 + E4 -> tonic E (4)
  if (openList.some(n => n.startsWith('G#')) && openList.some(n => n.startsWith('B'))) return 4;
  // C6 signature: E4 + C4 + A3 + G3 -> tonic C (0)
  if (openList.some(n => n.startsWith('C')) && openList.some(n => n.startsWith('A'))) return 0;
  if (fallbackRoot) {
    const clean = fallbackRoot.trim().toUpperCase();
    const map: Record<string, number> = {
      C: 0, 'C#': 1, DB: 1, D: 2, 'D#': 3, EB: 3, E: 4, F: 5, 'F#': 6, GB: 6,
      G: 7, 'G#': 8, AB: 8, A: 9, 'A#': 10, BB: 10, B: 11
    };
    if (map[clean] !== undefined) return map[clean];
  }
  const openCell = psg.getNoteAt(0, 0);
  if (s0 && openCell.note) return openCell.note.getPitchClass();
  return 0;
}

/**
 * Builds Sweetened JI and Equal-Temperament tuning targets for every open string
 * and every non-zero pedal/knee-lever stop in the active copedent.
 */
export function buildCopedentTuningTargets(
  psg: PedalSteelGuitar,
  rootKey = 'E',
  a4Hz = 440,
  temperament: TunerTemperament = 'sweetened_ji'
): SweetenedTuningTarget[] {
  const targets: SweetenedTuningTarget[] = [];
  const tonicPc = inferNeckTonicPitchClass(psg, rootKey);
  const openPsg = psg.getCopy();
  openPsg.resetStrings();

  for (let sIdx = 0; sIdx < openPsg.notes.length; sIdx++) {
    const cell = openPsg.getNoteAt(sIdx, 0);
    if (!cell.note) continue;
    const pc = cell.note.getPitchClass();
    const relSemi = ((pc - tonicPc) % 12 + 12) % 12;
    const cents = temperament === 'sweetened_ji' ? (SEMITONE_JI_CENTS[relSemi] ?? 0) : 0;
    const equalHz = midiToHz(cell.note.num, 0, a4Hz);
    const targetHz = midiToHz(cell.note.num, cents, a4Hz);

    targets.push({
      id: `open_s${sIdx + 1}`,
      kind: 'open',
      stringIndex: sIdx,
      stringNumber: sIdx + 1,
      mechId: null,
      label: `S${sIdx + 1} Open`,
      noteName: cell.note.getNameWithOctave(),
      midi: cell.note.num,
      equalHz: Math.round(equalHz * 100) / 100,
      sweetenedCentsOffset: cents,
      targetHz: Math.round(targetHz * 100) / 100
    });
  }

  for (const mech of openPsg.allMechanisms) {
    const pulls = openPsg.pedals[mech];
    if (!pulls) continue;
    const mechPsg = openPsg.getCopy();
    mechPsg.applyActuatedState({ [mech]: true });

    for (let sIdx = 0; sIdx < openPsg.notes.length; sIdx++) {
      const delta = pulls[sIdx] || 0;
      if (delta === 0) continue;
      const pulledCell = mechPsg.getNoteAt(sIdx, 0);
      if (!pulledCell.note) continue;
      const pc = pulledCell.note.getPitchClass();
      const relSemi = ((pc - tonicPc) % 12 + 12) % 12;
      const cents = temperament === 'sweetened_ji' ? (SEMITONE_JI_CENTS[relSemi] ?? 0) : 0;
      const equalHz = midiToHz(pulledCell.note.num, 0, a4Hz);
      const targetHz = midiToHz(pulledCell.note.num, cents, a4Hz);

      targets.push({
        id: `pull_${mech}_s${sIdx + 1}`,
        kind: 'pull',
        stringIndex: sIdx,
        stringNumber: sIdx + 1,
        mechId: mech,
        label: `${mech} · S${sIdx + 1}`,
        noteName: pulledCell.note.getNameWithOctave(),
        midi: pulledCell.note.num,
        equalHz: Math.round(equalHz * 100) / 100,
        sweetenedCentsOffset: cents,
        targetHz: Math.round(targetHz * 100) / 100
      });
    }
  }

  return targets;
}

/**
 * Matches an incoming fundamental frequency (Hz) against either a locked target
 * or the closest target in the list, computing signed cent error relative to `targetHz`.
 */
export function matchPitchToTuningTarget(
  freqHz: number,
  targets: SweetenedTuningTarget[],
  lockedTargetId?: string | null
): { target: SweetenedTuningTarget; centsError: number; inTune: boolean } | null {
  if (!Number.isFinite(freqHz) || freqHz <= 0 || targets.length === 0) return null;

  let chosen: SweetenedTuningTarget | undefined;
  if (lockedTargetId) {
    chosen = targets.find(t => t.id === lockedTargetId);
  }
  if (!chosen) {
    let minAbsCents = Infinity;
    for (const t of targets) {
      const cents = 1200 * Math.log2(freqHz / t.targetHz);
      if (Math.abs(cents) < minAbsCents) {
        minAbsCents = Math.abs(cents);
        chosen = t;
      }
    }
  }
  if (!chosen) return null;

  const centsError = Math.round(1200 * Math.log2(freqHz / chosen.targetHz) * 10) / 10;
  return {
    target: chosen,
    centsError,
    inTune: Math.abs(centsError) <= 3.5
  };
}
