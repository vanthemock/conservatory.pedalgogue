import React from 'react';
import { Trash2 } from 'lucide-react';
import { CopedentData, NeckType } from '../../types/pedalSteel';
import { COPEDENT_PRESETS } from '../../constants/copedents';

interface CopedentStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  neck: NeckType;
  copedentData: CopedentData;
  copedentMap?: Record<NeckType, CopedentData>;
  onSaveCopedent: (neck: NeckType, data: CopedentData) => void;
  onResetCopedent: (neck: NeckType) => void;
}

const DEFAULT_FALLBACK_STRINGS = ['E4', 'C4', 'A3', 'G3', 'E3', 'C3', 'A2', 'G2', 'E2', 'C2', 'A1', 'F1'];

export const CopedentStudioModal: React.FC<CopedentStudioModalProps> = ({
  isOpen,
  onClose,
  neck: initialNeck,
  copedentData,
  copedentMap,
  onSaveCopedent,
  onResetCopedent
}) => {
  const [modalNeck, setModalNeck] = React.useState<NeckType>(initialNeck);
  const [openStrings, setOpenStrings] = React.useState<string[]>([]);
  const [mechanisms, setMechanisms] = React.useState<Record<string, number[]>>({});
  const [jsonText, setJsonText] = React.useState<string>('');
  const [toastMsg, setToastMsg] = React.useState<string | null>(null);

  React.useEffect(() => {
    setModalNeck(initialNeck);
  }, [initialNeck]);

  React.useEffect(() => {
    if (!isOpen) return;
    const sourceData = copedentMap?.[modalNeck] || copedentData;
    setOpenStrings([...sourceData.openStrings]);
    setMechanisms(JSON.parse(JSON.stringify(sourceData.mechanisms || {})));
    setJsonText(JSON.stringify(sourceData, null, 2));
  }, [isOpen, copedentData, copedentMap, modalNeck]);

  if (!isOpen) return null;

  const isLapNeck = modalNeck === 'lap';

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2000);
  };

  const numStrings = openStrings.length;

  const handleStringCountChange = (nextCount: number) => {
    const clamped = Math.max(4, Math.min(12, nextCount));
    if (clamped === openStrings.length) return;
    let nextOpen: string[];
    if (clamped < openStrings.length) {
      nextOpen = openStrings.slice(0, clamped);
    } else {
      nextOpen = [...openStrings];
      while (nextOpen.length < clamped) {
        nextOpen.push(DEFAULT_FALLBACK_STRINGS[nextOpen.length] || 'C2');
      }
    }
    const nextMechs: Record<string, number[]> = {};
    Object.entries(mechanisms).forEach(([k, arr]) => {
      if (clamped < arr.length) {
        nextMechs[k] = arr.slice(0, clamped);
      } else {
        const padded = [...arr];
        while (padded.length < clamped) padded.push(0);
        nextMechs[k] = padded;
      }
    });
    setOpenStrings(nextOpen);
    setMechanisms(nextMechs);
    setJsonText(
      JSON.stringify(
        {
          openStrings: nextOpen,
          mechanisms: nextMechs,
          splits: (copedentMap?.[modalNeck] || copedentData).splits || []
        },
        null,
        2
      )
    );
  };

  const handleOpenStringChange = (idx: number, val: string) => {
    const next = [...openStrings];
    next[idx] = val;
    setOpenStrings(next);
  };

  const handleMechNameChange = (oldName: string, newName: string) => {
    if (oldName === newName || !newName) return;
    const next: Record<string, number[]> = {};
    Object.keys(mechanisms).forEach(k => {
      if (k === oldName) next[newName] = mechanisms[oldName];
      else next[k] = mechanisms[k];
    });
    setMechanisms(next);
  };

  const handleMechOffsetChange = (mName: string, strIdx: number, val: number) => {
    const nextArr = [...(mechanisms[mName] || new Array(numStrings).fill(0))];
    nextArr[strIdx] = val;
    setMechanisms({ ...mechanisms, [mName]: nextArr });
  };

  const handleAddMech = () => {
    const prefix = isLapNeck ? 'Pull' : 'P';
    const newName = `${prefix}${Object.keys(mechanisms).length + 1}`;
    setMechanisms({
      ...mechanisms,
      [newName]: new Array(numStrings).fill(0)
    });
  };

  const handleDeleteMech = (mName: string) => {
    const next = { ...mechanisms };
    delete next[mName];
    setMechanisms(next);
  };

  const handleSave = () => {
    const sourceData = copedentMap?.[modalNeck] || copedentData;
    const cleanData: CopedentData = {
      openStrings: openStrings.map(s => s.trim() || 'C3'),
      mechanisms,
      splits: sourceData.splits || []
    };
    onSaveCopedent(modalNeck, cleanData);
    showToast(isLapNeck ? 'Saved Custom Lap Steel Tuning!' : `Saved ${modalNeck.toUpperCase()} Copedent!`);
    onClose();
  };

  const handlePresetChange = (presetKey: string) => {
    const p = COPEDENT_PRESETS[presetKey];
    if (p) {
      setOpenStrings([...p.data.openStrings]);
      setMechanisms(JSON.parse(JSON.stringify(p.data.mechanisms)));
      setJsonText(JSON.stringify(p.data, null, 2));
      showToast(`Loaded ${p.label}`);
    }
  };

  const handleImportJson = () => {
    try {
      const parsed = JSON.parse(jsonText);
      if (Array.isArray(parsed.openStrings) && parsed.mechanisms) {
        setOpenStrings([...parsed.openStrings]);
        setMechanisms(parsed.mechanisms);
        showToast(isLapNeck ? 'Imported Tuning JSON!' : 'Imported Copedent JSON!');
      } else {
        showToast('Invalid JSON structure');
      }
    } catch (e) {
      showToast('JSON Parse Error');
    }
  };

  const handleCopyJson = () => {
    navigator.clipboard?.writeText(jsonText).then(() => {
      showToast('Copied JSON to Clipboard!');
    }).catch(() => {});
  };

  const presetsForNeck = Object.entries(COPEDENT_PRESETS).filter(([, p]) => p.neck === modalNeck);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-6">
      <div className="bg-slate-900 border border-sky-500/40 rounded-2xl shadow-[0_0_40px_rgba(14,165,233,0.2)] w-full max-w-4xl max-h-[92dvh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-3.5 sm:px-5 py-3 sm:py-3.5 border-b border-slate-800 bg-slate-950 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-3">
            <h2 className="text-base font-extrabold text-white" data-testid="copedent-studio-modal-title">
              {isLapNeck ? 'Tuning' : 'Copedent'}
            </h2>
            <div className="inline-flex rounded-lg bg-slate-800 p-0.5 border border-slate-700">
              <button
                type="button"
                onClick={() => setModalNeck('c6')}
                className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${
                  modalNeck === 'c6' ? 'bg-sky-600 text-white' : 'text-slate-300'
                }`}
              >
                C6
              </button>
              <button
                type="button"
                onClick={() => setModalNeck('e9')}
                className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${
                  modalNeck === 'e9' ? 'bg-sky-600 text-white' : 'text-slate-300'
                }`}
              >
                E9
              </button>
              <button
                type="button"
                onClick={() => setModalNeck('u12')}
                className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${
                  modalNeck === 'u12' ? 'bg-sky-600 text-white' : 'text-slate-300'
                }`}
              >
                U12
              </button>
              <button
                type="button"
                data-testid="studio-modal-neck-lap"
                onClick={() => setModalNeck('lap')}
                className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${
                  modalNeck === 'lap' ? 'bg-emerald-600 text-white' : 'text-slate-300'
                }`}
              >
                Lap
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto min-w-0">
            <select
              value=""
              onChange={e => handlePresetChange(e.target.value)}
              className="p-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-sky-300 font-semibold min-w-0 flex-1 sm:flex-none sm:max-w-[260px]"
            >
              <option value="">
                {isLapNeck ? '— Load Lap Steel / Dobro Tuning —' : '— Load Artist Preset —'}
              </option>
              {presetsForNeck.map(([k, p]) => (
                <option key={k} value={k}>
                  {p.label}
                </option>
              ))}
            </select>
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
        </div>

        {/* Body */}
        <div className="p-3.5 sm:p-5 overflow-y-auto studio-scroll space-y-4 flex-1">
          {toastMsg && (
            <div className="fixed bottom-5 right-5 z-50 pointer-events-none px-4 py-2.5 rounded-xl bg-slate-950/95 border border-sky-500/60 text-sky-200 text-xs font-mono font-bold shadow-2xl">
              {toastMsg}
            </div>
          )}

          {/* Open Strings Tuning + Custom String Count Selector */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-sky-400">
                Open String Tuning (Strings 1–{numStrings})
              </h3>
              {isLapNeck && (
                <div className="flex flex-wrap items-center gap-1 font-mono text-xs" data-testid="lap-string-count-selector">
                  <span className="text-[10px] font-bold uppercase text-slate-400 mr-1">
                    Strings:
                  </span>
                  {[6, 7, 8, 9, 10].map(cnt => (
                    <button
                      key={cnt}
                      type="button"
                      data-testid={`lap-str-count-${cnt}`}
                      onClick={() => handleStringCountChange(cnt)}
                      className={`px-2 py-0.5 rounded border text-[11px] font-bold cursor-pointer ${
                        numStrings === cnt
                          ? 'bg-emerald-600 border-emerald-400 text-white'
                          : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-300'
                      }`}
                    >
                      {cnt}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-6 md:grid-cols-10 gap-1.5">
              {openStrings.map((n, i) => (
                <div key={i}>
                  <label className="block text-[10px] font-bold text-sky-300 text-center mb-0.5">
                    S{i + 1}
                  </label>
                  <input
                    type="text"
                    data-testid={`open-string-input-${i + 1}`}
                    value={n}
                    onChange={e => handleOpenStringChange(i, e.target.value)}
                    className="w-full p-1 rounded bg-slate-800 border border-slate-700 text-xs font-mono text-center text-white"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Mechanisms Semitone Pulls */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-sky-400">
                {isLapNeck
                  ? `Behind-Bar Pulls & Benders (Strings 1–${numStrings})`
                  : `Pedal & Knee Lever Semitone Pulls (Strings 1–${numStrings})`}
              </h3>
              <button
                type="button"
                onClick={handleAddMech}
                className="px-2.5 py-1 rounded-lg bg-sky-600/30 hover:bg-sky-500 border border-sky-500/40 text-xs font-bold text-white cursor-pointer"
              >
                {isLapNeck ? '+ Add Behind-Bar Pull' : '+ Add Pedal / Lever'}
              </button>
            </div>

            {/* Mobile Per-Mechanism Accordion Cards (< 768px) */}
            <div data-testid="mobile-copedent-accordion" className="md:hidden space-y-2">
              {Object.entries(mechanisms).map(([mName, pulls], mIdx) => {
                const activeStringIndices = Array.from({ length: numStrings }, (_, sIdx) => sIdx).filter(
                  sIdx => (pulls[sIdx] || 0) !== 0
                );
                const inactiveStringIndices = Array.from({ length: numStrings }, (_, sIdx) => sIdx).filter(
                  sIdx => (pulls[sIdx] || 0) === 0
                );
                const pullSummary =
                  activeStringIndices.length > 0
                    ? activeStringIndices
                        .map(sIdx => {
                          const v = pulls[sIdx] || 0;
                          return `S${sIdx + 1}(${v > 0 ? `+${v}` : v})`;
                        })
                        .join(' · ')
                    : 'No active pulls';

                return (
                  <details
                    key={mName}
                    open={mIdx === 0}
                    className="rounded-xl bg-slate-950 border border-slate-800 p-2.5 font-mono text-xs"
                  >
                    <summary className="cursor-pointer select-none flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-300 font-extrabold">
                          {mName}
                        </span>
                        <span className="text-[11px] text-sky-300 truncate">{pullSummary}</span>
                      </div>
                      <span className="text-[10px] text-slate-400 shrink-0">Edit ▾</span>
                    </summary>

                    <div className="mt-2.5 pt-2.5 border-t border-slate-800 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-slate-400 uppercase">Name:</span>
                          <input
                            type="text"
                            defaultValue={mName}
                            onBlur={e => handleMechNameChange(mName, e.target.value.trim())}
                            className="w-24 p-1 rounded bg-slate-900 border border-slate-700 text-xs font-bold text-amber-300"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteMech(mName)}
                          className="px-2 py-1 rounded bg-red-950/60 border border-red-800/50 text-red-300 text-[10px] font-bold cursor-pointer"
                        >
                          Delete {mName}
                        </button>
                      </div>

                      {activeStringIndices.map(sIdx => {
                        const val = pulls[sIdx] || 0;
                        return (
                          <div
                            key={sIdx}
                            className="p-2 rounded-lg bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-1.5">
                              <span className="font-extrabold text-sky-400">
                                S{sIdx + 1} ({openStrings[sIdx]})
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[11px] font-extrabold ${
                                  val > 0
                                    ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                                    : 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                                }`}
                              >
                                {val > 0 ? `+${val}` : val} st
                              </span>
                            </div>

                            <div className="flex items-center gap-1">
                              {[
                                { delta: -1, label: '-1' },
                                { delta: -0.5, label: '-½' },
                                { delta: 0.5, label: '+½' },
                                { delta: 1, label: '+1' }
                              ].map(stepBtn => (
                                <button
                                  key={stepBtn.label}
                                  type="button"
                                  onClick={() =>
                                    handleMechOffsetChange(
                                      mName,
                                      sIdx,
                                      Math.round((val + stepBtn.delta) * 2) / 2
                                    )
                                  }
                                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold text-[11px] cursor-pointer"
                                >
                                  {stepBtn.label}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() => handleMechOffsetChange(mName, sIdx, 0)}
                                className="px-2 py-1 rounded bg-slate-950 border border-slate-800 text-slate-400 hover:text-rose-300 font-bold text-[11px] cursor-pointer"
                                title="Remove pull on this string"
                              >
                                ×
                              </button>
                            </div>
                          </div>
                        );
                      })}

                      {inactiveStringIndices.length > 0 && (
                        <div className="flex items-center gap-2 pt-1">
                          <select
                            defaultValue=""
                            aria-label={`Add String Pull to ${mName}`}
                            onChange={e => {
                              const targetS = parseInt(e.target.value, 10);
                              if (!isNaN(targetS)) {
                                handleMechOffsetChange(mName, targetS, 1);
                                e.target.value = '';
                              }
                            }}
                            className="flex-1 p-1.5 rounded-lg bg-slate-900 border border-sky-500/40 text-sky-300 font-bold text-xs cursor-pointer"
                          >
                            <option value="">+ Add String Pull to {mName}...</option>
                            {inactiveStringIndices.map(sIdx => (
                              <option key={sIdx} value={sIdx}>
                                String {sIdx + 1} ({openStrings[sIdx]})
                              </option>
                            ))}
                          </select>
                        </div>
                      )}
                    </div>
                  </details>
                );
              })}
            </div>

            {/* Desktop Full Matrix (>= 768px) */}
            <div className="hidden md:block overflow-x-auto studio-scroll pb-2">
              <div className="min-w-[620px] space-y-2">
                {/* Header */}
                <div className="flex items-center gap-1.5 px-1.5">
                  <div className="w-20 text-[10px] font-bold uppercase text-slate-400">Mech</div>
                  <div className="flex-1 grid gap-1" style={{ gridTemplateColumns: `repeat(${numStrings}, minmax(0, 1fr))` }}>
                    {openStrings.map((n, i) => (
                      <div key={i} className="text-center py-1 rounded bg-slate-900 border border-slate-800">
                        <div className="text-[11px] font-extrabold text-sky-400 font-mono">S{i + 1}</div>
                        <div className="text-[9px] text-slate-400 font-mono">{n}</div>
                      </div>
                    ))}
                  </div>
                  <div className="w-6" />
                </div>

                {/* Rows */}
                {Object.entries(mechanisms).map(([mName, pulls]) => (
                  <div
                    key={mName}
                    className="flex items-center gap-1.5 p-1.5 rounded bg-slate-950 border border-slate-800"
                  >
                    <input
                      type="text"
                      defaultValue={mName}
                      onBlur={e => handleMechNameChange(mName, e.target.value.trim())}
                      className="w-20 p-1 rounded bg-slate-800 border border-slate-700 text-xs font-mono font-bold text-amber-300"
                    />
                    <div className="flex-1 grid gap-1" style={{ gridTemplateColumns: `repeat(${numStrings}, minmax(0, 1fr))` }}>
                      {Array.from({ length: numStrings }, (_, sIdx) => {
                        const val = pulls[sIdx] || 0;
                        const highlightClass =
                          val !== 0
                            ? 'border-sky-500/60 bg-sky-950/40 text-sky-200 font-bold'
                            : 'border-slate-700 bg-slate-800 text-slate-300';
                        return (
                          <input
                            key={sIdx}
                            type="number"
                            step="1"
                            value={val}
                            onChange={e => handleMechOffsetChange(mName, sIdx, parseFloat(e.target.value) || 0)}
                            className={`w-full p-1 rounded border text-xs font-mono text-center ${highlightClass}`}
                          />
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteMech(mName)}
                      aria-label={`Delete ${mName}`}
                      className="p-1.5 rounded bg-red-950/50 hover:bg-red-900/70 text-red-300 text-xs font-bold cursor-pointer flex items-center justify-center"
                      title="Delete Mechanism"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* JSON Export/Import */}
          <details className="rounded-xl bg-slate-950 border border-slate-800 p-3">
            <summary className="cursor-pointer text-xs font-extrabold uppercase tracking-wider text-amber-400 select-none flex items-center justify-between">
              <span>Export / Import JSON</span>
              <span className="text-slate-400 text-xs">▼</span>
            </summary>
            <div className="pt-3 mt-2 border-t border-slate-800 space-y-2">
              <p className="text-[11px] text-slate-400">
                Copy your current {isLapNeck ? 'tuning' : 'copedent'} JSON to share or back up, or paste a JSON {isLapNeck ? 'tuning' : 'copedent'} definition below and click <strong>Import JSON</strong>.
              </p>
              <textarea
                rows={5}
                value={jsonText}
                onChange={e => setJsonText(e.target.value)}
                className="w-full p-2.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono text-emerald-300 focus:outline-none focus:border-sky-500"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCopyJson}
                  className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-amber-300 cursor-pointer"
                >
                  📋 Copy JSON
                </button>
                <button
                  type="button"
                  onClick={handleImportJson}
                  className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer"
                >
                  ⬇️ Import JSON
                </button>
              </div>
            </div>
          </details>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-950 flex items-center justify-between">
          <button
            type="button"
            onClick={() => onResetCopedent(modalNeck)}
            className="px-3 py-1.5 rounded-lg bg-red-950/60 hover:bg-red-900/70 border border-red-700/50 text-xs font-bold text-red-200 cursor-pointer"
          >
            Reset to Default
          </button>
          <button
            type="button"
            data-testid="save-copedent-studio-btn"
            onClick={handleSave}
            className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-extrabold text-white shadow cursor-pointer"
          >
            {isLapNeck ? 'Save Tuning' : 'Save Copedent'}
          </button>
        </div>
      </div>
    </div>
  );
};
