// ============================================================================
// PEDALGOGUE CONSERVATORY — INTERACTIVE TIER 0 SANDBOX & PLAYGROUND SUITE
// Dedicated Stage 4 hands-on labs for every unit of THEO 101 & AURL 101:
//   1. Acoustics Overtone Additive Mixer & Beat-Frequency Calculator
//   2. Meter, Asymmetric Grouping, Tap Pocket & Metric Modulation
//   3. Pitch Space Workbench (Enharmonics, Scale-Degree Gravity, Rule of 9)
//   4. Coker "Interminable" Color-Tone Accumulator (1->5->3->7->11->9->13)
//   5. Triadic & Seventh-Chord Morphology Builder (Blocks/Arpeggios/Inversions)
//   6. Mehegan 60-Chord Matrix (12x5) + Rules 1-3 Drone Lab
//   7. Aebersold Book-Closed Root Finder
//   8. Bergonzi 3-Second Sing-Visualize-Play Timer & Blindfold Steel Prompt
//   9. Listening From Afar 6-Axis Critique Studio
// ============================================================================

import React, { useEffect, useMemo, useState } from 'react';
import {
  Eye,
  EyeOff,
  Gauge,
  HelpCircle,
  Play,
  Radio,
  Sparkles,
  Square,
  Timer,
  Volume2
} from 'lucide-react';
import { NeckType } from '../../types/pedalSteel';
import { Tier0SandboxKind } from '../classroomRouter';
import { soundEngine } from '../../services/soundEngine';
import { Note } from '../../utils/musicTheory';
import {
  formatSpelledPitch,
  getHarmonicSeriesPartials,
  getKeySignature,
  getParallelKey,
  getRelativeKey,
  NATURAL_PC,
  spellChordStrict,
  spelledPitchToMidi,
  SpelledPitch,
  spellMidiInKey
} from '../../theory/spelledPitch';
import {
  computeIntervalInversionAndCompound,
  generateEnharmonicSpellingChallenge
} from '../../theory/curriculumEnginesTiers1to3';
import {
  analyzeModalGravity,
  ModalGravityMode
} from '../../theory/chromaticAndFormEngine';
import {
  analyzeGestaltPulseGrouping,
  computeMetricModulationBpm,
  evaluateTapAccuracy,
  getSubdivisionIntervalMs,
  METER_SIGNATURES_CATALOG
} from '../../theory/rhythmMeterModulationEngine';
import {
  buildMeheganRuleDrill,
  generateBlindfoldedNeckPrompt,
  generateBookClosedRootPrompt
} from '../../theory/tier0FoundationsEngine';
import { SatbVoiceId } from '../../theory/satbScoreModel';
import { ListeningFromAfarPanel } from './ListeningFromAfarPanel';

interface Tier0SandboxesPanelProps {
  sandboxKind: Tier0SandboxKind;
  activeKey: string;
  activeNeck: NeckType;
  onOpenSweetenedTuner: () => void;
  onProjectVoicesToDock: (voices: Partial<Record<SatbVoiceId, SpelledPitch | null>>) => void;
  onCompleteListeningFromAfar: () => void;
}

const TWELVE_ROOTS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

type CokerModeId = 'ionian' | 'lydian' | 'dorian' | 'mixolydian' | 'aeolian';

const COKER_MODE_STEPS: Record<
  CokerModeId,
  Array<{
    degreeLabel: string;
    role: string;
    semitones: number;
    tensionNote: string;
  }>
> = {
  ionian: [
    { degreeLabel: '1', role: 'Root', semitones: 0, tensionNote: 'Gravitational home; pure consonance' },
    { degreeLabel: '5', role: 'Fifth', semitones: 7, tensionNote: 'Reinforces 3:2 overtone floor' },
    { degreeLabel: '3', role: 'Major 3rd', semitones: 4, tensionNote: 'Bright major modal identity' },
    { degreeLabel: '7', role: 'Major 7th', semitones: 11, tensionNote: 'Luminous upper leading-tone shimmer' },
    { degreeLabel: '11', role: 'Nat 11 (4th)', semitones: 5, tensionNote: 'Subdominant rub against Maj3 (use passing or sus4)' },
    { degreeLabel: '9', role: 'Major 9th', semitones: 2, tensionNote: 'Lyrical warmth above the 7th' },
    { degreeLabel: '13', role: 'Major 13th', semitones: 9, tensionNote: 'Open country/jazz 6th sweetness' }
  ],
  lydian: [
    { degreeLabel: '1', role: 'Root', semitones: 0, tensionNote: 'Acoustic bedrock' },
    { degreeLabel: '5', role: 'Fifth', semitones: 7, tensionNote: 'Open fifth anchor' },
    { degreeLabel: '3', role: 'Major 3rd', semitones: 4, tensionNote: 'Warm tonic major frame' },
    { degreeLabel: '7', role: 'Major 7th', semitones: 11, tensionNote: 'Suspended cinematic brightness' },
    { degreeLabel: '#11', role: 'Sharp 11th', semitones: 6, tensionNote: 'Hallmark Lydian floating halo — zero avoid rub!' },
    { degreeLabel: '9', role: 'Major 9th', semitones: 2, tensionNote: 'Joins #11 as upper major triad on ^2' },
    { degreeLabel: '13', role: 'Major 13th', semitones: 9, tensionNote: 'Expansive radiant resonance' }
  ],
  dorian: [
    { degreeLabel: '1', role: 'Root', semitones: 0, tensionNote: 'Minor tonic anchor' },
    { degreeLabel: '5', role: 'Fifth', semitones: 7, tensionNote: 'Stable tonal pillar' },
    { degreeLabel: '♭3', role: 'Minor 3rd', semitones: 3, tensionNote: 'Establishes minor emotional core' },
    { degreeLabel: '♭7', role: 'Minor 7th', semitones: 10, tensionNote: 'Relaxed minor modal pull' },
    { degreeLabel: '11', role: 'Natural 11th', semitones: 5, tensionNote: 'Velvety consonant suspension in minor!' },
    { degreeLabel: '9', role: 'Major 9th', semitones: 2, tensionNote: 'Rich minor-9th lyrical lift' },
    { degreeLabel: '♮13', role: 'Natural 13th', semitones: 9, tensionNote: 'Signature bright Dorian 6th vs. darker Aeolian ♭6' }
  ],
  mixolydian: [
    { degreeLabel: '1', role: 'Root', semitones: 0, tensionNote: 'Dominant/blues home frame' },
    { degreeLabel: '5', role: 'Fifth', semitones: 7, tensionNote: 'Pure acoustic frame' },
    { degreeLabel: '3', role: 'Major 3rd', semitones: 4, tensionNote: 'Bright major push' },
    { degreeLabel: '♭7', role: 'Minor 7th', semitones: 10, tensionNote: 'Bluesy tritone driver against 3rd' },
    { degreeLabel: '11', role: 'Nat 11 (Sus4)', semitones: 5, tensionNote: 'Strong suspended-4th dominant tension' },
    { degreeLabel: '9', role: 'Major 9th', semitones: 2, tensionNote: 'Standard 9th warmth (think C6/9 or G9)' },
    { degreeLabel: '13', role: 'Major 13th', semitones: 9, tensionNote: 'Classic pedal-steel & big-band dominant 13th' }
  ],
  aeolian: [
    { degreeLabel: '1', role: 'Root', semitones: 0, tensionNote: 'Natural minor anchor' },
    { degreeLabel: '5', role: 'Fifth', semitones: 7, tensionNote: 'Open minor frame' },
    { degreeLabel: '♭3', role: 'Minor 3rd', semitones: 3, tensionNote: 'Dark minor core' },
    { degreeLabel: '♭7', role: 'Minor 7th', semitones: 10, tensionNote: 'Aeolian subtonic color' },
    { degreeLabel: '11', role: 'Natural 11th', semitones: 5, tensionNote: 'Supple consonant minor 11th' },
    { degreeLabel: '9', role: 'Major 9th', semitones: 2, tensionNote: 'Minor 9th longing' },
    { degreeLabel: '♭13', role: 'Flat 13 (♭6)', semitones: 8, tensionNote: 'Deep melancholic gravity pulling down to 5' }
  ]
};

interface MorphQualitySpec {
  id: string;
  label: string;
  intervals: number[];
  spellSuffix: string;
  kind: 'triad' | 'seventh';
  character: string;
}

const MORPHOLOGY_QUALITIES: MorphQualitySpec[] = [
  { id: 'Maj', label: 'Major Triad', intervals: [0, 4, 7], spellSuffix: 'M', kind: 'triad', character: 'Pure P5 + M3 acoustic pillar (5/3, 6/3, 6/4)' },
  { id: 'Min', label: 'Minor Triad', intervals: [0, 3, 7], spellSuffix: 'm', kind: 'triad', character: 'Dark m3 base capped by stable P5' },
  { id: 'Dim', label: 'Diminished Triad', intervals: [0, 3, 6], spellSuffix: 'dim', kind: 'triad', character: 'Urgent tritone ♭5 pulling inward/outward' },
  { id: 'Aug', label: 'Augmented Triad', intervals: [0, 4, 8], spellSuffix: 'aug', kind: 'triad', character: 'Symmetrical 4+4+4 stack floating without root gravity' },
  { id: 'Maj7', label: 'Major 7th (Maj7)', intervals: [0, 4, 7, 11], spellSuffix: 'Maj7', kind: 'seventh', character: 'Tonic stability + bright M7 warmth (7, 6/5, 4/3, 4/2)' },
  { id: 'Dom7', label: 'Dominant 7th (7)', intervals: [0, 4, 7, 10], spellSuffix: '7', kind: 'seventh', character: 'Unstable 3–♭7 tritone engine demanding resolution' },
  { id: 'Min7', label: 'Minor 7th (m7)', intervals: [0, 3, 7, 10], spellSuffix: 'm7', kind: 'seventh', character: 'Supple ii/vi/iii predominant stability' },
  { id: 'HalfDim', label: 'Half-Diminished (ø7)', intervals: [0, 3, 6, 10], spellSuffix: 'm7b5', kind: 'seventh', character: 'Poignant minor-key ii chord (1–♭3–♭5–♭7)' },
  { id: 'FullDim', label: 'Diminished 7th (°7)', intervals: [0, 3, 6, 9], spellSuffix: 'dim7', kind: 'seventh', character: 'Symmetrical m3 cycle acting as 4-way enharmonic pivot' }
];

const MEHEGAN_QUALITIES = [
  { id: 'Maj7', label: 'Maj7', offsets: [0, 4, 7, 11], suffix: 'Maj7', ruleHint: '1 – 3 – 5 – 7' },
  { id: '7', label: '7 (Dom)', offsets: [0, 4, 7, 10], suffix: '7', ruleHint: '1 – 3 – 5 – ♭7' },
  { id: 'm7', label: 'm7', offsets: [0, 3, 7, 10], suffix: 'm7', ruleHint: '1 – ♭3 – 5 – ♭7' },
  { id: 'ø7', label: 'ø7 (m7♭5)', offsets: [0, 3, 6, 10], suffix: 'm7b5', ruleHint: '1 – ♭3 – ♭5 – ♭7' },
  { id: '°7', label: '°7 (Dim7)', offsets: [0, 3, 6, 9], suffix: 'dim7', ruleHint: '1 – ♭3 – ♭5 – 𝄫7' }
] as const;

export const Tier0SandboxesPanel: React.FC<Tier0SandboxesPanelProps> = ({
  sandboxKind,
  activeKey,
  activeNeck,
  onOpenSweetenedTuner,
  onProjectVoicesToDock,
  onCompleteListeningFromAfar
}) => {
  const playMidis = (midis: number[], centsOffsets?: number[], arpeggiate = false) => {
    soundEngine.init();
    const start = soundEngine.getCurrentAudioTime() + 0.03;
    midis.forEach((m, idx) => {
      soundEngine.playNote(new Note(m), {
        audioTime: arpeggiate ? start + idx * 0.25 : start + idx * 0.015,
        duration: arpeggiate ? 0.5 : 1.7,
        centsOffset: centsOffsets?.[idx] ?? 0,
        timbreOverride: 'pedal_steel',
        ignoreSatbMixer: true
      });
    });
  };

  // ---- 1. Acoustics & Additive Partial Mixer ----
  const [fundMidi, setFundMidi] = useState(40); // E2
  const [partialsTemperament, setPartialsTemperament] = useState<'pure' | 'equal'>('pure');
  const [activePartialMask, setActivePartialMask] = useState<number[]>([1, 2, 3, 4, 5]);
  const [m3DetuneCents, setM3DetuneCents] = useState<number>(-14);
  const partials = useMemo(() => getHarmonicSeriesPartials(fundMidi, 16, 440), [fundMidi]);

  const beatPhysics = useMemo(() => {
    const f1 = 440 * Math.pow(2, (fundMidi - 69) / 12);
    const pureFifthPartialHz = 5 * f1; // 5th harmonic (two octaves + pure M3)
    const etTargetMidi = fundMidi + 28; // two octaves + M3 above fundamental
    const playedHz =
      440 * Math.pow(2, (etTargetMidi - 69) / 12) * Math.pow(2, m3DetuneCents / 1200);
    const beatHz = Math.abs(pureFifthPartialHz - playedHz);
    return {
      f1: Math.round(f1 * 10) / 10,
      pureHz: Math.round(pureFifthPartialHz * 10) / 10,
      playedHz: Math.round(playedHz * 10) / 10,
      beatHz: Math.round(beatHz * 100) / 100
    };
  }, [fundMidi, m3DetuneCents]);

  // ---- 2. Meter & Gestalt ----
  const [meterId, setMeterId] = useState('7_8_223');
  const [meterBpm, setMeterBpm] = useState(104);
  const [meterPlaying, setMeterPlaying] = useState(false);
  const [activeBeatIdx, setActiveBeatIdx] = useState(0);
  const [tapTimestamps, setTapTimestamps] = useState<number[]>([]);
  const [modOldUnits, setModOldUnits] = useState(3);
  const [modNewUnits, setModNewUnits] = useState(4);

  const selectedMeter = useMemo(
    () => METER_SIGNATURES_CATALOG.find(m => m.id === meterId) || METER_SIGNATURES_CATALOG[0],
    [meterId]
  );
  const subdivMs = useMemo(
    () => getSubdivisionIntervalMs(meterBpm, selectedMeter),
    [meterBpm, selectedMeter]
  );
  useEffect(() => {
    if (!meterPlaying) return;
    let step = 0;
    soundEngine.init();
    setActiveBeatIdx(0);
    soundEngine.playMetronomeClick(true);
    const id = window.setInterval(() => {
      step = (step + 1) % selectedMeter.numerator;
      setActiveBeatIdx(step);
      soundEngine.playMetronomeClick(selectedMeter.accentPattern[step] === 'strong');
    }, subdivMs);
    return () => window.clearInterval(id);
  }, [meterPlaying, selectedMeter, subdivMs]);

  const gestalt = useMemo(() => {
    const accents: number[] = [];
    let c = 0;
    selectedMeter.beatGroupings.forEach(g => {
      accents.push(c);
      c += g;
    });
    return analyzeGestaltPulseGrouping(accents, selectedMeter.numerator);
  }, [selectedMeter]);

  const tapReport = useMemo(() => {
    if (tapTimestamps.length < 3) return null;
    const expected = Array.from({ length: tapTimestamps.length }, (_, i) => i * subdivMs);
    return evaluateTapAccuracy(expected, tapTimestamps);
  }, [tapTimestamps, subdivMs]);

  // ---- 3. Pitch Space Workbench (Enharmonics + Gravity + Rule of 9) ----
  const [pitchTab, setPitchTab] = useState<'enharmonic' | 'gravity' | 'intervals'>('enharmonic');
  const [enhVariant, setEnhVariant] = useState(0);
  const [enhPicked, setEnhPicked] = useState<string | null>(null);
  const [selectedDeg, setSelectedDeg] = useState<number>(7);
  const [gravityMode, setGravityMode] = useState<ModalGravityMode>('dorian');
  const [hasCharTone, setHasCharTone] = useState(true);
  const [ivRoot, setIvRoot] = useState('C4');
  const [ivTarget, setIvTarget] = useState('F#4');
  const [lowTestOctave, setLowTestOctave] = useState<2 | 3 | 4>(2);

  const enhChallenge = useMemo(
    () => generateEnharmonicSpellingChallenge(activeKey, enhVariant),
    [activeKey, enhVariant]
  );
  const enhOptions = useMemo(() => {
    const raw = [enhChallenge.expectedNotes, ...enhChallenge.distractorOptions];
    const shift = (activeKey.charCodeAt(0) + enhVariant) % raw.length;
    return [...raw.slice(shift), ...raw.slice(0, shift)];
  }, [enhChallenge, activeKey, enhVariant]);

  const relPar = useMemo(() => {
    const maj = getKeySignature(activeKey, 'major');
    return { maj, rel: getRelativeKey(maj), par: getParallelKey(maj) };
  }, [activeKey]);

  const gravityCheck = useMemo(() => {
    const ks = getKeySignature(activeKey, 'major');
    const pc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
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
    const pcs = baseOffsets[gravityMode].map(o => (pc + o) % 12);
    if (hasCharTone) pcs.push((pc + charOff[gravityMode]) % 12);
    return analyzeModalGravity(gravityMode, pcs, pc);
  }, [activeKey, gravityMode, hasCharTone]);

  const ivSummary = useMemo(
    () => computeIntervalInversionAndCompound(ivRoot, ivTarget),
    [ivRoot, ivTarget]
  );

  // ---- 4. Coker Color-Tone Drone Accumulator ----
  const [droneActive, setDroneActive] = useState(false);
  const [cokerMode, setCokerMode] = useState<CokerModeId>('lydian');
  const [unlockedStepCount, setUnlockedStepCount] = useState<number>(4);

  useEffect(() => {
    return () => {
      soundEngine.stopTonicDrone();
    };
  }, []);

  const activeTonicPc = useMemo(() => {
    const ks = getKeySignature(activeKey, 'major');
    return ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
  }, [activeKey]);

  const cokerPool = useMemo(() => {
    const ks = getKeySignature(activeKey, 'major');
    const baseMidi = 60 + activeTonicPc;
    return COKER_MODE_STEPS[cokerMode].map((st, idx) => {
      const midi = baseMidi + st.semitones + (st.semitones === 0 ? -12 : st.semitones === 2 ? 12 : 0);
      const spelled = spellMidiInKey(midi, ks);
      return {
        ...st,
        stepNum: idx + 1,
        midi,
        noteLabel: formatSpelledPitch(spelled, 'unicode', false),
        spelled
      };
    });
  }, [activeKey, activeTonicPc, cokerMode]);

  // ---- 5. Triadic & 7th-Chord Morphology Builder ----
  const [morphRoot, setMorphRoot] = useState<string>(activeKey || 'C');
  const [morphQualityId, setMorphQualityId] = useState<string>('Maj7');
  const [morphInversion, setMorphInversion] = useState<number>(0);
  const [morphPlayMode, setMorphPlayMode] = useState<'block' | 'arpeggio'>('block');

  const activeMorphSpec =
    MORPHOLOGY_QUALITIES.find(q => q.id === morphQualityId) || MORPHOLOGY_QUALITIES[4];

  useEffect(() => {
    if (activeMorphSpec.kind === 'triad' && morphInversion > 2) {
      setMorphInversion(0);
    }
  }, [activeMorphSpec.kind, morphInversion]);

  const morphChordData = useMemo(() => {
    const rawChord = spellChordStrict(morphRoot, activeMorphSpec.spellSuffix, 4);
    const len = rawChord.length;
    const inv = Math.min(morphInversion, len - 1);
    const rotated = [...rawChord.slice(inv), ...rawChord.slice(0, inv)].map((p, idx) => {
      const midi = spelledPitchToMidi(p);
      // ensure strictly ascending across inversion rotation
      if (idx === 0) return p;
      const prevMidi = spelledPitchToMidi(
        rawChord[(inv + idx - 1) % len]
      );
      let m = midi;
      const baseZero = spelledPitchToMidi(rawChord[inv]);
      while (m <= baseZero || m < prevMidi) m += 12;
      return { ...p, octave: Math.floor(m / 12) - 1 };
    });
    const midis = rotated.map(p => spelledPitchToMidi(p));
    // Re-normalize strictly ascending octaves cleanly
    const cleanMidis: number[] = [];
    rawChord
      .slice(inv)
      .concat(rawChord.slice(0, inv))
      .forEach((sp, idx) => {
        let m = spelledPitchToMidi(sp);
        if (idx > 0) {
          while (m <= cleanMidis[idx - 1]) m += 12;
        }
        cleanMidis.push(m);
      });
    const figuredLabels =
      activeMorphSpec.kind === 'triad'
        ? ['Root (5/3)', '1st Inv (6/3)', '2nd Inv (6/4)']
        : ['Root (7)', '1st Inv (6/5)', '2nd Inv (4/3)', '3rd Inv (4/2)'];

    return {
      spelledLabels: rawChord
        .slice(inv)
        .concat(rawChord.slice(0, inv))
        .map(p => formatSpelledPitch(p, 'unicode', false)),
      midis: cleanMidis,
      figuredLabel: figuredLabels[inv] || 'Root',
      spelledVoices: rotated
    };
  }, [morphRoot, activeMorphSpec, morphInversion]);

  // ---- 6. Mehegan 60-Chord Matrix & Rules 1-3 ----
  const [meheganTab, setMeheganTab] = useState<'matrix' | 'rules'>('matrix');
  const [meheganRule, setMeheganRule] = useState<1 | 2 | 3>(1);
  const [meheganSeed, setMeheganSeed] = useState(0);
  const [practicedSixtyIds, setPracticedSixtyIds] = useState<Record<string, boolean>>({});
  const [selectedSixtyInfo, setSelectedSixtyInfo] = useState<string>(
    'Click any cell in the 12 × 5 grid to hear, spell, and log chord mastery.'
  );
  const [sixtyQuizTarget, setSixtyQuizTarget] = useState<{
    root: string;
    qualId: string;
    midis: number[];
    answer: string | null;
  } | null>(null);

  const meheganDrill = useMemo(
    () => buildMeheganRuleDrill(meheganRule, activeKey, meheganSeed),
    [meheganRule, activeKey, meheganSeed]
  );

  // ---- 7. Book-Closed Roots ----
  const [rootSeed, setRootSeed] = useState(0);
  const [pickedRootOpt, setPickedRootOpt] = useState<string | null>(null);
  const rootFinder = useMemo(
    () => generateBookClosedRootPrompt(activeKey, rootSeed),
    [activeKey, rootSeed]
  );

  // ---- 8. Bergonzi Visualization Timer ----
  const [blindSeed, setBlindSeed] = useState(0);
  const [showBlindAnswer, setShowBlindAnswer] = useState(false);
  const [vizCountdown, setVizCountdown] = useState<number | null>(null);
  const blindPrompt = useMemo(
    () => generateBlindfoldedNeckPrompt(activeKey, activeNeck, blindSeed),
    [activeKey, activeNeck, blindSeed]
  );

  useEffect(() => {
    if (vizCountdown === null) return;
    if (vizCountdown <= 0) {
      setVizCountdown(null);
      setShowBlindAnswer(true);
      return;
    }
    const timer = window.setTimeout(() => setVizCountdown(c => (c !== null ? c - 1 : null)), 1000);
    return () => window.clearTimeout(timer);
  }, [vizCountdown]);

  return (
    <div className="space-y-4 text-xs">
      {/* 1. ACOUSTICS OVERTONE MIXER + BEAT CALCULATOR */}
      {sandboxKind === 'acoustics_tonebar' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Fundamental"
                value={fundMidi}
                onChange={e => setFundMidi(Number(e.target.value))}
                className="px-2.5 py-1.5 rounded bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)]"
              >
                <option value={36}>C2 (65.4 Hz)</option>
                <option value={40}>E2 (82.4 Hz · E9 Open)</option>
                <option value={43}>G2 (98.0 Hz)</option>
                <option value={45}>A2 (110.0 Hz)</option>
              </select>
              <button
                type="button"
                onClick={() => setPartialsTemperament(t => (t === 'pure' ? 'equal' : 'pure'))}
                className="px-3 py-1.5 rounded font-bold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)]"
              >
                Mode: {partialsTemperament === 'pure' ? 'Pure Overtones' : '12-TET Snapped'}
              </button>
            </div>
            <button
              type="button"
              onClick={onOpenSweetenedTuner}
              className="luthier-btn-primary px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1.5"
            >
              <Gauge className="w-3.5 h-3.5" /> Launch Live JI Strobe Tuner
            </button>
          </div>

          {/* Interactive Additive Mixer & Live Beat Rate Simulator */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[var(--pg-accent-amber)]">
                  Additive Overtone Mixer (Partials 1–8)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.init();
                    activePartialMask.forEach(num => {
                      const p = partials.find(item => item.partialNumber === num);
                      if (p) {
                        soundEngine.playNote(new Note(spelledPitchToMidi(p.spelledPitch)), {
                          duration: 1.8,
                          centsOffset: partialsTemperament === 'pure' ? p.centsDeviation : 0,
                          timbreOverride: num === 1 ? 'warm_strings' : 'pedal_steel',
                          ignoreSatbMixer: true
                        });
                      }
                    });
                  }}
                  className="luthier-btn-primary px-2.5 py-1 rounded font-bold inline-flex items-center gap-1"
                >
                  <Play className="w-3 h-3" /> Hear Active Stack ({activePartialMask.length})
                </button>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {partials.slice(0, 8).map(p => {
                  const active = activePartialMask.includes(p.partialNumber);
                  return (
                    <button
                      key={p.partialNumber}
                      type="button"
                      onClick={() =>
                        setActivePartialMask(prev =>
                          prev.includes(p.partialNumber)
                            ? prev.filter(n => n !== p.partialNumber)
                            : [...prev, p.partialNumber].sort((a, b) => a - b)
                        )
                      }
                      className={`p-2 rounded border text-left transition ${
                        active
                          ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] text-[var(--pg-accent-amber)] font-bold'
                          : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)] text-[var(--pg-text-muted)]'
                      }`}
                    >
                      <div className="font-mono">
                        #{p.partialNumber} · {p.ratioLabel}
                      </div>
                      <div className="text-[10px]">
                        {formatSpelledPitch(p.spelledPitch, 'unicode', false)}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[var(--pg-accent-amber)]">
                  Live M3 Beat-Frequency Lab (5:4 vs. Detune)
                </span>
                <span
                  className={`font-mono font-bold px-2 py-0.5 rounded border ${
                    beatPhysics.beatHz < 0.6
                      ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-300'
                      : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
                  }`}
                >
                  Beat: {beatPhysics.beatHz} Hz
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-mono w-16">{m3DetuneCents >= 0 ? `+${m3DetuneCents}¢` : `${m3DetuneCents}¢`}</span>
                <input
                  type="range"
                  aria-label="Major 3rd Detune Cents"
                  min={-25}
                  max={25}
                  value={m3DetuneCents}
                  onChange={e => setM3DetuneCents(Number(e.target.value))}
                  className="flex-1 accent-[var(--pg-accent-amber)]"
                />
                <button
                  type="button"
                  onClick={() => setM3DetuneCents(-14)}
                  className="px-2 py-1 rounded border border-emerald-500/40 bg-emerald-500/15 text-[10px] font-bold"
                >
                  JI (-14¢)
                </button>
                <button
                  type="button"
                  onClick={() => setM3DetuneCents(0)}
                  className="px-2 py-1 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] text-[10px] font-bold"
                >
                  12-TET (0¢)
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--pg-text-muted)]">
                <span>
                  5th Partial: <strong className="font-mono">{beatPhysics.pureHz} Hz</strong> · Bar M3:{' '}
                  <strong className="font-mono">{beatPhysics.playedHz} Hz</strong>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    playMidis([fundMidi + 12, fundMidi + 19, fundMidi + 28], [0, 2, m3DetuneCents], false)
                  }
                  className="luthier-btn-primary px-3 py-1 rounded font-bold inline-flex items-center gap-1"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Audition Triad
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {partials.map(p => (
              <button
                key={p.partialNumber}
                type="button"
                onClick={() => {
                  soundEngine.init();
                  soundEngine.playNote(new Note(fundMidi), {
                    duration: 1.4,
                    timbreOverride: 'warm_strings'
                  });
                  soundEngine.playNote(new Note(spelledPitchToMidi(p.spelledPitch)), {
                    duration: 1.4,
                    centsOffset: partialsTemperament === 'pure' ? p.centsDeviation : 0,
                    timbreOverride: 'pedal_steel'
                  });
                }}
                className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-2 text-left hover:border-[var(--pg-border-accent)]"
              >
                <div className="font-mono font-bold text-[var(--pg-accent-amber)]">
                  #{p.partialNumber} ({p.ratioLabel}) · {formatSpelledPitch(p.spelledPitch, 'unicode', true)}
                </div>
                <div className="text-[10px] text-[var(--pg-text-muted)]">{p.intervalLabel}</div>
                <div className="font-mono text-[10px] text-emerald-300">
                  {p.centsDeviation >= 0 ? `+${p.centsDeviation}` : p.centsDeviation}¢ · {p.frequencyHz} Hz
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 2. METER, TAP POCKET & METRIC MODULATION */}
      {sandboxKind === 'meter_gestalt' && (
        <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              aria-label="Meter Profile"
              value={meterId}
              onChange={e => {
                setMeterId(e.target.value);
                setTapTimestamps([]);
              }}
              className="px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-semibold"
            >
              {METER_SIGNATURES_CATALOG.map(m => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
            <div className="flex items-center gap-2">
              <span className="font-mono">{meterBpm} BPM</span>
              <input
                type="range"
                min={60}
                max={160}
                value={meterBpm}
                onChange={e => setMeterBpm(Number(e.target.value))}
                className="w-24 accent-[var(--pg-accent-amber)]"
              />
              <button
                type="button"
                onClick={() => setMeterPlaying(p => !p)}
                className="luthier-btn-primary px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1"
              >
                {meterPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {meterPlaying ? 'Stop' : 'Play Pulse'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {selectedMeter.accentPattern.map((acc, idx) => (
              <div
                key={idx}
                className={`min-w-[34px] px-2 py-2 rounded border text-center font-mono font-bold ${
                  meterPlaying && activeBeatIdx === idx
                    ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)]'
                    : acc === 'strong'
                    ? 'border-amber-500/40 bg-amber-500/15'
                    : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)]'
                }`}
              >
                {idx + 1}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-2.5 space-y-1.5">
              <div className="font-bold text-[var(--pg-accent-amber)]">Gestalt Analysis</div>
              <div>{gestalt.summary}</div>
              <div className="text-[11px] text-[var(--pg-text-muted)]">
                Ratio: {modOldUnits}→{modNewUnits} ={' '}
                <strong className="font-mono">
                  {computeMetricModulationBpm(meterBpm, modOldUnits, modNewUnits)} BPM
                </strong>{' '}
                <button
                  type="button"
                  onClick={() => {
                    setModOldUnits(u => (u === 3 ? 2 : 3));
                    setModNewUnits(4);
                  }}
                  className="underline ml-1"
                >
                  (Swap)
                </button>
              </div>
            </div>
            <div className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-2.5 space-y-1.5">
              <button
                type="button"
                onClick={() =>
                  setTapTimestamps(prev => [...prev.slice(-15), performance.now()])
                }
                className="w-full min-h-[38px] rounded border border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] font-bold"
              >
                Tap Pulse ({tapTimestamps.length})
              </button>
              {tapReport && (
                <div className="font-mono text-[11px]">
                  {tapReport.accuracyPct}% ({tapReport.tendency.replace('_', ' ')},{' '}
                  {tapReport.meanErrorMs >= 0 ? `+${tapReport.meanErrorMs}` : tapReport.meanErrorMs}ms)
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. PITCH SPACE WORKBENCH (ENHARMONICS + GRAVITY + RULE OF 9) */}
      {(sandboxKind === 'enharmonic_grammar' ||
        sandboxKind === 'modal_gravity' ||
        sandboxKind === 'intervals_low_limit') && (
        <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
          <div className="flex flex-wrap gap-1.5 border-b border-[var(--pg-border)] pb-2.5">
            {(
              [
                { id: 'enharmonic', label: 'A. Strict Enharmonic Spelling' },
                { id: 'gravity', label: 'B. Scale-Degree Gravity & Rel/Parallel Keys' },
                { id: 'intervals', label: 'C. Rule of 9 & Low-Interval Limit' }
              ] as const
            ).map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => setPitchTab(t.id)}
                className={`px-3 py-1.5 rounded-lg font-bold border ${
                  pitchTab === t.id
                    ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                    : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {pitchTab === 'enharmonic' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-bold text-sm">Strict Enharmonic Sandbox ({activeKey})</span>
                <button
                  type="button"
                  onClick={() => {
                    setEnhVariant(v => v + 1);
                    setEnhPicked(null);
                  }}
                  className="text-xs font-bold text-[var(--pg-accent-amber)] hover:underline"
                >
                  Next Chord / Scale →
                </button>
              </div>
              <p>{enhChallenge.prompt}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {enhOptions.map(opt => {
                  const joined = opt.join(' – ');
                  const expected = enhChallenge.expectedNotes.join(' – ');
                  return (
                    <button
                      key={joined}
                      type="button"
                      onClick={() => setEnhPicked(joined)}
                      className={`p-2.5 rounded-lg border font-mono font-bold text-left ${
                        enhPicked
                          ? joined === expected
                            ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200'
                            : enhPicked === joined
                            ? 'border-rose-500 bg-rose-500/20 text-rose-200'
                            : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)]'
                          : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)]'
                      }`}
                    >
                      {joined}
                    </button>
                  );
                })}
              </div>
              {enhPicked && (
                <div className="rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] p-2.5 text-[11px]">
                  {enhChallenge.explanation}
                </div>
              )}
            </div>
          )}

          {pitchTab === 'gravity' && (
            <div className="space-y-3">
              <div className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-3 space-y-2">
                <div className="font-bold text-[var(--pg-accent-amber)]">
                  Tendency-Tone Gravity Over {activeKey} Tonic Drone
                </div>
                <div className="grid grid-cols-7 gap-1.5">
                  {[
                    { deg: 1, semi: 0, pull: 'Stable ^1', target: 0 },
                    { deg: 2, semi: 2, pull: 'Bridge → ^1/^3', target: 0 },
                    { deg: 3, semi: 4, pull: 'Stable ^3', target: 4 },
                    { deg: 4, semi: 5, pull: 'Pulls ↓ to ^3', target: 4 },
                    { deg: 5, semi: 7, pull: 'Stable ^5', target: 7 },
                    { deg: 6, semi: 9, pull: 'Pulls ↓ to ^5', target: 7 },
                    { deg: 7, semi: 11, pull: 'Urgent ↑ to ^1', target: 12 }
                  ].map(item => (
                    <button
                      key={item.deg}
                      type="button"
                      onClick={() => {
                        setSelectedDeg(item.deg);
                        const base = 60 + activeTonicPc;
                        playMidis([base - 12, base + item.semi, base + item.target], undefined, true);
                      }}
                      className={`p-2 rounded border text-center transition ${
                        selectedDeg === item.deg
                          ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] font-bold'
                          : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)]'
                      }`}
                    >
                      <div className="font-mono text-[var(--pg-accent-amber)]">^{item.deg}</div>
                      <div className="text-[9px] text-[var(--pg-text-muted)]">{item.pull}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {[
                  { tag: 'Tonic Major', label: relPar.maj.label, fifths: relPar.maj.fifths, root: relPar.maj.tonic, qual: 'M' },
                  { tag: 'Relative Minor', label: relPar.rel.label, fifths: relPar.rel.fifths, root: relPar.rel.tonic, qual: 'm' },
                  { tag: 'Parallel Minor', label: relPar.par.label, fifths: relPar.par.fifths, root: relPar.par.tonic, qual: 'm' }
                ].map(item => (
                  <button
                    key={item.tag}
                    type="button"
                    onClick={() => {
                      const chord = spellChordStrict(
                        formatSpelledPitch({ ...item.root, octave: 4 }, 'ascii', false),
                        item.qual,
                        4
                      );
                      playMidis(chord.map(p => spelledPitchToMidi(p)), undefined, false);
                    }}
                    className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-2.5 text-left hover:border-[var(--pg-border-accent)]"
                  >
                    <div className="text-[10px] text-[var(--pg-text-muted)]">{item.tag}</div>
                    <div className="font-bold text-[var(--pg-accent-amber)]">{item.label}</div>
                    <div className="text-[10px] font-mono">
                      {Math.abs(item.fifths)} {item.fifths >= 0 ? '♯' : '♭'} · Hear
                    </div>
                  </button>
                ))}
              </div>

              <div className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-2.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px]">{gravityCheck.feedback}</span>
                <div className="flex items-center gap-1.5">
                  <select
                    aria-label="Modal Gravity Mode"
                    value={gravityMode}
                    onChange={e => setGravityMode(e.target.value as ModalGravityMode)}
                    className="px-2 py-1 rounded bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)]"
                  >
                    <option value="dorian">Dorian (^6)</option>
                    <option value="phrygian">Phrygian (♭^2)</option>
                    <option value="lydian">Lydian (♯^4)</option>
                    <option value="mixolydian">Mixolydian (♭^7)</option>
                    <option value="aeolian">Aeolian (♭^6)</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setHasCharTone(v => !v)}
                    className="px-2 py-1 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] font-bold"
                  >
                    Char Tone: {hasCharTone ? 'On' : 'Off'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {pitchTab === 'intervals' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold">Rule of 9 &amp; Compound Explorer:</span>
                <input
                  aria-label="Lower Note"
                  value={ivRoot}
                  onChange={e => setIvRoot(e.target.value)}
                  className="w-16 px-2 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-mono"
                />
                <span>→</span>
                <input
                  aria-label="Upper Note"
                  value={ivTarget}
                  onChange={e => setIvTarget(e.target.value)}
                  className="w-16 px-2 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-mono"
                />
                <span className="font-mono text-[var(--pg-accent-amber)] font-bold">
                  Simple: {ivSummary.simple.shortName} · Inv: {ivSummary.inversion.shortName} · Comp:{' '}
                  {ivSummary.compound.shortName}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--pg-border)]">
                <span className="font-bold">Critical-Band Low-Interval Limit:</span>
                {([2, 3, 4] as const).map(oct => (
                  <button
                    key={oct}
                    type="button"
                    onClick={() => {
                      setLowTestOctave(oct);
                      const base = 12 * (oct + 1);
                      playMidis([base, base + 4, base + 7], undefined, false);
                    }}
                    className={`px-3 py-1.5 rounded-lg border font-bold ${
                      lowTestOctave === oct
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                        : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
                    }`}
                  >
                    Hear C{oct} Major Triad ({oct === 2 ? 'Muddy!' : oct === 3 ? 'Border' : 'Clear'})
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 4. COKER "INTERMINABLE" COLOR-TONE ACCUMULATOR */}
      {sandboxKind === 'coker_color_drone' && (
        <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold text-sm text-[var(--pg-accent-amber)]">
                Coker &ldquo;Interminable&rdquo; Color-Tone Accumulator ({activeKey} Drone)
              </div>
              <div className="text-[11px] text-[var(--pg-text-muted)]">
                Unlock degrees one at a time in acoustic tension order: 1 → 5 → 3 → 7 → 11 → 9 → 13
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Coker Drone Mode"
                value={cokerMode}
                onChange={e => setCokerMode(e.target.value as CokerModeId)}
                className="px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-bold"
              >
                <option value="lydian">Lydian (♯11 Halo)</option>
                <option value="ionian">Ionian (Major)</option>
                <option value="dorian">Dorian (♮13 Minor)</option>
                <option value="mixolydian">Mixolydian (Dom ♭7)</option>
                <option value="aeolian">Aeolian (♭13 Minor)</option>
              </select>

              <button
                type="button"
                onClick={() => {
                  if (droneActive) {
                    soundEngine.stopTonicDrone();
                    setDroneActive(false);
                  } else {
                    soundEngine.startTonicDrone(activeKey);
                    setDroneActive(true);
                  }
                }}
                className={`px-3 py-1.5 rounded-lg font-bold border inline-flex items-center gap-1.5 ${
                  droneActive
                    ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                    : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
                }`}
              >
                <Radio className="w-3.5 h-3.5" />
                {droneActive ? `${activeKey} Drone On` : `Start ${activeKey} Drone`}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {cokerPool.map(item => {
              const unlocked = item.stepNum <= unlockedStepCount;
              return (
                <button
                  key={item.degreeLabel}
                  type="button"
                  onClick={() => {
                    setUnlockedStepCount(item.stepNum);
                    playMidis(
                      cokerPool.slice(0, item.stepNum).map(x => x.midi),
                      undefined,
                      true
                    );
                  }}
                  className={`rounded-xl border p-2.5 text-left transition space-y-1 ${
                    unlocked
                      ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)]'
                      : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)] opacity-65 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono">
                    <span className="font-bold text-[var(--pg-accent-amber)]">
                      #{item.stepNum} · {item.degreeLabel}
                    </span>
                    <span className="font-bold">{item.noteLabel}</span>
                  </div>
                  <div className="text-[10px] font-semibold">{item.role}</div>
                  <div className="text-[10px] text-[var(--pg-text-muted)] leading-snug">
                    {item.tensionNote}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-[var(--pg-text-muted)]">
              Active Color Pool ({unlockedStepCount}/7):{' '}
              <strong className="font-mono text-[var(--pg-text-main)]">
                {cokerPool
                  .slice(0, unlockedStepCount)
                  .map(x => `${x.degreeLabel}(${x.noteLabel})`)
                  .join(' · ')}
              </strong>
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  playMidis(
                    cokerPool.slice(0, unlockedStepCount).map(x => x.midi),
                    undefined,
                    true
                  )
                }
                className="luthier-btn-primary px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1"
              >
                <Play className="w-3.5 h-3.5" /> Strum Accumulated Ladder
              </button>
              <button
                type="button"
                onClick={() => {
                  const active = cokerPool.slice(0, unlockedStepCount);
                  onProjectVoicesToDock({
                    B: active[0]?.spelled || null,
                    T: active[1]?.spelled || null,
                    A: active[2]?.spelled || null,
                    S: active[active.length - 1]?.spelled || null
                  });
                }}
                className="px-3 py-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 text-amber-200 font-bold"
              >
                Project to Steel Dock
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. TRIADIC & 7TH-CHORD MORPHOLOGY BUILDER */}
      {sandboxKind === 'triad_seventh_morphology' && (
        <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold text-sm text-[var(--pg-accent-amber)]">
                Triadic &amp; Seventh-Chord Morphology Builder
              </div>
              <div className="text-[11px] text-[var(--pg-text-muted)]">
                Inspect all 4 triad species, 5 foundational 7ths, inversions (5/3–4/2) &amp; vertical vs. arpeggio hearing.
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Chord Root"
                value={morphRoot}
                onChange={e => setMorphRoot(e.target.value)}
                className="px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-bold"
              >
                {TWELVE_ROOTS.map(r => (
                  <option key={r} value={r}>
                    Root: {r}
                  </option>
                ))}
              </select>

              <select
                aria-label="Chord Quality"
                value={morphQualityId}
                onChange={e => setMorphQualityId(e.target.value)}
                className="px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-bold"
              >
                {MORPHOLOGY_QUALITIES.map(q => (
                  <option key={q.id} value={q.id}>
                    {q.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() =>
                  setMorphPlayMode(m => (m === 'block' ? 'arpeggio' : 'block'))
                }
                className="px-2.5 py-1.5 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] font-bold"
              >
                {morphPlayMode === 'block' ? 'Vertical Block' : 'Horizontal Arpeggio'}
              </button>
            </div>
          </div>

          {/* Inversion Selector */}
          <div className="flex flex-wrap gap-1.5">
            {(activeMorphSpec.kind === 'triad'
              ? [0, 1, 2]
              : [0, 1, 2, 3]
            ).map(inv => {
              const labels =
                activeMorphSpec.kind === 'triad'
                  ? ['Root (5/3)', '1st Inv (6/3)', '2nd Inv (6/4)']
                  : ['Root (7)', '1st Inv (6/5)', '2nd Inv (4/3)', '3rd Inv (4/2)'];
              return (
                <button
                  key={inv}
                  type="button"
                  onClick={() => {
                    setMorphInversion(inv);
                  }}
                  className={`px-3 py-1.5 rounded-lg font-bold border ${
                    morphInversion === inv
                      ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                      : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
                  }`}
                >
                  {labels[inv]}
                </button>
              );
            })}
          </div>

          {/* Readout + Play + Project */}
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="font-mono text-sm font-bold text-[var(--pg-accent-amber)]">
                {morphRoot} {activeMorphSpec.label} · {morphChordData.figuredLabel}
              </div>
              <div className="font-mono text-xs">
                Bottom → Top:{' '}
                <strong>{morphChordData.spelledLabels.join(' – ')}</strong>
              </div>
              <div className="text-[11px] text-[var(--pg-text-muted)]">
                {activeMorphSpec.character}
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  playMidis(morphChordData.midis, undefined, morphPlayMode === 'arpeggio')
                }
                className="luthier-btn-primary px-3.5 py-2 rounded-lg font-bold inline-flex items-center gap-1.5"
              >
                <Play className="w-3.5 h-3.5" /> Play {morphPlayMode === 'block' ? 'Block' : 'Arpeggio'}
              </button>
              <button
                type="button"
                onClick={() =>
                  onProjectVoicesToDock({
                    B: morphChordData.spelledVoices[0] || null,
                    T: morphChordData.spelledVoices[1] || null,
                    A: morphChordData.spelledVoices[2] || null,
                    S: morphChordData.spelledVoices[3] || morphChordData.spelledVoices[2] || null
                  })
                }
                className="px-3 py-2 rounded-lg border border-amber-400/50 bg-amber-500/15 text-amber-200 font-bold"
              >
                Project to Steel Dock
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. MEHEGAN 60-CHORD MATRIX (12x5) + RULES 1-3 DRONE LAB */}
      {(sandboxKind === 'mehegan_sixty_chords' || sandboxKind === 'mehegan_ear') && (
        <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setMeheganTab('matrix')}
                className={`px-3 py-1.5 rounded-lg font-bold border ${
                  meheganTab === 'matrix'
                    ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                    : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
                }`}
              >
                Lesson 6: 60-Chord Matrix ({Object.keys(practicedSixtyIds).length}/60)
              </button>
              <button
                type="button"
                onClick={() => setMeheganTab('rules')}
                className={`px-3 py-1.5 rounded-lg font-bold border ${
                  meheganTab === 'rules'
                    ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                    : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
                }`}
              >
                Rules 1–3 Drone Mutation
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                if (droneActive) {
                  soundEngine.stopTonicDrone();
                  setDroneActive(false);
                } else {
                  soundEngine.startTonicDrone(activeKey);
                  setDroneActive(true);
                }
              }}
              className={`px-3 py-1.5 rounded-lg font-bold border ${
                droneActive
                  ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                  : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
              }`}
            >
              {droneActive ? 'Drone Active' : 'Start Tonic Drone'}
            </button>
          </div>

          {meheganTab === 'matrix' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--pg-text-muted)]">{selectedSixtyInfo}</span>
                <button
                  type="button"
                  onClick={() => {
                    const randRoot = TWELVE_ROOTS[Math.floor(Math.random() * TWELVE_ROOTS.length)];
                    const randQual =
                      MEHEGAN_QUALITIES[Math.floor(Math.random() * MEHEGAN_QUALITIES.length)];
                    const spelled = spellChordStrict(randRoot, randQual.suffix, 4);
                    const midis = spelled.map(p => spelledPitchToMidi(p));
                    setSixtyQuizTarget({
                      root: randRoot,
                      qualId: randQual.id,
                      midis,
                      answer: null
                    });
                    playMidis(midis, undefined, true);
                  }}
                  className="luthier-btn-primary px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1"
                >
                  <HelpCircle className="w-3.5 h-3.5" /> Quiz Me (Blind 60-Chord Ear)
                </button>
              </div>

              {sixtyQuizTarget && (
                <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => playMidis(sixtyQuizTarget.midis, undefined, true)}
                      className="px-2.5 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-bold inline-flex items-center gap-1"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> Replay Mystery Chord
                    </button>
                    <span className="font-semibold">Identify Quality:</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {MEHEGAN_QUALITIES.map(q => {
                      const chosen = sixtyQuizTarget.answer;
                      const isCorrect = q.id === sixtyQuizTarget.qualId;
                      return (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() =>
                            setSixtyQuizTarget(prev => (prev ? { ...prev, answer: q.id } : null))
                          }
                          className={`px-2.5 py-1 rounded border font-bold ${
                            chosen
                              ? isCorrect
                                ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200'
                                : chosen === q.id
                                ? 'border-rose-500 bg-rose-500/20 text-rose-200'
                                : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)]'
                              : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)]'
                          }`}
                        >
                          {q.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="overflow-x-auto">
                <div className="min-w-[540px] space-y-1">
                  {MEHEGAN_QUALITIES.map(q => (
                    <div
                      key={q.id}
                      className="grid grid-cols-[76px_repeat(12,minmax(0,1fr))] gap-1 items-center"
                    >
                      <div className="font-mono font-bold text-[10px] text-[var(--pg-accent-amber)] pr-1 truncate">
                        {q.label}
                      </div>
                      {TWELVE_ROOTS.map(r => {
                        const cellId = `${r}_${q.id}`;
                        const done = !!practicedSixtyIds[cellId];
                        return (
                          <button
                            key={cellId}
                            type="button"
                            onClick={() => {
                              const spelled = spellChordStrict(r, q.suffix, 4);
                              const midis = spelled.map(p => spelledPitchToMidi(p));
                              playMidis(midis, undefined, false);
                              onProjectVoicesToDock({
                                B: spelled[0] || null,
                                T: spelled[1] || null,
                                A: spelled[2] || null,
                                S: spelled[3] || null
                              });
                              setPracticedSixtyIds(prev => ({ ...prev, [cellId]: true }));
                              setSelectedSixtyInfo(
                                `${r}${q.id} (${q.ruleHint}): ${spelled
                                  .map(p => formatSpelledPitch(p, 'unicode', false))
                                  .join(' – ')}`
                              );
                            }}
                            className={`px-1 py-1.5 rounded border text-center font-mono text-[10px] font-bold transition ${
                              done
                                ? 'border-emerald-500/50 bg-emerald-500/20 text-emerald-200'
                                : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)] hover:border-[var(--pg-border-accent)]'
                            }`}
                          >
                            {r}
                            {q.id === '7' ? '7' : q.id === '°7' ? '°' : q.id === 'ø7' ? 'ø' : q.id === 'm7' ? 'm' : 'M'}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {meheganTab === 'rules' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {([1, 2, 3] as const).map(r => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setMeheganRule(r)}
                      className={`px-3 py-1 rounded-lg font-bold border ${
                        meheganRule === r
                          ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                          : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
                      }`}
                    >
                      Rule {r}
                    </button>
                  ))}
                  {meheganRule === 2 && (
                    <button
                      type="button"
                      onClick={() => setMeheganSeed(s => s + 1)}
                      className="px-2.5 py-1 rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)]"
                    >
                      Permute 7th
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => playMidis(meheganDrill.expectedMidis, undefined, true)}
                  className="luthier-btn-primary px-3 py-1 rounded-lg font-bold inline-flex items-center gap-1"
                >
                  <Play className="w-3.5 h-3.5" /> Hear {meheganDrill.chordQualityLabel}
                </button>
              </div>
              <div className="grid grid-cols-4 gap-2">
                {meheganDrill.degreeLabels.map((d, i) => (
                  <div
                    key={`${d}_${i}`}
                    className="rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-2 text-center"
                  >
                    <div className="font-mono text-[var(--pg-accent-amber)]">{d}</div>
                    <div className="font-bold">{meheganDrill.noteNames[i]}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 7. AEBERSOLD BOOK-CLOSED ROOT FINDER */}
      {sandboxKind === 'book_closed_roots' && (
        <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sm">Aebersold Book-Closed Root Finder ({activeKey})</span>
            <button
              type="button"
              onClick={() => {
                setRootSeed(s => s + 1);
                setPickedRootOpt(null);
              }}
              className="text-xs text-[var(--pg-accent-amber)] font-bold hover:underline"
            >
              New Mystery Sequence →
            </button>
          </div>
          <p className="text-[11px] text-[var(--pg-text-muted)]">
            Keep chord symbols hidden! Listen first, sing ONLY the lowest bass motion, then pick the scale-degree bass path.
          </p>
          <button
            type="button"
            onClick={() => {
              soundEngine.stopAllVoices();
              const start = soundEngine.getCurrentAudioTime() + 0.04;
              rootFinder.chordMidis.forEach((arr, idx) => {
                arr.forEach(m => {
                  soundEngine.playNote(new Note(m), {
                    audioTime: start + idx * 0.85,
                    duration: 0.78,
                    timbreOverride: 'rhodes',
                    ignoreSatbMixer: true
                  });
                });
              });
            }}
            className="luthier-btn-primary px-3.5 py-2 rounded-lg font-bold inline-flex items-center gap-1.5"
          >
            <Volume2 className="w-3.5 h-3.5" /> Play Mystery Roots
          </button>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {rootFinder.options.map(opt => (
              <button
                key={opt}
                type="button"
                onClick={() => setPickedRootOpt(opt)}
                className={`w-full text-left px-3 py-2 rounded-lg border ${
                  pickedRootOpt
                    ? opt === rootFinder.correctOption
                      ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200 font-bold'
                      : pickedRootOpt === opt
                      ? 'border-rose-500 bg-rose-500/20 text-rose-200'
                      : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)]'
                    : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)]'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* 8. BERGONZI 3-SECOND SING-VISUALIZE-PLAY LAB */}
      {sandboxKind === 'bergonzi_visualization' && (
        <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-sm text-[var(--pg-accent-amber)]">
              Bergonzi 3-Second Sing–Visualize–Play Lab ({activeNeck.toUpperCase()})
            </span>
            <button
              type="button"
              onClick={() => {
                setBlindSeed(s => s + 1);
                setShowBlindAnswer(false);
                setVizCountdown(null);
              }}
              className="text-xs text-[var(--pg-accent-amber)] font-bold hover:underline"
            >
              Next Visualization Target →
            </button>
          </div>

          <div className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-3 text-xs leading-relaxed">
            {blindPrompt.prompt}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowBlindAnswer(false);
                setVizCountdown(3);
              }}
              className="luthier-btn-primary px-3.5 py-2 rounded-lg font-bold inline-flex items-center gap-1.5"
            >
              <Timer className="w-3.5 h-3.5" />
              {vizCountdown !== null
                ? `Visualizing Mentally... ${vizCountdown}s`
                : 'Start 3s Silent Visualize Timer'}
            </button>

            <button
              type="button"
              onClick={() => {
                setVizCountdown(null);
                setShowBlindAnswer(v => !v);
              }}
              className="px-3 py-2 rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] font-bold inline-flex items-center gap-1.5"
            >
              {showBlindAnswer ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {showBlindAnswer ? 'Hide Solution' : 'Reveal Copedent Solution'}
            </button>

            <button
              type="button"
              onClick={() => {
                const chord = spellChordStrict(activeKey, 'Maj7', 4);
                playMidis(chord.map(p => spelledPitchToMidi(p)), undefined, true);
                onProjectVoicesToDock({
                  B: chord[0] || null,
                  T: chord[1] || null,
                  A: chord[2] || null,
                  S: chord[3] || null
                });
              }}
              className="px-3 py-2 rounded-lg border border-amber-400/50 bg-amber-500/15 text-amber-200 font-bold inline-flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" /> Hear &amp; Verify on Steel Dock
            </button>
          </div>

          {showBlindAnswer && (
            <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-3 text-amber-200 font-semibold">
              {blindPrompt.revealAnswer}
            </div>
          )}
        </div>
      )}

      {/* 9. LISTENING FROM AFAR 6-AXIS RECORDER */}
      {sandboxKind === 'listening_afar' && (
        <ListeningFromAfarPanel
          activeKey={activeKey}
          activeNeck={activeNeck}
          tierId={0}
          onCompleteCritique={onCompleteListeningFromAfar}
        />
      )}
    </div>
  );
};
