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
  RightHandExercise,
  ScaleView,
  TabStep,
  TabWriterState,
  ThemePalette,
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
  isSmartFlatKey,
  normalizeSmartKeyRoot,
  getScaleDisplayName
} from './utils/musicTheory';
import { STUDIO_TOAST_EVENT, StudioToastEventDetail, showStudioToast } from './utils/studioToast';
import { getTabNoteSoundingMidi } from './utils/notationEngravingEngine';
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
import { initStudioExperienceTiering, getStoredStudioTier } from './utils/debloatTierEngine';

import { Header } from './components/Header';
import { Fretboard } from './components/Fretboard';
import { PedalKneeLeverBay } from './components/PedalKneeLeverBay';
import { ThreeBayConsole } from './components/ThreeBayConsole';
import { MobilePedalDock } from './components/MobilePedalDock';
import { ChordsAndScalesView } from './components/views/ChordsAndScalesView';
import { GripLabView } from './components/views/GripLabView';
import { SequencerView } from './components/views/SequencerView';
import { TabScoreView } from './components/views/TabScoreView';
import { NnsChartWriterView, DEFAULT_CHART, ChartFretboardExternalCommands } from './components/views/NnsChartWriterView';
import { PickingDrillsView } from './components/views/PickingDrillsView';
import {
  TrainerQuizView,
  QuizExternalInteractionHandlers,
  QuizNeckSyncPayload
} from './components/views/TrainerQuizView';

import { CopedentStudioModal } from './components/modals/CopedentStudioModal';
import { MidiConverterDrawer } from './components/modals/MidiConverterDrawer';
import { PrintSheetModal } from './components/modals/PrintSheetModal';
import { HandbookModal } from './components/modals/HandbookModal';
import { ModeSplashAndTooltipHost } from './components/modals/ModeSplashModal';
import {
  CanonicalOnboardingModeId,
  canonicalToWorkstationMode,
  normalizeOnboardingModeKey
} from './utils/onboardingAndTooltips';
import { TermsModal } from './components/modals/TermsModal';
import { StudioCommandModal } from './components/StudioCommandModal';
import { InteractiveStudioTourModal, TourLiveDemoPayload } from './components/modals/InteractiveStudioTourModal';
import { ChartStampTargetModal, UniversalChartStampPayload } from './components/modals/ChartStampTargetModal';
import { WorkflowPipelineBar } from './components/WorkflowPipelineBar';
import { OfflineIndicator } from './components/OfflineIndicator';
import { StudioContextMenu } from './components/StudioContextMenu';
import {
  PG_LAP_STEEL_TUNINGS,
  buildCopedentFromLapTuning
} from './constants/lapSteelTunings';
import {
  ConsoleLayoutMode,
  QUICK_START_GOALS,
  QuickStartGoalPreset,
  StudioCommandItem,
  WorkspaceDensityMode,
  getRecommendedLayoutForMode,
  buildHighlightedFretboardGripCandidate,
  extractGripStringsMapFromCandidate,
  buildChordSlotFromGripCandidate,
  buildGripCandidateFromTabStep,
  toggleProgressionStepVoiceAtCell,
  applyPedalChangeToProgressionGrip,
  slideProgressionGripToFret,
  syncSlotChordFromAlteredGrip,
  analyzeGripChordCandidates
} from './utils/workspaceUxEngine';

const STORAGE_KEY_C6 = 'user_copedent_c6';
const STORAGE_KEY_E9 = 'user_copedent_e9';
const STORAGE_KEY_U12 = 'user_copedent_u12';
const STORAGE_KEY_LAP = 'user_copedent_lap';
const STORAGE_KEY_THEME = 'pedalgogue_theme';
const STORAGE_KEY_PALETTE = 'pedalgogue_palette_v1';
const STORAGE_KEY_MARKER = 'pedalgogue_marker_style_v1';
const STORAGE_KEY_TAB = 'pedalgogue_tabwriter_v1';
const STORAGE_KEY_TUTORIAL = 'psg_tutorial_dismissed_v1';
const STORAGE_KEY_DENSITY = 'pedalgogue_density_v1';
const STORAGE_KEY_SLIM_NECK = 'pedalgogue_slim_neck';

function loadStoredCopedent(neck: NeckType, fallback: CopedentData): CopedentData {
  try {
    const key =
      neck === 'c6'
        ? STORAGE_KEY_C6
        : neck === 'u12'
        ? STORAGE_KEY_U12
        : neck === 'lap'
        ? STORAGE_KEY_LAP
        : STORAGE_KEY_E9;
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.openStrings) && parsed.mechanisms) {
        return parsed;
      }
    }
  } catch (e) {}
  return JSON.parse(JSON.stringify(fallback));
}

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

export default function App() {
  // Navigation & Neck State
  const [currentNeck, setCurrentNeck] = React.useState<NeckType>('c6');
  const [activeMode, setActiveMode] = React.useState<WorkstationMode>('chord');
  const [tooltipsEnabled, setTooltipsEnabled] = React.useState<boolean>(() => {
    try {
      return localStorage.getItem('pg_tooltips_enabled') !== '0';
    } catch (e) {
      return true;
    }
  });

  React.useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.dataset.tooltips = tooltipsEnabled ? 'on' : 'off';
    }
  }, [tooltipsEnabled]);

  // Theme, Aesthetic Palette, Marker Style & Mobile State
  const [theme, setTheme] = React.useState<'light' | 'dark'>(() => {
    return (localStorage.getItem(STORAGE_KEY_THEME) as 'light' | 'dark') || 'dark';
  });
  const [palette, setPalette] = React.useState<ThemePalette>(() => {
    return (localStorage.getItem(STORAGE_KEY_PALETTE) as ThemePalette) || 'pool';
  });
  const [markerStyle, setMarkerStyle] = React.useState<MarkerStyle>('suits');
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
  const [fourStrEngine, setFourStrEngine] = React.useState<'bh6dim' | 'diatonic7th'>(() =>
    getStoredStudioTier() === 'pro' ? 'bh6dim' : 'diatonic7th'
  );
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

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).setFretboardSpan = (frets: number) => {
        setFbMaxFret(frets === 24 ? 24 : 12);
      };
      (window as any).showToast = (msg: string) => {
        showStudioToast(msg, { duration: 2800 });
      };
    }
    initStudioExperienceTiering({
      onSetFretboardSpan: (frets: number) => setFbMaxFret(frets === 24 ? 24 : 12),
      onToast: (msg: string) => showStudioToast(msg, { duration: 2800 })
    });
    const onTierSync = (ev: Event) => {
      const nextTier = (ev as CustomEvent)?.detail?.tier;
      if (nextTier === 'essentials') {
        setFourStrEngine('diatonic7th');
      }
    };
    window.addEventListener('pedalgogue:studio-tier-sync', onTierSync);
    return () => window.removeEventListener('pedalgogue:studio-tier-sync', onTierSync);
  }, []);

  // Audio State
  const [audioEnabled, setAudioEnabled] = React.useState<boolean>(true);
  const [bendGlissando, setBendGlissando] = React.useState<boolean>(false);
  const [useJustIntonation, setUseJustIntonation] = React.useState<boolean>(false);
  const [liveAudioText, setLiveAudioText] = React.useState<string>('');
  const [isAudioPlayingPulse, setIsAudioPlayingPulse] = React.useState<boolean>(false);
  const audioPulseTimerRef = React.useRef<any>(null);

  // Modals & Drawers
  const [isCopedentStudioOpen, setIsCopedentStudioOpen] = React.useState<boolean>(false);
  const [isMidiOpen, setIsMidiOpen] = React.useState<boolean>(false);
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
  const [densityMode, setDensityMode] = React.useState<WorkspaceDensityMode>(() => {
    return (localStorage.getItem(STORAGE_KEY_DENSITY) as WorkspaceDensityMode) || 'focused';
  });
  const [consoleLayoutMode, setConsoleLayoutMode] = React.useState<ConsoleLayoutMode>(() => {
    const initDensity = (localStorage.getItem(STORAGE_KEY_DENSITY) as WorkspaceDensityMode) || 'focused';
    return getRecommendedLayoutForMode('chord', initDensity).consoleMode;
  });
  const [showPipelineBar, setShowPipelineBar] = React.useState<boolean>(true);
  const [isFretboardCollapsed, setIsFretboardCollapsed] = React.useState<boolean>(false);
  const [isSlimNeck, setIsSlimNeck] = React.useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_SLIM_NECK);
      if (raw !== null) return raw === '1' || raw === 'true';
    } catch (e) {}
    return typeof window !== 'undefined' && window.innerWidth < 1024;
  });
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
    if (isPhoneScreen) {
      setIsFretboardCollapsed(
        activeMode === 'righthand' ||
        activeMode === 'nnschart' ||
        activeMode === 'tabwriter'
      );
      setMobileActiveBay('none');
    } else {
      setIsFretboardCollapsed(
        activeMode === 'righthand' ? true : rec.fretboardCollapsed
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
  const [progGrabFilter, setProgGrabFilter] = React.useState<string>('all');
  const [progExportTies, setProgExportTies] = React.useState<boolean>(true);
  const [progBpm, setProgBpm] = React.useState<number>(85);
  const [progLoop, setProgLoop] = React.useState<boolean>(false);
  const [progPlaying, setProgPlaying] = React.useState<boolean>(false);
  const [progActiveStepIdx, setProgActiveStepIdx] = React.useState<number>(-1);
  const [progSelectedSlotIdx, setProgSelectedSlotIdx] = React.useState<number>(0);
  const [progStepOverrides, setProgStepOverrides] = React.useState<Record<number, number>>({});
  const progAudibleSlotsRef = React.useRef<Set<number> | null>(null);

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

  // Active PSG instance
  const [psg, setPsg] = React.useState<PedalSteelGuitar>(() => {
    return new PedalSteelGuitar(
      copedentMap[currentNeck],
      currentNeck === 'c6'
        ? C6_EXCLUSIVITY
        : currentNeck === 'u12'
        ? U12_EXCLUSIVITY
        : currentNeck === 'lap'
        ? LAP_EXCLUSIVITY
        : E9_EXCLUSIVITY
    );
  });

  // Rebuild PSG on neck or copedent/tuning change
  React.useEffect(() => {
    const rules =
      currentNeck === 'c6'
        ? C6_EXCLUSIVITY
        : currentNeck === 'u12'
        ? U12_EXCLUSIVITY
        : currentNeck === 'lap'
        ? LAP_EXCLUSIVITY
        : E9_EXCLUSIVITY;
    const newPsg = new PedalSteelGuitar(copedentMap[currentNeck], rules);
    setPsg(newPsg);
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

  // Apply theme & aesthetic palette to document
  React.useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('theme-light', theme === 'light');
    ['pool', 'vegas', 'speedway', 'tiki', 'studio'].forEach(p => {
      root.classList.remove(`palette-${p}`);
    });
    root.classList.add(`palette-${palette}`);
    localStorage.setItem(STORAGE_KEY_THEME, theme);
    localStorage.setItem(STORAGE_KEY_PALETTE, palette);
  }, [theme, palette]);

  React.useEffect(() => {
    localStorage.setItem(STORAGE_KEY_MARKER, markerStyle);
  }, [markerStyle]);

  // Handle matchMedia breakpoint listeners & body classes for responsive mobile / Music Stand layout
  React.useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mobileMql = window.matchMedia('(max-width: 767px)');
    const tabletMql = window.matchMedia('(max-width: 1023px)');

    const syncViewportBreakpoints = () => {
      const isPhone = mobileMql.matches;
      setIsMobileMode(isPhone);
      if (isPhone) {
        setPedalDockVisible(true);
        setMobileFretboardMode(prev => (prev === 'scroll' ? 'pocket' : prev));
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
      setHighlightedFret(payload.highlightedFret);
      setActiveGripOverride(payload.activeGripOverride);
      setQuizNeckState({
        quizFretboardConfig: payload.quizFretboardConfig,
        quizInteractivePrompt: payload.quizInteractivePrompt
      });
      const currentActKeys = Object.keys(psg.actuated)
        .filter(k => psg.actuated[k])
        .sort()
        .join(',');
      const nextActKeys = Object.keys(payload.actuated)
        .filter(k => payload.actuated[k])
        .sort()
        .join(',');
      if (currentActKeys !== nextActKeys) {
        psg.applyActuatedState(payload.actuated);
        setPsg(psg.getCopy());
      }
    },
    [psg]
  );

  const triggerAudioVisualPulse = React.useCallback(() => {
    setIsAudioPlayingPulse(true);
    if (audioPulseTimerRef.current) clearTimeout(audioPulseTimerRef.current);
    audioPulseTimerRef.current = setTimeout(() => {
      setIsAudioPlayingPulse(false);
    }, 650);
  }, []);

  // Audio callback
  React.useEffect(() => {
    soundEngine.audioEnabled = audioEnabled;
    soundEngine.bendGlissando = bendGlissando;
    soundEngine.useJustIntonation = useJustIntonation;
    soundEngine.onLiveNoteCallback = ({ noteName, freq, stringIdx, fret }) => {
      triggerAudioVisualPulse();
      if (activeMode === 'quiz') return;
      const loc = stringIdx !== null && stringIdx !== undefined && fret !== null && fret !== undefined
        ? `S${stringIdx + 1} F${fret} `
        : '';
      const nextText = `♪ ${loc}(${noteName}) • ${freq.toFixed(1)} Hz`;
      setLiveAudioText(prev => (prev === nextText ? prev : nextText));
    };
  }, [audioEnabled, bendGlissando, useJustIntonation, activeMode, triggerAudioVisualPulse]);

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
    try {
      localStorage.setItem(STORAGE_KEY_TAB, JSON.stringify(freshTab));
    } catch (e) {}
    showToast('Cleared Tab Writer scratchpad — ready for a fresh arrangement!');
  };

  // Strum active fret / grip (supports targetFret and overrideGrip to eliminate double-click delay)
  const handleStrumActive = (targetFret?: number, overrideGrip?: GripCandidate | null) => {
    triggerAudioVisualPulse();
    const activeFret = targetFret !== undefined ? targetFret : highlightedFret;
    const gripToUse = overrideGrip !== undefined ? overrideGrip : (targetFret !== undefined ? null : activeGripOverride);
    const muted = mutedStringsMap[currentNeck];

    // P4.2: In Trainer mode, Strum plays ONLY the highlighted query notes on the Fretboard
    if (activeMode === 'quiz' && quizConfig?.cellBadges) {
      const badgeKeys = Object.keys(quizConfig.cellBadges);
      if (badgeKeys.length > 0) {
        const queryCells = badgeKeys
          .map(key => {
            const [sRaw, fRaw] = key.split('-').map(Number);
            if (Number.isNaN(sRaw) || Number.isNaN(fRaw)) return null;
            const d = psg.getNoteAt(sRaw, fRaw);
            return d?.note ? { sIdx: sRaw, fret: fRaw, cell: d, midi: d.note.num } : null;
          })
          .filter((x): x is NonNullable<typeof x> => x !== null)
          .sort((a, b) => a.midi - b.midi);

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
        const notesData = Array(psg.notes.length).fill(null);
        const mask = Array(psg.notes.length).fill(0);
        sKeys.forEach(sIdx => {
          if (!muted.has(sIdx)) {
            const f = selectedGripStrings[sIdx];
            notesData[sIdx] = psg.getNoteAt(sIdx, f);
            mask[sIdx] = 'R';
          }
        });
        soundEngine.strumGrip(notesData, mask);
      }
      return;
    }

    if (gripToUse && Array.isArray(gripToUse.strings)) {
      const notesData = Array.from({ length: psg.notes.length }, (_, sIdx) => {
        if (!gripToUse.strings[sIdx]) return null;
        const sFret = (gripToUse.stringFrets && gripToUse.stringFrets[sIdx] !== null)
          ? gripToUse.stringFrets[sIdx]!
          : gripToUse.fret;
        return gripToUse.notesData?.[sIdx] || psg.getNoteAt(sIdx, sFret);
      });
      soundEngine.strumGrip(notesData, gripToUse.strings);
      return;
    }

    const notesAtFret = psg.getNotesAt(activeFret);
    if (activeMode === 'scale') {
      const sc = new Scale(rootNote, scaleType);
      const mask = notesAtFret.map((d, sIdx) => (!muted.has(sIdx) && d?.note) ? sc.contains(d) : 0);
      soundEngine.strumGrip(notesAtFret, mask);
      return;
    }

    const ch = new Chord(rootNote, chordType, bassFilter);
    const ev = ch.evaluateVoicingAtFret(notesAtFret, muted);
    const mask = ev ? ev.strings : notesAtFret.map((d, sIdx) => (!muted.has(sIdx) && d?.note) ? ch.contains(d) : 0);
    soundEngine.strumGrip(notesAtFret, mask);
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
    const notesMap: Record<number, any> = {};
    (entry.strings || []).forEach((role, sIdx) => {
      if (!role) return;
      const fretForStr = (entry.stringFrets && entry.stringFrets[sIdx] !== null)
        ? entry.stringFrets[sIdx]!
        : entry.fret;
      const mechs = (entry.mechList || []).filter(m => psg.pedals[m]?.[sIdx]);
      const d = entry.notesData?.[sIdx] || psg.getNoteAt(sIdx, fretForStr);
      const custom = entry.customNoteMeta?.[sIdx] || {};
      notesMap[sIdx] = {
        fret: fretForStr,
        mechs,
        art: custom.art || 'pluck',
        tie: !!custom.tie,
        midi: d?.note?.num || 60
      };
    });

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
    try {
      localStorage.setItem(STORAGE_KEY_TAB, JSON.stringify(nextState));
    } catch (e) {}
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
      const notesMap: Record<number, any> = {};
      (entry.strings || []).forEach((role, sIdx) => {
        if (!role) return;
        const fretForStr =
          entry.stringFrets && entry.stringFrets[sIdx] !== null
            ? entry.stringFrets[sIdx]!
            : entry.fret;
        const mechs = (entry.mechList || []).filter(m => psg.pedals[m]?.[sIdx]);
        const d = entry.notesData?.[sIdx] || psg.getNoteAt(sIdx, fretForStr);
        notesMap[sIdx] = {
          fret: fretForStr,
          mechs,
          art: 'pluck',
          tie: false,
          midi: d?.note?.num || 60
        };
      });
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
    try {
      localStorage.setItem(STORAGE_KEY_TAB, JSON.stringify(nextState));
    } catch (e) {}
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
  const handlePlayHarmonizedPathway = (steps: any[], scaleObj: Scale) => {
    steps.forEach((st, idx) => {
      setTimeout(() => {
        const act: Record<string, boolean> = {};
        (st.mechList || []).forEach((m: string) => { act[m] = true; });
        psg.applyActuatedState(act);
        setHighlightedFret(st.fret);
        (st.cellNotes || []).forEach((c: any) => {
          if (c.data?.note) {
            soundEngine.playNote(c.data.note, {
              startNote: c.data.openFretNote,
              duration: 0.65,
              stringIdx: c.sIdx,
              fret: st.fret
            });
          }
        });
      }, idx * 480);
    });
  };

  // Shared solved voice-leading path for Progression Lab & Main Fingerboard
  const computedProgressionPath = React.useMemo(() => {
    return computeProgressionVoiceLeading(
      progressionSlots,
      psg,
      progAnchorZone,
      progGrabFilter,
      progAnchorZone === 'locked' ? highlightedFret : 0,
      progStepOverrides
    );
  }, [
    progressionSlots,
    psg.notes.join(','),
    progAnchorZone,
    progGrabFilter,
    progAnchorZone === 'locked' ? highlightedFret : 0,
    progStepOverrides
  ]);

  const safeProgSlotIdx = Math.max(
    0,
    Math.min(
      Math.max(0, progressionSlots.length - 1),
      progPlaying && progActiveStepIdx >= 0 ? progActiveStepIdx : progSelectedSlotIdx
    )
  );

  // Sync main fingerboard to the active progression slot when in Progression Lab (both paused and during playback)
  React.useEffect(() => {
    if (activeMode !== 'progression') return;
    const step = computedProgressionPath[safeProgSlotIdx];
    if (!step) return;
    const act: Record<string, boolean> = {};
    (step.mechList || []).forEach(m => {
      act[m] = true;
    });
    const currentActKeys = Object.keys(psg.actuated)
      .filter(k => psg.actuated[k])
      .sort()
      .join(',');
    const nextActKeys = (step.mechList || [])
      .slice()
      .sort()
      .join(',');
    setHighlightedFret(step.fret);
    setActiveGripOverride(step);
    if (currentActKeys !== nextActKeys) {
      psg.applyActuatedState(act);
      setPsg(psg.getCopy());
    }
  }, [activeMode, safeProgSlotIdx, computedProgressionPath, progPlaying]);

  // Compute Tab Writer Fretboard Ribbon Steps & Active Beat Index
  const { playableTabEntries, tabFretboardSteps, activeTabRibbonIdx } = React.useMemo(() => {
    const entries = tabWriterState.steps
      .map((st, rawIdx) => ({ st, rawIdx }))
      .filter(item => item.st.type !== 'bar');
    const fallbackChord = new Chord(rootNote, chordType, bassFilter);
    let runningFret = highlightedFret;
    const steps: ProgressionPathStep[] = entries.map((item, beatIdx) => {
      const cand = buildGripCandidateFromTabStep({
        step: item.st,
        psg,
        defaultFret: runningFret,
        activeChord: fallbackChord
      });
      runningFret = cand.fret;
      const noteKeys = Object.keys(item.st.notes || {});
      let displayLabel = item.st.chordLabel || (item.st.type === 'rest' ? 'Rest' : '');
      if (!displayLabel && noteKeys.length > 0) {
        const matches = analyzeGripChordCandidates({
          grip: cand,
          psg,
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
        chord: stepCh,
        stepIndex: beatIdx,
        fretJump: 0,
        commonToneCount: 0
      };
    });

    const activeRawIdx =
      isTabPlaying && tabWriterState.playingIdx >= 0
        ? tabWriterState.playingIdx
        : tabWriterState.cursorIdx;
    let foundRibbonIdx = entries.findIndex(e => e.rawIdx === activeRawIdx);
    if (foundRibbonIdx === -1 && entries.length > 0) {
      // Find nearest playable beat before or at activeRawIdx
      for (let i = entries.length - 1; i >= 0; i--) {
        if (entries[i].rawIdx <= activeRawIdx) {
          foundRibbonIdx = i;
          break;
        }
      }
      if (foundRibbonIdx === -1) foundRibbonIdx = 0;
    }
    return {
      playableTabEntries: entries,
      tabFretboardSteps: steps,
      activeTabRibbonIdx: Math.max(0, foundRibbonIdx)
    };
  }, [
    tabWriterState.steps,
    tabWriterState.cursorIdx,
    tabWriterState.playingIdx,
    isTabPlaying,
    psg.notes.join(','),
    rootNote,
    chordType,
    bassFilter
  ]);

  // Sync main fingerboard to the active Tab Writer beat during selection AND real-time playback
  React.useEffect(() => {
    if (activeMode !== 'tabwriter') return;
    const step = tabFretboardSteps[activeTabRibbonIdx];
    if (!step) return;
    const act: Record<string, boolean> = {};
    (step.mechList || []).forEach(m => {
      act[m] = true;
    });
    const currentActKeys = Object.keys(psg.actuated)
      .filter(k => psg.actuated[k])
      .sort()
      .join(',');
    const nextActKeys = (step.mechList || [])
      .slice()
      .sort()
      .join(',');
    setHighlightedFret(step.fret);
    setActiveGripOverride(step);
    if (currentActKeys !== nextActKeys) {
      psg.applyActuatedState(act);
      setPsg(psg.getCopy());
    }
  }, [activeMode, activeTabRibbonIdx, tabFretboardSteps, isTabPlaying]);

  // Progression Playback Loop via WebAudio Hardware-Clock Lookahead Scheduler + rAF Playhead Polling
  React.useEffect(() => {
    if (!progPlaying) {
      soundEngine.stopSequenceScheduler();
      setProgActiveStepIdx(-1);
      return;
    }

    let isMounted = true;
    let rafId = 0;
    const stepDurationSec = Math.max(0.2, (60 / Math.max(40, Math.min(220, progBpm))) * 2);

    soundEngine.ensureRunning().then(() => {
      if (!isMounted) return;
      const scheduledEvents = computedProgressionPath.map((stepGrip, idx) => ({
        stepIndex: idx,
        durationSec: stepDurationSec,
        triggerAudio: (audioTime: number, dur: number) => {
          const audibleSet = progAudibleSlotsRef.current;
          if (audibleSet && !audibleSet.has(idx)) return;
          const notesData = stepGrip.notesData || psg.getNotesAt(stepGrip.fret);
          soundEngine.strumGripAtAudioTime(
            notesData,
            stepGrip.strings,
            audioTime,
            Math.max(0.5, dur * 0.92)
          );
        }
      }));

      soundEngine.startSequenceScheduler(scheduledEvents, progLoop, () => {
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
    });

    return () => {
      isMounted = false;
      if (rafId) cancelAnimationFrame(rafId);
      soundEngine.stopSequenceScheduler();
    };
  }, [progPlaying, progLoop, progBpm, computedProgressionPath]);

  // Tab Playback Loop via WebAudio Hardware-Clock Lookahead Scheduler + rAF Playhead Polling
  React.useEffect(() => {
    if (!isTabPlaying) {
      soundEngine.stopSequenceScheduler();
      setTabWriterState(prev => (prev.playingIdx !== -1 ? { ...prev, playingIdx: -1 } : prev));
      return;
    }

    let isMounted = true;
    let rafId = 0;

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

        scheduledEvents.push({
          stepIndex: idx,
          durationSec,
          triggerAudio: (audioTime: number, durSec: number) => {
            if (st.type === 'note' && st.notes && Object.keys(st.notes).length > 0) {
              Object.entries(st.notes).forEach(([sKey, nInfo]) => {
                const sIdx = parseInt(sKey, 10);
                const soundingMidi = getTabNoteSoundingMidi(psg, sIdx, nInfo.fret, nInfo.mechs);
                soundEngine.playNote(new Note(soundingMidi), {
                  audioTime,
                  stringIdx: sIdx,
                  fret: nInfo.fret,
                  duration: Math.max(0.35, durSec * 1.15)
                });
              });
            }
          }
        });
      });

      if (scheduledEvents.length === 0) {
        setIsTabPlaying(false);
        setTabWriterState(prev => ({ ...prev, playingIdx: -1 }));
        return;
      }

      soundEngine.startSequenceScheduler(scheduledEvents, false, () => {
        if (!isMounted) return;
        setIsTabPlaying(false);
        setTabWriterState(prev => ({ ...prev, playingIdx: -1 }));
      });

      let lastStep = -1;
      const pollTabPlayhead = () => {
        if (!isMounted) return;
        const currIdx = soundEngine.getSequencePlayheadStep();
        if (currIdx >= 0 && currIdx !== lastStep) {
          lastStep = currIdx;
          setTabWriterState(prev => ({ ...prev, playingIdx: currIdx, cursorIdx: currIdx }));
        }
        if (soundEngine.isSequenceRunning()) {
          rafId = requestAnimationFrame(pollTabPlayhead);
        }
      };
      rafId = requestAnimationFrame(pollTabPlayhead);
    });

    return () => {
      isMounted = false;
      if (rafId) cancelAnimationFrame(rafId);
      soundEngine.stopSequenceScheduler();
    };
  }, [isTabPlaying, tabWriterState.bpm, tabPlaybackSpeed, tabWriterState.steps, tabWriterState.rhythmEnabled]);

  // Share Link generator
  const handleShareLink = () => {
    try {
      const payload = {
        v: 3,
        n: currentNeck,
        m: activeMode,
        r: rootNote,
        ct: chordType,
        st: scaleType,
        bf: bassFilter,
        sl: includeSlants,
        hf: highlightedFret,
        pk: selectedPresetKeys,
        c6: copedentMap.c6,
        e9: copedentMap.e9,
        u12: copedentMap.u12,
        act: psg.actuated,
        ga: selectedGripStrings,
        pr: progressionSlots,
        tw: {
          title: tabWriterState.title,
          bpm: tabWriterState.bpm,
          timeSig: tabWriterState.timeSig,
          steps: tabWriterState.steps
        }
      };
      const jsonStr = JSON.stringify(payload);
      const b64 = btoa(unescape(encodeURIComponent(jsonStr)));
      const baseUrl = window.location.href.split('#')[0];
      const fullUrl = `${baseUrl}#studio=${b64}`;
      try { window.history.replaceState(null, '', `#studio=${b64}`); } catch (e) {}

      navigator.clipboard?.writeText(fullUrl).then(() => {
        showToast('🔗 Copied Shareable Studio Link to Clipboard!');
      }).catch(() => {
        showToast('Link created in address bar!');
      });
    } catch (e) {
      showToast('Could not encode share link');
    }
  };

  // Restore State from Hash on Mount
  React.useEffect(() => {
    try {
      const hash = window.location.hash || '';
      if (!hash.startsWith('#studio=')) return;
      const b64 = hash.slice(8);
      const jsonStr = decodeURIComponent(escape(atob(b64)));
      const data = JSON.parse(jsonStr);
      if (!data) return;

      if (data.c6 && data.e9 && data.u12) {
        setCopedentMap(prev => ({
          ...prev,
          c6: data.c6,
          e9: data.e9,
          u12: data.u12,
          ...(data.lap ? { lap: data.lap } : {})
        }));
      }
      if (data.n) setCurrentNeck(data.n);
      if (data.m) setActiveMode(data.m);
      if (data.r) setRootNote(data.r);
      if (data.ct) setChordType(data.ct);
      if (data.st) setScaleType(data.st);
      if (data.bf) setBassFilter(data.bf);
      if (typeof data.sl === 'boolean') setIncludeSlants(data.sl);
      if (typeof data.hf === 'number') setHighlightedFret(data.hf);
      if (data.ga) setSelectedGripStrings(data.ga);
      if (Array.isArray(data.pr)) setProgressionSlots(data.pr);
      if (data.tw && Array.isArray(data.tw.steps)) {
        setTabWriterState(prev => ({
          ...prev,
          title: data.tw.title || prev.title,
          bpm: data.tw.bpm || prev.bpm,
          timeSig: data.tw.timeSig || prev.timeSig,
          steps: data.tw.steps
        }));
      }
      showToast('Restored shared Pedal Steel state from link!');
    } catch (e) {}
  }, []);

  // Synchronize system-wide flat vs sharp note spelling based on the active Smart Key Signature
  Note.setGlobalPreferFlats(
    isSmartFlatKey(rootNote, activeMode === 'scale' ? scaleType : chordType)
  );

  const activeChord = new Chord(rootNote, chordType, bassFilter);
  const activeScale = new Scale(rootNote, scaleType);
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
    if (mode === 'quiz') {
      setLiveAudioText('');
    }
    if (mode !== 'scale') setHighlightedPocketFrets([]);
    // When switching to Grip Lab via mode tabs, keep selection clean unless explicitly sent via pipeline, and show once-per-session toast
    if (mode === 'gripanalyzer' && !gripLabToastShownRef.current) {
      gripLabToastShownRef.current = true;
      showStudioToast('🧪 Grip Lab — Tap notes on neck to build a grip, or Fret # to slide', {
        icon: '🧪',
        duration: 2400
      });
    }
    setActiveMode(mode);
    const rec = getRecommendedLayoutForMode(mode, densityMode);
    setConsoleLayoutMode(rec.consoleMode);
    setIsFretboardCollapsed(
      mode === 'righthand' ? true : rec.fretboardCollapsed
    );
    if (mode === 'quiz' || mode === 'tabwriter') {
      setIsSlimNeck(true);
      try {
        localStorage.setItem(STORAGE_KEY_SLIM_NECK, '1');
      } catch (e) {}
    }
    if (mode === 'righthand' || mode === 'quiz' || mode === 'nnschart' || mode === 'tabwriter') {
      setMobileActiveBay('none');
    } else if (mode === 'chord' || mode === 'scale') {
      setMobileActiveBay('1');
    }
    triggerModeSplash(mode, false);
  };

  const handleToggleDensityMode = (nextDensity?: WorkspaceDensityMode) => {
    const resolved: WorkspaceDensityMode =
      nextDensity || (densityMode === 'focused' ? 'studio' : 'focused');
    setDensityMode(resolved);
    try {
      localStorage.setItem(STORAGE_KEY_DENSITY, resolved);
    } catch (e) {}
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
    psg.applyActuatedState(act);
    setPsg(psg.getCopy());
    setHighlightedFret(cand.fret);
    setSelectedGripStrings(gripMap);
    if (cand.chord) {
      setActiveLensChord(cand.chord);
    }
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
    psg.applyActuatedState(act);
    setPsg(psg.getCopy());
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
      psg.applyActuatedState(act);
      setPsg(psg.getCopy());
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
  const applyPedalStateToActiveTabBeat = () => {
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
      const mechs = Object.keys(psg.actuated).filter(m => psg.actuated[m] && psg.pedals[m]?.[sIdx]);
      const midi = getTabNoteSoundingMidi(psg, sIdx, nInfo.fret, mechs);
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
      psg,
      defaultFret: highlightedFret,
      activeChord
    });
    const matches = analyzeGripChordCandidates({
      grip: cand,
      psg,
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
    try {
      localStorage.setItem(STORAGE_KEY_TAB, JSON.stringify(nextTabState));
    } catch (e) {}
    setActiveGripOverride(cand);
    setPsg(psg.getCopy());
    handleStrumActive(cand.fret, cand);
    return true;
  };

  const handlePedalToggle = (mech: string) => {
    psg.pedalToggle(mech);
    if (activeMode === 'quiz') {
      const nextActuated = { ...psg.actuated };
      setPsg(psg.getCopy());
      quizInteractionRef.current?.onPedalToggle?.(mech, nextActuated);
      return;
    }
    if (activeMode === 'progression') {
      if (progPlaying) setProgPlaying(false);
      const currentSlot = progressionSlots[safeProgSlotIdx];
      const currentGrip = activeGripOverride || computedProgressionPath[safeProgSlotIdx];
      if (currentSlot && currentGrip) {
        const prevSlot = progressionSlots[safeProgSlotIdx - 1] || null;
        const nextSlotAdj = progressionSlots[safeProgSlotIdx + 1] || null;
        const rawGrip = applyPedalChangeToProgressionGrip({
          currentGrip,
          slot: currentSlot,
          psg,
          keyRoot: rootNote,
          prevSlot,
          nextSlot: nextSlotAdj
        });
        const synced = syncSlotChordFromAlteredGrip({
          grip: rawGrip,
          currentSlot,
          psg,
          keyRoot: rootNote,
          prevSlot,
          nextSlot: nextSlotAdj
        });
        setProgressionSlots(prev => {
          const next = [...prev];
          if (next[safeProgSlotIdx]) {
            next[safeProgSlotIdx] = synced.nextSlot;
          }
          return next;
        });
        setActiveGripOverride(synced.nextGrip);
        setPsg(psg.getCopy());
        handleStrumActive(synced.nextGrip.fret, synced.nextGrip);
        return;
      }
    } else if (activeMode === 'nnschart' && chartCommandRef.current) {
      setPsg(psg.getCopy());
      chartCommandRef.current.applyPedalChange();
      return;
    } else if (activeMode === 'tabwriter') {
      if (applyPedalStateToActiveTabBeat()) return;
    }
    setActiveGripOverride(null);
    setPsg(psg.getCopy());
  };

  const handleReleaseAllMechs = () => {
    psg.resetStrings();
    if (activeMode === 'quiz') {
      setPsg(psg.getCopy());
      quizInteractionRef.current?.onPedalToggle?.('', {});
      return;
    }
    if (activeMode === 'progression') {
      if (progPlaying) setProgPlaying(false);
      const currentSlot = progressionSlots[safeProgSlotIdx];
      const currentGrip = activeGripOverride || computedProgressionPath[safeProgSlotIdx];
      if (currentSlot && currentGrip) {
        const prevSlot = progressionSlots[safeProgSlotIdx - 1] || null;
        const nextSlotAdj = progressionSlots[safeProgSlotIdx + 1] || null;
        const rawGrip = applyPedalChangeToProgressionGrip({
          currentGrip,
          slot: currentSlot,
          psg,
          keyRoot: rootNote,
          prevSlot,
          nextSlot: nextSlotAdj
        });
        const synced = syncSlotChordFromAlteredGrip({
          grip: rawGrip,
          currentSlot,
          psg,
          keyRoot: rootNote,
          prevSlot,
          nextSlot: nextSlotAdj
        });
        setProgressionSlots(prev => {
          const next = [...prev];
          if (next[safeProgSlotIdx]) {
            next[safeProgSlotIdx] = synced.nextSlot;
          }
          return next;
        });
        setActiveGripOverride(synced.nextGrip);
        setPsg(psg.getCopy());
        handleStrumActive(synced.nextGrip.fret, synced.nextGrip);
        return;
      }
    } else if (activeMode === 'nnschart' && chartCommandRef.current) {
      setPsg(psg.getCopy());
      chartCommandRef.current.applyPedalChange();
      return;
    } else if (activeMode === 'tabwriter') {
      if (applyPedalStateToActiveTabBeat()) return;
    }
    setActiveGripOverride(null);
    setPsg(psg.getCopy());
  };

  const tabNoteStepCount = tabWriterState.steps.filter(
    s => s.type === 'rest' || Object.keys(s.notes || {}).length > 0
  ).length;

  return (
    <div id="top" className="min-h-screen text-slate-100 font-sans antialiased pb-28 lg:pb-12">
      {/* Offline Connectivity Banner */}
      <OfflineIndicator />

      {/* Actionable Toast Notification with Direct Destination Jump Link */}
      {toastMessage && (
        <div
          id="pgStudioToastRoot"
          role="status"
          aria-live="polite"
          data-testid="actionable-toast"
          className="no-print fixed bottom-[calc(var(--pg-bottom-shell-h,var(--pg-dock-height,88px))+env(safe-area-inset-bottom,0px)+12px)] md:bottom-5 right-3 md:right-5 left-3 md:left-auto z-50 flex items-center justify-between md:justify-start gap-3 px-4 py-2.5 rounded-xl bg-slate-900/95 border border-sky-400/60 text-white text-xs font-bold shadow-2xl backdrop-blur-md"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping shrink-0" />
          <span className="text-slate-100">{toastMessage}</span>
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
              className="px-2.5 py-1 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-black text-[11px] uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow"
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
              className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow"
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
            className="text-slate-400 hover:text-white text-sm font-black px-1 cursor-pointer leading-none"
          >
            ×
          </button>
        </div>
      )}

      {/* Consolidated Two-Tier Header */}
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
          try {
            localStorage.setItem('pg_tooltips_enabled', next ? '1' : '0');
          } catch (e) {}
          if (typeof document !== 'undefined') {
            document.body.dataset.tooltips = next ? 'on' : 'off';
          }
          showStudioToast(
            next ? '💬 Hover Tooltips Enabled' : '💬 Hover Tooltips Muted',
            { icon: '💬', duration: 2200 }
          );
        }}
        activeMode={activeMode}
        onModeChange={handleWorkstationModeChange}
        tabCount={tabNoteStepCount}
        progressionCount={progressionSlots.length}
        pulsingModeBadge={pulsingModeBadge}
        isAudioPlayingPulse={isAudioPlayingPulse}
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
        hasMidiDevice={false}
        audioEnabled={audioEnabled}
        onToggleAudio={() => setAudioEnabled(!audioEnabled)}
        onTogglePedalDock={() => setPedalDockVisible(!pedalDockVisible)}
        onShareLink={handleShareLink}
        onOpenCopedentStudio={() => setIsCopedentStudioOpen(true)}
        onOpenManual={() => setIsHandbookOpen(true)}
        activeContextLabel={activeMode === 'scale' ? `${activeScale.rootName} ${getScaleDisplayName(activeScale.type)}` : activeChord.name}
        highlightedFret={highlightedFret}
        engagedMechsLabel={engagedMechsLabel}
        liveAudioText={liveAudioText}
        isConsoleCompact={isConsoleCompact}
        onToggleConsoleCompact={() => {
          setConsoleLayoutMode(prev => (prev === 'compact' ? 'three_bay' : 'compact'));
        }}
        presetLabel={currentPresetLabel}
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
        onToggleTipLens={() => {
          const next = !tipLensActive;
          setTipLensActive(next);
          showStudioToast(
            next
              ? 'ⓘ Tooltip Lens ON — Tap any control to inspect what it does'
              : 'ⓘ Tooltip Lens OFF — Normal studio controls restored',
            { icon: 'ⓘ', duration: 2200 }
          );
        }}
      />

      <main id="appWorkspace" className="max-w-[1640px] mx-auto px-4 sm:px-6 pt-2.5 space-y-2.5">
        {/* MIDI Converter Drawer */}
        <MidiConverterDrawer
          isOpen={isMidiOpen}
          onClose={() => setIsMidiOpen(false)}
          psg={psg}
          activeMode={activeMode}
          highlightedFret={highlightedFret}
          mutedStrings={mutedStringsMap[currentNeck]}
          includeSlants={includeSlants}
          maxSlantSpan={maxSlantSpan}
          onApplyCandidate={(cand, target) => {
            const act: Record<string, boolean> = {};
            cand.mechList.forEach(m => { act[m] = true; });
            psg.applyActuatedState(act);
            setHighlightedFret(cand.fret);
            setActiveGripOverride(cand);
            setPsg(psg.getCopy());
            soundEngine.strumGrip(cand.notesData || psg.getNotesAt(cand.fret), cand.strings);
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

        {/* Unified Workstation Surface (Top-to-Bottom Mental Workflow: Step 1 Target Harmony -> Step 2 Neck & Pedals -> Step 3 Active Tool) */}
        <div className="space-y-2.5">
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
                    psg.applyActuatedState(act);
                    setHighlightedFret(step.fret);
                    setActiveGripOverride(step);
                    soundEngine.strumGrip(step.notesData || psg.getNotesAt(step.fret), step.strings);
                    triggerAudioVisualPulse(700);
                    setPsg(psg.getCopy());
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
                psg.applyActuatedState(act);
                setHighlightedFret(step.fret);
                setActiveGripOverride(step);
                soundEngine.strumGrip(step.notesData || psg.getNotesAt(step.fret), step.strings);
                triggerAudioVisualPulse(700);
                setPsg(psg.getCopy());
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
            onFretClick={f => {
              if (activeMode === 'quiz') {
                quizInteractionRef.current?.onFretClick?.(f);
                return;
              }
              if (activeMode === 'progression') {
                if (progPlaying) setProgPlaying(false);
                const currentSlot = progressionSlots[safeProgSlotIdx];
                const currentGrip = activeGripOverride || computedProgressionPath[safeProgSlotIdx];
                if (currentSlot && currentGrip) {
                  const prevSlot = progressionSlots[safeProgSlotIdx - 1] || null;
                  const nextSlotAdj = progressionSlots[safeProgSlotIdx + 1] || null;
                  const rawGrip = slideProgressionGripToFret({
                    currentGrip,
                    slot: currentSlot,
                    targetFret: f,
                    psg,
                    keyRoot: rootNote,
                    prevSlot,
                    nextSlot: nextSlotAdj
                  });
                  const synced = syncSlotChordFromAlteredGrip({
                    grip: rawGrip,
                    currentSlot,
                    psg,
                    keyRoot: rootNote,
                    prevSlot,
                    nextSlot: nextSlotAdj
                  });
                  setProgressionSlots(prev => {
                    const next = [...prev];
                    if (next[safeProgSlotIdx]) {
                      next[safeProgSlotIdx] = synced.nextSlot;
                    }
                    return next;
                  });
                  setHighlightedFret(f);
                  setActiveGripOverride(synced.nextGrip);
                  handleStrumActive(f, synced.nextGrip);
                  return;
                }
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
                    curr.chordLabel = matches[0].chordName;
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
                try {
                  localStorage.setItem(STORAGE_KEY_TAB, JSON.stringify(nextTabState));
                } catch (e) {}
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
            isAudioPlayingPulse={isAudioPlayingPulse}
            liveAudioText={liveAudioText}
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
              setIsSlimNeck(prev => {
                const next = !prev;
                try {
                  localStorage.setItem(STORAGE_KEY_SLIM_NECK, next ? '1' : '0');
                } catch (e) {}
                return next;
              });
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
              psg.applyActuatedState(act);
              setHighlightedFret(validGrip.fret);
              setHighlightedPocketFrets([]);
              setActiveGripOverride(validGrip);
              soundEngine.strumGrip(validGrip.notesData || psg.getNotesAt(validGrip.fret), validGrip.strings);
              setPsg(psg.getCopy());
            }}
            onStampGripToTab={handleStampGripToTab}
            onStampScaleRunToTab={handleStampScaleRunToTab}
            onStampGripToChart={handleStampGripToChart}
            onSendGripToProgression={handleSendChordOrGripToProgression}
            onPlayHarmonizedPathway={handlePlayHarmonizedPathway}
          />

          {/* Horizontal Mechanical Pedal & Knee Lever Bay (or Lap Steel Bar, Slants & Pulls Bay) */}
          {activeMode !== 'tabwriter' &&
            (!isMobileMode || !pedalDockVisible || (activeMode === 'quiz' && Boolean(quizNeckState.quizInteractivePrompt))) && (
              <PedalKneeLeverBay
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

          {/* Active Mode Workbench */}
          <div>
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
                    psg.applyActuatedState(act);
                    setHighlightedFret(validGrip.fret);
                    setHighlightedPocketFrets([]);
                    setActiveGripOverride(validGrip);
                    soundEngine.strumGrip(validGrip.notesData || psg.getNotesAt(validGrip.fret), validGrip.strings);
                    setPsg(psg.getCopy());
                  }}
                  onSelectScalePocket={(fret, validFrets, mechList, scaleObj) => {
                    const act: Record<string, boolean> = {};
                    mechList.forEach(m => { act[m] = true; });
                    psg.applyActuatedState(act);
                    setHighlightedFret(fret);
                    setHighlightedPocketFrets(validFrets);
                    setActiveGripOverride(null);
                    setPsg(psg.getCopy());

                    const scaleNotes: any[] = [];
                    const seenMidi = new Set<number>();
                    validFrets.forEach(f => {
                      psg.getNotesAt(f).forEach(d => {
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
              ) : activeMode === 'gripanalyzer' ? (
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
                />
              ) : activeMode === 'progression' ? (
                <SequencerView
                  psg={psg}
                  rootKey={rootNote}
                  slots={progressionSlots}
                  onSlotsChange={setProgressionSlots}
                  anchorZone={progAnchorZone}
                  onAnchorZoneChange={setProgAnchorZone}
                  grabFilter={progGrabFilter}
                  onGrabFilterChange={setProgGrabFilter}
                  exportTies={progExportTies}
                  onExportTiesChange={setProgExportTies}
                  bpm={progBpm}
                  onBpmChange={setProgBpm}
                  loop={progLoop}
                  onLoopChange={setProgLoop}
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
                    const nextSteps: TabStep[] = [];
                    path.forEach((entry, idx) => {
                      const notesMap: Record<number, any> = {};
                      (entry.strings || []).forEach((role, sIdx) => {
                        if (!role) return;
                        const fretForStr = (entry.stringFrets && entry.stringFrets[sIdx] !== null)
                          ? entry.stringFrets[sIdx]!
                          : entry.fret;
                        const mechs = (entry.mechList || []).filter(m => psg.pedals[m]?.[sIdx]);
                        const d = entry.notesData?.[sIdx] || psg.getNoteAt(sIdx, fretForStr);
                        notesMap[sIdx] = {
                          fret: fretForStr,
                          mechs,
                          art: 'pluck',
                          tie: false,
                          midi: d?.note?.num || 60
                        };
                      });
                      nextSteps.push({
                        type: 'note',
                        duration: 'q',
                        chordLabel: entry.chord?.name || `Step ${idx + 1}`,
                        notes: notesMap
                      });
                    });
                    const formatted = tabWriterState.autoBar
                      ? applyAutoBarlines(nextSteps, nextSteps.length - 1, tabWriterState.timeSig, true, Boolean(tabWriterState.rhythmEnabled))
                      : { steps: nextSteps, cursorIdx: nextSteps.length - 1 };
                    const nextState = {
                      ...tabWriterState,
                      steps: formatted.steps,
                      cursorIdx: 0
                    };
                    setTabWriterState(nextState);
                    try {
                      localStorage.setItem(STORAGE_KEY_TAB, JSON.stringify(nextState));
                    } catch (e) {}
                    setActiveMode('tabwriter');
                    showToast('Exported voice-led progression to Tab Writer!');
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
                    psg.applyActuatedState(act);
                    setHighlightedFret(g.fret);
                    setActiveGripOverride(g);
                    soundEngine.strumGrip(g.notesData || psg.getNotesAt(g.fret), g.strings);
                    setPsg(psg.getCopy());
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
                    handleStampGripToTab(g);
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
                    try {
                      localStorage.setItem(STORAGE_KEY_TAB, JSON.stringify(nextTab));
                    } catch (e) {}
                    setActiveMode('tabwriter');
                    showToast('Exported Nashville Chart to Tab Writer!');
                  }}
                  onSendToProgressionLab={(slots, keyRoot, bpm) => {
                    setProgressionSlots(slots);
                    setRootNote(keyRoot);
                    setProgBpm(bpm);
                    setActiveMode('progression');
                    showToast('Sent Nashville Chart to Progression Lab!');
                  }}
                  onSelectGripOnNeck={g => {
                    const act: Record<string, boolean> = {};
                    (g.mechList || []).forEach(m => {
                      act[m] = true;
                    });
                    const currentActKeys = Object.keys(psg.actuated)
                      .filter(k => psg.actuated[k])
                      .sort()
                      .join(',');
                    const nextActKeys = (g.mechList || [])
                      .slice()
                      .sort()
                      .join(',');
                    setHighlightedFret(g.fret);
                    setActiveGripOverride(g);
                    if (currentActKeys !== nextActKeys) {
                      psg.applyActuatedState(act);
                      setPsg(psg.getCopy());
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
                    try {
                      localStorage.setItem(STORAGE_KEY_TAB, JSON.stringify(next));
                    } catch (e) {}
                  }}
                  isPlaying={isTabPlaying}
                  onTogglePlay={() => {
                    soundEngine.init();
                    setIsTabPlaying(!isTabPlaying);
                  }}
                  playbackSpeed={tabPlaybackSpeed}
                  onPlaybackSpeedChange={setTabPlaybackSpeed}
                  isSheetView={isFretboardCollapsed && consoleLayoutMode === 'compact'}
                  onToggleSheetView={() => {
                    const nextSheet = !(isFretboardCollapsed && consoleLayoutMode === 'compact');
                    setIsFretboardCollapsed(nextSheet);
                    setConsoleLayoutMode(nextSheet ? 'compact' : 'three_bay');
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
                />
              ) : null}
            </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-[1560px] mx-auto px-3 sm:px-6 mt-10 pt-6 pb-6 border-t border-slate-800/80 text-center text-xs text-slate-400">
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
              onClick={() => (window as any).openChangelogModal?.()}
              data-tip={`${PG_VERSION_MANIFEST.releaseTitle} (${PG_VERSION_MANIFEST.updatedAt}) — Click for What's New`}
              title={`${PG_VERSION_MANIFEST.releaseTitle} (${PG_VERSION_MANIFEST.updatedAt}) — Click for What's New`}
              className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-amber-500/40 font-mono font-bold text-amber-300 text-[11px] transition-colors cursor-pointer"
            >
              v{PG_VERSION_MANIFEST.version}
            </button>
            <span className="text-slate-600">•</span>
            <span>© 2026 Mick Holdsworth. All rights reserved.</span>
            <span className="text-slate-600">•</span>
            <button
              type="button"
              onClick={() => setIsTermsOpen(true)}
              title="View Pedalgogue Terms of Use & Proprietary Notice"
              className="text-amber-400 underline font-semibold cursor-pointer"
            >
              Terms of Use
            </button>
          </div>
          <a
            href="https://buymeacoffee.com/mickholdsworth"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-lg transition-transform hover:-translate-y-0.5"
            aria-label="Support the project on Buy Me a Coffee"
          >
            <img
              src="https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png"
              alt="Buy Me A Coffee"
              style={{ height: '40px', width: 'auto', borderRadius: '8px' }}
            />
          </a>
        </div>
      </footer>

      {/* Mobile Pedal Dock */}
      {pedalDockVisible && (
        <MobilePedalDock
          currentNeck={currentNeck}
          onNeckChange={setCurrentNeck}
          psg={psg}
          highlightedFret={highlightedFret}
          onFretNudge={delta => {
            const next = Math.max(0, Math.min(24, highlightedFret + delta));
            if (activeMode === 'progression') {
              if (progPlaying) setProgPlaying(false);
              const currentSlot = progressionSlots[safeProgSlotIdx];
              const currentGrip = activeGripOverride || computedProgressionPath[safeProgSlotIdx];
              if (currentSlot && currentGrip) {
                const prevSlot = progressionSlots[safeProgSlotIdx - 1] || null;
                const nextSlotAdj = progressionSlots[safeProgSlotIdx + 1] || null;
                const rawGrip = slideProgressionGripToFret({
                  currentGrip,
                  slot: currentSlot,
                  targetFret: next,
                  psg,
                  keyRoot: rootNote,
                  prevSlot,
                  nextSlot: nextSlotAdj
                });
                const synced = syncSlotChordFromAlteredGrip({
                  grip: rawGrip,
                  currentSlot,
                  psg,
                  keyRoot: rootNote,
                  prevSlot,
                  nextSlot: nextSlotAdj
                });
                setProgressionSlots(prev => {
                  const arr = [...prev];
                  if (arr[safeProgSlotIdx]) {
                    arr[safeProgSlotIdx] = synced.nextSlot;
                  }
                  return arr;
                });
                setHighlightedFret(next);
                setActiveGripOverride(synced.nextGrip);
                handleStrumActive(next, synced.nextGrip);
                return;
              }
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
          onClose={() => setPedalDockVisible(false)}
        />
      )}

      {/* Modals */}
      <CopedentStudioModal
        isOpen={isCopedentStudioOpen}
        onClose={() => setIsCopedentStudioOpen(false)}
        neck={currentNeck}
        copedentData={copedentMap[currentNeck]}
        copedentMap={copedentMap}
        onSaveCopedent={(n, d) => {
          setCopedentMap(prev => ({ ...prev, [n]: d }));
          setSelectedPresetKeys(prev => ({ ...prev, [n]: 'custom' }));
          try {
            const key =
              n === 'c6'
                ? STORAGE_KEY_C6
                : n === 'u12'
                ? STORAGE_KEY_U12
                : n === 'lap'
                ? STORAGE_KEY_LAP
                : STORAGE_KEY_E9;
            localStorage.setItem(key, JSON.stringify(d));
          } catch (e) {}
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
          try {
            const key =
              n === 'c6'
                ? STORAGE_KEY_C6
                : n === 'u12'
                ? STORAGE_KEY_U12
                : n === 'lap'
                ? STORAGE_KEY_LAP
                : STORAGE_KEY_E9;
            localStorage.removeItem(key);
          } catch (e) {}
        }}
      />

      <PrintSheetModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        neck={currentNeck}
        psg={psg}
        tabState={tabWriterState}
      />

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

      <TermsModal
        isOpen={isTermsOpen}
        onClose={() => setIsTermsOpen(false)}
      />

      <StudioCommandModal
        isOpen={isCommandModalOpen}
        onClose={() => setIsCommandModalOpen(false)}
        currentNeck={currentNeck}
        activeMode={activeMode}
        densityMode={densityMode}
        consoleLayoutMode={consoleLayoutMode}
        isFretboardCollapsed={isFretboardCollapsed}
        showPipelineBar={showPipelineBar}
        pedalDockVisible={pedalDockVisible}
        showQuickStartBanner={showTutorialBanner}
        onSelectGoal={handleSelectQuickStartGoal}
        onExecuteCommand={handleExecuteStudioCommand}
        onChangeDensityMode={d => handleToggleDensityMode(d)}
        onChangeConsoleLayoutMode={setConsoleLayoutMode}
        onToggleFretboardCollapsed={() => setIsFretboardCollapsed(prev => !prev)}
        onTogglePipelineBar={() => setShowPipelineBar(prev => !prev)}
        onTogglePedalDock={() => setPedalDockVisible(prev => !prev)}
        onToggleQuickStartBanner={() => {
          setIsCommandModalOpen(false);
          setTourStep(0);
          setShowTutorialBanner(true);
        }}
      />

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
          if (Array.isArray(payload.mechs)) {
            const act: Record<string, boolean> = {};
            payload.mechs.forEach(m => {
              act[m] = true;
            });
            psg.applyActuatedState(act);
            setPsg(psg.getCopy());
          }
          if (payload.strum) {
            setTimeout(() => {
              handleStrumActive(targetFret, null);
            }, 60);
          }
          if (payload.toastText) {
            showToast(payload.toastText);
          }
        }}
      />

      <StudioContextMenu
        activeTab={activeMode}
        highlightedFret={highlightedFret}
        actuated={psg.actuated}
        keyRoot={rootNote}
        onExecuteAction={(actionId, target, extra) => {
          soundEngine.init();

          // Fix #1: Deterministic Fretboard Cell Pluck (Never undefined)
          if (actionId === 'pluck_cell') {
            const sIdx = typeof target.stringIdx === 'number' ? target.stringIdx : 0;
            const fIdx = typeof target.fret === 'number' ? target.fret : highlightedFret;
            const cellD = psg.getNoteAt(sIdx, fIdx);
            const noteObj = cellD?.note || (target.midi ? new Note(target.midi) : new Note(60));
            const resolvedNoteName =
              target.noteName && target.noteName !== 'undefined'
                ? target.noteName
                : noteObj.getNameWithOctave();
            soundEngine.playNote(noteObj, {
              startNote: cellD?.openFretNote,
              stringIdx: sIdx,
              fret: fIdx,
              duration: 0.9
            });
            showStudioToast(`Plucked S${sIdx + 1} @ Fret ${fIdx} (${resolvedNoteName})`, {
              icon: '🔊',
              durationMs: 1800
            });
            return;
          }

          if (
            actionId === 'audition' ||
            actionId === 'strum_grip' ||
            actionId === 'strum_fret' ||
            actionId === 'strum_degree_chord' ||
            actionId === 'play_scale_preview'
          ) {
            if (target.grip && Array.isArray(target.grip.strings)) {
              soundEngine.strumGrip(
                target.grip.notesData || psg.getNotesAt(target.grip.fret ?? highlightedFret),
                target.grip.strings
              );
            } else {
              handleStrumActive(target.fret ?? highlightedFret, null);
            }
            return;
          }

          if (actionId === 'arpeggiate_grip') {
            const fIdx = target.grip?.fret ?? target.fret ?? highlightedFret;
            const notesData = target.grip?.notesData || psg.getNotesAt(fIdx);
            const activeIndices: number[] = Array.isArray(target.grip?.strings)
              ? target.grip!.strings
                  .map((r, idx) => (r ? idx : -1))
                  .filter(idx => idx >= 0)
              : [5, 4, 3, 2].filter(idx => idx < notesData.length);
            activeIndices.forEach((sIdx, idx) => {
              const cellD = notesData[sIdx];
              if (cellD?.note) {
                soundEngine.playNote(cellD.note, {
                  startNote: cellD.openFretNote,
                  stringIdx: sIdx,
                  fret: fIdx,
                  delay: idx * 0.11,
                  duration: 0.75
                });
              }
            });
            showStudioToast('Arpeggiated active voicing', { icon: '🎶', durationMs: 1800 });
            return;
          }

          // Fretboard Cell & Fret Header Actions
          if (actionId === 'snap_bar_to_fret' || actionId === 'set_bar_fret') {
            const targetF = typeof target.fret === 'number' ? target.fret : highlightedFret;
            setHighlightedFret(targetF);
            setActiveGripOverride(null);
            setIsFretboardCollapsed(false);
            handleStrumActive(targetF, null);
            showStudioToast(`Bar positioned at Fret ${targetF}`, { icon: '🎯', durationMs: 1800 });
            return;
          }

          if (actionId === 'release_all_pedals_at_fret') {
            const targetF = typeof target.fret === 'number' ? target.fret : highlightedFret;
            handleReleaseAllMechs();
            setHighlightedFret(targetF);
            setActiveGripOverride(null);
            handleStrumActive(targetF, null);
            showStudioToast(`Snapped Bar to Fret ${targetF} (Open)`, { icon: '🔓', durationMs: 1800 });
            return;
          }

          if (actionId === 'toggle_string_mute') {
            const sIdx = typeof target.stringIdx === 'number' ? target.stringIdx : 0;
            setMutedStringsMap(prev => {
              const cur = new Set(prev[currentNeck]);
              if (cur.has(sIdx)) cur.delete(sIdx);
              else cur.add(sIdx);
              return { ...prev, [currentNeck]: cur };
            });
            showStudioToast(`Toggled Mute on String S${sIdx + 1}`, { icon: '🔇', durationMs: 1800 });
            return;
          }

          if (actionId === 'unmute_all_strings') {
            setMutedStringsMap(prev => ({ ...prev, [currentNeck]: new Set() }));
            showStudioToast('Unmuted All Strings', { icon: '🔊', durationMs: 1800 });
            return;
          }

          if (actionId === 'toggle_cell_in_grip' || actionId === 'toggle_grip_pin') {
            if (typeof target.stringIdx === 'number' && typeof target.fret === 'number') {
              setSelectedGripStrings(prev => {
                const next = { ...prev };
                if (next[target.stringIdx!] === target.fret) {
                  delete next[target.stringIdx!];
                } else {
                  next[target.stringIdx!] = target.fret!;
                }
                return next;
              });
              showStudioToast(
                `Toggled S${target.stringIdx + 1} @ Fret ${target.fret} in Grip selection`,
                { icon: '🔒', durationMs: 1800 }
              );
            }
            return;
          }

          if (actionId === 'set_note_as_key_root' || actionId === 'set_root_note') {
            const raw = (
              extra?.pitchClass ||
              target.pitchClass ||
              target.chordRoot ||
              target.noteName ||
              'C'
            )
              .replace(/[0-9]/g, '')
              .trim();
            const cleanRoot = normalizeSmartKeyRoot(raw || 'C');
            setRootNote(cleanRoot);
            setActiveGripOverride(null);
            showStudioToast(`Set Tonic / Key Root to ${cleanRoot}`, { icon: '🎸', durationMs: 1800 });
            return;
          }

          if (actionId === 'set_note_as_implied_bass') {
            const raw = (extra?.pitchClass || target.pitchClass || target.noteName || 'C')
              .replace(/[0-9]/g, '')
              .trim();
            const cleanRoot = normalizeSmartKeyRoot(raw || 'C');
            (window as any).pgGripLabActions?.setImpliedBassNote?.(cleanRoot);
            setActiveMode('gripanalyzer');
            showStudioToast(`Set ${cleanRoot} as Implied Bass in Grip Lab`, {
              icon: '🔊',
              durationMs: 2000
            });
            return;
          }

          if (actionId === 'find_chords_with_note') {
            const cleanRoot = normalizeSmartKeyRoot(
              (extra?.pitchClass || target.pitchClass || target.noteName || rootNote).replace(/[0-9]/g, '')
            );
            if (typeof extra?.fret === 'number') setHighlightedFret(extra.fret);
            setRootNote(cleanRoot);
            setActiveMode('chord');
            showStudioToast(`Searching Chords containing ${cleanRoot} @ Fret ${extra?.fret ?? highlightedFret}`, {
              icon: '🔍',
              durationMs: 2000
            });
            return;
          }

          if (actionId === 'highlight_scale_from_note') {
            const cleanRoot = normalizeSmartKeyRoot(
              (extra?.pitchClass || target.pitchClass || target.noteName || rootNote).replace(/[0-9]/g, '')
            );
            setRootNote(cleanRoot);
            setScaleType('major');
            setActiveMode('scale');
            showStudioToast(`Highlighted ${cleanRoot} Major Scale across Neck`, {
              icon: '🎼',
              durationMs: 2000
            });
            return;
          }

          if (
            actionId === 'send_neck_to_grip_lab' ||
            actionId === 'open_grip_in_grip_lab' ||
            actionId === 'send_mech_voicing_to_grip_lab' ||
            actionId === 'send_to_grip_lab'
          ) {
            const candidate =
              target.grip && Array.isArray(target.grip.strings) && target.grip.strings.some(Boolean)
                ? target.grip
                : getCurrentHighlightedFretboardGrip();
            setSelectedGripStrings(extractGripStringsMapFromCandidate(candidate));
            setActiveMode('gripanalyzer');
            showStudioToast(`Opened ${target.chordName || 'voicing'} in Grip Lab`, {
              icon: '🧪',
              durationMs: 2000
            });
            return;
          }

          if (actionId === 'stamp_neck_to_progression') {
            const candidate = getCurrentHighlightedFretboardGrip();
            handleSendChordOrGripToProgression(candidate, target.chordName, false);
            return;
          }

          if (actionId === 'stamp_cell_to_tab_beat') {
            const sIdx = typeof target.stringIdx === 'number' ? target.stringIdx : 3;
            const fIdx = typeof target.fret === 'number' ? target.fret : highlightedFret;
            const cellD = psg.getNoteAt(sIdx, fIdx);
            const activeMechs = Object.keys(psg.actuated || {}).filter(
              m => psg.actuated[m] && psg.pedals[m]?.[sIdx]
            );
            setTabState(prev => {
              const nextSteps = [...prev.steps];
              const curIdx = Math.min(prev.cursorIdx, Math.max(0, nextSteps.length - 1));
              const curStep = nextSteps[curIdx] || { type: 'note', duration: 'q', notes: {} };
              nextSteps[curIdx] = {
                ...curStep,
                type: 'note',
                notes: {
                  ...(curStep.notes || {}),
                  [sIdx]: {
                    fret: fIdx,
                    mechs: activeMechs,
                    art: 'pluck',
                    tie: false,
                    midi: cellD?.note?.num || 60
                  }
                }
              };
              return { ...prev, steps: nextSteps };
            });
            showStudioToast(`Stamped S${sIdx + 1}:F${fIdx} to Active Tab Beat`, {
              icon: '✍️',
              durationMs: 2000,
              actionLabel: 'Open Tab Writer ➔',
              onAction: () => setActiveMode('tab')
            });
            return;
          }

          if (actionId === 'stamp_fret_grip_to_tab' || actionId === 'stamp_grip_to_tab' || actionId === 'stamp_to_tab') {
            const candidate =
              target.grip && Array.isArray(target.grip.strings) && target.grip.strings.some(Boolean)
                ? target.grip
                : getCurrentHighlightedFretboardGrip();
            handleStampGripToTab(candidate);
            return;
          }

          if (actionId === 'stamp_grip_to_chart' || actionId === 'stamp_to_chart') {
            const candidate =
              target.grip && Array.isArray(target.grip.strings) && target.grip.strings.some(Boolean)
                ? target.grip
                : getActiveContextualSelectionCandidate();
            handleStampGripToChart(candidate, target.chordName);
            return;
          }

          // Fix #2: Correct argument order for handleSendChordOrGripToProgression(grip, label, switchToProgression)
          if (actionId === 'add_to_progression') {
            const candidate =
              target.grip && Array.isArray(target.grip.strings) && target.grip.strings.some(Boolean)
                ? target.grip
                : getActiveContextualSelectionCandidate();
            handleSendChordOrGripToProgression(candidate, target.chordName, false);
            return;
          }

          if (actionId === 'find_grips_in_chords') {
            if (target.chordRoot) {
              setRootNote(normalizeSmartKeyRoot(target.chordRoot));
            } else if (target.chordName) {
              const m = target.chordName.match(/^([A-G][#b]?)/);
              if (m) setRootNote(normalizeSmartKeyRoot(m[1]));
            }
            if (target.chordQuality) {
              setChordType(target.chordQuality);
            }
            handleTransportToChords(
              target.grip && Array.isArray(target.grip.strings) ? target.grip : undefined
            );
            return;
          }

          // Pedal & Knee Lever Actions (Fix #3)
          if (actionId === 'toggle_mech' && target.mechId) {
            handlePedalToggle(target.mechId);
            return;
          }
          if (actionId === 'solo_mech' && target.mechId) {
            psg.applyActuatedState({ [target.mechId]: true });
            setPsg(psg.getCopy());
            handleStrumActive(highlightedFret, null);
            showStudioToast(`Soloed ${target.mechId}`, { icon: '🎯', durationMs: 1800 });
            return;
          }
          if (actionId === 'release_all_mechs') {
            handleReleaseAllMechs();
            showStudioToast('Released all pedals & knee levers (Open Neck)', {
              icon: '🔓',
              durationMs: 1800
            });
            return;
          }
          if (actionId === 'open_copedent_for_mech' || actionId === 'open_copedent_modal') {
            setIsCopedentStudioOpen(true);
            return;
          }
          if (actionId === 'filter_chords_by_mech') {
            setActiveMode('chord');
            showStudioToast(`Filtering Chords using ${target.mechId || 'selected pull'}`, {
              icon: '🔍',
              durationMs: 2000
            });
            return;
          }
          if (actionId === 'launch_trainer_for_mech' || actionId === 'practice_chord_in_trainer') {
            setActiveMode('quiz');
            setTimeout(() => {
              (window as any).pgTrainerActions?.startModuleQuiz?.(
                actionId === 'launch_trainer_for_mech' ? 'copedent-mech' : 'grip-chord-id',
                'standard',
                10
              );
            }, 60);
            return;
          }

          // Scale Explorer Actions (Gap 2: 4B & 4C)
          if (actionId === 'play_scale_run') {
            if (target.scaleType) setScaleType(target.scaleType);
            handleStrumActive(highlightedFret, null);
            showStudioToast(`Playing ${rootNote} ${target.scaleLabel || 'Major'} Scale`, {
              icon: '▶',
              durationMs: 1800
            });
            return;
          }
          if (actionId === 'set_scale_pocket_mode') {
            const m = String(extra?.mode || '');
            if (m.includes('Pocket')) setScaleView('pockets');
            else if (m.includes('Pedals')) setScaleView('harmonized');
            else setScaleView('map');
            setActiveMode('scale');
            showStudioToast(`Scale View set to ${m}`, { icon: '🎼', durationMs: 1800 });
            return;
          }
          if (actionId === 'lock_scale_overlay') {
            if (target.scaleType) setScaleType(target.scaleType);
            setIsFretboardCollapsed(false);
            showStudioToast(`Locked ${rootNote} ${target.scaleLabel || 'Scale'} on Fingerboard`, {
              icon: '🎯',
              durationMs: 1800
            });
            return;
          }
          if (actionId === 'switch_relative_scale') {
            setScaleType(prev => (prev === 'natural_minor' ? 'major' : 'natural_minor'));
            showStudioToast('Switched to Relative Major / Minor Scale', {
              icon: '🔀',
              durationMs: 1800
            });
            return;
          }
          if (actionId === 'compare_parallel_mode') {
            setScaleType(prev => (prev === 'major' ? 'natural_minor' : 'major'));
            showStudioToast(`Toggled Parallel Mode (${rootNote} Major ↔ Minor)`, {
              icon: '🎹',
              durationMs: 1800
            });
            return;
          }
          if (actionId === 'view_diatonic_chords_for_scale') {
            setActiveMode('scale');
            setScaleView('harmonized');
            showStudioToast(`Showing Diatonic Chord Family for ${rootNote}`, {
              icon: '🎸',
              durationMs: 1800
            });
            return;
          }
          if (actionId === 'send_scale_run_to_tab') {
            const candidate = getCurrentHighlightedFretboardGrip();
            handleStampGripToTab(candidate);
            return;
          }
          if (
            actionId === 'highlight_degree_chord_tones' ||
            actionId === 'find_closest_degree_grip' ||
            actionId === 'preview_pedal_pivot_to_degree'
          ) {
            if (target.chordRoot) setRootNote(normalizeSmartKeyRoot(target.chordRoot));
            if (target.chordQuality) setChordType(target.chordQuality);
            handleStrumActive(target.fret ?? highlightedFret, null);
            showStudioToast(`Highlighted ${target.chordName || 'Degree'} on Fingerboard`, {
              icon: '🎯',
              durationMs: 1800
            });
            return;
          }

          // Grip Lab Actions (Gap 3: 5A, 5B, 5C)
          if (actionId === 'griplab_strum_active') {
            (window as any).pgGripLabActions?.strumActiveGrip?.();
            return;
          }
          if (actionId === 'griplab_arp_active') {
            (window as any).pgGripLabActions?.arpeggiateActiveGrip?.();
            return;
          }
          if (actionId === 'griplab_set_lens_filter') {
            showStudioToast(`Grip Lab Lens set to ${extra?.lens || 'Exact'}`, {
              icon: '🧪',
              durationMs: 1800
            });
            return;
          }
          if (actionId === 'griplab_cycle_inversion' || actionId === 'griplab_promote_card') {
            handleStrumActive(target.fret ?? highlightedFret, target.grip || null);
            showStudioToast(`Promoted ${target.chordName || 'Voicing'} in Grip Lab`, {
              icon: '⭐',
              durationMs: 1800
            });
            return;
          }
          if (actionId === 'griplab_clear_strings') {
            (window as any).pgGripLabActions?.clearSelectedStrings?.();
            setSelectedGripStrings({});
            showStudioToast('Cleared Picked Strings in Grip Lab', { icon: '🧹', durationMs: 1800 });
            return;
          }
          if (actionId === 'griplab_lock_strings' || actionId === 'griplab_highlight_guide_tones') {
            handleStrumActive(target.fret ?? highlightedFret, target.grip || null);
            showStudioToast('Locked Guide Tones on Fingerboard', { icon: '🔒', durationMs: 1800 });
            return;
          }
          if (actionId === 'griplab_audition_with_bass') {
            const bRoot = extra?.root || target.chordRoot || rootNote;
            (window as any).pgGripLabActions?.setImpliedBassNote?.(bRoot);
            (window as any).pgGripLabActions?.strumActiveGrip?.();
            showStudioToast(`Auditioning with Implied Bass (${bRoot}1)`, {
              icon: '🔊',
              durationMs: 1800
            });
            return;
          }
          if (actionId === 'griplab_set_implied_bass') {
            const note = extra?.note || 'Off';
            if (note === 'Off') {
              (window as any).pgGripLabActions?.disableImpliedBass?.();
              showStudioToast('Disabled Implied Bass', { icon: '❌', durationMs: 1800 });
            } else {
              (window as any).pgGripLabActions?.setImpliedBassNote?.(note);
              showStudioToast(`Implied Bass set to ${note}`, { icon: '🎸', durationMs: 1800 });
            }
            return;
          }
          if (actionId === 'griplab_snap_bass_lowest' || actionId === 'griplab_cycle_slash_bass') {
            (window as any).pgGripLabActions?.setImpliedBassNote?.(rootNote);
            showStudioToast(`Snapped Implied Bass to ${rootNote}`, { icon: '🎯', durationMs: 1800 });
            return;
          }

          // Picking Drills Actions (Gap 1: 7A, 7B, 7C, 7D)
          if (actionId === 'picking_drill_start') {
            if (target.drillPatternId) {
              (window as any).pgPickingDrillsActions?.selectPattern?.(target.drillPatternId);
            }
            (window as any).pgPickingDrillsActions?.startDrill?.();
            showStudioToast(`Started Picking Drill (${target.drillTitle || 'Active Pattern'})`, {
              icon: '▶',
              durationMs: 1800
            });
            return;
          }
          if (actionId === 'picking_drill_stop') {
            (window as any).pgPickingDrillsActions?.stopDrill?.();
            showStudioToast('Stopped Picking Drill', { icon: '⏹', durationMs: 1600 });
            return;
          }
          if (actionId === 'picking_set_bpm') {
            const bpm = Number(extra?.bpm ?? 100);
            (window as any).pgPickingDrillsActions?.setBpm?.(bpm);
            showStudioToast(`Picking Drill Tempo set to ${bpm} BPM`, {
              icon: '⏱',
              durationMs: 1800
            });
            return;
          }
          if (actionId === 'picking_shift_strings') {
            const delta = Number(extra?.delta ?? 1);
            (window as any).pgPickingDrillsActions?.shiftStringGroup?.(delta);
            showStudioToast(
              `Shifted Picking String Group ${delta < 0 ? 'Up (Toward S1)' : 'Down (Toward S10)'}`,
              { icon: '🔄', durationMs: 1800 }
            );
            return;
          }
          if (actionId === 'picking_invert_direction') {
            (window as any).pgPickingDrillsActions?.invertDirection?.();
            showStudioToast('Inverted Picking Pattern Direction', { icon: '🔀', durationMs: 1800 });
            return;
          }
          if (actionId === 'picking_export_to_tab') {
            (window as any).pgPickingDrillsActions?.exportPatternToTab?.();
            showStudioToast('Exported 1-Bar Picking Pattern to Tab Writer', {
              icon: '✍️',
              durationMs: 2000
            });
            return;
          }
          if (actionId === 'picking_timer_toggle') {
            (window as any).pgPickingDrillsActions?.toggleTimer?.();
            return;
          }
          if (actionId === 'picking_timer_reset' || actionId === 'picking_reset_workout') {
            (window as any).pgPickingDrillsActions?.resetTimer?.();
            showStudioToast('Reset Practice Timer', { icon: '↺', durationMs: 1600 });
            return;
          }
          if (actionId === 'picking_set_timer') {
            (window as any).pgPickingDrillsActions?.setTimerMinutes?.(Number(extra?.sec ?? 180));
            return;
          }
          if (actionId === 'picking_next_step') {
            (window as any).pgPickingDrillsActions?.skipNextStep?.();
            return;
          }
          if (actionId === 'picking_set_finger') {
            showStudioToast(
              `Assigned Finger ${extra?.finger || 'T'} to Pluck Step #${extra?.stepNum ?? 1}`,
              { icon: '🖐', durationMs: 1600 }
            );
            return;
          }

          // Trainer Actions (Fix #4 & Gap 4: 8A, 8B)
          if (actionId === 'trainer_start_module') {
            setActiveMode('quiz');
            setTimeout(() => {
              (window as any).pgTrainerActions?.startModuleQuiz?.(
                extra?.moduleId || target.moduleId || 'grip-chord-id',
                extra?.format || 'standard',
                extra?.count || 10
              );
            }, 40);
            return;
          }
          if (actionId === 'trainer_set_difficulty') {
            (window as any).pgTrainerActions?.setDifficultyTier?.(extra?.tier || 'Easy');
            showStudioToast(`Trainer Difficulty set to ${extra?.tier || 'Easy'}`, {
              icon: '🎯',
              durationMs: 1800
            });
            return;
          }
          if (actionId === 'trainer_reset_module_stats') {
            (window as any).pgTrainerActions?.resetModuleStats?.(
              extra?.moduleId || target.moduleId || ''
            );
            showStudioToast(`Reset Proficiency Stats for ${extra?.moduleTitle || 'Module'}`, {
              icon: '🗑',
              durationMs: 1800
            });
            return;
          }
          if (actionId === 'trainer_strum_prompt') {
            (window as any).pgTrainerActions?.strumTargetPrompt?.();
            return;
          }
          if (actionId === 'trainer_hear_slow_arp') {
            (window as any).pgTrainerActions?.hearSlowArpeggio?.();
            showStudioToast('Playing Slow Arpeggio (Low → High)', {
              icon: '🎶',
              durationMs: 1800
            });
            return;
          }
          if (actionId === 'trainer_reveal_hint') {
            const hintMsg =
              (window as any).pgTrainerActions?.revealHint?.() ||
              `Hint: Target is near Fret ${highlightedFret}`;
            showStudioToast(hintMsg, { icon: '💡', durationMs: 2600 });
            return;
          }
          if (actionId === 'trainer_skip_question') {
            (window as any).pgTrainerActions?.skipQuestion?.();
            return;
          }

          // Chart Writer Actions (Fix #2 & Gap 5: 9A, 9B)
          if (actionId === 'chart_strum_bar') {
            const bNum = Number(extra?.barNumber ?? target.barNumber ?? 1);
            const g = (window as any).pgChartWriterActions?.strumBar?.(bNum);
            const cName = target.chordName || 'Chord';
            const fVal = g?.fret ?? target.fret ?? highlightedFret;
            const pLabel = g?.mechLabel || 'Open';
            showStudioToast(`Strummed Bar #${bNum}: ${cName} (Fret ${fVal} · ${pLabel})`, {
              icon: '🔊',
              durationMs: 1800
            });
            return;
          }
          if (actionId === 'chart_play_from_bar') {
            const bNum = Number(extra?.barNumber ?? target.barNumber ?? 1);
            (window as any).pgChartWriterActions?.playFromBar?.(bNum);
            return;
          }
          if (actionId === 'chart_set_bar_split') {
            const bNum = Number(extra?.barNumber ?? target.barNumber ?? 1);
            const modeLabel = String(extra?.modeLabel || '1 Chord');
            (window as any).pgChartWriterActions?.setBarSplitOrArticulation?.(bNum, modeLabel);
            showStudioToast(`Updated Bar #${bNum} (${modeLabel})`, {
              icon: '📄',
              durationMs: 1800
            });
            return;
          }
          if (actionId === 'chart_stamp_current_grip') {
            const bNum = Number(extra?.barNumber ?? target.barNumber ?? 1);
            const stamped = (window as any).pgChartWriterActions?.stampCurrentGripToBar?.(bNum);
            showStudioToast(
              `Stamped Fret ${stamped?.fret ?? highlightedFret} (${stamped?.mechLabel || 'Open'}) to Bar #${bNum}`,
              { icon: '🪄', durationMs: 1800 }
            );
            return;
          }
          if (actionId === 'chart_cycle_closest_grip') {
            const bNum = Number(extra?.barNumber ?? target.barNumber ?? 1);
            const nextG = (window as any).pgChartWriterActions?.cycleClosestGripForBar?.(bNum);
            showStudioToast(
              `Cycled Bar #${bNum} Grip → Fret ${nextG?.fret ?? highlightedFret} (${nextG?.mechLabel || 'Open'})`,
              { icon: '🔄', durationMs: 1800 }
            );
            return;
          }
          if (actionId === 'chart_suggest_turnaround') {
            const bNum = Number(extra?.barNumber ?? target.barNumber ?? 1);
            (window as any).pgChartWriterActions?.suggestTurnaroundIntoNextBar?.(bNum);
            showStudioToast(`Stamped V7 Turnaround Cadence into Bar #${bNum + 1}`, {
              icon: '🔮',
              durationMs: 2000
            });
            return;
          }
          if (actionId === 'chart_insert_bar_before') {
            const bNum = Number(extra?.barNumber ?? target.barNumber ?? 1);
            (window as any).pgChartWriterActions?.insertEmptyBarBefore?.(bNum);
            showStudioToast(`Inserted Empty Bar before Bar #${bNum}`, {
              icon: '➕',
              durationMs: 1800
            });
            return;
          }
          if (actionId === 'chart_duplicate_bar') {
            const bNum = Number(extra?.barNumber ?? target.barNumber ?? 1);
            (window as any).pgChartWriterActions?.duplicateBar?.(bNum);
            showStudioToast(`Duplicated Bar #${bNum}`, { icon: '📋', durationMs: 1800 });
            return;
          }
          if (actionId === 'chart_delete_bar') {
            const bNum = Number(extra?.barNumber ?? target.barNumber ?? 1);
            (window as any).pgChartWriterActions?.deleteBar?.(bNum);
            showStudioToast(`Deleted Bar #${bNum}`, { icon: '🗑', durationMs: 1800 });
            return;
          }
          if (actionId === 'chart_play_section') {
            (window as any).pgChartWriterActions?.playSection?.(Number(extra?.sectionIdx ?? 0));
            return;
          }
          if (actionId === 'chart_rename_section') {
            (window as any).pgChartWriterActions?.renameSection?.(
              Number(extra?.sectionIdx ?? 0),
              String(extra?.badge || 'V')
            );
            showStudioToast(`Renamed Section to ${extra?.badge || 'Verse'}`, {
              icon: '🏷',
              durationMs: 1800
            });
            return;
          }
          if (actionId === 'chart_insert_row_below') {
            (window as any).pgChartWriterActions?.insert4BarRowBelow?.(
              Number(extra?.sectionIdx ?? 0)
            );
            showStudioToast('Inserted 4-Bar Phrase Row Below', { icon: '➕', durationMs: 1800 });
            return;
          }
          if (actionId === 'chart_duplicate_section') {
            (window as any).pgChartWriterActions?.duplicateSectionRow?.(
              Number(extra?.sectionIdx ?? 0)
            );
            showStudioToast('Duplicated Section Row', { icon: '📋', durationMs: 1800 });
            return;
          }
          if (actionId === 'chart_autostamp_section_grips') {
            (window as any).pgChartWriterActions?.autoStampGripsForSection?.(
              Number(extra?.sectionIdx ?? 0)
            );
            showStudioToast('Auto-Stamped Voice-Led Steel Grips Across Section', {
              icon: '🪄',
              durationMs: 2000
            });
            return;
          }
          if (actionId === 'chart_delete_section_row') {
            (window as any).pgChartWriterActions?.deleteSectionRow?.(
              Number(extra?.sectionIdx ?? 0)
            );
            showStudioToast('Deleted Chart Section Row', { icon: '🗑', durationMs: 1800 });
            return;
          }
          if (actionId === 'chart_export_section_to_prog') {
            (window as any).pgChartWriterActions?.exportSectionToProgressionLab?.(
              Number(extra?.sectionIdx ?? 0)
            );
            return;
          }
          if (actionId === 'chart_export_section_to_tab') {
            (window as any).pgChartWriterActions?.exportSectionToTabWriter?.(
              Number(extra?.sectionIdx ?? 0)
            );
            return;
          }

          // Tab Writer Actions (Fix #5 & Gap 6: 10A, 10B, 10C, 10D)
          if (actionId === 'tab_play_beat') {
            (window as any).pgTabWriterActions?.playBeat?.(Number(extra?.stepIdx ?? target.stepIndex ?? 0));
            return;
          }
          if (actionId === 'tab_play_from_beat') {
            (window as any).pgTabWriterActions?.playFromBeat?.(
              Number(extra?.stepIdx ?? target.stepIndex ?? 0)
            );
            return;
          }
          if (actionId === 'tab_set_cell_articulation') {
            (window as any).pgTabWriterActions?.setCellArticulation?.(
              Number(extra?.stepIdx ?? target.stepIndex ?? 0),
              Number(extra?.stringIdx ?? target.stringIdx ?? 3),
              String(extra?.artLabel || 'Pluck')
            );
            showStudioToast(`Set Articulation: ${extra?.artLabel || 'Pluck'}`, {
              icon: '✍️',
              durationMs: 1600
            });
            return;
          }
          if (actionId === 'tab_set_cell_pull') {
            (window as any).pgTabWriterActions?.setCellPull?.(
              Number(extra?.stepIdx ?? target.stepIndex ?? 0),
              Number(extra?.stringIdx ?? target.stringIdx ?? 3),
              String(extra?.pullLabel || 'Open')
            );
            showStudioToast(
              `Toggled ${extra?.pullLabel || 'Open'} on S${Number(extra?.stringIdx ?? 3) + 1}`,
              { icon: '⚡', durationMs: 1600 }
            );
            return;
          }
          if (actionId === 'tab_morph_beat') {
            (window as any).pgTabWriterActions?.morphBeat?.(
              Number(extra?.stepIdx ?? target.stepIndex ?? 0)
            );
            showStudioToast('Morphed Beat into Next Column', { icon: '🔄', durationMs: 1800 });
            return;
          }
          if (actionId === 'tab_stamp_fretboard_grip') {
            (window as any).pgTabWriterActions?.stampFretboardGripToBeat?.(
              Number(extra?.stepIdx ?? target.stepIndex ?? 0)
            );
            showStudioToast(`Stamped Fret ${highlightedFret} Grip onto Beat`, {
              icon: '🎸',
              durationMs: 1800
            });
            return;
          }
          if (actionId === 'tab_set_beat_duration') {
            (window as any).pgTabWriterActions?.setBeatDuration?.(
              Number(extra?.stepIdx ?? target.stepIndex ?? 0),
              String(extra?.durLabel || '1/8')
            );
            showStudioToast(`Updated Beat Duration (${extra?.durLabel || '1/8'})`, {
              icon: '⏱',
              durationMs: 1600
            });
            return;
          }
          if (actionId === 'tab_insert_beat_before') {
            (window as any).pgTabWriterActions?.insertBeatBefore?.(
              Number(extra?.stepIdx ?? target.stepIndex ?? 0)
            );
            showStudioToast('Inserted Beat Column', { icon: '➕', durationMs: 1600 });
            return;
          }
          if (actionId === 'tab_duplicate_beat') {
            (window as any).pgTabWriterActions?.duplicateBeat?.(
              Number(extra?.stepIdx ?? target.stepIndex ?? 0)
            );
            showStudioToast('Duplicated Beat Column', { icon: '📋', durationMs: 1600 });
            return;
          }
          if (actionId === 'tab_clear_cell') {
            (window as any).pgTabWriterActions?.clearCell?.(
              Number(extra?.stepIdx ?? target.stepIndex ?? 0),
              Number(extra?.stringIdx ?? target.stringIdx ?? 0)
            );
            showStudioToast(`Cleared S${Number(extra?.stringIdx ?? 0) + 1}`, {
              icon: '⌫',
              durationMs: 1600
            });
            return;
          }
          if (actionId === 'tab_clear_beat_notes') {
            (window as any).pgTabWriterActions?.clearBeatNotes?.(
              Number(extra?.stepIdx ?? target.stepIndex ?? 0)
            );
            showStudioToast('Cleared All Notes in Beat', { icon: '🗑', durationMs: 1600 });
            return;
          }
          if (actionId === 'tab_nudge_midi_bar1') {
            (window as any).pgTabWriterActions?.nudgeMidiBar1?.(Number(extra?.deltaBeats ?? 1));
            showStudioToast('Shifted MIDI Bar 1 Downbeat Alignment', {
              icon: '🎯',
              durationMs: 1800
            });
            return;
          }
          if (actionId === 'tab_set_bar1_downbeat') {
            (window as any).pgTabWriterActions?.setBeatAsBar1Downbeat?.(
              Number(extra?.stepIdx ?? target.stepIndex ?? 0)
            );
            showStudioToast('Anchored Measure #1 Beat #1 at Selected Downbeat', {
              icon: '🎯',
              durationMs: 1800
            });
            return;
          }
          if (actionId === 'tab_insert_measure_before') {
            (window as any).pgTabWriterActions?.insertEmptyMeasureBefore?.(
              Number(extra?.measureIdx ?? target.measureIdx ?? 0)
            );
            showStudioToast('Inserted Empty Measure', { icon: '➕', durationMs: 1800 });
            return;
          }
          if (actionId === 'tab_duplicate_measure') {
            (window as any).pgTabWriterActions?.duplicateMeasure?.(
              Number(extra?.measureIdx ?? target.measureIdx ?? 0)
            );
            showStudioToast('Duplicated Measure', { icon: '📋', durationMs: 1800 });
            return;
          }
          if (actionId === 'tab_delete_measure') {
            (window as any).pgTabWriterActions?.deleteMeasure?.(
              Number(extra?.measureIdx ?? target.measureIdx ?? 0)
            );
            showStudioToast('Deleted Measure', { icon: '🗑', durationMs: 1800 });
            return;
          }
          if (actionId === 'staff_pluck_note') {
            (window as any).pgTabWriterActions?.pluckStaffNote?.(
              Number(extra?.stepIdx ?? 0),
              Number(extra?.stringIdx ?? 3),
              Number(extra?.midi ?? 64)
            );
            showStudioToast(`Plucked Staff Note (${target.noteName || 'Note'})`, {
              icon: '🔊',
              durationMs: 1600
            });
            return;
          }
          if (actionId === 'staff_set_voice_or_spelling') {
            (window as any).pgTabWriterActions?.setStaffNoteVoiceOrSpelling?.(
              Number(extra?.stepIdx ?? 0),
              Number(extra?.stringIdx ?? 3),
              String(extra?.pillLabel || 'Auto Spell')
            );
            showStudioToast(`Staff Note set to ${extra?.pillLabel || 'Auto Spell'}`, {
              icon: '🎼',
              durationMs: 1600
            });
            return;
          }
          if (actionId === 'staff_cycle_position') {
            (window as any).pgTabWriterActions?.cycleStaffNotePosition?.(
              Number(extra?.stepIdx ?? 0),
              Number(extra?.stringIdx ?? 3)
            );
            showStudioToast('Reassigned Notehead to Alternative String/Fret', {
              icon: '🔄',
              durationMs: 1800
            });
            return;
          }
          if (actionId === 'staff_transpose_octave') {
            (window as any).pgTabWriterActions?.transposeStaffNoteOctave?.(
              Number(extra?.stepIdx ?? 0),
              Number(extra?.stringIdx ?? 3),
              Number(extra?.deltaSemitones ?? 12)
            );
            showStudioToast(
              `Transposed Note ${Number(extra?.deltaSemitones) > 0 ? '+1' : '-1'} Octave`,
              { icon: '🎹', durationMs: 1800 }
            );
            return;
          }
          if (actionId === 'staff_delete_note') {
            (window as any).pgTabWriterActions?.deleteStaffNote?.(
              Number(extra?.stepIdx ?? 0),
              Number(extra?.stringIdx ?? 3)
            );
            showStudioToast('Deleted Staff Notehead', { icon: '⌫', durationMs: 1600 });
            return;
          }

          // Chord Card & Progression Slot Actions
          if (actionId === 'snap_grip_to_neck' || actionId === 'spotlight_grip_on_neck') {
            const rawGrip = (target.grip as any)?.grip ? (target.grip as any).grip : target.grip;
            const validGrip = rawGrip && Array.isArray(rawGrip.strings) ? rawGrip : null;
            if (validGrip) {
              const act: Record<string, boolean> = {};
              (validGrip.mechList || []).forEach((m: string) => {
                act[m] = true;
              });
              psg.applyActuatedState(act);
              setActiveGripOverride(validGrip);
              if (typeof validGrip.fret === 'number') setHighlightedFret(validGrip.fret);
              setPsg(psg.getCopy());
            } else if (typeof target.fret === 'number') {
              setHighlightedFret(target.fret);
            }
            setIsFretboardCollapsed(false);
            handleStrumActive(validGrip?.fret ?? target.fret ?? highlightedFret, validGrip);
            showStudioToast(`Snapped Fingerboard to ${target.chordName || 'Voicing'}`, {
              icon: '🎯',
              durationMs: 1800
            });
            return;
          }

          if (actionId === 'cycle_next_voicing') {
            handleStrumActive(target.fret ?? highlightedFret, target.grip || null);
            showStudioToast('Auditioned Next Voicing', { icon: '🔄', durationMs: 1600 });
            return;
          }

          if (actionId === 'duplicate_progression_slot' && typeof target.slotIndex === 'number') {
            setProgressionSlots(prev => {
              const idx = Math.max(0, Math.min(prev.length - 1, target.slotIndex!));
              const copy = [...prev];
              copy.splice(idx + 1, 0, { ...copy[idx] });
              return copy;
            });
            showStudioToast(`Duplicated Progression Slot #${target.slotIndex + 1}`, {
              icon: '📋',
              durationMs: 1800
            });
            return;
          }

          if (actionId === 'remove_progression_slot' && typeof target.slotIndex === 'number') {
            setProgressionSlots(prev => {
              if (prev.length <= 1) return prev;
              return prev.filter((_, i) => i !== target.slotIndex);
            });
            showStudioToast(`Removed Progression Slot #${target.slotIndex + 1}`, {
              icon: '🗑',
              durationMs: 1800
            });
            return;
          }

          if (actionId === 'set_copedent_pull' && target.mechId && typeof target.stringIdx === 'number') {
            const delta = Number(extra ?? 0);
            if (!psg.pedals[target.mechId]) psg.pedals[target.mechId] = {};
            if (delta === 0) {
              delete psg.pedals[target.mechId][target.stringIdx];
            } else {
              psg.pedals[target.mechId][target.stringIdx] = delta;
            }
            setPsg(psg.getCopy());
            showStudioToast(
              `Set ${target.mechId} on S${target.stringIdx + 1} to ${delta > 0 ? `+${delta}` : delta}`,
              { icon: '🔧', durationMs: 1800 }
            );
            return;
          }
        }}
      />
    </div>
  );
}
