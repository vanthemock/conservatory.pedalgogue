import React from 'react';
import { Play, Square, Plus, Trash2 } from 'lucide-react';
import { ChordSlot, GripCandidate, MarkerStyle, ProgressionPathStep, VoicingTypeId } from '../../types/pedalSteel';
import {
  Chord,
  PedalSteelGuitar,
  getChromaticScaleForKey,
  parseChordSymbolToken,
  chordSlotToNnsItem,
  nnsChordItemToChordSlot,
  computeProgressionVoiceLeading,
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
import { ModularSection, useModuleLayout } from '../ModularSection';
import {
  analyzeGripChordCandidates,
  applyGripChordOptionToSlotAndGrip
} from '../../utils/workspaceUxEngine';
import { showStudioToast } from '../../utils/studioToast';
import { useStudioTier } from '../../contexts/StudioContexts';

const DEFAULT_SEQ_MODULES = [
  {
    id: 'presets_and_parser',
    defaultCollapsed: typeof window !== 'undefined' && window.innerWidth < 768
  },
  { id: 'chord_slots', defaultCollapsed: false },
  { id: 'cadence_assistant', defaultCollapsed: true }
];

interface SequencerViewProps {
  psg: PedalSteelGuitar;
  rootKey: string;
  slots: ChordSlot[];
  onSlotsChange: (slots: ChordSlot[]) => void;
  anchorZone: string;
  onAnchorZoneChange: (zone: string) => void;
  grabFilter: string;
  onGrabFilterChange: (grab: string) => void;
  exportTies: boolean;
  onExportTiesChange: (exportTies: boolean) => void;
  bpm: number;
  onBpmChange: (bpm: number) => void;
  loop: boolean;
  onLoopChange: (loop: boolean) => void;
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
  slots,
  onSlotsChange,
  anchorZone,
  onAnchorZoneChange,
  grabFilter,
  onGrabFilterChange,
  exportTies,
  onExportTiesChange,
  bpm,
  onBpmChange,
  loop,
  onLoopChange,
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
  const [internalStepOverrides, setInternalStepOverrides] = React.useState<Record<number, number>>({});
  const [internalFocusedSlotIdx, setInternalFocusedSlotIdx] = React.useState<number | null>(0);
  const studioTier = useStudioTier();
  const [mutedSlotSet, setMutedSlotSet] = React.useState<Set<number>>(new Set());
  const [soloSlotSet, setSoloSlotSet] = React.useState<Set<number>>(new Set());
  const [editingSlotPopoverIdx, setEditingSlotPopoverIdx] = React.useState<number | null>(null);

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
      stepOverrides
    );
  }, [externalComputedPath, slots, psg.notes.join(','), anchorZone, grabFilter, lockedFretAnchor, stepOverrides]);

  let totalFretMovement = 0;
  let totalCommonTones = 0;
  let stationaryPivots = 0;

  computedPath.forEach((st, idx) => {
    if (idx > 0 && st.transition) {
      totalFretMovement += st.transition.absFretDelta;
      totalCommonTones += st.transition.commonTones;
      if (st.transition.absFretDelta === 0) stationaryPivots++;
    }
  });

  const handlePresetSelect = (presetKey: string) => {
    if (!presetKey) return;
    const PRESETS: Record<string, { deg: number; type: string; bass: string }[]> = {
      walkdown: [
        { deg: 0, type: 'M7', bass: 'R' },
        { deg: 0, type: 'M7', bass: 'deg:11' },
        { deg: 9, type: 'm7', bass: 'R' },
        { deg: 9, type: 'm7', bass: 'deg:7' },
        { deg: 2, type: 'm7', bass: 'deg:5' },
        { deg: 7, type: 'dom7', bass: 'deg:11' },
        { deg: 0, type: '6', bass: 'R' }
      ],
      turnaround: [
        { deg: 0, type: 'M7', bass: 'R' },
        { deg: 9, type: 'm7', bass: 'R' },
        { deg: 2, type: 'm7', bass: 'R' },
        { deg: 7, type: 'dom7', bass: 'R' },
        { deg: 0, type: '6', bass: 'R' }
      ],
      pedal_pivot: [
        { deg: 0, type: 'M', bass: 'R' },
        { deg: 5, type: 'M', bass: 'R' },
        { deg: 7, type: 'dom7', bass: 'R' },
        { deg: 0, type: 'M', bass: 'R' },
        { deg: 9, type: 'm7', bass: 'R' },
        { deg: 2, type: 'm7', bass: 'R' },
        { deg: 7, type: 'dom7', bass: 'R' },
        { deg: 0, type: '6', bass: 'R' }
      ],
      swing_ii_v: [
        { deg: 0, type: 'maj9', bass: 'R' },
        { deg: 0, type: 'dom13', bass: 'R' },
        { deg: 5, type: '6/9', bass: 'R' },
        { deg: 5, type: 'm6', bass: 'R' },
        { deg: 0, type: 'M7', bass: '5' },
        { deg: 7, type: 'dom13', bass: 'R' },
        { deg: 0, type: '6/9', bass: 'R' }
      ],
      minor_ii_v: [
        { deg: 2, type: 'm7b5', bass: 'R' },
        { deg: 7, type: '7b9', bass: 'R' },
        { deg: 0, type: 'm6', bass: 'R' },
        { deg: 5, type: 'm7', bass: 'R' },
        { deg: 7, type: '7alt', bass: 'R' },
        { deg: 0, type: 'm(maj7)', bass: 'R' }
      ],
      blues_jazz: [
        { deg: 0, type: 'dom7', bass: 'R' },
        { deg: 5, type: 'dom9', bass: 'R' },
        { deg: 0, type: 'dom7', bass: 'R' },
        { deg: 7, type: 'm7', bass: 'R' },
        { deg: 0, type: 'dom9', bass: 'R' },
        { deg: 5, type: 'dom9', bass: 'R' },
        { deg: 2, type: 'm7', bass: 'R' },
        { deg: 7, type: 'dom13', bass: 'R' },
        { deg: 0, type: '6', bass: 'R' }
      ],
      ragtime_cycle: [
        { deg: 4, type: 'dom7', bass: 'R' },
        { deg: 9, type: 'dom7', bass: 'R' },
        { deg: 2, type: 'dom7', bass: 'R' },
        { deg: 7, type: 'dom7', bass: 'R' },
        { deg: 0, type: '6', bass: 'R' }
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
      return { root: rootName, type: item.type, bass: bassSpec };
    });

    setStepOverrides({});
    onSlotsChange(newSlots);
  };

  const handleParseChart = () => {
    const tokens = chartInput
      .replace(/[\n\r\t]+/g, ' ')
      .split(/[\s|,]+/)
      .map(t => t.trim())
      .filter(t => t.length > 0 && t !== '|' && t !== '•');
    const parsed = tokens.map(t => parseChordSymbolToken(t, rootKey)).filter(Boolean);
    if (parsed.length) {
      setStepOverrides({});
      onSlotsChange(parsed as ChordSlot[]);
    }
  };

  const handleTranspose = (semitones: number) => {
    const scaleArr = getChromaticScaleForKey(rootKey || 'C');
    const nextSlots = slots.map(slot => {
      const rPC = ((new Chord(slot.root, 'M').rootNote.num % 12) + 12) % 12;
      const nextRoot = scaleArr[((rPC + semitones) % 12 + 12) % 12];
      let nextBass = slot.bass;
      if (nextBass.startsWith('note:')) {
        const bPC = ((new Chord(nextBass.slice(5), 'M').rootNote.num % 12) + 12) % 12;
        nextBass = `note:${scaleArr[((bPC + semitones) % 12 + 12) % 12]}`;
      }
      return { ...slot, root: nextRoot, bass: nextBass };
    });
    setStepOverrides({});
    onSlotsChange(nextSlots);
  };

  const layout = useModuleLayout('progression_lab_v3', DEFAULT_SEQ_MODULES);
  const safeFocusIdx = focusedSlotIdx !== null && focusedSlotIdx < slots.length ? focusedSlotIdx : Math.max(0, slots.length - 1);

  const handlePresetSelectWithCollapse = (presetKey: string) => {
    handlePresetSelect(presetKey);
    if (presetKey) {
      layout.setModuleCollapsed('presets_and_parser', true);
    }
  };

  const handleParseChartWithCollapse = () => {
    handleParseChart();
    if (chartInput.trim().length > 0) {
      layout.setModuleCollapsed('presets_and_parser', true);
    }
  };

  const renderModule = (modId: string, modIdx: number) => {
    const commonProps = {
      id: modId,
      isCollapsed: Boolean(layout.collapsed[modId]),
      onToggleCollapse: () => layout.toggleCollapse(modId),
      onMoveUp: () => layout.moveModule(modId, -1),
      onMoveDown: () => layout.moveModule(modId, 1),
      canMoveUp: modIdx > 0,
      canMoveDown: modIdx < layout.order.length - 1,
      onDragStart: layout.setDraggedId,
      onDragOver: layout.setDragOverId,
      onDrop: (targetId: string) => {
        if (layout.draggedId) layout.reorderModules(layout.draggedId, targetId);
        layout.setDraggedId(null);
        layout.setDragOverId(null);
      },
      onDragEnd: () => {
        layout.setDraggedId(null);
        layout.setDragOverId(null);
      },
      isDragging: layout.draggedId === modId,
      isDragOver: layout.dragOverId === modId && layout.draggedId !== modId
    };

    if (modId === 'presets_and_parser') {
      const zoneLabel =
        anchorZone === 'any'
          ? 'Entire Neck'
          : anchorZone === 'locked'
          ? `Fret ${highlightedFret} (±2 Fr)`
          : `Frets ${anchorZone}`;
      const voicingLabel =
        VOICING_TYPE_CATALOG[grabFilter as VoicingTypeId]?.shortBadge ||
        (grabFilter === '4' ? '4-Note' : grabFilter === '3' ? '3-Note' : 'All Grips');
      const rawChartTokens = chartInput
        .trim()
        .split(/[\s,|]+/)
        .map(t => t.replace(/^\|+|\|+$/g, '').trim())
        .filter(Boolean);
      const invalidChartTokens = rawChartTokens.filter(
        tok => !parseChordSymbolToken(tok, rootKey || 'C')
      );

      return (
        <ModularSection
          key={modId}
          {...commonProps}
          title="⚙ Setup & Quick Chart Parser"
          badge={`Zone: ${zoneLabel} · Voicing: ${voicingLabel}`}
          accentColor="sky"
        >
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 p-3 console-well text-xs">
            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-sky-400 mb-1.5">
                Preset (Key of {rootKey})
              </label>
              <select
                defaultValue=""
                onChange={e => handlePresetSelectWithCollapse(e.target.value)}
                title="Load a classic country, Western swing, jazz, or pedal-pivot progression in your active key"
                className="w-full p-1.5 rounded-md bg-slate-900 border border-slate-700 text-white font-mono"
              >
                <option value="">Select preset...</option>
                <option value="walkdown">Line Cliché / Slash Walkdown (Imaj7 → Imaj7/7 → vi7 → vi7/5 → iim7/4 → V7/7 → I6)</option>
                <option value="turnaround">Classic Country / Jazz Turnaround (Imaj7 → vi7 → iim7 → V7 → I6)</option>
                <option value="pedal_pivot">Stationary Pedal Pivot Study (I → IV → V7 → I → vi7 → iim7 → V7 → I)</option>
                <option value="swing_ii_v">Western Swing Extended Turnaround (Imaj9 → I13 → IV6/9 → ivm6 → Imaj7/5 → V13 → I6/9)</option>
                <option value="minor_ii_v">Minor Key Cadence (iim7b5 → V7b9 → im6 → ivm7 → V7alt → im(maj7))</option>
                <option value="blues_jazz">Steelin&apos; 8-Bar Blues Changes (I7 → IV9 → I7 → Vm7 → I9 → IV9 → iim7 → V13 → I6)</option>
                <option value="ragtime_cycle">Cycle of Dominant 7ths (III7 → VI7 → II7 → V7 → I6)</option>
              </select>
            </div>

            <div className="md:col-span-4">
              <label className="block text-xs font-semibold text-amber-400 mb-1.5">
                Fret Zone
              </label>
              <select
                value={anchorZone}
                onChange={e => onAnchorZoneChange(e.target.value)}
                title="Constrain the voice-leading solver to a specific fret region on the neck"
                className="w-full p-1.5 rounded-md bg-slate-900 border border-slate-700 text-white font-mono"
              >
                <option value="any">Entire Neck</option>
                <option value="0-4">Open / Low Pocket (Frets 0–4)</option>
                <option value="3-7">Lower-Mid Pocket (Frets 3–7)</option>
                <option value="5-9">Pedals-Down / Mid Pocket (Frets 5–9)</option>
                <option value="7-11">Upper-Mid Pocket (Frets 7–11)</option>
                <option value="locked">Lock Near Highlighted Fret (±2 Frets)</option>
              </select>
            </div>

            <div className="md:col-span-4 flex flex-col justify-between gap-1.5">
              {studioTier === 'pro' && (
                <div id="progVoicingTaxonomySelect" data-pg-keep-pro="1" className="pg-pro-only flex flex-col gap-1.5">
                <span className="block text-xs font-semibold text-emerald-400">
                  Voicing Type
                </span>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <select
                    id="selectVoicingType"
                    data-testid="progression-select-voicing-type"
                    value={grabFilter}
                    onChange={e => {
                      const nextV = e.target.value;
                      onGrabFilterChange(nextV);
                      const spec = VOICING_TYPE_CATALOG[nextV as VoicingTypeId];
                      if (spec && nextV !== 'all') {
                        showStudioToast(
                          `Voicing: ${spec.shortBadge} — Formula: ${spec.formula} (${spec.description})`,
                          { icon: '🎛', duration: 3800 }
                        );
                      }
                    }}
                    title="Filter each progression step across all 14 pedal steel voicing architectures"
                    className="flex-1 min-w-[160px] p-1.5 rounded-md bg-slate-900 border border-slate-700 text-white font-mono text-xs"
                  >
                    {VOICING_CATEGORY_GROUPS.map(group => (
                      <optgroup key={group.category} label={group.category}>
                        {group.items.map(spec => (
                          <option key={spec.id} value={spec.id}>
                            {spec.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                    <optgroup label="Note-Count Presets">
                      <option value="4">4-Note Grips (Any)</option>
                      <option value="3">3-Note Triads/Shells (Any)</option>
                    </optgroup>
                  </select>
                  {VOICING_TYPE_CATALOG[grabFilter as VoicingTypeId] && grabFilter !== 'all' && (
                    <span
                      data-testid="progression-voicing-spec-badge"
                      title={`${VOICING_TYPE_CATALOG[grabFilter as VoicingTypeId].shortBadge} [${VOICING_TYPE_CATALOG[grabFilter as VoicingTypeId].formula}]: ${VOICING_TYPE_CATALOG[grabFilter as VoicingTypeId].description}`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-950/70 border border-indigo-500/40 text-[10px] font-mono font-bold text-amber-300 cursor-help"
                    >
                      <span>{VOICING_TYPE_CATALOG[grabFilter as VoicingTypeId].shortBadge}</span>
                      <span className="text-indigo-300">ⓘ</span>
                    </span>
                  )}
                </div>
              </div>
              )}
              <label
                id="progAutoTieCheckboxWrap"
                data-pg-keep-pro="1"
                className="pg-pro-only flex items-center gap-1.5 cursor-pointer select-none text-xs text-slate-300"
                title="Automatically mark common-tone strings as tied or pedal-bent when exporting to the Tab Writer"
              >
                <input
                  type="checkbox"
                  checked={exportTies}
                  onChange={e => onExportTiesChange(e.target.checked)}
                  className="rounded text-amber-500"
                />
                <span className="font-semibold text-amber-300">Auto-Tie in Tab</span>
              </label>
            </div>
          </div>

          <div
            data-testid="progression-calm-prompt"
            className="text-xs font-mono text-slate-300 px-1"
          >
            Pick a preset or type chords like &apos;C Am Dm G7&apos; to map the smoothest bar path.
          </div>

          <div className="flex flex-wrap items-center gap-2 p-2.5 console-well text-xs font-mono">
            <span
              className="font-semibold text-slate-400"
              title="Type a chord chart using Nashville Numbers (1, 4, 57, 6m), Roman numerals (I, IV, V7, vi), or standard chord symbols (G, C, D7, Em)"
            >
              Chart:
            </span>
            <input
              id="progChartInput"
              type="text"
              value={chartInput}
              onChange={e => setChartInput(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') handleParseChartWithCollapse();
              }}
              placeholder="e.g. 1 6m 2m7 57 or Gmaj7"
              className={`flex-1 min-w-[200px] p-1.5 rounded-md bg-slate-900 border text-white font-mono ${
                invalidChartTokens.length > 0
                  ? 'border-rose-500 ring-1 ring-rose-500/50'
                  : 'border-slate-700'
              }`}
            />
            {invalidChartTokens.length > 0 && (
              <span
                data-testid="prog-chart-invalid-token-badge"
                className="px-2 py-1 rounded bg-rose-950/80 border border-rose-500/60 text-[10.5px] font-bold text-rose-200"
                title={`Unrecognized chord token(s): ${invalidChartTokens.join(', ')}`}
              >
                ⚠ Unrecognized: {invalidChartTokens.join(', ')}
              </span>
            )}
            <button
              type="button"
              onClick={handleParseChartWithCollapse}
              title="Parse the entered chord or Nashville Number sequence into progression slots"
              className="px-3 py-1.5 rounded-md bg-sky-600 hover:bg-sky-500 font-bold text-white cursor-pointer"
            >
              Parse Chart
            </button>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => handleTranspose(-1)}
                className="px-2 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-bold cursor-pointer"
                title="Transpose entire progression down 1 semitone (-1 half-step)"
              >
                -1 st
              </button>
              <button
                type="button"
                onClick={() => handleTranspose(1)}
                className="px-2 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-bold cursor-pointer"
                title="Transpose entire progression up 1 semitone (+1 half-step)"
              >
                +1 st
              </button>
            </div>
          </div>
        </ModularSection>
      );
    }

    if (modId === 'chord_slots') {
      const focusedSlot = slots[safeFocusIdx] || slots[0];
      return (
        <ModularSection
          key={modId}
          {...commonProps}
          title={`Unified Progression & Voice-Leading Strip (${slots.length})`}
          accentColor="emerald"
          badge={
            <span
              className="text-[11px] font-mono text-emerald-400 tabular-nums px-2 py-0.5 rounded bg-emerald-950/30 border border-emerald-500/30"
              title="Voice-leading efficiency summary: average tone-bar movement per chord change and total common tones retained"
            >
              Avg Travel: {(totalFretMovement / Math.max(1, computedPath.length - 1)).toFixed(1)} Fr/change · {totalCommonTones} Common
            </span>
          }
          rightControls={
            <button
              type="button"
              onClick={() => {
                const last = slots[slots.length - 1] || { root: rootKey || 'C', type: 'M', bass: 'any' };
                const next = [...slots, { ...last }];
                onSlotsChange(next);
                setFocusedSlotIdx(next.length - 1);
              }}
              title="Append a new chord slot to the end of the progression"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-mono font-bold text-sky-300 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Step</span>
            </button>
          }
        >
          {/* Mobile Horizontal Scrollable Chord Timeline + On-Demand Active Step Editor (< 768px) */}
          <div className="md:hidden space-y-2.5 mb-2" data-testid="mobile-progression-timeline-section">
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
                    className={`min-w-[112px] shrink-0 snap-center p-2 rounded-xl border text-left font-mono transition-all cursor-pointer ${
                      isPlaying && isPlayingSlot
                        ? 'bg-emerald-950/80 border-emerald-300 ring-2 ring-emerald-300'
                        : isFocusedSlot
                        ? 'bg-amber-500/20 border-amber-400 ring-1 ring-amber-400'
                        : 'bg-slate-950 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        style={{ backgroundColor: degMeta.colorHex }}
                        className="px-1.5 py-0.2 rounded font-console font-black text-[10px] text-white"
                      >
                        {nns.degree}{nns.quality}
                      </span>
                      <span className="text-[10px] text-sky-300 font-bold">
                        F{stepGrip?.fret ?? 0}·{stepGrip?.mechLabel || 'Open'}
                      </span>
                    </div>
                    <div className="mt-1 text-xs font-extrabold text-amber-300 truncate">
                      {idx + 1}. {displayChordName}
                    </div>
                  </button>
                );
              })}
            </div>

            {focusedSlot && (
              <div
                data-testid="mobile-active-step-editor"
                className="p-2.5 rounded-xl bg-slate-950 border border-amber-500/40 space-y-2 font-mono text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-amber-300">
                    Step #{safeFocusIdx + 1} of {slots.length}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleSlotMute(safeFocusIdx)}
                      className={`px-2 py-1 rounded text-[10px] font-extrabold border cursor-pointer ${
                        mutedSlotSet.has(safeFocusIdx)
                          ? 'bg-rose-600 border-rose-400 text-white'
                          : 'bg-slate-900 border-slate-700 text-slate-300'
                      }`}
                    >
                      {mutedSlotSet.has(safeFocusIdx) ? 'Muted' : 'Mute'}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSlotSolo(safeFocusIdx)}
                      className={`px-2 py-1 rounded text-[10px] font-extrabold border cursor-pointer ${
                        soloSlotSet.has(safeFocusIdx)
                          ? 'bg-amber-400 border-amber-200 text-slate-950'
                          : 'bg-slate-900 border-slate-700 text-slate-300'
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
                          onSlotsChange(next);
                        }}
                        className="px-2 py-1 rounded bg-rose-950/60 border border-rose-500/40 text-rose-300 text-[10px] font-bold cursor-pointer"
                      >
                        Delete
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
                      onSlotsChange(next);
                    }}
                    className="min-h-[38px] p-1.5 rounded bg-slate-900 border border-slate-700 text-xs text-white font-mono"
                  >
                    {getChromaticScaleForKey(rootKey).map(r => (
                      <option key={r} value={r}>
                        Root: {r}
                      </option>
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
                      onSlotsChange(next);
                    }}
                    className="min-h-[38px] p-1.5 rounded bg-slate-900 border border-slate-700 text-xs text-white font-mono"
                  >
                    {[
                      'M', 'm', '6', 'm6', '6/9', 'm6/9', 'aug', 'dim', 'dom7', 'M7', 'm7',
                      'm7b5', 'dim7', 'm(maj7)', '7sus4', 'dom9', 'maj9', 'm9', 'm11', 'dom13',
                      'maj13', 'm13', '13sus4', 'maj7s11', 'maj7s5', '7b5', '7s5', '7b9', '7s9', '7s11', '7alt'
                    ].map(q => (
                      <option key={q} value={q}>
                        {q}
                      </option>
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
                      onSlotsChange(next);
                    }}
                    className="min-h-[38px] p-1.5 rounded bg-slate-900 border border-slate-700 text-xs text-amber-300 font-mono"
                  >
                    <option value="any">Any Bass</option>
                    <option value="R">Root Pos</option>
                    <option value="3">1st Inv</option>
                    <option value="5">2nd Inv</option>
                    <option value="7">3rd Inv</option>
                    {getChromaticScaleForKey(rootKey).map(n => (
                      <option key={n} value={`note:${n}`}>
                        /{n} Bass
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Unified Interactive Progression Strip (Combines Step Chord Header + Voice-Leading Grip Slice + On-Demand Popover Chord Editor) */}
          <div className="flex overflow-x-auto md:flex-wrap gap-3 items-start snap-x snap-mandatory studio-scroll pb-1">
            {slots.map((slot, idx) => {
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
              let transColor = 'text-sky-400';
              if (tr) {
                if (tr.absFretDelta === 0) transColor = 'text-emerald-400';
                else if (tr.absFretDelta > 2) transColor = 'text-amber-400';
              }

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

              return (
                <div
                  key={idx}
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
                    if (stepGrip && !isMutedSlot) {
                      soundEngine.init();
                      onSelectGrip(stepGrip);
                    }
                  }}
                  className={`prog-step-card flex flex-col gap-1.5 p-2 rounded-xl border transition-all cursor-pointer relative min-w-[164px] ${
                    isMutedSlot ? 'opacity-45' : ''
                  } ${
                    isPlaying && isPlayingSlot
                      ? 'bg-emerald-950/60 border-emerald-300 ring-2 ring-emerald-300 shadow-[0_0_18px_rgba(16,185,129,0.45)]'
                      : isPlayingSlot
                      ? 'bg-emerald-950/35 border-emerald-400'
                      : isFocusedSlot
                      ? 'bg-amber-950/20 border-amber-400/80'
                      : 'bg-slate-950/95 border-slate-800 hover:border-sky-500/60'
                  }`}
                >
                  {isPlaying && isPlayingSlot && (
                    <div
                      data-testid={`slot-now-playing-badge-${idx}`}
                      className="px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 font-mono font-extrabold text-[9.5px] uppercase tracking-wider flex items-center justify-between"
                    >
                      <span>● NOW PLAYING</span>
                      <span>F{activeStepGrip?.fret ?? 0}</span>
                    </div>
                  )}

                  {/* Row 1: Step & Chord Header + Quick Actions */}
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        style={{ backgroundColor: degMeta.colorHex }}
                        className="px-1.5 py-0.2 rounded font-console font-black text-[10px] text-white shrink-0"
                        title={`${nns.degree}${nns.quality} (${degMeta.romanLabel} — ${degMeta.functionalRole}) in Key of ${rootKey || 'C'}`}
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
                        title="Click to edit chord Root, Quality, Slash Bass, or Harmonic Function"
                        className="text-xs font-bold font-mono text-amber-300 hover:text-amber-200 hover:underline truncate cursor-pointer text-left"
                      >
                        {idx + 1}. {displayChordName}
                      </button>
                    </div>

                    <div className="flex items-center gap-1 shrink-0" onClick={e => e.stopPropagation()}>
                      <button
                        type="button"
                        data-testid={`slot-edit-btn-${idx}`}
                        onClick={() => {
                          setFocusedSlotIdx(idx);
                          setEditingSlotPopoverIdx(prev => (prev === idx ? null : idx));
                        }}
                        title="Edit Step Chord (Root, Quality, Slash Bass, Mute/Solo)"
                        className={`px-1.5 py-0.5 rounded text-[9.5px] font-mono font-bold border cursor-pointer ${
                          isEditingThisSlot
                            ? 'bg-sky-600 border-sky-300 text-white'
                            : 'bg-slate-900 border-slate-700 text-sky-300 hover:text-white'
                        }`}
                      >
                        ✎ Edit
                      </button>
                      <button
                        type="button"
                        data-testid={`slot-mute-btn-${idx}`}
                        onClick={() => toggleSlotMute(idx)}
                        title={mutedSlotSet.has(idx) ? 'Unmute this chord slot' : 'Mute this chord slot'}
                        className={`px-1 py-0.2 rounded text-[9.5px] font-mono font-extrabold border cursor-pointer ${
                          mutedSlotSet.has(idx)
                            ? 'bg-rose-600 border-rose-400 text-white'
                            : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                        }`}
                      >
                        M
                      </button>
                      <button
                        type="button"
                        data-testid={`slot-solo-btn-${idx}`}
                        onClick={() => toggleSlotSolo(idx)}
                        title={isSoloSlot ? 'Unsolo this chord slot' : 'Solo this chord slot'}
                        className={`px-1 py-0.2 rounded text-[9.5px] font-mono font-extrabold border cursor-pointer ${
                          isSoloSlot
                            ? 'bg-amber-400 border-amber-200 text-slate-950'
                            : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-amber-300'
                        }`}
                      >
                        S
                      </button>
                    </div>
                  </div>

                  {/* Row 2: Voice-Leading Travel & Candidate Override */}
                  {stepGrip && (
                    <div className="flex items-center justify-between gap-1 text-[10.5px] font-mono tabular-nums px-0.5">
                      <span className={`font-bold ${transColor}`}>
                        Fr {stepGrip.fret} · {stepGrip.mechLabel || 'Open'} ·{' '}
                        {idx === 0
                          ? 'Anchor'
                          : tr?.absFretDelta === 0
                          ? 'Pivot (0 Fr)'
                          : `${tr && tr.fretDelta > 0 ? `+${tr.fretDelta}` : tr?.fretDelta} Fr`}
                      </span>
                      <span className="text-slate-400 text-[9.5px]">
                        {idx === 0
                          ? degMeta.romanLabel
                          : tr?.sameStringTones
                          ? `${tr.sameStringTones} Tied`
                          : `${tr?.commonTones || 0} Com`}
                      </span>
                    </div>
                  )}

                  {stepGrip?.allCandidates && stepGrip.allCandidates.length > 1 && (
                    <select
                      aria-label={`Alt Grip Step ${idx + 1}`}
                      value={stepGrip.candidateIdx}
                      onClick={e => e.stopPropagation()}
                      onChange={e => {
                        const cIdx = parseInt(e.target.value, 10);
                        setStepOverrides({ ...stepOverrides, [idx]: cIdx });
                        const chosenCand = stepGrip.allCandidates?.[cIdx];
                        if (chosenCand) {
                          soundEngine.init();
                          onSelectGrip(chosenCand);
                        }
                      }}
                      title="Override this step with an alternative fretboard position or pedal combination"
                      className="w-full p-1 rounded bg-slate-900 border border-slate-700 text-[10px] font-mono text-slate-200 tabular-nums"
                    >
                      {stepGrip.allCandidates.map((cand, cIdx) => (
                        <option key={cIdx} value={cIdx}>
                          ⇄ F{cand.fret} · {cand.mechLabel}
                        </option>
                      ))}
                    </select>
                  )}

                  {/* On-Demand Popover / Inline Chord Editor (Opens when clicking [✎ Edit] or Chord Symbol) */}
                  {isEditingThisSlot && (
                    <div
                      data-testid={`slot-chord-editor-popover-${idx}`}
                      onClick={e => e.stopPropagation()}
                      className="p-2 rounded-lg bg-slate-900/98 border border-sky-500/50 space-y-1.5 font-mono text-xs shadow-xl"
                    >
                      <div className="flex items-center justify-between text-[10px] text-sky-300 font-bold pb-1 border-b border-slate-800">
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
                                onSlotsChange(next);
                                setFocusedSlotIdx(idx - 1);
                                setEditingSlotPopoverIdx(idx - 1);
                              }}
                              title="Move step left"
                              className="px-1 rounded bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                            >
                              ◀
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
                                onSlotsChange(next);
                                setFocusedSlotIdx(idx + 1);
                                setEditingSlotPopoverIdx(idx + 1);
                              }}
                              title="Move step right"
                              className="px-1 rounded bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                            >
                              ▶
                            </button>
                          )}
                          {slots.length > 2 && (
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...slots];
                                next.splice(idx, 1);
                                onSlotsChange(next);
                                setEditingSlotPopoverIdx(null);
                              }}
                              title="Remove this chord slot"
                              aria-label="Remove chord slot"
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
                            ✕
                          </button>
                        </div>
                      </div>

                      {gripCandidates.length > 0 && activeStepGrip && (
                        <div>
                          <label className="block text-[9px] uppercase tracking-wider text-cyan-400 mb-0.5">
                            Voicing Function
                          </label>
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
                              onSlotsChange(next);
                              setFocusedSlotIdx(idx);
                              onSelectGrip(nextGrip);
                            }}
                            className="w-full p-1 rounded bg-slate-950 border border-cyan-500/40 text-[10px] text-cyan-200 font-mono"
                          >
                            <optgroup label="Direct Matches">
                              {gripCandidates
                                .filter(opt => opt.kind === 'direct')
                                .map(opt => (
                                  <option key={opt.id} value={opt.id}>
                                    {opt.dropdownLabel}
                                  </option>
                                ))}
                            </optgroup>
                            {gripCandidates.some(opt => opt.kind === 'implied') && (
                              <optgroup label="Implied / Rootless Matches">
                                {gripCandidates
                                  .filter(opt => opt.kind === 'implied')
                                  .map(opt => (
                                    <option key={opt.id} value={opt.id}>
                                      {opt.dropdownLabel}
                                    </option>
                                  ))}
                              </optgroup>
                            )}
                          </select>
                        </div>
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
                            onSlotsChange(next);
                            setFocusedSlotIdx(idx);
                          }}
                          title={`Change Root Note for Step ${idx + 1}`}
                          className="p-1 rounded bg-slate-950 border border-slate-700 text-xs text-white font-mono"
                        >
                          {getChromaticScaleForKey(rootKey).map(r => (
                            <option key={r} value={r}>
                              {r}
                            </option>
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
                            onSlotsChange(next);
                            setFocusedSlotIdx(idx);
                          }}
                          title={`Change Chord Quality for Step ${idx + 1}`}
                          className="p-1 rounded bg-slate-950 border border-slate-700 text-xs text-white font-mono"
                        >
                          {[
                            'M', 'm', '6', 'm6', '6/9', 'm6/9', 'aug', 'dim', 'dom7', 'M7', 'm7',
                            'm7b5', 'dim7', 'm(maj7)', '7sus4', 'dom9', 'maj9', 'm9', 'm11', 'dom13',
                            'maj13', 'm13', '13sus4', 'maj7s11', 'maj7s5', '7b5', '7s5', '7b9', '7s9', '7s11', '7alt'
                          ].map(q => (
                            <option key={q} value={q}>
                              {q}
                            </option>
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
                          onSlotsChange(next);
                          setFocusedSlotIdx(idx);
                        }}
                        title={`Change Bass Inversion or Slash Bass Note for Step ${idx + 1}`}
                        className="w-full p-1 rounded bg-slate-950 border border-slate-700 text-[11px] text-amber-300 font-mono"
                      >
                        <option value="any">Any Bass</option>
                        <option value="R">Root Pos</option>
                        <option value="3">1st Inv (3rd)</option>
                        <option value="5">2nd Inv (5th)</option>
                        <option value="7">3rd Inv (7th)</option>
                        {getChromaticScaleForKey(rootKey).map(n => (
                          <option key={n} value={`note:${n}`}>
                            /{n} Bass
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {slot.lockedGrip && (
                    <div
                      onClick={e => e.stopPropagation()}
                      className="flex items-center justify-between gap-1 px-1.5 py-0.5 rounded bg-cyan-950/60 border border-cyan-500/40 text-[10px] font-mono text-cyan-300"
                    >
                      <span className="truncate font-semibold">
                        📌 Pinned F{slot.lockedGrip.fret} · {slot.lockedGrip.mechLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...slots];
                          next[idx] = { ...next[idx], lockedGrip: undefined, customChordLabel: undefined };
                          onSlotsChange(next);
                        }}
                        title="Unpin voicing"
                        className="text-slate-400 hover:text-white px-1 cursor-pointer"
                      >
                        ×
                      </button>
                    </div>
                  )}

                  {/* Row 3: VerticalGripSlice */}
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
                      onSelect={() => {
                        setFocusedSlotIdx(idx);
                        soundEngine.init();
                        onSelectGrip(stepGrip);
                      }}
                      onStrum={() => {
                        setFocusedSlotIdx(idx);
                        soundEngine.init();
                        onSelectGrip(stepGrip);
                      }}
                      onStampToTab={
                        onStampGripToTab
                          ? () => onStampGripToTab(stepGrip, displayChordName)
                          : undefined
                      }
                      onStampToChart={
                        onStampGripToChart
                          ? () => onStampGripToChart(stepGrip, displayChordName)
                          : undefined
                      }
                    />
                  )}
                </div>
              );
            })}
          </div>
        </ModularSection>
      );
    }

    if (modId === 'cadence_assistant') {
      if (slots.length === 0) return null;
      const refSlot = slots[safeFocusIdx];
      const refNns = chordSlotToNnsItem(refSlot, rootKey || 'C');
      const refConcert = formatConcertChordSlot(refSlot);
      const nextSugs = getFunctionalChordSuggestions(refNns.degree, refNns.quality);
      return (
        <div key={modId}>
          <ModularSection
            {...commonProps}
            title="Cadence Assistant"
            badge={`Step #${safeFocusIdx + 1}: ${refConcert} (${refNns.degree}${refNns.quality})`}
            accentColor="amber"
            rightControls={
              <div className="flex items-center gap-1 text-[10px] text-slate-400 font-mono">
                <span>Focus Step:</span>
                {slots.map((s, sIdx) => (
                  <button
                    key={sIdx}
                    type="button"
                    onClick={() => {
                      setFocusedSlotIdx(sIdx);
                      if (computedPath[sIdx]) {
                        soundEngine.init();
                        onSelectGrip(computedPath[sIdx]);
                      }
                    }}
                    className={`px-1.5 py-0.5 rounded border cursor-pointer font-bold ${
                      sIdx === safeFocusIdx
                        ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    #{sIdx + 1}
                  </button>
                ))}
              </div>
            }
          >
            <div className="space-y-2.5 font-mono text-xs">
              <p className="text-[10.5px] text-slate-400 leading-relaxed">
                Suggested harmonic continuations from <strong className="text-white">{refConcert}</strong> ({refNns.degree}{refNns.quality}). Click any chord slot card above to switch focus step, or click <strong className="text-sky-300">+After #{safeFocusIdx + 1}</strong> / <strong className="text-amber-300">+Append</strong> below:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {nextSugs.map(sug => {
                  const meta = getChromaticDegreeMeta(sug.degree, sug.quality);
                  const targetSlot = nnsChordItemToChordSlot(
                    { id: sug.id, degree: sug.degree, quality: sug.quality, bassDegree: sug.bassDegree },
                    rootKey || 'C'
                  );
                  const targetConcert = formatConcertChordSlot(targetSlot);
                  return (
                    <div
                      key={sug.id}
                      style={{ borderColor: meta.borderHex, backgroundColor: meta.bgSoftHex }}
                      className="flex flex-col justify-between gap-1.5 p-2 rounded-lg border text-[11px]"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            style={{ backgroundColor: meta.colorHex }}
                            className="px-1.5 py-0.5 rounded font-console font-black text-[10.5px] text-white"
                          >
                            {sug.nnsDisplay}
                          </span>
                          <span className="font-bold text-amber-300 text-xs">{targetConcert}</span>
                          <span className="text-[10px] text-slate-300 font-bold">({sug.romanLabel})</span>
                        </div>
                        <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-950/70 text-slate-300 border border-slate-800">
                          {sug.category}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-200 leading-snug">
                        {sug.reason}
                      </div>
                      <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-slate-900/60">
                        <span className="text-[9.5px] text-emerald-300/90 truncate" title={sug.steelPivotTip}>
                          Steel: {sug.steelPivotTip}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          {safeFocusIdx < slots.length - 1 && (
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...slots];
                                next.splice(safeFocusIdx + 1, 0, targetSlot);
                                onSlotsChange(next);
                                setFocusedSlotIdx(safeFocusIdx + 1);
                              }}
                              title={`Insert ${targetConcert} immediately after Step ${safeFocusIdx + 1}`}
                              className="px-1.5 py-0.5 rounded bg-sky-950/80 hover:bg-sky-900 border border-sky-500/40 text-[9.5px] font-bold text-sky-300 cursor-pointer"
                            >
                              +After #{safeFocusIdx + 1}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              const next = [...slots, targetSlot];
                              onSlotsChange(next);
                              setFocusedSlotIdx(next.length - 1);
                            }}
                            title={`Append ${targetConcert} to the end of the progression`}
                            className="px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-[9.5px] font-bold text-amber-300 cursor-pointer"
                          >
                            +Append
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </ModularSection>
        </div>
      );
    }

    return null;
  };

  return (
    <div className="space-y-3">
      {/* Header & Controls */}
      <div className="console-unit p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base font-console font-bold text-white">
              Progression Lab
            </h2>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span className="text-xs font-mono text-sky-400 tabular-nums">
              {computedPath.length} steps · {totalFretMovement}f total bar travel · {stationaryPivots} stationary pivots
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap font-mono">
            <div
              className="flex items-center gap-1 bg-slate-950 px-2.5 py-1 rounded-md border border-slate-800"
              title="Progression Playback Tempo in Beats Per Minute (40–220 BPM)"
            >
              <span className="text-xs font-semibold text-slate-400">BPM:</span>
              <input
                type="number"
                min="40"
                max="220"
                value={bpm}
                onChange={e => onBpmChange(Math.max(40, Math.min(220, parseInt(e.target.value, 10) || 85)))}
                className="w-12 bg-transparent text-xs font-mono font-bold text-sky-400 text-center tabular-nums"
              />
            </div>
            <label
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-950 border border-slate-800 text-xs text-slate-300 cursor-pointer select-none"
              title="Loop the chord progression continuously during playback"
            >
              <input
                type="checkbox"
                checked={loop}
                onChange={e => onLoopChange(e.target.checked)}
                className="rounded text-sky-500"
              />
              <span className="font-bold">Loop</span>
            </label>
            <button
              type="button"
              onClick={() => {
                soundEngine.init();
                onTogglePlay();
              }}
              title="Play or Stop the voice-led chord progression through the Pedal Steel Audio Synthesizer"
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold text-white shadow-xs whitespace-nowrap shrink-0 cursor-pointer ${
                isPlaying ? 'bg-rose-600 hover:bg-rose-500' : 'bg-emerald-600 hover:bg-emerald-500'
              }`}
            >
              {isPlaying ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'Stop' : 'Play'}</span>
            </button>
            <button
              type="button"
              onClick={() => onExportToTab(computedPath)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-xs font-bold text-slate-950 shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
              title="Export the computed voice-leading progression path into the Tab Writer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>To Tab</span>
            </button>
            {onExportToChart && (
              <button
                type="button"
                onClick={() => onExportToChart(computedPath)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
                title="Send this progression and its voice-led grips into the Chart Writer as a Nashville Number chart"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>To Chart</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Reorderable & Collapsible Progression Lab Modules */}
      <div className="space-y-3">
        {layout.order.map((modId, idx) => renderModule(modId, idx))}
      </div>
    </div>
  );
};

