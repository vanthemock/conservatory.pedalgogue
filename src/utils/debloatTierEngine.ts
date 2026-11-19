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

export const PRO_ONLY_SELECTORS_V3_4 = [
  // 1. Global Header & Neck (Only deep diagnostics/shortcuts hidden in Essentials)
  '#btnCommandPaletteKbd',          // ⌘K power search
  '#btnHeaderMidiQuick',            // MIDI status pill (stays in ⚙ Studio menu)
  '#pedalBayTemperamentBadge',      // ET 440Hz / Sweetened micro-offset toggle
  '#pedalBayGlissToggle',           // Gliss ON/OFF synth tweak (stays in ⚙ Studio)

  // 2. Chords (Keep 6, 9, dim7, +More, Fret Lookup, and Filters button VISIBLE in Essentials!)
  '#chordDiatonicKeyBar',           // Secondary Key-of-C Diatonic filter bar
  '#filterSectionVoicingTaxonomy14', // 14-type academic jazz voicing taxonomy inside Filters

  // 3. Scales (Keep ALL 5 scale sub-modes & scale dropdown VISIBLE in Essentials!)
  '#scaleDegreeBitmaskBar',         // Raw 1-2-3-4-5-6-7 degree bitmask filter row

  // 4. Grip Lab (Keep Implied Bass, -1/+1 Fret, +Tab/+Chart & Match Cards VISIBLE in Essentials!)
  '#gripQueueDrawerWrapper',        // Multi-slot Grip Comparison Queue scratchpad

  // 5. Progression Lab (Keep Fret Zone & Parser VISIBLE in Essentials!)
  '#progVoicingTaxonomySelect',     // 14-type academic voicing dropdown
  '#progAutoTieCheckboxWrap',       // Auto-Tie in Tab micro-option

  // 6. Trainer (Keep Applied Steel, Ear Easy/Classic, Blitz & Proficiency Stats VISIBLE!)
  '[data-trainer-tab="custom"]',    // Custom & Programs matrix builder

  // 7. Tab Writer (Keep Slide/Bend/Rel/Tie, Stack/Auto-Adv, Carry, Morph, Load .MID VISIBLE!)
  '#tabVoicesLayerBar',             // Multi-voice polyphonic V1-V4 engraving strip
  '#tabSamplesAndTimingBtn',        // Micro-timing & sample offset modal
  '#tabRawScrollLayoutGroup',       // Raw / Scroll debug layout pills
] as const;

export function removeConfusingMobilePedalsDropdown(doc?: Document | null): void {
  const targetDoc = doc ?? (typeof document !== 'undefined' ? document : null);
  if (!targetDoc) return;

  // 1. Remove any "Pedals" dropdown/popover trigger sitting next to Root & Harmony pills
  targetDoc
    .querySelectorAll(
      '#mobilePedalsDropdownBtn, [data-mobile-sheet="pedals"], [data-mobile-dropdown="pedals"], .mobile-pedals-pill'
    )
    .forEach((el) => el.remove());

  // Fallback text-match cleanup inside the Root/Harmony mobile pill bar
  targetDoc
    .querySelectorAll('.mobile-harmony-bar button, #mobileBottomShell button')
    .forEach((btn) => {
      const label = (btn.textContent || '').trim();
      if (/^Pedals\b/i.test(label) && !btn.classList.contains('pedal-btn')) {
        btn.remove();
      }
    });
}

export function rebalanceEssentialsVisibility(doc?: Document | null): void {
  const targetDoc = doc ?? (typeof document !== 'undefined' ? document : null);
  if (!targetDoc) return;

  targetDoc.querySelectorAll('.pg-pro-only').forEach((el) => {
    if (!el.hasAttribute('data-pg-keep-pro')) {
      el.classList.remove('pg-pro-only');
    }
  });

  PRO_ONLY_SELECTORS_V3_4.forEach((selector) => {
    targetDoc.querySelectorAll(selector).forEach((el) => {
      el.classList.add('pg-pro-only');
    });
  });

  targetDoc.querySelectorAll('[data-fret-span="24"]').forEach((btn) => {
    btn.classList.remove('pg-pro-only');
  });

  removeConfusingMobilePedalsDropdown(targetDoc);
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
    rebalanceEssentialsVisibility(doc);
    doc.querySelectorAll('[data-set-studio-tier]').forEach((btn) => {
      const isSelected = btn.getAttribute('data-set-studio-tier') === normalized;
      btn.classList.toggle('is-active', isSelected);
      btn.setAttribute('aria-pressed', String(isSelected));
    });
  }

  if (!silent) {
    const notify =
      options?.onToast ??
      (typeof window !== 'undefined' ? (window as any).showToast : undefined);
    const message =
      normalized === 'pro'
        ? '🎛️ Pro Studio unlocked — deep 14-type voicing taxonomy, Barry Harris 6th-Dim, multi-voice V1–V4 tab & shortcuts visible'
        : '✨ Essentials view active — full musical controls with clean progressive disclosure';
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
    (window as any).rebalanceEssentialsVisibility = () => rebalanceEssentialsVisibility();
    (window as any).removeConfusingMobilePedalsDropdown = () =>
      removeConfusingMobilePedalsDropdown();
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
