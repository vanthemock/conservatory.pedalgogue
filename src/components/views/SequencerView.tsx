import React from 'react';
import { Play, Square, Plus, Trash2, SlidersHorizontal, ArrowRight } from 'lucide-react';
import { ChordSlot, GripCandidate, MarkerStyle, ProgressionPathStep, VoicingTypeId } from '../../types/pedalSteel';
import {
  Chord,
  PedalSteelGuitar,
  CHROMATIC_SMART,
  getChromaticScaleForKey,
  getSmartKeySignatureMeta,
  parseChordSymbolToken,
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
import {
  analyzeGripChordCandidates,
  applyGripChordOptionToSlotAndGrip
} from '../../utils/workspaceUxEngine';
import { showStudioToast } from '../../utils/studioToast';
import { InspectorDrawer } from '../ui/InspectorDrawer';
import { SendActionMenu } from '../ui/SendActionMenu';

interface SequencerViewProps {
  psg: PedalSteelGuitar;
  rootKey: string;
  onRootKeyChange?: (nextKey: string) => void;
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
  onRootKeyChange,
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
  const [mutedSlotSet, setMutedSlotSet] = React.useState<Set<number>>(new Set());
  const [soloSlotSet, setSoloSlotSet] = React.useState<Set<number>>(new Set());
  const [editingSlotPopoverIdx, setEditingSlotPopoverIdx] = React.useState<number | null>(null);
  const [activeStudioDrawer, setActiveStudioDrawer] = React.useState<'none' | 'rules' | 'cadence'>('none');
  const [transposeWithKey, setTransposeWithKey] = React.useState<boolean>(true);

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
    setStepOverrides({});
    onSlotsChange(nextSlots);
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
      setStepOverrides({});
      onSlotsChange(nextSlots);
    }
    if (onRootKeyChange) onRootKeyChange(nextKey);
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
    (grabFilter === '4' ? '4-Note' : grabFilter === '3' ? '3-Note' : 'All Voicings');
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
      {/* Unified Studio Header & Compact Chord Entry Strip */}
      <div className="luthier-surface p-3.5 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 flex-wrap">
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
              className="px-2 py-0.5 rounded luthier-well text-[11px] font-mono tabular-nums"
              style={{ color: 'var(--pg-text-muted)' }}
            >
              {computedPath.length} chords · {totalFretMovement} frets travel · {stationaryPivots} pivots · {totalCommonTones} common
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            <div
              className="flex items-center gap-1 luthier-well px-2.5 py-1 font-mono"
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
              className="luthier-btn px-2.5 py-1 text-xs cursor-pointer select-none"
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
              <span>{isPlaying ? 'Stop' : 'Play'}</span>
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

        {/* Compact Preset + Chord Sequence Entry Strip */}
        <div className="flex flex-wrap items-center gap-2 p-2 luthier-well text-xs">
          <select
            defaultValue=""
            onChange={e => {
              if (e.target.value) handlePresetSelect(e.target.value);
            }}
            title={`Load a progression preset in Key of ${rootKey}`}
            className="py-1 px-2 rounded-md border text-xs font-medium cursor-pointer max-w-[230px]"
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

          <input
            id="progChartInput"
            type="text"
            value={chartInput}
            onChange={e => setChartInput(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') handleParseChart();
            }}
            placeholder="Type chords or Nashville: 1 6m 2m7 57 or C Am Dm G7"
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

        {/* Prompt */}
        <div
          data-testid="progression-calm-prompt"
          className="text-[11px]"
          style={{ color: 'var(--pg-text-muted)' }}
        >
          Click any chord card to edit its root, inversion, or override its voicing. Use <strong>Voicing Rules</strong> to constrain solver neck pocket &amp; voicing shape, or open <strong>Cadence Ideas</strong> for next-chord suggestions.
        </div>
      </div>

      {/* Un-Nested Horizontal DAW Chord Timeline */}
      <div className="luthier-surface p-3.5 sm:p-4 space-y-3">
        {/* Mobile Horizontal Timeline + Active Step Editor (< 768px) */}
        <div className="md:hidden space-y-2.5" data-testid="mobile-progression-timeline-section">
          {/* Compact Mobile Transport & Tempo Strip */}
          <div
            data-testid="mobile-sequencer-transport"
            className="flex items-center justify-between gap-1.5 font-mono text-[11px]"
          >
            <div className="flex items-center gap-1">
              <button
                type="button"
                data-testid="mobile-seq-play-btn"
                onClick={onTogglePlay}
                className={`px-2.5 py-1 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer ${
                  isPlaying ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
                }`}
              >
                {isPlaying ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
                <span>{isPlaying ? 'Stop' : 'Play'}</span>
              </button>
              <button
                type="button"
                onClick={() => onLoopChange(!loop)}
                className={`px-2 py-1 rounded-lg border font-bold text-[10.5px] cursor-pointer ${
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
                className="px-2 py-1 text-slate-300 font-bold cursor-pointer"
              >
                -5
              </button>
              <span className="px-1.5 text-amber-300 font-bold tabular-nums">{bpm} BPM</span>
              <button
                type="button"
                onClick={() => onBpmChange(Math.min(220, bpm + 5))}
                className="px-2 py-1 text-slate-300 font-bold cursor-pointer"
              >
                +5
              </button>
            </div>
            <button
              type="button"
              data-testid="mobile-seq-add-chord-btn"
              onClick={() => {
                const last = focusedSlot || slots[slots.length - 1] || { root: rootKey || 'C', type: 'M', bass: 'any' };
                const next = [...slots, { root: last.root, type: last.type, bass: last.bass }];
                onSlotsChange(next);
                setFocusedSlotIdx(next.length - 1);
              }}
              className="px-2 py-1 rounded-lg luthier-btn text-[10.5px] font-bold"
            >
              + Chord
            </button>
          </div>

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
                      F{stepGrip?.fret ?? 0}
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
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    disabled={safeFocusIdx <= 0}
                    onClick={() => setFocusedSlotIdx(Math.max(0, safeFocusIdx - 1))}
                    className="px-1.5 py-0.5 rounded luthier-btn text-[10px] font-bold disabled:opacity-40"
                    aria-label="Previous Chord Step"
                  >
                    ◀
                  </button>
                  <span className="font-bold text-amber-300">
                    Step #{safeFocusIdx + 1}/{slots.length}
                  </span>
                  <button
                    type="button"
                    disabled={safeFocusIdx >= slots.length - 1}
                    onClick={() => setFocusedSlotIdx(Math.min(slots.length - 1, safeFocusIdx + 1))}
                    className="px-1.5 py-0.5 rounded luthier-btn text-[10px] font-bold disabled:opacity-40"
                    aria-label="Next Chord Step"
                  >
                    ▶
                  </button>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleSlotMute(safeFocusIdx)}
                    className={`px-2 py-1 rounded text-[10px] font-bold border cursor-pointer ${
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
                    className={`px-2 py-1 rounded text-[10px] font-bold border cursor-pointer ${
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
                  className="min-h-[38px] p-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] text-xs font-mono"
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
                    onSlotsChange(next);
                  }}
                  className="min-h-[38px] p-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] text-xs font-mono"
                >
                  {[
                    'M', 'm', '6', 'm6', '6/9', 'm6/9', 'aug', 'dim', 'dom7', 'M7', 'm7',
                    'm7b5', 'dim7', 'm(maj7)', '7sus4', 'dom9', 'maj9', 'm9', 'm11', 'dom13',
                    'maj13', 'm13', '13sus4', 'maj7s11', 'maj7s5', '7b5', '7s5', '7b9', '7s9', '7s11', '7alt'
                  ].map(q => (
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
                    onSlotsChange(next);
                  }}
                  className="min-h-[38px] p-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] text-xs text-amber-300 font-mono"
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
                const cObj = new Chord(focusedSlot.root, focusedSlot.type, focusedSlot.bass);
                let altGrips = findChordPositions(cObj, psg, false, 'all');
                if (altGrips.length === 0 && focusedSlot.bass !== 'any') {
                  altGrips = findChordPositions(new Chord(focusedSlot.root, focusedSlot.type, 'any'), psg, false, 'all');
                }
                const topAlts = altGrips.slice(0, 5);
                if (topAlts.length === 0) return null;
                const activeLockedFret = (focusedSlot.lockedGrip || computedPath[safeFocusIdx])?.fret;
                return (
                  <div
                    data-testid="mobile-seq-alt-grips"
                    className="flex items-center gap-1 overflow-x-auto no-scrollbar pt-1"
                  >
                    <span className="text-[9.5px] text-slate-400 shrink-0 uppercase">Grips:</span>
                    {topAlts.map((g, gIdx) => {
                      const isCurFret = activeLockedFret === g.fret && (!focusedSlot.lockedGrip || focusedSlot.lockedGrip.mechLabel === g.mechLabel);
                      return (
                        <button
                          key={`${g.fret}-${g.mechLabel}-${gIdx}`}
                          type="button"
                          onClick={() => {
                            const next = [...slots];
                            next[safeFocusIdx] = { ...next[safeFocusIdx], lockedGrip: g };
                            onSlotsChange(next);
                            onSelectGrip(g);
                          }}
                          className={`px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0 cursor-pointer ${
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
            </div>
          )}
        </div>

        {/* Desktop & Responsive Chord Sequence Cards + Inline Voice-Leading Connectors */}
        <div className="flex overflow-x-auto md:flex-wrap gap-2 items-stretch snap-x snap-mandatory studio-scroll pb-1">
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
              <React.Fragment key={idx}>
                {/* Inline Transition Connector Badge between consecutive chord cards */}
                {idx > 0 && tr && (
                  <div
                    className="hidden md:flex flex-col items-center justify-center px-1 shrink-0 text-center font-mono select-none"
                    title={
                      tr.absFretDelta === 0
                        ? `Stationary Pedal Pivot (${tr.commonTones} common tones)`
                        : `Bar moves ${tr.fretDelta > 0 ? `+${tr.fretDelta}` : tr.fretDelta} frets (${tr.commonTones} common tones)`
                    }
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
                        ? 'Pivot'
                        : `${tr.fretDelta > 0 ? `+${tr.fretDelta}` : tr.fretDelta}fr`}
                    </span>
                    <span className="text-[9px] text-slate-500 whitespace-nowrap">
                      {tr.sameStringTones ? `${tr.sameStringTones} tied` : `${tr.commonTones} com`}
                    </span>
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
                    if (stepGrip && !isMutedSlot) {
                      soundEngine.init();
                      onSelectGrip(stepGrip);
                    }
                  }}
                  className={`prog-step-card flex flex-col justify-between gap-1.5 p-2.5 rounded-xl border transition-all cursor-pointer relative min-w-[172px] shrink-0 snap-center ${
                    isMutedSlot ? 'opacity-45' : ''
                  } ${
                    isPlaying && isPlayingSlot
                      ? 'bg-emerald-950/60 border-emerald-400 ring-2 ring-emerald-400 shadow-[0_0_16px_rgba(16,185,129,0.35)]'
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
                        <span className="text-sky-300 font-semibold">
                          Fret {stepGrip.fret} · {stepGrip.mechLabel || 'Open'}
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
                          setStepOverrides({ ...stepOverrides, [idx]: cIdx });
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
                            Alt F{cand.fret} · {cand.mechLabel}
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
                                  onSlotsChange(next);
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
                                  onSlotsChange(next);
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
                                  onSlotsChange(next);
                                  setEditingSlotPopoverIdx(null);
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
                              onSlotsChange(next);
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
                              onSlotsChange(next);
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
                              onSlotsChange(next);
                              setFocusedSlotIdx(idx);
                            }}
                            className="p-1 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] text-xs font-mono"
                          >
                            {[
                              'M', 'm', '6', 'm6', '6/9', 'm6/9', 'aug', 'dim', 'dom7', 'M7', 'm7',
                              'm7b5', 'dim7', 'm(maj7)', '7sus4', 'dom9', 'maj9', 'm9', 'm11', 'dom13',
                              'maj13', 'm13', '13sus4', 'maj7s11', 'maj7s5', '7b5', '7s5', '7b9', '7s9', '7s11', '7alt'
                            ].map(q => (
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
                            onSlotsChange(next);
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
                            onSlotsChange(next);
                          }}
                          className="text-slate-400 hover:text-white px-1 cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Grip Fingerboard Slice */}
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
              </React.Fragment>
            );
          })}

          {/* Trailing Add Chord Card */}
          <button
            type="button"
            onClick={() => {
              const last = slots[slots.length - 1] || { root: rootKey || 'C', type: 'M', bass: 'any' };
              const next = [...slots, { ...last }];
              onSlotsChange(next);
              setFocusedSlotIdx(next.length - 1);
            }}
            className="min-w-[96px] shrink-0 rounded-xl border border-dashed border-[var(--pg-border-bright)] hover:border-[var(--pg-accent-amber)] flex flex-col items-center justify-center gap-1 p-3 text-xs font-medium text-slate-400 hover:text-amber-300 transition-colors cursor-pointer"
            title="Append a new chord step"
          >
            <Plus className="w-4 h-4" />
            <span>Add Step</span>
          </button>
        </div>
      </div>

      {/* Voicing Rules Slide-Over Drawer (Solver Rules Only — Strictly Separated from Cadence Suggestions) */}
      <InspectorDrawer
        isOpen={activeStudioDrawer === 'rules'}
        onClose={() => setActiveStudioDrawer('none')}
        title="Voicing Rules"
        subtitle="Constrain the voice-leading solver neck pocket, voicing shape, and auto-tie behavior"
        testId="progression-rules-drawer"
      >
        <div className="space-y-5 font-ui text-xs">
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
              <option value="any">Entire Neck</option>
              <option value="0-4">Open / Low Pocket (Frets 0–4)</option>
              <option value="3-7">Lower-Mid Pocket (Frets 3–7)</option>
              <option value="5-9">Pedals-Down / Mid Pocket (Frets 5–9)</option>
              <option value="7-11">Upper-Mid Pocket (Frets 7–11)</option>
              <option value="locked">Lock Near Highlighted Fret (±2 Frets)</option>
            </select>
          </div>

          {/* 14-Type Voicing Architecture */}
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
              {VOICING_CATEGORY_GROUPS.map(group => (
                <optgroup key={group.category} label={group.category}>
                  {group.items.map(spec => (
                    <option key={spec.id} value={spec.id}>{spec.label}</option>
                  ))}
                </optgroup>
              ))}
              <optgroup label="Note-Count Presets">
                <option value="4">4-Note Grips (Any)</option>
                <option value="3">3-Note Triads/Shells (Any)</option>
              </optgroup>
            </select>
          </div>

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
                const targetSlot = nnsChordItemToChordSlot(
                  { degree: sug.degree, quality: sug.quality, bassDegree: sug.bassDegree },
                  rootKey || 'C'
                );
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
                            onSlotsChange(next);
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
                          onSlotsChange(next);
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

