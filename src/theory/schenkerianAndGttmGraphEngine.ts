// ============================================================================
// PEDALGOGUE CONSERVATORY — SCHENKERIAN 3-LAYER SCHICHTEN & GTTM TREE ENGINE
//   THEO 402: Foreground / Middleground / Background Ursatz Reduction & Züge
//   THEO 601: Lerdahl & Jackendoff GTTM Strong Reduction Hypothesis Tree
// ============================================================================

import { getKeySignature, NATURAL_PC } from './spelledPitch';

export type SchenkerStratum = 'foreground' | 'middleground' | 'background';

export interface SchenkerNode {
  id: string;
  beat: number;
  sopranoDegree: number; // 1..8
  sopranoMidi: number;
  bassRoman: string;
  bassMidi: number;
  stratum: SchenkerStratum;
  technique: string;
}

export interface SchenkerStudy {
  id: 'bach_prelude' | 'mozart_sonata' | 'jazz_turnaround';
  title: string;
  keyCenter: string;
  urlineType: '3-2-1' | '5-4-3-2-1';
  nodes: SchenkerNode[];
  pedalSteelNote: string;
}

function getKeyBase(keyCenter: string) {
  const ks = getKeySignature(keyCenter || 'C', 'major');
  const pc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
  return 60 + pc;
}

export function buildSchenkerStudy(
  studyId: 'bach_prelude' | 'mozart_sonata' | 'jazz_turnaround',
  keyCenter: string
): SchenkerStudy {
  const tonic = getKeyBase(keyCenter);

  if (studyId === 'mozart_sonata') {
    return {
      id: 'mozart_sonata',
      title: `5-Line Urlinie (5̂–4̂–3̂–2̂–1̂) Classical Theme in ${keyCenter}`,
      keyCenter,
      urlineType: '5-4-3-2-1',
      nodes: [
        { id: 'm1', beat: 1, sopranoDegree: 5, sopranoMidi: tonic + 19, bassRoman: 'I', bassMidi: tonic - 12, stratum: 'background', technique: 'Kopfton ^5 (Ursatz Head)' },
        { id: 'm2', beat: 2, sopranoDegree: 6, sopranoMidi: tonic + 21, bassRoman: 'IV6/4', bassMidi: tonic - 12, stratum: 'foreground', technique: 'Upper Neighbor ^6 over Tonic Pedal' },
        { id: 'm3', beat: 3, sopranoDegree: 4, sopranoMidi: tonic + 17, bassRoman: 'IV', bassMidi: tonic - 7, stratum: 'background', technique: 'Urlinie ^4 Supported by Pre-Dominant IV' },
        { id: 'm4', beat: 4, sopranoDegree: 3, sopranoMidi: tonic + 16, bassRoman: 'I6', bassMidi: tonic - 8, stratum: 'background', technique: 'Urlinie ^3 Supported by Tonic Prolongation I6' },
        { id: 'm5', beat: 5, sopranoDegree: 2, sopranoMidi: tonic + 14, bassRoman: 'V', bassMidi: tonic - 5, stratum: 'background', technique: 'Structural ^2 over Dominant Divider' },
        { id: 'm6', beat: 6, sopranoDegree: 1, sopranoMidi: tonic + 12, bassRoman: 'I', bassMidi: tonic - 12, stratum: 'background', technique: 'Urlinie Closure ^1 (PAC)' }
      ],
      pedalSteelNote: 'Hold stationary tonic grip on E9 strings 4–3 while inner voices execute the 6/4 neighbor before settling down onto V and I.'
    };
  }

  if (studyId === 'jazz_turnaround') {
    return {
      id: 'jazz_turnaround',
      title: `Salzer Structural Jazz Reduction (ii7–V7–IMaj7) in ${keyCenter}`,
      keyCenter,
      urlineType: '3-2-1',
      nodes: [
        { id: 'j1', beat: 1, sopranoDegree: 3, sopranoMidi: tonic + 16, bassRoman: 'I', bassMidi: tonic - 12, stratum: 'background', technique: 'Kopfton ^3 over Tonic Frame' },
        { id: 'j2', beat: 2, sopranoDegree: 5, sopranoMidi: tonic + 19, bassRoman: 'VI7', bassMidi: tonic - 3, stratum: 'foreground', technique: 'Reaching-Over Chordal Extension' },
        { id: 'j3', beat: 3, sopranoDegree: 4, sopranoMidi: tonic + 17, bassRoman: 'ii7', bassMidi: tonic - 10, stratum: 'middleground', technique: '7th Suspension Preparing Dominant' },
        { id: 'j4', beat: 4, sopranoDegree: 2, sopranoMidi: tonic + 14, bassRoman: 'V', bassMidi: tonic - 5, stratum: 'background', technique: 'Structural ^2 over V7 Bassbrechung' },
        { id: 'j5', beat: 5, sopranoDegree: 1, sopranoMidi: tonic + 12, bassRoman: 'I', bassMidi: tonic - 12, stratum: 'background', technique: 'Fundamental Tonic Resolution ^1' }
      ],
      pedalSteelNote: 'Shows how an extended bebop/western-swing turnaround strips down cleanly to the timeless ^3–^2–^1 backbone.'
    };
  }

  // bach_prelude default
  return {
    id: 'bach_prelude',
    title: `3-Line Urlinie (3̂–2̂–1̂) Baroque Prelude in ${keyCenter}`,
    keyCenter,
    urlineType: '3-2-1',
    nodes: [
      { id: 'b1', beat: 1, sopranoDegree: 3, sopranoMidi: tonic + 16, bassRoman: 'I', bassMidi: tonic - 12, stratum: 'background', technique: 'Kopfton ^3 Initial Ascent Target' },
      { id: 'b2', beat: 2, sopranoDegree: 4, sopranoMidi: tonic + 17, bassRoman: 'ii4/2', bassMidi: tonic - 12, stratum: 'foreground', technique: 'Chromatic/Diatonic Neighbor ^4' },
      { id: 'b3', beat: 3, sopranoDegree: 3, sopranoMidi: tonic + 16, bassRoman: 'V6/5/V', bassMidi: tonic - 6, stratum: 'middleground', technique: 'Prolongational Return to ^3' },
      { id: 'b4', beat: 4, sopranoDegree: 2, sopranoMidi: tonic + 14, bassRoman: 'V', bassMidi: tonic - 5, stratum: 'background', technique: 'Structural ^2 over Bassbrechung V' },
      { id: 'b5', beat: 5, sopranoDegree: 1, sopranoMidi: tonic + 12, bassRoman: 'I', bassMidi: tonic - 12, stratum: 'background', technique: 'Urlinie ^1 Closure' }
    ],
    pedalSteelNote: 'Audition Background alone vs. All Strata to hear ornamental passing tensions float over the underlying I–V–I spine.'
  };
}

export function validateUrsatzStructure(nodes: SchenkerNode[]): {
  valid: boolean;
  urlineDegrees: number[];
  bassStructure: string[];
  message: string;
} {
  const bg = [...nodes]
    .filter(n => n.stratum === 'background')
    .sort((a, b) => a.beat - b.beat);

  const urlineDegrees = bg.map(n => n.sopranoDegree);
  const bassStructure = bg.map(n => n.bassRoman);

  if (bg.length < 3) {
    return {
      valid: false,
      urlineDegrees,
      bassStructure,
      message: 'Ursatz requires at least 3 background structural events (^3–^2–^1 over I–V–I).'
    };
  }

  let strictlyDescending = true;
  for (let i = 1; i < urlineDegrees.length; i++) {
    if (urlineDegrees[i] !== urlineDegrees[i - 1] - 1) {
      strictlyDescending = false;
    }
  }
  const endsOnOne = urlineDegrees[urlineDegrees.length - 1] === 1;
  const hasIVI =
    bassStructure[0] === 'I' &&
    bassStructure.includes('V') &&
    bassStructure[bassStructure.length - 1] === 'I';

  const valid = strictlyDescending && endsOnOne && hasIVI;
  return {
    valid,
    urlineDegrees,
    bassStructure,
    message: valid
      ? `Valid Schenkerian Ursatz: ${urlineDegrees.map(d => `^${d}`).join('–')} Urlinie supported by ${bassStructure.join('–')} Bassbrechung.`
      : 'Background structure is incomplete: ensure stepwise Urlinie descending to ^1 over I–V–I.'
  };
}

// ----------------------------------------------------------------------------
// GTTM GENERATIVE THEORY OF TONAL MUSIC TREE (THEO 601 PART 1)
// ----------------------------------------------------------------------------

export interface GttmTreeNode {
  id: string;
  label: string;
  midi: number;
  metricalStrength: number; // 1..4 (higher = stronger hypermeter)
  role: 'root_head' | 'right_branch_tension' | 'left_branch_prep';
  parentId: string | null;
}

export function buildGttmReductionTree(keyCenter: string): GttmTreeNode[] {
  const tonic = getKeyBase(keyCenter);
  return [
    { id: 'e1', label: `m.1 Tonic Head (${keyCenter})`, midi: tonic + 16, metricalStrength: 4, role: 'root_head', parentId: null },
    { id: 'e2', label: 'm.2 Passing Neighbor', midi: tonic + 17, metricalStrength: 2, role: 'left_branch_prep', parentId: 'e1' },
    { id: 'e3', label: 'm.3 Submediant Prolongation', midi: tonic + 19, metricalStrength: 3, role: 'right_branch_tension', parentId: 'e1' },
    { id: 'e4', label: 'm.4 Passing 6th', midi: tonic + 21, metricalStrength: 1, role: 'left_branch_prep', parentId: 'e3' },
    { id: 'e5', label: 'm.5 Pre-Dominant Prep', midi: tonic + 17, metricalStrength: 3, role: 'left_branch_prep', parentId: 'e6' },
    { id: 'e6', label: 'm.7 Dominant Cadential Peak', midi: tonic + 14, metricalStrength: 4, role: 'right_branch_tension', parentId: 'e1' },
    { id: 'e7', label: 'm.7.5 Leading-Tone Appogg.', midi: tonic + 11, metricalStrength: 1, role: 'left_branch_prep', parentId: 'e6' },
    { id: 'e8', label: 'm.8 Final PAC Tonic Arrival', midi: tonic + 12, metricalStrength: 4, role: 'right_branch_tension', parentId: 'e1' }
  ];
}

export function validateStrongReductionHypothesis(nodes: GttmTreeNode[]): {
  valid: boolean;
  rootId: string | null;
  maxDepth: number;
  issues: string[];
} {
  const byId = new Map(nodes.map(n => [n.id, n]));
  const roots = nodes.filter(n => n.parentId === null);
  const issues: string[] = [];

  if (roots.length !== 1) {
    issues.push(`GTTM requires exactly 1 single overarching root head; found ${roots.length}.`);
  }

  let maxDepth = 1;
  for (const n of nodes) {
    let depth = 1;
    const seen = new Set<string>([n.id]);
    let cur = n;
    while (cur.parentId !== null) {
      const parent = byId.get(cur.parentId);
      if (!parent) {
        issues.push(`Event "${n.id}" points to missing parent "${cur.parentId}".`);
        break;
      }
      if (seen.has(parent.id)) {
        issues.push(`Cycle detected involving "${n.id}".`);
        break;
      }
      if (parent.metricalStrength < cur.metricalStrength) {
        issues.push(
          `Structural inversion: child "${cur.id}" (strength ${cur.metricalStrength}) outranks parent "${parent.id}" (strength ${parent.metricalStrength}).`
        );
      }
      seen.add(parent.id);
      cur = parent;
      depth += 1;
    }
    if (depth > maxDepth) maxDepth = depth;
  }

  return {
    valid: issues.length === 0,
    rootId: roots[0]?.id ?? null,
    maxDepth,
    issues
  };
}
