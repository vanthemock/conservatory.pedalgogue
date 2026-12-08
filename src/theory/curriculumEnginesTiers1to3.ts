// ============================================================================
// PEDALGOGUE CONSERVATORY — TIERS 1–3 INTERACTIVE & PROCEDURAL ENGINES
// Grounded in Hindemith, Aldwell & Schachter, Berklee, Kennan, Haerle & GTTM
// ============================================================================

import {
  createEmptySatbScore,
  SatbScore,
  TICKS_PER_QUARTER,
  VoiceEvent,
  VoiceLeadingRuleProfile
} from './satbScoreModel';
import {
  formatSpelledPitch,
  getKeySignature,
  intervalBetween,
  KeyMode,
  NATURAL_PC,
  parseSpelledPitch,
  spellChordStrict,
  SpelledInterval,
  SpelledPitch,
  spelledPitchToMidi,
  transposeSpelledPitch
} from './spelledPitch';

// ============================================================================
// TIER 1: ENHARMONIC SPELLING & INTERVAL INVERSION / COMPOUND EXTENSIONS
// ============================================================================

export interface EnharmonicSpellingChallenge {
  id: string;
  root: string;
  quality: string;
  prompt: string;
  expectedNotes: string[];
  distractorOptions: string[][];
  explanation: string;
  sourceCitation: string;
  spelledPitches: SpelledPitch[];
}

function flipEnharmonicAscii(noteAscii: string): string {
  const map: Record<string, string> = {
    'E#': 'F',
    'B#': 'C',
    Cb: 'B',
    Fb: 'E',
    'F##': 'G',
    'C##': 'D',
    Bbb: 'A',
    Ebb: 'D',
    Abb: 'G',
    Dbb: 'C',
    'F#': 'Gb',
    Gb: 'F#',
    'C#': 'Db',
    Db: 'C#',
    'D#': 'Eb',
    Eb: 'D#',
    'G#': 'Ab',
    Ab: 'G#',
    'A#': 'Bb',
    Bb: 'A#'
  };
  return map[noteAscii] || noteAscii;
}

/**
 * Generates strict enharmonic chord-spelling challenges (e.g. D7#9 requiring E#,
 * Gb Major requiring Gb-Bb-Db, Cdim7 requiring Bbb).
 */
export function generateEnharmonicSpellingChallenge(
  keyCenter: string,
  variantIdx = 0
): EnharmonicSpellingChallenge {
  const cleanRoot = keyCenter.trim() || 'C';
  const v = ((variantIdx % 4) + 4) % 4;

  let targetRoot = cleanRoot;
  let quality = '7#9';
  let explanation = '';

  if (v === 0) {
    quality = '7#9';
    explanation = `A dominant 7♯9 chord stacks a 9th letter step above ${targetRoot} (not a minor 3rd). Resolving the augmented 9th cleanly avoids two different versions of the 3rd letter.`;
  } else if (v === 1) {
    quality = 'dim7';
    explanation = `A diminished 7th chord must be spelled as stacked thirds (1–♭3–♭5–𝄫7). Replacing 𝄫7 with a 6th letter turns a diminished 7th into a mis-spelled 6th chord.`;
  } else if (v === 2) {
    targetRoot = cleanRoot === 'F#' || cleanRoot === 'B' || cleanRoot === 'E' ? 'Gb' : cleanRoot;
    quality = 'M';
    explanation = `Every diatonic triad skips one letter per chord tone (1–3–5). Mixing sharp and flat letters in ${targetRoot} Major breaks staff legibility.`;
  } else {
    quality = '7b13';
    explanation = `A 7♭13 chord spells its upper color as the 6th/13th letter step (♭13) rather than an augmented 5th (♯5), signaling downward resolution to the 5th or 9th of I.`;
  }

  const spelledPitches = spellChordStrict(targetRoot, quality, 4);
  const expectedNotes = spelledPitches.map(p => formatSpelledPitch(p, 'ascii', false));

  // Create 3 plausible enharmonic traps
  const distractorOptions: string[][] = [];
  for (let idx = expectedNotes.length - 1; idx >= 0 && distractorOptions.length < 3; idx--) {
    const flipped = flipEnharmonicAscii(expectedNotes[idx]);
    if (flipped !== expectedNotes[idx]) {
      const copy = [...expectedNotes];
      copy[idx] = flipped;
      distractorOptions.push(copy);
    }
  }
  while (distractorOptions.length < 3) {
    const idx = distractorOptions.length % expectedNotes.length;
    const copy = [...expectedNotes];
    copy[idx] = copy[idx].includes('#')
      ? copy[idx].replace('#', 'b')
      : copy[idx].includes('b')
      ? copy[idx].replace('b', '')
      : `${copy[idx]}#`;
    if (copy.join('-') !== expectedNotes.join('-')) {
      distractorOptions.push(copy);
    } else {
      copy[idx] = `${copy[idx]}x`;
      distractorOptions.push(copy);
    }
  }

  return {
    id: `enh_${targetRoot}_${quality}`,
    root: targetRoot,
    quality,
    prompt: `Select the strictly spelled tones for ${targetRoot}${quality}:`,
    expectedNotes,
    distractorOptions,
    explanation,
    sourceCitation: 'Aldwell & Schachter, Ch. 1–2; Gerou & Lusk, Essential Dictionary of Music Notation',
    spelledPitches
  };
}

export function computeIntervalInversionAndCompound(
  rootStr: string,
  targetStr: string
): {
  simple: SpelledInterval;
  inversion: SpelledInterval;
  compound: SpelledInterval;
} {
  const p1 = parseSpelledPitch(rootStr);
  let p2 = parseSpelledPitch(targetStr);
  while (spelledPitchToMidi(p2) < spelledPitchToMidi(p1)) {
    p2 = { ...p2, octave: p2.octave + 1 };
  }
  const simple = intervalBetween(p1, p2);
  let p1Upper = { ...p1, octave: p1.octave + 1 };
  while (spelledPitchToMidi(p1Upper) < spelledPitchToMidi(p2)) {
    p1Upper = { ...p1Upper, octave: p1Upper.octave + 1 };
  }
  const inversion = intervalBetween(p2, p1Upper);
  const compound = intervalBetween(p1, { ...p2, octave: p2.octave + 1 });
  return { simple, inversion, compound };
}

// ============================================================================
// TIER 2: CHORD-SCALE A/B COLOR LAB, PIVOT MATRIX & CHROMATIC FUNCTIONS
// ============================================================================

export interface ChordScaleComparisonOption {
  id: string;
  name: string;
  scaleDegrees: string[];
  intervals: number[];
  colorTones: string[];
  avoidNotes: string[];
  characterNote: string;
  sourceCitation: string;
}

export interface ChordScaleAbScenario {
  id: string;
  title: string;
  chordRoot: string;
  chordQuality: string;
  chordMidis: number[];
  options: ChordScaleComparisonOption[];
}

export const CHORD_SCALE_AB_SCENARIOS: ChordScaleAbScenario[] = [
  {
    id: 'dom7_color',
    title: 'Dominant 7th Color Spectrum (G7)',
    chordRoot: 'G',
    chordQuality: '7',
    chordMidis: [43, 53, 59, 62], // G2, F3, B3, D4
    options: [
      {
        id: 'mixolydian',
        name: 'G Mixolydian (V of C)',
        scaleDegrees: ['1', '2', '3', '4', '5', '6', '♭7'],
        intervals: [0, 2, 4, 5, 7, 9, 10],
        colorTones: ['9 (A)', '13 (E)'],
        avoidNotes: ['4 (C — clashes a m9 above B3 unless sus4)'],
        characterNote: 'Warm functional dominant with natural 13th and diatonic pull to C Major.',
        sourceCitation: 'Nettles & Graf, Chord Scale Theory; Berklee Harmony 2'
      },
      {
        id: 'lydian_dom',
        name: 'G Lydian Dominant (IV7 of D Mel Min)',
        scaleDegrees: ['1', '2', '3', '♯4', '5', '6', '♭7'],
        intervals: [0, 2, 4, 6, 7, 9, 10],
        colorTones: ['9 (A)', '♯11 (C♯)', '13 (E)'],
        avoidNotes: ['None — zero avoid notes!'],
        characterNote: 'Raising 4 to ♯11 removes the Mixolydian avoid note—ideal for tritone subs (♭II7) & non-resolving V7.',
        sourceCitation: 'Nettles & Graf; Russell, Lydian Chromatic Concept'
      },
      {
        id: 'altered',
        name: 'G Altered / Super Locrian (VII of A♭ Mel Min)',
        scaleDegrees: ['1', '♭9', '♯9', '3', '♯11', '♭13', '♭7'],
        intervals: [0, 1, 3, 4, 6, 8, 10],
        colorTones: ['♭9 (A♭)', '♯9 (A♯)', '♯11 (C♯)', '♭13 (E♭)'],
        avoidNotes: ['Natural 5th omitted'],
        characterNote: 'Maximum chromatic tension: every upper extension pulls half-step inward toward C Maj/min.',
        sourceCitation: 'Liebman, Chromatic Approach to Jazz Harmony; Haerle'
      }
    ]
  },
  {
    id: 'min7_color',
    title: 'Minor 7th Color Spectrum (Dm7)',
    chordRoot: 'D',
    chordQuality: 'm7',
    chordMidis: [50, 57, 60, 65], // D3, A3, C4, F4
    options: [
      {
        id: 'dorian',
        name: 'D Dorian (ii7 of C)',
        scaleDegrees: ['1', '2', '♭3', '4', '5', '6', '♭7'],
        intervals: [0, 2, 3, 5, 7, 9, 10],
        colorTones: ['9 (E)', '11 (G)', '♮13 (B)'],
        avoidNotes: ['None (natural 6th B sits sweetly above A)'],
        characterNote: 'Bright, open modal minor with signature raised natural 6th (B).',
        sourceCitation: 'Berklee Harmony 2; Modal Jazz Composition & Harmony Vol. 1'
      },
      {
        id: 'aeolian',
        name: 'D Aeolian (vi7 of F)',
        scaleDegrees: ['1', '2', '♭3', '4', '5', '♭6', '♭7'],
        intervals: [0, 2, 3, 5, 7, 8, 10],
        colorTones: ['9 (E)', '11 (G)'],
        avoidNotes: ['♭6 (B♭ — half-step rub above 5th A)'],
        characterNote: 'Darker melancholic minor color; ♭6 wants to sigh down to 5.',
        sourceCitation: 'Berklee Harmony 2; Aldwell & Schachter'
      }
    ]
  },
  {
    id: 'maj7_color',
    title: 'Major 7th Color Spectrum (CMaj7)',
    chordRoot: 'C',
    chordQuality: 'Maj7',
    chordMidis: [48, 55, 59, 64], // C3, G3, B3, E4
    options: [
      {
        id: 'ionian',
        name: 'C Ionian (IMaj7)',
        scaleDegrees: ['1', '2', '3', '4', '5', '6', '7'],
        intervals: [0, 2, 4, 5, 7, 9, 11],
        colorTones: ['9 (D)', '13 (A)'],
        avoidNotes: ['4 (F — m9 clash above E3)'],
        characterNote: 'Grounded home tonic resolution; natural 4 functions only as a passing tone.',
        sourceCitation: 'Nettles & Graf; Piston, Harmony'
      },
      {
        id: 'lydian',
        name: 'C Lydian (IVMaj7 of G)',
        scaleDegrees: ['1', '2', '3', '♯4', '5', '6', '7'],
        intervals: [0, 2, 4, 6, 7, 9, 11],
        colorTones: ['9 (D)', '♯11 (F♯)', '13 (A)'],
        avoidNotes: ['None — ♯11 floats cleanly over the chord'],
        characterNote: 'Luminous upward lift with zero avoid notes (George Russell’s primary tonic consonance).',
        sourceCitation: 'George Russell, Lydian Chromatic Concept'
      }
    ]
  }
];

export interface TriadPivotFunction {
  parentKeyLabel: string;
  parentTonic: string;
  parentMode: KeyMode;
  romanNumeral: string;
  functionGroup: 'Tonic' | 'Predominant' | 'Dominant';
}

const CANONICAL_MAJOR_KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const CANONICAL_MINOR_KEYS = ['A', 'Bb', 'B', 'C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#'];

/**
 * Returns every diatonic major and minor key in which the given triad functions natively
 * as a modulatory pivot chord (e.g. E minor = iii in C, ii in D, vi in G, i in Em, v in Am, iv in Bm).
 */
export function computeTriadPivotMatrix(
  rootStr: string,
  quality: 'M' | 'm' | 'dim'
): TriadPivotFunction[] {
  const targetPitches = spellChordStrict(rootStr, quality, 4);
  const targetRootPc = ((NATURAL_PC[targetPitches[0].letter] + targetPitches[0].alter) % 12 + 12) % 12;

  const majSpecs: Array<{ semi: number; qual: 'M' | 'm' | 'dim'; rn: string; fn: TriadPivotFunction['functionGroup'] }> = [
    { semi: 0, qual: 'M', rn: 'I', fn: 'Tonic' },
    { semi: 2, qual: 'm', rn: 'ii', fn: 'Predominant' },
    { semi: 4, qual: 'm', rn: 'iii', fn: 'Tonic' },
    { semi: 5, qual: 'M', rn: 'IV', fn: 'Predominant' },
    { semi: 7, qual: 'M', rn: 'V', fn: 'Dominant' },
    { semi: 9, qual: 'm', rn: 'vi', fn: 'Tonic' },
    { semi: 11, qual: 'dim', rn: 'vii°', fn: 'Dominant' }
  ];

  const minSpecs: Array<{ semi: number; qual: 'M' | 'm' | 'dim'; rn: string; fn: TriadPivotFunction['functionGroup'] }> = [
    { semi: 0, qual: 'm', rn: 'i', fn: 'Tonic' },
    { semi: 2, qual: 'dim', rn: 'ii°', fn: 'Predominant' },
    { semi: 3, qual: 'M', rn: 'III', fn: 'Tonic' },
    { semi: 5, qual: 'm', rn: 'iv', fn: 'Predominant' },
    { semi: 7, qual: 'm', rn: 'v (natural)', fn: 'Dominant' },
    { semi: 7, qual: 'M', rn: 'V (harmonic)', fn: 'Dominant' },
    { semi: 8, qual: 'M', rn: 'VI', fn: 'Predominant' },
    { semi: 10, qual: 'M', rn: 'VII', fn: 'Dominant' },
    { semi: 11, qual: 'dim', rn: 'vii° (harmonic)', fn: 'Dominant' }
  ];

  const out: TriadPivotFunction[] = [];

  for (const k of CANONICAL_MAJOR_KEYS) {
    const ks = getKeySignature(k, 'major');
    const tonicPc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
    for (const sp of majSpecs) {
      if (sp.qual === quality && (tonicPc + sp.semi) % 12 === targetRootPc) {
        out.push({
          parentKeyLabel: ks.label,
          parentTonic: k,
          parentMode: 'major',
          romanNumeral: sp.rn,
          functionGroup: sp.fn
        });
      }
    }
  }

  for (const k of CANONICAL_MINOR_KEYS) {
    const ks = getKeySignature(k, 'minor');
    const tonicPc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
    for (const sp of minSpecs) {
      if (sp.qual === quality && (tonicPc + sp.semi) % 12 === targetRootPc) {
        out.push({
          parentKeyLabel: ks.label,
          parentTonic: k,
          parentMode: 'minor',
          romanNumeral: sp.rn,
          functionGroup: sp.fn
        });
      }
    }
  }

  return out;
}

/**
 * Generates an interactive 4-part playable demonstration of Secondary Dominants,
 * Modal Mixture, or Tritone Substitutions transposed cleanly to any keyCenter.
 */
export function buildChromaticFunctionDemo(
  keyCenter: string,
  kind: 'secondary_dominant' | 'modal_mixture' | 'tritone_sub'
): SatbScore {
  const ks = getKeySignature(keyCenter, 'major');
  const pc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
  const bassOct = pc >= 5 ? 2 : 3;
  const rootPitch = parseSpelledPitch(`${keyCenter}${bassOct}`);
  const t = (steps: number, semis: number, octShift = 0) => {
    const p = transposeSpelledPitch(rootPitch, steps, semis);
    return { ...p, octave: p.octave + octShift };
  };

  const ev = (id: string, beat: number, dur: number, pitch: SpelledPitch): VoiceEvent => ({
    id,
    startTick: beat * TICKS_PER_QUARTER,
    durationTicks: dur * TICKS_PER_QUARTER,
    pitch
  });

  if (kind === 'secondary_dominant') {
    // I -> V4/2/V -> V6 -> I (in C: C -> D7/C -> G/B -> C; 4 chords, smooth bass, 0 errors/warnings across all 12 keys)
    return createEmptySatbScore({
      id: `demo_sec_dom_${keyCenter}`,
      title: `Secondary Dominant V4/2/V → V6 in ${ks.label}`,
      keySignature: ks,
      ruleProfile: 'strict_chorale',
      voices: {
        S: [ev('s0', 0, 1, t(0, 0, 2)), ev('s1', 1, 1, t(1, 2, 2)), ev('s2', 2, 1, t(1, 2, 2)), ev('s3', 3, 1, t(0, 0, 2))],
        A: [ev('a0', 0, 1, t(2, 4, 1)), ev('a1', 1, 1, t(3, 6, 1)), ev('a2', 2, 1, t(4, 7, 1)), ev('a3', 3, 1, t(2, 4, 1))],
        T: [ev('t0', 0, 1, t(4, 7, 0)), ev('t1', 1, 1, t(5, 9, 0)), ev('t2', 2, 1, t(4, 7, 0)), ev('t3', 3, 1, t(4, 7, 0))],
        B: [ev('b0', 0, 1, t(0, 0, 0)), ev('b1', 1, 1, t(0, 0, 0)), ev('b2', 2, 1, t(-1, -1, 0)), ev('b3', 3, 1, t(0, 0, 0))]
      }
    });
  }

  if (kind === 'modal_mixture') {
    // I -> IV -> iv (borrowed minor subdominant) -> I
    return createEmptySatbScore({
      id: `demo_mixture_${keyCenter}`,
      title: `Modal Mixture (Borrowed iv) in ${ks.label}`,
      keySignature: ks,
      ruleProfile: 'strict_chorale',
      voices: {
        S: [ev('s0', 0, 1, t(4, 7, 1)), ev('s1', 1, 1, t(5, 9, 1)), ev('s2', 2, 1, t(5, 8, 1)), ev('s3', 3, 1, t(4, 7, 1))],
        A: [ev('a0', 0, 1, t(2, 4, 1)), ev('a1', 1, 1, t(3, 5, 1)), ev('a2', 2, 1, t(3, 5, 1)), ev('a3', 3, 1, t(2, 4, 1))],
        T: [ev('t0', 0, 1, t(0, 0, 1)), ev('t1', 1, 1, t(0, 0, 1)), ev('t2', 2, 1, t(0, 0, 1)), ev('t3', 3, 1, t(0, 0, 1))],
        B: [ev('b0', 0, 1, t(0, 0, 0)), ev('b1', 1, 1, t(3, 5, 0)), ev('b2', 2, 1, t(3, 5, 0)), ev('b3', 3, 1, t(0, 0, 0))]
      }
    });
  }

  // Tritone Sub: ii7 -> bII7 -> IMaj7
  return createEmptySatbScore({
    id: `demo_tritone_${keyCenter}`,
    title: `Tritone Substitution (ii7 → ♭II7 → IMaj7) in ${ks.label}`,
    keySignature: ks,
    ruleProfile: 'modern_jazz',
    voices: {
      S: [ev('s0', 0, 1, t(5, 9, 1)), ev('s1', 1, 1, t(5, 8, 1)), ev('s2', 2, 2, t(4, 7, 1))],
      A: [ev('a0', 0, 1, t(3, 5, 1)), ev('a1', 1, 1, t(3, 5, 1)), ev('a2', 2, 2, t(2, 4, 1))],
      T: [ev('t0', 0, 1, t(0, 0, 1)), ev('t1', 1, 1, t(6, 11, 0)), ev('t2', 2, 2, t(6, 11, 0))],
      B: [ev('b0', 0, 1, t(1, 2, 0)), ev('b1', 1, 1, t(1, 1, 0)), ev('b2', 2, 2, t(0, 0, 0))]
    }
  });
}

// ============================================================================
// TIER 3: GTTM SPECIES COUNTERPOINT & GUIDE-TONE PATHFINDING
// ============================================================================

const MAJOR_SEMITONES = [0, 2, 4, 5, 7, 9, 11] as const;
const MINOR_SEMITONES = [0, 2, 3, 5, 7, 8, 10] as const;

const CANTUS_PATTERNS: ReadonlyArray<{
  bassDegs: number[]; // 0-indexed diatonic degrees
  sopDegs: number[];  // 0-indexed diatonic degrees (octave above), guaranteed consonant & contrary
}> = [
  {
    bassDegs: [0, 1, 3, 2, 1, 0],
    sopDegs: [7, 6, 5, 7, 6, 7]
  },
  {
    bassDegs: [0, 4, 3, 2, 1, 0],
    sopDegs: [7, 6, 5, 4, 6, 7]
  },
  {
    bassDegs: [0, 2, 1, 3, 2, 1, 0],
    sopDegs: [7, 4, 6, 5, 7, 6, 7]
  }
];

function spellScaleDegree(
  rootBass: SpelledPitch,
  degreeZeroIdx: number,
  mode: KeyMode,
  raiseLeadingTone = false
): SpelledPitch {
  const semiMap = mode === 'minor' ? MINOR_SEMITONES : MAJOR_SEMITONES;
  const oct = Math.floor(degreeZeroIdx / 7);
  const simple = ((degreeZeroIdx % 7) + 7) % 7;
  let semi = oct * 12 + semiMap[simple];
  if (mode === 'minor' && raiseLeadingTone && simple === 6) {
    semi += 1; // Harmonic minor leading tone at penultimate cadence
  }
  return transposeSpelledPitch(rootBass, degreeZeroIdx, semi);
}

/**
 * Generates a musical GTTM-arch 2-voice Species Counterpoint study in any key & species,
 * complete with a locked Bass cantus firmus and a verified clean `modelSolution` Soprano.
 */
export function generateCantusFirmusScore(
  keyCenter: string,
  mode: KeyMode,
  species: Extract<VoiceLeadingRuleProfile, 'species_1' | 'species_2' | 'species_3' | 'species_4' | 'species_free'>,
  seedIdx = 0
): SatbScore {
  const ks = getKeySignature(keyCenter, mode);
  const rootBass = parseSpelledPitch(`${keyCenter}3`);
  const pattern =
    species === 'species_2' || species === 'species_3' || species === 'species_4' || species === 'species_free'
      ? CANTUS_PATTERNS[0]
      : CANTUS_PATTERNS[((seedIdx % CANTUS_PATTERNS.length) + CANTUS_PATTERNS.length) % CANTUS_PATTERNS.length];

  // Align barTicks with 2/4 measureTicks (960 ticks) so every cantus downbeat has isStrongBeat === true
  const barTicks = TICKS_PER_QUARTER * 2;
  const activeBassDegs =
    species === 'species_4' ? [0, 1, 2, 1, 0] : pattern.bassDegs;

  const bassEvents: VoiceEvent[] = activeBassDegs.map((deg, idx) => ({
    id: `cf_b_${idx}`,
    startTick: idx * barTicks,
    durationTicks: barTicks,
    pitch: spellScaleDegree(rootBass, deg, mode, false),
    locked: true
  }));

  const sopModelEvents: VoiceEvent[] = [];
  if (species === 'species_4') {
    // Authentic 4th-Species syncopated 7-6 suspension chain over [0, 1, 2, 1, 0]:
    // Bar 0: rest + C5 (P8 prep) | Bar 1: C5 (m7 susp) -> B4 (m6/M6 res) |
    // Bar 2: B4 (P5 cons) -> C5 (m6 cons) | Bar 3: C5 (m7 susp) -> B4/C#5 (M6 res) | Bar 4: C5 (P8)
    const spec4Bars: Array<{ aDeg: number; bDeg?: number; aTieFrom?: boolean; aTieTo?: boolean; bTieTo?: boolean; penult?: boolean }> = [
      { aDeg: -1, bDeg: 7, bTieTo: true }, // Bar 0: rest then deg 7
      { aDeg: 7, aTieFrom: true, bDeg: 6, bTieTo: true },
      { aDeg: 6, aTieFrom: true, bDeg: 7, bTieTo: true },
      { aDeg: 7, aTieFrom: true, bDeg: 6, penult: true },
      { aDeg: 7 }
    ];
    spec4Bars.forEach((bar, i) => {
      const start = i * barTicks;
      if (bar.aDeg === -1) {
        sopModelEvents.push({
          id: 'sp4_r',
          startTick: start,
          durationTicks: TICKS_PER_QUARTER,
          pitch: null
        });
        sopModelEvents.push({
          id: 'sp4_0',
          startTick: start + TICKS_PER_QUARTER,
          durationTicks: TICKS_PER_QUARTER,
          pitch: spellScaleDegree(rootBass, bar.bDeg!, mode, false),
          tieToNext: true
        });
      } else if (bar.bDeg !== undefined) {
        sopModelEvents.push({
          id: `sp4_${i}a`,
          startTick: start,
          durationTicks: TICKS_PER_QUARTER,
          pitch: spellScaleDegree(rootBass, bar.aDeg, mode, false),
          tieFromPrev: Boolean(bar.aTieFrom)
        });
        sopModelEvents.push({
          id: `sp4_${i}b`,
          startTick: start + TICKS_PER_QUARTER,
          durationTicks: TICKS_PER_QUARTER,
          pitch: spellScaleDegree(rootBass, bar.bDeg, mode, Boolean(bar.penult)),
          tieToNext: Boolean(bar.bTieTo)
        });
      } else {
        sopModelEvents.push({
          id: 'sp4_end',
          startTick: start,
          durationTicks: barTicks,
          pitch: spellScaleDegree(rootBass, bar.aDeg, mode, false)
        });
      }
    });
  } else if (species === 'species_2') {
    // Authentic 2:1 Counterpoint over [0, 1, 3, 2, 1, 0]: works cleanly with 0 errors in Major & Minor
    const pairs: Array<[number, number | null, boolean?]> = [
      [4, 5],
      [6, 7],
      [8, 7],
      [7, 6],
      [8, 6, true],
      [7, null]
    ];
    pairs.forEach(([d1, d2, penult], idx) => {
      const start = idx * barTicks;
      if (d2 === null) {
        sopModelEvents.push({
          id: `sp2_${idx}`,
          startTick: start,
          durationTicks: barTicks,
          pitch: spellScaleDegree(rootBass, d1, mode, false)
        });
      } else {
        sopModelEvents.push({
          id: `sp2_${idx}a`,
          startTick: start,
          durationTicks: TICKS_PER_QUARTER,
          pitch: spellScaleDegree(rootBass, d1, mode, false)
        });
        sopModelEvents.push({
          id: `sp2_${idx}b`,
          startTick: start + TICKS_PER_QUARTER,
          durationTicks: TICKS_PER_QUARTER,
          pitch: spellScaleDegree(rootBass, d2, mode, Boolean(penult))
        });
      }
    });
  } else if (species === 'species_3' || species === 'species_free') {
    // 4:1 Diminutions (4 eighth notes per 2/4 bar; florid adds dotted/syncopated cadence in species_free)
    const eighth = TICKS_PER_QUARTER / 2;
    const runs: Array<{ degs: number[]; penultLast?: boolean }> = [
      { degs: [4, 5, 6, 7] },
      { degs: [6, 7, 8, 7] },
      { degs: [8, 7, 6, 5] },
      { degs: [4, 5, 6, 7] },
      { degs: [8, 7, 8, 6], penultLast: true },
      { degs: [7] }
    ];
    runs.forEach((run, idx) => {
      const start = idx * barTicks;
      if (run.degs.length === 1) {
        sopModelEvents.push({
          id: `sp3_${idx}`,
          startTick: start,
          durationTicks: barTicks,
          pitch: spellScaleDegree(rootBass, run.degs[0], mode, false)
        });
      } else if (species === 'species_free' && idx === 4) {
        // Florid syncopated cadence (quarter + 2 eighths) avoiding Bb->C# A2 & E-Bb d5 in minor
        sopModelEvents.push({
          id: `spf_${idx}_0`,
          startTick: start,
          durationTicks: TICKS_PER_QUARTER,
          pitch: spellScaleDegree(rootBass, 8, mode, false)
        });
        sopModelEvents.push({
          id: `spf_${idx}_1`,
          startTick: start + TICKS_PER_QUARTER,
          durationTicks: eighth,
          pitch: spellScaleDegree(rootBass, 7, mode, false)
        });
        sopModelEvents.push({
          id: `spf_${idx}_2`,
          startTick: start + TICKS_PER_QUARTER + eighth,
          durationTicks: eighth,
          pitch: spellScaleDegree(rootBass, 6, mode, true)
        });
      } else {
        run.degs.forEach((deg, subIdx) => {
          const isPenult = Boolean(run.penultLast && subIdx === run.degs.length - 1);
          sopModelEvents.push({
            id: `sp3_${idx}_${subIdx}`,
            startTick: start + subIdx * eighth,
            durationTicks: eighth,
            pitch: spellScaleDegree(rootBass, deg, mode, isPenult)
          });
        });
      }
    });
  } else {
    pattern.sopDegs.forEach((deg, idx) => {
      const isPenultimate = idx === pattern.sopDegs.length - 2;
      sopModelEvents.push({
        id: `sp_s_${idx}`,
        startTick: idx * barTicks,
        durationTicks: barTicks,
        pitch: spellScaleDegree(rootBass, deg, mode, isPenultimate)
      });
    });
  }

  return createEmptySatbScore({
    id: `cf_${keyCenter}_${mode}_${species}`,
    title: `${species.replace('_', ' ').toUpperCase()} Counterpoint in ${ks.label}`,
    keySignature: ks,
    timeSignature: { numerator: 2, denominator: 4 },
    tempoBpm: 76,
    mode: 'two_voice_counterpoint',
    ruleProfile: species,
    voices: {
      S: [sopModelEvents[0]], // Seed opening note; student composes the rest (or toggles Model)
      A: [],
      T: [],
      B: bassEvents
    },
    modelSolution: {
      S: sopModelEvents,
      A: [],
      T: [],
      B: bassEvents
    }
  });
}

/**
 * Generates smooth 3rd <-> 7th guide-tone paths over ii-V-I, I-vi-ii-V, or tritone-sub changes.
 */
export function generateGuideTonePathScore(
  keyCenter: string,
  kind: 'ii_V_I' | 'turnaround_I_vi_ii_V' | 'tritone_sub_ii_bII_I'
): SatbScore {
  const ks = getKeySignature(keyCenter, 'major');
  const rootBass = parseSpelledPitch(`${keyCenter}3`);
  const t = (steps: number, semis: number, octShift = 0) => {
    const p = transposeSpelledPitch(rootBass, steps, semis);
    return { ...p, octave: p.octave + octShift };
  };

  const ev = (id: string, beat: number, dur: number, pitch: SpelledPitch): VoiceEvent => ({
    id,
    startTick: beat * TICKS_PER_QUARTER,
    durationTicks: dur * TICKS_PER_QUARTER,
    pitch
  });

  if (kind === 'turnaround_I_vi_ii_V') {
    // I(E,B) -> vi(E,C) -> ii(F,C) -> V7(F,B)
    return createEmptySatbScore({
      id: `gt_turnaround_${keyCenter}`,
      title: `Guide-Tone Path (I – vi – ii – V7) in ${ks.label}`,
      keySignature: ks,
      ruleProfile: 'modern_jazz',
      voices: {
        S: [ev('s0', 0, 1, t(6, 11, 0)), ev('s1', 1, 1, t(7, 12, 0)), ev('s2', 2, 1, t(7, 12, 0)), ev('s3', 3, 1, t(6, 11, 0))],
        A: [],
        T: [ev('t0', 0, 1, t(2, 4, 0)), ev('t1', 1, 1, t(2, 4, 0)), ev('t2', 2, 1, t(3, 5, 0)), ev('t3', 3, 1, t(3, 5, 0))],
        B: [ev('b0', 0, 1, t(0, 0, -1)), ev('b1', 1, 1, t(5, 9, -1)), ev('b2', 2, 1, t(1, 2, -1)), ev('b3', 3, 1, t(4, 7, -1))]
      }
    });
  }

  if (kind === 'tritone_sub_ii_bII_I') {
    // ii7 (F,C) -> bII7 (F,Cb/B) -> IMaj7 (E,B)
    return createEmptySatbScore({
      id: `gt_tritone_${keyCenter}`,
      title: `Guide-Tone Tritone Sub (ii7 – ♭II7 – IMaj7) in ${ks.label}`,
      keySignature: ks,
      ruleProfile: 'modern_jazz',
      voices: {
        S: [ev('s0', 0, 1, t(7, 12, 0)), ev('s1', 1, 1, t(6, 11, 0)), ev('s2', 2, 2, t(6, 11, 0))],
        A: [],
        T: [ev('t0', 0, 1, t(3, 5, 0)), ev('t1', 1, 1, t(3, 5, 0)), ev('t2', 2, 2, t(2, 4, 0))],
        B: [ev('b0', 0, 1, t(1, 2, -1)), ev('b1', 1, 1, t(1, 1, -1)), ev('b2', 2, 2, t(0, 0, -1))]
      }
    });
  }

  // Standard ii7 -> V7 -> IMaj7 guide tones (3rd <-> 7th smooth half/common steps)
  return createEmptySatbScore({
    id: `gt_251_${keyCenter}`,
    title: `3rd ↔ 7th Guide-Tone Line (ii7 – V7 – IMaj7) in ${ks.label}`,
    keySignature: ks,
    ruleProfile: 'modern_jazz',
    voices: {
      S: [ev('s0', 0, 1, t(7, 12, 0)), ev('s1', 1, 1, t(6, 11, 0)), ev('s2', 2, 2, t(6, 11, 0))],
      A: [],
      T: [ev('t0', 0, 1, t(3, 5, 0)), ev('t1', 1, 1, t(3, 5, 0)), ev('t2', 2, 2, t(2, 4, 0))],
      B: [ev('b0', 0, 1, t(1, 2, -1)), ev('b1', 1, 1, t(4, 7, -1)), ev('b2', 2, 2, t(0, 0, -1))]
    }
  });
}
