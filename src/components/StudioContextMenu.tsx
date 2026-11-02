import React, { useEffect, useRef } from 'react';
import { showStudioToast } from '../utils/studioToast';

export type StudioContextRegionId =
  | 'R1_FRETBOARD'
  | 'R2_PEDAL_BAY'
  | 'R3_CHORD_EXPLORER'
  | 'R4_SCALE_EXPLORER'
  | 'R5_GRIP_LAB'
  | 'R6_PROGRESSION_LAB'
  | 'R7_PICKING_DRILLS'
  | 'R8_TRAINER'
  | 'R9_CHART_WRITER'
  | 'R10_TAB_WRITER';

export type StudioContextElementCode =
  | '1A' | '1B' | '1C' | '1D' | '1E' | '1F'
  | '2A' | '2B' | '2C' | '2D'
  | '3A' | '3B' | '3C' | '3D' | '3E'
  | '4A' | '4B' | '4C' | '4D' | '4E' | '4F'
  | '5A' | '5B' | '5C' | '5D' | '5E'
  | '6A' | '6B' | '6C' | '6D' | '6E'
  | '7A' | '7B' | '7C' | '7D'
  | '8A' | '8B' | '8C' | '8D'
  | '9A' | '9B' | '9C' | '9D' | '9E'
  | '10A' | '10B' | '10C' | '10D' | '10E';

export interface ResolvedContextTarget {
  region: StudioContextRegionId;
  elementCode: StudioContextElementCode;
  element: HTMLElement | null;
  title: string;
  stringIdx?: number;
  fret?: number;
  noteName?: string;
  midi?: number;
  chordName?: string;
  rootNote?: string;
  chordQuality?: string;
  scaleType?: string;
  mechId?: string;
  mechLabel?: string;
  neckKey?: string;
  stepIndex?: number;
  barIndex?: number;
  beatIndex?: number;
  sectionLabel?: string;
  moduleId?: string;
  strings?: number[];
  mechs?: string[];
  gripPayload?: any;
}

export interface PgContextHeaderAction {
  label: string;
  keepOpen?: boolean;
  onClick: () => void;
}

export interface PgContextSegmentedPill {
  label: string;
  active?: boolean;
  keepOpen?: boolean;
  onClick: () => void;
}

export interface PgContextMenuItem {
  divider?: boolean;
  label?: string;
  kbd?: string;
  danger?: boolean;
  keepOpen?: boolean;
  onClick?: () => void;
}

export interface PgContextSchema {
  title: string;
  headerActions?: PgContextHeaderAction[];
  segmentedPills?: PgContextSegmentedPill[];
  verticalActions?: PgContextMenuItem[];
  horizontalActions?: PgContextMenuItem[];
}

export interface PgMusicalClipboardPayload {
  kind: 'note' | 'grip' | 'chord' | 'scale' | 'progression-step' | 'chart-bar' | 'tab-beat';
  label: string;
  rootNote?: string;
  chordQuality?: string;
  chordName?: string;
  scaleType?: string;
  fret?: number;
  stringIdx?: number;
  strings?: number[];
  mechs?: string[];
  grip?: any;
  copiedAt: number;
}

let pgMusicalClipboard: PgMusicalClipboardPayload | null = null;

export function getMusicalClipboard(): PgMusicalClipboardPayload | null {
  return pgMusicalClipboard;
}

export function setMusicalClipboard(payload: PgMusicalClipboardPayload | null): void {
  pgMusicalClipboard = payload;
  if (typeof window !== 'undefined') {
    (window as any).PG_MUSICAL_CLIPBOARD = payload;
  }
}

export interface StudioContextActionTarget {
  type?: string;
  region?: StudioContextRegionId;
  elementCode?: StudioContextElementCode;
  stringIdx?: number;
  fret?: number;
  noteName?: string;
  midi?: number;
  chordName?: string;
  rootNote?: string;
  chordQuality?: string;
  scaleType?: string;
  mechId?: string;
  neckKey?: string;
  stepIndex?: number;
  barIndex?: number;
  beatIndex?: number;
  moduleId?: string;
  strings?: number[];
  mechs?: string[];
  grip?: any;
  clipboardPayload?: PgMusicalClipboardPayload | null;
  value?: any;
}

export interface StudioContextMenuProps {
  activeMode?: string;
  onAction?: (actionId: string, target: StudioContextActionTarget) => void;
}

/**
 * Pure helper that inspects a DOM element (and its ancestors) and resolves which
 * of the 10 Regions and 49 Elements was right-clicked or two-finger tapped.
 */
export function resolveStudioContextTarget(
  rawTarget: Element | null,
  activeMode: string = 'chords'
): ResolvedContextTarget | null {
  if (!rawTarget || typeof rawTarget.closest !== 'function') return null;

  const parseContextPayload = (el: Element | null): any => {
    if (!el) return null;
    const host =
      el.hasAttribute('data-pg-context-payload') ||
      el.hasAttribute('data-pg-grip-json') ||
      el.hasAttribute('data-grip-json')
        ? el
        : el.closest('[data-pg-context-payload], [data-pg-grip-json], [data-grip-json]');
    if (!host) return null;
    const raw =
      host.getAttribute('data-pg-context-payload') ||
      host.getAttribute('data-pg-grip-json') ||
      host.getAttribute('data-grip-json');
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  };

  const parseGripAttr = (el: Element | null): any => {
    const parsed = parseContextPayload(el);
    if (!parsed) return null;
    const candidate = parsed.grip && typeof parsed.grip === 'object' ? parsed.grip : parsed;
    return Array.isArray(candidate?.strings) ? candidate : null;
  };

  // =========================================================================
  // REGION 10: TAB WRITER & GRAND STAFF ENGRAVER (10A - 10E)
  // =========================================================================
  const tabCellEl = rawTarget.closest('[data-testid^="tab-cell-"], .tab-cell') as HTMLElement | null;
  if (tabCellEl) {
    const tid = tabCellEl.getAttribute('data-testid') || '';
    const m = tid.match(/tab-cell-b(\d+)-s(\d+)/);
    const beatIndex = m ? parseInt(m[1], 10) : Number(tabCellEl.getAttribute('data-beat-idx') || 0);
    const stringIdx = m ? parseInt(m[2], 10) : Number(tabCellEl.getAttribute('data-string-idx') || 0);
    const cellText = (tabCellEl.textContent || '').trim();
    const fretMatch = cellText.match(/\d+/);
    const fret = fretMatch ? parseInt(fretMatch[0], 10) : undefined;
    return {
      region: 'R10_TAB_WRITER',
      elementCode: '10A',
      element: tabCellEl,
      title: `Tab Beat ${beatIndex + 1} · S${stringIdx + 1}${fret !== undefined ? ` · Fret ${fret}` : ' (Empty)'}`,
      beatIndex,
      stringIdx,
      fret
    };
  }

  const staffNoteEl = rawTarget.closest(
    '.staff-notehead, svg circle[data-note-midi], [data-testid="standard-staff-engraver"] svg'
  ) as HTMLElement | null;
  if (staffNoteEl) {
    const midi = Number(staffNoteEl.getAttribute('data-note-midi') || 60);
    const beatIndex = Number(staffNoteEl.getAttribute('data-beat-idx') || 0);
    return {
      region: 'R10_TAB_WRITER',
      elementCode: '10D',
      element: staffNoteEl,
      title: `Grand Staff Notehead · Beat ${beatIndex + 1}`,
      midi,
      beatIndex
    };
  }

  const voicePillEl = rawTarget.closest('.tab-voice-pill, [data-testid^="voice-filter-"]') as HTMLElement | null;
  if (voicePillEl) {
    const label = (voicePillEl.textContent || 'Voice').trim();
    return {
      region: 'R10_TAB_WRITER',
      elementCode: '10E',
      element: voicePillEl,
      title: `Tab Voice Filter · ${label}`
    };
  }

  const tabMeasureEl = rawTarget.closest('.tab-measure-header, [data-tab-barline], .barline-col') as HTMLElement | null;
  if (tabMeasureEl) {
    const barIndex = Number(tabMeasureEl.getAttribute('data-bar-idx') || 0);
    return {
      region: 'R10_TAB_WRITER',
      elementCode: '10C',
      element: tabMeasureEl,
      title: `Tab Measure #${barIndex + 1} Barline`,
      barIndex
    };
  }

  const tabBeatHeaderEl = rawTarget.closest(
    '.tab-beat-header, [data-testid^="tab-step-col-"], [data-pg-context-type="tab-beat"]'
  ) as HTMLElement | null;
  if (tabBeatHeaderEl) {
    const tid = tabBeatHeaderEl.getAttribute('data-testid') || '';
    const m = tid.match(/tab-step-col-(\d+)/);
    const beatIndex = m
      ? parseInt(m[1], 10)
      : Number(tabBeatHeaderEl.getAttribute('data-pg-beat-idx') || 0);
    const chordName = tabBeatHeaderEl.getAttribute('data-pg-chord-name') || undefined;
    return {
      region: 'R10_TAB_WRITER',
      elementCode: '10B',
      element: tabBeatHeaderEl,
      title: `Beat #${beatIndex + 1}${chordName ? ` · ${chordName}` : ''}`,
      beatIndex,
      chordName,
      gripPayload: parseGripAttr(tabBeatHeaderEl)
    };
  }

  // =========================================================================
  // REGION 9: CHART WRITER (NNS STUDIO SHEET) (9A - 9E)
  // =========================================================================
  const chartStampedGripEl = rawTarget.closest(
    '.chart-stamped-grip-badge, [data-testid^="stamped-grip-"]'
  ) as HTMLElement | null;
  if (chartStampedGripEl) {
    const chordName = chartStampedGripEl.getAttribute('data-chord-name') || (chartStampedGripEl.textContent || 'Stamped Grip').trim();
    return {
      region: 'R9_CHART_WRITER',
      elementCode: '9C',
      element: chartStampedGripEl,
      title: `Stamped Grip · ${chordName.slice(0, 28)}`,
      chordName,
      gripPayload: parseGripAttr(chartStampedGripEl)
    };
  }

  const chartStampedTabEl = rawTarget.closest(
    '.chart-stamped-tab-row, [data-testid^="stamped-tab-"], .engraved-rhythm-svg'
  ) as HTMLElement | null;
  if (chartStampedTabEl && rawTarget.closest('.nns-chart-canvas')) {
    return {
      region: 'R9_CHART_WRITER',
      elementCode: '9D',
      element: chartStampedTabEl,
      title: 'Stamped Tab / Engraved Measure Notation'
    };
  }

  const nnsSectionEl = rawTarget.closest(
    '.nns-section-badge, .chart-section-header, .nns-left-badge-col select'
  ) as HTMLElement | null;
  if (nnsSectionEl) {
    const label =
      (nnsSectionEl as HTMLSelectElement).value ||
      (nnsSectionEl.textContent || 'Section').trim();
    return {
      region: 'R9_CHART_WRITER',
      elementCode: '9A',
      element: nnsSectionEl,
      title: `Chart Section · ${label}`,
      sectionLabel: label
    };
  }

  const nnsKeyHeaderEl = rawTarget.closest('.nns-key-circle, .nns-sheet-header') as HTMLElement | null;
  if (nnsKeyHeaderEl && !rawTarget.closest('.nns-measure-cell')) {
    return {
      region: 'R9_CHART_WRITER',
      elementCode: '9E',
      element: nnsKeyHeaderEl,
      title: 'Song Key & Tempo Header'
    };
  }

  const nnsMeasureCellEl = rawTarget.closest(
    '[data-testid^="nns-measure-cell-"], .nns-measure-cell, [data-pg-context-type="chart-bar"]'
  ) as HTMLElement | null;
  if (nnsMeasureCellEl) {
    const tid = nnsMeasureCellEl.getAttribute('data-testid') || '';
    const m = tid.match(/nns-measure-cell-(\d+)-(\d+)/);
    const barIndex = m
      ? parseInt(m[1], 10) * 4 + parseInt(m[2], 10)
      : Number(nnsMeasureCellEl.getAttribute('data-pg-bar-idx') || 0);
    const chordName =
      nnsMeasureCellEl.getAttribute('data-pg-chord-name') ||
      (nnsMeasureCellEl.textContent || 'Bar').trim().split(/\s+/)[0];
    return {
      region: 'R9_CHART_WRITER',
      elementCode: '9B',
      element: nnsMeasureCellEl,
      title: `Chart Bar #${barIndex + 1} · ${chordName}`,
      barIndex,
      chordName,
      gripPayload: parseGripAttr(nnsMeasureCellEl)
    };
  }

  // =========================================================================
  // REGION 8: TRAINER (APPLIED STEEL, EAR & ARCADE BLITZ) (8A - 8D)
  // =========================================================================
  const trainerWheelEl = rawTarget.closest('.wheel-wedge, [data-testid^="wheel-"]') as HTMLElement | null;
  if (trainerWheelEl) {
    const label = (trainerWheelEl.textContent || 'Wedge').trim();
    return {
      region: 'R8_TRAINER',
      elementCode: '8C',
      element: trainerWheelEl,
      title: `Trainer Answer Wedge · ${label}`,
      chordName: label
    };
  }

  const trainerProfEl = rawTarget.closest(
    '.proficiency-badge, #trainerHeaderStats, [data-testid="clear-lifetime-records-btn"]'
  ) as HTMLElement | null;
  if (trainerProfEl) {
    return {
      region: 'R8_TRAINER',
      elementCode: '8D',
      element: trainerProfEl,
      title: 'Lifetime Trainer Proficiency & Ledger'
    };
  }

  const trainerPromptEl = rawTarget.closest(
    '#trainerPromptAndFeedbackBar, [data-testid^="quiz-badge-"], #trainerPinnedAnswerDeck'
  ) as HTMLElement | null;
  if (trainerPromptEl) {
    return {
      region: 'R8_TRAINER',
      elementCode: '8B',
      element: trainerPromptEl,
      title: 'Active Trainer Prompt & Target'
    };
  }

  const trainerModuleEl = rawTarget.closest(
    '.trainer-module-card, [data-testid^="trainer-module-card-"], [data-trainer-module]'
  ) as HTMLElement | null;
  if (trainerModuleEl) {
    const moduleId =
      trainerModuleEl.getAttribute('data-trainer-module') ||
      (trainerModuleEl.getAttribute('data-testid') || '').replace('trainer-module-card-', '');
    const label = (trainerModuleEl.querySelector('h3, h4, .font-bold')?.textContent || moduleId || 'Drill Module').trim();
    return {
      region: 'R8_TRAINER',
      elementCode: '8A',
      element: trainerModuleEl,
      title: `Trainer Module · ${label}`,
      moduleId
    };
  }

  // =========================================================================
  // REGION 7: PICKING DRILLS (RIGHT-HAND WORKOUTS) (7A - 7D)
  // =========================================================================
  const drillPluckNodeEl = rawTarget.closest('.drill-pluck-node, [data-drill-pluck-step]') as HTMLElement | null;
  if (drillPluckNodeEl) {
    const stepIdx = Number(drillPluckNodeEl.getAttribute('data-drill-pluck-step') || 0);
    return {
      region: 'R7_PICKING_DRILLS',
      elementCode: '7B',
      element: drillPluckNodeEl,
      title: `Picking Pluck Node · Step ${stepIdx + 1}`,
      stepIndex: stepIdx
    };
  }

  const drillBpmEl = rawTarget.closest('#drillBpmBadge, #drillTimerBadge, [data-testid="drill-bpm-badge"]') as HTMLElement | null;
  if (drillBpmEl) {
    return {
      region: 'R7_PICKING_DRILLS',
      elementCode: '7D',
      element: drillBpmEl,
      title: 'Workout Metronome BPM & Timer'
    };
  }

  const drillGalleryEl = rawTarget.closest('.drill-gallery-card, [data-drill-gallery-num]') as HTMLElement | null;
  if (drillGalleryEl) {
    const num = drillGalleryEl.getAttribute('data-drill-gallery-num') || '1';
    return {
      region: 'R7_PICKING_DRILLS',
      elementCode: '7C',
      element: drillGalleryEl,
      title: `Picking Pattern Card #${num}`
    };
  }

  const activeDrillCardEl = rawTarget.closest(
    '#activePickingDrillCard, [data-testid="active-picking-drill-card"], [data-module-id="picking_workout"]'
  ) as HTMLElement | null;
  if (activeDrillCardEl && activeMode === 'righthand') {
    return {
      region: 'R7_PICKING_DRILLS',
      elementCode: '7A',
      element: activeDrillCardEl,
      title: 'Active Picking Permutation Workout'
    };
  }

  // =========================================================================
  // REGION 6: PROGRESSION LAB (VOICE-LEADING SEQUENCER) (6A - 6E)
  // =========================================================================
  const progConnectorEl = rawTarget.closest('.prog-connector-badge, [data-prog-connector]') as HTMLElement | null;
  if (progConnectorEl) {
    const stepIndex = Number(progConnectorEl.getAttribute('data-prog-connector') || 0);
    return {
      region: 'R6_PROGRESSION_LAB',
      elementCode: '6B',
      element: progConnectorEl,
      title: `Voice-Leading Transition · Step ${stepIndex + 1} → ${stepIndex + 2}`,
      stepIndex
    };
  }

  const progStatsEl = rawTarget.closest('#progStatsBanner, [data-testid="prog-stats-banner"]') as HTMLElement | null;
  if (progStatsEl) {
    return {
      region: 'R6_PROGRESSION_LAB',
      elementCode: '6C',
      element: progStatsEl,
      title: 'Progression Summary & Travel Stats'
    };
  }

  const progParserEl = rawTarget.closest('[data-testid="prog-setup-parser"], .prog-quick-parser') as HTMLElement | null;
  if (progParserEl) {
    return {
      region: 'R6_PROGRESSION_LAB',
      elementCode: '6D',
      element: progParserEl,
      title: 'Progression Quick Chart Input & Presets'
    };
  }

  const progAddStepEl = rawTarget.closest('[data-testid="prog-add-step-btn"], .prog-empty-slot') as HTMLElement | null;
  if (progAddStepEl) {
    return {
      region: 'R6_PROGRESSION_LAB',
      elementCode: '6E',
      element: progAddStepEl,
      title: 'Append Progression Step (+ Step)'
    };
  }

  const progStepCardEl = rawTarget.closest(
    '[data-slot-card], .prog-step-card, [data-pg-context-type="prog-step"]'
  ) as HTMLElement | null;
  if (progStepCardEl) {
    const stepIndex = Number(
      progStepCardEl.getAttribute('data-slot-card') ??
        progStepCardEl.getAttribute('data-pg-step-idx') ??
        0
    );
    const chordName =
      progStepCardEl.getAttribute('data-pg-chord-name') ||
      (progStepCardEl.querySelector('.font-extrabold, .text-amber-300')?.textContent || `Step ${stepIndex + 1}`).trim();
    const fret = Number(progStepCardEl.getAttribute('data-pg-fret') || 0);
    return {
      region: 'R6_PROGRESSION_LAB',
      elementCode: '6A',
      element: progStepCardEl,
      title: `Prog Step #${stepIndex + 1} · ${chordName} (Fret ${fret})`,
      stepIndex,
      chordName,
      fret,
      gripPayload: parseGripAttr(progStepCardEl)
    };
  }

  // =========================================================================
  // REGION 5: GRIP LAB (REVERSE CHORD & DYAD ANALYZER) (5A - 5E)
  // =========================================================================
  const gripQueueCardEl = rawTarget.closest('.grip-queue-item, [data-testid^="grip-queue-card-"]') as HTMLElement | null;
  if (gripQueueCardEl) {
    const chordName = gripQueueCardEl.getAttribute('data-chord-name') || (gripQueueCardEl.textContent || 'Queued Grip').trim().slice(0, 24);
    return {
      region: 'R5_GRIP_LAB',
      elementCode: '5D',
      element: gripQueueCardEl,
      title: `Grip Queue Item · ${chordName}`,
      chordName,
      gripPayload: parseGripAttr(gripQueueCardEl)
    };
  }

  const impliedBassEl = rawTarget.closest(
    '#impliedBassSelect, [data-testid^="implied-bass-"], [data-tip-key="implied-bass-btn"]'
  ) as HTMLElement | null;
  if (impliedBassEl) {
    return {
      region: 'R5_GRIP_LAB',
      elementCode: '5C',
      element: impliedBassEl,
      title: 'Implied Rhythm Bass Pitch Selector'
    };
  }

  const gripLabLensEl = rawTarget.closest(
    '#gripLabLensBanner, [data-testid="grip-lab-lens-banner"]'
  ) as HTMLElement | null;
  if (gripLabLensEl) {
    return {
      region: 'R5_GRIP_LAB',
      elementCode: '5A',
      element: gripLabLensEl,
      title: 'Grip Lab Active Interval & Pitch-Set Lens'
    };
  }

  const gripLabMatchCardEl = rawTarget.closest(
    '[data-testid^="grip-lab-match-card-"], [data-testid^="grip-lab-bass-card-"], .griplab-match-card'
  ) as HTMLElement | null;
  if (gripLabMatchCardEl) {
    const chordName =
      gripLabMatchCardEl.getAttribute('data-pg-chord-name') ||
      (gripLabMatchCardEl.querySelector('h4, .font-extrabold')?.textContent || 'Matched Grip').trim();
    const fret = Number(gripLabMatchCardEl.getAttribute('data-pg-fret') || 0);
    return {
      region: 'R5_GRIP_LAB',
      elementCode: '5B',
      element: gripLabMatchCardEl,
      title: `Grip Lab Match · ${chordName} (Fret ${fret})`,
      chordName,
      fret,
      gripPayload: parseGripAttr(gripLabMatchCardEl)
    };
  }

  // =========================================================================
  // REGION 4: SCALE EXPLORER (5F POCKETS, TRACKS, HARMONIZED & MAP) (4A - 4F)
  // =========================================================================
  const scalePocketCardEl = rawTarget.closest(
    '.scale-pocket-card, [data-testid^="scale-pocket-card-"], .pocket-fretboard-chunk'
  ) as HTMLElement | null;
  if (scalePocketCardEl) {
    const cardRoot = (scalePocketCardEl.closest('[data-testid^="scale-pocket-card-"]') as HTMLElement) || scalePocketCardEl;
    const fret = Number(cardRoot.getAttribute('data-start-fret') || 0);
    const label = (cardRoot.querySelector('h4, .font-bold')?.textContent || `5F Scale Pocket (Fret ${fret})`).trim();
    return {
      region: 'R4_SCALE_EXPLORER',
      elementCode: '4B',
      element: cardRoot,
      title: label.slice(0, 34),
      fret
    };
  }

  const scaleTrackStepEl = rawTarget.closest(
    '[data-testid^="fb-harm-step-"], .scale-track-step'
  ) as HTMLElement | null;
  if (scaleTrackStepEl) {
    const stepIndex = Number(
      (scaleTrackStepEl.getAttribute('data-testid') || '').replace('fb-harm-step-', '') || 1
    ) - 1;
    return {
      region: 'R4_SCALE_EXPLORER',
      elementCode: '4C',
      element: scaleTrackStepEl,
      title: `Harmonized Track Step #${stepIndex + 1}`,
      stepIndex
    };
  }

  const bhVoicingCardEl = rawTarget.closest(
    '[data-testid^="fb-bh-step-pill-"], .harmonized-voicing-card'
  ) as HTMLElement | null;
  if (bhVoicingCardEl) {
    const stepIndex = Number(
      (bhVoicingCardEl.getAttribute('data-testid') || '').replace('fb-bh-step-pill-', '') || 1
    ) - 1;
    const label = (bhVoicingCardEl.textContent || `Step ${stepIndex + 1}`).trim();
    return {
      region: 'R4_SCALE_EXPLORER',
      elementCode: '4D',
      element: bhVoicingCardEl,
      title: `4-Str Harmonized · ${label}`,
      stepIndex,
      chordName: label
    };
  }

  const scaleRunNodeEl = rawTarget.closest(
    '[data-testid^="fb-diag-step-pill-"], [data-testid^="fb-run-topology-"], .scale-run-node'
  ) as HTMLElement | null;
  if (scaleRunNodeEl) {
    const label = (scaleRunNodeEl.textContent || 'Scale Run Node').trim();
    return {
      region: 'R4_SCALE_EXPLORER',
      elementCode: '4E',
      element: scaleRunNodeEl,
      title: `Scale Run Topology · ${label}`
    };
  }

  const stringSetPillEl = rawTarget.closest(
    '[data-testid^="fb-harm-quick-pill-"], .string-set-pill'
  ) as HTMLElement | null;
  if (stringSetPillEl) {
    const label = (stringSetPillEl.textContent || 'String Track').trim();
    return {
      region: 'R4_SCALE_EXPLORER',
      elementCode: '4F',
      element: stringSetPillEl,
      title: `String-Group Track · ${label}`
    };
  }

  const scaleTypePillEl = rawTarget.closest(
    '[data-testid^="quick-scale-pill-"], [aria-label="Scale Type"], .scale-type-pill'
  ) as HTMLElement | null;
  if (scaleTypePillEl) {
    const scaleType =
      (scaleTypePillEl.getAttribute('data-testid') || '').replace('quick-scale-pill-', '') ||
      (scaleTypePillEl as HTMLSelectElement).value ||
      (scaleTypePillEl.textContent || 'major').trim();
    return {
      region: 'R4_SCALE_EXPLORER',
      elementCode: '4A',
      element: scaleTypePillEl,
      title: `Scale Topology · ${(scaleTypePillEl.textContent || scaleType).trim().slice(0, 28)}`,
      scaleType
    };
  }

  // =========================================================================
  // REGION 3: CHORD EXPLORER & REVERSE FRET LOOKUP (3A - 3E)
  // =========================================================================
  const gripStringRowEl = rawTarget.closest(
    '.grip-slice-string-row, .grip-card-row, [data-grip-string-row]'
  ) as HTMLElement | null;
  if (gripStringRowEl) {
    const parentCard = gripStringRowEl.closest('[data-pg-context-type="grip-card"], .grip-card, .vertical-steel-slice') as HTMLElement | null;
    const ctxPayload = parseContextPayload(parentCard);
    const gripObj = parseGripAttr(parentCard);
    const rowText = (gripStringRowEl.textContent || '').trim();
    const sMatch = rowText.match(/S(\d+)/);
    const stringIdx = sMatch ? parseInt(sMatch[1], 10) - 1 : 0;
    const chordName =
      parentCard?.getAttribute('data-pg-chord-name') ||
      ctxPayload?.chordName ||
      gripObj?.chord?.name ||
      'Grip Voicing';
    const rawFretAttr = parentCard?.getAttribute('data-pg-fret');
    const fret =
      rawFretAttr !== null && rawFretAttr !== undefined
        ? Number(rawFretAttr)
        : typeof ctxPayload?.fret === 'number'
        ? ctxPayload.fret
        : typeof gripObj?.fret === 'number'
        ? gripObj.fret
        : 0;
    return {
      region: 'R3_CHORD_EXPLORER',
      elementCode: '3D',
      element: gripStringRowEl,
      title: `${chordName} · String S${stringIdx + 1} (Fret ${fret})`,
      stringIdx,
      fret,
      chordName,
      mechLabel: ctxPayload?.mechLabel || gripObj?.mechLabel,
      gripPayload: gripObj
    };
  }

  const reverseLookupCardEl = rawTarget.closest(
    '.reverse-lookup-card, [data-testid^="reverse-chord-card-"]'
  ) as HTMLElement | null;
  if (reverseLookupCardEl) {
    const chordName =
      reverseLookupCardEl.getAttribute('data-pg-chord-name') ||
      (reverseLookupCardEl.querySelector('h4, .font-extrabold')?.textContent || 'Fret Lookup Voicing').trim();
    const fret = Number(reverseLookupCardEl.getAttribute('data-pg-fret') || 0);
    return {
      region: 'R3_CHORD_EXPLORER',
      elementCode: '3E',
      element: reverseLookupCardEl,
      title: `Fret Lookup · ${chordName} (Fret ${fret})`,
      chordName,
      fret,
      gripPayload: parseGripAttr(reverseLookupCardEl)
    };
  }

  const gripCardEl = rawTarget.closest(
    '[data-pg-context-type="grip-card"], .grip-card, .vertical-steel-slice'
  ) as HTMLElement | null;
  if (gripCardEl) {
    const ctxPayload = parseContextPayload(gripCardEl);
    const gripObj = parseGripAttr(gripCardEl);
    const chordName =
      gripCardEl.getAttribute('data-pg-chord-name') ||
      ctxPayload?.chordName ||
      gripObj?.chord?.name ||
      (gripCardEl.querySelector('h4, .font-extrabold')?.textContent || 'Chord Voicing').trim();
    const rawFretAttr = gripCardEl.getAttribute('data-pg-fret');
    const fret =
      rawFretAttr !== null
        ? Number(rawFretAttr)
        : typeof ctxPayload?.fret === 'number'
        ? ctxPayload.fret
        : typeof gripObj?.fret === 'number'
        ? gripObj.fret
        : 0;
    return {
      region: activeMode === 'gripanalyzer' ? 'R5_GRIP_LAB' : 'R3_CHORD_EXPLORER',
      elementCode: activeMode === 'gripanalyzer' ? '5B' : '3C',
      element: gripCardEl,
      title: `${chordName} · Fret ${fret}`,
      chordName,
      fret,
      mechLabel: ctxPayload?.mechLabel || gripObj?.mechLabel,
      gripPayload: gripObj
    };
  }

  const rootNotePillEl = rawTarget.closest(
    '#rootNoteGrid button, [aria-label="Key Signature and Root Pitch Selector"] button, .chord-root-pill'
  ) as HTMLElement | null;
  if (rootNotePillEl) {
    const rootNote = (rootNotePillEl.textContent || 'C').trim().split(/\s+/)[0];
    return {
      region: 'R3_CHORD_EXPLORER',
      elementCode: '3A',
      element: rootNotePillEl,
      title: `Root Pitch / Key Center · ${rootNote}`,
      rootNote,
      noteName: rootNote
    };
  }

  const chordQualityPillEl = rawTarget.closest(
    '#quickChordPills button, [aria-label="Quick Chord Quality Selector"] button, [aria-label="All 31 Chord Types"], .chord-quality-pill'
  ) as HTMLElement | null;
  if (chordQualityPillEl) {
    const label =
      (chordQualityPillEl as HTMLSelectElement).value ||
      (chordQualityPillEl.textContent || 'Maj7').trim();
    return {
      region: 'R3_CHORD_EXPLORER',
      elementCode: '3B',
      element: chordQualityPillEl,
      title: `Chord Quality · ${label.slice(0, 24)}`,
      chordQuality: label
    };
  }

  // =========================================================================
  // REGION 2: PEDAL & KNEE LEVER BAY + LAP STEEL SLANT STRIP (2A - 2D)
  // =========================================================================
  const lapSlantEl = rawTarget.closest(
    '[data-testid^="lap-slant-btn-"], [data-testid^="lap-pull-btn-"], .lap-slant-pill, #lapSteelSlantStrip button'
  ) as HTMLElement | null;
  if (lapSlantEl) {
    const label = (lapSlantEl.textContent || 'Bar Slant').trim();
    return {
      region: 'R2_PEDAL_BAY',
      elementCode: '2D',
      element: lapSlantEl,
      title: `Lap Steel Bar Technique · ${label}`
    };
  }

  const copedentPresetEl = rawTarget.closest(
    '[data-testid="pedal-bay-preset-select"], #copedentPresetSelect, [data-testid="open-copedent-editor-btn"]'
  ) as HTMLElement | null;
  if (copedentPresetEl) {
    return {
      region: 'R2_PEDAL_BAY',
      elementCode: '2C',
      element: copedentPresetEl,
      title: 'Copedent / Artist Tuning Preset'
    };
  }

  const pedalBtnEl = rawTarget.closest('[data-testid^="rack-pedal-"], .pedal-btn') as HTMLElement | null;
  if (pedalBtnEl) {
    const tid = pedalBtnEl.getAttribute('data-testid') || '';
    const mechId = tid.replace('rack-pedal-', '') || pedalBtnEl.getAttribute('data-mech-id') || 'P1';
    const label = (pedalBtnEl.textContent || mechId).trim().replace(/\s+/g, ' ');
    return {
      region: 'R2_PEDAL_BAY',
      elementCode: '2A',
      element: pedalBtnEl,
      title: `Floor Pedal · ${mechId} (${label.slice(0, 22)})`,
      mechId,
      mechLabel: label
    };
  }

  const leverBtnEl = rawTarget.closest(
    '[data-testid^="rack-lever-"], [data-testid^="rack-left-knee-"] button, [data-testid^="rack-right-knee-"] button, .lever-btn'
  ) as HTMLElement | null;
  if (leverBtnEl) {
    const tid = leverBtnEl.getAttribute('data-testid') || '';
    const mechId = tid.replace('rack-lever-', '') || leverBtnEl.getAttribute('data-mech-id') || 'LKL';
    const label = (leverBtnEl.textContent || mechId).trim().replace(/\s+/g, ' ');
    return {
      region: 'R2_PEDAL_BAY',
      elementCode: '2B',
      element: leverBtnEl,
      title: `Knee Lever · ${mechId} (${label.slice(0, 22)})`,
      mechId,
      mechLabel: label
    };
  }

  // =========================================================================
  // REGION 1: GLOBAL FINGERBOARD CABINET (1A - 1F)
  // =========================================================================
  const neckSelectorBtnEl = rawTarget.closest(
    '[aria-label="Pedal Steel & Lap Steel Neck Tuning Selector"] button, .neck-selector-pill'
  ) as HTMLElement | null;
  if (neckSelectorBtnEl) {
    const label = (neckSelectorBtnEl.textContent || 'E9').trim();
    const neckKey = label.toLowerCase().includes('lap')
      ? 'lap'
      : label.toLowerCase().includes('u12')
      ? 'u12'
      : label.toLowerCase().includes('c6')
      ? 'c6'
      : 'e9';
    return {
      region: 'R1_FRETBOARD',
      elementCode: '1E',
      element: neckSelectorBtnEl,
      title: `Instrument Neck · ${label.toUpperCase()}`,
      neckKey
    };
  }

  const fretCellEl = rawTarget.closest(
    '[data-pg-context-type="fret-cell"], td[data-fret], .fret-cell, .fb-cell'
  ) as HTMLElement | null;
  if (fretCellEl) {
    const fret = Number(
      fretCellEl.getAttribute('data-pg-fret') ??
        fretCellEl.getAttribute('data-fret') ??
        0
    );
    const rowEl = fretCellEl.closest('tr[data-testid^="fretboard-row-s"]');
    const rowTid = rowEl?.getAttribute('data-testid') || '';
    const rowMatch = rowTid.match(/fretboard-row-s(\d+)/);
    const stringIdx = Number(
      fretCellEl.getAttribute('data-pg-string-idx') ??
        (rowMatch ? parseInt(rowMatch[1], 10) - 1 : 0)
    );
    const noteName =
      fretCellEl.getAttribute('data-pg-note-name') ||
      (fretCellEl.querySelector('.note-pill')?.textContent || '').trim() ||
      `S${stringIdx + 1}@F${fret}`;
    const isGripLabPin =
      activeMode === 'gripanalyzer' &&
      (fretCellEl.hasAttribute('data-active-voice') ||
        fretCellEl.classList.contains('is-griplab-selected'));

    return {
      region: isGripLabPin ? 'R5_GRIP_LAB' : 'R1_FRETBOARD',
      elementCode: isGripLabPin ? '5E' : '1A',
      element: fretCellEl,
      title: `S${stringIdx + 1} · Fret ${fret} (${noteName})`,
      stringIdx,
      fret,
      noteName
    };
  }

  const fretHeaderEl = rawTarget.closest(
    '[data-testid^="fret-header-f"], .fb-fret-header'
  ) as HTMLElement | null;
  if (fretHeaderEl) {
    const tid = fretHeaderEl.getAttribute('data-testid') || '';
    const m = tid.match(/fret-header-f(\d+)/);
    const fret = m ? parseInt(m[1], 10) : Number(fretHeaderEl.getAttribute('data-fret') || 0);
    return {
      region: 'R1_FRETBOARD',
      elementCode: '1B',
      element: fretHeaderEl,
      title: `Fret ${fret} Column Header`,
      fret
    };
  }

  const stringHeaderEl = rawTarget.closest(
    'tr[data-testid^="fretboard-row-s"] > th, .fb-string-header'
  ) as HTMLElement | null;
  if (stringHeaderEl) {
    const rowEl = stringHeaderEl.closest('tr[data-testid^="fretboard-row-s"]');
    const m = (rowEl?.getAttribute('data-testid') || '').match(/fretboard-row-s(\d+)/);
    const stringIdx = m ? parseInt(m[1], 10) - 1 : 0;
    const label = (stringHeaderEl.textContent || `S${stringIdx + 1}`).trim().replace(/\s+/g, ' ');
    return {
      region: 'R1_FRETBOARD',
      elementCode: '1C',
      element: stringHeaderEl,
      title: `String Header · ${label}`,
      stringIdx
    };
  }

  const barReadoutOrInlayEl = rawTarget.closest(
    '#barPosControl, .fb-jump-pill, [data-tip-key="inlay-jump-pill"]'
  ) as HTMLElement | null;
  if (barReadoutOrInlayEl) {
    const text = (barReadoutOrInlayEl.textContent || '').trim();
    const fMatch = text.match(/\d+/);
    const fret = fMatch ? parseInt(fMatch[0], 10) : 0;
    return {
      region: 'R1_FRETBOARD',
      elementCode: '1D',
      element: barReadoutOrInlayEl,
      title: `Bar Position & Inlay Jump · Fret ${fret}`,
      fret
    };
  }

  const fbContainerEl = rawTarget.closest(
    '[aria-label="Pedal Steel Fretboard"], #fretboardScrollContainer, .neck-cabinet-frame'
  ) as HTMLElement | null;
  if (fbContainerEl) {
    return {
      region: 'R1_FRETBOARD',
      elementCode: '1F',
      element: fbContainerEl,
      title: 'Fingerboard Cabinet & Display Options'
    };
  }

  return null;
}

/**
 * Builds the 4-Zone Context Schema for any resolved target across all 10 Regions and 49 Elements.
 */
export function buildContextSchemaForTarget(
  target: ResolvedContextTarget,
  dispatch: (actionId: string, payload?: Partial<StudioContextActionTarget>) => void
): PgContextSchema {
  const basePayload: StudioContextActionTarget = {
    type: target.elementCode,
    region: target.region,
    elementCode: target.elementCode,
    stringIdx: target.stringIdx,
    fret: target.fret,
    noteName: target.noteName,
    midi: target.midi,
    chordName: target.chordName,
    rootNote: target.rootNote,
    chordQuality: target.chordQuality,
    scaleType: target.scaleType,
    mechId: target.mechId,
    neckKey: target.neckKey,
    stepIndex: target.stepIndex,
    barIndex: target.barIndex,
    beatIndex: target.beatIndex,
    moduleId: target.moduleId,
    strings: target.strings,
    mechs: target.mechs,
    grip: target.gripPayload
  };

  const clipboardItems: PgContextMenuItem[] = [
    { divider: true },
    {
      label: '📋 Copy Musical Payload',
      kbd: '⌘C',
      onClick: () => {
        const clip: PgMusicalClipboardPayload = {
          kind: target.gripPayload
            ? 'grip'
            : target.chordName
            ? 'chord'
            : target.scaleType
            ? 'scale'
            : 'note',
          label: target.title,
          rootNote: target.rootNote || target.noteName?.replace(/[^A-G#b♯♭]/g, ''),
          chordQuality: target.chordQuality,
          chordName: target.chordName,
          scaleType: target.scaleType,
          fret: target.fret,
          stringIdx: target.stringIdx,
          strings: target.strings,
          mechs: target.mechs,
          grip: target.gripPayload,
          copiedAt: Date.now()
        };
        setMusicalClipboard(clip);
        dispatch('copy_musical_payload', { ...basePayload, clipboardPayload: clip });
      }
    },
    ...(getMusicalClipboard()
      ? [
          {
            label: `📥 Paste & Adapt (${getMusicalClipboard()!.label.slice(0, 18)})`,
            kbd: '⌘V',
            onClick: () =>
              dispatch('paste_adapt_payload', {
                ...basePayload,
                clipboardPayload: getMusicalClipboard()
              })
          }
        ]
      : [])
  ];

  // Region 1: Fingerboard Cabinet (1A - 1F)
  if (target.region === 'R1_FRETBOARD') {
    if (target.elementCode === '1A') {
      return {
        title: target.title,
        headerActions: [
          { label: '🔊 Pluck', keepOpen: true, onClick: () => dispatch('pluck_cell', basePayload) },
          { label: '🎶 Strum Fret', keepOpen: true, onClick: () => dispatch('audition', basePayload) }
        ],
        segmentedPills: [
          { label: 'Set Bar Here', onClick: () => dispatch('set_bar_fret', basePayload) },
          { label: 'Set Key Root', onClick: () => dispatch('set_root_note', basePayload) }
        ],
        verticalActions: [
          { label: `🎯 Lock Bar @ Fret ${target.fret ?? 0}`, kbd: 'Click', onClick: () => dispatch('set_bar_fret', basePayload) },
          { label: `👑 Set Global Key / Root to ${target.noteName || 'Pitch'}`, onClick: () => dispatch('set_root_note', basePayload) },
          { label: '🔎 Highlight Unisons & Octaves Across Neck', onClick: () => dispatch('highlight_unisons', basePayload) },
          { label: '➕ Toggle Note in Grip Selection', onClick: () => dispatch('toggle_grip_pin', basePayload) },
          ...clipboardItems
        ],
        horizontalActions: [
          { label: '🧪 Send Note to Grip Lab', onClick: () => dispatch('send_to_grip_lab', basePayload) },
          { label: `🔍 Reverse Fret Lookup @ Fret ${target.fret ?? 0}`, onClick: () => dispatch('reverse_lookup_fret', basePayload) },
          { label: '✍️ Stamp Note to Active Tab Beat', onClick: () => dispatch('stamp_to_tab', basePayload) },
          { label: '🎯 Launch Note Radar Drill on This String', onClick: () => dispatch('launch_trainer_drill', { ...basePayload, moduleId: 'note_radar' }) }
        ]
      };
    }

    if (target.elementCode === '1B' || target.elementCode === '1D') {
      return {
        title: target.title,
        headerActions: [
          { label: '🔊 Strum Fret', keepOpen: true, onClick: () => dispatch('audition', basePayload) }
        ],
        segmentedPills: [
          { label: 'Fret 0', onClick: () => dispatch('set_bar_fret', { ...basePayload, fret: 0 }) },
          { label: 'Fret 3♦', onClick: () => dispatch('set_bar_fret', { ...basePayload, fret: 3 }) },
          { label: 'Fret 7♣', onClick: () => dispatch('set_bar_fret', { ...basePayload, fret: 7 }) },
          { label: 'Fret 12♠♠', onClick: () => dispatch('set_bar_fret', { ...basePayload, fret: 12 }) }
        ],
        verticalActions: [
          { label: `🎸 Position Steel Bar @ Fret ${target.fret ?? 0}`, onClick: () => dispatch('set_bar_fret', basePayload) },
          { label: '🔓 Release All Pedals & Knee Levers', kbd: '0', onClick: () => dispatch('release_all_mechs', basePayload) },
          ...clipboardItems
        ],
        horizontalActions: [
          { label: `🔍 Reverse Fret Lookup @ Fret ${target.fret ?? 0}`, onClick: () => dispatch('reverse_lookup_fret', basePayload) },
          { label: `🗺 Open 5-Fret Scale Pocket @ Fret ${target.fret ?? 0}`, onClick: () => dispatch('open_scale_pocket_at_fret', basePayload) },
          { label: '🧪 Send Full Fret Slice to Grip Lab', onClick: () => dispatch('send_to_grip_lab', basePayload) },
          { label: '✍️ Stamp Active Fret Grip to Tab Beat', onClick: () => dispatch('stamp_to_tab', basePayload) }
        ]
      };
    }

    if (target.elementCode === '1C') {
      return {
        title: target.title,
        headerActions: [
          { label: '🔊 Open String', keepOpen: true, onClick: () => dispatch('pluck_cell', { ...basePayload, fret: 0 }) }
        ],
        verticalActions: [
          { label: `🔊 Pluck Open String S${(target.stringIdx ?? 0) + 1}`, onClick: () => dispatch('pluck_cell', { ...basePayload, fret: 0 }) },
          { label: '⚙ Inspect String Pulls in Copedent Editor', onClick: () => dispatch('open_copedent_modal', basePayload) },
          ...clipboardItems
        ],
        horizontalActions: [
          { label: `🎯 Practice String Target on S${(target.stringIdx ?? 0) + 1}`, onClick: () => dispatch('launch_trainer_drill', { ...basePayload, moduleId: 'string_target' }) },
          { label: '🧪 Add Open String to Grip Lab', onClick: () => dispatch('send_to_grip_lab', { ...basePayload, fret: 0 }) }
        ]
      };
    }

    if (target.elementCode === '1E') {
      return {
        title: target.title,
        segmentedPills: [
          { label: 'E9', active: target.neckKey === 'e9', onClick: () => dispatch('switch_neck', { ...basePayload, neckKey: 'e9' }) },
          { label: 'C6', active: target.neckKey === 'c6', onClick: () => dispatch('switch_neck', { ...basePayload, neckKey: 'c6' }) },
          { label: 'U12', active: target.neckKey === 'u12', onClick: () => dispatch('switch_neck', { ...basePayload, neckKey: 'u12' }) },
          { label: 'Lap', active: target.neckKey === 'lap', onClick: () => dispatch('switch_neck', { ...basePayload, neckKey: 'lap' }) }
        ],
        verticalActions: [
          { label: '⚙ Open Copedent / Tuning Editor', onClick: () => dispatch('open_copedent_modal', basePayload) },
          { label: '🔓 Release All Pedals & Levers (Open)', onClick: () => dispatch('release_all_mechs', basePayload) }
        ],
        horizontalActions: [
          { label: '🎯 Launch Copedent Pulls Drill', onClick: () => dispatch('launch_trainer_drill', { ...basePayload, moduleId: 'copedent_pulls' }) }
        ]
      };
    }

    // 1F: Fretboard Background / Empty Margin
    return {
      title: target.title,
      headerActions: [
        { label: '🔊 Strum Bar', keepOpen: true, onClick: () => dispatch('audition', basePayload) }
      ],
      segmentedPills: [
        { label: 'BOTH', onClick: () => dispatch('set_fb_label_mode', { ...basePayload, value: 'both' }) },
        { label: 'NOTES', onClick: () => dispatch('set_fb_label_mode', { ...basePayload, value: 'notes' }) },
        { label: 'ROLES', onClick: () => dispatch('set_fb_label_mode', { ...basePayload, value: 'roles' }) },
        { label: '↕ Slim', onClick: () => dispatch('toggle_slim_neck', basePayload) }
      ],
      verticalActions: [
        { label: '↕ Toggle Slim Neck Height', onClick: () => dispatch('toggle_slim_neck', basePayload) },
        { label: '🔍 Reset Fretboard Zoom (1.0x)', onClick: () => dispatch('reset_fb_zoom', basePayload) },
        { label: '🔓 Release All Pedals & Levers', onClick: () => dispatch('release_all_mechs', basePayload) }
      ],
      horizontalActions: [
        { label: '🧪 Send Active Neck State to Grip Lab', onClick: () => dispatch('send_to_grip_lab', basePayload) },
        { label: '✍️ Stamp Active Neck Grip to Tab Writer', onClick: () => dispatch('stamp_to_tab', basePayload) }
      ]
    };
  }

  // Region 2: Pedal & Knee Lever Bay + Lap Steel Slant Strip (2A - 2D)
  if (target.region === 'R2_PEDAL_BAY') {
    return {
      title: target.title,
      headerActions: [
        { label: '🔊 A/B Compare', keepOpen: true, onClick: () => dispatch('ab_compare_mech', basePayload) },
        { label: '🎶 Strum', keepOpen: true, onClick: () => dispatch('audition', basePayload) }
      ],
      segmentedPills: [
        { label: 'Toggle Pull', onClick: () => dispatch('toggle_mech', basePayload) },
        { label: 'Solo Pull', onClick: () => dispatch('solo_mech', basePayload) },
        { label: 'Open All', onClick: () => dispatch('release_all_mechs', basePayload) }
      ],
      verticalActions: [
        { label: `⚡ Solo ${target.mechId || 'Mechanism'} (Release Others)`, onClick: () => dispatch('solo_mech', basePayload) },
        { label: '🔓 Release All Pedals & Levers (Open Neck)', onClick: () => dispatch('release_all_mechs', basePayload) },
        { label: '⚙ Edit Pulls in Copedent / Tuning Studio', onClick: () => dispatch('open_copedent_modal', basePayload) }
      ],
      horizontalActions: [
        { label: `🔍 Filter Chords Using ${target.mechId || 'This Pull'}`, onClick: () => dispatch('filter_chords_by_mech', basePayload) },
        { label: '🎯 Practice Same-Fret Pivots in Trainer', onClick: () => dispatch('launch_trainer_drill', { ...basePayload, moduleId: 'same_fret_pivots' }) },
        { label: '🎯 Practice Copedent Pulls in Trainer', onClick: () => dispatch('launch_trainer_drill', { ...basePayload, moduleId: 'copedent_pulls' }) }
      ]
    };
  }

  // Region 3: Chord Explorer & Reverse Fret Lookup (3A - 3E)
  if (target.region === 'R3_CHORD_EXPLORER') {
    if (target.elementCode === '3A') {
      return {
        title: target.title,
        headerActions: [
          { label: '🔊 Strum Root', keepOpen: true, onClick: () => dispatch('audition', basePayload) }
        ],
        segmentedPills: [
          { label: 'Maj', onClick: () => dispatch('set_chord_quality', { ...basePayload, chordQuality: 'M' }) },
          { label: 'Min', onClick: () => dispatch('set_chord_quality', { ...basePayload, chordQuality: 'm' }) },
          { label: '7', onClick: () => dispatch('set_chord_quality', { ...basePayload, chordQuality: 'dom7' }) },
          { label: 'Maj7', onClick: () => dispatch('set_chord_quality', { ...basePayload, chordQuality: 'M7' }) }
        ],
        verticalActions: [
          { label: `👑 Set Active Key Center to ${target.rootNote || 'Root'}`, onClick: () => dispatch('set_root_note', basePayload) },
          { label: '♯/♭ Toggle Enharmonic Spelling', onClick: () => dispatch('toggle_enharmonic', basePayload) },
          ...clipboardItems
        ],
        horizontalActions: [
          { label: `🗺 Explore ${target.rootNote || ''} Scales`, onClick: () => dispatch('open_scales_for_root', basePayload) },
          { label: `➕ Append ${target.rootNote || 'Root'} Chord to Progression`, onClick: () => dispatch('add_to_progression', basePayload) },
          { label: `🎸 Set as Implied Bass in Grip Lab`, onClick: () => dispatch('set_implied_bass_in_grip_lab', basePayload) }
        ]
      };
    }

    if (target.elementCode === '3B') {
      return {
        title: target.title,
        headerActions: [
          { label: '🔊 Strum', keepOpen: true, onClick: () => dispatch('audition', basePayload) }
        ],
        verticalActions: [
          { label: `🎹 Select ${target.chordQuality} Quality`, onClick: () => dispatch('set_chord_quality', basePayload) },
          { label: '🔓 Show Open-Neck Voicings Only', onClick: () => dispatch('filter_open_voicings', basePayload) },
          ...clipboardItems
        ],
        horizontalActions: [
          { label: '🗺 Open Matching Parent Scale in Scales', onClick: () => dispatch('open_matching_scale', basePayload) },
          { label: '➕ Append Chord to Progression Lab', onClick: () => dispatch('add_to_progression', basePayload) },
          { label: '🎯 Drill This Quality in Grip Chord ID', onClick: () => dispatch('launch_trainer_drill', { ...basePayload, moduleId: 'grip_chord_id' }) }
        ]
      };
    }

    // 3C, 3D, 3E: Chord Voicing Card, Grip Card Row, Reverse Fret Lookup Card
    return {
      title: target.title,
      headerActions: [
        { label: '🔊 Strum', keepOpen: true, onClick: () => dispatch('audition', basePayload) },
        { label: '🎶 Arpeggio', keepOpen: true, onClick: () => dispatch('arpeggiate_grip', basePayload) }
      ],
      segmentedPills: [
        { label: 'Spotlight Neck', onClick: () => dispatch('spotlight_grip_on_neck', basePayload) },
        { label: '+ Queue', onClick: () => dispatch('queue_grip', basePayload) },
        { label: '+ Prog', onClick: () => dispatch('add_to_progression', basePayload) },
        { label: '+ Tab', onClick: () => dispatch('stamp_to_tab', basePayload) }
      ],
      verticalActions: [
        { label: '🎯 Spotlight Voicing on Fingerboard', onClick: () => dispatch('spotlight_grip_on_neck', basePayload) },
        { label: `🔍 Reverse Fret Lookup @ Fret ${target.fret ?? 0}`, onClick: () => dispatch('reverse_lookup_fret', basePayload) },
        { label: '📋 Save Voicing to Grip Queue', onClick: () => dispatch('queue_grip', basePayload) },
        ...clipboardItems
      ],
      horizontalActions: [
        { label: '🧪 Send Voicing to Grip Lab (Inspect)', onClick: () => dispatch('send_to_grip_lab', basePayload) },
        { label: '➕ Append to Progression Lab (Background)', onClick: () => dispatch('add_to_progression', basePayload) },
        { label: '✍️ Stamp to Active Tab Beat (Background)', onClick: () => dispatch('stamp_to_tab', basePayload) },
        { label: '📄 Stamp to Chart Writer Bar', onClick: () => dispatch('stamp_to_chart', basePayload) },
        { label: '🎯 Practice Right-Hand Picking on Grip', onClick: () => dispatch('practice_in_picking', basePayload) }
      ]
    };
  }

  // Region 4: Scale Explorer (4A - 4F)
  if (target.region === 'R4_SCALE_EXPLORER') {
    return {
      title: target.title,
      headerActions: [
        { label: '🔊 Play Scale', keepOpen: true, onClick: () => dispatch('play_scale_preview', basePayload) },
        { label: '🎶 Strum Fret', keepOpen: true, onClick: () => dispatch('audition', basePayload) }
      ],
      segmentedPills: [
        { label: '5F Pockets', onClick: () => dispatch('set_scale_submode', { ...basePayload, value: 'pockets' }) },
        { label: '2&3-Str Tracks', onClick: () => dispatch('set_scale_submode', { ...basePayload, value: 'tracks' }) },
        { label: '4-Str Harm', onClick: () => dispatch('set_scale_submode', { ...basePayload, value: 'harmonized' }) },
        { label: 'Full Map', onClick: () => dispatch('set_scale_submode', { ...basePayload, value: 'map' }) }
      ],
      verticalActions: [
        ...(typeof target.fret === 'number'
          ? [{ label: `🎸 Lock Bar @ Pocket Fret ${target.fret}`, onClick: () => dispatch('set_bar_fret', basePayload) }]
          : []),
        { label: '🔄 Cycle Scale Run Topology (Vert / Horiz / Diag / Hybrid)', onClick: () => dispatch('cycle_scale_topology', basePayload) },
        ...clipboardItems
      ],
      horizontalActions: [
        { label: '🔍 View Parent Chord Voicings in Chords', onClick: () => dispatch('find_grips_in_chords', basePayload) },
        { label: '🧪 Send Active Step / Pocket to Grip Lab', onClick: () => dispatch('send_to_grip_lab', basePayload) },
        { label: '➕ Send Harmonized Step to Progression Lab', onClick: () => dispatch('add_to_progression', basePayload) },
        { label: '✍️ Stamp Scale Run / Step to Tab Writer', onClick: () => dispatch('stamp_to_tab', basePayload) }
      ]
    };
  }

  // Region 5: Grip Lab (5A - 5E)
  if (target.region === 'R5_GRIP_LAB') {
    return {
      title: target.title,
      headerActions: [
        { label: '🔊 Strum Grip', keepOpen: true, onClick: () => dispatch('audition', basePayload) },
        { label: '🎶 Arpeggio', keepOpen: true, onClick: () => dispatch('arpeggiate_grip', basePayload) }
      ],
      segmentedPills: [
        { label: '+ Queue', onClick: () => dispatch('queue_grip', basePayload) },
        { label: '+ Prog', onClick: () => dispatch('add_to_progression', basePayload) },
        { label: '+ Tab', onClick: () => dispatch('stamp_to_tab', basePayload) },
        { label: '✕ Clear Grip', onClick: () => dispatch('clear_grip_lab', basePayload) }
      ],
      verticalActions: [
        { label: '📋 Add Custom Grip to Grip Queue', onClick: () => dispatch('queue_grip', basePayload) },
        { label: '🎸 Clear Implied Bass Override', onClick: () => dispatch('clear_implied_bass', basePayload) },
        { label: '✕ Clear All Selected Grip Lab Strings', danger: true, onClick: () => dispatch('clear_grip_lab', basePayload) },
        ...clipboardItems
      ],
      horizontalActions: [
        { label: '🔍 Find All Neck Voicings in Chord Explorer', onClick: () => dispatch('find_grips_in_chords', basePayload) },
        { label: '➕ Append Grip to Progression Lab', onClick: () => dispatch('add_to_progression', basePayload) },
        { label: '✍️ Stamp Custom Grip to Tab Writer', onClick: () => dispatch('stamp_to_tab', basePayload) },
        { label: '📄 Stamp Custom Grip to Chart Writer', onClick: () => dispatch('stamp_to_chart', basePayload) },
        { label: '🎯 Drill This Grip in Picking Drills', onClick: () => dispatch('practice_in_picking', basePayload) }
      ]
    };
  }

  // Region 6: Progression Lab (6A - 6E)
  if (target.region === 'R6_PROGRESSION_LAB') {
    return {
      title: target.title,
      headerActions: [
        { label: '🔊 Strum Step', keepOpen: true, onClick: () => dispatch('audition', basePayload) },
        { label: '▶ Play Prog', keepOpen: true, onClick: () => dispatch('play_progression', basePayload) }
      ],
      segmentedPills: [
        { label: 'Fret -1', onClick: () => dispatch('nudge_prog_step_fret', { ...basePayload, value: -1 }) },
        { label: 'Fret +1', onClick: () => dispatch('nudge_prog_step_fret', { ...basePayload, value: 1 }) },
        { label: 'Duplicate', onClick: () => dispatch('duplicate_prog_step', basePayload) },
        { label: 'Delete', onClick: () => dispatch('delete_prog_step', basePayload) }
      ],
      verticalActions: [
        { label: '🎯 Select & Audition Progression Step', onClick: () => dispatch('select_prog_step', basePayload) },
        { label: '➕ Duplicate Step Card', onClick: () => dispatch('duplicate_prog_step', basePayload) },
        { label: '🗑 Remove Step from Progression', danger: true, onClick: () => dispatch('delete_prog_step', basePayload) },
        ...clipboardItems
      ],
      horizontalActions: [
        { label: `🔍 Find All ${target.chordName || 'Chord'} Grips in Chords`, onClick: () => dispatch('find_grips_in_chords', basePayload) },
        { label: '🧪 Send Step Grip to Grip Lab', onClick: () => dispatch('send_to_grip_lab', basePayload) },
        { label: '✍️ Stamp Step Voicing to Tab Writer', onClick: () => dispatch('stamp_to_tab', basePayload) },
        { label: '📄 Stamp Progression Step to Chart Writer', onClick: () => dispatch('stamp_to_chart', basePayload) }
      ]
    };
  }

  // Region 7: Picking Drills (7A - 7D)
  if (target.region === 'R7_PICKING_DRILLS') {
    return {
      title: target.title,
      headerActions: [
        { label: '🔊 Strum Grip', keepOpen: true, onClick: () => dispatch('audition', basePayload) }
      ],
      segmentedPills: [
        { label: '-10 BPM', onClick: () => dispatch('nudge_drill_bpm', { ...basePayload, value: -10 }) },
        { label: '+10 BPM', onClick: () => dispatch('nudge_drill_bpm', { ...basePayload, value: 10 }) },
        { label: '▼ Show Neck', onClick: () => dispatch('toggle_fretboard_collapsed', basePayload) }
      ],
      verticalActions: [
        { label: '🎸 Toggle Neck Reference Cabinet', onClick: () => dispatch('toggle_fretboard_collapsed', basePayload) },
        { label: '🔊 Strum Current Anchor Grip on Neck', onClick: () => dispatch('audition', basePayload) },
        ...clipboardItems
      ],
      horizontalActions: [
        { label: '✍️ Stamp Picking Pattern to Tab Writer', onClick: () => dispatch('stamp_to_tab', basePayload) },
        { label: '🧪 Inspect Anchor Strings in Grip Lab', onClick: () => dispatch('send_to_grip_lab', basePayload) },
        { label: '🔍 Choose New Anchor Voicing in Chords', onClick: () => dispatch('find_grips_in_chords', basePayload) }
      ]
    };
  }

  // Region 8: Trainer (8A - 8D)
  if (target.region === 'R8_TRAINER') {
    return {
      title: target.title,
      headerActions: [
        { label: '🔊 Replay Prompt', keepOpen: true, onClick: () => dispatch('audition', basePayload) }
      ],
      segmentedPills: [
        { label: '↕ Slim Neck', onClick: () => dispatch('toggle_slim_neck', basePayload) },
        { label: 'Show Neck', onClick: () => dispatch('ensure_fretboard_expanded', basePayload) }
      ],
      verticalActions: [
        ...(target.moduleId
          ? [{ label: `🚀 Quick-Launch ${target.title.replace('Trainer Module · ', '')}`, onClick: () => dispatch('launch_trainer_drill', basePayload) }]
          : []),
        { label: '🔊 Audition Active Neck Target', onClick: () => dispatch('audition', basePayload) },
        ...clipboardItems
      ],
      horizontalActions: [
        { label: '🧪 Inspect Active Target in Grip Lab', onClick: () => dispatch('send_to_grip_lab', basePayload) },
        { label: '🔍 Open Target Harmony in Chord Explorer', onClick: () => dispatch('find_grips_in_chords', basePayload) },
        { label: '✍️ Stamp Target Grip to Tab Writer', onClick: () => dispatch('stamp_to_tab', basePayload) }
      ]
    };
  }

  // Region 9: Chart Writer (9A - 9E)
  if (target.region === 'R9_CHART_WRITER') {
    return {
      title: target.title,
      headerActions: [
        { label: '🔊 Strum Bar', keepOpen: true, onClick: () => dispatch('audition', basePayload) }
      ],
      segmentedPills: [
        { label: '⛶ Stand Mode', onClick: () => dispatch('toggle_stand_mode', basePayload) },
        { label: '🖨 Print PDF', onClick: () => dispatch('open_print_modal', basePayload) }
      ],
      verticalActions: [
        { label: '🎯 Stamp Current Neck Grip to This Bar', onClick: () => dispatch('stamp_to_chart', basePayload) },
        { label: '⛶ Toggle Fullscreen Stand Mode (F)', kbd: 'F', onClick: () => dispatch('toggle_stand_mode', basePayload) },
        ...clipboardItems
      ],
      horizontalActions: [
        { label: `🔍 Find ${target.chordName || 'Bar'} Voicings in Chords`, onClick: () => dispatch('find_grips_in_chords', basePayload) },
        { label: '🧪 Send Stamped Bar Grip to Grip Lab', onClick: () => dispatch('send_to_grip_lab', basePayload) },
        { label: '➕ Append Bar Chord to Progression Lab', onClick: () => dispatch('add_to_progression', basePayload) },
        { label: '✍️ Send Stamped Grip to Tab Writer', onClick: () => dispatch('stamp_to_tab', basePayload) }
      ]
    };
  }

  // Region 10: Tab Writer (10A - 10E)
  return {
    title: target.title,
    headerActions: [
      { label: '🔊 Play Beat', keepOpen: true, onClick: () => dispatch('audition', basePayload) }
    ],
    segmentedPills: [
      { label: 'Stamp Neck Grip', onClick: () => dispatch('stamp_to_tab', basePayload) },
      { label: '⛶ Stand Mode', onClick: () => dispatch('toggle_stand_mode', basePayload) },
      { label: '🖨 Print Score', onClick: () => dispatch('open_print_modal', basePayload) }
    ],
    verticalActions: [
      { label: '🎸 Stamp Current Highlighted Neck Grip Here', onClick: () => dispatch('stamp_to_tab', basePayload) },
      { label: '⛶ Toggle Fullscreen Stand Mode (F)', kbd: 'F', onClick: () => dispatch('toggle_stand_mode', basePayload) },
      { label: '🖨 Open Paginated Score Print Preview', onClick: () => dispatch('open_print_modal', basePayload) },
      ...clipboardItems
    ],
    horizontalActions: [
      { label: '🧪 Send Beat Notes to Grip Lab (Analyze)', onClick: () => dispatch('send_to_grip_lab', basePayload) },
      { label: '🔍 Find Matching Voicings in Chords', onClick: () => dispatch('find_grips_in_chords', basePayload) },
      { label: '➕ Append Beat Chord to Progression Lab', onClick: () => dispatch('add_to_progression', basePayload) },
      { label: '📄 Stamp Beat Grip to Chart Writer', onClick: () => dispatch('stamp_to_chart', basePayload) }
    ]
  };
}

/**
 * Canonical Imperative DOM Engine for #pgContextMenu (from Directive Section 3B)
 */
export class PgContextMenuEngine {
  menuEl: HTMLElement | null = null;
  activeTarget: Element | null = null;
  focusIndex: number = -1;
  private activeModeGetter: () => string;
  private onActionDispatcher: (actionId: string, target: StudioContextActionTarget) => void;

  constructor(
    activeModeGetter: () => string = () => 'chords',
    onActionDispatcher: (actionId: string, target: StudioContextActionTarget) => void = () => {}
  ) {
    this.activeModeGetter = activeModeGetter;
    this.onActionDispatcher = onActionDispatcher;
  }

  updateHandlers(
    activeModeGetter: () => string,
    onActionDispatcher: (actionId: string, target: StudioContextActionTarget) => void
  ) {
    this.activeModeGetter = activeModeGetter;
    this.onActionDispatcher = onActionDispatcher;
  }

  mount(existingEl?: HTMLElement | null) {
    if (existingEl) {
      this.menuEl = existingEl;
    } else if (!this.menuEl && typeof document !== 'undefined') {
      let domEl = document.getElementById('pgContextMenu');
      if (!domEl) {
        domEl = document.createElement('div');
        domEl.id = 'pgContextMenu';
        domEl.setAttribute('role', 'menu');
        domEl.setAttribute('aria-hidden', 'true');
        document.body.appendChild(domEl);
      }
      this.menuEl = domEl;
    }
  }

  resolveContextSchema(rawTarget: Element | null): PgContextSchema | null {
    const resolved = resolveStudioContextTarget(rawTarget, this.activeModeGetter());
    if (!resolved) return null;
    return buildContextSchemaForTarget(resolved, (actionId, payload) => {
      this.onActionDispatcher(actionId, payload || {});
    });
  }

  renderAndOpen(schema: PgContextSchema, clientX: number, clientY: number) {
    if (!this.menuEl) this.mount();
    const menuEl = this.menuEl;
    if (!menuEl) return;

    menuEl.innerHTML = '';
    this.focusIndex = -1;

    // Zone 1: Header + Quick Audition Mini-Buttons
    if (schema.title) {
      const hdr = document.createElement('div');
      hdr.className = 'pg-ctx-header';

      const titleSpan = document.createElement('span');
      titleSpan.className = 'pg-ctx-title';
      titleSpan.textContent = schema.title;
      hdr.appendChild(titleSpan);

      if (Array.isArray(schema.headerActions) && schema.headerActions.length > 0) {
        const btnWrap = document.createElement('div');
        btnWrap.className = 'pg-ctx-header-actions';
        schema.headerActions.forEach(ha => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'pg-ctx-mini-btn';
          b.textContent = ha.label;
          b.addEventListener('click', ev => {
            ev.stopPropagation();
            ha.onClick();
            if (!ha.keepOpen) this.close();
          });
          btnWrap.appendChild(b);
        });
        hdr.appendChild(btnWrap);
      }
      menuEl.appendChild(hdr);
    }

    // Zone 2: Inline Segmented Pill Bar
    if (Array.isArray(schema.segmentedPills) && schema.segmentedPills.length > 0) {
      const seg = document.createElement('div');
      seg.className = 'pg-ctx-segmented';
      schema.segmentedPills.forEach(pill => {
        const p = document.createElement('button');
        p.type = 'button';
        p.className = `pg-ctx-seg-pill ${pill.active ? 'is-active' : ''}`;
        p.textContent = pill.label;
        p.addEventListener('click', ev => {
          ev.stopPropagation();
          pill.onClick();
          if (!pill.keepOpen) this.close();
        });
        seg.appendChild(p);
      });
      menuEl.appendChild(seg);
    }

    const appendActionItems = (items: PgContextMenuItem[] | undefined, groupLabel: string, isHorizontal: boolean) => {
      if (!Array.isArray(items) || items.length === 0) return;
      if (groupLabel) {
        const gl = document.createElement('div');
        gl.className = 'pg-ctx-group-label';
        gl.textContent = groupLabel;
        menuEl.appendChild(gl);
      }
      items.forEach(item => {
        if (item.divider) {
          const div = document.createElement('div');
          div.className = 'pg-ctx-divider';
          menuEl.appendChild(div);
          return;
        }
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.setAttribute('role', 'menuitem');
        btn.className = [
          'pg-ctx-item',
          isHorizontal ? 'is-horizontal-route' : 'is-vertical-action',
          item.danger ? 'is-danger' : ''
        ]
          .filter(Boolean)
          .join(' ');

        const labelSpan = document.createElement('span');
        labelSpan.textContent = item.label || '';
        btn.appendChild(labelSpan);

        if (item.kbd) {
          const kbdSpan = document.createElement('span');
          kbdSpan.className = 'pg-ctx-kbd';
          kbdSpan.textContent = item.kbd;
          btn.appendChild(kbdSpan);
        }

        btn.addEventListener('click', ev => {
          ev.stopPropagation();
          if (!item.keepOpen) this.close();
          if (typeof item.onClick === 'function') item.onClick();
        });
        menuEl.appendChild(btn);
      });
    };

    // Zone 3: Vertical Intra-Modal Actions
    appendActionItems(schema.verticalActions, '↕ In This Mode (Vertical)', false);

    // Zone 4: Horizontal Inter-Modal Routing
    if (schema.verticalActions?.length && schema.horizontalActions?.length) {
      const div = document.createElement('div');
      div.className = 'pg-ctx-divider';
      menuEl.appendChild(div);
    }
    appendActionItems(schema.horizontalActions, '↔ Send To Mode (Horizontal)', true);

    menuEl.classList.add('is-open');
    menuEl.setAttribute('aria-hidden', 'false');

    // Viewport-Safe Collision Clamping (12px margin from all edges)
    const rect = menuEl.getBoundingClientRect();
    const pad = 12;
    let left = clientX;
    let top = clientY;
    if (left + rect.width + pad > window.innerWidth) {
      left = Math.max(pad, window.innerWidth - rect.width - pad);
    }
    if (top + rect.height + pad > window.innerHeight) {
      top = Math.max(pad, window.innerHeight - rect.height - pad);
    }
    menuEl.style.left = `${left}px`;
    menuEl.style.top = `${top}px`;
  }

  navigateFocus(delta: number) {
    if (!this.menuEl) return;
    const items = Array.from(this.menuEl.querySelectorAll('.pg-ctx-item')) as HTMLElement[];
    if (!items.length) return;
    this.focusIndex = (this.focusIndex + delta + items.length) % items.length;
    items[this.focusIndex].focus();
  }

  close() {
    if (!this.menuEl) return;
    this.menuEl.classList.remove('is-open');
    this.menuEl.setAttribute('aria-hidden', 'true');
  }
}

export const StudioContextMenu: React.FC<StudioContextMenuProps> = ({
  activeMode = 'chords',
  onAction
}) => {
  const menuRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PgContextMenuEngine | null>(null);
  const activeModeRef = useRef(activeMode);
  const onActionRef = useRef(onAction);

  activeModeRef.current = activeMode;
  onActionRef.current = onAction;

  useEffect(() => {
    const engine = new PgContextMenuEngine(
      () => activeModeRef.current || 'chords',
      (actionId, target) => {
        if (onActionRef.current) {
          onActionRef.current(actionId, target);
        }
      }
    );
    engine.mount(menuRef.current);
    engineRef.current = engine;
    (window as any).pgContextMenuEngine = engine;

    let lastOpenTimestamp = 0;

    const handleContextMenu = (e: MouseEvent) => {
      // Shift + Right-Click preserves native browser DevTools Inspect Element
      if (e.shiftKey) return;
      const schema = engine.resolveContextSchema(e.target as Element | null);
      if (!schema) return;
      e.preventDefault();
      e.stopPropagation();
      lastOpenTimestamp = Date.now();
      engine.renderAndOpen(schema, e.clientX, e.clientY);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches && e.touches.length === 2) {
        const t = e.touches[0];
        const targetEl = document.elementFromPoint(t.clientX, t.clientY);
        const schema = engine.resolveContextSchema(targetEl);
        if (schema) {
          e.preventDefault();
          lastOpenTimestamp = Date.now();
          engine.renderAndOpen(schema, t.clientX, t.clientY);
        }
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button === 2) return;
      if (
        menuRef.current &&
        menuRef.current.classList.contains('is-open') &&
        !menuRef.current.contains(e.target as Node)
      ) {
        engine.close();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!menuRef.current || !menuRef.current.classList.contains('is-open')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        engine.close();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        engine.navigateFocus(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        engine.navigateFocus(-1);
      }
    };

    const handleScrollOrResize = (e: Event) => {
      if (Date.now() - lastOpenTimestamp < 250) return;
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) return;
      engine.close();
    };

    document.addEventListener('contextmenu', handleContextMenu, { capture: true });
    document.addEventListener('touchstart', handleTouchStart, { passive: false });
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScrollOrResize, { capture: true, passive: true });
    window.addEventListener('resize', handleScrollOrResize, { passive: true });

    return () => {
      document.removeEventListener('contextmenu', handleContextMenu, { capture: true } as any);
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScrollOrResize, { capture: true } as any);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, []);

  return (
    <div
      id="pgContextMenu"
      ref={menuRef}
      data-testid="pg-context-menu"
      role="menu"
      aria-hidden="true"
    />
  );
};
