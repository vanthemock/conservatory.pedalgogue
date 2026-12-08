// ============================================================================
// PEDALGOGUE CONSERVATORY — ADLER ORCHESTRATION & C-CLEF SCORE READING ENGINE
//   THEO 403: Choir Transpositions, Range/Low-Interval Stratification,
//             Klangfarbenmelodie Timbral Handoffs
//   AURL 401 (Part 2): C1 Soprano, C3 Alto & C4 Tenor Clef Reading
// ============================================================================

import { getKeySignature, NATURAL_PC, spellMidiInKey } from './spelledPitch';

export interface OrchestralInstrumentSpec {
  id: string;
  name: string;
  choir: 'woodwind' | 'brass' | 'strings' | 'pedal_steel';
  transposeSemitones: number; // added to written MIDI to get sounding MIDI (e.g. Horn in F = -7)
  clef: 'treble' | 'bass' | 'C3_alto' | 'C4_tenor';
  minSoundingMidi: number;
  maxSoundingMidi: number;
  timbreHint: string;
}

export const ORCHESTRAL_INSTRUMENTS: OrchestralInstrumentSpec[] = [
  { id: 'flute', name: 'Flute', choir: 'woodwind', transposeSemitones: 0, clef: 'treble', minSoundingMidi: 60, maxSoundingMidi: 96, timbreHint: 'grand_piano' },
  { id: 'oboe', name: 'Oboe', choir: 'woodwind', transposeSemitones: 0, clef: 'treble', minSoundingMidi: 58, maxSoundingMidi: 91, timbreHint: 'acoustic_guitar' },
  { id: 'cor_anglais', name: 'Cor Anglais (in F)', choir: 'woodwind', transposeSemitones: -7, clef: 'treble', minSoundingMidi: 52, maxSoundingMidi: 81, timbreHint: 'warm_strings' },
  { id: 'clarinet_bb', name: 'Clarinet in Bb', choir: 'woodwind', transposeSemitones: -2, clef: 'treble', minSoundingMidi: 50, maxSoundingMidi: 91, timbreHint: 'rhodes' },
  { id: 'bassoon', name: 'Bassoon', choir: 'woodwind', transposeSemitones: 0, clef: 'bass', minSoundingMidi: 34, maxSoundingMidi: 72, timbreHint: 'warm_strings' },
  { id: 'horn_f', name: 'Horn in F', choir: 'brass', transposeSemitones: -7, clef: 'treble', minSoundingMidi: 41, maxSoundingMidi: 77, timbreHint: 'warm_strings' },
  { id: 'trumpet_bb', name: 'Trumpet in Bb', choir: 'brass', transposeSemitones: -2, clef: 'treble', minSoundingMidi: 52, maxSoundingMidi: 82, timbreHint: 'grand_piano' },
  { id: 'trombone', name: 'Tenor Trombone', choir: 'brass', transposeSemitones: 0, clef: 'bass', minSoundingMidi: 40, maxSoundingMidi: 72, timbreHint: 'warm_strings' },
  { id: 'violin', name: 'Violin', choir: 'strings', transposeSemitones: 0, clef: 'treble', minSoundingMidi: 55, maxSoundingMidi: 100, timbreHint: 'warm_strings' },
  { id: 'viola', name: 'Viola (C3 Alto)', choir: 'strings', transposeSemitones: 0, clef: 'C3_alto', minSoundingMidi: 48, maxSoundingMidi: 84, timbreHint: 'warm_strings' },
  { id: 'cello', name: 'Cello (Bass / C4 Tenor)', choir: 'strings', transposeSemitones: 0, clef: 'bass', minSoundingMidi: 36, maxSoundingMidi: 76, timbreHint: 'warm_strings' },
  { id: 'contrabass', name: 'Contrabass (8vb)', choir: 'strings', transposeSemitones: -12, clef: 'bass', minSoundingMidi: 28, maxSoundingMidi: 60, timbreHint: 'warm_strings' },
  { id: 'pedal_steel', name: 'Pedal Steel (E9/C6)', choir: 'pedal_steel', transposeSemitones: 0, clef: 'treble', minSoundingMidi: 36, maxSoundingMidi: 88, timbreHint: 'pedal_steel' }
];

const INST_MAP = new Map(ORCHESTRAL_INSTRUMENTS.map(i => [i.id, i]));

export function transposeWrittenToSounding(writtenMidi: number, instrumentId: string): number {
  const inst = INST_MAP.get(instrumentId);
  return writtenMidi + (inst?.transposeSemitones ?? 0);
}

export function transposeSoundingToWritten(soundingMidi: number, instrumentId: string): number {
  const inst = INST_MAP.get(instrumentId);
  return soundingMidi - (inst?.transposeSemitones ?? 0);
}

export function auditOrchestralStratification(
  parts: Array<{
    instrumentId: string;
    soundingMidi: number;
    role: 'foreground' | 'middleground' | 'background';
  }>
): { clean: boolean; warnings: string[] } {
  const warnings: string[] = [];

  for (const part of parts) {
    const inst = INST_MAP.get(part.instrumentId);
    if (!inst) {
      warnings.push(`Unknown instrument id: ${part.instrumentId}`);
      continue;
    }
    if (part.soundingMidi < inst.minSoundingMidi || part.soundingMidi > inst.maxSoundingMidi) {
      warnings.push(
        `${inst.name} sounding MIDI ${part.soundingMidi} lies outside comfortable range (${inst.minSoundingMidi}..${inst.maxSoundingMidi}).`
      );
    }
  }

  // Adler acoustic clarity check: avoid muddy <=2-semitone clashes below E3 (MIDI 52)
  const sorted = [...parts].sort((a, b) => a.soundingMidi - b.soundingMidi);
  for (let i = 1; i < sorted.length; i++) {
    const lower = sorted[i - 1].soundingMidi;
    const upper = sorted[i].soundingMidi;
    const interval = upper - lower;
    if (lower < 52 && interval > 0 && interval <= 2) {
      warnings.push(
        `Low-interval resonance clash below E3 (${lower} vs ${upper}): widen spacing to at least a 5th/octave.`
      );
    }
  }

  // Adler balance: ensure Foreground isn't buried inside identical timbre register below Background
  const fg = parts.filter(p => p.role === 'foreground');
  const bg = parts.filter(p => p.role === 'background');
  if (fg.length > 0 && bg.length > 0) {
    const minFg = Math.min(...fg.map(f => f.soundingMidi));
    const maxBg = Math.max(...bg.map(b => b.soundingMidi));
    if (minFg < maxBg - 12 && fg.some(f => bg.some(b => b.instrumentId === f.instrumentId))) {
      warnings.push('Foreground line sits an octave beneath identical-choir Background sustain—risk of masking.');
    }
  }

  return { clean: warnings.length === 0, warnings };
}

export function buildKlangfarbenmelodiePass(keyCenter: string): Array<{
  step: number;
  noteName: string;
  midi: number;
  instrumentName: string;
  timbreOverride: 'grand_piano' | 'rhodes' | 'warm_strings' | 'acoustic_guitar' | 'pedal_steel';
}> {
  const ks = getKeySignature(keyCenter || 'C', 'major');
  const pc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
  const tonic = 60 + pc;
  const steps = [0, 4, 7, 11, 14, 12];
  const instruments: Array<{ name: string; timbre: 'grand_piano' | 'rhodes' | 'warm_strings' | 'acoustic_guitar' | 'pedal_steel' }> = [
    { name: 'Flute', timbre: 'grand_piano' },
    { name: 'Oboe / Acoustic', timbre: 'acoustic_guitar' },
    { name: 'Horn in F', timbre: 'warm_strings' },
    { name: 'Vibraphone / Rhodes', timbre: 'rhodes' },
    { name: 'Pedal Steel Harmonics', timbre: 'pedal_steel' },
    { name: 'Solo Violin / Cello Choir', timbre: 'warm_strings' }
  ];

  return steps.map((off, idx) => {
    const midi = tonic + off;
    const sp = spellMidiInKey(midi, ks);
    return {
      step: idx + 1,
      noteName: `${sp.letter}${sp.alter === 1 ? '#' : sp.alter === -1 ? 'b' : ''}${sp.octave}`,
      midi,
      instrumentName: instruments[idx].name,
      timbreOverride: instruments[idx].timbre
    };
  });
}

// ----------------------------------------------------------------------------
// C-CLEF SCORE READING (C1 SOPRANO, C3 ALTO, C4 TENOR)
// ----------------------------------------------------------------------------

export type CClefType = 'C1_soprano' | 'C3_alto' | 'C4_tenor';

const C_MAJOR_SEMIS = [0, 2, 4, 5, 7, 9, 11];
const DIATONIC_NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];

function middleCStepForClef(clef: CClefType): number {
  if (clef === 'C1_soprano') return 0; // Bottom line
  if (clef === 'C3_alto') return 4;    // Middle (3rd) line
  return 6;                            // 4th line (Tenor clef)
}

/**
 * Converts a diatonic staff step (0 = bottom line, 2 = 2nd line, ..., 8 = top line)
 * on C1/C3/C4 clef to natural MIDI pitch (Middle C4 = 60).
 */
export function cClefStaffStepToMidi(clef: CClefType, stepFromBottomLine: number): number {
  const c4Step = middleCStepForClef(clef);
  const deltaSteps = Math.round(stepFromBottomLine) - c4Step;
  const octaveOffset = Math.floor(deltaSteps / 7);
  const deg = ((deltaSteps % 7) + 7) % 7;
  return 60 + octaveOffset * 12 + C_MAJOR_SEMIS[deg];
}

export function midiToCClefStaffStep(
  clef: CClefType,
  midi: number
): { step: number; noteName: string } {
  // Snap to closest natural C-major diatonic pitch for clean round-trip on natural steps
  const oct = Math.floor(midi / 12) - 5; // relative to C4=60 (octave 4 -> 0)
  const mod = ((midi % 12) + 12) % 12;
  let degIdx = C_MAJOR_SEMIS.indexOf(mod);
  if (degIdx < 0) {
    degIdx = C_MAJOR_SEMIS.findIndex(s => s >= mod);
    if (degIdx < 0) degIdx = 0;
  }
  const c4Step = middleCStepForClef(clef);
  const step = c4Step + oct * 7 + degIdx;
  const noteOctave = 4 + oct;
  return {
    step,
    noteName: `${DIATONIC_NAMES[degIdx]}${noteOctave}`
  };
}

export function generateCClefReadingDrill(clef: CClefType, seed = 0): {
  clef: CClefType;
  stepFromBottomLine: number;
  midi: number;
  correctOption: string;
  options: [string, string, string, string];
} {
  const steps = [-1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  const stepFromBottomLine = steps[((seed % steps.length) + steps.length) % steps.length];
  const midi = cClefStaffStepToMidi(clef, stepFromBottomLine);
  const { noteName } = midiToCClefStaffStep(clef, midi);

  const distractorSteps = [stepFromBottomLine + 1, stepFromBottomLine - 2, stepFromBottomLine + 2];
  const distractors = distractorSteps.map(st => {
    const m = cClefStaffStepToMidi(clef, st);
    return midiToCClefStaffStep(clef, m).noteName;
  });

  const all = [noteName, ...distractors];
  const rot = Math.abs(seed) % 4;
  const rotated = [...all.slice(rot), ...all.slice(0, rot)];

  return {
    clef,
    stepFromBottomLine,
    midi,
    correctOption: noteName,
    options: [rotated[0], rotated[1], rotated[2], rotated[3]]
  };
}
