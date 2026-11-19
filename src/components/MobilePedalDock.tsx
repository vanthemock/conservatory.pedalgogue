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
    label: 'Workshop',
    modes: [
      { id: 'gripanalyzer', label: 'Grip Lab' },
      { id: 'progression', label: 'Progression' }
    ]
  },
  {
    id: 'practice',
    label: 'Practice',
    modes: [
      { id: 'quiz', label: 'Trainer' },
      { id: 'righthand', label: 'Picking Drills' }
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
  activeMode,
  onModeChange,
}) => {
  const dockRef = React.useRef<HTMLDivElement | null>(null);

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
  }, [activeMode, currentNeck]);

  const triggerHaptic = () => {
    try {
      navigator.vibrate?.(10);
    } catch {}
  };

  const activeGroupObj =
    PRIMARY_NAV_GROUPS.find(g => g.modes.some(m => m.id === activeMode)) || PRIMARY_NAV_GROUPS[0];

  return (
    <div
      id="mobileBottomShell"
      ref={dockRef}
      data-testid="mobile-pedal-dock"
      className="mobile-pedal-dock no-print fixed bottom-0 inset-x-0 z-40 bg-slate-950/98 backdrop-blur-md border-t border-slate-800 shadow-2xl pb-[env(safe-area-inset-bottom,0px)]"
    >
      <div className="max-w-[1560px] mx-auto flex flex-col">
        {/* Active Group 2-Pill Sub-Switcher (e.g. Chords | Scales) */}
        <div className="px-2 py-1 bg-slate-900/90 border-b border-slate-800/80 flex items-center justify-between gap-1.5">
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
                  className={`flex-1 min-h-[30px] px-2.5 py-0.5 rounded-md font-mono text-[11px] font-extrabold transition-all cursor-pointer ${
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
        </div>

        {/* Permanent 4-Group Bottom Navigation Bar (height: 48px) */}
        <nav
          aria-label="Mobile Primary Navigation"
          data-testid="mobile-bottom-primary-nav"
          className="h-[48px] px-1.5 grid grid-cols-4 gap-1 items-center bg-slate-950"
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
                    const curIdx = grp.modes.findIndex(m => m.id === activeMode);
                    const nextMode = grp.modes[(curIdx + 1) % grp.modes.length];
                    onModeChange(nextMode.id);
                  } else {
                    onModeChange(grp.modes[0].id);
                  }
                }}
                className={`min-h-[40px] rounded-lg border flex flex-col items-center justify-center gap-0 font-console transition-all cursor-pointer ${
                  isGroupActive
                    ? 'bg-sky-600/25 border-sky-400 text-white shadow-[0_0_10px_rgba(14,165,233,0.25)]'
                    : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="flex items-center gap-1">
                  <IconComp
                    className={`w-3.5 h-3.5 shrink-0 ${isGroupActive ? 'text-amber-300' : 'text-slate-400'}`}
                  />
                  <span className="text-[11px] font-extrabold tracking-tight leading-none whitespace-nowrap">
                    {grp.label}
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
