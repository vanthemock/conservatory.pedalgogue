// ============================================================================
// PEDALGOGUE CONSERVATORY — UNIFIED COURSE DEEP-LINK ROUTER & VOICING BRIDGE
// Maps every single M.M. course (THEO 101–699 & AURL 101–401) to:
//   1. Exact sandbox view + sub-tab + inline sandbox kind
//   2. Course-authentic 4-voice chord/scale realization in activeKey
// ============================================================================

import { MmCourseId } from '../theory/mmDegreeCurriculumGraph';
import { SatbVoiceId } from '../theory/satbScoreModel';
import {
  getKeySignature,
  NATURAL_PC,
  SpelledPitch,
  spellMidiInKey
} from '../theory/spelledPitch';

export type FormLabSubMode =
  | 'reduction'
  | 'form'
  | 'tier2_chromatic_jazz'
  | 'tier3_post_tonal'
  | 'tier3b_schenker_orch'
  | 'tier4_graduate';

export type EarLabSubTab =
  | 'tier0_foundations'
  | 'tension'
  | 'dictation'
  | 'dual_voice'
  | 'sight_reading'
  | 'listening_afar';

export type Tier0SandboxKind =
  | 'acoustics_tonebar'
  | 'enharmonic_grammar'
  | 'modal_gravity'
  | 'intervals_low_limit'
  | 'meter_gestalt'
  | 'coker_color_drone'
  | 'triad_seventh_morphology'
  | 'mehegan_sixty_chords'
  | 'bergonzi_visualization'
  | 'mehegan_ear'
  | 'book_closed_roots'
  | 'listening_afar';

export type Tier1SandboxKind =
  | 'diatonic_phrase_cadence'
  | 'satb_suspension_partimento'
  | 'species_counterpoint_lab'
  | 'invertible_fugue_composer'
  | 'jazz_chord_scale_guide'
  | 'barry_harris_psg_c6'
  | 'coker_four_cycle_engine';

export type Tier2SandboxKind =
  | 'chromatic_regions_pivot'
  | 'caplin_belkin_form_studio'
  | 'modal_polychord_lab'
  | 'dobbins_horn_arranger'
  | 'symmetrical_ear_polymeter';

export type ClassroomSandboxKind = Tier0SandboxKind | Tier1SandboxKind | Tier2SandboxKind;

export interface CourseSandboxRoute {
  courseId: MmCourseId;
  sandboxView: 'course_classroom' | 'satb_studio' | 'form_lab' | 'ear_lab' | 'degree';
  formSubMode?: FormLabSubMode;
  earSubTab?: EarLabSubTab;
  tier0SandboxKind?: Tier0SandboxKind;
  scrollToCapstone?: boolean;
  launchLabel: string;
}

const COURSE_SANDBOX_ROUTES: Record<MmCourseId, Omit<CourseSandboxRoute, 'courseId'>> = {
  // Tier 0
  THEO_101: {
    sandboxView: 'course_classroom',
    tier0SandboxKind: 'acoustics_tonebar',
    launchLabel: 'Open Acoustics, Grammar & Meter Sandbox'
  },
  AURL_101: {
    sandboxView: 'course_classroom',
    tier0SandboxKind: 'mehegan_ear',
    earSubTab: 'tier0_foundations',
    launchLabel: 'Open Tonic-First Ear & Afar Sandbox'
  },

  // Tier 1
  THEO_201: {
    sandboxView: 'satb_studio',
    launchLabel: 'Launch Diatonic Voice-Leading & Figured Bass Studio'
  },
  THEO_202: {
    sandboxView: 'satb_studio',
    launchLabel: 'Launch Species Counterpoint & 3-Voice Fugue Studio'
  },
  THEO_203: {
    sandboxView: 'course_classroom',
    launchLabel: 'Open Jazz Functional & Barry Harris 6th-Diminished PSG Lab'
  },
  AURL_201: {
    sandboxView: 'ear_lab',
    earSubTab: 'dual_voice',
    launchLabel: 'Launch Keyboard Partimento & Figured-Bass Ear Lab'
  },
  AURL_202: {
    sandboxView: 'ear_lab',
    earSubTab: 'tension',
    launchLabel: 'Launch Coker 4-Cycle Pattern Engine (♩=120)'
  },

  // Tier 2
  THEO_301: {
    sandboxView: 'form_lab',
    formSubMode: 'tier2_chromatic_jazz',
    launchLabel: 'Launch Augmented 6ths & Schoenberg Regions Lab'
  },
  THEO_302: {
    sandboxView: 'form_lab',
    formSubMode: 'tier2_chromatic_jazz',
    launchLabel: 'Launch Caplin Syntax & Belkin Intensity Lab'
  },
  THEO_303: {
    sandboxView: 'form_lab',
    formSubMode: 'tier2_chromatic_jazz',
    launchLabel: 'Launch Modal Gravity, Slonimsky & Dobbins 5-Horn Lab'
  },
  THEO_304: {
    sandboxView: 'course_classroom',
    launchLabel: 'Open Rock Loops, NNS Charting & Western Swing Steel Lab'
  },
  AURL_301: {
    sandboxView: 'ear_lab',
    earSubTab: 'sight_reading',
    launchLabel: 'Launch Ephemeral 2-Take Sight-Reading Lab'
  },
  AURL_302: {
    sandboxView: 'form_lab',
    formSubMode: 'tier2_chromatic_jazz',
    launchLabel: 'Launch Drop-In Mute Blackout & Vol. 4 Lab'
  },

  // Tier 3
  THEO_401: {
    sandboxView: 'form_lab',
    formSubMode: 'tier3_post_tonal',
    launchLabel: 'Launch Forte 224 Clock, 12×12 Matrix & Messiaen Lab'
  },
  THEO_402: {
    sandboxView: 'form_lab',
    formSubMode: 'tier3b_schenker_orch',
    launchLabel: 'Launch Schenkerian 3-Layer Schichten Grapher'
  },
  THEO_403: {
    sandboxView: 'form_lab',
    formSubMode: 'tier3b_schenker_orch',
    launchLabel: 'Launch Adler Orchestration & Klangfarbenmelodie Lab'
  },
  THEO_404: {
    sandboxView: 'course_classroom',
    launchLabel: 'Open Acoustics, Electronic Synthesis & Adaptive Game Audio'
  },
  AURL_401: {
    sandboxView: 'form_lab',
    formSubMode: 'tier3b_schenker_orch',
    launchLabel: 'Launch C1/C3/C4 C-Clef Score Reading & Atonal Ear'
  },

  // Tier 4 Graduate Core & Capstone
  THEO_601: {
    sandboxView: 'form_lab',
    formSubMode: 'tier4_graduate',
    launchLabel: 'Launch Advanced Schenkerian & Caplin Comparison Studio'
  },
  THEO_602: {
    sandboxView: 'form_lab',
    formSubMode: 'tier4_graduate',
    launchLabel: 'Launch GTTM Generative Trees & Auditory Cognition Lab'
  },
  THEO_603: {
    sandboxView: 'form_lab',
    formSubMode: 'tier4_graduate',
    launchLabel: 'Launch Neo-Riemannian PLR Tonnetz & Spectral 24-TET Lab'
  },
  THEO_604: {
    sandboxView: 'form_lab',
    formSubMode: 'tier4_graduate',
    launchLabel: 'Launch Free Play, Raga/Tala & Gamelan Cross-Cultural Lab'
  },
  THEO_605: {
    sandboxView: 'form_lab',
    formSubMode: 'tier4_graduate',
    launchLabel: 'Launch Comparative Analytical Lenses Seminar'
  },
  THEO_610: {
    sandboxView: 'form_lab',
    formSubMode: 'tier4_graduate',
    launchLabel: 'Launch Custom Conservatory Pedagogy Authoring'
  },
  THEO_690: {
    sandboxView: 'degree',
    scrollToCapstone: true,
    launchLabel: 'Sit 4-Part Graduate Comprehensive Exam'
  },
  THEO_699: {
    sandboxView: 'degree',
    scrollToCapstone: true,
    launchLabel: 'Open M.M. Thesis Monograph Compiler'
  }
};

export function resolveCourseSandboxRoute(courseId: MmCourseId): CourseSandboxRoute {
  const meta = COURSE_SANDBOX_ROUTES[courseId] || COURSE_SANDBOX_ROUTES.THEO_101;
  return {
    courseId,
    ...meta
  };
}

/**
 * Returns distinct, course-authentic SATB chord intervals (relative to tonic) so clicking
 * Live Steel Dock / Steel Bridge on any course projects THAT course's exact harmony.
 */
const COURSE_VOICING_OFFSETS: Record<
  MmCourseId,
  { offsets: [number, number, number, number]; mode?: 'major' | 'minor' }
> = {
  THEO_101: { offsets: [-12, -5, 0, 4] },         // Pure resonant Major Triad (5:4 M3 on top)
  AURL_101: { offsets: [-12, -5, 4, 11] },        // Tonic Maj7 guide-tone span
  THEO_201: { offsets: [-12, -5, 0, 4] },         // Diatonic I6 / Tonic-Dominant chorale frame
  THEO_202: { offsets: [-12, 0, 3, 7], mode: 'minor' }, // C minor fugue subject head
  THEO_203: { offsets: [-12, -5, 4, 9] },         // Barry Harris Tonic 6th (1-5-3-6) for E9/C6 PSG
  AURL_201: { offsets: [-7, -3, 0, 4] },          // I6 Galant bass departure
  AURL_202: { offsets: [-10, 0, 3, 7] },          // ii7 cycle cell
  THEO_301: { offsets: [-16, -9, 0, 6] },         // German Augmented 6th (b6 - 1 - b3 - #4)
  THEO_302: { offsets: [-12, -8, 0, 7] },         // Classical Period Tonic I
  THEO_303: { offsets: [-12, 2, 6, 9] },          // Lydian polychord I | II (9, #11, 13)
  THEO_304: { offsets: [-12, -2, 2, 9] },         // Mixolydian Rock/Western Swing 6/9 (1-b7-9-13)
  AURL_301: { offsets: [-11, -7, 1, 5] },         // Neapolitan remote shift bII
  AURL_302: { offsets: [-12, -8, -2, 4] },        // Dominant 7th Blues shell
  THEO_401: { offsets: [-12, -8, -4, 1] },        // Forte 4-19 (0148) Aug-Maj tetrachord
  THEO_402: { offsets: [-12, -5, 0, 4] },         // Ursatz ^3-^2-^1 Kopfton
  THEO_403: { offsets: [-12, -5, 4, 14] },        // Open Adler horn+string stratification
  THEO_404: { offsets: [-12, -5, 0, 19] },        // Pure spectral overtone 1-5-8-12 harmonic stack
  AURL_401: { offsets: [-12, -6, 1, 7] },         // 4-9 quartal / tritone cell
  THEO_601: { offsets: [-12, -5, 0, 4] },         // Schenker Ursatz ^3-^2-^1 Kopfton frame
  THEO_602: { offsets: [-12, -5, 4, 11] },        // GTTM prolongational head Maj7
  THEO_603: { offsets: [-16, -8, -4, 0] },        // Neo-Riemannian bVI (PL hexatonic pole)
  THEO_604: { offsets: [-12, -5, 4, 6] },         // Raga Yaman (Kalyan) #4 Lydian drone frame
  THEO_605: { offsets: [-16, -9, 0, 6] },         // Multi-lens Ger+6 focus chord
  THEO_610: { offsets: [-12, -5, 4, 9] },         // Pedagogy demonstration 6/9
  THEO_690: { offsets: [-12, -5, 4, 11] },        // Comprehensive synthesis Maj7
  THEO_699: { offsets: [-12, -5, 4, 14] }         // Thesis defense Maj9 resolution
};

export function getCourseDemoVoices(
  courseId: MmCourseId,
  activeKey: string
): Partial<Record<SatbVoiceId, SpelledPitch | null>> {
  const spec = COURSE_VOICING_OFFSETS[courseId] || COURSE_VOICING_OFFSETS.THEO_101;
  const ks = getKeySignature(activeKey || 'C', spec.mode || 'major');
  const pc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
  const tonicMidi = 60 + pc;

  return {
    B: spellMidiInKey(tonicMidi + spec.offsets[0], ks),
    T: spellMidiInKey(tonicMidi + spec.offsets[1], ks),
    A: spellMidiInKey(tonicMidi + spec.offsets[2], ks),
    S: spellMidiInKey(tonicMidi + spec.offsets[3], ks)
  };
}
