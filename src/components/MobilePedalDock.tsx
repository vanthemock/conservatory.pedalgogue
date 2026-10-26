import React from 'react';
import { Compass, FlaskConical, Target, FileEdit } from 'lucide-react';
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
  onClose?: () => void;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
}

type PrimaryGroupKey = 'explore' | 'labs' | 'practice' | 'write';

const PRIMARY_NAV_GROUPS: {
  id: PrimaryGroupKey;
  label: string;
  modes: { id: WorkstationMode; label: string }[];
}[] = [
  {
    id: 'explore',
    label: 'Explore',
    modes: [
      { id: 'chord', label: 'Chords' },
      { id: 'scale', label: 'Scales' }
    ]
  },
  {
    id: 'labs',
    label: 'Labs',
    modes: [
      { id: 'gripanalyzer', label: 'Grip Lab' },
      { id: 'progression', label: 'Progression Lab' }
    ]
  },
  {
    id: 'practice',
    label: 'Practice',
    modes: [
      { id: 'righthand', label: 'Picking Drills' },
      { id: 'quiz', label: 'Trainer' }
    ]
  },
  {
    id: 'write',
    label: 'Write',
    modes: [
      { id: 'nnschart', label: 'Chart Writer' },
      { id: 'tabwriter', label: 'Tab Writer' }
    ]
  }
];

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
  collapsed: controlledCollapsed,
  onCollapsedChange
}) => {
  const [internalCollapsed, setInternalCollapsed] = React.useState(false);
  const [minimizedToPill, setMinimizedToPill] = React.useState(false);
  const dockRef = React.useRef<HTMLDivElement | null>(null);

  const isCollapsed = controlledCollapsed !== undefined ? controlledCollapsed : internalCollapsed;
  const setCollapsed = (next: boolean) => {
    setInternalCollapsed(next);
    onCollapsedChange?.(next);
  };

  // Synchronize --pg-dock-height dynamically with actual rendered dock height
  React.useEffect(() => {
    const el = dockRef.current;
    if (!el || typeof document === 'undefined') return;
    const updateVar = () => {
      const h = Math.max(56, Math.round(el.getBoundingClientRect().height));
      document.documentElement.style.setProperty('--pg-dock-height', `${h}px`);
    };
    updateVar();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateVar);
      ro.observe(el);
      return () => ro.disconnect();
    }
  }, [isCollapsed, minimizedToPill, activeMode, currentNeck]);

  const activeList = Object.keys(psg.actuated).filter(m => psg.actuated[m]);

  const triggerHaptic = () => {
    try {
      navigator.vibrate?.(10);
    } catch {}
  };

  // Determine raise vs lower indicator for a mechanism
  const getMechDirectionInfo = (mech: string) => {
    const changes = psg.pedals[mech] || {};
    const deltas = Object.values(changes).filter((v): v is number => typeof v === 'number' && v !== 0);
    const hasRaise = deltas.some(d => d > 0);
    const hasLower = deltas.some(d => d < 0);
    let kneeArrow = '';
    if (mech.startsWith('LKL') || mech.startsWith('RKL')) kneeArrow = '← ';
    else if (mech.startsWith('LKV') || mech.startsWith('RKV')) kneeArrow = '↑ ';
    else if (mech.startsWith('LKR') || mech.startsWith('RKR')) kneeArrow = '→ ';

    return {
      kneeArrow,
      hasRaise,
      hasLower,
      isKnee: mech.startsWith('LK') || mech.startsWith('RK'),
      isLeftKnee: mech.startsWith('LK'),
      isRightKnee: mech.startsWith('RK')
    };
  };

  // Separate mechanisms into Floor Pedals, Left Knee Paddles, Right Knee Paddles
  const floorPedals = psg.allMechanisms.filter(m => !m.startsWith('LK') && !m.startsWith('RK'));
  const leftKneeLevers = psg.allMechanisms.filter(m => m.startsWith('LK'));
  const rightKneeLevers = psg.allMechanisms.filter(m => m.startsWith('RK'));

  // Build 1-thumb combos based on neck
  const getNeckCombos = (): { pair: string[]; display: string }[] => {
    if (currentNeck === 'e9') {
      return [
        { pair: ['A', 'B'], display: 'A+B' },
        { pair: ['B', 'C'], display: 'B+C' },
        { pair: ['A', 'LKL'], display: 'A+F(LKL)' },
        { pair: ['A', 'LKR'], display: 'A+E(LKR)' },
        { pair: ['B', 'LKL'], display: 'B+LKL' },
        { pair: ['B', 'LKR'], display: 'B+LKR' }
      ];
    }
    if (currentNeck === 'u12') {
      const b6Lever = psg.allMechanisms.find(m => psg.pedals[m]?.[3] === -1 && psg.pedals[m]?.[7] === -1);
      return [
        { pair: ['A', 'B'], display: 'A+B' },
        { pair: ['B', 'C'], display: 'B+C' },
        { pair: ['A', 'LKL'], display: 'A+F(LKL)' },
        ...(b6Lever
          ? [
              { pair: [b6Lever, 'P5'], display: `${b6Lever}+P5` },
              { pair: [b6Lever, 'P6'], display: `${b6Lever}+P6` },
              { pair: [b6Lever, 'P7'], display: `${b6Lever}+P7` }
            ]
          : [])
      ];
    }
    return [
      { pair: ['P5', 'P6'], display: 'P5+P6' },
      { pair: ['P6', 'P7'], display: 'P6+P7' },
      { pair: ['P5', 'P7'], display: 'P5+P7' },
      { pair: ['P7', 'RKR'], display: 'P7+RKR' },
      { pair: ['P6', 'RKR'], display: 'P6+RKR' }
    ];
  };

  const combos = getNeckCombos().filter(item => item.pair.every(m => psg.allMechanisms.includes(m)));

  const handleComboClick = (pair: string[]) => {
    triggerHaptic();
    const isComboActive = pair.every(m => !!psg.actuated[m]) && activeList.length === pair.length;
    if (isComboActive) {
      psg.resetStrings();
    } else {
      const act: Record<string, boolean> = {};
      pair.forEach(m => {
        act[m] = true;
      });
      psg.applyActuatedState(act);
    }
    onStrum();
  };

  const handleNeckCycle = () => {
    triggerHaptic();
    const order: NeckType[] = ['c6', 'e9', 'u12'];
    const nextIdx = (order.indexOf(currentNeck) + 1) % order.length;
    onNeckChange(order[nextIdx]);
  };

  const activeGroupObj =
    PRIMARY_NAV_GROUPS.find(g => g.modes.some(m => m.id === activeMode)) || PRIMARY_NAV_GROUPS[0];

  const renderMechButton = (mech: string) => {
    const active = !!psg.actuated[mech];
    const info = getMechDirectionInfo(mech);
    const cleanName = mech.replace('_Half', ' ½').replace('_Full', '');
    return (
      <button
        key={mech}
        type="button"
        data-testid={`mobile-dock-mech-${mech}`}
        onClick={() => {
          triggerHaptic();
          onPedalToggle(mech);
        }}
        className={`min-h-[44px] min-w-[52px] px-2.5 py-1.5 rounded-lg text-xs font-mono font-extrabold whitespace-nowrap border transition-all shrink-0 flex items-center justify-center gap-1 cursor-pointer ${
          active
            ? 'bg-amber-500 text-slate-950 border-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.45)]'
            : 'bg-slate-800/95 text-slate-100 border-slate-700'
        }`}
      >
        {info.kneeArrow && (
          <span className={active ? 'text-slate-950' : 'text-sky-300'}>{info.kneeArrow.trim()}</span>
        )}
        <span>{cleanName}</span>
        {info.hasRaise && (
          <span
            className={`text-[10px] font-black ${active ? 'text-slate-950' : 'text-amber-400'}`}
            title="Raises string pitch"
          >
            ↑
          </span>
        )}
        {info.hasLower && (
          <span
            className={`text-[10px] font-black ${active ? 'text-slate-950' : 'text-cyan-300'}`}
            title="Lowers string pitch"
          >
            ↓
          </span>
        )}
      </button>
    );
  };

  return (
    <div
      id="mobilePedalDock"
      ref={dockRef}
      data-testid="mobile-pedal-dock"
      className="mobile-pedal-dock no-print fixed bottom-0 inset-x-0 z-40 bg-slate-950/98 backdrop-blur-md border-t-2 border-amber-500/50 shadow-2xl pb-[env(safe-area-inset-bottom,0px)]"
    >
      <div className="max-w-[1560px] mx-auto flex flex-col">
        {/* TIER A: Floating Pedal & Transport Deck (Directly Above Bottom Nav) */}
        {!minimizedToPill ? (
          <div className="px-2.5 pt-1.5 pb-1.5 border-b border-slate-800/90 space-y-1.5">
            {/* Collapsed Transport Bar (44px height) */}
            <div className="min-h-[44px] flex items-center justify-between gap-1 text-[11px] font-mono">
              <div className="flex items-center gap-1 min-w-0">
                <button
                  type="button"
                  onClick={handleNeckCycle}
                  data-testid="mobile-dock-neck-cycle"
                  className="min-h-[38px] px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 font-extrabold uppercase shrink-0 cursor-pointer"
                  title="Tap to switch C6 / E9 / U12 Neck"
                >
                  {currentNeck.toUpperCase()}
                </button>
                <div className="inline-flex items-center rounded-lg bg-slate-900 border border-slate-700 min-h-[38px]">
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic();
                      onFretNudge(-1);
                    }}
                    data-testid="mobile-dock-fret-prev"
                    className="px-2.5 py-1 text-sky-300 font-extrabold cursor-pointer min-h-[36px]"
                    aria-label="Previous Fret"
                  >
                    ◀
                  </button>
                  <span className="px-1.5 py-1 text-white font-bold tabular-nums">
                    F{highlightedFret}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic();
                      onFretNudge(1);
                    }}
                    data-testid="mobile-dock-fret-next"
                    className="px-2.5 py-1 text-sky-300 font-extrabold cursor-pointer min-h-[36px]"
                    aria-label="Next Fret"
                  >
                    ▶
                  </button>
                </div>
                <span
                  data-testid="mobile-dock-active-pulls-badge"
                  className="px-2 py-1 rounded-md bg-slate-900 border border-amber-500/40 text-[#fbbf24] font-extrabold text-[10.5px] truncate max-w-[100px]"
                >
                  {activeList.length ? activeList.join('+') : 'Open'}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic();
                    onReleaseAllMechs();
                  }}
                  data-testid="mobile-dock-release-all"
                  className="min-h-[38px] px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-bold cursor-pointer"
                >
                  0-UP
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic();
                    onStrum();
                  }}
                  data-testid="mobile-dock-strum-btn"
                  className="min-h-[38px] px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-extrabold shadow cursor-pointer"
                >
                  ▶ STRUM
                </button>
                <button
                  type="button"
                  onClick={() => {
                    triggerHaptic();
                    onStamp();
                  }}
                  data-testid="mobile-dock-stamp-tab"
                  className="hidden sm:inline-flex items-center min-h-[38px] px-2 py-1 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold cursor-pointer"
                >
                  +TAB
                </button>
                <button
                  type="button"
                  onClick={() => setCollapsed(!isCollapsed)}
                  data-testid="mobile-dock-toggle-drawer-btn"
                  className="min-h-[38px] px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-amber-300 font-bold cursor-pointer"
                  title="Minimize or Expand Thumb Pedal Drawer"
                >
                  {isCollapsed ? '▲ PEDALS' : '▼ HIDE'}
                </button>
              </div>
            </div>

            {/* Expanded Thumb Drawer (Row A: Pedals & Spatial Knee Paddles, Row B: Combo Macros) */}
            {!isCollapsed && (
              <div className="space-y-1.5 pt-0.5">
                {/* Row A — Individual Pedals & Spatial Knee Paddles */}
                <div
                  data-testid="mobile-dock-row-pedals"
                  className="flex items-center gap-1.5 overflow-x-auto studio-scroll py-0.5"
                >
                  {/* Floor Pedals */}
                  <div className="inline-flex items-center gap-1 shrink-0">
                    {floorPedals.map(mech => renderMechButton(mech))}
                  </div>

                  {/* Left Knee Spatial Group [ ← LKL | ↑ LKV | → LKR ] */}
                  {leftKneeLevers.length > 0 && (
                    <div
                      data-testid="mobile-dock-left-knee-group"
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xl bg-slate-900/95 border border-sky-500/30 shrink-0"
                    >
                      <span className="text-[9px] font-mono font-bold uppercase text-sky-400 px-1">
                        LK
                      </span>
                      {leftKneeLevers.map(mech => renderMechButton(mech))}
                    </div>
                  )}

                  {/* Right Knee Spatial Group [ ← RKL | ↑ RKV | → RKR ] */}
                  {rightKneeLevers.length > 0 && (
                    <div
                      data-testid="mobile-dock-right-knee-group"
                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xl bg-slate-900/95 border border-purple-500/30 shrink-0"
                    >
                      <span className="text-[9px] font-mono font-bold uppercase text-purple-300 px-1">
                        RK
                      </span>
                      {rightKneeLevers.map(mech => renderMechButton(mech))}
                    </div>
                  )}
                </div>

                {/* Row B — One-Thumb Combo Macros */}
                {combos.length > 0 && (
                  <div
                    data-testid="mobile-dock-row-combos"
                    className="flex items-center gap-1.5 overflow-x-auto studio-scroll pb-0.5"
                  >
                    <span className="text-[9.5px] font-mono uppercase text-amber-400 font-bold shrink-0 mr-0.5">
                      Combos:
                    </span>
                    <div className="flex items-center gap-1.5">
                      {combos.map(item => {
                        const isComboActive =
                          item.pair.every(m => !!psg.actuated[m]) &&
                          activeList.length === item.pair.length;
                        return (
                          <button
                            key={item.pair.join('+')}
                            type="button"
                            data-testid={`mobile-dock-combo-${item.pair.join('-')}`}
                            onClick={() => handleComboClick(item.pair)}
                            className={`min-h-[40px] px-3 py-1 rounded-full text-xs font-mono font-bold whitespace-nowrap border shrink-0 transition-all cursor-pointer ${
                              isComboActive
                                ? 'bg-teal-500 text-slate-950 border-teal-200 font-extrabold shadow'
                                : 'bg-slate-900 text-sky-300 border-slate-700 hover:border-sky-400'
                            }`}
                          >
                            {item.display}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Minimized Pill Strip */
          <div className="px-2.5 py-1 border-b border-slate-800/80 flex items-center justify-between text-[11px] font-mono">
            <span className="text-slate-300">
              <strong className="text-amber-300">{currentNeck.toUpperCase()}</strong> · F{highlightedFret} ·{' '}
              <strong className="text-sky-300">{activeList.length ? activeList.join('+') : 'Open'}</strong>
            </span>
            <button
              type="button"
              onClick={() => setMinimizedToPill(false)}
              className="px-2.5 py-1 rounded bg-amber-500 text-slate-950 font-extrabold cursor-pointer"
            >
              ▲ Expand Pedal Deck
            </button>
          </div>
        )}

        {/* Active Group 2-Pill Sub-Switcher (e.g. Chords | Scales) */}
        <div className="px-2.5 py-1 bg-slate-900/90 border-b border-slate-800/80 flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 flex-1">
            {activeGroupObj.modes.map(sub => {
              const isSubActive = activeMode === sub.id;
              return (
                <button
                  key={sub.id}
                  type="button"
                  data-testid={`mobile-subnav-${sub.id}`}
                  onClick={() => {
                    triggerHaptic();
                    onModeChange(sub.id);
                  }}
                  className={`flex-1 min-h-[34px] px-3 py-1 rounded-lg font-mono text-xs font-extrabold transition-all cursor-pointer ${
                    isSubActive
                      ? 'bg-sky-600 text-white shadow'
                      : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-white'
                  }`}
                >
                  {sub.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setMinimizedToPill(prev => !prev)}
            data-testid="mobile-dock-minimize-pill-btn"
            className="px-2 py-1 rounded bg-slate-950 border border-slate-800 text-[10px] font-mono font-bold text-slate-400 hover:text-white shrink-0 cursor-pointer"
            title="Minimize or Restore Floating Pedal Deck"
          >
            {minimizedToPill ? '▲ Deck' : '▼ Pill'}
          </button>
        </div>

        {/* TIER B: Permanent 4-Group Bottom Navigation Bar (height: 56px) */}
        <nav
          aria-label="Mobile Primary Navigation"
          data-testid="mobile-bottom-primary-nav"
          className="h-[56px] px-2 grid grid-cols-4 gap-1.5 items-center bg-slate-950"
        >
          {PRIMARY_NAV_GROUPS.map(grp => {
            const isGroupActive = grp.modes.some(m => m.id === activeMode);
            const IconComp =
              grp.id === 'explore'
                ? Compass
                : grp.id === 'labs'
                ? FlaskConical
                : grp.id === 'practice'
                ? Target
                : FileEdit;

            return (
              <button
                key={grp.id}
                type="button"
                data-testid={`mobile-primary-group-${grp.id}`}
                onClick={() => {
                  triggerHaptic();
                  if (isGroupActive) {
                    // Toggle between the 2 modes in this group if tapped again
                    const curIdx = grp.modes.findIndex(m => m.id === activeMode);
                    const nextMode = grp.modes[(curIdx + 1) % grp.modes.length];
                    onModeChange(nextMode.id);
                  } else {
                    onModeChange(grp.modes[0].id);
                  }
                }}
                className={`min-h-[48px] min-w-[76px] rounded-xl border flex flex-col items-center justify-center gap-0.5 font-console transition-all cursor-pointer ${
                  isGroupActive
                    ? 'bg-sky-600/25 border-sky-400 text-white shadow-[0_0_12px_rgba(14,165,233,0.25)]'
                    : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center gap-1">
                  <IconComp
                    className={`w-3.5 h-3.5 ${isGroupActive ? 'text-amber-300' : 'text-slate-400'}`}
                  />
                  <span className="text-xs font-extrabold tracking-tight">{grp.label}</span>
                </div>
                <span className="text-[9.5px] font-mono text-slate-400 truncate max-w-full px-1">
                  {grp.modes.map(m => (m.id === activeMode ? `•${m.label.split(' ')[0]}` : m.label.split(' ')[0])).join(' / ')}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
