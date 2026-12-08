// ============================================================================
// PEDALGOGUE CONSERVATORY — INTERACTIVE TIER 2 SANDBOX & PLAYGROUND SUITE
// Dedicated Stage 4 hands-on labs for THEO 301–303 & AURL 301–302:
//   1. Aug6 & Enharmonic Pivots (Staff/Tab) + 2D Schoenberg Regions Pivot Builder
//   2. Caplin Form Real Music Player + Belkin Dynamic Sculptor + Editable Grundgestalt
//   3. Modal Vamp Studio + Triad-Pair & Slonimsky Equal-Division Sequencer
//   4. Dobbins Multi-Chord Linear Horn Soli Arranger (Editable Lines + C6 Tab)
//   5. Symmetrical Ear + Live Dual-Layer Bergonzi Vol. 4 + Full 16-Bar Blackout Groove
// ============================================================================

import React, { useEffect, useMemo, useState } from 'react';
import {
  Eye,
  EyeOff,
  HelpCircle,
  Music,
  Play,
  Sliders,
  Sparkles,
  Square,
  Volume2,
  VolumeX
} from 'lucide-react';
import { NeckType } from '../../types/pedalSteel';
import { Tier2SandboxKind } from '../classroomRouter';
import { soundEngine } from '../../services/soundEngine';
import { Note, PedalSteelGuitar } from '../../utils/musicTheory';
import { DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY } from '../../constants/copedents';
import {
  formatSpelledPitch,
  getKeySignature,
  NATURAL_PC,
  SpelledPitch,
  spellChordStrict,
  spelledPitchToMidi,
  spellMidiInKey
} from '../../theory/spelledPitch';
import {
  createEmptySatbScore,
  SatbScore,
  SatbVoiceId,
  TICKS_PER_QUARTER
} from '../../theory/satbScoreModel';
import {
  analyzeModalGravity,
  BelkinTensionPoint,
  buildAugmentedSixthResolution,
  buildBergonziOddGrouping,
  buildDobbinsHornVoicing,
  buildDropInBlackoutSchedule,
  buildEnharmonicPivotDemo,
  buildTriadPairAndPolychord,
  CAPLIN_FORM_ARCHETYPES,
  CaplinArchetypeId,
  ChromaticResolutionKind,
  computeSchoenbergRegionMap,
  DropInFormId,
  evaluateBelkinCurveBalance,
  ModalGravityMode,
  SchoenbergDistanceClass,
  TriadPairKind
} from '../../theory/chromaticAndFormEngine';
import { ConservatoryMusicalFigure } from './ConservatoryMusicalFigure';
import { ConceptSendMenu } from './ConceptSendMenu';
import { conceptToContextAttrs } from '../conservatoryConceptBus';

interface Tier2SandboxesPanelProps {
  sandboxKind: Tier2SandboxKind;
  activeKey: string;
  activeNeck: NeckType;
  psg?: PedalSteelGuitar;
  onOpenScoreInSatbStudio: (score: SatbScore) => void;
  onProjectVoicesToDock: (voices: Partial<Record<SatbVoiceId, SpelledPitch | null>>) => void;
}

const DISTANCE_COLORS: Record<SchoenbergDistanceClass, string> = {
  direct_close: 'border-emerald-500/50 bg-emerald-500/15 text-emerald-200',
  indirect_close: 'border-sky-500/40 bg-sky-500/15 text-sky-200',
  indirect: 'border-amber-500/40 bg-amber-500/15 text-amber-200',
  indirect_remote: 'border-orange-500/40 bg-orange-500/15 text-orange-200',
  distant: 'border-rose-500/40 bg-rose-500/15 text-rose-200'
};

const SYMMETRICAL_EAR_CATALOG = [
  { id: 'whole_tone', scaleMapKey: 'wholeTone', label: 'Whole-Tone (2–2–2–2–2–2)', offsets: [0, 2, 4, 6, 8, 10, 12], cue: 'Floaty ♯5 symmetry (no P4/P5).' },
  { id: 'octatonic_hw', scaleMapKey: 'halfWholeDim', label: 'Half-Whole Octatonic (Dom13♭9♯9)', offsets: [0, 1, 3, 4, 6, 7, 9, 10, 12], cue: 'Starts half step up; keeps P5 & nat 13.' },
  { id: 'octatonic_wh', scaleMapKey: 'wholeHalfDim', label: 'Whole-Half Octatonic (°7)', offsets: [0, 2, 3, 5, 6, 8, 9, 11, 12], cue: 'Starts whole step up; classic over Diminished 7.' },
  { id: 'altered', scaleMapKey: 'altered', label: 'Altered / Super-Locrian (7alt)', offsets: [0, 1, 3, 4, 6, 8, 10, 12], cue: 'Melodic minor mode 7; ♭9, ♯9, ♯11, ♭13.' },
  { id: 'lydian_aug', scaleMapKey: 'lydianAugmented', label: 'Lydian Augmented (Maj7♯5♯11)', offsets: [0, 2, 4, 6, 8, 9, 11, 12], cue: 'Melodic minor mode 3; raised ♯4 and ♯5.' }
] as const;

const MAJOR_SCALE_OFFS = [0, 2, 4, 5, 7, 9, 11];

const DOBBINS_LINEAR_PRESETS: Array<{
  id: 'ii_v_i' | 'minor_ii_v_i' | 'rhythm_bridge';
  label: string;
  chords: Array<{ label: string; rootOff: number; qual: 'maj9' | 'm11' | '13' | '7alt' }>;
}> = [
  {
    id: 'ii_v_i',
    label: 'Major ii9 → V13alt → Imaj9',
    chords: [
      { label: 'ii11', rootOff: 2, qual: 'm11' },
      { label: 'V7alt', rootOff: 7, qual: '7alt' },
      { label: 'Imaj9', rootOff: 0, qual: 'maj9' },
      { label: 'I13', rootOff: 0, qual: '13' }
    ]
  },
  {
    id: 'minor_ii_v_i',
    label: 'Minor ii11 → V7alt → i(m11)',
    chords: [
      { label: 'ii11', rootOff: 2, qual: 'm11' },
      { label: 'V7alt', rootOff: 7, qual: '7alt' },
      { label: 'im11', rootOff: 0, qual: 'm11' },
      { label: 'V7alt/ii', rootOff: 9, qual: '7alt' }
    ]
  },
  {
    id: 'rhythm_bridge',
    label: 'Rhythm Bridge Cycle (III7 → VI7 → II7 → V7)',
    chords: [
      { label: 'III13', rootOff: 4, qual: '13' },
      { label: 'VI7alt', rootOff: 9, qual: '7alt' },
      { label: 'II13', rootOff: 2, qual: '13' },
      { label: 'V7alt', rootOff: 7, qual: '7alt' }
    ]
  }
];

function satbScoreToChordSteps(score: SatbScore): Array<{ label?: string; midis: number[]; duration: 'q' }> {
  const byTick = new Map<number, number[]>();
  (['B', 'T', 'A', 'S'] as const).forEach(v => {
    (score.voices[v] || []).forEach(ev => {
      if (!ev.pitch) return;
      const arr = byTick.get(ev.startTick) || [];
      arr.push(spelledPitchToMidi(ev.pitch));
      byTick.set(ev.startTick, arr);
    });
  });
  return Array.from(byTick.keys())
    .sort((a, b) => a - b)
    .map(t => {
      const ann = (score.annotations || []).find(a => a.tick === t);
      return {
        label: ann?.romanNumeral || undefined,
        midis: (byTick.get(t) || []).sort((a, b) => a - b),
        duration: 'q' as const
      };
    });
}

export const Tier2SandboxesPanel: React.FC<Tier2SandboxesPanelProps> = ({
  sandboxKind,
  activeKey,
  activeNeck,
  psg: psgProp,
  onOpenScoreInSatbStudio,
  onProjectVoicesToDock
}) => {
  const activePsg = useMemo(
    () => psgProp || new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY),
    [psgProp]
  );

  const ks = useMemo(() => getKeySignature(activeKey || 'C', 'major'), [activeKey]);
  const tonicPc = useMemo(
    () => ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12,
    [ks]
  );

  const playMidis = (midis: number[], arpeggiate = false) => {
    soundEngine.init();
    const start = soundEngine.getCurrentAudioTime() + 0.03;
    midis.forEach((m, i) => {
      soundEngine.playNote(new Note(m), {
        audioTime: arpeggiate ? start + i * 0.22 : start + i * 0.025,
        duration: arpeggiate ? 0.48 : 1.2,
        timbreOverride: 'rhodes',
        ignoreSatbMixer: true
      });
    });
  };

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

  const playSatbScoreSequential = (score: SatbScore) => {
    soundEngine.init();
    const beats = new Map<number, number[]>();
    (['B', 'T', 'A', 'S'] as const).forEach(v => {
      score.voices[v].forEach(ev => {
        if (!ev.pitch) return;
        const arr = beats.get(ev.startTick) || [];
        arr.push(spelledPitchToMidi(ev.pitch));
        beats.set(ev.startTick, arr);
      });
    });
    const sortedTicks = Array.from(beats.keys()).sort((a, b) => a - b);
    const start = soundEngine.getCurrentAudioTime() + 0.04;
    sortedTicks.forEach((t, idx) => {
      (beats.get(t) || []).forEach(m =>
        soundEngine.playNote(new Note(m), {
          audioTime: start + idx * 0.85,
          duration: 0.8,
          timbreOverride: 'warm_strings',
          ignoreSatbMixer: true
        })
      );
    });
  };

  // ---- 1. CHROMATIC AUG6, PIVOTS & 2D SCHOENBERG REGIONS ----
  const [augKind, setAugKind] = useState<ChromaticResolutionKind>('Ger+6');
  const [pivotKind, setPivotKind] = useState<'ger6_to_v7' | 'dim7_4way'>('ger6_to_v7');
  const [selectedRegionSym, setSelectedRegionSym] = useState<string>('T');

  const augResult = useMemo(
    () => buildAugmentedSixthResolution(activeKey, augKind),
    [activeKey, augKind]
  );
  const pivotDemo = useMemo(
    () => buildEnharmonicPivotDemo(activeKey, pivotKind),
    [activeKey, pivotKind]
  );
  const regionMap = useMemo(() => computeSchoenbergRegionMap(activeKey), [activeKey]);
  const selectedRegion = regionMap.find(r => r.symbol === selectedRegionSym) || regionMap[0];

  const regionModulationPath = useMemo(() => {
    const b = 48 + tonicPc;
    const targetRoot = b + selectedRegion.semitoneOffset;
    const isMin = selectedRegion.mode === 'minor';
    const rootName = (m: number) => formatSpelledPitch(spellMidiInKey(m, ks), 'ascii', false);
    return [
      {
        label: `T (${activeKey})`,
        root: activeKey,
        atlasType: 'M',
        midis: [b, b + 12, b + 16, b + 19]
      },
      {
        label: 'Pivot / Ger+6',
        root: rootName(targetRoot + 8),
        atlasType: 'dom7',
        midis: [targetRoot + 8 - 12, targetRoot + 6, targetRoot + 12, targetRoot + 16]
      },
      {
        label: `V7/${selectedRegion.symbol}`,
        root: rootName(targetRoot + 7),
        atlasType: 'dom7',
        midis: [targetRoot + 7 - 12, targetRoot + 11, targetRoot + 14, targetRoot + 17]
      },
      {
        label: `${selectedRegion.symbol} (${selectedRegion.targetKey})`,
        root: selectedRegion.targetKey.replace(/m$/, ''),
        atlasType: isMin ? 'm' : 'M',
        midis: isMin
          ? [targetRoot, targetRoot + 12, targetRoot + 15, targetRoot + 19]
          : [targetRoot, targetRoot + 12, targetRoot + 16, targetRoot + 19]
      }
    ];
  }, [tonicPc, selectedRegion, activeKey, ks]);

  // Authentic 2D Cross Matrix rows for Schoenberg Chart of Regions
  const schoenbergRows: string[][] = [
    ['Np', 'D', 'v', '♯IV'],
    ['M', 'm', 'T', 't', '♭M'],
    ['SM', 'sm', 'SD', 'sd', '♭SM']
  ];

  // ---- 2. CAPLIN FORM REAL MUSIC + BELKIN INTENSITY + EDITABLE GRUNDGESTALT ----
  const [caplinId, setCaplinId] = useState<CaplinArchetypeId>('sentence');
  const caplinSpec = useMemo(
    () => CAPLIN_FORM_ARCHETYPES.find(c => c.id === caplinId) || CAPLIN_FORM_ARCHETYPES[0],
    [caplinId]
  );
  const [customPoints, setCustomPoints] = useState<BelkinTensionPoint[]>(caplinSpec.tensionPoints);
  useEffect(() => {
    setCustomPoints(caplinSpec.tensionPoints);
  }, [caplinSpec]);

  const belkinEval = useMemo(() => evaluateBelkinCurveBalance(customPoints), [customPoints]);

  const caplinPhraseChords = useMemo(() => {
    const b = 48 + tonicPc;
    const basePattern =
      caplinId === 'sentence'
        ? [
            { label: 'b.i. I', bassOff: 0, inner: [12, 16], sop: 19 },
            { label: 'b.i. V4/3', bassOff: 2, inner: [11, 17], sop: 19 },
            { label: 'rep. I6', bassOff: 4, inner: [12, 19], sop: 24 },
            { label: 'rep. V6/5', bassOff: 11, inner: [14, 17], sop: 23 },
            { label: 'frag ii6', bassOff: 5, inner: [14, 17], sop: 21 },
            { label: 'frag V/V', bassOff: 6, inner: [14, 18], sop: 21 },
            { label: 'cad I6/4–V7', bassOff: 7, inner: [11, 17], sop: 19 },
            { label: 'PAC I', bassOff: 0, inner: [12, 16], sop: 24 }
          ]
        : [
            { label: 'Ant b.i. I', bassOff: 0, inner: [12, 16], sop: 19 },
            { label: 'Ant IV', bassOff: 5, inner: [12, 17], sop: 21 },
            { label: 'Ant ii6', bassOff: 5, inner: [14, 17], sop: 21 },
            { label: 'Ant HC V', bassOff: 7, inner: [11, 14], sop: 19 },
            { label: 'Cons b.i. I', bassOff: 0, inner: [12, 16], sop: 19 },
            { label: 'Cons vi', bassOff: 9, inner: [12, 16], sop: 24 },
            { label: 'Cons V7', bassOff: 7, inner: [11, 17], sop: 23 },
            { label: 'PAC I', bassOff: 0, inner: [12, 16], sop: 24 }
          ];
    // Sculpt register/density dynamically using customPoints Belkin intensities
    return basePattern.map((step, i) => {
      const pt = customPoints[Math.min(customPoints.length - 1, Math.floor((i / basePattern.length) * customPoints.length))];
      const intensity = pt?.intensity ?? 50;
      const midis = [b + step.bassOff, b + step.inner[0]];
      if (intensity >= 40) midis.push(b + step.inner[1]);
      midis.push(b + step.sop + (intensity >= 78 ? 12 : 0));
      return {
        label: `${step.label} (${intensity}%)`,
        midis,
        duration: 'h' as const
      };
    });
  }, [tonicPc, caplinId, customPoints]);

  // Editable Grundgestalt Motif (4 scale degrees 1..7)
  const [motifDegrees, setMotifDegrees] = useState<number[]>([1, 3, 5, 4]);
  const [activeGrundTransform, setActiveGrundTransform] = useState<
    'original' | 'inversion' | 'retrograde' | 'augmentation' | 'fragmentation' | 'liquidation'
  >('original');

  const grundTransformedMidis = useMemo(() => {
    const degToMidi = (d: number) => {
      const z = d - 1;
      const oct = Math.floor(z / 7);
      const rem = ((z % 7) + 7) % 7;
      return 60 + tonicPc + oct * 12 + MAJOR_SCALE_OFFS[rem];
    };
    const orig = motifDegrees.map(degToMidi);
    if (activeGrundTransform === 'original') return orig;
    if (activeGrundTransform === 'inversion') {
      const pivot = orig[0];
      return orig.map(m => pivot - (m - pivot));
    }
    if (activeGrundTransform === 'retrograde') {
      return [...orig].reverse();
    }
    if (activeGrundTransform === 'augmentation') {
      return orig;
    }
    if (activeGrundTransform === 'fragmentation') {
      const cell = orig.slice(2);
      return [...cell, ...cell.map(m => m + 2), orig[3] + 4];
    }
    // Liquidation: dissolve characteristic interval into descending stepwise HC
    return [orig[orig.length - 1], orig[0] + 4, orig[0] + 2, orig[0] - 1];
  }, [motifDegrees, activeGrundTransform, tonicPc]);

  // ---- 3. MODAL VAMP & SLONIMSKY / TRIAD-PAIR SEQUENCER ----
  const [gravityMode, setGravityMode] = useState<ModalGravityMode>('dorian');
  const [includeColorTone, setIncludeColorTone] = useState(true);
  const [triadPairKind, setTriadPairKind] = useState<TriadPairKind>('lydian_I_II');
  const [slonimskyInterp, setSlonimskyInterp] = useState<'none' | 'infra' | 'ultra'>('infra');

  const gravityAudit = useMemo(() => {
    const baseOffsets: Record<ModalGravityMode, number[]> = {
      dorian: [0, 3, 7, 10],
      phrygian: [0, 3, 7, 10],
      lydian: [0, 4, 7, 11],
      mixolydian: [0, 4, 7],
      aeolian: [0, 3, 7, 10]
    };
    const charOff: Record<ModalGravityMode, number> = {
      dorian: 9,
      phrygian: 1,
      lydian: 6,
      mixolydian: 10,
      aeolian: 8
    };
    const pcs = baseOffsets[gravityMode].map(o => (tonicPc + o) % 12);
    if (includeColorTone) pcs.push((tonicPc + charOff[gravityMode]) % 12);
    return analyzeModalGravity(gravityMode, pcs, tonicPc);
  }, [tonicPc, gravityMode, includeColorTone]);

  const modalVampSteps = useMemo(() => {
    const b = 48 + tonicPc;
    if (gravityMode === 'dorian') {
      return [
        { label: 'i7', midis: [b, b + 10, b + 15, b + 21] },
        { label: 'IV7', midis: [b + 5, b + 9, b + 15, b + 21] }
      ];
    }
    if (gravityMode === 'phrygian') {
      return [
        { label: 'i', midis: [b, b + 7, b + 12, b + 15] },
        { label: '♭II', midis: [b + 1, b + 8, b + 13, b + 17] }
      ];
    }
    if (gravityMode === 'lydian') {
      return [
        { label: 'Imaj7', midis: [b, b + 11, b + 16, b + 19] },
        { label: 'II/I', midis: [b, b + 14, b + 18, b + 21] }
      ];
    }
    if (gravityMode === 'mixolydian') {
      return [
        { label: 'I', midis: [b, b + 12, b + 16, b + 19] },
        { label: '♭VII', midis: [b + 10, b + 14, b + 17, b + 22] }
      ];
    }
    return [
      { label: 'i', midis: [b, b + 7, b + 12, b + 15] },
      { label: '♭VI', midis: [b + 8, b + 12, b + 15, b + 20] }
    ];
  }, [tonicPc, gravityMode]);

  const triadPair = useMemo(
    () => buildTriadPairAndPolychord(activeKey, triadPairKind),
    [activeKey, triadPairKind]
  );

  const triadPairPatternMidis = useMemo(() => {
    const base = [...triadPair.lowerMidis, ...triadPair.upperMidis];
    if (slonimskyInterp === 'infra') {
      return [base[0] - 1, base[0], base[1], base[2], base[3] - 1, base[3], base[4], base[5]];
    }
    if (slonimskyInterp === 'ultra') {
      return [base[0], base[1], base[2] + 1, base[2], base[3], base[4], base[5] + 1, base[5]];
    }
    return base;
  }, [triadPair, slonimskyInterp]);

  // ---- 4. DOBBINS MULTI-CHORD LINEAR HORN SOLI ARRANGER ----
  const [hornCount, setHornCount] = useState<2 | 3 | 4 | 5>(5);
  const [dobbinsPresetId, setDobbinsPresetId] = useState<'ii_v_i' | 'minor_ii_v_i' | 'rhythm_bridge'>('ii_v_i');
  const [mutedHorns, setMutedHorns] = useState<Record<number, boolean>>({});
  const [hornNudgeOffsets, setHornNudgeOffsets] = useState<Record<string, number>>({});

  const activeDobbinsPreset =
    DOBBINS_LINEAR_PRESETS.find(p => p.id === dobbinsPresetId) || DOBBINS_LINEAR_PRESETS[0];

  const linearHornPhrase = useMemo(() => {
    return activeDobbinsPreset.chords.map((chSpec, cIdx) => {
      const chordRoot = formatSpelledPitch(spellMidiInKey(60 + tonicPc + chSpec.rootOff, ks), 'ascii', false);
      const base = buildDobbinsHornVoicing(chordRoot, chSpec.qual, hornCount);
      const parts = base.parts.map((part, hIdx) => {
        const key = `${cIdx}_${hIdx}`;
        const nudge = hornNudgeOffsets[key] ?? 0;
        const midi = part.midi + nudge;
        return {
          ...part,
          midi,
          pitch: spellMidiInKey(midi, ks)
        };
      });
      return {
        chordLabel: `${chordRoot}${chSpec.qual} (${chSpec.label})`,
        parts,
        c6SteelMapping: base.c6SteelMapping,
        lowIntervalClean: base.lowIntervalClean
      };
    });
  }, [activeDobbinsPreset, tonicPc, ks, hornCount, hornNudgeOffsets]);

  const linearHornSatbScore = useMemo<SatbScore>(() => {
    const score = createEmptySatbScore({
      id: `dobbins_linear_${activeKey}_${dobbinsPresetId}`,
      title: `Bill Dobbins ${hornCount}-Horn Linear Soli (${activeKey})`,
      keySignature: ks,
      tempoBpm: 92,
      measureCount: 1,
      ruleProfile: 'modern_jazz'
    });
    const voiceOrder: SatbVoiceId[] = ['S', 'A', 'T', 'B'];
    linearHornPhrase.forEach((chord, cIdx) => {
      const tick = cIdx * TICKS_PER_QUARTER;
      voiceOrder.forEach((vId, vIdx) => {
        const p = chord.parts[vIdx];
        if (p) {
          score.voices[vId].push({
            id: `dh_${vId}_${cIdx}`,
            startTick: tick,
            durationTicks: TICKS_PER_QUARTER,
            pitch: p.pitch
          });
        }
      });
      score.annotations.push({ tick, romanNumeral: chord.chordLabel });
    });
    return score;
  }, [linearHornPhrase, activeKey, dobbinsPresetId, hornCount, ks]);

  // ---- 5. SYMMETRICAL EAR + DUAL-LAYER BERGONZI VOL. 4 + FULL 16-BAR BLACKOUT GROOVE ----
  const [symScaleId, setSymScaleId] = useState<string>('octatonic_hw');
  const [symQuizTargetId, setSymQuizTargetId] = useState<string | null>(null);
  const [symQuizGuess, setSymQuizGuess] = useState<string | null>(null);

  const [oddGrouping, setOddGrouping] = useState<3 | 5 | 7>(5);
  const [oddBpm, setOddBpm] = useState<number>(108);
  const [oddPlaying, setOddPlaying] = useState<boolean>(false);
  const [oddCursorSubdiv, setOddCursorSubdiv] = useState<number>(-1);
  const bergonziOdd = useMemo(() => buildBergonziOddGrouping(oddGrouping, 16), [oddGrouping]);

  useEffect(() => {
    if (!oddPlaying) {
      setOddCursorSubdiv(-1);
      return;
    }
    soundEngine.init();
    let step = 0;
    const eighthMs = ((60 / Math.max(40, oddBpm)) * 1000) / 2;
    const tickFn = (sub: number) => {
      setOddCursorSubdiv(sub);
      // Layer 1: Steady 4/4 click on quarter-note beats (even indices: 0, 2, 4...)
      if (sub % 2 === 0) {
        soundEngine.playMetronomeClick(sub % 8 === 0);
      }
      // Layer 2: Pitched pedal-steel odd-grouping accent pattern crossing the barline
      const posInGroup = sub % oddGrouping;
      const cellDegs = [0, 2, 4, 7, 9, 11, 14];
      const pitchMidi = 60 + tonicPc + (cellDegs[posInGroup] ?? 0);
      soundEngine.playNote(new Note(pitchMidi), {
        duration: posInGroup === 0 ? 0.38 : 0.2,
        timbreOverride: posInGroup === 0 ? 'pedal_steel' : 'rhodes',
        ignoreSatbMixer: true
      });
    };
    tickFn(0);
    const id = window.setInterval(() => {
      step = (step + 1) % 16;
      tickFn(step);
    }, eighthMs);
    return () => window.clearInterval(id);
  }, [oddPlaying, oddBpm, oddGrouping, tonicPc]);

  const [dropInFormId, setDropInFormId] = useState<DropInFormId>('12_bar_blues');
  const [blackoutStartBar, setBlackoutStartBar] = useState(5);
  const [blackoutLen, setBlackoutLen] = useState(4);
  const [dropInBpm, setDropInBpm] = useState(112);
  const [blindBars, setBlindBars] = useState(false);
  const [blackoutRunning, setBlackoutRunning] = useState(false);
  const [currentBar, setCurrentBar] = useState(1);
  const [currentBeatInBar, setCurrentBeatInBar] = useState(1);
  const [dropInVerdict, setDropInVerdict] = useState<string | null>(null);

  const dropInSchedule = useMemo(
    () => buildDropInBlackoutSchedule(dropInFormId, activeKey, blackoutStartBar, blackoutLen),
    [dropInFormId, activeKey, blackoutStartBar, blackoutLen]
  );

  useEffect(() => {
    if (!blackoutRunning) {
      setCurrentBeatInBar(1);
      return;
    }
    let bar = 1;
    let beat = 1;
    setCurrentBar(1);
    setCurrentBeatInBar(1);
    setDropInVerdict(null);
    soundEngine.init();
    const beatMs = (60 / Math.max(60, dropInBpm)) * 1000;

    const triggerBeat = (bNum: number, bInBar: number) => {
      const ev = dropInSchedule.bars[bNum - 1];
      if (!ev || ev.isMuted) return; // True blackout silence during mute window!
      soundEngine.playMetronomeClick(bInBar === 1);
      if (bInBar === 1 || bInBar === 3) {
        ev.midis.forEach(m =>
          soundEngine.playNote(new Note(m), {
            duration: (beatMs * 1.6) / 1000,
            timbreOverride: 'rhodes',
            ignoreSatbMixer: true
          })
        );
      }
    };

    triggerBeat(1, 1);
    const id = window.setInterval(() => {
      beat++;
      if (beat > 4) {
        beat = 1;
        bar = (bar % dropInSchedule.totalBars) + 1;
      }
      setCurrentBar(bar);
      setCurrentBeatInBar(beat);
      triggerBeat(bar, beat);
    }, beatMs);
    return () => window.clearInterval(id);
  }, [blackoutRunning, dropInBpm, dropInSchedule]);

  const activeSymScale = SYMMETRICAL_EAR_CATALOG.find(s => s.id === symScaleId) || SYMMETRICAL_EAR_CATALOG[0];

  return (
    <div className="space-y-4 text-xs">
      {/* 1. CHROMATIC AUG6, ENHARMONIC PIVOTS & AUTHENTIC 2D SCHOENBERG REGIONS */}
      {sandboxKind === 'chromatic_regions_pivot' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-sm text-[var(--pg-accent-amber)]">
                  Chromatic Predominant Resolver ({activeKey})
                </span>
                <div className="flex flex-wrap gap-1">
                  {(['It+6', 'Fr+6', 'Ger+6', 'Neapolitan_bII6'] as const).map(k => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setAugKind(k)}
                      className={`px-2 py-1 rounded border font-bold text-[11px] ${
                        augKind === k
                          ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                          : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
                      }`}
                    >
                      {k === 'Neapolitan_bII6' ? '♭II6' : k}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-[11px] text-[var(--pg-text-muted)]">{augResult.explanation}</p>
              <ConservatoryMusicalFigure
                title={augResult.title}
                chordSteps={satbScoreToChordSteps(augResult.score)}
                transposeFromC={false}
                activeKey={activeKey}
                psg={activePsg}
                neckId={activeNeck}
                conceptPayload={{
                  kind: 'score',
                  title: augResult.title,
                  root: activeKey,
                  satbScore: augResult.score,
                  recommendedNeck: activeNeck
                }}
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-amber-300 font-semibold">{augResult.pedalSteelBridge}</span>
                <button
                  type="button"
                  onClick={() => onOpenScoreInSatbStudio(augResult.score)}
                  className="px-3 py-1.5 rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] font-bold inline-flex items-center gap-1"
                >
                  <Music className="w-3.5 h-3.5" /> Open in SATB Studio →
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-sm text-[var(--pg-accent-amber)]">
                  Enharmonic Vagrant Pivot Lab
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setPivotKind('ger6_to_v7')}
                    className={`px-2.5 py-1 rounded border font-bold ${
                      pivotKind === 'ger6_to_v7'
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                        : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
                    }`}
                  >
                    Ger+6 ≡ V7/♭II
                  </button>
                  <button
                    type="button"
                    onClick={() => setPivotKind('dim7_4way')}
                    className={`px-2.5 py-1 rounded border font-bold ${
                      pivotKind === 'dim7_4way'
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                        : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
                    }`}
                  >
                    °7 4-Way Pivot
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-[var(--pg-text-muted)]">{pivotDemo.explanation}</p>
              <ConservatoryMusicalFigure
                title={pivotDemo.title}
                chordSteps={satbScoreToChordSteps(pivotDemo.score)}
                transposeFromC={false}
                activeKey={activeKey}
                psg={activePsg}
                neckId={activeNeck}
                conceptPayload={{
                  kind: 'score',
                  title: pivotDemo.title,
                  root: activeKey,
                  satbScore: pivotDemo.score,
                  recommendedNeck: activeNeck
                }}
              />
              <div className="flex flex-wrap gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => onOpenScoreInSatbStudio(pivotDemo.score)}
                  className="px-3 py-1.5 rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] font-bold"
                >
                  Inspect Score in SATB Studio →
                </button>
              </div>
            </div>
          </div>

          {/* Authentic 2D Topological Schoenberg Chart of the Regions */}
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-sm text-[var(--pg-accent-amber)]">
                Schoenberg 2D Chart of the Regions (p. 20 · Tonic {activeKey})
              </span>
              <ConceptSendMenu
                payload={{
                  kind: 'progression',
                  title: `Pivot Modulation: ${activeKey} → ${selectedRegion.targetKey} (${selectedRegion.symbol})`,
                  root: activeKey,
                  progressionSlots: regionModulationPath.map(step => ({
                    root: step.root,
                    type: step.atlasType,
                    label: step.label,
                    beats: 2,
                    midis: step.midis
                  })),
                  recommendedNeck: activeNeck
                }}
                label="Send Modulation Path ▾"
                compact
              />
            </div>

            <div className="space-y-2">
              {schoenbergRows.map((rowSyms, rIdx) => (
                <div
                  key={rIdx}
                  className="flex flex-wrap justify-center gap-2"
                >
                  {rowSyms.map(sym => {
                    const reg = regionMap.find(r => r.symbol === sym);
                    if (!reg) return null;
                    return (
                      <button
                        key={reg.symbol}
                        type="button"
                        onClick={() => {
                          setSelectedRegionSym(reg.symbol);
                          const b = 48 + tonicPc + reg.semitoneOffset;
                          const triad = reg.mode === 'minor' ? [b, b + 3, b + 7, b + 12] : [b, b + 4, b + 7, b + 12];
                          playMidis(triad, false);
                          projectMidisToDock(triad);
                        }}
                        className={`min-w-[104px] rounded-xl border p-2 text-center transition ${
                          selectedRegion.symbol === reg.symbol ? 'ring-2 ring-amber-400 scale-[1.03] ' : ''
                        }${DISTANCE_COLORS[reg.distanceClass]}`}
                      >
                        <div className="font-mono font-bold text-sm">{reg.symbol}</div>
                        <div className="font-bold text-[11px]">{reg.targetKey}</div>
                        <div className="text-[9px] opacity-80">{reg.commonTonesWithTonic} common tones</div>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>

            <ConservatoryMusicalFigure
              title={`Pivot Modulation Path: ${activeKey} → ${selectedRegion.label} (${selectedRegion.targetKey})`}
              subtitle={selectedRegion.pedalSteelCue}
              chordSteps={regionModulationPath.map(s => ({ label: s.label, midis: s.midis, duration: 'h' }))}
              transposeFromC={false}
              activeKey={activeKey}
              psg={activePsg}
              neckId={activeNeck}
            />
          </div>
        </div>
      )}

      {/* 2. CAPLIN FORM REAL MUSIC + BELKIN DYNAMIC SCULPTOR + EDITABLE GRUNDGESTALT */}
      {sandboxKind === 'caplin_belkin_form_studio' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-sm text-[var(--pg-accent-amber)]">
                Caplin Form Exemplar &amp; Belkin Dynamic Intensity Sculptor ({activeKey})
              </span>
              <select
                aria-label="Caplin Archetype"
                value={caplinId}
                onChange={e => setCaplinId(e.target.value as CaplinArchetypeId)}
                className="px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-bold"
              >
                {CAPLIN_FORM_ARCHETYPES.map(a => (
                  <option key={a.id} value={a.id}>
                    {a.title} ({a.totalBars}m)
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap gap-2">
              {caplinSpec.sections.map(sec => (
                <div
                  key={`${sec.label}_${sec.startBar}`}
                  className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-2.5 min-w-[130px] space-y-0.5"
                >
                  <div className="font-mono text-[10px] font-bold text-[var(--pg-accent-amber)]">
                    m.{sec.startBar}–{sec.endBar} · {sec.formalFunction}
                  </div>
                  <div className="font-bold">{sec.label}</div>
                  {sec.cadence && <div className="text-[10px] text-emerald-300">Goal: {sec.cadence}</div>}
                </div>
              ))}
            </div>

            <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <strong>Belkin Psychological Intensity Curve (Sculpts Voicing Density &amp; Register)</strong>
                <span className={belkinEval.hasResolutionTaper ? 'text-emerald-300 font-bold' : 'text-amber-300 font-bold'}>
                  {belkinEval.verdict}
                </span>
              </div>
              <svg viewBox="0 0 420 90" className="w-full h-24 overflow-visible">
                <polyline
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="2.5"
                  points={customPoints
                    .map((pt, i) => {
                      const x = (i / Math.max(1, customPoints.length - 1)) * 390 + 15;
                      const y = 80 - (pt.intensity / 100) * 65;
                      return `${x},${y}`;
                    })
                    .join(' ')}
                />
                {customPoints.map((pt, i) => {
                  const x = (i / Math.max(1, customPoints.length - 1)) * 390 + 15;
                  const y = 80 - (pt.intensity / 100) * 65;
                  return (
                    <g key={`${pt.label}_${i}`}>
                      <circle cx={x} cy={y} r="4.5" fill="#fbbf24" />
                      <text x={x} y={Math.max(10, y - 8)} textAnchor="middle" fill="currentColor" fontSize="9">
                        {pt.intensity}%
                      </text>
                    </g>
                  );
                })}
              </svg>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {customPoints.map((pt, idx) => (
                  <label key={`${pt.label}_${idx}`} className="space-y-1 text-[10px]">
                    <div className="truncate font-semibold">{pt.label} (m.{pt.bar})</div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={pt.intensity}
                      onChange={e =>
                        setCustomPoints(prev =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, intensity: Number(e.target.value) } : item
                          )
                        )
                      }
                      className="w-full accent-[var(--pg-accent-amber)]"
                    />
                  </label>
                ))}
              </div>
            </div>

            <ConservatoryMusicalFigure
              title={`Sculpted Musical Exemplar · ${caplinSpec.title}`}
              subtitle="Play updates live as you sculpt Belkin intensity sliders above"
              chordSteps={caplinPhraseChords}
              transposeFromC={false}
              activeKey={activeKey}
              psg={activePsg}
              neckId={activeNeck}
            />
          </div>

          {/* Editable Grundgestalt Motif Transformer */}
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-sm text-[var(--pg-accent-amber)]">
                Editable Grundgestalt Developing Variation Transformer ({activeKey})
              </span>
              <div className="flex flex-wrap items-center gap-1">
                {motifDegrees.map((deg, idx) => (
                  <select
                    key={idx}
                    aria-label={`Motif note ${idx + 1}`}
                    value={deg}
                    onChange={e =>
                      setMotifDegrees(prev => prev.map((d, i) => (i === idx ? Number(e.target.value) : d)))
                    }
                    className="px-2 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-mono font-bold"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8].map(n => (
                      <option key={n} value={n}>^{n}</option>
                    ))}
                  </select>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'original', label: '1. Original b.i.' },
                  { id: 'inversion', label: '2. Melodic Inversion' },
                  { id: 'retrograde', label: '3. Retrograde' },
                  { id: 'augmentation', label: '4. Augmentation (2×)' },
                  { id: 'fragmentation', label: '5. Fragmentation' },
                  { id: 'liquidation', label: '6. Liquidation → HC' }
                ] as const
              ).map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setActiveGrundTransform(t.id);
                    playMidis(grundTransformedMidis, true);
                  }}
                  className={`px-3 py-1.5 rounded-lg border font-bold inline-flex items-center gap-1 ${
                    activeGrundTransform === t.id
                      ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                      : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
                  }`}
                >
                  <Play className="w-3 h-3" /> {t.label}
                </button>
              ))}
            </div>

            <ConservatoryMusicalFigure
              title={`Grundgestalt Transformation: ${activeGrundTransform.toUpperCase()}`}
              chordSteps={grundTransformedMidis.map((m, idx) => ({
                label: `N${idx + 1}`,
                midis: [m],
                duration: activeGrundTransform === 'augmentation' ? 'h' : 'q'
              }))}
              transposeFromC={false}
              activeKey={activeKey}
              psg={activePsg}
              neckId={activeNeck}
            />
          </div>
        </div>
      )}

      {/* 3. MODAL VAMP & SLONIMSKY / TRIAD-PAIR SEQUENCER */}
      {sandboxKind === 'modal_polychord_lab' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-sm text-[var(--pg-accent-amber)]">
                Modal Gravity &amp; 2-Chord Vamp Studio ({activeKey})
              </span>
              <ConceptSendMenu
                payload={{
                  kind: 'scale',
                  title: `${activeKey} ${gravityMode} Modal Vamp`,
                  root: activeKey,
                  scaleType: gravityMode,
                  recommendedNeck: activeNeck
                }}
                label="Open in Scale Maps ▾"
                compact
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                aria-label="Modal Mode"
                value={gravityMode}
                onChange={e => setGravityMode(e.target.value as ModalGravityMode)}
                className="px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-bold"
              >
                <option value="dorian">Dorian (i7–IV7 · Char: ♮^6)</option>
                <option value="phrygian">Phrygian (i–♭II · Char: ♭^2)</option>
                <option value="lydian">Lydian (Imaj7–II/I · Char: ♯^4)</option>
                <option value="mixolydian">Mixolydian (I–♭VII · Char: ♭^7)</option>
                <option value="aeolian">Aeolian (i–♭VI · Char: ♭^6)</option>
              </select>
              <button
                type="button"
                onClick={() => setIncludeColorTone(v => !v)}
                className="px-3 py-1.5 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] font-bold"
              >
                Characteristic Tone: {includeColorTone ? 'Included ✓' : 'Omitted'}
              </button>
            </div>
            <div className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-2.5 text-[11px]">
              {gravityAudit.feedback}
            </div>
            <ConservatoryMusicalFigure
              title={`${activeKey} ${gravityMode} Characteristic Cadence Vamp`}
              chordSteps={modalVampSteps.map(s => ({ label: s.label, midis: s.midis, duration: 'h' }))}
              transposeFromC={false}
              activeKey={activeKey}
              psg={activePsg}
              neckId={activeNeck}
            />
          </div>

          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-sm text-[var(--pg-accent-amber)]">
                Triad-Pair &amp; Slonimsky Interpolation Sequencer
              </span>
              <select
                aria-label="Triad Pair Kind"
                value={triadPairKind}
                onChange={e => setTriadPairKind(e.target.value as TriadPairKind)}
                className="px-2 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-bold"
              >
                <option value="lydian_I_II">Lydian Pair (I | II)</option>
                <option value="dorian_i_II">Dorian Pair (i | II)</option>
                <option value="mixolydian_I_bVII">Mixolydian (I | ♭VII)</option>
                <option value="altered_bII_bVI">Altered US (♭II | ♭VI)</option>
                <option value="slonimsky_tritone">Slonimsky #1 Tritone</option>
              </select>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span>
                <strong>{triadPair.lowerTriadLabel}</strong> +{' '}
                <strong className="text-amber-300">{triadPair.upperTriadLabel}</strong>
              </span>
              <div className="flex gap-1">
                {(['none', 'infra', 'ultra'] as const).map(mode => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setSlonimskyInterp(mode)}
                    className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                      slonimskyInterp === mode
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                        : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
                    }`}
                  >
                    {mode === 'none' ? 'Direct' : mode === 'infra' ? 'Infrapolation (-½)' : 'Ultrapolation (+½)'}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-[11px] text-[var(--pg-text-muted)]">
              {triadPair.slonimskyNote} — {triadPair.pedalSteelGripMap}
            </p>
            <ConservatoryMusicalFigure
              title={`${triadPair.lowerTriadLabel} | ${triadPair.upperTriadLabel} (${slonimskyInterp})`}
              midis={triadPairPatternMidis}
              arpeggiate
              transposeFromC={false}
              activeKey={activeKey}
              psg={activePsg}
              neckId={activeNeck}
            />
          </div>
        </div>
      )}

      {/* 4. DOBBINS MULTI-CHORD LINEAR HORN SOLI ARRANGER (EDITABLE HORNS + C6 TAB) */}
      {sandboxKind === 'dobbins_horn_arranger' && (
        <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold text-sm text-[var(--pg-accent-amber)]">
                Bill Dobbins 2–5 Horn Linear Soli Arranger ({activeKey})
              </div>
              <div className="text-[11px] text-[var(--pg-text-muted)]">
                Voice independent horizontal horn lines across real changes, nudge individual pitches, inspect LIL, or transcribe straight to C6 Tab!
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                aria-label="Horn Phrase Preset"
                value={dobbinsPresetId}
                onChange={e => {
                  setDobbinsPresetId(e.target.value as typeof dobbinsPresetId);
                  setHornNudgeOffsets({});
                }}
                className="px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-bold"
              >
                {DOBBINS_LINEAR_PRESETS.map(p => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </select>
              <select
                aria-label="Horn Count"
                value={hornCount}
                onChange={e => setHornCount(Number(e.target.value) as 2 | 3 | 4 | 5)}
                className="px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-bold"
              >
                {[2, 3, 4, 5].map(n => (
                  <option key={n} value={n}>{n} Horns</option>
                ))}
              </select>
              <ConceptSendMenu
                payload={{
                  kind: 'score',
                  title: linearHornSatbScore.title,
                  root: activeKey,
                  satbScore: linearHornSatbScore,
                  progressionSlots: linearHornPhrase.map(c => ({
                    root: activeKey,
                    type: 'maj9',
                    label: c.chordLabel,
                    beats: 2,
                    midis: c.parts.filter((_, idx) => !mutedHorns[idx]).map(p => p.midi)
                  })),
                  recommendedNeck: 'c6'
                }}
                label="Transcribe Horn Soli ▾"
                compact
              />
            </div>
          </div>

          {/* Horizontal Matrix: Horn Voices (rows) x Chords (columns) */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] border-collapse text-left">
              <thead>
                <tr className="border-b border-[var(--pg-border)] text-[10px] font-mono text-[var(--pg-text-muted)]">
                  <th className="p-2">Horn Voice</th>
                  {linearHornPhrase.map((ch, cIdx) => (
                    <th key={cIdx} className="p-2 text-center text-[var(--pg-accent-amber)]">
                      {ch.chordLabel}
                    </th>
                  ))}
                  <th className="p-2 text-right">Solo Horn Line</th>
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: hornCount }, (_, hIdx) => {
                  const hornName = linearHornPhrase[0]?.parts[hIdx]?.instrument || `Horn ${hIdx + 1}`;
                  const isMuted = !!mutedHorns[hIdx];
                  const lineMidis = linearHornPhrase.map(c => c.parts[hIdx]?.midi).filter((m): m is number => typeof m === 'number');
                  return (
                    <tr
                      key={hornName}
                      className={`border-b border-[var(--pg-border)]/50 ${isMuted ? 'opacity-45' : ''}`}
                    >
                      <td className="p-2 font-bold">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setMutedHorns(prev => ({ ...prev, [hIdx]: !prev[hIdx] }))}
                            className="p-1 rounded border border-[var(--pg-border)]"
                            title={isMuted ? 'Unmute Horn' : 'Mute Horn'}
                          >
                            {isMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                          </button>
                          <span>{hornName}</span>
                        </div>
                      </td>
                      {linearHornPhrase.map((ch, cIdx) => {
                        const part = ch.parts[hIdx];
                        if (!part) return <td key={cIdx} className="p-2 text-center">—</td>;
                        const k = `${cIdx}_${hIdx}`;
                        return (
                          <td key={cIdx} className="p-1.5 text-center">
                            <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] px-1.5 py-1">
                              <button
                                type="button"
                                onClick={() => setHornNudgeOffsets(prev => ({ ...prev, [k]: (prev[k] ?? 0) - 1 }))}
                                className="text-[10px] px-1 rounded hover:bg-[var(--pg-bg-elevated)] font-bold"
                              >
                                ↓
                              </button>
                              <span className="font-mono font-bold text-[11px] min-w-[56px]">
                                {formatSpelledPitch(part.pitch, 'unicode', true)} ({part.chordDegree})
                              </span>
                              <button
                                type="button"
                                onClick={() => setHornNudgeOffsets(prev => ({ ...prev, [k]: (prev[k] ?? 0) + 1 }))}
                                className="text-[10px] px-1 rounded hover:bg-[var(--pg-bg-elevated)] font-bold"
                              >
                                ↑
                              </button>
                            </div>
                          </td>
                        );
                      })}
                      <td className="p-2 text-right">
                        <button
                          type="button"
                          onClick={() => playMidis(lineMidis, true)}
                          className="px-2 py-1 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] text-[10px] font-bold"
                        >
                          Solo Line ▶
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ConservatoryMusicalFigure
            title={`Dobbins ${hornCount}-Horn Soli Phrase (${activeKey})`}
            chordSteps={linearHornPhrase.map(c => ({
              label: c.chordLabel.split(' ')[0],
              midis: c.parts.filter((_, idx) => !mutedHorns[idx]).map(p => p.midi),
              duration: 'h'
            }))}
            transposeFromC={false}
            activeKey={activeKey}
            psg={activePsg}
            neckId="c6"
            onProjectToDock={midis => projectMidisToDock(midis)}
          />
        </div>
      )}

      {/* 5. SYMMETRICAL EAR + DUAL-LAYER BERGONZI VOL. 4 + FULL 16-BAR BLACKOUT GROOVE */}
      {sandboxKind === 'symmetrical_ear_polymeter' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-sm text-[var(--pg-accent-amber)]">
                Symmetrical &amp; Altered Scale Ear Studio ({activeKey})
              </span>
              <div className="flex items-center gap-1.5">
                <ConceptSendMenu
                  payload={{
                    kind: 'scale',
                    title: `${activeKey} ${activeSymScale.label}`,
                    root: activeKey,
                    scaleType: activeSymScale.scaleMapKey,
                    midis: activeSymScale.offsets.map(o => 60 + tonicPc + o),
                    recommendedNeck: activeNeck
                  }}
                  label="Open Scale Maps / Trainer ▾"
                  compact
                />
                <button
                  type="button"
                  onClick={() => {
                    const pick =
                      SYMMETRICAL_EAR_CATALOG[Math.floor(Math.random() * SYMMETRICAL_EAR_CATALOG.length)];
                    setSymQuizTargetId(pick.id);
                    setSymQuizGuess(null);
                    playMidis(pick.offsets.map(o => 60 + tonicPc + o), true);
                  }}
                  className="luthier-btn-primary px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1"
                >
                  <HelpCircle className="w-3.5 h-3.5" /> Quiz Me (Blind Symmetrical Ear)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              {SYMMETRICAL_EAR_CATALOG.map(sc => (
                <button
                  key={sc.id}
                  type="button"
                  {...conceptToContextAttrs({
                    kind: 'scale',
                    title: `${activeKey} ${sc.label}`,
                    root: activeKey,
                    scaleType: sc.scaleMapKey,
                    midis: sc.offsets.map(o => 60 + tonicPc + o),
                    recommendedNeck: activeNeck
                  })}
                  onClick={() => {
                    setSymScaleId(sc.id);
                    if (symQuizTargetId) setSymQuizGuess(sc.id);
                    else playMidis(sc.offsets.map(o => 60 + tonicPc + o), true);
                  }}
                  className={`p-2.5 rounded-xl border text-left space-y-1 ${
                    symQuizTargetId && symQuizGuess
                      ? sc.id === symQuizTargetId
                        ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200 font-bold'
                        : symQuizGuess === sc.id
                        ? 'border-rose-500 bg-rose-500/20 text-rose-200'
                        : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)]'
                      : symScaleId === sc.id
                      ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] font-bold'
                      : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)]'
                  }`}
                >
                  <div className="text-[11px]">{sc.label}</div>
                  <div className="text-[10px] text-[var(--pg-text-muted)]">{sc.cue}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Dual-Layer Live Bergonzi Vol. 4 Polyrhythm */}
            <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-sm text-[var(--pg-accent-amber)]">
                  Bergonzi Vol. 4 Odd Groupings Over 4/4
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {([3, 5, 7] as const).map(g => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setOddGrouping(g)}
                      className={`px-2 py-1 rounded border font-bold ${
                        oddGrouping === g
                          ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                          : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
                      }`}
                    >
                      Group of {g}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setOddPlaying(p => !p)}
                    className="luthier-btn-primary px-2.5 py-1 rounded-lg font-bold inline-flex items-center gap-1"
                  >
                    {oddPlaying ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    {oddPlaying ? 'Stop' : `Play (${oddBpm} BPM)`}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 text-[11px]">
                <span>Tempo: {oddBpm} BPM</span>
                <input
                  type="range"
                  aria-label="Odd Grouping Tempo BPM"
                  min={72}
                  max={144}
                  value={oddBpm}
                  onChange={e => setOddBpm(Number(e.target.value))}
                  className="flex-1 accent-[var(--pg-accent-amber)]"
                />
              </div>

              <div className="grid grid-cols-8 gap-1">
                {Array.from({ length: 16 }, (_, idx) => {
                  const isAccent = bergonziOdd.accentIndices.includes(idx);
                  const isCursor = oddPlaying && oddCursorSubdiv === idx;
                  return (
                    <div
                      key={idx}
                      className={`py-1.5 rounded border text-center font-mono text-[10px] font-bold transition ${
                        isCursor
                          ? 'ring-2 ring-emerald-400 bg-emerald-500 text-slate-950 scale-105'
                          : isAccent
                          ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)]'
                          : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)]'
                      }`}
                    >
                      <div>{idx + 1}</div>
                      <div className="text-[8px] opacity-75">{idx % 2 === 0 ? '♩' : '&'}</div>
                    </div>
                  );
                })}
              </div>
              <div className="text-[11px] text-[var(--pg-text-muted)]">
                Barline Crossings: <strong>{bergonziOdd.barlineCrossings}</strong> · Resolves every{' '}
                <strong>{bergonziOdd.resolutionCycleSubdivisions}</strong> eighths ({bergonziOdd.pedalSteelCue})
              </div>
            </div>

            {/* Fixed Full 12/16-Bar Drop-In Form Recovery Groove Simulator */}
            <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-sm text-[var(--pg-accent-amber)]">
                  Drop-In Form Recovery ({dropInSchedule.totalBars} Bars @ {dropInBpm} BPM)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <select
                    aria-label="Form Preset"
                    value={dropInFormId}
                    onChange={e => {
                      setBlackoutRunning(false);
                      setDropInFormId(e.target.value as DropInFormId);
                    }}
                    className="px-2 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-bold"
                  >
                    <option value="12_bar_blues">12-Bar Blues</option>
                    <option value="32_bar_aaba_rhythm">16-Bar Rhythm Bridge</option>
                    <option value="16_bar_minor_vamp">16-Bar Minor Vamp</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setBlindBars(b => !b)}
                    className="px-2 py-1 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] font-bold inline-flex items-center gap-1"
                  >
                    {blindBars ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                    {blindBars ? 'Blind On' : 'Visible'}
                  </button>
                  <ConceptSendMenu
                    payload={{
                      kind: 'progression',
                      title: `${activeKey} ${dropInSchedule.formTitle}`,
                      root: activeKey,
                      bpm: dropInBpm,
                      progressionSlots: dropInSchedule.bars.map(b => ({
                        root: b.chordSymbol.match(/^([A-G][#b♯♭]?)/)?.[1] || activeKey,
                        type: b.chordSymbol.includes('m7') ? 'm7' : b.chordSymbol.includes('Maj7') ? 'M7' : 'dom7',
                        label: `${b.chordSymbol}`,
                        beats: 4,
                        midis: b.midis
                      })),
                      recommendedNeck: activeNeck
                    }}
                    label="Send Form ▾"
                    compact
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="text-[11px] flex items-center gap-1">
                  Start:
                  <input
                    type="number"
                    min={2}
                    max={dropInSchedule.totalBars - 2}
                    value={blackoutStartBar}
                    onChange={e => setBlackoutStartBar(Number(e.target.value))}
                    className="w-12 px-1.5 py-0.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
                  />
                </label>
                <label className="text-[11px] flex items-center gap-1">
                  Mute Bars:
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={blackoutLen}
                    onChange={e => setBlackoutLen(Number(e.target.value))}
                    className="w-12 px-1.5 py-0.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
                  />
                </label>
                <label className="text-[11px] flex items-center gap-1">
                  BPM:
                  <input
                    type="number"
                    min={60}
                    max={180}
                    value={dropInBpm}
                    onChange={e => setDropInBpm(Number(e.target.value))}
                    className="w-14 px-1.5 py-0.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => setBlackoutRunning(r => !r)}
                  className="luthier-btn-primary px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1"
                >
                  {blackoutRunning ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  {blackoutRunning ? `Stop (m.${currentBar}.${currentBeatInBar})` : 'Run Groove'}
                </button>
                {blackoutRunning && (
                  <button
                    type="button"
                    onClick={() => {
                      const diff = currentBar - dropInSchedule.reEntryBar;
                      if (diff === 0 && currentBeatInBar <= 2) {
                        setDropInVerdict(`Bullseye! Landed right on Bar ${dropInSchedule.reEntryBar} beat ${currentBeatInBar}!`);
                      } else {
                        setDropInVerdict(
                          `Hit m.${currentBar}.${currentBeatInBar} — Re-entry Target was Bar ${dropInSchedule.reEntryBar} (${diff > 0 ? `+${diff} bar late` : `${diff} bars early`}).`
                        );
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg border border-emerald-500/50 bg-emerald-500/20 text-emerald-200 font-bold"
                  >
                    Drop In Now!
                  </button>
                )}
              </div>

              {/* FIXED: Render ALL dropInSchedule.bars (never .slice(0, 12)!) */}
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-1">
                {dropInSchedule.bars.map(b => {
                  const isActive = blackoutRunning && currentBar === b.bar;
                  const hideLabel = blindBars && b.isMuted;
                  return (
                    <div
                      key={b.bar}
                      className={`p-1.5 rounded border text-center font-mono text-[10px] ${
                        isActive
                          ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold'
                          : b.bar === dropInSchedule.reEntryBar
                          ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-200'
                          : b.isMuted
                          ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                          : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)]'
                      }`}
                    >
                      <div>m.{b.bar}{isActive ? `.${currentBeatInBar}` : ''}</div>
                      <div className="truncate">{hideLabel ? 'SILENT' : b.chordSymbol}</div>
                    </div>
                  );
                })}
              </div>

              {dropInVerdict && (
                <div className="rounded border border-amber-500/40 bg-amber-500/15 px-2.5 py-1.5 text-[11px] font-bold text-amber-200">
                  {dropInVerdict}
                </div>
              )}

              <div className="text-[11px] text-emerald-300 font-semibold">
                Re-Entry Target (Bar {dropInSchedule.reEntryBar}): {dropInSchedule.reEntryChordSymbol} · Guide Tones: {dropInSchedule.reEntryGuideTones.join(' / ')}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
