import {
  ChordSlot,
  CopedentData,
  CopedentPreset,
  NeckType,
  TabStep,
  WorkstationMode
} from '../types/pedalSteel';

export interface StudioSharePayload {
  v: number;
  n?: NeckType;
  m?: WorkstationMode;
  r?: string;
  ct?: string;
  st?: string;
  bf?: string;
  sl?: boolean;
  hf?: number;
  pk?: Partial<Record<NeckType, string>>;
  c6?: CopedentData;
  e9?: CopedentData;
  u12?: CopedentData;
  lap?: CopedentData;
  act?: Record<string, boolean>;
  ga?: Record<number, number>;
  pr?: ChordSlot[];
  tw?: {
    title?: string;
    bpm?: number;
    timeSig?: string;
    steps?: TabStep[];
  };
}

const NECKS: readonly NeckType[] = ['c6', 'e9', 'u12', 'lap'];

function bytesToBase64Url(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64ToBytes(rawBase64: string): Uint8Array {
  const normalized = rawBase64.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLen);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Encodes a shared studio payload using standard UTF-8 `TextEncoder` + URL-safe Base64.
 */
export function encodeStudioSharePayload(payload: StudioSharePayload): string {
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  return bytesToBase64Url(bytes);
}

/**
 * Decodes either URL-safe Base64 (`TextEncoder`) or legacy `btoa(unescape(encodeURIComponent(...)))`
 * `#studio=` payloads back into `StudioSharePayload`.
 */
export function decodeStudioSharePayload(encoded: string): StudioSharePayload | null {
  try {
    if (!encoded) return null;
    const token = encoded.startsWith('#studio=')
      ? encoded.slice(8)
      : encoded.startsWith('studio=')
      ? encoded.slice(7)
      : encoded;
    if (!token) return null;
    const bytes = base64ToBytes(token.trim());
    const jsonStr = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed as StudioSharePayload;
  } catch {
    return null;
  }
}

/**
 * Builds a compact `#studio=` payload, only embedding full copedent tables for necks
 * modified to `'custom'` while referencing stock presets by key in `pk`.
 */
export function buildCompactStudioSharePayload(params: {
  currentNeck: NeckType;
  activeMode: WorkstationMode;
  rootNote: string;
  chordType: string;
  scaleType: string;
  bassFilter: string;
  includeSlants: boolean;
  highlightedFret: number;
  selectedPresetKeys: Record<NeckType, string>;
  copedentMap: Record<NeckType, CopedentData>;
  actuated: Record<string, boolean>;
  selectedGripStrings: Record<number, number>;
  progressionSlots: ChordSlot[];
  tabWriter: {
    title: string;
    bpm: number;
    timeSig: string;
    steps: TabStep[];
  };
}): StudioSharePayload {
  const payload: StudioSharePayload = {
    v: 3,
    n: params.currentNeck,
    m: params.activeMode,
    r: params.rootNote,
    ct: params.chordType,
    st: params.scaleType,
    bf: params.bassFilter,
    sl: params.includeSlants,
    hf: params.highlightedFret,
    pk: { ...params.selectedPresetKeys },
    act: params.actuated,
    ga: params.selectedGripStrings,
    pr: params.progressionSlots,
    tw: {
      title: params.tabWriter.title,
      bpm: params.tabWriter.bpm,
      timeSig: params.tabWriter.timeSig,
      steps: params.tabWriter.steps
    }
  };

  for (const neck of NECKS) {
    if (params.selectedPresetKeys[neck] === 'custom') {
      payload[neck] = params.copedentMap[neck];
    }
  }

  return payload;
}

function isValidCopedentData(val: unknown): val is CopedentData {
  return Boolean(
    val &&
      typeof val === 'object' &&
      Array.isArray((val as CopedentData).openStrings) &&
      (val as CopedentData).mechanisms
  );
}

/**
 * Restores a `Record<NeckType, CopedentData>` from either custom embedded copedents or stock `pk` keys.
 */
export function resolveSharedCopedentMap(
  data: StudioSharePayload,
  currentCopedentMap: Record<NeckType, CopedentData>,
  presets: Record<string, CopedentPreset>
): Record<NeckType, CopedentData> {
  const nextMap: Record<NeckType, CopedentData> = { ...currentCopedentMap };

  for (const neck of NECKS) {
    const embedded = data[neck];
    if (isValidCopedentData(embedded)) {
      nextMap[neck] = embedded;
      continue;
    }
    const presetKey = data.pk?.[neck];
    const preset = presetKey ? presets[presetKey] : undefined;
    if (preset && preset.neck === neck) {
      nextMap[neck] = JSON.parse(JSON.stringify(preset.data)) as CopedentData;
    }
  }

  return nextMap;
}
