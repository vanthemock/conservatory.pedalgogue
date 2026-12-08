// ============================================================================
// PEDALGOGUE CONSERVATORY <-> STUDIO UNIVERSAL CONCEPT BUS
// Normalizes Conservatory chords, scales, progressions, SATB slices & patterns
// into real Pedalgogue GripCandidates, Scale Maps IDs, TabSteps & Transfers.
// ============================================================================

import React from 'react';
import type {
  ChordSlot,
  GripCandidate,
  NeckType,
  NoteCellData,
  NoteDuration,
  ScaleView,
  TabNote,
  TabStep
} from '../types/pedalSteel';
import type {
  ConservatoryConceptPayload,
  PedalgogueTransferTarget
} from '../types/studioBridge';
import {
  CHORD_FORMULAS,
  Chord,
  Note,
  PedalSteelGuitar,
  SCALE_FORMULAS,
  findChordPositions,
  normalizeSmartKeyRoot
} from '../utils/musicTheory';
import { SatbVoiceId } from '../theory/satbScoreModel';
import {
  SpelledPitch,
  getKeySignature,
  spellMidiInKey,
  spelledPitchToMidi
} from '../theory/spelledPitch';
import { projectSatbSliceToSteel } from '../theory/satbSteelProjector';
import { C6_EXCLUSIVITY, E9_EXCLUSIVITY, LAP_EXCLUSIVITY, U12_EXCLUSIVITY } from '../constants/copedents';

export function getExclusivityForNeck(neck: NeckType) {
  if (neck === 'c6') return C6_EXCLUSIVITY;
  if (neck === 'u12') return U12_EXCLUSIVITY;
  if (neck === 'lap') return LAP_EXCLUSIVITY;
  return E9_EXCLUSIVITY;
}

const CHORD_QUALITY_ALIAS_MAP: Record<string, string> = {
  M: 'M',
  maj: 'M',
  Maj: 'M',
  major: 'M',
  Major: 'M',
  '': 'M',
  m: 'm',
  min: 'm',
  Min: 'm',
  minor: 'm',
  Minor: 'm',
  dim: 'dim',
  Dim: 'dim',
  '°': 'dim',
  aug: 'aug',
  Aug: 'aug',
  '+': 'aug',
  M7: 'M7',
  maj7: 'M7',
  Maj7: 'M7',
  '△7': 'M7',
  dom7: 'dom7',
  '7': 'dom7',
  Dom7: 'dom7',
  m7: 'm7',
  min7: 'm7',
  Min7: 'm7',
  m7b5: 'm7b5',
  'ø7': 'm7b5',
  'm7♭5': 'm7b5',
  HalfDim: 'm7b5',
  dim7: 'dim7',
  '°7': 'dim7',
  FullDim: 'dim7',
  '6': '6',
  maj6: '6',
  M6: '6',
  m6: 'm6',
  min6: 'm6',
  '6/9': '6/9',
  'm6/9': 'm6/9',
  dom9: 'dom9',
  '9': 'dom9',
  maj9: 'maj9',
  Maj9: 'maj9',
  M9: 'maj9',
  m9: 'm9',
  m11: 'm11',
  dom13: 'dom13',
  '13': 'dom13',
  maj13: 'maj13',
  m13: 'm13',
  'm(maj7)': 'm(maj7)',
  mMaj7: 'm(maj7)',
  '7sus4': '7sus4',
  '9sus4': '9sus4',
  '13sus4': '13sus4',
  maj7s11: 'maj7s11',
  'maj7#11': 'maj7s11',
  'Maj7#11': 'maj7s11',
  maj7s5: 'maj7s5',
  'maj7#5': 'maj7s5',
  '7b5': '7b5',
  '7s5': '7s5',
  '7b9': '7b9',
  '7s9': '7s9',
  '7#9': '7s9',
  '7s11': '7s11',
  '7#11': '7s11',
  '7b13': '7b13',
  '7alt': '7alt',
  alt: '7alt',
  add9: 'add9',
  'm(add9)': 'm(add9)',
  sus4: 'sus4',
  sus2: 'sus2'
};

export function normalizeQualityForChordAtlas(raw: string | undefined): string {
  const cleaned = String(raw || 'M').trim();
  if (CHORD_QUALITY_ALIAS_MAP[cleaned]) {
    const mapped = CHORD_QUALITY_ALIAS_MAP[cleaned];
    if (CHORD_FORMULAS[mapped]) return mapped;
  }
  const normalizedAscii = cleaned
    .replace(/♭/g, 'b')
    .replace(/♯/g, '#')
    .replace(/\s+/g, '');
  if (CHORD_QUALITY_ALIAS_MAP[normalizedAscii]) {
    return CHORD_QUALITY_ALIAS_MAP[normalizedAscii];
  }
  if (CHORD_FORMULAS[normalizedAscii]) {
    return normalizedAscii;
  }
  const low = normalizedAscii.toLowerCase();
  if (low.includes('alt')) return '7alt';
  if (low.includes('m7b5') || low.includes('ø')) return 'm7b5';
  if (low.includes('dim7') || low.includes('°7')) return 'dim7';
  if (low.includes('dim')) return 'dim';
  if (low.includes('aug')) return 'aug';
  if (low.includes('maj13')) return 'maj13';
  if (low.includes('m13')) return 'm13';
  if (low.includes('13')) return 'dom13';
  if (low.includes('m11')) return 'm11';
  if (low.includes('maj9')) return 'maj9';
  if (low.includes('m9')) return 'm9';
  if (low.includes('9')) return 'dom9';
  if (low.includes('maj7#11') || low.includes('maj7s11')) return 'maj7s11';
  if (low.includes('m(maj7)')) return 'm(maj7)';
  if (low.includes('maj7') || normalizedAscii === 'M7') return 'M7';
  if (low.includes('m7')) return 'm7';
  if (low.includes('m6')) return 'm6';
  if (low.includes('6/9')) return '6/9';
  if (low.includes('6')) return '6';
  if (low.includes('7')) return 'dom7';
  if (low.startsWith('m') && !low.startsWith('maj')) return 'm';
  return 'M';
}

const SCALE_ALIAS_MAP: Record<
  string,
  { scaleType: string; fourStrEngine?: 'bh6dim' | 'diatonic7th'; scaleView?: ScaleView }
> = {
  ionian: { scaleType: 'ionian' },
  major: { scaleType: 'ionian' },
  dorian: { scaleType: 'dorian' },
  phrygian: { scaleType: 'phrygian' },
  lydian: { scaleType: 'lydian' },
  mixolydian: { scaleType: 'mixolydian' },
  aeolian: { scaleType: 'aeolian' },
  natural_minor: { scaleType: 'aeolian' },
  locrian: { scaleType: 'locrian' },
  whole_tone: { scaleType: 'wholeTone' },
  wholeTone: { scaleType: 'wholeTone' },
  octatonic_hw: { scaleType: 'halfWholeDim' },
  dim_hw: { scaleType: 'halfWholeDim' },
  halfWholeDim: { scaleType: 'halfWholeDim' },
  octatonic_wh: { scaleType: 'wholeHalfDim' },
  dim_wh: { scaleType: 'wholeHalfDim' },
  wholeHalfDim: { scaleType: 'wholeHalfDim' },
  altered: { scaleType: 'altered' },
  super_locrian: { scaleType: 'altered' },
  lydian_aug: { scaleType: 'lydianAugmented' },
  lydianAugmented: { scaleType: 'lydianAugmented' },
  lydian_dominant: { scaleType: 'lydianDominant' },
  lydianDominant: { scaleType: 'lydianDominant' },
  melodic_minor: { scaleType: 'melodicMinor' },
  melodicMinor: { scaleType: 'melodicMinor' },
  harmonic_minor: { scaleType: 'harmonicMinor' },
  harmonicMinor: { scaleType: 'harmonicMinor' },
  harmonic_major: { scaleType: 'harmonicMajor' },
  harmonicMajor: { scaleType: 'harmonicMajor' },
  major_6_dim: { scaleType: 'bhMajor6Dim', fourStrEngine: 'bh6dim', scaleView: 'bh4note' },
  bhMajor6Dim: { scaleType: 'bhMajor6Dim', fourStrEngine: 'bh6dim', scaleView: 'bh4note' },
  minor_6_dim: { scaleType: 'bhMinor6Dim', fourStrEngine: 'bh6dim', scaleView: 'bh4note' },
  bhMinor6Dim: { scaleType: 'bhMinor6Dim', fourStrEngine: 'bh6dim', scaleView: 'bh4note' },
  dom7_dim: { scaleType: 'bhDom7Dim', fourStrEngine: 'bh6dim', scaleView: 'bh4note' },
  bhDom7Dim: { scaleType: 'bhDom7Dim', fourStrEngine: 'bh6dim', scaleView: 'bh4note' },
  bebop_dominant: { scaleType: 'bebopDominant' },
  bebopDominant: { scaleType: 'bebopDominant' },
  bebop_major: { scaleType: 'bebopMajor' },
  bebopMajor: { scaleType: 'bebopMajor' },
  major_pentatonic: { scaleType: 'majorPentatonic' },
  majorPentatonic: { scaleType: 'majorPentatonic' },
  minor_pentatonic: { scaleType: 'minorPentatonic' },
  minorPentatonic: { scaleType: 'minorPentatonic' },
  blues: { scaleType: 'blues' }
};

export function normalizeScaleForScaleMaps(raw: string | undefined): {
  scaleType: string;
  fourStrEngine?: 'bh6dim' | 'diatonic7th';
  scaleView?: ScaleView;
} {
  const cleaned = String(raw || 'ionian').trim();
  const mapped = SCALE_ALIAS_MAP[cleaned];
  if (mapped && SCALE_FORMULAS[mapped.scaleType]) {
    return mapped;
  }
  if (SCALE_FORMULAS[cleaned]) {
    return { scaleType: cleaned };
  }
  return { scaleType: 'ionian' };
}

export function midisToSatbVoices(
  midis: number[],
  keyRoot = 'C'
): Partial<Record<SatbVoiceId, SpelledPitch | null>> {
  const clean = [...new Set(midis.filter(m => Number.isFinite(m)))].sort((a, b) => a - b);
  if (clean.length === 0) return {};
  const ks = getKeySignature(normalizeSmartKeyRoot(keyRoot), 'major');
  const spell = (m: number) => spellMidiInKey(m, ks);
  if (clean.length === 1) {
    return { S: spell(clean[0]) };
  }
  if (clean.length === 2) {
    return { B: spell(clean[0]), S: spell(clean[1]) };
  }
  if (clean.length === 3) {
    return { B: spell(clean[0]), T: spell(clean[1]), S: spell(clean[2]) };
  }
  return {
    B: spell(clean[0]),
    T: spell(clean[1]),
    A: spell(clean[2]),
    S: spell(clean[clean.length - 1])
  };
}

export function parseChordTokenToRootAndType(
  token: string,
  fallbackRoot = 'C'
): { root: string; type: string } {
  const clean = String(token || '').replace(/[△]/g, 'Maj').trim();
  const m = clean.match(/^([A-G][#b♯♭]?)(.*)$/);
  if (!m) {
    return {
      root: normalizeSmartKeyRoot(fallbackRoot),
      type: 'M'
    };
  }
  const rawRoot = m[1].replace('♯', '#').replace('♭', 'b');
  const rawQual = (m[2] || '').replace(/\(.*?\)/g, '').trim();
  return {
    root: normalizeSmartKeyRoot(rawRoot),
    type: normalizeQualityForChordAtlas(rawQual || 'M')
  };
}

/**
 * Resolves any MIDI collection (and optional explicit fret/mechanisms) into a genuine
 * `GripCandidate` playable & displayable on the OG Pedalgogue `<Fretboard />`.
 */
export function buildGripCandidateFromMidis(
  midis: number[],
  psg: PedalSteelGuitar,
  options: {
    preferredFret?: number;
    explicitMechs?: string[];
    neckId?: NeckType;
    chordRoot?: string;
    chordQuality?: string;
    chordSymbol?: string;
  } = {}
): GripCandidate {
  const numStrings = psg.notes.length;
  const cleanMidis = [...new Set(midis.filter(m => Number.isFinite(m)))].sort((a, b) => a - b);
  const ks = getKeySignature(normalizeSmartKeyRoot(options.chordRoot || 'C'), 'major');

  // If caller specified exact chord root + quality and no explicit mechanisms, check findChordPositions first
  if (options.chordRoot && options.chordQuality && !options.explicitMechs?.length && cleanMidis.length === 0) {
    const chordObj = new Chord(
      normalizeSmartKeyRoot(options.chordRoot),
      normalizeQualityForChordAtlas(options.chordQuality),
      'any'
    );
    const basePsg = psg.withActuatedState({});
    const positions = findChordPositions(chordObj, basePsg, false, 'all', false, 1, new Set(), {
      allowRootless: true,
      maxFret: 15,
      maxResults: 24
    });
    if (positions.length > 0) {
      if (typeof options.preferredFret === 'number') {
        const sorted = [...positions].sort(
          (a, b) => Math.abs(a.fret - options.preferredFret!) - Math.abs(b.fret - options.preferredFret!)
        );
        return sorted[0];
      }
      return positions[0];
    }
  }

  // Otherwise use Conservatory's cross-neck SATB projector to map exact sounding pitches onto real strings/frets
  const voiceEntries: Array<{ voice: SatbVoiceId; pitch: SpelledPitch }> = cleanMidis
    .slice(0, 4)
    .map((m, idx) => {
      const voiceOrder: SatbVoiceId[] =
        cleanMidis.length === 1
          ? ['S']
          : cleanMidis.length === 2
          ? ['B', 'S']
          : cleanMidis.length === 3
          ? ['B', 'T', 'S']
          : ['B', 'T', 'A', 'S'];
      return {
        voice: voiceOrder[idx] || 'A',
        pitch: spellMidiInKey(m, ks)
      };
    });

  const voices: Partial<Record<SatbVoiceId, SpelledPitch | null>> = {};
  voiceEntries.forEach(v => {
    voices[v.voice] = v.pitch;
  });

  const basePsg = options.explicitMechs?.length
    ? psg.withActuatedState(
        Object.fromEntries(options.explicitMechs.map(m => [m, true]))
      )
    : psg.withActuatedState({});

  const projected = projectSatbSliceToSteel(voices, basePsg, {
    neckId: options.neckId || 'e9',
    mode: cleanMidis.length <= 3 ? 'exact_or_folded' : 'exact_or_folded',
    preferredFret: options.preferredFret,
    allowSlants: true
  });

  const bestProj = projected[0];
  if (bestProj && bestProj.assignments.length > 0) {
    const actState: Record<string, boolean> = {};
    bestProj.mechanisms.forEach(m => {
      actState[m] = true;
    });
    const resolvedPsg = basePsg.withActuatedState(actState);
    const strings: (string | number)[] = Array(numStrings).fill(0);
    const stringFrets: (number | null)[] = Array(numStrings).fill(null);
    const notesData: (NoteCellData | null)[] = Array(numStrings).fill(null);

    const roleOrder = ['R', '3', '5', '7'];
    const sortedAssign = [...bestProj.assignments].sort((a, b) => a.soundingMidi - b.soundingMidi);
    sortedAssign.forEach((a, idx) => {
      if (a.stringIdx >= 0 && a.stringIdx < numStrings) {
        strings[a.stringIdx] = roleOrder[idx] || a.voice;
        stringFrets[a.stringIdx] = a.fret;
        notesData[a.stringIdx] = resolvedPsg.getNoteAt(a.stringIdx, a.fret);
      }
    });

    const resolvedRoot = normalizeSmartKeyRoot(
      options.chordRoot || sortedAssign[0]?.spelledPitch.letter || 'C'
    );
    const resolvedQuality = normalizeQualityForChordAtlas(options.chordQuality || 'M');
    const chordObj = new Chord(resolvedRoot, resolvedQuality, 'any');
    if (options.chordSymbol) chordObj.name = options.chordSymbol;

    const minAssign = sortedAssign[0];
    const maxAssign = sortedAssign[sortedAssign.length - 1];

    return {
      fret: bestProj.fret,
      isSlant: bestProj.isSlant,
      slantSpan: bestProj.slantSpan,
      mechList: bestProj.mechanisms,
      mechLabel: bestProj.mechLabel || 'Open',
      strings,
      stringFrets,
      bassStringIdx: minAssign?.stringIdx ?? 5,
      bassMidi: minAssign?.soundingMidi,
      topStringIdx: maxAssign?.stringIdx ?? 3,
      topMidi: maxAssign?.soundingMidi,
      notesData,
      chord: chordObj,
      score: bestProj.score
    };
  }

  // Fallback direct closest-fret placement on open/explicit PSG
  const fret = typeof options.preferredFret === 'number' ? options.preferredFret : 3;
  const strings: (string | number)[] = Array(numStrings).fill(0);
  const stringFrets: (number | null)[] = Array(numStrings).fill(null);
  const notesData: (NoteCellData | null)[] = Array(numStrings).fill(null);
  const used = new Set<number>();

  cleanMidis.slice(0, 4).forEach((m, idx) => {
    const targetPc = ((m % 12) + 12) % 12;
    let bestS = -1;
    let bestF = fret;
    let bestDist = Infinity;
    for (let s = 0; s < numStrings; s++) {
      if (used.has(s) || !basePsg.notes[s]) continue;
      for (let f = 0; f <= 15; f++) {
        const cell = basePsg.getNoteAt(s, f);
        if (cell?.note && cell.note.getPitchClass() === targetPc) {
          const dist = Math.abs(f - fret) + Math.abs(cell.note.num - m) * 0.2;
          if (dist < bestDist) {
            bestDist = dist;
            bestS = s;
            bestF = f;
          }
        }
      }
    }
    if (bestS >= 0) {
      used.add(bestS);
      strings[bestS] = idx === 0 ? 'R' : idx === 1 ? '3' : idx === 2 ? '5' : '7';
      stringFrets[bestS] = bestF;
      notesData[bestS] = basePsg.getNoteAt(bestS, bestF);
    }
  });

  const activeFrets = stringFrets.filter((x): x is number => typeof x === 'number');
  const mainFret = activeFrets[0] ?? fret;
  const minF = activeFrets.length > 0 ? Math.min(...activeFrets) : mainFret;
  const maxF = activeFrets.length > 0 ? Math.max(...activeFrets) : mainFret;
  const chordObj = new Chord(
    normalizeSmartKeyRoot(options.chordRoot || 'C'),
    normalizeQualityForChordAtlas(options.chordQuality || 'M'),
    'any'
  );
  if (options.chordSymbol) chordObj.name = options.chordSymbol;

  return {
    fret: mainFret,
    isSlant: maxF > minF,
    slantSpan: maxF - minF,
    mechList: options.explicitMechs || [],
    mechLabel: options.explicitMechs?.length ? options.explicitMechs.join(' + ') : 'Open',
    strings,
    stringFrets,
    bassStringIdx: 5,
    notesData,
    chord: chordObj
  };
}

/**
 * Converts a sequence of MIDI chords or melodic notes into `TabStep[]`
 * playable and engravable by `<StandardStaffEngraver />` and `<StudioLedgerTabEngraver />`.
 */
export function buildTabStepsFromMidiChords(
  groups: Array<{
    midis: number[];
    label?: string;
    duration?: NoteDuration;
    mechs?: string[];
  }>,
  psg: PedalSteelGuitar,
  options: { preferredFret?: number; neckId?: NeckType; keyRoot?: string } = {}
): TabStep[] {
  let prevFret = options.preferredFret ?? 3;
  const steps: TabStep[] = [];

  groups.forEach((grp, idx) => {
    if (!grp.midis || grp.midis.length === 0) {
      steps.push({
        type: 'rest',
        isRest: true,
        duration: grp.duration || 'q',
        notes: {}
      });
      return;
    }

    const grip = buildGripCandidateFromMidis(grp.midis, psg, {
      preferredFret: prevFret,
      explicitMechs: grp.mechs,
      neckId: options.neckId,
      chordRoot: options.keyRoot,
      chordSymbol: grp.label
    });
    prevFret = grip.fret;

    const notes: Record<number, TabNote> = {};
    const sortedMidis = [...grp.midis].sort((a, b) => b - a);
    const activeEntries: Array<{ sIdx: number; fret: number; midi: number; cell: NoteCellData | null }> = [];

    (grip.strings || []).forEach((role, sIdx) => {
      if (!role) return;
      const f =
        grip.stringFrets && typeof grip.stringFrets[sIdx] === 'number'
          ? (grip.stringFrets[sIdx] as number)
          : grip.fret;
      const cell = grip.notesData?.[sIdx] || psg.getNoteAt(sIdx, f);
      const midi = cell?.note?.num ?? sortedMidis[activeEntries.length] ?? grp.midis[0];
      activeEntries.push({ sIdx, fret: f, midi, cell });
    });

    activeEntries.sort((a, b) => b.midi - a.midi);
    activeEntries.forEach((entry, vIdx) => {
      const relevantMechs = (grip.mechList || []).filter(m => psg.pedals[m]?.[entry.sIdx]);
      notes[entry.sIdx] = {
        fret: entry.fret,
        mechs: relevantMechs,
        art: 'pluck',
        tie: false,
        midi: entry.midi,
        openNoteMidi: entry.cell?.openFretNote?.num,
        voiceIndex: Math.min(3, vIdx)
      };
    });

    steps.push({
      type: 'note',
      duration: grp.duration || 'q',
      chordLabel: grp.label,
      notes
    });

    if ((idx + 1) % 4 === 0 && idx < groups.length - 1) {
      steps.push({ type: 'bar' });
    }
  });

  if (steps.length === 0) {
    steps.push({ type: 'note', duration: 'q', notes: {} });
  }
  return steps;
}

export function buildGripCandidateFromSatbVoices(
  voices: Partial<Record<SatbVoiceId, SpelledPitch | null>>,
  psg: PedalSteelGuitar,
  neckId: NeckType,
  preferredFret?: number
): GripCandidate {
  const midis = (['B', 'T', 'A', 'S'] as SatbVoiceId[])
    .map(v => voices[v])
    .filter((p): p is SpelledPitch => Boolean(p))
    .map(p => spelledPitchToMidi(p));
  return buildGripCandidateFromMidis(midis, psg, {
    neckId,
    preferredFret
  });
}

// ============================================================================
// DOM Concept Payload Registry (Clean lookup without serializing circular/large objects)
// ============================================================================
const registeredConceptPayloads = new Map<string, ConservatoryConceptPayload>();
let nextConceptSeq = 1;

export function registerConceptPayload(payload: ConservatoryConceptPayload): string {
  const key = `pg_concept_${nextConceptSeq++}`;
  if (registeredConceptPayloads.size > 400) {
    const firstKey = registeredConceptPayloads.keys().next().value;
    if (firstKey) registeredConceptPayloads.delete(firstKey);
  }
  registeredConceptPayloads.set(key, payload);
  return key;
}

export function resolveRegisteredConceptPayload(idOrJson: string | null): ConservatoryConceptPayload | null {
  if (!idOrJson) return null;
  const hit = registeredConceptPayloads.get(idOrJson);
  if (hit) return hit;
  try {
    return JSON.parse(idOrJson) as ConservatoryConceptPayload;
  } catch {
    return null;
  }
}

export function conceptToContextAttrs(
  payload?: ConservatoryConceptPayload | null
): Record<string, string> {
  if (!payload) return {};
  const id = registerConceptPayload(payload);
  return {
    'data-pg-context-type': 'conservatory-concept',
    'data-pg-concept-id': id,
    'data-pg-context-payload': JSON.stringify({
      kind: payload.kind,
      title: payload.title,
      subtitle: payload.subtitle,
      root: payload.root,
      chordQuality: payload.chordQuality,
      chordSymbol: payload.chordSymbol,
      scaleType: payload.scaleType
    })
  };
}

// ============================================================================
// React Context for Horizontal Transfers (Conservatory <-> Original Pedalgogue)
// ============================================================================
export interface LiveFretboardProjection {
  voices: Partial<Record<SatbVoiceId, SpelledPitch | null>>;
  midis: number[];
  label?: string;
  seq: number;
}

export interface ConservatoryStudioBusValue {
  transferConcept: (
    target: PedalgogueTransferTarget,
    payload: ConservatoryConceptPayload,
    options?: { openInFullScreen?: boolean }
  ) => void;
  auditionConcept: (payload: ConservatoryConceptPayload) => void;
  projectConceptToDock: (payload: ConservatoryConceptPayload) => void;
  syncLiveFretboard: (
    midis: number[],
    label?: string,
    voices?: Partial<Record<SatbVoiceId, SpelledPitch | null>>
  ) => void;
  liveFretboardProjection?: LiveFretboardProjection | null;
  isFloatingFretboardOpen?: boolean;
  toggleFloatingFretboard?: () => void;
  openConceptMenuAt?: (x: number, y: number, payload: ConservatoryConceptPayload) => void;
  studioCounts: { progressionCount: number; tabStepCount: number };
  activePsg?: PedalSteelGuitar;
  activeNeck?: NeckType;
}

const DEFAULT_BUS: ConservatoryStudioBusValue = {
  transferConcept: () => {},
  auditionConcept: () => {},
  projectConceptToDock: () => {},
  syncLiveFretboard: () => {},
  liveFretboardProjection: null,
  studioCounts: { progressionCount: 0, tabStepCount: 0 }
};

export const ConservatoryStudioBusContext =
  React.createContext<ConservatoryStudioBusValue>(DEFAULT_BUS);

export function useConservatoryStudioBus(): ConservatoryStudioBusValue {
  return React.useContext(ConservatoryStudioBusContext);
}

export function getAvailableTargetsForConcept(payload: ConservatoryConceptPayload): Array<{
  target: PedalgogueTransferTarget;
  label: string;
  detail: string;
  badge: string;
}> {
  const list: Array<{
    target: PedalgogueTransferTarget;
    label: string;
    detail: string;
    badge: string;
  }> = [];

  if (payload.kind === 'chord' || payload.kind === 'pattern') {
    list.push({
      target: 'gripanalyzer',
      label: 'Inspect in Chord Identifier',
      detail: 'Analyze string grip, intervals & alternate roots',
      badge: 'Grip Lab'
    });
    list.push({
      target: 'chord',
      label: 'Find Neck Grips in Chord Atlas',
      detail: 'Browse open, pedal, knee-lever & slant shapes',
      badge: 'Chord Atlas'
    });
  }

  if (payload.kind === 'scale') {
    list.push({
      target: 'scale',
      label: 'Map Full Neck in Scale Maps',
      detail: 'Stationary pockets, twin-strings & 4-note pathways',
      badge: 'Scale Maps'
    });
    if (payload.progressionSlots?.length || payload.midis?.length) {
      list.push({
        target: 'progression',
        label: 'Harmonize in Voice-Leading Studio',
        detail: 'Trace minimal bar movement across the scale',
        badge: 'Voice Lead'
      });
    }
  }

  if (payload.kind === 'progression' || payload.kind === 'chord' || payload.kind === 'score') {
    list.push({
      target: 'progression',
      label: 'Load in Voice-Leading Studio',
      detail: 'Minimal bar shifts & common-tone pivot solver',
      badge: 'Voice Lead'
    });
    list.push({
      target: 'nnschart',
      label: 'Stamp to Nashville Chart',
      detail: 'Transpose, play with backing band & print NNS',
      badge: 'Charts'
    });
  }

  list.push({
    target: 'tabwriter',
    label: 'Send to Tab & Staff Studio',
    detail: 'Engraved Grand Staff + 10/12-string pedal steel tab',
    badge: 'Staff/Tab'
  });

  if (payload.satbScore || (payload.midis && payload.midis.length >= 2) || payload.progressionSlots?.length) {
    list.push({
      target: 'satb_studio',
      label: 'Open in 4-Part SATB Studio',
      detail: 'Strict voice-leading diagnostics & figured bass',
      badge: 'SATB'
    });
  }

  if (payload.kind === 'pattern' || payload.stringIndices?.length) {
    list.push({
      target: 'righthand',
      label: 'Drill Roll in Picking Studio',
      detail: 'T-I-M-R right-hand permutations & tempo ramp',
      badge: 'Picking'
    });
  }

  list.push({
    target: 'quiz',
    label: 'Practice in Ear & Neck Trainer',
    detail: 'Wheels, blind chord ID & copedent fluency drills',
    badge: 'Trainer'
  });

  if (payload.kind !== 'chord' && (payload.chordQuality || (payload.midis && payload.midis.length >= 2))) {
    list.push({
      target: 'gripanalyzer',
      label: 'Identify String Grip in Chord Identifier',
      detail: 'Inspect intervals & copedent voicing on neck',
      badge: 'Grip Lab'
    });
  }

  // Deduplicate by target while keeping order
  const seen = new Set<PedalgogueTransferTarget>();
  return list.filter(item => {
    if (seen.has(item.target)) return false;
    seen.add(item.target);
    return true;
  });
}
