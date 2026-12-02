import { ChordSlot, GripCandidate, NeckType, TabStep, WorkstationMode } from '../types/pedalSteel';
import { Chord, CHROMATIC_SHARP, Note, PedalSteelGuitar, chordSlotToNnsItem, getChromaticScaleForKey, normalizeSmartKeyRoot, parseChordSymbolToken } from './musicTheory';
import { getChromaticDegreeMeta } from './chartStudioEngine';
import { COPEDENT_PRESETS } from '../constants/copedents';

export type WorkspaceDensityMode = 'focused' | 'studio';
export type ConsoleLayoutMode = 'compact' | 'two_bay' | 'three_bay' | 'hidden';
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
    label: 'Chord Atlas',
    shortLabel: 'Chord Atlas',
    pillar: 'explore',
    shortcut: 'Alt+1',
    tagline: 'Open, pedal, knee-lever, and bar-slant chord voicings across every fret',
    quickStartTip: 'Pick a root and chord quality, then select any voicing card to hear it and watch the pedals engage.',
    recommendedConsoleMode: 'three_bay',
    defaultFretboardCollapsed: false,
    horizontalLinks: [
      { targetMode: 'gripanalyzer', actionLabel: 'Open in Chord Identifier', description: 'Analyze intervals & alternate roots' },
      { targetMode: 'progression', actionLabel: 'To Voice-Leading Studio', description: 'Build a voice-led chord sequence' },
      { targetMode: 'nnschart', actionLabel: 'To Nashville Charts', description: 'Stamp active grip into a Nashville chart' },
      { targetMode: 'tabwriter', actionLabel: 'To Tab & Staff Studio', description: 'Append active grip to tablature score' }
    ]
  },
  scale: {
    id: 'scale',
    label: 'Scale Maps',
    shortLabel: 'Scale Maps',
    pillar: 'explore',
    shortcut: 'Alt+2',
    tagline: 'Stationary 5-fret pockets, twin-string harmonies, and full-neck scale maps',
    quickStartTip: 'Choose a scale or mode and switch between 5-fret stationary pockets and harmonized string pairs.',
    recommendedConsoleMode: 'three_bay',
    defaultFretboardCollapsed: false,
    horizontalLinks: [
      { targetMode: 'chord', actionLabel: 'Open in Chord Atlas', description: 'View chord voicings in the same root key' },
      { targetMode: 'tabwriter', actionLabel: 'To Tab & Staff Studio', description: 'Transcribe scale runs into tablature' }
    ]
  },
  gripanalyzer: {
    id: 'gripanalyzer',
    label: 'Chord Identifier',
    shortLabel: 'Chord Identifier',
    pillar: 'explore',
    shortcut: 'Alt+3',
    tagline: 'Tap any combination of strings and pedals to identify the chord & alternate roots',
    quickStartTip: 'Tap two or more string cells on the neck while toggling pedals to identify every matching chord.',
    recommendedConsoleMode: 'compact',
    defaultFretboardCollapsed: false,
    horizontalLinks: [
      { targetMode: 'tabwriter', actionLabel: 'Send to Tab & Staff Studio', description: 'Send custom grip to tablature' },
      { targetMode: 'nnschart', actionLabel: 'Send to Nashville Charts', description: 'Stamp custom grip onto a lead sheet' }
    ]
  },
  progression: {
    id: 'progression',
    label: 'Voice-Leading Studio',
    shortLabel: 'Voice-Leading Studio',
    pillar: 'arrange',
    shortcut: 'Alt+4',
    tagline: 'Connect chord progressions with minimal bar movement & common-tone pivots',
    quickStartTip: 'Click any chord step to listen to its voice-led grip, or export the progression to Nashville Charts or Tab & Staff Studio.',
    recommendedConsoleMode: 'compact',
    defaultFretboardCollapsed: false,
    horizontalLinks: [
      { targetMode: 'nnschart', actionLabel: 'Send to Nashville Charts', description: 'Convert progression into a Nashville Number chart' },
      { targetMode: 'tabwriter', actionLabel: 'Send to Tab & Staff Studio', description: 'Send voice-led grips to multi-string tablature' }
    ]
  },
  nnschart: {
    id: 'nnschart',
    label: 'Nashville Charts',
    shortLabel: 'Nashville Charts',
    pillar: 'arrange',
    shortcut: 'Alt+5',
    tagline: 'Write, transpose, audition, and print Nashville Number System studio charts',
    quickStartTip: 'Click any bar to type Nashville numbers, audition its voicing on the neck, or open the Studio Keypad.',
    recommendedConsoleMode: 'compact',
    defaultFretboardCollapsed: true,
    horizontalLinks: [
      { targetMode: 'progression', actionLabel: 'Send to Voice-Leading Studio', description: 'Optimize voice leading for this chart' },
      { targetMode: 'tabwriter', actionLabel: 'Send to Tab & Staff Studio', description: 'Generate playable pedal steel tab from chart' }
    ]
  },
  tabwriter: {
    id: 'tabwriter',
    label: 'Tab & Staff Studio',
    shortLabel: 'Tab & Staff Studio',
    pillar: 'arrange',
    shortcut: 'Alt+6',
    tagline: 'Compose synced Grand Staff notation & 10/12-string pedal steel tablature',
    quickStartTip: 'Select a note duration and tap strings on the neck, click a staff line, or type fret numbers into the tab.',
    recommendedConsoleMode: 'compact',
    defaultFretboardCollapsed: false,
    horizontalLinks: [
      { targetMode: 'nnschart', actionLabel: 'Send to Nashville Charts', description: 'Embed active phrase into a Nashville chart bar' },
      { targetMode: 'chord', actionLabel: 'Open Chord Atlas', description: 'Browse chord voicings to stamp into score' }
    ]
  },
  righthand: {
    id: 'righthand',
    label: 'Picking Studio',
    shortLabel: 'Picking Studio',
    pillar: 'practice',
    shortcut: 'Alt+7',
    tagline: 'T-I-M-R right-hand roll permutations with animated string lanes & tempo click',
    quickStartTip: 'Choose a 4- or 5-string grip and practice right-hand picking patterns with synchronized click playback.',
    recommendedConsoleMode: 'compact',
    defaultFretboardCollapsed: true,
    horizontalLinks: [
      { targetMode: 'tabwriter', actionLabel: 'Send to Tab & Staff Studio', description: 'Send picking roll pattern to Tab & Staff Studio' }
    ]
  },
  quiz: {
    id: 'quiz',
    label: 'Ear & Neck Trainer',
    shortLabel: 'Ear & Neck Trainer',
    pillar: 'practice',
    shortcut: 'Alt+8',
    tagline: 'Guided workouts for intervals, Nashville numbers, copedent pulls, and neck fluency',
    quickStartTip: 'Select a training track and interact directly with the neck, pedals, and response boards.',
    recommendedConsoleMode: 'compact',
    defaultFretboardCollapsed: false,
    horizontalLinks: [
      { targetMode: 'chord', actionLabel: 'Open Chord Atlas', description: 'Return to interactive neck & chord browser' }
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
    title: 'Write a Nashville Chart or Tab Score',
    subtitle: 'Arrange lead sheets in Nashville Charts or compose synced staff & tab in Tab & Staff Studio',
    badgeText: 'Compose',
    targetMode: 'nnschart',
    density: 'focused',
    consoleMode: 'compact',
    fretboardCollapsed: true
  },
  {
    id: 'practice_ear_picking',
    title: 'Ear & Neck Training or Picking Drills',
    subtitle: 'Train intervals, Nashville numbers, and copedent pulls or practice rolls in Picking Studio',
    badgeText: 'Practice',
    targetMode: 'quiz',
    density: 'focused',
    consoleMode: 'compact',
    fretboardCollapsed: false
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
            detail: `Explore ${normalizedRoot} ${alias.label} voicings in Chord Atlas`,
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
            detail: `Explore 5-fret pockets & harmonized pairs in Scale Maps`,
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
  let bassStringIdx = -1;
  let lowestMidi = Infinity;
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
      const cellD = tempPsg.getNoteAt(sIdx, stringFrets[sIdx]!);
      notesData[sIdx] = cellD;
      if (cellD?.note && cellD.note.num < lowestMidi) {
        lowestMidi = cellD.note.num;
        bassStringIdx = sIdx;
      }
    }
  });

  // Resolve chord lens from step.chordLabel or analyzed voicing so interval roles (R, M3, P5, m7) render on neck
  let resolvedChord = activeChord;
  if (step?.chordLabel) {
    const cleanToken = step.chordLabel
      .replace(/^.*\(([^)]+)\)\s*$/, '$1')
      .trim()
      .split(/\s+/)[0];
    const parsed = parseChordSymbolToken(cleanToken, activeChord?.rootName || 'C');
    if (parsed) {
      resolvedChord = new Chord(parsed.root, parsed.type, parsed.bass);
    }
  }

  const preliminaryGrip: GripCandidate = {
    fret,
    mechList,
    mechLabel,
    strings,
    stringFrets,
    bassStringIdx: bassStringIdx >= 0 ? bassStringIdx : 0,
    notesData,
    chord: resolvedChord
  };

  if (!step?.chordLabel && Object.keys(step?.notes || {}).length >= 2) {
    const matches = analyzeGripChordCandidates({
      grip: preliminaryGrip,
      psg,
      keyRoot: activeChord?.rootName || 'C'
    });
    if (matches[0]) {
      resolvedChord = matches[0].chord;
    }
  }

  if (resolvedChord && typeof resolvedChord.contains === 'function') {
    strings.forEach((role, sIdx) => {
      if (role && notesData[sIdx]) {
        strings[sIdx] = resolvedChord.contains(notesData[sIdx]) || 'R';
      }
    });
  }

  return {
    ...preliminaryGrip,
    strings,
    chord: resolvedChord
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

export interface GripChordMatchOption {
  id: string;
  kind: 'direct' | 'implied' | 'bass_context';
  root: string;
  type: string;
  bass: string;
  chordSymbol: string;
  nnsLabel: string;
  romanLabel: string;
  functionalRole: string;
  invLabel: string;
  dropdownLabel: string;
  score: number;
  chord: Chord;
  stringRolesMap?: Record<number, string>;
  contextSummary?: string;
}

const GRIP_MATCH_QUALITIES = [
  'M', 'm', '6', 'm6', '6/9', 'm6/9', 'aug', 'dim', 'dom7', 'M7', 'm7',
  'm7b5', 'dim7', 'm(maj7)', '7sus4', 'dom9', 'maj9', 'm9', 'm11', 'dom13',
  'maj13', 'm13', '13sus4', 'maj7s11', 'maj7s5', '7b5', '7s5', '7b9', '7s9', '7s11', '7alt'
];

const DIATONIC_DEGREE_QUALITIES: Record<string, string[]> = {
  '1': ['M', 'M7', '6', '6/9', 'maj9', 'maj13'],
  '2': ['m', 'm7', 'm6', 'm9', 'm11'],
  '3': ['m', 'm7'],
  '4': ['M', 'M7', '6', '6/9', 'maj9', 'maj7s11'],
  '5': ['M', 'dom7', 'dom9', 'dom13', '7sus4', '13sus4'],
  '6': ['m', 'm7', 'm9'],
  '7': ['dim', 'm7b5', 'dim7']
};

/**
 * Analyzes an active GripCandidate using the same Direct + Rootless/Implied chord engine
 * as Grip Lab, enhanced with contextual harmonic scoring in the key, progression context,
 * or an explicit external Bass / Rhythm Section Context (`bassContextRoot`, `rhythmChordType`).
 */
export function analyzeGripChordCandidates(params: {
  grip: GripCandidate;
  psg: PedalSteelGuitar;
  keyRoot?: string;
  currentSlot?: ChordSlot;
  prevSlot?: ChordSlot;
  nextSlot?: ChordSlot;
  bassContextRoot?: string | null;
  rhythmChordType?: string | null;
}): GripChordMatchOption[] {
  const {
    grip,
    psg,
    keyRoot = 'C',
    currentSlot,
    prevSlot,
    nextSlot,
    bassContextRoot,
    rhythmChordType
  } = params;
  const tempPsg = psg.getCopy();
  const act: Record<string, boolean> = {};
  (grip.mechList || []).forEach(m => {
    act[m] = true;
  });
  tempPsg.applyActuatedState(act);

  const numStrings = tempPsg.notes.length;
  const activeEntries: { stringIdx: number; fret: number; note: Note; cellData: any }[] = [];

  for (let sIdx = 0; sIdx < numStrings; sIdx++) {
    if (grip.strings?.[sIdx]) {
      const f =
        grip.stringFrets?.[sIdx] !== null && grip.stringFrets?.[sIdx] !== undefined
          ? grip.stringFrets[sIdx]!
          : grip.fret;
      const cellD = tempPsg.getNoteAt(sIdx, f);
      if (cellD?.note) {
        activeEntries.push({
          stringIdx: sIdx,
          fret: f,
          note: cellD.note as Note,
          cellData: cellD
        });
      }
    }
  }

  if (activeEntries.length === 0) return [];

  let bassEntry = activeEntries[0];
  activeEntries.forEach(e => {
    if (e.note.num < bassEntry.note.num) {
      bassEntry = e;
    }
  });

  // Single-note fallback when no external bass context is provided
  if (activeEntries.length === 1 && !bassContextRoot) {
    const rName = activeEntries[0].note.getName();
    const c = new Chord(rName, 'M', 'R');
    const nns = chordSlotToNnsItem({ root: rName, type: 'M', bass: 'R' }, keyRoot);
    const degMeta = getChromaticDegreeMeta(nns.degree, nns.quality);
    const nnsLabel = `${nns.degree}${nns.quality}`;
    return [
      {
        id: `direct:${rName}:M:R`,
        kind: 'direct',
        root: rName,
        type: 'M',
        bass: 'R',
        chordSymbol: c.name,
        nnsLabel,
        romanLabel: degMeta.romanLabel,
        functionalRole: degMeta.functionalRole,
        invLabel: 'Root Note',
        dropdownLabel: `${c.name} — ${nnsLabel} (${degMeta.romanLabel} · ${degMeta.functionalRole})`,
        score: 50,
        chord: c,
        stringRolesMap: { [activeEntries[0].stringIdx]: 'R' }
      }
    ];
  }

  const uniquePCs = [...new Set(activeEntries.map(e => e.note.getPitchClass()))];
  const directOptions: GripChordMatchOption[] = [];
  const impliedOptions: GripChordMatchOption[] = [];
  const bassContextOptions: GripChordMatchOption[] = [];

  const prevRootPC = prevSlot ? Note.pitchClassFromName(prevSlot.root) : null;
  const nextRootPC = nextSlot ? Note.pitchClassFromName(nextSlot.root) : null;
  const currRootPC = currentSlot ? Note.pitchClassFromName(currentSlot.root) : null;

  const computeContextualBonus = (
    rootName: string,
    qual: string,
    bassSpec: string,
    isRootInBass: boolean
  ): { bonus: number; nnsLabel: string; romanLabel: string; functionalRole: string } => {
    const effectiveKey = bassContextRoot || keyRoot;
    const nns = chordSlotToNnsItem({ root: rootName, type: qual, bass: bassSpec }, effectiveKey);
    const degMeta = getChromaticDegreeMeta(nns.degree, nns.quality);
    const nnsLabel = `${nns.degree}${nns.quality}${nns.bassDegree ? `/${nns.bassDegree}` : ''}`;
    let bonus = 0;

    // 1. Diatonic degree & quality in progression key
    if (DIATONIC_DEGREE_QUALITIES[nns.degree]) {
      bonus += 8;
      if (DIATONIC_DEGREE_QUALITIES[nns.degree].includes(qual)) {
        bonus += 12;
      }
    } else if (['dom7', 'dom9', '7b9', '7alt'].includes(qual)) {
      bonus += 6;
    }

    // 2. Root in bass is strongly preferred for unambiguous naming
    if (isRootInBass) {
      bonus += 14;
    }

    const candRootPC = Note.pitchClassFromName(rootName);

    // 3. Continuity with current slot's root when valid
    if (currRootPC !== null && candRootPC === currRootPC) {
      bonus += 7;
    }

    // 4. Functional voice-leading with adjacent progression slots
    if (prevRootPC !== null) {
      const intervalFromPrev = ((prevRootPC - candRootPC) % 12 + 12) % 12;
      if (intervalFromPrev === 7 || intervalFromPrev === 5) bonus += 6;
      else if (intervalFromPrev === 1 || intervalFromPrev === 2 || intervalFromPrev === 10 || intervalFromPrev === 11) bonus += 3;
    }
    if (nextRootPC !== null) {
      const intervalToNext = ((candRootPC - nextRootPC) % 12 + 12) % 12;
      if (intervalToNext === 7) bonus += 8;
      else if (intervalToNext === 5) bonus += 4;
    }

    return {
      bonus,
      nnsLabel,
      romanLabel: degMeta.romanLabel,
      functionalRole: degMeta.functionalRole
    };
  };

  const activeScaleRoots = getChromaticScaleForKey(keyRoot);

  // Evaluate over explicit external Bass / Rhythm Section Context if provided
  if (bassContextRoot && String(bassContextRoot).trim().length > 0) {
    const normBassRoot = Note.globalPreferFlats
      ? getChromaticScaleForKey(bassContextRoot)[Note.pitchClassFromName(bassContextRoot)]
      : normalizeSmartKeyRoot(bassContextRoot);
    const bassRootPC = Note.pitchClassFromName(normBassRoot);
    const combinedPCs = [...new Set([bassRootPC, ...uniquePCs])];

    GRIP_MATCH_QUALITIES.forEach(q => {
      const c = new Chord(normBassRoot, q, 'R');
      const rolesForEntries = activeEntries.map(e => c.contains(e.note));
      if (rolesForEntries.some(r => !r)) return;

      const stringRolesMap: Record<number, string> = {};
      activeEntries.forEach((e, idx) => {
        stringRolesMap[e.stringIdx] = rolesForEntries[idx] as string;
      });

      const presentRoleSet = new Set(['R', ...(rolesForEntries as string[])]);
      const hitEssentials = c.essentialTones.filter(req => presentRoleSet.has(req));
      const totalTonesInDef = c.tones.length;

      if (hitEssentials.length === c.essentialTones.length || (combinedPCs.length <= 3 && hitEssentials.length >= Math.min(2, c.essentialTones.length))) {
        const gripIncludesRoot = uniquePCs.includes(bassRootPC);
        const isExactCompleteChord =
          presentRoleSet.size === totalTonesInDef && hitEssentials.length === c.essentialTones.length;
        const exactCompletenessBonus = isExactCompleteChord ? 65 : presentRoleSet.size === totalTonesInDef ? 26 : 0;
        const basicTriadOr7thBonus = ['M', 'm', 'dom7', 'M7', 'm7', '6', 'm6'].includes(q) ? 18 : 0;
        const rhythmTypeMatchBonus = rhythmChordType && rhythmChordType === q ? 35 : 0;
        const baseScore =
          140 +
          presentRoleSet.size * 24 -
          (totalTonesInDef - presentRoleSet.size) * 14 +
          exactCompletenessBonus +
          basicTriadOr7thBonus +
          rhythmTypeMatchBonus;

        const ctx = computeContextualBonus(normBassRoot, q, 'R', true);
        const roleListStr = activeEntries.map(e => stringRolesMap[e.stringIdx]).join(' · ');
        const invLabel = gripIncludesRoot
          ? `Over ${normBassRoot} Bass (${roleListStr})`
          : isExactCompleteChord
          ? `Complete ${c.name} with Implied ${normBassRoot} Bass (Neck plays ${roleListStr})`
          : `Rootless Upper-Structure over ${normBassRoot} Bass (${roleListStr})`;

        bassContextOptions.push({
          id: `bass_context:${normBassRoot}:${q}:R`,
          kind: 'bass_context',
          root: normBassRoot,
          type: q,
          bass: 'R',
          chordSymbol: c.name,
          nnsLabel: ctx.nnsLabel,
          romanLabel: ctx.romanLabel,
          functionalRole: ctx.functionalRole,
          invLabel,
          dropdownLabel: `${c.name} (Implied ${normBassRoot} Bass + Neck [${roleListStr}])`,
          score: baseScore + ctx.bonus,
          chord: c,
          stringRolesMap,
          contextSummary: gripIncludesRoot
            ? `Functions as ${c.name} over ${normBassRoot} bass (Strings voice ${roleListStr})`
            : `Neck plays ${roleListStr} + Implied ${normBassRoot} Bass → Complete ${c.name} (${Array.from(presentRoleSet).join(' · ')})`
        });
      }
    });
    bassContextOptions.sort((a, b) => b.score - a.score);
  }

  activeScaleRoots.forEach(rName => {
    const rootPCVal = Note.pitchClassFromName(rName);
    const rootPresent = uniquePCs.includes(rootPCVal);

    GRIP_MATCH_QUALITIES.forEach(q => {
      const c = new Chord(rName, q, 'any');
      const rolesForEntries = activeEntries.map(e => c.contains(e.note));
      if (rolesForEntries.some(r => !r)) return;

      const stringRolesMap: Record<number, string> = {};
      activeEntries.forEach((e, idx) => {
        stringRolesMap[e.stringIdx] = rolesForEntries[idx] as string;
      });

      const presentRoleSet = new Set(rolesForEntries);
      const hitEssentials = c.essentialTones.filter(req => presentRoleSet.has(req));
      const totalTonesInDef = c.tones.length;

      const isDirectMatch =
        rootPresent &&
        (hitEssentials.length === c.essentialTones.length ||
          (uniquePCs.length === 2 && presentRoleSet.size === 2 && hitEssentials.length >= 2));

      if (isDirectMatch) {
        const bassRole = c.contains(bassEntry.note);
        const bassNoteName = bassEntry.note.getName();
        const isRootInBass = bassRole === 'R';
        const bassSpec = isRootInBass ? 'R' : `note:${bassNoteName}`;

        let invLabel = 'Root Pos';
        if (bassRole === 'M3' || bassRole === 'm3' || bassRole === 'P4') invLabel = `1st Inv (/${bassNoteName})`;
        else if (bassRole === 'P5' || bassRole === 'd5' || bassRole === 'A5') invLabel = `2nd Inv (/${bassNoteName})`;
        else if (bassRole === 'm7' || bassRole === 'M7' || bassRole === 'd7' || bassRole === 'M6') invLabel = `3rd Inv (/${bassNoteName})`;
        else if (!isRootInBass) invLabel = `/${bassNoteName} Bass`;

        const exactCompletenessBonus = presentRoleSet.size === totalTonesInDef ? 18 : 0;
        const baseScore =
          presentRoleSet.size * 24 -
          (totalTonesInDef - presentRoleSet.size) * 10 +
          exactCompletenessBonus;

        const ctx = computeContextualBonus(rName, q, bassSpec, isRootInBass);
        const fullChord = new Chord(rName, q, bassSpec);
        const score = baseScore + ctx.bonus;

        directOptions.push({
          id: `direct:${rName}:${q}:${bassSpec}`,
          kind: 'direct',
          root: rName,
          type: q,
          bass: bassSpec,
          chordSymbol: fullChord.name,
          nnsLabel: ctx.nnsLabel,
          romanLabel: ctx.romanLabel,
          functionalRole: ctx.functionalRole,
          invLabel,
          dropdownLabel: `${fullChord.name} — ${ctx.nnsLabel} (${ctx.romanLabel} · ${ctx.functionalRole} · ${invLabel})`,
          score,
          chord: fullChord,
          stringRolesMap
        });
      } else if (!rootPresent && uniquePCs.length >= 3) {
        const nonRootEssentials = c.essentialTones.filter(t => t !== 'R');
        const hitNonRoot = nonRootEssentials.filter(req => presentRoleSet.has(req));
        if (hitNonRoot.length === nonRootEssentials.length && presentRoleSet.size >= 3) {
          const bassNoteName = bassEntry.note.getName();
          const bassSpec = `note:${bassNoteName}`;
          const baseChord = new Chord(rName, q, 'any');
          const chordSymbol = `${baseChord.name} (no R)/${bassNoteName}`;
          const invLabel = `Implied Rootless (/${bassNoteName})`;
          const exactRootlessBonus = presentRoleSet.size === totalTonesInDef - 1 ? 12 : 0;
          const baseScore =
            presentRoleSet.size * 18 -
            (totalTonesInDef - presentRoleSet.size) * 8 +
            exactRootlessBonus -
            22;
          const ctx = computeContextualBonus(rName, q, bassSpec, false);
          const score = baseScore + ctx.bonus;

          impliedOptions.push({
            id: `implied:${rName}:${q}:${bassSpec}`,
            kind: 'implied',
            root: rName,
            type: q,
            bass: bassSpec,
            chordSymbol,
            nnsLabel: ctx.nnsLabel,
            romanLabel: ctx.romanLabel,
            functionalRole: ctx.functionalRole,
            invLabel,
            dropdownLabel: `${chordSymbol} — ${ctx.nnsLabel} (${ctx.romanLabel} · ${ctx.functionalRole} · Implied)`,
            score,
            chord: baseChord,
            stringRolesMap
          });
        }
      }
    });
  });

  directOptions.sort((a, b) => b.score - a.score);
  impliedOptions.sort((a, b) => b.score - a.score);

  return [
    ...bassContextOptions.slice(0, 6),
    ...directOptions.slice(0, 12),
    ...impliedOptions.slice(0, 8)
  ];
}

/**
 * Applies a chosen GripChordMatchOption (from either automatic context naming or the user's dropdown)
 * to a ChordSlot and its locked GripCandidate, updating the slot's root/type/bass/customChordLabel
 * and re-evaluating each active string's harmonic interval role (`R`, `M3`, `P5`, `m7`, etc.).
 */
export function applyGripChordOptionToSlotAndGrip(params: {
  slot: ChordSlot;
  grip: GripCandidate;
  option: GripChordMatchOption;
  psg: PedalSteelGuitar;
}): { nextSlot: ChordSlot; nextGrip: GripCandidate } {
  const { slot, grip, option, psg } = params;
  const tempPsg = psg.getCopy();
  const act: Record<string, boolean> = {};
  (grip.mechList || []).forEach(m => {
    act[m] = true;
  });
  tempPsg.applyActuatedState(act);

  const lensChord = new Chord(option.root, option.type, 'any');
  const displayChord =
    option.kind === 'implied'
      ? lensChord
      : new Chord(option.root, option.type, option.bass);

  const numStrings = tempPsg.notes.length;
  const strings: (string | number)[] = Array(numStrings).fill(0);
  const stringFrets: (number | null)[] = Array(numStrings).fill(null);
  const notesData: any[] = Array(numStrings).fill(null);
  let bassStringIdx = 0;
  let lowestMidi = Infinity;

  for (let sIdx = 0; sIdx < numStrings; sIdx++) {
    if (grip.strings?.[sIdx]) {
      const f =
        grip.stringFrets?.[sIdx] !== null && grip.stringFrets?.[sIdx] !== undefined
          ? grip.stringFrets[sIdx]!
          : grip.fret;
      const cellD = tempPsg.getNoteAt(sIdx, f);
      const role = lensChord.contains(cellD) || 'R';
      strings[sIdx] = role;
      stringFrets[sIdx] = f;
      notesData[sIdx] = cellD;
      if (cellD?.note && cellD.note.num < lowestMidi) {
        lowestMidi = cellD.note.num;
        bassStringIdx = sIdx;
      }
    }
  }

  const nextGrip: GripCandidate = {
    ...grip,
    strings,
    stringFrets,
    notesData,
    bassStringIdx,
    bassMidi: notesData[bassStringIdx]?.note?.num,
    chord: displayChord
  };

  const nextSlot: ChordSlot = {
    ...slot,
    root: option.root,
    type: option.type,
    bass: option.bass,
    customChordLabel: option.kind === 'implied' ? option.chordSymbol : undefined,
    lockedGrip: nextGrip
  };

  return { nextSlot, nextGrip };
}

/**
 * Evaluates an altered GripCandidate in the context of the progression and automatically
 * updates the ChordSlot's chord name/function to the highest-scoring logical match.
 */
export function syncSlotChordFromAlteredGrip(params: {
  grip: GripCandidate;
  slot: ChordSlot;
  psg: PedalSteelGuitar;
  keyRoot?: string;
  prevSlot?: ChordSlot;
  nextSlot?: ChordSlot;
}): {
  nextSlot: ChordSlot;
  nextGrip: GripCandidate;
  candidates: GripChordMatchOption[];
} {
  const { grip, slot, psg, keyRoot = 'C', prevSlot, nextSlot } = params;
  const candidates = analyzeGripChordCandidates({
    grip,
    psg,
    keyRoot,
    currentSlot: slot,
    prevSlot,
    nextSlot
  });

  if (candidates.length > 0) {
    const best = candidates[0];
    const applied = applyGripChordOptionToSlotAndGrip({
      slot,
      grip,
      option: best,
      psg
    });
    return {
      nextSlot: applied.nextSlot,
      nextGrip: applied.nextGrip,
      candidates
    };
  }

  return {
    nextSlot: { ...slot, lockedGrip: grip },
    nextGrip: grip,
    candidates: []
  };
}

/**
 * When Progression Lab is frozen on a selected slot, clicking a cell `(stringIdx, fret)`
 * on the main Fretboard activates, deactivates, or alters that string's voice in the slot's grip
 * and re-identifies the slot's chord name/function in the progression context.
 */
export function toggleProgressionStepVoiceAtCell(params: {
  currentGrip: GripCandidate;
  slot: ChordSlot;
  stringIdx: number;
  fret: number;
  psg: PedalSteelGuitar;
  keyRoot?: string;
  prevSlot?: ChordSlot;
  nextSlot?: ChordSlot;
}): {
  nextGrip: GripCandidate;
  nextSlot: ChordSlot;
  candidates: GripChordMatchOption[];
  action: 'activated' | 'deactivated';
} {
  const { currentGrip, slot, stringIdx, fret, psg, keyRoot = 'C', prevSlot, nextSlot } = params;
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
    (_, i) =>
      currentGrip.notesData?.[i] ||
      (strings[i] && stringFrets[i] !== null ? psg.getNoteAt(i, stringFrets[i]!) : null)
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

  const rawGrip: GripCandidate = {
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
  };

  const synced = syncSlotChordFromAlteredGrip({
    grip: rawGrip,
    slot,
    psg,
    keyRoot,
    prevSlot,
    nextSlot
  });

  return {
    action,
    nextGrip: synced.nextGrip,
    nextSlot: synced.nextSlot,
    candidates: synced.candidates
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
  keyRoot?: string;
  prevSlot?: ChordSlot;
  nextSlot?: ChordSlot;
}): GripCandidate {
  const { currentGrip, slot, psg, keyRoot = 'C', prevSlot, nextSlot } = params;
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

  const rawGrip: GripCandidate = {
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

  return syncSlotChordFromAlteredGrip({
    grip: rawGrip,
    slot,
    psg,
    keyRoot,
    prevSlot,
    nextSlot
  }).nextGrip;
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
  keyRoot?: string;
  prevSlot?: ChordSlot;
  nextSlot?: ChordSlot;
}): GripCandidate {
  const { currentGrip, slot, targetFret, psg, keyRoot = 'C', prevSlot, nextSlot } = params;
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

  const rawGrip: GripCandidate = {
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

  return syncSlotChordFromAlteredGrip({
    grip: rawGrip,
    slot,
    psg,
    keyRoot,
    prevSlot,
    nextSlot
  }).nextGrip;
}


