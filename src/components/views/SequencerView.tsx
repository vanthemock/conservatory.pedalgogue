import React from 'react';
import { Play, Square, Plus, Trash2, SlidersHorizontal, ArrowRight, Undo2, Redo2, Repeat, Music, GitBranch } from 'lucide-react';
import {
  ChordSlot,
  GripCandidate,
  MarkerStyle,
  ProgressionPathStep,
  VoiceLeadingProfileId,
  VoicingTypeId
} from '../../types/pedalSteel';
import {
  Chord,
  PedalSteelGuitar,
  CHROMATIC_SMART,
  PROGRESSION_CHORD_QUALITIES,
  getChromaticScaleForKey,
  getSmartKeySignatureMeta,
  parseChordSymbolToken,
  parseChordSymbolTokenDetailed,
  chordSlotToNnsItem,
  nnsChordItemToChordSlot,
  computeProgressionVoiceLeading,
  findChordPositions,
  VOICING_TYPE_CATALOG,
  VOICING_CATEGORY_GROUPS
} from '../../utils/musicTheory';
import {
  getChromaticDegreeMeta,
  getFunctionalChordSuggestions,
  formatConcertChordSlot
} from '../../utils/chartStudioEngine';
import { soundEngine } from '../../services/soundEngine';
import { VerticalGripSlice } from '../VerticalGripSlice';
import { VoiceLeadingThreadRibbon } from '../VoiceLeadingThreadRibbon';
import { suggestPassingBridges } from '../../utils/voiceLeadingBridges';
import {
  analyzeGripChordCandidates,
  applyGripChordOptionToSlotAndGrip,
  toggleProgressionStepVoiceAtCell
} from '../../utils/workspaceUxEngine';
import { showStudioToast } from '../../utils/studioToast';
import { InspectorDrawer } from '../ui/InspectorDrawer';
import { SendActionMenu } from '../ui/SendActionMenu';

const SOLVER_PROFILE_OPTIONS: { id: VoiceLeadingProfileId; label: string; desc: string }[] = [
  { id: 'pedal_pocket', label: 'Pedal Pocket', desc: 'Maximize stationary common tones & same-string pedal bends' },
  { id: 'singing_top', label: 'Singing Top Line', desc: 'Smooth stepwise soprano melody on highest sounding voice' },
  { id: 'bar_glides', label: 'Bar Glides & Slants', desc: 'Smooth bar slides & classic slant grips with minimal pedals' },
  { id: 'guide_shells', label: 'Guide Shells (Rootless)', desc: 'Prioritize 3rd ↔ 7th resolutions & rootless jazz voicings' }
];

interface SequencerViewProps {
  psg: PedalSteelGuitar;
  rootKey: string;
  onRootKeyChange?: (nextKey: string) => void;
  slots: ChordSlot[];
  onSlotsChange: (slots: ChordSlot[]) => void;
  onCommitState?: (slots: ChordSlot[], nextOverrides?: Record<number, number>) => void;
  anchorZone: string;
  onAnchorZoneChange: (zone: string) => void;
  grabFilter: string;
  onGrabFilterChange: (grab: string) => void;
  solverProfile?: VoiceLeadingProfileId;
  onSolverProfileChange?: (profile: VoiceLeadingProfileId) => void;
  allowRootless?: boolean;
  onAllowRootlessChange?: (allow: boolean) => void;
  includeSlants?: boolean;
  onIncludeSlantsChange?: (include: boolean) => void;
  exportTies: boolean;
  onExportTiesChange: (exportTies: boolean) => void;
  bpm: number;
  onBpmChange: (bpm: number) => void;
  loop: boolean;
  onLoopChange: (loop: boolean) => void;
  legatoGlide?: boolean;
  onLegatoGlideChange?: (legato: boolean) => void;
  backingBand?: boolean;
  onBackingBandChange?: (backing: boolean) => void;
  countIn?: boolean;
  onCountInChange?: (countIn: boolean) => void;
  loopPairIdx?: number | null;
  onLoopPairIdxChange?: (pairIdx: number | null) => void;
  slideReharmonize?: boolean;
  onSlideReharmonizeChange?: (enabled: boolean) => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onUndo?: () => void;
  onRedo?: () => void;
  highlightedFret: number;
  activeStepIdx: number;
  isPlaying: boolean;
  markerStyle?: MarkerStyle;
  onTogglePlay: () => void;
  onExportToTab: (path: ProgressionPathStep[]) => void;
  onExportToChart?: (path: ProgressionPathStep[]) => void;
  onSelectGrip: (grip: GripCandidate) => void;
  onStampGripToTab?: (grip: GripCandidate, label?: string) => void;
  onStampGripToChart?: (grip: GripCandidate, label?: string) => void;
  computedPath?: ProgressionPathStep[];
  selectedSlotIdx?: number;
  onSelectSlotIdx?: (idx: number) => void;
  stepOverrides?: Record<number, number>;
  onStepOverridesChange?: (overrides: Record<number, number>) => void;
  onAudibleSlotsChange?: (audibleSet: Set<number>) => void;
}

export const SequencerView: React.FC<SequencerViewProps> = ({
  psg,
  rootKey,
  onRootKeyChange,
  slots,
  onSlotsChange,
  onCommitState,
  anchorZone,
  onAnchorZoneChange,
  grabFilter,
  onGrabFilterChange,
  solverProfile = 'pedal_pocket',
  onSolverProfileChange,
  allowRootless = false,
  onAllowRootlessChange,
  includeSlants = false,
  onIncludeSlantsChange,
  exportTies,
  onExportTiesChange,
  bpm,
  onBpmChange,
  loop,
  onLoopChange,
  legatoGlide = true,
  onLegatoGlideChange,
  backingBand = false,
  onBackingBandChange,
  countIn = false,
  onCountInChange,
  loopPairIdx = null,
  onLoopPairIdxChange,
  slideReharmonize = false,
  onSlideReharmonizeChange,
  canUndo = false,
  canRedo = false,
  onUndo,
  onRedo,
  highlightedFret,
  activeStepIdx,
  isPlaying,
  markerStyle = 'suits',
  onTogglePlay,
  onExportToTab,
  onExportToChart,
  onSelectGrip,
  onStampGripToTab,
  onStampGripToChart,
  computedPath: externalComputedPath,
  selectedSlotIdx,
  onSelectSlotIdx,
  stepOverrides: externalStepOverrides,
  onStepOverridesChange,
  onAudibleSlotsChange
}) => {
  const [chartInput, setChartInput] = React.useState('');
  const [parseWarnings, setParseWarnings] = React.useState<string[]>([]);
  const [internalStepOverrides, setInternalStepOverrides] = React.useState<Record<number, number>>({});
  const [internalFocusedSlotIdx, setInternalFocusedSlotIdx] = React.useState<number | null>(0);
  const [mutedSlotSet, setMutedSlotSet] = React.useState<Set<number>>(new Set());
  const [soloSlotSet, setSoloSlotSet] = React.useState<Set<number>>(new Set());
  const [editingSlotPopoverIdx, setEditingSlotPopoverIdx] = React.useState<number | null>(null);
  const [activeStudioDrawer, setActiveStudioDrawer] = React.useState<'none' | 'rules' | 'cadence'>('none');
  const [transposeWithKey, setTransposeWithKey] = React.useState<boolean>(true);
  const [viewMode, setViewMode] = React.useState<'cards' | 'thread' | 'split'>('cards');
  const [openBridgeGapIdx, setOpenBridgeGapIdx] = React.useState<number | null>(null);
  const [mobileToolsOpen, setMobileToolsOpen] = React.useState<boolean>(false);

  const toggleSlotMute = (idx: number) => {
    setMutedSlotSet(prev => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const toggleSlotSolo = (idx: number) => {
    setSoloSlotSet(prev => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  React.useEffect(() => {
    if (!onAudibleSlotsChange) return;
    const audible = new Set<number>();
    slots.forEach((_, idx) => {
      const isAudible = soloSlotSet.size > 0 ? soloSlotSet.has(idx) : !mutedSlotSet.has(idx);
      if (isAudible) audible.add(idx);
    });
    onAudibleSlotsChange(audible);
  }, [slots.length, mutedSlotSet, soloSlotSet, onAudibleSlotsChange]);

  const stepOverrides = externalStepOverrides !== undefined ? externalStepOverrides : internalStepOverrides;
  const setStepOverrides = (next: Record<number, number>) => {
    if (onStepOverridesChange) onStepOverridesChange(next);
    else setInternalStepOverrides(next);
  };

  const commitSlots = (nextSlots: ChordSlot[], nextOverrides?: Record<number, number>) => {
    if (onCommitState) {
      onCommitState(nextSlots, nextOverrides);
    } else {
      onSlotsChange(nextSlots);
      if (nextOverrides !== undefined) setStepOverrides(nextOverrides);
    }
  };

  const buildOverridesWithoutIdx = (targetIdx: number) => {
    const nextOv = { ...stepOverrides };
    delete nextOv[targetIdx];
    return nextOv;
  };

  const shiftOverridesOnRemove = (removeIdx: number) => {
    const nextOv: Record<number, number> = {};
    Object.entries(stepOverrides).forEach(([k, v]) => {
      const n = Number(k);
      if (n < removeIdx) nextOv[n] = v;
      else if (n > removeIdx) nextOv[n - 1] = v;
    });
    return nextOv;
  };

  const shiftOverridesOnInsert = (insertIdx: number) => {
    const nextOv: Record<number, number> = {};
    Object.entries(stepOverrides).forEach(([k, v]) => {
      const n = Number(k);
      if (n < insertIdx) nextOv[n] = v;
      else nextOv[n + 1] = v;
    });
    return nextOv;
  };

  const swapOverrides = (idxA: number, idxB: number) => {
    const nextOv = { ...stepOverrides };
    const valA = nextOv[idxA];
    const valB = nextOv[idxB];
    if (valB !== undefined) nextOv[idxA] = valB;
    else delete nextOv[idxA];
    if (valA !== undefined) nextOv[idxB] = valA;
    else delete nextOv[idxB];
    return nextOv;
  };

  const focusedSlotIdx = selectedSlotIdx !== undefined ? selectedSlotIdx : internalFocusedSlotIdx;
  const setFocusedSlotIdx = (idx: number) => {
    if (onSelectSlotIdx) onSelectSlotIdx(idx);
    else setInternalFocusedSlotIdx(idx);
  };

  // Only bind highlightedFret when anchorZone is explicitly 'locked' so playback updates
  // to highlightedFret do not re-solve the path mid-playback
  const lockedFretAnchor = anchorZone === 'locked' ? highlightedFret : 0;

  const computedPath = React.useMemo(() => {
    if (externalComputedPath) return externalComputedPath;
    return computeProgressionVoiceLeading(
      slots,
      psg,
      anchorZone,
      grabFilter,
      lockedFretAnchor,
      stepOverrides,
      {
        profile: solverProfile,
        allowRootless,
        includeSlants,
        loopTurnaround: loop
      }
    );
  }, [
    externalComputedPath,
    slots,
    psg,
    anchorZone,
    grabFilter,
    lockedFretAnchor,
    stepOverrides,
    solverProfile,
    allowRootless,
    includeSlants,
    loop
  ]);

  let totalFretMovement = 0;
  let totalCommonTones = 0;
  let stationaryPivots = 0;
  let totalPedalBends = 0;

  computedPath.forEach((st, idx) => {
    if (idx > 0 && st.transition) {
      totalFretMovement += st.transition.absFretDelta;
      totalCommonTones += st.transition.commonTones;
      totalPedalBends += st.transition.pedalBendTones || 0;
      if (st.transition.absFretDelta === 0) stationaryPivots++;
    }
  });

  const handlePresetSelect = (presetKey: string) => {
    if (!presetKey) return;
    const PRESETS: Record<string, { deg: number; type: string; bass: string; beats?: 1 | 2 | 3 | 4 }[]> = {
      walkdown: [
        { deg: 0, type: 'M7', bass: 'R', beats: 2 },
        { deg: 0, type: 'M7', bass: 'deg:11', beats: 2 },
        { deg: 9, type: 'm7', bass: 'R', beats: 2 },
        { deg: 9, type: 'm7', bass: 'deg:7', beats: 2 },
        { deg: 2, type: 'm7', bass: 'deg:5', beats: 2 },
        { deg: 7, type: 'dom7', bass: 'deg:11', beats: 2 },
        { deg: 0, type: '6', bass: 'R', beats: 4 }
      ],
      turnaround: [
        { deg: 0, type: 'M7', bass: 'R', beats: 2 },
        { deg: 9, type: 'm7', bass: 'R', beats: 2 },
        { deg: 2, type: 'm7', bass: 'R', beats: 2 },
        { deg: 7, type: 'dom7', bass: 'R', beats: 2 },
        { deg: 0, type: '6', bass: 'R', beats: 4 }
      ],
      pedal_pivot: [
        { deg: 0, type: 'M', bass: 'R', beats: 2 },
        { deg: 5, type: 'M', bass: 'R', beats: 2 },
        { deg: 7, type: 'dom7', bass: 'R', beats: 2 },
        { deg: 0, type: 'M', bass: 'R', beats: 2 },
        { deg: 9, type: 'm7', bass: 'R', beats: 2 },
        { deg: 2, type: 'm7', bass: 'R', beats: 2 },
        { deg: 7, type: 'dom7', bass: 'R', beats: 2 },
        { deg: 0, type: '6', bass: 'R', beats: 4 }
      ],
      swing_ii_v: [
        { deg: 0, type: 'maj9', bass: 'R', beats: 2 },
        { deg: 0, type: 'dom13', bass: 'R', beats: 2 },
        { deg: 5, type: '6/9', bass: 'R', beats: 2 },
        { deg: 5, type: 'm6', bass: 'R', beats: 2 },
        { deg: 0, type: 'M7', bass: '5', beats: 2 },
        { deg: 7, type: 'dom13', bass: 'R', beats: 2 },
        { deg: 0, type: '6/9', bass: 'R', beats: 4 }
      ],
      minor_ii_v: [
        { deg: 2, type: 'm7b5', bass: 'R', beats: 2 },
        { deg: 7, type: '7b9', bass: 'R', beats: 2 },
        { deg: 0, type: 'm6', bass: 'R', beats: 4 },
        { deg: 5, type: 'm7', bass: 'R', beats: 2 },
        { deg: 7, type: '7alt', bass: 'R', beats: 2 },
        { deg: 0, type: 'm(maj7)', bass: 'R', beats: 4 }
      ],
      blues_jazz: [
        { deg: 0, type: 'dom7', bass: 'R', beats: 4 },
        { deg: 5, type: 'dom9', bass: 'R', beats: 4 },
        { deg: 0, type: 'dom7', bass: 'R', beats: 2 },
        { deg: 7, type: 'm7', bass: 'R', beats: 2 },
        { deg: 0, type: 'dom9', bass: 'R', beats: 4 },
        { deg: 5, type: 'dom9', bass: 'R', beats: 4 },
        { deg: 2, type: 'm7', bass: 'R', beats: 2 },
        { deg: 7, type: 'dom13', bass: 'R', beats: 2 },
        { deg: 0, type: '6', bass: 'R', beats: 4 }
      ],
      ragtime_cycle: [
        { deg: 4, type: 'dom7', bass: 'R', beats: 2 },
        { deg: 9, type: 'dom7', bass: 'R', beats: 2 },
        { deg: 2, type: 'dom7', bass: 'R', beats: 2 },
        { deg: 7, type: 'dom7', bass: 'R', beats: 2 },
        { deg: 0, type: '6', bass: 'R', beats: 4 }
      ]
    };

    const template = PRESETS[presetKey];
    if (!template) return;
    const keyPC = ((new Chord(rootKey || 'C', 'M').rootNote.num % 12) + 12) % 12;
    const scaleArr = getChromaticScaleForKey(rootKey || 'C');

    const newSlots: ChordSlot[] = template.map(item => {
      const rootName = scaleArr[(keyPC + item.deg) % 12];
      let bassSpec = item.bass || 'any';
      if (bassSpec.startsWith('deg:')) {
        const bOffset = parseInt(bassSpec.slice(4), 10) || 0;
        bassSpec = `note:${scaleArr[(keyPC + bOffset) % 12]}`;
      }
      return { root: rootName, type: item.type, bass: bassSpec, beats: item.beats ?? 2 };
    });

    setEditingSlotPopoverIdx(null);
    setOpenBridgeGapIdx(null);
    onLoopPairIdxChange?.(null);
    setParseWarnings([]);
    commitSlots(newSlots, {});
  };

  const handleImportActiveChart = () => {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem('pedalgogue_nns_chart_v2') : null;
      if (!raw) {
        showStudioToast('No saved Nashville Chart found yet — build a chart in Nashville Charts first.');
        return;
      }
      const doc = JSON.parse(raw);
      const chartKey = doc?.keyRoot || rootKey || 'C';
      const timeSigStr = String(doc?.timeSig || '4/4');
      const barBeats = timeSigStr.startsWith('3/') ? 3 : timeSigStr.startsWith('6/') ? 6 : 4;
      const imported: ChordSlot[] = [];
      (doc?.rows || []).forEach((r: any) => {
        (r?.measures || []).forEach((m: any) => {
          const chs = m?.chords || [];
          if (!chs.length) return;
          const perChordBeats = Math.max(1, Math.min(4, Math.round(barBeats / Math.max(1, chs.length)))) as 1 | 2 | 3 | 4;
          chs.forEach((ch: any) => {
            if (String(ch.degree || '').trim().toUpperCase() === 'NC') return;
            const slot = nnsChordItemToChordSlot(ch, chartKey);
            const rawBeats = Number(ch.beats);
            const beats = (rawBeats >= 1 && rawBeats <= 4 ? rawBeats : perChordBeats) as 1 | 2 | 3 | 4;
            imported.push({ ...slot, beats });
          });
        });
      });
      if (imported.length === 0) {
        showStudioToast('Active Nashville Chart has no chord bars to import.');
        return;
      }
      setEditingSlotPopoverIdx(null);
      setOpenBridgeGapIdx(null);
      onLoopPairIdxChange?.(null);
      if (onRootKeyChange && doc?.keyRoot) onRootKeyChange(doc.keyRoot);
      if (doc?.bpm) onBpmChange(Math.max(40, Math.min(220, Number(doc.bpm) || bpm)));
      commitSlots(imported, {});
      showStudioToast(`Imported ${imported.length} chords from "${doc.title || 'Active Nashville Chart'}"!`);
    } catch {
      showStudioToast('Could not read active Nashville Chart data.');
    }
  };

  const handleParseChart = () => {
    const tokens = chartInput
      .replace(/[\n\r\t]+/g, ' ')
      .split(/[\s|,]+/)
      .map(t => t.trim())
      .filter(t => t.length > 0 && t !== '|' && t !== '•');
    const parsed: ChordSlot[] = [];
    const warnings: string[] = [];
    tokens.forEach(t => {
      const res = parseChordSymbolTokenDetailed(t, rootKey);
      if (res.slot) parsed.push({ ...res.slot, beats: 2 });
      if (res.warning) warnings.push(res.warning);
    });
    setParseWarnings(warnings);
    if (parsed.length) {
      setEditingSlotPopoverIdx(null);
      setOpenBridgeGapIdx(null);
      onLoopPairIdxChange?.(null);
      commitSlots(parsed, {});
      if (warnings.length > 0) {
        showStudioToast(warnings[0], { duration: 4000 });
      }
    }
  };

  const handleTranspose = (semitones: number) => {
    const curKeyPc = ((new Chord(rootKey || 'C', 'M').rootNote.num % 12) + 12) % 12;
    const keyScale = getChromaticScaleForKey(rootKey || 'C');
    const nextKey = keyScale[((curKeyPc + semitones) % 12 + 12) % 12];
    const targetScale = getChromaticScaleForKey(nextKey || 'C');
    const nextSlots = slots.map(slot => {
      const rPC = ((new Chord(slot.root, 'M').rootNote.num % 12) + 12) % 12;
      const nextRoot = targetScale[((rPC + semitones) % 12 + 12) % 12];
      let nextBass = slot.bass;
      if (nextBass.startsWith('note:')) {
        const bPC = ((new Chord(nextBass.slice(5), 'M').rootNote.num % 12) + 12) % 12;
        nextBass = `note:${targetScale[((bPC + semitones) % 12 + 12) % 12]}`;
      }
      return { ...slot, root: nextRoot, bass: nextBass };
    });
    commitSlots(nextSlots, {});
    if (onRootKeyChange) onRootKeyChange(nextKey);
  };

  const handleMasterKeyChange = (nextKey: string) => {
    const oldPc = ((new Chord(rootKey || 'C', 'M').rootNote.num % 12) + 12) % 12;
    const newPc = ((new Chord(nextKey || 'C', 'M').rootNote.num % 12) + 12) % 12;
    const delta = ((newPc - oldPc) % 12 + 12) % 12;
    if (transposeWithKey && delta !== 0) {
      const targetScale = getChromaticScaleForKey(nextKey || 'C');
      const nextSlots = slots.map(slot => {
        const rPC = ((new Chord(slot.root, 'M').rootNote.num % 12) + 12) % 12;
        const nextRoot = targetScale[(rPC + delta) % 12];
        let nextBass = slot.bass;
        if (nextBass.startsWith('note:')) {
          const bPC = ((new Chord(nextBass.slice(5), 'M').rootNote.num % 12) + 12) % 12;
          nextBass = `note:${targetScale[(bPC + delta) % 12]}`;
        }
        return { ...slot, root: nextRoot, bass: nextBass };
      });
      commitSlots(nextSlots, {});
    }
    if (onRootKeyChange) onRootKeyChange(nextKey);
  };

  const handleToggleStepString = (slotIdx: number, sIdx: number, activeGrip: GripCandidate) => {
    const targetSlot = slots[slotIdx];
    if (!targetSlot || !activeGrip) return;
    const updated = toggleProgressionStepVoiceAtCell({
      currentGrip: activeGrip,
      slot: targetSlot,
      stringIdx: sIdx,
      fret: activeGrip.stringFrets?.[sIdx] ?? activeGrip.fret,
      psg,
      keyRoot: rootKey || 'C',
      prevSlot: slots[slotIdx - 1],
      nextSlot: slots[slotIdx + 1]
    });
    if (!updated) return;
    const nextSlots = [...slots];
    nextSlots[slotIdx] = updated.nextSlot;
    commitSlots(nextSlots, buildOverridesWithoutIdx(slotIdx));
    onSelectGrip(updated.nextGrip);
  };

  const safeFocusIdx = focusedSlotIdx !== null && focusedSlotIdx < slots.length ? focusedSlotIdx : Math.max(0, slots.length - 1);
  const focusedSlot = slots[safeFocusIdx] || slots[0];
  const zoneLabel =
    anchorZone === 'any'
      ? 'Entire Neck'
      : anchorZone === 'locked'
      ? `Fret ${highlightedFret} (±2 Fr)`
      : `Frets ${anchorZone}`;
  const voicingLabel =
    VOICING_TYPE_CATALOG[grabFilter as VoicingTypeId]?.shortBadge ||
    (grabFilter === '4' ? '4-Note Grips' : grabFilter === '3' ? '3-Note Triads' : 'Full Pocket');
  const rawChartTokens = chartInput
    .trim()
    .split(/[\s,|]+/)
    .map(t => t.replace(/^\|+|\|+$/g, '').trim())
    .filter(Boolean);
  const invalidChartTokens = rawChartTokens.filter(
    tok => !parseChordSymbolToken(tok, rootKey || 'C')
  );

  const refSlot = focusedSlot;
  const refNns = refSlot ? chordSlotToNnsItem(refSlot, rootKey || 'C') : null;
  const refConcert = refSlot ? formatConcertChordSlot(refSlot) : '';
  const nextSugs = refNns ? getFunctionalChordSuggestions(refNns.degree, refNns.quality) : [];

  return (
    <div className="space-y-3" data-testid="voice-leading-studio">
      {/* Desktop Studio Header & Transport Controls (Strictly hidden on < 768px mobile to eliminate duplicate UI) */}
      <div className="hidden md:block luthier-surface p-3.5 sm:p-4 space-y-2.5" data-testid="desktop-sequencer-header">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-display text-lg font-semibold" style={{ color: 'var(--pg-text-main)' }}>
              Voice-Leading Studio
            </h2>
            {/* Master Key Selector + Transpose Toggle */}
            <div
              className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md luthier-well font-mono text-xs"
              title="Change Master Key for Nashville numerals, presets, and optional progression transposition"
            >
              <span className="text-[10px] font-bold uppercase text-amber-400">Key</span>
              <select
                data-testid="progression-master-key-select"
                aria-label="Master Song Key"
                value={rootKey}
                onChange={e => handleMasterKeyChange(e.target.value)}
                className="bg-transparent text-amber-300 font-bold text-xs focus:outline-none cursor-pointer"
              >
                {CHROMATIC_SMART.map(k => (
                  <option key={k} value={k} className="bg-slate-900 text-white">
                    {k} ({getSmartKeySignatureMeta(k).signatureBadge})
                  </option>
                ))}
              </select>
              <label
                className="inline-flex items-center gap-1 pl-1.5 ml-1 border-l text-[10px] cursor-pointer select-none"
                style={{ borderColor: 'var(--pg-border)', color: 'var(--pg-text-muted)' }}
                title="When checked, changing the Master Key transposes all chord slots to preserve Nashville degree relationships"
              >
                <input
                  type="checkbox"
                  checked={transposeWithKey}
                  onChange={e => setTransposeWithKey(e.target.checked)}
                  className="rounded text-amber-500"
                />
                <span>Transpose</span>
              </label>
            </div>
            <span
              data-testid="progression-stats-pill"
              className="px-2 py-0.5 rounded luthier-well text-[11px] font-mono tabular-nums"
              style={{ color: 'var(--pg-text-muted)' }}
            >
              {computedPath.length} chords · {totalFretMovement} frets travel · {stationaryPivots} pivots · {totalPedalBends} bends · {totalCommonTones} common
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            {/* Undo / Redo */}
            {onUndo && (
              <div className="inline-flex items-center rounded luthier-well overflow-hidden">
                <button
                  type="button"
                  data-testid="prog-undo-btn"
                  disabled={!canUndo}
                  onClick={onUndo}
                  title="Undo last progression change (Cmd/Ctrl+Z)"
                  className="px-2 py-1 text-slate-300 hover:text-white disabled:opacity-35 cursor-pointer"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  data-testid="prog-redo-btn"
                  disabled={!canRedo}
                  onClick={onRedo}
                  title="Redo progression change (Cmd/Ctrl+Shift+Z)"
                  className="px-2 py-1 border-l border-[var(--pg-border)] text-slate-300 hover:text-white disabled:opacity-35 cursor-pointer"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div
              className="flex items-center gap-1 luthier-well px-2 py-1 font-mono"
              title="Playback tempo in Beats Per Minute (40–220 BPM)"
            >
              <span className="text-[11px]" style={{ color: 'var(--pg-text-muted)' }}>BPM</span>
              <input
                type="number"
                min="40"
                max="220"
                value={bpm}
                onChange={e => onBpmChange(Math.max(40, Math.min(220, parseInt(e.target.value, 10) || 85)))}
                className="w-11 bg-transparent text-xs font-mono font-bold text-amber-300 text-center tabular-nums"
              />
            </div>

            <label
              className="luthier-btn px-2 py-1 text-xs cursor-pointer select-none"
              title="Loop progression playback"
            >
              <input
                type="checkbox"
                checked={loop}
                onChange={e => onLoopChange(e.target.checked)}
                className="rounded text-amber-500"
              />
              <span>Loop</span>
            </label>

            {onCountInChange && (
              <button
                type="button"
                data-testid="prog-countin-btn"
                onClick={() => onCountInChange(!countIn)}
                title="Play a 4-beat metronome count-in before progression starts"
                className={`px-2 py-1 rounded-md border text-[11px] font-mono font-semibold cursor-pointer ${
                  countIn ? 'luthier-btn-brass' : 'luthier-btn'
                }`}
              >
                Count-In
              </button>
            )}

            {onLegatoGlideChange && (
              <button
                type="button"
                data-testid="prog-legato-toggle-btn"
                onClick={() => onLegatoGlideChange(!legatoGlide)}
                title={
                  legatoGlide
                    ? 'Legato Pedal-Glide ON: common strings sustain while pedals & <=2-fret slides bend smoothly'
                    : 'Re-Pick Mode: every chord re-strums freshly'
                }
                className={`px-2 py-1 rounded-md border text-[11px] font-semibold cursor-pointer ${
                  legatoGlide ? 'bg-amber-500/20 border-amber-400/60 text-amber-200' : 'luthier-btn'
                }`}
              >
                {legatoGlide ? 'Legato Glide' : 'Re-Pick'}
              </button>
            )}

            {onBackingBandChange && (
              <button
                type="button"
                data-testid="prog-backing-band-btn"
                onClick={() => onBackingBandChange(!backingBand)}
                title="Add Walking Bass, Rhodes Pad & Metronome Pulse during progression playback"
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-semibold cursor-pointer ${
                  backingBand ? 'bg-sky-500/20 border-sky-400/70 text-sky-200' : 'luthier-btn'
                }`}
              >
                <Music className="w-3 h-3" />
                <span>Band</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                soundEngine.init();
                onTogglePlay();
              }}
              title="Play or stop voice-led chord progression"
              className={`luthier-btn-live px-3 py-1.5 text-xs ${
                isPlaying ? '!bg-rose-600' : ''
              }`}
            >
              {isPlaying ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
              <span>{isPlaying ? (loopPairIdx !== null ? `Stop Pair #${loopPairIdx + 1}-${loopPairIdx + 2}` : 'Stop') : 'Play'}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveStudioDrawer('rules')}
              data-testid="progression-rules-drawer-btn"
              className="luthier-btn px-2.5 py-1.5 text-xs"
              title={`Configure Solver Fret Zone (${zoneLabel}), Voicing Type (${voicingLabel}), and Auto-Tie`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Voicing Rules</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveStudioDrawer('cadence')}
              data-testid="progression-cadence-drawer-btn"
              className="luthier-btn px-2.5 py-1.5 text-xs text-amber-300"
              title={`Explore functional chord continuations & cadences after Step #${safeFocusIdx + 1} (${refConcert})`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Cadence Ideas</span>
            </button>

            <SendActionMenu
              activeMode="progression"
              label="Export"
              onSendToTab={() => onExportToTab(computedPath)}
              onSendToCharts={onExportToChart ? () => onExportToChart(computedPath) : undefined}
            />
          </div>
        </div>

        {/* Quick Grip Size, Solver Intent Profile, View Mode & Fret-Click Safety Row */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t text-[11px]" style={{ borderColor: 'var(--pg-border)' }}>
          <div className="flex flex-wrap items-center gap-2">
            {/* Quick Right-Hand Grip Size Pills */}
            <div className="inline-flex items-center rounded-md p-0.5 luthier-well font-mono">
              <span className="px-1.5 text-[10px] uppercase text-slate-400">Grip:</span>
              {[
                { id: '3', label: '3-Str' },
                { id: '4', label: '4-Str' },
                { id: 'drop_2', label: 'Drop 2' },
                { id: 'all', label: 'Full Pocket' }
              ].map(opt => (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`prog-quick-grab-${opt.id}`}
                  onClick={() => onGrabFilterChange(opt.id)}
                  className={`px-2 py-0.5 rounded font-semibold cursor-pointer transition-colors ${
                    grabFilter === opt.id
                      ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* 4-Way Solver Intent Profile */}
            {onSolverProfileChange && (
              <div className="inline-flex items-center rounded-md p-0.5 luthier-well font-ui">
                <span className="px-1.5 text-[10px] font-mono uppercase text-slate-400">Intent:</span>
                {SOLVER_PROFILE_OPTIONS.map(prof => (
                  <button
                    key={prof.id}
                    type="button"
                    data-testid={`prog-profile-${prof.id}`}
                    title={prof.desc}
                    onClick={() => onSolverProfileChange(prof.id)}
                    className={`px-2 py-0.5 rounded font-semibold cursor-pointer transition-colors ${
                      solverProfile === prof.id
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {prof.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Cards / Thread Map / Split View Switcher */}
            <div className="inline-flex items-center rounded-md p-0.5 luthier-well font-mono" data-testid="prog-view-mode-switcher">
              {[
                { id: 'cards' as const, label: 'Cards' },
                { id: 'thread' as const, label: 'Thread Map' },
                { id: 'split' as const, label: 'Split' }
              ].map(vm => (
                <button
                  key={vm.id}
                  type="button"
                  data-testid={`prog-view-${vm.id}-btn`}
                  onClick={() => setViewMode(vm.id)}
                  className={`px-2 py-0.5 rounded font-semibold cursor-pointer transition-colors inline-flex items-center gap-1 ${
                    viewMode === vm.id
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {vm.id === 'thread' && <GitBranch className="w-3 h-3" />}
                  <span>{vm.label}</span>
                </button>
              ))}
            </div>

            {/* Non-Destructive Fretboard Click vs Slide & Re-Harmonize Toggle */}
            {onSlideReharmonizeChange && (
              <button
                type="button"
                data-testid="prog-slide-reharmonize-btn"
                onClick={() => onSlideReharmonizeChange(!slideReharmonize)}
                title={
                  slideReharmonize
                    ? 'Fret clicks transpose the active slot grip & chord symbol (Click to switch back to safe Re-Voicing)'
                    : 'Safe Neck Click: clicking a fret re-voices the current chord near that fret (hold Alt+Click to transpose chord)'
                }
                className={`px-2 py-0.5 rounded-md border font-mono font-semibold cursor-pointer ${
                  slideReharmonize
                    ? 'bg-rose-500/20 border-rose-400/70 text-rose-200'
                    : 'luthier-btn text-slate-300'
                }`}
              >
                {slideReharmonize ? 'Neck Click: Slide Chord' : 'Neck Click: Re-Voice Only'}
              </button>
            )}
          </div>
        </div>

        {/* Compact Preset + Chord Sequence Entry Strip */}
        <div className="flex flex-wrap items-center gap-2 p-2 luthier-well text-xs">
          <select
            defaultValue=""
            onChange={e => {
              if (e.target.value) handlePresetSelect(e.target.value);
            }}
            title={`Load a progression preset in Key of ${rootKey}`}
            className="py-1 px-2 rounded-md border text-xs font-medium cursor-pointer max-w-[215px]"
            style={{
              backgroundColor: 'var(--pg-bg-card)',
              borderColor: 'var(--pg-border)',
              color: 'var(--pg-text-main)'
            }}
          >
            <option value="">Load Preset ({rootKey})...</option>
            <option value="walkdown">Line Cliché / Slash Walkdown</option>
            <option value="turnaround">Classic Turnaround (Imaj7–vi–ii–V–I6)</option>
            <option value="pedal_pivot">Stationary Pedal Pivot Study</option>
            <option value="swing_ii_v">Western Swing Extended Turnaround</option>
            <option value="minor_ii_v">Minor Key Cadence</option>
            <option value="blues_jazz">Steelin&apos; 8-Bar Blues Changes</option>
            <option value="ragtime_cycle">Cycle of Dominant 7ths</option>
          </select>

          <button
            type="button"
            data-testid="prog-import-active-chart-btn"
            onClick={handleImportActiveChart}
            className="luthier-btn px-2.5 py-1 text-xs text-cyan-300"
            title="Pull all chord bars & beat durations from your active Nashville Chart into Voice-Leading Studio"
          >
            Import Active Chart
          </button>

          <input
            id="progChartInput"
            type="text"
            value={chartInput}
            onChange={e => {
              setChartInput(e.target.value);
              if (parseWarnings.length > 0) setParseWarnings([]);
            }}
            onKeyDown={e => {
              if (e.key === 'Enter') handleParseChart();
            }}
            placeholder="Type chords or NNS: Cadd9 Fsus4 G9sus4 E7b13 or 1 6m 2m7 57"
            className={`flex-1 min-w-[210px] py-1 px-2.5 rounded-md border text-xs font-mono ${
              invalidChartTokens.length > 0 ? 'border-rose-500 ring-1 ring-rose-500/40' : ''
            }`}
            style={{
              backgroundColor: 'var(--pg-bg-card)',
              borderColor: invalidChartTokens.length > 0 ? undefined : 'var(--pg-border)',
              color: 'var(--pg-text-main)'
            }}
          />

          {invalidChartTokens.length > 0 && (
            <span
              data-testid="prog-chart-invalid-token-badge"
              className="px-2 py-0.5 rounded bg-rose-950/70 border border-rose-500/50 text-[10.5px] font-mono font-bold text-rose-200"
            >
              Unrecognized: {invalidChartTokens.join(', ')}
            </span>
          )}

          {parseWarnings.length > 0 && (
            <span
              data-testid="prog-chart-warning-badge"
              className="px-2 py-0.5 rounded bg-amber-950/70 border border-amber-500/50 text-[10.5px] font-mono font-bold text-amber-200"
            >
              {parseWarnings[0]}
            </span>
          )}

          <button
            type="button"
            onClick={handleParseChart}
            className="luthier-btn-brass px-3 py-1 text-xs"
          >
            Parse
          </button>

          <div className="inline-flex items-center gap-1 font-mono">
            <button
              type="button"
              onClick={() => handleTranspose(-1)}
              className="luthier-btn px-2 py-1 text-[11px]"
              title="Transpose progression down 1 semitone"
            >
              -1 st
            </button>
            <button
              type="button"
              onClick={() => handleTranspose(1)}
              className="luthier-btn px-2 py-1 text-[11px]"
              title="Transpose progression up 1 semitone"
            >
              +1 st
            </button>
          </div>
        </div>
      </div>

      {/* Un-Nested Horizontal DAW Chord Timeline & Thread Ribbon */}
      <div className="luthier-surface p-3 sm:p-4 space-y-3">
        {/* Consolidated Mobile Studio (< 768px) — Zero Duplicate Desktop Header or Double Card Strip */}
        <div className="md:hidden space-y-2.5" data-testid="mobile-progression-timeline-section">
          {/* Compact Mobile Transport & Tempo Strip (>= 40px Touch Targets) */}
          <div
            data-testid="mobile-sequencer-transport"
            className="flex flex-wrap items-center justify-between gap-1.5 font-mono text-[11px]"
          >
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-testid="mobile-seq-play-btn"
                onClick={() => {
                  soundEngine.init();
                  onTogglePlay();
                }}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer ${
                  isPlaying ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
                }`}
              >
                {isPlaying ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                <span>{isPlaying ? 'Stop' : 'Play'}</span>
              </button>
              <button
                type="button"
                onClick={() => onLoopChange(!loop)}
                className={`min-h-[40px] px-2.5 py-1.5 rounded-lg border font-bold text-[11px] cursor-pointer ${
                  loop ? 'luthier-btn-brass' : 'luthier-btn'
                }`}
              >
                Loop
              </button>
            </div>
            <div className="inline-flex items-center rounded-lg luthier-well overflow-hidden">
              <button
                type="button"
                onClick={() => onBpmChange(Math.max(40, bpm - 5))}
                className="min-h-[40px] min-w-[36px] px-2 text-slate-300 font-bold cursor-pointer"
              >
                -5
              </button>
              <span className="px-1.5 text-amber-300 font-bold tabular-nums">{bpm}</span>
              <button
                type="button"
                onClick={() => onBpmChange(Math.min(220, bpm + 5))}
                className="min-h-[40px] min-w-[36px] px-2 text-slate-300 font-bold cursor-pointer"
              >
                +5
              </button>
            </div>
            <button
              type="button"
              data-testid="mobile-seq-add-chord-btn"
              onClick={() => {
                const last = focusedSlot || slots[slots.length - 1] || { root: rootKey || 'C', type: 'M', bass: 'any' };
                const next = [...slots, { root: last.root, type: last.type, bass: last.bass, beats: last.beats ?? 2 }];
                commitSlots(next);
                setFocusedSlotIdx(next.length - 1);
              }}
              className="min-h-[40px] px-2.5 py-1.5 rounded-lg luthier-btn text-[11px] font-bold"
            >
              + Chord
            </button>
          </div>

          {/* Mobile Studio Tools Row */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <button
              type="button"
              data-testid="mobile-seq-tools-toggle-btn"
              onClick={() => setMobileToolsOpen(prev => !prev)}
              className={`min-h-[40px] px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                mobileToolsOpen ? 'luthier-btn-brass' : 'luthier-btn'
              }`}
            >
              Presets / Parse
            </button>
            <button
              type="button"
              onClick={() => setActiveStudioDrawer('rules')}
              className="min-h-[40px] px-2.5 py-1 rounded-lg luthier-btn font-semibold"
            >
              Rules ({grabFilter === 'all' ? 'Full' : grabFilter === '4' ? '4-Str' : grabFilter === '3' ? '3-Str' : voicingLabel})
            </button>
            <button
              type="button"
              onClick={() => setActiveStudioDrawer('cadence')}
              className="min-h-[40px] px-2.5 py-1 rounded-lg luthier-btn text-amber-300 font-semibold"
            >
              Cadence
            </button>
            <button
              type="button"
              data-testid="mobile-seq-view-toggle-btn"
              onClick={() => setViewMode(prev => (prev === 'thread' ? 'cards' : 'thread'))}
              className={`min-h-[40px] px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                viewMode === 'thread' ? 'bg-emerald-600 text-white border-emerald-400' : 'luthier-btn'
              }`}
            >
              {viewMode === 'thread' ? 'Cards' : 'Thread'}
            </button>
            {onUndo && (
              <button
                type="button"
                disabled={!canUndo}
                onClick={onUndo}
                aria-label="Undo"
                className="min-h-[40px] min-w-[40px] px-2 py-1 rounded-lg luthier-btn disabled:opacity-35 inline-flex items-center justify-center"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
            )}
            <SendActionMenu
              activeMode="progression"
              label="Export"
              compact
              onSendToTab={() => onExportToTab(computedPath)}
              onSendToCharts={onExportToChart ? () => onExportToChart(computedPath) : undefined}
            />
          </div>

          {mobileToolsOpen && (
            <div className="p-2.5 rounded-xl luthier-well space-y-2 text-xs">
              <div className="flex items-center gap-1.5">
                <select
                  defaultValue=""
                  onChange={e => {
                    if (e.target.value) {
                      handlePresetSelect(e.target.value);
                      setMobileToolsOpen(false);
                    }
                  }}
                  aria-label="Mobile Load Preset"
                  className="flex-1 min-h-[40px] px-2 rounded-md border text-xs bg-[var(--pg-bg-card)] border-[var(--pg-border)] text-[var(--pg-text-main)]"
                >
                  <option value="">Load Preset ({rootKey})...</option>
                  <option value="walkdown">Line Cliché / Slash Walkdown</option>
                  <option value="turnaround">Classic Turnaround</option>
                  <option value="pedal_pivot">Stationary Pedal Pivot</option>
                  <option value="swing_ii_v">Western Swing Turnaround</option>
                  <option value="minor_ii_v">Minor Key Cadence</option>
                  <option value="blues_jazz">Steelin&apos; 8-Bar Blues</option>
                  <option value="ragtime_cycle">Cycle of Dominant 7ths</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    handleImportActiveChart();
                    setMobileToolsOpen(false);
                  }}
                  className="min-h-[40px] px-2.5 rounded-md luthier-btn text-cyan-300 font-semibold shrink-0"
                >
                  Import Chart
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={chartInput}
                  onChange={e => setChartInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') handleParseChart();
                  }}
                  placeholder="Chords or NNS: 1 6m 2m7 57"
                  className="flex-1 min-w-0 min-h-[40px] px-2.5 rounded-md border text-xs font-mono bg-[var(--pg-bg-card)] border-[var(--pg-border)] text-[var(--pg-text-main)]"
                />
                <button
                  type="button"
                  onClick={handleParseChart}
                  className="min-h-[40px] px-3 rounded-md luthier-btn-brass text-xs font-bold shrink-0"
                >
                  Parse
                </button>
              </div>
            </div>
          )}

          {/* Horizontal Timeline Pills */}
          <div
            data-testid="mobile-progression-timeline"
            className="flex items-center gap-2 overflow-x-auto snap-x snap-mandatory studio-scroll pb-1.5"
          >
            {slots.map((slot, idx) => {
              const c = new Chord(slot.root, slot.type, slot.bass);
              const displayChordName = slot.customChordLabel || c.name;
              const isPlayingSlot = activeStepIdx === idx;
              const isFocusedSlot = safeFocusIdx === idx;
              const nns = chordSlotToNnsItem(slot, rootKey || 'C');
              const degMeta = getChromaticDegreeMeta(nns.degree, nns.quality);
              const stepGrip = slot.lockedGrip || computedPath[idx];
              return (
                <button
                  key={idx}
                  type="button"
                  data-testid={`mobile-timeline-pill-${idx}`}
                  onClick={() => {
                    setFocusedSlotIdx(idx);
                    if (stepGrip) {
                      soundEngine.init();
                      onSelectGrip(stepGrip);
                    }
                  }}
                  className={`min-w-[116px] shrink-0 snap-center p-2.5 rounded-xl border text-left font-mono transition-all cursor-pointer ${
                    isPlaying && isPlayingSlot
                      ? 'bg-emerald-950/80 border-emerald-300 ring-2 ring-emerald-300'
                      : isFocusedSlot
                      ? 'bg-amber-500/20 border-[var(--pg-accent-amber)]'
                      : 'luthier-well'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      style={{ backgroundColor: degMeta.colorHex }}
                      className="px-1.5 py-0.2 rounded font-bold text-[10px] text-white"
                    >
                      {nns.degree}{nns.quality}
                    </span>
                    <span className="text-[10px] text-sky-300 font-semibold">
                      F{stepGrip?.fret ?? 0} · {slot.beats ?? 2}B
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-bold text-amber-300 truncate">
                    {idx + 1}. {displayChordName}
                  </div>
                </button>
              );
            })}
          </div>

          {focusedSlot && (
            <div
              data-testid="mobile-active-step-editor"
              className="p-2.5 rounded-xl luthier-well space-y-2 font-mono text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safeFocusIdx <= 0}
                    onClick={() => setFocusedSlotIdx(Math.max(0, safeFocusIdx - 1))}
                    className="min-h-[40px] min-w-[40px] px-2 rounded luthier-btn text-xs font-bold disabled:opacity-40"
                    aria-label="Previous Chord Step"
                  >
                    ◀
                  </button>
                  <span className="font-bold text-amber-300 px-1">
                    #{safeFocusIdx + 1}/{slots.length}
                  </span>
                  <button
                    type="button"
                    disabled={safeFocusIdx >= slots.length - 1}
                    onClick={() => setFocusedSlotIdx(Math.min(slots.length - 1, safeFocusIdx + 1))}
                    className="min-h-[40px] min-w-[40px] px-2 rounded luthier-btn text-xs font-bold disabled:opacity-40"
                    aria-label="Next Chord Step"
                  >
                    ▶
                  </button>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      const cur = focusedSlot.beats ?? 2;
                      const nextBeats: 1 | 2 | 4 = cur === 2 ? 4 : cur === 4 ? 1 : 2;
                      const next = [...slots];
                      next[safeFocusIdx] = { ...focusedSlot, beats: nextBeats };
                      commitSlots(next);
                    }}
                    className="min-h-[40px] px-2.5 rounded luthier-btn text-[11px] font-bold text-sky-300"
                    title="Cycle chord beat duration (1B / 2B / 4B)"
                  >
                    {focusedSlot.beats ?? 2}B
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSlotMute(safeFocusIdx)}
                    className={`min-h-[40px] px-2.5 rounded text-[11px] font-bold border cursor-pointer ${
                      mutedSlotSet.has(safeFocusIdx)
                        ? 'bg-rose-600 border-rose-400 text-white'
                        : 'luthier-btn'
                    }`}
                  >
                    {mutedSlotSet.has(safeFocusIdx) ? 'Muted' : 'Mute'}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleSlotSolo(safeFocusIdx)}
                    className={`min-h-[40px] px-2.5 rounded text-[11px] font-bold border cursor-pointer ${
                      soloSlotSet.has(safeFocusIdx)
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)]'
                        : 'luthier-btn'
                    }`}
                  >
                    Solo
                  </button>
                  {slots.length > 2 && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = [...slots];
                        next.splice(safeFocusIdx, 1);
                        commitSlots(next, shiftOverridesOnRemove(safeFocusIdx));
                        setFocusedSlotIdx(Math.max(0, Math.min(safeFocusIdx, next.length - 1)));
                      }}
                      className="min-h-[40px] px-2.5 rounded bg-rose-950/60 border border-rose-500/40 text-rose-300 text-[11px] font-bold cursor-pointer"
                    >
                      Del
                    </button>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <select
                  aria-label="Mobile Active Step Root"
                  value={focusedSlot.root}
                  onChange={e => {
                    const next = [...slots];
                    next[safeFocusIdx] = {
                      ...next[safeFocusIdx],
                      root: e.target.value,
                      customChordLabel: undefined,
                      lockedGrip: undefined
                    };
                    commitSlots(next, buildOverridesWithoutIdx(safeFocusIdx));
                  }}
                  className="min-h-[40px] p-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] text-xs font-mono"
                >
                  {getChromaticScaleForKey(rootKey).map(r => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
                <select
                  aria-label="Mobile Active Step Quality"
                  value={focusedSlot.type}
                  onChange={e => {
                    const next = [...slots];
                    next[safeFocusIdx] = {
                      ...next[safeFocusIdx],
                      type: e.target.value,
                      customChordLabel: undefined,
                      lockedGrip: undefined
                    };
                    commitSlots(next, buildOverridesWithoutIdx(safeFocusIdx));
                  }}
                  className="min-h-[40px] p-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] text-xs font-mono"
                >
                  {PROGRESSION_CHORD_QUALITIES.map(q => (
                    <option key={q} value={q}>{q}</option>
                  ))}
                </select>
                <select
                  aria-label="Mobile Active Step Bass"
                  value={focusedSlot.bass}
                  onChange={e => {
                    const next = [...slots];
                    next[safeFocusIdx] = {
                      ...next[safeFocusIdx],
                      bass: e.target.value,
                      customChordLabel: undefined,
                      lockedGrip: undefined
                    };
                    commitSlots(next, buildOverridesWithoutIdx(safeFocusIdx));
                  }}
                  className="min-h-[40px] p-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] text-xs text-amber-300 font-mono"
                >
                  <option value="any">Any Bass</option>
                  <option value="R">Root Pos</option>
                  <option value="3">1st Inv</option>
                  <option value="5">2nd Inv</option>
                  <option value="7">3rd Inv</option>
                  {getChromaticScaleForKey(rootKey).map(n => (
                    <option key={n} value={`note:${n}`}>/{n} Bass</option>
                  ))}
                </select>
              </div>
              {(() => {
                const stepAlts = computedPath[safeFocusIdx]?.allCandidates || [];
                const topAlts = stepAlts.slice(0, 6);
                if (topAlts.length === 0) return null;
                const activeCandIdx = computedPath[safeFocusIdx]?.candidateIdx ?? 0;
                return (
                  <div
                    data-testid="mobile-seq-alt-grips"
                    className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1"
                  >
                    <span className="text-[10px] text-slate-400 shrink-0 uppercase">Grips:</span>
                    {topAlts.map((g, gIdx) => {
                      const isCurFret = !focusedSlot.lockedGrip && gIdx === activeCandIdx;
                      return (
                        <button
                          key={`${g.fret}-${g.mechLabel}-${gIdx}`}
                          type="button"
                          onClick={() => {
                            if (focusedSlot.lockedGrip) {
                              const next = [...slots];
                              next[safeFocusIdx] = { ...focusedSlot, lockedGrip: undefined };
                              commitSlots(next, { ...stepOverrides, [safeFocusIdx]: gIdx });
                            } else {
                              setStepOverrides({ ...stepOverrides, [safeFocusIdx]: gIdx });
                            }
                            soundEngine.init();
                            onSelectGrip(g);
                          }}
                          className={`min-h-[36px] px-2.5 py-1 rounded-md border text-[10.5px] font-bold shrink-0 cursor-pointer ${
                            isCurFret
                              ? 'bg-amber-500 text-slate-950 border-amber-300'
                              : 'bg-slate-900 text-sky-300 border-slate-700'
                          }`}
                        >
                          Fr {g.fret} {g.mechLabel && g.mechLabel !== 'Open' ? `(${g.mechLabel})` : ''}
                        </button>
                      );
                    })}
                  </div>
                );
              })()}

              {/* Active Step Diagram on Mobile when in Cards View */}
              {viewMode !== 'thread' && computedPath[safeFocusIdx] && (() => {
                const stepGrip = computedPath[safeFocusIdx];
                const activeGrip = focusedSlot.lockedGrip || stepGrip;
                const c = new Chord(focusedSlot.root, focusedSlot.type, focusedSlot.bass);
                const label = focusedSlot.customChordLabel || c.name;
                const nns = chordSlotToNnsItem(focusedSlot, rootKey || 'C');
                const degMeta = getChromaticDegreeMeta(nns.degree, nns.quality);
                return (
                  <div className="flex justify-center pt-1">
                    <VerticalGripSlice
                      fret={activeGrip.fret}
                      isSlant={activeGrip.isSlant}
                      maxFret={activeGrip.maxFret}
                      mechs={activeGrip.mechList || []}
                      strings={activeGrip.strings || []}
                      stringFrets={activeGrip.stringFrets}
                      totalStrings={psg.notes.length}
                      psg={psg}
                      notesData={activeGrip.notesData}
                      bassStringIdx={activeGrip.bassStringIdx}
                      markerStyle={markerStyle}
                      compact={false}
                      isSelected
                      label={label}
                      badgeTitle={activeGrip.voicingBadgeLabel || activeGrip.polychordLabel}
                      nnsBadge={degMeta.romanLabel}
                      nnsColorHex={degMeta.colorHex}
                      onToggleString={sIdx => handleToggleStepString(safeFocusIdx, sIdx, activeGrip)}
                      onStrum={() => {
                        soundEngine.init();
                        onSelectGrip(activeGrip);
                      }}
                      onStampToTab={onStampGripToTab ? () => onStampGripToTab(activeGrip, label) : undefined}
                      onStampToChart={onStampGripToChart ? () => onStampGripToChart(activeGrip, label) : undefined}
                    />
                  </div>
                );
              })()}
            </div>
          )}
        </div>

        {/* Toggleable Connected Voice-Leading Thread Ribbon ('thread' or 'split') */}
        {(viewMode === 'thread' || viewMode === 'split') && (
          <VoiceLeadingThreadRibbon
            psg={psg}
            slots={slots}
            path={computedPath}
            focusedSlotIdx={safeFocusIdx}
            activeStepIdx={isPlaying ? activeStepIdx : -1}
            loopPairIdx={loopPairIdx}
            onSelectStep={idx => {
              setFocusedSlotIdx(idx);
              const g = slots[idx]?.lockedGrip || computedPath[idx];
              if (g) {
                soundEngine.init();
                onSelectGrip(g);
              }
            }}
            onOpenTransitionBridge={gapIdx => {
              setOpenBridgeGapIdx(prev => (prev === gapIdx ? null : gapIdx));
            }}
            onToggleLoopPair={gapIdx => {
              if (!onLoopPairIdxChange) return;
              onLoopPairIdxChange(loopPairIdx === gapIdx ? null : gapIdx);
            }}
          />
        )}

        {/* Passing-Chord Bridge Popover when triggered from Thread Map or Card Connector */}
        {openBridgeGapIdx !== null &&
          openBridgeGapIdx >= 0 &&
          openBridgeGapIdx < slots.length - 1 &&
          (() => {
            const pIdx = openBridgeGapIdx;
            const prevSlot = slots[pIdx];
            const nextSlot = slots[pIdx + 1];
            const bridges = suggestPassingBridges(
              prevSlot,
              nextSlot,
              computedPath[pIdx],
              computedPath[pIdx + 1],
              rootKey || 'C',
              psg
            );
            return (
              <div
                data-testid="passing-bridge-popover"
                className="p-3 rounded-xl luthier-popover space-y-2 text-xs font-ui"
              >
                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[var(--pg-border)]">
                  <div className="font-bold text-amber-300">
                    Transition #{pIdx + 1} → #{pIdx + 2} ({formatConcertChordSlot(prevSlot)} → {formatConcertChordSlot(nextSlot)})
                  </div>
                  <div className="flex items-center gap-1.5">
                    {onLoopPairIdxChange && (
                      <button
                        type="button"
                        data-testid={`bridge-loop-pair-btn-${pIdx}`}
                        onClick={() => onLoopPairIdxChange(loopPairIdx === pIdx ? null : pIdx)}
                        className={`px-2 py-0.5 rounded border text-[11px] font-mono font-semibold inline-flex items-center gap-1 cursor-pointer ${
                          loopPairIdx === pIdx ? 'bg-sky-600 border-sky-400 text-white' : 'luthier-btn text-sky-300'
                        }`}
                      >
                        <Repeat className="w-3 h-3" />
                        <span>{loopPairIdx === pIdx ? 'Stop Pair Loop' : `Loop Pair #${pIdx + 1}↔#${pIdx + 2}`}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setOpenBridgeGapIdx(null)}
                      className="px-1.5 text-slate-400 hover:text-white cursor-pointer font-bold"
                    >
                      ×
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {bridges.map(br => (
                    <button
                      key={br.id}
                      type="button"
                      data-testid={`bridge-insert-${br.id}`}
                      onClick={() => {
                        const nextSlots = [...slots];
                        nextSlots.splice(pIdx + 1, 0, br.slot);
                        commitSlots(nextSlots, shiftOverridesOnInsert(pIdx + 1));
                        setFocusedSlotIdx(pIdx + 1);
                        setOpenBridgeGapIdx(null);
                        showStudioToast(`Inserted passing bridge: ${br.title}`);
                      }}
                      className="p-2 rounded-lg border border-[var(--pg-border)] hover:border-amber-400 bg-[var(--pg-bg-recessed)] text-left transition-colors cursor-pointer space-y-1"
                    >
                      <div className="flex items-center justify-between gap-1 font-mono font-bold text-amber-300">
                        <span className="truncate">+ {br.title}</span>
                        {br.previewFret !== null && (
                          <span className="text-[10px] text-sky-300 shrink-0">
                            F{br.previewFret} · {br.previewMechLabel}
                          </span>
                        )}
                      </div>
                      <p className="text-[10.5px] leading-snug text-slate-300">{br.rationale}</p>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}

        {/* Desktop Horizontal Chord Sequence Cards (Strictly hidden on < 768px mobile & when in Thread-Only mode) */}
        {(viewMode === 'cards' || viewMode === 'split') && (
          <div
            data-testid="desktop-sequencer-cards-strip"
            className="hidden md:flex flex-wrap gap-2 items-stretch pb-1"
          >
            {(() => {
              let runningBeats = 0;
              return slots.map((slot, idx) => {
                const slotBeats = slot.beats ?? 2;
                const startsNewBar = idx > 0 && runningBeats > 0 && runningBeats % 4 === 0;
                const barNum = Math.floor(runningBeats / 4) + 1;
                runningBeats += slotBeats;

                const c = new Chord(slot.root, slot.type, slot.bass);
                const displayChordName = slot.customChordLabel || c.name;
                const isPlayingSlot = activeStepIdx === idx;
                const isFocusedSlot = safeFocusIdx === idx;
                const isEditingThisSlot = editingSlotPopoverIdx === idx;
                const nns = chordSlotToNnsItem(slot, rootKey || 'C');
                const degMeta = getChromaticDegreeMeta(nns.degree, nns.quality);
                const stepGrip = computedPath[idx];
                const activeStepGrip = slot.lockedGrip || stepGrip;
                const tr = stepGrip?.transition;

                const gripCandidates = activeStepGrip
                  ? analyzeGripChordCandidates({
                      grip: activeStepGrip,
                      psg,
                      keyRoot: rootKey || 'C',
                      currentSlot: slot,
                      prevSlot: slots[idx - 1],
                      nextSlot: slots[idx + 1]
                    })
                  : [];
                const selectedCandId =
                  gripCandidates.find(
                    opt =>
                      (slot.customChordLabel && opt.chordSymbol === slot.customChordLabel) ||
                      (!slot.customChordLabel &&
                        opt.kind === 'direct' &&
                        opt.root === slot.root &&
                        opt.type === slot.type &&
                        (opt.bass === slot.bass || (slot.bass === 'any' && opt.bass === 'R')))
                  )?.id ||
                  gripCandidates.find(opt => opt.root === slot.root && opt.type === slot.type)?.id ||
                  gripCandidates[0]?.id ||
                  '';

                const isMutedSlot = mutedSlotSet.has(idx) || (soloSlotSet.size > 0 && !soloSlotSet.has(idx));
                const isSoloSlot = soloSlotSet.has(idx);
                const inLoopPair = loopPairIdx !== null && (idx === loopPairIdx || idx === loopPairIdx + 1);

                return (
                  <React.Fragment key={idx}>
                    {/* Visual Barline Divider Every 4 Beats */}
                    {startsNewBar && (
                      <div
                        className="flex flex-col items-center justify-center px-0.5 select-none"
                        title={`Bar ${barNum}`}
                      >
                        <div className="w-[2px] h-full min-h-[140px] bg-amber-500/35 rounded-full" />
                        <span className="text-[9px] font-mono font-bold text-amber-400/75 mt-0.5">
                          B{barNum}
                        </span>
                      </div>
                    )}

                    {/* Clickable Transition Connector Badge between consecutive chord cards */}
                    {idx > 0 && tr && (
                      <div className="flex flex-col items-center justify-center px-0.5 shrink-0 text-center font-mono select-none gap-1">
                        <button
                          type="button"
                          data-testid={`slot-transition-btn-${idx - 1}`}
                          onClick={() => setOpenBridgeGapIdx(prev => (prev === idx - 1 ? null : idx - 1))}
                          className={`flex flex-col items-center justify-center p-1 rounded-lg border transition-colors cursor-pointer ${
                            openBridgeGapIdx === idx - 1
                              ? 'bg-amber-500/20 border-amber-400'
                              : 'border-transparent hover:border-[var(--pg-border-bright)] hover:bg-slate-900/60'
                          }`}
                          title={`Click to insert Passing Bridge or Loop Pair #${idx}↔#${idx + 1} · ${
                            tr.absFretDelta === 0
                              ? `Stationary Pedal Pivot (${tr.pedalBendTones || 0} pedal bends, ${tr.commonTones} common)`
                              : `Bar moves ${tr.fretDelta > 0 ? `+${tr.fretDelta}` : tr.fretDelta} frets (${tr.commonTones} common)`
                          }`}
                        >
                          <ArrowRight
                            className={`w-3.5 h-3.5 ${
                              tr.absFretDelta === 0 ? 'text-emerald-400' : 'text-slate-500'
                            }`}
                          />
                          <span
                            className={`mt-0.5 text-[10px] font-semibold whitespace-nowrap ${
                              tr.absFretDelta === 0
                                ? 'text-emerald-400'
                                : tr.absFretDelta > 2
                                ? 'text-amber-400'
                                : 'text-slate-400'
                            }`}
                          >
                            {tr.absFretDelta === 0
                              ? (tr.pedalBendTones ? `${tr.pedalBendTones} bend` : 'Pivot')
                              : `${tr.fretDelta > 0 ? `+${tr.fretDelta}` : tr.fretDelta}fr`}
                          </span>
                          <span className="text-[9px] text-slate-500 whitespace-nowrap">
                            {tr.sameStringTones ? `${tr.sameStringTones} tied` : `${tr.commonTones} com`}
                          </span>
                        </button>
                        {onLoopPairIdxChange && (
                          <button
                            type="button"
                            data-testid={`slot-loop-pair-btn-${idx - 1}`}
                            onClick={() => onLoopPairIdxChange(loopPairIdx === idx - 1 ? null : idx - 1)}
                            title={loopPairIdx === idx - 1 ? 'Stop 2-chord pair loop' : `Loop Step #${idx} ↔ #${idx + 1}`}
                            className={`p-0.5 rounded border cursor-pointer ${
                              loopPairIdx === idx - 1
                                ? 'bg-sky-600 border-sky-400 text-white'
                                : 'border-slate-800 text-slate-500 hover:text-sky-300'
                            }`}
                          >
                            <Repeat className="w-2.5 h-2.5" />
                          </button>
                        )}
                      </div>
                    )}

                    <div
                      data-slot-card={idx}
                      data-pg-context-type="progression-step"
                      data-pg-context-payload={JSON.stringify({
                        stepIndex: idx,
                        chordName: `${slot.root}${slot.type === 'M' ? '' : slot.type}`,
                        fret: stepGrip?.fret ?? 0,
                        mechLabel: stepGrip?.mechLabel ?? 'Open',
                        grip: stepGrip
                      })}
                      onClick={() => {
                        setFocusedSlotIdx(idx);
                        if (activeStepGrip && !isMutedSlot) {
                          soundEngine.init();
                          onSelectGrip(activeStepGrip);
                        }
                      }}
                      className={`prog-step-card flex flex-col justify-between gap-1.5 p-2.5 rounded-xl border transition-all cursor-pointer relative min-w-[176px] shrink-0 ${
                        isMutedSlot ? 'opacity-45' : ''
                      } ${
                        isPlaying && isPlayingSlot
                          ? 'bg-emerald-950/60 border-emerald-400 ring-2 ring-emerald-400 shadow-[0_0_16px_rgba(16,185,129,0.35)]'
                          : inLoopPair
                          ? 'bg-sky-950/35 border-sky-400/80 ring-1 ring-sky-400/40'
                          : isPlayingSlot
                          ? 'bg-emerald-950/30 border-emerald-400'
                          : isFocusedSlot
                          ? 'luthier-well border-[var(--pg-accent-amber)] ring-1 ring-[var(--pg-accent-amber)]'
                          : 'luthier-well hover:border-[var(--pg-border-bright)]'
                      }`}
                    >
                      <div className="space-y-1.5">
                        {isPlaying && isPlayingSlot && (
                          <div
                            data-testid={`slot-now-playing-badge-${idx}`}
                            className="px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 font-mono font-bold text-[9.5px] uppercase tracking-wider flex items-center justify-between"
                          >
                            <span>Playing</span>
                            <span>F{activeStepGrip?.fret ?? 0}</span>
                          </div>
                        )}

                        {/* Row 1: Chord Title + Controls */}
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span
                              style={{ backgroundColor: degMeta.colorHex }}
                              className="px-1.5 py-0.2 rounded font-mono font-bold text-[10px] text-white shrink-0"
                            >
                              {nns.degree}{nns.quality}
                            </span>
                            <button
                              type="button"
                              data-testid={`slot-chord-title-${idx}`}
                              onClick={e => {
                                e.stopPropagation();
                                setFocusedSlotIdx(idx);
                                setEditingSlotPopoverIdx(prev => (prev === idx ? null : idx));
                              }}
                              className="text-xs font-bold font-mono text-amber-300 hover:underline truncate cursor-pointer text-left"
                            >
                              {idx + 1}. {displayChordName}
                            </button>
                          </div>

                          <div className="flex items-center gap-0.5 shrink-0" onClick={e => e.stopPropagation()}>
                            <button
                              type="button"
                              data-testid={`slot-beats-btn-${idx}`}
                              onClick={() => {
                                const cur = slot.beats ?? 2;
                                const nextBeats: 1 | 2 | 4 = cur === 2 ? 4 : cur === 4 ? 1 : 2;
                                const next = [...slots];
                                next[idx] = { ...slot, beats: nextBeats };
                                commitSlots(next);
                              }}
                              title="Cycle beat length for this chord (1B / 2B / 4B)"
                              className="px-1 py-0.2 rounded text-[9.5px] font-mono font-bold border border-[var(--pg-border)] text-sky-300 hover:border-sky-400 cursor-pointer"
                            >
                              {slotBeats}B
                            </button>
                            <button
                              type="button"
                              data-testid={`slot-edit-btn-${idx}`}
                              onClick={() => {
                                setFocusedSlotIdx(idx);
                                setEditingSlotPopoverIdx(prev => (prev === idx ? null : idx));
                              }}
                              className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-semibold border cursor-pointer ${
                                isEditingThisSlot
                                  ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                                  : 'border-[var(--pg-border)] text-slate-300 hover:text-white'
                              }`}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              data-testid={`slot-mute-btn-${idx}`}
                              onClick={() => toggleSlotMute(idx)}
                              className={`px-1 py-0.2 rounded text-[9.5px] font-mono font-bold border cursor-pointer ${
                                mutedSlotSet.has(idx)
                                  ? 'bg-rose-600 border-rose-400 text-white'
                                  : 'border-[var(--pg-border)] text-slate-400 hover:text-white'
                              }`}
                            >
                              M
                            </button>
                            <button
                              type="button"
                              data-testid={`slot-solo-btn-${idx}`}
                              onClick={() => toggleSlotSolo(idx)}
                              className={`px-1 py-0.2 rounded text-[9.5px] font-mono font-bold border cursor-pointer ${
                                isSoloSlot
                                  ? 'bg-amber-400 border-amber-200 text-slate-950'
                                  : 'border-[var(--pg-border)] text-slate-400 hover:text-amber-300'
                              }`}
                            >
                              S
                            </button>
                          </div>
                        </div>

                        {/* Row 2: Fret & Pedal Readout */}
                        {stepGrip && (
                          <div className="flex items-center justify-between gap-1 text-[10px] font-mono tabular-nums px-0.5">
                            <span className="text-sky-300 font-semibold truncate">
                              Fret {stepGrip.fret} · {(stepGrip.mechList || []).map(m => m.replace(/_Half$/i, '½').replace(/_Full$/i, '')).join('+') || 'Open'}
                            </span>
                            <span style={{ color: 'var(--pg-text-muted)' }}>{degMeta.romanLabel}</span>
                          </div>
                        )}

                        {/* Alt Voicing Picker */}
                        {stepGrip?.allCandidates && stepGrip.allCandidates.length > 1 && (
                          <select
                            aria-label={`Alt Grip Step ${idx + 1}`}
                            value={stepGrip.candidateIdx}
                            onClick={e => e.stopPropagation()}
                            onChange={e => {
                              const cIdx = parseInt(e.target.value, 10);
                              commitSlots(slots, { ...stepOverrides, [idx]: cIdx });
                              const chosenCand = stepGrip.allCandidates?.[cIdx];
                              if (chosenCand) {
                                soundEngine.init();
                                onSelectGrip(chosenCand);
                              }
                            }}
                            className="w-full p-1 rounded border text-[10px] font-mono tabular-nums"
                            style={{
                              backgroundColor: 'var(--pg-bg-card)',
                              borderColor: 'var(--pg-border)',
                              color: 'var(--pg-text-main)'
                            }}
                          >
                            {stepGrip.allCandidates.map((cand, cIdx) => (
                              <option key={cIdx} value={cIdx}>
                                Alt F{cand.fret} · {(cand.mechList || []).map(m => m.replace(/_Half$/i, '½').replace(/_Full$/i, '')).join('+') || 'Open'}
                              </option>
                            ))}
                          </select>
                        )}

                        {/* Inline Step Editor Popover */}
                        {isEditingThisSlot && (
                          <div
                            data-testid={`slot-chord-editor-popover-${idx}`}
                            onClick={e => e.stopPropagation()}
                            className="luthier-popover p-2 space-y-1.5 font-mono text-xs"
                          >
                            <div className="flex items-center justify-between text-[10px] font-bold pb-1 border-b" style={{ borderColor: 'var(--pg-border)' }}>
                              <span>Edit Step #{idx + 1}</span>
                              <div className="flex items-center gap-1">
                                {idx > 0 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = [...slots];
                                      const tmp = next[idx - 1];
                                      next[idx - 1] = next[idx];
                                      next[idx] = tmp;
                                      commitSlots(next, swapOverrides(idx - 1, idx));
                                      setFocusedSlotIdx(idx - 1);
                                      setEditingSlotPopoverIdx(idx - 1);
                                    }}
                                    title="Move left"
                                    className="px-1 rounded border border-[var(--pg-border)] text-slate-300 cursor-pointer"
                                  >
                                    ‹
                                  </button>
                                )}
                                {idx < slots.length - 1 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = [...slots];
                                      const tmp = next[idx + 1];
                                      next[idx + 1] = next[idx];
                                      next[idx] = tmp;
                                      commitSlots(next, swapOverrides(idx, idx + 1));
                                      setFocusedSlotIdx(idx + 1);
                                      setEditingSlotPopoverIdx(idx + 1);
                                    }}
                                    title="Move right"
                                    className="px-1 rounded border border-[var(--pg-border)] text-slate-300 cursor-pointer"
                                  >
                                    ›
                                  </button>
                                )}
                                {slots.length > 2 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = [...slots];
                                      next.splice(idx, 1);
                                      commitSlots(next, shiftOverridesOnRemove(idx));
                                      setEditingSlotPopoverIdx(null);
                                      setFocusedSlotIdx(Math.max(0, Math.min(idx, next.length - 1)));
                                    }}
                                    title="Remove chord slot"
                                    className="p-0.5 rounded text-rose-400 hover:bg-rose-950/50 cursor-pointer"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setEditingSlotPopoverIdx(null)}
                                  className="px-1 text-slate-400 hover:text-white cursor-pointer"
                                >
                                  ×
                                </button>
                              </div>
                            </div>

                            {gripCandidates.length > 0 && activeStepGrip && (
                              <select
                                data-testid={`slot-chord-function-select-${idx}`}
                                value={selectedCandId}
                                onChange={e => {
                                  const chosen = gripCandidates.find(opt => opt.id === e.target.value);
                                  if (!chosen) return;
                                  const { nextSlot, nextGrip } = applyGripChordOptionToSlotAndGrip({
                                    slot,
                                    grip: activeStepGrip,
                                    option: chosen,
                                    psg
                                  });
                                  const next = [...slots];
                                  next[idx] = nextSlot;
                                  commitSlots(next, buildOverridesWithoutIdx(idx));
                                  setFocusedSlotIdx(idx);
                                  onSelectGrip(nextGrip);
                                }}
                                className="w-full p-1 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] text-[10px] text-amber-300 font-mono"
                              >
                                <optgroup label="Direct Matches">
                                  {gripCandidates
                                    .filter(opt => opt.kind === 'direct')
                                    .map(opt => (
                                      <option key={opt.id} value={opt.id}>{opt.dropdownLabel}</option>
                                    ))}
                                </optgroup>
                                {gripCandidates.some(opt => opt.kind === 'implied') && (
                                  <optgroup label="Implied / Rootless Matches">
                                    {gripCandidates
                                      .filter(opt => opt.kind === 'implied')
                                      .map(opt => (
                                        <option key={opt.id} value={opt.id}>{opt.dropdownLabel}</option>
                                      ))}
                                  </optgroup>
                                )}
                              </select>
                            )}

                            <div className="grid grid-cols-2 gap-1">
                              <select
                                value={slot.root}
                                onChange={e => {
                                  const next = [...slots];
                                  next[idx] = {
                                    ...next[idx],
                                    root: e.target.value,
                                    customChordLabel: undefined,
                                    lockedGrip: undefined
                                  };
                                  commitSlots(next, buildOverridesWithoutIdx(idx));
                                  setFocusedSlotIdx(idx);
                                }}
                                className="p-1 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] text-xs font-mono"
                              >
                                {getChromaticScaleForKey(rootKey).map(r => (
                                  <option key={r} value={r}>{r}</option>
                                ))}
                              </select>
                              <select
                                value={slot.type}
                                onChange={e => {
                                  const next = [...slots];
                                  next[idx] = {
                                    ...next[idx],
                                    type: e.target.value,
                                    customChordLabel: undefined,
                                    lockedGrip: undefined
                                  };
                                  commitSlots(next, buildOverridesWithoutIdx(idx));
                                  setFocusedSlotIdx(idx);
                                }}
                                className="p-1 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] text-xs font-mono"
                              >
                                {PROGRESSION_CHORD_QUALITIES.map(q => (
                                  <option key={q} value={q}>{q}</option>
                                ))}
                              </select>
                            </div>

                            <select
                              value={slot.bass}
                              onChange={e => {
                                const next = [...slots];
                                next[idx] = {
                                  ...next[idx],
                                  bass: e.target.value,
                                  customChordLabel: undefined,
                                  lockedGrip: undefined
                                };
                                commitSlots(next, buildOverridesWithoutIdx(idx));
                                setFocusedSlotIdx(idx);
                              }}
                              className="w-full p-1 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] text-[11px] text-amber-300 font-mono"
                            >
                              <option value="any">Any Bass</option>
                              <option value="R">Root Pos</option>
                              <option value="3">1st Inv (3rd)</option>
                              <option value="5">2nd Inv (5th)</option>
                              <option value="7">3rd Inv (7th)</option>
                              {getChromaticScaleForKey(rootKey).map(n => (
                                <option key={n} value={`note:${n}`}>/{n} Bass</option>
                              ))}
                            </select>
                          </div>
                        )}

                        {slot.lockedGrip && (
                          <div
                            onClick={e => e.stopPropagation()}
                            className="flex items-center justify-between gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-[10px] font-mono text-amber-300"
                          >
                            <span className="truncate font-semibold">
                              Pinned F{slot.lockedGrip.fret} · {slot.lockedGrip.mechLabel}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...slots];
                                next[idx] = { ...next[idx], lockedGrip: undefined, customChordLabel: undefined };
                                commitSlots(next);
                              }}
                              className="text-slate-400 hover:text-white px-1 cursor-pointer"
                            >
                              ×
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Grip Fingerboard Slice with Direct String Toggle */}
                      {stepGrip && (
                        <VerticalGripSlice
                          fret={stepGrip.fret}
                          isSlant={stepGrip.isSlant}
                          maxFret={stepGrip.maxFret}
                          mechs={stepGrip.mechList || []}
                          strings={stepGrip.strings || []}
                          stringFrets={stepGrip.stringFrets}
                          totalStrings={psg.notes.length}
                          psg={psg}
                          notesData={stepGrip.notesData}
                          bassStringIdx={stepGrip.bassStringIdx}
                          markerStyle={markerStyle}
                          compact={false}
                          isSelected={isPlayingSlot || isFocusedSlot}
                          label={displayChordName}
                          badgeTitle={stepGrip.voicingBadgeLabel || stepGrip.polychordLabel}
                          nnsBadge={degMeta.romanLabel}
                          nnsColorHex={degMeta.colorHex}
                          onToggleString={sIdx => handleToggleStepString(idx, sIdx, activeStepGrip || stepGrip)}
                          onSelect={() => {
                            setFocusedSlotIdx(idx);
                            soundEngine.init();
                            onSelectGrip(activeStepGrip || stepGrip);
                          }}
                          onStrum={() => {
                            setFocusedSlotIdx(idx);
                            soundEngine.init();
                            onSelectGrip(activeStepGrip || stepGrip);
                          }}
                          onStampToTab={
                            onStampGripToTab
                              ? () => onStampGripToTab(activeStepGrip || stepGrip, displayChordName)
                              : undefined
                          }
                          onStampToChart={
                            onStampGripToChart
                              ? () => onStampGripToChart(activeStepGrip || stepGrip, displayChordName)
                              : undefined
                          }
                        />
                      )}
                    </div>
                  </React.Fragment>
                );
              });
            })()}

            {/* Trailing Add Chord Card */}
            <button
              type="button"
              onClick={() => {
                const last = slots[slots.length - 1] || { root: rootKey || 'C', type: 'M', bass: 'any' };
                const next = [...slots, { ...last, beats: last.beats ?? 2 }];
                commitSlots(next);
                setFocusedSlotIdx(next.length - 1);
              }}
              className="min-w-[96px] shrink-0 rounded-xl border border-dashed border-[var(--pg-border-bright)] hover:border-[var(--pg-accent-amber)] flex flex-col items-center justify-center gap-1 p-3 text-xs font-medium text-slate-400 hover:text-amber-300 transition-colors cursor-pointer"
              title="Append a new chord step"
            >
              <Plus className="w-4 h-4" />
              <span>Add Step</span>
            </button>
          </div>
        )}
      </div>

      {/* Voicing Rules Slide-Over Drawer (Solver Rules Only — Strictly Separated from Cadence Suggestions) */}
      <InspectorDrawer
        isOpen={activeStudioDrawer === 'rules'}
        onClose={() => setActiveStudioDrawer('none')}
        title="Voicing Rules"
        subtitle="Constrain the voice-leading solver neck pocket, voicing shape, and auto-tie behavior"
        testId="progression-rules-drawer"
      >
        <div className="space-y-4 font-ui text-xs">
          <div className="flex items-center justify-between gap-2 pb-3 border-b" style={{ borderColor: 'var(--pg-border)' }}>
            <span className="text-[11px]" style={{ color: 'var(--pg-text-muted)' }}>
              Active: <strong className="text-amber-300">{zoneLabel} · {voicingLabel}</strong>
            </span>
            <button
              type="button"
              onClick={() => setActiveStudioDrawer('cadence')}
              className="luthier-btn px-2 py-1 text-[11px] text-amber-300"
            >
              Switch to Cadence Ideas →
            </button>
          </div>

          {/* Fret Zone */}
          <div className="space-y-1.5">
            <label
              className="block text-[10.5px] font-semibold uppercase tracking-[0.12em]"
              style={{ color: 'var(--pg-text-muted)' }}
            >
              Solver Fret Zone
            </label>
            <select
              value={anchorZone}
              onChange={e => onAnchorZoneChange(e.target.value)}
              className="w-full p-2 rounded-lg border text-xs font-medium"
              style={{
                backgroundColor: 'var(--pg-bg-recessed)',
                borderColor: 'var(--pg-border)',
                color: 'var(--pg-text-main)'
              }}
            >
              <option value="any">Entire Neck (Frets 0–15/24)</option>
              <option value="0-4">Open / Low Pocket (Frets 0–4)</option>
              <option value="3-7">Lower-Mid Pocket (Frets 3–7)</option>
              <option value="5-9">Pedals-Down / Mid Pocket (Frets 5–9)</option>
              <option value="7-11">Upper-Mid Pocket (Frets 7–11)</option>
              <option value="locked">Lock Near Highlighted Fret (±2 Frets)</option>
            </select>
          </div>

          {/* 14-Type Voicing Architecture + All Note-Count Presets */}
          <div id="progVoicingTaxonomySelect" className="space-y-1.5">
            <label
              htmlFor="selectVoicingType"
              className="block text-[10.5px] font-semibold uppercase tracking-[0.12em]"
              style={{ color: 'var(--pg-text-muted)' }}
            >
              Voicing Type
            </label>
            <select
              id="selectVoicingType"
              data-testid="progression-select-voicing-type"
              value={grabFilter}
              onChange={e => {
                const nextV = e.target.value;
                onGrabFilterChange(nextV);
                const spec = VOICING_TYPE_CATALOG[nextV as VoicingTypeId];
                if (spec && nextV !== 'all') {
                  showStudioToast(`Voicing: ${spec.shortBadge} — ${spec.formula}`, { duration: 3000 });
                }
              }}
              className="w-full p-2 rounded-lg border text-xs font-medium"
              style={{
                backgroundColor: 'var(--pg-bg-recessed)',
                borderColor: 'var(--pg-border)',
                color: 'var(--pg-text-main)'
              }}
            >
              <optgroup label="Note-Count Presets">
                <option value="4">4-Note Grips (T·I·M·R Right Hand)</option>
                <option value="3">3-Note Triads / Shells (T·I·M)</option>
                <option value="all">Full Pocket (All Chord Tones)</option>
              </optgroup>
              {VOICING_CATEGORY_GROUPS.map(group => (
                <optgroup key={group.category} label={group.category}>
                  {group.items.map(spec => (
                    <option key={spec.id} value={spec.id}>{spec.label}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          {/* Rootless & Bar Slants Options */}
          <div className="space-y-2">
            {onAllowRootlessChange && (
              <label className="flex items-center gap-2 p-2.5 luthier-well cursor-pointer select-none">
                <input
                  type="checkbox"
                  data-testid="prog-rules-rootless-checkbox"
                  checked={allowRootless}
                  onChange={e => onAllowRootlessChange(e.target.checked)}
                  className="rounded text-amber-500"
                />
                <div>
                  <div className="font-semibold text-sky-300">Rootless OK (Band Voicings)</div>
                  <div className="text-[11px]" style={{ color: 'var(--pg-text-muted)' }}>
                    Allow 3–7–9–13 shell grips when playing with bass or full band.
                  </div>
                </div>
              </label>
            )}

            {onIncludeSlantsChange && (
              <label className="flex items-center gap-2 p-2.5 luthier-well cursor-pointer select-none">
                <input
                  type="checkbox"
                  data-testid="prog-rules-slants-checkbox"
                  checked={includeSlants}
                  onChange={e => onIncludeSlantsChange(e.target.checked)}
                  className="rounded text-amber-500"
                />
                <div>
                  <div className="font-semibold text-purple-300">Allow Bar Slants (±2 Frets)</div>
                  <div className="text-[11px]" style={{ color: 'var(--pg-text-muted)' }}>
                    Include forward &amp; reverse bar slants for smooth chromatic voice-leading.
                  </div>
                </div>
              </label>
            )}

            {/* Auto-Tie in Tab */}
            <label
              id="progAutoTieCheckboxWrap"
              className="flex items-center gap-2 p-2.5 luthier-well cursor-pointer select-none"
            >
              <input
                type="checkbox"
                checked={exportTies}
                onChange={e => onExportTiesChange(e.target.checked)}
                className="rounded text-amber-500"
              />
              <div>
                <div className="font-semibold text-amber-300">Auto-Tie Common Tones in Tab</div>
                <div className="text-[11px]" style={{ color: 'var(--pg-text-muted)' }}>
                  Automatically tie stationary strings when exporting to Tab &amp; Staff Studio.
                </div>
              </div>
            </label>
          </div>
        </div>
      </InspectorDrawer>

      {/* Dedicated Cadence & Continuation Ideas Drawer (Strictly Separated from Voicing Rules) */}
      <InspectorDrawer
        isOpen={activeStudioDrawer === 'cadence'}
        onClose={() => setActiveStudioDrawer('none')}
        title="Cadence & Continuation Ideas"
        subtitle={refSlot ? `Functional next chords after Step #${safeFocusIdx + 1} (${refConcert})` : 'Select a chord card to explore harmonic continuations'}
        testId="progression-cadence-drawer"
      >
        <div className="space-y-4 font-ui text-xs">
          <div className="flex items-center justify-between gap-2 pb-3 border-b" style={{ borderColor: 'var(--pg-border)' }}>
            <span className="text-[11px]" style={{ color: 'var(--pg-text-muted)' }}>
              Key of <strong className="text-amber-300">{rootKey}</strong> · Step #{safeFocusIdx + 1} ({refConcert || 'None'})
            </span>
            <button
              type="button"
              onClick={() => setActiveStudioDrawer('rules')}
              className="luthier-btn px-2 py-1 text-[11px]"
            >
              Solver Rules →
            </button>
          </div>

          {refSlot && refNns ? (
            <div className="space-y-2.5">
              {nextSugs.map(sug => {
                const meta = getChromaticDegreeMeta(sug.degree, sug.quality);
                const targetSlot: ChordSlot = {
                  ...nnsChordItemToChordSlot(
                    { degree: sug.degree, quality: sug.quality, bassDegree: sug.bassDegree },
                    rootKey || 'C'
                  ),
                  beats: 2
                };
                const targetConcert = formatConcertChordSlot(targetSlot);
                return (
                  <div
                    key={sug.id}
                    style={{ borderLeft: `3px solid ${meta.colorHex}` }}
                    className="luthier-well p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          style={{ backgroundColor: meta.colorHex }}
                          className="px-1.5 py-0.5 rounded font-mono font-bold text-[10px] text-white"
                        >
                          {sug.nnsDisplay}
                        </span>
                        <span className="font-bold text-amber-300 text-xs">{targetConcert}</span>
                      </div>
                      <span className="text-[10px] font-mono uppercase" style={{ color: 'var(--pg-text-muted)' }}>
                        {sug.category}
                      </span>
                    </div>
                    <p className="text-[11px] leading-snug" style={{ color: 'var(--pg-text-main)' }}>
                      {sug.reason}
                    </p>
                    <div className="flex items-center justify-end gap-1.5 pt-1">
                      {safeFocusIdx < slots.length - 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const next = [...slots];
                            next.splice(safeFocusIdx + 1, 0, targetSlot);
                            commitSlots(next, shiftOverridesOnInsert(safeFocusIdx + 1));
                            setFocusedSlotIdx(safeFocusIdx + 1);
                          }}
                          className="luthier-btn px-2 py-0.5 text-[10.5px]"
                        >
                          + Insert After #{safeFocusIdx + 1}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...slots, targetSlot];
                          commitSlots(next);
                          setFocusedSlotIdx(next.length - 1);
                        }}
                        className="luthier-btn-brass px-2 py-0.5 text-[10.5px]"
                      >
                        + Append to End
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs" style={{ color: 'var(--pg-text-muted)' }}>
              Click any chord card on the timeline to inspect cadence suggestions.
            </p>
          )}
        </div>
      </InspectorDrawer>
    </div>
  );
};

