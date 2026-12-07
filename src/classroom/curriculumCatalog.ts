// ============================================================================
// PEDALGOGUE CONSERVATORY — 6-TIER CURRICULUM CATALOG
// Grounded directly in the workspace THEORY REFERENCE literature
// ============================================================================

import { CurriculumTierId } from './masteryLedger';

export interface ConservatoryLessonSpec {
  id: string;
  tier: CurriculumTierId;
  title: string;
  subtitle: string;
  keyTakeaways: string[];
  sourceCitations: string[];
  steelBridgeNote: string;
  interactiveLabId:
    | 'tier1_acoustics'
    | 'tier1_enharmonics'
    | 'tier2_chord_scale'
    | 'tier2_pivots'
    | 'tier3_species'
    | 'tier3_guide_tones'
    | 'tier4_satb'
    | 'tier5_form'
    | 'tier6_ear';
}

export const CONSERVATORY_LESSONS: ConservatoryLessonSpec[] = [
  // TIER 1
  {
    id: 't1_relative_parallel',
    tier: 1,
    title: 'Relative vs. Parallel Keys & Modal Architecture',
    subtitle: 'Instant 12-key fluency separating shared key signatures from shared tonics',
    keyTakeaways: [
      'Relative major/minor keys share the exact same key signature and pitch collection (e.g., C Major ↔ A Minor), shifting only the tonal center of gravity.',
      'Parallel keys share the same tonic pitch (e.g., C Major ↔ C Minor) while altering degrees 3, 6, and 7—the foundation of modal mixture.',
      'Practice every concept across all four 12-key cycles (5ths, Chromatic, Whole-Steps, Minor 3rds) so no key feels foreign.'
    ],
    sourceCitations: [
      'Aldwell & Schachter, Harmony & Voice Leading (3rd ed.), Ch. 1',
      'Hindemith, Elementary Training for Musicians'
    ],
    steelBridgeNote:
      'On E9th, relative major and minor share identical bar pockets—engaging Pedal A alone shifts I6 into vi7 without moving the bar.',
    interactiveLabId: 'tier1_enharmonics'
  },
  {
    id: 't1_strict_enharmonics',
    tier: 1,
    title: 'Strict Enharmonic Spelling & Line-of-Fifths Grammar',
    subtitle: 'Why D7♯9 demands E♯ rather than F, and why G♭ Major spells G♭–B♭–D♭',
    keyTakeaways: [
      'Tertian chords always skip one alphabetical letter per chord tone (1–3–5–7–9–11–13).',
      'D7♯9 stacks D–F♯–A–C–E♯ so the 3rd (F♯) and augmented 9th (E♯) never collide on the same staff line.',
      'Diminished 7th chords require double-flatted 7ths (e.g., C–E♭–G♭–B𝄫) to preserve clear harmonic function.'
    ],
    sourceCitations: [
      'Gerou & Lusk, Essential Dictionary of Music Notation',
      'Aldwell & Schachter, Ch. 2'
    ],
    steelBridgeNote:
      'Your bar sits on the same physical fret for E♯ and F, but reading strict notation tells you instantaneously whether the pitch resolves up (♯9) or down (♭3).',
    interactiveLabId: 'tier1_enharmonics'
  },
  {
    id: 't1_intervals_acoustics',
    tier: 1,
    title: 'Harmonic Series, Acoustics & Sweetened Intonation',
    subtitle: 'Connecting partials 1–16 to consonance, voicing spacing & beatless chords',
    keyTakeaways: [
      'Every vibrating string emits integer-multiple partials (1:1, 2:1 P8, 3:1 P12, 5:1 Pure M3, 7:1 Septimal ♭7).',
      'Lower intervals require wider spacing (octave, 5th) because low partials collide acoustically if voiced too closely.',
      'Pure Just Intonation Major 3rds sit 13.7 cents flatter than 12-TET equal temperament, eliminating beat shimmer.'
    ],
    sourceCitations: [
      'Hindemith, The Craft of Musical Composition, Vol. 1',
      'Piston, Harmony (1959), Ch. 1'
    ],
    steelBridgeNote:
      'Sweetened pedal steel tuning charts (e.g. Buddy Emmons / cabinet-drop offsets) mirror partials 3, 5, and 7 directly.',
    interactiveLabId: 'tier1_acoustics'
  },

  // TIER 2
  {
    id: 't2_extended_altered',
    tier: 2,
    title: 'Extended & Altered Harmony Architecture',
    subtitle: 'Building, hearing, and spelling 9ths, 11ths, 13ths, ø7, °7 & altered dominants',
    keyTakeaways: [
      'Upper extensions (9, 11, 13) color the 3rd and 7th guide-tone shell without altering core harmonic function.',
      'Altered dominants (7♭9, 7♯9, 7♯11, 7♭13, 7alt) maximize chromatic tendency tones pulling into the target tonic.',
      'Half-diminished (m7♭5) functions predominantly in minor iiø7–V7–i, whereas °7 acts as a symmetrical multi-tonic dominant.'
    ],
    sourceCitations: [
      'Berklee College of Music, Harmony 3 & Harmony Tensions',
      'Andy Jaffe, Jazz Harmony'
    ],
    steelBridgeNote:
      'C6th Pedals P5–P8 and E9th knee-lever splits unlock rootless 9th, 13th, and altered upper structures inside stationary 3-fret pockets.',
    interactiveLabId: 'tier2_chord_scale'
  },
  {
    id: 't2_chord_scale_color',
    tier: 2,
    title: 'Chord-Scale Relationships & Avoid-Note Gravity',
    subtitle: 'Comparing Mixolydian vs. Lydian Dominant, Dorian vs. Aeolian & Melodic Minor modes',
    keyTakeaways: [
      'An avoid note sits a minor 9th (or half step) above a chord tone (such as natural 4 over a Major 3rd).',
      'Lydian Dominant (raising 4 to ♯11) eliminates the Mixolydian avoid note, giving non-resolving dominants and ♭II7 subs crisp clarity.',
      'Compare scales A/B over an identical sustained chord pad to internalize color differences by ear.'
    ],
    sourceCitations: [
      'Nettles & Graf, The Chord Scale Theory & Jazz Harmony',
      'George Russell, Lydian Chromatic Concept of Tonal Organization',
      'Dave Liebman, A Chromatic Approach to Jazz Harmony and Melody'
    ],
    steelBridgeNote:
      'On E9th, raising string 4 or 8 with LKL gives natural 4, while half-step knee pulls reveal the ♯11 Lydian color immediately.',
    interactiveLabId: 'tier2_chord_scale'
  },
  {
    id: 't2_modulatory_pivots',
    tier: 2,
    title: 'Modulatory Ambiguity & Chromatic Function',
    subtitle: 'Multi-key pivot triads, secondary dominants, modal mixture & tritone substitutions',
    keyTakeaways: [
      'A single diatonic triad (e.g., E–G–B) simultaneously serves as iii in C, ii in D, vi in G, and i in E minor—enabling seamless pivot modulation.',
      'Secondary dominants (V7/V, V7/ii, V7/vi) temporarily tonicize a diatonic destination with a raised chromatic leading tone.',
      'A tritone substitution (♭II7 for V7) preserves the exact 3rd↔7th tritone shell while converting root motion into a chromatic descending bass.'
    ],
    sourceCitations: [
      'Schoenberg, Structural Functions of Harmony',
      'Aldwell & Schachter, Ch. 25–28',
      'Dan Haerle, The Jazz Language'
    ],
    steelBridgeNote:
      'Tritone substitutions on pedal steel keep the exact same guide-tone strings stationary while walking the bass string down one fret.',
    interactiveLabId: 'tier2_pivots'
  },

  // TIER 3
  {
    id: 't3_species_1_2',
    tier: 3,
    title: 'Two-Voice Counterpoint: 1st & 2nd Species Craft',
    subtitle: 'Consonance, the 2-voice Perfect 4th dissonance rule, and passing-tone motion',
    keyTakeaways: [
      'In strict two-voice counterpoint, the Perfect 4th above the bass is treated as a dissonance (unlike 3+ voice upper chords).',
      'Prioritize contrary and oblique motion over similar motion; never move in parallel 5ths, octaves, or unisons.',
      '2nd species introduces weak-beat dissonant passing tones approached and left strictly by step in the same direction.'
    ],
    sourceCitations: [
      'Kent Kennan, Counterpoint (4th ed.), Ch. 2–3',
      'C.H. Kitson, Counterpoint for Beginners',
      'Hugo Norden, Fundamental Counterpoint'
    ],
    steelBridgeNote:
      'Two-finger thumb-and-middle (T+M) pedal steel grips model two-voice counterpoint directly—practice holding one string open while bending the other.',
    interactiveLabId: 'tier3_species'
  },
  {
    id: 't3_species_3_4',
    tier: 3,
    title: '3rd & 4th Species: Suspensions, Syncopation & Contour',
    subtitle: 'Mastering Preparation → Strike → Downward Resolution (7–6, 4–3, 9–8, 2–3)',
    keyTakeaways: [
      'Every suspension follows three strict stages: consonant Preparation on weak beat → dissonant Strike on strong beat → stepwise downward Resolution.',
      '4th species chains (7–6 and 4–3) generate the harmonic forward momentum at the heart of Bach and Baroque voice leading.',
      'Craft singable melodies with a single high climax and stepwise recovery after any wide leap (6th or larger).'
    ],
    sourceCitations: [
      'Walter Piston, Counterpoint (1970)',
      'Schoenberg, Preliminary Exercises in Counterpoint',
      'Kennan, Ch. 4–5'
    ],
    steelBridgeNote:
      '4–3 and 7–6 suspensions are the signature pedal-steel cry: hold the bar stationary and release Pedal B or Pedal A smoothly on the weak beat.',
    interactiveLabId: 'tier3_species'
  },
  {
    id: 't3_guide_tones',
    tier: 3,
    title: 'Guide-Tone Pathfinding (3rd ↔ 7th Linear Threads)',
    subtitle: 'Connecting ii–V–I, turnarounds, and chromatic cycles through minimal motion',
    keyTakeaways: [
      'In circle-of-fifths motion (ii7 → V7 → IMaj7), the 7th of each chord resolves down a half or whole step to become the 3rd of the next.',
      'Hearing and writing smooth inner 3rd↔7th lines guarantees harmonic clarity even when roots are left to the bass player.',
      'Lerdahl & Jackendoff (GTTM) show listeners group phrases by minimal pitch proximity and cadential goal arrival.'
    ],
    sourceCitations: [
      'Dan Haerle, The Jazz Language',
      'Jamey Aebersold, Vol. 3 (II-V7-I) & Vol. 16 (Turnarounds)',
      'Lerdahl & Jackendoff, Generative Theory of Tonal Music'
    ],
    steelBridgeNote:
      'E9th strings 3+6 (or 4+6) and C6th strings 3+6 execute complete ii–V–I guide-tone paths without ever sliding the bar.',
    interactiveLabId: 'tier3_guide_tones'
  },

  // TIER 4
  {
    id: 't4_figured_bass',
    tier: 4,
    title: 'Functional Figured Bass & Modern Slash/NNS Equivalents',
    subtitle: 'Reading bass intervals (6, 6/4, 6/5, 4/3, 4/2, 4–3) as upper-voice motion',
    keyTakeaways: [
      'Figured bass numerals count diatonic intervals above the sounding bass note—mapping voice motion rather than abstract chord names.',
      'Every classical figured inversion translates cleanly into modern slash chords and Nashville Numbers (e.g. V6 = 5/7, V6/5 = 57/7, V4/2 = 57/4).',
      'Standalone accidentals (#, b, n) beneath a bass note always alter the 3rd above the bass.'
    ],
    sourceCitations: [
      'Aldwell & Schachter, Ch. 7, 13 & 19',
      'Piston, Harmony, Ch. 5–7',
      'NNS Crash Course (THEORY REFERENCE)'
    ],
    steelBridgeNote:
      'Translating figured bass directly to E9 lower strings (8–10) or C6 bass strings (7–10) builds instantaneous bass-inversion intuition.',
    interactiveLabId: 'tier4_satb'
  },
  {
    id: 't4_satb_chorale',
    tier: 4,
    title: '4-Part SATB Writing & Tendency-Tone Diagnostics',
    subtitle: 'Inner-voice completion, doubling rules, contextual 6/4s, and deceptive V→vi',
    keyTakeaways: [
      'Keep adjacent upper voices (S–A and A–T) within one octave; never double the leading tone or altered tendency tones.',
      'Use second-inversion (6/4) chords strictly in Cadential, Passing, Pedal, or Arpeggiated contexts.',
      'In a V → vi deceptive cadence, double the 3rd of vi (scale degree 1̂) so the leading tone resolves up cleanly without parallels.'
    ],
    sourceCitations: [
      'Aldwell & Schachter, Ch. 5, 11, 17, 19 & 22',
      'Bill Dobbins, Jazz Arranging & Composing'
    ],
    steelBridgeNote:
      'Toggle "Rootless 3-Str" or "SATB Grip" in the Pedal Steel Bridge to project 4-part chorale voicings onto 3- or 4-string pockets.',
    interactiveLabId: 'tier4_satb'
  },

  // TIER 5
  {
    id: 't5_harmonic_reduction',
    tier: 5,
    title: 'Structural Harmonic Reduction ("Sheet Music Conversion")',
    subtitle: 'Stripping surface passing/diminished ornaments to uncover the tonal skeleton',
    keyTakeaways: [
      'Surface bars often pack passing 6/4s, neighbor chords, and chromatic diminished connectors that prolong a single structural harmony.',
      'Distinguish Structural anchors (Tonic, Predominant, Dominant) from Prolongational and Embellishing chords.',
      'Reducing 8 dense bars down to 2–4 structural pillars accelerates memorization and improvisation.'
    ],
    sourceCitations: [
      'Felix Salzer, Structural Hearing, Vols. 1–2',
      'Heinrich Schenker, Harmony'
    ],
    steelBridgeNote:
      'Once you strip a dense chart to its structural skeleton, you immediately see where your bar needs to anchor vs. where pedals pass through.',
    interactiveLabId: 'tier5_form'
  },
  {
    id: 't5_phrase_song_form',
    tier: 5,
    title: 'Classical Phrase Architecture & Jazz/Country Song Forms',
    subtitle: 'Caplin Periods vs. Sentences, cadences, AABA, 12/16-Bar Blues & Rhythm Changes',
    keyTakeaways: [
      'A Period pairs an Antecedent (weak HC/IAC) with a Consequent (strong PAC); a Sentence presents a basic idea, repeats it, then drives through fragmentation to a cadence.',
      'Master all five cadence functions: PAC, IAC, Half Cadence (HC), Deceptive (DC), and Plagal (PC).',
      'Bridge classical form directly into 32-bar AABA, Rhythm Changes, 12/16-Bar Blues, and Nashville studio charts.'
    ],
    sourceCitations: [
      'William Caplin, Classical Form',
      'Arnold Schoenberg, Fundamentals of Musical Composition',
      'THEORY REFERENCE Fake Books & NNS Charts'
    ],
    steelBridgeNote:
      'Notice how country & Western Swing bridges (B sections) frequently tonicize IV or vi via secondary dominants.',
    interactiveLabId: 'tier5_form'
  },

  // TIER 6
  {
    id: 't6_tension_accumulator',
    tier: 6,
    title: 'Tension-Tone Accumulator (1 → 5 → 3 → 7 → 11 → 9 → 13)',
    subtitle: 'Pre-hearing modal colors over sustained vamps to break safe root-3rd-5th habits',
    keyTakeaways: [
      'Introduce scale degrees over a continuous modal drone in strict acoustic tension order: 1 → 5 → 3 → 7 → 11 → 9 → 13.',
      'Always pre-hear (audiate) the exact color of 9ths, 11ths, and 13ths before locating them on your instrument.',
      'Jerry Coker’s "Interminable" method isolates one extension per modal vamp until its emotional hue is unmistakable.'
    ],
    sourceCitations: [
      'Jerry Coker, How to Practice Jazz',
      'David Baker, Techniques of Improvisation'
    ],
    steelBridgeNote:
      'On E9th, strings 1 (9th/F♯) and 2 (7th/D♯) naturally place upper tensions on top of your open tonic grip.',
    interactiveLabId: 'tier6_ear'
  },
  {
    id: 't6_book_closed_dual_ear',
    tier: 6,
    title: '"Book-Closed" Dictation, Dual-Voice Hearing & Ephemeral Sight-Reading',
    subtitle: 'Polyphonic listening, sing-one-hear-one drills & rapid 2-take structural scanning',
    keyTakeaways: [
      'Close the chart and identify full 2-to-4-bar harmonic chunks (turnarounds, modal mixture, tritone subs) purely by bass + guide-tone sound.',
      'Develop true polyphonic hearing by singing one contrapuntal line (e.g., Bass) while audibly tracking Soprano.',
      'Use Ericsson’s deliberate practice cadence: 10s pre-scan before sight-reading, max 2 takes per fresh etude to prevent muscle-memory rote.'
    ],
    sourceCitations: [
      'K. Anders Ericsson et al. (1993), Deliberate Practice',
      'Jerry Coker (Turnover Principle)',
      'Jazz Ear Training & Ear Training Manual for Musicians'
    ],
    steelBridgeNote:
      'Practice pre-scanning any fresh 4-bar passage for key, cadences, and fret-pocket anchors before touching the bar.',
    interactiveLabId: 'tier6_ear'
  }
];
