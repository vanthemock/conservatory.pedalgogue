// ============================================================================
// PEDALGOGUE CONSERVATORY — CROSS-NECK SATB -> PEDAL STEEL PROJECTOR
// Projects any 2-, 3-, or 4-voice SATB voicing onto E9, C6, U12, Lap Steel,
// or any custom CopedentData while preserving explicit S/A/T/B ownership
// ============================================================================

import { NeckType } from '../types/pedalSteel';
import { getMechanismCombinations, PedalSteelGuitar } from '../utils/musicTheory';
import { SATB_VOICE_ORDER, SatbVoiceId } from './satbScoreModel';
import { SpelledPitch, spelledPitchToMidi, spelledPitchToPitchClass } from './spelledPitch';

export type SteelProjectionMode = 'exact_or_folded' | 'rootless_upper' | 'slant_compare';

export interface ProjectedVoiceString {
  voice: SatbVoiceId;
  stringIdx: number;
  stringNumber: number; // 1-indexed
  fret: number;
  soundingMidi: number;
  targetMidi: number;
  octaveShift: number;
  spelledPitch: SpelledPitch;
  pedalDelta: number;
}

export interface SteelProjectionResult {
  neckId: NeckType;
  copedentLabel: string;
  schemaTag: string;
  mode: SteelProjectionMode;
  fret: number;
  isSlant: boolean;
  slantSpan: number;
  mechanisms: string[];
  mechLabel: string;
  assignments: ProjectedVoiceString[];
  fretZeroMathHint: string;
  voiceCoveragePct: number;
  score: number;
}

function getSchemaTagForNeck(neckId: NeckType): string {
  if (neckId === 'e9') return 'E9th Schema (Country / Modern Top-Down)';
  if (neckId === 'c6') return 'C6th Schema (Jazz / Swing Bottom-Up)';
  if (neckId === 'u12') return 'U12 Universal (Hybrid E9 + C6)';
  return 'Lap Steel (Non-Pedal / Slant Geometry)';
}

interface CandidateStringMatch {
  stringIdx: number;
  fret: number;
  soundingMidi: number;
  octaveShift: number;
  pedalDelta: number;
  localScore: number;
}

function solveVoiceAssignment(
  targetVoices: Array<{ voice: SatbVoiceId; pitch: SpelledPitch; midi: number; pc: number }>,
  stringMatchesByVoice: CandidateStringMatch[][]
): ProjectedVoiceString[] | null {
  let bestAssignments: ProjectedVoiceString[] | null = null;
  let bestScore = -Infinity;

  const usedStrings = new Set<number>();
  const current: ProjectedVoiceString[] = [];

  const backtrack = (idx: number, accScore: number) => {
    if (idx === targetVoices.length) {
      // Bonus for compact adjacent right-hand string grips
      const strIndices = current.map(c => c.stringIdx);
      const span = Math.max(...strIndices) - Math.min(...strIndices);
      const spanBonus = span <= 4 ? 14 : span <= 6 ? 6 : -4 * (span - 6);
      const total = accScore + spanBonus;
      if (total > bestScore) {
        bestScore = total;
        bestAssignments = [...current];
      }
      return;
    }

    const tv = targetVoices[idx];
    const candidates = stringMatchesByVoice[idx].slice(0, 5);
    for (const cand of candidates) {
      if (usedStrings.has(cand.stringIdx)) continue;
      usedStrings.add(cand.stringIdx);
      current.push({
        voice: tv.voice,
        stringIdx: cand.stringIdx,
        stringNumber: cand.stringIdx + 1,
        fret: cand.fret,
        soundingMidi: cand.soundingMidi,
        targetMidi: tv.midi,
        octaveShift: cand.octaveShift,
        spelledPitch: tv.pitch,
        pedalDelta: cand.pedalDelta
      });
      backtrack(idx + 1, accScore + cand.localScore);
      current.pop();
      usedStrings.delete(cand.stringIdx);
    }
  };

  backtrack(0, 0);
  return bestAssignments;
}

/**
 * Projects a single vertical SATB slice onto any PedalSteelGuitar instance
 * (E9, C6, U12, Lap Steel, or any custom copedent).
 */
export function projectSatbSliceToSteel(
  voices: Partial<Record<SatbVoiceId, SpelledPitch | null>>,
  psg: PedalSteelGuitar,
  opts: {
    neckId?: NeckType;
    copedentLabel?: string;
    mode?: SteelProjectionMode;
    preferredFret?: number;
    allowSlants?: boolean;
  } = {}
): SteelProjectionResult[] {
  const neckId = opts.neckId || 'e9';
  const copedentLabel = opts.copedentLabel || `${neckId.toUpperCase()} Custom`;
  const mode: SteelProjectionMode = opts.mode || 'exact_or_folded';
  const preferredFret = opts.preferredFret ?? 5;
  const allowSlants = opts.allowSlants ?? (mode === 'slant_compare' || neckId === 'lap');

  const voiceOrderToUse: SatbVoiceId[] =
    mode === 'rootless_upper' ? ['S', 'A', 'T'] : [...SATB_VOICE_ORDER];

  let targetVoices = voiceOrderToUse
    .map(v => {
      const p = voices[v];
      if (!p) return null;
      return {
        voice: v,
        pitch: p,
        midi: spelledPitchToMidi(p),
        pc: spelledPitchToPitchClass(p)
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  if (targetVoices.length === 0 && mode === 'rootless_upper') {
    targetVoices = SATB_VOICE_ORDER.map(v => {
      const p = voices[v];
      if (!p) return null;
      return {
        voice: v,
        pitch: p,
        midi: spelledPitchToMidi(p),
        pc: spelledPitchToPitchClass(p)
      };
    }).filter((item): item is NonNullable<typeof item> => item !== null);
  }

  if (targetVoices.length === 0) return [];

  const openPsg = psg.getCopy();
  openPsg.resetStrings();
  const numStrings = openPsg.notes.length;
  const openFretMidis: number[] = [];
  for (let s = 0; s < numStrings; s++) {
    openFretMidis.push(openPsg.getNoteAt(s, 0).note?.num ?? 60);
  }

  const combos = getMechanismCombinations(psg).filter(c => c.length <= 3);
  const results: SteelProjectionResult[] = [];
  const seenKeys = new Set<string>();

  // 1. Straight-bar pedal/lever pockets across frets 0..15
  for (const combo of combos) {
    const comboPsg = openPsg.getCopy();
    const stateObj: Record<string, boolean> = {};
    combo.forEach(m => {
      stateObj[m] = true;
    });
    comboPsg.applyActuatedState(stateObj);
    const baseMidis: number[] = [];
    const pedalDeltas: number[] = [];
    for (let s = 0; s < numStrings; s++) {
      const m = comboPsg.getNoteAt(s, 0).note?.num ?? openFretMidis[s];
      baseMidis.push(m);
      pedalDeltas.push(m - openFretMidis[s]);
    }

    for (let fret = 0; fret <= 15; fret++) {
      const matchesByVoice: CandidateStringMatch[][] = [];
      let allVoicesHaveCandidate = true;

      for (const tv of targetVoices) {
        const matches: CandidateStringMatch[] = [];
        for (let s = 0; s < numStrings; s++) {
          const soundingMidi = baseMidis[s] + fret;
          const soundingPc = ((soundingMidi % 12) + 12) % 12;
          if (soundingPc !== tv.pc) continue;
          const exactMatch = soundingMidi === tv.midi;
          const octaveShift = Math.round((soundingMidi - tv.midi) / 12);
          const localScore = exactMatch ? 45 : Math.max(8, 24 - 6 * Math.abs(octaveShift));
          matches.push({
            stringIdx: s,
            fret,
            soundingMidi,
            octaveShift,
            pedalDelta: pedalDeltas[s],
            localScore
          });
        }
        matches.sort((a, b) => b.localScore - a.localScore);
        if (matches.length === 0) {
          allVoicesHaveCandidate = false;
          break;
        }
        matchesByVoice.push(matches);
      }

      if (!allVoicesHaveCandidate) continue;
      const assignments = solveVoiceAssignment(targetVoices, matchesByVoice);
      if (!assignments) continue;

      const activeMoved = combo.filter(m =>
        assignments.some(a => Math.abs(psg.pedals[m]?.[a.stringIdx] || 0) > 0)
      );
      const mechLabel = activeMoved.length > 0 ? activeMoved.join('+') : 'Open';
      const sig = `${fret}|${mechLabel}|straight`;
      if (seenKeys.has(sig)) continue;
      seenKeys.add(sig);

      const assignmentScore =
        assignments.reduce((acc, a) => acc + (a.octaveShift === 0 ? 45 : 22 - 4 * Math.abs(a.octaveShift)), 0) -
        activeMoved.length * 3 -
        Math.abs(fret - preferredFret) * 1.4 +
        (fret >= 1 && fret <= 12 ? 8 : 0);

      results.push({
        neckId,
        copedentLabel,
        schemaTag: getSchemaTagForNeck(neckId),
        mode,
        fret,
        isSlant: false,
        slantSpan: 0,
        mechanisms: activeMoved,
        mechLabel,
        assignments: [...assignments].sort((a, b) => a.stringIdx - b.stringIdx),
        fretZeroMathHint:
          fret === 0
            ? `Open Nut Pocket (Fret 0${mechLabel !== 'Open' ? ` + ${mechLabel}` : ''})`
            : `Fret 0 Pocket + ${fret} semitone${fret === 1 ? '' : 's'} = Fret ${fret}${mechLabel !== 'Open' ? ` (${mechLabel})` : ''}`,
        voiceCoveragePct: 100,
        score: Math.round(assignmentScore * 10) / 10
      });
    }
  }

  // 2. Pedals-up Bar Slant evaluation (when enabled or for Lap Steel)
  if (allowSlants) {
    const slantPatterns = [
      { label: 'Fwd Slant (+1)', deltas: [0, 1, 1] },
      { label: 'Rev Slant (-1)', deltas: [0, -1, -1] },
      { label: 'Fwd Slant (+2)', deltas: [0, 1, 2] },
      { label: 'Rev Slant (-2)', deltas: [0, -1, -2] }
    ];

    for (let baseFret = 1; baseFret <= 13; baseFret++) {
      for (let startStr = 0; startStr <= numStrings - Math.min(3, targetVoices.length); startStr++) {
        for (const sp of slantPatterns) {
          const sliceTargets = targetVoices.slice(0, 3);
          const matchesByVoice: CandidateStringMatch[][] = [];
          let valid = true;

          for (const tv of sliceTargets) {
            const matches: CandidateStringMatch[] = [];
            for (let k = 0; k < sp.deltas.length; k++) {
              const s = startStr + k;
              if (s >= numStrings) continue;
              const f = baseFret + sp.deltas[k];
              if (f < 0 || f > 24) continue;
              const soundingMidi = openFretMidis[s] + f;
              if (((soundingMidi % 12) + 12) % 12 !== tv.pc) continue;
              const octaveShift = Math.round((soundingMidi - tv.midi) / 12);
              matches.push({
                stringIdx: s,
                fret: f,
                soundingMidi,
                octaveShift,
                pedalDelta: 0,
                localScore: octaveShift === 0 ? 40 : 20 - 4 * Math.abs(octaveShift)
              });
            }
            if (matches.length === 0) {
              valid = false;
              break;
            }
            matchesByVoice.push(matches);
          }

          if (!valid) continue;
          const assignments = solveVoiceAssignment(sliceTargets, matchesByVoice);
          if (!assignments) continue;

          const fretsUsed = assignments.map(a => a.fret);
          const span = Math.max(...fretsUsed) - Math.min(...fretsUsed);
          if (span === 0) continue;

          const sig = `${baseFret}|${sp.label}|${assignments.map(a => a.stringIdx).join(',')}`;
          if (seenKeys.has(sig)) continue;
          seenKeys.add(sig);

          const coveragePct = Math.round((assignments.length / targetVoices.length) * 100);
          results.push({
            neckId,
            copedentLabel,
            schemaTag: getSchemaTagForNeck(neckId),
            mode,
            fret: baseFret,
            isSlant: true,
            slantSpan: span,
            mechanisms: [],
            mechLabel: `${sp.label} (Pedals Up)`,
            assignments: [...assignments].sort((a, b) => a.stringIdx - b.stringIdx),
            fretZeroMathHint: `Pedals-up ${sp.label} anchored at Fret ${baseFret} (span ${span} fret${span > 1 ? 's' : ''})`,
            voiceCoveragePct: coveragePct,
            score:
              assignments.reduce((acc, a) => acc + (a.octaveShift === 0 ? 36 : 18), 0) -
              span * 4 -
              Math.abs(baseFret - preferredFret) * 1.4
          });
        }
      }
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results.slice(0, 4);
}

/**
 * Compares top realization across multiple necks (E9, C6, U12, Lap) in parallel.
 */
export function projectSatbSliceAcrossNecks(
  voices: Partial<Record<SatbVoiceId, SpelledPitch | null>>,
  neckPsgMap: Partial<Record<NeckType, { psg: PedalSteelGuitar; label: string }>>,
  mode: SteelProjectionMode = 'exact_or_folded'
): Partial<Record<NeckType, SteelProjectionResult | null>> {
  const out: Partial<Record<NeckType, SteelProjectionResult | null>> = {};
  for (const neckId of Object.keys(neckPsgMap) as NeckType[]) {
    const entry = neckPsgMap[neckId];
    if (!entry) {
      out[neckId] = null;
      continue;
    }
    const candidates = projectSatbSliceToSteel(voices, entry.psg, {
      neckId,
      copedentLabel: entry.label,
      mode
    });
    out[neckId] = candidates[0] || null;
  }
  return out;
}
