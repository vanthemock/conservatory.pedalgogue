import React from 'react';
import { StudioTier } from '../utils/debloatTierEngine';
import { GripCandidate } from '../types/pedalSteel';

export type StudioThemeMode = 'light' | 'dark';

export const ThemeContext = React.createContext<StudioThemeMode>('dark');
export const StudioTierContext = React.createContext<StudioTier>('essentials');

export function useStudioTheme(): StudioThemeMode {
  return React.useContext(ThemeContext);
}

export function useIsLightTheme(): boolean {
  return React.useContext(ThemeContext) === 'light';
}

export function useStudioTier(): StudioTier {
  return React.useContext(StudioTierContext);
}

export interface GripLabActions {
  slideGrip: (delta: number) => void;
  queueCurrentGrip: () => void;
  clearGrip: () => void;
  clearSelectedStrings?: () => void;
  setImpliedBassRoot: (root: string | null) => void;
  setImpliedBassNote?: (root: string) => void;
  disableImpliedBass?: () => void;
  setBassToLowestSelected: () => void;
  setBassMajor3rdBelow: () => void;
  auditionWithImpliedBass: () => void;
  strumActiveGrip?: () => void;
  arpeggiateActiveGrip?: () => void;
  getState: () => {
    lensName: string;
    bassContextRoot: string | null;
    activeGripCandidate: GripCandidate | null;
    selectedCount: number;
  };
}

export interface PickingDrillsActions {
  auditionDrill: (patternId?: number, halfSpeed?: boolean) => void;
  setSubdivision: (sub: 'quarter' | 'eighth' | 'triplet') => void;
  reversePickingRoll: () => void;
  rotateFingerAssignment: () => void;
  togglePracticePlaylist: (patternId?: number) => void;
  toggleSideBySideComparison: () => void;
  setPluckNodeFinger: (stepIdx: number, finger: 'T' | 'I' | 'M') => void;
  nudgePluckNodeString: (stepIdx: number, deltaStr: number) => void;
  setBpm: (nextBpm: number) => void;
  nudgeBpm: (delta: number) => void;
  startTimerSec: (sec: number) => void;
  stampActiveDrillToTab: (patternId?: number) => void;
  stampActiveDrillToChart: (patternId?: number) => void;
  selectPattern?: (patternId: string | number) => void;
  startDrill?: () => void;
  stopDrill?: () => void;
  shiftStringGroup?: (delta: number) => void;
  invertDirection?: () => void;
  exportPatternToTab?: () => void;
  toggleTimer?: () => void;
  resetTimer?: () => void;
  setTimerMinutes?: (sec: number) => void;
  skipNextStep?: () => void;
  getState?: () => any;
}

export interface TrainerActions {
  startQuick10: (moduleId?: string) => void;
  startModuleQuiz: (moduleId: string, format: 'standard' | 'blitz', countOrSec: number) => void;
  setDifficultyTier: (tierLabel: string) => void;
  resetModuleStats: (moduleId: string) => void;
  strumTargetPrompt: () => void;
  hearSlowArpeggio: () => void;
  revealHint: () => string;
  skipQuestion: () => void;
}

export interface TrainerRuntimeState {
  sessionActive: boolean;
  isQuestionGraded: boolean;
  currentQuestion: any;
  difficultyTier: number | string;
}

export interface ChartWriterActions {
  getBarPayload: (barNumber: number) => any;
  strumBar: (barNumber: number) => GripCandidate | null;
  playFromBar: (barNumber: number) => void;
  setBarSplitOrArticulation: (barNumber: number, modeLabel: string) => void;
  stampCurrentGripToBar: (barNumber: number) => any;
  cycleClosestGripForBar: (barNumber: number) => GripCandidate | null;
  suggestTurnaroundIntoNextBar: (barNumber: number) => void;
  insertEmptyBarBefore: (barNumber: number) => void;
  duplicateBar: (barNumber: number) => void;
  deleteBar: (barNumber: number) => void;
  playSection: (sectionIdx: number) => void;
  renameSection: (sectionIdx: number, title: string) => void;
  insert4BarRowBelow: (sectionIdx: number) => void;
  duplicateSectionRow: (sectionIdx: number) => void;
  autoStampGripsForSection: (sectionIdx: number) => void;
  deleteSectionRow: (sectionIdx: number) => void;
  exportSectionToProgressionLab: (sectionIdx: number) => void;
  exportSectionToTabWriter: (sectionIdx: number) => void;
}

export interface TabWriterActions {
  setCellFret: (stepIdx: number, stringIdx: number, fret: number) => void;
  playBeat: (stepIdx: number) => void;
  playFromBeat: (stepIdx: number) => void;
  setCellArticulation: (stepIdx: number, stringIdx: number, artLabel: string) => void;
  setCellPull: (stepIdx: number, stringIdx: number, pullLabel: string) => void;
  morphBeat: (stepIdx: number) => void;
  stampFretboardGripToBeat: (stepIdx: number) => void;
  setBeatDuration: (stepIdx: number, durLabel: string) => void;
  insertBeatBefore: (stepIdx: number) => void;
  duplicateBeat: (stepIdx: number) => void;
  clearCell: (stepIdx: number, stringIdx: number) => void;
  clearBeatNotes: (stepIdx: number) => void;
  nudgeMidiBar1: (deltaBeats: number) => void;
  setBeatAsBar1Downbeat: (stepIdx: number) => void;
  insertEmptyMeasureBefore: (measureIdx: number) => void;
  duplicateMeasure: (measureIdx: number) => void;
  deleteMeasure: (measureIdx: number) => void;
  stampMeasureToChart?: () => void;
  pluckStaffNote: (stepIdx: number, stringIdx: number, midi: number) => void;
  setStaffNoteVoiceOrSpelling: (stepIdx: number, stringIdx: number, pillLabel: string) => void;
  cycleStaffNotePosition: (stepIdx: number, stringIdx: number) => void;
  transposeStaffNoteOctave: (stepIdx: number, stringIdx: number, deltaSemitones: number) => void;
  deleteStaffNote: (stepIdx: number, stringIdx: number) => void;
}

export interface StudioActionRegistry {
  openChangelogModal?: () => void;
  computeActiveStringPitchAtFret?: (
    stringNum: number,
    fretNum: number
  ) => {
    noteName: string;
    shortNoteName: string;
    midi: number;
    midiPitch?: number;
    role: string;
    intervalRole?: string;
  };
  gripLab?: GripLabActions;
  pickingDrills?: PickingDrillsActions;
  trainer?: TrainerActions;
  trainerState?: TrainerRuntimeState;
  chartWriter?: ChartWriterActions;
  tabWriter?: TabWriterActions;
}

const DEFAULT_REGISTRY_REF: React.MutableRefObject<StudioActionRegistry> = { current: {} };

export const StudioActionRegistryContext =
  React.createContext<React.MutableRefObject<StudioActionRegistry>>(DEFAULT_REGISTRY_REF);

export function useStudioActionRegistry(): React.MutableRefObject<StudioActionRegistry> {
  return React.useContext(StudioActionRegistryContext);
}
