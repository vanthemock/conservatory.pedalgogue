import React from 'react';
import { Check, RotateCcw, Sparkles, Star, X } from 'lucide-react';
import { NeckType, QuizAttemptRecord, QuizQuestion } from '../../types/pedalSteel';
import { evaluateDrillAttemptStars } from '../../utils/earTrainingCurriculumEngine';

interface TrainerSessionSummaryCardProps {
  currentNeck: NeckType;
  score: number;
  attempted: number;
  bestStreak: number;
  appliedRoundXp: number;
  appliedLatencies: number[];
  sessionAttempts: QuizAttemptRecord[];
  questions: QuizQuestion[];
  milestoneBadge: string;
  onRetryMissed: (missedQuestions: QuizQuestion[]) => void;
  onStartNewRound: () => void;
  onReturnToSetup: () => void;
}

export const TrainerSessionSummaryCard: React.FC<TrainerSessionSummaryCardProps> = ({
  currentNeck,
  score,
  attempted,
  bestStreak,
  appliedRoundXp,
  appliedLatencies,
  sessionAttempts,
  questions,
  milestoneBadge,
  onRetryMissed,
  onStartNewRound,
  onReturnToSetup
}) => {
  const finalAccuracy = attempted > 0 ? Math.round((score / attempted) * 100) : 0;
  const avgAppliedLatency =
    appliedLatencies.length > 0
      ? appliedLatencies.reduce((a, b) => a + b, 0) / appliedLatencies.length
      : 2.8;
  const evalStars = evaluateDrillAttemptStars({
    correctCount: score,
    totalQuestions: Math.max(1, attempted),
    avgLatencySec: avgAppliedLatency,
    targetFastSec: 2.4,
    targetPassSec: 4.5
  });
  const missedIndices = new Set(
    sessionAttempts.filter(a => !a.isCorrect).map(a => a.questionIndex - 1)
  );
  const missedQuestions = questions.filter((_, idx) => missedIndices.has(idx));

  return (
    <div
      data-testid="quiz-session-summary-screen"
      className="p-4 rounded-2xl bg-slate-950 border-2 border-emerald-500/60 space-y-4 shadow-2xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-mono font-extrabold">
            <span>{milestoneBadge}</span>
            <span>•</span>
            <span
              className="inline-flex items-center gap-0.5"
              aria-label={`${evalStars.stars} out of 5 stars`}
            >
              {[1, 2, 3, 4, 5].map(starIdx => (
                <Star
                  key={starIdx}
                  className={`w-3.5 h-3.5 ${
                    starIdx <= evalStars.stars ? 'fill-amber-400 text-amber-400' : 'text-slate-600'
                  }`}
                />
              ))}
            </span>
          </div>
          <h3 className="text-base font-console font-extrabold text-white">
            Session Summary ({currentNeck.toUpperCase()})
          </h3>
        </div>

        <div className="flex items-center gap-2 flex-wrap font-mono">
          {missedQuestions.length > 0 && (
            <button
              type="button"
              data-testid="retry-missed-questions-btn"
              onClick={() => onRetryMissed(missedQuestions)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-xs font-extrabold text-slate-950 shadow cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry Missed ({missedQuestions.length})</span>
            </button>
          )}
          <button
            type="button"
            data-testid="start-new-session-btn"
            onClick={onStartNewRound}
            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white shadow cursor-pointer"
          >
            ▶ New Round
          </button>
          <button
            type="button"
            data-testid="return-to-setup-btn"
            onClick={onReturnToSetup}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
          >
            Curriculum Setup
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 font-mono text-center">
        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-[10px] font-bold uppercase text-slate-400">Accuracy</div>
          <div data-testid="summary-accuracy-pct" className="text-xl font-extrabold text-emerald-400 mt-0.5">
            {finalAccuracy}%
          </div>
        </div>
        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-[10px] font-bold uppercase text-slate-400">Correct / Missed</div>
          <div
            data-testid="summary-correct-breakdown"
            className="text-base font-extrabold text-white mt-1 inline-flex items-center justify-center gap-1.5"
          >
            <span className="text-emerald-400 inline-flex items-center gap-0.5">
              {score} <Check className="w-4 h-4" />
            </span>
            <span className="text-slate-500">/</span>
            <span className="text-rose-400 inline-flex items-center gap-0.5">
              {Math.max(0, attempted - score)} <X className="w-4 h-4" />
            </span>
          </div>
        </div>
        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-[10px] font-bold uppercase text-slate-400">Best Streak</div>
          <div data-testid="summary-best-streak" className="text-xl font-extrabold text-amber-400 mt-0.5">
            {bestStreak}
          </div>
        </div>
        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
          <div className="text-[10px] font-bold uppercase text-slate-400">Avg Speed</div>
          <div className="text-xl font-extrabold text-sky-400 mt-0.5">
            {avgAppliedLatency.toFixed(1)}s
          </div>
        </div>
        <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 col-span-2 sm:col-span-1">
          <div className="text-[10px] font-bold uppercase text-slate-400">XP Earned</div>
          <div className="text-xl font-extrabold text-amber-300 mt-0.5 inline-flex items-center justify-center gap-1">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>+{appliedRoundXp}</span>
          </div>
        </div>
      </div>

      <div data-testid="session-review-list" className="max-h-72 overflow-y-auto studio-scroll space-y-1.5 pr-1">
        {sessionAttempts.map(rec => (
          <div
            key={rec.questionIndex}
            className={`p-2.5 rounded-xl border text-xs font-mono space-y-1 ${
              rec.isCorrect
                ? 'bg-emerald-950/20 border-emerald-500/40'
                : 'bg-rose-950/25 border-rose-500/50'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-white">
                #{rec.questionIndex} • {rec.prompt}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-extrabold ${
                  rec.isCorrect ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                }`}
              >
                {rec.isCorrect ? '✓ CORRECT' : `✗ ${rec.userChoice} → ${rec.correctAnswer}`}
              </span>
            </div>
            <div className="text-[11px] text-slate-400">{rec.explanation}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
