import React, { useState, useEffect } from 'react';
import {
  EAR_INTERVALS_24,
  EarGeneratedQuestion,
  formatPrettyNoteSpelling,
  normalizeNoteSpellingToken,
  NotationSystemId,
  formatPitchByNotationSystem
} from '../utils/earTrainingCurriculumEngine';
import {
  CIRCLE_OF_FIFTHS_ROOTS,
  resolveAcceptedIntervalIdentities,
  validateTrainerIntervalAnswer
} from '../utils/trainerGripEngine';
import { TrainerIntervalWheelsDeck } from './TrainerIntervalWheelsDeck';
import { TrainerChordWheelsDeck } from './TrainerChordWheelsDeck';
import { Note } from '../utils/musicTheory';
import { soundEngine } from '../services/soundEngine';

interface TrainerEarArenaDeckProps {
  question: EarGeneratedQuestion;
  isAnswered: boolean;
  selectedAnswer: string | null;
  onSubmitAnswer: (answer: string, isCorrectOverride?: boolean) => void;
  onInspectStepSlot?: (slotIdx: number) => void;
  notationSystem: NotationSystemId;
  useAltChordSymbols: boolean;
  onToggleAltChordSymbols: () => void;
  externalFretClickedNote?: string | null;
}

const ACCIDENTAL_RING: Array<{ id: string; label: string; suffix: string }> = [
  { id: 'bb', label: '♭♭', suffix: 'bb' },
  { id: 'b', label: '♭', suffix: 'b' },
  { id: 'nat', label: '♮', suffix: '' },
  { id: '#', label: '♯', suffix: '#' },
  { id: '##', label: '♯♯', suffix: '##' }
];

const NATURAL_NOTE_WHEEL = ['C', 'G', 'D', 'A', 'E', 'B', 'F'];

function polarToCartesian(cx: number, cy: number, r: number, angleDegFromTop: number) {
  const rad = ((angleDegFromTop - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad)
  };
}

function describeAnnularSector(
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  startAngleDeg: number,
  endAngleDeg: number
): string {
  const p1 = polarToCartesian(cx, cy, rOuter, endAngleDeg);
  const p2 = polarToCartesian(cx, cy, rOuter, startAngleDeg);
  const p3 = polarToCartesian(cx, cy, rInner, startAngleDeg);
  const p4 = polarToCartesian(cx, cy, rInner, endAngleDeg);
  const largeArc = endAngleDeg - startAngleDeg <= 180 ? '0' : '1';

  return [
    `M ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
    `A ${rOuter} ${rOuter} 0 ${largeArc} 0 ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`,
    `L ${p3.x.toFixed(2)} ${p3.y.toFixed(2)}`,
    `A ${rInner} ${rInner} 0 ${largeArc} 1 ${p4.x.toFixed(2)} ${p4.y.toFixed(2)}`,
    'Z'
  ].join(' ');
}

export const TrainerEarArenaDeck: React.FC<TrainerEarArenaDeckProps> = ({
  question,
  isAnswered,
  selectedAnswer,
  onSubmitAnswer,
  onInspectStepSlot,
  notationSystem,
  useAltChordSymbols,
  onToggleAltChordSymbols,
  externalFretClickedNote
}) => {
  const isSlotEngine =
    question.engine === 'interval_spell' ||
    question.engine === 'chord_spell' ||
    question.engine === 'scale_spell' ||
    question.engine === 'melodic_dictation' ||
    question.engine === 'chord_progressions';

  const slotCount = question.expectedSlots?.length || 1;
  const [slotValues, setSlotValues] = useState<string[]>(Array(slotCount).fill(''));
  const [activeSlotIdx, setActiveSlotIdx] = useState<number>(0);
  const [selectedLetter, setSelectedLetter] = useState<string>('C');
  const [selectedAccidental, setSelectedAccidental] = useState<string>('');
  const [textInput, setTextInput] = useState<string>('');
  const [showChordWheel, setShowChordWheel] = useState<boolean>(false);

  useEffect(() => {
    const count = question.expectedSlots?.length || 1;
    const initial = Array(count).fill('');
    if (
      (question.engine === 'melodic_dictation' || question.engine === 'chord_progressions') &&
      question.expectedSlots &&
      question.expectedSlots.length > 0
    ) {
      initial[0] = question.expectedSlots[0];
    }
    setSlotValues(initial);
    setActiveSlotIdx(
      (question.engine === 'melodic_dictation' || question.engine === 'chord_progressions') &&
        count > 1
        ? 1
        : 0
    );
    setSelectedLetter('C');
    setSelectedAccidental('');
    setTextInput('');
  }, [question.id]);

  // Allow clicking frets directly on the Slim Neck to populate Melodic Dictation or Spelling slots
  useEffect(() => {
    if (!externalFretClickedNote || isAnswered || !isSlotEngine) return;
    const pretty = formatPrettyNoteSpelling(externalFretClickedNote.replace(/\d+$/, ''));
    fillCurrentSlotAndAdvance(pretty);
  }, [externalFretClickedNote]);

  const fillCurrentSlotAndAdvance = (val: string) => {
    if (isAnswered) return;
    const pretty =
      question.engine === 'chord_progressions' ? val.trim() : formatPrettyNoteSpelling(val);
    setSlotValues(prev => {
      const next = [...prev];
      next[activeSlotIdx] = pretty;
      return next;
    });
    if (activeSlotIdx < slotCount - 1) {
      setActiveSlotIdx(activeSlotIdx + 1);
    }
  };

  const handleApplyWheelNote = (letter: string, accSuffix: string) => {
    if (isAnswered) return;
    setSelectedLetter(letter);
    setSelectedAccidental(accSuffix);
    const combined = formatPrettyNoteSpelling(`${letter}${accSuffix}`);
    fillCurrentSlotAndAdvance(combined);
  };

  const handleSubmitSlots = () => {
    if (isAnswered) return;
    const expected = question.expectedSlots || [];
    const filled = slotValues.map(s => s.trim() || '?');
    const allMatch =
      expected.length > 0 &&
      expected.every(
        (exp, idx) =>
          normalizeNoteSpellingToken(filled[idx] || '') === normalizeNoteSpellingToken(exp)
      );
    const formattedUserAnswer =
      question.engine === 'chord_progressions'
        ? filled.join(' – ')
        : filled.join(' ');
    onSubmitAnswer(formattedUserAnswer, allMatch);
  };

  const handleHearYoursVsTarget = () => {
    const expected = question.expectedSlots || [];
    const userMidis: number[] = [];
    slotValues.forEach((sv, idx) => {
      const cleaned = normalizeNoteSpellingToken(sv);
      if (cleaned && cleaned !== '?') {
        try {
          const n = new Note(`${cleaned.replace('bb', 'b').replace('##', '#')}4`);
          if (n.num) userMidis.push(n.num);
        } catch (e) {}
      } else if (expected[idx]) {
        try {
          const n = new Note(`${normalizeNoteSpellingToken(expected[idx])}4`);
          if (n.num) userMidis.push(n.num);
        } catch (e) {}
      }
    });

    // Play user's spelled notes first, then pause 450ms and play target notes
    userMidis.forEach((m, i) => {
      soundEngine.playNote(new Note(m), { delay: i * 0.22, duration: 0.7 });
    });
    const offset = userMidis.length * 0.22 + 0.55;
    question.playbackEvents.forEach(ev => {
      soundEngine.playNote(new Note(ev.midi), {
        delay: offset + ev.delaySec,
        duration: ev.durationSec
      });
    });
  };

  const formatChordOptionLabel = (opt: string) => {
    if (!useAltChordSymbols) return opt;
    return opt
      .replace(/m7♭5/g, 'ø7')
      .replace(/m7b5/g, 'ø7')
      .replace(/Maj7/g, 'Δ7')
      .replace(/Maj9/g, 'Δ9')
      .replace(/Maj13/g, 'Δ13')
      .replace(/dim7/g, '°7');
  };

  if (isSlotEngine) {
    const expected = question.expectedSlots || [];
    const labels = question.slotLabels || expected.map((_, i) => `${i + 1}`);

    return (
      <div className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 shadow-inner">
        {/* Sequential Slot Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {labels.map((lbl, idx) => {
              const val = slotValues[idx] || '';
              const exp = expected[idx] || '';
              const isSlotCorrect =
                isAnswered &&
                normalizeNoteSpellingToken(val) === normalizeNoteSpellingToken(exp);
              const isSlotWrong = isAnswered && !isSlotCorrect;
              const isCurrent = !isAnswered && activeSlotIdx === idx;

              return (
                <button
                  key={`slot-${idx}`}
                  type="button"
                  onClick={() => {
                    if (isAnswered) {
                      onInspectStepSlot?.(idx);
                      const ev = question.playbackEvents[idx];
                      if (ev) {
                        soundEngine.playNote(new Note(ev.midi), { duration: 0.85 });
                      }
                    } else {
                      setActiveSlotIdx(idx);
                    }
                  }}
                  className={`flex min-w-[74px] flex-col items-center rounded-lg border px-2.5 py-1.5 text-center transition-all ${
                    isSlotCorrect
                      ? 'border-emerald-500 bg-emerald-950/60 text-emerald-200'
                      : isSlotWrong
                      ? 'border-red-500 bg-red-950/70 text-red-200'
                      : isCurrent
                      ? 'border-amber-400 bg-amber-500/15 text-amber-200 ring-1 ring-amber-400/50'
                      : 'border-slate-700 bg-slate-900/90 text-slate-200 hover:border-slate-500'
                  }`}
                >
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {lbl}
                  </span>
                  <span
                    className={`mt-0.5 font-mono text-sm font-black ${
                      isSlotWrong ? 'text-[#ef4444] line-through' : ''
                    }`}
                  >
                    {val
                      ? question.engine === 'chord_progressions'
                        ? val
                        : formatPitchByNotationSystem(val, notationSystem)
                      : '?'}
                  </span>
                  {isSlotWrong && (
                    <span className="mt-0.5 font-mono text-[11px] font-black text-emerald-400">
                      → {exp}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {!isAnswered ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setSlotValues(prev => {
                      const next = [...prev];
                      next[activeSlotIdx] = '';
                      return next;
                    });
                    if (activeSlotIdx > 0) setActiveSlotIdx(activeSlotIdx - 1);
                  }}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-slate-300 hover:border-slate-500"
                >
                  ⌫ Undo
                </button>
                <button
                  type="button"
                  onClick={handleSubmitSlots}
                  className="rounded-lg border border-emerald-500/60 bg-emerald-500/20 px-3.5 py-1.5 text-xs font-black uppercase tracking-wider text-emerald-200 hover:bg-emerald-500/30"
                >
                  ✓ Submit Answer
                </button>
              </>
            ) : (
              (question.engine === 'chord_spell' ||
                question.engine === 'scale_spell' ||
                question.engine === 'interval_spell') && (
                <button
                  type="button"
                  onClick={handleHearYoursVsTarget}
                  className="rounded-lg border border-cyan-500/50 bg-cyan-500/15 px-3 py-1.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25"
                >
                  🔊 Hear Yours vs. Target
                </button>
              )
            )}
          </div>
        </div>

        {/* Chord Progressions Roman Numeral Pad */}
        {question.engine === 'chord_progressions' ? (
          <div className="flex flex-wrap gap-2 pt-1">
            {question.options.map(roman => (
              <button
                key={roman}
                type="button"
                disabled={isAnswered}
                onClick={() => fillCurrentSlotAndAdvance(roman)}
                className="min-w-[68px] flex-1 rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-2.5 font-mono text-sm font-black text-slate-100 transition hover:border-amber-400/60 hover:bg-slate-800 disabled:opacity-50"
              >
                {roman}
              </button>
            ))}
          </div>
        ) : (
          /* Circle-of-Fifths Note Wheel + Accidental Ring (♭♭, ♭, ♮, ♯, ♯♯) + Keyboard Input */
          <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-12">
            {/* SVG Circle of Fifths + Accidental Ring */}
            <div className="flex flex-col items-center justify-center md:col-span-5">
              <svg viewBox="0 0 220 220" className="h-44 w-44 select-none">
                {CIRCLE_OF_FIFTHS_ROOTS.map((item, idx) => {
                  const step = 30;
                  const startDeg = idx * step - step / 2;
                  const endDeg = idx * step + step / 2;
                  const pathD = describeAnnularSector(110, 110, 42, 98, startDeg, endDeg);
                  const labelPos = polarToCartesian(110, 110, 72, idx * step);
                  const isSel =
                    normalizeNoteSpellingToken(slotValues[activeSlotIdx] || '') ===
                    normalizeNoteSpellingToken(item.root);

                  return (
                    <g
                      key={item.root}
                      onClick={() => {
                        if (!isAnswered) fillCurrentSlotAndAdvance(item.root);
                      }}
                      className={isAnswered ? 'cursor-default' : 'cursor-pointer'}
                    >
                      <path
                        d={pathD}
                        fill={isSel ? '#f59e0b' : '#0f172a'}
                        stroke="#334155"
                        strokeWidth={1.2}
                      />
                      <text
                        x={labelPos.x}
                        y={labelPos.y}
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill={isSel ? '#020617' : '#e2e8f0'}
                        className="font-mono text-[11px] font-black"
                      >
                        {formatPitchByNotationSystem(item.displayLabel, notationSystem)}
                      </text>
                    </g>
                  );
                })}
                <circle cx={110} cy={110} r={38} fill="#020617" stroke="#334155" strokeWidth={1.2} />
                <text
                  x={110}
                  y={110}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="#fbbf24"
                  className="font-mono text-xs font-black"
                >
                  {slotValues[activeSlotIdx] || 'Note'}
                </text>
              </svg>
            </div>

            {/* Natural Letter + Accidental Ring (♭♭, ♭, ♮, ♯, ♯♯) + Direct Keyboard Box */}
            <div className="flex flex-col gap-2.5 md:col-span-7">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  1. Letter:
                </span>
                {NATURAL_NOTE_WHEEL.map(letter => (
                  <button
                    key={letter}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => handleApplyWheelNote(letter, selectedAccidental)}
                    className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs font-black transition ${
                      selectedLetter === letter
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    {formatPitchByNotationSystem(letter, notationSystem)}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  2. Accidental Ring:
                </span>
                {ACCIDENTAL_RING.map(acc => (
                  <button
                    key={acc.id}
                    type="button"
                    disabled={isAnswered}
                    onClick={() => handleApplyWheelNote(selectedLetter, acc.suffix)}
                    className={`rounded-lg border px-2.5 py-1.5 font-mono text-xs font-black transition ${
                      selectedAccidental === acc.suffix
                        ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                        : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-slate-500'
                    }`}
                  >
                    {acc.label}
                  </button>
                ))}
              </div>

              <form
                onSubmit={e => {
                  e.preventDefault();
                  if (!textInput.trim()) {
                    handleSubmitSlots();
                    return;
                  }
                  const tokens = textInput
                    .trim()
                    .split(/[\s,]+/)
                    .filter(Boolean);
                  if (tokens.length > 1) {
                    const next = [...slotValues];
                    tokens.forEach((tok, idx) => {
                      if (idx < slotCount) {
                        next[idx] = formatPrettyNoteSpelling(tok);
                      }
                    });
                    setSlotValues(next);
                    setTextInput('');
                  } else {
                    fillCurrentSlotAndAdvance(tokens[0]);
                    setTextInput('');
                  }
                }}
                className="flex flex-wrap items-center gap-2"
              >
                <input
                  type="text"
                  value={textInput}
                  disabled={isAnswered}
                  onChange={e => setTextInput(e.target.value)}
                  placeholder="Type note(s) e.g. C, Eb, Ebb, F## & press Enter..."
                  className="min-w-[210px] flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-mono text-xs text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isAnswered}
                  className="rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-amber-400/50"
                >
                  Apply ↵
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 1. Interval ID Engine -> 2-Wheel Interval Selector (Type + Quality Wheels)
  if (question.engine === 'interval_id') {
    const matchedDef =
      EAR_INTERVALS_24.find(
        i => i.short === question.correctAnswer || i.id === question.correctAnswer
      ) || EAR_INTERVALS_24[4];
    const acceptedIdentities = resolveAcceptedIntervalIdentities(matchedDef.semitones);
    const primaryDisplay = acceptedIdentities[0]?.displayName || question.correctAnswer;
    const hasCompoundInPool = question.options.some(opt =>
      ['m9', 'M9', 'm10', 'M10', 'P11', '♯11', 'P12', 'm13', 'M13', 'm14', 'M14', 'P15'].includes(opt)
    );

    return (
      <TrainerIntervalWheelsDeck
        difficulty={hasCompoundInPool || matchedDef.semitones > 12 ? 3 : 2}
        isAnswered={isAnswered}
        isCorrect={isAnswered ? selectedAnswer === question.correctAnswer : undefined}
        correctAnswerSymbol={primaryDisplay}
        acceptedIdentities={acceptedIdentities}
        onAuditionDyad={() => {
          soundEngine.init();
          soundEngine.stopAllVoices();
          question.playbackEvents.forEach(ev => {
            soundEngine.playNote(new Note(ev.midi), {
              startNote: ev.startMidi ? new Note(ev.startMidi) : undefined,
              delay: ev.delaySec,
              duration: ev.durationSec
            });
          });
        }}
        onSubmitIntervalAnswer={rawSubmission => {
          const validation = validateTrainerIntervalAnswer(rawSubmission, acceptedIdentities);
          onSubmitAnswer(
            validation.isCorrect ? question.correctAnswer : rawSubmission,
            validation.isCorrect
          );
        }}
      />
    );
  }

  // 2. Chord ID Engine -> 2-Wheel Chord Selector (Root Circle of 5ths + Chord Quality Ring)
  if (question.engine === 'chord_id') {
    const rootClean = question.rootSpelling || 'C';
    const rootPc = Note.pitchClassFromName(rootClean);
    const customQualities = question.options.map(opt => ({
      id: opt,
      wheelLabel: formatChordOptionLabel(opt),
      displaySuffix: opt
    }));

    return (
      <div className="space-y-2">
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={onToggleAltChordSymbols}
            className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-[11px] font-bold text-slate-300 hover:border-slate-500 cursor-pointer"
          >
            Symbols: {useAltChordSymbols ? 'Δ7 / ø7' : 'Maj7 / m7♭5'}
          </button>
        </div>
        <TrainerChordWheelsDeck
          difficulty={customQualities.length > 10 ? 3 : customQualities.length > 5 ? 2 : 1}
          bassRootNote={rootClean}
          isAnswered={isAnswered}
          isCorrect={isAnswered ? selectedAnswer === question.correctAnswer : undefined}
          correctAnswerSymbol={`${rootClean} ${question.correctAnswer}`}
          customQualities={customQualities}
          onStrumGrip={() => {
            soundEngine.init();
            soundEngine.stopAllVoices();
            question.playbackEvents.forEach(ev => {
              soundEngine.playNote(new Note(ev.midi), {
                delay: ev.delaySec,
                duration: ev.durationSec
              });
            });
          }}
          onSubmitChordAnswer={(submittedSymbol, selectedQualityId, selectedRoot) => {
            const subRootPc = selectedRoot ? Note.pitchClassFromName(selectedRoot) : rootPc;
            const rootMatches = subRootPc === rootPc;
            const qualNorm = (selectedQualityId || '').trim().toLowerCase();
            const targetNorm = question.correctAnswer.trim().toLowerCase();
            const qualMatches =
              qualNorm === targetNorm ||
              submittedSymbol.trim().toLowerCase() === `${rootClean} ${question.correctAnswer}`.toLowerCase() ||
              submittedSymbol.trim().toLowerCase() === `${rootClean}${question.correctAnswer}`.toLowerCase();
            const isCorrect = rootMatches && qualMatches;
            onSubmitAnswer(
              isCorrect ? question.correctAnswer : submittedSymbol,
              isCorrect
            );
          }}
        />
      </div>
    );
  }

  // Non-slot engines: Interval Compare, Chord Inversion, Scale ID, Functional Harmony
  const opts = question.options;

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-slate-800 bg-slate-950/90 p-3.5 shadow-inner">
      <div
        className="grid gap-2"
        style={{
          gridTemplateColumns:
            opts.length <= 4
              ? 'repeat(auto-fit, minmax(120px, 1fr))'
              : 'repeat(auto-fit, minmax(96px, 1fr))'
        }}
      >
        {opts.map((opt, idx) => {
          const isCorrect = isAnswered && opt === question.correctAnswer;
          const isWrong = isAnswered && selectedAnswer === opt && opt !== question.correctAnswer;

          return (
            <button
              key={opt}
              type="button"
              data-testid={`ear-opt-${idx}`}
              disabled={isAnswered}
              onClick={() => onSubmitAnswer(opt)}
              className={`flex items-center justify-between gap-1.5 rounded-lg border px-3 py-2.5 font-mono text-xs font-black transition-all ${
                isCorrect
                  ? 'border-emerald-500 bg-emerald-950/70 text-emerald-200 ring-1 ring-emerald-400/50'
                  : isWrong
                  ? 'border-red-500 bg-red-950/70 text-red-200'
                  : 'border-slate-700/90 bg-slate-900/90 text-slate-100 hover:border-amber-400/60 hover:bg-slate-800'
              }`}
            >
              <span className="text-[10px] font-bold text-slate-500">{idx + 1}</span>
              <span className="truncate">{formatChordOptionLabel(opt)}</span>
              <span className="w-3 text-right text-[10px]">
                {isCorrect ? '✓' : isWrong ? '✗' : ''}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
