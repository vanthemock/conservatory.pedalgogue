import { PedalSteelGuitar } from './musicTheory';
import {
  CHROMATIC_FLAT,
  CHROMATIC_SMART,
  Note,
  Scale,
  isSmartFlatKey
} from './musicTheory';

export const SCALE_DEGREE_NUMBER_MAP: Record<string, string> = {
  R: '1',
  b9: 'b2',
  m2: 'b2',
  M2: '2',
  '2°': '2°',
  s9: '#2',
  m3: 'b3',
  M3: '3',
  P4: '4',
  '4°': '4°',
  s11: '#4',
  d5: 'b5',
  P5: '5',
  A5: '#5',
  'b6°': 'b6°',
  m6: 'b6',
  M6: '6',
  d7: 'bb7',
  m7: 'b7',
  M7: '7',
  '7°': '7°'
};

export const SCALE_STRUCTURAL_ROLES = new Set([
  'R',
  'm3',
  'M3',
  'd5',
  'P5',
  'A5',
  'm6',
  'M6',
  'd7',
  'm7',
  'M7'
]);

export function isStructuralScaleRole(role: string | number | null | undefined): boolean {
  if (!role || typeof role !== 'string') return false;
  return SCALE_STRUCTURAL_ROLES.has(role);
}

export const SCALE_WORKS_OVER_MAP: Record<string, string> = {
  ionian: 'Over: Maj7 · 6 · Maj9',
  majorPentatonic: 'Over: Maj · 6 · Country I/IV/V',
  dominantPentatonic: 'Over: 7 · 9 · 13 (Clean Dom7)',
  aeolian: 'Over: m · m7 · m(♭6)',
  minorPentatonic: 'Over: m7 · Rock/Blues Dom7',
  minor6Pentatonic: 'Over: m6 · m(Maj7) · Swing 6',
  countryBlues: 'Over: Maj · 7 · Honky-Tonk I/IV/V',
  blues: 'Over: 7 · m7 · Shuffle Blues',
  mixolydian: 'Over: 7 · 9 · 13 · V7',
  dorian: 'Over: m7 · m6 · m9 · ii7',
  lydian: 'Over: Maj7♯11 · IVMaj7',
  phrygian: 'Over: m7(♭9) · 7sus(♭9) · iii7',
  locrian: 'Over: m7♭5 · viiø7',
  bebopDominant: 'Over: 7 · 9 · 13 (On-Beat 7ths)',
  bebopMajor: 'Over: Maj7 · 6 · Passing ♭6',
  bhMajor6Dim: 'Over: I6 ↔ vii°7 · Maj6/9',
  bhMinor6Dim: 'Over: Im6 ↔ vii°7 · Swing Minor',
  bhDom7Dim: 'Over: I7 ↔ V7♭9 · Western Swing',
  melodicMinor: 'Over: m(Maj7) · m6 · Jazz Minor',
  harmonicMinor: 'Over: m(Maj7) · i(♭6) -> V7',
  lydianDominant: 'Over: 7♯11 · 9♯11 · ♭VII7',
  phrygianDominant: 'Over: 7♭9 · 7♭13 · V7/vi',
  altered: 'Over: 7alt · 7♯9♭13 · V7alt',
  locrianS2: 'Over: m7♭5 · iiø7',
  dorianB2: 'Over: 7sus(♭9) · m6/♭9',
  lydianAugmented: 'Over: Maj7♯5 · III+ in Mel Min',
  mixolydianB6: 'Over: 7♭13 · 9♭13 · V7/ii',
  harmonicMajor: 'Over: Maj7(♭6) · ivm7',
  halfWholeDim: 'Over: 7♭9 · 7♯9 · 13♭9',
  wholeHalfDim: 'Over: °7 · Dim7 Passing',
  wholeTone: 'Over: 7♯5 · 7♭5 · 9♯5'
};

export function getScaleWorksOverLabel(scaleType: string): string {
  return SCALE_WORKS_OVER_MAP[scaleType] || 'Over: Matching Chord Tones';
}

export interface RelativeModeToggleTarget {
  targetRoot: string;
  targetScaleType: string;
  buttonLabel: string;
  tooltip: string;
}

export function getRelativeMajorMinorToggle(
  rootNote: string,
  scaleType: string
): RelativeModeToggleTarget | null {
  const rootPc = Note.pitchClassFromName(rootNote);
  const pickRoot = (semiDelta: number, targetScale: string) => {
    const pc = ((rootPc + semiDelta) % 12 + 12) % 12;
    const flat = isSmartFlatKey(CHROMATIC_SMART[pc], targetScale) || Note.globalPreferFlats;
    return flat ? CHROMATIC_FLAT[pc] : CHROMATIC_SMART[pc];
  };

  if (scaleType === 'ionian' || scaleType === 'bebopMajor' || scaleType === 'bhMajor6Dim') {
    const minorScale = scaleType === 'bhMajor6Dim' ? 'bhMinor6Dim' : 'aeolian';
    const rMin = pickRoot(9, minorScale);
    return {
      targetRoot: rMin,
      targetScaleType: minorScale,
      buttonLabel: `↔ Rel: ${rMin}m`,
      tooltip: `Switch to relative minor (${rMin} ${minorScale === 'bhMinor6Dim' ? 'Minor 6th-Dim' : 'Natural Minor'})`
    };
  }
  if (scaleType === 'aeolian' || scaleType === 'bhMinor6Dim') {
    const majScale = scaleType === 'bhMinor6Dim' ? 'bhMajor6Dim' : 'ionian';
    const rMaj = pickRoot(3, majScale);
    return {
      targetRoot: rMaj,
      targetScaleType: majScale,
      buttonLabel: `↔ Rel: ${rMaj} Maj`,
      tooltip: `Switch to relative major (${rMaj} Major)`
    };
  }
  if (scaleType === 'majorPentatonic' || scaleType === 'countryBlues') {
    const rMin = pickRoot(9, 'minorPentatonic');
    return {
      targetRoot: rMin,
      targetScaleType: 'minorPentatonic',
      buttonLabel: `↔ Rel: ${rMin}m Pent`,
      tooltip: `Switch to relative Minor Pentatonic (${rMin} Min Pent — shares exact same frets!)`
    };
  }
  if (scaleType === 'minorPentatonic' || scaleType === 'blues') {
    const majTarget = scaleType === 'blues' ? 'countryBlues' : 'majorPentatonic';
    const rMaj = pickRoot(3, majTarget);
    return {
      targetRoot: rMaj,
      targetScaleType: majTarget,
      buttonLabel: `↔ Rel: ${rMaj} Maj Pent`,
      tooltip: `Switch to relative Major Pentatonic / Country Blues (${rMaj})`
    };
  }
  if (scaleType === 'mixolydian') {
    const rMaj = pickRoot(5, 'ionian');
    return {
      targetRoot: rMaj,
      targetScaleType: 'ionian',
      buttonLabel: `↔ Parent: ${rMaj} Maj`,
      tooltip: `Switch to parent Major scale (${rMaj} Major — V7 of ${rMaj})`
    };
  }
  if (scaleType === 'dorian') {
    const rMaj = pickRoot(10, 'ionian');
    return {
      targetRoot: rMaj,
      targetScaleType: 'ionian',
      buttonLabel: `↔ Parent: ${rMaj} Maj`,
      tooltip: `Switch to parent Major scale (${rMaj} Major — ii7 of ${rMaj})`
    };
  }
  if (scaleType === 'lydianDominant') {
    const rMel = pickRoot(7, 'melodicMinor');
    return {
      targetRoot: rMel,
      targetScaleType: 'melodicMinor',
      buttonLabel: `↔ Parent: ${rMel}m(Mel)`,
      tooltip: `Switch to parent Melodic Minor (${rMel} Melodic Minor — IV7#11 of ${rMel}m)`
    };
  }
  if (scaleType === 'altered') {
    const rMel = pickRoot(1, 'melodicMinor');
    return {
      targetRoot: rMel,
      targetScaleType: 'melodicMinor',
      buttonLabel: `↔ Parent: ${rMel}m(Mel)`,
      tooltip: `Switch to parent Melodic Minor (${rMel} Melodic Minor — 7th mode)`
    };
  }

  // Fallback toggle between Ionian and Aeolian on same pitch center
  const relMinor = pickRoot(9, 'aeolian');
  return {
    targetRoot: relMinor,
    targetScaleType: 'aeolian',
    buttonLabel: `↔ Rel: ${relMinor}m`,
    tooltip: `Jump to ${relMinor} Natural Minor`
  };
}

export interface PocketGhostPullHint {
  mechId: string;
  mechList: string[];
  mechLabel: string;
  delta: number;
  targetRole: string;
  targetNoteName: string;
  arrow: '↗' | '↘';
  shortBadge: string;
}

/**
 * Computes unlatched single-pedal / single-lever pulls inside a spotlighted pocket window
 * so players see "if you press A here, this dark string bends up into Degree 6".
 */
export function computePocketGhostPullMap(params: {
  scale: Scale;
  psg: PedalSteelGuitar;
  pocketFrets: number[];
  mutedStrings?: Set<number>;
}): Map<string, PocketGhostPullHint[]> {
  const { scale, psg, pocketFrets, mutedStrings = new Set<number>() } = params;
  const result = new Map<string, PocketGhostPullHint[]>();
  if (!pocketFrets || pocketFrets.length === 0) return result;

  const mechKeys = Object.keys(psg.pedals).filter(m => !m.includes('_Half'));
  const tempPsg = psg.getCopy();
  const baseActuated = { ...psg.actuated };

  // Build lookup of current open/latched sounding scale positions
  const singleActStates = mechKeys
    .filter(m => !baseActuated[m])
    .filter(m => {
      // Respect exclusivity against already-latched levers
      const conflicts = Object.keys(baseActuated).some(
        activeM => baseActuated[activeM] && psg.exclusivityRules[activeM]?.includes(m)
      );
      return !conflicts;
    });

  singleActStates.forEach(mechId => {
    const actMap = { ...baseActuated, [mechId]: true };
    tempPsg.applyActuatedState(actMap);
    const shortMech = mechId.replace('_Full', '');

    pocketFrets.forEach(fret => {
      const baseNotes = psg.getNotesAt(fret);
      const pulledNotes = tempPsg.getNotesAt(fret);

      for (let sIdx = 0; sIdx < psg.notes.length; sIdx++) {
        if (mutedStrings.has(sIdx)) continue;
        const baseCell = baseNotes[sIdx];
        const pulledCell = pulledNotes[sIdx];
        if (!baseCell?.note || !pulledCell?.note) continue;

        const baseRole = scale.contains(baseCell);
        const pulledRole = scale.contains(pulledCell);
        const stepDelta = pulledCell.note.num - baseCell.note.num;

        // Only annotate strings that are NOT already in the scale right now, OR
        // when a lever moves an existing note directly to a structural tone at the anchor
        if (stepDelta === 0 || !pulledRole || typeof pulledRole !== 'string') continue;
        if (baseRole) continue;

        const degShort = SCALE_DEGREE_NUMBER_MAP[pulledRole] || pulledRole;
        const arrow: '↗' | '↘' = stepDelta > 0 ? '↗' : '↘';
        const hint: PocketGhostPullHint = {
          mechId,
          mechList: [mechId],
          mechLabel: shortMech,
          delta: stepDelta,
          targetRole: pulledRole,
          targetNoteName: scale.spellNote(pulledCell.note) || pulledCell.note.getName(),
          arrow,
          shortBadge: `${arrow}${shortMech}·${degShort}`
        };

        const key = `${sIdx}:${fret}`;
        const existing = result.get(key) || [];
        if (!existing.some(e => e.mechLabel === hint.mechLabel)) {
          existing.push(hint);
          result.set(key, existing);
        }
      }
    });
  });

  return result;
}

export interface DynamicPocketPullOption {
  mechLabel: string;
  mechList: string[];
  targetRole: string;
  targetNoteName: string;
  delta: number;
}

export interface DynamicStationaryScalePocket {
  anchorFret: number;
  validFrets: number[];
  mechsUsed: string[];
  totalCoverage: number;
  requiredCount: number;
  score: number;
  openCellRoles: Record<number, (string | number)[]>;
  pullCellHints: Record<number, Record<number, DynamicPocketPullOption[]>>;
}

/**
 * Finds dynamic "Pedals-In-Place" stationary pockets across `anchorFret - 1 .. anchorFret + 1`
 * (3-fret box with zero bar travel outside ±1 fret) where Open strings + single pedals/levers
 * (`A`, `B`, `A+B`, `LKL`, `LKR`, `RKL`, `P5`, `P6`, etc.) cover the complete scale.
 */
export function findDynamicStationaryScalePockets(params: {
  scale: Scale;
  psg: PedalSteelGuitar;
  mutedStrings?: Set<number>;
  maxFret?: number;
}): DynamicStationaryScalePocket[] {
  const { scale, psg, mutedStrings = new Set<number>(), maxFret = 15 } = params;
  const safeMax = Math.max(11, Math.min(24, maxFret));
  const requiredRoles = scale.getAllToneTypes();
  const mechKeys = Object.keys(psg.pedals).filter(m => !m.includes('_Half'));
  const comboList: string[][] = [[]];
  mechKeys.forEach(m => comboList.push([m]));
  if (psg.pedals['A'] && psg.pedals['B']) comboList.push(['A', 'B']);
  if (psg.pedals['P5'] && psg.pedals['P6']) comboList.push(['P5', 'P6']);
  if (psg.pedals['A'] && psg.pedals['LKL']) comboList.push(['A', 'LKL']);

  const openPsg = psg.getCopy();
  openPsg.applyActuatedState({});
  const tempPsg = psg.getCopy();
  const results: DynamicStationaryScalePocket[] = [];

  for (let anchor = 0; anchor <= safeMax; anchor++) {
    const startF = Math.max(0, Math.min(safeMax - 2, anchor - 1));
    const validFrets = [startF, startF + 1, startF + 2];
    const openCellRoles: Record<number, (string | number)[]> = {};
    const pullCellHints: Record<number, Record<number, DynamicPocketPullOption[]>> = {};
    const foundRoles = new Set<string>();
    const mechsUsedSet = new Set<string>();
    let anchorRootFound = false;

    validFrets.forEach(f => {
      openCellRoles[f] = Array(psg.notes.length).fill(0);
      pullCellHints[f] = {};
      const openNotes = openPsg.getNotesAt(f);
      openNotes.forEach((d, sIdx) => {
        if (mutedStrings.has(sIdx) || !d?.note) return;
        const r = scale.contains(d);
        openCellRoles[f][sIdx] = r;
        if (r && typeof r === 'string') {
          foundRoles.add(r);
          if (f === anchor && r === 'R') anchorRootFound = true;
        }
      });
    });

    // Scan pedal/lever combos on the exact anchor fret and adjacent ±1 frets
    for (const mechList of comboList) {
      if (mechList.length === 0) continue;
      const act: Record<string, boolean> = {};
      mechList.forEach(m => { act[m] = true; });
      tempPsg.applyActuatedState(act);
      const label = mechList.map(m => m.replace('_Full', '')).join('+');

      validFrets.forEach(f => {
        const openNotes = openPsg.getNotesAt(f);
        const pulledNotes = tempPsg.getNotesAt(f);
        for (let sIdx = 0; sIdx < psg.notes.length; sIdx++) {
          if (mutedStrings.has(sIdx)) continue;
          const baseCell = openNotes[sIdx];
          const pCell = pulledNotes[sIdx];
          if (!baseCell?.note || !pCell?.note) continue;
          const delta = pCell.note.num - baseCell.note.num;
          if (delta === 0) continue;

          const pRole = scale.contains(pCell);
          if (!pRole || typeof pRole !== 'string') continue;

          if (f === anchor && pRole === 'R') anchorRootFound = true;
          foundRoles.add(pRole);
          mechsUsedSet.add(label);

          if (!pullCellHints[f][sIdx]) pullCellHints[f][sIdx] = [];
          if (!pullCellHints[f][sIdx].some(h => h.mechLabel === label)) {
            pullCellHints[f][sIdx].push({
              mechLabel: label,
              mechList,
              targetRole: pRole,
              targetNoteName: scale.spellNote(pCell.note) || pCell.note.getName(),
              delta
            });
          }
        }
      });
    }

    if (!anchorRootFound) continue;
    const isComplete = requiredRoles.every(r => foundRoles.has(r));
    if (!isComplete) continue;

    // Count how many scale tones sit right on the exact center anchor fret via Open or Pedals!
    const anchorHits = Object.keys(pullCellHints[anchor] || {}).length +
      openCellRoles[anchor].filter(Boolean).length;
    const fretSweetBonus = anchor >= 1 && anchor <= 12 ? 8 : 0;
    const score = anchorHits * 10 + foundRoles.size * 8 + fretSweetBonus - mechsUsedSet.size * 2;

    results.push({
      anchorFret: anchor,
      validFrets,
      mechsUsed: Array.from(mechsUsedSet).slice(0, 6),
      totalCoverage: foundRoles.size,
      requiredCount: requiredRoles.length,
      score,
      openCellRoles,
      pullCellHints
    });
  }

  results.sort((a, b) => b.score - a.score || a.anchorFret - b.anchorFret);
  return results.slice(0, 18);
}
