import React from 'react';
import { TabWriterState, NeckType } from '../../types/pedalSteel';
import {
  PedalSteelGuitar,
  formatAsciiTabString,
  formatTabNoteCell,
  getStepRhythmCode
} from '../../utils/musicTheory';
import {
  StaffClefMode,
  convertTabStepsToEngravedBeats
} from '../../utils/notationEngravingEngine';
import { StandardStaffEngraver } from '../StandardStaffEngraver';

interface PrintSheetModalProps {
  isOpen: boolean;
  onClose: () => void;
  neck: NeckType;
  psg: PedalSteelGuitar;
  tabState: TabWriterState;
}

export const PrintSheetModal: React.FC<PrintSheetModalProps> = ({
  isOpen,
  onClose,
  neck,
  psg,
  tabState
}) => {
  const [clefMode, setClefMode] = React.useState<StaffClefMode>('grand');
  const [showEngravedStaff, setShowEngravedStaff] = React.useState<boolean>(true);
  const [showSynchronizedTab, setShowSynchronizedTab] = React.useState<boolean>(true);
  const [showAsciiTab, setShowAsciiTab] = React.useState<boolean>(false);
  const [showCopedent, setShowCopedent] = React.useState<boolean>(true);
  const sheetRef = React.useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const asciiTab = formatAsciiTabString(tabState.steps, psg, Boolean(tabState.rhythmEnabled));
  const numStrings = psg.notes.length;
  const engravedConversion = convertTabStepsToEngravedBeats(tabState.steps, numStrings);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadHtml = () => {
    const innerMarkup = sheetRef.current ? sheetRef.current.innerHTML : `<pre>${asciiTab}</pre>`;
    const fullDoc = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${tabState.title} — Grand Staff & Pedal Steel Tab Score</title><style>body{font-family:ui-sans-serif,system-ui,-apple-system,sans-serif;padding:28px;max-width:1060px;margin:0 auto;color:#0f172a;background:#ffffff;}pre{background:#f8fafc;border:1px solid #cbd5e1;padding:12px;border-radius:6px;font-size:12px;line-height:1.4;font-family:monospace;overflow-x:auto;}table{width:100%;border-collapse:collapse;font-family:monospace;font-size:11px;}th,td{border:1px solid #cbd5e1;padding:4px;text-align:center;}@media print{body{padding:0;}}</style></head><body>${innerMarkup}<script>window.onload=function(){window.print();};<\/script></body></html>`;
    const blob = new Blob([fullDoc], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tabState.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-grand-staff-score.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 print-container">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="no-print px-5 py-3.5 border-b border-slate-800 bg-slate-950 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-extrabold text-white">
              🖨️ Publication Grand Staff (Treble + Bass), Tablature &amp; Copedent Score
            </h2>
            <p className="text-[11px] text-slate-400">
              Export or print full Sibelius-grade Grand Staff notation synchronized with {numStrings}-string Pedal Steel Tablature.
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap font-mono">
            <div className="inline-flex rounded bg-slate-900 p-0.5 border border-slate-700 text-[10.5px]">
              {([
                { id: 'grand', label: 'Grand Staff (𝄞+𝄢)' },
                { id: 'treble', label: 'Treble (𝄞)' },
                { id: 'bass', label: 'Bass (𝄢)' }
              ] as const).map(c => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setClefMode(c.id)}
                  className={`px-2 py-1 rounded font-bold cursor-pointer ${
                    clefMode === c.id ? 'bg-sky-600 text-white' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setShowEngravedStaff(v => !v)}
              className={`px-2 py-1 rounded border text-[10.5px] font-bold cursor-pointer ${
                showEngravedStaff
                  ? 'bg-emerald-700/80 text-white border-emerald-500'
                  : 'bg-slate-900 text-slate-400 border-slate-700'
              }`}
            >
              Staff: {showEngravedStaff ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => setShowSynchronizedTab(v => !v)}
              className={`px-2 py-1 rounded border text-[10.5px] font-bold cursor-pointer ${
                showSynchronizedTab
                  ? 'bg-emerald-700/80 text-white border-emerald-500'
                  : 'bg-slate-900 text-slate-400 border-slate-700'
              }`}
            >
              Engraved Tab: {showSynchronizedTab ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => setShowAsciiTab(v => !v)}
              className={`px-2 py-1 rounded border text-[10.5px] font-bold cursor-pointer ${
                showAsciiTab
                  ? 'bg-emerald-700/80 text-white border-emerald-500'
                  : 'bg-slate-900 text-slate-400 border-slate-700'
              }`}
            >
              ASCII: {showAsciiTab ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              onClick={() => setShowCopedent(v => !v)}
              className={`px-2 py-1 rounded border text-[10.5px] font-bold cursor-pointer ${
                showCopedent
                  ? 'bg-emerald-700/80 text-white border-emerald-500'
                  : 'bg-slate-900 text-slate-400 border-slate-700'
              }`}
            >
              Copedent: {showCopedent ? 'ON' : 'OFF'}
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="px-3 py-1.5 rounded bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white shadow cursor-pointer"
            >
              PRINT / SAVE PDF
            </button>
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-amber-300 cursor-pointer"
            >
              EXPORT .HTML
            </button>
            <button
              type="button"
              onClick={onClose}
              className="text-2xl text-slate-400 hover:text-white px-1 leading-none cursor-pointer"
            >
              &times;
            </button>
          </div>
        </div>

        <div ref={sheetRef} className="p-6 overflow-y-auto bg-white text-slate-900 flex-1 space-y-5">
          {/* Score Header */}
          <div className="border-b-2 border-slate-900 pb-3 flex justify-between items-end flex-wrap gap-2">
            <div>
              <h1 className="text-2xl font-black m-0 text-slate-950">{tabState.title}</h1>
              <div className="text-xs text-slate-600 mt-1">
                Neck: <strong>{neck.toUpperCase()}</strong> • Meter: <strong>{tabState.timeSig}</strong> • Tempo: <strong>{tabState.bpm} BPM</strong> • Layout: <strong>{clefMode === 'grand' ? 'Grand Staff (Treble + Bass)' : clefMode === 'treble' ? 'Treble Clef' : 'Bass Clef'}</strong>
              </div>
            </div>
            <div className="text-xs text-slate-500 font-mono">
              Pedalgogue Grand Staff &amp; Tab Score • {new Date().toLocaleDateString()}
            </div>
          </div>

          {/* Publication Engraved Grand Staff / Standard Staff */}
          {showEngravedStaff && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                {clefMode === 'grand'
                  ? 'Standard Musical Notation — Grand Staff (Treble & Bass Clef)'
                  : clefMode === 'treble'
                  ? 'Standard Musical Notation — Treble Clef'
                  : 'Standard Musical Notation — Bass Clef'}
              </div>
              <StandardStaffEngraver
                beats={engravedConversion.beats}
                psg={psg}
                timeSig={tabState.timeSig || '4/4'}
                keySignatureRoot={tabState.keySignature || 'C'}
                clefMode={clefMode}
                paperMode={true}
                interactive={false}
                selectedBeatIdx={-1}
                activeBeatIdx={-1}
              />
            </div>
          )}

          {/* Synchronized Publication Engraved Tablature Grid */}
          {showSynchronizedTab && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                Synchronized {numStrings}-String Pedal Steel Tablature
              </div>
              <div className="overflow-x-auto border border-slate-300 rounded-lg bg-white p-3">
                <div className="inline-flex items-stretch min-w-full font-mono text-xs text-slate-900">
                  <div className="pr-3 mr-1 border-r-2 border-slate-400 flex flex-col shrink-0">
                    <div className="h-5 flex items-center justify-end text-[9px] font-bold text-slate-500">
                      CHORD
                    </div>
                    <div className="h-5 flex items-center justify-end border-b border-slate-300 mb-0.5 text-[9px] font-bold text-slate-600">
                      RHYTHM
                    </div>
                    {Array.from({ length: numStrings }, (_, s) => (
                      <div key={s} className="h-5 flex items-center justify-end gap-1.5 text-[10px] font-bold text-slate-700 border-b border-slate-200/70">
                        <span className="text-slate-500">S{s + 1}</span>
                        <span className="w-7 text-right">{psg.notes[s]}</span>
                      </div>
                    ))}
                  </div>

                  {tabState.steps.map((step, idx) => (
                    <div
                      key={idx}
                      className={`px-2 flex flex-col border-r ${
                        step.type === 'bar' ? 'border-slate-800 bg-slate-100/60' : 'border-slate-200'
                      }`}
                    >
                      <div className="h-5 flex items-center justify-center font-bold text-[10.5px] text-slate-900">
                        {step.chordLabel || ''}
                      </div>
                      <div className="h-5 flex items-center justify-center border-b border-slate-300 mb-0.5 text-[9.5px] font-bold text-slate-600">
                        {step.type === 'bar' ? '|' : getStepRhythmCode(step)}
                      </div>
                      {Array.from({ length: numStrings }, (_, s) => {
                        const n = step.notes?.[s];
                        return (
                          <div key={s} className="h-5 flex items-center justify-center border-b border-slate-200/70">
                            {step.type === 'bar' ? (
                              <span className="text-slate-700 font-bold">|</span>
                            ) : step.type === 'rest' ? (
                              s === 4 ? (
                                <span className="px-1 rounded bg-slate-200 text-slate-800 text-[9.5px] font-bold">Rest</span>
                              ) : (
                                <span className="text-slate-300">·</span>
                              )
                            ) : n ? (
                              <span className="px-1 rounded bg-slate-900 text-white font-bold text-[10.5px]">
                                {formatTabNoteCell(n)}
                              </span>
                            ) : (
                              <span className="text-slate-300">·</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Optional Plain-Text ASCII Tab */}
          {showAsciiTab && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                Plain-Text ASCII Tablature
              </div>
              <pre className="font-mono text-xs leading-relaxed bg-slate-50 border border-slate-300 rounded-lg p-4 overflow-x-auto text-slate-900">
                {asciiTab}
              </pre>
            </div>
          )}

          {/* Active Copedent Reference Table */}
          {showCopedent && (
            <div className="pt-3 border-t border-slate-200">
              <div className="text-xs font-bold uppercase text-slate-700 mb-2">
                Active {neck.toUpperCase()} Copedent Reference (Pulls)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full border-collapse font-mono text-[11px]">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="border border-slate-300 p-1 text-left">Mech</th>
                      {psg.notes.map((n, i) => (
                        <th key={i} className="border border-slate-300 p-1 text-center">
                          S{i + 1}<br /><span className="text-[9px] font-normal">{n}</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(psg.copedentData.mechanisms || {}).map(([mName, pulls]) => (
                      <tr key={mName}>
                        <td className="border border-slate-300 p-1 font-bold">{mName}</td>
                        {Array.from({ length: psg.notes.length }, (_, sIdx) => {
                          const val = pulls[sIdx] || 0;
                          return (
                            <td
                              key={sIdx}
                              className={`border border-slate-300 p-1 text-center ${
                                val !== 0 ? 'font-bold bg-sky-50 text-slate-900' : 'text-slate-400'
                              }`}
                            >
                              {val > 0 ? `+${val}` : val < 0 ? `${val}` : '·'}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
