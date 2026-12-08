import test from 'node:test';
import assert from 'node:assert/strict';

import {
  analyzeHexachordalCombinatoriality,
  analyzePitchClassSet,
  buildTwelveToneMatrix,
  computeBartokAxisMap,
  computeIntervalClassVector,
  computeMessiaenDistinctTranspositions,
  computeNormalForm,
  computePrimeForm,
  generateAtonalCellDrill,
  getAllForteSetClasses,
  isNonRetrogradableRhythm,
  MESSIAEN_MODES_CATALOG,
  SERIAL_ROW_PRESETS
} from '../postTonalSetSerialMessiaenEngine';

test('Straus/Forte Normal Form, Prime Form, ICV & Z-Relations validate cleanly', () => {
  // 4-19 (0148)
  const augMaj = analyzePitchClassSet([0, 1, 4, 8]);
  assert.deepEqual(augMaj.normalForm, [0, 1, 4, 8]);
  assert.deepEqual(augMaj.primeForm, [0, 1, 4, 8]);
  assert.deepEqual(augMaj.icv, [1, 0, 1, 3, 1, 0]);
  assert.ok(augMaj.forteName.startsWith('4-19'));

  // Major & Minor triads share Prime Form (037) = 3-11
  assert.deepEqual(computePrimeForm([0, 4, 7]), [0, 3, 7]);
  assert.deepEqual(computePrimeForm([0, 3, 7]), [0, 3, 7]);

  // All-interval tetrachords 4-Z15 (0146) and 4-Z29 (0137) share ICV <111111>
  const z15 = analyzePitchClassSet([0, 1, 4, 6]);
  const z29 = analyzePitchClassSet([0, 1, 3, 7]);
  assert.deepEqual(z15.icv, [1, 1, 1, 1, 1, 1]);
  assert.deepEqual(z29.icv, [1, 1, 1, 1, 1, 1]);
  assert.ok(z15.zRelatedPrimeLabels.includes('(0137)'));
  assert.ok(z29.zRelatedPrimeLabels.includes('(0146)'));

  // Normal form packing on wrapped set {10, 11, 2} -> [10, 11, 2]
  assert.deepEqual(computeNormalForm([2, 10, 11]), [10, 11, 2]);
  assert.deepEqual(computeIntervalClassVector([0, 3, 6, 9]), [0, 0, 4, 0, 0, 2]);
});

test('getAllForteSetClasses enumerates exact 224 Tn/TnI equivalence classes across cardinalities 0..12', () => {
  const catalog = getAllForteSetClasses();
  assert.equal(catalog.length, 224);

  const countByCard = new Map<number, number>();
  for (const item of catalog) {
    countByCard.set(item.cardinality, (countByCard.get(item.cardinality) || 0) + 1);
  }

  assert.equal(countByCard.get(3), 12);
  assert.equal(countByCard.get(4), 29);
  assert.equal(countByCard.get(5), 38);
  assert.equal(countByCard.get(6), 50);
  assert.equal(countByCard.get(7), 38);
  assert.equal(countByCard.get(8), 29);
  assert.equal(countByCard.get(9), 12);
});

test('buildTwelveToneMatrix & analyzeHexachordalCombinatoriality verify invariants across classic rows', () => {
  for (const preset of SERIAL_ROW_PRESETS) {
    const mat = buildTwelveToneMatrix(preset.row);
    assert.equal(mat.matrix.length, 12);
    const diagRoot = mat.matrix[0][0];

    for (let r = 0; r < 12; r++) {
      assert.equal(new Set(mat.matrix[r]).size, 12, 'Every P row must contain all 12 pitch classes');
      assert.equal(mat.matrix[r][r], diagRoot, 'Main diagonal must remain invariant on P0[0]');
      const col = mat.matrix.map(row => row[r]);
      assert.equal(new Set(col).size, 12, 'Every I column must contain all 12 pitch classes');
    }
  }

  // Webern Op. 24 is hexachordally all-combinatorial
  const webern = SERIAL_ROW_PRESETS.find(p => p.id === 'webern_op24')!;
  const comb = analyzeHexachordalCombinatoriality(webern.row);
  assert.equal(comb.iCombinatorial, true);
  assert.equal(comb.pCombinatorial, true);
});

test('MESSIAEN_MODES_CATALOG transposition closure and non-retrogradable rhythms match proofs', () => {
  const expectedCounts: Record<number, number> = {
    1: 2,
    2: 3,
    3: 4,
    4: 6,
    5: 6,
    6: 6,
    7: 6
  };
  for (const m of MESSIAEN_MODES_CATALOG) {
    assert.equal(
      computeMessiaenDistinctTranspositions(m.modeNumber),
      expectedCounts[m.modeNumber]
    );
  }

  assert.equal(isNonRetrogradableRhythm([1, 2, 3, 2, 1]), true);
  assert.equal(isNonRetrogradableRhythm([1, 2, 3]), false);
});

test('computeBartokAxisMap & generateAtonalCellDrill partition 12 PCs cleanly', () => {
  const axes = computeBartokAxisMap(0);
  const all12 = new Set([...axes.tonicAxis, ...axes.dominantAxis, ...axes.subdominantAxis]);
  assert.equal(all12.size, 12);

  const drill = generateAtonalCellDrill(2);
  assert.equal(drill.options.length, 4);
  assert.ok(drill.options.includes(drill.correctOption));
});
