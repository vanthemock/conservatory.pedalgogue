import React from 'react';
import { useStudioTier, useStudioActionRegistry } from '../../contexts/StudioContexts';
import { TabStep, TabWriterState, NotationStampLayerMode } from '../../types/pedalSteel';
import {
  Note,
  PedalSteelGuitar,
  parseChordSymbolToken,
  chordSlotToNnsItem,
  formatTabNoteCell,
  getStepRhythmCode,
  formatAsciiTabString,
  applyAutoBarlines,
  SUPPORTED_TIME_SIGNATURES,
  getBeatsPerMeasure,
  getStepBeatValue
} from '../../utils/musicTheory';
import {
  getChromaticDegreeMeta,
  RHYTHM_FIGURE_STAMPS,
  RhythmFigureStamp,
  computeTabRhythmBeams
} from '../../utils/chartStudioEngine';
import {
  StaffClefMode,
  StaffAccidentalInputMode,
  KEY_SIGNATURE_OPTIONS,
  normalizeKeySignatureRoot,
  getKeySignatureSpec,
  convertTabStepsToEngravedBeats,
  paginateEngravedScoreSystems,
  findOptimalPedalSteelTabForPitch,
  findAllPedalSteelTabCandidatesForPitch,
  solveOptimalPedalSteelBeatVoicing,
  getTabNoteSoundingMidi,
  EngravedStaffNote,
  VOICE_COLOR_PALETTE,
  VoiceFilterOption,
  evaluateTabGripErgonomics
} from '../../utils/notationEngravingEngine';
import {
  transcribeMidiToPedalSteelTab,
  buildSampleMidiBytes,
  rebarTabStepsWithPickup,
  MidiTrackSummary,
  SampleMidiPresetId
} from '../../utils/midiFileParser';
import { EngravedRhythmSvg } from '../EngravedRhythmSvg';
import { StandardStaffEngraver } from '../StandardStaffEngraver';
import { ModularSection, ModuleLayoutToolbar, useModuleLayout } from '../ModularSection';
import { DEFAULT_CHART } from './NnsChartWriterView';
import { soundEngine } from '../../services/soundEngine';

const DEFAULT_TAB_MODULES = [
  'articulation_and_rhythm',
  'standard_staff_engraver',
  'tab_score_canvas',
  'voice_inspector_and_export'
];

export interface ChartStampSelectionPayload {
  steps: TabStep[];
  label: string;
  targetSpec: string; // 'auto' | 'row:0' | 'meas:0:0' etc.
  keySignature?: string;
  layerMode?: NotationStampLayerMode;
}

interface TabScoreViewProps {
  psg: PedalSteelGuitar;
  tabState: TabWriterState;
  globalRootNote?: string;
  onGlobalRootNoteChange?: (root: string) => void;
  onTabStateChange: (state: TabWriterState) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onOpenPrintModal: () => void;
  onShareScore: () => void;
  onStepClick: (stepIdx: number) => void;
  onExportMidi: () => void;
  onSendToChart?: (payload?: ChartStampSelectionPayload) => void;
  playbackSpeed?: 0.5 | 0.75 | 1.0;
  onPlaybackSpeedChange?: (speed: 0.5 | 0.75 | 1.0) => void;
  isSheetView?: boolean;
  onToggleSheetView?: () => void;
  onAutoCollapseFretboard?: () => void;
}

export const TabScoreView: React.FC<TabScoreViewProps> = ({
  psg,
  tabState,
  globalRootNote,
  onGlobalRootNoteChange,
  onTabStateChange,
  isPlaying,
  onTogglePlay,
  onOpenPrintModal,
  onShareScore,
  onStepClick,
  onExportMidi,
  onSendToChart,
  playbackSpeed = 1.0,
  onPlaybackSpeedChange,
  isSheetView = false,
  onToggleSheetView,
  onAutoCollapseFretboard
}) => {
  const actionRegistry = useStudioActionRegistry();
  const [history, setHistory] = React.useState<string[]>([]);
  const studioTier = useStudioTier();
  const [redoStack, setRedoStack] = React.useState<string[]>([]);
  const [beamGroups, setBeamGroups] = React.useState<boolean>(true);
  const [showFigureDrawer, setShowFigureDrawer] = React.useState<boolean>(false);
  const [showMidiSamplesDrawer, setShowMidiSamplesDrawer] = React.useState<boolean>(false);
  const [showExportMenu, setShowExportMenu] = React.useState<boolean>(false);
  const [scoreLensMode, setScoreLensMode] = React.useState<'split' | 'tab' | 'staff'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'tab' : 'split'
  );
  const [focusedTabCell, setFocusedTabCell] = React.useState<{
    stepIdx: number;
    stringIdx: number;
  } | null>(null);
  const [openCellMicroPad, setOpenCellMicroPad] = React.useState<{
    stepIdx: number;
    stringIdx: number;
  } | null>(null);
  const digitBufferRef = React.useRef<{
    stepIdx: number;
    stringIdx: number;
    digit: number;
    timestamp: number;
  } | null>(null);
  const [staffClefMode, setStaffClefMode] = React.useState<StaffClefMode>('grand');
  const [accidentalInput, setAccidentalInput] = React.useState<StaffAccidentalInputMode>('key');
  const [viewLayoutMode, setViewLayoutMode] = React.useState<'scroll' | 'page'>('scroll');
  const [currentPageIdx, setCurrentPageIdx] = React.useState<number>(0);
  const tabScrollRef = React.useRef<HTMLDivElement | null>(null);
  const [tabScrollColIdx, setTabScrollColIdx] = React.useState<number>(0);
  const [mobileShowGrandStaff, setMobileShowGrandStaff] = React.useState<boolean>(false);
  const [mobileShowNoteTools, setMobileShowNoteTools] = React.useState<boolean>(false);
  const [mobileShowStaffOptions, setMobileShowStaffOptions] = React.useState<boolean>(false);

  // Key Signature: synced with tabState.keySignature and globalRootNote
  const tabKeyRoot = React.useMemo(
    () => normalizeKeySignatureRoot(tabState.keySignature || globalRootNote || 'C'),
    [tabState.keySignature, globalRootNote]
  );
  const activeKeySpec = React.useMemo(() => getKeySignatureSpec(tabKeyRoot), [tabKeyRoot]);
  const [preferFlats, setPreferFlats] = React.useState<boolean>(() => activeKeySpec.preferFlats);

  React.useEffect(() => {
    setPreferFlats(activeKeySpec.preferFlats);
  }, [activeKeySpec.preferFlats]);

  // Manual Section / Beat Range Selection for Stamping to Chart
  const [rangeSelectMode, setRangeSelectMode] = React.useState<boolean>(false);
  const [rangeAnchorBeatIdx, setRangeAnchorBeatIdx] = React.useState<number | null>(null);
  const [selectedBeatRange, setSelectedBeatRange] = React.useState<{
    startBeatIdx: number;
    endBeatIdx: number;
  } | null>(null);
  const [chartTargetSpec, setChartTargetSpec] = React.useState<string>('auto');
  const [customStampLabel, setCustomStampLabel] = React.useState<string>('');
  const [stampLayerMode, setStampLayerMode] = React.useState<NotationStampLayerMode>('both');

  // MIDI File Auto-Parser & Ergonomic Voice Separation state
  const midiFileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [loadedMidiBytes, setLoadedMidiBytes] = React.useState<Uint8Array | null>(null);
  const [loadedMidiFileName, setLoadedMidiFileName] = React.useState<string>('');
  const [loadedMidiTracks, setLoadedMidiTracks] = React.useState<MidiTrackSummary[]>([]);
  const [selectedMidiTrack, setSelectedMidiTrack] = React.useState<number | 'all'>('all');
  const [midiTranspose, setMidiTranspose] = React.useState<number>(0);
  const [midiPickupBeats, setMidiPickupBeats] = React.useState<number>(0);
  const [midiAutoDetectedPickup, setMidiAutoDetectedPickup] = React.useState<number>(0);
  const [midiStatusMsg, setMidiStatusMsg] = React.useState<string>('');
  const [useRawUnpruned, setUseRawUnpruned] = React.useState<boolean>(false);
  const [voiceFilter, setVoiceFilter] = React.useState<VoiceFilterOption>('all');
  const [voiceColorCoding, setVoiceColorCoding] = React.useState<boolean>(true);

  const layout = useModuleLayout('tab_writer', DEFAULT_TAB_MODULES);

  const handleSelectKeySignature = (rawKey: string) => {
    const normalized = normalizeKeySignatureRoot(rawKey);
    const spec = getKeySignatureSpec(normalized);
    setPreferFlats(spec.preferFlats);
    Note.setGlobalPreferFlats(spec.preferFlats);
    onTabStateChange({
      ...tabState,
      keySignature: normalized
    });
    if (onGlobalRootNoteChange) {
      onGlobalRootNoteChange(normalized);
    }
  };

  const pushSnapshot = () => {
    const snap = JSON.stringify({ steps: tabState.steps, cursorIdx: tabState.cursorIdx });
    setHistory(prev => [...prev.slice(-30), snap]);
    setRedoStack([]);
  };

  const commitSteps = (
    steps: TabStep[],
    cursorIdx: number,
    overrideAutoBar?: boolean,
    extraState?: Partial<TabWriterState>
  ) => {
    const mergedState: TabWriterState = {
      ...tabState,
      keySignature: tabKeyRoot,
      ...(extraState || {})
    };
    const isAutoBar = overrideAutoBar !== undefined ? overrideAutoBar : mergedState.autoBar;
    if (isAutoBar) {
      const formatted = applyAutoBarlines(
        steps,
        cursorIdx,
        mergedState.timeSig,
        true,
        Boolean(mergedState.rhythmEnabled),
        mergedState.duration || 'q'
      );
      onTabStateChange({
        ...mergedState,
        steps: formatted.steps,
        cursorIdx: formatted.cursorIdx
      });
    } else {
      onTabStateChange({
        ...mergedState,
        steps,
        cursorIdx
      });
    }
  };

  const handleUndo = () => {
    if (!history.length) return;
    const currentSnap = JSON.stringify({ steps: tabState.steps, cursorIdx: tabState.cursorIdx });
    setRedoStack(prev => [...prev, currentSnap]);
    const prevSnap = history[history.length - 1];
    setHistory(prev => prev.slice(0, -1));
    const parsed = JSON.parse(prevSnap);
    onTabStateChange({
      ...tabState,
      steps: parsed.steps,
      cursorIdx: Math.max(0, Math.min(parsed.cursorIdx, parsed.steps.length - 1))
    });
  };

  const handleRedo = () => {
    if (!redoStack.length) return;
    const currentSnap = JSON.stringify({ steps: tabState.steps, cursorIdx: tabState.cursorIdx });
    setHistory(prev => [...prev, currentSnap]);
    const nextSnap = redoStack[redoStack.length - 1];
    setRedoStack(prev => prev.slice(0, -1));
    const parsed = JSON.parse(nextSnap);
    onTabStateChange({
      ...tabState,
      steps: parsed.steps,
      cursorIdx: Math.max(0, Math.min(parsed.cursorIdx, parsed.steps.length - 1))
    });
  };

  const activeStep = tabState.steps[tabState.cursorIdx] || tabState.steps[0];
  const stickyDuration = tabState.duration || activeStep?.duration || 'q';

  const handleDurationChange = (dur: 'w' | 'h' | 'q' | '8' | '16') => {
    pushSnapshot();
    const nextSteps = tabState.steps.map((st, idx) => {
      const isEmptyNote = st.type === 'note' && Object.keys(st.notes || {}).length === 0;
      if (idx === tabState.cursorIdx || isEmptyNote) {
        return {
          ...st,
          duration: dur
        };
      }
      return st;
    });
    commitSteps(nextSteps, tabState.cursorIdx, undefined, { duration: dur });
  };

  const handleNextBeat = () => {
    pushSnapshot();
    const nextSteps = [...tabState.steps];
    const newStep: TabStep = {
      type: 'note',
      duration: stickyDuration,
      dotted: Boolean(tabState.dotted),
      triplet: Boolean(tabState.triplet),
      chordLabel: '',
      notes: {}
    };
    nextSteps.splice(tabState.cursorIdx + 1, 0, newStep);
    commitSteps(nextSteps, tabState.cursorIdx + 1, undefined, { duration: stickyDuration });
  };

  const handleCarryTiedBeat = () => {
    if (!activeStep || activeStep.type !== 'note') return;
    pushSnapshot();
    const nextSteps = [...tabState.steps];
    const nextNotes: Record<number, any> = {};
    Object.entries(activeStep.notes || {}).forEach(([sKey, n]) => {
      nextNotes[parseInt(sKey, 10)] = { ...n, tie: true, art: 'tie' };
    });
    const newStep: TabStep = {
      type: 'note',
      duration: stickyDuration,
      dotted: Boolean(tabState.dotted),
      triplet: Boolean(tabState.triplet),
      chordLabel: activeStep.chordLabel,
      notes: nextNotes
    };
    nextSteps.splice(tabState.cursorIdx + 1, 0, newStep);
    commitSteps(nextSteps, tabState.cursorIdx + 1, undefined, { duration: stickyDuration });
  };

  const handleMorphPedals = () => {
    if (!activeStep || activeStep.type !== 'note' || !Object.keys(activeStep.notes || {}).length) return;
    pushSnapshot();
    const nextSteps = [...tabState.steps];
    const curr = { ...nextSteps[tabState.cursorIdx] };
    const activeMechs = Object.keys(psg.actuated).filter(m => psg.actuated[m]);
    const nextNotes = { ...(curr.notes || {}) };

    Object.entries(nextNotes).forEach(([sKey, nInfo]) => {
      const sIdx = parseInt(sKey, 10);
      const prevMechs = nInfo.mechs || [];
      const newMechs = activeMechs.filter(m => psg.pedals[m]?.[sIdx]);
      const cellD = psg.getNoteAt(sIdx, nInfo.fret);
      const prevHadPull = prevMechs.length > 0;
      const newHasPull = newMechs.length > 0;

      if (prevMechs.join(',') !== newMechs.join(',')) {
        nextNotes[sIdx] = {
          ...nInfo,
          mechs: newMechs,
          midi: cellD.note?.num || nInfo.midi,
          tie: false,
          art: newHasPull ? 'bend' : (prevHadPull ? 'release' : 'pluck')
        };
      } else {
        nextNotes[sIdx] = {
          ...nInfo,
          tie: true,
          art: 'tie'
        };
      }
    });

    curr.notes = nextNotes;
    nextSteps[tabState.cursorIdx] = curr;
    onTabStateChange({ ...tabState, steps: nextSteps });
  };

  const handleDeleteStep = () => {
    pushSnapshot();
    const nextSteps = [...tabState.steps];
    if (nextSteps.length <= 1) {
      nextSteps[0] = {
        type: 'note',
        duration: stickyDuration,
        dotted: Boolean(tabState.dotted),
        triplet: Boolean(tabState.triplet),
        notes: {}
      };
      onTabStateChange({ ...tabState, duration: stickyDuration, steps: nextSteps, cursorIdx: 0 });
    } else {
      nextSteps.splice(tabState.cursorIdx, 1);
      commitSteps(
        nextSteps,
        Math.max(0, Math.min(tabState.cursorIdx, nextSteps.length - 1)),
        undefined,
        { duration: stickyDuration }
      );
    }
  };

  const handleClearAll = () => {
    pushSnapshot();
    setSelectedBeatRange(null);
    setRangeAnchorBeatIdx(null);
    onTabStateChange({
      ...tabState,
      duration: stickyDuration,
      steps: [
        {
          type: 'note',
          duration: stickyDuration,
          dotted: Boolean(tabState.dotted),
          triplet: Boolean(tabState.triplet),
          notes: {}
        }
      ],
      cursorIdx: 0
    });
  };

  const rhythmEnabled = tabState.rhythmEnabled !== false;
  const numStrings = psg.notes.length;

  const tabBeams = React.useMemo(
    () =>
      beamGroups
        ? computeTabRhythmBeams(tabState.steps)
        : tabState.steps.map(() => ({
            beamLeft: 0 as const,
            beamRight: 0 as const,
            stemCount: 1 as const
          })),
    [tabState.steps, beamGroups]
  );

  // Convert TabStep[] to Engraved TabBeat[] for bi-directional Standard Staff & Grand Staff Engraver
  const engravedConversion = React.useMemo(
    () =>
      convertTabStepsToEngravedBeats(tabState.steps, numStrings, {
        defaultDuration: stickyDuration,
        useRawUnpruned,
        voiceFilter
      }),
    [tabState.steps, numStrings, stickyDuration, useRawUnpruned, voiceFilter]
  );

  // Summary of ergonomic priority-pruned and unplayable grips across current score
  const ergonomicScoreSummary = React.useMemo(() => {
    let prunedCount = 0;
    let unplayableRawCount = 0;
    tabState.steps.forEach(st => {
      if (st.type !== 'note') return;
      if ((st.droppedVoices && st.droppedVoices.length > 0) || st.ergonomicStatus === 'pruned') {
        prunedCount++;
      }
      const rawCheck = st.rawNotes
        ? evaluateTabGripErgonomics(st.rawNotes, psg)
        : evaluateTabGripErgonomics(st.notes || {}, psg);
      if (!rawCheck.feasible || st.ergonomicStatus === 'unplayable') {
        unplayableRawCount++;
      }
    });
    return { prunedCount, unplayableRawCount };
  }, [tabState.steps, psg]);

  const totalBeatsCount = engravedConversion.beats.length;

  // Keep selectedBeatRange clamped to valid beat indices
  const clampedBeatRange = React.useMemo(() => {
    if (!selectedBeatRange || totalBeatsCount === 0) return null;
    const start = Math.max(0, Math.min(selectedBeatRange.startBeatIdx, totalBeatsCount - 1));
    const end = Math.max(start, Math.min(selectedBeatRange.endBeatIdx, totalBeatsCount - 1));
    return { startBeatIdx: start, endBeatIdx: end };
  }, [selectedBeatRange, totalBeatsCount]);

  // Convert clampedBeatRange back to step indices in tabState.steps
  const selectedStepIndicesSet = React.useMemo(() => {
    const set = new Set<number>();
    if (!clampedBeatRange) return set;
    const startStep = engravedConversion.beatToStepIdx[clampedBeatRange.startBeatIdx] ?? 0;
    const endStep =
      engravedConversion.beatToStepIdx[clampedBeatRange.endBeatIdx] ?? tabState.steps.length - 1;
    for (let s = startStep; s <= endStep; s++) {
      set.add(s);
    }
    return set;
  }, [clampedBeatRange, engravedConversion.beatToStepIdx, tabState.steps.length]);

  const selectedEngravedBeatIdx = React.useMemo(() => {
    const mapped = engravedConversion.stepToBeatIdx[tabState.cursorIdx];
    return mapped !== undefined ? mapped : 0;
  }, [engravedConversion, tabState.cursorIdx]);

  const activePlayingEngravedBeatIdx = React.useMemo(() => {
    if (tabState.playingIdx === undefined || tabState.playingIdx < 0) return -1;
    const mapped = engravedConversion.stepToBeatIdx[tabState.playingIdx];
    return mapped !== undefined ? mapped : -1;
  }, [engravedConversion, tabState.playingIdx]);

  // Paginated 4-bar systems layout for 'page' view mode
  const scorePagination = React.useMemo(
    () => paginateEngravedScoreSystems(tabState.steps, tabState.timeSig || '4/4', 4, 3),
    [tabState.steps, tabState.timeSig]
  );

  const totalPages = Math.max(1, scorePagination.pages.length);
  const clampedPageIdx = Math.max(0, Math.min(currentPageIdx, totalPages - 1));

  // Auto-follow playingIdx across pages in 'page' mode and auto-scroll in 'scroll' mode
  React.useEffect(() => {
    const targetStepIdx =
      tabState.playingIdx !== undefined && tabState.playingIdx >= 0
        ? tabState.playingIdx
        : tabState.cursorIdx;

    if (viewLayoutMode === 'page') {
      // Find which page contains targetStepIdx
      let stepCounter = 0;
      for (let p = 0; p < scorePagination.pages.length; p++) {
        const page = scorePagination.pages[p];
        const pageStepsCount = page.systems.reduce((acc, s) => acc + s.steps.length, 0);
        if (targetStepIdx >= stepCounter && targetStepIdx < stepCounter + pageStepsCount) {
          if (p !== currentPageIdx) {
            setCurrentPageIdx(p);
          }
          break;
        }
        stepCounter += pageStepsCount;
      }
    } else if (tabScrollRef.current && targetStepIdx >= 0) {
      const container = tabScrollRef.current;
      const approxColW = 48;
      const targetX = 56 + targetStepIdx * approxColW;
      const viewW = container.clientWidth;
      if (viewW > 0) {
        const desiredLeft = Math.max(0, targetX - viewW * 0.4);
        if (Math.abs(container.scrollLeft - desiredLeft) > approxColW * 1.2) {
          container.scrollTo({ left: desiredLeft, behavior: 'smooth' });
        }
      }
      setTabScrollColIdx(targetStepIdx);
    }
  }, [tabState.playingIdx, tabState.cursorIdx, viewLayoutMode, scorePagination.pages]);

  // Handle selecting a beat or Shift+Clicking / Range-Selecting a section on the Staff or Tab
  const handleSelectOrRangeBeat = (beatIdx: number, isRangeAction = false) => {
    const clampedB = Math.max(0, Math.min(beatIdx, Math.max(0, totalBeatsCount - 1)));
    if (isRangeAction || rangeSelectMode) {
      if (rangeAnchorBeatIdx === null) {
        setRangeAnchorBeatIdx(clampedB);
        setSelectedBeatRange({ startBeatIdx: clampedB, endBeatIdx: clampedB });
      } else {
        const start = Math.min(rangeAnchorBeatIdx, clampedB);
        const end = Math.max(rangeAnchorBeatIdx, clampedB);
        setSelectedBeatRange({ startBeatIdx: start, endBeatIdx: end });
        setRangeAnchorBeatIdx(null);
      }
    }
    const stepIdx = engravedConversion.beatToStepIdx[clampedB];
    if (stepIdx !== undefined) {
      onStepClick(stepIdx);
    }
  };

  // Read available Chart Writer rows & measures for the Target Selector dropdown
  const chartDestinationOptions = React.useMemo(() => {
    const opts: { value: string; label: string }[] = [
      { value: 'auto', label: 'Target: Active / First Chart Measure (+ Row)' }
    ];
    try {
      const raw = localStorage.getItem('pedalgogue_nns_chart_v2');
      const parsed = raw ? JSON.parse(raw) : DEFAULT_CHART;
      if (parsed && Array.isArray(parsed.rows)) {
        let globalMeasNum = 1;
        parsed.rows.forEach((r: any, rIdx: number) => {
          opts.push({
            value: `row:${rIdx}`,
            label: `Row ${rIdx + 1}${r.sectionBadge ? ` [${r.sectionBadge}]` : ''} — Full Row Staff`
          });
          (r.measures || []).forEach((m: any, mIdx: number) => {
            const chordStr = (m.chords || [])
              .map((c: any) => `${c.degree}${c.quality || ''}`)
              .join(' ');
            opts.push({
              value: `meas:${rIdx}:${mIdx}`,
              label: `Measure ${globalMeasNum} (Row ${rIdx + 1}, Bar ${mIdx + 1}: ${chordStr || '1'})`
            });
            globalMeasNum++;
          });
        });
      }
    } catch (e) {}
    return opts;
  }, [tabState.steps.length]);

  const handleStampSelectionToChart = () => {
    if (!onSendToChart) return;
    let stepsToStamp = tabState.steps;
    let defaultLabel = tabState.title || 'Stamped Tab Lick';

    if (clampedBeatRange) {
      const startStep = engravedConversion.beatToStepIdx[clampedBeatRange.startBeatIdx] ?? 0;
      const endStep =
        engravedConversion.beatToStepIdx[clampedBeatRange.endBeatIdx] ??
        tabState.steps.length - 1;
      stepsToStamp = tabState.steps.slice(startStep, endStep + 1);
      defaultLabel = `Beats ${clampedBeatRange.startBeatIdx + 1}–${
        clampedBeatRange.endBeatIdx + 1
      } Lick`;
    }

    onSendToChart({
      steps: JSON.parse(JSON.stringify(stepsToStamp)),
      label: customStampLabel.trim() || defaultLabel,
      targetSpec: chartTargetSpec,
      keySignature: tabKeyRoot,
      layerMode: stampLayerMode
    });
  };

  // Nudge or re-bar pickup (anacrusis) beats and meter on the active score
  const handleAdjustMidiPickupOrMeter = (nextPickupBeats: number, nextTimeSig: string = tabState.timeSig || '4/4') => {
    const cap = getBeatsPerMeasure(nextTimeSig);
    const normalizedPickup = ((nextPickupBeats % cap) + cap) % cap;
    const roundedPickup = Math.round(normalizedPickup * 4) / 4;
    pushSnapshot();
    setMidiPickupBeats(roundedPickup);
    const rebarred = rebarTabStepsWithPickup(
      tabState.steps,
      nextTimeSig,
      roundedPickup,
      stickyDuration
    );
    onTabStateChange({
      ...tabState,
      timeSig: nextTimeSig,
      autoBar: true,
      steps: rebarred,
      cursorIdx: Math.min(tabState.cursorIdx, Math.max(0, rebarred.length - 1))
    });
    setMidiStatusMsg(
      roundedPickup > 0
        ? `Re-anchored barlines: Measure 0 Pickup = ${roundedPickup} beat(s) in ${nextTimeSig}.`
        : `Re-anchored barlines: Measure 1 Beat 1 starts at Step 1 (${nextTimeSig}).`
    );
  };

  const handleSetCursorBeatAsMeasure1Downbeat = () => {
    let beatsBeforeCursor = 0;
    for (let i = 0; i < tabState.cursorIdx && i < tabState.steps.length; i++) {
      const st = tabState.steps[i];
      if (st.type === 'bar') continue;
      beatsBeforeCursor += getStepBeatValue(st, stickyDuration);
    }
    handleAdjustMidiPickupOrMeter(beatsBeforeCursor, tabState.timeSig || '4/4');
  };

  // Apply MIDI Transcription from binary Uint8Array
  const applyMidiBytesToTab = (
    bytes: Uint8Array,
    fileName: string,
    trackChoice: number | 'all' = 'all',
    transposeSemis = 0
  ) => {
    try {
      const res = transcribeMidiToPedalSteelTab(bytes, psg, {
        fileName,
        trackIdx: trackChoice,
        transposeSemitones: transposeSemis,
        autoFitRange: true,
        autoBar: tabState.autoBar
      });
      pushSnapshot();
      setLoadedMidiBytes(bytes);
      setLoadedMidiFileName(fileName);
      setLoadedMidiTracks(res.tracks);
      setSelectedMidiTrack(trackChoice);
      setMidiTranspose(transposeSemis);
      setMidiPickupBeats(res.pickupBeats || 0);
      setMidiAutoDetectedPickup(res.pickupBeats || 0);
      setSelectedBeatRange(null);
      setShowMidiSamplesDrawer(true);
      setShowFigureDrawer(false);

      const normalizedKey = normalizeKeySignatureRoot(res.keySignature || tabKeyRoot);
      const spec = getKeySignatureSpec(normalizedKey);
      setPreferFlats(spec.preferFlats);

      onTabStateChange({
        ...tabState,
        title: res.title || tabState.title,
        bpm: res.bpm || tabState.bpm,
        timeSig: res.timeSig || tabState.timeSig,
        keySignature: normalizedKey,
        rhythmEnabled: true,
        steps: res.steps,
        cursorIdx: 0
      });

      const pickupSummary =
        res.pickupBeats && res.pickupBeats > 0
          ? ` · Pickup: ${res.pickupBeats}b`
          : '';
      setMidiStatusMsg(
        `Parsed "${res.title}" (${res.totalNotesParsed} MIDI notes → ${
          res.steps.filter(s => s.type !== 'bar').length
        } beats across ${res.totalMeasures} measures${pickupSummary} · ${
          res.prunedBeatsCount
        } wide grips priority-pruned · ${res.bpm} BPM · ${res.timeSig} · Key of ${normalizedKey})`
      );
    } catch (err: any) {
      setMidiStatusMsg(`MIDI Parse Error: ${err?.message || 'Unsupported MIDI file format'}`);
    }
  };

  const handleMidiFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const buf = ev.target?.result;
      if (buf instanceof ArrayBuffer) {
        applyMidiBytesToTab(new Uint8Array(buf), file.name, 'all', 0);
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const handleLoadSampleMidiPreset = (presetId: SampleMidiPresetId) => {
    const sample = buildSampleMidiBytes(presetId);
    applyMidiBytesToTab(sample.bytes, sample.fileName, 'all', 0);
  };

  // Bi-directional Staff-to-Tab input handler
  const handleToggleStaffPitchOnBeat = (
    beatIdx: number,
    midi: number,
    existingNote?: EngravedStaffNote
  ) => {
    pushSnapshot();
    const nextSteps = [...tabState.steps];

    let stepIdx = engravedConversion.beatToStepIdx[beatIdx];
    if (stepIdx === undefined) {
      const missingBeats = beatIdx - engravedConversion.beatToStepIdx.length + 1;
      for (let i = 0; i < missingBeats; i++) {
        nextSteps.push({
          type: 'note',
          duration: stickyDuration,
          dotted: Boolean(tabState.dotted),
          triplet: Boolean(tabState.triplet),
          chordLabel: '',
          notes: {}
        });
      }
      stepIdx = nextSteps.length - 1;
    }

    const targetStep = nextSteps[stepIdx];
    if (!targetStep) return;

    const currentNotes = { ...(targetStep.notes || {}) };
    const wasEmptyStep =
      targetStep.type === 'rest' || Object.keys(currentNotes).length === 0;

    if (existingNote) {
      delete currentNotes[existingNote.stringIdx];
      nextSteps[stepIdx] = {
        ...targetStep,
        type: 'note',
        notes: currentNotes
      };
      commitSteps(nextSteps, stepIdx, undefined, { duration: stickyDuration });
      return;
    }

    const matchingExistingKey = Object.keys(currentNotes).find(sKey => {
      const sNum = parseInt(sKey, 10);
      const n = currentNotes[sNum];
      return n && getTabNoteSoundingMidi(psg, sNum, n.fret, n.mechs) === midi;
    });
    if (matchingExistingKey !== undefined) {
      delete currentNotes[parseInt(matchingExistingKey, 10)];
      nextSteps[stepIdx] = {
        ...targetStep,
        type: 'note',
        notes: currentNotes
      };
      commitSteps(nextSteps, stepIdx, undefined, { duration: stickyDuration });
      return;
    }

    const artToUse =
      tabState.clickArt === 'tie' ? 'tie' : (tabState.clickArt as any) || 'pluck';
    const isTie = tabState.clickArt === 'tie';

    const existingEntries = Object.entries(currentNotes);
    let playedStringIdx: number | undefined;
    let playedFret: number | undefined;
    let playedOpenMidi: number | undefined;

    if (existingEntries.length === 0) {
      const solution = findOptimalPedalSteelTabForPitch(
        midi,
        psg,
        null,
        new Set()
      );
      if (!solution) return;

      playedStringIdx = solution.stringIdx;
      playedFret = solution.fret;
      playedOpenMidi = solution.openNoteMidi;

      currentNotes[solution.stringIdx] = {
        fret: solution.fret,
        mechs: solution.mechs,
        midi: solution.midi,
        art: artToUse,
        tie: isTie
      };
    } else {
      const existingMidis = existingEntries.map(([sKey, n]) =>
        getTabNoteSoundingMidi(psg, parseInt(sKey, 10), n.fret, n.mechs)
      );
      const avgFret = Math.round(
        existingEntries.reduce((acc, [, n]) => acc + (n.fret || 0), 0) /
          existingEntries.length
      );
      const allTargetMidis = Array.from(new Set([...existingMidis, midi]));
      const unifiedAssignment = solveOptimalPedalSteelBeatVoicing(
        allTargetMidis,
        psg,
        avgFret
      );

      if (Object.keys(unifiedAssignment).length > 0) {
        const rebuiltNotes: Record<number, any> = {};
        Object.entries(unifiedAssignment).forEach(([sKey, assigned]) => {
          const sNum = parseInt(sKey, 10);
          const prevOnStr = currentNotes[sNum];
          rebuiltNotes[sNum] = {
            fret: assigned.fret,
            mechs: assigned.mechs,
            midi: assigned.midi,
            art: prevOnStr?.art || artToUse,
            tie: prevOnStr?.tie !== undefined ? prevOnStr.tie : isTie
          };
          if (assigned.midi === midi) {
            playedStringIdx = sNum;
            playedFret = assigned.fret;
            playedOpenMidi = assigned.openNoteMidi;
          }
        });
        Object.keys(currentNotes).forEach(k => delete currentNotes[parseInt(k, 10)]);
        Object.assign(currentNotes, rebuiltNotes);
      } else {
        const occupiedStrings = new Set<number>(
          existingEntries.map(([s]) => parseInt(s, 10))
        );
        const solution = findOptimalPedalSteelTabForPitch(
          midi,
          psg,
          avgFret,
          occupiedStrings
        );
        if (!solution) return;
        playedStringIdx = solution.stringIdx;
        playedFret = solution.fret;
        playedOpenMidi = solution.openNoteMidi;
        currentNotes[solution.stringIdx] = {
          fret: solution.fret,
          mechs: solution.mechs,
          midi: solution.midi,
          art: artToUse,
          tie: isTie
        };
      }
    }

    soundEngine.init();
    soundEngine.playNote(new Note(midi), {
      startNote: playedOpenMidi !== undefined ? new Note(playedOpenMidi) : undefined,
      stringIdx: playedStringIdx,
      fret: playedFret,
      duration: 0.55
    });

    nextSteps[stepIdx] = {
      ...targetStep,
      type: 'note',
      duration: wasEmptyStep ? stickyDuration : targetStep.duration || stickyDuration,
      dotted: wasEmptyStep ? Boolean(tabState.dotted) : Boolean(targetStep.dotted),
      triplet: wasEmptyStep ? Boolean(tabState.triplet) : Boolean(targetStep.triplet),
      notes: currentNotes
    };

    if (tabState.inputMode === 'auto') {
      if (stepIdx === nextSteps.length - 1) {
        nextSteps.push({
          type: 'note',
          duration: stickyDuration,
          dotted: Boolean(tabState.dotted),
          triplet: Boolean(tabState.triplet),
          chordLabel: '',
          notes: {}
        });
        commitSteps(nextSteps, stepIdx + 1, undefined, { duration: stickyDuration });
      } else {
        let nextCursor = stepIdx + 1;
        while (nextCursor < nextSteps.length && nextSteps[nextCursor].type === 'bar') {
          nextCursor++;
        }
        commitSteps(nextSteps, Math.min(nextCursor, nextSteps.length - 1), undefined, {
          duration: stickyDuration
        });
      }
    } else {
      commitSteps(nextSteps, stepIdx, undefined, { duration: stickyDuration });
    }
  };

  // Cycle alternative playable (String, Fret, Pedal/Lever) positions for an existing voice on the active beat
  const handleCycleVoicePosition = (stringIdx: number) => {
    if (!activeStep || activeStep.type !== 'note' || !activeStep.notes?.[stringIdx]) return;
    const nInfo = activeStep.notes[stringIdx];
    const targetMidi = getTabNoteSoundingMidi(psg, stringIdx, nInfo.fret, nInfo.mechs);
    const otherOccupied = new Set<number>(
      Object.keys(activeStep.notes)
        .map(Number)
        .filter(s => s !== stringIdx)
    );
    const candidates = findAllPedalSteelTabCandidatesForPitch(
      targetMidi,
      psg,
      null,
      otherOccupied
    ).filter(c => !otherOccupied.has(c.stringIdx));

    if (candidates.length <= 1) return;

    const curMechsStr = (nInfo.mechs || []).join('+');
    const curIdx = candidates.findIndex(
      c =>
        c.stringIdx === stringIdx &&
        c.fret === nInfo.fret &&
        c.mechs.join('+') === curMechsStr
    );
    const nextCand = candidates[(curIdx + 1) % candidates.length];

    pushSnapshot();
    const nextSteps = [...tabState.steps];
    const nextNotes = { ...(activeStep.notes || {}) };
    delete nextNotes[stringIdx];
    nextNotes[nextCand.stringIdx] = {
      ...nInfo,
      fret: nextCand.fret,
      mechs: nextCand.mechs,
      midi: nextCand.midi
    };
    nextSteps[tabState.cursorIdx] = {
      ...activeStep,
      notes: nextNotes
    };

    soundEngine.init();
    soundEngine.playNote(new Note(nextCand.midi), {
      startNote: new Note(nextCand.openNoteMidi),
      stringIdx: nextCand.stringIdx,
      fret: nextCand.fret,
      duration: 0.55
    });

    onTabStateChange({ ...tabState, steps: nextSteps });
  };

  /**
   * Inserts or sets an engraved rest of duration `dur` at the active cursor position.
   * If the current beat is an empty note step or already a rest, converts it in-place so
   * the rest immediately appears on the current beat column of the staff.
   */
  const handleInsertRestDuration = (dur: 'w' | 'h' | 'q' | '8' | '16') => {
    pushSnapshot();
    const nextSteps = [...tabState.steps];
    const curr = nextSteps[tabState.cursorIdx];
    const isCurrEmptyNote =
      curr && curr.type === 'note' && Object.keys(curr.notes || {}).length === 0;

    if (curr && (curr.type === 'rest' || isCurrEmptyNote)) {
      nextSteps[tabState.cursorIdx] = {
        type: 'rest',
        duration: dur,
        dotted: Boolean(tabState.dotted),
        triplet: Boolean(tabState.triplet),
        chordLabel: curr.chordLabel || ''
      };
      if (tabState.inputMode === 'auto') {
        nextSteps.splice(tabState.cursorIdx + 1, 0, {
          type: 'note',
          duration: dur,
          dotted: Boolean(tabState.dotted),
          triplet: Boolean(tabState.triplet),
          notes: {}
        });
        commitSteps(nextSteps, tabState.cursorIdx + 1, undefined, { duration: dur });
      } else {
        commitSteps(nextSteps, tabState.cursorIdx, undefined, { duration: dur });
      }
    } else {
      nextSteps.splice(tabState.cursorIdx + 1, 0, {
        type: 'rest',
        duration: dur,
        dotted: Boolean(tabState.dotted),
        triplet: Boolean(tabState.triplet)
      });
      commitSteps(nextSteps, tabState.cursorIdx + 1, undefined, { duration: dur });
    }
  };

  // Stamp a multi-beat Engraved Rhythmic Figure Pattern into the Tab Score at the active cursor
  const handleStampRhythmFigureToTab = (fig: RhythmFigureStamp) => {
    pushSnapshot();
    const templateNotes = activeStep?.notes ? JSON.parse(JSON.stringify(activeStep.notes)) : {};
    const templateLabel = activeStep?.chordLabel || '';
    const patternSteps: TabStep[] = [];

    fig.events.forEach((ev, idx) => {
      if (ev.kind === 'rest' || (ev as any).rest || (ev as any).isRest) {
        patternSteps.push({
          type: 'rest',
          duration: ev.duration,
          dotted: Boolean(ev.dotted),
          triplet: Boolean(ev.triplet)
        });
      } else {
        const prevTied =
          idx > 0 &&
          Boolean(fig.events[idx - 1]?.tieNext || (fig.events[idx - 1] as any)?.tieToNext);
        const stepNotes: Record<number, any> = {};
        Object.entries(templateNotes).forEach(([k, v]: [string, any]) => {
          stepNotes[parseInt(k, 10)] = prevTied ? { ...v, tie: true, art: 'tie' } : { ...v };
        });
        patternSteps.push({
          type: 'note',
          duration: ev.duration,
          dotted: Boolean(ev.dotted),
          triplet: Boolean(ev.triplet),
          chordLabel: idx === 0 ? templateLabel : '',
          notes: stepNotes
        });
      }
    });

    const nextSteps = [...tabState.steps];
    nextSteps.splice(tabState.cursorIdx, 1, ...patternSteps);
    commitSteps(
      nextSteps,
      Math.min(nextSteps.length - 1, tabState.cursorIdx + patternSteps.length - 1),
      tabState.autoBar
    );
  };

  const handleInCellSetFret = (stepIdx: number, stringIdx: number, fretNum: number) => {
    const clampedFret = Math.max(0, Math.min(24, fretNum));
    pushSnapshot();
    const nextSteps = [...tabState.steps];
    const targetStep = nextSteps[stepIdx];
    if (!targetStep || targetStep.type === 'bar') return;

    const existingNotes = targetStep.notes ? { ...targetStep.notes } : {};
    const prevEntry = existingNotes[stringIdx];
    const activeMechsOnString = Object.keys(psg.actuated || {}).filter(
      m => psg.actuated[m] && psg.pedals?.[m]?.[stringIdx]
    );
    const existingMechs: string[] =
      prevEntry && Array.isArray(prevEntry.mechs)
        ? [...prevEntry.mechs]
        : activeMechsOnString;

    const soundingMidi = getTabNoteSoundingMidi(psg, stringIdx, clampedFret, existingMechs);
    const artToUse =
      prevEntry?.art ||
      (tabState.clickArt === 'tie' ? 'tie' : (tabState.clickArt as any) || 'pluck');
    const isTie = prevEntry?.tie !== undefined ? Boolean(prevEntry.tie) : tabState.clickArt === 'tie';

    existingNotes[stringIdx] = {
      ...(typeof prevEntry === 'object' ? prevEntry : {}),
      fret: clampedFret,
      mechs: existingMechs,
      midi: soundingMidi,
      art: artToUse,
      tie: isTie
    };

    nextSteps[stepIdx] = {
      ...targetStep,
      type: 'note',
      duration: targetStep.duration || stickyDuration,
      notes: existingNotes
    };

    soundEngine.init();
    soundEngine.playNote(new Note(soundingMidi), {
      stringIdx,
      fret: clampedFret,
      duration: 0.45
    });

    onTabStateChange({
      ...tabState,
      steps: nextSteps,
      cursorIdx: stepIdx
    });
  };

  const handleInCellClearNote = (stepIdx: number, stringIdx: number) => {
    const targetStep = tabState.steps[stepIdx];
    if (!targetStep || targetStep.type !== 'note' || !targetStep.notes || targetStep.notes[stringIdx] === undefined) {
      return false;
    }
    pushSnapshot();
    const nextSteps = [...tabState.steps];
    const nextNotes = { ...targetStep.notes };
    delete nextNotes[stringIdx];
    nextSteps[stepIdx] = {
      ...targetStep,
      notes: nextNotes
    };
    onTabStateChange({
      ...tabState,
      steps: nextSteps,
      cursorIdx: stepIdx
    });
    return true;
  };

  const handleInCellCyclePull = (stepIdx: number, stringIdx: number, filterPrefix?: string) => {
    const targetStep = tabState.steps[stepIdx];
    if (!targetStep || targetStep.type !== 'note' || !targetStep.notes || targetStep.notes[stringIdx] === undefined) {
      return false;
    }
    const availableMechs = Object.keys(psg.pedals || {}).filter(
      mId => typeof psg.pedals[mId]?.[stringIdx] === 'number' && psg.pedals[mId][stringIdx] !== 0
    );
    if (availableMechs.length === 0) return false;

    const matchingMechs = filterPrefix
      ? availableMechs.filter(mId => mId.toUpperCase().startsWith(filterPrefix.toUpperCase()))
      : availableMechs;
    const pool = matchingMechs.length > 0 ? matchingMechs : availableMechs;

    pushSnapshot();
    const rawEntry = targetStep.notes[stringIdx];
    const fret = typeof rawEntry === 'object' ? rawEntry.fret : Number(rawEntry) || 0;
    const currentMechs: string[] =
      typeof rawEntry === 'object' && Array.isArray(rawEntry.mechs) ? [...rawEntry.mechs] : [];

    let nextMechs: string[] = [];
    if (pool.length === 1) {
      const targetId = pool[0];
      nextMechs = currentMechs.includes(targetId)
        ? currentMechs.filter(id => id !== targetId)
        : [...currentMechs, targetId];
    } else {
      const activeIdx = pool.findIndex(mId => currentMechs.includes(mId));
      const withoutPool = currentMechs.filter(id => !pool.includes(id));
      if (activeIdx === -1) {
        nextMechs = [...withoutPool, pool[0]];
      } else if (activeIdx + 1 < pool.length) {
        nextMechs = [...withoutPool, pool[activeIdx + 1]];
      } else {
        nextMechs = withoutPool;
      }
    }

    const soundingMidi = getTabNoteSoundingMidi(psg, stringIdx, fret, nextMechs);
    const nextSteps = [...tabState.steps];
    nextSteps[stepIdx] = {
      ...targetStep,
      notes: {
        ...targetStep.notes,
        [stringIdx]: {
          ...(typeof rawEntry === 'object' ? rawEntry : { fret }),
          fret,
          mechs: nextMechs,
          midi: soundingMidi
        }
      }
    };

    soundEngine.init();
    soundEngine.playNote(new Note(soundingMidi), {
      stringIdx,
      fret,
      duration: 0.45
    });

    onTabStateChange({
      ...tabState,
      steps: nextSteps,
      cursorIdx: stepIdx
    });
    return true;
  };

  const handleInCellToggleArticulation = (
    stepIdx: number,
    stringIdx: number,
    field: 'slide' | 'bend' | 'release' | 'tie'
  ) => {
    const targetStep = tabState.steps[stepIdx];
    if (!targetStep || targetStep.type !== 'note' || !targetStep.notes || targetStep.notes[stringIdx] === undefined) {
      return false;
    }
    pushSnapshot();
    const rawEntry = targetStep.notes[stringIdx];
    const fret = typeof rawEntry === 'object' ? rawEntry.fret : Number(rawEntry) || 0;
    const prevObj = typeof rawEntry === 'object' ? rawEntry : { fret, mechs: [] };
    const curArt = prevObj.tie ? 'tie' : prevObj.art || 'pluck';
    const nextArt = curArt === field ? 'pluck' : field;

    const nextSteps = [...tabState.steps];
    nextSteps[stepIdx] = {
      ...targetStep,
      notes: {
        ...targetStep.notes,
        [stringIdx]: {
          ...prevObj,
          fret,
          art: nextArt,
          tie: nextArt === 'tie'
        }
      }
    };
    onTabStateChange({
      ...tabState,
      steps: nextSteps,
      cursorIdx: stepIdx
    });
    return true;
  };

  React.useEffect(() => {
    actionRegistry.current.tabWriter = {
      setCellFret: (stepIdx: number, stringIdx: number, fret: number) => {
        handleInCellSetFret(stepIdx, stringIdx, fret);
      },
      playBeat: (stepIdx: number) => {
        onStepClick(stepIdx);
      },
      playFromBeat: (stepIdx: number) => {
        onStepClick(stepIdx);
        if (!isPlaying) onTogglePlay();
      },
      setCellArticulation: (stepIdx: number, stringIdx: number, artLabel: string) => {
        const targetStep = tabState.steps[stepIdx];
        if (!targetStep || targetStep.type !== 'note') return;
        const existing = targetStep.notes?.[stringIdx];
        if (!existing) {
          handleInCellSetFret(stepIdx, stringIdx, highlightedFret);
        }
        if (artLabel.includes('Slide') || artLabel.includes('/')) {
          handleInCellToggleArticulation(stepIdx, stringIdx, 'slide');
        } else if (artLabel.includes('Bend') || artLabel.includes('⤻')) {
          handleInCellToggleArticulation(stepIdx, stringIdx, 'bend');
        } else if (artLabel.includes('Rel') || artLabel.includes('⤺')) {
          handleInCellToggleArticulation(stepIdx, stringIdx, 'release');
        } else if (artLabel.includes('Tie') || artLabel.includes('⁀')) {
          handleInCellToggleArticulation(stepIdx, stringIdx, 'tie');
        } else {
          // Pluck (clear articulation)
          const st = tabState.steps[stepIdx];
          const cur = st?.notes?.[stringIdx];
          if (st && cur) {
            pushSnapshot();
            const nextSteps = [...tabState.steps];
            nextSteps[stepIdx] = {
              ...st,
              notes: {
                ...st.notes,
                [stringIdx]: { ...cur, art: 'pluck', tie: false }
              }
            };
            onTabStateChange({ ...tabState, steps: nextSteps, cursorIdx: stepIdx });
          }
        }
      },
      setCellPull: (stepIdx: number, stringIdx: number, pullLabel: string) => {
        const targetStep = tabState.steps[stepIdx];
        if (!targetStep || targetStep.type !== 'note') return;
        const rawEntry = targetStep.notes?.[stringIdx];
        const fret = rawEntry ? rawEntry.fret : highlightedFret;
        pushSnapshot();
        let nextMechs: string[] = [];
        if (pullLabel !== 'Open') {
          const cleanMech = pullLabel.split(' ')[0].trim();
          const curMechs = Array.isArray(rawEntry?.mechs) ? rawEntry.mechs : [];
          nextMechs = curMechs.includes(cleanMech)
            ? curMechs.filter((m: string) => m !== cleanMech)
            : [...curMechs, cleanMech];
        }
        const soundingMidi = getTabNoteSoundingMidi(psg, stringIdx, fret, nextMechs);
        const nextSteps = [...tabState.steps];
        nextSteps[stepIdx] = {
          ...targetStep,
          notes: {
            ...(targetStep.notes || {}),
            [stringIdx]: {
              ...(rawEntry || { fret, art: 'pluck', tie: false }),
              fret,
              mechs: nextMechs,
              midi: soundingMidi
            }
          }
        };
        soundEngine.init();
        soundEngine.playNote(new Note(soundingMidi), { stringIdx, fret, duration: 0.45 });
        onTabStateChange({ ...tabState, steps: nextSteps, cursorIdx: stepIdx });
      },
      morphBeat: (stepIdx: number) => {
        onStepClick(stepIdx);
        setTimeout(() => handleMorphPedals(), 10);
      },
      stampFretboardGripToBeat: (stepIdx: number) => {
        pushSnapshot();
        const activeMechs = Object.keys(psg.actuated || {}).filter(m => psg.actuated[m]);
        const notesAtFret = psg.getNotesAt(highlightedFret);
        const nextNotes: Record<number, any> = {};
        [3, 4, 5, 7].forEach(sIdx => {
          if (sIdx < psg.notes.length && notesAtFret[sIdx]?.note) {
            const strMechs = activeMechs.filter(m => psg.pedals[m]?.[sIdx]);
            nextNotes[sIdx] = {
              fret: highlightedFret,
              mechs: strMechs,
              art: 'pluck',
              tie: false,
              midi: notesAtFret[sIdx].note.num
            };
          }
        });
        const nextSteps = [...tabState.steps];
        const curStep = nextSteps[stepIdx] || { type: 'note', duration: stickyDuration, notes: {} };
        nextSteps[stepIdx] = {
          ...curStep,
          type: 'note',
          notes: nextNotes
        };
        onTabStateChange({ ...tabState, steps: nextSteps, cursorIdx: stepIdx });
      },
      setBeatDuration: (stepIdx: number, durLabel: string) => {
        pushSnapshot();
        const nextSteps = [...tabState.steps];
        const cur = nextSteps[stepIdx];
        if (!cur) return;
        if (durLabel.includes('Dot') || durLabel.includes('•')) {
          nextSteps[stepIdx] = { ...cur, dotted: !cur.dotted };
        } else if (durLabel.includes('Trip') || durLabel.includes('3')) {
          nextSteps[stepIdx] = { ...cur, triplet: !cur.triplet };
        } else {
          const mapDur: Record<string, 'w' | 'h' | 'q' | '8' | '16'> = {
            '1/1': 'w',
            '1/2': 'h',
            '1/4': 'q',
            '1/8': '8',
            '1/16': '16'
          };
          const code = mapDur[durLabel.trim()] || 'q';
          nextSteps[stepIdx] = { ...cur, duration: code };
        }
        onTabStateChange({ ...tabState, steps: nextSteps, cursorIdx: stepIdx });
      },
      insertBeatBefore: (stepIdx: number) => {
        pushSnapshot();
        const nextSteps = [...tabState.steps];
        nextSteps.splice(stepIdx, 0, {
          type: 'note',
          duration: stickyDuration,
          notes: {}
        });
        onTabStateChange({ ...tabState, steps: nextSteps, cursorIdx: stepIdx });
      },
      duplicateBeat: (stepIdx: number) => {
        pushSnapshot();
        const nextSteps = [...tabState.steps];
        const source = nextSteps[stepIdx];
        if (!source) return;
        nextSteps.splice(stepIdx + 1, 0, JSON.parse(JSON.stringify(source)));
        onTabStateChange({ ...tabState, steps: nextSteps, cursorIdx: stepIdx + 1 });
      },
      clearCell: (stepIdx: number, stringIdx: number) => {
        handleInCellClearNote(stepIdx, stringIdx);
      },
      clearBeatNotes: (stepIdx: number) => {
        pushSnapshot();
        const nextSteps = [...tabState.steps];
        const cur = nextSteps[stepIdx];
        if (!cur) return;
        nextSteps[stepIdx] = { ...cur, notes: {} };
        onTabStateChange({ ...tabState, steps: nextSteps, cursorIdx: stepIdx });
      },
      nudgeMidiBar1: (deltaBeats: number) => {
        handleAdjustMidiPickupOrMeter(midiPickupBeats + deltaBeats);
      },
      setBeatAsBar1Downbeat: (stepIdx: number) => {
        onStepClick(stepIdx);
        setTimeout(() => handleSetCursorBeatAsMeasure1Downbeat(), 10);
      },
      insertEmptyMeasureBefore: (measureIdx: number) => {
        pushSnapshot();
        const nextSteps = [...tabState.steps];
        let barCount = 0;
        let insertAt = 0;
        for (let i = 0; i < nextSteps.length; i++) {
          if (barCount === measureIdx) {
            insertAt = i;
            break;
          }
          if (nextSteps[i].type === 'bar') barCount++;
        }
        const emptyMeasureSteps: TabStep[] = [
          { type: 'note', duration: 'q', notes: {} },
          { type: 'note', duration: 'q', notes: {} },
          { type: 'note', duration: 'q', notes: {} },
          { type: 'note', duration: 'q', notes: {} },
          { type: 'bar' }
        ];
        nextSteps.splice(insertAt, 0, ...emptyMeasureSteps);
        onTabStateChange({ ...tabState, steps: nextSteps, cursorIdx: insertAt });
      },
      duplicateMeasure: (measureIdx: number) => {
        pushSnapshot();
        const nextSteps = [...tabState.steps];
        let barCount = 0;
        let startIdx = 0;
        let endIdx = nextSteps.length;
        for (let i = 0; i < nextSteps.length; i++) {
          if (nextSteps[i].type === 'bar') {
            if (barCount === measureIdx) {
              endIdx = i + 1;
              break;
            }
            barCount++;
            if (barCount === measureIdx) {
              startIdx = i + 1;
            }
          }
        }
        const slice = JSON.parse(JSON.stringify(nextSteps.slice(startIdx, endIdx)));
        nextSteps.splice(endIdx, 0, ...slice);
        onTabStateChange({ ...tabState, steps: nextSteps });
      },
      deleteMeasure: (measureIdx: number) => {
        if (tabState.steps.length <= 2) return;
        pushSnapshot();
        const nextSteps = [...tabState.steps];
        let barCount = 0;
        let startIdx = 0;
        let endIdx = nextSteps.length;
        for (let i = 0; i < nextSteps.length; i++) {
          if (nextSteps[i].type === 'bar') {
            if (barCount === measureIdx) {
              endIdx = i + 1;
              break;
            }
            barCount++;
            if (barCount === measureIdx) {
              startIdx = i + 1;
            }
          }
        }
        nextSteps.splice(startIdx, Math.max(1, endIdx - startIdx));
        onTabStateChange({
          ...tabState,
          steps: nextSteps.length > 0 ? nextSteps : [{ type: 'note', duration: 'q', notes: {} }],
          cursorIdx: 0
        });
      },
      stampMeasureToChart: () => {
        handleStampSelectionToChart();
      },
      pluckStaffNote: (stepIdx: number, stringIdx: number, midi: number) => {
        soundEngine.init();
        soundEngine.playNote(new Note(midi || 60), { stringIdx, duration: 0.7 });
      },
      setStaffNoteVoiceOrSpelling: (stepIdx: number, stringIdx: number, pillLabel: string) => {
        if (pillLabel.includes('♭')) {
          setPreferFlats(true);
          Note.setGlobalPreferFlats(true);
        } else if (pillLabel.includes('♯')) {
          setPreferFlats(false);
          Note.setGlobalPreferFlats(false);
        } else if (pillLabel.startsWith('V')) {
          const vIdx = Math.max(0, (parseInt(pillLabel.replace(/\D+/g, ''), 10) || 1) - 1);
          const st = tabState.steps[stepIdx];
          const cur = st?.notes?.[stringIdx];
          if (st && cur) {
            pushSnapshot();
            const nextSteps = [...tabState.steps];
            nextSteps[stepIdx] = {
              ...st,
              notes: {
                ...st.notes,
                [stringIdx]: { ...cur, voiceIndex: vIdx }
              }
            };
            onTabStateChange({ ...tabState, steps: nextSteps, cursorIdx: stepIdx });
          }
        }
      },
      cycleStaffNotePosition: (stepIdx: number, stringIdx: number) => {
        onStepClick(stepIdx);
        setTimeout(() => handleCycleVoicePosition(stringIdx), 10);
      },
      transposeStaffNoteOctave: (stepIdx: number, stringIdx: number, deltaSemitones: number) => {
        const st = tabState.steps[stepIdx];
        const cur = st?.notes?.[stringIdx];
        if (!st || !cur) return;
        const nextFret = Math.max(0, Math.min(24, (cur.fret ?? 0) + deltaSemitones));
        handleInCellSetFret(stepIdx, stringIdx, nextFret);
      },
      deleteStaffNote: (stepIdx: number, stringIdx: number) => {
        handleInCellClearNote(stepIdx, stringIdx);
      }
    };
  });

  React.useEffect(
    () => () => {
      actionRegistry.current.tabWriter = undefined;
    },
    [actionRegistry]
  );

  // Intuitive Tab Writer Keyboard Shortcuts + Direct In-Cell Tablature Entry
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInputFocused =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isInputFocused) return;

      if (e.key === 'Escape') {
        if (openCellMicroPad || focusedTabCell || showFigureDrawer || showMidiSamplesDrawer || showExportMenu) {
          e.preventDefault();
          setOpenCellMicroPad(null);
          setFocusedTabCell(null);
          setShowFigureDrawer(false);
          setShowMidiSamplesDrawer(false);
          setShowExportMenu(false);
          return;
        }
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      if (e.key === ' ' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        onTogglePlay();
        return;
      }

      const findAdjacentPlayableStep = (fromIdx: number, dir: -1 | 1): number => {
        let candidate = fromIdx + dir;
        while (
          candidate >= 0 &&
          candidate < tabState.steps.length &&
          tabState.steps[candidate]?.type === 'bar'
        ) {
          candidate += dir;
        }
        if (candidate >= 0 && candidate < tabState.steps.length) {
          return candidate;
        }
        return fromIdx;
      };

      const scrollStepIntoUnifiedView = (targetStepIdx: number) => {
        const container = tabScrollRef.current;
        if (!container) return;
        const approxX = 146 + targetStepIdx * 58;
        const viewW = container.clientWidth;
        if (viewW > 0) {
          if (approxX < container.scrollLeft + 160 || approxX > container.scrollLeft + viewW - 140) {
            container.scrollTo({
              left: Math.max(0, approxX - viewW * 0.35),
              behavior: 'smooth'
            });
          }
        }
      };

      if (e.key === 'ArrowUp' && focusedTabCell) {
        e.preventDefault();
        const nextStr = Math.max(0, focusedTabCell.stringIdx - 1);
        setFocusedTabCell({ stepIdx: focusedTabCell.stepIdx, stringIdx: nextStr });
        return;
      }
      if (e.key === 'ArrowDown' && focusedTabCell) {
        e.preventDefault();
        const nextStr = Math.min(numStrings - 1, focusedTabCell.stringIdx + 1);
        setFocusedTabCell({ stepIdx: focusedTabCell.stepIdx, stringIdx: nextStr });
        return;
      }
      if (e.key === 'Enter' && focusedTabCell) {
        e.preventDefault();
        if (focusedTabCell.stringIdx + 1 < numStrings) {
          setFocusedTabCell({
            stepIdx: focusedTabCell.stepIdx,
            stringIdx: focusedTabCell.stringIdx + 1
          });
        } else {
          const nextStep = findAdjacentPlayableStep(focusedTabCell.stepIdx, 1);
          onStepClick(nextStep);
          setFocusedTabCell({ stepIdx: nextStep, stringIdx: 0 });
          scrollStepIntoUnifiedView(nextStep);
        }
        return;
      }

      if (e.key === 'ArrowLeft' || (e.key === 'Tab' && e.shiftKey && focusedTabCell)) {
        e.preventDefault();
        const baseIdx = focusedTabCell ? focusedTabCell.stepIdx : tabState.cursorIdx;
        const prevIdx = focusedTabCell
          ? findAdjacentPlayableStep(baseIdx, -1)
          : Math.max(0, tabState.cursorIdx - 1);
        onStepClick(prevIdx);
        if (focusedTabCell) {
          setFocusedTabCell({ stepIdx: prevIdx, stringIdx: focusedTabCell.stringIdx });
        }
        scrollStepIntoUnifiedView(prevIdx);
        return;
      }
      if (e.key === 'ArrowRight' || (e.key === 'Tab' && !e.shiftKey && focusedTabCell)) {
        e.preventDefault();
        const baseIdx = focusedTabCell ? focusedTabCell.stepIdx : tabState.cursorIdx;
        if (baseIdx + 1 < tabState.steps.length) {
          const nextIdx = focusedTabCell
            ? findAdjacentPlayableStep(baseIdx, 1)
            : tabState.cursorIdx + 1;
          onStepClick(nextIdx);
          if (focusedTabCell) {
            setFocusedTabCell({ stepIdx: nextIdx, stringIdx: focusedTabCell.stringIdx });
          }
          scrollStepIntoUnifiedView(nextIdx);
        } else {
          handleNextBeat();
        }
        return;
      }

      // Direct In-Cell Fret Digit Entry (0-9 with 350ms 2-digit buffer for frets 10-24)
      if (
        focusedTabCell &&
        /^[0-9]$/.test(e.key) &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        !e.shiftKey
      ) {
        e.preventDefault();
        const digit = parseInt(e.key, 10);
        const now = Date.now();
        const buf = digitBufferRef.current;
        let combinedFret = digit;
        if (
          buf &&
          buf.stepIdx === focusedTabCell.stepIdx &&
          buf.stringIdx === focusedTabCell.stringIdx &&
          now - buf.timestamp <= 350 &&
          buf.digit >= 1 &&
          buf.digit <= 2
        ) {
          const candidate = buf.digit * 10 + digit;
          if (candidate <= 24) {
            combinedFret = candidate;
          }
          digitBufferRef.current = null;
        } else {
          digitBufferRef.current = {
            stepIdx: focusedTabCell.stepIdx,
            stringIdx: focusedTabCell.stringIdx,
            digit,
            timestamp: now
          };
        }
        handleInCellSetFret(focusedTabCell.stepIdx, focusedTabCell.stringIdx, combinedFret);
        return;
      }

      // Direct In-Cell Articulation & Pull keys when focused cell has a note
      if (focusedTabCell && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (e.key === '/') {
          if (handleInCellToggleArticulation(focusedTabCell.stepIdx, focusedTabCell.stringIdx, 'slide')) {
            e.preventDefault();
            return;
          }
        }
        if (e.key === '^') {
          if (handleInCellToggleArticulation(focusedTabCell.stepIdx, focusedTabCell.stringIdx, 'bend')) {
            e.preventDefault();
            return;
          }
        }
        if (e.key.toLowerCase() === 'v') {
          if (handleInCellToggleArticulation(focusedTabCell.stepIdx, focusedTabCell.stringIdx, 'release')) {
            e.preventDefault();
            return;
          }
        }
        const upperKey = e.key.toUpperCase();
        if (['P', 'A', 'B', 'C', 'L', 'R'].includes(upperKey)) {
          const filterPrefix = upperKey === 'A' ? 'P1' : upperKey === 'B' ? 'P2' : upperKey === 'C' ? 'P3' : upperKey;
          if (handleInCellCyclePull(focusedTabCell.stepIdx, focusedTabCell.stringIdx, filterPrefix)) {
            e.preventDefault();
            return;
          }
        }
      }

      const durKeyMap: Record<string, 'w' | 'h' | 'q' | '8' | '16'> = {
        '1': 'w',
        '2': 'h',
        '3': 'q',
        '4': '8',
        '5': '16'
      };
      if (durKeyMap[e.key] && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        handleDurationChange(durKeyMap[e.key]);
        return;
      }

      if (e.key === '.' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        pushSnapshot();
        const nextDotted = !Boolean(activeStep?.dotted ?? tabState.dotted);
        const nextSteps = [...tabState.steps];
        if (nextSteps[tabState.cursorIdx]) {
          nextSteps[tabState.cursorIdx] = {
            ...nextSteps[tabState.cursorIdx],
            dotted: nextDotted
          };
        }
        onTabStateChange({ ...tabState, dotted: nextDotted, steps: nextSteps });
        return;
      }

      if (e.key.toLowerCase() === 'g' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        pushSnapshot();
        const nextTriplet = !Boolean(activeStep?.triplet ?? tabState.triplet);
        const nextSteps = [...tabState.steps];
        if (nextSteps[tabState.cursorIdx]) {
          nextSteps[tabState.cursorIdx] = {
            ...nextSteps[tabState.cursorIdx],
            triplet: nextTriplet
          };
        }
        onTabStateChange({ ...tabState, triplet: nextTriplet, steps: nextSteps });
        return;
      }

      if (e.key.toLowerCase() === 'r' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleInsertRestDuration(stickyDuration);
        return;
      }

      if (e.key.toLowerCase() === 'b' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        pushSnapshot();
        const nextSteps = [...tabState.steps];
        nextSteps.splice(tabState.cursorIdx + 1, 0, { type: 'bar' });
        onTabStateChange({ ...tabState, steps: nextSteps, cursorIdx: tabState.cursorIdx + 1 });
        return;
      }

      if (e.key.toLowerCase() === 't' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        if (
          focusedTabCell &&
          handleInCellToggleArticulation(focusedTabCell.stepIdx, focusedTabCell.stringIdx, 'tie')
        ) {
          return;
        }
        handleCarryTiedBeat();
        return;
      }

      if (e.key.toLowerCase() === 'm' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleMorphPedals();
        return;
      }

      if (e.key.toLowerCase() === 'n' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        handleNextBeat();
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        if (focusedTabCell && handleInCellClearNote(focusedTabCell.stepIdx, focusedTabCell.stringIdx)) {
          return;
        }
        handleDeleteStep();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleCopyAscii = () => {
    const ascii = formatAsciiTabString(tabState.steps, psg, rhythmEnabled);
    navigator.clipboard?.writeText(ascii).catch(() => {});
  };

  // Single Unified 40px Score Canvas Header Bar (Score Lens + Staff Clef/Spell + Voice Separation + Solver + Scroll/Page + Range/Stamp)
  const renderVoiceAndErgonomicControlsBar = () => {
    const startB = clampedBeatRange ? clampedBeatRange.startBeatIdx : 0;
    const endB = clampedBeatRange
      ? clampedBeatRange.endBeatIdx
      : Math.max(0, totalBeatsCount - 1);
    const isRangeActive = rangeSelectMode || Boolean(clampedBeatRange);
    const showStaffControls = scoreLensMode !== 'tab' || mobileShowGrandStaff;

    return (
      <div
        data-testid="voice-and-ergonomic-toolbar"
        className="px-2.5 py-1.5 min-h-[40px] bg-slate-900/95 border-b border-slate-800 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 text-[10.5px] font-mono"
      >
        {/* Left: 3-Way Score Lens Segmented Toggle + Contextual Staff Clef/Spell + Rhythm Switch */}
        <div className="flex flex-wrap items-center gap-1 min-w-0">
          <div
            className="inline-flex rounded-md bg-slate-950 p-0.5 border border-slate-700 text-[10px]"
            role="group"
            aria-label="Score Lens View Selector"
          >
            {(
              [
                { id: 'split', label: 'Staff + Tab', testId: 'score-lens-split' },
                { id: 'tab', label: 'Tab Only', testId: 'score-lens-tab' },
                { id: 'staff', label: 'Staff Only', testId: 'score-lens-staff' }
              ] as const
            ).map(lens => (
              <button
                key={lens.id}
                type="button"
                data-testid={lens.testId}
                onClick={() => {
                  setScoreLensMode(lens.id);
                  if (lens.id === 'split') {
                    setStampLayerMode('both');
                    setMobileShowGrandStaff(true);
                  } else if (lens.id === 'staff') {
                    setStampLayerMode('notation');
                    setMobileShowGrandStaff(true);
                  } else {
                    setStampLayerMode('tab');
                    setMobileShowGrandStaff(false);
                  }
                }}
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-bold cursor-pointer transition-colors whitespace-nowrap ${
                  scoreLensMode === lens.id
                    ? 'bg-sky-600 text-white shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {lens.id === 'split' && (
                  <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                    <path d="M2 4h12M2 7h12M2 10h12M2 13h12" />
                    <circle cx="6" cy="7" r="1.6" fill="currentColor" />
                    <path d="M7.5 7V2.5l3 1" />
                  </svg>
                )}
                {lens.id === 'tab' && (
                  <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                    <path d="M2 4h12M2 8h12M2 12h12M5 2v12M11 2v12" />
                  </svg>
                )}
                {lens.id === 'staff' && (
                  <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                    <circle cx="6" cy="11" r="2.2" fill="currentColor" />
                    <path d="M8.2 11V3l4 1.5" />
                  </svg>
                )}
                <span>{lens.label}</span>
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="mobile-grand-staff-toggle-btn"
            onClick={() => {
              const nextShow = !mobileShowGrandStaff;
              setMobileShowGrandStaff(nextShow);
              setScoreLensMode(nextShow ? 'split' : 'tab');
            }}
            className={`md:hidden px-1.5 py-0.5 rounded border font-extrabold text-[10px] cursor-pointer whitespace-nowrap ${
              mobileShowGrandStaff
                ? 'bg-sky-600 text-white border-sky-400'
                : 'bg-slate-950 text-slate-200 border-slate-700'
            }`}
          >
            {mobileShowGrandStaff ? 'Hide Staff ▲' : 'Show Staff ▼'}
          </button>

          <button
            type="button"
            data-testid="mobile-staff-options-toggle-btn"
            onClick={() => setMobileShowStaffOptions(prev => !prev)}
            className={`md:hidden px-1.5 py-0.5 rounded border font-extrabold text-[10px] cursor-pointer whitespace-nowrap ${
              mobileShowStaffOptions
                ? 'bg-sky-600/30 text-sky-200 border-sky-400'
                : 'bg-slate-950 text-slate-300 border-slate-700'
            }`}
          >
            ⚙️ View &amp; Voices {mobileShowStaffOptions ? '▴' : '▾'}
          </button>

          {/* Contextual Staff Clef & Enharmonic Spelling (Auto-Hidden in Tab-Only Mode) */}
          {showStaffControls && (
            <div className={`${mobileShowStaffOptions ? 'inline-flex' : 'hidden md:inline-flex'} items-center gap-1`}>
              <div
                className="inline-flex rounded bg-slate-950 p-0.5 border border-slate-700 text-[10px]"
                title="Staff Clef Mode: Grand Staff (G+F), Treble (G), or Bass (F)"
              >
                {(
                  [
                    { id: 'grand', label: 'G+F', tip: 'Grand Staff (Treble + Bass)' },
                    { id: 'treble', label: 'G', tip: 'Treble Clef Only' },
                    { id: 'bass', label: 'F', tip: 'Bass Clef Only' }
                  ] as const
                ).map(c => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setStaffClefMode(c.id)}
                    title={c.tip}
                    className={`px-1.5 py-0.5 rounded font-bold cursor-pointer ${
                      staffClefMode === c.id
                        ? 'bg-sky-600 text-white shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setPreferFlats(prev => !prev)}
                className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700 text-[10px] font-bold text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
                title="Toggle enharmonic spelling preference on the staff (Sharps ♯ vs Flats ♭)"
              >
                Spell: {preferFlats ? '♭' : '♯'}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => onTabStateChange({ ...tabState, rhythmEnabled: !rhythmEnabled })}
            title="Toggle Rhythm Transcription Row On or Off (enables or hides note durations, rests, dotted/triplet subdivisions, and rhythm row)"
            className={`${mobileShowStaffOptions ? 'inline-flex' : 'hidden md:inline-flex'} px-1.5 py-0.5 rounded font-bold border transition-colors cursor-pointer whitespace-nowrap ${
              rhythmEnabled
                ? 'bg-sky-600/30 text-sky-200 border-sky-400/60'
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-600'
            }`}
          >
            ♩ Rhythm
          </button>
        </div>

        {/* Center: Condensed Multi-Voice Separation & Ergonomic Solver Pills (Pro Studio only) */}
        {studioTier === 'pro' && (
          <div
            id="tabVoicesLayerBar"
            data-pg-keep-pro="1"
            className={`pg-pro-only ${mobileShowStaffOptions ? 'flex' : 'hidden md:flex'} flex-wrap items-center gap-1 min-w-0`}
          >
          <span className="text-[10px] font-bold uppercase text-sky-400 mr-0.5">
            Voices:
          </span>
          <button
            type="button"
            data-testid="voice-filter-all"
            onClick={() => setVoiceFilter('all')}
            title="Show all voices across Staff and Tablature"
            className={`px-1.5 py-0.5 rounded font-bold border cursor-pointer transition-colors ${
              voiceFilter === 'all'
                ? 'bg-sky-600 text-white border-sky-400 shadow'
                : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-sky-500/50'
            }`}
          >
            All
          </button>
          {VOICE_COLOR_PALETTE.map(vc => (
            <button
              key={vc.voiceIdx}
              type="button"
              data-testid={`voice-filter-${vc.voiceIdx}`}
              onClick={() => setVoiceFilter(vc.voiceIdx as VoiceFilterOption)}
              title={`Isolate ${vc.label} across both Standard Staff Notation and Pedal Steel Tablature`}
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-bold border cursor-pointer transition-colors ${
                voiceFilter === vc.voiceIdx
                  ? 'bg-slate-800 text-white border-white shadow'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: vc.hex }}
              />
              <span>V{vc.voiceIdx + 1}</span>
            </button>
          ))}

          <button
            type="button"
            data-testid="toggle-voice-colors-btn"
            onClick={() => setVoiceColorCoding(prev => !prev)}
            title={`Per-Voice Color Highlighting: ${voiceColorCoding ? 'ON' : 'OFF'}`}
            className={`px-1.5 py-0.5 rounded font-bold border cursor-pointer ${
              voiceColorCoding
                ? 'bg-indigo-600/30 text-indigo-200 border-indigo-400/60'
                : 'bg-slate-950 text-slate-400 border-slate-800'
            }`}
          >
            🎨
          </button>

          <div className="inline-flex rounded bg-slate-950 p-0.5 border border-slate-700 text-[10px]">
            <button
              type="button"
              data-testid="voicing-mode-pruned-btn"
              onClick={() => {
                setUseRawUnpruned(false);
                setMidiStatusMsg(
                  'Playable Priority-Pruned mode active (1. Melody → 2. Shell 3rds/7ths → 3. Drop Roots/5ths)'
                );
              }}
              title="Automated Priority Pruning: Retains 1. Melody (highest pitch) → 2. Harmonic Shell (3rds & 7ths) → drops low-priority 5ths/Roots when a MIDI chord exceeds physical bar/pedal reach"
              className={`px-2 py-0.5 rounded font-bold cursor-pointer whitespace-nowrap ${
                !useRawUnpruned
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              ✓ Fit
              {ergonomicScoreSummary.prunedCount > 0
                ? ` (${ergonomicScoreSummary.prunedCount})`
                : ''}
            </button>
            <button
              type="button"
              data-testid="voicing-mode-raw-btn"
              onClick={() => {
                setUseRawUnpruned(true);
                setMidiStatusMsg(
                  'Raw Transcription + Flags mode active (displaying unpruned MIDI notes with physical stretch flags)'
                );
              }}
              title="View Raw Unpruned MIDI Transcription with physical fret-stretch warning flags (⚠ STRETCH)"
              className={`px-2 py-0.5 rounded font-bold cursor-pointer whitespace-nowrap ${
                useRawUnpruned
                  ? 'bg-rose-600 text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              ⚠ Raw
              {ergonomicScoreSummary.unplayableRawCount > 0
                ? ` (${ergonomicScoreSummary.unplayableRawCount})`
                : ''}
            </button>
          </div>
        </div>
        )}

        {/* Right: Range Selector & Stamp to Chart (Scroll/Page layout in Pro Studio) */}
        <div className="flex flex-wrap items-center gap-1.5 min-w-0">
          {studioTier === 'pro' && (
            <div
              id="tabRawScrollLayoutGroup"
              data-pg-keep-pro="1"
              className="pg-pro-only inline-flex rounded bg-slate-950 p-0.5 border border-slate-700 text-[10px]"
              title="Switch between Horizontal Scroll View and Paginated 4-Bar System Sheet View"
            >
              <button
                type="button"
                data-testid="tab-view-mode-scroll"
                onClick={() => setViewLayoutMode('scroll')}
                className={`px-2 py-0.5 rounded-xs font-bold cursor-pointer whitespace-nowrap ${
                  viewLayoutMode === 'scroll'
                    ? 'bg-sky-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                ⇄ Scroll
              </button>
              <button
                type="button"
                data-testid="tab-view-mode-page"
                onClick={() => setViewLayoutMode('page')}
                className={`px-2 py-0.5 rounded-xs font-bold cursor-pointer whitespace-nowrap ${
                  viewLayoutMode === 'page'
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                📄 Page ({totalPages}p)
              </button>
            </div>
          )}

          <button
            type="button"
            data-testid="toggle-range-select-btn"
            onClick={() => {
              const nextMode = !rangeSelectMode;
              setRangeSelectMode(nextMode);
              setRangeAnchorBeatIdx(null);
              if (nextMode && !clampedBeatRange) {
                setSelectedBeatRange({
                  startBeatIdx: selectedEngravedBeatIdx,
                  endBeatIdx: Math.min(totalBeatsCount - 1, selectedEngravedBeatIdx + 3)
                });
              } else if (!nextMode) {
                setSelectedBeatRange(null);
              }
            }}
            title="Toggle Section Range Selection Mode (or Shift+Click any two beats on the Staff or Tab)"
            className={`px-2 py-0.5 rounded font-bold border cursor-pointer transition-colors whitespace-nowrap ${
              isRangeActive
                ? 'bg-emerald-600 text-white border-emerald-400 shadow'
                : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-emerald-500/60'
            }`}
          >
            ✂ {clampedBeatRange ? `B${startB + 1}–B${endB + 1}` : 'Range'}
          </button>

          {isRangeActive && (
            <div className="inline-flex items-center gap-1 bg-slate-950 px-1.5 py-0.5 rounded border border-emerald-500/40 text-[10px]">
              <select
                aria-label="Selection Start Beat"
                data-testid="range-start-beat-select"
                value={startB}
                onChange={e => {
                  const v = parseInt(e.target.value, 10);
                  setSelectedBeatRange({
                    startBeatIdx: v,
                    endBeatIdx: Math.max(v, endB)
                  });
                }}
                className="bg-transparent text-emerald-300 font-bold cursor-pointer"
              >
                {Array.from({ length: totalBeatsCount }, (_, i) => (
                  <option key={i} value={i} className="bg-slate-900 text-white">
                    B{i + 1}
                  </option>
                ))}
              </select>
              <span className="text-slate-500">→</span>
              <select
                aria-label="Selection End Beat"
                data-testid="range-end-beat-select"
                value={endB}
                onChange={e => {
                  const v = parseInt(e.target.value, 10);
                  setSelectedBeatRange({
                    startBeatIdx: Math.min(startB, v),
                    endBeatIdx: v
                  });
                }}
                className="bg-transparent text-emerald-300 font-bold cursor-pointer"
              >
                {Array.from({ length: totalBeatsCount }, (_, i) => (
                  <option key={i} value={i} className="bg-slate-900 text-white">
                    B{i + 1}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  setSelectedBeatRange(null);
                  setRangeSelectMode(false);
                  setRangeAnchorBeatIdx(null);
                }}
                className="px-1 rounded text-slate-400 hover:text-rose-300 font-bold cursor-pointer"
                title="Clear section range selection"
              >
                ✕
              </button>
            </div>
          )}

          {/* Hidden mirror controls for backward test compatibility when range is collapsed */}
          <div className="sr-only" aria-hidden="true">
            {(
              [
                { id: 'notation', label: 'Engraved Notation Only' },
                { id: 'tab', label: 'Pedal Steel Tab Only' },
                { id: 'both', label: 'Both' }
              ] as const
            ).map(lOpt => (
              <button
                key={lOpt.id}
                type="button"
                data-testid={`tab-stamp-layer-${lOpt.id}`}
                onClick={() => setStampLayerMode(lOpt.id)}
              >
                {lOpt.label}
              </button>
            ))}
            <select
              aria-label="Chart Stamp Destination"
              data-testid="chart-stamp-target-select"
              value={chartTargetSpec}
              onChange={e => setChartTargetSpec(e.target.value)}
            >
              {chartDestinationOptions.map(opt => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {onSendToChart && (
            <button
              type="button"
              data-testid="stamp-selection-to-chart-btn"
              onClick={handleStampSelectionToChart}
              title="Open Universal Stamp Target Picker to place this phrase on the Chart"
              className="px-2.5 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-[10.5px] font-extrabold text-slate-950 shadow cursor-pointer whitespace-nowrap"
            >
              {clampedBeatRange
                ? `+ Stamp B${startB + 1}–B${endB + 1}`
                : '+ Stamp to Chart'}
            </button>
          )}
        </div>
      </div>
    );
  };

  // 1:1 Synchronized Horizontal Column Geometry between StandardStaffEngraver & Tablature Matrix
  const UNIFIED_LEFT_HEADER_WIDTH = 146;
  const NOTE_STEP_COL_WIDTH = 64;
  const BAR_STEP_COL_WIDTH = 24;

  const [measuredDomLayout, setMeasuredDomLayout] = React.useState<{
    offsets: Record<number, number>;
    barCenters: number[];
    totalWidth: number;
  } | null>(null);

  React.useEffect(() => {
    const scrollContainer = tabScrollRef.current;
    if (!scrollContainer || typeof ResizeObserver === 'undefined') return;

    const syncMeasuredColumns = () => {
      const containerRect = scrollContainer.getBoundingClientRect();
      const sl = scrollContainer.scrollLeft;
      const stepEls = scrollContainer.querySelectorAll<HTMLElement>('.tab-col[data-step-idx]');
      if (!stepEls.length) return;
      const offsets: Record<number, number> = {};
      const barCenters: number[] = [];
      let maxRight = 0;

      stepEls.forEach(el => {
        const sIdx = Number(el.dataset.stepIdx);
        const r = el.getBoundingClientRect();
        const leftRel = Math.round(r.left - containerRect.left + sl);
        if (!Number.isNaN(sIdx)) {
          offsets[sIdx] = leftRel;
        }
        if (el.classList.contains('barline-col')) {
          barCenters.push(Math.round(leftRel + r.width / 2));
        }
        if (leftRel + r.width > maxRight) {
          maxRight = Math.round(leftRel + r.width);
        }
      });

      if (Object.keys(offsets).length > 0) {
        setMeasuredDomLayout(prev => {
          const nextTotal = Math.max(maxRight, UNIFIED_LEFT_HEADER_WIDTH);
          if (
            prev &&
            prev.totalWidth === nextTotal &&
            prev.barCenters.length === barCenters.length &&
            Object.keys(prev.offsets).length === Object.keys(offsets).length
          ) {
            return prev;
          }
          return { offsets, barCenters, totalWidth: nextTotal };
        });
      }
    };

    syncMeasuredColumns();
    const ro = new ResizeObserver(syncMeasuredColumns);
    ro.observe(scrollContainer);
    window.addEventListener('resize', syncMeasuredColumns);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', syncMeasuredColumns);
    };
  }, [tabState.steps.length, scoreLensMode, viewLayoutMode]);

  const isVirtualized = viewLayoutMode === 'scroll' && tabState.steps.length > 80;

  const stepColumnLayout = React.useMemo(() => {
    const widths: number[] = [];
    const offsets: number[] = [];
    const barXPositions: number[] = [];
    let accX = UNIFIED_LEFT_HEADER_WIDTH;
    for (let i = 0; i < tabState.steps.length; i++) {
      const st = tabState.steps[i];
      const w = st.type === 'bar' ? BAR_STEP_COL_WIDTH : NOTE_STEP_COL_WIDTH;
      const domOffset = !isVirtualized ? measuredDomLayout?.offsets[i] : undefined;
      const effectiveOffset = domOffset !== undefined ? domOffset : accX;
      offsets.push(effectiveOffset);
      widths.push(w);
      if (st.type === 'bar') {
        barXPositions.push(effectiveOffset + BAR_STEP_COL_WIDTH / 2);
      }
      accX += w;
    }
    const beatXPositions = engravedConversion.beatToStepIdx.map(stepIdx => {
      const baseOffset = offsets[stepIdx];
      return baseOffset !== undefined ? baseOffset : UNIFIED_LEFT_HEADER_WIDTH;
    });
    return {
      widths,
      offsets,
      totalWidth:
        !isVirtualized && measuredDomLayout?.totalWidth
          ? Math.max(accX, measuredDomLayout.totalWidth)
          : accX,
      beatXPositions,
      barXPositions
    };
  }, [tabState.steps, engravedConversion.beatToStepIdx, measuredDomLayout, isVirtualized]);
  const anchorCol =
    tabState.playingIdx !== undefined && tabState.playingIdx >= 0
      ? tabState.playingIdx
      : Math.max(tabScrollColIdx, tabState.cursorIdx);
  const virtStartIdx = isVirtualized ? Math.max(0, anchorCol - 35) : 0;
  const virtEndIdx = isVirtualized
    ? Math.min(tabState.steps.length, virtStartIdx + 90)
    : tabState.steps.length;
  const visibleTabSteps = tabState.steps.slice(virtStartIdx, virtEndIdx);
  const leftSpacerPx = isVirtualized
    ? (stepColumnLayout.offsets[virtStartIdx] ?? UNIFIED_LEFT_HEADER_WIDTH) - UNIFIED_LEFT_HEADER_WIDTH
    : 0;
  const rightSpacerPx = isVirtualized
    ? Math.max(
        0,
        stepColumnLayout.totalWidth -
          (virtEndIdx < stepColumnLayout.offsets.length
            ? stepColumnLayout.offsets[virtEndIdx]
            : stepColumnLayout.totalWidth)
      )
    : 0;

  const renderStepColumn = (step: TabStep, idx: number) => {
    const isPlayingStep =
      tabState.playingIdx !== undefined && tabState.playingIdx >= 0
        ? idx === tabState.playingIdx
        : false;
    const isCursor =
      tabState.playingIdx !== undefined && tabState.playingIdx >= 0
        ? false
        : idx === tabState.cursorIdx;
    const isInSelectedRange = selectedStepIndicesSet.has(idx);
    const cursorClass = isPlayingStep
      ? 'playing-cursor'
      : isInSelectedRange
      ? 'bg-emerald-950/35 border-emerald-500/50'
      : isCursor
      ? 'active-cursor'
      : 'hover:bg-slate-900/60';

    const parsedSlot = step.chordLabel
      ? parseChordSymbolToken(step.chordLabel.split('(')[0].trim())
      : null;
    const nnsItem = parsedSlot ? chordSlotToNnsItem(parsedSlot, tabKeyRoot) : null;
    const degMeta = nnsItem
      ? getChromaticDegreeMeta(nnsItem.degree, nnsItem.quality)
      : null;

    const sourceStepNotes =
      useRawUnpruned && step.rawNotes ? step.rawNotes : step.notes || {};

    const computedVoiceMap: Record<number, number> = {};
    if (step.type === 'note' && sourceStepNotes) {
      const entries = Object.entries(sourceStepNotes)
        .map(([sKey, nObj]) => {
          const sNum = parseInt(sKey, 10);
          const midiVal =
            typeof nObj.midi === 'number'
              ? nObj.midi
              : getTabNoteSoundingMidi(psg, sNum, nObj.fret, nObj.mechs);
          return { sNum, nObj, midiVal };
        })
        .sort((a, b) => b.midiVal - a.midiVal || a.sNum - b.sNum);
      entries.forEach((item, rankIdx) => {
        computedVoiceMap[item.sNum] =
          item.nObj.voiceIndex !== undefined ? item.nObj.voiceIndex : rankIdx;
      });
    }

    const stepErgoEval =
      step.type === 'note'
        ? evaluateTabGripErgonomics(sourceStepNotes, psg)
        : { feasible: true };
    const isStepUnplayable =
      step.type === 'note' &&
      (!stepErgoEval.feasible ||
        (useRawUnpruned && step.ergonomicStatus === 'unplayable'));
    const isStepPruned =
      step.type === 'note' &&
      !useRawUnpruned &&
      ((step.droppedVoices && step.droppedVoices.length > 0) ||
        step.ergonomicStatus === 'pruned');

    const colWidthClass =
      step.type === 'bar'
        ? 'w-[24px] min-w-[24px] max-w-[24px] px-0 barline-col tab-measure-header'
        : 'w-[64px] min-w-[64px] max-w-[64px] px-1';
    const measureNum =
      1 + tabState.steps.slice(0, idx).filter(st => st.type === 'bar').length;
    const beatNum = (engravedConversion.stepToBeatIdx[idx] ?? idx) + 1;

    return (
      <div
        key={idx}
        data-testid={`tab-step-col-${idx}`}
        data-step-idx={idx}
        data-measure-num={measureNum}
        data-measure-idx={measureNum - 1}
        data-beat-num={beatNum}
        data-time-sig={tabState.timeSig || '4/4'}
        data-pg-context-type={step.type === 'bar' ? 'tab-measure' : 'tab-beat'}
        data-pg-context-payload={JSON.stringify({
          stepIndex: idx,
          measureNum,
          beatNum,
          chordName: step.chordLabel || '',
          fret: (Object.values(sourceStepNotes || {})[0] as any)?.fret ?? 0
        })}
        onClick={e => {
          const mappedBeat = engravedConversion.stepToBeatIdx[idx];
          if ((e.shiftKey || rangeSelectMode) && mappedBeat !== undefined) {
            handleSelectOrRangeBeat(mappedBeat, true);
            return;
          }
          onStepClick(idx);
        }}
        title={`Step ${idx + 1}${
          step.chordLabel ? ` (${step.chordLabel})` : ''
        }${
          isStepUnplayable
            ? ` — ⚠ UNPLAYABLE VOICING: ${stepErgoEval.reason || step.ergonomicReason || 'Exceeds physical bar slant/fret span'}`
            : isStepPruned
            ? ` — ✂ PRIORITY PRUNED: ${step.ergonomicReason || 'Dropped low-priority voices to fit bar geometry'}`
            : ''
        } — Click cell & type 0–24 for direct fret entry, Shift+Click to select section range`}
        className={`tab-col relative shrink-0 flex flex-col cursor-pointer border-r border-slate-900 transition-colors ${colWidthClass} ${cursorClass} ${
          isStepUnplayable ? 'bg-rose-950/30 border-rose-500/40' : ''
        }`}
      >
        {/* High-Contrast Synchronized Vertical Playhead Rule */}
        {(isPlayingStep || isCursor) && (
          <div
            data-testid="tab-playhead-line"
            className={`pointer-events-none absolute inset-y-0 left-0 w-[3px] z-20 ${
              isPlayingStep
                ? 'bg-emerald-400 shadow-[0_0_8px_#10b981]'
                : 'bg-amber-400 shadow-[0_0_6px_#f59e0b]'
            }`}
          />
        )}
        {/* Functional Scale-Degree, Chord Label & Ergonomic Warning Header */}
        <div
          data-step-idx={idx}
          data-measure-num={measureNum}
          data-beat-num={beatNum}
          className="tab-beat-header h-6 flex items-center justify-center gap-0.5 truncate"
        >
          {(idx === 0 || tabState.steps[idx - 1]?.type === 'bar') && step.type !== 'bar' && (
            <span
              data-testid={`tab-measure-badge-${measureNum}`}
              data-measure-num={measureNum}
              data-measure-idx={measureNum - 1}
              data-step-idx={idx}
              data-time-sig={tabState.timeSig || '4/4'}
              data-pg-context-type="tab-measure"
              className="tab-measure-header px-1 py-0.2 rounded bg-slate-800/90 border border-slate-700 text-[8px] font-mono font-bold text-sky-300 leading-tight mr-0.5"
              title={`Measure #${measureNum} (${tabState.timeSig || '4/4'}) — Right-click for Measure Actions`}
            >
              M{measureNum}
            </span>
          )}
          {isInSelectedRange && step.type !== 'bar' && (
            <span className="text-[8px] font-extrabold text-emerald-400">●</span>
          )}
          {isStepUnplayable && (
            <span
              data-testid={`tab-ergo-flag-${idx}`}
              className="px-1 py-0.2 rounded bg-rose-600 text-white text-[8px] font-extrabold leading-tight"
              title={
                stepErgoEval.reason ||
                step.ergonomicReason ||
                'Physically unplayable fret stretch'
              }
            >
              ⚠ STRETCH
            </span>
          )}
          {!isStepUnplayable && isStepPruned && (
            <span
              data-testid={`tab-ergo-flag-${idx}`}
              className="px-1 py-0.2 rounded bg-amber-500 text-slate-950 text-[8px] font-extrabold leading-tight"
              title={
                step.ergonomicReason ||
                `Pruned ${step.droppedVoices?.length || 1} low-priority voice(s)`
              }
            >
              ✂ -{step.droppedVoices?.length || 1}V
            </span>
          )}
          {degMeta && nnsItem ? (
            <span
              style={{ backgroundColor: degMeta.colorHex }}
              className="px-1 py-0.2 rounded text-[9.5px] font-console font-black text-white leading-tight"
              title={`${nnsItem.degree}${nnsItem.quality} (${degMeta.romanLabel} — ${degMeta.functionalRole}) in Key of ${tabKeyRoot}`}
            >
              {nnsItem.degree}
              {nnsItem.quality}
            </span>
          ) : null}
          <span className="text-amber-300 font-bold text-center truncate text-[10.5px]">
            {step.chordLabel || ''}
          </span>
        </div>

        {/* Engraved Rhythmic Stem, Flag/Beam, Dot, Triplet & Rest Staff Row */}
        {rhythmEnabled && (
          <div className="h-9 flex flex-col items-center justify-center border-b border-slate-800/70 mb-0.5 text-sky-300">
            {step.type === 'bar' ? (
              <span className="text-sky-400 font-black">||</span>
            ) : (
              <div className="flex flex-col items-center leading-none">
                <EngravedRhythmSvg
                  duration={(step.duration || 'q') as any}
                  dotted={Boolean(step.dotted)}
                  triplet={Boolean(step.triplet)}
                  isRest={step.type === 'rest'}
                  beamInfo={beamGroups ? tabBeams[idx] : undefined}
                  width={32}
                  height={24}
                />
                <span className="text-[9px] text-slate-400 font-bold">
                  {getStepRhythmCode(step)}
                </span>
              </div>
            )}
          </div>
        )}
        {Array.from({ length: numStrings }, (_, s) => {
          const rawNote = sourceStepNotes?.[s];
          const vIdx = computedVoiceMap[s] ?? rawNote?.voiceIndex ?? 0;
          const clampedVIdx = Math.min(VOICE_COLOR_PALETTE.length - 1, Math.max(0, vIdx));
          const voiceVisible =
            voiceFilter === 'all' || clampedVIdx === voiceFilter;
          const n = voiceVisible ? rawNote : undefined;
          const voiceColorMeta = VOICE_COLOR_PALETTE[clampedVIdx];
          const isCellFocused =
            focusedTabCell?.stepIdx === idx && focusedTabCell?.stringIdx === s;
          const isMicroPadOpen =
            openCellMicroPad?.stepIdx === idx && openCellMicroPad?.stringIdx === s;

          const availMechsOnString = Object.keys(psg.pedals || {}).filter(
            mId => typeof psg.pedals[mId]?.[s] === 'number' && psg.pedals[mId][s] !== 0
          );
          const cellTokenLabel = n ? formatTabNoteCell(n) : 'Empty';
          return (
            <div
              key={s}
              data-testid={`tab-cell-s${s + 1}-step-${idx}`}
              data-step-idx={idx}
              data-measure-num={measureNum}
              data-beat-num={beatNum}
              data-string-idx={s}
              data-string-num={s + 1}
              data-cell-token={cellTokenLabel}
              data-fret={n?.fret ?? ''}
              data-art={n?.tie ? 'tie' : n?.art || 'pluck'}
              data-mechs={(n?.mechs || []).join(',')}
              data-available-mechs={availMechsOnString.join(',')}
              onClick={e => {
                if (step.type === 'bar') return;
                const mappedBeat = engravedConversion.stepToBeatIdx[idx];
                if ((e.shiftKey || rangeSelectMode) && mappedBeat !== undefined) {
                  return;
                }
                e.stopPropagation();
                onStepClick(idx);
                onAutoCollapseFretboard?.();
                if (isCellFocused && n) {
                  setOpenCellMicroPad(prev =>
                    prev?.stepIdx === idx && prev?.stringIdx === s
                      ? null
                      : { stepIdx: idx, stringIdx: s }
                  );
                } else {
                  setFocusedTabCell({ stepIdx: idx, stringIdx: s });
                  setOpenCellMicroPad(null);
                }
              }}
              onDoubleClick={e => {
                if (step.type === 'bar') return;
                e.stopPropagation();
                onAutoCollapseFretboard?.();
                setFocusedTabCell({ stepIdx: idx, stringIdx: s });
                setOpenCellMicroPad({ stepIdx: idx, stringIdx: s });
              }}
              className={`tab-string-line relative h-6 flex items-center justify-center rounded-xs transition-all ${
                isCellFocused
                  ? 'ring-2 ring-cyan-400 bg-cyan-500/20 shadow-[0_0_8px_rgba(34,211,238,0.45)] z-10'
                  : 'hover:bg-slate-800/50'
              }`}
              title={
                step.type === 'bar'
                  ? 'Barline'
                  : `S${s + 1} (${psg.notes[s]}) · Step ${idx + 1}: Click & type 0–24 to set fret, P/A/B/C/L/R for pull, / slide, ^ bend, t tie, Backspace to clear`
              }
            >
              {step.type === 'bar' ? (
                <span className="text-sky-400 font-black">|</span>
              ) : step.type === 'rest' ? (
                s === 4 ? (
                  <span className="px-1 rounded bg-amber-950 text-amber-300 text-[10px]">
                    Rest
                  </span>
                ) : (
                  <span className="text-transparent">·</span>
                )
              ) : n ? (
                <span
                  data-voice-idx={clampedVIdx}
                  style={
                    voiceColorCoding
                      ? {
                          borderColor: voiceColorMeta.hex,
                          color: voiceColorMeta.hex
                        }
                      : undefined
                  }
                  className={`px-1 rounded bg-slate-900 font-bold text-[11px] leading-tight ${
                    voiceColorCoding ? 'border' : 'text-white'
                  }`}
                >
                  {formatTabNoteCell(n)}
                </span>
              ) : isCellFocused ? (
                <span className="text-[10px] font-extrabold text-cyan-300 animate-pulse">
                  _
                </span>
              ) : (
                <span className="text-transparent">·</span>
              )}

              {/* Floating Direct In-Cell Micro-Pad Popover */}
              {isMicroPadOpen && step.type !== 'bar' && (
                <div
                  data-testid={`tab-cell-micropad-s${s + 1}-step-${idx}`}
                  onClick={e => e.stopPropagation()}
                  className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 z-40 p-1.5 rounded-lg bg-slate-950 border border-amber-400/80 shadow-2xl flex items-center gap-1 whitespace-nowrap font-mono text-[10px]"
                >
                  <button
                    type="button"
                    onClick={() =>
                      handleInCellSetFret(idx, s, Math.max(0, (n?.fret ?? 0) - 1))
                    }
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer"
                    title="Decrement Fret (-1)"
                  >
                    -1f
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleInCellSetFret(idx, s, Math.min(24, (n?.fret ?? 0) + 1))
                    }
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold cursor-pointer"
                    title="Increment Fret (+1)"
                  >
                    +1f
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInCellCyclePull(idx, s)}
                    className="px-1.5 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-300 font-bold cursor-pointer"
                    title="Cycle Copedent Pedal/Lever Pull on this String"
                  >
                    Pull
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInCellToggleArticulation(idx, s, 'slide')}
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 font-bold cursor-pointer"
                    title="Toggle Slide (/)"
                  >
                    /
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInCellToggleArticulation(idx, s, 'bend')}
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 font-bold cursor-pointer"
                    title="Toggle Pedal Bend (^)"
                  >
                    ^
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCycleVoicePosition(s)}
                    className="px-1.5 py-0.5 rounded bg-sky-900/60 hover:bg-sky-800 text-sky-200 font-bold cursor-pointer"
                    title="Cycle alternative String/Fret position for this pitch"
                  >
                    ⇄ Pos
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      handleInCellClearNote(idx, s);
                      setOpenCellMicroPad(null);
                    }}
                    className="px-1.5 py-0.5 rounded bg-rose-950 hover:bg-rose-900 text-rose-300 font-bold cursor-pointer"
                    title="Clear note on this string"
                  >
                    ✕
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  // Compute starting global step index for the active page in 'page' mode
  let pageStartGlobalStepIdx = 0;
  for (let p = 0; p < clampedPageIdx; p++) {
    const pg = scorePagination.pages[p];
    if (pg) {
      pageStartGlobalStepIdx += pg.systems.reduce((acc, s) => acc + s.steps.length, 0);
    }
  }
  const activePageObj = scorePagination.pages[clampedPageIdx] || scorePagination.pages[0];

  const isStaffVisible =
    scoreLensMode === 'split' || scoreLensMode === 'staff' || mobileShowGrandStaff;
  const isTabVisible = scoreLensMode === 'split' || scoreLensMode === 'tab';
  const isStepPopulated =
    activeStep?.type === 'note' && Object.keys(activeStep.notes || {}).length > 0;
  const currentSelectedDur = isStepPopulated
    ? activeStep?.duration || stickyDuration
    : stickyDuration;

  return (
    <div className="console-unit p-2.5 space-y-2">
      {/* Hidden File Input for Standard MIDI (.mid / .midi) Auto-Parsing */}
      <input
        ref={midiFileInputRef}
        type="file"
        accept=".mid,.midi,audio/midi,audio/x-midi"
        onChange={handleMidiFileInputChange}
        className="hidden"
        data-testid="midi-file-input"
      />

      {/* Non-Disruptive Floating Toast Overlay (Fixed Bottom-Right — Never Shifts Document Flow) */}
      {(midiStatusMsg ||
        (activeStep &&
          activeStep.type === 'note' &&
          ((activeStep.droppedVoices && activeStep.droppedVoices.length > 0) ||
            activeStep.ergonomicReason))) && (
        <div
          data-testid="tab-floating-toast"
          className="fixed bottom-5 right-5 z-50 max-w-md px-4 py-3 rounded-xl bg-slate-950/95 border border-emerald-500/60 shadow-2xl font-mono text-xs space-y-1"
        >
          {midiStatusMsg && (
            <div
              data-testid="midi-parse-status"
              className="text-[11px] text-emerald-300 font-bold flex items-start justify-between gap-2"
            >
              <span className="break-words">[OK] {midiStatusMsg}</span>
              <button
                type="button"
                onClick={() => setMidiStatusMsg('')}
                className="text-slate-400 hover:text-white shrink-0 cursor-pointer"
                aria-label="Dismiss notification"
              >
                &times;
              </button>
            </div>
          )}
          {activeStep &&
            activeStep.type === 'note' &&
            ((activeStep.droppedVoices && activeStep.droppedVoices.length > 0) ||
              activeStep.ergonomicReason) && (
              <div className="text-[10.5px] text-amber-300 font-bold border-t border-slate-800 pt-1">
                {useRawUnpruned
                  ? `Raw Unpruned Stretch Flag: ${activeStep.ergonomicReason || 'Exceeds physical reach'}`
                  : `Priority Pruning Active: ${
                      activeStep.droppedVoices?.map(d => d.pitchName).join(', ') || 'Low-priority root/5th dropped'
                    }`}
              </div>
            )}
        </div>
      )}

      {/* TIER 2 — UNIFIED 2-ROW STUDIO RIBBON */}
      <div
        data-testid="tab-sticky-transport-bar"
        className="relative sticky top-0 z-30 bg-slate-950/95 backdrop-blur-xs -mx-2.5 -mt-2.5 px-2.5 py-1.5 border-b border-slate-800 flex flex-col gap-1 shadow-md font-mono"
      >
        {/* ROW 1: Master Score, Transport & Studio Utilities Bar */}
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 min-h-[34px]">
          {/* Left: Inline Editable Title Pill + Unified Key, Meter & Auto-Bar */}
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <div
              data-testid="tab-header-song-title-display"
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 min-w-0 max-w-full"
              title="Inline Editable Arrangement / MIDI Track Title"
            >
              <span className="text-amber-400 text-xs font-extrabold shrink-0">🎵</span>
              <input
                type="text"
                data-testid="tab-song-title-input"
                value={tabState.title}
                onChange={e => onTabStateChange({ ...tabState, title: e.target.value })}
                placeholder="Untitled Arrangement"
                title="Arrangement Title"
                className="bg-transparent text-xs font-bold text-white w-[125px] sm:w-[175px] lg:w-[210px] max-w-full focus:outline-none"
              />
              <span className="hidden lg:inline text-[10px] text-slate-400 shrink-0">
                ({tabState.steps.filter(s => s.type !== 'bar').length}b)
              </span>
            </div>

            <select
              aria-label="Key Signature"
              data-testid="tab-key-sig-select"
              value={tabKeyRoot}
              onChange={e => handleSelectKeySignature(e.target.value)}
              title="Select Key Signature for the Standard Staff & Nashville Number Chord Badges"
              className="px-1.5 py-0.5 rounded bg-slate-900 border border-amber-500/40 text-[11px] font-bold text-amber-300 cursor-pointer"
            >
              {KEY_SIGNATURE_OPTIONS.map(k => (
                <option key={k.value} value={k.value}>
                  Key: {k.shortLabel}
                </option>
              ))}
            </select>

            {/* Hidden mirror select for backward test compatibility with staff-key-sig-select */}
            <select
              aria-label="Staff Key Signature"
              data-testid="staff-key-sig-select"
              value={tabKeyRoot}
              onChange={e => handleSelectKeySignature(e.target.value)}
              className="sr-only"
            >
              {KEY_SIGNATURE_OPTIONS.map(k => (
                <option key={k.value} value={k.value}>
                  Key Sig: {k.label}
                </option>
              ))}
            </select>

            <select
              id="selectTabTimeSig"
              aria-label="Tab Time Signature"
              data-testid="tab-time-sig-select"
              value={tabState.timeSig}
              onChange={e => {
                const nextTs = e.target.value;
                if (tabState.autoBar) {
                  const rebarred = rebarTabStepsWithPickup(
                    tabState.steps,
                    nextTs,
                    midiPickupBeats,
                    stickyDuration
                  );
                  onTabStateChange({
                    ...tabState,
                    timeSig: nextTs,
                    steps: rebarred,
                    cursorIdx: Math.min(tabState.cursorIdx, Math.max(0, rebarred.length - 1))
                  });
                } else {
                  onTabStateChange({ ...tabState, timeSig: nextTs });
                }
              }}
              title="Select Time Signature for automatic measure barlines"
              className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-[11px] font-bold text-white cursor-pointer"
            >
              {SUPPORTED_TIME_SIGNATURES.map(ts => (
                <option key={ts.value} value={ts.value}>
                  {ts.value}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                const nextAuto = !tabState.autoBar;
                if (nextAuto) {
                  const formatted = applyAutoBarlines(
                    tabState.steps,
                    tabState.cursorIdx,
                    tabState.timeSig,
                    true,
                    Boolean(tabState.rhythmEnabled),
                    stickyDuration
                  );
                  onTabStateChange({
                    ...tabState,
                    autoBar: true,
                    steps: formatted.steps,
                    cursorIdx: formatted.cursorIdx
                  });
                } else {
                  onTabStateChange({ ...tabState, autoBar: false });
                }
              }}
              title={`Toggle Automatic Measure Barlines (Currently ${tabState.autoBar ? 'ON' : 'OFF'})`}
              className={`px-2 py-0.5 rounded text-[10.5px] font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                tabState.autoBar
                  ? 'bg-emerald-700/80 text-white border-emerald-500'
                  : 'bg-slate-900 text-slate-400 border-slate-700'
              }`}
            >
              | Auto-Bar
            </button>
          </div>

          {/* Center: Primary Transport Cluster (Play/Stop + BPM + Speed Multipliers) */}
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <button
              type="button"
              data-testid="sticky-play-tab-btn"
              onClick={onTogglePlay}
              title="Play or Stop the tablature arrangement through the Pedal Steel Audio Synthesizer (Space)"
              className={`px-2.5 py-0.5 rounded text-xs font-extrabold text-white shadow cursor-pointer whitespace-nowrap ${
                isPlaying
                  ? 'bg-rose-600 hover:bg-rose-500'
                  : 'bg-emerald-600 hover:bg-emerald-500'
              }`}
            >
              {isPlaying ? '■ Stop' : '▶ Play'}
            </button>

            <div
              className="inline-flex items-center gap-1 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-700"
              title="Playback Tempo in Beats Per Minute (40–240 BPM)"
            >
              <span className="text-[10px] font-bold uppercase text-slate-400">BPM:</span>
              <input
                type="number"
                min="40"
                max="240"
                value={tabState.bpm}
                onChange={e =>
                  onTabStateChange({
                    ...tabState,
                    bpm: Math.max(40, Math.min(240, parseInt(e.target.value, 10) || 100))
                  })
                }
                className="w-10 bg-transparent text-xs font-mono font-bold text-amber-300 text-center"
              />
            </div>

            <div
              className={`${mobileShowNoteTools ? 'inline-flex' : 'hidden sm:inline-flex'} rounded bg-slate-900 p-0.5 border border-slate-700 text-[10px]`}
              title="Practice Playback Speed Multiplier (scales BPM without altering score tempo)"
            >
              {([0.5, 0.75, 1.0] as const).map(spd => (
                <button
                  key={spd}
                  type="button"
                  data-testid={`tab-speed-${spd}`}
                  onClick={() => onPlaybackSpeedChange && onPlaybackSpeedChange(spd)}
                  className={`px-1.5 py-0.5 rounded-xs font-bold cursor-pointer ${
                    playbackSpeed === spd
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {spd === 1.0 ? '1x' : `${spd}x`}
                </button>
              ))}
            </div>
          </div>

          {/* Right: Studio Utilities (Unified MIDI Split Action, Export/Print, Maximize) */}
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <div className="inline-flex rounded border border-emerald-500/50 overflow-hidden">
              <button
                type="button"
                data-testid="upload-midi-file-btn"
                onClick={() => midiFileInputRef.current?.click()}
                title="Load a Standard MIDI File (.mid) and automatically parse it into playable Pedal Steel Tablature & Standard Notation"
                className="px-2 py-0.5 bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] font-bold cursor-pointer whitespace-nowrap"
              >
                📂 Load .MID
              </button>
              <button
                id="tabSamplesAndTimingBtn"
                data-pg-keep-pro="1"
                type="button"
                data-testid="tab-midi-samples-drawer-toggle"
                onClick={() => {
                  setShowMidiSamplesDrawer(prev => {
                    const next = !prev;
                    if (next) setShowFigureDrawer(false);
                    return next;
                  });
                }}
                title="Open MIDI Presets, Track Filter, Transpose & Downbeat Alignment Drawer"
                className={`pg-pro-only px-2 py-0.5 text-[10.5px] font-bold border-l border-emerald-400/40 transition-colors cursor-pointer whitespace-nowrap ${
                  showMidiSamplesDrawer || Boolean(loadedMidiBytes)
                    ? 'bg-emerald-950 text-emerald-300'
                    : 'bg-slate-900 text-emerald-300 hover:bg-slate-800'
                }`}
              >
                🎹 Samples &amp; Timing {showMidiSamplesDrawer ? '▴' : '▾'}
              </button>
            </div>

            <div className="inline-flex rounded border border-sky-500/50 overflow-hidden">
              <button
                type="button"
                onClick={onOpenPrintModal}
                title="Open Multi-Page Paginated Grand Staff & Tab Print Preview"
                className="px-2 py-0.5 bg-sky-950/70 hover:bg-sky-900/70 text-sky-200 text-[10.5px] font-bold cursor-pointer whitespace-nowrap"
              >
                🖨️ Print
              </button>
              <button
                type="button"
                data-testid="tab-export-menu-toggle"
                onClick={() => setShowExportMenu(prev => !prev)}
                title="More Export Options (.MID, ASCII Tab, Share Link)"
                className="px-1.5 py-0.5 bg-sky-900/80 hover:bg-sky-800 text-sky-200 text-[10px] font-bold border-l border-sky-500/40 cursor-pointer"
              >
                ▾
              </button>
            </div>

            {onToggleSheetView && (
              <button
                type="button"
                data-testid="tab-maximize-sheet-btn"
                onClick={onToggleSheetView}
                title="Stand Mode (F / Esc): Hide top chrome and Fretboard to fill the viewport with the Score Canvas"
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10.5px] font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                  isSheetView
                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow'
                    : 'bg-slate-900 text-amber-300 border-amber-500/40 hover:bg-slate-800'
                }`}
              >
                {isSheetView ? (
                  <span>✕ Exit Stand Mode (Esc)</span>
                ) : (
                  <>
                    <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                      <path d="M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10" />
                    </svg>
                    <span>Stand Mode</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Floating Export Dropdown Menu (Unclipped) */}
        {showExportMenu && (
          <div className="absolute right-3 top-10 w-44 rounded-lg bg-slate-950 border border-slate-700 shadow-2xl p-1.5 z-50 flex flex-col gap-1 text-[11px]">
            <button
              type="button"
              onClick={() => {
                onOpenPrintModal();
                setShowExportMenu(false);
              }}
              className="w-full text-left px-2.5 py-1.5 rounded hover:bg-slate-800 text-sky-300 font-bold cursor-pointer"
            >
              🖨️ Print / PDF Score
            </button>
            <button
              type="button"
              onClick={() => {
                onExportMidi();
                setShowExportMenu(false);
              }}
              className="w-full text-left px-2.5 py-1.5 rounded hover:bg-slate-800 text-indigo-300 font-bold cursor-pointer"
            >
              💾 Export .MID File
            </button>
            <button
              type="button"
              onClick={() => {
                handleCopyAscii();
                setShowExportMenu(false);
              }}
              className="w-full text-left px-2.5 py-1.5 rounded hover:bg-slate-800 text-emerald-300 font-bold cursor-pointer"
            >
              📋 Copy ASCII Tab
            </button>
            <button
              type="button"
              onClick={() => {
                onShareScore();
                setShowExportMenu(false);
              }}
              className="w-full text-left px-2.5 py-1.5 rounded hover:bg-slate-800 text-amber-300 font-bold cursor-pointer"
            >
              🔗 Copy Shareable Link
            </button>
          </div>
        )}

        {tabState.title && tabState.title.length > 45 && (
          <div
            data-testid="tab-song-title-full-banner"
            className="px-2.5 py-1 rounded bg-slate-900/90 border border-slate-800 text-[11px] font-bold text-amber-300 break-words whitespace-normal leading-snug"
          >
            📄 Active Score Title: <span className="text-white">{tabState.title}</span>
          </div>
        )}

        {/* ROW 2: Unified Note-Entry, Rhythm & Articulation Strip */}
        <div
          data-testid="tab-unified-entry-ribbon"
          className="pt-1.5 border-t border-slate-800/90 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5 text-[10px] min-h-[34px]"
        >
          {/* Group 1: Cursor Navigation & Step Entry Mode */}
          <div
            data-testid="mobile-tab-step-nudge-strip"
            className="flex flex-wrap items-center gap-1 min-w-0"
          >
            <div className="inline-flex items-center rounded bg-slate-900 border border-slate-700 overflow-hidden">
              <button
                type="button"
                data-testid="tab-nudge-prev-beat-btn"
                onClick={() => onStepClick(Math.max(0, tabState.cursorIdx - 1))}
                className="px-1 py-0.5 bg-slate-800 hover:bg-slate-700 font-extrabold text-slate-100 cursor-pointer"
                title="Previous Beat Column (ArrowLeft)"
              >
                ◀
              </button>
              <span
                className="px-1 py-0.5 text-amber-300 font-extrabold text-[10px] whitespace-nowrap border-x border-slate-700"
                title={`Active Step ${tabState.cursorIdx + 1} of ${tabState.steps.length}`}
              >
                {tabState.cursorIdx + 1}/{tabState.steps.length}
              </span>
              <button
                type="button"
                data-testid="tab-nudge-next-beat-btn"
                onClick={() => {
                  if (tabState.cursorIdx + 1 < tabState.steps.length) {
                    onStepClick(tabState.cursorIdx + 1);
                  } else {
                    handleNextBeat();
                  }
                }}
                className="px-1 py-0.5 bg-sky-600 hover:bg-sky-500 font-extrabold text-white cursor-pointer"
                title="Next Beat Column (ArrowRight / N)"
              >
                ▶
              </button>
            </div>

            {/* Explicit 2-Segment Toggle Pill for Stack vs Auto-Adv */}
            <div
              data-testid="tab-nudge-input-mode-btn"
              onClick={() =>
                onTabStateChange({
                  ...tabState,
                  inputMode: tabState.inputMode === 'auto' ? 'stack' : 'auto'
                })
              }
              title="Toggle between Stack Mode (chord building on current beat) and Auto-Advance Mode (melodic single-note entry)"
              className="inline-flex rounded bg-slate-900 p-0.5 border border-slate-700 text-[10px] cursor-pointer"
            >
              <span
                className={`px-1 py-0.5 rounded font-extrabold transition-colors ${
                  tabState.inputMode !== 'auto'
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Stack
              </span>
              <span
                className={`px-1 py-0.5 rounded font-extrabold transition-colors ${
                  tabState.inputMode === 'auto'
                    ? 'bg-emerald-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Auto-Adv
              </span>
            </div>

            <button
              type="button"
              onClick={handleCarryTiedBeat}
              className="px-1.5 py-0.5 rounded bg-emerald-600/90 hover:bg-emerald-500 text-[10px] font-extrabold text-white shadow cursor-pointer whitespace-nowrap"
              title="Copy current beat into the next beat column as Partial Ties (+Pedal Morph) (Key: T)"
            >
              Carry
            </button>

            <button
              type="button"
              data-testid="mobile-tab-note-tools-toggle-btn"
              onClick={() => setMobileShowNoteTools(prev => !prev)}
              className={`md:hidden px-2 py-0.5 rounded border font-extrabold text-[10px] cursor-pointer whitespace-nowrap ${
                mobileShowNoteTools
                  ? 'bg-sky-600/30 text-sky-200 border-sky-400'
                  : 'bg-slate-900 text-sky-300 border-slate-700'
              }`}
            >
              ⚙️ Note Tools {mobileShowNoteTools ? '▴' : '▾'}
            </button>
          </div>

          {/* Group 2: Compact Note Durations, Rest, Subdivisions & 16 Patterns Popover */}
          <div className={`${mobileShowNoteTools ? 'flex' : 'hidden md:flex'} flex-wrap items-center gap-1 min-w-0`}>
            {[
              { id: 'w', label: '1/1', tip: 'Whole Note (4 beats) — Key: 1' },
              { id: 'h', label: '1/2', tip: 'Half Note (2 beats) — Key: 2' },
              { id: 'q', label: '1/4', tip: 'Quarter Note (1 beat) — Key: 3' },
              { id: '8', label: '1/8', tip: 'Eighth Note (Single Flag, 1/2 beat) — Key: 4' },
              { id: '16', label: '1/16', tip: 'Sixteenth Note (Double Flag, 1/4 beat) — Key: 5' }
            ].map(dur => (
              <button
                key={dur.id}
                type="button"
                onClick={() => handleDurationChange(dur.id as any)}
                title={dur.tip}
                className={`px-1 py-0.5 rounded border text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer transition-colors whitespace-nowrap ${
                  activeStep?.type !== 'rest' && currentSelectedDur === dur.id
                    ? 'border-sky-400 bg-sky-600 text-white shadow'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <EngravedRhythmSvg
                  duration={dur.id as any}
                  dotted={Boolean(activeStep?.dotted ?? tabState.dotted)}
                  triplet={Boolean(activeStep?.triplet ?? tabState.triplet)}
                  width={11}
                  height={12}
                />
                <span>{dur.label}</span>
              </button>
            ))}

            <button
              type="button"
              data-testid="insert-rest-q-btn"
              onClick={() =>
                handleInsertRestDuration((activeStep?.duration || stickyDuration || 'q') as any)
              }
              title="Insert Rest (Key: R)"
              className={`px-1 py-0.5 rounded border text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer transition-colors whitespace-nowrap ${
                activeStep?.type === 'rest'
                  ? 'border-amber-400 bg-amber-600 text-slate-950 shadow'
                  : 'border-amber-500/30 bg-amber-950/20 text-amber-300 hover:bg-amber-950/40'
              }`}
            >
              <span>𝄽 Rest</span>
            </button>

            <button
              type="button"
              onClick={() => {
                pushSnapshot();
                const nextDotted = !Boolean(activeStep?.dotted ?? tabState.dotted);
                const nextSteps = [...tabState.steps];
                if (nextSteps[tabState.cursorIdx]) {
                  nextSteps[tabState.cursorIdx] = {
                    ...nextSteps[tabState.cursorIdx],
                    dotted: nextDotted
                  };
                }
                onTabStateChange({ ...tabState, dotted: nextDotted, steps: nextSteps });
              }}
              title="Dotted Duration (Key: .)"
              className={`px-1 py-0.5 rounded border text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                Boolean(activeStep?.dotted ?? tabState.dotted)
                  ? 'border-amber-400 bg-amber-500 text-slate-950'
                  : 'border-slate-700 bg-slate-900 text-slate-300'
              }`}
            >
              • Dot
            </button>

            <button
              type="button"
              onClick={() => {
                pushSnapshot();
                const nextTriplet = !Boolean(activeStep?.triplet ?? tabState.triplet);
                const nextSteps = [...tabState.steps];
                if (nextSteps[tabState.cursorIdx]) {
                  nextSteps[tabState.cursorIdx] = {
                    ...nextSteps[tabState.cursorIdx],
                    triplet: nextTriplet
                  };
                }
                onTabStateChange({ ...tabState, triplet: nextTriplet, steps: nextSteps });
              }}
              title="Triplet (Key: G)"
              className={`px-1 py-0.5 rounded border text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                Boolean(activeStep?.triplet ?? tabState.triplet)
                  ? 'border-amber-400 bg-amber-500 text-slate-950'
                  : 'border-slate-700 bg-slate-900 text-slate-300'
              }`}
            >
              ┌3┐ Trip
            </button>

            <button
              type="button"
              onClick={() => setBeamGroups(prev => !prev)}
              title="Toggle between Individual Stem Flags (1/8 = 1 flag, 1/16 = 2 flags) and Connected Beam Groups"
              className={`px-1 py-0.5 rounded border text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                beamGroups
                  ? 'border-sky-400 bg-sky-600/30 text-sky-200'
                  : 'border-slate-700 bg-slate-900 text-emerald-300'
              }`}
            >
              {beamGroups ? 'Beamed' : 'Flags'}
            </button>

            <button
              type="button"
              data-testid="toggle-rhythm-patterns-popover-btn"
              onClick={() => {
                setShowFigureDrawer(prev => {
                  const next = !prev;
                  if (next) setShowMidiSamplesDrawer(false);
                  return next;
                });
              }}
              className={`px-1.5 py-0.5 rounded border text-[10px] font-bold cursor-pointer whitespace-nowrap ${
                showFigureDrawer
                  ? 'bg-emerald-600 text-white border-emerald-400'
                  : 'bg-slate-900 text-emerald-300 border-emerald-500/40 hover:bg-slate-800'
              }`}
              title="Toggle 16 Engraved Rhythmic Figure Pattern Stamps"
            >
              𝅘𝅥𝅮 Patterns (16) {showFigureDrawer ? '▴' : '▾'}
            </button>

            <button
              type="button"
              onClick={() => {
                pushSnapshot();
                const nextSteps = [...tabState.steps];
                nextSteps.splice(tabState.cursorIdx + 1, 0, { type: 'bar' });
                onTabStateChange({
                  ...tabState,
                  steps: nextSteps,
                  cursorIdx: tabState.cursorIdx + 1
                });
              }}
              title="Insert Barline (Key: B)"
              className="px-1 py-0.5 rounded border border-sky-500/40 bg-sky-950/30 text-[10px] font-bold text-sky-300 cursor-pointer whitespace-nowrap"
            >
              | +Bar
            </button>
          </div>

          {/* Group 3: Segmented Articulation Strip, Per-Note Accidental Override Pills, Chord Input & Morph */}
          <div className={`${mobileShowNoteTools ? 'flex' : 'hidden md:flex'} flex-wrap items-center gap-1 min-w-0`}>
            <div className="inline-flex rounded bg-slate-900 p-0.5 border border-slate-700 text-[10px]">
              {[
                { id: 'pluck', label: 'Pluck', tip: 'Standard right-hand pick attack' },
                { id: 'slide', label: '/ Slide', tip: 'Bar Slide (Key: /)' },
                { id: 'bend', label: '↗ Bend', tip: 'Pedal/Lever Bend (Key: ^)' },
                { id: 'release', label: '↘ Rel', tip: 'Pedal/Lever Release (Key: v)' },
                { id: 'tie', label: 'Tie', tip: 'Partial Tie: Sustain stationary voice across beats (Key: T)' }
              ].map(art => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => onTabStateChange({ ...tabState, clickArt: art.id as any })}
                  title={art.tip}
                  className={`px-1 py-0.5 rounded font-bold cursor-pointer whitespace-nowrap ${
                    tabState.clickArt === art.id
                      ? 'bg-sky-600 text-white shadow-xs'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {art.label}
                </button>
              ))}
            </div>

            {/* Per-Note Accidental Override Pills (Relocated to Row 2 next to Pitch/Articulation controls) */}
            <div
              className="inline-flex rounded bg-slate-900 p-0.5 border border-slate-700 text-[10px]"
              title="Per-note accidental override when clicking a note onto the musical staff"
            >
              {(
                [
                  {
                    val: 'key' as const,
                    label: 'Key',
                    tip: `Follow Key Signature (${activeKeySpec.count}${
                      activeKeySpec.type === '#' ? '♯' : activeKeySpec.type === 'b' ? '♭' : ''
                    })`
                  },
                  { val: -1 as const, label: '♭', tip: 'Force Flat (♭) on clicked staff pitch' },
                  { val: 0 as const, label: '♮', tip: 'Force Natural (♮) on clicked staff pitch' },
                  { val: 1 as const, label: '♯', tip: 'Force Sharp (♯) on clicked staff pitch' }
                ]
              ).map(acc => (
                <button
                  key={String(acc.val)}
                  type="button"
                  data-testid={`staff-acc-mode-${acc.val}`}
                  onClick={() => setAccidentalInput(acc.val)}
                  title={acc.tip}
                  className={`px-1 py-0.5 rounded font-bold cursor-pointer ${
                    accidentalInput === acc.val
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {acc.label}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={activeStep?.chordLabel || ''}
              onChange={e => {
                const nextSteps = [...tabState.steps];
                if (nextSteps[tabState.cursorIdx]) {
                  nextSteps[tabState.cursorIdx] = {
                    ...nextSteps[tabState.cursorIdx],
                    chordLabel: e.target.value
                  };
                }
                onTabStateChange({ ...tabState, steps: nextSteps });
              }}
              title="Chord symbol displayed above the active beat column (e.g. G7)"
              placeholder="Chord (G7)"
              className="w-15 px-1 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] font-mono text-amber-300"
            />

            <button
              type="button"
              onClick={handleMorphPedals}
              title="Morph Tied Beat with Active Pedals (Key: M)"
              className="px-1 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-[10px] font-bold text-amber-300 cursor-pointer whitespace-nowrap"
            >
              Morph
            </button>
          </div>

          {/* Group 4: Compact Edit History */}
          <div className="flex flex-wrap items-center gap-1 min-w-0">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!history.length}
              title="Undo last tablature edit (Ctrl/Cmd+Z)"
              className="px-1 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-bold text-slate-300 disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              ↩
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={!redoStack.length}
              title="Redo last undone tablature edit (Ctrl/Cmd+Y)"
              className="px-1 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-bold text-slate-300 disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              ↪
            </button>
            <button
              type="button"
              data-testid="tab-nudge-delete-step-btn"
              onClick={handleDeleteStep}
              title="Delete Active Step (Key: Del)"
              className="px-1 py-0.5 rounded bg-rose-950/70 hover:bg-rose-900 border border-rose-500/50 text-[10px] font-bold text-rose-200 cursor-pointer whitespace-nowrap"
            >
              ⌫
            </button>
            <button
              type="button"
              onClick={handleClearAll}
              title="Clear the entire tablature staff and reset to beat 1"
              className="px-1 py-0.5 rounded bg-slate-900 hover:bg-rose-950/60 border border-slate-800 text-[10px] font-bold text-slate-400 hover:text-rose-300 cursor-pointer whitespace-nowrap"
            >
              Clear
            </button>
          </div>
        </div>

        {/* Calm 1-Line Empty State Prompt when no notes have been entered yet */}
        {!tabState.steps.some(s => s.type === 'note' && Object.keys(s.notes || {}).length > 0) && (
          <div
            data-testid="tab-writer-calm-empty-state"
            className="pt-1 border-t border-slate-800/70 text-[11px] font-mono text-slate-300"
          >
            Pick a note length, then tap strings on the neck—or click any tab box and type a fret number.
          </div>
        )}

        {/* Floating 4x4 Popover Grid for 16 Rhythm Figure Pattern Stamps (Zero Layout Shift) */}
        {showFigureDrawer && (
          <div
            data-testid="rhythm-patterns-floating-popover"
            className="absolute right-3 top-full mt-1 z-40 w-[min(94vw,680px)] p-2.5 rounded-xl bg-slate-950/98 border border-emerald-500/60 shadow-2xl grid grid-cols-2 sm:grid-cols-4 gap-1.5"
          >
            <div className="col-span-full flex items-center justify-between pb-1 mb-0.5 border-b border-slate-800 text-[10px] font-bold text-emerald-300">
              <span>𝅘𝅥𝅮 Stamp Engraved Rhythmic Figure at Step {tabState.cursorIdx + 1}</span>
              <button
                type="button"
                onClick={() => setShowFigureDrawer(false)}
                className="px-1.5 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
              >
                ✕ Close
              </button>
            </div>
            {RHYTHM_FIGURE_STAMPS.map(fig => (
              <button
                key={fig.id}
                type="button"
                onClick={() => {
                  handleStampRhythmFigureToTab(fig);
                  setShowFigureDrawer(false);
                }}
                className="flex items-center gap-1.5 px-2 py-1.5 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-sky-400 text-[10px] font-bold text-slate-200 cursor-pointer transition-colors text-left"
                title={`Stamp "${fig.label}" (${fig.description}) into the Tab Score at the active beat`}
              >
                <span className="text-sky-300 shrink-0">
                  <EngravedRhythmSvg figureId={fig.id} width={44} height={16} />
                </span>
                <span className="truncate">{fig.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* FLOATING POPOVER: 2-Column MIDI Samples & Downbeat Alignment Strip (Never shifts Grand Staff vertically) */}
        {showMidiSamplesDrawer && (
          <div
            data-testid="midi-samples-floating-popover"
            className="absolute left-2 right-2 top-full mt-1.5 z-40 p-3 rounded-xl bg-slate-950/98 backdrop-blur-md border border-emerald-500/50 shadow-2xl grid grid-cols-1 xl:grid-cols-2 gap-2.5 items-center font-mono text-[11px]"
          >
            {/* Left Column: Load & Audition Samples */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-emerald-400 mr-1">
                Load &amp; Audition:
              </span>
            <button
              type="button"
              onClick={() => midiFileInputRef.current?.click()}
              className="px-2 py-0.5 rounded bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-400/60 text-[10.5px] font-bold text-emerald-200 cursor-pointer"
            >
              📁 Upload .MID File
            </button>
            {(
              [
                { id: 'g_major_steel_lick', label: 'G Maj Steel Lick' },
                { id: 'c6_western_swing', label: 'C6 Swing 6ths' },
                { id: 'f_major_country_ballad', label: 'F Maj Ballad' },
                { id: 'wide_stretch_polyphonic', label: 'Wide-Stretch Pruning' },
                { id: 'full_160_measure_suite', label: '160-Bar Full Suite' }
              ] as const
            ).map(smp => (
              <button
                key={smp.id}
                type="button"
                data-testid={`sample-midi-${smp.id}`}
                onClick={() => handleLoadSampleMidiPreset(smp.id)}
                className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10.5px] font-bold text-sky-300 cursor-pointer"
              >
                {smp.label}
              </button>
            ))}
          </div>

          {/* Right Column: MIDI Timing & Downbeat Alignment (#midiImportAlignBar) */}
          {loadedMidiBytes && (
            <div
              id="midiImportAlignBar"
              data-testid="midi-import-align-bar"
              className="flex flex-wrap items-center justify-start xl:justify-end gap-1.5"
            >
              {/* Keep hidden meter select for automated test compatibility while Row 1 holds the single visible meter control */}
              <select
                aria-label="MIDI Meter Override"
                data-testid="midi-align-meter-select"
                value={tabState.timeSig || '4/4'}
                onChange={e => handleAdjustMidiPickupOrMeter(midiPickupBeats, e.target.value)}
                className="sr-only"
              >
                {SUPPORTED_TIME_SIGNATURES.map(ts => (
                  <option key={ts.value} value={ts.value}>
                    {ts.label}
                  </option>
                ))}
              </select>

              {loadedMidiTracks.length > 1 && (
                <select
                  aria-label="MIDI Track Filter"
                  value={String(selectedMidiTrack)}
                  onChange={e => {
                    const val =
                      e.target.value === 'all' ? 'all' : parseInt(e.target.value, 10);
                    applyMidiBytesToTab(
                      loadedMidiBytes,
                      loadedMidiFileName,
                      val,
                      midiTranspose
                    );
                  }}
                  className="px-1.5 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-300 font-bold text-[10.5px]"
                >
                  <option value="all">All Tracks</option>
                  {loadedMidiTracks.map(t => (
                    <option key={t.trackIdx} value={t.trackIdx}>
                      {t.name} ({t.noteCount}n)
                    </option>
                  ))}
                </select>
              )}

              <div className="inline-flex items-center gap-1 bg-slate-900 px-2 py-0.5 rounded border border-slate-700">
                <span className="text-[10px] text-slate-400">Transpose:</span>
                <select
                  aria-label="MIDI Transpose Semitones"
                  value={midiTranspose}
                  onChange={e => {
                    const tr = parseInt(e.target.value, 10) || 0;
                    applyMidiBytesToTab(
                      loadedMidiBytes,
                      loadedMidiFileName,
                      selectedMidiTrack,
                      tr
                    );
                  }}
                  className="bg-transparent text-amber-300 font-bold text-[10.5px]"
                >
                  {[-12, -7, -5, -2, 0, 2, 5, 7, 12].map(semi => (
                    <option key={semi} value={semi} className="bg-slate-900 text-white">
                      {semi > 0 ? `+${semi} st` : `${semi} st`}
                    </option>
                  ))}
                </select>
              </div>

              <span
                data-testid="midi-pickup-readout"
                className="px-2 py-0.5 rounded bg-slate-900 border border-amber-500/40 text-amber-300 font-bold text-[10.5px]"
              >
                Pickup: {midiPickupBeats === midiAutoDetectedPickup ? 'Auto' : `${midiPickupBeats}b`}
              </span>

              <div className="inline-flex rounded bg-slate-900 border border-slate-700 overflow-hidden text-[10px]">
                <button
                  type="button"
                  data-testid="midi-nudge-minus-eighth"
                  onClick={() => handleAdjustMidiPickupOrMeter(midiPickupBeats - 0.5)}
                  className="px-1.5 py-0.5 hover:bg-slate-800 text-slate-200 font-bold cursor-pointer border-r border-slate-800"
                  title="Shift Bar 1 earlier by 1/8 note (-0.5 beat pickup)"
                >
                  ◀ -1/8
                </button>
                <button
                  type="button"
                  data-testid="midi-nudge-minus-beat"
                  onClick={() => handleAdjustMidiPickupOrMeter(midiPickupBeats - 1)}
                  className="px-1.5 py-0.5 hover:bg-slate-800 text-slate-200 font-bold cursor-pointer border-r border-slate-800"
                  title="Shift Bar 1 earlier by 1 beat"
                >
                  -1 Beat
                </button>
                <button
                  type="button"
                  data-testid="midi-nudge-plus-beat"
                  onClick={() => handleAdjustMidiPickupOrMeter(midiPickupBeats + 1)}
                  className="px-1.5 py-0.5 hover:bg-slate-800 text-slate-200 font-bold cursor-pointer border-r border-slate-800"
                  title="Shift Bar 1 later by 1 beat (+1 beat pickup)"
                >
                  +1 Beat
                </button>
                <button
                  type="button"
                  data-testid="midi-nudge-plus-eighth"
                  onClick={() => handleAdjustMidiPickupOrMeter(midiPickupBeats + 0.5)}
                  className="px-1.5 py-0.5 hover:bg-slate-800 text-slate-200 font-bold cursor-pointer"
                  title="Shift Bar 1 later by 1/8 note (+0.5 beat pickup)"
                >
                  +1/8 ▶
                </button>
              </div>

              <button
                type="button"
                data-testid="midi-set-measure1-downbeat-btn"
                onClick={handleSetCursorBeatAsMeasure1Downbeat}
                className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold shadow cursor-pointer text-[10.5px]"
                title="Treat all notes before the currently selected beat as Measure 0 (Pickup) and anchor Measure 1 Beat 1 at the active cursor"
              >
                🎯 Set Beat as Bar 1
              </button>
              <button
                type="button"
                onClick={() => setShowMidiSamplesDrawer(false)}
                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-300 font-bold text-[10px] cursor-pointer ml-auto"
              >
                ✕ Close
              </button>
            </div>
          )}
        </div>
      )}
      </div>

      {/* TIER 3 — UNIFIED SYNCHRONIZED SCORE CANVAS (Single 40px Header + Grand Staff + Tablature Matrix + Docked Voice Inspector) */}
      <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden shadow-lg">
        {/* Single Unified 40px Score Canvas Header Bar */}
        {renderVoiceAndErgonomicControlsBar()}

        {viewLayoutMode === 'page' && activePageObj ? (
          <div data-testid="tab-paginated-view" className="p-3 space-y-3">
            {/* Page Navigation Bar */}
            <div className="p-2.5 rounded-lg bg-slate-900/95 border border-amber-500/40 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
              <div className="flex items-center gap-2">
                <span
                  data-testid="tab-page-indicator"
                  className="px-2.5 py-1 rounded bg-amber-500 text-slate-950 font-black uppercase tracking-wider"
                >
                  Page {clampedPageIdx + 1} of {totalPages}
                </span>
                <span className="text-slate-300 text-[11px]">
                  Showing 4-Bar Stacked Systems (Measures {(activePageObj.systems[0]?.startMeasureIdx ?? 0) + 1}–
                  {(activePageObj.systems[activePageObj.systems.length - 1]?.endMeasureIdx ?? 0) + 1})
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="tab-prev-page-btn"
                  disabled={clampedPageIdx <= 0}
                  onClick={() => setCurrentPageIdx(p => Math.max(0, p - 1))}
                  className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 font-bold text-slate-200 cursor-pointer"
                >
                  ← Previous Page
                </button>
                <button
                  type="button"
                  data-testid="tab-next-page-btn"
                  disabled={clampedPageIdx >= totalPages - 1}
                  onClick={() => setCurrentPageIdx(p => Math.min(totalPages - 1, p + 1))}
                  className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 font-bold text-slate-200 cursor-pointer"
                >
                  Next Page →
                </button>
              </div>
            </div>

            {isStaffVisible && (
              <StandardStaffEngraver
                beats={engravedConversion.beats}
                psg={psg}
                timeSig={tabState.timeSig || '4/4'}
                keySignatureRoot={tabKeyRoot}
                clefMode={staffClefMode}
                preferFlats={preferFlats}
                activeBeatIdx={activePlayingEngravedBeatIdx}
                selectedBeatIdx={selectedEngravedBeatIdx}
                selectedBeatRange={clampedBeatRange}
                rangeSelectMode={rangeSelectMode}
                accidentalInput={accidentalInput}
                interactive={true}
                voiceColorCoding={voiceColorCoding}
                showErgonomicWarnings={true}
                onSelectBeat={(beatIdx, isShift) => {
                  if (isShift || rangeSelectMode) {
                    handleSelectOrRangeBeat(beatIdx, true);
                    return;
                  }
                  const stepIdx = engravedConversion.beatToStepIdx[beatIdx];
                  if (stepIdx !== undefined) {
                    onStepClick(stepIdx);
                  }
                }}
                onToggleStaffPitchOnBeat={handleToggleStaffPitchOnBeat}
              />
            )}

            {/* Stacked 4-Bar Systems for Active Page */}
            {isTabVisible &&
              (() => {
                let runningSysStepOffset = pageStartGlobalStepIdx;
                return activePageObj.systems.map((sys, sysLocalIdx) => {
                  const sysStartStepIdx = sys.startStepIdx ?? runningSysStepOffset;
                  runningSysStepOffset += sys.steps.length;
                  return (
                    <div
                      key={sys.systemIndex ?? sysLocalIdx}
                      className="rounded-xl border border-slate-800 bg-slate-950 p-2.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between text-[10.5px] font-mono text-slate-400 border-b border-slate-800/80 pb-1">
                        <span className="font-bold text-amber-300">
                          System {(sys.systemIndex ?? sysLocalIdx) + 1} · Measures {(sys.startMeasureIdx ?? 0) + 1}–{(sys.endMeasureIdx ?? 0) + 1}
                        </span>
                        <span>{sys.steps.filter(s => s.type !== 'bar').length} beats</span>
                      </div>
                      <div className="overflow-x-auto studio-scroll">
                        <div className="inline-flex items-stretch min-w-full font-mono text-xs">
                          <div className="sticky left-0 z-10 w-[146px] min-w-[146px] max-w-[146px] bg-slate-950/95 backdrop-blur-xs pr-2.5 border-r border-slate-800 flex flex-col shrink-0 select-none">
                            <div className="h-6 flex items-center justify-end text-[9.5px] font-bold text-slate-500">
                              CHORD
                            </div>
                            {rhythmEnabled && (
                              <div className="h-9 flex items-center justify-end border-b border-slate-800/70 mb-0.5 text-[9.5px] font-bold text-sky-400">
                                RHYTHM
                              </div>
                            )}
                            {Array.from({ length: numStrings }, (_, s) => (
                              <div
                                key={s}
                                className="tab-string-line h-6 flex items-center justify-end gap-1.5 text-[10px] font-bold text-slate-400"
                              >
                                <span className="text-slate-500">S{s + 1}</span>
                                <span className="text-amber-300/90 w-7 text-right">{psg.notes[s]}</span>
                              </div>
                            ))}
                          </div>
                          {sys.steps.map((st, localIdx) =>
                            renderStepColumn(st, sysStartStepIdx + localIdx)
                          )}
                        </div>
                      </div>
                    </div>
                  );
                });
              })()}
          </div>
        ) : (
          /* SHARED SYNCHRONIZED HORIZONTAL SCROLL CONTAINER (#unifiedScoreScrollContainer) */
          <div
            id="unifiedScoreScrollContainer"
            data-testid="unified-score-scroll-container"
            ref={tabScrollRef}
            onScroll={e => {
              if (isVirtualized) {
                const sl = (e.currentTarget as HTMLDivElement).scrollLeft;
                setTabScrollColIdx(Math.max(0, Math.floor(sl / 64)));
              }
            }}
            className="studio-scroll overflow-x-auto bg-slate-950"
          >
            <div
              style={{ minWidth: `${Math.max(760, stepColumnLayout.totalWidth + 24)}px` }}
              className="flex flex-col"
            >
              {/* Top Half: Standard Staff Engraver locked 1:1 to Tablature Beat & Barline Columns */}
              {isStaffVisible && (
                <div className="border-b border-slate-800/90">
                  <StandardStaffEngraver
                    beats={engravedConversion.beats}
                    psg={psg}
                    timeSig={tabState.timeSig || '4/4'}
                    keySignatureRoot={tabKeyRoot}
                    clefMode={staffClefMode}
                    preferFlats={preferFlats}
                    activeBeatIdx={activePlayingEngravedBeatIdx}
                    selectedBeatIdx={selectedEngravedBeatIdx}
                    selectedBeatRange={clampedBeatRange}
                    rangeSelectMode={rangeSelectMode}
                    accidentalInput={accidentalInput}
                    interactive={true}
                    voiceColorCoding={voiceColorCoding}
                    showErgonomicWarnings={true}
                    disableInternalScroll={true}
                    columnWidth={NOTE_STEP_COL_WIDTH}
                    fixedHeaderWidth={UNIFIED_LEFT_HEADER_WIDTH}
                    customBeatXPositions={stepColumnLayout.beatXPositions}
                    customBarXPositions={stepColumnLayout.barXPositions}
                    customTotalWidth={stepColumnLayout.totalWidth}
                    onSelectBeat={(beatIdx, isShift) => {
                      if (isShift || rangeSelectMode) {
                        handleSelectOrRangeBeat(beatIdx, true);
                        return;
                      }
                      const stepIdx = engravedConversion.beatToStepIdx[beatIdx];
                      if (stepIdx !== undefined) {
                        onStepClick(stepIdx);
                      } else {
                        pushSnapshot();
                        const nextSteps = [...tabState.steps];
                        const missingBeats = beatIdx - engravedConversion.beatToStepIdx.length + 1;
                        for (let i = 0; i < missingBeats; i++) {
                          nextSteps.push({
                            type: 'note',
                            duration: stickyDuration,
                            dotted: Boolean(tabState.dotted),
                            triplet: Boolean(tabState.triplet),
                            chordLabel: '',
                            notes: {}
                          });
                        }
                        commitSteps(nextSteps, nextSteps.length - 1, undefined, {
                          duration: stickyDuration
                        });
                      }
                    }}
                    onToggleStaffPitchOnBeat={handleToggleStaffPitchOnBeat}
                  />
                </div>
              )}

              {/* Bottom Half: 10/12-String Pedal Steel Tablature Matrix */}
              {isTabVisible && (
                <div className="inline-flex items-stretch min-w-full font-mono text-xs py-1.5">
                  {/* Left String Header Column (146px Sticky on Horizontal Scroll — Matches Staff Header) */}
                  <div className="sticky left-0 z-10 w-[146px] min-w-[146px] max-w-[146px] bg-slate-950/95 backdrop-blur-xs pr-3 border-r border-slate-800 flex flex-col shrink-0 select-none">
                    <div className="h-6 flex items-center justify-end text-[9.5px] font-bold text-slate-500">
                      CHORD
                    </div>
                    {rhythmEnabled && (
                      <div className="h-9 flex items-center justify-end border-b border-slate-800/70 mb-0.5 text-[9.5px] font-bold text-sky-400">
                        RHYTHM
                      </div>
                    )}
                    {Array.from({ length: numStrings }, (_, s) => (
                      <div
                        key={s}
                        className="tab-string-line h-6 flex items-center justify-end gap-2 text-[10px] font-bold text-slate-400"
                      >
                        <span className="text-slate-500">S{s + 1}</span>
                        <span className="text-amber-300/90 w-8 text-right">{psg.notes[s]}</span>
                      </div>
                    ))}
                  </div>

                  {leftSpacerPx > 0 && (
                    <div style={{ width: `${leftSpacerPx}px` }} className="shrink-0" />
                  )}
                  {visibleTabSteps.map((step, localIdx) =>
                    renderStepColumn(step, virtStartIdx + localIdx)
                  )}
                  {rightSpacerPx > 0 && (
                    <div style={{ width: `${rightSpacerPx}px` }} className="shrink-0" />
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Bottom Bezel: Docked 1-Line Active-Beat Voice & Ergonomic Inspector (Zero Layout Shift) */}
        <div
          data-testid="active-beat-ergonomic-inspector"
          className="px-3 py-1.5 bg-slate-900/95 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 font-mono text-xs min-h-[38px]"
        >
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`px-2 py-0.5 rounded font-extrabold text-[10.5px] border ${
                activeStep &&
                activeStep.type === 'note' &&
                ((activeStep.droppedVoices && activeStep.droppedVoices.length > 0) ||
                  activeStep.ergonomicReason)
                  ? useRawUnpruned
                    ? 'bg-rose-950/80 border-rose-500/60 text-rose-300'
                    : 'bg-amber-950/80 border-amber-500/60 text-amber-300'
                  : 'bg-emerald-950/60 border-emerald-500/50 text-emerald-300'
              }`}
            >
              {activeStep &&
              activeStep.type === 'note' &&
              ((activeStep.droppedVoices && activeStep.droppedVoices.length > 0) ||
                activeStep.ergonomicReason)
                ? useRawUnpruned
                  ? '⚠ Stretch Conflict'
                  : '✂ Pruned'
                : '✓ Feasible Grip'}
            </span>

            {!activeStep ||
            activeStep.type !== 'note' ||
            !Object.keys(activeStep.notes || {}).length ? (
              <span className="text-[11px] text-slate-400">
                Click any fretboard cell, staff line, or tab cell (type 0–24) to enter notes.
              </span>
            ) : (
              <div className="flex items-center gap-1.5 flex-wrap">
                {Object.entries(
                  useRawUnpruned && activeStep.rawNotes ? activeStep.rawNotes : activeStep.notes
                ).map(([sIdxStr, nInfo]) => {
                  const sIdx = parseInt(sIdxStr, 10);
                  const isTiedOrBent = nInfo.tie || (nInfo.art && nInfo.art !== 'pluck');
                  const soundingMidi = getTabNoteSoundingMidi(
                    psg,
                    sIdx,
                    nInfo.fret,
                    nInfo.mechs
                  );
                  const pitchLabel = new Note(soundingMidi).getNameWithOctave(preferFlats);
                  const vColor =
                    VOICE_COLOR_PALETTE[
                      Math.min(VOICE_COLOR_PALETTE.length - 1, Math.max(0, nInfo.voiceIndex ?? 0))
                    ];
                  const curArtLabel = nInfo.tie
                    ? 'Tie'
                    : nInfo.art === 'slide'
                    ? 'Slide'
                    : nInfo.art === 'bend'
                    ? 'Bend'
                    : nInfo.art === 'release'
                    ? 'Release'
                    : 'Pluck';
                  return (
                    <div
                      key={sIdx}
                      className="inline-flex items-center rounded border border-slate-700 overflow-hidden"
                      style={voiceColorCoding ? { borderColor: vColor.hex } : undefined}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          pushSnapshot();
                          const order = ['pluck', 'tie', 'bend', 'release', 'slide'];
                          const curArt = nInfo.tie ? 'tie' : nInfo.art || 'pluck';
                          const nextArt = order[(order.indexOf(curArt) + 1) % order.length];
                          const nextSteps = [...tabState.steps];
                          const curr = { ...nextSteps[tabState.cursorIdx] };
                          curr.notes = {
                            ...curr.notes,
                            [sIdx]: {
                              ...nInfo,
                              art: nextArt,
                              tie: nextArt === 'tie'
                            }
                          };
                          nextSteps[tabState.cursorIdx] = curr;
                          onTabStateChange({ ...tabState, steps: nextSteps });
                        }}
                        title={`String ${sIdx + 1} (${pitchLabel} · ${vColor.label}): Click to cycle articulation (Pluck, Partial Tie, Pedal Bend, Release, Slide)`}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10.5px] font-mono font-bold cursor-pointer ${
                          isTiedOrBent
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                        }`}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: vColor.hex }}
                        />
                        <span>
                          {vColor.shortLabel} S{sIdx + 1}: {formatTabNoteCell(nInfo)} ({pitchLabel}) · {curArtLabel}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCycleVoicePosition(sIdx)}
                        title={`Cycle to an alternative playable String/Fret/Pedal position on the copedent that produces ${pitchLabel}`}
                        className="px-1.5 py-0.5 bg-slate-950 hover:bg-sky-900/60 text-sky-300 text-[10px] font-mono font-bold border-l border-slate-700 cursor-pointer"
                      >
                        ⇄ Pos
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <details className="relative shrink-0 hidden sm:block">
            <summary className="list-none px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] font-mono font-bold text-slate-300 cursor-pointer select-none">
              ⌨ Keys ▾
            </summary>
            <div className="absolute right-0 bottom-full mb-1.5 w-64 p-2.5 rounded-lg bg-slate-950 border border-slate-700 shadow-2xl text-[10.5px] font-mono text-slate-300 z-40 space-y-1">
              <div className="font-bold text-amber-300 uppercase text-[10px]">Tab Matrix Shortcuts</div>
              <div><strong className="text-white">0–24</strong> Type Fret Number</div>
              <div><strong className="text-white">P / A / B / C</strong> Toggle Pedal/Lever Pull</div>
              <div><strong className="text-white">/ ^ T</strong> Cycle Slide, Bend, Tie</div>
              <div><strong className="text-white">⌫ / Del</strong> Clear Selected Cell</div>
            </div>
          </details>
        </div>
      </div>
    </div>
  );
};

export function bindPixelPerfectStaffToTabLock(
  renderGrandStaffAtExactX: (beatXMap: Record<number, number>) => void
) {
  const scrollContainer = document.getElementById('unifiedScoreScrollContainer');
  if (!scrollContainer || typeof ResizeObserver === 'undefined') return () => {};

  const syncColumns = () => {
    const containerRect = scrollContainer.getBoundingClientRect();
    const tabCols = scrollContainer.querySelectorAll<HTMLElement>('[data-beat-idx], [data-step-idx]');
    const beatXMap: Record<number, number> = {};
    tabCols.forEach(col => {
      const idx = Number(col.dataset.beatIdx ?? col.dataset.stepIdx);
      const r = col.getBoundingClientRect();
      beatXMap[idx] = r.left - containerRect.left + r.width / 2 + scrollContainer.scrollLeft;
    });
    renderGrandStaffAtExactX(beatXMap);
  };

  const ro = new ResizeObserver(syncColumns);
  ro.observe(scrollContainer);
  window.addEventListener('resize', syncColumns);
  return () => {
    ro.disconnect();
    window.removeEventListener('resize', syncColumns);
  };
}

