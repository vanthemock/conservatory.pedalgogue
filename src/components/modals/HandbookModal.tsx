import React, { useEffect, useMemo, useState } from 'react';
import {
  CanonicalOnboardingModeId,
  PG_PLAIN_ENGLISH_GLOSSARY,
  PG_USER_MANUAL_CHAPTERS,
} from '../../utils/onboardingAndTooltips';
import { PG_VERSION_MANIFEST } from '../../constants/versionManifest';

interface HandbookModalProps {
  isOpen?: boolean;
  onClose: () => void;
  initialChapterId?: string | null;
  onReplayModeSplash?: (modeId: CanonicalOnboardingModeId) => void;
  onJumpToMode?: (modeId: CanonicalOnboardingModeId) => void;
  onRestoreWelcomeTip?: () => void;
}

export const HandbookModal: React.FC<HandbookModalProps> = ({
  isOpen = true,
  onClose,
  initialChapterId,
  onReplayModeSplash,
  onJumpToMode,
}) => {
  const [activeTabId, setActiveTabId] = useState<string>(() => {
    if (
      initialChapterId &&
      (PG_USER_MANUAL_CHAPTERS.some((c) => c.id === initialChapterId) ||
        initialChapterId === 'glossary')
    ) {
      return initialChapterId;
    }
    return 'basics';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [tipsResetBanner, setTipsResetBanner] = useState(false);

  useEffect(() => {
    if (
      initialChapterId &&
      (PG_USER_MANUAL_CHAPTERS.some((c) => c.id === initialChapterId) ||
        initialChapterId === 'glossary')
    ) {
      setActiveTabId(initialChapterId);
    }
  }, [initialChapterId]);

  const activeChapter = useMemo(
    () => PG_USER_MANUAL_CHAPTERS.find((c) => c.id === activeTabId) || PG_USER_MANUAL_CHAPTERS[0],
    [activeTabId]
  );

  const filteredGlossary = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return PG_PLAIN_ENGLISH_GLOSSARY;
    return PG_PLAIN_ENGLISH_GLOSSARY.filter(
      (item) =>
        item.term.toLowerCase().includes(q) ||
        item.plainEnglish.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const handleResetSplashTips = () => {
    try {
      localStorage.removeItem('pg_splash_mute_all');
      const modes: CanonicalOnboardingModeId[] = [
        'chords',
        'scales',
        'grips',
        'progression',
        'drills',
        'trainer',
        'chart-writer',
        'tab-writer',
      ];
      modes.forEach((m) => localStorage.removeItem('pg_splash_seen_' + m));
      setTipsResetBanner(true);
      window.setTimeout(() => setTipsResetBanner(false), 2400);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      id="handbookModal"
      data-testid="handbook-modal"
      className="fixed inset-0 bg-black/85 backdrop-blur-md z-[9990] flex items-center justify-center p-2 sm:p-4 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))] animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-6xl shadow-2xl overflow-hidden flex flex-col h-[88dvh] max-h-[860px]">
        {/* Header */}
        <div className="bg-slate-950 px-4 sm:px-6 py-3.5 border-b border-slate-800 flex flex-wrap justify-between items-center gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-400 font-black text-base shadow-inner">
              ?
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-white tracking-tight flex items-center gap-2 flex-wrap">
                <span>Pedalgogue Player&apos;s Guide</span>
                <span
                  data-testid="handbook-version-badge"
                  className="text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                  title={`${PG_VERSION_MANIFEST.releaseTitle} (${PG_VERSION_MANIFEST.updatedAt})`}
                >
                  v{PG_VERSION_MANIFEST.version}
                </span>
                <span className="text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                  10 Plain-English Chapters
                </span>
              </h2>
              <p className="text-[11px] text-slate-400">
                Practical, musician-to-musician guide to every tool, button, and pedal steel concept.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetSplashTips}
              data-testid="handbook-reset-tips-btn"
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-[11px] font-bold transition-colors cursor-pointer"
            >
              {tipsResetBanner ? '✓ Startup Tips Re-Enabled' : 'Re-enable Startup Tips'}
            </button>
            <button
              type="button"
              onClick={onClose}
              data-testid="handbook-close-btn"
              aria-label="Close Player's Guide"
              className="min-w-[44px] min-h-[44px] px-2.5 flex items-center justify-center gap-1 rounded-xl bg-slate-800 hover:bg-rose-600/85 border border-slate-600 text-slate-100 font-bold text-xs transition-colors cursor-pointer shrink-0"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              <span className="hidden sm:inline">Close</span>
            </button>
          </div>
        </div>

        {/* Body Layout: Left Chapter Rail + Right Content Reader */}
        <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
          {/* Chapter Navigation Sidebar / Wrap-Safe Top Strip on Mobile */}
          <nav
            aria-label="Player's Guide Chapters"
            className="w-full md:w-64 bg-slate-950/80 border-b md:border-b-0 md:border-r border-slate-800 p-2.5 flex flex-wrap md:flex-col gap-1 overflow-y-auto shrink-0 max-h-40 md:max-h-none"
          >
            {PG_USER_MANUAL_CHAPTERS.map((chap) => {
              const isActive = activeTabId === chap.id;
              return (
                <button
                  key={chap.id}
                  type="button"
                  data-testid={`handbook-chapter-tab-${chap.id}`}
                  onClick={() => setActiveTabId(chap.id)}
                  className={`text-left px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-between gap-2 cursor-pointer ${
                    isActive
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm'
                      : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <span className="truncate">{chap.shortTitle}</span>
                  {chap.associatedModeId && (
                    <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-800/90 text-slate-400 shrink-0">
                      Mode
                    </span>
                  )}
                </button>
              );
            })}

            <div className="w-full h-px bg-slate-800/80 my-1 hidden md:block" />

            <button
              type="button"
              data-testid="handbook-chapter-tab-glossary"
              onClick={() => setActiveTabId('glossary')}
              className={`text-left px-3 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-between gap-2 cursor-pointer ${
                activeTabId === 'glossary'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200 border border-transparent'
              }`}
            >
              <span>Plain-English Glossary</span>
              <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-950 text-emerald-300 border border-emerald-500/30">
                A–Z
              </span>
            </button>
          </nav>

          {/* Main Reader Pane */}
          <div className="flex-1 p-4 sm:p-6 overflow-y-auto text-slate-300 space-y-6 leading-relaxed">
            {activeTabId === 'glossary' ? (
              <div className="space-y-5" data-testid="handbook-glossary-view">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
                  <div>
                    <h3 className="text-xl font-black text-white">
                      Built-In Plain-English Music &amp; Steel Glossary
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Every jazz, harmony, notation, and pedal steel term translated into everyday playing language.
                    </p>
                  </div>
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter terms (e.g. Drop 2, Sweetened, Pickup)..."
                    data-testid="handbook-glossary-search"
                    className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 w-full sm:w-72"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {filteredGlossary.map((item) => (
                    <div
                      key={item.term}
                      className="bg-slate-950/90 border border-slate-800 rounded-xl p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-amber-400 text-sm">{item.term}</span>
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {item.category}
                        </span>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{item.plainEnglish}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-6" data-testid={`handbook-chapter-content-${activeChapter.id}`}>
                {/* Chapter Title Banner */}
                <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 sm:p-5 flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1 max-w-2xl">
                    <div className="text-[10px] font-black uppercase tracking-widest text-amber-400">
                      Chapter {activeChapter.chapterNumber} of {PG_USER_MANUAL_CHAPTERS.length}
                    </div>
                    <h3 className="text-lg sm:text-xl font-black text-white">
                      {activeChapter.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-400">{activeChapter.subtitle}</p>
                  </div>

                  {activeChapter.associatedModeId && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {onReplayModeSplash && (
                        <button
                          type="button"
                          data-testid={`handbook-replay-splash-${activeChapter.associatedModeId}`}
                          onClick={() => {
                            onClose();
                            onReplayModeSplash(activeChapter.associatedModeId!);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 text-xs font-bold transition-colors cursor-pointer"
                        >
                          Show 3-Step Splash Card
                        </button>
                      )}
                      {onJumpToMode && (
                        <button
                          type="button"
                          data-testid={`handbook-jump-mode-${activeChapter.associatedModeId}`}
                          onClick={() => {
                            onJumpToMode(activeChapter.associatedModeId!);
                            onClose();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 text-xs font-bold transition-colors cursor-pointer"
                        >
                          Open Mode ➔
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Narrative Sections */}
                <div className="space-y-5">
                  {activeChapter.sections.map((sec, idx) => (
                    <section
                      key={idx}
                      className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-4 space-y-2.5"
                    >
                      <h4 className="text-sm sm:text-base font-extrabold text-amber-300">
                        {sec.heading}
                      </h4>
                      {sec.paragraphs?.map((p, pIdx) => (
                        <p key={pIdx} className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                          {p}
                        </p>
                      ))}
                      {sec.bullets && sec.bullets.length > 0 && (
                        <ul className="space-y-1.5 pt-1">
                          {sec.bullets.map((b, bIdx) => (
                            <li
                              key={bIdx}
                              className="text-xs sm:text-sm text-slate-300 flex items-start gap-2"
                            >
                              <span className="text-amber-400 font-bold mt-0.5">•</span>
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>
                  ))}
                </div>

                {/* "What the Buttons Mean" Decoder Table */}
                <div className="bg-slate-950/90 border border-slate-800 rounded-xl overflow-hidden">
                  <div className="px-4 py-2.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between">
                    <h4 className="text-xs font-black uppercase tracking-wider text-amber-400">
                      What the Buttons Mean — Plain-English Decoder
                    </h4>
                    <span className="text-[11px] text-slate-400">
                      Hover or touch-and-hold any button in the app for live tooltips
                    </span>
                  </div>
                  <div className="divide-y divide-slate-800/80">
                    {activeChapter.decoderTable.map((row, rIdx) => (
                      <div
                        key={rIdx}
                        className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4"
                      >
                        <div className="sm:w-56 shrink-0">
                          <code className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-amber-300 font-mono text-xs font-bold">
                            {row.control}
                          </code>
                        </div>
                        <div className="text-xs sm:text-sm text-slate-300">{row.meaning}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Prev / Next Chapter Footer Navigation */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                  {activeChapter.chapterNumber > 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setActiveTabId(
                          PG_USER_MANUAL_CHAPTERS[activeChapter.chapterNumber - 2].id
                        )
                      }
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                    >
                      ← Ch {activeChapter.chapterNumber - 1}:{' '}
                      {PG_USER_MANUAL_CHAPTERS[activeChapter.chapterNumber - 2].shortTitle.replace(
                        /^Ch \d+ · /,
                        ''
                      )}
                    </button>
                  ) : (
                    <div />
                  )}

                  {activeChapter.chapterNumber < PG_USER_MANUAL_CHAPTERS.length ? (
                    <button
                      type="button"
                      onClick={() =>
                        setActiveTabId(PG_USER_MANUAL_CHAPTERS[activeChapter.chapterNumber].id)
                      }
                      className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold cursor-pointer"
                    >
                      Next: Ch {activeChapter.chapterNumber + 1} ·{' '}
                      {PG_USER_MANUAL_CHAPTERS[activeChapter.chapterNumber].shortTitle.replace(
                        /^Ch \d+ · /,
                        ''
                      )}{' '}
                      ➔
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setActiveTabId('glossary')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold cursor-pointer"
                    >
                      Open Plain-English Glossary ➔
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
