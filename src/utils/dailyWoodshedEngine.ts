export interface DailyWoodshedBlock {
  id: 'ear' | 'applied' | 'picking';
  minutes: number;
  title: string;
  targetLabel: string;
  moduleId?: string;
  earEngine?: string;
  recommendedBpm?: number;
}

export interface DailyWoodshedPlan {
  readinessPercent: number;
  totalMasteredConcepts: number;
  summaryText: string;
  blocks: [DailyWoodshedBlock, DailyWoodshedBlock, DailyWoodshedBlock];
}

export interface BuildDailyWoodshedOptions {
  appliedStats?: Record<string, { score: number; attempted: number }>;
  earProgress?: Record<string, { accuracy?: number; stars?: number }>;
  weakSpots?: Array<{ itemId?: string; moduleOrEngine?: string; label: string; misses: number; hits: number }>;
  lastPickingBpm?: number;
}

const APPLIED_MODULE_ORDER: Array<{ id: string; label: string }> = [
  { id: 'pedal-pivot', label: 'Same-Fret Voice-Leading Pivots' },
  { id: 'copedent-mech', label: 'Copedent Changer & Split Pulls' },
  { id: 'grip-chord-id', label: 'Grip Chord ID' },
  { id: 'grip-anatomy', label: 'Grip Voicing Anatomy' },
  { id: 'note-radar', label: 'Fretboard Note Radar' },
  { id: 'string-target', label: 'String Target Finder' }
];

export function buildDailyWoodshedPlan(opts: BuildDailyWoodshedOptions = {}): DailyWoodshedPlan {
  const appliedStats = opts.appliedStats || {};
  const earProgress = opts.earProgress || {};
  const weakSpots = opts.weakSpots || [];

  // 1. Ear Warmup Block (3 min)
  const weakEar = weakSpots.find(w => w.misses > w.hits && w.moduleOrEngine);
  const completedEarCount = Object.values(earProgress).filter(v => (v.stars || 0) >= 2).length;
  const earBlock: DailyWoodshedBlock = {
    id: 'ear',
    minutes: 3,
    title: 'Ear Warmup',
    targetLabel: weakEar
      ? `Target Weak Spot: ${weakEar.label}`
      : completedEarCount < 4
      ? 'Ch 1.1–1.4 · Intervals & 3rds Bends'
      : 'Functional Scale Degrees & Chord Quality',
    earEngine: weakEar?.moduleOrEngine || 'interval_id'
  };

  // 2. Applied Steel Neck & Copedent Focus (4 min)
  let pickedApplied = APPLIED_MODULE_ORDER[0];
  let lowestAcc = Infinity;
  for (const mod of APPLIED_MODULE_ORDER) {
    const stat = appliedStats[mod.id];
    if (!stat || stat.attempted === 0) {
      pickedApplied = mod;
      break;
    }
    const acc = stat.score / stat.attempted;
    if (acc < lowestAcc) {
      lowestAcc = acc;
      pickedApplied = mod;
    }
  }
  const appliedSteelBlock: DailyWoodshedBlock = {
    id: 'applied',
    minutes: 4,
    title: 'Applied Steel Focus',
    targetLabel: pickedApplied.label,
    moduleId: pickedApplied.id
  };

  // 3. Right-Hand Precision Sprint (3 min)
  const baseBpm = Math.max(60, Math.min(200, opts.lastPickingBpm || 96));
  const targetBpm = Math.min(220, baseBpm + 4);
  const pickingBlock: DailyWoodshedBlock = {
    id: 'picking',
    minutes: 3,
    title: 'Pick Blocking Sprint',
    targetLabel: `4-String Rolls · ${baseBpm} → ${targetBpm} BPM`,
    recommendedBpm: targetBpm
  };

  const appliedEntries = Object.values(appliedStats);
  const masteredApplied = appliedEntries.filter(s => s.attempted >= 5 && s.score / s.attempted >= 0.85).length;
  const totalMasteredConcepts = masteredApplied + completedEarCount;
  const readinessPercent = Math.min(100, Math.round((totalMasteredConcepts / 14) * 100));

  return {
    readinessPercent,
    totalMasteredConcepts,
    summaryText:
      totalMasteredConcepts === 0
        ? '10-minute balanced starter routine across ear, neck pivots & right-hand blocking.'
        : `${totalMasteredConcepts} concepts consolidated · prioritizing your highest-leverage drills today.`,
    blocks: [earBlock, appliedSteelBlock, pickingBlock]
  };
}
