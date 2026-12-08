import React from 'react';
import { Volume2, Plus, ChevronLeft, ChevronRight, Play, Square, ChevronDown, Send, RotateCcw, Sliders, Minimize2, Maximize2 } from 'lucide-react';
import {
  FretboardView,
  GripCandidate,
  MarkerStyle,
  MobileFretboardMode,
  NeckType,
  NoteCellData,
  ProgressionPathStep,
  QuizFretboardCellBadge,
  QuizFretboardConfig,
  ScaleView,
  WorkstationMode
} from '../types/pedalSteel';
import {
  FRET_MARKERS,
  SUIT_INLAY_MAP,
  getRealisticFretWidths,
  Note,
  PedalSteelGuitar,
  Scale,
  BARRY_HARRIS_STRING_GROUPS,
  HARMONIZED_TRACK_STRING_SETS,
  FULL_NECK_SKELETON_PRESETS,
  findHarmonizedScaleTracks,
  buildBarryHarris4NotePathway,
  buildDiatonic7th4NotePathway,
  buildFullNeckDiagonalPathways,
  getScaleDiagonalOctaveOptions,
  DiagonalOctaveId,
  resolveBarryHarrisScaleVariant,
  getScaleDisplayName,
  buildInfiniteHarmonizedScaleMap,
  buildScaleRunTopologies,
  ScaleRunTopologyMode,
  ScaleRunMechanicsMode
} from '../utils/musicTheory';
import { soundEngine } from '../services/soundEngine';
import { COPEDENT_PRESETS } from '../constants/copedents';
import { useViewportClampedPopover } from '../utils/popoverPosition';
import { LiveAudioStatusPill } from './LiveAudioStatusPill';
import { useStudioActionRegistry } from '../contexts/StudioContexts';
import { SWEET_SPOT_FRETS } from '../utils/mobileUxEngine';
import {
  buildCopedentMechanicalRack,
  resolveRackMechanismToggleKey
} from '../utils/copedentRackEngine';
import {
  computePocketGhostPullMap,
  isStructuralScaleRole
} from '../utils/scaleMapsEngine';
import {
  FretboardCameraState,
  TouchPanAxisLock,
  ViewportDimensions,
  clampCameraPan,
  clampCameraScale,
  clampValue,
  computeFocalPointZoom,
  computeFretboardTouchAction,
  computePinchZoomPan,
  computeStaticStickyColumnLayout,
  computeStaticStickyHeaderLayout,
  computeStickyColumnCounterOffset,
  computeWheelTargetScale,
  interpolateCameraState,
  resolveFretboardZoomTier,
  resolveTouchPanGesture
} from '../utils/fretboardCameraEngine';
import {
  TouchStrumTrackerState,
  createTouchStrumTracker,
  evaluateStrumCrossing,
  isPinchSpreadExceeded,
  resolveStrumTargetForString,
  shouldStartHighlightedStrum
} from '../utils/fretboardTouchPlayEngine';

interface FretboardProps {
  currentNeck: NeckType;
  psg: PedalSteelGuitar;
  activeMode: WorkstationMode;
  musicalObject: any;
  highlightedFret: number;
  highlightedPocketFrets: number[];
  activeGripOverride: GripCandidate | null;
  selectedStrings: Record<number, number>;
  mutedStrings: Set<number>;
  fbView: FretboardView;
  fbMaxFret: number;
  isMobileMode: boolean;
  mobileFretboardMode: MobileFretboardMode;
  markerStyle?: MarkerStyle;
  onFretClick: (fret: number, ev?: { altKey?: boolean; shiftKey?: boolean }) => void;
  onCellClick: (stringIdx: number, fret: number, cellData: NoteCellData) => void;
  onToggleStringMute: (stringIdx: number) => void;
  onFbViewChange: (view: FretboardView) => void;
  onFbMaxFretChange: (max: number) => void;
  onMobileFretboardModeChange: (mode: MobileFretboardMode) => void;
  onStrumGrip: () => void;
  onStampToTab: () => void;
  onTransportToGripLab?: () => void;
  onTransportToChords?: () => void;
  onTransportToProgression?: () => void;
  onTransportToChart?: () => void;
  progressionCount?: number;
  tabStepCount?: number;
  isAudioPlayingPulse?: boolean;
  liveAudioText?: string;
  isCollapsed?: boolean;
  onToggleCollapsed?: () => void;
  progressionSteps?: ProgressionPathStep[];
  selectedProgressionIdx?: number;
  isProgressionPlaying?: boolean;
  onSelectProgressionStep?: (idx: number) => void;
  onToggleProgressionPlay?: () => void;
  onClearGrip?: () => void;
  quizConfig?: QuizFretboardConfig | null;
  activePresetKey?: string;
  onSelectPresetKey?: (key: string) => void;
  onPedalToggle?: (mech: string) => void;
  onReleaseAllMechs?: () => void;
  onOpenCopedentStudio?: () => void;
  isSlimNeck?: boolean;
  hideTopControls?: boolean;
  onToggleSlimNeck?: () => void;
  onClearPocketSpotlight?: () => void;
  scaleSpotlightRoles?: Set<string> | null;
  onClearScaleSpotlightRoles?: () => void;
  onScaleSpotlightRolesChange?: (roles: Set<string> | null) => void;
  scaleView?: ScaleView;
  harmonizedStrings?: string;
  onHarmonizedStringsChange?: (str: string) => void;
  fourStrEngine?: 'bh6dim' | 'diatonic7th';
  onFourStrEngineChange?: (engine: 'bh6dim' | 'diatonic7th') => void;
  onSelectGrip?: (grip: GripCandidate) => void;
  onStampGripToTab?: (grip: GripCandidate, label?: string) => void;
  onStampScaleRunToTab?: (grips: { grip: GripCandidate; label: string }[], summaryToastLabel: string) => void;
  onStampGripToChart?: (grip: GripCandidate, label?: string) => void;
  onSendGripToProgression?: (grip: GripCandidate, label?: string) => void;
  onPlayHarmonizedPathway?: (steps: any[], scaleObj: Scale) => void;
}

export const Fretboard: React.FC<FretboardProps> = ({
  currentNeck,
  psg,
  activeMode,
  musicalObject,
  highlightedFret,
  highlightedPocketFrets,
  activeGripOverride,
  selectedStrings,
  mutedStrings,
  fbView,
  fbMaxFret,
  isMobileMode,
  mobileFretboardMode,
  markerStyle = 'suits',
  onFretClick,
  onCellClick,
  onToggleStringMute,
  onFbViewChange,
  onFbMaxFretChange,
  onMobileFretboardModeChange,
  onStrumGrip,
  onStampToTab,
  onTransportToGripLab,
  onTransportToChords,
  onTransportToProgression,
  onTransportToChart,
  progressionCount = 0,
  tabStepCount = 0,
  isAudioPlayingPulse = false,
  liveAudioText: _liveAudioText = '',
  isCollapsed = false,
  onToggleCollapsed,
  progressionSteps,
  selectedProgressionIdx = 0,
  isProgressionPlaying = false,
  onSelectProgressionStep,
  onToggleProgressionPlay,
  onClearGrip,
  quizConfig = null,
  activePresetKey,
  onSelectPresetKey,
  onPedalToggle,
  onReleaseAllMechs,
  onOpenCopedentStudio,
  isSlimNeck,
  hideTopControls = false,
  onToggleSlimNeck,
  onClearPocketSpotlight,
  scaleSpotlightRoles = null,
  onClearScaleSpotlightRoles,
  onScaleSpotlightRolesChange,
  scaleView = 'pockets',
  harmonizedStrings = '2,4',
  onHarmonizedStringsChange,
  fourStrEngine = 'bh6dim',
  onFourStrEngineChange,
  onSelectGrip,
  onStampGripToTab,
  onStampScaleRunToTab,
  onStampGripToChart,
  onSendGripToProgression,
  onPlayHarmonizedPathway
}) => {
  const actionRegistry = useStudioActionRegistry();
  const isGripAnalyzer = activeMode === 'gripanalyzer';
  const isProgressionMode = activeMode === 'progression';
  const isChartMode = activeMode === 'nnschart';
  const isTabMode = activeMode === 'tabwriter';
  const isQuizMode = activeMode === 'quiz' || Boolean(quizConfig);
  const isBlindQuiz = Boolean(isQuizMode && quizConfig?.blindMode && !quizConfig?.isAnswered);
  const isSequenceMode = isProgressionMode || isChartMode || isTabMode;
  const numStrings = psg.notes.length;

  const [isSendMenuOpen, setIsSendMenuOpen] = React.useState(false);
  const sendMenuRef = React.useRef<HTMLDivElement | null>(null);
  const sendMenuPopoverStyle = useViewportClampedPopover(sendMenuRef, isSendMenuOpen, 256, 12, 'right');
  const [pluckedCellKey, setPluckedCellKey] = React.useState<string | null>(null);
  const [isStrummingVisual, setIsStrummingVisual] = React.useState<boolean>(false);
  const [internalSlimNeck, setInternalSlimNeck] = React.useState<boolean>(() => {
    try {
      const raw = localStorage.getItem('pedalgogue_slim_neck');
      if (raw !== null) return raw === '1' || raw === 'true';
    } catch (e) {}
    return Boolean(isMobileMode) || activeMode === 'tabwriter' || activeMode === 'quiz';
  });

  const effectiveSlimNeck = isSlimNeck !== undefined ? isSlimNeck : internalSlimNeck;
  const handleToggleSlimNeck = () => {
    if (onToggleSlimNeck) {
      onToggleSlimNeck();
    } else {
      setInternalSlimNeck(prev => {
        const next = !prev;
        try {
          localStorage.setItem('pedalgogue_slim_neck', next ? '1' : '0');
        } catch (e) {}
        return next;
      });
    }
  };

  const rack = React.useMemo(() => buildCopedentMechanicalRack(psg), [psg]);
  const presetsForNeck = React.useMemo(
    () => Object.entries(COPEDENT_PRESETS).filter(([, p]) => p.neck === currentNeck),
    [currentNeck]
  );

  // Mobile Ergonomics State: Pin Neck to Top (defaults to false so all 10 strings fit unclipped), Compact Strings, Vertical String Order, and Swipeable Pocket Start Fret
  const [isPinnedMobile, setIsPinnedMobile] = React.useState<boolean>(false);
  const [isCompactStringsMobile, setIsCompactStringsMobile] = React.useState<boolean>(false);
  const [verticalStringOrder, setVerticalStringOrder] = React.useState<'bass_left' | 'high_left'>('bass_left');
  const [pocketStartFret, setPocketStartFret] = React.useState<number>(() => {
    const center = Math.max(0, Math.min(24, highlightedFret || 0));
    return Math.max(0, Math.min(19, center - 2));
  });

  const scrollContainerRef = React.useRef<HTMLDivElement | null>(null);
  const zoomCanvasRef = React.useRef<HTMLDivElement | null>(null);
  const stickyColRef = React.useRef<HTMLTableColElement | null>(null);
  const pointerStartRef = React.useRef<{ x: number; y: number } | null>(null);
  const touchSlopExceededRef = React.useRef<boolean>(false);
  const pocketSwipeStartRef = React.useRef<{
    x: number;
    y: number;
    startFret: number;
    axisLock: TouchPanAxisLock;
  } | null>(null);
  const fretboardTableRef = React.useRef<HTMLTableElement | null>(null);
  const neckViewRef = React.useRef<HTMLDivElement | null>(null);
  const [isNeckViewPopoverOpen, setIsNeckViewPopoverOpen] = React.useState<boolean>(false);
  const neckViewPopoverStyle = useViewportClampedPopover(neckViewRef, isNeckViewPopoverOpen, 280, 10, 'right');

  React.useEffect(() => {
    if (!isNeckViewPopoverOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (neckViewRef.current && !neckViewRef.current.contains(e.target as Node)) {
        setIsNeckViewPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isNeckViewPopoverOpen]);

  const isMobileVerticalMode = isMobileMode && mobileFretboardMode === 'vertical';

  const [fbZoom, setFbZoom] = React.useState<{
    x: number;
    y: number;
    tier: 1 | 2 | 3;
    panX: number;
    panY: number;
    isPanned: boolean;
  }>({
    x: 1,
    y: 1,
    tier: 1,
    panX: 0,
    panY: 0,
    isPanned: false
  });
  const [isHoveringFretboard, setIsHoveringFretboard] = React.useState<boolean>(false);
  const [isDraggingPan, setIsDraggingPan] = React.useState<boolean>(false);
  const [hasTouchInput, setHasTouchInput] = React.useState<boolean>(false);
  const [isTouchInspectMode, setIsTouchInspectMode] = React.useState<boolean>(false);
  const [isTouchPlayMode, setIsTouchPlayMode] = React.useState<boolean>(false);
  const [activeTouchedCells, setActiveTouchedCells] = React.useState<Set<string>>(() => new Set());
  const touchCellTimersRef = React.useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const recentTouchHandledCellsRef = React.useRef<Map<string, number>>(new Map());
  const mouseStrumStateRef = React.useRef<{
    active: boolean;
    startedOnStrumZone: boolean;
    tracker: TouchStrumTrackerState;
  } | null>(null);
  const [lastTappedTarget, setLastTappedTarget] = React.useState<
    | { kind: 'cell'; s: number; f: number; noteName: string }
    | { kind: 'fret'; f: number }
    | { kind: 'string'; s: number }
    | null
  >(null);

  const currentCameraRef = React.useRef<FretboardCameraState>({ scale: 1, panX: 0, panY: 0 });
  const targetCameraRef = React.useRef<FretboardCameraState>({ scale: 1, panX: 0, panY: 0 });
  const focalAnchorRef = React.useRef<{
    focalX: number;
    focalY: number;
    worldX: number;
    worldY: number;
  } | null>(null);
  const lastMouseFocalRef = React.useRef<{ focalX: number; focalY: number } | null>(null);
  const rafIdRef = React.useRef<number | null>(null);
  const lastReportedZoomRef = React.useRef<{ pct: number; tier: 1 | 2 | 3; isPanned: boolean }>({
    pct: 100,
    tier: 1,
    isPanned: false
  });

  const getBaseStickyColSpec = React.useCallback(() => {
    const isNarrowViewport = typeof window !== 'undefined' && window.innerWidth <= 640;
    const isPocket = isMobileMode && mobileFretboardMode === 'pocket';
    const baseWidthPx = isNarrowViewport ? 48 : isPocket ? 68 : 94;
    const basePadPx = isNarrowViewport ? 4 : 6;
    return { baseWidthPx, basePadPx };
  }, [isMobileMode, mobileFretboardMode]);

  const getViewportDims = React.useCallback((): ViewportDimensions => {
    const container = scrollContainerRef.current;
    const tableEl = fretboardTableRef.current;
    const canvasEl = zoomCanvasRef.current;
    const vw = container?.clientWidth || 1000;
    const vh = container?.clientHeight || 260;
    const cw = Math.max(
      vw,
      tableEl?.scrollWidth || 0,
      tableEl?.offsetWidth || 0,
      canvasEl?.scrollWidth || 0,
      canvasEl?.offsetWidth || 0
    );
    const ch = Math.max(
      vh,
      tableEl?.scrollHeight || 0,
      tableEl?.offsetHeight || 0,
      canvasEl?.scrollHeight || 0,
      canvasEl?.offsetHeight || 0
    );
    return {
      viewportWidth: vw,
      viewportHeight: vh,
      contentWidth: cw,
      contentHeight: ch
    };
  }, []);

  const applyCameraStateToDom = React.useCallback(
    (state: FretboardCameraState) => {
      const container = scrollContainerRef.current;
      const canvas = zoomCanvasRef.current;
      const stickyOffsetX = computeStickyColumnCounterOffset(state.panX, state.scale);
      const stickyOffsetY = computeStickyColumnCounterOffset(state.panY, state.scale);
      const { baseWidthPx, basePadPx } = getBaseStickyColSpec();
      const stickyLayout = computeStaticStickyColumnLayout(baseWidthPx, state.scale, basePadPx);
      const headerLayout = computeStaticStickyHeaderLayout(32, state.scale);

      if (canvas) {
        canvas.style.transform = `translate3d(${state.panX.toFixed(2)}px, ${state.panY.toFixed(2)}px, 0) scale(${state.scale.toFixed(4)})`;
      }
      if (stickyColRef.current) {
        stickyColRef.current.style.width = `${stickyLayout.unscaledColWidthPx.toFixed(2)}px`;
      }
      if (container) {
        const nextTouchAction = computeFretboardTouchAction({
          scale: state.scale,
          dims: getViewportDims(),
          isVerticalMode: isMobileVerticalMode
        });
        container.style.setProperty('--fb-header-unscaled-h', `${headerLayout.unscaledHeaderHeightPx.toFixed(2)}px`);
        container.style.setProperty('--fb-header-inner-scale', `${headerLayout.innerCounterScale.toFixed(4)}`);
        container.style.touchAction = nextTouchAction;
        container.setAttribute('data-touch-action', nextTouchAction);
        container.style.setProperty('--fb-zoom-x', state.scale.toFixed(3));
        container.style.setProperty('--fb-zoom-y', state.scale.toFixed(3));
        container.style.setProperty('--fb-sticky-offset-x', `${stickyOffsetX.toFixed(2)}px`);
        container.style.setProperty('--fb-sticky-offset-y', `${stickyOffsetY.toFixed(2)}px`);
        container.style.setProperty('--fb-sticky-base-w', `${baseWidthPx}px`);
        container.style.setProperty('--fb-sticky-unscaled-w', `${stickyLayout.unscaledColWidthPx.toFixed(2)}px`);
        container.style.setProperty('--fb-sticky-pad-x', `${stickyLayout.unscaledPadPx.toFixed(2)}px`);
        container.style.setProperty('--fb-sticky-inner-w', `${stickyLayout.innerContentWidthPx.toFixed(2)}px`);
        container.style.setProperty('--fb-sticky-inner-scale', `${stickyLayout.innerCounterScale.toFixed(4)}`);
        container.setAttribute('data-zoom-scale', state.scale.toFixed(3));
        container.setAttribute('data-pan-x', state.panX.toFixed(1));
        container.setAttribute('data-pan-y', state.panY.toFixed(1));
      }

      const pct = Math.round(state.scale * 100);
      const tier = resolveFretboardZoomTier(state.scale);
      const isPanned = Math.abs(state.panX) > 2 || Math.abs(state.panY) > 2;
      const prev = lastReportedZoomRef.current;
      if (prev.pct !== pct || prev.tier !== tier || prev.isPanned !== isPanned) {
        lastReportedZoomRef.current = { pct, tier, isPanned };
        setFbZoom({
          x: state.scale,
          y: state.scale,
          tier,
          panX: state.panX,
          panY: state.panY,
          isPanned
        });
      }
    },
    [getBaseStickyColSpec, getViewportDims, isMobileVerticalMode]
  );

  const startCameraAnimation = React.useCallback(
    (alphaOverride?: number) => {
      if (rafIdRef.current !== null) return;

      const step = () => {
        const dims = getViewportDims();
        const alpha = alphaOverride ?? 0.24;
        const { state: nextState, settled } = interpolateCameraState(
          currentCameraRef.current,
          targetCameraRef.current,
          alpha,
          dims,
          focalAnchorRef.current
        );
        currentCameraRef.current = nextState;
        applyCameraStateToDom(nextState);

        if (settled) {
          focalAnchorRef.current = null;
          rafIdRef.current = null;
          setFbZoom({
            x: nextState.scale,
            y: nextState.scale,
            tier: resolveFretboardZoomTier(nextState.scale),
            panX: nextState.panX,
            panY: nextState.panY,
            isPanned: Math.abs(nextState.panX) > 2 || Math.abs(nextState.panY) > 2
          });
        } else {
          rafIdRef.current = requestAnimationFrame(step);
        }
      };

      rafIdRef.current = requestAnimationFrame(step);
    },
    [applyCameraStateToDom, getViewportDims]
  );

  const resetFretboardZoom = React.useCallback(() => {
    focalAnchorRef.current = null;
    targetCameraRef.current = { scale: 1, panX: 0, panY: 0 };
    startCameraAnimation();
  }, [startCameraAnimation]);

  const stepFretboardZoom = React.useCallback(
    (direction: 'in' | 'out') => {
      const dims = getViewportDims();
      const focalX = lastMouseFocalRef.current?.focalX ?? dims.viewportWidth / 2;
      const focalY = lastMouseFocalRef.current?.focalY ?? dims.viewportHeight / 2;
      const curr = currentCameraRef.current;
      const multiplier = direction === 'in' ? 1.25 : 0.8;
      const nextScale = clampCameraScale(targetCameraRef.current.scale * multiplier);
      const worldX = (focalX - curr.panX) / curr.scale;
      const worldY = (focalY - curr.panY) / curr.scale;
      focalAnchorRef.current = { focalX, focalY, worldX, worldY };
      targetCameraRef.current = computeFocalPointZoom(curr, nextScale, focalX, focalY, dims);
      startCameraAnimation();
    },
    [getViewportDims, startCameraAnimation]
  );

  React.useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, []);

  // Re-clamp camera whenever fret range, neck, or slim-neck layout changes
  React.useEffect(() => {
    const dims = getViewportDims();
    const clampedTarget = clampCameraPan(
      targetCameraRef.current.panX,
      targetCameraRef.current.panY,
      targetCameraRef.current.scale,
      dims
    );
    targetCameraRef.current = {
      scale: targetCameraRef.current.scale,
      panX: clampedTarget.panX,
      panY: clampedTarget.panY
    };
    startCameraAnimation();
  }, [fbMaxFret, effectiveSlimNeck, currentNeck, isMobileMode, mobileFretboardMode, getViewportDims, startCameraAnimation]);

  React.useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      // Google-Maps-style hover wheel zoom: when mouse is over the fretboard diagram,
      // wheel controls smooth zoom centered precisely at the mouse cursor.
      e.preventDefault();
      e.stopPropagation();
      document.getElementById('pgSmartTooltip')?.classList.remove('is-visible');

      const rect = container.getBoundingClientRect();
      const dims = getViewportDims();
      const focalX = clampValue(e.clientX - rect.left, 0, Math.max(1, rect.width));
      const focalY = clampValue(e.clientY - rect.top, 0, Math.max(1, rect.height));
      lastMouseFocalRef.current = { focalX, focalY };

      // Pure horizontal trackpad two-finger swipe pans horizontally when deltaY is 0
      if (Math.abs(e.deltaY) < 0.5 && Math.abs(e.deltaX) > 0.5 && !e.ctrlKey) {
        focalAnchorRef.current = null;
        const clamped = clampCameraPan(
          targetCameraRef.current.panX - e.deltaX,
          targetCameraRef.current.panY,
          targetCameraRef.current.scale,
          dims
        );
        targetCameraRef.current = {
          ...targetCameraRef.current,
          panX: clamped.panX,
          panY: clamped.panY
        };
        startCameraAnimation();
        return;
      }

      const curr = currentCameraRef.current;
      const worldX = (focalX - curr.panX) / curr.scale;
      const worldY = (focalY - curr.panY) / curr.scale;
      const nextScale = computeWheelTargetScale(targetCameraRef.current.scale, e.deltaY, e.deltaMode);
      const nextTarget = computeFocalPointZoom(curr, nextScale, focalX, focalY, dims);

      focalAnchorRef.current = { focalX, focalY, worldX, worldY };
      targetCameraRef.current = nextTarget;
      startCameraAnimation();
    };

    let pinchActive = false;
    let pinchCandidate = false;
    let pinchStartDist = 0;
    let pinchStartMidX = 0;
    let pinchStartMidY = 0;
    let pinchStartCamera: FretboardCameraState = { scale: 1, panX: 0, panY: 0 };

    let touchPanActive = false;
    let touchAxisLock: TouchPanAxisLock = null;
    let didPanCamera = false;
    let touchPanStartX = 0;
    let touchPanStartY = 0;
    let touchPanStartCamX = 0;
    let touchPanStartCamY = 0;
    let lastTouchX = 0;
    let lastTouchY = 0;
    let lastTouchTime = 0;
    let touchVelX = 0;
    let touchVelY = 0;

    const triggeredTouchIds = new Set<number>();
    let strumCandidate: {
      startX: number;
      startY: number;
      startS: number | null;
      startF: number;
      startedHighlighted: boolean;
      active: boolean;
      tracker: TouchStrumTrackerState;
    } | null = null;

    const resolveCellFromPoint = (
      clientX: number,
      clientY: number
    ): { s: number; f: number; highlighted: boolean; colHighlighted: boolean } | null => {
      if (typeof document === 'undefined') return null;
      const el = document.elementFromPoint(clientX, clientY) as HTMLElement | null;
      if (!el) return null;
      const td = el.closest('td[data-fret]') as HTMLElement | null;
      if (!td) {
        const tr = el.closest('tr[data-string-row-idx]') as HTMLElement | null;
        if (tr) {
          const rowS = Number(tr.dataset.stringRowIdx);
          if (Number.isFinite(rowS)) {
            const live = touchPlayLiveRef.current;
            return {
              s: rowS,
              f: live ? live.highlightedFret : 0,
              highlighted: false,
              colHighlighted: true
            };
          }
        }
        return null;
      }
      const sRaw = td.dataset.stringIdx ?? td.dataset.pgStringIdx;
      const fRaw = td.dataset.fret;
      const s = Number(sRaw);
      const f = Number(fRaw);
      if (!Number.isFinite(s) || !Number.isFinite(f)) return null;
      return {
        s,
        f,
        highlighted: td.dataset.strumHighlighted === 'true',
        colHighlighted: td.dataset.colHighlighted === 'true'
      };
    };

    const fireTouchCell = (
      s: number,
      f: number,
      opts?: { syncSelection?: boolean; markClickHandled?: boolean }
    ) => {
      const live = touchPlayLiveRef.current;
      if (!live || live.mutedStrings.has(s)) return;
      const cellD = live.psg.getNoteAt(s, f);
      if (!cellD?.note) return;
      const { role } = live.resolveCellRoleAndBass(s, f, cellD);
      const noteName = cellD.note.getNameWithOctave();
      live.setLastTappedTarget({ kind: 'cell', s, f, noteName });
      if (opts?.markClickHandled) {
        recentTouchHandledCellsRef.current.set(`${s}:${f}`, performance.now());
      }
      live.flashTouchedCell(s, f, 560);
      if (opts?.syncSelection && live.isGripAnalyzer) {
        live.onCellClick(s, f, cellD);
        return;
      }
      soundEngine.playNote(cellD.note, {
        startNote: cellD.openFretNote,
        stringIdx: s,
        fret: f,
        role: role ? String(role) : null
      });
    };

    const tryStrumString = (s: number, hoveredFret: number, startedHighlighted: boolean): boolean => {
      const live = touchPlayLiveRef.current;
      if (!live || !strumCandidate || live.mutedStrings.has(s)) return false;
      const check = evaluateStrumCrossing(strumCandidate.tracker, s, performance.now(), 110);
      strumCandidate.tracker = check.nextState;
      if (!check.shouldTrigger) return false;

      const targetFret = resolveStrumTargetForString({
        stringIdx: s,
        hoveredFret,
        highlightedFret: live.highlightedFret,
        effectiveGripOverride: live.effectiveGripOverride,
        selectedStrings: live.selectedStrings,
        isGripAnalyzer: live.isGripAnalyzer,
        isCellHighlighted: (strIdx, fretIdx) => {
          if (live.isBlindQuiz) return false;
          const cellD = live.psg.getNoteAt(strIdx, fretIdx);
          const { role, isDimmedByGripSpotlight } = live.resolveCellRoleAndBass(strIdx, fretIdx, cellD);
          return Boolean(role) && !isDimmedByGripSpotlight;
        },
        allowUnmarkedFallback: live.isTouchPlayMode && !live.effectiveGripOverride && !live.isGripAnalyzer && !startedHighlighted
      });

      if (targetFret === null) return false;
      fireTouchCell(s, targetFret, { syncSelection: false, markClickHandled: true });
      return true;
    };

    const handleTouchStart = (e: TouchEvent) => {
      const rect = container.getBoundingClientRect();
      const live = touchPlayLiveRef.current;

      if (e.touches.length >= 2) {
        strumCandidate = null;
        touchPanActive = false;
        touchAxisLock = null;
        didPanCamera = false;
        touchSlopExceededRef.current = true;

        // Play every active un-triggered finger polyphonically (supports multi-finger chords on tablet)
        if (live && !live.isQuizMode && !live.isTouchInspectMode) {
          Array.from(e.touches).forEach(t => {
            if (triggeredTouchIds.has(t.identifier)) return;
            const cell = resolveCellFromPoint(t.clientX, t.clientY);
            if (cell && !live.mutedStrings.has(cell.s)) {
              triggeredTouchIds.add(t.identifier);
              fireTouchCell(cell.s, cell.f, { syncSelection: live.isGripAnalyzer, markClickHandled: true });
            }
          });
        }

        // Only arm 2-finger pinch zoom when exactly 2 fingers are used and Touch Play lock is OFF
        if (e.touches.length === 2 && !live?.isTouchPlayMode) {
          pinchCandidate = true;
          pinchActive = false;
          if (rafIdRef.current !== null) {
            cancelAnimationFrame(rafIdRef.current);
            rafIdRef.current = null;
          }
          if (container.scrollTop > 0) {
            currentCameraRef.current = {
              ...currentCameraRef.current,
              panY: -container.scrollTop
            };
            targetCameraRef.current = { ...currentCameraRef.current };
            container.scrollTop = 0;
          }
          const t0 = e.touches[0];
          const t1 = e.touches[1];
          pinchStartDist = Math.hypot(t0.clientX - t1.clientX, t0.clientY - t1.clientY);
          pinchStartMidX = (t0.clientX + t1.clientX) / 2 - rect.left;
          pinchStartMidY = (t0.clientY + t1.clientY) / 2 - rect.top;
          pinchStartCamera = { ...currentCameraRef.current };
          focalAnchorRef.current = null;
        } else {
          pinchCandidate = false;
          pinchActive = false;
        }
      } else if (e.touches.length === 1) {
        pinchActive = false;
        pinchCandidate = false;
        const t0 = e.touches[0];
        const cell = resolveCellFromPoint(t0.clientX, t0.clientY);

        const canStrum = live
          ? shouldStartHighlightedStrum({
              startedOnHighlightedCell: Boolean(cell?.highlighted),
              startedOnHighlightedCol: Boolean(cell?.colHighlighted),
              touchPlayMode: live.isTouchPlayMode,
              isQuizMode: live.isQuizMode,
              isTouchInspectMode: live.isTouchInspectMode,
              scale: currentCameraRef.current.scale
            })
          : false;

        if (canStrum && live) {
          let tracker = createTouchStrumTracker();
          // If Touch Play lock is ON, pluck immediately on finger-down for zero-latency feel
          if (live.isTouchPlayMode && cell && !live.mutedStrings.has(cell.s)) {
            triggeredTouchIds.add(t0.identifier);
            touchSlopExceededRef.current = true;
            fireTouchCell(cell.s, cell.f, { syncSelection: live.isGripAnalyzer, markClickHandled: true });
            tracker = evaluateStrumCrossing(tracker, cell.s, performance.now(), 110).nextState;
          }
          strumCandidate = {
            startX: t0.clientX,
            startY: t0.clientY,
            startS: cell?.s ?? null,
            startF: cell?.f ?? live.highlightedFret,
            startedHighlighted: Boolean(cell?.highlighted),
            active: live.isTouchPlayMode,
            tracker
          };
        } else {
          strumCandidate = null;
        }

        if (live?.isTouchPlayMode) {
          touchPanActive = false;
          touchAxisLock = null;
          didPanCamera = false;
          return;
        }

        touchPanActive = true;
        touchAxisLock = null;
        didPanCamera = false;
        touchPanStartX = t0.clientX;
        touchPanStartY = t0.clientY;
        touchPanStartCamX = currentCameraRef.current.panX;
        touchPanStartCamY = currentCameraRef.current.panY;
        lastTouchX = t0.clientX;
        lastTouchY = t0.clientY;
        lastTouchTime = performance.now();
        touchVelX = 0;
        touchVelY = 0;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      const rect = container.getBoundingClientRect();
      const dims = getViewportDims();
      const live = touchPlayLiveRef.current;

      if (e.touches.length === 2 && (pinchActive || pinchCandidate) && pinchStartDist > 8) {
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        const currentDist = Math.hypot(t0.clientX - t1.clientX, t0.clientY - t1.clientY);
        if (!pinchActive) {
          if (!isPinchSpreadExceeded(pinchStartDist, currentDist, 18)) {
            return;
          }
          pinchActive = true;
        }
        e.preventDefault();
        touchSlopExceededRef.current = true;
        const currentMidX = (t0.clientX + t1.clientX) / 2 - rect.left;
        const currentMidY = (t0.clientY + t1.clientY) / 2 - rect.top;

        const nextCam = computePinchZoomPan(
          pinchStartCamera,
          pinchStartDist,
          pinchStartMidX,
          pinchStartMidY,
          currentDist,
          currentMidX,
          currentMidY,
          dims
        );
        focalAnchorRef.current = null;
        targetCameraRef.current = nextCam;
        currentCameraRef.current = nextCam;
        applyCameraStateToDom(nextCam);
      } else if (e.touches.length === 1 && strumCandidate) {
        const t0 = e.touches[0];
        const dx = t0.clientX - strumCandidate.startX;
        const dy = t0.clientY - strumCandidate.startY;
        const verticalNeck = Boolean(live?.isMobileVerticalMode);
        const primaryDelta = verticalNeck ? Math.abs(dx) : Math.abs(dy);
        const crossDelta = verticalNeck ? Math.abs(dy) : Math.abs(dx);

        if (!strumCandidate.active) {
          if (crossDelta > 14 && crossDelta > primaryDelta * 1.2) {
            // Horizontal pocket scroll/pan won: abort strum candidate
            strumCandidate = null;
          } else if (primaryDelta > 10 && primaryDelta >= crossDelta * 0.85) {
            strumCandidate.active = true;
            touchPanActive = false;
            pocketSwipeStartRef.current = null;
            touchSlopExceededRef.current = true;
            e.preventDefault();
            if (strumCandidate.startS !== null) {
              tryStrumString(strumCandidate.startS, strumCandidate.startF, strumCandidate.startedHighlighted);
            }
            const cur = resolveCellFromPoint(t0.clientX, t0.clientY);
            if (cur) {
              tryStrumString(cur.s, cur.f, strumCandidate.startedHighlighted);
            }
            return;
          }
        } else {
          e.preventDefault();
          touchSlopExceededRef.current = true;
          const cur = resolveCellFromPoint(t0.clientX, t0.clientY);
          if (cur) {
            tryStrumString(cur.s, cur.f, strumCandidate.startedHighlighted);
          }
          return;
        }
      }

      if (e.touches.length === 1 && touchPanActive && !pinchActive && !strumCandidate?.active) {
        const t0 = e.touches[0];
        const dx = t0.clientX - touchPanStartX;
        const dy = t0.clientY - touchPanStartY;
        const gesture = resolveTouchPanGesture({
          dx,
          dy,
          currentAxisLock: touchAxisLock,
          scale: currentCameraRef.current.scale,
          dims,
          isVerticalMode: isMobileVerticalMode
        });
        touchAxisLock = gesture.axisLock;

        if (gesture.axisLock === 'y' && !gesture.shouldPreventDefault) {
          if (Math.hypot(dx, dy) > 8) {
            touchSlopExceededRef.current = true;
          }
          return;
        }

        if (gesture.shouldPreventDefault) {
          e.preventDefault();
          touchSlopExceededRef.current = true;
          didPanCamera = true;
          const now = performance.now();
          const dt = Math.max(1, now - lastTouchTime);
          touchVelX = gesture.allowPanX ? (t0.clientX - lastTouchX) / dt : 0;
          touchVelY = gesture.allowPanY ? (t0.clientY - lastTouchY) / dt : 0;
          lastTouchX = t0.clientX;
          lastTouchY = t0.clientY;
          lastTouchTime = now;

          const clamped = clampCameraPan(
            gesture.allowPanX ? touchPanStartCamX + dx : touchPanStartCamX,
            gesture.allowPanY ? touchPanStartCamY + dy : touchPanStartCamY,
            currentCameraRef.current.scale,
            dims
          );
          const nextCam: FretboardCameraState = {
            scale: currentCameraRef.current.scale,
            panX: clamped.panX,
            panY: clamped.panY
          };
          focalAnchorRef.current = null;
          targetCameraRef.current = nextCam;
          currentCameraRef.current = nextCam;
          applyCameraStateToDom(nextCam);
        }
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      Array.from(e.changedTouches).forEach(t => {
        triggeredTouchIds.delete(t.identifier);
      });

      if (e.touches.length === 0) {
        if (
          touchPanActive &&
          didPanCamera &&
          !pinchActive &&
          !strumCandidate?.active &&
          touchAxisLock !== 'y' &&
          (Math.abs(touchVelX) > 0.12 || Math.abs(touchVelY) > 0.12)
        ) {
          const dims = getViewportDims();
          const inertiaClamped = clampCameraPan(
            currentCameraRef.current.panX + touchVelX * 130,
            currentCameraRef.current.panY + touchVelY * 130,
            currentCameraRef.current.scale,
            dims
          );
          targetCameraRef.current = {
            scale: currentCameraRef.current.scale,
            panX: inertiaClamped.panX,
            panY: inertiaClamped.panY
          };
          startCameraAnimation();
        }
        strumCandidate = null;
        pinchCandidate = false;
        pinchActive = false;
        touchPanActive = false;
        touchAxisLock = null;
        didPanCamera = false;
        triggeredTouchIds.clear();
      } else if (e.touches.length === 1 && (pinchActive || pinchCandidate)) {
        // Transition cleanly from 2-finger pinch down to 1-finger pan without jumping
        pinchActive = false;
        pinchCandidate = false;
        strumCandidate = null;
        if (!touchPlayLiveRef.current?.isTouchPlayMode) {
          touchPanActive = true;
          touchAxisLock = null;
          didPanCamera = false;
          touchPanStartX = e.touches[0].clientX;
          touchPanStartY = e.touches[0].clientY;
          touchPanStartCamX = currentCameraRef.current.panX;
          touchPanStartCamY = currentCameraRef.current.panY;
          touchVelX = 0;
          touchVelY = 0;
        }
      }
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    container.addEventListener('touchstart', handleTouchStart, { passive: true });
    container.addEventListener('touchmove', handleTouchMove, { passive: false });
    container.addEventListener('touchend', handleTouchEnd, { passive: true });
    container.addEventListener('touchcancel', handleTouchEnd, { passive: true });
    return () => {
      container.removeEventListener('wheel', handleWheel);
      container.removeEventListener('touchstart', handleTouchStart);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('touchend', handleTouchEnd);
      container.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [isCollapsed, isMobileVerticalMode, applyCameraStateToDom, getViewportDims, startCameraAnimation]);

  const selectedNoteCount = Object.keys(selectedStrings || {}).length;

  React.useEffect(() => {
    if (!onClearGrip || (!isGripAnalyzer && selectedNoteCount === 0)) return;
    const handleKeyDown = (e: KeyboardEvent) => {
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
      if ((e.key === 'Escape' || e.key === 'Backspace') && selectedNoteCount > 0) {
        e.preventDefault();
        onClearGrip();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClearGrip, isGripAnalyzer, selectedNoteCount]);

  React.useEffect(() => {
    if (!isSendMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (sendMenuRef.current && !sendMenuRef.current.contains(e.target as Node)) {
        setIsSendMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [isSendMenuOpen]);

  const handleVisualStrumClick = () => {
    setIsStrummingVisual(true);
    onStrumGrip();
    setTimeout(() => setIsStrummingVisual(false), 680);
  };

  const dispatchProgrammaticContextMenu = React.useCallback((targetEl: HTMLElement | null) => {
    if (!targetEl || typeof window === 'undefined') return;
    const rect = targetEl.getBoundingClientRect();
    window.dispatchEvent(
      new CustomEvent('pg:open-context-menu', {
        detail: {
          targetEl,
          clientX: rect.left + rect.width / 2,
          clientY: rect.top + rect.height / 2
        }
      })
    );
  }, []);

  const handleOpenLastTargetContextMenu = React.useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    let targetEl: HTMLElement | null = null;
    if (lastTappedTarget?.kind === 'cell') {
      targetEl = container.querySelector(
        `[data-testid="fret-cell-s${lastTappedTarget.s + 1}-f${lastTappedTarget.f}"]`
      ) as HTMLElement | null;
    } else if (lastTappedTarget?.kind === 'string') {
      targetEl = container.querySelector(
        `[data-testid="fret-string-header-s${lastTappedTarget.s + 1}"]`
      ) as HTMLElement | null;
    } else if (lastTappedTarget?.kind === 'fret') {
      targetEl = container.querySelector(
        `[data-testid="fret-header-f${lastTappedTarget.f}"], [data-testid="vertical-fret-header-f${lastTappedTarget.f}"]`
      ) as HTMLElement | null;
    }
    if (!targetEl) {
      targetEl = container.querySelector(
        `[data-testid="fret-header-f${highlightedFret}"], [data-testid="vertical-fret-header-f${highlightedFret}"]`
      ) as HTMLElement | null;
    }
    dispatchProgrammaticContextMenu(targetEl || container);
  }, [lastTappedTarget, highlightedFret, dispatchProgrammaticContextMenu]);

  const handleVisualCellClick = (s: number, f: number, cellD: NoteCellData) => {
    const cellKey = `${s}:${f}`;
    const touchedAt = recentTouchHandledCellsRef.current.get(cellKey);
    if (typeof touchedAt === 'number') {
      recentTouchHandledCellsRef.current.delete(cellKey);
      if (performance.now() - touchedAt < 520) {
        touchSlopExceededRef.current = false;
        return;
      }
    }
    if (touchSlopExceededRef.current) {
      touchSlopExceededRef.current = false;
      return;
    }
    const noteName = cellD.note ? cellD.note.getNameWithOctave() : '';
    setLastTappedTarget({ kind: 'cell', s, f, noteName });
    if (isTouchInspectMode) {
      setIsTouchInspectMode(false);
      const cellEl = scrollContainerRef.current?.querySelector(
        `[data-testid="fret-cell-s${s + 1}-f${f}"]`
      ) as HTMLElement | null;
      dispatchProgrammaticContextMenu(cellEl);
      return;
    }
    setPluckedCellKey(cellKey);
    onCellClick(s, f, cellD);
    setTimeout(() => {
      setPluckedCellKey(prev => (prev === cellKey ? null : prev));
    }, 620);
  };

  const handleSafeFretClick = (f: number, ev?: { altKey?: boolean; shiftKey?: boolean }) => {
    if (touchSlopExceededRef.current) {
      touchSlopExceededRef.current = false;
      return;
    }
    setLastTappedTarget({ kind: 'fret', f });
    if (isTouchInspectMode) {
      setIsTouchInspectMode(false);
      const fretEl = scrollContainerRef.current?.querySelector(
        `[data-testid="fret-header-f${f}"], [data-testid="vertical-fret-header-f${f}"]`
      ) as HTMLElement | null;
      dispatchProgrammaticContextMenu(fretEl);
      return;
    }
    onFretClick(f, ev);
  };

  const handleSafeStringHeaderClick = (s: number) => {
    if (touchSlopExceededRef.current) {
      touchSlopExceededRef.current = false;
      return;
    }
    setLastTappedTarget({ kind: 'string', s });
    if (isTouchInspectMode) {
      setIsTouchInspectMode(false);
      const strEl = scrollContainerRef.current?.querySelector(
        `[data-testid="fret-string-header-s${s + 1}"]`
      ) as HTMLElement | null;
      dispatchProgrammaticContextMenu(strEl);
      return;
    }
    onToggleStringMute(s);
  };

  const quizBadgeMap = React.useMemo(() => {
    const map = new Map<string, QuizFretboardCellBadge>();
    (quizConfig?.cellBadges || []).forEach(b => {
      map.set(`${b.stringIdx}:${b.fret}`, b);
    });
    return map;
  }, [quizConfig?.cellBadges]);

  // Track string pitch-shift animations whenever pedals or knee levers are engaged or disengaged
  const [animatingStrings, setAnimatingStrings] = React.useState<Record<number, 'raise' | 'lower' | 'release'>>({});
  const prevDeltasRef = React.useRef<number[]>(Array.from({ length: numStrings }, (_, s) => psg.getNoteAt(s, 0).delta || 0));

  React.useEffect(() => {
    const currDeltas = Array.from({ length: numStrings }, (_, s) => psg.getNoteAt(s, 0).delta || 0);
    const prevDeltas = prevDeltasRef.current;
    const changed: Record<number, 'raise' | 'lower' | 'release'> = {};
    let hasChange = false;

    for (let s = 0; s < numStrings; s++) {
      const prev = prevDeltas[s] || 0;
      const curr = currDeltas[s] || 0;
      if (curr !== prev) {
        hasChange = true;
        if (curr === 0) changed[s] = 'release';
        else if (curr > prev) changed[s] = 'raise';
        else changed[s] = 'lower';
      }
    }

    prevDeltasRef.current = currDeltas;
    if (hasChange) {
      setAnimatingStrings(changed);
      const timer = setTimeout(() => {
        setAnimatingStrings({});
      }, 520);
      return () => clearTimeout(timer);
    }
  }, [psg, numStrings]);

  const rawGripOverride: any =
    isSequenceMode
      ? activeGripOverride || progressionSteps?.[selectedProgressionIdx] || null
      : activeGripOverride;
  const unwrappedGripOverride: any =
    rawGripOverride && typeof rawGripOverride === 'object' && rawGripOverride.grip
      ? rawGripOverride.grip
      : rawGripOverride;
  const effectiveGripOverride: GripCandidate | null =
    !isGripAnalyzer &&
    !isBlindQuiz &&
    unwrappedGripOverride &&
    Array.isArray(unwrappedGripOverride.strings)
      ? (unwrappedGripOverride as GripCandidate)
      : null;

  // Auto-Scroll & Pocket Sync on External Selection (Grip cards, Scale pockets, Progression steps, Fret nudges)
  React.useEffect(() => {
    if (activeMode === 'scale' && highlightedPocketFrets.length > 0) {
      const minPocket = Math.min(...highlightedPocketFrets);
      setPocketStartFret(Math.max(0, Math.min(19, minPocket)));
    } else if (effectiveGripOverride?.isSlant && effectiveGripOverride.stringFrets) {
      const slantFrets = effectiveGripOverride.stringFrets.filter(
        (f): f is number => typeof f === 'number' && f >= 0
      );
      if (slantFrets.length > 0) {
        setPocketStartFret(Math.max(0, Math.min(19, Math.min(...slantFrets))));
      }
    } else {
      const center = Math.max(0, Math.min(24, highlightedFret || 0));
      setPocketStartFret(Math.max(0, Math.min(19, center - 2)));
    }

    const container = scrollContainerRef.current;
    if (container && (!isMobileMode || mobileFretboardMode === 'scroll')) {
      const targetHeader = container.querySelector(
        `[data-testid="fret-header-f${highlightedFret}"]`
      ) as HTMLElement | null;
      if (targetHeader) {
        const dims = getViewportDims();
        const currScale = targetCameraRef.current.scale;
        const headerUnscaledCenter = targetHeader.offsetLeft + targetHeader.offsetWidth / 2;
        const desiredPanX = dims.viewportWidth / 2 - headerUnscaledCenter * currScale;
        const clamped = clampCameraPan(
          desiredPanX,
          targetCameraRef.current.panY,
          currScale,
          dims
        );
        if (Math.abs(clamped.panX - targetCameraRef.current.panX) > 2) {
          focalAnchorRef.current = null;
          targetCameraRef.current = {
            ...targetCameraRef.current,
            panX: clamped.panX
          };
          startCameraAnimation();
        }
      }
    }
  }, [highlightedFret, effectiveGripOverride, highlightedPocketFrets, activeMode, isMobileMode, mobileFretboardMode, getViewportDims, startCameraAnimation]);

  // Scale Topology Direct-Fingerboard State & Pathway Computation (Pass 2 Rule #3)
  const isScaleMode =
    activeMode === 'scale' &&
    Boolean(musicalObject && typeof musicalObject.getAllToneTypes === 'function');

  const [activeSkeletonPresetId, setActiveSkeletonPresetId] = React.useState<string>('all');
  const [activeDiagonalRunId, setActiveDiagonalRunId] = React.useState<string>('off');
  const [scaleRunTopologyMode, setScaleRunTopologyMode] = React.useState<ScaleRunTopologyMode>('off');
  const [scaleRunMechanicsMode, setScaleRunMechanicsMode] = React.useState<ScaleRunMechanicsMode>('pedalAssisted');
  const [hybridPermutationSeed, setHybridPermutationSeed] = React.useState<number>(0);
  const [diagonalStartOctave, setDiagonalStartOctave] = React.useState<DiagonalOctaveId>('low');
  const [harmPathwayVariantIdx, setHarmPathwayVariantIdx] = React.useState<number>(0);
  const [swappedTrackSteps, setSwappedTrackSteps] = React.useState<Record<number, boolean>>({});
  const [selectedScalePathStepIdx, setSelectedScalePathStepIdx] = React.useState<number | null>(null);
  const [showScaleGhostPulls, setShowScaleGhostPulls] = React.useState<boolean>(true);

  React.useEffect(() => {
    setSelectedScalePathStepIdx(null);
    setSwappedTrackSteps({});
  }, [scaleView, harmonizedStrings, fourStrEngine, musicalObject?.name, currentNeck, diagonalStartOctave, harmPathwayVariantIdx, scaleRunTopologyMode, scaleRunMechanicsMode, hybridPermutationSeed]);

  React.useEffect(() => {
    if (!scaleSpotlightRoles || scaleSpotlightRoles.size === 0) {
      setActiveSkeletonPresetId('all');
    }
  }, [scaleSpotlightRoles]);

  React.useEffect(() => {
    if (scaleView === 'runs' && scaleRunTopologyMode === 'off') {
      setScaleRunTopologyMode('diagonal');
    }
  }, [scaleView, scaleRunTopologyMode]);

  const isSingleOrRunsView = scaleView === 'single' || scaleView === 'runs';

  const diagonalOctaveOptions = React.useMemo(() => {
    if (!isScaleMode || !isSingleOrRunsView || !musicalObject) return [];
    return getScaleDiagonalOctaveOptions(musicalObject, psg);
  }, [isScaleMode, isSingleOrRunsView, musicalObject, psg]);

  const diagonalPathways = React.useMemo(() => {
    if (!isScaleMode || !isSingleOrRunsView || !musicalObject) return [];
    return buildFullNeckDiagonalPathways(musicalObject, psg, diagonalStartOctave);
  }, [isScaleMode, isSingleOrRunsView, musicalObject, psg, diagonalStartOctave]);

  const activeDiagonalRun = React.useMemo(() => {
    if (!isScaleMode || !isSingleOrRunsView || !musicalObject) return null;
    if (scaleRunTopologyMode !== 'off') {
      return buildScaleRunTopologies(musicalObject, psg, {
        topology: scaleRunTopologyMode,
        mechanics: scaleRunMechanicsMode,
        startOctave: diagonalStartOctave,
        anchorFret: highlightedFret,
        hybridSeed: hybridPermutationSeed
      });
    }
    if (activeDiagonalRunId === 'off') return null;
    return diagonalPathways.find(dp => dp.id === activeDiagonalRunId) || diagonalPathways[0] || null;
  }, [
    isScaleMode,
    isSingleOrRunsView,
    musicalObject,
    psg,
    scaleRunTopologyMode,
    scaleRunMechanicsMode,
    diagonalStartOctave,
    highlightedFret,
    hybridPermutationSeed,
    diagonalPathways,
    activeDiagonalRunId
  ]);

  const harmonizedTrackData = React.useMemo(() => {
    if (!isScaleMode || scaleView !== 'harmonized' || !musicalObject) return null;
    const validHarmStr =
      HARMONIZED_TRACK_STRING_SETS.some(grp => grp.items.some(it => it.value === harmonizedStrings))
        ? harmonizedStrings
        : '2,4';
    return findHarmonizedScaleTracks(musicalObject, psg, validHarmStr);
  }, [isScaleMode, scaleView, musicalObject, psg, harmonizedStrings]);

  const activeHarmPathway =
    harmonizedTrackData?.pathways?.[harmPathwayVariantIdx] ||
    harmonizedTrackData?.pathways?.[0] ||
    null;

  const effectiveHarmSteps = React.useMemo(() => {
    if (!activeHarmPathway?.steps) return [];
    return activeHarmPathway.steps.map((st: any, idx: number) => {
      if (swappedTrackSteps[idx] && st.altPivotStep) {
        return {
          ...st,
          fret: st.altPivotStep.fret,
          mechList: st.altPivotStep.mechList,
          mechLabel: st.altPivotStep.mechLabel,
          cellNotes: st.altPivotStep.cellNotes,
          isSwappedPivot: true,
          originalFret: st.fret,
          originalMechLabel: st.mechLabel
        };
      }
      return { ...st, isSwappedPivot: false };
    });
  }, [activeHarmPathway, swappedTrackSteps]);

  const bhGroupValue = React.useMemo(() => {
    return BARRY_HARRIS_STRING_GROUPS.some(g => g.value === harmonizedStrings)
      ? harmonizedStrings
      : 'auto';
  }, [harmonizedStrings]);

  const bhPathwayData = React.useMemo(() => {
    if (!isScaleMode || scaleView !== 'bh4note' || !musicalObject) return null;
    if (fourStrEngine === 'diatonic7th') {
      return buildDiatonic7th4NotePathway(
        new Scale(musicalObject.rootName, musicalObject.type),
        psg,
        bhGroupValue
      );
    }
    const effectiveScale = new Scale(
      musicalObject.rootName,
      resolveBarryHarrisScaleVariant(musicalObject.type)
    );
    return buildBarryHarris4NotePathway(effectiveScale, psg, bhGroupValue);
  }, [isScaleMode, scaleView, musicalObject, psg, fourStrEngine, bhGroupValue]);

  const buildGripFromHarmStep = React.useCallback(
    (st: any): GripCandidate => {
      const stringsArr = Array(psg.notes.length).fill(0);
      (st.cellNotes || []).forEach((c: any) => {
        stringsArr[c.sIdx] = (musicalObject && musicalObject.contains(c.data)) || 'R';
      });
      const tempPsg = psg.getCopy();
      const act: Record<string, boolean> = {};
      (st.mechList || []).forEach((m: string) => {
        act[m] = true;
      });
      tempPsg.applyActuatedState(act);
      return {
        fret: st.fret,
        isSlant: false,
        mechList: st.mechList || [],
        mechLabel: st.mechLabel || 'Open',
        strings: stringsArr,
        stringFrets: stringsArr.map(r => (r ? st.fret : null)),
        bassStringIdx: st.cellNotes?.[st.cellNotes.length - 1]?.sIdx ?? 0,
        notesData: tempPsg.getNotesAt(st.fret)
      };
    },
    [psg, musicalObject]
  );

  // Participating strings, multi-step cell overlap map & fret header step badges for Scales mode
  const { participatingScaleStrings, directPathwayCellMap, fretStepsMap } = React.useMemo(() => {
    const strSet = new Set<number>();
    type PathwayHitItem = {
      stepIdx: number;
      stepNumBadge: string;
      noteName: string;
      role: string;
      subLabel: string;
      mechLabel: string;
      isPulledInStep: boolean;
      stepGrip: GripCandidate;
      isDim?: boolean;
      isExtension?: boolean;
    };
    const hitsByCell = new Map<string, PathwayHitItem[]>();
    const fretMap = new Map<
      number,
      {
        stepIdx: number;
        stepNumBadge: string;
        label: string;
        mechLabel: string;
        stepGrip: GripCandidate;
      }[]
    >();
    const cellMap = new Map<
      string,
      {
        badgeText: string;
        subLabel?: string;
        role: string;
        stepIdx: number;
        mechLabel: string;
        stepGrip: GripCandidate;
        isDim?: boolean;
        isExtension?: boolean;
        isMultiStepOverlap: boolean;
        isSelectedStepHit: boolean;
        hits: PathwayHitItem[];
        overlapTooltip?: string;
      }
    >();

    if (!isScaleMode) {
      return {
        participatingScaleStrings: null,
        directPathwayCellMap: cellMap,
        fretStepsMap: fretMap
      };
    }

    const CIRCLED_NUMS = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩', '⑪', '⑫', '⑬', '⑭', '⑮', '⑯'];

    const pushCellHit = (key: string, hit: PathwayHitItem) => {
      const arr = hitsByCell.get(key) || [];
      arr.push(hit);
      hitsByCell.set(key, arr);
    };

    const pushFretStep = (
      fret: number,
      item: { stepIdx: number; stepNumBadge: string; label: string; mechLabel: string; stepGrip: GripCandidate }
    ) => {
      const arr = fretMap.get(fret) || [];
      if (!arr.some(existing => existing.stepIdx === item.stepIdx)) {
        arr.push(item);
        fretMap.set(fret, arr);
      }
    };

    if (scaleView === 'harmonized' && effectiveHarmSteps.length > 0) {
      const infiniteMap = buildInfiniteHarmonizedScaleMap({
        primaryOctaveSteps: effectiveHarmSteps,
        activeStepIdx: selectedScalePathStepIdx,
        maxFret: 24
      });
      infiniteMap.trackNodes.forEach(node => {
        const st = node.sourceStep;
        const idx = node.degreeIndex;
        const projStep = { ...st, fret: node.fret };
        const g = buildGripFromHarmStep(projStep);
        const stepNumBadge = CIRCLED_NUMS[idx] || `${idx + 1}.`;
        if (!node.isExtension) {
          pushFretStep(node.fret, {
            stepIdx: idx,
            stepNumBadge,
            label: `${stepNumBadge} ${st.degreeRoman}`,
            mechLabel: st.mechLabel || 'Open',
            stepGrip: g
          });
        }
        (st.cellNotes || []).forEach((c: any) => {
          strSet.add(c.sIdx);
          const key = `${c.sIdx}:${node.fret}`;
          const role = String((musicalObject && musicalObject.contains(c.data)) || 'R');
          const nName =
            musicalObject?.spellNote && c.data?.note
              ? musicalObject.spellNote(c.data.note)
              : c.data?.note
              ? c.data.note.getName()
              : '';
          const isPulledInStep = Boolean(c.data?.delta && c.data.delta !== 0);
          pushCellHit(key, {
            stepIdx: idx,
            stepNumBadge,
            noteName: nName,
            role,
            subLabel: st.degreeRoman,
            mechLabel: st.mechLabel || 'Open',
            isPulledInStep,
            stepGrip: g,
            isExtension: node.isExtension
          });
        });
      });
    } else if (scaleView === 'bh4note' && bhPathwayData?.steps?.length) {
      const infiniteMap = buildInfiniteHarmonizedScaleMap({
        primaryOctaveSteps: bhPathwayData.steps.map((s: any, idx: number) => ({ ...s, degreeIdx: idx })),
        activeStepIdx: selectedScalePathStepIdx,
        maxFret: 24
      });
      infiniteMap.trackNodes.forEach(node => {
        const st = node.sourceStep;
        const idx = node.degreeIndex;
        const stepNumBadge = CIRCLED_NUMS[idx] || `${idx + 1}.`;
        const shortChord = (st.chordSymbol || '').split(' ')[0];
        const projGrip: GripCandidate = st.gripCandidate
          ? {
              ...st.gripCandidate,
              fret: node.fret,
              stringFrets: (st.gripCandidate.strings || []).map((r: any) => (r ? node.fret : null))
            }
          : buildGripFromHarmStep({ ...st, fret: node.fret });
        if (!node.isExtension) {
          pushFretStep(node.fret, {
            stepIdx: idx,
            stepNumBadge,
            label: `${stepNumBadge} ${shortChord}`,
            mechLabel: st.mechLabel || 'Open',
            stepGrip: projGrip
          });
        }
        (st.cellNotes || []).forEach((c: any) => {
          strSet.add(c.sIdx);
          const key = `${c.sIdx}:${node.fret}`;
          const nName =
            musicalObject?.spellNote && c.data?.note
              ? musicalObject.spellNote(c.data.note)
              : c.data?.note
              ? c.data.note.getName()
              : '';
          const isPulledInStep = Boolean(c.data?.delta && c.data.delta !== 0);
          pushCellHit(key, {
            stepIdx: idx,
            stepNumBadge,
            noteName: nName,
            role: String(c.role || 'R'),
            subLabel: st.scaleDegreeLabel,
            mechLabel: st.mechLabel || 'Open',
            isPulledInStep,
            stepGrip: projGrip,
            isDim: st.harmonyFamily === 'dim7',
            isExtension: node.isExtension
          });
        });
      });
    } else if (isSingleOrRunsView && activeDiagonalRun?.steps?.length) {
      activeDiagonalRun.steps.forEach((st: any, idx: number) => {
        strSet.add(st.sIdx);
        const key = `${st.sIdx}:${st.fret}`;
        const stepNumBadge = CIRCLED_NUMS[idx] || `${idx + 1}.`;
        const stringsArr = Array(psg.notes.length).fill(0);
        stringsArr[st.sIdx] = st.role || 'R';
        const tempPsg = psg.getCopy();
        const act: Record<string, boolean> = {};
        (st.mechList || []).forEach((m: string) => {
          act[m] = true;
        });
        tempPsg.applyActuatedState(act);
        const stepCellD = tempPsg.getNoteAt(st.sIdx, st.fret);
        const isPulledInStep = Boolean(stepCellD?.delta && stepCellD.delta !== 0);
        const g: GripCandidate = {
          fret: st.fret,
          isSlant: false,
          mechList: st.mechList || [],
          mechLabel: st.mechLabel || 'Open',
          strings: stringsArr,
          stringFrets: stringsArr.map(r => (r ? st.fret : null)),
          bassStringIdx: st.sIdx,
          notesData: tempPsg.getNotesAt(st.fret)
        };
        pushFretStep(st.fret, {
          stepIdx: idx,
          stepNumBadge,
          label: `${stepNumBadge} ${st.noteName}`,
          mechLabel: st.mechLabel || 'Open',
          stepGrip: g
        });
        pushCellHit(key, {
          stepIdx: idx,
          stepNumBadge,
          noteName: st.noteName,
          role: String(st.role || 'R'),
          subLabel: stepNumBadge,
          mechLabel: st.mechLabel || 'Open',
          isPulledInStep,
          stepGrip: g
        });
      });
    }

    hitsByCell.forEach((hits, key) => {
      // Prefer non-extension primary octave hits when both exist at the same cell
      const sortedHits = [...hits].sort((a, b) => Number(Boolean(a.isExtension)) - Number(Boolean(b.isExtension)));
      const selectedHit =
        selectedScalePathStepIdx !== null
          ? sortedHits.find(h => h.stepIdx === selectedScalePathStepIdx && !h.isExtension) ||
            sortedHits.find(h => h.stepIdx === selectedScalePathStepIdx)
          : undefined;
      const primaryHit = selectedHit || sortedHits[0];
      const isExtensionOnly = sortedHits.every(h => Boolean(h.isExtension));
      const isSelectedStepHit =
        !isExtensionOnly && (selectedScalePathStepIdx === null || Boolean(selectedHit));
      const primaryOctaveHits = sortedHits.filter(h => !h.isExtension);
      const isMultiStepOverlap = primaryOctaveHits.length > 1;

      let badgeText = '';
      if (selectedHit) {
        const pullMark = selectedHit.isPulledInStep ? '↑' : '';
        badgeText = `${selectedHit.stepNumBadge}${selectedHit.noteName}${pullMark}`;
      } else if (selectedScalePathStepIdx !== null) {
        const pullMark = primaryHit.isPulledInStep ? '↑' : '';
        badgeText = `${primaryHit.stepNumBadge}${primaryHit.noteName}${pullMark}`;
      } else if (isMultiStepOverlap) {
        const distinctNames = new Set(primaryOctaveHits.map(h => h.noteName));
        if (distinctNames.size === 1) {
          badgeText = `${primaryOctaveHits
            .slice(0, 2)
            .map(h => h.stepNumBadge)
            .join('·')}${primaryOctaveHits[0].noteName}${primaryOctaveHits.length > 2 ? '+' : ''}`;
        } else {
          badgeText = `${primaryOctaveHits[0].stepNumBadge}⇄${primaryOctaveHits[1].stepNumBadge}${
            primaryOctaveHits.length > 2 ? '+' : ''
          }`;
        }
      } else {
        const pullMark = primaryHit.isPulledInStep ? '↑' : '';
        badgeText = `${primaryHit.stepNumBadge}${primaryHit.noteName}${pullMark}`;
      }

      const overlapTooltip = isMultiStepOverlap
        ? `Same-Cell Multi-Step Pivot (${primaryOctaveHits.length} steps share this string & fret): ` +
          primaryOctaveHits
            .map(h => `Step ${h.stepNumBadge} ${h.subLabel}: ${h.noteName} (${h.mechLabel})`)
            .join('  ⇄  ') +
          ' — Click cell to cycle steps!'
        : `Step ${primaryHit.stepNumBadge} (${primaryHit.subLabel}): ${primaryHit.noteName} @ ${primaryHit.mechLabel}${
            isExtensionOnly ? ' [Octave Track Extension]' : ''
          }`;

      cellMap.set(key, {
        badgeText,
        subLabel: primaryHit.subLabel,
        role: primaryHit.role,
        stepIdx: primaryHit.stepIdx,
        mechLabel: primaryHit.mechLabel,
        stepGrip: primaryHit.stepGrip,
        isDim: primaryHit.isDim,
        isExtension: isExtensionOnly,
        isMultiStepOverlap,
        isSelectedStepHit,
        hits: sortedHits,
        overlapTooltip
      });
    });

    return {
      participatingScaleStrings:
        scaleView === 'harmonized' || scaleView === 'bh4note'
          ? strSet.size > 0
            ? strSet
            : null
          : null,
      directPathwayCellMap: cellMap,
      fretStepsMap: fretMap
    };
  }, [
    isScaleMode,
    scaleView,
    effectiveHarmSteps,
    bhPathwayData,
    activeDiagonalRun,
    selectedScalePathStepIdx,
    buildGripFromHarmStep,
    musicalObject,
    psg
  ]);

  const pocketGhostPullMap = React.useMemo(() => {
    if (!isScaleMode || !musicalObject || !showScaleGhostPulls || highlightedPocketFrets.length === 0) {
      return new Map();
    }
    return computePocketGhostPullMap({
      scale: musicalObject,
      psg,
      pocketFrets: highlightedPocketFrets,
      mutedStrings
    });
  }, [isScaleMode, musicalObject, showScaleGhostPulls, highlightedPocketFrets, psg, mutedStrings]);

  const { nextProgActiveVectorMap, nextProgDestGhostMap } = React.useMemo(() => {
    const activeVec = new Map<string, { badge: string; title: string }>();
    const destGhost = new Map<string, { badge: string; title: string }>();
    if (
      activeMode !== 'progression' ||
      !progressionSteps ||
      selectedProgressionIdx < 0 ||
      selectedProgressionIdx >= progressionSteps.length - 1
    ) {
      return { nextProgActiveVectorMap: activeVec, nextProgDestGhostMap: destGhost };
    }
    const currStep = progressionSteps[selectedProgressionIdx];
    const nextStep = progressionSteps[selectedProgressionIdx + 1];
    if (!currStep || !nextStep) {
      return { nextProgActiveVectorMap: activeVec, nextProgDestGhostMap: destGhost };
    }
    const nextLabel = nextStep.chord?.name || `Step #${selectedProgressionIdx + 2}`;
    const motions = nextStep.transition?.voiceMotions || [];
    motions.forEach(m => {
      const currFret = currStep.stringFrets?.[m.prevStringIdx] ?? currStep.fret;
      const nextFret = nextStep.stringFrets?.[m.currStringIdx] ?? nextStep.fret;
      if (m.kind === 'pedal_bend') {
        const arrow = m.semitoneDelta > 0 ? '↗' : '↘';
        const tag = `${arrow}${m.mechDeltaLabel || `${Math.abs(m.semitoneDelta)}st`}`;
        activeVec.set(`${m.prevStringIdx}:${currFret}`, {
          badge: tag,
          title: `Next chord (${nextLabel}): ${tag} on S${m.prevStringIdx + 1}`
        });
      } else if (m.kind === 'slide' && nextFret !== currFret) {
        const arrow = nextFret > currFret ? '→' : '←';
        activeVec.set(`${m.prevStringIdx}:${currFret}`, {
          badge: `${arrow}F${nextFret}`,
          title: `Next chord (${nextLabel}): slide bar ${arrow} Fret ${nextFret}`
        });
        const nextNoteName = nextStep.notesData?.[m.currStringIdx]?.note?.getName() || '';
        destGhost.set(`${m.currStringIdx}:${nextFret}`, {
          badge: `${nextNoteName || 'Next'} ${arrow}`,
          title: `Next step target (${nextLabel} @ Fr ${nextFret})`
        });
      }
    });
    return { nextProgActiveVectorMap: activeVec, nextProgDestGhostMap: destGhost };
  }, [activeMode, progressionSteps, selectedProgressionIdx]);

  const resolveCellRoleAndBass = (s: number, f: number, cellD: NoteCellData) => {
    let role: string | number = 0;
    let isBassAnchor = false;
    let isDimmedByGripSpotlight = false;
    let isActiveGripSpotlight = false;

    if (isQuizMode) {
      if (!quizConfig?.isAnswered) {
        return { role: 0, isBassAnchor: false, isDimmedByGripSpotlight: false, isActiveGripSpotlight: false };
      }
      if (effectiveGripOverride) {
        const targetFretForStr = effectiveGripOverride.stringFrets
          ? effectiveGripOverride.stringFrets[s]
          : effectiveGripOverride.fret;
        if (targetFretForStr === f && effectiveGripOverride.strings?.[s]) {
          role = effectiveGripOverride.strings[s] || 0;
          isBassAnchor = effectiveGripOverride.bassStringIdx === s;
        }
      }
      if (!role) {
        if (quizConfig.revealMusicalObject) {
          role = quizConfig.revealMusicalObject.contains(cellD) || 0;
        } else if (effectiveGripOverride?.chord && typeof effectiveGripOverride.chord.contains === 'function') {
          role = effectiveGripOverride.chord.contains(cellD) || 0;
        }
      }
      return { role, isBassAnchor, isDimmedByGripSpotlight: false, isActiveGripSpotlight: false };
    }

    const directHit = directPathwayCellMap.get(`${s}:${f}`);

    if (isGripAnalyzer) {
      if (selectedStrings[s] === f) {
        role = musicalObject ? (musicalObject.contains(cellD) || 'R') : 'R';
      }
    } else if (isSequenceMode) {
      if (effectiveGripOverride) {
        const targetFretForStr = effectiveGripOverride.stringFrets
          ? effectiveGripOverride.stringFrets[s]
          : effectiveGripOverride.fret;
        if (targetFretForStr === f) {
          role = effectiveGripOverride.strings?.[s] || 0;
          isBassAnchor = effectiveGripOverride.bassStringIdx === s;
        }
      }
    } else if (
      isScaleMode &&
      (scaleView === 'harmonized' || scaleView === 'bh4note' || (scaleView === 'single' && activeDiagonalRun)) &&
      directPathwayCellMap.size > 0
    ) {
      if (directHit) {
        role = directHit.role;
        if (directHit.isSelectedStepHit) {
          isActiveGripSpotlight = true;
          if (effectiveGripOverride) {
            isBassAnchor = effectiveGripOverride.bassStringIdx === s;
          }
        } else {
          // Layer 2: Other steps in the active pathway visible as medium-dimmed breadcrumbs (55% opacity)
          isDimmedByGripSpotlight = true;
        }
      } else if (musicalObject) {
        // Layer 3 (Item 4): Always show all remaining diatonic scale degrees below root & above octave across Frets 0-24 as dimmed ghost badges
        role = musicalObject.contains(cellD) || 0;
        isDimmedByGripSpotlight = true;
      }
    } else if (effectiveGripOverride) {
      const targetFretForStr = effectiveGripOverride.stringFrets
        ? effectiveGripOverride.stringFrets[s]
        : effectiveGripOverride.fret;
      if (targetFretForStr === f && effectiveGripOverride.strings?.[s]) {
        role = effectiveGripOverride.strings[s] || 0;
        isBassAnchor = effectiveGripOverride.bassStringIdx === s;
        isActiveGripSpotlight = true;
      } else if ((activeMode === 'chord' || activeMode === 'scale') && musicalObject) {
        role = musicalObject.contains(cellD) || 0;
        isDimmedByGripSpotlight = true;
      }
    } else if (musicalObject) {
      role = musicalObject.contains(cellD) || 0;
      if (activeMode === 'scale' && highlightedPocketFrets.length > 0) {
        if (!highlightedPocketFrets.includes(f)) {
          isDimmedByGripSpotlight = true;
        }
      }
      if (activeMode === 'scale' && scaleSpotlightRoles && scaleSpotlightRoles.size > 0 && role) {
        if (!scaleSpotlightRoles.has(String(role))) {
          isDimmedByGripSpotlight = true;
        }
      }
    }
    return { role, isBassAnchor, isDimmedByGripSpotlight, isActiveGripSpotlight, directHit };
  };

  const flashTouchedCell = (s: number, f: number, durationMs: number = 560) => {
    const key = `${s}:${f}`;
    const existing = touchCellTimersRef.current.get(key);
    if (existing) clearTimeout(existing);
    setActiveTouchedCells(prev => {
      const next = new Set(prev);
      next.add(key);
      return next;
    });
    const timer = setTimeout(() => {
      touchCellTimersRef.current.delete(key);
      setActiveTouchedCells(prev => {
        if (!prev.has(key)) return prev;
        const next = new Set(prev);
        next.delete(key);
        return next;
      });
    }, durationMs);
    touchCellTimersRef.current.set(key, timer);
  };

  const touchPlayLiveRef = React.useRef<{
    psg: PedalSteelGuitar;
    highlightedFret: number;
    effectiveGripOverride: GripCandidate | null;
    selectedStrings: Record<number, number>;
    mutedStrings: Set<number>;
    isGripAnalyzer: boolean;
    isQuizMode: boolean;
    isBlindQuiz: boolean;
    isTouchInspectMode: boolean;
    isTouchPlayMode: boolean;
    isMobileVerticalMode: boolean;
    resolveCellRoleAndBass: typeof resolveCellRoleAndBass;
    onCellClick: typeof onCellClick;
    flashTouchedCell: typeof flashTouchedCell;
    setLastTappedTarget: typeof setLastTappedTarget;
  } | null>(null);

  touchPlayLiveRef.current = {
    psg,
    highlightedFret,
    effectiveGripOverride,
    selectedStrings,
    mutedStrings,
    isGripAnalyzer,
    isQuizMode,
    isBlindQuiz,
    isTouchInspectMode,
    isTouchPlayMode,
    isMobileVerticalMode,
    resolveCellRoleAndBass,
    onCellClick,
    flashTouchedCell,
    setLastTappedTarget
  };

  React.useEffect(() => {
    actionRegistry.current.computeActiveStringPitchAtFret = (stringNum: number, fretNum: number) => {
      const sIdx = Math.max(0, Math.min(psg.notes.length - 1, Number(stringNum) - 1));
      const fIdx = Math.max(0, Math.min(24, Number(fretNum) || 0));
      const cellD = psg.getNoteAt(sIdx, fIdx);
      const { role } = resolveCellRoleAndBass(sIdx, fIdx, cellD);
      const midi = cellD.note ? cellD.note.num : 60;
      const roleStr = role ? String(role) : 'Tone';
      return {
        noteName: cellD.note ? cellD.note.getNameWithOctave() : 'C4',
        shortNoteName: cellD.note ? cellD.note.getName() : 'C',
        midi,
        midiPitch: midi,
        role: roleStr,
        intervalRole: roleStr
      };
    };
  }, [actionRegistry, psg, musicalObject, effectiveGripOverride, activeMode, isQuizMode, quizConfig]);

  React.useEffect(
    () => () => {
      actionRegistry.current.computeActiveStringPitchAtFret = undefined;
    },
    [actionRegistry]
  );

  // Determine Fret Window (Pocket vs Full)
  const quizBadgeFrets = (quizConfig?.cellBadges || []).map(b => b.fret);
  const quizBadgeMinFret = quizBadgeFrets.length > 0 ? Math.min(...quizBadgeFrets) : null;
  const quizBadgeMaxFret = quizBadgeFrets.length > 0 ? Math.max(...quizBadgeFrets) : null;
  const quizSpanExceedsPocket =
    quizBadgeMinFret !== null &&
    quizBadgeMaxFret !== null &&
    quizBadgeMaxFret - quizBadgeMinFret > 5;

  const isPocketWindow = isMobileMode && mobileFretboardMode === 'pocket' && !quizSpanExceedsPocket;
  let startFret = 0;
  let endFret = fbMaxFret;
  if (isPocketWindow) {
    if (quizBadgeMinFret !== null && quizBadgeMaxFret !== null && quizBadgeMaxFret - quizBadgeMinFret > 0) {
      startFret = Math.max(0, Math.min(19, quizBadgeMinFret - 1));
    } else {
      startFret = Math.max(0, Math.min(19, pocketStartFret));
    }
    endFret = Math.min(24, startFret + 5);
  }

  const fretList: number[] = [];
  for (let f = startFret; f <= endFret; f++) fretList.push(f);
  const fretWidths = getRealisticFretWidths(24);
  const totalFretWidthSum = Math.max(
    1,
    fretList.reduce((acc, f) => acc + (fretWidths[f] || 48), 0)
  );
  const { baseWidthPx: baseStickyColWidthPx, basePadPx: baseStickyColPadPx } = getBaseStickyColSpec();
  const stickyColMetrics = computeStaticStickyColumnLayout(
    baseStickyColWidthPx,
    fbZoom.x,
    baseStickyColPadPx
  );
  const stickyHeaderMetrics = computeStaticStickyHeaderLayout(32, fbZoom.x);
  const totalWidthPx = isPocketWindow
    ? undefined
    : baseStickyColWidthPx + totalFretWidthSum;

  // Determine visible string indices when Compact Strings mode is active on mobile
  const visibleStringIndices = React.useMemo(() => {
    const allStrings = Array.from({ length: numStrings }, (_, s) => s);
    if (!isMobileMode || !isCompactStringsMobile) return allStrings;

    const activeSet = new Set<number>();
    if (isGripAnalyzer) {
      Object.keys(selectedStrings).forEach(k => activeSet.add(Number(k)));
    } else if (effectiveGripOverride?.strings) {
      effectiveGripOverride.strings.forEach((r, idx) => {
        if (r) activeSet.add(idx);
      });
    } else {
      for (let s = 0; s < numStrings; s++) {
        const cellD = psg.getNoteAt(s, highlightedFret);
        const { role } = resolveCellRoleAndBass(s, highlightedFret, cellD);
        if (role) activeSet.add(s);
      }
    }
    if (activeSet.size >= 3) {
      return allStrings.filter(s => activeSet.has(s));
    }
    // Fallback to core middle strings (S3..S8)
    return allStrings.filter(s => s >= 2 && s <= Math.min(numStrings - 1, 7));
  }, [
    numStrings,
    isMobileMode,
    isCompactStringsMobile,
    isGripAnalyzer,
    selectedStrings,
    effectiveGripOverride,
    psg,
    highlightedFret
  ]);

  const neckTitle =
    currentNeck === 'lap'
      ? `Lap Steel (${numStrings}-String) Neck`
      : currentNeck === 'c6'
      ? `C6 (${numStrings}-String) Neck`
      : currentNeck === 'e9'
      ? `E9 (${numStrings}-String) Neck`
      : `U12 (${numStrings}-String) Neck`;

  // Compute active sounding notes at highlightedFret for instant harmonic relay
  const activeFretNotesData = psg.getNotesAt(highlightedFret);
  const pulledStringsCount = activeFretNotesData.filter(d => d.delta !== 0).length;
  const activeAudioGlow = isStrummingVisual || isAudioPlayingPulse;

  return (
    <section
      className={`neck-cabinet-frame ${
        isMobileMode && isPinnedMobile && !isCollapsed ? 'is-pinned-mobile' : ''
      }`}
      aria-label="Pedal Steel Fretboard"
    >
      {/* Unified Single-Row Fretboard Action & Navigation Bar */}
      {!hideTopControls && (
      <div className={`flex flex-wrap items-center justify-between gap-1.5 sm:gap-2.5 ${isCollapsed ? '' : 'pb-1.5 sm:pb-2.5 mb-1.5 sm:mb-2.5 border-b border-slate-800'}`}>
        {/* Left: Neck Title, Blind Quiz Badge, Bar Fret Stepper & Quick Inlay Landmarks */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          <h2
            className="font-display text-sm sm:text-base font-semibold tracking-tight whitespace-nowrap"
            style={{ color: 'var(--pg-text-main)' }}
          >
            {neckTitle}
          </h2>

          {!isCollapsed && (
            <>
              {isQuizMode && (
                <>
                  <span
                    data-testid="fretboard-blind-quiz-pill"
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-mono text-[11px] font-extrabold whitespace-nowrap ${
                      quizConfig?.isAnswered
                        ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                        : 'bg-amber-500/20 border-amber-400/60 text-amber-300'
                    }`}
                    title={
                      quizConfig?.isAnswered
                        ? 'Answer revealed on fretboard'
                        : 'Note names, interval roles, and pedal pull functions are masked until answered'
                    }
                  >
                    <span>{quizConfig?.isAnswered ? 'Answer Revealed' : 'Blind Neck'}</span>
                  </span>
                  {quizConfig?.isAnswered &&
                    (quizConfig.revealContextLabel || quizConfig.revealMusicalObject?.name) && (
                      <span
                        data-testid="fretboard-reveal-context-pill"
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border bg-sky-500/20 border-sky-400/60 text-sky-200 font-mono text-[11px] font-extrabold whitespace-nowrap"
                        title="Other locations of the question's chord tones, interval notes, or key degrees illuminated across the neck"
                      >
                        <span>
                          Context: {quizConfig.revealContextLabel || quizConfig.revealMusicalObject?.name}
                        </span>
                      </span>
                    )}
                </>
              )}

              {/* Active Grip Spotlight Reset Pill Across Chord Atlas, Scale Maps & Voice-Leading Studio */}
              {!isQuizMode && effectiveGripOverride && onClearGrip && (
                <button
                  type="button"
                  onClick={onClearGrip}
                  data-testid="fretboard-active-grip-spotlight-pill"
                  data-tooltip={`Grip Spotlight active at Fret ${effectiveGripOverride.fret} (${effectiveGripOverride.chord?.name || musicalObject?.name || 'Voicing'} · ${effectiveGripOverride.mechLabel || 'Open'}) — Only spotlighted strings are accented. Click to clear and illuminate all chord/scale tones across the full neck.`}
                  title={`Grip Spotlight active (Fret ${effectiveGripOverride.fret} · ${effectiveGripOverride.mechLabel || 'Open'}). Click × Clear to return to full-neck chord/scale view.`}
                  className="luthier-btn px-2.5 py-0.5 text-[11px] font-semibold text-amber-300"
                >
                  <span>Grip Spotlight (Fr {effectiveGripOverride.fret}) · × Clear</span>
                </button>
              )}

              {/* 5-Fret Scale Pocket Spotlight Reset Pill + Ghost Pull Hints Toggle */}
              {!isQuizMode && !effectiveGripOverride && activeMode === 'scale' && highlightedPocketFrets.length > 0 && onClearPocketSpotlight && (
                <>
                  <button
                    type="button"
                    onClick={onClearPocketSpotlight}
                    data-testid="fretboard-pocket-spotlight-pill"
                    title="Click to clear 5-Fret Pocket spotlight and restore full 24-fret brightness"
                    className="luthier-btn px-2.5 py-0.5 text-[11px] font-semibold"
                  >
                    <span>
                      Pocket Frets {Math.min(...highlightedPocketFrets)}–{Math.max(...highlightedPocketFrets)}
                    </span>
                    <span className="text-amber-300 font-bold ml-1">× All</span>
                  </button>
                  <button
                    type="button"
                    data-testid="fb-toggle-ghost-pulls-btn"
                    aria-pressed={showScaleGhostPulls}
                    onClick={() => setShowScaleGhostPulls(prev => !prev)}
                    title="Show or hide unlatched pedal/lever Ghost Pull hints (↗A, ↗B, ↘LKR) inside the active scale pocket"
                    className={`px-2 py-0.5 rounded-md border text-[11px] font-bold cursor-pointer transition-colors ${
                      showScaleGhostPulls
                        ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-200'
                        : 'luthier-btn text-slate-400'
                    }`}
                  >
                    {showScaleGhostPulls ? '↗ Pull Hints ON' : '↗ Pull Hints'}
                  </button>
                </>
              )}

              {/* Full-Neck Map Scale Degree / Skeleton Spotlight Reset Pill */}
              {!isQuizMode && !effectiveGripOverride && activeMode === 'scale' && scaleSpotlightRoles && scaleSpotlightRoles.size > 0 && onClearScaleSpotlightRoles && (
                <button
                  type="button"
                  onClick={onClearScaleSpotlightRoles}
                  data-testid="fretboard-scale-skeleton-spotlight-pill"
                  title="Click to clear active scale-degree skeleton filter and illuminate all scale tones"
                  className="luthier-btn px-2.5 py-0.5 text-[11px] font-semibold"
                >
                  <span>Filtered ({scaleSpotlightRoles.size} tones)</span>
                  <span className="text-amber-300 font-bold ml-1">× All</span>
                </button>
              )}

              {/* Interactive Bar Position Stepper */}
              <div className="inline-flex items-center rounded-md bg-slate-900 border border-slate-700/80 p-0.5 font-mono text-xs tabular-nums">
                <button
                  type="button"
                  onClick={() => onFretClick(Math.max(0, highlightedFret - 1))}
                  className="px-1.5 py-0.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Slide bar down 1 fret ([)"
                  aria-label="Previous Fret"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <span className="px-2 py-0.5 font-bold text-sky-300 whitespace-nowrap min-w-[88px] text-center inline-block tabular-nums">
                  Bar @ Fret {highlightedFret}
                </span>
                <button
                  type="button"
                  onClick={() => onFretClick(Math.min(24, highlightedFret + 1))}
                  className="px-1.5 py-0.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  title="Slide bar up 1 fret (])"
                  aria-label="Next Fret"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Quick Inlay Fret Jumpers (Single Suit-Marker Fret Jump Bar across all viewports) */}
              <div className="inline-flex flex-wrap items-center gap-1 font-mono text-[11px] tabular-nums">
                {[
                  { f: 0, label: '0', tip: 'Jump bar to Open Nut (Fret 0)' },
                  { f: 3, label: markerStyle === 'dots' ? '3●' : '3♦', tip: 'Jump bar to Fret 3 (Diamond Inlay ♦ — Minor 3rd landmark)' },
                  { f: 5, label: markerStyle === 'dots' ? '5●' : '5♠', tip: 'Jump bar to Fret 5 (Spade Inlay ♠ — Perfect 4th / Subdominant landmark)' },
                  { f: 7, label: markerStyle === 'dots' ? '7●' : '7♣', tip: 'Jump bar to Fret 7 (Club Inlay ♣ — Perfect 5th / Dominant landmark)' },
                  { f: 9, label: markerStyle === 'dots' ? '9●' : '9♥', tip: 'Jump bar to Fret 9 (Heart Inlay ♥ — Major 6th / Relative Minor landmark)' },
                  { f: 12, label: markerStyle === 'dots' ? '12●●' : '12♠♠', tip: 'Jump bar to Fret 12 (Double Octave Spades Inlay ♠♠)' },
                  { f: 15, label: markerStyle === 'dots' ? '15●' : '15♦', tip: 'Jump bar to Fret 15 (Upper Diamond Inlay ♦)' }
                ].map(j => (
                  <button
                    key={j.f}
                    type="button"
                    onClick={() => onFretClick(j.f)}
                    className={`px-1.5 py-0.5 rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      highlightedFret === j.f
                        ? 'bg-sky-600 text-white font-bold'
                        : 'bg-slate-900/70 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800'
                    }`}
                    title={j.tip}
                  >
                    {j.label}
                  </button>
                ))}
              </div>

              {/* Live Audio Readout (isolated subscription so plucks never re-render Fretboard or wrap header) */}
              <LiveAudioStatusPill
                activeMode={activeMode}
                isBlindQuiz={isBlindQuiz}
                isStrummingVisual={isStrummingVisual}
              />
            </>
          )}
        </div>

        {/* Right: Unified Strum/Audition Cluster + Send/Stamp Split Action + Display Switches */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap font-mono">
          {!isCollapsed && (
            <>
              {/* Unified Play Button with Visual Audio Waveform Confirmation */}
              <button
                type="button"
                onClick={handleVisualStrumClick}
                data-testid="fretboard-strum-grip-btn"
                data-audio-active={activeAudioGlow ? 'true' : 'false'}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1 text-xs font-bold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  activeAudioGlow
                    ? 'luthier-btn-live ring-2 ring-emerald-300 shadow-[0_0_14px_rgba(16,185,129,0.5)] scale-102'
                    : 'luthier-btn-brass'
                }`}
                title={`Play active voicing at Fret ${highlightedFret} (Spacebar)`}
              >
                <Play className="w-3 h-3 fill-current" />
                <span>Play</span>
                <span aria-hidden="true" className="inline-flex items-end gap-0.5 h-3 ml-0.5">
                  <span
                    className={`w-0.5 rounded-full transition-all duration-150 ${
                      activeAudioGlow ? 'h-3 bg-white animate-bounce' : 'h-1.5 bg-current opacity-60'
                    }`}
                  />
                  <span
                    className={`w-0.5 rounded-full transition-all duration-150 ${
                      activeAudioGlow ? 'h-2.5 bg-white animate-pulse' : 'h-2 bg-current opacity-60'
                    }`}
                  />
                  <span
                    className={`w-0.5 rounded-full transition-all duration-150 ${
                      activeAudioGlow ? 'h-3 bg-white animate-bounce' : 'h-1 bg-current opacity-60'
                    }`}
                  />
                </span>
              </button>

              {!isQuizMode && (
                <button
                  type="button"
                  data-testid="fretboard-touch-play-btn"
                  aria-pressed={isTouchPlayMode}
                  onClick={() => setIsTouchPlayMode(prev => !prev)}
                  title={
                    isTouchPlayMode
                      ? 'Touch Play Locked ON: Swipe across strings to strum highlighted chord/scale tones & multi-touch notes without scrolling the neck'
                      : 'Enable Touch Play Lock: Freeze fretboard scroll/zoom so you can tap multiple notes at once or strum across strings'
                  }
                  className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    isTouchPlayMode
                      ? 'luthier-btn-live ring-1 ring-amber-400 text-amber-200'
                      : 'luthier-btn'
                  }`}
                >
                  <span>{isTouchPlayMode ? '✋ Play Lock ON' : '✋ Touch Play'}</span>
                </button>
              )}

              {/* Prominent Clear Grip Button in Fretboard Cabinet Toolbar (Strictly Scoped to Chord Identifier when strings are selected) */}
              {onClearGrip && isGripAnalyzer && selectedNoteCount > 0 && (
                <button
                  type="button"
                  onClick={onClearGrip}
                  data-testid="fretboard-clear-grip-btn"
                  title="Clear all selected strings on the fretboard and reset harmonic lens (Esc / Backspace)"
                  className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-md border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer bg-rose-500/20 hover:bg-rose-500/30 border-rose-400 text-rose-200 shadow-xs"
                >
                  <span>× Clear ({selectedNoteCount})</span>
                </button>
              )}

              {/* Unified Send / Stamp Selection Split-Button Cluster */}
              {!isQuizMode && (
                <div className="relative inline-flex items-center" ref={sendMenuRef}>
                  <button
                    type="button"
                    onClick={onStampToTab}
                    data-testid="fretboard-stamp-to-tab-btn"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-l-md border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] hover:border-[var(--pg-border-bright)] text-xs font-semibold text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    title="Stamp the currently highlighted notes on the fretboard into Tab & Staff Studio"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tab</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsSendMenuOpen(prev => !prev)}
                    data-testid="fretboard-send-selection-menu-btn"
                    aria-expanded={isSendMenuOpen}
                    title="Send active fretboard voicing to another studio mode"
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-r-md border-y border-r text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isSendMenuOpen
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-[var(--pg-accent-amber)]'
                        : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] hover:border-[var(--pg-border-bright)] text-slate-200'
                    }`}
                  >
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>

                  {isSendMenuOpen && (
                    <div
                      data-testid="fretboard-send-selection-popover"
                      style={sendMenuPopoverStyle}
                      className="luthier-popover absolute right-0 top-full mt-1.5 w-64 p-2 z-50 space-y-1 text-xs font-ui"
                    >
                      <div
                        className="px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] border-b"
                        style={{ color: 'var(--pg-text-muted)', borderColor: 'var(--pg-border)' }}
                      >
                        Send Fret {highlightedFret} Selection
                      </div>
                      {onTransportToGripLab && activeMode !== 'gripanalyzer' && (
                        <button
                          type="button"
                          data-testid="pipeline-to-grip-lab-btn"
                          onClick={() => {
                            onTransportToGripLab();
                            setIsSendMenuOpen(false);
                          }}
                          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[var(--pg-bg-elevated)] font-semibold cursor-pointer text-left"
                          style={{ color: 'var(--pg-text-main)' }}
                        >
                          <span>Chord Identifier</span>
                          <span className="text-[10px]" style={{ color: 'var(--pg-text-muted)' }}>Identify</span>
                        </button>
                      )}
                      {onTransportToProgression && activeMode !== 'progression' && (
                        <button
                          type="button"
                          data-testid="pipeline-to-progression-btn"
                          onClick={() => {
                            onTransportToProgression();
                            setIsSendMenuOpen(false);
                          }}
                          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[var(--pg-bg-elevated)] font-semibold cursor-pointer text-left"
                          style={{ color: 'var(--pg-text-main)' }}
                        >
                          <span>Voice-Leading Studio</span>
                          <span className="px-1.5 py-0.2 rounded-full border border-[var(--pg-border)] text-[10px] font-mono tabular-nums" style={{ color: 'var(--pg-text-muted)' }}>
                            {progressionCount}
                          </span>
                        </button>
                      )}
                      {onTransportToChart && activeMode !== 'nnschart' && (
                        <button
                          type="button"
                          data-testid="pipeline-to-chart-btn"
                          onClick={() => {
                            onTransportToChart();
                            setIsSendMenuOpen(false);
                          }}
                          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[var(--pg-bg-elevated)] font-semibold cursor-pointer text-left"
                          style={{ color: 'var(--pg-text-main)' }}
                        >
                          <span>Nashville Charts</span>
                          <span className="text-[10px]" style={{ color: 'var(--pg-text-muted)' }}>Chart</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          onStampToTab();
                          setIsSendMenuOpen(false);
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[var(--pg-bg-elevated)] font-semibold cursor-pointer text-left"
                        style={{ color: 'var(--pg-text-main)' }}
                      >
                        <span>Tab &amp; Staff Studio</span>
                        <span className="px-1.5 py-0.2 rounded-full border border-[var(--pg-border)] text-[10px] font-mono tabular-nums text-amber-300">
                          {tabStepCount}
                        </span>
                      </button>
                      {onTransportToChords && activeMode !== 'chord' && (
                        <button
                          type="button"
                          data-testid="pipeline-to-chords-btn"
                          onClick={() => {
                            onTransportToChords();
                            setIsSendMenuOpen(false);
                          }}
                          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[var(--pg-bg-elevated)] font-semibold cursor-pointer text-left"
                          style={{ color: 'var(--pg-text-main)' }}
                        >
                          <span>Chord Atlas</span>
                          <span className="text-[10px]" style={{ color: 'var(--pg-text-muted)' }}>Voicings</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Progressive-Disclosure Neck View Popover (Display Mode, Fret Span & Compact) */}
              <div className="relative shrink-0" ref={neckViewRef}>
                <button
                  type="button"
                  data-testid="fretboard-neck-view-btn"
                  aria-expanded={isNeckViewPopoverOpen}
                  onClick={() => setIsNeckViewPopoverOpen(prev => !prev)}
                  className={`luthier-btn px-2.5 py-0.5 sm:py-1 text-[11px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    isNeckViewPopoverOpen ? 'border-[var(--pg-accent-amber)] text-amber-300' : ''
                  }`}
                  title="Open Neck View options (Note/Interval Labels, 12/24 Fret Span, Compact Spacing)"
                >
                  <Sliders className="w-3 h-3" />
                  <span>Neck View</span>
                  <span className="px-1 rounded bg-slate-900/90 border border-slate-700 text-[10px] font-mono text-amber-300">
                    {fbMaxFret}F{effectiveSlimNeck ? '·Slim' : ''}
                  </span>
                </button>

                <div
                  data-testid="fretboard-neck-view-popover"
                  style={neckViewPopoverStyle}
                  className={`${
                    isNeckViewPopoverOpen ? 'block' : 'hidden'
                  } luthier-popover absolute right-0 mt-1.5 w-[min(90vw,280px)] p-3 z-50 space-y-2.5 font-ui text-xs shadow-2xl`}
                >
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                      Cell Labels
                    </span>
                    <div
                      className="grid grid-cols-3 rounded-md p-0.5 border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] text-[11px] font-ui"
                      title="Choose whether fretboard cells display Note Names, Interval Roles, or Note + Role"
                    >
                      <button
                        type="button"
                        onClick={() => onFbViewChange('both')}
                        title="Show both Pitch Name and Interval Role on each fretboard cell (e.g., E·M3)"
                        className={`px-1.5 py-1 rounded font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          fbView === 'both'
                            ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        Note + Role
                      </button>
                      <button
                        type="button"
                        onClick={() => onFbViewChange('note')}
                        title="Show only Pitch Names on fretboard cells (e.g., C, E, G)"
                        className={`px-1.5 py-1 rounded font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          fbView === 'note'
                            ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        Notes
                      </button>
                      <button
                        type="button"
                        onClick={() => onFbViewChange('interval')}
                        title="Show only Interval Roles on fretboard cells (e.g., R, M3, P5, m7)"
                        className={`px-1.5 py-1 rounded font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          fbView === 'interval'
                            ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        Intervals
                      </button>
                    </div>
                  </div>

                  {(!isMobileMode || mobileFretboardMode !== 'pocket') && (
                    <div className="space-y-1">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                        Neck Span
                      </span>
                      <div
                        className="grid grid-cols-2 rounded-md p-0.5 border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] text-[11px] font-ui"
                        title="Toggle between 12-Fret compact view (wider cells) and full 24-Fret neck"
                      >
                        <button
                          type="button"
                          data-fret-span="12"
                          onClick={() => onFbMaxFretChange(12)}
                          title="12-Fret First Octave View"
                          className={`px-2 py-1 rounded font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            fbMaxFret === 12
                              ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          12 Frets
                        </button>
                        <button
                          type="button"
                          data-fret-span="24"
                          onClick={() => onFbMaxFretChange(24)}
                          title="Full 24-Fret Two-Octave Neck View"
                          className={`px-2 py-1 rounded font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            fbMaxFret === 24
                              ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          24 Frets
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between pt-1 border-t" style={{ borderColor: 'var(--pg-border)' }}>
                    <span className="text-[11px] font-semibold text-slate-300">Row Spacing</span>
                    <button
                      type="button"
                      onClick={handleToggleSlimNeck}
                      data-testid="fretboard-slim-neck-btn"
                      aria-pressed={effectiveSlimNeck}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        effectiveSlimNeck
                          ? 'border-[var(--pg-accent-amber)] bg-amber-500/15 text-amber-300'
                          : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] hover:border-[var(--pg-border-bright)] text-slate-300'
                      }`}
                      title="Toggle Compact Neck string row spacing"
                    >
                      {effectiveSlimNeck ? <Maximize2 className="w-3 h-3" /> : <Minimize2 className="w-3 h-3" />}
                      <span>{effectiveSlimNeck ? 'Compact On' : 'Compact Off'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          {onToggleCollapsed && (
            <button
              type="button"
              data-testid="fretboard-collapse-toggle-btn"
              onClick={onToggleCollapsed}
              className="luthier-btn px-2 sm:px-2.5 py-0.5 sm:py-1 text-[11px] font-semibold whitespace-nowrap shrink-0"
              title={isCollapsed ? 'Expand full interactive Pedal Steel Neck' : 'Hide Neck to focus on workspace below'}
            >
              <span>{isCollapsed ? 'Show Neck' : 'Hide Neck'}</span>
            </button>
          )}
        </div>
      </div>
      )}

      {!isCollapsed && (
        <>
          {/* Real-Time Sequence Fingerboard Ribbon & Frozen Voice Editor Bar (Voice-Leading Studio & Nashville Charts) */}
          {isSequenceMode && !isTabMode && progressionSteps && progressionSteps.length > 0 && (
            <div
              className="mb-1.5 sm:mb-2.5 p-1.5 sm:p-2 rounded-lg luthier-well flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 font-mono text-xs"
              data-testid={
                isChartMode
                  ? 'fretboard-chart-strip'
                  : 'fretboard-progression-strip'
              }
            >
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                {onToggleProgressionPlay && (
                  <button
                    type="button"
                    onClick={onToggleProgressionPlay}
                    data-testid="fretboard-prog-play-freeze-btn"
                    title={
                      isProgressionPlaying
                        ? `Freeze ${isChartMode ? 'chart measure' : isTabMode ? 'tab beat' : 'progression step'} to edit individual string voices and pedal pulls on the fretboard`
                        : `Play ${isChartMode ? 'chart' : isTabMode ? 'tab score' : 'progression'} in real time across the fretboard`
                    }
                    className={`luthier-btn-live px-2.5 py-1 text-[11px] sm:text-xs ${
                      isProgressionPlaying ? '!bg-rose-600' : ''
                    }`}
                  >
                    {isProgressionPlaying ? (
                      <>
                        <Square className="w-3 h-3 fill-current" />
                        <span>{isChartMode ? 'Freeze Bar' : isTabMode ? 'Freeze Beat' : 'Freeze Step'}</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3 fill-current" />
                        <span>Play Sequence</span>
                      </>
                    )}
                  </button>
                )}

                <span
                  data-testid="fretboard-prog-status-badge"
                  className={`px-2 py-0.5 rounded border text-[10px] sm:text-[11px] font-semibold ${
                    isProgressionPlaying
                      ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                      : 'border-[var(--pg-border)] text-slate-300'
                  }`}
                >
                  <span className="sm:hidden">
                    {isProgressionPlaying
                      ? `LIVE #${selectedProgressionIdx + 1}/${progressionSteps.length}`
                      : `STEP #${selectedProgressionIdx + 1}/${progressionSteps.length} · Tap cells/pedals`}
                  </span>
                  <span className="hidden sm:inline">
                    {isProgressionPlaying
                      ? `LIVE ${isChartMode ? 'BAR' : isTabMode ? 'BEAT' : 'STEP'} #${selectedProgressionIdx + 1}/${progressionSteps.length}`
                      : `FROZEN ${isChartMode ? 'BAR' : isTabMode ? 'BEAT' : 'STEP'} #${selectedProgressionIdx + 1}/${progressionSteps.length} · Click fretboard cells or pedals to toggle/alter voices`}
                  </span>
                </span>
              </div>

              {/* Interactive Step/Bar/Beat Pills on Fingerboard (Wraps cleanly with zero horizontal scrollbar) */}
              <div className="flex flex-wrap items-center gap-1 py-0.5 max-w-full">
                {progressionSteps.map((st, idx) => {
                  const isSelected = idx === selectedProgressionIdx;
                  const activeNoteCount = (st.strings || []).filter(Boolean).length;
                  const unitLabel = isChartMode ? 'Bar' : isTabMode ? 'Beat' : 'Step';
                  return (
                    <button
                      key={idx}
                      type="button"
                      data-testid={`fretboard-prog-step-pill-${idx}`}
                      onClick={() => onSelectProgressionStep && onSelectProgressionStep(idx)}
                      title={`Select ${unitLabel} #${idx + 1}: ${st.chord?.name || 'Voicing'} @ Fret ${st.fret} (${st.mechLabel || 'Open'}) · ${activeNoteCount} voices`}
                      className={`px-2 py-0.5 sm:py-1 rounded-md border text-[10px] sm:text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                        isSelected
                          ? isProgressionPlaying
                            ? 'bg-emerald-600 border-emerald-400 text-white'
                            : 'bg-[var(--pg-accent-amber)] border-transparent text-[var(--pg-accent-amber-ink)] font-bold'
                          : 'luthier-btn'
                      }`}
                    >
                      <span>
                        {idx + 1}. {st.chord?.name || 'Voicing'}
                      </span>
                      <span
                        className={`ml-1 text-[9.5px] sm:text-[10px] ${
                          isSelected
                            ? isProgressionPlaying
                              ? 'text-emerald-100'
                              : 'opacity-80'
                            : 'text-amber-300'
                        }`}
                      >
                        F{st.fret}·{st.mechLabel || 'Open'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Docked Scale Topology Controls & Interactive Step Scrubber (Available Across All Scale Maps Views) */}
          {isScaleMode && musicalObject && (
            <div
              data-testid="fretboard-scale-topology-bar"
              className="mb-1.5 sm:mb-2 p-2 rounded-lg bg-slate-950/95 border border-slate-800 space-y-1.5 font-mono text-xs"
            >
              {/* Universal Target-Tone & Degree Spotlight Bar (Works across Pockets, Runs, Harmonized & 4-Str) */}
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="flex flex-wrap items-center gap-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 mr-0.5">
                    Target Tones:
                  </span>
                  {[
                    { id: 'all', label: 'All Notes' },
                    { id: 'triad', label: 'Triad (1–3–5)' },
                    { id: 'seventh', label: '7th Arp (1–3–5–7)' },
                    { id: 'pentatonic', label: 'Pentatonic (1–2–3–5–6)' },
                    { id: 'guideTones', label: 'Guide Tones (3 & 7)' }
                  ].map(p => {
                    const isAct =
                      p.id === 'all'
                        ? (!scaleSpotlightRoles || scaleSpotlightRoles.size === 0) && activeSkeletonPresetId === 'all'
                        : activeSkeletonPresetId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        data-testid={`fb-skeleton-preset-${p.id}`}
                        onClick={() => {
                          setActiveSkeletonPresetId(p.id);
                          const preset = FULL_NECK_SKELETON_PRESETS.find(pr => pr.id === p.id);
                          const allRoles = musicalObject.getAllToneTypes();
                          if (!preset || !preset.roles) {
                            onScaleSpotlightRolesChange?.(null);
                          } else {
                            const nextSet = new Set<string>(
                              allRoles.filter((r: string) => preset.roles!.includes(r))
                            );
                            onScaleSpotlightRolesChange?.(nextSet.size > 0 ? nextSet : null);
                          }
                        }}
                        className={`px-2 py-0.5 rounded border text-[10.5px] font-bold cursor-pointer transition-colors ${
                          isAct
                            ? 'bg-emerald-600 border-emerald-300 text-white'
                            : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                        }`}
                      >
                        {p.label}
                      </button>
                    );
                  })}
                </div>

                {/* Individual Scale Degree Toggles */}
                <div
                  id="scaleDegreeBitmaskBar"
                  data-pg-keep-pro="1"
                  className="pg-pro-only flex flex-wrap items-center gap-1"
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-0.5">
                    Degrees:
                  </span>
                  {musicalObject.getAllToneTypes().map((roleKey: string, idx: number) => {
                    const degMap: Record<string, string> = {
                      R: '1', m2: '♭2', M2: '2', m3: '♭3', M3: '3', P4: '4',
                      d5: '♭5', P5: '5', A5: '♯5', M6: '6', d7: '°7', m7: '♭7', M7: '7'
                    };
                    const degLabel = degMap[roleKey] || roleKey;
                    const isHi =
                      !scaleSpotlightRoles || scaleSpotlightRoles.size === 0 || scaleSpotlightRoles.has(roleKey);
                    const roleCss = `${roleKey} ${String(roleKey).includes('°') ? 'dim-passing' : ''}`;
                    return (
                      <button
                        key={roleKey || idx}
                        type="button"
                        data-testid={`fb-degree-toggle-${roleKey}`}
                        onClick={() => {
                          const allRoles: string[] = musicalObject.getAllToneTypes();
                          setActiveSkeletonPresetId('custom');
                          const curr =
                            scaleSpotlightRoles && scaleSpotlightRoles.size > 0
                              ? new Set<string>(scaleSpotlightRoles)
                              : new Set<string>(allRoles);
                          if (curr.has(roleKey)) curr.delete(roleKey);
                          else curr.add(roleKey);
                          if (curr.size === 0 || curr.size === allRoles.length) {
                            setActiveSkeletonPresetId('all');
                            onScaleSpotlightRolesChange?.(null);
                          } else {
                            onScaleSpotlightRolesChange?.(curr);
                          }
                        }}
                        className={`px-1.5 py-0.5 rounded font-extrabold text-[10px] cursor-pointer transition-all ${roleCss} ${
                          isHi ? 'ring-1 ring-white opacity-100' : 'opacity-30 hover:opacity-75'
                        }`}
                      >
                        {degLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* TOPOLOGY A: Scale Runs & Licks ('runs' / 'single') — 4-Mode Run Topology & Start Octave Selector */}
              {isSingleOrRunsView && (
                <>

                  {/* 4-Mode Scale Run Topology & Permutation Selector + Starting Octave Register Selector */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-slate-800/80">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400 mr-0.5">
                          Run Topology:
                        </span>
                        <button
                          type="button"
                          data-testid="fb-diagonal-run-off"
                          onClick={() => {
                            setActiveDiagonalRunId('off');
                            setScaleRunTopologyMode('off');
                            setSelectedScalePathStepIdx(null);
                            if (activeGripOverride) onClearGrip?.();
                          }}
                          className={`px-2 py-0.5 rounded border text-[10.5px] font-bold cursor-pointer ${
                            activeDiagonalRunId === 'off' && scaleRunTopologyMode === 'off'
                              ? 'bg-sky-600 border-sky-300 text-white'
                              : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
                          }`}
                        >
                          Off
                        </button>
                        {(
                          [
                            { id: 'vertical', label: 'Vertical Box', tip: 'Single-Fret Box (±2 frets around anchor)' },
                            { id: 'horizontal', label: 'Horizontal', tip: 'Single-String Linear climb across Frets 0–24' },
                            { id: 'diagonal', label: 'Diagonal', tip: 'Cross-String Diagonal climb from low to high registers' },
                            { id: 'hybrid', label: 'Hybrid Permutations', tip: 'Procedural combinations of vertical pedal pockets + horizontal slides' }
                          ] as const
                        ).map(tMode => {
                          const isAct = scaleRunTopologyMode === tMode.id;
                          return (
                            <button
                              key={tMode.id}
                              type="button"
                              data-testid={`fb-run-topology-${tMode.id}`}
                              onClick={() => {
                                setScaleRunTopologyMode(tMode.id);
                                setActiveDiagonalRunId('off');
                                setSelectedScalePathStepIdx(null);
                                if (activeGripOverride) onClearGrip?.();
                              }}
                              title={tMode.tip}
                              className={`px-2 py-0.5 rounded border text-[10.5px] font-bold cursor-pointer ${
                                isAct
                                  ? 'bg-amber-500 border-amber-300 text-slate-950 font-extrabold'
                                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                              }`}
                            >
                              {tMode.label}
                            </button>
                          );
                        })}

                        {scaleRunTopologyMode === 'hybrid' && (
                          <button
                            type="button"
                            data-testid="fb-run-next-hybrid-btn"
                            onClick={() => {
                              setHybridPermutationSeed(prev => prev + 1);
                              setSelectedScalePathStepIdx(null);
                              if (activeGripOverride) onClearGrip?.();
                            }}
                            title="Generate next Hybrid Scale Run Permutation"
                            className="px-2 py-0.5 rounded border border-purple-400/60 bg-purple-950/70 hover:bg-purple-900 text-purple-200 text-[10.5px] font-extrabold cursor-pointer"
                          >
                            Next Variation (#{(hybridPermutationSeed % 12) + 1})
                          </button>
                        )}
                      </div>

                      {/* Mechanics Mode Toggle (Open Strings Only vs + Pedals & Levers) */}
                      {scaleRunTopologyMode !== 'off' && (
                        <div
                          data-testid="fb-run-mechanics-group"
                          className="inline-flex items-center rounded bg-slate-900 p-0.5 border border-slate-700 text-[10px]"
                        >
                          <button
                            type="button"
                            data-testid="fb-run-mech-open"
                            onClick={() => setScaleRunMechanicsMode('openOnly')}
                            className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                              scaleRunMechanicsMode === 'openOnly'
                                ? 'bg-emerald-600 text-white'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            Open Only
                          </button>
                          <button
                            type="button"
                            data-testid="fb-run-mech-pedals"
                            onClick={() => setScaleRunMechanicsMode('pedalAssisted')}
                            className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                              scaleRunMechanicsMode === 'pedalAssisted'
                                ? 'bg-amber-500 text-slate-950 font-extrabold'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            + Pedals & Levers
                          </button>
                        </div>
                      )}

                      {/* Starting Octave Selector (Low / Mid / High / 2-Octave Full) */}
                      {diagonalOctaveOptions.length > 0 && (
                        <div
                          data-testid="fb-diagonal-octave-group"
                          className="inline-flex flex-wrap items-center gap-1 pl-1.5 border-l border-slate-800"
                        >
                          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300 mr-0.5">
                            Start Octave:
                          </span>
                          {diagonalOctaveOptions.map(opt => {
                            const isOctAct = diagonalStartOctave === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                data-testid={`fb-diagonal-octave-${opt.id}`}
                                onClick={() => {
                                  setDiagonalStartOctave(opt.id);
                                  if (scaleRunTopologyMode === 'off' && activeDiagonalRunId === 'off') {
                                    setScaleRunTopologyMode('diagonal');
                                  }
                                  setSelectedScalePathStepIdx(null);
                                  if (activeGripOverride) onClearGrip?.();
                                  if ((opt.id === 'high' || opt.id === 'two_octave') && fbMaxFret < 24) {
                                    onFbMaxFretChange(24);
                                  }
                                }}
                                title={`${opt.label}`}
                                className={`px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer transition-colors ${
                                  isOctAct
                                    ? 'bg-cyan-600 border-cyan-300 text-white font-extrabold'
                                    : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {activeDiagonalRun && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          data-testid="fb-play-diagonal-run-btn"
                          onClick={() => {
                            soundEngine.init();
                            const events = activeDiagonalRun.steps.map((st: any, idx: number) => ({
                              stepIndex: idx,
                              timeOffsetSec: idx * 0.22,
                              durationSec: 0.42,
                              triggerAudio: (audioTime: number) => {
                                const tempPsg = psg.getCopy();
                                const act: Record<string, boolean> = {};
                                (st.mechList || []).forEach((m: string) => {
                                  act[m] = true;
                                });
                                tempPsg.applyActuatedState(act);
                                const cellD = tempPsg.getNoteAt(st.sIdx, st.fret);
                                if (cellD?.note) {
                                  soundEngine.playNote(cellD.note, {
                                    startNote: cellD.openFretNote,
                                    stringIdx: st.sIdx,
                                    fret: st.fret,
                                    duration: 0.42,
                                    audioTime
                                  });
                                }
                              }
                            }));
                            soundEngine.startSequenceScheduler({
                              events,
                              totalDurationSec: activeDiagonalRun.steps.length * 0.22 + 0.25,
                              loop: false,
                              onVisualStepChange: (stepIdx: number) => {
                                setSelectedScalePathStepIdx(stepIdx);
                              }
                            });
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] font-bold cursor-pointer"
                        >
                          <Volume2 className="w-3 h-3" />
                          <span>Play Run</span>
                        </button>
                        {onStampScaleRunToTab && (
                          <button
                            type="button"
                            data-testid="fb-stamp-diagonal-run-tab-btn"
                            onClick={() => {
                              const runGrips = activeDiagonalRun.steps.map((st: any) => {
                                const stringsArr = Array(psg.notes.length).fill(0);
                                stringsArr[st.sIdx] = st.role || 'R';
                                const tempPsg = psg.getCopy();
                                const act: Record<string, boolean> = {};
                                (st.mechList || []).forEach((m: string) => {
                                  act[m] = true;
                                });
                                tempPsg.applyActuatedState(act);
                                return {
                                  grip: {
                                    fret: st.fret,
                                    isSlant: false,
                                    mechList: st.mechList,
                                    mechLabel: st.mechLabel,
                                    strings: stringsArr,
                                    stringFrets: stringsArr.map(r => (r ? st.fret : null)),
                                    bassStringIdx: st.sIdx,
                                    notesData: tempPsg.getNotesAt(st.fret)
                                  },
                                  label: `${st.noteName} (${st.role})`
                                };
                              });
                              onStampScaleRunToTab(runGrips, `${activeDiagonalRun.name}`);
                            }}
                            className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-amber-300 text-[10.5px] font-bold cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Tab</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Interactive Diagonal Run Step Scrubber (when a Diagonal Run is active) */}
                  {activeDiagonalRun && activeDiagonalRun.steps?.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-slate-800/80">
                      <button
                        type="button"
                        data-testid="fb-diag-all-steps-btn"
                        onClick={() => {
                          setSelectedScalePathStepIdx(null);
                          if (activeGripOverride) onClearGrip?.();
                        }}
                        className={`px-2 py-0.5 rounded border text-[10.5px] font-bold cursor-pointer ${
                          selectedScalePathStepIdx === null
                            ? 'bg-emerald-600 border-emerald-300 text-white'
                            : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                        }`}
                      >
                        All {activeDiagonalRun.steps.length} Notes
                      </button>

                      <div className="inline-flex items-center rounded border border-slate-700 bg-slate-900 overflow-hidden">
                        <button
                          type="button"
                          data-testid="fb-diag-prev-step-btn"
                          onClick={() => {
                            const total = activeDiagonalRun.steps.length;
                            const nextIdx =
                              selectedScalePathStepIdx === null
                                ? total - 1
                                : (selectedScalePathStepIdx - 1 + total) % total;
                            setSelectedScalePathStepIdx(nextIdx);
                            const st = activeDiagonalRun.steps[nextIdx];
                            const hit = directPathwayCellMap.get(`${st.sIdx}:${st.fret}`);
                            if (hit?.stepGrip) onSelectGrip?.(hit.stepGrip);
                          }}
                          className="px-1.5 py-0.5 text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
                          title="Previous note in diagonal run"
                        >
                          ◀
                        </button>
                        <button
                          type="button"
                          data-testid="fb-diag-next-step-btn"
                          onClick={() => {
                            const total = activeDiagonalRun.steps.length;
                            const nextIdx =
                              selectedScalePathStepIdx === null
                                ? 0
                                : (selectedScalePathStepIdx + 1) % total;
                            setSelectedScalePathStepIdx(nextIdx);
                            const st = activeDiagonalRun.steps[nextIdx];
                            const hit = directPathwayCellMap.get(`${st.sIdx}:${st.fret}`);
                            if (hit?.stepGrip) onSelectGrip?.(hit.stepGrip);
                          }}
                          className="px-1.5 py-0.5 border-l border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
                          title="Next note in diagonal run"
                        >
                          ▶
                        </button>
                      </div>

                      {activeDiagonalRun.steps.map((st: any, idx: number) => {
                        const isSel = selectedScalePathStepIdx === idx;
                        const sharedFretCount = (fretStepsMap.get(st.fret) || []).length;
                        return (
                          <button
                            key={idx}
                            type="button"
                            data-testid={`fb-diag-step-pill-${idx}`}
                            onClick={() => {
                              setSelectedScalePathStepIdx(idx);
                              const hit = directPathwayCellMap.get(`${st.sIdx}:${st.fret}`);
                              if (hit?.stepGrip) onSelectGrip?.(hit.stepGrip);
                            }}
                            title={`Step ${idx + 1}: ${st.noteName} (${st.pitchWithOctave || ''}) on S${st.sIdx + 1} @ Fret ${st.fret} (${st.mechLabel || 'Open'})`}
                            className={`px-1.5 py-0.5 rounded border text-[10px] font-bold cursor-pointer transition-colors ${
                              isSel
                                ? 'bg-amber-500 border-amber-300 text-slate-950 font-extrabold'
                                : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
                            }`}
                          >
                            <span>
                              {idx + 1}.{st.noteName}
                            </span>
                            <span className={`ml-1 ${isSel ? 'text-slate-900' : 'text-sky-300'}`}>
                              S{st.sIdx + 1}·Fr {st.fret}
                              {st.mechLabel && st.mechLabel !== 'Open' ? `(${st.mechLabel})` : ''}
                              {sharedFretCount > 1 ? '⚓' : ''}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {/* TOPOLOGY B: 🎶 2 & 3-Str Tracks ('harmonized') — String-Set Pills + Smooth Slides vs Pedal Pivots + Organized Step Cards */}
              {scaleView === 'harmonized' && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <div className="flex flex-wrap items-center gap-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400 mr-0.5">
                          Strings:
                        </span>
                        {[
                          { value: '2,4', label: 'S3 & S5' },
                          { value: '3,4', label: 'S4 & S5' },
                          { value: '4,5', label: 'S5 & S6' },
                          { value: '4,7', label: 'S5 & S8' },
                          { value: '2,3,4', label: 'S3·4·5' },
                          { value: '3,4,5', label: 'S4·5·6' }
                        ].map(q => {
                          const isAct = (harmonizedStrings || '2,4') === q.value;
                          return (
                            <button
                              key={q.value}
                              type="button"
                              data-testid={`fb-harm-quick-pill-${q.value}`}
                              onClick={() => {
                                onHarmonizedStringsChange?.(q.value);
                                if (activeGripOverride) onClearGrip?.();
                              }}
                              className={`px-2 py-0.5 rounded border text-[10.5px] font-bold cursor-pointer transition-colors ${
                                isAct
                                  ? 'bg-sky-600 border-sky-300 text-white'
                                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                              }`}
                            >
                              {q.label}
                            </button>
                          );
                        })}

                        <select
                          aria-label="Track Voicing String Pair or Triad"
                          data-testid="track-voicing-select"
                          value={
                            HARMONIZED_TRACK_STRING_SETS.some(g => g.items.some(i => i.value === harmonizedStrings))
                              ? harmonizedStrings
                              : '2,4'
                          }
                          onChange={e => {
                            onHarmonizedStringsChange?.(e.target.value);
                            if (activeGripOverride) onClearGrip?.();
                          }}
                          className="py-0.5 px-2 rounded bg-slate-900 border border-amber-500/50 text-[11px] font-bold text-amber-300 cursor-pointer"
                        >
                          {HARMONIZED_TRACK_STRING_SETS.map(grp => (
                            <optgroup key={grp.group} label={grp.group}>
                              {grp.items.map(it => (
                                <option key={it.value} value={it.value}>
                                  {it.label}
                                </option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                      </div>

                      {/* Pathway Style Toggle: Smooth Slides vs Stationary Pedal Pivots */}
                      {(harmonizedTrackData?.pathways?.length || 0) > 1 && (
                        <div className="inline-flex items-center gap-0.5 p-0.5 rounded bg-slate-900 border border-slate-800">
                          <button
                            type="button"
                            data-testid="fb-harm-variant-0"
                            onClick={() => {
                              setHarmPathwayVariantIdx(0);
                              setSelectedScalePathStepIdx(null);
                              if (activeGripOverride) onClearGrip?.();
                            }}
                            title="Pathway A: Smooth Bar Slides (prioritizes open-bar slides with minimal pedal changes)"
                            className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                              harmPathwayVariantIdx === 0
                                ? 'bg-emerald-600 text-white font-extrabold'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            Smooth Slides
                          </button>
                          <button
                            type="button"
                            data-testid="fb-harm-variant-1"
                            onClick={() => {
                              setHarmPathwayVariantIdx(1);
                              setSelectedScalePathStepIdx(null);
                              if (activeGripOverride) onClearGrip?.();
                            }}
                            title="Pathway B: Stationary Pedal Pivots (minimizes bar movement by pivoting with pedals on the same fret)"
                            className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                              harmPathwayVariantIdx === 1
                                ? 'bg-amber-500 text-slate-950 font-extrabold'
                                : 'text-slate-300 hover:text-white'
                            }`}
                          >
                            ⚓ Pedal Pivots
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        data-testid="fb-harm-play-run-btn"
                        onClick={() => {
                          if (effectiveHarmSteps.length > 0 && onPlayHarmonizedPathway) {
                            soundEngine.init();
                            onPlayHarmonizedPathway(effectiveHarmSteps, musicalObject);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] font-bold cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        <span>Play Run</span>
                      </button>
                      {onStampScaleRunToTab && effectiveHarmSteps.length > 0 && (
                        <button
                          type="button"
                          data-testid="fb-harm-stamp-tab-btn"
                          onClick={() => {
                            const runGrips = effectiveHarmSteps.map((st: any) => ({
                              grip: buildGripFromHarmStep(st),
                              label: `${st.degreeRoman} (${st.degreeNoteName || ''})`
                            }));
                            onStampScaleRunToTab(
                              runGrips,
                              `${activeHarmPathway?.name || 'Harmonized Track'} (${effectiveHarmSteps.length} steps)`
                            );
                          }}
                          className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-amber-300 text-[10.5px] font-bold cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Tab</span>
                        </button>
                      )}
                      {onStampGripToChart && effectiveHarmSteps[0] && (
                        <button
                          type="button"
                          data-testid="fb-harm-stamp-chart-btn"
                          onClick={() => {
                            onStampGripToChart(
                              buildGripFromHarmStep(effectiveHarmSteps[0]),
                              activeHarmPathway?.name || 'Harmonized Track'
                            );
                          }}
                          className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-indigo-500/40 text-indigo-300 text-[10.5px] font-bold cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Chart</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Interactive Degree Scrubber Strip with Prev/Next & Same-Fret Pivot Badges */}
                  {effectiveHarmSteps.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-slate-800/80">
                      <button
                        type="button"
                        data-testid="fb-harm-all-steps-btn"
                        onClick={() => {
                          setSelectedScalePathStepIdx(null);
                          if (activeGripOverride) onClearGrip?.();
                        }}
                        className={`px-2 py-0.5 rounded border text-[10.5px] font-bold cursor-pointer ${
                          selectedScalePathStepIdx === null
                            ? 'bg-emerald-600 border-emerald-300 text-white'
                            : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                        }`}
                      >
                        All Steps
                      </button>

                      <div className="inline-flex items-center rounded border border-slate-700 bg-slate-900 overflow-hidden">
                        <button
                          type="button"
                          data-testid="fb-harm-prev-step-btn"
                          onClick={() => {
                            const total = effectiveHarmSteps.length;
                            const nextIdx =
                              selectedScalePathStepIdx === null
                                ? total - 1
                                : (selectedScalePathStepIdx - 1 + total) % total;
                            setSelectedScalePathStepIdx(nextIdx);
                            onSelectGrip?.(buildGripFromHarmStep(effectiveHarmSteps[nextIdx]));
                          }}
                          className="px-1.5 py-0.5 text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
                          title="Step backward to previous harmonized degree"
                        >
                          ◀
                        </button>
                        <button
                          type="button"
                          data-testid="fb-harm-next-step-btn"
                          onClick={() => {
                            const total = effectiveHarmSteps.length;
                            const nextIdx =
                              selectedScalePathStepIdx === null
                                ? 0
                                : (selectedScalePathStepIdx + 1) % total;
                            setSelectedScalePathStepIdx(nextIdx);
                            onSelectGrip?.(buildGripFromHarmStep(effectiveHarmSteps[nextIdx]));
                          }}
                          className="px-1.5 py-0.5 border-l border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
                          title="Step forward to next harmonized degree"
                        >
                          ▶
                        </button>
                      </div>

                      {effectiveHarmSteps.map((st: any, idx: number) => {
                        const isSel = selectedScalePathStepIdx === idx;
                        const sharedFretSteps = fretStepsMap.get(st.fret) || [];
                        const isSameFretPivot = sharedFretSteps.length > 1;
                        const noteNames = (st.cellNotes || [])
                          .map((c: any) => c.data?.note?.getName() || '')
                          .filter(Boolean)
                          .join('+');
                        return (
                          <div
                            key={idx}
                            className={`inline-flex items-center rounded border text-[10px] overflow-hidden transition-colors ${
                              isSel
                                ? 'bg-amber-500 border-amber-300 text-slate-950 font-extrabold shadow-xs'
                                : isSameFretPivot
                                ? 'bg-slate-900 border-amber-400/60 text-slate-100'
                                : 'bg-slate-900 border-slate-700 text-slate-200'
                            }`}
                          >
                            <button
                              type="button"
                              data-testid={`fb-harm-step-pill-${idx}`}
                              data-degree-num={idx + 1}
                              data-degree-roman={st.degreeRoman || ''}
                              data-chord-symbol={`${st.degreeNoteName || ''}`}
                              data-fret={st.fret}
                              data-mech-label={st.mechLabel || 'Open'}
                              onClick={() => {
                                setSelectedScalePathStepIdx(idx);
                                onSelectGrip?.(buildGripFromHarmStep(st));
                              }}
                              className="scale-degree-card px-2 py-0.5 cursor-pointer hover:opacity-90 flex items-center gap-1"
                              title={`Step ${idx + 1} (${st.degreeRoman}): ${noteNames} @ Fret ${st.fret} (${st.mechLabel || 'Open'})${
                                isSameFretPivot ? ' · Stationary Same-Fret Pivot (⚓)' : ''
                              }`}
                            >
                              <span className="font-extrabold">
                                {idx + 1}.{st.degreeRoman}
                              </span>
                              <span className={isSel ? 'text-slate-900' : 'text-sky-300'}>
                                Fr {st.fret} {st.mechLabel || 'Open'}
                              </span>
                              {noteNames && (
                                <span className={`hidden sm:inline ${isSel ? 'text-slate-950/80' : 'text-emerald-300'}`}>
                                  ({noteNames})
                                </span>
                              )}
                              {isSameFretPivot && (
                                <span
                                  className={`text-[9px] ${isSel ? 'text-slate-950' : 'text-amber-300'}`}
                                  title="Multiple steps share this fret via pedal pivot"
                                >
                                  •
                                </span>
                              )}
                            </button>
                            {st.altPivotStep && (
                              <button
                                type="button"
                                data-testid={`fb-harm-step-swap-${idx}`}
                                onClick={e => {
                                  e.stopPropagation();
                                  const nextSwap = !swappedTrackSteps[idx];
                                  setSwappedTrackSteps(prev => ({ ...prev, [idx]: nextSwap }));
                                  setSelectedScalePathStepIdx(idx);
                                  const targetSt = nextSwap ? st.altPivotStep : (activeHarmPathway?.steps[idx] || st);
                                  onSelectGrip?.(buildGripFromHarmStep({ ...st, ...targetSt }));
                                }}
                                title={
                                  st.isSwappedPivot
                                    ? `Swapped to Stationary Pivot @ F${st.fret}(${st.mechLabel}) — Click to revert`
                                    : `Swap to Stationary Pedal Pivot: ${st.altPivotText}`
                                }
                                className={`px-1.5 py-0.5 border-l cursor-pointer font-extrabold ${
                                  st.isSwappedPivot
                                    ? 'bg-emerald-600 text-white border-emerald-400'
                                    : 'bg-slate-950 text-amber-300 hover:bg-amber-500/20 border-slate-700'
                                }`}
                              >
                                ⇄
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {/* TOPOLOGY C: 🎹 4-Str Harmonized ('bh4note') — Engine Switch + Clean 4-String Set Selector + Chord Scrubber */}
              {scaleView === 'bh4note' && bhPathwayData && (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <div className="inline-flex items-center gap-0.5 p-0.5 rounded bg-slate-900 border border-slate-800">
                        <button
                          type="button"
                          data-pg-keep-pro="1"
                          data-testid="fb-bh-engine-bh6dim"
                          onClick={() => {
                            onFourStrEngineChange?.('bh6dim');
                            if (activeGripOverride) onClearGrip?.();
                          }}
                          className={`pg-pro-only px-2 py-0.5 rounded text-[10.5px] font-bold cursor-pointer ${
                            fourStrEngine === 'bh6dim'
                              ? 'bg-amber-500 text-slate-950 font-extrabold'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          BH 6th-Dim (8-Step)
                        </button>
                        <button
                          type="button"
                          data-testid="fb-bh-engine-diatonic7th"
                          onClick={() => {
                            onFourStrEngineChange?.('diatonic7th');
                            if (activeGripOverride) onClearGrip?.();
                          }}
                          className={`px-2 py-0.5 rounded text-[10.5px] font-bold cursor-pointer ${
                            fourStrEngine === 'diatonic7th'
                              ? 'bg-sky-600 text-white font-extrabold'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          Diatonic 7ths (7-Step)
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-1">
                        {BARRY_HARRIS_STRING_GROUPS.map(grp => {
                          const isAct = bhGroupValue === grp.value;
                          return (
                            <button
                              key={grp.value}
                              type="button"
                              data-testid={`fb-bh-group-pill-${grp.value}`}
                              onClick={() => {
                                onHarmonizedStringsChange?.(grp.value);
                                onClearGrip?.();
                              }}
                              className={`px-2 py-0.5 rounded border text-[10.5px] font-bold cursor-pointer ${
                                isAct
                                  ? 'bg-sky-600 border-sky-300 text-white'
                                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                              }`}
                            >
                              {grp.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        data-testid="fb-bh-play-pathway-btn"
                        onClick={() => {
                          if (bhPathwayData.steps?.length && onPlayHarmonizedPathway) {
                            soundEngine.init();
                            onPlayHarmonizedPathway(bhPathwayData.steps, musicalObject);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] font-bold cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        <span>Play</span>
                      </button>
                      {onStampScaleRunToTab && bhPathwayData.steps?.length > 0 && (
                        <button
                          type="button"
                          data-testid="fb-bh-stamp-tab-btn"
                          onClick={() => {
                            onStampScaleRunToTab(
                              bhPathwayData.steps.map((st: any) => ({
                                grip: st.gripCandidate,
                                label: `${st.chordSymbol} (${st.scaleDegreeLabel})`
                              })),
                              `${musicalObject.rootName} ${getScaleDisplayName(musicalObject.type)} (${bhPathwayData.steps.length} chords)`
                            );
                          }}
                          className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-amber-300 text-[10.5px] font-bold cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Tab</span>
                        </button>
                      )}
                      {onSendGripToProgression && bhPathwayData.steps?.length > 0 && (
                        <button
                          type="button"
                          data-testid="fb-bh-stamp-prog-btn"
                          onClick={() => {
                            bhPathwayData.steps.forEach((st: any) => {
                              onSendGripToProgression(st.gripCandidate, st.chordSymbol);
                            });
                          }}
                          className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 text-cyan-300 text-[10.5px] font-bold cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Prog</span>
                        </button>
                      )}
                      {onStampGripToChart && bhPathwayData.steps?.[0] && (
                        <button
                          type="button"
                          data-testid="fb-bh-stamp-chart-btn"
                          onClick={() => {
                            onStampGripToChart(
                              bhPathwayData.steps[0].gripCandidate,
                              `${musicalObject.rootName} ${getScaleDisplayName(musicalObject.type)} 4-Str Run`
                            );
                          }}
                          className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-indigo-500/40 text-indigo-300 text-[10.5px] font-bold cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Chart</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Interactive Chord-Step Scrubber Strip with Prev/Next & Same-Fret Pivot Badges */}
                  {bhPathwayData.steps?.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-slate-800/80">
                      <button
                        type="button"
                        data-testid="fb-bh-full-path-btn"
                        onClick={() => {
                          setSelectedScalePathStepIdx(null);
                          onClearGrip?.();
                        }}
                        className={`px-2 py-0.5 rounded border text-[10.5px] font-bold cursor-pointer ${
                          selectedScalePathStepIdx === null
                            ? 'bg-emerald-600 border-emerald-300 text-white'
                            : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                        }`}
                      >
                        All Chords
                      </button>

                      <div className="inline-flex items-center rounded border border-slate-700 bg-slate-900 overflow-hidden">
                        <button
                          type="button"
                          data-testid="fb-bh-prev-step-btn"
                          onClick={() => {
                            const total = bhPathwayData.steps.length;
                            const nextIdx =
                              selectedScalePathStepIdx === null
                                ? total - 1
                                : (selectedScalePathStepIdx - 1 + total) % total;
                            const nextSt = bhPathwayData.steps[nextIdx];
                            setSelectedScalePathStepIdx(nextIdx);
                            if (nextSt) {
                              onSelectGrip?.(nextSt.gripCandidate || buildGripFromHarmStep(nextSt));
                            }
                          }}
                          className="px-1.5 py-0.5 text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
                          title="Previous chord step"
                        >
                          ◀
                        </button>
                        <button
                          type="button"
                          data-testid="fb-bh-next-step-btn"
                          onClick={() => {
                            const total = bhPathwayData.steps.length;
                            const nextIdx =
                              selectedScalePathStepIdx === null
                                ? 0
                                : (selectedScalePathStepIdx + 1) % total;
                            const nextSt = bhPathwayData.steps[nextIdx];
                            setSelectedScalePathStepIdx(nextIdx);
                            if (nextSt) {
                              onSelectGrip?.(nextSt.gripCandidate || buildGripFromHarmStep(nextSt));
                            }
                          }}
                          className="px-1.5 py-0.5 border-l border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
                          title="Next chord step"
                        >
                          ▶
                        </button>
                      </div>

                      {bhPathwayData.steps.map((st: any, idx: number) => {
                        const isSel = selectedScalePathStepIdx === idx;
                        const isDim = st.harmonyFamily === 'dim7';
                        const shortChord = st.chordSymbol.split(' ')[0];
                        const sharedFretSteps = fretStepsMap.get(st.fret) || [];
                        const isSameFretPivot = sharedFretSteps.length > 1;
                        return (
                          <button
                            key={st.stepNum || idx}
                            type="button"
                            data-testid={`fb-bh-step-pill-${idx}`}
                            data-degree-num={idx + 1}
                            data-degree-roman={st.scaleDegreeLabel || ''}
                            data-chord-symbol={shortChord}
                            data-fret={st.fret}
                            data-mech-label={st.mechLabel || 'Open'}
                            onClick={() => {
                              setSelectedScalePathStepIdx(idx);
                              onSelectGrip?.(st.gripCandidate || buildGripFromHarmStep(st));
                            }}
                            title={`Step ${st.stepNum}: ${st.chordSymbol} (${st.inversionLabel}) @ Fret ${st.fret} (${st.mechLabel})${
                              isSameFretPivot ? ' · Stationary Same-Fret Pivot (⚓)' : ''
                            }`}
                            className={`scale-degree-card px-2 py-0.5 rounded border text-[10px] font-bold cursor-pointer transition-colors ${
                              isSel
                                ? 'bg-amber-500 border-amber-300 text-slate-950 font-extrabold shadow-xs'
                                : isDim
                                ? 'bg-indigo-950/60 hover:bg-indigo-900/70 border-amber-400/50 text-amber-200'
                                : 'bg-slate-900 hover:bg-slate-800 border-emerald-500/40 text-emerald-200'
                            }`}
                          >
                            <span>
                              {idx + 1}.{st.scaleDegreeLabel} {shortChord}
                            </span>
                            <span className={`ml-1 ${isSel ? 'text-slate-900' : 'text-sky-300'}`}>
                              Fr {st.fret}
                              {st.mechLabel && st.mechLabel !== 'Open' ? ` ${st.mechLabel}` : ''}
                              {isSameFretPivot ? ' ⚓' : ''}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

      {/* Compact Single-Row Mobile View Mode & Ergonomics Bar */}
      {isMobileMode && (
        <div className="mb-1.5 px-2 py-1 rounded-lg bg-slate-950/90 border border-slate-800 flex flex-wrap items-center justify-between gap-1 font-mono text-[10.5px]">
          <div className="flex items-center gap-1 flex-wrap">
            <button
              type="button"
              data-testid="fretboard-view-pocket-btn"
              onClick={() => onMobileFretboardModeChange('pocket')}
              className={`px-2 py-0.5 rounded font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                mobileFretboardMode === 'pocket'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              6F POCKET
            </button>
            <button
              type="button"
              data-testid="fretboard-view-vertical-btn"
              onClick={() => onMobileFretboardModeChange('vertical')}
              className={`px-2 py-0.5 rounded font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                mobileFretboardMode === 'vertical'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              VERTICAL
            </button>
            <button
              type="button"
              data-testid="fretboard-view-scroll-btn"
              onClick={() => onMobileFretboardModeChange('scroll')}
              className={`px-2 py-0.5 rounded font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                mobileFretboardMode === 'scroll'
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              SCROLL
            </button>
          </div>

          <div className="flex items-center gap-1">
            {mobileFretboardMode !== 'vertical' && (
              <button
                type="button"
                data-testid="fretboard-mobile-compact-strings-btn"
                onClick={() => setIsCompactStringsMobile(prev => !prev)}
                className={`px-1.5 py-0.5 rounded border font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                  isCompactStringsMobile
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                    : 'bg-slate-900 border-slate-700 text-slate-400'
                }`}
                title="Toggle between Active Strings Only (compact height) and Full 10/12 Strings"
              >
                {isCompactStringsMobile ? 'Active Str' : 'All Str'}
              </button>
            )}

            {mobileFretboardMode === 'vertical' && (
              <button
                type="button"
                data-testid="fretboard-vertical-order-btn"
                onClick={() =>
                  setVerticalStringOrder(prev =>
                    prev === 'bass_left' ? 'high_left' : 'bass_left'
                  )
                }
                className="px-1.5 py-0.5 rounded border bg-slate-900 border-slate-700 text-sky-300 font-bold whitespace-nowrap shrink-0 cursor-pointer"
                title="Flip string column order between Bass Left (S10→S1) and High Left (S1→S10)"
              >
                {verticalStringOrder === 'bass_left' ? `S${numStrings}→S1` : `S1→S${numStrings}`}
              </button>
            )}

            <button
              type="button"
              data-testid="fretboard-mobile-pin-btn"
              onClick={() => setIsPinnedMobile(prev => !prev)}
              className={`px-1.5 py-0.5 rounded border font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                isPinnedMobile
                  ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                  : 'bg-slate-900 border-slate-700 text-slate-400'
              }`}
              title="Pin Fretboard Cabinet to top of mobile screen while scrolling workbench below"
            >
              {isPinnedMobile ? 'Pinned' : 'Pin'}
            </button>
          </div>

          {/* 1-Tap Landmark Sweet-Spot Fret Ribbon */}
          <div
            data-testid="mobile-sweet-spot-strip"
            className="w-full flex items-center gap-1 overflow-x-auto no-scrollbar pt-1 border-t border-slate-800/80"
          >
            <div className="inline-flex items-center rounded border border-slate-700 bg-slate-900 overflow-hidden shrink-0">
              <button
                type="button"
                data-testid="mobile-neck-fret-down"
                onClick={() => onFretClick(Math.max(0, highlightedFret - 1))}
                className="px-1.5 py-0.5 text-slate-200 hover:bg-slate-800 font-bold cursor-pointer"
                aria-label="Fret down"
              >
                ◀
              </button>
              <span className="px-1.5 text-[10px] font-black text-amber-300 tabular-nums">
                Fr {highlightedFret}
              </span>
              <button
                type="button"
                data-testid="mobile-neck-fret-up"
                onClick={() => onFretClick(Math.min(fbMaxFret || 24, highlightedFret + 1))}
                className="px-1.5 py-0.5 text-slate-200 hover:bg-slate-800 font-bold cursor-pointer"
                aria-label="Fret up"
              >
                ▶
              </button>
            </div>
            {SWEET_SPOT_FRETS.filter(f => f <= (fbMaxFret || 24)).map(f => (
              <button
                key={f}
                type="button"
                data-testid={`mobile-sweet-fret-${f}`}
                onClick={() => onFretClick(f)}
                className={`px-2 py-0.5 rounded border text-[10px] font-bold shrink-0 cursor-pointer transition-colors ${
                  highlightedFret === f
                    ? 'bg-amber-500 text-slate-950 border-amber-300'
                    : 'bg-slate-900 text-slate-300 border-slate-700'
                }`}
              >
                Fr {f}
              </button>
            ))}
          </div>
        </div>
      )}


      {/* Main Fretboard Mount — Fixed Window Pane with Smooth 2D Focal-Point Camera */}
      <div className="relative">
      <div
        id="fretboardScrollContainer"
        ref={scrollContainerRef}
        data-hovered={isHoveringFretboard ? 'true' : 'false'}
        data-touch-inspect={isTouchInspectMode ? 'true' : 'false'}
        data-touch-play={isTouchPlayMode ? 'true' : 'false'}
        data-touch-action={isTouchPlayMode || fbZoom.x > 1.01 ? 'none' : 'pan-y'}
        data-zoom-scale={fbZoom.x.toFixed(3)}
        data-pan-x={fbZoom.panX.toFixed(1)}
        data-pan-y={fbZoom.panY.toFixed(1)}
        style={
          {
            touchAction: isTouchPlayMode
              ? 'none'
              : computeFretboardTouchAction({
                  scale: fbZoom.x,
                  dims: getViewportDims(),
                  isVerticalMode: isMobileVerticalMode
                }),
            '--fb-sticky-base-w': `${baseStickyColWidthPx}px`,
            '--fb-sticky-unscaled-w': `${stickyColMetrics.unscaledColWidthPx.toFixed(2)}px`,
            '--fb-sticky-pad-x': `${stickyColMetrics.unscaledPadPx.toFixed(2)}px`,
            '--fb-sticky-inner-w': `${stickyColMetrics.innerContentWidthPx.toFixed(2)}px`,
            '--fb-sticky-inner-scale': `${stickyColMetrics.innerCounterScale.toFixed(4)}`,
            '--fb-header-unscaled-h': `${stickyHeaderMetrics.unscaledHeaderHeightPx.toFixed(2)}px`,
            '--fb-header-inner-scale': `${stickyHeaderMetrics.innerCounterScale.toFixed(4)}`
          } as React.CSSProperties
        }
        onMouseEnter={() => setIsHoveringFretboard(true)}
        onMouseLeave={() => {
          setIsHoveringFretboard(false);
          if (isDraggingPan) {
            setIsDraggingPan(false);
            pointerStartRef.current = null;
          }
        }}
        onMouseMove={e => {
          const container = scrollContainerRef.current;
          if (!container) return;
          const rect = container.getBoundingClientRect();
          lastMouseFocalRef.current = {
            focalX: clampValue(e.clientX - rect.left, 0, Math.max(1, rect.width)),
            focalY: clampValue(e.clientY - rect.top, 0, Math.max(1, rect.height))
          };
        }}
        onPointerDown={e => {
          if (e.pointerType === 'touch') {
            if (!hasTouchInput) setHasTouchInput(true);
            return;
          }
          if (e.button !== 0) return;
          if (isTouchPlayMode && !isQuizMode && !isTouchInspectMode && typeof document !== 'undefined') {
            const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
            const td = el?.closest('td[data-fret]') as HTMLElement | null;
            const s = td ? Number(td.dataset.stringIdx ?? td.dataset.pgStringIdx) : NaN;
            const f = td ? Number(td.dataset.fret) : NaN;
            const startedHighlighted = td?.dataset.strumHighlighted === 'true';
            let tracker = createTouchStrumTracker();
            if (Number.isFinite(s) && Number.isFinite(f) && !mutedStrings.has(s)) {
              const targetFret = resolveStrumTargetForString({
                stringIdx: s,
                hoveredFret: f,
                highlightedFret,
                effectiveGripOverride,
                selectedStrings,
                isGripAnalyzer,
                isCellHighlighted: (strIdx, fretIdx) => {
                  if (isBlindQuiz) return false;
                  const cellD = psg.getNoteAt(strIdx, fretIdx);
                  const { role, isDimmedByGripSpotlight } = resolveCellRoleAndBass(strIdx, fretIdx, cellD);
                  return Boolean(role) && !isDimmedByGripSpotlight;
                },
                allowUnmarkedFallback: !effectiveGripOverride && !isGripAnalyzer && !startedHighlighted
              });
              if (targetFret !== null) {
                const cellD = psg.getNoteAt(s, targetFret);
                if (cellD?.note) {
                  const { role } = resolveCellRoleAndBass(s, targetFret, cellD);
                  flashTouchedCell(s, targetFret, 560);
                  soundEngine.playNote(cellD.note, {
                    startNote: cellD.openFretNote,
                    stringIdx: s,
                    fret: targetFret,
                    role: role ? String(role) : null
                  });
                }
                tracker = evaluateStrumCrossing(tracker, s, performance.now(), 110).nextState;
              }
            }
            mouseStrumStateRef.current = {
              active: true,
              startedOnStrumZone: startedHighlighted,
              tracker
            };
            touchSlopExceededRef.current = true;
            return;
          }
          pointerStartRef.current = {
            x: e.clientX,
            y: e.clientY,
            panX: currentCameraRef.current.panX,
            panY: currentCameraRef.current.panY,
            lastX: e.clientX,
            lastY: e.clientY,
            lastT: performance.now(),
            vx: 0,
            vy: 0
          } as any;
          touchSlopExceededRef.current = false;
        }}
        onPointerMove={e => {
          if (e.pointerType === 'touch') return;
          if (mouseStrumStateRef.current?.active && typeof document !== 'undefined') {
            touchSlopExceededRef.current = true;
            const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null;
            const td = el?.closest('td[data-fret]') as HTMLElement | null;
            const tr = el?.closest('tr[data-string-row-idx]') as HTMLElement | null;
            const s = td
              ? Number(td.dataset.stringIdx ?? td.dataset.pgStringIdx)
              : tr
              ? Number(tr.dataset.stringRowIdx)
              : NaN;
            const f = td ? Number(td.dataset.fret) : highlightedFret;
            if (Number.isFinite(s) && !mutedStrings.has(s)) {
              const check = evaluateStrumCrossing(
                mouseStrumStateRef.current.tracker,
                s,
                performance.now(),
                110
              );
              mouseStrumStateRef.current.tracker = check.nextState;
              if (check.shouldTrigger) {
                const targetFret = resolveStrumTargetForString({
                  stringIdx: s,
                  hoveredFret: Number.isFinite(f) ? f : highlightedFret,
                  highlightedFret,
                  effectiveGripOverride,
                  selectedStrings,
                  isGripAnalyzer,
                  isCellHighlighted: (strIdx, fretIdx) => {
                    if (isBlindQuiz) return false;
                    const cellD = psg.getNoteAt(strIdx, fretIdx);
                    const { role, isDimmedByGripSpotlight } = resolveCellRoleAndBass(strIdx, fretIdx, cellD);
                    return Boolean(role) && !isDimmedByGripSpotlight;
                  },
                  allowUnmarkedFallback: !effectiveGripOverride && !isGripAnalyzer && !mouseStrumStateRef.current.startedOnStrumZone
                });
                if (targetFret !== null) {
                  const cellD = psg.getNoteAt(s, targetFret);
                  if (cellD?.note) {
                    const { role } = resolveCellRoleAndBass(s, targetFret, cellD);
                    flashTouchedCell(s, targetFret, 560);
                    soundEngine.playNote(cellD.note, {
                      startNote: cellD.openFretNote,
                      stringIdx: s,
                      fret: targetFret,
                      role: role ? String(role) : null
                    });
                  }
                }
              }
            }
            return;
          }
          const pStart = pointerStartRef.current as any;
          if (!pStart) return;
          const dx = e.clientX - pStart.x;
          const dy = e.clientY - pStart.y;
          if (Math.hypot(dx, dy) > 6) {
            touchSlopExceededRef.current = true;
            document.getElementById('pgSmartTooltip')?.classList.remove('is-visible');
            if (!isDraggingPan) setIsDraggingPan(true);
            const now = performance.now();
            const dt = Math.max(1, now - pStart.lastT);
            pStart.vx = (e.clientX - pStart.lastX) / dt;
            pStart.vy = (e.clientY - pStart.lastY) / dt;
            pStart.lastX = e.clientX;
            pStart.lastY = e.clientY;
            pStart.lastT = now;

            const dims = getViewportDims();
            const clamped = clampCameraPan(
              pStart.panX + dx,
              pStart.panY + dy,
              currentCameraRef.current.scale,
              dims
            );
            const nextCam: FretboardCameraState = {
              scale: currentCameraRef.current.scale,
              panX: clamped.panX,
              panY: clamped.panY
            };
            focalAnchorRef.current = null;
            targetCameraRef.current = nextCam;
            currentCameraRef.current = nextCam;
            applyCameraStateToDom(nextCam);
          }
        }}
        onPointerUp={e => {
          if (e.pointerType === 'touch') return;
          if (mouseStrumStateRef.current) {
            mouseStrumStateRef.current = null;
          }
          const pStart = pointerStartRef.current as any;
          pointerStartRef.current = null;
          if (isDraggingPan) {
            setIsDraggingPan(false);
            if (pStart && (Math.abs(pStart.vx) > 0.12 || Math.abs(pStart.vy) > 0.12)) {
              const dims = getViewportDims();
              const inertiaClamped = clampCameraPan(
                currentCameraRef.current.panX + pStart.vx * 120,
                currentCameraRef.current.panY + pStart.vy * 120,
                currentCameraRef.current.scale,
                dims
              );
              targetCameraRef.current = {
                scale: currentCameraRef.current.scale,
                panX: inertiaClamped.panX,
                panY: inertiaClamped.panY
              };
              startCameraAnimation();
            }
          }
        }}
        onTouchStart={e => {
          if (!hasTouchInput) setHasTouchInput(true);
          if (isTouchPlayMode || !isPocketWindow || e.touches.length !== 1 || currentCameraRef.current.scale > 1.02) return;
          pocketSwipeStartRef.current = {
            x: e.touches[0].clientX,
            y: e.touches[0].clientY,
            startFret: pocketStartFret,
            axisLock: null
          };
        }}
        onTouchMove={e => {
          if (isTouchPlayMode || !isPocketWindow || !pocketSwipeStartRef.current || e.touches.length !== 1 || currentCameraRef.current.scale > 1.02) return;
          const swipe = pocketSwipeStartRef.current;
          const deltaX = swipe.x - e.touches[0].clientX;
          const deltaY = swipe.y - e.touches[0].clientY;
          if (swipe.axisLock === null && Math.hypot(deltaX, deltaY) > 8) {
            swipe.axisLock = Math.abs(deltaX) > Math.abs(deltaY) * 1.15 ? 'x' : 'y';
          }
          if (swipe.axisLock === 'y') {
            if (Math.hypot(deltaX, deltaY) > 8) {
              touchSlopExceededRef.current = true;
            }
            return;
          }
          if (swipe.axisLock !== 'x') return;
          touchSlopExceededRef.current = true;
          const fretDelta = Math.round(deltaX / 36);
          const nextStart = Math.max(
            0,
            Math.min(19, swipe.startFret + fretDelta)
          );
          if (nextStart !== pocketStartFret) {
            setPocketStartFret(nextStart);
          }
        }}
        onTouchEnd={() => {
          pocketSwipeStartRef.current = null;
        }}
        className={`fretboard-window-pane relative rounded-lg border transition-colors bg-slate-950 ${
          isTouchPlayMode ? 'fretboard-touch-play-active ' : ''
        }${
          isTouchInspectMode
            ? 'border-amber-400 shadow-[0_0_0_2px_rgba(251,191,36,0.35)]'
            : isHoveringFretboard
            ? 'border-sky-500/60 shadow-[0_0_0_1px_rgba(56,189,248,0.2)]'
            : 'border-slate-800'
        } ${
          isDraggingPan
            ? 'cursor-grabbing'
            : fbZoom.x > 1.02 || fbMaxFret > 12
            ? 'cursor-grab'
            : ''
        } ${
          isMobileMode && mobileFretboardMode === 'vertical'
            ? fbZoom.x <= 1.01
              ? 'max-h-[58dvh] overflow-y-auto overflow-x-hidden'
              : 'max-h-[58dvh] overflow-hidden'
            : 'overflow-hidden'
        }`}
      >

        <div
          id="fretboardZoomCanvas"
          ref={zoomCanvasRef}
          className="origin-top-left will-change-transform"
          style={{
            transformOrigin: '0 0',
            transform: 'translate3d(0px, 0px, 0) scale(1)'
          }}
        >
        {isMobileMode && mobileFretboardMode === 'vertical' ? (
          /* Portrait Vertical Neck (Full 0..fbMaxFret with Sticky Header) */
          <table
            ref={fretboardTableRef}
            className="mobile-vertical-neck w-full border-collapse text-xs select-none"
            style={{ tableLayout: 'fixed' }}
          >
            <thead className="bg-slate-900 border-b border-slate-700">
              <tr>
                <th className="p-1.5 w-11 text-center font-mono font-bold text-amber-400 border-r border-slate-800 bg-slate-900 sticky top-0 z-20">
                  Fret
                </th>
                {(verticalStringOrder === 'bass_left'
                  ? Array.from({ length: numStrings }, (_, idx) => numStrings - 1 - idx)
                  : Array.from({ length: numStrings }, (_, idx) => idx)
                ).map(s => {
                  const isMuted = mutedStrings.has(s);
                  const openD = psg.getNoteAt(s, 0);
                  const deltaStr = openD.delta > 0 ? `+${openD.delta}` : (openD.delta < 0 ? `${openD.delta}` : '');
                  const isTargetStr =
                    quizConfig?.highlightedStringIdx === s ||
                    Boolean(quizConfig?.highlightedStringIndices?.includes(s));
                  const strHeaderLabel = numStrings > 10 ? `${s + 1}` : `S${s + 1}`;
                  return (
                    <th
                      key={s}
                      data-testid={`fret-string-header-s${s + 1}`}
                      onClick={() => handleSafeStringHeaderClick(s)}
                      className={`py-1.5 px-0.5 text-center font-mono cursor-pointer border-r border-slate-800/80 tabular-nums bg-slate-900 sticky top-0 z-20 ${
                        isMuted ? 'opacity-35 line-through text-red-400' : isTargetStr ? 'bg-amber-500/20 text-amber-300' : 'text-slate-200'
                      }`}
                    >
                      <div className={`text-[10px] font-extrabold ${isTargetStr ? 'text-amber-300' : 'text-sky-400'}`}>
                        {strHeaderLabel}
                      </div>
                      <div className={`text-[9px] ${!isBlindQuiz && openD.delta !== 0 ? 'text-amber-300 font-bold' : 'text-slate-400'}`}>
                        {isBlindQuiz ? (isTargetStr ? 'TGT' : '?') : `${openD.note?.getName() || ''}${deltaStr}`}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: fbMaxFret + 1 }, (_, f) => {
                const isHi = f === highlightedFret;
                const suitInfo = SUIT_INLAY_MAP[f];
                const rowBorder =
                  f === 0
                    ? 'border-b-4 border-slate-300'
                    : f % 12 === 0
                    ? 'border-b-2 border-sky-400 bg-sky-950/20'
                    : FRET_MARKERS.includes(f)
                    ? 'border-b border-amber-500/40 bg-amber-500/5'
                    : 'border-b border-slate-800';

                return (
                  <tr key={f} className={`${rowBorder} ${isHi ? 'fret-col-highlight' : ''}`}>
                    <th
                      data-testid={`vertical-fret-header-f${f}`}
                      onClick={e => handleSafeFretClick(f, { altKey: e.altKey, shiftKey: e.shiftKey })}
                      className={`py-2 px-1 text-center font-mono font-bold cursor-pointer border-r border-slate-800 tabular-nums ${
                        isHi ? 'fret-header-highlight' : 'bg-slate-900 text-slate-300'
                      }`}
                    >
                      <span>F{f}</span>
                      {suitInfo && (
                        <span className={`ml-0.5 text-[9px] ${isHi ? 'text-white' : suitInfo.color}`}>
                          {markerStyle === 'dots' ? suitInfo.dotSymbol : suitInfo.symbol}
                        </span>
                      )}
                    </th>
                    {(verticalStringOrder === 'bass_left'
                      ? Array.from({ length: numStrings }, (_, idx) => numStrings - 1 - idx)
                      : Array.from({ length: numStrings }, (_, idx) => idx)
                    ).map(s => {
                      const isMuted = mutedStrings.has(s);
                      const cellD = psg.getNoteAt(s, f);
                      const nName = cellD.note ? cellD.note.getName() : '';
                      const quizBadge = quizBadgeMap.get(`${s}:${f}`);
                      const { role, isBassAnchor, isDimmedByGripSpotlight } = resolveCellRoleAndBass(s, f, cellD);
                      const isPluckedNow =
                        pluckedCellKey === `${s}:${f}` || activeTouchedCells.has(`${s}:${f}`);
                      const isHighlightedForStrum =
                        !isBlindQuiz && Boolean(role) && !isDimmedByGripSpotlight;
                      const isStrumEligibleCell =
                        !isQuizMode && !isTouchInspectMode && (isHighlightedForStrum || isHi);
                      const roleCss = role
                        ? `${role} ${String(role).includes('°') ? 'dim-passing' : ''}`
                        : '';
                      const labelText = fbView === 'note' ? nName : (fbView === 'interval' ? (role || nName) : `${nName}`);

                      const badgePillClass = quizBadge
                        ? quizBadge.variant === 'quiz-target'
                          ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-200 animate-pulse font-extrabold'
                          : quizBadge.variant === 'quiz-correct'
                          ? 'bg-emerald-500 text-slate-950 ring-2 ring-emerald-200 font-extrabold'
                          : quizBadge.variant === 'quiz-wrong'
                          ? 'bg-rose-600 text-white ring-2 ring-rose-300 font-extrabold'
                          : quizBadge.variant === 'quiz-clickable'
                          ? 'bg-sky-500/30 hover:bg-amber-400 text-sky-200 hover:text-slate-950 border border-sky-400/60 font-extrabold'
                          : 'bg-sky-500 text-slate-950 ring-1 ring-sky-200 font-extrabold'
                        : '';

                      const nextProgVec =
                        nextProgActiveVectorMap.size > 0
                          ? nextProgActiveVectorMap.get(`${s}:${f}`)
                          : undefined;
                      const nextProgDest =
                        !role && nextProgDestGhostMap.size > 0
                          ? nextProgDestGhostMap.get(`${s}:${f}`)
                          : undefined;

                      return (
                        <td
                          key={s}
                          onClick={() => handleVisualCellClick(s, f, cellD)}
                          data-testid={`fret-cell-s${s + 1}-f${f}`}
                          data-pg-context-type="fret-cell"
                          data-string-idx={s}
                          data-string={s + 1}
                          data-s={s + 1}
                          data-fret={f}
                          data-f={f}
                          data-strum-highlighted={isHighlightedForStrum ? 'true' : undefined}
                          data-col-highlighted={isHi ? 'true' : undefined}
                          data-note-name={cellD.note ? cellD.note.getNameWithOctave() : nName}
                          data-midi={cellD.note?.num ?? 60}
                          data-role={role ? String(role) : ''}
                          data-pg-string-idx={s}
                          data-pg-fret={f}
                          data-pg-note={cellD.note ? cellD.note.getNameWithOctave() : nName}
                          className={`fret-cell v-string-col ${isStrumEligibleCell ? 'is-strum-eligible ' : ''}${s >= 5 ? 'wound-string' : ''} py-2 px-0.5 text-center font-mono cursor-pointer border-r border-slate-800/50 ${
                            isMuted ? 'opacity-30' : isDimmedByGripSpotlight ? 'opacity-20' : ''
                          }`}
                          style={{ '--wire-w': `${(1.1 + s * 0.14).toFixed(2)}px` } as any}
                        >
                          {quizBadge ? (
                            <span className={`note-pill inline-block px-1.5 py-0.5 rounded text-[10px] leading-tight ${badgePillClass}`}>
                              {quizBadge.label}
                            </span>
                          ) : isBlindQuiz ? (
                            <span className="note-pill inline-block px-1 py-0.5 rounded font-bold text-[10px] leading-tight text-slate-600">
                              ·
                            </span>
                          ) : (
                            <span
                              className={`note-pill inline-block px-1.5 py-0.5 rounded font-bold text-[10px] leading-tight transition-all ${
                                isPluckedNow ? 'ring-2 ring-white scale-105 shadow-[0_0_10px_rgba(56,189,248,0.85)] ' : ''
                              }${
                                role ? `${roleCss} ${isBassAnchor ? 'bass-anchor-ring' : ''}` : nextProgDest ? 'border border-dashed border-sky-400/70 bg-sky-950/50 text-sky-200' : 'text-slate-500'
                              }`}
                            >
                              {role ? labelText : nextProgDest ? nextProgDest.badge : nName}
                              {nextProgVec && !isDimmedByGripSpotlight && (
                                <span
                                  title={nextProgVec.title}
                                  className="ml-0.5 px-0.5 rounded bg-amber-400/20 border border-amber-400/60 text-[8px] font-extrabold text-amber-200"
                                >
                                  {nextProgVec.badge}
                                </span>
                              )}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          /* Horizontal Fretboard Table */
          <table
            id="fretboardTable"
            ref={fretboardTableRef}
            data-zoom-tier={fbZoom.tier}
            className="w-full border-collapse text-xs select-none"
            style={{
              tableLayout: 'fixed',
              minWidth: totalWidthPx ? `${totalWidthPx}px` : undefined
            }}
          >
            <colgroup>
              <col
                ref={stickyColRef}
                className="fb-sticky-col"
                style={{ width: `${stickyColMetrics.unscaledColWidthPx.toFixed(2)}px` }}
              />
              {fretList.map(f => (
                <col
                  key={f}
                  style={{
                    width: isPocketWindow
                      ? undefined
                      : `calc((100% - ${stickyColMetrics.unscaledColWidthPx.toFixed(2)}px) * ${((fretWidths[f] || 48) / totalFretWidthSum).toFixed(6)})`
                  }}
                />
              ))}
            </colgroup>
            <thead className="fb-sticky-thead bg-slate-900/95 border-b border-slate-800">
              <tr>
                <th
                  className="fb-sticky-str-col p-1.5 text-left font-mono text-[11px] font-bold text-slate-400 sticky left-0 bg-slate-900 z-30 border-r border-slate-800"
                  title="Click any string row header (S1–S12) to mute or unmute"
                >
                  <div className="fb-sticky-str-inner flex items-center justify-between gap-1">
                    <span className="text-sky-400">STR</span>
                    <span className="hidden sm:inline text-[10px] text-slate-500">{isBlindQuiz ? 'STATE' : 'TUNE'}</span>
                  </div>
                </th>
                {fretList.map(f => {
                  const suitInfo = SUIT_INLAY_MAP[f];
                  const wireClass =
                    f === 0
                      ? ''
                      : f === 1
                      ? 'nut-border'
                      : f % 12 === 0
                      ? 'octave-border'
                      : FRET_MARKERS.includes(f)
                      ? 'marker-border'
                      : 'fret-wire';
                  const isPocketHi = activeMode === 'scale' && highlightedPocketFrets.includes(f);
                  const isHi = f === highlightedFret;
                  const fretSteps = fretStepsMap.get(f) || [];
                  const hasFretSteps = fretSteps.length > 0;
                  const isMultiFretPivot = fretSteps.length > 1;
                  const fretStepBadgeText = hasFretSteps
                    ? `${fretSteps
                        .slice(0, 2)
                        .map(fs => fs.stepNumBadge)
                        .join('·')}${isMultiFretPivot ? '⚓' : ''}`
                    : '';

                  return (
                    <th
                      key={f}
                      onClick={e => {
                        if (hasFretSteps && onSelectGrip) {
                          const currIdxInFret = fretSteps.findIndex(
                            fs => fs.stepIdx === selectedScalePathStepIdx
                          );
                          const nextItem =
                            fretSteps[(currIdxInFret + 1) % fretSteps.length];
                          setSelectedScalePathStepIdx(nextItem.stepIdx);
                          onSelectGrip(nextItem.stepGrip);
                          return;
                        }
                        handleSafeFretClick(f, { altKey: e.altKey, shiftKey: e.shiftKey });
                      }}
                      data-testid={`fret-header-f${f}`}
                      className={`py-1 px-0.5 text-center font-mono font-bold cursor-pointer transition-colors tabular-nums snap-center ${wireClass} ${
                        isHi
                          ? 'fret-header-highlight'
                          : isPocketHi
                          ? 'bg-sky-900/50 text-sky-200'
                          : hasFretSteps
                          ? 'bg-slate-900 text-amber-200 hover:text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                      title={
                        hasFretSteps
                          ? `Fret ${f} Pathway Steps: ${fretSteps
                              .map(fs => `${fs.label} (${fs.mechLabel})`)
                              .join(' ⇄ ')} — Click to cycle steps at Fret ${f}`
                          : `Click to highlight Fret ${f}`
                      }
                    >
                      <div className="fb-header-inner">
                        <div>{f}</div>
                        {hasFretSteps ? (
                          <div
                            data-testid={`fret-header-step-badge-f${f}`}
                            className={`text-[9px] leading-none mt-0.5 font-extrabold ${
                              isHi
                                ? 'text-white'
                                : isMultiFretPivot
                                ? 'text-amber-300'
                                : 'text-emerald-300'
                            }`}
                          >
                            {fretStepBadgeText}
                          </div>
                        ) : suitInfo ? (
                          <div className={`text-[9px] leading-none mt-0.5 ${isHi ? 'text-white' : suitInfo.color}`}>
                            {markerStyle === 'dots' ? suitInfo.dotSymbol : suitInfo.symbol}
                          </div>
                        ) : (
                          <div className="text-[9px] leading-none mt-0.5 opacity-0">·</div>
                        )}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {visibleStringIndices.map(s => {
                const isMuted = mutedStrings.has(s);
                const openD = psg.getNoteAt(s, 0);
                const deltaStr = openD.delta > 0 ? `+${openD.delta}` : (openD.delta < 0 ? `${openD.delta}` : '');
                const isPulled = openD.delta !== 0;
                const isTargetStringRow =
                  quizConfig?.highlightedStringIdx === s ||
                  Boolean(quizConfig?.highlightedStringIndices?.includes(s));
                const animKind = animatingStrings[s];
                const animClass =
                  animKind === 'raise'
                    ? 'string-pull-anim-raise'
                    : animKind === 'lower'
                    ? 'string-pull-anim-lower'
                    : animKind === 'release'
                    ? 'string-pull-anim-release'
                    : '';

                const isNonGripDimmed = Boolean(
                  !quizConfig?.isAnswered &&
                    quizConfig?.dimNonGripStrings &&
                    Array.isArray(quizConfig.activeGripStringIndices) &&
                    !quizConfig.activeGripStringIndices.includes(s)
                );

                const isScaleTrackStringDimmed = Boolean(
                  isScaleMode &&
                    (scaleView === 'harmonized' || scaleView === 'bh4note') &&
                    participatingScaleStrings &&
                    !participatingScaleStrings.has(s)
                );

                return (
                  <tr
                    key={s}
                    data-testid={`fretboard-row-s${s + 1}`}
                    data-string-row-idx={s}
                    data-string-dimmed={isScaleTrackStringDimmed ? 'true' : undefined}
                    className={`border-b border-slate-800/70 transition-colors ${
                      isMuted
                        ? 'opacity-35'
                        : isNonGripDimmed
                        ? 'opacity-20'
                        : ''
                    } ${
                      isTargetStringRow
                        ? 'bg-amber-500/[0.12]'
                        : !isBlindQuiz && isPulled
                        ? 'bg-amber-500/[0.04]'
                        : ''
                    } ${!isBlindQuiz ? animClass : ''}`}
                  >
                    <th
                      data-testid={`fret-string-header-s${s + 1}`}
                      onClick={() => handleSafeStringHeaderClick(s)}
                      className={`fb-sticky-str-col ${
                        effectiveSlimNeck ? 'py-0.5' : 'py-1.5'
                      } px-1.5 sticky left-0 z-20 border-r border-slate-800 cursor-pointer transition-colors tabular-nums ${
                        isTargetStringRow
                          ? 'bg-amber-950/95 border-r-amber-500/50'
                          : !isBlindQuiz && isPulled
                          ? 'bg-slate-900/95'
                          : 'bg-slate-900 hover:bg-slate-800'
                      }`}
                      title={
                        isBlindQuiz
                          ? `String ${s + 1}${isTargetStringRow ? ' (Target String)' : ' (Note Masked)'}`
                          : isMuted
                          ? `String ${s + 1} muted — click to unmute`
                          : `String ${s + 1} (${openD.note?.getNameWithOctave() || ''}${deltaStr ? `, pulled ${deltaStr} semitones` : ''}) — click to mute`
                      }
                    >
                      <div className="fb-sticky-str-inner flex items-center justify-between w-full gap-0.5">
                        <span
                          className={`font-mono font-bold transition-transform whitespace-nowrap ${
                            isMuted
                              ? 'line-through text-red-400'
                              : isTargetStringRow
                              ? 'text-amber-300 font-extrabold'
                              : !isBlindQuiz && isPulled
                              ? 'text-amber-300'
                              : 'text-slate-300'
                          } ${!isBlindQuiz && animKind ? 'scale-110' : ''}`}
                        >
                          S{s + 1}
                        </span>
                        <span
                          className={`px-1 sm:px-1.5 py-0.2 rounded text-[9.5px] sm:text-[10px] font-mono transition-colors duration-200 whitespace-nowrap shrink-0 ${
                            isTargetStringRow && isBlindQuiz
                              ? 'bg-amber-500 text-slate-950 font-extrabold'
                              : isBlindQuiz
                              ? 'bg-slate-800 text-slate-500'
                              : isPulled
                              ? openD.delta > 0
                                ? 'bg-amber-500/25 text-amber-300 font-bold ring-1 ring-amber-400/50'
                                : 'bg-sky-500/25 text-sky-300 font-bold ring-1 ring-sky-400/50'
                              : animKind === 'release'
                              ? 'bg-emerald-500/25 text-emerald-300 font-bold'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {isBlindQuiz
                            ? isTargetStringRow
                              ? 'TARGET'
                              : '?'
                            : `${openD.note?.getName() || ''}${deltaStr}${isPulled ? (openD.delta > 0 ? '↑' : '↓') : ''}`}
                        </span>
                      </div>
                    </th>
                    {fretList.map(f => {
                      const wireClass =
                        f === 0
                          ? ''
                          : f === 1
                          ? 'nut-border'
                          : f % 12 === 0
                          ? 'octave-border'
                          : FRET_MARKERS.includes(f)
                          ? 'marker-border'
                          : 'fret-wire';
                      const isSlantCell =
                        effectiveGripOverride?.isSlant &&
                        effectiveGripOverride.stringFrets &&
                        effectiveGripOverride.stringFrets[s] === f &&
                        effectiveGripOverride.strings?.[s];
                      const isPocketCol = activeMode === 'scale' && highlightedPocketFrets.includes(f);
                      const isColHi = !effectiveGripOverride?.isSlant && f === highlightedFret;
                      const isPluckedNow =
                        pluckedCellKey === `${s}:${f}` || activeTouchedCells.has(`${s}:${f}`);

                      const cellD = psg.getNoteAt(s, f);
                      const quizBadge = quizBadgeMap.get(`${s}:${f}`);
                      const { role, isBassAnchor, isDimmedByGripSpotlight, isActiveGripSpotlight, directHit } = resolveCellRoleAndBass(s, f, cellD);
                      const nName =
                        isScaleMode && role && musicalObject?.spellNote && cellD?.note
                          ? musicalObject.spellNote(cellD.note)
                          : cellD.note
                          ? cellD.note.getName()
                          : '';
                      const fullPitch = cellD.note ? cellD.note.getNameWithOctave() : '';
                      const ghostHints =
                        isScaleMode &&
                        !role &&
                        !directHit &&
                        showScaleGhostPulls &&
                        pocketGhostPullMap.size > 0
                          ? pocketGhostPullMap.get(`${s}:${f}`)
                          : undefined;
                      const primaryGhost = ghostHints?.[0];
                      const isHighlightedForStrum =
                        !isBlindQuiz && Boolean(role) && !isDimmedByGripSpotlight;
                      const isStrumEligibleCell =
                        !isQuizMode && !isTouchInspectMode && (isHighlightedForStrum || isColHi || isSlantCell);
                      const scaleToneTierCss =
                        isScaleMode && role && !directHit
                          ? isStructuralScaleRole(role)
                            ? 'scale-structural-tone'
                            : 'scale-passing-tone'
                          : '';
                      const roleCss = role
                        ? `${role} ${String(role).includes('°') || directHit?.isDim ? 'dim-passing' : ''} ${scaleToneTierCss}`
                        : '';
                      const isStrummedVoice = Boolean(activeAudioGlow && role && (isColHi || isSlantCell));
                      const pullArrow = cellD.delta > 0 ? '↑' : cellD.delta < 0 ? '↓' : '';

                      const scaleDegreeNumberMap: Record<string, string> = {
                        R: '1',
                        m2: 'b2',
                        M2: '2',
                        m3: 'b3',
                        M3: '3',
                        P4: '4',
                        d5: 'b5',
                        P5: '5',
                        A5: '#5',
                        M6: '6',
                        d7: 'bb7',
                        m7: 'b7',
                        M7: '7'
                      };
                      const displayRole =
                        activeMode === 'scale' && role
                          ? scaleDegreeNumberMap[String(role)] || String(role)
                          : role;
                      const isRootRole = role === 'R';
                      const isStackedMobilePill = Boolean(
                        isPocketWindow && !effectiveSlimNeck && fbView === 'both' && role && !directHit
                      );

                      const labelText = directHit
                        ? directHit.badgeText
                        : fbView === 'note'
                        ? `${nName}${pullArrow}`
                        : fbView === 'interval'
                        ? `${displayRole || nName}${pullArrow}`
                        : `${nName}·${displayRole || ''}${pullArrow}`;
                      const cellTooltip = isBlindQuiz
                        ? `String ${s + 1}, Fret ${f}${quizBadge ? ` (${quizBadge.label})` : ''} — Click to select on fretboard`
                        : directHit?.overlapTooltip
                        ? `String ${s + 1}, Fret ${f} — ${directHit.overlapTooltip}`
                        : `String ${s + 1}, Fret ${f}: ${fullPitch}${
                            role ? ` — Interval Role: ${role}${activeMode === 'scale' ? ` (Degree ${displayRole})` : ''}` : ''
                          }${
                            cellD.delta !== 0
                              ? ` [Pulled ${cellD.delta > 0 ? '+' : ''}${cellD.delta}st from ${cellD.openFretNote?.getNameWithOctave() || ''}]`
                              : ''
                          }${isBassAnchor ? ' [Lowest Bass Voice]' : ''} · Click to audition note`;

                      const badgePillClass = quizBadge
                        ? quizBadge.variant === 'quiz-target'
                          ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-200 animate-pulse font-extrabold shadow-md'
                          : quizBadge.variant === 'quiz-correct'
                          ? 'bg-emerald-500 text-slate-950 ring-2 ring-emerald-200 font-extrabold shadow-md'
                          : quizBadge.variant === 'quiz-wrong'
                          ? 'bg-rose-600 text-white ring-2 ring-rose-300 font-extrabold shadow-md'
                          : quizBadge.variant === 'quiz-clickable'
                          ? 'bg-sky-500/25 hover:bg-amber-400 text-sky-200 hover:text-slate-950 border border-sky-400/60 font-extrabold transition-colors'
                          : 'bg-sky-500 text-slate-950 ring-1 ring-sky-200 font-extrabold shadow-xs'
                        : '';

                      const hasActiveVoicingContext =
                        !isBlindQuiz &&
                        (Boolean(effectiveGripOverride) ||
                          Boolean(quizConfig?.revealMusicalObject) ||
                          (!isQuizMode && Boolean(musicalObject)));

                      const nextProgVec =
                        nextProgActiveVectorMap.size > 0
                          ? nextProgActiveVectorMap.get(`${s}:${f}`)
                          : undefined;
                      const nextProgDest =
                        !role && nextProgDestGhostMap.size > 0
                          ? nextProgDestGhostMap.get(`${s}:${f}`)
                          : undefined;

                      return (
                        <td
                          key={f}
                          onClick={() => {
                            if (directHit && onSelectGrip) {
                              const hits = directHit.hits || [];
                              if (hits.length > 0) {
                                const currIdx = hits.findIndex(
                                  h => h.stepIdx === selectedScalePathStepIdx
                                );
                                const nextHit = hits[(currIdx + 1) % hits.length];
                                setSelectedScalePathStepIdx(nextHit.stepIdx);
                                onSelectGrip(nextHit.stepGrip);
                                return;
                              }
                            }
                            if (primaryGhost && !role && !isQuizMode && onPedalToggle) {
                              soundEngine.init();
                              onPedalToggle(primaryGhost.mechId);
                              const bendTargetMidi = (cellD.note?.num ?? 60) + primaryGhost.delta;
                              soundEngine.playNote(new Note(bendTargetMidi), {
                                startNote: cellD.note || undefined,
                                stringIdx: s,
                                fret: f,
                                duration: 0.65
                              });
                              return;
                            }
                            handleVisualCellClick(s, f, cellD);
                          }}
                          title={
                            primaryGhost && !role
                              ? `Ghost Pull Hint (S${s + 1} · Fr ${f}): Press ${primaryGhost.mechLabel} to bend ${nName} → ${primaryGhost.targetNoteName} (Degree ${primaryGhost.targetRole}) — Click to engage ${primaryGhost.mechLabel}`
                              : cellTooltip
                          }
                          data-testid={`fret-cell-s${s + 1}-f${f}`}
                          data-string-idx={s}
                          data-string={s + 1}
                          data-s={s + 1}
                          data-fret={f}
                          data-f={f}
                          data-note-name={fullPitch || nName}
                          data-midi={cellD.note?.num ?? 60}
                          data-role={role ? String(role) : ''}
                          data-pg-context-type="fretboard-cell"
                          data-pg-string-idx={s}
                          data-pg-fret={f}
                          data-pg-note={fullPitch || nName}
                          data-pg-note-name={fullPitch || nName}
                          data-pg-midi={cellD.note?.num ?? 60}
                          data-pg-role={role ? String(role) : ''}
                          data-strum-highlighted={isHighlightedForStrum ? 'true' : undefined}
                          data-col-highlighted={isColHi || isSlantCell ? 'true' : undefined}
                          data-active-voice={role ? String(role) : undefined}
                          data-grip-spotlight={isActiveGripSpotlight ? 'true' : isDimmedByGripSpotlight ? 'dimmed' : undefined}
                           data-scale-layer={
                            isScaleMode && role
                              ? isActiveGripSpotlight
                                ? 'layer-1-active'
                                : directHit
                                ? directHit.isExtension
                                  ? 'layer-3-extension'
                                  : 'layer-2-pathway'
                                : 'layer-4-background-scale'
                              : undefined
                          }
                          className={`fret-cell ${isStrumEligibleCell ? 'is-strum-eligible ' : ''}${s >= 5 ? 'wound-string' : ''} ${
                            effectiveSlimNeck ? 'py-0.5' : 'py-1.5'
                          } px-0.5 text-center font-mono cursor-pointer ${wireClass} ${
                            isSlantCell
                              ? 'slant-cell-highlight'
                              : isColHi
                              ? 'fret-col-highlight'
                              : isPocketCol
                              ? 'bg-sky-950/30'
                              : ''
                          }`}
                          style={{ '--wire-h': `${(1.1 + s * 0.14).toFixed(2)}px` } as any}
                        >
                          {quizBadge ? (
                            <span
                              data-testid={`quiz-badge-s${s + 1}-f${f}`}
                              className={`note-pill inline-block ${
                                effectiveSlimNeck ? 'px-1 py-0.2 text-[10px]' : 'px-1.5 py-0.5 text-[10.5px]'
                              } rounded leading-tight whitespace-nowrap ${badgePillClass}`}
                            >
                              {quizBadge.label}
                            </span>
                          ) : isBlindQuiz ? (
                            <span className="note-pill inline-block px-1 py-0.2 rounded font-bold text-[10px] leading-tight whitespace-nowrap text-slate-600 hover:text-amber-300">
                              ·
                            </span>
                          ) : isStackedMobilePill ? (
                            <span
                              className={`note-pill is-stacked-mobile px-1 py-0.5 rounded font-bold whitespace-nowrap transition-all ${
                                isPluckedNow || isStrummedVoice
                                  ? 'ring-2 ring-white scale-105 shadow-[0_0_10px_rgba(56,189,248,0.85)]'
                                  : ''
                              } ${roleCss} ${isRootRole ? 'ring-2 ring-white/90 font-extrabold' : ''} ${
                                isBassAnchor ? 'bass-anchor-ring' : ''
                              } ${isDimmedByGripSpotlight ? 'opacity-30 hover:opacity-90' : ''}`}
                            >
                              <span className="text-[11px] font-extrabold leading-none">
                                {nName}{pullArrow}
                              </span>
                              <span className="text-[9px] leading-none opacity-90">
                                {displayRole}
                              </span>
                            </span>
                          ) : (
                            <span
                              data-testid={primaryGhost && !role ? `ghost-pull-s${s + 1}-f${f}` : undefined}
                              className={`note-pill inline-block ${
                                directHit?.isMultiStepOverlap && selectedScalePathStepIdx === null
                                  ? 'px-1 py-0.2 text-[9.5px] ring-1 ring-amber-300'
                                  : effectiveSlimNeck
                                  ? 'px-1 py-0.2 text-[10px]'
                                  : 'px-1.5 py-0.5 text-[10.5px]'
                              } rounded font-bold leading-tight whitespace-nowrap transition-all ${
                                isPluckedNow || isStrummedVoice
                                  ? 'ring-2 ring-white scale-105 shadow-[0_0_10px_rgba(56,189,248,0.85)]'
                                  : ''
                              } ${
                                role
                                  ? `${roleCss} ${
                                      isRootRole && !isDimmedByGripSpotlight
                                        ? 'ring-2 ring-white/90 font-extrabold'
                                        : ''
                                    } ${isBassAnchor ? 'bass-anchor-ring' : ''} ${
                                      isDimmedByGripSpotlight
                                        ? directHit
                                          ? directHit.isExtension
                                            ? 'opacity-[0.52] border border-dashed border-white/60 hover:opacity-95'
                                            : 'opacity-[0.82] hover:opacity-100'
                                          : isScaleMode && (scaleView === 'harmonized' || scaleView === 'bh4note' || Boolean(activeDiagonalRun))
                                          ? 'opacity-[0.16] hover:opacity-90'
                                          : isScaleMode
                                          ? 'opacity-30 hover:opacity-95'
                                          : 'opacity-[0.16] hover:opacity-90'
                                        : isActiveGripSpotlight
                                        ? selectedScalePathStepIdx !== null && directHit
                                          ? 'opacity-100 ring-2 ring-white shadow-[0_0_10px_rgba(255,255,255,0.45)]'
                                          : directHit
                                          ? 'opacity-[0.92] ring-1 ring-white/85 shadow-xs'
                                          : 'ring-1 ring-white/85 shadow-xs'
                                        : ''
                                    }`
                                  : primaryGhost
                                  ? 'scale-ghost-pull-pill font-extrabold'
                                  : nextProgDest
                                  ? 'border border-dashed border-sky-400/70 bg-sky-950/60 text-sky-200 font-semibold'
                                  : isPluckedNow
                                  ? 'bg-emerald-500 text-slate-950 font-extrabold'
                                  : isPulled
                                  ? `text-amber-400 hover:text-white ${hasActiveVoicingContext ? 'opacity-[0.18] hover:opacity-95' : ''}`
                                  : `text-slate-500 hover:text-white ${hasActiveVoicingContext ? 'opacity-[0.18] hover:opacity-90' : ''}`
                              }`}
                            >
                              {role
                                ? labelText
                                : primaryGhost
                                ? primaryGhost.shortBadge
                                : nextProgDest
                                ? nextProgDest.badge
                                : `${nName}${pullArrow}`}
                              {nextProgVec && !isDimmedByGripSpotlight && (
                                <span
                                  data-testid={`next-vector-s${s + 1}-f${f}`}
                                  title={nextProgVec.title}
                                  className="ml-1 px-1 py-0.2 rounded bg-amber-400/20 border border-amber-400/60 text-[8.5px] font-extrabold text-amber-200"
                                >
                                  {nextProgVec.badge}
                                </span>
                              )}
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        </div>
      </div>

        {/* Google-Maps-Style Floating Window-Pane Zoom, Reset & Touch-Safe Context Menu HUD */}
        {(isHoveringFretboard ||
          fbZoom.x > 1.02 ||
          fbZoom.isPanned ||
          isMobileMode ||
          hasTouchInput ||
          isTouchInspectMode ||
          lastTappedTarget !== null) && (
          <div
            data-testid="fretboard-camera-hud"
            className="mt-1.5 ml-auto flex w-fit sm:mt-0 sm:inline-flex sm:absolute sm:bottom-2 sm:right-2 z-30 items-center gap-0.5 rounded-md bg-slate-950/92 backdrop-blur-md border border-slate-700/90 px-1 py-0.5 shadow-lg font-mono text-[10px] text-slate-200 select-none"
            onPointerDown={e => e.stopPropagation()}
            onTouchStart={e => e.stopPropagation()}
            onClick={e => e.stopPropagation()}
          >
            <button
              type="button"
              data-testid="fretboard-zoom-out-btn"
              onClick={() => stepFretboardZoom('out')}
              disabled={fbZoom.x <= 1.01}
              aria-label="Zoom Out Fretboard"
              title="Zoom out fretboard around cursor"
              className="px-1.5 py-0.5 rounded hover:bg-slate-800 text-slate-200 disabled:opacity-35 cursor-pointer font-extrabold"
            >
              −
            </button>
            <button
              type="button"
              data-testid="fretboard-zoom-reset-btn"
              onClick={resetFretboardZoom}
              aria-label="Reset Fretboard Zoom to 100%"
              title="Click to reset zoom and pan to 100% (Mouse wheel zooms at cursor; drag to pan)"
              className="px-1.5 py-0.5 rounded hover:bg-slate-800 text-cyan-300 font-bold tabular-nums cursor-pointer"
            >
              {Math.round(fbZoom.x * 100)}%
            </button>
            <button
              type="button"
              data-testid="fretboard-zoom-in-btn"
              onClick={() => stepFretboardZoom('in')}
              disabled={fbZoom.x >= 3.18}
              aria-label="Zoom In Fretboard"
              title="Zoom in fretboard around cursor"
              className="px-1.5 py-0.5 rounded hover:bg-slate-800 text-slate-200 disabled:opacity-35 cursor-pointer font-extrabold"
            >
              +
            </button>

            <span aria-hidden="true" className="text-slate-700 px-0.5">|</span>

            <button
              type="button"
              data-testid="fretboard-touch-context-btn"
              onClick={handleOpenLastTargetContextMenu}
              aria-label="Open Studio Context Menu for Active Fretboard Selection"
              title="Open Studio Context Menu for the last-tapped note/fret without interfering with touchscreen zoom or pan"
              className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-amber-300 font-bold cursor-pointer whitespace-nowrap"
            >
              {lastTappedTarget?.kind === 'cell'
                ? `⋯ S${lastTappedTarget.s + 1}·F${lastTappedTarget.f}`
                : lastTappedTarget?.kind === 'string'
                ? `⋯ S${lastTappedTarget.s + 1}`
                : `⋯ F${lastTappedTarget?.kind === 'fret' ? lastTappedTarget.f : highlightedFret}`}
            </button>

            <button
              type="button"
              data-testid="fretboard-inspect-mode-btn"
              aria-pressed={isTouchInspectMode}
              onClick={() => setIsTouchInspectMode(prev => !prev)}
              aria-label="Toggle Tap-to-Menu Inspect Mode"
              title={
                isTouchInspectMode
                  ? 'Tap-to-Menu Active: Tap any fretboard cell, string, or fret to open its Studio Context Menu'
                  : 'Enable Tap-to-Menu: Next tap on any fretboard cell, string, or fret opens its Studio Context Menu'
              }
              className={`px-1.5 py-0.5 rounded border font-bold cursor-pointer whitespace-nowrap transition-colors ${
                isTouchInspectMode
                  ? 'bg-amber-500 border-amber-300 text-slate-950 font-extrabold'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              {isTouchInspectMode ? 'Tap Cell' : 'Menu'}
            </button>

            {!isQuizMode && (
              <button
                type="button"
                data-testid="fretboard-hud-touch-play-btn"
                aria-pressed={isTouchPlayMode}
                onClick={() => setIsTouchPlayMode(prev => !prev)}
                aria-label="Toggle Touch Play & Finger Strum Lock"
                title={
                  isTouchPlayMode
                    ? 'Play Lock ON: Drag across strings to strum or hold multiple fingers'
                    : 'Lock scroll/zoom for multi-touch playing & whole-neck strumming'
                }
                className={`px-1.5 py-0.5 rounded border font-bold cursor-pointer whitespace-nowrap transition-colors ${
                  isTouchPlayMode
                    ? 'bg-emerald-500 border-emerald-300 text-slate-950 font-extrabold'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                }`}
              >
                {isTouchPlayMode ? 'Strum ON' : 'Strum Lock'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Tab Writer Mode: 1-Line Inline Pedal & Knee Lever Changer Strip in Fretboard Bottom Bezel */}
      {isTabMode && (
        <div
          data-testid="fretboard-tab-strip"
          className="mt-2 px-2.5 py-1.5 rounded-lg bg-slate-950/95 border border-slate-800 flex flex-wrap items-center justify-between gap-2 font-mono text-xs"
        >
          {/* Left: Copedent Preset + Inline Floor Pedals + Knee Levers + Release */}
          <div
            data-testid="fretboard-inline-changer-bar"
            className="flex items-center gap-1.5 flex-wrap"
          >
            {onSelectPresetKey && activePresetKey && (
              <select
                value={activePresetKey}
                onChange={e => onSelectPresetKey(e.target.value)}
                className="py-1 px-2 rounded bg-slate-900 border border-slate-700 text-[11px] text-sky-300 font-bold cursor-pointer max-w-[175px]"
                aria-label="Copedent Preset"
                title="Switch active Pedal Steel Copedent Preset"
              >
                {presetsForNeck.map(([k, p]) => (
                  <option key={k} value={k}>
                    {p.label}
                  </option>
                ))}
              </select>
            )}

            {/* Floor Pedals */}
            {onPedalToggle && rack.pedals.length > 0 && (
              <div className="inline-flex flex-wrap items-center gap-1">
                {rack.pedals.map(item => {
                  const isFull = item.actuationState === 'full';
                  const isHalf = item.actuationState === 'half';
                  return (
                    <button
                      key={item.baseId}
                      type="button"
                      data-testid={`inline-pedal-btn-${item.baseId}`}
                      onClick={() => onPedalToggle(resolveRackMechanismToggleKey(item, 'cycle'))}
                      title={`Pedal ${item.displayLabel}: ${item.pullSummary || 'None'}${
                        item.hasHalfStop ? ' (Click to cycle Off → ½ Stop → Full)' : ''
                      }`}
                      className={`px-2 py-1 rounded border text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                        isFull
                          ? 'bg-orange-500 border-orange-300 text-slate-950 shadow-xs'
                          : isHalf
                          ? 'bg-amber-400 border-amber-200 text-slate-950 shadow-xs'
                          : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
                      }`}
                    >
                      {item.displayLabel}
                      {isHalf ? '½' : ''}
                    </button>
                  );
                })}
              </div>
            )}

            <span aria-hidden="true" className="text-slate-700">|</span>

            {/* Knee Levers */}
            {onPedalToggle && rack.levers.length > 0 && (
              <div className="inline-flex items-center gap-1 flex-wrap">
                {rack.levers.map(item => {
                  const isFull = item.actuationState === 'full';
                  const isHalf = item.actuationState === 'half';
                  return (
                    <button
                      key={item.baseId}
                      type="button"
                      data-testid={`inline-lever-btn-${item.baseId}`}
                      onClick={() => onPedalToggle(resolveRackMechanismToggleKey(item, 'cycle'))}
                      title={`Knee Lever ${item.displayLabel}: ${item.pullSummary || 'None'}${
                        item.hasHalfStop ? ' (Click to cycle Off → ½ Stop → Full)' : ''
                      }`}
                      className={`px-2 py-1 rounded border text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
                        isFull
                          ? 'bg-orange-500 border-orange-300 text-slate-950 shadow-xs'
                          : isHalf
                          ? 'bg-amber-400 border-amber-200 text-slate-950 shadow-xs'
                          : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-sky-200'
                      }`}
                    >
                      {item.displayLabel}
                      {isHalf ? '½' : ''}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Release All / Open */}
            {onReleaseAllMechs && (
              <button
                type="button"
                onClick={onReleaseAllMechs}
                disabled={rack.engagedCount === 0}
                data-testid="inline-release-mechs-btn"
                title="Release all engaged pedals and knee levers (Open tuning)"
                className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-bold transition-colors whitespace-nowrap ${
                  rack.engagedCount > 0
                    ? 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/60 text-amber-200 cursor-pointer'
                    : 'bg-slate-900/60 border-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <RotateCcw className="w-3 h-3" />
                <span>Open{rack.engagedCount > 0 ? ` (${rack.engagedCount})` : ''}</span>
              </button>
            )}

            {onOpenCopedentStudio && (
              <button
                type="button"
                onClick={onOpenCopedentStudio}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white text-[11px] font-semibold cursor-pointer"
                title={
                  currentNeck === 'lap'
                    ? 'Open Tuning Studio to customize open string tunings (6–10 strings) and behind-bar pulls'
                    : 'Open Copedent Studio to customize pedals, knee levers, half-stops, and string pulls'
                }
              >
                <Sliders className="w-3 h-3 text-amber-400" />
                <span className="hidden xl:inline">{currentNeck === 'lap' ? 'Tuning' : 'Copedent'}</span>
              </button>
            )}
          </div>

          {/* Right: Active Beat Play/Freeze & Status Badge */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {onToggleProgressionPlay && (
              <button
                type="button"
                onClick={onToggleProgressionPlay}
                data-testid="fretboard-prog-play-freeze-btn"
                title={
                  isProgressionPlaying
                    ? 'Freeze tab beat to edit individual string voices and pedal pulls on the fretboard'
                    : 'Play tab score in real time across the fretboard'
                }
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded font-bold text-[11px] text-white cursor-pointer transition-colors ${
                  isProgressionPlaying
                    ? 'bg-rose-600 hover:bg-rose-500'
                    : 'bg-emerald-600 hover:bg-emerald-500'
                }`}
              >
                {isProgressionPlaying ? (
                  <>
                    <Square className="w-3 h-3" />
                    <span>Freeze Beat</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3 h-3" />
                    <span>Play Beat</span>
                  </>
                )}
              </button>
            )}

            <span
              data-testid="fretboard-prog-status-badge"
              className={`px-2 py-0.5 rounded border text-[11px] font-bold max-w-full truncate ${
                isProgressionPlaying
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                  : 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300'
              }`}
            >
              {isProgressionPlaying
                ? `LIVE BEAT #${selectedProgressionIdx + 1}/${Math.max(1, progressionSteps?.length || 1)}`
                : `BEAT #${selectedProgressionIdx + 1}/${Math.max(1, progressionSteps?.length || 1)} · F${highlightedFret} · ${rack.engagedSummaryLabel}`}
            </span>
          </div>
        </div>
      )}
        </>
      )}
    </section>
  );
};
