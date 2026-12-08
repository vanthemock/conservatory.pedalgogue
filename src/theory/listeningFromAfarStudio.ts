// ============================================================================
// PEDALGOGUE CONSERVATORY — "LISTENING FROM AFAR" 6-AXIS CRITIQUE ENGINE
// Audio self-recording portfolio + 6-Axis Musicality Self-Assessment Rubric:
//   Sound/Tone · Time-Feel · Phrasing · Articulation · Dynamics · Use of Silence
// ============================================================================

import { mirrorStudioStorageToIdb } from '../utils/studioBackupAndIdb';

export type RubricAxisId =
  | 'sound_tone'
  | 'time_feel'
  | 'phrasing'
  | 'articulation'
  | 'dynamics'
  | 'use_of_silence';

export interface RubricAxisSpec {
  id: RubricAxisId;
  label: string;
  shortLabel: string;
  prompt: string;
  pedalSteelCue: string;
}

export interface ListeningFromAfarEntry {
  id: string;
  createdAtISO: string;
  title: string;
  tierId: number;
  keyCenter: string;
  neck: string;
  durationSec: number;
  scores: Record<RubricAxisId, 1 | 2 | 3 | 4 | 5>;
  compositeScore: number;
  weakestAxis: RubricAxisId;
  strongestAxis: RubricAxisId;
  reflectionNotes: string;
  actionGoal: string;
}

export const STORAGE_KEY_LISTENING_PORTFOLIO = 'pg_listening_afar_portfolio_v1';

export const LISTENING_FROM_AFAR_AXES: RubricAxisSpec[] = [
  {
    id: 'sound_tone',
    label: '1. Sound & Intonation Core',
    shortLabel: 'Tone',
    prompt: 'Is the pitch center centered, warm, and unforced without mechanical buzz or harsh attack?',
    pedalSteelCue: 'Check sweetened major-3rd blends, clean bar-tip muting, and zero unintended string sympathetic ring.'
  },
  {
    id: 'time_feel',
    label: '2. Time-Feel & Rhythmic Pocket',
    shortLabel: 'Time-Feel',
    prompt: 'Does every entrance lock comfortably inside the subdivision pulse without rushing or dragging?',
    pedalSteelCue: 'Listen to bar shifts and pedal throws—do they arrive directly on the pocket rather than leaning late?'
  },
  {
    id: 'phrasing',
    label: '3. Melodic Phrasing & Line Shape',
    shortLabel: 'Phrasing',
    prompt: 'Do musical sentences breathe cleanly across barlines with clear focal climax and cadential taper?',
    pedalSteelCue: 'Verify 2- and 4-bar thematic arcs instead of meandering string-skip patterns.'
  },
  {
    id: 'articulation',
    label: '4. Articulation Variety',
    shortLabel: 'Articulation',
    prompt: 'Are slurs, staccato punctuation, right-hand blocks, and linear pickups deliberately contrasted?',
    pedalSteelCue: 'Contrast crisp palm-blocked staccato bursts against legato A/B pedal glissandi.'
  },
  {
    id: 'dynamics',
    label: '5. Dynamic Contour & Expression',
    shortLabel: 'Dynamics',
    prompt: 'Is there palpable dynamic architecture from whisper pianissimo to expressive crescendo?',
    pedalSteelCue: 'Monitor volume pedal sweep resolution so sustains bloom musically instead of flatlining.'
  },
  {
    id: 'use_of_silence',
    label: '6. Use of Silence & Space',
    shortLabel: 'Silence',
    prompt: 'Are rests treated as active musical statements allowing the listener to digest harmonic color?',
    pedalSteelCue: 'Check whether you leave clean 2-beat breaths between chorale/improv ideas.'
  }
];

export function createDefaultRubricScores(): Record<RubricAxisId, 1 | 2 | 3 | 4 | 5> {
  return {
    sound_tone: 3,
    time_feel: 3,
    phrasing: 3,
    articulation: 3,
    dynamics: 3,
    use_of_silence: 3
  };
}

/**
 * Computes normalized 0..100 composite score across all 6 Listening-From-Afar axes.
 */
export function computeListeningCompositeScore(
  scores: Record<RubricAxisId, number>
): number {
  const sum = LISTENING_FROM_AFAR_AXES.reduce((acc, axis) => {
    const val = Math.max(1, Math.min(5, Number(scores[axis.id]) || 1));
    return acc + val;
  }, 0);
  const avgOutOf5 = sum / LISTENING_FROM_AFAR_AXES.length;
  return Math.round((avgOutOf5 / 5) * 100);
}

/**
 * Identifies weakest and strongest axes for targeted next-session feedback.
 */
export function identifyRubricExtremes(scores: Record<RubricAxisId, number>): {
  weakestAxis: RubricAxisId;
  strongestAxis: RubricAxisId;
} {
  let weakestAxis: RubricAxisId = LISTENING_FROM_AFAR_AXES[0].id;
  let strongestAxis: RubricAxisId = LISTENING_FROM_AFAR_AXES[0].id;
  let minScore = Infinity;
  let maxScore = -Infinity;

  for (const axis of LISTENING_FROM_AFAR_AXES) {
    const val = Number(scores[axis.id] ?? 3);
    if (val < minScore) {
      minScore = val;
      weakestAxis = axis.id;
    }
    if (val > maxScore) {
      maxScore = val;
      strongestAxis = axis.id;
    }
  }
  return { weakestAxis, strongestAxis };
}

export function loadListeningPortfolio(): ListeningFromAfarEntry[] {
  try {
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(STORAGE_KEY_LISTENING_PORTFOLIO);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    }
  } catch {
    // Fallback cleanly
  }
  return [];
}

export function saveListeningPortfolioEntry(
  entry: ListeningFromAfarEntry
): ListeningFromAfarEntry[] {
  const current = loadListeningPortfolio().filter(e => e.id !== entry.id);
  const next = [entry, ...current].slice(0, 60);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_LISTENING_PORTFOLIO, JSON.stringify(next));
      void mirrorStudioStorageToIdb();
    }
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function deleteListeningPortfolioEntry(id: string): ListeningFromAfarEntry[] {
  const next = loadListeningPortfolio().filter(e => e.id !== id);
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY_LISTENING_PORTFOLIO, JSON.stringify(next));
      void mirrorStudioStorageToIdb();
    }
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function exportListeningPortfolioMarkdown(
  entries: ListeningFromAfarEntry[]
): string {
  const lines: string[] = [
    '# Pedalgogue Conservatory — Listening From Afar Portfolio',
    '',
    `Total Self-Critique Sessions: ${entries.length}`,
    ''
  ];

  if (entries.length === 0) {
    lines.push('_No recorded critiques yet. Record an audition clip in Ear Lab -> Listening From Afar._');
    return lines.join('\n');
  }

  for (const e of entries) {
    const axisLabels = LISTENING_FROM_AFAR_AXES.map(
      ax => `${ax.shortLabel}: ${e.scores[ax.id]}/5`
    ).join(' | ');
    lines.push(`## ${e.title} (${e.createdAtISO.slice(0, 10)})`);
    lines.push(
      `- **Key / Neck:** ${e.keyCenter} · ${e.neck.toUpperCase()} · **Tier ${e.tierId}** · **Composite:** ${e.compositeScore}%`
    );
    lines.push(`- **6-Axis Breakdown:** ${axisLabels}`);
    lines.push(`- **Strongest:** ${e.strongestAxis} · **Focus Next:** ${e.weakestAxis}`);
    if (e.reflectionNotes.trim()) {
      lines.push(`- **Afar Observation:** ${e.reflectionNotes.trim()}`);
    }
    if (e.actionGoal.trim()) {
      lines.push(`- **Next Action Goal:** ${e.actionGoal.trim()}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}
