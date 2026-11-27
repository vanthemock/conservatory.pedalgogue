import React, { useState, useEffect } from 'react';
import {
  EAR_INTERVALS_24,
  EAR_CHORD_TYPES_36,
  EarGeneratedQuestion,
  formatPrettyNoteSpelling,
  normalizeNoteSpellingToken,
  NotationSystemId,
  formatPitchByNotationSystem
} from '../utils/earTrainingCurriculumEngine';
import {
  resolveAcceptedIntervalIdentities,
  validateTrainerIntervalAnswer
} from '../utils/trainerGripEngine';
import { TrainerIntervalWheelsDeck } from './TrainerIntervalWheelsDeck';
import { TrainerChordWheelsDeck } from './TrainerChordWheelsDeck';
import { TrainerNoteWheelsDeck } from './TrainerNoteWheelsDeck';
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

  const supportsQuickPads =
    question.engine === 'interval_id' || question.engine === 'chord_id';
  const [padOrWheelMode, setPadOrWheelMode] = useState<'pads' | 'wheels'>(() =>
    supportsQuickPads && (question.options?.length ?? 99) <= 12 ? 'pads' : 'wheels'
  );

  useEffect(() => {
    setPadOrWheelMode(
      (question.engine === 'interval_id' || question.engine === 'chord_id') &&
        (question.options?.length ?? 99) <= 12
        ? 'pads'
        : 'wheels'
    );
  }, [question.id, question.engine, question.options?.length]);

  useEffect(() => {
    const count = question.expectedSlots?.length || 1;
    const initial = Array(count).fill('');
    const hasGivenFirstSlot = Boolean(
      question.challengeSpecs?.givenFirstSlot ||
        question.engine === 'melodic_dictation' ||
        question.engine === 'chord_progressions' ||
        question.engine === 'chord_spell' ||
        question.engine === 'scale_spell'
    );
    if (hasGivenFirstSlot && question.expectedSlots && question.expectedSlots.length > 0) {
      initial[0] = question.expectedSlots[0];
    }
    setSlotValues(initial);
    setActiveSlotIdx(hasGivenFirstSlot && count > 1 ? 1 : 0);
  }, [question.id]);

  // Allow clicking frets directly on the Slim Neck to populate Melodic Dictation or Spelling slots
  useEffect(() => {
    if (!externalFretClickedNote || isAnswered || !isSlotEngine) return;
    const pretty = formatPrettyNoteSpelling(externalFretClickedNote.replace(/\d+$/, ''));
    fillCurrentSlotAndAdvance(pretty);
  }, [externalFretClickedNote]);

  // Backspace / Enter hotkeys for active multi-slot dictation & spelling
  useEffect(() => {
    if (!isSlotEngine || isAnswered) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        setSlotValues(prev => {
          const next = [...prev];
          if (next[activeSlotIdx]) {
            next[activeSlotIdx] = '';
          } else if (activeSlotIdx > 0) {
            next[activeSlotIdx - 1] = '';
          }
          return next;
        });
        if (!slotValues[activeSlotIdx] && activeSlotIdx > 0) {
          setActiveSlotIdx(activeSlotIdx - 1);
        }
      } else if (e.key === 'Enter' && slotValues.every(v => v.trim().length > 0)) {
        e.preventDefault();
        const expected = question.expectedSlots || [];
        const filled = slotValues.map(s => s.trim() || '?');
        const allMatch =
          expected.length > 0 &&
          expected.every(
            (exp, idx) =>
              normalizeNoteSpellingToken(filled[idx] || '') === normalizeNoteSpellingToken(exp)
          );
        const formattedUserAnswer =
          question.engine === 'chord_progressions' ? filled.join(' – ') : filled.join(' ');
        onSubmitAnswer(formattedUserAnswer, allMatch);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSlotEngine, isAnswered, activeSlotIdx, slotValues, question.expectedSlots, question.engine, onSubmitAnswer]);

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

  const handleSubmitSlots = (overrideSlots?: string[]) => {
    if (isAnswered) return;
    const expected = question.expectedSlots || [];
    const sourceSlots = overrideSlots || slotValues;
    const filled = sourceSlots.map(s => s.trim() || '?');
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
      soundEngine.playNote(new Note(m), { delay: i * 0.24, duration: 0.7 });
    });
    const offset = userMidis.length * 0.24 + 0.55;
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

  const rootPcForNotation = question.anchorMidi % 12;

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
                  className={`flex min-w-[76px] flex-col items-center rounded-lg border px-2.5 py-1.5 text-center transition-all cursor-pointer ${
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
                        : formatPitchByNotationSystem(val, notationSystem, rootPcForNotation)
                      : '?'}
                  </span>
                  {isSlotWrong && (
                    <span className="mt-0.5 font-mono text-[11px] font-black text-emerald-400">
                      → {question.engine === 'chord_progressions' ? exp : formatPitchByNotationSystem(exp, notationSystem, rootPcForNotation)}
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
                  className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-slate-300 hover:border-slate-500 cursor-pointer"
                >
                  ⌫ Undo
                </button>
                <button
                  type="button"
                  onClick={() => handleSubmitSlots()}
                  className="rounded-lg border border-emerald-500/60 bg-emerald-500/20 px-3.5 py-1.5 text-xs font-black uppercase tracking-wider text-emerald-200 hover:bg-emerald-500/30 cursor-pointer"
                >
                  ✓ Submit Answer
                </button>
              </>
            ) : (
              question.engine !== 'chord_progressions' && (
                <button
                  type="button"
                  onClick={handleHearYoursVsTarget}
                  className="rounded-lg border border-cyan-500/50 bg-cyan-500/15 px-3 py-1.5 text-xs font-bold text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                >
                  Hear Yours vs. Target
                </button>
              )
            )}
          </div>
        </div>

        {/* Chord Progressions Roman Numeral Pad */}
        {question.engine === 'chord_progressions' ? (
          <div className="flex flex-wrap gap-2 pt-1">
            {question.options.map((roman, rIdx) => (
              <button
                key={roman}
                type="button"
                disabled={isAnswered}
                onClick={() => fillCurrentSlotAndAdvance(roman)}
                className="min-w-[74px] flex-1 rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-2.5 font-mono text-sm font-black text-slate-100 transition hover:border-amber-400/60 hover:bg-slate-800 disabled:opacity-50 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <span className="text-[10px] text-slate-500">{rIdx + 1}</span>
                <span>{roman}</span>
              </button>
            ))}
          </div>
        ) : (
          /* Two-Wheel Note Name (C..B) + Accidental (♮, ♯, ♭, 𝄪, ♭♭) Selector Deck */
          <TrainerNoteWheelsDeck
            isAnswered={isAnswered}
            isCorrect={
              isAnswered
                ? expected.every(
                    (exp, idx) =>
                      normalizeNoteSpellingToken(slotValues[idx] || '') ===
                      normalizeNoteSpellingToken(exp)
                  )
                : undefined
            }
            correctAnswerSymbol={expected.join(' ')}
            notationSystem={notationSystem}
            requireExactSpelling={
              question.engine === 'interval_spell' ||
              question.engine === 'chord_spell' ||
              question.engine === 'scale_spell'
            }
            activeSlotLabel={
              slotCount > 1
                ? `Slot ${activeSlotIdx + 1}/${slotCount} (${labels[activeSlotIdx] || activeSlotIdx + 1})`
                : labels[0] || 'Target Note'
            }
            submitButtonLabel={
              slotCount === 1
                ? undefined
                : activeSlotIdx < slotCount - 1
                ? `Set Slot ${activeSlotIdx + 1} & Next ➔`
                : '✓ Submit All Slots'
            }
            onSelectChange={prettySymbol => {
              if (isAnswered) return;
              setSlotValues(prev => {
                const next = [...prev];
                next[activeSlotIdx] = formatPrettyNoteSpelling(prettySymbol);
                return next;
              });
            }}
            onSubmitNoteAnswer={submittedSymbol => {
              if (isAnswered) return;
              const pretty = formatPrettyNoteSpelling(submittedSymbol);
              const nextSlots = [...slotValues];
              nextSlots[activeSlotIdx] = pretty;
              setSlotValues(nextSlots);

              if (slotCount === 1 || activeSlotIdx >= slotCount - 1) {
                handleSubmitSlots(nextSlots);
              } else {
                setActiveSlotIdx(activeSlotIdx + 1);
              }
            }}
          />
        )}
      </div>
    );
  }

  // 1. Interval ID Engine -> Quick-Tap Ergonomic Pads (for <=12 options) OR 2-Wheel Interval Selector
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
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-lg luthier-well p-0.5 text-[11px] font-mono">
            <button
              type="button"
              data-testid="ear-interval-input-pads"
              onClick={() => setPadOrWheelMode('pads')}
              className={`px-2.5 py-1 rounded-md font-bold cursor-pointer transition-colors ${
                padOrWheelMode === 'pads'
                  ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Quick Pads (1-Tap)
            </button>
            <button
              type="button"
              data-testid="ear-interval-input-wheels"
              onClick={() => setPadOrWheelMode('wheels')}
              className={`px-2.5 py-1 rounded-md font-bold cursor-pointer transition-colors ${
                padOrWheelMode === 'wheels'
                  ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Theory Wheels
            </button>
          </div>
          <span className="font-mono text-[10px] text-slate-400">
            Shortcuts: 1–9 Quick Pick · R Replay · B Break
          </span>
        </div>

        {padOrWheelMode === 'pads' ? (
          <div
            data-testid="ear-quick-pads-grid"
            className="grid gap-2 rounded-xl border border-slate-800 bg-slate-950/90 p-3 shadow-inner"
            style={{
              gridTemplateColumns:
                question.options.length <= 4
                  ? 'repeat(auto-fit, minmax(140px, 1fr))'
                  : 'repeat(auto-fit, minmax(112px, 1fr))'
            }}
          >
            {question.options.map((opt, idx) => {
              const intDef = EAR_INTERVALS_24.find(i => i.short === opt || i.id === opt);
              const isCorrect = isAnswered && opt === question.correctAnswer;
              const isWrong = isAnswered && selectedAnswer === opt && opt !== question.correctAnswer;

              return (
                <button
                  key={opt}
                  type="button"
                  data-testid={`ear-opt-${idx}`}
                  disabled={isAnswered}
                  onClick={() => onSubmitAnswer(opt, opt === question.correctAnswer)}
                  className={`flex flex-col justify-between gap-1 rounded-xl border px-3 py-2.5 text-left font-mono transition-all cursor-pointer ${
                    isCorrect
                      ? 'border-emerald-400 bg-emerald-950/75 text-emerald-100 ring-2 ring-emerald-400/50'
                      : isWrong
                      ? 'border-rose-500 bg-rose-950/75 text-rose-100'
                      : 'border-slate-700/90 bg-slate-900/90 text-slate-100 hover:border-amber-400/70 hover:bg-slate-800 disabled:opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 w-full">
                    <span className="text-sm font-black text-amber-300">{opt}</span>
                    <span className="text-[10px] font-bold text-slate-500">
                      {idx < 9 ? `[${idx + 1}]` : ''}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1 w-full text-[10px] text-slate-300">
                    <span className="truncate">{intDef?.name || opt}</span>
                    {intDef && <span className="shrink-0 text-slate-400">{intDef.semitones}st</span>}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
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
        )}
      </div>
    );
  }

  // 2. Chord ID Engine -> Quick-Tap Quality Pads (Root Already Locked) OR 2-Wheel Chord Selector
  if (question.engine === 'chord_id') {
    const rootClean = question.rootSpelling || 'C';
    const prettyRoot = formatPrettyNoteSpelling(rootClean);
    const rootPc = Note.pitchClassFromName(rootClean);
    const customQualities = question.options.map(opt => ({
      id: opt,
      wheelLabel: formatChordOptionLabel(opt),
      displaySuffix: opt
    }));

    return (
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex rounded-lg luthier-well p-0.5 text-[11px] font-mono">
            <button
              type="button"
              data-testid="ear-chord-input-pads"
              onClick={() => setPadOrWheelMode('pads')}
              className={`px-2.5 py-1 rounded-md font-bold cursor-pointer transition-colors ${
                padOrWheelMode === 'pads'
                  ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Quick Quality Pads (1-Tap)
            </button>
            <button
              type="button"
              data-testid="ear-chord-input-wheels"
              onClick={() => setPadOrWheelMode('wheels')}
              className={`px-2.5 py-1 rounded-md font-bold cursor-pointer transition-colors ${
                padOrWheelMode === 'wheels'
                  ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Theory Wheels
            </button>
          </div>
          <button
            type="button"
            onClick={onToggleAltChordSymbols}
            className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 font-mono text-[11px] font-bold text-slate-300 hover:border-slate-500 cursor-pointer"
          >
            Symbols: {useAltChordSymbols ? 'Δ7 / ø7' : 'Maj7 / m7♭5'}
          </button>
        </div>

        {padOrWheelMode === 'pads' ? (
          <div
            data-testid="ear-quick-chord-pads-grid"
            className="grid gap-2 rounded-xl border border-slate-800 bg-slate-950/90 p-3 shadow-inner"
            style={{
              gridTemplateColumns:
                question.options.length <= 4
                  ? 'repeat(auto-fit, minmax(145px, 1fr))'
                  : 'repeat(auto-fit, minmax(118px, 1fr))'
            }}
          >
            {question.options.map((opt, idx) => {
              const chordDef = EAR_CHORD_TYPES_36.find(c => c.short === opt || c.id === opt);
              const isCorrect = isAnswered && opt === question.correctAnswer;
              const isWrong = isAnswered && selectedAnswer === opt && opt !== question.correctAnswer;

              return (
                <button
                  key={opt}
                  type="button"
                  data-testid={`ear-opt-${idx}`}
                  disabled={isAnswered}
                  onClick={() => onSubmitAnswer(opt, opt === question.correctAnswer)}
                  className={`flex flex-col justify-between gap-1 rounded-xl border px-3 py-2.5 text-left font-mono transition-all cursor-pointer ${
                    isCorrect
                      ? 'border-emerald-400 bg-emerald-950/75 text-emerald-100 ring-2 ring-emerald-400/50'
                      : isWrong
                      ? 'border-rose-500 bg-rose-950/75 text-rose-100'
                      : 'border-slate-700/90 bg-slate-900/90 text-slate-100 hover:border-amber-400/70 hover:bg-slate-800 disabled:opacity-60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5 w-full">
                    <span className="text-sm font-black text-amber-300">
                      {prettyRoot} {formatChordOptionLabel(opt)}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500">
                      {idx < 9 ? `[${idx + 1}]` : ''}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-1 w-full text-[10px] text-slate-300">
                    <span className="truncate">{chordDef?.name || opt}</span>
                    {chordDef && (
                      <span className="shrink-0 text-slate-400">{chordDef.degreeSlots.join(' ')}</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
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
        )}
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
              ? 'repeat(auto-fit, minmax(135px, 1fr))'
              : 'repeat(auto-fit, minmax(105px, 1fr))'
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
              className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-3 font-mono text-xs font-black transition-all cursor-pointer ${
                isCorrect
                  ? 'border-emerald-500 bg-emerald-950/70 text-emerald-200 ring-1 ring-emerald-400/50'
                  : isWrong
                  ? 'border-red-500 bg-red-950/70 text-red-200'
                  : 'border-slate-700/90 bg-slate-900/90 text-slate-100 hover:border-amber-400/60 hover:bg-slate-800'
              }`}
            >
              <span className="text-[10px] font-bold text-slate-500">
                {idx < 9 ? `[${idx + 1}]` : idx + 1}
              </span>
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
