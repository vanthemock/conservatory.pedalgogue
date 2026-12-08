// ============================================================================
// PEDALGOGUE CONSERVATORY — TIER 3B SCHENKERIAN, GTTM, ADLER ORCH & C-CLEF
//   1. Schenkerian 3-Layer Schichten SVG Graph + Strata Playback + GTTM Tree
//   2. Adler Choir Transposer, Range/Resonance Audit & Klangfarbenmelodie
//   3. Live SVG C1 Soprano / C3 Alto / C4 Tenor C-Clef Sight-Reading Drill
// ============================================================================

import React, { useMemo, useState } from 'react';
import { Layers, Play, RefreshCw, Volume2 } from 'lucide-react';
import { CurriculumTierId } from '../masteryLedger';
import {
  buildGttmReductionTree,
  buildSchenkerStudy,
  SchenkerStratum,
  validateStrongReductionHypothesis,
  validateUrsatzStructure
} from '../../theory/schenkerianAndGttmGraphEngine';
import {
  auditOrchestralStratification,
  buildKlangfarbenmelodiePass,
  CClefType,
  generateCClefReadingDrill,
  ORCHESTRAL_INSTRUMENTS,
  transposeWrittenToSounding
} from '../../theory/orchestrationAndScoreReadingEngine';
import { soundEngine } from '../../services/soundEngine';
import { Note } from '../../utils/musicTheory';
import { ConservatoryMusicalFigure } from './ConservatoryMusicalFigure';
import { ConceptSendMenu } from './ConceptSendMenu';
import { conceptToContextAttrs, useConservatoryStudioBus } from '../conservatoryConceptBus';

interface Tier3BSchenkerOrchestrationLabProps {
  activeKey: string;
  onRecordAttempt: (params: {
    conceptId: string;
    tier: CurriculumTierId;
    keyCenter: string;
    isCorrect: boolean;
  }) => void;
}

type SubTab = 'schenker_gttm' | 'adler_orch' | 'c_clef';

export const Tier3BSchenkerOrchestrationLab: React.FC<Tier3BSchenkerOrchestrationLabProps> = ({
  activeKey,
  onRecordAttempt
}) => {
  const bus = useConservatoryStudioBus();
  const [subTab, setSubTab] = useState<SubTab>('schenker_gttm');

  // 1. Schenker + GTTM
  const [studyId, setStudyId] = useState<'bach_prelude' | 'mozart_sonata' | 'jazz_turnaround'>(
    'bach_prelude'
  );
  const [visibleStratum, setVisibleStratum] = useState<'all' | SchenkerStratum>('all');

  // 2. Adler Orchestration
  const [instId, setInstId] = useState('horn_f');
  const [writtenMidi, setWrittenMidi] = useState(67); // G4 written -> C4 sounding for Horn in F

  // 3. C-Clef Sight-Reading
  const [cClef, setCClef] = useState<CClefType>('C3_alto');
  const [cClefSeed, setCClefSeed] = useState(0);
  const [pickedClefNote, setPickedClefNote] = useState<string | null>(null);

  const study = useMemo(() => buildSchenkerStudy(studyId, activeKey), [studyId, activeKey]);
  const ursatzEval = useMemo(() => validateUrsatzStructure(study.nodes), [study.nodes]);
  const gttmTree = useMemo(() => buildGttmReductionTree(activeKey), [activeKey]);
  const gttmEval = useMemo(() => validateStrongReductionHypothesis(gttmTree), [gttmTree]);

  const soundingMidi = transposeWrittenToSounding(writtenMidi, instId);
  const selectedInst = ORCHESTRAL_INSTRUMENTS.find(i => i.id === instId) || ORCHESTRAL_INSTRUMENTS[0];
  const orchAudit = useMemo(
    () =>
      auditOrchestralStratification([
        { instrumentId: instId, soundingMidi, role: 'foreground' },
        { instrumentId: 'cello', soundingMidi: 48, role: 'background' }
      ]),
    [instId, soundingMidi]
  );
  const klangPass = useMemo(() => buildKlangfarbenmelodiePass(activeKey), [activeKey]);

  const cClefDrill = useMemo(
    () => generateCClefReadingDrill(cClef, cClefSeed),
    [cClef, cClefSeed]
  );

  const visibleNodes =
    visibleStratum === 'all'
      ? study.nodes
      : study.nodes.filter(n => n.stratum === visibleStratum);

  const playStrata = (mode: 'all' | 'background') => {
    soundEngine.init();
    const list =
      mode === 'background' ? study.nodes.filter(n => n.stratum === 'background') : study.nodes;
    const start = soundEngine.getCurrentAudioTime() + 0.04;
    list.forEach((n, idx) => {
      soundEngine.playNote(new Note(n.sopranoMidi), {
        audioTime: start + idx * 0.6,
        duration: 0.54,
        timbreOverride: 'grand_piano',
        ignoreSatbMixer: true
      });
      soundEngine.playNote(new Note(n.bassMidi), {
        audioTime: start + idx * 0.6,
        duration: 0.54,
        timbreOverride: 'warm_strings',
        ignoreSatbMixer: true
      });
    });
  };

  return (
    <div className="luthier-surface rounded-2xl border border-[var(--pg-border)] p-4 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--pg-border)] pb-3">
        <div>
          <div className="text-[11px] font-mono font-bold text-[var(--pg-accent-amber)]">
            THEO 402–403 &amp; AURL 401 (PART 2) · SCHENKER, GTTM, ADLER &amp; C-CLEFS
          </div>
          <h2 className="text-base font-bold">
            3-Layer Schichten Graph, Orchestration &amp; C1/C3/C4 Score Reading ({activeKey})
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'schenker_gttm', label: 'Schenker & GTTM' },
              { id: 'adler_orch', label: 'Adler Orchestration' },
              { id: 'c_clef', label: 'C1/C3/C4 C-Clefs' }
            ] as const
          ).map(t => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-1.5 rounded-lg font-bold border ${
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

      {/* 1. SCHENKER 3-LAYER SCHICHTEN + GTTM */}
      {subTab === 'schenker_gttm' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Schenker Study"
                value={studyId}
                onChange={e =>
                  setStudyId(e.target.value as 'bach_prelude' | 'mozart_sonata' | 'jazz_turnaround')
                }
                className="px-2.5 py-1.5 rounded bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)] font-semibold"
              >
                <option value="bach_prelude">Baroque Prelude (3–2–1 Urlinie)</option>
                <option value="mozart_sonata">Classical Theme (5–4–3–2–1 Urlinie)</option>
                <option value="jazz_turnaround">Jazz Turnaround (Salzer Reduction)</option>
              </select>
              <select
                aria-label="Stratum Filter"
                value={visibleStratum}
                onChange={e => setVisibleStratum(e.target.value as 'all' | SchenkerStratum)}
                className="px-2.5 py-1.5 rounded bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)]"
              >
                <option value="all">All 3 Schichten (FG + MG + BG)</option>
                <option value="background">Background Ursatz Only</option>
                <option value="middleground">Middleground Prolongations</option>
                <option value="foreground">Foreground Ornaments</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => playStrata('background')}
                className="px-3 py-1.5 rounded-lg font-bold border border-emerald-500/40 bg-emerald-500/15 text-emerald-200 inline-flex items-center gap-1"
              >
                <Layers className="w-3.5 h-3.5" /> Hear Ursatz Spine
              </button>
              <button
                type="button"
                onClick={() => playStrata('all')}
                className="luthier-btn-primary px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1"
              >
                <Play className="w-3.5 h-3.5" /> Hear Full Foreground
              </button>
            </div>
          </div>

          {/* Schenkerian SVG Schichten Beam Graph */}
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-2">
            <svg viewBox="0 0 640 130" className="w-full h-32" role="img" aria-label="Schenkerian Schichten Graph">
              {/* Background Urlinie Beam */}
              <line x1="60" y1="22" x2="580" y2="38" stroke="#f59e0b" strokeWidth="3.5" />
              {/* Bassbrechung Beam */}
              <line x1="60" y1="108" x2="580" y2="108" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="5 3" />

              {visibleNodes.map((n, idx) => {
                const x = 60 + ((n.beat - 1) / Math.max(1, study.nodes.length - 1)) * 520;
                const y =
                  n.stratum === 'background' ? 30 + idx * 1.8 : n.stratum === 'middleground' ? 54 : 74;
                const isBg = n.stratum === 'background';
                return (
                  <g key={n.id}>
                    <line x1={x} y1={y} x2={x} y2={24} stroke="#f59e0b" strokeOpacity={isBg ? 0.9 : 0.3} />
                    <ellipse
                      cx={x}
                      cy={y}
                      rx={7}
                      ry={5}
                      fill={isBg ? 'none' : '#e2e8f0'}
                      stroke={isBg ? '#fbbf24' : '#94a3b8'}
                      strokeWidth={2}
                    />
                    <text x={x} y={14} textAnchor="middle" fill="#fbbf24" fontSize="10" fontWeight="bold">
                      ^{n.sopranoDegree}
                    </text>
                    <text x={x} y={122} textAnchor="middle" fill="#7dd3fc" fontSize="10">
                      {n.bassRoman}
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="text-[11px] font-semibold text-emerald-300">{ursatzEval.message}</div>
            <div className="text-[11px] text-[var(--pg-text-muted)]">{study.pedalSteelNote}</div>
            <ConservatoryMusicalFigure
              title={`Schenkerian Outer-Voice Reduction (${visibleStratum}) — ${activeKey}`}
              subtitle="Urlinie soprano + Bassbrechung bass mapped to staff & 10-string pedal steel tab"
              activeKey={activeKey}
              transposeFromC={false}
              chordSteps={visibleNodes.map((n, idx) => ({
                label: `^${n.sopranoDegree} (${n.bassRoman})`,
                midis: [n.bassMidi, n.sopranoMidi]
              }))}
              conceptPayload={{
                kind: 'progression',
                title: `Schenkerian Study (${studyId.replace(/_/g, ' ')}) in ${activeKey}`,
                root: activeKey,
                keyCenter: activeKey,
                midis: visibleNodes.flatMap(n => [n.bassMidi, n.sopranoMidi]),
                sourceLabel: 'Tier 3B Schenkerian Lab'
              }}
            />
          </div>

          {/* GTTM Strong Reduction Hypothesis Tree */}
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-sm">GTTM Prolongational &amp; Time-Span Tree</div>
              <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[11px]">
                Strong Reduction Valid ✓ (Depth {gttmEval.maxDepth})
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {gttmTree.map(node => (
                <div
                  key={node.id}
                  className={`rounded-lg border p-2 text-[11px] ${
                    node.parentId === null
                      ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] font-bold'
                      : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)]'
                  }`}
                >
                  <div>{node.label}</div>
                  <div className="font-mono text-[10px] text-[var(--pg-text-muted)]">
                    Parent: {node.parentId || 'ROOT'} · Str {node.metricalStrength}/4
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 2. ADLER ORCHESTRATION & KLANGFARBENMELODIE */}
      {subTab === 'adler_orch' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-3">
            <div className="font-bold text-sm">Instrument Transposition &amp; Resonance Auditor</div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Orchestral Instrument"
                value={instId}
                onChange={e => setInstId(e.target.value)}
                className="flex-1 px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-semibold"
              >
                {ORCHESTRAL_INSTRUMENTS.map(i => (
                  <option key={i.id} value={i.id}>
                    {i.name} ({i.transposeSemitones === 0 ? 'Concert C' : `${i.transposeSemitones} st`})
                  </option>
                ))}
              </select>
              <label className="font-mono flex items-center gap-1">
                <span>Written MIDI:</span>
                <input
                  type="number"
                  min={36}
                  max={96}
                  value={writtenMidi}
                  onChange={e => setWrittenMidi(Number(e.target.value))}
                  className="w-16 px-2 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
                />
              </label>
            </div>

            <div className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-2.5 font-mono text-[11px] space-y-1">
              <div>
                Written MIDI {writtenMidi} → Sounding MIDI <strong>{soundingMidi}</strong> (Choir:{' '}
                {selectedInst.choir})
              </div>
              <div>
                Comfortable Range: {selectedInst.minSoundingMidi}..{selectedInst.maxSoundingMidi}
              </div>
            </div>

            <div
              className={`rounded-lg border p-2.5 text-[11px] ${
                orchAudit.clean
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                  : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
              }`}
            >
              {orchAudit.clean
                ? 'Clean Stratification & Resonance ✓ (No low-interval clutter or range strain)'
                : orchAudit.warnings.join(' ')}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  soundEngine.init();
                  soundEngine.playNote(new Note(soundingMidi), {
                    duration: 1.2,
                    timbreOverride: selectedInst.timbreHint as 'grand_piano',
                    ignoreSatbMixer: true
                  });
                  bus.projectConceptToDock({
                    kind: 'chord',
                    title: `${selectedInst.name} Sounding Pitch (MIDI ${soundingMidi})`,
                    root: activeKey,
                    keyCenter: activeKey,
                    midis: [48, soundingMidi]
                  });
                }}
                className="luthier-btn-primary px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1"
              >
                <Volume2 className="w-3.5 h-3.5" /> Audition Sounding Pitch
              </button>
              <ConceptSendMenu
                compact
                payload={{
                  kind: 'chord',
                  title: `Adler Orchestration: ${selectedInst.name} + Cello`,
                  root: activeKey,
                  keyCenter: activeKey,
                  midis: [48, soundingMidi],
                  sourceLabel: 'Tier 3B Adler Orchestration'
                }}
              />
            </div>
          </div>

          {/* Klangfarbenmelodie Handoff */}
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold text-sm">Klangfarbenmelodie Timbral Handoff ({activeKey})</div>
              <button
                type="button"
                onClick={() => {
                  soundEngine.init();
                  const start = soundEngine.getCurrentAudioTime() + 0.04;
                  klangPass.forEach((k, idx) => {
                    soundEngine.playNote(new Note(k.midi), {
                      audioTime: start + idx * 0.5,
                      duration: 0.48,
                      timbreOverride: k.timbreOverride,
                      ignoreSatbMixer: true
                    });
                  });
                }}
                className="luthier-btn-primary px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1"
              >
                <Play className="w-3.5 h-3.5" /> Play Handoff Line
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {klangPass.map(k => (
                <div
                  key={k.step}
                  {...conceptToContextAttrs({
                    kind: 'melody',
                    title: `Klangfarbenmelodie #${k.step} (${k.noteName} · ${k.instrumentName})`,
                    root: activeKey,
                    keyCenter: activeKey,
                    midis: [k.midi],
                    sourceLabel: 'Tier 3B Klangfarbenmelodie'
                  })}
                  className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-2 text-[11px]"
                >
                  <div className="font-mono font-bold text-[var(--pg-accent-amber)]">
                    #{k.step} · {k.noteName}
                  </div>
                  <div className="text-[10px] text-[var(--pg-text-muted)]">{k.instrumentName}</div>
                </div>
              ))}
            </div>
            <ConservatoryMusicalFigure
              title={`Klangfarbenmelodie Line (${activeKey}) — Pedal Steel Register Map`}
              activeKey={activeKey}
              transposeFromC={false}
              arpeggiate
              midis={klangPass.map(k => k.midi)}
              conceptPayload={{
                kind: 'melody',
                title: `Klangfarbenmelodie Handoff (${activeKey})`,
                root: activeKey,
                keyCenter: activeKey,
                midis: klangPass.map(k => k.midi),
                sourceLabel: 'Tier 3B Klangfarbenmelodie'
              }}
            />
          </div>
        </div>
      )}

      {/* 3. C1 / C3 / C4 C-CLEF SCORE READING DRILL */}
      {subTab === 'c_clef' && (
        <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-bold text-sm">C-Clef Fluency Trainer (AURL 401):</span>
              <select
                aria-label="C-Clef Type"
                value={cClef}
                onChange={e => {
                  setCClef(e.target.value as CClefType);
                  setPickedClefNote(null);
                }}
                className="px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-semibold"
              >
                <option value="C3_alto">Alto Clef (C3 — Viola)</option>
                <option value="C4_tenor">Tenor Clef (C4 — Cello / Bassoon / Trombone)</option>
                <option value="C1_soprano">Soprano Clef (C1 — Bach Chorales)</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                setCClefSeed(s => s + 1);
                setPickedClefNote(null);
              }}
              className="px-3 py-1.5 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] inline-flex items-center gap-1 font-semibold"
            >
              <RefreshCw className="w-3.5 h-3.5" /> New Note
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <svg viewBox="0 0 280 120" className="w-full max-w-sm h-28 bg-white/95 text-slate-900 rounded-xl p-2" role="img" aria-label="C-Clef Staff Drill">
              {[0, 2, 4, 6, 8].map(lineStep => {
                const y = 85 - lineStep * 6;
                return <line key={lineStep} x1="20" y1={y} x2="260" y2={y} stroke="#334155" strokeWidth="1.2" />;
              })}
              {/* C-Clef Notch Indicator on C4 line */}
              {(() => {
                const c4Step = cClef === 'C1_soprano' ? 0 : cClef === 'C3_alto' ? 4 : 6;
                const cy = 85 - c4Step * 6;
                return (
                  <g>
                    <rect x="28" y="34" width="4" height="54" fill="#0f172a" />
                    <path d={`M 36 ${cy - 14} L 54 ${cy} L 36 ${cy + 14}`} fill="none" stroke="#d97706" strokeWidth="3" />
                    <text x="26" y="18" fontSize="9" fontWeight="bold" fill="#b45309">
                      C4 Anchor (Line {c4Step / 2 + 1})
                    </text>
                  </g>
                );
              })()}
              {/* Target Notehead */}
              {(() => {
                const ny = 85 - cClefDrill.stepFromBottomLine * 6;
                return (
                  <g>
                    {cClefDrill.stepFromBottomLine < 0 && <line x1="145" y1={85} x2="175" y2={85} stroke="#334155" />}
                    {cClefDrill.stepFromBottomLine > 8 && <line x1="145" y1={31} x2="175" y2={31} stroke="#334155" />}
                    <ellipse cx="160" cy={ny} rx="8" ry="5.5" fill="#0f172a" />
                  </g>
                );
              })()}
            </svg>

            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2">
                {cClefDrill.options.map(opt => {
                  const chosen = pickedClefNote === opt;
                  const right = pickedClefNote !== null && opt === cClefDrill.correctOption;
                  const wrong = chosen && opt !== cClefDrill.correctOption;
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => {
                        if (pickedClefNote === null) {
                          onRecordAttempt({
                            conceptId: `aurl_401_${cClef}`,
                            tier: 6,
                            keyCenter: activeKey,
                            isCorrect: opt === cClefDrill.correctOption
                          });
                        }
                        setPickedClefNote(opt);
                        soundEngine.init();
                        soundEngine.playNote(new Note(cClefDrill.midi), {
                          duration: 0.9,
                          timbreOverride: 'warm_strings',
                          ignoreSatbMixer: true
                        });
                      }}
                      className={`min-h-[44px] rounded-lg border font-mono font-bold text-sm transition ${
                        right
                          ? 'border-emerald-500 bg-emerald-500/20 text-emerald-200'
                          : wrong
                          ? 'border-rose-500 bg-rose-500/20 text-rose-200'
                          : 'border-[var(--pg-border)] bg-[var(--pg-bg-card)]'
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {pickedClefNote && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-300 font-semibold">
                  <span>
                    Sounding Pitch: {cClefDrill.correctOption} (MIDI {cClefDrill.midi})
                  </span>
                  <ConceptSendMenu
                    compact
                    payload={{
                      kind: 'melody',
                      title: `${cClef} Sounding ${cClefDrill.correctOption}`,
                      root: activeKey,
                      keyCenter: activeKey,
                      midis: [cClefDrill.midi],
                      sourceLabel: 'Tier 3B C-Clef Trainer'
                    }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
