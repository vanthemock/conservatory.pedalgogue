// ============================================================================
// PEDALGOGUE CONSERVATORY — APPENDIX A: EXHAUSTIVE GOOGLE DRIVE LIBRARY DRAWER
// Searchable, discipline-filtered directory of all 70 verified Drive & Notebook
// primary texts with direct course links and instant open-in-Drive pills.
// ============================================================================

import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ExternalLink,
  FileImage,
  FolderOpen,
  Search,
  Sparkles,
  X
} from 'lucide-react';
import {
  DISCIPLINE_LABELS,
  getAllLibrarySources,
  LibraryDiscipline,
  searchLibrarySources
} from '../../theory/guidedReadingLibrary';
import { getCourseById, MmCourseId } from '../../theory/mmDegreeCurriculumGraph';

interface DriveLibraryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onJumpToCourse?: (courseId: MmCourseId) => void;
}

const DISCIPLINES: Array<{ id: 'all' | LibraryDiscipline; label: string }> = [
  { id: 'all', label: 'All Sources' },
  { id: 'pedagogy_cognition', label: 'Pedagogy & Cognition' },
  { id: 'classical_harmony_form', label: 'Classical, Counterpoint & Schenker' },
  { id: 'post_tonal_orchestration', label: 'Post-Tonal & Orchestration' },
  { id: 'jazz_modal_arranging', label: 'Jazz, Modal & Arranging' },
  { id: 'ear_applied_pedal_steel', label: 'Ear Training & Pedal Steel' }
];

export const DriveLibraryDrawer: React.FC<DriveLibraryDrawerProps> = ({
  isOpen,
  onClose,
  onJumpToCourse
}) => {
  const [query, setQuery] = useState('');
  const [discipline, setDiscipline] = useState<'all' | LibraryDiscipline>('all');

  const allSources = useMemo(() => getAllLibrarySources(), []);

  const filtered = useMemo(() => {
    const searched = query.trim() ? searchLibrarySources(query) : allSources;
    if (discipline === 'all') return searched;
    return searched.filter(s => s.discipline === discipline);
  }, [allSources, query, discipline]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Google Drive Theory Library Index"
    >
      <div className="w-full max-w-2xl h-full bg-[var(--pg-bg-main)] border-l border-[var(--pg-border)] flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="px-4 py-3 border-b border-[var(--pg-border)] bg-[var(--pg-bg-card)] flex items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[var(--pg-accent-amber)]" />
              <h2 className="text-sm font-bold text-[var(--pg-text-main)]">
                Appendix A: v2 Offline &amp; Drive Theory Archive ({allSources.length} Verified Texts)
              </h2>
            </div>
            <p className="text-[11px] text-[var(--pg-text-muted)] mt-0.5">
              Tagged with offline iPad folder paths (<span className="font-mono">Folder / Filename</span>) alongside Google Drive links &amp; Notebooks.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Library Drawer"
            className="p-2 rounded-lg border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] hover:bg-[var(--pg-bg-elevated)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Discipline Filter Bar */}
        <div className="p-3 border-b border-[var(--pg-border)] bg-[var(--pg-bg-card)] space-y-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--pg-text-muted)]" />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search by book, author, topic, or course (e.g. Barry Harris, Schenker, THEO_101)..."
              className="w-full pl-8 pr-3 py-2 rounded-lg text-xs border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] text-[var(--pg-text-main)] focus:outline-none focus:border-[var(--pg-border-accent)]"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {DISCIPLINES.map(d => (
              <button
                key={d.id}
                type="button"
                onClick={() => setDiscipline(d.id)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition ${
                  discipline === d.id
                    ? 'border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] text-[var(--pg-accent-amber)]'
                    : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] text-[var(--pg-text-muted)] hover:text-[var(--pg-text-main)]'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>

        {/* Source List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          <div className="text-[11px] text-[var(--pg-text-muted)] px-1">
            Showing <strong>{filtered.length}</strong> of {allSources.length} resources
          </div>

          {filtered.map(src => (
            <div
              key={src.id}
              className="rounded-xl border border-[var(--pg-border)] bg-[var(--pg-bg-card)] p-3 space-y-2"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--pg-text-muted)]">
                      {DISCIPLINE_LABELS[src.discipline]}
                    </span>
                    {src.isV2Addition && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 font-mono text-[9.5px] font-bold">
                        v2 Addition
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-bold text-[var(--pg-text-main)]">{src.title}</div>
                  <div className="text-[11px] text-[var(--pg-accent-amber)]">{src.author}</div>
                  {src.offlinePath && (
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--pg-bg-recessed)] border border-[var(--pg-border)] font-mono text-[10px] text-sky-300 max-w-full truncate">
                      <FolderOpen className="w-3 h-3 shrink-0" />
                      <span className="truncate">Offline iPad: {src.offlinePath}</span>
                    </div>
                  )}
                </div>

                <a
                  href={src.driveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border border-[var(--pg-border-accent)] bg-[var(--pg-accent-wash)] text-[var(--pg-accent-amber)] hover:brightness-110"
                >
                  {src.kind === 'folder' ? (
                    <FolderOpen className="w-3.5 h-3.5" />
                  ) : src.kind === 'notebook' ? (
                    <Sparkles className="w-3.5 h-3.5" />
                  ) : null}
                  <span>
                    {src.kind === 'folder'
                      ? 'Folder'
                      : src.kind === 'notebook'
                      ? 'Notebook'
                      : 'Open PDF'}
                  </span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <p className="text-[11px] text-[var(--pg-text-muted)] leading-relaxed">
                {src.coverageSummary}
              </p>

              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {src.imageOnlyScan && (
                  <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-500/30 text-amber-300">
                    <FileImage className="w-3 h-3" /> Image-only scan
                  </span>
                )}
                {src.relatedCourses.map(cid => {
                  const course = getCourseById(cid);
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => {
                        onJumpToCourse?.(cid);
                        onClose();
                      }}
                      className="text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] hover:border-[var(--pg-border-accent)] text-[var(--pg-text-main)]"
                      title={course?.title || cid}
                    >
                      {course?.code || cid}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
