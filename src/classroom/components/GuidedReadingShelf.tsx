// ============================================================================
// PEDALGOGUE CONSERVATORY — IN-LESSON HYPERLINKED GUIDED READING SHELF
// Renders clickable Google Drive PDF / Notebook cards with exact Chapter,
// Unit, Section & Page pointers alongside concise primary-source takeaways.
// ============================================================================

import React from 'react';
import { BookOpen, ExternalLink, FileImage, FolderOpen, Sparkles } from 'lucide-react';
import {
  getLibrarySource,
  GuidedReadingPointer,
  LibrarySourceId
} from '../../theory/guidedReadingLibrary';

interface GuidedReadingShelfProps {
  pointers: GuidedReadingPointer[];
  fallbackSourceIds?: LibrarySourceId[];
  heading?: string;
  compact?: boolean;
  onOpenLibraryDrawer?: () => void;
}

const ROLE_STYLES: Record<GuidedReadingPointer['role'], { label: string; cls: string }> = {
  primary: {
    label: 'Primary Text',
    cls: 'border-amber-500/40 bg-amber-500/15 text-[var(--pg-accent-amber)]'
  },
  drill: {
    label: 'Applied Drill',
    cls: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
  },
  pedal_steel: {
    label: 'Pedal Steel Treatise',
    cls: 'border-sky-500/40 bg-sky-500/15 text-sky-300'
  },
  supplemental: {
    label: 'Supplemental',
    cls: 'border-[var(--pg-border)] bg-[var(--pg-bg-elevated)] text-[var(--pg-text-muted)]'
  }
};

export const GuidedReadingShelf: React.FC<GuidedReadingShelfProps> = ({
  pointers,
  fallbackSourceIds,
  heading = 'Guided Google Drive Readings (Chapter & Page Pointers)',
  compact = false,
  onOpenLibraryDrawer
}) => {
  const effectivePointers: GuidedReadingPointer[] =
    pointers.length > 0
      ? pointers
      : (fallbackSourceIds || []).map(id => {
          const src = getLibrarySource(id);
          return {
            sourceId: id,
            sectionLabel: src.coverageSummary,
            pageRange: src.kind === 'folder' ? 'Folder' : src.kind === 'notebook' ? 'Notebook' : 'Full Treatise',
            role: id === 'six_dim_4_psg' || id === 'c6_essay' ? 'pedal_steel' : 'primary',
            takeawayPreview: `${src.author} — ${src.coverageSummary}`
          };
        });

  if (effectivePointers.length === 0) return null;

  return (
    <section
      aria-label="Guided Google Drive Readings"
      className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-3.5 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-[var(--pg-text-main)]">
          <BookOpen className="w-4 h-4 text-[var(--pg-accent-amber)] shrink-0" />
          <span>{heading}</span>
        </div>
        {onOpenLibraryDrawer && (
          <button
            type="button"
            onClick={onOpenLibraryDrawer}
            className="text-[11px] font-bold text-[var(--pg-accent-amber)] hover:underline"
          >
            Browse Full v2 Archive Index (90+) →
          </button>
        )}
      </div>

      <div
        className={`grid gap-2 ${
          compact ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1 md:grid-cols-2'
        }`}
      >
        {effectivePointers.map((ptr, idx) => {
          const src = getLibrarySource(ptr.sourceId);
          const roleMeta = ROLE_STYLES[ptr.role];
          const isFolder = src.kind === 'folder';
          const isNotebook = src.kind === 'notebook';
          return (
            <div
              key={`${ptr.sourceId}-${idx}`}
              className="rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] p-2.5 flex flex-col justify-between gap-2"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${roleMeta.cls}`}
                  >
                    {roleMeta.label}
                  </span>
                  <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] text-[var(--pg-text-main)]">
                    {ptr.pageRange}
                  </span>
                </div>

                <div className="text-xs font-bold text-[var(--pg-text-main)] leading-snug">
                  {src.title}
                </div>
                <div className="text-[11px] text-[var(--pg-text-muted)]">
                  {src.author} · <span className="text-[var(--pg-accent-amber)]">{ptr.sectionLabel}</span>
                </div>

                {!compact && (
                  <p className="text-[11px] leading-relaxed text-[var(--pg-text-muted)]">
                    {ptr.takeawayPreview}
                  </p>
                )}

                {src.offlinePath && (
                  <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[var(--pg-bg-card)] border border-[var(--pg-border)] font-mono text-[10px] text-sky-300 max-w-full truncate">
                    <FolderOpen className="w-3 h-3 shrink-0" />
                    <span className="truncate">{src.offlinePath}</span>
                  </div>
                )}

                {src.imageOnlyScan && (
                  <div className="inline-flex items-center gap-1 text-[10px] text-amber-300/90">
                    <FileImage className="w-3 h-3" />
                    <span>Image-only archival scan (linked topically)</span>
                  </div>
                )}
              </div>

              <div className="flex justify-end">
                <a
                  href={src.driveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold border border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] text-[var(--pg-accent-amber)] hover:brightness-110 transition"
                >
                  {isFolder ? (
                    <FolderOpen className="w-3 h-3" />
                  ) : isNotebook ? (
                    <Sparkles className="w-3 h-3" />
                  ) : null}
                  <span>
                    {isFolder ? 'Open Folder' : isNotebook ? 'Open Notebook' : 'Open PDF in Drive'}
                  </span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
