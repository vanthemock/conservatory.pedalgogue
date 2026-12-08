// ============================================================================
// PEDALGOGUE CONSERVATORY — INTERACTIVE TIER 1 SANDBOX & PLAYGROUND SUITE
// Dedicated Stage 4 hands-on labs for THEO 201, THEO 202, THEO 203, AURL 201-202:
//   1. T->PD->D->T Phrase & Cadence Builder (Strictly Ordered SATB + Staff/Tab + Bus)
//   2. Dynamic Key Suspensions (4-3, 7-6, 9-8, 2-3) & Interactive Partimento Realizer
//   3. Interactive Species 1–4 Counterpoint Composer + SatbGrandStaffEngraver & Diagnostics
//   4. Dynamic Invertible Counterpoint Flipper & True 2-Voice Overlapping Fugue Exposition
//   5. Dynamic Key Jazz Chord-Scale, Tension/Avoid Toggles & Guide-Tone Swapper
//   6. Barry Harris 6th-Diminished + Real Copedent-Driven "6 Dim 4 PSG" & "C6 Essay"
//   7. Full 12-Key Coker 4-Cycle Scheduler Locked to Real BPM + Tab Studio Export
// ============================================================================

import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpDown,
  CheckCircle2,
  Music,
  Play,
  Sliders,
  Sparkles,
  Square,
  Volume2
} from 'lucide-react';
import { NeckType } from '../../types/pedalSteel';
import { Tier1SandboxKind } from '../classroomRouter';
import { soundEngine } from '../../services/soundEngine';
import { Note, PedalSteelGuitar } from '../../utils/musicTheory';
import {
  C6_EXCLUSIVITY,
  DEFAULT_C6_COPEDENT,
  DEFAULT_E9_COPEDENT,
  E9_EXCLUSIVITY
} from '../../constants/copedents';
import { ROOT_MOTION_SEQUENCES } from '../../utils/ProceduralQuizEngine';
import {
  formatSpelledPitch,
  getKeySignature,
  NATURAL_PC,
  SpelledPitch,
  spelledPitchToMidi,
  spellMidiInKey
} from '../../theory/spelledPitch';
import {
  createEmptySatbScore,
  SatbScore,
  SatbVoiceId,
  TICKS_PER_QUARTER,
  upsertVoiceEvent,
  VoiceLeadingRuleProfile
} from '../../theory/satbScoreModel';
import { evaluateSatbScore } from '../../theory/voiceLeadingDiagnostics';
import { SatbGrandStaffEngraver } from '../../components/notation/SatbGrandStaffEngraver';
import {
  BarryHarrisScaleType,
  BarryHarrisVoicingStyle,
  borrowBarryHarrisDimTones,
  buildBarryHarrisHarmonizedScale,
  buildCokerFourCycleDrill,
  buildPartimentoSchema,
  CokerPatternId,
  PartimentoSchemaId
} from '../../theory/barryHarrisAndPartimentoEngine';
import {
  analyzeInvertibleCounterpoint,
  buildThreeVoiceFugueExpositionScore,
  generateFugueAnswer,
  InversionInterval
} from '../../theory/polyphonicCounterpointFugueEngine';
import { ConservatoryMusicalFigure } from './ConservatoryMusicalFigure';
import { ConceptSendMenu } from './ConceptSendMenu';
import {
  conceptToContextAttrs,
  useConservatoryStudioBus
} from '../conservatoryConceptBus';

interface Tier1SandboxesPanelProps {
  sandboxKind: Tier1SandboxKind;
  activeKey: string;
  activeNeck: NeckType;
  psg?: PedalSteelGuitar;
  onOpenScoreInSatbStudio: (score: SatbScore) => void;
  onProjectVoicesToDock: (voices: Partial<Record<SatbVoiceId, SpelledPitch | null>>) => void;
}

const MAJOR_SCALE_OFFSETS = [0, 2, 4, 5, 7, 9, 11];
const MINOR_SCALE_OFFSETS = [0, 2, 3, 5, 7, 8, 11];

const BASE_SUSPENSION_TEMPLATES = [
  {
    id: '4-3',
    label: '4–3 Suspension (Soprano)',
    desc: 'Prepared ^1 held over V bass (^5) creating a tense 4th before stepping down to leading tone ^7 (3rd of V).',
    prep: [48, 60, 64, 72],
    susp: [43, 59, 62, 72],
    res: [43, 59, 62, 71]
  },
  {
    id: '7-6',
    label: '7–6 Suspension (Above I6 / ii6)',
    desc: 'Prepared pitch held as a dissonant 7th above moving bass (^3) before resolving smoothly down to a consonant 6th.',
    prep: [50, 57, 65, 72],
    susp: [52, 60, 67, 74],
    res: [52, 60, 67, 72]
  },
  {
    id: '9-8',
    label: '9–8 Suspension (Expressive Tonic Sigh)',
    desc: 'Supertonic ^2 held into Tonic arrival creating an upper 9th before gliding smoothly down to ^1.',
    prep: [43, 59, 65, 74],
    susp: [48, 60, 64, 74],
    res: [48, 60, 64, 72]
  },
  {
    id: '2-3',
    label: '2–3 Bass Suspension (Bass Tie)',
    desc: 'Unlike upper-voice suspensions, the BASS note itself holds tied on the downbeat (forming a 2nd/9th rub) then drops stepwise into a 6/3 chord.',
    prep: [48, 60, 64, 67],
    susp: [48, 59, 62, 67],
    res: [47, 59, 62, 67]
  }
];

export function buildTransposedSuspensionSpecs(activeKey: string) {
  const ks = getKeySignature(activeKey || 'C', 'major');
  const pc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
  const shift = pc >= 7 ? pc - 12 : pc;
  return BASE_SUSPENSION_TEMPLATES.map(sp => ({
    ...sp,
    prep: sp.prep.map(m => m + shift),
    susp: sp.susp.map(m => m + shift),
    res: sp.res.map(m => m + shift)
  }));
}

const CHORD_SCALE_DIATONIC_ROLES = [
  { roman: 'Imaj7', modeKey: 'ionian', mode: 'Ionian', tensions: ['9', '13'], avoidLabel: 'Nat 4 (m9 clash vs. 3rd)', offsets: [0, 4, 7, 11], tensionOffsets: [{ label: '+9', off: 14 }, { label: '+13', off: 21 }], avoidOffset: 17 },
  { roman: 'ii7', modeKey: 'dorian', mode: 'Dorian', tensions: ['9', '11', '♮13'], avoidLabel: 'None hard (guard ♭3–♮13 tritone)', offsets: [2, 5, 9, 12], tensionOffsets: [{ label: '+9', off: 16 }, { label: '+11', off: 19 }, { label: '+13', off: 23 }], avoidOffset: 23 },
  { roman: 'iii7', modeKey: 'phrygian', mode: 'Phrygian', tensions: ['11'], avoidLabel: '♭9 & ♭13', offsets: [4, 7, 11, 14], tensionOffsets: [{ label: '+11', off: 21 }], avoidOffset: 17 },
  { roman: 'IVmaj7', modeKey: 'lydian', mode: 'Lydian', tensions: ['9', '♯11', '13'], avoidLabel: 'ZERO avoid notes!', offsets: [5, 9, 12, 16], tensionOffsets: [{ label: '+9', off: 19 }, { label: '+♯11', off: 23 }, { label: '+13', off: 26 }], avoidOffset: null },
  { roman: 'V7', modeKey: 'mixolydian', mode: 'Mixolydian', tensions: ['9', '13'], avoidLabel: 'Nat 4 (unless sus4)', offsets: [7, 11, 14, 17], tensionOffsets: [{ label: '+9', off: 21 }, { label: '+13', off: 28 }], avoidOffset: 24 },
  { roman: 'vi7', modeKey: 'aeolian', mode: 'Aeolian', tensions: ['9', '11'], avoidLabel: '♭13 (m9 vs. 5th)', offsets: [9, 12, 16, 19], tensionOffsets: [{ label: '+9', off: 23 }, { label: '+11', off: 26 }], avoidOffset: 29 },
  { roman: 'viiø7', modeKey: 'locrian', mode: 'Locrian', tensions: ['11', '♭13'], avoidLabel: '♭9 (m9 above root)', offsets: [11, 14, 17, 21], tensionOffsets: [{ label: '+11', off: 28 }, { label: '+♭13', off: 31 }], avoidOffset: 24 }
];

export interface DynamicTurnaroundStep {
  root: string;
  atlasType: string;
  symbol: string;
  guide: string;
  midis: number[];
}

export function buildDynamicJazzTurnaround(
  activeKey: string,
  mode: 'diatonic' | 'sec_dom' | 'tritone_sub' | 'backdoor'
): DynamicTurnaroundStep[] {
  const ks = getKeySignature(activeKey || 'C', 'major');
  const tonicPc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
  const b = 48 + tonicPc;
  const nameAt = (midi: number) => formatSpelledPitch(spellMidiInKey(midi, ks), 'unicode', false);

  if (mode === 'diatonic') {
    const r2 = nameAt(b + 2);
    const r5 = nameAt(b + 7);
    const r1 = nameAt(b);
    return [
      { root: r2, atlasType: 'm7', symbol: `${r2}m7 (ii7)`, guide: `♭3(${nameAt(b + 5)}) / ♭7(${nameAt(b + 12)})`, midis: [b + 2, b + 5, b + 9, b + 12] },
      { root: r5, atlasType: 'dom7', symbol: `${r5}7 (V7)`, guide: `3(${nameAt(b + 11)}) / ♭7(${nameAt(b + 17)})`, midis: [b + 7, b + 11, b + 14, b + 17] },
      { root: r1, atlasType: 'M7', symbol: `${r1}maj7 (Imaj7)`, guide: `3(${nameAt(b + 4)}) / 7(${nameAt(b + 11)})`, midis: [b, b + 4, b + 7, b + 11] }
    ];
  }

  if (mode === 'sec_dom') {
    const r6 = nameAt(b + 9);
    const r2 = nameAt(b + 2);
    const r5 = nameAt(b + 7);
    const r1 = nameAt(b);
    return [
      { root: r6, atlasType: 'dom7', symbol: `${r6}7 (V7/ii)`, guide: `3(${nameAt(b + 13)}) / ♭7(${nameAt(b + 19)})`, midis: [b + 9, b + 13, b + 16, b + 19] },
      { root: r2, atlasType: 'm7', symbol: `${r2}m7 (ii7)`, guide: `♭7(${nameAt(b + 12)}) / ♭3(${nameAt(b + 17)})`, midis: [b + 2, b + 5, b + 12, b + 17] },
      { root: r5, atlasType: 'dom7', symbol: `${r5}7 (V7)`, guide: `3(${nameAt(b + 11)}) / ♭7(${nameAt(b + 17)})`, midis: [b + 7, b + 11, b + 14, b + 17] },
      { root: r1, atlasType: 'M7', symbol: `${r1}maj7 (Imaj7)`, guide: `7(${nameAt(b + 11)}) / 3(${nameAt(b + 16)})`, midis: [b, b + 4, b + 11, b + 16] }
    ];
  }

  if (mode === 'tritone_sub') {
    const r2 = nameAt(b + 2);
    const rb2 = nameAt(b + 1);
    const r1 = nameAt(b);
    return [
      { root: r2, atlasType: 'm7', symbol: `${r2}m7 (ii7)`, guide: `♭3(${nameAt(b + 5)}) / ♭7(${nameAt(b + 12)})`, midis: [b + 2, b + 5, b + 9, b + 12] },
      { root: rb2, atlasType: 'dom7', symbol: `${rb2}7 (subV7)`, guide: `3(${nameAt(b + 5)}) / ♭7(${nameAt(b + 11)})`, midis: [b + 1, b + 5, b + 8, b + 11] },
      { root: r1, atlasType: 'M7', symbol: `${r1}maj7 (Imaj7)`, guide: `3(${nameAt(b + 4)}) / 7(${nameAt(b + 11)})`, midis: [b, b + 4, b + 7, b + 11] }
    ];
  }

  const r4m = nameAt(b + 5);
  const rb7 = nameAt(b + 10);
  const r1 = nameAt(b);
  return [
    { root: r4m, atlasType: 'm7', symbol: `${r4m}m7 (iv7)`, guide: `♭3(${nameAt(b + 8)}) / ♭7(${nameAt(b + 15)})`, midis: [b + 5, b + 8, b + 12, b + 15] },
    { root: rb7, atlasType: 'dom7', symbol: `${rb7}7 (♭VII7 Backdoor)`, guide: `3(${nameAt(b + 14)}) / ♭7(${nameAt(b + 20)})`, midis: [b + 10, b + 14, b + 17, b + 20] },
    { root: r1, atlasType: 'M7', symbol: `${r1}maj7 (Imaj7)`, guide: `3(${nameAt(b + 4)}) / 7(${nameAt(b + 11)})`, midis: [b, b + 4, b + 7, b + 11] }
  ];
}

const C6_ESSAY_COPEDENT_PRESETS: Array<{
  id: string;
  mechanismLabel: string;
  mechs: string[];
  stringIndices: number[];
  atlasType: string;
  titleSuffix: string;
  notesDesc: string;
}> = [
  { id: 'p5_d9', mechanismLabel: 'Pedal 5 Alone', mechs: ['P5'], stringIndices: [9, 8, 5, 4, 3], atlasType: 'dom9', titleSuffix: 'II9 / Dom9 Grip', notesDesc: 'Drops str 5 G→F#, raises str 9 F→F# & str 10 C→D on C6 copedent' },
  { id: 'p6_f9', mechanismLabel: 'Pedal 6 Alone', mechs: ['P6'], stringIndices: [8, 7, 6, 5, 1], atlasType: 'dom9', titleSuffix: 'IV9 / m6 Grip', notesDesc: 'Raises str 2 E→F, lowers str 6 E→E♭ for lush subdominant 9/13 colors' },
  { id: 'p7_26', mechanismLabel: 'Pedal 7 Alone', mechs: ['P7'], stringIndices: [6, 4, 3, 2, 1], atlasType: 'dom13', titleSuffix: 'V13 / Whole-Tone Pull', notesDesc: 'Raises str 3 & 4 C/A → D/B stacking instant upper extensions cleanly' },
  { id: 'p8_boowah', mechanismLabel: 'Pedal 8 ("Boo-wah")', mechs: ['P8'], stringIndices: [9, 8, 6, 5, 2], atlasType: '7s9', titleSuffix: 'VI7♯9 (Night Life)', notesDesc: 'Drops str 10 C→A, str 9 F→E & raises str 7 C→C♯ (Buddy Emmons signature)' },
  { id: 'rkr_cb', mechanismLabel: 'RKR (C→B Lower)', mechs: ['RKR'], stringIndices: [6, 5, 4, 2, 0], atlasType: 'maj9', titleSuffix: 'Imaj9 / Em7 Stack', notesDesc: 'Lowers str 3 C→B for shimmering major-9th and upper G6/9 voicings' },
  { id: 'rkl_abb', mechanismLabel: 'RKL (A→B♭ Raise)', mechs: ['RKL'], stringIndices: [6, 5, 3, 2, 1], atlasType: 'dom9', titleSuffix: 'C9 / Gø7 Extension', notesDesc: 'Raises str 4 A→B♭ inserting clean dominant ♭7 inside the C6 grip' },
  { id: 'combo_p5p6', mechanismLabel: 'Combo: Pedal 5 + Pedal 6', mechs: ['P5', 'P6'], stringIndices: [8, 6, 5, 4, 1], atlasType: 'dim7', titleSuffix: 'Diminished7 Pivot', notesDesc: 'Combines P5 & P6 pulls to align symmetrical °7 voicing across adjacent C6 strings' },
  { id: 'combo_p5p7', mechanismLabel: 'Combo: Pedal 5 + Pedal 7', mechs: ['P5', 'P7'], stringIndices: [9, 6, 4, 3, 2], atlasType: '7s11', titleSuffix: 'Lydian Dominant 9♯11', notesDesc: 'Stationary-bar D9♯11 / A♭7alt modern jazz stack directly from the C6 copedent' }
];

export const Tier1SandboxesPanel: React.FC<Tier1SandboxesPanelProps> = ({
  sandboxKind,
  activeKey,
  activeNeck,
  psg: psgProp,
  onOpenScoreInSatbStudio,
  onProjectVoicesToDock
}) => {
  const bus = useConservatoryStudioBus();
  const activePsg = useMemo(
    () => psgProp || new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY),
    [psgProp]
  );
  const c6Engine = useMemo(() => new PedalSteelGuitar(DEFAULT_C6_COPEDENT, C6_EXCLUSIVITY), []);

  const ks = useMemo(() => getKeySignature(activeKey || 'C', 'major'), [activeKey]);
  const tonicPc = useMemo(
    () => ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12,
    [ks]
  );

  const projectMidisToDock = (midis: number[]) => {
    const padded = [...midis];
    while (padded.length < 4 && padded.length > 0) padded.push(padded[padded.length - 1] + 12);
    onProjectVoicesToDock({
      B: spellMidiInKey(padded[0], ks),
      T: spellMidiInKey(padded[1], ks),
      A: spellMidiInKey(padded[2], ks),
      S: spellMidiInKey(padded[3], ks)
    });
  };

  const playMidis = (midis: number[], arpeggiate = false) => {
    soundEngine.init();
    const start = soundEngine.getCurrentAudioTime() + 0.03;
    midis.forEach((m, i) => {
      soundEngine.playNote(new Note(m), {
        audioTime: arpeggiate ? start + i * 0.22 : start + i * 0.02,
        duration: arpeggiate ? 0.45 : 1.15,
        timbreOverride: 'rhodes',
        ignoreSatbMixer: true
      });
    });
  };

  // ---- 1. DIATONIC PHRASE & CADENCE BUILDER (STRICTLY ORDERED VOICES + ENGRAVING) ----
  const [tonicChoice, setTonicChoice] = useState<'I' | 'I6' | 'I_V43_I6'>('I_V43_I6');
  const [pdChoice, setPdChoice] = useState<'ii6' | 'IV' | 'vi'>('ii6');
  const [domChoice, setDomChoice] = useState<'V' | 'V7' | 'cad64_V7'>('cad64_V7');
  const [cadenceChoice, setCadenceChoice] = useState<'PAC' | 'IAC' | 'DC' | 'HC' | 'PC'>('PAC');

  const phraseChords = useMemo(() => {
    const b = 48 + tonicPc;
    const steps: Array<{ label: string; root: string; atlasType: string; riemann: string; midis: number[] }> = [];
    const rootName = (off: number) =>
      formatSpelledPitch(spellMidiInKey(b + off, ks), 'ascii', false);

    if (tonicChoice === 'I') {
      steps.push({ label: 'I', root: rootName(0), atlasType: 'M', riemann: 'T', midis: [b, b + 12, b + 16, b + 19] });
    } else if (tonicChoice === 'I6') {
      steps.push({ label: 'I6', root: rootName(0), atlasType: 'M', riemann: 'T3', midis: [b + 4, b + 12, b + 19, b + 24] });
    } else {
      steps.push({ label: 'I', root: rootName(0), atlasType: 'M', riemann: 'T', midis: [b, b + 12, b + 16, b + 19] });
      steps.push({ label: 'V4/3', root: rootName(7), atlasType: 'dom7', riemann: 'D(pass)', midis: [b + 2, b + 11, b + 17, b + 19] });
      steps.push({ label: 'I6', root: rootName(0), atlasType: 'M', riemann: 'T3', midis: [b + 4, b + 12, b + 19, b + 24] });
    }

    if (pdChoice === 'ii6') {
      steps.push({ label: 'ii6', root: rootName(2), atlasType: 'm', riemann: 'Sp3', midis: [b + 5, b + 14, b + 17, b + 21] });
    } else if (pdChoice === 'IV') {
      steps.push({ label: 'IV', root: rootName(5), atlasType: 'M', riemann: 'S', midis: [b + 5, b + 12, b + 17, b + 21] });
    } else {
      steps.push({ label: 'vi', root: rootName(9), atlasType: 'm', riemann: 'Tp', midis: [b + 9, b + 16, b + 21, b + 24] });
    }

    if (cadenceChoice === 'PC') {
      steps.push({ label: 'IV (Plagal)', root: rootName(5), atlasType: 'M', riemann: 'S', midis: [b + 5, b + 12, b + 17, b + 21] });
      steps.push({ label: 'I (PC)', root: rootName(0), atlasType: 'M', riemann: 'T', midis: [b, b + 12, b + 16, b + 19] });
      return steps;
    }

    if (domChoice === 'cad64_V7') {
      steps.push({ label: 'V6/4', root: rootName(0), atlasType: 'M', riemann: 'D[6/4]', midis: [b + 7, b + 12, b + 16, b + 19] });
      steps.push({ label: 'V7', root: rootName(7), atlasType: 'dom7', riemann: 'D7', midis: [b + 7, b + 11, b + 14, b + 17] });
    } else if (domChoice === 'V7') {
      steps.push({ label: 'V7', root: rootName(7), atlasType: 'dom7', riemann: 'D7', midis: [b + 7, b + 11, b + 14, b + 17] });
    } else {
      steps.push({ label: 'V', root: rootName(7), atlasType: 'M', riemann: 'D', midis: [b + 7, b + 11, b + 14, b + 19] });
    }

    if (cadenceChoice === 'PAC') {
      steps.push({ label: 'I (PAC)', root: rootName(0), atlasType: 'M', riemann: 'T (^1 sop)', midis: [b, b + 12, b + 16, b + 24] });
    } else if (cadenceChoice === 'IAC') {
      steps.push({ label: 'I (IAC)', root: rootName(0), atlasType: 'M', riemann: 'T (^3 sop)', midis: [b, b + 12, b + 19, b + 28] });
    } else if (cadenceChoice === 'DC') {
      steps.push({ label: 'vi (DC)', root: rootName(9), atlasType: 'm', riemann: 'Tp (doubled ^3)', midis: [b + 9, b + 12, b + 16, b + 24] });
    }
    return steps;
  }, [tonicPc, tonicChoice, pdChoice, domChoice, cadenceChoice, ks]);

  // ---- 2. DYNAMIC KEY SUSPENSIONS & INTERACTIVE PARTIMENTO REALIZER ----
  const [suspIdx, setSuspIdx] = useState(0);
  const transposedSuspensions = useMemo(() => buildTransposedSuspensionSpecs(activeKey), [activeKey]);

  const [schemaId, setSchemaId] = useState<PartimentoSchemaId>('prinner');
  const partimento = useMemo(() => buildPartimentoSchema(activeKey, schemaId), [activeKey, schemaId]);
  const [userSopranoOffset, setUserSopranoOffset] = useState<number[]>([0, 0, 0, 0]);
  const [partimentoChecked, setPartimentoChecked] = useState(false);

  useEffect(() => {
    setUserSopranoOffset(Array(partimento.bassDegrees.length).fill(0));
    setPartimentoChecked(false);
  }, [schemaId, activeKey, partimento.bassDegrees.length]);

  const userPartimentoScore = useMemo(() => {
    const model = partimento.score;
    const nextS = model.voices.S.map((ev, idx) => {
      if (!ev.pitch) return ev;
      const degOff = userSopranoOffset[idx] ?? 0;
      if (degOff === 0) return ev;
      const baseMidi = spelledPitchToMidi(ev.pitch);
      return { ...ev, pitch: spellMidiInKey(baseMidi + degOff, ks) };
    });
    return { ...model, voices: { ...model.voices, S: nextS } };
  }, [partimento.score, userSopranoOffset, ks]);

  // ---- 3. INTERACTIVE SPECIES 1-4 COUNTERPOINT + SATB GRAND STAFF ENGRAVER ----
  const [speciesProfile, setSpeciesProfile] = useState<
    'species_1' | 'species_2' | 'species_3' | 'species_4'
  >('species_1');
  const [speciesMode, setSpeciesMode] = useState<'major' | 'minor'>('major');
  const cfDegrees = [1, 2, 3, 4, 2, 1];
  const [cpDegrees, setCpDegrees] = useState<number[]>([8, 7, 5, 6, 7, 8]);
  const [speciesScore, setSpeciesScore] = useState<SatbScore | null>(null);
  const [speciesTick, setSpeciesTick] = useState(0);

  const degreeToMidi = (deg: number, baseOctave = 4, mode: 'major' | 'minor' = 'major') => {
    const zero = deg - 1;
    const oct = Math.floor(zero / 7);
    const rem = ((zero % 7) + 7) % 7;
    const offs = mode === 'minor' ? MINOR_SCALE_OFFSETS : MAJOR_SCALE_OFFSETS;
    return 12 * (baseOctave + 1 + oct) + tonicPc + offs[rem];
  };

  // Sync a 2-voice SatbScore whenever speciesProfile, speciesMode, cpDegrees or activeKey changes
  const generatedSpeciesScore = useMemo<SatbScore>(() => {
    const modeKs = getKeySignature(activeKey || 'C', speciesMode);
    const stepTicks =
      speciesProfile === 'species_1'
        ? TICKS_PER_QUARTER * 2
        : speciesProfile === 'species_2'
        ? TICKS_PER_QUARTER
        : speciesProfile === 'species_3'
        ? TICKS_PER_QUARTER / 2
        : TICKS_PER_QUARTER;

    const cfEvents = cfDegrees.map((deg, idx) => ({
      id: `cf_${idx}`,
      startTick: idx * TICKS_PER_QUARTER * 2,
      durationTicks: TICKS_PER_QUARTER * 2,
      pitch: spellMidiInKey(degreeToMidi(deg, 3, speciesMode), modeKs),
      locked: true
    }));

    const cpEvents: SatbScore['voices']['S'] = [];
    cfDegrees.forEach((_, idx) => {
      const baseTick = idx * TICKS_PER_QUARTER * 2;
      const baseDeg = cpDegrees[idx] ?? 8;
      if (speciesProfile === 'species_1') {
        cpEvents.push({
          id: `cp_${idx}_0`,
          startTick: baseTick,
          durationTicks: TICKS_PER_QUARTER * 2,
          pitch: spellMidiInKey(degreeToMidi(baseDeg, 4, speciesMode), modeKs)
        });
      } else if (speciesProfile === 'species_2') {
        cpEvents.push({
          id: `cp_${idx}_0`,
          startTick: baseTick,
          durationTicks: stepTicks,
          pitch: spellMidiInKey(degreeToMidi(baseDeg, 4, speciesMode), modeKs)
        });
        cpEvents.push({
          id: `cp_${idx}_1`,
          startTick: baseTick + stepTicks,
          durationTicks: stepTicks,
          pitch: spellMidiInKey(
            degreeToMidi(idx === cfDegrees.length - 1 ? baseDeg : Math.max(4, baseDeg - 1), 4, speciesMode),
            modeKs
          )
        });
      } else if (speciesProfile === 'species_3') {
        for (let q = 0; q < 4; q++) {
          cpEvents.push({
            id: `cp_${idx}_${q}`,
            startTick: baseTick + q * stepTicks,
            durationTicks: stepTicks,
            pitch: spellMidiInKey(
              degreeToMidi(baseDeg + (q === 1 ? 1 : q === 3 ? -1 : 0), 4, speciesMode),
              modeKs
            )
          });
        }
      } else {
        // Species 4: Syncopated suspension on strong half
        const tiedPitch = spellMidiInKey(degreeToMidi(baseDeg, 4, speciesMode), modeKs);
        cpEvents.push({
          id: `cp_${idx}_0`,
          startTick: baseTick,
          durationTicks: stepTicks,
          pitch: tiedPitch,
          tieFromPrev: idx > 0
        });
        cpEvents.push({
          id: `cp_${idx}_1`,
          startTick: baseTick + stepTicks,
          durationTicks: stepTicks,
          pitch: spellMidiInKey(degreeToMidi(Math.max(4, baseDeg - 1), 4, speciesMode), modeKs),
          tieToNext: idx < cfDegrees.length - 1
        });
      }
    });

    return createEmptySatbScore({
      id: `species_${speciesProfile}_${activeKey}_${speciesMode}`,
      title: `${speciesProfile.replace('_', ' ').toUpperCase()} (${activeKey} ${speciesMode})`,
      keySignature: modeKs,
      timeSignature: { numerator: 4, denominator: 4 },
      tempoBpm: 84,
      measureCount: 3,
      mode: 'two_voice_counterpoint',
      ruleProfile: speciesProfile as VoiceLeadingRuleProfile,
      voices: { S: cpEvents, A: [], T: [], B: cfEvents }
    });
  }, [speciesProfile, speciesMode, cpDegrees, activeKey, tonicPc]);

  useEffect(() => {
    setSpeciesScore(null);
  }, [generatedSpeciesScore]);

  const effectiveSpeciesScore = speciesScore || generatedSpeciesScore;
  const speciesReport = useMemo(
    () => evaluateSatbScore(effectiveSpeciesScore),
    [effectiveSpeciesScore]
  );

  // ---- 4. DYNAMIC INVERTIBLE COUNTERPOINT & TRUE 2-VOICE FUGUE EXPOSITION ----
  const [invInterval, setInvInterval] = useState<InversionInterval>(8);
  const [invCustomOffsets, setInvCustomOffsets] = useState<number[]>([4, 5, 7, 9, 7, 4]);
  const invLowerOffsets = [0, -3, -5, 0, -1, 0];
  const invUpperMidis = useMemo(
    () => invCustomOffsets.map(o => 60 + tonicPc + o),
    [invCustomOffsets, tonicPc]
  );
  const invLowerMidis = useMemo(
    () => invLowerOffsets.map(o => 60 + tonicPc + o),
    [tonicPc]
  );
  const invAnalysis = useMemo(
    () => analyzeInvertibleCounterpoint(invUpperMidis, invLowerMidis, invInterval),
    [invUpperMidis, invLowerMidis, invInterval]
  );

  const [fugueDegrees, setFugueDegrees] = useState<number[]>([1, 5, 6, 5, 4, 3, 2, 1]);
  const [fugueMode, setFugueMode] = useState<'minor' | 'major'>('minor');
  const fugueAnswer = useMemo(() => generateFugueAnswer(fugueDegrees), [fugueDegrees]);

  // ---- 5. DYNAMIC JAZZ CHORD-SCALE, TENSION TOGGLES & GUIDE-TONE SWAPPER ----
  const [selectedRoleIdx, setSelectedRoleIdx] = useState(1);
  const [activeTensionsMask, setActiveTensionsMask] = useState<Record<string, boolean>>({ '+9': true });
  const [includeAvoidClash, setIncludeAvoidClash] = useState(false);
  const [jazzTurnaroundMode, setJazzTurnaroundMode] = useState<
    'diatonic' | 'sec_dom' | 'tritone_sub' | 'backdoor'
  >('tritone_sub');

  const jazzTurnaround = useMemo(
    () => buildDynamicJazzTurnaround(activeKey, jazzTurnaroundMode),
    [activeKey, jazzTurnaroundMode]
  );

  const selectedRoleMidis = useMemo(() => {
    const role = CHORD_SCALE_DIATONIC_ROLES[selectedRoleIdx];
    const b = 48 + tonicPc;
    const core = role.offsets.map(o => b + o);
    const extras = role.tensionOffsets
      .filter(t => activeTensionsMask[t.label])
      .map(t => b + t.off);
    if (includeAvoidClash && role.avoidOffset !== null) {
      extras.push(b + role.avoidOffset);
    }
    return [...core, ...extras].sort((a, bMidi) => a - bMidi);
  }, [selectedRoleIdx, tonicPc, activeTensionsMask, includeAvoidClash]);

  // ---- 6. BARRY HARRIS 6TH-DIMINISHED & REAL C6 COPEDENT ESSAY LAB ----
  const [bhTab, setBhTab] = useState<'scale_melody' | 'psg_c6_essay'>('scale_melody');
  const [bhScaleType, setBhScaleType] = useState<BarryHarrisScaleType>('major_6_dim');
  const [bhStyle, setBhStyle] = useState<BarryHarrisVoicingStyle>('drop_2');
  const [borrowCount, setBorrowCount] = useState<1 | 2>(1);
  const [melodyIndices, setMelodyIndices] = useState<number[]>([0, 1, 2, 3, 4, 5, 6, 7]);

  const bhData = useMemo(
    () => buildBarryHarrisHarmonizedScale(activeKey, bhScaleType, bhStyle),
    [activeKey, bhScaleType, bhStyle]
  );
  const bhBorrowed = useMemo(
    () => borrowBarryHarrisDimTones(activeKey, bhScaleType, borrowCount),
    [activeKey, bhScaleType, borrowCount]
  );

  const c6EssayComputedVoicings = useMemo(() => {
    // Fret 0 = C6 root in key of C; transpose cleanly up the C6 neck to match activeKey
    const c6Fret = tonicPc;
    return C6_ESSAY_COPEDENT_PRESETS.map(item => {
      const act: Record<string, boolean> = {};
      item.mechs.forEach(m => {
        act[m] = true;
      });
      const inst = c6Engine.withActuatedState(act);
      const midis = item.stringIndices
        .map(sIdx => inst.getNoteAt(sIdx, c6Fret).note?.num)
        .filter((m): m is number => typeof m === 'number')
        .sort((a, bMidi) => a - bMidi);
      const noteNames = midis.map(m => formatSpelledPitch(spellMidiInKey(m, ks), 'unicode', false));
      return {
        ...item,
        fret: c6Fret,
        midis,
        noteNames,
        chordName: `${activeKey} · ${item.titleSuffix}`
      };
    });
  }, [c6Engine, tonicPc, ks, activeKey]);

  // ---- 7. FULL 12-KEY COKER 4-CYCLE PATTERN ENGINE (REAL BPM SCHEDULER) ----
  const [cokerPatternId, setCokerPatternId] = useState<CokerPatternId>('digital_1235');
  const [cokerStage, setCokerStage] = useState<1 | 2 | 3 | 4>(1);
  const [cokerBpm, setCokerBpm] = useState(120);
  const [cokerPlaying, setCokerPlaying] = useState(false);
  const [cokerActiveKeyIdx, setCokerActiveKeyIdx] = useState(0);

  const cokerAllTwelveCells = useMemo(() => {
    const cycleMap: Record<1 | 2 | 3 | 4, keyof typeof ROOT_MOTION_SEQUENCES> = {
      1: 'cycle_of_5ths',
      2: 'whole_step',
      3: 'minor_3rds',
      4: 'chromatic'
    };
    const rawSeq = ROOT_MOTION_SEQUENCES[cycleMap[cokerStage]] || ROOT_MOTION_SEQUENCES.cycle_of_5ths;
    const startIdx = Math.max(0, rawSeq.indexOf(activeKey));
    const orderedKeys = [...rawSeq.slice(startIdx), ...rawSeq.slice(0, startIdx)];
    return orderedKeys.map(k => {
      const dr = buildCokerFourCycleDrill(cokerPatternId, k, cokerStage, cokerBpm);
      const cell = dr.firstFourCells[0];
      return {
        keyCenter: k,
        noteNames: cell.noteNames,
        midis: cell.midis,
        meetsTempoGate: dr.meetsTempoGate
      };
    });
  }, [cokerPatternId, activeKey, cokerStage, cokerBpm]);

  useEffect(() => {
    if (!cokerPlaying) return;
    soundEngine.init();
    let idx = 0;
    const beatMs = (60 / Math.max(40, cokerBpm)) * 1000;
    const playStep = (kIdx: number) => {
      setCokerActiveKeyIdx(kIdx);
      const cell = cokerAllTwelveCells[kIdx];
      if (!cell) return;
      soundEngine.playMetronomeClick(true);
      const now = soundEngine.getCurrentAudioTime() + 0.02;
      cell.midis.forEach((m, nIdx) => {
        soundEngine.playNote(new Note(m), {
          audioTime: now + nIdx * (beatMs / 4000),
          duration: (beatMs / 4000) * 1.1,
          timbreOverride: 'pedal_steel',
          ignoreSatbMixer: true
        });
      });
    };
    playStep(0);
    const id = window.setInterval(() => {
      idx = (idx + 1) % 12;
      playStep(idx);
    }, beatMs);
    return () => window.clearInterval(id);
  }, [cokerPlaying, cokerBpm, cokerAllTwelveCells]);

  return (
    <div className="space-y-4 text-xs">
      {/* 1. DIATONIC PHRASE & CADENCE BUILDER (ENGRAVED STAFF/TAB + PEDALGOGUE BUS) */}
      {sandboxKind === 'diatonic_phrase_cadence' && (
        <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold text-sm text-[var(--pg-accent-amber)]">
                Interactive T → PD → D → T Phrase &amp; Cadence Builder ({activeKey})
              </div>
              <div className="text-[11px] text-[var(--pg-text-muted)]">
                Combine tonic expansions, predominants, cadential 6/4 &amp; Riemann clangs — engraved &amp; transferable to Voice-Leading / Nashville / Tab Studio.
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ConceptSendMenu
                payload={{
                  kind: 'progression',
                  title: `${activeKey} Phrase (${tonicChoice} → ${pdChoice} → ${cadenceChoice})`,
                  root: activeKey,
                  progressionSlots: phraseChords.map(c => ({
                    root: c.root,
                    type: c.atlasType,
                    label: c.label,
                    beats: 2,
                    midis: c.midis
                  })),
                  recommendedNeck: activeNeck
                }}
                label="Export Phrase ▾"
                compact
              />
              <button
                type="button"
                onClick={() => {
                  soundEngine.init();
                  const start = soundEngine.getCurrentAudioTime() + 0.04;
                  phraseChords.forEach((ch, idx) => {
                    ch.midis.forEach(m => {
                      soundEngine.playNote(new Note(m), {
                        audioTime: start + idx * 0.9,
                        duration: 0.85,
                        timbreOverride: 'warm_strings',
                        ignoreSatbMixer: true
                      });
                    });
                  });
                }}
                className="luthier-btn-primary px-3.5 py-1.5 rounded-lg font-bold inline-flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" /> Play Full Phrase ({phraseChords.length})
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <label className="space-y-1">
              <span className="text-[10px] font-bold text-[var(--pg-text-muted)]">1. Tonic Expansion</span>
              <select
                value={tonicChoice}
                onChange={e => setTonicChoice(e.target.value as typeof tonicChoice)}
                className="w-full px-2 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-semibold"
              >
                <option value="I">I (Root Tonic)</option>
                <option value="I6">I6 (1st Inv)</option>
                <option value="I_V43_I6">I – V4/3 – I6 (Voice Exchange)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold text-[var(--pg-text-muted)]">2. Predominant (PD)</span>
              <select
                value={pdChoice}
                onChange={e => setPdChoice(e.target.value as typeof pdChoice)}
                className="w-full px-2 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-semibold"
              >
                <option value="ii6">ii6 (Sp3 · ^4 Bass)</option>
                <option value="IV">IV (S · Subdominant)</option>
                <option value="vi">vi (Tp · Parallel)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold text-[var(--pg-text-muted)]">3. Dominant (D)</span>
              <select
                value={domChoice}
                onChange={e => setDomChoice(e.target.value as typeof domChoice)}
                className="w-full px-2 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-semibold"
              >
                <option value="cad64_V7">V6/4 → V7 (Cadential 6/4)</option>
                <option value="V7">V7 (Complete)</option>
                <option value="V">V (Triad)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-[10px] font-bold text-[var(--pg-text-muted)]">4. Cadence Goal</span>
              <select
                value={cadenceChoice}
                onChange={e => setCadenceChoice(e.target.value as typeof cadenceChoice)}
                className="w-full px-2 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-semibold"
              >
                <option value="PAC">PAC (^1 Soprano)</option>
                <option value="IAC">IAC (^3 Soprano)</option>
                <option value="DC">Deceptive (V→vi)</option>
                <option value="HC">Half Cadence (Stop on V)</option>
                <option value="PC">Plagal (IV→I)</option>
              </select>
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            {phraseChords.map((ch, idx) => (
              <button
                key={`${ch.label}_${idx}`}
                type="button"
                {...conceptToContextAttrs({
                  kind: 'chord',
                  title: `${ch.label} in ${activeKey}`,
                  subtitle: `Riemann: ${ch.riemann}`,
                  root: ch.root,
                  chordQuality: ch.atlasType,
                  midis: ch.midis,
                  recommendedNeck: activeNeck
                })}
                onClick={() => {
                  playMidis(ch.midis);
                  projectMidisToDock(ch.midis);
                }}
                className="min-w-[100px] rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-card)] hover:border-[var(--pg-border-accent)] p-2.5 text-left"
              >
                <div className="font-mono font-bold text-[var(--pg-accent-amber)]">{ch.label}</div>
                <div className="text-[10px] text-[var(--pg-text-muted)]">Riemann: {ch.riemann}</div>
                <div className="text-[9.5px] font-semibold mt-0.5 text-emerald-300">Click / Right-Click</div>
              </button>
            ))}
          </div>

          <ConservatoryMusicalFigure
            title={`Engraved ${activeKey} Phrase (${phraseChords.map(c => c.label).join(' → ')})`}
            chordSteps={phraseChords.map(c => ({ label: c.label, midis: c.midis, duration: 'h' }))}
            transposeFromC={false}
            activeKey={activeKey}
            psg={activePsg}
            neckId={activeNeck}
          />
        </div>
      )}

      {/* 2. DYNAMIC KEY SUSPENSIONS & INTERACTIVE PARTIMENTO BASS REALIZER */}
      {sandboxKind === 'satb_suspension_partimento' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
            <div className="font-bold text-sm text-[var(--pg-accent-amber)]">
              3-Stage Vocal Suspension Anatomizer ({activeKey})
            </div>
            <div className="flex flex-wrap gap-1.5">
              {transposedSuspensions.map((sp, i) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => setSuspIdx(i)}
                  className={`px-3 py-1.5 rounded-lg font-bold border ${
                    suspIdx === i
                      ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                      : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
                  }`}
                >
                  {sp.label}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-[var(--pg-text-muted)]">{transposedSuspensions[suspIdx].desc}</p>
            <ConservatoryMusicalFigure
              title={`${transposedSuspensions[suspIdx].label} in ${activeKey}`}
              chordSteps={[
                { label: '1. Prep', midis: transposedSuspensions[suspIdx].prep, duration: 'q' },
                { label: '2. Susp', midis: transposedSuspensions[suspIdx].susp, duration: 'q' },
                { label: '3. Res', midis: transposedSuspensions[suspIdx].res, duration: 'h' }
              ]}
              transposeFromC={false}
              activeKey={activeKey}
              psg={activePsg}
              neckId={activeNeck}
            />
          </div>

          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-bold text-sm text-[var(--pg-accent-amber)]">
                  Interactive Galant Partimento Realizer ({activeKey})
                </div>
                <div className="text-[11px] text-[var(--pg-text-muted)]">
                  {partimento.italianOrigin} — Locked Bass: {partimento.bassDegrees.join(' → ')}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  aria-label="Partimento Schema"
                  value={schemaId}
                  onChange={e => setSchemaId(e.target.value as PartimentoSchemaId)}
                  className="px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-bold"
                >
                  <option value="prinner">Prinner (^4–^3–^2–^1)</option>
                  <option value="romanesca">Romanesca</option>
                  <option value="monte">Monte (Rising Sequential)</option>
                  <option value="fonte">Fonte (ii→V/ii then I→V)</option>
                  <option value="quiescenza">Quiescenza (Post-Cadential)</option>
                  <option value="ascending_5_6">Ascending 5–6 Sequence</option>
                </select>
                <button
                  type="button"
                  onClick={() => onOpenScoreInSatbStudio(userPartimentoScore)}
                  className="luthier-btn-primary px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1"
                >
                  <Music className="w-3.5 h-3.5" /> Open in SATB Studio →
                </button>
              </div>
            </div>

            {/* Interactive Soprano Realizer Over Locked Bass */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {partimento.bassDegrees.map((bDeg, idx) => {
                const modS = partimento.score.voices.S[idx]?.pitch;
                const curS = userPartimentoScore.voices.S[idx]?.pitch;
                const off = userSopranoOffset[idx] ?? 0;
                return (
                  <div
                    key={`${bDeg}_${idx}`}
                    className={`rounded-lg border p-2.5 space-y-1.5 ${
                      partimentoChecked
                        ? off === 0
                          ? 'border-emerald-500/50 bg-emerald-500/10'
                          : 'border-amber-500/50 bg-amber-500/10'
                        : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span className="font-bold text-purple-300">Bass: {bDeg}</span>
                      <span className="text-[var(--pg-text-muted)]">
                        Fig: {partimento.figuredBass[idx] || '5/3'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setUserSopranoOffset(prev => prev.map((v, i) => (i === idx ? v - 1 : v)))
                        }
                        className="px-2 py-0.5 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] font-bold"
                      >
                        ↓
                      </button>
                      <span className="font-mono font-bold text-sky-300">
                        Sop: {curS ? formatSpelledPitch(curS, 'unicode', false) : '—'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setUserSopranoOffset(prev => prev.map((v, i) => (i === idx ? v + 1 : v)))
                        }
                        className="px-2 py-0.5 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] font-bold"
                      >
                        ↑
                      </button>
                    </div>
                    {partimentoChecked && modS && (
                      <div className="text-[9.5px] font-mono text-[var(--pg-text-muted)]">
                        Galant Model: {partimento.sopranoDegrees[idx]} ({formatSpelledPitch(modS, 'unicode', false)})
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-[11px] text-amber-300 font-semibold">{partimento.pedalSteelBridge}</div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const slices = partimento.bassDegrees.map((_, idx) => {
                      const midis = (['B', 'T', 'A', 'S'] as const)
                        .map(v => userPartimentoScore.voices[v][idx]?.pitch)
                        .filter((p): p is SpelledPitch => Boolean(p))
                        .map(p => spelledPitchToMidi(p));
                      return midis;
                    });
                    soundEngine.init();
                    const start = soundEngine.getCurrentAudioTime() + 0.04;
                    slices.forEach((arr, idx) =>
                      arr.forEach(m =>
                        soundEngine.playNote(new Note(m), {
                          audioTime: start + idx * 0.72,
                          duration: 0.68,
                          timbreOverride: 'grand_piano',
                          ignoreSatbMixer: true
                        })
                      )
                    );
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] font-bold inline-flex items-center gap-1"
                >
                  <Play className="w-3 h-3" /> Hear My Realization
                </button>
                <button
                  type="button"
                  onClick={() => setPartimentoChecked(true)}
                  className="px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-200 font-bold"
                >
                  Check Against Model
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. INTERACTIVE SPECIES 1-4 COUNTERPOINT + SATB GRAND STAFF & TAB */}
      {sandboxKind === 'species_counterpoint_lab' && (
        <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold text-sm text-[var(--pg-accent-amber)]">
                Interactive 2-Voice Species 1–4 Counterpoint Studio ({activeKey} {speciesMode})
              </div>
              <div className="text-[11px] text-[var(--pg-text-muted)]">
                Click the live Grand Staff or nudge upper counterpoint voices; audited in real time by the full Fux/Kennan voice-leading engine.
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <select
                aria-label="Counterpoint Species"
                value={speciesProfile}
                onChange={e => setSpeciesProfile(e.target.value as typeof speciesProfile)}
                className="px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-bold"
              >
                <option value="species_1">1st Species (1:1 Whole Notes)</option>
                <option value="species_2">2nd Species (2:1 Half Notes)</option>
                <option value="species_3">3rd Species (4:1 Quarter Notes)</option>
                <option value="species_4">4th Species (Syncopated Suspensions)</option>
              </select>
              <select
                aria-label="Counterpoint Mode"
                value={speciesMode}
                onChange={e => setSpeciesMode(e.target.value as 'major' | 'minor')}
                className="px-2 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-bold"
              >
                <option value="major">Major</option>
                <option value="minor">Minor</option>
              </select>
              <ConceptSendMenu
                payload={{
                  kind: 'score',
                  title: `${activeKey} ${speciesProfile} Counterpoint`,
                  root: activeKey,
                  satbScore: effectiveSpeciesScore,
                  recommendedNeck: activeNeck
                }}
                label="Open Score In ▾"
                compact
              />
            </div>
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {cfDegrees.map((cf, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-2 text-center space-y-1"
              >
                <div className="text-[10px] text-[var(--pg-text-muted)]">Bar {idx + 1} (CF: ^{cf})</div>
                <div className="flex items-center justify-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setCpDegrees(prev => prev.map((v, i) => (i === idx ? Math.min(12, v + 1) : v)))
                    }
                    className="px-2 py-0.5 rounded bg-[var(--pg-bg-elevated)] border border-[var(--pg-border)] font-bold"
                  >
                    ↑
                  </button>
                  <span className="font-mono font-bold text-[var(--pg-accent-amber)] w-7">
                    ^{cpDegrees[idx]}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCpDegrees(prev => prev.map((v, i) => (i === idx ? Math.max(4, v - 1) : v)))
                    }
                    className="px-2 py-0.5 rounded bg-[var(--pg-bg-elevated)] border border-[var(--pg-border)] font-bold"
                  >
                    ↓
                  </button>
                </div>
              </div>
            ))}
          </div>

          <SatbGrandStaffEngraver
            score={effectiveSpeciesScore}
            diagnostics={speciesReport.diagnostics}
            activeVoice="S"
            selectedTick={speciesTick}
            interactive
            showFiguredBass={false}
            showRomanNumerals={false}
            showVoiceThreads
            onSelectTick={setSpeciesTick}
            onPlaceNote={(voice, tick, pitch) => {
              if (voice !== 'S') return;
              setSpeciesScore(prev =>
                upsertVoiceEvent(prev || generatedSpeciesScore, 'S', {
                  id: `S_edit_${tick}`,
                  startTick: tick,
                  durationTicks:
                    speciesProfile === 'species_1'
                      ? TICKS_PER_QUARTER * 2
                      : speciesProfile === 'species_3'
                      ? TICKS_PER_QUARTER / 2
                      : TICKS_PER_QUARTER,
                  pitch
                })
              );
            }}
          />

          {speciesReport.diagnostics.length === 0 ? (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 p-3 text-emerald-200 font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              Clean {speciesProfile.replace('_', ' ')} Counterpoint! Score passed all Fux/Kennan voice-leading rules.
            </div>
          ) : (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/15 p-3 space-y-1 text-rose-200">
              {speciesReport.diagnostics.slice(0, 5).map((d, i) => (
                <div key={`${d.id}_${i}`} className="flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>
                    <strong>{d.title}:</strong> {d.explanation}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. DYNAMIC INVERTIBLE COUNTERPOINT FLIPPER & TRUE 2-VOICE FUGUE EXPOSITION */}
      {sandboxKind === 'invertible_fugue_composer' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-sm text-[var(--pg-accent-amber)]">
                Invertible Counterpoint Flipper ({activeKey})
              </span>
              <div className="flex gap-1">
                {([8, 10, 12] as const).map(iv => (
                  <button
                    key={iv}
                    type="button"
                    onClick={() => setInvInterval(iv)}
                    className={`px-2.5 py-1 rounded border font-bold ${
                      invInterval === iv
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                        : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
                    }`}
                  >
                    @{iv}th
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-6 gap-1">
              {invUpperMidis.map((midi, i) => {
                const pair = invAnalysis.intervalPairs[i];
                return (
                  <div key={i} className="rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-1.5 text-center space-y-1">
                    <button
                      type="button"
                      onClick={() =>
                        setInvCustomOffsets(prev => prev.map((m, idx) => (idx === i ? m + 1 : m)))
                      }
                      className="w-full text-[10px] rounded bg-[var(--pg-bg-elevated)] font-bold"
                    >
                      +
                    </button>
                    <div className="font-mono text-[10px] font-bold">
                      {formatSpelledPitch(spellMidiInKey(midi, ks), 'unicode', false)}
                    </div>
                    <div className="text-[9px] font-mono text-[var(--pg-accent-amber)]">
                      {pair ? `${pair.originalInterval}→${pair.invertedInterval}` : ''}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setInvCustomOffsets(prev => prev.map((m, idx) => (idx === i ? m - 1 : m)))
                      }
                      className="w-full text-[10px] rounded bg-[var(--pg-bg-elevated)] font-bold"
                    >
                      −
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.init();
                  const start = soundEngine.getCurrentAudioTime() + 0.04;
                  invUpperMidis.forEach((up, i) => {
                    soundEngine.playNote(new Note(up), { audioTime: start + i * 0.55, duration: 0.5, timbreOverride: 'pedal_steel', ignoreSatbMixer: true });
                    soundEngine.playNote(new Note(invLowerMidis[i]), { audioTime: start + i * 0.55, duration: 0.5, timbreOverride: 'warm_strings', ignoreSatbMixer: true });
                  });
                }}
                className="px-3 py-1.5 rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] font-bold inline-flex items-center gap-1"
              >
                <Play className="w-3.5 h-3.5" /> Hear Original
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.init();
                  const shift = invInterval === 8 ? 12 : invInterval === 10 ? 16 : 19;
                  const start = soundEngine.getCurrentAudioTime() + 0.04;
                  invUpperMidis.forEach((up, i) => {
                    soundEngine.playNote(new Note(invLowerMidis[i] + shift), { audioTime: start + i * 0.55, duration: 0.5, timbreOverride: 'pedal_steel', ignoreSatbMixer: true });
                    soundEngine.playNote(new Note(up), { audioTime: start + i * 0.55, duration: 0.5, timbreOverride: 'warm_strings', ignoreSatbMixer: true });
                  });
                }}
                className="luthier-btn-primary px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1"
              >
                <ArrowUpDown className="w-3.5 h-3.5" /> Hear Inverted (@{invInterval}th)
              </button>
            </div>

            <div className="text-[11px] rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-2.5">
              {invAnalysis.isClean ? (
                <span className="text-emerald-300 font-bold">Cleanly Invertible at the {invInterval}th!</span>
              ) : (
                <span className="text-rose-300 font-bold">{invAnalysis.issues.join(' ')}</span>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-sm text-[var(--pg-accent-amber)]">
                Fugue Subject + Answer + Overlapping Countersubject
              </span>
              <select
                aria-label="Fugue Mode"
                value={fugueMode}
                onChange={e => setFugueMode(e.target.value as 'minor' | 'major')}
                className="px-2 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-bold"
              >
                <option value="minor">Minor</option>
                <option value="major">Major</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-1 items-center">
              <span className="text-[10px] text-[var(--pg-text-muted)] mr-1">Edit Subject:</span>
              {[1, 2, 3, 4, 5, 6, 7].map(d => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setFugueDegrees(prev => [...prev.slice(-7), d])}
                  className="px-2 py-1 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] font-mono font-bold hover:border-[var(--pg-border-accent)]"
                >
                  +^{d}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setFugueDegrees([1, 5, 6, 5, 4, 3, 2, 1])}
                className="px-2 py-1 rounded border border-[var(--pg-border)] text-[10px] underline"
              >
                Reset
              </button>
            </div>

            <div className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-2.5 space-y-1 text-[11px]">
              <div>
                <strong>Subject (Tonic):</strong> ^{fugueAnswer.subjectDegrees.join(' – ^')}
              </div>
              <div>
                <strong>{fugueAnswer.answerType.toUpperCase()} Answer (Dominant):</strong> ^{fugueAnswer.answerDegrees.join(' – ^')}
              </div>
              <div className="text-[var(--pg-text-muted)]">{fugueAnswer.explanation}</div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.init();
                  const sMidis = fugueAnswer.subjectDegrees.map(d => degreeToMidi(d, 4, fugueMode));
                  const aMidis = fugueAnswer.answerDegrees.map(d => degreeToMidi(d, 4, fugueMode) + 7);
                  // Synthesize contrary-motion countersubject against Answer
                  const csMidis = sMidis.map((m, i) => 60 + tonicPc + (i % 2 === 0 ? 4 : 2));
                  const start = soundEngine.getCurrentAudioTime() + 0.04;
                  sMidis.forEach((m, i) =>
                    soundEngine.playNote(new Note(m), { audioTime: start + i * 0.34, duration: 0.32, timbreOverride: 'warm_strings', ignoreSatbMixer: true })
                  );
                  const ansStart = start + sMidis.length * 0.34;
                  aMidis.forEach((m, i) => {
                    soundEngine.playNote(new Note(m), { audioTime: ansStart + i * 0.34, duration: 0.32, timbreOverride: 'pedal_steel', ignoreSatbMixer: true });
                    soundEngine.playNote(new Note(csMidis[i % csMidis.length]), { audioTime: ansStart + i * 0.34, duration: 0.32, timbreOverride: 'warm_strings', ignoreSatbMixer: true });
                  });
                }}
                className="px-3 py-1.5 rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] font-bold inline-flex items-center gap-1"
              >
                <Play className="w-3.5 h-3.5" /> Play 2-Voice Polyphonic Exposition
              </button>
              <button
                type="button"
                onClick={() =>
                  onOpenScoreInSatbStudio(
                    buildThreeVoiceFugueExpositionScore(activeKey, fugueMode).score
                  )
                }
                className="luthier-btn-primary px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5" /> Open 3-Voice Fugue in SATB →
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. DYNAMIC JAZZ CHORD-SCALE, TENSION TOGGLES & GUIDE-TONE SWAPPER */}
      {sandboxKind === 'jazz_chord_scale_guide' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-sm text-[var(--pg-accent-amber)]">
                Diatonic Chord-Scale, Individual Tensions &amp; Avoid-Note Tester ({activeKey})
              </div>
              <ConceptSendMenu
                payload={{
                  kind: 'scale',
                  title: `${activeKey} ${CHORD_SCALE_DIATONIC_ROLES[selectedRoleIdx].mode}`,
                  root: activeKey,
                  scaleType: CHORD_SCALE_DIATONIC_ROLES[selectedRoleIdx].modeKey,
                  midis: selectedRoleMidis,
                  recommendedNeck: activeNeck
                }}
                label="Open Mode in Scale Maps ▾"
                compact
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-7 gap-1.5">
              {CHORD_SCALE_DIATONIC_ROLES.map((role, idx) => (
                <button
                  key={role.roman}
                  type="button"
                  onClick={() => {
                    setSelectedRoleIdx(idx);
                    const b = 48 + tonicPc;
                    const chord = role.offsets.map(o => b + o);
                    playMidis(chord, false);
                    projectMidisToDock(chord);
                  }}
                  className={`p-2 rounded-lg border text-left ${
                    selectedRoleIdx === idx
                      ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] font-bold'
                      : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)]'
                  }`}
                >
                  <div className="font-mono text-[var(--pg-accent-amber)]">{role.roman}</div>
                  <div className="text-[10px]">{role.mode}</div>
                </button>
              ))}
            </div>

            <div className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-3 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-bold">Layer Tensions:</span>
                {CHORD_SCALE_DIATONIC_ROLES[selectedRoleIdx].tensionOffsets.map(t => (
                  <button
                    key={t.label}
                    type="button"
                    onClick={() =>
                      setActiveTensionsMask(prev => ({ ...prev, [t.label]: !prev[t.label] }))
                    }
                    className={`px-2 py-0.5 rounded border font-mono font-bold ${
                      activeTensionsMask[t.label]
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200'
                        : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
                {CHORD_SCALE_DIATONIC_ROLES[selectedRoleIdx].avoidOffset !== null && (
                  <button
                    type="button"
                    onClick={() => setIncludeAvoidClash(v => !v)}
                    className={`px-2 py-0.5 rounded border font-mono font-bold ${
                      includeAvoidClash
                        ? 'bg-rose-500/20 border-rose-500/50 text-rose-200'
                        : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)] text-amber-300'
                    }`}
                  >
                    {includeAvoidClash ? 'Avoid Clash ON!' : `Test Avoid (${CHORD_SCALE_DIATONIC_ROLES[selectedRoleIdx].avoidLabel})`}
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => playMidis(selectedRoleMidis, false)}
                className="luthier-btn-primary px-3 py-1 rounded font-bold inline-flex items-center gap-1"
              >
                <Volume2 className="w-3.5 h-3.5" /> Audition Stack
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-sm text-[var(--pg-accent-amber)]">
                3rd ↔ 7th Dynamic Guide-Tone &amp; Substitution Swapper ({activeKey})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'diatonic', label: 'Diatonic ii–V–I' },
                    { id: 'sec_dom', label: 'Secondary Dom V7/ii' },
                    { id: 'tritone_sub', label: 'Tritone Sub (subV7)' },
                    { id: 'backdoor', label: 'Backdoor (♭VII7→I)' }
                  ] as const
                ).map(t => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setJazzTurnaroundMode(t.id)}
                    className={`px-2.5 py-1 rounded-lg font-bold border ${
                      jazzTurnaroundMode === t.id
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                        : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {jazzTurnaround.map(step => (
                <button
                  key={step.symbol}
                  type="button"
                  {...conceptToContextAttrs({
                    kind: 'chord',
                    title: step.symbol,
                    subtitle: step.guide,
                    root: step.root,
                    chordQuality: step.atlasType,
                    midis: step.midis,
                    recommendedNeck: activeNeck
                  })}
                  onClick={() => {
                    playMidis(step.midis);
                    projectMidisToDock(step.midis);
                  }}
                  className="min-w-[140px] rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-card)] hover:border-[var(--pg-border-accent)] p-3 text-left"
                >
                  <div className="font-mono font-bold text-[var(--pg-accent-amber)]">{step.symbol}</div>
                  <div className="text-[10px] text-[var(--pg-text-muted)]">Guide: {step.guide}</div>
                </button>
              ))}
              <ConceptSendMenu
                payload={{
                  kind: 'progression',
                  title: `${activeKey} ${jazzTurnaroundMode} Turnaround`,
                  root: activeKey,
                  progressionSlots: jazzTurnaround.map(st => ({
                    root: st.root,
                    type: st.atlasType,
                    label: st.symbol,
                    beats: 2,
                    midis: st.midis
                  })),
                  recommendedNeck: activeNeck
                }}
                label="Send Turnaround ▾"
                compact
              />
            </div>

            <ConservatoryMusicalFigure
              title={`${activeKey} Turnaround (${jazzTurnaround.map(s => s.symbol).join(' → ')})`}
              chordSteps={jazzTurnaround.map(s => ({ label: s.symbol, midis: s.midis, duration: 'h' }))}
              transposeFromC={false}
              activeKey={activeKey}
              psg={activePsg}
              neckId={activeNeck}
            />
          </div>
        </div>
      )}

      {/* 6. FLAGSHIP BARRY HARRIS "6 DIMINISHED 4 PSG" & COPEDENT-DRIVEN "C6 ESSAY" LAB */}
      {sandboxKind === 'barry_harris_psg_c6' && (
        <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--pg-border)] pb-2.5">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setBhTab('scale_melody')}
                className={`px-3 py-1.5 rounded-lg font-bold border ${
                  bhTab === 'scale_melody'
                    ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                    : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
                }`}
              >
                Tab A: 6th-Diminished Scale &amp; Melody Harmonizer
              </button>
              <button
                type="button"
                onClick={() => setBhTab('psg_c6_essay')}
                className={`px-3 py-1.5 rounded-lg font-bold border ${
                  bhTab === 'psg_c6_essay'
                    ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                    : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
                }`}
              >
                Tab B: Live C6 Copedent &amp; 6 Diminished 4 PSG Atlas
              </button>
            </div>
            <ConceptSendMenu
              payload={{
                kind: 'scale',
                title: `Barry Harris ${bhScaleType} (${activeKey})`,
                root: activeKey,
                scaleType: bhScaleType,
                fourStrEngine: 'bh6dim',
                scaleView: 'bh4note',
                recommendedNeck: activeNeck
              }}
              label="Open BH in Scale Maps ▾"
              compact
            />
          </div>

          {bhTab === 'scale_melody' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  <select
                    aria-label="Barry Harris Scale"
                    value={bhScaleType}
                    onChange={e => setBhScaleType(e.target.value as BarryHarrisScaleType)}
                    className="px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-bold"
                  >
                    <option value="major_6_dim">Major 6th-Diminished (1–2–3–4–5–♯5–6–7)</option>
                    <option value="minor_6_dim">Minor 6th-Diminished</option>
                    <option value="dom7_dim">Dominant 7th-Diminished</option>
                  </select>
                  <select
                    aria-label="Voicing Style"
                    value={bhStyle}
                    onChange={e => setBhStyle(e.target.value as BarryHarrisVoicingStyle)}
                    className="px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-bold"
                  >
                    <option value="drop_2">Drop-2 (Steel C6/E9 Ergonomic)</option>
                    <option value="close_4way">Close 4-Way Block</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    soundEngine.init();
                    const start = soundEngine.getCurrentAudioTime() + 0.04;
                    melodyIndices.forEach((stepIdx, beat) => {
                      const step = bhData.steps[stepIdx];
                      if (!step) return;
                      step.midis.forEach((m: number) =>
                        soundEngine.playNote(new Note(m), {
                          audioTime: start + beat * 0.55,
                          duration: 0.5,
                          timbreOverride: 'pedal_steel',
                          ignoreSatbMixer: true
                        })
                      );
                    });
                  }}
                  className="luthier-btn-primary px-3.5 py-1.5 rounded-lg font-bold inline-flex items-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" /> Play Harmonized Scale ({melodyIndices.length})
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                {bhData.steps.map((step, i) => (
                  <button
                    key={`${step.scaleDegreeLabel}_${i}`}
                    type="button"
                    {...conceptToContextAttrs({
                      kind: 'chord',
                      title: `${step.chordSymbol} (BH Step ${step.scaleDegreeLabel})`,
                      root: activeKey,
                      chordQuality: step.chordFunction === 'tonic_6th' ? '6' : 'dim7',
                      midis: step.midis,
                      recommendedNeck: activeNeck
                    })}
                    onClick={() => {
                      playMidis(step.midis);
                      onProjectVoicesToDock({
                        B: step.pitches[0] || null,
                        T: step.pitches[1] || null,
                        A: step.pitches[2] || null,
                        S: step.pitches[3] || null
                      });
                      setMelodyIndices(prev => [...prev.slice(-7), i]);
                    }}
                    className={`rounded-xl border p-2.5 text-left transition space-y-1 ${
                      step.chordFunction === 'tonic_6th'
                        ? 'border-amber-500/40 bg-amber-500/10'
                        : 'border-sky-500/40 bg-sky-500/10'
                    }`}
                  >
                    <div className="font-mono font-bold text-[var(--pg-accent-amber)]">
                      {step.scaleDegreeLabel} ·{' '}
                      {step.pitches[3] ? formatSpelledPitch(step.pitches[3], 'unicode', false) : ''}
                    </div>
                    <div className="font-bold text-[11px]">{step.chordSymbol}</div>
                    <div className="text-[9px] text-[var(--pg-text-muted)]">
                      {step.chordFunction === 'tonic_6th' ? 'Tonic 6th Inv' : 'Dim7 Passing'}
                    </div>
                  </button>
                ))}
              </div>

              <ConservatoryMusicalFigure
                title={`Engraved Barry Harris ${bhStyle === 'drop_2' ? 'Drop-2' : 'Close'} 8-Chord Harmonized Scale (${activeKey})`}
                chordSteps={melodyIndices
                  .map(i => bhData.steps[i])
                  .filter(Boolean)
                  .map(st => ({ label: st.chordSymbol, midis: st.midis, duration: 'q' }))}
                transposeFromC={false}
                activeKey={activeKey}
                psg={activePsg}
                neckId={activeNeck}
              />

              <div className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-emerald-300">
                    Borrowed Diminished Passing Hybrids (Swap {borrowCount} Tone{borrowCount > 1 ? 's' : ''})
                  </span>
                  <div className="flex gap-1.5">
                    {([1, 2] as const).map(cnt => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setBorrowCount(cnt)}
                        className={`px-2.5 py-1 rounded border text-[11px] font-bold ${
                          borrowCount === cnt
                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-200'
                            : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)]'
                        }`}
                      >
                        Borrow {cnt}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="font-mono font-bold text-[var(--pg-accent-amber)]">
                      {bhBorrowed.chordLabel} ({bhBorrowed.pitches.map(p => formatSpelledPitch(p, 'unicode', false)).join(' – ')})
                    </div>
                    <div className="text-[10px] text-[var(--pg-text-muted)]">
                      {bhBorrowed.explanation} — <em>{bhBorrowed.pedalSteelTip}</em>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <ConceptSendMenu
                      payload={{
                        kind: 'chord',
                        title: bhBorrowed.chordLabel,
                        root: activeKey,
                        midis: bhBorrowed.midis,
                        recommendedNeck: activeNeck
                      }}
                      label="Send ▾"
                      compact
                    />
                    <button
                      type="button"
                      onClick={() => {
                        playMidis(bhBorrowed.midis);
                        onProjectVoicesToDock({
                          B: bhBorrowed.pitches[0] || null,
                          T: bhBorrowed.pitches[1] || null,
                          A: bhBorrowed.pitches[2] || null,
                          S: bhBorrowed.pitches[3] || null
                        });
                      }}
                      className="px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-200 font-bold"
                    >
                      Hear &amp; Project Hybrid
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {bhTab === 'psg_c6_essay' && (
            <div className="space-y-3">
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] space-y-1">
                <div className="font-bold text-amber-300">
                  Live C6 Copedent Atlas (&ldquo;6 Diminished 4 PSG&rdquo; &amp; &ldquo;C6 Essay&rdquo; @ Fret {tonicPc} for Key of {activeKey})
                </div>
                <p>
                  Computed directly from Pedalgogue&rsquo;s C6 <code>PedalSteelGuitar</code> engine (`P5–P8`, `RKL`, `RKR`). Click any voicing to hear &amp; project — or right-click to open directly on the C6 neck in <strong>Chord Identifier</strong> or <strong>Tab Studio</strong>!
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                {c6EssayComputedVoicings.map(v => (
                  <button
                    key={v.id}
                    type="button"
                    {...conceptToContextAttrs({
                      kind: 'chord',
                      title: `${v.chordName} (${v.mechanismLabel})`,
                      subtitle: `Fret ${v.fret} · ${v.noteNames.join('-')}`,
                      root: activeKey,
                      chordQuality: v.atlasType,
                      midis: v.midis,
                      recommendedNeck: 'c6',
                      fret: v.fret,
                      mechs: v.mechs,
                      stringIndices: v.stringIndices
                    })}
                    onClick={() => {
                      playMidis(v.midis, false);
                      projectMidisToDock(v.midis);
                    }}
                    className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-card)] hover:border-[var(--pg-border-accent)] p-3 text-left space-y-1"
                  >
                    <div className="text-[10px] font-mono font-bold text-[var(--pg-accent-amber)] flex items-center justify-between gap-1">
                      <span className="inline-flex items-center gap-1"><Sliders className="w-3 h-3" /> {v.mechanismLabel}</span>
                      <span>F{v.fret}</span>
                    </div>
                    <div className="font-bold">{v.chordName}</div>
                    <div className="font-mono text-[10px] text-emerald-300">
                      {v.noteNames.join(' – ')}
                    </div>
                    <div className="text-[10px] text-[var(--pg-text-muted)] leading-snug">
                      {v.notesDesc}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 7. FULL 12-KEY COKER 4-CYCLE PATTERN ENGINE (LOCKED TO REAL BPM SCHEDULER) */}
      {sandboxKind === 'coker_four_cycle_engine' && (
        <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold text-sm text-[var(--pg-accent-amber)]">
                Full 12-Key Coker 4-Stage Pattern Engine ({activeKey} Start)
              </div>
              <div className="text-[11px] text-[var(--pg-text-muted)]">
                Continuous 12-key play-along locked to real ♩={cokerBpm} BPM across all 4 cycles + exportable etude.
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Coker Pattern"
                value={cokerPatternId}
                onChange={e => setCokerPatternId(e.target.value as CokerPatternId)}
                className="px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-bold"
              >
                <option value="digital_1235">Digital 1–2–3–5 Cell</option>
                <option value="bh_dim_pivot">Barry Harris Dim Pivot</option>
                <option value="bebop_enclosure">Bebop Enclosure → 3rd</option>
                <option value="ii_v_guide_thread">Guide-Tone 3–5–7–9 Arpeggio</option>
              </select>
              <span
                className={`font-mono font-bold px-2 py-1 rounded border ${
                  cokerBpm >= 120
                    ? 'border-emerald-500/40 bg-emerald-500/20 text-emerald-300'
                    : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                }`}
              >
                ♩={cokerBpm} {cokerBpm >= 120 ? 'Gate ✓' : 'Ramp'}
              </span>
              <input
                type="range"
                aria-label="Coker Pattern BPM"
                min={60}
                max={144}
                value={cokerBpm}
                onChange={e => setCokerBpm(Number(e.target.value))}
                className="w-20 accent-[var(--pg-accent-amber)]"
              />
              <button
                type="button"
                onClick={() => setCokerPlaying(p => !p)}
                className="luthier-btn-primary px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1"
              >
                {cokerPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {cokerPlaying ? 'Stop Loop' : 'Play All 12 Keys'}
              </button>
              <ConceptSendMenu
                payload={{
                  kind: 'pattern',
                  title: `12-Key Coker Stage ${cokerStage} Etude (${cokerPatternId})`,
                  root: activeKey,
                  bpm: cokerBpm,
                  progressionSlots: cokerAllTwelveCells.slice(0, 8).map(c => ({
                    root: c.keyCenter,
                    type: 'M7',
                    label: `${c.keyCenter}`,
                    beats: 2,
                    midis: c.midis
                  })),
                  midis: cokerAllTwelveCells.flatMap(c => c.midis),
                  recommendedNeck: activeNeck
                }}
                label="Export Etude ▾"
                compact
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {([1, 2, 3, 4] as const).map(st => (
              <button
                key={st}
                type="button"
                onClick={() => setCokerStage(st)}
                className={`px-3 py-1.5 rounded-lg font-bold border ${
                  cokerStage === st
                    ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                    : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
                }`}
              >
                Stage {st}: {st === 1 ? '5ths' : st === 2 ? 'Whole-Step' : st === 3 ? 'Minor 3rds' : 'Chromatic'}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
            {cokerAllTwelveCells.map((cell, i) => (
              <button
                key={`${cell.keyCenter}_${i}`}
                type="button"
                {...conceptToContextAttrs({
                  kind: 'pattern',
                  title: `${cell.keyCenter} · ${cell.noteNames.join('–')}`,
                  root: cell.keyCenter,
                  midis: cell.midis,
                  recommendedNeck: activeNeck
                })}
                onClick={() => {
                  setCokerActiveKeyIdx(i);
                  playMidis(cell.midis, true);
                  projectMidisToDock(cell.midis);
                }}
                className={`rounded-lg border p-2.5 text-left transition ${
                  cokerPlaying && cokerActiveKeyIdx === i
                    ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold shadow'
                    : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)] hover:border-[var(--pg-border-accent)]'
                }`}
              >
                <div className="font-mono font-bold">
                  #{i + 1} · {cell.keyCenter}
                </div>
                <div className="text-[10.5px] font-semibold truncate">{cell.noteNames.join(' – ')}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
