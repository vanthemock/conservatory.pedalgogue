import test from 'node:test';
import assert from 'node:assert/strict';
import {
  JOB_GROUPS,
  EMPTY_STATE_COPY,
  PRO_ONLY_SELECTORS_V3_4,
  normalizeStudioTier,
  getStoredStudioTier,
  getActiveJobGroupForMode,
  applyStudioTier,
  removeConfusingMobilePedalsDropdown,
} from '../debloatTierEngine';

test('normalizeStudioTier defaults to essentials for first-time visitors', () => {
  assert.equal(normalizeStudioTier(undefined), 'essentials');
  assert.equal(normalizeStudioTier(null), 'essentials');
  assert.equal(normalizeStudioTier(''), 'essentials');
  assert.equal(normalizeStudioTier('essentials'), 'essentials');
  assert.equal(normalizeStudioTier('pro'), 'pro');
});

test('getStoredStudioTier reads from storage and falls back to essentials', () => {
  const emptyStorage = { getItem: () => null };
  assert.equal(getStoredStudioTier(emptyStorage), 'essentials');

  const proStorage = { getItem: (k: string) => (k === 'pg_studio_tier' ? 'pro' : null) };
  assert.equal(getStoredStudioTier(proStorage), 'pro');
});

test('JOB_GROUPS maps all 8 workstation modes into 4 clear top-level jobs with 2 sub-modes each', () => {
  assert.equal(JOB_GROUPS.length, 4);
  assert.deepEqual(
    JOB_GROUPS.map((g) => g.id),
    ['explore', 'workshop', 'practice', 'write']
  );

  for (const group of JOB_GROUPS) {
    assert.equal(group.subModes.length, 2);
  }

  assert.equal(getActiveJobGroupForMode('chord').id, 'explore');
  assert.equal(getActiveJobGroupForMode('scale').id, 'explore');
  assert.equal(getActiveJobGroupForMode('gripanalyzer').id, 'workshop');
  assert.equal(getActiveJobGroupForMode('progression').id, 'workshop');
  assert.equal(getActiveJobGroupForMode('quiz').id, 'practice');
  assert.equal(getActiveJobGroupForMode('righthand').id, 'practice');
  assert.equal(getActiveJobGroupForMode('nnschart').id, 'write');
  assert.equal(getActiveJobGroupForMode('tabwriter').id, 'write');
});

test('applyStudioTier updates storage, preserves user fret span choice, and emits toast when not silent', () => {
  const stored: Record<string, string> = {};
  let spanSetTo: number | null = null;
  let lastToast: string | null = null;

  const tier1 = applyStudioTier('essentials', false, {
    storage: {
      setItem: (k, v) => {
        stored[k] = v;
      },
    },
    onSetFretboardSpan: (frets) => {
      spanSetTo = frets;
    },
    onToast: (msg) => {
      lastToast = msg;
    },
  });

  assert.equal(tier1, 'essentials');
  assert.equal(stored.pg_studio_tier, 'essentials');
  assert.equal(spanSetTo, null);
  assert.ok(String(lastToast).includes('Essentials view active'));

  const tier2 = applyStudioTier('pro', false, {
    storage: {
      setItem: (k, v) => {
        stored[k] = v;
      },
    },
    onSetFretboardSpan: (frets) => {
      spanSetTo = frets;
    },
    onToast: (msg) => {
      lastToast = msg;
    },
  });

  assert.equal(tier2, 'pro');
  assert.equal(stored.pg_studio_tier, 'pro');
  assert.equal(spanSetTo, null);
  assert.ok(String(lastToast).includes('Pro Studio unlocked'));
});

test('PRO_ONLY_SELECTORS_V3_4 restricts only niche/academic controls rather than core steel mechanics', () => {
  assert.ok(PRO_ONLY_SELECTORS_V3_4.includes('#btnCommandPaletteKbd'));
  assert.ok(PRO_ONLY_SELECTORS_V3_4.includes('#filterSectionVoicingTaxonomy14'));
  assert.ok(PRO_ONLY_SELECTORS_V3_4.includes('#scaleDegreeBitmaskBar'));
  assert.ok(PRO_ONLY_SELECTORS_V3_4.includes('#tabVoicesLayerBar'));
  assert.equal(PRO_ONLY_SELECTORS_V3_4.includes('#btnEditCopedent' as any), false);
});

test('removeConfusingMobilePedalsDropdown removes mobile Pedals dropdown triggers while preserving .pedal-btn elements', () => {
  const removedIds: string[] = [];
  const explicitTrigger = { id: 'mobilePedalsDropdownBtn', remove: () => removedIds.push('mobilePedalsDropdownBtn') };
  const harmonyPedalsBtn = {
    textContent: 'Pedals (Open) ▾',
    classList: { contains: () => false },
    remove: () => removedIds.push('harmonyPedalsBtn'),
  };
  const realPedalBtn = {
    textContent: 'Pedals P5',
    classList: { contains: (cls: string) => cls === 'pedal-btn' },
    remove: () => removedIds.push('realPedalBtn'),
  };

  const fakeDoc = {
    querySelectorAll: (sel: string) => {
      if (sel.includes('#mobilePedalsDropdownBtn')) return [explicitTrigger];
      if (sel.includes('.mobile-harmony-bar button')) return [harmonyPedalsBtn, realPedalBtn];
      return [];
    },
  } as unknown as Document;

  removeConfusingMobilePedalsDropdown(fakeDoc);
  assert.deepEqual(removedIds, ['mobilePedalsDropdownBtn', 'harmonyPedalsBtn']);
});

test('EMPTY_STATE_COPY provides exact plain-English 1-line prompts', () => {
  assert.equal(
    EMPTY_STATE_COPY.gripanalyzer,
    'Tap any 2–4 strings on the neck above to name your chord.'
  );
  assert.equal(
    EMPTY_STATE_COPY.progression,
    "Pick a preset or type chords like 'C Am Dm G7' to map the smoothest bar path."
  );
  assert.equal(
    EMPTY_STATE_COPY.tabwriter,
    'Pick a note length, then tap strings on the neck—or click any tab box and type a fret number.'
  );
});
