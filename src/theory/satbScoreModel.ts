// ============================================================================
// PEDALGOGUE CONSERVATORY — POLYPHONIC 4-PART (SATB) & COUNTERPOINT SCORE MODEL
// Instrument-agnostic timed voice lanes with analytical annotations
// ============================================================================

import {
  getKeySignature,
  KeySignature,
  LETTER_INDEX,
  NATURAL_PC,
  SpelledPitch,
  transposeSpelledPitch
} from './spelledPitch';

export const TICKS_PER_QUARTER = 480;

export type SatbVoiceId = 'S' | 'A' | 'T' | 'B';

export const SATB_VOICE_ORDER: readonly SatbVoiceId[] = ['S', 'A', 'T', 'B'];

export type NonChordToneTag =
  | 'CT'  // Chord Tone
  | 'PT'  // Passing Tone
  | 'NT'  // Neighbor Tone
  | 'SUS' // Suspension
  | 'RET' // Retardation
  | 'APP' // Appoggiatura
  | 'ET'  // Escape Tone
  | 'ANT' // Anticipation
  | 'PED'; // Pedal Point

export type VoiceLeadingRuleProfile =
  | 'strict_chorale'
  | 'species_1'
  | 'species_2'
  | 'species_3'
  | 'species_4'
  | 'species_free'
  | 'modern_jazz';

export interface VoiceEvent {
  id: string;
  startTick: number;
  durationTicks: number;
  pitch: SpelledPitch | null; // null = rest
  tieToNext?: boolean;
  tieFromPrev?: boolean;
  slurStart?: boolean;
  slurEnd?: boolean;
  locked?: boolean;
  nctTag?: NonChordToneTag;
  label?: string;
}

export interface FiguredBassRow {
  number?: number;
  accidental?: '#' | 'b' | 'n' | 'slash' | '';
  motionTo?: number;
  motionAccidental?: '#' | 'b' | 'n' | '';
}

export type CadenceType = 'PAC' | 'IAC' | 'HC' | 'DC' | 'PC';

export interface AnalyticalBeatAnnotation {
  tick: number;
  figuredBass?: FiguredBassRow[];
  romanNumeral?: string;
  modernSymbol?: string;
  nnsSymbol?: string;
  cadenceLabel?: CadenceType;
  structuralWeight?: 'structural' | 'prolongational' | 'embellishing';
  phraseLabel?: string;
}

export interface SatbScore {
  id: string;
  title: string;
  subtitle?: string;
  keySignature: KeySignature;
  timeSignature: { numerator: number; denominator: number };
  tempoBpm: number;
  mode: 'satb' | 'two_voice_counterpoint';
  voices: Record<SatbVoiceId, VoiceEvent[]>;
  annotations: AnalyticalBeatAnnotation[];
  modelSolution?: Record<SatbVoiceId, VoiceEvent[]>;
  ruleProfile?: VoiceLeadingRuleProfile;
  measureCount?: number;
}

export interface VerticalSliceVoiceState {
  event: VoiceEvent | null;
  pitch: SpelledPitch | null;
  isAttack: boolean;
  isHeld: boolean;
}

export interface VerticalSlice {
  tick: number;
  measureIndex: number;
  beatInMeasure: number; // 1-indexed
  isStrongBeat: boolean;
  voices: Record<SatbVoiceId, VerticalSliceVoiceState>;
}

export interface VoiceTessituraRange {
  voice: SatbVoiceId;
  label: string;
  minMidi: number;
  maxMidi: number;
  comfortableMinMidi: number;
  comfortableMaxMidi: number;
  minLabel: string;
  maxLabel: string;
}

const VOICE_TESSITURA: Record<SatbVoiceId, VoiceTessituraRange> = {
  S: {
    voice: 'S',
    label: 'Soprano',
    minMidi: 60, // C4
    maxMidi: 81, // A5
    comfortableMinMidi: 62, // D4
    comfortableMaxMidi: 79, // G5
    minLabel: 'C4',
    maxLabel: 'A5'
  },
  A: {
    voice: 'A',
    label: 'Alto',
    minMidi: 53, // F3
    maxMidi: 74, // D5
    comfortableMinMidi: 55, // G3
    comfortableMaxMidi: 72, // C5
    minLabel: 'F3',
    maxLabel: 'D5'
  },
  T: {
    voice: 'T',
    label: 'Tenor',
    minMidi: 48, // C3
    maxMidi: 69, // A4
    comfortableMinMidi: 50, // D3
    comfortableMaxMidi: 67, // G4
    minLabel: 'C3',
    maxLabel: 'A4'
  },
  B: {
    voice: 'B',
    label: 'Bass',
    minMidi: 40, // E2
    maxMidi: 62, // D4
    comfortableMinMidi: 41, // F2
    comfortableMaxMidi: 60, // C4
    minLabel: 'E2',
    maxLabel: 'D4'
  }
};

export function getVoiceTessituraRange(voice: SatbVoiceId): VoiceTessituraRange {
  return VOICE_TESSITURA[voice];
}

/**
 * Voice-bound clef assignment for conservatory SATB engraving:
 * Soprano and Alto always stay on Treble; Tenor and Bass always stay on Bass,
 * preventing Tenor notes above Middle C from jumping onto the Treble staff.
 */
export function getVoiceClef(voice: SatbVoiceId): 'treble' | 'bass' {
  return voice === 'S' || voice === 'A' ? 'treble' : 'bass';
}

export function ticksToDurationSpec(ticks: number): {
  duration: 'w' | 'h' | 'q' | '8' | '16';
  dotted: boolean;
} {
  const safe = Math.max(120, Math.round(ticks));
  if (safe >= 1920) return { duration: 'w', dotted: false };
  if (safe >= 1440) return { duration: 'h', dotted: true };
  if (safe >= 960) return { duration: 'h', dotted: false };
  if (safe >= 720) return { duration: 'q', dotted: true };
  if (safe >= 480) return { duration: 'q', dotted: false };
  if (safe >= 360) return { duration: '8', dotted: true };
  if (safe >= 240) return { duration: '8', dotted: false };
  return { duration: '16', dotted: false };
}

export function getMeasureTicks(timeSignature: { numerator: number; denominator: number }): number {
  const beatTicks = (TICKS_PER_QUARTER * 4) / Math.max(1, timeSignature.denominator);
  return timeSignature.numerator * beatTicks;
}

/**
 * Collects every distinct onset tick across S, A, T, B and resolves the active
 * sounding pitch (new attack vs held/tied note) for every voice at each slice.
 */
export function getVerticalSlices(score: SatbScore): VerticalSlice[] {
  const onsetSet = new Set<number>();
  for (const voice of SATB_VOICE_ORDER) {
    for (const ev of score.voices[voice] || []) {
      onsetSet.add(ev.startTick);
    }
  }

  const ticks = Array.from(onsetSet).sort((a, b) => a - b);
  const beatTicks = (TICKS_PER_QUARTER * 4) / Math.max(1, score.timeSignature.denominator);
  const measureTicks = Math.max(1, score.timeSignature.numerator * beatTicks);

  return ticks.map(tick => {
    const measureIndex = Math.floor(tick / measureTicks);
    const tickInMeasure = tick - measureIndex * measureTicks;
    const beatInMeasure = tickInMeasure / beatTicks + 1;

    let isStrongBeat = Math.abs(tickInMeasure) < 1e-6;
    if (!isStrongBeat) {
      if (score.timeSignature.numerator === 4 && score.timeSignature.denominator === 4) {
        isStrongBeat = Math.abs(beatInMeasure - 3) < 1e-6;
      } else if (score.timeSignature.numerator === 6 && score.timeSignature.denominator === 8) {
        isStrongBeat = Math.abs(beatInMeasure - 4) < 1e-6;
      } else if (score.timeSignature.numerator === 12 && score.timeSignature.denominator === 8) {
        isStrongBeat = Math.abs(beatInMeasure - 4) < 1e-6 || Math.abs(beatInMeasure - 7) < 1e-6 || Math.abs(beatInMeasure - 10) < 1e-6;
      }
    }

    const voices = {} as Record<SatbVoiceId, VerticalSliceVoiceState>;
    for (const voice of SATB_VOICE_ORDER) {
      const list = score.voices[voice] || [];
      const activeEv =
        list.find(ev => ev.startTick <= tick && tick < ev.startTick + ev.durationTicks) || null;
      const isAttack = Boolean(activeEv && activeEv.startTick === tick);
      const isHeld = Boolean(activeEv && activeEv.startTick < tick);
      voices[voice] = {
        event: activeEv,
        pitch: activeEv ? activeEv.pitch : null,
        isAttack,
        isHeld
      };
    }

    return {
      tick,
      measureIndex,
      beatInMeasure,
      isStrongBeat,
      voices
    };
  });
}

export function createEmptySatbScore(opts: Partial<SatbScore> = {}): SatbScore {
  return {
    id: opts.id || `satb_${Date.now()}`,
    title: opts.title || 'Untitled Conservatory Study',
    subtitle: opts.subtitle,
    keySignature: opts.keySignature || getKeySignature('C', 'major'),
    timeSignature: opts.timeSignature || { numerator: 4, denominator: 4 },
    tempoBpm: opts.tempoBpm ?? 76,
    mode: opts.mode || 'satb',
    voices: opts.voices || {
      S: [],
      A: [],
      T: [],
      B: []
    },
    annotations: opts.annotations || [],
    modelSolution: opts.modelSolution,
    ruleProfile: opts.ruleProfile || 'strict_chorale',
    measureCount: opts.measureCount
  };
}

export function upsertVoiceEvent(
  score: SatbScore,
  voice: SatbVoiceId,
  event: VoiceEvent
): SatbScore {
  const existing = score.voices[voice] || [];
  const conflictingLocked = existing.find(
    ev => ev.locked && (ev.id === event.id || ev.startTick === event.startTick)
  );
  if (conflictingLocked) {
    return score;
  }
  const filtered = existing.filter(
    ev => ev.id !== event.id && ev.startTick !== event.startTick
  );
  const nextList = [...filtered, event].sort((a, b) => a.startTick - b.startTick);
  return {
    ...score,
    voices: {
      ...score.voices,
      [voice]: nextList
    }
  };
}

export function deleteVoiceEvent(
  score: SatbScore,
  voice: SatbVoiceId,
  eventId: string
): SatbScore {
  const existing = score.voices[voice] || [];
  const target = existing.find(ev => ev.id === eventId);
  if (target?.locked) {
    return score;
  }
  return {
    ...score,
    voices: {
      ...score.voices,
      [voice]: existing.filter(ev => ev.id !== eventId)
    }
  };
}

export function addMeasureToSatbScore(score: SatbScore): SatbScore {
  const measureTicks = getMeasureTicks(score.timeSignature);
  const maxEventTick = Math.max(
    measureTicks,
    ...SATB_VOICE_ORDER.flatMap(v =>
      (score.voices[v] || []).map(ev => ev.startTick + ev.durationTicks)
    )
  );
  const currentMeasures = Math.max(
    score.measureCount ?? 1,
    Math.ceil(maxEventTick / measureTicks)
  );
  return {
    ...score,
    measureCount: Math.min(16, currentMeasures + 1)
  };
}

export function removeLastMeasureFromSatbScore(score: SatbScore): SatbScore {
  const measureTicks = getMeasureTicks(score.timeSignature);
  const maxEventTick = Math.max(
    measureTicks,
    ...SATB_VOICE_ORDER.flatMap(v =>
      (score.voices[v] || []).map(ev => ev.startTick + ev.durationTicks)
    )
  );
  const currentMeasures = Math.max(
    score.measureCount ?? 1,
    Math.ceil(maxEventTick / measureTicks)
  );
  if (currentMeasures <= 1) return score;
  const nextMeasures = currentMeasures - 1;
  const cutoffTick = nextMeasures * measureTicks;

  const trimmedVoices = {} as Record<SatbVoiceId, VoiceEvent[]>;
  for (const v of SATB_VOICE_ORDER) {
    // Keep locked cantus/scaffold notes intact if removing empty trailing measures
    trimmedVoices[v] = (score.voices[v] || []).filter(
      ev => ev.locked || ev.startTick < cutoffTick
    );
  }
  return {
    ...score,
    measureCount: nextMeasures,
    voices: trimmedVoices,
    annotations: (score.annotations || []).filter(a => a.tick < cutoffTick)
  };
}

export function transposeSatbScoreToKey(
  score: SatbScore,
  nextKs: KeySignature
): SatbScore {
  const oldPc =
    ((NATURAL_PC[score.keySignature.tonic.letter] + score.keySignature.tonic.alter) % 12 + 12) % 12;
  const newPc =
    ((NATURAL_PC[nextKs.tonic.letter] + nextKs.tonic.alter) % 12 + 12) % 12;
  let semis = newPc - oldPc;
  let steps = LETTER_INDEX[nextKs.tonic.letter] - LETTER_INDEX[score.keySignature.tonic.letter];
  if (semis > 6) {
    semis -= 12;
    if (steps > 0) steps -= 7;
  } else if (semis < -6) {
    semis += 12;
    if (steps < 0) steps += 7;
  }
  if (semis === 0 && steps === 0) {
    return { ...score, keySignature: nextKs };
  }
  const mapEvents = (list: VoiceEvent[]) =>
    list.map(ev =>
      ev.pitch ? { ...ev, pitch: transposeSpelledPitch(ev.pitch, steps, semis) } : ev
    );
  const nextVoices = {} as Record<SatbVoiceId, VoiceEvent[]>;
  for (const v of SATB_VOICE_ORDER) {
    nextVoices[v] = mapEvents(score.voices[v] || []);
  }
  let nextModel: Record<SatbVoiceId, VoiceEvent[]> | undefined;
  if (score.modelSolution) {
    nextModel = {} as Record<SatbVoiceId, VoiceEvent[]>;
    for (const v of SATB_VOICE_ORDER) {
      nextModel[v] = mapEvents(score.modelSolution[v] || []);
    }
  }
  return {
    ...score,
    keySignature: nextKs,
    voices: nextVoices,
    modelSolution: nextModel
  };
}
