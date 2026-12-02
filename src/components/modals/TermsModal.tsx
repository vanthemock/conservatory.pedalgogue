import React from 'react';

interface TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TermsModal: React.FC<TermsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9990] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="bg-slate-900 text-slate-100 rounded-2xl overflow-hidden border border-amber-600/50 max-w-lg w-full shadow-2xl">
        <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-950 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-amber-400 font-bold">⚖️</span>
            <h2 className="text-base font-extrabold text-white">Terms of Use &amp; Disclaimer</h2>
          </div>
          <button
            type="button"
            data-testid="modal-close-btn"
            aria-label="Close modal"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center text-lg font-bold leading-none shrink-0 cursor-pointer"
          >
            &times;
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs text-slate-300 leading-relaxed">
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-sky-400 mb-1">
              Permitted Use
            </h3>
            <p>
              Pedalgogue is provided free for personal, non-commercial, and educational reference.
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-400 mb-1">
              Intellectual Property
            </h3>
            <p>
              All layout, custom code, diagrams, and application logic are the property of Mick Holdsworth. Unauthorized copying, commercial redistribution, or re-hosting of this source code without explicit written consent is strictly prohibited.
            </p>
          </div>

          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-rose-400 mb-1">
              Disclaimer of Warranty (&quot;As-Is&quot;)
            </h3>
            <p>
              &quot;Pedalgogue is provided &apos;as is&apos; without warranty of any kind, express or implied. In no event shall the author be liable for any claim, damages, or other liability arising from the use of or inability to use this software.&quot;
            </p>
          </div>
        </div>

        <div className="px-5 py-3 border-t border-slate-800 bg-slate-950 flex items-center justify-between text-[11px] text-slate-400">
          <span>© 2026 Mick Holdsworth. All rights reserved.</span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-extrabold text-white shadow cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
