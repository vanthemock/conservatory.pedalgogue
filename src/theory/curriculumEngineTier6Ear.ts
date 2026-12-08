// ============================================================================
// PEDALGOGUE CONSERVATORY — TIER 6: "BOOK-CLOSED" FUNCTIONAL EAR & SIGHT-READING
// Tension-Tone Accumulator (1->5->3->7->11->9->13), Book-Closed Dictation,
// Dual-Voice Contrapuntal Hearing & Ephemeral 2-Take Sight-Reading
// ============================================================================

import {
  createEmptySatbScore,
  SatbScore,
  TICKS_PER_QUARTER,
  VoiceEvent
} from './satbScoreModel';
import {
  getKeySignature,
  NATURAL_PC,
  parseSpelledPitch,
  SpelledPitch,
  spelledPitchToMidi,
  spellMidiInKey,
  transposeSpelledPitch
} from './spelledPitch';

// ============================================================================
// 1. PROGRESSIVE TENSION-TONE ACCUMULATOR (1 -> 5 -> 3 -> 7 -> 11 -> 9 -> 13)
// ============================================================================

export type TensionDegreeKey = '1' | '5' | '3' | '7' | '11' | '9' | '13';

export const TENSION_ORDER: readonly TensionDegreeKey[] = [
  '1',
  '5',
  '3',
  '7',
  '11',
  '9',
  '13'
];

export interface ModalVampPreset {
  id: 'dorian' | 'mixolydian' | 'lydian_dom' | 'lydian' | 'aeolian';
  label: string;
  chordQuality: string;
  chordIntervals: number[];
  degreeSemitones: Record<
    TensionDegreeKey,
    { label: string; semi: number; colorHint: string }
  >;
}

export const MODAL_VAMP_PRESETS: ModalVampPreset[] = [
  {
    id: 'dorian',
    label: 'Dorian Vamp (m7 / m13)',
    chordQuality: 'm7',
    chordIntervals: [0, 3, 7, 10],
    degreeSemitones: {
      '1': { label: '1 (Root)', semi: 0, colorHint: 'Modal home center' },
      '5': { label: '5 (Fifth)', semi: 7, colorHint: 'Open acoustic pillar' },
      '3': { label: '♭3 (Minor 3rd)', semi: 3, colorHint: 'Warm minor quality' },
      '7': { label: '♭7 (Minor 7th)', semi: 10, colorHint: 'Bluesy dominant-minor softness' },
      '11': { label: '11 (Natural 4)', semi: 5, colorHint: 'Suspended quartal lift' },
      '9': { label: '9 (Natural 2)', semi: 2, colorHint: 'Open melancholic 9th sheen' },
      '13': { label: '13 (Natural 6)', semi: 9, colorHint: 'Signature bright Dorian color!' }
    }
  },
  {
    id: 'mixolydian',
    label: 'Mixolydian Vamp (7sus / 13)',
    chordQuality: '7',
    chordIntervals: [0, 4, 7, 10],
    degreeSemitones: {
      '1': { label: '1 (Root)', semi: 0, colorHint: 'Gravitational root' },
      '5': { label: '5 (Fifth)', semi: 7, colorHint: 'Fifth stability' },
      '3': { label: '3 (Major 3rd)', semi: 4, colorHint: 'Major brightness' },
      '7': { label: '♭7 (Mixolydian 7)', semi: 10, colorHint: 'Classic dominant 7th pull' },
      '11': { label: '11 (Sus4)', semi: 5, colorHint: '4–3 suspension tension against M3' },
      '9': { label: '9 (Major 9)', semi: 2, colorHint: 'Warm country/jazz 9th' },
      '13': { label: '13 (Major 6)', semi: 9, colorHint: 'Sweet Western Swing 13th' }
    }
  },
  {
    id: 'lydian_dom',
    label: 'Lydian Dominant Vamp (7♯11)',
    chordQuality: '7#11',
    chordIntervals: [0, 4, 7, 10, 18],
    degreeSemitones: {
      '1': { label: '1 (Root)', semi: 0, colorHint: 'Tonic pillar' },
      '5': { label: '5 (Fifth)', semi: 7, colorHint: 'Fifth stability' },
      '3': { label: '3 (Major 3rd)', semi: 4, colorHint: 'Major guide tone' },
      '7': { label: '♭7 (Minor 7th)', semi: 10, colorHint: 'Dominant shell' },
      '11': { label: '♯11 (Lydian ♯4)', semi: 6, colorHint: 'Acoustic tritone shimmer (11th partial)' },
      '9': { label: '9 (Major 9)', semi: 2, colorHint: 'Upper 9th brightness' },
      '13': { label: '13 (Major 13)', semi: 9, colorHint: 'Polychordal II-over-I shimmer' }
    }
  },
  {
    id: 'lydian',
    label: 'Lydian Major Vamp (Maj7♯11)',
    chordQuality: 'Maj7',
    chordIntervals: [0, 4, 7, 11],
    degreeSemitones: {
      '1': { label: '1 (Root)', semi: 0, colorHint: 'Tonic root' },
      '5': { label: '5 (Fifth)', semi: 7, colorHint: 'Open 5th' },
      '3': { label: '3 (Major 3rd)', semi: 4, colorHint: 'Sweet M3' },
      '7': { label: '7 (Major 7th)', semi: 11, colorHint: 'Luminous leading shimmer' },
      '11': { label: '♯11 (Lydian ♯4)', semi: 6, colorHint: 'Floating weightless #11' },
      '9': { label: '9 (Major 9)', semi: 2, colorHint: 'Radiant 9th' },
      '13': { label: '13 (Major 6)', semi: 9, colorHint: 'Pastoral major 6th' }
    }
  },
  {
    id: 'aeolian',
    label: 'Aeolian Minor Vamp (m7♭13)',
    chordQuality: 'm7',
    chordIntervals: [0, 3, 7, 10],
    degreeSemitones: {
      '1': { label: '1 (Root)', semi: 0, colorHint: 'Minor tonic' },
      '5': { label: '5 (Fifth)', semi: 7, colorHint: 'Fifth anchor' },
      '3': { label: '♭3 (Minor 3rd)', semi: 3, colorHint: 'Minor core' },
      '7': { label: '♭7 (Minor 7th)', semi: 10, colorHint: 'Natural minor 7th' },
      '11': { label: '11 (Natural 4)', semi: 5, colorHint: 'Plagal 4th' },
      '9': { label: '9 (Major 9)', semi: 2, colorHint: 'Poignant 9th above minor' },
      '13': { label: '♭13 (Minor ♭6)', semi: 8, colorHint: 'Heartbreak half-step pull above 5th' }
    }
  }
];

export interface TensionAccumulatorPrompt {
  id: string;
  keyCenter: string;
  modeId: ModalVampPreset['id'];
  targetDegree: TensionDegreeKey;
  targetLabel: string;
  targetMidi: number;
  spelledPitch: SpelledPitch;
  vampChordMidis: number[];
  unlockedDegrees: TensionDegreeKey[];
  colorHint: string;
}

export function generateTensionAccumulatorPrompt(
  keyCenter: string,
  modeId: ModalVampPreset['id'],
  maxUnlockedCount = 4,
  seed = 0,
  weakDegrees: TensionDegreeKey[] = []
): TensionAccumulatorPrompt {
  const preset = MODAL_VAMP_PRESETS.find(m => m.id === modeId) || MODAL_VAMP_PRESETS[0];
  const clampedCount = Math.max(2, Math.min(TENSION_ORDER.length, maxUnlockedCount));
  const unlockedDegrees = TENSION_ORDER.slice(0, clampedCount);
  const weakPool = weakDegrees.filter(d => unlockedDegrees.includes(d));
  const targetDegree =
    weakPool.length > 0 && seed % 2 === 1
      ? weakPool[((seed % weakPool.length) + weakPool.length) % weakPool.length]
      : unlockedDegrees[((seed % unlockedDegrees.length) + unlockedDegrees.length) % unlockedDegrees.length];
  const spec = preset.degreeSemitones[targetDegree];

  const ks = getKeySignature(keyCenter, 'major');
  const rootPc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
  const bassMidi = 48 + rootPc; // C3..B3
  const vampChordMidis = preset.chordIntervals.map(iv => bassMidi + iv);

  // Place upper tensions (11, 9, 13) in upper octave for clear aural separation
  const octShift = targetDegree === '11' || targetDegree === '9' || targetDegree === '13' ? 12 : 0;
  const targetMidi = 60 + rootPc + spec.semi + octShift;
  const spelledPitch = spellMidiInKey(targetMidi, ks);

  return {
    id: `ta_${keyCenter}_${modeId}_${targetDegree}_${seed}`,
    keyCenter,
    modeId,
    targetDegree,
    targetLabel: spec.label,
    targetMidi,
    spelledPitch,
    vampChordMidis,
    unlockedDegrees,
    colorHint: spec.colorHint
  };
}

// ============================================================================
// 2. "BOOK-CLOSED" FUNCTIONAL HARMONIC DICTATION
// ============================================================================

export interface BookClosedDictationPrompt {
  id: string;
  keyCenter: string;
  label: string;
  romanProgression: string;
  nnsProgression: string;
  category: 'diatonic' | 'inversion' | 'borrowed' | 'secondary_dom' | 'tritone_sub';
  chordMidis: number[][];
  bassMidis: number[];
  options: string[];
  expectedOption: string;
  explanation: string;
}

const DICTATION_ARCHETYPES: ReadonlyArray<{
  label: string;
  romanProgression: string;
  nnsProgression: string;
  category: BookClosedDictationPrompt['category'];
  chords: ReadonlyArray<{ bassSemi: number; upperSemis: number[] }>;
  explanation: string;
}> = [
  {
    label: 'I – IV – V7 – I (Authentic Cadence)',
    romanProgression: 'I – IV – V7 – I',
    nnsProgression: '1 – 4 – 57 – 1',
    category: 'diatonic',
    chords: [
      { bassSemi: 0, upperSemis: [4, 7, 12] },
      { bassSemi: 5, upperSemis: [5, 9, 12] },
      { bassSemi: 7, upperSemis: [2, 5, 11] },
      { bassSemi: 0, upperSemis: [4, 7, 12] }
    ],
    explanation: 'Root-position subdominant IV lifts to V7 (tritone 4↔7), resolving to Tonic I.'
  },
  {
    label: 'I – vi – ii7 – V7 (Standard Turnaround)',
    romanProgression: 'I – vi – ii7 – V7',
    nnsProgression: '1 – 6m – 2m7 – 57',
    category: 'diatonic',
    chords: [
      { bassSemi: 0, upperSemis: [4, 7, 12] },
      { bassSemi: -3, upperSemis: [4, 9, 12] },
      { bassSemi: 2, upperSemis: [5, 9, 12] },
      { bassSemi: 7, upperSemis: [5, 11, 14] }
    ],
    explanation: 'The foundational 1–6m–2m7–57 circle-of-fifths jazz/country turnaround.'
  },
  {
    label: 'I – IV – iv – I (Borrowed Minor Plagal)',
    romanProgression: 'I – IV – iv – I',
    nnsProgression: '1 – 4 – 4m – 1',
    category: 'borrowed',
    chords: [
      { bassSemi: 0, upperSemis: [4, 7, 12] },
      { bassSemi: 5, upperSemis: [5, 9, 12] },
      { bassSemi: 5, upperSemis: [5, 8, 12] },
      { bassSemi: 0, upperSemis: [4, 7, 12] }
    ],
    explanation: 'Modal mixture: 6̂ drops to ♭6̂ over subdominant IV→iv, pulling wistfully into 5̂ of I.'
  },
  {
    label: 'I – V6/5/V – V7 – I (Secondary Dominant)',
    romanProgression: 'I – V6/5/V – V7 – I',
    nnsProgression: '1 – 27/♯4 – 57 – 1',
    category: 'secondary_dom',
    chords: [
      { bassSemi: 0, upperSemis: [4, 7, 12] },
      { bassSemi: 6, upperSemis: [2, 9, 12] },
      { bassSemi: 7, upperSemis: [2, 5, 11] },
      { bassSemi: 0, upperSemis: [4, 7, 12] }
    ],
    explanation: 'Raised ♯4 in the bass signals V6/5/V tonicizing the Dominant (5).'
  },
  {
    label: 'ii7 – ♭II7 – IMaj7 – I6 (Tritone Substitution)',
    romanProgression: 'ii7 – ♭II7 – IMaj7 – I6',
    nnsProgression: '2m7 – ♭27 – 1Maj7 – 16',
    category: 'tritone_sub',
    chords: [
      { bassSemi: 2, upperSemis: [5, 9, 12] },
      { bassSemi: 1, upperSemis: [5, 8, 11] },
      { bassSemi: 0, upperSemis: [4, 7, 11] },
      { bassSemi: 0, upperSemis: [4, 7, 9] }
    ],
    explanation: 'Chromatic descending bass (2 → ♭2 → 1) carrying the shared 3rd/7th tritone shell.'
  },
  {
    label: 'I – V6 – vi – IV (Inverted Bass Descent)',
    romanProgression: 'I – V6 – vi – IV',
    nnsProgression: '1 – 5/7 – 6m – 4',
    category: 'inversion',
    chords: [
      { bassSemi: 0, upperSemis: [4, 7, 12] },
      { bassSemi: -1, upperSemis: [2, 7, 11] },
      { bassSemi: -3, upperSemis: [4, 9, 12] },
      { bassSemi: 5, upperSemis: [5, 9, 12] }
    ],
    explanation: 'Stepwise descending bass line 1 → 7 → 6 → 4 using first-inversion V6.'
  }
];

export function generateBookClosedDictationPrompt(
  keyCenter: string,
  seed = 0
): BookClosedDictationPrompt {
  const ks = getKeySignature(keyCenter, 'major');
  const rootPc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
  const baseRootMidi = 48 + rootPc;

  const idx = ((seed % DICTATION_ARCHETYPES.length) + DICTATION_ARCHETYPES.length) % DICTATION_ARCHETYPES.length;
  const arch = DICTATION_ARCHETYPES[idx];

  const bassMidis = arch.chords.map(c => baseRootMidi + c.bassSemi);
  const chordMidis = arch.chords.map(c =>
    [baseRootMidi + c.bassSemi, ...c.upperSemis.map(u => 60 + rootPc + u)]
  );

  // Pick 3 contrasting distractors
  const distractors = DICTATION_ARCHETYPES.filter((_, i) => i !== idx)
    .slice(0, 3)
    .map(d => d.label);
  const rawOptions = [arch.label, ...distractors];
  const shift = (idx + rootPc) % rawOptions.length;
  const options = [...rawOptions.slice(shift), ...rawOptions.slice(0, shift)];

  return {
    id: `bcd_${keyCenter}_${idx}`,
    keyCenter,
    label: arch.label,
    romanProgression: arch.romanProgression,
    nnsProgression: arch.nnsProgression,
    category: arch.category,
    chordMidis,
    bassMidis,
    options,
    expectedOption: arch.label,
    explanation: arch.explanation
  };
}

// ============================================================================
// 3. DUAL-VOICE CONTRAPUNTAL EAR TRAINING
// ============================================================================

export interface DualVoiceHearingPrompt {
  id: string;
  keyCenter: string;
  motionType: 'Contrary Motion' | 'Oblique Motion' | 'Parallel 3rds / 6ths';
  sopranoMidis: number[];
  bassMidis: number[];
  singInstruction: string;
  options: string[];
  explanation: string;
}

export function generateDualVoiceHearingPrompt(
  keyCenter: string,
  seed = 0
): DualVoiceHearingPrompt {
  const ks = getKeySignature(keyCenter, 'major');
  const rootPc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
  const bRoot = 48 + rootPc;
  const sRoot = 60 + rootPc;

  const patterns: ReadonlyArray<{
    motionType: DualVoiceHearingPrompt['motionType'];
    sSemis: number[];
    bSemis: number[];
    singInstruction: string;
    explanation: string;
  }> = [
    {
      motionType: 'Contrary Motion',
      sSemis: [12, 11, 9, 12],
      bSemis: [0, 2, 4, 0],
      singInstruction: 'Listen first, then sing the ascending Bass line while hearing Soprano descend.',
      explanation: 'Soprano moves down (1→7→6→1) while Bass rises (1→2→3→1) in outward/inward contrary motion.'
    },
    {
      motionType: 'Oblique Motion',
      sSemis: [12, 14, 16, 12],
      bSemis: [0, 0, 0, 0],
      singInstruction: 'Hold/hum the stationary Bass pedal while tracking the moving Soprano melody.',
      explanation: 'Bass holds the tonic pedal point while Soprano traces 1→2→3→1 above it.'
    },
    {
      motionType: 'Parallel 3rds / 6ths',
      sSemis: [4, 5, 7, 4],
      bSemis: [0, 2, 4, 0],
      singInstruction: 'Sing the lower line while listening to the sweet parallel 3rds moving together.',
      explanation: 'Both voices ascend and descend together in consonant diatonic 3rds.'
    }
  ];

  const idx = ((seed % patterns.length) + patterns.length) % patterns.length;
  const p = patterns[idx];

  return {
    id: `dv_${keyCenter}_${idx}`,
    keyCenter,
    motionType: p.motionType,
    sopranoMidis: p.sSemis.map(s => sRoot + s),
    bassMidis: p.bSemis.map(b => bRoot + b),
    singInstruction: p.singInstruction,
    options: ['Contrary Motion', 'Oblique Motion', 'Parallel 3rds / 6ths'],
    explanation: p.explanation
  };
}

// ============================================================================
// 4. EPHEMERAL 2-TAKE SIGHT-READING & QUICK-SCAN PASSAGES
// ============================================================================

export interface EphemeralSightReadingEtude {
  id: string;
  keyCenter: string;
  score: SatbScore;
  preScanChecklist: string[];
  maxTakes: 2;
}

const MAJOR_DEGREES_SEMI = [0, 2, 4, 5, 7, 9, 11] as const;
const MINOR_DEGREES_SEMI = [0, 2, 3, 5, 7, 8, 10] as const;

export function generateEphemeralSightReadingPassage(
  keyCenter: string,
  seed: number,
  opts: { meter?: '2/4' | '3/4' | '4/4'; mode?: 'major' | 'minor' } = {}
): EphemeralSightReadingEtude {
  const mode = opts.mode || (seed % 3 === 2 ? 'minor' : 'major');
  const meter = opts.meter || (seed % 4 === 1 ? '3/4' : seed % 4 === 3 ? '4/4' : '2/4');
  const beatsPerBar = meter === '3/4' ? 3 : meter === '4/4' ? 4 : 2;
  const barTicks = TICKS_PER_QUARTER * beatsPerBar;
  const semiMap = mode === 'minor' ? MINOR_DEGREES_SEMI : MAJOR_DEGREES_SEMI;

  const ks = getKeySignature(keyCenter, mode);
  const rootBass = parseSpelledPitch(`${keyCenter}3`);

  const sopEvents: VoiceEvent[] = [];
  const bassEvents: VoiceEvent[] = [];

  // Stepwise tonal melody phrases (arch contours + cadential approach)
  const bassDegs = [0, 3, 4, 0];
  let curDeg = seed % 2 === 0 ? 7 : 9; // start on tonic 8 or mediant 10

  for (let bar = 0; bar < 4; bar++) {
    const bDeg = bassDegs[bar];
    bassEvents.push({
      id: `esr_b_${seed}_${bar}`,
      startTick: bar * barTicks,
      durationTicks: barTicks,
      pitch: transposeSpelledPitch(rootBass, bDeg, semiMap[bDeg % 7])
    });

    for (let q = 0; q < beatsPerBar; q++) {
      let stepDelta = 0;
      if (bar === 3 && q === beatsPerBar - 1) {
        curDeg = 7; // Final tonic arrival
      } else if (bar === 3 && q === beatsPerBar - 2) {
        curDeg = 6; // Raised/stepwise leading tone -> tonic
      } else {
        const contourChoice = (seed * 7 + bar * 5 + q * 3) % 5;
        stepDelta = contourChoice === 0 ? 1 : contourChoice === 1 ? -1 : contourChoice === 2 ? 2 : contourChoice === 3 ? -2 : 1;
        if (curDeg >= 11) stepDelta = -Math.abs(stepDelta);
        if (curDeg <= 5) stepDelta = Math.abs(stepDelta);
        curDeg = Math.max(4, Math.min(12, curDeg + stepDelta));
      }

      const raiseLt = mode === 'minor' && bar === 3 && q === beatsPerBar - 2 && curDeg === 6;
      const oct = Math.floor(curDeg / 7);
      const simple = curDeg % 7;
      const semi = oct * 12 + semiMap[simple] + (raiseLt ? 1 : 0);
      const sopPitch = transposeSpelledPitch(
        { ...rootBass, octave: rootBass.octave + 1 },
        curDeg,
        semi
      );
      sopEvents.push({
        id: `esr_s_${seed}_${bar}_${q}`,
        startTick: bar * barTicks + q * TICKS_PER_QUARTER,
        durationTicks: TICKS_PER_QUARTER,
        pitch: sopPitch
      });
    }
  }

  const score = createEmptySatbScore({
    id: `ephemeral_sr_${keyCenter}_${seed}_${meter}_${mode}`,
    title: `Ephemeral Sight-Reading #${seed + 1} (${ks.label} · ${meter})`,
    keySignature: ks,
    timeSignature: { numerator: beatsPerBar, denominator: 4 },
    tempoBpm: 76,
    mode: 'two_voice_counterpoint',
    ruleProfile: 'species_2',
    voices: {
      S: sopEvents,
      A: [],
      T: [],
      B: bassEvents
    }
  });

  return {
    id: `esr_${keyCenter}_${seed}_${meter}_${mode}`,
    keyCenter,
    score,
    preScanChecklist: [
      `1. Key Signature & Tonic Anchor: ${ks.label} (${Math.abs(ks.fifths)} ${ks.fifths >= 0 ? '♯' : '♭'})`,
      `2. Rhythm & Meter Scan: ${meter} time — Bass holds bar anchors while Soprano traces stepwise melody`,
      '3. 10-Second Audiation: Pre-hear the entire 4-bar contour silently before Take 1 begins',
      '4. Pedal Steel Route: Locate the primary Fret-0 pocket for bar 1 before touching the bar'
    ],
    maxTakes: 2
  };
}
