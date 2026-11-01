import { CopedentData } from '../types/pedalSteel';

export interface LapSteelTuningSpec {
  id: string;
  name: string;
  shortLabel: string;
  category: 'lap_steel';
  group: '6_str' | '7_8_str' | '9_10_str';
  groupTitle: string;
  stringCount: 6 | 7 | 8 | 9 | 10;
  openStrings: string[]; // High-to-Low (S1 -> SN)
  artist: string;
  description: string;
  behindBarPulls?: Record<string, Record<number, number>>;
}

/**
 * Item 2: Complete 27-Tuning Historical Lap Steel, Dobro & Non-Pedal Console Steel Library
 * Strings are ordered S1 (highest/closest to player or treble) through SN (lowest bass),
 * matching standard pedal & lap steel tablature convention across Pedalgogue.
 */
export const PG_LAP_STEEL_TUNINGS: Record<string, LapSteelTuningSpec> = {
  // ============================================================================
  // GROUP 1 — 6-STRING LAP STEEL & DOBRO
  // ============================================================================
  lap_6_c6_std: {
    id: 'lap_6_c6_std',
    name: '6-String Standard C6th (CEGACE)',
    shortLabel: '6-Str C6th',
    category: 'lap_steel',
    group: '6_str',
    groupTitle: '6-String Lap Steel & Dobro',
    stringCount: 6,
    openStrings: ['E4', 'C4', 'A3', 'G3', 'E3', 'C3'],
    artist: 'Jerry Byrd / Western Swing & Hawaiian Standard',
    description: 'Universal 6-string C6th lap steel tuning (High-to-Low: E4 C4 A3 G3 E3 C3).',
    behindBarPulls: {
      'Pull S2 (C→C#)': { 1: 1 },
      'Pull S3 (A→Bb)': { 2: 1 },
      'Pull S5 (E→F)': { 4: 1 }
    }
  },
  lap_6_dobro_g: {
    id: 'lap_6_dobro_g',
    name: '6-String Dobro / Bluegrass Open G (GBDGBD)',
    shortLabel: '6-Str Dobro G',
    category: 'lap_steel',
    group: '6_str',
    groupTitle: '6-String Lap Steel & Dobro',
    stringCount: 6,
    openStrings: ['D4', 'B3', 'G3', 'D3', 'B2', 'G2'],
    artist: 'Josh Graves / Jerry Douglas (High-Bass Open G)',
    description: 'Standard Bluegrass Resonator / Dobro tuning (High-to-Low: D4 B3 G3 D3 B2 G2).',
    behindBarPulls: {
      'Pull S2 (B→C)': { 1: 1 },
      'Pull S3 (G→G#)': { 2: 1 }
    }
  },
  lap_6_open_d: {
    id: 'lap_6_open_d',
    name: '6-String Blues / Folk Open D (DADF#AD)',
    shortLabel: '6-Str Open D',
    category: 'lap_steel',
    group: '6_str',
    groupTitle: '6-String Lap Steel & Dobro',
    stringCount: 6,
    openStrings: ['D4', 'A3', 'F#3', 'D3', 'A2', 'D2'],
    artist: 'Blind Willie Johnson / Elmore James / Jerry Douglas',
    description: 'Deep, resonant Open D major triad tuning (High-to-Low: D4 A3 F#3 D3 A2 D2).',
    behindBarPulls: {
      'Pull S3 (F#→G)': { 2: 1 },
      'Pull S2 (A→B)': { 1: 2 }
    }
  },
  lap_6_open_e: {
    id: 'lap_6_open_e',
    name: '6-String Rock / Allman Slide Open E (EBEG#BE)',
    shortLabel: '6-Str Open E',
    category: 'lap_steel',
    group: '6_str',
    groupTitle: '6-String Lap Steel & Dobro',
    stringCount: 6,
    openStrings: ['E4', 'B3', 'G#3', 'E3', 'B2', 'E2'],
    artist: 'Duane Allman / Derek Trucks / David Lindley',
    description: 'High-tension Open E major slide & lap steel tuning (High-to-Low: E4 B3 G#3 E3 B2 E2).',
    behindBarPulls: {
      'Pull S3 (G#→A)': { 2: 1 },
      'Pull S2 (B→C#)': { 1: 2 }
    }
  },
  lap_6_c6_a7: {
    id: 'lap_6_c6_a7',
    name: '6-String C6 / A7 Hybrid (E A C# G C E)',
    shortLabel: '6-Str C6/A7',
    category: 'lap_steel',
    group: '6_str',
    groupTitle: '6-String Lap Steel & Dobro',
    stringCount: 6,
    openStrings: ['E4', 'C4', 'G3', 'C#3', 'A2', 'E2'],
    artist: 'Hawaiian & Swing C6/A7 Dual-Pocket Tuning',
    description: 'Top 3 strings give C Major; bottom 4 strings give an A7 dominant chord without slanting.'
  },
  lap_6_a6_vance: {
    id: 'lap_6_a6_vance',
    name: '6-String A6th Western Swing (C# F# A C# E F#)',
    shortLabel: '6-Str A6th',
    category: 'lap_steel',
    group: '6_str',
    groupTitle: '6-String Lap Steel & Dobro',
    stringCount: 6,
    openStrings: ['F#4', 'E4', 'C#4', 'A3', 'F#3', 'C#3'],
    artist: 'Vance Terry / Billy Bowman',
    description: 'Classic A6th Western Swing tuning with F#4 on top for tight close-voiced sixth chords.'
  },
  lap_6_sol_csm: {
    id: 'lap_6_sol_csm',
    name: '6-String Sol Hoʻopiʻi C# Minor (E B E G# C# E)',
    shortLabel: '6-Str Sol C#m',
    category: 'lap_steel',
    group: '6_str',
    groupTitle: '6-String Lap Steel & Dobro',
    stringCount: 6,
    openStrings: ['E4', 'C#4', 'G#3', 'E3', 'B2', 'E2'],
    artist: 'Sol Hoʻopiʻi (1920s–30s Hawaiian Master)',
    description: 'Iconic 1920s Hawaiian C#m7 / E6 tuning used by Sol Hoʻopiʻi on classic Columbia sides.'
  },
  lap_6_sol_fsm9: {
    id: 'lap_6_sol_fsm9',
    name: '6-String Sol Hoʻopiʻi F#m9 / A6 (B F# C# F# A C#)',
    shortLabel: '6-Str Sol F#m9',
    category: 'lap_steel',
    group: '6_str',
    groupTitle: '6-String Lap Steel & Dobro',
    stringCount: 6,
    openStrings: ['C#4', 'A3', 'F#3', 'C#3', 'F#2', 'B1'],
    artist: 'Sol Hoʻopiʻi (Late 1930s Hawaiian Swing)',
    description: 'Lush F#m9 / Bm9 / A6 Hawaiian tuning with deep B1 bass root.'
  },
  lap_6_leavitt_c9: {
    id: 'lap_6_leavitt_c9',
    name: '6-String Bill Leavitt Berklee C9 / C# (Bb G# D Bb G C#)',
    shortLabel: '6-Str Leavitt C9',
    category: 'lap_steel',
    group: '6_str',
    groupTitle: '6-String Lap Steel & Dobro',
    stringCount: 6,
    openStrings: ['C#4', 'G3', 'Bb3', 'D3', 'G#2', 'Bb2'],
    artist: 'Bill Leavitt (Berklee Contemporary Lap Steel)',
    description: 'Modern jazz/studio 6-string tuning yielding straight-bar Maj7, m7, 9th, and altered voicings.'
  },

  // ============================================================================
  // GROUP 2 — 7 & 8-STRING SWING, JAZZ & HAWAIIAN
  // ============================================================================
  lap_7_byrd_c6: {
    id: 'lap_7_byrd_c6',
    name: '7-String Jerry Byrd C6th (A C E G A C E)',
    shortLabel: '7-Str Byrd C6',
    category: 'lap_steel',
    group: '7_8_str',
    groupTitle: '7 & 8-String Swing, Jazz & Hawaiian',
    stringCount: 7,
    openStrings: ['E4', 'C4', 'A3', 'G3', 'E3', 'C3', 'A2'],
    artist: 'Jerry Byrd ("Master of Touch & Tone")',
    description: 'Standard 6-string C6th plus low A2 on String 7 for instant root-position Am7 and low F6 slants.'
  },
  lap_7_byrd_diatonic: {
    id: 'lap_7_byrd_diatonic',
    name: '7-String Jerry Byrd C Diatonic (E F G A B C D)',
    shortLabel: '7-Str C Diatonic',
    category: 'lap_steel',
    group: '7_8_str',
    groupTitle: '7 & 8-String Swing, Jazz & Hawaiian',
    stringCount: 7,
    openStrings: ['D4', 'C4', 'B3', 'A3', 'G3', 'F3', 'E3'],
    artist: 'Jerry Byrd / Dick McIntire',
    description: 'Stepwise C Major scale across all 7 strings—enables 3rds, 4ths, and 7th chords via string skips.'
  },
  lap_7_lindley_g: {
    id: 'lap_7_lindley_g',
    name: '7-String David Lindley Open G (G B D G B D G)',
    shortLabel: '7-Str Lindley G',
    category: 'lap_steel',
    group: '7_8_str',
    groupTitle: '7 & 8-String Swing, Jazz & Hawaiian',
    stringCount: 7,
    openStrings: ['G4', 'D4', 'B3', 'G3', 'D3', 'B2', 'G2'],
    artist: 'David Lindley (Weissenborn & Lap Steel)',
    description: 'Extended 7-string Open G tuning topped with a soaring high G4 melody string.'
  },
  lap_7_koefer_cm6: {
    id: 'lap_7_koefer_cm6',
    name: '7-String Bobby Koefer Cm6 (G C Eb G A C E)',
    shortLabel: '7-Str Koefer Cm6',
    category: 'lap_steel',
    group: '7_8_str',
    groupTitle: '7 & 8-String Swing, Jazz & Hawaiian',
    stringCount: 7,
    openStrings: ['E4', 'C4', 'A3', 'G3', 'Eb3', 'C3', 'G2'],
    artist: 'Bobby Koefer (Bob Wills & His Texas Playboys)',
    description: 'Combines a C Major 6th top with a Cm6 / F9 lower pocket for authentic Western Swing.'
  },
  lap_8_murphey_c6: {
    id: 'lap_8_murphey_c6',
    name: '8-String Joaquin Murphey C6/A7 (F A C E G A C E)',
    shortLabel: '8-Str Murphey C6',
    category: 'lap_steel',
    group: '7_8_str',
    groupTitle: '7 & 8-String Swing, Jazz & Hawaiian',
    stringCount: 8,
    openStrings: ['E4', 'C4', 'A3', 'G3', 'E3', 'C3', 'A2', 'F2'],
    artist: 'Joaquin Murphey (Spade Cooley Orchestra)',
    description: 'The legendary High-E C6th / Fmaj7 8-string tuning used for bebop-infused Western Swing solos.'
  },
  lap_8_byrd_c6_a7: {
    id: 'lap_8_byrd_c6_a7',
    name: '8-String Jerry Byrd C6/A7 (C# E A C E G A C)',
    shortLabel: '8-Str Byrd C6/A7',
    category: 'lap_steel',
    group: '7_8_str',
    groupTitle: '7 & 8-String Swing, Jazz & Hawaiian',
    stringCount: 8,
    openStrings: ['C4', 'A3', 'G3', 'E3', 'C3', 'A2', 'E2', 'C#2'],
    artist: 'Jerry Byrd (8-String Rickenbacker & Fender Setup)',
    description: 'Places C6th on strings 1–6 and a rich A Major / A7th pocket on the lower strings.'
  },
  lap_8_remington_a6: {
    id: 'lap_8_remington_a6',
    name: '8-String Herb Remington / Cindy Cashdollar A6th (D F# A C# E F# A C#)',
    shortLabel: '8-Str A6th Swing',
    category: 'lap_steel',
    group: '7_8_str',
    groupTitle: '7 & 8-String Swing, Jazz & Hawaiian',
    stringCount: 8,
    openStrings: ['C#4', 'A3', 'F#3', 'E3', 'C#3', 'A2', 'F#2', 'D2'],
    artist: 'Herb Remington / Cindy Cashdollar',
    description: 'Texas Playboys standard 8-string A6th with a low D2 on String 8 (IVmaj7 & ii9 in the bass).'
  },
  lap_8_boggs_e13: {
    id: 'lap_8_boggs_e13',
    name: '8-String Noel Boggs E13th (E G# B D F# G# C# E)',
    shortLabel: '8-Str Boggs E13',
    category: 'lap_steel',
    group: '7_8_str',
    groupTitle: '7 & 8-String Swing, Jazz & Hawaiian',
    stringCount: 8,
    openStrings: ['E4', 'C#4', 'G#3', 'F#3', 'D3', 'B2', 'G#2', 'E2'],
    artist: 'Noel Boggs (Bob Wills & Spade Cooley)',
    description: 'Stacks E9, E6, and E13 in one straight bar for Lush Big-Band 4-note and 6-note block chords.'
  },
  lap_8_mcauliffe_e13: {
    id: 'lap_8_mcauliffe_e13',
    name: '8-String Leon McAuliffe E13th ("Take It Away Leon")',
    shortLabel: '8-Str Leon E13',
    category: 'lap_steel',
    group: '7_8_str',
    groupTitle: '7 & 8-String Swing, Jazz & Hawaiian',
    stringCount: 8,
    openStrings: ['E4', 'C#4', 'B3', 'G#3', 'F#3', 'D3', 'G#2', 'E2'],
    artist: 'Leon McAuliffe ("Steel Guitar Rag")',
    description: 'Keeps B3 between C#4 and G#3 for full E6th on the top 4 strings and E9/E13 on the bottom.'
  },
  lap_8_byrd_b11: {
    id: 'lap_8_byrd_b11',
    name: '8-String Jerry Byrd / Jules Ah See B11th',
    shortLabel: '8-Str B11th',
    category: 'lap_steel',
    group: '7_8_str',
    groupTitle: '7 & 8-String Swing, Jazz & Hawaiian',
    stringCount: 8,
    openStrings: ['E4', 'C#4', 'A3', 'F#3', 'D#3', 'C#3', 'A2', 'B1'],
    artist: 'Jules Ah See / Jerry Byrd / Barney Isaacs',
    description: 'Famous Hawaiian B11th ("Sand" / "Hawaiian Wedding Song"): A6 on top over B9/B11 in the bass.'
  },
  lap_8_murphey_d9: {
    id: 'lap_8_murphey_d9',
    name: '8-String Joaquin Murphey D9th (F# A C E F# A C E)',
    shortLabel: '8-Str Murphey D9',
    category: 'lap_steel',
    group: '7_8_str',
    groupTitle: '7 & 8-String Swing, Jazz & Hawaiian',
    stringCount: 8,
    openStrings: ['E4', 'C4', 'A3', 'F#3', 'E3', 'C3', 'A2', 'F#2'],
    artist: 'Joaquin Murphey (Double-Neck Companion to C6th)',
    description: 'Symmetrical two-octave rootless D9 (Am6) tuning for lightning-fast diminished & dominant runs.'
  },
  lap_8_helms_e13: {
    id: 'lap_8_helms_e13',
    name: '8-String Don Helms / Speedy West E13th',
    shortLabel: '8-Str Helms E13',
    category: 'lap_steel',
    group: '7_8_str',
    groupTitle: '7 & 8-String Swing, Jazz & Hawaiian',
    stringCount: 8,
    openStrings: ['E4', 'B3', 'G#3', 'F#3', 'D3', 'B2', 'G#2', 'E2'],
    artist: 'Don Helms (Hank Williams Drifting Cowboys) / Speedy West',
    description: 'Classic Honky-Tonk 8-string E7/E9 tuning heard on Hank Williams hits ("Cold, Cold Heart").'
  },
  lap_8_junior_c13: {
    id: 'lap_8_junior_c13',
    name: '8-String Junior Brown Guit-Steel C13th',
    shortLabel: '8-Str Junior C13',
    category: 'lap_steel',
    group: '7_8_str',
    groupTitle: '7 & 8-String Swing, Jazz & Hawaiian',
    stringCount: 8,
    openStrings: ['G4', 'E4', 'C4', 'A3', 'G3', 'E3', 'C3', 'Bb2'],
    artist: 'Junior Brown (Guit-Steel High-G C6/C13)',
    description: 'High G4 melody string on top of C6th with a low Bb2 dominant 7th on String 8.'
  },
  lap_8_roberts_c6: {
    id: 'lap_8_roberts_c6',
    name: '8-String Kayton Roberts C6th w/ Low A & High G',
    shortLabel: '8-Str Kayton C6',
    category: 'lap_steel',
    group: '7_8_str',
    groupTitle: '7 & 8-String Swing, Jazz & Hawaiian',
    stringCount: 8,
    openStrings: ['G4', 'E4', 'C4', 'A3', 'G3', 'E3', 'C3', 'A2'],
    artist: 'Kayton Roberts (Hank Snow’s Rainbow Ranch Boys)',
    description: 'High-G C6th 8-string console tuning used for classic Nashville non-pedal behind-the-bar pulls.'
  },

  // ============================================================================
  // GROUP 3 — 9 & 10-STRING CONSOLE NON-PEDAL
  // ============================================================================
  lap_9_swing_c13: {
    id: 'lap_9_swing_c13',
    name: '9-String Western Swing C13th (Bb D F A C E G A C)',
    shortLabel: '9-Str Swing C13',
    category: 'lap_steel',
    group: '9_10_str',
    groupTitle: '9 & 10-String Console Non-Pedal',
    stringCount: 9,
    openStrings: ['E4', 'C4', 'A3', 'G3', 'E3', 'C3', 'Bb2', 'G2', 'C2'],
    artist: '1950s Big-Band Console Steel C13th',
    description: '9-string non-pedal console tuning combining upper C6th with lower C7/C9/C13 horn voicings.'
  },
  lap_9_hawaiian_e13: {
    id: 'lap_9_hawaiian_e13',
    name: '9-String Hawaiian Console E13th (E G# B D F# G# B C# E)',
    shortLabel: '9-Str Console E13',
    category: 'lap_steel',
    group: '9_10_str',
    groupTitle: '9 & 10-String Console Non-Pedal',
    stringCount: 9,
    openStrings: ['E4', 'C#4', 'B3', 'G#3', 'F#3', 'D3', 'B2', 'G#2', 'E2'],
    artist: 'Hawaiian & Mainland Console Steel Standard',
    description: 'Full 9-string E13th combining E6th on strings 1–4 and E9th/E7th on strings 4–9.'
  },
  lap_10_robinson_c6: {
    id: 'lap_10_robinson_c6',
    name: '10-String Non-Pedal C6th (Billy Robinson / Console C6)',
    shortLabel: '10-Str Console C6',
    category: 'lap_steel',
    group: '9_10_str',
    groupTitle: '9 & 10-String Console Non-Pedal',
    stringCount: 10,
    openStrings: ['G4', 'E4', 'C4', 'A3', 'G3', 'E3', 'C3', 'A2', 'F2', 'C2'],
    artist: 'Billy Robinson / Buddy Emmons (Non-Pedal C6th Neck)',
    description: 'Full 10-string C6th console tuning without pedals—ideal for bar slants and behind-the-bar pulls.',
    behindBarPulls: {
      'Pull S3 (C→C#)': { 2: 1 },
      'Pull S4 (A→Bb)': { 3: 1 },
      'Pull S6 (E→F)': { 5: 1 }
    }
  },
  lap_10_morrell_e13: {
    id: 'lap_10_morrell_e13',
    name: '10-String Tom Morrell Non-Pedal E13th',
    shortLabel: '10-Str Morrell E13',
    category: 'lap_steel',
    group: '9_10_str',
    groupTitle: '9 & 10-String Console Non-Pedal',
    stringCount: 10,
    openStrings: ['G#4', 'E4', 'C#4', 'B3', 'G#3', 'F#3', 'D3', 'B2', 'G#2', 'E2'],
    artist: 'Tom Morrell & The Time Warp Tophands',
    description: '10-string Texas Swing E13th non-pedal tuning with a high G#4 bell string on String 1.'
  },
  lap_10_alkire_eharp: {
    id: 'lap_10_alkire_eharp',
    name: '10-String Eddie Alkire "Eharp" Diatonic/Chromatic',
    shortLabel: '10-Str Alkire Eharp',
    category: 'lap_steel',
    group: '9_10_str',
    groupTitle: '9 & 10-String Console Non-Pedal',
    stringCount: 10,
    openStrings: ['G#4', 'F#4', 'E4', 'Eb4', 'C#4', 'B3', 'A3', 'G3', 'F3', 'B2'],
    artist: 'Eddie Alkire (1940s–50s 10-String Eharp System)',
    description: 'Virtuosic 10-string whole-tone/chromatic hybrid tuning designed for 4-voice jazz harmony without pedals.'
  }
};

export const PG_LAP_STEEL_TUNING_LIST: LapSteelTuningSpec[] = Object.values(PG_LAP_STEEL_TUNINGS);

export function isLapSteelKey(key: string | null | undefined): boolean {
  if (!key) return false;
  return key.startsWith('lap_') || Boolean(PG_LAP_STEEL_TUNINGS[key]);
}

export function buildCopedentFromLapTuning(
  tuning: LapSteelTuningSpec,
  activeSlantMode: 'straight' | 'forward_1' | 'forward_2' | 'reverse_1' | 'reverse_2' | 'pull_1' = 'straight',
  customOpenStrings?: string[]
): CopedentData {
  const openStrings =
    customOpenStrings && customOpenStrings.length === tuning.stringCount
      ? [...customOpenStrings]
      : [...tuning.openStrings];

  const numStrings = openStrings.length;
  const mechanisms: Record<string, number[]> = {};

  if (tuning.behindBarPulls) {
    Object.entries(tuning.behindBarPulls).forEach(([label, map]) => {
      const arr = new Array(numStrings).fill(0);
      Object.entries(map).forEach(([sIdxStr, delta]) => {
        const sIdx = Number(sIdxStr);
        if (sIdx >= 0 && sIdx < numStrings) arr[sIdx] = delta;
      });
      mechanisms[label] = arr;
    });
  } else {
    const pullS2 = new Array(numStrings).fill(0);
    if (numStrings > 1) pullS2[1] = 1;
    mechanisms['Pull S2 (+1)'] = pullS2;

    const pullS3 = new Array(numStrings).fill(0);
    if (numStrings > 2) pullS3[2] = 1;
    mechanisms['Pull S3 (+1)'] = pullS3;
  }

  return {
    openStrings,
    mechanisms,
    splits: []
  };
}

/**
 * Item 1: Safe BMP / Inline-SVG Icon Labels (Zero Astral-Plane Tofu `▯` Characters)
 * Replaces U+1D11E (𝄞), U+1D122 (𝄢), U+1F5D6 (🗖), U+1F5D7 (🗗) with universally supported
 * BMP symbols and crisp SVG descriptors.
 */
export const SAFE_UI_LABELS = {
  staffPlusTab: '♩+⌗ Staff + Tab',
  tabOnly: '⌗ Tab Only',
  staffOnly: '♩ Staff Only',
  asciiRaw: '≡ Raw',
  standModeEnter: '⛶ Stand Mode',
  standModeExit: '✕ Exit Stand Mode (Esc)'
} as const;
