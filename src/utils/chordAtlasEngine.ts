import { GripCandidate } from '../types/pedalSteel';
import {
  CHROMATIC_FLAT,
  CHROMATIC_SHARP,
  CHROMATIC_SMART,
  CHORD_FORMULAS,
  CHORD_TYPES,
  Chord,
  Note,
  PedalSteelGuitar,
  chordSlotToNnsItem,
  getChromaticScaleForKey,
  getMechanismCombinations
} from './musicTheory';

export type AtlasSortMode = 'essential' | 'proximity' | 'fret_asc' | 'fewest_pulls';
export type TopToneFilter = 'any' | 'R' | '3' | '5' | '7_6' | 'ext';
export type DiatonicRibbonMode = 'triads' | 'sevenths' | 'borrowed';

export interface StringSetPreset {
  id: string;
  label: string;
  shortLabel: string;
  stringIndices: number[]; // 0-based (0 = S1, 9 = S10)
}

export const STRING_SET_PRESETS: StringSetPreset[] = [
  { id: 'all', label: 'All Strings', shortLabel: 'Any Set', stringIndices: [] },
  { id: '3-4-5', label: 'Strings 3·4·5 (High E9 Core)', shortLabel: '3·4·5', stringIndices: [2, 3, 4] },
  { id: '4-5-6', label: 'Strings 4·5·6 (Warm Mid Grip)', shortLabel: '4·5·6', stringIndices: [3, 4, 5] },
  { id: '5-6-8', label: 'Strings 5·6·8 (Country Drop-2)', shortLabel: '5·6·8', stringIndices: [4, 5, 7] },
  { id: '6-8-10', label: 'Strings 6·8·10 (Lower Register)', shortLabel: '6·8·10', stringIndices: [5, 7, 9] },
  { id: '4-6-8', label: 'Strings 4·6·8 (Spread Triad)', shortLabel: '4·6·8', stringIndices: [3, 5, 7] },
  { id: '3-5-8', label: 'Strings 3·5·8 (Skip-String 10th)', shortLabel: '3·5·8', stringIndices: [2, 4, 7] },
  { id: '3-4-5-6', label: 'Strings 3·4·5·6 (4-Way Close)', shortLabel: '3–6', stringIndices: [2, 3, 4, 5] },
  { id: '4-5-6-8', label: 'Strings 4·5·6·8 (Standard 4-Str)', shortLabel: '4·5·6·8', stringIndices: [3, 4, 5, 7] },
  { id: '5-6-8-10', label: 'Strings 5·6·8·10 (Low 4-Str Pocket)', shortLabel: '5·6·8·10', stringIndices: [4, 5, 7, 9] }
];

export const CHORD_QUALITY_CATEGORIES: Array<{
  category: string;
  types: string[];
}> = [
  {
    category: 'Triads & Suspended',
    types: ['M', 'm', 'add9', 'm(add9)', 'sus4', 'sus2', 'dim', 'aug']
  },
  {
    category: '6th & 6/9 (Swing / C6)',
    types: ['6', 'm6', '6/9', 'm6/9']
  },
  {
    category: '7th Family',
    types: ['dom7', 'M7', 'm7', 'm7b5', 'dim7', 'm(maj7)', '7sus4']
  },
  {
    category: '9th, 11th & 13th',
    types: ['dom9', 'maj9', 'm9', 'm11', 'dom13', 'maj13', 'm13', '9sus4', '13sus4']
  },
  {
    category: 'Altered & Lydian Dom',
    types: ['maj7s11', 'maj7s5', '7b5', '7s5', '7b9', '7s9', '7s11', '7b13', '7alt']
  }
];

function topToneMatchesFilter(topTone: string | null | undefined, filter: TopToneFilter): boolean {
  if (filter === 'any') return true;
  const t = String(topTone || '');
  if (!t) return false;
  if (filter === 'R') return t === 'R';
  if (filter === '3') return ['M3', 'm3', 'P4', 'M2'].includes(t);
  if (filter === '5') return ['P5', 'd5', 'A5'].includes(t);
  if (filter === '7_6') return ['M7', 'm7', 'd7', 'M6', 'm6'].includes(t);
  if (filter === 'ext') return ['M9', 'b9', 's9', 'P11', 's11', 'M13', 'b13'].includes(t);
  return true;
}

/**
 * Projects a multi-string pocket grip onto a specific right-hand string-set preset
 * (or filters by string-set membership, top melody degree, and sorts by ergonomics/bar proximity).
 */
export function filterAndSortAtlasVoicings(
  positions: GripCandidate[],
  params: {
    stringSetId: string;
    topToneFilter: TopToneFilter;
    sortBy: AtlasSortMode;
    barFret: number;
  }
): GripCandidate[] {
  const { stringSetId, topToneFilter, sortBy, barFret } = params;
  const preset = STRING_SET_PRESETS.find(p => p.id === stringSetId);

  let working: GripCandidate[] = [];
  if (preset && preset.stringIndices.length > 0) {
    const targetSet = new Set(preset.stringIndices);
    const seenSig = new Set<string>();

    positions.forEach(grip => {
      const maxValidIdx = grip.strings.length - 1;
      if (preset.stringIndices.some(idx => idx > maxValidIdx)) return;

      const allPresetActive = preset.stringIndices.every(idx => Boolean(grip.strings[idx]));
      if (!allPresetActive) return;

      const exactCount = grip.strings.filter(Boolean).length;
      if (exactCount === preset.stringIndices.length) {
        const sig = `${grip.fret}|${grip.mechLabel}|${grip.strings.join(',')}`;
        if (!seenSig.has(sig)) {
          seenSig.add(sig);
          working.push(grip);
        }
        return;
      }

      // Project a full pocket onto the requested 3- or 4-string grip while verifying >= 2 distinct pitch classes
      const projectedStrings = grip.strings.map((r, idx) => (targetSet.has(idx) ? r : 0));
      const projectedFrets = (grip.stringFrets || []).map((f, idx) => (targetSet.has(idx) ? f : null));
      const activePcs = new Set<number>();
      let lowestIdx = -1;
      let lowestMidi = Infinity;
      let highestIdx = -1;
      let highestMidi = -Infinity;

      preset.stringIndices.forEach(sIdx => {
        const nd = grip.notesData?.[sIdx];
        if (nd?.note) {
          activePcs.add(nd.note.getPitchClass());
          if (nd.note.num < lowestMidi) {
            lowestMidi = nd.note.num;
            lowestIdx = sIdx;
          }
          if (nd.note.num > highestMidi) {
            highestMidi = nd.note.num;
            highestIdx = sIdx;
          }
        }
      });

      if (activePcs.size < Math.min(3, preset.stringIndices.length)) return;
      const sig = `${grip.fret}|${grip.mechLabel}|${projectedStrings.join(',')}`;
      if (seenSig.has(sig)) return;
      seenSig.add(sig);

      working.push({
        ...grip,
        strings: projectedStrings,
        stringFrets: projectedFrets,
        bassStringIdx: lowestIdx >= 0 ? lowestIdx : grip.bassStringIdx,
        bassMidi: Number.isFinite(lowestMidi) ? lowestMidi : grip.bassMidi,
        bassToneType: lowestIdx >= 0 ? String(projectedStrings[lowestIdx] || 'R') : grip.bassToneType,
        topStringIdx: highestIdx >= 0 ? highestIdx : grip.topStringIdx,
        topMidi: Number.isFinite(highestMidi) ? highestMidi : grip.topMidi,
        topToneType: highestIdx >= 0 ? String(projectedStrings[highestIdx] || '') : grip.topToneType,
        isRootless: !projectedStrings.some(r => r === 'R')
      });
    });
  } else {
    working = [...positions];
  }

  if (topToneFilter !== 'any') {
    working = working.filter(g => {
      if (g.topToneType) {
        return topToneMatchesFilter(g.topToneType, topToneFilter);
      }
      // Compute highest note dynamically if metadata wasn't attached
      let topIdx = -1;
      let topMidi = -Infinity;
      g.strings.forEach((r, sIdx) => {
        const nd = g.notesData?.[sIdx];
        if (r && nd?.note && nd.note.num > topMidi) {
          topMidi = nd.note.num;
          topIdx = sIdx;
        }
      });
      return topToneMatchesFilter(topIdx >= 0 ? String(g.strings[topIdx]) : null, topToneFilter);
    });
  }

  working.sort((a, b) => {
    if (sortBy === 'proximity') {
      const distA = Math.abs(a.fret - barFret);
      const distB = Math.abs(b.fret - barFret);
      if (distA !== distB) return distA - distB;
      return (b.score || 0) - (a.score || 0);
    }
    if (sortBy === 'fret_asc') {
      if (a.fret !== b.fret) return a.fret - b.fret;
      return (a.mechList?.length || 0) - (b.mechList?.length || 0) || (b.score || 0) - (a.score || 0);
    }
    if (sortBy === 'fewest_pulls') {
      const lenDiff = (a.mechList?.length || 0) - (b.mechList?.length || 0);
      if (lenDiff !== 0) return lenDiff;
      return (b.score || 0) - (a.score || 0) || a.fret - b.fret;
    }
    // 'essential': default ergonomics/classic pocket score
    return (b.score || 0) - (a.score || 0) || a.fret - b.fret;
  });

  return working;
}

const SISTER_QUALITIES_PRIORITY: Array<{
  typeId: string;
  reqOffsets: number[];
  optOffsets: number[];
  rootlessOk?: boolean;
}> = [
  { typeId: 'M', reqOffsets: [0, 4, 7], optOffsets: [] },
  { typeId: 'm', reqOffsets: [0, 3, 7], optOffsets: [] },
  { typeId: '6', reqOffsets: [0, 4, 9], optOffsets: [7] },
  { typeId: 'm6', reqOffsets: [0, 3, 9], optOffsets: [7] },
  { typeId: 'M7', reqOffsets: [0, 4, 11], optOffsets: [7] },
  { typeId: 'dom7', reqOffsets: [0, 4, 10], optOffsets: [7] },
  { typeId: 'm7', reqOffsets: [0, 3, 10], optOffsets: [7] },
  { typeId: 'm7b5', reqOffsets: [0, 3, 6, 10], optOffsets: [] },
  { typeId: 'dim7', reqOffsets: [0, 3, 6, 9], optOffsets: [] },
  { typeId: 'add9', reqOffsets: [0, 4, 2], optOffsets: [7] },
  { typeId: 'dom9', reqOffsets: [4, 10, 2], optOffsets: [0, 7], rootlessOk: true },
  { typeId: 'maj9', reqOffsets: [4, 11, 2], optOffsets: [0, 7], rootlessOk: true },
  { typeId: 'm9', reqOffsets: [3, 10, 2], optOffsets: [0, 7], rootlessOk: true }
];

/**
 * Computes equivalent / sister chord names served by the exact pitch-class set
 * of a grip (e.g., Am7 <-> C6, Fm6 <-> Dm7b5, Em7b5 <-> C9 (no R)).
 */
export function computeSisterChordAliases(
  grip: GripCandidate,
  psg: PedalSteelGuitar,
  maxAliases = 3
): string[] {
  const pcSet = new Set<number>();
  const activeMidis: Array<{ pc: number; midi: number }> = [];

  grip.strings.forEach((role, sIdx) => {
    if (!role) return;
    const f = grip.stringFrets?.[sIdx] ?? grip.fret;
    const cellD = grip.notesData?.[sIdx] || psg.getNoteAt(sIdx, f);
    if (cellD?.note) {
      const pc = cellD.note.getPitchClass();
      pcSet.add(pc);
      activeMidis.push({ pc, midi: cellD.note.num });
    }
  });

  if (pcSet.size < 3) return [];

  const currentName = (grip.chord?.name || '').replace(/\/.*$/, '').trim();
  const rootSpellings = getChromaticScaleForKey(grip.chord?.rootName || 'C');
  const aliases: string[] = [];

  for (const spec of SISTER_QUALITIES_PRIORITY) {
    for (let rootPc = 0; rootPc < 12; rootPc++) {
      const reqPcs = spec.reqOffsets.map(o => (rootPc + o) % 12);
      if (!reqPcs.every(pc => pcSet.has(pc))) continue;

      const allowedSet = new Set([...reqPcs, ...spec.optOffsets.map(o => (rootPc + o) % 12)]);
      // All sounding pitch classes must fit cleanly inside this sister chord harmony
      let allFit = true;
      pcSet.forEach(pc => {
        if (!allowedSet.has(pc)) allFit = false;
      });
      if (!allFit) continue;

      const rName = rootSpellings[rootPc] || CHROMATIC_SMART[rootPc];
      const sym = `${rName}${CHORD_TYPES[spec.typeId]?.symbol || ''}`;
      if (sym === currentName) continue;
      const isRootPresent = pcSet.has(rootPc);
      const displayLabel = !isRootPresent && spec.rootlessOk ? `${sym} (no R)` : sym;
      if (!aliases.includes(displayLabel)) {
        aliases.push(displayLabel);
      }
      if (aliases.length >= maxAliases) return aliases;
    }
  }

  return aliases;
}

export interface StationaryFretPocketEntry {
  grip: GripCandidate;
  chordSymbol: string;
  nnsDegree: string;
  nnsQuality: string;
  isDiatonic: boolean;
}

const STATIONARY_SCAN_QUALITIES = [
  'M',
  'm',
  'dom7',
  'M7',
  'm7',
  '6',
  'm6',
  'm7b5',
  'dim7',
  'aug',
  'sus4',
  'add9',
  'dom9'
];

/**
 * Scans all playable pedal/lever combinations at a fixed `fret` without moving the bar,
 * returning deduplicated chord pockets labeled with their Nashville Number in `keyCenter`.
 */
export function scanStationaryFretPocketMap(params: {
  fret: number;
  psg: PedalSteelGuitar;
  keyCenter: string;
  mutedStrings?: Set<number>;
  allowRootless?: boolean;
  includeAllCombinations?: boolean;
}): StationaryFretPocketEntry[] {
  const {
    fret,
    psg,
    keyCenter,
    mutedStrings = new Set<number>(),
    allowRootless = false,
    includeAllCombinations = true
  } = params;

  const combos = includeAllCombinations
    ? getMechanismCombinations(psg, false)
    : [Object.keys(psg.actuated).filter(m => psg.actuated[m])];

  const activeRoots = getChromaticScaleForKey(keyCenter);
  const diatonicDegrees = new Set(['1', '2', '3', '4', '5', '6', '7']);
  const tempPsg = psg.getCopy();
  const entries: StationaryFretPocketEntry[] = [];
  const seenVoicings = new Set<string>();

  combos.forEach(mechList => {
    const act: Record<string, boolean> = {};
    mechList.forEach(m => { act[m] = true; });
    tempPsg.applyActuatedState(act);
    const notesData = tempPsg.getNotesAt(fret);
    const mechLabel = mechList.length > 0 ? mechList.join(' + ') : 'Open';

    activeRoots.forEach(rName => {
      STATIONARY_SCAN_QUALITIES.forEach(qId => {
        const c = new Chord(rName, qId, 'any');
        const ev = c.evaluateVoicingAtFret(notesData, mutedStrings, allowRootless);
        if (!ev) return;

        if (
          includeAllCombinations &&
          mechList.length > 0 &&
          !mechList.every(m => ev.strings.some((r: any, sIdx: number) => r && (psg.pedals[m]?.[sIdx] || 0) !== 0))
        ) {
          return;
        }

        const dedupKey = `${c.name}|${mechLabel}|${ev.strings.join(',')}`;
        if (seenVoicings.has(dedupKey)) return;
        seenVoicings.add(dedupKey);

        const nns = chordSlotToNnsItem({ root: rName, type: qId, bass: 'any' }, keyCenter);
        const isDiatonic =
          diatonicDegrees.has(nns.degree) &&
          (['1', '4', '5'].includes(nns.degree)
            ? ['M', 'M7', 'dom7', '6', 'add9', 'dom9', 'sus4'].includes(qId)
            : ['2', '3', '6'].includes(nns.degree)
            ? ['m', 'm7', 'm6', 'm(add9)'].includes(qId)
            : ['m7b5', 'dim7', 'dim'].includes(qId));

        const primaryQualityBonus =
          ['M', 'm'].includes(qId)
            ? 24
            : ['dom7', 'm7', 'M7', '6'].includes(qId)
            ? 20
            : 0;
        const classicMechSet = new Set(['Open', 'A', 'B', 'C', 'LKL', 'LKR', 'RKL', 'A + B', 'A + LKL', 'B + LKR', 'P5', 'P6', 'P5 + P6']);
        const pocketSalienceBonus = classicMechSet.has(mechLabel) ? 24 : 0;
        const distinctVoiceCount = new Set(
          ev.strings
            .map((r: any, sIdx: number) => (r && notesData[sIdx]?.note ? notesData[sIdx]!.note!.getPitchClass() : null))
            .filter((x: number | null) => x !== null)
        ).size;

        const grip: GripCandidate = {
          fret,
          isSlant: false,
          mechList,
          mechLabel,
          strings: ev.strings,
          stringFrets: ev.strings.map((r: any) => (r ? fret : null)),
          bassStringIdx: ev.bassStringIdx,
          bassMidi: ev.bassMidi,
          bassToneType: ev.bassToneType,
          isRootless: !ev.hasRoot,
          score:
            60 +
            distinctVoiceCount * 6 +
            (isDiatonic ? 24 : 0) +
            primaryQualityBonus +
            pocketSalienceBonus -
            mechList.length * 10,
          notesData,
          chord: c
        };

        entries.push({
          grip,
          chordSymbol: c.name,
          nnsDegree: nns.degree,
          nnsQuality: nns.quality,
          isDiatonic
        });
      });
    });
  });

  entries.sort((a, b) => {
    const scoreDiff = (b.grip.score || 0) - (a.grip.score || 0);
    if (scoreDiff !== 0) return scoreDiff;
    return (a.grip.mechList?.length || 0) - (b.grip.mechList?.length || 0);
  });

  return entries.slice(0, 140);
}

export interface DiatonicRibbonStep {
  nns: string;
  roman: string;
  degRoot: string;
  chordType: string;
  shortQuality: string;
  roleLabel: string;
}

export function buildDiatonicRibbonSteps(
  songKeyRoot: string,
  mode: DiatonicRibbonMode,
  enharmonicMode: 'smart' | 'sharp' | 'flat' = 'smart'
): DiatonicRibbonStep[] {
  const keyPc = Note.pitchClassFromName(songKeyRoot || 'C');
  const pickRoot = (semis: number) => {
    const pc = (keyPc + semis + 12) % 12;
    return enharmonicMode === 'sharp'
      ? CHROMATIC_SHARP[pc]
      : enharmonicMode === 'flat'
      ? CHROMATIC_FLAT[pc]
      : CHROMATIC_SMART[pc];
  };

  if (mode === 'sevenths') {
    return [
      { nns: '1Δ7', roman: 'I Maj7', degRoot: pickRoot(0), chordType: 'M7', shortQuality: 'Maj7', roleLabel: 'Tonic Maj7' },
      { nns: '2-7', roman: 'ii7', degRoot: pickRoot(2), chordType: 'm7', shortQuality: 'm7', roleLabel: 'Supertonic' },
      { nns: '3-7', roman: 'iii7', degRoot: pickRoot(4), chordType: 'm7', shortQuality: 'm7', roleLabel: 'Mediant' },
      { nns: '4Δ7', roman: 'IV Maj7', degRoot: pickRoot(5), chordType: 'M7', shortQuality: 'Maj7', roleLabel: 'Subdominant' },
      { nns: '57', roman: 'V7', degRoot: pickRoot(7), chordType: 'dom7', shortQuality: '7', roleLabel: 'Dominant' },
      { nns: '6-7', roman: 'vi7', degRoot: pickRoot(9), chordType: 'm7', shortQuality: 'm7', roleLabel: 'Rel. Minor 7' },
      { nns: '7ø7', roman: 'viiø7', degRoot: pickRoot(11), chordType: 'm7b5', shortQuality: 'm7♭5', roleLabel: 'Half-Dim' }
    ];
  }

  if (mode === 'borrowed') {
    return [
      { nns: '27', roman: 'II7 (V/V)', degRoot: pickRoot(2), chordType: 'dom7', shortQuality: '7', roleLabel: 'Sec. Dom' },
      { nns: '37', roman: 'III7 (V/vi)', degRoot: pickRoot(4), chordType: 'dom7', shortQuality: '7', roleLabel: 'Sec. Dom' },
      { nns: '4-', roman: 'iv', degRoot: pickRoot(5), chordType: 'm', shortQuality: 'm', roleLabel: 'Minor Subdom' },
      { nns: '67', roman: 'VI7 (V/ii)', degRoot: pickRoot(9), chordType: 'dom7', shortQuality: '7', roleLabel: 'Sec. Dom' },
      { nns: '♭7', roman: '♭VII', degRoot: pickRoot(10), chordType: 'M', shortQuality: 'Maj', roleLabel: 'Backdoor Maj' },
      { nns: '♭6', roman: '♭VI', degRoot: pickRoot(8), chordType: 'M', shortQuality: 'Maj', roleLabel: 'Borrowed ♭VI' },
      { nns: '♭3', roman: '♭III', degRoot: pickRoot(3), chordType: 'M', shortQuality: 'Maj', roleLabel: 'Borrowed ♭III' }
    ];
  }

  // Default 'triads'
  return [
    { nns: '1', roman: 'I', degRoot: pickRoot(0), chordType: 'M', shortQuality: 'Maj', roleLabel: 'Tonic' },
    { nns: '2-', roman: 'ii', degRoot: pickRoot(2), chordType: 'm', shortQuality: 'm', roleLabel: 'Supertonic' },
    { nns: '3-', roman: 'iii', degRoot: pickRoot(4), chordType: 'm', shortQuality: 'm', roleLabel: 'Mediant' },
    { nns: '4', roman: 'IV', degRoot: pickRoot(5), chordType: 'M', shortQuality: 'Maj', roleLabel: 'Subdominant' },
    { nns: '5', roman: 'V7', degRoot: pickRoot(7), chordType: 'dom7', shortQuality: '7', roleLabel: 'Dominant' },
    { nns: '6-', roman: 'vi', degRoot: pickRoot(9), chordType: 'm', shortQuality: 'm', roleLabel: 'Rel. Minor' },
    { nns: '7°', roman: 'viiø', degRoot: pickRoot(11), chordType: 'm7b5', shortQuality: 'm7♭5', roleLabel: 'Leading Tone' }
  ];
}

export function getQualityFormulaText(chordType: string): string {
  return CHORD_FORMULAS[chordType]?.formula || '1 – 3 – 5';
}
