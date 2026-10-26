import React from 'react';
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
  onToggleSheetView
}) => {
  const [history, setHistory] = React.useState<string[]>([]);
  const [redoStack, setRedoStack] = React.useState<string[]>([]);
  const [beamGroups, setBeamGroups] = React.useState<boolean>(true);
  const [showFigureDrawer, setShowFigureDrawer] = React.useState<boolean>(false);
  const [staffClefMode, setStaffClefMode] = React.useState<StaffClefMode>('grand');
  const [accidentalInput, setAccidentalInput] = React.useState<StaffAccidentalInputMode>('key');
  const [viewLayoutMode, setViewLayoutMode] = React.useState<'scroll' | 'page'>('scroll');
  const [currentPageIdx, setCurrentPageIdx] = React.useState<number>(0);
  const tabScrollRef = React.useRef<HTMLDivElement | null>(null);
  const [tabScrollColIdx, setTabScrollColIdx] = React.useState<number>(0);
  const [mobileShowGrandStaff, setMobileShowGrandStaff] = React.useState<boolean>(false);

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

  // Intuitive Tab Writer Keyboard Shortcuts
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

      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const prevIdx = Math.max(0, tabState.cursorIdx - 1);
        onStepClick(prevIdx);
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (tabState.cursorIdx + 1 < tabState.steps.length) {
          onStepClick(tabState.cursorIdx + 1);
        } else {
          handleNextBeat();
        }
        return;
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

  // Reusable Section Range & Chart Stamp Bar (Collapsible)
  const renderSectionSelectionAndStampBar = () => {
    const startB = clampedBeatRange ? clampedBeatRange.startBeatIdx : 0;
    const endB = clampedBeatRange
      ? clampedBeatRange.endBeatIdx
      : Math.max(0, totalBeatsCount - 1);
    const isExpanded = rangeSelectMode || Boolean(clampedBeatRange);

    return (
      <div className="p-2 rounded-lg bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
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
            data-testid="toggle-range-select-btn"
            title="Toggle Section Selection Mode: Click start and end beats on the Staff or Tab (or Shift+Click any beat) to highlight a section for stamping to Chart Writer"
            className={`px-2.5 py-1 rounded font-bold border cursor-pointer transition-colors ${
              isExpanded
                ? 'bg-emerald-600 text-white border-emerald-400 shadow'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-emerald-500/60'
            }`}
          >
            ✂ {clampedBeatRange ? `Selected: B${startB + 1}–B${endB + 1}` : 'Select Section'}
          </button>

          {isExpanded && (
            <>
              <div className="inline-flex items-center gap-1 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                <span className="text-[10px] text-slate-400">From:</span>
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
                  className="bg-transparent text-emerald-300 font-bold text-[11px] cursor-pointer"
                >
                  {Array.from({ length: totalBeatsCount }, (_, i) => (
                    <option key={i} value={i} className="bg-slate-900 text-white">
                      Beat {i + 1}
                    </option>
                  ))}
                </select>
                <span className="text-slate-500">→</span>
                <span className="text-[10px] text-slate-400">To:</span>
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
                  className="bg-transparent text-emerald-300 font-bold text-[11px] cursor-pointer"
                >
                  {Array.from({ length: totalBeatsCount }, (_, i) => (
                    <option key={i} value={i} className="bg-slate-900 text-white">
                      Beat {i + 1}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() =>
                  setSelectedBeatRange({
                    startBeatIdx: 0,
                    endBeatIdx: Math.max(0, totalBeatsCount - 1)
                  })
                }
                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold cursor-pointer"
                title="Select all beats in the score"
              >
                All
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedBeatRange(null);
                  setRangeSelectMode(false);
                  setRangeAnchorBeatIdx(null);
                }}
                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-rose-950/60 text-slate-400 hover:text-rose-300 text-[10px] font-bold cursor-pointer"
                title="Clear section range selection"
              >
                Clear
              </button>
            </>
          )}
        </div>

        {/* Chart Destination, Layer Selector & Stamp Action */}
        {onSendToChart && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {/* Explicit Stamp Layer Selector (𝄞 Notation Only | ⌗ Tab Only | 𝄞+⌗ Both) */}
            <div
              className="inline-flex rounded bg-slate-950 p-0.5 border border-slate-700 text-[10px]"
              role="group"
              aria-label="Stamp Layer Selector"
            >
              {(
                [
                  { id: 'notation', label: '𝄞 Engraved Notation Only' },
                  { id: 'tab', label: '⌗ Pedal Steel Tab Only' },
                  { id: 'both', label: '𝄞+⌗ Both' }
                ] as const
              ).map(lOpt => (
                <button
                  key={lOpt.id}
                  type="button"
                  data-testid={`tab-stamp-layer-${lOpt.id}`}
                  onClick={() => setStampLayerMode(lOpt.id)}
                  className={`px-2 py-0.5 rounded font-bold cursor-pointer transition-colors ${
                    stampLayerMode === lOpt.id
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {lOpt.label}
                </button>
              ))}
            </div>

            {isExpanded && (
              <>
                <select
                  aria-label="Chart Stamp Destination"
                  data-testid="chart-stamp-target-select"
                  value={chartTargetSpec}
                  onChange={e => setChartTargetSpec(e.target.value)}
                  title="Choose which Chart Writer Measure or Row to stamp this notation/tab section into"
                  className="p-1 rounded bg-slate-950 border border-slate-700 text-[10.5px] text-amber-300 font-bold max-w-[230px]"
                >
                  {chartDestinationOptions.map(opt => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={customStampLabel}
                  onChange={e => setCustomStampLabel(e.target.value)}
                  placeholder={
                    clampedBeatRange
                      ? `Label (B${startB + 1}–B${endB + 1} Lick)`
                      : 'Lick Label (optional)'
                  }
                  className="w-36 p-1 rounded bg-slate-950 border border-slate-700 text-[10.5px] text-white"
                />
              </>
            )}
            <button
              type="button"
              data-testid="stamp-selection-to-chart-btn"
              onClick={handleStampSelectionToChart}
              title="Open Universal Stamp Target Picker to place this phrase on the Chart"
              className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-[11px] font-extrabold text-slate-950 shadow cursor-pointer"
            >
              {clampedBeatRange
                ? `+ Stamp B${startB + 1}–B${endB + 1} to Chart`
                : '+ Stamp to Chart'}
            </button>
          </div>
        )}
      </div>
    );
  };

  // Reusable Multi-Voice Separation, Color-Coding & Ergonomic Pruning Bar
  const renderVoiceAndErgonomicControlsBar = () => {
    return (
      <div
        data-testid="voice-and-ergonomic-toolbar"
        className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono"
      >
        {/* Multi-Voice Separation & Color-Coding Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[10px] font-bold uppercase text-sky-400 mr-0.5">
            Voice Separation:
          </span>
          <button
            type="button"
            data-testid="voice-filter-all"
            onClick={() => setVoiceFilter('all')}
            className={`px-2 py-0.5 rounded font-bold border cursor-pointer transition-colors ${
              voiceFilter === 'all'
                ? 'bg-sky-600 text-white border-sky-400 shadow'
                : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-sky-500/50'
            }`}
          >
            All Voices
          </button>
          {VOICE_COLOR_PALETTE.map(vc => (
            <button
              key={vc.voiceIdx}
              type="button"
              data-testid={`voice-filter-${vc.voiceIdx}`}
              onClick={() => setVoiceFilter(vc.voiceIdx as VoiceFilterOption)}
              title={`Isolate ${vc.label} across both Standard Staff Notation and Pedal Steel Tablature`}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-bold border cursor-pointer transition-colors ${
                voiceFilter === vc.voiceIdx
                  ? 'bg-slate-800 text-white border-white shadow'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-600'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: vc.hex }}
              />
              <span>{vc.shortLabel}</span>
            </button>
          ))}

          <button
            type="button"
            data-testid="toggle-voice-colors-btn"
            onClick={() => setVoiceColorCoding(prev => !prev)}
            title="Toggle distinct per-voice color highlighting across both Staff Notation and Tablature"
            className={`px-2 py-0.5 rounded font-bold border cursor-pointer ${
              voiceColorCoding
                ? 'bg-indigo-600/30 text-indigo-200 border-indigo-400/60'
                : 'bg-slate-950 text-slate-400 border-slate-800'
            }`}
          >
            🎨 Voice Colors: {voiceColorCoding ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Ergonomic Priority Pruning vs Raw Unpruned Toggle */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[10px] font-bold uppercase text-amber-400">
            Ergonomic Solver:
          </span>
          <div className="inline-flex rounded bg-slate-950 p-0.5 border border-slate-700 text-[10.5px]">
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
              className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                !useRawUnpruned
                  ? 'bg-emerald-600 text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              ✓ Playable Fit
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
              className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                useRawUnpruned
                  ? 'bg-rose-600 text-white shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              ⚠ Raw MIDI
              {ergonomicScoreSummary.unplayableRawCount > 0
                ? ` (${ergonomicScoreSummary.unplayableRawCount})`
                : ''}
            </button>
          </div>
        </div>
      </div>
    );
  };

  const renderModule = (modId: string, modIdx: number) => {
    const commonProps = {
      id: modId,
      isCollapsed: Boolean(layout.collapsed[modId]),
      isDragging: layout.draggedId === modId,
      isDragOver: layout.dragOverId === modId,
      canMoveUp: modIdx > 0,
      canMoveDown: modIdx < layout.order.length - 1,
      onToggleCollapse: () => layout.toggleCollapse(modId),
      onMoveUp: () => layout.moveSection(modId, 'up'),
      onMoveDown: () => layout.moveSection(modId, 'down'),
      onDragStart: layout.handleDragStart,
      onDragOver: layout.handleDragOver,
      onDrop: layout.handleDrop
    };

    if (modId === 'articulation_and_rhythm') {
      return (
        <ModularSection
          key={modId}
          {...commonProps}
          title="Rhythm & Articulation"
        >
          <div className="space-y-3">
            {/* Articulation & Chord/Barline Toolbar */}
            <div className="p-3 console-well flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap font-mono">
                <span
                  className="text-xs font-semibold text-amber-400 mr-1"
                  title="Select the articulation applied when clicking notes onto the tablature or standard staff"
                >
                  Articulation:
                </span>
                {[
                  { id: 'pluck', label: 'Pluck', tip: 'Standard right-hand pick attack' },
                  { id: 'slide', label: 'Slide (/)', tip: 'Tone-bar glissando slide into or out of the fret' },
                  { id: 'bend', label: 'Pedal Bend (^)', tip: 'Engage floor pedal or knee lever while string is ringing' },
                  { id: 'release', label: 'Release (v)', tip: 'Release engaged pedal or knee lever back to open pitch' },
                  { id: 'tie', label: 'Partial Tie', tip: 'Sustain stationary voice across beats while other strings move' }
                ].map(art => (
                  <button
                    key={art.id}
                    type="button"
                    onClick={() => onTabStateChange({ ...tabState, clickArt: art.id as any })}
                    title={art.tip}
                    className={`px-2.5 py-1 rounded-md text-xs font-bold border cursor-pointer ${
                      tabState.clickArt === art.id
                        ? 'bg-sky-600 text-white border-sky-400 shadow-xs'
                        : 'bg-slate-800 text-slate-300 border-slate-700'
                    }`}
                  >
                    {art.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap font-mono">
                {!rhythmEnabled && (
                  <>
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
                      title="Chord symbol or annotation displayed above the active beat column"
                      placeholder="Chord Label (e.g. G7)"
                      className="w-36 p-1 rounded bg-slate-900 border border-slate-700 text-xs font-mono text-amber-300"
                    />
                    <button
                      type="button"
                      onClick={handleMorphPedals}
                      title="Apply your currently latched pedals/levers in Bay 2 to the notes in the active beat column"
                      className="px-2 py-1 rounded-sm bg-amber-500/20 border border-amber-500/40 text-[11px] font-mono font-bold text-amber-300 cursor-pointer"
                    >
                      MORPH PEDALS
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        pushSnapshot();
                        const nextSteps = [...tabState.steps];
                        nextSteps.splice(tabState.cursorIdx + 1, 0, { type: 'bar' });
                        onTabStateChange({ ...tabState, steps: nextSteps, cursorIdx: tabState.cursorIdx + 1 });
                      }}
                      title="Insert a Measure Barline (|) after the active beat"
                      className="px-2.5 py-1 rounded border border-sky-500/40 bg-sky-950/30 text-xs font-bold text-sky-300 cursor-pointer"
                    >
                      | + Bar
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={!history.length}
                  title="Undo last tablature edit"
                  className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-300 disabled:opacity-40 cursor-pointer"
                >
                  ← Undo
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={!redoStack.length}
                  title="Redo last undone tablature edit"
                  className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-300 disabled:opacity-40 cursor-pointer"
                >
                  Redo →
                </button>
              </div>
            </div>

            {/* Engraved Rhythmic Duration, Authentic Rests, Subdivisions & Figure Stamps Row */}
            {rhythmEnabled && (
              <div className="space-y-2.5 p-3 rounded-xl bg-slate-950 border border-slate-800">
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-end">
                  {/* Note Durations with real single/double flags */}
                  <div className="xl:col-span-4">
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[10px] font-bold uppercase text-amber-400">
                        Note Durations (Keys: 1–5)
                      </label>
                      <span className="text-[9.5px] font-mono text-slate-400">
                        1/8 = 1 Flag · 1/16 = 2 Flags
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {[
                        { id: 'w', label: '1/1 (1)', tip: 'Whole Note (4 beats) — Shortcut: 1' },
                        { id: 'h', label: '1/2 (2)', tip: 'Half Note (2 beats) — Shortcut: 2' },
                        { id: 'q', label: '1/4 (3)', tip: 'Quarter Note (1 beat) — Shortcut: 3' },
                        { id: '8', label: '1/8 (4)', tip: 'Eighth Note (Single Flag, 1/2 beat) — Shortcut: 4' },
                        { id: '16', label: '1/16 (5)', tip: 'Sixteenth Note (Double Flag, 1/4 beat) — Shortcut: 5' }
                      ].map(dur => {
                        const isStepPopulated =
                          activeStep?.type === 'note' &&
                          Object.keys(activeStep.notes || {}).length > 0;
                        const currentSelectedDur = isStepPopulated
                          ? activeStep?.duration || stickyDuration
                          : stickyDuration;
                        return (
                          <button
                            key={dur.id}
                            type="button"
                            onClick={() => handleDurationChange(dur.id as any)}
                            title={dur.tip}
                            className={`py-1 px-1 rounded-md border text-[10.5px] font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                              activeStep?.type !== 'rest' && currentSelectedDur === dur.id
                                ? 'border-sky-400 bg-sky-600 text-white shadow'
                                : 'border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800'
                            }`}
                          >
                            <EngravedRhythmSvg
                              duration={dur.id as any}
                              dotted={Boolean(activeStep?.dotted ?? tabState.dotted)}
                              triplet={Boolean(activeStep?.triplet ?? tabState.triplet)}
                              width={26}
                              height={24}
                            />
                            <span>{dur.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Single Rest Button (Uses Active Note Duration) */}
                  <div className="xl:col-span-2">
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[10px] font-bold uppercase text-amber-300">
                        Rest (Key: R)
                      </label>
                    </div>
                    <button
                      type="button"
                      data-testid="insert-rest-q-btn"
                      onClick={() =>
                        handleInsertRestDuration(
                          (activeStep?.duration || stickyDuration || 'q') as any
                        )
                      }
                      title="Insert or toggle a Rest using the currently selected note duration (Shortcut: R)"
                      className={`w-full py-1 px-2 rounded-md border text-[10.5px] font-bold flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                        activeStep?.type === 'rest'
                          ? 'border-amber-400 bg-amber-600 text-slate-950 shadow'
                          : 'border-amber-500/30 bg-amber-950/20 text-amber-300 hover:bg-amber-950/40'
                      }`}
                    >
                      <EngravedRhythmSvg
                        duration={(activeStep?.duration || stickyDuration || 'q') as any}
                        isRest={true}
                        width={26}
                        height={24}
                      />
                      <span>+ Rest (R)</span>
                    </button>
                  </div>

                  {/* Subdivisions, Beaming & Context Controls */}
                  <div className="xl:col-span-6 flex flex-col justify-between gap-1.5">
                    <div className="grid grid-cols-4 gap-1">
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
                        title="Toggle Augmentation Dot (+50% note length) — Shortcut: ."
                        className={`py-1 px-1 rounded-md border text-[10.5px] font-bold cursor-pointer ${
                          Boolean(activeStep?.dotted ?? tabState.dotted)
                            ? 'border-amber-400 bg-amber-500 text-slate-950'
                            : 'border-slate-700 bg-slate-900 text-slate-300'
                        }`}
                      >
                        • Dot (.)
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
                        title="Toggle Triplet Tuplet Subdivision (2/3 beat duration) — Shortcut: G"
                        className={`py-1 px-1 rounded-md border text-[10.5px] font-bold cursor-pointer ${
                          Boolean(activeStep?.triplet ?? tabState.triplet)
                            ? 'border-amber-400 bg-amber-500 text-slate-950'
                            : 'border-slate-700 bg-slate-900 text-slate-300'
                        }`}
                      >
                        ┌3┐ Trip (G)
                      </button>
                      <button
                        type="button"
                        onClick={() => setBeamGroups(prev => !prev)}
                        title="Toggle between Individual Stem Flags (1/8 = 1 flag, 1/16 = 2 flags) and Connected Beam Groups"
                        className={`py-1 px-1 rounded-md border text-[10.5px] font-bold cursor-pointer ${
                          beamGroups
                            ? 'border-sky-400 bg-sky-600/30 text-sky-200'
                            : 'border-slate-700 bg-slate-900 text-emerald-300'
                        }`}
                      >
                        {beamGroups ? 'Beamed' : 'Flags'}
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
                        title="Insert a Measure Barline (|) after the active beat — Shortcut: B"
                        className="py-1 px-1 rounded-md border border-sky-500/40 bg-sky-950/30 text-[10.5px] font-bold text-sky-300 cursor-pointer"
                      >
                        || +Bar (B)
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <select
                        aria-label="Key Signature"
                        data-testid="tab-key-sig-select"
                        value={tabKeyRoot}
                        onChange={e => handleSelectKeySignature(e.target.value)}
                        title="Select Key Signature for the Standard Staff & Nashville Number Chord Badges"
                        className="p-1 rounded bg-slate-900 border border-slate-700 text-[11px] text-amber-300 font-mono font-bold"
                      >
                        {KEY_SIGNATURE_OPTIONS.map(k => (
                          <option key={k.value} value={k.value}>
                            Key: {k.shortLabel}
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
                        className="p-1 rounded bg-slate-900 border border-slate-700 text-[11px] text-white font-mono"
                      >
                        {SUPPORTED_TIME_SIGNATURES.map(ts => (
                          <option key={ts.value} value={ts.value}>
                            {ts.label}
                          </option>
                        ))}
                      </select>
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
                        title="Chord symbol displayed above the active beat column"
                        placeholder="Chord (e.g. G7)"
                        className="flex-1 min-w-0 p-1 rounded bg-slate-900 border border-slate-700 text-xs font-mono text-amber-300"
                      />
                      <button
                        type="button"
                        onClick={handleMorphPedals}
                        title="Apply your currently latched pedals/levers in Bay 2 to the notes in the active beat column (Shortcut: M)"
                        className="px-2 py-1 rounded-sm bg-amber-500/20 border border-amber-500/40 text-[10.5px] font-mono font-bold text-amber-300 cursor-pointer shrink-0"
                      >
                        MORPH (M)
                      </button>
                    </div>
                  </div>
                </div>

                {/* Collapsible 1-Click Engraved Rhythmic Figure Pattern Stamper */}
                <div className="pt-2 border-t border-slate-800/80 font-mono">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setShowFigureDrawer(prev => !prev)}
                      className="inline-flex items-center gap-2 text-[10.5px] font-bold uppercase text-emerald-400 hover:text-emerald-300 cursor-pointer"
                    >
                      <span>
                        {showFigureDrawer ? 'v' : '>'} Rhythm Pattern Presets ({RHYTHM_FIGURE_STAMPS.length})
                      </span>
                    </button>
                  </div>
                  {showFigureDrawer && (
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      {RHYTHM_FIGURE_STAMPS.map(fig => (
                        <button
                          key={fig.id}
                          type="button"
                          onClick={() => handleStampRhythmFigureToTab(fig)}
                          className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-sky-400 text-[10px] font-bold text-slate-200 cursor-pointer transition-colors"
                          title={`Stamp "${fig.label}" (${fig.description}) into the Tab Score at the active beat`}
                        >
                          <span className="text-sky-300">
                            <EngravedRhythmSvg figureId={fig.id} width={52} height={18} />
                          </span>
                          <span>{fig.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </ModularSection>
      );
    }

    if (modId === 'standard_staff_engraver') {
      return (
        <ModularSection
          key={modId}
          {...commonProps}
          title="Notation Staff"
          badge="GRAND STAFF + TAB"
          rightSlot={
            <div className="flex items-center gap-1.5 flex-wrap font-mono">
              {/* Direct Staff Key Signature Selector */}
              <select
                aria-label="Staff Key Signature"
                data-testid="staff-key-sig-select"
                value={tabKeyRoot}
                onChange={e => handleSelectKeySignature(e.target.value)}
                title="Select Staff Key Signature (automatically places sharps/flats on the staff and suppresses redundant accidentals)"
                className="px-2 py-0.5 rounded bg-slate-900 border border-amber-500/40 text-[10.5px] font-bold text-amber-300 cursor-pointer"
              >
                {KEY_SIGNATURE_OPTIONS.map(k => (
                  <option key={k.value} value={k.value}>
                    Key Sig: {k.label}
                  </option>
                ))}
              </select>

              <div className="inline-flex rounded bg-slate-900 p-0.5 border border-slate-700 text-[10px]">
                {(
                  [
                    { id: 'grand', label: 'Grand Staff (G+F)' },
                    { id: 'treble', label: 'Treble (G)' },
                    { id: 'bass', label: 'Bass (F)' }
                  ] as const
                ).map(c => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setStaffClefMode(c.id)}
                    className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                      staffClefMode === c.id
                        ? 'bg-sky-600 text-white shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div
                className="inline-flex rounded bg-slate-900 p-0.5 border border-slate-700 text-[10px]"
                title="Accidental mode when clicking a note onto the musical staff ('Key Sig' automatically applies the active Key Signature's sharps/flats)"
              >
                {(
                  [
                    { val: 'key' as const, label: `Key (${activeKeySpec.count}${activeKeySpec.type === '#' ? '#' : activeKeySpec.type === 'b' ? 'b' : ''})` },
                    { val: -1 as const, label: 'b Flat' },
                    { val: 0 as const, label: 'Nat' },
                    { val: 1 as const, label: '# Sharp' }
                  ]
                ).map(acc => (
                  <button
                    key={String(acc.val)}
                    type="button"
                    data-testid={`staff-acc-mode-${acc.val}`}
                    onClick={() => setAccidentalInput(acc.val)}
                    className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                      accidentalInput === acc.val
                        ? 'bg-amber-500 text-slate-950 shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {acc.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setPreferFlats(prev => !prev)}
                className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[10px] font-bold text-slate-300 hover:text-white cursor-pointer"
                title="Toggle enharmonic spelling preference on the staff (Sharps vs Flats)"
              >
                Spell: {preferFlats ? 'b Flats' : '# Sharps'}
              </button>
            </div>
          }
        >
          <div className="space-y-2.5">
            {/* Mobile Collapsible Drawer Toggle for Grand Staff (< 768px) */}
            <div className="md:hidden flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-900/90 border border-slate-800 font-mono text-xs">
              <span className="font-bold text-sky-300">🎼 Grand Staff &amp; Section Tools</span>
              <button
                type="button"
                data-testid="mobile-grand-staff-toggle-btn"
                onClick={() => setMobileShowGrandStaff(prev => !prev)}
                className={`px-2.5 py-1 rounded-md border font-extrabold text-[11px] cursor-pointer ${
                  mobileShowGrandStaff
                    ? 'bg-sky-600 text-white border-sky-400'
                    : 'bg-slate-950 text-slate-200 border-slate-700'
                }`}
              >
                {mobileShowGrandStaff ? 'Hide Staff ▲' : 'Show Staff ▼'}
              </button>
            </div>

            <div className={`${mobileShowGrandStaff ? 'block' : 'hidden md:block'} space-y-2.5`}>
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400 font-mono">
              <span>
                Click any staff line/space to engrave a pitch in <strong>Key of {tabKeyRoot}</strong> and auto-solve its Pedal Steel string, fret &amp; pedal pull. Hold <strong>Shift+Click</strong> on beats or use <strong>Select Section</strong> below to stamp a range to Chart.
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => midiFileInputRef.current?.click()}
                  className="px-2.5 py-1 rounded bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-[10.5px] font-bold text-emerald-300 cursor-pointer"
                  title="Load a Standard MIDI File (.mid / .midi) and auto-parse it into Pedal Steel Tab & Standard Staff Notation"
                >
                  📂 Load .MID File
                </button>
                <button
                  type="button"
                  onClick={onOpenPrintModal}
                  className="px-2.5 py-1 rounded bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-[10.5px] font-bold text-sky-300 cursor-pointer"
                >
                  🖨️ Export / Print Grand Staff Score
                </button>
              </div>
            </div>

            {/* Interactive MIDI Timing & Downbeat Alignment Bar (#midiImportAlignBar) */}
            {loadedMidiBytes && (
              <div
                id="midiImportAlignBar"
                data-testid="midi-import-align-bar"
                className="p-2.5 rounded-lg bg-slate-950 border border-emerald-500/50 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono shadow-md"
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 font-extrabold uppercase tracking-wider text-[10px]">
                    🎹 MIDI Timing &amp; Downbeat Alignment
                  </span>
                  <div className="inline-flex items-center gap-1 bg-slate-900 px-2 py-0.5 rounded border border-slate-700">
                    <span className="text-[10px] text-slate-400 font-bold">Meter:</span>
                    <select
                      aria-label="MIDI Meter Override"
                      data-testid="midi-align-meter-select"
                      value={tabState.timeSig || '4/4'}
                      onChange={e => handleAdjustMidiPickupOrMeter(midiPickupBeats, e.target.value)}
                      className="bg-transparent text-amber-300 font-bold text-[11px] cursor-pointer focus:outline-none"
                    >
                      {SUPPORTED_TIME_SIGNATURES.map(ts => (
                        <option key={ts.value} value={ts.value} className="bg-slate-900 text-white">
                          {ts.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <span
                    data-testid="midi-pickup-readout"
                    className="px-2 py-0.5 rounded bg-slate-900 border border-amber-500/40 text-amber-300 font-bold"
                  >
                    Pickup: {midiPickupBeats === midiAutoDetectedPickup ? 'Auto' : 'Manual'} ({midiPickupBeats} {midiPickupBeats === 1 ? 'Beat' : 'Beats'})
                  </span>
                </div>

                <div className="flex items-center gap-1 flex-wrap">
                  <button
                    type="button"
                    data-testid="midi-nudge-minus-eighth"
                    onClick={() => handleAdjustMidiPickupOrMeter(midiPickupBeats - 0.5)}
                    className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold cursor-pointer"
                    title="Shift Bar 1 earlier by 1/8 note (-0.5 beat pickup)"
                  >
                    ◀ Shift Bar 1 (-1/8)
                  </button>
                  <button
                    type="button"
                    data-testid="midi-nudge-minus-beat"
                    onClick={() => handleAdjustMidiPickupOrMeter(midiPickupBeats - 1)}
                    className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold cursor-pointer"
                    title="Shift Bar 1 earlier by 1 beat"
                  >
                    ◀ -1 Beat
                  </button>
                  <button
                    type="button"
                    data-testid="midi-nudge-plus-beat"
                    onClick={() => handleAdjustMidiPickupOrMeter(midiPickupBeats + 1)}
                    className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold cursor-pointer"
                    title="Shift Bar 1 later by 1 beat (+1 beat pickup)"
                  >
                    +1 Beat ▶
                  </button>
                  <button
                    type="button"
                    data-testid="midi-nudge-plus-eighth"
                    onClick={() => handleAdjustMidiPickupOrMeter(midiPickupBeats + 0.5)}
                    className="px-2 py-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold cursor-pointer"
                    title="Shift Bar 1 later by 1/8 note (+0.5 beat pickup)"
                  >
                    Shift Bar 1 (+1/8) ▶
                  </button>
                  <button
                    type="button"
                    data-testid="midi-set-measure1-downbeat-btn"
                    onClick={handleSetCursorBeatAsMeasure1Downbeat}
                    className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold shadow cursor-pointer"
                    title="Treat all notes before the currently selected beat as Measure 0 (Pickup) and anchor Measure 1 Beat 1 at the active cursor"
                  >
                    Set as Measure 1 Downbeat
                  </button>
                </div>
              </div>
            )}

            {/* Section Range Selection & Chart Stamp Toolbar */}
            {renderSectionSelectionAndStampBar()}

            {/* Multi-Voice Separation, Color-Coding & Ergonomic Pruning Toolbar */}
            {renderVoiceAndErgonomicControlsBar()}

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
          </div>
        </ModularSection>
      );
    }

    if (modId === 'tab_score_canvas') {
      const isVirtualized = viewLayoutMode === 'scroll' && tabState.steps.length > 80;
      const anchorCol =
        tabState.playingIdx !== undefined && tabState.playingIdx >= 0
          ? tabState.playingIdx
          : Math.max(tabScrollColIdx, tabState.cursorIdx);
      const virtStartIdx = isVirtualized ? Math.max(0, anchorCol - 35) : 0;
      const virtEndIdx = isVirtualized
        ? Math.min(tabState.steps.length, virtStartIdx + 90)
        : tabState.steps.length;
      const visibleTabSteps = tabState.steps.slice(virtStartIdx, virtEndIdx);
      const leftSpacerPx = isVirtualized ? virtStartIdx * 46 : 0;
      const rightSpacerPx = isVirtualized ? Math.max(0, (tabState.steps.length - virtEndIdx) * 46) : 0;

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

        return (
          <div
            key={idx}
            data-testid={`tab-step-col-${idx}`}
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
            } — Click to select cursor, Shift+Click to select section range`}
            className={`tab-col relative px-2 flex flex-col cursor-pointer border-r border-slate-900 transition-colors ${
              step.type === 'bar' ? 'barline-col' : ''
            } ${cursorClass} ${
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
            <div className="h-6 flex items-center justify-center gap-1 truncate">
              {isInSelectedRange && step.type !== 'bar' && (
                <span className="text-[8px] font-extrabold text-emerald-400">●</span>
              )}
              {isStepUnplayable && (
                <span
                  data-testid={`tab-ergo-flag-${idx}`}
                  className="px-1 py-0.2 rounded bg-rose-600 text-white text-[8.5px] font-extrabold leading-tight"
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
                  className="px-1 py-0.2 rounded bg-amber-500 text-slate-950 text-[8.5px] font-extrabold leading-tight"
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
                  className="px-1.5 py-0.2 rounded text-[10px] font-console font-black text-white leading-tight"
                  title={`${nnsItem.degree}${nnsItem.quality} (${degMeta.romanLabel} — ${degMeta.functionalRole}) in Key of ${tabKeyRoot}`}
                >
                  {nnsItem.degree}
                  {nnsItem.quality}
                </span>
              ) : null}
              <span className="text-amber-300 font-bold text-center truncate">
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

              return (
                <div
                  key={s}
                  className="tab-string-line h-6 flex items-center justify-center"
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
                      className={`px-1 rounded bg-slate-900 font-bold ${
                        voiceColorCoding ? 'border' : 'text-white'
                      }`}
                      title={`String ${s + 1} (${voiceColorMeta.label}): Fret ${n.fret}${
                        n.mechs?.length ? ` (${n.mechs.join('+')})` : ''
                      }`}
                    >
                      {formatTabNoteCell(n)}
                    </span>
                  ) : (
                    <span className="text-transparent">·</span>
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

      return (
        <ModularSection
          key={modId}
          {...commonProps}
          title="Tablature"
          rightSlot={
            <div className="flex items-center gap-1.5 flex-wrap font-mono">
              <div className="inline-flex rounded bg-slate-900 p-0.5 border border-slate-700 text-[10px]">
                <button
                  type="button"
                  data-testid="tab-view-mode-scroll"
                  onClick={() => setViewLayoutMode('scroll')}
                  className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                    viewLayoutMode === 'scroll'
                      ? 'bg-sky-600 text-white shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  ⇄ Horizontal Scroll
                </button>
                <button
                  type="button"
                  data-testid="tab-view-mode-page"
                  onClick={() => setViewLayoutMode('page')}
                  className={`px-2 py-0.5 rounded font-bold cursor-pointer ${
                    viewLayoutMode === 'page'
                      ? 'bg-amber-500 text-slate-950 shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  📄 Paginated Sheet ({totalPages}p)
                </button>
              </div>
              <button
                type="button"
                onClick={handleDeleteStep}
                title="Delete the currently selected beat column or barline (Shortcut: Delete / Backspace)"
                className="px-2.5 py-0.5 rounded bg-red-900/50 hover:bg-red-900/70 text-[10.5px] font-semibold text-red-200 cursor-pointer"
              >
                Delete Step (Del)
              </button>
              <button
                type="button"
                onClick={handleClearAll}
                title="Clear the entire tablature staff and reset to beat 1"
                className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10.5px] font-semibold text-slate-400 hover:text-red-300 cursor-pointer"
              >
                Clear All
              </button>
            </div>
          }
        >
          {/* Compact Step Nudge & Edit Strip Docked Immediately Above Tab Grid */}
          <div
            data-testid="mobile-tab-step-nudge-strip"
            className="mb-2.5 p-2 rounded-xl bg-slate-900/95 border border-slate-800 flex flex-wrap items-center justify-between gap-2 font-mono text-xs"
          >
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="tab-nudge-prev-beat-btn"
                onClick={() => onStepClick(Math.max(0, tabState.cursorIdx - 1))}
                className="min-h-[36px] px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 font-extrabold text-slate-100 cursor-pointer"
              >
                ◀ Beat
              </button>
              <span className="px-2 py-1 rounded bg-slate-950 border border-amber-500/40 text-amber-300 font-extrabold text-[11px]">
                Step {tabState.cursorIdx + 1}/{tabState.steps.length}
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
                className="min-h-[36px] px-3 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 border border-sky-400 font-extrabold text-white cursor-pointer"
              >
                Beat ▶
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="tab-nudge-input-mode-btn"
                onClick={() =>
                  onTabStateChange({
                    ...tabState,
                    inputMode: tabState.inputMode === 'auto' ? 'stack' : 'auto'
                  })
                }
                className={`min-h-[36px] px-2.5 py-1 rounded-lg border font-extrabold text-[11px] cursor-pointer ${
                  tabState.inputMode === 'auto'
                    ? 'bg-emerald-600 text-white border-emerald-400'
                    : 'bg-amber-500 text-slate-950 border-amber-300'
                }`}
              >
                {tabState.inputMode === 'auto' ? 'AUTO ADV' : 'STACK'}
              </button>
              <button
                type="button"
                data-testid="tab-nudge-delete-step-btn"
                onClick={handleDeleteStep}
                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-rose-950/70 hover:bg-rose-900 border border-rose-500/50 text-rose-200 font-extrabold text-[11px] cursor-pointer"
              >
                ⌫ Del
              </button>
            </div>
          </div>

          {viewLayoutMode === 'page' && activePageObj ? (
            <div data-testid="tab-paginated-view" className="space-y-3">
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

              {/* Stacked 4-Bar Systems for Active Page */}
              {(() => {
                let runningSysStepOffset = pageStartGlobalStepIdx;
                return activePageObj.systems.map((sys, sysLocalIdx) => {
                  const sysStartStepIdx = sys.startStepIdx ?? runningSysStepOffset;
                  runningSysStepOffset += sys.steps.length;
                  return (
                    <div
                      key={sys.systemIndex ?? sysLocalIdx}
                      className="rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between text-[10.5px] font-mono text-slate-400 border-b border-slate-800/80 pb-1">
                        <span className="font-bold text-amber-300">
                          System {(sys.systemIndex ?? sysLocalIdx) + 1} · Measures {(sys.startMeasureIdx ?? 0) + 1}–{(sys.endMeasureIdx ?? 0) + 1}
                        </span>
                        <span>{sys.steps.filter(s => s.type !== 'bar').length} beats</span>
                      </div>
                      <div className="overflow-x-auto studio-scroll">
                        <div className="inline-flex items-stretch min-w-full font-mono text-xs">
                          <div className="sticky left-0 z-10 bg-slate-950/95 backdrop-blur-xs pr-2.5 mr-1 border-r border-slate-800 flex flex-col shrink-0 select-none">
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
            <div
              ref={tabScrollRef}
              onScroll={e => {
                if (isVirtualized) {
                  const sl = (e.currentTarget as HTMLDivElement).scrollLeft;
                  setTabScrollColIdx(Math.max(0, Math.floor(sl / 46)));
                }
              }}
              className="studio-scroll overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-3"
            >
              <div className="inline-flex items-stretch min-w-full font-mono text-xs">
                {/* Left String Header Column (Sticky on Horizontal Scroll) */}
                <div className="sticky left-0 z-10 bg-slate-950/95 backdrop-blur-xs pr-2.5 mr-1 border-r border-slate-800 flex flex-col shrink-0 select-none">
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
            </div>
          )}
        </ModularSection>
      );
    }

    if (modId === 'voice_inspector_and_export') {
      return (
        <ModularSection
          key={modId}
          {...commonProps}
          title="Voice Inspector & MIDI"
        >
          <div className="space-y-3">
            {/* MIDI File Loader & Auto-Transcription Studio Bar */}
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2 font-mono">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-emerald-400">
                    🎹 Standard MIDI (.MID) Auto-Parser to Tab &amp; Staff:
                  </span>
                  <button
                    type="button"
                    data-testid="upload-midi-file-btn"
                    onClick={() => midiFileInputRef.current?.click()}
                    className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white shadow cursor-pointer"
                  >
                    📂 Load .MID File...
                  </button>
                  <span className="text-[10.5px] text-slate-400">or try a sample .MID:</span>
                  {(
                    [
                      { id: 'g_major_steel_lick', label: 'Sample: G Maj Steel Lick.mid' },
                      { id: 'c6_western_swing', label: 'Sample: C6 Swing 6ths.mid' },
                      { id: 'f_major_country_ballad', label: 'Sample: F Maj Ballad.mid' },
                      { id: 'wide_stretch_polyphonic', label: 'Sample: Wide-Stretch Pruning.mid' },
                      { id: 'full_160_measure_suite', label: 'Sample: 160-Bar Full Suite.mid' }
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

                {loadedMidiBytes && (
                  <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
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
                        className="p-1 rounded bg-slate-900 border border-slate-700 text-amber-300 font-bold"
                      >
                        <option value="all">All Melodic Tracks</option>
                        {loadedMidiTracks.map(t => (
                          <option key={t.trackIdx} value={t.trackIdx}>
                            {t.name} ({t.noteCount} notes)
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
                        className="bg-transparent text-amber-300 font-bold text-[11px]"
                      >
                        {[-12, -7, -5, -2, 0, 2, 5, 7, 12].map(semi => (
                          <option key={semi} value={semi} className="bg-slate-900 text-white">
                            {semi > 0 ? `+${semi} st` : `${semi} st`}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}
              </div>

              </div>

            {/* Fixed-Height Ergonomic & Active Beat Voice Readout (Zero Layout Shift) */}
            <div
              data-testid="active-beat-ergonomic-inspector"
              className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2 min-h-[108px]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono border-b border-slate-800/80 pb-1.5">
                <span className="font-extrabold text-amber-300">
                  {activeStep &&
                  activeStep.type === 'note' &&
                  ((activeStep.droppedVoices && activeStep.droppedVoices.length > 0) ||
                    activeStep.ergonomicReason)
                    ? useRawUnpruned
                      ? '⚠ Unplayable Raw Voicing Detected on Active Beat'
                      : '✂ Automated Voice-Priority Pruning Applied on Active Beat'
                    : '✓ Ergonomic Copedent Solver Status: Feasible Grip'}
                </span>
                <span className="text-[10.5px] text-slate-400">
                  Priority: 1. Melody (Top) → 2. Shell (3rd/7th) → 3. Root/5th
                </span>
              </div>

              {!activeStep ||
              activeStep.type !== 'note' ||
              !Object.keys(activeStep.notes || {}).length ? (
                <div className="text-xs text-slate-400">
                  Click notes on the fretboard or the Standard Staff above to populate the active beat column, or load a .MID file / stamp any chord grip.
                </div>
              ) : (
                <div>
                  <div className="text-xs font-bold text-amber-300 mb-1.5">
                    Active Beat Voices (Click voice to cycle Pluck → Tie → Bend → Release → Slide · Click ⇄ to cycle alternative String/Fret for same pitch):
                  </div>
                  <div className="flex flex-wrap gap-2">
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
                            className={`px-2.5 py-1 text-xs font-mono font-bold cursor-pointer ${
                              isTiedOrBent
                                ? 'bg-emerald-600 text-white'
                                : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                            }`}
                          >
                            S{sIdx + 1}: {formatTabNoteCell(nInfo)} ({pitchLabel})
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCycleVoicePosition(sIdx)}
                            title={`Cycle to an alternative playable String/Fret/Pedal position on the copedent that produces ${pitchLabel}`}
                            className="px-2 py-1 bg-slate-900 hover:bg-sky-900/60 text-sky-300 text-[10.5px] font-mono font-bold border-l border-slate-700 cursor-pointer"
                          >
                            ⇄ Pos
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Playback & Export Bar */}
            <div className="flex flex-col gap-2.5 pt-2 border-t border-slate-800">
              {/* Full-Capacity Arrangement / MIDI Track Title Bar (No Truncation) */}
              <div className="flex flex-wrap items-center gap-2 w-full">
                <label className="text-[10.5px] font-mono font-bold uppercase text-amber-400 shrink-0">
                  Song / Track Title:
                </label>
                <input
                  type="text"
                  data-testid="tab-song-title-input"
                  value={tabState.title}
                  onChange={e => onTabStateChange({ ...tabState, title: e.target.value })}
                  placeholder="Untitled"
                  title="Arrangement Title"
                  className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs font-bold text-white flex-1 min-w-[280px] sm:min-w-[480px]"
                />
                <div
                  className="flex items-center gap-1 bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-800 shrink-0"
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
                    className="w-12 bg-transparent text-xs font-mono font-bold text-amber-300 text-center"
                  />
                </div>
              </div>
              {tabState.title && tabState.title.length > 45 && (
                <div
                  data-testid="tab-song-title-full-banner"
                  className="px-3 py-1.5 rounded-lg bg-slate-950/90 border border-slate-800 text-xs font-bold text-amber-300 break-words whitespace-normal leading-snug"
                >
                  📄 Active Score Title: <span className="text-white">{tabState.title}</span>
                </div>
              )}

              <div className="flex items-center gap-1.5 flex-wrap font-mono">
                <button
                  type="button"
                  onClick={onTogglePlay}
                  title="Play or Stop the tablature arrangement through the Pedal Steel Audio Synthesizer"
                  className={`px-3.5 py-1.5 rounded-sm text-xs font-extrabold text-white shadow cursor-pointer ${
                    isPlaying
                      ? 'bg-rose-600 hover:bg-rose-500'
                      : 'bg-emerald-600 hover:bg-emerald-500'
                  }`}
                >
                  {isPlaying ? '■ Stop' : '▶ Play'}
                </button>
                <button
                  type="button"
                  onClick={() => midiFileInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-sm bg-emerald-700 hover:bg-emerald-600 text-xs font-bold text-white cursor-pointer"
                  title="Load a Standard MIDI (.mid) file and auto-parse it into usable Pedal Steel Tab & Notation"
                >
                  Load .MID
                </button>
                <button
                  type="button"
                  onClick={onExportMidi}
                  className="px-2.5 py-1.5 rounded-sm bg-indigo-600/90 hover:bg-indigo-500 text-xs font-bold text-white cursor-pointer"
                  title="Download Standard MIDI (.mid) file for DAWs and notation software"
                >
                  Export .MID
                </button>
                <button
                  type="button"
                  onClick={handleCopyAscii}
                  title="Copy formatted 10/12-string ASCII text tablature to clipboard"
                  className="px-2.5 py-1.5 rounded-sm bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-sky-300 cursor-pointer"
                >
                  Copy ASCII
                </button>
                <button
                  type="button"
                  onClick={onShareScore}
                  title="Copy a shareable URL containing this entire tablature arrangement"
                  className="px-2.5 py-1.5 rounded-sm bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-xs font-bold text-amber-300 cursor-pointer"
                >
                  Share
                </button>
                <button
                  type="button"
                  onClick={onOpenPrintModal}
                  title="Open the printable Grand Staff (Treble + Bass Clef), Tab Writer & Copedent Setup Sheet preview"
                  className="px-2.5 py-1.5 rounded-sm bg-sky-700 hover:bg-sky-600 border border-sky-400/50 text-xs font-bold text-white cursor-pointer"
                >
                  🖨 Print
                </button>
                {onSendToChart && (
                  <button
                    type="button"
                    onClick={handleStampSelectionToChart}
                    title="Stamp the selected section (or entire arrangement) into the active Chart Writer sheet"
                    className="px-2.5 py-1.5 rounded-sm bg-amber-500 hover:bg-amber-400 text-xs font-extrabold text-slate-950 shadow cursor-pointer"
                  >
                    {clampedBeatRange
                      ? `+ STAMP B${clampedBeatRange.startBeatIdx + 1}–B${
                          clampedBeatRange.endBeatIdx + 1
                        } TO CHART`
                      : '+ STAMP TO CHART'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </ModularSection>
      );
    }

    return null;
  };

  return (
    <div className="console-unit p-4 space-y-4">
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

      {/* Top Sticky Header & Context-Aware Transport Bar */}
      <div
        data-testid="tab-sticky-transport-bar"
        className="sticky top-0 z-30 bg-slate-950/95 backdrop-blur-xs -mx-4 -mt-4 px-4 py-3 border-b border-slate-800 flex flex-col gap-2.5 shadow-md"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <h2
              className="text-base font-console font-bold text-white"
              title="10/12-String Pedal Steel Tablature Writer, Grand Staff Engraver & Voice-Leading Composer"
            >
              Tab Writer
            </h2>
          </div>
          <div
            data-testid="tab-header-song-title-display"
            className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-800 text-xs font-mono text-amber-300 max-w-full break-words whitespace-normal"
            title="Active Arrangement / MIDI Track Title"
          >
            🎵 <span className="font-bold text-white">{tabState.title || 'Untitled'}</span>
            <span className="text-slate-400 ml-2">
              ({tabState.steps.filter(s => s.type !== 'bar').length} beats · {tabState.bpm} BPM · {tabState.timeSig})
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap font-mono">
          <div className="flex items-center gap-1.5 flex-wrap">
            {/* Primary Sticky Play / Stop Transport Button */}
            <button
              type="button"
              data-testid="sticky-play-tab-btn"
              onClick={onTogglePlay}
              title="Play or Stop the tablature arrangement through the Pedal Steel Audio Synthesizer"
              className={`px-3.5 py-1.5 rounded-sm text-xs font-extrabold text-white shadow cursor-pointer ${
                isPlaying
                  ? 'bg-rose-600 hover:bg-rose-500'
                  : 'bg-emerald-600 hover:bg-emerald-500'
              }`}
            >
              {isPlaying ? '■ Stop' : '▶ Play'}
            </button>

            <div
              className="inline-flex items-center gap-1 bg-slate-900 px-2 py-1 rounded-sm border border-slate-700"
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
                className="w-11 bg-transparent text-xs font-mono font-bold text-amber-300 text-center"
              />
            </div>

            {/* Playback Speed Multipliers (0.5x / 0.75x / 1.0x) */}
            <div
              className="inline-flex rounded-sm bg-slate-900 p-0.5 border border-slate-700 text-[10.5px]"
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
                  {spd === 1.0 ? '1.0x' : `${spd}x`}
                </button>
              ))}
            </div>

            {/* Scroll vs Page Display Toggle */}
            <div
              className="inline-flex rounded-sm bg-slate-900 p-0.5 border border-slate-700 text-[10.5px]"
              title="Switch between Horizontal Scroll View and Paginated 4-Bar System Sheet View"
            >
              <button
                type="button"
                onClick={() => setViewLayoutMode('scroll')}
                className={`px-2 py-0.5 rounded-xs font-bold cursor-pointer ${
                  viewLayoutMode === 'scroll'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Scroll
              </button>
              <button
                type="button"
                onClick={() => setViewLayoutMode('page')}
                className={`px-2 py-0.5 rounded-xs font-bold cursor-pointer ${
                  viewLayoutMode === 'page'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Page ({totalPages}p)
              </button>
            </div>

            {/* Local Maximize Sheet Toggle (Collapses Top Fretboard & Console) */}
            {onToggleSheetView && (
              <button
                type="button"
                data-testid="tab-maximize-sheet-btn"
                onClick={onToggleSheetView}
                title="Maximize Sheet: Expand score canvas while keeping Key, Tempo, and Play bar at the top"
                className={`px-2.5 py-1 rounded-sm text-xs font-bold border transition-colors cursor-pointer ${
                  isSheetView
                    ? 'bg-amber-500 text-slate-950 border-amber-400 shadow'
                    : 'bg-slate-900 text-amber-300 border-amber-500/40 hover:bg-slate-800'
                }`}
              >
                {isSheetView ? '⛶ Restore Console' : '⛶ Maximize Sheet'}
              </button>
            )}

            {/* Quick Load MIDI File Button */}
            <button
              type="button"
              onClick={() => midiFileInputRef.current?.click()}
              title="Load a Standard MIDI File (.mid) and automatically parse it into playable Pedal Steel Tablature & Standard Notation"
              className="px-2.5 py-1 rounded-sm text-xs font-bold border bg-emerald-950/50 text-emerald-300 border-emerald-500/50 hover:bg-emerald-900/60 cursor-pointer"
            >
              📂 Load .MID
            </button>

            <button
              type="button"
              onClick={onOpenPrintModal}
              title="Open Multi-Page Paginated Grand Staff & Tab Print Preview"
              className="px-2.5 py-1 rounded-sm text-xs font-bold border bg-sky-950/60 text-sky-300 border-sky-500/50 hover:bg-sky-900/60 cursor-pointer"
            >
              🖨️ Print Score
            </button>

            {/* Toggleable Rhythm Transcription Switch */}
            <button
              type="button"
              onClick={() => onTabStateChange({ ...tabState, rhythmEnabled: !rhythmEnabled })}
              title="Toggle Rhythm Transcription On or Off (enables or hides note durations, rests, dotted/triplet subdivisions, and rhythm row)"
              className={`px-2.5 py-1 rounded-sm text-xs font-bold border transition-colors cursor-pointer ${
                rhythmEnabled
                  ? 'bg-sky-600 text-white border-sky-400 shadow-xs'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
              }`}
            >
              Rhythm: {rhythmEnabled ? 'ON' : 'OFF'}
            </button>

            {/* Toggleable Auto-Bar Switch */}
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
              title="Toggle Automatic Measure Barlines (inserts measure barlines automatically according to time signature)"
              className={`px-2.5 py-1 rounded-sm text-xs font-bold border transition-colors cursor-pointer ${
                tabState.autoBar
                  ? 'bg-emerald-700/80 text-white border-emerald-500 shadow-xs'
                  : 'bg-slate-900 text-slate-400 border-slate-700 hover:border-slate-500'
              }`}
            >
              | Auto-Bar: {tabState.autoBar ? 'ON' : 'OFF'}
            </button>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <div className="inline-flex rounded-sm bg-slate-900 p-0.5 border border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => onTabStateChange({ ...tabState, inputMode: 'stack' })}
                title="Stack Beat Mode: Clicking multiple notes on the fretboard or staff stacks them into the current beat column as a chord"
                className={`px-2.5 py-1 rounded-sm font-bold cursor-pointer ${
                  tabState.inputMode === 'stack'
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'text-slate-300'
                }`}
              >
                STACK BEAT
              </button>
              <button
                type="button"
                onClick={() => onTabStateChange({ ...tabState, inputMode: 'auto' })}
                title="Auto-Advance Mode: Each fretboard or staff note click writes a note and immediately advances the cursor to a new beat column"
                className={`px-2.5 py-1 rounded-sm font-bold cursor-pointer ${
                  tabState.inputMode === 'auto'
                    ? 'bg-amber-500 text-slate-950 shadow'
                    : 'text-slate-300'
                }`}
              >
                AUTO-ADVANCE
              </button>
            </div>

            <button
              type="button"
              onClick={handleCarryTiedBeat}
              className="px-3 py-1.5 rounded-sm bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white shadow cursor-pointer"
              title="Copy current beat into the next beat column as Partial Ties (+Pedal Morph) to notate mid-sustain pedal/lever bends"
            >
              CARRY TIED (+MORPH)
            </button>
            <button
              type="button"
              onClick={handleNextBeat}
              title="Insert or advance to the next beat column on the tablature staff"
              className="px-3 py-1.5 rounded-md bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white shadow-xs cursor-pointer"
            >
              Next Beat →
            </button>
            <ModuleLayoutToolbar
              onExpandAll={layout.expandAll}
              onCollapseAll={layout.collapseAll}
              onResetLayout={layout.resetLayout}
            />
          </div>
        </div>
      </div>

      {/* Modular Reorderable Sections */}
      <div className="space-y-3">
        {layout.order.map((modId, idx) => renderModule(modId, idx))}
      </div>
    </div>
  );
};
