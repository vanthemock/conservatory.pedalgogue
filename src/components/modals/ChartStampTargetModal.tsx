import React from 'react';
import {
  GripCandidate,
  ChordSlot,
  TabStep,
  NotationStampLayerMode,
  NnsChartDocument,
  NnsMeasure,
  NnsStampedGrip,
  NnsChordItem
} from '../../types/pedalSteel';
import {
  parseChordSymbolToken,
  chordSlotToNnsItem,
  nnsChordItemToChordSlot,
  getBeatsPerMeasure,
  getStepBeatValue
} from '../../utils/musicTheory';
import { formatConcertChordSlot } from '../../utils/chartStudioEngine';
import { DEFAULT_CHART } from '../views/NnsChartWriterView';

const STORAGE_KEY_NNS = 'pedalgogue_nns_chart_v2';

export type UniversalChartStampPayload =
  | {
      kind: 'grip';
      grip: GripCandidate;
      chordLabel?: string;
      sourceMode?: string;
    }
  | {
      kind: 'progression';
      slots: ChordSlot[];
      grips?: (GripCandidate | null)[];
      keyRoot?: string;
      bpm?: number;
      sourceMode?: string;
    }
  | {
      kind: 'tab';
      steps: TabStep[];
      label: string;
      keySignature?: string;
      layerMode?: NotationStampLayerMode;
      initialTargetSpec?: string;
      sourceMode?: string;
    };

interface ChartStampTargetModalProps {
  payload: UniversalChartStampPayload | null;
  onClose: () => void;
  onCompleteStamp: (options: {
    openChartWriter: boolean;
    toastMessage: string;
    targetMeasureId?: string;
  }) => void;
}

function buildStampedGripFromCandidate(grip: GripCandidate, customLabel?: string): NnsStampedGrip {
  const stringsUsed: string[] = [];
  (grip.strings || []).forEach((r, idx) => {
    if (r) stringsUsed.push(`S${idx + 1}`);
  });
  return {
    fret: grip.fret,
    isSlant: Boolean(grip.isSlant),
    mechList: grip.mechList || [],
    mechLabel: grip.mechLabel || 'Open',
    strings: grip.strings || [],
    stringFrets: grip.stringFrets,
    notesSummary: `F${grip.fret} (${grip.mechLabel || 'Open'}) ${stringsUsed.slice(0, 4).join('·')}`,
    customLabel: customLabel || (grip.chord ? grip.chord.name : undefined)
  };
}

export const ChartStampTargetModal: React.FC<ChartStampTargetModalProps> = ({
  payload,
  onClose,
  onCompleteStamp
}) => {
  const [chartDoc, setChartDoc] = React.useState<NnsChartDocument>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY_NNS);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.rows) && parsed.rows.length > 0) {
          return parsed;
        }
      }
    } catch (e) {}
    return JSON.parse(JSON.stringify(DEFAULT_CHART));
  });

  // Flatten all measures with their row/col coordinates
  const flatMeasureList = React.useMemo(() => {
    const list: {
      globalIdx: number;
      measureNumber: number;
      rowIdx: number;
      colIdx: number;
      sectionBadge: string;
      measure: NnsMeasure;
    }[] = [];
    let counter = 0;
    chartDoc.rows.forEach((r, rIdx) => {
      (r.measures || []).forEach((m, cIdx) => {
        list.push({
          globalIdx: counter,
          measureNumber: counter + 1,
          rowIdx: rIdx,
          colIdx: cIdx,
          sectionBadge: r.sectionBadge || '',
          measure: m
        });
        counter++;
      });
    });
    return list;
  }, [chartDoc]);

  const [selectedStartMeasureIdx, setSelectedStartMeasureIdx] = React.useState<number | 'append'>(0);
  const [selectedSplitChordIdx, setSelectedSplitChordIdx] = React.useState<number | 'measure'>('measure');
  const [alsoSyncChordSymbol, setAlsoSyncChordSymbol] = React.useState<boolean>(true);
  const [progressionPlacementMode, setProgressionPlacementMode] = React.useState<
    'overwrite_chords_and_grips' | 'stamp_grips_only' | 'append_end'
  >('overwrite_chords_and_grips');
  const [layerMode, setLayerMode] = React.useState<NotationStampLayerMode>(
    payload?.kind === 'tab' && payload.layerMode ? payload.layerMode : 'tab'
  );
  const [customPhraseLabel, setCustomPhraseLabel] = React.useState<string>(
    payload?.kind === 'tab' ? payload.label : ''
  );

  // Compute how many bars K the payload spans
  const spanBarsCount = React.useMemo(() => {
    if (!payload) return 1;
    if (payload.kind === 'grip') return 1;
    if (payload.kind === 'progression') {
      return Math.max(1, payload.slots.length);
    }
    if (payload.kind === 'tab') {
      // Count barlines or compute beat sum divided by chart timeSig capacity
      const barSlices: TabStep[][] = [[]];
      payload.steps.forEach(st => {
        if (st.type === 'bar') {
          barSlices.push([]);
        } else {
          barSlices[barSlices.length - 1].push(st);
        }
      });
      const nonEmptySlices = barSlices.filter(s => s.length > 0);
      if (nonEmptySlices.length > 1) {
        return nonEmptySlices.length;
      }
      const totalBeats = payload.steps.reduce(
        (acc, st) => (st.type === 'bar' ? acc : acc + getStepBeatValue(st, true)),
        0
      );
      const cap = getBeatsPerMeasure(chartDoc.timeSig || '4/4');
      return Math.max(1, Math.ceil(totalBeats / Math.max(1, cap)));
    }
    return 1;
  }, [payload, chartDoc.timeSig]);

  if (!payload) return null;

  const selectedTargetEntry =
    selectedStartMeasureIdx === 'append'
      ? null
      : flatMeasureList[selectedStartMeasureIdx] || flatMeasureList[0] || null;

  // Derived chord name for grip payload
  const gripConcertChordName =
    payload.kind === 'grip'
      ? payload.chordLabel ||
        payload.grip.chord?.getFullName?.() ||
        payload.grip.chord?.name ||
        `Fret ${payload.grip.fret} ${payload.grip.mechLabel || 'Open'}`
      : '';

  const applyStampAndFinish = (openChartWriter: boolean) => {
    const nextDoc: NnsChartDocument = JSON.parse(JSON.stringify(chartDoc));
    let targetMeasureId: string | undefined;
    let toastMessage = 'Stamped to Chart!';

    // Helper to ensuremeasure at globalIdx exists (appending 4-bar rows if needed)
    const ensureMeasureCount = (minTotalMeasures: number) => {
      let currentTotal = nextDoc.rows.reduce((acc, r) => acc + r.measures.length, 0);
      while (currentTotal < minTotalMeasures) {
        const now = Date.now() + currentTotal;
        nextDoc.rows.push({
          id: `row_auto_${now}`,
          sectionBadge: '',
          measures: [0, 1, 2, 3].map(i => ({
            id: `m_auto_${now}_${i}`,
            chords: [{ id: `c_auto_${now}_${i}`, degree: '1', quality: '' }]
          }))
        });
        currentTotal += 4;
      }
    };

    if (payload.kind === 'grip') {
      let targetMeas: NnsMeasure | null = null;
      let targetMeasNumber = 1;

      if (selectedStartMeasureIdx === 'append') {
        const lastRow = nextDoc.rows[nextDoc.rows.length - 1];
        const newMId = `m_app_${Date.now()}`;
        const newMeas: NnsMeasure = {
          id: newMId,
          chords: [{ id: `c_app_${Date.now()}`, degree: '1', quality: '' }]
        };
        if (lastRow && lastRow.measures.length < 4) {
          lastRow.measures.push(newMeas);
        } else {
          nextDoc.rows.push({
            id: `row_app_${Date.now()}`,
            sectionBadge: '',
            measures: [newMeas]
          });
        }
        targetMeas = newMeas;
        targetMeasNumber = flatMeasureList.length + 1;
      } else if (selectedTargetEntry) {
        targetMeas = nextDoc.rows[selectedTargetEntry.rowIdx]?.measures[selectedTargetEntry.colIdx] || null;
        targetMeasNumber = selectedTargetEntry.measureNumber;
      }

      if (targetMeas) {
        targetMeasureId = targetMeas.id;
        // Optionally sync chord symbol
        const rawChordToken = gripConcertChordName.split('(')[0].trim();
        const parsedSlot = parseChordSymbolToken(rawChordToken);
        const nnsItem = parsedSlot
          ? chordSlotToNnsItem(parsedSlot, nextDoc.keyRoot || 'G')
          : null;

        const stampedGripObj = buildStampedGripFromCandidate(
          payload.grip,
          nnsItem
            ? `${nnsItem.degree}${nnsItem.quality}${nnsItem.bassDegree ? `/${nnsItem.bassDegree}` : ''} (${formatConcertChordSlot(parsedSlot!)})`
            : gripConcertChordName
        );

        if (
          typeof selectedSplitChordIdx === 'number' &&
          targetMeas.chords[selectedSplitChordIdx]
        ) {
          const targetChord = targetMeas.chords[selectedSplitChordIdx];
          targetChord.stampedGrip = stampedGripObj;
          if (alsoSyncChordSymbol && nnsItem) {
            targetChord.degree = nnsItem.degree;
            targetChord.quality = nnsItem.quality;
            targetChord.bassDegree = nnsItem.bassDegree;
          }
          toastMessage = `Stamped ${gripConcertChordName} onto Measure ${targetMeasNumber}.${selectedSplitChordIdx + 1}!`;
        } else {
          targetMeas.stampedGrip = stampedGripObj;
          if (alsoSyncChordSymbol && nnsItem && targetMeas.chords[0]) {
            targetMeas.chords[0].degree = nnsItem.degree;
            targetMeas.chords[0].quality = nnsItem.quality;
            targetMeas.chords[0].bassDegree = nnsItem.bassDegree;
          }
          toastMessage = `Stamped ${gripConcertChordName} onto Measure ${targetMeasNumber}!`;
        }
      }
    } else if (payload.kind === 'progression') {
      const kBars = payload.slots.length;
      const startGlobalIdx =
        progressionPlacementMode === 'append_end' || selectedStartMeasureIdx === 'append'
          ? flatMeasureList.length
          : selectedStartMeasureIdx;

      ensureMeasureCount(startGlobalIdx + kBars);

      // Re-flatten nextDoc measures
      const allMeasures: NnsMeasure[] = [];
      nextDoc.rows.forEach(r => r.measures.forEach(m => allMeasures.push(m)));

      payload.slots.forEach((slot, offset) => {
        const m = allMeasures[startGlobalIdx + offset];
        if (!m) return;
        if (offset === 0) targetMeasureId = m.id;
        const nns = chordSlotToNnsItem(slot, nextDoc.keyRoot || payload.keyRoot || 'C');
        const concertStr = formatConcertChordSlot(slot);
        if (progressionPlacementMode !== 'stamp_grips_only') {
          m.chords = [
            {
              id: `c_prog_${Date.now()}_${offset}`,
              degree: nns.degree,
              quality: nns.quality,
              bassDegree: nns.bassDegree
            }
          ];
        }
        const candidateGrip = payload.grips?.[offset];
        if (candidateGrip) {
          m.stampedGrip = buildStampedGripFromCandidate(
            candidateGrip,
            `${nns.degree}${nns.quality} (${concertStr})`
          );
        }
      });

      toastMessage = `Stamped ${kBars}-bar progression to Measures ${startGlobalIdx + 1}–${startGlobalIdx + kBars}!`;
    } else if (payload.kind === 'tab') {
      const startGlobalIdx =
        selectedStartMeasureIdx === 'append' ? flatMeasureList.length : selectedStartMeasureIdx;
      ensureMeasureCount(startGlobalIdx + spanBarsCount);

      // Partition steps by barlines so multi-bar phrases that wrap across rows automatically slice at the row boundary
      const barSlices: TabStep[][] = [[]];
      payload.steps.forEach(st => {
        if (st.type === 'bar') {
          barSlices.push([]);
        } else {
          barSlices[barSlices.length - 1].push(st);
        }
      });
      const nonEmptySlices = barSlices.filter(s => s.length > 0);
      const effectiveSlices =
        nonEmptySlices.length > 0 ? nonEmptySlices : [payload.steps.filter(s => s.type !== 'bar')];

      // Locate row/col for each measure in the span and group contiguous slices per row (automatic row-wrap slicing)
      const coordsList: { rowIdx: number; colIdx: number; meas: NnsMeasure }[] = [];
      nextDoc.rows.forEach((r, rIdx) => {
        r.measures.forEach((m, cIdx) => {
          coordsList.push({ rowIdx: rIdx, colIdx: cIdx, meas: m });
        });
      });

      let sliceCursor = 0;
      while (sliceCursor < spanBarsCount) {
        const targetCoord = coordsList[startGlobalIdx + sliceCursor];
        if (!targetCoord) break;
        if (sliceCursor === 0) targetMeasureId = targetCoord.meas.id;

        const rowMeasuresLen = nextDoc.rows[targetCoord.rowIdx].measures.length;
        const barsAvailableInRow = rowMeasuresLen - targetCoord.colIdx;
        const barsForThisSegment = Math.min(spanBarsCount - sliceCursor, barsAvailableInRow);

        const segmentSteps: TabStep[] = [];
        for (let b = 0; b < barsForThisSegment; b++) {
          const s = effectiveSlices[Math.min(sliceCursor + b, effectiveSlices.length - 1)] || [];
          s.forEach(st => segmentSteps.push(JSON.parse(JSON.stringify(st))));
          if (b < barsForThisSegment - 1) {
            segmentSteps.push({ type: 'bar' });
          }
        }

        targetCoord.meas.stampedTabSteps = segmentSteps;
        targetCoord.meas.stampedTabLabel =
          customPhraseLabel.trim() || payload.label || 'Stamped Phrase';
        targetCoord.meas.stampedLayerMode = layerMode;
        targetCoord.meas.stampedTabAutoCrop = true;
        targetCoord.meas.stampedTabShowRhythm = true;
        targetCoord.meas.stampedPhraseSpanBars = barsForThisSegment;

        sliceCursor += barsForThisSegment;
      }

      const layerLabel =
        layerMode === 'notation'
          ? 'Engraved Notation'
          : layerMode === 'tab'
          ? 'Pedal Steel Tab'
          : 'Notation + Tab';
      toastMessage =
        spanBarsCount > 1
          ? `Stamped ${spanBarsCount}-bar ${layerLabel} phrase across Measures ${startGlobalIdx + 1}–${startGlobalIdx + spanBarsCount}!`
          : `Stamped ${layerLabel} phrase to Measure ${startGlobalIdx + 1}!`;
    }

    try {
      localStorage.setItem(STORAGE_KEY_NNS, JSON.stringify(nextDoc));
    } catch (e) {}

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('pedalgogue:chart-updated', {
          detail: {
            doc: nextDoc,
            measureId: targetMeasureId,
            toast: toastMessage
          }
        })
      );
    }

    onCompleteStamp({
      openChartWriter,
      toastMessage,
      targetMeasureId
    });
  };

  return (
    <div
      id="chartStampTargetModal"
      data-testid="chart-stamp-target-modal"
      className="fixed inset-0 z-[9990] flex items-center justify-center p-3 sm:p-4 bg-slate-950/85 backdrop-blur-xs font-mono"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto studio-scroll rounded-2xl bg-slate-950 border border-amber-500/50 shadow-2xl p-4 sm:p-5 space-y-4 text-slate-100"
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                Universal Chart Stamper
              </span>
              <h3 className="text-sm sm:text-base font-console font-black text-white">
                {payload.kind === 'grip'
                  ? `Stamp Chord Grip: ${gripConcertChordName}`
                  : payload.kind === 'progression'
                  ? `Stamp ${payload.slots.length}-Bar Chord Progression`
                  : `Stamp Phrase: ${payload.label || 'Tab / Notation Phrase'} (${spanBarsCount} ${spanBarsCount === 1 ? 'Bar' : 'Bars'})`}
              </h3>
            </div>
            <p className="text-[11px] text-slate-400 mt-1">
              Target Chart: <strong className="text-amber-300">{chartDoc.title || 'Untitled Chart'}</strong> (Key of{' '}
              {chartDoc.keyRoot || 'G'} · {chartDoc.timeSig || '4/4'}) — Click any measure tile below to choose where this stamp lands.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Stamp Target Picker"
            className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white text-xs font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Context-Specific Top Controls */}
        {payload.kind === 'tab' && (
          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="space-y-1">
              <span className="block text-[10px] font-bold uppercase text-amber-400">
                Stamp Layer Selection (Decoupled Staff vs. Tab)
              </span>
              <div className="inline-flex rounded-lg bg-slate-950 p-0.5 border border-slate-700">
                {(
                  [
                    { id: 'notation', label: '𝄞 Engraved Notation Only' },
                    { id: 'tab', label: '⌗ Pedal Steel Tab Only' },
                    { id: 'both', label: '𝄞+⌗ Both (Notation + Tab)' }
                  ] as const
                ).map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`modal-stamp-layer-${opt.id}`}
                    onClick={() => setLayerMode(opt.id)}
                    className={`px-2.5 py-1.5 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                      layerMode === opt.id
                        ? 'bg-amber-500 text-slate-950 shadow'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1 flex-1 min-w-[180px]">
              <label className="block text-[10px] font-bold uppercase text-slate-400">
                Phrase Stamp Label
              </label>
              <input
                type="text"
                value={customPhraseLabel}
                onChange={e => setCustomPhraseLabel(e.target.value)}
                placeholder="e.g. Intro Steel Turnaround"
                className="w-full p-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white font-bold"
              />
            </div>
          </div>
        )}

        {payload.kind === 'grip' && (
          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <label className="inline-flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                data-testid="modal-sync-chord-symbol-checkbox"
                checked={alsoSyncChordSymbol}
                onChange={e => setAlsoSyncChordSymbol(e.target.checked)}
                className="rounded accent-amber-500 w-4 h-4"
              />
              <span className="font-bold text-slate-200">
                Also set target bar&apos;s NNS chord symbol to match{' '}
                <strong className="text-amber-300">{gripConcertChordName}</strong>
              </span>
            </label>

            {selectedTargetEntry && selectedTargetEntry.measure.chords.length > 1 && (
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase text-sky-300">Split Bar Target:</span>
                <button
                  type="button"
                  onClick={() => setSelectedSplitChordIdx('measure')}
                  className={`px-2 py-0.5 rounded text-[10.5px] font-bold border cursor-pointer ${
                    selectedSplitChordIdx === 'measure'
                      ? 'bg-sky-600 text-white border-sky-300'
                      : 'bg-slate-950 text-slate-300 border-slate-700'
                  }`}
                >
                  Whole Bar M{selectedTargetEntry.measureNumber}
                </button>
                {selectedTargetEntry.measure.chords.map((ch, cIdx) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedSplitChordIdx(cIdx)}
                    className={`px-2 py-0.5 rounded text-[10.5px] font-bold border cursor-pointer ${
                      selectedSplitChordIdx === cIdx
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-slate-950 text-slate-300 border-slate-700'
                    }`}
                  >
                    M{selectedTargetEntry.measureNumber}.{cIdx + 1} ({ch.degree}{ch.quality})
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {payload.kind === 'progression' && (
          <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2 text-xs">
            <span className="block text-[10px] font-bold uppercase text-amber-400">
              Multi-Chord Sequence Placement Mode ({payload.slots.length} Bars)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[
                {
                  id: 'overwrite_chords_and_grips',
                  label: 'Overwrite Bars M..M+K-1 (Chords + Grips)'
                },
                {
                  id: 'stamp_grips_only',
                  label: 'Stamp Grips onto Existing Bars M..M+K-1'
                },
                {
                  id: 'append_end',
                  label: 'Append as New Bars at End of Chart'
                }
              ].map(mOpt => (
                <button
                  key={mOpt.id}
                  type="button"
                  onClick={() => setProgressionPlacementMode(mOpt.id as any)}
                  className={`p-2 rounded-lg border text-left text-[11px] font-bold cursor-pointer ${
                    progressionPlacementMode === mOpt.id
                      ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {mOpt.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Interactive Chart Mini-Map Tile Selector */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold uppercase tracking-wider text-sky-400">
              Chart Mini-Map — Select Destination Measure
            </span>
            <span className="text-slate-400">
              {selectedStartMeasureIdx === 'append'
                ? `Appending new measure(s) at end of chart`
                : spanBarsCount > 1
                ? `Selected Span: M${selectedStartMeasureIdx + 1} – M${selectedStartMeasureIdx + spanBarsCount} (${spanBarsCount} Bars)`
                : `Selected Target: Measure ${selectedStartMeasureIdx + 1}`}
            </span>
          </div>

          <div className="space-y-2.5 max-h-64 overflow-y-auto studio-scroll p-2.5 rounded-xl bg-slate-900/60 border border-slate-800">
            {chartDoc.rows.map((row, rIdx) => {
              const rowStartGlobalIdx = chartDoc.rows
                .slice(0, rIdx)
                .reduce((acc, r) => acc + r.measures.length, 0);

              return (
                <div key={row.id} className="flex items-center gap-2">
                  <div className="w-12 shrink-0 text-center">
                    <span className="px-1.5 py-0.5 rounded bg-slate-950 border border-amber-500/40 text-amber-300 font-console font-black text-xs">
                      {row.sectionBadge || `R${rIdx + 1}`}
                    </span>
                  </div>
                  <div className="flex-1 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {row.measures.map((m, cIdx) => {
                      const gIdx = rowStartGlobalIdx + cIdx;
                      const isInSpan =
                        typeof selectedStartMeasureIdx === 'number' &&
                        gIdx >= selectedStartMeasureIdx &&
                        gIdx < selectedStartMeasureIdx + spanBarsCount;
                      const isStartTile = selectedStartMeasureIdx === gIdx;

                      const nnsSummary = m.chords
                        .map(c => `${c.degree}${c.quality}${c.bassDegree ? `/${c.bassDegree}` : ''}`)
                        .join(' ');
                      const slot0 = m.chords[0]
                        ? nnsChordItemToChordSlot(m.chords[0], chartDoc.keyRoot || 'G')
                        : null;
                      const concertHint = slot0 ? formatConcertChordSlot(slot0) : '';

                      return (
                        <button
                          key={m.id}
                          type="button"
                          data-testid={`stamp-minimap-tile-${gIdx + 1}`}
                          onClick={() => {
                            setSelectedStartMeasureIdx(gIdx);
                            setSelectedSplitChordIdx('measure');
                          }}
                          className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                            isStartTile
                              ? 'bg-amber-500 text-slate-950 border-white ring-2 ring-amber-400 font-black shadow-md'
                              : isInSpan
                              ? 'bg-amber-500/25 text-amber-200 border-amber-400 font-bold'
                              : 'bg-slate-950 hover:bg-slate-900 text-slate-200 border-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] opacity-80">
                            <span>M{gIdx + 1}</span>
                            <span>{concertHint}</span>
                          </div>
                          <div className="font-console font-black text-sm truncate mt-0.5">
                            {nnsSummary || '1'}
                          </div>
                          {(m.stampedGrip || (m.stampedTabSteps && m.stampedTabSteps.length > 0)) && (
                            <div className="text-[9px] mt-0.5 opacity-75 truncate">
                              {m.stampedGrip ? '⌗ Grip' : ''} {m.stampedTabSteps?.length ? '𝄞 Phrase' : ''}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* + New Measure at End Tile */}
            <div className="pt-1 flex justify-end">
              <button
                type="button"
                data-testid="stamp-minimap-append-end-btn"
                onClick={() => setSelectedStartMeasureIdx('append')}
                className={`px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer ${
                  selectedStartMeasureIdx === 'append'
                    ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow'
                    : 'bg-slate-950 hover:bg-slate-900 text-emerald-300 border-emerald-500/40'
                }`}
              >
                + New Measure at End (M{flatMeasureList.length + 1})
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Workflow Continuity Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-300 cursor-pointer"
          >
            Cancel
          </button>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              data-testid="stamp-and-stay-btn"
              onClick={() => applyStampAndFinish(false)}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 border border-emerald-400 text-xs font-extrabold text-white shadow cursor-pointer"
              title="Stamp into the selected Chart Measure and stay in your current mode"
            >
              ✓ Stamp &amp; Stay Here
            </button>
            <button
              type="button"
              data-testid="stamp-and-open-chart-btn"
              onClick={() => applyStampAndFinish(true)}
              className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 border border-amber-300 text-xs font-extrabold text-slate-950 shadow-lg cursor-pointer"
              title="Stamp into the selected Chart Measure and switch directly to Chart Writer"
            >
              Stamp &amp; Open Chart ➔
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
