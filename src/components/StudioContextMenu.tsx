import React, { useEffect, useRef, useState } from 'react';
import { GripCandidate } from '../types/pedalSteel';
import { shouldSuppressFretboardTouchContextMenu } from '../utils/fretboardCameraEngine';
import { StudioActionRegistry, useStudioActionRegistry } from '../contexts/StudioContexts';

export type ContextTargetCategory =
  | 'fretboard-cell'
  | 'fretboard-fret-header'
  | 'fretboard-string-header'
  | 'pedal-lever'
  | 'chord-card'
  | 'scale-quick-pill'
  | 'scale-degree-card'
  | 'griplab-lens'
  | 'griplab-card'
  | 'griplab-bass'
  | 'progression-slot'
  | 'picking-drill-card'
  | 'picking-bpm-badge'
  | 'picking-timer-badge'
  | 'picking-pluck-node'
  | 'trainer-module-card'
  | 'trainer-active-prompt'
  | 'chart-bar'
  | 'chart-section-row'
  | 'tab-cell'
  | 'tab-beat'
  | 'tab-measure'
  | 'staff-notehead'
  | 'copedent-cell';

export interface StudioContextTarget {
  category: ContextTargetCategory;
  title: string;
  subtitle?: string;
  stringIdx?: number; // 0-indexed
  stringNum?: number; // 1-indexed
  fret?: number;
  noteName?: string;
  pitchClass?: string;
  midi?: number;
  intervalRole?: string;
  mechId?: string;
  pullFormula?: string;
  chordName?: string;
  chordRoot?: string;
  chordQuality?: string;
  grip?: GripCandidate;
  slotIndex?: number;
  measureIdx?: number;
  barNumber?: number;
  nnsToken?: string;
  stepIndex?: number;
  beatNum?: number;
  sectionIdx?: number;
  sectionLabel?: string;
  barCount?: number;
  scaleType?: string;
  scaleLabel?: string;
  scaleFormula?: string;
  degreeNum?: string;
  degreeRoman?: string;
  moduleId?: string;
  moduleTitle?: string;
  moduleAccuracy?: number;
  drillPatternId?: string;
  drillTitle?: string;
  drillFingering?: string;
  pluckStepNum?: number;
  pluckFinger?: string;
  cellToken?: string;
  cellArt?: string;
  cellMechs?: string[];
  availableMechs?: string[];
  timeSig?: string;
}

export interface StudioContextActionItem {
  id: string;
  icon: string;
  label: string;
  badge?: string;
  shortcut?: string;
  disabled?: boolean;
  danger?: boolean;
  onSelect: () => void;
}

export interface StudioContextPillItem {
  id: string;
  label: string;
  active?: boolean;
  onSelect: () => void;
}

/**
 * Fix #3: Universal Context Menu Label Sanitizer
 * Strips internal DOM ID prefixes (btn-, pedal-, lever-, pill-, tab-, card-, rack-pedal-btn-, etc.)
 * and Unicode Object Replacement Characters (\uFFFD).
 */
export function sanitizeContextLabel(rawStr: unknown): string {
  return String(rawStr ?? '')
    .replace(
      /^(btn|pedal|lever|pill|tab|card|rack[-_]?pedal[-_]?btn|rack[-_]?lever[-_]?btn|rack[-_]?pedal|rack[-_]?lever)[-_]+/i,
      ''
    )
    .replace(/[\uFFFC\uFFFD]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Fix #6: Suppress Smart Tooltip immediately on right-click capture phase
 */
export function hideSmartTooltipImmediately(): void {
  if (typeof window !== 'undefined' && typeof (window as any).hideSmartTooltipImmediately === 'function') {
    try {
      (window as any).hideSmartTooltipImmediately();
    } catch {}
  }
  if (typeof document !== 'undefined') {
    document
      .querySelectorAll('#pgSmartTooltip, .smart-tooltip, [role="tooltip"]')
      .forEach(el => {
        const htmlEl = el as HTMLElement;
        htmlEl.style.opacity = '0';
        htmlEl.style.pointerEvents = 'none';
        htmlEl.style.display = 'none';
      });
  }
}

/**
 * Fix #1: Deterministic Fretboard Cell Pitch & Role Resolver
 * Guarantees noteName and midiPitch are never undefined.
 */
export function resolveFretboardCellPayload(
  cellEl: HTMLElement | null,
  actionRegistry?: StudioActionRegistry
): {
  s: number;
  f: number;
  noteName: string;
  pitchClass: string;
  midiPitch: number;
  intervalRole: string;
} {
  if (!cellEl) {
    return { s: 1, f: 0, noteName: 'F#4', pitchClass: 'F#', midiPitch: 66, intervalRole: '' };
  }

  let rawPayload: any = {};
  const payloadAttr = cellEl.getAttribute('data-pg-context-payload');
  if (payloadAttr) {
    try {
      rawPayload = JSON.parse(payloadAttr);
    } catch {}
  }

  const testId = cellEl.getAttribute('data-testid') || '';
  const m = testId.match(/(?:fretboard-cell|fret-cell)-s(\d+)-f(\d+)/i);

  const s = Number(
    cellEl.dataset.string ??
      cellEl.dataset.s ??
      (rawPayload.stringIdx !== undefined ? Number(rawPayload.stringIdx) + 1 : undefined) ??
      (m ? m[1] : 1)
  );
  const f = Number(
    cellEl.dataset.fret ??
      cellEl.dataset.f ??
      rawPayload.fret ??
      (m ? m[2] : 0)
  );

  const computed = actionRegistry?.computeActiveStringPitchAtFret
    ? actionRegistry.computeActiveStringPitchAtFret(s, f)
    : null;

  const badgeEl = cellEl.querySelector('.note-pill, .cell-note, [data-note]');
  const badgeText = badgeEl?.textContent?.trim() || '';

  const rawNote =
    cellEl.dataset.noteName ||
    rawPayload.noteName ||
    computed?.noteName ||
    badgeText ||
    'C4';
  const cleanNote = sanitizeContextLabel(rawNote) || 'C4';
  const pitchClassMatch = cleanNote.match(/^([A-G][#b♯♭]?)/i);
  const pitchClass = pitchClassMatch
    ? pitchClassMatch[1].replace('♯', '#').replace('♭', 'b')
    : cleanNote.replace(/[0-9-]/g, '') || 'C';

  const midiPitch = Number(
    cellEl.dataset.midi ??
      rawPayload.midi ??
      computed?.midiPitch ??
      computed?.midi ??
      60
  );

  const intervalRole =
    cellEl.dataset.role ||
    rawPayload.intervalRole ||
    computed?.intervalRole ||
    computed?.role ||
    '';

  return {
    s: Number.isFinite(s) && s >= 1 ? s : 1,
    f: Number.isFinite(f) && f >= 0 ? f : 0,
    noteName: cleanNote,
    pitchClass,
    midiPitch: Number.isFinite(midiPitch) ? midiPitch : 60,
    intervalRole: sanitizeContextLabel(intervalRole)
  };
}

/**
 * Fix #2: Clean Nashville Chart Bar & Playable Grip Resolver
 * Never scrapes raw measureEl.textContent (which mangles split badges and U+FFFD).
 */
export function resolveChartMeasurePayload(
  measureEl: HTMLElement | null,
  actionRegistry?: StudioActionRegistry
): {
  barNumber: number;
  measureIdx: number;
  nnsToken: string;
  chordSymbol: string;
  root: string;
  quality: string;
  grip: GripCandidate & { notes: Array<{ s: number; f: number; noteName?: string }>; pullLabel: string };
} {
  let rawPayload: any = {};
  if (measureEl) {
    const payloadAttr = measureEl.getAttribute('data-pg-context-payload');
    if (payloadAttr) {
      try {
        rawPayload = JSON.parse(payloadAttr);
      } catch {}
    }
  }

  const testId = measureEl?.getAttribute('data-testid') || '';
  const m = testId.match(/nns-measure-cell-(\d+)/i);
  const barNumber = Number(
    measureEl?.dataset.barIndex ??
      rawPayload.barNumber ??
      (rawPayload.measureIdx !== undefined ? Number(rawPayload.measureIdx) + 1 : undefined) ??
      (m ? m[1] : 1)
  );
  const measureIdx = Math.max(0, barNumber - 1);

  const liveBarData = actionRegistry?.chartWriter?.getBarPayload
    ? actionRegistry.chartWriter.getBarPayload(barNumber)
    : null;

  const nnsToken = sanitizeContextLabel(
    measureEl?.dataset.nns ||
      liveBarData?.nnsToken ||
      rawPayload.nnsToken ||
      measureEl?.querySelector('.nns-chord-token')?.textContent ||
      '1'
  );

  const chordSymbol = sanitizeContextLabel(
    measureEl?.dataset.chordSymbol ||
      liveBarData?.chordSymbol ||
      rawPayload.chordSymbol ||
      rawPayload.chordName ||
      'C'
  );

  const root = sanitizeContextLabel(
    measureEl?.dataset.chordRoot ||
      liveBarData?.root ||
      rawPayload.root ||
      chordSymbol.match(/^([A-G][#b]?)/)?.[1] ||
      'C'
  );

  const quality = sanitizeContextLabel(
    measureEl?.dataset.chordQuality ||
      liveBarData?.quality ||
      rawPayload.quality ||
      'maj'
  );

  const baseGrip: GripCandidate = liveBarData?.grip || {
    fret: Number(rawPayload.fret ?? 3),
    mechList: [],
    mechLabel: sanitizeContextLabel(rawPayload.pullLabel || 'Open') || 'Open',
    strings: Array.isArray(rawPayload.strings)
      ? rawPayload.strings
      : [0, 0, 0, 'R', '3', '5', 0, 0, 0, 0]
  };

  const stringsArr =
    Array.isArray(baseGrip.strings) && baseGrip.strings.some(Boolean)
      ? baseGrip.strings
      : [0, 0, 0, 'R', '3', '5', 0, 0, 0, 0];

  const fretVal = Number.isFinite(baseGrip.fret) ? baseGrip.fret : 3;
  const pullLabel = sanitizeContextLabel(baseGrip.mechLabel || 'Open') || 'Open';

  const notesList: Array<{ s: number; f: number; noteName?: string }> = [];
  stringsArr.forEach((role, idx) => {
    if (!role) return;
    const strNum = idx + 1;
    const strFret =
      Array.isArray(baseGrip.stringFrets) && typeof baseGrip.stringFrets[idx] === 'number'
        ? (baseGrip.stringFrets[idx] as number)
        : fretVal;
    const cellNote = baseGrip.notesData?.[idx]?.note?.getNameWithOctave?.() || undefined;
    notesList.push({ s: strNum, f: strFret, noteName: cellNote });
  });

  return {
    barNumber,
    measureIdx,
    nnsToken: nnsToken || '1',
    chordSymbol: chordSymbol || 'C',
    root: root || 'C',
    quality: quality || 'maj',
    grip: {
      ...baseGrip,
      fret: fretVal,
      mechLabel: pullLabel,
      strings: stringsArr,
      notes: notesList,
      pullLabel
    }
  };
}

export interface PgMusicalClipboardPayload {
  kind: 'chord' | 'grip' | 'scale' | 'note' | 'bar' | 'tab-cell';
  label: string;
  rootNote?: string;
  chordQuality?: string;
  chordName?: string;
  fret?: number;
  grip?: GripCandidate;
  copiedAt: number;
}

let activeMusicalClipboard: PgMusicalClipboardPayload | null = null;

export function setMusicalClipboard(payload: PgMusicalClipboardPayload | null): void {
  activeMusicalClipboard = payload;
  if (typeof window !== 'undefined') {
    (window as any).pgMusicalClipboard = payload;
  }
}

export function getMusicalClipboard(): PgMusicalClipboardPayload | null {
  if (typeof window !== 'undefined' && (window as any).pgMusicalClipboard) {
    return (window as any).pgMusicalClipboard;
  }
  return activeMusicalClipboard;
}

const ELEMENT_CODE_TO_CATEGORY: Record<string, StudioContextCategory> = {
  '1A': 'fretboard-cell',
  '1B': 'fret-header',
  '2A': 'pedal-lever',
  '3A': 'chord-card',
  '3C': 'chord-card',
  '4A': 'scale-pocket',
  '4B': 'scale-pill',
  '4C': 'scale-degree-card',
  '5A': 'griplab-lens',
  '5B': 'griplab-card',
  '5C': 'griplab-bass',
  '6A': 'progression-step',
  '7A': 'picking-drill-card',
  '7B': 'picking-bpm-badge',
  '7C': 'picking-timer-badge',
  '7D': 'picking-pluck-node',
  '8A': 'trainer-module-card',
  '8B': 'trainer-active-prompt',
  '9A': 'nns-measure',
  '9B': 'chart-section-row',
  '10A': 'tab-cell',
  '10B': 'tab-beat-header',
  '10C': 'tab-measure-header',
  '10D': 'staff-notehead',
  '11': 'copedent-cell'
};

export function buildContextSchemaForTarget(
  rawTarget: Partial<StudioContextTarget> & {
    region?: string;
    elementCode?: string;
    element?: HTMLElement | null;
    isQuestionGraded?: boolean;
  },
  onRunAction: (actionId: string, extra?: any) => void = () => {}
): {
  title: string;
  subtitle?: string;
  category: StudioContextCategory;
  headerAudioButtons: Array<{ id: string; label: string; onClick: () => void }>;
  segmentedPills: StudioContextPillItem[];
  segmentedPills2: StudioContextPillItem[];
  verticalActions: StudioContextActionItem[];
  horizontalActions: StudioContextActionItem[];
} {
  const category: StudioContextCategory =
    rawTarget.category ||
    (rawTarget.elementCode ? ELEMENT_CODE_TO_CATEGORY[rawTarget.elementCode] : undefined) ||
    'chord-card';

  const isTrainerMasked =
    rawTarget.isTrainerMasked !== undefined
      ? rawTarget.isTrainerMasked
      : category === 'trainer-active-prompt' && rawTarget.isQuestionGraded === false;

  const cleanMechId = rawTarget.mechId ? sanitizeContextLabel(rawTarget.mechId) : undefined;
  const rawTitle = sanitizeContextLabel(rawTarget.title || '');
  const title =
    category === 'trainer-active-prompt' && isTrainerMasked
      ? 'ACTIVE QUIZ TARGET · [Hidden Until Answered]'
      : category === 'trainer-active-prompt' && !isTrainerMasked && rawTarget.chordName
        ? `GRADED TARGET · ${sanitizeContextLabel(rawTarget.chordName)}`
        : rawTitle || 'STUDIO OBJECT';

  const f = rawTarget.fret ?? 3;
  const sNum = rawTarget.stringNum ?? (rawTarget.stringIdx ?? 0) + 1;
  const clip = getMusicalClipboard();

  const verticalActions: StudioContextActionItem[] = [
    {
      id: 'primary_vertical_action',
      icon: '🎯',
      label:
        category === 'fretboard-cell'
          ? `Lock Bar @ Fret ${f}`
          : category === 'pedal-lever'
            ? `Toggle ${cleanMechId || 'Pedal'}`
            : `Inspect ${title}`,
      onSelect: () => onRunAction('primary_vertical_action')
    }
  ];

  if (clip && (category === 'chord-card' || category === 'progression-step' || category === 'nns-measure')) {
    verticalActions.push({
      id: 'paste_adapt_musical_clipboard',
      icon: '📋',
      label: `Paste & Adapt (${clip.label})`,
      onSelect: () => onRunAction('paste_adapt_musical_clipboard', clip)
    });
  }

  const horizontalActions: StudioContextActionItem[] =
    category === 'trainer-active-prompt' && isTrainerMasked
      ? [
          {
            id: 'locked_until_answered_grips',
            icon: '🔒',
            label: 'Answer first to inspect in Grip Lab',
            badge: 'Locked',
            disabled: true,
            onSelect: () => {}
          },
          {
            id: 'locked_until_answered_chords',
            icon: '🔒',
            label: 'Answer first to inspect in Chords',
            badge: 'Locked',
            disabled: true,
            onSelect: () => {}
          }
        ]
      : [
          {
            id: 'send_to_grip_lab',
            icon: '🔬',
            label: `Inspect in Grip Lab (S${sNum} @ Fret ${f})`,
            badge: 'Grip Lab',
            onSelect: () => onRunAction('send_grip_to_lab')
          },
          {
            id: 'send_to_chord_explorer',
            icon: '🎸',
            label: `Find Voicings in Chord Explorer`,
            badge: 'Chords',
            onSelect: () => onRunAction('find_grips_in_chords')
          }
        ];

  return {
    title,
    subtitle: rawTarget.subtitle,
    category,
    headerAudioButtons: [
      {
        id: 'audition-primary',
        label: '🔊 Audition',
        onClick: () => onRunAction('audition_primary')
      }
    ],
    segmentedPills: [],
    segmentedPills2: [],
    verticalActions,
    horizontalActions
  };
}

if (typeof window !== 'undefined') {
  (window as any).sanitizeContextLabel = sanitizeContextLabel;
  (window as any).resolveFretboardCellPayload = resolveFretboardCellPayload;
  (window as any).resolveChartMeasurePayload = resolveChartMeasurePayload;
  (window as any).setMusicalClipboard = setMusicalClipboard;
  (window as any).getMusicalClipboard = getMusicalClipboard;
  (window as any).buildContextSchemaForTarget = buildContextSchemaForTarget;
}

interface StudioContextMenuProps {
  activeTab: string;
  highlightedFret: number;
  actuated: Record<string, boolean>;
  keyRoot: string;
  onExecuteAction: (actionId: string, target: StudioContextTarget, extra?: any) => void;
}

export const StudioContextMenu: React.FC<StudioContextMenuProps> = ({
  activeTab,
  highlightedFret,
  actuated,
  keyRoot,
  onExecuteAction
}) => {
  const actionRegistry = useStudioActionRegistry();
  const [menuState, setMenuState] = useState<{
    visible: boolean;
    x: number;
    y: number;
    target: StudioContextTarget | null;
  }>({
    visible: false,
    x: 0,
    y: 0,
    target: null
  });

  const menuRef = useRef<HTMLDivElement | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const touchStartPosRef = useRef<{ x: number; y: number } | null>(null);
  const openedAtRef = useRef<number>(0);

  const closeMenu = () => {
    setMenuState(prev => (prev.visible ? { ...prev, visible: false, target: null } : prev));
  };

  /**
   * Inspect DOM hierarchy from clicked element to identify a Pedalgogue musical object.
   * Covers all 10 Context Menu Categories across all workstation views.
   */
  const resolveContextTarget = (el: HTMLElement | null): StudioContextTarget | null => {
    if (!el || typeof el.closest !== 'function') return null;

    // Ignore clicks inside the context menu itself
    if (el.closest('#pgContextMenu')) return null;

    const trainerState = actionRegistry.current.trainerState ?? null;
    const isTrainerUngradedActive =
      activeTab === 'quiz' &&
      Boolean(trainerState?.sessionActive) &&
      trainerState?.isQuestionGraded !== true;

    // -------------------------------------------------------------------------
    // 10D. Grand Staff SVG Notehead (.staff-notehead, [data-note-id])
    // -------------------------------------------------------------------------
    const staffNoteEl = el.closest('.staff-notehead, [data-note-id]') as HTMLElement | null;
    if (staffNoteEl) {
      const beatIdx = Number(staffNoteEl.dataset.beatIdx ?? 0);
      const stringIdx = Number(staffNoteEl.dataset.stringIdx ?? 3);
      const stringNum = Number(staffNoteEl.dataset.stringNum ?? stringIdx + 1);
      const fretNum = Number(staffNoteEl.dataset.fretNum ?? highlightedFret);
      const pitchName = sanitizeContextLabel(staffNoteEl.dataset.pitchName || 'E4');
      const midi = Number(staffNoteEl.dataset.midi ?? 64);
      return {
        category: 'staff-notehead',
        title: `STAFF NOTE · ${pitchName} (String S${stringNum} · Fret ${fretNum})`,
        stepIndex: beatIdx,
        beatNum: beatIdx + 1,
        stringIdx,
        stringNum,
        fret: fretNum,
        noteName: pitchName,
        midi
      };
    }

    // -------------------------------------------------------------------------
    // 10C. Tab / Staff Measure Barline Header (.tab-measure-header, .barline-col)
    // -------------------------------------------------------------------------
    const tabMeasureEl = el.closest(
      '.tab-measure-header, .barline-col, [data-pg-context-type="tab-measure"]'
    ) as HTMLElement | null;
    if (tabMeasureEl) {
      const measureNum = Number(tabMeasureEl.dataset.measureNum ?? 1);
      const measureIdx = Number(tabMeasureEl.dataset.measureIdx ?? Math.max(0, measureNum - 1));
      const stepIndex = Number(tabMeasureEl.dataset.stepIdx ?? 0);
      const timeSig = sanitizeContextLabel(tabMeasureEl.dataset.timeSig || '4/4');
      return {
        category: 'tab-measure',
        title: `MEASURE #${measureNum} (${timeSig})`,
        measureIdx,
        barNumber: measureNum,
        stepIndex,
        timeSig
      };
    }

    // -------------------------------------------------------------------------
    // 10A. Individual Tab Cell ([data-testid^="tab-cell-s"])
    // -------------------------------------------------------------------------
    const tabCellEl = el.closest('[data-testid^="tab-cell-s"]') as HTMLElement | null;
    if (tabCellEl) {
      const stepIndex = Number(tabCellEl.dataset.stepIdx ?? 0);
      const measureNum = Number(tabCellEl.dataset.measureNum ?? 1);
      const beatNum = Number(tabCellEl.dataset.beatNum ?? stepIndex + 1);
      const stringIdx = Number(tabCellEl.dataset.stringIdx ?? 0);
      const stringNum = Number(tabCellEl.dataset.stringNum ?? stringIdx + 1);
      const cellToken = sanitizeContextLabel(tabCellEl.dataset.cellToken || 'Empty');
      const cellArt = sanitizeContextLabel(tabCellEl.dataset.art || 'pluck');
      const cellMechs = (tabCellEl.dataset.mechs || '').split(',').filter(Boolean);
      const availableMechs = (tabCellEl.dataset.availableMechs || '').split(',').filter(Boolean);
      const fretVal =
        tabCellEl.dataset.fret !== undefined && tabCellEl.dataset.fret !== ''
          ? Number(tabCellEl.dataset.fret)
          : highlightedFret;
      return {
        category: 'tab-cell',
        title: `BAR #${measureNum} · BEAT #${beatNum} · S${stringNum} (${cellToken})`,
        stepIndex,
        barNumber: measureNum,
        measureIdx: Math.max(0, measureNum - 1),
        beatNum,
        stringIdx,
        stringNum,
        fret: fretVal,
        cellToken,
        cellArt,
        cellMechs,
        availableMechs
      };
    }

    // -------------------------------------------------------------------------
    // 10B. Tab Beat Column / Staff Beat Header ([data-testid^="tab-step-col-"], .tab-beat-header)
    // -------------------------------------------------------------------------
    const tabBeatEl = el.closest(
      '[data-testid^="tab-step-col-"], .tab-beat-header, [data-testid^="staff-beat-header-"]'
    ) as HTMLElement | null;
    if (tabBeatEl) {
      const stepIndex = Number(
        tabBeatEl.dataset.stepIdx ??
          tabBeatEl.dataset.beatIdx ??
          tabBeatEl.getAttribute('data-testid')?.match(/(\d+)$/)?.[1] ??
          0
      );
      const measureNum = Number(tabBeatEl.dataset.measureNum ?? 1);
      const beatNum = Number(tabBeatEl.dataset.beatNum ?? stepIndex + 1);
      const chordName = sanitizeContextLabel(tabBeatEl.dataset.chordLabel || '');
      return {
        category: 'tab-beat',
        title: `BAR #${measureNum} · BEAT #${beatNum}${chordName ? ` · ${chordName}` : ''}`,
        stepIndex,
        barNumber: measureNum,
        measureIdx: Math.max(0, measureNum - 1),
        beatNum,
        stringIdx: 3,
        stringNum: 4,
        fret: highlightedFret,
        chordName,
        cellToken: chordName || 'Beat',
        availableMechs: ['P1', 'P2', 'P3', 'LKL', 'LKR', 'RKL', 'RKR']
      };
    }

    // -------------------------------------------------------------------------
    // 8A. Trainer Module Launch Card (.trainer-module-card, .drill-launch-card)
    // -------------------------------------------------------------------------
    const trainerModEl = el.closest(
      '.trainer-module-card, .drill-launch-card, [data-testid^="applied-category-"], [data-testid^="applied-tier-btn-"]'
    ) as HTMLElement | null;
    if (trainerModEl) {
      const moduleId = sanitizeContextLabel(
        trainerModEl.dataset.moduleId ||
          trainerModEl.getAttribute('data-testid')?.replace(/^applied-category-/, '') ||
          'grip-chord-id'
      );
      const moduleTitle = sanitizeContextLabel(
        trainerModEl.dataset.moduleTitle || trainerModEl.textContent || moduleId
      );
      const moduleAccuracy = Number(trainerModEl.dataset.moduleAccuracy ?? 0);
      return {
        category: 'trainer-module-card',
        title: `TRAINER MODULE · ${moduleTitle} (${moduleAccuracy}%)`,
        moduleId,
        moduleTitle,
        moduleAccuracy
      };
    }

    // -------------------------------------------------------------------------
    // 8B. Trainer Active Quiz Prompt Card (#quizPromptCard, [data-testid="active-quiz-card"])
    // -------------------------------------------------------------------------
    const quizCardEl = el.closest(
      '#quizPromptCard, [data-testid="active-quiz-card"], [data-testid="ear-active-gameplay-arena"]'
    ) as HTMLElement | null;
    if (quizCardEl) {
      const q = trainerState?.currentQuestion;
      const graded = Boolean(trainerState?.isQuestionGraded);
      const revealedName = graded
        ? sanitizeContextLabel(q?.answer || q?.chordSymbol || 'C Major')
        : '[Hidden Until Answered]';
      return {
        category: 'trainer-active-prompt',
        title: graded
          ? `GRADED TARGET · ${revealedName}`
          : 'ACTIVE QUIZ TARGET · [Hidden Until Answered]',
        chordName: graded ? revealedName : undefined,
        fret: graded ? (q?.targetFret ?? q?.grip?.fret ?? highlightedFret) : highlightedFret,
        grip: graded ? q?.grip : undefined
      };
    }

    // -------------------------------------------------------------------------
    // 7D. Picking Drills Individual Pluck Node (.drill-pluck-node, [data-drill-pluck-step])
    // -------------------------------------------------------------------------
    const pluckNodeEl = el.closest(
      '.drill-pluck-node, [data-drill-pluck-step]'
    ) as HTMLElement | null;
    if (pluckNodeEl) {
      const stepNum = Number(pluckNodeEl.dataset.drillPluckStep ?? 1);
      const stringNum = Number(pluckNodeEl.dataset.stringNum ?? 5);
      const finger = sanitizeContextLabel(pluckNodeEl.dataset.finger || 'T');
      return {
        category: 'picking-pluck-node',
        title: `PLUCK STEP #${stepNum} · S${stringNum} · Finger: ${finger}`,
        pluckStepNum: stepNum,
        stringNum,
        stringIdx: Math.max(0, stringNum - 1),
        pluckFinger: finger
      };
    }

    // -------------------------------------------------------------------------
    // 7B. Picking Drills BPM / Metronome Control (#drillBpmBadge)
    // -------------------------------------------------------------------------
    const bpmBadgeEl = el.closest('#drillBpmBadge') as HTMLElement | null;
    if (bpmBadgeEl) {
      const bpmVal = Number(bpmBadgeEl.dataset.bpm ?? 92);
      return {
        category: 'picking-bpm-badge',
        title: `METRONOME · ${bpmVal} BPM`,
        subtitle: 'Picking Drills Tempo & Accent Control'
      };
    }

    // -------------------------------------------------------------------------
    // 7C. Picking Drills Timer Pill (#drillTimerBadge)
    // -------------------------------------------------------------------------
    const timerBadgeEl = el.closest('#drillTimerBadge') as HTMLElement | null;
    if (timerBadgeEl) {
      const timerText = sanitizeContextLabel(timerBadgeEl.textContent || '3:00');
      return {
        category: 'picking-timer-badge',
        title: `PRACTICE TIMER · ${timerText}`,
        subtitle: 'Guided Workout Countdown'
      };
    }

    // -------------------------------------------------------------------------
    // 7A. Picking Drills Pattern Card (.picking-drill-card, .drill-gallery-card, #activePickingDrillCard)
    // -------------------------------------------------------------------------
    const drillCardEl = el.closest(
      '.picking-drill-card, .drill-gallery-card, #activePickingDrillCard, [data-pattern-id]'
    ) as HTMLElement | null;
    if (drillCardEl) {
      const patternId = sanitizeContextLabel(drillCardEl.dataset.patternId || '');
      const drillTitle = sanitizeContextLabel(
        drillCardEl.dataset.patternTitle || drillCardEl.querySelector('h3, h4')?.textContent || 'Picking Pattern'
      );
      const drillFingering = sanitizeContextLabel(drillCardEl.dataset.fingering || 'T-I-M');
      const strGroup = sanitizeContextLabel(drillCardEl.dataset.stringGroup || 'S8·S6·S5');
      return {
        category: 'picking-drill-card',
        title: `PICKING DRILL · ${drillTitle} (${drillFingering} · ${strGroup})`,
        drillPatternId: patternId,
        drillTitle,
        drillFingering
      };
    }

    // -------------------------------------------------------------------------
    // 5C. Grip Lab Implied Bass Selector (#impliedBassSelect, .implied-bass-wrapper)
    // -------------------------------------------------------------------------
    const bassEl = el.closest(
      '#impliedBassSelect, .implied-bass-wrapper, [data-testid="grip-lab-implied-bass-toggle"], [data-testid="grip-lab-bass-context-bar"]'
    ) as HTMLElement | null;
    if (bassEl) {
      const bassNote = sanitizeContextLabel(bassEl.dataset.bassNote || keyRoot || 'C');
      const primaryChord = sanitizeContextLabel(bassEl.dataset.primaryChord || `${keyRoot}maj7`);
      return {
        category: 'griplab-bass',
        title: `IMPLIED BASS · ${bassNote} (Rhythm Section Root)`,
        noteName: bassNote,
        chordName: primaryChord
      };
    }

    // -------------------------------------------------------------------------
    // 5B. Grip Lab Candidate Interpretation Card (.griplab-candidate-card, [data-testid^="grip-lab-card-"], [data-testid^="grip-lab-match-card-"])
    // -------------------------------------------------------------------------
    const gripLabCardEl = el.closest(
      '.griplab-candidate-card, .interpretation-card, [data-testid^="grip-lab-card-"], [data-testid^="grip-lab-match-card-"]'
    ) as HTMLElement | null;
    if (gripLabCardEl) {
      let parsedPayload: any = {};
      const payloadAttr = gripLabCardEl.getAttribute('data-pg-context-payload');
      if (payloadAttr) {
        try {
          parsedPayload = JSON.parse(payloadAttr);
        } catch {}
      }
      const chordSymbol = sanitizeContextLabel(
        gripLabCardEl.dataset.chordSymbol || parsedPayload.chordName || 'Cmaj7'
      );
      const chordRoot = sanitizeContextLabel(
        gripLabCardEl.dataset.chordRoot || parsedPayload.chordRoot || chordSymbol.match(/^([A-G][#b]?)/)?.[1] || keyRoot
      );
      const chordQuality = sanitizeContextLabel(
        gripLabCardEl.dataset.chordType || parsedPayload.chordQuality || 'maj7'
      );
      return {
        category: 'griplab-card',
        title: `INTERPRETATION · ${chordSymbol}`,
        subtitle: parsedPayload.grip?.mechLabel
          ? `Fret ${parsedPayload.grip.fret} · ${parsedPayload.grip.mechLabel}`
          : undefined,
        chordName: chordSymbol,
        chordRoot,
        chordQuality,
        fret: parsedPayload.grip?.fret ?? highlightedFret,
        grip: parsedPayload.grip
      };
    }

    // -------------------------------------------------------------------------
    // 5A. Grip Lab Detected Voicing / Lens Banner (#gripLabLensBanner, .griplab-lens-box)
    // -------------------------------------------------------------------------
    const gripLensEl = el.closest(
      '#gripLabLensBanner, .griplab-lens-box, [data-testid="grip-lab-sticky-header"], [data-testid="mobile-grip-lab-summary-chip"]'
    ) as HTMLElement | null;
    if (gripLensEl) {
      const detectedName = sanitizeContextLabel(gripLensEl.dataset.detectedChord || `${keyRoot}maj7`);
      const notesSummary = sanitizeContextLabel(
        gripLensEl.dataset.pickedNotes || `Fret ${highlightedFret}`
      );
      return {
        category: 'griplab-lens',
        title: `ACTIVE GRIP · ${detectedName} (${notesSummary})`,
        chordName: detectedName,
        chordRoot: detectedName.match(/^([A-G][#b]?)/)?.[1] || keyRoot,
        fret: highlightedFret
      };
    }

    // -------------------------------------------------------------------------
    // 4A. Scale Pocket Card ([data-testid^="scale-pocket-card-"])
    // -------------------------------------------------------------------------
    const scalePocketEl = el.closest('[data-testid^="scale-pocket-card-"]') as HTMLElement | null;
    if (scalePocketEl) {
      const fMatch = (scalePocketEl.getAttribute('data-testid') || '').match(/scale-pocket-card-f(\d+)/i);
      const centerFret = fMatch ? parseInt(fMatch[1], 10) : highlightedFret;
      return {
        category: 'scale-quick-pill',
        title: `SCALE POCKET · ${keyRoot} (Center Fret ${centerFret})`,
        subtitle: '5-Fret Stationary Scale Pocket',
        fret: centerFret,
        chordRoot: keyRoot
      };
    }

    // -------------------------------------------------------------------------
    // 4B. Scale Quick-Pill (.scale-quick-pill, [data-scale-type])
    // -------------------------------------------------------------------------
    const scalePillEl = el.closest('.scale-quick-pill, [data-scale-type]') as HTMLElement | null;
    if (scalePillEl) {
      const scaleType = sanitizeContextLabel(scalePillEl.dataset.scaleType || 'ionian');
      const scaleLabel = sanitizeContextLabel(
        scalePillEl.dataset.scaleLabel || scalePillEl.textContent || 'Major'
      );
      const scaleFormula = sanitizeContextLabel(
        scalePillEl.dataset.scaleFormula || '1-2-3-4-5-6-7'
      );
      return {
        category: 'scale-quick-pill',
        title: `SCALE LENS · ${keyRoot} ${scaleLabel} (${scaleFormula})`,
        scaleType,
        scaleLabel,
        scaleFormula,
        chordRoot: keyRoot
      };
    }

    // -------------------------------------------------------------------------
    // 4C. Scale Degree Breakdown Card / Diatonic Chord Ribbon Pill (.scale-degree-card, .diatonic-degree-pill)
    // -------------------------------------------------------------------------
    const scaleDegEl = el.closest(
      '.scale-degree-card, .diatonic-degree-pill, [data-testid^="fb-harm-step-pill-"], [data-testid^="fb-bh-step-pill-"]'
    ) as HTMLElement | null;
    if (scaleDegEl) {
      const degreeNum = sanitizeContextLabel(scaleDegEl.dataset.degreeNum || '1');
      const degreeRoman = sanitizeContextLabel(scaleDegEl.dataset.degreeRoman || degreeNum);
      const chordSymbol = sanitizeContextLabel(
        scaleDegEl.dataset.chordSymbol || scaleDegEl.textContent || keyRoot
      );
      const chordRoot = sanitizeContextLabel(
        scaleDegEl.dataset.chordRoot || chordSymbol.match(/^([A-G][#b]?)/)?.[1] || keyRoot
      );
      const chordQuality = sanitizeContextLabel(scaleDegEl.dataset.chordType || 'maj');
      return {
        category: 'scale-degree-card',
        title: `DEGREE ${degreeRoman} (${degreeNum}) · ${chordSymbol}`,
        degreeNum,
        degreeRoman,
        chordName: chordSymbol,
        chordRoot,
        chordQuality,
        fret: Number(scaleDegEl.dataset.fret ?? highlightedFret)
      };
    }

    // -------------------------------------------------------------------------
    // 9A. Chart Writer Bar Cell ([data-testid^="nns-measure-cell-"])
    // -------------------------------------------------------------------------
    const chartBarEl = el.closest(
      '[data-testid^="nns-measure-cell-"], [data-pg-context-type="chart-bar"]'
    ) as HTMLElement | null;
    if (chartBarEl) {
      const resolved = resolveChartMeasurePayload(chartBarEl, actionRegistry.current);
      return {
        category: 'chart-bar',
        title: `BAR #${resolved.barNumber} · NNS: ${resolved.nnsToken} (${resolved.chordSymbol})`,
        subtitle: `Fret ${resolved.grip.fret} · ${resolved.grip.pullLabel}`,
        barNumber: resolved.barNumber,
        measureIdx: resolved.measureIdx,
        nnsToken: resolved.nnsToken,
        chordName: resolved.chordSymbol,
        chordRoot: resolved.root,
        chordQuality: resolved.quality,
        fret: resolved.grip.fret,
        grip: resolved.grip
      };
    }

    // -------------------------------------------------------------------------
    // 9B. Chart Writer Section Row Header (.chart-section-header, .chart-section-row)
    // -------------------------------------------------------------------------
    const chartSecEl = el.closest(
      '.chart-section-header, .chart-section-row'
    ) as HTMLElement | null;
    if (chartSecEl) {
      const sectionIdx = Number(chartSecEl.dataset.sectionIdx ?? 0);
      const sectionLabel = sanitizeContextLabel(chartSecEl.dataset.sectionLabel || 'Verse');
      const barCount = Number(chartSecEl.dataset.barCount ?? 4);
      return {
        category: 'chart-section-row',
        title: `CHART SECTION · ${sectionLabel} (${barCount} Bars)`,
        sectionIdx,
        sectionLabel,
        barCount
      };
    }

    // -------------------------------------------------------------------------
    // Explicit data-pg-context-type attribute (Chord Card, Progression Slot, Fret Cell, etc.)
    // -------------------------------------------------------------------------
    const explicitEl = el.closest('[data-pg-context-type]') as HTMLElement | null;
    if (explicitEl) {
      const rawCat = explicitEl.getAttribute('data-pg-context-type') || '';
      const rawPayload = explicitEl.getAttribute('data-pg-context-payload');
      let parsed: any = {};
      if (rawPayload) {
        try {
          parsed = JSON.parse(rawPayload);
        } catch {}
      }

      if (rawCat === 'fretboard-cell' || rawCat === 'fret-cell') {
        if (isTrainerUngradedActive) {
          return {
            category: 'trainer-active-prompt',
            title: 'ACTIVE QUIZ TARGET · [Hidden Until Answered]',
            fret: highlightedFret
          };
        }
        const resolvedCell = resolveFretboardCellPayload(explicitEl, actionRegistry.current);
        return {
          category: 'fretboard-cell',
          title: `S${resolvedCell.s} · FRET ${resolvedCell.f} · ${resolvedCell.noteName}${
            resolvedCell.intervalRole ? ` (${resolvedCell.intervalRole})` : ''
          }`,
          stringIdx: resolvedCell.s - 1,
          stringNum: resolvedCell.s,
          fret: resolvedCell.f,
          noteName: resolvedCell.noteName,
          pitchClass: resolvedCell.pitchClass,
          midi: resolvedCell.midiPitch,
          intervalRole: resolvedCell.intervalRole
        };
      }

      if (rawCat === 'grip-card' || rawCat === 'chord-card') {
        const cName = sanitizeContextLabel(
          parsed.chordName ||
            explicitEl.dataset.chordSymbol ||
            explicitEl.querySelector('[data-testid="grip-card-chord-name"]')?.textContent ||
            keyRoot
        );
        const fretVal = Number(parsed.fret ?? parsed.grip?.fret ?? explicitEl.dataset.fret ?? highlightedFret);
        const mechLabel = sanitizeContextLabel(
          parsed.mechLabel || parsed.grip?.mechLabel || explicitEl.dataset.mechLabel || 'Open'
        );
        return {
          category: 'chord-card',
          title: `CHORD VOICING · ${cName} (Fret ${fretVal} · ${mechLabel})`,
          subtitle: parsed.grip?.voicingBadgeLabel || undefined,
          chordName: cName,
          chordRoot: parsed.chordRoot || cName.match(/^([A-G][#b]?)/)?.[1] || keyRoot,
          chordQuality: parsed.chordQuality,
          fret: fretVal,
          grip: parsed.grip
        };
      }

      if (rawCat === 'progression-step' || rawCat === 'progression-slot') {
        const slotIdx = Number(
          parsed.slotIndex ?? parsed.stepIndex ?? explicitEl.dataset.slotIndex ?? 0
        );
        const cName = sanitizeContextLabel(
          parsed.chordName ||
            parsed.label ||
            explicitEl.dataset.chordName ||
            explicitEl.querySelector('[data-slot-chord-name]')?.textContent ||
            keyRoot
        );
        const fretVal = Number(parsed.fret ?? parsed.grip?.fret ?? highlightedFret);
        const mechLabel = sanitizeContextLabel(
          parsed.mechLabel || parsed.grip?.mechLabel || 'Open'
        );
        return {
          category: 'progression-slot',
          title: `SLOT #${slotIdx + 1} · ${cName} (Fret ${fretVal} · ${mechLabel})`,
          slotIndex: slotIdx,
          stepIndex: slotIdx,
          chordName: cName,
          chordRoot:
            parsed.chordRoot ||
            parsed.root ||
            cName.match(/^([A-G][#b]?)/)?.[1] ||
            keyRoot,
          chordQuality: parsed.chordQuality || parsed.type,
          fret: fretVal,
          grip: parsed.grip
        };
      }

      const cat = rawCat as ContextTargetCategory;
      return {
        category: cat,
        title: sanitizeContextLabel(parsed.title || rawCat.toUpperCase()),
        ...parsed
      };
    }

    // -------------------------------------------------------------------------
    // 6A. Progression Slot Fallback ([data-slot-card], [data-testid^="mobile-timeline-pill-"], [data-testid^="prog-pathway-step-"])
    // -------------------------------------------------------------------------
    const progSlotEl = el.closest(
      '[data-slot-card], [data-testid^="mobile-timeline-pill-"], [data-testid^="prog-pathway-step-"]'
    ) as HTMLElement | null;
    if (progSlotEl) {
      const slotIdx = Number(
        progSlotEl.dataset.slotIndex ??
          progSlotEl.getAttribute('data-testid')?.match(/(\d+)$/)?.[1] ??
          0
      );
      const cName = sanitizeContextLabel(
        progSlotEl.dataset.chordName ||
          progSlotEl.querySelector('[data-slot-chord-name]')?.textContent ||
          progSlotEl.textContent ||
          keyRoot
      );
      return {
        category: 'progression-slot',
        title: `SLOT #${slotIdx + 1} · ${cName}`,
        slotIndex: slotIdx,
        stepIndex: slotIdx,
        chordName: cName,
        chordRoot: cName.match(/^([A-G][#b]?)/)?.[1] || keyRoot,
        fret: highlightedFret
      };
    }

    // -------------------------------------------------------------------------
    // 3B / 3C. Target Harmony Command Bar Root Note & Quick Chord Quality Pills
    // -------------------------------------------------------------------------
    const rootBtnEl = el.closest('[data-testid^="root-note-btn-"]') as HTMLElement | null;
    if (rootBtnEl) {
      const rName = sanitizeContextLabel(
        (rootBtnEl.getAttribute('data-testid') || '').replace(/^root-note-btn-/, '') ||
          rootBtnEl.textContent ||
          keyRoot
      );
      return {
        category: 'chord-card',
        title: `KEY / ROOT PITCH · ${rName}`,
        subtitle: 'Target Harmony Command Bar',
        chordName: rName,
        chordRoot: rName,
        fret: highlightedFret
      };
    }

    const qualBtnEl = el.closest('[data-testid^="quick-quality-btn-"]') as HTMLElement | null;
    if (qualBtnEl) {
      const qId = sanitizeContextLabel(
        (qualBtnEl.getAttribute('data-testid') || '').replace(/^quick-quality-btn-/, '')
      );
      const qLabel = sanitizeContextLabel(qualBtnEl.textContent || qId);
      const cName = `${keyRoot}${qLabel === 'Maj' ? '' : qLabel}`;
      return {
        category: 'chord-card',
        title: `CHORD QUALITY · ${cName}`,
        subtitle: sanitizeContextLabel(qualBtnEl.getAttribute('data-formula-tooltip') || ''),
        chordName: cName,
        chordRoot: keyRoot,
        chordQuality: qId,
        fret: highlightedFret
      };
    }

    // -------------------------------------------------------------------------
    // 1A. Fretboard Cell (data-testid="fretboard-cell-sX-fY" or "fret-cell-sX-fY" or td.fret-cell)
    // -------------------------------------------------------------------------
    const cellEl = el.closest(
      '[data-testid^="fretboard-cell-s"], [data-testid^="fret-cell-s"], td.fret-cell'
    ) as HTMLElement | null;
    if (cellEl) {
      if (isTrainerUngradedActive) {
        return {
          category: 'trainer-active-prompt',
          title: 'ACTIVE QUIZ TARGET · [Hidden Until Answered]',
          fret: highlightedFret
        };
      }
      const resolvedCell = resolveFretboardCellPayload(cellEl, actionRegistry.current);
      return {
        category: 'fretboard-cell',
        title: `S${resolvedCell.s} · FRET ${resolvedCell.f} · ${resolvedCell.noteName}${
          resolvedCell.intervalRole ? ` (${resolvedCell.intervalRole})` : ''
        }`,
        stringIdx: resolvedCell.s - 1,
        stringNum: resolvedCell.s,
        fret: resolvedCell.f,
        noteName: resolvedCell.noteName,
        pitchClass: resolvedCell.pitchClass,
        midi: resolvedCell.midiPitch,
        intervalRole: resolvedCell.intervalRole
      };
    }

    // -------------------------------------------------------------------------
    // 1B. Fretboard Fret Number Header
    // -------------------------------------------------------------------------
    const fretHeaderEl = el.closest(
      '[data-testid^="fret-header-"], [data-testid^="vertical-fret-header-"]'
    ) as HTMLElement | null;
    if (fretHeaderEl) {
      const fMatch = (fretHeaderEl.getAttribute('data-testid') || '').match(/fret-header-f?(\d+)/i);
      if (fMatch) {
        const f = parseInt(fMatch[1], 10);
        return {
          category: 'fretboard-fret-header',
          title: `FRET ${f} · BAR POSITION`,
          subtitle: f === highlightedFret ? 'Current Active Bar Position' : `Jump Bar from Fret ${highlightedFret}`,
          fret: f
        };
      }
    }

    // -------------------------------------------------------------------------
    // 1C. Fretboard String Header ([data-testid^="fret-string-header-s"], tr[data-testid^="fretboard-row-s"] > th)
    // -------------------------------------------------------------------------
    const strHeaderEl = el.closest(
      '[data-testid^="fret-string-header-s"], tr[data-testid^="fretboard-row-s"] > th'
    ) as HTMLElement | null;
    if (strHeaderEl) {
      const tid =
        strHeaderEl.getAttribute('data-testid') ||
        strHeaderEl.closest('tr')?.getAttribute('data-testid') ||
        '';
      const sMatch = tid.match(/s(\d+)$/i);
      const sNum = sMatch ? parseInt(sMatch[1], 10) : 1;
      const cellAtActiveFret =
        typeof document !== 'undefined'
          ? (document.querySelector(
              `[data-testid="fretboard-cell-s${sNum}-f${highlightedFret}"], [data-testid="fret-cell-s${sNum}-f${highlightedFret}"]`
            ) as HTMLElement | null)
          : null;
      const resolvedCell = resolveFretboardCellPayload(cellAtActiveFret, actionRegistry.current);
      return {
        category: 'fretboard-string-header',
        title: `STRING S${sNum} · ${resolvedCell.noteName}`,
        subtitle: `Active Bar @ Fret ${highlightedFret}`,
        stringIdx: sNum - 1,
        stringNum: sNum,
        fret: highlightedFret,
        noteName: resolvedCell.noteName,
        pitchClass: resolvedCell.pitchClass,
        midi: resolvedCell.midiPitch
      };
    }

    // -------------------------------------------------------------------------
    // 2A. Pedal & Knee Lever Pill (Fix #3: Clean Sanitized Label + Pull Formula)
    // -------------------------------------------------------------------------
    const mechEl = el.closest(
      '[data-mech-id], [data-pedal-id], [data-lever-id], [data-testid^="rack-pedal-btn-"], [data-testid^="rack-lever-btn-"], [data-testid^="sticky-mini-mech-"], [data-testid^="on-neck-mech-"], [data-testid^="copedent-mech-pill-"]'
    ) as HTMLElement | null;
    if (mechEl) {
      const rawId =
        mechEl.dataset.mechId ||
        mechEl.dataset.pedalId ||
        mechEl.dataset.leverId ||
        mechEl.getAttribute('data-testid') ||
        mechEl.id ||
        mechEl.textContent ||
        'P1';
      const cleanId = sanitizeContextLabel(rawId).split(' ')[0] || 'P1';
      const pullSummary = sanitizeContextLabel(mechEl.dataset.pullSummary || '');
      const isKnee = /^(LKL|LKR|VL|RKL|RKR|LKV|RKV)/i.test(cleanId);
      const isOn = Boolean(actuated[cleanId]);
      return {
        category: 'pedal-lever',
        title: `${isKnee ? 'KNEE LEVER' : 'FLOOR PEDAL'} · ${cleanId}${
          pullSummary ? ` · ${pullSummary}` : ''
        }`,
        subtitle: isOn ? 'Currently Engaged (ON)' : 'Currently Released (OFF)',
        mechId: cleanId,
        pullFormula: pullSummary
      };
    }

    // -------------------------------------------------------------------------
    // 11. Copedent Matrix Cell
    // -------------------------------------------------------------------------
    const copedentInputEl = el.closest('[data-testid^="copedent-cell-"]') as HTMLElement | null;
    if (copedentInputEl) {
      const tid = copedentInputEl.getAttribute('data-testid') || '';
      const m = tid.match(/copedent-cell-([^-]+)-s(\d+)/);
      if (m) {
        const mechId = sanitizeContextLabel(m[1]);
        const sNum = parseInt(m[2], 10);
        return {
          category: 'copedent-cell',
          title: `COPEDENT PULL · ${mechId} on String S${sNum}`,
          mechId,
          stringIdx: sNum - 1,
          stringNum: sNum
        };
      }
    }

    // -------------------------------------------------------------------------
    // Fallback for VerticalGripSlice (.vertical-steel-slice)
    // -------------------------------------------------------------------------
    const sliceEl = el.closest('.vertical-steel-slice') as HTMLElement | null;
    if (sliceEl) {
      return {
        category: activeTab === 'gripanalyzer' ? 'griplab-card' : 'chord-card',
        title: `STEEL VOICING SLICE · FRET ${highlightedFret}`,
        chordName: `${keyRoot}`,
        chordRoot: keyRoot,
        fret: highlightedFret
      };
    }

    // -------------------------------------------------------------------------
    // Fallback for Fretboard Cabinet background/chrome or Workspace Containers
    // -------------------------------------------------------------------------
    const fbCabinetEl = el.closest(
      '#fretboard-sticky-cabinet, #fretboardTable, #verticalFretboardTable'
    ) as HTMLElement | null;
    if (fbCabinetEl) {
      return {
        category: 'fretboard-fret-header',
        title: `FRET ${highlightedFret} · BAR POSITION`,
        subtitle: 'Current Active Bar Position',
        fret: highlightedFret
      };
    }

    const chartTransportEl = el.closest(
      '.nns-action-bar, .chart-transport-bar, #chartCanvas'
    ) as HTMLElement | null;
    if (chartTransportEl) {
      return {
        category: 'chart-bar',
        title: `BAR #1 · NNS: 1 (${keyRoot})`,
        subtitle: `Fret ${highlightedFret} · Open`,
        barNumber: 1,
        measureIdx: 0,
        nnsToken: '1',
        chordName: keyRoot,
        chordRoot: keyRoot,
        chordQuality: 'maj',
        fret: highlightedFret
      };
    }

    const tabCanvasEl = el.closest(
      '#tabScoreCanvas, #unifiedScoreScrollContainer, [data-testid="tab-sticky-transport-bar"]'
    ) as HTMLElement | null;
    if (tabCanvasEl) {
      return {
        category: 'tab-beat',
        title: `BAR #1 · BEAT #1 · ${keyRoot}`,
        stepIndex: 0,
        barNumber: 1,
        measureIdx: 0,
        beatNum: 1,
        stringIdx: 3,
        stringNum: 4,
        fret: highlightedFret,
        chordName: keyRoot,
        cellToken: keyRoot,
        availableMechs: ['P1', 'P2', 'P3', 'LKL', 'LKR', 'RKL', 'RKR']
      };
    }

    const workspaceEl = el.closest(
      '#appWorkspace, #voicingGrid, #progressionStrip, #pedalLeverBay'
    ) as HTMLElement | null;
    if (workspaceEl) {
      return {
        category: 'fretboard-fret-header',
        title: `STUDIO WORKSPACE · FRET ${highlightedFret}`,
        subtitle: `Active Key: ${keyRoot}`,
        fret: highlightedFret
      };
    }

    return null;
  };

  const lastTouchActivityAtRef = useRef<number>(0);

  useEffect(() => {
    const getNormalizedElement = (rawTarget: EventTarget | null): HTMLElement | null => {
      if (!rawTarget) return null;
      if (rawTarget instanceof Element) return rawTarget as HTMLElement;
      if (rawTarget instanceof Node && rawTarget.parentElement) return rawTarget.parentElement;
      return null;
    };

    const openContextMenuForElement = (targetEl: HTMLElement | null, clientX: number, clientY: number) => {
      hideSmartTooltipImmediately();
      const resolved = resolveContextTarget(targetEl);
      if (!resolved) return false;

      const menuW = 330;
      const menuH = 440;
      const clampedX = Math.max(8, Math.min(clientX, window.innerWidth - menuW - 8));
      const clampedY = Math.max(8, Math.min(clientY, window.innerHeight - menuH - 8));

      openedAtRef.current = Date.now();
      setMenuState({
        visible: true,
        x: clampedX,
        y: clampedY,
        target: resolved
      });
      return true;
    };

    const handleContextMenuCapture = (e: MouseEvent) => {
      // Immediately hide any smart tooltip on right-click capture phase
      hideSmartTooltipImmediately();
      const targetEl = getNormalizedElement(e.target);
      const fbContainerEl = targetEl?.closest('#fretboardScrollContainer') as HTMLElement | null;
      const isInsideFretboardViewport = Boolean(fbContainerEl);
      const timeSinceLastTouchMs = Date.now() - lastTouchActivityAtRef.current;
      const isTouchOrigin =
        (e as any).pointerType === 'touch' ||
        Boolean((e as any).sourceCapabilities?.firesTouchEvents) ||
        timeSinceLastTouchMs < 650;
      const isTouchInspectModeActive = Boolean(
        fbContainerEl?.getAttribute('data-touch-inspect') === 'true'
      );

      if (
        shouldSuppressFretboardTouchContextMenu({
          isInsideFretboardViewport,
          isTouchOrigin,
          timeSinceLastTouchMs,
          isTouchInspectModeActive,
          isProgrammaticOpen: false
        })
      ) {
        // Suppress native touch callout / contextmenu during fretboard zoom/pan manipulation
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      const resolved = resolveContextTarget(targetEl);
      if (!resolved) return;

      e.preventDefault();
      e.stopPropagation();

      openContextMenuForElement(targetEl, e.clientX, e.clientY);
    };

    const handleProgrammaticOpen = (ev: Event) => {
      const customEv = ev as CustomEvent<{
        targetEl?: HTMLElement | null;
        clientX?: number;
        clientY?: number;
      }>;
      const detail = customEv.detail || {};
      const targetEl = detail.targetEl || null;
      if (!targetEl) return;
      const rect = targetEl.getBoundingClientRect();
      const cx = typeof detail.clientX === 'number' ? detail.clientX : rect.left + rect.width / 2;
      const cy = typeof detail.clientY === 'number' ? detail.clientY : rect.top + rect.height / 2;
      if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try {
          navigator.vibrate(12);
        } catch {}
      }
      openContextMenuForElement(targetEl, cx, cy);
    };

    const handleTouchStart = (e: TouchEvent) => {
      lastTouchActivityAtRef.current = Date.now();
      if (e.touches.length !== 1) {
        // Multi-touch (e.g. 2-finger pinch zoom): immediately cancel any pending long-press timer
        if (longPressTimerRef.current) {
          window.clearTimeout(longPressTimerRef.current);
          longPressTimerRef.current = null;
        }
        touchStartPosRef.current = null;
        return;
      }

      const touch = e.touches[0];
      const targetEl = getNormalizedElement(e.target);
      const fbContainerEl = targetEl?.closest('#fretboardScrollContainer') as HTMLElement | null;
      if (fbContainerEl && fbContainerEl.getAttribute('data-touch-inspect') !== 'true') {
        // Do not arm a hold timer inside the interactive fingerboard viewport during normal touch pan/zoom;
        // touch users have the non-interfering [⋯] HUD Action pill and [🎯] Inspect toggle.
        if (longPressTimerRef.current) {
          window.clearTimeout(longPressTimerRef.current);
          longPressTimerRef.current = null;
        }
        return;
      }

      const resolved = resolveContextTarget(targetEl);
      if (!resolved) return;

      touchStartPosRef.current = { x: touch.clientX, y: touch.clientY };
      if (longPressTimerRef.current) window.clearTimeout(longPressTimerRef.current);

      longPressTimerRef.current = window.setTimeout(() => {
        hideSmartTooltipImmediately();
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          try {
            navigator.vibrate(12);
          } catch {}
        }
        openContextMenuForElement(targetEl, touch.clientX, touch.clientY);
      }, 420);
    };

    const handleTouchMove = (e: TouchEvent) => {
      lastTouchActivityAtRef.current = Date.now();
      if (e.touches.length !== 1) {
        if (longPressTimerRef.current) {
          window.clearTimeout(longPressTimerRef.current);
          longPressTimerRef.current = null;
        }
        return;
      }
      if (!touchStartPosRef.current) return;
      const dx = Math.abs(e.touches[0].clientX - touchStartPosRef.current.x);
      const dy = Math.abs(e.touches[0].clientY - touchStartPosRef.current.y);
      if (dx > 8 || dy > 8) {
        if (longPressTimerRef.current) {
          window.clearTimeout(longPressTimerRef.current);
          longPressTimerRef.current = null;
        }
      }
    };

    const handleTouchEnd = () => {
      lastTouchActivityAtRef.current = Date.now();
      if (longPressTimerRef.current) {
        window.clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu();
    };

    const handlePointerDownOutside = (e: MouseEvent) => {
      // Ignore secondary/right-click mousedown so it never races with contextmenu
      if (e.button === 2 || (e.button === 0 && e.ctrlKey)) return;
      if (!menuRef.current) return;
      if (!menuRef.current.contains(e.target as Node)) {
        closeMenu();
      }
    };

    const handleScroll = (e: Event) => {
      if (Date.now() - openedAtRef.current < 180) return;
      if (menuRef.current && e.target instanceof Node && menuRef.current.contains(e.target)) return;
      closeMenu();
    };

    window.addEventListener('contextmenu', handleContextMenuCapture, true);
    window.addEventListener('pg:open-context-menu', handleProgrammaticOpen);
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd);
    window.addEventListener('touchcancel', handleTouchEnd);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handlePointerDownOutside);
    window.addEventListener('scroll', handleScroll, true);

    return () => {
      window.removeEventListener('contextmenu', handleContextMenuCapture, true);
      window.removeEventListener('pg:open-context-menu', handleProgrammaticOpen);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handlePointerDownOutside);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [actionRegistry, activeTab, highlightedFret, actuated, keyRoot]);

  if (!menuState.visible || !menuState.target) return null;

  const t = menuState.target;
  const run = (actionId: string, extra?: any) => {
    onExecuteAction(actionId, t, extra);
    closeMenu();
  };

  let headerAudioButtons: Array<{ id: string; label: string; onClick: () => void }> = [];
  let segmentedPills: StudioContextPillItem[] = [];
  let segmentedPills2: StudioContextPillItem[] = [];
  let verticalActions: StudioContextActionItem[] = [];
  let horizontalActions: StudioContextActionItem[] = [];

  switch (t.category) {
    case 'fretboard-cell': {
      const f = t.fret ?? highlightedFret;
      const sNum = t.stringNum ?? (t.stringIdx ?? 0) + 1;
      const pitchClass = t.pitchClass || (t.noteName || 'C').replace(/[0-9]/g, '');
      headerAudioButtons = [
        {
          id: 'audition-pluck-cell',
          label: '🔊 Pluck',
          onClick: () => run('pluck_cell')
        }
      ];
      verticalActions = [
        {
          id: 'snap_bar_to_fret',
          icon: '🎯',
          label: `Move Bar Here (Fret ${f})`,
          shortcut: 'Click',
          onSelect: () => run('snap_bar_to_fret')
        },
        {
          id: 'toggle_cell_in_grip',
          icon: '🔒',
          label: `Toggle S${sNum} in Active Grip`,
          onSelect: () => run('toggle_cell_in_grip')
        },
        {
          id: 'set_note_as_key_root',
          icon: '🎸',
          label: `Set ${pitchClass} (${t.noteName}) as Tonic / Key Root`,
          onSelect: () => run('set_note_as_key_root', { pitchClass })
        },
        {
          id: 'set_note_as_implied_bass',
          icon: '🔊',
          label: `Set ${t.noteName} (S${sNum}F${f}) as Implied Bass`,
          onSelect: () => run('set_note_as_implied_bass', { pitchClass })
        }
      ];
      horizontalActions = [
        {
          id: 'find_chords_with_note',
          icon: '🔍',
          label: `Find Chords Containing ${pitchClass} at Fret ${f}`,
          badge: 'Chords',
          onSelect: () => run('find_chords_with_note', { pitchClass, fret: f })
        },
        {
          id: 'highlight_scale_from_note',
          icon: '🎼',
          label: `Highlight ${pitchClass} Major Scale Across Neck`,
          badge: 'Scales',
          onSelect: () => run('highlight_scale_from_note', { pitchClass })
        },
        {
          id: 'send_neck_to_grip_lab',
          icon: '🧪',
          label: 'Open Current Neck Grip in Grip Lab',
          badge: 'Grip Lab',
          onSelect: () => run('send_neck_to_grip_lab')
        },
        {
          id: 'stamp_neck_to_progression',
          icon: '➕',
          label: 'Stamp Current Neck Grip to Progression Lab',
          badge: 'Prog Lab',
          onSelect: () => run('stamp_neck_to_progression')
        },
        {
          id: 'stamp_cell_to_tab_beat',
          icon: '✍️',
          label: `Stamp S${sNum}:F${f} to Active Tab Beat`,
          badge: 'Tab Writer',
          onSelect: () => run('stamp_cell_to_tab_beat')
        }
      ];
      break;
    }

    case 'fretboard-string-header': {
      const f = t.fret ?? highlightedFret;
      const sNum = t.stringNum ?? (t.stringIdx ?? 0) + 1;
      headerAudioButtons = [
        {
          id: 'audition-pluck-string',
          label: '🔊 Pluck String',
          onClick: () => run('pluck_cell')
        }
      ];
      verticalActions = [
        {
          id: 'toggle_string_mute',
          icon: '🔇',
          label: `Toggle Mute / Unmute String S${sNum}`,
          shortcut: 'Click',
          onSelect: () => run('toggle_string_mute')
        },
        {
          id: 'unmute_all_strings',
          icon: '🔊',
          label: 'Unmute All Strings on Neck',
          onSelect: () => run('unmute_all_strings')
        },
        {
          id: 'open_copedent_modal',
          icon: '🔧',
          label: `Edit String S${sNum} Tuning & Pulls in Copedent...`,
          onSelect: () => run('open_copedent_modal')
        }
      ];
      horizontalActions = [
        {
          id: 'stamp_cell_to_tab_beat',
          icon: '✍️',
          label: `Stamp S${sNum}:F${f} to Active Tab Beat`,
          badge: 'Tab Writer',
          onSelect: () => run('stamp_cell_to_tab_beat')
        },
        {
          id: 'send_neck_to_grip_lab',
          icon: '🧪',
          label: 'Open Current Neck Grip in Grip Lab',
          badge: 'Grip Lab',
          onSelect: () => run('send_neck_to_grip_lab')
        }
      ];
      break;
    }

    case 'fretboard-fret-header': {
      const f = t.fret ?? highlightedFret;
      headerAudioButtons = [
        {
          id: 'audition-strum-fret',
          label: '🔊 Strum Fret',
          onClick: () => run('strum_fret')
        }
      ];
      verticalActions = [
        {
          id: 'snap_bar_to_fret',
          icon: '🎯',
          label: `Move Bar to Fret ${f}`,
          onSelect: () => run('snap_bar_to_fret')
        },
        {
          id: 'release_all_pedals_at_fret',
          icon: '🔓',
          label: `Snap Bar to Fret ${f} (Open / Pedals Up)`,
          onSelect: () => run('release_all_pedals_at_fret')
        }
      ];
      horizontalActions = [
        {
          id: 'send_neck_to_grip_lab',
          icon: '🧪',
          label: `Analyze Fret ${f} Voicing in Grip Lab`,
          badge: 'Grip Lab',
          onSelect: () => run('send_neck_to_grip_lab')
        },
        {
          id: 'stamp_neck_to_progression',
          icon: '➕',
          label: `Add Fret ${f} Grip to Progression Lab`,
          badge: 'Prog Lab',
          onSelect: () => run('stamp_neck_to_progression')
        },
        {
          id: 'stamp_fret_grip_to_tab',
          icon: '✍️',
          label: `Stamp Fret ${f} Grip to Tab Writer`,
          badge: 'Tab Writer',
          onSelect: () => run('stamp_fret_grip_to_tab')
        }
      ];
      break;
    }

    case 'pedal-lever': {
      const mId = sanitizeContextLabel(t.mechId || 'P1');
      verticalActions = [
        {
          id: 'toggle_mech',
          icon: '⚡',
          label: `Toggle ${mId} Engagement`,
          onSelect: () => run('toggle_mech')
        },
        {
          id: 'solo_mech',
          icon: '🎯',
          label: `Solo ${mId} (Release Other Pedals/Levers)`,
          onSelect: () => run('solo_mech')
        },
        {
          id: 'release_all_mechs',
          icon: '🔓',
          label: 'Release All Pedals & Levers (Open Neck)',
          onSelect: () => run('release_all_mechs')
        },
        {
          id: 'open_copedent_for_mech',
          icon: '🔧',
          label: `Edit ${mId} Pulls in Copedent Designer...`,
          onSelect: () => run('open_copedent_for_mech')
        }
      ];
      horizontalActions = [
        {
          id: 'filter_chords_by_mech',
          icon: '🔍',
          label: `Filter Chords Using ${mId}`,
          badge: 'Chords',
          onSelect: () => run('filter_chords_by_mech')
        },
        {
          id: 'send_mech_voicing_to_grip_lab',
          icon: '🧪',
          label: `Inspect Current ${mId} Voicing in Grip Lab`,
          badge: 'Grip Lab',
          onSelect: () => run('send_mech_voicing_to_grip_lab')
        },
        {
          id: 'launch_trainer_for_mech',
          icon: '🏋️',
          label: `Launch "${mId} Mastery" Quiz in Trainer`,
          badge: 'Trainer',
          onSelect: () => run('launch_trainer_for_mech')
        }
      ];
      break;
    }

    case 'scale-quick-pill': {
      const sLabel = t.scaleLabel || 'Major';
      headerAudioButtons = [
        {
          id: 'play-scale-run',
          label: '▶ Play Scale',
          onClick: () => run('play_scale_run')
        }
      ];
      segmentedPills = ['Full Neck', '3-Fret Pocket', 'Pedals Only'].map(mode => ({
        id: `scale-box-${mode}`,
        label: mode,
        onSelect: () => run('set_scale_pocket_mode', { mode })
      }));
      verticalActions = [
        {
          id: 'lock_scale_overlay',
          icon: '🎯',
          label: `Lock ${keyRoot} ${sLabel} Overlay on Main Fingerboard`,
          onSelect: () => run('lock_scale_overlay')
        },
        {
          id: 'switch_relative_scale',
          icon: '🔀',
          label: 'Switch to Relative Major / Minor Equivalent',
          onSelect: () => run('switch_relative_scale')
        },
        {
          id: 'compare_parallel_mode',
          icon: '🎹',
          label: `Compare Parallel Mode (${keyRoot} Major ↔ ${keyRoot} Minor)`,
          onSelect: () => run('compare_parallel_mode')
        }
      ];
      horizontalActions = [
        {
          id: 'view_diatonic_chords_for_scale',
          icon: '🎸',
          label: `View Diatonic Chords for ${keyRoot} ${sLabel}`,
          badge: 'Chords',
          onSelect: () => run('view_diatonic_chords_for_scale')
        },
        {
          id: 'send_scale_run_to_tab',
          icon: '🎼',
          label: `Send ${keyRoot} ${sLabel} Scale Run to Tab Writer`,
          badge: 'Tab Writer',
          onSelect: () => run('send_scale_run_to_tab')
        }
      ];
      break;
    }

    case 'scale-degree-card': {
      const cName = t.chordName || keyRoot;
      const degNum = t.degreeNum || '1';
      const roman = t.degreeRoman || degNum;
      headerAudioButtons = [
        {
          id: 'strum-degree-chord',
          label: '🔊 Strum',
          onClick: () => run('strum_degree_chord')
        }
      ];
      verticalActions = [
        {
          id: 'highlight_degree_chord_tones',
          icon: '🎯',
          label: `Highlight ${cName} Chord Tones Across Scale`,
          onSelect: () => run('highlight_degree_chord_tones')
        },
        {
          id: 'find_closest_degree_grip',
          icon: '🎸',
          label: `Find Closest ${cName} Grip to Bar (Fret ${highlightedFret})`,
          onSelect: () => run('find_closest_degree_grip')
        },
        {
          id: 'preview_pedal_pivot_to_degree',
          icon: '🔄',
          label: `Preview Pedal Pivot from I → ${roman}`,
          onSelect: () => run('preview_pedal_pivot_to_degree')
        }
      ];
      horizontalActions = [
        {
          id: 'find_grips_in_chords',
          icon: '🔍',
          label: `Open All ${cName} Voicings in Chord Explorer`,
          badge: 'Chords',
          onSelect: () => run('find_grips_in_chords')
        },
        {
          id: 'open_grip_in_grip_lab',
          icon: '🧪',
          label: `Analyze ${cName} in Grip Lab`,
          badge: 'Grip Lab',
          onSelect: () => run('open_grip_in_grip_lab')
        },
        {
          id: 'add_to_progression',
          icon: '➕',
          label: `Append ${cName} to Progression Lab`,
          badge: 'Prog Lab',
          onSelect: () => run('add_to_progression')
        },
        {
          id: 'stamp_grip_to_chart',
          icon: '📄',
          label: `Stamp ${degNum} (${cName}) to Chart Writer`,
          badge: 'Chart Writer',
          onSelect: () => run('stamp_grip_to_chart')
        }
      ];
      break;
    }

    case 'griplab-lens': {
      const cName = t.chordName || `${keyRoot}maj7`;
      headerAudioButtons = [
        {
          id: 'strum-griplab-lens',
          label: '🔊 Strum',
          onClick: () => run('griplab_strum_active')
        },
        {
          id: 'arp-griplab-lens',
          label: '🎶 Arp',
          onClick: () => run('griplab_arp_active')
        }
      ];
      segmentedPills = ['Exact', 'Rootless', 'Shell', 'Dyad', 'Upper-Struct'].map(lens => ({
        id: `gl-lens-${lens}`,
        label: lens,
        onSelect: () => run('griplab_set_lens_filter', { lens })
      }));
      verticalActions = [
        {
          id: 'griplab_cycle_inversion',
          icon: '🔄',
          label: 'Cycle Enharmonic / Inversion Interpretation',
          onSelect: () => run('griplab_cycle_inversion')
        },
        {
          id: 'griplab_clear_strings',
          icon: '🧹',
          label: 'Clear Picked Strings on Fingerboard',
          onSelect: () => run('griplab_clear_strings')
        },
        {
          id: 'griplab_lock_strings',
          icon: '🔒',
          label: 'Lock Current Strings & Audition Pedal Combinations',
          onSelect: () => run('griplab_lock_strings')
        }
      ];
      horizontalActions = [
        {
          id: 'find_grips_in_chords',
          icon: '🔍',
          label: `Find All ${cName} Grips Across Neck (Chords)`,
          badge: 'Chords',
          onSelect: () => run('find_grips_in_chords')
        },
        {
          id: 'add_to_progression',
          icon: '➕',
          label: 'Append Custom Grip to Progression Lab',
          badge: 'Prog Lab',
          onSelect: () => run('add_to_progression')
        },
        {
          id: 'stamp_grip_to_chart',
          icon: '📄',
          label: 'Stamp Custom Grip to Chart Writer',
          badge: 'Chart Writer',
          onSelect: () => run('stamp_grip_to_chart')
        },
        {
          id: 'stamp_grip_to_tab',
          icon: '✍️',
          label: 'Stamp Custom Grip to Tab Writer',
          badge: 'Tab Writer',
          onSelect: () => run('stamp_grip_to_tab')
        }
      ];
      break;
    }

    case 'griplab-card': {
      const cName = t.chordName || 'Cmaj7';
      const root = t.chordRoot || keyRoot;
      const gSummary = t.grip
        ? `Fret ${t.grip.fret} · ${t.grip.mechLabel || 'Open'}`
        : `Fret ${highlightedFret}`;
      headerAudioButtons = [
        {
          id: 'strum-griplab-card',
          label: '🔊 Strum',
          onClick: () => run('strum_grip')
        }
      ];
      verticalActions = [
        {
          id: 'griplab_promote_card',
          icon: '⭐',
          label: `Promote ${cName} to Primary Lens Title`,
          onSelect: () => run('griplab_promote_card')
        },
        {
          id: 'griplab_highlight_guide_tones',
          icon: '🎯',
          label: `Highlight Root (${root}) & Guide Tones (3rd/7th) Only`,
          onSelect: () => run('griplab_highlight_guide_tones')
        },
        {
          id: 'griplab_audition_with_bass',
          icon: '🔊',
          label: `Audition ${cName} with Implied Acoustic Bass (${root}1)`,
          onSelect: () => run('griplab_audition_with_bass', { root })
        }
      ];
      horizontalActions = [
        {
          id: 'find_grips_in_chords',
          icon: '🔍',
          label: `Find All ${cName} Grips Across Neck in Chords`,
          badge: 'Chords',
          onSelect: () => run('find_grips_in_chords')
        },
        {
          id: 'add_to_progression',
          icon: '➕',
          label: `Append ${cName} (${gSummary}) to Progression Lab`,
          badge: 'Prog Lab',
          onSelect: () => run('add_to_progression')
        },
        {
          id: 'stamp_grip_to_chart',
          icon: '📄',
          label: `Stamp ${cName} to Chart Writer`,
          badge: 'Chart Writer',
          onSelect: () => run('stamp_grip_to_chart')
        },
        {
          id: 'stamp_grip_to_tab',
          icon: '✍️',
          label: `Stamp ${cName} to Tab Writer`,
          badge: 'Tab Writer',
          onSelect: () => run('stamp_grip_to_tab')
        },
        {
          id: 'practice_chord_in_trainer',
          icon: '🏋️',
          label: `Practice ${cName} Recognition in Trainer`,
          badge: 'Trainer',
          onSelect: () => run('practice_chord_in_trainer')
        }
      ];
      break;
    }

    case 'griplab-bass': {
      const bNote = t.noteName || keyRoot;
      const cName = t.chordName || `${keyRoot}maj7`;
      headerAudioButtons = [
        {
          id: 'pluck-bass-and-grip',
          label: '🔊 Pluck Bass + Grip',
          onClick: () => run('griplab_audition_with_bass', { root: bNote })
        }
      ];
      segmentedPills = ['Off', 'C', 'D', 'E', 'F', 'G', 'A', 'B'].map(note => ({
        id: `bass-pill-${note}`,
        label: note,
        active: note === bNote,
        onSelect: () => run('griplab_set_implied_bass', { note })
      }));
      verticalActions = [
        {
          id: 'griplab_snap_bass_lowest',
          icon: '🎯',
          label: 'Snap Bass Root to Lowest Picked Steel String',
          onSelect: () => run('griplab_snap_bass_lowest')
        },
        {
          id: 'griplab_cycle_slash_bass',
          icon: '🔄',
          label: 'Cycle Slash-Chord Bass Across Scale Degrees (I, IV, V, vi)',
          onSelect: () => run('griplab_cycle_slash_bass')
        },
        {
          id: 'griplab_disable_implied_bass',
          icon: '❌',
          label: 'Disable Implied Bass (Analyze Steel Strings Alone)',
          onSelect: () => run('griplab_set_implied_bass', { note: 'Off' })
        }
      ];
      horizontalActions = [
        {
          id: 'add_to_progression',
          icon: '➕',
          label: `Send Slash Voicing (${cName}/${bNote}) to Progression Lab`,
          badge: 'Prog Lab',
          onSelect: () => run('add_to_progression')
        }
      ];
      break;
    }

    case 'picking-drill-card': {
      headerAudioButtons = [
        {
          id: 'drill-start-btn',
          label: '▶ Start',
          onClick: () => run('picking_drill_start')
        },
        {
          id: 'drill-stop-btn',
          label: '⏹ Stop',
          onClick: () => run('picking_drill_stop')
        }
      ];
      segmentedPills = [60, 80, 100, 120, 140].map(bpm => ({
        id: `drill-bpm-${bpm}`,
        label: `${bpm} BPM`,
        onSelect: () => run('picking_set_bpm', { bpm })
      }));
      verticalActions = [
        {
          id: 'snap_bar_to_fret',
          icon: '🎯',
          label: `Snap Bar to Fret ${highlightedFret} for This Drill`,
          onSelect: () => run('snap_bar_to_fret')
        },
        {
          id: 'picking_shift_strings_up',
          icon: '🔄',
          label: 'Shift String Group Up 1 String Set (Toward S1)',
          onSelect: () => run('picking_shift_strings', { delta: -1 })
        },
        {
          id: 'picking_shift_strings_down',
          icon: '🔄',
          label: 'Shift String Group Down 1 String Set (Toward S10)',
          onSelect: () => run('picking_shift_strings', { delta: 1 })
        },
        {
          id: 'picking_invert_direction',
          icon: '🔀',
          label: 'Invert Picking Direction (Forward ↔ Reverse / Inside-Out)',
          onSelect: () => run('picking_invert_direction')
        }
      ];
      horizontalActions = [
        {
          id: 'picking_export_to_tab',
          icon: '✍️',
          label: 'Export 1-Bar Picking Pattern to Tab Writer',
          badge: 'Tab Writer',
          onSelect: () => run('picking_export_to_tab')
        },
        {
          id: 'send_neck_to_grip_lab',
          icon: '🧪',
          label: 'Analyze Picked String Set in Grip Lab',
          badge: 'Grip Lab',
          onSelect: () => run('send_neck_to_grip_lab')
        }
      ];
      break;
    }

    case 'picking-bpm-badge': {
      headerAudioButtons = [
        {
          id: 'drill-toggle-click',
          label: '🔔 Toggle Click',
          onClick: () => run('picking_drill_start')
        }
      ];
      segmentedPills = [60, 80, 100, 120, 140, 160].map(bpm => ({
        id: `metronome-bpm-${bpm}`,
        label: `${bpm}`,
        onSelect: () => run('picking_set_bpm', { bpm })
      }));
      verticalActions = [
        {
          id: 'picking_speed_trainer',
          icon: '📈',
          label: 'Enable Speed Trainer (+5 BPM Every 4 Bars)',
          onSelect: () => run('picking_set_bpm', { bpm: 105 })
        },
        {
          id: 'picking_accent_downbeat',
          icon: '🥁',
          label: 'Accent Beat 1 Downbeat Only',
          onSelect: () => run('picking_drill_start')
        },
        {
          id: 'picking_accent_backbeat',
          icon: '🥁',
          label: 'Accent Backbeat (Beats 2 & 4)',
          onSelect: () => run('picking_drill_start')
        }
      ];
      break;
    }

    case 'picking-timer-badge': {
      headerAudioButtons = [
        {
          id: 'timer-start-pause',
          label: '▶ Start/Pause',
          onClick: () => run('picking_timer_toggle')
        },
        {
          id: 'timer-reset',
          label: '↺ Reset',
          onClick: () => run('picking_timer_reset')
        }
      ];
      segmentedPills = [
        { id: 'tm-2m', label: '2m', onSelect: () => run('picking_set_timer', { sec: 120 }) },
        { id: 'tm-5m', label: '5m', onSelect: () => run('picking_set_timer', { sec: 300 }) },
        { id: 'tm-10m', label: '10m', onSelect: () => run('picking_set_timer', { sec: 600 }) },
        { id: 'tm-15m', label: '15m', onSelect: () => run('picking_set_timer', { sec: 900 }) }
      ];
      verticalActions = [
        {
          id: 'picking_next_step',
          icon: '⏭',
          label: 'Skip to Next Workout Step',
          onSelect: () => run('picking_next_step')
        },
        {
          id: 'picking_reset_workout',
          icon: '📋',
          label: 'Reset Full Workout Progress',
          onSelect: () => run('picking_reset_workout')
        }
      ];
      break;
    }

    case 'picking-pluck-node': {
      const stepNum = t.pluckStepNum ?? 1;
      headerAudioButtons = [
        {
          id: 'pluck-drill-node',
          label: '🔊 Pluck',
          onClick: () => run('pluck_cell')
        }
      ];
      segmentedPills = [
        { id: 'fn-T', label: 'T (Thumb)', active: t.pluckFinger === 'T', onSelect: () => run('picking_set_finger', { stepNum, finger: 'T' }) },
        { id: 'fn-I', label: 'I (Index)', active: t.pluckFinger === 'I', onSelect: () => run('picking_set_finger', { stepNum, finger: 'I' }) },
        { id: 'fn-M', label: 'M (Middle)', active: t.pluckFinger === 'M', onSelect: () => run('picking_set_finger', { stepNum, finger: 'M' }) }
      ];
      verticalActions = [
        {
          id: 'picking_change_node_string',
          icon: '🎯',
          label: `Change Target String for Step #${stepNum}`,
          onSelect: () => run('picking_shift_strings', { delta: 1 })
        },
        {
          id: 'picking_toggle_ghost_note',
          icon: '🔇',
          label: `Toggle Mute / Ghost Pluck on Step #${stepNum}`,
          onSelect: () => run('pluck_cell')
        }
      ];
      break;
    }

    case 'trainer-module-card': {
      const mTitle = t.moduleTitle || 'Applied Steel Drill';
      const mId = t.moduleId || 'grip-chord-id';
      headerAudioButtons = [
        {
          id: 'trainer-start-10',
          label: '▶ Start 10 Qs',
          onClick: () => run('trainer_start_module', { moduleId: mId, format: 'standard', count: 10 })
        },
        {
          id: 'trainer-start-blitz',
          label: '⚡ 60s Blitz',
          onClick: () => run('trainer_start_module', { moduleId: mId, format: 'blitz', count: 60 })
        }
      ];
      segmentedPills = ['Easy (Open)', 'Medium (+Pedals)', 'Advanced (All)'].map(tier => ({
        id: `tr-diff-${tier}`,
        label: tier,
        onSelect: () => run('trainer_set_difficulty', { tier })
      }));
      verticalActions = [
        {
          id: 'trainer_launch_focused',
          icon: '🎯',
          label: `Launch Focused Session (${mTitle} Only)`,
          onSelect: () => run('trainer_start_module', { moduleId: mId, format: 'standard', count: 10 })
        },
        {
          id: 'trainer_reset_module_stats',
          icon: '🗑',
          label: `Reset Proficiency Stats for ${mTitle} Only`,
          danger: true,
          onSelect: () => run('trainer_reset_module_stats', { moduleId: mId, moduleTitle: mTitle })
        }
      ];
      horizontalActions = [
        {
          id: 'trainer_open_study_mode',
          icon: '📖',
          label: 'Open Related Workstation Mode to Study This Topic ➔',
          badge: 'Chords',
          onSelect: () => run('find_grips_in_chords')
        }
      ];
      break;
    }

    case 'trainer-active-prompt': {
      const trainerState = actionRegistry.current.trainerState ?? null;
      const isGraded = Boolean(trainerState?.isQuestionGraded);
      const revealedName = t.chordName || 'Target Voicing';
      headerAudioButtons = [
        {
          id: 'trainer-replay-prompt',
          label: '🔊 Replay Prompt',
          onClick: () => run('trainer_strum_prompt')
        }
      ];
      if (!isGraded) {
        verticalActions = [
          {
            id: 'trainer_strum_prompt',
            icon: '🔊',
            label: 'Strum Target Notes Only',
            onSelect: () => run('trainer_strum_prompt')
          },
          {
            id: 'trainer_hear_slow_arp',
            icon: '🎶',
            label: 'Hear Slow Arpeggio (Low → High)',
            onSelect: () => run('trainer_hear_slow_arp')
          },
          {
            id: 'trainer_reveal_hint',
            icon: '💡',
            label: 'Reveal 1-Step Hint (Fret Zone Only)',
            onSelect: () => run('trainer_reveal_hint')
          },
          {
            id: 'trainer_skip_question',
            icon: '⏭',
            label: 'Skip Question',
            onSelect: () => run('trainer_skip_question')
          }
        ];
        horizontalActions = [
          {
            id: 'trainer_locked_spoiler_guard',
            icon: '🔒',
            label: 'Answer first to inspect in Grip Lab / Chords',
            disabled: true,
            onSelect: () => {}
          }
        ];
      } else {
        verticalActions = [
          {
            id: 'trainer_strum_prompt',
            icon: '🔊',
            label: 'Hear Target vs. Your Answer Back-to-Back',
            onSelect: () => run('trainer_strum_prompt')
          }
        ];
        horizontalActions = [
          {
            id: 'open_grip_in_grip_lab',
            icon: '🧪',
            label: `Inspect ${revealedName} in Grip Lab`,
            badge: 'Grip Lab',
            onSelect: () => run('open_grip_in_grip_lab')
          },
          {
            id: 'find_grips_in_chords',
            icon: '🔍',
            label: `View All ${revealedName} Positions in Chords`,
            badge: 'Chords',
            onSelect: () => run('find_grips_in_chords')
          },
          {
            id: 'add_to_progression',
            icon: '➕',
            label: `Save ${revealedName} to Progression Lab`,
            badge: 'Prog Lab',
            onSelect: () => run('add_to_progression')
          }
        ];
      }
      break;
    }

    case 'chord-card': {
      const cName = t.chordName || 'Chord';
      headerAudioButtons = [
        {
          id: 'audition-strum-grip',
          label: '🔊 Strum',
          onClick: () => run('strum_grip')
        },
        {
          id: 'audition-arp-grip',
          label: '🎶 Arp',
          onClick: () => run('arpeggiate_grip')
        }
      ];
      verticalActions = [
        {
          id: 'snap_grip_to_neck',
          icon: '🎯',
          label: `Show ${cName} on Fretboard (Fret ${t.fret ?? highlightedFret})`,
          onSelect: () => run('snap_grip_to_neck')
        },
        {
          id: 'cycle_next_voicing',
          icon: '🔄',
          label: 'Audition Next Closest Voicing',
          onSelect: () => run('cycle_next_voicing')
        }
      ];
      horizontalActions = [
        {
          id: 'open_grip_in_grip_lab',
          icon: '🧪',
          label: `Inspect ${cName} in Grip Lab`,
          badge: 'Grip Lab',
          onSelect: () => run('open_grip_in_grip_lab')
        },
        {
          id: 'add_to_progression',
          icon: '➕',
          label: `Append ${cName} to Progression Lab`,
          badge: 'Prog Lab',
          onSelect: () => run('add_to_progression')
        },
        {
          id: 'stamp_grip_to_chart',
          icon: '📄',
          label: `Stamp ${cName} to Chart Writer`,
          badge: 'Chart Writer',
          onSelect: () => run('stamp_grip_to_chart')
        },
        {
          id: 'stamp_grip_to_tab',
          icon: '✍️',
          label: `Stamp ${cName} to Tab Writer`,
          badge: 'Tab Writer',
          onSelect: () => run('stamp_grip_to_tab')
        },
        {
          id: 'practice_chord_in_trainer',
          icon: '🏋️',
          label: `Practice ${cName} in Trainer`,
          badge: 'Trainer',
          onSelect: () => run('practice_chord_in_trainer')
        }
      ];
      break;
    }

    case 'progression-slot': {
      const cName = t.chordName || 'Slot';
      const slotNum = (t.slotIndex ?? 0) + 1;
      headerAudioButtons = [
        {
          id: 'audition-strum-slot',
          label: '🔊 Strum Slot',
          onClick: () => run('strum_grip')
        },
        {
          id: 'audition-arp-slot',
          label: '🎶 Arp',
          onClick: () => run('arpeggiate_grip')
        }
      ];
      verticalActions = [
        {
          id: 'snap_grip_to_neck',
          icon: '🎯',
          label: `Snap Bar & Pedals to Slot #${slotNum} (${cName})`,
          onSelect: () => run('snap_grip_to_neck')
        },
        {
          id: 'duplicate_progression_slot',
          icon: '📋',
          label: `Duplicate Slot #${slotNum} (${cName})`,
          onSelect: () => run('duplicate_progression_slot')
        },
        {
          id: 'remove_progression_slot',
          icon: '🗑️',
          label: `Remove Slot #${slotNum}`,
          danger: true,
          onSelect: () => run('remove_progression_slot')
        }
      ];
      horizontalActions = [
        {
          id: 'open_grip_in_grip_lab',
          icon: '🧪',
          label: `Inspect ${cName} Voicing in Grip Lab`,
          badge: 'Grip Lab',
          onSelect: () => run('open_grip_in_grip_lab')
        },
        {
          id: 'find_grips_in_chords',
          icon: '🔍',
          label: `Find Alternative ${cName} Grips in Chords`,
          badge: 'Chords',
          onSelect: () => run('find_grips_in_chords')
        },
        {
          id: 'stamp_grip_to_chart',
          icon: '📄',
          label: `Send ${cName} to Chart Writer`,
          badge: 'Chart Writer',
          onSelect: () => run('stamp_grip_to_chart')
        },
        {
          id: 'stamp_grip_to_tab',
          icon: '✍️',
          label: `Stamp ${cName} to Tab Writer`,
          badge: 'Tab Writer',
          onSelect: () => run('stamp_grip_to_tab')
        }
      ];
      break;
    }

    case 'chart-bar': {
      const barNum = t.barNumber ?? (t.measureIdx ?? 0) + 1;
      const cName = t.chordName || 'C';
      const fretVal = t.grip?.fret ?? t.fret ?? highlightedFret;
      const pullLabel = sanitizeContextLabel(t.grip?.mechLabel || 'Open') || 'Open';
      const noteCount =
        (t.grip as any)?.notes?.length ||
        (Array.isArray(t.grip?.strings) ? t.grip!.strings.filter(Boolean).length : 4) ||
        4;

      headerAudioButtons = [
        {
          id: 'chart-strum-bar',
          label: '🔊 Strum Bar',
          onClick: () => run('chart_strum_bar', { barNumber: barNum })
        },
        {
          id: 'chart-play-from-here',
          label: '▶ Play From Here',
          onClick: () => run('chart_play_from_bar', { barNumber: barNum })
        }
      ];
      segmentedPills = ['1 Chord', '➗ Split 2', '➗ Split 4', '♦ Hold', '^ Push', '% Repeat'].map(
        modeLabel => ({
          id: `chart-split-${modeLabel}`,
          label: modeLabel,
          onSelect: () => run('chart_set_bar_split', { barNumber: barNum, modeLabel })
        })
      );
      verticalActions = [
        {
          id: 'chart_stamp_current_grip',
          icon: '🪄',
          label: `Stamp Current Neck Grip to Bar #${barNum}`,
          onSelect: () => run('chart_stamp_current_grip', { barNumber: barNum })
        },
        {
          id: 'chart_cycle_closest_grip',
          icon: '🔄',
          label: `Cycle Closest Steel Grip for ${cName} (Fret ${fretVal} · ${pullLabel})`,
          onSelect: () => run('chart_cycle_closest_grip', { barNumber: barNum })
        },
        {
          id: 'chart_suggest_turnaround',
          icon: '🔮',
          label: `Suggest Turnaround / Pivot Cadence Into Bar #${barNum + 1}`,
          onSelect: () => run('chart_suggest_turnaround', { barNumber: barNum })
        },
        {
          id: 'chart_insert_bar_before',
          icon: '➕',
          label: `Insert Empty Bar Before Bar #${barNum}`,
          onSelect: () => run('chart_insert_bar_before', { barNumber: barNum })
        },
        {
          id: 'chart_duplicate_bar',
          icon: '📋',
          label: `Duplicate Bar #${barNum}`,
          onSelect: () => run('chart_duplicate_bar', { barNumber: barNum })
        },
        {
          id: 'chart_delete_bar',
          icon: '🗑',
          label: `Delete Bar #${barNum}`,
          danger: true,
          onSelect: () => run('chart_delete_bar', { barNumber: barNum })
        }
      ];
      horizontalActions = [
        {
          id: 'find_grips_in_chords',
          icon: '🔍',
          label: `Find All ${cName} Voicings in Chords`,
          badge: 'Chords',
          onSelect: () => run('find_grips_in_chords')
        },
        {
          id: 'open_grip_in_grip_lab',
          icon: '🧪',
          label: `Open ${cName} (Fret ${fretVal} · ${pullLabel}) in Grip Lab`,
          badge: 'Grip Lab',
          onSelect: () => run('open_grip_in_grip_lab')
        },
        {
          id: 'add_to_progression',
          icon: '➕',
          label: `Append ${cName} (${noteCount} notes @ Fret ${fretVal} · ${pullLabel}) to Progression Lab`,
          badge: 'Prog Lab',
          onSelect: () => run('add_to_progression')
        },
        {
          id: 'stamp_grip_to_tab',
          icon: '✍️',
          label: `Stamp ${cName} Grip to Active Tab Writer Beat`,
          badge: 'Tab Writer',
          onSelect: () => run('stamp_grip_to_tab')
        }
      ];
      break;
    }

    case 'chart-section-row': {
      const secIdx = t.sectionIdx ?? 0;
      const secLabel = t.sectionLabel || 'Verse';
      const bCount = t.barCount ?? 4;
      headerAudioButtons = [
        {
          id: 'chart-play-section',
          label: '▶ Play Section',
          onClick: () => run('chart_play_section', { sectionIdx: secIdx })
        },
        {
          id: 'chart-loop-section',
          label: '🔁 Loop Section',
          onClick: () => run('chart_play_section', { sectionIdx: secIdx })
        }
      ];
      segmentedPills = ['Intro', 'Verse', 'Chorus', 'Bridge', 'Solo', 'Tag', 'Outro'].map(badge => ({
        id: `sec-badge-${badge}`,
        label: badge,
        onSelect: () => run('chart_rename_section', { sectionIdx: secIdx, badge })
      }));
      verticalActions = [
        {
          id: 'chart_insert_row_below',
          icon: '➕',
          label: 'Insert 4-Bar Phrase Row Below',
          onSelect: () => run('chart_insert_row_below', { sectionIdx: secIdx })
        },
        {
          id: 'chart_duplicate_section',
          icon: '📋',
          label: `Duplicate Entire Section (${secLabel})`,
          onSelect: () => run('chart_duplicate_section', { sectionIdx: secIdx })
        },
        {
          id: 'chart_autostamp_section_grips',
          icon: '🪄',
          label: 'Auto-Stamp Voice-Led Steel Grips Across Section',
          onSelect: () => run('chart_autostamp_section_grips', { sectionIdx: secIdx })
        },
        {
          id: 'chart_delete_section_row',
          icon: '🗑',
          label: 'Delete Section Row',
          danger: true,
          onSelect: () => run('chart_delete_section_row', { sectionIdx: secIdx })
        }
      ];
      horizontalActions = [
        {
          id: 'chart_export_section_to_prog',
          icon: '➕',
          label: `Export ${secLabel} (${bCount} Bars) to Progression Lab`,
          badge: 'Prog Lab',
          onSelect: () => run('chart_export_section_to_prog', { sectionIdx: secIdx })
        },
        {
          id: 'chart_export_section_to_tab',
          icon: '✍️',
          label: `Export ${secLabel} Arrangement to Tab Writer`,
          badge: 'Tab Writer',
          onSelect: () => run('chart_export_section_to_tab', { sectionIdx: secIdx })
        }
      ];
      break;
    }

    case 'tab-cell':
    case 'tab-beat': {
      const stepIdx = t.stepIndex ?? 0;
      const beatNum = t.beatNum ?? stepIdx + 1;
      const measureNum = t.barNumber ?? 1;
      const sIdx = t.stringIdx ?? 3;
      const sNum = t.stringNum ?? sIdx + 1;
      const availMechs =
        t.availableMechs && t.availableMechs.length > 0
          ? t.availableMechs
          : ['P1', 'P2', 'LKL', 'LKR', 'RKL'];

      headerAudioButtons = [
        {
          id: 'tab-play-beat',
          label: '🔊 Play Beat',
          onClick: () => run('tab_play_beat', { stepIdx })
        },
        {
          id: 'tab-play-from-here',
          label: '▶ Play From Here',
          onClick: () => run('tab_play_from_beat', { stepIdx })
        }
      ];
      segmentedPills = ['Pluck', '/ Slide', '⤻ Bend', '⤺ Rel', '⁀ Tie'].map(artLabel => ({
        id: `tab-art-${artLabel}`,
        label: artLabel,
        onSelect: () => run('tab_set_cell_articulation', { stepIdx, stringIdx: sIdx, artLabel })
      }));
      segmentedPills2 = ['Open', ...availMechs].map(pullLabel => ({
        id: `tab-pull-${pullLabel}`,
        label: pullLabel,
        active:
          pullLabel === 'Open'
            ? !t.cellMechs || t.cellMechs.length === 0
            : Boolean(t.cellMechs?.includes(pullLabel)),
        onSelect: () => run('tab_set_cell_pull', { stepIdx, stringIdx: sIdx, pullLabel })
      }));
      verticalActions = [
        {
          id: 'tab_morph_beat',
          icon: '🔄',
          label: `Morph Beat #${beatNum} (Clone & Toggle Pedals into Beat #${beatNum + 1})`,
          onSelect: () => run('tab_morph_beat', { stepIdx })
        },
        {
          id: 'tab_stamp_fretboard_grip',
          icon: '🎸',
          label: `Stamp Highlighted Fretboard Grip onto Beat #${beatNum}`,
          onSelect: () => run('tab_stamp_fretboard_grip', { stepIdx })
        },
        {
          id: 'tab_set_duration_eighth',
          icon: '⏱',
          label: 'Set Beat Duration: [ 1/4 | 1/8 | 1/16 | • Dot | 3-Trip ]',
          onSelect: () => run('tab_set_beat_duration', { stepIdx, durLabel: '1/8' })
        },
        {
          id: 'tab_insert_beat_before',
          icon: '➕',
          label: `Insert Beat Before Beat #${beatNum}`,
          onSelect: () => run('tab_insert_beat_before', { stepIdx })
        },
        {
          id: 'tab_duplicate_beat',
          icon: '📋',
          label: `Duplicate Beat #${beatNum}`,
          onSelect: () => run('tab_duplicate_beat', { stepIdx })
        },
        {
          id: 'tab_clear_cell',
          icon: '⌫',
          label: `Clear Cell (S${sNum})`,
          onSelect: () => run('tab_clear_cell', { stepIdx, stringIdx: sIdx })
        },
        {
          id: 'tab_clear_beat_notes',
          icon: '🗑',
          label: `Clear All Notes in Beat #${beatNum}`,
          danger: true,
          onSelect: () => run('tab_clear_beat_notes', { stepIdx })
        }
      ];
      horizontalActions = [
        {
          id: 'snap_grip_to_neck',
          icon: '🎯',
          label: `Snap Main Fingerboard Bar & Pedals to Beat #${beatNum}`,
          onSelect: () => run('snap_grip_to_neck')
        },
        {
          id: 'open_grip_in_grip_lab',
          icon: '🧪',
          label: `Analyze Beat #${beatNum} Voicing in Grip Lab`,
          badge: 'Grip Lab',
          onSelect: () => run('open_grip_in_grip_lab')
        },
        {
          id: 'find_grips_in_chords',
          icon: '🔍',
          label: 'Find Matching Voicings in Chord Explorer',
          badge: 'Chords',
          onSelect: () => run('find_grips_in_chords')
        },
        {
          id: 'add_to_progression',
          icon: '➕',
          label: `Append Beat #${beatNum} Chord to Progression Lab`,
          badge: 'Prog Lab',
          onSelect: () => run('add_to_progression')
        },
        {
          id: 'stamp_grip_to_chart',
          icon: '📄',
          label: `Stamp Measure #${measureNum} to Chart Writer...`,
          badge: 'Chart Writer',
          onSelect: () => run('stamp_grip_to_chart')
        }
      ];
      break;
    }

    case 'tab-measure': {
      const measureNum = t.barNumber ?? 1;
      const measureIdx = t.measureIdx ?? Math.max(0, measureNum - 1);
      const stepIdx = t.stepIndex ?? 0;
      headerAudioButtons = [
        {
          id: 'tab-play-measure',
          label: '▶ Play Measure',
          onClick: () => run('tab_play_from_beat', { stepIdx })
        },
        {
          id: 'tab-loop-measure',
          label: '🔁 Loop Measure',
          onClick: () => run('tab_play_from_beat', { stepIdx })
        }
      ];
      verticalActions = [
        {
          id: 'tab_nudge_midi_left',
          icon: '◀',
          label: 'Shift MIDI Bar 1 Downbeat Left (-1 Beat)',
          onSelect: () => run('tab_nudge_midi_bar1', { deltaBeats: -1 })
        },
        {
          id: 'tab_nudge_midi_right',
          icon: '▶',
          label: 'Shift MIDI Bar 1 Downbeat Right (+1 Beat)',
          onSelect: () => run('tab_nudge_midi_bar1', { deltaBeats: 1 })
        },
        {
          id: 'tab_set_bar1_downbeat',
          icon: '🎯',
          label: `Set Beat 1 of Measure #${measureNum} as Song Downbeat (Bar 1)`,
          onSelect: () => run('tab_set_bar1_downbeat', { stepIdx })
        },
        {
          id: 'tab_insert_measure_before',
          icon: '➕',
          label: `Insert Empty Measure Before Measure #${measureNum}`,
          onSelect: () => run('tab_insert_measure_before', { measureIdx })
        },
        {
          id: 'tab_duplicate_measure',
          icon: '📋',
          label: `Duplicate Measure #${measureNum}`,
          onSelect: () => run('tab_duplicate_measure', { measureIdx })
        },
        {
          id: 'tab_delete_measure',
          icon: '🗑',
          label: `Delete Measure #${measureNum}`,
          danger: true,
          onSelect: () => run('tab_delete_measure', { measureIdx })
        }
      ];
      horizontalActions = [
        {
          id: 'stamp_grip_to_chart',
          icon: '📄',
          label: `Stamp Measure #${measureNum} to Chart Writer...`,
          badge: 'Chart Writer',
          onSelect: () => run('stamp_grip_to_chart')
        }
      ];
      break;
    }

    case 'staff-notehead': {
      const pitchName = t.noteName || 'E4';
      const sIdx = t.stringIdx ?? 3;
      const sNum = t.stringNum ?? sIdx + 1;
      const fretNum = t.fret ?? highlightedFret;
      const stepIdx = t.stepIndex ?? 0;
      const midi = t.midi ?? 64;
      headerAudioButtons = [
        {
          id: 'staff-pluck-note',
          label: '🔊 Pluck Note',
          onClick: () => run('staff_pluck_note', { stepIdx, stringIdx: sIdx, midi })
        }
      ];
      segmentedPills = ['Auto Spell', 'Force ♯', 'Force ♭', 'V1', 'V2'].map(pillLabel => ({
        id: `staff-spell-${pillLabel}`,
        label: pillLabel,
        onSelect: () => run('staff_set_voice_or_spelling', { stepIdx, stringIdx: sIdx, pillLabel })
      }));
      verticalActions = [
        {
          id: 'staff_cycle_position',
          icon: '🔄',
          label: `Reassign ${pitchName} to Alternative String/Fret Position`,
          onSelect: () => run('staff_cycle_position', { stepIdx, stringIdx: sIdx })
        },
        {
          id: 'staff_transpose_up_oct',
          icon: '⬆',
          label: 'Transpose Note +1 Octave (+12 Semitones)',
          onSelect: () => run('staff_transpose_octave', { stepIdx, stringIdx: sIdx, deltaSemitones: 12 })
        },
        {
          id: 'staff_transpose_down_oct',
          icon: '⬇',
          label: 'Transpose Note -1 Octave (-12 Semitones)',
          onSelect: () => run('staff_transpose_octave', { stepIdx, stringIdx: sIdx, deltaSemitones: -12 })
        },
        {
          id: 'staff_delete_note',
          icon: '⌫',
          label: 'Delete Notehead',
          danger: true,
          onSelect: () => run('staff_delete_note', { stepIdx, stringIdx: sIdx })
        }
      ];
      horizontalActions = [
        {
          id: 'snap_bar_to_fret',
          icon: '🎯',
          label: `Highlight ${pitchName} (S${sNum}F${fretNum}) on Main Fingerboard`,
          onSelect: () => run('snap_bar_to_fret')
        },
        {
          id: 'trainer_sightread_launch',
          icon: '🏋️',
          label: 'Practice Staff-to-Tab Sight Reading in Trainer',
          badge: 'Trainer',
          onSelect: () =>
            run('trainer_start_module', {
              moduleId: 'staff-sightread',
              format: 'standard',
              count: 10
            })
        }
      ];
      break;
    }

    case 'copedent-cell': {
      const mId = sanitizeContextLabel(t.mechId || 'P1');
      const sNum = t.stringNum ?? (t.stringIdx ?? 0) + 1;
      segmentedPills = [
        { id: 'pull-m2', label: '-2', onSelect: () => run('set_copedent_pull', -2) },
        { id: 'pull-m1', label: '-1', onSelect: () => run('set_copedent_pull', -1) },
        { id: 'pull-0', label: '0 (Clear)', onSelect: () => run('set_copedent_pull', 0) },
        { id: 'pull-p1', label: '+1', onSelect: () => run('set_copedent_pull', 1) },
        { id: 'pull-p2', label: '+2', onSelect: () => run('set_copedent_pull', 2) }
      ];
      verticalActions = [
        {
          id: 'clear_copedent_cell',
          icon: '🧹',
          label: `Clear ${mId} Pull on String S${sNum}`,
          onSelect: () => run('set_copedent_pull', 0)
        }
      ];
      horizontalActions = [
        {
          id: 'filter_chords_by_mech',
          icon: '🔍',
          label: `Test ${mId} Chords in Chord Explorer`,
          badge: 'Chords',
          onSelect: () => run('filter_chords_by_mech')
        }
      ];
      break;
    }

    default:
      break;
  }

  return (
    <div
      id="pgContextMenu"
      ref={menuRef}
      role="menu"
      aria-label="Pedalgogue Studio Context Menu"
      data-testid="pg-studio-context-menu"
      style={{
        display: 'block',
        position: 'fixed',
        left: `${menuState.x}px`,
        top: `${menuState.y}px`,
        zIndex: 99999
      }}
      className="is-open w-[324px] max-w-[94vw] rounded-xl bg-slate-950/95 backdrop-blur-md border border-slate-700/90 shadow-[0_18px_50px_rgba(0,0,0,0.85)] text-slate-100 font-sans text-xs overflow-hidden select-none"
      onContextMenu={e => {
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      {/* ZONE 1: Object Identity & Instant Audio Audition Header */}
      <div className="px-3 py-2.5 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div
            data-testid="pg-context-menu-title"
            className="font-mono font-extrabold text-[11px] text-amber-400 tracking-wide truncate"
          >
            {t.title}
          </div>
          {t.subtitle && (
            <div className="text-[10px] text-slate-400 font-mono truncate mt-0.5">
              {t.subtitle}
            </div>
          )}
        </div>
        {headerAudioButtons.length > 0 && (
          <div className="flex items-center gap-1 shrink-0">
            {headerAudioButtons.map(btn => (
              <button
                key={btn.id}
                type="button"
                data-testid={btn.id}
                onClick={btn.onClick}
                className="px-2 py-1 rounded-md bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/50 text-emerald-300 font-mono font-bold text-[10px] cursor-pointer transition-colors"
              >
                {btn.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ZONE 2: Segmented Inline Quick-Edit Pills (Row 1) */}
      {segmentedPills.length > 0 && (
        <div className="px-2.5 py-2 bg-slate-950 border-b border-slate-800/80 flex items-center gap-1 flex-wrap">
          {segmentedPills.map(pill => (
            <button
              key={pill.id}
              type="button"
              data-testid={`pg-ctx-pill-${pill.id}`}
              onClick={pill.onSelect}
              className={`flex-1 min-w-[38px] px-1.5 py-1 rounded text-[10px] font-mono font-bold border transition-colors cursor-pointer ${
                pill.active
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      )}

      {/* ZONE 2B: Segmented Inline Quick-Edit Pills (Row 2 — e.g. Copedent Pulls on Tab String) */}
      {segmentedPills2.length > 0 && (
        <div className="px-2.5 py-1.5 bg-slate-950 border-b border-slate-800/80 flex items-center gap-1 flex-wrap">
          {segmentedPills2.map(pill => (
            <button
              key={pill.id}
              type="button"
              data-testid={`pg-ctx-pill2-${pill.id}`}
              onClick={pill.onSelect}
              className={`flex-1 min-w-[36px] px-1.5 py-0.5 rounded text-[10px] font-mono font-bold border transition-colors cursor-pointer ${
                pill.active
                  ? 'bg-sky-500 text-slate-950 border-sky-400'
                  : 'bg-slate-900 hover:bg-slate-800 text-sky-200 border-slate-700'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>
      )}

      {/* ZONE 3: Vertical Actions (In This Mode) */}
      {verticalActions.length > 0 && (
        <div className="py-1.5 px-1.5 border-b border-slate-800/80">
          <div className="px-2 py-0.5 text-[9px] font-mono font-bold uppercase tracking-wider text-slate-400">
            In This Mode
          </div>
          {verticalActions.map(item => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              data-testid={`pg-ctx-action-${item.id}`}
              onClick={item.onSelect}
              className={`w-full px-2 py-1.5 rounded-lg flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                item.danger
                  ? 'text-rose-300 hover:bg-rose-500/20'
                  : 'text-slate-100 hover:bg-slate-800/90'
              } ${item.disabled ? 'opacity-40 pointer-events-none' : ''}`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span className="w-4 text-center shrink-0">{item.icon}</span>
                <span className="truncate font-medium">{item.label}</span>
              </span>
              {item.shortcut && (
                <span className="text-[10px] font-mono text-slate-400 shrink-0">
                  {item.shortcut}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* ZONE 4: Horizontal Cross-Mode Transport Actions (Send To Mode ➔) */}
      {horizontalActions.length > 0 && (
        <div className="py-1.5 px-1.5 bg-slate-950/80">
          <div className="px-2 py-0.5 text-[9px] font-mono font-bold uppercase tracking-wider text-sky-400">
            Send To Mode ➔
          </div>
          {horizontalActions.map(item => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              data-testid={`pg-ctx-action-${item.id}`}
              onClick={item.onSelect}
              className={`w-full px-2 py-1.5 rounded-lg flex items-center justify-between gap-2 text-left text-slate-100 hover:bg-sky-500/15 hover:text-sky-200 transition-colors cursor-pointer ${
                item.disabled ? 'opacity-50 pointer-events-none text-amber-300' : ''
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <span className="w-4 text-center shrink-0">{item.icon}</span>
                <span className="truncate font-medium">{item.label}</span>
              </span>
              {item.badge && (
                <span className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-500/40 text-sky-300 font-mono font-bold text-[9px] shrink-0">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
