// ============================================================================
// PEDALGOGUE CONSERVATORY — ENGRAVED STAFF + 10-STRING TAB MUSICAL FIGURE
// Renders any lesson example, A/B contrast, worked derivation, or sandbox
// phrase simultaneously with:
//   1. Standard Grand/Treble Staff (OG StandardStaffEngraver)
//   2. Synced 10/12-String Pedal Steel Tab (OG StudioLedgerTabEngraver)
//   3. Dynamic Transposition to Active Conservatory Key
//   4. Snap-to-Dock + Right-Click/Long-Press + Send-to-Pedalgogue Menu
// ============================================================================

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Sliders, Eye } from 'lucide-react';
import { NeckType, NoteDuration, TabStep } from '../../types/pedalSteel';
import type { ConservatoryConceptPayload } from '../../types/studioBridge';
import { Note, PedalSteelGuitar, normalizeSmartKeyRoot } from '../../utils/musicTheory';
import { DEFAULT_E9_COPEDENT } from '../../constants/copedents';
import { convertTabStepsToEngravedBeats } from '../../utils/notationEngravingEngine';
import { StandardStaffEngraver } from '../../components/StandardStaffEngraver';
import { StudioLedgerTabEngraver } from '../../components/StudioLedgerTabEngraver';
import { soundEngine } from '../../services/soundEngine';
import { NATURAL_PC, getKeySignature, spellMidiInKey, formatSpelledPitch } from '../../theory/spelledPitch';
import {
  buildTabStepsFromMidiChords,
  conceptToContextAttrs,
  midisToSatbVoices,
  useConservatoryStudioBus
} from '../conservatoryConceptBus';
import { ConceptSendMenu } from './ConceptSendMenu';

export interface MusicalFigureChordStep {
  label?: string;
  midis: number[];
  duration?: NoteDuration;
  mechs?: string[];
}

interface ConservatoryMusicalFigureProps {
  title?: string;
  subtitle?: string;
  midis?: number[];
  chordSteps?: MusicalFigureChordStep[];
  activeKey: string;
  transposeFromC?: boolean;
  psg?: PedalSteelGuitar;
  neckId?: NeckType;
  arpeggiate?: boolean;
  centsOffsets?: number[];
  defaultView?: 'both' | 'staff' | 'tab';
  conceptPayload?: ConservatoryConceptPayload;
  onProjectToDock?: (midis: number[]) => void;
  compact?: boolean;
}

export const ConservatoryMusicalFigure: React.FC<ConservatoryMusicalFigureProps> = ({
  title,
  subtitle,
  midis,
  chordSteps,
  activeKey,
  transposeFromC = true,
  psg: psgProp,
  neckId: neckIdProp,
  arpeggiate = false,
  centsOffsets,
  defaultView = 'both',
  conceptPayload,
  onProjectToDock,
  compact = true
}) => {
  const bus = useConservatoryStudioBus();
  const fallbackPsg = useMemo(() => new PedalSteelGuitar(DEFAULT_E9_COPEDENT), []);
  const psg = psgProp || bus.activePsg || fallbackPsg;
  const neckId: NeckType = neckIdProp || bus.activeNeck || 'e9';
  const [viewMode, setViewMode] = useState<'both' | 'staff' | 'tab'>(defaultView);
  const playTimersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      playTimersRef.current.forEach(id => window.clearTimeout(id));
      playTimersRef.current = [];
    };
  }, []);

  const ks = useMemo(() => getKeySignature(normalizeSmartKeyRoot(activeKey || 'C'), 'major'), [activeKey]);
  const tonicPc = useMemo(
    () => ((NATURAL_PC[ks.tonic.letter] + ks.tonic.alter) % 12 + 12) % 12,
    [ks]
  );

  const transposeOffset = transposeFromC ? tonicPc : 0;

  const resolvedGroups = useMemo<MusicalFigureChordStep[]>(() => {
    if (chordSteps && chordSteps.length > 0) {
      return chordSteps.map(st => ({
        ...st,
        midis: (st.midis || []).map(m => m + transposeOffset)
      }));
    }
    const raw = (midis || []).map(m => m + transposeOffset);
    if (raw.length === 0) return [];
    if (arpeggiate) {
      // For melodic / arpeggiated sequences show sequential melodic notes + final stack if <= 8 notes
      return raw.map((m, idx) => ({
        label: idx === 0 && title ? undefined : formatSpelledPitch(spellMidiInKey(m, ks), 'unicode', false),
        midis: [m],
        duration: 'q' as NoteDuration
      }));
    }
    return [{ label: title, midis: raw, duration: 'h' }];
  }, [chordSteps, midis, transposeOffset, arpeggiate, title, ks]);

  const tabSteps = useMemo<TabStep[]>(() => {
    return buildTabStepsFromMidiChords(resolvedGroups, psg, {
      neckId,
      keyRoot: activeKey
    });
  }, [resolvedGroups, psg, neckId, activeKey]);

  const engraved = useMemo(
    () => convertTabStepsToEngravedBeats(tabSteps, psg.notes.length, 'q'),
    [tabSteps, psg.notes.length]
  );

  const flatMidis = useMemo(() => {
    if (resolvedGroups.length === 1) return resolvedGroups[0].midis;
    return resolvedGroups.flatMap(g => g.midis);
  }, [resolvedGroups]);

  const firstChordMidis = useMemo(
    () => (resolvedGroups[0]?.midis?.length ? resolvedGroups[0].midis : flatMidis.slice(0, 4)),
    [resolvedGroups, flatMidis]
  );

  const noteSummary = useMemo(() => {
    const sample = resolvedGroups.length === 1 ? resolvedGroups[0].midis : flatMidis.slice(0, 8);
    return sample.map(m => formatSpelledPitch(spellMidiInKey(m, ks), 'unicode', false)).join(' – ');
  }, [resolvedGroups, flatMidis, ks]);

  const hasBassNotes = useMemo(() => flatMidis.some(m => m < 58), [flatMidis]);
  const hasTrebleNotes = useMemo(() => flatMidis.some(m => m >= 58), [flatMidis]);
  const clefMode: 'treble' | 'bass' | 'grand' =
    hasBassNotes && hasTrebleNotes ? 'grand' : hasBassNotes ? 'bass' : 'treble';

  const resolvedConcept = useMemo<ConservatoryConceptPayload>(() => {
    if (conceptPayload) {
      return {
        ...conceptPayload,
        midis: conceptPayload.midis?.length ? conceptPayload.midis : flatMidis
      };
    }
    return {
      kind: resolvedGroups.length > 1 && !arpeggiate ? 'progression' : arpeggiate ? 'pattern' : 'chord',
      title: title || 'Conservatory Musical Example',
      subtitle: `${activeKey} · ${noteSummary}`,
      root: activeKey,
      midis: flatMidis,
      recommendedNeck: neckId
    };
  }, [conceptPayload, resolvedGroups.length, arpeggiate, title, activeKey, noteSummary, flatMidis, neckId]);

  const handlePlay = () => {
    playTimersRef.current.forEach(id => window.clearTimeout(id));
    playTimersRef.current = [];

    soundEngine.init();
    const start = soundEngine.getCurrentAudioTime() + 0.03;
    if (resolvedGroups.length > 1) {
      const stepSec = arpeggiate ? 0.28 : 0.72;
      resolvedGroups.forEach((grp, gIdx) => {
        const stepLabel = grp.label
          ? `${title || 'Lesson Example'} · ${grp.label}`
          : title || 'Lesson Example';
        if (gIdx === 0) {
          bus.syncLiveFretboard(grp.midis, stepLabel);
          onProjectToDock?.(grp.midis);
        } else {
          const tId = window.setTimeout(() => {
            bus.syncLiveFretboard(grp.midis, stepLabel);
            onProjectToDock?.(grp.midis);
          }, Math.round(gIdx * stepSec * 1000));
          playTimersRef.current.push(tId);
        }

        grp.midis.forEach((m, nIdx) => {
          soundEngine.playNote(new Note(m), {
            audioTime: start + gIdx * stepSec + nIdx * 0.015,
            duration: arpeggiate ? 0.45 : 0.68,
            centsOffset: centsOffsets?.[gIdx] ?? 0,
            timbreOverride: 'pedal_steel',
            ignoreSatbMixer: true,
            ignoreFretboardSync: true
          });
        });
      });
      return;
    }

    const target = resolvedGroups[0]?.midis || [];
    const singleLabel = resolvedGroups[0]?.label
      ? `${title || 'Lesson Example'} · ${resolvedGroups[0].label}`
      : title || 'Lesson Example';
    bus.syncLiveFretboard(target, singleLabel);
    onProjectToDock?.(target);
    target.forEach((m, idx) => {
      soundEngine.playNote(new Note(m), {
        audioTime: start + idx * 0.025,
        duration: 1.5,
        centsOffset: centsOffsets?.[idx] ?? 0,
        timbreOverride: 'pedal_steel',
        ignoreSatbMixer: true,
        ignoreFretboardSync: true
      });
    });
  };

  if (resolvedGroups.length === 0) return null;

  return (
    <div
      className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-card)]/90 p-2.5 sm:p-3 space-y-2 text-xs"
      {...conceptToContextAttrs(resolvedConcept)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          {title && <div className="font-bold text-[11.5px] text-[var(--pg-text-main)] truncate">{title}</div>}
          <div className="font-mono text-[10px] text-[var(--pg-text-muted)] truncate">
            {subtitle ? `${subtitle} · ` : ''}
            {transposeFromC && activeKey !== 'C' ? `Transposed to ${activeKey}: ` : ''}
            {noteSummary}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={handlePlay}
            className="luthier-btn-primary px-2.5 py-1 rounded-lg text-[10.5px] font-bold inline-flex items-center gap-1"
          >
            <Play className="w-3 h-3" /> Play
          </button>

          <button
            type="button"
            onClick={() =>
              setViewMode(m => (m === 'both' ? 'staff' : m === 'staff' ? 'tab' : 'both'))
            }
            className="px-2 py-1 rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] text-[10px] font-bold inline-flex items-center gap-1"
            title="Cycle Staff + Tab / Staff Only / Tab Only"
          >
            <Eye className="w-3 h-3 text-[var(--pg-accent-amber)]" />
            {viewMode === 'both' ? 'Staff+Tab' : viewMode === 'staff' ? 'Staff' : 'Tab'}
          </button>

          <button
            type="button"
            onClick={() => {
              if (onProjectToDock) {
                onProjectToDock(firstChordMidis);
              } else {
                bus.projectConceptToDock({
                  ...resolvedConcept,
                  midis: firstChordMidis,
                  voices: midisToSatbVoices(firstChordMidis, activeKey)
                });
              }
            }}
            className="px-2 py-1 rounded-lg border border-amber-500/40 bg-amber-500/15 text-amber-200 text-[10px] font-bold inline-flex items-center gap-1"
            title="Project onto Live Pedal Steel Fingerboard Dock"
          >
            <Sliders className="w-3 h-3" /> Dock
          </button>

          <ConceptSendMenu payload={resolvedConcept} label="Send ▾" compact />
        </div>
      </div>

      {/* Engraved Notation & Synced Steel Tab */}
      <div className="conservatory-scroll overflow-x-auto space-y-1.5 rounded-lg border border-[var(--pg-border)]/70 bg-[var(--pg-bg-recessed)]/60 p-1.5">
        {(viewMode === 'both' || viewMode === 'staff') && (
          <StandardStaffEngraver
            beats={engraved.beats}
            psg={psg}
            keySignatureRoot={normalizeSmartKeyRoot(activeKey || 'C')}
            clefMode={clefMode}
            compact={compact}
            interactive={false}
            columnWidth={56}
            leftHeaderWidth={64}
            showTabAnnotations={false}
            disableInternalScroll
          />
        )}
        {(viewMode === 'both' || viewMode === 'tab') && (
          <StudioLedgerTabEngraver
            steps={tabSteps}
            psg={psg}
            compact={compact}
            compactStrings
            autoCropContiguous
            showInlineControls={false}
            showIntegratedRhythm={false}
            columnWidth={56}
            leftHeaderWidth={64}
            disableInternalScroll
            keyLabel={activeKey}
            tuningLabel={neckId.toUpperCase()}
          />
        )}
      </div>
    </div>
  );
};
