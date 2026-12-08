import React from 'react';
import {
  ChordSlot,
  CopedentData,
  FretboardView,
  GrabFilter,
  GripCandidate,
  MarkerStyle,
  MobileFretboardMode,
  NeckType,
  NoteCellData,
  ProgressionPathStep,
  QuizFretboardConfig,
  QuizPedalBayPrompt,
  ScaleView,
  TabStep,
  TabWriterState,
  ThemePalette,
  VoiceLeadingProfileId,
  WorkstationMode
} from './types/pedalSteel';
import {
  Chord,
  Scale,
  Note,
  PedalSteelGuitar,
  exportTabToMidiFile,
  applyAutoBarlines,
  computeProgressionVoiceLeading,
  findChordPositions,
  isSmartFlatKey,
  normalizeSmartKeyRoot,
  getScaleDisplayName
} from './utils/musicTheory';
import { STUDIO_TOAST_EVENT, StudioToastEventDetail, showStudioToast } from './utils/studioToast';
import { getTabNoteSoundingMidi } from './utils/tabNoteMidi';
import { findRibbonIndexForStep } from './utils/tabPlaybackWindowing';
import {
  DEFAULT_C6_COPEDENT,
  DEFAULT_E9_COPEDENT,
  DEFAULT_U12_COPEDENT,
  DEFAULT_LAP_COPEDENT,
  COPEDENT_PRESETS,
  C6_EXCLUSIVITY,
  E9_EXCLUSIVITY,
  U12_EXCLUSIVITY,
  LAP_EXCLUSIVITY
} from './constants/copedents';
import { soundEngine } from './services/soundEngine';
import { PG_VERSION_MANIFEST } from './constants/versionManifest';
import {
  ThemeContext,
  StudioTierContext,
  StudioActionRegistry,
  StudioActionRegistryContext
} from './contexts/StudioContexts';
import { usePersistedState } from './hooks/usePersistedState';
import { useScreenWakeLock } from './hooks/useScreenWakeLock';
import {
  loadStoredCopedent,
  persistCopedentForNeck,
  removeStoredCopedentForNeck,
  gripCandidateToTabNotes,
  computeUpdatedProgressionSlot
} from './utils/appWorkbenchHelpers';
import { buildProgressionTabSteps } from './utils/voiceLeadingBridges';
import {
  buildCompactStudioSharePayload,
  decodeStudioSharePayloadAsync,
  encodeStudioSharePayload,
  encodeStudioSharePayloadCompressed,
  resolveSharedCopedentMap
} from './utils/studioShareCodec';
import {
  buildStudioBackupBundle,
  hydrateStudioStorageFromIdb,
  mirrorStudioStorageToIdb
} from './utils/studioBackupAndIdb';

import { Header } from './components/Header';
import { Fretboard } from './components/Fretboard';
import { PedalKneeLeverBay } from './components/PedalKneeLeverBay';
import { ThreeBayConsole } from './components/ThreeBayConsole';
import { MobilePedalDock } from './components/MobilePedalDock';
import { ChordsAndScalesView } from './components/views/ChordsAndScalesView';
import type { ChartFretboardExternalCommands } from './components/views/NnsChartWriterView';
import type { QuizExternalInteractionHandlers, QuizNeckSyncPayload } from './components/views/TrainerQuizView';
import {
  CanonicalOnboardingModeId,
  canonicalToWorkstationMode,
  normalizeOnboardingModeKey
} from './utils/onboardingModeMap';
import type {
  PedalgogueEmbeddedProps,
  PedalgogueStudioBridgeApi,
  ConservatoryConceptPayload,
  PedalgogueTransferTarget
} from './types/studioBridge';
import {
  buildGripCandidateFromMidis,
  buildTabStepsFromMidiChords,
  getExclusivityForNeck,
  normalizeQualityForChordAtlas,
  normalizeScaleForScaleMaps,
  parseChordTokenToRootAndType
} from './classroom/conservatoryConceptBus';
import type { UniversalChartStampPayload } from './components/modals/ChartStampTargetModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { WhisperBar } from './components/ui/WhisperBar';

const ModeSplashAndTooltipHost = React.lazy(() =>
  import('./components/modals/ModeSplashModal').then(m => ({ default: m.ModeSplashAndTooltipHost }))
);
const StudioContextMenu = React.lazy(() =>
  import('./components/StudioContextMenu').then(m => ({ default: m.StudioContextMenu }))
);

const GripLabView = React.lazy(() =>
  import('./components/views/GripLabView').then(m => ({ default: m.GripLabView }))
);
const SequencerView = React.lazy(() =>
  import('./components/views/SequencerView').then(m => ({ default: m.SequencerView }))
);
const TabScoreView = React.lazy(() =>
  import('./components/views/TabScoreView').then(m => ({ default: m.TabScoreView }))
);
const NnsChartWriterView = React.lazy(() =>
  import('./components/views/NnsChartWriterView').then(m => ({ default: m.NnsChartWriterView }))
);
const PickingDrillsView = React.lazy(() =>
  import('./components/views/PickingDrillsView').then(m => ({ default: m.PickingDrillsView }))
);
const TrainerQuizView = React.lazy(() =>
  import('./components/views/TrainerQuizView').then(m => ({ default: m.TrainerQuizView }))
);

const CopedentStudioModal = React.lazy(() =>
  import('./components/modals/CopedentStudioModal').then(m => ({ default: m.CopedentStudioModal }))
);
const MidiConverterDrawer = React.lazy(() =>
  import('./components/modals/MidiConverterDrawer').then(m => ({ default: m.MidiConverterDrawer }))
);
const PrintSheetModal = React.lazy(() =>
  import('./components/modals/PrintSheetModal').then(m => ({ default: m.PrintSheetModal }))
);
const HandbookModal = React.lazy(() =>
  import('./components/modals/HandbookModal').then(m => ({ default: m.HandbookModal }))
);
const TermsModal = React.lazy(() =>
  import('./components/modals/TermsModal').then(m => ({ default: m.TermsModal }))
);
const StudioCommandModal = React.lazy(() =>
  import('./components/StudioCommandModal').then(m => ({ default: m.StudioCommandModal }))
);
const InteractiveStudioTourModal = React.lazy(() =>
  import('./components/modals/InteractiveStudioTourModal').then(m => ({ default: m.InteractiveStudioTourModal }))
);
const ChartStampTargetModal = React.lazy(() =>
  import('./components/modals/ChartStampTargetModal').then(m => ({ default: m.ChartStampTargetModal }))
);
const SweetenedTunerModal = React.lazy(() =>
  import('./components/modals/SweetenedTunerModal').then(m => ({ default: m.SweetenedTunerModal }))
);
const ShareStudioModal = React.lazy(() =>
  import('./components/modals/ShareStudioModal').then(m => ({ default: m.ShareStudioModal }))
);
import {
  ConsoleLayoutMode,
  QuickStartGoalPreset,
  StudioCommandItem,
  WorkspaceDensityMode,
  getRecommendedLayoutForMode,
  buildHighlightedFretboardGripCandidate,
  extractGripStringsMapFromCandidate,
  buildChordSlotFromGripCandidate,
  buildGripCandidateFromTabStep,
  toggleProgressionStepVoiceAtCell,
  analyzeGripChordCandidates
} from './utils/workspaceUxEngine';

const STORAGE_KEY_THEME = 'pedalgogue_theme';
const STORAGE_KEY_PALETTE = 'pedalgogue_palette_v1';
const STORAGE_KEY_MARKER = 'pedalgogue_marker_style_v1';
const STORAGE_KEY_TAB = 'pedalgogue_tabwriter_v1';
const STORAGE_KEY_TUTORIAL = 'psg_tutorial_dismissed_v1';
const STORAGE_KEY_DENSITY = 'pedalgogue_density_v1';
const STORAGE_KEY_SLIM_NECK = 'pedalgogue_slim_neck';

function loadStoredTabState(): TabWriterState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_TAB);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.steps) && parsed.steps.length > 0) {
        return {
          title:
            parsed.title && parsed.title !== 'Untitled Pedalgogue Arrangement'
              ? parsed.title
              : 'Untitled Arrangement',
          timeSig: parsed.timeSig || '4/4',
          autoBar: parsed.autoBar !== undefined ? Boolean(parsed.autoBar) : true,
          bpm: parsed.bpm || 100,
          rhythmEnabled: parsed.rhythmEnabled !== undefined ? Boolean(parsed.rhythmEnabled) : true,
          inputMode: parsed.inputMode === 'auto' ? 'auto' : 'stack',
          clickArt: parsed.clickArt || 'pluck',
          duration: parsed.duration || 'q',
          dotted: Boolean(parsed.dotted),
          triplet: Boolean(parsed.triplet),
          cursorIdx: 0,
          playingIdx: -1,
          steps: parsed.steps
        };
      }
    }
  } catch (e) {}
  return {
    title: 'Untitled Arrangement',
    timeSig: '4/4',
    autoBar: true,
    bpm: 100,
    rhythmEnabled: true,
    inputMode: 'stack',
    clickArt: 'pluck',
    duration: 'q',
    dotted: false,
    triplet: false,
    cursorIdx: 0,
    playingIdx: -1,
    steps: [{ type: 'note', duration: 'q', notes: {} }]
  };
}

import type { TourLiveDemoPayload } from './components/modals/InteractiveStudioTourModal';
export default function App(props: PedalgogueEmbeddedProps = {}) {
  const {
    embedded = false,
    isVisible = true,
    externalNeck,
    onExternalNeckChange,
    externalRootNote,
    onExternalRootNoteChange,
    externalTheme,
    externalPalette,
    externalCopedentMap,
    onExternalCopedentMapChange,
    externalMode,
    onExternalModeChange,
    bridgeApiRef
  } = props;
  const actionRegistryRef = React.useRef<StudioActionRegistry>({});
  // Navigation & Neck State
  const [currentNeck, setCurrentNeck] = React.useState<NeckType>(externalNeck || 'c6');
  const [activeMode, setActiveMode] = React.useState<WorkstationMode>(externalMode || 'chord');
  const [tooltipsEnabled, setTooltipsEnabled] = usePersistedState<boolean>(
    'pg_tooltips_enabled',
    true,
    {
      parse: raw => raw !== '0',
      serialize: value => (value ? '1' : '0')
    }
  );

  React.useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.dataset.tooltips = tooltipsEnabled ? 'on' : 'off';
    }
  }, [tooltipsEnabled]);

  // Theme, Aesthetic Palette, Marker Style & Mobile State
  const [theme, setTheme] = usePersistedState<'light' | 'dark'>(STORAGE_KEY_THEME, 'dark', {
    parse: raw => (raw === 'light' ? 'light' : 'dark'),
    serialize: value => value
  });
  const [palette, setPalette] = usePersistedState<ThemePalette>(STORAGE_KEY_PALETTE, 'pool', {
    parse: raw => (raw as ThemePalette) || 'pool',
    serialize: value => value
  });
  const [markerStyle, setMarkerStyle] = usePersistedState<MarkerStyle>(
    STORAGE_KEY_MARKER,
    'suits',
    {
      parse: raw => (raw === 'dots' || raw === 'suits' ? raw : 'suits'),
      serialize: value => value
    }
  );
  const [isMobileMode, setIsMobileMode] = React.useState<boolean>(() => {
    return typeof window !== 'undefined' && window.innerWidth < 768;
  });
  const [mobileFretboardMode, setMobileFretboardMode] = React.useState<MobileFretboardMode>(() => {
    return typeof window !== 'undefined' && window.innerWidth < 768 ? 'pocket' : 'scroll';
  });
  const [mobileActiveBay, setMobileActiveBay] = React.useState<'1' | '2' | '3' | 'none'>('none');
  const [pedalDockVisible, setPedalDockVisible] = React.useState<boolean>(() => {
    return typeof window !== 'undefined' && window.innerWidth < 768;
  });

  // Harmony Matrix State
  const [rootNote, setRootNote] = React.useState<string>('C');
  const [chordType, setChordType] = React.useState<string>('M');
  const [scaleType, setScaleType] = React.useState<string>('ionian');
  const [scaleView, setScaleView] = React.useState<ScaleView>('pockets');
  const [harmonizedStrings, setHarmonizedStrings] = React.useState<string>('1,2');
  const [fourStrEngine, setFourStrEngine] = React.useState<'bh6dim' | 'diatonic7th'>('diatonic7th');
  const [bassFilter, setBassFilter] = React.useState<string>('any');
  const [includeSlants, setIncludeSlants] = React.useState<boolean>(false);
  const [maxSlantSpan, setMaxSlantSpan] = React.useState<number>(2);
  const [isReverseLookup, setIsReverseLookup] = React.useState<boolean>(false);
  const [analyzedFret, setAnalyzedFret] = React.useState<number>(-1);
  const [grabFilter, setGrabFilter] = React.useState<GrabFilter>('all');

  // Fretboard State
  const [highlightedFret, setHighlightedFret] = React.useState<number>(0);
  const [highlightedPocketFrets, setHighlightedPocketFrets] = React.useState<number[]>([]);
  const [scaleSpotlightRoles, setScaleSpotlightRoles] = React.useState<Set<string> | null>(null);
  const [activeGripOverride, setActiveGripOverride] = React.useState<GripCandidate | null>(null);
  const [fbView, setFbView] = React.useState<FretboardView>('both');
  const [fbMaxFret, setFbMaxFret] = React.useState<number>(12);
  const [isWhisperDismissed, setIsWhisperDismissed] = React.useState<boolean>(false);

  // Audio State
  const [audioEnabled, setAudioEnabled] = React.useState<boolean>(true);
  const [bendGlissando, setBendGlissando] = React.useState<boolean>(true);
  const [useJustIntonation, setUseJustIntonation] = React.useState<boolean>(false);

  // Modals & Drawers
  const [isCopedentStudioOpen, setIsCopedentStudioOpen] = React.useState<boolean>(false);
  const [isMidiOpen, setIsMidiOpen] = React.useState<boolean>(false);
  const [isTunerModalOpen, setIsTunerModalOpen] = React.useState<boolean>(false);
  const [shareModalUrl, setShareModalUrl] = React.useState<string | null>(null);
  const [hasMidiDevice, setHasMidiDevice] = React.useState<boolean>(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = React.useState<boolean>(false);
  const [isHandbookOpen, setIsHandbookOpen] = React.useState<boolean>(false);
  const [handbookInitialChapter, setHandbookInitialChapter] = React.useState<string | null>(null);
  const [activeSplashModeId, setActiveSplashModeId] = React.useState<CanonicalOnboardingModeId | null>(null);
  const [tipLensActive, setTipLensActive] = React.useState<boolean>(false);
  const [isTermsOpen, setIsTermsOpen] = React.useState<boolean>(false);
  const [isCommandModalOpen, setIsCommandModalOpen] = React.useState<boolean>(false);
  const [chartStampModalPayload, setChartStampModalPayload] = React.useState<UniversalChartStampPayload | null>(null);
  const [showTutorialBanner, setShowTutorialBanner] = React.useState<boolean>(false);
  const [tourStep, setTourStep] = React.useState<number>(0);

  const triggerModeSplash = React.useCallback(
    (modeOrKey: WorkstationMode | CanonicalOnboardingModeId | string, force = false) => {
      const canonical = normalizeOnboardingModeKey(modeOrKey);
      if (!force) {
        try {
          if (localStorage.getItem('pg_splash_mute_all') === '1') return;
          if (localStorage.getItem('pg_splash_seen_' + canonical) === '1') return;
        } catch (e) {}
      }
      setActiveSplashModeId(canonical);
    },
    []
  );
  const [densityMode, setDensityMode] = usePersistedState<WorkspaceDensityMode>(
    STORAGE_KEY_DENSITY,
    'focused',
    {
      parse: raw => (raw as WorkspaceDensityMode) || 'focused',
      serialize: value => value
    }
  );
  const [consoleLayoutMode, setConsoleLayoutMode] = React.useState<ConsoleLayoutMode>(() =>
    getRecommendedLayoutForMode('chord', densityMode).consoleMode
  );
  const [isFretboardCollapsed, setIsFretboardCollapsed] = React.useState<boolean>(false);
  const [isTabStandMode, setIsTabStandMode] = React.useState<boolean>(false);
  const [isQuizSessionActive, setIsQuizSessionActive] = React.useState<boolean>(false);
  const [isSlimNeck, setIsSlimNeck] = usePersistedState<boolean>(
    STORAGE_KEY_SLIM_NECK,
    () => typeof window !== 'undefined' && window.innerWidth < 1024,
    {
      parse: raw => raw === '1' || raw === 'true',
      serialize: value => (value ? '1' : '0')
    }
  );
  const [toastMessage, setToastMessage] = React.useState<string | null>(null);
  const [toastAction, setToastAction] = React.useState<{
    label: string;
    targetMode: WorkstationMode;
  } | null>(null);
  const [pulsingModeBadge, setPulsingModeBadge] = React.useState<WorkstationMode | null>(null);
  const toastTimerRef = React.useRef<any>(null);
  const badgePulseTimerRef = React.useRef<any>(null);

  const isConsoleCompact = consoleLayoutMode === 'compact';

  React.useEffect(() => {
    const rec = getRecommendedLayoutForMode(activeMode, densityMode);
    const isPhoneScreen = typeof window !== 'undefined' && window.innerWidth < 768;
    if (activeMode !== 'quiz') {
      setIsQuizSessionActive(false);
    }
    const isScoreFocusedMode =
      activeMode === 'righthand' ||
      activeMode === 'nnschart' ||
      activeMode === 'tabwriter';
    if (isPhoneScreen) {
      setIsFretboardCollapsed(isScoreFocusedMode);
      setMobileActiveBay('none');
    } else {
      setIsFretboardCollapsed(
        isScoreFocusedMode ? true : rec.fretboardCollapsed
      );
    }
    setConsoleLayoutMode(rec.consoleMode);
  }, [activeMode, densityMode]);

  // Tab Writer State
  const [tabWriterState, setTabWriterState] = React.useState<TabWriterState>(loadStoredTabState);
  const [isTabPlaying, setIsTabPlaying] = React.useState<boolean>(false);
  const [tabPlaybackSpeed, setTabPlaybackSpeed] = React.useState<0.5 | 0.75 | 1.0>(1.0);

  // Sequencer State
  const [progressionSlots, setProgressionSlots] = React.useState<ChordSlot[]>([
    { root: 'C', type: 'M7', bass: 'R' },
    { root: 'C', type: 'M7', bass: 'note:B' },
    { root: 'A', type: 'm7', bass: 'R' },
    { root: 'A', type: 'm7', bass: 'note:G' },
    { root: 'D', type: 'm7', bass: 'note:F' },
    { root: 'G', type: 'dom7', bass: 'note:B' },
    { root: 'C', type: '6', bass: 'R' }
  ]);
  const [progAnchorZone, setProgAnchorZone] = React.useState<string>('any');
  const [progLockedAnchorFret, setProgLockedAnchorFret] = React.useState<number>(3);
  const [progGrabFilter, setProgGrabFilter] = React.useState<string>('4');
  const [progSolverProfile, setProgSolverProfile] = React.useState<VoiceLeadingProfileId>('pedal_pocket');
  const [progAllowRootless, setProgAllowRootless] = React.useState<boolean>(false);
  const [progIncludeSlants, setProgIncludeSlants] = React.useState<boolean>(false);
  const [progExportTies, setProgExportTies] = React.useState<boolean>(true);
  const [progBpm, setProgBpm] = React.useState<number>(85);
  const [progLoop, setProgLoop] = React.useState<boolean>(false);
  const [progLegatoGlide, setProgLegatoGlide] = React.useState<boolean>(true);
  const [progBackingBand, setProgBackingBand] = React.useState<boolean>(false);
  const [progCountIn, setProgCountIn] = React.useState<boolean>(false);
  const [progLoopPairIdx, setProgLoopPairIdx] = React.useState<number | null>(null);
  const [progSlideReharmonize, setProgSlideReharmonize] = React.useState<boolean>(false);
  const [progPlaying, setProgPlaying] = React.useState<boolean>(false);
  const [progActiveStepIdx, setProgActiveStepIdx] = React.useState<number>(-1);
  const [progSelectedSlotIdx, setProgSelectedSlotIdx] = React.useState<number>(0);
  const [progStepOverrides, setProgStepOverrides] = React.useState<Record<number, number>>({});
  const progAudibleSlotsRef = React.useRef<Set<number> | null>(null);

  type ProgSnapshot = { slots: ChordSlot[]; stepOverrides: Record<number, number> };
  const [progHistory, setProgHistory] = React.useState<{ past: ProgSnapshot[]; future: ProgSnapshot[] }>({
    past: [],
    future: []
  });

  const commitProgressionState = React.useCallback(
    (
      nextSlotsOrUpdater: ChordSlot[] | ((prev: ChordSlot[]) => ChordSlot[]),
      nextOverrides?: Record<number, number>
    ) => {
      const resolvedSlots =
        typeof nextSlotsOrUpdater === 'function'
          ? nextSlotsOrUpdater(progressionSlots)
          : nextSlotsOrUpdater;
      setProgHistory(h => ({
        past: [
          ...h.past.slice(-39),
          { slots: progressionSlots, stepOverrides: { ...progStepOverrides } }
        ],
        future: []
      }));
      setProgressionSlots(resolvedSlots);
      if (nextOverrides !== undefined) {
        setProgStepOverrides(nextOverrides);
      }
    },
    [progressionSlots, progStepOverrides]
  );

  const handleProgUndo = React.useCallback(() => {
    if (progHistory.past.length === 0) return;
    const target = progHistory.past[progHistory.past.length - 1];
    setProgHistory(h => ({
      past: h.past.slice(0, -1),
      future: [{ slots: progressionSlots, stepOverrides: { ...progStepOverrides } }, ...h.future.slice(0, 39)]
    }));
    setProgressionSlots(target.slots);
    setProgStepOverrides(target.stepOverrides);
    showToast('Undid last progression change');
  }, [progHistory.past, progressionSlots, progStepOverrides]);

  const handleProgRedo = React.useCallback(() => {
    if (progHistory.future.length === 0) return;
    const target = progHistory.future[0];
    setProgHistory(h => ({
      past: [...h.past.slice(-39), { slots: progressionSlots, stepOverrides: { ...progStepOverrides } }],
      future: h.future.slice(1)
    }));
    setProgressionSlots(target.slots);
    setProgStepOverrides(target.stepOverrides);
    showToast('Redid progression change');
  }, [progHistory.future, progressionSlots, progStepOverrides]);

  // Chart Writer Fretboard Sync State
  const chartCommandRef = React.useRef<ChartFretboardExternalCommands | null>(null);
  const [chartFretboardState, setChartFretboardState] = React.useState<{
    steps: ProgressionPathStep[];
    selectedIdx: number;
    isPlaying: boolean;
  }>({
    steps: [],
    selectedIdx: 0,
    isPlaying: false
  });

  // Trainer & Quiz Fretboard + Pedal Bay Sync State
  const quizInteractionRef = React.useRef<QuizExternalInteractionHandlers | null>(null);
  const [quizNeckState, setQuizNeckState] = React.useState<{
    quizFretboardConfig: QuizFretboardConfig | null;
    quizInteractivePrompt: QuizPedalBayPrompt | null;
  }>({
    quizFretboardConfig: null,
    quizInteractivePrompt: null
  });

  // Grip Lab State
  const [selectedGripStrings, setSelectedGripStrings] = React.useState<Record<number, number>>({});
  const [activeLensChord, setActiveLensChord] = React.useState<Chord | null>(null);

  // Copedents per Neck
  const [copedentMap, setCopedentMap] = React.useState<{
    c6: CopedentData;
    e9: CopedentData;
    u12: CopedentData;
    lap: CopedentData;
  }>(() => ({
    c6: loadStoredCopedent('c6', DEFAULT_C6_COPEDENT),
    e9: loadStoredCopedent('e9', DEFAULT_E9_COPEDENT),
    u12: loadStoredCopedent('u12', DEFAULT_U12_COPEDENT),
    lap: loadStoredCopedent('lap', DEFAULT_LAP_COPEDENT)
  }));
  const [selectedPresetKeys, setSelectedPresetKeys] = React.useState<{
    c6: string;
    e9: string;
    u12: string;
    lap: string;
  }>({
    c6: 'c6_default',
    e9: 'e9_default',
    u12: 'u12_default',
    lap: 'lap_6_c6_std'
  });
  const [mutedStringsMap, setMutedStringsMap] = React.useState<{
    c6: Set<number>;
    e9: Set<number>;
    u12: Set<number>;
    lap: Set<number>;
  }>({
    c6: new Set<number>(),
    e9: new Set<number>(),
    u12: new Set<number>(),
    lap: new Set<number>()
  });

  // Pure Actuated Pedal/Lever State + Memoized PedalSteelGuitar Instance
  const [actuated, setActuated] = React.useState<Record<string, boolean>>({});
  const basePsg = React.useMemo(() => {
    const rules =
      currentNeck === 'c6'
        ? C6_EXCLUSIVITY
        : currentNeck === 'u12'
        ? U12_EXCLUSIVITY
        : currentNeck === 'lap'
        ? LAP_EXCLUSIVITY
        : E9_EXCLUSIVITY;
    return new PedalSteelGuitar(copedentMap[currentNeck], rules);
  }, [currentNeck, copedentMap]);

  const psg = React.useMemo(() => basePsg.withActuatedState(actuated), [basePsg, actuated]);

  const commitActuatedState = React.useCallback(
    (nextAct: Record<string, boolean>): PedalSteelGuitar => {
      const normalized = { ...nextAct };
      setActuated(normalized);
      return basePsg.withActuatedState(normalized);
    },
    [basePsg]
  );

  // Reset neck-specific UI controls on neck or copedent/tuning change
  React.useEffect(() => {
    setActuated({});
    setActiveGripOverride(null);
    if (currentNeck === 'lap') {
      setIncludeSlants(true);
      setHarmonizedStrings('1,2');
    } else {
      setHarmonizedStrings(currentNeck === 'c6' ? '1,2' : '2,4');
    }
    if (typeof document !== 'undefined') {
      document.body.dataset.instrumentFamily = currentNeck === 'lap' ? 'lap' : 'pedal';
    }
  }, [currentNeck, copedentMap]);

  // Sync external embedded props when driven by Unified Conservatory Suite
  React.useEffect(() => {
    if (embedded && externalNeck && externalNeck !== currentNeck) {
      setCurrentNeck(externalNeck);
      setActiveGripOverride(null);
    }
  }, [embedded, externalNeck]);

  React.useEffect(() => {
    if (embedded && externalRootNote && externalRootNote !== rootNote) {
      setRootNote(externalRootNote);
      setActiveGripOverride(null);
    }
  }, [embedded, externalRootNote]);

  React.useEffect(() => {
    if (embedded && externalMode && externalMode !== activeMode) {
      setActiveMode(externalMode);
    }
  }, [embedded, externalMode]);

  React.useEffect(() => {
    if (embedded && externalTheme && externalTheme !== theme) {
      setTheme(externalTheme);
    }
  }, [embedded, externalTheme]);

  React.useEffect(() => {
    if (embedded && externalPalette && externalPalette !== palette) {
      setPalette(externalPalette);
    }
  }, [embedded, externalPalette]);

  React.useEffect(() => {
    if (embedded && externalCopedentMap) {
      setCopedentMap(externalCopedentMap);
    }
  }, [embedded, externalCopedentMap]);

  // Apply theme & aesthetic palette to document (skip when hosted inside ClassroomApp)
  React.useEffect(() => {
    if (embedded) return;
    const root = document.documentElement;
    root.classList.toggle('theme-light', theme === 'light');
    ['pool', 'vegas', 'speedway', 'tiki', 'studio'].forEach(p => {
      root.classList.remove(`palette-${p}`);
    });
    root.classList.add(`palette-${palette}`);
  }, [embedded, theme, palette]);

  // Handle matchMedia breakpoint listeners & body classes for responsive mobile / Music Stand layout
  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mobileMql = window.matchMedia('(max-width: 767px)');
    const tabletMql = window.matchMedia('(max-width: 1023px)');

    const syncViewportBreakpoints = () => {
      const isPhone = mobileMql.matches;
      setIsMobileMode(isPhone);
      if (isPhone) {
        setMobileFretboardMode(prev => (prev === 'scroll' ? 'pocket' : prev));
        setPedalDockVisible(true);
      } else {
        setPedalDockVisible(false);
      }
    };

    syncViewportBreakpoints();
    mobileMql.addEventListener?.('change', syncViewportBreakpoints);
    tabletMql.addEventListener?.('change', syncViewportBreakpoints);
    window.addEventListener('resize', syncViewportBreakpoints);
    return () => {
      mobileMql.removeEventListener?.('change', syncViewportBreakpoints);
      tabletMql.removeEventListener?.('change', syncViewportBreakpoints);
      window.removeEventListener('resize', syncViewportBreakpoints);
    };
  }, []);

  React.useEffect(() => {
    document.body.classList.toggle('mobile-mode-active', isMobileMode || pedalDockVisible);
    if (!pedalDockVisible && !isMobileMode) {
      document.documentElement.style.setProperty('--pg-dock-height', '0px');
      document.body.style.setProperty('--pg-dock-offset', '0px');
    }
  }, [isMobileMode, pedalDockVisible]);

  // Global keyboard shortcuts for Workstation Mode switching (Alt+1..8), Command Search (Ctrl+K), Handbook (?), and Grip Lab Clear (Esc/Backspace)
  React.useEffect(() => {
    if (embedded && !isVisible) return;
    const onGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandModalOpen(prev => !prev);
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (
        (e.key === 'Escape' || e.key === 'Backspace') &&
        !e.ctrlKey &&
        !e.metaKey &&
        !isCommandModalOpen &&
        !isHandbookOpen &&
        !isCopedentStudioOpen &&
        !chartStampModalPayload &&
        (activeMode === 'gripanalyzer' || Object.keys(selectedGripStrings).length > 0)
      ) {
        if (Object.keys(selectedGripStrings).length > 0 || activeLensChord) {
          e.preventDefault();
          setSelectedGripStrings({});
          setActiveLensChord(null);
          setActiveGripOverride(null);
          return;
        }
      }
      if (e.key === '?' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setIsHandbookOpen(prev => !prev);
        return;
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const modeMap: Record<string, WorkstationMode> = {
          '1': 'chord',
          '2': 'scale',
          '3': 'gripanalyzer',
          '4': 'progression',
          '5': 'nnschart',
          '6': 'tabwriter',
          '7': 'righthand',
          '8': 'quiz'
        };
        if (modeMap[e.key]) {
          e.preventDefault();
          handleWorkstationModeChange(modeMap[e.key]);
        }
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [
    selectedGripStrings,
    highlightedFret,
    activeMode,
    activeLensChord,
    isCommandModalOpen,
    isHandbookOpen,
    isCopedentStudioOpen,
    chartStampModalPayload
  ]);

  const handleTrainerAuditionNote = React.useCallback((noteObj: any) => {
    soundEngine.playNote(noteObj);
  }, []);

  const handleTrainerStrumGrip = React.useCallback((notesData: any[], mask?: any) => {
    soundEngine.strumGrip(notesData, mask);
  }, []);

  const handleSyncQuizNeckState = React.useCallback(
    (payload: QuizNeckSyncPayload) => {
      if (payload.highlightedFret !== undefined) {
        setHighlightedFret(payload.highlightedFret);
      }
      if (payload.activeGripOverride !== undefined) {
        setActiveGripOverride(payload.activeGripOverride);
      }
      if (
        payload.quizFretboardConfig !== undefined ||
        payload.quizInteractivePrompt !== undefined
      ) {
        setQuizNeckState(prev => ({
          quizFretboardConfig:
            payload.quizFretboardConfig !== undefined
              ? payload.quizFretboardConfig
              : prev.quizFretboardConfig,
          quizInteractivePrompt:
            payload.quizInteractivePrompt !== undefined
              ? payload.quizInteractivePrompt
              : prev.quizInteractivePrompt
        }));
      }
      if (payload.actuated) {
        const nextActuated = payload.actuated;
        const currentActKeys = Object.keys(actuated)
          .filter(k => actuated[k])
          .sort()
          .join(',');
        const nextActKeys = Object.keys(nextActuated)
          .filter(k => nextActuated[k])
          .sort()
          .join(',');
        if (currentActKeys !== nextActKeys) {
          setActuated({ ...nextActuated });
        }
      }
    },
    [actuated]
  );

  const triggerAudioVisualPulse = React.useCallback((durationMs: number = 650) => {
    soundEngine.emitAudioPulse(durationMs);
  }, []);

  useScreenWakeLock(progPlaying || isTabPlaying || chartFretboardState.isPlaying);

  // Audio settings sync (live audio readout & pulse isolated inside HeaderSynthTriggerButton & LiveAudioStatusPill)
  React.useEffect(() => {
    soundEngine.audioEnabled = audioEnabled;
    soundEngine.bendGlissando = bendGlissando;
    soundEngine.useJustIntonation = useJustIntonation;
  }, [audioEnabled, bendGlissando, useJustIntonation]);

  const tabPersistMountedRef = React.useRef(false);
  const tabWriterStateRef = React.useRef(tabWriterState);
  tabWriterStateRef.current = tabWriterState;
  React.useEffect(() => {
    if (!tabPersistMountedRef.current) {
      tabPersistMountedRef.current = true;
      return;
    }
    if (isTabPlaying) return;
    const timer = window.setTimeout(() => {
      try {
        const snapshot: TabWriterState = { ...tabWriterStateRef.current, playingIdx: -1 };
        localStorage.setItem(STORAGE_KEY_TAB, JSON.stringify(snapshot));
      } catch (e) {}
    }, 400);
    return () => window.clearTimeout(timer);
  }, [
    isTabPlaying,
    tabWriterState.steps,
    tabWriterState.title,
    tabWriterState.bpm,
    tabWriterState.timeSig,
    tabWriterState.autoBar,
    tabWriterState.rhythmEnabled,
    tabWriterState.inputMode,
    tabWriterState.clickArt,
    tabWriterState.duration,
    tabWriterState.dotted,
    tabWriterState.triplet,
    tabWriterState.keySignature
  ]);

  const [toastCustomCallback, setToastCustomCallback] = React.useState<{ label: string; onAction: () => void } | null>(null);
  const gripLabToastShownRef = React.useRef(false);

  const showToast = (
    msg: string,
    action?: { label: string; targetMode: WorkstationMode }
  ) => {
    setToastMessage(msg);
    setToastAction(action || null);
    setToastCustomCallback(null);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
      setToastAction(null);
      setToastCustomCallback(null);
    }, action ? 4200 : 2400);

    if (action?.targetMode) {
      setPulsingModeBadge(action.targetMode);
      if (badgePulseTimerRef.current) clearTimeout(badgePulseTimerRef.current);
      badgePulseTimerRef.current = setTimeout(() => {
        setPulsingModeBadge(null);
      }, 2400);
    }
  };

  React.useEffect(() => {
    const handleStudioToast = (ev: Event) => {
      const detail = (ev as CustomEvent<StudioToastEventDetail>).detail;
      if (!detail?.message) return;
      setToastMessage(detail.message);
      setToastAction(null);
      setToastCustomCallback(
        detail.actionLabel && detail.onAction
          ? { label: detail.actionLabel, onAction: detail.onAction }
          : null
      );
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(() => {
        setToastMessage(null);
        setToastAction(null);
        setToastCustomCallback(null);
      }, detail.duration || 2400);
    };
    window.addEventListener(STUDIO_TOAST_EVENT, handleStudioToast);
    return () => window.removeEventListener(STUDIO_TOAST_EVENT, handleStudioToast);
  }, []);

  const handleClearTabScratchpad = () => {
    const freshTab: TabWriterState = {
      ...tabWriterState,
      cursorIdx: 0,
      playingIdx: -1,
      steps: [{ type: 'note', duration: tabWriterState.duration || 'q', notes: {} }]
    };
    setTabWriterState(freshTab);
    showToast('Cleared Tab Writer scratchpad — ready for a fresh arrangement!');
  };

  // Strum active fret / grip (supports targetFret, overrideGrip, and synchronous psgOverride)
  const handleStrumActive = (
    targetFret?: number,
    overrideGrip?: GripCandidate | null,
    psgOverride?: PedalSteelGuitar
  ) => {
    const activePsg = psgOverride || psg;
    triggerAudioVisualPulse();
    const activeFret = targetFret !== undefined ? targetFret : highlightedFret;
    const gripToUse = overrideGrip !== undefined ? overrideGrip : (targetFret !== undefined ? null : activeGripOverride);
    const muted = mutedStringsMap[currentNeck];

    // P4.2: In Trainer mode, Strum plays ONLY the highlighted query notes on the Fretboard
    const activeQuizConfig = activeMode === 'quiz' ? quizNeckState.quizFretboardConfig : null;
    if (Array.isArray(activeQuizConfig?.cellBadges) && activeQuizConfig.cellBadges.length > 0) {
      const seenCells = new Set<string>();
      const queryCells = activeQuizConfig.cellBadges
        .map(badge => {
          const sRaw = badge.stringIdx;
          const fRaw = badge.fret;
          if (typeof sRaw !== 'number' || typeof fRaw !== 'number' || Number.isNaN(sRaw) || Number.isNaN(fRaw)) {
            return null;
          }
          const cellKey = `${sRaw}-${fRaw}`;
          if (seenCells.has(cellKey)) return null;
          seenCells.add(cellKey);
          const d = activePsg.getNoteAt(sRaw, fRaw);
          return d?.note ? { sIdx: sRaw, fret: fRaw, cell: d, midi: d.note.num } : null;
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
        .sort((a, b) => a.midi - b.midi);

      if (queryCells.length > 0) {
        queryCells.forEach((item, idx) => {
          soundEngine.playNote(item.cell.note, {
            startNote: item.cell.openFretNote,
            delay: idx * 0.045,
            duration: 1.25,
            stringIdx: item.sIdx,
            fret: item.fret
          });
        });
        return;
      }
    }

    if (activeMode === 'gripanalyzer') {
      const sKeys = Object.keys(selectedGripStrings).map(Number);
      if (sKeys.length > 0) {
        const notesData = Array(activePsg.notes.length).fill(null);
        const mask = Array(activePsg.notes.length).fill(0);
        sKeys.forEach(sIdx => {
          if (!muted.has(sIdx)) {
            const f = selectedGripStrings[sIdx];
            notesData[sIdx] = activePsg.getNoteAt(sIdx, f);
            mask[sIdx] = 'R';
          }
        });
        soundEngine.strumGrip(notesData, mask);
      }
      return;
    }

    if (gripToUse && Array.isArray(gripToUse.strings)) {
      const notesData = Array.from({ length: activePsg.notes.length }, (_, sIdx) => {
        if (!gripToUse.strings[sIdx]) return null;
        const sFret = (gripToUse.stringFrets && gripToUse.stringFrets[sIdx] !== null)
          ? gripToUse.stringFrets[sIdx]!
          : gripToUse.fret;
        return gripToUse.notesData?.[sIdx] || activePsg.getNoteAt(sIdx, sFret);
      });
      const hasExplicitRootVoice = gripToUse.strings.some(r => String(r) === 'R');
      const isRootlessOrSlashBass =
        activeMode === 'chord' && (!hasExplicitRootVoice || Boolean(gripToUse.isRootless) || bassFilter !== 'any');
      if (isRootlessOrSlashBass) {
        const impliedRoot = bassFilter !== 'any' ? bassFilter : gripToUse.chord?.rootName || rootNote;
        soundEngine.strumGripWithBass(notesData, gripToUse.strings, new Note(`${impliedRoot}2`).num);
      } else {
        soundEngine.strumGrip(notesData, gripToUse.strings);
      }
      return;
    }

    const notesAtFret = activePsg.getNotesAt(activeFret);
    if (activeMode === 'scale') {
      const sc = new Scale(rootNote, scaleType);
      const mask = notesAtFret.map((d, sIdx) => (!muted.has(sIdx) && d?.note) ? sc.contains(d) : 0);
      soundEngine.strumGrip(notesAtFret, mask);
      return;
    }

    const ch = new Chord(rootNote, chordType, bassFilter);
    const ev = ch.evaluateVoicingAtFret(notesAtFret, muted);
    const mask = ev ? ev.strings : notesAtFret.map((d, sIdx) => (!muted.has(sIdx) && d?.note) ? ch.contains(d) : 0);
    const hasRootVoice = mask.some((r: string | number) => String(r) === 'R');
    if (!hasRootVoice || bassFilter !== 'any') {
      const impliedRoot = bassFilter !== 'any' ? bassFilter : rootNote;
      soundEngine.strumGripWithBass(notesAtFret, mask, new Note(`${impliedRoot}2`).num);
    } else {
      soundEngine.strumGrip(notesAtFret, mask);
    }
  };

  const getCurrentHighlightedFretboardGrip = (): GripCandidate =>
    buildHighlightedFretboardGripCandidate({
      activeMode,
      psg,
      highlightedFret,
      activeGripOverride,
      selectedGripStrings,
      mutedStrings: mutedStringsMap[currentNeck],
      musicalObject: activeMusicalObj,
      activeChord: activeMode === 'gripanalyzer' ? (activeLensChord || activeChord) : activeChord
    });

  const getActiveContextualSelectionCandidate = (): GripCandidate => {
    if (activeMode === 'tabwriter') {
      const currStep = tabWriterState.steps[tabWriterState.cursorIdx];
      if (currStep && currStep.type === 'note' && currStep.notes && Object.keys(currStep.notes).length > 0) {
        return buildGripCandidateFromTabStep({
          step: currStep,
          psg,
          defaultFret: highlightedFret,
          activeChord
        });
      }
    }
    return getCurrentHighlightedFretboardGrip();
  };

  // Stamp grip to tab scratchpad
  const handleStampGripToTab = (entry: GripCandidate, label?: string) => {
    const nextSteps = [...tabWriterState.steps];
    const notesMap = gripCandidateToTabNotes(entry, psg, { preserveCustomMeta: true });

    const noteCount = Object.keys(notesMap).length;
    if (noteCount === 0) {
      showToast(`No highlighted notes at Fret ${entry.fret} to stamp!`);
      return;
    }

    const resolvedLabel =
      label ||
      entry.chord?.name ||
      (activeMode === 'scale' ? `${activeScale.rootName} ${getScaleDisplayName(activeScale.type)}` : activeChord.name);

    const curr = nextSteps[tabWriterState.cursorIdx];
    if (curr && curr.type === 'note' && Object.keys(curr.notes || {}).length === 0 && !curr.chordLabel) {
      curr.chordLabel = resolvedLabel;
      curr.notes = notesMap;
    } else {
      nextSteps.push({
        type: 'note',
        duration: tabWriterState.duration,
        chordLabel: resolvedLabel,
        notes: notesMap
      });
    }

    const nextState = {
      ...tabWriterState,
      steps: nextSteps,
      cursorIdx: nextSteps.length - 1
    };
    setTabWriterState(nextState);
    showToast(
      `Stamped ${resolvedLabel} (${noteCount} ${noteCount === 1 ? 'note' : 'notes'} @ Fret ${entry.fret}) to Tab Writer`,
      { label: 'Open Tab Writer →', targetMode: 'tabwriter' }
    );
  };

  // Batch stamp a multi-step scale pocket / harmonized pathway / diagonal run into Tab Writer
  const handleStampScaleRunToTab = (
    items: { grip: GripCandidate; label: string }[],
    summaryToastLabel: string
  ) => {
    if (!items || items.length === 0) return;
    const nextSteps = [...tabWriterState.steps];

    items.forEach((item, idx) => {
      const entry = item.grip;
      const notesMap = gripCandidateToTabNotes(entry, psg);
      if (Object.keys(notesMap).length === 0) return;

      const curr = nextSteps[tabWriterState.cursorIdx];
      if (
        idx === 0 &&
        curr &&
        curr.type === 'note' &&
        Object.keys(curr.notes || {}).length === 0 &&
        !curr.chordLabel
      ) {
        curr.chordLabel = item.label;
        curr.notes = notesMap;
      } else {
        nextSteps.push({
          type: 'note',
          duration: tabWriterState.duration,
          chordLabel: item.label,
          notes: notesMap
        });
      }
    });

    const nextState = {
      ...tabWriterState,
      steps: nextSteps,
      cursorIdx: nextSteps.length - 1
    };
    setTabWriterState(nextState);
    showToast(`✓ Stamped ${summaryToastLabel} to Tab Writer`, {
      label: 'Open Tab Writer →',
      targetMode: 'tabwriter'
    });
  };

  // Stamp any grip from Chords, Scales, Grip Lab, Fretboard, or MIDI Converter via Universal Stamp Target Picker (#chartStampTargetModal)
  const handleStampGripToChart = (entry: GripCandidate, label?: string) => {
    setChartStampModalPayload({
      kind: 'grip',
      grip: entry,
      chordLabel: label || entry.chord?.name,
      sourceMode: activeMode
    });
  };

  // Strum scale run
  const handlePlayHarmonizedPathway = (steps: any[], _scaleObj: Scale) => {
    if (!Array.isArray(steps) || steps.length === 0) return;
    soundEngine.init();
    const stepDurationSec = 0.48;
    const events = steps.map((st, idx) => ({
      stepIndex: idx,
      timeOffsetSec: idx * stepDurationSec,
      durationSec: stepDurationSec,
      triggerAudio: (audioTime: number) => {
        (st.cellNotes || []).forEach((c: any) => {
          if (c.data?.note) {
            soundEngine.playNote(c.data.note, {
              startNote: c.data.openFretNote,
              audioTime,
              duration: 0.65,
              stringIdx: c.sIdx,
              fret: st.fret
            });
          }
        });
      }
    }));

    soundEngine.startSequenceScheduler({
      events,
      totalDurationSec: steps.length * stepDurationSec + 0.25,
      loop: false,
      onVisualStepChange: (stepIdx: number) => {
        const st = steps[stepIdx];
        if (!st) return;
        const act: Record<string, boolean> = {};
        (st.mechList || []).forEach((m: string) => {
          act[m] = true;
        });
        setHighlightedFret(st.fret);
        setActuated(act);
      }
    });
  };

  // Shared solved voice-leading path for Progression Lab & Main Fingerboard
  const computedProgressionPath = React.useMemo(() => {
    return computeProgressionVoiceLeading(
      progressionSlots,
      basePsg,
      progAnchorZone,
      progGrabFilter,
      progAnchorZone === 'locked' ? progLockedAnchorFret : 0,
      progStepOverrides,
      {
        profile: progSolverProfile,
        allowRootless: progAllowRootless,
        includeSlants: progIncludeSlants,
        maxFret: Math.max(15, fbMaxFret || 15),
        loopTurnaround: progLoop
      }
    );
  }, [
    progressionSlots,
    basePsg,
    progAnchorZone,
    progGrabFilter,
    progLockedAnchorFret,
    progStepOverrides,
    progSolverProfile,
    progAllowRootless,
    progIncludeSlants,
    fbMaxFret,
    progLoop
  ]);

  const safeProgSlotIdx = Math.max(
    0,
    Math.min(
      Math.max(0, progressionSlots.length - 1),
      progPlaying && progActiveStepIdx >= 0 ? progActiveStepIdx : progSelectedSlotIdx
    )
  );

  const handleProgressionFretSelect = React.useCallback(
    (targetFret: number, forceReharmonize = false) => {
      if (progPlaying) setProgPlaying(false);
      const currentSlot = progressionSlots[safeProgSlotIdx];
      const currentGrip = activeGripOverride || computedProgressionPath[safeProgSlotIdx];
      if (!currentSlot) return;

      if ((forceReharmonize || progSlideReharmonize) && currentGrip) {
        const synced = computeUpdatedProgressionSlot({
          kind: 'slide',
          targetFret,
          currentGrip,
          slot: currentSlot,
          psg,
          keyRoot: rootNote,
          prevSlot: progressionSlots[safeProgSlotIdx - 1] || undefined,
          nextSlot: progressionSlots[safeProgSlotIdx + 1] || undefined
        });
        const nextSlots = [...progressionSlots];
        nextSlots[safeProgSlotIdx] = synced.nextSlot;
        commitProgressionState(nextSlots);
        setHighlightedFret(targetFret);
        setActiveGripOverride(synced.nextGrip);
        handleStrumActive(targetFret, synced.nextGrip);
        showToast(
          `Slide & Re-Harmonize: Step #${safeProgSlotIdx + 1} updated to ${synced.nextSlot.root}${synced.nextSlot.type === 'M' ? '' : synced.nextSlot.type} @ Fret ${targetFret}`
        );
        return;
      }

      // Non-destructive anchor or current-chord re-voicing
      if (progAnchorZone === 'locked') {
        setProgLockedAnchorFret(targetFret);
        setHighlightedFret(targetFret);
        showToast(`Anchored Voice-Leading Zone around Fret ${targetFret} (±2 frets)`);
        return;
      }

      const stepPath = computedProgressionPath[safeProgSlotIdx];
      const pathCands = stepPath?.allCandidates || [];
      const chordObj = new Chord(currentSlot.root, currentSlot.type, currentSlot.bass);
      const wideCands = findChordPositions(
        chordObj,
        basePsg,
        false,
        progGrabFilter,
        progIncludeSlants,
        2,
        new Set<number>(),
        {
          allowRootless: progAllowRootless || progSolverProfile === 'guide_shells',
          maxFret: Math.max(15, fbMaxFret || 15),
          maxResults: 240
        }
      );
      const pool = wideCands.length > 0 ? wideCands : pathCands;
      if (pool.length === 0) {
        setHighlightedFret(targetFret);
        showToast(`No ${chordObj.name} voicing available near Fret ${targetFret}`);
        return;
      }

      const sortedByFret = [...pool].sort(
        (a, b) =>
          Math.abs(a.fret - targetFret) - Math.abs(b.fret - targetFret) ||
          (b.score || 0) - (a.score || 0)
      );
      const bestCand = sortedByFret[0];
      const matchingPathIdx = pathCands.findIndex(
        c =>
          c.fret === bestCand.fret &&
          c.mechLabel === bestCand.mechLabel &&
          (c.strings || []).map(Boolean).join(',') === (bestCand.strings || []).map(Boolean).join(',')
      );

      if (matchingPathIdx >= 0) {
        const nextSlots = [...progressionSlots];
        if (nextSlots[safeProgSlotIdx]?.lockedGrip) {
          const { lockedGrip: _drop, ...cleanSlot } = nextSlots[safeProgSlotIdx];
          nextSlots[safeProgSlotIdx] = cleanSlot;
        }
        commitProgressionState(nextSlots, {
          ...progStepOverrides,
          [safeProgSlotIdx]: matchingPathIdx
        });
      } else {
        const nextSlots = [...progressionSlots];
        nextSlots[safeProgSlotIdx] = {
          ...currentSlot,
          lockedGrip: bestCand
        };
        const nextOv = { ...progStepOverrides };
        delete nextOv[safeProgSlotIdx];
        commitProgressionState(nextSlots, nextOv);
      }

      const act: Record<string, boolean> = {};
      (bestCand.mechList || []).forEach(m => {
        act[m] = true;
      });
      const nextPsg = commitActuatedState(act);
      setHighlightedFret(bestCand.fret);
      setActiveGripOverride(bestCand);
      soundEngine.strumGrip(bestCand.notesData || nextPsg.getNotesAt(bestCand.fret), bestCand.strings);
      showToast(
        `Re-voiced ${chordObj.name} @ Fret ${bestCand.fret} (${bestCand.mechLabel || 'Open'}) · Alt+Click fret to transpose chord`
      );
    },
    [
      progPlaying,
      progressionSlots,
      safeProgSlotIdx,
      activeGripOverride,
      computedProgressionPath,
      progSlideReharmonize,
      psg,
      basePsg,
      rootNote,
      progAnchorZone,
      progGrabFilter,
      progIncludeSlants,
      progAllowRootless,
      progSolverProfile,
      fbMaxFret,
      progStepOverrides,
      commitProgressionState
    ]
  );

  // Cmd/Ctrl+Z and Cmd/Ctrl+Shift+Z Undo/Redo shortcuts when in Voice-Leading Studio
  React.useEffect(() => {
    if (activeMode !== 'progression') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleProgRedo();
        else handleProgUndo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleProgRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeMode, handleProgUndo, handleProgRedo]);

  // Sync main fingerboard to the active progression slot when in Progression Lab (both paused and during playback)
  React.useEffect(() => {
    if (activeMode !== 'progression') return;
    const step = computedProgressionPath[safeProgSlotIdx];
    if (!step) return;
    const act: Record<string, boolean> = {};
    (step.mechList || []).forEach(m => {
      act[m] = true;
    });
    const currentActKeys = Object.keys(actuated)
      .filter(k => actuated[k])
      .sort()
      .join(',');
    const nextActKeys = (step.mechList || [])
      .slice()
      .sort()
      .join(',');
    setHighlightedFret(step.fret);
    setActiveGripOverride(step);
    if (currentActKeys !== nextActKeys) {
      setActuated(act);
    }
  }, [activeMode, safeProgSlotIdx, computedProgressionPath, progPlaying]);

  // Compute Tab Writer Fretboard Ribbon Steps once per score/copedent edit,
  // and map active playhead/cursor step index in O(log N) per beat tick.
  const { playableTabEntries, tabFretboardSteps } = React.useMemo(() => {
    const entries = tabWriterState.steps
      .map((st, rawIdx) => ({ st, rawIdx }))
      .filter(item => item.st.type !== 'bar');
    const fallbackChord = new Chord(rootNote, chordType, bassFilter);
    let runningFret = 0;
    const steps: ProgressionPathStep[] = entries.map((item, beatIdx) => {
      const cand = buildGripCandidateFromTabStep({
        step: item.st,
        psg: basePsg,
        defaultFret: runningFret,
        activeChord: fallbackChord
      });
      runningFret = cand.fret;
      const noteKeys = Object.keys(item.st.notes || {});
      let displayLabel = item.st.chordLabel || (item.st.type === 'rest' ? 'Rest' : '');
      if (!displayLabel && noteKeys.length > 0) {
        const matches = analyzeGripChordCandidates({
          grip: cand,
          psg: basePsg,
          keyRoot: rootNote
        });
        displayLabel = matches[0]?.chordSymbol || `Beat ${beatIdx + 1}`;
      }
      if (!displayLabel) {
        displayLabel = `Beat ${beatIdx + 1}`;
      }
      const stepCh = new Chord(
        cand.chord?.rootName || rootNote,
        cand.chord?.type || chordType,
        cand.chord?.bassSpec || 'any'
      );
      stepCh.name = displayLabel;
      return {
        ...cand,
        candidateIdx: 0,
        allCandidates: [cand],
        transition: null,
        chord: stepCh,
        stepIndex: beatIdx,
        fretJump: 0,
        commonToneCount: 0
      };
    });

    return {
      playableTabEntries: entries,
      tabFretboardSteps: steps
    };
  }, [tabWriterState.steps, basePsg, rootNote, chordType, bassFilter]);

  const activeTabRibbonIdx = React.useMemo(() => {
    const activeRawIdx =
      isTabPlaying && tabWriterState.playingIdx >= 0
        ? tabWriterState.playingIdx
        : tabWriterState.cursorIdx;
    return findRibbonIndexForStep(playableTabEntries, activeRawIdx);
  }, [playableTabEntries, tabWriterState.cursorIdx, tabWriterState.playingIdx, isTabPlaying]);

  // Sync main fingerboard to the active Tab Writer beat during selection AND real-time playback
  React.useEffect(() => {
    if (activeMode !== 'tabwriter') return;
    const step = tabFretboardSteps[activeTabRibbonIdx];
    if (!step) return;
    const act: Record<string, boolean> = {};
    (step.mechList || []).forEach(m => {
      act[m] = true;
    });
    const nextActKeys = (step.mechList || [])
      .slice()
      .sort()
      .join(',');
    setHighlightedFret(prev => (prev === step.fret ? prev : step.fret));
    setActiveGripOverride(prev => (prev === step ? prev : step));
    setActuated(prev => {
      const currentActKeys = Object.keys(prev)
        .filter(k => prev[k])
        .sort()
        .join(',');
      return currentActKeys === nextActKeys ? prev : act;
    });
  }, [activeMode, activeTabRibbonIdx, tabFretboardSteps, isTabPlaying]);

  // Progression Playback Loop via WebAudio Hardware-Clock Lookahead Scheduler + rAF Playhead Polling
  React.useEffect(() => {
    if (!progPlaying) {
      soundEngine.clearScheduledTimeouts();
      soundEngine.stopSequenceScheduler();
      setProgActiveStepIdx(-1);
      return;
    }

    let isMounted = true;
    let rafId = 0;
    const clampedBpm = Math.max(40, Math.min(220, progBpm));
    const beatSec = 60 / clampedBpm;

    const isPairLoop =
      progLoopPairIdx !== null &&
      progLoopPairIdx >= 0 &&
      progLoopPairIdx + 1 < computedProgressionPath.length;
    const activeIndices = isPairLoop
      ? [progLoopPairIdx!, progLoopPairIdx! + 1]
      : computedProgressionPath.map((_, i) => i);

    soundEngine.ensureRunning().then(() => {
      if (!isMounted || activeIndices.length === 0) return;

      const scheduledEvents = activeIndices.map((idx, seqPos) => {
        const stepGrip = computedProgressionPath[idx];
        const prevIdx = seqPos > 0 ? activeIndices[seqPos - 1] : null;
        const prevGrip = prevIdx !== null ? computedProgressionPath[prevIdx] : null;
        const beats = progressionSlots[idx]?.beats ?? 2;
        const durationSec = Math.max(0.25, beatSec * beats);
        const nextIdx = activeIndices[(seqPos + 1) % activeIndices.length];
        const nextBeats = progressionSlots[nextIdx]?.beats ?? 2;
        const nextDurSec = beatSec * nextBeats;

        return {
          stepIndex: idx,
          durationSec,
          triggerAudio: (audioTime: number, dur: number) => {
            const audibleSet = progAudibleSlotsRef.current;
            if (audibleSet && !audibleSet.has(idx)) return;
            const notesData = stepGrip.notesData || psg.getNotesAt(stepGrip.fret);

            soundEngine.glideOrStrumProgressionStep({
              notesData,
              stringMaskArray: stepGrip.strings,
              fret: stepGrip.fret,
              prevFret: prevGrip ? prevGrip.fret : null,
              legatoGlide: progLegatoGlide,
              audioTime,
              durationSec: Math.max(0.45, dur * 0.96),
              sustainTailSec: progLegatoGlide ? Math.min(2.4, nextDurSec * 0.85) : 0
            });

            if (progBackingBand) {
              const chordMidis = (stepGrip.strings || [])
                .map((r, sIdx) => (r ? notesData?.[sIdx]?.note?.num : undefined))
                .filter((m): m is number => typeof m === 'number')
                .map(m => {
                  let n = m;
                  while (n < 48) n += 12;
                  while (n > 72) n -= 12;
                  return n;
                });
              if (chordMidis.length > 0) {
                soundEngine.playRhodesPadVoicing(chordMidis.slice(0, 4), dur * 0.9, audioTime);
              }
              const rawBass = stepGrip.bassMidi ?? chordMidis[0] ?? 48;
              let walkRoot = rawBass;
              while (walkRoot < 36) walkRoot += 12;
              while (walkRoot > 50) walkRoot -= 12;
              const nextRootPc = Note.pitchClassFromName(progressionSlots[nextIdx]?.root || 'C');
              const currRootPc = Note.pitchClassFromName(progressionSlots[idx]?.root || 'C');
              const walkPattern = [
                walkRoot,
                walkRoot + 7,
                walkRoot + (((currRootPc + 4) % 12) - currRootPc + 12) % 12,
                36 + ((nextRootPc + 11) % 12)
              ];
              for (let b = 0; b < beats; b++) {
                soundEngine.playWalkingBassNote(
                  walkPattern[b % walkPattern.length],
                  beatSec * 0.84,
                  audioTime + b * beatSec
                );
                soundEngine.playMetronomeSubdivisionClick(
                  b === 0 ? 'downbeat' : 'beat',
                  audioTime + b * beatSec
                );
              }
            }
          }
        };
      });

      const launchSequence = () => {
        if (!isMounted) return;
        soundEngine.startSequenceScheduler(scheduledEvents, progLoop || isPairLoop, () => {
          if (!isMounted) return;
          setProgPlaying(false);
          setProgActiveStepIdx(-1);
        });

        let lastPolledStep = -1;
        const pollProgressionPlayhead = () => {
          if (!isMounted) return;
          const currStep = soundEngine.getSequencePlayheadStep();
          if (currStep >= 0 && currStep !== lastPolledStep) {
            lastPolledStep = currStep;
            setProgActiveStepIdx(currStep);
            setProgSelectedSlotIdx(currStep);
          }
          if (soundEngine.isSequenceRunning()) {
            rafId = requestAnimationFrame(pollProgressionPlayhead);
          }
        };
        rafId = requestAnimationFrame(pollProgressionPlayhead);
      };

      if (progCountIn) {
        const nowAudio = soundEngine.getCurrentAudioTime() + 0.03;
        for (let b = 0; b < 4; b++) {
          soundEngine.playMetronomeSubdivisionClick(b === 0 ? 'downbeat' : 'beat', nowAudio + b * beatSec);
        }
        soundEngine.scheduleTimeout(launchSequence, Math.round(beatSec * 4 * 1000));
      } else {
        launchSequence();
      }
    });

    return () => {
      isMounted = false;
      if (rafId) cancelAnimationFrame(rafId);
      soundEngine.clearScheduledTimeouts();
      soundEngine.stopSequenceScheduler();
    };
  }, [
    progPlaying,
    progLoop,
    progLoopPairIdx,
    progBpm,
    progLegatoGlide,
    progBackingBand,
    progCountIn,
    progressionSlots,
    computedProgressionPath,
    psg
  ]);

  // Tab Playback Loop via WebAudio Hardware-Clock Lookahead Scheduler
  React.useEffect(() => {
    if (!isTabPlaying) {
      soundEngine.stopSequenceScheduler();
      setTabWriterState(prev => (prev.playingIdx !== -1 ? { ...prev, playingIdx: -1 } : prev));
      return;
    }

    let isMounted = true;

    soundEngine.ensureRunning().then(() => {
      if (!isMounted) return;
      const steps = tabWriterState.steps;
      const effectiveBpm = Math.max(20, tabWriterState.bpm * tabPlaybackSpeed);
      const secPerBeat = 60 / effectiveBpm;
      const useRhythm = Boolean(tabWriterState.rhythmEnabled);

      const scheduledEvents: {
        stepIndex: number;
        durationSec: number;
        triggerAudio: (audioTime: number, durSec: number) => void;
      }[] = [];

      steps.forEach((st, idx) => {
        if (st.type === 'bar' || (!useRhythm && st.type === 'rest')) return;
        const durBeats = useRhythm
          ? (st.duration === 'w'
              ? 4
              : st.duration === 'h'
              ? 2
              : st.duration === '8'
              ? 0.5
              : st.duration === '16'
              ? 0.25
              : 1) *
            (st.dotted ? 1.5 : 1) *
            (st.triplet ? 2 / 3 : 1)
          : 1;
        const durationSec = Math.max(0.08, durBeats * secPerBeat);

        const precomputedNotes =
          st.type === 'note' && st.notes
            ? Object.entries(st.notes).map(([sKey, nInfo]) => {
                const sIdx = parseInt(sKey, 10);
                const soundingMidi = getTabNoteSoundingMidi(
                  basePsg,
                  sIdx,
                  nInfo.fret,
                  nInfo.mechs
                );
                return {
                  noteObj: new Note(soundingMidi),
                  stringIdx: sIdx,
                  fret: nInfo.fret
                };
              })
            : [];

        scheduledEvents.push({
          stepIndex: idx,
          durationSec,
          triggerAudio: (audioTime: number, durSec: number) => {
            if (precomputedNotes.length === 0) return;
            const playDur = Math.max(0.35, durSec * 1.15);
            for (let i = 0; i < precomputedNotes.length; i++) {
              const pn = precomputedNotes[i];
              soundEngine.playNote(pn.noteObj, {
                audioTime,
                stringIdx: pn.stringIdx,
                fret: pn.fret,
                duration: playDur
              });
            }
          }
        });
      });

      if (scheduledEvents.length === 0) {
        setIsTabPlaying(false);
        setTabWriterState(prev => (prev.playingIdx !== -1 ? { ...prev, playingIdx: -1 } : prev));
        return;
      }

      soundEngine.startSequenceScheduler({
        events: scheduledEvents,
        loop: false,
        onVisualStepChange: currIdx => {
          if (!isMounted || currIdx < 0) return;
          setTabWriterState(prev =>
            prev.playingIdx === currIdx && prev.cursorIdx === currIdx
              ? prev
              : { ...prev, playingIdx: currIdx, cursorIdx: currIdx }
          );
        },
        onComplete: () => {
          if (!isMounted) return;
          setIsTabPlaying(false);
          setTabWriterState(prev => (prev.playingIdx !== -1 ? { ...prev, playingIdx: -1 } : prev));
        }
      });
    });

    return () => {
      isMounted = false;
      soundEngine.stopSequenceScheduler();
    };
  }, [
    isTabPlaying,
    tabWriterState.bpm,
    tabPlaybackSpeed,
    tabWriterState.steps,
    tabWriterState.rhythmEnabled,
    basePsg
  ]);

  // Share Link generator (supports v:4 Deflate compression + embedded Nashville Chart)
  const handleShareLink = async () => {
    try {
      let currentNnsChart = null;
      try {
        const rawNns = localStorage.getItem('pedalgogue_nns_chart_v2');
        if (rawNns) {
          const parsedNns = JSON.parse(rawNns);
          if (parsedNns && Array.isArray(parsedNns.rows)) currentNnsChart = parsedNns;
        }
      } catch {}

      const payload = buildCompactStudioSharePayload({
        currentNeck,
        activeMode,
        rootNote,
        chordType,
        scaleType,
        bassFilter,
        includeSlants,
        highlightedFret,
        selectedPresetKeys,
        copedentMap,
        actuated,
        selectedGripStrings,
        progressionSlots,
        tabWriter: {
          title: tabWriterState.title,
          bpm: tabWriterState.bpm,
          timeSig: tabWriterState.timeSig,
          steps: tabWriterState.steps
        },
        nnsChart: currentNnsChart
      });
      const encoded = await encodeStudioSharePayloadCompressed(payload).catch(() =>
        encodeStudioSharePayload(payload)
      );
      const baseUrl = window.location.href.split('#')[0];
      const fullUrl = `${baseUrl}#studio=${encoded}`;
      try {
        window.history.replaceState(null, '', `#studio=${encoded}`);
      } catch (e) {}
      setShareModalUrl(fullUrl);
      mirrorStudioStorageToIdb().catch(() => {});

      navigator.clipboard
        ?.writeText(fullUrl)
        .then(() => {
          showToast('Copied Compressed Studio Link to Clipboard!');
        })
        .catch(() => {
          showToast('Compressed share link ready!');
        });
    } catch (e) {
      showToast('Could not encode share link');
    }
  };

  // Restore State from Hash & IndexedDB mirror on Mount
  React.useEffect(() => {
    hydrateStudioStorageFromIdb().catch(() => {});
    const onPageHide = () => {
      mirrorStudioStorageToIdb().catch(() => {});
    };
    window.addEventListener('pagehide', onPageHide);

    const hash = window.location.hash || '';
    if (hash.startsWith('#studio=')) {
      decodeStudioSharePayloadAsync(hash).then(data => {
        if (!data) return;
        if (data.pk) {
          setSelectedPresetKeys(prev => ({ ...prev, ...data.pk }));
        }
        setCopedentMap(prev => resolveSharedCopedentMap(data, prev, COPEDENT_PRESETS));
        if (data.n) setCurrentNeck(data.n);
        if (data.m) setActiveMode(data.m);
        if (data.r) setRootNote(data.r);
        if (data.ct) setChordType(data.ct);
        if (data.st) setScaleType(data.st);
        if (data.bf) setBassFilter(data.bf);
        if (typeof data.sl === 'boolean') setIncludeSlants(data.sl);
        if (typeof data.hf === 'number') setHighlightedFret(data.hf);
        if (data.act) {
          setTimeout(() => setActuated(data.act!), 0);
        }
        if (data.ga) setSelectedGripStrings(data.ga);
        if (Array.isArray(data.pr)) setProgressionSlots(data.pr);
        if (data.tw && Array.isArray(data.tw.steps)) {
          setTabWriterState(prev => ({
            ...prev,
            title: data.tw?.title || prev.title,
            bpm: data.tw?.bpm || prev.bpm,
            timeSig: data.tw?.timeSig || prev.timeSig,
            steps: data.tw!.steps!
          }));
        }
        if (data.nc && Array.isArray(data.nc.rows)) {
          try {
            localStorage.setItem('pedalgogue_nns_chart_v2', JSON.stringify(data.nc));
          } catch {}
          window.dispatchEvent(new CustomEvent('pedalgogue:chart-updated', { detail: { doc: data.nc } }));
        }
        showToast('Restored shared Pedal Steel state from link!');
      });
    }
    return () => window.removeEventListener('pagehide', onPageHide);
  }, []);

  // Synchronize system-wide flat vs sharp note spelling based on the active Smart Key Signature
  const preferFlats = isSmartFlatKey(rootNote, activeMode === 'scale' ? scaleType : chordType);
  Note.setGlobalPreferFlats(preferFlats);

  const activeChord = React.useMemo(() => {
    Note.setGlobalPreferFlats(preferFlats);
    return new Chord(rootNote, chordType, bassFilter);
  }, [rootNote, chordType, bassFilter, preferFlats]);

  const activeScale = React.useMemo(() => {
    Note.setGlobalPreferFlats(preferFlats);
    return new Scale(rootNote, scaleType);
  }, [rootNote, scaleType, preferFlats]);

  const activeMusicalObj = activeMode === 'scale' ? activeScale : activeChord;
  const activeMechsList = Object.keys(psg.actuated).filter(m => psg.actuated[m]);
  const engagedMechsLabel = activeMechsList.length > 0 ? activeMechsList.join(' + ') : 'Open';
  const currentPresetLabel = COPEDENT_PRESETS[selectedPresetKeys[currentNeck]]?.label || 'Custom Copedent';

  const handleWorkstationModeChange = (mode: WorkstationMode) => {
    if (typeof document !== 'undefined') {
      const tt = document.getElementById('pgSmartTooltip');
      if (tt) tt.style.display = 'none';
    }
    soundEngine.stopAllVoices();
    setIsTabPlaying(false);
    setProgPlaying(false);
    setIsTabStandMode(false);
    if (mode !== activeMode) setActiveGripOverride(null);
    if (mode !== 'scale') setHighlightedPocketFrets([]);
    // When switching to Chord Identifier via mode tabs, keep selection clean unless explicitly sent via pipeline
    if (mode === 'gripanalyzer' && !gripLabToastShownRef.current) {
      gripLabToastShownRef.current = true;
      showStudioToast('Chord Identifier — Tap strings on the neck to name a chord', {
        duration: 2400
      });
    }
    setActiveMode(mode);
    onExternalModeChange?.(mode);
    if (mode !== 'quiz') {
      setIsQuizSessionActive(false);
    }
    const rec = getRecommendedLayoutForMode(mode, densityMode);
    setConsoleLayoutMode(rec.consoleMode);
    const isScoreFocusedMode =
      mode === 'righthand' ||
      mode === 'nnschart' ||
      mode === 'tabwriter';
    setIsFretboardCollapsed(
      isScoreFocusedMode ? true : rec.fretboardCollapsed
    );
    if (mode === 'progression' || mode === 'quiz' || mode === 'tabwriter') {
      setIsSlimNeck(true);
    } else if (mode === 'chord' || mode === 'scale' || mode === 'gripanalyzer') {
      setIsSlimNeck(false);
    }
    if (mode === 'righthand' || mode === 'quiz' || mode === 'nnschart' || mode === 'tabwriter' || mode === 'chord' || mode === 'scale') {
      setMobileActiveBay('none');
    }
  };

  const handleToggleDensityMode = (nextDensity?: WorkspaceDensityMode) => {
    const resolved: WorkspaceDensityMode =
      nextDensity || (densityMode === 'focused' ? 'studio' : 'focused');
    setDensityMode(resolved);
    const rec = getRecommendedLayoutForMode(activeMode, resolved);
    setConsoleLayoutMode(rec.consoleMode);
    setIsFretboardCollapsed(rec.fretboardCollapsed);
  };

  const handleSelectQuickStartGoal = (goal: QuickStartGoalPreset) => {
    handleWorkstationModeChange(goal.targetMode);
    setConsoleLayoutMode(goal.consoleMode);
    setIsFretboardCollapsed(goal.fretboardCollapsed);
    showToast(`Workspace configured for: ${goal.title}`);
  };

  const handleExecuteStudioCommand = (cmd: StudioCommandItem) => {
    const p = cmd.payload || {};
    if (p.mode) {
      handleWorkstationModeChange(p.mode);
    }
    if (p.rootNote) {
      setRootNote(p.rootNote);
      setActiveGripOverride(null);
    }
    if (p.chordType) {
      setChordType(p.chordType);
      setActiveGripOverride(null);
    }
    if (p.scaleType) {
      setScaleType(p.scaleType);
      setHighlightedPocketFrets([]);
    }
    if (typeof p.fret === 'number') {
      setHighlightedFret(p.fret);
      setActiveGripOverride(null);
      handleStrumActive(p.fret, null);
    }
    if (p.presetKey && p.neck) {
      setCurrentNeck(p.neck);
      setSelectedPresetKeys(prev => ({ ...prev, [p.neck!]: p.presetKey! }));
      const preset = COPEDENT_PRESETS[p.presetKey];
      if (preset) {
        setCopedentMap(prev => ({
          ...prev,
          [p.neck!]: JSON.parse(JSON.stringify(preset.data))
        }));
      }
    }
    showToast(`Jumped to: ${cmd.label}`);
  };

  // Transport exact highlighted notes at the selected fret into Grip Lab
  const handleTransportToGripLab = (explicitGrip?: GripCandidate) => {
    const cand = explicitGrip || getActiveContextualSelectionCandidate();
    const gripMap = extractGripStringsMapFromCandidate(cand);
    const noteCount = Object.keys(gripMap).length;
    if (noteCount === 0) {
      showToast(`No highlighted notes at Fret ${cand.fret} to send to Grip Lab!`);
      return;
    }

    const act: Record<string, boolean> = {};
    (cand.mechList || []).forEach(m => {
      act[m] = true;
    });
    setActuated(act);
    setHighlightedFret(cand.fret);
    setSelectedGripStrings(gripMap);
    if (cand.chord) {
      setActiveLensChord(cand.chord);
    }
    setActiveGripOverride(null);
    setActiveMode('gripanalyzer');
    const rec = getRecommendedLayoutForMode('gripanalyzer', densityMode);
    setConsoleLayoutMode(rec.consoleMode);
    setIsFretboardCollapsed(false);
    showToast(
      `Sent ${noteCount} highlighted ${noteCount === 1 ? 'note' : 'notes'} @ Fret ${cand.fret} (${cand.mechLabel}) to Grip Lab`,
      { label: 'Viewing Grip Lab', targetMode: 'gripanalyzer' }
    );
  };

  // Transport active selection into Chords Explorer
  const handleTransportToChords = (explicitGrip?: GripCandidate) => {
    const cand = explicitGrip || getActiveContextualSelectionCandidate();
    const act: Record<string, boolean> = {};
    (cand.mechList || []).forEach(m => {
      act[m] = true;
    });
    setActuated(act);
    setHighlightedFret(cand.fret);
    if (cand.chord?.rootName) {
      setRootNote(cand.chord.rootName);
    }
    if (cand.chord?.typeName || cand.chord?.type) {
      setChordType(cand.chord.typeName || cand.chord.type);
    }
    setActiveGripOverride(cand);
    setActiveMode('chord');
    const rec = getRecommendedLayoutForMode('chord', densityMode);
    setConsoleLayoutMode(rec.consoleMode);
    setIsFretboardCollapsed(false);
    showToast(
      `Loaded ${cand.chord?.name || activeChord.name} @ Fret ${cand.fret} (${cand.mechLabel}) in Chords Explorer`,
      { label: 'Viewing Chords', targetMode: 'chord' }
    );
  };

  // Transport exact voicing of highlighted notes at the selected fret into Progression Lab
  const handleSendChordOrGripToProgression = (
    grip?: GripCandidate,
    label?: string,
    switchToProgression = false
  ) => {
    const cand = grip || getActiveContextualSelectionCandidate();
    const nextSlot = buildChordSlotFromGripCandidate(
      cand,
      rootNote,
      chordType,
      bassFilter === 'any' ? 'R' : bassFilter
    );
    const nextLen = progressionSlots.length + 1;
    setProgressionSlots(prev => [...prev, nextSlot]);
    setProgActiveStepIdx(nextLen - 1);
    setProgSelectedSlotIdx(nextLen - 1);

    if (switchToProgression) {
      const act: Record<string, boolean> = {};
      (cand.mechList || []).forEach(m => {
        act[m] = true;
      });
      setActuated(act);
      setHighlightedFret(cand.fret);
      setActiveGripOverride(cand);
      setActiveMode('progression');
      const rec = getRecommendedLayoutForMode('progression', densityMode);
      setConsoleLayoutMode(rec.consoleMode);
      setIsFretboardCollapsed(false);
    }

    const noteCount = (cand.strings || []).filter(Boolean).length;
    showToast(
      `Added ${label || cand.chord?.name || activeChord.name} (${noteCount} notes @ Fret ${cand.fret} · ${cand.mechLabel}) to Progression Lab (Slot #${nextLen})`,
      { label: 'Open Progression Lab →', targetMode: 'progression' }
    );
  };

  // Shared Pedal / Lever handlers that support Frozen Voice/Pedal Editing in Progression Lab, Chart Writer, and Tab Writer
  const applyPedalStateToActiveTabBeat = (psgOverride?: PedalSteelGuitar) => {
    const activePsg = psgOverride || psg;
    if (isTabPlaying) setIsTabPlaying(false);
    const nextSteps = [...tabWriterState.steps];
    const currIdx = tabWriterState.cursorIdx;
    const curr = nextSteps[currIdx];
    if (!curr || curr.type !== 'note' || !curr.notes || Object.keys(curr.notes).length === 0) {
      return false;
    }
    const updatedNotes: Record<number, any> = {};
    Object.entries(curr.notes).forEach(([sKey, nInfo]) => {
      const sIdx = parseInt(sKey, 10);
      const mechs = Object.keys(activePsg.actuated).filter(
        m => activePsg.actuated[m] && activePsg.pedals[m]?.[sIdx]
      );
      const midi = getTabNoteSoundingMidi(activePsg, sIdx, nInfo.fret, mechs);
      updatedNotes[sIdx] = {
        ...nInfo,
        mechs,
        midi
      };
    });
    const updatedStep: TabStep = {
      ...curr,
      notes: updatedNotes
    };
    const cand = buildGripCandidateFromTabStep({
      step: updatedStep,
      psg: activePsg,
      defaultFret: highlightedFret,
      activeChord
    });
    const matches = analyzeGripChordCandidates({
      grip: cand,
      psg: activePsg,
      keyRoot: rootNote
    });
    if (matches[0]) {
      updatedStep.chordLabel = matches[0].chordSymbol;
      if (cand.chord) cand.chord.name = matches[0].chordSymbol;
    }
    nextSteps[currIdx] = updatedStep;
    const nextTabState = {
      ...tabWriterState,
      steps: nextSteps
    };
    setTabWriterState(nextTabState);
    setActiveGripOverride(cand);
    handleStrumActive(cand.fret, cand, activePsg);
    return true;
  };

  const propagateActuatedChangeToMode = (
    nextPsg: PedalSteelGuitar,
    nextActuated: Record<string, boolean>,
    quizMech: string
  ) => {
    if (activeMode === 'quiz') {
      quizInteractionRef.current?.onPedalToggle?.(quizMech, { ...nextActuated });
      return;
    }
    if (activeMode === 'progression') {
      if (progPlaying) setProgPlaying(false);
      const currentSlot = progressionSlots[safeProgSlotIdx];
      const currentGrip = activeGripOverride || computedProgressionPath[safeProgSlotIdx];
      if (currentSlot && currentGrip) {
        const synced = computeUpdatedProgressionSlot({
          kind: 'pedal',
          currentGrip,
          slot: currentSlot,
          psg: nextPsg,
          keyRoot: rootNote,
          prevSlot: progressionSlots[safeProgSlotIdx - 1] || undefined,
          nextSlot: progressionSlots[safeProgSlotIdx + 1] || undefined
        });
        setProgressionSlots(prev => {
          const next = [...prev];
          if (next[safeProgSlotIdx]) {
            next[safeProgSlotIdx] = synced.nextSlot;
          }
          return next;
        });
        setActiveGripOverride(synced.nextGrip);
        handleStrumActive(synced.nextGrip.fret, synced.nextGrip, nextPsg);
        return;
      }
    } else if (activeMode === 'nnschart' && chartCommandRef.current) {
      chartCommandRef.current.applyPedalChange(nextPsg);
      return;
    } else if (activeMode === 'tabwriter') {
      if (applyPedalStateToActiveTabBeat(nextPsg)) return;
    }
    setActiveGripOverride(null);
  };

  const handlePedalToggle = (mech: string) => {
    const nextActuated = psg.computeToggledActuatedState(mech);
    const nextPsg = commitActuatedState(nextActuated);
    if (bendGlissando) {
      soundEngine.glideActiveVoicesToPsg(nextPsg, highlightedFret);
    }
    propagateActuatedChangeToMode(nextPsg, nextActuated, mech);
  };

  const handleReleaseAllMechs = () => {
    const nextPsg = commitActuatedState({});
    if (bendGlissando) {
      soundEngine.glideActiveVoicesToPsg(nextPsg, highlightedFret);
    }
    propagateActuatedChangeToMode(nextPsg, {}, '');
  };

  const tabNoteStepCount = React.useMemo(
    () =>
      tabWriterState.steps.filter(
        s => s.type === 'rest' || Object.keys(s.notes || {}).length > 0
      ).length,
    [tabWriterState.steps]
  );

  // Expose Imperative Concept Bus Bridge for Unified Conservatory <-> Pedalgogue Synthesis
  React.useEffect(() => {
    if (!bridgeApiRef) return;
    bridgeApiRef.current = {
      setActiveMode: (mode: WorkstationMode) => {
        handleWorkstationModeChange(mode);
      },
      getCounts: () => ({
        progressionCount: progressionSlots.length,
        tabStepCount: tabNoteStepCount
      }),
      openConcept: (
        target: Exclude<PedalgogueTransferTarget, 'satb_studio'>,
        payload: ConservatoryConceptPayload
      ) => {
        soundEngine.init();
        const targetNeck = payload.recommendedNeck || currentNeck;
        const neckChanged = Boolean(payload.recommendedNeck && payload.recommendedNeck !== currentNeck);
        if (neckChanged) {
          setCurrentNeck(targetNeck);
          onExternalNeckChange?.(targetNeck);
        }

        const neckBasePsg = new PedalSteelGuitar(
          copedentMap[targetNeck],
          getExclusivityForNeck(targetNeck)
        );

        const rawRoot = payload.root || (payload.chordSymbol ? parseChordTokenToRootAndType(payload.chordSymbol, rootNote).root : rootNote);
        const normRoot = normalizeSmartKeyRoot(rawRoot || rootNote);
        const normQual = normalizeQualityForChordAtlas(
          payload.chordQuality ||
            (payload.chordSymbol ? parseChordTokenToRootAndType(payload.chordSymbol, normRoot).type : chordType)
        );
        if (payload.root || payload.chordSymbol) {
          setRootNote(normRoot);
          onExternalRootNoteChange?.(normRoot);
        }

        const midisList = payload.midis && payload.midis.length > 0 ? payload.midis : [];

        if (target === 'gripanalyzer') {
          const cand = buildGripCandidateFromMidis(midisList, neckBasePsg, {
            preferredFret: payload.fret ?? highlightedFret,
            explicitMechs: payload.mechs,
            neckId: targetNeck,
            chordRoot: normRoot,
            chordQuality: normQual,
            chordSymbol: payload.chordSymbol || payload.title
          });
          const act: Record<string, boolean> = {};
          (cand.mechList || []).forEach(m => { act[m] = true; });
          const nextPsg = neckBasePsg.withActuatedState(act);
          setActuated(act);
          setHighlightedFret(cand.fret);
          setSelectedGripStrings(extractGripStringsMapFromCandidate(cand));
          if (cand.chord) setActiveLensChord(cand.chord);
          setActiveGripOverride(null);
          handleWorkstationModeChange('gripanalyzer');
          setIsFretboardCollapsed(false);
          soundEngine.strumGrip(cand.notesData || nextPsg.getNotesAt(cand.fret), cand.strings);
          showToast(`Opened "${payload.title}" in Chord Identifier`);
          return;
        }

        if (target === 'chord') {
          const cand = buildGripCandidateFromMidis(midisList, neckBasePsg, {
            preferredFret: payload.fret ?? highlightedFret,
            explicitMechs: payload.mechs,
            neckId: targetNeck,
            chordRoot: normRoot,
            chordQuality: normQual,
            chordSymbol: payload.chordSymbol || payload.title
          });
          const act: Record<string, boolean> = {};
          (cand.mechList || []).forEach(m => { act[m] = true; });
          const nextPsg = neckBasePsg.withActuatedState(act);
          setChordType(normQual);
          setActuated(act);
          setHighlightedFret(cand.fret);
          setActiveGripOverride(cand);
          handleWorkstationModeChange('chord');
          setIsFretboardCollapsed(false);
          soundEngine.strumGrip(cand.notesData || nextPsg.getNotesAt(cand.fret), cand.strings);
          showToast(`Browsing ${normRoot} ${normQual} in Chord Atlas`);
          return;
        }

        if (target === 'scale') {
          const mappedScale = normalizeScaleForScaleMaps(payload.scaleType);
          setScaleType(mappedScale.scaleType);
          setFourStrEngine(payload.fourStrEngine || mappedScale.fourStrEngine || 'diatonic7th');
          setScaleView(payload.scaleView || mappedScale.scaleView || 'pockets');
          handleWorkstationModeChange('scale');
          setIsFretboardCollapsed(false);
          showToast(`Mapped ${normRoot} ${getScaleDisplayName(mappedScale.scaleType)} in Scale Maps`);
          return;
        }

        if (target === 'progression') {
          let nextSlots: ChordSlot[] = [];
          if (payload.progressionSlots && payload.progressionSlots.length > 0) {
            nextSlots = payload.progressionSlots.map(sl => {
              const parsed = sl.chordSymbol ? parseChordTokenToRootAndType(sl.chordSymbol, normRoot) : null;
              return {
                root: normalizeSmartKeyRoot(sl.root || parsed?.root || normRoot),
                type: normalizeQualityForChordAtlas(sl.type || parsed?.type || 'M'),
                bass: sl.bass || 'R',
                beats: sl.beats || 2,
                customChordLabel: sl.label || sl.chordSymbol
              };
            });
          } else {
            const cand = buildGripCandidateFromMidis(midisList, neckBasePsg, {
              preferredFret: payload.fret ?? highlightedFret,
              explicitMechs: payload.mechs,
              neckId: targetNeck,
              chordRoot: normRoot,
              chordQuality: normQual,
              chordSymbol: payload.chordSymbol || payload.title
            });
            nextSlots = [
              ...progressionSlots,
              buildChordSlotFromGripCandidate(cand, normRoot, normQual, 'R')
            ];
          }
          commitProgressionState(nextSlots, {});
          if (payload.bpm) setProgBpm(payload.bpm);
          setProgSelectedSlotIdx(0);
          handleWorkstationModeChange('progression');
          setIsFretboardCollapsed(false);
          showToast(`Loaded "${payload.title}" into Voice-Leading Studio`);
          return;
        }

        if (target === 'nnschart') {
          if (payload.progressionSlots && payload.progressionSlots.length > 0) {
            const slots: ChordSlot[] = payload.progressionSlots.map(sl => {
              const parsed = sl.chordSymbol ? parseChordTokenToRootAndType(sl.chordSymbol, normRoot) : null;
              return {
                root: normalizeSmartKeyRoot(sl.root || parsed?.root || normRoot),
                type: normalizeQualityForChordAtlas(sl.type || parsed?.type || 'M'),
                bass: sl.bass || 'R',
                beats: sl.beats || 4,
                customChordLabel: sl.label || sl.chordSymbol
              };
            });
            const grips = computeProgressionVoiceLeading(slots, neckBasePsg, 'any', '4', 0, {}, {
              allowRootless: true,
              maxFret: 15
            });
            setChartStampModalPayload({
              kind: 'progression',
              slots,
              grips,
              keyRoot: normRoot,
              bpm: payload.bpm || 100,
              sourceMode: 'progression'
            });
          } else {
            const cand = buildGripCandidateFromMidis(midisList, neckBasePsg, {
              preferredFret: payload.fret ?? highlightedFret,
              explicitMechs: payload.mechs,
              neckId: targetNeck,
              chordRoot: normRoot,
              chordQuality: normQual,
              chordSymbol: payload.chordSymbol || payload.title
            });
            setChartStampModalPayload({
              kind: 'grip',
              grip: cand,
              chordLabel: payload.chordSymbol || payload.title,
              sourceMode: 'chord'
            });
          }
          handleWorkstationModeChange('nnschart');
          showToast(`Ready to stamp "${payload.title}" to Nashville Charts`);
          return;
        }

        if (target === 'tabwriter') {
          const groups =
            payload.progressionSlots && payload.progressionSlots.length > 0
              ? payload.progressionSlots.map(sl => {
                  const parsed = sl.chordSymbol ? parseChordTokenToRootAndType(sl.chordSymbol, normRoot) : null;
                  const resolvedRoot = normalizeSmartKeyRoot(sl.root || parsed?.root || normRoot);
                  const resolvedType = normalizeQualityForChordAtlas(sl.type || parsed?.type || 'M');
                  const slMidis =
                    sl.midis && sl.midis.length > 0
                      ? sl.midis
                      : new Chord(
                          resolvedRoot,
                          resolvedType,
                          'any'
                        ).tones.map(t => t.note.num);
                  return {
                    midis: slMidis.length > 0 ? slMidis : midisList.length > 0 ? midisList : [48, 52, 55, 60],
                    label: sl.label || sl.chordSymbol || `${resolvedRoot}${resolvedType === 'M' ? '' : resolvedType}`,
                    duration: payload.defaultDuration || 'h'
                  };
                })
              : [
                  {
                    midis: midisList.length > 0 ? midisList : [48, 52, 55, 60],
                    label: payload.chordSymbol || payload.title,
                    duration: payload.defaultDuration || 'q',
                    mechs: payload.mechs
                  }
                ];
          const steps = buildTabStepsFromMidiChords(groups, neckBasePsg, {
            preferredFret: payload.fret ?? highlightedFret,
            neckId: targetNeck,
            keyRoot: normRoot
          });
          setTabWriterState(prev => ({
            ...prev,
            title: payload.title || prev.title,
            keySignature: normRoot,
            bpm: payload.bpm || prev.bpm,
            steps,
            cursorIdx: 0,
            playingIdx: -1
          }));
          handleWorkstationModeChange('tabwriter');
          showToast(`Engraved "${payload.title}" into Tab & Staff Studio`);
          return;
        }

        if (target === 'quiz') {
          handleWorkstationModeChange('quiz');
          if (payload.trainerModuleId) {
            setTimeout(() => {
              actionRegistryRef.current.trainer?.startModuleQuiz?.(
                payload.trainerModuleId!,
                'standard',
                10
              );
            }, 80);
          }
          showToast(`Opened "${payload.title}" in Ear & Neck Trainer`);
          return;
        }

        if (target === 'righthand') {
          handleWorkstationModeChange('righthand');
          if (payload.bpm) {
            actionRegistryRef.current.pickingDrills?.setBpm?.(payload.bpm);
          }
          showToast(`Loaded "${payload.title}" in Picking Studio`);
        }
      }
    };
    return () => {
      bridgeApiRef.current = null;
    };
  }, [
    bridgeApiRef,
    currentNeck,
    rootNote,
    chordType,
    highlightedFret,
    copedentMap,
    progressionSlots,
    tabNoteStepCount,
    commitProgressionState
  ]);

  const showFretboard = activeMode !== 'quiz' || isQuizSessionActive;
  const pedalBayVariant: 'mechanical' | 'inline-rail' | 'hidden' =
    (activeMode === 'quiz' && !isQuizSessionActive) ||
    (activeMode === 'tabwriter' && !isMobileMode) ||
    (isFretboardCollapsed && !isMobileMode && (activeMode === 'nnschart' || activeMode === 'righthand'))
      ? 'hidden'
      : activeMode === 'gripanalyzer' || (activeMode === 'quiz' && isQuizSessionActive)
        ? 'mechanical'
        : 'inline-rail';

  return (
    <StudioActionRegistryContext.Provider value={actionRegistryRef}>
    <ThemeContext.Provider value={theme}>
      <StudioTierContext.Provider value="pro">
        <div
          id="top"
          className={`min-h-screen font-ui antialiased ${pedalDockVisible ? 'pb-28' : 'pb-10'} lg:pb-12`}
          style={{ color: 'var(--pg-text-main)' }}
        >
      {/* Offline Connectivity Banner */}
      <OfflineIndicator />

      {/* Actionable Toast Notification with Direct Destination Jump Link */}
      {toastMessage && (
        <div
          id="pgStudioToastRoot"
          role="status"
          aria-live="polite"
          data-testid="actionable-toast"
          className="luthier-popover no-print fixed bottom-[calc(var(--pg-bottom-shell-h,var(--pg-dock-height,88px))+env(safe-area-inset-bottom,0px)+12px)] md:bottom-5 right-3 md:right-5 left-3 md:left-auto z-50 flex items-center justify-between md:justify-start gap-3 px-4 py-2.5 text-xs font-medium backdrop-blur-md"
        >
          <span
            className="w-2 h-2 rounded-full animate-pulse shrink-0"
            style={{ backgroundColor: 'var(--pg-accent-teal)' }}
          />
          <span style={{ color: 'var(--pg-text-main)' }}>{toastMessage}</span>
          {toastAction && activeMode !== toastAction.targetMode && (
            <button
              type="button"
              data-testid="toast-jump-btn"
              onClick={() => {
                handleWorkstationModeChange(toastAction.targetMode);
                setToastMessage(null);
                setToastAction(null);
                setToastCustomCallback(null);
              }}
              className="luthier-btn-brass px-2.5 py-1 text-[11px] whitespace-nowrap shrink-0"
            >
              {toastAction.label}
            </button>
          )}
          {toastCustomCallback && (
            <button
              type="button"
              data-testid="toast-custom-action-btn"
              onClick={() => {
                toastCustomCallback.onAction();
                setToastMessage(null);
                setToastAction(null);
                setToastCustomCallback(null);
              }}
              className="luthier-btn-brass px-2.5 py-1 text-[11px] whitespace-nowrap shrink-0"
            >
              {toastCustomCallback.label}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setToastMessage(null);
              setToastAction(null);
              setToastCustomCallback(null);
            }}
            aria-label="Dismiss notification"
            style={{ color: 'var(--pg-text-muted)' }}
            className="text-sm font-bold px-1 cursor-pointer leading-none hover:opacity-80"
          >
            ×
          </button>
        </div>
      )}

      {/* Single-Row Luthier Studio Header (standalone only; Conservatory hosts unified header) */}
      {!embedded && (
        <Header
        currentNeck={currentNeck}
        onNeckChange={neck => {
          setCurrentNeck(neck);
          setActiveGripOverride(null);
        }}
        tooltipsEnabled={tooltipsEnabled}
        onToggleTooltips={() => {
          const next = !tooltipsEnabled;
          setTooltipsEnabled(next);
          if (typeof document !== 'undefined') {
            document.body.dataset.tooltips = next ? 'on' : 'off';
          }
          showStudioToast(
            next ? 'Hover tips enabled' : 'Hover tips muted',
            { duration: 2200 }
          );
        }}
        activeMode={activeMode}
        onModeChange={handleWorkstationModeChange}
        tabCount={tabNoteStepCount}
        progressionCount={progressionSlots.length}
        pulsingModeBadge={pulsingModeBadge}
        onClearTab={handleClearTabScratchpad}
        onStartTour={() => {
          setTourStep(0);
          setShowTutorialBanner(true);
        }}
        isMobileMode={isMobileMode}
        onToggleMobileMode={() => {
          const next = !isMobileMode;
          setIsMobileMode(next);
          setMobileFretboardMode(next ? 'pocket' : 'scroll');
          setPedalDockVisible(next);
        }}
        theme={theme}
        onToggleTheme={() => setTheme(theme === 'light' ? 'dark' : 'light')}
        palette={palette}
        onPaletteChange={setPalette}
        markerStyle={markerStyle}
        onMarkerStyleChange={setMarkerStyle}
        isMidiOpen={isMidiOpen}
        onToggleMidi={() => {
          soundEngine.init();
          setIsMidiOpen(!isMidiOpen);
        }}
        hasMidiDevice={hasMidiDevice}
        audioEnabled={audioEnabled}
        onToggleAudio={() => setAudioEnabled(!audioEnabled)}
        onTogglePedalDock={() => setPedalDockVisible(!pedalDockVisible)}
        onShareLink={handleShareLink}
        onOpenCopedentStudio={() => setIsCopedentStudioOpen(true)}
        onOpenManual={() => setIsHandbookOpen(true)}
        activeContextLabel={activeMode === 'scale' ? `${activeScale.rootName} ${getScaleDisplayName(activeScale.type)}` : activeChord.name}
        highlightedFret={highlightedFret}
        engagedMechsLabel={engagedMechsLabel}
        isConsoleCompact={isConsoleCompact}
        onToggleConsoleCompact={() => {
          setConsoleLayoutMode(prev => (prev === 'compact' ? 'three_bay' : 'compact'));
        }}
        presetLabel={currentPresetLabel}
        activePresetKey={selectedPresetKeys[currentNeck]}
        onSelectPresetKey={pk => {
          setSelectedPresetKeys(prev => ({ ...prev, [currentNeck]: pk }));
          const preset = COPEDENT_PRESETS[pk];
          if (preset) {
            setCopedentMap(prev => ({
              ...prev,
              [currentNeck]: JSON.parse(JSON.stringify(preset.data))
            }));
            showToast(`Loaded ${preset.label}`);
          }
        }}
        densityMode={densityMode}
        onToggleDensityMode={() => handleToggleDensityMode()}
        onOpenCommandModal={() => setIsCommandModalOpen(true)}
        rootNote={rootNote}
        onRootNoteChange={r => {
          setRootNote(r);
          setActiveGripOverride(null);
        }}
        chordType={chordType}
        onChordTypeChange={t => {
          setChordType(t);
          setActiveGripOverride(null);
        }}
        scaleType={scaleType}
        onScaleTypeChange={st => {
          setScaleType(st);
          setHighlightedPocketFrets([]);
        }}
        bendGlissando={bendGlissando}
        onToggleGlissando={() => setBendGlissando(!bendGlissando)}
        useJustIntonation={useJustIntonation}
        onToggleJustIntonation={() => setUseJustIntonation(!useJustIntonation)}
        onOpenModeSplash={() => triggerModeSplash(activeMode, true)}
        tipLensActive={tipLensActive}
        isTunerOpen={isTunerModalOpen}
        onOpenTuner={() => setIsTunerModalOpen(true)}
        onQuickStartRig={(neck, defaultPreset) => {
          setCurrentNeck(neck);
          setHighlightedFret(neck === 'e9' ? 0 : 0);
          setRootNote(neck === 'e9' ? 'E' : neck === 'c6' || neck === 'lap' ? 'C' : 'E');
          const preset = COPEDENT_PRESETS[defaultPreset];
          if (preset) {
            setSelectedPresetKeys(prev => ({ ...prev, [neck]: defaultPreset }));
            setCopedentMap(prev => ({
              ...prev,
              [neck]: JSON.parse(JSON.stringify(preset.data))
            }));
          }
          showToast(`Quick-Start Rig ready: ${neck.toUpperCase()}`);
        }}
        onToggleTipLens={() => {
          const next = !tipLensActive;
          setTipLensActive(next);
          showStudioToast(
            next
              ? 'Inspector Lens active — tap any control to inspect it'
              : 'Inspector Lens off',
            { duration: 2200 }
          );
        }}
      />
      )}

      <main id="appWorkspace" className="max-w-[1640px] mx-auto px-4 sm:px-6 pt-2.5 space-y-2.5">
        {/* MIDI Converter Drawer */}
        {isMidiOpen && (
          <React.Suspense fallback={null}>
            <MidiConverterDrawer
              isOpen={isMidiOpen}
          onClose={() => setIsMidiOpen(false)}
          psg={psg}
          activeMode={activeMode}
          highlightedFret={highlightedFret}
          mutedStrings={mutedStringsMap[currentNeck]}
          includeSlants={includeSlants}
          maxSlantSpan={maxSlantSpan}
          onMidiDeviceStatusChange={setHasMidiDevice}
          onApplyCandidate={(cand, target) => {
            const act: Record<string, boolean> = {};
            cand.mechList.forEach(m => { act[m] = true; });
            const nextPsg = commitActuatedState(act);
            setHighlightedFret(cand.fret);
            setActiveGripOverride(cand);
            soundEngine.strumGrip(cand.notesData || nextPsg.getNotesAt(cand.fret), cand.strings);
            triggerAudioVisualPulse(850);

            const activeStrMap: Record<number, number> = {};
            (cand.strings || []).forEach((role: any, sIdx: number) => {
              if (role) {
                activeStrMap[sIdx] = (cand.stringFrets && cand.stringFrets[sIdx] !== null)
                  ? cand.stringFrets[sIdx]!
                  : cand.fret;
              }
            });

            if (target === 'tabwriter' || (target === 'auto' && activeMode === 'tabwriter')) {
              handleStampGripToTab(cand);
              setActiveMode('tabwriter');
              showToast(`Stamped Fret ${cand.fret} (${cand.mechLabel}) to Tab Writer!`);
            } else if (target === 'nnschart' || (target === 'auto' && activeMode === 'nnschart')) {
              handleStampGripToChart(cand, cand.chord?.name);
            } else if (target === 'gripanalyzer' || (target === 'auto' && activeMode === 'gripanalyzer')) {
              setActiveGripOverride(null);
              setSelectedGripStrings(activeStrMap);
              setAnalyzedFret(cand.fret);
              setActiveMode('gripanalyzer');
              showToast(`Routed Fret ${cand.fret} (${cand.mechLabel}) to Grip Lab!`);
            } else {
              setSelectedGripStrings(activeStrMap);
              showToast(`Applied Fret ${cand.fret} (${cand.mechLabel}) to Neck`);
            }
          }}
        />
          </React.Suspense>
        )}

        {/* Unified Workstation Surface (Top-to-Bottom Mental Workflow: Step 1 Target Harmony -> Step 2 Neck & Pedals -> Step 3 Active Tool) */}
        <div
          className={
            activeMode === 'gripanalyzer'
              ? 'grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start'
              : 'space-y-2.5'
          }
        >
          {/* STEP 1: Target Chord / Scale Selector Placed ABOVE the Fretboard (Scoped strictly to Chords & Scales) */}
          {(activeMode === 'chord' || activeMode === 'scale') && (
            <ThreeBayConsole
              sectionFilter="target_harmony_only"
              currentNeck={currentNeck}
              psg={psg}
              activeMode={activeMode}
              rootNote={rootNote}
              onRootNoteChange={r => {
                setRootNote(r);
                setActiveGripOverride(null);
              }}
              chordType={chordType}
              onChordTypeChange={t => {
                setChordType(t);
                setActiveGripOverride(null);
              }}
              scaleType={scaleType}
              onScaleTypeChange={st => {
                setScaleType(st);
                setHighlightedPocketFrets([]);
              }}
              scaleView={scaleView}
              onScaleViewChange={v => {
                setScaleView(v);
                setHighlightedPocketFrets([]);
              }}
              harmonizedStrings={harmonizedStrings}
              onHarmonizedStringsChange={setHarmonizedStrings}
              bassFilter={bassFilter}
              onBassFilterChange={b => {
                setBassFilter(b);
                setActiveGripOverride(null);
              }}
              includeSlants={includeSlants}
              onToggleSlants={sl => {
                setIncludeSlants(sl);
                setActiveGripOverride(null);
              }}
              maxSlantSpan={maxSlantSpan}
              onMaxSlantSpanChange={setMaxSlantSpan}
              isReverseLookup={isReverseLookup}
              onToggleReverseLookup={() => setIsReverseLookup(!isReverseLookup)}
              activePresetKey={selectedPresetKeys[currentNeck]}
              onSelectPresetKey={pk => {
                setSelectedPresetKeys(prev => ({ ...prev, [currentNeck]: pk }));
                const preset = COPEDENT_PRESETS[pk];
                if (preset) {
                  setCopedentMap(prev => ({ ...prev, [currentNeck]: JSON.parse(JSON.stringify(preset.data)) }));
                  showToast(`Loaded ${preset.label}`);
                }
              }}
              onPedalToggle={handlePedalToggle}
              onReleaseAllMechs={handleReleaseAllMechs}
              bendGlissando={bendGlissando}
              onToggleGlissando={() => setBendGlissando(!bendGlissando)}
              useJustIntonation={useJustIntonation}
              onToggleJustIntonation={() => setUseJustIntonation(!useJustIntonation)}
              isMobileMode={isMobileMode}
              mobileActiveBay={mobileActiveBay}
              onMobileActiveBayChange={setMobileActiveBay}
              activeToneTypes={activeMusicalObj.getAllToneTypes()}
              activeChordSymbol={activeChord.name}
              isConsoleCompact={isConsoleCompact}
              onToggleConsoleCompact={() => {
                setConsoleLayoutMode(prev => (prev === 'compact' ? 'three_bay' : 'compact'));
              }}
              consoleLayoutMode={consoleLayoutMode}
              onConsoleLayoutModeChange={setConsoleLayoutMode}
              highlightedFret={highlightedFret}
              onOpenModeSplash={() => triggerModeSplash(activeMode, true)}
            />
          )}

          {/* STEP 2: Full-Width Interactive Fretboard with Merged Playback & Send/Stamp Toolbar */}
          {showFretboard && (
            <div
              className={
                activeMode === 'gripanalyzer'
                  ? 'lg:col-span-7 space-y-2.5 min-w-0'
                  : 'space-y-2.5'
              }
            >
          <Fretboard
            currentNeck={currentNeck}
            psg={psg}
            activeMode={activeMode}
            musicalObject={activeMusicalObj}
            highlightedFret={highlightedFret}
            highlightedPocketFrets={highlightedPocketFrets}
            activeGripOverride={activeGripOverride}
            selectedStrings={selectedGripStrings}
            mutedStrings={mutedStringsMap[currentNeck]}
            fbView={fbView}
            fbMaxFret={fbMaxFret}
            isMobileMode={isMobileMode}
            mobileFretboardMode={mobileFretboardMode}
            markerStyle={markerStyle}
            quizConfig={activeMode === 'quiz' ? quizNeckState.quizFretboardConfig : null}
            progressionSteps={
              activeMode === 'nnschart'
                ? chartFretboardState.steps
                : activeMode === 'tabwriter'
                ? tabFretboardSteps
                : computedProgressionPath
            }
            selectedProgressionIdx={
              activeMode === 'nnschart'
                ? chartFretboardState.selectedIdx
                : activeMode === 'tabwriter'
                ? activeTabRibbonIdx
                : safeProgSlotIdx
            }
            isProgressionPlaying={
              activeMode === 'nnschart'
                ? chartFretboardState.isPlaying
                : activeMode === 'tabwriter'
                ? isTabPlaying
                : progPlaying
            }
            onSelectProgressionStep={idx => {
              if (activeMode === 'nnschart') {
                chartCommandRef.current?.selectMeasureIdx(idx);
                return;
              }
              if (activeMode === 'tabwriter') {
                if (isTabPlaying) setIsTabPlaying(false);
                const entry = playableTabEntries[idx];
                if (entry) {
                  setTabWriterState(prev => ({ ...prev, cursorIdx: entry.rawIdx }));
                  const step = tabFretboardSteps[idx];
                  if (step) {
                    const act: Record<string, boolean> = {};
                    (step.mechList || []).forEach(m => {
                      act[m] = true;
                    });
                    const nextPsg = commitActuatedState(act);
                    setHighlightedFret(step.fret);
                    setActiveGripOverride(step);
                    soundEngine.strumGrip(step.notesData || nextPsg.getNotesAt(step.fret), step.strings);
                    triggerAudioVisualPulse(700);
                  }
                }
                return;
              }
              if (progPlaying) setProgPlaying(false);
              setProgSelectedSlotIdx(idx);
              const step = computedProgressionPath[idx];
              if (step) {
                const act: Record<string, boolean> = {};
                (step.mechList || []).forEach(m => {
                  act[m] = true;
                });
                const nextPsg = commitActuatedState(act);
                setHighlightedFret(step.fret);
                setActiveGripOverride(step);
                soundEngine.strumGrip(step.notesData || nextPsg.getNotesAt(step.fret), step.strings);
                triggerAudioVisualPulse(700);
              }
            }}
            onToggleProgressionPlay={() => {
              if (activeMode === 'nnschart') {
                chartCommandRef.current?.togglePlay();
                return;
              }
              if (activeMode === 'tabwriter') {
                soundEngine.init();
                setIsTabPlaying(prev => !prev);
                return;
              }
              setProgPlaying(prev => !prev);
            }}
            onFretClick={(f, ev) => {
              if (activeMode === 'quiz') {
                quizInteractionRef.current?.onFretClick?.(f);
                return;
              }
              if (activeMode === 'progression') {
                handleProgressionFretSelect(f, Boolean(ev?.altKey));
                return;
              } else if (activeMode === 'nnschart' && chartCommandRef.current) {
                chartCommandRef.current.slideToFret(f);
                return;
              }
              setHighlightedFret(f);
              setActiveGripOverride(null);
              if (isReverseLookup) setAnalyzedFret(f);
              if (activeMode === 'gripanalyzer') {
                const keys = Object.keys(selectedGripStrings);
                if (keys.length > 0) {
                  const minSelected = Math.min(...keys.map(k => selectedGripStrings[parseInt(k, 10)]));
                  const delta = f - minSelected;
                  const next: Record<number, number> = {};
                  keys.forEach(k => {
                    const idx = parseInt(k, 10);
                    next[idx] = Math.max(0, Math.min(24, selectedGripStrings[idx] + delta));
                  });
                  setSelectedGripStrings(next);
                }
              }
              handleStrumActive(f, null);
            }}
            onCellClick={(s, f, cellD) => {
              if (activeMode === 'quiz') {
                quizInteractionRef.current?.onCellClick?.(s, f, cellD);
                return;
              }
              setHighlightedFret(f);
              if (isReverseLookup) setAnalyzedFret(f);

              // In Grip Lab: play note audio ONLY when selecting a note, never when deselecting an active note
              if (activeMode === 'gripanalyzer') {
                const isDeselecting = selectedGripStrings[s] === f;
                if (!isDeselecting && cellD.note) {
                  soundEngine.playNote(cellD.note, {
                    startNote: cellD.openFretNote,
                    stringIdx: s,
                    fret: f
                  });
                  triggerAudioVisualPulse(450);
                }
                setSelectedGripStrings(prev => {
                  const next = { ...prev };
                  if (next[s] === f) delete next[s];
                  else next[s] = f;
                  if (Object.keys(next).length === 0) {
                    setActiveLensChord(null);
                    setActiveGripOverride(null);
                  }
                  return next;
                });
                return;
              }

              if (cellD.note) {
                soundEngine.playNote(cellD.note, {
                  startNote: cellD.openFretNote,
                  stringIdx: s,
                  fret: f
                });
                triggerAudioVisualPulse(450);
              }
              if (activeMode === 'progression') {
                if (progPlaying) setProgPlaying(false);
                const currentSlot = progressionSlots[safeProgSlotIdx];
                const currentGrip = activeGripOverride || computedProgressionPath[safeProgSlotIdx];
                if (currentSlot && currentGrip) {
                  const prevSlot = progressionSlots[safeProgSlotIdx - 1] || null;
                  const nextSlotAdj = progressionSlots[safeProgSlotIdx + 1] || null;
                  const { nextGrip, nextSlot } = toggleProgressionStepVoiceAtCell({
                    currentGrip,
                    slot: currentSlot,
                    stringIdx: s,
                    fret: f,
                    psg,
                    keyRoot: rootNote,
                    prevSlot,
                    nextSlot: nextSlotAdj
                  });
                  setProgressionSlots(prev => {
                    const next = [...prev];
                    if (next[safeProgSlotIdx]) {
                      next[safeProgSlotIdx] = nextSlot;
                    }
                    return next;
                  });
                  setHighlightedFret(nextGrip.fret);
                  setActiveGripOverride(nextGrip);
                }
              } else if (activeMode === 'nnschart' && chartCommandRef.current) {
                chartCommandRef.current.toggleVoiceAtCell(s, f);
              } else if (activeMode === 'tabwriter') {
                if (isTabPlaying) setIsTabPlaying(false);
                const nextSteps = [...tabWriterState.steps];
                const currIdx = tabWriterState.cursorIdx;
                const stickyDur = tabWriterState.duration || 'q';
                const existingStep = nextSteps[currIdx];
                const wasEmpty =
                  !existingStep ||
                  (existingStep.type === 'note' && Object.keys(existingStep.notes || {}).length === 0);
                const curr = {
                  ...(existingStep || {
                    type: 'note' as const,
                    duration: stickyDur,
                    dotted: Boolean(tabWriterState.dotted),
                    triplet: Boolean(tabWriterState.triplet),
                    notes: {}
                  })
                };
                if (wasEmpty) {
                  curr.duration = stickyDur;
                  curr.dotted = Boolean(tabWriterState.dotted);
                  curr.triplet = Boolean(tabWriterState.triplet);
                }
                const mechs = Object.keys(psg.actuated).filter(m => psg.actuated[m] && psg.pedals[m]?.[s]);
                const notes = { ...(curr.notes || {}) };

                if (notes[s] && notes[s].fret === f && tabWriterState.inputMode === 'stack') {
                  delete notes[s];
                } else {
                  notes[s] = {
                    fret: f,
                    mechs,
                    art: tabWriterState.clickArt,
                    tie: tabWriterState.clickArt === 'tie',
                    midi: cellD.note?.num || getTabNoteSoundingMidi(psg, s, f, mechs)
                  };
                }
                curr.notes = notes;
                if (Object.keys(notes).length >= 2) {
                  const cand = buildGripCandidateFromTabStep({
                    step: curr,
                    psg,
                    defaultFret: f,
                    activeChord
                  });
                  const matches = analyzeGripChordCandidates({
                    grip: cand,
                    psg,
                    keyRoot: rootNote
                  });
                  if (matches[0]) {
                    curr.chordLabel = matches[0].chordSymbol;
                  }
                }
                nextSteps[currIdx] = curr;

                let nextIdx = currIdx;
                if (tabWriterState.inputMode === 'auto') {
                  nextSteps.splice(currIdx + 1, 0, {
                    type: 'note',
                    duration: stickyDur,
                    dotted: Boolean(tabWriterState.dotted),
                    triplet: Boolean(tabWriterState.triplet),
                    notes: {}
                  });
                  nextIdx++;
                }
                const formatted = tabWriterState.autoBar
                  ? applyAutoBarlines(
                      nextSteps,
                      nextIdx,
                      tabWriterState.timeSig,
                      true,
                      Boolean(tabWriterState.rhythmEnabled),
                      stickyDur
                    )
                  : { steps: nextSteps, cursorIdx: nextIdx };
                const nextTabState = {
                  ...tabWriterState,
                  duration: stickyDur,
                  steps: formatted.steps,
                  cursorIdx: formatted.cursorIdx
                };
                setTabWriterState(nextTabState);
              }
            }}
            onToggleStringMute={s => {
              setMutedStringsMap(prev => {
                const nextSet = new Set(prev[currentNeck]);
                if (nextSet.has(s)) nextSet.delete(s);
                else nextSet.add(s);
                return { ...prev, [currentNeck]: nextSet };
              });
            }}
            onFbViewChange={setFbView}
            onFbMaxFretChange={setFbMaxFret}
            onMobileFretboardModeChange={setMobileFretboardMode}
            onStrumGrip={handleStrumActive}
            onStampToTab={() => {
              handleStampGripToTab(getCurrentHighlightedFretboardGrip());
            }}
            onTransportToGripLab={() => handleTransportToGripLab()}
            onTransportToChords={() => handleTransportToChords()}
            onTransportToProgression={() => handleSendChordOrGripToProgression(undefined, undefined, false)}
            onTransportToChart={() => {
              handleStampGripToChart(getActiveContextualSelectionCandidate());
            }}
            onClearGrip={() => {
              setSelectedGripStrings({});
              setActiveLensChord(null);
              setActiveGripOverride(null);
              showToast('Cleared selected grip notes on fretboard');
            }}
            progressionCount={progressionSlots.length}
            tabStepCount={tabNoteStepCount}
            isCollapsed={isFretboardCollapsed}
            onToggleCollapsed={() => setIsFretboardCollapsed(prev => !prev)}
            activePresetKey={selectedPresetKeys[currentNeck]}
            onSelectPresetKey={pk => {
              setSelectedPresetKeys(prev => ({ ...prev, [currentNeck]: pk }));
              const preset = COPEDENT_PRESETS[pk];
              if (preset) {
                setCopedentMap(prev => ({ ...prev, [currentNeck]: JSON.parse(JSON.stringify(preset.data)) }));
                showToast(`Loaded ${preset.label}`);
              }
            }}
            onPedalToggle={handlePedalToggle}
            onReleaseAllMechs={handleReleaseAllMechs}
            onOpenCopedentStudio={() => setIsCopedentStudioOpen(true)}
            isSlimNeck={isSlimNeck}
            onToggleSlimNeck={() => {
              setIsSlimNeck(prev => !prev);
            }}
            onClearPocketSpotlight={() => setHighlightedPocketFrets([])}
            scaleSpotlightRoles={scaleSpotlightRoles}
            onClearScaleSpotlightRoles={() => setScaleSpotlightRoles(null)}
            scaleView={scaleView}
            harmonizedStrings={harmonizedStrings}
            onHarmonizedStringsChange={setHarmonizedStrings}
            fourStrEngine={fourStrEngine}
            onFourStrEngineChange={setFourStrEngine}
            onScaleSpotlightRolesChange={setScaleSpotlightRoles}
            onSelectGrip={g => {
              const validGrip = (g as any)?.grip ? (g as any).grip : g;
              if (!validGrip || !Array.isArray(validGrip.strings)) return;
              const act: Record<string, boolean> = {};
              (validGrip.mechList || []).forEach((m: string) => { act[m] = true; });
              const nextPsg = commitActuatedState(act);
              setHighlightedFret(validGrip.fret);
              setHighlightedPocketFrets([]);
              setActiveGripOverride(validGrip);
              const notesData = validGrip.notesData || nextPsg.getNotesAt(validGrip.fret);
              const hasExplicitRoot = validGrip.strings.some((r: unknown) => String(r) === 'R');
              if (activeMode === 'chord' && (!hasExplicitRoot || Boolean(validGrip.isRootless) || bassFilter !== 'any')) {
                const impliedRoot = bassFilter !== 'any' ? bassFilter : validGrip.chord?.rootName || rootNote;
                soundEngine.strumGripWithBass(notesData, validGrip.strings, new Note(`${impliedRoot}2`).num);
              } else {
                soundEngine.strumGrip(notesData, validGrip.strings);
              }
            }}
            onStampGripToTab={handleStampGripToTab}
            onStampScaleRunToTab={handleStampScaleRunToTab}
            onStampGripToChart={handleStampGripToChart}
            onSendGripToProgression={handleSendChordOrGripToProgression}
            onPlayHarmonizedPathway={handlePlayHarmonizedPathway}
          />

          {/* Horizontal Mechanical Pedal & Knee Lever Bay (or Lap Steel Bar, Slants & Pulls Bay) */}
          {pedalBayVariant !== 'hidden' && (
              <PedalKneeLeverBay
                variant={pedalBayVariant}
                currentNeck={currentNeck}
                psg={psg}
                activeMode={activeMode}
                activePresetKey={selectedPresetKeys[currentNeck]}
                onSelectPresetKey={pk => {
                  setSelectedPresetKeys(prev => ({ ...prev, [currentNeck]: pk }));
                  const preset = COPEDENT_PRESETS[pk];
                  if (preset) {
                    setCopedentMap(prev => ({ ...prev, [currentNeck]: JSON.parse(JSON.stringify(preset.data)) }));
                    showToast(`Loaded ${preset.label}`);
                  }
                }}
                onPedalToggle={handlePedalToggle}
                onReleaseAllMechs={handleReleaseAllMechs}
                onOpenCopedentStudio={() => setIsCopedentStudioOpen(true)}
                highlightedFret={highlightedFret}
                hideFunctions={
                  activeMode === 'quiz' && !quizNeckState.quizFretboardConfig?.isAnswered
                }
                quizInteractivePrompt={
                  activeMode === 'quiz' ? quizNeckState.quizInteractivePrompt : null
                }
                bendGlissando={bendGlissando}
                onToggleGlissando={() => setBendGlissando(!bendGlissando)}
                useJustIntonation={useJustIntonation}
                onToggleJustIntonation={() => setUseJustIntonation(!useJustIntonation)}
                includeSlants={includeSlants}
                onToggleSlants={sl => {
                  setIncludeSlants(sl);
                  setActiveGripOverride(null);
                }}
                maxSlantSpan={maxSlantSpan}
                onMaxSlantSpanChange={span => {
                  setMaxSlantSpan(span);
                  setActiveGripOverride(null);
                }}
              />
            )}
            </div>
          )}

          {/* Active Mode Workbench */}
          <div className={activeMode === 'gripanalyzer' ? 'lg:col-span-5 min-w-0' : undefined}>
              {activeMode === 'chord' || activeMode === 'scale' ? (
                <ChordsAndScalesView
                  currentNeck={currentNeck}
                  psg={psg}
                  activeMode={activeMode}
                  rootNote={rootNote}
                  chordType={chordType}
                  bassFilter={bassFilter}
                  onBassFilterChange={b => {
                    setBassFilter(b);
                    setActiveGripOverride(null);
                  }}
                  grabFilter={grabFilter}
                  onGrabFilterChange={setGrabFilter}
                  scaleType={scaleType}
                  scaleView={scaleView}
                  harmonizedStrings={harmonizedStrings}
                  onHarmonizedStringsChange={setHarmonizedStrings}
                  fourStrEngine={fourStrEngine}
                  onFourStrEngineChange={setFourStrEngine}
                  isReverseLookup={isReverseLookup}
                  analyzedFret={analyzedFret}
                  highlightedFret={highlightedFret}
                  includeSlants={includeSlants}
                  onToggleSlants={sl => {
                    setIncludeSlants(sl);
                    setActiveGripOverride(null);
                  }}
                  maxSlantSpan={maxSlantSpan}
                  onMaxSlantSpanChange={setMaxSlantSpan}
                  mutedStrings={mutedStringsMap[currentNeck]}
                  activeGripOverride={activeGripOverride}
                  onClearActiveGrip={() => setActiveGripOverride(null)}
                  markerStyle={markerStyle}
                  fbView={fbView}
                  fbMaxFret={fbMaxFret}
                  highlightedPocketFrets={highlightedPocketFrets}
                  scaleSpotlightRoles={scaleSpotlightRoles}
                  onScaleSpotlightRolesChange={setScaleSpotlightRoles}
                  onSelectRootAndQuality={(nextRoot, nextType, switchToChordMode) => {
                    setRootNote(nextRoot);
                    setChordType(nextType);
                    setActiveGripOverride(null);
                    if (switchToChordMode) {
                      handleWorkstationModeChange('chord');
                    }
                  }}
                  onSelectGrip={g => {
                    const validGrip = (g as any)?.grip ? (g as any).grip : g;
                    if (!validGrip || !Array.isArray(validGrip.strings)) return;
                    const act: Record<string, boolean> = {};
                    (validGrip.mechList || []).forEach((m: string) => { act[m] = true; });
                    const nextPsg = commitActuatedState(act);
                    setHighlightedFret(validGrip.fret);
                    setHighlightedPocketFrets([]);
                    setActiveGripOverride(validGrip);
                    const notesData = validGrip.notesData || nextPsg.getNotesAt(validGrip.fret);
              const hasExplicitRoot = validGrip.strings.some((r: unknown) => String(r) === 'R');
              if (activeMode === 'chord' && (!hasExplicitRoot || Boolean(validGrip.isRootless) || bassFilter !== 'any')) {
                const impliedRoot = bassFilter !== 'any' ? bassFilter : validGrip.chord?.rootName || rootNote;
                soundEngine.strumGripWithBass(notesData, validGrip.strings, new Note(`${impliedRoot}2`).num);
              } else {
                soundEngine.strumGrip(notesData, validGrip.strings);
              }
                  }}
                  onSelectScalePocket={(fret, validFrets, mechList, scaleObj) => {
                    const act: Record<string, boolean> = {};
                    mechList.forEach(m => { act[m] = true; });
                    const nextPsg = commitActuatedState(act);
                    setHighlightedFret(fret);
                    setHighlightedPocketFrets(validFrets);
                    setActiveGripOverride(null);

                    const scaleNotes: any[] = [];
                    const seenMidi = new Set<number>();
                    validFrets.forEach(f => {
                      nextPsg.getNotesAt(f).forEach(d => {
                        if (d?.note && scaleObj.contains(d) && !seenMidi.has(d.note.num)) {
                          seenMidi.add(d.note.num);
                          scaleNotes.push(d.note);
                        }
                      });
                    });
                    scaleNotes.sort((a, b) => a.num - b.num);
                    scaleNotes.slice(0, 8).forEach((n, idx) => {
                      soundEngine.playNote(n, { delay: idx * 0.16, duration: 0.65 });
                    });
                  }}
                  onStampGripToTab={handleStampGripToTab}
                  onStampScaleRunToTab={handleStampScaleRunToTab}
                  onStampGripToChart={handleStampGripToChart}
                  onSendGripToProgression={handleSendChordOrGripToProgression}
                  onPlayHarmonizedPathway={handlePlayHarmonizedPathway}
                />
              ) : (
                <React.Suspense
                  fallback={
                    <div className="p-6 text-center text-xs font-mono text-slate-400">
                      Loading studio module...
                    </div>
                  }
                >
                  {activeMode === 'gripanalyzer' ? (
                <GripLabView
                  psg={psg}
                  selectedStrings={selectedGripStrings}
                  onSelectStrings={setSelectedGripStrings}
                  highlightedFret={highlightedFret}
                  onFretChange={setHighlightedFret}
                  activeLensChord={activeLensChord}
                  onSelectLensChord={setActiveLensChord}
                  onStampGripToTab={handleStampGripToTab}
                  onStampGripToChart={handleStampGripToChart}
                  onSendGripToProgression={handleSendChordOrGripToProgression}
                  onOpenInChordAtlas={(nextRoot, nextType) => {
                    setRootNote(nextRoot);
                    setChordType(nextType);
                    setActiveGripOverride(null);
                    handleWorkstationModeChange('chord');
                  }}
                />
              ) : activeMode === 'progression' ? (
                <SequencerView
                  psg={psg}
                  rootKey={rootNote}
                  onRootKeyChange={nextKey => {
                    Note.setGlobalPreferFlats(isSmartFlatKey(nextKey));
                    setRootNote(nextKey);
                  }}
                  slots={progressionSlots}
                  onSlotsChange={nextSlots => commitProgressionState(nextSlots)}
                  onCommitState={commitProgressionState}
                  anchorZone={progAnchorZone}
                  onAnchorZoneChange={zone => {
                    setProgAnchorZone(zone);
                    if (zone === 'locked') {
                      setProgLockedAnchorFret(highlightedFret);
                    }
                  }}
                  grabFilter={progGrabFilter}
                  onGrabFilterChange={nextGrab => {
                    setProgGrabFilter(nextGrab);
                    setProgStepOverrides({});
                  }}
                  solverProfile={progSolverProfile}
                  onSolverProfileChange={nextProf => {
                    setProgSolverProfile(nextProf);
                    setProgStepOverrides({});
                  }}
                  allowRootless={progAllowRootless}
                  onAllowRootlessChange={setProgAllowRootless}
                  includeSlants={progIncludeSlants}
                  onIncludeSlantsChange={setProgIncludeSlants}
                  exportTies={progExportTies}
                  onExportTiesChange={setProgExportTies}
                  bpm={progBpm}
                  onBpmChange={setProgBpm}
                  loop={progLoop}
                  onLoopChange={setProgLoop}
                  legatoGlide={progLegatoGlide}
                  onLegatoGlideChange={setProgLegatoGlide}
                  backingBand={progBackingBand}
                  onBackingBandChange={setProgBackingBand}
                  countIn={progCountIn}
                  onCountInChange={setProgCountIn}
                  loopPairIdx={progLoopPairIdx}
                  onLoopPairIdxChange={nextPairIdx => {
                    setProgLoopPairIdx(nextPairIdx);
                    if (nextPairIdx !== null) {
                      setProgSelectedSlotIdx(nextPairIdx);
                      setProgPlaying(true);
                    }
                  }}
                  slideReharmonize={progSlideReharmonize}
                  onSlideReharmonizeChange={setProgSlideReharmonize}
                  canUndo={progHistory.past.length > 0}
                  canRedo={progHistory.future.length > 0}
                  onUndo={handleProgUndo}
                  onRedo={handleProgRedo}
                  highlightedFret={highlightedFret}
                  activeStepIdx={progActiveStepIdx}
                  isPlaying={progPlaying}
                  markerStyle={markerStyle}
                  computedPath={computedProgressionPath}
                  selectedSlotIdx={safeProgSlotIdx}
                  onSelectSlotIdx={idx => {
                    if (progPlaying) setProgPlaying(false);
                    setProgSelectedSlotIdx(idx);
                  }}
                  stepOverrides={progStepOverrides}
                  onStepOverridesChange={setProgStepOverrides}
                  onAudibleSlotsChange={audibleSet => {
                    progAudibleSlotsRef.current = audibleSet;
                  }}
                  onTogglePlay={() => setProgPlaying(!progPlaying)}
                  onStampGripToTab={handleStampGripToTab}
                  onStampGripToChart={handleStampGripToChart}
                  onExportToTab={path => {
                    const nextSteps: TabStep[] = buildProgressionTabSteps(
                      path,
                      progressionSlots,
                      psg,
                      progExportTies
                    );
                    const formatted = tabWriterState.autoBar
                      ? applyAutoBarlines(nextSteps, nextSteps.length - 1, tabWriterState.timeSig, true, Boolean(tabWriterState.rhythmEnabled))
                      : { steps: nextSteps, cursorIdx: nextSteps.length - 1 };
                    const nextState = {
                      ...tabWriterState,
                      steps: formatted.steps,
                      cursorIdx: 0
                    };
                    setTabWriterState(nextState);
                    setActiveMode('tabwriter');
                    showToast(
                      progExportTies
                        ? 'Exported voice-led progression with Auto-Tied common tones to Tab Studio!'
                        : 'Exported voice-led progression to Tab & Staff Studio!'
                    );
                  }}
                  onExportToChart={path => {
                    setChartStampModalPayload({
                      kind: 'progression',
                      slots: progressionSlots,
                      grips: path,
                      keyRoot: rootNote,
                      bpm: progBpm,
                      sourceMode: 'progression'
                    });
                  }}
                  onSelectGrip={g => {
                    const act: Record<string, boolean> = {};
                    (g.mechList || []).forEach(m => { act[m] = true; });
                    const nextPsg = commitActuatedState(act);
                    setHighlightedFret(g.fret);
                    setActiveGripOverride(g);
                    soundEngine.strumGrip(g.notesData || nextPsg.getNotesAt(g.fret), g.strings);
                  }}
                />
              ) : activeMode === 'nnschart' ? (
                <NnsChartWriterView
                  psg={psg}
                  currentNeck={currentNeck}
                  highlightedFret={highlightedFret}
                  activeGripOverride={activeGripOverride}
                  tabSteps={tabWriterState.steps}
                  onStampGripToChart={g => {
                    handleStampGripToChart(g);
                  }}
                  onSendToTabWriter={(steps, title, bpm) => {
                    const nextTab = {
                      ...tabWriterState,
                      steps,
                      cursorIdx: 0,
                      title: title || tabWriterState.title,
                      bpm: bpm || tabWriterState.bpm
                    };
                    setTabWriterState(nextTab);
                    setActiveMode('tabwriter');
                    showToast('Exported Nashville Chart to Tab & Staff Studio!');
                  }}
                  onSendToProgressionLab={(slots, keyRoot, bpm) => {
                    commitProgressionState(slots, {});
                    setProgLoopPairIdx(null);
                    setRootNote(keyRoot);
                    setProgBpm(bpm);
                    setActiveMode('progression');
                    showToast('Sent Nashville Chart to Voice-Leading Studio!');
                  }}
                  onSelectGripOnNeck={g => {
                    const act: Record<string, boolean> = {};
                    (g.mechList || []).forEach(m => {
                      act[m] = true;
                    });
                    const currentActKeys = Object.keys(actuated)
                      .filter(k => actuated[k])
                      .sort()
                      .join(',');
                    const nextActKeys = (g.mechList || [])
                      .slice()
                      .sort()
                      .join(',');
                    setHighlightedFret(g.fret);
                    setActiveGripOverride(g);
                    if (currentActKeys !== nextActKeys) {
                      setActuated(act);
                    }
                  }}
                  externalCommandRef={chartCommandRef}
                  onSyncChartFretboardState={setChartFretboardState}
                />
              ) : activeMode === 'tabwriter' ? (
                <TabScoreView
                  psg={psg}
                  tabState={tabWriterState}
                  globalRootNote={rootNote}
                  onGlobalRootNoteChange={nextRoot => setRootNote(nextRoot)}
                  onTabStateChange={next => {
                    setTabWriterState(next);
                  }}
                  isPlaying={isTabPlaying}
                  onTogglePlay={() => {
                    soundEngine.init();
                    setIsTabPlaying(!isTabPlaying);
                  }}
                  playbackSpeed={tabPlaybackSpeed}
                  onPlaybackSpeedChange={setTabPlaybackSpeed}
                  highlightedFret={highlightedFret}
                  isFretboardCollapsed={isFretboardCollapsed}
                  onToggleFretboardCollapsed={() => setIsFretboardCollapsed(prev => !prev)}
                  isSheetView={isTabStandMode}
                  onToggleSheetView={() => {
                    const nextStand = !isTabStandMode;
                    setIsTabStandMode(nextStand);
                    if (nextStand) {
                      setIsFretboardCollapsed(true);
                    }
                  }}
                  onAutoCollapseFretboard={() => {
                    if (typeof window !== 'undefined' && window.innerWidth < 640 && !isFretboardCollapsed) {
                      setIsFretboardCollapsed(true);
                    }
                  }}
                  onOpenPrintModal={() => setIsPrintModalOpen(true)}
                  onShareScore={handleShareLink}
                  onStepClick={idx => {
                    setTabWriterState(prev => ({ ...prev, cursorIdx: idx }));
                    const st = tabWriterState.steps[idx];
                    if (st?.type === 'note') {
                      Object.entries(st.notes || {}).forEach(([sKey, n]) => {
                        const sIdx = parseInt(sKey, 10);
                        const soundingMidi = getTabNoteSoundingMidi(psg, sIdx, n.fret, n.mechs);
                        soundEngine.playNote(new Note(soundingMidi), { stringIdx: sIdx, fret: n.fret });
                      });
                    }
                  }}
                  onExportMidi={() => {
                    exportTabToMidiFile(tabWriterState.steps, tabWriterState.bpm, tabWriterState.title);
                    showToast('Downloaded MIDI file (.mid)!');
                  }}
                  onSendToChart={payload => {
                    const stepsToStamp =
                      payload?.steps && payload.steps.length > 0
                        ? payload.steps
                        : tabWriterState.steps;
                    const stampLabel =
                      payload?.label || tabWriterState.title || 'Stamped Tab Lick';
                    setChartStampModalPayload({
                      kind: 'tab',
                      steps: stepsToStamp,
                      label: stampLabel,
                      keySignature: rootNote,
                      layerMode: payload?.layerMode || 'both',
                      initialTargetSpec: payload?.targetSpec || 'auto',
                      sourceMode: 'tabwriter'
                    });
                  }}
                />
              ) : activeMode === 'righthand' ? (
                <PickingDrillsView
                  psg={psg}
                  highlightedFret={highlightedFret}
                  theme={theme}
                  onAuditionExercise={(ex, drillBpm = 100, subdivision = 'quarter') => {
                    const notesAtFret = psg.getNotesAt(highlightedFret);
                    const subMult =
                      subdivision === 'sixteenth'
                        ? 4
                        : subdivision === 'triplet'
                        ? 3
                        : subdivision === 'eighth'
                        ? 2
                        : 1;
                    const stepSec = 60 / (Math.max(30, drillBpm) * subMult);
                    const events = ex.permutation.map((strNum, idx) => {
                      const sIdx = strNum - 1;
                      const d = notesAtFret[sIdx];
                      return {
                        stepIndex: idx,
                        timeOffsetSec: idx * stepSec,
                        durationSec: stepSec,
                        onTriggerAudio: (audioDelaySec: number) => {
                          if (d?.note) {
                            soundEngine.playNote(d.note, {
                              startNote: d.openFretNote,
                              delay: audioDelaySec,
                              duration: Math.max(0.18, stepSec * 1.15),
                              stringIdx: sIdx,
                              fret: highlightedFret
                            });
                          }
                        }
                      };
                    });
                    soundEngine.startSequenceScheduler({
                      events,
                      totalDurationSec: ex.permutation.length * stepSec,
                      loop: false
                    });
                  }}
                  onStampExerciseToTab={ex => {
                    const notesAtFret = psg.getNotesAt(highlightedFret);
                    const nextSteps = [...tabWriterState.steps];
                    ex.permutation.forEach((strNum, idx) => {
                      const sIdx = strNum - 1;
                      const d = notesAtFret[sIdx];
                      const finger = ex.fingering?.[idx] || '';
                      nextSteps.push({
                        type: 'note',
                        duration: '8',
                        chordLabel: idx === 0 ? `Perm #${ex.exerciseNumber}` : finger,
                        notes: {
                          [sIdx]: {
                            fret: highlightedFret,
                            mechs: Object.keys(psg.actuated).filter(m => psg.actuated[m] && psg.pedals[m]?.[sIdx]),
                            art: 'pluck',
                            tie: false,
                            midi: d?.note?.num || 60
                          }
                        }
                      });
                    });
                    nextSteps.push({ type: 'bar' });
                    setTabWriterState({ ...tabWriterState, steps: nextSteps, cursorIdx: nextSteps.length - 1 });
                    showToast(`Stamped Permutation #${ex.exerciseNumber} to Tab!`);
                  }}
                  onStampExerciseToChart={ex => {
                    const notesAtFret = psg.getNotesAt(highlightedFret);
                    const drillSteps: TabStep[] = ex.permutation.map((strNum, idx) => {
                      const sIdx = strNum - 1;
                      const d = notesAtFret[sIdx];
                      const finger = ex.fingering?.[idx] || '';
                      return {
                        type: 'note',
                        duration: '8',
                        chordLabel: idx === 0 ? `Perm #${ex.exerciseNumber}` : finger,
                        notes: {
                          [sIdx]: {
                            fret: highlightedFret,
                            mechs: Object.keys(psg.actuated).filter(m => psg.actuated[m] && psg.pedals[m]?.[sIdx]),
                            art: 'pluck',
                            tie: false,
                            midi: d?.note?.num || 60
                          }
                        }
                      };
                    });
                    setChartStampModalPayload({
                      kind: 'tab',
                      steps: drillSteps,
                      label: `Perm #${ex.exerciseNumber} (${ex.fingering.join('·')})`,
                      keySignature: rootNote,
                      layerMode: 'both',
                      sourceMode: 'righthand'
                    });
                  }}
                  onPlayMetronomeTick={() => soundEngine.playMetronomeClick()}
                />
              ) : activeMode === 'quiz' ? (
                <TrainerQuizView
                  currentNeck={currentNeck}
                  psg={psg}
                  onAuditionNote={handleTrainerAuditionNote}
                  onStrumGrip={handleTrainerStrumGrip}
                  onOpenCopedentStudio={() => setIsCopedentStudioOpen(true)}
                  onSyncQuizNeckState={handleSyncQuizNeckState}
                  quizInteractionRef={quizInteractionRef}
                  onRequestFretboardCollapsed={setIsFretboardCollapsed}
                  onSessionActiveChange={setIsQuizSessionActive}
                  onNavigateMode={handleWorkstationModeChange}
                />
                  ) : null}
                </React.Suspense>
              )}
            </div>
        </div>

        <WhisperBar
          activeMode={activeMode}
          psg={psg}
          highlightedFret={highlightedFret}
          engagedMechsLabel={engagedMechsLabel}
          isDismissed={isWhisperDismissed}
          onDismiss={() => setIsWhisperDismissed(true)}
          onRestore={() => setIsWhisperDismissed(false)}
          onOpenManual={() => setIsHandbookOpen(true)}
        />
      </main>

      {/* Footer (standalone only) */}
      {!embedded && (
      <footer
        className="max-w-[1640px] mx-auto px-4 sm:px-6 mt-10 pt-5 pb-6 text-center text-xs font-ui"
        style={{
          borderTop: '1px solid var(--pg-border)',
          color: 'var(--pg-text-muted)',
          ...(pedalDockVisible
            ? { paddingBottom: 'calc(var(--pg-bottom-shell-h, 96px) + env(safe-area-inset-bottom, 0px) + 20px)' }
            : {})
        }}
      >
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-6">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="suit-motif-badge scale-90 select-none" aria-hidden="true">
              <span className="text-rose-500 font-black text-center">♥</span>
              <span className="text-amber-100 font-black text-center">♠</span>
              <span className="text-emerald-400 font-black text-center">♣</span>
              <span className="text-rose-500 font-black text-center">♦</span>
            </span>
            <button
              type="button"
              id="pgVersionBadge"
              data-testid="pg-version-badge"
              data-tip-key="version-badge-btn"
              onClick={() => actionRegistryRef.current.openChangelogModal?.()}
              data-tip={`${PG_VERSION_MANIFEST.releaseTitle} (${PG_VERSION_MANIFEST.updatedAt}) — Click for What's New`}
              title={`${PG_VERSION_MANIFEST.releaseTitle} (${PG_VERSION_MANIFEST.updatedAt}) — Click for What's New`}
              className="luthier-btn px-2 py-0.5 font-mono text-[11px] font-bold"
              style={{
                borderColor: 'var(--pg-border-bright)',
                color: 'var(--pg-accent-amber)'
              }}
            >
              v{PG_VERSION_MANIFEST.version}
            </button>
            <span className="opacity-40">•</span>
            <span>© 2026 Mick Holdsworth. All rights reserved.</span>
            <span className="opacity-40">•</span>
            <button
              type="button"
              onClick={() => setIsTermsOpen(true)}
              title="View Pedalgogue Terms of Use & Proprietary Notice"
              style={{ color: 'var(--pg-accent-amber)' }}
              className="underline font-semibold cursor-pointer"
            >
              Terms of Use
            </button>
          </div>
          <a
            href="https://buymeacoffee.com/mickholdsworth"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-lg transition-transform hover:-translate-y-0.5 opacity-90 hover:opacity-100"
            aria-label="Support the project on Buy Me a Coffee"
          >
            <img
              src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png"
              alt="Buy Me A Coffee"
              style={{ height: '34px', width: 'auto', borderRadius: '8px' }}
            />
          </a>
        </div>
      </footer>
      )}

      {/* Mobile Pedal Dock */}
      {pedalDockVisible && (
        <MobilePedalDock
          currentNeck={currentNeck}
          onNeckChange={setCurrentNeck}
          psg={psg}
          highlightedFret={highlightedFret}
          onFretJump={next => {
            const clamped = Math.max(0, Math.min(24, next));
            if (activeMode === 'progression') {
              handleProgressionFretSelect(clamped, false);
              return;
            } else if (activeMode === 'nnschart' && chartCommandRef.current) {
              chartCommandRef.current.slideToFret(clamped);
              return;
            }
            setHighlightedFret(clamped);
            setActiveGripOverride(null);
            if (isReverseLookup) setAnalyzedFret(clamped);
            handleStrumActive(clamped, null);
          }}
          onFretNudge={delta => {
            const next = Math.max(0, Math.min(24, highlightedFret + delta));
            if (activeMode === 'progression') {
              handleProgressionFretSelect(next, false);
              return;
            } else if (activeMode === 'nnschart' && chartCommandRef.current) {
              chartCommandRef.current.slideToFret(next);
              return;
            }
            setHighlightedFret(next);
            setActiveGripOverride(null);
            if (isReverseLookup) setAnalyzedFret(next);
            handleStrumActive(next, null);
          }}
          onPedalToggle={handlePedalToggle}
          onReleaseAllMechs={handleReleaseAllMechs}
          onStrum={handleStrumActive}
          onStamp={() => {
            handleStampGripToTab(getCurrentHighlightedFretboardGrip());
          }}
          activeMode={activeMode}
          onModeChange={handleWorkstationModeChange}
          isNeckCollapsed={isFretboardCollapsed}
          onToggleNeckCollapsed={() => setIsFretboardCollapsed(prev => !prev)}
          isTransportPlaying={
            activeMode === 'progression'
              ? progPlaying
              : activeMode === 'tabwriter'
              ? isTabPlaying
              : activeMode === 'nnschart'
              ? chartFretboardState.isPlaying
              : false
          }
          onToggleTransportPlay={() => {
            if (activeMode === 'nnschart') {
              chartCommandRef.current?.togglePlay();
            } else if (activeMode === 'tabwriter') {
              soundEngine.init();
              setIsTabPlaying(prev => !prev);
            } else if (activeMode === 'progression') {
              setProgPlaying(prev => !prev);
            } else {
              handleStrumActive();
            }
          }}
          onClose={() => setPedalDockVisible(false)}
        />
      )}

      {/* Global Splash & Tooltip Host (lazy-loaded) */}
      <React.Suspense fallback={null}>
        <ModeSplashAndTooltipHost
          activeSplashModeId={activeSplashModeId}
          onCloseSplash={() => setActiveSplashModeId(null)}
          onOpenManualChapter={chapterId => {
            setHandbookInitialChapter(chapterId);
            setIsHandbookOpen(true);
          }}
          onTriggerSplash={(modeKey, force) => triggerModeSplash(modeKey, force)}
          psg={psg}
          tipLensActive={tipLensActive}
        />
      </React.Suspense>

      {/* Lazy-Loaded Modals */}
      <React.Suspense fallback={null}>
        {shareModalUrl && (
          <ShareStudioModal
            isOpen={Boolean(shareModalUrl)}
            onClose={() => setShareModalUrl(null)}
            shareUrl={shareModalUrl}
            onDownloadBackupJson={() => {
              const bundle = buildStudioBackupBundle();
              const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `pedalgogue-backup-${new Date().toISOString().slice(0, 10)}.pedalgogue.json`;
              a.click();
              URL.revokeObjectURL(url);
            }}
          />
        )}
        {isTunerModalOpen && (
          <SweetenedTunerModal
            isOpen={isTunerModalOpen}
            onClose={() => setIsTunerModalOpen(false)}
            psg={psg}
            rootNote={rootNote}
          />
        )}
        {isCopedentStudioOpen && (
          <CopedentStudioModal
            isOpen={isCopedentStudioOpen}
        onClose={() => setIsCopedentStudioOpen(false)}
        neck={currentNeck}
        copedentData={copedentMap[currentNeck]}
        copedentMap={copedentMap}
        onSaveCopedent={(n, d) => {
          setCopedentMap(prev => ({ ...prev, [n]: d }));
          setSelectedPresetKeys(prev => ({ ...prev, [n]: 'custom' }));
          persistCopedentForNeck(n, d);
        }}
        onResetCopedent={n => {
          const fallback =
            n === 'c6'
              ? DEFAULT_C6_COPEDENT
              : n === 'u12'
              ? DEFAULT_U12_COPEDENT
              : n === 'lap'
              ? DEFAULT_LAP_COPEDENT
              : DEFAULT_E9_COPEDENT;
          const defaultKey =
            n === 'c6'
              ? 'c6_default'
              : n === 'u12'
              ? 'u12_default'
              : n === 'lap'
              ? 'lap_6_c6_std'
              : 'e9_default';
          setCopedentMap(prev => ({ ...prev, [n]: JSON.parse(JSON.stringify(fallback)) }));
          setSelectedPresetKeys(prev => ({ ...prev, [n]: defaultKey }));
          removeStoredCopedentForNeck(n);
        }}
          />
        )}

      {isPrintModalOpen && (
        <PrintSheetModal
          isOpen={isPrintModalOpen}
          onClose={() => setIsPrintModalOpen(false)}
          neck={currentNeck}
          psg={psg}
          tabState={tabWriterState}
        />
      )}

      {isHandbookOpen && (
        <HandbookModal
          isOpen={isHandbookOpen}
          onClose={() => setIsHandbookOpen(false)}
          initialChapterId={handbookInitialChapter}
          onReplayModeSplash={modeKey => {
            triggerModeSplash(modeKey, true);
          }}
          onJumpToMode={modeKey => {
            const wsMode = canonicalToWorkstationMode(modeKey);
            handleWorkstationModeChange(wsMode);
          }}
          onRestoreWelcomeTip={() => {
            localStorage.removeItem(STORAGE_KEY_TUTORIAL);
            setShowTutorialBanner(true);
            setIsHandbookOpen(false);
          }}
        />
      )}

      {isTermsOpen && (
        <TermsModal
          isOpen={isTermsOpen}
          onClose={() => setIsTermsOpen(false)}
        />
      )}

      {isCommandModalOpen && (
        <StudioCommandModal
          isOpen={isCommandModalOpen}
        onClose={() => setIsCommandModalOpen(false)}
        currentNeck={currentNeck}
        activeMode={activeMode}
        densityMode={densityMode}
        consoleLayoutMode={consoleLayoutMode}
        isFretboardCollapsed={isFretboardCollapsed}
        pedalDockVisible={pedalDockVisible}
        showQuickStartBanner={showTutorialBanner}
        onSelectGoal={handleSelectQuickStartGoal}
        onExecuteCommand={handleExecuteStudioCommand}
        onChangeDensityMode={d => handleToggleDensityMode(d)}
        onChangeConsoleLayoutMode={setConsoleLayoutMode}
        onToggleFretboardCollapsed={() => setIsFretboardCollapsed(prev => !prev)}
        onTogglePedalDock={() => setPedalDockVisible(prev => !prev)}
        onToggleQuickStartBanner={() => {
          setIsCommandModalOpen(false);
          setTourStep(0);
          setShowTutorialBanner(true);
        }}
        />
      )}

      {chartStampModalPayload && (
        <ChartStampTargetModal
          payload={chartStampModalPayload}
          onClose={() => setChartStampModalPayload(null)}
          onCompleteStamp={({ openChartWriter, toastMessage }) => {
            setChartStampModalPayload(null);
            if (openChartWriter) {
              setActiveMode('nnschart');
              showToast(toastMessage);
            } else {
              showToast(toastMessage, {
                label: 'Open Chart Writer ➔',
                targetMode: 'nnschart'
              });
            }
          }}
        />
      )}

      {showTutorialBanner && (
        <InteractiveStudioTourModal
          isOpen={showTutorialBanner}
        onClose={() => {
          setShowTutorialBanner(false);
          localStorage.setItem(STORAGE_KEY_TUTORIAL, '1');
        }}
        currentStepIdx={tourStep}
        onStepChange={idx => setTourStep(idx)}
        onTriggerLiveDemo={(payload: TourLiveDemoPayload) => {
          soundEngine.init();
          if (payload.neck && payload.neck !== currentNeck) {
            setCurrentNeck(payload.neck);
          }
          if (payload.rootNote) {
            const normRoot = normalizeSmartKeyRoot(payload.rootNote);
            Note.setGlobalPreferFlats(isSmartFlatKey(normRoot, payload.chordType || chordType));
            setRootNote(normRoot);
            setActiveGripOverride(null);
          }
          if (payload.chordType) {
            setChordType(payload.chordType);
            setActiveGripOverride(null);
          }
          if (payload.mode) {
            handleWorkstationModeChange(payload.mode);
          }
          const targetFret = typeof payload.fret === 'number' ? payload.fret : highlightedFret;
          if (typeof payload.fret === 'number') {
            setHighlightedFret(payload.fret);
            setActiveGripOverride(null);
          }
          let nextPsgForStrum: PedalSteelGuitar | undefined;
          if (Array.isArray(payload.mechs)) {
            const act: Record<string, boolean> = {};
            payload.mechs.forEach(m => {
              act[m] = true;
            });
            nextPsgForStrum = commitActuatedState(act);
          }
          if (payload.strum) {
            setTimeout(() => {
              handleStrumActive(targetFret, null, nextPsgForStrum);
            }, 60);
          }
          if (payload.toastText) {
            showToast(payload.toastText);
          }
        }}
        />
      )}
      </React.Suspense>

      {(!embedded || isVisible) && (
      <React.Suspense fallback={null}>
        <StudioContextMenu
          activeTab={activeMode}
          highlightedFret={highlightedFret}
          actuated={psg.actuated}
          keyRoot={rootNote}
          onExecuteAction={(actionId, target, extra) => {
            import('./utils/studioContextActionRouter').then(({ routeStudioContextAction }) => {
              routeStudioContextAction(actionId, target, extra, {
                psg,
                commitActuatedState,
                currentNeck,
                highlightedFret,
                setHighlightedFret,
                rootNote,
                setRootNote,
                scaleType,
                setScaleType,
                setScaleView,
                setChordType,
                setActiveMode,
                handleWorkstationModeChange,
                setActiveGripOverride,
                setIsFretboardCollapsed,
                setIsCopedentStudioOpen,
                setMutedStringsMap,
                setSelectedGripStrings,
                setTabWriterState,
                setProgressionSlots,
                copedentMap,
                setCopedentMap,
                setSelectedPresetKeys,
                actionRegistry: actionRegistryRef,
                handleStrumActive,
                handleReleaseAllMechs,
                handlePedalToggle,
                getCurrentHighlightedFretboardGrip,
                getActiveContextualSelectionCandidate,
                extractGripStringsMapFromCandidate,
                handleSendChordOrGripToProgression,
                handleStampGripToTab,
                handleStampGripToChart,
                handleTransportToChords
              });
            });
          }}
        />
      </React.Suspense>
      )}
        </div>
      </StudioTierContext.Provider>
    </ThemeContext.Provider>
    </StudioActionRegistryContext.Provider>
  );
}
