// ============================================================================
// PEDALGOGUE CONSERVATORY — STANDALONE MUSIC THEORY CLASSROOM SHELL
// Adaptive across Desktop (>=1200), iPad/Tablet (768-1199), Mobile (<768)
// ============================================================================

import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarCheck,
  Music,
  PictureInPicture2,
  Layers,
  Headphones,
  Download,
  Sun,
  Moon,
  AlertCircle,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  Play,
  Sliders,
  Save,
  X,
  Upload,
  Clock,
  Lock,
  GraduationCap,
  Compass,
  Map as MapIcon,
  Search,
  GitBranch,
  FileSpreadsheet,
  PenTool,
  Activity,
  Target,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { CopedentData, NeckType, ThemePalette, WorkstationMode } from '../types/pedalSteel';
import type {
  ConservatoryConceptPayload,
  PedalgogueStudioBridgeApi,
  PedalgogueTransferTarget
} from '../types/studioBridge';
import { STUDIO_MODE_META } from '../constants/studioNavigation';
import {
  ConservatoryStudioBusContext,
  ConservatoryStudioBusValue,
  midisToSatbVoices
} from './conservatoryConceptBus';
import { ConservatoryContextMenu } from './components/ConservatoryContextMenu';
import { ConceptSendMenu } from './components/ConceptSendMenu';
import { VersionPatchNotesPill } from './components/VersionPatchNotesPill';
import { RootMotionCycle } from '../types/quizEngineV2';
import {
  COPEDENT_PRESETS,
  DEFAULT_C6_COPEDENT,
  DEFAULT_E9_COPEDENT,
  DEFAULT_LAP_COPEDENT,
  DEFAULT_U12_COPEDENT
} from '../constants/copedents';
import {
  loadStoredCopedent,
  persistCopedentForNeck,
  removeStoredCopedentForNeck
} from '../utils/appWorkbenchHelpers';
import { ThemeContext, StudioThemeMode } from '../contexts/StudioContexts';
import { useViewportClass } from '../hooks/useViewportClass';
import { usePersistedState } from '../hooks/usePersistedState';
import { soundEngine } from '../services/soundEngine';
import {
  addMeasureToSatbScore,
  createEmptySatbScore,
  deleteVoiceEvent,
  getVerticalSlices,
  removeLastMeasureFromSatbScore,
  SatbScore,
  SatbVoiceId,
  TICKS_PER_QUARTER,
  transposeSatbScoreToKey,
  upsertVoiceEvent,
  VoiceEvent,
  VoiceLeadingRuleProfile
} from '../theory/satbScoreModel';
import {
  getKeySignature,
  MAJOR_KEY_SIGNATURES,
  MINOR_KEY_SIGNATURES,
  NATURAL_PC,
  parseSpelledPitch,
  SpelledPitch,
  spelledPitchToMidi,
  spellMidiInKey,
  transposeSpelledPitch
} from '../theory/spelledPitch';
import { ROOT_MOTION_SEQUENCES } from '../utils/ProceduralQuizEngine';
import {
  buildStudioBackupBundle,
  mirrorStudioStorageToIdb,
  restoreStudioBackupBundle
} from '../utils/studioBackupAndIdb';
import { parseStandardMidiFileBytes } from '../utils/midiFileParser';
import { useScreenWakeLock } from '../hooks/useScreenWakeLock';
import { Note, PedalSteelGuitar } from '../utils/musicTheory';
import { parseFiguredBassString } from '../theory/figuredBassEngine';
import { exportSatbScoreToMidiBytes } from '../theory/satbEngravingLayout';
import { evaluateSatbScore, VoiceLeadingDiagnostic } from '../theory/voiceLeadingDiagnostics';
import { SatbGrandStaffEngraver } from '../components/notation/SatbGrandStaffEngraver';
import {
  generateScaffoldedSatbExercise,
  SatbWorkshopStage
} from '../theory/curriculumEnginesTiers4to5';
import {
  ALL_12_CONSERVATORY_KEYS,
  awardConservatoryXp,
  buildConservatoryDailySession,
  ClassroomTabId,
  ConservatoryMasteryState,
  generateConservatoryDiaryMarkdown,
  getConservatoryRankStatus,
  getCurrentFrontierTier,
  getNextKeyForCycle,
  loadMasteryState,
  recordConceptKeyAttempt,
  saveMasteryState
} from './masteryLedger';
import {
  computeDegreeProgress,
  MmCourseId,
  TOTAL_MM_CREDITS
} from '../theory/mmDegreeCurriculumGraph';
import {
  CourseSandboxRoute,
  EarLabSubTab,
  FormLabSubMode,
  getCourseDemoVoices,
  resolveCourseSandboxRoute
} from './classroomRouter';

const DegreeConstellationView = React.lazy(() =>
  import('./views/DegreeConstellationView').then(m => ({
    default: m.DegreeConstellationView
  }))
);

const PedalSteelBridgeDrawer = React.lazy(() =>
  import('./components/PedalSteelBridgeDrawer').then(m => ({
    default: m.PedalSteelBridgeDrawer
  }))
);
const DriveLibraryDrawer = React.lazy(() =>
  import('./components/DriveLibraryDrawer').then(m => ({
    default: m.DriveLibraryDrawer
  }))
);
const FloatingFretboardWindow = React.lazy(() =>
  import('./components/FloatingFretboardWindow').then(m => ({
    default: m.FloatingFretboardWindow
  }))
);
const PedalgogueStudioApp = React.lazy(() => import('../App'));
const CourseClassroomView = React.lazy(() =>
  import('./views/CourseClassroomView').then(m => ({
    default: m.CourseClassroomView
  }))
);
const FormAndReductionView = React.lazy(() =>
  import('./views/FormAndReductionView').then(m => ({
    default: m.FormAndReductionView
  }))
);
const EarLabView = React.lazy(() =>
  import('./views/EarLabView').then(m => ({
    default: m.EarLabView
  }))
);
const CopedentStudioModal = React.lazy(() =>
  import('../components/modals/CopedentStudioModal').then(m => ({
    default: m.CopedentStudioModal
  }))
);
const SweetenedTunerModal = React.lazy(() =>
  import('../components/modals/SweetenedTunerModal').then(m => ({
    default: m.SweetenedTunerModal
  }))
);

class ClassroomErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected classroom error' };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="luthier-surface rounded-xl border border-rose-500/40 p-6 max-w-lg mx-auto my-8 space-y-3 text-center">
          <div className="text-sm font-bold text-rose-300">Workspace Recovery</div>
          <p className="text-xs text-[var(--pg-text-muted)]">{this.state.message}</p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="luthier-btn-primary px-4 py-2 rounded-lg text-xs font-bold"
          >
            Reload Active View
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function makeEv(
  id: string,
  startBeat: number,
  durBeats: number,
  pitchStr: string | null,
  extra: Partial<VoiceEvent> = {}
): VoiceEvent {
  return {
    id,
    startTick: startBeat * TICKS_PER_QUARTER,
    durationTicks: durBeats * TICKS_PER_QUARTER,
    pitch: pitchStr ? parseSpelledPitch(pitchStr) : null,
    ...extra
  };
}

export function buildStarterScores(): Record<string, SatbScore> {
  const cMaj = getKeySignature('C', 'major');
  const gMaj = getKeySignature('G', 'major');
  const dMin = getKeySignature('D', 'minor');
  const bbMaj = getKeySignature('Bb', 'major');

  return {
    bach_cadence_c: createEmptySatbScore({
      id: 'bach_cadence_c',
      title: '18th-Century Chorale Cadence (I – IV6/4 – I – V6/5 – I)',
      keySignature: cMaj,
      timeSignature: { numerator: 4, denominator: 4 },
      tempoBpm: 72,
      ruleProfile: 'strict_chorale',
      voices: {
        S: [makeEv('s1', 0, 1, 'E5'), makeEv('s2', 1, 1, 'F5'), makeEv('s3', 2, 1, 'E5'), makeEv('s4', 3, 1, 'D5'), makeEv('s5', 4, 2, 'C5')],
        A: [makeEv('a1', 0, 1, 'G4'), makeEv('a2', 1, 1, 'A4'), makeEv('a3', 2, 1, 'G4'), makeEv('a4', 3, 1, 'G4'), makeEv('a5', 4, 2, 'G4')],
        T: [makeEv('t1', 0, 1, 'C4'), makeEv('t2', 1, 1, 'C4'), makeEv('t3', 2, 1, 'C4'), makeEv('t4', 3, 1, 'F4'), makeEv('t5', 4, 2, 'E4')],
        B: [makeEv('b1', 0, 1, 'C3'), makeEv('b2', 1, 1, 'C3'), makeEv('b3', 2, 1, 'C3'), makeEv('b4', 3, 1, 'B2'), makeEv('b5', 4, 2, 'C3')]
      }
    }),
    figured_bass_sus_g: createEmptySatbScore({
      id: 'figured_bass_sus_g',
      title: 'Figured Bass Realization w/ 4–3 Suspension in G',
      keySignature: gMaj,
      timeSignature: { numerator: 4, denominator: 4 },
      tempoBpm: 70,
      ruleProfile: 'strict_chorale',
      annotations: [
        { tick: 0, figuredBass: parseFiguredBassString(''), romanNumeral: 'I' },
        { tick: 480, figuredBass: parseFiguredBassString('6'), romanNumeral: 'IV6' },
        { tick: 960, figuredBass: parseFiguredBassString('4-3'), romanNumeral: 'V4-3' },
        { tick: 1920, figuredBass: parseFiguredBassString(''), romanNumeral: 'I', cadenceLabel: 'PAC' }
      ],
      voices: {
        S: [makeEv('s1', 0, 1, 'B4'), makeEv('s2', 1, 1, 'C5'), makeEv('s3', 2, 1, 'D5'), makeEv('s4', 3, 1, 'D5'), makeEv('s5', 4, 2, 'B4')],
        A: [makeEv('a1', 0, 1, 'G4'), makeEv('a2', 1, 1, 'G4', { tieToNext: true }), makeEv('a3', 2, 1, 'G4', { tieFromPrev: true, nctTag: 'SUS' }), makeEv('a4', 3, 1, 'F#4'), makeEv('a5', 4, 2, 'G4')],
        T: [makeEv('t1', 0, 1, 'D4'), makeEv('t2', 1, 1, 'C4'), makeEv('t3', 2, 2, 'A3'), makeEv('t5', 4, 2, 'B3')],
        B: [makeEv('b1', 0, 1, 'G3'), makeEv('b2', 1, 1, 'E3'), makeEv('b3', 2, 2, 'D3'), makeEv('b5', 4, 2, 'G2')]
      }
    }),
    species_1_dorian: createEmptySatbScore({
      id: 'species_1_dorian',
      title: 'First Species Counterpoint (D Minor Cantus)',
      keySignature: dMin,
      timeSignature: { numerator: 4, denominator: 4 },
      tempoBpm: 84,
      mode: 'two_voice_counterpoint',
      ruleProfile: 'species_1',
      voices: {
        S: [makeEv('s1', 0, 2, 'A4'), makeEv('s2', 2, 2, 'A4'), makeEv('s3', 4, 2, 'C#5'), makeEv('s4', 6, 2, 'D5')],
        A: [],
        T: [],
        B: [makeEv('b1', 0, 2, 'D3'), makeEv('b2', 2, 2, 'F3'), makeEv('b3', 4, 2, 'E3'), makeEv('b4', 6, 2, 'D3')]
      }
    }),
    jazz_drop2_bb: createEmptySatbScore({
      id: 'jazz_drop2_bb',
      title: 'Modern Jazz Drop-2 ii7 – V7 – IMaj7 in Bb',
      keySignature: bbMaj,
      timeSignature: { numerator: 4, denominator: 4 },
      tempoBpm: 92,
      ruleProfile: 'modern_jazz',
      voices: {
        S: [makeEv('s1', 0, 2, 'Bb4'), makeEv('s2', 2, 2, 'A4'), makeEv('s3', 4, 4, 'A4')],
        A: [makeEv('a1', 0, 2, 'G4'), makeEv('a2', 2, 2, 'F4'), makeEv('a3', 4, 4, 'F4')],
        T: [makeEv('t1', 0, 2, 'Eb4'), makeEv('t2', 2, 2, 'Eb4'), makeEv('t3', 4, 4, 'D4')],
        B: [makeEv('b1', 0, 2, 'C3'), makeEv('b2', 2, 2, 'F3'), makeEv('b3', 4, 4, 'Bb2')]
      }
    })
  };
}

const NAV_ITEMS: Array<{ id: ClassroomTabId; label: string; shortLabel: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'today', label: 'Daily Studio', shortLabel: 'Today', icon: CalendarCheck },
  { id: 'degree', label: 'M.M. Degree', shortLabel: 'Degree', icon: GraduationCap },
  { id: 'course_classroom', label: 'Course Classroom', shortLabel: 'Class', icon: BookOpen },
  { id: 'satb_studio', label: '4-Part SATB Studio', shortLabel: '4-Part', icon: Music },
  { id: 'form_lab', label: 'Reduction & Form', shortLabel: 'Form', icon: Layers },
  { id: 'ear_lab', label: 'Book-Closed Ear', shortLabel: 'Ear', icon: Headphones }
];

const PEDALGOGUE_WORKSTATION_ITEMS: Array<{
  mode: WorkstationMode;
  label: string;
  shortLabel: string;
  shortcut: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { mode: 'chord', label: 'Chord Atlas', shortLabel: 'Atlas', shortcut: '⌥1', icon: Compass },
  { mode: 'scale', label: 'Scale Maps', shortLabel: 'Scales', shortcut: '⌥2', icon: MapIcon },
  { mode: 'gripanalyzer', label: 'Chord Identifier', shortLabel: 'Chord ID', shortcut: '⌥3', icon: Search },
  { mode: 'progression', label: 'Voice-Leading', shortLabel: 'Voice Lead', shortcut: '⌥4', icon: GitBranch },
  { mode: 'nnschart', label: 'Nashville Charts', shortLabel: 'Charts', shortcut: '⌥5', icon: FileSpreadsheet },
  { mode: 'tabwriter', label: 'Tab & Staff Studio', shortLabel: 'Tab/Staff', shortcut: '⌥6', icon: PenTool },
  { mode: 'righthand', label: 'Picking Studio', shortLabel: 'Picking', shortcut: '⌥7', icon: Activity },
  { mode: 'quiz', label: 'Ear & Neck Trainer', shortLabel: 'Trainer', shortcut: '⌥8', icon: Target }
];

const PALETTES: Array<{ id: ThemePalette; label: string }> = [
  { id: 'pool', label: 'Emerald Room' },
  { id: 'vegas', label: 'Walnut Gold' },
  { id: 'speedway', label: 'Crimson Sunburst' },
  { id: 'tiki', label: 'Midnight Teal' },
  { id: 'studio', label: 'Conservatory Slate' }
];

const RULE_PROFILES: Array<{ id: VoiceLeadingRuleProfile; label: string }> = [
  { id: 'strict_chorale', label: 'Strict 18th-Century Chorale' },
  { id: 'species_1', label: '1st Species Counterpoint' },
  { id: 'species_2', label: '2nd Species Counterpoint' },
  { id: 'species_3', label: '3rd Species Counterpoint' },
  { id: 'species_4', label: '4th Species (Suspensions)' },
  { id: 'modern_jazz', label: 'Modern / Jazz Voice Leading' }
];

export const ClassroomApp: React.FC = () => {
  const { viewportClass, isMobile, isDesktop } = useViewportClass();

  const [themeMode, setThemeMode] = usePersistedState<StudioThemeMode>('pg_theme_mode', 'dark');
  const [palette, setPalette] = usePersistedState<ThemePalette>('pg_theme_palette', 'pool');
  const [activeTab, setActiveTab] = usePersistedState<ClassroomTabId>('pg_conservatory_tab', 'course_classroom');
  const [activeCourseId, setActiveCourseId] = usePersistedState<MmCourseId>('pg_conservatory_course', 'THEO_101');
  const [formSubMode, setFormSubMode] = useState<FormLabSubMode>('reduction');
  const [earSubTab, setEarSubTab] = useState<EarLabSubTab>('tier0_foundations');
  const [focusCapstoneToken, setFocusCapstoneToken] = useState(0);

  // Migrate any legacy persisted 'curriculum' tab cleanly to 'course_classroom'
  useEffect(() => {
    if ((activeTab as string) === 'curriculum') {
      setActiveTab('course_classroom');
    }
  }, [activeTab, setActiveTab]);

  const [masteryState, setMasteryState] = useState<ConservatoryMasteryState>(() => loadMasteryState());
  const updateMastery = (next: ConservatoryMasteryState) => {
    setMasteryState(next);
    saveMasteryState(next);
  };
  const updateMasteryFunctional = (updater: (prev: ConservatoryMasteryState) => ConservatoryMasteryState) => {
    setMasteryState(prev => {
      const next = updater(prev);
      saveMasteryState(next);
      return next;
    });
  };

  // Pedal Steel Bridge State (persisted copedents across E9, C6, U12, Lap)
  const [activeNeck, setActiveNeck] = usePersistedState<NeckType>('pg_active_neck', 'e9');
  const [activePresetKeys, setActivePresetKeys] = usePersistedState<Record<NeckType, string>>(
    'pg_active_presets',
    { e9: 'e9_default', c6: 'c6_default', u12: 'u12_default', lap: 'lap_6_c6_std' }
  );
  const [copedentMap, setCopedentMap] = useState<Record<NeckType, CopedentData>>(() => ({
    e9: loadStoredCopedent('e9', DEFAULT_E9_COPEDENT),
    c6: loadStoredCopedent('c6', DEFAULT_C6_COPEDENT),
    u12: loadStoredCopedent('u12', DEFAULT_U12_COPEDENT),
    lap: loadStoredCopedent('lap', DEFAULT_LAP_COPEDENT)
  }));
  const [isSteelBridgeOpen, setIsSteelBridgeOpen] = useState(false);
  const [steelBridgeVoicesOverride, setSteelBridgeVoicesOverride] = useState<Partial<Record<SatbVoiceId, SpelledPitch | null>> | null>(null);
  const [liveFretboardProjection, setLiveFretboardProjection] = useState<{
    voices: Partial<Record<SatbVoiceId, SpelledPitch | null>>;
    midis: number[];
    label?: string;
    seq: number;
  } | null>(null);
  const [isCopedentModalOpen, setIsCopedentModalOpen] = useState(false);
  const [isSweetenedTunerOpen, setIsSweetenedTunerOpen] = useState(false);
  const [isDriveLibraryOpen, setIsDriveLibraryOpen] = useState(false);
  const [isFloatingFretboardOpen, setIsFloatingFretboardOpen] = usePersistedState<boolean>(
    'pg_floating_fretboard_open',
    false
  );

  // Unified Pedalgogue Workstation Host (Fullscreen OR Split Slide-Over Drawer)
  const [studioPresentation, setStudioPresentation] = useState<'hidden' | 'drawer' | 'fullscreen'>('hidden');
  const [studioMode, setStudioMode] = usePersistedState<WorkstationMode>('pg_unified_studio_mode', 'chord');
  const [studioMounted, setStudioMounted] = useState(false);
  const [studioCounts, setStudioCounts] = useState<{ progressionCount: number; tabStepCount: number }>({
    progressionCount: 7,
    tabStepCount: 1
  });
  const studioBridgeRef = React.useRef<PedalgogueStudioBridgeApi | null>(null);
  const pendingTransferRef = React.useRef<{
    target: Exclude<PedalgogueTransferTarget, 'satb_studio'>;
    payload: ConservatoryConceptPayload;
  } | null>(null);
  const [manualContextMenu, setManualContextMenu] = useState<{
    x: number;
    y: number;
    payload: ConservatoryConceptPayload;
    seq: number;
  } | null>(null);

  const openPedalgogueWorkstation = (
    mode: WorkstationMode,
    presentation: 'drawer' | 'fullscreen' = 'fullscreen'
  ) => {
    setStudioMounted(true);
    setStudioMode(mode);
    setStudioPresentation(presentation);
    studioBridgeRef.current?.setActiveMode(mode);
  };

  // Flush any queued horizontal concept transfer once PedalgogueStudioApp finishes lazy-mounting
  useEffect(() => {
    if (!studioMounted || studioPresentation === 'hidden') return;
    let attempts = 0;
    const timer = window.setInterval(() => {
      attempts++;
      const api = studioBridgeRef.current;
      if (api) {
        if (pendingTransferRef.current) {
          const { target, payload } = pendingTransferRef.current;
          pendingTransferRef.current = null;
          api.openConcept(target, payload);
        }
        setStudioCounts(api.getCounts());
        window.clearInterval(timer);
      } else if (attempts > 40) {
        window.clearInterval(timer);
      }
    }, 60);
    return () => window.clearInterval(timer);
  }, [studioMounted, studioPresentation, studioMode]);

  // Global Alt+1..8 shortcuts for Pedalgogue Workstations & Esc to close drawer
  useEffect(() => {
    const onGlobalKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && studioPresentation === 'drawer') {
        setStudioPresentation('hidden');
        return;
      }
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const idx = Number(e.key);
        if (idx >= 1 && idx <= 8) {
          const item = PEDALGOGUE_WORKSTATION_ITEMS[idx - 1];
          if (item) {
            e.preventDefault();
            openPedalgogueWorkstation(item.mode, 'fullscreen');
          }
        }
      }
    };
    window.addEventListener('keydown', onGlobalKey);
    return () => window.removeEventListener('keydown', onGlobalKey);
  }, [studioPresentation]);

  const activePsg = useMemo(
    () => new PedalSteelGuitar(copedentMap[activeNeck]),
    [copedentMap, activeNeck]
  );

  const tunerPsgInstance = useMemo(() => {
    if (!isSweetenedTunerOpen) return null;
    return activePsg;
  }, [isSweetenedTunerOpen, activePsg]);

  const handleOpenCourse = (courseId: MmCourseId) => {
    setActiveCourseId(courseId);
    setActiveTab('course_classroom');
  };

  const handleLaunchCourseRoute = (route: CourseSandboxRoute) => {
    setActiveCourseId(route.courseId);
    if (route.formSubMode) setFormSubMode(route.formSubMode);
    if (route.earSubTab) setEarSubTab(route.earSubTab);
    if (route.scrollToCapstone) setFocusCapstoneToken(t => t + 1);
    setActiveTab(route.sandboxView);
  };

  const handleOpenSteelForCourse = (courseId: MmCourseId) => {
    setSteelBridgeVoicesOverride(getCourseDemoVoices(courseId, activeKey));
    setIsSteelBridgeOpen(true);
  };

  // 4-Part SATB Studio State (persisted auto-draft + 50-step Undo/Redo + named drafts)
  const starterScores = useMemo(() => buildStarterScores(), []);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('bach_cadence_c');
  const [satbScore, setSatbScore] = useState<SatbScore>(() => {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('pg_conservatory_active_satb_v1') : null;
      if (raw) {
        const parsed = JSON.parse(raw) as SatbScore;
        if (parsed && parsed.voices && parsed.keySignature) return parsed;
      }
    } catch {}
    return starterScores.bach_cadence_c;
  });
  const [savedDrafts, setSavedDrafts] = useState<SatbScore[]>(() => {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('pg_conservatory_satb_drafts_v1') : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const [undoStack, setUndoStack] = useState<SatbScore[]>([]);
  const [redoStack, setRedoStack] = useState<SatbScore[]>([]);
  const [transposeOnKeyChange, setTransposeOnKeyChange] = useState(false);
  const [gridTicks, setGridTicks] = useState<number>(TICKS_PER_QUARTER);
  const [isMobileSettingsOpen, setIsMobileSettingsOpen] = useState(false);
  const [wakeLockEnabled, setWakeLockEnabled] = useState(false);
  const { isSupported: wakeSupported, isLocked: wakeLocked } = useScreenWakeLock(wakeLockEnabled);
  const [sessionRunning, setSessionRunning] = useState(false);
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [satbSubmittedKeys, setSatbSubmittedKeys] = useState<Record<string, boolean>>({});
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const midiInputRef = React.useRef<HTMLInputElement | null>(null);
  const backupInputRef = React.useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!sessionRunning) return;
    const t = window.setInterval(() => setSessionSeconds(s => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [sessionRunning]);
  const [activeVoice, setActiveVoice] = useState<SatbVoiceId>('S');
  const [selectedTick, setSelectedTick] = useState<number>(0);
  const [accidentalInput, setAccidentalInput] = useState<'key' | -2 | -1 | 0 | 1 | 2>('key');
  const [durationTicks, setDurationTicks] = useState<number>(TICKS_PER_QUARTER);
  const [showFiguredBass, setShowFiguredBass] = useState(true);
  const [showRomanNumerals, setShowRomanNumerals] = useState(true);
  const [showModernNns, setShowModernNns] = useState(true);
  const [showVoiceThreads, setShowVoiceThreads] = useState(true);
  const [showModelGhost, setShowModelGhost] = useState(false);

  // Auto-persist active SATB workspace
  useEffect(() => {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('pg_conservatory_active_satb_v1', JSON.stringify(satbScore));
        void mirrorStudioStorageToIdb();
      }
    } catch {}
  }, [satbScore]);

  useEffect(() => {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem('pg_conservatory_satb_drafts_v1', JSON.stringify(savedDrafts));
        void mirrorStudioStorageToIdb();
      }
    } catch {}
  }, [savedDrafts]);

  const applySatbChange = (updater: SatbScore | ((prev: SatbScore) => SatbScore)) => {
    setSatbScore(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (next === prev) return prev;
      setUndoStack(stack => [...stack.slice(-49), prev]);
      setRedoStack([]);
      return next;
    });
  };

  const handleUndo = () => {
    if (undoStack.length === 0) return;
    const prevScore = undoStack[undoStack.length - 1];
    setUndoStack(stack => stack.slice(0, -1));
    setRedoStack(stack => [...stack.slice(-49), satbScore]);
    setSatbScore(prevScore);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const nextScore = redoStack[redoStack.length - 1];
    setRedoStack(stack => stack.slice(0, -1));
    setUndoStack(stack => [...stack.slice(-49), satbScore]);
    setSatbScore(nextScore);
  };

  const loadScoreWithReset = (nextScore: SatbScore, templateId = 'custom_stage') => {
    setSelectedTemplateId(templateId);
    setUndoStack([]);
    setRedoStack([]);
    setSatbScore(nextScore);
    setSelectedTick(0);
  };

  const handleSaveDraftSnapshot = () => {
    const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const draftCopy: SatbScore = {
      ...JSON.parse(JSON.stringify(satbScore)),
      id: `draft_${Date.now()}`,
      title: `${satbScore.title.replace(/\s*\(Draft.*\)$/i, '')} (Draft ${stamp})`
    };
    setSavedDrafts(prev => [draftCopy, ...prev.slice(0, 11)]);
  };

  // Apply palette + light/dark classes onto <html>
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    PALETTES.forEach(p => root.classList.remove(`palette-${p.id}`));
    root.classList.add(`palette-${palette}`);
    if (themeMode === 'light') {
      root.classList.add('theme-light');
    } else {
      root.classList.remove('theme-light');
    }
  }, [palette, themeMode]);

  const diagnosticReport = useMemo(() => evaluateSatbScore(satbScore), [satbScore]);
  const dailySession = useMemo(() => buildConservatoryDailySession(masteryState), [masteryState]);
  const activeKey = getNextKeyForCycle(masteryState.activeCycle, masteryState.activeKeyIndex);
  const rankStatus = useMemo(() => getConservatoryRankStatus(masteryState.totalXp || 0), [masteryState.totalXp]);
  const degreeProgress = useMemo(
    () =>
      computeDegreeProgress(
        masteryState.completedCourseIds || [],
        masteryState.testedOutTiers || []
      ),
    [masteryState.completedCourseIds, masteryState.testedOutTiers]
  );

  const selectedSliceVoices = useMemo(() => {
    const slices = getVerticalSlices(satbScore);
    const match = slices.find(s => s.tick === selectedTick) || slices[0];
    if (!match) {
      return {
        S: parseSpelledPitch('E5'),
        A: parseSpelledPitch('G4'),
        T: parseSpelledPitch('C4'),
        B: parseSpelledPitch('C3')
      };
    }
    return {
      S: match.voices.S.pitch,
      A: match.voices.A.pitch,
      T: match.voices.T.pitch,
      B: match.voices.B.pitch
    };
  }, [satbScore, selectedTick]);

  const handlePlaceNote = (voice: SatbVoiceId, tick: number, pitch: SpelledPitch | null) => {
    applySatbChange(prev =>
      upsertVoiceEvent(prev, voice, {
        id: `${voice}_${tick}`,
        startTick: tick,
        durationTicks,
        pitch
      })
    );
  };

  const handleDeleteNote = (voice: SatbVoiceId, eventId: string) => {
    applySatbChange(prev => deleteVoiceEvent(prev, voice, eventId));
  };

  const handleInsertRest = (voice: SatbVoiceId, tick: number) => {
    handlePlaceNote(voice, tick, null);
  };

  const handleToggleTie = (voice: SatbVoiceId, tick: number) => {
    applySatbChange(prev => {
      const list = [...(prev.voices[voice] || [])];
      const idx = list.findIndex(ev => ev.startTick === tick);
      if (idx < 0 || list[idx].locked || !list[idx].pitch) return prev;
      const nextTie = !list[idx].tieToNext;
      list[idx] = { ...list[idx], tieToNext: nextTie };
      if (idx + 1 < list.length && !list[idx + 1].locked) {
        list[idx + 1] = { ...list[idx + 1], tieFromPrev: nextTie };
      }
      return { ...prev, voices: { ...prev.voices, [voice]: list } };
    });
  };

  const handleExportMidi = () => {
    const bytes = exportSatbScoreToMidiBytes(satbScore);
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'audio/midi' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${satbScore.title.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}.mid`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportMidiFile = async (file: File) => {
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      const parsed = parseStandardMidiFileBytes(buf, file.name.replace(/\.midi?$/i, ''));
      const scale = TICKS_PER_QUARTER / Math.max(1, parsed.ticksPerQuarter);
      const ks = getKeySignature(parsed.keySignature || 'C', 'major');
      const [numStr, denStr] = (parsed.timeSig || '4/4').split('/');
      const voicesMap: Record<SatbVoiceId, VoiceEvent[]> = { S: [], A: [], T: [], B: [] };

      // Group MIDI events by quantized startTick and map vertically S -> A -> T -> B
      const byTick = new Map<number, typeof parsed.notes>();
      for (const n of parsed.notes) {
        const qTick = Math.round((n.startTick * scale) / 120) * 120;
        const arr = byTick.get(qTick) || [];
        arr.push(n);
        byTick.set(qTick, arr);
      }
      for (const [tick, group] of Array.from(byTick.entries()).sort((a, b) => a[0] - b[0])) {
        const sortedDesc = [...group].sort((a, b) => b.midi - a.midi);
        const lanes: SatbVoiceId[] =
          sortedDesc.length === 2 ? ['S', 'B'] : ['S', 'A', 'T', 'B'];
        sortedDesc.slice(0, 4).forEach((noteEv, i) => {
          const v = lanes[i];
          const durTicks = Math.max(120, Math.round((noteEv.durationTicks * scale) / 120) * 120);
          voicesMap[v].push({
            id: `imp_${v}_${tick}`,
            startTick: tick,
            durationTicks: durTicks,
            pitch: spellMidiInKey(noteEv.midi, ks)
          });
        });
      }

      loadScoreWithReset(
        createEmptySatbScore({
          id: `midi_${Date.now()}`,
          title: parsed.title || 'Imported MIDI Study',
          keySignature: ks,
          timeSignature: {
            numerator: Math.max(2, parseInt(numStr, 10) || 4),
            denominator: Math.max(2, parseInt(denStr, 10) || 4)
          },
          tempoBpm: Math.round(parsed.bpm || 80),
          mode: parsed.tracks.filter(t => !t.isDrum && t.noteCount > 0).length <= 2 &&
            Object.values(voicesMap).filter(l => l.length > 0).length <= 2
            ? 'two_voice_counterpoint'
            : 'satb',
          voices: voicesMap
        }),
        'custom_stage'
      );
      setStatusNotice(`Imported MIDI "${parsed.title}" (${parsed.notes.length} notes).`);
    } catch (err) {
      setStatusNotice(err instanceof Error ? err.message : 'Unable to parse MIDI file.');
    }
  };

  const handleExportFullBackup = () => {
    const bundle = buildStudioBackupBundle();
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pedalgogue_conservatory_backup_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFullBackup = async (file: File) => {
    const raw = await file.text();
    const res = restoreStudioBackupBundle(raw);
    if (res.ok) {
      await mirrorStudioStorageToIdb();
      setMasteryState(loadMasteryState());
      setStatusNotice(`Restored ${res.restoredKeys} studio storage entries.`);
    } else {
      setStatusNotice(res.error || 'Backup restore failed.');
    }
  };

  const handleLogStudySprint = () => {
    const mins = Math.max(1, Math.round(sessionSeconds / 60));
    const frontier = getCurrentFrontierTier(masteryState);
    const dateISO = new Date().toISOString().slice(0, 10);
    updateMastery({
      ...masteryState,
      totalMinutesStudied: (masteryState.totalMinutesStudied || 0) + mins,
      lastStudyDateISO: dateISO,
      sessionLog: [
        ...(masteryState.sessionLog || []),
        {
          dateISO,
          durationMinutes: mins,
          tier: frontier,
          summary: `${mins}m deliberate sprint in ${activeKey}`
        }
      ].slice(-50)
    });
    setSessionRunning(false);
    setSessionSeconds(0);
    setStatusNotice(`Logged ${mins} min study sprint to diary.`);
  };

  const handleSelectPresetKey = (neck: NeckType, presetKey: string) => {
    const preset = COPEDENT_PRESETS[presetKey];
    if (!preset) return;
    setActivePresetKeys(prev => ({ ...prev, [neck]: presetKey }));
    const copy = JSON.parse(JSON.stringify(preset.data)) as CopedentData;
    setCopedentMap(prev => ({ ...prev, [neck]: copy }));
    persistCopedentForNeck(neck, copy);
  };

  const handleSaveCopedent = (neck: NeckType, data: CopedentData) => {
    setCopedentMap(prev => ({ ...prev, [neck]: data }));
    persistCopedentForNeck(neck, data);
  };

  const handleResetCopedent = (neck: NeckType) => {
    const fallback =
      neck === 'c6'
        ? DEFAULT_C6_COPEDENT
        : neck === 'u12'
        ? DEFAULT_U12_COPEDENT
        : neck === 'lap'
        ? DEFAULT_LAP_COPEDENT
        : DEFAULT_E9_COPEDENT;
    removeStoredCopedentForNeck(neck);
    setCopedentMap(prev => ({ ...prev, [neck]: JSON.parse(JSON.stringify(fallback)) }));
  };

  const handleSelectDiagnostic = (diag: VoiceLeadingDiagnostic) => {
    setSelectedTick(diag.fromTick);
    if (diag.voices[0]) setActiveVoice(diag.voices[0]);
  };

  // Hardware keyboard shortcuts for Desktop & iPad keyboards in 4-Part SATB Studio
  useEffect(() => {
    if (activeTab !== 'satb_studio') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if (e.key === '1') {
        setActiveVoice('S');
      } else if (e.key === '2') {
        setActiveVoice('A');
      } else if (e.key === '3') {
        setActiveVoice('T');
      } else if (e.key === '4') {
        setActiveVoice('B');
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        const step = gridTicks || TICKS_PER_QUARTER;
        setSelectedTick(prev => Math.max(0, prev + (e.key === 'ArrowRight' ? step : -step)));
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        const delta = e.key === 'ArrowUp' ? 1 : -1;
        const existing = (satbScore.voices[activeVoice] || []).find(ev => ev.startTick === selectedTick);
        if (existing?.locked) return;
        const basePitch =
          existing?.pitch ||
          parseSpelledPitch(
            activeVoice === 'S' ? 'E5' : activeVoice === 'A' ? 'G4' : activeVoice === 'T' ? 'C4' : 'C3'
          );
        const nextPitch = e.shiftKey
          ? spellMidiInKey(spelledPitchToMidi(basePitch) + delta, satbScore.keySignature, delta > 0 ? 'up' : 'down')
          : transposeSpelledPitch(basePitch, delta, delta === 1 ? (satbScore.keySignature.accidentals[transposeSpelledPitch(basePitch, 1, 0).letter] - basePitch.alter) : 0);
        // Key-signature aligned diatonic step
        const finalPitch: SpelledPitch = e.shiftKey
          ? nextPitch
          : (() => {
              const raw = transposeSpelledPitch(basePitch, delta, 0);
              const alt = accidentalInput === 'key' ? satbScore.keySignature.accidentals[raw.letter] : accidentalInput;
              return { letter: raw.letter, alter: alt, octave: raw.octave };
            })();
        handlePlaceNote(activeVoice, selectedTick, finalPitch);
        soundEngine.playNote(new Note(spelledPitchToMidi(finalPitch)), {
          duration: 0.4,
          voicePart: activeVoice
        });
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        const existing = (satbScore.voices[activeVoice] || []).find(ev => ev.startTick === selectedTick);
        if (existing && !existing.locked) {
          e.preventDefault();
          handleDeleteNote(activeVoice, existing.id);
        }
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        handleInsertRest(activeVoice, selectedTick);
      } else if (e.key.toLowerCase() === 't') {
        e.preventDefault();
        handleToggleTie(activeVoice, selectedTick);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, activeVoice, selectedTick, satbScore, gridTicks, accidentalInput, undoStack, redoStack]);

  const syncLiveFretboard = React.useCallback(
    (
      midis: number[],
      label?: string,
      voices?: Partial<Record<SatbVoiceId, SpelledPitch | null>>
    ) => {
      const cleanMidis = Array.from(
        new Set(midis.filter(m => typeof m === 'number' && Number.isFinite(m)).map(m => Math.round(m)))
      ).sort((a, b) => a - b);
      if (cleanMidis.length === 0 && !voices) return;
      const resolvedVoices = voices || midisToSatbVoices(cleanMidis, activeKey);
      setLiveFretboardProjection(prev => ({
        voices: resolvedVoices,
        midis: cleanMidis,
        label,
        seq: (prev?.seq ?? 0) + 1
      }));
    },
    [activeKey]
  );

  // Globally capture any lesson/sandbox soundEngine.playNote() call and mirror it onto the embedded fretboard viewport
  useEffect(() => {
    const pendingBuckets = new Map<
      number,
      { midis: Set<number>; timerId: ReturnType<typeof setTimeout> }
    >();

    const unsubscribe = soundEngine.subscribeNotePlayback(({ midi, delayMs }) => {
      if (activeTab === 'ear_lab' || studioPresentation === 'fullscreen') return;
      const fireAt = performance.now() + delayMs;
      const bucketKey = Math.round(fireAt / 90) * 90;
      const existing = pendingBuckets.get(bucketKey);
      if (existing) {
        existing.midis.add(midi);
        return;
      }
      const midisSet = new Set<number>([midi]);
      const waitMs = Math.max(25, delayMs + 45);
      const timerId = setTimeout(() => {
        pendingBuckets.delete(bucketKey);
        syncLiveFretboard(Array.from(midisSet), 'Now Playing');
      }, waitMs);
      pendingBuckets.set(bucketKey, { midis: midisSet, timerId });
    });

    return () => {
      unsubscribe();
      pendingBuckets.forEach(b => clearTimeout(b.timerId));
      pendingBuckets.clear();
    };
  }, [activeTab, studioPresentation, syncLiveFretboard]);

  const conceptBusValue: ConservatoryStudioBusValue = {
    studioCounts,
    activePsg,
    activeNeck,
    liveFretboardProjection,
    syncLiveFretboard,
    isFloatingFretboardOpen,
    toggleFloatingFretboard: () => setIsFloatingFretboardOpen(prev => !prev),
    openConceptMenuAt: (x, y, payload) => {
      setManualContextMenu(prev => ({ x, y, payload, seq: (prev?.seq ?? 0) + 1 }));
    },
    auditionConcept: payload => {
      soundEngine.init();
      const midis =
        payload.midis && payload.midis.length > 0
          ? payload.midis
          : payload.satbScore
          ? getVerticalSlices(payload.satbScore)
              .slice(0, 1)
              .flatMap(sl =>
                (['B', 'T', 'A', 'S'] as const)
                  .map(v => (sl.voices[v].pitch ? spelledPitchToMidi(sl.voices[v].pitch!) : null))
                  .filter((m): m is number => m !== null)
              )
          : [];
      if (midis.length === 0 && payload.progressionSlots?.length && payload.progressionSlots[0]?.midis?.length) {
        payload.progressionSlots[0].midis.forEach((m, idx) => {
          soundEngine.playNote(new Note(m), {
            delay: idx * 0.03,
            duration: 1.2,
            timbreOverride: 'pedal_steel',
            ignoreSatbMixer: true
          });
        });
        return;
      }
      midis.forEach((m, idx) => {
        soundEngine.playNote(new Note(m), {
          delay: payload.kind === 'scale' || payload.kind === 'pattern' ? idx * 0.16 : idx * 0.03,
          duration: payload.kind === 'scale' || payload.kind === 'pattern' ? 0.45 : 1.35,
          timbreOverride: 'pedal_steel',
          ignoreSatbMixer: true
        });
      });
    },
    projectConceptToDock: payload => {
      const voices =
        payload.voices ||
        (payload.midis && payload.midis.length > 0
          ? midisToSatbVoices(payload.midis, payload.root || activeKey)
          : null);
      if (voices) {
        syncLiveFretboard(payload.midis || [], payload.title, voices);
        if (activeTab !== 'course_classroom') {
          setSteelBridgeVoicesOverride(voices);
          setIsSteelBridgeOpen(true);
        }
      }
    },
    transferConcept: (target, payload, options) => {
      if (target === 'satb_studio') {
        if (payload.satbScore) {
          loadScoreWithReset(payload.satbScore, 'custom_stage');
          setStudioPresentation('hidden');
          setActiveTab('satb_studio');
          setStatusNotice(`Opened "${payload.title}" in 4-Part SATB Studio.`);
          return;
        }
        const voices =
          payload.voices ||
          (payload.midis && payload.midis.length > 0
            ? midisToSatbVoices(payload.midis, payload.root || activeKey)
            : null);
        if (voices) {
          const ks = getKeySignature(payload.root || activeKey, 'major');
          const built = createEmptySatbScore({
            id: `bus_satb_${Date.now()}`,
            title: payload.title || 'Transferred Voicing',
            keySignature: ks,
            timeSignature: { numerator: 4, denominator: 4 },
            tempoBpm: payload.bpm || 80,
            voices: {
              S: voices.S ? [{ id: 's_0', startTick: 0, durationTicks: TICKS_PER_QUARTER * 2, pitch: voices.S }] : [],
              A: voices.A ? [{ id: 'a_0', startTick: 0, durationTicks: TICKS_PER_QUARTER * 2, pitch: voices.A }] : [],
              T: voices.T ? [{ id: 't_0', startTick: 0, durationTicks: TICKS_PER_QUARTER * 2, pitch: voices.T }] : [],
              B: voices.B ? [{ id: 'b_0', startTick: 0, durationTicks: TICKS_PER_QUARTER * 2, pitch: voices.B }] : []
            }
          });
          loadScoreWithReset(built, 'custom_stage');
          setStudioPresentation('hidden');
          setActiveTab('satb_studio');
          setStatusNotice(`Loaded "${payload.title}" into 4-Part SATB Studio.`);
        }
        return;
      }

      const mode = target as WorkstationMode;
      const desiredPresentation = options?.openInFullScreen ? 'fullscreen' : 'drawer';
      setStudioMounted(true);
      setStudioMode(mode);
      setStudioPresentation(desiredPresentation);

      if (studioBridgeRef.current) {
        studioBridgeRef.current.openConcept(target, payload);
        setStudioCounts(studioBridgeRef.current.getCounts());
      } else {
        pendingTransferRef.current = { target, payload };
      }
    }
  };

  return (
    <ConservatoryStudioBusContext.Provider value={conceptBusValue}>
    <ThemeContext.Provider value={themeMode}>
      <div className="min-h-dvh flex flex-col bg-[var(--pg-bg-deep)] text-[var(--pg-text-main)]">
        {/* Top Conservatory Header Bar */}
        <header className="sticky top-0 z-30 border-b border-[var(--pg-border)] bg-[var(--pg-header-bg)] backdrop-blur-md px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
            <span className="pinstripe-wordmark text-xl sm:text-2xl">Pedalgogue</span>
            <span className="text-[11px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full border border-[var(--pg-border-accent)] text-[var(--pg-accent-amber)] bg-[var(--pg-accent-wash)]">
              {studioPresentation !== 'hidden' ? `Suite · ${STUDIO_MODE_META[studioMode]?.shortName || 'Studio'}` : 'Conservatory × Studio'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mobile Compact Key & Settings Pill (<640px) */}
            <button
              type="button"
              onClick={() => setIsMobileSettingsOpen(true)}
              className="sm:hidden px-2.5 py-1.5 min-h-[38px] rounded-lg text-xs font-bold border border-[var(--pg-border)] bg-[var(--pg-bg-card)] text-[var(--pg-text-main)] inline-flex items-center gap-1"
            >
              <span>Key:</span>
              <strong className="text-[var(--pg-accent-amber)] font-mono">{activeKey}</strong>
              <span className="text-[10px] text-[var(--pg-text-muted)]">▾</span>
            </button>

            {/* Active Key & 12-Key Cycle Chip (sm+) */}
            <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] text-xs">
              <span className="text-[var(--pg-text-muted)]">Key:</span>
              <strong className="text-[var(--pg-accent-amber)] font-mono">{activeKey}</strong>
              <select
                aria-label="12-Key Cycle"
                value={masteryState.activeCycle}
                onChange={e =>
                  updateMastery({
                    ...masteryState,
                    activeCycle: e.target.value as RootMotionCycle
                  })
                }
                className="bg-transparent text-[11px] text-[var(--pg-text-muted)] focus:outline-none"
              >
                <option value="cycle_of_5ths">Cycle of 5ths</option>
                <option value="chromatic">Chromatic</option>
                <option value="whole_step">Whole-Steps</option>
                <option value="minor_3rds">Minor 3rds</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  updateMastery({
                    ...masteryState,
                    activeKeyIndex: (masteryState.activeKeyIndex + 1) % 12
                  })
                }
                className="px-1.5 py-0.5 rounded bg-[var(--pg-bg-elevated)] text-[10px] font-bold"
                title="Advance to next key in cycle"
              >
                Next →
              </button>
            </div>

            {/* Global v2 Offline & Google Drive Theory Archive Drawer */}
            <button
              type="button"
              onClick={() => setIsDriveLibraryOpen(true)}
              className="min-h-[36px] px-2.5 lg:px-3 py-1.5 rounded-lg text-xs font-bold border border-[var(--pg-border)] bg-[var(--pg-bg-card)] text-[var(--pg-text-main)] hover:border-[var(--pg-border-accent)] inline-flex items-center gap-1.5 whitespace-nowrap"
              title="Open Appendix A: v2 Offline & Google Drive Theory Archive (90+ Texts)"
            >
              <BookOpen className="w-3.5 h-3.5 text-[var(--pg-accent-amber)] shrink-0" />
              <span className="hidden lg:inline">Archive Library (v2)</span>
              <span className="lg:hidden">Archive</span>
            </button>

            {/* Draggable, Resizable Floating Fretboard Reference Window Toggle */}
            <button
              type="button"
              onClick={() => setIsFloatingFretboardOpen(prev => !prev)}
              title="Toggle ultra-compact floating fretboard window (replaces embedded dock while active)"
              className={`min-h-[36px] px-2.5 lg:px-3 py-1.5 rounded-lg text-xs font-bold border inline-flex items-center gap-1.5 whitespace-nowrap transition ${
                isFloatingFretboardOpen
                  ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)]'
                  : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)] text-[var(--pg-text-main)] hover:border-[var(--pg-border-accent)]'
              }`}
            >
              <PictureInPicture2 className="w-3.5 h-3.5 shrink-0" />
              <span>{isFloatingFretboardOpen ? 'Dock Neck' : 'Float Neck'}</span>
            </button>

            {/* On-Demand Pedal Steel Bridge Trigger */}
            <button
              type="button"
              onClick={() => setIsSteelBridgeOpen(true)}
              className="min-h-[36px] px-2.5 lg:px-3 py-1.5 rounded-lg text-xs font-bold border border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Sliders className="w-3.5 h-3.5 shrink-0" />
              <span>{activeNeck.toUpperCase()} Bridge</span>
            </button>

            {/* Palette & Light/Dark Theme Controls */}
            <select
              aria-label="Luthier Finish"
              value={palette}
              onChange={e => setPalette(e.target.value as ThemePalette)}
              className="hidden lg:block min-h-[36px] whitespace-nowrap min-w-[144px] text-xs px-2.5 py-1.5 rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] text-[var(--pg-text-main)]"
            >
              {PALETTES.map(p => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>

            {wakeSupported && (
              <button
                type="button"
                onClick={() => setWakeLockEnabled(v => !v)}
                className={`hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                  wakeLockEnabled && wakeLocked
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)] text-[var(--pg-text-muted)]'
                }`}
                title="Keep tablet/screen awake in music-stand mode"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{wakeLockEnabled && wakeLocked ? 'Stand Awake' : 'Stand Lock'}</span>
              </button>
            )}

            <button
              type="button"
              aria-label="Toggle Light/Dark Conservatory Theme"
              onClick={() => setThemeMode(prev => (prev === 'dark' ? 'light' : 'dark'))}
              className="p-2 rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] text-[var(--pg-text-main)]"
            >
              {themeMode === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Main Adaptive Workspace Shell */}
        <div className="flex-1 flex min-h-0">
          {/* Desktop Persistent Rail (>=1200px) & iPad Compact Icon Rail (768-1199px) */}
          {!isMobile && (
            <aside
              aria-label="Conservatory Navigation"
              className={`shrink-0 border-r border-[var(--pg-border)] bg-[var(--pg-bg-card)] flex flex-col justify-between p-2.5 ${
                isDesktop ? 'w-60' : 'w-[72px] items-center'
              }`}
            >
              <nav className="space-y-4 w-full overflow-y-auto pr-0.5">
                <div className="space-y-1">
                  {isDesktop && (
                    <div className="px-3 pb-1 text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--pg-text-muted)]">
                      Conservatory Classroom
                    </div>
                  )}
                  {NAV_ITEMS.map(item => {
                    const Icon = item.icon;
                    const isActive = studioPresentation !== 'fullscreen' && activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setStudioPresentation('hidden');
                          setActiveTab(item.id);
                        }}
                        title={item.label}
                        className={`w-full flex items-center ${
                          isDesktop ? 'justify-start px-3 gap-2.5' : 'justify-center px-0'
                        } py-2 rounded-xl text-xs font-semibold transition ${
                          isActive
                            ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold shadow'
                            : 'text-[var(--pg-text-muted)] hover:bg-[var(--pg-bg-elevated)] hover:text-[var(--pg-text-main)]'
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        {isDesktop && <span className="truncate">{item.label}</span>}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-1 pt-2 border-t border-[var(--pg-border)]">
                  {isDesktop && (
                    <div className="px-3 pb-1 text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--pg-accent-amber)] flex items-center justify-between">
                      <span>Pedalgogue Studio</span>
                      <span className="text-[9px] opacity-75">⌥1–8</span>
                    </div>
                  )}
                  {PEDALGOGUE_WORKSTATION_ITEMS.map(ws => {
                    const Icon = ws.icon;
                    const isActive = studioPresentation !== 'hidden' && studioMode === ws.mode;
                    return (
                      <button
                        key={ws.mode}
                        type="button"
                        onClick={() => openPedalgogueWorkstation(ws.mode, 'fullscreen')}
                        title={`${ws.label} (${ws.shortcut})`}
                        className={`w-full flex items-center justify-between ${
                          isDesktop ? 'px-3 gap-2' : 'justify-center px-0'
                        } py-1.5 rounded-xl text-xs font-semibold transition ${
                          isActive
                            ? 'bg-amber-500/20 border border-[var(--pg-border-accent)] text-[var(--pg-accent-amber)] font-bold'
                            : 'text-[var(--pg-text-muted)] hover:bg-[var(--pg-bg-elevated)] hover:text-[var(--pg-text-main)]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className="w-3.5 h-3.5 shrink-0" />
                          {isDesktop && <span className="truncate">{ws.label}</span>}
                        </span>
                        {isDesktop && (
                          <span className="text-[9.5px] font-mono opacity-60 shrink-0">{ws.shortcut}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </nav>

              {isDesktop && (
                <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3 text-[11px] space-y-1.5">
                  <div className="font-bold text-[var(--pg-accent-amber)] truncate">
                    Rank {rankStatus.level}: {rankStatus.title}
                  </div>
                  <div className="text-[var(--pg-text-main)] font-mono font-semibold">
                    Credits: {degreeProgress.earnedCredits} / {TOTAL_MM_CREDITS} cr
                  </div>
                  <div className="text-[var(--pg-text-muted)]">
                    Sandbox: {(masteryState.openSandboxMode ?? true) ? 'ON (All 5 Tiers)' : 'Strict DAG'}
                  </div>
                  <div className="text-[var(--pg-text-muted)]">
                    Goal: {masteryState.dailyDurationMinutes}m · Streak: {masteryState.streakDays}d
                  </div>
                  <div className="text-[var(--pg-text-muted)]">
                    Shortcuts: <span className="font-mono">1–4</span> Voice S/A/T/B
                  </div>
                </div>
              )}

              <div className={`flex ${isDesktop ? 'justify-between items-center px-1' : 'justify-center'} pt-1`}>
                <VersionPatchNotesPill placement="top-right" compact={!isDesktop} />
              </div>
            </aside>
          )}

          {/* Main Conservatory Stage (hidden visually when Full-Screen Pedalgogue Studio is focused) */}
          <main
            className={`flex-1 min-w-0 p-3 sm:p-5 overflow-y-auto ${
              studioPresentation === 'fullscreen' ? 'hidden' : ''
            } ${isMobile ? 'pb-24' : ''}`}
          >
            {statusNotice && (
              <div className="max-w-7xl mx-auto mb-3 rounded-lg border border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] px-3 py-2 text-xs flex items-center justify-between gap-2">
                <span>{statusNotice}</span>
                <button
                  type="button"
                  onClick={() => setStatusNotice(null)}
                  className="text-[11px] font-bold opacity-80 hover:opacity-100"
                >
                  Dismiss
                </button>
              </div>
            )}
            <ClassroomErrorBoundary>
            <React.Suspense
              fallback={
                <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-8 text-center text-xs text-[var(--pg-text-muted)]">
                  Loading conservatory module…
                </div>
              }
            >
            {activeTab === 'satb_studio' && (
              <div className="max-w-7xl mx-auto space-y-4">
                {/* Score & Rule Controls */}
                <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Starter Study Template"
                      value={selectedTemplateId}
                      onChange={e => {
                        const id = e.target.value;
                        if (id === 'blank_satb') {
                          loadScoreWithReset(
                            createEmptySatbScore({
                              title: 'Blank 4-Part Study',
                              keySignature: getKeySignature(activeKey, 'major'),
                              measureCount: 2
                            }),
                            'blank_satb'
                          );
                        } else if (starterScores[id]) {
                          loadScoreWithReset(starterScores[id], id);
                        } else if (id.startsWith('draft_')) {
                          const found = savedDrafts.find(d => d.id === id);
                          if (found) loadScoreWithReset(found, id);
                        }
                      }}
                      className="text-xs px-2.5 py-1.5 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)] text-[var(--pg-text-main)] font-semibold"
                    >
                      <option value="bach_cadence_c">Bach Chorale Cadence (C Maj)</option>
                      <option value="figured_bass_sus_g">Figured Bass 4–3 Suspension (G Maj)</option>
                      <option value="species_1_dorian">1st Species Counterpoint (D Minor)</option>
                      <option value="jazz_drop2_bb">Jazz Drop-2 ii–V–I (Bb Maj)</option>
                      <option value="blank_satb">Blank 4-Part Score</option>
                      {savedDrafts.length > 0 && (
                        <optgroup label="Saved Drafts">
                          {savedDrafts.map(d => (
                            <option key={d.id} value={d.id}>
                              {d.title}
                            </option>
                          ))}
                        </optgroup>
                      )}
                      {selectedTemplateId === 'custom_stage' && (
                        <option value="custom_stage">Workshop / Custom Score</option>
                      )}
                    </select>

                    <select
                      aria-label="Key Signature"
                      value={`${satbScore.keySignature.label}`}
                      onChange={e => {
                        const match = [...MAJOR_KEY_SIGNATURES, ...MINOR_KEY_SIGNATURES].find(
                          ks => ks.label === e.target.value
                        );
                        if (match) {
                          applySatbChange(prev =>
                            transposeOnKeyChange
                              ? transposeSatbScoreToKey(prev, match)
                              : { ...prev, keySignature: match }
                          );
                        }
                      }}
                      className="text-xs px-2.5 py-1.5 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)] text-[var(--pg-text-main)]"
                    >
                      <optgroup label="Major Keys (15)">
                        {MAJOR_KEY_SIGNATURES.map(ks => (
                          <option key={`maj-${ks.fifths}`} value={ks.label}>
                            {ks.label}
                          </option>
                        ))}
                      </optgroup>
                      <optgroup label="Minor Keys (15)">
                        {MINOR_KEY_SIGNATURES.map(ks => (
                          <option key={`min-${ks.fifths}`} value={ks.label}>
                            {ks.label}
                          </option>
                        ))}
                      </optgroup>
                    </select>

                    <button
                      type="button"
                      onClick={() => setTransposeOnKeyChange(v => !v)}
                      title="When enabled, changing Key Signature transposes all written pitches automatically"
                      className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border ${
                        transposeOnKeyChange
                          ? 'bg-[var(--pg-accent-wash)] border-[var(--pg-border-accent)] text-[var(--pg-accent-amber)]'
                          : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)] text-[var(--pg-text-muted)]'
                      }`}
                    >
                      {transposeOnKeyChange ? 'Transpose Notes: On' : 'Key Sig Only'}
                    </button>

                    <label className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)] text-[11px] text-[var(--pg-text-muted)]">
                      <span>BPM</span>
                      <input
                        aria-label="Tempo BPM"
                        type="number"
                        min={40}
                        max={200}
                        value={satbScore.tempoBpm}
                        onChange={e => {
                          const bpm = Math.max(40, Math.min(200, Number(e.target.value) || 76));
                          setSatbScore(prev => ({ ...prev, tempoBpm: bpm }));
                        }}
                        className="w-11 bg-transparent text-xs font-mono font-bold text-[var(--pg-text-main)] focus:outline-none text-right"
                      />
                    </label>

                    <select
                      aria-label="Voice-Leading Rule Profile"
                      value={satbScore.ruleProfile || 'strict_chorale'}
                      onChange={e => {
                        const nextProfile = e.target.value as VoiceLeadingRuleProfile;
                        setSatbScore(prev => ({
                          ...prev,
                          mode: nextProfile.startsWith('species_') ? 'two_voice_counterpoint' : 'satb',
                          ruleProfile: nextProfile
                        }));
                      }}
                      className="text-xs px-2.5 py-1.5 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)] text-[var(--pg-text-main)]"
                    >
                      {RULE_PROFILES.map(rp => (
                        <option key={rp.id} value={rp.id}>
                          {rp.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { stage: 'stage_a_inner_voice', label: 'Stage A: Inner Voice', voice: 'A' },
                        { stage: 'stage_b_figured_bass', label: 'Stage B: Figured Bass', voice: 'S' },
                        { stage: 'stage_c_melody_harmonization', label: 'Stage C: Melody Harm.', voice: 'B' },
                        { stage: 'stage_d_chromatic_jazz', label: 'Stage D: Chromatic/Jazz', voice: 'T' }
                      ] as const
                    ).map(w => (
                      <button
                        key={w.stage}
                        type="button"
                        onClick={() => {
                          loadScoreWithReset(
                            generateScaffoldedSatbExercise(activeKey, w.stage as SatbWorkshopStage),
                            'custom_stage'
                          );
                          setActiveVoice(w.voice);
                          setShowModelGhost(false);
                        }}
                        className="px-2.5 py-1.5 min-h-[44px] md:min-h-0 md:py-1 rounded-md text-[11px] font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] hover:bg-[var(--pg-bg-elevated)]"
                      >
                        {w.label}
                      </button>
                    ))}
                  </div>

                  {/* Analytical Layer Toggles & Export */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(
                      [
                        { label: 'Fig. Bass', active: showFiguredBass, toggle: () => setShowFiguredBass(v => !v) },
                        { label: 'Roman', active: showRomanNumerals, toggle: () => setShowRomanNumerals(v => !v) },
                        { label: 'Slash/NNS', active: showModernNns, toggle: () => setShowModernNns(v => !v) },
                        { label: 'Threads', active: showVoiceThreads, toggle: () => setShowVoiceThreads(v => !v) }
                      ] as const
                    ).map(chip => (
                      <button
                        key={chip.label}
                        type="button"
                        onClick={chip.toggle}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold border ${
                          chip.active
                            ? 'bg-[var(--pg-accent-wash)] border-[var(--pg-border-accent)] text-[var(--pg-accent-amber)]'
                            : 'border-[var(--pg-border)] text-[var(--pg-text-muted)]'
                        }`}
                      >
                        {chip.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        const tonic = satbScore.keySignature.tonic;
                        const pc = ((NATURAL_PC[tonic.letter] + tonic.alter) % 12 + 12) % 12;
                        soundEngine.playVoiceLedCadencePrimer(
                          pc,
                          satbScore.keySignature.mode,
                          'grand_piano'
                        );
                      }}
                      className="px-2.5 py-1 rounded-md text-[11px] font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] inline-flex items-center gap-1"
                    >
                      <Play className="w-3 h-3" /> Cadence Primer
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveDraftSnapshot}
                      className="px-2.5 py-1.5 min-h-[44px] md:min-h-0 md:py-1 rounded-md text-[11px] font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] inline-flex items-center gap-1"
                      title="Save a named snapshot of this SATB draft locally"
                    >
                      <Save className="w-3 h-3" /> Save Draft
                    </button>
                    <button
                      type="button"
                      onClick={() => midiInputRef.current?.click()}
                      className="px-2.5 py-1.5 min-h-[44px] md:min-h-0 md:py-1 rounded-md text-[11px] font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] inline-flex items-center gap-1"
                      title="Import Standard MIDI (.mid) onto the Grand Staff"
                    >
                      <Upload className="w-3 h-3" /> Import .mid
                    </button>
                    <input
                      ref={midiInputRef}
                      type="file"
                      accept=".mid,.midi"
                      className="hidden"
                      onChange={e => {
                        const f = e.target.files?.[0];
                        if (f) void handleImportMidiFile(f);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleExportMidi}
                      className="px-2.5 py-1.5 min-h-[44px] md:min-h-0 md:py-1 rounded-md text-[11px] font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] inline-flex items-center gap-1"
                    >
                      <Download className="w-3 h-3" /> SATB .mid
                    </button>
                    <ConceptSendMenu
                      compact
                      payload={{
                        kind: 'progression',
                        title: satbScore.title || `SATB Score (${activeKey})`,
                        root: activeKey,
                        keyCenter: activeKey,
                        bpm: satbScore.tempoBpm,
                        satbScore,
                        sourceLabel: '4-Part SATB Studio'
                      }}
                    />
                  </div>
                </div>

                {/* Grand Staff + Diagnostic Inspector Adaptive Grid */}
                <div className={`grid gap-4 ${isDesktop ? 'grid-cols-12' : 'grid-cols-1'}`}>
                  <div className={isDesktop ? 'col-span-8' : 'col-span-1'}>
                    <SatbGrandStaffEngraver
                      score={satbScore}
                      diagnostics={diagnosticReport.diagnostics}
                      activeVoice={activeVoice}
                      onActiveVoiceChange={setActiveVoice}
                      selectedTick={selectedTick}
                      onSelectTick={setSelectedTick}
                      accidentalInput={accidentalInput}
                      onAccidentalInputChange={setAccidentalInput}
                      durationTicks={durationTicks}
                      onDurationTicksChange={setDurationTicks}
                      showFiguredBass={showFiguredBass}
                      showRomanNumerals={showRomanNumerals}
                      showModernNns={showModernNns}
                      showVoiceThreads={showVoiceThreads}
                      showModelGhost={showModelGhost}
                      onToggleModelGhost={() => setShowModelGhost(v => !v)}
                      paperMode={themeMode === 'light'}
                      viewportClass={viewportClass}
                      onPlaceNote={handlePlaceNote}
                      onDeleteNote={handleDeleteNote}
                      onInsertRest={handleInsertRest}
                      onToggleTie={handleToggleTie}
                      onAddMeasure={() => applySatbChange(addMeasureToSatbScore)}
                      onRemoveMeasure={() => applySatbChange(removeLastMeasureFromSatbScore)}
                      onUndo={handleUndo}
                      onRedo={handleRedo}
                      canUndo={undoStack.length > 0}
                      canRedo={redoStack.length > 0}
                      gridTicks={gridTicks}
                      onGridTicksChange={setGridTicks}
                      onSelectDiagnostic={handleSelectDiagnostic}
                      onDemonstrateOnSteel={tick => {
                        setSelectedTick(tick);
                        setIsSteelBridgeOpen(true);
                      }}
                    />
                  </div>

                  {/* Voice-Leading Diagnostic Inspector */}
                  <div
                    className={`${isDesktop ? 'col-span-4' : 'col-span-1'} luthier-surface rounded-xl border border-[var(--pg-border)] p-3.5 flex flex-col gap-3`}
                  >
                    <div className="flex items-center justify-between border-b border-[var(--pg-border)] pb-2.5">
                      <div>
                        <h2 className="text-sm font-bold">Voice-Leading Diagnostics</h2>
                        <p className="text-[11px] text-[var(--pg-text-muted)]">
                          Rule Set: {RULE_PROFILES.find(r => r.id === diagnosticReport.profile)?.label}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-extrabold font-mono text-[var(--pg-accent-amber)]">
                          {diagnosticReport.scorePct}%
                        </div>
                        <div className="text-[10px] text-[var(--pg-text-muted)]">
                          {diagnosticReport.errorCount} err · {diagnosticReport.warningCount} warn
                        </div>
                      </div>
                    </div>

                    <div className="conservatory-scroll space-y-2 max-h-[360px] overflow-y-auto pr-1">
                      {diagnosticReport.diagnostics.length === 0 ? (
                        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200 space-y-2.5">
                          <div className="flex items-start gap-2">
                            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
                            <div>
                              <div className="font-bold">Clean Conservatory Voice Leading</div>
                              <p className="text-[11px] opacity-85 mt-0.5">
                                Zero parallel 5ths/8ves, proper spacing, and clean tendency-tone resolutions under this rule profile.
                              </p>
                            </div>
                          </div>
                          {(() => {
                            const submitKey = `${satbScore.id}_${satbScore.keySignature.label}`;
                            const alreadySubmitted = Boolean(satbSubmittedKeys[submitKey]);
                            return (
                              <button
                                type="button"
                                disabled={alreadySubmitted}
                                onClick={() => {
                                  if (alreadySubmitted) return;
                                  setSatbSubmittedKeys(prev => ({ ...prev, [submitKey]: true }));
                                  const tier: 3 | 4 = satbScore.ruleProfile?.startsWith('species_') ? 3 : 4;
                                  updateMastery(
                                    recordConceptKeyAttempt(masteryState, {
                                      conceptId: `tier_${tier}_core`,
                                      tier,
                                      keyCenter: activeKey,
                                      isCorrect: true
                                    })
                                  );
                                  setStatusNotice(`Logged clean realization mastery in ${activeKey}!`);
                                }}
                                className="luthier-btn-primary w-full py-1.5 rounded-lg text-[11px] font-bold disabled:opacity-50"
                              >
                                {alreadySubmitted ? 'Logged to Mastery Ledger ✓' : 'Submit Clean Realization to Mastery'}
                              </button>
                            );
                          })()}
                        </div>
                      ) : (
                        diagnosticReport.diagnostics.map(d => {
                          const Icon =
                            d.severity === 'error'
                              ? AlertCircle
                              : d.severity === 'warning'
                              ? AlertTriangle
                              : Sparkles;
                          const colorCls =
                            d.severity === 'error'
                              ? 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                              : d.severity === 'warning'
                              ? 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                              : 'border-sky-500/40 bg-sky-500/10 text-sky-200';
                          return (
                            <button
                              key={d.id}
                              type="button"
                              onClick={() => handleSelectDiagnostic(d)}
                              className={`w-full text-left rounded-xl border p-2.5 text-xs transition hover:brightness-110 ${colorCls}`}
                            >
                              <div className="font-bold flex items-center gap-1.5">
                                <Icon className="w-3.5 h-3.5 shrink-0" />
                                <span>{d.title}</span>
                              </div>
                              <p className="text-[11px] opacity-90 mt-1 leading-relaxed">
                                {d.explanation}
                              </p>
                              <div className="text-[10px] opacity-70 mt-1 font-mono">
                                {d.sourceCitation}
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'today' && (
              <div className="max-w-5xl mx-auto space-y-4">
                <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="text-lg font-bold">Daily Conservatory Session</h1>
                    <p className="text-xs text-[var(--pg-text-muted)]">
                      {dailySession.fatigueGuardrailNote}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] text-xs font-mono">
                      <Clock className="w-3.5 h-3.5 text-[var(--pg-accent-amber)]" />
                      <span>
                        {String(Math.floor(sessionSeconds / 60)).padStart(2, '0')}:
                        {String(sessionSeconds % 60).padStart(2, '0')}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSessionRunning(r => !r)}
                        className="px-1.5 py-0.5 rounded bg-[var(--pg-bg-elevated)] font-sans text-[11px] font-bold"
                      >
                        {sessionRunning ? 'Pause' : 'Start'}
                      </button>
                      {sessionSeconds > 0 && (
                        <button
                          type="button"
                          onClick={handleLogStudySprint}
                          className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-sans text-[11px] font-bold"
                        >
                          Log
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {([30, 45, 60] as const).map(mins => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => updateMastery({ ...masteryState, dailyDurationMinutes: mins })}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                          masteryState.dailyDurationMinutes === mins
                            ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                            : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)] text-[var(--pg-text-main)]'
                        }`}
                      >
                        {mins} min
                      </button>
                    ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {dailySession.blocks.map(block => (
                    <div
                      key={block.phase}
                      className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-mono font-bold text-[var(--pg-accent-amber)]">
                            {block.minutes} MIN
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)] font-mono text-[11px]">
                            Key: {block.targetKey}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold">{block.title}</h3>
                        <p className="text-xs text-[var(--pg-text-muted)] leading-relaxed">
                          {block.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab(block.destinationTab)}
                        className="luthier-btn-primary w-full py-2 rounded-lg text-xs font-bold"
                      >
                        Enter Phase →
                      </button>
                    </div>
                  ))}
                </div>

                {/* M.M. Degree & Rank Summary Strip */}
                <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="px-2.5 py-1 rounded-lg bg-[var(--pg-accent-wash)] border border-[var(--pg-border-accent)] font-bold text-[var(--pg-accent-amber)]">
                      Rank {rankStatus.level}: {rankStatus.title}
                    </span>
                    <span className="font-mono font-bold">
                      {degreeProgress.earnedCredits} / {TOTAL_MM_CREDITS} M.M. Credits
                    </span>
                    <span className="text-[var(--pg-text-muted)]">
                      Open Sandbox: {(masteryState.openSandboxMode ?? true) ? 'ON' : 'OFF'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('degree')}
                    className="luthier-btn-primary px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <GraduationCap className="w-3.5 h-3.5" />
                    <span>M.M. Degree &amp; Tier Test-Out →</span>
                  </button>
                </div>

                {/* 12-Key Fluency Grid */}
                <div className="luthier-surface rounded-xl border border-[var(--pg-border)] p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-bold">12-Key Fluency & Turnover Map</h2>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-[var(--pg-text-muted)]">
                        Active Cycle: {masteryState.activeCycle.replace(/_/g, ' ')}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const md = generateConservatoryDiaryMarkdown(masteryState);
                          const blob = new Blob([md], { type: 'text/markdown' });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement('a');
                          a.href = url;
                          a.download = `conservatory_study_diary_${new Date().toISOString().slice(0, 10)}.md`;
                          a.click();
                          URL.revokeObjectURL(url);
                        }}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] inline-flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" /> Export Diary (.md)
                      </button>
                      <button
                        type="button"
                        onClick={handleExportFullBackup}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] inline-flex items-center gap-1"
                      >
                        <Download className="w-3 h-3" /> Backup (.json)
                      </button>
                      <button
                        type="button"
                        onClick={() => backupInputRef.current?.click()}
                        className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] inline-flex items-center gap-1"
                      >
                        <Upload className="w-3 h-3" /> Restore
                      </button>
                      <input
                        ref={backupInputRef}
                        type="file"
                        accept=".json,application/json"
                        className="hidden"
                        onChange={e => {
                          const f = e.target.files?.[0];
                          if (f) void handleImportFullBackup(f);
                          e.target.value = '';
                        }}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-12 gap-2">
                    {ALL_12_CONSERVATORY_KEYS.map(k => {
                      const isCurrent = k === activeKey;
                      const keyNodes = Object.values(masteryState.nodes).filter(n => n.keyCenter === k);
                      const masteredCount = keyNodes.filter(n => n.status === 'phased_out_mastered').length;
                      return (
                        <button
                          key={k}
                          type="button"
                          onClick={() => {
                            const seq =
                              masteryState.activeCycle === 'random'
                                ? ALL_12_CONSERVATORY_KEYS
                                : ROOT_MOTION_SEQUENCES[masteryState.activeCycle] || ALL_12_CONSERVATORY_KEYS;
                            const idx = seq.indexOf(k);
                            if (idx >= 0) {
                              updateMastery({ ...masteryState, activeKeyIndex: idx });
                            } else {
                              const fIdx = ALL_12_CONSERVATORY_KEYS.indexOf(k);
                              updateMastery({
                                ...masteryState,
                                activeCycle: 'cycle_of_5ths',
                                activeKeyIndex: fIdx >= 0 ? fIdx : 0
                              });
                            }
                          }}
                          className={`rounded-lg border p-2 min-h-[44px] text-center font-mono text-xs font-bold transition hover:border-[var(--pg-border-accent)] ${
                            isCurrent
                              ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] text-[var(--pg-accent-amber)]'
                              : masteredCount > 0
                              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                              : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] text-[var(--pg-text-main)]'
                          }`}
                          title={`Switch active key to ${k}${keyNodes.length > 0 ? ` (${keyNodes.length} practiced)` : ''}`}
                        >
                          <div>{k}</div>
                          {keyNodes.length > 0 && (
                            <div className="text-[9px] font-normal opacity-80">
                              {masteredCount}/{keyNodes.length}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'degree' && (
              <DegreeConstellationView
                masteryState={masteryState}
                onUpdateMastery={updateMasteryFunctional}
                onOpenCourse={handleOpenCourse}
                onOpenCourseSandbox={courseId => handleLaunchCourseRoute(resolveCourseSandboxRoute(courseId))}
                onOpenSteelForCourse={handleOpenSteelForCourse}
                focusCapstoneToken={focusCapstoneToken}
                activeNeck={activeNeck}
              />
            )}

            {activeTab === 'course_classroom' && (
              <CourseClassroomView
                activeKey={activeKey}
                activeCourseId={activeCourseId}
                onSelectCourse={setActiveCourseId}
                onLaunchCourseSandbox={handleLaunchCourseRoute}
                onOpenScoreInSatbStudio={score => {
                  setSelectedTemplateId('custom_stage');
                  setSatbScore(score);
                  setSelectedTick(0);
                  setActiveTab('satb_studio');
                }}
                onDemonstrateVoicesOnSteel={voices => {
                  setSteelBridgeVoicesOverride(voices);
                  setIsSteelBridgeOpen(true);
                }}
                masteryState={masteryState}
                onUpdateMastery={updateMasteryFunctional}
                onRecordAttempt={params => {
                  updateMastery(recordConceptKeyAttempt(masteryState, params));
                }}
                activeNeck={activeNeck}
                onNeckChange={setActiveNeck}
                copedentMap={copedentMap}
                activePresetKeys={activePresetKeys}
                onSelectPresetKey={handleSelectPresetKey}
                onOpenCopedentModal={() => setIsCopedentModalOpen(true)}
                onOpenSweetenedTuner={() => setIsSweetenedTunerOpen(true)}
                onOpenDriveLibrary={() => setIsDriveLibraryOpen(true)}
              />
            )}

            {activeTab === 'form_lab' && (
              <FormAndReductionView
                activeKey={activeKey}
                initialSubMode={formSubMode}
                onOpenScoreInSatbStudio={score => {
                  setSelectedTemplateId('custom_stage');
                  setSatbScore(score);
                  setSelectedTick(0);
                  setActiveTab('satb_studio');
                }}
                onRecordAttempt={params => {
                  updateMastery(recordConceptKeyAttempt(masteryState, params));
                }}
                onDemonstrateVoicesOnSteel={voices => {
                  setSteelBridgeVoicesOverride(voices);
                  setIsSteelBridgeOpen(true);
                }}
              />
            )}

            {activeTab === 'ear_lab' && (
              <EarLabView
                activeKey={activeKey}
                viewportClass={viewportClass}
                activeNeck={activeNeck}
                initialTab={earSubTab}
                onAwardXp={xp => updateMasteryFunctional(prev => awardConservatoryXp(prev, xp))}
                onRecordAttempt={params => {
                  updateMastery(recordConceptKeyAttempt(masteryState, params));
                }}
                onDemonstrateVoicesOnSteel={voices => {
                  setSteelBridgeVoicesOverride(voices);
                  setIsSteelBridgeOpen(true);
                }}
              />
            )}
            </React.Suspense>
            </ClassroomErrorBoundary>
          </main>

          {/* Unified Pedalgogue Studio Workbench Host (Persistent Fullscreen OR Slide-Over Split Drawer) */}
          {studioMounted && (
            <>
              {studioPresentation === 'drawer' && (
                <div
                  aria-hidden="true"
                  onClick={() => setStudioPresentation('hidden')}
                  className="fixed inset-0 z-30 bg-black/55 backdrop-blur-[2px]"
                />
              )}
              <section
                aria-label="Pedalgogue Studio Workbench"
                className={
                  studioPresentation === 'fullscreen'
                    ? 'flex-1 min-w-0 overflow-y-auto bg-[var(--pg-bg-deep)]'
                    : studioPresentation === 'drawer'
                    ? 'fixed right-0 top-0 bottom-0 z-40 w-[96vw] lg:w-[86vw] xl:w-[78vw] max-w-6xl bg-[var(--pg-bg-deep)] border-l border-[var(--pg-border-accent)] shadow-2xl flex flex-col overflow-hidden'
                    : 'hidden'
                }
              >
                {/* Persistent Sticky Studio Toolbar (Workstation Pills + Split/Full Toggle) */}
                <div className="sticky top-0 z-20 border-b border-[var(--pg-border)] bg-[var(--pg-header-bg)] backdrop-blur-md px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div className="flex flex-wrap items-center gap-1">
                    {PEDALGOGUE_WORKSTATION_ITEMS.map(ws => {
                      const Icon = ws.icon;
                      const active = studioMode === ws.mode;
                      return (
                        <button
                          key={ws.mode}
                          type="button"
                          onClick={() => {
                            setStudioMode(ws.mode);
                            studioBridgeRef.current?.setActiveMode(ws.mode);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 border transition ${
                            active
                              ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                              : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)] text-[var(--pg-text-muted)] hover:text-[var(--pg-text-main)]'
                          }`}
                        >
                          <Icon className="w-3 h-3" />
                          <span>{ws.shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setStudioPresentation(p => (p === 'fullscreen' ? 'drawer' : 'fullscreen'))
                      }
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-[var(--pg-border)] bg-[var(--pg-bg-card)] inline-flex items-center gap-1"
                    >
                      {studioPresentation === 'fullscreen' ? (
                        <>
                          <Minimize2 className="w-3 h-3" /> Split Over Lesson
                        </>
                      ) : (
                        <>
                          <Maximize2 className="w-3 h-3" /> Expand Full Studio
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setStudioPresentation('hidden')}
                      className="luthier-btn-primary px-3 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1"
                    >
                      <X className="w-3 h-3" /> Back to Conservatory
                    </button>
                  </div>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto">
                  <React.Suspense
                    fallback={
                      <div className="p-8 text-center text-xs font-mono text-[var(--pg-text-muted)]">
                        Loading Pedalgogue Studio workstation…
                      </div>
                    }
                  >
                    <PedalgogueStudioApp
                      embedded
                      isVisible={studioPresentation !== 'hidden'}
                      externalNeck={activeNeck}
                      onExternalNeckChange={setActiveNeck}
                      externalRootNote={activeKey}
                      externalTheme={themeMode}
                      externalPalette={palette}
                      externalCopedentMap={copedentMap}
                      onExternalCopedentMapChange={setCopedentMap}
                      externalMode={studioMode}
                      onExternalModeChange={setStudioMode}
                      bridgeApiRef={studioBridgeRef}
                    />
                  </React.Suspense>
                </div>
              </section>
            </>
          )}
        </div>

        {/* Mobile Persistent Bottom Thumb Navigation (<768px) */}
        {isMobile && (
          <nav
            aria-label="Mobile Conservatory Navigation"
            className="fixed bottom-0 inset-x-0 z-30 border-t border-[var(--pg-border)] bg-[var(--pg-header-bg)] backdrop-blur-md grid grid-cols-7 px-0.5 pt-1"
            style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom))' }}
          >
            {NAV_ITEMS.map(item => {
              const Icon = item.icon;
              const isActive = studioPresentation === 'hidden' && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setStudioPresentation('hidden');
                    setActiveTab(item.id);
                  }}
                  className={`flex flex-col items-center justify-center min-h-[44px] py-1 rounded-lg text-[10px] font-semibold leading-tight ${
                    isActive ? 'text-[var(--pg-accent-amber)]' : 'text-[var(--pg-text-muted)]'
                  }`}
                >
                  <Icon className="w-4 h-4 mb-0.5" />
                  <span className="truncate max-w-full">{item.shortLabel}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                if (studioPresentation === 'hidden') {
                  openPedalgogueWorkstation(studioMode, 'fullscreen');
                } else {
                  setStudioPresentation('hidden');
                }
              }}
              className={`flex flex-col items-center justify-center min-h-[44px] py-1 rounded-lg text-[10px] font-bold leading-tight ${
                studioPresentation !== 'hidden' ? 'text-[var(--pg-accent-amber)]' : 'text-amber-300'
              }`}
            >
              <Compass className="w-4 h-4 mb-0.5" />
              <span className="truncate max-w-full">Studio</span>
            </button>
          </nav>
        )}

        {/* Mobile Key, Cycle & Finish Bottom Sheet */}
        {isMobileSettingsOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Key, 12-Key Cycle and Luthier Finish"
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end justify-center sm:hidden"
            onClick={() => setIsMobileSettingsOpen(false)}
          >
            <div
              className="luthier-surface w-full rounded-t-2xl border-t border-[var(--pg-border)] p-4 space-y-4 shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">Key Center & Studio Finish</h3>
                <button
                  type="button"
                  onClick={() => setIsMobileSettingsOpen(false)}
                  aria-label="Close Studio Settings"
                  className="p-2 rounded-lg border border-[var(--pg-border)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[var(--pg-text-muted)]">12-Key Cycle & Tonic</div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Mobile 12-Key Cycle"
                    value={masteryState.activeCycle}
                    onChange={e =>
                      updateMastery({ ...masteryState, activeCycle: e.target.value as RootMotionCycle })
                    }
                    className="flex-1 text-xs px-3 py-2.5 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)]"
                  >
                    <option value="cycle_of_5ths">Cycle of 5ths</option>
                    <option value="chromatic">Chromatic</option>
                    <option value="whole_step">Whole-Steps</option>
                    <option value="minor_3rds">Minor 3rds</option>
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      updateMastery({
                        ...masteryState,
                        activeKeyIndex: (masteryState.activeKeyIndex + 1) % 12
                      })
                    }
                    className="luthier-btn-primary px-3.5 py-2.5 rounded-lg text-xs font-bold"
                  >
                    Next ({activeKey}) →
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                <div className="text-xs font-semibold text-[var(--pg-text-muted)]">Luthier Room Finish</div>
                <div className="grid grid-cols-2 gap-2">
                  {PALETTES.map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPalette(p.id)}
                      className={`px-3 py-2.5 rounded-lg text-xs font-bold border text-left ${
                        palette === p.id
                          ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                          : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* On-Demand Pedal Steel Cognitive Bridge */}
        <React.Suspense fallback={null}>
          {isSteelBridgeOpen && (
            <PedalSteelBridgeDrawer
              isOpen={isSteelBridgeOpen}
              onClose={() => {
                setIsSteelBridgeOpen(false);
                setSteelBridgeVoicesOverride(null);
              }}
              voices={steelBridgeVoicesOverride || selectedSliceVoices}
              score={satbScore}
              activeNeck={activeNeck}
              onNeckChange={setActiveNeck}
              copedentMap={copedentMap}
              activePresetKeys={activePresetKeys}
              onSelectPresetKey={handleSelectPresetKey}
              onOpenCopedentModal={() => setIsCopedentModalOpen(true)}
              viewportClass={viewportClass}
            />
          )}
        </React.Suspense>

        {/* Custom Copedent Studio Modal (supports any custom copedent & tuning) */}
        <React.Suspense fallback={null}>
          {isCopedentModalOpen && (
            <CopedentStudioModal
              isOpen={isCopedentModalOpen}
              onClose={() => setIsCopedentModalOpen(false)}
              neck={activeNeck}
              copedentData={copedentMap[activeNeck]}
              copedentMap={copedentMap}
              onSaveCopedent={handleSaveCopedent}
              onResetCopedent={handleResetCopedent}
            />
          )}
        </React.Suspense>

        {/* Live Sweetened JI Acoustics Tuner (THEO 101 Unit 1 Bridge) */}
        <React.Suspense fallback={null}>
          {isSweetenedTunerOpen && tunerPsgInstance && (
            <SweetenedTunerModal
              isOpen={isSweetenedTunerOpen}
              onClose={() => setIsSweetenedTunerOpen(false)}
              psg={tunerPsgInstance}
              rootNote={activeKey}
            />
          )}
        </React.Suspense>

        {/* Appendix A: 70-Source Google Drive Theory Library Drawer */}
        <React.Suspense fallback={null}>
          {isDriveLibraryOpen && (
            <DriveLibraryDrawer
              isOpen={isDriveLibraryOpen}
              onClose={() => setIsDriveLibraryOpen(false)}
              onJumpToCourse={courseId => {
                setActiveCourseId(courseId);
                setActiveTab('course_classroom');
              }}
            />
          )}
        </React.Suspense>
        {/* Draggable, Resizable Floating Pedal Steel Reference Window */}
        <React.Suspense fallback={null}>
          {isFloatingFretboardOpen && studioPresentation !== 'fullscreen' && (
            <FloatingFretboardWindow
              isOpen={isFloatingFretboardOpen}
              onClose={() => setIsFloatingFretboardOpen(false)}
              activeNeck={activeNeck}
              onNeckChange={setActiveNeck}
              copedentMap={copedentMap}
              activePresetKeys={activePresetKeys}
              onSelectPresetKey={(neck, key) => {
                setActivePresetKeys(prev => ({ ...prev, [neck]: key }));
                const preset = COPEDENT_PRESETS[key];
                if (preset) {
                  setCopedentMap(prev => ({ ...prev, [neck]: preset.data }));
                }
              }}
              onOpenCopedentModal={() => setIsCopedentModalOpen(true)}
              activeKey={activeKey}
            />
          )}
        </React.Suspense>

        {/* Conservatory Right-Click / Touch Long-Press Universal Context Menu */}
        <ConservatoryContextMenu
          disabled={studioPresentation !== 'hidden'}
          externalMenuRequest={manualContextMenu}
        />
      </div>
    </ThemeContext.Provider>
    </ConservatoryStudioBusContext.Provider>
  );
};
