import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SCALE_TYPES,
  SCALE_DISPLAY_NAMES,
  getScaleDisplayName,
  Scale,
  CHROMATIC_FLAT,
  CHROMATIC_SHARP,
  CHROMATIC_SMART
} from './musicTheory';
import { showStudioToast, STUDIO_TOAST_EVENT } from './studioToast';

describe('Suite-Wide Master Audit Pure Logic Tests', () => {
  it('maps every scale key in SCALE_TYPES to a clean human-readable display name with no raw camelCase leak', () => {
    for (const key of Object.keys(SCALE_TYPES)) {
      const display = getScaleDisplayName(key);
      assert.ok(display.length > 0, `Scale key ${key} must resolve to a non-empty display name`);
      assert.notEqual(display, 'bhMajor6Dim');
      assert.notEqual(display, 'bhMinor6Dim');
      assert.notEqual(display, 'majorPentatonic');
      assert.notEqual(display, 'minorPentatonic');
      assert.ok(SCALE_DISPLAY_NAMES[key], `SCALE_DISPLAY_NAMES should include ${key}`);
    }
    const s = new Scale('C', 'bhMajor6Dim');
    assert.equal(s.typeName, 'Barry Harris Major 6th Diminished');
  });

  it('provides all 12 chromatic root pitch classes in flat, sharp, and smart arrays with single-note labels', () => {
    assert.equal(CHROMATIC_FLAT.length, 12);
    assert.equal(CHROMATIC_SHARP.length, 12);
    assert.equal(CHROMATIC_SMART.length, 12);
    for (const list of [CHROMATIC_FLAT, CHROMATIC_SHARP, CHROMATIC_SMART]) {
      for (const note of list) {
        assert.equal(note.includes('/'), false, `Root pill "${note}" must not contain slash dual labels`);
      }
    }
    assert.ok(CHROMATIC_FLAT.includes('Db'));
    assert.ok(CHROMATIC_SHARP.includes('C#'));
  });

  it('dispatches showStudioToast event when window is available or safely no-ops in node', () => {
    assert.equal(STUDIO_TOAST_EVENT, 'pedalgogue:studio-toast');
    assert.doesNotThrow(() => {
      showStudioToast('🔍 Reverse Fret Lookup — Tap any fret header (0–24) or pedal to scan chords', {
        icon: '🔍',
        duration: 2400
      });
    });
  });
});
