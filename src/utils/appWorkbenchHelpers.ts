import {
  ChordSlot,
  CopedentData,
  GripCandidate,
  NeckType,
  TabNote
} from '../types/pedalSteel';
import { PedalSteelGuitar } from './musicTheory';
import {
  applyPedalChangeToProgressionGrip,
  slideProgressionGripToFret,
  syncSlotChordFromAlteredGrip
} from './workspaceUxEngine';

export const COPEDENT_STORAGE_KEYS: Record<NeckType, string> = {
  c6: 'user_copedent_c6',
  e9: 'user_copedent_e9',
  u12: 'user_copedent_u12',
  lap: 'user_copedent_lap'
};

export function getCopedentStorageKey(neck: NeckType): string {
  return COPEDENT_STORAGE_KEYS[neck] || COPEDENT_STORAGE_KEYS.e9;
}

export function loadStoredCopedent(neck: NeckType, fallback: CopedentData): CopedentData {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(getCopedentStorageKey(neck));
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.openStrings) && parsed.mechanisms) {
          return parsed;
        }
      }
    }
  } catch {
    // Ignore storage / parse errors
  }
  return JSON.parse(JSON.stringify(fallback));
}

export function persistCopedentForNeck(neck: NeckType, data: CopedentData): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(getCopedentStorageKey(neck), JSON.stringify(data));
    }
  } catch {
    // Ignore quota / storage errors
  }
}

export function removeStoredCopedentForNeck(neck: NeckType): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(getCopedentStorageKey(neck));
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Converts a `GripCandidate` into a `TabStep['notes']` map keyed by 0-based string index.
 */
export function gripCandidateToTabNotes(
  entry: GripCandidate,
  psg: PedalSteelGuitar,
  options?: { preserveCustomMeta?: boolean }
): Record<number, TabNote> {
  const preserveCustomMeta = Boolean(options?.preserveCustomMeta);
  const notesMap: Record<number, TabNote> = {};

  (entry.strings || []).forEach((role, sIdx) => {
    if (!role) return;
    const fretForStr =
      entry.stringFrets && entry.stringFrets[sIdx] !== null && entry.stringFrets[sIdx] !== undefined
        ? entry.stringFrets[sIdx]!
        : entry.fret;
    const mechs = (entry.mechList || []).filter(m => psg.pedals[m]?.[sIdx]);
    const d = entry.notesData?.[sIdx] || psg.getNoteAt(sIdx, fretForStr);
    const custom = preserveCustomMeta ? entry.customNoteMeta?.[sIdx] || {} : {};
    notesMap[sIdx] = {
      fret: fretForStr,
      mechs,
      art: custom.art || 'pluck',
      tie: Boolean(custom.tie),
      midi: d?.note?.num || 60
    };
  });

  return notesMap;
}

/**
 * Recomputes an altered Progression Lab slot + frozen grip after a pedal change or fret slide.
 */
export function computeUpdatedProgressionSlot(params: {
  kind: 'pedal' | 'slide';
  targetFret?: number;
  currentGrip: GripCandidate;
  slot: ChordSlot;
  psg: PedalSteelGuitar;
  keyRoot: string;
  prevSlot?: ChordSlot;
  nextSlot?: ChordSlot;
}): {
  nextSlot: ChordSlot;
  nextGrip: GripCandidate;
} {
  const { kind, targetFret = 0, currentGrip, slot, psg, keyRoot, prevSlot, nextSlot } = params;

  const rawGrip =
    kind === 'slide'
      ? slideProgressionGripToFret({
          currentGrip,
          targetFret,
          slot,
          psg,
          keyRoot,
          prevSlot,
          nextSlot
        })
      : applyPedalChangeToProgressionGrip({
          currentGrip,
          slot,
          psg,
          keyRoot,
          prevSlot,
          nextSlot
        });

  const synced = syncSlotChordFromAlteredGrip({
    grip: rawGrip,
    slot,
    psg,
    keyRoot,
    prevSlot,
    nextSlot
  });

  return {
    nextSlot: synced.nextSlot,
    nextGrip: synced.nextGrip
  };
}
