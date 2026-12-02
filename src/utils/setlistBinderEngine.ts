import { NnsChartDocument } from '../types/pedalSteel';

export const STORAGE_KEY_NNS_SETLISTS = 'pedalgogue_nns_setlists_v1';

export interface NnsSetlistItem {
  id: string;
  chartId: string;
  titleSnapshot: string;
  gigKeyOverride?: string;
  gigBpmOverride?: number;
  cueNote?: string;
}

export interface NnsSetlist {
  id: string;
  name: string;
  updatedAt: number;
  items: NnsSetlistItem[];
}

export function createSetlist(name: string): NnsSetlist {
  return {
    id: `set_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name: (name || 'Untitled Setlist').trim() || 'Untitled Setlist',
    updatedAt: Date.now(),
    items: []
  };
}

export function addChartToSetlist(
  setlist: NnsSetlist,
  chart: Pick<NnsChartDocument, 'id' | 'title'>,
  gigKeyOverride?: string
): NnsSetlist {
  const newItem: NnsSetlistItem = {
    id: `sitem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    chartId: chart.id,
    titleSnapshot: chart.title || 'Untitled Chart',
    gigKeyOverride: gigKeyOverride?.trim() || undefined
  };
  return {
    ...setlist,
    updatedAt: Date.now(),
    items: [...setlist.items, newItem]
  };
}

export function removeSetlistItem(setlist: NnsSetlist, itemId: string): NnsSetlist {
  return {
    ...setlist,
    updatedAt: Date.now(),
    items: setlist.items.filter(item => item.id !== itemId)
  };
}

export function moveSetlistItem(setlist: NnsSetlist, itemId: string, dir: -1 | 1): NnsSetlist {
  const idx = setlist.items.findIndex(item => item.id === itemId);
  if (idx < 0) return setlist;
  const targetIdx = idx + dir;
  if (targetIdx < 0 || targetIdx >= setlist.items.length) return setlist;
  const next = [...setlist.items];
  const [picked] = next.splice(idx, 1);
  next.splice(targetIdx, 0, picked);
  return {
    ...setlist,
    updatedAt: Date.now(),
    items: next
  };
}

export function stepSetlistIndex(setlist: NnsSetlist | null | undefined, currentIdx: number, delta: -1 | 1): number {
  if (!setlist || setlist.items.length === 0) return 0;
  const total = setlist.items.length;
  const safeCur = Math.max(0, Math.min(total - 1, currentIdx));
  return Math.max(0, Math.min(total - 1, safeCur + delta));
}

/**
 * Returns a non-destructive cloned view of `chartDoc` with per-gig Key/BPM overrides applied.
 */
export function applySetlistGigOverrides(
  chartDoc: NnsChartDocument,
  item?: Pick<NnsSetlistItem, 'gigKeyOverride' | 'gigBpmOverride'> | null
): NnsChartDocument {
  const copy: NnsChartDocument = JSON.parse(JSON.stringify(chartDoc));
  if (!item) return copy;
  if (item.gigKeyOverride && item.gigKeyOverride.trim()) {
    copy.keyRoot = item.gigKeyOverride.trim();
  }
  if (typeof item.gigBpmOverride === 'number' && Number.isFinite(item.gigBpmOverride)) {
    copy.bpm = Math.max(40, Math.min(240, item.gigBpmOverride));
  }
  return copy;
}

/**
 * Maps Bluetooth foot-pedal turners (AirTurn / PageFlip send PageUp/PageDown/Arrows)
 * while ignoring keystrokes when typing in an input, textarea, or select.
 */
export function resolveBandstandPedalAction(key: string, isEditableTarget: boolean): 'next' | 'prev' | null {
  if (isEditableTarget) return null;
  if (key === 'PageDown' || key === 'ArrowRight') return 'next';
  if (key === 'PageUp' || key === 'ArrowLeft') return 'prev';
  return null;
}
