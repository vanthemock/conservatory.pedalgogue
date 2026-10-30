import test from 'node:test';
import assert from 'node:assert/strict';
import {
  OFFLINE_TOAST_DURATION_MS,
  PWA_CORE_ASSET_URLS,
  detectPlatformInstallGuide,
  getOfflineCacheSummary,
  resolveOfflineIndicatorPhase,
} from '../pwaHelpers';

test('detectPlatformInstallGuide identifies Android Chrome accurately', () => {
  const guide = detectPlatformInstallGuide(
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
    false
  );
  assert.equal(guide.platform, 'android-chrome');
  assert.ok(guide.headline.includes('Android'));
  assert.equal(guide.iframeNote, null);
});

test('detectPlatformInstallGuide identifies iOS Safari and includes iframe tip when embedded', () => {
  const guide = detectPlatformInstallGuide(
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
    true
  );
  assert.equal(guide.platform, 'ios-safari');
  assert.ok(guide.steps.some(s => s.includes('Add to Home Screen')));
  assert.ok(guide.iframeNote && guide.iframeNote.includes('standalone app URL'));
});

test('detectPlatformInstallGuide identifies Desktop Chrome', () => {
  const guide = detectPlatformInstallGuide(
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
    false
  );
  assert.equal(guide.platform, 'desktop-chrome');
  assert.ok(guide.headline.includes('Chrome'));
});

test('getOfflineCacheSummary reports offline-active when browser is offline', () => {
  const summary = getOfflineCacheSummary(12, true, false);
  assert.equal(summary.status, 'offline-active');
  assert.equal(summary.badgeLabel, 'Offline Mode Active');
  assert.ok(summary.detailText.includes('12 resources'));
});

test('getOfflineCacheSummary reports ready when service worker or cache has entries', () => {
  const summary = getOfflineCacheSummary(8, true, true);
  assert.equal(summary.status, 'ready');
  assert.equal(summary.badgeLabel, 'Offline Ready');
});

test('PWA_CORE_ASSET_URLS contains manifest and required icon sizes', () => {
  assert.ok(PWA_CORE_ASSET_URLS.includes('/pwa-192x192.png'));
  assert.ok(PWA_CORE_ASSET_URLS.includes('/pwa-512x512.png'));
  assert.ok(PWA_CORE_ASSET_URLS.includes('/pwa-maskable-512x512.png'));
  assert.ok(PWA_CORE_ASSET_URLS.includes('/apple-touch-icon.png'));
});

test('resolveOfflineIndicatorPhase shows toast for 2.4s then collapses to compact badge', () => {
  assert.equal(OFFLINE_TOAST_DURATION_MS, 2400);
  assert.equal(resolveOfflineIndicatorPhase(true, 0), 'hidden');
  assert.equal(resolveOfflineIndicatorPhase(false, 0), 'toast');
  assert.equal(resolveOfflineIndicatorPhase(false, 2399), 'toast');
  assert.equal(resolveOfflineIndicatorPhase(false, 2400), 'badge');
  assert.equal(resolveOfflineIndicatorPhase(false, 500, true), 'badge');
});

