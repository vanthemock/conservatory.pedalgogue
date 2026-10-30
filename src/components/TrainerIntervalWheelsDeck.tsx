import React from 'react';
import { Check, Volume2 } from 'lucide-react';
import {
  COMPOUND_INTERVAL_TYPE_WHEEL_ITEMS,
  formatTrainerIntervalSymbol,
  INTERVAL_QUALITY_WHEEL_ITEMS,
  INTERVAL_TYPE_WHEEL_ITEMS,
  parseTrainerIntervalSymbol,
  TrainerIntervalDifficultyLevel,
  TrainerIntervalIdentity,
  TrainerIntervalQualityId,
  TrainerIntervalTypeId
} from '../utils/trainerGripEngine';

interface TrainerIntervalWheelsDeckProps {
  difficulty: TrainerIntervalDifficultyLevel;
  bandChordSymbol?: string | null;
  nodeA?: {
    stringIdx: number;
    fret: number;
    noteName: string;
    noteNameWithOctave: string;
    roleLabel?: string;
  };
  nodeB?: {
    stringIdx: number;
    fret: number;
    noteName: string;
    noteNameWithOctave: string;
    roleLabel?: string;
  };
  isAnswered: boolean;
  isCorrect?: boolean;
  correctAnswerSymbol: string;
  acceptedIdentities?: TrainerIntervalIdentity[];
  onSubmitIntervalAnswer: (submittedSymbol: string) => void;
  onAuditionDyad?: () => void;
}

/**
 * Helper to compute an SVG annular sector (wedge) path centered at (cx, cy).
 * Angle 0 deg is 12 o'clock (top), increasing clockwise.
 */
function buildAnnularWedgePath(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number
): string {
  const toRad = (deg: number) => ((deg - 90) * Math.PI) / 180;
  const startRad = toRad(startDeg);
  const endRad = toRad(endDeg);

  const x1Outer = cx + outerR * Math.cos(startRad);
  const y1Outer = cy + outerR * Math.sin(startRad);
  const x2Outer = cx + outerR * Math.cos(endRad);
  const y2Outer = cy + outerR * Math.sin(endRad);

  const x1Inner = cx + innerR * Math.cos(endRad);
  const y1Inner = cy + innerR * Math.sin(endRad);
  const x2Inner = cx + innerR * Math.cos(startRad);
  const y2Inner = cy + innerR * Math.sin(startRad);

  const span = (((endDeg - startDeg) % 360) + 360) % 360;
  const largeArc = span > 180 ? 1 : 0;

  return [
    `M ${x1Outer.toFixed(2)} ${y1Outer.toFixed(2)}`,
    `A ${outerR} ${outerR} 0 ${largeArc} 1 ${x2Outer.toFixed(2)} ${y2Outer.toFixed(2)}`,
    `L ${x1Inner.toFixed(2)} ${y1Inner.toFixed(2)}`,
    `A ${innerR} ${innerR} 0 ${largeArc} 0 ${x2Inner.toFixed(2)} ${y2Inner.toFixed(2)}`,
    'Z'
  ].join(' ');
}

function polarPoint(cx: number, cy: number, r: number, angleDeg: number): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad)
  };
}

const PERFECT_FAMILY_TYPES: TrainerIntervalTypeId[] = ['1', '4', '5', '8', '11', '12', '15'];

export const TrainerIntervalWheelsDeck: React.FC<TrainerIntervalWheelsDeckProps> = ({
  difficulty,
  bandChordSymbol,
  nodeA,
  nodeB,
  isAnswered,
  isCorrect,
  correctAnswerSymbol,
  acceptedIdentities = [],
  onSubmitIntervalAnswer,
  onAuditionDyad
}) => {
  const [selectedType, setSelectedType] = React.useState<TrainerIntervalTypeId>('3');
  const [selectedQuality, setSelectedQuality] = React.useState<TrainerIntervalQualityId>('M');
  const [textValue, setTextValue] = React.useState<string>(formatTrainerIntervalSymbol('3', 'M'));
  const [showCompoundWedges, setShowCompoundWedges] = React.useState<boolean>(false);

  const typeWheelItems = React.useMemo(
    () => (showCompoundWedges ? COMPOUND_INTERVAL_TYPE_WHEEL_ITEMS : INTERVAL_TYPE_WHEEL_ITEMS),
    [showCompoundWedges]
  );

  // Reset default selection when question changes
  React.useEffect(() => {
    if (!isAnswered) {
      const initType: TrainerIntervalTypeId = '3';
      const initQual: TrainerIntervalQualityId = 'M';
      setSelectedType(initType);
      setSelectedQuality(initQual);
      setTextValue(formatTrainerIntervalSymbol(initType, initQual));
    }
  }, [isAnswered, correctAnswerSymbol]);

  const handleSelectTypeWedge = (nextType: TrainerIntervalTypeId) => {
    if (isAnswered) return;
    setSelectedType(nextType);

    // Smart quality assist: if switching between Perfect-family (1,4,5,8) and Imperfect-family (2,3,6,7),
    // auto-snap Major/Minor <-> Perfect while preserving Diminished/Augmented if selected
    let nextQual = selectedQuality;
    const isNextPerfectFamily = PERFECT_FAMILY_TYPES.includes(nextType);
    if (isNextPerfectFamily && (selectedQuality === 'M' || selectedQuality === 'm')) {
      nextQual = 'P';
      setSelectedQuality('P');
    } else if (!isNextPerfectFamily && selectedQuality === 'P') {
      nextQual = 'M';
      setSelectedQuality('M');
    }

    const nextSym = formatTrainerIntervalSymbol(nextType, nextQual);
    setTextValue(nextSym);
  };

  const handleSelectQualityWedge = (nextQual: TrainerIntervalQualityId) => {
    if (isAnswered) return;
    setSelectedQuality(nextQual);
    const nextSym = formatTrainerIntervalSymbol(selectedType, nextQual);
    setTextValue(nextSym);
  };

  const handleTextChange = (raw: string) => {
    setTextValue(raw);
    const parsed = parseTrainerIntervalSymbol(raw);
    if (parsed) {
      setSelectedType(parsed.typeId);
      setSelectedQuality(parsed.qualityId);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isAnswered) return;
    const candidate = textValue.trim() || formatTrainerIntervalSymbol(selectedType, selectedQuality);
    if (typeof onSubmitIntervalAnswer === 'function') {
      onSubmitIntervalAnswer(candidate);
    }
  };

  const cx = 110;
  const cy = 110;
  const outerR = 102;
  const innerR = 42;
  const labelR = 73;

  const typeCount = typeWheelItems.length;
  const typeSweepDeg = 360 / Math.max(1, typeCount);

  const qualityCount = INTERVAL_QUALITY_WHEEL_ITEMS.length;
  const qualitySweepDeg = 360 / Math.max(1, qualityCount);

  const activeCombinedSymbol = formatTrainerIntervalSymbol(selectedType, selectedQuality);
  const primaryCorrectParsed = parseTrainerIntervalSymbol(correctAnswerSymbol);

  return (
    <div
      data-testid="full-palette-answer-board"
      data-board-type="interval-wheels"
      className="space-y-3"
    >
      {/* Top Bar: Direct Text Input + Band Chord Badge + Node Summary + Hear Dyad + Submit */}
      <form
        onSubmit={handleSubmit}
        className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-2.5 font-mono text-xs"
      >
        <div className="flex items-center gap-2 flex-1 min-w-[220px]">
          <label
            htmlFor="trainerIntervalTextInput"
            className="text-[11px] font-extrabold uppercase text-sky-400 shrink-0"
          >
            ⌨ Interval:
          </label>
          <input
            id="trainerIntervalTextInput"
            data-testid="trainer-interval-text-input"
            type="text"
            disabled={isAnswered}
            value={textValue}
            onChange={e => handleTextChange(e.target.value)}
            placeholder="Type interval (e.g. M3, Perfect 5th, m7, d5, Octave) & press Enter"
            className="flex-1 min-w-[150px] px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 focus:border-sky-400 focus:outline-none text-sm font-bold text-white"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {bandChordSymbol && (
            <span
              data-testid="trainer-band-chord-context-badge"
              className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/70 text-amber-300 font-extrabold text-xs"
            >
              🎸 Band Playing: [ {bandChordSymbol} ]
            </span>
          )}

          {nodeA && nodeB && (
            <span
              data-testid="trainer-interval-nodes-badge"
              className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-sky-300 font-bold text-[11px]"
            >
              📍 S{nodeA.stringIdx + 1}@F{nodeA.fret}
              {isAnswered ? ` (${nodeA.noteName})` : ''} ↔ S{nodeB.stringIdx + 1}@F{nodeB.fret}
              {isAnswered ? ` (${nodeB.noteName})` : ''}
            </span>
          )}

          {difficulty >= 3 && (
            <button
              type="button"
              data-testid="toggle-compound-interval-wedges-btn"
              onClick={() => setShowCompoundWedges(prev => !prev)}
              className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                showCompoundWedges
                  ? 'bg-sky-950/70 border-sky-500/50 text-sky-200'
                  : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
              }`}
              title="Toggle between Simple 8-Wedge Wheel (Unison–Octave) and Compound 15-Wedge Wheel (Unison–15th). Both simple and compound equivalents are accepted!"
            >
              {showCompoundWedges ? '15 Wedges (1st–15th)' : '8 Wedges (1st–Octave)'}
            </button>
          )}

          {onAuditionDyad && (
            <button
              type="button"
              data-testid="trainer-hear-dyad-btn"
              onClick={onAuditionDyad}
              data-tooltip="Audition two-note interval"
              className="min-h-[42px] min-w-[42px] touch-manipulation inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-200 font-bold cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Hear Dyad</span>
            </button>
          )}

          <button
            type="submit"
            disabled={isAnswered}
            data-testid="trainer-submit-interval-btn"
            data-tooltip="Submit interval answer (Shortcut: Enter)"
            className={`min-h-[42px] min-w-[42px] touch-manipulation inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-extrabold text-xs shadow transition-colors ${
              isAnswered
                ? isCorrect
                  ? 'bg-emerald-600 text-white cursor-default'
                  : 'bg-rose-700 text-white cursor-default'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            <span>Submit: {textValue.trim() || activeCombinedSymbol}</span>
          </button>
        </div>
      </form>

      {/* Dual SVG Selector Wheels: Wheel 1 (Interval Type) + Wheel 2 (Interval Quality) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* WHEEL 1: INTERVAL TYPE WHEEL (Unison, 2nd, 3rd, 4th, 5th, 6th, 7th, Octave...) */}
        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-col items-center">
          <div className="w-full flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1">
            <span className="font-bold uppercase text-sky-400">
              Wheel 1: Interval Type ({typeCount} Wedges)
            </span>
            <span>Unison @ 12:00 · Ascending ↻</span>
          </div>

          <svg
            viewBox="0 0 220 220"
            className="w-[216px] h-[216px] select-none"
            role="group"
            aria-label="Interval Type Selector Wheel"
            data-testid="trainer-interval-type-wheel-svg"
          >
            {typeWheelItems.map((item, idx) => {
              const centerDeg = idx * typeSweepDeg;
              const startDeg = centerDeg - typeSweepDeg / 2;
              const endDeg = centerDeg + typeSweepDeg / 2;
              const pathD = buildAnnularWedgePath(cx, cy, innerR, outerR, startDeg, endDeg);
              const labelPos = polarPoint(cx, cy, labelR, centerDeg);

              const isSelected = selectedType === item.id;
              const isCorrectType =
                isAnswered &&
                (primaryCorrectParsed?.typeId === item.id ||
                  acceptedIdentities.some(id => id.typeId === item.id));

              const fill = isCorrectType
                ? '#059669'
                : isSelected
                ? isAnswered && !isCorrect
                  ? '#be123c'
                  : '#0284c7'
                : idx % 2 === 0
                ? '#0f172a'
                : '#1e293b';

              const stroke = isCorrectType
                ? '#6ee7b7'
                : isSelected
                ? '#7dd3fc'
                : '#334155';

              return (
                <g
                  key={item.id}
                  onClick={() => handleSelectTypeWedge(item.id)}
                  data-testid={`wheel-interval-type-${item.id}`}
                  className={isAnswered ? 'cursor-default' : 'cursor-pointer hover:opacity-90'}
                >
                  <path
                    d={pathD}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isSelected || isCorrectType ? '2' : '1.1'}
                  />
                  <text
                    x={labelPos.x.toFixed(1)}
                    y={labelPos.y.toFixed(1)}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={typeCount > 10 ? '9.5' : item.wheelLabel.length > 4 ? '10.5' : '12'}
                    fontFamily="monospace"
                    fontWeight="800"
                    fill={isSelected || isCorrectType ? '#ffffff' : '#e2e8f0'}
                  >
                    {item.wheelLabel}
                  </text>
                </g>
              );
            })}

            {/* Center Hub Readout */}
            <circle
              cx={cx}
              cy={cy}
              r={innerR - 3}
              fill="#020617"
              stroke="#38bdf8"
              strokeWidth="1.5"
            />
            <text
              x={cx}
              y={cy - 7}
              textAnchor="middle"
              fontSize="8.5"
              fontFamily="monospace"
              fontWeight="700"
              fill="#94a3b8"
            >
              INTERVAL
            </text>
            <text
              x={cx}
              y={cy + 9}
              textAnchor="middle"
              fontSize="13.5"
              fontFamily="monospace"
              fontWeight="900"
              fill="#38bdf8"
              data-testid="wheel-interval-type-hub-readout"
            >
              {typeWheelItems.find(t => t.id === selectedType)?.wheelLabel || selectedType}
            </text>
          </svg>
        </div>

        {/* WHEEL 2: INTERVAL QUALITY WHEEL (Perfect, Major, Minor, Diminished, Augmented) */}
        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-col items-center">
          <div className="w-full flex items-center justify-between text-[11px] font-mono text-slate-400 mb-1">
            <span className="font-bold uppercase text-amber-400">
              Wheel 2: Interval Quality ({qualityCount} Wedges)
            </span>
            <span>Level {difficulty} Scope</span>
          </div>

          <svg
            viewBox="0 0 220 220"
            className="w-[216px] h-[216px] select-none"
            role="group"
            aria-label="Interval Quality Selector Wheel"
            data-testid="trainer-interval-quality-wheel-svg"
          >
            {INTERVAL_QUALITY_WHEEL_ITEMS.map((qItem, idx) => {
              const centerDeg = idx * qualitySweepDeg;
              const startDeg = centerDeg - qualitySweepDeg / 2;
              const endDeg = centerDeg + qualitySweepDeg / 2;
              const pathD = buildAnnularWedgePath(cx, cy, innerR, outerR, startDeg, endDeg);
              const labelPos = polarPoint(cx, cy, labelR, centerDeg);

              const isSelected = selectedQuality === qItem.id;
              const isCorrectQual =
                isAnswered &&
                (primaryCorrectParsed?.qualityId === qItem.id ||
                  acceptedIdentities.some(id => id.qualityId === qItem.id));

              const fill = isCorrectQual
                ? '#059669'
                : isSelected
                ? isAnswered && !isCorrect
                  ? '#be123c'
                  : '#d97706'
                : idx % 2 === 0
                ? '#0f172a'
                : '#1e293b';

              const stroke = isCorrectQual
                ? '#6ee7b7'
                : isSelected
                ? '#fde68a'
                : '#334155';

              return (
                <g
                  key={qItem.id}
                  onClick={() => handleSelectQualityWedge(qItem.id)}
                  data-testid={`wheel-interval-quality-${qItem.id}`}
                  className={isAnswered ? 'cursor-default' : 'cursor-pointer hover:opacity-90'}
                >
                  <path
                    d={pathD}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isSelected || isCorrectQual ? '2' : '1.1'}
                  />
                  <text
                    x={labelPos.x.toFixed(1)}
                    y={labelPos.y.toFixed(1)}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize="10.5"
                    fontFamily="monospace"
                    fontWeight="800"
                    fill={isSelected || isCorrectQual ? '#ffffff' : '#e2e8f0'}
                  >
                    {qItem.wheelLabel}
                  </text>
                </g>
              );
            })}

            {/* Center Hub Readout */}
            <circle
              cx={cx}
              cy={cy}
              r={innerR - 3}
              fill="#020617"
              stroke="#fbbf24"
              strokeWidth="1.5"
            />
            <text
              x={cx}
              y={cy - 7}
              textAnchor="middle"
              fontSize="8.5"
              fontFamily="monospace"
              fontWeight="700"
              fill="#94a3b8"
            >
              QUALITY
            </text>
            <text
              x={cx}
              y={cy + 9}
              textAnchor="middle"
              fontSize="13.5"
              fontFamily="monospace"
              fontWeight="900"
              fill="#fbbf24"
              data-testid="wheel-interval-quality-hub-readout"
            >
              { `${selectedQuality}${selectedType}` }
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
};
