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
  | 'pat_metheny_songbook'
  // 6. v2 Expanded & Archive-Linked Additions
  | 'gerou_lusk_notation'
  | 'richman_sight_reading'
  | 'piston_counterpoint'
  | 'norden_fugue'
  | 'haerle_jazz_language'
  | 'haerle_scales_jazz'
  | 'jaffe_jazz_harmony'
  | 'kingstone_barry_harris_guitar'
  | 'van_eps_harmonic_mechanisms'
  | 'willmott_guitar_voicing'
  | 'levine_jazz_piano'
  | 'dobbins_jazz_piano'
  | 'real_book_vol1'
  | 'new_real_book_sher'
  | 'real_book_blues'
  | 'charlie_christian_master'
  | 'russell_lydian_chromatic'
  | 'slonimsky_thesaurus'
  | 'ricker_pentatonics'
  | 'ricker_fourths'
  | 'russo_jazz_orchestra'
  | 'tagg_popular_music'
  | 'middleton_popular_music'
  | 'temperley_cognition'
  | 'nns_crash_course'
  | 'merle_travis_guitar'
  | 'salzer_structural_hearing'
  | 'hindemith_craft_vol1'
  | 'smith_brindle_serial'
  | 'forsyth_choral_orchestration'
  | 'puckette_electronic_music'
  | 'sampling_theory'
  | 'shure_mic_techniques'
  | 'marks_game_audio'
  | 'jarrett_koln_concert'
  | 'beethoven_violin_music'
  | 'baker_beach_bernard'
  | 'mauleon_salsa_guidebook'
  | 'latin_jazz_piano_technique'
  | 'carnatic_melakarta_forms'
  | 'mcclain_ancient_cosmology'
  | 'celtic_corpus_vallely'
  | 'oneill_dance_music'
  | 'oswald_caledonian_companion'
  | 'oxford_history_dictionary'
  | 'roberts_on_learning_music';

export interface LibrarySourceRecord {
  id: LibrarySourceId;
  title: string;
  author: string;
  discipline: LibraryDiscipline;
  driveUrl: string;
  kind: 'pdf' | 'folder' | 'notebook';
  coverageSummary: string;
  offlinePath?: string;
  isV2Addition?: boolean;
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
    offlinePath: '10 / Levitin, Daniel J - This Is Your Brain on Music.pdf',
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
    offlinePath: '11 / Ericsson et al - Deliberate Practice in Expert Performance (1993).pdf',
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
    offlinePath: '01 / Lerdahl & Jackendoff - A Generative Theory of Tonal Music.pdf',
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
    offlinePath: '10 / Deliege & Wiggins - Musical Creativity.pdf',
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
    offlinePath: '01 / Aldwell & Schachter - Harmony and Voice Leading (3rd Ed).pdf',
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
    offlinePath: '01 / Schenker, Heinrich - Harmony.pdf',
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
    offlinePath: '01 / Schoenberg, Arnold - Theory of Harmony.pdf',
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
    offlinePath: '01 / Schoenberg, Arnold - Structural Functions of Harmony.pdf',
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
    offlinePath: '02 / Caplin, William - Classical Form.pdf',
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
    offlinePath: '02 / Kennan, Kent - Counterpoint (4th Ed).pdf',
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
    offlinePath: '11 / Hindemith, Paul - Elementary Training for Musicians.pdf',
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
    offlinePath: '02 / Messiaen, Olivier - The Technique of My Musical Language.pdf',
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
    offlinePath: '02 / Cope, David - Techniques of the Contemporary Composer.pdf',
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
    offlinePath: '02 / Adler, Samuel - The Study of Orchestration (2nd Ed).pdf',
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
    offlinePath: '01 / Nettles & Graf - The Chord Scale Theory and Jazz Harmony.pdf',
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
    offlinePath: '01 / Musicians Institute - Harmony and Theory.pdf',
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
    offlinePath: '02 / Dobbins, Bill - Jazz Arranging and Composing.pdf',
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
    title: 'Across the South: Steel Guitar in Western Swing',
    author: 'R. Guy S. Cundell',
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/file/d/1eNqSTAp2c6Z3n4bzac-_g8lfjXe-rkv2/view',
    kind: 'pdf',
    offlinePath: '06 / Cundell, R Guy S - Across the South (Steel Guitar in Western Swing).pdf',
    coverageSummary: 'History, harmonic syntax & pedal/non-pedal steel guitar performance practice in Western Swing',
    relatedCourses: ['THEO_304', 'THEO_604']
  },
  pat_metheny_songbook: {
    id: 'pat_metheny_songbook',
    title: 'The Pat Metheny Song Book',
    author: 'Pat Metheny',
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/file/d/1c11u8LASeSbmCaL0g-57yuUdRn6eFbY4/view',
    kind: 'pdf',
    offlinePath: '04 / Metheny, Pat - The Pat Metheny Song Book.pdf',
    coverageSummary: 'Through-composed contemporary jazz forms, modal mixture, slash chords & lyric phrasing models',
    relatedCourses: ['THEO_302', 'THEO_303', 'AURL_301', 'AURL_302']
  },

  // ---- 6. v2 Expanded & Archive-Linked Corpus (Wi-Fi-Free iPad Archive Map) ----
  gerou_lusk_notation: {
    id: 'gerou_lusk_notation',
    title: 'Essential Dictionary of Music Notation',
    author: 'Tom Gerou & Linda Lusk',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/drive/search?q=Gerou%20Lusk%20Essential%20Dictionary%20of%20Music%20Notation',
    kind: 'pdf',
    offlinePath: '01 / Gerou & Lusk - Essential Dictionary of Music Notation.pdf',
    isV2Addition: true,
    coverageSummary: 'Professional stem/beaming rules, chord symbol nomenclature & rhythm-section engraving standards',
    relatedCourses: ['THEO_101', 'THEO_403']
  },
  richman_sight_reading: {
    id: 'richman_sight_reading',
    title: 'Super Sight-Reading Secrets',
    author: 'Howard Richman',
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/drive/search?q=Richman%20Super%20Sight-Reading%20Secrets',
    kind: 'pdf',
    offlinePath: '11 / Richman, Howard - Super Sight-Reading Secrets.pdf',
    isV2Addition: true,
    coverageSummary: 'Systematic breadth sight-reading, tactile neck orientation without looking & rhythmic chunking',
    relatedCourses: ['AURL_101']
  },
  piston_counterpoint: {
    id: 'piston_counterpoint',
    title: 'Counterpoint (1970)',
    author: 'Walter Piston',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/drive/search?q=Piston%20Walter%20Counterpoint%201970',
    kind: 'pdf',
    offlinePath: '02 / Piston, Walter - Counterpoint (1970).pdf',
    isV2Addition: true,
    coverageSummary: 'Free tonal two- and three-voice linear counterpoint, motivic imitation & harmonic rhythm',
    relatedCourses: ['THEO_202']
  },
  norden_fugue: {
    id: 'norden_fugue',
    title: 'Foundation Studies in Fugue',
    author: 'Hugo Norden',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/drive/search?q=Norden%20Hugo%20Foundation%20Studies%20in%20Fugue',
    kind: 'pdf',
    offlinePath: '02 / Norden, Hugo - Foundation Studies in Fugue.pdf',
    isV2Addition: true,
    coverageSummary: 'Systematic Baroque fugue construction: tonal answers, countersubjects, episodes & stretto',
    relatedCourses: ['THEO_202']
  },
  haerle_jazz_language: {
    id: 'haerle_jazz_language',
    title: 'The Jazz Language',
    author: 'Dan Haerle',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/drive/search?q=Haerle%20Dan%20The%20Jazz%20Language',
    kind: 'pdf',
    offlinePath: '03 / Haerle, Dan - The Jazz Language.pdf',
    isV2Addition: true,
    coverageSummary: 'Chromatic/diatonic chord-scale theory, modal interchange, upper structures & substitutions',
    relatedCourses: ['THEO_203']
  },
  haerle_scales_jazz: {
    id: 'haerle_scales_jazz',
    title: 'Scales for Jazz Improvisation',
    author: 'Dan Haerle',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/drive/search?q=Haerle%20Dan%20Scales%20for%20Jazz%20Improvisation',
    kind: 'pdf',
    offlinePath: '03 / Haerle, Dan - Scales for Jazz Improvisation.pdf',
    isV2Addition: true,
    coverageSummary: 'All-key modal, diminished, whole-tone & altered scale-chord drill matrix',
    relatedCourses: ['AURL_301', 'AURL_302']
  },
  jaffe_jazz_harmony: {
    id: 'jaffe_jazz_harmony',
    title: 'Jazz Harmony',
    author: 'Andy Jaffe',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/drive/search?q=Jaffe%20Andy%20Jazz%20Harmony',
    kind: 'pdf',
    offlinePath: '01 / Jaffe, Andy - Jazz Harmony.pdf',
    isV2Addition: true,
    coverageSummary: 'Tonic/subdominant/dominant jazz syntax, turnarounds, tritone/backdoor subs & Coltrane changes',
    relatedCourses: ['THEO_203']
  },
  kingstone_barry_harris_guitar: {
    id: 'kingstone_barry_harris_guitar',
    title: 'The Barry Harris Harmonic Method for Guitar',
    author: 'Alan Kingstone',
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/drive/search?q=Kingstone%20Alan%20Barry%20Harris%20Guitar',
    kind: 'pdf',
    offlinePath: '06 / Kingstone, Alan - The Barry Harris Harmonic Method for Guitar.pdf',
    isV2Addition: true,
    coverageSummary: 'Maj6/Min6 diminished 8-chord scale movement, borrowed dim tones & string-set drops for steel/guitar',
    relatedCourses: ['THEO_203']
  },
  van_eps_harmonic_mechanisms: {
    id: 'van_eps_harmonic_mechanisms',
    title: 'Harmonic Mechanisms for Guitar',
    author: 'George Van Eps',
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/drive/search?q=Van%20Eps%20George%20Harmonic%20Mechanisms',
    kind: 'pdf',
    offlinePath: '06 / Van Eps, George - Harmonic Mechanisms for Guitar.pdf',
    isV2Addition: true,
    coverageSummary: 'Triad voice-leading, 5th-string & inner-voice contrapuntal lap-mechanics transferable directly to E9/C6 steel',
    relatedCourses: ['THEO_203', 'AURL_201', 'AURL_202']
  },
  willmott_guitar_voicing: {
    id: 'willmott_guitar_voicing',
    title: 'Complete Book of Harmony, Theory and Voicing for Guitar',
    author: 'Bret Willmott',
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/drive/search?q=Willmott%20Bret%20Complete%20Book%20of%20Harmony',
    kind: 'pdf',
    offlinePath: '06 / Willmott, Bret - Complete Book of Harmony, Theory and Voicing for Guitar.pdf',
    isV2Addition: true,
    coverageSummary: 'Four-part closed, drop-2, drop-3 & spread voicing matrices across fretboard string groups',
    relatedCourses: ['THEO_203']
  },
  levine_jazz_piano: {
    id: 'levine_jazz_piano',
    title: 'The Jazz Piano Book',
    author: 'Mark Levine',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/drive/search?q=Levine%20Mark%20The%20Jazz%20Piano%20Book',
    kind: 'pdf',
    offlinePath: '05 / Levine, Mark - The Jazz Piano Book.pdf',
    isV2Addition: true,
    coverageSummary: 'Ch. 1–7: 3-note shells, rootless 3–7–9–13 A/B voicings, So What chords & modal harmony',
    relatedCourses: ['AURL_201', 'AURL_202']
  },
  dobbins_jazz_piano: {
    id: 'dobbins_jazz_piano',
    title: 'A Creative Approach to Jazz Piano Harmony',
    author: 'Bill Dobbins',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/drive/search?q=Dobbins%20Bill%20Creative%20Approach%20Jazz%20Piano',
    kind: 'pdf',
    offlinePath: '05 / Dobbins, Bill - A Creative Approach to Jazz Piano Harmony.pdf',
    isV2Addition: true,
    coverageSummary: 'Symmetric, quartal, polychordal & diatonic 12-key voicing fluency + Bill Evans/Monk/Hancock solos',
    relatedCourses: ['AURL_201', 'AURL_202', 'AURL_301', 'AURL_302']
  },
  real_book_vol1: {
    id: 'real_book_vol1',
    title: 'The Real Book of Jazz Vol. I (C) & Chick Corea Classics',
    author: 'Hal Leonard / Bill Dobbins',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/drive/search?q=The%20Real%20Book%20of%20Jazz%20Vol%20I',
    kind: 'pdf',
    offlinePath: '04 / The Real Book of Jazz Vol I (C).pdf',
    isV2Addition: true,
    coverageSummary: 'Tier 1–2 Repertoire & Transcription Lab: 10 standards/blues heads + Chick Corea & Monk lead analyses',
    relatedCourses: ['AURL_201', 'AURL_202', 'AURL_301', 'AURL_302']
  },
  new_real_book_sher: {
    id: 'new_real_book_sher',
    title: 'The New Real Book',
    author: 'Chuck Sher',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/drive/search?q=Sher%20Chuck%20The%20New%20Real%20Book',
    kind: 'pdf',
    offlinePath: '04 / Sher, Chuck - The New Real Book (THEBOOK).pdf',
    isV2Addition: true,
    coverageSummary: 'Modern standards, Roman-numeral/guide-tone dissection & contemporary bass/chord charts',
    relatedCourses: ['AURL_201', 'AURL_202']
  },
  real_book_blues: {
    id: 'real_book_blues',
    title: 'The Real Book of Blues & Monk Originals',
    author: 'Hal Leonard / Thelonious Monk',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/drive/search?q=The%20Real%20Book%20of%20Blues',
    kind: 'pdf',
    offlinePath: '04 / Hal Leonard - The Real Book of Blues.pdf',
    isV2Addition: true,
    coverageSummary: '12-bar/minor/jazz-blues archetypes + Monk harmonic idiosyncrasies for Repertoire Lab',
    relatedCourses: ['AURL_201', 'AURL_202', 'AURL_301', 'AURL_302']
  },
  charlie_christian_master: {
    id: 'charlie_christian_master',
    title: 'Charlie Christian: Jazz Master',
    author: 'Charlie Christian',
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/drive/search?q=Charlie%20Christian%20Jazz%20Master',
    kind: 'pdf',
    offlinePath: '06 / Christian, Charlie - Jazz Master.pdf',
    isV2Addition: true,
    coverageSummary: 'Foundational swing linear chord-tone arpeggiation & rhythm-changes vocabulary on single-string/6th grips',
    relatedCourses: ['AURL_201', 'AURL_202']
  },
  russell_lydian_chromatic: {
    id: 'russell_lydian_chromatic',
    title: 'The Lydian Chromatic Concept of Tonal Organization',
    author: 'George Russell',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/drive/search?q=George%20Russell%20Lydian%20Chromatic%20Concept',
    kind: 'pdf',
    offlinePath: '02 / Russell, George - The Lydian Chromatic Concept of Tonal Organization.pdf',
    isV2Addition: true,
    coverageSummary: 'Ingoing-to-outgoing tonal gravity spectrum, unity of vertical/horizontal & 7 parent Lydian scales',
    relatedCourses: ['THEO_303']
  },
  slonimsky_thesaurus: {
    id: 'slonimsky_thesaurus',
    title: 'Thesaurus of Scales and Melodic Patterns',
    author: 'Nicolas Slonimsky',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/drive/search?q=Slonimsky%20Nicolas%20Thesaurus%20of%20Scales',
    kind: 'pdf',
    offlinePath: '01 / Slonimsky, Nicolas - Thesaurus of Scales and Melodic Patterns.pdf',
    isV2Addition: true,
    coverageSummary: 'Equal octave divisions (tritone, ditone, sesquitone), interpolation, ultrapolation & infrapolation',
    relatedCourses: ['THEO_303', 'THEO_401']
  },
  ricker_pentatonics: {
    id: 'ricker_pentatonics',
    title: 'Pentatonic Scales for Jazz Improvisation',
    author: 'Ramon Ricker',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/drive/search?q=Ricker%20Ramon%20Pentatonic%20Scales%20for%20Jazz',
    kind: 'pdf',
    offlinePath: '03 / Ricker, Ramon - Pentatonic Scales for Jazz Improvisation.pdf',
    isV2Addition: true,
    coverageSummary: 'Upper-structure pentatonic superimposition & non-diatonic linear shifting across altered dominants',
    relatedCourses: ['THEO_303']
  },
  ricker_fourths: {
    id: 'ricker_fourths',
    title: 'Technique Development in Fourths',
    author: 'Ramon Ricker',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/drive/search?q=Ricker%20Ramon%20Technique%20Development%20in%20Fourths',
    kind: 'pdf',
    offlinePath: '03 / Ricker, Ramon - Technique Development in Fourths.pdf',
    isV2Addition: true,
    coverageSummary: 'Quartal cell patterns, intervallic leaps & wide non-tertian voice shapes across 12 keys',
    relatedCourses: ['THEO_303']
  },
  russo_jazz_orchestra: {
    id: 'russo_jazz_orchestra',
    title: 'Composing for the Jazz Orchestra',
    author: 'William Russo',
    discipline: 'post_tonal_orchestration',
    driveUrl: 'https://drive.google.com/drive/search?q=Russo%20William%20Composing%20for%20the%20Jazz%20Orchestra',
    kind: 'pdf',
    offlinePath: '02 / Russo, William - Composing for the Jazz Orchestra.pdf',
    isV2Addition: true,
    coverageSummary: 'Full ensemble density, shout choruses, brass/reed counterpoint & open-position big-band soli orchestration',
    relatedCourses: ['THEO_303', 'THEO_403']
  },
  tagg_popular_music: {
    id: 'tagg_popular_music',
    title: 'Analysing Popular Music: Theory, Method and Practice',
    author: 'Philip Tagg',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/drive/search?q=Tagg%20Philip%20Analysing%20Popular%20Music',
    kind: 'pdf',
    offlinePath: '01 / Tagg, Philip - Analysing Popular Music.pdf',
    isV2Addition: true,
    coverageSummary: 'Musemes, groove/timbre as structural parameters, vocal delivery & moving beyond classical score-centric bias',
    relatedCourses: ['THEO_304']
  },
  middleton_popular_music: {
    id: 'middleton_popular_music',
    title: 'Popular Music Vol. 2: Theory and Method',
    author: 'Richard Middleton',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/drive/search?q=Middleton%20Popular%20Music%20Vol%202%20Theory%20and%20Method',
    kind: 'pdf',
    offlinePath: '01 / Middleton - Popular Music Vol 2 Theory and Method.pdf',
    isV2Addition: true,
    coverageSummary: 'Vernacular semiotics, structural repetition, riff syntax & studio production as compositional architecture',
    relatedCourses: ['THEO_304']
  },
  temperley_cognition: {
    id: 'temperley_cognition',
    title: 'The Cognition of Basic Musical Structures',
    author: 'David Temperley',
    discipline: 'pedagogy_cognition',
    driveUrl: 'https://drive.google.com/drive/search?q=Temperley%20David%20Cognition%20of%20Basic%20Musical%20Structures',
    kind: 'pdf',
    offlinePath: '01 / Temperley, David - The Cognition of Basic Musical Structures.pdf',
    isV2Addition: true,
    coverageSummary: 'Computational preference-rule models for meter, key-finding, rock harmony (♭VII–IV–I) & African rhythm',
    relatedCourses: ['THEO_304', 'THEO_602', 'THEO_604']
  },
  nns_crash_course: {
    id: 'nns_crash_course',
    title: 'Nashville Number System (NNS) Crash Course & Rhythm Section Guides',
    author: 'Conservatory Studio Reference',
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/drive/search?q=Nashville%20Number%20System%20Crash%20Course',
    kind: 'pdf',
    offlinePath: '11 / Nashville Number System (NNS) Crash Course.pdf',
    isV2Addition: true,
    coverageSummary: 'Real-time Nashville Number System transposition, diamond sustains, pushes, split bars & studio charting',
    relatedCourses: ['THEO_304']
  },
  merle_travis_guitar: {
    id: 'merle_travis_guitar',
    title: 'The Guitar of Merle Travis',
    author: 'Merle Travis',
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/drive/search?q=The%20Guitar%20of%20Merle%20Travis',
    kind: 'pdf',
    offlinePath: '06 / Travis, Merle - The Guitar of Merle Travis.pdf',
    isV2Addition: true,
    coverageSummary: 'Alternating thumb-bass country voice leading & American roots picking mechanics',
    relatedCourses: ['THEO_304']
  },
  salzer_structural_hearing: {
    id: 'salzer_structural_hearing',
    title: 'Structural Hearing: Tonal Coherence in Music (Vols. 1 & 2)',
    author: 'Felix Salzer',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/drive/search?q=Salzer%20Felix%20Structural%20Hearing',
    kind: 'pdf',
    offlinePath: '01 / Salzer, Felix - Structural Hearing Vol 1.pdf + Vol 2.pdf',
    isV2Addition: true,
    coverageSummary: 'Primary graphing text: Stufen vs. voice-leading chords, prolongation & 500+ reductions from Machaut to Bartók',
    relatedCourses: ['THEO_402', 'THEO_601']
  },
  hindemith_craft_vol1: {
    id: 'hindemith_craft_vol1',
    title: 'The Craft of Musical Composition (Vol. 1)',
    author: 'Paul Hindemith',
    discipline: 'post_tonal_orchestration',
    driveUrl: 'https://drive.google.com/drive/search?q=Hindemith%20Paul%20The%20Craft%20of%20Musical%20Composition',
    kind: 'pdf',
    offlinePath: '02 / Hindemith, Paul - The Craft of Musical Composition.pdf',
    isV2Addition: true,
    coverageSummary: 'Acoustic post-tonal Series 1 & Series 2, two-voice framework, harmonic fluctuation & degree progression',
    relatedCourses: ['THEO_401']
  },
  smith_brindle_serial: {
    id: 'smith_brindle_serial',
    title: 'Serial Composition',
    author: 'Reginald Smith Brindle',
    discipline: 'post_tonal_orchestration',
    driveUrl: 'https://drive.google.com/drive/search?q=Smith%20Brindle%20Reginald%20Serial%20Composition',
    kind: 'pdf',
    offlinePath: '02 / Smith Brindle, Reginald - Serial Composition.pdf',
    isV2Addition: true,
    coverageSummary: 'Dedicated 12-tone melodic, harmonic, and polyphonic serial counterpoint craft',
    relatedCourses: ['THEO_401']
  },
  forsyth_choral_orchestration: {
    id: 'forsyth_choral_orchestration',
    title: 'Choral Orchestration',
    author: 'Cecil Forsyth',
    discipline: 'post_tonal_orchestration',
    driveUrl: 'https://drive.google.com/drive/search?q=Forsyth%20Cecil%20Choral%20Orchestration',
    kind: 'pdf',
    offlinePath: '02 / Forsyth, Cecil - Choral Orchestration.pdf',
    isV2Addition: true,
    coverageSummary: 'Voice-choir tessitura, SATB orchestral doubling & resonant choral-instrumental stratification',
    relatedCourses: ['THEO_403']
  },
  puckette_electronic_music: {
    id: 'puckette_electronic_music',
    title: 'The Theory and Technique of Electronic Music',
    author: 'Miller Puckette',
    discipline: 'post_tonal_orchestration',
    driveUrl: 'https://drive.google.com/drive/search?q=Puckette%20Miller%20Electronic%20Music',
    kind: 'pdf',
    offlinePath: '12 / Puckette, Miller - Theory and Techniques of Electronic Music.pdf',
    isV2Addition: true,
    coverageSummary: 'Wavetable, FM, additive & subtractive synthesis, delay lines, filters & Fourier/FFT spectral acoustics',
    relatedCourses: ['THEO_404']
  },
  sampling_theory: {
    id: 'sampling_theory',
    title: 'Sampling Theory & Digital Signal Architecture',
    author: 'Audio Engineering Reference',
    discipline: 'post_tonal_orchestration',
    driveUrl: 'https://drive.google.com/drive/search?q=Sampling%20Theory%20pdf',
    kind: 'pdf',
    offlinePath: '12 / Sampling Theory.pdf',
    isV2Addition: true,
    coverageSummary: 'Nyquist theorem, aliasing, quantization, convolution & spectral reconstruction in DSP audio',
    relatedCourses: ['THEO_404']
  },
  shure_mic_techniques: {
    id: 'shure_mic_techniques',
    title: 'Microphone Techniques for Music — Studio & Sound Reinforcement',
    author: 'Shure Technical Publications',
    discipline: 'post_tonal_orchestration',
    driveUrl: 'https://drive.google.com/drive/search?q=Shure%20Microphone%20Techniques%20for%20Music',
    kind: 'pdf',
    offlinePath: '12 / Shure - Microphone Techniques for Music Sound Reinforcement.pdf',
    isV2Addition: true,
    coverageSummary: 'Acoustic pickup/mic transducer placement, stereo pairs, phase coherence & cabinet capture',
    relatedCourses: ['THEO_404']
  },
  marks_game_audio: {
    id: 'marks_game_audio',
    title: 'The Complete Guide to Game Audio (2nd Ed.)',
    author: 'Aaron Marks',
    discipline: 'post_tonal_orchestration',
    driveUrl: 'https://drive.google.com/drive/search?q=Marks%20Aaron%20Complete%20Guide%20Game%20Audio',
    kind: 'pdf',
    offlinePath: '12 / Marks, Aaron - The Complete Guide to Game Audio (2nd Ed).pdf',
    isV2Addition: true,
    coverageSummary: 'Nonlinear & adaptive composition: horizontal re-sequencing, vertical remixing & dynamic stems',
    relatedCourses: ['THEO_404']
  },
  jarrett_koln_concert: {
    id: 'jarrett_koln_concert',
    title: 'The Köln Concert (Complete Transcription)',
    author: 'Keith Jarrett',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/drive/search?q=Keith%20Jarrett%20Koln%20Concert%20Transcription',
    kind: 'pdf',
    offlinePath: '05 / Jarrett, Keith - The Koln Concert (Complete Transcription).pdf',
    isV2Addition: true,
    coverageSummary: 'Extended improvised formal architecture, sustained vamp prolongation & large-scale spontaneous arc',
    relatedCourses: ['AURL_401']
  },
  beethoven_violin_music: {
    id: 'beethoven_violin_music',
    title: 'Violin Music of Beethoven (Complete Scores)',
    author: 'Ludwig van Beethoven',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/drive/search?q=Violin%20Music%20of%20Beethoven',
    kind: 'pdf',
    offlinePath: '07 / Beethoven, Ludwig van - Violin Music of Beethoven.pdf',
    isV2Addition: true,
    coverageSummary: 'Classical sonata & variation score-reading and middleground reduction repertoire',
    relatedCourses: ['AURL_401']
  },
  baker_beach_bernard: {
    id: 'baker_beach_bernard',
    title: 'Music Theory in Concept and Practice',
    author: 'James M. Baker, David W. Beach & Jonathan W. Bernard (eds.)',
    discipline: 'classical_harmony_form',
    driveUrl: 'https://drive.google.com/drive/search?q=Baker%20Beach%20Bernard%20Music%20Theory%20in%20Concept%20and%20Practice',
    kind: 'pdf',
    offlinePath: '01 / Baker, Beach & Bernard - Music Theory in Concept and Practice.chm',
    isV2Addition: true,
    coverageSummary: 'Graduate essays bridging advanced Schenkerian prolongation, motif & post-tonal transformational pitch space',
    relatedCourses: ['THEO_601', 'THEO_603']
  },
  mauleon_salsa_guidebook: {
    id: 'mauleon_salsa_guidebook',
    title: 'Salsa Guidebook for Piano and Ensemble',
    author: 'Rebeca Mauleón',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/drive/search?q=Mauleon%20Rebeca%20Salsa%20Guidebook',
    kind: 'pdf',
    offlinePath: '03 / Mauleon, Rebeca - Salsa Guidebook for Piano and Ensemble.pdf',
    isV2Addition: true,
    coverageSummary: '2–3 vs. 3–2 son and rumba clave, montuno/tumbao interlocking & Afro-Cuban timeline polyrhythm',
    relatedCourses: ['THEO_604']
  },
  latin_jazz_piano_technique: {
    id: 'latin_jazz_piano_technique',
    title: 'Latin Jazz Piano Technique',
    author: 'Latin Jazz Anthology',
    discipline: 'jazz_modal_arranging',
    driveUrl: 'https://drive.google.com/drive/search?q=Latin%20Jazz%20Piano%20Technique',
    kind: 'pdf',
    offlinePath: '05 / Latin Jazz Piano Technique.pdf',
    isV2Addition: true,
    coverageSummary: 'Syncopated montuno voicings, clave-aligned bass tumbaos & Afro-Latin harmonic cycles',
    relatedCourses: ['THEO_604']
  },
  carnatic_melakarta_forms: {
    id: 'carnatic_melakarta_forms',
    title: 'Indian Music: The 72-Melakarta System & Carnatic Forms',
    author: 'South Asian Theory Corpus',
    discipline: 'pedagogy_cognition',
    driveUrl: 'https://drive.google.com/drive/search?q=Indian%20Music%20Melas%20Melakarta%20Carnatic',
    kind: 'pdf',
    offlinePath: '09 / Indian Music - Melas (Melakarta System).pdf (+ Carnatic Forms Pt 1–2)',
    isV2Addition: true,
    coverageSummary: 'Complete 72-Melakarta raga taxonomy, Katapayadi indexing & Carnatic kriti/tala formal architecture',
    relatedCourses: ['THEO_604']
  },
  mcclain_ancient_cosmology: {
    id: 'mcclain_ancient_cosmology',
    title: 'Musical Theory and Ancient Cosmology',
    author: 'Ernest G. McClain',
    discipline: 'pedagogy_cognition',
    driveUrl: 'https://drive.google.com/drive/search?q=McClain%20Ernest%20Musical%20Theory%20Ancient%20Cosmology',
    kind: 'pdf',
    offlinePath: '09 / McClain, Ernest G - Musical Theory and Ancient Cosmology.pdf',
    isV2Addition: true,
    coverageSummary: 'Pythagorean tuning matrices, ancient acoustic cosmology & mathematical scale symmetry',
    relatedCourses: ['THEO_604']
  },
  celtic_corpus_vallely: {
    id: 'celtic_corpus_vallely',
    title: 'The Companion to Irish Traditional Music',
    author: 'Fintan Vallely',
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/drive/search?q=Vallely%20Fintan%20Companion%20to%20Irish%20Traditional%20Music',
    kind: 'pdf',
    offlinePath: '09 / Vallely, Fintan - Companion to Irish Traditional Music.pdf',
    isV2Addition: true,
    coverageSummary: 'Gapped hexatonic/pentatonic scales, double-tonic Celtic modal shifts, reels/jigs & ornament rolls',
    relatedCourses: ['THEO_604']
  },
  oneill_dance_music: {
    id: 'oneill_dance_music',
    title: "O'Neill's Dance Music of Ireland (1001 Gems)",
    author: "Capt. Francis O'Neill",
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/drive/search?q=ONeill%20Dance%20Music%20of%20Ireland%201001%20Gems',
    kind: 'pdf',
    offlinePath: '07 / ONeill, Francis - Dance Music of Ireland (1001 Gems).pdf',
    isV2Addition: true,
    coverageSummary: 'Corpus of 1001 traditional Irish double-tonic, Dorian, Mixolydian & Ionian melodies',
    relatedCourses: ['THEO_604']
  },
  oswald_caledonian_companion: {
    id: 'oswald_caledonian_companion',
    title: 'The Caledonian Pocket Companion (Books 1–8)',
    author: 'James Oswald',
    discipline: 'ear_applied_pedal_steel',
    driveUrl: 'https://drive.google.com/drive/search?q=Oswald%20James%20Caledonian%20Pocket%20Companion',
    kind: 'pdf',
    offlinePath: '07 / Oswald, James - Caledonian Pocket Companion Book 1–8.pdf',
    isV2Addition: true,
    coverageSummary: '18th-century Scottish air/reel corpus illustrating hexatonic modulation & traditional variation',
    relatedCourses: ['THEO_604']
  },
  oxford_history_dictionary: {
    id: 'oxford_history_dictionary',
    title: 'The Oxford History of Music (Vols. 1–6) & Oxford Dictionary of Music',
    author: 'Oxford University Press / Michael Kennedy',
    discipline: 'pedagogy_cognition',
    driveUrl: 'https://drive.google.com/drive/search?q=Oxford%20History%20of%20Music%20Dictionary',
    kind: 'pdf',
    offlinePath: '10 / Oxford History of Music Vol 1–6.pdf (+ Dictionary)',
    isV2Addition: true,
    coverageSummary: 'Historical musicology reference, stylistic historiography & scholarly terminology lexicon',
    relatedCourses: ['THEO_605']
  },
  roberts_on_learning_music: {
    id: 'roberts_on_learning_music',
    title: 'On Learning Music (Accelerated Motor Learning)',
    author: 'Howard Roberts',
    discipline: 'pedagogy_cognition',
    driveUrl: 'https://drive.google.com/drive/search?q=Roberts%20Howard%20On%20Learning%20Music',
    kind: 'pdf',
    offlinePath: '11 / Roberts, Howard - On Learning Music.pdf',
    isV2Addition: true,
    coverageSummary: 'Cognitive/motor acceleration, micro-repetition myelination, tempo bursts & "super-learning" practice design',
    relatedCourses: ['AURL_101', 'THEO_610']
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
      (s.offlinePath && s.offlinePath.toLowerCase().includes(q)) ||
      s.relatedCourses.some(c => c.toLowerCase().includes(q))
  );
}
