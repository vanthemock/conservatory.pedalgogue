// ============================================================================
// PEDALGOGUE CONSERVATORY — POST-TONAL SET THEORY, 12-TONE SERIALISM,
// MESSIAEN MODES & BARTOK AXES ENGINE (THEO 401 + AURL 401 Part 1)
// ============================================================================

export type ICV = [number, number, number, number, number, number];

export interface ForteSetClass {
  primeForm: number[];
  primeLabel: string;
  cardinality: number;
  icv: ICV;
  forteName: string;
}

export interface PitchClassSetAnalysis {
  pitchClasses: number[];
  normalForm: number[];
  primeForm: number[];
  primeLabel: string;
  forteName: string;
  icv: ICV;
  symmetry: {
    tnSymmetry: number;
    tniSymmetry: number;
    isSymmetrical: boolean;
  };
  zRelatedPrimeLabels: string[];
  pedalSteelSymmetryCue: string;
}

const PC_NAMES_SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

export function pcName(pc: number): string {
  return PC_NAMES_SHARP[((pc % 12) + 12) % 12];
}

function normalizePcs(pcs: number[]): number[] {
  return Array.from(new Set(pcs.map(p => ((Math.round(p) % 12) + 12) % 12))).sort(
    (a, b) => a - b
  );
}

/**
 * Compares two transposed-to-0 intervals arrays [0, ...] using Straus's
 * right-to-left (largest-to-smallest interior interval) tie-breaker.
 */
function compareLeftPacked(a: number[], b: number[]): number {
  for (let i = a.length - 1; i >= 1; i--) {
    const da = a[i] - a[0];
    const db = b[i] - b[0];
    if (da !== db) return da - db;
  }
  return 0;
}

/**
 * Straus Normal Form: cyclically rotates sorted pitch classes and picks the
 * tightest outer span with Straus's left-packing tie-breaker.
 */
export function computeNormalForm(pcs: number[]): number[] {
  const clean = normalizePcs(pcs);
  const n = clean.length;
  if (n <= 1) return clean;

  let bestRot: number[] = [];
  for (let start = 0; start < n; start++) {
    const rot: number[] = [];
    for (let j = 0; j < n; j++) {
      const val = clean[(start + j) % n] + (start + j >= n ? 12 : 0);
      rot.push(val);
    }
    if (bestRot.length === 0) {
      bestRot = rot;
      continue;
    }
    const cmp = compareLeftPacked(rot, bestRot);
    if (cmp < 0 || (cmp === 0 && rot[0] < bestRot[0])) {
      bestRot = rot;
    }
  }
  return bestRot.map(v => v % 12);
}

function transposeToZero(nf: number[]): number[] {
  if (nf.length === 0) return [];
  const root = nf[0];
  return nf.map(x => ((x - root) % 12 + 12) % 12);
}

/**
 * Straus Prime Form: compares T0(NormalForm(X)) against T0(NormalForm(-X))
 * and chooses the tighter left-packed representative.
 */
export function computePrimeForm(pcs: number[]): number[] {
  const clean = normalizePcs(pcs);
  if (clean.length === 0) return [];
  if (clean.length === 1) return [0];

  const nf = transposeToZero(computeNormalForm(clean));
  const inv = clean.map(p => (12 - p) % 12);
  const invNf = transposeToZero(computeNormalForm(inv));

  return compareLeftPacked(nf, invNf) <= 0 ? nf : invNf;
}

export function formatPrimeLabel(primeForm: number[]): string {
  return `(${primeForm.map(n => (n === 10 ? 'T' : n === 11 ? 'E' : String(n))).join('')})`;
}

/**
 * Computes the 6-element Interval-Class Vector [ic1, ic2, ic3, ic4, ic5, ic6].
 */
export function computeIntervalClassVector(pcs: number[]): ICV {
  const clean = normalizePcs(pcs);
  const icv: ICV = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < clean.length; i++) {
    for (let j = i + 1; j < clean.length; j++) {
      const diff = (clean[j] - clean[i] + 12) % 12;
      const ic = Math.min(diff, 12 - diff);
      if (ic >= 1 && ic <= 6) {
        icv[ic - 1] += 1;
      }
    }
  }
  return icv;
}

/**
 * Computes degrees of Tn and TnI invariance symmetry for a pitch-class set.
 */
export function computeSymmetryProfile(pcs: number[]): {
  tnSymmetry: number;
  tniSymmetry: number;
  isSymmetrical: boolean;
} {
  const clean = normalizePcs(pcs);
  const targetKey = clean.join(',');
  let tnSymmetry = 0;
  let tniSymmetry = 0;

  for (let n = 0; n < 12; n++) {
    const tn = clean.map(p => (p + n) % 12).sort((a, b) => a - b).join(',');
    if (tn === targetKey) tnSymmetry += 1;

    const tni = clean.map(p => ((n - p) % 12 + 12) % 12).sort((a, b) => a - b).join(',');
    if (tni === targetKey) tniSymmetry += 1;
  }

  return {
    tnSymmetry,
    tniSymmetry,
    isSymmetrical: tnSymmetry > 1 || tniSymmetry > 0
  };
}

// Curated authentic Forte names for marquee classroom & pedagogical sets
const MARQUEE_FORTE_NAMES: Record<string, string> = {
  '(0)': '1-1 (Unison)',
  '(01)': '2-1 (Semitone)',
  '(02)': '2-2 (Whole Tone)',
  '(03)': '2-3 (Minor 3rd)',
  '(04)': '2-4 (Major 3rd)',
  '(05)': '2-5 (Perfect 4th/5th)',
  '(06)': '2-6 (Tritone)',
  '(012)': '3-1 (Chromatic)',
  '(014)': '3-3 (All-Triad/Bartók)',
  '(015)': '3-4 (Maj7-no-5)',
  '(016)': '3-5 (Viennese Trichord)',
  '(024)': '3-6 (Whole-Tone)',
  '(025)': '3-7 (Incomplete m7)',
  '(026)': '3-8 (Incomplete Dom7)',
  '(027)': '3-9 (Quartal / Sus)',
  '(036)': '3-10 (Diminished)',
  '(037)': '3-11 (Maj/Min Triad)',
  '(048)': '3-12 (Augmented)',
  '(0124)': '4-2',
  '(0137)': '4-Z29 (All-Interval)',
  '(0146)': '4-Z15 (All-Interval)',
  '(0148)': '4-19 (Maj7#5 / Aug-Maj)',
  '(0158)': '4-20 (Major 7th)',
  '(0248)': '4-24 (Whole-Tone Tetrad)',
  '(0258)': '4-27 (Half-Dim / Dom7)',
  '(0369)': '4-28 (Diminished 7th)',
  '(0126)': '4-5',
  '(0147)': '4-18 (m(maj7) / Dim-Maj)',
  '(0237)': '4-14',
  '(0358)': '4-26 (Minor 7th)',
  '(02468T)': '6-35 (Whole-Tone Scale)',
  '(014589)': '6-20 (Hexatonic Scale)',
  '(013568T)': '7-35 (Diatonic Major Scale)',
  '(0134679T)': '8-28 (Octatonic Scale)'
};

let cachedForteCatalog: ForteSetClass[] | null = null;

/**
 * Exhaustively enumerates all 224 Tn/TnI set classes across cardinalities 0..12
 * (12 trichords, 29 tetrachords, 38 pentachords, 50 hexachords, 38 septachords,
 *  29 octachords, 12 nonachords, plus edge cardinalities 0,1,2,10,11,12 = 224).
 */
export function getAllForteSetClasses(): ForteSetClass[] {
  if (cachedForteCatalog) return cachedForteCatalog;

  const map = new Map<string, ForteSetClass>();
  for (let mask = 0; mask < 4096; mask++) {
    const pcs: number[] = [];
    for (let bit = 0; bit < 12; bit++) {
      if ((mask & (1 << bit)) !== 0) pcs.push(bit);
    }
    const primeForm = computePrimeForm(pcs);
    const primeLabel = formatPrimeLabel(primeForm);
    if (!map.has(primeLabel)) {
      map.set(primeLabel, {
        primeForm,
        primeLabel,
        cardinality: primeForm.length,
        icv: computeIntervalClassVector(primeForm),
        forteName: MARQUEE_FORTE_NAMES[primeLabel] || `${primeForm.length}-class`
      });
    }
  }

  const all = Array.from(map.values()).sort((a, b) => {
    if (a.cardinality !== b.cardinality) return a.cardinality - b.cardinality;
    return a.primeLabel.localeCompare(b.primeLabel);
  });

  // Assign deterministic Forte indices for unnamed sets per cardinality
  const counters = new Map<number, number>();
  for (const item of all) {
    const idx = (counters.get(item.cardinality) || 0) + 1;
    counters.set(item.cardinality, idx);
    if (item.forteName === `${item.cardinality}-class`) {
      item.forteName = `${item.cardinality}-${idx}`;
    }
  }

  cachedForteCatalog = all;
  return all;
}

export function analyzePitchClassSet(pcs: number[]): PitchClassSetAnalysis {
  const clean = normalizePcs(pcs);
  const normalForm = computeNormalForm(clean);
  const primeForm = computePrimeForm(clean);
  const primeLabel = formatPrimeLabel(primeForm);
  const icv = computeIntervalClassVector(clean);
  const icvKey = icv.join(',');
  const symmetry = computeSymmetryProfile(clean);

  const catalog = getAllForteSetClasses();
  const match = catalog.find(c => c.primeLabel === primeLabel);
  const zRelatedPrimeLabels = catalog
    .filter(c => c.cardinality === clean.length && c.icv.join(',') === icvKey && c.primeLabel !== primeLabel)
    .map(c => c.primeLabel);

  const pedalSteelSymmetryCue =
    symmetry.tnSymmetry > 1
      ? `Tn-Symmetrical (${symmetry.tnSymmetry}×): reproduces exact pitch-class content when shifted every ${Math.round(12 / symmetry.tnSymmetry)} frets!`
      : `Asymmetric set (${clean.length} notes): grip via stationary-bar string selection across non-adjacent string choirs.`;

  return {
    pitchClasses: clean,
    normalForm,
    primeForm,
    primeLabel,
    forteName: match?.forteName || MARQUEE_FORTE_NAMES[primeLabel] || `${clean.length}-class`,
    icv,
    symmetry,
    zRelatedPrimeLabels,
    pedalSteelSymmetryCue
  };
}

// ----------------------------------------------------------------------------
// 2. 12-TONE SERIAL MATRIX & HEXACHORDAL COMBINATORIALITY
// ----------------------------------------------------------------------------

export interface TwelveToneMatrix {
  p0: number[];
  matrix: number[][]; // 12x12
  pLabels: string[];
  iLabels: string[];
  rLabels: string[];
  riLabels: string[];
}

export const SERIAL_ROW_PRESETS: Array<{ id: string; title: string; row: number[] }> = [
  {
    id: 'schoenberg_op25',
    title: 'Schoenberg — Suite for Piano, Op. 25 (E–F–G–Db–Gb–Eb–Ab–D–B–C–A–Bb)',
    row: [4, 5, 7, 1, 6, 3, 8, 2, 11, 0, 9, 10]
  },
  {
    id: 'webern_op24',
    title: 'Webern — Concerto, Op. 24 (Derived Hexachordal Combinatorial)',
    row: [11, 10, 2, 3, 7, 6, 8, 4, 5, 0, 1, 9]
  },
  {
    id: 'berg_violin',
    title: 'Berg — Violin Concerto (Triadic + Whole-Tone Tail)',
    row: [7, 10, 2, 6, 9, 0, 4, 8, 11, 1, 3, 5]
  },
  {
    id: 'carter_all_interval',
    title: 'All-Interval 12-Tone Wedge Row',
    row: [0, 11, 1, 10, 2, 9, 3, 8, 4, 7, 5, 6]
  }
];

export function buildTwelveToneMatrix(row: number[]): TwelveToneMatrix {
  const clean = normalizePcs(row);
  if (row.length !== 12 || clean.length !== 12) {
    throw new Error('Twelve-tone row must contain all 12 unique pitch classes (0..11).');
  }

  const p0 = [...row];
  const baseFirst = p0[0];
  // Column 0 (I0 transposed to start on p0[0]): I0[r] = (2 * baseFirst - p0[r]) mod 12
  const col0 = p0.map(val => ((2 * baseFirst - val) % 12 + 12) % 12);

  const matrix: number[][] = col0.map(rowHead => {
    const shift = ((rowHead - baseFirst) % 12 + 12) % 12;
    return p0.map(val => (val + shift) % 12);
  });

  const pLabels = col0.map(val => `P${((val - baseFirst) % 12 + 12) % 12}`);
  const rLabels = col0.map(val => `R${((val - baseFirst) % 12 + 12) % 12}`);
  const iLabels = matrix[0].map(val => `I${((val - baseFirst) % 12 + 12) % 12}`);
  const riLabels = matrix[0].map(val => `RI${((val - baseFirst) % 12 + 12) % 12}`);

  return { p0, matrix, pLabels, iLabels, rLabels, riLabels };
}

export function getRowFormFromMatrix(
  mat: TwelveToneMatrix,
  form: 'P' | 'I' | 'R' | 'RI',
  index: number
): number[] {
  const idx = ((index % 12) + 12) % 12;
  if (form === 'P') return [...mat.matrix[idx]];
  if (form === 'R') return [...mat.matrix[idx]].reverse();
  if (form === 'I') return mat.matrix.map(r => r[idx]);
  return mat.matrix.map(r => r[idx]).reverse();
}

export function analyzeHexachordalCombinatoriality(row: number[]): {
  pCombinatorial: boolean;
  iCombinatorial: boolean;
  rCombinatorial: boolean;
  riCombinatorial: boolean;
  pTranspositions: number[];
  iAxes: number[];
} {
  const h1 = row.slice(0, 6);
  const h1Set = new Set(h1);
  const isDisjointAggregate = (other: number[]) => {
    const union = new Set([...h1, ...other]);
    return other.length === 6 && union.size === 12;
  };

  const pTranspositions: number[] = [];
  const iAxes: number[] = [];
  let rCombinatorial = false;
  let riCombinatorial = false;

  for (let n = 0; n < 12; n++) {
    const pHex = h1.map(x => (x + n) % 12);
    if (isDisjointAggregate(pHex)) pTranspositions.push(n);

    const iHex = h1.map(x => ((n - x) % 12 + 12) % 12);
    if (isDisjointAggregate(iHex)) iAxes.push(n);

    const rHex = row.slice(6, 12).map(x => (x + n) % 12);
    if (isDisjointAggregate(rHex)) rCombinatorial = true;

    const riHex = row.slice(6, 12).map(x => ((n - x) % 12 + 12) % 12);
    if (isDisjointAggregate(riHex)) riCombinatorial = true;
  }

  void h1Set;
  return {
    pCombinatorial: pTranspositions.length > 0,
    iCombinatorial: iAxes.length > 0,
    rCombinatorial,
    riCombinatorial,
    pTranspositions,
    iAxes
  };
}

// ----------------------------------------------------------------------------
// 3. MESSIAEN 7 MODES OF LIMITED TRANSPOSITION & PALINDROMIC RHYTHMS
// ----------------------------------------------------------------------------

export interface MessiaenModeSpec {
  modeNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  title: string;
  intervals: number[];
  distinctTranspositions: number;
  pedalSteelCue: string;
}

export const MESSIAEN_MODES_CATALOG: MessiaenModeSpec[] = [
  {
    modeNumber: 1,
    title: 'Mode 1 (Whole-Tone Scale)',
    intervals: [0, 2, 4, 6, 8, 10],
    distinctTranspositions: 2,
    pedalSteelCue: 'Step every 2 frets across open triad / French+6 grips.'
  },
  {
    modeNumber: 2,
    title: 'Mode 2 (Octatonic · 1–2–1–2)',
    intervals: [0, 1, 3, 4, 6, 7, 9, 10],
    distinctTranspositions: 3,
    pedalSteelCue: 'Reproduces itself every 3 frets (diminished cycle).'
  },
  {
    modeNumber: 3,
    title: 'Mode 3 (9-Note Symmetrical · 2–1–1)',
    intervals: [0, 2, 3, 4, 6, 7, 8, 10, 11],
    distinctTranspositions: 4,
    pedalSteelCue: 'Shifting 4 frets (augmented major-3rd cycle) stays inside the mode.'
  },
  {
    modeNumber: 4,
    title: 'Mode 4 (Tritone Symmetrical · 1–1–3–1)',
    intervals: [0, 1, 2, 5, 6, 7, 8, 11],
    distinctTranspositions: 6,
    pedalSteelCue: 'Symmetrical every 6 frets (tritone reflection).'
  },
  {
    modeNumber: 5,
    title: 'Mode 5 (6-Note · 1–4–1)',
    intervals: [0, 1, 5, 6, 7, 11],
    distinctTranspositions: 6,
    pedalSteelCue: 'Glass-like open fourths & semitone bells repeating every 6 frets.'
  },
  {
    modeNumber: 6,
    title: 'Mode 6 (8-Note · 2–2–1–1)',
    intervals: [0, 2, 4, 5, 6, 8, 10, 11],
    distinctTranspositions: 6,
    pedalSteelCue: 'Blend of Lydian upper harmonics mirrored a tritone away.'
  },
  {
    modeNumber: 7,
    title: 'Mode 7 (10-Note · 1–1–1–2–1)',
    intervals: [0, 1, 2, 3, 5, 6, 7, 8, 9, 11],
    distinctTranspositions: 6,
    pedalSteelCue: 'Dense chromatic web missing only two tritone-paired pitches.'
  }
];

export function computeMessiaenDistinctTranspositions(
  modeNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7
): number {
  const mode = MESSIAEN_MODES_CATALOG.find(m => m.modeNumber === modeNumber)!;
  const uniqueSets = new Set<string>();
  for (let t = 0; t < 12; t++) {
    const key = mode.intervals
      .map(p => (p + t) % 12)
      .sort((a, b) => a - b)
      .join(',');
    uniqueSets.add(key);
  }
  return uniqueSets.size;
}

export function isNonRetrogradableRhythm(durations: number[]): boolean {
  if (durations.length === 0) return false;
  for (let i = 0; i < Math.floor(durations.length / 2); i++) {
    if (durations[i] !== durations[durations.length - 1 - i]) return false;
  }
  return true;
}

// ----------------------------------------------------------------------------
// 4. BARTOK AXIS SYSTEM & ATONAL CELL EAR TRAINING (AURL 401 Part 1)
// ----------------------------------------------------------------------------

export function computeBartokAxisMap(tonicPc: number): {
  tonicAxis: number[];
  dominantAxis: number[];
  subdominantAxis: number[];
} {
  const base = ((tonicPc % 12) + 12) % 12;
  const makeAxis = (start: number) =>
    [0, 3, 6, 9].map(off => (start + off) % 12).sort((a, b) => a - b);

  return {
    tonicAxis: makeAxis(base),
    dominantAxis: makeAxis(base + 7),
    subdominantAxis: makeAxis(base + 5)
  };
}

export interface AtonalCellDrill {
  id: string;
  primeLabel: string;
  forteName: string;
  icv: ICV;
  midis: number[];
  correctOption: string;
  options: [string, string, string, string];
}

const ATONAL_CELL_BANK: Array<{ prime: number[]; forte: string; label: string }> = [
  { prime: [0, 1, 4], forte: '3-3', label: '(014) Bartók Cell' },
  { prime: [0, 1, 6], forte: '3-5', label: '(016) Viennese Trichord' },
  { prime: [0, 1, 4, 8], forte: '4-19', label: '(0148) Maj-Min Tetrachord' },
  { prime: [0, 1, 3, 7], forte: '4-Z29', label: '(0137) All-Interval Tetrachord' },
  { prime: [0, 2, 6], forte: '3-8', label: '(026) Incomplete Dom7' },
  { prime: [0, 1, 5], forte: '3-4', label: '(015) Maj7-No-5 Cell' }
];

export function generateAtonalCellDrill(seed = 0): AtonalCellDrill {
  const idx = ((seed % ATONAL_CELL_BANK.length) + ATONAL_CELL_BANK.length) % ATONAL_CELL_BANK.length;
  const chosen = ATONAL_CELL_BANK[idx];
  const shift = (seed * 5) % 7;
  const midis = chosen.prime.map(p => 60 + shift + p);

  const distractorPool = ATONAL_CELL_BANK.filter((_, i) => i !== idx).slice(0, 3).map(x => x.label);
  const all = [chosen.label, ...distractorPool];
  const rot = Math.abs(seed) % 4;
  const rotated = [...all.slice(rot), ...all.slice(0, rot)];

  return {
    id: `atonal_${chosen.forte}_${seed}`,
    primeLabel: formatPrimeLabel(chosen.prime),
    forteName: chosen.forte,
    icv: computeIntervalClassVector(chosen.prime),
    midis,
    correctOption: chosen.label,
    options: [rotated[0], rotated[1], rotated[2], rotated[3]]
  };
}
