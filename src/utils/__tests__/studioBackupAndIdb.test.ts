import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STUDIO_BACKUP_FORMAT,
  buildStudioBackupBundle,
  hydrateStudioStorageFromIdb,
  mirrorStudioStorageToIdb,
  restoreStudioBackupBundle
} from '../studioBackupAndIdb';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    key(i: number) {
      return Array.from(map.keys())[i] ?? null;
    },
    getItem(k: string) {
      return map.get(k) ?? null;
    },
    setItem(k: string, v: string) {
      map.set(k, v);
    }
  };
}

test('buildStudioBackupBundle and restoreStudioBackupBundle filter and round-trip Pedalgogue keys cleanly', () => {
  const src = createMemoryStorage({
    pedalgogue_nns_chart_v2: '{"title":"Honky Tonk Night"}',
    pg_trainer_lifetime_v1: '{"xp":420}',
    unrelated_site_key: 'ignore-me'
  });
  const bundle = buildStudioBackupBundle(src);
  assert.equal(bundle.format, STUDIO_BACKUP_FORMAT);
  assert.equal(Object.keys(bundle.entries).length, 2);
  assert.equal(bundle.entries.unrelated_site_key, undefined);

  const dest = createMemoryStorage();
  const res = restoreStudioBackupBundle(JSON.stringify(bundle), dest);
  assert.equal(res.ok, true);
  assert.equal(res.restoredKeys, 2);
  assert.equal(dest.getItem('pedalgogue_nns_chart_v2'), '{"title":"Honky Tonk Night"}');
});

test('restoreStudioBackupBundle rejects invalid JSON and IndexedDB helpers safely no-op in Node', async () => {
  const res = restoreStudioBackupBundle('{bad json', createMemoryStorage());
  assert.equal(res.ok, false);
  assert.equal(await mirrorStudioStorageToIdb(), false);
  assert.equal(await hydrateStudioStorageFromIdb(), 0);
});
