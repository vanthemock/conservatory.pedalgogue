import React from 'react';
import { Volume2, Trash2 } from 'lucide-react';
import { PedalSteelGuitar, SUIT_INLAY_MAP, FUNCTION_NAMES } from '../utils/musicTheory';
import { MarkerStyle } from '../types/pedalSteel';

interface VerticalGripSliceProps {
  fret: number;
  isSlant?: boolean;
  minFret?: number;
  maxFret?: number;
  mechs: string[];
  strings: (string | number)[]; // 'R', 'M3', 'P5' or 1 or truthy for active plucked strings
  stringFrets?: (number | null)[];
  notesData?: any[];
  totalStrings?: number;
  psg?: PedalSteelGuitar;
  compact?: boolean;
  label?: string;
  nnsBadge?: string;
  nnsColorHex?: string;
  badgeTitle?: string;
  markerStyle?: MarkerStyle;
  isSelected?: boolean;
  bassStringIdx?: number;
  paperMode?: boolean;
  scale?: number;
  onSelect?: () => void;
  onStrum?: () => void;
  onApply?: () => void;
  onStampToTab?: () => void;
  onStampToChart?: () => void;
  onDelete?: () => void;
  onToggleString?: (stringIdx: number) => void;
  applyLabel?: string;
}

export const VerticalGripSlice: React.FC<VerticalGripSliceProps> = ({
  fret,
  isSlant = false,
  minFret: propMinFret,
  maxFret: propMaxFret,
  mechs = [],
  strings = [],
  stringFrets,
  notesData,
  totalStrings = 10,
  psg,
  compact = false,
  label,
  nnsBadge,
  nnsColorHex,
  badgeTitle,
  markerStyle = 'suits',
  isSelected = false,
  bassStringIdx,
  paperMode = false,
  scale = 1,
  onSelect,
  onStrum,
  onApply,
  onStampToTab,
  onStampToChart,
  onDelete,
  onToggleString,
  applyLabel = '+ Tab'
}) => {
  const numStrings = psg ? psg.notes.length : totalStrings || 10;

  // Compute minFret and maxFret from stringFrets if isSlant
  let computedMin = propMinFret !== undefined ? propMinFret : fret;
  let computedMax = propMaxFret !== undefined ? propMaxFret : fret;
  if (isSlant && propMinFret === undefined && stringFrets) {
    const valid = stringFrets.filter((v): v is number => v !== null && v !== undefined);
    if (valid.length > 0) {
      computedMin = Math.min(...valid);
      computedMax = Math.max(...valid);
    }
  }
  const minFret = isSlant ? computedMin : fret;
  const maxFret = isSlant ? computedMax : fret;
  const fretCols: number[] = [];
  for (let f = minFret; f <= maxFret; f++) fretCols.push(f);

  const fretBadgeText =
    isSlant && maxFret !== minFret
      ? label
        ? `F${minFret}–${maxFret}`
        : `Fret ${minFret}–${maxFret}`
      : label
      ? `F${fret}`
      : `Fret ${fret}`;
  const suitInfo = SUIT_INLAY_MAP[fret];
  const mechLabel =
    mechs.length > 0
      ? mechs.map(m => m.replace(/_Half$/i, '½').replace(/_Full$/i, '')).join('+')
      : 'Open';

  // Create a temporary PSG with the grip's actuated pedals/levers so note lookups & pulls are exact
  const tempPsg = React.useMemo(() => {
    if (!psg) return null;
    const copy = psg.getCopy();
    const act: Record<string, boolean> = {};
    mechs.forEach(m => {
      act[m] = true;
    });
    copy.applyActuatedState(act);
    return copy;
  }, [psg, mechs]);

  // Count active voices and find lowest bass string if not provided
  let activeVoiceCount = 0;
  let computedBassIdx = bassStringIdx ?? -1;
  let lowestMidi = Infinity;

  for (let s = 0; s < numStrings; s++) {
    if (strings[s]) {
      activeVoiceCount++;
      const f =
        stringFrets && stringFrets[s] !== null && stringFrets[s] !== undefined
          ? stringFrets[s]!
          : fret;
      const cellD = notesData?.[s] || tempPsg?.getNoteAt(s, f);
      const midi = cellD?.note?.num ?? cellD?.midi ?? 999;
      if ((bassStringIdx === undefined || bassStringIdx === -1) && midi < lowestMidi) {
        lowestMidi = midi;
        computedBassIdx = s;
      }
    }
  }

  return (
    <div
      onClick={() => {
        if (onApply) onApply();
        else if (onStrum) onStrum();
      }}
      style={scale && scale !== 1 ? { zoom: scale } : undefined}
      className={`vertical-steel-slice ${paperMode ? 'is-paper-slice' : ''} ${
        compact ? 'w-full max-w-[184px]' : isSlant && maxFret !== minFret ? 'w-[216px]' : 'w-[184px]'
      } shrink-0 p-2 rounded-lg border transition-colors cursor-pointer flex flex-col justify-between gap-1.5 select-none overflow-hidden ${
        paperMode
          ? isSelected
            ? 'bg-sky-50 border-sky-600 ring-1 ring-sky-500/50 text-slate-950'
            : 'bg-white border-slate-400 hover:border-slate-700 text-slate-950 shadow-xs'
          : isSelected
          ? 'bg-sky-950/35 border-sky-400 ring-1 ring-sky-400/50'
          : 'bg-slate-950 border-slate-800 hover:border-sky-500/70'
      }`}
    >
      <div className="space-y-1.5">
        {badgeTitle && (
          <div
            className={`text-[9px] font-mono font-extrabold uppercase tracking-wider rounded px-1.5 py-0.5 text-center truncate border ${
              paperMode
                ? 'text-emerald-900 bg-emerald-50 border-emerald-400'
                : 'text-emerald-300 bg-emerald-950/50 border-emerald-500/30'
            }`}
          >
            {badgeTitle}
          </div>
        )}

        {/* Primary Card Header: Left = Chord Name & Quality + NNS Pill, Right = Fret · Pedal/Lever */}
        <div className="flex items-center justify-between gap-1 font-mono text-[10.5px] tabular-nums">
          {label ? (
            <>
              <div className="flex items-center gap-1 min-w-0">
                <span
                  data-testid="grip-card-chord-name"
                  className={`font-console font-extrabold text-[14px] leading-tight truncate ${
                    paperMode ? 'text-slate-950' : 'text-white'
                  }`}
                  title={`Chord Voicing: ${label}`}
                >
                  {label}
                </span>
                {nnsBadge && (
                  <span
                    style={nnsColorHex && !paperMode ? { backgroundColor: nnsColorHex } : undefined}
                    className={`px-1.5 py-0.2 rounded text-[9.5px] font-console font-black shrink-0 ${
                      paperMode
                        ? 'bg-slate-200 text-slate-900 border border-slate-400'
                        : 'bg-sky-700 text-white'
                    }`}
                  >
                    {nnsBadge}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1 shrink-0 text-right">
                <span
                  className={`font-extrabold ${
                    isSlant && maxFret !== minFret
                      ? paperMode
                        ? 'text-purple-800'
                        : 'text-purple-400'
                      : paperMode
                      ? 'text-sky-800'
                      : 'text-sky-400'
                  }`}
                >
                  {fretBadgeText}
                </span>
                {suitInfo && (
                  <span
                    className={`text-[10px] font-serif leading-none ${
                      paperMode ? 'text-slate-900 font-bold' : suitInfo.color
                    }`}
                    title={`Fret ${fret} Inlay: ${suitInfo.name}`}
                  >
                    {markerStyle === 'dots' ? suitInfo.dotSymbol : suitInfo.symbol}
                  </span>
                )}
                <span className={paperMode ? 'text-slate-500' : 'text-slate-600'}>·</span>
                <span
                  className={`text-[10px] font-bold truncate max-w-[78px] ${
                    paperMode ? 'text-amber-800' : 'text-amber-300'
                  }`}
                  title={`Pedals / Knee Levers: ${mechs.length > 0 ? mechs.join(' + ') : 'Open'}`}
                >
                  {mechLabel}
                </span>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-1 shrink-0">
                <span
                  className={`font-extrabold ${
                    isSlant && maxFret !== minFret
                      ? paperMode
                        ? 'text-purple-800'
                        : 'text-purple-400'
                      : paperMode
                      ? 'text-sky-800'
                      : 'text-sky-400'
                  }`}
                >
                  {fretBadgeText}
                </span>
                {suitInfo && (
                  <span
                    className={`text-[10px] font-serif leading-none ${
                      paperMode ? 'text-slate-900 font-bold' : suitInfo.color
                    }`}
                    title={`Fret ${fret} Inlay: ${suitInfo.name}`}
                  >
                    {markerStyle === 'dots' ? suitInfo.dotSymbol : suitInfo.symbol}
                  </span>
                )}
              </div>
              <span
                className={`text-[10px] font-bold truncate ${
                  paperMode ? 'text-amber-800' : 'text-amber-300'
                }`}
                title={`Pedals / Knee Levers: ${mechLabel}`}
              >
                {mechLabel}
              </span>
            </>
          )}
        </div>

        {/* Narrow Fret-Proportional Matrix Table */}
        <div
          className={`rounded border overflow-hidden tabular-nums ${
            paperMode ? 'border-slate-400 bg-white' : 'border-slate-800 bg-slate-950'
          }`}
        >
          <div
            className={`flex items-center border-b text-[9px] font-mono uppercase ${
              paperMode
                ? 'bg-slate-100 border-slate-300 text-slate-700'
                : 'bg-slate-900 border-slate-800 text-slate-400'
            }`}
          >
            <div
              className={`w-7 shrink-0 px-0.5 py-0.5 font-bold text-center border-r ${
                paperMode
                  ? 'text-sky-800 border-slate-300'
                  : 'text-sky-400 border-slate-800'
              }`}
              title="String Number"
            >
              Str
            </div>
            <div className="flex-1 flex items-center justify-center">
              {fretCols.map(f => {
                const fSuit = SUIT_INLAY_MAP[f];
                return (
                  <div
                    key={f}
                    className={`flex-1 text-center font-bold py-0.5 ${
                      paperMode ? 'text-slate-900' : 'text-slate-300'
                    }`}
                    title={`Fret ${f}${fSuit ? ` (${fSuit.name} Inlay)` : ''}`}
                  >
                    Fr {f}
                    {fSuit ? (
                      <span className={`ml-0.5 ${paperMode ? 'text-slate-800' : fSuit.color}`}>
                        {markerStyle === 'dots' ? fSuit.dotSymbol : fSuit.symbol}
                      </span>
                    ) : null}
                  </div>
                );
              })}
            </div>
            <div
              className={`w-10 shrink-0 px-1 py-0.5 text-right border-l ${
                paperMode
                  ? 'text-slate-700 border-slate-300'
                  : 'text-slate-400 border-slate-800'
              }`}
              title="Active Pedal / Knee Lever Semitone Pull on String"
            >
              Pull
            </div>
          </div>

          <div className={paperMode ? 'divide-y divide-slate-200' : 'divide-y divide-slate-800/60'}>
            {Array.from({ length: numStrings }, (_, s) => {
              const rawRole = strings[s];
              const isPlayed = Boolean(rawRole);
              const roleClass =
                typeof rawRole === 'string' && rawRole !== '1' ? rawRole : 'R';
              const targetFretForStr =
                stringFrets && stringFrets[s] !== null && stringFrets[s] !== undefined
                  ? stringFrets[s]!
                  : fret;
              const pullingMechs = mechs.filter(m => psg?.pedals[m]?.[s]);
              let pullTag = (
                <span className={paperMode ? 'text-slate-400' : 'text-slate-600'}>·</span>
              );
              let pullTooltip = 'No pedal/lever pull on this string';
              if (pullingMechs.length > 0 && psg) {
                const deltaSum = pullingMechs.reduce(
                  (acc, m) => acc + (psg.pedals[m]?.[s] || 0),
                  0
                );
                const sign = deltaSum > 0 ? `+${deltaSum}` : `${deltaSum}`;
                const shortMech = pullingMechs
                  .map(m => m.replace('_Half', '½').replace('_Full', ''))
                  .join('+');
                pullTag = (
                  <span className={`font-bold ${paperMode ? 'text-amber-800' : 'text-amber-300'}`}>
                    {sign}
                    {shortMech}
                  </span>
                );
                pullTooltip = `Pulled ${sign} semitone(s) by ${pullingMechs.join(' + ')}`;
              }

              return (
                <div
                  key={s}
                  onClick={
                    onToggleString
                      ? e => {
                          e.stopPropagation();
                          onToggleString(s);
                        }
                      : undefined
                  }
                  title={onToggleString ? `Click to toggle String S${s + 1} in grip` : undefined}
                  className={`flex items-center text-[9px] font-mono ${
                    onToggleString ? 'cursor-pointer hover:ring-1 hover:ring-amber-400/60' : ''
                  } ${
                    paperMode
                      ? isPlayed
                        ? 'bg-amber-50/70'
                        : 'bg-white opacity-85'
                      : isPlayed
                      ? 'bg-slate-900/75'
                      : 'bg-slate-950/60 opacity-60'
                  }`}
                >
                  <div
                    className={`w-7 shrink-0 px-0.5 py-0.5 font-bold text-center border-r ${
                      paperMode
                        ? isPlayed
                          ? 'text-slate-950 border-slate-300'
                          : 'text-slate-500 border-slate-200'
                        : isPlayed
                        ? 'text-slate-200 border-slate-800'
                        : 'text-slate-500 border-slate-800'
                    }`}
                    title={`String ${s + 1}${psg ? ` (Open Tuning: ${psg.notes[s]})` : ''}`}
                  >
                    S{s + 1}
                  </div>
                  <div
                    className={`flex-1 flex items-stretch justify-center min-h-[17px] ${
                      paperMode ? 'bg-slate-50/60' : 'bg-slate-950/40'
                    }`}
                  >
                    {fretCols.map(colFret => {
                      if (isPlayed && targetFretForStr === colFret) {
                        const cellD = notesData?.[s] || tempPsg?.getNoteAt(s, colFret);
                        const nName = cellD?.note ? cellD.note.getName() : '';
                        const fullNote = cellD?.note ? cellD.note.getNameWithOctave() : nName;
                        const isBass = computedBassIdx === s;
                        return (
                          <div
                            key={colFret}
                            title={`String ${s + 1}, Fret ${colFret}: ${fullNote} — ${
                              FUNCTION_NAMES[String(roleClass)] || roleClass
                            }${isBass ? ' (Lowest Bass Note)' : ''}`}
                            className={`fret-cell ${
                              s >= 5 ? 'wound-string' : ''
                            } flex-1 flex items-center justify-center py-0.5 px-0.5 border-x ${
                              paperMode ? 'border-slate-200' : 'border-slate-800/50'
                            }`}
                            style={{ '--wire-h': `${(1.1 + s * 0.12).toFixed(2)}px` } as any}
                          >
                            <span
                              className={`note-pill px-1 py-0.2 rounded font-extrabold text-[8.5px] leading-tight whitespace-nowrap ${roleClass} ${
                                isBass ? 'bass-anchor-ring' : ''
                              }`}
                            >
                              {nName || `Fr ${colFret}`}·{roleClass}
                            </span>
                          </div>
                        );
                      }
                      return (
                        <div
                          key={colFret}
                          title={`String ${s + 1}, Fret ${colFret}: Not played in this grip`}
                          className={`fret-cell ${
                            s >= 5 ? 'wound-string' : ''
                          } flex-1 flex items-center justify-center py-0.5 px-0.5 border-x ${
                            paperMode ? 'border-slate-200/70' : 'border-slate-800/30'
                          }`}
                          style={{ '--wire-h': `${(1.1 + s * 0.12).toFixed(2)}px` } as any}
                        >
                          <span
                            className={`note-pill text-[8px] ${
                              paperMode ? 'text-slate-400' : 'text-slate-600/60'
                            }`}
                          >
                            ─
                          </span>
                        </div>
                      );
                    })}
                  </div>
                  <div
                    className={`w-10 shrink-0 px-0.5 py-0.5 text-right border-l truncate ${
                      paperMode ? 'border-slate-300' : 'border-slate-800/80'
                    }`}
                    title={pullTooltip}
                  >
                    {pullTag}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer matching Chords Mode GripCard */}
      <div
        className={`flex flex-wrap items-center justify-between gap-1 pt-1 border-t text-[9.5px] font-mono tabular-nums w-full ${
          paperMode ? 'border-slate-300' : 'border-slate-800/80'
        }`}
      >
        <span
          className={`truncate max-w-full ${paperMode ? 'text-slate-700' : 'text-slate-400'}`}
          title={`${activeVoiceCount} sounding strings · Lowest bass voice on String ${
            computedBassIdx >= 0 ? computedBassIdx + 1 : 1
          }`}
        >
          {label ? (
            <strong className={paperMode ? 'text-slate-950' : 'text-amber-300'}>{label}</strong>
          ) : (
            `${activeVoiceCount}v · Bass S${computedBassIdx >= 0 ? computedBassIdx + 1 : 1}`
          )}
        </span>

        <div className="flex flex-wrap items-center gap-1 shrink-0 no-print">
          {onStrum && !onApply && (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                onStrum();
              }}
              title="Audition / Strum this voicing"
              className={`p-1 rounded border cursor-pointer ${
                paperMode
                  ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-400 text-emerald-800'
                  : 'bg-slate-800 hover:bg-emerald-700 border-slate-700 text-emerald-300 hover:text-white'
              }`}
            >
              <Volume2 className="w-3 h-3" />
            </button>
          )}

          {onStampToTab && (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                onStampToTab();
              }}
              className={`px-1.5 py-0.5 rounded border font-bold shrink-0 cursor-pointer ${
                paperMode
                  ? 'bg-slate-100 hover:bg-slate-200 border-slate-400 text-slate-900'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-amber-300'
              }`}
              title="Stamp this chord voicing into the active beat column of the Tab Writer"
            >
              + Tab
            </button>
          )}

          {onStampToChart && (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                onStampToChart();
              }}
              className={`px-1.5 py-0.5 rounded border font-bold shrink-0 cursor-pointer ${
                paperMode
                  ? 'bg-indigo-50 hover:bg-indigo-100 border-indigo-400 text-indigo-900'
                  : 'bg-slate-800 hover:bg-slate-700 border-indigo-500/40 text-indigo-300'
              }`}
              title="Stamp this chord voicing into the active measure of Chart Writer"
            >
              + Chart
            </button>
          )}

          {onApply && !onStampToTab && (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                onApply();
              }}
              className={`px-1.5 py-0.5 rounded border font-bold shrink-0 cursor-pointer ${
                paperMode
                  ? 'bg-slate-100 hover:bg-slate-200 border-slate-400 text-slate-900'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-amber-300'
              }`}
              title={`Apply grip (${applyLabel})`}
            >
              {applyLabel}
            </button>
          )}

          {onDelete && (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                onDelete();
              }}
              title="Remove stamped grip"
              className={`p-1 rounded border cursor-pointer ${
                paperMode
                  ? 'bg-rose-50 hover:bg-rose-100 border-rose-300 text-rose-700'
                  : 'bg-slate-900 hover:bg-rose-950 border-slate-800 text-slate-400 hover:text-rose-300'
              }`}
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
