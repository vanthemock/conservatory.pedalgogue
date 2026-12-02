import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COPEDENT_PRESETS,
  DEFAULT_C6_COPEDENT,
  DEFAULT_E9_COPEDENT,
  DEFAULT_LAP_COPEDENT,
  DEFAULT_U12_COPEDENT,
  E9_EXCLUSIVITY
} from '../../constants/copedents';
import { PedalSteelGuitar } from '../musicTheory';
import {
  buildCompactStudioSharePayload,
  decodeStudioSharePayload,
  decodeStudioSharePayloadAsync,
  encodeStudioSharePayload,
  encodeStudioSharePayloadCompressed,
  resolveSharedCopedentMap,
  StudioSharePayload
} from '../studioShareCodec';
import { NnsChartDocument } from '../../types/pedalSteel';

test('encodeStudioSharePayload and decodeStudioSharePayload round-trip UTF-8 payloads and legacy hashes', () => {
  const payload: StudioSharePayload = {
    v: 3,
    n: 'e9',
    m: 'tabwriter',
    r: 'B♭',
    ct: '7alt',
    st: 'ionian',
    bf: 'any',
    sl: true,
    hf: 7,
    act: { A: true, B: true },
    tw: {
      title: 'C6° Δ7 — F♯m7 → E♭9 🎸',
      bpm: 112,
      timeSig: '4/4',
      steps: []
    }
  };

  const encoded = encodeStudioSharePayload(payload);
  assert.equal(/[+/=]/.test(encoded), false); // URL-safe base64 without padding

  const decoded = decodeStudioSharePayload(`#studio=${encoded}`);
  assert.deepEqual(decoded, payload);

  // Legacy encoder format: btoa(unescape(encodeURIComponent(jsonStr)))
  const json = JSON.stringify(payload);
  const legacyBytes = new TextEncoder().encode(json);
  let legacyBinary = '';
  legacyBytes.forEach(b => {
    legacyBinary += String.fromCharCode(b);
  });
  const legacyEncoded = btoa(legacyBinary);
  assert.deepEqual(decodeStudioSharePayload(`#studio=${legacyEncoded}`), payload);
});

test('buildCompactStudioSharePayload omits unmodified stock copedents and restores presets and custom overrides', () => {
  const baseMap = {
    c6: DEFAULT_C6_COPEDENT,
    e9: DEFAULT_E9_COPEDENT,
    u12: DEFAULT_U12_COPEDENT,
    lap: DEFAULT_LAP_COPEDENT
  };

  const customE9 = {
    ...DEFAULT_E9_COPEDENT,
    openStrings: [...DEFAULT_E9_COPEDENT.openStrings]
  };
  customE9.openStrings[0] = 'G4';

  const payload = buildCompactStudioSharePayload({
    currentNeck: 'e9',
    activeMode: 'chord',
    rootNote: 'G',
    chordType: 'M',
    scaleType: 'ionian',
    bassFilter: 'any',
    includeSlants: false,
    highlightedFret: 3,
    selectedPresetKeys: {
      c6: 'c6_hughey',
      e9: 'custom',
      u12: 'u12_default',
      lap: 'lap_6_c6_std'
    },
    copedentMap: {
      ...baseMap,
      e9: customE9
    },
    actuated: { A: true },
    selectedGripStrings: {},
    progressionSlots: [],
    tabWriter: { title: 'Test', bpm: 100, timeSig: '4/4', steps: [] }
  });

  assert.equal(payload.c6, undefined);
  assert.equal(payload.u12, undefined);
  assert.equal(payload.lap, undefined);
  assert.ok(payload.e9);
  assert.equal(payload.e9.openStrings[0], 'G4');

  const restored = resolveSharedCopedentMap(payload, baseMap, COPEDENT_PRESETS);
  assert.equal(restored.e9.openStrings[0], 'G4');
  assert.deepEqual(restored.c6, COPEDENT_PRESETS.c6_hughey.data);
  assert.deepEqual(restored.u12, baseMap.u12);
});

test('PedalSteelGuitar computeToggledActuatedState and withActuatedState avoid in-place mutation', () => {
  const basePsg = new PedalSteelGuitar(DEFAULT_E9_COPEDENT, E9_EXCLUSIVITY);
  const nextAct = basePsg.computeToggledActuatedState('A');
  const nextPsg = basePsg.withActuatedState(nextAct);

  assert.deepEqual(basePsg.actuated, {});
  assert.equal(nextPsg.actuated.A, true);
  assert.equal(basePsg.getNoteAt(4, 0).note?.getNameWithOctave(), 'B3');
  assert.equal(nextPsg.getNoteAt(4, 0).note?.getNameWithOctave(), 'C#4');

  // Exclusivity check: engaging LKL clears LKR without mutating previous instance
  const withLkr = basePsg.withActuatedState({ LKR: true });
  const toggledLkl = withLkr.computeToggledActuatedState('LKL');
  assert.equal(withLkr.actuated.LKR, true);
  assert.equal(toggledLkl.LKL, true);
  assert.equal(toggledLkl.LKR, false);
});

test('v4 compressed studioShareCodec round-trips embedded NnsChartDocument via deflate-raw', async () => {
  const chart: NnsChartDocument = {
    id: 'share_chart_v4',
    title: 'Bandstand Deflate Showcase',
    subtitle: '',
    keyRoot: 'A',
    timeSig: '4/4',
    bpm: 112,
    feelText: 'Shuffle',
    rows: []
  };
  const payload = buildCompactStudioSharePayload({
    currentNeck: 'e9',
    activeMode: 'nnschart',
    rootNote: 'A',
    chordType: 'M',
    scaleType: 'ionian',
    bassFilter: 'any',
    includeSlants: false,
    highlightedFret: 5,
    selectedPresetKeys: {
      c6: 'c6_default',
      e9: 'e9_default',
      u12: 'u12_default',
      lap: 'lap_6_c6_std'
    },
    copedentMap: {
      c6: DEFAULT_C6_COPEDENT,
      e9: DEFAULT_E9_COPEDENT,
      u12: DEFAULT_U12_COPEDENT,
      lap: DEFAULT_LAP_COPEDENT
    },
    actuated: {},
    selectedGripStrings: {},
    progressionSlots: [],
    tabWriter: { title: 'Test', bpm: 100, timeSig: '4/4', steps: [] },
    nnsChart: chart
  });
  assert.equal(payload.v, 4);
  assert.equal(payload.nc?.title, 'Bandstand Deflate Showcase');

  const encoded = await encodeStudioSharePayloadCompressed(payload);
  const decoded = await decodeStudioSharePayloadAsync(`#studio=${encoded}`);
  assert.equal(decoded?.nc?.title, 'Bandstand Deflate Showcase');
  assert.equal(decoded?.nc?.keyRoot, 'A');
});
