import { ChordSlot, GripCandidate, NeckType, TabStep, WorkstationMode } from '../types/pedalSteel';
import { Chord, CHROMATIC_SHARP, PedalSteelGuitar } from './musicTheory';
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
    recommendedConsoleMode: 'three_bay',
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
    recommendedConsoleMode: 'three_bay',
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
    density: 'studio',
    consoleMode: 'three_bay',
    fretboardCollapsed: false
  },
  {
    id: 'learn_scales',
    title: 'Explore Scales & 5-Fret Pockets',
    subtitle: 'Play stationary scale boxes and harmonized 2-string country/swing pairs',
    badgeText: 'Scales',
    targetMode: 'scale',
    density: 'studio',
    consoleMode: 'three_bay',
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
  _density?: WorkspaceDensityMode
): {
  consoleMode: ConsoleLayoutMode;
  fretboardCollapsed: boolean;
} {
  const meta = MODE_UX_METADATA[mode];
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

/**
 * Extracts a `{ [stringIdx]: fret }` map for Grip Lab (`selectedGripStrings`)
 * from any `GripCandidate` (only including strings that are actually highlighted).
 */
export function extractGripStringsMapFromCandidate(
  candidate: GripCandidate
): Record<number, number> {
  const map: Record<number, number> = {};
  if (!candidate || !Array.isArray(candidate.strings)) return map;

  candidate.strings.forEach((role, sIdx) => {
    if (role !== 0 && role !== '' && role !== null && role !== undefined) {
      const f =
        candidate.stringFrets &&
        candidate.stringFrets[sIdx] !== null &&
        candidate.stringFrets[sIdx] !== undefined
          ? candidate.stringFrets[sIdx]!
          : candidate.fret;
      map[sIdx] = f;
    }
  });
  return map;
}

/**
 * Builds a `ChordSlot` for Progression Lab that locks/pins the exact `GripCandidate`
 * voicing (fret, pedals/levers, and highlighted strings) at that slot.
 */
export function buildChordSlotFromGripCandidate(
  candidate: GripCandidate,
  fallbackRoot: string,
  fallbackType: string,
  fallbackBass = 'R'
): ChordSlot {
  const ch = candidate?.chord;
  const root = ch?.rootName || fallbackRoot || 'C';
  const type = ch?.typeName || ch?.type || fallbackType || 'M';
  const rawBass = ch?.bassSpec || ch?.bassFilter || fallbackBass || 'R';
  const bass = rawBass === 'any' ? 'R' : rawBass;

  const hasHighlightedStrings =
    Array.isArray(candidate?.strings) && candidate.strings.some(Boolean);

  return {
    root,
    type,
    bass,
    lockedGrip: hasHighlightedStrings
      ? {
          fret: candidate.fret,
          maxFret: candidate.maxFret,
          isSlant: candidate.isSlant,
          slantSpan: candidate.slantSpan,
          mechList: [...(candidate.mechList || [])],
          mechLabel: candidate.mechLabel || 'Open',
          strings: [...candidate.strings],
          stringFrets: candidate.stringFrets ? [...candidate.stringFrets] : candidate.strings.map(r => (r ? candidate.fret : null)),
          bassStringIdx: candidate.bassStringIdx ?? 0,
          bassMidi: candidate.bassMidi,
          notesData: candidate.notesData,
          chord: candidate.chord
        }
      : undefined
  };
}

/**
 * Converts a `TabStep` (e.g. the active cursor beat in Tab Writer) into a `GripCandidate`
 * so it can be transported to Grip Lab, Progression Lab, or Chords Explorer.
 */
export function buildGripCandidateFromTabStep(params: {
  step: TabStep | undefined;
  psg: PedalSteelGuitar;
  defaultFret: number;
  activeChord?: any;
}): GripCandidate {
  const { step, psg, defaultFret, activeChord } = params;
  const numStrings = psg.notes.length;
  const strings: (string | number)[] = Array(numStrings).fill(0);
  const stringFrets: (number | null)[] = Array(numStrings).fill(null);
  const notesData: any[] = Array(numStrings).fill(null);
  const mechSet = new Set<string>();
  let bassStringIdx = 0;
  let minFret: number | null = null;

  if (step && step.type === 'note' && step.notes) {
    Object.entries(step.notes).forEach(([sKey, noteObj]) => {
      const sIdx = parseInt(sKey, 10);
      if (sIdx >= 0 && sIdx < numStrings && noteObj) {
        strings[sIdx] = 'R';
        stringFrets[sIdx] = noteObj.fret;
        if (minFret === null || noteObj.fret < minFret) {
          minFret = noteObj.fret;
        }
        (noteObj.mechs || []).forEach(m => mechSet.add(m));
        if (sIdx > bassStringIdx) bassStringIdx = sIdx;
      }
    });
  }

  const mechList = Array.from(mechSet);
  const mechLabel = mechList.join(' + ') || 'Open';
  const fret = minFret !== null ? minFret : defaultFret;

  const tempPsg = psg.getCopy();
  const act: Record<string, boolean> = {};
  mechList.forEach(m => {
    act[m] = true;
  });
  tempPsg.applyActuatedState(act);

  strings.forEach((role, sIdx) => {
    if (role && stringFrets[sIdx] !== null) {
      notesData[sIdx] = tempPsg.getNoteAt(sIdx, stringFrets[sIdx]!);
    }
  });

  return {
    fret,
    mechList,
    mechLabel,
    strings,
    stringFrets,
    bassStringIdx,
    notesData,
    chord: activeChord
  };
}

/**
 * Formats a concise human-readable summary of the currently highlighted element
 * for display in the `WorkflowPipelineBar` Selection Carrier.
 */
export function formatHighlightedSelectionSummary(params: {
  activeMode: WorkstationMode;
  candidate: GripCandidate;
  activeContextLabel: string;
  activeTabStep?: TabStep;
  tabCursorIdx?: number;
  progressionCount?: number;
  activeProgressionStepLabel?: string;
}): {
  sourceBadge: string;
  summaryText: string;
  stringBadges: string;
  noteCount: number;
} {
  const {
    activeMode,
    candidate,
    activeContextLabel,
    activeTabStep,
    tabCursorIdx = 0,
    progressionCount = 0,
    activeProgressionStepLabel
  } = params;

  const activeStringNumbers: number[] = [];
  if (candidate && Array.isArray(candidate.strings)) {
    candidate.strings.forEach((role, sIdx) => {
      if (role !== 0 && role !== '' && role !== null && role !== undefined) {
        activeStringNumbers.push(sIdx + 1);
      }
    });
  }

  const noteCount = activeStringNumbers.length;
  const stringBadges =
    noteCount > 0
      ? `S${activeStringNumbers.join(', S')}`
      : 'No strings highlighted';

  const fretAndMech = `Fret ${candidate?.fret ?? 0} (${candidate?.mechLabel || 'Open'})`;

  if (activeMode === 'gripanalyzer') {
    const lensName = candidate?.chord?.name || activeContextLabel || 'Custom Grip';
    return {
      sourceBadge: 'Grip Lab Selection',
      summaryText: `${lensName} · ${fretAndMech}`,
      stringBadges: `${noteCount} ${noteCount === 1 ? 'note' : 'notes'} [${stringBadges}]`,
      noteCount
    };
  }

  if (activeMode === 'tabwriter') {
    const label = activeTabStep?.chordLabel || activeContextLabel || 'Tab Beat';
    return {
      sourceBadge: `Tab Beat #${tabCursorIdx + 1}`,
      summaryText: `${label} · ${fretAndMech}`,
      stringBadges: `${noteCount} ${noteCount === 1 ? 'note' : 'notes'} [${stringBadges}]`,
      noteCount
    };
  }

  if (activeMode === 'progression') {
    return {
      sourceBadge: 'Progression Voicing',
      summaryText: activeProgressionStepLabel
        ? `${activeProgressionStepLabel} · ${fretAndMech}`
        : `${progressionCount} Chords · ${fretAndMech}`,
      stringBadges: `${noteCount} ${noteCount === 1 ? 'note' : 'notes'} [${stringBadges}]`,
      noteCount
    };
  }

  if (activeMode === 'nnschart') {
    return {
      sourceBadge: 'Chart Selection',
      summaryText: `${activeContextLabel} · ${fretAndMech}`,
      stringBadges: `${noteCount} ${noteCount === 1 ? 'note' : 'notes'} [${stringBadges}]`,
      noteCount
    };
  }

  if (activeMode === 'righthand') {
    return {
      sourceBadge: 'Picking Voicing',
      summaryText: `${activeContextLabel} · ${fretAndMech}`,
      stringBadges: `${noteCount} ${noteCount === 1 ? 'note' : 'notes'} [${stringBadges}]`,
      noteCount
    };
  }

  return {
    sourceBadge: activeMode === 'scale' ? 'Highlighted Scale Notes' : 'Highlighted Voicing',
    summaryText: `${activeContextLabel} · ${fretAndMech}`,
    stringBadges: `${noteCount} ${noteCount === 1 ? 'note' : 'notes'} [${stringBadges}]`,
    noteCount
  };
}

/**
 * When Progression Lab is frozen on a selected slot, clicking a cell `(stringIdx, fret)`
 * on the main Fretboard activates, deactivates, or alters that string's voice in the slot's grip.
 */
export function toggleProgressionStepVoiceAtCell(params: {
  currentGrip: GripCandidate;
  slot: ChordSlot;
  stringIdx: number;
  fret: number;
  psg: PedalSteelGuitar;
}): { nextGrip: GripCandidate; action: 'activated' | 'deactivated' } {
  const { currentGrip, slot, stringIdx, fret, psg } = params;
  const numStrings = psg.notes.length;
  const slotChord = new Chord(slot.root, slot.type, slot.bass);

  const strings: (string | number)[] = Array.from(
    { length: numStrings },
    (_, i) => currentGrip.strings?.[i] || 0
  );
  const stringFrets: (number | null)[] = Array.from({ length: numStrings }, (_, i) => {
    if (!strings[i]) return null;
    return currentGrip.stringFrets?.[i] !== null && currentGrip.stringFrets?.[i] !== undefined
      ? currentGrip.stringFrets![i]!
      : currentGrip.fret;
  });
  const notesData: any[] = Array.from(
    { length: numStrings },
    (_, i) => currentGrip.notesData?.[i] || (strings[i] && stringFrets[i] !== null ? psg.getNoteAt(i, stringFrets[i]!) : null)
  );

  const wasActiveAtSameFret = Boolean(strings[stringIdx]) && stringFrets[stringIdx] === fret;
  let action: 'activated' | 'deactivated';

  if (wasActiveAtSameFret) {
    strings[stringIdx] = 0;
    stringFrets[stringIdx] = null;
    notesData[stringIdx] = null;
    action = 'deactivated';
  } else {
    const cellD = psg.getNoteAt(stringIdx, fret);
    const role = slotChord.contains(cellD) || 'R';
    strings[stringIdx] = role;
    stringFrets[stringIdx] = fret;
    notesData[stringIdx] = cellD;
    action = 'activated';
  }

  const activeFrets = stringFrets.filter((f): f is number => f !== null);
  const minFret = activeFrets.length > 0 ? Math.min(...activeFrets) : fret;
  const maxFret = activeFrets.length > 0 ? Math.max(...activeFrets) : fret;
  const isSlant = maxFret > minFret;
  const slantSpan = maxFret - minFret;

  let bassStringIdx = 0;
  strings.forEach((r, sIdx) => {
    if (r) bassStringIdx = sIdx;
  });
  const bassMidi = notesData[bassStringIdx]?.note?.num;

  const mechList = Object.keys(psg.actuated).filter(m => psg.actuated[m]);
  const mechLabel = mechList.join(' + ') || 'Open';

  return {
    action,
    nextGrip: {
      ...currentGrip,
      fret: minFret,
      maxFret,
      isSlant,
      slantSpan,
      mechList,
      mechLabel,
      strings,
      stringFrets,
      notesData,
      bassStringIdx,
      bassMidi,
      chord: slotChord
    }
  };
}

/**
 * When Progression Lab is frozen on a selected slot and the user toggles a pedal or knee lever,
 * updates the slot's grip with the new pedal/lever state and re-evaluates all active voices.
 */
export function applyPedalChangeToProgressionGrip(params: {
  currentGrip: GripCandidate;
  slot: ChordSlot;
  psg: PedalSteelGuitar;
}): GripCandidate {
  const { currentGrip, slot, psg } = params;
  const numStrings = psg.notes.length;
  const slotChord = new Chord(slot.root, slot.type, slot.bass);
  const mechList = Object.keys(psg.actuated).filter(m => psg.actuated[m]);
  const mechLabel = mechList.join(' + ') || 'Open';

  const strings: (string | number)[] = Array(numStrings).fill(0);
  const stringFrets: (number | null)[] = Array(numStrings).fill(null);
  const notesData: any[] = Array(numStrings).fill(null);
  let bassStringIdx = 0;

  for (let sIdx = 0; sIdx < numStrings; sIdx++) {
    if (currentGrip.strings?.[sIdx]) {
      const f =
        currentGrip.stringFrets?.[sIdx] !== null && currentGrip.stringFrets?.[sIdx] !== undefined
          ? currentGrip.stringFrets[sIdx]!
          : currentGrip.fret;
      const cellD = psg.getNoteAt(sIdx, f);
      const role = slotChord.contains(cellD) || 'R';
      strings[sIdx] = role;
      stringFrets[sIdx] = f;
      notesData[sIdx] = cellD;
      bassStringIdx = sIdx;
    }
  }

  const bassMidi = notesData[bassStringIdx]?.note?.num;

  return {
    ...currentGrip,
    mechList,
    mechLabel,
    strings,
    stringFrets,
    notesData,
    bassStringIdx,
    bassMidi,
    chord: slotChord
  };
}

/**
 * When Progression Lab is frozen on a selected slot and the user clicks a Fret header on the Fretboard,
 * slides the active voicing to `targetFret` while preserving the active string mask and pedals.
 */
export function slideProgressionGripToFret(params: {
  currentGrip: GripCandidate;
  slot: ChordSlot;
  targetFret: number;
  psg: PedalSteelGuitar;
}): GripCandidate {
  const { currentGrip, slot, targetFret, psg } = params;
  const numStrings = psg.notes.length;
  const slotChord = new Chord(slot.root, slot.type, slot.bass);
  const delta = targetFret - (currentGrip.fret || 0);
  const mechList = Object.keys(psg.actuated).filter(m => psg.actuated[m]);
  const mechLabel = mechList.join(' + ') || 'Open';

  const strings: (string | number)[] = Array(numStrings).fill(0);
  const stringFrets: (number | null)[] = Array(numStrings).fill(null);
  const notesData: any[] = Array(numStrings).fill(null);
  let bassStringIdx = 0;

  for (let sIdx = 0; sIdx < numStrings; sIdx++) {
    if (currentGrip.strings?.[sIdx]) {
      const origFret =
        currentGrip.stringFrets?.[sIdx] !== null && currentGrip.stringFrets?.[sIdx] !== undefined
          ? currentGrip.stringFrets[sIdx]!
          : currentGrip.fret;
      const nextF = Math.max(0, Math.min(24, origFret + delta));
      const cellD = psg.getNoteAt(sIdx, nextF);
      const role = slotChord.contains(cellD) || 'R';
      strings[sIdx] = role;
      stringFrets[sIdx] = nextF;
      notesData[sIdx] = cellD;
      bassStringIdx = sIdx;
    }
  }

  const activeFrets = stringFrets.filter((f): f is number => f !== null);
  const minFret = activeFrets.length > 0 ? Math.min(...activeFrets) : targetFret;
  const maxFret = activeFrets.length > 0 ? Math.max(...activeFrets) : targetFret;
  const bassMidi = notesData[bassStringIdx]?.note?.num;

  return {
    ...currentGrip,
    fret: minFret,
    maxFret,
    isSlant: maxFret > minFret,
    slantSpan: maxFret - minFret,
    mechList,
    mechLabel,
    strings,
    stringFrets,
    notesData,
    bassStringIdx,
    bassMidi,
    chord: slotChord
  };
}


