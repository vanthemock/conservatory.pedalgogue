// ============================================================================
// PEDALGOGUE CONSERVATORY — FIGURED BASS & DUAL HARMONIC ANALYZER
// Functional figured bass parsing, realization, Roman numeral & NNS translation
// ============================================================================

import { FiguredBassRow, SatbVoiceId } from './satbScoreModel';
import {
  Alter,
  formatAlter,
  formatSpelledPitch,
  KeySignature,
  LETTER_INDEX,
  NATURAL_PC,
  PITCH_LETTERS,
  PitchLetter,
  SpelledPitch,
  spelledPitchToMidi,
  spelledPitchToPitchClass
} from './spelledPitch';

export type FiguredInversionType = '5/3' | '6' | '6/4' | '7' | '6/5' | '4/3' | '4/2' | 'sus';

export interface FiguredBassRealization {
  expectedPitchClasses: SpelledPitch[];
  suspensionMotions: Array<{ from: SpelledPitch; to: SpelledPitch; label: string }>;
  inferredInversion: FiguredInversionType;
  modernSlashHint: string;
}

export interface VerticalHarmonyAnalysis {
  root: SpelledPitch | null;
  bass: SpelledPitch | null;
  quality:
    | 'Maj'
    | 'min'
    | 'dim'
    | 'aug'
    | 'sus4'
    | 'dom7'
    | 'Maj7'
    | 'min7'
    | 'm7b5'
    | 'dim7'
    | 'unknown';
  inversion: FiguredInversionType;
  figuredBass: string;
  romanNumeral: string;
  modernSymbol: string;
  nnsSymbol: string;
  isComplete: boolean;
  chordTonePcs: number[];
  seventhPc: number | null;
  leadingTonePc: number;
}

function parseSingleRowToken(token: string): FiguredBassRow | null {
  const clean = token.trim().replace(/♯/g, '#').replace(/♭/g, 'b').replace(/♮/g, 'n');
  if (!clean) return null;

  // Motion token like "4-3", "#4-3", "7-6", "9-8", "5-6" (both sides non-empty!)
  const dashSplit = clean.split(/[-–]/);
  if (dashSplit.length === 2 && dashSplit[0].length > 0 && dashSplit[1].length > 0) {
    const left = parseSingleRowToken(dashSplit[0]);
    const right = parseSingleRowToken(dashSplit[1]);
    if (left && right) {
      return {
        number: left.number,
        accidental: left.accidental,
        motionTo: right.number,
        motionAccidental: right.accidental === 'slash' ? '#' : right.accidental
      };
    }
  }

  // Standalone accidental affecting the 3rd above bass: "#", "b", "n"
  if (clean === '#' || clean === 'b' || clean === 'n') {
    return { accidental: clean };
  }

  // Slashed raised figure: "6/", "4/", "6+"
  const slashMatch = /^([1-9])[/+]$/.exec(clean);
  if (slashMatch) {
    return {
      number: parseInt(slashMatch[1], 10),
      accidental: 'slash'
    };
  }

  // Accidental + number or number + accidental: "#6", "b7", "n3", "-5", "6#", "4+", "5-"
  const m = /^([#bn-])?([1-9])([#bn+-])?$/.exec(clean);
  if (!m) return null;
  const rawAcc = m[1] || m[3] || '';
  const accidental: FiguredBassRow['accidental'] =
    rawAcc === '+' ? 'slash' : rawAcc === '-' ? 'b' : (rawAcc as '#' | 'b' | 'n' | '');

  return {
    number: parseInt(m[2], 10),
    accidental
  };
}

/**
 * Parses standard conservatory figured bass notation into structured rows.
 * Supports: "", "5/3", "6", "6/4", "7", "6/5", "4/3", "4/2", "2",
 * standalone accidentals ("#", "b", "n"), slashed figures ("6/"), and motions ("4-3", "7-6", "6/4-5/3").
 */
export function parseFiguredBassString(raw: string): FiguredBassRow[] {
  const cleaned = String(raw || '').trim();
  if (!cleaned) return [];

  // Paired stack motion such as "6/4-5/3"
  if (cleaned.includes('-') && cleaned.includes('/')) {
    const sides = cleaned.split('-');
    if (sides.length === 2 && sides[0].includes('/') && sides[1].includes('/')) {
      const leftRows = sides[0].split('/').map(parseSingleRowToken).filter(Boolean) as FiguredBassRow[];
      const rightRows = sides[1].split('/').map(parseSingleRowToken).filter(Boolean) as FiguredBassRow[];
      return leftRows.map((lr, idx) => ({
        number: lr.number,
        accidental: lr.accidental,
        motionTo: rightRows[idx]?.number,
        motionAccidental:
          rightRows[idx]?.accidental === 'slash' ? '#' : rightRows[idx]?.accidental
      }));
    }
  }

  // Special case: trailing slash like "6/" means slashed 6 (raised 6th), not delimiter
  if (/^[#bn]?[1-9]\/$/.test(cleaned)) {
    const row = parseSingleRowToken(cleaned);
    return row ? [row] : [];
  }

  const parts = cleaned.split('/').filter(p => p.length > 0);
  return parts.map(parseSingleRowToken).filter((r): r is FiguredBassRow => r !== null);
}

export function formatFiguredBassRow(row: FiguredBassRow): string {
  const acc =
    row.accidental === 'slash'
      ? '/'
      : row.accidental
      ? row.accidental
      : '';
  const base =
    row.number !== undefined
      ? acc === '/'
        ? `${row.number}/`
        : `${acc}${row.number}`
      : acc;
  if (row.motionTo !== undefined) {
    const mAcc = row.motionAccidental || '';
    return `${base}-${mAcc}${row.motionTo}`;
  }
  return base;
}

function resolveDiatonicAboveBass(
  bassPitch: SpelledPitch,
  genericInterval: number,
  ks: KeySignature,
  accidentalOverride?: '#' | 'b' | 'n' | 'slash' | ''
): SpelledPitch {
  const steps = genericInterval - 1;
  const targetStep = LETTER_INDEX[bassPitch.letter] + steps;
  const letter = PITCH_LETTERS[((targetStep % 7) + 7) % 7];
  const octave = bassPitch.octave + Math.floor(targetStep / 7);

  let alter: Alter = ks.accidentals[letter];
  if (accidentalOverride === '#') {
    alter = (alter < 0 ? alter + 1 : 1) as Alter;
  } else if (accidentalOverride === 'b') {
    alter = (alter > 0 ? alter - 1 : -1) as Alter;
  } else if (accidentalOverride === 'n') {
    alter = 0;
  } else if (accidentalOverride === 'slash') {
    alter = Math.min(2, alter + 1) as Alter;
  }

  return { letter, alter, octave };
}

/**
 * Realizes a figured bass signature above a given bass SpelledPitch in a KeySignature.
 */
export function realizeFiguredBass(
  bassPitch: SpelledPitch,
  rows: FiguredBassRow[],
  ks: KeySignature
): FiguredBassRealization {
  const nums = rows.map(r => r.number).filter((n): n is number => n !== undefined);
  const hasMotion = rows.some(r => r.motionTo !== undefined);
  const accidentalFor = (num: number): FiguredBassRow['accidental'] => {
    const match = rows.find(r => r.number === num);
    if (match) return match.accidental;
    if (num === 3) {
      const standalone = rows.find(r => r.number === undefined && r.accidental);
      if (standalone) return standalone.accidental;
    }
    return '';
  };

  let inferredInversion: FiguredInversionType = '5/3';
  if (hasMotion) {
    inferredInversion = nums.includes(6) && nums.includes(4) ? '6/4' : 'sus';
  } else if (nums.includes(6) && nums.includes(4)) {
    inferredInversion = '6/4';
  } else if (nums.includes(6) && nums.includes(5)) {
    inferredInversion = '6/5';
  } else if (nums.includes(4) && nums.includes(3)) {
    inferredInversion = '4/3';
  } else if (nums.includes(4) && nums.includes(2)) {
    inferredInversion = '4/2';
  } else if (nums.includes(2) && !nums.includes(3)) {
    inferredInversion = '4/2';
  } else if (nums.includes(7)) {
    inferredInversion = '7';
  } else if (nums.includes(6)) {
    inferredInversion = '6';
  }

  let requiredIntervals: number[];
  switch (inferredInversion) {
    case '5/3':
      requiredIntervals = [1, 3, 5];
      break;
    case '6':
      requiredIntervals = [1, 3, 6];
      break;
    case '6/4':
      requiredIntervals = [1, 4, 6];
      break;
    case '7':
      requiredIntervals = [1, 3, 5, 7];
      break;
    case '6/5':
      requiredIntervals = [1, 3, 5, 6];
      break;
    case '4/3':
      requiredIntervals = [1, 3, 4, 6];
      break;
    case '4/2':
      requiredIntervals = [1, 2, 4, 6];
      break;
    case 'sus': {
      const baseSet = new Set<number>([1, 5, ...nums]);
      if (!nums.includes(4) && !nums.includes(7) && !nums.includes(9)) {
        baseSet.add(3);
      }
      requiredIntervals = Array.from(baseSet).sort((a, b) => a - b);
      break;
    }
  }

  const expectedPitchClasses = requiredIntervals.map(iv =>
    iv === 1
      ? bassPitch
      : resolveDiatonicAboveBass(bassPitch, iv, ks, accidentalFor(iv))
  );

  const suspensionMotions: FiguredBassRealization['suspensionMotions'] = [];
  for (const row of rows) {
    if (row.number !== undefined && row.motionTo !== undefined) {
      const from = resolveDiatonicAboveBass(bassPitch, row.number, ks, row.accidental);
      const to = resolveDiatonicAboveBass(
        bassPitch,
        row.motionTo,
        ks,
        row.motionAccidental
      );
      suspensionMotions.push({
        from,
        to,
        label: formatFiguredBassRow(row)
      });
    }
  }

  // Compute modern slash chord hint using realized voices
  const realizedMap: Partial<Record<SatbVoiceId, SpelledPitch>> = { B: bassPitch };
  const voiceKeys: SatbVoiceId[] = ['T', 'A', 'S'];
  expectedPitchClasses.slice(1, 4).forEach((p, idx) => {
    realizedMap[voiceKeys[idx]] = p;
  });
  const analysis = analyzeVerticalHarmony(realizedMap, ks);

  return {
    expectedPitchClasses,
    suspensionMotions,
    inferredInversion,
    modernSlashHint:
      analysis.modernSymbol !== '?'
        ? analysis.modernSymbol
        : formatSpelledPitch(bassPitch, 'ascii', false)
  };
}

interface ChordTemplate {
  quality: VerticalHarmonyAnalysis['quality'];
  intervals: number[];
  optionalFifth?: boolean;
  suffix: string;
  romanCase: 'upper' | 'lower';
  romanSuffix: string;
}

const HARMONY_TEMPLATES: ChordTemplate[] = [
  { quality: 'Maj7', intervals: [0, 4, 7, 11], optionalFifth: true, suffix: 'Maj7', romanCase: 'upper', romanSuffix: 'Maj7' },
  { quality: 'dom7', intervals: [0, 4, 7, 10], optionalFifth: true, suffix: '7', romanCase: 'upper', romanSuffix: '7' },
  { quality: 'min7', intervals: [0, 3, 7, 10], optionalFifth: true, suffix: 'm7', romanCase: 'lower', romanSuffix: '7' },
  { quality: 'm7b5', intervals: [0, 3, 6, 10], optionalFifth: false, suffix: 'm7b5', romanCase: 'lower', romanSuffix: 'ø7' },
  { quality: 'dim7', intervals: [0, 3, 6, 9], optionalFifth: false, suffix: 'dim7', romanCase: 'lower', romanSuffix: '°7' },
  { quality: 'Maj', intervals: [0, 4, 7], optionalFifth: true, suffix: '', romanCase: 'upper', romanSuffix: '' },
  { quality: 'min', intervals: [0, 3, 7], optionalFifth: true, suffix: 'm', romanCase: 'lower', romanSuffix: '' },
  { quality: 'dim', intervals: [0, 3, 6], optionalFifth: false, suffix: 'dim', romanCase: 'lower', romanSuffix: '°' },
  { quality: 'aug', intervals: [0, 4, 8], optionalFifth: false, suffix: 'aug', romanCase: 'upper', romanSuffix: '+' },
  { quality: 'sus4', intervals: [0, 5, 7], optionalFifth: false, suffix: 'sus4', romanCase: 'upper', romanSuffix: 'sus4' }
];

const ROMAN_UPPER = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'] as const;
const ROMAN_LOWER = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii'] as const;
const MAJOR_SEMITONES = [0, 2, 4, 5, 7, 9, 11] as const;

function getScaleDegreeInfo(
  pitch: SpelledPitch,
  ks: KeySignature
): { degreeNum: number; accPrefix: string; nnsAccPrefix: string } {
  const tonicLetterIdx = LETTER_INDEX[ks.tonic.letter];
  const tonicPc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
  const notePc = spelledPitchToPitchClass(pitch);
  const relSemis = ((notePc - tonicPc) % 12 + 12) % 12;

  const letterSteps = ((LETTER_INDEX[pitch.letter] - tonicLetterIdx) % 7 + 7) % 7;
  const expectedMajorSemi = MAJOR_SEMITONES[letterSteps];
  let diff = relSemis - expectedMajorSemi;
  if (diff > 6) diff -= 12;
  if (diff < -6) diff += 12;

  const degreeNum = letterSteps + 1;
  // In minor keys, diatonic 3, 6, 7 relative to major carry b unless raised
  const accPrefix = diff === -1 ? 'b' : diff === 1 ? '#' : diff === -2 ? 'bb' : diff === 2 ? '##' : '';
  return {
    degreeNum,
    accPrefix,
    nnsAccPrefix: accPrefix
  };
}

/**
 * Analyzes a vertical SATB chord slice and yields classical Roman numeral, figured bass,
 * modern slash chord, and Nashville Number System equivalents.
 */
export function analyzeVerticalHarmony(
  voices: Partial<Record<SatbVoiceId, SpelledPitch | null>>,
  ks: KeySignature
): VerticalHarmonyAnalysis {
  const sounding = (['S', 'A', 'T', 'B'] as SatbVoiceId[])
    .map(v => voices[v])
    .filter((p): p is SpelledPitch => Boolean(p))
    .sort((a, b) => spelledPitchToMidi(a) - spelledPitchToMidi(b));

  const tonicPc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
  const leadingTonePc = (tonicPc + 11) % 12;

  if (sounding.length === 0) {
    return {
      root: null,
      bass: null,
      quality: 'unknown',
      inversion: '5/3',
      figuredBass: '',
      romanNumeral: '—',
      modernSymbol: '?',
      nnsSymbol: '—',
      isComplete: false,
      chordTonePcs: [],
      seventhPc: null,
      leadingTonePc
    };
  }

  const bass = sounding[0];
  const bassPc = spelledPitchToPitchClass(bass);

  const pcToPitch = new Map<number, SpelledPitch>();
  for (const p of sounding) {
    const pc = spelledPitchToPitchClass(p);
    if (!pcToPitch.has(pc)) pcToPitch.set(pc, p);
  }
  const uniquePcs = Array.from(pcToPitch.keys());

  let bestCandidate: {
    root: SpelledPitch;
    template: ChordTemplate;
    inversion: FiguredInversionType;
    isComplete: boolean;
    score: number;
  } | null = null;

  for (const rootCand of Array.from(pcToPitch.values())) {
    const rootPc = spelledPitchToPitchClass(rootCand);
    const relSet = new Set(uniquePcs.map(pc => ((pc - rootPc) % 12 + 12) % 12));

    for (const tmpl of HARMONY_TEMPLATES) {
      const allRequiredPresent = tmpl.intervals.every((iv, idx) => {
        if (idx === 2 && tmpl.optionalFifth && tmpl.intervals.length >= 3) {
          return true; // 5th may be omitted in strict 4-part writing
        }
        return relSet.has(iv);
      });
      if (!allRequiredPresent) continue;

      // Reject if extra pitch classes exist outside chord template
      const tmplSet = new Set(tmpl.intervals);
      const hasForeign = Array.from(relSet).some(iv => !tmplSet.has(iv));
      if (hasForeign) continue;

      const isComplete = tmpl.intervals.every(iv => relSet.has(iv));
      const bassRel = ((bassPc - rootPc) % 12 + 12) % 12;
      const isSeventh = tmpl.intervals.length === 4;

      let inversion: FiguredInversionType = isSeventh ? '7' : '5/3';
      if (bassRel === 0) {
        inversion = isSeventh ? '7' : '5/3';
      } else if (bassRel === tmpl.intervals[1]) {
        inversion = isSeventh ? '6/5' : '6';
      } else if (bassRel === tmpl.intervals[2]) {
        inversion = isSeventh ? '4/3' : '6/4';
      } else if (isSeventh && bassRel === tmpl.intervals[3]) {
        inversion = '4/2';
      } else {
        continue;
      }

      // Score candidate: complete chords > incomplete; root position > 1st inv > 2nd inv; diatonic root > chromatic
      let score = tmpl.intervals.length * 100;
      if (isComplete) score += 80;
      if (bassRel === 0) score += 45;
      else if (bassRel === tmpl.intervals[1]) score += 30;
      else if (bassRel === tmpl.intervals[2]) score += 15;

      const rootAccInKey = ks.accidentals[rootCand.letter];
      if (rootCand.alter === rootAccInKey) score += 25;

      if (!bestCandidate || score > bestCandidate.score) {
        bestCandidate = {
          root: rootCand,
          template: tmpl,
          inversion,
          isComplete,
          score
        };
      }
    }
  }

  // Pass 2: Extension-tolerant & 7th-shell / dyad implied harmony fallback (prevents '?' on valid music)
  if (!bestCandidate) {
    // 2a. Upper extensions (9, 11, #11, 13, b9, #9) or missing-3rd shell when >= 3 pcs
    for (const rootCand of Array.from(pcToPitch.values())) {
      const rootPc = spelledPitchToPitchClass(rootCand);
      const relSet = new Set(uniquePcs.map(pc => ((pc - rootPc) % 12 + 12) % 12));
      for (const tmpl of HARMONY_TEMPLATES) {
        if (tmpl.intervals.length >= 3) {
          const hasRoot = relSet.has(0);
          const hasThird = relSet.has(tmpl.intervals[1]);
          const hasSeventh = tmpl.intervals.length === 4 ? relSet.has(tmpl.intervals[3]) : true;
          const hasFifth = relSet.has(tmpl.intervals[2]);
          const shellOk = hasRoot && ((hasThird && hasSeventh) || (tmpl.intervals.length === 4 && hasSeventh && hasFifth));
          if (!shellOk) continue;

          const bassRel = ((bassPc - rootPc) % 12 + 12) % 12;
          const isSeventh = tmpl.intervals.length === 4;
          let inversion: FiguredInversionType = isSeventh ? '7' : '5/3';
          if (bassRel === 0) inversion = isSeventh ? '7' : '5/3';
          else if (bassRel === tmpl.intervals[1]) inversion = isSeventh ? '6/5' : '6';
          else if (bassRel === tmpl.intervals[2]) inversion = isSeventh ? '4/3' : '6/4';
          else if (isSeventh && bassRel === tmpl.intervals[3]) inversion = '4/2';
          else continue;

          const tmplSet = new Set(tmpl.intervals);
          const foreignCount = Array.from(relSet).filter(iv => !tmplSet.has(iv)).length;
          let score = tmpl.intervals.length * 60 - foreignCount * 30 - (hasThird ? 0 : 25);
          if (bassRel === 0) score += 35;
          if (rootCand.alter === ks.accidentals[rootCand.letter]) score += 20;

          if (!bestCandidate || score > bestCandidate.score) {
            bestCandidate = {
              root: rootCand,
              template: tmpl,
              inversion,
              isComplete: false,
              score
            };
          }
        }
      }
    }
  }

  // 2b. 1-voice unison/octave or 2-voice contrapuntal dyad implied diatonic harmony
  if (!bestCandidate && uniquePcs.length <= 2) {
    const diatonicTriadQuals: ReadonlyArray<{ semi: number; tmplIdx: number }> =
      ks.mode === 'minor'
        ? [
            { semi: 0, tmplIdx: 6 }, // i
            { semi: 2, tmplIdx: 7 }, // ii°
            { semi: 3, tmplIdx: 5 }, // III
            { semi: 5, tmplIdx: 6 }, // iv
            { semi: 7, tmplIdx: 5 }, // V (harmonic)
            { semi: 8, tmplIdx: 5 }, // VI
            { semi: 10, tmplIdx: 5 }, // VII
            { semi: 11, tmplIdx: 7 } // vii°
          ]
        : [
            { semi: 0, tmplIdx: 5 }, // I
            { semi: 2, tmplIdx: 6 }, // ii
            { semi: 4, tmplIdx: 6 }, // iii
            { semi: 5, tmplIdx: 5 }, // IV
            { semi: 7, tmplIdx: 5 }, // V
            { semi: 9, tmplIdx: 6 }, // vi
            { semi: 11, tmplIdx: 7 } // vii°
          ];

    // Prefer pitch candidates already sounding, ordered by consonance & root position
    for (const dt of diatonicTriadQuals) {
      const candRootPc = (tonicPc + dt.semi) % 12;
      const candRootPitch = pcToPitch.get(candRootPc);
      if (!candRootPitch) continue;
      const tmpl = HARMONY_TEMPLATES[dt.tmplIdx];
      const allowedPcs = new Set(tmpl.intervals.map(iv => (candRootPc + iv) % 12));
      if (!uniquePcs.every(pc => allowedPcs.has(pc))) continue;

      const bassRel = ((bassPc - candRootPc) % 12 + 12) % 12;
      let inversion: FiguredInversionType = '5/3';
      if (bassRel === 0) inversion = '5/3';
      else if (bassRel === tmpl.intervals[1]) inversion = '6';
      else if (bassRel === tmpl.intervals[2]) inversion = '6/4';
      else continue;

      let score = bassRel === 0 ? 90 : bassRel === tmpl.intervals[1] ? 70 : 40;
      if (dt.semi === 0 || dt.semi === 7 || dt.semi === 5) score += 15;
      if (!bestCandidate || score > bestCandidate.score) {
        bestCandidate = {
          root: candRootPitch,
          template: tmpl,
          inversion,
          isComplete: false,
          score
        };
      }
    }
  }

  if (!bestCandidate) {
    const bassName = formatSpelledPitch(bass, 'ascii', false);
    return {
      root: bass,
      bass,
      quality: 'unknown',
      inversion: '5/3',
      figuredBass: '',
      romanNumeral: '?',
      modernSymbol: bassName,
      nnsSymbol: `${getScaleDegreeInfo(bass, ks).nnsAccPrefix}${getScaleDegreeInfo(bass, ks).degreeNum}`,
      isComplete: false,
      chordTonePcs: uniquePcs,
      seventhPc: null,
      leadingTonePc
    };
  }

  const { root, template, inversion, isComplete } = bestCandidate;
  const rootName = formatSpelledPitch(root, 'ascii', false);
  const bassName = formatSpelledPitch(bass, 'ascii', false);
  const rootPc = spelledPitchToPitchClass(root);

  const figuredBass =
    inversion === '5/3' ? '' : inversion;

  const invFigureForRoman =
    inversion === '5/3' ? '' : inversion;

  // Compute Roman Numeral (supporting diatonic major/minor, secondary dominants, and Neapolitan bII6)
  const rootDeg = getScaleDegreeInfo(root, ks);
  const bassDeg = getScaleDegreeInfo(bass, ks);

  let romanBase =
    template.romanCase === 'upper'
      ? ROMAN_UPPER[rootDeg.degreeNum - 1]
      : ROMAN_LOWER[rootDeg.degreeNum - 1];

  // Clean minor-key Roman numeral conventions (III, VI, VII without redundant b when natural to minor)
  let romanPrefix = rootDeg.accPrefix;
  if (ks.mode === 'minor' && (rootDeg.degreeNum === 3 || rootDeg.degreeNum === 6 || rootDeg.degreeNum === 7)) {
    if (romanPrefix === 'b') romanPrefix = '';
    else if (romanPrefix === '' && rootDeg.degreeNum === 7) romanPrefix = '#';
  }

  // Secondary dominant detection: Maj or dom7 whose root is P5 above a diatonic scale degree (other than V -> I)
  // Protect native minor-key major triads (III, VI, VII, Picardy I, melodic IV) from mislabeling as V/x.
  let secondaryTarget: string | null = null;
  if (template.quality === 'dom7' || template.quality === 'Maj') {
    const relRootPc = ((rootPc - tonicPc) % 12 + 12) % 12;
    const isPrimaryDominant = relRootPc === 7;
    const isDiatonicTonicMaj = relRootPc === 0 && template.quality === 'Maj';
    const isDiatonicSubdominant = relRootPc === 5 && template.quality === 'Maj';
    const isDiatonicMinorMajor =
      ks.mode === 'minor' &&
      template.quality === 'Maj' &&
      (relRootPc === 3 || relRootPc === 8 || relRootPc === 10);

    if (!isPrimaryDominant && !isDiatonicTonicMaj && !isDiatonicSubdominant && !isDiatonicMinorMajor) {
      const targetPc = (rootPc + 5) % 12;
      const targetRel = ((targetPc - tonicPc) % 12 + 12) % 12;
      const secTargetsMajor: Record<number, string> = {
        2: 'ii',
        4: 'iii',
        5: 'IV',
        7: 'V',
        9: 'vi'
      };
      const secTargetsMinor: Record<number, string> = {
        3: 'III',
        5: 'iv',
        7: 'V',
        8: 'VI',
        10: 'VII'
      };
      const map = ks.mode === 'minor' ? secTargetsMinor : secTargetsMajor;
      if (map[targetRel]) {
        secondaryTarget = map[targetRel];
      }
    }
  }

  let romanNumeral: string;
  if (secondaryTarget) {
    romanNumeral = `V${invFigureForRoman}/${secondaryTarget}`;
  } else if (template.quality === 'm7b5') {
    romanNumeral = `${romanPrefix}${romanBase}ø${invFigureForRoman}`;
  } else if (template.quality === 'dim7') {
    romanNumeral = `${romanPrefix}${romanBase}°${invFigureForRoman}`;
  } else if (template.quality === 'Maj7') {
    romanNumeral = `${romanPrefix}${romanBase}Maj${invFigureForRoman}`;
  } else if (template.quality === 'dom7' || template.quality === 'min7') {
    romanNumeral = `${romanPrefix}${romanBase}${invFigureForRoman}`;
  } else {
    romanNumeral = `${romanPrefix}${romanBase}${template.romanSuffix}${invFigureForRoman}`;
  }

  const chordName = `${rootName}${template.suffix}`;
  const modernSymbol =
    inversion === '5/3' || inversion === '7'
      ? chordName
      : `${chordName}/${bassName}`;

  const nnsQuality =
    template.quality === 'Maj'
      ? ''
      : template.quality === 'min'
      ? 'm'
      : template.quality === 'dim'
      ? '°'
      : template.quality === 'aug'
      ? '+'
      : template.quality === 'dom7'
      ? '7'
      : template.quality === 'Maj7'
      ? 'Maj7'
      : template.quality === 'min7'
      ? 'm7'
      : template.quality === 'm7b5'
      ? 'm7b5'
      : template.quality === 'dim7'
      ? '°7'
      : 'sus4';

  const nnsBase = `${rootDeg.nnsAccPrefix}${rootDeg.degreeNum}${nnsQuality}`;
  const nnsSymbol =
    inversion === '5/3' || inversion === '7'
      ? nnsBase
      : `${nnsBase}/${bassDeg.nnsAccPrefix}${bassDeg.degreeNum}`;

  const seventhPc =
    template.intervals.length === 4 ? (rootPc + template.intervals[3]) % 12 : null;

  return {
    root,
    bass,
    quality: template.quality,
    inversion,
    figuredBass,
    romanNumeral,
    modernSymbol,
    nnsSymbol,
    isComplete,
    chordTonePcs: template.intervals.map(iv => (rootPc + iv) % 12),
    seventhPc,
    leadingTonePc
  };
}

export function formatKeyAlterationHint(alter: Alter): string {
  return formatAlter(alter, 'ascii');
}
