// ============================================================================
// PEDALGOGUE CONSERVATORY — TIER 3A POST-TONAL, SERIAL & MESSIAEN WORKBENCH
//   1. Pitch-Class Clock + Full Forte 224-Set Inspector & Z-Relations
//   2. Interactive 12x12 Serial Matrix & Hexachordal Combinatoriality
//   3. Messiaen 7 Modes, Palindromic Rhythms, Bartók Axes & Atonal Ear Drill
// ============================================================================

import React, { useMemo, useState } from 'react';
import { Play, RefreshCw, Sliders, Volume2 } from 'lucide-react';
import { CurriculumTierId } from '../masteryLedger';
import { SatbVoiceId } from '../../theory/satbScoreModel';
import {
  getKeySignature,
  NATURAL_PC,
  SpelledPitch,
  spellMidiInKey
} from '../../theory/spelledPitch';
import {
  analyzeHexachordalCombinatoriality,
  analyzePitchClassSet,
  buildTwelveToneMatrix,
  computeBartokAxisMap,
  computeMessiaenDistinctTranspositions,
  generateAtonalCellDrill,
  getAllForteSetClasses,
  getRowFormFromMatrix,
  isNonRetrogradableRhythm,
  MESSIAEN_MODES_CATALOG,
  pcName,
  SERIAL_ROW_PRESETS
} from '../../theory/postTonalSetSerialMessiaenEngine';
import { soundEngine } from '../../services/soundEngine';
import { Note } from '../../utils/musicTheory';
import { ConservatoryMusicalFigure } from './ConservatoryMusicalFigure';
import { ConceptSendMenu } from './ConceptSendMenu';
import { conceptToContextAttrs, useConservatoryStudioBus } from '../conservatoryConceptBus';

interface Tier3PostTonalSerialLabProps {
  activeKey: string;
  onDemonstrateVoicesOnSteel: (voices: Partial<Record<SatbVoiceId, SpelledPitch | null>>) => void;
  onRecordAttempt: (params: {
    conceptId: string;
    tier: CurriculumTierId;
    keyCenter: string;
    isCorrect: boolean;
  }) => void;
}

type PostTonalSubTab = 'pc_clock' | 'serial_matrix' | 'messiaen_bartok';

const PRESET_PC_SETS: Array<{ label: string; pcs: number[] }> = [
  { label: '4-19 (0148) Aug-Maj', pcs: [0, 1, 4, 8] },
  { label: '4-Z15 (0146) All-Interval', pcs: [0, 1, 4, 6] },
  { label: '4-Z29 (0137) All-Interval', pcs: [0, 1, 3, 7] },
  { label: '3-5 (016) Viennese', pcs: [0, 1, 6] },
  { label: '6-20 Hexatonic', pcs: [0, 1, 4, 5, 8, 9] },
  { label: '8-28 Octatonic', pcs: [0, 1, 3, 4, 6, 7, 9, 10] }
];

export const Tier3PostTonalSerialLab: React.FC<Tier3PostTonalSerialLabProps> = ({
  activeKey,
  onDemonstrateVoicesOnSteel,
  onRecordAttempt
}) => {
  const bus = useConservatoryStudioBus();
  const [subTab, setSubTab] = useState<PostTonalSubTab>('pc_clock');

  // 1. Pitch-Class Clock State
  const [selectedPcs, setSelectedPcs] = useState<number[]>([0, 1, 4, 8]);
  const [catalogFilter, setCatalogFilter] = useState<number>(4);

  // 2. 12x12 Serial Matrix State
  const [rowPresetIdx, setRowPresetIdx] = useState(0);
  const [activeRowLabel, setActiveRowLabel] = useState<string>('P0');
  const [highlightedCells, setHighlightedCells] = useState<{ type: 'row' | 'col'; index: number }>({
    type: 'row',
    index: 0
  });

  // 3. Messiaen / Bartók / Atonal Ear State
  const [messiaenModeNum, setMessiaenModeNum] = useState<1 | 2 | 3 | 4 | 5 | 6 | 7>(2);
  const [rhythmInput, setRhythmInput] = useState('1,2,3,2,1');
  const [atonalSeed, setAtonalSeed] = useState(0);
  const [pickedAtonalOpt, setPickedAtonalOpt] = useState<string | null>(null);

  const pcAnalysis = useMemo(() => analyzePitchClassSet(selectedPcs), [selectedPcs]);
  const forteFiltered = useMemo(
    () => getAllForteSetClasses().filter(c => c.cardinality === catalogFilter),
    [catalogFilter]
  );

  const activeRow = SERIAL_ROW_PRESETS[rowPresetIdx]?.row || SERIAL_ROW_PRESETS[0].row;
  const serialMatrix = useMemo(() => buildTwelveToneMatrix(activeRow), [activeRow]);
  const comb = useMemo(() => analyzeHexachordalCombinatoriality(activeRow), [activeRow]);

  const activeMessiaen =
    MESSIAEN_MODES_CATALOG.find(m => m.modeNumber === messiaenModeNum) || MESSIAEN_MODES_CATALOG[1];
  const parsedRhythm = useMemo(
    () =>
      rhythmInput
        .split(/[,\s]+/)
        .map(Number)
        .filter(n => Number.isFinite(n) && n > 0),
    [rhythmInput]
  );
  const isPalindromic = useMemo(() => isNonRetrogradableRhythm(parsedRhythm), [parsedRhythm]);

  const bartokAxes = useMemo(() => {
    const ks = getKeySignature(activeKey, 'major');
    const pc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
    return computeBartokAxisMap(pc);
  }, [activeKey]);

  const atonalDrill = useMemo(() => generateAtonalCellDrill(atonalSeed), [atonalSeed]);

  const togglePc = (pc: number) => {
    setSelectedPcs(prev =>
      prev.includes(pc) ? (prev.length > 1 ? prev.filter(p => p !== pc) : prev) : [...prev, pc].sort((a, b) => a - b)
    );
  };

  const playSerialRow = (form: 'P' | 'I' | 'R' | 'RI', idx: number, label: string) => {
    setActiveRowLabel(label);
    setHighlightedCells({
      type: form === 'P' || form === 'R' ? 'row' : 'col',
      index: idx
    });
    const seq = getRowFormFromMatrix(serialMatrix, form, idx);
    soundEngine.init();
    const start = soundEngine.getCurrentAudioTime() + 0.04;
    seq.forEach((pc, i) => {
      soundEngine.playNote(new Note(60 + pc), {
        audioTime: start + i * 0.24,
        duration: 0.22,
        timbreOverride: 'grand_piano',
        ignoreSatbMixer: true
      });
    });
  };

  return (
    <div className="luthier-surface rounded-2xl border border-[var(--pg-border)] p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--pg-border)] pb-3">
        <div>
          <div className="text-[11px] font-mono font-bold text-[var(--pg-accent-amber)]">
            THEO 401 &amp; AURL 401 (PART 1) · POST-TONAL SET THEORY &amp; 12-TONE SERIALISM
          </div>
          <h2 className="text-base font-bold">
            Forte 224-Set Clock, 12×12 Serial Matrix &amp; Messiaen Symmetry
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'pc_clock', label: 'Pitch-Class Clock & Forte' },
              { id: 'serial_matrix', label: '12×12 Serial Matrix' },
              { id: 'messiaen_bartok', label: 'Messiaen, Bartók & Atonal Ear' }
            ] as const
          ).map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                subTab === t.id
                  ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                  : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)] text-[var(--pg-text-main)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. PITCH-CLASS CLOCK & FORTE 224 CATALOG */}
      {subTab === 'pc_clock' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          {/* SVG Pitch-Class Clock */}
          <div className="lg:col-span-5 rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 flex flex-col items-center gap-3">
            <svg viewBox="0 0 240 240" className="w-56 h-56 select-none" role="img" aria-label="Pitch-Class Clock">
              <circle cx="120" cy="120" r="92" fill="none" stroke="currentColor" strokeOpacity={0.2} />
              {selectedPcs.length >= 2 && (
                <polygon
                  fill="rgba(245, 158, 11, 0.18)"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  points={selectedPcs
                    .map(pc => {
                      const ang = ((pc * 30 - 90) * Math.PI) / 180;
                      return `${120 + 86 * Math.cos(ang)},${120 + 86 * Math.sin(ang)}`;
                    })
                    .join(' ')}
                />
              )}
              {Array.from({ length: 12 }, (_, pc) => {
                const ang = ((pc * 30 - 90) * Math.PI) / 180;
                const x = 120 + 86 * Math.cos(ang);
                const y = 120 + 86 * Math.sin(ang);
                const active = selectedPcs.includes(pc);
                return (
                  <g key={pc} onClick={() => togglePc(pc)} className="cursor-pointer">
                    <circle
                      cx={x}
                      cy={y}
                      r={14}
                      fill={active ? '#f59e0b' : 'rgba(30,41,59,0.85)'}
                      stroke={active ? '#fef3c7' : 'rgba(148,163,184,0.4)'}
                      strokeWidth={1.5}
                    />
                    <text
                      x={x}
                      y={y + 4}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="bold"
                      fill={active ? '#0f172a' : '#e2e8f0'}
                    >
                      {pcName(pc)}
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="flex flex-wrap justify-center gap-1.5">
              {PRESET_PC_SETS.map(p => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setSelectedPcs(p.pcs)}
                  className="px-2 py-1 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] text-[10px] font-semibold hover:border-[var(--pg-border-accent)]"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Forte & ICV Readout + Catalog */}
          <div className="lg:col-span-7 space-y-3">
            <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-mono text-[var(--pg-accent-amber)]">
                    Forte Class {pcAnalysis.forteName}
                  </div>
                  <h3 className="text-sm font-bold">
                    Prime Form {pcAnalysis.primeLabel} · Normal Form [{pcAnalysis.normalForm.join(',')}]
                  </h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.init();
                      pcAnalysis.pitchClasses.forEach((pc, idx) => {
                        soundEngine.playNote(new Note(60 + pc), {
                          delay: idx * 0.04,
                          duration: 1.0,
                          timbreOverride: 'pedal_steel',
                          ignoreSatbMixer: true
                        });
                      });
                    }}
                    className="luthier-btn-primary px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Audition Set
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const ks = getKeySignature(activeKey, 'major');
                      const pcs = pcAnalysis.pitchClasses;
                      onDemonstrateVoicesOnSteel({
                        B: pcs[0] !== undefined ? spellMidiInKey(48 + pcs[0], ks) : null,
                        T: pcs[1] !== undefined ? spellMidiInKey(60 + pcs[1], ks) : null,
                        A: pcs[2] !== undefined ? spellMidiInKey(60 + pcs[2], ks) : null,
                        S: pcs[3] !== undefined ? spellMidiInKey(72 + pcs[3], ks) : null
                      });
                      bus.projectConceptToDock({
                        kind: 'chord',
                        title: `Forte ${pcAnalysis.forteName} (${pcAnalysis.primeLabel})`,
                        root: activeKey,
                        keyCenter: activeKey,
                        midis: pcs.map(pc => 60 + pc)
                      });
                    }}
                    className="px-3 py-1.5 rounded-lg font-semibold border border-amber-400/40 bg-amber-500/15 text-amber-200 inline-flex items-center gap-1"
                  >
                    <Sliders className="w-3.5 h-3.5" /> Steel Symmetry
                  </button>
                  <ConceptSendMenu
                    compact
                    payload={{
                      kind: 'chord',
                      title: `Set ${pcAnalysis.forteName} ${pcAnalysis.primeLabel}`,
                      root: activeKey,
                      keyCenter: activeKey,
                      midis: pcAnalysis.pitchClasses.map(pc => 60 + pc),
                      sourceLabel: 'Tier 3A Post-Tonal Set Lab'
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[11px]">
                <div className="rounded bg-[var(--pg-bg-card)] p-2 border border-[var(--pg-border)]">
                  <div className="text-[10px] text-[var(--pg-text-muted)]">ICV &lt;1..6&gt;</div>
                  <div className="font-bold">&lt;{pcAnalysis.icv.join('')}&gt;</div>
                </div>
                <div className="rounded bg-[var(--pg-bg-card)] p-2 border border-[var(--pg-border)]">
                  <div className="text-[10px] text-[var(--pg-text-muted)]">Tn Symmetry</div>
                  <div className="font-bold">{pcAnalysis.symmetry.tnSymmetry}×</div>
                </div>
                <div className="rounded bg-[var(--pg-bg-card)] p-2 border border-[var(--pg-border)]">
                  <div className="text-[10px] text-[var(--pg-text-muted)]">TnI Symmetry</div>
                  <div className="font-bold">{pcAnalysis.symmetry.tniSymmetry}×</div>
                </div>
                <div className="rounded bg-[var(--pg-bg-card)] p-2 border border-[var(--pg-border)]">
                  <div className="text-[10px] text-[var(--pg-text-muted)]">Z-Relation</div>
                  <div className="font-bold">
                    {pcAnalysis.zRelatedPrimeLabels.length > 0
                      ? pcAnalysis.zRelatedPrimeLabels.join(', ')
                      : 'None'}
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-amber-300">{pcAnalysis.pedalSteelSymmetryCue}</p>

              <ConservatoryMusicalFigure
                title={`Forte ${pcAnalysis.forteName} · Prime ${pcAnalysis.primeLabel} on Steel & Staff`}
                activeKey={activeKey}
                transposeFromC={false}
                midis={pcAnalysis.pitchClasses.map(pc => 60 + pc)}
                conceptPayload={{
                  kind: 'chord',
                  title: `Set ${pcAnalysis.forteName} ${pcAnalysis.primeLabel}`,
                  root: activeKey,
                  keyCenter: activeKey,
                  midis: pcAnalysis.pitchClasses.map(pc => 60 + pc),
                  sourceLabel: 'Tier 3A Post-Tonal Set Lab'
                }}
              />
            </div>

            {/* Forte Set Class Explorer */}
            <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold">Forte Set Catalog Browser (224 Total Classes)</span>
                <select
                  aria-label="Filter Set Cardinality"
                  value={catalogFilter}
                  onChange={e => setCatalogFilter(Number(e.target.value))}
                  className="px-2 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-mono text-[11px]"
                >
                  {[3, 4, 5, 6, 7, 8].map(card => (
                    <option key={card} value={card}>
                      Cardinality {card}
                    </option>
                  ))}
                </select>
              </div>
              <div className="conservatory-scroll max-h-36 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-1.5 pr-1">
                {forteFiltered.map(item => (
                  <button
                    key={item.primeLabel}
                    type="button"
                    onClick={() => setSelectedPcs(item.primeForm)}
                    className="rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] px-2 py-1.5 text-left font-mono text-[10px] hover:border-[var(--pg-border-accent)]"
                  >
                    <div className="font-bold text-[var(--pg-accent-amber)]">{item.forteName}</div>
                    <div>
                      {item.primeLabel} · &lt;{item.icv.join('')}&gt;
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. 12x12 SERIAL MATRIX & COMBINATORIALITY */}
      {subTab === 'serial_matrix' && (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              aria-label="Serial Row Preset"
              value={rowPresetIdx}
              onChange={e => setRowPresetIdx(Number(e.target.value))}
              className="text-xs px-2.5 py-1.5 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)] font-semibold"
            >
              {SERIAL_ROW_PRESETS.map((p, idx) => (
                <option key={p.id} value={idx}>
                  {p.title}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="font-mono font-bold text-[var(--pg-accent-amber)]">
                Active Row: {activeRowLabel}
              </span>
              <span
                className={`px-2 py-0.5 rounded font-bold ${
                  comb.iCombinatorial ? 'bg-emerald-500/20 text-emerald-300' : 'bg-[var(--pg-bg-recessed)] text-[var(--pg-text-muted)]'
                }`}
              >
                I-Comb: {comb.iCombinatorial ? `Yes (${comb.iAxes.map(a => `I${a}`).join(',')})` : 'No'}
              </span>
              <span
                className={`px-2 py-0.5 rounded font-bold ${
                  comb.pCombinatorial ? 'bg-emerald-500/20 text-emerald-300' : 'bg-[var(--pg-bg-recessed)] text-[var(--pg-text-muted)]'
                }`}
              >
                P-Comb: {comb.pCombinatorial ? 'Yes' : 'No'}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-center font-mono text-[10px]">
              <thead>
                <tr>
                  <th className="p-1"></th>
                  {serialMatrix.iLabels.map((lbl, cIdx) => (
                    <th key={lbl} className="p-0.5">
                      <button
                        type="button"
                        onClick={() => playSerialRow('I', cIdx, lbl)}
                        className="w-full px-1 py-1 rounded bg-sky-500/15 text-sky-200 font-bold hover:bg-sky-500/30"
                      >
                        {lbl}
                      </button>
                    </th>
                  ))}
                  <th className="p-1"></th>
                </tr>
              </thead>
              <tbody>
                {serialMatrix.matrix.map((rowArr, rIdx) => (
                  <tr key={rIdx}>
                    <td className="p-0.5">
                      <button
                        type="button"
                        onClick={() => playSerialRow('P', rIdx, serialMatrix.pLabels[rIdx])}
                        className="w-full px-1.5 py-1 rounded bg-amber-500/15 text-amber-200 font-bold hover:bg-amber-500/30"
                      >
                        {serialMatrix.pLabels[rIdx]}
                      </button>
                    </td>
                    {rowArr.map((cellPc, cIdx) => {
                      const isHi =
                        (highlightedCells.type === 'row' && highlightedCells.index === rIdx) ||
                        (highlightedCells.type === 'col' && highlightedCells.index === cIdx);
                      return (
                        <td
                          key={cIdx}
                          className={`border border-[var(--pg-border)] p-1 ${
                            isHi ? 'bg-[var(--pg-accent-wash)] text-[var(--pg-accent-amber)] font-bold' : 'bg-[var(--pg-bg-recessed)]'
                          }`}
                        >
                          {pcName(cellPc)}
                        </td>
                      );
                    })}
                    <td className="p-0.5">
                      <button
                        type="button"
                        onClick={() => playSerialRow('R', rIdx, serialMatrix.rLabels[rIdx])}
                        className="w-full px-1.5 py-1 rounded bg-emerald-500/15 text-emerald-200 font-bold hover:bg-emerald-500/30"
                      >
                        {serialMatrix.rLabels[rIdx]}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td></td>
                  {serialMatrix.riLabels.map((lbl, cIdx) => (
                    <td key={lbl} className="p-0.5">
                      <button
                        type="button"
                        onClick={() => playSerialRow('RI', cIdx, lbl)}
                        className="w-full px-1 py-1 rounded bg-purple-500/15 text-purple-200 font-bold hover:bg-purple-500/30"
                      >
                        {lbl}
                      </button>
                    </td>
                  ))}
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="text-[11px] text-[var(--pg-text-muted)]">
            Click any <strong>P / I / R / RI</strong> edge button to highlight and hear that 12-tone row transformation.
          </p>
          <ConservatoryMusicalFigure
            title={`12-Tone Row ${activeRowLabel} (${SERIAL_ROW_PRESETS[rowPresetIdx]?.title || 'Tone Row'})`}
            subtitle="Linear staff + 10-string pedal steel tab realization of the active tone row"
            activeKey={activeKey}
            transposeFromC={false}
            arpeggiate
            midis={(() => {
              const formChar = activeRowLabel.startsWith('RI')
                ? 'RI'
                : activeRowLabel.startsWith('I')
                ? 'I'
                : activeRowLabel.startsWith('R')
                ? 'R'
                : 'P';
              const rowPcs = getRowFormFromMatrix(serialMatrix, formChar, highlightedCells.index);
              return rowPcs.map(pc => 60 + pc);
            })()}
            conceptPayload={{
              kind: 'melody',
              title: `12-Tone Row ${activeRowLabel}`,
              root: activeKey,
              keyCenter: activeKey,
              midis: getRowFormFromMatrix(
                serialMatrix,
                activeRowLabel.startsWith('RI')
                  ? 'RI'
                  : activeRowLabel.startsWith('I')
                  ? 'I'
                  : activeRowLabel.startsWith('R')
                  ? 'R'
                  : 'P',
                highlightedCells.index
              ).map(pc => 60 + pc),
              sourceLabel: 'Tier 3A Serial Matrix'
            }}
          />
        </div>
      )}

      {/* 3. MESSIAEN 7 MODES, PALINDROMIC RHYTHMS, BARTOK AXES & ATONAL EAR */}
      {subTab === 'messiaen_bartok' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-sm">Messiaen Modes of Limited Transposition</div>
              <select
                aria-label="Messiaen Mode"
                value={messiaenModeNum}
                onChange={e => setMessiaenModeNum(Number(e.target.value) as 1 | 2 | 3 | 4 | 5 | 6 | 7)}
                className="px-2 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
              >
                {MESSIAEN_MODES_CATALOG.map(m => (
                  <option key={m.modeNumber} value={m.modeNumber}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="font-mono text-[11px] text-[var(--pg-accent-amber)]">
              Pitch Classes: {activeMessiaen.intervals.map(pcName).join(' – ')} · Distinct Transpositions:{' '}
              {computeMessiaenDistinctTranspositions(activeMessiaen.modeNumber)}
            </div>
            <p className="text-[11px] text-[var(--pg-text-muted)]">{activeMessiaen.pedalSteelCue}</p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.init();
                  const start = soundEngine.getCurrentAudioTime() + 0.03;
                  const midis = [...activeMessiaen.intervals, 12].map(iv => 60 + iv);
                  midis.forEach((m, i) => {
                    soundEngine.playNote(new Note(m), {
                      audioTime: start + i * 0.24,
                      duration: 0.22,
                      timbreOverride: 'pedal_steel',
                      ignoreSatbMixer: true
                    });
                  });
                  bus.projectConceptToDock({
                    kind: 'scale',
                    title: activeMessiaen.title,
                    root: activeKey,
                    keyCenter: activeKey,
                    midis
                  });
                }}
                className="luthier-btn-primary px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1"
              >
                <Play className="w-3.5 h-3.5" /> Play {activeMessiaen.title}
              </button>
              <ConceptSendMenu
                compact
                payload={{
                  kind: 'scale',
                  title: `${activeMessiaen.title} (${activeKey})`,
                  root: activeKey,
                  keyCenter: activeKey,
                  scaleType: activeMessiaen.title,
                  midis: activeMessiaen.intervals.map(iv => 60 + iv),
                  sourceLabel: 'Tier 3A Messiaen Lab'
                }}
              />
            </div>

            <ConservatoryMusicalFigure
              title={`${activeMessiaen.title} — Staff & Steel Map`}
              activeKey={activeKey}
              transposeFromC={true}
              arpeggiate
              midis={[...activeMessiaen.intervals, 12].map(iv => 60 + iv)}
              conceptPayload={{
                kind: 'scale',
                title: `${activeMessiaen.title} (${activeKey})`,
                root: activeKey,
                keyCenter: activeKey,
                scaleType: activeMessiaen.title,
                midis: activeMessiaen.intervals.map(iv => 60 + iv),
                sourceLabel: 'Tier 3A Messiaen Lab'
              }}
            />

            <div className="border-t border-[var(--pg-border)] pt-2.5 space-y-1.5">
              <div className="font-bold">Non-Retrogradable (Palindromic) Rhythm Checker</div>
              <div className="flex items-center gap-2">
                <input
                  aria-label="Rhythm Duration Sequence"
                  value={rhythmInput}
                  onChange={e => setRhythmInput(e.target.value)}
                  className="flex-1 px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-mono"
                />
                <span
                  className={`px-2.5 py-1 rounded font-bold text-[11px] ${
                    isPalindromic ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {isPalindromic ? 'Palindromic ✓' : 'Asymmetric'}
                </span>
              </div>
            </div>

            <div className="border-t border-[var(--pg-border)] pt-2.5 space-y-1">
              <div className="font-bold">Bartók Axis System ({activeKey} Tonic Reference)</div>
              <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px]">
                {(
                  [
                    { label: 'Tonic Axis', pcs: bartokAxes.tonicAxis, color: 'text-[var(--pg-accent-amber)]' },
                    { label: 'Dom Axis', pcs: bartokAxes.dominantAxis, color: 'text-sky-300' },
                    { label: 'Subdom Axis', pcs: bartokAxes.subdominantAxis, color: 'text-emerald-300' }
                  ] as const
                ).map(ax => {
                  const axPayload = {
                    kind: 'chord' as const,
                    title: `Bartók ${ax.label} (${activeKey})`,
                    root: activeKey,
                    keyCenter: activeKey,
                    midis: ax.pcs.map(pc => 60 + pc),
                    sourceLabel: 'Tier 3A Bartók Axis'
                  };
                  return (
                    <button
                      key={ax.label}
                      type="button"
                      {...conceptToContextAttrs(axPayload)}
                      onClick={() => bus.projectConceptToDock(axPayload)}
                      className="rounded bg-[var(--pg-bg-card)] hover:border-[var(--pg-border-accent)] p-2 border border-[var(--pg-border)] text-left transition"
                      title="Click to project diminished axis to Steel Dock · Right-click to send to Pedalgogue"
                    >
                      <div className={`${ax.color} font-bold`}>{ax.label}</div>
                      <div>{ax.pcs.map(pcName).join(' ')}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Atonal Cell Ear Training (AURL 401 Part 1) */}
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold text-sm">AURL 401 · Atonal Cell Ear Dictation</div>
              <button
                type="button"
                onClick={() => {
                  setAtonalSeed(s => s + 1);
                  setPickedAtonalOpt(null);
                }}
                className="px-2.5 py-1 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3 h-3" /> New Cell
              </button>
            </div>
            <p className="text-[11px] text-[var(--pg-text-muted)]">
              Hear a set-class cell devoid of tonal center—focus on interval classes (semitones vs. tritones vs. major thirds) rather than scale degrees.
            </p>
            <button
              type="button"
              onClick={() => {
                soundEngine.init();
                const start = soundEngine.getCurrentAudioTime() + 0.04;
                atonalDrill.midis.forEach((m, idx) => {
                  soundEngine.playNote(new Note(m), {
                    audioTime: start + idx * 0.42,
                    duration: 0.38,
                    timbreOverride: 'grand_piano',
                    ignoreSatbMixer: true
                  });
                });
                atonalDrill.midis.forEach(m => {
                  soundEngine.playNote(new Note(m), {
                    audioTime: start + atonalDrill.midis.length * 0.44,
                    duration: 1.1,
                    timbreOverride: 'rhodes',
                    ignoreSatbMixer: true
                  });
                });
              }}
              className="luthier-btn-primary px-4 py-2 rounded-lg font-bold inline-flex items-center gap-1.5"
            >
              <Volume2 className="w-4 h-4" /> Hear Mystery Atonal Cell
            </button>

            <div className="space-y-1.5">
              {atonalDrill.options.map(opt => {
                const isChosen = pickedAtonalOpt === opt;
                const isRight = pickedAtonalOpt !== null && opt === atonalDrill.correctOption;
                const isWrong = isChosen && opt !== atonalDrill.correctOption;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      if (pickedAtonalOpt === null) {
                        onRecordAttempt({
                          conceptId: `aurl_401_${atonalDrill.forteName}`,
                          tier: 6,
                          keyCenter: activeKey,
                          isCorrect: opt === atonalDrill.correctOption
                        });
                      }
                      setPickedAtonalOpt(opt);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg border transition ${
                      isRight
                        ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200 font-bold'
                        : isWrong
                        ? 'border-rose-500 bg-rose-500/20 text-rose-200 font-bold'
                        : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)]'
                    }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {pickedAtonalOpt && (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2.5 text-[11px] flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong>Verified:</strong> Forte {atonalDrill.forteName} · Prime Form{' '}
                  {atonalDrill.primeLabel} · ICV &lt;{atonalDrill.icv.join('')}&gt;
                </span>
                <ConceptSendMenu
                  compact
                  payload={{
                    kind: 'chord',
                    title: `Atonal Cell ${atonalDrill.forteName} (${atonalDrill.primeLabel})`,
                    root: activeKey,
                    keyCenter: activeKey,
                    midis: atonalDrill.midis,
                    sourceLabel: 'Tier 3A Atonal Ear Dictation'
                  }}
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
