import { Note, PedalSteelGuitar } from './musicTheory';

/**
 * Extracts known mechanism names from a mechSuffix string (e.g. "A+B" -> ["A", "B"]).
 */
export function parseMechListFromSuffix(
  psg: PedalSteelGuitar,
  mechSuffix: string
): string[] {
  if (!mechSuffix) return [];
  const cleaned = mechSuffix.replace(/[~^/\\()↗↘]/g, '').trim();
  if (!cleaned) return [];

  const knownMechs = [...psg.allMechanisms].sort((a, b) => b.length - a.length);
  const matchedMechs: string[] = [];
  let rem = cleaned;

  while (rem.length > 0) {
    rem = rem.replace(/^[+\s,]+/, '');
    if (!rem) break;
    const found =
      knownMechs.find(m => rem.startsWith(m)) ||
      knownMechs.find(m => m.endsWith('_Full') && rem.startsWith(m.replace(/_Full$/, '')));
    if (found) {
      matchedMechs.push(found);
      const tokenLen = rem.startsWith(found)
        ? found.length
        : found.replace(/_Full$/, '').length;
      rem = rem.slice(tokenLen);
    } else {
      rem = rem.slice(1);
    }
  }
  return matchedMechs;
}

/**
 * Computes the semitone delta contributed by a mechanism suffix string (e.g. "A", "A+B", "LKL", "P1+LKR")
 * on a given string index of the PedalSteelGuitar.
 */
export function computeMechSuffixDelta(
  psg: PedalSteelGuitar,
  stringIdx: number,
  mechSuffix: string
): number {
  const matchedMechs = parseMechListFromSuffix(psg, mechSuffix);
  if (matchedMechs.length === 0) return 0;

  let maxRaise = 0;
  let maxLower = 0;
  for (const m of matchedMechs) {
    const delta = psg.pedals[m]?.[stringIdx] || 0;
    if (delta > maxRaise) maxRaise = delta;
    if (delta < maxLower) maxLower = delta;
  }
  return maxRaise + maxLower;
}

/**
 * Computes the exact sounding MIDI pitch for a (stringIdx, fret, mechs) entry on the active PedalSteelGuitar.
 */
export function getTabNoteSoundingMidi(
  psg: PedalSteelGuitar,
  stringIdx: number,
  fret: number,
  mechs?: string[]
): number {
  const openStr = psg.notes[stringIdx];
  if (!openStr) return 60;
  const openMidi = new Note(openStr).num;
  const suffix = (mechs || []).join('+');
  const delta = computeMechSuffixDelta(psg, stringIdx, suffix);
  return openMidi + (Number.isFinite(fret) ? fret : 0) + delta;
}
