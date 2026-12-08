// ============================================================================
// PEDALGOGUE CONSERVATORY — TIER 4 M.M. GRADUATE TONNETZ, MICROTONAL & GLOBAL
//   1. Neo-Riemannian PLR Tonnetz <-> Single-Pedal Steel Moves (THEO 601)
//   2. Spectral Overtones, 24-TET Quarter-Tones, Krebs Dissonance &
//      Global Systems (Raga Yaman, Gamelan Slendro, 12/8 Bell) (THEO 602)
//   3. Comparative Analytical Lenses (THEO 605) & Pedagogy Authoring (THEO 610)
// ============================================================================

import React, { useMemo, useState } from 'react';
import { Compass, Download, Play, Sliders, Volume2 } from 'lucide-react';
import { SatbVoiceId } from '../../theory/satbScoreModel';
import { getKeySignature, NATURAL_PC, SpelledPitch, spellMidiInKey } from '../../theory/spelledPitch';
import {
  applyPlrTransform,
  buildComparativeLensReport,
  buildHexatonicCycle,
  classifyKrebsDissonance,
  computeLewinGisInterval,
  computeMicrotonalFrequencyHz,
  createCustomPedagogyAssignment,
  findShortestPlrPath,
  formatTriadState,
  getTriadPcs,
  GLOBAL_AND_MICROTONAL_SYSTEMS,
  PC_LABELS,
  PlrOp,
  TriadState
} from '../../theory/neoRiemannianAndMicrotonalEngine';
import { soundEngine } from '../../services/soundEngine';
import { Note } from '../../utils/musicTheory';
import { ConservatoryMusicalFigure } from './ConservatoryMusicalFigure';
import { ConceptSendMenu } from './ConceptSendMenu';
import { conceptToContextAttrs, useConservatoryStudioBus } from '../conservatoryConceptBus';

interface Tier4GraduateTonnetzGlobalLabProps {
  activeKey: string;
  onDemonstrateVoicesOnSteel: (voices: Partial<Record<SatbVoiceId, SpelledPitch | null>>) => void;
}

type GradSubTab = 'tonnetz_plr' | 'spectral_global' | 'lenses_pedagogy';

export const Tier4GraduateTonnetzGlobalLab: React.FC<Tier4GraduateTonnetzGlobalLabProps> = ({
  activeKey,
  onDemonstrateVoicesOnSteel
}) => {
  const bus = useConservatoryStudioBus();
  const [subTab, setSubTab] = useState<GradSubTab>('tonnetz_plr');

  // 1. Neo-Riemannian PLR State
  const [curTriad, setCurTriad] = useState<TriadState>({ rootPc: 0, quality: 'major' });
  const [targetRootPc, setTargetRootPc] = useState(8); // Ab Major default hexatonic target
  const [targetQual, setTargetQual] = useState<'major' | 'minor'>('major');
  const [lastMoveNote, setLastMoveNote] = useState('Click P, L, or R to move smoothly with 1 pedal/lever.');

  // 2. Spectral / Microtonal / Global State
  const [systemId, setSystemId] = useState(GLOBAL_AND_MICROTONAL_SYSTEMS[0].id);
  const [krebsPrimary, setKrebsPrimary] = useState(4);
  const [krebsSecondary, setKrebsSecondary] = useState(3);
  const [krebsShift, setKrebsShift] = useState(0);

  // 3. Comparative Lenses & Pedagogy Authoring State
  const [customTitle, setCustomTitle] = useState('A-Pedal PLR Voice-Leading Etude');
  const [customRule, setCustomRule] = useState('Sustain 2 common tones across every triad transition');
  const [customTier, setCustomTier] = useState(4);

  const shortestPath = useMemo(
    () => findShortestPlrPath(curTriad, { rootPc: targetRootPc, quality: targetQual }),
    [curTriad, targetRootPc, targetQual]
  );
  const hexCycle = useMemo(() => buildHexatonicCycle(curTriad.rootPc), [curTriad.rootPc]);

  const activeSystem =
    GLOBAL_AND_MICROTONAL_SYSTEMS.find(s => s.id === systemId) || GLOBAL_AND_MICROTONAL_SYSTEMS[0];
  const krebsResult = useMemo(
    () => classifyKrebsDissonance(krebsPrimary, krebsSecondary, krebsShift),
    [krebsPrimary, krebsSecondary, krebsShift]
  );
  const compReport = useMemo(() => buildComparativeLensReport(activeKey), [activeKey]);

  const auditionTriad = (triad: TriadState) => {
    soundEngine.init();
    const pcs = getTriadPcs(triad);
    pcs.forEach((pc, idx) => {
      soundEngine.playNote(new Note(60 + pc), {
        delay: idx * 0.03,
        duration: 1.0,
        timbreOverride: 'pedal_steel',
        ignoreSatbMixer: true
      });
    });
  };

  const stepPlr = (op: PlrOp) => {
    const next = applyPlrTransform(curTriad, op);
    const steelNote =
      op === 'P'
        ? `${formatTriadState(curTriad)} → ${formatTriadState(next)} (P): Toggle E→Eb knee lever!`
        : op === 'R'
        ? `${formatTriadState(curTriad)} → ${formatTriadState(next)} (R): Press/release A-pedal alone!`
        : `${formatTriadState(curTriad)} → ${formatTriadState(next)} (L): 1-fret / semitone leading shift!`;
    setCurTriad(next);
    setLastMoveNote(steelNote);
    auditionTriad(next);
    bus.projectConceptToDock({
      kind: 'chord',
      title: `${formatTriadState(next)} (${op} move)`,
      root: PC_LABELS[next.rootPc],
      keyCenter: activeKey,
      chordQuality: next.quality === 'minor' ? 'm' : 'M',
      chordSymbol: formatTriadState(next),
      midis: getTriadPcs(next).map(pc => 60 + pc)
    });
  };

  return (
    <div className="luthier-surface rounded-2xl border border-[var(--pg-border)] p-4 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--pg-border)] pb-3">
        <div>
          <div className="text-[11px] font-mono font-bold text-[var(--pg-accent-amber)]">
            THEO 601–610 · M.M. GRADUATE SEMINAR WORKBENCH
          </div>
          <h2 className="text-base font-bold">
            Neo-Riemannian Tonnetz, Spectral Microtonality, Global Systems &amp; Pedagogy
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'tonnetz_plr', label: 'PLR Tonnetz & Steel' },
              { id: 'spectral_global', label: 'Spectral, Krebs & Global' },
              { id: 'lenses_pedagogy', label: 'Comparative Lenses & Authoring' }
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

      {/* 1. NEO-RIEMANNIAN PLR TONNETZ <-> PEDAL STEEL */}
      {subTab === 'tonnetz_plr' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] text-[var(--pg-text-muted)]">Active Triad Node</div>
                <div className="text-lg font-bold text-[var(--pg-accent-amber)]">
                  {formatTriadState(curTriad)} ({getTriadPcs(curTriad).map(p => PC_LABELS[p]).join('–')})
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const ks = getKeySignature(activeKey, 'major');
                    const pcs = getTriadPcs(curTriad);
                    onDemonstrateVoicesOnSteel({
                      B: spellMidiInKey(48 + pcs[0], ks),
                      A: spellMidiInKey(60 + pcs[1], ks),
                      S: spellMidiInKey(60 + pcs[2], ks)
                    });
                    bus.projectConceptToDock({
                      kind: 'chord',
                      title: formatTriadState(curTriad),
                      root: PC_LABELS[curTriad.rootPc],
                      keyCenter: activeKey,
                      chordQuality: curTriad.quality === 'minor' ? 'm' : 'M',
                      chordSymbol: formatTriadState(curTriad),
                      midis: pcs.map(pc => 60 + pc)
                    });
                  }}
                  className="px-3 py-1.5 rounded-lg font-bold border border-amber-400/40 bg-amber-500/15 text-amber-200 inline-flex items-center gap-1"
                >
                  <Sliders className="w-3.5 h-3.5" /> Steel Bridge
                </button>
                <ConceptSendMenu
                  compact
                  payload={{
                    kind: 'chord',
                    title: `Tonnetz Node: ${formatTriadState(curTriad)}`,
                    root: PC_LABELS[curTriad.rootPc],
                    keyCenter: activeKey,
                    chordQuality: curTriad.quality === 'minor' ? 'm' : 'M',
                    chordSymbol: formatTriadState(curTriad),
                    midis: getTriadPcs(curTriad).map(pc => 60 + pc),
                    sourceLabel: 'Tier 4 PLR Tonnetz'
                  }}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(['P', 'L', 'R'] as const).map(op => {
                const preview = applyPlrTransform(curTriad, op);
                return (
                  <button
                    key={op}
                    type="button"
                    onClick={() => stepPlr(op)}
                    className="min-h-[52px] rounded-xl border border-[var(--pg-border-accent)] bg-[var(--pg-bg-card)] hover:bg-[var(--pg-accent-wash)] p-2 text-center transition"
                  >
                    <div className="font-mono font-bold text-sm text-[var(--pg-accent-amber)]">{op}</div>
                    <div className="text-[11px] font-semibold">→ {formatTriadState(preview)}</div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
              {lastMoveNote}
            </div>

            {/* Hexatonic P-L-P-L Cycle Strip */}
            <div className="space-y-1.5 pt-1">
              <div className="font-bold">Cohn Hexatonic Cycle (P–L–P–L–P) &amp; Lewin GIS</div>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
                {hexCycle.map((t, i) => {
                  const tPayload = {
                    kind: 'chord' as const,
                    title: `Hexatonic Node: ${formatTriadState(t)}`,
                    root: PC_LABELS[t.rootPc],
                    keyCenter: activeKey,
                    chordQuality: t.quality === 'minor' ? 'm' : 'M',
                    chordSymbol: formatTriadState(t),
                    midis: getTriadPcs(t).map(pc => 60 + pc),
                    sourceLabel: 'Tier 4 Cohn Hexatonic Cycle'
                  };
                  return (
                  <button
                    key={`${t.rootPc}_${t.quality}_${i}`}
                    type="button"
                    {...conceptToContextAttrs(tPayload)}
                    onClick={() => {
                      setCurTriad(t);
                      auditionTriad(t);
                      bus.projectConceptToDock(tPayload);
                    }}
                    className="rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] py-1.5 px-1 text-center font-mono text-[10px] font-bold hover:border-[var(--pg-border-accent)]"
                  >
                    {formatTriadState(t)}
                  </button>
                  );
                })}
              </div>
              <div className="text-[10px] text-[var(--pg-text-muted)] font-mono">
                Lewin GIS Root Span ({formatTriadState(curTriad)} → {PC_LABELS[targetRootPc]}): int ={' '}
                {computeLewinGisInterval(curTriad.rootPc, targetRootPc, 12)} mod 12
              </div>
            </div>
          </div>

          {/* BFS Shortest-Path Solver */}
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-3">
            <div className="font-bold text-sm flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-[var(--pg-accent-amber)]" />
              Parsimonious PLR Path Finder
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span>Target:</span>
              <select
                aria-label="Target Triad Root"
                value={targetRootPc}
                onChange={e => setTargetRootPc(Number(e.target.value))}
                className="px-2 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
              >
                {PC_LABELS.map((lbl, pc) => (
                  <option key={lbl} value={pc}>
                    {lbl}
                  </option>
                ))}
              </select>
              <select
                aria-label="Target Triad Quality"
                value={targetQual}
                onChange={e => setTargetQual(e.target.value as 'major' | 'minor')}
                className="px-2 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
              >
                <option value="major">Major</option>
                <option value="minor">Minor</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  soundEngine.init();
                  const start = soundEngine.getCurrentAudioTime() + 0.04;
                  shortestPath.states.forEach((st, idx) => {
                    getTriadPcs(st).forEach(pc => {
                      soundEngine.playNote(new Note(60 + pc), {
                        audioTime: start + idx * 0.72,
                        duration: 0.66,
                        timbreOverride: 'pedal_steel',
                        ignoreSatbMixer: true
                      });
                    });
                  });
                }}
                className="luthier-btn-primary px-3 py-1 rounded-lg font-bold inline-flex items-center gap-1 ml-auto"
              >
                <Play className="w-3.5 h-3.5" /> Play PLR Path
              </button>
            </div>

            <div className="font-mono font-bold text-[var(--pg-accent-amber)]">
              Ops: {shortestPath.ops.length > 0 ? shortestPath.ops.join(' → ') : 'Identity (0 moves)'}
            </div>

            <ul className="space-y-1 text-[11px]">
              {shortestPath.pedalSteelMoves.map((mv, idx) => (
                <li
                  key={idx}
                  className="rounded border border-[var(--pg-border)] bg-[var(--pg-bg-card)] px-2.5 py-1.5"
                >
                  {mv}
                </li>
              ))}
            </ul>

            <ConservatoryMusicalFigure
              title={`PLR Path (${shortestPath.ops.join(' → ') || 'Identity'}) — Staff & Steel Tab`}
              activeKey={activeKey}
              transposeFromC={false}
              chordSteps={shortestPath.states.map(st => ({
                label: formatTriadState(st),
                midis: getTriadPcs(st).map(pc => 60 + pc)
              }))}
              conceptPayload={{
                kind: 'progression',
                title: `Neo-Riemannian PLR Path (${shortestPath.ops.join('→') || 'Identity'})`,
                root: PC_LABELS[curTriad.rootPc],
                keyCenter: activeKey,
                progressionSlots: shortestPath.states.map(st => ({
                  chordSymbol: formatTriadState(st),
                  midis: getTriadPcs(st).map(pc => 60 + pc),
                  beats: 2
                })),
                sourceLabel: 'Tier 4 PLR Path Finder'
              }}
            />
          </div>
        </div>
      )}

      {/* 2. SPECTRAL, MICROTONAL 24-TET, KREBS DISSONANCE & GLOBAL SYSTEMS */}
      {subTab === 'spectral_global' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-bold text-sm">Spectral &amp; Global Tuning Lab</div>
              <select
                aria-label="Global or Microtonal System"
                value={systemId}
                onChange={e => setSystemId(e.target.value)}
                className="px-2 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] max-w-xs"
              >
                {GLOBAL_AND_MICROTONAL_SYSTEMS.map(sys => (
                  <option key={sys.id} value={sys.id}>
                    {sys.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="text-[11px] text-[var(--pg-text-muted)]">{activeSystem.cultureOrDomain}</div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {activeSystem.stepsWithCents.map(st => {
                const ks = getKeySignature(activeKey, 'major');
                const basePc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
                const midi = 60 + basePc + st.semitonesFromTonic;
                const hz = computeMicrotonalFrequencyHz(midi, st.centsOffset);
                return (
                  <button
                    key={st.label}
                    type="button"
                    onClick={() => {
                      soundEngine.init();
                      soundEngine.playNote(new Note(midi), {
                        centsOffset: st.centsOffset,
                        duration: 1.2,
                        timbreOverride: 'pedal_steel',
                        ignoreSatbMixer: true
                      });
                    }}
                    className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-2 text-left hover:border-[var(--pg-border-accent)]"
                  >
                    <div className="font-bold text-[var(--pg-accent-amber)]">{st.label}</div>
                    <div className="font-mono text-[10px]">
                      {st.centsOffset >= 0 ? `+${st.centsOffset}` : st.centsOffset}¢ · {hz} Hz
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-amber-300 flex-1">{activeSystem.pedalSteelDemonstration}</p>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const ks = getKeySignature(activeKey, 'major');
                    const basePc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
                    soundEngine.init();
                    const start = soundEngine.getCurrentAudioTime() + 0.04;
                    const midis = activeSystem.stepsWithCents.map(st => 60 + basePc + st.semitonesFromTonic);
                    activeSystem.stepsWithCents.forEach((st, i) => {
                      soundEngine.playNote(new Note(midis[i]), {
                        audioTime: start + i * 0.36,
                        duration: 0.34,
                        centsOffset: st.centsOffset,
                        timbreOverride: 'pedal_steel',
                        ignoreSatbMixer: true
                      });
                    });
                    bus.projectConceptToDock({
                      kind: 'scale',
                      title: `${activeSystem.title} (${activeKey})`,
                      root: activeKey,
                      keyCenter: activeKey,
                      midis
                    });
                  }}
                  className="luthier-btn-primary px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Play Scale
                </button>
                <ConceptSendMenu
                  compact
                  payload={{
                    kind: 'scale',
                    title: `${activeSystem.title} (${activeKey})`,
                    root: activeKey,
                    keyCenter: activeKey,
                    midis: activeSystem.stepsWithCents.map(st => {
                      const ks = getKeySignature(activeKey, 'major');
                      const basePc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
                      return 60 + basePc + st.semitonesFromTonic;
                    }),
                    sourceLabel: 'Tier 4 Spectral & Global Tuning'
                  }}
                />
              </div>
            </div>
            <ConservatoryMusicalFigure
              title={`${activeSystem.title} (${activeKey}) — Bar-Intonation Reference`}
              activeKey={activeKey}
              transposeFromC={false}
              arpeggiate
              midis={activeSystem.stepsWithCents.map(st => {
                const ks = getKeySignature(activeKey, 'major');
                const basePc = ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12;
                return 60 + basePc + st.semitonesFromTonic;
              })}
              centsOffsets={activeSystem.stepsWithCents.map(st => st.centsOffset)}
              conceptPayload={{
                kind: 'scale',
                title: `${activeSystem.title} (${activeKey})`,
                root: activeKey,
                keyCenter: activeKey,
                sourceLabel: 'Tier 4 Spectral & Global Tuning'
              }}
            />
          </div>

          {/* Krebs Metric Dissonance Taxonomy */}
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-3">
            <div className="font-bold text-sm">Harald Krebs Metric Dissonance Analyzer</div>
            <div className="grid grid-cols-3 gap-2">
              <label className="space-y-1">
                <span className="text-[11px] text-[var(--pg-text-muted)]">Primary Layer</span>
                <input
                  type="number"
                  min={2}
                  max={12}
                  value={krebsPrimary}
                  onChange={e => setKrebsPrimary(Number(e.target.value))}
                  className="w-full px-2 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[var(--pg-text-muted)]">Secondary Layer</span>
                <input
                  type="number"
                  min={2}
                  max={12}
                  value={krebsSecondary}
                  onChange={e => setKrebsSecondary(Number(e.target.value))}
                  className="w-full px-2 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-mono"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[11px] text-[var(--pg-text-muted)]">Shift (+Subdiv)</span>
                <input
                  type="number"
                  min={0}
                  max={7}
                  value={krebsShift}
                  onChange={e => setKrebsShift(Number(e.target.value))}
                  className="w-full px-2 py-1 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-mono"
                />
              </label>
            </div>

            <div className="rounded-lg border border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="font-mono font-bold text-[var(--pg-accent-amber)]">{krebsResult.label}</div>
                <ConceptSendMenu
                  compact
                  payload={{
                    kind: 'pattern',
                    title: `Krebs ${krebsResult.label}`,
                    root: activeKey,
                    keyCenter: activeKey,
                    sourceLabel: 'Tier 4 Krebs Metric Dissonance'
                  }}
                />
              </div>
              <div className="text-[11px]">{krebsResult.explanation}</div>
            </div>
          </div>
        </div>
      )}

      {/* 3. COMPARATIVE ANALYTICAL LENSES (THEO 605) & PEDAGOGY STUDIO (THEO 610) */}
      {subTab === 'lenses_pedagogy' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-2.5">
            <div className="font-bold text-sm">{compReport.passageTitle}</div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {compReport.lenses.map(lens => (
                <div
                  key={lens.paradigm}
                  className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-3 space-y-1 text-[11px]"
                >
                  <div className="font-bold text-[var(--pg-accent-amber)]">{lens.paradigm}</div>
                  <div className="font-mono">{lens.reading}</div>
                  <div className="text-[var(--pg-text-muted)]">
                    <strong>Blind Spot:</strong> {lens.blindSpot}
                  </div>
                  <div className="text-emerald-300">
                    <strong>Steel Payoff:</strong> {lens.pedalSteelPayoff}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-3.5 space-y-2.5">
            <div className="font-bold text-sm">THEO 610 · Author Custom Conservatory Assignment (JSON)</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                aria-label="Custom Assignment Title"
                value={customTitle}
                onChange={e => setCustomTitle(e.target.value)}
                className="px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
              />
              <input
                aria-label="Pedagogical Rule Focus"
                value={customRule}
                onChange={e => setCustomRule(e.target.value)}
                className="px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
              />
              <select
                aria-label="Target Tier"
                value={customTier}
                onChange={e => setCustomTier(Number(e.target.value))}
                className="px-2.5 py-1.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)]"
              >
                {[0, 1, 2, 3, 4].map(t => (
                  <option key={t} value={t}>
                    Tier {t}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                const payload = createCustomPedagogyAssignment({
                  title: customTitle,
                  keyCenter: activeKey,
                  targetTier: customTier,
                  focusRule: customRule
                });
                const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `custom_assignment_tier${customTier}.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="luthier-btn-primary px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1"
            >
              <Download className="w-3.5 h-3.5" /> Export Assignment Module (.json)
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
