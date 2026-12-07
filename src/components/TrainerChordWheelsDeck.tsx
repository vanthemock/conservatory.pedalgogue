import React from 'react';
import { Check, Volume2 } from 'lucide-react';
import { Note } from '../utils/musicTheory';
import {
  ALL_TRAINER_QUALITY_SPECS,
  CIRCLE_OF_FIFTHS_ROOTS,
  formatTrainerChordSymbol,
  getQualitiesForDifficulty,
  GripChordIdentity,
  parseTrainerChordSymbol,
  TrainerChordQualityId,
  TrainerGripDifficultyLevel
} from '../utils/trainerGripEngine';

export interface CustomQualityWheelItem {
  id: string;
  wheelLabel: string;
  displaySuffix: string;
}

interface TrainerChordWheelsDeckProps {
  difficulty: TrainerGripDifficultyLevel;
  bassRootNote?: string | null;
  isAnswered: boolean;
  isCorrect?: boolean;
  correctAnswerSymbol: string;
  acceptedIdentities?: GripChordIdentity[];
  customQualities?: CustomQualityWheelItem[];
  onSubmitChordAnswer: (submittedSymbol: string, selectedQualityId?: string, selectedRoot?: string) => void;
  onStrumGrip?: () => void;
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

  const span = ((endDeg - startDeg) % 360 + 360) % 360;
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

export const TrainerChordWheelsDeck: React.FC<TrainerChordWheelsDeckProps> = ({
  difficulty,
  bassRootNote,
  isAnswered,
  isCorrect,
  correctAnswerSymbol,
  acceptedIdentities = [],
  customQualities,
  onSubmitChordAnswer,
  onStrumGrip
}) => {
  const [selectedRoot, setSelectedRoot] = React.useState<string | null>(bassRootNote || null);
  const [selectedQuality, setSelectedQuality] = React.useState<string | null>(null);
  const [textValue, setTextValue] = React.useState<string>('');
  const [includeExtBasicTriads, setIncludeExtBasicTriads] = React.useState<boolean>(true);
  const [compactMatrixMode, setCompactMatrixMode] = React.useState<boolean>(
    () => typeof window !== 'undefined' && window.innerWidth < 440
  );

  const qualities = React.useMemo<CustomQualityWheelItem[]>(
    () =>
      customQualities && customQualities.length > 0
        ? customQualities
        : getQualitiesForDifficulty(difficulty, includeExtBasicTriads),
    [customQualities, difficulty, includeExtBasicTriads]
  );

  const formatSymbol = React.useCallback(
    (root: string, qualId: string) => {
      const customMatch = qualities.find(q => q.id === qualId || q.wheelLabel === qualId);
      if (customMatch) {
        return `${root.trim()} ${customMatch.displaySuffix}`;
      }
      return formatTrainerChordSymbol(root, qualId as TrainerChordQualityId);
    },
    [qualities]
  );

  // Reset to blank selection when a new question arrives (P3.3)
  React.useEffect(() => {
    if (!isAnswered) {
      setSelectedRoot(bassRootNote || null);
      setSelectedQuality(null);
      setTextValue('');
    }
  }, [isAnswered, bassRootNote, correctAnswerSymbol]);

  const handleSelectRootWedge = (root: string) => {
    if (isAnswered) return;
    setSelectedRoot(root);
    if (selectedQuality) {
      setTextValue(formatSymbol(root, selectedQuality));
    } else {
      setTextValue(root);
    }
  };

  const handleSelectQualityWedge = (qual: string) => {
    if (isAnswered) return;
    setSelectedQuality(qual);
    const activeRoot = selectedRoot || bassRootNote;
    if (activeRoot) {
      if (!selectedRoot && bassRootNote) setSelectedRoot(bassRootNote);
      setTextValue(formatSymbol(activeRoot, qual));
    }
  };

  const handleTextChange = (raw: string) => {
    setTextValue(raw);
    const parsed = parseTrainerChordSymbol(raw);
    if (parsed) {
      setSelectedRoot(parsed.root);
      setSelectedQuality(parsed.quality);
      return;
    }
    const m = raw.trim().match(/^([A-Ga-g][#♯b♭]?)\s*(.+)$/);
    if (m) {
      const rPart = m[1].replace('♯', '#').replace('♭', 'b');
      const qPart = m[2].trim();
      const matchedRoot = CIRCLE_OF_FIFTHS_ROOTS.find(
        r => r.root.toLowerCase() === rPart.toLowerCase() || r.altLabel?.toLowerCase() === rPart.toLowerCase()
      );
      const matchedQual = qualities.find(
        q =>
          q.id.toLowerCase() === qPart.toLowerCase() ||
          q.wheelLabel.toLowerCase() === qPart.toLowerCase() ||
          q.displaySuffix.toLowerCase() === qPart.toLowerCase()
      );
      if (matchedRoot) setSelectedRoot(matchedRoot.root);
      if (matchedQual) setSelectedQuality(matchedQual.id);
    }
  };

  const canSubmit = Boolean(
    !isAnswered &&
      ((selectedRoot && selectedQuality) || textValue.trim().length >= 2)
  );

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isAnswered || !canSubmit) return;
    const candidate =
      selectedRoot && selectedQuality
        ? formatSymbol(selectedRoot, selectedQuality)
        : textValue.trim();
    onSubmitChordAnswer(candidate, selectedQuality || undefined, selectedRoot || undefined);
  };

  const cx = 110;
  const cy = 110;
  const outerR = 102;
  const innerR = 42;
  const labelR = 73;

  const qualityCount = qualities.length;
  const qualitySweepDeg = 360 / Math.max(1, qualityCount);

  const activeCombinedSymbol =
    selectedRoot && selectedQuality
      ? formatSymbol(selectedRoot, selectedQuality)
      : selectedRoot
      ? `${selectedRoot} …`
      : 'Select';
  const primaryCorrectParsed = parseTrainerChordSymbol(correctAnswerSymbol);
  const secondaryIdentities = acceptedIdentities.slice(1);

  return (
    <div
      data-testid="full-palette-answer-board"
      data-board-type="grip-chord-wheels"
      className="space-y-3"
    >
      {bassRootNote && (
        <div
          data-testid="trainer-bass-lock-banner"
          className="px-3.5 py-2.5 rounded-xl border-2 border-amber-400/80 bg-amber-950/45 flex flex-wrap items-center justify-between gap-2 font-mono text-xs shadow-sm"
        >
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-black uppercase text-[10px]">
              Bass Lock Active
            </span>
            <span className="text-amber-100 font-bold">
              Band Bass holds <strong className="text-amber-300 underline">[ {bassRootNote} ]</strong> — name the combined upper-structure chord.
            </span>
          </div>
          {onStrumGrip && (
            <button
              type="button"
              onClick={onStrumGrip}
              className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/60 text-amber-200 hover:bg-amber-500/30 font-bold text-[11px] cursor-pointer"
            >
              Hear w/ {bassRootNote} Bass
            </button>
          )}
        </div>
      )}

      {/* Top Bar: Direct Text Input + Bass Root Badge + Strum Grip + Submit Button */}
      <form
        onSubmit={handleSubmit}
        className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-wrap items-center justify-between gap-2.5 font-mono text-xs"
      >
        <div className="flex items-center gap-2 flex-1 min-w-[220px]">
          <label
            htmlFor="trainerChordTextInput"
            className="text-[11px] font-extrabold uppercase text-sky-400 shrink-0"
          >
            ⌨ Chord:
          </label>
          <input
            id="trainerChordTextInput"
            data-testid="trainer-chord-text-input"
            type="text"
            disabled={isAnswered}
            value={textValue}
            onChange={e => handleTextChange(e.target.value)}
            placeholder="Select Root & Quality below or type chord (e.g. FMaj9, Cm7)"
            className="flex-1 min-w-[150px] px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 focus:border-sky-400 focus:outline-none text-sm font-bold text-white"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {bassRootNote && (
            <span
              data-testid="trainer-bass-player-root-badge"
              className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/70 text-amber-300 font-extrabold text-xs"
            >
              Bass Root: [ {bassRootNote} ]
            </span>
          )}

          {difficulty === 1 && (
            <button
              type="button"
              onClick={() => setIncludeExtBasicTriads(prev => !prev)}
              className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                includeExtBasicTriads
                  ? 'bg-sky-950/70 border-sky-500/50 text-sky-200'
                  : 'bg-slate-950 border-slate-800 text-slate-400'
              }`}
              title="Toggle optional dim, aug, and sus4 triads on the Basic Quality Wheel"
            >
              {includeExtBasicTriads ? '5 Triads (Maj/m/dim/aug/sus4)' : '2 Core Triads (Maj/m)'}
            </button>
          )}

          {onStrumGrip && (
            <button
              type="button"
              data-testid="trainer-strum-grip-btn"
              onClick={onStrumGrip}
              data-tooltip="Audition chord voicing"
              className="min-h-[42px] min-w-[42px] touch-manipulation inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-200 font-bold cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Strum Grip</span>
            </button>
          )}

          <button
            type="button"
            data-testid="chord-wheels-layout-toggle"
            onClick={() => setCompactMatrixMode(m => !m)}
            className={`min-h-[42px] touch-manipulation px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
              compactMatrixMode
                ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                : 'bg-slate-950 border-slate-700 text-slate-300 hover:border-slate-500'
            }`}
          >
            {compactMatrixMode ? 'Touch Grid' : 'Wheels'}
          </button>

          <button
            type="submit"
            disabled={isAnswered || !canSubmit}
            data-testid="trainer-submit-chord-btn"
            data-tooltip="Submit chord answer (Shortcut: Enter)"
            className={`min-h-[42px] min-w-[42px] touch-manipulation inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-extrabold text-xs shadow transition-colors ${
              isAnswered
                ? isCorrect
                  ? 'bg-emerald-600 text-white cursor-default'
                  : 'bg-rose-700 text-white cursor-default'
                : canSubmit
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed opacity-60'
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            <span>
              {canSubmit
                ? `Submit: ${selectedRoot && selectedQuality ? activeCombinedSymbol : textValue.trim()}`
                : 'Select Root & Quality'}
            </span>
          </button>
        </div>
      </form>

      {/* Selector Interface: Mobile-Ergonomic Touch Matrix OR Dual SVG Selector Wheels */}
      {compactMatrixMode ? (
        <div
          id="trainerWheelInputContainer"
          data-testid="chord-touch-matrix-grid"
          className="trainer-touch-matrix flex flex-col gap-3 font-mono"
        >
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="text-[11px] font-extrabold uppercase text-sky-400">
              1. Root Note {bassRootNote ? `(Bass: ${bassRootNote})` : ''}
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-6 gap-1.5">
              {CIRCLE_OF_FIFTHS_ROOTS.map(item => {
                const isSelected = selectedRoot === item.root;
                const isCorrectRoot =
                  isAnswered &&
                  (primaryCorrectParsed?.rootPc === item.pitchClass ||
                    acceptedIdentities[0]?.rootPc === item.pitchClass ||
                    (bassRootNote ? Note.pitchClassFromName(bassRootNote) === item.pitchClass : false));
                return (
                  <button
                    key={item.root}
                    type="button"
                    disabled={isAnswered}
                    data-testid={`wheel-root-${item.root}`}
                    onClick={() => handleSelectRootWedge(item.root)}
                    className={`min-h-[44px] min-w-[44px] px-1 rounded-lg border text-[11px] sm:text-xs font-black transition-all cursor-pointer touch-manipulation truncate ${
                      isCorrectRoot
                        ? 'border-emerald-400 bg-emerald-600 text-white'
                        : isSelected
                        ? isAnswered && !isCorrect
                          ? 'border-rose-400 bg-rose-700 text-white'
                          : 'border-sky-400 bg-sky-600 text-white shadow'
                        : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-sky-400/60'
                    }`}
                  >
                    {item.displayLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="text-[11px] font-extrabold uppercase text-amber-400">
              2. Chord Quality ({qualityCount})
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
              {qualities.map(qItem => {
                const isSelected = selectedQuality === qItem.id;
                const isCorrectQual =
                  isAnswered &&
                  (primaryCorrectParsed?.quality === qItem.id ||
                    acceptedIdentities[0]?.quality === qItem.id ||
                    correctAnswerSymbol === qItem.id ||
                    correctAnswerSymbol === qItem.displaySuffix ||
                    correctAnswerSymbol.endsWith(` ${qItem.displaySuffix}`));
                return (
                  <button
                    key={qItem.id}
                    type="button"
                    disabled={isAnswered}
                    data-testid={`wheel-quality-${qItem.id}`}
                    onClick={() => handleSelectQualityWedge(qItem.id)}
                    className={`min-h-[44px] rounded-lg border text-xs font-black transition-all cursor-pointer touch-manipulation ${
                      isCorrectQual
                        ? 'border-emerald-400 bg-emerald-600 text-white'
                        : isSelected
                        ? isAnswered && !isCorrect
                          ? 'border-rose-400 bg-rose-700 text-white'
                          : 'border-amber-400 bg-amber-500 text-slate-950 shadow'
                        : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-amber-400/60'
                    }`}
                  >
                    {qItem.wheelLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
      <div id="trainerWheelInputContainer" className="trainer-wheels-grid grid grid-cols-2 gap-2 sm:gap-3 items-center">
        {/* WHEEL 1: ROOT SELECTOR WHEEL (Circle of Fifths) */}
        <div className="p-2 sm:p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-col items-center">
          <div className="w-full flex items-center justify-between text-[10px] sm:text-[11px] font-mono text-slate-400 mb-1">
            <span className="font-bold uppercase text-sky-400 truncate">
              1. Root (5ths)
            </span>
            <span className="hidden sm:inline">C @ 12:00 · 5ths ↻ · 4ths ↺</span>
          </div>

          <svg
            viewBox="0 0 220 220"
            className="trainer-wheel-svg w-[152px] h-[152px] sm:w-[216px] sm:h-[216px] select-none touch-manipulation"
            role="group"
            aria-label="Root Note Circle of Fifths Selector Wheel"
            data-testid="trainer-root-wheel-svg"
          >
            {CIRCLE_OF_FIFTHS_ROOTS.map((item, idx) => {
              const startDeg = item.angleDeg - 15;
              const endDeg = item.angleDeg + 15;
              const pathD = buildAnnularWedgePath(cx, cy, innerR, outerR, startDeg, endDeg);
              const labelPos = polarPoint(cx, cy, labelR, item.angleDeg);

              const isSelected = selectedRoot === item.root;
              // Canonical-First Highlighting (P3.5): only highlight the primary canonical root on wheel reveal
              const isCorrectRoot =
                isAnswered &&
                (primaryCorrectParsed?.rootPc === item.pitchClass ||
                  acceptedIdentities[0]?.rootPc === item.pitchClass ||
                  (bassRootNote ? Note.pitchClassFromName(bassRootNote) === item.pitchClass : false));

              const fill = isCorrectRoot
                ? '#059669'
                : isSelected
                ? isAnswered && !isCorrect
                  ? '#be123c'
                  : '#0284c7'
                : idx % 2 === 0
                ? '#0f172a'
                : '#1e293b';

              const stroke = isCorrectRoot
                ? '#6ee7b7'
                : isSelected
                ? '#7dd3fc'
                : '#334155';

              return (
                <g
                  key={item.root}
                  onClick={() => handleSelectRootWedge(item.root)}
                  data-testid={`wheel-root-${item.root}`}
                  className={isAnswered ? 'cursor-default' : 'cursor-pointer hover:opacity-90'}
                >
                  <path
                    d={pathD}
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isSelected || isCorrectRoot ? '2' : '1.1'}
                  />
                  <text
                    x={labelPos.x.toFixed(1)}
                    y={labelPos.y.toFixed(1)}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={item.displayLabel.length > 3 ? '9.5' : '11.5'}
                    fontFamily="monospace"
                    fontWeight="800"
                    fill={isSelected || isCorrectRoot ? '#ffffff' : '#e2e8f0'}
                  >
                    {item.displayLabel}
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
              ROOT
            </text>
            <text
              x={cx}
              y={cy + 9}
              textAnchor="middle"
              fontSize={selectedRoot ? '15' : '9.5'}
              fontFamily="monospace"
              fontWeight="900"
              fill={selectedRoot ? '#38bdf8' : '#64748b'}
              data-testid="wheel-root-hub-readout"
            >
              {selectedRoot || 'Select'}
            </text>
          </svg>
        </div>

        {/* WHEEL 2: CHORD QUALITY WHEEL (Dynamic Difficulty-Scoped Ring) */}
        <div className="p-2 sm:p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-col items-center">
          <div className="w-full flex items-center justify-between text-[10px] sm:text-[11px] font-mono text-slate-400 mb-1">
            <span className="font-bold uppercase text-amber-400 truncate">
              2. Quality ({qualityCount})
            </span>
            <span className="hidden sm:inline">Level {difficulty} Palette</span>
          </div>

          <svg
            viewBox="0 0 220 220"
            className="trainer-wheel-svg w-[152px] h-[152px] sm:w-[216px] sm:h-[216px] select-none touch-manipulation"
            role="group"
            aria-label="Chord Quality Selector Wheel"
            data-testid="trainer-quality-wheel-svg"
          >
            {qualities.map((qItem, idx) => {
              const centerDeg = idx * qualitySweepDeg;
              const startDeg = centerDeg - qualitySweepDeg / 2;
              const endDeg = centerDeg + qualitySweepDeg / 2;
              const pathD = buildAnnularWedgePath(cx, cy, innerR, outerR, startDeg, endDeg);
              const labelPos = polarPoint(cx, cy, labelR, centerDeg);

              const isSelected = selectedQuality === qItem.id;
              // Canonical-First Highlighting (P3.5): only highlight the primary canonical quality on wheel reveal
              const isCorrectQual =
                isAnswered &&
                (primaryCorrectParsed?.quality === qItem.id ||
                  acceptedIdentities[0]?.quality === qItem.id ||
                  correctAnswerSymbol === qItem.id ||
                  correctAnswerSymbol === qItem.displaySuffix ||
                  correctAnswerSymbol.endsWith(` ${qItem.displaySuffix}`));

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
                  data-testid={`wheel-quality-${qItem.id}`}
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
                    fontSize={qualityCount >= 14 ? '9.5' : '11'}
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
              CHORD
            </text>
            <text
              x={cx}
              y={cy + 9}
              textAnchor="middle"
              fontSize={selectedQuality ? '12.5' : '9.5'}
              fontFamily="monospace"
              fontWeight="900"
              fill={selectedQuality ? '#fbbf24' : '#64748b'}
              data-testid="wheel-quality-hub-readout"
            >
              {activeCombinedSymbol}
            </text>
          </svg>
        </div>
      </div>
      )}

      {/* Secondary Enharmonic / Dual Identity Footnote Pill at 45% Opacity (P3.5) */}
      {isAnswered && secondaryIdentities.length > 0 && (
        <div
          data-testid="trainer-chord-enharmonic-footnote"
          className="px-2.5 py-1 rounded-lg bg-slate-950 border border-dashed border-slate-600 text-[11px] font-mono text-slate-300 opacity-45"
        >
          Also enharmonic / dual identity:{' '}
          {secondaryIdentities.map(id => id.displaySymbol).join(' · ')}
        </div>
      )}
    </div>
  );
};
