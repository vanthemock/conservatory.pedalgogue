// ============================================================================
// PEDALGOGUE CONSERVATORY — NEO-RIEMANNIAN TONNETZ, SPECTRAL/MICROTONAL,
// KREBS METRIC DISSONANCE, GLOBAL SYSTEMS & COMPARATIVE LENSES (THEO 601–610)
// ============================================================================

export type TriadQuality = 'major' | 'minor';
export type PlrOp = 'P' | 'L' | 'R';

export interface TriadState {
  rootPc: number; // 0..11
  quality: TriadQuality;
}

const PC_LABELS = ['C', 'C♯/D♭', 'D', 'E♭', 'E', 'F', 'F♯/G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const PC_SHORT = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

function mod12(n: number): number {
  return ((Math.round(n) % 12) + 12) % 12;
}

export function getTriadPcs(triad: TriadState): [number, number, number] {
  const r = mod12(triad.rootPc);
  const third = triad.quality === 'major' ? mod12(r + 4) : mod12(r + 3);
  const fifth = mod12(r + 7);
  return [r, third, fifth];
}

export function formatTriadState(triad: TriadState): string {
  return `${PC_SHORT[mod12(triad.rootPc)]} ${triad.quality === 'major' ? 'Maj' : 'min'}`;
}

/**
 * Exact Neo-Riemannian PLR involution algebra over all 24 major/minor triads:
 * - P (Parallel): keeps 5th frame, flips 3rd by semitone (C Maj <-> C min)
 * - L (Leittonwechsel): keeps minor 3rd, shifts root/5th by semitone (C Maj <-> E min)
 * - R (Relative): keeps major 3rd, shifts remaining tone by whole step (C Maj <-> A min)
 */
export function applyPlrTransform(triad: TriadState, op: PlrOp): TriadState {
  const r = mod12(triad.rootPc);
  if (op === 'P') {
    return { rootPc: r, quality: triad.quality === 'major' ? 'minor' : 'major' };
  }
  if (op === 'L') {
    return triad.quality === 'major'
      ? { rootPc: mod12(r + 4), quality: 'minor' }
      : { rootPc: mod12(r + 8), quality: 'major' };
  }
  // R (Relative)
  return triad.quality === 'major'
    ? { rootPc: mod12(r + 9), quality: 'minor' }
    : { rootPc: mod12(r + 3), quality: 'major' };
}

function encodeTriad(t: TriadState): string {
  return `${mod12(t.rootPc)}_${t.quality}`;
}

export function describePlrPedalSteelMove(op: PlrOp, from: TriadState, to: TriadState): string {
  if (op === 'P') {
    return `${formatTriadState(from)} → ${formatTriadState(to)} (P): Toggle E→Eb or F-lever alone with stationary bar!`;
  }
  if (op === 'L') {
    return `${formatTriadState(from)} → ${formatTriadState(to)} (L): Half-step root drop via knee lever or 1-fret bar shift on top string.`;
  }
  return `${formatTriadState(from)} → ${formatTriadState(to)} (R): Press/release the A-pedal alone (whole-step 5th↔6th transform)!`;
}

/**
 * BFS shortest-path finder across the 24-triad Neo-Riemannian PLR Tonnetz graph.
 */
export function findShortestPlrPath(
  start: TriadState,
  target: TriadState
): {
  ops: PlrOp[];
  states: TriadState[];
  pedalSteelMoves: string[];
} {
  const startKey = encodeTriad(start);
  const targetKey = encodeTriad(target);
  if (startKey === targetKey) {
    return { ops: [], states: [start], pedalSteelMoves: ['Already at target triad.'] };
  }

  const queue: Array<{ state: TriadState; ops: PlrOp[]; states: TriadState[] }> = [
    { state: start, ops: [], states: [start] }
  ];
  const visited = new Set<string>([startKey]);
  const allOps: PlrOp[] = ['P', 'L', 'R'];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    for (const op of allOps) {
      const next = applyPlrTransform(cur.state, op);
      const key = encodeTriad(next);
      if (visited.has(key)) continue;
      visited.add(key);

      const nextOps = [...cur.ops, op];
      const nextStates = [...cur.states, next];
      if (key === targetKey) {
        const pedalSteelMoves = nextOps.map((o, idx) =>
          describePlrPedalSteelMove(o, nextStates[idx], nextStates[idx + 1])
        );
        return { ops: nextOps, states: nextStates, pedalSteelMoves };
      }
      queue.push({ state: next, ops: nextOps, states: nextStates });
    }
  }

  return { ops: [], states: [start], pedalSteelMoves: [] };
}

/**
 * Generates Cohn's 6-triad maximally smooth Hexatonic Cycle (P-L-P-L-P-L).
 */
export function buildHexatonicCycle(startRootPc: number): TriadState[] {
  const seq: TriadState[] = [{ rootPc: mod12(startRootPc), quality: 'major' }];
  const pattern: PlrOp[] = ['P', 'L', 'P', 'L', 'P'];
  for (const op of pattern) {
    seq.push(applyPlrTransform(seq[seq.length - 1], op));
  }
  return seq;
}

/**
 * David Lewin Generalized Interval System (GIS) interval: int(s, t) mod M.
 */
export function computeLewinGisInterval(from: number, to: number, modulus = 12): number {
  const m = Math.max(1, modulus);
  return (((to - from) % m) + m) % m;
}

// ----------------------------------------------------------------------------
// SPECTRAL HARMONY, MICROTONALITY (24-TET), KREBS DISSONANCE & GLOBAL SYSTEMS
// ----------------------------------------------------------------------------

export function computeMicrotonalFrequencyHz(
  midi: number,
  centsOffset = 0,
  a4Hz = 440
): number {
  const totalSemis = midi - 69 + centsOffset / 100;
  return Math.round(a4Hz * Math.pow(2, totalSemis / 12) * 100) / 100;
}

export interface GlobalMicrotonalSystem {
  id: string;
  title: string;
  cultureOrDomain: string;
  stepsWithCents: Array<{ label: string; semitonesFromTonic: number; centsOffset: number }>;
  pedalSteelDemonstration: string;
}

export const GLOBAL_AND_MICROTONAL_SYSTEMS: GlobalMicrotonalSystem[] = [
  {
    id: 'spectral_overtone',
    title: 'Spectral Acoustic Series (Partials 4–11 · Blue 7th -31¢, 11th -49¢)',
    cultureOrDomain: 'French Spectralism (Grisey / Murail) & Just Steel Chords',
    stepsWithCents: [
      { label: 'P4 (1)', semitonesFromTonic: 0, centsOffset: 0 },
      { label: 'P5 (3)', semitonesFromTonic: 4, centsOffset: -14 },
      { label: 'P6 (5)', semitonesFromTonic: 7, centsOffset: 2 },
      { label: 'P7 (♭7)', semitonesFromTonic: 10, centsOffset: -31 },
      { label: 'P9 (9)', semitonesFromTonic: 14, centsOffset: 4 },
      { label: 'P11 (♯11)', semitonesFromTonic: 18, centsOffset: -49 }
    ],
    pedalSteelDemonstration:
      'Glide your bar slightly flat of fret markers (-31¢ 7th, -49¢ neutral ♯11) to play pure acoustic spectrum harmonies.'
  },
  {
    id: 'quarter_tone_24tet',
    title: '24-TET Quarter-Tone Chromatic Staircase (50¢ Steps)',
    cultureOrDomain: 'Modern Microtonal & Arabic Maqam Bayati Inflections',
    stepsWithCents: [
      { label: '0¢ (Root)', semitonesFromTonic: 0, centsOffset: 0 },
      { label: '+150¢ (Neutral 2nd)', semitonesFromTonic: 2, centsOffset: -50 },
      { label: '+350¢ (Neutral 3rd)', semitonesFromTonic: 4, centsOffset: -50 },
      { label: '+500¢ (P4)', semitonesFromTonic: 5, centsOffset: 0 },
      { label: '+700¢ (P5)', semitonesFromTonic: 7, centsOffset: 0 },
      { label: '+850¢ (Neutral 6th)', semitonesFromTonic: 9, centsOffset: -50 }
    ],
    pedalSteelDemonstration:
      'Half-way bar placement between frets unlocks exact quarter-tones unavailable on fixed-fret guitars.'
  },
  {
    id: 'raga_yaman',
    title: 'Hindustani Raga Yaman (Kalyan Thaat · Tivra Ma)',
    cultureOrDomain: 'North Indian Classical + Tintal (16-Beat) / Rupak (7-Beat)',
    stepsWithCents: [
      { label: 'Sa', semitonesFromTonic: 0, centsOffset: 0 },
      { label: 'Re', semitonesFromTonic: 2, centsOffset: 4 },
      { label: 'Ga', semitonesFromTonic: 4, centsOffset: -14 },
      { label: 'Ma♯ (Tivra)', semitonesFromTonic: 6, centsOffset: -10 },
      { label: 'Pa', semitonesFromTonic: 7, centsOffset: 2 },
      { label: 'Dha', semitonesFromTonic: 9, centsOffset: -16 },
      { label: 'Ni', semitonesFromTonic: 11, centsOffset: -12 }
    ],
    pedalSteelDemonstration:
      'Pedal steel is widely used in Indian classical slide traditions (Mohan Veena lineage): pull smoothly with bar slurs (*meend*) against Sa/Pa drone.'
  },
  {
    id: 'gamelan_pelog_slendro',
    title: 'Javanese Slendro (Equi-Pentatonic) & Pelog Approximation',
    cultureOrDomain: 'Indonesian Gamelan Stratified Heterophony',
    stepsWithCents: [
      { label: '1 (Barang)', semitonesFromTonic: 0, centsOffset: 0 },
      { label: '2 (Gulu)', semitonesFromTonic: 2, centsOffset: +40 },
      { label: '3 (Dada)', semitonesFromTonic: 5, centsOffset: -20 },
      { label: '5 (Lima)', semitonesFromTonic: 7, centsOffset: +20 },
      { label: '6 (Nem)', semitonesFromTonic: 10, centsOffset: -40 }
    ],
    pedalSteelDemonstration:
      'Simulates equidistant ~240¢ Slendro intervals using gentle microtonal bar positioning over shimmering metallic sustains.'
  },
  {
    id: 'west_african_timeline',
    title: 'West African 12/8 Standard Bell Timeline (2+2+1+2+2+2+1)',
    cultureOrDomain: 'Ewe / Afro-Cuban 6/8–12/8 Polyrhythmic Timeline',
    stepsWithCents: [
      { label: 'Attack 0 (1)', semitonesFromTonic: 0, centsOffset: 0 },
      { label: 'Attack 2', semitonesFromTonic: 7, centsOffset: 0 },
      { label: 'Attack 4', semitonesFromTonic: 4, centsOffset: 0 },
      { label: 'Attack 5', semitonesFromTonic: 5, centsOffset: 0 },
      { label: 'Attack 7', semitonesFromTonic: 7, centsOffset: 0 },
      { label: 'Attack 9', semitonesFromTonic: 10, centsOffset: 0 },
      { label: 'Attack 11', semitonesFromTonic: 12, centsOffset: 0 }
    ],
    pedalSteelDemonstration:
      'Cross-grid bell attacks weave 3-against-4 accents across pedal steel rhythmic chord hits.'
  }
];

export function classifyKrebsDissonance(
  primaryCycle: number,
  secondaryCycle: number,
  displacementShift = 0
): {
  label: string;
  kind: 'consonant' | 'grouping' | 'displacement' | 'compound';
  explanation: string;
} {
  const hasGrouping = primaryCycle !== secondaryCycle && primaryCycle > 1 && secondaryCycle > 1;
  const hasDisp = displacementShift !== 0;

  if (!hasGrouping && !hasDisp) {
    return {
      label: 'Metrical Consonance',
      kind: 'consonant',
      explanation: `Aligned ${primaryCycle}-pulse layer with zero phase displacement.`
    };
  }
  if (hasGrouping && !hasDisp) {
    return {
      label: `G${primaryCycle}/${secondaryCycle} (Grouping Dissonance)`,
      kind: 'grouping',
      explanation: `Non-aligned pulse cardinalities (${primaryCycle} vs ${secondaryCycle}, e.g. hemiola 3-against-2) create cross-bar metrical tension.`
    };
  }
  if (!hasGrouping && hasDisp) {
    return {
      label: `D${primaryCycle}+${displacementShift} (Displacement Dissonance)`,
      kind: 'displacement',
      explanation: `Equal ${primaryCycle}-pulse cycle shifted late/early by ${displacementShift} subdivision(s).`
    };
  }
  return {
    label: `G${primaryCycle}/${secondaryCycle} + D+${displacementShift} (Compound Dissonance)`,
    kind: 'compound',
    explanation: `Combines both conflicting cycle lengths (${primaryCycle}/${secondaryCycle}) and phase displacement (+${displacementShift}).`
  };
}

// ----------------------------------------------------------------------------
// COMPARATIVE ANALYTICAL LENSES (THEO 605) & CUSTOM PEDAGOGY STUDIO (THEO 610)
// ----------------------------------------------------------------------------

export function buildComparativeLensReport(keyCenter: string): {
  passageTitle: string;
  lenses: Array<{
    paradigm: string;
    reading: string;
    blindSpot: string;
    pedalSteelPayoff: string;
  }>;
} {
  return {
    passageTitle: `Multi-Lens Analysis in ${keyCenter}: I – ♭VI – Ger+6 – I6/4 – V7 – I`,
    lenses: [
      {
        paradigm: 'Roman Numeral / Nashville (NNS)',
        reading: `${keyCenter} (1) → ♭6 → Ger+6 → 1/5 → 5(7) → 1`,
        blindSpot: 'Treats ♭VI as an isolated local alteration without explaining smooth voice-leading distance.',
        pedalSteelPayoff: 'Immediate bandstand chart reading & fret-pocket map.'
      },
      {
        paradigm: 'Barry Harris 6th-Diminished',
        reading: 'Borrowed diminished chromatic descent lowering ^6→♭^6 then ♯^4→^5 wedge onto Dominant.',
        blindSpot: 'Focuses tightly on local 4-way chord color rather than multi-phrase form.',
        pedalSteelPayoff: 'Unlocks stationary 4-string Drop-2 chords via single knee levers.'
      },
      {
        paradigm: 'Schenkerian Schichten Reduction',
        reading: '♭VI & Ger+6 belong to middleground Pre-Dominant prolongation bridging Kopfton ^3 into Structural V (^2) → I (^1).',
        blindSpot: 'Minimizes surface color autonomy of chromatic mediants.',
        pedalSteelPayoff: 'Shows which notes are structural anchors vs. ornamental pedal swells.'
      },
      {
        paradigm: 'Neo-Riemannian PLR Tonnetz',
        reading: `${keyCenter} Maj —(PR)→ ${PC_LABELS[0]} chromatic mediant ♭VI with smooth parsimonious voice exchange.`,
        blindSpot: 'Brackets out classical Cadential I6/4 tonic-dominant hierarchy.',
        pedalSteelPayoff: 'Maps each triad flip to 1 pedal/lever actuation without moving the bar.'
      }
    ]
  };
}

export interface CustomPedagogyAssignment {
  id: string;
  title: string;
  keyCenter: string;
  targetTier: number;
  focusRule: string;
  soundBeforeSymbolPrompt: string;
  sixAxisWeighting: Record<string, number>;
  createdAtISO: string;
}

export function createCustomPedagogyAssignment(params: {
  title: string;
  keyCenter: string;
  targetTier: number;
  focusRule: string;
}): CustomPedagogyAssignment {
  return {
    id: `cust_${Date.now()}`,
    title: params.title.trim() || 'Custom Conservatory Assignment',
    keyCenter: params.keyCenter || 'C',
    targetTier: Math.max(0, Math.min(4, Math.round(params.targetTier))),
    focusRule: params.focusRule.trim() || 'Voice-lead smoothly across 12 keys',
    soundBeforeSymbolPrompt: `Audition the ${params.keyCenter} tonic drone and pre-hear before writing or touching strings.`,
    sixAxisWeighting: {
      sound_tone: 20,
      time_feel: 20,
      phrasing: 20,
      articulation: 15,
      dynamics: 15,
      use_of_silence: 10
    },
    createdAtISO: new Date().toISOString()
  };
}

export { PC_LABELS };
