// ============================================================================
// PEDALGOGUE CONSERVATORY — AURL 101 TIER 0 FOUNDATIONS ENGINE
//   1. Mehegan Rules 1–3 (Tonic-First Triad, 7th-Chord Quality Matrix, ii-V-I)
//   2. Aebersold Book-Closed Root-Finder (4-chord ear progression & root spell)
//   3. Bergonzi Blindfolded Pedal Steel Fretboard Mental Visualizer
// ============================================================================

import { NeckType } from '../types/pedalSteel';
import {
  formatSpelledPitch,
  getKeySignature,
  NATURAL_PC,
  spellMidiInKey
} from './spelledPitch';

export interface MeheganRuleDrill {
  rule: 1 | 2 | 3;
  title: string;
  instruction: string;
  keyCenter: string;
  chordQualityLabel: string;
  expectedMidis: number[];
  degreeLabels: string[];
  noteNames: string[];
  pedalSteelHint: string;
}

export interface BookClosedRootPrompt {
  id: string;
  keyCenter: string;
  progressionName: string;
  chordMidis: number[][];
  romanLabels: string[];
  expectedRoots: string[];
  correctOption: string;
  options: [string, string, string, string];
  pedalSteelHint: string;
}

export interface BlindfoldedNeckPrompt {
  id: string;
  keyCenter: string;
  neck: NeckType;
  targetDegrees: string;
  chordQuality: string;
  targetMidis: number[];
  prompt: string;
  mentalPracticeCue: string;
  revealAnswer: string;
}

function getKeyTonicMidi(keyCenter: string, octaveBase = 48): { tonicMidi: number; ks: ReturnType<typeof getKeySignature> } {
  const ks = getKeySignature(keyCenter || 'C', 'major');
  const pc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
  // Center comfortably near C3–B3 (48..59)
  const tonicMidi = octaveBase + pc;
  return { tonicMidi, ks };
}

/**
 * Builds Mehegan Vol. 1 Rules 1–3 vocal/aural drills anchored to the active tonic:
 * - Rule 1: Tonic Triad (1 - 3 - 5 - 8)
 * - Rule 2: 5 Primary 7th-Chord Permutations (Maj7, Dom7, m7, m7b5, dim7)
 * - Rule 3: ii7 -> V7 -> Imaj7 Guide-Tone Resolution Chain (7->3 continuous line)
 */
export function buildMeheganRuleDrill(
  rule: 1 | 2 | 3,
  keyCenter: string,
  seed = 0
): MeheganRuleDrill {
  const { tonicMidi, ks } = getKeyTonicMidi(keyCenter, 60);

  if (rule === 1) {
    const offsets = [0, 4, 7, 12];
    const expectedMidis = offsets.map(o => tonicMidi + o);
    return {
      rule: 1,
      title: 'Mehegan Rule 1 · Tonic Triad Centering',
      instruction: `Establish the ${keyCenter} tonic drone first. Pre-hear and sing 1 – 3 – 5 – 8 cleanly in tune without glancing at the neck.`,
      keyCenter,
      chordQualityLabel: `${keyCenter} Major Triad`,
      expectedMidis,
      degreeLabels: ['1', '3', '5', '8'],
      noteNames: expectedMidis.map(m => formatSpelledPitch(spellMidiInKey(m, ks))),
      pedalSteelHint: 'E9: Strings 5, 4, 3 open at tonic fret (or A+B down 5 frets below); listen for a pure beatless 5:4 major 3rd.'
    };
  }

  if (rule === 2) {
    const qualities = [
      { label: `${keyCenter}Maj7`, offsets: [0, 4, 7, 11], degs: ['1', '3', '5', '7'] },
      { label: `${keyCenter}7 (Dominant)`, offsets: [0, 4, 7, 10], degs: ['1', '3', '5', '♭7'] },
      { label: `${keyCenter}m7`, offsets: [0, 3, 7, 10], degs: ['1', '♭3', '5', '♭7'] },
      { label: `${keyCenter}m7♭5 (Half-Dim)`, offsets: [0, 3, 6, 10], degs: ['1', '♭3', '♭5', '♭7'] },
      { label: `${keyCenter}°7 (Full Dim)`, offsets: [0, 3, 6, 9], degs: ['1', '♭3', '♭5', '𝄫7'] }
    ];
    const chosen = qualities[((seed % qualities.length) + qualities.length) % qualities.length];
    const expectedMidis = chosen.offsets.map(o => tonicMidi + o);
    return {
      rule: 2,
      title: 'Mehegan Rule 2 · 7th-Chord Permutations on Fixed Root',
      instruction: `Keep ${keyCenter} fixed as tonic root while altering 3rd, 5th, and 7th to hear ${chosen.label}.`,
      keyCenter,
      chordQualityLabel: chosen.label,
      expectedMidis,
      degreeLabels: chosen.degs,
      noteNames: expectedMidis.map(m => formatSpelledPitch(spellMidiInKey(m, ks))),
      pedalSteelHint: 'Keep your tone bar stationary and rotate knee levers (E→Eb, E→F, B→Bb) to morph chord quality without sliding.'
    };
  }

  // Rule 3: Guide-tone 7th->3rd voice-leading thread through ii7 -> V7 -> Imaj7
  // In C: C5 (7th of Dm7) -> B4 (3rd of G7) -> F4 (7th of G7) -> E4 (3rd of Cmaj7) -> B4 (7th of Cmaj7)
  const expectedMidis = [
    tonicMidi + 12, // root octave / 7th of ii
    tonicMidi + 11, // LT = 3rd of V
    tonicMidi + 5,  // 4th = 7th of V
    tonicMidi + 4   // 3rd of I
  ];
  return {
    rule: 3,
    title: 'Mehegan Rule 3 · Guide-Tone ii7 → V7 → Imaj7 Resolution',
    instruction: `Sing the voice-led guide-tone spine in ${keyCenter}: ♭7(ii) → 3(V) then ♭7(V) → 3(I). Hear half-step gravity!`,
    keyCenter,
    chordQualityLabel: `ii7 – V7 – Imaj7 in ${keyCenter}`,
    expectedMidis,
    degreeLabels: ['♭7/ii (1̂)', '3/V (7̂)', '♭7/V (4̂)', '3/I (3̂)'],
    noteNames: expectedMidis.map(m => formatSpelledPitch(spellMidiInKey(m, ks))),
    pedalSteelHint: 'Notice how half-step resolutions require zero bar travel when toggling A/B pedals or lowering E→Eb.'
  };
}

interface RootTemplate {
  id: string;
  name: string;
  romans: [string, string, string, string];
  rootSemitones: [number, number, number, number];
  qualities: Array<number[]>;
}

const ROOT_TEMPLATES: RootTemplate[] = [
  {
    id: 'turnaround_1625',
    name: 'Classic Jazz/Country Turnaround',
    romans: ['I', 'vi', 'ii', 'V'],
    rootSemitones: [0, 9, 2, 7],
    qualities: [
      [0, 4, 7, 11],
      [0, 3, 7, 10],
      [0, 3, 7, 10],
      [0, 4, 7, 10]
    ]
  },
  {
    id: 'plagal_cycle_1473',
    name: 'Diatonic Cycle IV–vii°–iii',
    romans: ['I', 'IV', 'vii°', 'iii'],
    rootSemitones: [0, 5, 11, 4],
    qualities: [
      [0, 4, 7, 11],
      [0, 4, 7, 11],
      [0, 3, 6, 10],
      [0, 3, 7, 10]
    ]
  },
  {
    id: 'mixolydian_b741',
    name: 'Backdoor / Mixolydian Plagal',
    romans: ['I', '♭VII', 'IV', 'I'],
    rootSemitones: [0, 10, 5, 0],
    qualities: [
      [0, 4, 7, 12],
      [0, 4, 7, 10],
      [0, 4, 7, 12],
      [0, 4, 7, 12]
    ]
  },
  {
    id: 'chromatic_mediant_1b6',
    name: 'Borrowed Submediant Cadence',
    romans: ['I', '♭VI', 'iv', 'V7'],
    rootSemitones: [0, 8, 5, 7],
    qualities: [
      [0, 4, 7, 12],
      [0, 4, 7, 11],
      [0, 3, 7, 12],
      [0, 4, 7, 10]
    ]
  }
];

/**
 * Generates an Aebersold "Book-Closed Root Finder" prompt: student hears a 4-chord progression
 * and identifies the root movement & Roman sequence before seeing notation.
 */
export function generateBookClosedRootPrompt(
  keyCenter: string,
  seed = 0
): BookClosedRootPrompt {
  const { tonicMidi, ks } = getKeyTonicMidi(keyCenter, 48);
  const idx = ((seed % ROOT_TEMPLATES.length) + ROOT_TEMPLATES.length) % ROOT_TEMPLATES.length;
  const tpl = ROOT_TEMPLATES[idx];

  const expectedRoots = tpl.rootSemitones.map(st => {
    const spelled = spellMidiInKey(tonicMidi + st, ks);
    return spelled.letter + (spelled.alter === 1 ? '#' : spelled.alter === -1 ? 'b' : spelled.alter === 2 ? '##' : spelled.alter === -2 ? 'bb' : '');
  });

  const chordMidis = tpl.rootSemitones.map((st, cIdx) =>
    tpl.qualities[cIdx].map(iv => tonicMidi + st + iv)
  );

  const labelFor = (t: RootTemplate) => `${t.romans.join(' – ')} (${t.name})`;
  const correctOption = labelFor(tpl);
  const allLabels = ROOT_TEMPLATES.map(labelFor);
  const shift = (Math.abs(seed) + keyCenter.charCodeAt(0)) % allLabels.length;
  const rotated = [...allLabels.slice(shift), ...allLabels.slice(0, shift)];

  return {
    id: `${tpl.id}_${keyCenter}_${seed}`,
    keyCenter,
    progressionName: tpl.name,
    chordMidis,
    romanLabels: [...tpl.romans],
    expectedRoots,
    correctOption,
    options: [rotated[0], rotated[1], rotated[2], rotated[3]],
    pedalSteelHint: `Track the lowest bass voice (${expectedRoots.join(' → ')}) against ${keyCenter} tonic gravity before guessing upper chord extensions.`
  };
}

const NECK_BLINDFOLD_SCENARIOS: Array<{
  id: string;
  targetDegrees: string;
  chordQuality: string;
  offsets: number[];
  task: string;
  cues: Record<NeckType, { cue: string; answer: string }>;
}> = [
  {
    id: 'triad_root_vs_pedals',
    targetDegrees: '1 – 3 – 5 (Major Triad Two Ways)',
    chordQuality: 'M',
    offsets: [0, 4, 7, 12],
    task: 'Close your eyes and mentally picture the tonic Major triad in two distinct positions: no-pedals grip vs. pedals-down pocket.',
    cues: {
      e9: {
        cue: 'Picture open strings 5–4–3 vs. dropping 5 frets and engaging A+B pedals.',
        answer: 'E9: Fret matching tonic open (str 5-4-3 or 8-6-5 open) AND 5 frets lower (or +7 frets octave) with A+B pedals engaged.'
      },
      c6: {
        cue: 'Picture your top-voice C6 major triad grip (str 5-4-3) vs. pedal-5/pedal-6 extended positions.',
        answer: 'C6: Tonic fret str 6-5-3 (or 5-4-3) open C6 major triad; Pedal 5 + Pedal 6 shift minor/subdominant voice-leading smoothly.'
      },
      u12: {
        cue: 'Picture E9 upper-neck str 8-6-5 no-pedals vs. A+B down 5 frets below, plus lower C6-mode root extension on str 12–10.',
        answer: 'U12: Upper E9 pocket at tonic fret (open) & 5 frets lower (A+B), anchored by low string 10/11 bass.'
      },
      lap: {
        cue: 'Picture straight-bar tonic triad on str 5-4-3 vs. slanted-bar split inversion.',
        answer: 'Lap Steel: Straight bar across str 5-4-3 at tonic fret; forward/reverse 1-fret bar slant reveals 3rd/6th substitutions.'
      }
    }
  },
  {
    id: 'guide_tone_3_7',
    targetDegrees: '3rd & ♭7th Guide-Tone Dyad',
    chordQuality: 'dom7',
    offsets: [0, 4, 7, 10],
    task: 'Without touching the instrument, visualize exactly which two strings carry the active Dominant7 guide tones (tritone 3 & ♭7) over this tonic.',
    cues: {
      e9: {
        cue: 'Recall where the flat-7 appears via string 9 (D) or knee lever E→Eb / B→Bb.',
        answer: 'E9: At tonic fret with E→Eb knee lever (str 4+8 lowered) + str 6 (3rd with B pedal or open B) or str 9 (♭7) creates crystal-clear 3↔7 dyads.'
      },
      c6: {
        cue: 'Recall strings 5 & 4 or str 6 & 3 when engaging Pedal 5 or lowering the 6th degree.',
        answer: 'C6: Str 6 (C→B♭ on pedal/lever) paired with Str 5 (E) isolates the 3–♭7 tritone cleanly with stationary bar.'
      },
      u12: {
        cue: 'Visualize string 8 lowered (E→Eb) against string 6 or 9 for instant dominant guide tones.',
        answer: 'U12: Combine E-lowering knee lever with open string 9/6 guide-tone pairs for effortless Jazz ii–V resolution.'
      },
      lap: {
        cue: 'Picture a two-string diagonal bar slant separating 3rd and ♭7th by one fret across adjacent strings.',
        answer: 'Lap Steel: Two-string diagonal forward slant across str 4 & 5 isolates the tritone guide tones cleanly.'
      }
    }
  },
  {
    id: 'sus4_3_resolution',
    targetDegrees: '4 → 3 Suspension Anchor',
    chordQuality: 'sus4',
    offsets: [0, 5, 7, 12],
    task: 'Imagine holding the 5th and Root steady while suspending and releasing the 4th → 3rd with zero bar slide.',
    cues: {
      e9: {
        cue: 'Picture engaging the B pedal alone (raising G#→A) and slowly releasing back to open G#.',
        answer: 'E9: At no-pedals tonic fret, depress B-pedal alone (str 6 raises 3rd→4th) then release smoothly to resolve 4–3.'
      },
      c6: {
        cue: 'Picture toggling Pedal 4 (A→B) or Pedal 7 while holding strings 4–3 steady.',
        answer: 'C6: Stationary bar at tonic fret using Pedal 4 / knee lever motion resolves suspended upper 4th into the 3rd cleanly.'
      },
      u12: {
        cue: 'Picture solo B-pedal suspension on strings 6+5+4.',
        answer: 'U12: B-pedal solo actuation at tonic pocket moves 3rd→4th→3rd with stationary bar.'
      },
      lap: {
        cue: 'Picture sliding a single slanted string up 1 fret and pulling smoothly back to straight bar.',
        answer: 'Lap Steel: Reverse slant on the 3rd-voice string up 1 fret then gliding back parallel executes the 4–3 vocal suspension.'
      }
    }
  }
];

/**
 * Generates a Bergonzi "Mental Practice Away from the Horn" prompt tailored to active neck & key.
 */
export function generateBlindfoldedNeckPrompt(
  keyCenter: string,
  neck: NeckType,
  seed = 0
): BlindfoldedNeckPrompt {
  const scenario =
    NECK_BLINDFOLD_SCENARIOS[
      ((seed % NECK_BLINDFOLD_SCENARIOS.length) + NECK_BLINDFOLD_SCENARIOS.length) %
        NECK_BLINDFOLD_SCENARIOS.length
    ];
  const neckInfo = scenario.cues[neck] || scenario.cues.e9;
  const { tonicMidi } = getKeyTonicMidi(keyCenter, 60);

  return {
    id: `${scenario.id}_${neck}_${keyCenter}_${seed}`,
    keyCenter,
    neck,
    targetDegrees: scenario.targetDegrees,
    chordQuality: scenario.chordQuality,
    targetMidis: scenario.offsets.map(o => tonicMidi + o),
    prompt: `Key of ${keyCenter} (${neck.toUpperCase()}): ${scenario.task}`,
    mentalPracticeCue: neckInfo.cue,
    revealAnswer: `${keyCenter} · ${neckInfo.answer}`
  };
}
