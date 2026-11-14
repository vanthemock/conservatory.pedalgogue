import { WorkstationMode } from '../types/pedalSteel';

export type StudioTier = 'essentials' | 'pro';

export type TopJobGroupId = 'explore' | 'workshop' | 'practice' | 'write';

export interface TopJobGroupMeta {
  id: TopJobGroupId;
  label: string;
  icon: string;
  summary: string;
  subModes: Array<{
    id: WorkstationMode;
    label: string;
  }>;
}

export const STUDIO_TIER_STORAGE_KEY = 'pg_studio_tier';
export const MIDI_AUTOCONNECT_STORAGE_KEY = 'pg_midi_autoconnect';

export const JOB_GROUPS: TopJobGroupMeta[] = [
  {
    id: 'explore',
    label: 'Explore',
    icon: '🔍',
    summary: 'Find any chord or scale on your neck.',
    subModes: [
      { id: 'chord', label: 'Chords' },
      { id: 'scale', label: 'Scales' },
    ],
  },
  {
    id: 'workshop',
    label: 'Workshop',
    icon: '🧪',
    summary: 'Identify any grip or connect chord changes.',
    subModes: [
      { id: 'gripanalyzer', label: 'Grip Lab' },
      { id: 'progression', label: 'Progression' },
    ],
  },
  {
    id: 'practice',
    label: 'Practice',
    icon: '🎯',
    summary: 'Quiz your neck, ears, and right hand.',
    subModes: [
      { id: 'quiz', label: 'Trainer' },
      { id: 'righthand', label: 'Picking Drills' },
    ],
  },
  {
    id: 'write',
    label: 'Write',
    icon: '✍️',
    summary: 'Write Nashville number charts or pedal steel tab.',
    subModes: [
      { id: 'nnschart', label: 'Chart Writer' },
      { id: 'tabwriter', label: 'Tab Writer' },
    ],
  },
];

export const EMPTY_STATE_COPY = {
  gripanalyzer: 'Tap any 2–4 strings on the neck above to name your chord.',
  progression: "Pick a preset or type chords like 'C Am Dm G7' to map the smoothest bar path.",
  tabwriter: 'Pick a note length, then tap strings on the neck—or click any tab box and type a fret number.',
} as const;

export function normalizeStudioTier(tier?: string | null): StudioTier {
  return tier === 'pro' ? 'pro' : 'essentials';
}

export function getStoredStudioTier(storage?: Pick<Storage, 'getItem'> | null): StudioTier {
  try {
    const store = storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!store) return 'essentials';
    return normalizeStudioTier(store.getItem(STUDIO_TIER_STORAGE_KEY));
  } catch {
    return 'essentials';
  }
}

export function getActiveJobGroupForMode(mode: WorkstationMode): TopJobGroupMeta {
  return (
    JOB_GROUPS.find((group) => group.subModes.some((sub) => sub.id === mode)) || JOB_GROUPS[0]
  );
}

export function applyStudioTier(
  tier: string,
  silent = false,
  options?: {
    onSetFretboardSpan?: (frets: number) => void;
    onToast?: (msg: string) => void;
    doc?: Document | null;
    storage?: Pick<Storage, 'setItem'> | null;
  }
): StudioTier {
  const normalized: StudioTier = normalizeStudioTier(tier);
  const doc = options?.doc ?? (typeof document !== 'undefined' ? document : null);
  const store = options?.storage ?? (typeof localStorage !== 'undefined' ? localStorage : null);

  if (doc?.body) {
    doc.body.setAttribute('data-studio-tier', normalized);
  }
  try {
    store?.setItem(STUDIO_TIER_STORAGE_KEY, normalized);
  } catch {
    // ignore storage errors
  }

  if (doc) {
    doc.querySelectorAll('[data-set-studio-tier]').forEach((btn) => {
      const isSelected = btn.getAttribute('data-set-studio-tier') === normalized;
      btn.classList.toggle('is-active', isSelected);
      btn.setAttribute('aria-pressed', String(isSelected));
    });
  }

  const setSpan =
    options?.onSetFretboardSpan ??
    (typeof window !== 'undefined' ? (window as any).setFretboardSpan : undefined);
  if (normalized === 'essentials' && typeof setSpan === 'function') {
    setSpan(12);
  }

  if (!silent) {
    const notify =
      options?.onToast ??
      (typeof window !== 'undefined' ? (window as any).showToast : undefined);
    const message =
      normalized === 'pro'
        ? '🎛️ Pro Studio unlocked — all 31 chord types, 24 frets, voicing filters & composer tools visible'
        : '✨ Essentials view active — clean everyday controls (switch to Pro Studio anytime)';
    if (typeof notify === 'function') {
      notify(message);
    } else if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      window.dispatchEvent(
        new CustomEvent('pedalgogue:studio-tier-changed', {
          detail: { tier: normalized, message },
        })
      );
    }
  }

  if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
    window.dispatchEvent(
      new CustomEvent('pedalgogue:studio-tier-sync', {
        detail: { tier: normalized },
      })
    );
  }

  return normalized;
}

export function initStudioExperienceTiering(options?: {
  onSetFretboardSpan?: (frets: number) => void;
  onToast?: (msg: string) => void;
}): StudioTier {
  const savedTier = getStoredStudioTier();
  applyStudioTier(savedTier, true, options);

  if (typeof window !== 'undefined') {
    (window as any).applyStudioTier = (tier: string, silent = false) =>
      applyStudioTier(tier, silent, options);
    (window as any).connectMidiOnUserClick = connectMidiOnUserClick;
  }

  return savedTier;
}

export async function connectMidiOnUserClick(): Promise<MIDIAccess | null> {
  if (typeof navigator === 'undefined' || typeof navigator.requestMIDIAccess !== 'function') {
    const notify = typeof window !== 'undefined' ? (window as any).showToast : undefined;
    notify?.('WebMIDI is not supported in this browser');
    return null;
  }
  try {
    const midiAccess = await navigator.requestMIDIAccess({ sysex: false });
    try {
      localStorage.setItem(MIDI_AUTOCONNECT_STORAGE_KEY, '1');
    } catch {
      // ignore
    }
    const notify = typeof window !== 'undefined' ? (window as any).showToast : undefined;
    notify?.('🎹 MIDI controller connected');
    return midiAccess;
  } catch {
    const notify = typeof window !== 'undefined' ? (window as any).showToast : undefined;
    notify?.('MIDI access declined');
    return null;
  }
}
