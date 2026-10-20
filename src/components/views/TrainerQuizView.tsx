import React from 'react';
import { NeckType, QuizQuestion, ScoreboardEntry, TabStep } from '../../types/pedalSteel';
import {
  Chord,
  Note,
  findChordPositions,
  PedalSteelGuitar,
  CHROMATIC_SHARP,
  CHROMATIC_FLAT,
  FUNCTION_NAMES
} from '../../utils/musicTheory';
import { soundEngine } from '../../services/soundEngine';
import { StandardStaffEngraver } from '../StandardStaffEngraver';
import { convertTabStepsToEngravedBeats } from '../../utils/notationEngravingEngine';
import {
  ModularSection,
  ModuleLayoutToolbar,
  useModuleLayout,
  ModuleLayoutConfig
} from '../ModularSection';

interface TrainerQuizViewProps {
  currentNeck: NeckType;
  psg: PedalSteelGuitar;
  onAuditionNote: (note: any) => void;
  onStrumGrip: (notesData: any[], mask?: any) => void;
}

const TRAINER_MODULES_META: {
  id: string;
  category: 'ear' | 'copedent' | 'harmony' | 'notation' | 'fretboard';
  label: string;
  badge: string;
  sourceMode: string;
  desc: string;
}[] = [
  // Complete Ear Trainer Modules
  {
    id: 'ear-interval',
    category: 'ear',
    label: '👂 Ear: Melodic, Harmonic & Bend Intervals',
    badge: 'Complete Ear Trainer • World 1',
    sourceMode: 'Audio Engine & Changer Gliss',
    desc: 'Identify ascending, descending, harmonic, and pedal-gliss intervals (m2 through Octave)'
  },
  {
    id: 'ear-dictation',
    category: 'ear',
    label: '🎧 Ear: Chord Quality & Inversions',
    badge: 'Complete Ear Trainer • World 2',
    sourceMode: 'Chords & Grip Lab',
    desc: 'Identify Triads, 7ths, 6ths, Altered chords, and Bass Inversions played on the neck'
  },
  {
    id: 'ear-scale-melody',
    category: 'ear',
    label: '🎶 Ear: Scale Modes & Melodic Dictation',
    badge: 'Complete Ear Trainer • World 3',
    sourceMode: 'Scales & Staff Engraver',
    desc: 'Recognize scale modes and 4-note Nashville melodic degree phrases after hearing the tonic'
  },
  {
    id: 'ear-cadence',
    category: 'ear',
    label: '🎹 Ear: Nashville Cadence & Progression ID',
    badge: 'Complete Ear Trainer • World 4',
    sourceMode: 'Progression Lab & Chart Writer',
    desc: 'Listen to a 3–4 chord voice-led pedal steel progression and identify its NNS numbers'
  },
  // Pedagogical Cross-App Recall Modules
  {
    id: 'note-radar',
    category: 'fretboard',
    label: '📍 Fretboard Note Radar',
    badge: 'Fretboard Mastery',
    sourceMode: 'Fretboard Explorer',
    desc: 'Identify exact concert pitch at any string + fret with open or engaged pedals/levers'
  },
  {
    id: 'string-target',
    category: 'fretboard',
    label: '🎯 String Target Finder',
    badge: 'Fretboard Mastery',
    sourceMode: 'Fretboard Explorer',
    desc: 'Locate and click the exact fret on a target string that produces a requested pitch'
  },
  {
    id: 'copedent-mech',
    category: 'copedent',
    label: '⚙️ Copedent Changer & Split Mechanics',
    badge: 'Copedent Studio Recall',
    sourceMode: 'Copedent Studio',
    desc: 'Identify which pedal or knee lever raises/lowers specific strings on your active copedent'
  },
  {
    id: 'grip-anatomy',
    category: 'harmony',
    label: '📐 Chord Grip & Voicing Anatomy',
    badge: 'Grip Lab Recall',
    sourceMode: 'Grip Lab',
    desc: 'Inspect a multi-string pedal steel grip and identify the interval role of any voice'
  },
  {
    id: 'pedal-pivot',
    category: 'harmony',
    label: '🧭 Same-Fret Voice-Leading Pivots',
    badge: 'Progression Lab Recall',
    sourceMode: 'Progression Lab',
    desc: 'Find the stationary-bar pedal/lever combination that pivots into a target chord'
  },
  {
    id: 'scale-pocket',
    category: 'harmony',
    label: '🎸 Harmonized Pairs & Scale Pockets',
    badge: 'Scales Mode Recall',
    sourceMode: 'Scales & Pockets',
    desc: 'Recall classic E9/C6/U12 harmonized dyad string pairs and lever substitutions'
  },
  {
    id: 'nns-harmony',
    category: 'harmony',
    label: '📋 Nashville Number & Borrowed Harmony',
    badge: 'Chart Writer Recall',
    sourceMode: 'Chart Writer',
    desc: 'Translate between NNS scale degrees, secondary dominants (V7/x), and modal mixture (4-, b7)'
  },
  {
    id: 'staff-sightread',
    category: 'notation',
    label: '🎼 Standard Staff to Pedal Steel Tab',
    badge: 'Notation Engraver Recall',
    sourceMode: 'Tab Writer & Engraver',
    desc: 'Sight-read engraved Treble/Bass/Grand Staff notes and match them to optimal steel tab'
  }
];

const ALL_MODULE_IDS = TRAINER_MODULES_META.map(m => m.id);

const DEFAULT_TRAINER_SECTIONS: ModuleLayoutConfig[] = [
  { id: 'trainer_arena', title: 'Complete Ear Trainer & Pedagogical Quiz Arena', defaultCollapsed: false },
  { id: 'curriculum_matrix', title: 'Pedagogical Cross-App Mastery Matrix & Ear Reference', defaultCollapsed: false },
  { id: 'scoreboard_telemetry', title: 'Session Telemetry & Personal Best Scoreboard', defaultCollapsed: false }
];

const INTERVAL_CATALOG = [
  { semitones: 1, name: 'Minor 2nd (m2 • 1 semitone)', short: 'm2' },
  { semitones: 2, name: 'Major 2nd (M2 • Whole Step)', short: 'M2' },
  { semitones: 3, name: 'Minor 3rd (m3 • 3 semitones)', short: 'm3' },
  { semitones: 4, name: 'Major 3rd (M3 • 4 semitones)', short: 'M3' },
  { semitones: 5, name: 'Perfect 4th (P4 • 5 semitones)', short: 'P4' },
  { semitones: 6, name: 'Tritone (b5 / #4 • 6 semitones)', short: 'TT' },
  { semitones: 7, name: 'Perfect 5th (P5 • 7 semitones)', short: 'P5' },
  { semitones: 8, name: 'Minor 6th (m6 • 8 semitones)', short: 'm6' },
  { semitones: 9, name: 'Major 6th (M6 • 9 semitones)', short: 'M6' },
  { semitones: 10, name: 'Minor 7th (m7 • 10 semitones)', short: 'm7' },
  { semitones: 11, name: 'Major 7th (M7 • 11 semitones)', short: 'M7' },
  { semitones: 12, name: 'Perfect Octave (P8 • 12 semitones)', short: 'P8' }
];

const MELODIC_PHRASE_PATTERNS = [
  { label: '1 – 2 – 3 – 5 (Major Country Walk-Up)', semitones: [0, 2, 4, 7] },
  { label: '5 – 3 – 2 – 1 (Classic Turnaround Descent)', semitones: [7, 4, 2, 0] },
  { label: '1 – 3 – 4 – 5 (Diapason Pedal Climb)', semitones: [0, 4, 5, 7] },
  { label: '1 – b3 – 4 – 5 (Blues Minor-Pentatonic Hook)', semitones: [0, 3, 5, 7] },
  { label: '5 – 6 – 5 – 3 (Bakersfield Major Pentatonic Cry)', semitones: [7, 9, 7, 4] },
  { label: '1 – 7↓ – 6↓ – 5↓ (Descending Baseline Walk)', semitones: [0, -1, -3, -5] },
  { label: '3 – 4 – #4 – 5 (Chromatic Passing Climb)', semitones: [4, 5, 6, 7] },
  { label: '1 – b7 – 4 – 1 (Mixolydian Backdoor Motif)', semitones: [0, 10, 5, 0] }
];

const CADENCE_PATTERNS = [
  {
    label: '1 – 4 – 5 – 1 (Authentic Country Cadence)',
    chords: [
      { rel: 0, qual: 'M', deg: '1' },
      { rel: 5, qual: 'M', deg: '4' },
      { rel: 7, qual: 'M', deg: '5' },
      { rel: 0, qual: 'M', deg: '1' }
    ]
  },
  {
    label: '1 – 6- – 4 – 5 (Classic 50s/Nashville Ballad)',
    chords: [
      { rel: 0, qual: 'M', deg: '1' },
      { rel: 9, qual: 'm', deg: '6-' },
      { rel: 5, qual: 'M', deg: '4' },
      { rel: 7, qual: 'M', deg: '5' }
    ]
  },
  {
    label: '2- – 57 – 1 – 1 (Jazz/Western Swing ii–V–I)',
    chords: [
      { rel: 2, qual: 'm', deg: '2-' },
      { rel: 7, qual: 'dom7', deg: '57' },
      { rel: 0, qual: 'M', deg: '1' },
      { rel: 0, qual: 'M', deg: '1' }
    ]
  },
  {
    label: '1 – b7 – 4 – 1 (Mixolydian Double-Plagal)',
    chords: [
      { rel: 0, qual: 'M', deg: '1' },
      { rel: 10, qual: 'M', deg: 'b7' },
      { rel: 5, qual: 'M', deg: '4' },
      { rel: 0, qual: 'M', deg: '1' }
    ]
  },
  {
    label: '1 – 4 – 4- – 1 (Minor Plagal Heartbreak Resolution)',
    chords: [
      { rel: 0, qual: 'M', deg: '1' },
      { rel: 5, qual: 'M', deg: '4' },
      { rel: 5, qual: 'm', deg: '4-' },
      { rel: 0, qual: 'M', deg: '1' }
    ]
  },
  {
    label: '1 – 27 (V7/V) – 57 – 1 (Ragtime Secondary Dominant)',
    chords: [
      { rel: 0, qual: 'M', deg: '1' },
      { rel: 2, qual: 'dom7', deg: '27' },
      { rel: 7, qual: 'dom7', deg: '57' },
      { rel: 0, qual: 'M', deg: '1' }
    ]
  }
];

export const TrainerQuizView: React.FC<TrainerQuizViewProps> = ({
  currentNeck,
  psg,
  onAuditionNote,
  onStrumGrip
}) => {
  const [mode, setMode] = React.useState<'ear_academy' | 'levels' | 'custom' | 'timetrial'>('ear_academy');
  const [earWorld, setEarWorld] = React.useState<number>(1);
  const [level, setLevel] = React.useState<number>(1);
  const [fretRange, setFretRange] = React.useState<number>(12);
  const [questionCount, setQuestionCount] = React.useState<number>(10);
  const [blitzSec, setBlitzSec] = React.useState<number>(60);
  const [selectedMods, setSelectedMods] = React.useState<string[]>(ALL_MODULE_IDS);
  const [autoPlayEarAudio, setAutoPlayEarAudio] = React.useState<boolean>(true);

  const [sessionActive, setSessionActive] = React.useState<boolean>(false);
  const [questions, setQuestions] = React.useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = React.useState<number>(0);
  const [score, setScore] = React.useState<number>(0);
  const [attempted, setAttempted] = React.useState<number>(0);
  const [streak, setStreak] = React.useState<number>(0);
  const [bestStreak, setBestStreak] = React.useState<number>(0);
  const [answeredCurrent, setAnsweredCurrent] = React.useState<boolean>(false);
  const [lastFeedback, setLastFeedback] = React.useState<{
    isCorrect: boolean;
    userChoice: string;
    explanation: string;
  } | null>(null);
  const [blitzRemainingSec, setBlitzRemainingSec] = React.useState<number>(60);
  const [scoreboard, setScoreboard] = React.useState<ScoreboardEntry[]>([]);

  // Per-module mastery tracking stored in localStorage
  const [moduleStats, setModuleStats] = React.useState<Record<string, { correct: number; total: number }>>(() => {
    try {
      const raw = localStorage.getItem('psg_trainer_module_stats_v2');
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return {};
  });

  const layout = useModuleLayout('pedalgogue_layout_trainer_v1', DEFAULT_TRAINER_SECTIONS);

  // Load scoreboard from localStorage
  React.useEffect(() => {
    try {
      const raw = localStorage.getItem('psg_quiz_scoreboard_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setScoreboard(parsed);
      }
    } catch (e) {}
  }, []);

  const saveScoreEntry = (entry: ScoreboardEntry) => {
    setScoreboard(prev => {
      const next = [...prev, entry].sort((a, b) => b.score - a.score || b.qpm - a.qpm).slice(0, 25);
      try {
        localStorage.setItem('psg_quiz_scoreboard_v1', JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  };

  const recordModuleAttempt = (modLabel: string, isCorrect: boolean) => {
    const matchedMeta = TRAINER_MODULES_META.find(m => modLabel.includes(m.label.slice(3)) || m.label === modLabel);
    const key = matchedMeta ? matchedMeta.id : modLabel;
    setModuleStats(prev => {
      const curr = prev[key] || { correct: 0, total: 0 };
      const next = {
        ...prev,
        [key]: {
          correct: curr.correct + (isCorrect ? 1 : 0),
          total: curr.total + 1
        }
      };
      try {
        localStorage.setItem('psg_trainer_module_stats_v2', JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  };

  // Play question audio helper
  const playQuestionAudio = React.useCallback(
    (q: QuizQuestion) => {
      soundEngine.init();
      if (q.earSequenceNotes && q.earSequenceNotes.length > 0) {
        q.earSequenceNotes.forEach(item => {
          soundEngine.playNote(new Note(item.midi), {
            startNote: item.startMidi ? new Note(item.startMidi) : undefined,
            delay: item.delaySec,
            duration: item.durationSec || 0.55
          });
        });
        return;
      }
      if (q.earProgressionChords && q.earProgressionChords.length > 0) {
        q.earProgressionChords.forEach(ch => {
          setTimeout(() => {
            onStrumGrip(ch.notesData, ch.mask);
          }, Math.round(ch.delaySec * 1000));
        });
        return;
      }
      if (q.strumNotesData) {
        onStrumGrip(q.strumNotesData, q.strumMask);
        return;
      }
      if (q.previewNote) {
        soundEngine.playNote(q.previewNote as Note, {
          startNote: q.previewStartNote as Note | undefined,
          duration: 0.75
        });
      }
    },
    [onStrumGrip]
  );

  const generateSingleQuestion = React.useCallback((): QuizQuestion => {
    const maxFret = mode === 'levels' ? (level >= 3 ? 24 : 12) : fretRange;
    let allowedMods = ALL_MODULE_IDS;

    if (mode === 'ear_academy') {
      if (earWorld === 1) allowedMods = ['ear-interval'];
      else if (earWorld === 2) allowedMods = ['ear-dictation'];
      else if (earWorld === 3) allowedMods = ['ear-scale-melody'];
      else if (earWorld === 4) allowedMods = ['ear-cadence'];
      else allowedMods = ['ear-interval', 'ear-dictation', 'ear-scale-melody', 'ear-cadence'];
    } else if (mode === 'levels') {
      if (level === 1) allowedMods = ['note-radar', 'string-target', 'ear-interval'];
      else if (level === 2) allowedMods = ['note-radar', 'copedent-mech', 'scale-pocket', 'ear-interval'];
      else if (level === 3) allowedMods = ['grip-anatomy', 'nns-harmony', 'staff-sightread', 'ear-dictation'];
      else allowedMods = ['pedal-pivot', 'ear-dictation', 'ear-scale-melody', 'ear-cadence', 'staff-sightread', 'nns-harmony'];
    } else if (mode === 'custom') {
      if (selectedMods.length > 0) allowedMods = selectedMods;
    }

    const mod = allowedMods[Math.floor(Math.random() * allowedMods.length)];
    const fret = Math.floor(Math.random() * (maxFret + 1));
    const sIdx = Math.floor(Math.random() * psg.notes.length);
    const activeMechsPool = psg.allMechanisms.filter(m => psg.pedals[m]?.some(v => v !== 0));

    // =========================================================================
    // 1. EAR WORLD 1: MELODIC, HARMONIC & PEDAL-GLISS INTERVALS
    // =========================================================================
    if (mod === 'ear-interval') {
      const baseMidi = 55 + Math.floor(Math.random() * 14); // G3 to A4
      const baseNote = new Note(baseMidi);
      const picked = INTERVAL_CATALOG[Math.floor(Math.random() * INTERVAL_CATALOG.length)];
      const styleRoll = Math.random();
      const isDescending = styleRoll < 0.3;
      const isHarmonic = styleRoll >= 0.3 && styleRoll < 0.65;
      const secondMidi = isDescending ? baseMidi - picked.semitones : baseMidi + picked.semitones;
      const secondNote = new Note(secondMidi);

      const styleLabel = isHarmonic
        ? 'Harmonic Dyad (Simultaneous)'
        : isDescending
        ? 'Melodic Descending'
        : 'Melodic Ascending (with Pedal Bend Replay)';

      const earSequenceNotes = isHarmonic
        ? [
            { midi: baseMidi, delaySec: 0, durationSec: 0.9 },
            { midi: secondMidi, delaySec: 0.03, durationSec: 0.9 },
            { midi: baseMidi, delaySec: 1.05, durationSec: 0.45 },
            { midi: secondMidi, delaySec: 1.5, durationSec: 0.65 }
          ]
        : [
            { midi: baseMidi, delaySec: 0, durationSec: 0.55 },
            { midi: secondMidi, startMidi: baseMidi, delaySec: 0.6, durationSec: 0.75 }
          ];

      const distractors = INTERVAL_CATALOG.filter(i => i.name !== picked.name)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map(i => i.name);

      return {
        module: '👂 Ear: Melodic, Harmonic & Bend Intervals',
        category: 'ear',
        type: 'ear',
        prompt: `Listen to this ${styleLabel} interval starting on ${baseNote.getNameWithOctave()} and identify the exact interval distance:`,
        subPrompt: `Reference Starting Pitch: ${baseNote.getNameWithOctave()} • Click "Replay Audio" to hear the interval again.`,
        answer: picked.name,
        options: [...distractors, picked.name].sort(),
        explanation: `${baseNote.getNameWithOctave()} → ${secondNote.getNameWithOctave()} is a ${picked.name} (${picked.semitones} semitones).`,
        tonicMidi: baseMidi,
        tonicLabel: baseNote.getNameWithOctave(),
        earSequenceNotes
      };
    }

    // =========================================================================
    // 2. EAR WORLD 2: CHORD QUALITY & INVERSIONS
    // =========================================================================
    if (mod === 'ear-dictation') {
      const root = CHROMATIC_SHARP[Math.floor(Math.random() * 12)];
      const qualMap: Record<string, string> = {
        M: 'Major Triad (1–3–5)',
        m: 'Minor Triad (1–b3–5)',
        dom7: 'Dominant 7th (1–3–5–b7)',
        M7: 'Major 7th (1–3–5–7)',
        m7: 'Minor 7th (1–b3–5–b7)',
        '6': 'Major 6th (1–3–5–6)',
        m7b5: 'Half-Diminished m7b5 (1–b3–b5–b7)',
        dim7: 'Diminished 7th (1–b3–b5–bb7)',
        aug: 'Augmented Triad (1–3–#5)'
      };
      const qKeys = Object.keys(qualMap);
      const targetQ = qKeys[Math.floor(Math.random() * qKeys.length)];
      const chord = new Chord(root, targetQ, 'any');
      const grips = findChordPositions(chord, psg, false);
      if (grips.length > 0) {
        const g = grips[Math.floor(Math.random() * Math.min(4, grips.length))];
        const ansLabel = qualMap[targetQ];
        const distractors = Object.values(qualMap)
          .filter(v => v !== ansLabel)
          .sort(() => Math.random() - 0.5)
          .slice(0, 3);
        const rootMidi = 60 + Note.pitchClassFromName(root);
        return {
          module: '🎧 Ear: Chord Quality & Inversions',
          category: 'ear',
          type: 'ear',
          prompt: `Listen to this ${root} pedal steel voicing strummed on the ${currentNeck.toUpperCase()} neck and identify its chord quality by ear:`,
          subPrompt: `Voicing played at Fret ${g.fret} (${g.mechLabel}) • Root Reference: ${root}`,
          answer: ansLabel,
          options: [...distractors, ansLabel].sort(),
          explanation: `That voicing was ${chord.name} (${ansLabel}) at Fret ${g.fret} (${g.mechLabel}).`,
          strumNotesData: g.notesData,
          strumMask: g.strings,
          tonicMidi: rootMidi,
          tonicLabel: `${root} Root`
        };
      }
    }

    // =========================================================================
    // 3. EAR WORLD 3: SCALE MODES & MELODIC DICTATION
    // =========================================================================
    if (mod === 'ear-scale-melody') {
      const keyName = ['C', 'G', 'D', 'A', 'E', 'F'][Math.floor(Math.random() * 6)];
      const keyPc = Note.pitchClassFromName(keyName);
      const tonicMidi = 60 + keyPc;
      const pattern = MELODIC_PHRASE_PATTERNS[Math.floor(Math.random() * MELODIC_PHRASE_PATTERNS.length)];

      const earSequenceNotes = pattern.semitones.map((semi, idx) => ({
        midi: tonicMidi + semi,
        delaySec: idx * 0.42,
        durationSec: 0.45
      }));

      // Also build engraved staff steps so user sees the notation on reveal
      const staffSteps: TabStep[] = pattern.semitones.map(semi => ({
        type: 'note',
        duration: 'q',
        notes: {
          3: {
            fret: Math.max(0, Math.min(24, semi)),
            mechs: [],
            art: 'pluck',
            tie: false,
            midi: tonicMidi + semi
          }
        }
      }));

      const distractors = MELODIC_PHRASE_PATTERNS.filter(p => p.label !== pattern.label)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map(p => p.label);

      return {
        module: '🎶 Ear: Scale Modes & Melodic Dictation',
        category: 'ear',
        type: 'ear',
        prompt: `In the Key of ${keyName}, listen to this 4-note pedal steel melodic phrase and identify its Nashville Scale-Degree contour:`,
        subPrompt: `Tonic Key Center: ${keyName}4 • Click "Play Tonic" to establish the key center before replaying the melody.`,
        answer: pattern.label,
        options: [...distractors, pattern.label].sort(),
        explanation: `In the key of ${keyName}, those pitches followed the ${pattern.label} contour.`,
        tonicMidi,
        tonicLabel: `${keyName} Tonic`,
        earSequenceNotes,
        staffSteps,
        staffClef: 'treble'
      };
    }

    // =========================================================================
    // 4. EAR WORLD 4: NASHVILLE CADENCE & PROGRESSION DICTATION
    // =========================================================================
    if (mod === 'ear-cadence') {
      const keyName = ['C', 'G', 'D', 'E', 'A', 'F'][Math.floor(Math.random() * 6)];
      const keyPc = Note.pitchClassFromName(keyName);
      const tonicMidi = 60 + keyPc;
      const cad = CADENCE_PATTERNS[Math.floor(Math.random() * CADENCE_PATTERNS.length)];

      const earProgressionChords: {
        label: string;
        notesData: any[];
        mask?: any;
        delaySec: number;
      }[] = [];

      cad.chords.forEach((cSpec, idx) => {
        const cRootName = CHROMATIC_SHARP[(keyPc + cSpec.rel) % 12];
        const chordObj = new Chord(cRootName, cSpec.qual, 'any');
        const grips = findChordPositions(chordObj, psg, false);
        const chosenGrip = grips[0];
        if (chosenGrip && chosenGrip.notesData) {
          earProgressionChords.push({
            label: `${cSpec.deg} (${chordObj.name})`,
            notesData: chosenGrip.notesData,
            mask: chosenGrip.strings,
            delaySec: idx * 0.85
          });
        }
      });

      const distractors = CADENCE_PATTERNS.filter(c => c.label !== cad.label)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map(c => c.label);

      const chordNamesList = cad.chords
        .map(cSpec => `${cSpec.deg} (${CHROMATIC_SHARP[(keyPc + cSpec.rel) % 12]}${cSpec.qual === 'm' ? 'm' : cSpec.qual === 'dom7' ? '7' : ''})`)
        .join(' → ');

      return {
        module: '🎹 Ear: Nashville Cadence & Progression ID',
        category: 'ear',
        type: 'ear',
        prompt: `In the Key of ${keyName} (starting on the 1 chord), listen to this 4-chord pedal steel progression and identify its Nashville Number cadence:`,
        subPrompt: `Key Center: ${keyName} Major (1 = ${keyName}) • 4 Chords strummed in sequence`,
        answer: cad.label,
        options: [...distractors, cad.label].sort(),
        explanation: `In the Key of ${keyName}, the progression was ${cad.label}: ${chordNamesList}.`,
        tonicMidi,
        tonicLabel: `${keyName} (1 Chord Root)`,
        earProgressionChords
      };
    }

    // =========================================================================
    // 5. STANDARD STAFF TO PEDAL STEEL TAB SIGHT-READING (NEW!)
    // =========================================================================
    if (mod === 'staff-sightread') {
      const targetStr = Math.floor(Math.random() * Math.min(8, psg.notes.length));
      const targetFretNum = [0, 3, 5, 7, 8, 10, 12][Math.floor(Math.random() * 7)];
      const usePedal = activeMechsPool.length > 0 && Math.random() > 0.45;
      const chosenMech = usePedal ? activeMechsPool[Math.floor(Math.random() * activeMechsPool.length)] : null;

      const tempPsg = psg.getCopy();
      tempPsg.applyActuatedState(chosenMech ? { [chosenMech]: true } : {});
      const cellD = tempPsg.getNoteAt(targetStr, targetFretNum);
      const targetNote = cellD.note!;
      const mechClean = chosenMech ? `+${chosenMech.replace('_Half', '½').replace('_Full', 'Full')}` : 'Open';
      const ansText = `String ${targetStr + 1} • Fret ${targetFretNum} (${mechClean}) — ${targetNote.getNameWithOctave()}`;

      const staffSteps: TabStep[] = [
        {
          type: 'note',
          duration: 'h',
          chordLabel: '?',
          notes: {
            [targetStr]: {
              fret: targetFretNum,
              mechs: chosenMech ? [chosenMech] : [],
              art: 'pluck',
              tie: false,
              midi: targetNote.num
            }
          }
        }
      ];

      // Build 3 plausible distractors
      const distractors: string[] = [];
      for (let i = 0; i < 8 && distractors.length < 3; i++) {
        const dStr = (targetStr + i + 1) % psg.notes.length;
        const dFret = (targetFretNum + (i % 3) * 2) % 13;
        const dNote = tempPsg.getNoteAt(dStr, dFret).note!;
        const cand = `String ${dStr + 1} • Fret ${dFret} (${mechClean}) — ${dNote.getNameWithOctave()}`;
        if (cand !== ansText && !distractors.includes(cand)) {
          distractors.push(cand);
        }
      }

      return {
        module: '🎼 Standard Staff to Pedal Steel Tab',
        category: 'notation',
        type: 'staff-sightread',
        prompt: `Sight-read the engraved note on the Standard Staff below and select the matching ${currentNeck.toUpperCase()} Pedal Steel String & Fret position:`,
        subPrompt: `Engraved Pitch sits in ${targetNote.num >= 60 ? 'Treble Clef' : 'Bass Clef'} range`,
        answer: ansText,
        options: [...distractors, ansText].sort(),
        explanation: `The engraved note is ${targetNote.getNameWithOctave()} (MIDI ${targetNote.num}), played on String ${targetStr + 1} at Fret ${targetFretNum} (${mechClean}).`,
        previewNote: targetNote,
        staffSteps,
        staffClef: 'grand'
      };
    }

    // =========================================================================
    // 6. HARMONIZED PAIRS & SCALE POCKET RECALL (NEW!)
    // =========================================================================
    if (mod === 'scale-pocket') {
      const e9Questions = [
        {
          q: 'On standard E9th, which two strings form the classic Major/Minor 3rds & 6ths harmonized scale track using the B Pedal and F Knee Lever (LKL)?',
          a: 'Strings 4 & 6 (E and G#)',
          opts: ['Strings 4 & 6 (E and G#)', 'Strings 5 & 8 (B and E)', 'Strings 3 & 5 (G# and B)', 'Strings 1 & 2 (F# and D#)'],
          exp: 'Strings 4 & 6 (E and G#) form the primary upper-register harmonized dyad track on E9th using B+C pedals and B+LKL (F lever).'
        },
        {
          q: 'On E9th, when playing harmonized scale dyads on Strings 5 & 8 (B and E), engaging Pedal A + LKL (F Lever) produces what interval at the same fret?',
          a: 'A Major 3rd / Major 6th dyad (1st-inversion triad foundation)',
          opts: [
            'A Major 3rd / Major 6th dyad (1st-inversion triad foundation)',
            'A Tritonb5 dyad',
            'A Minor 2nd cluster',
            'An Open Octave'
          ],
          exp: 'Raising String 5 a whole step with Pedal A (B→C#) and raising String 8 a half step with LKL (E→F) creates an F–C# / C#–F Major 3rd/6th dyad.'
        },
        {
          q: 'What is a "5-Fret Scale Pocket" on the pedal steel guitar?',
          a: 'A 4–5 fret zone where all 7 diatonic scale degrees are playable using pedals/levers with minimal bar travel',
          opts: [
            'A 4–5 fret zone where all 7 diatonic scale degrees are playable using pedals/levers with minimal bar travel',
            'Playing a scale on a single string across 12 frets',
            'Tuning all 10 strings to the same note',
            'Only playing open strings at Fret 0'
          ],
          exp: '5-Fret Scale Pockets combine horizontal string groups with A, B, and LKL/LKR pulls so you can play complete 7-note scales inside a 4–5 fret box.'
        }
      ];
      const item = e9Questions[Math.floor(Math.random() * e9Questions.length)];
      return {
        module: '🎸 Harmonized Pairs & Scale Pockets',
        category: 'harmony',
        type: 'mc',
        prompt: item.q,
        answer: item.a,
        options: item.opts.sort(),
        explanation: item.exp
      };
    }

    // =========================================================================
    // 7. NASHVILLE NUMBER & FUNCTIONAL HARMONY RECALL (NEW!)
    // =========================================================================
    if (mod === 'nns-harmony') {
      const keyRoot = ['C', 'G', 'D', 'A', 'E', 'F'][Math.floor(Math.random() * 6)];
      const keyPc = Note.pitchClassFromName(keyRoot);
      const scenarios = [
        {
          deg: '4-',
          role: 'Minor Plagal Borrowed Subdominant (iv)',
          semitones: 5,
          suffix: 'm'
        },
        {
          deg: '27 (V7/V)',
          role: 'Secondary Dominant of the 5 Chord (II7)',
          semitones: 2,
          suffix: '7'
        },
        {
          deg: '6-',
          role: 'Relative Minor Tonic (vi) — E9th B+C Pedals at Open Fret',
          semitones: 9,
          suffix: 'm'
        },
        {
          deg: 'b7',
          role: 'Mixolydian Subtonic / Backdoor Cadence Chord (bVII)',
          semitones: 10,
          suffix: ''
        },
        {
          deg: '37 (V7/vi)',
          role: 'Secondary Dominant resolving to the 6- Relative Minor (III7)',
          semitones: 4,
          suffix: '7'
        }
      ];
      const picked = scenarios[Math.floor(Math.random() * scenarios.length)];
      const targetRoot = CHROMATIC_SHARP[(keyPc + picked.semitones) % 12];
      const ans = `${targetRoot}${picked.suffix} — ${picked.role}`;
      const distractors = scenarios
        .filter(s => s.deg !== picked.deg)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3)
        .map(s => `${CHROMATIC_SHARP[(keyPc + s.semitones) % 12]}${s.suffix} — ${s.role}`);

      return {
        module: '📋 Nashville Number & Borrowed Harmony',
        category: 'harmony',
        type: 'mc',
        prompt: `In a Nashville Number Chart in the Key of ${keyRoot}, what concert chord and harmonic function does "${picked.deg}" represent?`,
        answer: ans,
        options: [...distractors, ans].sort(),
        explanation: `In the Key of ${keyRoot}, NNS degree "${picked.deg}" is ${targetRoot}${picked.suffix} (${picked.role}).`
      };
    }

    // =========================================================================
    // 8. COPEDENT MECHANIC RECALL
    // =========================================================================
    if (mod === 'copedent-mech' && activeMechsPool.length > 0) {
      const targetMech = activeMechsPool[Math.floor(Math.random() * activeMechsPool.length)];
      const pulls = psg.pedals[targetMech];
      const changedIndices = pulls.map((v, i) => (v !== 0 ? i : -1)).filter(i => i !== -1);
      const targetStrIdx = changedIndices[Math.floor(Math.random() * changedIndices.length)];
      const delta = pulls[targetStrIdx];
      const openNote = psg.getNoteAt(targetStrIdx, 0).openFretNote!;
      const bentNote = openNote.addHalfSteps(delta);
      const dirWord = delta > 0 ? 'raises' : 'lowers';
      const cleanMech = targetMech.replace('_Half', ' ½').replace('_Full', ' Full');
      const distractors = activeMechsPool
        .filter(m => m !== targetMech)
        .map(m => m.replace('_Half', ' ½').replace('_Full', ' Full'))
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);
      const options = [...new Set([cleanMech, ...distractors])].sort();

      return {
        module: '⚙️ Copedent Changer & Split Mechanics',
        category: 'copedent',
        type: 'mc',
        prompt: `On the ${currentNeck.toUpperCase()} neck (Open Fret 0), which mechanism ${dirWord} String ${targetStrIdx + 1} from ${openNote.getName()} to ${bentNote.getName()} (${delta > 0 ? '+' : ''}${delta} semitone${Math.abs(delta) > 1 ? 's' : ''})?`,
        answer: cleanMech,
        options,
        explanation: `${cleanMech} ${dirWord} String ${targetStrIdx + 1} (${openNote.getNameWithOctave()} → ${bentNote.getNameWithOctave()}).`,
        previewNote: bentNote,
        previewStartNote: openNote
      };
    }

    // =========================================================================
    // 9. CHORD GRIP ANATOMY
    // =========================================================================
    if (mod === 'grip-anatomy') {
      const root = CHROMATIC_SHARP[Math.floor(Math.random() * 12)];
      const qual = ['M', 'm', 'dom7', 'M7', 'm7', '6'][Math.floor(Math.random() * 6)];
      const chord = new Chord(root, qual, 'any');
      const grips = findChordPositions(chord, psg, false);
      if (grips.length > 0) {
        const g = grips[Math.floor(Math.random() * Math.min(8, grips.length))];
        const activeStrings = g.strings.map((r, i) => (r ? i : -1)).filter(i => i !== -1);
        const targetS = activeStrings[Math.floor(Math.random() * activeStrings.length)];
        const roleCode = String(g.strings[targetS]);
        const ansName = FUNCTION_NAMES[roleCode] || 'Root';
        const distractors = ['Root', 'Major 3rd', 'Minor 3rd', 'Perfect 5th', 'Major 6th', 'Minor 7th', 'Major 7th']
          .filter(n => n !== ansName)
          .sort(() => Math.random() - 0.5)
          .slice(0, 3);

        return {
          module: '📐 Chord Grip & Voicing Anatomy',
          category: 'harmony',
          type: 'grip-diagram',
          prompt: `In this ${chord.name} grip at Fret ${g.fret} (${g.mechLabel}), what is the harmonic interval role of String ${targetS + 1} (marked '?')?`,
          grip: g,
          targetStringIdx: targetS,
          answer: ansName,
          options: [...distractors, ansName].sort(),
          explanation: `At Fret ${g.fret} (${g.mechLabel}), String ${targetS + 1} sounds ${g.notesData?.[targetS]?.note?.getNameWithOctave() || ''}, which is the ${ansName} (${roleCode}) of ${chord.name}.`,
          strumNotesData: g.notesData,
          strumMask: g.strings
        };
      }
    }

    // =========================================================================
    // 10. SAME-FRET PEDAL PIVOTS
    // =========================================================================
    if (mod === 'pedal-pivot') {
      const pivotFret = [3, 5, 7, 8, 10][Math.floor(Math.random() * 5)];
      const combos = (psg.allMechanisms || [])
        .filter(m => m.startsWith('P') || ['A', 'B', 'C', 'LKL', 'LKR', 'RKL', 'RKR'].includes(m))
        .map(m => [m]);
      const chosenCombo = combos[Math.floor(Math.random() * combos.length)] || [];
      const tempPsg = psg.getCopy();
      const act: Record<string, boolean> = {};
      chosenCombo.forEach(m => {
        act[m] = true;
      });
      tempPsg.applyActuatedState(act);
      const notesData = tempPsg.getNotesAt(pivotFret);
      const quals = ['M', 'm', 'dom7', 'M7', 'm7', '6'];
      let matchedChord: Chord | null = null;
      for (const r of CHROMATIC_SHARP) {
        for (const q of quals) {
          const tc = new Chord(r, q, 'any');
          if (tc.evaluateVoicingAtFret(notesData, new Set())) {
            matchedChord = tc;
            break;
          }
        }
        if (matchedChord) break;
      }
      if (matchedChord) {
        const ansLabel = chosenCombo.join(' + ');
        const otherLabels = psg.allMechanisms.filter(m => m !== chosenCombo[0]).slice(0, 3);
        return {
          module: '🧭 Same-Fret Voice-Leading Pivots',
          category: 'harmony',
          type: 'mc',
          prompt: `Keeping the bar stationary at Fret ${pivotFret}, engaging which mechanism pivots the ${currentNeck.toUpperCase()} neck into a complete ${matchedChord.name} voicing?`,
          answer: ansLabel,
          options: [...new Set([ansLabel, ...otherLabels])].sort(),
          explanation: `At Fret ${pivotFret}, engaging ${ansLabel} produces the tones of ${matchedChord.name}.`,
          strumNotesData: notesData
        };
      }
    }

    // =========================================================================
    // 11 & 12. FRETBOARD NOTE RADAR & STRING TARGET FINDER
    // =========================================================================
    const useMech = (mode === 'levels' && level >= 2) || (mode !== 'levels' && Math.random() > 0.45);
    const chosenMech =
      useMech && activeMechsPool.length ? activeMechsPool[Math.floor(Math.random() * activeMechsPool.length)] : null;
    const tempPsg = psg.getCopy();
    tempPsg.applyActuatedState(chosenMech ? { [chosenMech]: true } : {});
    const cellD = tempPsg.getNoteAt(sIdx, fret);
    const ansNote = cellD.note!.getName();
    const mechText = chosenMech
      ? `with ${chosenMech.replace('_Half', ' ½').replace('_Full', ' Full')} engaged`
      : '(Open / Pedals Up)';

    if (mod === 'string-target') {
      const targetFret = Math.floor(Math.random() * 12);
      const targetCell = tempPsg.getNoteAt(sIdx, targetFret);
      const targetName = targetCell.note!.getName();
      return {
        module: '🎯 String Target Finder',
        category: 'fretboard',
        type: 'fretboard-click',
        prompt: `Click the fret on String ${sIdx + 1} that produces the note ${targetName} ${mechText}:`,
        targetStringIdx: sIdx,
        targetNoteName: targetName,
        mechKey: chosenMech,
        answer: `Fret ${targetFret} (${targetName})`,
        explanation: `On String ${sIdx + 1} ${mechText}, ${targetName} is located at Fret ${targetFret}.`,
        previewNote: targetCell.note!
      };
    }

    return {
      module: '📍 Fretboard Note Radar',
      category: 'fretboard',
      type: 'chromatic-pad',
      prompt: `What note is on String ${sIdx + 1} at Fret ${fret} ${mechText}?`,
      targetStringIdx: sIdx,
      targetFret: fret,
      mechKey: chosenMech,
      answer: ansNote,
      explanation: `String ${sIdx + 1} at Fret ${fret} ${mechText} sounds ${cellD.note!.getNameWithOctave()}.`,
      previewNote: cellD.note!,
      previewStartNote: cellD.openFretNote!
    };
  }, [mode, earWorld, level, fretRange, selectedMods, psg, currentNeck]);

  const handleStartSession = () => {
    setScore(0);
    setAttempted(0);
    setStreak(0);
    setBestStreak(0);
    setCurrentIdx(0);
    setAnsweredCurrent(false);
    setLastFeedback(null);

    let firstList: QuizQuestion[] = [];
    if (mode === 'timetrial') {
      setBlitzRemainingSec(blitzSec);
      firstList = [generateSingleQuestion()];
    } else {
      firstList = Array.from({ length: questionCount }, () => generateSingleQuestion());
    }
    setQuestions(firstList);
    setSessionActive(true);

    if (autoPlayEarAudio && firstList[0] && firstList[0].type === 'ear') {
      setTimeout(() => {
        playQuestionAudio(firstList[0]);
      }, 150);
    }
  };

  // Auto-play ear audio when advancing to a new ear question
  React.useEffect(() => {
    if (!sessionActive || !autoPlayEarAudio) return;
    const q = questions[currentIdx];
    if (q && q.type === 'ear' && !answeredCurrent) {
      const t = setTimeout(() => {
        playQuestionAudio(q);
      }, 160);
      return () => clearTimeout(t);
    }
  }, [sessionActive, currentIdx, answeredCurrent, autoPlayEarAudio, questions, playQuestionAudio]);

  // Blitz Timer
  React.useEffect(() => {
    if (!sessionActive || mode !== 'timetrial') return;
    const timer = setInterval(() => {
      setBlitzRemainingSec(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          handleFinishSession();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [sessionActive, mode]);

  const handleFinishSession = () => {
    setSessionActive(false);
    const elapsedMin = mode === 'timetrial' ? blitzSec / 60 : Math.max(0.25, attempted * 0.12);
    const qpm = score / elapsedMin;
    const acc = attempted > 0 ? Math.round((score / attempted) * 100) : 0;
    const modeLabel =
      mode === 'timetrial'
        ? `Blitz ${blitzSec}s`
        : mode === 'ear_academy'
        ? `Ear World ${earWorld}`
        : mode === 'levels'
        ? `Level ${level}`
        : 'Custom';

    if (attempted > 0) {
      saveScoreEntry({
        neck: currentNeck,
        modeLabel,
        score,
        attempted,
        accuracy: acc,
        qpm,
        bestStreak,
        date: new Date().toLocaleDateString()
      });
    }
  };

  const handleAnswer = (isCorrect: boolean, userChoice: string, q: QuizQuestion) => {
    if (answeredCurrent && mode !== 'timetrial') return;
    setAttempted(prev => prev + 1);
    recordModuleAttempt(q.module, isCorrect);

    if (isCorrect) {
      setScore(prev => prev + 1);
      setStreak(prev => {
        const next = prev + 1;
        if (next > bestStreak) setBestStreak(next);
        return next;
      });
    } else {
      setStreak(0);
    }

    if (q.previewNote) onAuditionNote(q.previewNote);
    else if (q.strumNotesData) onStrumGrip(q.strumNotesData, q.strumMask);

    if (mode === 'timetrial') {
      setQuestions(prev => [...prev, generateSingleQuestion()]);
      setCurrentIdx(ci => ci + 1);
      return;
    }

    setAnsweredCurrent(true);
    setLastFeedback({ isCorrect, userChoice, explanation: q.explanation });
  };

  const currentQ = questions[currentIdx];

  const bestScore = scoreboard.reduce((max, s) => Math.max(max, s.score || 0), 0);
  const bestQpm = scoreboard.reduce((max, s) => Math.max(max, s.qpm || 0), 0);
  const bestHistoricalStreak = scoreboard.reduce((max, s) => Math.max(max, s.bestStreak || 0), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="text-xs font-mono text-slate-400">
          <span className="text-emerald-400 font-bold">COMPLETE EAR TRAINER &amp; PEDAGOGICAL ACADEMY</span> — Collapse or drag-reorder any training module below
        </div>
        <ModuleLayoutToolbar
          onExpandAll={layout.expandAll}
          onCollapseAll={layout.collapseAll}
          onResetLayout={layout.resetLayout}
        />
      </div>

      {layout.order.map((sectionId, idx) => {
        // =====================================================================
        // MODULE 1: INTERACTIVE TRAINER & COMPLETE EAR TRAINING ARENA
        // =====================================================================
        if (sectionId === 'trainer_arena') {
          return (
            <ModularSection
              key={sectionId}
              id={sectionId}
              title="Complete Ear Trainer & Pedagogical Quiz Arena"
              badge={`${TRAINER_MODULES_META.length} Modules • 4 Ear Worlds`}
              isCollapsed={Boolean(layout.collapsed[sectionId])}
              onToggleCollapse={() => layout.toggleCollapse(sectionId)}
              onMoveUp={() => layout.moveSection(sectionId, 'up')}
              onMoveDown={() => layout.moveSection(sectionId, 'down')}
              isFirst={idx === 0}
              isLast={idx === layout.order.length - 1}
              onDragStart={layout.handleDragStart}
              onDragOver={layout.handleDragOver}
              onDrop={layout.handleDrop}
            >
              <div className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
                  <div>
                    <h2 className="text-base font-console uppercase tracking-wider font-bold text-white">
                      Complete Ear Trainer &amp; Pedal Steel Pedagogical Academy
                    </h2>
                    <p className="text-xs text-slate-400">
                      Ground-up Ear Training (Intervals, Chords, Melodic Phrases &amp; NNS Cadences) + Cross-Mode Fretboard, Copedent, Harmony &amp; Staff Sight-Reading.
                    </p>
                  </div>
                  <div className="inline-flex flex-wrap rounded-sm bg-slate-950 p-0.5 border border-slate-700 text-xs font-mono">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('ear_academy');
                        setSessionActive(false);
                      }}
                      className={`px-3 py-1 rounded-sm font-bold cursor-pointer ${
                        mode === 'ear_academy' ? 'bg-emerald-600 text-white shadow' : 'text-emerald-300 hover:text-white'
                      }`}
                    >
                      🎧 EAR TRAINING ACADEMY
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('levels');
                        setSessionActive(false);
                      }}
                      className={`px-3 py-1 rounded-sm font-bold cursor-pointer ${
                        mode === 'levels' ? 'bg-sky-600 text-white shadow' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      PROGRESSIVE TIERS
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('custom');
                        setSessionActive(false);
                      }}
                      className={`px-3 py-1 rounded-sm font-bold cursor-pointer ${
                        mode === 'custom' ? 'bg-sky-600 text-white shadow' : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      CUSTOM DRILLS (12)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('timetrial');
                        setSessionActive(false);
                      }}
                      className={`px-3 py-1 rounded-sm font-bold cursor-pointer ${
                        mode === 'timetrial' ? 'bg-amber-500 text-slate-950 shadow' : 'text-amber-300 hover:text-white'
                      }`}
                    >
                      ⏱️ TIME TRIAL BLITZ
                    </button>
                  </div>
                </div>

                {!sessionActive ? (
                  /* Configuration Setup */
                  <div className="space-y-4">
                    {mode === 'ear_academy' && (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-bold uppercase tracking-wider text-emerald-400 font-mono">
                            Select Complete Ear Trainer World (Modeled on Dedicated Conservatory Ear Training):
                          </span>
                          <label className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer font-mono">
                            <input
                              type="checkbox"
                              checked={autoPlayEarAudio}
                              onChange={e => setAutoPlayEarAudio(e.target.checked)}
                              className="rounded text-emerald-500"
                            />
                            <span>Auto-Play Audio on Question Load</span>
                          </label>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-2.5">
                          {[
                            {
                              w: 1,
                              tag: 'World 1 • Intervals',
                              title: 'Melodic, Harmonic & Gliss',
                              desc: 'Ascending, descending, simultaneous & pedal-bend intervals (m2 to Octave)',
                              color: 'border-emerald-500'
                            },
                            {
                              w: 2,
                              tag: 'World 2 • Chords',
                              title: 'Triads, 7ths, 6ths & Alt',
                              desc: 'Major, Minor, Dom7, Maj7, m7, Maj6, m7b5, Dim7 & Augmented grips on neck',
                              color: 'border-sky-500'
                            },
                            {
                              w: 3,
                              tag: 'World 3 • Melody',
                              title: 'Nashville Melodic Dictation',
                              desc: 'Hear the Tonic key center then identify 4-note scale-degree melodic contours',
                              color: 'border-amber-500'
                            },
                            {
                              w: 4,
                              tag: 'World 4 • Cadences',
                              title: 'NNS Harmonic Progressions',
                              desc: 'Identify 4-chord pedal steel progressions (1–4–5–1, ii–V–I, 4- plagal, V7/V)',
                              color: 'border-purple-500'
                            },
                            {
                              w: 5,
                              tag: 'World 5 • Conservatory Mix',
                              title: 'All-Around Ear Mastery',
                              desc: 'Combined rotation of Intervals, Chords, Melodic Phrases & Harmonic Cadences',
                              color: 'border-rose-500'
                            }
                          ].map(item => (
                            <button
                              key={item.w}
                              type="button"
                              onClick={() => setEarWorld(item.w)}
                              className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                                earWorld === item.w
                                  ? `${item.color} bg-emerald-950/30 shadow-md`
                                  : 'border-slate-800 bg-slate-950 hover:border-slate-700'
                              }`}
                            >
                              <div className="text-[10px] font-extrabold uppercase text-emerald-400 font-mono">
                                {item.tag}
                              </div>
                              <div className="text-sm font-bold text-white mt-0.5">{item.title}</div>
                              <p className="text-[11px] text-slate-400 mt-1">{item.desc}</p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {mode === 'levels' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5">
                        {[
                          {
                            lvl: 1,
                            tag: 'Level 1 • Foundation',
                            title: 'Open Neck & Intervals',
                            desc: 'Frets 0–12 • Note Radar, String Target Finder & Interval Ear ID',
                            color: 'border-sky-500'
                          },
                          {
                            lvl: 2,
                            tag: 'Level 2 • Changer & Pockets',
                            title: 'Pedals, Levers & Pairs',
                            desc: 'Copedent Changer Mechanics, Harmonized String Pairs & Scale Pockets',
                            color: 'border-emerald-500'
                          },
                          {
                            lvl: 3,
                            tag: 'Level 3 • Harmony & Staff',
                            title: 'Grips, NNS & Staff Reading',
                            desc: 'Grip Lab Voicing Anatomy, NNS Borrowed Harmony & Standard Staff Sight-Reading',
                            color: 'border-amber-500'
                          },
                          {
                            lvl: 4,
                            tag: 'Level 4 • Studio Master',
                            title: 'Pivots, Melodies & Cadences',
                            desc: 'Same-Fret Pedal Pivots, Melodic Phrase Dictation & NNS Cadence Ear ID',
                            color: 'border-purple-500'
                          }
                        ].map(item => (
                          <button
                            key={item.lvl}
                            type="button"
                            onClick={() => setLevel(item.lvl)}
                            className={`p-3 rounded-xl border-2 text-left transition-all cursor-pointer ${
                              level === item.lvl
                                ? `${item.color} bg-sky-950/30 shadow-md`
                                : 'border-slate-800 bg-slate-950 hover:border-slate-700'
                            }`}
                          >
                            <div className="text-[10px] font-extrabold uppercase text-sky-400">{item.tag}</div>
                            <div className="text-sm font-bold text-white mt-0.5">{item.title}</div>
                            <p className="text-[11px] text-slate-400 mt-1">{item.desc}</p>
                          </button>
                        ))}
                      </div>
                    )}

                    {mode === 'custom' && (
                      <div className="space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-bold uppercase text-slate-300 font-mono">
                            Select Custom Pedagogical &amp; Ear Training Modules ({selectedMods.length} of {TRAINER_MODULES_META.length} active):
                          </span>
                          <div className="flex flex-wrap gap-2 font-mono">
                            <button
                              type="button"
                              onClick={() => setSelectedMods(ALL_MODULE_IDS)}
                              className="px-2 py-0.5 rounded bg-slate-800 text-sky-400 hover:text-white font-semibold cursor-pointer"
                            >
                              Select All (12)
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedMods(TRAINER_MODULES_META.filter(m => m.category === 'ear').map(m => m.id))
                              }
                              className="px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 hover:text-white font-semibold cursor-pointer"
                            >
                              Only Ear Training (4)
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedMods(TRAINER_MODULES_META.filter(m => m.category !== 'ear').map(m => m.id))
                              }
                              className="px-2 py-0.5 rounded bg-amber-950/60 border border-amber-500/40 text-amber-300 hover:text-white font-semibold cursor-pointer"
                            >
                              Only Steel &amp; Theory (8)
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedMods([])}
                              className="px-2 py-0.5 rounded bg-slate-900 text-slate-400 hover:text-white cursor-pointer"
                            >
                              Clear
                            </button>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
                          {TRAINER_MODULES_META.map(modItem => {
                            const checked = selectedMods.includes(modItem.id);
                            return (
                              <label
                                key={modItem.id}
                                className={`flex items-start gap-2 p-2.5 rounded-lg border transition-colors cursor-pointer ${
                                  checked
                                    ? 'bg-slate-900/90 border-sky-500/50'
                                    : 'bg-slate-950 border-slate-800 opacity-75'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={e => {
                                    if (e.target.checked) setSelectedMods([...selectedMods, modItem.id]);
                                    else setSelectedMods(selectedMods.filter(m => m !== modItem.id));
                                  }}
                                  className="mt-0.5 rounded text-sky-500"
                                />
                                <span className="min-w-0">
                                  <div className="flex items-center justify-between gap-1">
                                    <strong className="text-white truncate">{modItem.label}</strong>
                                  </div>
                                  <div className="text-[10px] font-mono text-sky-400 mt-0.5">
                                    {modItem.badge} • {modItem.sourceMode}
                                  </div>
                                  <div className="text-[11px] text-slate-400 mt-0.5">{modItem.desc}</div>
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {mode === 'timetrial' && (
                      <div className="p-3.5 rounded-xl bg-amber-950/20 border border-amber-500/40 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <span className="text-xs font-extrabold uppercase text-amber-400">
                              ⏱️ Time Trial (Blitz) Duration
                            </span>
                            <p className="text-[11px] text-slate-300">
                              Answer as many questions as possible across all active pedagogical &amp; ear modules before the clock runs out.
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {[60, 120, 180, 300].map(s => (
                              <button
                                key={s}
                                type="button"
                                onClick={() => setBlitzSec(s)}
                                className={`px-2.5 py-1 rounded text-xs font-extrabold cursor-pointer ${
                                  blitzSec === s ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300'
                                }`}
                              >
                                {s / 60} Min
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800 text-xs">
                      <div className="flex items-center gap-3 flex-wrap">
                        <div className="flex items-center gap-1.5">
                          <label className="text-slate-400 font-semibold">Fret Range:</label>
                          <select
                            value={fretRange}
                            onChange={e => setFretRange(parseInt(e.target.value, 10))}
                            className="p-1.5 rounded bg-slate-800 border border-slate-700 text-white font-mono"
                          >
                            <option value="12">Frets 0–12</option>
                            <option value="24">Frets 0–24</option>
                          </select>
                        </div>
                        {mode !== 'timetrial' && (
                          <div className="flex items-center gap-1.5">
                            <label className="text-slate-400 font-semibold">Questions:</label>
                            <input
                              type="number"
                              min="5"
                              max="50"
                              value={questionCount}
                              onChange={e =>
                                setQuestionCount(Math.max(5, Math.min(50, parseInt(e.target.value, 10) || 10)))
                              }
                              className="w-16 p-1.5 rounded bg-slate-800 border border-slate-700 text-center font-mono text-white"
                            />
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={handleStartSession}
                        className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white shadow-lg cursor-pointer"
                      >
                        ▶ Launch Training Session
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Active Question Arena */
                  <div className="space-y-4">
                    {currentQ ? (
                      <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2.5 py-0.5 rounded bg-sky-950 border border-sky-700 text-sky-300 font-bold">
                              {currentQ.module}
                            </span>
                            {mode === 'timetrial' ? (
                              <span className="px-2.5 py-0.5 rounded bg-amber-500 text-slate-950 font-mono font-extrabold">
                                ⏱️ {Math.floor(blitzRemainingSec / 60)}:
                                {String(blitzRemainingSec % 60).padStart(2, '0')}
                              </span>
                            ) : (
                              <span className="font-mono text-slate-400">
                                Question {currentIdx + 1} of {questions.length}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 font-mono font-bold">
                            <span className="text-emerald-400">Score: {score}</span>
                            <span className="text-amber-400">🔥 Streak: {streak}</span>
                            <button
                              type="button"
                              onClick={handleFinishSession}
                              className="px-2.5 py-0.5 rounded bg-slate-800 hover:bg-red-900/60 text-slate-300 text-[11px] cursor-pointer"
                            >
                              End Session
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="space-y-1">
                            <div className="text-sm sm:text-base font-bold text-white">{currentQ.prompt}</div>
                            {currentQ.subPrompt && (
                              <div className="text-xs text-slate-400 font-mono">{currentQ.subPrompt}</div>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0 flex-wrap">
                            {currentQ.tonicMidi && (
                              <button
                                type="button"
                                onClick={() => {
                                  soundEngine.init();
                                  soundEngine.playNote(new Note(currentQ.tonicMidi!), { duration: 0.85 });
                                }}
                                className="px-3 py-1.5 rounded-lg bg-amber-600/30 hover:bg-amber-600/50 border border-amber-500/50 text-xs font-bold text-amber-200 font-mono cursor-pointer"
                              >
                                🎹 Play {currentQ.tonicLabel || 'Tonic'}
                              </button>
                            )}
                            {(currentQ.type === 'ear' ||
                              currentQ.strumNotesData ||
                              currentQ.earSequenceNotes ||
                              currentQ.earProgressionChords ||
                              currentQ.previewNote) && (
                              <button
                                type="button"
                                onClick={() => playQuestionAudio(currentQ)}
                                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white shadow cursor-pointer"
                              >
                                🔊 Replay Audio
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Standard Staff Sight-Reading or Melodic Reveal */}
                        {currentQ.staffSteps &&
                          (currentQ.type === 'staff-sightread' || answeredCurrent) && (
                            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1.5">
                              <div className="text-[11px] font-mono font-bold text-sky-400">
                                {currentQ.type === 'staff-sightread'
                                  ? '🎼 Sight-Read Engraved Pitch on Standard Staff:'
                                  : '🎼 Engraved Melodic Phrase Reveal:'}
                              </div>
                              <StandardStaffEngraver
                                beats={convertTabStepsToEngravedBeats(currentQ.staffSteps, psg.notes.length).beats}
                                psg={psg}
                                clefMode={currentQ.staffClef || 'grand'}
                                timeSig="4/4"
                                activeBeatIdx={0}
                                compact={true}
                              />
                            </div>
                          )}

                        {/* Grip Diagram Representation */}
                        {currentQ.type === 'grip-diagram' && currentQ.grip && (
                          <div className="max-w-xs mx-auto p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-1">
                            {currentQ.grip.strings.map((role, idx) => {
                              const isTarget = idx === currentQ.targetStringIdx;
                              return (
                                <div
                                  key={idx}
                                  className="flex items-center justify-between px-2.5 py-1 rounded bg-slate-900 border border-slate-800/80 text-xs font-mono"
                                >
                                  <span className="text-slate-300 font-bold">String {idx + 1}</span>
                                  <span
                                    className={`px-2 py-0.5 rounded font-bold ${
                                      isTarget
                                        ? 'bg-amber-400 text-slate-950'
                                        : role
                                        ? String(role)
                                        : 'text-slate-600'
                                    }`}
                                  >
                                    {isTarget ? '? (Identify Role)' : role || 'Muted'}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Feedback Banner */}
                        {answeredCurrent && lastFeedback && (
                          <div
                            className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 ${
                              lastFeedback.isCorrect
                                ? 'bg-emerald-950/40 border-emerald-500 text-emerald-200'
                                : 'bg-red-950/40 border-red-500 text-red-200'
                            }`}
                          >
                            <div className="text-xs">
                              <div className="font-extrabold text-sm">
                                {lastFeedback.isCorrect
                                  ? '✓ Correct!'
                                  : `✗ Incorrect (You chose: ${lastFeedback.userChoice})`}
                              </div>
                              <div className="mt-0.5 text-slate-200">{lastFeedback.explanation}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setAnsweredCurrent(false);
                                setLastFeedback(null);
                                if (currentIdx + 1 >= questions.length) handleFinishSession();
                                else setCurrentIdx(ci => ci + 1);
                              }}
                              className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-extrabold text-white shadow cursor-pointer"
                            >
                              Next Question ➔
                            </button>
                          </div>
                        )}

                        {/* Choices Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                          {currentQ.type === 'chromatic-pad' ? (
                            CHROMATIC_SHARP.map((sName, idx) => (
                              <button
                                key={sName}
                                type="button"
                                onClick={() => handleAnswer(sName === currentQ.answer, sName, currentQ)}
                                className="p-2.5 rounded-xl bg-slate-800 hover:bg-sky-600 text-xs font-bold text-white font-mono transition-colors cursor-pointer"
                              >
                                {sName.includes('#') ? `${sName} / ${CHROMATIC_FLAT[idx]}` : sName}
                              </button>
                            ))
                          ) : currentQ.type === 'fretboard-click' ? (
                            <div className="col-span-full space-y-2">
                              <div className="text-[11px] text-slate-400">
                                Click the fret along String {(currentQ.targetStringIdx || 0) + 1}:
                              </div>
                              <div className="grid grid-cols-6 sm:grid-cols-13 gap-1.5">
                                {Array.from({ length: 13 }, (_, f) => {
                                  const tempPsg = psg.getCopy();
                                  tempPsg.applyActuatedState(
                                    currentQ.mechKey ? { [currentQ.mechKey]: true } : {}
                                  );
                                  const cell = tempPsg.getNoteAt(currentQ.targetStringIdx || 0, f);
                                  const nName = cell.note!.getName();
                                  const isAns = nName === currentQ.targetNoteName;
                                  return (
                                    <button
                                      key={f}
                                      type="button"
                                      onClick={() =>
                                        handleAnswer(isAns, `Fret ${f} (${nName})`, currentQ)
                                      }
                                      className="p-2 rounded-lg bg-slate-800 hover:bg-sky-600 text-center font-mono text-xs font-bold text-white cursor-pointer"
                                    >
                                      F{f}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          ) : (
                            currentQ.options?.map(opt => (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => handleAnswer(opt === currentQ.answer, opt, currentQ)}
                                className="p-3 rounded-xl bg-slate-800 hover:bg-sky-600 text-xs font-bold text-white text-left transition-colors cursor-pointer"
                              >
                                {opt}
                              </button>
                            ))
                          )}
                        </div>
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            </ModularSection>
          );
        }

        // =====================================================================
        // MODULE 2: PEDAGOGICAL CROSS-APP MASTERY MATRIX & INTERACTIVE EAR REF
        // =====================================================================
        if (sectionId === 'curriculum_matrix') {
          return (
            <ModularSection
              key={sectionId}
              id={sectionId}
              title="Pedagogical Cross-App Mastery Matrix & Interactive Ear Reference"
              badge="12 Modules Audited Across All Workstation Modes"
              isCollapsed={Boolean(layout.collapsed[sectionId])}
              onToggleCollapse={() => layout.toggleCollapse(sectionId)}
              onMoveUp={() => layout.moveSection(sectionId, 'up')}
              onMoveDown={() => layout.moveSection(sectionId, 'down')}
              isFirst={idx === 0}
              isLast={idx === layout.order.length - 1}
              onDragStart={layout.handleDragStart}
              onDragOver={layout.handleDragOver}
              onDrop={layout.handleDrop}
            >
              <div className="p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800">
                  <div>
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-sky-400 font-mono">
                      Interactive Interval &amp; Scale-Degree Ear Reference Sandbox
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Click any interval below to audition its melodic + pedal-gliss sound from Middle C (C4) before starting a drill.
                    </p>
                  </div>
                </div>

                {/* Interactive Interval Audition Strip */}
                <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-1.5">
                  {INTERVAL_CATALOG.map(intv => (
                    <button
                      key={intv.short}
                      type="button"
                      onClick={() => {
                        soundEngine.init();
                        soundEngine.playNote(new Note(60), { duration: 0.45 });
                        soundEngine.playNote(new Note(60 + intv.semitones), {
                          startNote: new Note(60),
                          delay: 0.48,
                          duration: 0.65
                        });
                      }}
                      title={`Audition ${intv.name}`}
                      className="p-2 rounded-lg bg-slate-950 hover:bg-emerald-950/50 border border-slate-800 hover:border-emerald-500/50 text-center transition-colors cursor-pointer"
                    >
                      <div className="text-xs font-extrabold text-emerald-300 font-mono">{intv.short}</div>
                      <div className="text-[9px] text-slate-400 font-mono">+{intv.semitones}st</div>
                    </button>
                  ))}
                </div>

                {/* 12-Module Pedagogical Progress Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2">
                  {TRAINER_MODULES_META.map(m => {
                    const st = moduleStats[m.id] || { correct: 0, total: 0 };
                    const pct = st.total > 0 ? Math.round((st.correct / st.total) * 100) : 0;
                    return (
                      <div
                        key={m.id}
                        className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-mono font-bold uppercase text-sky-400">
                              {m.sourceMode}
                            </span>
                            <span className="text-[10px] font-mono text-emerald-300 font-bold">
                              {st.total > 0 ? `${pct}% (${st.correct}/${st.total})` : 'Untested'}
                            </span>
                          </div>
                          <div className="text-xs font-bold text-white mt-0.5">{m.label}</div>
                          <p className="text-[10px] text-slate-400 mt-1">{m.desc}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setMode('custom');
                            setSelectedMods([m.id]);
                            setSessionActive(false);
                          }}
                          className="w-full py-1 rounded bg-slate-900 hover:bg-sky-600 border border-slate-700 text-[10px] font-mono font-bold text-sky-300 hover:text-white transition-colors cursor-pointer"
                        >
                          Practice This Module Only
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </ModularSection>
          );
        }

        // =====================================================================
        // MODULE 3: SESSION TELEMETRY & PERSONAL BEST SCOREBOARD
        // =====================================================================
        return (
          <ModularSection
            key={sectionId}
            id={sectionId}
            title="Session Telemetry & Personal Best Scoreboard"
            badge={`${scoreboard.length} Recorded Runs • Best QPM: ${bestQpm.toFixed(1)}`}
            isCollapsed={Boolean(layout.collapsed[sectionId])}
            onToggleCollapse={() => layout.toggleCollapse(sectionId)}
            onMoveUp={() => layout.moveSection(sectionId, 'up')}
            onMoveDown={() => layout.moveSection(sectionId, 'down')}
            isFirst={idx === 0}
            isLast={idx === layout.order.length - 1}
            onDragStart={layout.handleDragStart}
            onDragOver={layout.handleDragOver}
            onDrop={layout.handleDrop}
          >
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Best Score</div>
                  <div className="text-base font-extrabold text-amber-400 font-mono">{bestScore}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Best QPM</div>
                  <div className="text-base font-extrabold text-sky-400 font-mono">{bestQpm.toFixed(1)}</div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Best Streak</div>
                  <div className="text-base font-extrabold text-emerald-400 font-mono">{bestHistoricalStreak}</div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-400 font-mono">Recent Session Runs</span>
                <button
                  type="button"
                  onClick={() => {
                    setScoreboard([]);
                    try {
                      localStorage.removeItem('psg_quiz_scoreboard_v1');
                    } catch (e) {}
                  }}
                  className="text-[11px] text-slate-400 hover:text-red-400 cursor-pointer font-mono"
                >
                  Clear History
                </button>
              </div>

              <div className="max-h-72 overflow-y-auto studio-scroll space-y-1.5 text-xs">
                {scoreboard.length === 0 ? (
                  <p className="text-slate-500 text-center py-6">
                    No sessions recorded yet. Complete a quiz or Time Trial to log your QPM!
                  </p>
                ) : (
                  scoreboard.map((entry, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between"
                    >
                      <div>
                        <span className="font-extrabold text-amber-400 mr-1.5">#{idx + 1}</span>
                        <strong className="text-white">{entry.neck.toUpperCase()}</strong>
                        <span className="text-[11px] text-slate-400 ml-1.5">({entry.modeLabel})</span>
                      </div>
                      <div className="text-right font-mono text-[11px]">
                        <span className="font-extrabold text-emerald-400">{entry.score} pts</span> •{' '}
                        <span className="text-sky-400">{entry.qpm.toFixed(1)} QPM</span> •{' '}
                        <span className="text-slate-400">{entry.accuracy}%</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </ModularSection>
        );
      })}
    </div>
  );
};
