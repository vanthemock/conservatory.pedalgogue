export interface PgVersionChangelogEntry {
  version: string;
  date: string;
  type: 'major' | 'minor' | 'patch';
  title: string;
  highlights: string[];
}

export interface PgVersionManifest {
  version: string;
  updatedAt: string;
  releaseType: 'major' | 'minor' | 'patch';
  releaseTitle: string;
  changelog: PgVersionChangelogEntry[];
}

export interface PgChangeSpec {
  hasBreakingSchemaOrNewInstrument?: boolean;
  hasNewFeatureOrModule?: boolean;
  tags?: string[];
  title?: string;
  highlights?: string[];
}

export const PG_VERSION_MANIFEST: PgVersionManifest = {
  version: '2.7.1',
  updatedAt: '2026-11-02',
  releaseType: 'patch',
  releaseTitle: 'Grip Lab Chord Function Badge Fix',
  changelog: [
    {
      version: '2.7.1',
      date: '2026-11-02',
      type: 'patch',
      title: 'Grip Lab Chord Function Badge Fix',
      highlights: [
        'Fixed "undefined" text appearing next to Nashville/Roman chord function numbers on Grip Lab and Chord Explorer cards',
        'Synchronized Chord.type / Chord.typeName and expanded NNS quality symbol mappings across all 31 chord qualities'
      ]
    },
    {
      version: '2.7.0',
      date: '2026-11-02',
      type: 'minor',
      title: '2D Fretboard Zoom, 4-Mode Scale Runs, Hardware Audio Clock & Trainer Overhaul',
      highlights: [
        'Added 2D Focal-Point Fretboard Map Zoom & Pan (Wheel/Pinch 1.0x–2.8x) with progressive pill un-truncation',
        'Upgraded Harmonized Scale Tracks to infinite Frets 0–24 extensions with 4-tier opacity hierarchy (1.0 / 0.82 / 0.52 / 0.16)',
        'Added 4-Mode Scale Run Topology Engine (Vertical, Horizontal, Diagonal & Hybrid Permutations + Open vs. Pedal mechanics)',
        'Upgraded Picking Drills, Scales & Tab Writer to Hardware-Clock WebAudio Lookahead Scheduler + iPadOS Silent-Switch Unlock',
        'Overhauled Trainer: [Why? ⓘ] Breakdown Popover on misses only, Pedal-Bay entry for Pulls/Pivots, Direct Neck Staff-to-Tab, Anti-Repeat Queue, and Pinned Answer Deck',
        'Standardized Vertical Fingerboard Grip Cards in Grip Lab and unambiguous Fret <N> labels site-wide'
      ]
    },
    {
      version: '2.6.0',
      date: '2026-11-01',
      type: 'minor',
      title: 'Lap Steel & Dobro Expansion, Context Menus & 6-Timbre Synth',
      highlights: [
        'Added 6, 7, 8, 9 & 10-String Lap Steel & Dobro mode with 28+ Star Tunings and auto-hidden Pedal Bay',
        'Added Universal Right-Click Studio Context Menu (#pgContextMenu) across Fretboard, Cards, Prog, Chart & Tab',
        'Fixed Tab Writer missing icon glyphs, Harmonized Scale pitch-sorted inversions, and Grip Lab Implied Bass triads',
        'Upgraded Ear Trainer to 6 physically modeled WebAudio timbres + Lifetime Module Proficiency % badges'
      ]
    }
  ]
};

/**
 * Intelligently classifies a set of code/UX changes and computes the next
 * Semantic Version (MAJOR.MINOR.PATCH) automatically.
 *
 * @param {string} currentVersion - e.g. '2.6.0'
 * @param {PgChangeSpec} changeSpec
 * @returns {Object} Updated PG_VERSION_MANIFEST entry
 */
export function bumpPedalgogueVersion(currentVersion: string, changeSpec: PgChangeSpec = {}) {
  const parts = String(currentVersion || '2.0.0')
    .replace(/^v/i, '')
    .split('.')
    .map(n => parseInt(n, 10) || 0);

  let [major, minor, patch] = [parts[0] || 2, parts[1] || 0, parts[2] || 0];
  const tags = (changeSpec.tags || []).map(t => String(t).toLowerCase());

  const isMajor = Boolean(
    changeSpec.hasBreakingSchemaOrNewInstrument ||
    tags.some(t => ['major', 'architecture', 'breaking', 'new-instrument-family', 'schema-migration'].includes(t))
  );

  const isMinor = !isMajor && Boolean(
    changeSpec.hasNewFeatureOrModule ||
    tags.some(t => ['minor', 'feature', 'new-mode', 'new-drill', 'audio-engine', 'context-menu', 'presets'].includes(t))
  );

  let releaseType: 'major' | 'minor' | 'patch' = 'patch';
  if (isMajor) {
    major += 1;
    minor = 0;
    patch = 0;
    releaseType = 'major';
  } else if (isMinor) {
    minor += 1;
    patch = 0;
    releaseType = 'minor';
  } else {
    patch += 1;
    releaseType = 'patch';
  }

  const nextVersion = `${major}.${minor}.${patch}`;
  const todayIso = new Date().toISOString().slice(0, 10);

  return {
    version: nextVersion,
    updatedAt: todayIso,
    releaseType,
    releaseTitle: changeSpec.title || `Pedalgogue v${nextVersion} Update`,
    entry: {
      version: nextVersion,
      date: todayIso,
      type: releaseType,
      title: changeSpec.title || `Pedalgogue v${nextVersion} Update`,
      highlights: changeSpec.highlights || []
    }
  };
}

/**
 * Mounts the live version pill in the Global Header and notifies returning users
 * via a non-blocking Studio Toast whenever a new version has been deployed.
 */
export function initPedalgogueVersionBadge(
  showStudioToast?: (msg: string, opts?: { actionLabel?: string; onAction?: () => void }) => void,
  onOpenChangelog?: () => void
) {
  if (typeof document !== 'undefined') {
    const badgeEl = document.getElementById('pgVersionBadge');
    if (badgeEl) {
      badgeEl.textContent = `v${PG_VERSION_MANIFEST.version}`;
      badgeEl.setAttribute(
        'data-tip',
        `${PG_VERSION_MANIFEST.releaseTitle} (${PG_VERSION_MANIFEST.updatedAt}) — Click for What's New`
      );
    }
  }

  if (typeof localStorage !== 'undefined') {
    const lastSeen = localStorage.getItem('pg_last_seen_version');
    if (lastSeen && lastSeen !== PG_VERSION_MANIFEST.version && typeof showStudioToast === 'function') {
      showStudioToast(
        `✨ Updated to v${PG_VERSION_MANIFEST.version}: ${PG_VERSION_MANIFEST.releaseTitle}`,
        {
          actionLabel: "What's New",
          onAction: () => {
            if (onOpenChangelog) onOpenChangelog();
            else (window as any).openChangelogModal?.();
          }
        }
      );
    }
    localStorage.setItem('pg_last_seen_version', PG_VERSION_MANIFEST.version);
  }
}
