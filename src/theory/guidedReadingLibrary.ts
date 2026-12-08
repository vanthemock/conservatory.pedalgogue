// ============================================================================
// PEDALGOGUE CONSERVATORY — VERIFIED 70-SOURCE GOOGLE DRIVE & NOTEBOOK LIBRARY
// Exact URLs and Chapter/Unit/Page coverages extracted from:
// "Master of Music Theory Curriculum — Hyperlinked & Chapter-Guided Edition"
// ============================================================================

import type { MmCourseId } from './mmDegreeCurriculumGraph';

export type LibraryDiscipline =
  | 'pedagogy_cognition'
  | 'classical_harmony_form'
  | 'post_tonal_orchestration'
  | 'jazz_modal_arranging'
  | 'ear_applied_pedal_steel';

export type LibrarySourceId =
  // 1. Cognitive Psychology, Pedagogy & Aesthetics (8)
  | 'levitin'
  | 'ericsson'
  | 'lerdahl_jackendoff_gttm'
  | 'musical_creativity'
  | 'nachmanovitch_free_play'
  | 'adorno'
  | 'coker_teaching_of_jazz'
  | 'pedagogy_notebook'
  // 2. Classical Harmony, Counterpoint, Form, Schenker & Composition (17)
  | 'aldwell_schachter'
  | 'piston_harmony'
  | 'riemann_harmony_simplified'
  | 'schenker_harmony'
  | 'schoenberg_theory_of_harmony'
  | 'schoenberg_structural_functions'
  | 'schoenberg_fundamentals'
  | 'schoenberg_preliminary_counterpoint'
  | 'caplin_classical_form'
  | 'kennan_counterpoint'
  | 'horwood_counterpoint'
  | 'kitson_counterpoint'
  | 'norden_fundamental_counterpoint'
  | 'two_voice_counterpoint'
  | 'kwon_mahler_bach'
  | 'belkin_composition'
  | 'hindemith_elementary'
  // 3. 20th-Century, Post-Tonal & Orchestration (6)
  | 'messiaen_technique'
  | 'cope_contemporary_composer'
  | 'adler_orchestration'
  | 'piston_orchestration'
  | 'berlioz_instrumentation'
  | 'davis_film_scoring'
  // 4. Jazz Harmony, Modal Theory, Arranging & Improvisation (26)
  | 'berklee_harmony_1'
  | 'berklee_harmony_4'
  | 'harmonia_berklee'
  | 'berklee_blues_songwriting'
  | 'nettles_graf'
  | 'mi_harmony'
  | 'red_book_jazz'
  | 'pete_thomas_composition'
  | 'modal_jazz_vol_1'
  | 'modal_jazz_vol_2'
  | 'dobbins_arranging'
  | 'liebman_chromatic'
  | 'campbell_expansions'
  | 'augmented_scale_jazz'
  | 'six_dim_4_psg'
  | 'coker_how_to_practice'
  | 'coker_complete_method'
  | 'coker_patterns_for_jazz'
  | 'coker_folder'
  | 'bergonzi_vol1'
  | 'bergonzi_vol4'
  | 'reeves_creative_jazz'
  | 'aebersold_how_to_play'
  | 'aebersold_playing_the_blues'
  | 'aebersold_handbook'
  | 'aebersold_folder'
  | 'mehegan_tonal_rhythmic'
  // 5. Ear Training, Applied Instrument & Historical Reference (12)
  | 'ear_training_manual'
  | 'jazz_ear_training'
  | 'scales_arpeggios_book'
  | 'solo_jazz_piano_part1'
  | 'hanon'
  | 'modern_method_guitar_1'
  | 'modern_method_guitar_2'
  | 'arban_method'
  | 'embouchure_fogderud'
  | 'c6_essay'
  | 'across_the_south'
  | 'pat_metheny_songbook';

export interface LibrarySourceRecord {
  id: LibrarySourceId;
  title: string;
  author: string;
  discipline: LibraryDiscipline;
  driveUrl: string;
  kind: 'pdf' | 'folder' | 'notebook';
  coverageSummary: string;
  imageOnlyScan?: boolean;
  relatedCourses: MmCourseId[];
}

export interface GuidedReadingPointer {
  sourceId: LibrarySourceId;
  sectionLabel: string;
  pageRange: string;
  role: 'primary' | 'drill' | 'pedal_steel' | 'supplemental';
  takeawayPreview: string;
}

export const DISCIPLINE_LABELS: Record<LibraryDiscipline, string> = {
  pedagogy_cognition: 'Cognitive Psychology, Pedagogy & Aesthetics',
  classical_harmony_form: 'Classical Harmony, Counterpoint, Form & Schenker',
  post_tonal_orchestration: '20th-Century, Post-Tonal & Orchestration',
  jazz_modal_arranging: 'Jazz Harmony, Modal Theory, Arranging & Improvisation',
  ear_applied_pedal_steel: 'Ear Training, Applied Instrument & Pedal Steel'
};

export const GUIDED_READING_LIBRARY: Record<LibrarySourceId, LibrarySourceRecord> = {
  // ---- 1. Cognitive Psychology, Pedagogy & Aesthetics ----
  levitin: {
    id: 'levitin',
    title: 'This Is Your Brain on Music',
    author: 'Daniel J. Levitin',
    discipline: 'pedagogy_cognition',
    driveUrl: 'https://drive.google.com/file/d/1N_DRfAAjDjgbTvBc22eXTRwVnPn9WEgb/view',
    kind: 'pdf',
    coverageSummary: 'Ch. 1–6 & Appendix A (Pitch, Timbre, Rhythm, Schema & Neural Centers)',
    relatedCourses: ['THEO_101', 'THEO_602']
  },
  ericsson: {
    id: 'ericsson',
    title: 'The Role of Deliberate Practice in the Acquisition of Expert Performance (1993)',
    author: 'K. Anders Ericsson, Ralf Th. Krampe & Clemens Tesch-Römer',
    discipline: 'pedagogy_cognition',
    driveUrl: 'https://drive.google.com/file/d/1F35O-W4Ha_rlPGCMkYT10KF1QTdbkFb4/view',
    kind: 'pdf',
    coverageSummary: 'pp. 363–406 (Effortful Weak-Spot Drills, Immediate Feedback, Power Law & Rest)',
    relatedCourses: ['AURL_101', 'THEO_610']
  },
  lerdahl_jackendoff_gttm: {
    id: 'lerdahl_jackendoff_gttm',
    title: 'A Generative Theory of Tonal Music (GTTM)',
    author: 'Fred Lerdahl & Ray Jackendoff',
    discipline: 'pedagogy_cognition',
    driveUrl: 'https://drive.google.com/file/d/1M_GbwHzItOjgJlDg7zKrPFul2_sVx7ts/view',
    kind: 'pdf',
    coverageSummary: 'Ch. 1–12 (Grouping, Meter, Time-Span & Prolongational Reduction, Non-Metric Raga)',
    relatedCourses: ['THEO_601', 'THEO_602', 'THEO_604']
  },
  musical_creativity: {
    id: 'musical_creativity',
    title: 'Musical Creativity: Multidisciplinary Research in Theory and Practice',
    author: 'Irène Deliège & Geraint A. Wiggins (Eds.)',
    discipline: 'pedagogy_cognition',
    driveUrl: 'https://drive.google.com/file/d/1RXUx8cKIS-JnLWOeQ1snYRJD3m4U6yzc/view',
    kind: 'pdf',
    coverageSummary: 'Parts I–VII, Ch. 1–20 (Enactive Cognition, CAT, Improvisation, Neuroscience & Models)',
    relatedCourses: ['AURL_101', 'THEO_602', 'THEO_603', 'THEO_604', 'THEO_605', 'THEO_610']
  },
  nachmanovitch_free_play: {
    id: 'nachmanovitch_free_play',
    title: 'Free Play: Improvisation in Life and Art',
    author: 'Stephen Nachmanovitch',
    discipline: 'pedagogy_cognition',
    driveUrl: 'https://drive.google.com/file/d/1A8jCHrFzvzVtlnl734Z1H9aXUT84-TLo/view',
    kind: 'pdf',
    coverageSummary: 'The Work, Power of Limits (p. 78), Form Unfolding (p. 102), Obstacles & Openings',
    relatedCourses: ['THEO_604']
  },
  adorno: {
    id: 'adorno',
    title: 'Music, Language, and Composition',
    author: 'Theodor W. Adorno',
    discipline: 'pedagogy_cognition',
    driveUrl: 'https://drive.google.com/file/d/1IYitrAvf4vve5XJJ_pRqWmiQt6gQh7E9/view',
    kind: 'pdf',
    coverageSummary: 'Entire essay (Non-conceptual musical syntax vs. linguistic signification)',
    relatedCourses: ['THEO_605']
  },
  coker_teaching_of_jazz: {
    id: 'coker_teaching_of_jazz',
    title: 'The Teaching of Jazz',
    author: 'Jerry Coker',
    discipline: 'pedagogy_cognition',
    driveUrl: 'https://drive.google.com/file/d/1i1iMdE26UGkmFvLhdS8r2L_C5g6WmzmW/view',
    kind: 'pdf',
    coverageSummary: 'Ch. 1–3 & Appendix (The Jazz Curriculum, Teaching Courses & Proficiency Gates, pp. 31–165)',
    relatedCourses: ['THEO_610']
  },
  pedagogy_notebook: {
    id: 'pedagogy_notebook',
    title: 'Music Pedagogy Knowledge Base (Gemini Notebook)',
    author: 'Conservatory Synthesis Notebook',
    discipline: 'pedagogy_cognition',
    driveUrl: 'https://notebook.google.com/notebook/d6ace629-cd52-45bb-8528-63c561cac61a',
    kind: 'notebook',
    coverageSummary: 'Synthesized Pedagogical Operating System, Sound-Before-Symbol & Practice Architecture',
    relatedCourses: ['THEO_101', 'AURL_101', 'THEO_610']
  },

  // ---- 2. Classical Harmony, Counterpoint, Form, Schenker & Composition ----
  aldwell_schachter: {
    id: 'aldwell_schachter',
    title: 'Harmony and Voice Leading, 3rd Ed.',
    author: 'Edward Aldwell & Carl Schachter',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/file/d/1jTU9tAeKHaQqA0RaWPohlIcBq7jGVz4h/view',
    kind: 'pdf',
    coverageSummary: 'Parts I–VI (Units 1–32) & Appendices I–II (Keyboard Progressions & Score Reduction)',
    relatedCourses: ['THEO_101', 'THEO_201', 'AURL_201', 'THEO_301', 'THEO_402', 'THEO_610']
  },
  piston_harmony: {
    id: 'piston_harmony',
    title: 'Harmony (1959)',
    author: 'Walter Piston',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/file/d/1TgZYvOdbA1pijpXegEu58perzSwcGoIl/view',
    kind: 'pdf',
    coverageSummary: 'Ch. 1–22 (Scales, Triads, Harmonic Rhythm, Figured Bass, NHTs, Sequences & Keyboard)',
    relatedCourses: ['THEO_101', 'THEO_201', 'AURL_201']
  },
  riemann_harmony_simplified: {
    id: 'riemann_harmony_simplified',
    title: 'Harmony Simplified',
    author: 'Hugo Riemann',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/file/d/11YFDELrKK5sz_epPDXHC-NJfOlzDv1Is/view',
    kind: 'pdf',
    coverageSummary: 'Intro & Ch. I–IV (§§1–20: T/D/S Functions, Parallel Clangs Tp/Sp/Dp & Modulation)',
    relatedCourses: ['THEO_201', 'THEO_301', 'THEO_603']
  },
  schenker_harmony: {
    id: 'schenker_harmony',
    title: 'Harmony (Harmonielehre)',
    author: 'Heinrich Schenker',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/file/d/1MErtqyo85PeV8R6DvOLteIvOA_LogEHG/view',
    kind: 'pdf',
    coverageSummary: 'Part I Div. I–II, §§1–180 (Natural Tonal System, Scale-Steps vs. Counterpoint & Ursatz)',
    relatedCourses: ['THEO_101', 'THEO_402', 'THEO_601']
  },
  schoenberg_theory_of_harmony: {
    id: 'schoenberg_theory_of_harmony',
    title: 'Theory of Harmony (Harmonielehre)',
    author: 'Arnold Schoenberg',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/file/d/1L1_RSPXycBF9uStr8Digf_DsKPoQdZ-u/view',
    kind: 'pdf',
    coverageSummary: 'Ch. III–XXII (Diatonic Harmony, Modulation, Vagrant Chords, Whole-Tone & Quartal Chords)',
    relatedCourses: ['THEO_201', 'THEO_301', 'THEO_401']
  },
  schoenberg_structural_functions: {
    id: 'schoenberg_structural_functions',
    title: 'Structural Functions of Harmony',
    author: 'Arnold Schoenberg',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/file/d/1XafBkdkwieyVkEHB-zn_F5ZgRm3KelHQ/view',
    kind: 'pdf',
    coverageSummary: 'Ch. I–XII & Chart of the Regions (p. 20: Monotonality, Mixture, Remote Regions & Roving)',
    relatedCourses: ['THEO_301']
  },
  schoenberg_fundamentals: {
    id: 'schoenberg_fundamentals',
    title: 'Fundamentals of Musical Composition',
    author: 'Arnold Schoenberg',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/file/d/1NePNCaUQzKDBMp61DEJO_PWOEwc1TYcx/view',
    kind: 'pdf',
    coverageSummary: 'Parts I–III, Ch. I–XX (Motive, Grundgestalt, Period, Sentence, Rondo & Sonata-Allegro)',
    relatedCourses: ['THEO_302']
  },
  schoenberg_preliminary_counterpoint: {
    id: 'schoenberg_preliminary_counterpoint',
    title: 'Preliminary Exercises in Counterpoint',
    author: 'Arnold Schoenberg',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/file/d/1acm9fAzAqstCWib5HhspCcJANFt7B2jm/view',
    kind: 'pdf',
    coverageSummary: 'Parts I–III (§§1–92, pp. 1–219: Five Species, Minor Neutralization & 2–4 Voice Canons)',
    relatedCourses: ['THEO_202']
  },
  caplin_classical_form: {
    id: 'caplin_classical_form',
    title: 'Classical Form: A Theory of Formal Functions',
    author: 'William E. Caplin',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/file/d/1Z9yY3cZsxEc8tSQkiV7GMjBCile2zrIl/view',
    kind: 'pdf',
    coverageSummary: 'Parts I–IV, Ch. 1–13+ (Sentence, Period, Hybrid, ECP, Sonata Exposition/Dev/Recap & Rondo)',
    relatedCourses: ['THEO_302', 'THEO_601']
  },
  kennan_counterpoint: {
    id: 'kennan_counterpoint',
    title: 'Counterpoint, 4th Ed.',
    author: 'Kent Kennan',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/file/d/19uooTZ_7_vaKB93ADhBNvg5jw-hLCdf-/view',
    kind: 'pdf',
    coverageSummary: 'Ch. 1–19 (pp. 1–278: Species, Two-Voice Chromaticism, Canon, Invertible, Invention & Fugue)',
    relatedCourses: ['THEO_202']
  },
  horwood_counterpoint: {
    id: 'horwood_counterpoint',
    title: 'Elementary Counterpoint',
    author: 'Frederick Horwood',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/file/d/1oinjwZ-S0_8zbY15-9CEsPpThCouTBjL/view',
    kind: 'pdf',
    coverageSummary: 'Parts I–II, Ch. I–IX (pp. 4–63+: Five Species, Double Counterpoint, Ground Bass & Fugato)',
    relatedCourses: ['THEO_202']
  },
  kitson_counterpoint: {
    id: 'kitson_counterpoint',
    title: 'Counterpoint for Beginners',
    author: 'C. H. Kitson',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/file/d/1_W9Ix29uAA5iCUShSwJUP--iFW24EGq7/view',
    kind: 'pdf',
    coverageSummary: 'Strict species counterpoint drills (image-only scan; cross-referenced with Kennan/Horwood)',
    imageOnlyScan: true,
    relatedCourses: ['THEO_202']
  },
  norden_fundamental_counterpoint: {
    id: 'norden_fundamental_counterpoint',
    title: 'Fundamental Counterpoint',
    author: 'Hugo Norden',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/file/d/1ZdMlOrXGPWdYvvb-otrVcLV1coAUtqPS/view',
    kind: 'pdf',
    coverageSummary: 'Intro & Ch. I–XVII (pp. 1–103+: Two-Part Species I–V, Free 2-Voice & Triple Counterpoint)',
    relatedCourses: ['THEO_202']
  },
  two_voice_counterpoint: {
    id: 'two_voice_counterpoint',
    title: 'Two-Voice Counterpoint',
    author: 'Conservatory Polyphony Compendium',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/file/d/1z6di7_cDL4jFCpw8h5oUACK47rdpSL1_/view',
    kind: 'pdf',
    coverageSummary: 'Supplemental two-voice linear independence and Baroque invention models',
    relatedCourses: ['THEO_202']
  },
  kwon_mahler_bach: {
    id: 'kwon_mahler_bach',
    title: 'Mahler and Bach: Counterpoint and Polarities in Form',
    author: 'Songtaik Kwon',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/file/d/1dQLBuPhKKK9gPcAyfmPEUjYqH4Jd_EMU/view',
    kind: 'pdf',
    coverageSummary: 'Ch. I–V (pp. 1–206: Contrapuntal Polarity in Kindertotenlieder & Symphonies 5 & 8)',
    relatedCourses: ['THEO_302']
  },
  belkin_composition: {
    id: 'belkin_composition',
    title: 'A Practical Guide to Musical Composition',
    author: 'Alan Belkin',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/file/d/1sQTHRI0UtUKH4V-8N2RIhDNU4ABaOSAc/view',
    kind: 'pdf',
    coverageSummary: 'Ch. 1–8 (Psychological Form: Foreground/Background, Flow vs. Break, Climax & Resolution)',
    relatedCourses: ['THEO_302', 'THEO_101']
  },
  hindemith_elementary: {
    id: 'hindemith_elementary',
    title: 'Elementary Training for Musicians',
    author: 'Paul Hindemith',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/file/d/1N31-4PYgDNEGU2neCS73X_2yAAzVIz-9/view',
    kind: 'pdf',
    coverageSummary: 'Part One Ch. I–XI (pp. 3–168: Clefs, Rhythm, Intervals, Modes) & Part Two Dictations (pp. 185–228)',
    relatedCourses: ['THEO_101', 'AURL_101', 'AURL_401']
  },

  // ---- 3. 20th-Century, Post-Tonal & Orchestration ----
  messiaen_technique: {
    id: 'messiaen_technique',
    title: 'The Technique of My Musical Language',
    author: 'Olivier Messiaen',
    discipline: 'post_tonal_orchestration',
    driveUrl: 'https://drive.google.com/file/d/1F5rdXMmh7Mvr7aQdoYzwYEHpcA1unERJ/view',
    kind: 'pdf',
    coverageSummary: 'Ch. XV–XIX (pp. 58–70: Modes of Limited Transposition 1–7, Palindromic Rhythm, Polymodality)',
    relatedCourses: ['THEO_401', 'AURL_401', 'THEO_603']
  },
  cope_contemporary_composer: {
    id: 'cope_contemporary_composer',
    title: 'Techniques of the Contemporary Composer',
    author: 'David Cope',
    discipline: 'post_tonal_orchestration',
    driveUrl: 'https://drive.google.com/file/d/1mF723k6snHdDN5Oq1DjJJMvLcbRIG5Es/view',
    kind: 'pdf',
    coverageSummary: 'Ch. 2–13 & 18–21 (pp. 12–230: Quartal Harmony, 12-Tone Matrix, Forte Sets & Microtones)',
    relatedCourses: ['THEO_401', 'THEO_603']
  },
  adler_orchestration: {
    id: 'adler_orchestration',
    title: 'The Study of Orchestration, 2nd Ed.',
    author: 'Samuel Adler',
    discipline: 'post_tonal_orchestration',
    driveUrl: 'https://drive.google.com/file/d/12nVmPDxoc3Fvc9TvJOB61NQUvtrOLnfL/view',
    kind: 'pdf',
    coverageSummary: 'Parts I–II, Ch. 1–18 & Appendix A (Strings, Winds, Brass, Percussion, Scoring & Condensed Scores)',
    relatedCourses: ['THEO_403', 'AURL_401']
  },
  piston_orchestration: {
    id: 'piston_orchestration',
    title: 'Orchestration (1969)',
    author: 'Walter Piston',
    discipline: 'post_tonal_orchestration',
    driveUrl: 'https://drive.google.com/file/d/1LWL0RDlvQSj52N064_Dsu3oiEoeyz4Fs/view',
    kind: 'pdf',
    coverageSummary: 'Instrument choirs & classical/modern orchestral balance (image-only scan)',
    imageOnlyScan: true,
    relatedCourses: ['THEO_403']
  },
  berlioz_instrumentation: {
    id: 'berlioz_instrumentation',
    title: 'A Treatise Upon Modern Instrumentation (1858)',
    author: 'Hector Berlioz',
    discipline: 'post_tonal_orchestration',
    driveUrl: 'https://drive.google.com/file/d/13j-teywvbCSlDX2ovimXaqDYLR9YwfA1/view',
    kind: 'pdf',
    coverageSummary: 'Intro & Ch. I–VI (pp. 3–74+: Instrument Timbral Mechanics, Strings, Winds, Brass & Conductor)',
    relatedCourses: ['THEO_403']
  },
  davis_film_scoring: {
    id: 'davis_film_scoring',
    title: 'Complete Guide to Film Scoring (1999)',
    author: 'Richard Davis',
    discipline: 'post_tonal_orchestration',
    driveUrl: 'https://drive.google.com/file/d/1_oASMR6Qis-kYNtbnBkzWCPUHVqv8ifq/view',
    kind: 'pdf',
    coverageSummary: 'Parts I–V, Ch. 1–23 (pp. 15–363: Spotting, Dialogue Frequency Carving, Sync & Psychology)',
    relatedCourses: ['THEO_403']
  },

  // ---- 4. Jazz Harmony, Modal Theory, Arranging & Improvisation ----
  berklee_harmony_1: {
    id: 'berklee_harmony_1',
    title: 'Berklee College of Music — Harmony 1',
    author: 'Berklee Music Theory Faculty',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/1aUckRMNS8L3dgd0iFDqYB8z8gF6fyTfT/view',
    kind: 'pdf',
    coverageSummary: 'Diatonic chords, functional roles, chord-scale alignment & foundational harmonic syntax',
    relatedCourses: ['THEO_203']
  },
  berklee_harmony_4: {
    id: 'berklee_harmony_4',
    title: 'Berklee College of Music — Harmony 4',
    author: 'Berklee Music Theory Faculty',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/1HYYmF7eZU0x3VTSdo5qrIEWGzR4ChBKA/view',
    kind: 'pdf',
    coverageSummary: 'Ch. 1–8 (pp. 1–60: Modal Harmony, Modal Interchange, Polychords & Constant Structure)',
    relatedCourses: ['THEO_303']
  },
  harmonia_berklee: {
    id: 'harmonia_berklee',
    title: 'Harmonia — Berklee',
    author: 'Berklee Jazz Harmony Archive',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/1-bBP14DPrIhDH8QdKb3fBE_eiWISRWHH/view',
    kind: 'pdf',
    coverageSummary: 'Applied chord-scale functions, harmonic rhythm & contemporary jazz progression taxonomy',
    relatedCourses: ['THEO_203', 'THEO_303']
  },
  berklee_blues_songwriting: {
    id: 'berklee_blues_songwriting',
    title: 'Berklee Blues Progression in Songwriting',
    author: 'Berklee Songwriting / Harmony',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/1sd1l1vVCdPIzfGUe_7qOngzL6dfEOnHD/view',
    kind: 'pdf',
    coverageSummary: 'Lesson 36: Major Blues Over Progressions (pp. 98–101) & turnaround substitutions',
    relatedCourses: ['THEO_203']
  },
  nettles_graf: {
    id: 'nettles_graf',
    title: 'The Chord Scale Theory & Jazz Harmony',
    author: 'Barrie Nettles & Richard Graf',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/1_d0l5zuEWPLY02xnMEHfVIWS3CLXF6EO/view',
    kind: 'pdf',
    coverageSummary: 'Intro & Ch. 1–5 (pp. 11–112: Available Tensions vs. Avoid Notes, V7/X, Minor Keys & Blues)',
    relatedCourses: ['THEO_101', 'THEO_203']
  },
  mi_harmony: {
    id: 'mi_harmony',
    title: 'Musicians Institute — Harmony & Theory',
    author: 'Carl Schroeder & Keith Wyatt (Musicians Institute)',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/1WtIvWNtKpZhHtGSQoJHTnzdRWn1FvjSz/view',
    kind: 'pdf',
    coverageSummary: 'Parts I–III, Ch. 1–24 (Pitch, Rhythm, Triads, 7ths, Modes, Secondary Dominants & Symmetrical Scales)',
    relatedCourses: ['THEO_101', 'THEO_203', 'AURL_301']
  },
  red_book_jazz: {
    id: 'red_book_jazz',
    title: 'The Red Book (Jazz Theory)',
    author: 'Jazz Theory & Keyboard Reference',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/1hMeOC0FJtUVGx-0FVN-dcLaXfVLXFN31/view',
    kind: 'pdf',
    coverageSummary: 'Part One (pp. 1–8: Chord Construction, Embellishment & Approach) & Part Two (Transcribed Solos)',
    relatedCourses: ['THEO_203']
  },
  pete_thomas_composition: {
    id: 'pete_thomas_composition',
    title: 'Composition, Orchestration and Arranging / Jazz Theory',
    author: 'Pete Thomas',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/1xSNYA7LqGbzAU7g8nyEulJhIWl3IJb_B/view',
    kind: 'pdf',
    coverageSummary: 'Jazz Theory, Reharmonisation, Block Voicing, Motif Development & Composing to Picture',
    relatedCourses: ['THEO_303', 'THEO_403']
  },
  modal_jazz_vol_1: {
    id: 'modal_jazz_vol_1',
    title: 'Modal Jazz Composition & Harmony — Vol. 1',
    author: 'Ron Miller',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/1FFnSFziD5sPHsOJ7n0vHPuWV0vxOgwT8/view',
    kind: 'pdf',
    coverageSummary: 'Modal color scales, characteristic pitches & chord-voicing taxonomy (image-only scan)',
    imageOnlyScan: true,
    relatedCourses: ['THEO_303']
  },
  modal_jazz_vol_2: {
    id: 'modal_jazz_vol_2',
    title: 'Modal Jazz Composition & Harmony — Vol. 2',
    author: 'Ron Miller',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/1XswrmRWGdn3Y9osubPail0L0McWP1qs9/view',
    kind: 'pdf',
    coverageSummary: 'Ch. I (Melody & Source Materials, pp. 10–42) & Reharmonization / Appendices I–III (pp. 110–134)',
    relatedCourses: ['THEO_303']
  },
  dobbins_arranging: {
    id: 'dobbins_arranging',
    title: 'Jazz Arranging and Composing: A Linear Approach',
    author: 'Bill Dobbins',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/11cDtTRFqYF_RptiACUOZIosdS5Du4qEZ/view',
    kind: 'pdf',
    coverageSummary: 'Ch. 1–7 & Appendices I–III (pp. 10–149: Linear Harmony & 2/3/4/5-Horn Ensemble Writing)',
    relatedCourses: ['THEO_303']
  },
  liebman_chromatic: {
    id: 'liebman_chromatic',
    title: 'A Chromatic Approach to Jazz Harmony and Melody',
    author: 'Dave Liebman',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/1-tM-Yzfo-A0OtVSMQ1qLCg-0_wXfMbeH/view',
    kind: 'pdf',
    coverageSummary: 'Parts One & Two, Ch. I–XVII (pp. 11–172: Chromatic Superimposition, Reharmonization & Lines)',
    relatedCourses: ['THEO_303']
  },
  campbell_expansions: {
    id: 'campbell_expansions',
    title: 'Expansions',
    author: 'Gary Campbell',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/1hGqcghNCENDjo-Cl0s1ptisUoa1zGATy/view',
    kind: 'pdf',
    coverageSummary: 'Ch. 1–7 (pp. 7–46: Altered Pentatonics, Triad Pairs, Augmented/Tritone Scales & Interval Sets)',
    relatedCourses: ['THEO_303']
  },
  augmented_scale_jazz: {
    id: 'augmented_scale_jazz',
    title: 'The Augmented Scale in Jazz',
    author: 'Walt Weiskopf & Ramon Ricker',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/113IbylYBYcKukB90lhtHch-VdRyZgbKg/view',
    kind: 'pdf',
    coverageSummary: 'pp. 3–59 (Symmetrical Hexatonic Augmented Construction, Historical Usage & Etudes)',
    relatedCourses: ['THEO_303']
  },
  six_dim_4_psg: {
    id: 'six_dim_4_psg',
    title: '6 Diminished 4 PSG (Barry Harris System for E9 & C6 Pedal Steel)',
    author: 'Pedal Steel Adaptation Treatise',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/1zUhwB4at3dPP4DMSy-PEXyuijrHuti7b/view',
    kind: 'pdf',
    coverageSummary: 'Entire 6p treatise: E9 & C6 4-string tabs for Major/Minor 6th-Diminished alternating inversions',
    relatedCourses: ['THEO_203']
  },
  coker_how_to_practice: {
    id: 'coker_how_to_practice',
    title: 'How to Practice Jazz',
    author: 'Jerry Coker',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/1KGDOHRcKf6A96Brc7drbhC0tJla2-vTZ/view',
    kind: 'pdf',
    coverageSummary: 'Ch. 1–3+ (pp. 37+: Early/Middle/Latter Session Blocks & Replacement/Turnover Spaced Archive)',
    relatedCourses: ['AURL_101', 'THEO_610']
  },
  coker_complete_method: {
    id: 'coker_complete_method',
    title: 'The Complete Method for Improvisation',
    author: 'Jerry Coker',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/10XhC6IaPknc-OgDdK0wgHIeW7Yi4HqeG/view',
    kind: 'pdf',
    coverageSummary: 'Ch. 1–6 (pp. 11–91: The Six Vehicles & Ch. 2 "The Interminable" Modal Color-Tone Method, pp. 47–65)',
    relatedCourses: ['THEO_101', 'THEO_302', 'THEO_604']
  },
  coker_patterns_for_jazz: {
    id: 'coker_patterns_for_jazz',
    title: 'Patterns for Jazz',
    author: 'Jerry Coker, Jimmy Casale, Gary Campbell & Jerry Greene',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/1kNdpZWFmOrYDL-XcYyqGKIbavI5ty1my/view',
    kind: 'pdf',
    coverageSummary: 'Patterns 1–326 (pp. 4–172: Diatonic, ii–V–I, Polychords, Fourths & Symmetrical Patterns)',
    relatedCourses: ['AURL_202', 'THEO_303', 'AURL_301']
  },
  coker_folder: {
    id: 'coker_folder',
    title: 'Jerry Coker Folder (Drive Archive)',
    author: 'Jerry Coker',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/drive/folders/1-RSmZRHXzcvJpYsBaAJUi_4kGmrpzZOJ',
    kind: 'folder',
    coverageSummary: 'Complete Coker jazz improvisation, practice methodology & pattern library folder',
    relatedCourses: ['THEO_101', 'AURL_202']
  },
  bergonzi_vol1: {
    id: 'bergonzi_vol1',
    title: 'Inside Improvisation Vol. 1: Melodic Structures',
    author: 'Jerry Bergonzi',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/1aoA1e3PlzH0kUmeIk2HQMfHvu_0UqYNp/view',
    kind: 'pdf',
    coverageSummary: 'Section III "Visualization" & Block Chord Visualization (p. 87) + 4-note permutive cells',
    relatedCourses: ['AURL_101', 'AURL_202']
  },
  bergonzi_vol4: {
    id: 'bergonzi_vol4',
    title: 'Inside Improvisation Vol. 4: Melodic Rhythms',
    author: 'Jerry Bergonzi',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/1_dTDdFXQHBjcJHERbevHfcEWtdJMNlWJ/view',
    kind: 'pdf',
    coverageSummary: 'Ch. 1–22 (pp. 11–91: Notes per Bar, Consecutive Eighths, Triplets, Hemiolas, Polymeters & Time Zones)',
    relatedCourses: ['AURL_302']
  },
  reeves_creative_jazz: {
    id: 'reeves_creative_jazz',
    title: 'Creative Jazz Improvisation',
    author: 'Scott D. Reeves',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/1PLCQgg81H4OJjl3NYGT_AhQdIfgHsxg4/view',
    kind: 'pdf',
    coverageSummary: 'Ch. 9–11 & Appendices I–V (pp. 131–165+: Sectional Forms, Coltrane Substitutions & Free Forms)',
    relatedCourses: ['THEO_302', 'THEO_604']
  },
  aebersold_how_to_play: {
    id: 'aebersold_how_to_play',
    title: 'How to Play Jazz and Improvise (Vol. 1)',
    author: 'Jamey Aebersold',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/1xj4i5OC1gS1oMlFi0XmWBLd-j0cfz_xU/view',
    kind: 'pdf',
    coverageSummary: 'Ear Training & "What Does \'To Hear\' Really Mean?" (pp. 25–28), Tension/Release (pp. 43–45) & Scale Syllabus',
    relatedCourses: ['THEO_101', 'AURL_101']
  },
  aebersold_playing_the_blues: {
    id: 'aebersold_playing_the_blues',
    title: 'Playing the Blues',
    author: 'Jamey Aebersold',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/1qN4TfRJex9pE2dBQ3dRAEEC2ZlPvGULm/view',
    kind: 'pdf',
    coverageSummary: 'Book-closed blues form internalization, seventh-chord resolution & call-and-response ear drills',
    relatedCourses: ['AURL_101', 'THEO_203']
  },
  aebersold_handbook: {
    id: 'aebersold_handbook',
    title: 'Aebersold Jazz Handbook: Tips for Learning a New Tune',
    author: 'Jamey Aebersold',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/1AX5A2Tbkqrxjrt4Ki_NXC4y-MP3F8uRK/view',
    kind: 'pdf',
    coverageSummary: 'Standard tune memorization procedures, transposition workflow & practice checklists',
    relatedCourses: ['AURL_202']
  },
  aebersold_folder: {
    id: 'aebersold_folder',
    title: 'Jamey Aebersold — Jazz Play Along Vols. 1–110 (Folder)',
    author: 'Jamey Aebersold',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/drive/folders/1dd4g1xLmZ45fFf6IQzftTr2oJFFzYvWs',
    kind: 'folder',
    coverageSummary: 'Complete 110-volume play-along archive for book-closed root finding & standard repertoire drills',
    relatedCourses: ['AURL_101', 'AURL_202']
  },
  mehegan_tonal_rhythmic: {
    id: 'mehegan_tonal_rhythmic',
    title: 'Tonal and Rhythmic Principles — Jazz Improvisation I',
    author: 'John Mehegan',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/file/d/18oQFHfbzKENc5LvH3RF7ZWCIZYivZn5i/view',
    kind: 'pdf',
    coverageSummary: 'Sections I–IV, Lessons 1–30 (pp. 7–46: Ear–Eye–Hand Rules 1–6, The Sixty Chords & 12-Key Standards)',
    relatedCourses: ['AURL_101', 'AURL_201', 'AURL_301']
  },

  // ---- 5. Ear Training, Applied Instrument & Pedal Steel Reference ----
  ear_training_manual: {
    id: 'ear_training_manual',
    title: 'Ear Training Manual for Musicians',
    author: 'Conservatory Aural Skills Press',
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/file/d/1hbCwlwDZ1UgAL5vMVjRCmfjvv2KIZXox/view',
    kind: 'pdf',
    coverageSummary: 'Section II (Simple Intervals & Root-Position Triads) & Ch. 5–7 (Harmonic Dictation)',
    relatedCourses: ['AURL_101']
  },
  jazz_ear_training: {
    id: 'jazz_ear_training',
    title: 'Jazz Ear Training',
    author: 'Jazz Aural Pedagogy Archive',
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/file/d/135bgbxXU-ppNkHAyqigqa73a6fH8y893/view',
    kind: 'pdf',
    coverageSummary: '7th-chord quality dictation, ii–V–I bass movement & tension-note hearing drills',
    relatedCourses: ['AURL_101', 'AURL_201']
  },
  scales_arpeggios_book: {
    id: 'scales_arpeggios_book',
    title: 'Scales and Arpeggios Book',
    author: 'Conservatory Technical Archive',
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/file/d/1GB_BUarx1q4b1FJd6nhVW4J_Lm7Zg1Fo/view',
    kind: 'pdf',
    coverageSummary: 'Systematic major/minor scales, triad arpeggios & 7th-chord inversions across all 12 keys',
    relatedCourses: ['THEO_101']
  },
  solo_jazz_piano_part1: {
    id: 'solo_jazz_piano_part1',
    title: 'Solo Jazz Piano Part 1',
    author: 'Jazz Piano Voicing Compendium',
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/file/d/1KrGArZ8SO5lLRT-EdPnbQOBvTsgvoCwh/view',
    kind: 'pdf',
    coverageSummary: 'Barry Harris 6th-Diminished passing-chord harmonizations & drop-2 solo chord melody mechanics',
    relatedCourses: ['THEO_203']
  },
  hanon: {
    id: 'hanon',
    title: 'The Virtuoso Pianist (Hanon)',
    author: 'Charles-Louis Hanon',
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/file/d/1QKgebrFixDqe2neD5fwOPwuPgkRkLiLn/view',
    kind: 'pdf',
    coverageSummary: 'Parts I–III (Finger independence, rhythmic subdivisions & 12-key pattern fluency)',
    relatedCourses: ['AURL_101']
  },
  modern_method_guitar_1: {
    id: 'modern_method_guitar_1',
    title: 'A Modern Method for Guitar (Berklee) Vol. 1',
    author: 'William Leavitt',
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/file/d/1FImTIu0WTzdoOVXMN1J8NBJJuF5aKgag/view',
    kind: 'pdf',
    coverageSummary: 'Sections I–II (pp. 3–59+: Position sight-reading, movable chord forms & rhythmic discipline)',
    relatedCourses: ['AURL_101']
  },
  modern_method_guitar_2: {
    id: 'modern_method_guitar_2',
    title: 'A Modern Method for Guitar (Berklee) Vol. 2',
    author: 'William Leavitt',
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/file/d/14XANjHRkTjxbs4N88RjSiat1n8jf0Wvf/view',
    kind: 'pdf',
    coverageSummary: 'Higher-position reading, chordal études, altered keys & two-line duet sight-reading',
    relatedCourses: ['AURL_202']
  },
  arban_method: {
    id: 'arban_method',
    title: "Arban's Complete Conservatory Method",
    author: 'Jean-Baptiste Arban',
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/file/d/1AOZJJA5vTed8DerUY-YABxCnBsk3Qg34/view',
    kind: 'pdf',
    coverageSummary: 'Overtone slurs, intervals, arpeggiated études & articulation clarity for brass/ensemble study',
    relatedCourses: ['THEO_403']
  },
  embouchure_fogderud: {
    id: 'embouchure_fogderud',
    title: 'Embouchure Boot Camp Trumpet — Fogderud',
    author: 'Fogderud',
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/file/d/1qeJcBCoy9jaAcf3yjYgbnjXBh_XXMWhF/view',
    kind: 'pdf',
    coverageSummary: 'Brass register mechanics, harmonic partial slotting & endurance for orchestral writing',
    relatedCourses: ['THEO_403']
  },
  c6_essay: {
    id: 'c6_essay',
    title: 'C6 Essay (Pedal Steel)',
    author: 'C6th Pedal Steel Tuning Reference',
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/file/d/1g6bq0rjyaz0YLgTbv7ABix8zILTPSOp_/view',
    kind: 'pdf',
    coverageSummary: 'C6th Pedals 5–8 ("Boo-wah" Night Life pedal), C→B, C→C♯ & A→A♭ levers and combo jazz voicings',
    relatedCourses: ['THEO_203', 'THEO_303']
  },
  across_the_south: {
    id: 'across_the_south',
    title: 'Across the South: Origins and Development',
    author: 'Historical & Vernacular Traditions Reference',
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/file/d/1eNqSTAp2c6Z3n4bzac-_g8lfjXe-rkv2/view',
    kind: 'pdf',
    coverageSummary: 'Historical cultural context of American vernacular, blues & steel-guitar musical traditions',
    relatedCourses: ['THEO_604']
  },
  pat_metheny_songbook: {
    id: 'pat_metheny_songbook',
    title: 'The Pat Metheny Song Book',
    author: 'Pat Metheny',
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/file/d/1c11u8LASeSbmCaL0g-57yuUdRn6eFbY4/view',
    kind: 'pdf',
    coverageSummary: 'Through-composed contemporary jazz forms, modal mixture, slash chords & lyric phrasing models',
    relatedCourses: ['THEO_302', 'THEO_303']
  }
};

export function getLibrarySource(id: LibrarySourceId): LibrarySourceRecord {
  return GUIDED_READING_LIBRARY[id];
}

export function getAllLibrarySources(): LibrarySourceRecord[] {
  return Object.values(GUIDED_READING_LIBRARY);
}

export function getLibrarySourcesByDiscipline(
  discipline: LibraryDiscipline
): LibrarySourceRecord[] {
  return getAllLibrarySources().filter(s => s.discipline === discipline);
}

export function getLibrarySourcesForCourse(courseId: MmCourseId): LibrarySourceRecord[] {
  return getAllLibrarySources().filter(s => s.relatedCourses.includes(courseId));
}

export function searchLibrarySources(query: string): LibrarySourceRecord[] {
  const q = query.trim().toLowerCase();
  if (!q) return getAllLibrarySources();
  return getAllLibrarySources().filter(
    s =>
      s.title.toLowerCase().includes(q) ||
      s.author.toLowerCase().includes(q) ||
      s.coverageSummary.toLowerCase().includes(q) ||
      s.relatedCourses.some(c => c.toLowerCase().includes(q))
  );
}
