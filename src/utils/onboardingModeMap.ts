import { WorkstationMode } from '../types/pedalSteel';

export type CanonicalOnboardingModeId =
  | 'chords'
  | 'scales'
  | 'grips'
  | 'progression'
  | 'drills'
  | 'trainer'
  | 'chart-writer'
  | 'tab-writer';

const MODE_TO_CANONICAL: Record<string, CanonicalOnboardingModeId> = {
  chord: 'chords',
  chords: 'chords',
  scale: 'scales',
  scales: 'scales',
  gripanalyzer: 'grips',
  grips: 'grips',
  progression: 'progression',
  righthand: 'drills',
  drills: 'drills',
  quiz: 'trainer',
  trainer: 'trainer',
  nnschart: 'chart-writer',
  'chart-writer': 'chart-writer',
  tabwriter: 'tab-writer',
  'tab-writer': 'tab-writer'
};

const CANONICAL_TO_WORKSTATION: Record<CanonicalOnboardingModeId, WorkstationMode> = {
  chords: 'chord',
  scales: 'scale',
  grips: 'gripanalyzer',
  progression: 'progression',
  drills: 'righthand',
  trainer: 'quiz',
  'chart-writer': 'nnschart',
  'tab-writer': 'tabwriter'
};

export function normalizeOnboardingModeKey(modeId: string): CanonicalOnboardingModeId {
  const key = (modeId || '').trim().toLowerCase();
  return MODE_TO_CANONICAL[key] || 'chords';
}

export function canonicalToWorkstationMode(modeId: CanonicalOnboardingModeId): WorkstationMode {
  return CANONICAL_TO_WORKSTATION[modeId] || 'chord';
}
