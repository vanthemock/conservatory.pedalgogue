import React from 'react';
import { NeckType, WorkstationMode } from '../types/pedalSteel';
import { PedalSteelGuitar } from '../utils/musicTheory';

interface MobilePedalDockProps {
  currentNeck: NeckType;
  onNeckChange: (neck: NeckType) => void;
  psg: PedalSteelGuitar;
  highlightedFret: number;
  onFretNudge: (delta: number) => void;
  onPedalToggle: (mech: string) => void;
  onReleaseAllMechs: () => void;
  onStrum: () => void;
  onStamp: () => void;
  activeMode: WorkstationMode;
  onModeChange: (mode: WorkstationMode) => void;
  onClose: () => void;
}

export const MobilePedalDock: React.FC<MobilePedalDockProps> = ({
  currentNeck,
  onNeckChange,
  psg,
  highlightedFret,
  onFretNudge,
  onPedalToggle,
  onReleaseAllMechs,
  onStrum,
  onStamp,
  activeMode,
  onModeChange,
  onClose
}) => {
  const [collapsed, setCollapsed] = React.useState(false);
  const activeList = Object.keys(psg.actuated).filter(m => psg.actuated[m]);

  // Build 1-thumb combos based on neck
  const getNeckCombos = (): string[][] => {
    if (currentNeck === 'e9') {
      return [
        ['A', 'B'],
        ['B', 'C'],
        ['A', 'LKL'],
        ['A', 'LKR'],
        ['B', 'LKL'],
        ['B', 'LKR']
      ];
    }
    if (currentNeck === 'u12') {
      const b6Lever = psg.allMechanisms.find(m => psg.pedals[m]?.[3] === -1 && psg.pedals[m]?.[7] === -1);
      return [
        ['A', 'B'],
        ['B', 'C'],
        ['A', 'LKL'],
        ...(b6Lever ? [
          [b6Lever, 'P5'],
          [b6Lever, 'P6'],
          [b6Lever, 'P7']
        ] : [])
      ];
    }
    return [
      ['P5', 'P6'],
      ['P6', 'P7'],
      ['P5', 'P7'],
      ['P7', 'RKR'],
      ['P6', 'RKR']
    ];
  };

  const combos = getNeckCombos().filter(pair => pair.every(m => psg.allMechanisms.includes(m)));

  const handleComboClick = (pair: string[]) => {
    const isComboActive = pair.every(m => !!psg.actuated[m]) && activeList.length === pair.length;
    if (isComboActive) {
      psg.resetStrings();
    } else {
      const act: Record<string, boolean> = {};
      pair.forEach(m => { act[m] = true; });
      psg.applyActuatedState(act);
    }
    onStrum();
  };

  const handleNeckCycle = () => {
    const order: NeckType[] = ['c6', 'e9', 'u12'];
    const nextIdx = (order.indexOf(currentNeck) + 1) % order.length;
    onNeckChange(order[nextIdx]);
  };

  const modes: { id: WorkstationMode; label: string }[] = [
    { id: 'chord', label: 'Chords' },
    { id: 'scale', label: 'Scales' },
    { id: 'gripanalyzer', label: 'Grip' },
    { id: 'progression', label: 'Prog' },
    { id: 'tabwriter', label: 'Tab' },
    { id: 'nnschart', label: 'Chart' },
    { id: 'righthand', label: 'Drills' },
    { id: 'quiz', label: 'Quiz' }
  ];

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 bg-slate-900/95 backdrop-blur-md border-t-2 border-amber-500/50 px-2.5 py-2 shadow-2xl">
      <div className="max-w-[1560px] mx-auto flex flex-col gap-1.5">
        {/* Row 1: Transport, Fret Nudge & Active Status */}
        <div className="flex items-center justify-between gap-1.5 text-[11px] font-mono">
          <div className="flex items-center gap-1 min-w-0">
            <button
              type="button"
              onClick={handleNeckCycle}
              className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-extrabold uppercase shrink-0 cursor-pointer"
              title="Tap to switch C6 / E9 / U12 Neck"
            >
              {currentNeck.toUpperCase()}
            </button>
            <div className="inline-flex items-center rounded bg-slate-950 border border-slate-700">
              <button
                type="button"
                onClick={() => onFretNudge(-1)}
                className="px-1.5 py-0.5 text-sky-300 font-extrabold cursor-pointer"
              >
                ◀
              </button>
              <span className="px-1.5 py-0.5 text-white font-bold">
                F{highlightedFret}
              </span>
              <button
                type="button"
                onClick={() => onFretNudge(1)}
                className="px-1.5 py-0.5 text-sky-300 font-extrabold cursor-pointer"
              >
                ▶
              </button>
            </div>
            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-bold text-[10px] truncate max-w-[120px]">
              {activeList.length ? activeList.join('+') : 'Open'}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onReleaseAllMechs}
              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-bold cursor-pointer"
            >
              0-UP
            </button>
            <button
              type="button"
              onClick={onStrum}
              className="px-2.5 py-1 rounded bg-sky-600 text-white font-extrabold shadow cursor-pointer"
            >
              STRUM
            </button>
            <button
              type="button"
              onClick={onStamp}
              className="px-2 py-1 rounded bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold cursor-pointer"
            >
              +TAB
            </button>
            <button
              type="button"
              onClick={() => setCollapsed(!collapsed)}
              className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-slate-300 font-bold cursor-pointer"
              title="Minimize/Expand Pedal Rows"
            >
              {collapsed ? '▲' : '▼'}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-1.5 py-1 text-slate-400 hover:text-white font-bold cursor-pointer"
              title="Close bottom dock"
            >
              &times;
            </button>
          </div>
        </div>

        {/* Collapsible Body */}
        {!collapsed && (
          <div className="space-y-1.5">
            {/* Row 2: Individual Pedals & Levers */}
            <div className="flex items-center gap-1.5 overflow-x-auto studio-scroll py-0.5">
              {psg.allMechanisms.map(mech => {
                const active = !!psg.actuated[mech];
                return (
                  <button
                    key={mech}
                    type="button"
                    onClick={() => onPedalToggle(mech)}
                    className={`px-3 py-1.5 rounded text-xs font-mono font-extrabold whitespace-nowrap border transition-all shrink-0 cursor-pointer ${
                      active
                        ? 'bg-amber-500 text-slate-950 border-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.45)]'
                        : 'bg-slate-800 text-slate-200 border-slate-700'
                    }`}
                  >
                    {mech.replace('_Half', ' ½').replace('_Full', ' Full')}
                  </button>
                );
              })}
            </div>

            {/* Row 3: One-Thumb Multi-Pedal Combo Macros */}
            {combos.length > 0 && (
              <div className="flex items-center gap-1 overflow-x-auto studio-scroll pb-0.5">
                <span className="text-[9px] font-mono uppercase text-amber-400 font-bold shrink-0 mr-0.5">
                  Combos:
                </span>
                <div className="flex items-center gap-1">
                  {combos.map(pair => {
                    const isComboActive = pair.every(m => !!psg.actuated[m]) && activeList.length === pair.length;
                    return (
                      <button
                        key={pair.join('+')}
                        type="button"
                        onClick={() => handleComboClick(pair)}
                        className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold whitespace-nowrap border shrink-0 transition-all cursor-pointer ${
                          isComboActive
                            ? 'bg-teal-500 text-slate-950 border-teal-200 font-extrabold shadow'
                            : 'bg-slate-950 text-sky-300 border-slate-700 hover:border-sky-400'
                        }`}
                      >
                        {pair.map(m => m.replace('_Half', '½').replace('_Full', '')).join('+')}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Row 4: Quick Thumb Mode Switcher */}
            <div className="grid grid-cols-7 gap-1 pt-1 border-t border-slate-800/90 font-console uppercase text-[10px]">
              {modes.map(m => {
                const isAct = activeMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onModeChange(m.id)}
                    className={`py-1 rounded text-center font-bold truncate cursor-pointer ${
                      isAct ? 'bg-sky-600 text-white shadow' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
