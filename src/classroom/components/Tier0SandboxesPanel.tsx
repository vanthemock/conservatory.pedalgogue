// ============================================================================
// PEDALGOGUE CONSERVATORY — INTERACTIVE TIER 0 SANDBOX & PLAYGROUND SUITE
// Dedicated Stage 4 hands-on labs for every unit of THEO 101 & AURL 101:
//   1. True WebAudio Sine Additive Mixer + Beat-Envelope Oscilloscope
//   2. Live Meter, Metric Modulation Crossfade Player & Synced Tap Pocket
//   3. Auto-Synced Pitch Space Workbench (Enharmonics + Gravity + Rule of 9)
//   4. Coker "Interminable" Color-Tone Accumulator + Blind Ear Quiz
//   5. Triadic & 7th-Chord Morphology Builder + Staff/Tab + Pedalgogue Bus
//   6. Persisted Mehegan 60-Chord Matrix (12x5) + Interactive Quality Mutator
//   7. Aebersold Book-Closed Root Finder
//   8. Bergonzi 3-Second Sing-Visualize-Play Timer (Exact Target Chord/Grip)
//   9. Listening From Afar 6-Axis Critique Studio
// ============================================================================

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
import { Note, PedalSteelGuitar } from '../../utils/musicTheory';
import { DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY } from '../../constants/copedents';
import { usePersistedState } from '../../hooks/usePersistedState';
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
import { ConservatoryMusicalFigure } from './ConservatoryMusicalFigure';
import { ConceptSendMenu } from './ConceptSendMenu';
import {
  conceptToContextAttrs,
  useConservatoryStudioBus
} from '../conservatoryConceptBus';

interface Tier0SandboxesPanelProps {
  sandboxKind: Tier0SandboxKind;
  activeKey: string;
  activeNeck: NeckType;
  psg?: PedalSteelGuitar;
  onOpenSweetenedTuner: () => void;
  onProjectVoicesToDock: (voices: Partial<Record<SatbVoiceId, SpelledPitch | null>>) => void;
  onCompleteListeningFromAfar: () => void;
}

const TWELVE_ROOTS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const PITCH_NAME_CHOICES = ['C', 'C#', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];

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
  atlasType: string;
  kind: 'triad' | 'seventh';
  character: string;
}

const MORPHOLOGY_QUALITIES: MorphQualitySpec[] = [
  { id: 'Maj', label: 'Major Triad', intervals: [0, 4, 7], spellSuffix: 'M', atlasType: 'M', kind: 'triad', character: 'Pure P5 + M3 acoustic pillar (5/3, 6/3, 6/4)' },
  { id: 'Min', label: 'Minor Triad', intervals: [0, 3, 7], spellSuffix: 'm', atlasType: 'm', kind: 'triad', character: 'Dark m3 base capped by stable P5' },
  { id: 'Dim', label: 'Diminished Triad', intervals: [0, 3, 6], spellSuffix: 'dim', atlasType: 'dim', kind: 'triad', character: 'Urgent tritone ♭5 pulling inward/outward' },
  { id: 'Aug', label: 'Augmented Triad', intervals: [0, 4, 8], spellSuffix: 'aug', atlasType: 'aug', kind: 'triad', character: 'Symmetrical 4+4+4 stack floating without root gravity' },
  { id: 'Maj7', label: 'Major 7th (Maj7)', intervals: [0, 4, 7, 11], spellSuffix: 'Maj7', atlasType: 'M7', kind: 'seventh', character: 'Tonic stability + bright M7 warmth (7, 6/5, 4/3, 4/2)' },
  { id: 'Dom7', label: 'Dominant 7th (7)', intervals: [0, 4, 7, 10], spellSuffix: '7', atlasType: 'dom7', kind: 'seventh', character: 'Unstable 3–♭7 tritone engine demanding resolution' },
  { id: 'Min7', label: 'Minor 7th (m7)', intervals: [0, 3, 7, 10], spellSuffix: 'm7', atlasType: 'm7', kind: 'seventh', character: 'Supple ii/vi/iii predominant stability' },
  { id: 'HalfDim', label: 'Half-Diminished (ø7)', intervals: [0, 3, 6, 10], spellSuffix: 'm7b5', atlasType: 'm7b5', kind: 'seventh', character: 'Poignant minor-key ii chord (1–♭3–♭5–♭7)' },
  { id: 'FullDim', label: 'Diminished 7th (°7)', intervals: [0, 3, 6, 9], spellSuffix: 'dim7', atlasType: 'dim7', kind: 'seventh', character: 'Symmetrical m3 cycle acting as 4-way enharmonic pivot' }
];

const MEHEGAN_QUALITIES = [
  { id: 'Maj7', label: 'Maj7', offsets: [0, 4, 7, 11], suffix: 'Maj7', atlasType: 'M7', ruleHint: '1 – 3 – 5 – 7' },
  { id: '7', label: '7 (Dom)', offsets: [0, 4, 7, 10], suffix: '7', atlasType: 'dom7', ruleHint: '1 – 3 – 5 – ♭7' },
  { id: 'm7', label: 'm7', offsets: [0, 3, 7, 10], suffix: 'm7', atlasType: 'm7', ruleHint: '1 – ♭3 – 5 – ♭7' },
  { id: 'ø7', label: 'ø7 (m7♭5)', offsets: [0, 3, 6, 10], suffix: 'm7b5', atlasType: 'm7b5', ruleHint: '1 – ♭3 – ♭5 – ♭7' },
  { id: '°7', label: '°7 (Dim7)', offsets: [0, 3, 6, 9], suffix: 'dim7', atlasType: 'dim7', ruleHint: '1 – ♭3 – ♭5 – 𝄫7' }
] as const;

export const Tier0SandboxesPanel: React.FC<Tier0SandboxesPanelProps> = ({
  sandboxKind,
  activeKey,
  activeNeck,
  psg: psgProp,
  onOpenSweetenedTuner,
  onProjectVoicesToDock,
  onCompleteListeningFromAfar
}) => {
  const bus = useConservatoryStudioBus();
  const activePsg = useMemo(
    () => psgProp || new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY),
    [psgProp]
  );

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

  // ---- 1. ACOUSTICS: TRUE PHASE-LOCKED SINE PARTIAL BANK & BEAT OSCILLOSCOPE ----
  const [fundMidi, setFundMidi] = useState(40); // E2
  const [partialsTemperament, setPartialsTemperament] = useState<'pure' | 'equal'>('pure');
  const [partialGains, setPartialGains] = useState<number[]>([1.0, 0.55, 0.42, 0.3, 0.24, 0.14, 0.08, 0.05]);
  const [synthSustaining, setSynthSustaining] = useState(false);
  const [m3DetuneCents, setM3DetuneCents] = useState<number>(-14);
  const partialNodesRef = useRef<{
    ctx: AudioContext;
    oscs: OscillatorNode[];
    master: GainNode;
  } | null>(null);
  const beatCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const partials = useMemo(() => getHarmonicSeriesPartials(fundMidi, 16, 440), [fundMidi]);

  const stopPartialBank = () => {
    if (partialNodesRef.current) {
      try {
        partialNodesRef.current.oscs.forEach(o => {
          try {
            o.stop();
            o.disconnect();
          } catch {}
        });
        partialNodesRef.current.master.disconnect();
      } catch {}
      partialNodesRef.current = null;
    }
    setSynthSustaining(false);
  };

  useEffect(() => {
    return () => stopPartialBank();
  }, []);

  const toggleSustainedPartialBank = () => {
    if (synthSustaining) {
      stopPartialBank();
      return;
    }
    soundEngine.init();
    const ctx = (soundEngine as any).ctx as AudioContext | undefined;
    if (!ctx) {
      // Headless fallback
      const stack = partialGains
        .map((g, i) => (g > 0.05 ? spelledPitchToMidi(partials[i].spelledPitch) : null))
        .filter((x): x is number => x !== null);
      playMidis(stack);
      return;
    }
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.18, ctx.currentTime);
    master.connect(ctx.destination);

    const f1 = 440 * Math.pow(2, (fundMidi - 69) / 12);
    const oscs: OscillatorNode[] = [];
    partialGains.forEach((gAmp, idx) => {
      const p = partials[idx];
      if (!p || gAmp <= 0.01) return;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const freq =
        partialsTemperament === 'pure'
          ? f1 * p.partialNumber
          : 440 * Math.pow(2, (spelledPitchToMidi(p.spelledPitch) - 69) / 12);
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      g.gain.setValueAtTime(gAmp * 0.25, ctx.currentTime);
      osc.connect(g);
      g.connect(master);
      osc.start();
      oscs.push(osc);
    });
    partialNodesRef.current = { ctx, oscs, master };
    setSynthSustaining(true);
  };

  useEffect(() => {
    if (synthSustaining) {
      stopPartialBank();
    }
  }, [fundMidi, partialsTemperament, partialGains]);

  const beatPhysics = useMemo(() => {
    const f1 = 440 * Math.pow(2, (fundMidi - 69) / 12);
    const pureFifthPartialHz = 5 * f1;
    const etTargetMidi = fundMidi + 28;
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

  // Draw live waveform + acoustic beating envelope canvas
  useEffect(() => {
    if (sandboxKind !== 'acoustics_tonebar') return;
    const canvas = beatCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, h / 2);
    ctx.lineTo(w, h / 2);
    ctx.stroke();

    // 1. Additive harmonic waveform (first 6 cycles)
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    const normSum = Math.max(0.5, partialGains.reduce((a, b) => a + b, 0));
    for (let x = 0; x < w; x++) {
      const theta = (x / w) * Math.PI * 6;
      let yVal = 0;
      partialGains.forEach((amp, idx) => {
        if (amp > 0.01) {
          yVal += amp * Math.sin((idx + 1) * theta);
        }
      });
      const y = h / 2 - (yVal / normSum) * (h * 0.38);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    // 2. Beat envelope (1 second window showing 5:4 vs bar M3 beat amplitude swell)
    ctx.strokeStyle = beatPhysics.beatHz < 0.6 ? '#34d399' : '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x < w; x++) {
      const tSec = x / w; // 0..1s window
      const env = Math.abs(Math.cos(Math.PI * beatPhysics.beatHz * tSec));
      const y = h * 0.85 - env * (h * 0.3);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }, [sandboxKind, partialGains, beatPhysics]);

  // ---- 2. METER, LIVE METRIC MODULATION CROSSFADE & SYNCED TAP POCKET ----
  const [meterId, setMeterId] = useState('7_8_223');
  const [meterBpm, setMeterBpm] = useState(104);
  const [meterPlaying, setMeterPlaying] = useState(false);
  const [modulatingPlaying, setModulatingPlaying] = useState(false);
  const [modPhaseLabel, setModPhaseLabel] = useState<'old' | 'pivot' | 'new' | null>(null);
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
  const modulatedBpm = useMemo(
    () => computeMetricModulationBpm(meterBpm, modOldUnits, modNewUnits),
    [meterBpm, modOldUnits, modNewUnits]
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

  // Live 3-stage Metric Modulation sequencer (Old Pulse -> Tuplet Pivot -> Modulated Pulse)
  useEffect(() => {
    if (!modulatingPlaying) {
      setModPhaseLabel(null);
      return;
    }
    soundEngine.init();
    setMeterPlaying(false);
    let active = true;
    const timeouts: number[] = [];

    const oldPulseMs = (60 / Math.max(40, meterBpm)) * 1000;
    const pivotUnitMs = oldPulseMs / Math.max(1, modOldUnits);
    const newPulseMs = pivotUnitMs * modNewUnits;

    let elapsed = 0;
    // Phase 1: 4 beats at Old Tempo
    for (let i = 0; i < 4; i++) {
      timeouts.push(
        window.setTimeout(() => {
          if (!active) return;
          setModPhaseLabel('old');
          soundEngine.playMetronomeClick(i === 0);
        }, elapsed)
      );
      elapsed += oldPulseMs;
    }
    // Phase 2: 2 beats subdividing in Old Tuplet Units
    for (let i = 0; i < modOldUnits * 2; i++) {
      timeouts.push(
        window.setTimeout(() => {
          if (!active) return;
          setModPhaseLabel('pivot');
          soundEngine.playMetronomeClick(i % modOldUnits === 0);
        }, elapsed)
      );
      elapsed += pivotUnitMs;
    }
    // Phase 3: 4 beats in New Modulated Tempo
    for (let i = 0; i < 4; i++) {
      timeouts.push(
        window.setTimeout(() => {
          if (!active) return;
          setModPhaseLabel('new');
          soundEngine.playMetronomeClick(i === 0);
        }, elapsed)
      );
      elapsed += newPulseMs;
    }
    timeouts.push(
      window.setTimeout(() => {
        if (active) setModulatingPlaying(false);
      }, elapsed + 80)
    );

    return () => {
      active = false;
      timeouts.forEach(t => window.clearTimeout(t));
    };
  }, [modulatingPlaying, meterBpm, modOldUnits, modNewUnits]);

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
    const origin = tapTimestamps[0];
    const normalizedActual = tapTimestamps.map(t => t - origin);
    const expected = Array.from({ length: tapTimestamps.length }, (_, i) => i * subdivMs);
    return evaluateTapAccuracy(expected, normalizedActual);
  }, [tapTimestamps, subdivMs]);

  // ---- 3. PITCH SPACE WORKBENCH (AUTO-SYNCED TAB + STRUCTURED INTERVAL PICKER) ----
  const [pitchTab, setPitchTab] = useState<'enharmonic' | 'gravity' | 'intervals'>(() =>
    sandboxKind === 'modal_gravity'
      ? 'gravity'
      : sandboxKind === 'intervals_low_limit'
      ? 'intervals'
      : 'enharmonic'
  );
  useEffect(() => {
    if (sandboxKind === 'enharmonic_grammar') setPitchTab('enharmonic');
    else if (sandboxKind === 'modal_gravity') setPitchTab('gravity');
    else if (sandboxKind === 'intervals_low_limit') setPitchTab('intervals');
  }, [sandboxKind]);

  const [enhVariant, setEnhVariant] = useState(0);
  const [enhPicked, setEnhPicked] = useState<string | null>(null);
  const [selectedDeg, setSelectedDeg] = useState<number>(7);
  const [gravityMode, setGravityMode] = useState<ModalGravityMode>('dorian');
  const [hasCharTone, setHasCharTone] = useState(true);
  const [ivRootNote, setIvRootNote] = useState('C');
  const [ivRootOct, setIvRootOct] = useState(4);
  const [ivTargetNote, setIvTargetNote] = useState('F#');
  const [ivTargetOct, setIvTargetOct] = useState(4);
  const [lowTestOctave, setLowTestOctave] = useState<2 | 3 | 4>(2);

  const ivRoot = `${ivRootNote}${ivRootOct}`;
  const ivTarget = `${ivTargetNote}${ivTargetOct}`;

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

  // ---- 4. COKER COLOR-TONE DRONE ACCUMULATOR + BLIND EAR QUIZ ----
  const [droneActive, setDroneActive] = useState(false);
  const [cokerMode, setCokerMode] = useState<CokerModeId>('lydian');
  const [unlockedStepCount, setUnlockedStepCount] = useState<number>(4);
  const [cokerMysteryIdx, setCokerMysteryIdx] = useState<number | null>(null);
  const [cokerMysteryGuess, setCokerMysteryGuess] = useState<number | null>(null);
  const [cokerStreak, setCokerStreak] = useState(0);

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

  // ---- 5. TRIADIC & 7TH-CHORD MORPHOLOGY BUILDER ----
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
    const cleanMidis: number[] = [];
    const rotated = rawChord
      .slice(inv)
      .concat(rawChord.slice(0, inv))
      .map((sp, idx) => {
        let m = spelledPitchToMidi(sp);
        if (idx > 0) {
          while (m <= cleanMidis[idx - 1]) m += 12;
        }
        cleanMidis.push(m);
        return { ...sp, octave: Math.floor(m / 12) - 1 };
      });
    const figuredLabels =
      activeMorphSpec.kind === 'triad'
        ? ['Root (5/3)', '1st Inv (6/3)', '2nd Inv (6/4)']
        : ['Root (7)', '1st Inv (6/5)', '2nd Inv (4/3)', '3rd Inv (4/2)'];

    return {
      spelledLabels: rotated.map(p => formatSpelledPitch(p, 'unicode', false)),
      midis: cleanMidis,
      figuredLabel: figuredLabels[inv] || 'Root',
      spelledVoices: rotated
    };
  }, [morphRoot, activeMorphSpec, morphInversion]);

  // ---- 6. MEHEGAN 60-CHORD MATRIX (PERSISTED) + INTERACTIVE RULES 1-3 MUTATOR ----
  const [meheganTab, setMeheganTab] = useState<'matrix' | 'rules'>('matrix');
  const [meheganRule, setMeheganRule] = useState<1 | 2 | 3>(2);
  const [meheganSeed, setMeheganSeed] = useState(0);
  const [practicedSixtyIds, setPracticedSixtyIds] = usePersistedState<Record<string, boolean>>(
    'pg_mehegan_60_matrix_v1',
    {}
  );
  const [selectedSixtyInfo, setSelectedSixtyInfo] = useState<string>(
    'Click any cell to hear & log mastery — or Right-Click / Long-Press to open in Pedalgogue!'
  );
  const [mutated3rd, setMutated3rd] = useState<'3' | 'b3'>('3');
  const [mutated5th, setMutated5th] = useState<'5' | 'b5'>('5');
  const [mutated7th, setMutated7th] = useState<'7' | 'b7' | 'bb7'>('7');

  const [sixtyQuizMode, setSixtyQuizMode] = useState<'quality' | 'root_quality'>('quality');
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

  const mutatedChord = useMemo(() => {
    const base = 60 + activeTonicPc;
    const thirdOff = mutated3rd === '3' ? 4 : 3;
    const fifthOff = mutated5th === '5' ? 7 : 6;
    const seventhOff = mutated7th === '7' ? 11 : mutated7th === 'b7' ? 10 : 9;
    const midis = [base, base + thirdOff, base + fifthOff, base + seventhOff];
    const qualityLabel =
      mutated3rd === '3' && mutated5th === '5' && mutated7th === '7'
        ? 'Maj7'
        : mutated3rd === '3' && mutated5th === '5' && mutated7th === 'b7'
        ? 'dom7'
        : mutated3rd === 'b3' && mutated5th === '5' && mutated7th === 'b7'
        ? 'm7'
        : mutated3rd === 'b3' && mutated5th === 'b5' && mutated7th === 'b7'
        ? 'm7b5'
        : mutated3rd === 'b3' && mutated5th === 'b5' && mutated7th === 'bb7'
        ? 'dim7'
        : mutated3rd === 'b3' && mutated5th === '5' && mutated7th === '7'
        ? 'm(maj7)'
        : '7b5';
    return { midis, qualityLabel };
  }, [activeTonicPc, mutated3rd, mutated5th, mutated7th]);

  // ---- 7. BOOK-CLOSED ROOTS ----
  const [rootSeed, setRootSeed] = useState(0);
  const [pickedRootOpt, setPickedRootOpt] = useState<string | null>(null);
  const rootFinder = useMemo(
    () => generateBookClosedRootPrompt(activeKey, rootSeed),
    [activeKey, rootSeed]
  );

  // ---- 8. BERGONZI VISUALIZATION TIMER (EXACT PROMPT CHORD/GRIP) ----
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
      {/* 1. TRUE WEBAUDIO ADDITIVE OVERTONE MIXER + BEAT-FREQUENCY OSCILLOSCOPE */}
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
                Mode: {partialsTemperament === 'pure' ? 'Pure Overtones (nf₁)' : '12-TET Snapped'}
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

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* True Sine Partial Harmonic Bank */}
            <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[var(--pg-accent-amber)]">
                  True Sine Partial Bank (Harmonics 1–8)
                </span>
                <button
                  type="button"
                  onClick={toggleSustainedPartialBank}
                  className="luthier-btn-primary px-2.5 py-1 rounded font-bold inline-flex items-center gap-1"
                >
                  {synthSustaining ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  {synthSustaining ? 'Stop Sine Stack' : 'Sustain Pure Sine Bank'}
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {partials.slice(0, 8).map((p, idx) => {
                  const amp = partialGains[idx] ?? 0;
                  return (
                    <div
                      key={p.partialNumber}
                      className={`p-2 rounded border space-y-1 ${
                        amp > 0.05
                          ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)]'
                          : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)] opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between font-mono text-[10px]">
                        <span className="font-bold text-[var(--pg-accent-amber)]">
                          #{p.partialNumber} ({p.ratioLabel})
                        </span>
                        <span>{formatSpelledPitch(p.spelledPitch, 'unicode', false)}</span>
                      </div>
                      <input
                        type="range"
                        aria-label={`Partial ${p.partialNumber} gain`}
                        min={0}
                        max={1}
                        step={0.05}
                        value={amp}
                        onChange={e => {
                          const val = Number(e.target.value);
                          setPartialGains(prev => prev.map((g, i) => (i === idx ? val : g)));
                        }}
                        className="w-full accent-[var(--pg-accent-amber)]"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* M3 Beat-Frequency Lab + Oscilloscope Canvas */}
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

              <canvas
                ref={beatCanvasRef}
                width={420}
                height={88}
                className="w-full h-[88px] rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)]"
              />
              <div className="flex items-center justify-between text-[10px] text-[var(--pg-text-muted)] font-mono">
                <span className="text-sky-300">Blue: Additive Partial Sum</span>
                <span className={beatPhysics.beatHz < 0.6 ? 'text-emerald-300' : 'text-amber-300'}>
                  {beatPhysics.beatHz < 0.6 ? 'Green: Locked 5:4 Beatless' : `Amber: ${beatPhysics.beatHz} Hz Wobble Envelope`}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-mono w-14">
                  {m3DetuneCents >= 0 ? `+${m3DetuneCents}¢` : `${m3DetuneCents}¢`}
                </span>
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
                  JI (−14¢)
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
        </div>
      )}

      {/* 2. METER, LIVE METRIC MODULATION CROSSFADE & SYNCED TAP POCKET */}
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
            <div className="flex flex-wrap items-center gap-2">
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
                onClick={() => {
                  setModulatingPlaying(false);
                  setMeterPlaying(p => !p);
                }}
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
                className={`min-w-[36px] px-2 py-2 rounded border text-center font-mono font-bold transition ${
                  meterPlaying && activeBeatIdx === idx
                    ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] scale-105'
                    : acc === 'strong'
                    ? 'border-amber-500/40 bg-amber-500/15'
                    : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)]'
                }`}
              >
                <div>{idx + 1}</div>
                <div className="text-[9px] opacity-75">{acc === 'strong' ? '>' : '·'}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Live Metric Modulation Crossfade Player */}
            <div className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="font-bold text-[var(--pg-accent-amber)]">
                  Gestalt &amp; Live Metric Modulation ({meterBpm} → {modulatedBpm} BPM)
                </div>
                {modPhaseLabel && (
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px] font-bold">
                    {modPhaseLabel === 'old'
                      ? `Old (${meterBpm})`
                      : modPhaseLabel === 'pivot'
                      ? `Tuplet Pivot (${modOldUnits})`
                      : `Modulated (${modulatedBpm})`}
                  </span>
                )}
              </div>
              <div className="text-[11px] text-[var(--pg-text-muted)]">{gestalt.summary}</div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Old Tuplet Units"
                  value={modOldUnits}
                  onChange={e => setModOldUnits(Number(e.target.value))}
                  className="px-2 py-1 rounded bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)] font-bold"
                >
                  {[2, 3, 4, 5].map(n => (
                    <option key={n} value={n}>
                      Old Beat = {n} units
                    </option>
                  ))}
                </select>
                <span>→</span>
                <select
                  aria-label="New Tuplet Units"
                  value={modNewUnits}
                  onChange={e => setModNewUnits(Number(e.target.value))}
                  className="px-2 py-1 rounded bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)] font-bold"
                >
                  {[2, 3, 4, 5].map(n => (
                    <option key={n} value={n}>
                      New Beat = {n} units
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setModulatingPlaying(p => !p)}
                  className="luthier-btn-primary px-3 py-1 rounded font-bold inline-flex items-center gap-1"
                >
                  {modulatingPlaying ? <Square className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                  {modulatingPlaying ? 'Stop' : 'Hear Modulation'}
                </button>
              </div>
            </div>

            {/* Tap Pocket Analyzer */}
            <div className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setTapTimestamps(prev => [...prev.slice(-15), performance.now()])
                  }
                  className="flex-1 min-h-[38px] rounded border border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] font-bold"
                >
                  Tap Subdivision Pocket ({tapTimestamps.length})
                </button>
                <button
                  type="button"
                  onClick={() => setTapTimestamps([])}
                  className="px-2.5 py-2 rounded border border-[var(--pg-border)] text-[10px]"
                >
                  Reset
                </button>
              </div>
              {tapReport ? (
                <div className="space-y-1">
                  <div className="font-mono text-[11px]">
                    Accuracy: <strong>{tapReport.accuracyPct}%</strong> · Tendency:{' '}
                    <strong>{tapReport.tendency.replace('_', ' ')}</strong> (
                    {tapReport.meanErrorMs >= 0 ? `+${tapReport.meanErrorMs}` : tapReport.meanErrorMs}ms)
                  </div>
                  <div className="h-2 rounded-full bg-[var(--pg-bg-recessed)] overflow-hidden relative">
                    <div
                      className="h-full bg-emerald-400 transition-all"
                      style={{ width: `${tapReport.accuracyPct}%` }}
                    />
                  </div>
                </div>
              ) : (
                <div className="text-[11px] text-[var(--pg-text-muted)]">
                  Tap 3+ subdivisions to measure your micro-timing drift against {Math.round(subdivMs)}ms pulses.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. PITCH SPACE WORKBENCH (AUTO-SYNCED TAB, AUDIO RESOLUTIONS & STAFF/TAB INTERVALS) */}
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-sm">Strict Enharmonic Sandbox ({activeKey})</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => playMidis([60 + activeTonicPc + 8, 60 + activeTonicPc + 9], undefined, true)}
                    className="px-2.5 py-1 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] text-[10.5px] font-bold"
                  >
                    Hear ♯5 → 6 ↑
                  </button>
                  <button
                    type="button"
                    onClick={() => playMidis([60 + activeTonicPc + 8, 60 + activeTonicPc + 7], undefined, true)}
                    className="px-2.5 py-1 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] text-[10.5px] font-bold"
                  >
                    Hear ♭6 → 5 ↓
                  </button>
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
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-[var(--pg-accent-amber)]">
                    Tendency-Tone Gravity Over {activeKey} Tonic Drone
                  </div>
                  <ConceptSendMenu
                    payload={{
                      kind: 'scale',
                      title: `${activeKey} ${gravityMode}`,
                      root: activeKey,
                      scaleType: gravityMode,
                      recommendedNeck: activeNeck
                    }}
                    label="Open Mode in Scale Maps ▾"
                    compact
                  />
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
                ].map(item => {
                  const rStr = formatSpelledPitch({ ...item.root, octave: 4 }, 'ascii', false);
                  const chord = spellChordStrict(rStr, item.qual, 4);
                  const cMidis = chord.map(p => spelledPitchToMidi(p));
                  return (
                    <button
                      key={item.tag}
                      type="button"
                      {...conceptToContextAttrs({
                        kind: 'chord',
                        title: item.label,
                        subtitle: item.tag,
                        root: rStr,
                        chordQuality: item.qual,
                        midis: cMidis,
                        recommendedNeck: activeNeck
                      })}
                      onClick={() => {
                        playMidis(cMidis, undefined, false);
                        onProjectVoicesToDock({
                          B: chord[0] || null,
                          T: chord[1] || null,
                          A: chord[2] || null,
                          S: chord[2] || null
                        });
                      }}
                      className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-2.5 text-left hover:border-[var(--pg-border-accent)]"
                    >
                      <div className="text-[10px] text-[var(--pg-text-muted)]">{item.tag}</div>
                      <div className="font-bold text-[var(--pg-accent-amber)]">{item.label}</div>
                      <div className="text-[10px] font-mono">
                        {Math.abs(item.fifths)} {item.fifths >= 0 ? '♯' : '♭'} · Hear &amp; Right-Click
                      </div>
                    </button>
                  );
                })}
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
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-bold">Rule of 9 Dyad:</span>
                  <select
                    aria-label="Interval Lower Note"
                    value={ivRootNote}
                    onChange={e => setIvRootNote(e.target.value)}
                    className="px-2 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-mono font-bold"
                  >
                    {PITCH_NAME_CHOICES.map(n => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                  <select
                    aria-label="Interval Lower Octave"
                    value={ivRootOct}
                    onChange={e => setIvRootOct(Number(e.target.value))}
                    className="px-1.5 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-mono"
                  >
                    {[2, 3, 4, 5].map(o => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                  <span>→</span>
                  <select
                    aria-label="Interval Upper Note"
                    value={ivTargetNote}
                    onChange={e => setIvTargetNote(e.target.value)}
                    className="px-2 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-mono font-bold"
                  >
                    {PITCH_NAME_CHOICES.map(n => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                  <select
                    aria-label="Interval Upper Octave"
                    value={ivTargetOct}
                    onChange={e => setIvTargetOct(Number(e.target.value))}
                    className="px-1.5 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-mono"
                  >
                    {[3, 4, 5, 6].map(o => (
                      <option key={o} value={o}>{o}</option>
                    ))}
                  </select>
                </div>

                <span className="font-mono text-[var(--pg-accent-amber)] font-bold">
                  Simple: {ivSummary.simple.shortName} · Inv: {ivSummary.inversion.shortName} · Comp:{' '}
                  {ivSummary.compound.shortName}
                </span>
              </div>

              <ConservatoryMusicalFigure
                title={`${ivRoot} → ${ivTarget} (${ivSummary.simple.shortName} / Inv: ${ivSummary.inversion.shortName})`}
                chordSteps={[
                  {
                    label: `Simple (${ivSummary.simple.shortName})`,
                    midis: [spelledPitchToMidi({ letter: ivRootNote[0] as any, alter: ivRootNote[1] === '#' ? 1 : ivRootNote[1] === 'b' ? -1 : 0, octave: ivRootOct }), spelledPitchToMidi({ letter: ivTargetNote[0] as any, alter: ivTargetNote[1] === '#' ? 1 : ivTargetNote[1] === 'b' ? -1 : 0, octave: ivTargetOct })],
                    duration: 'h'
                  },
                  {
                    label: `Inverted (${ivSummary.inversion.shortName})`,
                    midis: [spelledPitchToMidi({ letter: ivTargetNote[0] as any, alter: ivTargetNote[1] === '#' ? 1 : ivTargetNote[1] === 'b' ? -1 : 0, octave: ivTargetOct }), spelledPitchToMidi({ letter: ivRootNote[0] as any, alter: ivRootNote[1] === '#' ? 1 : ivRootNote[1] === 'b' ? -1 : 0, octave: ivRootOct + 1 })],
                    duration: 'h'
                  }
                ]}
                transposeFromC={false}
                activeKey={activeKey}
                psg={activePsg}
                neckId={activeNeck}
              />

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

      {/* 4. COKER "INTERMINABLE" COLOR-TONE ACCUMULATOR + BLIND EAR QUIZ */}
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

              <button
                type="button"
                onClick={() => {
                  if (!droneActive) {
                    soundEngine.startTonicDrone(activeKey);
                    setDroneActive(true);
                  }
                  const pick = Math.floor(Math.random() * unlockedStepCount);
                  setCokerMysteryIdx(pick);
                  setCokerMysteryGuess(null);
                  playMidis([cokerPool[pick].midi], undefined, false);
                }}
                className="luthier-btn-primary px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1"
              >
                <HelpCircle className="w-3.5 h-3.5" /> Quiz Unlocked Pool ({cokerStreak}✓)
              </button>
            </div>
          </div>

          {cokerMysteryIdx !== null && (
            <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => playMidis([cokerPool[cokerMysteryIdx].midi], undefined, false)}
                  className="px-2.5 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-bold inline-flex items-center gap-1"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Replay Color Tone
                </button>
                <span className="font-semibold">
                  {cokerMysteryGuess === null
                    ? 'Click the degree pill below that matches what you hear over the drone!'
                    : cokerMysteryGuess === cokerMysteryIdx
                    ? `Bullseye! Degree ${cokerPool[cokerMysteryIdx].degreeLabel} (${cokerPool[cokerMysteryIdx].noteLabel})`
                    : `Heard ${cokerPool[cokerMysteryIdx].degreeLabel} (${cokerPool[cokerMysteryIdx].noteLabel})`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCokerMysteryIdx(null);
                  setCokerMysteryGuess(null);
                }}
                className="text-[11px] underline"
              >
                Exit Quiz
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {cokerPool.map((item, i) => {
              const unlocked = item.stepNum <= unlockedStepCount;
              const isQuizCorrect = cokerMysteryGuess !== null && i === cokerMysteryIdx;
              const isQuizWrong = cokerMysteryGuess === i && i !== cokerMysteryIdx;
              return (
                <button
                  key={item.degreeLabel}
                  type="button"
                  onClick={() => {
                    if (cokerMysteryIdx !== null && unlocked) {
                      setCokerMysteryGuess(i);
                      if (i === cokerMysteryIdx) setCokerStreak(s => s + 1);
                      else setCokerStreak(0);
                      return;
                    }
                    setUnlockedStepCount(item.stepNum);
                    playMidis(
                      cokerPool.slice(0, item.stepNum).map(x => x.midi),
                      undefined,
                      true
                    );
                  }}
                  className={`rounded-xl border p-2.5 text-left transition space-y-1 ${
                    isQuizCorrect
                      ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200'
                      : isQuizWrong
                      ? 'border-rose-500 bg-rose-500/20 text-rose-200'
                      : unlocked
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
              Active Pool ({unlockedStepCount}/7):{' '}
              <strong className="font-mono text-[var(--pg-text-main)]">
                {cokerPool
                  .slice(0, unlockedStepCount)
                  .map(x => `${x.degreeLabel}(${x.noteLabel})`)
                  .join(' · ')}
              </strong>
            </span>
            <div className="flex flex-wrap gap-2">
              <ConceptSendMenu
                payload={{
                  kind: 'scale',
                  title: `${activeKey} ${cokerMode} Color Pool`,
                  root: activeKey,
                  scaleType: cokerMode,
                  midis: cokerPool.slice(0, unlockedStepCount).map(x => x.midi),
                  recommendedNeck: activeNeck
                }}
                label="Open in Scale Maps / Tab ▾"
                compact
              />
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

      {/* 5. TRIADIC & 7TH-CHORD MORPHOLOGY BUILDER (WITH ENGRAVED STAFF/TAB & PEDALGOGUE BUS) */}
      {sandboxKind === 'triad_seventh_morphology' && (
        <div
          className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3"
          {...conceptToContextAttrs({
            kind: 'chord',
            title: `${morphRoot} ${activeMorphSpec.label} (${morphChordData.figuredLabel})`,
            root: morphRoot,
            chordQuality: activeMorphSpec.atlasType,
            chordSymbol: `${morphRoot}${activeMorphSpec.spellSuffix}`,
            midis: morphChordData.midis,
            recommendedNeck: activeNeck
          })}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="font-bold text-sm text-[var(--pg-accent-amber)]">
                Triadic &amp; Seventh-Chord Morphology Builder
              </div>
              <div className="text-[11px] text-[var(--pg-text-muted)]">
                Inspect all 4 triad species, 5 foundational 7ths, inversions (5/3–4/2), Staff/Tab &amp; Chord Atlas grips.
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

          <div className="flex flex-wrap gap-1.5">
            {(activeMorphSpec.kind === 'triad' ? [0, 1, 2] : [0, 1, 2, 3]).map(inv => {
              const labels =
                activeMorphSpec.kind === 'triad'
                  ? ['Root (5/3)', '1st Inv (6/3)', '2nd Inv (6/4)']
                  : ['Root (7)', '1st Inv (6/5)', '2nd Inv (4/3)', '3rd Inv (4/2)'];
              return (
                <button
                  key={inv}
                  type="button"
                  onClick={() => setMorphInversion(inv)}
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

          <ConservatoryMusicalFigure
            title={`${morphRoot} ${activeMorphSpec.label} · ${morphChordData.figuredLabel}`}
            subtitle={`${morphChordData.spelledLabels.join(' – ')} · ${activeMorphSpec.character}`}
            midis={morphChordData.midis}
            transposeFromC={false}
            arpeggiate={morphPlayMode === 'arpeggio'}
            activeKey={morphRoot}
            psg={activePsg}
            neckId={activeNeck}
            conceptPayload={{
              kind: 'chord',
              title: `${morphRoot} ${activeMorphSpec.label}`,
              root: morphRoot,
              chordQuality: activeMorphSpec.atlasType,
              chordSymbol: `${morphRoot}${activeMorphSpec.spellSuffix}`,
              midis: morphChordData.midis,
              recommendedNeck: activeNeck
            }}
            onProjectToDock={() =>
              onProjectVoicesToDock({
                B: morphChordData.spelledVoices[0] || null,
                T: morphChordData.spelledVoices[1] || null,
                A: morphChordData.spelledVoices[2] || null,
                S: morphChordData.spelledVoices[3] || morphChordData.spelledVoices[2] || null
              })
            }
          />
        </div>
      )}

      {/* 6. PERSISTED MEHEGAN 60-CHORD MATRIX (12x5) + INTERACTIVE RULES 1-3 MUTATOR */}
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
                Rules 1–3 Interactive Quality Mutator
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => bus.transferConcept('quiz', { kind: 'chord', title: '60-Chord Quality Blind Test', trainerModuleId: 'grip-chord-id', recommendedNeck: activeNeck })}
                className="px-2.5 py-1.5 rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] font-bold"
              >
                Open Ear Trainer ➔
              </button>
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
          </div>

          {meheganTab === 'matrix' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--pg-text-muted)]">{selectedSixtyInfo}</span>
                <div className="flex items-center gap-1.5">
                  <select
                    aria-label="60-Chord Quiz Mode"
                    value={sixtyQuizMode}
                    onChange={e => setSixtyQuizMode(e.target.value as 'quality' | 'root_quality')}
                    className="px-2 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-semibold"
                  >
                    <option value="quality">Blind Quality Quiz</option>
                    <option value="root_quality">Full Root + Quality Matrix Click</option>
                  </select>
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
                    <HelpCircle className="w-3.5 h-3.5" /> Quiz Me
                  </button>
                </div>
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
                    <span className="font-semibold">
                      {sixtyQuizMode === 'root_quality'
                        ? ninetyQuizStatusText(sixtyQuizTarget)
                        : 'Identify Quality:'}
                    </span>
                  </div>
                  {sixtyQuizMode === 'quality' && (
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
                  )}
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
                        const spelled = spellChordStrict(r, q.suffix, 4);
                        const midis = spelled.map(p => spelledPitchToMidi(p));
                        return (
                          <button
                            key={cellId}
                            type="button"
                            {...conceptToContextAttrs({
                              kind: 'chord',
                              title: `${r}${q.suffix}`,
                              subtitle: `Mehegan ${q.label} (${q.ruleHint})`,
                              root: r,
                              chordQuality: q.atlasType,
                              chordSymbol: `${r}${q.suffix}`,
                              midis,
                              recommendedNeck: activeNeck
                            })}
                            onClick={() => {
                              if (sixtyQuizTarget && sixtyQuizMode === 'root_quality' && !sixtyQuizTarget.answer) {
                                setSixtyQuizTarget(prev => (prev ? { ...prev, answer: cellId } : null));
                              }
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
                                  .join(' – ')} — Right-click cell to open in Pedalgogue`
                              );
                            }}
                            className={`px-1 py-1.5 rounded border text-center font-mono text-[10px] font-bold transition ${
                              sixtyQuizTarget?.answer === cellId
                                ? cellId === `${sixtyQuizTarget.root}_${sixtyQuizTarget.qualId}`
                                  ? 'border-emerald-500 bg-emerald-500/30 text-emerald-100'
                                  : 'border-rose-500 bg-rose-500/30 text-rose-100'
                                : done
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
                      Preset Cycle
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

              {/* Interactive Half-Step Quality Mutator */}
              <div className="rounded-xl border border-[var(--pg-border-accent)] bg-[var(--pg-bg-card)] p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-[var(--pg-accent-amber)]">
                    Interactive Voice-Lowering Mutator ({activeKey} {mutatedChord.qualityLabel})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() => setMutated3rd(v => (v === '3' ? 'b3' : '3'))}
                      className="px-2.5 py-1 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] font-mono font-bold"
                    >
                      3rd: {mutated3rd === '3' ? '♮3' : '♭3'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMutated5th(v => (v === '5' ? 'b5' : '5'))}
                      className="px-2.5 py-1 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] font-mono font-bold"
                    >
                      5th: {mutated5th === '5' ? '♮5' : '♭5'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setMutated7th(v => (v === '7' ? 'b7' : v === 'b7' ? 'bb7' : '7'))
                      }
                      className="px-2.5 py-1 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] font-mono font-bold"
                    >
                      7th: {mutated7th === '7' ? '♮7' : mutated7th === 'b7' ? '♭7' : '𝄫7 (6)'}
                    </button>
                  </div>
                </div>

                <ConservatoryMusicalFigure
                  title={`${activeKey} ${mutatedChord.qualityLabel}`}
                  midis={mutatedChord.midis}
                  transposeFromC={false}
                  activeKey={activeKey}
                  psg={activePsg}
                  neckId={activeNeck}
                  conceptPayload={{
                    kind: 'chord',
                    title: `${activeKey} ${mutatedChord.qualityLabel}`,
                    root: activeKey,
                    chordQuality: mutatedChord.qualityLabel,
                    midis: mutatedChord.midis,
                    recommendedNeck: activeNeck
                  }}
                />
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
          <div className="flex flex-wrap items-center gap-2">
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
            {pickedRootOpt && (
              <ConceptSendMenu
                payload={{
                  kind: 'progression',
                  title: `${activeKey} · ${rootFinder.progressionName}`,
                  root: activeKey,
                  progressionSlots: rootFinder.expectedRoots.map((r, i) => ({
                    root: r,
                    type: rootFinder.romanLabels[i]?.includes('°') ? 'm7b5' : rootFinder.romanLabels[i] === 'V7' || rootFinder.romanLabels[i] === '♭VII' ? 'dom7' : 'M7',
                    label: `${r} (${rootFinder.romanLabels[i]})`,
                    midis: rootFinder.chordMidis[i]
                  })),
                  recommendedNeck: activeNeck
                }}
                label="Send Progression to Pedalgogue ▾"
                compact
              />
            )}
          </div>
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

      {/* 8. BERGONZI 3-SECOND SING-VISUALIZE-PLAY LAB (EXACT TARGET CHORD/GRIP) */}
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
            <div className="font-mono text-[10.5px] font-bold text-[var(--pg-accent-amber)] mb-1">
              Target: {blindPrompt.targetDegrees}
            </div>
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
                const ksLocal = getKeySignature(activeKey, 'major');
                playMidis(blindPrompt.targetMidis, undefined, true);
                const spelled = blindPrompt.targetMidis.map(m => spellMidiInKey(m, ksLocal));
                onProjectVoicesToDock({
                  B: spelled[0] || null,
                  T: spelled[1] || null,
                  A: spelled[2] || null,
                  S: spelled[3] || spelled[2] || null
                });
              }}
              className="px-3 py-2 rounded-lg border border-amber-400/50 bg-amber-500/15 text-amber-200 font-bold inline-flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" /> Hear &amp; Verify on Steel Dock
            </button>

            <ConceptSendMenu
              payload={{
                kind: 'chord',
                title: `${activeKey} · ${blindPrompt.targetDegrees}`,
                root: activeKey,
                chordQuality: blindPrompt.chordQuality,
                midis: blindPrompt.targetMidis,
                recommendedNeck: activeNeck
              }}
              label="Open Target in Studio ▾"
              compact
            />
          </div>

          {showBlindAnswer && (
            <div className="space-y-2">
              <div className="rounded-lg bg-amber-500/10 border border-amber-500/30 p-3 text-amber-200 font-semibold">
                {blindPrompt.revealAnswer}
              </div>
              <ConservatoryMusicalFigure
                title={`Verified Target · ${activeKey} (${blindPrompt.targetDegrees})`}
                midis={blindPrompt.targetMidis}
                transposeFromC={false}
                activeKey={activeKey}
                psg={activePsg}
                neckId={activeNeck}
                defaultView="tab"
              />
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

function ninetyQuizStatusText(target: { root: string; qualId: string; answer: string | null }): string {
  if (!target.answer) {
    return 'Blind Root + Quality Challenge: Click the exact matching cell in the 12×5 grid below!';
  }
  const expectedId = `${target.root}_${target.qualId}`;
  return target.answer === expectedId
    ? `Bullseye! Exact match: ${target.root}${target.qualId}!`
    : `Expected ${target.root}${target.qualId} — click cells to compare.`;
}
