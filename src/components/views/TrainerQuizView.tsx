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

export const TRAINER_MODULES_META: {
  id: string;
  category: 'ear' | 'copedent' | 'harmony' | 'notation' | 'fretboard';
  label: string;
  badge: string;
  sourceMode: string;
  desc: string;
}[] = [
  // Clean-Room Functional Ear Training Modules
  {
    id: 'ear-scale-degree',
    category: 'ear',
    label: '🎯 Ear: Functional Scale Degree ID (Cadence-Primed)',
    badge: 'Functional Ear • World 1',
    sourceMode: 'Cadential Tonal Context Engine',
    desc: 'Hear an establishing I–IV–V–I cadence, then identify single target tones by functional scale degree (1–7 & chromatic inflections)'
  },
  {
    id: 'ear-nns-function',
    category: 'ear',
    label: '🏛️ Ear: Functional Harmony & NNS Progression Drills',
    badge: 'Functional Ear • World 2',
    sourceMode: 'NNS Functional Harmony Engine',
    desc: 'Distinguish IV vs V vs vi, borrowed iv minor plagal, and ii–V–I harmonic movements relative to the established tonic'
  },
  {
    id: 'ear-melody-over-chord',
    category: 'ear',
    label: '🎤 Ear: Simultaneous Melodic Tone Over Harmony',
    badge: 'Functional Ear • World 3',
    sourceMode: 'Lead Voice Separation Engine',
    desc: 'Separate and identify the prominent upper lead scale degree sounding simultaneously over an underlying chord progression'
  },
  {
    id: 'ear-triad-inversion',
    category: 'ear',
    label: '📐 Ear: Triad Inversions & Pocket Grip Quality',
    badge: 'Functional Ear • World 4',
    sourceMode: 'Pocket Voicing Ear Lab',
    desc: 'Identify Root Position (1–3–5), 1st Inversion (3–5–1), and 2nd Inversion (5–1–3) triad grips in Major & Minor'
  },
  {
    id: 'ear-interval',
    category: 'ear',
    label: '👂 Ear: Melodic, Harmonic & Bend Intervals',
    badge: 'Functional Ear • World 5',
    sourceMode: 'Audio Engine & Changer Gliss',
    desc: 'Identify ascending, descending, harmonic, and pedal-gliss intervals (m2 through Octave)'
  },
  {
    id: 'ear-dictation',
    category: 'ear',
    label: '🎧 Ear: Extended Chord Quality Recognition',
    badge: 'Functional Ear • World 5',
    sourceMode: 'Chords & Grip Lab',
    desc: 'Identify Major, Minor, Dom7, Maj7, m7, Maj6, m7b5, Dim7, and Augmented chord qualities by ear'
  },
  {
    id: 'ear-scale-melody',
    category: 'ear',
    label: '🎶 Ear: Scale Modes & Melodic Dictation',
    badge: 'Functional Ear • World 5',
    sourceMode: 'Scales & Staff Engraver',
    desc: 'Recognize 4-note Nashville melodic scale-degree contours after hearing the cadential key center'
  },
  {
    id: 'ear-cadence',
    category: 'ear',
    label: '🎹 Ear: Multi-Bar NNS Cadence & Turnaround ID',
    badge: 'Functional Ear • World 2',
    sourceMode: 'Progression Lab & Chart Writer',
    desc: 'Listen to a 4-chord voice-led pedal steel progression and identify its Nashville Number cadence'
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
    label: '🧩 Chord Grip & Voicing Anatomy',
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
  { id: 'trainer_arena', title: 'Clean-Room Functional Ear Trainer & Pedagogical Quiz Arena', defaultCollapsed: false },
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

const FUNCTIONAL_SCALE_DEGREES = [
  { semitones: 0, degree: '1', label: 'Degree 1 — Tonic (Stable Home Resolution)', diatonic: true },
  { semitones: 1, degree: 'b2', label: 'Degree b2 — Flat-2 (Phrygian / Chromatic Upper Neighbor to 1)', diatonic: false },
  { semitones: 2, degree: '2', label: 'Degree 2 — Supertonic (Whole Step Above Tonic)', diatonic: true },
  { semitones: 3, degree: 'b3', label: 'Degree b3 — Minor 3rd (Blues / Minor Modal Inflection)', diatonic: false },
  { semitones: 4, degree: '3', label: 'Degree 3 — Major 3rd (Primary Major Quality Tone)', diatonic: true },
  { semitones: 5, degree: '4', label: 'Degree 4 — Subdominant (Plagal Suspension Tone)', diatonic: true },
  { semitones: 6, degree: '#4 / b5', label: 'Degree #4 / b5 — Tritone (Lydian / Blues Passing Inflection)', diatonic: false },
  { semitones: 7, degree: '5', label: 'Degree 5 — Dominant (Fifth Pillar Tone)', diatonic: true },
  { semitones: 8, degree: 'b6', label: 'Degree b6 — Minor 6th (Borrowed Aeolian / Augmented Pull)', diatonic: false },
  { semitones: 9, degree: '6', label: 'Degree 6 — Submediant (Country 6th / Relative Minor Root)', diatonic: true },
  { semitones: 10, degree: 'b7', label: 'Degree b7 — Subtonic (Dominant 7th / Mixolydian Blue Note)', diatonic: false },
  { semitones: 11, degree: '7', label: 'Degree 7 — Leading Tone (Half-Step Pull to Tonic)', diatonic: true }
];

const FUNCTIONAL_NNS_MOVEMENTS = [
  {
    id: 'plagal_iv',
    label: '1 → 4 → 1 (Subdominant Plagal Resolution • A+B Pedal Bounce)',
    chords: [
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' },
      { rel: 5, intervals: [0, 4, 7, 12], deg: '4' },
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' }
    ]
  },
  {
    id: 'authentic_v',
    label: '1 → 57 → 1 (Dominant Authentic Resolution • V7 to I)',
    chords: [
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' },
      { rel: 7, intervals: [0, 4, 7, 10], deg: '57' },
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' }
    ]
  },
  {
    id: 'deceptive_vi',
    label: '1 → 57 → 6- (Deceptive Cadence into Relative Minor • B+C Pull)',
    chords: [
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' },
      { rel: 7, intervals: [0, 4, 7, 10], deg: '57' },
      { rel: 9, intervals: [0, 3, 7, 12], deg: '6-' }
    ]
  },
  {
    id: 'minor_plagal_ivm',
    label: '1 → 4 → 4- → 1 (Borrowed Minor Plagal Heartbreak Cadence)',
    chords: [
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' },
      { rel: 5, intervals: [0, 4, 7, 12], deg: '4' },
      { rel: 5, intervals: [0, 3, 7, 12], deg: '4-' },
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' }
    ]
  },
  {
    id: 'ii_v_i',
    label: '2- → 57 → 1 (Supertonic-Dominant-Tonic ii–V–I Turnaround)',
    chords: [
      { rel: 2, intervals: [0, 3, 7, 10], deg: '2-7' },
      { rel: 7, intervals: [0, 4, 7, 10], deg: '57' },
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' }
    ]
  },
  {
    id: 'backdoor_bvii',
    label: '1 → b7 → 4 → 1 (Mixolydian Subtonic Double-Plagal Cadence)',
    chords: [
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' },
      { rel: 10, intervals: [0, 4, 7, 12], deg: 'b7' },
      { rel: 5, intervals: [0, 4, 7, 12], deg: '4' },
      { rel: 0, intervals: [0, 4, 7, 12], deg: '1' }
    ]
  }
];

const MELODY_OVER_CHORD_VOICINGS = [
  {
    id: 'melody_deg_1',
    label: 'Scale Degree 1 (Root Lead Voice on Top of Harmony)',
    chordIntervals: [0, 4, 7],
    melodyOffsetSemitones: 12
  },
  {
    id: 'melody_deg_3',
    label: 'Scale Degree 3 (Major 3rd Lead Voice on Top of Harmony)',
    chordIntervals: [0, 7, 12],
    melodyOffsetSemitones: 16
  },
  {
    id: 'melody_deg_5',
    label: 'Scale Degree 5 (Perfect 5th Lead Voice on Top of Harmony)',
    chordIntervals: [0, 4, 12],
    melodyOffsetSemitones: 19
  },
  {
    id: 'melody_deg_6',
    label: 'Scale Degree 6 (Major 6th Western Swing Lead Voice on Top)',
    chordIntervals: [0, 4, 7],
    melodyOffsetSemitones: 21
  },
  {
    id: 'melody_deg_b7',
    label: 'Scale Degree b7 (Dominant 7th Blues Lead Voice on Top)',
    chordIntervals: [0, 4, 7],
    melodyOffsetSemitones: 22
  },
  {
    id: 'melody_deg_2',
    label: 'Scale Degree 2 / 9th (Added 9th Color Lead Voice on Top)',
    chordIntervals: [0, 4, 7],
    melodyOffsetSemitones: 14
  }
];

const TRIAD_INVERSION_CATALOG = [
  {
    id: 'maj_root',
    label: 'Major Triad — Root Position (1–3–5 • Root in Bass)',
    intervals: [0, 4, 7]
  },
  {
    id: 'maj_first',
    label: 'Major Triad — 1st Inversion (3–5–1 • 3rd in Bass)',
    intervals: [4, 7, 12]
  },
  {
    id: 'maj_second',
    label: 'Major Triad — 2nd Inversion (5–1–3 • 5th in Bass)',
    intervals: [7, 12, 16]
  },
  {
    id: 'min_root',
    label: 'Minor Triad — Root Position (1–b3–5 • Root in Bass)',
    intervals: [0, 3, 7]
  },
  {
    id: 'min_first',
    label: 'Minor Triad — 1st Inversion (b3–5–1 • Minor 3rd in Bass)',
    intervals: [3, 7, 12]
  },
  {
    id: 'min_second',
    label: 'Minor Triad — 2nd Inversion (5–1–b3 • 5th in Bass)',
    intervals: [7, 12, 15]
  }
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

// 16-Bar Nashville Number System (NNS) Studio Progression for Continuity & Polyphony Verification
export const NNS_16_BAR_STUDIO_PROGRESSION: {
  bar: number;
  degree: string;
  relSemitones: number;
  intervals: number[];
  roleLabel: string;
}[] = [
  { bar: 1, degree: '1', relSemitones: 0, intervals: [0, 4, 7, 12], roleLabel: 'Tonic Opening' },
  { bar: 2, degree: '4', relSemitones: 5, intervals: [0, 4, 7, 12], roleLabel: 'Subdominant Neighbor (A+B)' },
  { bar: 3, degree: '1', relSemitones: 0, intervals: [0, 4, 7, 12], roleLabel: 'Tonic Return' },
  { bar: 4, degree: '57', relSemitones: 7, intervals: [0, 4, 7, 10], roleLabel: 'Dominant Half-Cadence' },
  { bar: 5, degree: '1', relSemitones: 0, intervals: [0, 4, 7, 12], roleLabel: 'Verse Phrase 2 Tonic' },
  { bar: 6, degree: '4', relSemitones: 5, intervals: [0, 4, 7, 12], roleLabel: 'Subdominant Expansion' },
  { bar: 7, degree: '4-', relSemitones: 5, intervals: [0, 3, 7, 12], roleLabel: 'Borrowed Minor Plagal' },
  { bar: 8, degree: '1', relSemitones: 0, intervals: [0, 4, 7, 12], roleLabel: 'Plagal Tonic Resolution' },
  { bar: 9, degree: '6-', relSemitones: 9, intervals: [0, 3, 7, 12], roleLabel: 'Bridge Relative Minor (B+C)' },
  { bar: 10, degree: '3-', relSemitones: 4, intervals: [0, 3, 7, 12], roleLabel: 'Mediant Minor Step' },
  { bar: 11, degree: '4', relSemitones: 5, intervals: [0, 4, 7, 12], roleLabel: 'Bridge Subdominant' },
  { bar: 12, degree: '27 (V7/V)', relSemitones: 2, intervals: [0, 4, 7, 10], roleLabel: 'Secondary Dominant of V' },
  { bar: 13, degree: '57', relSemitones: 7, intervals: [0, 4, 7, 10], roleLabel: 'Dominant Turnaround Prep' },
  { bar: 14, degree: '2-7', relSemitones: 2, intervals: [0, 3, 7, 10], roleLabel: 'ii–V Turnaround Predominant' },
  { bar: 15, degree: '57', relSemitones: 7, intervals: [0, 4, 7, 10], roleLabel: 'Authentic Dominant Cadence' },
  { bar: 16, degree: '1', relSemitones: 0, intervals: [0, 4, 7, 12], roleLabel: 'Final Tonic Resolution' }
];

/**
 * Clean-room Cadential Priming sequence builder.
 * Generates the scheduled notes for a I - IV - V7 - I (or i - iv - V7 - i) cadence
 * so the listener's ear is firmly anchored to the tonic before testing target tones.
 */
export function buildCadentialPrimingEvents(
  tonicMidi: number,
  isMinor = false
): {
  events: { midi: number; delaySec: number; durationSec: number }[];
  totalDurationSec: number;
} {
  const baseRoot = tonicMidi >= 60 ? tonicMidi - 12 : tonicMidi; // Anchor in rich C3-B3 register
  const chordSpecs = isMinor
    ? [
        [0, 3, 7, 12], // i
        [5, 8, 12, 17], // iv
        [7, 11, 14, 17], // V7
        [0, 3, 7, 12] // i
      ]
    : [
        [0, 4, 7, 12], // I
        [5, 9, 12, 17], // IV
        [7, 11, 14, 17], // V7
        [0, 4, 7, 12] // I
      ];

  const events: { midi: number; delaySec: number; durationSec: number }[] = [];
  const stepSpacingSec = 0.34;
  chordSpecs.forEach((intervals, chordIdx) => {
    const startSec = chordIdx * stepSpacingSec;
    const durSec = chordIdx === chordSpecs.length - 1 ? 0.48 : 0.3;
    intervals.forEach((semi, voiceIdx) => {
      events.push({
        midi: baseRoot + semi,
        delaySec: startSec + voiceIdx * 0.012,
        durationSec: durSec
      });
    });
  });

  return {
    events,
    totalDurationSec: chordSpecs.length * stepSpacingSec + 0.32
  };
}

/**
 * Audits a generated QuizQuestion to ensure the target answer, pitch values, or note names
 * never leak into the question prompt, subPrompt, or title card.
 */
export function auditQuizQuestionSanitization(q: QuizQuestion): {
  clean: boolean;
  reason?: string;
} {
  const promptText = `${q.module} ${q.prompt} ${q.subPrompt || ''}`.toLowerCase();
  const ansLower = (q.answer || '').trim().toLowerCase();
  if (!ansLower) {
    return { clean: false, reason: 'Empty answer' };
  }

  // Ensure the exact answer string is never exposed in prompt/subPrompt/module title
  if (ansLower.length > 2 && promptText.includes(ansLower)) {
    return {
      clean: false,
      reason: `Target answer "${q.answer}" leaked into prompt/subPrompt`
    };
  }

  // For pitch, interval, and staff sight-reading identification drills, verify note names don't leak
  if (
    q.type === 'ear' ||
    q.type === 'staff-sightread' ||
    q.type === 'chromatic-pad'
  ) {
    // Check that no explicit MIDI number or octave-qualified note name (like C4, F#3, G4) is leaked in prompt/subPrompt
    const octavePitchRegex = /\b[A-G][#b]?[2-6]\b/;
    if (octavePitchRegex.test(q.prompt) || octavePitchRegex.test(q.subPrompt || '')) {
      return {
        clean: false,
        reason: `Octave pitch literal leaked in prompt/subPrompt: "${q.prompt}" / "${q.subPrompt || ''}"`
      };
    }
  }

  // For staff-sightread, ensure the options themselves do not reveal the note name
  if (q.type === 'staff-sightread' && q.options) {
    for (const opt of q.options) {
      if (/\b[A-G][#b]?[2-6]\b/.test(opt)) {
        return {
          clean: false,
          reason: `Staff sight-reading option leaked pitch name: "${opt}"`
        };
      }
    }
  }

  return { clean: true };
}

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
  const [cadentialPrimingEnabled, setCadentialPrimingEnabled] = React.useState<boolean>(true);
  const [earTonicKey, setEarTonicKey] = React.useState<string>('C');

  // 16-Bar NNS Progression Continuity Player state
  const [isPlaying16BarNns, setIsPlaying16BarNns] = React.useState<boolean>(false);
  const [active16BarIndex, setActive16BarIndex] = React.useState<number>(-1);
  const [completed16BarCount, setCompleted16BarCount] = React.useState<number>(0);
  const [peakActiveVoices, setPeakActiveVoices] = React.useState<number>(0);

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

  // Stop any scheduled audio voices on unmount
  React.useEffect(() => {
    return () => {
      soundEngine.stopAllVoices();
    };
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

  // Play only the Cadential Priming anchor (I - IV - V7 - I) at any time
  const playCadentialAnchorOnly = React.useCallback((tonicMidi: number) => {
    soundEngine.init();
    soundEngine.stopAllVoices();
    const { events } = buildCadentialPrimingEvents(tonicMidi, false);
    events.forEach(ev => {
      soundEngine.playNote(new Note(ev.midi), {
        delay: ev.delaySec,
        duration: ev.durationSec
      });
    });
  }, []);

  // Play 16-Bar Nashville Number System (NNS) Progression with polyphony management
  const handlePlay16BarNnsProgression = React.useCallback(() => {
    if (isPlaying16BarNns) {
      soundEngine.stopAllVoices();
      setIsPlaying16BarNns(false);
      setActive16BarIndex(-1);
      return;
    }

    soundEngine.init();
    soundEngine.stopAllVoices();
    setIsPlaying16BarNns(true);
    setActive16BarIndex(0);
    setCompleted16BarCount(0);
    setPeakActiveVoices(0);

    const keyPc = Note.pitchClassFromName(earTonicKey || 'C');
    const baseRootMidi = 48 + keyPc; // C3 register
    const barDurationSec = 0.22; // Fast 16-bar stress & continuity cadence (~3.5s full 16 bars)

    NNS_16_BAR_STUDIO_PROGRESSION.forEach((barSpec, idx) => {
      const delaySec = idx * barDurationSec;
      soundEngine.scheduleTimeout(() => {
        setActive16BarIndex(idx);
        setCompleted16BarCount(idx + 1);
        barSpec.intervals.forEach((semi, vIdx) => {
          const noteMidi = baseRootMidi + barSpec.relSemitones + semi;
          soundEngine.playNote(new Note(noteMidi), {
            delay: vIdx * 0.01,
            duration: barDurationSec * 0.92
          });
        });
        const currentVoices = soundEngine.getActiveVoiceCount();
        setPeakActiveVoices(prev => Math.max(prev, currentVoices));
      }, Math.round(delaySec * 1000));
    });

    soundEngine.scheduleTimeout(() => {
      setIsPlaying16BarNns(false);
      setActive16BarIndex(-1);
      setCompleted16BarCount(16);
    }, Math.round(NNS_16_BAR_STUDIO_PROGRESSION.length * barDurationSec * 1000 + 220));
  }, [isPlaying16BarNns, earTonicKey]);

  // Play question audio helper with voice-stealing & scheduled timeout management
  const playQuestionAudio = React.useCallback(
    (q: QuizQuestion) => {
      soundEngine.init();
      soundEngine.stopAllVoices();

      let offsetSec = 0;
      if (
        cadentialPrimingEnabled &&
        q.type === 'ear' &&
        q.tonicMidi &&
        !q.module.includes('Melodic, Harmonic & Bend Intervals')
      ) {
        const cad = buildCadentialPrimingEvents(q.tonicMidi, false);
        cad.events.forEach(ev => {
          soundEngine.playNote(new Note(ev.midi), {
            delay: ev.delaySec,
            duration: ev.durationSec
          });
        });
        offsetSec = cad.totalDurationSec;
      }

      if (q.earSequenceNotes && q.earSequenceNotes.length > 0) {
        q.earSequenceNotes.forEach(item => {
          soundEngine.playNote(new Note(item.midi), {
            startNote: item.startMidi ? new Note(item.startMidi) : undefined,
            delay: offsetSec + item.delaySec,
            duration: item.durationSec || 0.55
          });
        });
        return;
      }
      if (q.earProgressionChords && q.earProgressionChords.length > 0) {
        q.earProgressionChords.forEach(ch => {
          soundEngine.scheduleTimeout(() => {
            onStrumGrip(ch.notesData, ch.mask);
          }, Math.round((offsetSec + ch.delaySec) * 1000));
        });
        return;
      }
      if (q.strumNotesData) {
        soundEngine.scheduleTimeout(() => {
          onStrumGrip(q.strumNotesData!, q.strumMask);
        }, Math.round(offsetSec * 1000));
        return;
      }
      if (q.previewNote) {
        soundEngine.playNote(q.previewNote as Note, {
          startNote: q.previewStartNote as Note | undefined,
          delay: offsetSec,
          duration: 0.75
        });
      }
    },
    [onStrumGrip, cadentialPrimingEnabled]
  );

  const generateSingleQuestion = React.useCallback(
    (overrideMod?: string): QuizQuestion => {
      const maxFret = mode === 'levels' ? (level >= 3 ? 24 : 12) : fretRange;
      let allowedMods = ALL_MODULE_IDS;

      if (overrideMod) {
        allowedMods = [overrideMod];
      } else if (mode === 'ear_academy') {
        if (earWorld === 1) allowedMods = ['ear-scale-degree'];
        else if (earWorld === 2) allowedMods = ['ear-nns-function', 'ear-cadence'];
        else if (earWorld === 3) allowedMods = ['ear-melody-over-chord'];
        else if (earWorld === 4) allowedMods = ['ear-triad-inversion'];
        else
          allowedMods = [
            'ear-scale-degree',
            'ear-nns-function',
            'ear-melody-over-chord',
            'ear-triad-inversion',
            'ear-interval',
            'ear-dictation',
            'ear-scale-melody',
            'ear-cadence'
          ];
      } else if (mode === 'levels') {
        if (level === 1) allowedMods = ['note-radar', 'string-target', 'ear-scale-degree'];
        else if (level === 2)
          allowedMods = ['note-radar', 'copedent-mech', 'scale-pocket', 'ear-triad-inversion'];
        else if (level === 3)
          allowedMods = ['grip-anatomy', 'nns-harmony', 'staff-sightread', 'ear-nns-function'];
        else
          allowedMods = [
            'pedal-pivot',
            'ear-melody-over-chord',
            'ear-nns-function',
            'ear-cadence',
            'staff-sightread',
            'nns-harmony'
          ];
      } else if (mode === 'custom') {
        if (selectedMods.length > 0) allowedMods = selectedMods;
      }

      const mod = allowedMods[Math.floor(Math.random() * allowedMods.length)];
      const fret = Math.floor(Math.random() * (maxFret + 1));
      const sIdx = Math.floor(Math.random() * psg.notes.length);
      const activeMechsPool = psg.allMechanisms.filter(m => psg.pedals[m]?.some(v => v !== 0));
      const keyName = earTonicKey || ['C', 'G', 'D', 'A', 'E', 'F'][Math.floor(Math.random() * 6)];
      const keyPc = Note.pitchClassFromName(keyName);
      const tonicMidi = 60 + keyPc;

      // =========================================================================
      // 1. CLEAN-ROOM FUNCTIONAL EAR WORLD 1: SCALE DEGREE RECOGNITION (RELATIVE TO TONIC)
      // =========================================================================
      if (mod === 'ear-scale-degree') {
        const picked =
          FUNCTIONAL_SCALE_DEGREES[Math.floor(Math.random() * FUNCTIONAL_SCALE_DEGREES.length)];
        const targetMidi = tonicMidi + picked.semitones;
        const targetNote = new Note(targetMidi);

        const earSequenceNotes = [
          {
            midi: targetMidi,
            delaySec: 0.05,
            durationSec: 0.85
          }
        ];

        const distractors = FUNCTIONAL_SCALE_DEGREES.filter(d => d.label !== picked.label)
          .sort(() => Math.random() - 0.5)
          .slice(0, 3)
          .map(d => d.label);

        return {
          module: '🎯 Ear: Functional Scale Degree ID (Cadence-Primed)',
          category: 'ear',
          type: 'ear',
          prompt:
            'Listen to the I–IV–V–I cadential anchor establishing the tonic key center, then identify the target note by its Functional Scale Degree:',
          subPrompt:
            'Relative Scale Degree Drill (1 through 7 + chromatic inflections) • Click "Replay Cadence" at any time to re-anchor the tonic.',
          answer: picked.label,
          options: [...distractors, picked.label].sort(),
          explanation: `In the Key of ${keyName}, the target pitch was ${targetNote.getNameWithOctave()}, which functions as ${picked.label}.`,
          tonicMidi,
          tonicLabel: 'Tonic Center',
          earSequenceNotes
        };
      }

      // =========================================================================
      // 2. CLEAN-ROOM FUNCTIONAL EAR WORLD 2: FUNCTIONAL HARMONY & NNS DRILLS
      // =========================================================================
      if (mod === 'ear-nns-function') {
        const mov =
          FUNCTIONAL_NNS_MOVEMENTS[Math.floor(Math.random() * FUNCTIONAL_NNS_MOVEMENTS.length)];
        const baseRoot = tonicMidi - 12;
        const earSequenceNotes: { midi: number; delaySec: number; durationSec: number }[] = [];

        mov.chords.forEach((ch, cIdx) => {
          const startSec = cIdx * 0.65;
          ch.intervals.forEach((semi, vIdx) => {
            earSequenceNotes.push({
              midi: baseRoot + ch.rel + semi,
              delaySec: startSec + vIdx * 0.015,
              durationSec: 0.58
            });
          });
        });

        const distractors = FUNCTIONAL_NNS_MOVEMENTS.filter(m => m.label !== mov.label)
          .sort(() => Math.random() - 0.5)
          .slice(0, 3)
          .map(m => m.label);

        return {
          module: '🏛️ Ear: Functional Harmony & NNS Progression Drills',
          category: 'ear',
          type: 'ear',
          prompt:
            'After the cadential key anchor, listen to this harmonic chord movement and identify its Nashville Number System (NNS) functional progression:',
          subPrompt:
            'Functional Harmony Drill • Distinguish subdominant (4), dominant (57), relative minor (6-), and borrowed modal movements.',
          answer: mov.label,
          options: [...distractors, mov.label].sort(),
          explanation: `In the Key of ${keyName}, the chord progression followed ${mov.label}.`,
          tonicMidi,
          tonicLabel: 'Tonic Center',
          earSequenceNotes
        };
      }

      // =========================================================================
      // 3. CLEAN-ROOM FUNCTIONAL EAR WORLD 3: SIMULTANEOUS MELODIC TONES OVER CHORDS
      // =========================================================================
      if (mod === 'ear-melody-over-chord') {
        const target =
          MELODY_OVER_CHORD_VOICINGS[Math.floor(Math.random() * MELODY_OVER_CHORD_VOICINGS.length)];
        const baseRoot = tonicMidi - 12;

        // Play a I - IV - I backing movement while sounding the target lead degree prominently on top
        const earSequenceNotes: { midi: number; delaySec: number; durationSec: number }[] = [];
        // Chord 1: Tonic harmony + prominent upper melody tone
        target.chordIntervals.forEach((semi, vIdx) => {
          earSequenceNotes.push({
            midi: baseRoot + semi,
            delaySec: vIdx * 0.015,
            durationSec: 0.95
          });
        });
        // Prominent lead voice on top (slightly staggered & sustained so the ear locks onto the lead voice)
        earSequenceNotes.push({
          midi: baseRoot + target.melodyOffsetSemitones,
          delaySec: 0.08,
          durationSec: 1.05
        });
        earSequenceNotes.push({
          midi: baseRoot + target.melodyOffsetSemitones,
          delaySec: 0.62,
          durationSec: 0.55
        });

        const distractors = MELODY_OVER_CHORD_VOICINGS.filter(m => m.label !== target.label)
          .sort(() => Math.random() - 0.5)
          .slice(0, 3)
          .map(m => m.label);

        return {
          module: '🎤 Ear: Simultaneous Melodic Tone Over Harmony',
          category: 'ear',
          type: 'ear',
          prompt:
            'Listen to the underlying chord voicing while a prominent upper lead note rings on top, and identify the Scale Degree of the top melody voice:',
          subPrompt:
            'Polyphonic Voice-Separation Drill • Separate the highest lead voice from the lower harmonic accompaniment.',
          answer: target.label,
          options: [...distractors, target.label].sort(),
          explanation: `The prominent upper melody voice over the chord was ${target.label}.`,
          tonicMidi,
          tonicLabel: 'Tonic Center',
          earSequenceNotes
        };
      }

      // =========================================================================
      // 4. CLEAN-ROOM FUNCTIONAL EAR WORLD 4: TRIAD INVERSIONS & POCKET GRIP QUALITY
      // =========================================================================
      if (mod === 'ear-triad-inversion') {
        const picked =
          TRIAD_INVERSION_CATALOG[Math.floor(Math.random() * TRIAD_INVERSION_CATALOG.length)];
        const baseRoot = tonicMidi - 5; // Comfortable mid-neck pocket register

        // Strum the 3-voice pocket grip simultaneously, then arpeggiate bottom-to-top so inversion bass/top is audible
        const earSequenceNotes: { midi: number; delaySec: number; durationSec: number }[] = [];
        picked.intervals.forEach((semi, vIdx) => {
          earSequenceNotes.push({
            midi: baseRoot + semi,
            delaySec: vIdx * 0.02,
            durationSec: 0.75
          });
        });
        picked.intervals.forEach((semi, vIdx) => {
          earSequenceNotes.push({
            midi: baseRoot + semi,
            delaySec: 0.85 + vIdx * 0.26,
            durationSec: 0.45
          });
        });

        const distractors = TRIAD_INVERSION_CATALOG.filter(t => t.label !== picked.label)
          .sort(() => Math.random() - 0.5)
          .slice(0, 3)
          .map(t => t.label);

        return {
          module: '📐 Ear: Triad Inversions & Pocket Grip Quality',
          category: 'ear',
          type: 'ear',
          prompt:
            'Listen to this 3-string pedal steel pocket triad (strummed then arpeggiated from lowest bass string to highest) and identify its Quality & Inversion:',
          subPrompt:
            'Pocket Grip Inversion Drill • Listen for whether the Root (1), Third (3/b3), or Fifth (5) sits in the lowest bass voice.',
          answer: picked.label,
          options: [...distractors, picked.label].sort(),
          explanation: `That 3-string pocket voicing was ${picked.label}.`,
          tonicMidi: baseRoot,
          tonicLabel: 'Triad Root Reference',
          earSequenceNotes
        };
      }

      // =========================================================================
      // 5. MELODIC, HARMONIC & PEDAL-GLISS INTERVALS (SANITIZED)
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
          prompt: `Listen to this ${styleLabel} interval on the pedal steel and identify the exact interval distance:`,
          subPrompt:
            'Click "Replay Audio" to hear the interval again, or "Play Reference Tone" to audition the starting pitch.',
          answer: picked.name,
          options: [...distractors, picked.name].sort(),
          explanation: `${baseNote.getNameWithOctave()} → ${secondNote.getNameWithOctave()} is a ${picked.name} (${picked.semitones} semitones).`,
          tonicMidi: baseMidi,
          tonicLabel: 'Reference Tone',
          earSequenceNotes
        };
      }

      // =========================================================================
      // 6. EXTENDED CHORD QUALITY RECOGNITION (SANITIZED)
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
            module: '🎧 Ear: Extended Chord Quality Recognition',
            category: 'ear',
            type: 'ear',
            prompt: `Listen to this pedal steel voicing strummed on the ${currentNeck.toUpperCase()} neck and identify its chord quality by ear:`,
            subPrompt:
              'Click "Replay Audio" to hear the chord voicing again, or "Play Root Reference" to hear the chord root.',
            answer: ansLabel,
            options: [...distractors, ansLabel].sort(),
            explanation: `That voicing was ${chord.name} (${ansLabel}) at Fret ${g.fret} (${g.mechLabel}).`,
            strumNotesData: g.notesData,
            strumMask: g.strings,
            tonicMidi: rootMidi,
            tonicLabel: 'Root Reference'
          };
        }
      }

      // =========================================================================
      // 7. SCALE MODES & MELODIC DICTATION (SANITIZED)
      // =========================================================================
      if (mod === 'ear-scale-melody') {
        const pattern =
          MELODIC_PHRASE_PATTERNS[Math.floor(Math.random() * MELODIC_PHRASE_PATTERNS.length)];

        const earSequenceNotes = pattern.semitones.map((semi, idx) => ({
          midi: tonicMidi + semi,
          delaySec: idx * 0.42,
          durationSec: 0.45
        }));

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
          prompt:
            'After hearing the cadential key center, listen to this 4-note pedal steel melodic phrase and identify its Nashville Scale-Degree contour:',
          subPrompt:
            'Click "Replay Cadence" to re-establish the tonic key center before replaying the 4-note phrase.',
          answer: pattern.label,
          options: [...distractors, pattern.label].sort(),
          explanation: `In the Key of ${keyName}, those pitches followed the ${pattern.label} contour.`,
          tonicMidi,
          tonicLabel: 'Tonic Center',
          earSequenceNotes,
          staffSteps,
          staffClef: 'treble'
        };
      }

      // =========================================================================
      // 8. NASHVILLE CADENCE & PROGRESSION DICTATION (SANITIZED)
      // =========================================================================
      if (mod === 'ear-cadence') {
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
          .map(
            cSpec =>
              `${cSpec.deg} (${CHROMATIC_SHARP[(keyPc + cSpec.rel) % 12]}${
                cSpec.qual === 'm' ? 'm' : cSpec.qual === 'dom7' ? '7' : ''
              })`
          )
          .join(' → ');

        return {
          module: '🎹 Ear: Multi-Bar NNS Cadence & Turnaround ID',
          category: 'ear',
          type: 'ear',
          prompt:
            'Listen to this 4-chord pedal steel progression (starting on the 1 chord) and identify its Nashville Number cadence:',
          subPrompt: '4 functional chords strummed in sequence relative to the established tonic.',
          answer: cad.label,
          options: [...distractors, cad.label].sort(),
          explanation: `In the Key of ${keyName}, the progression was ${cad.label}: ${chordNamesList}.`,
          tonicMidi,
          tonicLabel: 'Tonic (1 Chord Root)',
          earProgressionChords
        };
      }

      // =========================================================================
      // 9. STANDARD STAFF TO PEDAL STEEL TAB SIGHT-READING (SANITIZED - NO PITCH LEAK)
      // =========================================================================
      if (mod === 'staff-sightread') {
        const targetStr = Math.floor(Math.random() * Math.min(8, psg.notes.length));
        const targetFretNum = [0, 3, 5, 7, 8, 10, 12][Math.floor(Math.random() * 7)];
        const usePedal = activeMechsPool.length > 0 && Math.random() > 0.45;
        const chosenMech = usePedal
          ? activeMechsPool[Math.floor(Math.random() * activeMechsPool.length)]
          : null;

        const tempPsg = psg.getCopy();
        tempPsg.applyActuatedState(chosenMech ? { [chosenMech]: true } : {});
        const cellD = tempPsg.getNoteAt(targetStr, targetFretNum);
        const targetNote = cellD.note!;
        const mechClean = chosenMech
          ? `+${chosenMech.replace('_Half', '½').replace('_Full', 'Full')}`
          : 'Open';
        // Strictly sanitized: do NOT include targetNote name in option text!
        const ansText = `String ${targetStr + 1} • Fret ${targetFretNum} (${mechClean})`;

        const staffSteps: TabStep[] = [
          {
            type: 'note',
            duration: 'h',
            chordLabel: '',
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

        const distractors: string[] = [];
        for (let i = 0; i < 10 && distractors.length < 3; i++) {
          const dStr = (targetStr + i + 1) % psg.notes.length;
          const dFret = (targetFretNum + (i % 3) * 2 + 1) % 13;
          const cand = `String ${dStr + 1} • Fret ${dFret} (${mechClean})`;
          if (cand !== ansText && !distractors.includes(cand)) {
            distractors.push(cand);
          }
        }

        return {
          module: '🎼 Standard Staff to Pedal Steel Tab',
          category: 'notation',
          type: 'staff-sightread',
          prompt: `Sight-read the engraved note on the Standard Staff below and select the matching ${currentNeck.toUpperCase()} Pedal Steel String & Fret position:`,
          subPrompt: 'Read the staff line/space and clef below to determine the concert pitch and its copedent location.',
          answer: ansText,
          options: [...distractors, ansText].sort(),
          explanation: `The engraved note is ${targetNote.getNameWithOctave()} (MIDI ${targetNote.num}), played on String ${targetStr + 1} at Fret ${targetFretNum} (${mechClean}).`,
          previewNote: targetNote,
          staffSteps,
          staffClef: 'grand'
        };
      }

      // =========================================================================
      // 10. HARMONIZED PAIRS & SCALE POCKET RECALL
      // =========================================================================
      if (mod === 'scale-pocket') {
        const e9Questions = [
          {
            q: 'On standard E9th, which two strings form the classic Major/Minor 3rds & 6ths harmonized scale track using the B Pedal and F Knee Lever (LKL)?',
            a: 'Strings 4 & 6 (Upper E and G# Dyad Track)',
            opts: [
              'Strings 4 & 6 (Upper E and G# Dyad Track)',
              'Strings 5 & 8 (Middle B and Lower E Track)',
              'Strings 3 & 5 (High G# and B Track)',
              'Strings 1 & 2 (Chromatic F# and D# Track)'
            ],
            exp: 'Strings 4 & 6 (E and G#) form the primary upper-register harmonized dyad track on E9th using B+C pedals and B+LKL (F lever).'
          },
          {
            q: 'On E9th, when playing harmonized scale dyads on Strings 5 & 8, engaging Pedal A + LKL (F Lever) produces what harmonic interval at the same fret?',
            a: 'A Major 3rd / Major 6th dyad (1st-inversion triad foundation)',
            opts: [
              'A Major 3rd / Major 6th dyad (1st-inversion triad foundation)',
              'A Tritone b5 dyad',
              'A Minor 2nd cluster',
              'An Open Octave'
            ],
            exp: 'Raising String 5 a whole step with Pedal A (B→C#) and raising String 8 a half step with LKL (E→F) creates a Major 3rd/6th dyad.'
          },
          {
            q: 'What defines a playable "5-Fret Scale Pocket" on the pedal steel guitar?',
            a: 'A 4–5 fret zone where all 7 diatonic scale degrees are playable using pedals/levers with minimal bar travel',
            opts: [
              'A 4–5 fret zone where all 7 diatonic scale degrees are playable using pedals/levers with minimal bar travel',
              'Playing a scale on a single string across 12 frets',
              'Tuning all 10 strings to the same pitch',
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
      // 11. NASHVILLE NUMBER & FUNCTIONAL HARMONY RECALL
      // =========================================================================
      if (mod === 'nns-harmony') {
        const keyRoot = ['C', 'G', 'D', 'A', 'E', 'F'][Math.floor(Math.random() * 6)];
        const kPc = Note.pitchClassFromName(keyRoot);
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
        const targetRoot = CHROMATIC_SHARP[(kPc + picked.semitones) % 12];
        const ans = `${targetRoot}${picked.suffix} — ${picked.role}`;
        const distractors = scenarios
          .filter(s => s.deg !== picked.deg)
          .sort(() => Math.random() - 0.5)
          .slice(0, 3)
          .map(s => `${CHROMATIC_SHARP[(kPc + s.semitones) % 12]}${s.suffix} — ${s.role}`);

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
      // 12. COPEDENT MECHANIC RECALL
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
          prompt: `On the ${currentNeck.toUpperCase()} neck (Open Fret 0), which mechanism ${dirWord} String ${targetStrIdx + 1} by ${delta > 0 ? '+' : ''}${delta} semitone${Math.abs(delta) > 1 ? 's' : ''}?`,
          answer: cleanMech,
          options,
          explanation: `${cleanMech} ${dirWord} String ${targetStrIdx + 1} (${openNote.getNameWithOctave()} → ${bentNote.getNameWithOctave()}).`,
          previewNote: bentNote,
          previewStartNote: openNote
        };
      }

      // =========================================================================
      // 13. CHORD GRIP ANATOMY (SANITIZED)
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
          const distractors = [
            'Root',
            'Major 3rd',
            'Minor 3rd',
            'Perfect 5th',
            'Major 6th',
            'Minor 7th',
            'Major 7th'
          ]
            .filter(n => n !== ansName)
            .sort(() => Math.random() - 0.5)
            .slice(0, 3);

          return {
            module: '🧩 Chord Grip & Voicing Anatomy',
            category: 'harmony',
            type: 'grip-diagram',
            prompt: `In this ${chord.name} grip at Fret ${g.fret} (${g.mechLabel}), what is the harmonic interval role of String ${targetS + 1} (marked '?')?`,
            grip: g,
            targetStringIdx: targetS,
            answer: ansName,
            options: [...distractors, ansName].sort(),
            explanation: `At Fret ${g.fret} (${g.mechLabel}), String ${targetS + 1} sounds ${
              g.notesData?.[targetS]?.note?.getNameWithOctave() || ''
            }, which is the ${ansName} (${roleCode}) of ${chord.name}.`,
            strumNotesData: g.notesData,
            strumMask: g.strings
          };
        }
      }

      // =========================================================================
      // 14. SAME-FRET PEDAL PIVOTS
      // =========================================================================
      if (mod === 'pedal-pivot') {
        const pivotFret = [3, 5, 7, 8, 10][Math.floor(Math.random() * 5)];
        const combos = (psg.allMechanisms || [])
          .filter(
            m => m.startsWith('P') || ['A', 'B', 'C', 'LKL', 'LKR', 'RKL', 'RKR'].includes(m)
          )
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
      // 15 & 16. FRETBOARD NOTE RADAR & STRING TARGET FINDER (SANITIZED)
      // =========================================================================
      const useMech =
        (mode === 'levels' && level >= 2) || (mode !== 'levels' && Math.random() > 0.45);
      const chosenMech =
        useMech && activeMechsPool.length
          ? activeMechsPool[Math.floor(Math.random() * activeMechsPool.length)]
          : null;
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
          prompt: `Click the fret along String ${sIdx + 1} ${mechText} that produces pitch class ${targetName}:`,
          targetStringIdx: sIdx,
          targetNoteName: targetName,
          mechKey: chosenMech,
          answer: `Fret ${targetFret}`,
          explanation: `On String ${sIdx + 1} ${mechText}, ${targetName} is located at Fret ${targetFret}.`,
          previewNote: targetCell.note!
        };
      }

      return {
        module: '📍 Fretboard Note Radar',
        category: 'fretboard',
        type: 'chromatic-pad',
        prompt: `Identify the concert pitch class on String ${sIdx + 1} at Fret ${fret} ${mechText}:`,
        targetStringIdx: sIdx,
        targetFret: fret,
        mechKey: chosenMech,
        answer: ansNote,
        explanation: `String ${sIdx + 1} at Fret ${fret} ${mechText} sounds ${cellD.note!.getNameWithOctave()}.`,
        previewNote: cellD.note!,
        previewStartNote: cellD.openFretNote!
      };
    },
    [mode, earWorld, level, fretRange, selectedMods, psg, currentNeck, earTonicKey]
  );

  const handleStartSession = () => {
    soundEngine.stopAllVoices();
    setIsPlaying16BarNns(false);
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
      soundEngine.scheduleTimeout(() => {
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
    soundEngine.stopAllVoices();
    setSessionActive(false);
    const elapsedMin = mode === 'timetrial' ? blitzSec / 60 : Math.max(0.25, attempted * 0.12);
    const qpm = score / elapsedMin;
    const acc = attempted > 0 ? Math.round((score / attempted) * 100) : 0;
    const modeLabel =
      mode === 'timetrial'
        ? `Blitz ${blitzSec}s`
        : mode === 'ear_academy'
        ? `Functional Ear World ${earWorld}`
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
          <span className="text-emerald-400 font-bold">
            CLEAN-ROOM FUNCTIONAL EAR TRAINER &amp; PEDAGOGICAL ACADEMY
          </span>{' '}
          — Cadential Priming • Scale Degrees • NNS Harmony • Lead Voice Separation • Triad Inversions
        </div>
        <ModuleLayoutToolbar
          onExpandAll={layout.expandAll}
          onCollapseAll={layout.collapseAll}
          onResetLayout={layout.resetLayout}
        />
      </div>

      {layout.order.map((sectionId, idx) => {
        // =====================================================================
        // MODULE 1: INTERACTIVE TRAINER & FUNCTIONAL EAR TRAINING ARENA
        // =====================================================================
        if (sectionId === 'trainer_arena') {
          return (
            <ModularSection
              key={sectionId}
              id={sectionId}
              title="Clean-Room Functional Ear Trainer & Pedagogical Quiz Arena"
              badge={`${TRAINER_MODULES_META.length} Modules • 5 Functional Ear Worlds`}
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
                      Clean-Room Functional Ear Trainer &amp; Pedal Steel Academy
                    </h2>
                    <p className="text-xs text-slate-400">
                      Cadential Priming (I–IV–V–I) • Scale Degrees Relative to Tonic • NNS Functional Progressions • Melodic Lead Over Chords • Triad Inversions.
                    </p>
                  </div>
                  <div className="inline-flex flex-wrap rounded-sm bg-slate-950 p-0.5 border border-slate-700 text-xs font-mono">
                    <button
                      type="button"
                      data-testid="trainer-mode-ear-academy"
                      onClick={() => {
                        setMode('ear_academy');
                        setSessionActive(false);
                      }}
                      className={`px-3 py-1 rounded-sm font-bold cursor-pointer ${
                        mode === 'ear_academy'
                          ? 'bg-emerald-600 text-white shadow'
                          : 'text-emerald-300 hover:text-white'
                      }`}
                    >
                      🎧 FUNCTIONAL EAR ACADEMY
                    </button>
                    <button
                      type="button"
                      data-testid="trainer-mode-levels"
                      onClick={() => {
                        setMode('levels');
                        setSessionActive(false);
                      }}
                      className={`px-3 py-1 rounded-sm font-bold cursor-pointer ${
                        mode === 'levels'
                          ? 'bg-sky-600 text-white shadow'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      PROGRESSIVE TIERS
                    </button>
                    <button
                      type="button"
                      data-testid="trainer-mode-custom"
                      onClick={() => {
                        setMode('custom');
                        setSessionActive(false);
                      }}
                      className={`px-3 py-1 rounded-sm font-bold cursor-pointer ${
                        mode === 'custom'
                          ? 'bg-sky-600 text-white shadow'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      CUSTOM DRILLS ({TRAINER_MODULES_META.length})
                    </button>
                    <button
                      type="button"
                      data-testid="trainer-mode-timetrial"
                      onClick={() => {
                        setMode('timetrial');
                        setSessionActive(false);
                      }}
                      className={`px-3 py-1 rounded-sm font-bold cursor-pointer ${
                        mode === 'timetrial'
                          ? 'bg-amber-500 text-slate-950 shadow'
                          : 'text-amber-300 hover:text-white'
                      }`}
                    >
                      ⏱️ TIME TRIAL BLITZ
                    </button>
                  </div>
                </div>

                {/* 16-Bar Nashville Number System (NNS) Progression Continuity & Polyphony Player */}
                <div
                  data-testid="nns-16bar-progression-panel"
                  className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5 font-mono"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-extrabold text-amber-400 uppercase">
                        🎸 16-Bar Nashville Number System (NNS) Harmonic Progression Continuity Studio
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Audition a full 16-bar voice-led NNS progression in Key of {earTonicKey} with voice-stealing polyphony management (Max {soundEngine.getMaxPolyphony()} voices).
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <select
                        aria-label="Ear Training Tonic Key"
                        data-testid="ear-tonic-key-select"
                        value={earTonicKey}
                        onChange={e => setEarTonicKey(e.target.value)}
                        className="px-2 py-1 rounded bg-slate-900 border border-slate-700 text-xs font-bold text-amber-300"
                      >
                        {['C', 'G', 'D', 'A', 'E', 'F', 'Bb', 'Eb'].map(k => (
                          <option key={k} value={k}>
                            Key Center: {k}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        data-testid="play-cadence-anchor-btn"
                        onClick={() =>
                          playCadentialAnchorOnly(60 + Note.pitchClassFromName(earTonicKey))
                        }
                        className="px-3 py-1.5 rounded-lg bg-sky-600/30 hover:bg-sky-600/50 border border-sky-400/50 text-xs font-bold text-sky-200 cursor-pointer"
                      >
                        🎹 Play I–IV–V–I Cadence
                      </button>
                      <button
                        type="button"
                        data-testid="play-16bar-nns-btn"
                        onClick={handlePlay16BarNnsProgression}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold text-white shadow cursor-pointer ${
                          isPlaying16BarNns
                            ? 'bg-rose-600 hover:bg-rose-500'
                            : 'bg-emerald-600 hover:bg-emerald-500'
                        }`}
                      >
                        {isPlaying16BarNns
                          ? `■ Stop 16-Bar NNS (Bar ${active16BarIndex + 1}/16)`
                          : '▶ Play 16-Bar NNS Progression'}
                      </button>
                    </div>
                  </div>

                  {/* 16-Bar Visual Grid */}
                  <div className="grid grid-cols-4 sm:grid-cols-8 lg:grid-cols-16 gap-1 pt-1">
                    {NNS_16_BAR_STUDIO_PROGRESSION.map((bItem, bIdx) => {
                      const isCurrent = active16BarIndex === bIdx;
                      return (
                        <div
                          key={bItem.bar}
                          data-testid={`nns-16bar-cell-${bItem.bar}`}
                          className={`p-1.5 rounded border text-center transition-colors ${
                            isCurrent
                              ? 'bg-emerald-600 border-emerald-300 text-white shadow'
                              : bIdx < completed16BarCount
                              ? 'bg-slate-900 border-emerald-500/40 text-emerald-300'
                              : 'bg-slate-900/60 border-slate-800 text-slate-300'
                          }`}
                          title={`Bar ${bItem.bar}: NNS ${bItem.degree} (${bItem.roleLabel})`}
                        >
                          <div className="text-[9px] text-slate-400">B{bItem.bar}</div>
                          <div className="text-xs font-extrabold">{bItem.degree}</div>
                        </div>
                      );
                    })}
                  </div>

                  {completed16BarCount > 0 && (
                    <div
                      data-testid="nns-16bar-status"
                      className="text-[11px] text-emerald-300 font-bold flex items-center justify-between flex-wrap gap-2"
                    >
                      <span>
                        ✓ {isPlaying16BarNns ? 'Rendering' : 'Completed'} {completed16BarCount} / 16 NNS Bars in Key of {earTonicKey} (Zero Engine Overloads)
                      </span>
                      <span className="text-sky-300">
                        Peak Polyphony Voices: {peakActiveVoices} / {soundEngine.getMaxPolyphony()} max
                      </span>
                    </div>
                  )}
                </div>

                {!sessionActive ? (
                  /* Configuration Setup */
                  <div className="space-y-4">
                    {mode === 'ear_academy' && (
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-bold uppercase tracking-wider text-emerald-400 font-mono">
                            Select Clean-Room Functional Ear Training World:
                          </span>
                          <div className="flex items-center gap-4 flex-wrap font-mono">
                            <label className="inline-flex items-center gap-1.5 text-amber-300 cursor-pointer">
                              <input
                                type="checkbox"
                                data-testid="toggle-cadential-priming"
                                checked={cadentialPrimingEnabled}
                                onChange={e => setCadentialPrimingEnabled(e.target.checked)}
                                className="rounded text-amber-500"
                              />
                              <span>Cadential Priming (Play I–IV–V–I Anchor First)</span>
                            </label>
                            <label className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={autoPlayEarAudio}
                                onChange={e => setAutoPlayEarAudio(e.target.checked)}
                                className="rounded text-emerald-500"
                              />
                              <span>Auto-Play Audio on Question Load</span>
                            </label>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-2.5">
                          {[
                            {
                              w: 1,
                              tag: 'World 1 • Scale Degrees',
                              title: 'Tonic-Anchored Degrees (1–7)',
                              desc: 'Hear the I–IV–V–I cadence, then identify single notes by scale degree relative to the tonic',
                              color: 'border-emerald-500'
                            },
                            {
                              w: 2,
                              tag: 'World 2 • NNS Harmony',
                              title: 'Functional NNS Progressions',
                              desc: 'Distinguish IV vs V vs vi, borrowed minor plagal (4-), and ii–V–I harmonic movements',
                              color: 'border-sky-500'
                            },
                            {
                              w: 3,
                              tag: 'World 3 • Lead Over Chords',
                              title: 'Melodic Tone Over Harmony',
                              desc: 'Separate and identify the prominent upper melody degree sounding simultaneously over chords',
                              color: 'border-amber-500'
                            },
                            {
                              w: 4,
                              tag: 'World 4 • Pocket Inversions',
                              title: 'Triad Inversions (Root/1st/2nd)',
                              desc: 'Identify Root Position, 1st Inversion, and 2nd Inversion Major & Minor pocket grips',
                              color: 'border-purple-500'
                            },
                            {
                              w: 5,
                              tag: 'World 5 • Conservatory Mix',
                              title: 'Complete Functional Mastery',
                              desc: 'Combined rotation of Scale Degrees, NNS Harmony, Lead Over Chords, Inversions & Intervals',
                              color: 'border-rose-500'
                            }
                          ].map(item => (
                            <button
                              key={item.w}
                              type="button"
                              data-testid={`ear-world-btn-${item.w}`}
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
                            title: 'Open Neck & Scale Degrees',
                            desc: 'Frets 0–12 • Note Radar, String Target Finder & Functional Scale Degree ID',
                            color: 'border-sky-500'
                          },
                          {
                            lvl: 2,
                            tag: 'Level 2 • Changer & Inversions',
                            title: 'Pedals, Pockets & Inversions',
                            desc: 'Copedent Changer Mechanics, Harmonized String Pairs & Triad Inversion Ear ID',
                            color: 'border-emerald-500'
                          },
                          {
                            lvl: 3,
                            tag: 'Level 3 • Harmony & Staff',
                            title: 'Grips, NNS & Staff Reading',
                            desc: 'Grip Lab Voicing Anatomy, NNS Functional Drills & Standard Staff Sight-Reading',
                            color: 'border-amber-500'
                          },
                          {
                            lvl: 4,
                            tag: 'Level 4 • Studio Master',
                            title: 'Pivots, Lead Over Chords & NNS',
                            desc: 'Same-Fret Pedal Pivots, Simultaneous Melody Over Chords & NNS Cadence Ear ID',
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
                            Select Custom Pedagogical &amp; Functional Ear Modules ({selectedMods.length} of {TRAINER_MODULES_META.length} active):
                          </span>
                          <div className="flex flex-wrap gap-2 font-mono">
                            <button
                              type="button"
                              onClick={() => setSelectedMods(ALL_MODULE_IDS)}
                              className="px-2 py-0.5 rounded bg-slate-800 text-sky-400 hover:text-white font-semibold cursor-pointer"
                            >
                              Select All ({TRAINER_MODULES_META.length})
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedMods(
                                  TRAINER_MODULES_META.filter(m => m.category === 'ear').map(m => m.id)
                                )
                              }
                              className="px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 hover:text-white font-semibold cursor-pointer"
                            >
                              Only Ear Training (8)
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedMods(
                                  TRAINER_MODULES_META.filter(m => m.category !== 'ear').map(m => m.id)
                                )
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
                                    if (e.target.checked)
                                      setSelectedMods([...selectedMods, modItem.id]);
                                    else
                                      setSelectedMods(selectedMods.filter(m => m !== modItem.id));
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
                                  <div className="text-[11px] text-slate-400 mt-0.5">
                                    {modItem.desc}
                                  </div>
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
                                  blitzSec === s
                                    ? 'bg-amber-500 text-slate-950'
                                    : 'bg-slate-800 text-slate-300'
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
                                setQuestionCount(
                                  Math.max(5, Math.min(50, parseInt(e.target.value, 10) || 10))
                                )
                              }
                              className="w-16 p-1.5 rounded bg-slate-800 border border-slate-700 text-center font-mono text-white"
                            />
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        data-testid="launch-training-session-btn"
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
                      <div
                        data-testid="active-quiz-card"
                        className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              data-testid="quiz-module-badge"
                              className="px-2.5 py-0.5 rounded bg-sky-950 border border-sky-700 text-sky-300 font-bold"
                            >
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
                            <div
                              data-testid="quiz-question-prompt"
                              className="text-sm sm:text-base font-bold text-white"
                            >
                              {currentQ.prompt}
                            </div>
                            {currentQ.subPrompt && (
                              <div
                                data-testid="quiz-question-subprompt"
                                className="text-xs text-slate-400 font-mono"
                              >
                                {currentQ.subPrompt}
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0 flex-wrap">
                            {currentQ.tonicMidi && (
                              <>
                                <button
                                  type="button"
                                  data-testid="replay-cadence-btn"
                                  onClick={() => playCadentialAnchorOnly(currentQ.tonicMidi!)}
                                  className="px-3 py-1.5 rounded-lg bg-sky-600/30 hover:bg-sky-600/50 border border-sky-400/50 text-xs font-bold text-sky-200 font-mono cursor-pointer"
                                  title="Replay the key-establishing I–IV–V–I cadential anchor"
                                >
                                  🎹 Replay Cadence (I–IV–V–I)
                                </button>
                                <button
                                  type="button"
                                  data-testid="play-tonic-reference-btn"
                                  onClick={() => {
                                    soundEngine.init();
                                    soundEngine.playNote(new Note(currentQ.tonicMidi!), {
                                      duration: 0.85
                                    });
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-amber-600/30 hover:bg-amber-600/50 border border-amber-500/50 text-xs font-bold text-amber-200 font-mono cursor-pointer"
                                >
                                  🔔 Play {currentQ.tonicLabel || 'Tonic'}
                                </button>
                              </>
                            )}
                            {(currentQ.type === 'ear' ||
                              currentQ.strumNotesData ||
                              currentQ.earSequenceNotes ||
                              currentQ.earProgressionChords ||
                              currentQ.previewNote) && (
                              <button
                                type="button"
                                data-testid="replay-question-audio-btn"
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
                                beats={
                                  convertTabStepsToEngravedBeats(
                                    currentQ.staffSteps,
                                    psg.notes.length
                                  ).beats
                                }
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
                            {currentQ.grip.strings.map((role, sIdxItem) => {
                              const isTarget = sIdxItem === currentQ.targetStringIdx;
                              return (
                                <div
                                  key={sIdxItem}
                                  className="flex items-center justify-between px-2.5 py-1 rounded bg-slate-900 border border-slate-800/80 text-xs font-mono"
                                >
                                  <span className="text-slate-300 font-bold">
                                    String {sIdxItem + 1}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded font-bold ${
                                      isTarget
                                        ? 'bg-amber-400 text-slate-950'
                                        : role
                                        ? 'text-sky-300'
                                        : 'text-slate-600'
                                    }`}
                                  >
                                    {isTarget
                                      ? '? (Identify Role)'
                                      : role
                                      ? 'Active Chord Voice'
                                      : 'Muted'}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {/* Feedback Banner */}
                        {answeredCurrent && lastFeedback && (
                          <div
                            data-testid="quiz-feedback-banner"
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
                              <div className="mt-0.5 text-slate-200">
                                {lastFeedback.explanation}
                              </div>
                            </div>
                            <button
                              type="button"
                              data-testid="next-question-btn"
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
                            CHROMATIC_SHARP.map((sName, cIdx) => (
                              <button
                                key={sName}
                                type="button"
                                data-testid={`quiz-option-${sName}`}
                                onClick={() =>
                                  handleAnswer(sName === currentQ.answer, sName, currentQ)
                                }
                                className="p-2.5 rounded-xl bg-slate-800 hover:bg-sky-600 text-xs font-bold text-white font-mono transition-colors cursor-pointer"
                              >
                                {sName.includes('#') ? `${sName} / ${CHROMATIC_FLAT[cIdx]}` : sName}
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
                                  const cell = tempPsg.getNoteAt(
                                    currentQ.targetStringIdx || 0,
                                    f
                                  );
                                  const nName = cell.note!.getName();
                                  const isAns = nName === currentQ.targetNoteName;
                                  return (
                                    <button
                                      key={f}
                                      type="button"
                                      data-testid={`quiz-fret-btn-${f}`}
                                      onClick={() => handleAnswer(isAns, `Fret ${f}`, currentQ)}
                                      className="p-2 rounded-lg bg-slate-800 hover:bg-sky-600 text-center font-mono text-xs font-bold text-white cursor-pointer"
                                    >
                                      F{f}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          ) : (
                            currentQ.options?.map((opt, optIdx) => (
                              <button
                                key={opt}
                                type="button"
                                data-testid={`quiz-option-${optIdx}`}
                                onClick={() =>
                                  handleAnswer(opt === currentQ.answer, opt, currentQ)
                                }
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
              title="Pedagogical Cross-App Mastery Matrix & Functional Scale-Degree Reference"
              badge={`${TRAINER_MODULES_META.length} Modules Audited Across All Workstation Modes`}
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
                      Interactive Functional Scale-Degree &amp; Interval Audition Sandbox
                    </h3>
                    <p className="text-[11px] text-slate-400">
                      Click any scale degree below to hear the establishing tonic followed by that degree in Key of {earTonicKey}.
                    </p>
                  </div>
                </div>

                {/* Interactive Scale-Degree Audition Strip */}
                <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-1.5">
                  {FUNCTIONAL_SCALE_DEGREES.map(deg => {
                    const baseTonic = 60 + Note.pitchClassFromName(earTonicKey);
                    return (
                      <button
                        key={deg.degree}
                        type="button"
                        onClick={() => {
                          soundEngine.init();
                          soundEngine.stopAllVoices();
                          soundEngine.playNote(new Note(baseTonic), { duration: 0.42 });
                          soundEngine.playNote(new Note(baseTonic + deg.semitones), {
                            delay: 0.46,
                            duration: 0.65
                          });
                        }}
                        title={`Audition ${deg.label} in Key of ${earTonicKey}`}
                        className="p-2 rounded-lg bg-slate-950 hover:bg-emerald-950/50 border border-slate-800 hover:border-emerald-500/50 text-center transition-colors cursor-pointer"
                      >
                        <div className="text-xs font-extrabold text-emerald-300 font-mono">
                          Deg {deg.degree}
                        </div>
                        <div className="text-[9px] text-slate-400 font-mono">
                          +{deg.semitones}st
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* 16-Module Pedagogical Progress Grid */}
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
                          data-testid={`practice-module-${m.id}`}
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
                  <div className="text-base font-extrabold text-amber-400 font-mono">
                    {bestScore}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Best QPM</div>
                  <div className="text-base font-extrabold text-sky-400 font-mono">
                    {bestQpm.toFixed(1)}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-[10px] font-bold uppercase text-slate-400">Best Streak</div>
                  <div className="text-base font-extrabold text-emerald-400 font-mono">
                    {bestHistoricalStreak}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-400 font-mono">
                  Recent Session Runs
                </span>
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
                  scoreboard.map((entry, sIdx) => (
                    <div
                      key={sIdx}
                      className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-between"
                    >
                      <div>
                        <span className="font-extrabold text-amber-400 mr-1.5">#{sIdx + 1}</span>
                        <strong className="text-white">{entry.neck.toUpperCase()}</strong>
                        <span className="text-[11px] text-slate-400 ml-1.5">
                          ({entry.modeLabel})
                        </span>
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
