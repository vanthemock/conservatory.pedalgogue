import { NeckType, ThemePalette, WorkstationMode } from '../types/pedalSteel';

export type StudioAreaId = 'play' | 'build' | 'compose' | 'practice';

export type StudioLayoutProfile =
  | 'atlas'
  | 'identifier_split'
  | 'timeline_split'
  | 'document_first'
  | 'score_first'
  | 'trainer_arena'
  | 'rhythm_studio';

export interface StudioAreaMeta {
  id: StudioAreaId;
  legacyJobId: 'explore' | 'workshop' | 'write' | 'practice';
  label: string;
  summary: string;
  modes: WorkstationMode[];
}

export interface StudioModeMeta {
  id: WorkstationMode;
  areaId: StudioAreaId;
  name: string;
  shortName: string;
  tagline: string;
  whisperDefault: string;
  shortcut: string;
  layoutProfile: StudioLayoutProfile;
}

export interface NeckCatalogEntry {
  id: NeckType;
  shortLabel: string;
  name: string;
  subtitle: string;
}

export interface LuthierFinishEntry {
  id: ThemePalette;
  label: string;
  darkSwatch: string;
  lightSwatch: string;
  description: string;
}

export const STUDIO_AREAS: StudioAreaMeta[] = [
  {
    id: 'play',
    legacyJobId: 'explore',
    label: 'Play',
    summary: 'Explore chords, scales, and harmonized voicings directly across the neck.',
    modes: ['chord', 'scale']
  },
  {
    id: 'build',
    legacyJobId: 'workshop',
    label: 'Build',
    summary: 'Name any custom string grip or voice-lead smooth chord changes.',
    modes: ['gripanalyzer', 'progression']
  },
  {
    id: 'compose',
    legacyJobId: 'write',
    label: 'Compose',
    summary: 'Write Nashville Number charts or synced Grand Staff & pedal steel tab.',
    modes: ['nnschart', 'tabwriter']
  },
  {
    id: 'practice',
    legacyJobId: 'practice',
    label: 'Practice',
    summary: 'Sharpen your ear, pedal fluency, and right-hand blocking & rolls.',
    modes: ['quiz', 'righthand']
  }
];

export const STUDIO_MODE_META: Record<WorkstationMode, StudioModeMeta> = {
  chord: {
    id: 'chord',
    areaId: 'play',
    name: 'Chord Atlas',
    shortName: 'Chord Atlas',
    tagline: 'Open, pedal, knee-lever, and bar-slant chord voicings across every fret.',
    whisperDefault: 'Pick a root and chord quality, then select any voicing card to hear it and watch the pedals engage.',
    shortcut: 'Alt+1',
    layoutProfile: 'atlas'
  },
  scale: {
    id: 'scale',
    areaId: 'play',
    name: 'Scale Maps',
    shortName: 'Scale Maps',
    tagline: 'Stationary 5-fret pockets, twin-string harmonies, and full-neck scale maps.',
    whisperDefault: 'Choose a scale or mode to preview 5-fret stationary pockets and harmonized string pairs.',
    shortcut: 'Alt+2',
    layoutProfile: 'atlas'
  },
  gripanalyzer: {
    id: 'gripanalyzer',
    areaId: 'build',
    name: 'Chord Identifier',
    shortName: 'Chord Identifier',
    tagline: 'Tap any combination of strings and pedals to identify the chord and alternate roots.',
    whisperDefault: 'Tap two or more strings on the neck—plus any pedals—to name the chord in real time.',
    shortcut: 'Alt+3',
    layoutProfile: 'identifier_split'
  },
  progression: {
    id: 'progression',
    areaId: 'build',
    name: 'Voice-Leading Studio',
    shortName: 'Voice-Leading Studio',
    tagline: 'Connect chord progressions with minimal bar movement and common-tone pivots.',
    whisperDefault: 'Choose a preset or enter chords like C Am Dm G7 to find the smoothest path across the neck.',
    shortcut: 'Alt+4',
    layoutProfile: 'timeline_split'
  },
  nnschart: {
    id: 'nnschart',
    areaId: 'compose',
    name: 'Nashville Charts',
    shortName: 'Nashville Charts',
    tagline: 'Write, transpose, audition, and print Nashville Number System studio charts.',
    whisperDefault: 'Click any bar to type Nashville numbers, audition its voicing on the neck, or stamp custom grips.',
    shortcut: 'Alt+5',
    layoutProfile: 'document_first'
  },
  tabwriter: {
    id: 'tabwriter',
    areaId: 'compose',
    name: 'Tab & Staff Studio',
    shortName: 'Tab & Staff Studio',
    tagline: 'Compose synced Grand Staff notation and 10/12-string pedal steel tablature.',
    whisperDefault: 'Select a note duration and tap strings on the neck, click a staff line, or type fret numbers into the tab.',
    shortcut: 'Alt+6',
    layoutProfile: 'score_first'
  },
  quiz: {
    id: 'quiz',
    areaId: 'practice',
    name: 'Ear & Neck Trainer',
    shortName: 'Ear & Neck Trainer',
    tagline: 'Guided workouts for intervals, Nashville numbers, copedent pulls, and neck fluency.',
    whisperDefault: 'Pick a training track below to drill your ear, neck geography, and pedal mechanics.',
    shortcut: 'Alt+8',
    layoutProfile: 'trainer_arena'
  },
  righthand: {
    id: 'righthand',
    areaId: 'practice',
    name: 'Picking Studio',
    shortName: 'Picking Studio',
    tagline: 'T-I-M-R right-hand roll permutations with animated string lanes and tempo click.',
    whisperDefault: 'Choose a 4- or 5-string cluster and start the metronome to practice clean right-hand picking patterns.',
    shortcut: 'Alt+7',
    layoutProfile: 'rhythm_studio'
  }
};

export const NECK_CATALOG: NeckCatalogEntry[] = [
  {
    id: 'c6',
    shortLabel: 'C6',
    name: 'C6th 10-String',
    subtitle: 'Western Swing, Jazz & Extended Harmonies'
  },
  {
    id: 'e9',
    shortLabel: 'E9',
    name: 'E9th 10-String',
    subtitle: 'Nashville Country, Pedals A/B/C & Knee Levers'
  },
  {
    id: 'u12',
    shortLabel: 'U12',
    name: 'U12 Universal',
    subtitle: 'Combined E9 + B6 12-String Extended Neck'
  },
  {
    id: 'lap',
    shortLabel: 'Lap',
    name: 'Lap & Console Steel',
    subtitle: '6 to 10 Strings · Non-Pedal & Bar Slants'
  }
];

export const LUTHIER_FINISHES: LuthierFinishEntry[] = [
  {
    id: 'pool',
    label: 'Oiled Ebony',
    darkSwatch: '#182b23',
    lightSwatch: '#ede6d6',
    description: 'Deep oiled forest-charcoal lacquer & Nashville parchment daylight'
  },
  {
    id: 'vegas',
    label: 'Sunburst',
    darkSwatch: '#3b2416',
    lightSwatch: '#ebd9c0',
    description: 'Warm tobacco sunburst maple & cream ivory daylight'
  },
  {
    id: 'speedway',
    label: 'Oxblood',
    darkSwatch: '#3e1a1d',
    lightSwatch: '#e8d4d2',
    description: 'Vintage oxblood lacquer & warm rose parchment daylight'
  },
  {
    id: 'tiki',
    label: 'Lagoon',
    darkSwatch: '#123139',
    lightSwatch: '#d4e6e8',
    description: 'Deep surf-green marine lacquer & seafoam parchment daylight'
  },
  {
    id: 'studio',
    label: 'Brushed Nickel',
    darkSwatch: '#272b2f',
    lightSwatch: '#e6e5e0',
    description: 'Matte anodized graphite & archival studio paper daylight'
  }
];

export function getStudioAreaForMode(mode: WorkstationMode): StudioAreaMeta {
  return STUDIO_AREAS.find(area => area.modes.includes(mode)) || STUDIO_AREAS[0];
}

export function getStudioModeMeta(mode: WorkstationMode): StudioModeMeta {
  return STUDIO_MODE_META[mode] || STUDIO_MODE_META.chord;
}
