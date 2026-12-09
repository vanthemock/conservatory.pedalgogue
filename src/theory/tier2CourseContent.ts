// ============================================================================
// PEDALGOGUE CONSERVATORY — GOLD-STANDARD TIER 2 TEXTBOOK & COACH MODULES
// 17 Hyperlinked, Source-Digested Units across 5 Tier 2 Courses (30 Credits):
//   THEO 301 (4 Units): Advanced Chromatic Harmony & Monotonality
//   THEO 302 (5 Units): Formal Function (Caplin), Developing Variation & Belkin
//   THEO 303 (4 Units): Modal Harmony, Upper Structures, Reharm & Dobbins Horns
//   AURL 301 (2 Units): Symmetrical/Altered Hearing & Modulating Standards
//   AURL 302 (2 Units): Bergonzi Vol. 4 Odd Groupings & Drop-In Form Recovery
// ============================================================================

import type { CourseModuleSpec } from './tier0CourseContent';

export type Tier2CourseId = 'THEO_301' | 'THEO_302' | 'THEO_303' | 'THEO_304' | 'AURL_301' | 'AURL_302';

const THEO_301_MODULES: CourseModuleSpec[] = [
  {
    id: 'theo301_u1_modal_mixture',
    courseId: 'THEO_301',
    number: 1,
    title: 'Unit 1 — Modal Mixture, Applied Chords & Diatonic Modulation',
    subtitle: 'Parallel major/minor interchange (iv, iiø7, ♭VI, ♭III, ♭VII), chromatic mediants & pivot-chord modulation',
    estimatedMinutes: 25,
    sourceCitations: [
      'Aldwell & Schachter — Harmony & Voice Leading (Pt. V, Units 22–26, pp. 377–463)',
      'Arnold Schoenberg — Structural Functions of Harmony (Ch. VII, pp. 51–56)'
    ],
    guidedReadings: [
      {
        sourceId: 'aldwell_schachter',
        sectionLabel: 'Part V, Units 22–26: Leading-Tone 7ths, Mixture, Applied V/VII & Diatonic Modulation',
        pageRange: 'pp. 377–463',
        role: 'primary',
        takeawayPreview:
          'Codifies parallel mixture chords (iv, iiø7, ♭VI, ♭III, ♭VII), chromatic third relationships, and clean diatonic pivot modulations to closely related keys.'
      },
      {
        sourceId: 'schoenberg_structural_functions',
        sectionLabel: 'Ch. VII: "Interchangeability of Major and Minor"',
        pageRange: 'pp. 51–56',
        role: 'primary',
        takeawayPreview:
          'Demonstrates how borrowing tonic-minor harmonies enriches Major without destabilizing the underlying tonic gravitational center.'
      }
    ],
    auralContrast: {
      title: 'Diatonic IV–V–I vs. Dark Parallel Mixture (iv – ♭VI – V7 – I)',
      instruction:
        'Hear Option A (pure bright Major subdominant F→G→C) against Option B (borrowing ♭6̂ = A♭ inside Fm & A♭ Major before resolving luminously back to C Major).',
      optionA: {
        label: 'A · Diatonic Major Subdominant (I – IV – V7 – I)',
        midis: [48, 60, 64, 67, 53, 60, 65, 69, 43, 59, 62, 65, 48, 60, 64, 67]
      },
      optionB: {
        label: 'B · Modal Mixture Borrowing (I – iv – ♭VI – V7 – I)',
        midis: [48, 60, 64, 67, 53, 60, 65, 68, 44, 60, 63, 68, 43, 59, 62, 65, 48, 60, 64, 67]
      },
      takeaway:
        'Modal mixture swaps only ^♭6, ^♭3, or ^♭7 from parallel minor—creating poignant harmonic shadow while keeping C unequivocally centered.'
    },
    lessonSections: [
      {
        heading: '1. Modal Mixture & Chromatic Mediants Under Monotonality',
        paragraphs: [
          'Aldwell & Schachter Part V (Units 22–24) expand the diatonic palette systematically from two sources: first, Applied (Secondary) dominants and vii°7s that briefly tonicize any diatonic triad (V7/V, vii°7/vi); second, Modal Mixture—borrowing chords directly from the parallel minor key (^♭3, ^♭6, ^♭7). Borrowing ^♭6 alone flips bright IV into aching minor iv and transforms ii7 into poignant half-diminished iiø7.',
          'Combining ^♭6 and ^♭3 unlocks Romantic Chromatic Mediants (♭VI and ♭III alongside Major III and VI): third-related triads sharing a single common tone (e.g., C in C Major ↔ A♭ Major) that deliver sweeping cinematic lifts without losing tonal focus.'
        ],
        steelInsight:
          'Holding your E9 A+B pedals on IV and dropping the E→E♭ knee lever turns IV major into dark mixture iv minor on the spot—preserving top common tones while sinking the 3rd cleanly!'
      },
      {
        heading: '2. Pivot-Chord Modulation to Closely Related Keys',
        paragraphs: [
          'Diatonic modulation changes key center smoothly by selecting a Pivot Chord belonging simultaneously to both the old key and the new target key (typically a pre-dominant like vi in C = ii in G!). Once the pivot passes cleanly through the new key’s Dominant (e.g., D7 in G) and closes on an authentic cadence, ears accept the new tonic seamlessly without whiplash.'
        ],
        steelInsight:
          'Practice hearing vi of Home Key transform mentally into ii of Dominant: hold an Am7 grip on Strings 6–4 and slide smoothly into D9 → G6.'
      }
    ],
    workedExample: {
      title: 'Building a Pivot Modulation C → A♭ (Chromatic Mediant) via Mixture',
      steps: [
        '1. Establish Tonic C (C–E–G).',
        '2. Borrow C Minor’s iv (Fm = F–A♭–C) sharing tonic C as common tone!',
        '3. Reinterpret Fm as vi of A♭ Major → step cleanly to B♭m7 (ii) → E♭7 (V7) → A♭ Major!'
      ],
      midis: [48, 60, 64, 67, 53, 60, 65, 68, 46, 58, 61, 68, 51, 58, 63, 67, 44, 60, 63, 68]
    },
    coachSteps: [
      {
        id: 't301_u1_q1',
        prompt: 'Which scale degree from parallel minor creates the hallmark bittersweet darkening in both iv and iiø7?',
        hint: 'Look at A♭ inside Fm (F–A♭–C) and Dm7♭5 (D–F–A♭–C) in C Major.',
        options: ['Lowered ^♭6 (pulling downward toward ^5)', 'Raised ^♯4', 'Raised ^♯2', 'Natural ^7'],
        correctIndex: 0,
        explanation:
          'Spot on: ^♭6 sits just a half-step above Dominant ^5, saturating iv, iiø7, and ♭VI with strong pre-dominant downward gravity.'
      }
    ],
    sandboxKind: 'chromatic_regions_pivot',
    pedalSteelDeepDive:
      'Explore the Schoenberg Region Map & Chromatic Workbench in Stage 4: click Mixture regions (`t`, `sd`, `♭SM`, `♭M`) to audition live transitions onto your Steel Dock.'
  },

  {
    id: 'theo301_u2_chromatic_predominants',
    courseId: 'THEO_301',
    number: 2,
    title: 'Unit 2 — Chromatic Predominants (♭II6, It+6, Fr+6, Ger+6)',
    subtitle: 'The Neapolitan Sixth and Italian, French & German Augmented Sixth chords as linear intensifications of V',
    estimatedMinutes: 30,
    sourceCitations: [
      'Aldwell & Schachter — Harmony & Voice Leading (Pt. VI, Unit 28 pp. 490–509; Unit 29 pp. 512–537)'
    ],
    guidedReadings: [
      {
        sourceId: 'aldwell_schachter',
        sectionLabel: 'Part VI, Unit 28: "The Phrygian II (Neapolitan)"',
        pageRange: 'pp. 490–509',
        role: 'primary',
        takeawayPreview:
          'Explains why ♭II6 puts ^4 in the bass and resolves ^♭2 down by diminished 3rd directly to leading tone ^7 inside V7.'
      },
      {
        sourceId: 'aldwell_schachter',
        sectionLabel: 'Part VI, Unit 29: "Augmented Sixth Chords"',
        pageRange: 'pp. 512–537',
        role: 'primary',
        takeawayPreview:
          'Derives It+6, Fr+6, and Ger+6 linearly as outward semitone wedges (^♭6 → ^5 in bass; ^♯4 → ^5 in upper voice) plus Ger+6 → I6/4 → V parallel-fifth avoidance.'
      }
    ],
    auralContrast: {
      title: 'Neapolitan ^♭2→^7 Plunge vs. Augmented Sixth Wedge (♭6̂→5̂ / ♯4̂→5̂)',
      instruction:
        'Compare Option A (Neapolitan ♭II6 descending smoothly in the soprano D♭→B♮ over G7) against Option B (German +6 locking Bass A♭ and Soprano F# in an augmented-6th wedge pinching cleanly onto Dominant octave G!).',
      optionA: {
        label: 'A · Neapolitan Sixth (♭II6 → V7 → I)',
        midis: [53, 53, 61, 68, 55, 59, 62, 65, 48, 60, 64, 64]
      },
      optionB: {
        label: 'B · German Augmented Sixth Wedge (Ger+6 → I6/4 → V7 → I)',
        midis: [44, 51, 60, 66, 43, 52, 60, 67, 43, 50, 59, 65, 48, 52, 60, 64]
      },
      takeaway:
        'Both ♭II6 and +6 chords intensify the approach to V by bracketing Dominant ^5 with chromatic half-step pressure (^♭6 above, ^♯4 below).'
    },
    lessonSections: [
      {
        heading: '1. The Phrygian II (Neapolitan Sixth ♭II6)',
        paragraphs: [
          'Originating in minor keys as a Phrygian ^♭2 adjustment to eliminate the diminished triad ii° (e.g., D–F–A♭ → D♭–F–A♭), ♭II6 places pre-dominant ^4 (F) in the bass so bass gravity mirrors IV → V while upper soprano ^♭2 (D♭) drops dramatically across the leading tone (^♭2 → ^7: a diminished 3rd!) before landing on tonic ^1.',
          'Classical voice leading doubles the ^4 bass and forbids parallel motion against ^5, treating ♭II6 as tonal drama’s sharpest pre-dominant color.'
        ],
        steelInsight:
          'At 1 fret above Tonic (with A+B engaged to sound F in bass and A♭/D♭ above), sliding straight down onto dominant chord inversions captures ♭II6 → V effortlessly.'
      },
      {
        heading: '2. Anatomy of It+6, Fr+6, and Ger+6 & Why Ger+6 Uses I6/4',
        paragraphs: [
          'Every Augmented Sixth chord shares the same symmetrical chromatic frame anchored on ^♭6 in the bass and ^♯4 in an upper voice—an interval of 10 semitones that pulls magnetically outward by opposite half-steps (^♭6 → ^5, ^♯4 → ^5) onto V’s octave! Their three flavors add distinct middle voices above ^♭6 and ^1:',
          'Italian +6 adds no extra pitch class (just doubles ^1 = A♭–C–C–F♯); French +6 adds ^2 (A♭–C–D–F♯, creating crisp whole-tone tension where ^2 holds smoothly into V!); German +6 adds ^♭3 (A♭–C–E♭–F♯, sounding like an A♭7!). Crucially, resolving Ger+6 straight to V causes forbidden parallel P5s (A♭/E♭ → G/D), so composers insert Cadential I6/4 first—or spell ^♭3 enharmonically as ^♯2 (D♯) into major I6/4!'
        ],
        steelInsight:
          'On E9, your Ger+6 shape IS literally a Dominant 7th pocket shifted onto ^♭6 (Fret 4 in C): release one lever cleanly into Cadential 6/4 before landing on V7.'
      }
    ],
    workedExample: {
      title: 'Resolving Ger+6 in C Without Parallel Fifths',
      steps: [
        '1. Build Ger+6: Bass A♭2, Tenor E♭3, Alto C4, Soprano F♯4.',
        '2. Insert I6/4 first: A♭2→G2, E♭3→E♮3 (raises to natural 3rd!), C4 holds, F♯4→G4!',
        '3. Resolve Cadential 6/4 cleanly down through V7 (G2–F3–B3–D4) to I!'
      ],
      midis: [44, 51, 60, 66, 43, 52, 60, 67, 43, 53, 59, 62, 48, 52, 60, 64]
    },
    coachSteps: [
      {
        id: 't301_u2_q1',
        prompt: 'Why does German Augmented Sixth (Ger+6) classically resolve to Cadential I6/4 before V rather than stepping directly to root-position V?',
        hint: 'Check the fifth interval between ^♭6 (A♭) and ^♭3 (E♭) moving directly to ^5 (G) and ^2 (D).',
        options: [
          'To avoid the consecutive parallel fifths (^♭6–^♭3 → ^5–^2) that direct resolution creates',
          'Because Ger+6 omits ^♭6 in the bass',
          'Because Cadential I6/4 converts Ger+6 into a Neapolitan ♭II6',
          'To avoid doubling the fifth of V'
        ],
        correctIndex: 0,
        explanation:
          'Spot on: interpolating I6/4 turns ^♭3→^3 (E♭→E♮) first, eliminating the hidden parallel 5ths cleanly.'
      }
    ],
    sandboxKind: 'chromatic_regions_pivot',
    pedalSteelDeepDive:
      'Open Stage 4’s Augmented Sixth Resolver to switch between It+6, Fr+6, Ger+6, and ♭II6, audition their SATB voice-leading paths, and send any score directly into SATB Studio!'
  },

  {
    id: 'theo301_u3_enharmonic_vagrant',
    courseId: 'THEO_301',
    number: 3,
    title: 'Unit 3 — Enharmonic Reinterpretation, Vagrant Chords & Chromatic 5–6',
    subtitle: 'Ger+6 ≡ V7 pivot modulation, symmetrical °7 & +3 vagrant chords, equal octave divisions & chromatic 5–6 chains',
    estimatedMinutes: 30,
    sourceCitations: [
      'Aldwell & Schachter — Harmony & Voice Leading (Pt. VI, Units 30–32, pp. 540–615; App. I, pp. 628–637)',
      'Arnold Schoenberg — Structural Functions (Ch. V–VI, pp. 35–50) & Theory of Harmony (Ch. IX–XV, XVIII–XIX)',
      'Hugo Riemann — Harmony Simplified (Ch. III–IV, §§10–20, pp. 107–170+)'
    ],
    guidedReadings: [
      {
        sourceId: 'aldwell_schachter',
        sectionLabel: 'Pt. VI Units 30–32 (Chromatic Voice Leading & Larger Contexts) & App. I',
        pageRange: 'pp. 540–615, 628–637',
        role: 'primary',
        takeawayPreview:
          'Details Ger+6 ≡ V7 enharmonic bridges, equal-division °7/augmented sequences, and linear chromatic 5–6 steps.'
      },
      {
        sourceId: 'schoenberg_structural_functions',
        sectionLabel: 'Ch. V–VI: "Transformations" & "Vagrant Harmonies"',
        pageRange: 'pp. 35–50',
        role: 'primary',
        takeawayPreview:
          'Explains why symmetrical "vagrant" chords (°7, +triads, Ger+6/V7) roam freely across distant keys.'
      },
      {
        sourceId: 'schoenberg_theory_of_harmony',
        sectionLabel: 'Ch. IX–XV & XVIII–XIX: Vagrant Chords, Remote Modulation & Fluctuating Tonality',
        pageRange: 'pp. 150–276, 345–384',
        role: 'supplemental',
        takeawayPreview:
          'Maps equal divisions of the octave onto remote voice-leading corridors.'
      },
      {
        sourceId: 'riemann_harmony_simplified',
        sectionLabel: 'Ch. III–IV: Sequences, Intermediate Cadences & Modulation (§§10–20)',
        pageRange: 'pp. 107–170+',
        role: 'supplemental',
        takeawayPreview:
          'Formalizes functional reinterpretation pivots between harmonic regions.'
      }
    ],
    auralContrast: {
      title: 'Identical Pitch Set (A♭–C–E♭–F♯/G♭) Pulling Into Two Opposite Worlds',
      instruction:
        'Listen to Option A (resolving as Ger+6 back into home C) vs. Option B (identical chord respelled as V7 resolving instantaneously down half-step into distant D♭ Major!).',
      optionA: {
        label: 'A · Home Resolution in C (Ger+6 → I6/4 → V7 → I)',
        midis: [48, 52, 60, 64, 44, 51, 60, 66, 43, 52, 60, 67, 48, 52, 60, 64]
      },
      optionB: {
        label: 'B · Enharmonic Pivot to Distant D♭ (Ger+6 ≡ V7/♭II → D♭ Major)',
        midis: [48, 52, 60, 64, 44, 51, 60, 66, 49, 53, 61, 65]
      },
      takeaway:
        'Because V7 and Ger+6 share exact equal-tempered pitches (just flipping ♭7 vs. ♯4), enharmonic reinterpretation opens a secret wormhole from C directly into D♭!'
    },
    lessonSections: [
      {
        heading: '1. Schoenberg’s Vagrant Chords: Ger+6 ≡ V7, °7 Symmetry & +Triads',
        paragraphs: [
          'Schoenberg coined the term "Vagrant Harmonies" for chords whose symmetrical construction obscures a single tonal root: Diminished 7ths (dividing 12 semitones by 3s), Augmented triads (dividing by 4s), and German Augmented Sixths / Dominant 7ths. Drop ANY single note of a °7 by one semitone and it turns immediately into a Dominant 7th aiming at a completely different tonic—giving four instantaneous exits from one chord!',
          'Even more potent in 19th-century Schubert and Brahms modulations is the Ger+6 ↔ V7 swap: a regular V7 chord (say G7) can suddenly act as Ger+6 in F♯ Minor/Major simply by sliding F♮ outward as E♯—telegraphing an effortless half-step key jump.'
        ],
        steelInsight:
          'Every 3 frets on pedal steel reproduces the exact same °7 voicing, and your Ger+6 pocket (Fret 4 in C) sits right alongside Fret 3 (I in C) and Fret 4 (I in D♭ when pedals lock)!'
      },
      {
        heading: '2. Equal Octave Divisions & The Chromatic 5–6 Sequence',
        paragraphs: [
          'When composers climb Bass by steady semitones or minor thirds across an entire octave without diatonic gravity, linear voice leading holds everything together. The Chromatic 5–6 series shifts alternating 5th→6th intervals chromatically upward (C–E–G → C–E–A♭ → D♭–F–A♭ → D♭–F–A...), generating sweeping late-Romantic sequences completely free of parallel fifths.'
        ],
        steelInsight:
          'Practice climbing the neck chromatically 1 fret per bar alternating Open (5) ↔ A-pedal (6) to hear lush Wagnerian chromatic 5–6 swells.'
      }
    ],
    workedExample: {
      title: '4-Way Modulation Exit From B–D–F–A♭ (°7)',
      steps: [
        '1. Drop B→B♭ = B♭7 → resolves to E♭ Major/Minor.',
        '2. Drop D→C♯/D♭ = D♭7 → resolves to G♭ Major.',
        '3. Drop F→E = E7 → resolves to A Major/Minor.',
        '4. Drop A♭→G = G7 → resolves back home to C Major!'
      ],
      midis: [47, 50, 53, 56, 43, 50, 53, 59, 48, 52, 55, 60]
    },
    coachSteps: [
      {
        id: 't301_u3_q1',
        prompt: 'Why is a Diminished 7th chord called a "vagrant" chord capable of pivoting to four different keys?',
        hint: 'Lower any single chord tone by one semitone.',
        options: [
          'It divides the octave into equal minor thirds, so lowering any one of its 4 voices by half-step yields a different Dominant 7th root',
          'Because it contains zero tritones',
          'Because it shares all 7 notes of C Major',
          'It only resolves to C Major'
        ],
        correctIndex: 0,
        explanation:
          'Spot on: lowering any one note of °7 transforms it symmetrically into V7 of four distinct keys separated by minor thirds!'
      }
    ],
    sandboxKind: 'chromatic_regions_pivot',
    pedalSteelDeepDive:
      'Use Stage 4’s Enharmonic Pivot Workbench to flip between `Ger+6 ≡ V7` and `°7 4-Way Symmetry`, audition the wormhole modulations, and project onto your Live Steel Dock.'
  },

  {
    id: 'theo301_u4_schoenberg_monotonality',
    courseId: 'THEO_301',
    number: 4,
    title: 'Unit 4 — Schoenberg’s Monotonality & Chart of the Regions (p. 20)',
    subtitle: 'Centripetal vs. centrifugal progressions, Direct/Indirect/Distant regions, extended tonality & roving harmony',
    estimatedMinutes: 25,
    sourceCitations: [
      'Arnold Schoenberg — Structural Functions of Harmony (Ch. III–IV pp. 15–34; Ch. VIII–X pp. 57–113; Ch. XI pp. 145–191; Chart p. 20)'
    ],
    guidedReadings: [
      {
        sourceId: 'schoenberg_structural_functions',
        sectionLabel: 'Ch. III–IV (Chart p. 20 & Regions I–II), Ch. VIII–X (Remote Regions) & Ch. XI (Roving)',
        pageRange: 'pp. 15–34, 57–113, 145–191',
        role: 'primary',
        takeawayPreview:
          'Presents Schoenberg’s 2D Chart of the Regions unifying all 12 keys and modes as regions inside ONE single overarching tonality ("Monotonality").'
      }
    ],
    auralContrast: {
      title: 'Direct Close Neighbor (sm: A Minor) vs. Distant Tritone Region (♭SM / Np)',
      instruction:
        'Listen to Option A stepping cleanly from C to its Direct Close partner Am (2 common tones!) vs. Option B plunging from C to Distant Neapolitan D♭/F# (0 common tones!).',
      optionA: {
        label: 'A · Direct & Close Shift (T → sm: C Major to A Minor)',
        midis: [48, 60, 64, 67, 45, 60, 64, 69]
      },
      optionB: {
        label: 'B · Remote Monotonal Excursion (T → ♭SM → Np → V → T)',
        midis: [48, 60, 64, 67, 44, 60, 63, 68, 49, 61, 65, 68, 43, 59, 65, 67, 48, 60, 64, 67]
      },
      takeaway:
        'Schoenberg rejects "modulation as key destruction": every temporary tonal center—even ♭SM or Neapolitan—acts as a colored region revolving around one home sun!'
    },
    lessonSections: [
      {
        heading: '1. The Principle of Monotonality & Schoenberg’s 5 Distance Classes',
        paragraphs: [
          'Traditional textbooks call every sharp or flat excursion a brand-new "key." Schoenberg overturns that view in Structural Functions of Harmony: a coherent tonal movement possesses ONLY ONE true Tonality from start to finish ("Monotonality"), while excursions to V, vi, ♭VI, or ♭II act as subsidiary Regions orbiting that center.',
          'Page 20 lays out the famous 2D Chart of the Regions ordered by common-tone kinship: Direct & Close (T, D, SD, sm, m), Indirect & Close (t, sd, v), Indirect (SM, M), Indirect-Remote (♭SM, ♭M), and Distant (Np, ♯IV). Moving outward creates centrifugal drama; pulling back through V reasserts centripetal home.'
        ],
        steelInsight:
          'On your pedal steel neck, Direct & Close regions (T, SD, sm) literally live at ZERO or ONE pedal throw at the home fret, whereas Distant regions demand dramatic fret leaps or enharmonic pivots!'
      },
      {
        heading: '2. Extended Tonality & Roving Harmony',
        paragraphs: [
          'In Chapter XI (Durchführung / Development), Schoenberg shows how roving harmony strings together sequences of vagrant chords (diminished 7ths, minor 7th♭5s, augmented triads) where no temporary region ever settles long enough to establish a cadence—sustaining breathless harmonic suspense until a single structural dominant locks back into home tonality.'
        ],
        steelInsight:
          'In Stage 4, click across any of the 14 tiles on Schoenberg’s Region Map to hear how common-tone distance shifts tension and guides bar movement.'
      }
    ],
    workedExample: {
      title: 'Tracing a Beethoven/Schubert Centrifugal Arc Across the Chart',
      steps: [
        '1. Home T (C): Establish unshakeable Tonic center.',
        '2. Direct & Close (sm = Am) → Indirect-Remote (♭SM = A♭): Shift smoothly via common-tone C.',
        '3. Centripetal Return: Drop Bass A♭ → G (Ger+6 or V7) pulling swiftly back to T!'
      ],
      midis: [48, 60, 64, 67, 45, 60, 64, 69, 44, 60, 63, 68, 43, 59, 62, 65, 48, 60, 64, 67]
    },
    coachSteps: [
      {
        id: 't301_u4_q1',
        prompt: 'What core principle does Schoenberg’s Chart of the Regions (p. 20) express?',
        hint: 'Compare "modulating away forever" vs. "revolving around one tonal sun."',
        options: [
          'Monotonality — all subordinate key areas and chromatic deviations remain functionally related to a single overarching Tonic',
          'That tonal pieces should eliminate key centers completely',
          'Only Major keys without minor parallels exist in Classical harmony',
          'Every accidental erases the original tonic forever'
        ],
        correctIndex: 0,
        explanation:
          'Spot on: Monotonality organizes every subsidiary region by its exact harmonic distance from the central Tonic.'
      }
    ],
    sandboxKind: 'chromatic_regions_pivot',
    pedalSteelDeepDive:
      'Click through all 14 color-coded regions on the interactive Schoenberg Chart of Regions in Stage 4 to audition distance classes (`direct_close` → `distant`) live on Steel Dock.'
  }
];

const THEO_302_MODULES: CourseModuleSpec[] = [
  {
    id: 'theo302_u1_intrathematic',
    courseId: 'THEO_302',
    number: 1,
    title: 'Unit 1 — Intrathematic Formal Functions (Caplin Pt. I)',
    subtitle: 'Basic idea (b.i.), contrasting idea (c.i.), presentation, continuation (fragmentation, liquidation) & Expanded Cadential Progressions',
    estimatedMinutes: 25,
    sourceCitations: [
      'William E. Caplin — Classical Form: A Theory of Formal Functions (Pt. I, Ch. 1–2, pp. 9–34)'
    ],
    guidedReadings: [
      {
        sourceId: 'caplin_classical_form',
        sectionLabel: 'Part I, Ch. 1–2: "Some Basic Formal Functions" & "Fundamental Progressions of Harmony"',
        pageRange: 'pp. 9–34',
        role: 'primary',
        takeawayPreview:
          'Separates temporal formal functions (Initiating, Medial, Concluding) from grouping size, defining basic ideas, fragmentation, liquidation, and ECPs.'
      }
    ],
    auralContrast: {
      title: 'Stagnant 2-Bar Loops vs. Presentation → Fragmentation → Cadence',
      instruction:
        'Hear Option A (repeating a 2-bar riff mechanically 4 times with zero kinetic sweep) vs. Option B (Caplin’s dynamic acceleration: 2m Basic Idea → 2m Repetition → 1m+1m Fragmentation → Cadence!).',
      optionA: {
        label: 'A · Static 2-Bar Riff Loop (Zero Medial Acceleration)',
        midis: [60, 64, 67, 65, 60, 64, 67, 65, 60, 64, 67, 65, 60, 64, 67, 65],
        arpeggiate: true
      },
      optionB: {
        label: 'B · Caplin Sentence Momentum (2m b.i. → 2m b.i. → 1m+1m Frag → Cadence)',
        midis: [60, 64, 67, 65, 62, 65, 69, 67, 67, 65, 65, 64, 62, 59, 60],
        arpeggiate: true
      },
      takeaway:
        'Classical form feels alive because Continuation squeezes motivic length in half ("fragmentation"), drives harmonic rhythm faster, and strips away signature features ("liquidation") into closure.'
    },
    lessonSections: [
      {
        heading: '1. Formal Functions vs. Grouping Structure (Prolongational, Sequential, Cadential)',
        paragraphs: [
          'William Caplin revolutionized formal analysis by proving that "bars 1–4" doesn’t explain how music *feels in time*. A 2-bar Basic Idea (b.i.) initiates; a Contrasting Idea (c.i.) answers without repeating; Presentation anchors Tonic (I → V6 → I); Continuation fragments the grouping (cutting 2-bar ideas down to 1-bar or half-bar shards!), speeds harmonic changes up, and liquidates distinctive melodic leaps into neutral cadential scale steps.',
          'Each formal function pairs with a dedicated harmonic progression in Caplin Ch. 2: Prolongational progressions support Beginnings; Sequential progressions drive Continuation instability; and Cadential progressions (including Expanded Cadential Progressions, ECPs stretching I6 → ii6 → V6/4–5/3 → I over 4–8 bars!) seal the Ending.'
        ],
        steelInsight:
          'When arranging a steel chorus or solo intro, notice how holding stationary tonic pedals in Bars 1–4 and speeding pedal/fret transitions up in Bars 5–6 creates instant Caplinian forward drive.'
      }
    ],
    workedExample: {
      title: 'Dissecting Bars 1–8 of Beethoven Op. 2, No. 1 Via Caplin',
      steps: [
        '1. Bars 1–2 (b.i.): Rising arpeggio rocket over Tonic I.',
        '2. Bars 3–4 (varied b.i. over V): Presentation locks 4-bar beginning.',
        '3. Bars 5–6 (Fragmentation): Cuts rocket tail down to 1-bar surging fragments!',
        '4. Bars 7–8 (Liquidation → HC): Dissolves into generic dominant cadence.'
      ],
      midis: [60, 64, 67, 72, 59, 62, 65, 74, 67, 72, 65, 71, 64, 62, 60]
    },
    coachSteps: [
      {
        id: 't302_u1_q1',
        prompt: 'In Caplin’s Formal Functions, what twin hallmarks signal the onset of Continuation function in bar 5 of a Sentence?',
        hint: 'Observe both unit length and harmonic speed.',
        options: [
          'Fragmentation (shortening 2-bar units into 1-bar/half-bar pieces) and acceleration of harmonic rhythm toward a cadence',
          'Returning verbatim to the opening tonic pedal at double slowness',
          'Repeating an unbroken 8-bar antecedent',
          'Eliminating all cadential closure'
        ],
        correctIndex: 0,
        explanation:
          'Spot on: fragmentation + harmonic acceleration create the unmistakable forward sweep into Cadential closure.'
      }
    ],
    sandboxKind: 'caplin_belkin_form_studio',
    pedalSteelDeepDive:
      'Open Stage 4’s Caplin Archetype Timeline & Belkin Intensity Studio to trace b.i./c.i./Continuation/ECP segments alongside animated psychological intensity.'
  },

  {
    id: 'theo302_u2_theme_types_variation',
    courseId: 'THEO_302',
    number: 2,
    title: 'Unit 2 — Theme Types & Schoenbergian Developing Variation',
    subtitle: '8-bar Sentence, Period, Hybrid & Compound Themes, Small Ternary, Motive-Forms & Grundgestalt',
    estimatedMinutes: 30,
    sourceCitations: [
      'William E. Caplin — Classical Form (Pt. II, Ch. 3–5, pp. 35–70+)',
      'Arnold Schoenberg — Fundamentals of Musical Composition (Ch. VI–XII, pp. 25–117)'
    ],
    guidedReadings: [
      {
        sourceId: 'caplin_classical_form',
        sectionLabel: 'Part II, Ch. 3–5: Sentence, Period, Hybrid & Compound Themes',
        pageRange: 'pp. 35–70+',
        role: 'primary',
        takeawayPreview:
          'Contrasts Sentence (asymmetrical 4-bar Presentation + 4-bar Continuation) against Period (symmetrical Antecedent HC + Consequent PAC) and Hybrid types.'
      },
      {
        sourceId: 'schoenberg_fundamentals',
        sectionLabel: 'Ch. VI–XII: Period & Sentence Construction, Motive, Melody vs. Theme',
        pageRange: 'pp. 25–117',
        role: 'primary',
        takeawayPreview:
          'Teaches Developing Variation: growing entire melodies organically by varying interval sizes, inversion, rhythm & accompaniment of a single Grundgestalt.'
      }
    ],
    auralContrast: {
      title: 'Symmetrical Period (HC → PAC) vs. Forward-Driving Sentence',
      instruction:
        'Hear Option A (Antecedent pausing on a Half Cadence comma in Bar 4 before Consequent closes on PAC) vs. Option B (unbroken 8-bar Sentence surging forward cleanly without mid-point pause).',
      optionA: {
        label: 'A · 8-Bar Period (b.i.+c.i. → HC || b.i.+c.i. → PAC)',
        midis: [60, 64, 67, 65, 62, 60, 64, 67, 62, 60]
      },
      optionB: {
        label: 'B · 8-Bar Sentence (No Bar 4 Pause — Continuous Acceleration)',
        midis: [60, 64, 67, 62, 65, 69, 67, 65, 64, 62, 60]
      },
      takeaway:
        'A Period asks a question and answers it symmetrically (two 4-bar halves ending HC→PAC); a Sentence builds kinetic pressure continuously like a coiled spring.'
    },
    lessonSections: [
      {
        heading: '1. Sentence vs. Period vs. Hybrids',
        paragraphs: [
          'Caplin Part II classifies nearly every 8-bar theme across Mozart, Haydn, and Beethoven under clean architectural blueprints: a Sentence pairs 4-bar Presentation (b.i. + repeated b.i.) with 4-bar Continuation; a Period pairs 4-bar Antecedent (b.i. + c.i. → weaker HC/IAC) with 4-bar Consequent (returning b.i. + stronger c.i. → PAC). Hybrid themes mix halves (e.g., Antecedent + Continuation, or Compound Basic Idea + Continuation).',
          'Larger 16-bar Compound Themes expand every unit twofold—like a 16-bar Compound Period built from two 8-bar Sentences!'
        ],
        steelInsight:
          'Notice how classic Nashville ballads mirror Caplin’s Period (verse bars 1–4 end on IV/V question, 5–8 resolve home), while modern progressive instrumental bridges mirror Sentences!'
      },
      {
        heading: '2. Grundgestalt & Developing Variation (Schoenberg Fundamentals)',
        paragraphs: [
          'Schoenberg shows that coherence does not mean wooden repetition: a single 3-to-5-note "Grundgestalt" (basic shape) contains an intervallic contour and rhythmic seed that spawns every later phrase via Developing Variation—inverting intervals, expanding leaps, compressing rhythms, or altering harmonic accompaniment so everything feels both brand-new and deeply unified.'
        ],
        steelInsight:
          'Test Stage 4’s interactive Grundgestalt Transformer right now to flip a 4-note cell through Inversion, Fragmentation, and Liquidation!'
      }
    ],
    workedExample: {
      title: 'Transforming One 4-Note Seed Into Complete Theme Variations',
      steps: [
        '1. Grundgestalt Seed: C–E–G–F (up M3, up m3, down m2).',
        '2. Varied Repetition (over V): B–D–F–E (contour preserved, harmonic tension shifted).',
        '3. Inversion / Fragmentation: G–E♭–C or crisp rising shards E–G, F–A → cadence!'
      ],
      midis: [60, 64, 67, 65, 59, 62, 65, 64, 64, 67, 65, 69, 67, 60]
    },
    coachSteps: [
      {
        id: 't302_u2_q1',
        prompt: 'What structural feature definitively distinguishes an 8-bar Classical Period from an 8-bar Sentence?',
        hint: 'Look at Bar 4 cadence and how Bar 5 begins.',
        options: [
          'A Period stops at a weak cadence (HC/IAC) at bar 4 and restarts the basic idea in bar 5 toward a stronger PAC; a Sentence avoids a bar-4 cadence and accelerates through fragmentation',
          'A Period is always in minor while a Sentence is always in major',
          'A Period never uses a basic idea',
          'A Sentence always lasts 32 bars'
        ],
        correctIndex: 0,
        explanation:
          'Exact! The mid-point weak cadence + fresh Consequent restart defines Period balance vs. the Sentence’s continuous sweep.'
      }
    ],
    sandboxKind: 'caplin_belkin_form_studio',
    pedalSteelDeepDive:
      'Switch between Sentence, Period, Hybrid & Sonata Exposition in Stage 4, adjust Belkin intensity curves, and audition live Grundgestalt transformations.'
  },

  {
    id: 'theo302_u3_large_scale_forms',
    courseId: 'THEO_302',
    number: 3,
    title: 'Unit 3 — Large-Scale Classical & Romantic Forms',
    subtitle: 'Sonata Exposition, Development (pre-core/core, retransition), Recapitulation, Coda, Rondo & Mahler/Bach polarities',
    estimatedMinutes: 30,
    sourceCitations: [
      'William E. Caplin — Classical Form (Pt. III Ch. 10–12 pp. 139–194; Pt. IV Ch. 13+ pp. 195+)',
      'Arnold Schoenberg — Fundamentals (Pt. III, Ch. XVIII–XX, pp. 178–213)',
      'Songtaik Kwon — Mahler and Bach: Counterpoint and Polarities in Form (Ch. I–V, pp. 1–206)'
    ],
    guidedReadings: [
      {
        sourceId: 'caplin_classical_form',
        sectionLabel: 'Pt. III Ch. 10–12 (Dev/Recap/Coda) & Pt. IV Ch. 13+ (Full Sonata & Rondo Forms)',
        pageRange: 'pp. 139–210+',
        role: 'primary',
        takeawayPreview:
          'Defines Main Theme, Transition, Subordinate Theme (conflict in V/III!), Development Pre-Core/Core/Retransition, and Recapitulation tonal resolution.'
      },
      {
        sourceId: 'schoenberg_fundamentals',
        sectionLabel: 'Part III, Ch. XVIII–XX: Subsidiary Formulations, Rondo Forms & Sonata-Allegro',
        pageRange: 'pp. 178–213',
        role: 'primary',
        takeawayPreview:
          'Details dramatic tonal conflict, transitional liquidations, and Sonata-Rondo hybrid arcs.'
      },
      {
        sourceId: 'kwon_mahler_bach',
        sectionLabel: 'Ch. I–V: Documentary Evidence, Polarity, Kindertotenlieder & Symphonies 5 & 8',
        pageRange: 'pp. 1–206',
        role: 'supplemental',
        takeawayPreview:
          'Examines how Mahler fused Baroque linear counterpoint with large-scale Romantic symphonic polarity.'
      }
    ],
    auralContrast: {
      title: 'Exposition Key Polarization (I → V) vs. Recapitulation Resolution (I → I)',
      instruction:
        'Hear Option A (Sonata Subordinate Theme modulated triumphantly into tense Dominant G!) vs. Option B (identical Subordinate Theme brought calmly home in Tonic C during Recapitulation!).',
      optionA: {
        label: 'A · Exposition Tension (Theme Moves From C into V: G Major)',
        midis: [48, 60, 64, 67, 50, 62, 66, 69, 43, 59, 62, 67]
      },
      optionB: {
        label: 'B · Recapitulation Reconciliation (Theme Anchored Back in Tonic C)',
        midis: [48, 60, 64, 67, 43, 59, 62, 65, 48, 60, 64, 67]
      },
      takeaway:
        'Sonata Form is tonal drama: the Exposition introduces a key conflict (Tonic vs. Subordinate Key) that Development explodes and Recapitulation reconciles cleanly in Tonic!'
    },
    lessonSections: [
      {
        heading: '1. Caplin’s Sonata Blueprint & Development Core',
        paragraphs: [
          'Caplin maps Sonata Form as three monumental formal acts. Act I (Exposition) states Main Theme (MT in Tonic), breaks stability via Transition (modulating HC), and establishes a sprawling Subordinate Theme (ST) in the contrasting key (Dominant V or Relative III), sealed by Closing Codettas. Act II (Development) enters exploratory Pre-Core, ignites a turbulent Storm-and-Stress Core (driving sequential fragmentation toward a Dominant Arrival), and prepares home return via Retransition.',
          'Act III (Recapitulation) restates MT and alters the Transition so ST now sounds resolved inside Home Tonic—followed optionally by an after-the-end Coda. Meanwhile Kwon’s Mahler and Bach study reveals how late-Romantic masters amplified Sonata polarity through massive Baroque fugato counter-subjects and colliding orchestral key planes.'
        ],
        steelInsight:
          'Plotting big multi-section instrumental arrangements along this MT → Transition → Core Climax → Retransition arc guarantees listeners never lose narrative thread across 4-to-6-minute pieces.'
      }
    ],
    workedExample: {
      title: 'Mapping Sonata Form Tonal Polarity in C Major',
      steps: [
        '1. MT (Bars 1–8): Tight C Major sentence ending PAC.',
        '2. Transition (Bars 9–16): Pivot through V/V (D7) arriving HC on G.',
        '3. ST (Bars 17–32): Sweeping lyrical theme locked in G Major (V) → EEC.',
        '4. Development Core → Standing on V (G7) → Recap rewrites Transition so ST resolves cleanly in C Major!'
      ],
      midis: [48, 60, 64, 67, 50, 62, 66, 69, 43, 59, 62, 67, 48, 60, 64, 67]
    },
    coachSteps: [
      {
        id: 't302_u3_q1',
        prompt: 'In Caplin’s Sonata-Allegro taxonomy, what defines the "Core" section of a Classical Development?',
        hint: 'Notice how Beethoven unleashes dramatic sequences before locking onto the home dominant.',
        options: [
          'A model-sequence fragmentation drive building dynamic tension onto a dominant arrival ("Standing on the Dominant")',
          'A verbatim repeat of the Exposition in Tonic',
          'An unaccompanied final cadence coda',
          'An eight-bar quiet lullaby in Tonic'
        ],
        correctIndex: 0,
        explanation:
          'Spot on: Model → Sequence → Fragmentation → Standing on V builds the emotional peak of Classical Development.'
      }
    ],
    sandboxKind: 'caplin_belkin_form_studio',
    pedalSteelDeepDive:
      'Select Sonata Exposition and 5-Part Rondo inside Stage 4’s Form Studio to inspect section boundaries and reshape their Belkin climax profiles.'
  },

  {
    id: 'theo302_u4_jazz_coltrane_forms',
    courseId: 'THEO_302',
    number: 4,
    title: 'Unit 4 — Jazz, Popular & Through-Composed Forms',
    subtitle: 'Vehicular categorization (Blues, Bebop, Modal, Ballad, Rhythm, Contemporary), 16/32-bar forms & Coltrane substitutions',
    estimatedMinutes: 25,
    sourceCitations: [
      'Scott Reeves — Creative Jazz Improvisation (Ch. 9–11, pp. 131–165)',
      'Jerry Coker — Complete Method for Improvisation (Ch. 1–6: The Six Vehicles, pp. 11–91)',
      'The Pat Metheny Song Book'
    ],
    guidedReadings: [
      {
        sourceId: 'reeves_creative_jazz',
        sectionLabel: 'Ch. 9–11: Sectional Forms & Rhythm Changes, Coltrane Substitutions ("Giant Steps") & Free Forms',
        pageRange: 'pp. 131–165',
        role: 'primary',
        takeawayPreview:
          'Breaks down AABA/ABAC 32-bar standards alongside Coltrane’s symmetrical Major-3rd tonic substitutions (B → G → E♭) over ii–V–I.'
      },
      {
        sourceId: 'coker_complete_method',
        sectionLabel: 'Ch. 1–6: The Six Vehicles (Standard, Modal, Blues, Bebop, Rhythm, Contemporary)',
        pageRange: 'pp. 11–91',
        role: 'primary',
        takeawayPreview:
          'Organizes the entire jazz/popular repertoire into six distinct harmonic-rhythmic vehicle types.'
      },
      {
        sourceId: 'pat_metheny_songbook',
        sectionLabel: 'The Pat Metheny Song Book (Through-Composed Modern Forms)',
        pageRange: 'Selected Scores',
        role: 'supplemental',
        takeawayPreview:
          'Exemplifies non-32-bar asymmetrical phrasing, slash-chord pedal points, and cinematic contemporary form.'
      }
    ],
    auralContrast: {
      title: 'Diatonic ii–V–I vs. Coltrane 3-Tonic Major-Third Cycle (Bmaj7 – D7 – Gmaj7 – B♭7 – E♭maj7)',
      instruction:
        'Hear Option A (calm standard Dm7→G7→Cmaj7) vs. Option B (identical bar span sliced symmetrically across three tonal centers separated by major thirds!).',
      optionA: {
        label: 'A · Standard Diatonic Cadence (Dm7 – G7 – Cmaj7)',
        midis: [50, 60, 65, 69, 43, 59, 65, 69, 48, 59, 64, 67]
      },
      optionB: {
        label: 'B · Coltrane Matrix Cycle (Cmaj7 – E♭7 – A♭maj7 – B7 – Emaj7 – G7 – Cmaj7)',
        midis: [48, 59, 64, 67, 51, 58, 63, 67, 44, 55, 60, 63, 47, 57, 63, 66, 52, 59, 64, 68]
      },
      takeaway:
        'Coltrane divided the octave into three equal Major-3rd islands (C–A♭–E), jumping between them via swift V7→I darts instead of cycling by fifths.'
    },
    lessonSections: [
      {
        heading: '1. Coker’s Six Repertoire Vehicles & Reeves Coltrane Geometry',
        paragraphs: [
          'Coker organizes standard and modern jazz tunes into six Vehicles requiring completely distinct harmonic mindsets: (1) Blues (12-bar groove); (2) Modal (static 8-to-16-bar vamps where rhythmic phrasing replaces chord changes); (3) Standard/Ballad (lyric 32-bar AABA/ABAC progressions); (4) Bebop (rapid chord movement & double-time language); (5) Rhythm Changes; and (6) Contemporary / Free (asymmetric bar counts, slash pedals, and through-composed Metheny-style narratives).',
          'Scott Reeves Chapter 10 unpacks John Coltrane’s symmetrical breakthrough ("Giant Steps" & "Countdown"): superimposing three tonic poles a Major 3rd apart (e.g., B → G → E♭) preceded directly by their own V7 chords transforms any slow ii–V–I ("Tune Up") into a breathless kaleidoscopic carousel.'
        ],
        steelInsight:
          'On pedal steel, Major-3rd Coltrane tonic jumps (say E → C → A♭) simply shift identical Maj7/6/9 pockets cleanly by 4 frets!'
      }
    ],
    workedExample: {
      title: 'Applying Coltrane Changes Over a 4-Bar ii–V–I in B♭',
      steps: [
        '1. Original Bars 1–4: Cm7 (2 bars) → F7 (1 bar) → B♭maj7 (1 bar).',
        '2. Coltrane Replacement: Keep Cm7 beat 1 → V7/♭VI (D♭7) → G♭maj7 → V7/III (A7) → Dmaj7 → V7 (F7) → B♭maj7!',
        '3. Every two beats pivots seamlessly through B♭ – G♭ – D (an equal Augmented Triad splitting the octave!).'
      ],
      midis: [48, 58, 63, 67, 49, 59, 65, 68, 42, 54, 58, 65, 45, 57, 61, 67, 50, 57, 62, 66, 46, 57, 62, 65]
    },
    coachSteps: [
      {
        id: 't302_u4_q1',
        prompt: 'Into what equal symmetrical pitch interval does John Coltrane divide the octave in "Giant Steps" and "Countdown" substitutions?',
        hint: 'Trace B → G → E♭ → B.',
        options: [
          'Major 3rds (dividing the 12-semitone octave into three equal tonic islands: e.g., B – G – E♭)',
          'Minor 3rds (four tonal islands)',
          'Whole steps (six islands)',
          'Perfect fifths only'
        ],
        correctIndex: 0,
        explanation:
          'Correct! Three tonal centers separated by 4 semitones (Major 3rds) form the symmetrical Coltrane matrix.'
      }
    ],
    sandboxKind: 'caplin_belkin_form_studio',
    pedalSteelDeepDive:
      'Audition Coltrane 3-Tonic cycle overlays inside Stage 4’s Form Studio and hear how 4-fret shifts on steel execute B → G → E♭ transitions effortlessly.'
  },

  {
    id: 'theo302_u5_psychological_form',
    courseId: 'THEO_302',
    number: 5,
    title: 'Unit 5 — Psychological Form (Alan Belkin)',
    subtitle: 'Foreground/background contrast, flow vs. break, momentum, balance, climax pacing & true closure',
    estimatedMinutes: 25,
    sourceCitations: [
      'Alan Belkin — A Practical Guide to Musical Composition (Ch. 2, 3, 6, 7)'
    ],
    guidedReadings: [
      {
        sourceId: 'belkin_composition',
        sectionLabel: 'Ch. 2 ("Basic Notions"), Ch. 3 ("Beginning"), Ch. 6 ("Resolution & Coda") & Ch. 7',
        pageRange: 'Ch. 2–3, 6–7',
        role: 'primary',
        takeawayPreview:
          'Models musical form around listener psychology & memory: how foreground/background separation, continuity vs. contrast breaks, and climax proportions sustain attention.'
      }
    ],
    auralContrast: {
      title: 'Flat Monotone Density vs. Belkin Climax & Release Arc',
      instruction:
        'Listen to Option A (staying jammed at maximum tension with zero breath or trajectory) vs. Option B (calm low register opening → gradual polyphonic lift → shining peak → gentle settled close).',
      optionA: {
        label: 'A · Monotone Peak Fatigue (No Contrast or Pacing)',
        midis: [60, 67, 72, 76, 60, 67, 72, 76, 60, 67, 72, 76, 60, 67, 72, 76]
      },
      optionB: {
        label: 'B · Balanced Narrative Curve (Calm Open → Peak → Gentle Coda)',
        midis: [48, 55, 64, 67, 64, 72, 76, 79, 59, 62, 65, 74, 48, 60, 64, 72]
      },
      takeaway:
        'Great form isn’t just labeled boxes (A–B–A); it is the psychological management of listener memory, tension buildup, surprise breaks, and satisfactory rounding off.'
    },
    lessonSections: [
      {
        heading: '1. Foreground/Background, Flow vs. Break & Satisfying Climax',
        paragraphs: [
          'Alan Belkin shifts formal thinking from static diagrams onto real-time ear psychology: at every instant, a listener can track only ONE primary Foreground focus supported by stable Background accompaniment (two competing busy melodies confuse ear memory). To sustain narrative across minutes, alternate Continuity ("Flow" — smooth transitions extending momentum) against decisive punctuation ("Breaks" — dramatic stops or register jumps signaling a brand-new section).',
          'Equally vital is Climax Placement (Belkin Ch. 6): peaking too early leaves the ending anticlimactic; saving maximum harmonic, registral, and dynamic energy for ~70–85% through the arc lets the final Coda unwind naturally without abrupt crash.'
        ],
        steelInsight:
          'A volume pedal IS an Alan Belkin intensity sculptor: blooming gently out of whisper silence into the high-register E9 climax at bar 25 before letting sustained chimes decay softly.'
      }
    ],
    workedExample: {
      title: 'Sculpting an 8-Bar Intensity Curve Across Caplin Units',
      steps: [
        '1. Bars 1–2 Opening (Intensity 30%): Quiet middle register, clear Foreground melody + simple Drone.',
        '2. Bars 3–4 Lift (Intensity 48%): Register rises +3rd, rhythmic density deepens.',
        '3. Bars 5–6 Climax Peak (Intensity 85%): Chromatic tension peaks on high ^6/^7 via dynamic swell.',
        '4. Bars 7–8 Closure (Intensity 20%): Liquids gently into wide low-tension Tonic cadence.'
      ],
      midis: [48, 55, 64, 60, 67, 72, 53, 62, 69, 77, 43, 59, 65, 74, 48, 60, 64, 64]
    },
    coachSteps: [
      {
        id: 't302_u5_q1',
        prompt: 'Why does Alan Belkin warn against sustaining maximum dynamic/harmonic intensity across an entire piece without contrast or climax pacing?',
        hint: 'Remember listener short-term memory & perceptual contrast.',
        options: [
          'Without dynamic ebb, clear foreground/background contrast, and a well-paced peak (~70–85% point), listener ears suffer fatigue and lose emotional trajectory',
          'Because loud chords are dissonant',
          'Because Sonata Form forbids dynamic variation',
          'To hide cadences completely'
        ],
        correctIndex: 0,
        explanation:
          'Exact! Contrast, pacing, and measured release give musical form psychological truth and memorability.'
      }
    ],
    sandboxKind: 'caplin_belkin_form_studio',
    pedalSteelDeepDive:
      'Drag the live Belkin Tension Sliders directly inside Stage 4’s Form & Intensity Studio to reshape SVG narrative curves and read instant Belkin balance diagnostics.'
  }
];

const THEO_303_MODULES: CourseModuleSpec[] = [
  {
    id: 'theo303_u1_modal_gravity',
    courseId: 'THEO_303',
    number: 1,
    title: 'Unit 1 — Modal Harmony & Characteristic Chords',
    subtitle: 'Tonic vs. non-tonic modal gravity, modal cadences, avoiding tritone pull & ostinato/pedal anchors',
    estimatedMinutes: 25,
    sourceCitations: [
      'Berklee College of Music — Harmony 4 (Ch. 1–6, pp. 1–45)',
      'Ron Miller — Modal Jazz Composition & Harmony, Vol. 1'
    ],
    guidedReadings: [
      {
        sourceId: 'berklee_harmony_4',
        sectionLabel: 'Ch. 1–6: Deceptive Resolutions, Contiguous ii–Vs, Modal Harmony, Interchange & Pedal Point',
        pageRange: 'pp. 1–45',
        role: 'primary',
        takeawayPreview:
          'Establishes modal chord taxonomy (Tonic, Cadential containing characteristic note, and Avoid chords containing the parent major tritone).'
      },
      {
        sourceId: 'modal_jazz_vol_1',
        sectionLabel: 'Modal Jazz Composition & Harmony — Vol. 1 (Characteristic Pitches)',
        pageRange: 'Archival Scan',
        role: 'primary',
        takeawayPreview:
          'Codifies bright-to-dark modal color colors alongside non-functional modal chord motion.'
      }
    ],
    auralContrast: {
      title: 'Accidental Functional Gravity (G7 → C Pull) vs. Pure D Dorian Gravity',
      instruction:
        'Hear Option A (accidentally striking B–F tritone and pulling ears straight back into C Major!) vs. Option B (oscillating Dm11 ↔ Em7 / G/D cadences with zero C-Ionian pull!).',
      optionA: {
        label: 'A · Broken Modal Gravity (G7 Tritone B–F Snaps to C)',
        midis: [50, 57, 60, 64, 43, 59, 65, 69, 48, 55, 60, 64]
      },
      optionB: {
        label: 'B · Pure D Dorian Cadence (Dm7 ↔ Em7 ↔ G6/D With Characteristic B♮)',
        midis: [50, 57, 60, 64, 67, 50, 59, 64, 67, 50, 57, 60, 64, 67]
      },
      takeaway:
        'In Modal Harmony, the tritone of the parent major key is an enemy: avoid letting B–F resolve into C so D Dorian’s natural 6th (B♮) shines as tonic color!'
    },
    lessonSections: [
      {
        heading: '1. Characteristic Pitches & Why Modal Chords Dodge the Parent Tritone',
        paragraphs: [
          'Berklee Harmony 4 (Ch. 4) draws a brilliant blueprint for writing truly modal music (like Miles Davis’s "So What" or Wayne Shorter vamps) instead of accidentally drifting back into functional Major: every chord in a mode falls into three classes:',
          '(1) Tonic Chord (e.g., Dm7/Dm11 in D Dorian); (2) Cadential Chords highlighting the mode’s Characteristic Pitch (B♮ in D Dorian → Em7, G7/G, keeping B♮ vivid!); and (3) Avoid Chords holding BOTH notes of the parent key’s tritone (F & B inside G7 or Bm7♭5 pulling ears immediately back to C Major!). Anchoring a low Pedal Point or Ostinato cements modal Home cleanly.'
        ],
        steelInsight:
          'Ring an open lower string drone while toggling Em7 ↔ Dm7 above it: zero bar movement keeps D Dorian hypnotic without tipping into C Major.'
      }
    ],
    workedExample: {
      title: 'Crafting Characteristic Modal Cadences in D Dorian & E Phrygian',
      steps: [
        '1. D Dorian Characteristic Tone = Natural 6th (B♮): use i7 (Dm7) ↔ ii7 (Em7) or IV (G triad over D bass) — avoid naked G7 → C!',
        '2. E Phrygian Characteristic Tone = Flat 2nd (F♮): use i7 (Em7) ↔ ♭II (Fmaj7/E) pedal ostinato!',
        '3. F Lydian Characteristic Tone = Sharp 4th (#11 = B♮): use Imaj7 (Fmaj7) ↔ II (G/F)!'
      ],
      midis: [50, 57, 60, 64, 50, 59, 62, 67, 50, 57, 60, 64]
    },
    coachSteps: [
      {
        id: 't303_u1_q1',
        prompt: 'According to Berklee Harmony 4, why do Modal progressions generally avoid emphasizing viiø7 or root-position V7 of the parent Major scale?',
        hint: 'Check what B and F do inside a D Dorian vamp.',
        options: [
          'Their tritone (parent ^4 & ^7) creates functional tonal pull back to the parent Ionian tonic instead of preserving modal gravity',
          'Because modal harmony bans minor triads',
          'Because characteristic tones must be muted in Dorian',
          'To force continuous modulation every bar'
        ],
        correctIndex: 0,
        explanation:
          'Exactly right! Suppressing the parent major tritone lets non-Ionian modes glow as true tonic centers.'
      }
    ],
    sandboxKind: 'modal_polychord_lab',
    pedalSteelDeepDive:
      'Test Characteristic Tone presence vs. omission across Dorian, Phrygian, Lydian, Mixolydian, and Aeolian inside Stage 4’s Modal Gravity & Polychord Lab.'
  },

  {
    id: 'theo303_u2_upper_structures',
    courseId: 'THEO_303',
    number: 2,
    title: 'Unit 2 — Upper Structures, Quartal Voicings & Polychords',
    subtitle: 'Compound chord symbols, upper-structure triads, constant-structure progressions & quartal/quintal stacks',
    estimatedMinutes: 25,
    sourceCitations: [
      'Berklee College of Music — Harmony 4 (Ch. 7–8, pp. 46–60)',
      'Jerry Coker — Patterns for Jazz (Patterns 169–208, 234–242, pp. 116–141)'
    ],
    guidedReadings: [
      {
        sourceId: 'berklee_harmony_4',
        sectionLabel: 'Ch. 7–8: "Compound Chord Symbols" & "Constant Structure Progressions"',
        pageRange: 'pp. 46–60',
        role: 'primary',
        takeawayPreview:
          'Codifies Upper-Structure Triads (US II, US ♭III, US ♯IV, US VI) stacked above 3rd–7th shells plus parallel Constant Structure motion.'
      },
      {
        sourceId: 'coker_patterns_for_jazz',
        sectionLabel: 'Patterns 169–208 (Parallel/Polychords) & 234–242 (Fourths)',
        pageRange: 'pp. 116–130, 139–141',
        role: 'drill',
        takeawayPreview:
          'Builds technical command of quartal stacks and polychordal arpeggios across shifting root patterns.'
      }
    ],
    auralContrast: {
      title: 'Stacked Thirds vs. Quartal McCoy Tyner Stack & Upper-Structure Polychord',
      instruction:
        'Hear Option A (traditional tertian stack) vs. Option B (spacious quartal 4ths stack D–G–C–F–B♭ + brilliant Upper-Structure VI triad A/C7♯9♭13!).',
      optionA: {
        label: 'A · Traditional Tertian Voicing (C9)',
        midis: [48, 52, 58, 62, 67]
      },
      optionB: {
        label: 'B · Quartal Stack + US VI Triad (E–B♭ Shell + A Maj Triad = C13♭9)',
        midis: [48, 52, 58, 61, 64, 69]
      },
      takeaway:
        'Visualizing lush altered dominants as two simple triads/shells stacked (e.g., A Major triad over C7 shell!) cuts mental friction in half while sounding effortlessly orchestral.'
    },
    lessonSections: [
      {
        heading: '1. Upper-Structure Triads & Quartal / Constant-Structure Motion',
        paragraphs: [
          'Instead of calculating "C7♯9♭13" note by note in mid-solo, Berklee Harmony 4 Ch. 7 teaches Upper Structures (US): lock a simple 3rd–7th tritone shell (E–B♭ for C7) in the bottom hand, then drop a crisp Major or Minor triad on top! Watch what each Upper Structure creates above C7: US II (D Major = 9, ♯11, 13); US ♭V / ♯IV (F♯ Major = ♯11, ♭7, ♭9); US VI (A Major = 13, ♭9, 3); and US ♭VI (A♭ Major = ♭13, 1, ♯9)!',
          'Meanwhile Quartal Voicings (stacks of Perfect/Augmented 4ths like D–G–C–F–B) float ambiguously without root lock, allowing Constant-Structure Parallelism (sliding the exact same chord shape up/down across non-diatonic steps—like Wayne Shorter or Bill Evans!).'
        ],
        steelInsight:
          'A pedal steel tone bar IS the ultimate Constant Structure engine—keep pedals steady and slide any quartal or upper-structure triad cleanly across minor-3rd or whole-step jumps!'
      }
    ],
    workedExample: {
      title: 'Building Four Upper-Structure Dominant Colors Over G7 Shell (B–F)',
      steps: [
        '1. Lock Shell: G2 (Bass), B3 (3rd), F4 (♭7) on Strings 8+6+4.',
        '2. US II (A Major triad above: A–C♯–E) = G13♯11 (Lydian Dominant)!',
        '3. US VI (E Major triad above: E–G♯–B) = G13♭9!',
        '4. US ♭VI (E♭ Major triad above: E♭–G–B♭) = G7♯9♭13 (Altered Dominant)!'
      ],
      midis: [43, 59, 65, 69, 73, 76]
    },
    coachSteps: [
      {
        id: 't303_u2_q1',
        prompt: 'Stacking an A♭ Major triad (A♭–C–E♭) cleanly over a C7 tritone shell (E–B♭) produces which Altered Dominant extensions?',
        hint: 'Measure A♭, C, and E♭ relative to root C.',
        options: [
          '♭13 (A♭), Root (C), and ♯9 (E♭ = D♯)',
          '9, ♯11, and 13',
          'Natural 11 and Major 7th',
          'Diminished 5th and 6th'
        ],
        correctIndex: 0,
        explanation:
          'Spot on: US ♭VI over Dominant 7th instantly delivers quintessential C7(♯9, ♭13) color!'
      }
    ],
    sandboxKind: 'modal_polychord_lab',
    pedalSteelDeepDive:
      'Open Stage 4’s Triad-Pair & Polychord Lab to audition Lydian I|II, Dorian i|II, Mixolydian I|♭VII, Altered ♭II|♭VI & Slonimsky tritone splits onto your Live Steel Dock.'
  },

  {
    id: 'theo303_u3_reharm_chromaticism',
    courseId: 'THEO_303',
    number: 3,
    title: 'Unit 3 — Advanced Reharmonization, Triad Pairs & Linear Chromaticism',
    subtitle: 'Diatonic/chromatic reharm, triad pairs, symmetrical augmented/diminished/whole-tone scales & Liebman superimposition',
    estimatedMinutes: 30,
    sourceCitations: [
      'Modal Jazz Composition & Harmony — Vol. 2 (Ch. I pp. 10–42; Reharmonization & App. pp. 110–134)',
      'Gary Campbell — Expansions (Ch. 2–7, pp. 7–46)',
      'Dave Liebman — A Chromatic Approach to Jazz Harmony and Melody (Ch. I–XVII, pp. 11–172)',
      'Walt Weiskopf & Ramon Ricker — The Augmented Scale in Jazz (pp. 3–59)'
    ],
    guidedReadings: [
      {
        sourceId: 'liebman_chromatic',
        sectionLabel: 'Part One & Two (Ch. I–XVII): Harmonic Superimposition, Chromatic Lines & Compendia',
        pageRange: 'pp. 11–172',
        role: 'primary',
        takeawayPreview:
          'Synthesizes tonal-vs-chromatic superimposition: weaving outside pentatonics and chromatic shapes smoothly back to tonal anchor tones.'
      },
      {
        sourceId: 'campbell_expansions',
        sectionLabel: 'Ch. 2–7: Altered Pentatonics, Augmented/Tritone Scales, Triad Pairs & Interval Sets',
        pageRange: 'pp. 7–46',
        role: 'primary',
        takeawayPreview:
          'Systematizes alternating non-intersecting Triad Pairs (C+D, C+D♭) and altered pentatonics for clean modern intervallic lines.'
      },
      {
        sourceId: 'augmented_scale_jazz',
        sectionLabel: 'The Augmented Scale in Jazz (Theory, Patterns & Etudes)',
        pageRange: 'pp. 3–59',
        role: 'primary',
        takeawayPreview:
          'Maps the symmetrical 6-note hexatonic scale (1–♯2–3–5–♯5–7 = two augmented triads a half step apart) over Maj7♯5, mMaj7 & dominant structures.'
      },
      {
        sourceId: 'modal_jazz_vol_2',
        sectionLabel: 'Ch. I (Melody & Source Materials) & Reharmonization Appendices',
        pageRange: 'pp. 10–42, 110–134',
        role: 'supplemental',
        takeawayPreview:
          'Reharmonization toolbox preserving melody notes while replacing supporting modal/functional bass roots.'
      }
    ],
    auralContrast: {
      title: 'Stepwise Scale Noodling vs. Crisp Intervallic Triad-Pair Line (C + D Over C Lydian)',
      instruction:
        'Hear Option A (ordinary scalar steps) vs. Option B (alternating C Major & D Major triads creating sparkling wide 3rds/4ths across 1–3–5–9–♯11–13 — zero avoid notes!).',
      optionA: {
        label: 'A · Scalar Conjunct Line (C–D–E–F#–G–A–B)',
        midis: [60, 62, 64, 66, 67, 69, 71, 72],
        arpeggiate: true
      },
      optionB: {
        label: 'B · C + D Triad Pair & Augmented Symmetrical Line',
        midis: [60, 64, 67, 62, 66, 69, 64, 67, 72, 66, 69, 74],
        arpeggiate: true
      },
      takeaway:
        'Triad Pairs and Augmented hexatonic patterns organize modern chromaticism into crystal-clear 3-note ear shapes ("macro-consonances") instead of muddy random notes.'
    },
    lessonSections: [
      {
        heading: '1. Triad Pairs, The Augmented Scale & Slonimsky Symmetry',
        paragraphs: [
          'Gary Campbell (Expansions) and Dave Liebman reveal how top improvisers achieve sleek "outside-to-inside" modern phrasing without chaos: combine two non-overlapping triads (Triad Pairs)—like C Major + D Major for Lydian, or C Minor + D Major for Dorian—or fuse two Augmented Triads a half step apart (C–E–G♯ + B–E♭–G = C–D♯–E–G–G♯–B, Weiskopf & Ricker’s Augmented Scale!).',
          'Because every phrase inside a Triad Pair outlines clear consonant 3-note structures even when moving chromatically across Liebman’s "Superimposition" bars, listeners hear logical momentum—especially when resolving smoothly back onto a guide tone (3rd/7th) on downbeat 1.'
        ],
        steelInsight:
          'Toggle open triad (Fret 8) ↔ +2 fret triad (Fret 10) for instant C + D Lydian Triad-Pair melodies, or hop every 4 frets (Fret 8 → 12 → 4) along the Augmented Scale!'
      }
    ],
    workedExample: {
      title: 'Reharmonizing One Held Melody Pitch (E5) Five Different Ways',
      steps: [
        '1. Original Function: E5 as 3rd of Cmaj7.',
        '2. Relative Pivot: E5 as 5th of Am9 or 13th of G13.',
        '3. Lydian Color: E5 as 9th of Dmaj9 or ♯11 of B♭maj7♯11!',
        '4. Chromatic Altered Push: E5 as ♯9 of D♭7♯9 or ♭13 of A♭7(♭13)!'
      ],
      midis: [48, 59, 64, 76, 58, 64, 69, 76, 44, 60, 66, 76]
    },
    coachSteps: [
      {
        id: 't303_u3_q1',
        prompt: 'What symmetrical interval structure builds Weiskopf & Ricker’s "Augmented Scale" (e.g., C–D♯–E–G–G♯–B)?',
        hint: 'Track the alternating semitones and minor thirds, or notice the two interlocking triads.',
        options: [
          'Two Augmented Triads separated by one semitone (alternating minor 3rd and half-step intervals)',
          'Two Diminished 7th chords separated by a tritone',
          'A whole-tone scale plus a Perfect 4th',
          'Seven consecutive chromatic half steps'
        ],
        correctIndex: 0,
        explanation:
          'Exact! Interlocking B–D♯–G and C–E–G♯ creates the 6-note symmetrical Augmented Scale (m3 + m2 + m3 + m2 + m3 + m2).'
      }
    ],
    sandboxKind: 'modal_polychord_lab',
    pedalSteelDeepDive:
      'Use Stage 4’s Polychord & Slonimsky Matrix to isolate lower vs. upper triads separately, hear their fusion, and project grips to Steel Dock.'
  },

  {
    id: 'theo303_u4_dobbins_arranging',
    courseId: 'THEO_303',
    number: 4,
    title: 'Unit 4 — Linear Ensemble Arranging (2–5 Horns — Dobbins & Thomas)',
    subtitle: 'Independent linear voice leading for 2, 3, 4 & 5 horns + rhythm section (Ellington, Strayhorn, Gil Evans, Clare Fischer)',
    estimatedMinutes: 30,
    sourceCitations: [
      'Bill Dobbins — Jazz Arranging and Composing: A Linear Approach (Ch. 1–7 & App. I–III, pp. 10–149)',
      'Pete Thomas — Composition, Orchestration and Arranging / Jazz Theory'
    ],
    guidedReadings: [
      {
        sourceId: 'dobbins_arranging',
        sectionLabel: 'Ch. 1 (Linear Approach, p. 10), Ch. 2–6 (2/3/4/5 Horns, pp. 19–82) & Ch. 7 (Scores)',
        pageRange: 'pp. 10–149',
        role: 'primary',
        takeawayPreview:
          'Rejects mechanical block-chord harmonization in favor of independent contrapuntal lines per horn anchored by clean middle-register guide tones and low-interval discipline.'
      },
      {
        sourceId: 'pete_thomas_composition',
        sectionLabel: 'Jazz Theory, Reharmonisation, Block Voicing & Rhythm Section Parts',
        pageRange: 'Full Guide',
        role: 'primary',
        takeawayPreview:
          'Practical big-band drop-2, drop-2-and-4, shout-chorus spread voicings, and crisp rhythm-section notation.'
      }
    ],
    auralContrast: {
      title: 'Closed Muddy Cluster vs. Dobbins 5-Horn Linear Spread (13th Extension Clarity)',
      instruction:
        'Hear Option A (packing chord tones densely in the low-mid register) vs. Option B (Dobbins’s 5-Horn linear balance: Root/Bass open at bottom, 3rd/7th guide tones warm in Tenor/Trombone, 9th & 13th sparkling in Alto & Lead Trumpet!).',
      optionA: {
        label: 'A · Muddy Low-Middle Block Cluster',
        midis: [48, 52, 55, 58, 62]
      },
      optionB: {
        label: 'B · Dobbins 5-Horn Linear Spread (C13: Bari–Bone–Tenor–Alto–Tpt)',
        midis: [48, 52, 58, 62, 69]
      },
      takeaway:
        'Great horn writing treats every chair (Lead Trumpet, Alto, Tenor, Trombone, Bari) as a singable horizontal melody honoring critical-band spacing.'
    },
    lessonSections: [
      {
        heading: '1. Dobbins’s Linear Rules for 2, 3, 4 & 5 Horns',
        paragraphs: [
          'Why do textbook parallel block voicings sound stiff and boxy? Bill Dobbins (Ch. 1–6) flips the process upside down: never freeze a static chord grip and slide every voice equally! Instead, write independent singable counterpoint per instrument that weaves around three structural priorities:',
          '(1) The Lead Voice (Trumpet/Soprano) states the crisp melody; (2) Middle Voices (Trombone & Tenor) track the smooth 3rd↔7th guide-tone ribbon without erratic skips; (3) Upper/Inner Color Voices (Alto/2nd Tpt) weave rich 9/11/13 tensions using contrary/oblique motion, while (4) Bari Sax / Bass honors low-interval clarity below E3 (5ths, octaves, 10ths—never tight minor 2nds!).'
        ],
        steelInsight:
          '10-string C6th tuning is essentially a portable 5-Horn Big Band: Strings 1–5 deliver Dobbins’s Alto/Tpt/Tenor/Bone spread effortlessly when you prioritize 3rds, 7ths, and upper extensions!'
      }
    ],
    workedExample: {
      title: 'Stacking a 5-Horn G13 Voicing Without Low Mud',
      steps: [
        '1. Bari Sax: G2 (Root — roomy low-end anchor).',
        '2. Trombone: F3 (♭7) or B3 (3rd — guide-tone core).',
        '3. Tenor Sax: B3 (3rd — completing crisp F–B tritone frame above Middle C-range).',
        '4. Alto Sax: A4 (9th) + Lead Trumpet: E5 (13th!) — clear whole-step upper bloom.'
      ],
      midis: [43, 53, 59, 69, 76]
    },
    coachSteps: [
      {
        id: 't303_u4_q1',
        prompt: 'In Bill Dobbins’s 4- and 5-horn linear arranging, which instruments carry the harmonic guide tones (3rds & 7ths) vs. upper color extensions (9/11/13)?',
        hint: 'Follow acoustic balance from Trombone/Tenor up to Alto/Lead Trumpet.',
        options: [
          'Trombone and Tenor Sax anchor mid-register 3rds & 7ths cleanly, while Lead Trumpet & Alto carry melody and upper extensions (9/11/13)',
          'All five horns double the root in unison below C3',
          'Bari Sax carries the ♯9 while Trumpet plays the bass root',
          'Guide tones are omitted completely in 5-horn writing'
        ],
        correctIndex: 0,
        explanation:
          'Exact! Centering 3rds and 7ths in Trombone/Tenor keeps harmonic clarity unshakeable beneath luminous upper horn colors.'
      }
    ],
    sandboxKind: 'dobbins_horn_arranger',
    pedalSteelDeepDive:
      'Open Stage 4’s Dobbins 2–5 Horn Interactive Arranger! Pick 2–5 horns, solo or mute individual players, toggle chord qualities, hear full vs. isolated voices, and map straight to C6/E9 Steel Dock.'
  }
];

const AURL_301_MODULES: CourseModuleSpec[] = [
  {
    id: 'aurl301_u1_symmetrical_altered',
    courseId: 'AURL_301',
    number: 1,
    title: 'Unit 1 — Symmetrical & Altered Scale Hearing',
    subtitle: 'Singing and dictating whole-tone, octatonic/diminished (W–H and H–W), altered & Lydian Augmented collections',
    estimatedMinutes: 25,
    sourceCitations: [
      'John Mehegan — Tonal & Rhythmic Principles (Sec. I, Lessons 4–5, pp. 18–19)',
      'MI — Harmony & Theory (Pt. III, Ch. 23–24: Altered Chords & Symmetrical Scales, pp. 116–128)'
    ],
    guidedReadings: [
      {
        sourceId: 'mi_harmony',
        sectionLabel: 'Part III, Ch. 23–24: "Altered Chords" & "Symmetrical Scales"',
        pageRange: 'pp. 116–128',
        role: 'primary',
        takeawayPreview:
          'Contrasts Whole-Tone (6 equal steps), Whole-Half vs. Half-Whole Diminished (8 steps), Altered (Melodic Minor mode 7), and Lydian Augmented.'
      },
      {
        sourceId: 'mehegan_tonal_rhythmic',
        sectionLabel: 'Section I, Lessons 4–5: Altered & Chromatic Sevenths',
        pageRange: 'pp. 18–19',
        role: 'drill',
        takeawayPreview:
          'Trains singing and instant hearing of altered ♭5/♯5/♭9/♯9 dominant tensions over fixed tonic drones.'
      }
    ],
    auralContrast: {
      title: 'Half-Whole Octatonic (Dominant 13♭9♯9) vs. Whole-Tone (Dom7♯5)',
      instruction:
        'Hear Option A (Whole-Tone C–D–E–F♯–G♯–B♭ floating with dreamy open ambiguity) vs. Option B (Half-Whole Diminished C–D♭–D♯–E–F♯–G–A–B♭ packing biting ♭9/♯9/13 dominant spice!).',
      optionA: {
        label: 'A · Whole-Tone Scale (2–2–2–2–2–2 Symmetry)',
        midis: [60, 62, 64, 66, 68, 70, 72],
        arpeggiate: true
      },
      optionB: {
        label: 'B · Half-Whole Octatonic Dominant (1–♭9–♯9–3–♯11–5–13–♭7)',
        midis: [60, 61, 63, 64, 66, 67, 69, 70, 72],
        arpeggiate: true
      },
      takeaway:
        'The Half-Whole Octatonic scale gives you a natural 5th and 13th alongside ♭9/♯9, whereas Altered (Melodic Minor 7) drops the 5th cleanly for ♭13 and Whole-Tone omits 5th & 13th for pure ♯5 symmetry.'
    },
    lessonSections: [
      {
        heading: '1. Distinguishing Four Symmetrical & Altered Ear Fingerprints',
        paragraphs: [
          'Advanced chromatic ear training separates four vivid colors that all live inside dominant & modern jazz tension: (1) Whole-Tone (0–2–4–6–8–10 — pure augmented aura, 9 & ♯5 without P4/P5); (2) Whole-Half Diminished (starts with whole step → classic over Diminished 7th chords); (3) Half-Whole Diminished (starts with half step → classic over 7(♭9, ♯9, ♯11, 13) retaining 5th & 13th!); and (4) Altered / Super-Locrian (mode 7 of Melodic Minor ascending: 1–♭9–♯9–3–♯11/♭5–♭13/♯5–♭7).',
          'Pair those with Lydian Augmented (Melodic Minor mode 3: Maj7♯5♯11) to master the entire MI Ch. 23–24 chromatic palette!'
        ],
        steelInsight:
          'Practice singing ONLY the altered chord tones (e.g., ^3, ^♭7, ^♭9, ^♯5) against a pedal steel tonic drone before launching rapid symmetrical runs.'
      }
    ],
    workedExample: {
      title: 'Separating Altered vs. H–W Diminished on C7 by Hearing One Note',
      steps: [
        '1. Drone C + E + B♭ (C7 core).',
        '2. Test Natural 13th (A4) vs. Flat 13th (A♭4):',
        '3. Natural A4 + ♭9 (D♭) signals Half-Whole Diminished (C13♭9)! Flat A♭4 + ♭9/♯9 signals Altered Scale (C7alt)!'
      ],
      midis: [48, 64, 70, 61, 69, 48, 64, 70, 61, 68]
    },
    coachSteps: [
      {
        id: 'a301_u1_q1',
        prompt: 'Which scale combines BOTH ♭9 and ♯9 while retaining a natural 5th and natural 13th over a Dominant 7th chord?',
        hint: 'Starts with a half step above the dominant root (1–♭2–♯2–3–♯4–5–6–♭7).',
        options: [
          'Half-Whole Diminished (Octatonic) scale',
          'Whole-Tone scale',
          'Major Pentatonic scale',
          'Natural Minor scale'
        ],
        correctIndex: 0,
        explanation:
          'Spot on: Half-Whole Diminished preserves 5 and 13 alongside ♭9, ♯9, and ♯11!'
      }
    ],
    sandboxKind: 'symmetrical_ear_polymeter',
    pedalSteelDeepDive:
      'Open Stage 4’s Symmetrical & Altered Ear Quizzer: audition Whole-Tone, H–W Diminished, W–H Diminished, Altered, and Lydian Augmented, then test yourself blind!'
  },

  {
    id: 'aurl301_u2_modulating_standards',
    courseId: 'AURL_301',
    number: 2,
    title: 'Unit 2 — Mehegan Rules 4–6 & Modulating Standards',
    subtitle: 'Sec. IV (Lessons 26–30) & Coker Patterns 149–326 across shifting tonal centers',
    estimatedMinutes: 25,
    sourceCitations: [
      'John Mehegan — Tonal & Rhythmic Principles (Sec. IV, Lessons 26–30, pp. 44–46)',
      'Jerry Coker — Patterns for Jazz (Patterns 149–168, 209–233, 244–326, pp. 104–172)'
    ],
    guidedReadings: [
      {
        sourceId: 'mehegan_tonal_rhythmic',
        sectionLabel: 'Section IV, Lessons 26–30: Modulating Standards & Rules 4–6',
        pageRange: 'pp. 44–46',
        role: 'primary',
        takeawayPreview:
          'Connects guide-tone ear tracking smoothly across rapid key-center shifts ("All the Things You Are", "Stella by Starlight").'
      },
      {
        sourceId: 'coker_patterns_for_jazz',
        sectionLabel: 'Patterns 149–168, 209–233 & 244–326 (Augmented, Diminished, Altered & Chromatic)',
        pageRange: 'pp. 104–172',
        role: 'drill',
        takeawayPreview:
          'Extends 4-cycle linear fluency from diatonic chords into symmetrical & chromatic repertoire transitions.'
      }
    ],
    auralContrast: {
      title: 'Getting Lost Across Key Bridges vs. Hearing Smooth Pivot Linkages',
      instruction:
        'Listen to a classic Modulation Pivot (Cmaj7 → Cm7 → F7 → B♭maj7 — hearing common-tone C hold steady while E→E♭ triggers the jump down a whole step to B♭!).',
      optionA: {
        label: 'A · Abrupt Unlinked Root Shift',
        midis: [48, 64, 67, 71, 46, 62, 65, 69]
      },
      optionB: {
        label: 'B · Smooth Mehegan Rule 4–6 Pivot (Cmaj7 → Cm7 → F7 → B♭maj7)',
        midis: [48, 64, 67, 71, 48, 63, 67, 70, 41, 63, 69, 72, 46, 62, 65, 69]
      },
      takeaway:
        'Great standard bridges telegraph key shifts 2 bars early via Tonic-to-Minor (I → i7 = new ii7) or half-step common-tone pivots.'
    },
    lessonSections: [
      {
        heading: '1. Tracking Real-Time Key Changes in Modulating Standards',
        paragraphs: [
          'Standards like "Cherokee," "Solar," and "All the Things You Are" weave through 4–6 keys in 32 bars. Mehegan Lessons 26–30 teach your ear to spot the "Turnstile Pivot" instantly: when I major flips to i minor (e.g., Cmaj7 → Cm7), treat that minor triad IMMEDIATELY as the ii7 of a brand-new key a whole step lower (B♭ Major!).',
          'Pairing Coker Patterns 149–326 through those exact symmetrical shifts bridges ear comprehension straight into effortless fretboard line flow.'
        ],
        steelInsight:
          'When you hear Cmaj7 morph to Cm7 via your E→E♭ lever, your ear instantly hears F7 → B♭ waiting one bar ahead—shift your pocket mentally before the downbeat arrives.'
      }
    ],
    workedExample: {
      title: 'Tracing the 3-Key Corridor in "All the Things You Are" Opening',
      steps: [
        '1. Fm7 – B♭m7 – E♭7 – A♭maj7 – D♭maj7 = pure vi–ii–V–I–IV in A♭ Major.',
        '2. Bar 6 Pivot: D♭maj7 turns smoothly to G7 → Cmaj7 (shifting down half step into C Major!).',
        '3. Later Bridge Pivot: Cmaj7 → Cm7 → F7 → B♭maj7 drops cleanly again into B♭ Major.'
      ],
      midis: [41, 60, 63, 68, 46, 61, 65, 68, 51, 58, 63, 67, 44, 60, 63, 67]
    },
    coachSteps: [
      {
        id: 'a301_u2_q1',
        prompt: 'In standard jazz harmonic progression ("Solar", "How High the Moon"), what key area usually follows immediately when Tonic Major turns into parallel Minor (e.g., Cmaj7 → Cm7)?',
        hint: 'Treat Cm7 as ii7 of a new key center!',
        options: [
          'A whole step down (B♭ Major) via Cm7(ii) → F7(V) → B♭maj7(I)',
          'Up a Major 7th to B Major',
          'Up a tritone to F♯ Major',
          'Static return to G Minor pentatonic only'
        ],
        correctIndex: 0,
        explanation:
          'Spot on! Turning Imaj7 into i7 triggers an immediate ii–V–I cadence one whole step lower.'
      }
    ],
    sandboxKind: 'symmetrical_ear_polymeter',
    pedalSteelDeepDive:
      'Combine Symmetrical Scale ear tests with Drop-In Form Recovery in Stage 4 to lock key-center pivots without sheet music.'
  }
];

const AURL_302_MODULES: CourseModuleSpec[] = [
  {
    id: 'aurl302_u1_bergonzi_vol4',
    courseId: 'AURL_302',
    number: 1,
    title: 'Unit 1 — Bergonzi Vol. 4 Melodic Rhythms & Polymeters',
    subtitle: 'Consecutive eighth/triplet groupings, hemiolas & odd-over-even polymeters (5/4 & 7/4 over 4/4)',
    estimatedMinutes: 25,
    sourceCitations: [
      'Jerry Bergonzi — Inside Improvisation Vol. 4: Melodic Rhythms (Ch. 1–22, pp. 11–91)'
    ],
    guidedReadings: [
      {
        sourceId: 'bergonzi_vol4',
        sectionLabel: 'Ch. 1–16 (Notes per Bar, Eighths/Triplets/Hemiolas) & Ch. 17–22 (Polymeters & Time Zones)',
        pageRange: 'pp. 11–91',
        role: 'primary',
        takeawayPreview:
          'Builds complete polyrhythmic freedom by superimposing 3-, 5-, and 7-subdivision accent cycles directly over unbroken 4/4 time.'
      }
    ],
    auralContrast: {
      title: 'Square Downbeat Accents vs. 5-Subdivision Polymeter Over 4/4',
      instruction:
        'Hear Option A (predictable downbeat accents on beat 1 of every bar) vs. Option B (identical 4/4 bar grid accented in crisp groups of 5 eighth notes—rolling smoothly across barlines before locking back cleanly after 5 bars!).',
      optionA: {
        label: 'A · Square 4/4 Accent (Beats 1 & 5 Only)',
        midis: [60, 55, 55, 55, 64, 55, 55, 55],
        arpeggiate: true
      },
      optionB: {
        label: 'B · Bergonzi 5-Over-4/4 Grouping Cycle (Barline Crossing Illusion)',
        midis: [67, 60, 62, 64, 65, 67, 60, 62, 64, 65, 67, 60],
        arpeggiate: true
      },
      takeaway:
        'Superimposing odd rhythmic cycles (3, 5, 7 eighth notes) over steady 4/4 creates hypnotic polyrhythmic tension without losing the underlying quarter-note pocket.'
    },
    lessonSections: [
      {
        heading: '1. Odd-Grouping Cycles & Crossing the Barline (Bergonzi Vol. 4)',
        paragraphs: [
          'Inside Improvisation Vol. 4 breaks improvisation free from monotonous beat-1 phrase starts. First, master motif displacement across consecutive eighths, triplets, and 16ths (Ch. 1–16). Next, superimpose fixed-length odd motifs—3, 5, or 7 eighth-notes long—over steady 4/4!',
          'Watch the simple math: a 5-eighth-note motif hits Beat 1 (subdiv 0), Beat 3-and (subdiv 5), Bar 2 Beat 2 (subdiv 10), Bar 2 Beat 4-and (subdiv 15)—crossing barlines effortlessly until resolving after LCM(5,8) = 40 eighth notes (5 measures)!'
        ],
        steelInsight:
          'Play a simple 5-note string-skip grip pattern (Strings 6–5–4–3–4) continuously in steady 8th notes against a 4/4 backing track—listen to the barline melt away while your foot stays rock-solid.'
      }
    ],
    workedExample: {
      title: 'Mapping LCM Resolution for 3-, 5- & 7-Subdivision Cycles Over 4/4',
      steps: [
        '1. Grouping of 3 eighths over 4/4 (8 eighths/bar): resolves every 24 eighths (3 bars).',
        '2. Grouping of 5 eighths over 4/4: resolves every 40 eighths (5 bars).',
        '3. Grouping of 7 eighths over 4/4: resolves every 56 eighths (7 bars). Verify every accent map live in Stage 4!'
      ],
      midis: [60, 62, 64, 67, 69, 60, 62, 64, 67, 69]
    },
    coachSteps: [
      {
        id: 'a302_u1_q1',
        prompt: 'If you accent every 5th eighth note continuously against a 4/4 meter (8 eighth notes per measure), how many total eighth notes elapse before the accent aligns again on Bar 1 Beat 1?',
        hint: 'Find the Least Common Multiple of 5 and 8.',
        options: ['40 eighth notes (5 full bars of 4/4)', '13 eighth notes', '16 eighth notes (2 bars)', '8 eighth notes'],
        correctIndex: 0,
        explanation:
          'Exact! Because 5 and 8 share no common factor (gcd=1), LCM(5,8) = 40 eighth notes (5 bars of 4/4).'
      }
    ],
    sandboxKind: 'symmetrical_ear_polymeter',
    pedalSteelDeepDive:
      'Switch between 3, 5, and 7 subdivisions in Stage 4’s Bergonzi Vol. 4 Polymeter Sequencer to watch barline crossings and hear cross-barline accents live!'
  },

  {
    id: 'aurl302_u2_drop_in_form',
    courseId: 'AURL_302',
    number: 2,
    title: 'Unit 2 — Drop-In Form Recovery & Mute Blackout Mastery',
    subtitle: 'Holding internal AABA / 12-bar Blues / 16-bar form silently through 4-bar audio blackouts & landing cold on bridge/turnarounds',
    estimatedMinutes: 25,
    sourceCitations: [
      'Jamey Aebersold — Jazz Play Along Vols. 1–110 (Form Time-Feel)',
      'Jerry Bergonzi — Vol. 4: Melodic Rhythms (Time Zones & Internal Pulse)'
    ],
    guidedReadings: [
      {
        sourceId: 'bergonzi_vol4',
        sectionLabel: 'Time Zones & Internal Pulse Maintenance',
        pageRange: 'pp. 72–91',
        role: 'primary',
        takeawayPreview:
          'Trains unshakeable internal tempo and form memory when external rhythm-section cues drop out.'
      },
      {
        sourceId: 'aebersold_folder',
        sectionLabel: 'Aebersold Play-Along Standards (12-Bar Blues & 32-Bar AABA)',
        pageRange: 'Drive Folder',
        role: 'drill',
        takeawayPreview:
          'Practice singing bass lines and muting playback intermittently across choruses to verify zero drift.'
      }
    ],
    auralContrast: {
      title: 'Drifting Through Silence vs. Locking Cold Onto Bar 9 / Bar 17 Bridge',
      instruction:
        'Listen to a 4-bar chord pulse followed by silence (where you audiate bars 5–8 silently in your head!) before the band drops back cleanly on Bar 9 Turnaround (ii7–V7!).',
      optionA: {
        label: 'A · Constant Band Crutch (No Internal Form Test)',
        midis: [48, 60, 64, 67, 53, 60, 65, 69, 48, 60, 64, 67, 50, 60, 65, 69]
      },
      optionB: {
        label: 'B · Mute-Blackout Form Jump (Locking Onto Turnaround Cold)',
        midis: [48, 60, 64, 67, 50, 60, 65, 69, 43, 59, 65, 69]
      },
      takeaway:
        'Never lose your place during a bass/drum breakdown or blind trade-4s: internalizing 4-bar hypermeter lets you drop cleanly on the exact turnaround chord!'
    },
    lessonSections: [
      {
        heading: '1. Internalizing Hypermeter: Surviving 4-Bar Mute Blackouts',
        paragraphs: [
          'What separates fluent ensemble musicians from chart-watchers? When the drummer/bassist trades silence or lays out for 4 bars, weak players immediately speed up and drop onto the wrong measure of the form! Drop-In Form Recovery cuts WebAudio accompaniment completely across configurable blackout bars (e.g., bars 5–8 of a 12-Bar Blues or bars 13–16 entering a Rhythm Bridge).',
          'To nail the re-entry bar cleanly: track 4-bar hypermetric phrases on your fingers or feel the harmonic gravity ("Two bars of I, moving up to IV... turnaround ii7 waits on Bar 9!"), hear the target 3rd & 7th guide tones silently during silence, and punch in right on beat 1.'
        ],
        steelInsight:
          'Toggle "Blind Bars" inside Stage 4’s Drop-In Simulator so visual chords disappear during blackout bars—forcing 100% pure ear & internal clock recovery!'
      }
    ],
    workedExample: {
      title: 'Dropping Back Into Bar 9 of a 12-Bar Blues After a Bars 5–8 Blackout',
      steps: [
        '1. Bars 1–4 audible: Lock tempo on I7–IV7–I7–I7.',
        '2. Bars 5–8 SILENT BLACKOUT: Count internally "Bar 5 (IV)... Bar 6 (IV)... Bar 7 (I)... Bar 8 (VI7 turnaround setup)!".',
        '3. Re-Entry Bar 9: Land cleanly with audio returning on ii7 (3rd & 7th guide tones ready on Steel Dock!).'
      ],
      midis: [48, 52, 55, 58, 50, 53, 57, 60, 43, 59, 62, 65]
    },
    coachSteps: [
      {
        id: 'a302_u2_q1',
        prompt: 'In a 12-Bar Blues form, if WebAudio accompaniment mutes completely during Bars 5–8, which harmonic chord and guide-tone target await you upon re-entry on Bar 9?',
        hint: 'Bar 9 initiates the classic final-line Blues turnaround.',
        options: [
          'ii7 (or V7) opening the final 4-bar cadence phrase',
          'Bar 1 I7 repeat',
          'An unexpected Neapolitan modulation',
          'Two extra bars of IV7'
        ],
        correctIndex: 0,
        explanation:
          'Exact! Bar 9 launches the ii7 → V7 → I turnaround after the middle IV7–I7–VI7 bars.'
      }
    ],
    sandboxKind: 'symmetrical_ear_polymeter',
    pedalSteelDeepDive:
      'Run the live Drop-In Mute Blackout Simulator in Stage 4: choose 12-Bar Blues, Rhythm Bridge, or 16-Bar Minor Vamp, enable "Hide Chords During Blackout", and hit re-entry dead on time!'
  }
];

const THEO_304_MODULES: CourseModuleSpec[] = [
  {
    id: 'theo304_u1_semiotics_musemes',
    courseId: 'THEO_304',
    number: 1,
    title: 'Unit 1 — Semiotics & Analysis of Popular Music',
    subtitle: 'Musemes, groove & timbre as structural form, vocal delivery & studio production as composition',
    estimatedMinutes: 25,
    sourceCitations: [
      'Philip Tagg — Analysing Popular Music: Theory, Method and Practice',
      'Richard Middleton — Popular Music Vol. 2: Theory and Method'
    ],
    guidedReadings: [
      {
        sourceId: 'tagg_popular_music',
        sectionLabel: 'Musemes, Sonic Semantics & Non-Score Parameters',
        pageRange: 'Ch. 3–7',
        role: 'primary',
        takeawayPreview:
          'Defines the minimal unit of musical meaning ("museme") across timbre, pitch inflection, pocket, and studio spatiality.'
      },
      {
        sourceId: 'middleton_popular_music',
        sectionLabel: 'Popular Song Form, Repetition Syntax & Production',
        pageRange: 'Ch. 1–5',
        role: 'primary',
        takeawayPreview:
          'Reframes groove loops, riff syntax, and vocal inflection as co-equal structural architecture alongside harmony.'
      }
    ],
    auralContrast: {
      title: 'Classical Block Triad vs. Inflected Country/Soul Museme (Pedal Scoop + Sustain)',
      instruction:
        'Contrast Option A (static quantized triad) against Option B (expressive 2̂→3̂ pedal/bar scoop anchoring vernacular timbre and vocal lyric inflection).',
      optionA: {
        label: 'A · Quantized Classical Block Triad (C – F – G)',
        midis: [48, 60, 64, 67, 53, 60, 65, 69, 55, 59, 62, 67]
      },
      optionB: {
        label: 'B · Vernacular Steel Museme (Sus2→M3 Bloomfield/Crying Scoop)',
        midis: [48, 60, 62, 67, 48, 60, 64, 67, 53, 60, 65, 69, 53, 60, 64, 69]
      },
      takeaway:
        'In vernacular and studio music, micro-inflections (A/B pedal scoops, volume-pedal swells, vibrato width) act as primary structural musemes.'
    },
    lessonSections: [
      {
        heading: '1. Beyond Score-Centric Analysis: Musemes & Sonic Space',
        paragraphs: [
          'Philip Tagg challenges analytical tools built exclusively for 18th-century notation by introducing the museme: the smallest recognizable unit of musical meaning—whether a distorted power-chord attack, a walking upright-bass turnaround, or an E9 A-pedal 6→6#5→5 weep. When the same chord changes are played with dead-dry acoustic thump vs. swimming plate reverb, the structural form changes for the listener.',
          'Richard Middleton similarly distinguishes discursive repetition (gradual Classical development) from musematic repetition (short, hypnotic riffs that anchor entire verses while timbre, counter-melodies, and drum subdivisions evolve over top).'
        ],
        steelInsight:
          'On the pedal steel guitar, every A-pedal squeeze (6→5 or 2→3) and volume-pedal attack contour functions directly as a lyrical museme answering the vocal phrase!'
      }
    ],
    workedExample: {
      title: 'Annotating a 4-Bar Vernacular Museme Hook in Nashville Space',
      steps: [
        '1. Establish the vocal pocket with open I (Strings 8–6–5–4) + B-pedal 4→3 cry.',
        '2. Keep common-tone ^5 sustained across I → IV → I while timbre opens via volume swell.',
        '3. Close the turnaround cleanly on V7sus4 → V7 → I without trampling the vocal.'
      ],
      midis: [48, 60, 64, 67, 48, 60, 65, 69, 48, 60, 64, 67, 43, 60, 62, 65, 48, 60, 64, 67]
    },
    coachSteps: [
      {
        id: 't304_u1_q1',
        prompt: 'In Philip Tagg’s popular-music theory, what does the term "museme" identify?',
        hint: 'Think about the minimal building block analogous to a linguistic morpheme.',
        options: [
          'The minimal recognizable unit of musical meaning combining pitch, rhythm, timbre, and expression',
          'A strict 32-measure classical rondo exposition',
          'Any forbidden parallel fifth in four-part chorales',
          'A twelve-tone combinatorial hexachord'
        ],
        correctIndex: 0,
        explanation:
          'Exactly right! A museme encompasses pitch/interval contour together with timbre, attack envelope, and groove.'
      }
    ],
    sandboxKind: 'modal_polychord_lab',
    pedalSteelDeepDive:
      'Project the E9 Bloomfield/crying museme directly to the Live Steel Dock or open Voice-Leading Studio to hear common-tone pedal sustain!'
  },
  {
    id: 'theo304_u2_rock_harmony_divorce',
    courseId: 'THEO_304',
    number: 2,
    title: 'Unit 2 — Rock Harmony, Plagal Loops & Melodic-Harmonic Divorce',
    subtitle: 'Retrogressive ♭VII–IV–I cadences, Temperley rock key-finding & pentatonic-over-triad independence',
    estimatedMinutes: 25,
    sourceCitations: [
      'David Temperley — The Cognition of Basic Musical Structures (Rock Harmony Chapters)',
      'Richard Middleton — Popular Music Vol. 2'
    ],
    guidedReadings: [
      {
        sourceId: 'temperley_cognition',
        sectionLabel: 'Computational Key-Finding, Rock Syncopation & Mixolydian Plagal Cadences',
        pageRange: 'Rock & Meter Chapters',
        role: 'primary',
        takeawayPreview:
          'Explains why rock and Americana progressions favor ♭VII–IV–I double-plagal cascades and let pentatonic melodies float free of surface triads.'
      }
    ],
    auralContrast: {
      title: 'Classical V7→I Cadence vs. Mixolydian Double-Plagal ♭VII–IV–I',
      instruction:
        'Hear Option A (leading-tone dominant resolution G7→C) against Option B (rootless/retrogressive rock Mixolydian ♭VII–IV–I: B♭→F→C).',
      optionA: {
        label: 'A · Authentic V7 → I (G7 → C)',
        midis: [43, 59, 62, 65, 48, 60, 64, 67]
      },
      optionB: {
        label: 'B · Double-Plagal Rock Loop (C – B♭ – F – C)',
        midis: [48, 60, 64, 67, 46, 58, 62, 65, 53, 57, 60, 65, 48, 60, 64, 67]
      },
      takeaway:
        '♭VII–IV–I descends by fourths into the tonic without a raised leading tone—creating open, driving Mixolydian weight instead of classical V→I closure.'
    },
    lessonSections: [
      {
        heading: '1. Plagal Cascades & Melodic-Harmonic Divorce',
        paragraphs: [
          'Unlike Common-Practice syntax (T → PD → D → T), rock and folk-rock loops routinely move retrogressively: V → IV → I or ♭VII → IV → I. David Temperley notes that descending-fourth chains (♭VII → IV → I) act as "double-plagal" cadences where ^♭7 drops to ^6 (in IV) and ^4 relaxes stepwise to ^3 (in I).',
          'Equally vital is Temperley’s concept of Melodic-Harmonic Divorce: in riff-based rock and blues, the vocal or lead pentatonic melody orbits around Tonic (^1–^2–^3–^5–^6 or ^♭3) even while the backing chords cycle freely through ♭VII and IV underneath.'
        ],
        steelInsight:
          'Holding your E9 open tonic chord (C major at Fret 8) and toggling F-lever + E→E♭ or dropping two frets to Fret 6 (B♭) → Fret 1 (F) → Fret 8 maps double-plagal Mixolydian loops straight under a static upper-string pentatonic pocket!'
      }
    ],
    workedExample: {
      title: 'Playing ♭VII–IV–I Mixolydian Groove + Pentatonic Divorce in Active Key',
      steps: [
        '1. Anchor Tonic I on Fret 8 (Strings 8–5–4) and play major pentatonic tones ^1–^2–^3–^5–^6.',
        '2. Shift down 2 frets to Fret 6 for ♭VII while sustaining top tonic common tone C!',
        '3. Resolve plagal IV (Fret 8 A+B pedals!) → release A+B cleanly back to Tonic I.'
      ],
      midis: [48, 60, 64, 67, 46, 58, 62, 65, 53, 60, 65, 69, 48, 60, 64, 67]
    },
    coachSteps: [
      {
        id: 't304_u2_q1',
        prompt: 'What does David Temperley mean by "Melodic-Harmonic Divorce" in rock & Americana styles?',
        hint: 'Notice how the pentatonic riff melody behaves relative to changing chords like ♭VII and IV.',
        options: [
          'The melody adheres stably to the overarching tonic pentatonic/blues collection rather than arpeggiating each local chord change',
          'Every chord must contain an augmented sixth interval',
          'The bass and soprano are forbidden from moving in contrary motion',
          'The piece modulates up a half step after every bar'
        ],
        correctIndex: 0,
        explanation:
          'Correct! Tonic pentatonic stability glides horizontally over shifting modal triads underneath.'
      }
    ],
    sandboxKind: 'modal_polychord_lab',
    pedalSteelDeepDive:
      'Send the ♭VII–IV–I progression to Nashville Charts or Voice-Leading Studio to trace minimal fret/pedal shifts across all 12 keys.'
  },
  {
    id: 'theo304_u3_nns_western_swing',
    courseId: 'THEO_304',
    number: 3,
    title: 'Unit 3 — Studio Charting, NNS & Western Swing Steel Geometry',
    subtitle: 'Nashville Number System real-time transposition, Cundell Western Swing C6 steel & Travis bass',
    estimatedMinutes: 30,
    sourceCitations: [
      'Nashville Number System (NNS) Crash Course & Sibelius Rhythm Guides',
      'R. Guy S. Cundell — Across the South: Steel Guitar in Western Swing',
      'Merle Travis — The Guitar of Merle Travis'
    ],
    guidedReadings: [
      {
        sourceId: 'nns_crash_course',
        sectionLabel: 'Real-Time Transposition, Diamond Sustains, Split Bars & Pushes',
        pageRange: 'pp. 1–40',
        role: 'primary',
        takeawayPreview:
          'Standardizes key-independent studio chart reading (1, 4, 5, 2m, ♭7) with rhythmic diamonds (^), pushes (<), and walkups.'
      },
      {
        sourceId: 'across_the_south',
        sectionLabel: 'Texas Swing & Early C6 / E13 / A6 Steel Guitar Harmony',
        pageRange: 'Full Study',
        role: 'pedal_steel',
        takeawayPreview:
          'Traces Bob Wills, Leon McAuliffe, and Joaquin Murphey horn-like triadic/6th/9th steel voicings across the South.'
      },
      {
        sourceId: 'merle_travis_guitar',
        sectionLabel: 'Alternating Root–Fifth Bass & Country Syncopation',
        pageRange: 'Sec. I',
        role: 'drill',
        takeawayPreview:
          'Builds rock-solid independent thumb bass motion beneath chord-tone melody voices.'
      }
    ],
    auralContrast: {
      title: 'Plain 1–4–5–1 Triads vs. Western Swing C6 1(6/9) – 1°7 – 2m7 – 5(9/13)',
      instruction:
        'Hear Option A (simple roots-triad 1–4–5) against Option B (Western Swing C6 turnaround incorporating Buddy Emmons/Leon McAuliffe 6/9 and passing diminished voice leading).',
      optionA: {
        label: 'A · Diatonic Country 1 – 4 – 5 – 1 Triads',
        midis: [48, 60, 64, 67, 53, 60, 65, 69, 43, 59, 62, 67, 48, 60, 64, 67]
      },
      optionB: {
        label: 'B · Western Swing C6 Turnaround (1(6/9) – ♯1°7 – 2m7 – 5(13))',
        midis: [48, 60, 64, 69, 49, 61, 64, 67, 50, 62, 65, 69, 43, 59, 64, 69]
      },
      takeaway:
        'Nashville charts abstract harmony into scale-degree numbers so players drop effortlessly into any singer’s key while picking C6 horn/swing extensions or E9 pedal tears.'
    },
    lessonSections: [
      {
        heading: '1. Nashville Number System (NNS) Fluency on E9 & C6',
        paragraphs: [
          'In studio sessions, key signatures change on the fly. Reading NNS (1, 2m, 3m, 4, 5, 6m, ♭7, 4/6) forces your mind to hear scale-degree function rather than frozen letter names. Split bars share brackets ([1 4]), diamond holds indicate whole-bar rings (<>), and slashes denote bass-inversion pedals (5/7 = G/B).',
          'R. Guy S. Cundell’s Across the South documents how Western Swing steel pioneers bridged Swing Big Bands and Texas honky-tonks by voicing upper-string 6th, 9th, and 13th chord slabs (later codified on the C6 neck) over walking Travis-style bass motion.'
        ],
        steelInsight:
          'Transfer this exact turnaround directly into Original Pedalgogue’s Nashville Charts workstation (`chart`), then switch Key Root cleanly while reading the numbers!'
      }
    ],
    workedExample: {
      title: 'Reading a 4-Bar NNS Chart Entry [1^] [6m7] [2m9 5(13)] [1(6/9)]',
      steps: [
        '1. Diamond 1^ sustains whole bar on E9 Fret 8 open or C6 open neck.',
        '2. 6m7 acts as deceptive pivot (E9 A-pedal alone at Fret 8!).',
        '3. Split bar [2m9 5(13)] smoothly links Pedal 5–8 voicings back to 1(6/9).'
      ],
      midis: [48, 60, 64, 69, 45, 60, 64, 67, 50, 60, 65, 69, 43, 59, 64, 69]
    },
    coachSteps: [
      {
        id: 't304_u3_q1',
        prompt: 'In the Nashville Number System, why do rhythm players prefer "1 – 6m – 2m – 5" over fixed letter names like "C – Am – Dm – G"?',
        hint: 'Think about a vocalist asking to drop a song from E♭ down to D♭ thirty seconds before tape rolls.',
        options: [
          'It encodes functional harmonic relationships so the band transposes to any of the 12 keys immediately without rewriting the chart',
          'NNS numbers indicate which physical string number to pluck first',
          'Numbered chords remove minor thirds from all chords',
          'NNS only works in open C tuning'
        ],
        correctIndex: 0,
        explanation:
          'Spot on! Once you see numbers functionally, sliding your steel bar smoothly maps the entire arrangement into any key.'
      }
    ],
    sandboxKind: 'dobbins_horn_arranger',
    pedalSteelDeepDive:
      'Use ConceptSendMenu on the figure above to stamp directly into Pedalgogue Nashville Charts or C6 Grip Lab!'
  }
];

const THEO_404_MODULES: CourseModuleSpec[] = [
  {
    id: 'theo404_u1_dsp_spectral',
    courseId: 'THEO_404',
    number: 1,
    title: 'Unit 1 — Signal Theory, Synthesis & Spectral Acoustics',
    subtitle: 'Miller Puckette DSP synthesis (Wavetable/FM/Additive/Subtractive), filters, FFT spectra & Sampling Theory',
    estimatedMinutes: 30,
    sourceCitations: [
      'Miller Puckette — The Theory and Technique of Electronic Music',
      'Sampling Theory & Digital Signal Architecture',
      'Shure — Microphone Techniques for Music'
    ],
    guidedReadings: [
      {
        sourceId: 'puckette_electronic_music',
        sectionLabel: 'Oscillators, Additive/FM Synthesis, Delays & Fourier/FFT Analysis',
        pageRange: 'Ch. 1–9',
        role: 'primary',
        takeawayPreview:
          'Formalizes timbre mathematically via sinusoid summing, phase modulation (FM), difference equations, and comb/resonant filters.'
      },
      {
        sourceId: 'sampling_theory',
        sectionLabel: 'Nyquist Rate, Aliasing & Discrete Fourier Reconstruction',
        pageRange: 'Complete Primer',
        role: 'primary',
        takeawayPreview:
          'Establishes sample-rate limits (f_nyquist = fs / 2) and anti-aliasing requirements for high-harmonic instruments.'
      },
      {
        sourceId: 'shure_mic_techniques',
        sectionLabel: 'Transducers, Pickup/Mic Axis & Phase Cancellation',
        pageRange: 'Instrument Mic Guide',
        role: 'supplemental',
        takeawayPreview:
          'Connects electromagnetic pickup and condenser mic placement directly to upper-harmonic brightness and phase comb notches.'
      }
    ],
    auralContrast: {
      title: 'Fundamental Pure Sine vs. Rich Harmonic Bank (1f + 2f + 3f + 5f Overtones)',
      instruction:
        'Listen to Option A (pure single sine fundamental) versus Option B (additive overtone stack mirroring magnetic pickup & resonant steel string timbre).',
      optionA: {
        label: 'A · Pure Single Sinusoid (1f Fundamental Only)',
        midis: [60]
      },
      optionB: {
        label: 'B · Additive Spectral Stack (Octave + Twelfth + Double-Octave + Major Third)',
        midis: [48, 60, 67, 72, 76],
        centsOffsets: [0, 0, 2, 0, -14],
        arpeggiate: true
      },
      takeaway:
        'Synthesis is simply orchestration in the continuous frequency domain: every plucked pedal steel tone is an additive partial bank shaped by pickup position and low-pass rolloff.'
    },
    lessonSections: [
      {
        heading: '1. From Acoustic Partials to DSP Synthesis & Sampling',
        paragraphs: [
          'Miller Puckette treats digital synthesis as extensions of classical harmonic acoustics: Additive synthesis sums tuned sine partials; Subtractive synthesis carves resonant harmonics from sawtooth/square waveforms via low-pass/band-pass filters; FM synthesis modulates carrier frequency with a modulator ratio (c:m) to spawn rich inharmonic bell or bright brass sidebands.',
          'Meanwhile, Sampling Theory dictates that any frequency above half the sample rate (f_s / 2, the Nyquist limit) folds back asymmetrically as aliasing—precisely why ultra-bright pedal steel treble harmonics require clean analog filtering or high oversampling.'
        ],
        steelInsight:
          'Plucking close to the bridge vs. neck pickup shifts low-pass cutoff naturally, acting as a physical subtractive filter, while volume-pedal swells shape the exact Amplitude ADSR Attack envelope!'
      }
    ],
    workedExample: {
      title: 'Synthesizing a Warm Steel Envelope & Additive Partial Bank',
      steps: [
        '1. Anchor fundamental 1f (100%) and 2f octave (55%).',
        '2. Tune 3f twelfth (+2¢) and 5f major third (-14¢) to match pure acoustic ratios.',
        '3. Apply a slow volume-pedal Attack envelope (~180ms) with subtle vibrato FM depth.'
      ],
      midis: [48, 60, 67, 72, 76]
    },
    coachSteps: [
      {
        id: 't404_u1_q1',
        prompt: 'According to the Nyquist–Shannon Sampling Theorem, what happens to harmonic partials exceeding half the sample rate (fs / 2)?',
        hint: 'Think about digital audio artifacts folding back into audible pitch space.',
        options: [
          'They fold back down into false lower frequencies (aliasing)',
          'They automatically convert into pure Just Intonation major thirds',
          'They double the stereo sample width cleanly',
          'They eliminate phase cancellation between two microphones'
        ],
        correctIndex: 0,
        explanation:
          'Correct! Components above Nyquist alias downward unless band-limited prior to sampling.'
      }
    ],
    sandboxKind: 'acoustics_tonebar',
    pedalSteelDeepDive:
      'Explore partial acoustics with the Continuous Tone-Bar JI slider and open the Acoustics & Beat-Frequency Lab or Sound Engine.'
  },
  {
    id: 'theo404_u2_adaptive_game_audio',
    courseId: 'THEO_404',
    number: 2,
    title: 'Unit 2 — Nonlinear & Adaptive Composition (Interactive Audio)',
    subtitle: 'Aaron Marks interactive scoring: horizontal re-sequencing, vertical stem remixing & transition stingers',
    estimatedMinutes: 25,
    sourceCitations: [
      'Aaron Marks — The Complete Guide to Game Audio (2nd Ed.)'
    ],
    guidedReadings: [
      {
        sourceId: 'marks_game_audio',
        sectionLabel: 'Adaptive Music Architecture: Horizontal vs. Vertical Stems & Stingers',
        pageRange: 'Part III–IV',
        role: 'primary',
        takeawayPreview:
          'Breaks down how interactive media composes modular harmonic/rhythmic stems that transition cleanly on any barline or beat.'
      }
    ],
    auralContrast: {
      title: 'Explore Ambient Pad (Low Intensity Stem) vs. Full Combat Layer (+Ostinato & Brass Stinger)',
      instruction:
        'Contrast Option A (sparse modal drone stem) against Option B (vertical layered stem adding driving rhythmic root-fifth ostinato and upper polychord color).',
      optionA: {
        label: 'A · Exploration Stem (Open Sparse Modal Drone)',
        midis: [48, 55, 62]
      },
      optionB: {
        label: 'B · Escalated Combat Stem (Dense Upper Polychord Layer)',
        midis: [48, 55, 62, 67, 71, 74]
      },
      takeaway:
        'Vertical remixing stacks rhythmically aligned stems that add density cleanly without muddying harmony; horizontal re-sequencing jumps seamlessly across compatible harmonic hubs.'
    },
    lessonSections: [
      {
        heading: '1. Horizontal Re-Sequencing vs. Vertical Stem Remixing',
        paragraphs: [
          'Unlike linear film cues locked to fixed SMPTE frames, interactive audio composers build elastic musical graphs. Horizontal re-sequencing stitches self-contained 2-, 4-, or 8-bar harmonic segments across beat-quantized transition bridges or "stingers" whenever gameplay state shifts.',
          'Vertical remixing plays multiple synchronized audio stems simultaneously (Drone Pad, Sparse Arpeggio, Bass Ostinato, Full Percussion + Horn Stack), smoothly crossfading layers in/out in real time as game intensity changes—requiring crystal-clear register separation so layers never clash.'
        ],
        steelInsight:
          'When composing adaptive pedal steel stems, assign Bass Roots (Strings 10–9) to Stem 1, sustained Pad Harmonies (Strings 8–5) to Stem 2, and bright C6/E9 high melodic tears (Strings 4–1) to Stem 3—yielding instant mix clarity!'
      }
    ],
    workedExample: {
      title: 'Designing a 3-Stem Adaptive Cue Without Register Clash',
      steps: [
        '1. Stem 1 (Explore): Sustained Fret 8 Pedal Steel drone (Strings 8 & 5 only).',
        '2. Stem 2 (Tension): Add C-minor / Dorian polychord color on Strings 4–3.',
        '3. Stinger (Transition): 1-bar Bar-slide + A+B pedal sweep bridging cleanly back to Tonic.'
      ],
      midis: [48, 55, 62, 67, 71, 74]
    },
    coachSteps: [
      {
        id: 't404_u2_q1',
        prompt: 'In adaptive game scoring, what distinguishes "Vertical Remixing" from "Horizontal Re-Sequencing"?',
        hint: 'Picture muting/unmuting synchronized instrument tracks vs. jumping to a different timeline bar.',
        options: [
          'Vertical remixing fades synchronized stem layers in/out simultaneously, while horizontal re-sequencing branches across sequential timeline segments',
          'Vertical remixing only uses minor chords; horizontal uses major chords',
          'Vertical remixing changes BPM automatically every beat',
          'They are identical names for static MP3 playback'
        ],
        correctIndex: 0,
        explanation:
          'Spot on! Adaptive composers combine vertical stem layering with horizontal branch transitions.'
      }
    ],
    sandboxKind: 'modal_polychord_lab',
    pedalSteelDeepDive:
      'Build layered E9/C6 chord stems inside Voice-Leading Studio or Sequencer Mode and audition how register separation prevents mud!'
  }
];

export const TIER_2_COURSE_MODULES: Record<Tier2CourseId, CourseModuleSpec[]> = {
  THEO_301: THEO_301_MODULES,
  THEO_302: THEO_302_MODULES,
  THEO_303: THEO_303_MODULES,
  THEO_304: THEO_304_MODULES,
  AURL_301: AURL_301_MODULES,
  AURL_302: AURL_302_MODULES
};

export const THEO_404_COURSE_MODULES: CourseModuleSpec[] = THEO_404_MODULES;
