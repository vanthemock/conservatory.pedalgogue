// ============================================================================
// PEDALGOGUE CONSERVATORY — GOLD-STANDARD TIER 0 TEXTBOOK & COACH MODULES
// Aligned strictly to the 19-page Hyperlinked & Chapter-Guided M.M. Edition:
//   THEO 101 (Units 1–5): Psychoacoustics -> Rhythm/Pulse -> Pitch Space ->
//                         Coker Color-Tone Accumulation -> Chord Morphology
//   AURL 101 (Units 1–4): Mehegan Rules 1-3 & 60 Chords -> Book-Closed Roots ->
//                         Bergonzi Visualization -> Listening From Afar (6-Axis)
// ============================================================================

import { ClassroomSandboxKind } from '../classroom/classroomRouter';
import type { GuidedReadingPointer } from './guidedReadingLibrary';
import { MmCourseId } from './mmDegreeCurriculumGraph';
import { TIER_1_COURSE_MODULES, Tier1CourseId } from './tier1CourseContent';
import { THEO_404_COURSE_MODULES, TIER_2_COURSE_MODULES, Tier2CourseId } from './tier2CourseContent';

export interface AuralContrastSpec {
  title: string;
  instruction: string;
  optionA: {
    label: string;
    midis: number[];
    centsOffsets?: number[];
    arpeggiate?: boolean;
  };
  optionB: {
    label: string;
    midis: number[];
    centsOffsets?: number[];
    arpeggiate?: boolean;
  };
  takeaway: string;
}

export interface LessonSection {
  heading: string;
  paragraphs: string[];
  exampleLabel?: string;
  exampleMidis?: number[];
  exampleCentsOffsets?: number[];
  steelInsight: string;
}

export interface CoachStep {
  id: string;
  prompt: string;
  hint: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface CourseModuleSpec {
  id: string;
  courseId: MmCourseId;
  number: number;
  title: string;
  subtitle: string;
  estimatedMinutes: number;
  sourceCitations: string[];
  guidedReadings: GuidedReadingPointer[];
  auralContrast: AuralContrastSpec;
  lessonSections: LessonSection[];
  workedExample: {
    title: string;
    steps: string[];
    midis: number[];
  };
  coachSteps: CoachStep[];
  sandboxKind: ClassroomSandboxKind;
  pedalSteelDeepDive: string;
}

const THEO_101_MODULES: CourseModuleSpec[] = [
  {
    id: 'theo101_u1_psychoacoustics',
    courseId: 'THEO_101',
    number: 1,
    title: 'Unit 1 — Psychoacoustics & the Overtone Series',
    subtitle: 'Partials, octave circularity, equal temperament vs. Just Intonation, and timbre perception',
    estimatedMinutes: 25,
    sourceCitations: [
      'Daniel J. Levitin — This Is Your Brain on Music (Ch. 1, pp. 13–54)',
      'Aldwell & Schachter — Harmony & Voice Leading, 3rd Ed. (Pt. I, Unit 2, pp. 25–29)',
      'Heinrich Schenker — Harmony (Pt. I, Div. I, Sec. I, Ch. I, §§1–19, pp. 3–44)'
    ],
    guidedReadings: [
      {
        sourceId: 'levitin',
        sectionLabel: 'Ch. 1: "What Is Music? From Pitch to Timbre"',
        pageRange: 'pp. 13–54',
        role: 'primary',
        takeawayPreview:
          'Explains Hertz frequency, 2:1 octave circularity across world cultures, pitch discretization, and how overtone amplitudes generate instrument timbre.'
      },
      {
        sourceId: 'aldwell_schachter',
        sectionLabel: 'Part I, Unit 2: "The Overtone Series" & "Consonance and Dissonance"',
        pageRange: 'pp. 25–29',
        role: 'primary',
        takeawayPreview:
          'Defines consonant vs. dissonant intervals acoustically and musically, anchoring harmonic stability in the lowest overtone ratios.'
      },
      {
        sourceId: 'schenker_harmony',
        sectionLabel: 'Part I, Div. I, Sec. I, Ch. I: "The Natural Tonal System" (§§1–19)',
        pageRange: 'pp. 3–44',
        role: 'supplemental',
        takeawayPreview:
          'Derives the major triad as the "Chord of Nature" (Naturklang) directly from partials 1–5 while explaining why minor triads arise artistically rather than purely acoustically.'
      }
    ],
    auralContrast: {
      title: 'Hear the Physics Before Reading a Word',
      instruction:
        'Listen closely to both sustained E-Major triads. Notice how Option A shimmers/beats noticeably on the top G# string, while Option B settles into glass-smooth stillness.',
      optionA: {
        label: 'A · 12-TET Straight 0¢ Triad (Beating M3)',
        midis: [52, 59, 64, 68],
        centsOffsets: [0, 0, 0, 0]
      },
      optionB: {
        label: 'B · Pure Just Intonation (-14¢ M3, +2¢ P5)',
        midis: [52, 59, 64, 68],
        centsOffsets: [0, 2, 0, -14]
      },
      takeaway:
        '12-tone equal temperament stretches every Major 3rd +13.7 cents sharp of the natural 5:4 overtone ratio. On a resonant electric steel guitar, that 14-cent clash produces audible amplitude beating against the fundamental string’s 5th harmonic.'
    },
    lessonSections: [
      {
        heading: '1. From Vibrating Rate (Hz) to Octave Circularity & Timbre',
        paragraphs: [
          'As Daniel Levitin demonstrates in Chapter 1 ("What Is Music?"), pitch is our brain’s subjective interpretation of vibration rate measured in cycles per second (Hertz, Hz). When a string vibrates at 82.41 Hz (open E2 on a pedal steel), doubling that rate (164.8 Hz) yields E3—perceived as essentially the "same" note an octave higher (ratio 2:1). Nearly every musical culture on earth treats this 2:1 doubling as circular equivalence.',
          'Crucially, no acoustic string vibrates only along its full length. Simultaneously, it subdivides into halves (2:1 = E3), thirds (3:1 = B3), quarters (4:1 = E4), fifths (5:1 = G#4), sixths (6:1 = B4), and sevenths (7:1 = flat D5). The relative loudness of those hidden partials—its spectral envelope—is why an E4 played on E9 pedal steel sounds singing and bell-like compared to an oboe or clarinet playing the exact same 329.6 Hz pitch.'
        ],
        exampleLabel: 'Hear Partials 1 → 8 Over E2',
        exampleMidis: [40, 52, 59, 64, 68, 71, 74, 76],
        exampleCentsOffsets: [0, 0, 2, 0, -14, 2, -31, 0],
        steelInsight:
          'When you touch light chimes at the 12th fret (2:1), 7th fret (3:1), 5th fret (4:1), and just behind the 4th fretwire (5:1), you physically isolate partials 2, 3, 4, and 5.'
      },
      {
        heading: '2. Schenker’s Naturklang, Consonance & Sweetened Steel Intonation',
        paragraphs: [
          'In §§1–19 of Harmony, Heinrich Schenker noted that the first five distinct partials generate the major triad (1–5–3: Octave 2:1, Fifth 3:2, Major Third 5:4)—the "Chord of Nature." Aldwell & Schachter classify unisons, octaves, fifths, fourths (depending on bass), thirds, and sixths as stable consonances because their waveforms align in low-integer ratios, whereas 2nds, 7ths, and tritones clash into rhythmic beating inside ear critical bands.',
          'Equal temperament (12-TET) divides the octave into twelve mathematically identical semitones so all keys sound equally in tune—at the cost of pushing Major 3rds +13.7¢ sharp and minor 7ths +31.2¢ sharp of nature. Because Buddy Emmons and Jeff Newman refused to tolerate +14¢ chord beating on open sustained steel triads, they popularized "sweetened" copedent tunings (~-11¢ to -14¢ on open Major 3rds and +2¢ fifths) while leaving the bar free to place 7th partials (-31¢) directly into the pocket.'
        ],
        steelInsight:
          'In Stage 4 right now, toggle individual partials 1–8 in the Additive Overtone Mixer and drag the Continuous Tone-Bar M3 Detune slider between 0¢ and -14¢ to hear beat-rate cancellation happen in Hz.'
      }
    ],
    workedExample: {
      title: 'Calibrating an Open E9 Triad by Ear (Zero Beating)',
      steps: [
        '1. Tune String 8 (E4) cleanly to A=440 reference (0¢).',
        '2. Play String 5 (B3) against String 8. Raise B subtly (+2¢) until the 3:2 fifth locks smooth with zero pulse.',
        '3. Chime open String 6 (G#4) against Strings 8 & 5. Pull G# down smoothly toward -12¢ to -14¢ until the 5:4 third stops shimmering.',
        '4. Quantify it in Stage 4: notice how f_beat = |5·f1 − f3| drops toward 0.0 Hz at -13.7¢!'
      ],
      midis: [52, 59, 64, 68]
    },
    coachSteps: [
      {
        id: 'u1_c1',
        prompt: 'Which harmonic ratio generates the octave circularity shared across nearly all musical traditions (Levitin Ch. 1)?',
        hint: 'When a string vibrates in two equal halves, its frequency doubles.',
        options: ['2:1 frequency doubling', '3:2 fifth ratio', '5:4 major third', '12√2 equal step'],
        correctIndex: 0,
        explanation:
          'Correct: a 2:1 doubling returns the ear to pitch-class identity (octave equivalence), forming the acoustic boundary of pitch circularity.'
      },
      {
        id: 'u1_c2',
        prompt: 'Why does a 12-TET Major 3rd beat against a resonant open root string on pedal steel?',
        hint: 'Compare 12-TET 400 cents against the 5:4 natural harmonic ratio (~386.3 cents).',
        options: [
          '12-TET sits ~13.7¢ sharp of the natural 5th overtone (5:4), producing slow amplitude beating',
          '12-TET tunes the perfect fifth 31 cents flat',
          'Equal temperament strips away partials above 4:1',
          'Sweetened tunings lock every chord tone to 0.0 cents'
        ],
        correctIndex: 0,
        explanation:
          'Spot on: 5:4 equals 386.3¢ vs. 400¢ in 12-TET—that ~14¢ sharp gap beats audibly against the root’s 5th harmonic partial.'
      }
    ],
    sandboxKind: 'acoustics_tonebar',
    pedalSteelDeepDive:
      'Use the Additive Overtone Mixer & Beat Calculator in Stage 4, then launch the Sweetened JI Tuner or drag the Live Steel Dock bar cents slider to hear -14¢ M3 & -31¢ m7 pockets.'
  },

  {
    id: 'theo101_u2_rhythm_grouping',
    courseId: 'THEO_101',
    number: 2,
    title: 'Unit 2 — Rhythm, Pulse & Grouping',
    subtitle: 'Beat, subdivision, simple/compound/asymmetric meters, ties, syncopation & rhythm-dissonance interaction',
    estimatedMinutes: 25,
    sourceCitations: [
      'Daniel J. Levitin — This Is Your Brain on Music (Ch. 2, pp. 55–80)',
      'Musicians Institute — Harmony & Theory (Pt. I, Ch. 6–7, pp. 30–42)',
      'Aldwell & Schachter — Harmony & Voice Leading, 3rd Ed. (Pt. I, Unit 3, pp. 36–45)',
      'Paul Hindemith — Elementary Training for Musicians (Pt. I, Ch. I–VI, pp. 3–66)'
    ],
    guidedReadings: [
      {
        sourceId: 'levitin',
        sectionLabel: 'Ch. 2: "Foot Tapping: Discerning Rhythm, Loudness, and Harmony"',
        pageRange: 'pp. 55–80',
        role: 'primary',
        takeawayPreview:
          'Shows how the brain predicts pulse and meter ("in two" vs. "in three", Queen’s backbeat, Sonny Rollins’ one-note rhythmic solo) via motor-auditory entrainment.'
      },
      {
        sourceId: 'mi_harmony',
        sectionLabel: 'Part I, Ch. 6–7: "Note Values" & "Time Signatures / Ties"',
        pageRange: 'pp. 30–42',
        role: 'primary',
        takeawayPreview:
          'Codifies rhythmic notation, dots, ties across the barline, beat division symbols, and standard time signatures.'
      },
      {
        sourceId: 'aldwell_schachter',
        sectionLabel: 'Part I, Unit 3: "Rhythm and Meter"',
        pageRange: 'pp. 36–45',
        role: 'primary',
        takeawayPreview:
          'Connects metrical hierarchy (strong vs. weak beats) directly to harmonic rhythm and why dissonances fall cleanly onto metric accents or passing off-beats.'
      },
      {
        sourceId: 'hindemith_elementary',
        sectionLabel: 'Part One, Ch. I–VI: Dual-Limb Rhythm, Subdivision & Hemiola',
        pageRange: 'pp. 3–37, 45–66',
        role: 'drill',
        takeawayPreview:
          'Separates beat tapping (foot/left hand) from complex spoken/clapped rhythmic syncopation and ties so meter never collapses under rubato or hemiola.'
      }
    ],
    auralContrast: {
      title: 'Same 6 Eighth Notes — Completely Different Metric Grouping',
      instruction:
        'Both clips fire 6 equal eighth-notes per measure. Option A groups them as 6/8 Compound Duple (two dotted-quarter swings: 1-2-3 | 4-5-6), while Option B accents 3/4 Simple Triple (1-and | 2-and | 3-and).',
      optionA: {
        label: 'A · 6/8 Compound Duple (Macro-Beats 1 & 4)',
        midis: [60, 55, 55, 64, 55, 55],
        arpeggiate: true
      },
      optionB: {
        label: 'B · 3/4 Simple Triple (Macro-Beats 1, 3 & 5)',
        midis: [60, 55, 64, 55, 67, 55],
        arpeggiate: true
      },
      takeaway:
        'Pulse is not just a clock—it is Gestalt grouping. As Levitin notes, changing which notes carry weight transforms identical durations from a Sousa march "in two" to a waltz "in three."'
    },
    lessonSections: [
      {
        heading: '1. Motor Entrainment, Simple vs. Compound Beat Division & Asymmetric Grouping',
        paragraphs: [
          'In Chapter 2, Levitin recounts Sonny Rollins improvising for over three minutes using a single pitch—holding an audience transfixed solely through rhythm, accent displacement, and timing nuance. Rhythm engages cerebellar timing circuits directly: once your brain extracts a steady pulse (the beat you tap with your foot), it groups pulses into repeating cycles of two, three, or four.',
          'MI Chapters 6–7 separate meter by how each macro-beat subdivides. In Simple Meters (2/4, 3/4, 4/4), every main beat splits cleanly into TWO equal subdivisions. In Compound Meters (6/8, 9/8, 12/8), every main beat is a dotted value splitting into THREE subdivisions (so 6/8 has two beats, 9/8 has three, and 12/8 has four). Beyond even symmetry, Additive/Asymmetric meters (5/8 = 2+3, 7/8 = 2+2+3, 11/8 = 3+3+3+2) combine "short" (2) and "long" (3) groupings without disrupting continuous pulse.'
        ],
        steelInsight:
          'In slow 12/8 country ballads or blues shuffles on C6, feel four relaxed dotted-quarter macro-beats per bar—never twelve choppy eighth notes—so volume swells breathe organically.'
      },
      {
        heading: '2. Ties, Syncopation & Rhythm–Dissonance Interaction (Aldwell & Schachter Unit 3)',
        paragraphs: [
          'Aldwell & Schachter emphasize that meter regulates harmony as powerfully as pitch: chords normally shift on strong metric downbeats ("harmonic rhythm"), and a dissonance acts very differently depending on where it lands. A Passing Tone tucked onto a weak off-beat glides effortlessly, whereas a Suspension tied across a strong downbeat delays consonant resolution to generate dramatic expressivity.',
          'Syncopation deliberately contradicts expected metric accents—tying a note initiated on a weak subdivision across a strong beat, or leaping onto the off-beat (like Queen’s boom-boom-CLAP backbeat). Hindemith’s elementary drills force you to keep tapping the steady macro-beat with one limb while clapping tied syncopations with the other so syncopation leans *against* the pulse instead of erasing it.'
        ],
        steelInsight:
          'Hold a steady thumb-pick bass pulse on Strings 8/10 while engaging your A+B pedals strictly on weak eighth-note upbeats to internalize Hindemith’s dual-limb metric independence.'
      }
    ],
    workedExample: {
      title: 'Auditing Ties, Hemiola (3:2) & Additive 7/8 Groove in Stage 4',
      steps: [
        '1. Select 7/8 (2+2+3) in Stage 4 Meter Lab at 104 BPM and start the accent metronome.',
        '2. Hear the strong pulse accents strike subdivs 1, 3, and 5 ("ONE-two | ONE-two | ONE-two-three").',
        '3. Tap the Pocket Check pad across two full bars and observe whether your mean millisecond error flags "in_pocket", "rushing", or "dragging".',
        '4. Test the Carter Metric Modulation calculator (3 old eighths = 4 new sixteenths) to compute seamless tempo bridges.'
      ],
      midis: [60, 55, 62, 55, 64, 55, 55]
    },
    coachSteps: [
      {
        id: 'u2_c1',
        prompt: 'How do 6/8 and 3/4 differ despite both holding the total value of six eighth notes per measure?',
        hint: 'Think of whether you tap your foot twice per bar (dotted-quarter) or three times per bar (quarter).',
        options: [
          '6/8 is Compound Duple (2 dotted-quarter beats of 3 eighths), while 3/4 is Simple Triple (3 quarter beats of 2 eighths)',
          '6/8 has six beats per measure while 3/4 has six half-note beats',
          '3/4 is asymmetric additive meter while 6/8 is always 3+2+1',
          'There is only a spelling difference with zero metric accent shift'
        ],
        correctIndex: 0,
        explanation:
          'Exact! As Levitin and Aldwell & Schachter stress, 6/8 feels "in two" with triplet inner swing (3+3), whereas 3/4 feels "in three" (2+2+2).'
      },
      {
        id: 'u2_c2',
        prompt: 'Why does Aldwell & Schachter Unit 3 teach Meter alongside Consonance & Dissonance?',
        hint: 'Compare a passing note between beats against a suspended note held across a downbeat.',
        options: [
          'Metric placement governs harmonic rhythm and determines whether dissonance acts as weak passing inflection or accented suspension',
          'Dissonances are forbidden on beats 2 and 4 in all styles',
          'Harmonic rhythm never crosses barlines via ties',
          'Ties eliminate pitch class identity'
        ],
        correctIndex: 0,
        explanation:
          'Correct: strong-beat metric accents magnify suspended/appoggiatura tension, while weak beats absorb passing transitions smoothly.'
      }
    ],
    sandboxKind: 'meter_gestalt',
    pedalSteelDeepDive:
      'In Stage 4 Meter & Gestalt Lab, audition 6/8, 9/8, 5/8, 7/8, 11/8, test your Tap Pocket accuracy in milliseconds, and compute exact metric modulations.'
  },

  {
    id: 'theo101_u3_pitch_space',
    courseId: 'THEO_101',
    number: 3,
    title: 'Unit 3 — Pitch Space & Scale-Degree Gravity',
    subtitle: 'Clefs, strict enharmonic spelling, major & 3 minor scales, circle of fifths, relative/parallel keys & intervals',
    estimatedMinutes: 25,
    sourceCitations: [
      'MI — Harmony & Theory (Pt. I, Ch. 1–4, 8–9, pp. 7–26, 43–51)',
      'Aldwell & Schachter — Harmony & Voice Leading (Pt. I, Units 1–2, pp. 3–35)',
      'Walter Piston — Harmony (1959) (Ch. 1: Scales & Intervals, pp. 3–9)',
      'Paul Hindemith — Elementary Training (Pt. I, Ch. VII–XI, pp. 77–168)'
    ],
    guidedReadings: [
      {
        sourceId: 'mi_harmony',
        sectionLabel: 'Part I, Ch. 1–4 & 8–9: Pitch, Major/Minor/Pentatonic Scales & Intervals',
        pageRange: 'pp. 7–26, 43–51',
        role: 'primary',
        takeawayPreview:
          'Covers staff clefs, major/natural/harmonic/melodic minor formulas, key signatures, and interval quality construction.'
      },
      {
        sourceId: 'aldwell_schachter',
        sectionLabel: 'Part I, Unit 1 ("Key, Scales, and Modes") & Unit 2 ("Intervals in a Key")',
        pageRange: 'pp. 3–20, 22–35',
        role: 'primary',
        takeawayPreview:
          'Explains scale-degree tendency pulls (active tones ^7→^1, ^4→^3, ^6→^5 vs. stable tonic triad ^1–^3–^5) and interval inversions.'
      },
      {
        sourceId: 'piston_harmony',
        sectionLabel: 'Ch. 1: Scales and Intervals',
        pageRange: 'pp. 3–9',
        role: 'supplemental',
        takeawayPreview:
          'Standardizes classical chromatic interval nomenclature, compound intervals, and harmonic vs. melodic interval inversion.'
      },
      {
        sourceId: 'hindemith_elementary',
        sectionLabel: 'Part One, Ch. VII–XI: Bass/C-Clefs, Intervals, Modes & Chromatic Scale',
        pageRange: 'pp. 77–168',
        role: 'drill',
        takeawayPreview:
          'Drills Treble, Bass & C-clef pitch space alongside strict enharmonic spelling and modal transposition.'
      }
    ],
    auralContrast: {
      title: 'Same Acoustic Pitch — Opposite Functional Gravity (^♯2 Rising vs. ^♭3 Settling)',
      instruction:
        'Hear how the same MIDI pitch (F4/E#4) pulls urgently upward when spelled as E# leading into F# inside D7♯9 (Option A), yet relaxes darkly when spelled as F♮ inside D minor (Option B).',
      optionA: {
        label: 'A · E# (♯9) Lifting Expressively Up Toward F#',
        midis: [50, 54, 60, 65, 66],
        arpeggiate: true
      },
      optionB: {
        label: 'B · F♮ (♭3) Settling Inside D Minor Gravity',
        midis: [50, 57, 65, 62],
        arpeggiate: true
      },
      takeaway:
        'Scale degrees are vectors of musical gravity, not static piano keys. Proper letter spelling reveals which way a pitch wants to resolve.'
    },
    lessonSections: [
      {
        heading: '1. Clef Architecture, Strict Enharmonic Spelling & The Three Minor Forms',
        paragraphs: [
          'Western notation maps pitch height across Treble (G4 clef), Bass (F3 clef), and C-clefs (Alto C4 center line, Tenor C4 fourth line) so instruments from piccolo to pedal steel sit cleanly on five lines without excessive ledger lines. Crucially, tonal grammar demands alphabetical integrity: every seven-note scale and tertian chord skips no letter names and duplicates none.',
          'Thus F# harmonic minor spells its raised 7th leading tone as E♯—never F♮—so every scale step advances through F#–G#–A–B–C#–D–E#. The three minor scales serve three distinct melodic/harmonic needs: Natural Minor (key-signature collection 1–2–♭3–4–5–♭6–♭7), Harmonic Minor (raises ♯7̂ to create V7 leading-tone pull into 1̂), and Melodic Minor (raises both ♯6̂ and ♯7̂ ascending to eliminate the augmented-second gap ♭6̂–♯7̂, classically reverting to natural minor descending).'
        ],
        steelInsight:
          'Pedal steel spans Treble and Bass registers simultaneously: reading bass strings (Strings 8–10) in Bass/Tenor space and melody strings (Strings 1–5) in Treble locks your chord voicing across the Grand Staff.'
      },
      {
        heading: '2. Scale-Degree Gravity, Relative/Parallel Pairs & Interval Inversion (Rule of 9)',
        paragraphs: [
          'Aldwell & Schachter divide every key’s seven degrees into Stable Anchors (^1, ^3, ^5—the tonic triad) and Active Tendency Tones: ^7 longs to step up a semitone to ^1; ^4 leans down to ^3; ^6 pulls toward ^5; and ^2 acts as a bridge toward ^1 or ^3. Notice that Relative keys (e.g., C Major & A Minor) share the exact same key signature while shifting which pitch acts as ^1, whereas Parallel keys (C Major & C Minor) keep ^1 locked and mutate degrees 3, 6, and 7.',
          'Under the Rule of 9, inverting any interval by flipping its upper/lower octaves produces a complement summing to 9 (2nd↔7th, 3rd↔6th, 4th↔5th) while flipping Major↔Minor and Augmented↔Diminished (Perfect stays Perfect). Respect Adler’s low-interval limit: 3rds and 2nds below E3 muddy basilar critical bands, whereas open 5ths, octaves, and 10ths below Middle C stay transparent.'
        ],
        steelInsight:
          'On E9, Pedal A alone pivots a fret from open Major (^1–^3–^5) to Relative Minor vi, whereas dropping E→E♭ via knee lever flips Parallel Major → Minor on the same tonic.'
      }
    ],
    workedExample: {
      title: 'Tracing Tendency Resolution & Rule-of-9 Inversion in Any Key',
      steps: [
        '1. Establish Tonic ^1–^3–^5 (e.g., C–E–G) as magnetic home.',
        '2. Hold Active Tone ^7 (B) or ^4 (F) and hear the physical relief when ^7 steps to ^1 and ^4 steps to ^3.',
        '3. Check inversion: C4→E4 (Major 3rd, 4 semitones) inverted becomes E4→C5 (Minor 6th, 8 semitones; 3+6=9, Major↔Minor).'
      ],
      midis: [48, 60, 65, 64, 59, 60]
    },
    coachSteps: [
      {
        id: 'u3_c1',
        prompt: 'Which scale degrees form the primary "active tendency pair" resolving inward/outward from a V7 tritone to tonic ^1 and ^3?',
        hint: 'Look at B and F inside G7 moving into C Major.',
        options: [
          '^7 resolving up to ^1 and ^4 resolving down to ^3',
          '^1 moving to ^5 and ^3 holding on ^3',
          '^2 moving up to ^6 and ^5 dropping to ^♭2',
          '^♭6 moving up to ^7'
        ],
        correctIndex: 0,
        explanation:
          'Exactly right! The tritone between ^4 and ^7 resolves cleanly when ^7 rises a half-step to ^1 and ^4 drops to ^3 (minor ^♭3 in minor).'
      },
      {
        id: 'u3_c2',
        prompt: 'Under strict enharmonic grammar and Rule of 9, what is the proper spelling of the leading tone in G# harmonic minor, and what does an Augmented 4th invert into?',
        hint: 'G# harmonic minor uses F as its 7th letter; 4 + ? = 9 with quality flipped.',
        options: [
          'F double-sharp (F𝄪); Augmented 4th inverts to Diminished 5th',
          'G natural; Augmented 4th inverts to Perfect 5th',
          'F sharp; Augmented 4th inverts to Minor 5th',
          'E double-sharp; Augmented 4th stays Augmented 4th'
        ],
        correctIndex: 0,
        explanation:
          'Spot on: G♯–A♯–B–C♯–D♯–E–F𝄪 steps sequentially through all 7 letters, and Aug 4th inverts to Dim 5th.'
      }
    ],
    sandboxKind: 'enharmonic_grammar',
    pedalSteelDeepDive:
      'Use Stage 4’s 3-tab Pitch Space Workbench: solve Strict Enharmonic drills, click active scale degrees (^1–^7) over a drone in the Scale-Degree Gravity Explorer, and test Rule-of-9 Interval Inversions & Low-Interval clarity.'
  },

  {
    id: 'theo101_u4_color_tone',
    courseId: 'THEO_101',
    number: 4,
    title: 'Unit 4 — Color-Tone Accumulation (Coker "Interminable" Method)',
    subtitle: 'Introducing scale degrees in tension-ordered sequence (1 → 5 → 3 → 7 → 11 → 9 → 13) over static drones',
    estimatedMinutes: 25,
    sourceCitations: [
      'Jerry Coker — The Complete Method for Improvisation (Ch. 2: "The Modal Vehicle", pp. 47–65)',
      'Jamey Aebersold — How to Play Jazz and Improvise ("Tension and Release", pp. 43–45; Scale Syllabus, pp. 52–54)'
    ],
    guidedReadings: [
      {
        sourceId: 'coker_complete_method',
        sectionLabel: 'Ch. 2: "The Modal Vehicle" — Aural Properties of Scale Degrees ("The Interminable")',
        pageRange: 'pp. 47–65',
        role: 'primary',
        takeawayPreview:
          'Presents Coker’s landmark drone method introducing scale degrees 1, 5, 3, 7, 11, 9, and 13 one by one so the ear internalizes acoustic tension before chord-symbol labeling.'
      },
      {
        sourceId: 'aebersold_how_to_play',
        sectionLabel: '"Tension and Release" & Scale Syllabus',
        pageRange: 'pp. 43–45, 52–54',
        role: 'primary',
        takeawayPreview:
          'Categorizes stable vs. color vs. dissonant degrees over modal vamps and indexes modal sound colors across the jazz repertoire.'
      }
    ],
    auralContrast: {
      title: 'Structural Frame (1 & 5) vs. Radiant Color Tension (9 & 13)',
      instruction:
        'Listen to Option A (1 and 5 locking an open drone floor) vs. Option B (layering 3, 7, 11, 9, and 13 progressively over that same tonic pedal).',
      optionA: {
        label: 'A · Acoustic Foundation (1 & 5 Drone Frame Only)',
        midis: [48, 55, 60]
      },
      optionB: {
        label: 'B · Tension-Ordered Bloom (1 → 5 → 3 → 7 → 9 → 13)',
        midis: [48, 55, 64, 71, 62, 69],
        arpeggiate: true
      },
      takeaway:
        'Before naming chords "maj13" or "m11", your ear must experience how every degree sits emotionally on a single sustained drone—moving gradually from pure resonance (1, 5) to lyrical color (9, 13).'
    },
    lessonSections: [
      {
        heading: '1. Why Coker Starts With Static Drones ("The Interminable")',
        paragraphs: [
          'In Chapter 2 ("The Modal Vehicle"), Jerry Coker tackles the trap most beginners fall into: memorizing complex chord-change formulas before they even know how a single 9th or 13th feels against Home. Coker’s "Interminable" method freezes harmonic motion onto one unending modal drone so your inner ear has limitless time to steep in pure color.',
          'Rather than walking linearly up the scale (1–2–3–4–5–6–7), Coker introduces scale degrees in exact order of acoustic tension: 1 → 5 → 3 → 7 → 11 → 9 → 13. First you establish bedrock stability (1 and 5). Next you commit chord quality (3 determines major vs. minor; 7 determines Maj7 vs. Dominant vs. Minor). Only after 1–5–3–7 feel unshakeable do you unlock the upper color spectrum: 11 (4th), 9 (2nd), and 13 (6th).'
        ],
        steelInsight:
          'Pedal steel is natively built for Coker’s method: pluck open String 8/10 as an unbroken drone with your thumb while sliding a single melody voice smoothly up String 3/4/5 through 1 → 5 → 3 → 7 → 9 → 13.'
      },
      {
        heading: '2. Tension & Release: Hearing Lydian ♯11, Dorian ♮13 & Phrygian ♭9',
        paragraphs: [
          'Jamey Aebersold stresses that improvisation and harmonic sensitivity thrive on conscious tension and release: any upper extension (9, 11, 13) or non-chord tone carries energy demanding either calm savoring or stepwise resolution back into a chord tone (1, 3, 5, 7).',
          'When you switch the underlying modal color in Coker’s ladder—say from Ionian (♮4 avoid/tension) to Lydian (♯11 radiant stability) or Dorian (♮13 sweet minor brightener)—the 1–5–3–7 spine stays steady while the final three tiers (11, 9, 13) completely re-tint the emotional atmosphere.'
        ],
        steelInsight:
          'On E9 strings, compare open String 1 (F# = 9th) and String 2 (D# = Maj7) against open Strings 8+5 (E+B = 1+5): your copedent literally wires Coker’s upper color tiers above the structural 1–5 floor!'
      }
    ],
    workedExample: {
      title: 'Ascending Coker’s 7-Stage Tension Ladder on an E Drone',
      steps: [
        '1. Stage 1–2 (1, 5): Drone E3 + B3. Completely neutral and hollow.',
        '2. Stage 3–4 (3, 7): Add G#4 (sweet major) then D#5 (Maj7 longing) or D5 (blues/dominant push).',
        '3. Stage 5–7 (11, 9, 13): Test F#4 (9th warmth), C#5 (13th Nashville brightness), and A#4 (♯11 Lydian shimmer).'
      ],
      midis: [52, 59, 68, 75, 66, 73]
    },
    coachSteps: [
      {
        id: 'u4_c1',
        prompt: 'In Jerry Coker’s "Interminable" Color-Tone sequence (1 → 5 → 3 → 7 → 11 → 9 → 13), why are 9, 11, and 13 introduced AFTER 1, 5, 3, and 7?',
        hint: 'Compare structural chord identity vs. upper harmonic color.',
        options: [
          '1 and 5 lock tonal stability and 3 and 7 define chord quality, giving 11, 9, and 13 unmistakable color meaning above the frame',
          'Because 9ths and 13ths are outside the diatonic scale',
          'Because Coker recommends avoiding 3rds and 7ths until Tier 4',
          'To keep bass players from playing roots'
        ],
        correctIndex: 0,
        explanation:
          'Exactly right! Once 1–5–3–7 anchor the chord’s identity in your ear, each upper extension blooms as a clear color rather than an ambiguous pitch.'
      },
      {
        id: 'u4_c2',
        prompt: 'In Ionian (Major) mode, why does Aebersold caution against sustaining the natural 11th (scale degree 4) statically over a Major 3rd, whereas Lydian ♯11 rings cleanly?',
        hint: 'Measure the interval between a Major 3rd (E) and natural 4th (F) vs. sharp 4th (F#).',
        options: [
          'Natural 4 sits a harsh minor-9th/half-step above the Major 3rd, whereas ♯11 creates a clean whole-step/consonant overtone shimmer',
          'Lydian omits the tonic 1 completely',
          'Natural 11 cannot be played on steel strings',
          'Major chords cannot contain any intervals above the 7th'
        ],
        correctIndex: 0,
        explanation:
          'Spot on: in chord-scale theory, natural 4 clashes a minor 9th above E (avoid tension over Maj7), while raising it to ♯11 (Lydian) eliminates the rub.'
      }
    ],
    sandboxKind: 'coker_color_drone',
    pedalSteelDeepDive:
      'Open Coker’s Color-Tone Drone Accumulator in Stage 4! Latch the continuous tonic drone, switch modes (Ionian, Lydian, Dorian, Mixolydian, Aeolian), and unlock degrees 1 → 5 → 3 → 7 → 11 → 9 → 13 interactively onto your Live Steel Dock.'
  },

  {
    id: 'theo101_u5_chord_morphology',
    courseId: 'THEO_101',
    number: 5,
    title: 'Unit 5 — Triadic & Seventh-Chord Morphology',
    subtitle: 'All 4 triad qualities & 5 foundational 7th-chord species as horizontal arpeggios, vertical blocks & inversions',
    estimatedMinutes: 25,
    sourceCitations: [
      'Aldwell & Schachter — Harmony & Voice Leading (Pt. I, Unit 4, pp. 48–61)',
      'MI — Harmony & Theory (Pt. I, Ch. 5, pp. 27–29; Pt. II, Ch. 10–12 & 15, pp. 52–64, 73–76)',
      'Scales and Arpeggios Book (Triads, Sevenths & Inversions)'
    ],
    guidedReadings: [
      {
        sourceId: 'aldwell_schachter',
        sectionLabel: 'Part I, Unit 4: "Triads and Seventh Chords"',
        pageRange: 'pp. 48–61',
        role: 'primary',
        takeawayPreview:
          'Defines chord morphology, triad/7th inversions, figured-bass numeric shorthand (5/3, 6/3, 6/4; 7, 6/5, 4/3, 4/2), and voice doubling principles.'
      },
      {
        sourceId: 'mi_harmony',
        sectionLabel: 'Pt. I Ch. 5 ("Triads") & Pt. II Ch. 10–12, 15 ("Diatonic 7ths & Inversions")',
        pageRange: 'pp. 27–29, 52–64, 73–76',
        role: 'primary',
        takeawayPreview:
          'Constructs Major, Minor, Diminished, and Augmented triads plus Maj7, 7, m7, m7♭5 (ø7), and °7 chords across all diatonic scale steps.'
      },
      {
        sourceId: 'scales_arpeggios_book',
        sectionLabel: 'Triads & Seventh-Chord Arpeggios Across 12 Keys',
        pageRange: 'Full Drill Set',
        role: 'drill',
        takeawayPreview:
          'Pairs horizontal linear arpeggio fluency with vertical chord-block recognition in every inversion.'
      }
    ],
    auralContrast: {
      title: 'Horizontal Arpeggio Clarity vs. Vertical Harmonic Fusion',
      instruction:
        'Hear the four tones of a Half-Diminished Seventh (Cø7 = C–E♭–G♭–B♭) unfolded horizontally as a melody (Option A) and struck simultaneously as a tense vertical block (Option B).',
      optionA: {
        label: 'A · Horizontal Arpeggio (Melodic Line Unfolding Each 3rd)',
        midis: [60, 63, 66, 70],
        arpeggiate: true
      },
      optionB: {
        label: 'B · Vertical Block + 1st Inversion 6/5 (Bass E♭)',
        midis: [51, 54, 58, 60]
      },
      takeaway:
        'Every chord is simultaneously a vertical block of color AND a reservoir for horizontal arpeggio melody. Rotating which chord tone sits in the bass (inversion) reshapes stability without changing harmonic identity.'
    },
    lessonSections: [
      {
        heading: '1. The 4 Triad Species & 5 Foundational Seventh-Chord Morphologies',
        paragraphs: [
          'Stacking alternating third intervals generates exactly four triad types: Major (M3 + m3 = 0–4–7), Minor (m3 + M3 = 0–3–7), Diminished (m3 + m3 = 0–3–6), and Augmented (M3 + M3 = 0–4–8). Only Major and Minor possess an acoustically stable Perfect 5th, making them pillars of tonic/dominant architecture; Diminished and Augmented carry tritone or symmetrical tension demanding motion.',
          'Adding a fourth stacked third generates the five workhorse Seventh Chords of tonal and jazz music (MI Ch. 11): Major 7th (Maj7: M3–P5–M7, warm radiant tonic), Dominant 7th (7: M3–P5–m7, tritone tension driving V→I), Minor 7th (m7: m3–P5–m7, supple ii/vi), Half-Diminished (ø7 / m7♭5: m3–d5–m7, minor-key ii), and Fully Diminished (o7: m3–d5–dd7, symmetrical 3-semitone stack acting as chromatic pivot).'
        ],
        steelInsight:
          'On E9, your open grip gives a Major triad; pressing A+B gives IV Major; engaging E→E♭ gives Minor; and your B+C / RKL/LKR levers instantly morph between Maj7, Dom7, m7, and m7♭5 at one fret!'
      },
      {
        heading: '2. Inversions & Figured-Bass Shorthand (5/3, 6/3, 6/4 · 7, 6/5, 4/3, 4/2)',
        paragraphs: [
          'Aldwell & Schachter Unit 4 shows that chord identity depends on which chord member sits lowest (the bass)—NOT on the order of upper voices. For triads: Root position measures 5th & 3rd above bass (5/3), 1st inversion measures 6th & 3rd (6/3, abbreviated 6), and 2nd inversion measures 6th & 4th (6/4—unstable because the bass fourth demands resolution).',
          'For seventh chords, four bass rotations exist: Root position (7), 1st inversion with bass = 3rd (6/5), 2nd inversion with bass = 5th (4/3), and 3rd inversion with bass = 7th (4/2, often resolving stepwise downward in the bass into a 6/3 triad!). Practicing both horizontal arpeggios and vertical blocks ensures your ear hears inversions as smooth bass lines rather than disconnected shapes.'
        ],
        steelInsight:
          'Pedal steel string groups are natural inversion machines: strings 10-8-6 play root-position voicings, while strings 6-5-4 or 5-4-3 deliver crystal-clear 1st- and 2nd-inversion triads above the band bass player.'
      }
    ],
    workedExample: {
      title: 'Rotating F#ø7 (Half-Diminished) Through All 4 Figured-Bass Positions',
      steps: [
        '1. Root position (7): F#–A–C–E (interval 7th & tritone F#–C right on top).',
        '2. 1st Inversion (6/5): A–C–E–F# (minor triad sound in bass A–C–E with crunchy M2 C/E–F# rub!).',
        '3. 2nd Inversion (4/3): C–E–F#–A (warm C–E base carrying F# above).',
        '4. 3rd Inversion (4/2): E–F#–A–C (the dissonant 7th E sits in the bass, ready to step down to D in B7/D# or Dm).'
      ],
      midis: [54, 57, 60, 64]
    },
    coachSteps: [
      {
        id: 'u5_c1',
        prompt: 'Which two seventh-chord qualities share an identical minor 3rd and diminished 5th at the bottom, differing only in their top 7th?',
        hint: 'Compare m7♭5 (ø7) with fully diminished (°7).',
        options: [
          'Half-diminished (ø7 uses minor 7th) vs. Fully diminished (°7 uses diminished 7th / 𝄫7)',
          'Dominant 7th vs. Major 7th',
          'Minor 7th vs. Major 7th',
          'Augmented Triad vs. Dominant 7th'
        ],
        correctIndex: 0,
        explanation:
          'Exact! Both share 1–♭3–♭5; ø7 caps with ♭7 (9 semitones above ♭3? 10 above root), while °7 lowers the 7th one more semitone to 𝄫7 (enharmonically 9 semitones).'
      },
      {
        id: 'u5_c2',
        prompt: 'If the 7th of a G7 chord (F) is placed in the bass, what is the standard figured-bass inversion symbol and typical next bass note?',
        hint: 'Root position is 7; 1st = 6/5; 2nd = 4/3; 3rd = ?',
        options: [
          '4/2 (3rd inversion), typically resolving its bass F stepwise down to E (I6)',
          '6/4 (2nd inversion), leaping up to C',
          '6/5 (1st inversion), staying static on G',
          '5/3 (root position), jumping down a tritone'
        ],
        correctIndex: 0,
        explanation:
          'Spot on: when the 7th sits in the bass (V4/2), gravity pulls that bass down by step into the 3rd of tonic (I6).'
      }
    ],
    sandboxKind: 'triad_seventh_morphology',
    pedalSteelDeepDive:
      'Build any of the 4 triad types or 5 seventh-chord qualities across all 12 keys and all inversions in Stage 4’s Morphology Builder—flip between Vertical Block & Horizontal Arpeggio playback and project any inversion onto your Live Steel Dock!'
  }
];

const AURL_101_MODULES: CourseModuleSpec[] = [
  {
    id: 'aurl101_u1_mehegan_sixty',
    courseId: 'AURL_101',
    number: 1,
    title: 'Unit 1 — Movable-Do, Mehegan Rules 1–3 & The Sixty Chords',
    subtitle: 'Ear–Eye–Hand synchronization across the 5 chord qualities × 12 keys and guide-tone lines',
    estimatedMinutes: 25,
    sourceCitations: [
      'John Mehegan — Tonal and Rhythmic Principles (Sec. I, Lessons 1–3 & 6, pp. 9–21)',
      'Paul Hindemith — Elementary Training (Pt. II Dictations, pp. 185–228; Absolute Pitch, p. 206)',
      'Ear Training Manual for Musicians (Sec. II) & Jazz Ear Training'
    ],
    guidedReadings: [
      {
        sourceId: 'mehegan_tonal_rhythmic',
        sectionLabel: 'Section I, Lessons 1–3 & 6: "Scale-Tone 7ths, Chord Qualities & The Sixty Chords"',
        pageRange: 'pp. 9–21',
        role: 'primary',
        takeawayPreview:
          'Establishes Mehegan’s Ear–Eye–Hand integration: 5 fundamental seventh-chord types across all 12 keys (60 chords) linked by smooth 3rd↔7th motion.'
      },
      {
        sourceId: 'hindemith_elementary',
        sectionLabel: 'Part Two: Dictations for Ch. I–XI & Absolute Pitch Study',
        pageRange: 'pp. 185–228 (p. 206)',
        role: 'drill',
        takeawayPreview:
          'Progressive rhythmic and intervallic ear-training dictations ensuring accuracy before advancing to polyphonic counterpoint.'
      },
      {
        sourceId: 'ear_training_manual',
        sectionLabel: 'Section II: Simple Intervals & Root-Position Triads',
        pageRange: 'Sec. II',
        role: 'drill',
        takeawayPreview:
          'Movable-do vocalization drills isolating clean Triad & Simple Interval singing.'
      },
      {
        sourceId: 'jazz_ear_training',
        sectionLabel: '7th-Chord Quality & Functional Hearing Drills',
        pageRange: 'Full Text',
        role: 'supplemental',
        takeawayPreview:
          'Applied aural recognition of Maj7, 7, m7, ø7, and °7 structures over functional progressions.'
      }
    ],
    auralContrast: {
      title: 'Rule 2 Quality Permutation on One Fixed Tonic',
      instruction:
        'Keep Root and 5th stationary and hear how lowering just the 7th flips a luminous Maj7 (Option A) into an urgent Dominant 7th (Option B).',
      optionA: {
        label: 'A · C Maj7 (1 – 3 – 5 – 7)',
        midis: [48, 64, 67, 71]
      },
      optionB: {
        label: 'B · C Dom7 (1 – 3 – 5 – ♭7)',
        midis: [48, 64, 67, 70]
      },
      takeaway:
        'Mehegan’s Sixty-Chord mastery pairs ear, eye, and hand across 12 keys × 5 qualities—training you to hear each single-semitone alteration (Maj7 → 7 → m7 → ø7 → °7) instantaneously.'
    },
    lessonSections: [
      {
        heading: '1. Movable-Do Gravity & Mehegan’s 5-Level Musician',
        paragraphs: [
          'In the Introduction to Tonal and Rhythmic Principles (pp. 7–21), John Mehegan argues that mature musicians simultaneously perceive five layered dimensions: pulse, chord progression, lyric, melody, and improvisation. Fixed-note memorization collapses under modulation; movable-do (or scale-degree numbers 1–7 relative to the current tonic) binds every note to its tonal gravity.',
          'Mehegan’s Ear–Eye–Hand Rules 1–3 build chord hearing progressively over a steady tonic anchor: Rule 1 stabilizes the 1–3–5–7 arpeggio, Rule 2 systematically lowers chord tones one semitone at a time across the 5 qualities (Maj7 → 7 → m7 → ø7 → °7), and Rule 3 threads guide tones smoothly across ii–V–I progressions (the ♭7 of ii7 stepping down a semitone to the 3rd of V7).'
        ],
        steelInsight:
          'Stationary pedal-steel knee levers allow you to literally hear and feel Mehegan Rule 2 under one fret: release F-lever for Dom7, lower E→E♭ for minor, and swap B-pedal for half-diminished!'
      },
      {
        heading: '2. Lesson 6: Why "The Sixty Chords" Unlock All Repertoire',
        paragraphs: [
          'Wait—are there really hundreds of disconnected jazz chords? Mehegan Lesson 6 proves otherwise: 12 roots × 5 foundational seventh-chord qualities = 60 core harmonies. Virtually every standard from Tin Pan Alley to bebop is built by threading these 60 chords via diatonic cycles and secondary dominants.',
          'By mastering the entire 12 × 5 grid equally by ear (identifying quality from sound alone), eye (spelling without hesitation), and hand (locating clean grips on the steel neck), no key signature on the bandstand—F♯, D♭, or B—can intimidate you.'
        ],
        steelInsight:
          'Open Stage 4’s Interactive 60-Chord Matrix right now: click any cell to hear & spell it, or launch "Quiz Me (Random 60-Chord Ear)" to test yourself blind.'
      }
    ],
    workedExample: {
      title: 'Stepping Down Mehegan’s Rule 2 Mutation Chain in C',
      steps: [
        '1. CMaj7 (C–E–G–B): Bright major 3rd + major 7th.',
        '2. Lower 7th → C7 (C–E–G–B♭): Tritone E–B♭ awakens dominant urgency.',
        '3. Lower 3rd → Cm7 (C–E♭–G–B♭): Dark warm minor stability.',
        '4. Lower 5th → Cø7 (C–E♭–G♭–B♭): Half-diminished ii chord of B♭ minor.',
        '5. Lower 7th again → C°7 (C–E♭–G♭–B𝄫): Symmetrical minor-3rd diminished stack.'
      ],
      midis: [48, 64, 67, 71]
    },
    coachSteps: [
      {
        id: 'a1_c1',
        prompt: 'What comprises Mehegan’s "Sixty Chords" (Lesson 6)?',
        hint: 'Multiply the 12 chromatic roots by the 5 foundational seventh-chord qualities.',
        options: [
          '12 roots × 5 seventh-chord qualities (Maj7, 7, m7, ø7, °7)',
          '60 random polytonal clusters',
          '12 modes × 5 pentatonic inversions',
          '60 rhythmic time signatures'
        ],
        correctIndex: 0,
        explanation:
          'Correct: 12 chromatic roots × 5 primary 7th qualities (Maj7, 7, m7, m7♭5, °7) = 60 harmonic building blocks.'
      },
      {
        id: 'a1_c2',
        prompt: 'In Mehegan Rule 3 (ii7 → V7 → Imaj7), how do the chord 7th and 3rd link across adjacent chords?',
        hint: 'Track F and C in Dm7 moving into G7 (G–B–D–F).',
        options: [
          'The 7th of ii7 resolves smoothly down one half-step to become the 3rd of V7, while its 3rd stays as V7’s 7th',
          'Both tones jump upward by a Perfect 5th',
          'The 7th skips down to the root of V7',
          'Guide tones change unpredictably by leaps of a 7th'
        ],
        correctIndex: 0,
        explanation:
          'Spot on: 7th→3rd half-step voice leading forms the unmistakable horizontal spine of functional harmony.'
      }
    ],
    sandboxKind: 'mehegan_sixty_chords',
    pedalSteelDeepDive:
      'Explore the full 12 × 5 Mehegan Sixty-Chord Matrix + Rules 1–3 drone drill in Stage 4, and verify each quality’s lever shape on your Live Steel Dock.'
  },

  {
    id: 'aurl101_u2_book_closed',
    courseId: 'AURL_101',
    number: 2,
    title: 'Unit 2 — Aebersold "Book-Closed" Root & Quality Finding',
    subtitle: 'Disengaging eye-dependency: hearing bass root motion & harmonic function directly over tracks',
    estimatedMinutes: 20,
    sourceCitations: [
      'Jamey Aebersold — How to Play Jazz and Improvise ("What Does \'To Hear\' Really Mean?", pp. 25–28)',
      'Jamey Aebersold — Playing the Blues & Vols. 1–110 Play-Along Archive'
    ],
    guidedReadings: [
      {
        sourceId: 'aebersold_how_to_play',
        sectionLabel: '"What Does \'To Hear\' Really Mean?" & Ear Training',
        pageRange: 'pp. 25–28',
        role: 'primary',
        takeawayPreview:
          'Details Aebersold’s signature "book-closed" protocol: learning chord movements with the lead sheet shut by isolating bass roots and chord colors directly off audio.'
      },
      {
        sourceId: 'aebersold_playing_the_blues',
        sectionLabel: 'Book-Closed Blues Form & Call-and-Response Drills',
        pageRange: 'Full Text',
        role: 'drill',
        takeawayPreview:
          'Trains players to feel I7–IV7–V7 tension shifts without counting bars visually on paper.'
      },
      {
        sourceId: 'aebersold_folder',
        sectionLabel: 'Jamey Aebersold — Jazz Play Along Vols. 1–110',
        pageRange: 'Drive Folder',
        role: 'drill',
        takeawayPreview:
          '110-volume audio library for daily book-closed root-finding and chord-quality ear practice.'
      }
    ],
    auralContrast: {
      title: 'Subdominant IV Lift vs. Relative Minor vi Substitution',
      instruction:
        'Listen closely to both 2-chord departures from Tonic C. Notice how Option A lifts brightly up to F (IV), while Option B pivots warmly inside to Am (vi).',
      optionA: {
        label: 'A · I → IV (C Major → F Major Bass Lift +5)',
        midis: [48, 60, 64, 67, 53, 60, 65, 69]
      },
      optionB: {
        label: 'B · I → vi (C Major → A Minor Bass Drop -3)',
        midis: [48, 60, 64, 67, 45, 60, 64, 69]
      },
      takeaway:
        'When the chart is closed on a dark bandstand, tracking the *lowest bass note* settles 90% of ambiguity immediately—separating C6 (bass C) from Am7 (bass A).'
    },
    lessonSections: [
      {
        heading: '1. Breaking Lead-Sheet Addiction ("Close the Book!")',
        paragraphs: [
          'On pages 25–28 of How to Play Jazz and Improvise, Jamey Aebersold asks: "What does \'to hear\' really mean?" Most players mistake reading chord symbols with hearing harmony. Put on a play-along track with your book closed and ask: Did the bass just step up a fourth (I → IV), drop a minor third (I → vi), or pull into a dominant cadence (ii → V → I)?',
          'Our Pedagogical OS obeys Sound Before Symbol strictly: you lock the tonic key center first via a short cadence primer, sing ONLY the bass motion before touching a fret, and confirm each scale-degree root (^1, ^2, ^4, ^5, ^6, ♭^7) purely from tension and bass direction.'
        ],
        steelInsight:
          'Practice singing the bass root of each progression in Stage 4, then slide smoothly on String 8 or 10 alone before engaging upper triad strings.'
      }
    ],
    workedExample: {
      title: 'The 3-Step Book-Closed Root Audit',
      steps: [
        '1. Listen to the I–IV–V–I Key Primer to lock Tonic in working memory.',
        '2. Play the mystery 4-chord sequence in Stage 4 and sing ONLY the lowest bass line.',
        '3. Name the scale-degree bass path (^1–^6–^2–^5, ^1–^4–^5–^1, etc.) before revealing notation.'
      ],
      midis: [48, 45, 50, 55]
    },
    coachSteps: [
      {
        id: 'a2_c1',
        prompt: 'Why does Aebersold insist on isolating bass root motion before chasing upper extensions when the book is closed?',
        hint: 'C6 (C–E–G–A) and Am7 (A–C–E–G) contain the exact same four pitch classes!',
        options: [
          'Upper chord tones overlap heavily across chords; bass movement defines harmonic identity and direction instantly',
          'Bass lines always double the melody in unison',
          'Jazz standards avoid minor vi chords',
          'Extensions only matter at 240 BPM'
        ],
        correctIndex: 0,
        explanation:
          'Spot on: upper notes frequently overlap (like Am7 and C6); locking onto bass gravity establishes harmonic root identity immediately.'
      }
    ],
    sandboxKind: 'book_closed_roots',
    pedalSteelDeepDive:
      'Run the Aebersold Book-Closed Root Finder in Stage 4, guess the bass progression with notation hidden, then verify the chord shapes live on your Steel Dock.'
  },

  {
    id: 'aurl101_u3_bergonzi_viz',
    courseId: 'AURL_101',
    number: 3,
    title: 'Unit 3 — Bergonzi Sing–Visualize–Play Loop & Rhythmic Reading',
    subtitle: 'Rejecting "the body teaching the mind" via tri-modal mental visualization before touching the strings',
    estimatedMinutes: 20,
    sourceCitations: [
      'Jerry Bergonzi — Inside Improvisation Vol. 1: Melodic Structures (Sec. III "Visualization", p. 87)',
      'William Leavitt — A Modern Method for Guitar Vol. 1 (Sec. I, pp. 3–59)',
      'Charles-Louis Hanon — The Virtuoso Pianist (Pts. I–II)'
    ],
    guidedReadings: [
      {
        sourceId: 'bergonzi_vol1',
        sectionLabel: 'Section III: "Visualization" & Block Chord Visualization',
        pageRange: 'p. 87',
        role: 'primary',
        takeawayPreview:
          'Articulates the Sing–Visualize–Play mandate: mentally hear pitch, read letter/staff, and see exact instrumental grip geography *before* fingers move.'
      },
      {
        sourceId: 'modern_method_guitar_1',
        sectionLabel: 'Section I: Position Reading, Movable Forms & Breadth Sight-Reading',
        pageRange: 'pp. 3–59',
        role: 'drill',
        takeawayPreview:
          'Builds disciplined eye-to-fretboard sight-reading without looking down at the neck.'
      },
      {
        sourceId: 'hanon',
        sectionLabel: 'Parts I–II: Technical Finger & Mechanical Symmetry Drills',
        pageRange: 'Pts. I–II',
        role: 'drill',
        takeawayPreview:
          'Systematic Pattern repetition reinforcing clean motor execution once mental visualization is secure.'
      }
    ],
    auralContrast: {
      title: 'Mechanical Guesswork vs. Pre-Heard Triad & Block Visualization',
      instruction:
        'Listen to how clearly a targeted 3rd–5th–7th–9th voice target lands when audiation precedes touch (Option B) vs. hunting around a tone bar mid-phrase (Option A).',
      optionA: {
        label: 'A · Sliding Aimlessly Seeking Target Pitch',
        midis: [60, 61, 63, 64],
        arpeggiate: true
      },
      optionB: {
        label: 'B · Pre-Heard Crisp Target Placement (^1 → ^9 → ^3 → ^7)',
        midis: [60, 62, 64, 71],
        arpeggiate: true
      },
      takeaway:
        'When your mind knows the exact fret, string numbers, pedal state, and sound *before* your bar moves, micro-hunting disappears completely.'
    },
    lessonSections: [
      {
        heading: '1. Rejecting "The Body Teaching the Mind" (Bergonzi p. 87)',
        paragraphs: [
          'In Inside Improvisation Vol. 1 (p. 87), Jerry Bergonzi draws a sharp line between rote muscle memory ("the body teaching the mind") and true musical fluency ("the mind directing the body"). Practicing patterns mechanically while your mind wanders trains your hands to move faster than your ears—producing sterile licks detached from inner hearing.',
          'The cure is the tri-modal Sing–Visualize–Play Loop: before plucking a note, you (1) hear the pitch internally against tonic, (2) name the exact note/scale degree mentally, and (3) project its exact fret + string + pedal grip onto a mental picture of your steel neck. Only then do your picks and bar execute what your mind already owns.'
        ],
        steelInsight:
          'Because pedal steel demands coordinating left-hand bar slant, right-hand finger picks, foot volume, A/B/C pedals, and knee levers, visualization is non-negotiable—never "stumble into" a pocket by trial and error.'
      }
    ],
    workedExample: {
      title: 'The 3-Second Sing–Visualize–Play Protocol',
      steps: [
        '1. Click "Start 3-Second Visualization Challenge" in Stage 4 (fretboard stays hidden for 3 seconds!).',
        '2. During those 3 silent seconds, hear the interval/chord target, whisper its fret + pedal grip (e.g., "Fret 3 open vs. Fret 8 A+B"), and sing its top note.',
        '3. Click Reveal & Play to audit whether your mental map matched real audio & Live Steel Dock geometry.'
      ],
      midis: [60, 64, 67, 71]
    },
    coachSteps: [
      {
        id: 'a3_c1',
        prompt: 'What does Jerry Bergonzi mean by rejecting "the body teaching the mind" (Vol. 1, p. 87)?',
        hint: 'Contrast mindless physical finger repetition with tri-modal mental encoding.',
        options: [
          'You must hear the sound, name the notes, and visualize the instrument geometry mentally BEFORE your hands execute',
          'Never practice instrumental technique or sight-reading',
          'Close your eyes and randomly move the tone bar until a note sounds right',
          'Eliminate rhythm from visualization drills'
        ],
        correctIndex: 0,
        explanation:
          'Exact! The Sing–Visualize–Play loop unites auditory sound, symbolic pitch identity, and physical fretboard map prior to execution.'
      }
    ],
    sandboxKind: 'bergonzi_visualization',
    pedalSteelDeepDive:
      'Use Stage 4’s Bergonzi 3-Second Visualization Timer + Blindfolded Copedent Prompt, then click "Reveal on Live Steel Dock" to test your inner neck map.'
  },

  {
    id: 'aurl101_u4_listening_afar',
    courseId: 'AURL_101',
    number: 4,
    title: 'Unit 4 — Deliberate Practice & "Listening From Afar"',
    subtitle: 'Ericsson’s 1993 deliberate practice conditions, Coker turnover phasing & objective 6-axis critique',
    estimatedMinutes: 20,
    sourceCitations: [
      'K. Anders Ericsson (1993) — The Role of Deliberate Practice (pp. 363–406)',
      'Jerry Coker — How to Practice Jazz (Ch. 2–3, pp. 37+)',
      'Musical Creativity (Pt. III Ch. 6 CAT & Pt. IV Ch. 11 Performance Cues)',
      'Music Pedagogy Knowledge Base (Gemini Notebook)'
    ],
    guidedReadings: [
      {
        sourceId: 'ericsson',
        sectionLabel: 'The Role of Deliberate Practice in the Acquisition of Expert Performance',
        pageRange: 'pp. 363–406',
        role: 'primary',
        takeawayPreview:
          'Proves that expert mastery stems from effortful, feedback-rich, time-capped practice blocks targeting weak spots—followed by restorative rest.'
      },
      {
        sourceId: 'coker_how_to_practice',
        sectionLabel: 'Ch. 2–3: Structuring Practice Time & Replacement/Turnover Sequence',
        pageRange: 'pp. 37+',
        role: 'primary',
        takeawayPreview:
          'Splits practice into Early/Middle/Latter phases and archives mastered topics into a 6–12 month rotation to prevent ego-driven plateauing.'
      },
      {
        sourceId: 'musical_creativity',
        sectionLabel: 'Pt. III Ch. 6 (CAT Rubric) & Pt. IV Ch. 11 (Chaffin Performance Cues)',
        pageRange: 'pp. 95–116, 200–218',
        role: 'supplemental',
        takeawayPreview:
          'Validates multi-axis subjective/objective assessment (CAT) and hierarchical structural/expressive performance cues.'
      },
      {
        sourceId: 'pedagogy_notebook',
        sectionLabel: 'Music Pedagogy Knowledge Base',
        pageRange: 'Notebook',
        role: 'supplemental',
        takeawayPreview:
          'Unifies deliberate practice limits, 6-axis Listening From Afar, and spaced turnover tracking into one studio workflow.'
      }
    ],
    auralContrast: {
      title: 'Continuous Autopilot Notes vs. Vocal Phrasing with Silence',
      instruction:
        'Compare Option A (relentless equal eighth-notes with zero breath) against Option B (shaped melodic contour ending in intentional musical space).',
      optionA: {
        label: 'A · Non-Stop Machine Line (Zero Space / Flat Dynamics)',
        midis: [60, 62, 64, 65, 67, 69, 71, 72],
        arpeggiate: true
      },
      optionB: {
        label: 'B · Vocal Phrasing + Deliberate Silence & Taper',
        midis: [60, 64, 67, 65, 64],
        arpeggiate: true
      },
      takeaway:
        'While juggling bar angle, volume pedal, and knee levers, cognitive overload masks subtle rushing and unshaped phrases. Recording and listening back "from afar" exposes the truth immediately.'
    },
    lessonSections: [
      {
        heading: '1. Ericsson (1993), Coker’s 3-Part Block & Anti-Plateau Turnover',
        paragraphs: [
          'K. Anders Ericsson’s 1993 landmark study demonstrated that expert musicians diverge from amateurs not merely by hours logged, but by *how* they structure effort: high-concentration deliberate sessions (~45–60 minutes) targeting the exact boundary of current weaknesses with immediate diagnostic feedback and planned rest.',
          'Jerry Coker (How to Practice Jazz, Ch. 2–3) organizes those 60 minutes into three disciplined slices: Early (15m: warm-up, intonation, vocal audiation), Middle (30m: targeted weak-spot drills across 12 keys & 4 cycles), and Latter (15m: free application to tunes/improvisation). Once a unit clears mastery cleanly, Coker’s Replacement/Turnover Sequence phases it out for 6–12 months so you don’t waste precious energy re-polishing what you already own.'
        ],
        steelInsight:
          'Use Stage 4’s built-in Listening From Afar Recorder to capture a 30-second phrase, pause 10 seconds to step outside your performer mindset, and grade all 6 axes honestly (*Tone, Time-Feel, Phrasing, Articulation, Dynamics, Silence*).'
      }
    ],
    workedExample: {
      title: 'Executing a Complete 6-Axis Listening From Afar Critique',
      steps: [
        '1. Record a 15–30 second chorale or standard chorus in Stage 4.',
        '2. Listen back without touching the bar—judge strictly as a listener hearing a finished record.',
        '3. Score Tone, Time-Feel, Phrasing, Articulation, Dynamics, and Use of Silence (1–5) and note one focused target for your next Early/Middle block.'
      ],
      midis: [48, 55, 64, 67]
    },
    coachSteps: [
      {
        id: 'a4_c1',
        prompt: 'What is the purpose of Jerry Coker’s Replacement / Turnover Sequence (How to Practice Jazz, Ch. 3)?',
        hint: 'Think of what happens when musicians endlessly repeat easy licks they already mastered.',
        options: [
          'Archive mastered items into long-term 6–12 month spaced checks so active practice stays aimed at weak spots',
          'Erase everything learned after one week and start over',
          'Practice only in the key of C for six months',
          'Replace ear training with sheet-music memorization'
        ],
        correctIndex: 0,
        explanation:
          'Exactly right! Phasing out mastered material frees daily cognitive budget for genuine growth frontiers.'
      }
    ],
    sandboxKind: 'listening_afar',
    pedalSteelDeepDive:
      'Capture and grade a live audio take inside Stage 4’s Listening From Afar Studio to complete AURL 101.'
  }
];

export const TIER_0_COURSE_MODULES: Record<'THEO_101' | 'AURL_101', CourseModuleSpec[]> = {
  THEO_101: THEO_101_MODULES,
  AURL_101: AURL_101_MODULES
};

export function getModulesForCourse(courseId: MmCourseId): CourseModuleSpec[] {
  if (courseId === 'THEO_101') return THEO_101_MODULES;
  if (courseId === 'AURL_101') return AURL_101_MODULES;
  if (courseId in TIER_1_COURSE_MODULES) {
    return TIER_1_COURSE_MODULES[courseId as Tier1CourseId];
  }
  if (courseId in TIER_2_COURSE_MODULES) {
    return TIER_2_COURSE_MODULES[courseId as Tier2CourseId];
  }
  if (courseId === 'THEO_404') {
    return THEO_404_COURSE_MODULES;
  }
  return [];
}
