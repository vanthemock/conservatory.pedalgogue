import React from 'react';
import { Check, Copy, Download, Share2, X } from 'lucide-react';

interface ShareStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  shareUrl: string;
  onDownloadBackupJson: () => void;
}

/**
 * Clean Bandstand Share Modal displaying the compressed `#studio=` link
 * (with Nashville Chart + Tab + Copedent payload), copy button, visual digest badge,
 * and 1-click JSON snapshot download.
 */
export const ShareStudioModal: React.FC<ShareStudioModalProps> = ({
  isOpen,
  onClose,
  shareUrl,
  onDownloadBackupJson
}) => {
  const [copied, setCopied] = React.useState(false);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard
      ?.writeText(shareUrl)
      .then(() => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      })
      .catch(() => {});
  };

  // Deterministic visual 21x21 Bandstand fingerprint matrix derived from hash bytes
  const matrixCells = React.useMemo(() => {
    const token = shareUrl.split('#studio=')[1] || shareUrl;
    const size = 21;
    const cells: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));
    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          cells[r0 + r][c0 + c] = isBorder || isCenter;
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (
          (r < 8 && c < 8) ||
          (r < 8 && c >= size - 8) ||
          (r >= size - 8 && c < 8)
        ) {
          continue;
        }
        const ch = token.charCodeAt((r * size + c) % Math.max(1, token.length)) || 0;
        cells[r][c] = ((ch + r * 3 + c * 5) % 2) === 0;
      }
    }
    return cells;
  }, [shareUrl]);

  return (
    <div
      data-testid="share-studio-modal"
      className="fixed inset-0 z-[9990] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 font-ui"
      onClick={onClose}
    >
      <div
        className="luthier-popover w-full max-w-md p-4 sm:p-5 space-y-3.5 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2 pb-2 border-b" style={{ borderColor: 'var(--pg-border)' }}>
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-amber-400" />
            <h2 className="font-display text-base font-semibold" style={{ color: 'var(--pg-text-main)' }}>
              Share Studio &amp; Chart State
            </h2>
          </div>
          <button type="button" onClick={onClose} className="luthier-btn h-8 w-8 p-0" aria-label="Close Share Modal">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-4">
          <div className="p-2 rounded-lg bg-white shrink-0 shadow">
            <svg viewBox="0 0 21 21" className="w-24 h-24 shape-rendering-crispEdges" aria-hidden="true">
              <rect width="21" height="21" fill="#ffffff" />
              {matrixCells.map((row, r) =>
                row.map((on, c) =>
                  on ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0f172a" /> : null
                )
              )}
            </svg>
          </div>
          <div className="space-y-1.5 text-xs font-mono">
            <div className="font-bold text-amber-300">Deflate-Compressed Bandstand Link</div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Includes your active Copedent, Neck fret/pedals, Progression, Tab Score, and Nashville Chart ({shareUrl.length} chars).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            readOnly
            value={shareUrl}
            aria-label="Shareable Studio URL"
            className="flex-1 p-2 rounded-lg bg-slate-950 border border-slate-700 font-mono text-[11px] text-sky-300 select-all"
          />
          <button
            type="button"
            data-testid="share-modal-copy-btn"
            onClick={handleCopy}
            className="luthier-btn-brass px-3 py-2 text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: 'var(--pg-border)' }}>
          <button
            type="button"
            data-testid="share-modal-backup-btn"
            onClick={onDownloadBackupJson}
            className="luthier-btn px-3 py-1.5 text-xs text-emerald-300 inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Full Studio (.json)</span>
          </button>
          <button type="button" onClick={onClose} className="luthier-btn px-3 py-1.5 text-xs">
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
