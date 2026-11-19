import React from 'react';
import {
  ChordSlot,
  CopedentData,
  GripCandidate,
  NeckType,
  ScaleView,
  TabWriterState,
  WorkstationMode
} from '../types/pedalSteel';
import { StudioActionRegistry } from '../contexts/StudioContexts';
import { StudioContextTarget } from '../components/StudioContextMenu';
import { soundEngine } from '../services/soundEngine';
import { Note, PedalSteelGuitar, normalizeSmartKeyRoot } from './musicTheory';
import { showStudioToast } from './studioToast';
import { persistCopedentForNeck } from './appWorkbenchHelpers';

export interface StudioContextActionDeps {
  psg: PedalSteelGuitar;
  commitActuatedState: (nextActuated: Record<string, boolean>) => PedalSteelGuitar;
  currentNeck: NeckType;
  highlightedFret: number;
  setHighlightedFret: React.Dispatch<React.SetStateAction<number>>;
  rootNote: string;
  setRootNote: React.Dispatch<React.SetStateAction<string>>;
  scaleType: string;
  setScaleType: React.Dispatch<React.SetStateAction<string>>;
  setScaleView: React.Dispatch<React.SetStateAction<ScaleView>>;
  setChordType: React.Dispatch<React.SetStateAction<string>>;
  setActiveMode: React.Dispatch<React.SetStateAction<WorkstationMode>>;
  handleWorkstationModeChange: (mode: WorkstationMode) => void;
  setActiveGripOverride: React.Dispatch<React.SetStateAction<GripCandidate | null>>;
  setIsFretboardCollapsed: React.Dispatch<React.SetStateAction<boolean>>;
  setIsCopedentStudioOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setMutedStringsMap: React.Dispatch<React.SetStateAction<Record<NeckType, Set<number>>>>;
  setSelectedGripStrings: React.Dispatch<React.SetStateAction<Record<number, number>>>;
  setTabWriterState: React.Dispatch<React.SetStateAction<TabWriterState>>;
  setProgressionSlots: React.Dispatch<React.SetStateAction<ChordSlot[]>>;
  copedentMap: Record<NeckType, CopedentData>;
  setCopedentMap: React.Dispatch<React.SetStateAction<Record<NeckType, CopedentData>>>;
  setSelectedPresetKeys: React.Dispatch<React.SetStateAction<Record<NeckType, string>>>;
  actionRegistry: React.MutableRefObject<StudioActionRegistry>;
  handleStrumActive: (
    fretOverride?: number,
    candidateOverride?: GripCandidate | null,
    psgOverride?: PedalSteelGuitar
  ) => void;
  handleReleaseAllMechs: () => void;
  handlePedalToggle: (mech: string) => void;
  getCurrentHighlightedFretboardGrip: () => GripCandidate;
  getActiveContextualSelectionCandidate: () => GripCandidate;
  extractGripStringsMapFromCandidate: (candidate: GripCandidate) => Record<number, number>;
  handleSendChordOrGripToProgression: (
    grip: GripCandidate,
    label?: string,
    switchToProgression?: boolean
  ) => void;
  handleStampGripToTab: (entry: GripCandidate, label?: string) => void;
  handleStampGripToChart: (entry: GripCandidate, label?: string) => void;
  handleTransportToChords: (grip?: GripCandidate) => void;
}

/**
 * Routes right-click / long-press actions dispatched by `<StudioContextMenu />`
 * using React state handlers and the typed `StudioActionRegistry` ref.
 */
export function routeStudioContextAction(
  actionId: string,
  target: StudioContextTarget,
  extra: any,
  deps: StudioContextActionDeps
): void {
  const {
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
    actionRegistry,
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
  } = deps;

  const registry = actionRegistry.current;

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
      duration: 1800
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
      ? target.grip!.strings.map((r, idx) => (r ? idx : -1)).filter(idx => idx >= 0)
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
    showStudioToast('Arpeggiated active voicing', { icon: '🎶', duration: 1800 });
    return;
  }

  // Fretboard Cell & Fret Header Actions
  if (actionId === 'snap_bar_to_fret' || actionId === 'set_bar_fret') {
    const targetF = typeof target.fret === 'number' ? target.fret : highlightedFret;
    setHighlightedFret(targetF);
    setActiveGripOverride(null);
    setIsFretboardCollapsed(false);
    handleStrumActive(targetF, null);
    showStudioToast(`Bar positioned at Fret ${targetF}`, { icon: '🎯', duration: 1800 });
    return;
  }

  if (actionId === 'release_all_pedals_at_fret') {
    const targetF = typeof target.fret === 'number' ? target.fret : highlightedFret;
    handleReleaseAllMechs();
    setHighlightedFret(targetF);
    setActiveGripOverride(null);
    handleStrumActive(targetF, null);
    showStudioToast(`Snapped Bar to Fret ${targetF} (Open)`, { icon: '🔓', duration: 1800 });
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
    showStudioToast(`Toggled Mute on String S${sIdx + 1}`, { icon: '🔇', duration: 1800 });
    return;
  }

  if (actionId === 'unmute_all_strings') {
    setMutedStringsMap(prev => ({ ...prev, [currentNeck]: new Set() }));
    showStudioToast('Unmuted All Strings', { icon: '🔊', duration: 1800 });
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
        { icon: '🔒', duration: 1800 }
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
    showStudioToast(`Set Tonic / Key Root to ${cleanRoot}`, { icon: '🎸', duration: 1800 });
    return;
  }

  if (actionId === 'set_note_as_implied_bass') {
    const raw = (extra?.pitchClass || target.pitchClass || target.noteName || 'C')
      .replace(/[0-9]/g, '')
      .trim();
    const cleanRoot = normalizeSmartKeyRoot(raw || 'C');
    registry.gripLab?.setImpliedBassNote?.(cleanRoot);
    setActiveMode('gripanalyzer');
    showStudioToast(`Set ${cleanRoot} as Implied Bass in Grip Lab`, {
      icon: '🔊',
      duration: 2000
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
      duration: 2000
    });
    return;
  }

  if (actionId === 'highlight_scale_from_note') {
    const cleanRoot = normalizeSmartKeyRoot(
      (extra?.pitchClass || target.pitchClass || target.noteName || rootNote).replace(/[0-9]/g, '')
    );
    setRootNote(cleanRoot);
    setScaleType('ionian');
    setActiveMode('scale');
    showStudioToast(`Highlighted ${cleanRoot} Major Scale across Neck`, {
      icon: '🎼',
      duration: 2000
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
      duration: 2000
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
    setTabWriterState(prev => {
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
      duration: 2000,
      actionLabel: 'Open Tab Writer ➔',
      onAction: () => handleWorkstationModeChange('tabwriter')
    });
    return;
  }

  if (
    actionId === 'stamp_fret_grip_to_tab' ||
    actionId === 'stamp_grip_to_tab' ||
    actionId === 'stamp_to_tab'
  ) {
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
    const nextPsg = commitActuatedState({ [target.mechId]: true });
    handleStrumActive(highlightedFret, null, nextPsg);
    showStudioToast(`Soloed ${target.mechId}`, { icon: '🎯', duration: 1800 });
    return;
  }
  if (actionId === 'release_all_mechs') {
    handleReleaseAllMechs();
    showStudioToast('Released all pedals & knee levers (Open Neck)', {
      icon: '🔓',
      duration: 1800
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
      duration: 2000
    });
    return;
  }
  if (actionId === 'launch_trainer_for_mech' || actionId === 'practice_chord_in_trainer') {
    setActiveMode('quiz');
    setTimeout(() => {
      registry.trainer?.startModuleQuiz?.(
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
      duration: 1800
    });
    return;
  }
  if (actionId === 'set_scale_pocket_mode') {
    const m = String(extra?.mode || '');
    if (m.includes('Pocket')) setScaleView('pockets');
    else if (m.includes('Pedals')) setScaleView('harmonized');
    else setScaleView('map');
    setActiveMode('scale');
    showStudioToast(`Scale View set to ${m}`, { icon: '🎼', duration: 1800 });
    return;
  }
  if (actionId === 'lock_scale_overlay') {
    if (target.scaleType) setScaleType(target.scaleType);
    setIsFretboardCollapsed(false);
    showStudioToast(`Locked ${rootNote} ${target.scaleLabel || 'Scale'} on Fingerboard`, {
      icon: '🎯',
      duration: 1800
    });
    return;
  }
  if (actionId === 'switch_relative_scale') {
    const goingToMajor = scaleType === 'aeolian';
    const delta = goingToMajor ? 3 : -3;
    const relativeRoot = normalizeSmartKeyRoot(
      new Note(`${rootNote}4`).addHalfSteps(delta).getName(!goingToMajor)
    );
    setRootNote(relativeRoot);
    setScaleType(goingToMajor ? 'ionian' : 'aeolian');
    showStudioToast(
      `Switched to Relative ${goingToMajor ? 'Major' : 'Minor'} (${relativeRoot} ${
        goingToMajor ? 'Major' : 'Minor'
      })`,
      {
        icon: '🔀',
        duration: 1800
      }
    );
    return;
  }
  if (actionId === 'compare_parallel_mode') {
    setScaleType(prev => (prev === 'ionian' ? 'aeolian' : 'ionian'));
    showStudioToast(`Toggled Parallel Mode (${rootNote} Major ↔ Minor)`, {
      icon: '🎹',
      duration: 1800
    });
    return;
  }
  if (actionId === 'view_diatonic_chords_for_scale') {
    setActiveMode('scale');
    setScaleView('harmonized');
    showStudioToast(`Showing Diatonic Chord Family for ${rootNote}`, {
      icon: '🎸',
      duration: 1800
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
      duration: 1800
    });
    return;
  }

  // Grip Lab Actions (Gap 3: 5A, 5B, 5C)
  if (actionId === 'griplab_strum_active') {
    registry.gripLab?.strumActiveGrip?.();
    return;
  }
  if (actionId === 'griplab_arp_active') {
    registry.gripLab?.arpeggiateActiveGrip?.();
    return;
  }
  if (actionId === 'griplab_set_lens_filter') {
    showStudioToast(`Grip Lab Lens set to ${extra?.lens || 'Exact'}`, {
      icon: '🧪',
      duration: 1800
    });
    return;
  }
  if (actionId === 'griplab_cycle_inversion' || actionId === 'griplab_promote_card') {
    handleStrumActive(target.fret ?? highlightedFret, target.grip || null);
    showStudioToast(`Promoted ${target.chordName || 'Voicing'} in Grip Lab`, {
      icon: '⭐',
      duration: 1800
    });
    return;
  }
  if (actionId === 'griplab_clear_strings') {
    registry.gripLab?.clearSelectedStrings?.();
    setSelectedGripStrings({});
    showStudioToast('Cleared Picked Strings in Grip Lab', { icon: '🧹', duration: 1800 });
    return;
  }
  if (actionId === 'griplab_lock_strings' || actionId === 'griplab_highlight_guide_tones') {
    handleStrumActive(target.fret ?? highlightedFret, target.grip || null);
    showStudioToast('Locked Guide Tones on Fingerboard', { icon: '🔒', duration: 1800 });
    return;
  }
  if (actionId === 'griplab_audition_with_bass') {
    const bRoot = extra?.root || target.chordRoot || rootNote;
    registry.gripLab?.setImpliedBassNote?.(bRoot);
    registry.gripLab?.strumActiveGrip?.();
    showStudioToast(`Auditioning with Implied Bass (${bRoot}1)`, {
      icon: '🔊',
      duration: 1800
    });
    return;
  }
  if (actionId === 'griplab_set_implied_bass') {
    const note = extra?.note || 'Off';
    if (note === 'Off') {
      registry.gripLab?.disableImpliedBass?.();
      showStudioToast('Disabled Implied Bass', { icon: '❌', duration: 1800 });
    } else {
      registry.gripLab?.setImpliedBassNote?.(note);
      showStudioToast(`Implied Bass set to ${note}`, { icon: '🎸', duration: 1800 });
    }
    return;
  }
  if (actionId === 'griplab_snap_bass_lowest' || actionId === 'griplab_cycle_slash_bass') {
    registry.gripLab?.setImpliedBassNote?.(rootNote);
    showStudioToast(`Snapped Implied Bass to ${rootNote}`, { icon: '🎯', duration: 1800 });
    return;
  }

  // Picking Drills Actions (Gap 1: 7A, 7B, 7C, 7D)
  if (actionId === 'picking_drill_start') {
    if (target.drillPatternId) {
      registry.pickingDrills?.selectPattern?.(target.drillPatternId);
    }
    registry.pickingDrills?.startDrill?.();
    showStudioToast(`Started Picking Drill (${target.drillTitle || 'Active Pattern'})`, {
      icon: '▶',
      duration: 1800
    });
    return;
  }
  if (actionId === 'picking_drill_stop') {
    registry.pickingDrills?.stopDrill?.();
    showStudioToast('Stopped Picking Drill', { icon: '⏹', duration: 1600 });
    return;
  }
  if (actionId === 'picking_set_bpm') {
    const bpm = Number(extra?.bpm ?? 100);
    registry.pickingDrills?.setBpm?.(bpm);
    showStudioToast(`Picking Drill Tempo set to ${bpm} BPM`, {
      icon: '⏱',
      duration: 1800
    });
    return;
  }
  if (actionId === 'picking_shift_strings') {
    const delta = Number(extra?.delta ?? 1);
    registry.pickingDrills?.shiftStringGroup?.(delta);
    showStudioToast(
      `Shifted Picking String Group ${delta < 0 ? 'Up (Toward S1)' : 'Down (Toward S10)'}`,
      { icon: '🔄', duration: 1800 }
    );
    return;
  }
  if (actionId === 'picking_invert_direction') {
    registry.pickingDrills?.invertDirection?.();
    showStudioToast('Inverted Picking Pattern Direction', { icon: '🔀', duration: 1800 });
    return;
  }
  if (actionId === 'picking_export_to_tab') {
    registry.pickingDrills?.exportPatternToTab?.();
    showStudioToast('Exported 1-Bar Picking Pattern to Tab Writer', {
      icon: '✍️',
      duration: 2000
    });
    return;
  }
  if (actionId === 'picking_timer_toggle') {
    registry.pickingDrills?.toggleTimer?.();
    return;
  }
  if (actionId === 'picking_timer_reset' || actionId === 'picking_reset_workout') {
    registry.pickingDrills?.resetTimer?.();
    showStudioToast('Reset Practice Timer', { icon: '↺', duration: 1600 });
    return;
  }
  if (actionId === 'picking_set_timer') {
    registry.pickingDrills?.setTimerMinutes?.(Number(extra?.sec ?? 180));
    return;
  }
  if (actionId === 'picking_next_step') {
    registry.pickingDrills?.skipNextStep?.();
    return;
  }
  if (actionId === 'picking_set_finger') {
    showStudioToast(
      `Assigned Finger ${extra?.finger || 'T'} to Pluck Step #${extra?.stepNum ?? 1}`,
      { icon: '🖐', duration: 1600 }
    );
    return;
  }

  // Trainer Actions (Fix #4 & Gap 4: 8A, 8B)
  if (actionId === 'trainer_start_module') {
    setActiveMode('quiz');
    setTimeout(() => {
      actionRegistry.current.trainer?.startModuleQuiz?.(
        extra?.moduleId || target.moduleId || 'grip-chord-id',
        extra?.format || 'standard',
        extra?.count || 10
      );
    }, 40);
    return;
  }
  if (actionId === 'trainer_set_difficulty') {
    registry.trainer?.setDifficultyTier?.(extra?.tier || 'Easy');
    showStudioToast(`Trainer Difficulty set to ${extra?.tier || 'Easy'}`, {
      icon: '🎯',
      duration: 1800
    });
    return;
  }
  if (actionId === 'trainer_reset_module_stats') {
    registry.trainer?.resetModuleStats?.(extra?.moduleId || target.moduleId || '');
    showStudioToast(`Reset Proficiency Stats for ${extra?.moduleTitle || 'Module'}`, {
      icon: '🗑',
      duration: 1800
    });
    return;
  }
  if (actionId === 'trainer_strum_prompt') {
    registry.trainer?.strumTargetPrompt?.();
    return;
  }
  if (actionId === 'trainer_hear_slow_arp') {
    registry.trainer?.hearSlowArpeggio?.();
    showStudioToast('Playing Slow Arpeggio (Low → High)', {
      icon: '🎶',
      duration: 1800
    });
    return;
  }
  if (actionId === 'trainer_reveal_hint') {
    const hintMsg =
      registry.trainer?.revealHint?.() || `Hint: Target is near Fret ${highlightedFret}`;
    showStudioToast(hintMsg, { icon: '💡', duration: 2600 });
    return;
  }
  if (actionId === 'trainer_skip_question') {
    registry.trainer?.skipQuestion?.();
    return;
  }

  // Chart Writer Actions (Fix #2 & Gap 5: 9A, 9B)
  if (actionId === 'chart_strum_bar') {
    const bNum = Number(extra?.barNumber ?? target.barNumber ?? 1);
    const g = registry.chartWriter?.strumBar?.(bNum);
    const cName = target.chordName || 'Chord';
    const fVal = g?.fret ?? target.fret ?? highlightedFret;
    const pLabel = g?.mechLabel || 'Open';
    showStudioToast(`Strummed Bar #${bNum}: ${cName} (Fret ${fVal} · ${pLabel})`, {
      icon: '🔊',
      duration: 1800
    });
    return;
  }
  if (actionId === 'chart_play_from_bar') {
    const bNum = Number(extra?.barNumber ?? target.barNumber ?? 1);
    registry.chartWriter?.playFromBar?.(bNum);
    return;
  }
  if (actionId === 'chart_set_bar_split') {
    const bNum = Number(extra?.barNumber ?? target.barNumber ?? 1);
    const modeLabel = String(extra?.modeLabel || '1 Chord');
    registry.chartWriter?.setBarSplitOrArticulation?.(bNum, modeLabel);
    showStudioToast(`Updated Bar #${bNum} (${modeLabel})`, {
      icon: '📄',
      duration: 1800
    });
    return;
  }
  if (actionId === 'chart_stamp_current_grip') {
    const bNum = Number(extra?.barNumber ?? target.barNumber ?? 1);
    const stamped = registry.chartWriter?.stampCurrentGripToBar?.(bNum);
    showStudioToast(
      `Stamped Fret ${stamped?.fret ?? highlightedFret} (${stamped?.mechLabel || 'Open'}) to Bar #${bNum}`,
      { icon: '🪄', duration: 1800 }
    );
    return;
  }
  if (actionId === 'chart_cycle_closest_grip') {
    const bNum = Number(extra?.barNumber ?? target.barNumber ?? 1);
    const nextG = registry.chartWriter?.cycleClosestGripForBar?.(bNum);
    showStudioToast(
      `Cycled Bar #${bNum} Grip → Fret ${nextG?.fret ?? highlightedFret} (${nextG?.mechLabel || 'Open'})`,
      { icon: '🔄', duration: 1800 }
    );
    return;
  }
  if (actionId === 'chart_suggest_turnaround') {
    const bNum = Number(extra?.barNumber ?? target.barNumber ?? 1);
    registry.chartWriter?.suggestTurnaroundIntoNextBar?.(bNum);
    showStudioToast(`Stamped V7 Turnaround Cadence into Bar #${bNum + 1}`, {
      icon: '🔮',
      duration: 2000
    });
    return;
  }
  if (actionId === 'chart_insert_bar_before') {
    const bNum = Number(extra?.barNumber ?? target.barNumber ?? 1);
    registry.chartWriter?.insertEmptyBarBefore?.(bNum);
    showStudioToast(`Inserted Empty Bar before Bar #${bNum}`, {
      icon: '➕',
      duration: 1800
    });
    return;
  }
  if (actionId === 'chart_duplicate_bar') {
    const bNum = Number(extra?.barNumber ?? target.barNumber ?? 1);
    registry.chartWriter?.duplicateBar?.(bNum);
    showStudioToast(`Duplicated Bar #${bNum}`, { icon: '📋', duration: 1800 });
    return;
  }
  if (actionId === 'chart_delete_bar') {
    const bNum = Number(extra?.barNumber ?? target.barNumber ?? 1);
    registry.chartWriter?.deleteBar?.(bNum);
    showStudioToast(`Deleted Bar #${bNum}`, { icon: '🗑', duration: 1800 });
    return;
  }
  if (actionId === 'chart_play_section') {
    registry.chartWriter?.playSection?.(Number(extra?.sectionIdx ?? 0));
    return;
  }
  if (actionId === 'chart_rename_section') {
    registry.chartWriter?.renameSection?.(
      Number(extra?.sectionIdx ?? 0),
      String(extra?.badge || 'V')
    );
    showStudioToast(`Renamed Section to ${extra?.badge || 'Verse'}`, {
      icon: '🏷',
      duration: 1800
    });
    return;
  }
  if (actionId === 'chart_insert_row_below') {
    registry.chartWriter?.insert4BarRowBelow?.(Number(extra?.sectionIdx ?? 0));
    showStudioToast('Inserted 4-Bar Phrase Row Below', { icon: '➕', duration: 1800 });
    return;
  }
  if (actionId === 'chart_duplicate_section') {
    registry.chartWriter?.duplicateSectionRow?.(Number(extra?.sectionIdx ?? 0));
    showStudioToast('Duplicated Section Row', { icon: '📋', duration: 1800 });
    return;
  }
  if (actionId === 'chart_autostamp_section_grips') {
    registry.chartWriter?.autoStampGripsForSection?.(Number(extra?.sectionIdx ?? 0));
    showStudioToast('Auto-Stamped Voice-Led Steel Grips Across Section', {
      icon: '🪄',
      duration: 2000
    });
    return;
  }
  if (actionId === 'chart_delete_section_row') {
    registry.chartWriter?.deleteSectionRow?.(Number(extra?.sectionIdx ?? 0));
    showStudioToast('Deleted Chart Section Row', { icon: '🗑', duration: 1800 });
    return;
  }
  if (actionId === 'chart_export_section_to_prog') {
    registry.chartWriter?.exportSectionToProgressionLab?.(Number(extra?.sectionIdx ?? 0));
    return;
  }
  if (actionId === 'chart_export_section_to_tab') {
    registry.chartWriter?.exportSectionToTabWriter?.(Number(extra?.sectionIdx ?? 0));
    return;
  }

  // Tab Writer Actions (Fix #5 & Gap 6: 10A, 10B, 10C, 10D)
  if (actionId === 'tab_play_beat') {
    registry.tabWriter?.playBeat?.(Number(extra?.stepIdx ?? target.stepIndex ?? 0));
    return;
  }
  if (actionId === 'tab_play_from_beat') {
    registry.tabWriter?.playFromBeat?.(Number(extra?.stepIdx ?? target.stepIndex ?? 0));
    return;
  }
  if (actionId === 'tab_set_cell_articulation') {
    registry.tabWriter?.setCellArticulation?.(
      Number(extra?.stepIdx ?? target.stepIndex ?? 0),
      Number(extra?.stringIdx ?? target.stringIdx ?? 3),
      String(extra?.artLabel || 'Pluck')
    );
    showStudioToast(`Set Articulation: ${extra?.artLabel || 'Pluck'}`, {
      icon: '✍️',
      duration: 1600
    });
    return;
  }
  if (actionId === 'tab_set_cell_pull') {
    registry.tabWriter?.setCellPull?.(
      Number(extra?.stepIdx ?? target.stepIndex ?? 0),
      Number(extra?.stringIdx ?? target.stringIdx ?? 3),
      String(extra?.pullLabel || 'Open')
    );
    showStudioToast(
      `Toggled ${extra?.pullLabel || 'Open'} on S${Number(extra?.stringIdx ?? 3) + 1}`,
      { icon: '⚡', duration: 1600 }
    );
    return;
  }
  if (actionId === 'tab_morph_beat') {
    registry.tabWriter?.morphBeat?.(Number(extra?.stepIdx ?? target.stepIndex ?? 0));
    showStudioToast('Morphed Beat into Next Column', { icon: '🔄', duration: 1800 });
    return;
  }
  if (actionId === 'tab_stamp_fretboard_grip') {
    registry.tabWriter?.stampFretboardGripToBeat?.(
      Number(extra?.stepIdx ?? target.stepIndex ?? 0)
    );
    showStudioToast(`Stamped Fret ${highlightedFret} Grip onto Beat`, {
      icon: '🎸',
      duration: 1800
    });
    return;
  }
  if (actionId === 'tab_set_beat_duration') {
    registry.tabWriter?.setBeatDuration?.(
      Number(extra?.stepIdx ?? target.stepIndex ?? 0),
      String(extra?.durLabel || '1/8')
    );
    showStudioToast(`Updated Beat Duration (${extra?.durLabel || '1/8'})`, {
      icon: '⏱',
      duration: 1600
    });
    return;
  }
  if (actionId === 'tab_insert_beat_before') {
    registry.tabWriter?.insertBeatBefore?.(Number(extra?.stepIdx ?? target.stepIndex ?? 0));
    showStudioToast('Inserted Beat Column', { icon: '➕', duration: 1600 });
    return;
  }
  if (actionId === 'tab_duplicate_beat') {
    registry.tabWriter?.duplicateBeat?.(Number(extra?.stepIdx ?? target.stepIndex ?? 0));
    showStudioToast('Duplicated Beat Column', { icon: '📋', duration: 1600 });
    return;
  }
  if (actionId === 'tab_clear_cell') {
    registry.tabWriter?.clearCell?.(
      Number(extra?.stepIdx ?? target.stepIndex ?? 0),
      Number(extra?.stringIdx ?? target.stringIdx ?? 0)
    );
    showStudioToast(`Cleared S${Number(extra?.stringIdx ?? 0) + 1}`, {
      icon: '⌫',
      duration: 1600
    });
    return;
  }
  if (actionId === 'tab_clear_beat_notes') {
    registry.tabWriter?.clearBeatNotes?.(Number(extra?.stepIdx ?? target.stepIndex ?? 0));
    showStudioToast('Cleared All Notes in Beat', { icon: '🗑', duration: 1600 });
    return;
  }
  if (actionId === 'tab_nudge_midi_bar1') {
    registry.tabWriter?.nudgeMidiBar1?.(Number(extra?.deltaBeats ?? 1));
    showStudioToast('Shifted MIDI Bar 1 Downbeat Alignment', {
      icon: '🎯',
      duration: 1800
    });
    return;
  }
  if (actionId === 'tab_set_bar1_downbeat') {
    registry.tabWriter?.setBeatAsBar1Downbeat?.(Number(extra?.stepIdx ?? target.stepIndex ?? 0));
    showStudioToast('Anchored Measure #1 Beat #1 at Selected Downbeat', {
      icon: '🎯',
      duration: 1800
    });
    return;
  }
  if (actionId === 'tab_insert_measure_before') {
    registry.tabWriter?.insertEmptyMeasureBefore?.(
      Number(extra?.measureIdx ?? target.measureIdx ?? 0)
    );
    showStudioToast('Inserted Empty Measure', { icon: '➕', duration: 1800 });
    return;
  }
  if (actionId === 'tab_duplicate_measure') {
    registry.tabWriter?.duplicateMeasure?.(Number(extra?.measureIdx ?? target.measureIdx ?? 0));
    showStudioToast('Duplicated Measure', { icon: '📋', duration: 1800 });
    return;
  }
  if (actionId === 'tab_delete_measure') {
    registry.tabWriter?.deleteMeasure?.(Number(extra?.measureIdx ?? target.measureIdx ?? 0));
    showStudioToast('Deleted Measure', { icon: '🗑', duration: 1800 });
    return;
  }
  if (actionId === 'staff_pluck_note') {
    registry.tabWriter?.pluckStaffNote?.(
      Number(extra?.stepIdx ?? 0),
      Number(extra?.stringIdx ?? 3),
      Number(extra?.midi ?? 64)
    );
    showStudioToast(`Plucked Staff Note (${target.noteName || 'Note'})`, {
      icon: '🔊',
      duration: 1600
    });
    return;
  }
  if (actionId === 'staff_set_voice_or_spelling') {
    registry.tabWriter?.setStaffNoteVoiceOrSpelling?.(
      Number(extra?.stepIdx ?? 0),
      Number(extra?.stringIdx ?? 3),
      String(extra?.pillLabel || 'Auto Spell')
    );
    showStudioToast(`Staff Note set to ${extra?.pillLabel || 'Auto Spell'}`, {
      icon: '🎼',
      duration: 1600
    });
    return;
  }
  if (actionId === 'staff_cycle_position') {
    registry.tabWriter?.cycleStaffNotePosition?.(
      Number(extra?.stepIdx ?? 0),
      Number(extra?.stringIdx ?? 3)
    );
    showStudioToast('Reassigned Notehead to Alternative String/Fret', {
      icon: '🔄',
      duration: 1800
    });
    return;
  }
  if (actionId === 'staff_transpose_octave') {
    registry.tabWriter?.transposeStaffNoteOctave?.(
      Number(extra?.stepIdx ?? 0),
      Number(extra?.stringIdx ?? 3),
      Number(extra?.deltaSemitones ?? 12)
    );
    showStudioToast(
      `Transposed Note ${Number(extra?.deltaSemitones) > 0 ? '+1' : '-1'} Octave`,
      { icon: '🎹', duration: 1800 }
    );
    return;
  }
  if (actionId === 'staff_delete_note') {
    registry.tabWriter?.deleteStaffNote?.(
      Number(extra?.stepIdx ?? 0),
      Number(extra?.stringIdx ?? 3)
    );
    showStudioToast('Deleted Staff Notehead', { icon: '⌫', duration: 1600 });
    return;
  }

  // Chord Card & Progression Slot Actions
  if (actionId === 'snap_grip_to_neck' || actionId === 'spotlight_grip_on_neck') {
    const rawGrip = (target.grip as any)?.grip ? (target.grip as any).grip : target.grip;
    const validGrip = rawGrip && Array.isArray(rawGrip.strings) ? rawGrip : null;
    let nextPsg: PedalSteelGuitar | undefined;
    if (validGrip) {
      const act: Record<string, boolean> = {};
      (validGrip.mechList || []).forEach((m: string) => {
        act[m] = true;
      });
      nextPsg = commitActuatedState(act);
      setActiveGripOverride(validGrip);
      if (typeof validGrip.fret === 'number') setHighlightedFret(validGrip.fret);
    } else if (typeof target.fret === 'number') {
      setHighlightedFret(target.fret);
    }
    setIsFretboardCollapsed(false);
    handleStrumActive(validGrip?.fret ?? target.fret ?? highlightedFret, validGrip, nextPsg);
    showStudioToast(`Snapped Fingerboard to ${target.chordName || 'Voicing'}`, {
      icon: '🎯',
      duration: 1800
    });
    return;
  }

  if (actionId === 'cycle_next_voicing') {
    handleStrumActive(target.fret ?? highlightedFret, target.grip || null);
    showStudioToast('Auditioned Next Voicing', { icon: '🔄', duration: 1600 });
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
      duration: 1800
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
      duration: 1800
    });
    return;
  }

  if (actionId === 'set_copedent_pull' && target.mechId && typeof target.stringIdx === 'number') {
    const delta = Number(extra ?? 0);
    const currentCop = copedentMap[currentNeck];
    const numStrings = currentCop.openStrings.length;
    if (target.stringIdx < 0 || target.stringIdx >= numStrings || Number.isNaN(delta)) {
      return;
    }
    const nextMechs: Record<string, number[]> = { ...currentCop.mechanisms };
    const existingArr = nextMechs[target.mechId];
    const nextArr = Array.isArray(existingArr)
      ? Array.from({ length: numStrings }, (_, idx) => existingArr[idx] ?? 0)
      : new Array(numStrings).fill(0);
    nextArr[target.stringIdx] = delta === 0 ? 0 : delta;
    nextMechs[target.mechId] = nextArr;
    const updatedCop: CopedentData = {
      ...currentCop,
      mechanisms: nextMechs
    };
    setCopedentMap(prev => ({ ...prev, [currentNeck]: updatedCop }));
    setSelectedPresetKeys(prev => ({ ...prev, [currentNeck]: 'custom' }));
    persistCopedentForNeck(currentNeck, updatedCop);
    showStudioToast(
      `Set ${target.mechId} on S${target.stringIdx + 1} to ${delta > 0 ? `+${delta}` : delta}`,
      { icon: '🔧', duration: 1800 }
    );
    return;
  }
}
