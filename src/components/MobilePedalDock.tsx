import React from 'react';
import { Compass, Layers, Music2, GraduationCap } from 'lucide-react';
import { NeckType, WorkstationMode } from '../types/pedalSteel';
import { PedalSteelGuitar } from '../utils/musicTheory';
import {
  STUDIO_AREAS,
  getStudioModeMeta,
  StudioAreaId
} from '../constants/studioNavigation';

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

const AREA_ICONS: Record<StudioAreaId, React.ComponentType<{ className?: string }>> = {
  play: Compass,
  build: Layers,
  compose: Music2,
  practice: GraduationCap
};

export const MobilePedalDock: React.FC<MobilePedalDockProps> = ({
  currentNeck,
  activeMode,
  onModeChange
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

  const activeArea =
    STUDIO_AREAS.find(a => a.modes.includes(activeMode)) || STUDIO_AREAS[0];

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
        {/* Active Studio Area 2-Mode Switcher */}
        <div
          className="px-2 py-1 flex items-center justify-between gap-1.5"
          style={{
            backgroundColor: 'var(--pg-bg-recessed)',
            borderBottom: '1px solid var(--pg-border)'
          }}
        >
          <div className="inline-flex items-center gap-1 flex-1">
            {activeArea.modes.map(modeId => {
              const meta = getStudioModeMeta(modeId);
              const isSubActive = activeMode === modeId;
              return (
                <button
                  key={modeId}
                  type="button"
                  data-testid={`mobile-subnav-${modeId}`}
                  onClick={() => {
                    triggerHaptic();
                    onModeChange(modeId);
                  }}
                  className="flex-1 min-h-[30px] px-2.5 py-0.5 rounded-md font-ui text-[11px] font-semibold transition-all cursor-pointer truncate"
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
                  {meta.name}
                </button>
              );
            })}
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
