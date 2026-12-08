import type {
  CopedentData,
  NeckType,
  NoteDuration,
  ScaleView,
  ThemePalette,
  WorkstationMode
} from './pedalSteel';
import type { SatbScore, SatbVoiceId } from '../theory/satbScoreModel';
import type { SpelledPitch } from '../theory/spelledPitch';

export type ConservatoryConceptKind = 'chord' | 'scale' | 'progression' | 'score' | 'melody' | 'pattern';

export interface ConservatoryProgressionSlotSpec {
  root?: string;
  type?: string;
  chordSymbol?: string;
  label?: string;
  beats?: 1 | 2 | 3 | 4;
  bass?: string;
  midis?: number[];
}

export interface ConservatoryConceptPayload {
  kind: ConservatoryConceptKind;
  title: string;
  subtitle?: string;
  root?: string;
  keyCenter?: string;
  sourceLabel?: string;
  chordQuality?: string;
  chordSymbol?: string;
  scaleType?: string;
  fourStrEngine?: 'bh6dim' | 'diatonic7th';
  scaleView?: ScaleView;
  midis?: number[];
  progressionSlots?: ConservatoryProgressionSlotSpec[];
  satbScore?: SatbScore;
  voices?: Partial<Record<SatbVoiceId, SpelledPitch | null>>;
  recommendedNeck?: NeckType;
  fret?: number;
  mechs?: string[];
  stringIndices?: number[];
  trainerModuleId?: string;
  bpm?: number;
  defaultDuration?: NoteDuration;
}

export type PedalgogueTransferTarget =
  | 'gripanalyzer'
  | 'chord'
  | 'scale'
  | 'progression'
  | 'nnschart'
  | 'tabwriter'
  | 'quiz'
  | 'righthand'
  | 'satb_studio';

export interface PedalgogueStudioBridgeApi {
  openConcept: (
    target: Exclude<PedalgogueTransferTarget, 'satb_studio'>,
    payload: ConservatoryConceptPayload
  ) => void;
  setActiveMode: (mode: WorkstationMode) => void;
  getCounts: () => { progressionCount: number; tabStepCount: number };
}

export interface PedalgogueEmbeddedProps {
  embedded?: boolean;
  isVisible?: boolean;
  externalNeck?: NeckType;
  onExternalNeckChange?: (neck: NeckType) => void;
  externalRootNote?: string;
  onExternalRootNoteChange?: (root: string) => void;
  externalTheme?: 'light' | 'dark';
  externalPalette?: ThemePalette;
  externalCopedentMap?: Record<NeckType, CopedentData>;
  onExternalCopedentMapChange?: (map: Record<NeckType, CopedentData>) => void;
  externalMode?: WorkstationMode;
  onExternalModeChange?: (mode: WorkstationMode) => void;
  bridgeApiRef?: React.MutableRefObject<PedalgogueStudioBridgeApi | null>;
}
