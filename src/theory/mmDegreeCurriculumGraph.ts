// ============================================================================
// PEDALGOGUE CONSERVATORY — 149-CREDIT M.M. DEGREE CURRICULUM GRAPH (v2 CANON)
// Complete 5-Tier (THEO 101–699 & AURL 101–401, 26 Courses) Dependency DAG +
// Competency Capstone Gates + Interactive Tier Test-Out Engine
// ============================================================================

import type { LibrarySourceId } from './guidedReadingLibrary';

export type MmTierId = 0 | 1 | 2 | 3 | 4;

export type MmCourseId =
  // Tier 0 (15 cr)
  | 'THEO_101'
  | 'AURL_101'
  // Tier 1 (30 cr)
  | 'THEO_201'
  | 'THEO_202'
  | 'THEO_203'
  | 'AURL_201'
  | 'AURL_202'
  // Tier 2 (34 cr)
  | 'THEO_301'
  | 'THEO_302'
  | 'THEO_303'
  | 'THEO_304'
  | 'AURL_301'
  | 'AURL_302'
  // Tier 3 (34 cr)
  | 'THEO_401'
  | 'THEO_402'
  | 'THEO_403'
  | 'THEO_404'
  | 'AURL_401'
  // Tier 4 (36 cr)
  | 'THEO_601'
  | 'THEO_602'
  | 'THEO_603'
  | 'THEO_604'
  | 'THEO_605'
  | 'THEO_610'
  | 'THEO_690'
  | 'THEO_699';

export type MmDestinationTab =
  | 'today'
  | 'degree'
  | 'course_classroom'
  | 'satb_studio'
  | 'form_lab'
  | 'ear_lab';

export interface MmCourseSpec {
  id: MmCourseId;
  code: string;
  title: string;
  tier: MmTierId;
  credits: number;
  track: 'theory' | 'aural' | 'capstone';
  prerequisites: MmCourseId[];
  primaryTexts: string[];
  guidedReadingSourceIds?: LibrarySourceId[];
  pedalSteelBridge: string;
  keyConcepts: string[];
  destinationTab: MmDestinationTab;
  implementationPhase: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';
}

export interface MmTierSpec {
  id: MmTierId;
  shortLabel: string;
  title: string;
  subtitle: string;
  totalCredits: number;
  capstoneGateTitle: string;
  capstoneRequirements: string[];
}

export interface TierTestOutQuestion {
  id: string;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  pedalSteelNote: string;
}

export interface TierTestOutResult {
  tierId: MmTierId;
  score: number;
  total: number;
  passed: boolean;
  pct: number;
  feedback: Array<{
    questionId: string;
    correct: boolean;
    explanation: string;
    pedalSteelNote: string;
  }>;
}

export const TOTAL_MM_CREDITS = 149;

export const MM_TIERS: MmTierSpec[] = [
  {
    id: 0,
    shortLabel: 'Tier 0 · Foundations',
    title: 'Acoustics, Perceptual Literacy & Audiation',
    subtitle: 'Levitin psychoacoustics, rhythm grouping, Gerou & Lusk notation craft, Coker color drone & Richman sight-reading (15 cr)',
    totalCredits: 15,
    capstoneGateTitle: 'Foundations Ear & Acoustics Jury',
    capstoneRequirements: [
      'Sweetened JI vs. 12-TET major-third calibration within ±4 cents',
      'Book-closed 12-key root/quality ID, Coker 1→5→3→7→11→9→13 & Mehegan Rules 1–3 vocalization',
      'Recorded E9/C6/U12 phrase evaluated on the 6-Axis Listening From Afar Rubric'
    ]
  },
  {
    id: 1,
    shortLabel: 'Tier 1 · Tonal & Linear Core',
    title: 'Diatonic Voice Leading, Counterpoint, Fugue & Jazz Functional Harmony',
    subtitle: 'Aldwell & Schachter, Kennan/Piston counterpoint, Van Eps/Kingstone/Harris PSG, Levine piano & Tier 1 Repertoire Lab (30 cr)',
    totalCredits: 30,
    capstoneGateTitle: 'Contrapuntal, Chorale & Jazz Core Jury',
    capstoneRequirements: [
      'Clean 4-part figured bass realization in E/Bb with 4–3 & 7–6 suspensions',
      'Strict 3-voice fugal exposition with tonal/real answer & countersubject',
      '12-key Barry Harris 6th-Diminished transitions on E9 & C6 pedal steel (6 Diminished 4 PSG)'
    ]
  },
  {
    id: 2,
    shortLabel: 'Tier 2 · Chromatic, Form & Vernacular',
    title: 'Monotonality, Caplin Formal Functions, Lydian Gravity & Vernacular Theory',
    subtitle: 'Schoenberg Regions, Caplin/Belkin, Russell/Slonimsky/Russo, THEO 304 Rock/NNS/Western Swing & Tier 2 Repertoire Lab (34 cr)',
    totalCredits: 34,
    capstoneGateTitle: 'Chromatic Form, Jazz & Vernacular Jury',
    capstoneRequirements: [
      'Enharmonic Ger+6 ≡ V7 pivot modulation mapped across Schoenberg Chart of Regions',
      'Full Caplin Sonata Exposition analysis + George Russell Lydian Gravity / Dobbins 5-horn chart',
      'Pop/rock ♭VII–IV–I harmonic audit & NNS Western Swing C6/E9 studio chart + Drop-In blackout recovery'
    ]
  },
  {
    id: 3,
    shortLabel: 'Tier 3 · Post-Tonal, Reduction & Electronic',
    title: 'Set Theory, Serialism, Hindemith Craft, Salzer/Schenker, Orchestration & DSP Audio',
    subtitle: 'Cope/Smith Brindle/Hindemith Craft, Messiaen, Salzer Vols. 1–2, Adler/Forsyth, THEO 404 DSP/Game Audio & Tier 3 Repertoire Lab (34 cr)',
    totalCredits: 34,
    capstoneGateTitle: 'Post-Tonal, Salzerian & Interactive Audio Exam',
    capstoneRequirements: [
      'Forte PC-set / 12×12 combinatorial matrix analysis + Hindemith Series 1/2 interval tension proof',
      'Salzerian/Schenkerian middleground graph + Adler 4-choir/Forsyth orchestral & C-clef score reading',
      'Interactive DSP synthesis/FFT spectral patch & adaptive multi-stem game-audio architecture'
    ]
  },
  {
    id: 4,
    shortLabel: 'Tier 4 · M.M. Graduate Core',
    title: 'Advanced Schenker/Salzer, GTTM & Temperley, Tonnetz, Global Cross-Cultural & Thesis',
    subtitle: 'Baker/Beach/Bernard, Temperley computational GTTM, PLR Tonnetz, Mauleón Clave/72-Melakarta/Celtic overhaul & Roberts Pedagogy (36 cr)',
    totalCredits: 36,
    capstoneGateTitle: 'M.M. Comprehensive Exam & Monograph Defense',
    capstoneRequirements: [
      '4-Part Graduate Comprehensive Exam (Schenker, Post-Tonal/PLR, Counterpoint/Jazz, Live Jury)',
      'Interactive PLR Tonnetz, GTTM Tree, Spectral 24-TET & Raga/Tala/Gamelan demonstrations',
      'Published 60–100p M.M. Thesis Monograph with embedded SVG scores, graphs & steel plates'
    ]
  }
];

export const MM_COURSES: MmCourseSpec[] = [
  // ---- TIER 0 (15 credits) ----
  {
    id: 'THEO_101',
    code: 'THEO 101',
    title: 'Acoustics, Auditory Cognition & Musical Literacy',
    tier: 0,
    credits: 9,
    track: 'theory',
    prerequisites: [],
    primaryTexts: [
      'Levitin — This Is Your Brain on Music (Ch. 1–2)',
      'Aldwell & Schachter — Harmony and Voice Leading (Pt. I, Units 1–4)',
      'Gerou & Lusk — Essential Dictionary of Music Notation (v2)',
      'Schenker — Harmony (§§1–19) & Hindemith — Elementary Training (Ch. I–XI)',
      'Coker — Complete Method (Ch. 2) & MI — Harmony & Theory (Ch. 1–15)'
    ],
    guidedReadingSourceIds: [
      'levitin',
      'aldwell_schachter',
      'gerou_lusk_notation',
      'schenker_harmony',
      'mi_harmony',
      'piston_harmony',
      'hindemith_elementary',
      'coker_complete_method',
      'aebersold_how_to_play',
      'scales_arpeggios_book'
    ],
    pedalSteelBridge:
      'Compare Just Intonation (-14¢ M3, +2¢ P5, -31¢ m7) vs. 12-TET on live E9/C6 strings, test Coker 1→5→3→7→11→9→13 color accumulation over drones, and invert triads/7ths via pedals.',
    keyConcepts: [
      'Unit 1: Psychoacoustics, harmonic series & sweetened intonation',
      'Unit 2: Rhythm, pulse, additive meters & rhythm-dissonance grouping',
      'Unit 3: Pitch space, strict enharmonic spelling & scale-degree gravity',
      'Unit 4: Coker Color-Tone Accumulation (1→5→3→7→11→9→13) over drones',
      'Unit 5: Triadic & seventh-chord morphology (4 triads, 5 7ths, inversions)'
    ],
    destinationTab: 'course_classroom',
    implementationPhase: 'B'
  },
  {
    id: 'AURL_101',
    code: 'AURL 101',
    title: 'Audiation, Relative Pitch & Rhythmic Embodiment',
    tier: 0,
    credits: 6,
    track: 'aural',
    prerequisites: [],
    primaryTexts: [
      'Mehegan — Tonal and Rhythmic Principles (Rules 1–3 & L6 Sixty Chords)',
      'Howard Richman — Super Sight-Reading Secrets & Leavitt Vol. 1 (v2)',
      'Hindemith — Elementary Training (Pt. II Dictations) & Aebersold — Book-Closed',
      'Bergonzi — Vol. 1 (Block Chord Visualization, p. 87) & Coker — Practice'
    ],
    guidedReadingSourceIds: [
      'mehegan_tonal_rhythmic',
      'richman_sight_reading',
      'roberts_on_learning_music',
      'hindemith_elementary',
      'ear_training_manual',
      'jazz_ear_training',
      'aebersold_folder',
      'aebersold_how_to_play',
      'bergonzi_vol1',
      'modern_method_guitar_1',
      'hanon',
      'coker_how_to_practice'
    ],
    pedalSteelBridge:
      'Drill Mehegan’s 60 Chords (5 qualities × 12 keys), locate Aebersold book-closed roots by ear, execute Bergonzi Sing–Visualize–Play blindfolded neck targets, and self-grade via 6-Axis Listening From Afar.',
    keyConcepts: [
      'Movable-do solfège & Mehegan Ear–Eye–Hand Rules 1–3 + Sixty Chords',
      'Aebersold book-closed root & chord-quality identification',
      'Bergonzi Sing–Visualize–Play blindfolded copedent mapping & 6-Axis Critique'
    ],
    destinationTab: 'ear_lab',
    implementationPhase: 'B'
  },

  // ---- TIER 1 (30 credits) ----
  {
    id: 'THEO_201',
    code: 'THEO 201',
    title: 'Diatonic Harmony & Voice Leading',
    tier: 1,
    credits: 8,
    track: 'theory',
    prerequisites: ['THEO_101'],
    primaryTexts: [
      'Aldwell & Schachter — Harmony and Voice Leading (Pt. I U5, Pt. II U6–15, Pt. III–IV U16–21)',
      'Piston — Harmony (Ch. 2–6, 9–13, 19)',
      'Hugo Riemann — Harmony Simplified (T/D/S & Tp/Sp/Dp, §§1–9)',
      'Schoenberg — Theory of Harmony (Ch. III–VIII, XVI–XVII)'
    ],
    guidedReadingSourceIds: [
      'aldwell_schachter',
      'piston_harmony',
      'riemann_harmony_simplified',
      'schoenberg_theory_of_harmony'
    ],
    pedalSteelBridge:
      'Map tonic–dominant anchors, linear expansions (I6, V4/3, V6/4), 4–3/7–6 suspensions, Romanesca/5–6 sequences & figured bass directly across 4-voice E9/C6 choirs.',
    keyConcepts: [
      'Unit 1–2: Tonic–Dominant nucleus & linear tonic expansions (passing/neighboring 6/4, 5–6)',
      'Unit 3–4: T→PD→D→T phrase model, cadential 6/4 & 4-part chorale figuration',
      'Unit 5: Diatonic sequences (Descending 5ths, Pachelbel, Romanesca) & figured bass'
    ],
    destinationTab: 'satb_studio',
    implementationPhase: 'C'
  },
  {
    id: 'THEO_202',
    code: 'THEO 202',
    title: 'Species & 18th-Century Tonal Counterpoint',
    tier: 1,
    credits: 8,
    track: 'theory',
    prerequisites: ['THEO_101'],
    primaryTexts: [
      'Kent Kennan — Counterpoint, 4th Ed. (Ch. 1–19) & Walter Piston — Counterpoint (v2)',
      'Hugo Norden — Foundation Studies in Fugue (v2) & Fundamental Counterpoint',
      'Schoenberg — Preliminary Exercises in Counterpoint (Pts. I–III)',
      'C. H. Kitson — Counterpoint & Frederick Horwood'
    ],
    guidedReadingSourceIds: [
      'kennan_counterpoint',
      'piston_counterpoint',
      'norden_fugue',
      'horwood_counterpoint',
      'schoenberg_preliminary_counterpoint',
      'norden_fundamental_counterpoint',
      'kitson_counterpoint',
      'two_voice_counterpoint'
    ],
    pedalSteelBridge:
      'Audition 2-voice species lines, invertible 8ve/10th/12th flips, and 3-voice fugue subjects/tonal answers on adjacent steel string choirs.',
    keyConcepts: [
      'Unit 1–2: Cantus firmus, Five Species (2 voices) & Kennan chromatic two-voice laws',
      'Unit 3: Invertible counterpoint (8ve, 10th, 12th) & strict/augmented canons',
      'Unit 4: 2/3-part Inventions, Fugue (real vs. tonal answer, stretto) & Ground Bass'
    ],
    destinationTab: 'satb_studio',
    implementationPhase: 'C'
  },
  {
    id: 'THEO_203',
    code: 'THEO 203',
    title: 'Jazz & Contemporary Functional Harmony I',
    tier: 1,
    credits: 8,
    track: 'theory',
    prerequisites: ['THEO_101'],
    primaryTexts: [
      'Nettles & Graf — Chord Scale Theory (Ch. 1–5), Dan Haerle & Andy Jaffe (v2)',
      'George Van Eps — Harmonic Mechanisms, Alan Kingstone & Bret Willmott (v2)',
      '6 Diminished 4 PSG (Barry Harris System) & C6 Essay (Pedal Steel)',
      'Berklee Harmony 1–4 & The Red Book: Jazz Theory'
    ],
    guidedReadingSourceIds: [
      'berklee_harmony_1',
      'nettles_graf',
      'haerle_jazz_language',
      'jaffe_jazz_harmony',
      'kingstone_barry_harris_guitar',
      'van_eps_harmonic_mechanisms',
      'willmott_guitar_voicing',
      'mi_harmony',
      'aebersold_playing_the_blues',
      'berklee_blues_songwriting',
      'red_book_jazz',
      'six_dim_4_psg',
      'c6_essay',
      'solo_jazz_piano_part1'
    ],
    pedalSteelBridge:
      'Master E9 & C6 Barry Harris 6th-Diminished 8-chord harmonized scales (6 Diminished 4 PSG), guide-tone 3rd↔7th threads, tritone subs & C6 Pedals 5–8 voicings.',
    keyConcepts: [
      'Unit 1–2: Diatonic extensions, avoid notes, 3rd↔7th guide tones & Blues/Rhythm Changes',
      'Unit 3: Secondary dominants (V7/X), related ii–7, tritone subV7 & backdoor ♭VII7→I',
      'Unit 4: Barry Harris 6th-Diminished alternating Maj6/m6 ↔ °7 inversions (6 Diminished 4 PSG)'
    ],
    destinationTab: 'course_classroom',
    implementationPhase: 'C'
  },
  {
    id: 'AURL_201',
    code: 'AURL 201',
    title: 'Keyboard Harmony, Partimento & Figured-Bass Realization',
    tier: 1,
    credits: 3,
    track: 'aural',
    prerequisites: ['AURL_101'],
    primaryTexts: [
      'Aldwell & Schachter — Appendix I: Keyboard Progressions (pp. 619–628)',
      'Mark Levine — The Jazz Piano Book (Ch. 1–7) & Bill Dobbins Piano Harmony (v2)',
      'Real Book Vol. I, New Real Book, Blues Book & Charlie Christian (Tier 1 Repertoire Lab v2)'
    ],
    guidedReadingSourceIds: [
      'aldwell_schachter',
      'piston_harmony',
      'levine_jazz_piano',
      'dobbins_jazz_piano',
      'real_book_vol1',
      'new_real_book_sher',
      'real_book_blues',
      'charlie_christian_master',
      'van_eps_harmonic_mechanisms',
      'mehegan_tonal_rhythmic',
      'jazz_ear_training'
    ],
    pedalSteelBridge:
      'Realize unfigured partimento & Romanesca/Prinner sequences by ear across keys while transposing Mehegan standard progressions onto E9/C6.',
    keyConcepts: [
      'Spontaneous cadence identification (PAC, IAC, HC, DC, PC)',
      'Real-time figured-bass & partimento realization across keys',
      'Mehegan 12-key standard inversions & YIN pitch verification'
    ],
    destinationTab: 'ear_lab',
    implementationPhase: 'C'
  },
  {
    id: 'AURL_202',
    code: 'AURL 202',
    title: '4-Stage Scalar & Pattern Engine (12 Keys, ♩=120)',
    tier: 1,
    credits: 3,
    track: 'aural',
    prerequisites: ['AURL_101'],
    primaryTexts: [
      'Jerry Coker — Patterns for Jazz (1–148) & David Baker Vol. 1',
      'Tier 1 Repertoire & Transcription Lab: 10 Standards/Blues + Charlie Christian (v2)',
      'Levine — Jazz Piano Book & Van Eps — Harmonic Mechanisms'
    ],
    guidedReadingSourceIds: [
      'coker_patterns_for_jazz',
      'levine_jazz_piano',
      'dobbins_jazz_piano',
      'real_book_vol1',
      'new_real_book_sher',
      'real_book_blues',
      'charlie_christian_master',
      'van_eps_harmonic_mechanisms',
      'bergonzi_vol1',
      'aebersold_handbook',
      'aebersold_folder',
      'modern_method_guitar_2'
    ],
    pedalSteelBridge:
      'Execute tempo-gated ♩=120 4-cycle root-motion drills moving smoothly through E9/C6 pocket positions without losing guide-tone threads.',
    keyConcepts: [
      'Cycle of 5ths, Chromatic, Whole-Step & Minor-3rd root paths at ♩=120',
      'Coker numeric cells & Bergonzi permutive structures across 12 keys',
      'Dual-voice outer-interval dictation & guide-tone continuity'
    ],
    destinationTab: 'ear_lab',
    implementationPhase: 'C'
  },

  // ---- TIER 2 (30 credits) ----
  {
    id: 'THEO_301',
    code: 'THEO 301',
    title: 'Advanced Chromatic Harmony & Monotonality',
    tier: 2,
    credits: 8,
    track: 'theory',
    prerequisites: ['THEO_201', 'THEO_202'],
    primaryTexts: [
      'Aldwell & Schachter (Pt. V U22–26 & Pt. VI U28–32, App. I pp. 628–637)',
      'Schoenberg — Structural Functions of Harmony (Ch. III–XI & Chart p. 20)',
      'Schoenberg — Theory of Harmony & Riemann — Harmony Simplified (Ch. III–IV)'
    ],
    guidedReadingSourceIds: ['aldwell_schachter', 'schoenberg_structural_functions', 'schoenberg_theory_of_harmony', 'riemann_harmony_simplified'],
    pedalSteelBridge:
      'Execute enharmonic Ger+6 ≡ V7 pivot modulations by sliding a single fret while releasing B+C or lowering E→Eb knee lever.',
    keyConcepts: [
      'Modal mixture, chromatic mediants & diatonic pivot modulation',
      'Neapolitan ♭II6 and It+6 / Fr+6 / Ger+6 chromatic predominants',
      'Enharmonic reinterpretation (Ger+6 ≡ V7, °7) & Schoenberg Chart of Regions'
    ],
    destinationTab: 'form_lab',
    implementationPhase: 'D'
  },
  {
    id: 'THEO_302',
    code: 'THEO 302',
    title: 'Formal Function, Thematic Design & Developing Variation',
    tier: 2,
    credits: 8,
    track: 'theory',
    prerequisites: ['THEO_201', 'THEO_202'],
    primaryTexts: [
      'William Caplin — Classical Form (Pts. I–IV, Ch. 1–13+)',
      'Schoenberg — Fundamentals of Musical Composition (Ch. VI–XX)',
      'Songtaik Kwon — Mahler and Bach & Alan Belkin — Practical Guide',
      'Scott Reeves — Creative Jazz Improvisation & Coker — Complete Method'
    ],
    guidedReadingSourceIds: ['caplin_classical_form', 'schoenberg_fundamentals', 'kwon_mahler_bach', 'reeves_creative_jazz', 'coker_complete_method', 'belkin_composition'],
    pedalSteelBridge:
      'Annotate live Phrase/Sentence/Period/Sonata timelines & Coltrane changes synced with Belkin psychological intensity and steel arrangement arcs.',
    keyConcepts: [
      'Unit 1–2: Caplin intrathematic functions, Sentence/Period/Hybrid & Grundgestalt variation',
      'Unit 3: Sonata exposition/dev/recap, Rondo, Mahler/Bach contrapuntal polarities',
      'Unit 4–5: Jazz/Coltrane vehicular forms & Belkin Psychological Form (flow vs. break)'
    ],
    destinationTab: 'form_lab',
    implementationPhase: 'D'
  },
  {
    id: 'THEO_303',
    code: 'THEO 303',
    title: 'Modal Harmony, Chromatic Linearism & Large-Ensemble Jazz Arranging',
    tier: 2,
    credits: 8,
    track: 'theory',
    prerequisites: ['THEO_201', 'THEO_203'],
    primaryTexts: [
      'George Russell — The Lydian Chromatic Concept of Tonal Organization (v2)',
      'Nicolas Slonimsky — Thesaurus of Scales & Ramon Ricker Pentatonics/Fourths (v2)',
      'Bill Dobbins — Jazz Arranging & William Russo — Jazz Orchestra (v2)',
      'Ron Miller — Modal Jazz Vols. 1–2, Dave Liebman & Gary Campbell'
    ],
    guidedReadingSourceIds: [
      'russell_lydian_chromatic',
      'slonimsky_thesaurus',
      'ricker_pentatonics',
      'ricker_fourths',
      'russo_jazz_orchestra',
      'berklee_harmony_4',
      'modal_jazz_vol_1',
      'modal_jazz_vol_2',
      'coker_patterns_for_jazz',
      'campbell_expansions',
      'liebman_chromatic',
      'augmented_scale_jazz',
      'dobbins_arranging',
      'pete_thomas_composition',
      'pat_metheny_songbook'
    ],
    pedalSteelBridge:
      'Map George Russell parent Lydian scales, Slonimsky tritone/ditone divisions, and 2–5 horn linear spread/polychord voicings onto 8-to-12 string C6 & U12 grip sets.',
    keyConcepts: [
      'Unit 1: Modal gravity & George Russell Lydian Chromatic tonal organization',
      'Unit 2: Upper structures, quartal/quintal stacks, Slonimsky patterns & pentatonic triad pairs',
      'Unit 3: Dobbins 2–5 horn linear arranging expanding to Russo full Jazz Orchestra'
    ],
    destinationTab: 'course_classroom',
    implementationPhase: 'D'
  },
  {
    id: 'THEO_304',
    code: 'THEO 304',
    title: 'Popular, Rock & Vernacular Music Theory',
    tier: 2,
    credits: 4,
    track: 'theory',
    prerequisites: ['THEO_201', 'THEO_203'],
    primaryTexts: [
      'Philip Tagg — Analysing Popular Music & Richard Middleton — Vol. 2 (v2)',
      'David Temperley — The Cognition of Basic Musical Structures (Rock Chapters, v2)',
      'Nashville Number System (NNS) Crash Course & Sibelius Rhythm Section Guides (v2)',
      'R. Guy S. Cundell — Across the South: Steel Guitar in Western Swing & Merle Travis (v2)'
    ],
    guidedReadingSourceIds: [
      'tagg_popular_music',
      'middleton_popular_music',
      'temperley_cognition',
      'nns_crash_course',
      'across_the_south',
      'merle_travis_guitar'
    ],
    pedalSteelBridge:
      'Map ♭VII–IV–I rock retrogression loops, pentatonic melodic-harmonic divorce, real-time NNS studio transposition, and Western Swing C6 swing comping / E9 thumb-picking directly onto the neck.',
    keyConcepts: [
      'Unit 1: Musemes, groove/timbre semiotics & studio production as composition (Tagg/Middleton)',
      'Unit 2: Rock plagal/retrogression loops (♭VII–IV–I), pentatonic-triadic divorce & Temperley key-finding',
      'Unit 3: Studio charting, Nashville Number System (NNS), Western Swing C6 steel & country voice leading'
    ],
    destinationTab: 'course_classroom',
    implementationPhase: 'D'
  },
  {
    id: 'AURL_301',
    code: 'AURL 301',
    title: 'Chromatic, Symmetrical & Altered Harmonic Ear',
    tier: 2,
    credits: 3,
    track: 'aural',
    prerequisites: ['AURL_201', 'AURL_202'],
    primaryTexts: [
      'Mehegan (Sec. I L4–5, Sec. IV L26–30 Modulating Standards)',
      'MI — Harmony & Theory (Ch. 23–24: Altered & Symmetrical Scales)',
      'Jerry Coker — Patterns for Jazz (Patterns 149–326)'
    ],
    guidedReadingSourceIds: ['mehegan_tonal_rhythmic', 'mi_harmony', 'coker_patterns_for_jazz', 'haerle_scales_jazz', 'dobbins_jazz_piano', 'real_book_vol1', 'real_book_blues', 'pat_metheny_songbook'],
    pedalSteelBridge:
      'Sing and dictate whole-tone, octatonic (W–H / H–W), altered & Lydian Augmented collections while tracking vanishing notation on E9/C6.',
    keyConcepts: [
      'Mehegan Rules 4–6 & modulating standard harmony by ear',
      'Symmetrical octatonic/whole-tone/Lydian Augmented identification',
      'Ephemeral 2-take sight-reading pre-hearing before touch'
    ],
    destinationTab: 'ear_lab',
    implementationPhase: 'D'
  },
  {
    id: 'AURL_302',
    code: 'AURL 302',
    title: 'Rhythmic Polymeter & Drop-In Form Recovery',
    tier: 2,
    credits: 3,
    track: 'aural',
    prerequisites: ['AURL_201', 'AURL_202'],
    primaryTexts: [
      'Jerry Bergonzi — Vol. 4: Melodic Rhythms (Ch. 1–22, pp. 11–91)',
      'Aebersold Play-Along & Coker Complete Method'
    ],
    guidedReadingSourceIds: ['bergonzi_vol4', 'aebersold_folder', 'haerle_scales_jazz', 'dobbins_jazz_piano', 'real_book_vol1', 'real_book_blues', 'pat_metheny_songbook'],
    pedalSteelBridge:
      'Hold 5/4 and 7/4 polymeters over 4/4 and survive 4-bar WebAudio mute blackouts to drop in squarely on bridge turnarounds.',
    keyConcepts: [
      'Consecutive eighth/triplet groupings, 16ths & hemiolas',
      'Odd-over-even polymeters (5/4 and 7/4 over 4/4) & Time Zones',
      '4-bar rhythm-section blackout "drop-in" form recovery'
    ],
    destinationTab: 'form_lab',
    implementationPhase: 'D'
  },

  // ---- TIER 3 (34 credits) ----
  {
    id: 'THEO_401',
    code: 'THEO 401',
    title: '20th-Century & Post-Tonal Theory',
    tier: 3,
    credits: 9,
    track: 'theory',
    prerequisites: ['THEO_301', 'THEO_303'],
    primaryTexts: [
      'David Cope — Techniques of the Contemporary Composer & Reginald Smith Brindle — Serial Composition (v2)',
      'Paul Hindemith — The Craft of Musical Composition Vol. 1 (Series 1 & 2, v2)',
      'Olivier Messiaen — Technique of My Musical Language (Ch. XV–XIX) & Schoenberg (Ch. XX–XXII)'
    ],
    guidedReadingSourceIds: ['cope_contemporary_composer', 'smith_brindle_serial', 'hindemith_craft_vol1', 'slonimsky_thesaurus', 'schoenberg_theory_of_harmony', 'messiaen_technique'],
    pedalSteelBridge:
      'Visualize PC-Set Clock, 12×12 Serial Matrix, Hindemith Series 1/2 interval tension & Messiaen Modes 1–7 across symmetrical fret & knee-lever grids on E9/C6.',
    keyConcepts: [
      'Unit 1: PC Set Theory (0–11, Normal/Prime Form, ICV, Z-relations), 12-tone Matrices & Smith Brindle serial craft',
      'Unit 2: Hindemith Craft Series 1/2 interval root strength, two-voice framework & harmonic fluctuation',
      'Unit 3: Messiaen Modes of Limited Transposition 1–7 & non-retrogradable rhythms'
    ],
    destinationTab: 'form_lab',
    implementationPhase: 'E'
  },
  {
    id: 'THEO_402',
    code: 'THEO 402',
    title: 'Schenkerian & Salzerian Linear Analysis I',
    tier: 3,
    credits: 9,
    track: 'theory',
    prerequisites: ['THEO_301', 'THEO_302'],
    primaryTexts: [
      'Felix Salzer — Structural Hearing: Tonal Coherence in Music (Vols. 1 & 2, v2 Primary Text)',
      'Heinrich Schenker — Harmony (Div. II §§76–92, §§163–180)',
      'Aldwell & Schachter — Appendix II: Score Reduction (pp. 639–642)'
    ],
    guidedReadingSourceIds: ['salzer_structural_hearing', 'schenker_harmony', 'aldwell_schachter'],
    pedalSteelBridge:
      'Audition Foreground vs. Middleground vs. Background Ursatz strata independently while seeing structural anchors across frets.',
    keyConcepts: [
      'Unit 1: Disentangling abstract Stufen (scale-steps) from contrapuntal chords & Teiler',
      'Unit 2: Auskomponierung, linear progressions (Züge), unfolding & register transfer',
      'Interactive 3-layer Schichten reduction graphing into Urlinie + Bassbrechung'
    ],
    destinationTab: 'form_lab',
    implementationPhase: 'F'
  },
  {
    id: 'THEO_403',
    code: 'THEO 403',
    title: 'Orchestration, Timbre & Parametric Architecture',
    tier: 3,
    credits: 9,
    track: 'theory',
    prerequisites: ['THEO_302', 'THEO_303'],
    primaryTexts: [
      'Samuel Adler — The Study of Orchestration, 2nd Ed. & Cecil Forsyth — Choral Orchestration (v2)',
      'Walter Piston — Orchestration, William Russo & Hector Berlioz',
      'Richard Davis — Complete Guide to Film Scoring & Gerou & Lusk Notation'
    ],
    guidedReadingSourceIds: ['adler_orchestration', 'forsyth_choral_orchestration', 'russo_jazz_orchestra', 'piston_orchestration', 'berlioz_instrumentation', 'davis_film_scoring', 'gerou_lusk_notation', 'pete_thomas_composition', 'arban_method', 'embouchure_fogderud'],
    pedalSteelBridge:
      'Compare pedal steel string-choir sustain & harmonic envelope against Strings, Woodwinds, Brass & Percussion spectral profiles and dialogue-safe film ranges.',
    keyConcepts: [
      'Unit 1: Acoustic mechanics of choirs (strings, winds, brass, percussion, choral orchestration)',
      'Unit 2: Foreground/middleground/background stratification & Klangfarbenmelodie',
      'Dramatic film scoring, dialogue frequency carving & score transposition'
    ],
    destinationTab: 'form_lab',
    implementationPhase: 'F'
  },
  {
    id: 'THEO_404',
    code: 'THEO 404',
    title: 'Acoustics, Electronic Synthesis & Interactive Audio',
    tier: 3,
    credits: 4,
    track: 'theory',
    prerequisites: ['THEO_101', 'THEO_303'],
    primaryTexts: [
      'Miller Puckette — The Theory and Technique of Electronic Music (v2)',
      'Sampling Theory & Shure — Microphone Techniques for Music (v2)',
      'Aaron Marks — The Complete Guide to Game Audio (2nd Ed., v2)'
    ],
    guidedReadingSourceIds: ['puckette_electronic_music', 'sampling_theory', 'shure_mic_techniques', 'marks_game_audio'],
    pedalSteelBridge:
      'Bridge acoustic steel pickup harmonics, volume-pedal ADSR swells, and transducer physics with Wavetable/FM synthesis, FFT spectra, and adaptive horizontal/vertical audio stems.',
    keyConcepts: [
      'Unit 1: Signal theory, Wavetable/FM/additive/subtractive synthesis, delay/filters, FFT & sampling',
      'Unit 2: Nonlinear & adaptive composition (horizontal re-sequencing & vertical stem mixing for games)'
    ],
    destinationTab: 'course_classroom',
    implementationPhase: 'F'
  },
  {
    id: 'AURL_401',
    code: 'AURL 401',
    title: 'Post-Tonal Aural Skills, Full-Score Reading & Tier 3 Repertoire Lab',
    tier: 3,
    credits: 3,
    track: 'aural',
    prerequisites: ['AURL_301', 'AURL_302'],
    primaryTexts: [
      'Olivier Messiaen, Hindemith Elementary Training & Samuel Adler Ch. 18',
      'Keith Jarrett — The Köln Concert (Complete Transcription, v2)',
      'Violin Music of Beethoven — Classical Sonata/Variation Score Reduction (v2)'
    ],
    guidedReadingSourceIds: ['messiaen_technique', 'hindemith_elementary', 'adler_orchestration', 'jarrett_koln_concert', 'beethoven_violin_music'],
    pedalSteelBridge:
      'Sight-read C1/C3/C4 clefs & transposing orchestral parts onto C6/U12 while dictating non-tonal sets and Messiaen palindromes.',
    keyConcepts: [
      'Non-tonal pitch-set & interval-class singing without tonal center',
      'Messiaen Modes 1–7, non-retrogradable rhythms & Carter metric modulation',
      'Real-time C1 (Soprano), C3 (Alto), C4 (Tenor) & transposing score reading'
    ],
    destinationTab: 'form_lab',
    implementationPhase: 'E'
  },

  // ---- TIER 4 (36 credits — M.M. Graduate Core) ----
  {
    id: 'THEO_601',
    code: 'THEO 601',
    title: 'Seminar in Advanced Schenkerian & Linear Analysis',
    tier: 4,
    credits: 4,
    track: 'theory',
    prerequisites: ['THEO_402', 'THEO_302'],
    primaryTexts: [
      'Felix Salzer — Structural Hearing (Vols. 1–2) & Schenker — Harmony (§131)',
      'William Caplin — Classical Form (Pt. III–IV Ch. 10–13) & Baker, Beach & Bernard (v2)',
      'Lerdahl & Jackendoff — GTTM (Ch. 6)'
    ],
    guidedReadingSourceIds: ['salzer_structural_hearing', 'schenker_harmony', 'caplin_classical_form', 'baker_beach_bernard', 'lerdahl_jackendoff_gttm'],
    pedalSteelBridge:
      'Compare sonata interruption (^3–^2 || ^3–^2–^1), auxiliary cadences & Caplinian formal functions directly on live reduction plates.',
    keyConcepts: [
      'Multi-movement sonata graphing, interruption & auxiliary cadences',
      'Concealed motivic repetitions & Ursatz transference across formal sections',
      'Reconciling Schenkerian prolongation with Caplinian formal functions'
    ],
    destinationTab: 'form_lab',
    implementationPhase: 'G'
  },
  {
    id: 'THEO_602',
    code: 'THEO 602',
    title: 'Cognitive Music Theory & Generative Grammar (GTTM)',
    tier: 4,
    credits: 4,
    track: 'theory',
    prerequisites: ['THEO_402'],
    primaryTexts: [
      'Lerdahl & Jackendoff — GTTM (Ch. 2–12) & David Temperley — Cognition (v2)',
      'Daniel Levitin — This Is Your Brain on Music & Musical Creativity (Pt. VI)'
    ],
    guidedReadingSourceIds: ['lerdahl_jackendoff_gttm', 'temperley_cognition', 'levitin', 'musical_creativity'],
    pedalSteelBridge:
      'Trace GTTM Grouping, Metrical, Time-Span & Prolongational trees against stationary-bar steel structural anchors and ornament pulls.',
    keyConcepts: [
      'GWFR/GPR Grouping & MWFR/MPR Metrical Preference Rules',
      'Time-Span Reduction, Strong Reduction Hypothesis & Prolongational trees',
      'Composing vs. listening grammars & auditory neuroscience centers'
    ],
    destinationTab: 'form_lab',
    implementationPhase: 'G'
  },
  {
    id: 'THEO_603',
    code: 'THEO 603',
    title: 'Transformational Theory, Neo-Riemannian & Advanced Post-Tonal Systems',
    tier: 4,
    credits: 4,
    track: 'theory',
    prerequisites: ['THEO_401'],
    primaryTexts: [
      'Hugo Riemann — Harmony Simplified (Dualist/Functional Foundations)',
      'David Cope — Techniques of the Contemporary Composer & Messiaen (Ch. XVIII p. 67)',
      'Musical Creativity (Pt. VII Ch. 18–20: Computer Models) + Lewin, Cohn & Krebs'
    ],
    guidedReadingSourceIds: ['riemann_harmony_simplified', 'cope_contemporary_composer', 'messiaen_technique', 'baker_beach_bernard', 'musical_creativity'],
    pedalSteelBridge:
      'Step P, L & R Neo-Riemannian triad flips directly with single pedal/lever moves (A-pedal, F-lever, RKR) on an interactive Tonnetz + 24-TET/7th-partial bar offsets.',
    keyConcepts: [
      'Dynamic GIS/transformational networks (Lewin) & PLR Tonnetz geometry',
      'Hexatonic cycles, spectralism & continuous 24-TET / partial microtonality',
      'Krebs metric dissonance (Grouping vs. Displacement) & computational modeling'
    ],
    destinationTab: 'form_lab',
    implementationPhase: 'G'
  },
  {
    id: 'THEO_604',
    code: 'THEO 604',
    title: 'Advanced Improvisational Systems & Cross-Cultural Theory',
    tier: 4,
    credits: 4,
    track: 'theory',
    prerequisites: ['THEO_303', 'THEO_401'],
    primaryTexts: [
      'Nachmanovitch — Free Play, Coker Complete Method & Colin Lee (Musical Creativity)',
      'Rebeca Mauleón — Salsa Guidebook (2–3/3–2 Clave) & Latin Jazz Piano Technique (v2)',
      'Carnatic 72-Melakarta & Forms, McClain Cosmology & Celtic Corpus (Vallely, O’Neill, Oswald) (v2)'
    ],
    guidedReadingSourceIds: [
      'nachmanovitch_free_play',
      'coker_complete_method',
      'reeves_creative_jazz',
      'musical_creativity',
      'mauleon_salsa_guidebook',
      'latin_jazz_piano_technique',
      'temperley_cognition',
      'carnatic_melakarta_forms',
      'mcclain_ancient_cosmology',
      'celtic_corpus_vallely',
      'oneill_dance_music',
      'oswald_caledonian_companion',
      'across_the_south'
    ],
    pedalSteelBridge:
      'Interlock 2–3/3–2 Afro-Cuban clave/montuno cycles, dial 72-Melakarta microtonal intervals on the tone bar, and articulate double-tonic Celtic hexatonic/pentatonic rolls on E9/C6.',
    keyConcepts: [
      'Unit 1: Idiomatic vs. free improvisation (Nachmanovitch, Coker, Colin Lee 9-Stage)',
      'Unit 2: Afro-Cuban 2–3/3–2 clave, montuno/tumbao interlocking & African timeline meter (Mauleón)',
      'Unit 3: South Asian 72-Melakarta/Carnatic tala & Celtic gapped hexatonic/double-tonic modes'
    ],
    destinationTab: 'course_classroom',
    implementationPhase: 'G'
  },
  {
    id: 'THEO_605',
    code: 'THEO 605',
    title: 'Aesthetics, Critical Theory & Philosophy of Analysis',
    tier: 4,
    credits: 3,
    track: 'theory',
    prerequisites: ['THEO_601', 'THEO_602'],
    primaryTexts: [
      'Theodor W. Adorno — Music, Language, and Composition & Musical Creativity',
      'The Oxford History of Music (Vols. 1–6) & The Oxford Dictionary of Music (v2)'
    ],
    guidedReadingSourceIds: ['adorno', 'musical_creativity', 'oxford_history_dictionary'],
    pedalSteelBridge:
      'Inspect a single piece simultaneously through Roman/Nashville, Barry Harris, Schenkerian, GTTM & Neo-Riemannian lenses + test Meyer parametric closure.',
    keyConcepts: [
      'Music as non-conceptual language vs. linguistic signification (Adorno)',
      'Leonard Meyer parametric closure & Deliège listening cue prototypes',
      'Critiquing what formal analytical methods illuminate vs. conceal'
    ],
    destinationTab: 'form_lab',
    implementationPhase: 'G'
  },
  {
    id: 'THEO_610',
    code: 'THEO 610',
    title: 'Graduate Seminar in Music Theory Pedagogy',
    tier: 4,
    credits: 4,
    track: 'theory',
    prerequisites: ['THEO_601', 'THEO_602'],
    primaryTexts: [
      'K. Anders Ericsson (1993) — Deliberate Practice & Howard Roberts — On Learning Music (v2)',
      'Musical Creativity (Pt. III Ch. 6–8: CAT, Burnard, Tafuri)',
      'Jerry Coker — The Teaching of Jazz & Aldwell & Schachter (Preface)'
    ],
    guidedReadingSourceIds: ['ericsson', 'roberts_on_learning_music', 'musical_creativity', 'coker_teaching_of_jazz', 'coker_how_to_practice', 'aldwell_schachter', 'pedagogy_notebook'],
    pedalSteelBridge:
      'Design Sweller-compliant tonic-first syllabi, adaptive ear labs, 60-minute Early/Middle/Latter Coker schedules & Consensual Assessment Technique (CAT) rubrics.',
    keyConcepts: [
      'Deliberate practice conditions, power-law plateau breaking & spaced phasing',
      'Consensual Assessment Technique (CAT) & constrained improvisation',
      'Curriculum authoring with JSON import/export & supervised teaching practicum'
    ],
    destinationTab: 'course_classroom',
    implementationPhase: 'G'
  },
  {
    id: 'THEO_690',
    code: 'THEO 690',
    title: 'Four-Part Graduate Comprehensive Examination',
    tier: 4,
    credits: 5,
    track: 'capstone',
    prerequisites: ['THEO_601', 'THEO_602', 'THEO_603', 'THEO_604', 'THEO_605', 'THEO_610'],
    primaryTexts: [
      'Full 90+-Source v2 Archive & Music Pedagogy Knowledge Base (Appendix A)'
    ],
    guidedReadingSourceIds: ['salzer_structural_hearing', 'schenker_harmony', 'cope_contemporary_composer', 'hindemith_craft_vol1', 'messiaen_technique', 'kennan_counterpoint', 'caplin_classical_form', 'adler_orchestration'],
    pedalSteelBridge:
      'Synthesize tonal/Schenkerian, post-tonal/transformational, contrapuntal/jazz, and live pedal-steel demonstrations under 4-part exam conditions.',
    keyConcepts: [
      'Part 1: Tonal, Chromatic & Schenkerian Analysis',
      'Part 2: Post-Tonal, Messiaen & Transformational Theory',
      'Part 3: Counterpoint, Formal Functions & Jazz/Modal + Part 4: Live Aural & Score Jury'
    ],
    destinationTab: 'degree',
    implementationPhase: 'H'
  },
  {
    id: 'THEO_699',
    code: 'THEO 699',
    title: 'M.M. Thesis / Dual Analytical-Compositional Monograph',
    tier: 4,
    credits: 8,
    track: 'capstone',
    prerequisites: ['THEO_690'],
    primaryTexts: [
      'Alan Belkin — A Practical Guide to Musical Composition & Turabian Standards'
    ],
    guidedReadingSourceIds: ['belkin_composition', 'pedagogy_notebook', 'six_dim_4_psg', 'c6_essay'],
    pedalSteelBridge:
      'Compile a 60–100p publishable research thesis complete with engraved SVG SATB scores, Schenker graphs, Tonnetz paths & custom E9/C6/U12 plates.',
    keyConcepts: [
      'Original multi-chapter analytical or compositional research monograph (60–100p)',
      'Embedded SVG engraving, Schenkerian Schichten & pedal-steel copedent plates',
      'Markdown/Print publication export + recorded 6-Axis Listening From Afar defense'
    ],
    destinationTab: 'degree',
    implementationPhase: 'H'
  }
];

const COURSE_MAP = new Map<MmCourseId, MmCourseSpec>(MM_COURSES.map(c => [c.id, c]));

export function getCourseById(courseId: MmCourseId): MmCourseSpec | undefined {
  return COURSE_MAP.get(courseId);
}

export function getCoursesForTier(tierId: MmTierId): MmCourseSpec[] {
  return MM_COURSES.filter(c => c.tier === tierId);
}

export function getCourseAccessStatus(
  courseId: MmCourseId,
  completedCourseIds: string[],
  openSandboxMode: boolean
): {
  completed: boolean;
  prerequisitesMet: boolean;
  missingPrerequisites: MmCourseId[];
  explorable: boolean;
} {
  const spec = COURSE_MAP.get(courseId);
  if (!spec) {
    return {
      completed: false,
      prerequisitesMet: false,
      missingPrerequisites: [],
      explorable: openSandboxMode
    };
  }
  const completedSet = new Set(completedCourseIds);
  const completed = completedSet.has(courseId);
  const missingPrerequisites = spec.prerequisites.filter(pre => !completedSet.has(pre));
  const prerequisitesMet = missingPrerequisites.length === 0;
  return {
    completed,
    prerequisitesMet,
    missingPrerequisites,
    explorable: openSandboxMode || prerequisitesMet || completed
  };
}

export function computeDegreeProgress(
  completedCourseIds: string[],
  testedOutTiers: number[]
): {
  earnedCredits: number;
  totalCredits: number;
  progressPct: number;
  completedCoursesCount: number;
  totalCoursesCount: number;
  tierSummaries: Array<{
    tierId: MmTierId;
    earnedCredits: number;
    totalCredits: number;
    isComplete: boolean;
    isTestedOut: boolean;
  }>;
} {
  const completedSet = new Set(completedCourseIds);
  const testedOutSet = new Set(testedOutTiers);

  let earnedCredits = 0;
  let completedCoursesCount = 0;

  const tierSummaries = MM_TIERS.map(tier => {
    const courses = getCoursesForTier(tier.id);
    let tierEarned = 0;
    for (const c of courses) {
      if (completedSet.has(c.id)) {
        tierEarned += c.credits;
        completedCoursesCount += 1;
      }
    }
    earnedCredits += tierEarned;
    const isTestedOut = testedOutSet.has(tier.id);
    return {
      tierId: tier.id,
      earnedCredits: tierEarned,
      totalCredits: tier.totalCredits,
      isComplete: tierEarned >= tier.totalCredits || isTestedOut,
      isTestedOut
    };
  });

  const progressPct = Math.min(100, Math.round((earnedCredits / TOTAL_MM_CREDITS) * 1000) / 10);
  return {
    earnedCredits,
    totalCredits: TOTAL_MM_CREDITS,
    progressPct,
    completedCoursesCount,
    totalCoursesCount: MM_COURSES.length,
    tierSummaries
  };
}

// ----------------------------------------------------------------------------
// COMPETENCY PLACEMENT / TIER TEST-OUT CHALLENGES (Tier 0 .. Tier 4)
// Passing score: >= 80% (>= 4 / 5) unlocks all credits & courses in that Tier.
// ----------------------------------------------------------------------------

const TIER_TEST_OUT_BANK: Record<MmTierId, TierTestOutQuestion[]> = {
  0: [
    {
      id: 't0_q1',
      prompt: 'Compared to 12-tone equal temperament (12-TET), a pure Just-Intonation major 3rd (5:4 ratio) sits approximately:',
      options: ['14 cents flat (-14¢)', '14 cents sharp (+14¢)', '2 cents sharp (+2¢)', '31 cents flat (-31¢)'],
      correctIndex: 0,
      explanation: '5/4 = 386.3¢ vs. 12-TET 400¢, so a beatless JI major 3rd is ~13.7¢ (~14¢) flat; the 7th partial harmonic minor 7th (7:4) is ~31¢ flat.',
      pedalSteelNote: 'E9 players routinely tune open G# strings ~11–14¢ flat (and F-lever pulls accordingly) so A/B-pedal major triads bloom without beats.'
    },
    {
      id: 't0_q2',
      prompt: 'Which time signature pairs a compound triple beat division with three main dotted beats per measure?',
      options: ['3/4', '9/8', '6/8', '3/2'],
      correctIndex: 1,
      explanation: '9/8 groups nine eighth-notes into 3 dotted-quarter beats (compound triple), whereas 6/8 is compound duple and 3/4 is simple triple.',
      pedalSteelNote: 'Think of slow country waltzes or 9/8 gospel ballads where each foot/bar pulse divides cleanly into three swells.'
    },
    {
      id: 't0_q3',
      prompt: 'In strict tonal enharmonic spelling, what is the properly spelled leading tone of F# harmonic minor?',
      options: ['F natural', 'E#', 'Fb', 'Gbb'],
      correctIndex: 1,
      explanation: 'A diatonic scale must step through every letter name sequentially; the 7th letter above F# is E, raised to E# (never F♮).',
      pedalSteelNote: 'On E9, your F-lever raises E→F (sounding the same pitch), so reading E# vs. F♮ keeps voice-leading function crystal clear.'
    },
    {
      id: 't0_q4',
      prompt: 'Which mode shares the exact same key signature (collection) as G Major, starting on its 6th scale degree?',
      options: ['G Dorian', 'E Aeolian (Natural Minor)', 'E Phrygian', 'B Locrian'],
      correctIndex: 1,
      explanation: 'Relative keys share a pitch collection: G Major (1 sharp, F#) has relative minor E Aeolian starting on degree 6.',
      pedalSteelNote: 'No-pedals fret 3 G-major grip doubles directly as an E minor pentatonic/Aeolian anchor.'
    },
    {
      id: 't0_q5',
      prompt: 'In Mehegan’s Tension Hierarchy (1 → 5 → 3 → 7 → 11 → 9 → 13), which pair establishes chord quality while keeping tonic gravity?',
      options: ['Root and 13th', '3rd and 7th (Guide Tones)', '5th and 9th', 'Root and 11th'],
      correctIndex: 1,
      explanation: 'After establishing 1 and 5 as tonal frame, the 3rd defines Major vs. Minor and the 7th defines Major7 vs. Dominant7 vs. Minor7.',
      pedalSteelNote: 'Strings 6+5+3 or 8+6+5 cleanly isolate 3rd & 7th guide tones against an open bass drone.'
    }
  ],
  1: [
    {
      id: 't1_q1',
      prompt: 'In Barry Harris’s Major 6th-Diminished scale (C D E F G G# A B), harmonizing an F melody tone on Beat 2 produces which borrowed chord?',
      options: ['C6 inversion', 'B°7 / D°7 / F°7 / G#°7 (vii°7 of V / diminished passing)', 'Am7(♭5)', 'Fmaj7♯11'],
      correctIndex: 1,
      explanation: 'Barry Harris alternates Tonic C6 (C–E–G–A) on scale degrees 1, 3, 5, 6 with the single diminished-7th family B–D–F–Ab (G#) on degrees 2, 4, ♯5, 7.',
      pedalSteelNote: 'Sliding or engaging a single pedal/lever between adjacent 4-string grips produces effortless 4-way close block chords on E9 and C6.'
    },
    {
      id: 't1_q2',
      prompt: 'In strict First-Species Counterpoint, how must you avoid parallel perfect 5ths or octaves?',
      options: [
        'Keep voices separated by at least 2 octaves',
        'Approach any subsequent perfect consonance by contrary or oblique motion',
        'Always move both voices upward in parallel 5ths to preserve fullness',
        'Double the leading tone in the bass'
      ],
      correctIndex: 1,
      explanation: 'Parallel motion P5→P5 or P8→P8 collapses vocal independence (Fux); direct/hidden parallels in outer voices should also be avoided via stepwise soprano & contrary motion.',
      pedalSteelNote: 'Two-string contrary motion using a bar slide up paired with a lever lowering an adjacent string preserves independent lines.'
    },
    {
      id: 't1_q3',
      prompt: 'Which Galant schema descends stepwise in the bass from ^4 to ^1 (with upper voices typically moving 6̂–5̂–4̂–3̂) as a modular harmonic reply?',
      options: ['Monte', 'Fonte', 'Prinner', 'Romanesca'],
      correctIndex: 2,
      explanation: 'Gjerdingen’s Prinner ("riposte") moves bass ^4–^3–^2–^1 supporting ^6–^5–^4–^3 (a chain of parallel tenths/sixths settling back onto tonic).',
      pedalSteelNote: 'A stationary A+B or RKL descending bass transition on strings 8 & 5 plays a silky Galant Prinner under bar-free countermelody.'
    },
    {
      id: 't1_q4',
      prompt: 'When a fugue subject leaps ^1 → ^5 (C → G) near its head, a Tonal Answer modifies that opening leap to:',
      options: [
        'G → D (exact Real transposition up a 5th)',
        'G → C (^5 → ^1) to preserve the tonic/dominant octave boundary',
        'G → F# (diminished octave)',
        'C → Eb (minor 3rd inversion)'
      ],
      correctIndex: 1,
      explanation: 'A Tonal Answer mutates ^1→^5 into ^5→^1 (or answers ^5 with ^1) so the exposition anchors inside the tonic octave rather than drifting immediately to the supertonic.',
      pedalSteelNote: 'Hearing tonic vs. dominant octave partitioning prevents accidental modulation during solo chord-melody.'
    },
    {
      id: 't1_q5',
      prompt: 'In a properly realized 4–3 suspension in strict 18th-century chorale writing, the three required stages are:',
      options: [
        'Leap onto 4th – strike octave – resolve upward by 3rd',
        'Preparation (consonant on weak beat) – Suspension (dissonant 4th on strong beat) – Resolution (step down to 3rd)',
        'Chromatic appoggiatura – parallel 5th – upward escape tone',
        'Double suspension – unresolved 7th – pedal glissando'
      ],
      correctIndex: 1,
      explanation: 'Strict fourth-species suspensions require consonant preparation, tied or re-articulated strong-beat dissonance, and stepwise downward resolution.',
      pedalSteelNote: 'Pressing the B-pedal (raising string 6 to suspended 4th) and releasing smoothly into the 3rd demonstrates the classic 4–3 vocal suspension.'
    }
  ],
  2: [
    {
      id: 't2_q1',
      prompt: 'In C Major, an Ab–C–Eb–F# chord functions as Ger+6. Re-spelled enharmonically as Ab–C–Eb–Gb, it becomes which pivot chord?',
      options: [
        'V7 of Db Major (♭II)',
        'V7 of G Major',
        'It+6 of F Minor',
        'i7 of Ab Minor'
      ],
      correctIndex: 0,
      explanation: 'Because Ger+6 (♭^6, ^1, ♭^3, ♯^4) sounds acoustically identical to a dominant 7th chord on ♭^6, respelling ♯^4 as ♭^7 turns it into V7/♭II (here Ab7 → Db).',
      pedalSteelNote: 'On E9, this is simply sliding a V7 grip up/down one fret via chromatic bar displacement while maintaining dominant-quality pulls.'
    },
    {
      id: 't2_q2',
      prompt: 'According to Caplin’s Formal Functions, an 8-bar Theme built as Basic Idea (2m) + Varied Repetition (2m) + Continuation/Cadential (4m) is a:',
      options: ['Period', 'Sentence', 'Small Ternary', 'Rondo Refrain'],
      correctIndex: 1,
      explanation: 'Caplin defines the Sentence by a 4-bar Presentation (2m basic idea + 2m repetition) followed by a 4-bar Continuation featuring fragmentation and cadence—distinct from a Period (Antecedent + Consequent).',
      pedalSteelNote: 'Recognizing Sentence fragmentation helps arrangers intensify pedal/harmony density in bars 5–7 before the cadential breath.'
    },
    {
      id: 't2_q3',
      prompt: 'On Schoenberg’s Chart of the Regions from Tonic C, which key sits in the "Direct and Close" region (closest harmonic distance)?',
      options: ['F# Major (♭v)', 'A Minor (sm) / G Major (D) / F Major (SD)', 'Db Major (Np)', 'B Major (♭VII♯)'],
      correctIndex: 1,
      explanation: 'Schoenberg classifies dominant (D), subdominant (SD), relative submediant (sm = a minor), and mediant minor (m = e minor) as Direct and Close neighbors of the tonic.',
      pedalSteelNote: 'Moving between C, Am, F, and G requires zero or one bar movement using A+B pedals at frets 8 and 3.'
    },
    {
      id: 't2_q4',
      prompt: 'In Bill Dobbins’s 4- and 5-horn jazz arranging, what keeps dense extended chords (11ths/13ths) crystal clear rather than muddy?',
      options: [
        'Cluster all chord tones below C3',
        'Place 3rd/7th guide tones in the middle register, keep upper extensions spread/spaced cleanly, and avoid low-interval clashes',
        'Double the root in every octave above Middle C',
        'Omit both the 3rd and 7th from every voicing'
      ],
      correctIndex: 1,
      explanation: 'Dobbins emphasizes linear voice leading per horn, clear guide-tone middle voices, and respecting low-interval clarity so tensions speak melodically.',
      pedalSteelNote: 'C6 10-string voicings naturally model 5-horn big-band sections when strings 8–4 carry guide tones and extensions.'
    },
    {
      id: 't2_q5',
      prompt: 'The Neapolitan Sixth (♭II6) classically appears in first inversion primarily because:',
      options: [
        'Root position would hide the chord quality',
        'First inversion doubles ^4 in the bass (acting as Pre-Dominant) and avoids awkward diminished/augmented root leaps to V',
        'It eliminates the need to resolve downward',
        'It functions strictly as a Tonic prolongation'
      ],
      correctIndex: 1,
      explanation: 'Putting ^4 in the bass gives strong subdominant drive into V, while ♭^2 in an upper voice typically drops by a diminished 3rd to the leading tone ^7.',
      pedalSteelNote: 'At one fret above tonic with A+B down vs. dominant inversion, the steel highlights that classic diminished-3rd soprano inflection.'
    }
  ],
  3: [
    {
      id: 't3_q1',
      prompt: 'What is the Forte Prime Form of the pitch-class set {C, Db, E, Ab} = {0, 1, 4, 8} (the classic Late-Romantic/Atonal "major-minor" tetrachord)?',
      options: ['(0148) — Forte 4-19', '(0137) — Forte 4-Z29', '(0147) — Forte 4-18', '(0248) — Forte 4-24'],
      correctIndex: 0,
      explanation: '{0,1,4,8} spans 8 semitones left-packed; its inversion from top down is 8-4=4, 8-1=7, 8-0=8 → {0,4,7,8}, which is less packed than {0,1,4,8}, so Prime Form is (0148) = 4-19.',
      pedalSteelNote: 'On E9/C6, {0,1,4,8} appears natively as a maj7(♯5) / aug-major tetrachord shiftable symmetrically up/down the neck.'
    },
    {
      id: 't3_q2',
      prompt: 'If a 12-tone row begins P0 = <0, 11, 7, 4, ...>, what are the first three pitch classes of its primary Inversion I0 (inverting mod 12 around 0)?',
      options: ['<0, 1, 5, ...>', '<0, 11, 7, ...>', '<11, 0, 4, ...>', '<6, 7, 11, ...>'],
      correctIndex: 0,
      explanation: 'Under I0(x) = (12 - x) mod 12: 0→0, 11→1, 7→5, 4→8.',
      pedalSteelNote: 'Symmetrical fretboard motion mirrors inversional pitch-class equivalence visually across bar positions.'
    },
    {
      id: 't3_q3',
      prompt: 'How many distinct transpositions exist for Messiaen’s Mode 2 (the Octatonic collection, interval pattern 1–2–1–2–1–2–1–2)?',
      options: ['12', '6', '3', '2'],
      correctIndex: 2,
      explanation: 'Because the octatonic pattern repeats every minor 3rd (3 semitones), shifting by 3, 6, or 9 reproduces the exact pitch-class set; thus there are only 3 distinct transpositions.',
      pedalSteelNote: 'Shifting your bar every 3 frets (diminished cycle) stays inside the exact same Messiaen Mode 2 collection.'
    },
    {
      id: 't3_q4',
      prompt: 'In Schenkerian analysis, the fundamental structural line (Urlinie) most idiomatically descends stepwise to ^1 over which Bassbrechung (bass arpeggiation)?',
      options: ['I – IV – I', 'I – V – I (with passing/neighbor prolongation)', 'I – ♭VI – I', 'ii – vi – I'],
      correctIndex: 1,
      explanation: 'Schenker’s Ursatz unites a stepwise Urlinie descent (^3–^2–^1, ^5–^4–^3–^2–^1, or ^8–^1) with the tonic-dominant-tonic Bassbrechung (I–V–I).',
      pedalSteelNote: 'Even a lush 16-bar country/jazz steel solo with ornamental slides reduces cleanly to a coherent Ursatz backbone.'
    },
    {
      id: 't3_q5',
      prompt: 'A Horn in F part reads written G4. What is its actual sounding pitch?',
      options: ['C4 (a perfect 5th lower)', 'D5 (a perfect 5th higher)', 'F4 (a major 2nd lower)', 'A4 (a major 2nd higher)'],
      correctIndex: 0,
      explanation: 'A Horn in F sounds a perfect 5th lower than written (written C = sounding F), so written G4 sounds C4.',
      pedalSteelNote: 'Essential for reading orchestral scores and cueing French-horn middleground counterlines onto E9/C6.'
    }
  ],
  4: [
    {
      id: 't4_q1',
      prompt: 'On a Neo-Riemannian Tonnetz, which single PLR transformation converts a C Major triad (C–E–G) into an A Minor triad (A–C–E) by moving just one voice by a whole step?',
      options: ['P (Parallel)', 'L (Leittonwechsel / Leading-tone exchange)', 'R (Relative)', 'LP (Hexatonic pole)'],
      correctIndex: 2,
      explanation: 'The Relative (R) transformation retains the common-tone major 3rd (C–E) and moves G up by whole step to A, transforming C Major → A Minor with maximum parsimony.',
      pedalSteelNote: 'Pressing the A-pedal alone raises E9’s B strings (or G→A in root relative grips) in a literal single-foot Neo-Riemannian R transformation.'
    },
    {
      id: 't4_q2',
      prompt: 'Lerdahl & Jackendoff’s GTTM "Strong Reduction Hypothesis" states that:',
      options: [
        'Every piece contains only random unrelated foreground attacks',
        'Every pitch-event is heard as strictly subordinate (elaborating) to a more structurally stable pitch-event until reaching a single overarching tonic event',
        'Only post-tonal 12-tone rows possess hierarchy',
        'Time-span boundaries ignore metrical accent'
      ],
      correctIndex: 1,
      explanation: 'GTTM models tonal listening cognition as recursive time-span & prolongational trees where weaker events attach symmetrically as elaborations of stronger heads.',
      pedalSteelNote: 'Pedal-and-knee-lever ornaments clearly function as subordinate prolongations around stationary-bar structural heads.'
    },
    {
      id: 't4_q3',
      prompt: 'In Harald Krebs’s taxonomy of Metric Dissonance, grouping a 4/4 measure persistently into 3+3+2 eighth-notes creates:',
      options: [
        'Displacement dissonance only (D)',
        'Grouping dissonance (G4/3 — non-aligned cardinality layers against the primary pulse)',
        'Strict simple duple consonance',
        'Carter metric modulation'
      ],
      correctIndex: 1,
      explanation: 'Krebs distinguishes Grouping dissonance (conflicting cycle lengths like 3-against-4) from Displacement dissonance (same pulse length shifted off-beat, e.g., constant syncopation by 1 eighth).',
      pedalSteelNote: 'Western swing & progressive country steel riffs frequently layer 3-eighth grouping dissonances across a steady 4/4 shuffle pulse.'
    },
    {
      id: 't4_q4',
      prompt: 'In Spectral Harmony, the 7th natural harmonic partial (e.g., Bb above a C1 fundamental) differs from 12-TET by approximately:',
      options: ['0 cents (exact unison)', '-31 cents (distinctly flatter blue/spectral seventh)', '+49 cents (quarter-tone sharp)', '+14 cents'],
      correctIndex: 1,
      explanation: '7/4 = 968.8¢ vs. 12-TET minor 7th (1000¢), sitting ~31¢ flat—giving natural acoustic brass and steel seventh harmonies their unmistakable warmth.',
      pedalSteelNote: 'Unlike fretted instruments locked to 12-TET, a continuous tone bar can sit right in the -31¢ spectral pocket.'
    },
    {
      id: 't4_q5',
      prompt: 'In Comparative Analytical Lens study (THEO 605), what is the primary pedagogical value of analyzing the same passage with both Schenkerian Schichten and Neo-Riemannian Tonnetz?',
      options: [
        'Schenker explains 12-tone rows while Tonnetz explains time signatures',
        'Schenker illuminates large-scale diatonic prolongation (Ursatz), while Neo-Riemannian PLR captures parsimonious chromatic voice-leading even where traditional functional dominant-tonic syntax dissolves',
        'They produce identical diagrams in every era',
        'Both discard pitch-class spelling completely'
      ],
      correctIndex: 1,
      explanation: 'Long-range diatonic architecture (Schenker) and local triadic chromatic voice-leading (Neo-Riemannian) reveal complementary musical forces.',
      pedalSteelNote: 'Shows how classic Nashville dominant turns and modern filmic chromatic pedal swells live peacefully on the exact same copedent.'
    }
  ]
};

export function buildTierTestOutChallenge(tierId: MmTierId): TierTestOutQuestion[] {
  return TIER_TEST_OUT_BANK[tierId] || TIER_TEST_OUT_BANK[0];
}

export function gradeTierTestOutChallenge(
  tierId: MmTierId,
  selectedIndices: Record<string, number>
): TierTestOutResult {
  const questions = buildTierTestOutChallenge(tierId);
  let score = 0;
  const feedback = questions.map(q => {
    const chosen = selectedIndices[q.id];
    const correct = chosen === q.correctIndex;
    if (correct) score += 1;
    return {
      questionId: q.id,
      correct,
      explanation: q.explanation,
      pedalSteelNote: q.pedalSteelNote
    };
  });

  const total = questions.length;
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
  const passed = pct >= 80; // >= 4 / 5 required for competency test-out credit

  return {
    tierId,
    score,
    total,
    passed,
    pct,
    feedback
  };
}
