import { GripCandidate, NeckType, WorkstationMode } from '../types/pedalSteel';
import { CHROMATIC_SHARP, PedalSteelGuitar } from './musicTheory';
import { COPEDENT_PRESETS } from '../constants/copedents';

export type WorkspaceDensityMode = 'focused' | 'studio';
export type ConsoleLayoutMode = 'compact' | 'two_bay' | 'three_bay';
export type WorkflowPillarId = 'explore' | 'arrange' | 'practice';

export interface WorkflowPillarMeta {
  id: WorkflowPillarId;
  label: string;
  shortDesc: string;
  modes: WorkstationMode[];
}

export interface ModeUxMetadata {
  id: WorkstationMode;
  label: string;
  shortLabel: string;
  pillar: WorkflowPillarId;
  shortcut: string;
  tagline: string;
  quickStartTip: string;
  recommendedConsoleMode: ConsoleLayoutMode;
  defaultFretboardCollapsed: boolean;
  horizontalLinks: {
    targetMode: WorkstationMode;
    actionLabel: string;
    description: string;
  }[];
}

export const WORKFLOW_PILLARS: WorkflowPillarMeta[] = [
  {
    id: 'explore',
    label: '1. Explore Neck',
    shortDesc: 'Chords, Scales & Grips',
    modes: ['chord', 'scale', 'gripanalyzer']
  },
  {
    id: 'arrange',
    label: '2. Arrange & Score',
    shortDesc: 'Progressions, Charts & Tab',
    modes: ['progression', 'nnschart', 'tabwriter']
  },
  {
    id: 'practice',
    label: '3. Practice & Ear',
    shortDesc: 'Picking & Ear Trainer',
    modes: ['righthand', 'quiz']
  }
];

export const MODE_UX_METADATA: Record<WorkstationMode, ModeUxMetadata> = {
  chord: {
    id: 'chord',
    label: 'Chords',
    shortLabel: 'Chords',
    pillar: 'explore',
    shortcut: 'Alt+1',
    tagline: 'Find open, pedal/lever, and slanted bar voicings across the neck',
    quickStartTip: 'Pick a Root & Quality below, then click any Voicing Card to latch its pedals and hear it on the fretboard.',
    recommendedConsoleMode: 'two_bay',
    defaultFretboardCollapsed: false,
    horizontalLinks: [
      { targetMode: 'gripanalyzer', actionLabel: 'Inspect in Grip Lab', description: 'Analyze intervals & rootless extensions' },
      { targetMode: 'progression', actionLabel: 'To Progression Lab', description: 'Build a voice-led chord sequence' },
      { targetMode: 'nnschart', actionLabel: 'To Chart Writer', description: 'Stamp active grip into a Nashville chart' },
      { targetMode: 'tabwriter', actionLabel: 'To Tab Writer', description: 'Append active grip to tablature score' }
    ]
  },
  scale: {
    id: 'scale',
    label: 'Scales',
    shortLabel: 'Scales',
    pillar: 'explore',
    shortcut: 'Alt+2',
    tagline: 'Stationary 5-fret pockets & horizontal harmonized string pairs',
    quickStartTip: 'Choose a Scale/Mode and toggle between 5-Fret Stationary Pockets and Harmonized 2-String Pathways.',
    recommendedConsoleMode: 'two_bay',
    defaultFretboardCollapsed: false,
    horizontalLinks: [
      { targetMode: 'chord', actionLabel: 'Matching Chords', description: 'View chord voicings in the same root key' },
      { targetMode: 'tabwriter', actionLabel: 'To Tab Writer', description: 'Transcribe scale runs into tablature' }
    ]
  },
  gripanalyzer: {
    id: 'gripanalyzer',
    label: 'Grip Lab',
    shortLabel: 'Grip Lab',
    pillar: 'explore',
    shortcut: 'Alt+3',
    tagline: 'Click notes on the neck to identify exact chords & rootless voicings',
    quickStartTip: 'Click 2 or more string cells on the fretboard (or use Quick Grabs) while toggling pedals to identify every matching chord.',
    recommendedConsoleMode: 'compact',
    defaultFretboardCollapsed: false,
    horizontalLinks: [
      { targetMode: 'tabwriter', actionLabel: 'Stamp to Tab Writer', description: 'Send custom grip to tablature' },
      { targetMode: 'nnschart', actionLabel: 'Stamp to Chart Writer', description: 'Stamp custom grip onto a lead sheet' }
    ]
  },
  progression: {
    id: 'progression',
    label: 'Progression Lab',
    shortLabel: 'Progressions',
    pillar: 'arrange',
    shortcut: 'Alt+4',
    tagline: 'Solve minimal-bar-travel voice leading & stationary pedal pivots',
    quickStartTip: 'Click any Chord Slot to audition its voice-led grip, or export the entire progression to Chart Writer or Tab Writer.',
    recommendedConsoleMode: 'compact',
    defaultFretboardCollapsed: false,
    horizontalLinks: [
      { targetMode: 'nnschart', actionLabel: 'Export to Chart Writer', description: 'Convert progression into a Nashville Number chart' },
      { targetMode: 'tabwriter', actionLabel: 'Export to Tab Writer', description: 'Send voice-led grips to multi-string tablature' }
    ]
  },
  nnschart: {
    id: 'nnschart',
    label: 'Chart Writer',
    shortLabel: 'Charts',
    pillar: 'arrange',
    shortcut: 'Alt+5',
    tagline: 'Nashville Number System lead sheets with staff melody & grip stamps',
    quickStartTip: 'Click any measure to edit chords, toggle Paper Mode for print preview, or expand the Studio Keypad below for rhythms & dynamics.',
    recommendedConsoleMode: 'compact',
    defaultFretboardCollapsed: true,
    horizontalLinks: [
      { targetMode: 'progression', actionLabel: 'Send to Progression Lab', description: 'Optimize voice leading for this chart' },
      { targetMode: 'tabwriter', actionLabel: 'Convert to Tab Writer', description: 'Generate playable pedal steel tab from chart' }
    ]
  },
  tabwriter: {
    id: 'tabwriter',
    label: 'Tab Writer',
    shortLabel: 'Tab Score',
    pillar: 'arrange',
    shortcut: 'Alt+6',
    tagline: 'Bi-directional Grand Staff & 10/12-string pedal steel tablature composer',
    quickStartTip: 'Click notes on the Fretboard or Grand Staff to enter beats, use Play Tab in the sticky bar, or Print / Export PDF & MIDI.',
    recommendedConsoleMode: 'compact',
    defaultFretboardCollapsed: false,
    horizontalLinks: [
      { targetMode: 'nnschart', actionLabel: 'Stamp Lick to Chart', description: 'Embed active tab phrase into a Nashville chart measure' },
      { targetMode: 'chord', actionLabel: 'Find Chord Grips', description: 'Browse chord voicings to stamp into score' }
    ]
  },
  righthand: {
    id: 'righthand',
    label: 'Picking Drills',
    shortLabel: 'Picking',
    pillar: 'practice',
    shortcut: 'Alt+7',
    tagline: '24 4-string & 120 5-string T·I·M·R right-hand roll permutations',
    quickStartTip: 'Choose a 4- or 5-string grip and practice right-hand picking permutations with synchronized metronome auto-advance.',
    recommendedConsoleMode: 'compact',
    defaultFretboardCollapsed: false,
    horizontalLinks: [
      { targetMode: 'tabwriter', actionLabel: 'Stamp Drill to Tab', description: 'Send picking roll pattern to Tab Writer' }
    ]
  },
  quiz: {
    id: 'quiz',
    label: 'Trainer',
    shortLabel: 'Trainer',
    pillar: 'practice',
    shortcut: 'Alt+8',
    tagline: 'Functional Ear Training & Pedal Steel Applied Studies',
    quickStartTip: 'Select a Functional Ear Training world or Pedal Steel Applied Study tier and answer on the static full-palette board.',
    recommendedConsoleMode: 'compact',
    defaultFretboardCollapsed: true,
    horizontalLinks: [
      { targetMode: 'chord', actionLabel: 'Open Neck Explorer', description: 'Return to interactive fretboard & chord explorer' }
    ]
  }
};

export interface QuickStartGoalPreset {
  id: string;
  title: string;
  subtitle: string;
  badgeText: string;
  targetMode: WorkstationMode;
  density: WorkspaceDensityMode;
  consoleMode: ConsoleLayoutMode;
  fretboardCollapsed: boolean;
}

export const QUICK_START_GOALS: QuickStartGoalPreset[] = [
  {
    id: 'find_chords',
    title: 'Find Chords & Pedal Grips',
    subtitle: 'See open, pedal, and knee-lever chord voicings on the neck right away',
    badgeText: 'Explore',
    targetMode: 'chord',
    density: 'focused',
    consoleMode: 'two_bay',
    fretboardCollapsed: false
  },
  {
    id: 'learn_scales',
    title: 'Explore Scales & 5-Fret Pockets',
    subtitle: 'Play stationary scale boxes and harmonized 2-string country/swing pairs',
    badgeText: 'Scales',
    targetMode: 'scale',
    density: 'focused',
    consoleMode: 'two_bay',
    fretboardCollapsed: false
  },
  {
    id: 'write_chart_tab',
    title: 'Write a Nashville Chart or Tab',
    subtitle: 'Arrange lead sheets or bi-directional Grand Staff & 10-string tablature',
    badgeText: 'Arrange',
    targetMode: 'nnschart',
    density: 'focused',
    consoleMode: 'compact',
    fretboardCollapsed: true
  },
  {
    id: 'practice_ear_picking',
    title: 'Ear Training & Picking Drills',
    subtitle: 'Train intervals, Nashville numbers, copedent pulls, and right-hand rolls',
    badgeText: 'Practice',
    targetMode: 'quiz',
    density: 'focused',
    consoleMode: 'compact',
    fretboardCollapsed: true
  }
];

export interface StudioCommandItem {
  id: string;
  category: 'mode' | 'chord' | 'scale' | 'fret' | 'preset';
  label: string;
  detail: string;
  payload: {
    mode?: WorkstationMode;
    rootNote?: string;
    chordType?: string;
    scaleType?: string;
    fret?: number;
    presetKey?: string;
    neck?: NeckType;
  };
}

const CHORD_SEARCH_ALIASES: { suffix: string; type: string; label: string }[] = [
  { suffix: '', type: 'M', label: 'Major Triad' },
  { suffix: 'maj', type: 'M', label: 'Major Triad' },
  { suffix: 'm', type: 'm', label: 'Minor Triad' },
  { suffix: 'min', type: 'm', label: 'Minor Triad' },
  { suffix: '7', type: 'dom7', label: 'Dominant 7th' },
  { suffix: 'maj7', type: 'M7', label: 'Major 7th' },
  { suffix: 'm7', type: 'm7', label: 'Minor 7th' },
  { suffix: '6', type: '6', label: 'Major 6th' },
  { suffix: 'm6', type: 'm6', label: 'Minor 6th' },
  { suffix: '9', type: 'dom9', label: 'Dominant 9th' },
  { suffix: 'maj9', type: 'maj9', label: 'Major 9th' },
  { suffix: 'm9', type: 'm9', label: 'Minor 9th' },
  { suffix: 'm7b5', type: 'm7b5', label: 'Half-Diminished (m7b5)' },
  { suffix: 'dim7', type: 'dim7', label: 'Diminished 7th' },
  { suffix: 'aug', type: 'aug', label: 'Augmented (+)' },
  { suffix: '7sus4', type: '7sus4', label: 'Dominant 7sus4' },
  { suffix: '13', type: 'dom13', label: 'Dominant 13th' }
];

const SCALE_SEARCH_ITEMS: { type: string; label: string }[] = [
  { type: 'ionian', label: 'Major (Ionian) Scale' },
  { type: 'mixolydian', label: 'Mixolydian Scale' },
  { type: 'dorian', label: 'Dorian Minor Scale' },
  { type: 'aeolian', label: 'Natural Minor (Aeolian) Scale' },
  { type: 'majorPentatonic', label: 'Major Pentatonic' },
  { type: 'minorPentatonic', label: 'Minor Pentatonic' },
  { type: 'countryBlues', label: 'Country / Major Blues Scale' },
  { type: 'blues', label: 'Minor Blues Scale' },
  { type: 'lydianDominant', label: 'Lydian Dominant (7#11)' },
  { type: 'bebopDominant', label: 'Bebop Dominant Scale' }
];

const FLAT_TO_SHARP: Record<string, string> = {
  DB: 'C#',
  EB: 'D#',
  GB: 'F#',
  AB: 'G#',
  BB: 'A#'
};

export function getPillarForMode(mode: WorkstationMode): WorkflowPillarMeta {
  return (
    WORKFLOW_PILLARS.find(p => p.modes.includes(mode)) || WORKFLOW_PILLARS[0]
  );
}

export function getRecommendedLayoutForMode(
  mode: WorkstationMode,
  density: WorkspaceDensityMode
): {
  consoleMode: ConsoleLayoutMode;
  fretboardCollapsed: boolean;
} {
  const meta = MODE_UX_METADATA[mode];
  if (density === 'studio') {
    return {
      consoleMode: mode === 'chord' || mode === 'scale' ? 'three_bay' : 'compact',
      fretboardCollapsed: mode === 'nnschart' || mode === 'quiz'
    };
  }
  return {
    consoleMode: meta.recommendedConsoleMode,
    fretboardCollapsed: meta.defaultFretboardCollapsed
  };
}

export function searchStudioCommands(
  rawQuery: string,
  currentNeck: NeckType = 'c6'
): StudioCommandItem[] {
  const q = (rawQuery || '').trim().toLowerCase();
  const results: StudioCommandItem[] = [];

  // 1. Modes
  Object.values(MODE_UX_METADATA).forEach(m => {
    if (
      !q ||
      m.label.toLowerCase().includes(q) ||
      m.tagline.toLowerCase().includes(q) ||
      m.pillar.toLowerCase().includes(q)
    ) {
      results.push({
        id: `mode_${m.id}`,
        category: 'mode',
        label: `Switch to ${m.label}`,
        detail: `${m.tagline} (${m.shortcut})`,
        payload: { mode: m.id }
      });
    }
  });

  // 2. Direct Fret Jump (e.g. "fret 5", "f7", "bar 12")
  const fretMatch = q.match(/^(?:fret|bar|f)\s*(\d{1,2})$/);
  if (fretMatch) {
    const fNum = Math.min(24, Math.max(0, parseInt(fretMatch[1], 10)));
    results.unshift({
      id: `fret_${fNum}`,
      category: 'fret',
      label: `Move Steel Bar to Fret ${fNum}`,
      detail: `Jump fretboard highlight & audition at Fret ${fNum}`,
      payload: { fret: fNum }
    });
  }

  // 3. Chord & Scale Pitch Parsing (e.g., "G7", "C maj9", "F#m7", "D dorian")
  const noteMatch = rawQuery.trim().match(/^([A-Ga-g][#b]?)\s*(.*)$/);
  if (noteMatch) {
    const rawRoot = noteMatch[1].toUpperCase();
    const normalizedRoot = FLAT_TO_SHARP[rawRoot] || rawRoot;
    const rest = (noteMatch[2] || '').trim().toLowerCase();

    if (CHROMATIC_SHARP.includes(normalizedRoot)) {
      CHORD_SEARCH_ALIASES.forEach(alias => {
        if (
          alias.suffix === rest ||
          alias.label.toLowerCase().includes(rest) ||
          `${normalizedRoot.toLowerCase()}${alias.suffix}`.includes(q.replace(/\s+/g, ''))
        ) {
          results.push({
            id: `chord_${normalizedRoot}_${alias.type}`,
            category: 'chord',
            label: `${normalizedRoot}${alias.suffix === 'maj' ? '' : alias.suffix} — ${normalizedRoot} ${alias.label}`,
            detail: `Explore ${normalizedRoot} ${alias.label} voicings in Chords mode`,
            payload: {
              mode: 'chord',
              rootNote: normalizedRoot,
              chordType: alias.type
            }
          });
        }
      });

      SCALE_SEARCH_ITEMS.forEach(sc => {
        if (rest && (sc.label.toLowerCase().includes(rest) || sc.type.toLowerCase().includes(rest))) {
          results.push({
            id: `scale_${normalizedRoot}_${sc.type}`,
            category: 'scale',
            label: `${normalizedRoot} ${sc.label}`,
            detail: `Explore 5-fret pockets & harmonized pairs in Scales mode`,
            payload: {
              mode: 'scale',
              rootNote: normalizedRoot,
              scaleType: sc.type
            }
          });
        }
      });
    }
  }

  // 4. Copedent Presets
  if (q.length >= 2) {
    Object.entries(COPEDENT_PRESETS).forEach(([key, preset]) => {
      if (
        preset.label.toLowerCase().includes(q) ||
        preset.neck.toLowerCase().includes(q)
      ) {
        results.push({
          id: `preset_${key}`,
          category: 'preset',
          label: `Load Copedent: ${preset.label}`,
          detail: `${preset.neck.toUpperCase()} Neck Artist Setup`,
          payload: {
            neck: preset.neck as NeckType,
            presetKey: key
          }
        });
      }
    });
  }

  // Deduplicate by id and cap at 14 results
  const seen = new Set<string>();
  return results.filter(item => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  }).slice(0, 14);
}

export function buildHighlightedFretboardGripCandidate(params: {
  activeMode: WorkstationMode;
  psg: PedalSteelGuitar;
  highlightedFret: number;
  activeGripOverride: GripCandidate | null;
  selectedGripStrings: Record<number, number>;
  mutedStrings: Set<number>;
  musicalObject: any;
  activeChord?: any;
}): GripCandidate {
  const {
    activeMode,
    psg,
    highlightedFret,
    activeGripOverride,
    selectedGripStrings,
    mutedStrings,
    musicalObject,
    activeChord
  } = params;

  const numStrings = psg.notes.length;
  const mechList = Object.keys(psg.actuated).filter(m => psg.actuated[m]);
  const mechLabel = mechList.join(' + ') || 'Open';

  // 1. In Grip Lab (gripanalyzer), the highlighted notes on the fretboard are the user's selectedGripStrings
  if (activeMode === 'gripanalyzer') {
    const strings: (string | number)[] = Array(numStrings).fill(0);
    const stringFrets: (number | null)[] = Array(numStrings).fill(null);
    const notesData: any[] = Array(numStrings).fill(null);
    let bassStringIdx = 0;

    Object.entries(selectedGripStrings).forEach(([sKey, fVal]) => {
      const sIdx = parseInt(sKey, 10);
      if (sIdx >= 0 && sIdx < numStrings && !mutedStrings.has(sIdx)) {
        const cellD = psg.getNoteAt(sIdx, fVal);
        const role = musicalObject ? (musicalObject.contains(cellD) || 'R') : 'R';
        strings[sIdx] = role;
        stringFrets[sIdx] = fVal;
        notesData[sIdx] = cellD;
        if (sIdx > bassStringIdx) bassStringIdx = sIdx;
      }
    });

    return {
      fret: highlightedFret,
      mechList,
      mechLabel,
      strings,
      stringFrets,
      bassStringIdx,
      notesData,
      chord: activeChord
    };
  }

  // 2. If a specific Voicing/Grip Card is latched on the fretboard, use its exact highlighted strings
  if (activeGripOverride && Array.isArray(activeGripOverride.strings)) {
    const filteredStrings = activeGripOverride.strings.map((role, sIdx) =>
      mutedStrings.has(sIdx) ? 0 : role
    );
    return {
      ...activeGripOverride,
      strings: filteredStrings
    };
  }

  // 3. Otherwise, stamp ONLY the highlighted notes at highlightedFret (where musicalObject.contains(cellD) is truthy)
  const notesData = psg.getNotesAt(highlightedFret);
  const strings: (string | number)[] = notesData.map((d, sIdx) => {
    if (mutedStrings.has(sIdx) || !d?.note) return 0;
    return musicalObject ? musicalObject.contains(d) : 0;
  });
  const stringFrets: (number | null)[] = strings.map(role => (role ? highlightedFret : null));
  let bassStringIdx = 0;
  strings.forEach((role, sIdx) => {
    if (role) bassStringIdx = sIdx;
  });

  return {
    fret: highlightedFret,
    mechList,
    mechLabel,
    strings,
    stringFrets,
    bassStringIdx,
    notesData,
    chord: activeMode === 'scale' ? undefined : activeChord
  };
}

