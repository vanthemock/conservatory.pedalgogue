import React from 'react';
import {
  NOTE_LETTER_WHEEL_ITEMS,
  NOTE_ACCIDENTAL_WHEEL_ITEMS,
  TrainerNoteLetterId,
  TrainerAccidentalId,
  formatTrainerNoteSymbol,
  parseTrainerNoteSymbol
} from '../utils/trainerGripEngine';
import {
  NotationSystemId,
  formatPitchByNotationSystem
} from '../utils/earTrainingCurriculumEngine';

export interface TrainerNoteWheelsDeckProps {
  isAnswered: boolean;
  isCorrect?: boolean;
  correctAnswerSymbol?: string;
  notationSystem?: NotationSystemId;
  activeSlotLabel?: string;
  submitButtonLabel?: string;
  onAuditionNote?: () => void;
  onSelectChange?: (
    prettySymbol: string,
    canonicalSymbol: string,
    letter: TrainerNoteLetterId,
    accidental: TrainerAccidentalId
  ) => void;
  onSubmitNoteAnswer: (
    submittedSymbol: string,
    letter: TrainerNoteLetterId,
    accidental: TrainerAccidentalId
  ) => void;
}

function polarToCartesian(cx: number, cy: number, radius: number, angleInDegrees: number) {
  const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
  return {
    x: cx + radius * Math.cos(angleInRadians),
    y: cy + radius * Math.sin(angleInRadians)
  };
}

function createWedgePath(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number
): string {
  const startOuter = polarToCartesian(cx, cy, outerR, endAngle);
  const endOuter = polarToCartesian(cx, cy, outerR, startAngle);
  const startInner = polarToCartesian(cx, cy, innerR, endAngle);
  const endInner = polarToCartesian(cx, cy, innerR, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';

  return [
    'M',
    startOuter.x.toFixed(2),
    startOuter.y.toFixed(2),
    'A',
    outerR,
    outerR,
    0,
    largeArcFlag,
    0,
    endOuter.x.toFixed(2),
    endOuter.y.toFixed(2),
    'L',
    endInner.x.toFixed(2),
    endInner.y.toFixed(2),
    'A',
    innerR,
    innerR,
    0,
    largeArcFlag,
    1,
    startInner.x.toFixed(2),
    startInner.y.toFixed(2),
    'Z'
  ].join(' ');
}

export const TrainerNoteWheelsDeck: React.FC<TrainerNoteWheelsDeckProps> = ({
  isAnswered,
  isCorrect,
  correctAnswerSymbol,
  notationSystem = 'letters',
  activeSlotLabel,
  submitButtonLabel,
  onAuditionNote,
  onSelectChange,
  onSubmitNoteAnswer
}) => {
  const [selectedLetter, setSelectedLetter] = React.useState<TrainerNoteLetterId | null>(null);
  const [selectedAccidental, setSelectedAccidental] = React.useState<TrainerAccidentalId | null>(null);
  const [textValue, setTextValue] = React.useState<string>('');
  const [parseError, setParseError] = React.useState<boolean>(false);

  // Reset state to blank when a new question arrives (P3.3)
  React.useEffect(() => {
    if (!isAnswered) {
      setSelectedLetter(null);
      setSelectedAccidental(null);
      setTextValue('');
      setParseError(false);
    }
  }, [isAnswered, correctAnswerSymbol]);

  const handleSelectLetter = (letter: TrainerNoteLetterId) => {
    if (isAnswered) return;
    const acc = selectedAccidental || 'nat';
    setSelectedLetter(letter);
    if (!selectedAccidental) setSelectedAccidental('nat');
    const canonical = formatTrainerNoteSymbol(letter, acc, false);
    const pretty = formatTrainerNoteSymbol(letter, acc, true);
    setTextValue(canonical);
    setParseError(false);
    onSelectChange?.(pretty, canonical, letter, acc);
  };

  const handleSelectAccidental = (acc: TrainerAccidentalId) => {
    if (isAnswered) return;
    setSelectedAccidental(acc);
    if (selectedLetter) {
      const canonical = formatTrainerNoteSymbol(selectedLetter, acc, false);
      const pretty = formatTrainerNoteSymbol(selectedLetter, acc, true);
      setTextValue(canonical);
      setParseError(false);
      onSelectChange?.(pretty, canonical, selectedLetter, acc);
    }
  };

  const handleTextInputChange = (raw: string) => {
    if (isAnswered) return;
    setTextValue(raw);
    const parsed = parseTrainerNoteSymbol(raw);
    if (parsed) {
      setSelectedLetter(parsed.letter);
      setSelectedAccidental(parsed.accidental);
      setParseError(false);
      onSelectChange?.(parsed.prettySymbol, parsed.canonicalSymbol, parsed.letter, parsed.accidental);
    } else {
      setParseError(raw.trim().length > 0);
    }
  };

  const canSubmit = Boolean(
    !isAnswered &&
      ((selectedLetter && selectedAccidental) || parseTrainerNoteSymbol(textValue) !== null)
  );

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isAnswered || !canSubmit) return;
    const parsed = parseTrainerNoteSymbol(textValue);
    if (parsed) {
      setParseError(false);
      onSubmitNoteAnswer(parsed.canonicalSymbol, parsed.letter, parsed.accidental);
    } else if (selectedLetter && selectedAccidental) {
      const fallback = formatTrainerNoteSymbol(selectedLetter, selectedAccidental, false);
      onSubmitNoteAnswer(fallback, selectedLetter, selectedAccidental);
    }
  };

  const cx = 130;
  const cy = 130;
  const outerR = 116;
  const innerR = 46;
  const labelR = 84;

  const letterCount = NOTE_LETTER_WHEEL_ITEMS.length; // 7 natural note names
  const letterSliceDeg = 360 / letterCount;

  const accCount = NOTE_ACCIDENTAL_WHEEL_ITEMS.length; // 5 accidental types
  const accSliceDeg = 360 / accCount;

  const currentCanonical =
    selectedLetter && selectedAccidental
      ? formatTrainerNoteSymbol(selectedLetter, selectedAccidental, false)
      : '';
  const currentPretty =
    selectedLetter && selectedAccidental
      ? formatTrainerNoteSymbol(selectedLetter, selectedAccidental, true)
      : '';
  const formattedDisplay = currentPretty
    ? formatPitchByNotationSystem(currentPretty, notationSystem)
    : 'Select Note';

  const selectedAccSpec = selectedAccidental
    ? NOTE_ACCIDENTAL_WHEEL_ITEMS.find(a => a.id === selectedAccidental)
    : null;

  return (
    <div
      id="trainerNoteWheelsDeck"
      data-testid="trainer-note-wheels-deck"
      data-board-type="note-wheels"
      className="p-3 sm:p-3.5 rounded-2xl bg-slate-950/95 border border-slate-800 space-y-3 font-mono"
    >
      {/* Top Bar: Synchronized Text Input + Active Selection Readout + Submit Button */}
      <form
        onSubmit={handleSubmit}
        className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/90 p-2 rounded-xl border border-slate-800"
      >
        <div className="flex items-center gap-2 flex-wrap flex-1 min-w-[230px]">
          <span
            className="px-2.5 py-1 rounded-lg bg-sky-950/80 border border-sky-500/40 text-sky-300 text-xs font-extrabold whitespace-nowrap"
            data-tooltip="Select a Note Name on the Left Wheel and an Accidental on the Right Wheel, or type directly"
          >
            {activeSlotLabel ? `${activeSlotLabel}: ` : 'Selected: '}
            <strong className="text-amber-300">{formattedDisplay}</strong>
          </span>

          <div className="relative flex-1 min-w-[165px]">
            <input
              id="trainerNoteTextInput"
              data-testid="trainer-note-text-input"
              type="text"
              value={textValue}
              disabled={isAnswered}
              onChange={e => handleTextInputChange(e.target.value)}
              placeholder="Select Note below or type (e.g. F#, Db)..."
              aria-label="Note Symbol Input"
              className={`w-full px-3 py-1.5 rounded-lg bg-slate-950 border text-xs font-extrabold text-white focus:outline-none transition-colors ${
                parseError
                  ? 'border-rose-500 focus:border-rose-400'
                  : 'border-slate-700 focus:border-sky-400'
              }`}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onAuditionNote && (
            <button
              type="button"
              data-testid="trainer-wheels-audition-note-btn"
              onClick={onAuditionNote}
              className="min-h-[42px] min-w-[42px] touch-manipulation px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-sky-300 cursor-pointer"
              data-tooltip="Replay prompt audio"
            >
              🔊 Hear Note
            </button>
          )}
          <button
            type="submit"
            id="trainerNoteSubmitBtn"
            data-testid="trainer-note-submit-btn"
            disabled={isAnswered || !canSubmit}
            data-tooltip="Submit selected note (Shortcut: Enter)"
            className={`min-h-[42px] min-w-[42px] touch-manipulation px-4 py-1.5 rounded-lg text-xs font-extrabold transition-all shadow ${
              isAnswered
                ? isCorrect
                  ? 'bg-emerald-600 text-white border border-emerald-300 cursor-default'
                  : 'bg-rose-700 text-white border border-rose-400 cursor-default'
                : canSubmit
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400/50 cursor-pointer'
                : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed opacity-60'
            }`}
          >
            {isAnswered
              ? isCorrect
                ? `✓ Correct (${correctAnswerSymbol || currentPretty})`
                : `✗ Answer: ${correctAnswerSymbol || ''}`
              : submitButtonLabel || (canSubmit ? `Submit: ${formattedDisplay}` : 'Select Note')}
          </button>
        </div>
      </form>

      {/* Two-Wheel Selector Grid: Left = Note Name Wheel (C..B), Right = Accidental Wheel (♮, ♯, ♭, 𝄪, ♭♭) */}
      <div id="trainerWheelInputContainer" className="trainer-wheels-grid grid grid-cols-2 gap-2 sm:gap-3 items-center">
        {/* WHEEL 1 (LEFT): Note Name Selector (C, D, E, F, G, A, B) */}
        <div className="p-2 sm:p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/90 flex flex-col items-center">
          <div className="w-full flex items-center justify-between text-[10px] sm:text-[11px] text-slate-400 mb-1 px-1">
            <span className="font-bold uppercase tracking-wider text-sky-300 truncate">
              1. Note Name
            </span>
            <span className="text-amber-300 font-bold truncate">
              {selectedLetter ? formatPitchByNotationSystem(selectedLetter, notationSystem) : 'Select'}
            </span>
          </div>

          <svg
            id="trainerNoteLetterWheelSvg"
            data-testid="trainer-note-letter-wheel-svg"
            viewBox="0 0 260 260"
            className="trainer-wheel-svg w-[152px] h-[152px] sm:w-[225px] sm:h-[225px] select-none touch-manipulation"
          >
            {NOTE_LETTER_WHEEL_ITEMS.map((item, idx) => {
              const centerDeg = idx * letterSliceDeg;
              const startAngle = centerDeg - letterSliceDeg / 2 + 1.2;
              const endAngle = centerDeg + letterSliceDeg / 2 - 1.2;
              const pathD = createWedgePath(cx, cy, innerR, outerR, startAngle, endAngle);
              const labelPos = polarToCartesian(cx, cy, labelR, centerDeg);
              const isSelected = selectedLetter === item.id;
              const displayLetter = formatPitchByNotationSystem(item.wheelLabel, notationSystem);

              return (
                <g
                  key={item.id}
                  data-testid={`wheel-note-letter-${item.id}`}
                  onClick={() => handleSelectLetter(item.id)}
                  className="cursor-pointer group"
                >
                  <path
                    d={pathD}
                    fill={isSelected ? '#0284c7' : '#0f172a'}
                    stroke={isSelected ? '#7dd3fc' : '#334155'}
                    strokeWidth={isSelected ? 2.2 : 1.2}
                    className="transition-colors hover:fill-sky-800/80"
                  />
                  <text
                    x={labelPos.x}
                    y={labelPos.y}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={isSelected ? '#ffffff' : '#e2e8f0'}
                    fontSize="13.5"
                    fontWeight="800"
                    className="pointer-events-none font-mono"
                  >
                    {displayLetter}
                  </text>
                </g>
              );
            })}

            {/* Center Hub Readout */}
            <circle
              cx={cx}
              cy={cy}
              r={innerR - 4}
              fill="#020617"
              stroke="#1e293b"
              strokeWidth="2"
            />
            <text
              x={cx}
              y={cy - 7}
              textAnchor="middle"
              dominantBaseline="central"
              fill="#94a3b8"
              fontSize="8.5"
              fontWeight="700"
              className="uppercase tracking-wider"
            >
              NOTE
            </text>
            <text
              x={cx}
              y={cy + 9}
              textAnchor="middle"
              dominantBaseline="central"
              fill="#38bdf8"
              fontSize="16"
              fontWeight="900"
            >
              {selectedLetter ? formatPitchByNotationSystem(selectedLetter, notationSystem) : '—'}
            </text>
          </svg>
        </div>

        {/* WHEEL 2 (RIGHT): Accidental Selector (Natural ♮, Sharp ♯, Flat ♭, Double Sharp 𝄪, Double Flat 𝄫) */}
        <div className="p-2 sm:p-2.5 rounded-xl bg-slate-900/70 border border-slate-800/90 flex flex-col items-center">
          <div className="w-full flex items-center justify-between text-[10px] sm:text-[11px] text-slate-400 mb-1 px-1">
            <span className="font-bold uppercase tracking-wider text-amber-300 truncate">
              2. Accidental
            </span>
            <span className="text-emerald-300 font-bold truncate">
              {selectedAccSpec ? selectedAccSpec.wheelLabel : 'Select'}
            </span>
          </div>

          <svg
            id="trainerNoteAccidentalWheelSvg"
            data-testid="trainer-note-accidental-wheel-svg"
            viewBox="0 0 260 260"
            className="trainer-wheel-svg w-[152px] h-[152px] sm:w-[225px] sm:h-[225px] select-none touch-manipulation"
          >
            {NOTE_ACCIDENTAL_WHEEL_ITEMS.map((accItem, idx) => {
              const centerDeg = idx * accSliceDeg;
              const startAngle = centerDeg - accSliceDeg / 2 + 1.4;
              const endAngle = centerDeg + accSliceDeg / 2 - 1.4;
              const pathD = createWedgePath(cx, cy, innerR, outerR, startAngle, endAngle);
              const labelPos = polarToCartesian(cx, cy, labelR, centerDeg);
              const isSelected = selectedAccidental === accItem.id;

              return (
                <g
                  key={accItem.id}
                  data-testid={`wheel-note-accidental-${accItem.id}`}
                  onClick={() => handleSelectAccidental(accItem.id)}
                  className="cursor-pointer"
                >
                  <path
                    d={pathD}
                    fill={isSelected ? '#d97706' : '#0f172a'}
                    stroke={isSelected ? '#fde68a' : '#334155'}
                    strokeWidth={isSelected ? 2.2 : 1.2}
                    className="transition-colors hover:fill-amber-900/60"
                  />
                  <text
                    x={labelPos.x}
                    y={labelPos.y - 6}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={isSelected ? '#020617' : '#f8fafc'}
                    fontSize="14"
                    fontWeight="900"
                    className="pointer-events-none font-mono"
                  >
                    {accItem.wheelLabel}
                  </text>
                  <text
                    x={labelPos.x}
                    y={labelPos.y + 9}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={isSelected ? '#020617' : '#94a3b8'}
                    fontSize="8.5"
                    fontWeight="700"
                    className="pointer-events-none font-mono"
                  >
                    {accItem.fullName}
                  </text>
                </g>
              );
            })}

            {/* Center Hub Readout */}
            <circle
              cx={cx}
              cy={cy}
              r={innerR - 4}
              fill="#020617"
              stroke="#1e293b"
              strokeWidth="2"
            />
            <text
              x={cx}
              y={cy - 7}
              textAnchor="middle"
              dominantBaseline="central"
              fill="#94a3b8"
              fontSize="8"
              fontWeight="700"
              className="uppercase tracking-wider"
            >
              PITCH
            </text>
            <text
              x={cx}
              y={cy + 9}
              textAnchor="middle"
              dominantBaseline="central"
              fill="#fbbf24"
              fontSize="14.5"
              fontWeight="900"
            >
              {formattedDisplay}
            </text>
          </svg>
        </div>
      </div>
    </div>
  );
};
