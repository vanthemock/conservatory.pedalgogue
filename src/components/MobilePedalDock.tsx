import React from 'react';
import { Compass, Layers, Music2, GraduationCap, Play, Square, Volume2, SlidersHorizontal, Eye, EyeOff } from 'lucide-react';
import { NeckType, WorkstationMode } from '../types/pedalSteel';
import { PedalSteelGuitar } from '../utils/musicTheory';
import {
  STUDIO_AREAS,
  getStudioModeMeta,
  StudioAreaId
} from '../constants/studioNavigation';
import {
  SWEET_SPOT_FRETS,
  resolveMomentaryTreadleTransition,
  resolveMobileDockContextAction
} from '../utils/mobileUxEngine';

interface MobilePedalDockProps {
  currentNeck: NeckType;
  onNeckChange: (neck: NeckType) => void;
  psg: PedalSteelGuitar;
  highlightedFret: number;
  onFretNudge: (delta: number) => void;
  onFretJump?: (fret: number) => void;
  onPedalToggle: (mech: string) => void;
  onReleaseAllMechs: () => void;
  onStrum: () => void;
  onStamp: () => void;
  activeMode: WorkstationMode;
  onModeChange: (mode: WorkstationMode) => void;
  isNeckCollapsed?: boolean;
  onToggleNeckCollapsed?: () => void;
  isTransportPlaying?: boolean;
  onToggleTransportPlay?: () => void;
  onClose?: () => void;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
}

const AREA_ICONS: Record<StudioAreaId, React.ComponentType<{ className?: string }>> = {
  play: Compass,
  build: Layers,
  compose: Music2,
  practice: GraduationCap
};

export const MobilePedalDock: React.FC<MobilePedalDockProps> = ({
  currentNeck,
  psg,
  highlightedFret,
  onFretNudge,
  onFretJump,
  onPedalToggle,
  onReleaseAllMechs,
  onStrum,
  activeMode,
  onModeChange,
  isNeckCollapsed = false,
  onToggleNeckCollapsed,
  isTransportPlaying = false,
  onToggleTransportPlay
}) => {
  const dockRef = React.useRef<HTMLDivElement | null>(null);
  const [treadlesOpen, setTreadlesOpen] = React.useState<boolean>(false);
  const [touchMode, setTouchMode] = React.useState<'latch' | 'momentary'>('latch');

  // Synchronize --pg-dock-height, --pg-dock-offset, and --pg-bottom-shell-h dynamically with actual rendered dock height
  React.useEffect(() => {
    const el = dockRef.current;
    if (!el || typeof document === 'undefined') return;
    const updateVar = () => {
      const h = Math.max(40, Math.round(el.getBoundingClientRect().height));
      document.documentElement.style.setProperty('--pg-dock-height', `${h}px`);
      document.documentElement.style.setProperty('--pg-dock-offset', `${h}px`);
      document.documentElement.style.setProperty('--pg-bottom-shell-h', `${h}px`);
      document.body.style.setProperty('--pg-dock-offset', `${h}px`);
    };
    updateVar();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateVar);
      ro.observe(el);
      return () => {
        ro.disconnect();
        document.documentElement.style.setProperty('--pg-dock-offset', '0px');
        document.documentElement.style.setProperty('--pg-bottom-shell-h', '0px');
        document.body.style.setProperty('--pg-dock-offset', '0px');
      };
    }
    return () => {
      document.documentElement.style.setProperty('--pg-dock-offset', '0px');
      document.documentElement.style.setProperty('--pg-bottom-shell-h', '0px');
      document.body.style.setProperty('--pg-dock-offset', '0px');
    };
  }, [activeMode, currentNeck, treadlesOpen]);

  const triggerHaptic = () => {
    try {
      navigator.vibrate?.(10);
    } catch {}
  };

  const activeArea =
    STUDIO_AREAS.find(a => a.modes.includes(activeMode)) || STUDIO_AREAS[0];
  const mechKeys = Object.keys(psg.pedals || {});
  const activeMechs = mechKeys.filter(m => Boolean(psg.actuated?.[m]));
  const contextAction = resolveMobileDockContextAction(activeMode, Boolean(isTransportPlaying));

  const handleMechPointer = (mech: string, phase: 'down' | 'up') => {
    const res = resolveMomentaryTreadleTransition(psg.actuated || {}, mech, phase, touchMode);
    if (res.shouldToggle) {
      triggerHaptic();
      onPedalToggle(mech);
    }
  };

  return (
    <div
      id="mobileBottomShell"
      ref={dockRef}
      data-testid="mobile-pedal-dock"
      className="mobile-pedal-dock no-print fixed bottom-0 inset-x-0 z-40 backdrop-blur-md shadow-2xl pb-[env(safe-area-inset-bottom,0px)]"
      style={{
        backgroundColor: 'var(--pg-bg-surface)',
        borderTop: '1px solid var(--pg-border)'
      }}
    >
      <div className="max-w-[1560px] mx-auto flex flex-col">
        {/* Collapsible Expressive Treadle & Fret Drawer */}
        {treadlesOpen && (
          <div
            data-testid="mobile-treadle-drawer"
            className="px-2 py-2 space-y-2 border-b font-mono text-[11px]"
            style={{
              backgroundColor: 'var(--pg-bg-elevated)',
              borderColor: 'var(--pg-border)'
            }}
          >
            {/* Bar Nudge + Landmark Frets + Hold/Latch Mode */}
            <div className="flex items-center justify-between gap-1.5">
              <div className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-950/90 overflow-hidden shrink-0">
                <button
                  type="button"
                  data-testid="mobile-dock-fret-prev"
                  onClick={() => {
                    triggerHaptic();
                    onFretNudge(-1);
                  }}
                  className="px-2 py-1 text-slate-200 hover:bg-slate-800 active:bg-slate-700 font-bold cursor-pointer"
                  aria-label="Slide Bar Down 1 Fret"
                >
                  ◀
                </button>
                <span className="px-1.5 text-[10.5px] font-black text-amber-300 tabular-nums">
                  Fr {highlightedFret}
                </span>
                <button
                  type="button"
                  data-testid="mobile-dock-fret-next"
                  onClick={() => {
                    triggerHaptic();
                    onFretNudge(1);
                  }}
                  className="px-2 py-1 text-slate-200 hover:bg-slate-800 active:bg-slate-700 font-bold cursor-pointer"
                  aria-label="Slide Bar Up 1 Fret"
                >
                  ▶
                </button>
              </div>

              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar min-w-0 flex-1">
                {SWEET_SPOT_FRETS.map(f => (
                  <button
                    key={f}
                    type="button"
                    data-testid={`mobile-dock-sweet-fret-${f}`}
                    onClick={() => {
                      triggerHaptic();
                      if (onFretJump) onFretJump(f);
                      else onFretNudge(f - highlightedFret);
                    }}
                    className={`px-2 py-1 rounded-md border text-[10px] font-bold shrink-0 cursor-pointer transition-colors ${
                      highlightedFret === f
                        ? 'bg-amber-500 text-slate-950 border-amber-300'
                        : 'bg-slate-900 text-slate-300 border-slate-700'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>

              {mechKeys.length > 0 && (
                <div className="inline-flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    data-testid="mobile-treadle-mode-toggle"
                    onClick={() => setTouchMode(prev => (prev === 'momentary' ? 'latch' : 'momentary'))}
                    className={`px-2 py-1 rounded-md border text-[10px] font-bold cursor-pointer ${
                      touchMode === 'momentary'
                        ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                        : 'bg-amber-500/20 border-amber-400 text-amber-300'
                    }`}
                    title="Switch between momentary Hold (squeeze while pressed) and sticky Latch toggle"
                  >
                    {touchMode === 'momentary' ? 'Hold' : 'Latch'}
                  </button>
                  {activeMechs.length > 0 && (
                    <button
                      type="button"
                      data-testid="mobile-treadle-open-btn"
                      onClick={() => {
                        triggerHaptic();
                        onReleaseAllMechs();
                      }}
                      className="px-2 py-1 rounded-md border border-rose-500/40 bg-rose-950/60 text-rose-300 text-[10px] font-bold cursor-pointer"
                    >
                      Open
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Expressive Pedal & Knee-Lever Thumb Pads */}
            {mechKeys.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                {mechKeys.map(mech => {
                  const isAct = Boolean(psg.actuated?.[mech]);
                  const dispLabel = mech.replace('_Half', '½').replace('_Full', '');
                  return (
                    <button
                      key={mech}
                      type="button"
                      data-testid={`mobile-dock-pedal-${mech}`}
                      data-mech-id={mech}
                      aria-pressed={isAct}
                      onClick={() => {
                        if (touchMode === 'latch') {
                          handleMechPointer(mech, 'down');
                        }
                      }}
                      onPointerDown={e => {
                        if (touchMode !== 'momentary') return;
                        e.preventDefault();
                        handleMechPointer(mech, 'down');
                      }}
                      onPointerUp={() => {
                        if (touchMode === 'momentary') handleMechPointer(mech, 'up');
                      }}
                      onPointerCancel={() => {
                        if (touchMode === 'momentary') handleMechPointer(mech, 'up');
                      }}
                      onPointerLeave={() => {
                        if (touchMode === 'momentary') handleMechPointer(mech, 'up');
                      }}
                      className={`pedal-btn min-h-[40px] min-w-[46px] px-2.5 rounded-lg border font-mono text-xs font-black shrink-0 flex items-center justify-center ${
                        touchMode === 'momentary' ? 'touch-none' : 'touch-manipulation'
                      } select-none cursor-pointer transition-all ${
                        isAct
                          ? 'bg-amber-500 text-slate-950 border-amber-300 shadow-md scale-[0.98]'
                          : 'bg-slate-900 text-slate-200 border-slate-700 active:bg-slate-800'
                      }`}
                    >
                      {dispLabel}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Active Studio Area 2-Mode Switcher + Quick Dock Utilities */}
        <div
          className="px-2 py-1 flex items-center justify-between gap-1.5"
          style={{
            backgroundColor: 'var(--pg-bg-recessed)',
            borderBottom: '1px solid var(--pg-border)'
          }}
        >
          <div className="inline-flex items-center gap-1 flex-1 min-w-0">
            {activeArea.modes.map(modeId => {
              const meta = getStudioModeMeta(modeId);
              const isSubActive = activeMode === modeId;
              const shortModeLabels: Record<string, string> = {
                chord: 'Chords',
                scale: 'Scales',
                gripanalyzer: 'Identifier',
                progression: 'Voice Lead',
                nnschart: 'Charts',
                tabwriter: 'Tab & Staff',
                quiz: 'Trainer',
                righthand: 'Picking'
              };
              const mobileLabel = shortModeLabels[modeId] || meta.name;
              return (
                <button
                  key={modeId}
                  type="button"
                  data-testid={`mobile-subnav-${modeId}`}
                  title={meta.name}
                  onClick={() => {
                    triggerHaptic();
                    onModeChange(modeId);
                  }}
                  className="flex-1 min-w-0 min-h-[30px] px-1.5 py-0.5 rounded-md font-ui text-[10.5px] font-semibold transition-all cursor-pointer whitespace-nowrap"
                  style={
                    isSubActive
                      ? {
                          backgroundColor: 'var(--pg-bg-elevated)',
                          color: 'var(--pg-text-main)',
                          border: '1px solid var(--pg-border-bright)'
                        }
                      : {
                          backgroundColor: 'transparent',
                          color: 'var(--pg-text-muted)',
                          border: '1px solid var(--pg-border)'
                        }
                  }
                >
                  {mobileLabel}
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center gap-1 shrink-0">
            {onToggleNeckCollapsed && (
              <button
                type="button"
                data-testid="mobile-dock-neck-btn"
                onClick={() => {
                  triggerHaptic();
                  onToggleNeckCollapsed();
                }}
                className="min-h-[30px] px-2 rounded-md border font-mono text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                style={{
                  backgroundColor: isNeckCollapsed ? 'transparent' : 'var(--pg-bg-elevated)',
                  borderColor: isNeckCollapsed ? 'var(--pg-border)' : 'var(--pg-accent-sky)',
                  color: isNeckCollapsed ? 'var(--pg-text-muted)' : 'var(--pg-accent-sky)'
                }}
                title={isNeckCollapsed ? 'Show Fretboard Neck' : 'Hide Fretboard Neck'}
              >
                {isNeckCollapsed ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                <span>Neck</span>
              </button>
            )}

            <button
              type="button"
              data-testid="mobile-dock-treadles-btn"
              onClick={() => {
                triggerHaptic();
                setTreadlesOpen(prev => !prev);
              }}
              className="min-h-[30px] px-2 rounded-md border font-mono text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
              style={
                treadlesOpen || activeMechs.length > 0
                  ? {
                      backgroundColor: 'var(--pg-accent-wash)',
                      borderColor: 'var(--pg-accent-amber)',
                      color: 'var(--pg-accent-amber)'
                    }
                  : {
                      backgroundColor: 'transparent',
                      borderColor: 'var(--pg-border)',
                      color: 'var(--pg-text-muted)'
                    }
              }
              title="Open thumb Bar & Treadle controller drawer"
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>Treadles</span>
              {activeMechs.length > 0 && (
                <span className="px-1 rounded-full bg-amber-500 text-slate-950 text-[9px] font-black leading-tight">
                  {activeMechs.length}
                </span>
              )}
            </button>

            <button
              type="button"
              data-testid="mobile-dock-context-action-btn"
              onClick={() => {
                triggerHaptic();
                if (contextAction.id === 'play_toggle' && onToggleTransportPlay) {
                  onToggleTransportPlay();
                } else {
                  onStrum();
                }
              }}
              className={`min-h-[30px] px-2.5 rounded-md font-ui text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                isTransportPlaying ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
              }`}
            >
              {contextAction.id === 'play_toggle' ? (
                isTransportPlaying ? (
                  <Square className="w-3 h-3 fill-current" />
                ) : (
                  <Play className="w-3 h-3 fill-current" />
                )
              ) : (
                <Volume2 className="w-3 h-3" />
              )}
              <span>{contextAction.label}</span>
            </button>
          </div>
        </div>

        {/* 4-Area Floating Studio Switcher */}
        <nav
          aria-label="Mobile Primary Navigation"
          data-testid="mobile-bottom-primary-nav"
          className="h-[48px] px-1.5 grid grid-cols-4 gap-1 items-center"
          style={{ backgroundColor: 'var(--pg-bg-surface)' }}
        >
          {STUDIO_AREAS.map(area => {
            const isAreaActive = area.modes.includes(activeMode);
            const IconComp = AREA_ICONS[area.id];

            return (
              <button
                key={area.id}
                type="button"
                data-testid={`mobile-primary-group-${area.id}`}
                onClick={() => {
                  triggerHaptic();
                  if (isAreaActive) {
                    const curIdx = area.modes.findIndex(m => m === activeMode);
                    const nextMode = area.modes[(curIdx + 1) % area.modes.length];
                    onModeChange(nextMode);
                  } else {
                    onModeChange(area.modes[0]);
                  }
                }}
                className="min-h-[40px] rounded-lg border flex flex-col items-center justify-center gap-0 font-ui transition-all cursor-pointer"
                style={
                  isAreaActive
                    ? {
                        backgroundColor: 'var(--pg-accent-amber)',
                        borderColor: 'var(--pg-accent-amber)',
                        color: 'var(--pg-accent-amber-ink)'
                      }
                    : {
                        backgroundColor: 'var(--pg-bg-recessed)',
                        borderColor: 'var(--pg-border)',
                        color: 'var(--pg-text-muted)'
                      }
                }
              >
                <div className="flex items-center gap-1">
                  <IconComp className="w-3.5 h-3.5 shrink-0" />
                  <span className="text-[11px] font-bold tracking-tight leading-none whitespace-nowrap">
                    {area.label}
                  </span>
                </div>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
