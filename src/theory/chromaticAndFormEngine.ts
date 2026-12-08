// ============================================================================
// PEDALGOGUE CONSERVATORY — TIER 2 CHROMATIC, FORM, JAZZ & DROP-IN ENGINE
//   THEO 301: Augmented 6ths (It+6/Fr+6/Ger+6), Neapolitan ♭II6, Enharmonic
//             Ger+6≡V7 / °7 Pivots & Schoenberg Chart of the Regions (14 nodes)
//   THEO 302: Caplin Form Archetypes & Belkin Psychological Intensity Curve
//   THEO 303: Modal Gravity, Polychords/Triad Pairs/Slonimsky & Dobbins 2–5 Horns
//   AURL 301–302: Drop-In Form Recovery Blackout & Bergonzi Vol. 4 Odd Groupings
// ============================================================================

import { parseFiguredBassString } from './figuredBassEngine';
import {
  AnalyticalBeatAnnotation,
  createEmptySatbScore,
  SatbScore,
  TICKS_PER_QUARTER,
  VoiceEvent
} from './satbScoreModel';
import {
  formatSpelledPitch,
  getKeySignature,
  NATURAL_PC,
  SpelledPitch,
  spellMidiInKey
} from './spelledPitch';

function getKeyTonic(keyCenter: string, mode: 'major' | 'minor' = 'major', baseOctaveC = 60) {
  const ks = getKeySignature(keyCenter || 'C', mode);
  const pc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
  return { tonicMidi: baseOctaveC + pc, tonicPc: pc, ks };
}

// ----------------------------------------------------------------------------
// 1. THEO 301 — AUGMENTED 6THS, NEAPOLITAN ♭II6 & ENHARMONIC PIVOTS
// ----------------------------------------------------------------------------

export type ChromaticResolutionKind = 'It+6' | 'Fr+6' | 'Ger+6' | 'Neapolitan_bII6';

export interface ChromaticResolutionResult {
  kind: ChromaticResolutionKind;
  title: string;
  explanation: string;
  pedalSteelBridge: string;
  score: SatbScore;
}

export function buildAugmentedSixthResolution(
  keyCenter: string,
  kind: ChromaticResolutionKind
): ChromaticResolutionResult {
  const { tonicMidi, ks } = getKeyTonic(keyCenter, 'major', 60);

  let title = '';
  let explanation = '';
  let pedalSteelBridge = '';
  let chords: Array<{ B: number; T: number; A: number; S: number; fig: string; rn: string }> = [];

  if (kind === 'It+6') {
    title = `Italian Augmented Sixth (It+6 → V → I in ${keyCenter})`;
    explanation =
      'It+6 places ♭^6 in the bass, doubles tonic ^1 inside, and puts raised ♯^4 in an upper voice—expanding outward by contrary semitones onto V’s octave (^5).';
    pedalSteelBridge =
      'E9: Hold ^1 on string 5 while engaging lower ♭^6 bass & raising string 4/6 a half step to ♯^4; release into crisp V triad.';
    chords = [
      { B: -16, T: 0, A: 6, S: 12, fig: '#6', rn: 'It+6' },
      { B: -17, T: -1, A: 7, S: 14, fig: '', rn: 'V' },
      { B: -12, T: 0, A: 4, S: 12, fig: '', rn: 'I' }
    ];
  } else if (kind === 'Fr+6') {
    title = `French Augmented Sixth (Fr+6 → V → I in ${keyCenter})`;
    explanation =
      'Fr+6 adds supertonic ^2 (common tone held directly into V!) alongside ♭^6, ^1, and ♯^4, giving whole-tone pungency before dominant arrival.';
    pedalSteelBridge =
      'Park ^2 as a stationary common tone across strings 3/6 while resolving outer ♭^6/♯^4 wedges onto ^5.';
    chords = [
      { B: -16, T: 0, A: 2, S: 6, fig: '4/3/#', rn: 'Fr+6' },
      { B: -17, T: -1, A: 2, S: 7, fig: '', rn: 'V' },
      { B: -12, T: 0, A: 4, S: 12, fig: '', rn: 'I' }
    ];
  } else if (kind === 'Ger+6') {
    title = `German Augmented Sixth via Cadential 6/4 (Ger+6 → I6/4 → V7 → I in ${keyCenter})`;
    explanation =
      'Ger+6 pairs ♭^6–^1–♭^3–♯^4. Resolving directly to V creates parallel fifths (♭^6–♭^3 → ^5–^2), so classical voice leading interpolates Cadential I6/4 before V7!';
    pedalSteelBridge =
      'On E9, depress pedals/levers for Ger+6 grip, release single lever cleanly into tonic 6/4, then drop cleanly to V7 and I.';
    chords = [
      { B: -16, T: -9, A: 0, S: 6, fig: '6/5/#', rn: 'Ger+6' },
      { B: -17, T: -8, A: 0, S: 7, fig: '6/4', rn: 'I6/4' },
      { B: -17, T: -10, A: -1, S: 5, fig: '7', rn: 'V7' },
      { B: -12, T: -8, A: 0, S: 4, fig: '', rn: 'I' }
    ];
  } else {
    title = `Neapolitan Sixth (♭II6 → V7 → I in ${keyCenter})`;
    explanation =
      '♭II6 puts pre-dominant ^4 in the bass (doubled) while chromatic ♭^2 in Soprano plunges by diminished third (♭^2 → ^7) directly into V7’s leading tone.';
    pedalSteelBridge =
      'Slide bar up 1 fret above tonic with A+B engaged for dramatic Neapolitan color, then slide back onto dominant turnaround.';
    chords = [
      { B: -7, T: -7, A: 1, S: 8, fig: 'b6', rn: '♭II6' },
      { B: -5, T: -1, A: 2, S: 5, fig: '7', rn: 'V7' },
      { B: -12, T: 0, A: 4, S: 4, fig: '', rn: 'I' }
    ];
  }

  const voices: SatbScore['voices'] = { S: [], A: [], T: [], B: [] };
  const annotations: AnalyticalBeatAnnotation[] = [];

  chords.forEach((c, idx) => {
    const tick = idx * TICKS_PER_QUARTER;
    const mk = (v: string, off: number): VoiceEvent => ({
      id: `chr_${kind}_${v}_${idx}`,
      startTick: tick,
      durationTicks: TICKS_PER_QUARTER,
      pitch: spellMidiInKey(tonicMidi + off, ks)
    });
    voices.B.push(mk('B', c.B));
    voices.T.push(mk('T', c.T));
    voices.A.push(mk('A', c.A));
    voices.S.push(mk('S', c.S));
    annotations.push({
      tick,
      romanNumeral: c.rn,
      figuredBass: c.fig ? parseFiguredBassString(c.fig) : undefined
    });
  });

  const score = createEmptySatbScore({
    id: `aug6_${kind}_${keyCenter}`,
    title,
    keySignature: ks,
    timeSignature: { numerator: 4, denominator: 4 },
    measureCount: 1,
    tempoBpm: 72,
    ruleProfile: 'strict_chorale',
    voices,
    annotations
  });

  return { kind, title, explanation, pedalSteelBridge, score };
}

export interface EnharmonicPivotDemo {
  kind: 'ger6_to_v7' | 'dim7_4way';
  title: string;
  pivotChordName: string;
  sourceKey: string;
  targetKey: string;
  explanation: string;
  pedalSteelBridge: string;
  score: SatbScore;
}

export function buildEnharmonicPivotDemo(
  keyCenter: string,
  kind: 'ger6_to_v7' | 'dim7_4way'
): EnharmonicPivotDemo {
  const { tonicMidi, ks } = getKeyTonic(keyCenter, 'major', 60);
  const b2Pitch = formatSpelledPitch(spellMidiInKey(tonicMidi + 1, ks), 'ascii', false);
  const b6Pitch = formatSpelledPitch(spellMidiInKey(tonicMidi + 8, ks), 'ascii', false);
  const maj3Target = formatSpelledPitch(spellMidiInKey(tonicMidi + 4, ks), 'ascii', false);

  const voices: SatbScore['voices'] = { S: [], A: [], T: [], B: [] };
  const annotations: AnalyticalBeatAnnotation[] = [];

  if (kind === 'ger6_to_v7') {
    const seq = [
      { B: -12, T: -8, A: 0, S: 4, rn: 'I' },              // Tonic
      { B: -16, T: -9, A: 0, S: 6, rn: 'Ger+6 ≡ V7/♭II' }, // Ab7 / Ab-C-Eb-F#(=Gb)
      { B: -11, T: -7, A: 1, S: 5, rn: 'I(♭II)' },          // Modulated half-step up!
      { B: -11, T: -7, A: 1, S: 5, rn: 'I(♭II)' }
    ];
    seq.forEach((c, idx) => {
      const tick = idx * TICKS_PER_QUARTER;
      (['B', 'T', 'A', 'S'] as const).forEach(v => {
        voices[v].push({
          id: `piv_g6_${v}_${idx}`,
          startTick: tick,
          durationTicks: TICKS_PER_QUARTER,
          pitch: spellMidiInKey(tonicMidi + c[v], ks)
        });
      });
      annotations.push({ tick, romanNumeral: c.rn });
    });

    return {
      kind,
      title: `Enharmonic Pivot: Ger+6 in ${keyCenter} ≡ V7 in ${b2Pitch}`,
      pivotChordName: `${b6Pitch}7 / Ger+6`,
      sourceKey: keyCenter,
      targetKey: b2Pitch,
      explanation: `In ${keyCenter}, Ger+6 (${b6Pitch}–${keyCenter}–♭3–♯4) sounds identical to a dominant 7th chord on ${b6Pitch}. Re-spelling ♯^4 as ♭^7 resolves directly to ${b2Pitch} Major!`,
      pedalSteelBridge: `Hold stationary ${b6Pitch}7 pocket grip (1 fret up / dominant levers) and resolve downward half-step into ${b2Pitch} tonic.`,
      score: createEmptySatbScore({
        id: `enh_ger6_${keyCenter}`,
        title: `Ger+6 ≡ V7 Pivot (${keyCenter} → ${b2Pitch})`,
        keySignature: ks,
        measureCount: 1,
        tempoBpm: 76,
        ruleProfile: 'strict_chorale',
        voices,
        annotations
      })
    };
  }

  // Symmetrical dim7 pivot (B-D-F-Ab -> C or Eb or F# or A; here resolving to ^3 mediant)
  const seq = [
    { B: -12, T: -8, A: 0, S: 4, rn: 'I' },
    { B: -13, T: -10, A: -7, S: 2, rn: 'vii°7 ≡ vii°7/III' },
    { B: -8, T: -4, A: -1, S: 4, rn: 'III' },
    { B: -8, T: -4, A: -1, S: 4, rn: 'III' }
  ];
  seq.forEach((c, idx) => {
    const tick = idx * TICKS_PER_QUARTER;
    (['B', 'T', 'A', 'S'] as const).forEach(v => {
      voices[v].push({
        id: `piv_d7_${v}_${idx}`,
        startTick: tick,
        durationTicks: TICKS_PER_QUARTER,
        pitch: spellMidiInKey(tonicMidi + c[v], ks)
      });
    });
    annotations.push({ tick, romanNumeral: c.rn });
  });

  return {
    kind,
    title: `Symmetrical °7 4-Way Pivot (${keyCenter} → ${maj3Target})`,
    pivotChordName: '°7 Symmetrical Bridge',
    sourceKey: keyCenter,
    targetKey: maj3Target,
    explanation:
      'Because any diminished-7th divides the octave into equal minor thirds, shifting just ONE voice by half step yields 4 distinct dominant-7th chords (modulating across minor-3rd axes or bright chromatic mediants).',
    pedalSteelBridge:
      'Every 3 frets reproduces the identical °7 grip—drop any single string by 1 half step to aim toward any of 4 remote keys.',
    score: createEmptySatbScore({
      id: `enh_dim7_${keyCenter}`,
      title: `Symmetrical °7 Pivot (${keyCenter} → ${maj3Target})`,
      keySignature: ks,
      measureCount: 1,
      tempoBpm: 76,
      ruleProfile: 'strict_chorale',
      voices,
      annotations
    })
  };
}

// ----------------------------------------------------------------------------
// 2. SCHOENBERG CHART OF THE REGIONS (14 HARMONIC REGIONS)
// ----------------------------------------------------------------------------

export type SchoenbergDistanceClass =
  | 'direct_close'
  | 'indirect_close'
  | 'indirect'
  | 'indirect_remote'
  | 'distant';

export interface SchoenbergRegionNode {
  symbol: string;
  label: string;
  targetKey: string;
  mode: 'major' | 'minor';
  semitoneOffset: number;
  distanceClass: SchoenbergDistanceClass;
  commonTonesWithTonic: number;
  pedalSteelCue: string;
}

export function computeSchoenbergRegionMap(tonicKey: string): SchoenbergRegionNode[] {
  const { tonicMidi, ks } = getKeyTonic(tonicKey, 'major', 60);
  const nameAt = (off: number) =>
    formatSpelledPitch(spellMidiInKey(tonicMidi + off, ks), 'ascii', false);

  const specs: Array<{
    symbol: string;
    label: string;
    off: number;
    mode: 'major' | 'minor';
    distanceClass: SchoenbergDistanceClass;
    commonTones: number;
    cue: string;
  }> = [
    { symbol: 'T', label: 'Tonic Center', off: 0, mode: 'major', distanceClass: 'direct_close', commonTones: 3, cue: 'Home pocket (0 pedals or A+B).' },
    { symbol: 'D', label: 'Dominant', off: 7, mode: 'major', distanceClass: 'direct_close', commonTones: 1, cue: 'Open +7 frets or A+B +2 frets.' },
    { symbol: 'SD', label: 'Subdominant', off: 5, mode: 'major', distanceClass: 'direct_close', commonTones: 1, cue: 'A+B pedals down right at home fret!' },
    { symbol: 'sm', label: 'Submediant Minor (Rel.)', off: 9, mode: 'minor', distanceClass: 'direct_close', commonTones: 2, cue: 'A-pedal alone at home fret.' },
    { symbol: 'm', label: 'Mediant Minor', off: 4, mode: 'minor', distanceClass: 'direct_close', commonTones: 2, cue: '4 frets up or B-lower + lever.' },
    { symbol: 't', label: 'Tonic Minor (Parallel)', off: 0, mode: 'minor', distanceClass: 'indirect_close', commonTones: 2, cue: 'Engage E→Eb lever at tonic fret.' },
    { symbol: 'sd', label: 'Subdominant Minor', off: 5, mode: 'minor', distanceClass: 'indirect_close', commonTones: 1, cue: 'Dark iv emotional shift via A-pedal + E→Eb.' },
    { symbol: 'v', label: 'Dominant Minor', off: 7, mode: 'minor', distanceClass: 'indirect_close', commonTones: 0, cue: 'Modal dominant minor blend.' },
    { symbol: 'SM', label: 'Submediant Major', off: 9, mode: 'major', distanceClass: 'indirect', commonTones: 1, cue: 'Bright V/ii region (A+B @ -3 frets).' },
    { symbol: 'M', label: 'Mediant Major', off: 4, mode: 'major', distanceClass: 'indirect', commonTones: 1, cue: 'V/vi bright mediant arrival.' },
    { symbol: '♭SM', label: 'Flat Submediant (♭VI)', off: 8, mode: 'major', distanceClass: 'indirect_remote', commonTones: 1, cue: 'Cinematic pedal shift (-4 frets or Ger+6 pivot).' },
    { symbol: '♭M', label: 'Flat Mediant (♭III)', off: 3, mode: 'major', distanceClass: 'indirect_remote', commonTones: 1, cue: '+3 frets chromatic mediant.' },
    { symbol: 'Np', label: 'Neapolitan Region (♭II)', off: 1, mode: 'major', distanceClass: 'distant', commonTones: 0, cue: '+1 fret above tonic via Ger+6 ≡ V7/♭II.' },
    { symbol: '♯IV', label: 'Tritone Antipode (♯IV)', off: 6, mode: 'major', distanceClass: 'distant', commonTones: 0, cue: '+6 frets maximum harmonic distance.' }
  ];

  return specs.map(s => ({
    symbol: s.symbol,
    label: s.label,
    targetKey: `${nameAt(s.off)}${s.mode === 'minor' ? 'm' : ''}`,
    mode: s.mode,
    semitoneOffset: s.off,
    distanceClass: s.distanceClass,
    commonTonesWithTonic: s.commonTones,
    pedalSteelCue: s.cue
  }));
}

// ----------------------------------------------------------------------------
// 3. THEO 302 — CAPLIN CLASSICAL FORM & BELKIN PSYCHOLOGICAL INTENSITY CURVE
// ----------------------------------------------------------------------------

export type CaplinArchetypeId =
  | 'sentence'
  | 'period'
  | 'hybrid_cbi_cont'
  | 'sonata_exposition'
  | 'five_part_rondo';

export interface BelkinTensionPoint {
  bar: number;
  intensity: number; // 0..100
  label: string;
}

export interface CaplinFormArchetype {
  id: CaplinArchetypeId;
  title: string;
  totalBars: number;
  sections: Array<{
    label: string;
    startBar: number;
    endBar: number;
    formalFunction: string;
    cadence?: string;
  }>;
  tensionPoints: BelkinTensionPoint[];
  pedalSteelArrangingTip: string;
}

export const CAPLIN_FORM_ARCHETYPES: CaplinFormArchetype[] = [
  {
    id: 'sentence',
    title: '8-Bar Sentence (Presentation + Continuation/Cadential)',
    totalBars: 8,
    sections: [
      { label: 'Basic Idea (b.i.)', startBar: 1, endBar: 2, formalFunction: 'Presentation' },
      { label: 'Varied Repetition', startBar: 3, endBar: 4, formalFunction: 'Presentation' },
      { label: 'Fragmentation (1m+1m)', startBar: 5, endBar: 6, formalFunction: 'Continuation' },
      { label: 'Cadential Idea → PAC', startBar: 7, endBar: 8, formalFunction: 'Cadential', cadence: 'PAC' }
    ],
    tensionPoints: [
      { bar: 1, intensity: 30, label: 'Tonic b.i.' },
      { bar: 3, intensity: 45, label: 'Repetition' },
      { bar: 5, intensity: 72, label: 'Frag. Acceleration' },
      { bar: 7, intensity: 88, label: 'Dominant Climax' },
      { bar: 8, intensity: 20, label: 'PAC Release' }
    ],
    pedalSteelArrangingTip:
      'Keep sparse 2-voice grips in bars 1–4, then add harmonic density & volume swell in fragmentation bars 5–7.'
  },
  {
    id: 'period',
    title: '8-Bar Antecedent–Consequent Period',
    totalBars: 8,
    sections: [
      { label: 'Antecedent (b.i. + c.i.)', startBar: 1, endBar: 4, formalFunction: 'Antecedent', cadence: 'HC' },
      { label: 'Consequent (b.i. + c.i.)', startBar: 5, endBar: 8, formalFunction: 'Consequent', cadence: 'PAC' }
    ],
    tensionPoints: [
      { bar: 1, intensity: 35, label: 'Antecedent Opening' },
      { bar: 4, intensity: 65, label: 'Half Cadence Suspension' },
      { bar: 5, intensity: 45, label: 'Consequent Return' },
      { bar: 7, intensity: 82, label: 'Pre-Cadential Surge' },
      { bar: 8, intensity: 15, label: 'Final PAC' }
    ],
    pedalSteelArrangingTip:
      'Leave bar 4 breathing on an open Half Cadence (HC) so the consequent’s return at bar 5 feels inevitable.'
  },
  {
    id: 'hybrid_cbi_cont',
    title: 'Hybrid Type 3 (Compound Basic Idea + Continuation)',
    totalBars: 8,
    sections: [
      { label: 'Compound Basic Idea (4m)', startBar: 1, endBar: 4, formalFunction: 'Presentation/Non-Cadential' },
      { label: 'Continuation → Cadence', startBar: 5, endBar: 8, formalFunction: 'Continuation', cadence: 'PAC' }
    ],
    tensionPoints: [
      { bar: 1, intensity: 32, label: 'C.B.I. Gesture' },
      { bar: 4, intensity: 52, label: 'No Cadence Break' },
      { bar: 6, intensity: 84, label: 'Harmonic Acceleration' },
      { bar: 8, intensity: 18, label: 'PAC Landing' }
    ],
    pedalSteelArrangingTip:
      'Avoid pausing at bar 4—connect bar 4 straight into bar 5 via active guide-tone pickup line.'
  },
  {
    id: 'sonata_exposition',
    title: 'Sonata Exposition Syntax (MT → TR → ST → C)',
    totalBars: 24,
    sections: [
      { label: 'Main Theme (Home Key)', startBar: 1, endBar: 6, formalFunction: 'MT (I)', cadence: 'PAC' },
      { label: 'Transition (Modulating)', startBar: 7, endBar: 12, formalFunction: 'TR → MC', cadence: 'HC/V' },
      { label: 'Subordinate Theme (New Key)', startBar: 13, endBar: 20, formalFunction: 'ST (V)', cadence: 'EEC' },
      { label: 'Closing Zone (Codettas)', startBar: 21, endBar: 24, formalFunction: 'Closing', cadence: 'PAC' }
    ],
    tensionPoints: [
      { bar: 1, intensity: 40, label: 'Main Theme' },
      { bar: 10, intensity: 85, label: 'Transition Drive' },
      { bar: 12, intensity: 60, label: 'Medial Caesura Gap' },
      { bar: 18, intensity: 92, label: 'EEC Climax' },
      { bar: 24, intensity: 25, label: 'Closing Release' }
    ],
    pedalSteelArrangingTip:
      'Contrast upper-neck E9 clarity for Main Theme vs. lush C6/knee-lever warmth in the Subordinate Theme.'
  },
  {
    id: 'five_part_rondo',
    title: 'Five-Part Rondo (A–B–A–C–A)',
    totalBars: 40,
    sections: [
      { label: 'Refrain A1', startBar: 1, endBar: 8, formalFunction: 'Tonic Refrain', cadence: 'PAC' },
      { label: 'Couplet B (Dominant/Rel.)', startBar: 9, endBar: 16, formalFunction: 'Subordinate Contrast' },
      { label: 'Refrain A2', startBar: 17, endBar: 24, formalFunction: 'Refrain Return', cadence: 'PAC' },
      { label: 'Couplet C (Interior Storm)', startBar: 25, endBar: 32, formalFunction: 'Development/Subdominant' },
      { label: 'Final Refrain A3', startBar: 33, endBar: 40, formalFunction: 'Home Synthesis', cadence: 'PAC' }
    ],
    tensionPoints: [
      { bar: 1, intensity: 45, label: 'A1 Hook' },
      { bar: 13, intensity: 70, label: 'Couplet B Lift' },
      { bar: 20, intensity: 50, label: 'A2 Refrain' },
      { bar: 29, intensity: 95, label: 'Couplet C Peak' },
      { bar: 40, intensity: 22, label: 'A3 Final Resolution' }
    ],
    pedalSteelArrangingTip:
      'Belkin’s memory principle: treat Couplet C as the single overarching emotional peak before A3 brings final closure.'
  }
];

export function evaluateBelkinCurveBalance(points: BelkinTensionPoint[]): {
  peakBar: number;
  peakIntensity: number;
  dynamicRange: number;
  hasResolutionTaper: boolean;
  verdict: string;
} {
  if (points.length === 0) {
    return {
      peakBar: 1,
      peakIntensity: 0,
      dynamicRange: 0,
      hasResolutionTaper: false,
      verdict: 'Add tension markers to analyze musical pacing.'
    };
  }
  let peak = points[0];
  let minVal = points[0].intensity;
  for (const p of points) {
    if (p.intensity > peak.intensity) peak = p;
    if (p.intensity < minVal) minVal = p.intensity;
  }
  const last = points[points.length - 1];
  const dynamicRange = peak.intensity - minVal;
  const hasResolutionTaper = last.intensity < peak.intensity && last.bar >= peak.bar;
  const verdict =
    dynamicRange >= 45 && hasResolutionTaper
      ? `Well-balanced Belkin curve: climax at bar ${peak.bar} (${peak.intensity}%) followed by clean structural release (${last.intensity}%).`
      : 'Consider widening dynamic contrast or adding a cadential release after peak tension.';

  return {
    peakBar: peak.bar,
    peakIntensity: peak.intensity,
    dynamicRange,
    hasResolutionTaper,
    verdict
  };
}

// ----------------------------------------------------------------------------
// 4. THEO 303 — MODAL GRAVITY, TRIAD PAIRS / SLONIMSKY & DOBBINS 2–5 HORNS
// ----------------------------------------------------------------------------

export type ModalGravityMode = 'dorian' | 'phrygian' | 'lydian' | 'mixolydian' | 'aeolian';

export function analyzeModalGravity(
  mode: ModalGravityMode,
  pitchClasses: number[],
  tonicPc: number
): {
  mode: ModalGravityMode;
  characteristicInterval: string;
  hasCharacteristicColor: boolean;
  gravityRisk: 'stable' | 'caution';
  feedback: string;
} {
  const relSet = new Set(pitchClasses.map(pc => (((pc - tonicPc) % 12) + 12) % 12));
  const specs: Record<ModalGravityMode, { charSemi: number; charLabel: string; avoidTritoneSemi?: number[] }> = {
    dorian: { charSemi: 9, charLabel: 'Natural 6th (^6)', avoidTritoneSemi: [5, 11] },
    phrygian: { charSemi: 1, charLabel: 'Flat 2nd (♭^2)' },
    lydian: { charSemi: 6, charLabel: 'Raised 4th (♯^4)' },
    mixolydian: { charSemi: 10, charLabel: 'Flat 7th (♭^7)', avoidTritoneSemi: [4, 10] },
    aeolian: { charSemi: 8, charLabel: 'Flat 6th (♭^6)' }
  };

  const spec = specs[mode];
  const hasCharacteristicColor = relSet.has(spec.charSemi);
  // Check relative major V7 tritone leak (in Dorian, relative major is ♭VII, tritone {^4, ^7} = rel {2, 8}? No, relative I of C Dorian is Bb Maj -> F7 tritone is A & Eb = {9, 3})
  const hasStrongParentTritone =
    mode === 'dorian' && relSet.has(9) && relSet.has(3) && !relSet.has(0);

  if (!hasCharacteristicColor) {
    return {
      mode,
      characteristicInterval: spec.charLabel,
      hasCharacteristicColor: false,
      gravityRisk: 'caution',
      feedback: `Missing ${spec.charLabel}: emphasize this characteristic tone so the ear hears ${mode} rather than plain minor/major.`
    };
  }
  if (hasStrongParentTritone) {
    return {
      mode,
      characteristicInterval: spec.charLabel,
      hasCharacteristicColor: true,
      gravityRisk: 'caution',
      feedback: `Parent-key tritone present without Tonic Anchor (^1): keep ${tonicPc} anchored in the bass so Dorian doesn't collapse toward relative Major.`
    };
  }
  return {
    mode,
    characteristicInterval: spec.charLabel,
    hasCharacteristicColor: true,
    gravityRisk: 'stable',
    feedback: `Clean ${mode} gravity! ${spec.charLabel} projects unmistakable modal color over steady tonic focus.`
  };
}

export type TriadPairKind =
  | 'lydian_I_II'
  | 'dorian_i_II'
  | 'mixolydian_I_bVII'
  | 'altered_bII_bVI'
  | 'slonimsky_tritone';

export function buildTriadPairAndPolychord(keyCenter: string, pairKind: TriadPairKind): {
  title: string;
  lowerTriadLabel: string;
  upperTriadLabel: string;
  lowerMidis: number[];
  upperMidis: number[];
  combinedPitches: SpelledPitch[];
  slonimskyNote: string;
  pedalSteelGripMap: string;
} {
  const { tonicMidi, ks } = getKeyTonic(keyCenter, 'major', 48);
  const nameAt = (off: number) =>
    formatSpelledPitch(spellMidiInKey(tonicMidi + off, ks), 'ascii', false);

  const configs: Record<
    TriadPairKind,
    { title: string; low: number[]; high: number[]; lowLbl: string; highLbl: string; slon: string; steel: string }
  > = {
    lydian_I_II: {
      title: 'Lydian Polychord & Triad Pair (I | II)',
      low: [0, 4, 7],
      high: [14, 18, 21], // II Maj (9, #11, 13)
      lowLbl: `${nameAt(0)} Maj`,
      highLbl: `${nameAt(2)} Maj (9 · ♯11 · 13)`,
      slon: '6-note hexatonic Lydian grid eliminating the avoid 4th cleanly.',
      steel: 'Play I triad on strings 8-6-5 while gripping II triad on top strings 5-4-3 (+2 frets or pedals up).'
    },
    dorian_i_II: {
      title: 'Dorian Modern Pair (i | II)',
      low: [0, 3, 7],
      high: [14, 18, 21],
      lowLbl: `${nameAt(0)} Min`,
      highLbl: `${nameAt(2)} Maj (9 · 13)`,
      slon: 'Balances minor 3rd stability with bright natural-6th tension.',
      steel: 'Lower E→Eb on lower strings while holding natural-6th chime on high strings.'
    },
    mixolydian_I_bVII: {
      title: 'Mixolydian Gospel/Fusion Pair (I | ♭VII)',
      low: [0, 4, 7],
      high: [10, 14, 17],
      lowLbl: `${nameAt(0)} Maj`,
      highLbl: `${nameAt(10)} Maj (♭7 · 9 · 11)`,
      slon: 'Classic pedal-point sus11 chord color over rock/fusion vamps.',
      steel: 'Drop bar 2 frets for ♭VII over stationary open root bass.'
    },
    altered_bII_bVI: {
      title: 'Altered Dominant Polychord (♭II | ♭VI)',
      low: [1, 5, 8],
      high: [20, 24, 27],
      lowLbl: `${nameAt(1)} Maj`,
      highLbl: `${nameAt(8)} Maj (♯5 · ♯9 · ♭9)`,
      slon: 'Delivers upper-structure dominant 7alt tension over tritone sub root.',
      steel: 'Grip chromatic polychords on C6 strings 6-4-3 + 2-1.'
    },
    slonimsky_tritone: {
      title: 'Slonimsky #1 Symmetrical Tritone Division + Infrapolation',
      low: [0, 6, 12],
      high: [13, 19, 24],
      lowLbl: `${nameAt(0)}–${nameAt(6)} Axis`,
      highLbl: 'Symmetrical Mirror Cell',
      slon: 'Divides the octave into equal tritones (6+6) with chromatic semitone infrapolation.',
      steel: 'Hop 6 frets cleanly along the neck using identical grip geometry.'
    }
  };

  const cfg = configs[pairKind];
  const lowerMidis = cfg.low.map(o => tonicMidi + o);
  const upperMidis = cfg.high.map(o => tonicMidi + o);
  const combinedPitches = [...lowerMidis, ...upperMidis].map(m => spellMidiInKey(m, ks));

  return {
    title: cfg.title,
    lowerTriadLabel: cfg.lowLbl,
    upperTriadLabel: cfg.highLbl,
    lowerMidis,
    upperMidis,
    combinedPitches,
    slonimskyNote: cfg.slon,
    pedalSteelGripMap: cfg.steel
  };
}

export interface DobbinsHornPart {
  instrument: string;
  pitch: SpelledPitch;
  midi: number;
  chordDegree: string;
}

export function buildDobbinsHornVoicing(
  keyCenter: string,
  chordQuality: 'maj9' | 'm11' | '13' | '7alt',
  hornCount: 2 | 3 | 4 | 5
): {
  chordName: string;
  hornCount: number;
  parts: DobbinsHornPart[];
  lowIntervalClean: boolean;
  arrangingNote: string;
  c6SteelMapping: string;
} {
  const { tonicMidi, ks } = getKeyTonic(keyCenter, 'major', 60);

  // Ordered Top-Down (Lead Trumpet down to Trombone/Bari) keeping crisp middle guide tones
  const templates: Record<
    'maj9' | 'm11' | '13' | '7alt',
    Array<{ instrument: string; off: number; deg: string }>
  > = {
    maj9: [
      { instrument: 'Lead Trumpet', off: 14, deg: '9' },
      { instrument: 'Alto Sax', off: 11, deg: '7' },
      { instrument: 'Tenor Sax', off: 7, deg: '5' },
      { instrument: 'Trombone', off: 4, deg: '3' },
      { instrument: 'Bari Sax', off: 0, deg: '1' }
    ],
    m11: [
      { instrument: 'Lead Trumpet', off: 17, deg: '11' },
      { instrument: 'Alto Sax', off: 14, deg: '9' },
      { instrument: 'Tenor Sax', off: 10, deg: '♭7' },
      { instrument: 'Trombone', off: 3, deg: '♭3' },
      { instrument: 'Bari Sax', off: 0, deg: '1' }
    ],
    '13': [
      { instrument: 'Lead Trumpet', off: 21, deg: '13' },
      { instrument: 'Alto Sax', off: 14, deg: '9' },
      { instrument: 'Tenor Sax', off: 10, deg: '♭7' },
      { instrument: 'Trombone', off: 4, deg: '3' },
      { instrument: 'Bari Sax', off: 0, deg: '1' }
    ],
    '7alt': [
      { instrument: 'Lead Trumpet', off: 15, deg: '♯9' },
      { instrument: 'Alto Sax', off: 13, deg: '♭9' },
      { instrument: 'Tenor Sax', off: 10, deg: '♭7' },
      { instrument: 'Trombone', off: 4, deg: '3' },
      { instrument: 'Bari Sax', off: -4, deg: '♭13 (low)' }
    ]
  };

  const chosen = templates[chordQuality].slice(0, hornCount);
  const parts: DobbinsHornPart[] = chosen.map(item => {
    const midi = tonicMidi + item.off;
    return {
      instrument: item.instrument,
      pitch: spellMidiInKey(midi, ks),
      midi,
      chordDegree: item.deg
    };
  });

  // Low-interval clarity check (no close semitone/whole-tone mud below E3=52)
  let lowIntervalClean = true;
  for (let i = 1; i < parts.length; i++) {
    const lower = parts[i].midi;
    const interval = Math.abs(parts[i - 1].midi - lower);
    if (lower < 52 && interval <= 2) {
      lowIntervalClean = false;
    }
  }

  return {
    chordName: `${keyCenter}${chordQuality}`,
    hornCount,
    parts,
    lowIntervalClean,
    arrangingNote:
      'Bill Dobbins linear hierarchy: guide tones (3rd & 7th) anchor Trombone/Tenor mid-register while Trumpet & Alto shine on 9/11/13 color.',
    c6SteelMapping: `Assign top ${Math.min(hornCount, 4)} horn lines directly onto C6 strings 1–5; bass plays open lower root.`
  };
}

// ----------------------------------------------------------------------------
// 5. AURL 301–302 — DROP-IN FORM RECOVERY & BERGONZI VOL. 4 ODD GROUPINGS
// ----------------------------------------------------------------------------

export type DropInFormId = '12_bar_blues' | '32_bar_aaba_rhythm' | '16_bar_minor_vamp';

export interface DropInBarEvent {
  bar: number;
  roman: string;
  chordSymbol: string;
  midis: number[];
  isMuted: boolean;
}

export function buildDropInBlackoutSchedule(
  formId: DropInFormId,
  keyCenter: string,
  blackoutStartBar: number,
  blackoutLengthBars: number
): {
  formTitle: string;
  totalBars: number;
  bars: DropInBarEvent[];
  reEntryBar: number;
  reEntryChordSymbol: string;
  reEntryGuideTones: string[];
} {
  const { tonicMidi, ks } = getKeyTonic(keyCenter, 'major', 48);
  const nameAt = (off: number) =>
    formatSpelledPitch(spellMidiInKey(tonicMidi + off, ks), 'ascii', false);

  const chordsDefs: Record<
    DropInFormId,
    { title: string; seq: Array<{ rn: string; off: number; q: string; ivs: number[] }> }
  > = {
    '12_bar_blues': {
      title: '12-Bar Blues Form',
      seq: [
        { rn: 'I7', off: 0, q: '7', ivs: [0, 4, 7, 10] },
        { rn: 'IV7', off: 5, q: '7', ivs: [0, 4, 7, 10] },
        { rn: 'I7', off: 0, q: '7', ivs: [0, 4, 7, 10] },
        { rn: 'I7', off: 0, q: '7', ivs: [0, 4, 7, 10] },
        { rn: 'IV7', off: 5, q: '7', ivs: [0, 4, 7, 10] },
        { rn: 'IV7', off: 5, q: '7', ivs: [0, 4, 7, 10] },
        { rn: 'I7', off: 0, q: '7', ivs: [0, 4, 7, 10] },
        { rn: 'VI7', off: 9, q: '7', ivs: [0, 4, 7, 10] },
        { rn: 'ii7', off: 2, q: 'm7', ivs: [0, 3, 7, 10] },
        { rn: 'V7', off: 7, q: '7', ivs: [0, 4, 7, 10] },
        { rn: 'I7', off: 0, q: '7', ivs: [0, 4, 7, 10] },
        { rn: 'V7', off: 7, q: '7', ivs: [0, 4, 7, 10] }
      ]
    },
    '32_bar_aaba_rhythm': {
      title: '16-Bar Rhythm Bridge Showcase (A2 → B → A3)',
      seq: [
        { rn: 'IMaj7', off: 0, q: 'Maj7', ivs: [0, 4, 7, 11] },
        { rn: 'vi7', off: 9, q: 'm7', ivs: [0, 3, 7, 10] },
        { rn: 'ii7', off: 2, q: 'm7', ivs: [0, 3, 7, 10] },
        { rn: 'V7', off: 7, q: '7', ivs: [0, 4, 7, 10] },
        { rn: 'iii7', off: 4, q: 'm7', ivs: [0, 3, 7, 10] },
        { rn: 'VI7', off: 9, q: '7', ivs: [0, 4, 7, 10] },
        { rn: 'ii7', off: 2, q: 'm7', ivs: [0, 3, 7, 10] },
        { rn: 'V7', off: 7, q: '7', ivs: [0, 4, 7, 10] },
        // B Section (Bridge)
        { rn: 'III7', off: 4, q: '7', ivs: [0, 4, 7, 10] },
        { rn: 'III7', off: 4, q: '7', ivs: [0, 4, 7, 10] },
        { rn: 'VI7', off: 9, q: '7', ivs: [0, 4, 7, 10] },
        { rn: 'VI7', off: 9, q: '7', ivs: [0, 4, 7, 10] },
        { rn: 'II7', off: 2, q: '7', ivs: [0, 4, 7, 10] },
        { rn: 'II7', off: 2, q: '7', ivs: [0, 4, 7, 10] },
        { rn: 'V7', off: 7, q: '7', ivs: [0, 4, 7, 10] },
        { rn: 'V7', off: 7, q: '7', ivs: [0, 4, 7, 10] }
      ]
    },
    '16_bar_minor_vamp': {
      title: '16-Bar Dorian Minor Form',
      seq: Array.from({ length: 16 }, (_, i) =>
        i >= 8 && i < 12
          ? { rn: '♭VIMaj7', off: 8, q: 'Maj7', ivs: [0, 4, 7, 11] }
          : i === 14 || i === 15
          ? { rn: 'V7alt', off: 7, q: '7alt', ivs: [0, 4, 10, 15] }
          : { rn: 'i7', off: 0, q: 'm7', ivs: [0, 3, 7, 10] }
      )
    }
  };

  const def = chordsDefs[formId];
  const totalBars = def.seq.length;
  const startMute = Math.max(2, Math.min(totalBars - 1, blackoutStartBar));
  const endMuteExclusive = Math.min(totalBars + 1, startMute + Math.max(1, blackoutLengthBars));

  const bars: DropInBarEvent[] = def.seq.map((item, idx) => {
    const bar = idx + 1;
    const isMuted = bar >= startMute && bar < endMuteExclusive;
    const chordSymbol = `${nameAt(item.off)}${item.q}`;
    return {
      bar,
      roman: item.rn,
      chordSymbol,
      midis: item.ivs.map(iv => tonicMidi + item.off + iv),
      isMuted
    };
  });

  const reEntryBar = Math.min(totalBars, endMuteExclusive);
  const targetObj = bars[reEntryBar - 1] || bars[0];
  const thirdAndSeventh = [targetObj.midis[1], targetObj.midis[3]]
    .filter((m): m is number => typeof m === 'number')
    .map(m => formatSpelledPitch(spellMidiInKey(m, ks), 'unicode', false));

  return {
    formTitle: def.title,
    totalBars,
    bars,
    reEntryBar,
    reEntryChordSymbol: `${targetObj.chordSymbol} (${targetObj.roman})`,
    reEntryGuideTones: thirdAndSeventh
  };
}

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

/**
 * Bergonzi Vol. 4 ("Melodic Rhythms") odd-grouping overlay across 4/4 eighth-note subdivisions.
 */
export function buildBergonziOddGrouping(
  grouping: 3 | 5 | 7,
  totalSubdivisions = 16
): {
  grouping: 3 | 5 | 7;
  accentIndices: number[];
  barlineCrossings: number;
  resolutionCycleSubdivisions: number;
  pedalSteelCue: string;
} {
  const accentIndices: number[] = [];
  for (let i = 0; i < totalSubdivisions; i += grouping) {
    accentIndices.push(i);
  }
  const barlineCrossings = accentIndices.filter(idx => idx > 0 && idx % 8 !== 0).length;
  const resolutionCycleSubdivisions = (grouping * 8) / gcd(grouping, 8);

  return {
    grouping,
    accentIndices,
    barlineCrossings,
    resolutionCycleSubdivisions,
    pedalSteelCue: `Accent every ${grouping} eighth-notes across steady 4/4 pulse (resolves back onto Beat 1 every ${resolutionCycleSubdivisions / 8} bars).`
  };
}
