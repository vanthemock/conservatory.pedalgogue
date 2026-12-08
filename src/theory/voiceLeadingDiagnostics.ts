// ============================================================================
// PEDALGOGUE CONSERVATORY — VOICE-LEADING & COUNTERPOINT DIAGNOSTIC ENGINE
// Stylistic evaluators for Strict 18th-Century Chorale, Species Counterpoint,
// and Modern / Jazz Voice Leading (grounded in Aldwell & Schachter, Kennan,
// Piston, and Berklee / Dobbins)
// ============================================================================

import {
  analyzeVerticalHarmony,
  realizeFiguredBass,
  VerticalHarmonyAnalysis
} from './figuredBassEngine';
import {
  getVoiceTessituraRange,
  getVerticalSlices,
  SATB_VOICE_ORDER,
  SatbScore,
  SatbVoiceId,
  VerticalSlice,
  VoiceEvent,
  VoiceLeadingRuleProfile
} from './satbScoreModel';
import {
  formatSpelledPitch,
  intervalBetween,
  NATURAL_PC,
  SpelledPitch,
  spelledPitchToMidi,
  spelledPitchToPitchClass
} from './spelledPitch';

export type DiagnosticSeverity = 'error' | 'warning' | 'tip';

export interface VoiceLeadingDiagnostic {
  id: string;
  code: string;
  severity: DiagnosticSeverity;
  title: string;
  explanation: string;
  sourceCitation: string;
  voices: SatbVoiceId[];
  fromTick: number;
  toTick?: number;
  suggestion?: string;
}

export interface VoiceLeadingEvaluationReport {
  profile: VoiceLeadingRuleProfile;
  scorePct: number;
  errorCount: number;
  warningCount: number;
  tipCount: number;
  diagnostics: VoiceLeadingDiagnostic[];
  sliceHarmonies: Array<{ tick: number; analysis: VerticalHarmonyAnalysis }>;
}

const VOICE_LABEL: Record<SatbVoiceId, string> = {
  S: 'Soprano',
  A: 'Alto',
  T: 'Tenor',
  B: 'Bass'
};

function isTwoVoiceConsonant(iv: ReturnType<typeof intervalBetween>): boolean {
  // In strict 2-voice counterpoint (Kennan / Kitson), P4 above the lower voice is treated as dissonant.
  const simple = iv.simpleNumber;
  if (simple === 1 || simple === 5) return iv.quality === 'P';
  if (simple === 3 || simple === 6) return iv.quality === 'm' || iv.quality === 'M';
  return false;
}

function getSliceVoicePitchMap(
  slice: VerticalSlice
): Partial<Record<SatbVoiceId, SpelledPitch | null>> {
  return {
    S: slice.voices.S.pitch,
    A: slice.voices.A.pitch,
    T: slice.voices.T.pitch,
    B: slice.voices.B.pitch
  };
}

function resolveActiveVoices(score: SatbScore, profile: VoiceLeadingRuleProfile): SatbVoiceId[] {
  if (score.mode === 'two_voice_counterpoint' || profile.startsWith('species_')) {
    const populated = SATB_VOICE_ORDER.filter(v => (score.voices[v] || []).length > 0);
    if (populated.length >= 2) {
      return [populated[0], populated[populated.length - 1]];
    }
    return ['S', 'B'];
  }
  return [...SATB_VOICE_ORDER];
}

/**
 * Evaluates a SatbScore against the requested stylistic rule profile and returns
 * musical diagnostics, citations, and slice-by-slice harmonic analysis.
 */
export function evaluateSatbScore(
  score: SatbScore,
  profileOverride?: VoiceLeadingRuleProfile
): VoiceLeadingEvaluationReport {
  const profile: VoiceLeadingRuleProfile =
    profileOverride || score.ruleProfile || 'strict_chorale';
  const activeVoices = resolveActiveVoices(score, profile);
  const slices = getVerticalSlices(score);
  const diagnostics: VoiceLeadingDiagnostic[] = [];
  let diagSeq = 1;

  const pushDiag = (d: Omit<VoiceLeadingDiagnostic, 'id'>) => {
    diagnostics.push({ id: `vld_${diagSeq++}`, ...d });
  };

  const isSpecies = profile.startsWith('species_');
  const isStrictChorale = profile === 'strict_chorale';
  const isModernJazz = profile === 'modern_jazz';

  const sliceHarmonies = slices.map(slice => ({
    tick: slice.tick,
    analysis: analyzeVerticalHarmony(getSliceVoicePitchMap(slice), score.keySignature)
  }));

  const annByTick = new Map((score.annotations || []).map(a => [a.tick, a]));

  // -------------------------------------------------------------------------
  // 1. Vertical checks per slice (Crossing, Spacing, Range, Doubling, Species)
  // -------------------------------------------------------------------------
  for (let i = 0; i < slices.length; i++) {
    const slice = slices[i];
    const analysis = sliceHarmonies[i].analysis;

    // 1a. Voice crossing between adjacent active voices
    for (let vIdx = 0; vIdx < activeVoices.length - 1; vIdx++) {
      const upper = activeVoices[vIdx];
      const lower = activeVoices[vIdx + 1];
      const uPitch = slice.voices[upper].pitch;
      const lPitch = slice.voices[lower].pitch;
      if (!uPitch || !lPitch) continue;

      const uMidi = spelledPitchToMidi(uPitch);
      const lMidi = spelledPitchToMidi(lPitch);
      const diff = uMidi - lMidi;

      if (diff < 0) {
        pushDiag({
          code: 'VOICE_CROSSING',
          severity: isModernJazz ? 'warning' : 'error',
          title: `Voice Crossing (${VOICE_LABEL[upper]} & ${VOICE_LABEL[lower]})`,
          explanation: `${VOICE_LABEL[upper]} (${formatSpelledPitch(uPitch)}) drops below ${VOICE_LABEL[lower]} (${formatSpelledPitch(lPitch)}), muddying contrapuntal voice independence.`,
          sourceCitation: 'Aldwell & Schachter, Harmony & Voice Leading, Ch. 5',
          voices: [upper, lower],
          fromTick: slice.tick,
          suggestion: `Keep ${VOICE_LABEL[upper]} at or above ${VOICE_LABEL[lower]} here.`
        });
      }

      // 1b. Upper-voice spacing check (S-A <= P8, A-T <= P8 in strict SATB)
      if (isStrictChorale && upper !== 'T' && diff > 12) {
        pushDiag({
          code: 'SPACING_VIOLATION',
          severity: 'error',
          title: `Excessive Spacing (${VOICE_LABEL[upper]}–${VOICE_LABEL[lower]})`,
          explanation: `${VOICE_LABEL[upper]} (${formatSpelledPitch(uPitch)}) and ${VOICE_LABEL[lower]} (${formatSpelledPitch(lPitch)}) are separated by ${diff} semitones (more than an octave), creating a hollow gap in the upper chorale texture.`,
          sourceCitation: 'Aldwell & Schachter, Ch. 5; Piston, Harmony, Ch. 2',
          voices: [upper, lower],
          fromTick: slice.tick,
          suggestion: 'Keep adjacent upper voices (S–A and A–T) within an octave.'
        });
      }

      // 1c. Low-interval limit check for modern/jazz voicings
      if (isModernJazz && lMidi < 48 && diff > 0 && diff < 5) {
        pushDiag({
          code: 'LOW_INTERVAL_LIMIT',
          severity: 'warning',
          title: `Low-Interval Muddiness (${VOICE_LABEL[upper]}–${VOICE_LABEL[lower]})`,
          explanation: `A ${diff}-semitone interval below C3 (${formatSpelledPitch(lPitch)}–${formatSpelledPitch(uPitch)}) produces acoustic beating in the lower register.`,
          sourceCitation: 'Berklee Harmony / Dobbins, Jazz Arranging & Composing',
          voices: [upper, lower],
          fromTick: slice.tick,
          suggestion: 'Open the lower voices to at least a P5 or invert upward.'
        });
      }
    }

    // 1d. Vocal tessitura / range checks in strict_chorale
    if (isStrictChorale) {
      for (const v of activeVoices) {
        const vs = slice.voices[v];
        if (!vs.isAttack || !vs.pitch) continue;
        const midi = spelledPitchToMidi(vs.pitch);
        const range = getVoiceTessituraRange(v);
        if (midi < range.minMidi || midi > range.maxMidi) {
          pushDiag({
            code: 'RANGE_VIOLATION',
            severity: 'warning',
            title: `${range.label} Range Exceeded`,
            explanation: `${formatSpelledPitch(vs.pitch)} lies outside standard choral ${range.label} tessitura (${range.minLabel}–${range.maxLabel}).`,
            sourceCitation: 'Piston, Harmony, Ch. 2',
            voices: [v],
            fromTick: slice.tick
          });
        }
      }
    }

    // 1d-bis. Figured Bass validation & incomplete scaffold voicing check
    if (isStrictChorale) {
      const ann = annByTick.get(slice.tick);
      const soundingCount = activeVoices.filter(v => slice.voices[v].pitch !== null).length;

      if (soundingCount > 0 && soundingCount < 4 && (ann || score.modelSolution)) {
        pushDiag({
          code: 'INCOMPLETE_VOICING',
          severity: 'warning',
          title: `Incomplete SATB Realization (${soundingCount}/4 voices)`,
          explanation: `Only ${soundingCount} of 4 voices sound at this beat. Enter all remaining S, A, T, B parts to complete the chorale texture.`,
          sourceCitation: 'Aldwell & Schachter, Ch. 5',
          voices: activeVoices.filter(v => slice.voices[v].pitch === null),
          fromTick: slice.tick
        });
      }

      if (ann?.figuredBass && ann.figuredBass.length > 0 && slice.voices.B.pitch && soundingCount >= 3) {
        const fbRealization = realizeFiguredBass(
          slice.voices.B.pitch,
          ann.figuredBass,
          score.keySignature
        );
        const upperPcs = new Set(
          (['S', 'A', 'T'] as SatbVoiceId[])
            .map(v => slice.voices[v].pitch)
            .filter((p): p is SpelledPitch => Boolean(p))
            .map(spelledPitchToPitchClass)
        );
        const bassPc = spelledPitchToPitchClass(slice.voices.B.pitch);
        const missingTones = fbRealization.expectedPitchClasses.filter((expPitch, idx) => {
          if (idx === 0) return false; // Bass is the anchor
          const expPc = spelledPitchToPitchClass(expPitch);
          if (expPc === bassPc) return false;
          // Allow omitted 5th only on plain root-position triads (5/3)
          if (fbRealization.inferredInversion === '5/3' && idx === 2) return false;
          return !upperPcs.has(expPc);
        });
        if (missingTones.length > 0) {
          pushDiag({
            code: 'FIGURED_BASS_MISMATCH',
            severity: 'error',
            title: `Figured Bass Realization Mismatch (${fbRealization.inferredInversion})`,
            explanation: `The realized upper voices are missing required figured-bass pitch(es): ${missingTones.map(p => formatSpelledPitch(p, 'unicode', false)).join(', ')} above bass ${formatSpelledPitch(slice.voices.B.pitch, 'unicode', false)}.`,
            sourceCitation: 'Aldwell & Schachter, Ch. 7, 13 & 19',
            voices: ['S', 'A', 'T', 'B'],
            fromTick: slice.tick,
            suggestion: `Include ${missingTones.map(p => formatSpelledPitch(p, 'unicode', false)).join(', ')} to satisfy the figure.`
          });
        }
      }

      // Missing chordal 3rd check on complete 4-voice slices
      if (soundingCount === 4 && analysis.quality === 'unknown') {
        const bassP = slice.voices.B.pitch;
        if (bassP) {
          const bPc = spelledPitchToPitchClass(bassP);
          const upperRels = activeVoices
            .map(v => slice.voices[v].pitch)
            .filter((p): p is SpelledPitch => Boolean(p))
            .map(p => ((spelledPitchToPitchClass(p) - bPc) % 12 + 12) % 12);
          if (!upperRels.includes(3) && !upperRels.includes(4) && upperRels.includes(7)) {
            pushDiag({
              code: 'MISSING_CHORDAL_THIRD',
              severity: 'warning',
              title: 'Open Fifth / Missing Chordal Third',
              explanation: 'A 4-part triad lacks its 3rd above the root, leaving an ambiguous open-fifth sonority.',
              sourceCitation: 'Piston, Harmony, Ch. 2',
              voices: ['S', 'A', 'T', 'B'],
              fromTick: slice.tick
            });
          }
        }
      }

      // Doubled chordal 7th check
      if (analysis.seventhPc !== null) {
        const voicesOn7th = activeVoices.filter(v => {
          const p = slice.voices[v].pitch;
          return p && spelledPitchToPitchClass(p) === analysis.seventhPc;
        });
        if (voicesOn7th.length >= 2) {
          pushDiag({
            code: 'DOUBLED_SEVENTH',
            severity: 'error',
            title: 'Doubled Chordal Seventh',
            explanation: `The chordal 7th is doubled across ${voicesOn7th.map(v => VOICE_LABEL[v]).join(' & ')}. Because the 7th resolves downward by step, doubling it forces parallel octaves/unisons or an unresolved dissonance.`,
            sourceCitation: 'Aldwell & Schachter, Ch. 22',
            voices: voicesOn7th,
            fromTick: slice.tick
          });
        }
      }
    }

    // 1e. Doubled leading tone in dominant-function chords
    if (isStrictChorale) {
      const ltPc = analysis.leadingTonePc;
      const voicesOnLt = activeVoices.filter(v => {
        const p = slice.voices[v].pitch;
        return p && spelledPitchToPitchClass(p) === ltPc;
      });
      const isDomOrLeading =
        analysis.romanNumeral.startsWith('V') ||
        analysis.romanNumeral.startsWith('vii') ||
        analysis.romanNumeral.includes('°');
      if (voicesOnLt.length >= 2 && isDomOrLeading) {
        pushDiag({
          code: 'DOUBLED_LEADING_TONE',
          severity: 'error',
          title: 'Doubled Leading Tone',
          explanation: `The leading tone is doubled across ${voicesOnLt.map(v => VOICE_LABEL[v]).join(' & ')}. Because the leading tone demands upward resolution to tonic, doubling it either creates parallel octaves or forces one voice into an unnatural frustration.`,
          sourceCitation: 'Aldwell & Schachter, Ch. 5',
          voices: voicesOnLt,
          fromTick: slice.tick,
          suggestion: 'Double the root or fifth instead, keeping only one leading tone.'
        });
      }
    }

    // 1f. Contextual 6/4 chord validation
    if (isStrictChorale && analysis.inversion === '6/4' && analysis.bass) {
      const prevH = i > 0 ? sliceHarmonies[i - 1].analysis : null;
      const nextH = i < slices.length - 1 ? sliceHarmonies[i + 1].analysis : null;
      const curBassPc = spelledPitchToPitchClass(analysis.bass);
      const prevBassPc = prevH?.bass ? spelledPitchToPitchClass(prevH.bass) : null;
      const nextBassPc = nextH?.bass ? spelledPitchToPitchClass(nextH.bass) : null;

      const tonicPc =
        ((NATURAL_PC[score.keySignature.tonic.letter] + score.keySignature.tonic.alter) % 12 +
          12) %
        12;
      const domPc = (tonicPc + 7) % 12;

      const isCadential64 =
        curBassPc === domPc &&
        nextBassPc === domPc &&
        (nextH?.inversion === '5/3' || nextH?.inversion === '7');

      const prevBassMidi = prevH?.bass ? spelledPitchToMidi(prevH.bass) : null;
      const curBassMidi = spelledPitchToMidi(analysis.bass);
      const nextBassMidi = nextH?.bass ? spelledPitchToMidi(nextH.bass) : null;
      const isPassing64 =
        prevBassMidi !== null &&
        nextBassMidi !== null &&
        Math.abs(curBassMidi - prevBassMidi) <= 2 &&
        Math.abs(nextBassMidi - curBassMidi) <= 2 &&
        (curBassMidi - prevBassMidi) * (nextBassMidi - curBassMidi) > 0;

      const isPedal64 = prevBassPc === curBassPc && nextBassPc === curBassPc;
      const isArpeggiated64 =
        (prevH?.root &&
          analysis.root &&
          spelledPitchToPitchClass(prevH.root) === spelledPitchToPitchClass(analysis.root)) ||
        (nextH?.root &&
          analysis.root &&
          spelledPitchToPitchClass(nextH.root) === spelledPitchToPitchClass(analysis.root));

      if (!isCadential64 && !isPassing64 && !isPedal64 && !isArpeggiated64) {
        pushDiag({
          code: 'UNSUPPORTED_SIX_FOUR',
          severity: 'warning',
          title: 'Unsupported Second-Inversion (6/4) Chord',
          explanation: `A 6/4 chord contains a fourth above the bass, which acts as a dissonance in 18th-century harmony. Here it does not clearly function as a Cadential, Passing, Pedal, or Arpeggiated 6/4.`,
          sourceCitation: 'Aldwell & Schachter, Ch. 19 ("6/4 Chords")',
          voices: ['B'],
          fromTick: slice.tick,
          suggestion: 'Use 6/4 as a Cadential (resolving to V5/3 on scale degree 5), Passing, or Pedal sonority.'
        });
      }
    }

    // 1g. Species Counterpoint vertical consonance / dissonance rules
    if (isSpecies && activeVoices.length === 2) {
      const upperV = activeVoices[0];
      const lowerV = activeVoices[1];
      const up = slice.voices[upperV].pitch;
      const lo = slice.voices[lowerV].pitch;
      if (up && lo) {
        const iv = intervalBetween(lo, up);
        const consonant = isTwoVoiceConsonant(iv);
        const isFirstOrLast = i === 0 || i === slices.length - 1;

        if (isFirstOrLast && !(iv.simpleNumber === 1 && iv.quality === 'P') && !(iv.simpleNumber === 5 && iv.quality === 'P' && i === 0)) {
          if (i === 0 && iv.simpleNumber !== 1 && iv.simpleNumber !== 5) {
            pushDiag({
              code: 'SPECIES_OPENING_INTERVAL',
              severity: 'warning',
              title: `Non-Perfect Opening Interval (${iv.shortName})`,
              explanation: `Two-voice species counterpoint normally opens on a Perfect Unison, 5th, or Octave to establish the tonal frame cleanly.`,
              sourceCitation: 'Kennan, Counterpoint, Ch. 2',
              voices: [upperV, lowerV],
              fromTick: slice.tick
            });
          }
          if (i === slices.length - 1 && iv.simpleNumber !== 1) {
            pushDiag({
              code: 'SPECIES_CADENCE_INTERVAL',
              severity: 'error',
              title: `Counterpoint Must Close on P1 or P8 (found ${iv.shortName})`,
              explanation: `A species counterpoint cadence requires a Perfect Unison or Octave on the final downbeat, approached in contrary stepwise motion (M6→P8 or m3→P1).`,
              sourceCitation: 'Kennan, Counterpoint, Ch. 2; Norden',
              voices: [upperV, lowerV],
              fromTick: slice.tick
            });
          }
        }

        if (profile === 'species_1' && !consonant) {
          const p4Note =
            iv.simpleNumber === 4 && iv.quality === 'P'
              ? ' Remember that in 2-voice counterpoint, the Perfect 4th above the bass is treated as a dissonance!'
              : '';
          pushDiag({
            code: 'SPECIES1_DISSONANCE',
            severity: 'error',
            title: `Dissonant Vertical Interval in 1st Species (${iv.shortName})`,
            explanation: `First species (note-against-note) permits only consonant intervals (P1, m3, M3, P5, m6, M6, P8).${p4Note}`,
            sourceCitation: 'Kennan, Counterpoint, Ch. 2; Kitson, Ch. 2',
            voices: [upperV, lowerV],
            fromTick: slice.tick
          });
        } else if ((profile === 'species_2' || profile === 'species_3') && !consonant) {
          if (slice.isStrongBeat) {
            pushDiag({
              code: 'SPECIES_STRONG_BEAT_DISSONANCE',
              severity: 'error',
              title: `Unprepared Strong-Beat Dissonance (${iv.shortName})`,
              explanation: `In ${profile === 'species_2' ? '2nd' : '3rd'} species, downbeats/strong beats must be consonant; dissonances belong on weak beats as passing or neighbor figures.`,
              sourceCitation: 'Kennan, Counterpoint, Ch. 3–4',
              voices: [upperV, lowerV],
              fromTick: slice.tick
            });
          } else if (i > 0 && i < slices.length - 1) {
            const prevUp = slices[i - 1].voices[upperV].pitch;
            const nextUp = slices[i + 1].voices[upperV].pitch;
            if (prevUp && nextUp) {
              const inStep = Math.abs(spelledPitchToMidi(up) - spelledPitchToMidi(prevUp));
              const outStep = Math.abs(spelledPitchToMidi(nextUp) - spelledPitchToMidi(up));
              const isCambiata =
                profile === 'species_3' &&
                inStep <= 2 &&
                outStep >= 3 &&
                outStep <= 4;
              if ((inStep > 2 || outStep > 2) && !isCambiata) {
                pushDiag({
                  code: 'SPECIES_ILLEGAL_DISSONANCE_LEAP',
                  severity: 'error',
                  title: `Dissonance Approached or Left by Leap (${iv.shortName})`,
                  explanation: `Weak-beat dissonances in ${profile === 'species_2' ? '2nd' : '3rd'} species must be passing or neighbor tones approached and left strictly by step.`,
                  sourceCitation: 'Kennan, Counterpoint, Ch. 3–4; Fux, Gradus ad Parnassum',
                  voices: [upperV, lowerV],
                  fromTick: slice.tick
                });
              }
            }
          }
        } else if (profile === 'species_4' && !consonant) {
          if (slice.isStrongBeat) {
            // Must be prepared (held/tied from previous consonant slice) and resolved down by step
            const upperHeld = slice.voices[upperV].isHeld || slice.voices[upperV].event?.tieFromPrev;
            const lowerHeld = slice.voices[lowerV].isHeld || slice.voices[lowerV].event?.tieFromPrev;
            const suspendedVoice = upperHeld ? upperV : lowerHeld ? lowerV : null;

            const prevSlice = i > 0 ? slices[i - 1] : null;
            const prevUp = prevSlice?.voices[upperV].pitch;
            const prevLo = prevSlice?.voices[lowerV].pitch;
            const wasPrepConsonant =
              prevUp && prevLo ? isTwoVoiceConsonant(intervalBetween(prevLo, prevUp)) : false;

            if (!suspendedVoice || !wasPrepConsonant) {
              pushDiag({
                code: 'SPECIES4_UNPREPARED_DISSONANCE',
                severity: 'error',
                title: `Unprepared Strong-Beat Dissonance in 4th Species (${iv.shortName})`,
                explanation: `4th-species strong-beat dissonances (like 7–6, 4–3, 9–8, or bass 2–3) must be prepared as a consonant note tied over from the preceding weak beat.`,
                sourceCitation: 'Kennan, Counterpoint, Ch. 5; Piston, Counterpoint',
                voices: [upperV, lowerV],
                fromTick: slice.tick
              });
            } else {
              const nextSlice = slices[i + 1];
              const curSuspPitch = slice.voices[suspendedVoice].pitch;
              const nextSuspPitch = nextSlice?.voices[suspendedVoice].pitch;
              if (curSuspPitch && nextSuspPitch) {
                const resSemis = spelledPitchToMidi(nextSuspPitch) - spelledPitchToMidi(curSuspPitch);
                if (resSemis !== -1 && resSemis !== -2) {
                  pushDiag({
                    code: 'SPECIES4_UNRESOLVED_SUSPENSION',
                    severity: 'error',
                    title: `Improperly Resolved Suspension in ${VOICE_LABEL[suspendedVoice]}`,
                    explanation: `A prepared suspension (${iv.shortName}) must resolve downward by step (-1 or -2 semitones) on the next beat rather than holding or leaping (${resSemis >= 0 ? '+' : ''}${resSemis} st).`,
                    sourceCitation: 'Kennan, Counterpoint, Ch. 5; Aldwell & Schachter, Ch. 17',
                    voices: [suspendedVoice],
                    fromTick: slice.tick,
                    toTick: nextSlice.tick
                  });
                }
              }
            }
          }
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // 2. Voice-Pair Transition Checks (Parallels, Direct, Overlap, Tendency Tones)
  // -------------------------------------------------------------------------
  for (let i = 0; i < slices.length - 1; i++) {
    const s1 = slices[i];
    const s2 = slices[i + 1];
    const h1 = sliceHarmonies[i].analysis;
    const h2 = sliceHarmonies[i + 1].analysis;

    // 2a. Pairwise parallels & overlaps
    for (let a = 0; a < activeVoices.length; a++) {
      for (let b = a + 1; b < activeVoices.length; b++) {
        const v1 = activeVoices[a];
        const v2 = activeVoices[b];
        const p1a = s1.voices[v1].pitch;
        const p2a = s1.voices[v2].pitch;
        const p1b = s2.voices[v1].pitch;
        const p2b = s2.voices[v2].pitch;
        if (!p1a || !p2a || !p1b || !p2b) continue;

        const m1a = spelledPitchToMidi(p1a);
        const m2a = spelledPitchToMidi(p2a);
        const m1b = spelledPitchToMidi(p1b);
        const m2b = spelledPitchToMidi(p2b);

        const move1 = m1b - m1a;
        const move2 = m2b - m2a;

        // Voice overlap check for adjacent voices
        if (b === a + 1 && !isModernJazz) {
          if (m1b < m2a || m2b > m1a) {
            pushDiag({
              code: 'VOICE_OVERLAP',
              severity: 'warning',
              title: `Voice Overlap (${VOICE_LABEL[v1]} & ${VOICE_LABEL[v2]})`,
              explanation: `${VOICE_LABEL[v1]} or ${VOICE_LABEL[v2]} moves past the pitch just vacated by its neighbor, blurring voice tracking.`,
              sourceCitation: 'Aldwell & Schachter, Ch. 5',
              voices: [v1, v2],
              fromTick: s1.tick,
              toTick: s2.tick
            });
          }
        }

        // Skip parallel motion checks if either voice is stationary
        if (move1 === 0 || move2 === 0) continue;

        const ivA = intervalBetween(p2a, p1a);
        const ivB = intervalBetween(p2b, p1b);
        const diffA = Math.abs(m1a - m2a);
        const diffB = Math.abs(m1b - m2b);

        // Parallel Unisons
        if (diffA === 0 && diffB === 0) {
          pushDiag({
            code: 'PARALLEL_UNISON',
            severity: 'error',
            title: `Parallel Unisons (${VOICE_LABEL[v1]} & ${VOICE_LABEL[v2]})`,
            explanation: `${VOICE_LABEL[v1]} and ${VOICE_LABEL[v2]} move together in unison, collapsing two independent parts into one.`,
            sourceCitation: 'Aldwell & Schachter, Ch. 5; Kennan, Ch. 2',
            voices: [v1, v2],
            fromTick: s1.tick,
            toTick: s2.tick
          });
          continue;
        }

        // Parallel vs. Contrary Octaves
        const isSameDir = move1 * move2 > 0;
        if (diffA > 0 && diffB > 0 && diffA % 12 === 0 && diffB % 12 === 0) {
          const isOuter = v1 === activeVoices[0] && v2 === activeVoices[activeVoices.length - 1];
          if (!isModernJazz || isOuter) {
            pushDiag({
              code: isSameDir ? 'PARALLEL_OCTAVE' : 'CONTRARY_OCTAVE',
              severity: isSameDir && !isModernJazz ? 'error' : 'warning',
              title: `${isSameDir ? 'Parallel' : 'Contrary'} Octaves (${VOICE_LABEL[v1]} & ${VOICE_LABEL[v2]})`,
              explanation: `${VOICE_LABEL[v1]} (${formatSpelledPitch(p1a)}→${formatSpelledPitch(p1b)}) and ${VOICE_LABEL[v2]} (${formatSpelledPitch(p2a)}→${formatSpelledPitch(p2b)}) move in ${isSameDir ? 'parallel' : 'contrary'} octaves, weakening contrapuntal independence.`,
              sourceCitation: 'Aldwell & Schachter, Ch. 5; Piston, Ch. 2',
              voices: [v1, v2],
              fromTick: s1.tick,
              toTick: s2.tick,
              suggestion: 'Counter-move one voice into an imperfect consonance (3rd or 6th).'
            });
          }
          continue;
        }

        // Parallel vs. Contrary Perfect Fifths
        const isP5a = ivA.simpleNumber === 5 && ivA.quality === 'P';
        const isP5b = ivB.simpleNumber === 5 && ivB.quality === 'P';
        if (isP5a && isP5b) {
          if (!isModernJazz) {
            pushDiag({
              code: isSameDir ? 'PARALLEL_FIFTH' : 'CONTRARY_FIFTH',
              severity: isSameDir ? 'error' : 'warning',
              title: `${isSameDir ? 'Parallel' : 'Contrary'} Fifths (${VOICE_LABEL[v1]} & ${VOICE_LABEL[v2]})`,
              explanation: `${VOICE_LABEL[v1]} (${formatSpelledPitch(p1a)}→${formatSpelledPitch(p1b)}) and ${VOICE_LABEL[v2]} (${formatSpelledPitch(p2a)}→${formatSpelledPitch(p2b)}) move in ${isSameDir ? 'parallel' : 'contrary'} perfect fifths.`,
              sourceCitation: 'Aldwell & Schachter, Ch. 5; Kennan, Ch. 2',
              voices: [v1, v2],
              fromTick: s1.tick,
              toTick: s2.tick,
              suggestion: 'Keep a common tone or alter one voice to a 3rd or 6th.'
            });
          }
          continue;
        }

        // Unequal fifths (d5 -> P5 involving bass)
        if (
          isStrictChorale &&
          v2 === 'B' &&
          ivA.simpleNumber === 5 &&
          ivA.quality === 'd' &&
          isP5b
        ) {
          pushDiag({
            code: 'UNEQUAL_FIFTH',
            severity: 'warning',
            title: `Unequal Fifth (d5 → P5) with Bass (${VOICE_LABEL[v1]})`,
            explanation: `Moving from a diminished 5th into a perfect 5th directly above the Bass creates a hidden fifth exposure.`,
            sourceCitation: 'Aldwell & Schachter, Ch. 5',
            voices: [v1, v2],
            fromTick: s1.tick,
            toTick: s2.tick
          });
        }

        // Direct (Hidden) Fifths / Octaves in outer voices
        const isOuterPair = v1 === activeVoices[0] && v2 === activeVoices[activeVoices.length - 1];
        if ((isStrictChorale || isSpecies) && isOuterPair && move1 * move2 > 0 && Math.abs(move1) > 2) {
          if (diffB > 0 && diffB % 12 === 0) {
            pushDiag({
              code: 'DIRECT_OCTAVE',
              severity: isSpecies ? 'error' : 'warning',
              title: 'Direct (Hidden) Octave in Outer Voices',
              explanation: `Soprano leaps (${Math.abs(move1)} st) in similar motion with the Bass into an octave (${formatSpelledPitch(p1b)} / ${formatSpelledPitch(p2b)}).`,
              sourceCitation: 'Aldwell & Schachter, Ch. 5; Kennan, Ch. 2',
              voices: [v1, v2],
              fromTick: s1.tick,
              toTick: s2.tick,
              suggestion: 'Approach the outer-voice octave by step in the upper voice or in contrary motion.'
            });
          } else if (isP5b) {
            pushDiag({
              code: 'DIRECT_FIFTH',
              severity: isSpecies ? 'error' : 'warning',
              title: 'Direct (Hidden) Fifth in Outer Voices',
              explanation: `Soprano leaps (${Math.abs(move1)} st) in similar motion with the Bass into a perfect fifth.`,
              sourceCitation: 'Aldwell & Schachter, Ch. 5; Kennan, Ch. 2',
              voices: [v1, v2],
              fromTick: s1.tick,
              toTick: s2.tick
            });
          }
        }
      }
    }

    // 2b. Tendency tone resolutions (strict_chorale)
    if (isStrictChorale) {
      // Chordal 7th resolution (must resolve down by step when harmony changes)
      if (h1.seventhPc !== null && h1.modernSymbol !== h2.modernSymbol) {
        for (const v of activeVoices) {
          const p1 = s1.voices[v].pitch;
          const p2 = s2.voices[v].pitch;
          if (!p1 || !p2) continue;
          if (spelledPitchToPitchClass(p1) === h1.seventhPc && s2.voices[v].isAttack) {
            const delta = spelledPitchToMidi(p2) - spelledPitchToMidi(p1);
            if (delta !== -1 && delta !== -2 && delta !== 0) {
              pushDiag({
                code: 'UNRESOLVED_SEVENTH',
                severity: 'error',
                title: `Unresolved Chordal 7th in ${VOICE_LABEL[v]}`,
                explanation: `The chordal 7th (${formatSpelledPitch(p1)}) in ${VOICE_LABEL[v]} creates downward harmonic gravity and should resolve down by step (-1 or -2 semitones), not move by ${delta > 0 ? '+' : ''}${delta} st.`,
                sourceCitation: 'Aldwell & Schachter, Ch. 22 ("The Dominant Seventh")',
                voices: [v],
                fromTick: s1.tick,
                toTick: s2.tick,
                suggestion: 'Resolve the 7th down by half or whole step into the 3rd of the target chord.'
              });
            }
          }
        }
      }

      // Outer-voice leading tone resolution (V/V7/vii° -> I/i/vi)
      const h1IsDom = h1.romanNumeral.startsWith('V') || h1.romanNumeral.startsWith('vii');
      const h2IsTonicOrSubmed =
        h2.romanNumeral.startsWith('I') ||
        h2.romanNumeral.startsWith('i') ||
        h2.romanNumeral.startsWith('vi') ||
        h2.romanNumeral.startsWith('VI');
      if (h1IsDom && h2IsTonicOrSubmed) {
        for (const outerV of ['S', 'B'] as const) {
          const p1 = s1.voices[outerV].pitch;
          const p2 = s2.voices[outerV].pitch;
          if (p1 && p2 && spelledPitchToPitchClass(p1) === h1.leadingTonePc) {
            const delta = spelledPitchToMidi(p2) - spelledPitchToMidi(p1);
            if (delta !== 1) {
              pushDiag({
                code: 'UNRESOLVED_LEADING_TONE',
                severity: 'error',
                title: `Unresolved Outer-Voice Leading Tone (${VOICE_LABEL[outerV]})`,
                explanation: `${VOICE_LABEL[outerV]} carries the leading tone (${formatSpelledPitch(p1)}) into a tonic/submediant resolution, which demands an upward half-step resolution to tonic.`,
                sourceCitation: 'Aldwell & Schachter, Ch. 5 & 9',
                voices: [outerV],
                fromTick: s1.tick,
                toTick: s2.tick
              });
            }
          }
        }

        // Deceptive cadence (V -> vi/VI) 3rd doubling note
        if (
          (h2.romanNumeral === 'vi' || h2.romanNumeral === 'VI') &&
          h2.root
        ) {
          const viThirdPc = (spelledPitchToPitchClass(h2.root) + (h2.quality === 'min' ? 3 : 4)) % 12;
          const thirdCount = activeVoices.filter(v => {
            const p = s2.voices[v].pitch;
            return p && spelledPitchToPitchClass(p) === viThirdPc;
          }).length;
          if (thirdCount >= 2) {
            pushDiag({
              code: 'DECEPTIVE_CADENCE_DOUBLING',
              severity: 'tip',
              title: 'Idiomatic Deceptive Cadence (V → vi) Doubling',
              explanation: `Doubling the 3rd (tonic pitch) of vi cleanly resolves the leading tone up while avoiding parallel fifths/octaves.`,
              sourceCitation: 'Aldwell & Schachter, Ch. 11 ("The Deceptive Cadence")',
              voices: ['S', 'B'],
              fromTick: s2.tick
            });
          } else {
            pushDiag({
              code: 'DECEPTIVE_CADENCE_DOUBLING',
              severity: 'warning',
              title: 'Deceptive Cadence (V → vi) Doubling Opportunity',
              explanation: `In a V → vi deceptive progression, doubling the 3rd of vi (the tonic scale degree) is strongly preferred to avoid parallels and satisfy tendency-tone resolutions.`,
              sourceCitation: 'Aldwell & Schachter, Ch. 11',
              voices: ['S', 'A', 'T', 'B'],
              fromTick: s2.tick
            });
          }
        }
      }
    }

    // 2c. Strict Chorale Suspension Audit (4-3, 7-6, 9-8, 2-3)
    if (isStrictChorale && s1.isStrongBeat && s1.voices.B.pitch) {
      const bassMidi = spelledPitchToMidi(s1.voices.B.pitch);
      for (const v of activeVoices) {
        if (v === 'B') continue;
        const ev = s1.voices[v].event;
        const p1 = s1.voices[v].pitch;
        const p2 = s2.voices[v].pitch;
        if (!ev || !p1 || !p2) continue;
        const isHeldOrTied = s1.voices[v].isHeld || Boolean(ev.tieFromPrev);
        if (!isHeldOrTied) continue;
        const ivBass = intervalBetween(s1.voices.B.pitch, p1);
        const isSuspendedDissonance =
          ivBass.simpleNumber === 4 || ivBass.simpleNumber === 7 || ivBass.simpleNumber === 2;
        if (isSuspendedDissonance && spelledPitchToMidi(p1) > bassMidi) {
          const resDelta = spelledPitchToMidi(p2) - spelledPitchToMidi(p1);
          if (resDelta !== -1 && resDelta !== -2 && ev.nctTag !== 'RET') {
            pushDiag({
              code: 'UNRESOLVED_SUSPENSION',
              severity: 'error',
              title: `Unresolved ${ivBass.simpleNumber}–${ivBass.simpleNumber - 1} Suspension in ${VOICE_LABEL[v]}`,
              explanation: `The suspended dissonance (${formatSpelledPitch(p1)}) prepared from the weak beat should resolve downward by step (-1 or -2 semitones).`,
              sourceCitation: 'Aldwell & Schachter, Ch. 17 ("Suspensions")',
              voices: [v],
              fromTick: s1.tick,
              toTick: s2.tick
            });
          }
        }
      }
    }
  }

  // -------------------------------------------------------------------------
  // 2d. >3 consecutive parallel 3rds or 6ths in 2-voice counterpoint
  // -------------------------------------------------------------------------
  if (isSpecies && activeVoices.length === 2 && slices.length >= 4) {
    const [upperV, lowerV] = activeVoices;
    let streak = 0;
    let streakStartTick = 0;
    let prevSimple = -1;
    for (const s of slices) {
      const up = s.voices[upperV].pitch;
      const lo = s.voices[lowerV].pitch;
      if (!up || !lo) {
        streak = 0;
        prevSimple = -1;
        continue;
      }
      const iv = intervalBetween(lo, up);
      if ((iv.simpleNumber === 3 || iv.simpleNumber === 6) && iv.simpleNumber === prevSimple) {
        streak += 1;
        if (streak === 4) {
          pushDiag({
            code: 'EXCESSIVE_PARALLEL_IMPERFECT',
            severity: 'warning',
            title: `More Than Three Consecutive ${iv.simpleNumber === 3 ? '3rds' : '6ths'}`,
            explanation: `Four or more parallel ${iv.simpleNumber === 3 ? 'thirds' : 'sixths'} in a row reduce contrapuntal independence; break the chain with contrary motion or a 5th/octave.`,
            sourceCitation: 'Kennan, Counterpoint, Ch. 2',
            voices: [upperV, lowerV],
            fromTick: streakStartTick,
            toTick: s.tick
          });
        }
      } else {
        streak = 1;
        prevSimple = iv.simpleNumber;
        streakStartTick = s.tick;
      }
    }
  }

  // -------------------------------------------------------------------------
  // 3. Melodic Line Craft per Voice (Augmented leaps, unrecovered leaps)
  // -------------------------------------------------------------------------
  if (isStrictChorale || isSpecies) {
    for (const v of activeVoices) {
      const notes = (score.voices[v] || []).filter(
        (ev): ev is VoiceEvent & { pitch: SpelledPitch } => ev.pitch !== null
      );
      for (let i = 0; i < notes.length - 1; i++) {
        const iv = intervalBetween(notes[i].pitch, notes[i + 1].pitch);
        const absSemis = Math.abs(iv.semitones);
        if (iv.quality === 'A' && (iv.simpleNumber === 2 || iv.simpleNumber === 4)) {
          pushDiag({
            code: 'MELODIC_AUGMENTED_INTERVAL',
            severity: 'warning',
            title: `Melodic ${iv.shortName} in ${VOICE_LABEL[v]}`,
            explanation: `Melodic ${iv.shortName} (${formatSpelledPitch(notes[i].pitch)}→${formatSpelledPitch(notes[i + 1].pitch)}) is awkward to sing and disrupts smooth vocal line continuity.`,
            sourceCitation: 'Kennan, Counterpoint, Ch. 2; Aldwell & Schachter, Ch. 5',
            voices: [v],
            fromTick: notes[i].startTick,
            toTick: notes[i + 1].startTick
          });
        }
        if (absSemis >= 8 && i + 2 < notes.length) {
          const nextIv = intervalBetween(notes[i + 1].pitch, notes[i + 2].pitch);
          const sameDir = iv.semitones * nextIv.semitones > 0;
          if (sameDir || Math.abs(nextIv.semitones) > 2) {
            pushDiag({
              code: 'UNRECOVERED_LEAP',
              severity: 'tip',
              title: `Leap Recovery Opportunity in ${VOICE_LABEL[v]}`,
              explanation: `After a wide leap (${iv.shortName}), classical melody typically reverses direction by step to balance the contour.`,
              sourceCitation: 'Kennan, Counterpoint, Ch. 2',
              voices: [v],
              fromTick: notes[i].startTick,
              toTick: notes[i + 2].startTick
            });
          }
        }
      }
    }
  }

  const errorCount = diagnostics.filter(d => d.severity === 'error').length;
  const warningCount = diagnostics.filter(d => d.severity === 'warning').length;
  const tipCount = diagnostics.filter(d => d.severity === 'tip').length;
  const scorePct = Math.max(0, Math.min(100, 100 - errorCount * 15 - warningCount * 5));

  return {
    profile,
    scorePct,
    errorCount,
    warningCount,
    tipCount,
    diagnostics,
    sliceHarmonies
  };
}
