import React from 'react';
import {
  BarSlantState,
  FluencyTimerSettingV2,
  MechanicalSolutionState,
  ProceduralQuizQuestion,
  QuizCategoryV2,
  QuizMasteryNodeV2,
  QuizRunModeV2,
  RootMotionCycle
} from '../../types/quizEngineV2';
import { NeckType } from '../../types/pedalSteel';
import {
  CHROMATIC_FLAT,
  CHROMATIC_SHARP,
  Note,
  PedalSteelGuitar
} from '../../utils/musicTheory';
import {
  calculateProportionalFretWidths,
  checkQuizAnswerMatchV2,
  DOUBLE_DOT_FRETS_V2,
  evaluateMechanicalSolutionState,
  FRET_MARKER_POSITIONS_V2,
  generateProceduralQuizBatch,
  generateProceduralQuizQuestion,
  getNextRootInCycle,
  loadQuizMasteryLedger,
  QUIZ_CATEGORIES_V2_META,
  recordQuizAttemptInLedger,
  SHARP_TO_FLAT_MAP,
  spliceMissedQuestionForRetry
} from '../../utils/ProceduralQuizEngine';
import {
  convertStaffPayloadToTabSteps,
  playKeyCenterCadencePrimer,
  playMidiPlaybackPayload
} from '../../utils/StaffAndMidiBridge';
import { convertTabStepsToEngravedBeats } from '../../utils/notationEngravingEngine';
import { StandardStaffEngraver } from '../StandardStaffEngraver';
import { soundEngine } from '../../services/soundEngine';
import {
  Volume2,
  HelpCircle,
  RotateCcw,
  Check,
  X,
  Infinity as InfinityIcon,
  Sliders,
  Play,
  ArrowRight
} from 'lucide-react';

interface QuizWorkstationViewProps {
  currentNeck: NeckType;
  psg: PedalSteelGuitar;
  onOpenCopedentStudio?: () => void;
  initialFocusedCategory?: QuizCategoryV2 | null;
}

const CHROMATIC_BUTTONS_V2 = [
  { answer: 'C', label: 'C' },
  { answer: 'C#', label: 'C#/Db' },
  { answer: 'D', label: 'D' },
  { answer: 'D#', label: 'D#/Eb' },
  { answer: 'E', label: 'E' },
  { answer: 'F', label: 'F' },
  { answer: 'F#', label: 'F#/Gb' },
  { answer: 'G', label: 'G' },
  { answer: 'G#', label: 'G#/Ab' },
  { answer: 'A', label: 'A' },
  { answer: 'A#', label: 'A#/Bb' },
  { answer: 'B', label: 'B' }
];

const TONE_BADGE_COLORS: Record<string, string> = {
  R: 'bg-red-600 text-white',
  m3: 'bg-orange-600 text-white',
  M3: 'bg-yellow-300 text-slate-900',
  P4: 'bg-lime-500 text-slate-900',
  d5: 'bg-green-600 text-white',
  P5: 'bg-teal-500 text-white',
  A5: 'bg-cyan-500 text-white',
  m6: 'bg-cyan-500 text-white',
  M6: 'bg-sky-500 text-white',
  d7: 'bg-blue-600 text-white',
  m7: 'bg-indigo-600 text-white',
  M7: 'bg-violet-600 text-white',
  b9: 'bg-fuchsia-700 text-white',
  m2: 'bg-fuchsia-700 text-white',
  M9: 'bg-fuchsia-500 text-white',
  M2: 'bg-fuchsia-500 text-white',
  s9: 'bg-pink-500 text-white',
  P11: 'bg-rose-600 text-white',
  s11: 'bg-rose-500 text-white',
  M13: 'bg-orange-500 text-white'
};

export const QuizWorkstationView: React.FC<QuizWorkstationViewProps> = ({
  currentNeck,
  psg,
  onOpenCopedentStudio,
  initialFocusedCategory
}) => {
  // Setup Configuration State (ported & expanded from quizv4.html)
  const [runMode, setRunMode] = React.useState<QuizRunModeV2>('mixed');
  const [difficultyTier, setDifficultyTier] = React.useState<1 | 2 | 3 | 4>(1);
  const [fretRange, setFretRange] = React.useState<12 | 24>(12);
  const [selectedCategories, setSelectedCategories] = React.useState<QuizCategoryV2[]>(
    QUIZ_CATEGORIES_V2_META.map(c => c.id)
  );

  React.useEffect(() => {
    if (initialFocusedCategory) {
      setRunMode('practice');
      setSelectedCategories([initialFocusedCategory]);
      setInProgress(false);
      setShowResults(false);
    }
  }, [initialFocusedCategory]);
  const [rootMotionCycle, setRootMotionCycle] = React.useState<RootMotionCycle>('cycle_of_5ths');
  const [startingKey, setStartingKey] = React.useState<string>('C');
  const [fluencyMode, setFluencyMode] = React.useState<FluencyTimerSettingV2>('off');
  const [numQuestions, setNumQuestions] = React.useState<number>(10);
  const [playCadencePrimer, setPlayCadencePrimer] = React.useState<boolean>(false);
  const [autoPlayAudio, setAutoPlayAudio] = React.useState<boolean>(true);
  const [autoAdvanceOnAnswer, setAutoAdvanceOnAnswer] = React.useState<boolean>(false);
  const [setupError, setSetupError] = React.useState<string | null>(null);
  const [showHelpModal, setShowHelpModal] = React.useState<boolean>(false);

  // Active Quiz Session State
  const [inProgress, setInProgress] = React.useState<boolean>(false);
  const [showResults, setShowResults] = React.useState<boolean>(false);
  const [isReviewingMissed, setIsReviewingMissed] = React.useState<boolean>(false);
  const [questions, setQuestions] = React.useState<ProceduralQuizQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = React.useState<number>(0);
  const [score, setScore] = React.useState<number>(0);
  const [attemptedCount, setAttemptedCount] = React.useState<number>(0);
  const [streak, setStreak] = React.useState<number>(0);
  const [bestStreak, setBestStreak] = React.useState<number>(0);
  const [missedQuestions, setMissedQuestions] = React.useState<ProceduralQuizQuestion[]>([]);
  const [sessionStartMs, setSessionStartMs] = React.useState<number>(Date.now());
  const [questionShownAtMs, setQuestionShownAtMs] = React.useState<number>(Date.now());

  // Per-Question Answer & Feedback State
  const [answeredState, setAnsweredState] = React.useState<{
    answered: boolean;
    isCorrect: boolean;
    isTimeout: boolean;
    selectedAnswer: string | null;
    clickedCellId?: string | null;
    splicedRetryAhead?: boolean;
  } | null>(null);

  // Virtual Steel Console State (for mechanical state solutions & auditioning)
  const [consoleFret, setConsoleFret] = React.useState<number>(0);
  const [consoleSlant, setConsoleSlant] = React.useState<BarSlantState>('straight');
  const [consoleActuators, setConsoleActuators] = React.useState<string[]>([]);
  const [showVirtualConsole, setShowVirtualConsole] = React.useState<boolean>(false);

  // Persistent Mastery Ledger
  const [masteryLedger, setMasteryLedger] = React.useState<Record<string, QuizMasteryNodeV2>>(() =>
    loadQuizMasteryLedger()
  );

  // Fluency Timer Ref
  const timerIdRef = React.useRef<number | null>(null);
  const autoAdvanceTimerRef = React.useRef<number | null>(null);
  const stepCounterRef = React.useRef<number>(0);

  const timerDurationMs =
    fluencyMode === 'easy'
      ? 15000
      : fluencyMode === 'medium'
      ? 10000
      : fluencyMode === 'hard'
      ? 7000
      : 0;

  const isTimed = fluencyMode !== 'off';
  const currentQuestion = questions[currentQuestionIndex] || null;

  const clearTimers = React.useCallback(() => {
    if (timerIdRef.current !== null) {
      window.clearTimeout(timerIdRef.current);
      timerIdRef.current = null;
    }
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = null;
    }
  }, []);

  React.useEffect(() => {
    return () => {
      clearTimers();
      soundEngine.stopAllVoices();
    };
  }, [clearTimers]);

  // Reset session if neck changes while not in progress
  React.useEffect(() => {
    if (inProgress) {
      clearTimers();
      soundEngine.stopAllVoices();
      setInProgress(false);
      setShowResults(false);
    }
  }, [currentNeck]);

  // Trigger question audio & fluency timer when currentQuestionIndex changes
  React.useEffect(() => {
    if (!inProgress || !currentQuestion) return;
    clearTimers();
    setAnsweredState(null);
    setQuestionShownAtMs(Date.now());
    setConsoleFret(currentQuestion.targetFret ?? 0);
    setConsoleSlant('straight');
    setConsoleActuators([]);

    if (autoPlayAudio && currentQuestion.midiPayload) {
      const t = window.setTimeout(() => {
        playMidiPlaybackPayload(
          currentQuestion.midiPayload,
          currentQuestion.keyCenter,
          playCadencePrimer
        );
      }, 90);
      return () => window.clearTimeout(t);
    }
  }, [inProgress, currentQuestionIndex, currentQuestion?.id]);

  React.useEffect(() => {
    if (!inProgress || !currentQuestion || !isTimed || answeredState?.answered) return;
    timerIdRef.current = window.setTimeout(() => {
      handleEvaluateSubmission(null, true);
    }, timerDurationMs);
    return () => {
      if (timerIdRef.current !== null) {
        window.clearTimeout(timerIdRef.current);
        timerIdRef.current = null;
      }
    };
  }, [inProgress, currentQuestionIndex, currentQuestion?.id, isTimed, timerDurationMs, answeredState?.answered]);

  const toggleCategorySelection = (catId: QuizCategoryV2) => {
    setSelectedCategories(prev =>
      prev.includes(catId) ? prev.filter(c => c !== catId) : [...prev, catId]
    );
  };

  const handleStartQuiz = () => {
    setSetupError(null);
    if (
      (runMode === 'practice' || runMode === 'infinite_woodshed') &&
      selectedCategories.length === 0
    ) {
      setSetupError('Please select at least one category.');
      return;
    }

    const clampedCount =
      runMode === 'infinite_woodshed'
        ? 15
        : Math.max(1, Math.min(50, Number(numQuestions) || 10));
    if (runMode !== 'infinite_woodshed') {
      setNumQuestions(clampedCount);
    }

    stepCounterRef.current = 0;
    const initialBatch = generateProceduralQuizBatch({
      count: clampedCount,
      psg,
      neckId: currentNeck,
      runMode,
      difficultyTier,
      fretRange,
      categories: selectedCategories,
      rootMotionCycle,
      startingKey,
      playCadencePrimer,
      startStepIndex: 0
    });

    if (!initialBatch || initialBatch.length === 0) {
      setSetupError('Could not generate questions for the current settings.');
      return;
    }

    stepCounterRef.current = initialBatch.length;
    setQuestions(initialBatch);
    setCurrentQuestionIndex(0);
    setScore(0);
    setAttemptedCount(0);
    setStreak(0);
    setBestStreak(0);
    setMissedQuestions([]);
    setIsReviewingMissed(false);
    setShowResults(false);
    setAnsweredState(null);
    setSessionStartMs(Date.now());
    setInProgress(true);
  };

  const handleStartMissedReview = () => {
    if (missedQuestions.length === 0) return;
    const reviewQueue = missedQuestions.map(q => ({ ...q, isRetry: false }));
    setQuestions(reviewQueue);
    setMissedQuestions([]);
    setCurrentQuestionIndex(0);
    setScore(0);
    setAttemptedCount(0);
    setStreak(0);
    setIsReviewingMissed(true);
    setShowResults(false);
    setAnsweredState(null);
    setSessionStartMs(Date.now());
    setInProgress(true);
  };

  const advanceToNextQuestion = React.useCallback(() => {
    clearTimers();
    soundEngine.stopAllVoices();

    setQuestions(prevQueue => {
      const nextIdx = currentQuestionIndex + 1;
      // In Infinite Woodshed mode, synthesize additional procedural questions ahead of the cursor
      if (runMode === 'infinite_woodshed' && !isReviewingMissed && nextIdx >= prevQueue.length - 3) {
        const more = generateProceduralQuizBatch({
          count: 8,
          psg,
          neckId: currentNeck,
          runMode,
          difficultyTier,
          fretRange,
          categories: selectedCategories,
          rootMotionCycle,
          startingKey,
          playCadencePrimer,
          startStepIndex: stepCounterRef.current
        });
        stepCounterRef.current += more.length;
        return [...prevQueue, ...more];
      }
      return prevQueue;
    });

    const nextIdx = currentQuestionIndex + 1;
    if (runMode !== 'infinite_woodshed' && nextIdx >= questions.length) {
      setInProgress(false);
      setShowResults(true);
      return;
    }
    setCurrentQuestionIndex(nextIdx);
  }, [
    clearTimers,
    currentQuestionIndex,
    runMode,
    isReviewingMissed,
    psg,
    currentNeck,
    difficultyTier,
    fretRange,
    selectedCategories,
    rootMotionCycle,
    startingKey,
    playCadencePrimer,
    questions.length
  ]);

  const handleEvaluateSubmission = (
    selectedAnswer: string | null,
    isTimeout = false,
    clickedCellId?: string | null,
    overrideCorrect?: boolean
  ) => {
    if (!inProgress || !currentQuestion || answeredState?.answered) return;
    clearTimers();

    const isCorrect =
      overrideCorrect !== undefined
        ? overrideCorrect
        : isTimeout
        ? false
        : checkQuizAnswerMatchV2(selectedAnswer, currentQuestion);

    const responseMs = Math.max(200, Date.now() - questionShownAtMs);
    const updatedLedger = recordQuizAttemptInLedger({
      category: currentQuestion.category,
      neckId: currentNeck,
      keyCenter: currentQuestion.keyCenter,
      fret: currentQuestion.targetFret ?? 0,
      isCorrect,
      responseMs,
      isTimedFluency: isTimed
    });
    setMasteryLedger(updatedLedger);

    setAttemptedCount(prev => prev + 1);
    if (isCorrect) {
      if (!currentQuestion.isRetry) {
        setScore(prev => prev + 1);
      }
      setStreak(prev => {
        const next = prev + 1;
        setBestStreak(bs => Math.max(bs, next));
        return next;
      });
    } else {
      setStreak(0);
    }

    let splicedRetryAhead = false;
    if (!isCorrect && !currentQuestion.isRetry && !isReviewingMissed) {
      splicedRetryAhead = true;
      setMissedQuestions(prev => [...prev, { ...currentQuestion, isRetry: false }]);
      setQuestions(prevQueue =>
        spliceMissedQuestionForRetry(prevQueue, currentQuestionIndex, currentQuestion)
      );
    }

    setAnsweredState({
      answered: true,
      isCorrect,
      isTimeout,
      selectedAnswer,
      clickedCellId: clickedCellId || null,
      splicedRetryAhead
    });

    // Sound confirmatory note/chord on reveal
    if (currentQuestion.midiPayload) {
      playMidiPlaybackPayload(currentQuestion.midiPayload, currentQuestion.keyCenter, false);
    }

    if (autoAdvanceOnAnswer) {
      autoAdvanceTimerRef.current = window.setTimeout(
        () => {
          advanceToNextQuestion();
        },
        isTimeout ? 2000 : 1600
      );
    }
  };

  const handleVisualFretboardCellClick = (strIdx: number, fret: number) => {
    if (!inProgress || !currentQuestion || answeredState?.answered) return;
    if (currentQuestion.inputType !== 'fretboard_cell_click') return;

    const tempPsg = psg.getCopy();
    if (currentQuestion.mechComboDisplay) {
      const mechs = currentQuestion.mechComboDisplay.split('+');
      const act: Record<string, boolean> = {};
      mechs.forEach(m => {
        if (tempPsg.pedals[m]) act[m] = true;
      });
      tempPsg.applyActuatedState(act);
    } else {
      tempPsg.resetStrings();
    }

    const clickedData = tempPsg.getNoteAt(strIdx, fret);
    const clickedNoteName = clickedData.note ? clickedData.note.getName() : null;
    const isCorrect =
      strIdx === currentQuestion.targetStrIdx &&
      clickedNoteName === currentQuestion.targetNoteName;

    const cellId = `s${strIdx}-f${fret}`;
    handleEvaluateSubmission(
      `${clickedNoteName || '?'} (S${psg.stringNames[strIdx]} F${fret})`,
      false,
      cellId,
      isCorrect
    );
  };

  const handleVirtualConsoleSubmit = () => {
    if (!inProgress || !currentQuestion || answeredState?.answered) return;
    const userState: MechanicalSolutionState = {
      neckId: currentNeck,
      fret: consoleFret,
      barSlant: consoleSlant,
      actuators: consoleActuators,
      stringIndices:
        currentQuestion.targetStrIdx !== undefined ? [currentQuestion.targetStrIdx] : [0]
    };
    const isMatch = evaluateMechanicalSolutionState(userState, currentQuestion);
    const summaryLabel = `Fret ${consoleFret} • ${consoleSlant} • ${
      consoleActuators.length > 0 ? consoleActuators.join('+') : 'Pedals Up'
    }`;
    handleEvaluateSubmission(summaryLabel, false, null, isMatch);
  };

  const handleAuditionConsoleVoicing = () => {
    soundEngine.init();
    const tempPsg = psg.getCopy();
    const actMap: Record<string, boolean> = {};
    consoleActuators.forEach(a => {
      if (tempPsg.pedals[a]) actMap[a] = true;
    });
    tempPsg.applyActuatedState(actMap);

    const targetStrings =
      currentQuestion?.targetStrIdx !== undefined
        ? [currentQuestion.targetStrIdx]
        : [2, 3, 4];
    targetStrings.forEach((sIdx, idx) => {
      const note = tempPsg.getNoteAt(sIdx, consoleFret).note;
      if (note) {
        soundEngine.playNote(note, { delay: idx * 0.06, duration: 0.65 });
      }
    });
  };

  // Compute proportional fret widths for visual neck questions
  const effectiveMaxFret = React.useMemo(() => {
    if (
      currentQuestion?.targetFret !== undefined &&
      currentQuestion.targetFret > 12
    ) {
      return 24;
    }
    if (runMode === 'practice' || runMode === 'infinite_woodshed') {
      return fretRange === 24 ? 24 : 12;
    }
    return difficultyTier >= 3 ? 24 : 12;
  }, [currentQuestion?.targetFret, runMode, fretRange, difficultyTier]);

  const proportionalFretWidths = React.useMemo(
    () => calculateProportionalFretWidths(effectiveMaxFret),
    [effectiveMaxFret]
  );

  // Engraved staff beats for the current question
  const engravedStaffData = React.useMemo(() => {
    if (!currentQuestion?.staffPayload) return null;
    const steps = convertStaffPayloadToTabSteps(currentQuestion.staffPayload);
    if (steps.length === 0) return null;
    const { beats } = convertTabStepsToEngravedBeats(
      steps,
      psg.notes.length
    );
    return {
      beats,
      clef: currentQuestion.staffPayload.clef,
      keySignature:
        currentQuestion.staffPayload.keySignature || currentQuestion.keyCenter || 'C',
      revealOnAnswerOnly: Boolean(currentQuestion.staffPayload.revealOnAnswerOnly)
    };
  }, [currentQuestion, psg]);

  const elapsedMinutes = Math.max(0.15, (Date.now() - sessionStartMs) / 60000);
  const liveQpm = Math.round((score / elapsedMinutes) * 10) / 10;
  const accuracyPct =
    attemptedCount > 0 ? Math.round((score / attemptedCount) * 100) : 100;

  const ledgerEntries = Object.values(masteryLedger).filter(
    n => n.neckId === currentNeck
  );
  const masteredCount = ledgerEntries.filter(n => n.masteredPhaseOut).length;

  return (
    <div className="space-y-4" data-testid="quiz-workstation-v2">
      {/* Top Bar: Neck Title + Help & Copedent Settings */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-950 border border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400/50 text-[10px] font-mono font-extrabold text-sky-300 uppercase">
              Pedal Steel Quiz Engine v2.0
            </span>
            <span className="text-xs font-mono text-amber-400 font-bold">
              {currentNeck.toUpperCase()} Neck Active
            </span>
          </div>
          <h3 className="text-base font-console font-extrabold text-white mt-0.5">
            Pedal Steel Applied Studies — Infinite Procedural &amp; Multi-Modal Quiz
          </h3>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs">
          <button
            type="button"
            onClick={() => setShowHelpModal(true)}
            data-testid="quiz-v2-help-btn"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold cursor-pointer"
            title="Show Help & Pedagogical Guide"
          >
            <HelpCircle className="w-3.5 h-3.5 text-sky-400" />
            <span>Help Guide</span>
          </button>
          {onOpenCopedentStudio && (
            <button
              type="button"
              onClick={onOpenCopedentStudio}
              data-testid="quiz-v2-settings-btn"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 font-semibold cursor-pointer"
              title="Configure custom tunings, mechanisms, and intonation splits"
            >
              <Sliders className="w-3.5 h-3.5" />
              <span>Copedent Settings</span>
            </button>
          )}
        </div>
      </div>

      {/* =================================================================== */}
      {/* SCREEN 1: QUIZ SETUP & PROCEDURAL GENERATOR CONFIGURATION           */}
      {/* =================================================================== */}
      {!inProgress && !showResults && (
        <div
          id="quiz-setup-wrapper"
          data-testid="quiz-v2-setup-wrapper"
          className="bg-slate-900/95 border border-slate-800 p-5 rounded-xl shadow-lg space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <h4 className="text-lg font-console font-bold text-white">
              {currentNeck.toUpperCase()} Applied Studies Quiz Setup
            </h4>
            <div className="flex items-center gap-3 text-xs font-mono text-slate-400">
              <span>
                Tracked Nodes: <strong className="text-sky-300">{ledgerEntries.length}</strong>
              </span>
              <span>·</span>
              <span>
                Mastered (≥92%): <strong className="text-emerald-400">{masteredCount}</strong>
              </span>
            </div>
          </div>

          {/* Primary Setup Controls Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono text-xs">
            {/* Run Mode */}
            <div>
              <label
                htmlFor="quizModeSelect"
                className="block text-slate-300 font-bold mb-1.5"
              >
                Session Mode
              </label>
              <select
                id="quizModeSelect"
                data-testid="quiz-v2-mode-select"
                value={runMode}
                onChange={e => setRunMode(e.target.value as QuizRunModeV2)}
                className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-semibold"
              >
                <option value="mixed">Mixed Bag (Tiered Levels 1–4)</option>
                <option value="practice">Practice Mode (Select Categories)</option>
                <option value="infinite_woodshed">
                  Endless / Infinite Woodshed Mode (∞ Stream)
                </option>
              </select>
            </div>

            {/* Difficulty (Mixed Bag) or Fret Range (Practice / Infinite) */}
            {runMode === 'mixed' ? (
              <div>
                <label
                  htmlFor="quizDifficultySelect"
                  className="block text-slate-300 font-bold mb-1.5"
                >
                  Difficulty Tier (Mixed Bag)
                </label>
                <select
                  id="quizDifficultySelect"
                  data-testid="quiz-v2-difficulty-select"
                  value={difficultyTier}
                  onChange={e =>
                    setDifficultyTier(Number(e.target.value) as 1 | 2 | 3 | 4)
                  }
                  className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-semibold"
                >
                  <option value={1}>Level 1: Basic (Frets 0–12, Pedals Up)</option>
                  <option value={2}>
                    Level 2: Intermediate (Frets 0–12, Single Mechs &amp; Fret-0 Math)
                  </option>
                  <option value={3}>
                    Level 3: Advanced (Frets 0–24, Pivots, Slants &amp; Sight Routes)
                  </option>
                  <option value={4}>
                    Level 4: Expert (Frets 0–24, All 12 Categories, Grips &amp; Combos)
                  </option>
                </select>
              </div>
            ) : (
              <div>
                <label
                  htmlFor="quizFretRangeSelect"
                  className="block text-slate-300 font-bold mb-1.5"
                >
                  Fret Range
                </label>
                <select
                  id="quizFretRangeSelect"
                  data-testid="quiz-v2-fret-range-select"
                  value={fretRange}
                  onChange={e => setFretRange(Number(e.target.value) as 12 | 24)}
                  className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-semibold"
                >
                  <option value={12}>0 – 12 Frets (First Octave)</option>
                  <option value={24}>0 – 24 Frets (Full Neck)</option>
                </select>
              </div>
            )}

            {/* Vector A: Root-Motion Cycle */}
            <div>
              <label
                htmlFor="rootMotionCycleSelect"
                className="block text-slate-300 font-bold mb-1.5"
              >
                Root-Motion Cycle (Vector A)
              </label>
              <div className="flex gap-1.5">
                <select
                  id="rootMotionCycleSelect"
                  data-testid="quiz-v2-root-cycle-select"
                  value={rootMotionCycle}
                  onChange={e => setRootMotionCycle(e.target.value as RootMotionCycle)}
                  className="flex-1 p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-sky-300 font-semibold"
                >
                  <option value="cycle_of_5ths">Cycle of 5ths (C → F → Bb...)</option>
                  <option value="chromatic">Chromatic (Half-Steps)</option>
                  <option value="whole_step">Whole-Step Hexatonic Tracks</option>
                  <option value="minor_3rds">Minor 3rds (Diminished Axes)</option>
                  <option value="random">Random / Adaptive Key Selection</option>
                </select>
                <select
                  aria-label="Starting Key Center"
                  value={startingKey}
                  onChange={e => setStartingKey(e.target.value)}
                  className="w-20 p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-amber-300 font-bold"
                >
                  {CHROMATIC_SHARP.map(k => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Practice / Infinite Category Selector Fieldset */}
          {(runMode === 'practice' || runMode === 'infinite_woodshed') && (
            <fieldset className="space-y-3 pt-2 border-t border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <legend className="text-xs font-mono font-bold uppercase text-sky-400">
                  Active Question Categories ({selectedCategories.length} of 12 Selected)
                </legend>
                <div className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedCategories(QUIZ_CATEGORIES_V2_META.map(c => c.id))
                    }
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 font-semibold cursor-pointer"
                  >
                    All 12
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedCategories(
                        QUIZ_CATEGORIES_V2_META.filter(
                          c => c.group === 'legacy_upgraded'
                        ).map(c => c.id)
                      )
                    }
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-emerald-300 font-semibold cursor-pointer"
                  >
                    Upgraded Legacy (6)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedCategories(
                        QUIZ_CATEGORIES_V2_META.filter(
                          c => c.group === 'suite_procedural'
                        ).map(c => c.id)
                      )
                    }
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold cursor-pointer"
                  >
                    New Procedural (6)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedCategories([])}
                    className="px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-800 text-slate-400 cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {QUIZ_CATEGORIES_V2_META.map(cat => {
                  const checked = selectedCategories.includes(cat.id);
                  const isNew = cat.group === 'suite_procedural';
                  return (
                    <label
                      key={cat.id}
                      data-testid={`quiz-v2-cat-${cat.id}`}
                      className={`p-2.5 rounded-lg border text-xs cursor-pointer transition-colors flex items-start gap-2.5 ${
                        checked
                          ? isNew
                            ? 'bg-amber-950/25 border-amber-500/60 text-white'
                            : 'bg-sky-950/30 border-sky-500/60 text-white'
                          : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:border-slate-700'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleCategorySelection(cat.id)}
                        className="mt-0.5 h-4 w-4 rounded text-sky-500"
                      />
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-white">{cat.title}</span>
                          <span
                            className={`text-[9.5px] font-mono px-1.5 py-0.2 rounded ${
                              isNew
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-sky-500/20 text-sky-300'
                            }`}
                          >
                            {cat.shortBadge}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-snug">
                          {cat.description}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          {/* Secondary Row: Fluency Timer, Question Count & Multi-Modal Audio Toggles */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-800 font-mono text-xs">
            <div>
              <label
                htmlFor="fluencyModeSelect"
                className="block text-slate-300 font-bold mb-1.5"
              >
                Fluency Mode (Per-Question Timer)
              </label>
              <select
                id="fluencyModeSelect"
                data-testid="quiz-v2-fluency-select"
                value={fluencyMode}
                onChange={e => setFluencyMode(e.target.value as FluencyTimerSettingV2)}
                className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-semibold"
              >
                <option value="off">Off (Untimed Study)</option>
                <option value="easy">Easy (15s per prompt)</option>
                <option value="medium">Medium (10s per prompt)</option>
                <option value="hard">Hard (7s per prompt)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="quiz-num-questions"
                className="block text-slate-300 font-bold mb-1.5"
              >
                Number of Questions
              </label>
              {runMode === 'infinite_woodshed' ? (
                <div className="p-2.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 font-bold flex items-center gap-2">
                  <InfinityIcon className="w-4 h-4" />
                  <span>Endless Stream (∞ Questions)</span>
                </div>
              ) : (
                <input
                  type="number"
                  id="quiz-num-questions"
                  data-testid="quiz-v2-num-questions-input"
                  value={numQuestions}
                  min={1}
                  max={50}
                  onChange={e =>
                    setNumQuestions(Math.max(1, Math.min(50, Number(e.target.value) || 10)))
                  }
                  className="w-full p-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white font-bold"
                />
              )}
            </div>

            <div className="flex flex-col justify-end gap-2">
              <label className="inline-flex items-center gap-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoPlayAudio}
                  onChange={e => setAutoPlayAudio(e.target.checked)}
                  className="rounded text-sky-500"
                />
                <span>Auto-Play MIDI Prompt Audio</span>
              </label>
              <label className="inline-flex items-center gap-2 text-amber-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={playCadencePrimer}
                  onChange={e => setPlayCadencePrimer(e.target.checked)}
                  className="rounded text-amber-500"
                />
                <span>Play I–IV–V–I Key Cadence Primer</span>
              </label>
            </div>
          </div>

          {setupError && (
            <p className="text-rose-400 text-xs font-mono text-center">{setupError}</p>
          )}

          <div className="pt-2">
            <button
              type="button"
              id="quiz-start-btn"
              data-testid="quiz-v2-start-btn"
              onClick={handleStartQuiz}
              className="w-full py-3 px-6 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-console font-extrabold text-sm tracking-wide transition-colors cursor-pointer shadow-lg"
            >
              {runMode === 'infinite_woodshed'
                ? `Start Endless Woodshed Stream (${currentNeck.toUpperCase()} Neck)`
                : `Start ${currentNeck.toUpperCase()} Applied Studies Quiz (${numQuestions} Questions)`}
            </button>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* SCREEN 2: ACTIVE MULTI-MODAL QUIZ COCKPIT                           */}
      {/* =================================================================== */}
      {inProgress && currentQuestion && (
        <div
          id="quiz-interface-wrapper"
          data-testid="quiz-v2-active-cockpit"
          className="bg-slate-900/95 border border-slate-800 p-4 sm:p-5 rounded-xl shadow-xl space-y-4"
        >
          {/* Cockpit Header */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-1 rounded-md bg-sky-500/20 border border-sky-400/40 font-mono text-xs font-extrabold text-sky-300">
                {currentNeck.toUpperCase()} Quiz
                {isReviewingMissed ? ' (Missed Review)' : ''}
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-800 font-mono text-xs text-amber-300 font-bold">
                Key: {currentQuestion.keyCenter}
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-800 font-mono text-[11px] text-slate-300">
                {
                  QUIZ_CATEGORIES_V2_META.find(c => c.id === currentQuestion.category)
                    ?.title
                }
              </span>
              {currentQuestion.isRetry && (
                <span className="px-2 py-0.5 rounded bg-rose-500/25 border border-rose-400/50 font-mono text-[10px] font-bold text-rose-300">
                  Spaced Retry (+4 Queue)
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 flex-wrap font-mono text-xs">
              <span
                id="quiz-question-count"
                data-testid="quiz-v2-question-count"
                className="text-slate-300 font-bold"
              >
                Question: {currentQuestionIndex + 1} /{' '}
                {runMode === 'infinite_woodshed' && !isReviewingMissed
                  ? '∞'
                  : questions.length}
              </span>
              <span
                id="quiz-score"
                data-testid="quiz-v2-score"
                className="text-sky-400 font-extrabold"
              >
                Score: {score} ({accuracyPct}%)
              </span>
              <span className="text-amber-400 font-bold">Streak: {streak}</span>
              <span className="text-emerald-400 font-bold hidden sm:inline">
                {liveQpm} QPM
              </span>
              <button
                type="button"
                id="quiz-quit-btn"
                data-testid="quiz-v2-quit-btn"
                onClick={() => {
                  clearTimers();
                  soundEngine.stopAllVoices();
                  setInProgress(false);
                  setShowResults(attemptedCount > 0);
                }}
                className="px-3 py-1 rounded-md bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
              >
                {runMode === 'infinite_woodshed' ? 'Finish & Summary' : 'Quit'}
              </button>
            </div>
          </div>

          {/* Fluency Countdown Timer Bar */}
          {isTimed && (
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                key={`${currentQuestion.id}:${currentQuestionIndex}`}
                className="h-full bg-sky-500 origin-left transition-transform"
                style={{
                  animation: answeredState?.answered
                    ? 'none'
                    : `quizTimerShrink ${timerDurationMs / 1000}s linear forwards`
                }}
              />
            </div>
          )}

          {/* Engaged Mechanisms Indicator */}
          {currentQuestion.mechComboDisplay && (
            <div
              id="quizMechIndicator"
              data-testid="quiz-v2-mech-indicator"
              className="py-1.5 px-3 rounded-lg bg-slate-950 border border-sky-500/40 text-center font-mono text-xs font-bold text-sky-300"
            >
              Mechanisms Engaged: {currentQuestion.mechComboDisplay}
            </div>
          )}

          {/* Question Prompt & Sub-Prompt */}
          <div className="space-y-1">
            <p
              id="quiz-question-text"
              data-testid="quiz-v2-question-text"
              className="text-base sm:text-lg font-bold text-white leading-snug"
            >
              {currentQuestion.questionText}
            </p>
            {currentQuestion.subPromptText && (
              <p className="text-xs font-mono text-slate-400">
                {currentQuestion.subPromptText}
              </p>
            )}
          </div>

          {/* Multi-Modal Engraved Staff + Audio Bar */}
          {engravedStaffData && (
            <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                <span className="font-bold text-slate-300">
                  Engraved Staff &amp; MIDI Audio Reference (Key: {engravedStaffData.keySignature})
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    data-testid="quiz-v2-play-prompt-audio-btn"
                    onClick={() =>
                      playMidiPlaybackPayload(
                        currentQuestion.midiPayload,
                        currentQuestion.keyCenter,
                        false
                      )
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-600 hover:bg-sky-500 text-white font-bold cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    <span>Play Prompt Audio</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => playKeyCenterCadencePrimer(currentQuestion.keyCenter)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 font-semibold cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                    <span>I–IV–V–I ({currentQuestion.keyCenter})</span>
                  </button>
                </div>
              </div>

              {engravedStaffData.revealOnAnswerOnly && !answeredState?.answered ? (
                <div
                  data-testid="quiz-v2-book-closed-banner"
                  className="py-5 px-4 rounded-lg bg-slate-900/90 border border-dashed border-amber-500/40 text-center font-mono text-xs text-amber-300"
                >
                  Book-Closed Aural Prompt — Engraved staff notation will reveal automatically as soon as you answer.
                </div>
              ) : (
                <StandardStaffEngraver
                  beats={engravedStaffData.beats}
                  psg={psg}
                  clefMode={engravedStaffData.clef}
                  keySignatureRoot={engravedStaffData.keySignature}
                  timeSig="4/4"
                  activeBeatIdx={0}
                  compact={true}
                />
              )}
            </div>
          )}

          {/* Dynamic Grip Diagram (ported & upgraded from quizv4.html createGripDiagram) */}
          {currentQuestion.visualType === 'dynamic-grip-visual' &&
            currentQuestion.fretboardHighlight?.gripStrings && (
              <div
                id="quiz-grip-diagram-wrapper"
                data-testid="quiz-v2-grip-diagram"
                className="flex justify-center py-2"
              >
                <div className="flex flex-col gap-1 bg-slate-950 border border-slate-800 p-3 rounded-xl shadow-inner min-w-[210px]">
                  <div className="text-[10px] font-mono font-bold text-slate-400 text-center mb-1 uppercase">
                    Fret {currentQuestion.targetFret ?? 0} Grip Stack (
                    {currentQuestion.mechComboDisplay || 'Open'})
                  </div>
                  {currentQuestion.fretboardHighlight.gripStrings.map((tone, sIdx) => {
                    const isTarget = sIdx === currentQuestion.targetStrIdx;
                    const toneStr = tone ? String(tone) : '';
                    const badgeClass = isTarget
                      ? 'bg-amber-400 text-slate-950 ring-2 ring-amber-200'
                      : toneStr
                      ? TONE_BADGE_COLORS[toneStr] || 'bg-sky-600 text-white'
                      : 'bg-slate-900 text-slate-600 font-normal';

                    return (
                      <div
                        key={sIdx}
                        className="flex items-center justify-between gap-3 text-xs font-mono"
                      >
                        <span className="w-8 text-right text-slate-400 font-semibold">
                          S{psg.stringNames[sIdx]}
                        </span>
                        <div
                          className={`w-16 h-6 flex items-center justify-center rounded font-extrabold ${badgeClass}`}
                        >
                          {isTarget && !answeredState?.answered
                            ? '?'
                            : toneStr || '—'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

          {/* Proportional 12/24-Fret Visual Neck Diagram (ported from quizv4.html createQuizFretboard) */}
          {(currentQuestion.visualType === 'note-identification' ||
            currentQuestion.visualType === 'note-location' ||
            currentQuestion.visualType === 'function-id') && (
            <div
              id="quiz-visual-wrapper"
              data-testid="quiz-v2-fretboard-diagram"
              className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950 p-2"
            >
              <table
                className="border-collapse border border-slate-700 table-fixed w-full"
                style={{ minWidth: `${effectiveMaxFret * 2.5 + 5.5}rem` }}
              >
                <thead>
                  <tr>
                    <th className="p-1 text-center font-mono text-xs font-bold text-sky-300 border border-slate-700 sticky left-0 bg-slate-900 z-10 w-10">
                      Str
                    </th>
                    <th className="p-1 text-center font-mono text-xs text-slate-300 border border-slate-700 w-12">
                      0
                    </th>
                    {Array.from({ length: effectiveMaxFret }, (_, idx) => {
                      const f = idx + 1;
                      const widthPct = proportionalFretWidths[idx] || 4;
                      const isMarker = FRET_MARKER_POSITIONS_V2.includes(f);
                      const isDouble = DOUBLE_DOT_FRETS_V2.includes(f);
                      return (
                        <th
                          key={f}
                          style={{ width: `${widthPct}%` }}
                          className="p-1 text-center font-mono text-xs text-slate-300 border border-slate-700 relative"
                        >
                          <span>{f}</span>
                          {isMarker && (
                            <span
                              aria-hidden="true"
                              className="block text-[9px] text-rose-400 leading-none"
                            >
                              {isDouble ? '••' : '•'}
                            </span>
                          )}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody>
                  {psg.stringNames.map((strName, sIdx) => {
                    const tempPsg = psg.getCopy();
                    if (currentQuestion.mechComboDisplay) {
                      const mechs = currentQuestion.mechComboDisplay.split('+');
                      const act: Record<string, boolean> = {};
                      mechs.forEach(m => {
                        if (tempPsg.pedals[m]) act[m] = true;
                      });
                      tempPsg.applyActuatedState(act);
                    } else {
                      tempPsg.resetStrings();
                    }

                    return (
                      <tr key={sIdx}>
                        <td className="p-1 text-center font-mono font-bold text-xs text-sky-300 border border-slate-700 sticky left-0 bg-slate-900 z-10">
                          {strName}
                        </td>
                        {Array.from({ length: effectiveMaxFret + 1 }, (_, f) => {
                          const cellId = `s${sIdx}-f${f}`;
                          const noteData = tempPsg.getNoteAt(sIdx, f);
                          const noteName = noteData.note ? noteData.note.getName() : null;
                          const isHighlightedTarget =
                            (currentQuestion.visualType === 'note-identification' ||
                              currentQuestion.visualType === 'function-id') &&
                            sIdx === currentQuestion.targetStrIdx &&
                            f === currentQuestion.targetFret;
                          const isRootHighlight =
                            currentQuestion.visualType === 'function-id' &&
                            !isHighlightedTarget &&
                            noteName === currentQuestion.rootNoteName;
                          const isLocationClickable =
                            currentQuestion.visualType === 'note-location' &&
                            !answeredState?.answered;

                          const wasClicked = answeredState?.clickedCellId === cellId;
                          const isRevealedLocationMatch =
                            currentQuestion.visualType === 'note-location' &&
                            answeredState?.answered &&
                            sIdx === currentQuestion.targetStrIdx &&
                            noteName === currentQuestion.targetNoteName;

                          let cellBg = 'bg-slate-950 text-slate-300';
                          if (isHighlightedTarget) {
                            cellBg = 'bg-amber-400 text-slate-950 font-extrabold';
                          } else if (isRevealedLocationMatch) {
                            cellBg = 'bg-emerald-600 text-white font-extrabold';
                          } else if (wasClicked && !answeredState?.isCorrect) {
                            cellBg = 'bg-rose-600 text-white font-extrabold';
                          } else if (isRootHighlight) {
                            cellBg = 'bg-slate-900 text-rose-300 ring-1 ring-inset ring-rose-500 font-bold';
                          } else if (isLocationClickable) {
                            cellBg = 'bg-slate-950 hover:bg-slate-800 cursor-pointer';
                          }

                          return (
                            <td
                              key={f}
                              data-testid={`quiz-v2-cell-s${sIdx}-f${f}`}
                              onClick={
                                isLocationClickable
                                  ? () => handleVisualFretboardCellClick(sIdx, f)
                                  : undefined
                              }
                              className={`h-7 px-1 border border-slate-800 text-center font-mono text-xs transition-colors ${
                                f === 0 ? 'border-l-2 border-l-slate-400' : ''
                              } ${cellBg}`}
                            >
                              {isHighlightedTarget
                                ? answeredState?.answered
                                  ? noteName
                                  : '?'
                                : isRevealedLocationMatch
                                ? noteName
                                : isRootHighlight
                                ? noteName
                                : ''}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Answer Input Area: 12-Note Chromatic Pad OR Multiple Choice Cards */}
          {currentQuestion.inputType === 'chromatic_12' && (
            <div
              id="quiz-chromatic-container"
              data-testid="quiz-v2-chromatic-board"
              className="grid grid-cols-4 sm:grid-cols-6 gap-2 pt-1 font-mono text-xs sm:text-sm"
            >
              {CHROMATIC_BUTTONS_V2.map(btn => {
                const expected =
                  typeof currentQuestion.expectedAnswer === 'string'
                    ? currentQuestion.expectedAnswer
                    : '';
                const isCorrectBtn =
                  btn.answer === expected ||
                  SHARP_TO_FLAT_MAP[btn.answer] === expected;
                const isSelectedBtn = answeredState?.selectedAnswer === btn.answer;

                let btnStyle =
                  'bg-slate-800 hover:bg-slate-700 border-slate-700 text-white';
                if (answeredState?.answered) {
                  if (isCorrectBtn) {
                    btnStyle = 'bg-emerald-600 border-emerald-300 text-white';
                  } else if (isSelectedBtn && !answeredState.isCorrect) {
                    btnStyle = 'bg-rose-600 border-rose-400 text-white';
                  } else {
                    btnStyle = 'bg-slate-900 border-slate-800 text-slate-500 opacity-60';
                  }
                }

                return (
                  <button
                    key={btn.answer}
                    type="button"
                    disabled={Boolean(answeredState?.answered)}
                    data-testid={`quiz-v2-chromatic-btn-${btn.answer}`}
                    onClick={() => handleEvaluateSubmission(btn.answer, false)}
                    className={`p-2.5 sm:p-3 rounded-lg border font-extrabold transition-colors cursor-pointer ${btnStyle}`}
                  >
                    {btn.label}
                  </button>
                );
              })}
            </div>
          )}

          {currentQuestion.inputType === 'multiple_choice' &&
            currentQuestion.options && (
              <div
                id="quiz-answers-container"
                data-testid="quiz-v2-mc-options"
                className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1"
              >
                {currentQuestion.options.map((option, idx) => {
                  const expected =
                    typeof currentQuestion.expectedAnswer === 'string'
                      ? currentQuestion.expectedAnswer
                      : '';
                  const isCorrectOpt = option === expected;
                  const isSelectedOpt = answeredState?.selectedAnswer === option;

                  let optStyle =
                    'bg-slate-800/90 hover:bg-slate-700 border-slate-700 text-slate-100';
                  if (answeredState?.answered) {
                    if (isCorrectOpt) {
                      optStyle = 'bg-emerald-600 border-emerald-300 text-white';
                    } else if (isSelectedOpt && !answeredState.isCorrect) {
                      optStyle = 'bg-rose-600 border-rose-400 text-white';
                    } else {
                      optStyle =
                        'bg-slate-900 border-slate-800 text-slate-500 opacity-60';
                    }
                  }

                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={Boolean(answeredState?.answered)}
                      data-testid={`quiz-v2-option-${idx}`}
                      onClick={() => handleEvaluateSubmission(option, false)}
                      className={`p-3.5 rounded-xl border text-left font-mono text-xs sm:text-sm font-bold transition-colors cursor-pointer ${optStyle}`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            )}

          {/* Optional Virtual Steel Console Input for Mechanical State Verification & Audition */}
          {currentQuestion.allValidMechanicalSolutions &&
            currentQuestion.allValidMechanicalSolutions.length > 0 && (
              <div className="pt-2 border-t border-slate-800/80">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setShowVirtualConsole(prev => !prev)}
                    className="text-xs font-mono font-bold text-amber-300 hover:text-amber-200 cursor-pointer"
                  >
                    {showVirtualConsole
                      ? '▼ Hide Virtual Steel Console (Direct Mechanical Input)'
                      : '▶ Open Virtual Steel Console (Dial Fret + Bar Slant + Actuators)'}
                  </button>
                </div>

                {showVirtualConsole && (
                  <div className="mt-2 p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-3 font-mono text-xs">
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="flex items-center gap-1.5 text-slate-300">
                        <span className="font-bold">Bar Fret:</span>
                        <input
                          type="number"
                          min={0}
                          max={24}
                          value={consoleFret}
                          onChange={e =>
                            setConsoleFret(
                              Math.max(0, Math.min(24, Number(e.target.value) || 0))
                            )
                          }
                          className="w-16 p-1.5 rounded bg-slate-900 border border-slate-700 text-white font-bold text-center"
                        />
                      </label>

                      <label className="flex items-center gap-1.5 text-slate-300">
                        <span className="font-bold">Bar Angle:</span>
                        <select
                          value={consoleSlant}
                          onChange={e =>
                            setConsoleSlant(e.target.value as BarSlantState)
                          }
                          className="p-1.5 rounded bg-slate-900 border border-slate-700 text-sky-300 font-bold"
                        >
                          <option value="straight">Straight Bar (0)</option>
                          <option value="forward_1">Forward Slant (+1)</option>
                          <option value="forward_2">Forward Slant (+2)</option>
                          <option value="reverse_1">Reverse Slant (-1)</option>
                          <option value="reverse_2">Reverse Slant (-2)</option>
                        </select>
                      </label>

                      <button
                        type="button"
                        onClick={handleAuditionConsoleVoicing}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-300 font-bold cursor-pointer"
                      >
                        🔊 Audition Console State
                      </button>

                      <button
                        type="button"
                        disabled={Boolean(answeredState?.answered)}
                        onClick={handleVirtualConsoleSubmit}
                        className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold cursor-pointer"
                      >
                        Submit Console State
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-slate-400 font-semibold mr-1">
                        Actuators:
                      </span>
                      {psg.allMechanisms
                        .filter(m => psg.pedals[m]?.some(c => c !== 0))
                        .map(m => {
                          const active = consoleActuators.includes(m);
                          return (
                            <button
                              key={m}
                              type="button"
                              onClick={() =>
                                setConsoleActuators(prev =>
                                  prev.includes(m)
                                    ? prev.filter(x => x !== m)
                                    : [...prev, m]
                                )
                              }
                              className={`px-2 py-1 rounded border text-[11px] font-bold cursor-pointer ${
                                active
                                  ? 'bg-orange-500 text-slate-950 border-orange-300'
                                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                              }`}
                            >
                              {m}
                            </button>
                          );
                        })}
                    </div>
                  </div>
                )}
              </div>
            )}

          {/* Post-Answer Diagnostic Breakdown & Next Question Action */}
          {answeredState?.answered && (
            <div
              data-testid="quiz-v2-feedback-banner"
              className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 font-mono text-xs ${
                answeredState.isCorrect
                  ? 'bg-emerald-950/30 border-emerald-500/60 text-emerald-200'
                  : 'bg-rose-950/30 border-rose-500/60 text-rose-200'
              }`}
            >
              <div className="space-y-1 flex-1 min-w-[240px]">
                <div className="flex items-center gap-2 font-extrabold text-sm">
                  {answeredState.isCorrect ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span className="text-emerald-300">Correct!</span>
                    </>
                  ) : (
                    <>
                      <X className="w-4 h-4 text-rose-400" />
                      <span className="text-rose-300">
                        {answeredState.isTimeout ? 'Time Expired!' : 'Incorrect'} — Target:{' '}
                        {typeof currentQuestion.expectedAnswer === 'string'
                          ? currentQuestion.expectedAnswer
                          : 'See explanation'}
                      </span>
                    </>
                  )}
                  {answeredState.splicedRetryAhead && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/30 text-rose-200">
                      Queued +4 Ahead for Immediate Reinforcement
                    </span>
                  )}
                </div>
                <p className="text-slate-200 leading-relaxed">
                  {currentQuestion.explanation.summary}
                </p>
                {currentQuestion.explanation.fretboardMathNote && (
                  <p className="text-amber-300 text-[11px]">
                    Math: {currentQuestion.explanation.fretboardMathNote}
                  </p>
                )}
              </div>

              <button
                type="button"
                data-testid="quiz-v2-next-question-btn"
                onClick={advanceToNextQuestion}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold text-xs cursor-pointer shrink-0 shadow"
              >
                <span>
                  {runMode !== 'infinite_woodshed' &&
                  currentQuestionIndex + 1 >= questions.length
                    ? 'View Final Score'
                    : 'Next Question'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* SCREEN 3: QUIZ RESULTS & REVIEW MISSED (Ported from quizv4.html)     */}
      {/* =================================================================== */}
      {!inProgress && showResults && (
        <div
          id="quiz-results-wrapper"
          data-testid="quiz-v2-results-wrapper"
          className="text-center bg-slate-900 border border-slate-800 p-6 sm:p-8 rounded-xl shadow-xl space-y-5"
        >
          <h3 className="text-2xl sm:text-3xl font-console font-extrabold text-sky-400">
            Quiz Complete
          </h3>
          <p
            id="quiz-final-score"
            data-testid="quiz-v2-final-score"
            className="text-xl sm:text-2xl font-mono font-bold text-white"
          >
            Final Score: {score} / {attemptedCount} ({accuracyPct}%)
          </p>
          <p className="text-sm text-slate-300 max-w-lg mx-auto">
            {accuracyPct === 100
              ? "Perfect score! You're a true master of the neck."
              : accuracyPct >= 90
              ? 'Excellent work! Your knowledge is impressive.'
              : accuracyPct >= 70
              ? "Great job! You've got a solid understanding of the material."
              : accuracyPct >= 50
              ? "Good effort. A little more practice and you'll be hitting all the right notes."
              : "Keep practicing! Every mistake is a learning opportunity. You'll get there."}
          </p>

          <div className="flex flex-wrap justify-center gap-3 pt-2 font-mono text-xs">
            <button
              type="button"
              id="quiz-restart-btn"
              data-testid="quiz-v2-restart-btn"
              onClick={handleStartQuiz}
              className="py-2.5 px-5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-extrabold cursor-pointer"
            >
              Restart Quiz
            </button>
            {missedQuestions.length > 0 && !isReviewingMissed && (
              <button
                type="button"
                id="quiz-review-missed-btn"
                data-testid="quiz-v2-review-missed-btn"
                onClick={handleStartMissedReview}
                className="inline-flex items-center gap-1.5 py-2.5 px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Review Missed ({missedQuestions.length})</span>
              </button>
            )}
            <button
              type="button"
              id="quiz-exit-btn"
              data-testid="quiz-v2-exit-btn"
              onClick={() => setShowResults(false)}
              className="py-2.5 px-5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold cursor-pointer"
            >
              Configure Setup
            </button>
          </div>
        </div>
      )}

      {/* Help Modal (Ported & Upgraded from quizv4.html) */}
      {showHelpModal && (
        <div
          id="help-modal"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70"
        >
          <div className="bg-slate-900 border border-slate-700 text-slate-200 rounded-xl shadow-2xl w-full max-w-3xl p-6 flex flex-col max-h-[85vh]">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-800">
              <h2 className="text-lg font-console font-bold text-white">
                Pedal Steel Applied Studies — Help &amp; Feature Guide
              </h2>
              <button
                type="button"
                onClick={() => setShowHelpModal(false)}
                className="text-2xl text-slate-400 hover:text-white cursor-pointer"
              >
                &times;
              </button>
            </div>
            <div className="overflow-y-auto space-y-3 text-xs leading-relaxed pr-2">
              <p>
                <strong className="text-sky-300">Overview:</strong> The Pedal Steel Applied Studies Quiz Engine v2.0 combines the classic 6 fretboard/copedent quiz categories with 6 new multi-modal procedural categories powered by Engraved Staff Notation, MIDI/Web Audio synthesis, and Root-Motion Cycles.
              </p>
              <p>
                <strong className="text-amber-300">Session Modes:</strong> Choose <strong>Mixed Bag (Levels 1–4)</strong> for progressive difficulty scaling, <strong>Practice Mode</strong> to target specific categories and fret ranges, or <strong>Endless / Infinite Woodshed Mode</strong> for an uncapped procedural stream across all 12 keys.
              </p>
              <p>
                <strong className="text-emerald-300">Two-Tier Spaced Repetition:</strong> Any missed question in a session is automatically flagged and spliced <strong>4 positions ahead</strong> in your active queue for immediate reinforcement, while your persistent EWMA Mastery Ledger tracks accuracy across keys and fret zones.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
