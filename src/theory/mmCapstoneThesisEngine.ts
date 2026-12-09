// ============================================================================
// PEDALGOGUE CONSERVATORY — M.M. CAPSTONE COMPREHENSIVE EXAM & THESIS ENGINE
//   THEO 690: 4-Part Graduate Comprehensive Exam (Counterpoint, Schenker/Form,
//             Post-Tonal/PLR/Spectral, Orchestration/C-Clef)
//   THEO 699: Scholarly M.M. Thesis Monograph Compiler
// ============================================================================

import { TOTAL_MM_CREDITS } from './mmDegreeCurriculumGraph';

export interface GraduateCompQuestion {
  id: string;
  part: 'Part I · Counterpoint & Fugue' | 'Part II · Schenker & Form' | 'Part III · Post-Tonal & PLR' | 'Part IV · Orchestration & Ear';
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export const GRADUATE_COMP_EXAM_QUESTIONS: GraduateCompQuestion[] = [
  {
    id: 'comp_1',
    part: 'Part I · Counterpoint & Fugue',
    prompt: 'When writing invertible counterpoint at the Tenth (10th), consecutive harmonic thirds (^3–^3) invert into which forbidden progression?',
    options: ['Parallel octaves (8–8)', 'Parallel fourths (4–4)', 'Contrary sixths', 'Dissonant sevenths'],
    correctIndex: 0,
    explanation: 'At the 10th, interval subtraction follows 11 − iv, so 3 becomes 8 and two consecutive 3rds turn into parallel octaves.'
  },
  {
    id: 'comp_2',
    part: 'Part I · Counterpoint & Fugue',
    prompt: 'Why does a Bach-style fugal exposition employ a Tonal Answer when the subject leaps ^1 → ^5?',
    options: [
      'To modulate immediately to the supertonic',
      'To preserve the Tonic–Dominant octave boundary by answering ^1→^5 with ^5→^1',
      'To eliminate the countersubject',
      'To introduce double-triple meter'
    ],
    correctIndex: 1,
    explanation: 'A tonal mutation balances dominant weight back into tonic space at the subject head.'
  },
  {
    id: 'comp_3',
    part: 'Part II · Schenker & Form',
    prompt: 'Which background progression defines Schenker’s canonical Bassbrechung supporting a descending Urlinie?',
    options: ['I – IV – I', 'I – V – I', 'I – vi – ii', 'I – ♭VI – I'],
    correctIndex: 1,
    explanation: 'The sacred I–V–I Bassbrechung arches under the stepwise Urlinie descent (^3–^2–^1 or ^5–^4–^3–^2–^1).'
  },
  {
    id: 'comp_4',
    part: 'Part II · Schenker & Form',
    prompt: 'In Caplin’s Formal Functions, what distinguishes a Classical Sentence from a Period?',
    options: [
      'A Sentence ends bars 1–4 with a Half Cadence antecedent',
      'A Sentence presents a 2m Basic Idea + 2m Repetition (4m Presentation) before Continuation fragmentation & cadence',
      'A Period never contains a cadence',
      'Sentences are always in minor keys'
    ],
    correctIndex: 1,
    explanation: 'Presentation (4m without cadence) + Continuation/Cadential fragmentation (4m) defines Sentence syntax.'
  },
  {
    id: 'comp_5',
    part: 'Part III · Post-Tonal & PLR',
    prompt: 'Which pitch-class set pair demonstrates Forte’s famous all-interval Z-Relation sharing ICV <111111>?',
    options: [
      '4-19 (0148) & 4-20 (0158)',
      '4-Z15 (0146) & 4-Z29 (0137)',
      '3-11 (037) & 3-12 (048)',
      '6-20 & 6-35'
    ],
    correctIndex: 1,
    explanation: 'Both 4-Z15 (0146) and 4-Z29 (0137) contain one of every interval class <111111> yet are not related by Tn or TnI.'
  },
  {
    id: 'comp_6',
    part: 'Part III · Post-Tonal & PLR',
    prompt: 'Applying Neo-Riemannian transformation L (Leittonwechsel) to a C Major triad yields:',
    options: ['C Minor', 'A Minor', 'E Minor', 'G Major'],
    correctIndex: 2,
    explanation: 'L preserves C Major’s minor third (E–G) and moves C down a semitone to leading tone B, yielding E Minor.'
  },
  {
    id: 'comp_7',
    part: 'Part III · Post-Tonal & PLR',
    prompt: 'On a 12-tone Matrix whose P0 begins <4, 5, 7, ...>, what guarantees hexachordal combinatoriality under I_n?',
    options: [
      'Every note is a fifth apart',
      'H1 and I_n(H1) are completely disjoint, uniting into all 12 pitch classes of the chromatic aggregate',
      'The row repeats pitch classes',
      'All intervals are odd'
    ],
    correctIndex: 1,
    explanation: 'Combinatoriality occurs when a hexachord combined with a transformed hexachord completes the 12-tone aggregate with zero overlap.'
  },
  {
    id: 'comp_8',
    part: 'Part III · Post-Tonal & PLR',
    prompt: 'In Spectralism and Just E9 tuning, the 7th harmonic partial sits approximately:',
    options: ['-14 cents flat', '-31 cents flat', '+2 cents sharp', '+49 cents sharp'],
    correctIndex: 1,
    explanation: 'The 7:4 natural harmonic seventh sits ~31.2¢ flat of 12-TET minor 7th.'
  },
  {
    id: 'comp_9',
    part: 'Part IV · Orchestration & Ear',
    prompt: 'Middle C4 (MIDI 60) sits cleanly on which staff location in C3 Alto Clef vs. C4 Tenor Clef?',
    options: [
      'Bottom line in C3; Top line in C4',
      '3rd (middle) line in C3 Alto; 4th line in C4 Tenor',
      '2nd space in both',
      'Above the staff in both'
    ],
    correctIndex: 1,
    explanation: 'The C-clef notch always marks Middle C4: middle line (line 3) in Alto C3, and line 4 in Tenor C4.'
  },
  {
    id: 'comp_10',
    part: 'Part IV · Orchestration & Ear',
    prompt: 'According to Adler, placing narrow whole-tone/minor-2nd horn or string intervals below E3 (MIDI 52) risks:',
    options: [
      'Pure Just Intonation bloom',
      'Low-interval acoustic muddiness and rough critical-band beating',
      'Improved modal gravity',
      'Strict invertible counterpoint'
    ],
    correctIndex: 1,
    explanation: 'Overlapping critical bands in low registers muddies close intervals; Adler recommends open fifths/octaves in low choirs.'
  }
];

export function gradeGraduateComprehensiveExam(answers: Record<string, number>): {
  score: number;
  total: number;
  pct: number;
  passed: boolean;
  partBreakdown: Record<string, { correct: number; total: number }>;
  feedback: Array<{ questionId: string; correct: boolean; explanation: string }>;
} {
  let score = 0;
  const partBreakdown: Record<string, { correct: number; total: number }> = {};

  const feedback = GRADUATE_COMP_EXAM_QUESTIONS.map(q => {
    const chosen = answers[q.id];
    const correct = chosen === q.correctIndex;
    if (correct) score += 1;
    if (!partBreakdown[q.part]) {
      partBreakdown[q.part] = { correct: 0, total: 0 };
    }
    partBreakdown[q.part].total += 1;
    if (correct) partBreakdown[q.part].correct += 1;

    return { questionId: q.id, correct, explanation: q.explanation };
  });

  const total = GRADUATE_COMP_EXAM_QUESTIONS.length;
  const pct = Math.round((score / total) * 100);
  const passed = pct >= 80; // >= 8 / 10 required

  return { score, total, pct, passed, partBreakdown, feedback };
}

export function compileMmThesisMonographMarkdown(input: {
  title: string;
  author: string;
  abstract: string;
  analyticalFocus: string;
  pedalSteelAppendix: string;
  earnedCredits: number;
  rankTitle: string;
  portfolioCount: number;
}): string {
  const dateISO = new Date().toISOString().slice(0, 10);
  return [
    `# ${input.title.trim() || 'Parsimonious Voice Leading & Acoustic Intonation on the Pedal Steel'}`,
    '',
    `**Author:** ${input.author.trim() || 'Pedalgogue Conservatory Candidate'}  `,
    `**Degree Status:** Master of Music Candidate (${input.earnedCredits} / ${TOTAL_MM_CREDITS} Credits · ${input.rankTitle})  `,
    `**Submitted:** ${dateISO} · **Listening-From-Afar Critiques Logged:** ${input.portfolioCount}`,
    '',
    '---',
    '',
    '## Abstract',
    input.abstract.trim() ||
      'An integrated study bridging classical contrapuntal voice leading, post-tonal pitch-class symmetries, and Neo-Riemannian Tonnetz geometry onto E9, C6, and U12 pedal steel copedents.',
    '',
    '## Chapter I · Analytical Methodology & Multi-Lens Synthesis',
    input.analyticalFocus.trim() ||
      'Combines Schenkerian Schichten prolongation, Caplin formal syntax, Barry Harris 6th-Diminished borrowing, and Neo-Riemannian PLR algebra.',
    '',
    '## Appendix · Pedal Steel Copedent Realization Plates (E9 / C6 / U12)',
    input.pedalSteelAppendix.trim() ||
      'Single-pedal A-lever R transformations, B-pedal 4–3 vocal suspensions, and continuous tone-bar Just Intonation (-14¢ M3, -31¢ 7th partial) calibrations.',
    '',
    '---',
    '_Generated inside Pedalgogue Conservatory Studio (THEO 699 Thesis Defense Portfolio)._',
    ''
  ].join('\n');
}
