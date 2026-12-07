import React, { useState } from 'react';
import { Award, Flame, Shield, Sparkles, Target, ChevronDown, RotateCcw } from 'lucide-react';
import {
  TrainerGamificationProfile,
  TrainerTrackId,
  TRAINER_TRACK_IDS,
  TRAINER_TRACK_META,
  DailyXpGoalPreset,
  getApproxMinutesForDailyGoal,
  getTrackProgress,
  getRankForXp,
  getActiveWeakSpots,
  getTopConfusionPairs,
  computeConceptRetrievability,
  ConfusionPairRecord,
  WeakSpotRecord
} from '../utils/trainerGamificationEngine';

interface TrainerMasteryBarProps {
  profile: TrainerGamificationProfile;
  activeTrackId?: TrainerTrackId;
  compactActiveMode?: boolean;
  liveStreak?: number;
  liveMultiplier?: 1 | 2 | 4 | 8;
  recentXpToast?: {
    xp: number;
    speedTier: string;
    multiplier: number;
    key: number;
  } | null;
  onChangeDailyGoal?: (goal: DailyXpGoalPreset) => void;
  onLaunchWeakSpotWorkout?: (spots: WeakSpotRecord[]) => void;
  onLaunchConfusionShootout?: (pair: ConfusionPairRecord) => void;
  onClearWeakSpots?: () => void;
}

export const TrainerMasteryBar: React.FC<TrainerMasteryBarProps> = ({
  profile,
  activeTrackId = 'e9',
  compactActiveMode = false,
  liveStreak = 0,
  liveMultiplier = 1,
  recentXpToast = null,
  onChangeDailyGoal,
  onLaunchWeakSpotWorkout,
  onLaunchConfusionShootout,
  onClearWeakSpots
}) => {
  const [weakPopoverOpen, setWeakPopoverOpen] = useState(false);

  const track = getTrackProgress(profile, activeTrackId);
  const trackMeta = TRAINER_TRACK_META[activeTrackId];
  const rank = getRankForXp(track.totalXp);
  const weakSpots = getActiveWeakSpots(profile, undefined, undefined, activeTrackId);
  const confusionPairs = getTopConfusionPairs(profile, 3, activeTrackId);
  const dailyPct = Math.min(100, Math.round((track.dailyXpEarned / Math.max(1, track.dailyXpGoal)) * 100));
  const dailyComplete = track.dailyXpEarned >= track.dailyXpGoal;
  const approxMinutes = getApproxMinutesForDailyGoal(track.dailyXpGoal);

  // Radial SVG ring geometry (28x28)
  const radius = 11;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - dailyPct / 100);

  if (compactActiveMode) {
    return (
      <div
        data-testid="trainer-mastery-compact-hud"
        className="luthier-well flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 font-mono text-[11px]"
      >
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            data-testid="trainer-active-track-pill"
            className={`px-1.5 py-0.5 rounded font-black text-[10px] border ${
              activeTrackId === 'ear'
                ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                : 'bg-sky-500/15 border-sky-400/50 text-sky-300'
            }`}
          >
            {trackMeta.shortLabel}
          </span>
          <span className="inline-flex items-center gap-1 font-extrabold text-amber-300">
            <Award className="w-3.5 h-3.5 text-amber-400" />
            <span>
              Lv {rank.level} · {rank.title}
            </span>
          </span>
          <span className="text-slate-600">·</span>
          <span className="text-slate-300 font-bold">
            {track.totalXp.toLocaleString()} XP
          </span>
          <span className="text-slate-600 hidden sm:inline">·</span>
          <span className="hidden sm:inline-flex items-center gap-1 text-slate-300">
            <Target className="w-3 h-3 text-emerald-400" />
            <span>
              {trackMeta.shortLabel} Quota {track.dailyXpEarned.toLocaleString()}/{track.dailyXpGoal.toLocaleString()} XP (~{approxMinutes}m)
            </span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {recentXpToast && recentXpToast.xp > 0 && (
            <span
              key={recentXpToast.key}
              data-testid="trainer-xp-gain-toast"
              className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 font-extrabold text-[10.5px]"
            >
              +{recentXpToast.xp} XP
              {recentXpToast.multiplier > 1 ? ` · ${recentXpToast.multiplier}× COMBO` : ''}
              {recentXpToast.speedTier === 'lightning' ? ' · FAST' : ''}
            </span>
          )}
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-amber-300 font-extrabold">
            <Flame className="w-3 h-3 text-amber-400" />
            <span>{liveStreak}</span>
            <span className="ml-0.5 px-1 rounded bg-amber-500/20 text-[10px]">
              {liveMultiplier}×
            </span>
          </span>
        </div>
      </div>
    );
  }

  const nextGoalOption = (): DailyXpGoalPreset => {
    if (track.dailyXpGoal === 750) return 1500;
    if (track.dailyXpGoal === 1500) return 2250;
    return 750;
  };

  return (
    <div
      data-testid="trainer-mastery-bar"
      className="relative luthier-well px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 font-mono text-xs"
    >
      {/* Left: Conservatory Rank, Active Track & 6-Month XP Curve */}
      <div className="flex items-center gap-3 min-w-[230px] flex-1">
        <div
          className="w-9 h-9 rounded-xl flex flex-col items-center justify-center shrink-0 border"
          style={{
            background: 'rgba(217, 155, 67, 0.14)',
            borderColor: 'rgba(217, 155, 67, 0.45)'
          }}
        >
          <span className="text-[8px] font-bold uppercase text-amber-300 leading-none">LV</span>
          <span className="text-sm font-black text-amber-200 leading-tight">{rank.level}</span>
        </div>

        <div className="flex-1 min-w-[160px] space-y-1">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-extrabold text-white truncate flex items-center gap-1.5">
              <span
                data-testid="trainer-active-track-pill"
                className={`px-1.5 py-0.5 rounded text-[9.5px] font-black uppercase border shrink-0 ${
                  activeTrackId === 'ear'
                    ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-300'
                    : 'bg-sky-500/15 border-sky-400/50 text-sky-300'
                }`}
                title={trackMeta.description}
              >
                {trackMeta.label}
              </span>
              <span className="truncate">{rank.title}</span>
            </span>
            <span className="text-amber-300 font-bold shrink-0">
              {track.totalXp.toLocaleString()}
              {!rank.isMaxRank && (
                <span className="text-slate-400 font-normal">
                  {' '}
                  / {rank.nextCeilingXp.toLocaleString()} XP
                </span>
              )}
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden border border-slate-800">
            <div
              className="h-full transition-all duration-500 rounded-full"
              style={{
                width: `${rank.progressPct}%`,
                background: 'linear-gradient(90deg, #d99b43 0%, #fbbf24 100%)'
              }}
            />
          </div>
          {/* Independent Track Progress Dots (E9, C6, U12, LAP, EAR) */}
          <div
            data-testid="trainer-tracks-strip"
            className="flex flex-wrap items-center gap-1 pt-0.5 text-[9.5px]"
          >
            {TRAINER_TRACK_IDS.map(tid => {
              const tProg = getTrackProgress(profile, tid);
              const tRank = getRankForXp(tProg.totalXp);
              const tDone = tProg.dailyXpEarned >= tProg.dailyXpGoal;
              const isCurrent = tid === activeTrackId;
              return (
                <span
                  key={tid}
                  data-testid={`trainer-track-badge-${tid}`}
                  title={`${TRAINER_TRACK_META[tid].label}: Lv ${tRank.level} (${tProg.totalXp.toLocaleString()} XP) · Today ${tProg.dailyXpEarned}/${tProg.dailyXpGoal} XP`}
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border ${
                    isCurrent
                      ? 'border-amber-400/60 bg-amber-500/15 text-amber-200 font-bold'
                      : 'border-slate-800 bg-slate-950/70 text-slate-400'
                  }`}
                >
                  <span>{TRAINER_TRACK_META[tid].shortLabel}</span>
                  <span className="text-slate-500">Lv{tRank.level}</span>
                  {tDone && <span className="text-emerald-400 font-black">✓</span>}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Center/Right: Daily Goal Ring (~20m quota), Day Streak + Freeze, Weak Spots */}
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Daily XP Goal Ring */}
        <button
          type="button"
          data-testid="trainer-daily-goal-btn"
          onClick={() => onChangeDailyGoal?.(nextGoalOption())}
          title={`${trackMeta.label} Daily Quota: ${track.dailyXpEarned}/${track.dailyXpGoal} XP (~${approxMinutes}m/day · Click to cycle 750 / 1,500 / 2,250 XP)`}
          className={`flex items-center gap-2 px-2.5 py-1 rounded-xl border transition-colors cursor-pointer ${
            dailyComplete
              ? 'border-emerald-500/60 bg-emerald-950/30 text-emerald-200'
              : 'border-slate-700/80 bg-slate-900/70 text-slate-200 hover:border-amber-400/50'
          }`}
        >
          <svg width="28" height="28" viewBox="0 0 28 28" className="shrink-0 -rotate-90">
            <circle
              cx="14"
              cy="14"
              r={radius}
              fill="none"
              stroke="rgba(148,163,184,0.22)"
              strokeWidth="3"
            />
            <circle
              cx="14"
              cy="14"
              r={radius}
              fill="none"
              stroke={dailyComplete ? '#34d399' : '#f59e0b'}
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <div className="text-left leading-tight">
            <div className="text-[9.5px] font-bold uppercase text-slate-400">
              {trackMeta.shortLabel} Quota (~{approxMinutes}m)
            </div>
            <div className="text-[11px] font-extrabold">
              <span className={dailyComplete ? 'text-emerald-300' : 'text-amber-300'}>
                {track.dailyXpEarned.toLocaleString()}
              </span>
              <span className="text-slate-400">/{track.dailyXpGoal.toLocaleString()} XP</span>
            </div>
          </div>
        </button>

        {/* Daily Streak & Freeze Shield */}
        <div
          data-testid="trainer-day-streak-badge"
          title={`${trackMeta.label} Streak: ${track.currentDayStreak} day(s) · Best: ${track.bestDayStreak} · Streak Freeze Shields: ${track.streakFreezes}/2`}
          className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl border border-slate-700/80 bg-slate-900/70"
        >
          <Flame
            className={`w-4 h-4 ${
              track.currentDayStreak > 0 ? 'text-amber-400' : 'text-slate-500'
            }`}
          />
          <div className="leading-tight">
            <div className="text-[9.5px] font-bold uppercase text-slate-400">Streak</div>
            <div className="text-[11px] font-extrabold text-white">
              {track.currentDayStreak}d
            </div>
          </div>
          <div
            className="ml-1 pl-1.5 border-l border-slate-700 inline-flex items-center gap-0.5 text-[10px] font-bold text-sky-300"
            title="Streak Freeze Shields (auto-protects 1 missed day; earn +1 by meeting this track's Daily XP Quota)"
          >
            <Shield className="w-3 h-3 text-sky-400" />
            <span>×{track.streakFreezes}</span>
          </div>
        </div>

        {/* Adaptive Weak Spots SRS Workout Button */}
        <div className="relative">
          <button
            type="button"
            data-testid="trainer-weak-spots-btn"
            onClick={() => setWeakPopoverOpen(v => !v)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-extrabold cursor-pointer transition-colors ${
              weakSpots.length > 0
                ? 'border-amber-400/60 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>Weak Spots ({weakSpots.length})</span>
            <ChevronDown className="w-3 h-3 opacity-75" />
          </button>

          {weakPopoverOpen && (
            <div
              data-testid="trainer-weak-spots-popover"
              className="luthier-popover absolute right-0 mt-1.5 w-80 p-3 z-50 space-y-2.5 text-xs shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                  {trackMeta.label} Review Queue
                </span>
                <button
                  type="button"
                  onClick={() => setWeakPopoverOpen(false)}
                  className="text-slate-400 hover:text-white font-bold px-1 cursor-pointer"
                >
                  ×
                </button>
              </div>

              {weakSpots.length === 0 && confusionPairs.length === 0 ? (
                <div className="py-3 text-center text-[11px] text-slate-400 leading-relaxed">
                  No active weak spots tracked yet. Missed concepts automatically enter your 1.5× XP FSRS spaced-repetition review deck here.
                </div>
              ) : (
                <>
                  {weakSpots.length > 0 && (
                    <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                      {weakSpots.slice(0, 6).map(spot => {
                        const retentionPct = Math.round(computeConceptRetrievability(spot) * 100);
                        return (
                          <div
                            key={spot.key}
                            className="p-2 rounded-lg bg-slate-950/90 border border-slate-800 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-[11px] font-bold text-white truncate">
                                {spot.label}
                              </div>
                              <div className="text-[9.5px] text-slate-400">
                                {spot.category === 'applied' ? 'Applied Neck' : 'Ear Academy'} · {spot.misses} miss{spot.misses === 1 ? '' : 'es'} · {retentionPct}% FSRS
                              </div>
                            </div>
                            <span
                              className={`shrink-0 px-1.5 py-0.5 rounded text-[10px] font-black ${
                                spot.masteryScore < 45
                                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              }`}
                            >
                              {spot.masteryScore}%
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {confusionPairs.length > 0 && (
                    <div className="space-y-1.5 pt-1.5 border-t border-slate-800">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-cyan-300">
                        Confusion Pairs (Contrastive A/B)
                      </div>
                      {confusionPairs.map(pair => (
                        <div
                          key={pair.pairKey}
                          className="p-2 rounded-lg bg-cyan-950/25 border border-cyan-500/30 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="text-[10.5px] font-bold text-cyan-100 truncate">
                              {pair.targetLabel.replace(/^.*:\s*/, '')} ↔ {pair.chosenLabel}
                            </div>
                            <div className="text-[9px] text-slate-400">
                              Confused {pair.count}× · {pair.category === 'applied' ? 'Neck' : 'Ear'}
                            </div>
                          </div>
                          {onLaunchConfusionShootout && (
                            <button
                              type="button"
                              data-testid="launch-confusion-shootout-btn"
                              onClick={() => {
                                setWeakPopoverOpen(false);
                                onLaunchConfusionShootout(pair);
                              }}
                              className="shrink-0 px-2 py-1 rounded-md bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 text-[10px] font-black text-cyan-200 cursor-pointer"
                            >
                              ⚡ A/B Shootout
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-1 border-t border-slate-800">
                    {weakSpots.length > 0 && (
                      <button
                        type="button"
                        data-testid="launch-weak-spots-workout-btn"
                        onClick={() => {
                          setWeakPopoverOpen(false);
                          onLaunchWeakSpotWorkout?.(weakSpots);
                        }}
                        className="luthier-btn-brass flex-1 py-1.5 text-[11px] font-extrabold cursor-pointer"
                      >
                        Practice Weak Spots (1.5× XP)
                      </button>
                    )}
                    {onClearWeakSpots && (
                      <button
                        type="button"
                        onClick={() => {
                          onClearWeakSpots();
                          setWeakPopoverOpen(false);
                        }}
                        title="Clear tracked weak spots"
                        className="luthier-btn p-1.5 text-slate-300 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
