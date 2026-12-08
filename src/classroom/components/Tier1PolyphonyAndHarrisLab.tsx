// ============================================================================
// PEDALGOGUE CONSERVATORY — TIER 1 POLYPHONY, PARTIMENTO & BARRY HARRIS LAB
//   1. Barry Harris 6th-Diminished 4-Way Close / Drop-2 + Borrowed Tones
//   2. Galant Partimento Schemata (Prinner, Romanesca, Monte, Fonte, etc.)
//   3. Invertible Counterpoint, Real/Tonal Fugue + 3-Voice Exposition +
//      Coker / Bergonzi 4-Stage ♩=120 Cycle Trainer
// ============================================================================

import React, { useMemo, useState } from 'react';
import { Music, Play, Sliders, Volume2 } from 'lucide-react';
import { CurriculumTierId } from '../masteryLedger';
import { SatbScore, SatbVoiceId } from '../../theory/satbScoreModel';
import { SpelledPitch, spelledPitchToMidi } from '../../theory/spelledPitch';
import {
  BarryHarrisScaleType,
  BarryHarrisVoicingStyle,
  borrowBarryHarrisDimTones,
  buildBarryHarrisHarmonizedScale,
  buildCokerFourCycleDrill,
  buildPartimentoSchema,
  CokerPatternId,
  PartimentoSchemaId
} from '../../theory/barryHarrisAndPartimentoEngine';
import {
  analyzeInvertibleCounterpoint,
  buildThreeVoiceFugueExpositionScore,
  buildTwoPartCanonScore,
  generateFugueAnswer,
  InversionInterval
} from '../../theory/polyphonicCounterpointFugueEngine';
import { soundEngine } from '../../services/soundEngine';
import { Note } from '../../utils/musicTheory';
import { ConservatoryMusicalFigure } from './ConservatoryMusicalFigure';
import { ConceptSendMenu } from './ConceptSendMenu';
import { conceptToContextAttrs, useConservatoryStudioBus } from '../conservatoryConceptBus';
import type { ConservatoryConceptPayload } from '../../types/studioBridge';

interface Tier1PolyphonyAndHarrisLabProps {
  activeKey: string;
  onOpenScoreInSatbStudio: (score: SatbScore) => void;
  onDemonstrateVoicesOnSteel: (voices: Partial<Record<SatbVoiceId, SpelledPitch | null>>) => void;
  onRecordAttempt: (params: {
    conceptId: string;
    tier: CurriculumTierId;
    keyCenter: string;
    isCorrect: boolean;
  }) => void;
}

type LabSubTab = 'barry_harris' | 'partimento' | 'fugue_4cycle';

const INVERTIBLE_PRESETS = [
  {
    id: 'clean_8ve',
    label: 'Clean 3rds & 6ths (Safe at 8ve)',
    upper: [64, 65, 67, 69, 67, 64], // E4 F4 G4 A4 G4 E4
    lower: [60, 57, 55, 60, 59, 60]  // C4 A3 G3 C4 B3 C4
  },
  {
    id: 'fifth_hazard',
    label: 'Contains Harmonic 5th (8ve Inversion Hazard)',
    upper: [67, 69, 71, 72], // G4 A4 B4 C5
    lower: [60, 60, 62, 60]  // C4 C4 D4 C4 -> 5th (G/C), 6th (A/C), 6th (B/D), 8ve (C/C)
  },
  {
    id: 'parallel_thirds_10th',
    label: 'Two Consecutive 3rds (6–6/8–8 Trap at 10th)',
    upper: [64, 65, 67, 69],
    lower: [60, 62, 64, 60] // 3rd, 3rd, 3rd, 6th
  }
];

const FUGUE_SUBJECT_PRESETS: Array<{ label: string; degrees: number[] }> = [
  { label: 'Bach C Minor Tonal Subject (^1–^5–^6–^5–^4)', degrees: [1, 5, 6, 5, 4, 3, 2, 1] },
  { label: 'Stepwise Real Subject (^1–^2–^3–^4–^5–^3–^1)', degrees: [1, 2, 3, 4, 5, 3, 1] },
  { label: 'Dominant Head Opening (^5–^1–^2–^3–^4)', degrees: [5, 1, 2, 3, 4, 3, 2] }
];

export const Tier1PolyphonyAndHarrisLab: React.FC<Tier1PolyphonyAndHarrisLabProps> = ({
  activeKey,
  onOpenScoreInSatbStudio,
  onDemonstrateVoicesOnSteel,
  onRecordAttempt
}) => {
  const bus = useConservatoryStudioBus();
  const [subTab, setSubTab] = useState<LabSubTab>('barry_harris');

  // 1. Barry Harris State
  const [bhScaleType, setBhScaleType] = useState<BarryHarrisScaleType>('major_6_dim');
  const [bhStyle, setBhStyle] = useState<BarryHarrisVoicingStyle>('drop_2');
  const [borrowCount, setBorrowCount] = useState<1 | 2>(1);

  // 2. Partimento State
  const [schemaId, setSchemaId] = useState<PartimentoSchemaId>('prinner');

  // 3. Fugue / Invertible / 4-Cycle State
  const [invPresetIdx, setInvPresetIdx] = useState(0);
  const [invInterval, setInvInterval] = useState<InversionInterval>(8);
  const [fugueSubjectIdx, setFugueSubjectIdx] = useState(0);
  const [fugueMode, setFugueMode] = useState<'minor' | 'major'>('minor');
  const [cokerPatternId, setCokerPatternId] = useState<CokerPatternId>('digital_1235');
  const [cokerStage, setCokerStage] = useState<1 | 2 | 3 | 4>(1);
  const [cokerBpm, setCokerBpm] = useState(120);

  const bhData = useMemo(
    () => buildBarryHarrisHarmonizedScale(activeKey, bhScaleType, bhStyle),
    [activeKey, bhScaleType, bhStyle]
  );

  const bhBorrowed = useMemo(
    () => borrowBarryHarrisDimTones(activeKey, bhScaleType, borrowCount),
    [activeKey, bhScaleType, borrowCount]
  );

  const partimento = useMemo(
    () => buildPartimentoSchema(activeKey, schemaId),
    [activeKey, schemaId]
  );

  const invAnalysis = useMemo(() => {
    const preset = INVERTIBLE_PRESETS[invPresetIdx] || INVERTIBLE_PRESETS[0];
    return analyzeInvertibleCounterpoint(preset.upper, preset.lower, invInterval);
  }, [invPresetIdx, invInterval]);

  const fugueAnswer = useMemo(
    () => generateFugueAnswer(FUGUE_SUBJECT_PRESETS[fugueSubjectIdx].degrees),
    [fugueSubjectIdx]
  );

  const cokerDrill = useMemo(
    () => buildCokerFourCycleDrill(cokerPatternId, activeKey, cokerStage, cokerBpm),
    [cokerPatternId, activeKey, cokerStage, cokerBpm]
  );

  const auditionChordMidis = (midis: number[]) => {
    soundEngine.init();
    const start = soundEngine.getCurrentAudioTime() + 0.03;
    midis.forEach((m, i) => {
      soundEngine.playNote(new Note(m), {
        audioTime: start + i * 0.03,
        duration: 1.0,
        timbreOverride: 'rhodes',
        ignoreSatbMixer: true
      });
    });
  };

  return (
    <div className="luthier-surface rounded-2xl border border-[var(--pg-border)] p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--pg-border)] pb-3">
        <div>
          <div className="text-[11px] font-mono font-bold text-[var(--pg-accent-amber)]">
            THEO 201–203 &amp; AURL 201 · DIATONIC POLYPHONY WORKBENCH
          </div>
          <h3 className="text-base font-bold">
            Barry Harris 6th-Dim, Galant Partimento, Fugue &amp; 4-Cycle Lab ({activeKey})
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'barry_harris', label: 'Barry Harris 6th-Dim' },
              { id: 'partimento', label: 'Galant Partimento' },
              { id: 'fugue_4cycle', label: 'Invertible, Fugue & 4-Cycle' }
            ] as const
          ).map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                subTab === t.id
                  ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                  : 'bg-[var(--pg-bg-recessed)] border-[var(--pg-border)] text-[var(--pg-text-main)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* 1. BARRY HARRIS 6TH-DIMINISHED */}
      {subTab === 'barry_harris' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Barry Harris Scale"
                value={bhScaleType}
                onChange={e => setBhScaleType(e.target.value as BarryHarrisScaleType)}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)]"
              >
                <option value="major_6_dim">Major 6th-Diminished</option>
                <option value="minor_6_dim">Minor 6th-Diminished</option>
                <option value="dom7_dim">Dominant 7th-Diminished</option>
              </select>

              <select
                aria-label="Voicing Style"
                value={bhStyle}
                onChange={e => setBhStyle(e.target.value as BarryHarrisVoicingStyle)}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)]"
              >
                <option value="drop_2">Drop-2 (Big-Band &amp; Steel Spread)</option>
                <option value="close_4way">4-Way Close Block</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.init();
                  const start = soundEngine.getCurrentAudioTime() + 0.04;
                  bhData.steps.forEach((step, idx) => {
                    step.midis.forEach(m => {
                      soundEngine.playNote(new Note(m), {
                        audioTime: start + idx * 0.55,
                        duration: 0.5,
                        timbreOverride: 'pedal_steel',
                        ignoreSatbMixer: true
                      });
                    });
                  });
                }}
                className="luthier-btn-primary px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1"
              >
                <Play className="w-3.5 h-3.5" /> Play 8-Chord Scale
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenScoreInSatbStudio(bhData.score);
                  onRecordAttempt({
                    conceptId: 'theo_201_barry_harris',
                    tier: 4,
                    keyCenter: activeKey,
                    isCorrect: true
                  });
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-bold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] inline-flex items-center gap-1"
              >
                <Music className="w-3.5 h-3.5 text-sky-400" /> Open in SATB Studio
              </button>
              <ConceptSendMenu
                compact
                payload={{
                  kind: 'progression',
                  title: `Barry Harris ${bhScaleType.replace(/_/g, ' ')} (${activeKey})`,
                  root: activeKey,
                  keyCenter: activeKey,
                  scaleType: bhScaleType === 'major_6_dim' ? 'Major 6th Diminished' : 'Minor 6th Diminished',
                  midis: bhData.steps[0]?.midis,
                  satbScore: bhData.score,
                  progressionSlots: bhData.steps.map(s => ({
                    chordSymbol: s.chordSymbol,
                    midis: s.midis,
                    beats: 2
                  })),
                  sourceLabel: 'Tier 1 Barry Harris Lab'
                }}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            {bhData.steps.map(step => {
              const stepPayload: ConservatoryConceptPayload = {
                kind: 'chord',
                title: `${step.chordSymbol} (^${step.scaleDegreeLabel})`,
                subtitle: step.pedalSteelNote,
                root: activeKey,
                keyCenter: activeKey,
                chordSymbol: step.chordSymbol,
                midis: step.midis,
                sourceLabel: 'Tier 1 Barry Harris Scale'
              };
              return (
              <div
                key={step.stepIndex}
                {...conceptToContextAttrs(stepPayload)}
                className={`rounded-xl border p-2.5 space-y-1.5 ${
                  step.chordFunction === 'tonic_6th'
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-amber-500/40 bg-amber-500/10'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="font-bold">^{step.scaleDegreeLabel}</span>
                  <span className="opacity-75">
                    {step.chordFunction === 'tonic_6th' ? '6th' : '°7'}
                  </span>
                </div>
                <div className="text-xs font-bold truncate">{step.chordSymbol}</div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => auditionChordMidis(step.midis)}
                    className="flex-1 px-1.5 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] text-[10px] font-bold"
                  >
                    Hear
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onDemonstrateVoicesOnSteel({
                        B: step.pitches[0],
                        T: step.pitches[1],
                        A: step.pitches[2],
                        S: step.pitches[3]
                      });
                      bus.projectConceptToDock(stepPayload);
                    }}
                    className="px-1.5 py-1 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-bold"
                    title={step.pedalSteelNote}
                  >
                    Steel
                  </button>
                </div>
              </div>
              );
            })}
          </div>

          <ConservatoryMusicalFigure
            title={`Barry Harris 6th-Diminished (${bhStyle.replace('_', '-')}) in ${activeKey}`}
            subtitle="Right-click or Send to Pedalgogue to map across E9/C6 grips, progressions, or staff/tab"
            activeKey={activeKey}
            transposeFromC={false}
            chordSteps={bhData.steps.map(s => ({
              label: s.chordSymbol,
              midis: s.midis
            }))}
            conceptPayload={{
              kind: 'progression',
              title: `Barry Harris 6th-Diminished (${activeKey})`,
              root: activeKey,
              keyCenter: activeKey,
              satbScore: bhData.score,
              progressionSlots: bhData.steps.map(s => ({
                chordSymbol: s.chordSymbol,
                midis: s.midis,
                beats: 2
              })),
              sourceLabel: 'Tier 1 Barry Harris Lab'
            }}
          />

          {/* Diminished Borrowing Box */}
          <div
            {...conceptToContextAttrs({
              kind: 'chord',
              title: `Barry Harris Borrowing: ${bhBorrowed.chordLabel}`,
              subtitle: bhBorrowed.pedalSteelTip,
              root: activeKey,
              keyCenter: activeKey,
              chordSymbol: bhBorrowed.chordLabel,
              midis: bhBorrowed.midis,
              sourceLabel: 'Tier 1 Diminished Borrowing'
            })}
            className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3 flex flex-wrap items-center justify-between gap-3 text-xs"
          >
            <div className="space-y-1 max-w-2xl">
              <div className="font-bold text-[var(--pg-accent-amber)]">
                Barry Harris Diminished Borrowing: {bhBorrowed.chordLabel}
              </div>
              <p className="text-[11px] text-[var(--pg-text-muted)]">{bhBorrowed.explanation}</p>
              <p className="text-[11px] text-amber-300">
                <strong>Steel Tip:</strong> {bhBorrowed.pedalSteelTip}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {([1, 2] as const).map(cnt => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => {
                    setBorrowCount(cnt);
                    const borrowed = borrowBarryHarrisDimTones(activeKey, bhScaleType, cnt);
                    auditionChordMidis(borrowed.midis);
                    bus.projectConceptToDock({
                      kind: 'chord',
                      title: borrowed.chordLabel,
                      root: activeKey,
                      keyCenter: activeKey,
                      midis: borrowed.midis
                    });
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                    borrowCount === cnt
                      ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                      : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
                  }`}
                >
                  Borrow {cnt} Dim Tone{cnt > 1 ? 's' : ''}
                </button>
              ))}
              <ConceptSendMenu
                compact
                payload={{
                  kind: 'chord',
                  title: `Borrowed: ${bhBorrowed.chordLabel}`,
                  root: activeKey,
                  keyCenter: activeKey,
                  chordSymbol: bhBorrowed.chordLabel,
                  midis: bhBorrowed.midis,
                  sourceLabel: 'Tier 1 Diminished Borrowing'
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* 2. GALANT PARTIMENTO SCHEMATA */}
      {subTab === 'partimento' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              aria-label="Partimento Schema"
              value={schemaId}
              onChange={e => setSchemaId(e.target.value as PartimentoSchemaId)}
              className="text-xs px-3 py-1.5 rounded-lg bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)] font-semibold"
            >
              <option value="prinner">The Prinner (Galant Riposte ^4–^3–^2–^1)</option>
              <option value="romanesca">The Romanesca (Leaping Sequence)</option>
              <option value="monte">The Monte (Rising Sequence)</option>
              <option value="fonte">The Fonte (Descending Sequence)</option>
              <option value="quiescenza">The Quiescenza (Tonic Pedal Bloom)</option>
              <option value="ascending_5_6">Ascending 5–6 Linear Sequence</option>
            </select>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.init();
                  const start = soundEngine.getCurrentAudioTime() + 0.04;
                  const len = partimento.score.voices.B.length;
                  for (let i = 0; i < len; i++) {
                    (['B', 'T', 'A', 'S'] as const).forEach(v => {
                      const ev = partimento.score.voices[v][i];
                      if (ev?.pitch) {
                        soundEngine.playNote(new Note(spelledPitchToMidi(ev.pitch)), {
                          audioTime: start + i * 0.72,
                          duration: 0.66,
                          timbreOverride: 'grand_piano',
                          ignoreSatbMixer: true
                        });
                      }
                    });
                  }
                }}
                className="luthier-btn-primary px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1"
              >
                <Volume2 className="w-3.5 h-3.5" /> Audition Schema
              </button>
              <button
                type="button"
                onClick={() => {
                  onOpenScoreInSatbStudio(partimento.score);
                  onRecordAttempt({
                    conceptId: `partimento_${schemaId}`,
                    tier: 4,
                    keyCenter: activeKey,
                    isCorrect: true
                  });
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-bold border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] inline-flex items-center gap-1"
              >
                <Music className="w-3.5 h-3.5 text-sky-400" /> Realize in SATB Studio
              </button>
              <button
                type="button"
                onClick={() => {
                  onDemonstrateVoicesOnSteel({
                    B: partimento.score.voices.B[0]?.pitch || null,
                    T: partimento.score.voices.T[0]?.pitch || null,
                    A: partimento.score.voices.A[0]?.pitch || null,
                    S: partimento.score.voices.S[0]?.pitch || null
                  });
                  const firstMidis = (['B', 'T', 'A', 'S'] as const)
                    .map(v => partimento.score.voices[v][0]?.pitch)
                    .filter((p): p is SpelledPitch => Boolean(p))
                    .map(spelledPitchToMidi);
                  if (firstMidis.length) {
                    bus.projectConceptToDock({
                      kind: 'chord',
                      title: `${partimento.italianOrigin} (Beat 1)`,
                      root: activeKey,
                      keyCenter: activeKey,
                      midis: firstMidis
                    });
                  }
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-bold border border-amber-400/40 bg-amber-500/15 text-amber-200 inline-flex items-center gap-1"
              >
                <Sliders className="w-3.5 h-3.5" /> Project to Steel
              </button>
              <ConceptSendMenu
                compact
                payload={{
                  kind: 'progression',
                  title: `${partimento.italianOrigin} (${activeKey})`,
                  root: activeKey,
                  keyCenter: activeKey,
                  satbScore: partimento.score,
                  progressionSlots: partimento.score.voices.B.map((_, i) => ({
                    chordSymbol: partimento.figuredBass[i] || '5/3',
                    midis: (['B', 'T', 'A', 'S'] as const)
                      .map(v => partimento.score.voices[v][i]?.pitch)
                      .filter((p): p is SpelledPitch => Boolean(p))
                      .map(spelledPitchToMidi),
                    beats: 2
                  })),
                  sourceLabel: 'Tier 1 Galant Partimento'
                }}
              />
            </div>
          </div>

          <ConservatoryMusicalFigure
            title={`${partimento.italianOrigin} in ${activeKey}`}
            subtitle="Engraved SATB realization & 10-string pedal steel tab"
            activeKey={activeKey}
            transposeFromC={false}
            chordSteps={partimento.score.voices.B.map((_, i) => ({
              label: partimento.figuredBass[i] || '5/3',
              midis: (['B', 'T', 'A', 'S'] as const)
                .map(v => partimento.score.voices[v][i]?.pitch)
                .filter((p): p is SpelledPitch => Boolean(p))
                .map(spelledPitchToMidi)
            }))}
            conceptPayload={{
              kind: 'progression',
              title: `${partimento.italianOrigin} (${activeKey})`,
              root: activeKey,
              keyCenter: activeKey,
              satbScore: partimento.score,
              sourceLabel: 'Tier 1 Galant Partimento'
            }}
          />

          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-2 text-xs">
            <div className="font-bold text-[var(--pg-accent-amber)]">{partimento.italianOrigin}</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-[11px]">
              <div>
                <span className="text-[var(--pg-text-muted)]">Soprano: </span>
                {partimento.sopranoDegrees.join(' · ')}
              </div>
              <div>
                <span className="text-[var(--pg-text-muted)]">Bass: </span>
                {partimento.bassDegrees.join(' · ')}
              </div>
              <div>
                <span className="text-[var(--pg-text-muted)]">Figures: </span>
                {partimento.figuredBass.map(f => f || '5/3').join(' · ')}
              </div>
            </div>
            <p className="text-[var(--pg-text-muted)] leading-relaxed">{partimento.historicalNote}</p>
            <p className="text-amber-300 text-[11px]">
              <strong>Pedal Steel Realization:</strong> {partimento.pedalSteelBridge}
            </p>
          </div>
        </div>
      )}

      {/* 3. INVERTIBLE COUNTERPOINT, 3-VOICE FUGUE & COKER 4-CYCLE */}
      {subTab === 'fugue_4cycle' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          {/* Invertible & Fugue Box */}
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-3">
            <div className="font-bold text-sm">Invertible Counterpoint &amp; Fugue Exposition</div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Invertible Example"
                value={invPresetIdx}
                onChange={e => setInvPresetIdx(Number(e.target.value))}
                className="flex-1 text-xs px-2 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
              >
                {INVERTIBLE_PRESETS.map((p, idx) => (
                  <option key={p.id} value={idx}>
                    {p.label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Inversion Interval"
                value={invInterval}
                onChange={e => setInvInterval(Number(e.target.value) as InversionInterval)}
                className="text-xs px-2 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-mono"
              >
                <option value={8}>Invert @ 8ve</option>
                <option value={10}>Invert @ 10th</option>
                <option value={12}>Invert @ 12th</option>
              </select>
            </div>

            <div
              className={`rounded-lg border p-2.5 text-[11px] ${
                invAnalysis.isClean
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                  : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
              }`}
            >
              <div className="font-bold">
                {invAnalysis.isClean
                  ? `Clean Inversion at the ${invAnalysis.inversion}th!`
                  : `Invertible Warning (${invAnalysis.issues.length} issue${invAnalysis.issues.length > 1 ? 's' : ''})`}
              </div>
              {invAnalysis.issues.map(iss => (
                <div key={iss} className="mt-1">
                  • {iss}
                </div>
              ))}
            </div>

            <div className="border-t border-[var(--pg-border)] pt-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold">Fugue Answer Classifier</span>
                <select
                  aria-label="Fugue Mode"
                  value={fugueMode}
                  onChange={e => setFugueMode(e.target.value as 'minor' | 'major')}
                  className="text-[11px] px-2 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
                >
                  <option value="minor">Minor Exposition</option>
                  <option value="major">Major Exposition</option>
                </select>
              </div>

              <select
                aria-label="Fugue Subject Preset"
                value={fugueSubjectIdx}
                onChange={e => setFugueSubjectIdx(Number(e.target.value))}
                className="w-full text-xs px-2 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
              >
                {FUGUE_SUBJECT_PRESETS.map((s, idx) => (
                  <option key={s.label} value={idx}>
                    {s.label}
                  </option>
                ))}
              </select>

              <div className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-2.5 text-[11px] space-y-1">
                <div>
                  <strong>Answer Type:</strong>{' '}
                  <span className="uppercase font-mono text-[var(--pg-accent-amber)]">
                    {fugueAnswer.answerType}
                  </span>{' '}
                  (Answer degrees: {fugueAnswer.answerDegrees.map(d => `^${d}`).join('–')})
                </div>
                <div className="text-[var(--pg-text-muted)]">{fugueAnswer.explanation}</div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onOpenScoreInSatbStudio(
                      buildThreeVoiceFugueExpositionScore(activeKey, fugueMode).score
                    )
                  }
                  className="luthier-btn-primary px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1"
                >
                  <Music className="w-3.5 h-3.5" /> Open 3-Voice Fugue ({activeKey})
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenScoreInSatbStudio(buildTwoPartCanonScore(activeKey, 'octave'))
                  }
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[var(--pg-border)] bg-[var(--pg-bg-card)]"
                >
                  Open 2-Part Canon
                </button>
                <ConceptSendMenu
                  compact
                  payload={{
                    kind: 'melody',
                    title: `3-Voice Fugue Exposition (${activeKey} ${fugueMode})`,
                    root: activeKey,
                    keyCenter: activeKey,
                    satbScore: buildThreeVoiceFugueExpositionScore(activeKey, fugueMode).score,
                    sourceLabel: 'Tier 1 Fugue Lab'
                  }}
                />
              </div>
              <ConservatoryMusicalFigure
                title={`Invertible Counterpoint Dyads (${INVERTIBLE_PRESETS[invPresetIdx]?.label || ''})`}
                activeKey={activeKey}
                transposeFromC={true}
                chordSteps={(INVERTIBLE_PRESETS[invPresetIdx] || INVERTIBLE_PRESETS[0]).upper.map((u, idx) => ({
                  label: `B${idx + 1}`,
                  midis: [(INVERTIBLE_PRESETS[invPresetIdx] || INVERTIBLE_PRESETS[0]).lower[idx], u]
                }))}
                conceptPayload={{
                  kind: 'melody',
                  title: `Invertible Counterpoint @ ${invInterval}th (${activeKey})`,
                  root: activeKey,
                  keyCenter: activeKey,
                  sourceLabel: 'Tier 1 Invertible Counterpoint'
                }}
              />
            </div>
          </div>

          {/* Coker / Bergonzi 4-Stage Pattern Engine */}
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold text-sm">Coker / Bergonzi 4-Stage 12-Key Drill</div>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  cokerDrill.meetsTempoGate
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/20 text-amber-300'
                }`}
              >
                {cokerDrill.meetsTempoGate ? '♩≥120 Gate Met ✓' : `Push to ♩=120 (${cokerBpm})`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Coker Pattern Cell"
                value={cokerPatternId}
                onChange={e => setCokerPatternId(e.target.value as CokerPatternId)}
                className="flex-1 text-xs px-2 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
              >
                <option value="digital_1235">1–2–3–5 Digital Cell</option>
                <option value="bh_dim_pivot">Barry Harris Dim Pivot</option>
                <option value="ii_v_guide_thread">Guide-Tone 3–5–7–9 Thread</option>
                <option value="bebop_enclosure">Chromatic 3rd Enclosure</option>
              </select>
              <div className="flex items-center gap-1">
                {([1, 2, 3, 4] as const).map(st => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setCokerStage(st)}
                    className={`px-2.5 py-1 rounded text-xs font-bold border ${
                      cokerStage === st
                        ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                        : 'bg-[var(--pg-bg-card)] border-[var(--pg-border)]'
                    }`}
                  >
                    Stg {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="text-[11px] font-semibold text-[var(--pg-accent-amber)]">
              {cokerDrill.cycleLabel}
            </div>

            <div className="flex items-center gap-2 text-xs font-mono">
              <span>Tempo: {cokerBpm} BPM</span>
              <input
                type="range"
                min={80}
                max={160}
                value={cokerBpm}
                onChange={e => setCokerBpm(Number(e.target.value))}
                className="flex-1 accent-[var(--pg-accent-amber)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              {cokerDrill.firstFourCells.map(cell => (
                <div
                  key={cell.keyCenter}
                  {...conceptToContextAttrs({
                    kind: 'pattern',
                    title: `${cokerPatternId.replace(/_/g, ' ')} in ${cell.keyCenter}`,
                    root: cell.keyCenter,
                    keyCenter: cell.keyCenter,
                    midis: cell.midis,
                    bpm: cokerBpm,
                    sourceLabel: 'Tier 1 Coker 4-Stage Drill'
                  })}
                  onClick={() =>
                    bus.projectConceptToDock({
                      kind: 'pattern',
                      title: `${cokerPatternId.replace(/_/g, ' ')} in ${cell.keyCenter}`,
                      root: cell.keyCenter,
                      keyCenter: cell.keyCenter,
                      midis: cell.midis
                    })
                  }
                  className="rounded-lg border border-[var(--pg-border)] hover:border-[var(--pg-border-accent)] bg-[var(--pg-bg-card)] p-2 text-[11px] cursor-pointer transition"
                  title="Click to project to Steel Dock · Right-click to send to Pedalgogue"
                >
                  <div className="font-bold text-[var(--pg-accent-amber)]">Key: {cell.keyCenter}</div>
                  <div className="font-mono">{cell.noteNames.join(' · ')}</div>
                </div>
              ))}
            </div>

            <ConservatoryMusicalFigure
              title={`Coker Pattern Cell (${cokerDrill.firstFourCells[0]?.keyCenter || activeKey})`}
              activeKey={cokerDrill.firstFourCells[0]?.keyCenter || activeKey}
              transposeFromC={false}
              arpeggiate
              midis={cokerDrill.firstFourCells[0]?.midis || [60, 62, 64, 67]}
              conceptPayload={{
                kind: 'pattern',
                title: `Coker ${cokerPatternId.replace(/_/g, ' ')} (${cokerDrill.cycleLabel})`,
                root: cokerDrill.firstFourCells[0]?.keyCenter || activeKey,
                keyCenter: activeKey,
                midis: cokerDrill.firstFourCells.flatMap(c => c.midis),
                bpm: cokerBpm,
                sourceLabel: 'Tier 1 Coker 4-Stage Drill'
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.init();
                  const stepSec = 60 / cokerBpm / 2;
                  let t = soundEngine.getCurrentAudioTime() + 0.04;
                  cokerDrill.firstFourCells.forEach(cell => {
                    cell.midis.forEach(m => {
                      soundEngine.playNote(new Note(m), {
                        audioTime: t,
                        duration: stepSec * 0.9,
                        timbreOverride: 'pedal_steel',
                        ignoreSatbMixer: true
                      });
                      t += stepSec;
                    });
                  });
                }}
                className="luthier-btn-primary px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1"
              >
                <Play className="w-3.5 h-3.5" /> Audition 4-Key Cycle
              </button>
              <ConceptSendMenu
                compact
                payload={{
                  kind: 'pattern',
                  title: `Coker 4-Stage (${cokerPatternId})`,
                  root: activeKey,
                  keyCenter: activeKey,
                  midis: cokerDrill.firstFourCells.flatMap(c => c.midis),
                  bpm: cokerBpm,
                  sourceLabel: 'Tier 1 Coker 4-Stage Drill'
                }}
              />
            </div>
            <p className="text-[11px] text-[var(--pg-text-muted)]">
              {cokerDrill.pedalSteelContinuityCue}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
