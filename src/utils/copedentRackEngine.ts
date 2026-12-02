import { PedalSteelGuitar } from './musicTheory';

export type KneeLeverSlotZone =
  | 'leftOfLkl'
  | 'lkl'
  | 'lkv'
  | 'lkr'
  | 'rightOfLkr'
  | 'leftOfRkl'
  | 'rkl'
  | 'rkv'
  | 'rkr'
  | 'rightOfRkr';

export type KneeSwingDirection = 'left' | 'right' | 'vertical_left' | 'vertical_right';

export type MechanismActuationState = 'off' | 'half' | 'full';

export interface RackMechanismItem {
  /** Base physical identifier (e.g. 'A', 'P5', 'LKL', 'RKR', 'LKL2') */
  baseId: string;
  /** Clean display label on the pedal or knee paddle */
  displayLabel: string;
  /** Short pedal index or code ('A', 'B', 'C', '1'..'10', or lever code) */
  shortCode: string;
  /** Kind of physical changer control */
  kind: 'pedal' | 'lever';
  /** Whether this physical pedal/lever has a mechanical Half-Stop (½) feel point */
  hasHalfStop: boolean;
  /** Underlying mechanism key in psg.pedals for full throw (or single throw) */
  fullMechKey: string;
  /** Underlying mechanism key in psg.pedals for half-stop throw (if hasHalfStop) */
  halfMechKey?: string;
  /** Current actuation state ('off' | 'half' | 'full') */
  actuationState: MechanismActuationState;
  /** Normalized physical travel progress: 0 (rest), 0.5 (half-stop), 1 (full engaged) */
  actuationProgress: 0 | 0.5 | 1;
  /** Concise string pull summary for currently active state (or full state when off) */
  pullSummary: string;
  /** String pull summary at Half-Stop (if hasHalfStop) */
  halfPullSummary?: string;
  /** String pull summary at Full-Stop */
  fullPullSummary: string;
  /** Detailed string pulls for tooltip */
  detailedPulls: { stringNumber: number; semitones: number; halfSemitones?: number }[];
  /** Anatomical knee slot zone (only for kind === 'lever') */
  kneeZone?: KneeLeverSlotZone;
  /** Physical swing direction for animated knee lever paddle */
  swingDirection?: KneeSwingDirection;
  /** Resting rotation angle in degrees */
  restAngleDeg?: number;
  /** Half-stop rotation angle in degrees */
  halfAngleDeg?: number;
  /** Fully engaged rotation angle in degrees */
  fullAngleDeg?: number;
  /** Current animated rotation angle in degrees */
  currentAngleDeg?: number;
}

export interface KneeClusterGroup {
  leftOfLkl: RackMechanismItem[];
  lkl: RackMechanismItem[];
  lkv: RackMechanismItem[];
  lkr: RackMechanismItem[];
  rightOfLkr: RackMechanismItem[];
  leftOfRkl: RackMechanismItem[];
  rkl: RackMechanismItem[];
  rkv: RackMechanismItem[];
  rkr: RackMechanismItem[];
  rightOfRkr: RackMechanismItem[];
}

export interface CopedentMechanicalRack {
  /** Up to 10 floor pedals ordered left-to-right */
  pedals: RackMechanismItem[];
  /** All knee levers ordered left-to-right across Left & Right Knee clusters */
  levers: RackMechanismItem[];
  /** Left knee levers ordered left-to-right: [leftOfLkl, lkl, lkv, lkr, rightOfLkr] */
  leftKneeLevers: RackMechanismItem[];
  /** Right knee levers ordered left-to-right: [leftOfRkl, rkl, rkv, rkr, rightOfRkr] */
  rightKneeLevers: RackMechanismItem[];
  /** Grouped anatomical knee lever zones */
  kneeZones: KneeClusterGroup;
  /** Count of currently engaged physical mechanisms (half or full) */
  engagedCount: number;
  /** Formatted summary of engaged mechanisms (e.g. 'P5 + RKR ½' or 'Open') */
  engagedSummaryLabel: string;
}

export function formatPullArraySummary(arr?: number[], maxItems = 3): string {
  if (!arr || !Array.isArray(arr)) return '';
  const parts: string[] = [];
  arr.forEach((semi, idx) => {
    if (semi !== 0) {
      const arrow = semi > 0 ? '↑' : '↓';
      parts.push(`S${idx + 1}${arrow}`);
    }
  });
  return parts.slice(0, maxItems).join(' ');
}

function hasAnyNonZeroPull(arr?: number[]): boolean {
  if (!arr || !Array.isArray(arr)) return false;
  return arr.some(v => v !== 0);
}

/**
 * Determines whether a base mechanism name in a given copedent is a Floor Pedal or a Knee Lever.
 * Handles standard pedals (A, B, C, D, P1..P10, 1..10) as well as Jeff Newman's pedagogical
 * lettered knee levers (D, E, F, G, X when E/F/X are present).
 */
export function isFloorPedalBaseName(baseId: string, allBaseNames: string[]): boolean {
  const upper = baseId.trim().toUpperCase();
  if (/^P\d+$/i.test(upper) || /^\d+$/.test(upper)) {
    return true;
  }
  if (upper === 'A' || upper === 'B' || upper === 'C') {
    return true;
  }
  if (upper === 'D') {
    // In Jeff Newman's pedagogical chart (e9_newman, u12_newman), D, E, F, G, X are knee levers.
    // In optional 4-pedal E9 presets (DEFAULT_E9_4PEDAL_COPEDENT), D is the 4th floor pedal alongside LKL/LKR.
    const upperSet = new Set(allBaseNames.map(n => n.toUpperCase()));
    const isNewmanLetteredKnees = upperSet.has('E') || upperSet.has('F') || upperSet.has('X');
    return !isNewmanLetteredKnees;
  }
  return false;
}

function getPedalSortOrder(baseId: string, originalIdx: number): number {
  const upper = baseId.trim().toUpperCase();
  if (upper === 'A') return 1;
  if (upper === 'B') return 2;
  if (upper === 'C') return 3;
  if (upper === 'D') return 4;
  const pMatch = upper.match(/^P?(\d+)$/);
  if (pMatch) {
    return parseInt(pMatch[1], 10);
  }
  return 100 + originalIdx;
}

function classifyKneeLeverZone(baseId: string, allLeverBaseNames: string[]): {
  zone: KneeLeverSlotZone;
  swingDirection: KneeSwingDirection;
  restAngleDeg: number;
  halfAngleDeg: number;
  fullAngleDeg: number;
} {
  const upper = baseId.trim().toUpperCase();
  const upperSet = new Set(allLeverBaseNames.map(n => n.trim().toUpperCase()));

  // 1. Extra Left of LKL (e.g. LKLO, LKL2 when LKL or LKL1 exists, LL2 when LL or LL1 exists)
  if (
    upper === 'LKLO' ||
    upper === 'LKL_OUTER' ||
    (upper === 'LKL2' && (upperSet.has('LKL') || upperSet.has('LKL1'))) ||
    (upper === 'LL2' && (upperSet.has('LL') || upperSet.has('LL1'))) ||
    upper === 'LKL3'
  ) {
    return {
      zone: 'leftOfLkl',
      swingDirection: 'left',
      restAngleDeg: 0,
      halfAngleDeg: -21,
      fullAngleDeg: -42
    };
  }

  // 2. Primary LKL (LKL, LKL1, LL, LL1, or Newman 'F')
  if (
    upper === 'LKL' ||
    upper === 'LKL1' ||
    upper === 'LKL2' ||
    upper === 'LL' ||
    upper === 'LL1' ||
    upper === 'LL2' ||
    upper === 'F'
  ) {
    return {
      zone: 'lkl',
      swingDirection: 'left',
      restAngleDeg: 0,
      halfAngleDeg: -21,
      fullAngleDeg: -42
    };
  }

  // 3. Left Knee Vertical (LKV, LKUP, LV, LV1, LV2, VERT, or Newman 'X')
  if (
    upper === 'LKV' ||
    upper === 'LKUP' ||
    upper === 'LV' ||
    upper === 'LV1' ||
    upper === 'LV2' ||
    upper === 'VERT' ||
    upper === 'X'
  ) {
    return {
      zone: 'lkv',
      swingDirection: 'vertical_left',
      restAngleDeg: -18,
      halfAngleDeg: -9,
      fullAngleDeg: 0
    };
  }

  // 4. Extra Right of LKR (LKR2 when LKR/LKR1 exists, LR2, lock)
  if (
    upper === 'LOCK' ||
    upper === 'LKR_INNER' ||
    (upper === 'LKR2' && (upperSet.has('LKR') || upperSet.has('LKR1'))) ||
    (upper === 'LR2' && (upperSet.has('LR') || upperSet.has('LR1')))
  ) {
    return {
      zone: 'rightOfLkr',
      swingDirection: 'right',
      restAngleDeg: 0,
      halfAngleDeg: 21,
      fullAngleDeg: 42
    };
  }

  // 5. Primary LKR (LKR, LKR1, LKR2, LR, LR1, or Newman 'D')
  if (
    upper === 'LKR' ||
    upper === 'LKR1' ||
    upper === 'LKR2' ||
    upper === 'LR' ||
    upper === 'LR1' ||
    upper === 'LR2' ||
    upper === 'D'
  ) {
    return {
      zone: 'lkr',
      swingDirection: 'right',
      restAngleDeg: 0,
      halfAngleDeg: 21,
      fullAngleDeg: 42
    };
  }

  // 6. Extra Left of RKL (RKL2 when RKL/RKL1 exists, RL2 when RL/RL1 exists, RKL_INNER)
  if (
    upper === 'RKL_INNER' ||
    (upper === 'RKL2' && (upperSet.has('RKL') || upperSet.has('RKL1'))) ||
    (upper === 'RL2' && (upperSet.has('RL') || upperSet.has('RL1')))
  ) {
    return {
      zone: 'leftOfRkl',
      swingDirection: 'left',
      restAngleDeg: 0,
      halfAngleDeg: -21,
      fullAngleDeg: -42
    };
  }

  // 7. Primary RKL (RKL, RKL1, RKL2, RL, RL1, or Newman 'G')
  if (
    upper === 'RKL' ||
    upper === 'RKL1' ||
    upper === 'RKL2' ||
    upper === 'RL' ||
    upper === 'RL1' ||
    upper === 'RL2' ||
    upper === 'G'
  ) {
    return {
      zone: 'rkl',
      swingDirection: 'left',
      restAngleDeg: 0,
      halfAngleDeg: -21,
      fullAngleDeg: -42
    };
  }

  // 8. Right Knee Vertical (RKV, RKUP, RV, RV1, RV2, WRIST)
  if (
    upper === 'RKV' ||
    upper === 'RKUP' ||
    upper === 'RV' ||
    upper === 'RV1' ||
    upper === 'RV2' ||
    upper === 'WRIST'
  ) {
    return {
      zone: 'rkv',
      swingDirection: 'vertical_right',
      restAngleDeg: 18,
      halfAngleDeg: 9,
      fullAngleDeg: 0
    };
  }

  // 9. Extra Right of RKR (RKR2 when RKR/RKR1 exists, RR2 when RR/RR1 exists, RKR_OUTER)
  if (
    upper === 'RKR_OUTER' ||
    (upper === 'RKR2' && (upperSet.has('RKR') || upperSet.has('RKR1'))) ||
    (upper === 'RR2' && (upperSet.has('RR') || upperSet.has('RR1'))) ||
    upper === 'RKR3'
  ) {
    return {
      zone: 'rightOfRkr',
      swingDirection: 'right',
      restAngleDeg: 0,
      halfAngleDeg: 21,
      fullAngleDeg: 42
    };
  }

  // 10. Primary RKR (RKR, RKR1, RKR2, RR, RR1, Newman 'E', or 'K')
  if (
    upper === 'RKR' ||
    upper === 'RKR1' ||
    upper === 'RKR2' ||
    upper === 'RR' ||
    upper === 'RR1' ||
    upper === 'RR2' ||
    upper === 'E' ||
    upper === 'K'
  ) {
    return {
      zone: 'rkr',
      swingDirection: 'right',
      restAngleDeg: 0,
      halfAngleDeg: 21,
      fullAngleDeg: 42
    };
  }

  // Fallback for any custom user-named lever: place in rightOfRkr or leftOfLkl based on prefix
  if (upper.startsWith('L')) {
    return {
      zone: 'rightOfLkr',
      swingDirection: 'right',
      restAngleDeg: 0,
      halfAngleDeg: 21,
      fullAngleDeg: 42
    };
  }

  return {
    zone: 'rightOfRkr',
    swingDirection: 'right',
    restAngleDeg: 0,
    halfAngleDeg: 21,
    fullAngleDeg: 42
  };
}

/**
 * Builds the unified physical Pedal & Knee Lever Rack for the active copedent.
 * - Combines `<Base>_Half` + `<Base>_Full` into a single physical pedal/lever with 50% Half-Stop travel.
 * - Filters out empty/zero-pull dummy mechanisms so only pedals/levers called for in the copedent appear.
 * - Supports up to 10 floor pedals horizontally and extra knee levers (left of LKL/RKL, right of LKR/RKR).
 */
export function buildCopedentMechanicalRack(psg: PedalSteelGuitar): CopedentMechanicalRack {
  const rawMechKeys = psg.allMechanisms || Object.keys(psg.pedals || {});

  // Group mechanisms by baseId (stripping _Half and _Full)
  const groupedMap = new Map<
    string,
    {
      baseId: string;
      singleKey?: string;
      halfKey?: string;
      fullKey?: string;
      orderIdx: number;
    }
  >();

  rawMechKeys.forEach((mKey, idx) => {
    const halfMatch = mKey.match(/^(.*)_Half$/i);
    const fullMatch = mKey.match(/^(.*)_Full$/i);
    if (halfMatch) {
      const baseId = halfMatch[1];
      const existing = groupedMap.get(baseId) || { baseId, orderIdx: idx };
      existing.halfKey = mKey;
      groupedMap.set(baseId, existing);
    } else if (fullMatch) {
      const baseId = fullMatch[1];
      const existing = groupedMap.get(baseId) || { baseId, orderIdx: idx };
      existing.fullKey = mKey;
      groupedMap.set(baseId, existing);
    } else {
      const existing = groupedMap.get(mKey) || { baseId: mKey, orderIdx: idx };
      existing.singleKey = mKey;
      groupedMap.set(mKey, existing);
    }
  });

  // Filter to only mechanisms that actually have non-zero pulls (or are currently actuated)
  const validGroups = Array.from(groupedMap.values()).filter(grp => {
    const fullKey = grp.fullKey || grp.singleKey;
    const halfKey = grp.halfKey;
    const hasPulls =
      (fullKey && hasAnyNonZeroPull(psg.pedals[fullKey])) ||
      (halfKey && hasAnyNonZeroPull(psg.pedals[halfKey]));
    const isActuated =
      (fullKey && Boolean(psg.actuated[fullKey])) ||
      (halfKey && Boolean(psg.actuated[halfKey]));
    return Boolean(hasPulls || isActuated);
  });

  const allBaseNames = validGroups.map(g => g.baseId);
  const leverBaseNames = allBaseNames.filter(b => !isFloorPedalBaseName(b, allBaseNames));

  const pedalsRaw: { item: RackMechanismItem; sortOrder: number }[] = [];
  const kneeZones: KneeClusterGroup = {
    leftOfLkl: [],
    lkl: [],
    lkv: [],
    lkr: [],
    rightOfLkr: [],
    leftOfRkl: [],
    rkl: [],
    rkv: [],
    rkr: [],
    rightOfRkr: []
  };

  validGroups.forEach(grp => {
    const { baseId } = grp;
    const hasHalfStop = Boolean(grp.halfKey && grp.fullKey);
    const fullMechKey = (grp.fullKey || grp.singleKey || grp.halfKey)!;
    const halfMechKey = grp.halfKey;

    const isFullActive = Boolean(psg.actuated[fullMechKey]);
    const isHalfActive = Boolean(halfMechKey && psg.actuated[halfMechKey]);

    // Also inspect fractional mechanicalState if present (e.g. 0.5)
    let actuationState: MechanismActuationState = 'off';
    let actuationProgress: 0 | 0.5 | 1 = 0;
    if (isHalfActive && !isFullActive) {
      actuationState = 'half';
      actuationProgress = 0.5;
    } else if (isFullActive) {
      actuationState = 'full';
      actuationProgress = 1;
    }

    const fullArr = psg.pedals[fullMechKey] || [];
    const halfArr = halfMechKey ? psg.pedals[halfMechKey] || [] : undefined;

    const fullPullSummary = formatPullArraySummary(fullArr, 3);
    const halfPullSummary = halfArr ? formatPullArraySummary(halfArr, 3) : undefined;
    const pullSummary =
      actuationState === 'half' && halfPullSummary ? halfPullSummary : fullPullSummary;

    const detailedPulls: { stringNumber: number; semitones: number; halfSemitones?: number }[] = [];
    fullArr.forEach((semi, sIdx) => {
      const hSemi = halfArr ? halfArr[sIdx] : undefined;
      if (semi !== 0 || (hSemi !== undefined && hSemi !== 0)) {
        detailedPulls.push({
          stringNumber: sIdx + 1,
          semitones: semi,
          halfSemitones: hSemi && hSemi !== 0 ? hSemi : undefined
        });
      }
    });

    const isPedal = isFloorPedalBaseName(baseId, allBaseNames);

    if (isPedal) {
      const shortCode = baseId.replace(/^P(\d+)$/i, '$1');
      const item: RackMechanismItem = {
        baseId,
        displayLabel: baseId,
        shortCode,
        kind: 'pedal',
        hasHalfStop,
        fullMechKey,
        halfMechKey,
        actuationState,
        actuationProgress,
        pullSummary,
        halfPullSummary,
        fullPullSummary,
        detailedPulls
      };
      pedalsRaw.push({
        item,
        sortOrder: getPedalSortOrder(baseId, grp.orderIdx)
      });
    } else {
      const kneeMeta = classifyKneeLeverZone(baseId, leverBaseNames);
      const currentAngleDeg =
        actuationState === 'full'
          ? kneeMeta.fullAngleDeg
          : actuationState === 'half'
          ? kneeMeta.halfAngleDeg
          : kneeMeta.restAngleDeg;

      const item: RackMechanismItem = {
        baseId,
        displayLabel: baseId,
        shortCode: baseId,
        kind: 'lever',
        hasHalfStop,
        fullMechKey,
        halfMechKey,
        actuationState,
        actuationProgress,
        pullSummary,
        halfPullSummary,
        fullPullSummary,
        detailedPulls,
        kneeZone: kneeMeta.zone,
        swingDirection: kneeMeta.swingDirection,
        restAngleDeg: kneeMeta.restAngleDeg,
        halfAngleDeg: kneeMeta.halfAngleDeg,
        fullAngleDeg: kneeMeta.fullAngleDeg,
        currentAngleDeg
      };
      kneeZones[kneeMeta.zone].push(item);
    }
  });

  // Sort pedals left-to-right and cap at 10 pedals horizontally
  pedalsRaw.sort((a, b) => a.sortOrder - b.sortOrder);
  const pedals = pedalsRaw.slice(0, 10).map(p => p.item);

  const leftKneeLevers: RackMechanismItem[] = [
    ...kneeZones.leftOfLkl,
    ...kneeZones.lkl,
    ...kneeZones.lkv,
    ...kneeZones.lkr,
    ...kneeZones.rightOfLkr
  ];

  const rightKneeLevers: RackMechanismItem[] = [
    ...kneeZones.leftOfRkl,
    ...kneeZones.rkl,
    ...kneeZones.rkv,
    ...kneeZones.rkr,
    ...kneeZones.rightOfRkr
  ];

  const levers = [...leftKneeLevers, ...rightKneeLevers];

  const engagedItems = [...pedals, ...levers].filter(i => i.actuationState !== 'off');
  const engagedSummaryLabel =
    engagedItems.length > 0
      ? engagedItems
          .map(i => (i.actuationState === 'half' ? `${i.displayLabel} ½` : i.displayLabel))
          .join(' + ')
      : 'Open';

  return {
    pedals,
    levers,
    leftKneeLevers,
    rightKneeLevers,
    kneeZones,
    engagedCount: engagedItems.length,
    engagedSummaryLabel
  };
}

/**
 * Determines which mechanism key to pass to `onPedalToggle(mechKey)` when the user clicks
 * a physical pedal or knee lever (or clicks its explicit Half / Full stop detent).
 *
 * For a Half-Stop mechanism:
 * - Main paddle click cycles: Off (0) -> Half-Stop (0.5) -> Full-Stop (1.0) -> Off (0)
 * - Direct 'half' click toggles the Half-Stop mechanism key
 * - Direct 'full' click toggles the Full-Stop mechanism key
 */
export function resolveRackMechanismToggleKey(
  item: RackMechanismItem,
  targetStop?: 'cycle' | 'half' | 'full'
): string {
  if (!item.hasHalfStop || !item.halfMechKey) {
    return item.fullMechKey;
  }

  const mode = targetStop || 'cycle';
  if (mode === 'half') {
    return item.halfMechKey;
  }
  if (mode === 'full') {
    return item.fullMechKey;
  }

  // Cycle: Off -> Half -> Full -> Off
  if (item.actuationState === 'off') {
    return item.halfMechKey;
  }
  if (item.actuationState === 'half') {
    // Toggling fullMechKey automatically disengages halfMechKey via exclusivityRules
    return item.fullMechKey;
  }
  // Currently 'full' -> toggling fullMechKey disengages it back to 'off'
  return item.fullMechKey;
}
