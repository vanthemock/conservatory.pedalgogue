import React from 'react';
import { TabWriterState, NeckType } from '../../types/pedalSteel';
import {
  PedalSteelGuitar,
  formatAsciiTabString
} from '../../utils/musicTheory';
import {
  StaffClefMode,
  convertTabStepsToEngravedBeats,
  paginateEngravedScoreSystems,
  getKeySignatureSpec,
  VOICE_COLOR_PALETTE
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
  const [measuresPerSystem, setMeasuresPerSystem] = React.useState<number>(4);
  const [useRawUnpruned, setUseRawUnpruned] = React.useState<boolean>(false);
  const [voiceColorCoding, setVoiceColorCoding] = React.useState<boolean>(false);
  const sheetRef = React.useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const asciiTab = formatAsciiTabString(tabState.steps, psg, Boolean(tabState.rhythmEnabled));
  const numStrings = psg.notes.length;
  const keySignatureRoot = tabState.keySignature || 'C';
  const keySpec = getKeySignatureSpec(keySignatureRoot);

  // Determine how many stacked systems fit comfortably per printed sheet
  const systemsPerPage =
    showEngravedStaff && showSynchronizedTab
      ? clefMode === 'grand'
        ? 2
        : 3
      : 4;

  const pagination = paginateEngravedScoreSystems(
    tabState.steps,
    tabState.timeSig || '4/4',
    measuresPerSystem,
    systemsPerPage
  );

  // Precompute global beat offset for each system so beat numbers (B1, B2...) remain continuous across rows
  const systemBeatOffsets: number[] = [];
  let runningBeatTotal = 0;
  for (const sys of pagination.systems) {
    systemBeatOffsets.push(runningBeatTotal);
    const conv = convertTabStepsToEngravedBeats(sys.steps, numStrings, {
      useRawUnpruned
    });
    runningBeatTotal += conv.beats.length;
  }

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadHtml = () => {
    const innerMarkup = sheetRef.current ? sheetRef.current.innerHTML : `<pre>${asciiTab}</pre>`;
    const fullDoc = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${tabState.title} — Multi-Page Grand Staff & Pedal Steel Score</title><style>body{font-family:ui-sans-serif,system-ui,-apple-system,sans-serif;padding:24px;max-width:960px;margin:0 auto;color:#000000;background:#ffffff;}.print-page-sheet{page-break-after:always;break-after:page;padding:18px 0;border-bottom:1px dashed #cbd5e1;}.print-page-sheet:last-child{page-break-after:auto;break-after:auto;border-bottom:none;}.print-system-block{page-break-inside:avoid;break-inside:avoid;margin-bottom:18px;}pre{background:#f8fafc;border:1px solid #cbd5e1;padding:12px;border-radius:6px;font-size:11px;line-height:1.4;font-family:monospace;white-space:pre-wrap;}table{width:100%;border-collapse:collapse;font-family:monospace;font-size:11px;}th,td{border:1px solid #cbd5e1;padding:4px;text-align:center;}@media print{@page{size:letter portrait;margin:0.35in;}body{padding:0;}.print-page-sheet{border-bottom:none;}}</style></head><body>${innerMarkup}<script>window.onload=function(){window.print();};<\/script></body></html>`;
    const blob = new Blob([fullDoc], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(tabState.title || 'score').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-paginated-score.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-[9990] bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5 print-container"
      data-testid="print-sheet-modal"
    >
      <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-6xl max-h-[94vh] flex flex-col overflow-hidden">
        {/* Modal Control Toolbar (Hidden on Print) — Unified Top-Right Close Button */}
        <div className="no-print border-b border-slate-800 bg-slate-950 shrink-0">
          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-extrabold text-white truncate">
                Multi-Page Paginated Grand Staff &amp; Synchronized Tablature Score
              </h2>
              <p className="text-[11px] text-slate-400">
                {pagination.totalMeasures} Measure{pagination.totalMeasures === 1 ? '' : 's'} •{' '}
                {pagination.systems.length} Stacked System Row{pagination.systems.length === 1 ? '' : 's'} •{' '}
                {pagination.pages.length} Print Sheet{pagination.pages.length === 1 ? '' : 's'} (Zero Horizontal Scroll)
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0 font-mono">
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
                data-testid="close-print-modal-btn"
                aria-label="Close modal"
                className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center text-lg font-bold leading-none shrink-0 cursor-pointer"
              >
                &times;
              </button>
            </div>
          </div>

          <div className="px-5 py-2.5 bg-slate-900/90 border-t border-slate-800 flex items-center gap-2 flex-wrap font-mono">
            <div className="inline-flex rounded bg-slate-900 p-0.5 border border-slate-700 text-[10.5px]">
              {([
                { id: 'grand', label: 'Grand Staff (Treble + Bass)' },
                { id: 'treble', label: 'Treble Clef' },
                { id: 'bass', label: 'Bass Clef' }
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

            <label className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-slate-900 border border-slate-700 text-[10.5px] text-slate-300">
              <span>Bars/Row:</span>
              <select
                value={measuresPerSystem}
                onChange={e => setMeasuresPerSystem(Number(e.target.value))}
                data-testid="print-measures-per-row-select"
                className="bg-slate-950 text-white font-bold rounded px-1 py-0.5 border border-slate-700"
              >
                <option value={2}>2 Bars</option>
                <option value={4}>4 Bars</option>
                <option value={6}>6 Bars</option>
              </select>
            </label>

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
              onClick={() => setUseRawUnpruned(v => !v)}
              className={`px-2 py-1 rounded border text-[10.5px] font-bold cursor-pointer ${
                useRawUnpruned
                  ? 'bg-amber-700 text-white border-amber-500'
                  : 'bg-slate-900 text-slate-300 border-slate-700'
              }`}
              title="Toggle between Playable Priority-Pruned Voicings and Raw Unpruned MIDI Transcription"
            >
              {useRawUnpruned ? 'Mode: Raw + Flags' : 'Mode: Playable Pruned'}
            </button>
            <button
              type="button"
              onClick={() => setVoiceColorCoding(v => !v)}
              className={`px-2 py-1 rounded border text-[10.5px] font-bold cursor-pointer ${
                voiceColorCoding
                  ? 'bg-sky-700 text-white border-sky-400'
                  : 'bg-slate-900 text-slate-400 border-slate-700'
              }`}
            >
              Voice Colors: {voiceColorCoding ? 'ON' : 'OFF'}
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
              onClick={() => setShowAsciiTab(v => !v)}
              className={`px-2 py-1 rounded border text-[10.5px] font-bold cursor-pointer ${
                showAsciiTab
                  ? 'bg-emerald-700/80 text-white border-emerald-500'
                  : 'bg-slate-900 text-slate-400 border-slate-700'
              }`}
            >
              ASCII: {showAsciiTab ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Multi-Page Paginated Print Canvas */}
        <div
          ref={sheetRef}
          className="p-4 sm:p-6 overflow-y-auto overflow-x-hidden bg-slate-200 text-black flex-1 space-y-6 print-score-document"
          data-testid="print-paginated-document"
        >
          {pagination.pages.map((page, pageIdx) => (
            <div
              key={page.pageNumber}
              className="print-page-sheet bg-white text-black border border-slate-300 rounded-xl shadow-md p-6 mx-auto max-w-[920px] space-y-5"
              data-testid={`print-page-${page.pageNumber}`}
            >
              {/* Sheet Header (Full Title Support without Truncation) */}
              <div className="print-sheet-header border-b-2 border-black pb-3 flex justify-between items-start gap-4 flex-wrap">
                <div className="flex-1 min-w-[260px]">
                  <h1
                    className="text-xl sm:text-2xl font-black m-0 text-black leading-snug break-words whitespace-normal"
                    data-testid="print-sheet-full-title"
                  >
                    {tabState.title || 'Untitled Pedal Steel Arrangement'}
                  </h1>
                  <div className="text-xs text-slate-800 mt-1 font-mono">
                    Neck: <strong>{neck.toUpperCase()}</strong> • Key:{' '}
                    <strong>{keySignatureRoot}</strong> • Meter:{' '}
                    <strong>{tabState.timeSig || '4/4'}</strong> • Tempo:{' '}
                    <strong>{tabState.bpm} BPM</strong> • Engraving:{' '}
                    <strong>
                      {showEngravedStaff && showSynchronizedTab
                        ? `${clefMode === 'grand' ? 'Grand Staff' : clefMode === 'treble' ? 'Treble Staff' : 'Bass Staff'} + Synchronized Tab`
                        : showEngravedStaff
                        ? 'Standard Notation Only'
                        : 'Pedal Steel Tablature Only'}
                    </strong>
                  </div>
                </div>
                <div className="text-right font-mono text-xs text-slate-800 shrink-0">
                  <div className="font-black text-black">
                    PAGE {page.pageNumber} OF {pagination.pages.length}
                  </div>
                  <div>
                    Measures {page.systems[0].startMeasureIdx + 1}–
                    {page.systems[page.systems.length - 1].endMeasureIdx + 1} of{' '}
                    {pagination.totalMeasures}
                  </div>
                </div>
              </div>

              {/* Stacked System Rows on this Page */}
              <div className="space-y-6">
                {page.systems.map(sys => {
                  const sysConv = convertTabStepsToEngravedBeats(sys.steps, numStrings, {
                    useRawUnpruned
                  });
                  const sysBeats = sysConv.beats;
                  const beatCount = Math.max(1, sysBeats.length);

                  // Lock horizontal geometry between StandardStaffEngraver and Synchronized Tab Row
                  const leftHeaderWidth = 96;
                  const keySigExtraWidth = keySpec.count * 7.5;
                  const effectiveHeaderWidth = Math.round(leftHeaderWidth + keySigExtraWidth);
                  const usableBeatWidth = 820 - effectiveHeaderWidth - 28;
                  const lockedColumnWidth = Math.max(
                    34,
                    Math.min(72, Math.floor(usableBeatWidth / beatCount))
                  );
                  const totalSystemPixelWidth =
                    effectiveHeaderWidth + beatCount * lockedColumnWidth + 28;
                  const beatOffset = systemBeatOffsets[sys.systemIndex] || 0;

                  // Precompute which beats end a measure for vertical barlines in the Tab row
                  const [numStr, denStr] = (tabState.timeSig || '4/4').split('/');
                  const meterNum = parseInt(numStr, 10) || 4;
                  const meterDen = parseInt(denStr, 10) || 4;
                  const measureCapQ = meterNum * (4 / meterDen);
                  let runQ = 0;
                  const measureEndByBeat = sysBeats.map(b => {
                    const durMap: Record<string, number> = {
                      w: 4,
                      h: 2,
                      q: 1,
                      '8': 0.5,
                      '16': 0.25,
                      '32': 0.125
                    };
                    let q = durMap[b.duration || 'q'] || 1;
                    if (b.dotted) q *= 1.5;
                    if (b.tuplet === 3) q *= 2 / 3;
                    runQ += q;
                    const explicit = Boolean(b.barlineAfter && b.barlineAfter !== 'none');
                    if (explicit || runQ >= measureCapQ - 0.001) {
                      runQ = 0;
                      return true;
                    }
                    return false;
                  });

                  return (
                    <div
                      key={sys.systemIndex}
                      className="print-system-block border border-slate-300 rounded-lg bg-white p-2.5"
                      data-testid={`print-system-row-${sys.systemIndex}`}
                    >
                      {/* System Row Header Badge */}
                      <div className="flex items-center justify-between px-2 pb-1 mb-1 border-b border-slate-200 text-[10px] font-mono text-slate-700">
                        <span className="font-bold text-black">
                          SYSTEM {sys.systemIndex + 1} • MEASURES {sys.startMeasureIdx + 1}–
                          {sys.endMeasureIdx + 1}
                        </span>
                        <span>
                          Beats B{beatOffset + 1}–B{beatOffset + sysBeats.length}
                        </span>
                      </div>

                      {/* 1. Standard Notation Staff Row (Anchored directly above Tablature Row) */}
                      {showEngravedStaff && (
                        <div
                          className="w-full overflow-hidden"
                          data-testid={`print-system-staff-${sys.systemIndex}`}
                        >
                          <StandardStaffEngraver
                            beats={sysBeats}
                            psg={psg}
                            timeSig={tabState.timeSig || '4/4'}
                            keySignatureRoot={keySignatureRoot}
                            clefMode={clefMode}
                            leftHeaderWidth={leftHeaderWidth}
                            columnWidth={lockedColumnWidth}
                            paperMode={true}
                            lightMode={true}
                            voiceColorCoding={voiceColorCoding}
                            showErgonomicWarnings={true}
                            startBeatNumberOffset={beatOffset}
                            interactive={false}
                            compact={true}
                            selectedBeatIdx={-1}
                            activeBeatIdx={-1}
                          />
                        </div>
                      )}

                      {/* 2. Vertically Locked Synchronized Pedal Steel Tablature Row */}
                      {showSynchronizedTab && (
                        <div
                          className="w-full overflow-hidden mt-0.5"
                          data-testid={`print-system-tab-${sys.systemIndex}`}
                        >
                          <div
                            className="flex items-stretch font-mono text-[10px] text-black border-t border-black"
                            style={{ width: `${totalSystemPixelWidth}px`, maxWidth: '100%' }}
                          >
                            {/* Left String-Label Header matching exact effectiveHeaderWidth of Staff above */}
                            <div
                              className="shrink-0 border-r-2 border-black bg-slate-50 flex flex-col"
                              style={{ width: `${effectiveHeaderWidth}px` }}
                            >
                              {!showEngravedStaff && (
                                <div className="h-4 px-1.5 flex items-center justify-end text-[8.5px] font-bold text-slate-700 border-b border-slate-300">
                                  CHORD / BEAT
                                </div>
                              )}
                              {Array.from({ length: numStrings }, (_, s) => (
                                <div
                                  key={s}
                                  className="h-4 px-1.5 flex items-center justify-end gap-1 text-[9.5px] font-bold text-black border-b border-slate-200"
                                >
                                  <span className="text-slate-600">S{s + 1}</span>
                                  <span className="w-6 text-right">{psg.notes[s]}</span>
                                </div>
                              ))}
                            </div>

                            {/* Beat Columns matching exact lockedColumnWidth of Staff above */}
                            {sysBeats.map((beat, bIdx) => {
                              const isBarEnd =
                                measureEndByBeat[bIdx] || bIdx === sysBeats.length - 1;
                              const isUnplayable = beat.ergonomicStatus === 'unplayable';
                              return (
                                <div
                                  key={beat.id || bIdx}
                                  className={`shrink-0 flex flex-col ${
                                    isBarEnd
                                      ? 'border-r-2 border-black'
                                      : 'border-r border-slate-200'
                                  } ${isUnplayable ? 'bg-rose-50/70' : ''}`}
                                  style={{ width: `${lockedColumnWidth}px` }}
                                  data-testid={`print-tab-col-s${sys.systemIndex}-b${bIdx}`}
                                >
                                  {!showEngravedStaff && (
                                    <div className="h-4 flex items-center justify-center text-[8.5px] font-bold text-black border-b border-slate-300">
                                      {beat.chordLabel || `B${beatOffset + bIdx + 1}`}
                                    </div>
                                  )}
                                  {Array.from({ length: numStrings }, (_, s) => {
                                    const cellToken = beat.strings[s];
                                    const vIdx = beat.voiceIndices?.[s] ?? 0;
                                    const vColor =
                                      voiceColorCoding && VOICE_COLOR_PALETTE[vIdx]
                                        ? VOICE_COLOR_PALETTE[vIdx].lightHex
                                        : '#000000';
                                    return (
                                      <div
                                        key={s}
                                        className="h-4 flex items-center justify-center border-b border-slate-200 relative"
                                      >
                                        {beat.isRest ? (
                                          s === Math.floor(numStrings / 2) - 1 ? (
                                            <span className="px-1 rounded bg-slate-200 text-black text-[8.5px] font-bold">
                                              R
                                            </span>
                                          ) : (
                                            <span className="text-slate-300">·</span>
                                          )
                                        ) : cellToken ? (
                                          <span
                                            className="px-1 rounded font-extrabold text-[10px] leading-none"
                                            style={{
                                              color: '#ffffff',
                                              backgroundColor: isUnplayable
                                                ? '#dc2626'
                                                : vColor
                                            }}
                                          >
                                            {cellToken}
                                          </span>
                                        ) : (
                                          <span className="text-slate-300">·</span>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Render Copedent & Optional ASCII Tab on the Final Sheet */}
              {pageIdx === pagination.pages.length - 1 && (
                <>
                  {showAsciiTab && (
                    <div className="space-y-1.5 pt-2 border-t border-slate-300">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-black">
                        Plain-Text ASCII Tablature
                      </div>
                      <pre className="font-mono text-[10px] leading-relaxed bg-slate-50 border border-slate-300 rounded-lg p-3 whitespace-pre-wrap text-black">
                        {asciiTab}
                      </pre>
                    </div>
                  )}

                  {showCopedent && (
                    <div className="pt-3 border-t border-black">
                      <div className="text-xs font-bold uppercase text-black mb-2">
                        Active {neck.toUpperCase()} Copedent Reference (Pulls)
                      </div>
                      <table className="w-full border-collapse font-mono text-[10.5px] text-black">
                        <thead>
                          <tr className="bg-slate-100">
                            <th className="border border-slate-400 p-1 text-left">Mech</th>
                            {psg.notes.map((n, i) => (
                              <th key={i} className="border border-slate-400 p-1 text-center">
                                S{i + 1}
                                <br />
                                <span className="text-[8.5px] font-normal">{n}</span>
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {Object.entries(psg.copedentData.mechanisms || {}).map(
                            ([mName, pulls]) => (
                              <tr key={mName}>
                                <td className="border border-slate-400 p-1 font-bold">{mName}</td>
                                {Array.from({ length: psg.notes.length }, (_, sIdx) => {
                                  const val = pulls[sIdx] || 0;
                                  return (
                                    <td
                                      key={sIdx}
                                      className={`border border-slate-400 p-1 text-center ${
                                        val !== 0
                                          ? 'font-bold bg-slate-100 text-black'
                                          : 'text-slate-400'
                                      }`}
                                    >
                                      {val > 0 ? `+${val}` : val < 0 ? `${val}` : '·'}
                                    </td>
                                  );
                                })}
                              </tr>
                            )
                          )}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

