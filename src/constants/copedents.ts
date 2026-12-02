import { CopedentData, CopedentPreset, ExclusivityRules } from '../types/pedalSteel';
import {
  PG_LAP_STEEL_TUNINGS,
  PG_LAP_STEEL_TUNING_LIST,
  buildCopedentFromLapTuning
} from './lapSteelTunings';

export const DEFAULT_C6_COPEDENT: CopedentData = {
  openStrings: ['D4', 'E4', 'C4', 'A3', 'G3', 'E3', 'C3', 'A2', 'F2', 'C2'],
  mechanisms: {
    'P5':  [0, 0, 0, 0, -1, 0, 0, 0, 1, 2],
    'P6':  [0, 1, 0, 0, 0, -1, 0, 0, 0, 0],
    'P7':  [0, 0, 2, 2, 0, 0, 0, 0, 0, 0],
    'P8':  [0, 0, 0, 0, 0, 0, 1, 0, -1, -3],
    'RKL': [0, 0, 0, 1, 0, 0, 0, 0, 0, 0],
    'RKR': [0, 0, -1, 0, 0, 0, 0, 0, 0, 0]
  },
  splits: []
};

export const DEFAULT_E9_COPEDENT: CopedentData = {
  openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'D3', 'B2'],
  mechanisms: {
    'A':        [0, 0, 0, 0, 2, 0, 0, 0, 0, 2],
    'B':        [0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
    'C':        [0, 0, 0, 2, 2, 0, 0, 0, 0, 0],
    'LKL':      [0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
    'LKV':      [0, 0, 0, 0, -1, 0, 0, 0, 0, 0],
    'LKR':      [0, 0, 0, -1, 0, 0, 0, -1, 0, 0],
    'RKL':      [2, 1, 0, 0, 0, -2, 0, 0, 0, 0],
    'RKR_Half': [0, -1, 0, 0, 0, 0, 0, 0, 0, 0],
    'RKR_Full': [0, -2, 0, 0, 0, 0, 0, 0, -1, 0]
  },
  splits: [{ stringIndex: 5, mech1: 'B', mech2: 'RKL' }]
};

export const DEFAULT_E9_4PEDAL_COPEDENT: CopedentData = {
  openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'D3', 'B2'],
  mechanisms: {
    ...DEFAULT_E9_COPEDENT.mechanisms,
    'A':        [0, 0, 0, 0, 2, 0, 0, 0, 0, 2],
    'B':        [0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
    'C':        [0, 0, 0, 2, 2, 0, 0, 0, 0, 0],
    'D':        [0, 0, 0, 0, -2, -2, 0, 0, 0, -2]
  },
  splits: [{ stringIndex: 5, mech1: 'B', mech2: 'RKL' }]
};

export const DEFAULT_U12_COPEDENT: CopedentData = {
  openStrings: [
    'F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3',
    'F#3', 'E3',  'B2',  'G#2', 'E2', 'B1'
  ],
  mechanisms: {
    'A':        [ 0,  0,  0,  0,  2,  0,  0,  0,  2,  0,  0,  0],
    'B':        [ 0,  0,  1,  0,  0,  1,  0,  0,  0,  1,  0,  0],
    'C':        [ 0,  0,  0,  2,  2,  0,  0,  0,  0,  0,  0,  0],
    'P4':       [ 0,  0,  0,  0,  0,  0,  0,  0,  1,  0, -1, -3],
    'P5':       [ 0,  0,  0,  0,  0,  0, -1,  0,  0,  0,  1,  2],
    'P6':       [ 0,  0,  0,  1,  0,  0,  0, -2,  0,  0,  0,  0],
    'P7':       [ 0,  0,  0,  0,  2,  2,  0,  0,  0,  0,  0,  0],
    'LKL':      [ 0,  0,  0,  1,  0,  0,  0,  1,  0,  0,  0,  0],
    'LKV':      [ 0,  0,  0,  0, -1,  0,  0,  0, -1,  0,  0,  0],
    'LKR':      [ 0,  0,  0, -1,  0,  0,  0, -1,  0,  0,  0,  0],
    'RKL':      [ 1,  0,  0,  0,  0, -2,  1,  0,  0,  0,  0,  0],
    'RKR_Half': [ 0, -1,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0],
    'RKR_Full': [ 0, -2,  0,  0,  0,  0,  0,  0,  3,  0,  0,  0]
  },
  splits: [
    { stringIndex: 3, mech1: 'P6', mech2: 'LKR', semitones: 0, returnToNeutral: true },
    { stringIndex: 5, mech1: 'B',  mech2: 'RKL', semitones: -1 }
  ]
};

export const DEFAULT_LAP_COPEDENT: CopedentData = buildCopedentFromLapTuning(
  PG_LAP_STEEL_TUNINGS.lap_6_c6_std
);

export const C6_EXCLUSIVITY: ExclusivityRules = {
  'RKL': ['RKR'],
  'RKR': ['RKL']
};

export const E9_EXCLUSIVITY: ExclusivityRules = {
  'RKL': ['RKR_Half', 'RKR_Full'],
  'RKR_Half': ['RKL', 'RKR_Full'],
  'RKR_Full': ['RKL', 'RKR_Half'],
  'LKL': ['LKR'],
  'LKR': ['LKL']
};

export const U12_EXCLUSIVITY: ExclusivityRules = {
  'LKL': ['LKR'],
  'LKR': ['LKL'],
  'RKL': ['RKR_Half', 'RKR_Full', 'RKR'],
  'RKR': ['RKL'],
  'RKR_Half': ['RKL', 'RKR_Full'],
  'RKR_Full': ['RKL', 'RKR_Half']
};

export const LAP_EXCLUSIVITY: ExclusivityRules = {};

const LAP_PRESET_ENTRIES: Record<string, CopedentPreset> = Object.fromEntries(
  PG_LAP_STEEL_TUNING_LIST.map(t => [
    t.id,
    {
      neck: 'lap' as const,
      label: `${t.name} — ${t.artist} (${t.openStrings.join('·')})`,
      data: buildCopedentFromLapTuning(t)
    }
  ])
);

export const COPEDENT_PRESETS: Record<string, CopedentPreset> = {
  // ============================================================================
  // E9th COPEDENTS (The Pedal Steel Pages Index + Classic Artist Setups)
  // ============================================================================
  e9_default: {
    neck: 'e9',
    label: 'Studio Default — E9th (3P / 5K)',
    data: DEFAULT_E9_COPEDENT
  },
  e9_4pedal_d: {
    neck: 'e9',
    label: 'Extended E9th — 4P / 5K (+ D Pedal)',
    data: DEFAULT_E9_4PEDAL_COPEDENT
  },
  e9_shilling: {
    neck: 'e9',
    label: 'Bob Shilling — E9th (3P / 4K)',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'D3', 'B2'],
      mechanisms: {
        'P1': [0, 0, 0, 0, 2, 0, 0, 0, 0, 2],
        'P2': [0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
        'P3': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0],
        'LKL': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'LKR': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0],
        'RKL': [1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        'RKR': [0, -2, 0, 0, 0, 0, 0, 0, -1, 0]
      },
      splits: [
        { string: 2, mechanism: 'RKR', type: 'halfStop', semitones: -1 }
      ]
    }
  },
  e9_emmons: {
    neck: 'e9',
    label: 'Buddy Emmons — E9th (Push-Pull Tempered Chart)',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'D3', 'B2'],
      mechanisms: {
        'P1': [0, 0, 0, 0, 2, 0, 0, 0, 0, 2],
        'P2': [0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
        'P3': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0],
        'LKL': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'LKV': [0, 0, 0, 0, -1, 0, 0, 0, 0, -1],
        'LKR': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0],
        'RKL': [0, 0, 0, 0, 0, -2, 0, 0, 0, 0],
        'RKR': [0, -2, 0, 0, 0, 0, 0, 0, -1, 0]
      },
      splits: [
        { string: 2, mechanism: 'RKR', type: 'halfStop', semitones: -1 }
      ]
    }
  },
  e9_day: {
    neck: 'e9',
    label: 'Jimmy Day — E9th (Reversed C/B/A Pedals)',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'D3', 'B2'],
      mechanisms: {
        'P1': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0],
        'P2': [0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
        'P3': [0, 0, 0, 0, 2, 0, 0, 0, 0, 2],
        'LKL': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'LKR': [1, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        'RKR': [-1, -2, 0, 0, 0, 0, 0, -1, 0, 0]
      },
      splits: [
        { string: 2, mechanism: 'RKR', type: 'halfStop', semitones: -1 }
      ]
    }
  },
  e9_franklin: {
    neck: 'e9',
    label: 'Paul Franklin — E9th (Modern Session 4-Pedal)',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'D3', 'B2'],
      mechanisms: {
        'P1': [0, 0, 0, 0, 2, 0, 0, 0, 0, 2],
        'P2': [0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
        'P3': [0, 0, 0, 2, 2, 0, 0, 2, 0, 0],
        'P4': [0, 0, 0, 0, -2, -2, 0, 0, 0, -2],
        'LKL': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'LKV': [0, 0, 0, 0, 0, 3, 0, 0, 0, 0],
        'LKR': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0],
        'RKL': [0, -2, 0, 0, 0, 0, 0, 0, -1, 0],
        'RKR': [2, 1, 0, 0, 0, 0, 2, 0, 0, 0]
      },
      splits: [
        { string: 2, mechanism: 'RKL', type: 'halfStop', semitones: -1 },
        { string: 1, mechanism: 'RKR', type: 'halfStop', semitones: 1 },
        { string: 7, mechanism: 'RKR', type: 'halfStop', semitones: 1 }
      ]
    }
  },
  e9_white: {
    neck: 'e9',
    label: 'Tommy White — E9th (Split Franklin Change)',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'D3', 'B2'],
      mechanisms: {
        'P1': [0, 0, 0, 0, 2, 0, 0, 0, 0, 2],
        'P2': [0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
        'P3': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0],
        'LKL': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'LKV': [0, 0, 0, 0, 0, -2, 0, 0, 0, 0],
        'LKR': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0],
        'RKL': [0, 0, 0, 0, -2, 0, 0, 0, 0, -2],
        'RKR': [0, -2, 0, 0, 0, 0, 1, 0, -1, 0]
      },
      splits: [
        { string: 6, mechanisms: ['P2', 'LKV'], semitones: -1 },
        { string: 5, mechanism: 'RKL', type: 'halfStop', semitones: -1 },
        { string: 10, mechanism: 'RKL', type: 'halfStop', semitones: -1 },
        { string: 2, mechanism: 'RKR', type: 'halfStop', semitones: -1 }
      ]
    }
  },
  e9_green: {
    neck: 'e9',
    label: 'Lloyd Green — E9th (Winnie Winston 1975 Chart)',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'D3', 'B2'],
      mechanisms: {
        'LKL': [1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        'P1': [0, 0, 0, 0, 2, 0, 0, 0, 0, 2],
        'P2': [0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
        'P3': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0],
        'LKR': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'RKL': [0, -2, 0, 0, 0, 0, 0, 0, 0, 0],
        'RKR': [0, 0, 0, 0, 0, 0, 0, -1, 0, 0]
      },
      splits: [
        { string: 2, mechanism: 'RKL', type: 'halfStop', semitones: -1 }
      ]
    }
  },
  e9_hughey: {
    neck: 'e9',
    label: 'John Hughey — E9th (C/B/A + Dedicated LKL2)',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'D3', 'B2'],
      mechanisms: {
        'P1': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0],
        'P2': [0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
        'P3': [0, 0, 0, 0, 2, 0, 0, 0, 0, 2],
        'LKL': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0],
        'LKL2': [0, -2, 0, 0, 0, 0, 0, 0, 0, 0],
        'LKV': [0, 0, 0, 0, -1, 0, 0, 0, 0, -1],
        'LKR': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'RKL': [2, 1, 0, 0, 0, -2, 0, 0, 0, 0],
        'RKR': [0, -1, 0, 0, 0, 0, 0, 0, -1, 0]
      },
      splits: []
    }
  },
  e9_lee: {
    neck: 'e9',
    label: 'Bobby Lee — E9th (ETS-5p5k / Carter D-10)',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'D3', 'B2'],
      mechanisms: {
        'P1': [0, 0, 0, 0, 2, 0, 0, 0, 0, 2],
        'P2': [0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
        'P3': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0],
        'P4': [0, -2, 0, 0, 0, 0, 0, 0, 0, 0],
        'LKL': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'LKV': [0, 0, 0, 0, -2, 0, 0, 0, 0, -2],
        'LKR': [0, 0, 0, 0, 0, -2, 0, 0, 0, 0],
        'RKL': [1, 0, 0, -1, 0, 0, 0, -1, 0, 0],
        'RKR': [0, -1, 0, 0, 0, 0, 1, 0, -1, 0]
      },
      splits: [
        { string: 6, mechanisms: ['P2', 'LKR'], semitones: -1 },
        { string: 5, mechanisms: ['P1', 'LKV'], semitones: 1 },
        { string: 5, mechanisms: ['P3', 'LKV'], semitones: 1 }
      ]
    }
  },
  e9_fried: {
    neck: 'e9',
    label: 'Mike Fried — E9th (Open E9th Baseline)',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'D3', 'B2'],
      mechanisms: {},
      splits: []
    }
  },
  e9_gleason: {
    neck: 'e9',
    label: 'Jerry Gleason — E9th (Carter D-10 Standard)',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'D3', 'B2'],
      mechanisms: {
        'P1': [0, 0, 0, 0, 2, 0, 0, 0, 0, 2],
        'P2': [0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
        'P3': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0],
        'LKL': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'LKR': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0],
        'RKL': [1, 0, 0, 0, 0, -2, 0, 0, 0, 0],
        'RKR': [0, -2, 0, 0, 0, 0, 0, 0, -1, 0]
      },
      splits: [
        { string: 2, mechanism: 'RKR', type: 'halfStop', semitones: -1 }
      ]
    }
  },
  e9_newman: {
    neck: 'e9',
    label: 'Jeff Newman — E9th (Pedagogical A/B/C + D/E/F/G/X)',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'D3', 'B2'],
      mechanisms: {
        'A': [0, 0, 0, 0, 2, 0, 0, 0, 0, 2],
        'B': [0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
        'C': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0],
        'D': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0],
        'E': [0, -2, 0, 0, 0, 0, 0, 0, 0, 0],
        'F': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'G': [1, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        'X': [0, 0, 0, 0, -1, 0, 0, 0, 0, -1]
      },
      splits: [
        { string: 2, mechanism: 'E', type: 'halfStop', semitones: -1 }
      ]
    }
  },
  e9_jansen: {
    neck: 'e9',
    label: 'Johan Jansen — E9th (Derby D-10)',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'D3', 'B2'],
      mechanisms: {
        'LKL': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'LKUP': [0, 0, 0, 0, -1, 0, 0, 0, 0, -1],
        'LKR': [1, 0, 0, 0, 0, 0, 1, 0, 0, 0],
        'A': [0, 0, 0, 0, 2, 0, 0, 0, 0, 2],
        'B': [0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
        'C': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0],
        'RKL': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0],
        'RKR': [0, -2, 0, 0, 0, 0, 0, 0, -1, 0]
      },
      splits: [
        { string: 2, mechanism: 'RKR', type: 'halfStop', semitones: -1 }
      ]
    }
  },
  e9_jones: {
    neck: 'e9',
    label: 'Mike "The Cookie Monster" Jones — E9th (C#4 S2, 6P/6K)',
    data: {
      openStrings: ['F#4', 'C#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'D3', 'B2'],
      mechanisms: {
        'LKL1': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'LKL2': [0, 0, -1, 0, 0, -1, 0, 0, 0, 0],
        'LKV': [0, 0, 0, 0, -1, 0, 0, 0, 0, -1],
        'LKR': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0],
        'RKL': [0, 2, 0, 0, 0, -2, 0, 0, 0, 0],
        'RKR': [0, 1, 0, 0, 0, 0, 0, 0, -1, 0],
        'P1': [0, 0, 0, 0, 2, 0, 0, 0, 0, 2],
        'P2': [0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
        'P3': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0],
        'P4': [0, 0, 0, 0, 2, 1, 0, 0, 0, 0],
        'P9': [0, 0, 0, 0, 2, 0, 0, 0, 0, -1],
        'P10': [2, 0, 0, 0, 0, 0, 0, 0, 1, 0]
      },
      splits: []
    }
  },
  e9_lindsey: {
    neck: 'e9',
    label: 'Jim Lindsey — E9th (1990 Mullen D-10 Baseline)',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'D3', 'B2'],
      mechanisms: {},
      splits: []
    }
  },
  e9_shobud_crossover: {
    neck: 'e9',
    label: 'Sho~Bud Crossover — E9th (6P / 1K Classic)',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'D3', 'B2'],
      mechanisms: {
        'P1': [0, 0, 0, 0, 2, 0, 0, 0, 0, 2],
        'P2': [0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
        'P3': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0],
        'RKR': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0]
      },
      splits: []
    }
  },
  e9_stoner: {
    neck: 'e9',
    label: 'Jack Stoner — E9th (Eb4 S2 with Tunable Splits)',
    data: {
      openStrings: ['F#4', 'Eb4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'D3', 'B2'],
      mechanisms: {
        'LKL': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'LKV': [0, 0, 0, 0, -1, 0, 0, 0, 0, -1],
        'LKR': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0],
        'P1': [0, 0, 0, 0, 2, 0, 0, 0, 0, 2],
        'P2': [0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
        'P3': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0],
        'RKL': [2, 0, 0, 0, 0, -2, 0, 0, 0, 0],
        'RKR': [0, -2, 0, 0, 0, 0, 1, 0, -1, 0]
      },
      splits: [
        { string: 5, mechanisms: ['P1', 'LKV'], semitones: 1 },
        { string: 5, mechanisms: ['P3', 'LKV'], semitones: 1 },
        { string: 10, mechanisms: ['P1', 'LKV'], semitones: 1 },
        { string: 6, mechanisms: ['P2', 'RKL'], semitones: -1 },
        { string: 2, mechanism: 'RKR', type: 'halfStop', semitones: -1 }
      ]
    }
  },
  e9_mooney: {
    neck: 'e9',
    label: 'Ralph Mooney — E9th (Bakersfield Sound)',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'B2', 'E2'],
      mechanisms: {
        'P1': [0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
        'P2': [0, 0, 0, 0, 2, 0, 0, 0, 2, 0],
        'P3': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0],
        'RKR': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0]
      },
      splits: []
    }
  },

  // ============================================================================
  // C6th COPEDENTS (The Pedal Steel Pages Index + Swing Masters)
  // ============================================================================
  c6_default: {
    neck: 'c6',
    label: 'Studio Default — C6th (4P / 2K)',
    data: DEFAULT_C6_COPEDENT
  },
  c6_emmons: {
    neck: 'c6',
    label: 'Buddy Emmons — C6th (5P / 4K Benchmark)',
    data: {
      openStrings: ['D4', 'E4', 'C4', 'A3', 'G3', 'E3', 'C3', 'A2', 'F2', 'C2'],
      mechanisms: {
        'P4': [0, 0, 0, 2, 0, 0, 0, 2, 0, 0],
        'P5': [0, 0, 0, 0, -1, 0, 0, 0, 1, 2],
        'P6': [0, 1, 0, 0, 0, -1, 0, 0, 0, 0],
        'P7': [0, 0, 2, 2, 0, 0, 0, 0, 0, 0],
        'P8': [0, 0, 0, 0, 0, 0, 1, 0, -1, -3],
        'LKL': [0, 0, 0, -1, 0, 0, 0, 0, 0, 0],
        'LKR': [0, 0, 0, 1, 0, 0, 0, 0, 0, 0],
        'RKL': [0, 0, -1, 0, 0, 0, 0, 0, 0, 0],
        'RKR': [0, 0, 1, 0, 0, 0, 0, 0, 0, 0]
      },
      splits: []
    }
  },
  c6_day: {
    neck: 'c6',
    label: 'Jimmy Day — C6th (High G4 String 1)',
    data: {
      openStrings: ['G4', 'E4', 'C4', 'A3', 'G3', 'E3', 'C3', 'A2', 'F2', 'C2'],
      mechanisms: {
        'P4': [0, 0, 0, 2, 0, 0, 0, 2, 0, 0],
        'P5': [-1, 0, 0, 0, -1, 0, 0, 0, 1, 2],
        'P6': [0, 1, 0, 0, 0, -1, 0, 0, 0, 0],
        'P7': [0, 0, 2, 2, 0, 0, 0, 0, 0, 0],
        'P8': [0, 0, 0, 0, 0, 0, 1, 0, -1, -3],
        'RKL': [0, 0, -1, 0, 0, 0, 0, 0, 0, 0]
      },
      splits: []
    }
  },
  c6_franklin: {
    neck: 'c6',
    label: 'Paul Franklin — C6th (Split P8 Across P5 & LKL)',
    data: {
      openStrings: ['D4', 'E4', 'C4', 'A3', 'G3', 'E3', 'C3', 'A2', 'F2', 'C2'],
      mechanisms: {
        'P5': [0, 0, 0, 0, -1, 0, 0, 0, 1, 2],
        'P6': [0, 1, 0, 0, 0, -1, 0, 0, 0, 0],
        'P7': [0, 0, 2, 2, 0, 0, 0, 0, 0, 0],
        'LKL': [0, 0, 0, 0, 0, 0, 1, 0, -1, -3],
        'RKL': [0, 0, -1, 0, 0, 0, 0, 0, 0, 0],
        'RKR': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0]
      },
      splits: []
    }
  },
  c6_hughey: {
    neck: 'c6',
    label: 'John Hughey — C6th (Extended P4–P9)',
    data: {
      openStrings: ['D4', 'E4', 'C4', 'A3', 'G3', 'E3', 'C3', 'A2', 'F2', 'C2'],
      mechanisms: {
        'P4': [0, 0, 0, 2, 0, 0, 0, 2, 0, 0],
        'P5': [0, 0, 0, 0, -1, 0, 0, 0, 1, 2],
        'P6': [0, 1, 0, 0, 0, -1, 0, 0, 0, 0],
        'P7': [0, 0, 2, 2, 0, 0, 0, 0, 0, 0],
        'P8': [0, 0, 0, 0, 0, 0, 1, 0, -1, -3],
        'P9': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'RKR': [0, 0, -1, 0, 0, 0, 0, 0, 0, 0]
      },
      splits: []
    }
  },
  c6_fried: {
    neck: 'c6',
    label: 'Mike Fried — C6th (Open C6th Baseline)',
    data: {
      openStrings: ['D4', 'E4', 'C4', 'A3', 'G3', 'E3', 'C3', 'A2', 'F2', 'C2'],
      mechanisms: {},
      splits: []
    }
  },
  c6_newman: {
    neck: 'c6',
    label: 'Jeff Newman — C6th (Pedals P4–P8 + Lever K)',
    data: {
      openStrings: ['D4', 'E4', 'C4', 'A3', 'G3', 'E3', 'C3', 'A2', 'F2', 'C2'],
      mechanisms: {
        'P4': [0, 0, 0, 2, 0, 0, 0, 2, 0, 0],
        'P5': [0, 0, 0, 0, -1, 0, 0, 0, 1, 2],
        'P6': [0, 1, 0, 0, 0, -1, 0, 0, 0, 0],
        'P7': [0, 0, 2, 2, 0, 0, 0, 0, 0, 0],
        'P8': [0, 0, 0, 0, 0, 0, 1, 0, -1, -3],
        'K': [0, 0, -1, 0, 0, 0, 0, 0, 0, 0]
      },
      splits: []
    }
  },
  c6_gleason: {
    neck: 'c6',
    label: 'Jerry Gleason — C6th (Boo-Wah on P4, P7 on RKL)',
    data: {
      openStrings: ['D4', 'E4', 'C4', 'A3', 'G3', 'E3', 'C3', 'A2', 'F2', 'C2'],
      mechanisms: {
        'P4': [0, 0, 0, 0, 0, 0, 1, 0, -1, -3],
        'P5': [0, 0, 0, 0, -1, 0, 0, 0, 1, 2],
        'P6': [0, 1, 0, 0, 0, -1, 0, 0, 0, 0],
        'LKL': [0, 0, 0, 0, -2, 0, 0, 0, 0, 0],
        'RKL': [0, 0, 2, 2, 0, 0, 0, 0, 0, 0],
        'RKR': [0, 0, -1, 0, 0, 0, 0, 0, 0, 0]
      },
      splits: []
    }
  },
  c6_jones: {
    neck: 'c6',
    label: 'Mike "The Cookie Monster" Jones — C6th (P4–P10 / 4K)',
    data: {
      openStrings: ['G4', 'E4', 'C4', 'A3', 'G3', 'E3', 'C3', 'A2', 'F2', 'C2'],
      mechanisms: {
        'LKL': [0, 0, 1, 0, 0, 0, -1, 0, 0, 0],
        'LKV': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'RKL': [0, -1, 0, 0, 0, 1, 0, 0, 0, 0],
        'RKR': [0, 0, -1, 0, 0, 0, 0, 0, 0, 0],
        'P4': [0, 0, 0, 2, 0, 0, 0, 2, 0, 0],
        'P5': [1, 0, 0, 0, -1, 0, 0, 0, 1, 2],
        'P6': [0, 1, 0, 0, 0, -1, 0, 0, 0, 0],
        'P7': [0, 0, 2, 2, 0, 0, 0, 0, 0, 0],
        'P8': [0, 0, 0, 0, 0, 0, 1, 0, -1, -3],
        'P9': [0, 0, 0, 0, -2, 0, 0, 0, 0, 0],
        'P10': [0, 0, -1, -1, 0, 0, 0, 0, 0, 0]
      },
      splits: []
    }
  },
  c6_lindsey: {
    neck: 'c6',
    label: 'Jim Lindsey — C6th (1990 Mullen D-10 Baseline)',
    data: {
      openStrings: ['D4', 'E4', 'C4', 'A3', 'G3', 'E3', 'C3', 'A2', 'F2', 'C2'],
      mechanisms: {},
      splits: []
    }
  },
  c6_shobud_crossover: {
    neck: 'c6',
    label: 'Sho~Bud Crossover — C6th (P4–P8 + RKR)',
    data: {
      openStrings: ['G4', 'E4', 'C4', 'A3', 'G3', 'E3', 'C3', 'A2', 'F2', 'C2'],
      mechanisms: {
        'P4': [0, 0, 0, 2, 0, 0, 0, 2, 0, 0],
        'P5': [1, 0, 0, 0, -1, 0, 0, 0, 1, 2],
        'P6': [0, 1, 0, 0, 0, -1, 0, 0, 0, 0],
        'P7': [0, 0, 2, 2, 0, 0, 0, 0, 0, 0],
        'P8': [0, 0, 0, 0, 0, 0, 1, 0, -1, -3],
        'RKR': [0, 0, -1, 0, 0, 0, 0, 0, 0, 0]
      },
      splits: []
    }
  },
  c6_stoner: {
    neck: 'c6',
    label: 'Jack Stoner — C6th (Merle Travis RKR Lever)',
    data: {
      openStrings: ['G4', 'E4', 'C4', 'A3', 'G3', 'E3', 'C3', 'A2', 'F2', 'C2'],
      mechanisms: {
        'P4': [0, 0, 0, 2, 0, 0, 0, 2, 0, 0],
        'P5': [1, 0, 0, 0, -1, 0, 0, 0, 1, 2],
        'P6': [0, 1, 0, 0, 0, -1, 0, 0, 0, 0],
        'P7': [0, 0, 2, 2, 0, 0, 0, 0, 0, 0],
        'P8': [0, 0, 0, 0, 0, 0, 1, 0, -1, -3],
        'RKL': [0, 0, -1, 0, 0, 0, 0, 0, 0, 0],
        'RKR': [0, -1, 0, 0, 0, 0, 0, 0, 0, 0]
      },
      splits: []
    }
  },
  c6_chalker: {
    neck: 'c6',
    label: 'Curley Chalker — C6th (6-Pedal Jazz/Swing)',
    data: {
      openStrings: ['D4', 'E4', 'C4', 'A3', 'G3', 'E3', 'C3', 'A2', 'F2', 'C2'],
      mechanisms: {
        'P4': [0, 0, 0, 2, 0, 0, 0, 2, 0, 0],
        'P5': [0, 0, 0, 0, -1, 0, 0, 0, 1, 2],
        'P6': [0, 1, 0, 0, 0, -1, 0, 0, 0, 0],
        'P7': [0, 0, 2, 2, 0, 0, 0, 0, 0, 0],
        'P8': [0, 0, 0, 0, 0, 0, 1, 0, -1, -3],
        'P9': [2, 0, 0, 0, 2, 0, 0, 0, 0, 0],
        'LKL': [0, -1, 0, 0, 0, -1, 0, 0, 0, 0],
        'RKL': [0, 0, -1, 0, 0, 0, 0, 0, 0, 0],
        'RKR': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0]
      },
      splits: []
    }
  },

  // ============================================================================
  // UNIVERSAL 12-STRING (U-12 & U-10) COPEDENTS
  // ============================================================================
  u12_default: {
    neck: 'u12',
    label: 'Studio Default — E9/B6 Universal (7P / 5K)',
    data: DEFAULT_U12_COPEDENT
  },
  u12_sierra: {
    neck: 'u12',
    label: 'Sierra Instrument Co. — Factory E9/B6 Universal U-12',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'B2', 'G#2', 'E2', 'B1'],
      mechanisms: {
        'P1': [0, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0],
        'P2': [0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'P3': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0],
        'P4': [0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'P5': [0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 1, 2],
        'P6': [1, 0, 0, 1, 0, 0, 0, -2, 0, 0, 0, 0],
        'P7': [0, 0, 0, 0, 2, 1, 0, 0, 0, 0, 0, 0],
        'P8': [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, -1, -3],
        'LKL': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0],
        'LKV': [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0],
        'lock': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, 0],
        'LKR': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, 0],
        'RKL': [0, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0],
        'RKR': [0, -1, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0]
      },
      splits: []
    }
  },
  u12_newman: {
    neck: 'u12',
    label: 'Jeff Newman — E9th/B6th Universal U-12',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'B2', 'G#2', 'E2', 'B1'],
      mechanisms: {
        'A': [0, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0],
        'B': [0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'C': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0],
        'P4': [0, 0, 0, 0, 0, 0, -1, 0, 1, 0, -1, -3],
        'P5': [0, 0, 0, 0, 0, 1, 0, -2, 0, 0, 1, 2],
        'P6': [0, 0, 0, 1, 2, 0, 0, 0, 0, 0, 0, 0],
        'P7': [0, 0, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0],
        'D': [0, -2, 0, -1, 0, 0, 0, -1, 0, 0, 0, 0],
        'E': [0, -1, 0, -1, 0, 0, 0, -1, 0, 0, 0, 0],
        'F': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0],
        'X': [0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0]
      },
      splits: [
        { string: 2, mechanism: 'E', type: 'halfStop', semitones: -1 }
      ]
    }
  },
  u12_baucum: {
    neck: 'u12',
    label: 'Lee Baucum — Push-Pull Universal U-12',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'B2', 'G#2', 'E2', 'B1'],
      mechanisms: {
        'P1': [0, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0],
        'P2': [0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'P3': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0],
        'P4': [0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'P5': [0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 1, 2],
        'P6': [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, -1, -3],
        'P7': [0, 0, 0, 0, 2, 1, 0, 0, 0, 0, 0, 0],
        'LKL': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0],
        'LKV': [0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0],
        'LKR': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, 0],
        'RKL': [2, 0, 0, 1, 0, 0, 0, -2, 0, 0, 0, 0],
        'RKR': [0, -2, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0]
      },
      splits: [
        { string: 2, mechanism: 'RKR', type: 'halfStop', semitones: -1 },
        { string: 6, mechanism: 'RKR', type: 'delayedEngagement', semitones: -1 }
      ]
    }
  },
  u12_naccarato: {
    neck: 'u12',
    label: 'Danny Naccarato — Zumsteel & Mullen U-12',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'B2', 'G#2', 'E2', 'B1'],
      mechanisms: {
        'P1': [0, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0],
        'P2': [0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'P3': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0],
        'P4': [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, -1, -3],
        'P5': [0, 0, 0, 0, 0, 1, -1, 0, 0, 0, 1, 2],
        'P6': [1, 0, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0],
        'LKLO': [0, -2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        'LKL': [0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0],
        'LKV': [1, 0, 0, 0, 0, 0, -2, 0, 0, 0, 0, 0],
        'LKR': [2, -1, 0, 0, 0, 0, 0, -2, 0, 0, 0, 0],
        'RKL': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0],
        'RKR': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, 0]
      },
      splits: []
    }
  },
  u12_mcham: {
    neck: 'u12',
    label: 'Joe "Mac" McHam — BMI Keyless U-12 (Boo-Wah on LKL)',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'B2', 'G#2', 'E2', 'B1'],
      mechanisms: {
        'P1': [0, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0],
        'P2': [0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'P3': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0],
        'P4': [1, 0, 0, 0, 0, 0, -1, 0, 0, 0, 1, 2],
        'P5': [0, 0, 0, 1, 0, 0, 0, -2, 0, 0, 0, 0],
        'P6': [0, 0, 0, 0, 2, 1, 0, 0, 0, 0, 0, 0],
        'LKL': [0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -1, -3],
        'LKR': [0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'RKL': [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        'RKR': [0, -2, 0, -1, 0, 0, 0, -1, 0, 0, 0, 0],
        'Vert': [0, 0, 0, 0, -1, 0, 0, 0, 3, 0, 2, 0]
      },
      splits: []
    }
  },
  u12_wright_bb6: {
    neck: 'u12',
    label: 'David Wright — Bb6th/Eb9th Universal U-12 (Sierra SCM-12S)',
    data: {
      openStrings: ['D4', 'G3', 'F3', 'D3', 'Bb2', 'G2', 'F2', 'D2', 'Bb1', 'G1', 'Eb1', 'Bb0'],
      mechanisms: {
        'P1': [0, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 2],
        'P2': [0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'P3': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0],
        'P4': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, 0],
        'P5': [0, 0, -1, 0, 0, 0, -1, 0, 0, 0, 1, 0],
        'P6': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0],
        'P7': [0, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0],
        'P8': [0, 0, 0, 0, 2, 0, 0, 0, 1, 0, 0, 2],
        'P9': [0, 0, 0, 0, 0, 2, 0, 0, 0, -2, 0, -3],
        'LL1': [0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, 0],
        'LL2': [0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 0],
        'LV1': [0, 0, 2, 0, 0, -2, 0, 0, 0, 0, 0, 0],
        'LV2': [-1, 0, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0],
        'LR': [0, -1, 0, 0, 0, 0, -2, 0, 0, 0, 0, 0],
        'RL': [0, 0, 0, -2, 0, 0, 0, -2, 0, 0, 0, 0],
        'RR': [0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 0, 0]
      },
      splits: []
    }
  },
  u12_cox_d13: {
    neck: 'u12',
    label: 'Johnny Cox — D13th Universal U-12 (Greg Cutshaw Chart)',
    data: {
      openStrings: ['E4', 'C4', 'F#4', 'D4', 'B3', 'A3', 'F#3', 'E3', 'D3', 'C3', 'A2', 'D2'],
      mechanisms: {
        'P1': [0, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0],
        'P2': [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
        'P3': [0, 0, 0, 2, 0, 2, 0, 0, 0, 0, 0, 0],
        'P4': [0, 0, 0, 0, 0, -2, 0, 0, 0, 0, -2, 0],
        'P5': [0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 1, 2],
        'P6': [0, 1, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0],
        'P7': [0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0],
        'LKL': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0],
        'LKR': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, 0],
        'LKV': [0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0],
        'RKL': [1, 0, 0, 0, 0, -2, 0, 0, 0, 0, 0, 0],
        'RKR': [0, -2, 0, 0, 0, 0, 0, 0, 0, -3, -4, 0]
      },
      splits: []
    }
  },
  u12_perlowin: {
    neck: 'u12',
    label: 'Michael Perlowin — Universal U-12 (C#4 S2 + Wrist Lever)',
    data: {
      openStrings: ['F#4', 'C#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'B2', 'G#2', 'E2', 'B1'],
      mechanisms: {
        'P1': [0, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0],
        'P2': [0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'P3': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0],
        'P4': [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, -1, -3],
        'P5': [0, 0, 0, 0, 0, 1, -1, 0, 0, 0, 1, 2],
        'LKL': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0],
        'LKR': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, 0],
        'RKR': [0, 1, 0, 0, 0, 0, 0, -2, 0, 0, 0, 0],
        'Wrist': [0, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0]
      },
      splits: []
    }
  },
  u12_dixon: {
    neck: 'u12',
    label: 'Carl Dixon — Ultimate E9/B6 Universal U-12 (8P / 5K)',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'B2', 'G#2', 'E2', 'B1'],
      mechanisms: {
        'P1': [0, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0],
        'P2': [0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'P3': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0],
        'P4': [0, 0, 0, 0, -2, -2, 0, 0, -2, 0, 0, 0],
        'P5': [0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 1, 2],
        'P6': [0, 1, 0, 1, 0, -1, 0, -2, 0, 0, 0, 0],
        'P7': [0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0],
        'P8': [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, -1, -3],
        'LKL': [1, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 0],
        'LKV': [0, 1, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0],
        'LKR': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, 0],
        'RKL': [1, 0, 0, 0, 0, -2, 0, 0, 0, 0, 0, 0],
        'RKR': [0, -2, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0]
      },
      splits: [
        { string: 2, mechanism: 'RKR', type: 'halfStop', semitones: -1 },
        { string: 6, mechanisms: ['P2', 'RKR'], semitones: -1 }
      ]
    }
  },
  u12_anderson: {
    neck: 'u12',
    label: 'Maurice "Reece" Anderson — E9/B6 Universal U-12 (8P / 5K)',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'B2', 'G#2', 'E2', 'B1'],
      mechanisms: {
        'P1': [0, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0],
        'P2': [0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'P3': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0],
        'P4': [0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'P5': [0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 1, 2],
        'P6': [0, 1, 0, 1, 0, -1, 0, -2, 0, 0, 0, 0],
        'P7': [0, 0, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0],
        'P8': [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, -1, -3],
        'LKL': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0],
        'LKV': [0, 0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0],
        'LKR': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, 0],
        'RKL': [1, 0, 0, 0, 0, -2, 0, 0, 0, 0, 0, 0],
        'RKR': [0, -2, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0]
      },
      splits: [
        { string: 2, mechanism: 'RKR', type: 'halfStop', semitones: -1 }
      ]
    }
  },
  u12_lee_d12x: {
    neck: 'u12',
    label: 'Bobby Lee — Williams D-12X Extended 12-String',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'D3', 'B2', 'G#2', 'E2'],
      mechanisms: {
        'P1': [0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 0],
        'P2': [0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0],
        'P3': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0, 0, -3],
        'P4': [0, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0, -2],
        'P5': [0, 0, -1, 0, 0, 0, 2, 0, 0, 0, -1, 0],
        'LKL': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0],
        'LKR': [0, -2, 0, 0, 0, -1, 0, 0, 0, 0, 0, 0],
        'RKL': [1, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, 0],
        'RKR': [0, -1, 0, 0, 0, 0, 1, 0, -1, 0, 0, 0]
      },
      splits: []
    }
  },
  u12_murray_b6: {
    neck: 'u12',
    label: 'Joe Murray — Universal B6th / B6-E9 (Inverted Base)',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'D#4', 'B3', 'G#3', 'F#3', 'D#3', 'B2', 'G#2', 'D#2', 'B1'],
      mechanisms: {
        'P1': [0, 0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0],
        'P2': [0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'P3': [0, 0, 0, 3, 2, 0, 0, 0, 0, 0, 0, 0],
        'P4': [0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0],
        'P5': [0, 0, 0, 0, 0, 0, -1, 0, 0, 0, 1, 2],
        'P6': [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, -1, -3],
        'RR': [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0],
        'RL': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0, 0, 0],
        'LL': [0, 0, 0, 2, 0, 0, 0, 2, 0, 0, 0, 0]
      },
      splits: []
    }
  },
  u12_kappen_u10: {
    neck: 'u12',
    label: 'Thijs Kappen — Jan Visser Universal 10-String U-10',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'B2', 'A2'],
      mechanisms: {
        'P1': [0, 0, 0, 0, 2, 0, 0, 0, 2, 0],
        'P2': [0, 0, 1, 0, 0, 1, 0, 0, 0, 0],
        'P3': [0, 0, 0, 2, 2, 0, 0, 0, 0, 0],
        'LKR': [0, 0, 0, -1, 0, 0, 0, -1, 0, 0]
      },
      splits: []
    }
  },
  u12_newman_emmons: {
    neck: 'u12',
    label: 'Jeff Newman / Buddy Emmons — E9/B6 Universal',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'B2', 'G#2', 'E2', 'B1'],
      mechanisms: {
        'A':   [ 0,  0,  0,  0,  2,  0,  0,  0,  2,  0,  0,  0],
        'B':   [ 0,  0,  1,  0,  0,  1,  0,  0,  0,  1,  0,  0],
        'C':   [ 0,  0,  0,  2,  2,  0,  0,  0,  0,  0,  0,  0],
        'P4':  [ 0,  0,  0,  0,  0,  0,  0,  0,  1,  0, -1, -3],
        'P5':  [ 0,  0,  0,  0,  0,  0, -1,  0,  0,  0,  1,  2],
        'P6':  [ 0,  0,  0,  1,  0,  0,  0, -2,  0,  0,  0,  0],
        'P7':  [ 0,  0,  0,  0,  2,  2,  0,  0,  0,  0,  0,  0],
        'LKL': [ 0,  0,  0,  1,  0,  0,  0,  1,  0,  0,  0,  0],
        'LKV': [ 0,  0,  0,  0, -1,  0,  0,  0, -1,  0,  0,  0],
        'LKR': [ 0, -2,  0, -1,  0,  0,  0, -1,  0,  0,  0,  0],
        'RKR': [ 0, -1,  0,  0,  0,  0,  0,  0,  3,  0,  0,  0]
      },
      splits: [
        { stringIndex: 3, mech1: 'P6', mech2: 'LKR', semitones: 0, returnToNeutral: true }
      ]
    }
  },
  u12_carter_s12: {
    neck: 'u12',
    label: 'Carter S-12 — Extended Universal (7P / 5K)',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'B2', 'G#2', 'E2', 'B1'],
      mechanisms: {
        'P1':  [ 0,  0,  0,  0,  2,  0,  0,  0,  2,  0,  0,  0],
        'P2':  [ 0,  0,  1,  0,  0,  1,  0,  0,  0,  1,  0,  0],
        'P3':  [ 0,  0,  0,  2,  2,  0,  0,  0,  0,  0,  0,  0],
        'P4':  [ 0,  0,  0,  0,  0,  0,  0,  0,  1,  0, -1, -3],
        'P5':  [ 0,  0,  0,  0,  0,  0, -1,  0,  0,  0,  1,  2],
        'P6':  [ 0,  0,  0,  1,  0,  0,  0, -2,  0,  0,  0,  0],
        'P7':  [ 0,  0,  0,  0,  2,  2,  0,  0,  0,  0,  0,  0],
        'LKL': [ 1,  0,  0,  0,  0,  0,  1,  0,  0,  0,  0,  0],
        'LKV': [ 0,  0,  0,  0, -1,  0,  0,  0, -1,  0,  0,  0],
        'LKR': [ 0,  0,  0,  0,  0, -2,  0,  0,  3,  0,  0,  0],
        'RKL': [ 0, -1,  0,  1,  0,  0,  0,  1,  0,  0,  0,  0],
        'RKR': [ 0, -2,  0, -1,  0,  0,  0, -1,  0,  0,  0,  0]
      },
      splits: [
        { stringIndex: 3, mech1: 'P6', mech2: 'RKR', semitones: 0, returnToNeutral: true }
      ]
    }
  },
  u12_larry_bell_beast: {
    neck: 'u12',
    label: 'Larry Bell "Beast" — 6P/6K Universal',
    data: {
      openStrings: ['F#4', 'D#4', 'G#4', 'E4', 'B3', 'G#3', 'F#3', 'E3', 'B2', 'G#2', 'E2', 'B1'],
      mechanisms: {
        'P1':       [ 0,  0,  0,  0,  2,  0,  0,  0,  2,  0,  0,  0],
        'P2':       [ 0,  0,  1,  0,  0,  1,  0,  0,  0,  1,  0,  0],
        'P3':       [ 0,  0,  0,  2,  2,  0,  0,  0,  0,  0,  0,  0],
        'P4':       [ 0,  0,  0,  0,  0,  0, -1,  0,  0,  0,  1,  2],
        'P5':       [ 0,  0,  0,  0,  2,  2,  0,  0,  0,  0,  0,  0],
        'P6':       [ 0,  0,  0,  0,  0,  0,  0,  0,  1,  0, -1, -3],
        'LKL':      [ 0,  0,  0,  1,  0,  0,  0,  1,  0,  0,  0,  0],
        'LKV':      [ 0,  0,  0,  0, -1,  0,  0,  0, -1,  0,  0,  0],
        'LKR':      [ 2,  0,  0,  1,  0,  0,  0, -2,  0,  0,  0,  0],
        'RKL':      [ 0,  0,  0, -1,  0,  0,  0, -1,  0,  0,  0,  0],
        'RKR_Half': [ 0, -1,  0,  0,  0,  0,  0,  0,  0,  0,  0,  0],
        'RKR_Full': [ 0, -2,  0,  0,  0, -2,  0,  0,  0,  0,  0,  0]
      },
      splits: [
        { stringIndex: 3, mech1: 'LKR', mech2: 'RKL', semitones: 0, returnToNeutral: true }
      ]
    }
  },
  ...LAP_PRESET_ENTRIES
};

