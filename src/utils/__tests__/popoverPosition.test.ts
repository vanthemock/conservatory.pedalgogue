import test from 'node:test';
import assert from 'node:assert/strict';
import { computeViewportClampedPopoverPosition } from '../popoverPosition';

test('desktop right-aligned header popover aligns cleanly to trigger right edge', () => {
  const res = computeViewportClampedPopoverPosition({
    anchorLeft: 1380,
    anchorRight: 1412,
    preferredWidth: 384,
    viewportWidth: 1440,
    margin: 12,
    preferredAlign: 'right'
  });

  assert.equal(res.width, 384);
  assert.equal(res.viewportLeft, 1028);
  assert.equal(res.viewportRight, 1412);
  assert.equal(res.leftOffset, -352);
});

test('mobile 390px Studio Options button (row 2) does not displace off left edge', () => {
  const res = computeViewportClampedPopoverPosition({
    anchorLeft: 240.5,
    anchorRight: 268.5,
    preferredWidth: 384,
    viewportWidth: 390,
    margin: 12,
    preferredAlign: 'right'
  });

  assert.equal(res.width, 366);
  assert.ok(res.viewportLeft >= 12, `expected viewportLeft >= 12, got ${res.viewportLeft}`);
  assert.ok(res.viewportRight <= 378, `expected viewportRight <= 378, got ${res.viewportRight}`);
  assert.equal(res.viewportLeft, 12);
  assert.equal(res.viewportRight, 378);
});

test('mobile 390px Sound popover centers cleanly inside viewport when neither edge fits', () => {
  const res = computeViewportClampedPopoverPosition({
    anchorLeft: 178,
    anchorRight: 206,
    preferredWidth: 340,
    viewportWidth: 390,
    margin: 12,
    preferredAlign: 'right'
  });

  assert.equal(res.width, 340);
  assert.equal(res.viewportLeft, 25);
  assert.equal(res.viewportRight, 365);
  assert.equal(res.leftOffset, 25 - 178);
});

test('tablet 768px wrapped header row falls back to left alignment when right-align overflows left', () => {
  const res = computeViewportClampedPopoverPosition({
    anchorLeft: 290,
    anchorRight: 320,
    preferredWidth: 384,
    viewportWidth: 768,
    margin: 12,
    preferredAlign: 'right'
  });

  assert.equal(res.width, 384);
  assert.equal(res.viewportLeft, 290);
  assert.equal(res.viewportRight, 674);
  assert.equal(res.leftOffset, 0);
});

test('ultra-narrow 320px viewport shrinks popover width to fit within margins', () => {
  const res = computeViewportClampedPopoverPosition({
    anchorLeft: 210,
    anchorRight: 238,
    preferredWidth: 384,
    viewportWidth: 320,
    margin: 12,
    preferredAlign: 'right'
  });

  assert.equal(res.width, 296);
  assert.equal(res.viewportLeft, 12);
  assert.equal(res.viewportRight, 308);
});
