// ============================================================================
// PEDALGOGUE CONSERVATORY — GOLD-STANDARD TIER 1 TEXTBOOK & COACH MODULES
// 17 Hyperlinked, Source-Digested Units across 5 Tier 1 Courses (30 Credits):
//   THEO 201 (5 Units): Diatonic Harmony & Voice Leading
//   THEO 202 (4 Units): Species & 18th-Century Tonal Counterpoint
//   THEO 203 (4 Units): Jazz & Contemporary Functional Harmony I (incl. 6 Dim PSG & C6 Essay)
//   AURL 201 (2 Units): Keyboard Harmony, Partimento & Mehegan 12-Key
//   AURL 202 (2 Units): Coker 4-Stage Scalar & Pattern Engine (12 Keys, 4 Cycles, ♩=120)
// ============================================================================

import type { CourseModuleSpec } from './tier0CourseContent';

export type Tier1CourseId = 'THEO_201' | 'THEO_202' | 'THEO_203' | 'AURL_201' | 'AURL_202';

const THEO_201_MODULES: CourseModuleSpec[] = [
  {
    id: 'theo201_u1_tonic_dominant',
    courseId: 'THEO_201',
    number: 1,
    title: 'Unit 1 — The Tonic–Dominant Nucleus (I – V – I)',
    subtitle: 'The fifth relationship as tonal backbone combining harmonic bass motion with stepwise counterpoint (^2–^1, ^7–^1)',
    estimatedMinutes: 25,
    sourceCitations: [
      'Aldwell & Schachter — Harmony & Voice Leading (Pt. II, Unit 6, pp. 83–95)',
      'Walter Piston — Harmony (1959) (Ch. 2–4, pp. 10–40; Ch. 13 Dominant Seventh, pp. 138–149)'
    ],
    guidedReadings: [
      {
        sourceId: 'aldwell_schachter',
        sectionLabel: 'Part II, Unit 6: "I, V, and V7"',
        pageRange: 'pp. 83–95',
        role: 'primary',
        takeawayPreview:
          'Demonstrates why I–V–I unites the strongest bass skip (fifth/fourth) with smooth upper-voice steps (^2–^1 and ^7–^1) and active V7 tritone resolution.'
      },
      {
        sourceId: 'piston_harmony',
        sectionLabel: 'Ch. 2–4 (Triads, Progression & Tonality) & Ch. 13 (Dominant Seventh)',
        pageRange: 'pp. 10–40, 138–149',
        role: 'primary',
        takeawayPreview:
          'Codifies root-movement hierarchy (strongest fifth progressions) and strict tendency-tone resolution of the V7 chordal 7th downward by step.'
      }
    ],
    auralContrast: {
      title: 'Stepwise Contrapuntal Closure (^7→^1, ^4→^3) vs. Unresolved Fifth Jump',
      instruction:
        'Listen to Option A (a clean V7→I nucleus where ^7 ascends to ^1 and ^4 descends to ^3) against Option B (an awkward V chord leaving the leading tone hanging unresolved).',
      optionA: {
        label: 'A · Clean I – V7 – I Nucleus (^7→^1, ^4→^3 Resolved)',
        midis: [48, 60, 64, 67, 43, 59, 62, 65, 48, 60, 64, 64]
      },
      optionB: {
        label: 'B · Unresolved Dominant Suspension (Hanging ^4 & ^7)',
        midis: [48, 60, 64, 67, 43, 59, 62, 65, 48, 60, 65, 71]
      },
      takeaway:
        'I–V–I feels inevitable because it marries vertical bass authority (^1–^5–^1) with horizontal stepwise gravity (^7–^1 and ^4–^3).'
    },
    lessonSections: [
      {
        heading: '1. Why I–V–I Precedes Root-Position Chord Chains',
        paragraphs: [
          'Aldwell & Schachter refuse to teach all seven diatonic root-position triads at once. Before adding II, IV, or VI, tonal grammar rests on a two-pole circuit: Tonic (I, acoustic home) and Dominant (V / V7, harmonic tension). Because V sits a fifth above I—the first distinct non-octave partial of the overtone series—falling from ^5 to ^1 in the bass produces unmatched structural finality.',
          'Equally vital is what happens in the upper voices: V places the active leading tone (^7) and supertonic (^2) just one step away from tonic ^1. Adding the chordal 7th (^4) creates V7, trapping an unstable tritone (^4–^7) that collapses inward or outward cleanly onto the root and 3rd of I.'
        ],
        steelInsight:
          'On E9 pedal steel, rocking between no-pedals Fret X (I) and Fret X+2 knee/pedal dominant positions—or sliding I open (Fret 8) to V7 (Fret 3 open + F-lever/E-lower)—puts the entire I–V7–I nucleus under one wrist motion.'
      },
      {
        heading: '2. Handling Complete vs. Incomplete V7 in Four Voices',
        paragraphs: [
          'Piston Chapter 13 explains a classic four-part tradeoff: if V7 includes all four chord tones (Root, 3rd, 5th, 7th) and resolves strictly (^7→^1, ^4→^3, bass ^5→^1), the resulting I triad will normally omit its 5th (tripling the root) unless the leading tone sits in an inner voice and frustrates downward to ^5.',
          'Conversely, omitting V7’s non-essential 5th and doubling the root lets every single tendency tone resolve strictly while producing a full Root–Root–3rd–5th tonic triad!'
        ],
        steelInsight:
          'Pedal steel players routinely sacrifice the neutral P5 inside V7 (keeping only Root–3rd–♭7) because the 3rd and 7th carry 100% of the harmonic tension.'
      }
    ],
    workedExample: {
      title: 'Resolving V7 (Complete vs. Incomplete) Into I',
      steps: [
        '1. Build G7 complete in C Major: Bass G2, Tenor B3, Alto D4, Soprano F4.',
        '2. Resolve Bass G2→C3, Soprano F4→E4 (^4→^3), Alto D4→C4 (^2→^1), and Tenor B3→C4 (^7→^1) = triple C + E (clean 5thless I).',
        '3. Or drop D4 and double G3 in V7: Tenor holds G3 as common tone while F4→E4 and B3→C4 yield a rich full C3–G3–E4–C5 tonic!'
      ],
      midis: [43, 59, 62, 65, 48, 60, 64, 64]
    },
    coachSteps: [
      {
        id: 't201_u1_q1',
        prompt: 'Why is V7 → I resolution often taught with an omitted 5th in either V7 or the resulting I triad?',
        hint: 'Track where ^7 and ^4 must go when both sit in outer voices.',
        options: [
          'Strict stepwise resolution of ^7→^1 and ^4→^3 naturally triples the tonic root unless V7 omits its 5th first',
          'Because fifths are dissonant on dominant chords',
          'To avoid doubling the root of I',
          'Because V7 only has three pitch classes'
        ],
        correctIndex: 0,
        explanation:
          'Exactly! Strict tendency resolution (^7→^1, ^4→^3, ^2→^1) converges onto ^1 and ^3, leaving ^5 out unless V7 dropped its own fifth.'
      },
      {
        id: 't201_u1_q2',
        prompt: 'Which two active scale degrees form the tritone tension inside V7?',
        hint: 'Check the 3rd and 7th of G7 in C Major.',
        options: ['^4 and ^7 (F and B in C Major)', '^1 and ^5', '^2 and ^6', '^3 and ^6'],
        correctIndex: 0,
        explanation:
          'Correct: ^7 (3rd of V7) and ^4 (7th of V7) create the defining tritone resolving into tonic ^1 and ^3.'
      }
    ],
    sandboxKind: 'diatonic_phrase_cadence',
    pedalSteelDeepDive:
      'Open the Diatonic Phrase & Cadence Builder in Stage 4 to audition I–V–I vs. I–V7–I across keys and project each chord onto your Live Steel Dock.'
  },

  {
    id: 'theo201_u2_linear_expansions',
    courseId: 'THEO_201',
    number: 2,
    title: 'Unit 2 — Linear Expansions of Tonic (I6, V6, V4/3, V6/4 & 5–6)',
    subtitle: 'Prolonging a single tonic harmony via contrapuntal neighboring, passing chords & voice exchange before root progressions',
    estimatedMinutes: 25,
    sourceCitations: [
      'Aldwell & Schachter — Harmony & Voice Leading (Pt. II, Units 7–8, pp. 97–123)'
    ],
    guidedReadings: [
      {
        sourceId: 'aldwell_schachter',
        sectionLabel: 'Part II, Unit 7: "I6, V6, and VII6"',
        pageRange: 'pp. 97–107',
        role: 'primary',
        takeawayPreview:
          'Demonstrates how neighboring and passing 6/3 chords expand Tonic without altering its overarching harmonic identity.'
      },
      {
        sourceId: 'aldwell_schachter',
        sectionLabel: 'Part II, Unit 8: "Inversions of V7 & Contrapuntal Expansions of Tonic and Dominant"',
        pageRange: 'pp. 112–123',
        role: 'primary',
        takeawayPreview:
          'Explains passing I–V6/4–I6, I–V4/3–I6 voice exchanges, and the 5–6 contrapuntal shift connecting I and I6 smoothly.'
      }
    ],
    auralContrast: {
      title: 'Root-Position Stasis vs. Smooth Passing Bass (I – V4/3 – I6)',
      instruction:
        'Hear how Option A hops awkwardly between root triads, whereas Option B spins an unbroken singing bass line C–D–E (I – V4/3 – I6) paired with descending soprano E–D–C voice exchange.',
      optionA: {
        label: 'A · Blocky Root Motion (I – V – I)',
        midis: [48, 60, 64, 67, 43, 59, 62, 67, 48, 60, 64, 67]
      },
      optionB: {
        label: 'B · Contrapuntal Voice Exchange (I – V4/3 – I6)',
        midis: [48, 60, 67, 64, 50, 59, 65, 62, 52, 60, 67, 60]
      },
      takeaway:
        'Inversions turn vertical chords into horizontal counterpoint: I – V4/3 – I6 swaps C and E between bass and soprano, prolonging one spacious Tonic.'
    },
    lessonSections: [
      {
        heading: '1. Passing & Neighboring Expansions (V6/4, V4/3, vii°6, V6)',
        paragraphs: [
          'Aldwell & Schachter Units 7–8 draw one of music theory’s most clarifying distinctions: not every V-chord marks a formal cadence. When V6 or vii°6 steps down from ^1 to ^7 and returns to ^1 in the bass (I – V6 – I or I – vii°6 – I), it is a Neighboring Chord prolonging Tonic without closing the phrase.',
          'Similarly, when Bass walks stepwise ^1–^2–^3 while Soprano walks in opposite direction ^3–^2–^1, the middle chord (^2 in bass supporting V6/4, vii°6, or V4/3) acts as a Passing Chord inside an outer-voice exchange—carrying you smoothly from I to I6 inside a single Tonic span.'
        ],
        steelInsight:
          'Engaging A+B briefly or sliding smoothly between Fret 3 (G6/I6 look) and Fret 5/8 linear bass runs lets a solo steel guitarist spin Bach-style passing counterpoint beneath a static pedal melody.'
      },
      {
        heading: '2. The 5–6 Contrapuntal Technique',
        paragraphs: [
          'When two chords sit a step apart (e.g., I → ii), moving all voices in parallel creates forbidden parallel fifths! Baroque and Classical masters avoid parallel 5ths effortlessly using the 5–6 technique: hold Bass steady (or delay its move) while shifting the 5th above Bass up by step to a 6th (C–G → C–A = I5–6).',
          'That 6th chord acts as an intermediary springboard into the next bass step—turning blocky parallels into shimmering oblique motion.'
        ],
        steelInsight:
          'Pressing the A-pedal alone on E9 (raising B strings 5 & 10 a whole step to C# while keeping E & G# fixed!) literally executes an acoustic 5–6 contrapuntal shift under one foot.'
      }
    ],
    workedExample: {
      title: 'Building an Outer-Voice Exchange (I – vii°6 – I6) in C Major',
      steps: [
        '1. Measure 1 (I): Bass = C3, Soprano = E4 (interval = 10th).',
        '2. Passing Beat (vii°6): Bass steps up to D3, Soprano steps down to D4 (F4–B3 inner tritone; never double B!).',
        '3. Arrival (I6): Bass reaches E3, Soprano reaches C4 — Bass and Soprano cleanly traded C & E!'
      ],
      midis: [48, 55, 60, 64, 50, 59, 65, 62, 52, 55, 60, 60]
    },
    coachSteps: [
      {
        id: 't201_u2_q1',
        prompt: 'In the progression I – V4/3 – I6, what is the primary structural role of the V4/3 chord?',
        hint: 'Track the bass line ^1 → ^2 → ^3 and soprano ^3 → ^2 → ^1.',
        options: [
          'A contrapuntal passing chord uniting I and I6 via voice exchange inside a single Tonic expansion',
          'A conclusive Authentic Cadence ending the period',
          'A chromatic modulation to the dominant key',
          'A deceptive substitution for vi'
        ],
        correctIndex: 0,
        explanation:
          'Correct: the V4/3 passes smoothly between I and I6 within one unified Tonic prolongation.'
      }
    ],
    sandboxKind: 'diatonic_phrase_cadence',
    pedalSteelDeepDive:
      'Test I – V6 – I and I – V4/3 – I6 inside Stage 4’s Phrase & Cadence Builder, then inspect how your A-pedal performs a literal 5–6 shift on E9.'
  },

  {
    id: 'theo201_u3_phrase_predominants',
    courseId: 'THEO_201',
    number: 3,
    title: 'Unit 3 — Phrase Model, Predominant Expansion & Cadences',
    subtitle: 'T → PD → D → T functional syntax, ii6/IV/vi, cadential 6/4 & Hugo Riemann T/D/S Clangs',
    estimatedMinutes: 30,
    sourceCitations: [
      'Aldwell & Schachter — Harmony & Voice Leading (Pt. II, Units 9–15, pp. 125–241)',
      'Walter Piston — Harmony (Ch. 6 & Ch. 11–12, pp. 56–66, 117–137)',
      'Hugo Riemann — Harmony Simplified (Intro & Ch. I–II, §§1–9, pp. 1–106)',
      'Arnold Schoenberg — Theory of Harmony (Ch. III–VIII, pp. 18–146)'
    ],
    guidedReadings: [
      {
        sourceId: 'aldwell_schachter',
        sectionLabel: 'Part II, Units 9–15: Leading to V, Cadential 6/4, VI, Supertonic 7ths & Cadences',
        pageRange: 'pp. 125–241',
        role: 'primary',
        takeawayPreview:
          'Synthesizes the full T → PD → D → T tonal phrase arc, clarifying cadential 6/4 as dominant linear embellishment and grading PAC, IAC, HC, DC & PC.'
      },
      {
        sourceId: 'piston_harmony',
        sectionLabel: 'Ch. 6 (Harmonic Structure of Phrase) & Ch. 11–12 (Six-Four Chord & Cadences)',
        pageRange: 'pp. 56–66, 117–137',
        role: 'primary',
        takeawayPreview:
          'Distinguishes passing, pedal, and cadential 6/4 usages alongside complete cadence taxonomy.'
      },
      {
        sourceId: 'riemann_harmony_simplified',
        sectionLabel: 'Intro (T/D/S Clangs) & Ch. I–II (Tp/Sp/Dp Parallel-Clangs, §§1–9)',
        pageRange: 'pp. 1–106',
        role: 'supplemental',
        takeawayPreview:
          'Groups every diatonic triad into Tonic (T, Tp/vi, Dp/iii), Subdominant (S, Sp/ii), or Dominant (D) functions.'
      },
      {
        sourceId: 'schoenberg_theory_of_harmony',
        sectionLabel: 'Ch. III–VIII: Triads, Inversions, 6/4 Treatment & Cadences',
        pageRange: 'pp. 18–146',
        role: 'supplemental',
        takeawayPreview:
          'Links voice-leading efficiency directly to structural harmonic progression.'
      }
    ],
    auralContrast: {
      title: 'Cadential 6/4 Appoggiatura Pull vs. Deceptive Turn (V → vi)',
      instruction:
        'Option A steps cleanly through the classic T → ii6 → V6/4–5/3 → I (PAC), while Option B sets up the same Dominant tension before swerving sideways into vi (Deceptive Cadence).',
      optionA: {
        label: 'A · Full T → ii6 → V6/4–5/3 → I (Authentic Closure)',
        midis: [48, 60, 64, 67, 53, 62, 65, 69, 43, 60, 64, 67, 43, 59, 62, 65, 48, 60, 64, 64]
      },
      optionB: {
        label: 'B · V7 → vi Deceptive Swerve (Bass ^5→^6, Dual-Third Doubling)',
        midis: [48, 60, 64, 67, 53, 62, 65, 69, 43, 59, 62, 65, 45, 60, 64, 69]
      },
      takeaway:
        'Notice how the Cadential 6/4 chord sounds like Dominant anticipation rather than home Tonic because ^4 in the previous ii6 locks ^5 in the bass.'
    },
    lessonSections: [
      {
        heading: '1. The T → PD → D → T Engine & Why Cadential 6/4 Is Not Tonic',
        paragraphs: [
          'Every complete classical phrase expands outward from Tonic (T), gathers kinetic momentum through a Predominant (PD: IV, ii, ii6, ii6/5—what Riemann calls Subdominant S or Subdominant-Parallel Sp), peaks at Dominant (D: V / V7), and resolves back to T. Notice why ii6 beats root-position ii before V: ii6 puts ^4 in the bass, driving upward by step ^4→^5 like IV while retaining the sharper minor-third ii color on top.',
          'When Bass lands on ^5 while upper voices cling to ^1 and ^3 (forming a 6/4 above ^5), Aldwell & Schachter insist it is NOT a weak Tonic inversion: it is a double appoggiatura V6/4→5/3 decorating Dominant! Resolving 6→5 and 4→3 over the stationary bass ^5 creates tonal music’s signature pre-cadential sigh.'
        ],
        steelInsight:
          'Holding Fret 8 (C on Strings 8+5+4) or sliding from Fret 1/3 with A+B pedal hold over an open 5th bass reproduces the classic vocal V6/4→5/3 country & gospel suspension instantaneously.'
      },
      {
        heading: '2. Riemann’s T/D/S Clangs & Deceptive / Half / Plagal Cadences',
        paragraphs: [
          'Hugo Riemann simplified Roman numerals into three gravitational poles: T (Tonic), S (Subdominant), and D (Dominant), with relative parallels (Tp = vi in major, Sp = ii, Dp = iii) borrowing function from their parent clang. Thus V → vi works cleanly as a Deceptive Cadence precisely because vi (Tp) acts as a shadow Tonic preserving both ^1 and ^3—requiring a doubled 3rd (C) in vi so ^7 rises to ^1 while ^4 drops to ^3!',
          'Master all five cadence grades: PAC (V→I, root position, ^1 in soprano = full period), IAC (V→I with ^3/^5 in soprano or inversion = comma), HC (stopping on V = question mark), DC (V→vi = dramatic plot twist), and PC (IV→I = post-cadential Amen).'
        ],
        steelInsight:
          'On E9, hitting the A-pedal alone during a V→I cadence lands you immediately on relative minor vi (Deceptive Cadence!)—a classic steel-guitar turnaround twist.'
      }
    ],
    workedExample: {
      title: 'Resolving V7 → vi Without Parallel Fifths',
      steps: [
        '1. Voice V7 in C: Bass G2, Tenor B3 (^7), Alto F4 (^4), Soprano D4 (^2).',
        '2. Bass steps up G2 → A2 (^5 → ^6). To avoid parallel 5ths/octaves against rising Bass:',
        '3. Move ALL three upper voices smoothly in contrary/stepwise motion: Tenor B3→C4, Alto F4→E4, Soprano D4→C4 — producing A2–C4–E4–C4 (doubled 3rd on vi!).'
      ],
      midis: [43, 59, 62, 65, 45, 60, 64, 60]
    },
    coachSteps: [
      {
        id: 't201_u3_q1',
        prompt: 'Why is the "cadential 6/4" analyzed as V6/4–5/3 (Dominant) rather than I6/4 (Tonic)?',
        hint: 'Consider bass scale degree ^5 and the downward pull of the 6th and 4th above it.',
        options: [
          'It stands over dominant bass ^5 and its 6th & 4th act as metric appoggiaturas resolving down to ^5 and ^7 inside V',
          'Because Tonic triads are never allowed in 2nd inversion anywhere',
          'Because it modulates to the subdominant',
          'It omits the tonic note completely'
        ],
        correctIndex: 0,
        explanation:
          'Spot on: bass stability on ^5 makes the upper ^3 and ^1 behave as suspended non-chord tensions waiting to resolve into V5/3.'
      },
      {
        id: 't201_u3_q2',
        prompt: 'What is the idiomatic doubling in vi following a Deceptive Cadence (V7 → vi) in strict 4-part writing?',
        hint: 'Look at where ^7 moves and why two voices step inward while Bass steps ^5→^6.',
        options: [
          'Double the 3rd of vi (the tonic pitch ^1) to resolve leading tone ^7→^1 while avoiding parallels',
          'Double the 5th of vi in octaves with the bass',
          'Omit the root of vi',
          'Double the leading tone ^7'
        ],
        correctIndex: 0,
        explanation:
          'Exactly right! Doubling ^1 (the 3rd of vi) honors leading-tone resolution while moving the upper voices contrary to the rising bass.'
      }
    ],
    sandboxKind: 'diatonic_phrase_cadence',
    pedalSteelDeepDive:
      'Construct custom T → PD → D → T phrases in Stage 4’s Phrase Builder, compare PAC/IAC/HC/DC/PC endings, and toggle Riemann T/D/S clang labels.'
  },

  {
    id: 'theo201_u4_chorale_figuration',
    courseId: 'THEO_201',
    number: 4,
    title: 'Unit 4 — Four-Part Chorale Mechanics & Rhythmic Figuration',
    subtitle: 'Vocal spacing, motion economy, prohibition of parallel P5/P8, suspensions (4–3, 7–6, 9–8, 2–3) & pedal point',
    estimatedMinutes: 30,
    sourceCitations: [
      'Aldwell & Schachter — Harmony & Voice Leading (Pt. I Unit 5, pp. 63–79; Pt. IV Units 20–21, pp. 329–372)',
      'Walter Piston — Harmony (Ch. 10: Nonharmonic Tones, pp. 102–116)',
      'Arnold Schoenberg — Theory of Harmony (Ch. XVI–XVII, pp. 286–331)'
    ],
    guidedReadings: [
      {
        sourceId: 'aldwell_schachter',
        sectionLabel: 'Pt. I Unit 5 (4-Part Procedures) & Pt. IV Units 20–21 (Melodic & Rhythmic Figuration)',
        pageRange: 'pp. 63–79, 329–372',
        role: 'primary',
        takeawayPreview:
          'Establishes SATB ranges, 1-octave upper spacing, forbidden parallels/hidden octaves, and strict 3-stage suspension mechanics (4–3, 7–6, 9–8, 2–3).'
      },
      {
        sourceId: 'piston_harmony',
        sectionLabel: 'Ch. 10: Nonharmonic Tones (Passing, Neighbor, Suspension, Anticipation, Escape)',
        pageRange: 'pp. 102–116',
        role: 'primary',
        takeawayPreview:
          'Classifies every rhythmic/melodic figuration by metric accent and stepwise approach/departure.'
      },
      {
        sourceId: 'schoenberg_theory_of_harmony',
        sectionLabel: 'Ch. XVI–XVII: Chorale Harmonization & "Non-Harmonic" Tones',
        pageRange: 'pp. 286–331',
        role: 'supplemental',
        takeawayPreview:
          'Explains why passing and suspended dissonances are expressive harmonic prolongations rather than random "wrong notes."'
      }
    ],
    auralContrast: {
      title: 'Static Chorale vs. 4–3 & 7–6 Suspended Expressivity',
      instruction:
        'Hear Option A (square block chords moving in rigid lockstep) vs. Option B (identical harmony enriched with prepared 7–6 and 4–3 suspensions sighing down by step).',
      optionA: {
        label: 'A · Plain Block Chorale (Simultaneous Attacks)',
        midis: [48, 60, 64, 67, 50, 57, 62, 65, 43, 59, 62, 67, 48, 60, 64, 64]
      },
      optionB: {
        label: 'B · Suspended Polyphony (4–3 Sigh Into Cadence)',
        midis: [48, 60, 64, 67, 43, 60, 62, 67, 43, 59, 62, 67, 48, 60, 64, 64],
        arpeggiate: true
      },
      takeaway:
        'Suspensions stagger voice motion across the barline, creating continuous linear longing and independent soprano/alto vocal breathing.'
    },
    lessonSections: [
      {
        heading: '1. Four-Part Spacing, Motion Economy & Parallel Bans',
        paragraphs: [
          'Aldwell & Schachter Unit 5 sets clear guardrails so four voices sound balanced like a vocal quartet: never exceed an octave between Soprano–Alto or Alto–Tenor (Bass–Tenor may widen up to two octaves to prevent low critical-band mud). Keep common tones stationary and move other voices to the nearest chord tone ("economy of motion").',
          'Why forbid parallel 5ths (P5→P5) and octaves (P8→P8)? Acoustically, intervals at 2:1 and 3:2 fuse so tightly that moving two voices together in parallel 5ths or 8ves collapses four-part independence into a single thickened line. Even direct ("hidden") outer-voice parallels are avoided by keeping Soprano stepwise or approaching perfect consonances via contrary motion.'
        ],
        steelInsight:
          'Pressing Pedal B on E9 raises G# strings smoothly from 3rd to 4th (a classic 4–3 sus!), and holding that B-pedal slightly into the bar change before letting it up models a true vocal suspension!'
      },
      {
        heading: '2. Strict Suspension Anatomy (Prep → Dissonance → Downward Resolution) & NHTs',
        paragraphs: [
          'Every strict suspension obeys three beats: (1) Preparation (consonant on weak beat), (2) Suspension (held/re-struck as a strong-beat dissonance against moving harmony), and (3) Resolution (stepping down by 2nd into consonance). Standard types label the suspended interval → target interval above Bass: 4–3 (resolves into 3rd), 7–6, 9–8, and bass suspension 2–3 (where Bass holds and steps down).',
          'Surrounding suspensions are melodic figurations: Passing Tones (stepwise gap-fillers), Neighbor Tones (step-and-return), Anticipations (sounding the next chord’s note early on weak beat), Appoggiaturas (leapt-to accented dissonance stepping opposite), and Pedal Points (sustaining ^1 or ^5 under changing harmonies above).'
        ],
        steelInsight:
          'Classic pedal steel volume-pedal country intros use the Anticipation and 9–8 / 4–3 Pedal releases constantly—try pressing B pedal early, swelling over V, and releasing half-beat late.'
      }
    ],
    workedExample: {
      title: 'Tracing a 4–3 Suspension Over V in C Major',
      steps: [
        '1. Preparation (Beat 2 on IV or I): Soprano holds C5 consonant against F/C bass.',
        '2. Suspension (Downbeat on V): Bass moves to G3 while Soprano stays tied on C5 = strong 4th dissonance above G!',
        '3. Resolution (Weak beat): Soprano steps down C5 → B4 (the 3rd of G Major) cleanly.'
      ],
      midis: [48, 60, 64, 72, 43, 59, 62, 72, 43, 59, 62, 71]
    },
    coachSteps: [
      {
        id: 't201_u4_q1',
        prompt: 'What are the three mandatory sequential stages of a strict 4–3 or 7–6 suspension?',
        hint: 'Weak beat consonant → strong beat clash → stepwise release.',
        options: [
          'Consonant Preparation → Strong-Beat Dissonant Suspension → Stepwise Downward Resolution',
          'Leap up to dissonance → parallel 5th → upward skip',
          'Weak-beat passing tone → accented octave → pedal gliss',
          'Chromatic approach → unresolved 7th → rest'
        ],
        correctIndex: 0,
        explanation:
          'Spot on: Preparation (weak), Dissonance (strong), and Downward Step Resolution define true vocal suspensions.'
      },
      {
        id: 't201_u4_q2',
        prompt: 'Why are parallel P5s and P8s prohibited between independent chorale voices?',
        hint: 'Remember Unit 1 overtone fusion.',
        options: [
          'Their low-integer acoustic fusion merges independent voices into one timbre, destroying contrapuntal independence',
          'They violate 12-tone row invariance',
          'Because fifths cannot be tuned in Just Intonation',
          'Because voices may never cross a fifth interval at all'
        ],
        correctIndex: 0,
        explanation:
          'Correct: parallel 5ths/8ves strip away voice independence because the ear fuses 2:1 and 3:2 ratios into a single perceived tone.'
      }
    ],
    sandboxKind: 'satb_suspension_partimento',
    pedalSteelDeepDive:
      'Step through the 4–3, 7–6, 9–8, and 2–3 Suspension Anatomizer in Stage 4, then audition and export any chorale into SATB Studio.'
  },

  {
    id: 'theo201_u5_sequences_figured_bass',
    courseId: 'THEO_201',
    number: 5,
    title: 'Unit 5 — Diatonic Sequences & Figured Bass',
    subtitle: 'Descending 5ths, Ascending 5–6, Pachelbel descending 5–6, Romanesca & harmonic rhythm',
    estimatedMinutes: 25,
    sourceCitations: [
      'Aldwell & Schachter — Harmony & Voice Leading (Pt. III, Units 16–19, pp. 245–324)',
      'Walter Piston — Harmony (Ch. 5 Harmonic Rhythm, pp. 41–55; Ch. 9 Figured Bass, pp. 87–101; Ch. 19 Sequences, pp. 212–224)'
    ],
    guidedReadings: [
      {
        sourceId: 'aldwell_schachter',
        sectionLabel: 'Part III, Units 16–19: 5/3 Techniques, Diatonic Sequences & 6/3 Sequences',
        pageRange: 'pp. 245–324',
        role: 'primary',
        takeawayPreview:
          'Systematizes harmonic sequences (Descending 5ths, Ascending 5–6, Descending 5–6 / Pachelbel, Romanesca) as linear engines driving transitions across tonal space.'
      },
      {
        sourceId: 'piston_harmony',
        sectionLabel: 'Ch. 5 (Harmonic Rhythm), Ch. 9 (Figured Bass) & Ch. 19 (The Sequence)',
        pageRange: 'pp. 41–55, 87–101, 212–224',
        role: 'primary',
        takeawayPreview:
          'Explains continuous bass cipher realization (6, 6/4, 7, 6/5, 4/3, 4/2) and how sequence harmonic rhythm overrides temporary dissonances like vii°.'
      }
    ],
    auralContrast: {
      title: 'Descending Fifths Circle vs. Galant Romanesca Bass Sequence',
      instruction:
        'Hear Option A (Baroque Descending 5ths: I–IV–vii°–iii–vi–ii–V–I, classic "Fly Me to the Moon" / Autumn Leaves) vs. Option B (Renaissance/Galant Romanesca: ^1–^7–^6–^3–^4–^1–^4–^5).',
      optionA: {
        label: 'A · Diatonic Descending 5ths Sequence (Cycle of 5ths)',
        midis: [48, 60, 64, 67, 53, 57, 60, 65, 47, 59, 62, 65, 52, 55, 59, 64]
      },
      optionB: {
        label: 'B · Pachelbel Descending 5–6 Canon Sequence',
        midis: [48, 60, 64, 67, 43, 59, 62, 67, 45, 60, 64, 69, 40, 59, 64, 67]
      },
      takeaway:
        'A harmonic sequence suspends normal T→PD→D functional hierarchy for a few measures—replacing local root logic with inexorable geometric transposition.'
    },
    lessonSections: [
      {
        heading: '1. The Four Canonical Diatonic Sequences',
        paragraphs: [
          'Aldwell & Schachter Part III shows that sequences suspend chord-by-chord analysis: once an initiating 2-chord pattern is locked by sequence geometry, it cascades predictably downward or upward until breaking into a cadence. The four core templates power centuries of classical and jazz repertoire:',
          '(1) Descending 5ths (I–IV–vii°–iii–vi–ii–V–I — the tonal backbone of Bach, Vivaldi, and jazz Cycle of 5ths); (2) Ascending 5–6 (C–G → C–A → D–A → D–B, climbing smoothly by step without parallel 5ths); (3) Descending 5–6 / Pachelbel (bass falls a 4th, rises a step: C–G–Am–Em–F–C–F–G); and (4) Romanesca (stepwise descending soprano paired with oscillating bass).'
        ],
        steelInsight:
          'Every single diatonic sequence maps cleanly onto repeating 2-bar E9 pedal sequences (no pedals → A+B → slide 2 frets) or C6 Pedals 5↔6 patterns across the neck!'
      },
      {
        heading: '2. Reading Figured Bass Ciphers in Real Time',
        paragraphs: [
          'Piston Chapter 9 reveals figured bass not as dry theory trivia, but as 18th-century lead-sheet shorthand! Numbers below a bass note tell the player what intervals to stack above the bass: unfigured = 5/3 triad; 6 = 6/3 (1st inversion); 6/4 = 2nd inversion; 7 = root 7th; 6/5, 4/3, 4/2 = 7th inversions; 4–3 or 7–6 = rhythmic suspensions; and standalone accidentals (♯, ♭, ♮) always modify the 3rd above bass unless another number sits beside them.'
        ],
        steelInsight:
          'Practice reading figured bass above Strings 8/10 exactly like reading slash chords (`G/B` = `6`, `G7/F` = `4/2`)—your right-hand grip builds upward directly from the bass string.'
      }
    ],
    workedExample: {
      title: 'Realizing an Ascending 5–6 Sequence (C → Dm → Em → F)',
      steps: [
        '1. Beat 1 (C): C3 bass + G3–C4–E4 (5th above bass = G).',
        '2. Beat 2 (5→6): Hold C3 bass, raise G3→A3 (6th above bass) = Am/C passing step.',
        '3. Beat 3 (Dm): Now step Bass C3→D3 cleanly into D3–A3–D4–F4 with ZERO parallel fifths!',
        '4. Repeat pattern up one step into Em and F to peak on Dominant.'
      ],
      midis: [48, 55, 60, 64, 48, 57, 60, 64, 50, 57, 62, 65]
    },
    coachSteps: [
      {
        id: 't201_u5_q1',
        prompt: 'What does an Ascending 5–6 Sequence accomplish that direct parallel root-position triads (I → ii → iii) fail to do?',
        hint: 'Track the fifth above Bass on Beat 1 before Bass steps up on Beat 3.',
        options: [
          'It breaks parallel perfect fifths by shifting the 5th up to a 6th before each bass step',
          'It alternates augmented triads symmetrically',
          'It reverses the Circle of Fifths',
          'It skips all thirds from the upper voices'
        ],
        correctIndex: 0,
        explanation:
          'Spot on: moving 5→6 above the stationary bass creates clean oblique motion and eliminates consecutive P5s.'
      }
    ],
    sandboxKind: 'satb_suspension_partimento',
    pedalSteelDeepDive:
      'Open the Galant Partimento & Sequence Realizer in Stage 4 to audition Romanesca, Prinner, Monte, Fonte & Rule of the Octave, or send the sequence into SATB Studio.'
  }
];

const THEO_202_MODULES: CourseModuleSpec[] = [
  {
    id: 'theo202_u1_cantus_five_species',
    courseId: 'THEO_202',
    number: 1,
    title: 'Unit 1 — Cantus Firmus & Five Species (2 Voices)',
    subtitle: 'Melodic curve, climax, intervallic balance & strict dissonance control across Species 1–5',
    estimatedMinutes: 30,
    sourceCitations: [
      'Frederick Horwood — Elementary Counterpoint (Pt. I, Ch. I–V, pp. 4–36)',
      'Kent Kennan — Counterpoint, 4th Ed. (Ch. 1–2, 4, 6, pp. 1–18, 35–49, 60–78)',
      'Arnold Schoenberg — Preliminary Exercises in Counterpoint (Pt. I, Sec. I–VIII, §§1–92, pp. 1–71+)',
      'Hugo Norden — Fundamental Counterpoint (Ch. I–XI) & C. H. Kitson — Counterpoint'
    ],
    guidedReadings: [
      {
        sourceId: 'horwood_counterpoint',
        sectionLabel: 'Part I, Ch. I–V: Note-against-Note, Unessential Notes, 3:1 & 4:1, Syncopation & Florid',
        pageRange: 'pp. 4–36',
        role: 'primary',
        takeawayPreview:
          'Builds crisp mastery across all five rhythmic ratios (1:1, 2:1, 3:1, 4:1 syncopated, and Florid synthesis).'
      },
      {
        sourceId: 'kennan_counterpoint',
        sectionLabel: 'Ch. 1–2 (Single Line) & Ch. 4, 6 (Five Species Ratios)',
        pageRange: 'pp. 1–18, 35–49, 60–78',
        role: 'primary',
        takeawayPreview:
          'Codifies melodic arch design, single highest climax pitch, leap recovery by step, and rhythmic complementarity.'
      },
      {
        sourceId: 'schoenberg_preliminary_counterpoint',
        sectionLabel: 'Part I, Sec. I–VIII (§§1–92: Five Species, Minor Neutralization & Cadences)',
        pageRange: 'pp. 1–71+',
        role: 'primary',
        takeawayPreview:
          'Demonstrates how minor keys neutralize raised ^6/^7 ascending vs. lowered ^♭7/^♭6 descending ("turning points") inside strict species.'
      },
      {
        sourceId: 'kitson_counterpoint',
        sectionLabel: 'Counterpoint for Beginners (Strict Species Exercises)',
        pageRange: 'Archival Scan',
        role: 'supplemental',
        takeawayPreview:
          'Classic Fuxian species drill workbook (image-only scan paired with Kennan & Horwood).'
      }
    ],
    auralContrast: {
      title: 'Independent Contrary Counterpoint vs. Parallel Lockstep',
      instruction:
        'Listen to Option A (a clean First-Species line moving predominantly in contrary 3rds, 6ths, and 10ths against a rising Cantus) vs. Option B (voices glued in clunky parallel octaves/fifths).',
      optionA: {
        label: 'A · Independent Contrary Counterpoint (3rds & 6ths)',
        midis: [48, 64, 50, 62, 52, 60, 53, 62, 50, 59, 48, 60],
        arpeggiate: false
      },
      optionB: {
        label: 'B · Parallel Lockstep Collapse (Forbidden P5s & P8s)',
        midis: [48, 55, 50, 57, 52, 59, 53, 60, 50, 57, 48, 55],
        arpeggiate: false
      },
      takeaway:
        'Species counterpoint isolates one difficulty at a time (1:1 consonances → 2:1 passing tones → 4:1 syncopated suspensions) so every note earns its right to exist.'
    },
    lessonSections: [
      {
        heading: '1. Cantus Firmus Craft & The Five Species Progression',
        paragraphs: [
          'Every contrapuntal duet starts with one self-contained melody: the Cantus Firmus ("fixed song"). Kennan and Horwood insist on clear rules: primarily stepwise motion (smoothness), rare leaps answered immediately by opposite step ("leap recovery"), one unique melodic climax (never hammered repeatedly), and clean rhythmic/climax independence against the second line.',
          'Fux’s Five Species scaffold rhythm methodically: First Species (1:1 — consonant unisons, 3rds, 5ths, 6ths, 8ves ONLY; vertical Perfect 4th is dissonant in 2 voices!); Second Species (2:1 — strong beat consonant, weak beat consonant or stepwise Passing Tone); Third Species (4:1 — passing tones plus the double-neighbor & Cambiata idiom); Fourth Species (Syncopated — ties across barlines generating 7–6, 4–3, 2–3 suspensions); and Fifth Species (Florid — weaving all rhythms fluidly).'
        ],
        steelInsight:
          'Mute your middle strings and pluck ONLY Strings 8+5 (bar-free or slanted bar) while walking Bass up C–D–E–F–D–C and Soprano down E–D–C–D–B–C to feel true 2-voice vocal independence.'
      },
      {
        heading: '2. Minor Neutralization (Schoenberg §§58–71)',
        paragraphs: [
          'In minor keys, mixing ♭6/♮6 and ♭7/♮7 recklessly causes jarring false cross-relations. Schoenberg teaches Neutralization: raised ♯6̂–♯7̂ serves ascending drive into the tonic cadence, whereas descending lines step smoothly down through ♭7̂–♭6̂–5̂—and any shift between minor variants must wait across neutral common tones rather than colliding in consecutive beats.'
        ],
        steelInsight:
          'Be alert when toggling your C6 A→A♭ or E9 C-pedal minor inflections against open harmonic strings: keep ascending lines bright and descending fills smoothly natural-minor.'
      }
    ],
    workedExample: {
      title: 'Writing a Cadence Formula in First, Second & Fourth Species',
      steps: [
        '1. Penultimate Cantus measure steps down ^2 → ^1 (D4 → C4).',
        '2. First Species (1:1): Counterpoint puts ^7 → ^1 above (B4 → C5: Major 6th expanding smoothly to Octave!).',
        '3. Fourth Species (Syncopated): Hold ^1 (C5) tied from previous bar over D4 (7th dissonance!) resolving cleanly down ^1→^7 (C5→B4 = 7–6 suspension) before final C5!'
      ],
      midis: [62, 72, 62, 71, 60, 72]
    },
    coachSteps: [
      {
        id: 't202_u1_q1',
        prompt: 'In strict Two-Voice First-Species Counterpoint, how is a vertical Perfect 4th (P4) classified?',
        hint: 'Notice how exposed an unadorned P4 sounds between two bare voices vs. four voices.',
        options: [
          'Dissonant — prohibited on bare 1:1 downbeats and allowed only as suspended or passing dissonance in later species',
          'A stable perfect consonance usable freely at any point',
          'Required at the start and end of every Cantus Firmus',
          'Identical in function to a Major 6th'
        ],
        correctIndex: 0,
        explanation:
          'Correct! Two-voice counterpoint treats the vertical 4th as an unstable dissonance requiring preparation and resolution.'
      },
      {
        id: 't202_u1_q2',
        prompt: 'What melodic safeguard does Kennan require immediately after any wide upward leap (5th or 6th) in a counterpoint line?',
        hint: 'Balance forward kinetic momentum before the ear hears jagged disjunct skips.',
        options: [
          'Stepwise motion back in the opposite direction ("leap recovery")',
          'Another consecutive leap in the exact same direction',
          'Immediate modulation to the tritone key',
          'Repeated unison note values for two bars'
        ],
        correctIndex: 0,
        explanation:
          'Spot on: opposite stepwise recovery keeps the vocal line cohesive and singable.'
      }
    ],
    sandboxKind: 'species_counterpoint_lab',
    pedalSteelDeepDive:
      'Open the Editable First-Species Counterpoint Composer in Stage 4: nudge every note of your counterpoint up/down over the live Cantus Firmus and check real-time Fux diagnostics!'
  },

  {
    id: 'theo202_u2_tonal_two_voice',
    courseId: 'THEO_202',
    number: 2,
    title: 'Unit 2 — Tonal Two-Voice Counterpoint & Chromaticism',
    subtitle: 'Kennan’s laws of harmonic implication, chromatic inflection in 1:1 / 2:1 & two-voice inventions',
    estimatedMinutes: 25,
    sourceCitations: [
      'Kent Kennan — Counterpoint, 4th Ed. (Ch. 3, 5, 7, pp. 19–34, 50–59, 79–90)',
      'Hugo Norden — Fundamental Counterpoint & Two-Voice Counterpoint'
    ],
    guidedReadings: [
      {
        sourceId: 'kennan_counterpoint',
        sectionLabel: 'Ch. 3 ("Principles of Two-Voice Counterpoint"), Ch. 5 ("Chromaticism") & Ch. 7 ("Short Pieces")',
        pageRange: 'pp. 19–34, 50–59, 79–90',
        role: 'primary',
        takeawayPreview:
          'Explains how just two sparse lines clearly imply complete I–IV–V–I harmonies via well-placed 3rds, 6ths, and guide-tone tritones.'
      },
      {
        sourceId: 'two_voice_counterpoint',
        sectionLabel: 'Two-Voice Counterpoint Models',
        pageRange: 'Full Text',
        role: 'supplemental',
        takeawayPreview:
          'Supplemental Baroque two-voice independence and linear harmonic rhythm exercises.'
      }
    ],
    auralContrast: {
      title: 'Empty 5th Ambiguity vs. Crisp 3rd/6th Harmonic Implication',
      instruction:
        'Hear how Option A fills bare downbeats with hollow octaves/fifths (weak chord clarity), whereas Option B projects sparkling G7→C and Dm7→G7 functional motion using ONLY two notes at a time.',
      optionA: {
        label: 'A · Hollow P5/P8 Implication (Ambiguous Quality)',
        midis: [48, 55, 50, 57, 43, 50, 48, 60]
      },
      optionB: {
        label: 'B · Rich 3rd/6th/Tritone Harmonic Implication (2 Voices)',
        midis: [48, 64, 50, 65, 43, 65, 48, 64]
      },
      takeaway:
        'Two voices can sound harmonically complete when downbeats prioritize 3rds, 6ths, and tritone guide tones (^4–^7) rather than redundant roots and fifths.'
    },
    lessonSections: [
      {
        heading: '1. Kennan’s Harmonic Implication & Why Two Voices Sound Like Four',
        paragraphs: [
          'Unlike modal Renaissance polyphony, 18th-century Bach counterpoint is saturated with implicit tonal progression: two bare voices effortlessly communicate I–vi–ii7–V7–I. Kennan Chapter 3 lays out the rules: place 3rds, 6ths, and 10ths heavily on strong downbeats so chord quality (major vs. minor) rings unambiguously; deploy open 8ves/5ths sparingly at formal starts and cadence points.',
          'When implying V7 with only two voices, prioritize its defining tritone (^7 vs. ^4, or Root G vs. 7th F) over the neutral 5th (D). Meanwhile, rhythmic staggering keeps interest alive: when one voice holds a long note or rests, the opposing voice activates brisk 8ths or 16ths.'
        ],
        steelInsight:
          'Country chicken-pickin’ double-stops and C6 walking bass-plus-melody choruses rely directly on Kennan’s law: thumb bass + index 3rd/7th on Strings 8+4 or 10+5 give a giant full-band illusion with just two picks!'
      },
      {
        heading: '2. Chromatic Inflection Without Cross-Relations',
        paragraphs: [
          'Kennan Chapter 5 introduces secondary leading tones and chromatic passing tones into two-voice writing. Avoid jarring false cross-relations (e.g., F♮ in Bass followed instantly by F♯ in Soprano across separate voices)—always keep the chromatic semitone inflection (F → F♯) inside the SAME voice line to preserve smooth linear expectation.'
        ],
        steelInsight:
          'When sliding chromatics or dropping a knee lever (F→F♯ or E→E♭), resolve that altered string linearly rather than jumping the voice away.'
      }
    ],
    workedExample: {
      title: 'Implying C – Am – Dm7 – G7 – C With Strictly Two Voices',
      steps: [
        '1. C: C3 + E4 (10th — unmistakable Major).',
        '2. Am: A2 + C4 (10th) stepping bass down to A.',
        '3. Dm7: D3 + C4 (minor 7th!) holding C4 as suspension-like common tone.',
        '4. G7 → C: C4 steps down half-step → B3 against Bass G2 (10th), resolving to C3 + E4!'
      ],
      midis: [48, 64, 45, 60, 50, 60, 43, 59, 48, 64]
    },
    coachSteps: [
      {
        id: 't202_u2_q1',
        prompt: 'In two-voice tonal counterpoint, which intervals define harmonic chord quality clearest on strong downbeats?',
        hint: 'Compare 3rds/6ths/10ths against bare 5ths/8ves.',
        options: [
          'Imperfect consonances (3rds, 6ths, 10ths) and active tritones (3rd vs. 7th)',
          'Strict unisons and double octaves on every beat',
          'Unprepared major 7ths',
          'Parallel fourths'
        ],
        correctIndex: 0,
        explanation:
          'Correct! Imperfect consonances reveal major/minor quality instantaneously while preserving contrapuntal warmth.'
      }
    ],
    sandboxKind: 'species_counterpoint_lab',
    pedalSteelDeepDive:
      'Use Stage 4’s 2-Voice Counterpoint Lab to favor 3rds/6ths on interior downbeats and reserve 8ves/5ths strictly for framing the cadence.'
  },

  {
    id: 'theo202_u3_invertible_canon',
    courseId: 'THEO_202',
    number: 3,
    title: 'Unit 3 — Invertible Counterpoint & Canon',
    subtitle: 'Double counterpoint at the octave/15th, 10th & 12th; strict, augmented, diminished & inverted canons',
    estimatedMinutes: 30,
    sourceCitations: [
      'Frederick Horwood — Elementary Counterpoint (Pt. I, Ch. VI, pp. 37–42)',
      'Kent Kennan — Counterpoint, 4th Ed. (Ch. 8–9, pp. 91–125)',
      'Arnold Schoenberg — Preliminary Exercises (Pts. II–III, pp. 93–219)',
      'Hugo Norden — Fundamental Counterpoint (Ch. XII–XVII, pp. 83–103+)'
    ],
    guidedReadings: [
      {
        sourceId: 'kennan_counterpoint',
        sectionLabel: 'Ch. 8 ("Canon") & Ch. 9 ("Invertible Counterpoint")',
        pageRange: 'pp. 91–125',
        role: 'primary',
        takeawayPreview:
          'Proves the interval inversion arithmetic at 8ve (5th→4th trap), 10th (consecutive 3rds→6ths→8ves), and 12th (6th→7th dissonance) plus canon construction.'
      },
      {
        sourceId: 'horwood_counterpoint',
        sectionLabel: 'Part I, Ch. VI: "Double Counterpoint"',
        pageRange: 'pp. 37–42',
        role: 'primary',
        takeawayPreview:
          'Concise working rules for designing voices that invert seamlessly at octave or twelfth.'
      },
      {
        sourceId: 'schoenberg_preliminary_counterpoint',
        sectionLabel: 'Parts II–III: 2/3/4-Voice Canons & Imitation',
        pageRange: 'pp. 93–219',
        role: 'supplemental',
        takeawayPreview:
          'Masterclass drills in continuous canonic imitation across intervals and rhythmic transformations.'
      }
    ],
    auralContrast: {
      title: 'Safe Octave Flip (3rds↔6ths) vs. 5th→4th Inversion Trap',
      instruction:
        'Hear how Option A (written purely with 3rds & 6ths) flips upside down smoothly into warm 6ths & 3rds, whereas an untreated P5 inside Option B turns into an exposed dissonant P4 on flip!',
      optionA: {
        label: 'A · Clean Double Counterpoint (Original → 8ve Inverted)',
        midis: [60, 64, 62, 65, 64, 67, 60, 69]
      },
      optionB: {
        label: 'B · Untreated Harmonic 5th Trap (Inverts to Clashing P4)',
        midis: [60, 67, 62, 69, 64, 71, 60, 72]
      },
      takeaway:
        'Under Invertible Counterpoint at the Octave (Rule of 9), only 3rds (↔6ths) and octaves/unisons remain consonant in both positions—every 5th becomes a 4th!'
    },
    lessonSections: [
      {
        heading: '1. The Arithmetic of Double Counterpoint (8ve, 10th, 12th)',
        paragraphs: [
          'Fugues and Baroque inventions depend on Invertible (Double) Counterpoint: the subject starts in the Bass with Countersubject above, and four bars later swaps places cleanly! To survive flipping without turning ugly, follow exact Rule-of-N math:',
          'At the Octave (9 − interval): 3rd ↔ 6th and 8ve ↔ unison stay consonant, BUT a harmonic 5th inverts into a dissonant Perfect 4th (treat 5ths only as suspensions or passing tones!). At the Tenth (11 − interval): 3rd↔8ve and 6th↔5th mean you CANNOT write two consecutive parallel 3rds (they invert into forbidden parallel octaves!). At the Twelfth (13 − interval): 6th↔7th, so every expressive 6th flips into a dissonance!'
        ],
        steelInsight:
          'Pedal steel twin-harmony riffs played on Strings 4+5 vs. flipped to Strings 8+6 immediately expose 5th→4th octave inversion hazards unless built cleanly around 3rds and 6ths.'
      },
      {
        heading: '2. Strict & Transformed Canons',
        paragraphs: [
          'Kennan Chapter 8 derives Canons as continuous self-imitation: a leader (dux) enters and a follower (comes) chases 1, 2, or 4 beats behind at the unison, 5th, or octave. Advanced canons flip the follower upside down (mirror inversion), stretch note lengths twice as slow (augmentation), double speed (diminution), or loop endlessly (perpetual canon).'
        ],
        steelInsight:
          'Playing a simple C-major motif on high strings 3–4 while echoing the exact contour two beats later on bass strings 6–8 trains multi-voice ear tracking effortlessly.'
      }
    ],
    workedExample: {
      title: 'Checking a 4-Beat Line for Octave Invertibility',
      steps: [
        '1. Measure vertical intervals between Voice 1 and Voice 2: Beat 1 = M3, Beat 2 = M6, Beat 3 = m3, Beat 4 = P5.',
        '2. Apply 9 − n inversion check: M3→m6 (OK!), M6→m3 (OK!), m3→M6 (OK!), P5→P4 (HAZARD!).',
        '3. Replace Beat 4 P5 with passing P4 or 6th, flip Voice 2 down an octave in Stage 4, and verify smooth consonance.'
      ],
      midis: [60, 64, 57, 65, 59, 62, 60, 64]
    },
    coachSteps: [
      {
        id: 't202_u3_q1',
        prompt: 'When designing double counterpoint invertible at the OCTAVE, why must you treat bare harmonic 5ths with extreme caution?',
        hint: 'Calculate 9 − 5.',
        options: [
          'Inverting at the octave turns every harmonic 5th into a dissonant Perfect 4th above the bass',
          'Because fifths become minor seconds at the octave',
          'Because parallel thirds become parallel fourths',
          'Octave inversion leaves 5ths unchanged'
        ],
        correctIndex: 0,
        explanation:
          'Exact: 9 − 5 = 4! An untreated 5th turns into an unsupported vertical 4th once voices swap top and bottom.'
      },
      {
        id: 't202_u3_q2',
        prompt: 'Why does Kennan forbid consecutive parallel 3rds when writing double counterpoint at the TENTH?',
        hint: 'Calculate 11 − 3 = ?',
        options: [
          'At the 10th, a 3rd inverts into an octave (11 − 3 = 8), so consecutive 3rds flip into forbidden parallel octaves!',
          'Consecutive 3rds become minor 2nds at the 10th',
          '3rds become tritones at the 10th',
          '10th inversion prohibits all imperfect consonances'
        ],
        correctIndex: 0,
        explanation:
          'Spot on: 11 − 3 = 8, turning sweet parallel 3rds into illegal parallel octaves!'
      }
    ],
    sandboxKind: 'invertible_fugue_composer',
    pedalSteelDeepDive:
      'Open Stage 4’s 1-Click Invertible Counterpoint Flipper! Switch between 8ve, 10th, and 12th, inspect exact diagnostic traps, and hear Original vs. Inverted playback live.'
  },

  {
    id: 'theo202_u4_inventions_fugue',
    courseId: 'THEO_202',
    number: 4,
    title: 'Unit 4 — Baroque Polyphonic Forms: Inventions, Fugue & Variations',
    subtitle: 'Two/three-part inventions, fugue subject vs. tonal/real answer, countersubject, episodes, stretto & ground bass',
    estimatedMinutes: 30,
    sourceCitations: [
      'Kent Kennan — Counterpoint, 4th Ed. (Ch. 10–19, pp. 126–278)',
      'Frederick Horwood — Elementary Counterpoint (Pt. II, Ch. VII–IX, pp. 43–63+)'
    ],
    guidedReadings: [
      {
        sourceId: 'kennan_counterpoint',
        sectionLabel: 'Ch. 10–14 (Inventions & Trio Sonata), Ch. 15–17 (Fugue) & Ch. 18–19 (Chorale/Variations)',
        pageRange: 'pp. 126–278',
        role: 'primary',
        takeawayPreview:
          'Details full Baroque polyphonic architecture: real vs. tonal fugue answers (^1↔^5 mutation), invertible countersubjects, modulatory sequences/episodes, stretto & passacaglia.'
      },
      {
        sourceId: 'horwood_counterpoint',
        sectionLabel: 'Part II, Ch. VII–IX: Three-Part Florid, Ground Basses & Fugato',
        pageRange: 'pp. 43–63+',
        role: 'primary',
        takeawayPreview:
          'Guides step-by-step writing of 3-voice ground basses (chaconne/passacaglia) and polyphonic fugato expositions.'
      }
    ],
    auralContrast: {
      title: 'Real Fugue Answer (Exact 5th Up) vs. Tonal Answer (^1–^5 Mutates to ^5–^1)',
      instruction:
        'Listen to a classic C-minor head (^1–^5: C–G) answered strictly up a fifth in Option A (drifting onto D!) vs. Bach’s Tonal Answer in Option B (G–C, locking cleanly inside Tonic–Dominant space).',
      optionA: {
        label: 'A · Real Transposition (C–G → G–D: Pushes Beyond Key Frame)',
        midis: [60, 67, 68, 67, 65, 67, 74, 75, 74, 72],
        arpeggiate: true
      },
      optionB: {
        label: 'B · Baroque Tonal Answer (C–G → G–C: Anchors Home Octave)',
        midis: [60, 67, 68, 67, 65, 67, 72, 75, 74, 72],
        arpeggiate: true
      },
      takeaway:
        'Tonal Answers bend the head of the dominant entry (^5 answered by ^1) specifically to partition the octave cleanly into Tonic (I) and Dominant (V) territory.'
    },
    lessonSections: [
      {
        heading: '1. Fugue Exposition Anatomy: Subject, Real vs. Tonal Answer & Countersubject',
        paragraphs: [
          'Unlike ternary/sonata forms, a Fugue is a contrapuntal procedure built around one terse melodic Subject. Voice 1 states the Subject alone in Tonic; Voice 2 answers in the Dominant key while Voice 1 weaves an invertible Countersubject below/above it; Voice 3 then brings the Subject home in Tonic.',
          'When should the Answer be Real (exact fifth higher) vs. Tonal (altered)? Kennan Chapters 15–16 give the golden rule: if the Subject starts prominently on ^5, leaps ^1↔^5 near its head, or modulates to V at its end, use a Tonal Answer answering ^5 with ^1 (and ^1→^5 with ^5→^1) so the exposition never overshoots into the supertonic (V/V)!'
        ],
        steelInsight:
          'In Stage 4 right now, build your own scale-degree Fugue Subject and watch the analyzer prove whether it needs a Real or Tonal Answer, then send the full 3-voice Exposition into SATB Studio!'
      },
      {
        heading: '2. Episodes, Stretto, Pedal Point & Passacaglia/Chaconne',
        paragraphs: [
          'Between thematic Subject entries, Episodes spin sequences carved from a 1-bar fragment of the Subject/Countersubject to modulate smoothly into relative keys (vi, IV, ii). Tension climbs toward the end via Stretto—overlapping the Answer on top of the Subject before the first voice finishes!—and sustains over an organ Dominant pedal point before final resolution.',
          'In Passacaglia and Chaconne variations (Kennan Ch. 19; Horwood Ch. VIII), a repeating 4-to-8-bar bass ostinato anchors continuously shifting upper countermelodies.'
        ],
        steelInsight:
          'Solo pedal steel arrangements of Bach inventions or country gospel breakdowns shine when the thumb locks a Chaconne bass pattern while fingers 1+2 weave rising rhythmic variations above.'
      }
    ],
    workedExample: {
      title: 'Tracing a 3-Voice C-Minor Fugue Exposition',
      steps: [
        '1. Measure 1 (Alto/Subject): C4 – G4 – A♭4 – G4 – F4 (^1–^5 head).',
        '2. Measure 3 (Soprano/Tonal Answer): Because Subject opened ^1→^5, Soprano answers G4 → C5 (^5→^1!), mutating the first leap while keeping the rest a fifth above!',
        '3. Measure 3 (Alto Countersubject): Drops cleanly into E♮4/D4/C4 invertible 3rds/6ths underneath.',
        '4. Measure 5 (Bass Entry): Re-enters cleanly in Tonic C3 while Soprano & Alto spin double-counterpoint accompaniment.'
      ],
      midis: [60, 67, 68, 67, 65, 67, 72, 75, 74, 72]
    },
    coachSteps: [
      {
        id: 't202_u4_q1',
        prompt: 'Why does a Baroque composer employ a Tonal Answer rather than a strict Real Answer when a fugue subject leaps ^1 → ^5 at its opening?',
        hint: 'Compare answering G with D (supertonic!) vs. answering G with C (tonic!).',
        options: [
          'To anchor the answer within the Tonic/Dominant octave partition (^5→^1) instead of drifting abruptly onto ^2 (V/V)',
          'To introduce 12-tone pitch rows early',
          'Because countersubjects cannot use octave counterpoint',
          'To turn a major fugue into an inverted diminished canon'
        ],
        correctIndex: 0,
        explanation:
          'Exact! Mutating ^1→^5 into ^5→^1 honors tonal gravity inside the tonic octave before episodes venture to secondary keys.'
      }
    ],
    sandboxKind: 'invertible_fugue_composer',
    pedalSteelDeepDive:
      'Compose custom fugue subjects in Stage 4’s Fugue Composer, inspect Real vs. Tonal answers, audition Subject→Answer, and launch a 3-Voice Fugue Exposition in SATB Studio.'
  }
];

const THEO_203_MODULES: CourseModuleSpec[] = [
  {
    id: 'theo203_u1_chord_scale',
    courseId: 'THEO_203',
    number: 1,
    title: 'Unit 1 — Diatonic Extensions & Chord-Scale Theory',
    subtitle: '9ths, 11ths, 13ths; available tensions vs. avoid notes; diatonic modes mapped to functional harmony',
    estimatedMinutes: 25,
    sourceCitations: [
      'Berklee College of Music — Harmony 1',
      'Barrie Nettles & Richard Graf — The Chord Scale Theory & Jazz Harmony (Ch. 1–2, pp. 20–39)',
      'Musicians Institute — Harmony & Theory (Pt. II Ch. 16–17, pp. 77–86; Pt. III Ch. 18, pp. 87–98)'
    ],
    guidedReadings: [
      {
        sourceId: 'nettles_graf',
        sectionLabel: 'Ch. 1–2: "Harmonic Structures," "Chord Scale Theory" & "Diatonic Harmony"',
        pageRange: 'pp. 20–39',
        role: 'primary',
        takeawayPreview:
          'Defines exact rules separating Available Tensions (a whole step above a chord tone) from Avoid Notes (a dissonant half-step/minor 9th above a chord tone).'
      },
      {
        sourceId: 'berklee_harmony_1',
        sectionLabel: 'Berklee Harmony 1: Diatonic Chord Scales & Functional Grouping',
        pageRange: 'Full Text',
        role: 'primary',
        takeawayPreview:
          'Organizes Ionian, Dorian, Phrygian, Lydian, Mixolydian, Aeolian & Locrian directly over Imaj7–viiø7 functional slots.'
      },
      {
        sourceId: 'mi_harmony',
        sectionLabel: 'Pt. II Ch. 16–17 (Extended Chords) & Pt. III Ch. 18 (Modes)',
        pageRange: 'pp. 77–98',
        role: 'supplemental',
        takeawayPreview:
          'Maps 9ths, 11ths, and 13ths across Major, Minor, and Dominant voicings.'
      }
    ],
    auralContrast: {
      title: 'Avoid-Note Clash (♭9 Against M3/Root) vs. Consonant Whole-Step Tension (9, 13)',
      instruction:
        'Hear Option A (sustaining natural 4/11 = F over CMaj7 creating a harsh E–F minor-9th rub) vs. Option B (CMaj9 with D4 & A4 sitting a lush whole step above C and G).',
      optionA: {
        label: 'A · Sustained Avoid Tone clash on CMaj7 (F4 Rub Against E3)',
        midis: [48, 52, 55, 59, 65]
      },
      optionB: {
        label: 'B · Clean Available Tensions CMaj13 (D4 + A4 Whole-Step Bloom)',
        midis: [48, 52, 59, 62, 69]
      },
      takeaway:
        'Nettles & Graf’s core Chord-Scale law: any diatonic scale degree sitting a WHOLE STEP above a chord tone is an Available Tension; a half-step above a chord tone is normally an Avoid Note.'
    },
    lessonSections: [
      {
        heading: '1. The Whole-Step Rule: Available Tensions vs. Avoid Notes',
        paragraphs: [
          'Why does F sound sweet as a quick passing note over CMaj7 yet sour when held as a chord tone, whereas D (9th) and A (13th) bloom luxuriously? Nettles & Graf Chapter 2 provide one unified acoustic test: check the interval between an upper extension and the chord tone below it.',
          'Over CMaj7 (C–E–G–B): D sits a whole step above C (Available Tension 9!), A sits a whole step above G (Available Tension 13!), while F sits a tense half-step above E—producing a crunchy minor 9th rub! Meanwhile over Dm7 (D–F–A–C, Dorian): E sits a whole step above D (Tension 9) and G sits a whole step above F (Tension 11!), making Dm11 effortless—while B sits half-step/tritone against F (handle carefully!).'
        ],
        steelInsight:
          'Because E9 open strings naturally carry F# (9th) and D# (Maj7) well clear of the 3rd, E9 chord-melody voicings obey Nettles & Graf’s tension laws effortlessly!'
      },
      {
        heading: '2. Mapping Diatonic Modes to Functional Roles (Tonic, Subdominant, Dominant)',
        paragraphs: [
          'In Berklee Harmony 1, chord-scale alignment unifies horizontal melody and vertical voicing: Imaj7 uses Ionian (T9, 13) or Lydian (T9, ♯11, 13); ii7 uses Dorian (T9, 11); iii7 uses Phrygian (only T11 — ♭2 and ♭6 are avoid notes!); IVmaj7 uses Lydian (no avoid notes at all — T9, ♯11, 13 all sing cleanly!); V7 uses Mixolydian (T9, 13, nat 4 avoid unless V7sus4); vi7 uses Aeolian (T9, 11, ♭6 avoid); and viiø7 uses Locrian (T11, ♭13).'
        ],
        steelInsight:
          'Notice why pedal steel jazz players love IVmaj7 (#11) grips: with zero half-step avoid clashes in Lydian, every open string or pedal raise sounds crystal-clear!'
      }
    ],
    workedExample: {
      title: 'Checking Available Tensions on Dm7 (ii7), G7 (V7) & Fmaj7 (IVmaj7) in C Major',
      steps: [
        '1. Dm7 (D–F–A–C, Dorian): E sits 2 semitones above D → Available 9! G sits 2 semitones above F → Available 11!',
        '2. G7 (G–B–D–F, Mixolydian): A is 2 above G → Available 9! E is 2 above D → Available 13! C is 1 semitone above B → Avoid note (unless replacing B as G7sus4).',
        '3. Fmaj7 (F–A–C–E, Lydian): G (2 above F = 9), B (2 above A = #11!), and D (2 above C = 13) all sit cleanly a whole step above chord tones — ZERO avoid notes!'
      ],
      midis: [50, 57, 60, 64, 67, 43, 59, 65, 69, 76]
    },
    coachSteps: [
      {
        id: 't203_u1_q1',
        prompt: 'According to Nettles & Graf’s Chord-Scale Theory, what makes an upper scale tone an "Available Tension" rather than an "Avoid Note" over a major/minor 7th chord?',
        hint: 'Measure the semitone distance above the chord tone directly beneath it.',
        options: [
          'Sitting a whole step (2 semitones) above an underlying chord tone, avoiding harsh minor-9th clashes',
          'Sitting exactly one half-step above the chord’s 3rd or 5th',
          'Always omitting both the 3rd and 7th',
          'Playing a note outside the parent key signature'
        ],
        correctIndex: 0,
        explanation:
          'Exactly right! Whole-step upper extensions (9, ♯11, 13) fuse cleanly, whereas sustained half-step/minor-9th clashes disrupt tonal clarity.'
      }
    ],
    sandboxKind: 'jazz_chord_scale_guide',
    pedalSteelDeepDive:
      'Use Stage 4’s Diatonic Chord-Scale & Guide-Tone Lab to click all 7 diatonic degrees in your active key, inspect available tensions vs. avoid notes, and hear each upper-extension stack!'
  },

  {
    id: 'theo203_u2_guide_tones_blues',
    courseId: 'THEO_203',
    number: 2,
    title: 'Unit 2 — Guide-Tone Architecture & Blues / Rhythm Schemas',
    subtitle: 'Horizontal 7th → 3rd voice-leading threads through major/minor ii–V–I, turnarounds, Blues & Rhythm Changes',
    estimatedMinutes: 25,
    sourceCitations: [
      'Nettles & Graf — The Chord Scale Theory & Jazz Harmony (Ch. 5: "Blues", pp. 98–112)',
      'Jamey Aebersold — Playing the Blues',
      'Berklee Blues Progression in Songwriting (Lesson 36, pp. 98–101)',
      'The Red Book (Jazz Theory) (Part One, pp. 1–8)'
    ],
    guidedReadings: [
      {
        sourceId: 'nettles_graf',
        sectionLabel: 'Ch. 5: "Blues" & Diatonic Turnarounds',
        pageRange: 'pp. 98–112',
        role: 'primary',
        takeawayPreview:
          'Explains dominant-quality blues non-functional I7/IV7 color alongside classic jazz blues ii–V turnarounds.'
      },
      {
        sourceId: 'aebersold_playing_the_blues',
        sectionLabel: 'Playing the Blues: Form, Guide Tones & Turnarounds',
        pageRange: 'Full Text',
        role: 'drill',
        takeawayPreview:
          'Drills 3rd↔7th target resolution across 12-bar major and minor blues choruses.'
      },
      {
        sourceId: 'berklee_blues_songwriting',
        sectionLabel: 'Lesson 36: "Major Blues Over Progressions"',
        pageRange: 'pp. 98–101',
        role: 'supplemental',
        takeawayPreview:
          'Contrasts pentatonic blues melody tension against shifting underlying dominant chord changes.'
      },
      {
        sourceId: 'red_book_jazz',
        sectionLabel: 'Part One: Chord Construction, Embellishment, Substitution & Approach',
        pageRange: 'pp. 1–8',
        role: 'supplemental',
        takeawayPreview:
          'Compact guide-tone voicing templates and chromatic approach patterns for turnarounds.'
      }
    ],
    auralContrast: {
      title: 'Isolated Root Chords vs. Continuous 7th → 3rd Guide-Tone Line',
      instruction:
        'Hear Option A (vertical chords jumping disconnectedly) vs. Option B (strict 3-voice shell voicings where the top 7th of Dm7 slides cleanly down one semitone to the 3rd of G7, and its 7th drops into Cmaj7).',
      optionA: {
        label: 'A · Jumping Block Chords (Disconnected Voice Tops)',
        midis: [50, 62, 65, 69, 43, 67, 71, 74, 48, 60, 64, 67]
      },
      optionB: {
        label: 'B · Silky Guide-Tone Thread (C5 → B4 → B4 / F4 → F4 → E4)',
        midis: [50, 53, 60, 43, 53, 59, 48, 52, 59]
      },
      takeaway:
        'A horizontal two-note "guide-tone track" (3rds & 7ths alternating step-or-stay across ii–V–I) explains why great jazz comping sounds effortlessly melodic.'
    },
    lessonSections: [
      {
        heading: '1. The 3rd ↔ 7th Horizontal Thread Across ii–V–I',
        paragraphs: [
          'Every jazz musician’s skeleton key is the alternating 3rd–7th guide-tone ribbon. Watch two voices in C Major ii7–V7–Imaj7: Voice A plays ♭7 of Dm7 (C5), steps down half-step to 3rd of G7 (B4), and holds as Maj7 of Cmaj7 (B4). Meanwhile Voice B plays ♭3 of Dm7 (F4), holds as ♭7 of G7 (F4), and steps down half-step to 3rd of Cmaj7 (E4)!',
          'Because only ONE note shifts by a single semitone at every chord boundary, three-note shell voicings (Root + 3rd + 7th) glide smoothly across entire 32-bar AABA standards.'
        ],
        steelInsight:
          'Release E→E♭ / press B+C or F-lever lightly on Strings 6+4 while walking thumb roots on String 8: two strings alone carry the entire harmonic roadmap!'
      },
      {
        heading: '2. 12-Bar Blues & 32-Bar Rhythm Changes Schemas',
        paragraphs: [
          'Nettles & Graf Chapter 5 clarify why I7 and IV7 in a 12-bar Blues do not behave like V7/IV and V7/♭VII: Blues uses non-functional dominant 7ths as stable "tonic/subdominant blues colors" infused with ♭3/♭5/♭7 blue notes. Jazz Blues then interpolates quick-change IV7 (bar 2), ♯iv°7 passing (bar 6), vi–ii–V turnaround (bars 8–10), and I–vi–ii–V (bars 11–12).',
          'Meanwhile Rhythm Changes (AABA 32 bars, Gershwin’s "I Got Rhythm") couples an 8-bar I–vi–ii–V / I–I7–IV–♯iv°–I–V–I A-section with a 16-beat Cycle-of-5ths Dominant Bridge (III7 → VI7 → II7 → V7).'
        ],
        steelInsight:
          'Practice playing ONLY the 3rds and 7ths of a 12-bar Blues in F or B♭ with no roots at all—let your bar feel the 1-semitone drops at bars 4→5 (F7→B♭7) and 9→10 (Gm7→C7).'
      }
    ],
    workedExample: {
      title: 'Tracing 1-Semitone Guide-Tone Motion Across F Blues Bars 4–5 (F7 → B♭7)',
      steps: [
        '1. Bar 4 (F7 = V7/IV): 3rd = A4, ♭7 = E♭4.',
        '2. Bar 5 (B♭7 = IV7): Both guide tones simply drop ONE HALF-STEP! A4 → A♭4 (♭7 of B♭7) and E♭4 → D4 (3rd of B♭7)!',
        '3. Zero bar leaps—every fourth-moving dominant chain simply slides down 1 fret on steel!'
      ],
      midis: [41, 63, 69, 46, 62, 68]
    },
    coachSteps: [
      {
        id: 't203_u2_q1',
        prompt: 'When any dominant or ii chord moves down a fifth (e.g., F7 → B♭7 or Dm7 → G7), how do its 3rd and 7th move?',
        hint: 'Compare A–E♭ (F7) to D–A♭ (B♭7).',
        options: [
          'Guide tones either stay common or step smoothly downward by half-step (7th becomes next 3rd)',
          'Both jump upward by a Perfect 5th',
          'The 3rd becomes the 5th and the 7th leaps to the 9th',
          'Guide tones swap octaves discontinuously'
        ],
        correctIndex: 0,
        explanation:
          'Spot on: smooth 7th→3rd half-step drops make cycle-of-fifths motion effortless for both horn sections and pedal steel voicings.'
      }
    ],
    sandboxKind: 'jazz_chord_scale_guide',
    pedalSteelDeepDive:
      'Use Stage 4’s Guide-Tone Ribbon Swapper to toggle between Diatonic ii–V–I, Dominant Turnaround, Tritone Sub & Backdoor Blues and watch the 3rd↔7th threads resolve.'
  },

  {
    id: 'theo203_u3_secondary_doms',
    courseId: 'THEO_203',
    number: 3,
    title: 'Unit 3 — Secondary Dominants, Related ii–7 & Substitutions',
    subtitle: 'Applied V7/ii..vi, extended dominant chains, tritone substitution (subV7), minor harmony & backdoor ♭VII7 → I',
    estimatedMinutes: 25,
    sourceCitations: [
      'Nettles & Graf — The Chord Scale Theory & Jazz Harmony (Ch. 3–4, pp. 40–97)',
      'MI — Harmony & Theory (Pt. III, Ch. 19–22, pp. 99–115)'
    ],
    guidedReadings: [
      {
        sourceId: 'nettles_graf',
        sectionLabel: 'Ch. 3 ("Dominant Chords & Diatonic Function") & Ch. 4 ("Minor Key Harmony")',
        pageRange: 'pp. 40–97',
        role: 'primary',
        takeawayPreview:
          'Codifies all five secondary dominants (V7/ii–vi), their paired related ii–7 brackets, tritone substitute dominants (subV7), and minor-key Locrian/Harmonic/Melodic scales.'
      },
      {
        sourceId: 'mi_harmony',
        sectionLabel: 'Part III, Ch. 19–22: Minor Variations, Modal Interchange & Secondary Dominants',
        pageRange: 'pp. 99–115',
        role: 'primary',
        takeawayPreview:
          'Traces modal interchange (iv, ♭VII7 backdoor dominant) and step-by-step substitution over standard changes.'
      }
    ],
    auralContrast: {
      title: 'Standard V7 → I vs. Tritone Sub (subV7/I) & Backdoor (♭VII7 → I)',
      instruction:
        'Hear how all three cadences land home on Cmaj7: Option A drops V7→I by fifth (G7→C), Option B glides chromatically down by half-step via tritone sub (D♭7→C) keeping the EXACT same B–F tritone!',
      optionA: {
        label: 'A · Primary Dominant Cadence (Dm7 – G7 – Cmaj7)',
        midis: [50, 60, 65, 69, 43, 59, 65, 69, 48, 59, 64, 67]
      },
      optionB: {
        label: 'B · Tritone Substitution (Dm7 – D♭7 – Cmaj7: Smooth C–B–B Bass & B–F Tritone)',
        midis: [50, 60, 65, 69, 49, 59, 65, 68, 48, 59, 64, 67]
      },
      takeaway:
        'G7 (B & F) and D♭7 (C♭/B & F) share the identical tritone flipped upside down—allowing D♭7 to substitute seamlessly while smoothing Bass into a velvety D→D♭→C chromatic walk!'
    },
    lessonSections: [
      {
        heading: '1. Secondary Dominants (V7/X) & Related ii–7 Brackets',
        paragraphs: [
          'Any stable diatonic chord (ii, iii, IV, V, vi) can be spotlighted momentarily by placing its own Dominant 7th directly before it: V7/ii (A7→Dm7), V7/iii (B7→Em7), V7/IV (C7→Fmaj7), V7/V (D7→G7), V7/vi (E7→Am7). Preceding any V7/X with its paired Related ii–7 (e.g., Em7♭5–A7 → Dm7, or Bm7–E7 → Am7) forms harmonic brackets that drive forward momentum.',
          'Crucially, Nettles & Graf match chord-scales to resolution targets: dominants aiming at Major targets (V7/IV, V7/V) use Mixolydian (natural 9, 13), whereas dominants aiming at Minor targets (V7/ii, V7/iii, V7/vi) favor Mixolydian ♭9♭13 (or altered) so the anticipated target’s minor 3rd is heard in advance!'
        ],
        steelInsight:
          'On E9/C6, sliding one fret down from V7 plays subV7 instantaneously—and dropping the E→E♭ knee lever inside a bracket converts major target tensions toward minor targets seamlessly.'
      },
      {
        heading: '2. Tritone Substitution (subV7) & The Backdoor Dominant (♭VII7 → I)',
        paragraphs: [
          'Because two dominants a tritone apart (G7 vs. D♭7) share the exact same 3rd and 7th flipped (B/F = C♭/F), swapping G7 for D♭7 preserves 100% of harmonic tension while creating smooth half-step bass motion into C. Similarly, borrowing Subdominant Minor iv7 → ♭VII7 → Imaj7 (Fm7 – B♭7 → Cmaj7) forms the beloved "Backdoor Cadence" resolving upward by whole step instead of V→I fifth.'
        ],
        steelInsight:
          'In Nashville & jazz steel turnarounds, sliding Fret 4 (D♭9) down to Fret 3 (C6) executes a silky subV7—while Pedals 5+6 or Fret 1 B♭9 → Fret 3 C6 nails the Backdoor progression.'
      }
    ],
    workedExample: {
      title: 'Transforming a Standard I–vi–ii–V Turnaround With Related ii & subV7',
      steps: [
        '1. Original Diatonic: Cmaj7 – Am7 – Dm7 – G7.',
        '2. Insert Secondary Dominant for ii: Cmaj7 – A7(♭9) – Dm7 – G7 (creates ♯5/♭9 bass/line chromatic pull C#→D!).',
        '3. Replace G7 with subV7: Cmaj7 – E♭7 – Dm7 – D♭7 → Cmaj7 (descending chromatic bass walk!).'
      ],
      midis: [48, 59, 64, 67, 45, 58, 61, 67, 50, 60, 65, 69, 49, 59, 65, 68, 48, 59, 64, 67]
    },
    coachSteps: [
      {
        id: 't203_u3_q1',
        prompt: 'Why can D♭7 substitute functionally for G7 in C Major ("tritone substitution")?',
        hint: 'Check the 3rd and 7th of both chords enharmonically.',
        options: [
          'Both chords share the exact same tritone (B & F / C♭ & F) swapping 3rd and 7th roles, while creating chromatic bass motion into C',
          'Because D♭7 and G7 share the exact same root note',
          'Because D♭7 contains all 7 white keys of C Major',
          'To avoid any dominant tritone tension completely'
        ],
        correctIndex: 0,
        explanation:
          'Exact! The invariant tritone preserves dominant drive while turning Bass into smooth chromatic voice leading (D→D♭→C).'
      },
      {
        id: 't203_u3_q2',
        prompt: 'In C Major, what is the "Backdoor Dominant" progression borrowed from parallel minor (iv7 → ♭VII7 → I)?',
        hint: 'Look at the modal mixture chord resolving upward by whole step into C.',
        options: [
          'Fm7 → B♭7 → Cmaj7',
          'Dm7 → G7 → Cmaj7',
          'F#m7♭5 → B7 → Em7',
          'A♭7 → D7 → G7'
        ],
        correctIndex: 0,
        explanation:
          'Spot on: Fm7 (iv7) → B♭7 (♭VII7) → Cmaj7 resolves smoothly upward by whole step with warm modal mixture.'
      }
    ],
    sandboxKind: 'jazz_chord_scale_guide',
    pedalSteelDeepDive:
      'Swap between Standard, Secondary Dominant Chain, Tritone Sub, and Backdoor Cadences in Stage 4, hearing the invariant guide-tone tritone lock smoothly onto Live Steel Dock grips.'
  },

  {
    id: 'theo203_u4_barry_harris_psg',
    courseId: 'THEO_203',
    number: 4,
    title: 'Unit 4 — Symmetrical Diminished Systems (6 Diminished 4 PSG & C6 Essay)',
    subtitle: 'Barry Harris 8-note 6th-Diminished scale (1–2–3–4–5–♯5–6–7) alternating 6th ↔ °7 inversions on E9 & C6 Pedal Steel',
    estimatedMinutes: 35,
    sourceCitations: [
      '6 Diminished 4 PSG (Barry Harris System for E9 & C6 Pedal Steel — entire treatise)',
      'C6 Essay (Pedal Steel — Pedals 5–8 "Boo-wah" & Knee Levers)',
      'Solo Jazz Piano Part 1 (Barry Harris Chord-Melody Passing Chords)'
    ],
    guidedReadings: [
      {
        sourceId: 'six_dim_4_psg',
        sectionLabel: 'Entire 6-Page Treatise: Major/Minor 6th-Diminished Tabs on E9 & C6',
        pageRange: 'pp. 1–6',
        role: 'pedal_steel',
        takeawayPreview:
          'Maps the full 8-note harmonized Major & Minor 6th-Diminished scale onto 4-string E9 & C6 grips, highlighting A-pedal, E-lower, adjacent C6 rakes & E9 skipped-string fingerings.'
      },
      {
        sourceId: 'c6_essay',
        sectionLabel: 'C6th Essay: Pedals 5, 6, 7, 8 ("Boo-wah") & C→B / C→C♯ / A→A♭ Levers',
        pageRange: 'pp. 1–6',
        role: 'pedal_steel',
        takeawayPreview:
          'Details single and combined C6 jazz voicings including Buddy Emmons’ Pedal 8 Night Life voicing, 9♯11 combos (5+A-A♭), diminished stacks (6+5) & augmented lines.'
      },
      {
        sourceId: 'solo_jazz_piano_part1',
        sectionLabel: 'Solo Jazz Piano Part 1: 6th-Diminished Passing & Borrowed Chords',
        pageRange: 'Full Text',
        role: 'primary',
        takeawayPreview:
          'Demonstrates how alternating Tonic 6th and Diminished 7th harmonizes complete standards using rich inner chromatic motion.'
      }
    ],
    auralContrast: {
      title: 'Diatonic Block Scale vs. Barry Harris Alternating 6th ↔ °7 Scale',
      instruction:
        'Hear Option A (ordinary diatonic triad harmonization lacking chromatic glue) vs. Option B (Barry Harris’s 8-note Major 6th-Diminished harmonized scale C6 → D°7 → C6/E → F°7 → C6/G → G♯°7 → C6/A → B°7).',
      optionA: {
        label: 'A · Plain Diatonic Scale Chords (Static Triads)',
        midis: [48, 52, 55, 50, 53, 57, 52, 55, 59, 53, 57, 60]
      },
      optionB: {
        label: 'B · Barry Harris 6th-Diminished Harmonized Scale (Alternating 6th ↔ °7)',
        midis: [48, 52, 55, 57, 50, 53, 56, 59, 52, 55, 57, 60, 53, 56, 59, 62]
      },
      takeaway:
        'Adding ONE chromatic tone (#5) converts the 7-note scale into an 8-note symmetrical machine: every scale step harmonizes cleanly as an alternating inversion of Tonic 6th or Diminished 7th!'
    },
    lessonSections: [
      {
        heading: '1. The 8-Note Rosette Stone: 6 Diminished 4 PSG (E9 & C6)',
        paragraphs: [
          'As detailed on pages 1–5 of your treatise 6 Diminished 4 PSG, Barry Harris unlocks every chord melody by adding ONE passing note—the sharp 5th (♯5)—to Major or Minor: 1–2–3–4–5–♯5–6–7. Because an 8-note scale splits symmetrically into two alternating four-note chords, harmonizing degrees 1–3–5–6 yields the four inversions of Tonic Major 6 (C–E–G–A, or Minor 6 C–E♭–G–A), while degrees 2–4–♯5–7 yield the four inversions of a single Diminished 7th family (D–F–G♯–B)!',
          'Your treatise emphasizes two breakthrough insights for pedal steelers: (a) On C6, open tuning IS already a 6th chord—allowing adjacent 4-string "raking" grips bottom-up up the scale (and substituting bar shifts where an A→B♭ lower isn’t installed); (b) On E9, thinking bottom-up unlocks C6-style lush jazz harmony by combining String 10 A-pedal raise (B→C♯) and String 8 lower (E→E♭) using 4-finger or arpeggiated grips across skipped strings—plus treating E6 cleanly as relative C♯m7!'
        ],
        steelInsight:
          'Borrowing 1, 2, or 3 notes from the opposite chord (e.g., swapping ONE note of C6 into °7) creates instant Maj7, m7♭5, Dom7♭9, and 6/9 passing voicings without leaving your pocket!'
      },
      {
        heading: '2. C6 Essay Mechanics: Pedals 5–8 ("Boo-wah") & Knee-Lever Jazz Combos',
        paragraphs: [
          'Your C6_essay.pdf maps this exact contrapuntal world onto the 10-string C6 neck: Pedal 5 (lowers str 5 G→F♯, raises str 9 F→F♯ & str 10 C→D) gives D, D7, D9, Am6, and F♯m7♭5; Pedal 6 (raises str 2 E→F, lowers str 6 E→E♭) gives F9/F13, Cm6, and Dm; Pedal 8 ("Boo-wah"—famously used by Buddy Emmons on Ray Price’s "Night Life" dropping str 10 C→A, str 9 F→E, and raising str 7 C→C♯) unlocks A7♯9 and C♯°7.',
          'Meanwhile single knee levers reshape color without touching feet: C→B (str 3) yields Cmaj7/Cmaj9/G6/9; C→C♯ (str 3 & 7) frames fifth-on-top major/diminished chords; A→A♭ (str 4) unlocks FmMaj7 and symmetrical augmented stacks (C/E/A♭ aug); and combos like 6+5 (F♯°7 / G♯7♭9), 5+A-A♭ (D9♯11), and 8+A-B♭ (A7♭9) cover virtually every jazz standard!'
        ],
        steelInsight:
          'Open Tab B of Stage 4’s flagship Barry Harris & C6 Playground right now to audition every single C6_essay Pedal/Lever combo and project it onto the Live Steel Dock.'
      }
    ],
    workedExample: {
      title: 'Harmonizing E Major Bottom-Up (6 Diminished 4 PSG Method)',
      steps: [
        '1. Degree 1 (E): E6 root position (E–G♯–B–C♯).',
        '2. Degree 2 (F♯): F♯°7 (F♯–A–B♯/C–D♯) — on E9, engage String 8 E→E♭ + bar/A-pedal transitions.',
        '3. Degree 3 (G♯): E6 1st inversion (G♯–B–C♯–E).',
        '4. Borrowed Pivot: Lower 6th→♯5 inside E6 to morph seamlessly into Diminished passing harmony between any melody notes!'
      ],
      midis: [52, 56, 59, 61, 54, 57, 60, 63, 56, 59, 61, 64]
    },
    coachSteps: [
      {
        id: 't203_u4_q1',
        prompt: 'Why does Barry Harris insert #5 into the Major scale (1–2–3–4–5–#5–6–7) in "6 Diminished 4 PSG"?',
        hint: 'Count how many inversions a 4-note 6th chord and a 4-note diminished 7th chord sum to.',
        options: [
          'It creates an 8-note symmetrical scale harmonized cleanly by 4 alternating Major 6 inversions and 4 Diminished 7 inversions',
          'Because the Major scale lacks a Perfect 5th',
          'To replace all tonic chords with Whole-Tone clusters',
          'Because diminished chords contain five notes'
        ],
        correctIndex: 0,
        explanation:
          'Exactly! 4 Major 6 inversions + 4 Diminished 7 inversions = 8 alternating scale chords connecting every melody note smoothly.'
      },
      {
        id: 't203_u4_q2',
        prompt: 'In "C6 Essay", what chords and sonic signature are unlocked by Pedal 8 (the "Boo-wah" pedal from Buddy Emmons’s Night Life) and Pedal 6+5 together?',
        hint: 'Check Pages 3 and 5 of C6_essay.pdf.',
        options: [
          'Pedal 8 gives A/A7/A7♯9/C♯dim with deep C→A drop on String 10; Pedal 6+5 gives symmetrical F♯/A/C/E♭ diminished & G♯7♭9 voicings',
          'Pedal 8 lowers strings 1 and 2 to play open E9 major triads only',
          'Pedal 6+5 raises all strings one octave',
          'C6 has no knee levers or diminished pedals'
        ],
        correctIndex: 0,
        explanation:
          'Spot on! Pedal 8’s dramatic String 10 C→A bass drop paired with A7♯9 colors and Pedal 6+5’s diminished symmetry form the core of C6 jazz pedal steel.'
      }
    ],
    sandboxKind: 'barry_harris_psg_c6',
    pedalSteelDeepDive:
      'Explore BOTH tabs in Stage 4: harmonize melodies with Barry Harris 6th-Diminished + Borrowed Tones (Close & Drop-2) AND audition every E9/C6 Pedal 5–8 & knee-lever voicing from 6 Diminished 4 PSG & C6 Essay!'
  }
];

const AURL_201_MODULES: CourseModuleSpec[] = [
  {
    id: 'aurl201_u1_partimento_keyboard',
    courseId: 'AURL_201',
    number: 1,
    title: 'Unit 1 — Keyboard & Partimento Figured-Bass Realization',
    subtitle: 'Realizing figured basses and Galant schemata (Rule of the Octave, Prinner, Romanesca) across keys by ear',
    estimatedMinutes: 25,
    sourceCitations: [
      'Aldwell & Schachter — Appendix I: "Keyboard Progressions" (Units 6–21, pp. 619–628)',
      'Walter Piston — Harmony (Ch. 19: Keyboard Practice, p. 222)'
    ],
    guidedReadings: [
      {
        sourceId: 'aldwell_schachter',
        sectionLabel: 'Appendix I: "Keyboard Progressions" (Units 6–21)',
        pageRange: 'pp. 619–628',
        role: 'primary',
        takeawayPreview:
          'Structured figured-bass and soprano-given keyboard realizations translating all diatonic voice-leading principles into tactile fluency.'
      },
      {
        sourceId: 'piston_harmony',
        sectionLabel: 'Ch. 19: The Sequence & Keyboard Practice',
        pageRange: 'p. 222',
        role: 'drill',
        takeawayPreview:
          'Provides continuous unfigured sequence patterns designed for immediate 12-key transposition.'
      }
    ],
    auralContrast: {
      title: 'Static Bass vs. Galant Prinner & Rule-of-the-Octave Flow',
      instruction:
        'Hear Option A (a simple bass note progression) vs. Option B (classical 18th-century Prinner Partimento riposte descending ^4–^3–^2–^1 underneath a singing ^6–^5–^4–^3 soprano line).',
      optionA: {
        label: 'A · Bare Unharmonized Bass Motion (^4 – ^3 – ^2 – ^1)',
        midis: [53, 52, 50, 48],
        arpeggiate: true
      },
      optionB: {
        label: 'B · Complete Galant Prinner Realization (^6–^5–^4–^3 / Bass ^4–^3–^2–^1)',
        midis: [53, 60, 65, 69, 52, 60, 64, 67, 50, 59, 62, 65, 48, 60, 64, 64]
      },
      takeaway:
        'Partimento trains you to look at a naked bass line and immediately hear/realize its idiomatic 18th-century upper chords by muscle and ear reflex.'
    },
    lessonSections: [
      {
        heading: '1. Realizing Rule of the Octave & Galant Bass Schemata',
        paragraphs: [
          'Italian conservatory students never memorized endless worksheets—they practiced Partimento: a single unfigured bass line carried implied soprano replies depending solely on scale degree! Under the Rule of the Octave (Regola dell’Ottava), ascending bass degrees naturally carry ^1(5/3) – ^2(4/3) – ^3(6/3) – ^4(6/5) – ^5(5/3) – ^6(6/3) – ^7(6/5) – ^8(5/3).',
          'When you recognize a stepwise ^4–^3–^2–^1 bass descent (the Prinner riposte) or oscillating Romanesca, your ear and fingers lock the matching 6/3 and V4/3 grips effortlessly across keys.'
        ],
        steelInsight:
          'Realizing unfigured basses over Strings 10/8 on E9 or C6 turns accompaniment reading into spontaneous 3-voice improvisation.'
      }
    ],
    workedExample: {
      title: 'Realizing an Aldwell & Schachter Appendix I Pattern in E Major',
      steps: [
        '1. Establish Bass ^1 (E2) with Soprano ^3 (G#4) on top.',
        '2. Step Bass up ^2 (F#2) realizing passing V4/3 (D4–B3–A4), landing on Bass ^3 (G#2) supporting I6!',
        '3. Continue via Bass ^4 (A2) IV → V6/4–5/3 (B2) → PAC in E!'
      ],
      midis: [52, 59, 64, 68, 54, 61, 66, 69, 56, 59, 64, 64]
    },
    coachSteps: [
      {
        id: 'a201_u1_q1',
        prompt: 'In an 18th-century Galant Prinner riposte, what bass scale-degree trajectory signals the descending parallel 6th/10th upper reply (^6–^5–^4–^3)?',
        hint: 'Tracks downward from Subdominant home.',
        options: ['^4 – ^3 – ^2 – ^1 descending bass', '^1 – ^5 – ^1 leap', '^♭6 – ^♯4 – ^5', 'Ascending chromatic scale'],
        correctIndex: 0,
        explanation:
          'Spot on: Bass ^4–^3–^2–^1 paired with ^6–^5–^4–^3 forms the quintessential Galant Prinner cadence reply.'
      }
    ],
    sandboxKind: 'satb_suspension_partimento',
    pedalSteelDeepDive:
      'Use Stage 4’s Galant Partimento Realizer to switch between Prinner, Romanesca, Monte, Fonte, Quiescenza & Rule of the Octave in any key, then launch it in SATB Studio!'
  },

  {
    id: 'aurl201_u2_mehegan_12key',
    courseId: 'AURL_201',
    number: 2,
    title: 'Unit 2 — Mehegan 12-Key Standards & Inversion Drills',
    subtitle: 'Sec. II–III (Lessons 7–25): transposing diatonic standard changes and inversions cleanly across all 12 keys',
    estimatedMinutes: 25,
    sourceCitations: [
      'John Mehegan — Tonal and Rhythmic Principles (Sections II–III, Lessons 7–25, pp. 22–43)',
      'Jazz Ear Training (Functional Progression Recognition)'
    ],
    guidedReadings: [
      {
        sourceId: 'mehegan_tonal_rhythmic',
        sectionLabel: 'Sections II–III, Lessons 7–25: 12-Key Standards & Chord Inversions',
        pageRange: 'pp. 22–43',
        role: 'primary',
        takeawayPreview:
          'Bridges the 60-chord static vocabulary into real standard chord progressions (I–vi–ii–V, I–IV–iii–vi, cycle bridges) across all 12 keys.'
      },
      {
        sourceId: 'jazz_ear_training',
        sectionLabel: 'Functional Progression & Bass Motion Ear Drills',
        pageRange: 'Full Text',
        role: 'drill',
        takeawayPreview:
          'Tests instantaneous recognition of ii–V–I and deceptive/turnaround variations in varied tonalities.'
      }
    ],
    auralContrast: {
      title: 'Uninverted Jumping Shapes vs. Inverted Left-Hand / Pedal Smoothness',
      instruction:
        'Listen to Option A (root-position chords sliding erratically up/down the neck) vs. Option B (using smooth 2nd/3rd inversions so guide tones glide within 2 frets across I–vi–ii–V).',
      optionA: {
        label: 'A · Root-Position Jumps (Wide Voice Movement)',
        midis: [48, 60, 64, 67, 57, 69, 72, 76, 50, 62, 65, 69]
      },
      optionB: {
        label: 'B · Mehegan Tight Inverted Voice Leading (Stationary Frame)',
        midis: [48, 60, 64, 67, 45, 60, 64, 67, 50, 60, 65, 69]
      },
      takeaway:
        'Mastering inversions in all 12 keys turns frantic fret jumping into calm single-pocket voice leading.'
    },
    lessonSections: [
      {
        heading: '1. From Isolated 60 Chords to Living Standards (Mehegan Sec. II–III)',
        paragraphs: [
          'In Lessons 7–25, Mehegan shows why most amateurs freeze when asked to play "All the Things You Are" or a simple turnaround in E or A♭: they learned shapes anchored to root position in C instead of hearing Roman-numeral functions in 12 keys.',
          'By practicing alternating root-position and inverted "A/B" guide-tone shapes around fixed register windows (say Middle C to C5), every I–vi–ii–V–iii–vi–ii–V progression keeps inner voices gliding seamlessly across key centers.'
        ],
        steelInsight:
          'Test your ability to play a full I–vi–ii–V turnaround in Stage 4’s Phrase Builder across sharp and flat keys, keeping Live Steel Dock pockets within 3 frets!'
      }
    ],
    workedExample: {
      title: 'Connecting Imaj7 → vi7 → ii7 → V7 Without Shuffling Voices',
      steps: [
        '1. Imaj7 (C): E4–G4–B4–C5 above C bass.',
        '2. vi7 (Am7): Keep E4–G4–C5 steady, just nudge B4→A4!',
        '3. ii7 (Dm7): Step G4→F4 and E4→D4 (keeping C5 & A4 steady)!',
        '4. V7 (G13): Step C5→B4 and A4→E4/F4 cleanly!'
      ],
      midis: [48, 64, 67, 71, 45, 64, 67, 69, 50, 62, 65, 69, 43, 62, 65, 71]
    },
    coachSteps: [
      {
        id: 'a201_u2_q1',
        prompt: 'Why does Mehegan Lessons 7–25 prioritize alternating inversions ("A" and "B" voicings) across 12 keys?',
        hint: 'Compare jumping 7 frets on the neck vs. dropping 1 or 2 semitones in place.',
        options: [
          'To keep chord progressions connected smoothly inside one register without jarring voice leaps',
          'To eliminate roots, 3rds, and 7ths simultaneously',
          'Because jazz standards only stay in C Major',
          'To force parallel fifths in every bar'
        ],
        correctIndex: 0,
        explanation:
          'Correct! Alternating inversions ensures that falling-fifth root changes produce effortless 1-semitone inner voice leading.'
      }
    ],
    sandboxKind: 'diatonic_phrase_cadence',
    pedalSteelDeepDive:
      'Use Stage 4’s Phrase & Cadence Builder combined with the header’s 12-Key Cycle stepper to audition smooth functional inversions in every key.'
  }
];

const AURL_202_MODULES: CourseModuleSpec[] = [
  {
    id: 'aurl202_u1_coker_4cycle',
    courseId: 'AURL_202',
    number: 1,
    title: 'Unit 1 — 4-Stage Scalar & Pattern Engine (♩=120)',
    subtitle: 'Jerry Coker Patterns 1–148 across 12 keys and 4 root-motion cycles (5ths, Chromatic, Whole-Step, Minor 3rds)',
    estimatedMinutes: 25,
    sourceCitations: [
      'Jerry Coker — Patterns for Jazz (Patterns 1–148, pp. 4–100)',
      'Jerry Bergonzi — Inside Improvisation Vol. 1: Melodic Structures'
    ],
    guidedReadings: [
      {
        sourceId: 'coker_patterns_for_jazz',
        sectionLabel: 'Patterns 1–148: Major/Dominant/Minor Chords, Modes, Digital Patterns & ii–V–I',
        pageRange: 'pp. 4–100',
        role: 'primary',
        takeawayPreview:
          'Systematic 4-cycle transposition workouts for triads, 7ths, modes, and 1–2–3–5 digital cells across all 12 tonal centers.'
      },
      {
        sourceId: 'bergonzi_vol1',
        sectionLabel: 'Inside Improvisation Vol. 1: Permutive 4-Note Structures',
        pageRange: 'Full Text',
        role: 'drill',
        takeawayPreview:
          'Applies 24 permutations of simple 1–2–3–5 melodic shapes through rhythmic progressions.'
      }
    ],
    auralContrast: {
      title: 'Stepwise Scale Running vs. Musical 1–2–3–5 Digital Patterning',
      instruction:
        'Hear Option A (robotic up-and-down scale) vs. Option B (Coker 1–2–3–5 digital cell cycling through Cycle of Fifths C → F → B♭ → E♭).',
      optionA: {
        label: 'A · Scalar Treadmill (Predictable Linear Steps)',
        midis: [60, 62, 64, 65, 67, 69, 71, 72],
        arpeggiate: true
      },
      optionB: {
        label: 'B · Coker 1–2–3–5 Cell Across Cycle of 5ths (C → F → B♭)',
        midis: [60, 62, 64, 67, 65, 67, 69, 72, 58, 60, 62, 65],
        arpeggiate: true
      },
      takeaway:
        'Practicing concise cells through 4 distinct root-motion paths prevents "C-Major bias" and builds true multi-key mental mapping.'
    },
    lessonSections: [
      {
        heading: '1. Why Four Cycles Beat Random Key Hopping',
        paragraphs: [
          'Jerry Coker Patterns 1–148 reveals why many musicians can play a lick in G or C yet crash on a bridge in A♭ or E: random transposition forgets ear-to-ear continuity. Instead, drill every cell (e.g., 1–2–3–5, triad pair, or bebop enclosure) through FOUR ordered root cycles at target tempo ♩=120:',
          'Stage 1: Cycle of 5ths (C→F→B♭→E♭... — mirrors standard harmonic motion); Stage 2: Chromatic (+1 semitone — forces absolute pitch-bar independence); Stage 3: Whole-Steps (splits into two hexatonic whole-tone tracks); Stage 4: Minor 3rds (diminished symmetry!). Clearing ♩=120 cleanly earns real-time fluency.'
        ],
        steelInsight:
          'Watch E9 pocket ergonomics transform across cycles: moving in Minor 3rds steps cleanly every 3 frets, whereas Cycle of 5ths rewards switching between Open/A+B/No-Pedal adjacent pockets!'
      }
    ],
    workedExample: {
      title: 'Running Digital Cell 1–2–3–5 Through Stage 1 & Stage 4 at ♩=120',
      steps: [
        '1. Lock 1–2–3–5 in C (C–D–E–G).',
        '2. Stage 1 (5ths): Immediately connect into F (F–G–A–C) → B♭ (B♭–C–D–F) → E♭.',
        '3. Stage 4 (Minor 3rds): Jump C → E♭ → G♭ → A — verifying ♩=120 tempo gate in Stage 4!'
      ],
      midis: [60, 62, 64, 67, 65, 67, 69, 72, 58, 60, 62, 65]
    },
    coachSteps: [
      {
        id: 'a202_u1_q1',
        prompt: 'What are the four canonical root-motion cycles used in Pedalgogue’s Coker 4-Stage Pattern Engine?',
        hint: 'Think of the four harmonic symmetries separating 12 chromatic keys.',
        options: [
          'Cycle of 5ths, Chromatic Semitones, Whole-Steps, and Minor 3rds',
          'Only C Major and G Major',
          'Diminished 4ths and Augmented Unisons only',
          'Major 7ths alternating with Minor 9ths'
        ],
        correctIndex: 0,
        explanation:
          'Spot on: drilling every melodic pattern across 5ths, Chromatic, Whole-Step, and Minor-3rd cycles unlocks all 12 keys without positional crutches.'
      }
    ],
    sandboxKind: 'coker_four_cycle_engine',
    pedalSteelDeepDive:
      'Open Stage 4’s Coker 4-Cycle Pattern Engine: switch pattern cells, step through Stages 1–4, dial tempo up to the ♩=120 gate, and audition every transposition onto your Steel Dock.'
  },

  {
    id: 'aurl202_u2_tune_memory',
    courseId: 'AURL_202',
    number: 2,
    title: 'Unit 2 — Standard Tune Memorization & Sight Fluency',
    subtitle: 'Aebersold systematic tune learning, harmonic Romanization & higher-position fretboard reading',
    estimatedMinutes: 20,
    sourceCitations: [
      'Aebersold Jazz Handbook — Tips for Learning a New Tune',
      'Jamey Aebersold — Jazz Play Along Vols. 1–110 (Folder)',
      'William Leavitt — A Modern Method for Guitar Vol. 2'
    ],
    guidedReadings: [
      {
        sourceId: 'aebersold_handbook',
        sectionLabel: 'Aebersold Jazz Handbook: Tips for Learning a New Tune',
        pageRange: 'Full Guide',
        role: 'primary',
        takeawayPreview:
          'Codifies singing melody + bass roots, analyzing Roman numerals/key centers, and memorizing form before touching recordings.'
      },
      {
        sourceId: 'aebersold_folder',
        sectionLabel: 'Jamey Aebersold — Jazz Play Along Vols. 1–110',
        pageRange: 'Drive Folder',
        role: 'drill',
        takeawayPreview:
          '110 complete play-along backing libraries for applying cycle drills inside real standards.'
      },
      {
        sourceId: 'modern_method_guitar_2',
        sectionLabel: 'Modern Method Vol. 2: Upper-Position Reading & Altered Keys',
        pageRange: 'Full Text',
        role: 'drill',
        takeawayPreview:
          'Advances reading fluency cleanly past first position across flats/sharps and polyphonic duets.'
      }
    ],
    auralContrast: {
      title: 'Bar-by-Bar Guessing vs. Chunked Form + Functional Key Centers',
      instruction:
        'Hear how chunking "Autumn Leaves" / a standard 8-bar block reduces 8 separate chords into just two unified functional events: [ii–V–I in Relative Major] + [iiø–V7–i in Minor].',
      optionA: {
        label: 'A · Isolated Unconnected Bar Chords (High Cognitive Load)',
        midis: [48, 55, 58, 63, 53, 57, 63, 69]
      },
      optionB: {
        label: 'B · Chunked Major ii–V–I → Minor iiø–V7–i Harmonic Arc',
        midis: [48, 58, 63, 67, 41, 57, 63, 69, 46, 57, 62, 65, 43, 53, 58, 63]
      },
      takeaway:
        'Chunking standards into major vs. minor ii–V–I modules slashes memory load by 75% and enables effortless 12-key transposition.'
    },
    lessonSections: [
      {
        heading: '1. The Aebersold Tune-Acquisition Checklist',
        paragraphs: [
          'The Aebersold Handbook lays out a battle-tested routine for memorizing any tune permanently: (1) Listen to 3 great recordings without touching your instrument; (2) Sing the melody cleanly over a metronome; (3) Reduce the harmonic roadmap into simple chunks ("A-section = IVmaj7 to iv7 backdoor; Bridge = Cycle of 5ths"); (4) Practice ONLY the 3rds & 7ths and root arpeggios via Coker’s 4 cycles.'
        ],
        steelInsight:
          'Once a tune is chunked by Roman function (IV–iv–iii–vi–ii–V–I), transposing to a singer’s strange key (say B or F♯) on pedal steel takes zero extra effort—just shift the reference pocket!'
      }
    ],
    workedExample: {
      title: 'Chunking an 8-Bar Standard A-Section Into 2 Functional Blocks',
      steps: [
        '1. Bars 1–4: Recognize Cm7 – F7 – B♭maj7 – E♭maj7 as simply [ii – V – I – IV] in B♭ Major!',
        '2. Bars 5–8: Recognize Am7♭5 – D7 – Gm7 as [iiø – V7 – i] in Relative G Minor!',
        '3. Practice connecting B♭maj7 → Am7♭5 smooth guide tones across all 4 Coker cycles in Stage 4.'
      ],
      midis: [48, 58, 63, 67, 41, 57, 63, 69, 46, 57, 62, 65, 45, 55, 60, 63]
    },
    coachSteps: [
      {
        id: 'a202_u2_q1',
        prompt: 'What is the fastest way recommended in the Aebersold Handbook to memorize a 32-bar jazz standard without forgetting changes under pressure?',
        hint: 'Apply Cognitive Load Chunking (Tiers 1–2) rather than memorizing 32 isolated bar names.',
        options: [
          'Group chords into functional ii–V–I & turnaround chunks tied to key centers while singing the melody and bass line',
          'Read only fret numbers without knowing key centers',
          'Memorize chord names alphabetically without audio',
          'Skip the bridge until performance night'
        ],
        correctIndex: 0,
        explanation:
          'Exact! Grouping chords into functional key-center chunks encodes musical logic permanently in long-term memory.'
      }
    ],
    sandboxKind: 'coker_four_cycle_engine',
    pedalSteelDeepDive:
      'Practice running 1–2–3–5 and Bebop Enclosure cells in Stage 4 across all 12 keys at ♩=120 to build automatic bandstand transposition.'
  }
];

export const TIER_1_COURSE_MODULES: Record<Tier1CourseId, CourseModuleSpec[]> = {
  THEO_201: THEO_201_MODULES,
  THEO_202: THEO_202_MODULES,
  THEO_203: THEO_203_MODULES,
  AURL_201: AURL_201_MODULES,
  AURL_202: AURL_202_MODULES
};
