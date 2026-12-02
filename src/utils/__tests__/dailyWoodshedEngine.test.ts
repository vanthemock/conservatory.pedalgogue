import test from 'node:test';
import assert from 'node:assert/strict';
import { buildDailyWoodshedPlan } from '../dailyWoodshedEngine';

test('buildDailyWoodshedPlan prioritizes lowest-accuracy modules and calculates readiness score', () => {
  const plan = buildDailyWoodshedPlan({
    appliedStats: {
      'pedal-pivot': { score: 9, attempted: 10 },
      'copedent-mech': { score: 2, attempted: 10 },
      'grip-chord-id': { score: 5, attempted: 5 },
      'grip-anatomy': { score: 5, attempted: 5 },
      'note-radar': { score: 5, attempted: 5 },
      'string-target': { score: 5, attempted: 5 }
    },
    earProgress: {
      c1: { stars: 3 },
      c2: { stars: 2 }
    },
    weakSpots: [{ label: 'Minor 6th', moduleOrEngine: 'interval_id', misses: 4, hits: 1 }],
    lastPickingBpm: 100
  });

  assert.equal(plan.blocks.length, 3);
  assert.equal(plan.blocks[0].id, 'ear');
  assert.ok(plan.blocks[0].targetLabel.includes('Minor 6th'));
  assert.equal(plan.blocks[1].moduleId, 'copedent-mech');
  assert.equal(plan.blocks[2].recommendedBpm, 104);
  assert.equal(plan.totalMasteredConcepts, 7);
  assert.equal(plan.readinessPercent, 50);
});
