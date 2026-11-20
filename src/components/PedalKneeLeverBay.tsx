import React from 'react';
import { RotateCcw, Sliders, ChevronDown, ChevronUp, Check } from 'lucide-react';
import { NeckType, QuizPedalBayPrompt, WorkstationMode } from '../types/pedalSteel';
import { PedalSteelGuitar } from '../utils/musicTheory';
import { COPEDENT_PRESETS } from '../constants/copedents';
import {
  buildCopedentMechanicalRack,
  RackMechanismItem,
  resolveRackMechanismToggleKey
} from '../utils/copedentRackEngine';

interface PedalKneeLeverBayProps {
  currentNeck: NeckType;
  psg: PedalSteelGuitar;
  activePresetKey: string;
  onSelectPresetKey: (key: string) => void;
  onPedalToggle: (mech: string) => void;
  onReleaseAllMechs: () => void;
  onOpenCopedentStudio?: () => void;
  highlightedFret?: number;
  hideFunctions?: boolean;
  quizInteractivePrompt?: QuizPedalBayPrompt | null;
  activeMode?: WorkstationMode;
  bendGlissando?: boolean;
  onToggleGlissando?: () => void;
  useJustIntonation?: boolean;
  onToggleJustIntonation?: () => void;
  includeSlants?: boolean;
  onToggleSlants?: (val: boolean) => void;
  maxSlantSpan?: number;
  onMaxSlantSpanChange?: (span: number) => void;
  variant?: 'mechanical' | 'inline-rail' | 'hidden';
}

const renderPullSummaryTokens = (summary: string | undefined, hideFunctions: boolean, isFull: boolean, isHalf: boolean) => {
  if (hideFunctions) return <span className="text-slate-400">?</span>;
  if (!summary) return <span className="text-slate-500">—</span>;
  const tokens = summary.split(/\s+/).filter(Boolean);
  return tokens.map((tok, i) => {
    const isRaise = tok.includes('↑');
    const isLower = tok.includes('↓');
    const tokColor = isFull
      ? 'text-orange-300 font-bold'
      : isHalf
      ? 'text-amber-300 font-bold'
      : isRaise
      ? 'text-amber-400 font-semibold'
      : isLower
      ? 'text-sky-400 font-semibold'
      : 'text-slate-300';
    return (
      <React.Fragment key={i}>
        {i > 0 && ' '}
        <span className={tokColor}>{tok}</span>
      </React.Fragment>
    );
  });
};

/**
 * Cast-metal Floor Pedal Treadle with 4 oval traction ribs ("0000")
 * and real-world travel motion (0% rest -> 50% Half-Stop -> 100% Full).
 */
const FloorPedalUnit: React.FC<{
  item: RackMechanismItem;
  onToggle: (mechKey: string) => void;
  hideFunctions?: boolean;
}> = ({ item, onToggle, hideFunctions = false }) => {
  const isOff = item.actuationState === 'off';
  const isHalf = item.actuationState === 'half';
  const isFull = item.actuationState === 'full';

  // Physical depression travel in px and scaleY to simulate real pedal throw
  const translateY = isFull ? 12 : isHalf ? 6 : 0;
  const scaleY = isFull ? 0.88 : isHalf ? 0.94 : 1;

  const tooltipLines = hideFunctions
    ? [
        `Pedal ${item.displayLabel}${item.hasHalfStop ? ' (Half-Stop Equipped)' : ''}`,
        'Function masked during Quiz — click treadle to toggle'
      ]
    : [
        `Pedal ${item.displayLabel}${item.hasHalfStop ? ' (Half-Stop Equipped)' : ''}`,
        item.hasHalfStop
          ? `Half-Stop (½): ${item.halfPullSummary || 'None'} | Full: ${item.fullPullSummary || 'None'}`
          : `Pulls: ${item.fullPullSummary || 'None'}`,
        item.hasHalfStop
          ? 'Click treadle to cycle Off → ½ Stop → Full → Off (or click ½ / Full directly)'
          : 'Click treadle to toggle pedal'
      ];

  return (
    <div
      className="w-[64px] flex flex-col items-center select-none group shrink-0"
      data-testid={`rack-pedal-unit-${item.baseId}`}
      data-actuation-state={item.actuationState}
      data-actuation-progress={item.actuationProgress}
    >
      {/* Top Pedal Identifier */}
      <div className="flex items-center justify-center gap-1 mb-0.5 font-mono h-4">
        <span
          className={`text-xs font-extrabold tracking-tight tabular-nums transition-colors ${
            isFull
              ? 'text-orange-400'
              : isHalf
              ? 'text-amber-300'
              : 'text-slate-100 group-hover:text-white'
          }`}
        >
          {item.displayLabel}
        </span>
        {isHalf && (
          <span className="px-1 py-0.2 rounded bg-amber-500/25 border border-amber-400/60 text-[9px] font-bold text-amber-300 leading-none">
            ½
          </span>
        )}
      </div>

      {/* Main Clickable Pedal Treadle Stage */}
      <button
        type="button"
        onClick={() => onToggle(resolveRackMechanismToggleKey(item, 'cycle'))}
        title={tooltipLines.join(' · ')}
        aria-label={`Pedal ${item.displayLabel} (${
          isFull ? 'Engaged Full' : isHalf ? 'Engaged Half-Stop' : 'Off'
        })${hideFunctions ? '' : ` — ${item.pullSummary}`}`}
        aria-pressed={!isOff}
        data-testid={`rack-pedal-btn-${item.baseId}`}
        data-mech-id={item.baseId}
        data-pedal-id={item.baseId}
        data-pull-summary={hideFunctions ? '' : item.pullSummary || item.fullPullSummary || ''}
        className="relative w-[56px] h-[68px] flex flex-col items-center justify-start rounded-lg hover:bg-slate-900/50 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
      >
        <svg
          viewBox="0 0 56 68"
          className="w-full h-full overflow-visible pointer-events-none"
          aria-hidden="true"
        >
          {/* Cast-Metal Stepped Pedal Treadle (with "0000" traction slots) */}
          <g
            style={{
              transform: `translateY(${translateY}px) scaleY(${scaleY})`,
              transformOrigin: '28px 6px',
              transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)'
            }}
          >
            {/* Stepped Pedal Body (Narrow ribbed upper section + wider base plate) */}
            <path
              d="M 15 5 C 15 2.5, 41 2.5, 41 5 L 39.5 25 C 39.5 28, 45 31, 45 35.5 L 45 48 C 45 51.5, 11 51.5, 11 48 L 11 35.5 C 11 31, 16.5 28, 16.5 25 Z"
              fill={
                isFull
                  ? '#f97316'
                  : isHalf
                  ? '#f59e0b'
                  : '#4b525e'
              }
              stroke={
                isFull
                  ? '#ffedd5'
                  : isHalf
                  ? '#fef3c7'
                  : '#1e293b'
              }
              strokeWidth="1.8"
            />

            {/* Inner Metallic Highlight Bevel */}
            <path
              d="M 17 7 L 39 7 L 37.8 25 C 37.8 28, 43 31, 43 35.5 L 43 46.5 L 13 46.5 L 13 35.5 C 13 31, 18.2 28, 18.2 25 Z"
              fill={
                isFull
                  ? '#fb923c'
                  : isHalf
                  ? '#fbbf24'
                  : '#3b414c'
              }
              stroke={
                isFull
                  ? 'rgba(255,255,255,0.4)'
                  : isHalf
                  ? 'rgba(255,255,255,0.4)'
                  : 'rgba(148, 163, 184, 0.35)'
              }
              strokeWidth="0.9"
            />

            {/* 4 Oval Traction Ribs ("0000") */}
            {[10, 14.5, 19, 23.5].map((ry, idx) => (
              <rect
                key={idx}
                x="20"
                y={ry}
                width="16"
                height="2.7"
                rx="1.35"
                fill={
                  isFull
                    ? '#7c2d12'
                    : isHalf
                    ? '#78350f'
                    : '#1f242d'
                }
                stroke={
                  isFull
                    ? '#fed7aa'
                    : isHalf
                    ? '#fde68a'
                    : '#64748b'
                }
                strokeWidth="0.65"
              />
            ))}

            {/* High-Contrast Pedal Short Code on Lower Heel Plate */}
            <text
              x="28"
              y="42.5"
              textAnchor="middle"
              fontSize="10.5"
              fontFamily="monospace"
              fontWeight="800"
              fill={isFull || isHalf ? '#0f172a' : '#f8fafc'}
            >
              {item.shortCode}
            </text>
          </g>
        </svg>
      </button>

      {/* String Pull Readout */}
      <span
        data-testid={`rack-pedal-summary-${item.baseId}`}
        className="mt-0.5 text-[9.5px] font-mono leading-tight tabular-nums whitespace-nowrap"
      >
        {renderPullSummaryTokens(item.pullSummary, hideFunctions, isFull, isHalf)}
      </span>

      {/* Direct Half-Stop / Full-Stop Quick Buttons when Pedal has a Half-Stop */}
      {item.hasHalfStop && item.halfMechKey && (
        <div className="mt-0.5 inline-flex items-center gap-0.5 font-mono text-[9px]">
          <button
            type="button"
            onClick={() => onToggle(resolveRackMechanismToggleKey(item, 'half'))}
            data-testid={`rack-pedal-half-btn-${item.baseId}`}
            title={
              hideFunctions
                ? `Engage ${item.displayLabel} Half-Stop (½ — stops halfway)`
                : `Engage ${item.displayLabel} Half-Stop (½ — stops halfway): ${item.halfPullSummary}`
            }
            className={`px-1.5 py-0.5 rounded border font-bold cursor-pointer transition-colors ${
              isHalf
                ? 'bg-amber-400 text-slate-950 border-amber-200'
                : 'bg-slate-900 hover:bg-slate-800 text-amber-300 border-slate-700'
            }`}
          >
            ½
          </button>
          <button
            type="button"
            onClick={() => onToggle(resolveRackMechanismToggleKey(item, 'full'))}
            data-testid={`rack-pedal-full-btn-${item.baseId}`}
            title={
              hideFunctions
                ? `Engage ${item.displayLabel} Full-Stop (100% throw)`
                : `Engage ${item.displayLabel} Full-Stop (100% throw): ${item.fullPullSummary}`
            }
            className={`px-1.5 py-0.5 rounded border font-bold cursor-pointer transition-colors ${
              isFull
                ? 'bg-orange-500 text-slate-950 border-orange-300'
                : 'bg-slate-900 hover:bg-slate-800 text-orange-300 border-slate-700'
            }`}
          >
            Full
          </button>
        </div>
      )}
    </div>
  );
};

/**
 * Physical Knee Lever Unit with real-world anatomical orientation and movement:
 * - LKL, extra LKL, RKL, extra RKL: Start VERTICAL (0°) and swing to the LEFT when toggled (+21° half-stop, +42° full).
 * - LKV, RKV: Start HORIZONTAL and move UPWARD when toggled (-9px half-stop, -18px full).
 * - LKR, extra LKR, RKR, extra RKR: Start VERTICAL (0°) and swing to the RIGHT when toggled (-21° half-stop, -42° full).
 * - Gunmetal finish at rest (#4b525e / #3b414c), changing to the same Orange (#f97316 / #fb923c) as the pedals when toggled.
 */
const KneeLeverUnit: React.FC<{
  item: RackMechanismItem;
  onToggle: (mechKey: string) => void;
  hideFunctions?: boolean;
}> = ({ item, onToggle, hideFunctions = false }) => {
  const isOff = item.actuationState === 'off';
  const isHalf = item.actuationState === 'half';
  const isFull = item.actuationState === 'full';

  const dir = item.swingDirection || 'right';
  const isHorizontalUpward = dir === 'vertical_left' || dir === 'vertical_right';

  const visualRotateDeg =
    dir === 'left'
      ? isFull
        ? 42
        : isHalf
        ? 21
        : 0
      : dir === 'right'
      ? isFull
        ? -42
        : isHalf
        ? -21
        : 0
      : 0;

  const visualTranslateY = isHorizontalUpward
    ? isFull
      ? -18
      : isHalf
      ? -9
      : 0
    : 0;

  const outerFill = isFull ? '#f97316' : isHalf ? '#f59e0b' : '#4b525e';
  const innerFill = isFull ? '#fb923c' : isHalf ? '#fbbf24' : '#3b414c';
  const outerStroke = isFull ? '#ffedd5' : isHalf ? '#fef3c7' : '#1e293b';
  const innerStroke = isFull || isHalf ? 'rgba(255,255,255,0.4)' : 'rgba(148, 163, 184, 0.35)';
  const labelColor = isFull || isHalf ? '#0f172a' : '#f8fafc';

  const tooltipLines = hideFunctions
    ? [
        `Knee Lever ${item.displayLabel}${item.hasHalfStop ? ' (Half-Stop Equipped)' : ''}`,
        'Function masked during Quiz — click lever to toggle'
      ]
    : [
        `Knee Lever ${item.displayLabel}${item.hasHalfStop ? ' (Half-Stop Equipped)' : ''}`,
        item.hasHalfStop
          ? `Half-Stop (½ @ 50% travel): ${item.halfPullSummary || 'None'} | Full (100% travel): ${item.fullPullSummary || 'None'}`
          : `Pulls: ${item.fullPullSummary || 'None'}`,
        item.hasHalfStop
          ? 'Click lever to cycle Off → ½ Stop (halfway) → Full → Off'
          : 'Click lever to toggle'
      ];

  return (
    <div
      className="flex flex-col items-center select-none group shrink-0"
      data-testid={`rack-lever-unit-${item.baseId}`}
      data-knee-zone={item.kneeZone}
      data-actuation-state={item.actuationState}
      data-actuation-progress={item.actuationProgress}
      data-current-angle={item.currentAngleDeg ?? 0}
      data-visual-orientation={isHorizontalUpward ? 'horizontal-upward' : `vertical-${dir}`}
    >
      {/* Clickable Knee Lever Stage */}
      <button
        type="button"
        onClick={() => onToggle(resolveRackMechanismToggleKey(item, 'cycle'))}
        title={tooltipLines.join(' · ')}
        aria-label={`Knee Lever ${item.displayLabel} (${
          isFull ? 'Engaged Full' : isHalf ? 'Engaged Half-Stop' : 'Off'
        })${hideFunctions ? '' : ` — ${item.pullSummary}`}`}
        aria-pressed={!isOff}
        data-testid={`rack-lever-btn-${item.baseId}`}
        data-mech-id={item.baseId}
        data-lever-id={item.baseId}
        data-pull-summary={hideFunctions ? '' : item.pullSummary || item.fullPullSummary || ''}
        className="relative w-[72px] h-[64px] rounded-lg hover:bg-slate-900/50 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 flex items-center justify-center"
      >
        {isHorizontalUpward ? (
          /* LKV / RKV: Starts in the HORIZONTAL position and moves UPWARD when toggled */
          <svg
            viewBox="0 0 72 64"
            className="w-full h-full overflow-visible pointer-events-none"
            aria-hidden="true"
          >
            <g
              data-testid={`rack-lever-paddle-${item.baseId}`}
              style={{
                transform: `translateY(${visualTranslateY}px)`,
                transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)'
              }}
            >
              {/* Outer Gunmetal / Orange Horizontal Capsule */}
              <rect
                x="7"
                y="32"
                width="58"
                height="22"
                rx="11"
                fill={outerFill}
                stroke={outerStroke}
                strokeWidth="1.8"
              />
              {/* Inner Metallic Bevel */}
              <rect
                x="9"
                y="34"
                width="54"
                height="18"
                rx="9"
                fill={innerFill}
                stroke={innerStroke}
                strokeWidth="0.9"
              />
              {/* High-Contrast Horizontal Label */}
              <text
                x="36"
                y="43.5"
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize="10.5"
                fontFamily="monospace"
                fontWeight="800"
                fill={labelColor}
              >
                {item.displayLabel}
                {isHalf ? ' ½' : ''}
              </text>
            </g>
          </svg>
        ) : dir === 'left' ? (
          /* LKL / extra LKL / RKL / extra RKL:
             Starts VERTICAL (x=37..59, y=5..59) and swings to the LEFT around top hinge (48, 15) when toggled */
          <svg
            viewBox="0 0 72 64"
            className="w-full h-full overflow-visible pointer-events-none"
            aria-hidden="true"
          >
            <g
              data-testid={`rack-lever-paddle-${item.baseId}`}
              style={{
                transform: `rotate(${visualRotateDeg}deg)`,
                transformOrigin: '48px 15px',
                transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)'
              }}
            >
              {/* Outer Gunmetal / Orange Vertical Capsule */}
              <rect
                x="37"
                y="5"
                width="22"
                height="54"
                rx="11"
                fill={outerFill}
                stroke={outerStroke}
                strokeWidth="1.8"
              />
              {/* Inner Metallic Bevel */}
              <rect
                x="39"
                y="7"
                width="18"
                height="50"
                rx="9"
                fill={innerFill}
                stroke={innerStroke}
                strokeWidth="0.9"
              />
              {/* High-Contrast Vertical Label (reads bottom-to-top along the vertical lever) */}
              <text
                x="48"
                y="32"
                textAnchor="middle"
                dominantBaseline="middle"
                transform="rotate(-90 48 32)"
                fontSize="10.5"
                fontFamily="monospace"
                fontWeight="800"
                fill={labelColor}
              >
                {item.displayLabel}
                {isHalf ? ' ½' : ''}
              </text>
            </g>
          </svg>
        ) : (
          /* LKR / extra LKR / RKR / extra RKR:
             Starts VERTICAL (x=13..35, y=5..59) and swings to the RIGHT around top hinge (24, 15) when toggled */
          <svg
            viewBox="0 0 72 64"
            className="w-full h-full overflow-visible pointer-events-none"
            aria-hidden="true"
          >
            <g
              data-testid={`rack-lever-paddle-${item.baseId}`}
              style={{
                transform: `rotate(${visualRotateDeg}deg)`,
                transformOrigin: '24px 15px',
                transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)'
              }}
            >
              {/* Outer Gunmetal / Orange Vertical Capsule */}
              <rect
                x="13"
                y="5"
                width="22"
                height="54"
                rx="11"
                fill={outerFill}
                stroke={outerStroke}
                strokeWidth="1.8"
              />
              {/* Inner Metallic Bevel */}
              <rect
                x="15"
                y="7"
                width="18"
                height="50"
                rx="9"
                fill={innerFill}
                stroke={innerStroke}
                strokeWidth="0.9"
              />
              {/* High-Contrast Vertical Label (reads bottom-to-top along the vertical lever) */}
              <text
                x="24"
                y="32"
                textAnchor="middle"
                dominantBaseline="middle"
                transform="rotate(-90 24 32)"
                fontSize="10.5"
                fontFamily="monospace"
                fontWeight="800"
                fill={labelColor}
              >
                {item.displayLabel}
                {isHalf ? ' ½' : ''}
              </text>
            </g>
          </svg>
        )}
      </button>

      {/* String Pull Summary Below Paddle */}
      <span
        data-testid={`rack-lever-summary-${item.baseId}`}
        className="mt-0.5 text-[9.5px] font-mono leading-tight tabular-nums whitespace-nowrap"
      >
        {renderPullSummaryTokens(item.pullSummary, hideFunctions, isFull, isHalf)}
      </span>

      {/* Direct Half-Stop / Full-Stop Quick Buttons when Knee Lever has a Half-Stop */}
      {item.hasHalfStop && item.halfMechKey && (
        <div className="mt-0.5 inline-flex items-center gap-0.5 font-mono text-[9px]">
          <button
            type="button"
            onClick={() => onToggle(resolveRackMechanismToggleKey(item, 'half'))}
            data-testid={`rack-lever-half-btn-${item.baseId}`}
            title={
              hideFunctions
                ? `Engage ${item.displayLabel} Half-Stop (½ — stops halfway)`
                : `Engage ${item.displayLabel} Half-Stop (½ — stops halfway): ${item.halfPullSummary}`
            }
            className={`px-1.5 py-0.5 rounded border font-bold cursor-pointer transition-colors ${
              isHalf
                ? 'bg-amber-400 text-slate-950 border-amber-200'
                : 'bg-slate-900 hover:bg-slate-800 text-amber-300 border-slate-700'
            }`}
          >
            ½
          </button>
          <button
            type="button"
            onClick={() => onToggle(resolveRackMechanismToggleKey(item, 'full'))}
            data-testid={`rack-lever-full-btn-${item.baseId}`}
            title={
              hideFunctions
                ? `Engage ${item.displayLabel} Full-Stop (100% travel)`
                : `Engage ${item.displayLabel} Full-Stop (100% travel): ${item.fullPullSummary}`
            }
            className={`px-1.5 py-0.5 rounded border font-bold cursor-pointer transition-colors ${
              isFull
                ? 'bg-orange-500 text-slate-950 border-orange-300'
                : 'bg-slate-900 hover:bg-slate-800 text-orange-300 border-slate-700'
            }`}
          >
            Full
          </button>
        </div>
      )}
    </div>
  );
};

/**
 * Fixed-width slot placeholder so that if a specific standard knee lever (e.g. LKV or RKV)
 * is omitted in a copedent, the neighboring levers (LKL/LKR or RKL/RKR) still remain in their
 * real-world fixed physical locations.
 */
const KneeSlotContainer: React.FC<{
  items: RackMechanismItem[];
  onToggle: (mechKey: string) => void;
  reserveWhenEmpty?: boolean;
  hideFunctions?: boolean;
}> = ({ items, onToggle, reserveWhenEmpty = true, hideFunctions = false }) => {
  if (items.length === 0) {
    if (!reserveWhenEmpty) return null;
    return <div className="w-[72px] shrink-0 pointer-events-none" aria-hidden="true" />;
  }
  return (
    <div className="flex items-start gap-1 shrink-0">
      {items.map(item => (
        <KneeLeverUnit
          key={item.baseId}
          item={item}
          onToggle={onToggle}
          hideFunctions={hideFunctions}
        />
      ))}
    </div>
  );
};

export const PedalKneeLeverBay: React.FC<PedalKneeLeverBayProps> = ({
  currentNeck,
  psg,
  activePresetKey,
  onSelectPresetKey,
  onPedalToggle,
  onReleaseAllMechs,
  onOpenCopedentStudio,
  hideFunctions = false,
  quizInteractivePrompt = null,
  activeMode,
  bendGlissando = true,
  onToggleGlissando,
  useJustIntonation = false,
  onToggleJustIntonation,
  includeSlants = false,
  onToggleSlants,
  maxSlantSpan = 2,
  onMaxSlantSpanChange,
  variant = 'mechanical'
}) => {
  const [isCollapsed, setIsCollapsed] = React.useState(false);
  const [forceFullDeck, setForceFullDeck] = React.useState(false);
  const isLapNeck = currentNeck === 'lap';

  React.useEffect(() => {
    setForceFullDeck(false);
    if (quizInteractivePrompt?.active) {
      setIsCollapsed(false);
    } else if (activeMode === 'righthand' || activeMode === 'quiz') {
      setIsCollapsed(true);
    } else if (
      activeMode === 'chord' ||
      activeMode === 'scale' ||
      activeMode === 'gripanalyzer'
    ) {
      setIsCollapsed(false);
    }
  }, [activeMode, quizInteractivePrompt?.active]);

  const rack = React.useMemo(() => buildCopedentMechanicalRack(psg), [psg]);
  const presetsForNeck = React.useMemo(
    () => Object.entries(COPEDENT_PRESETS).filter(([, p]) => p.neck === currentNeck),
    [currentNeck]
  );

  // U12 B6 mode lock lever quick toggle if on U12
  const u12B6Lever =
    currentNeck === 'u12'
      ? psg.allMechanisms.find(m => psg.pedals[m]?.[3] === -1 && psg.pedals[m]?.[7] === -1)
      : null;
  const isU12B6Locked = u12B6Lever ? !!psg.actuated[u12B6Lever] : false;

  const { kneeZones } = rack;

  const lapSummaryLabel = React.useMemo(() => {
    if (!isLapNeck) return rack.engagedSummaryLabel;
    const activePulls = Object.keys(psg.actuated).filter(m => psg.actuated[m]);
    const slantPart = includeSlants ? `Slants (±${maxSlantSpan}F)` : 'Straight Bar';
    if (activePulls.length > 0) {
      return `${slantPart} · Pulls: ${activePulls.join(' + ')}`;
    }
    return slantPart;
  }, [isLapNeck, rack.engagedSummaryLabel, psg.actuated, includeSlants, maxSlantSpan]);

  if (variant === 'hidden' && !quizInteractivePrompt?.active) {
    return null;
  }

  const showDesktopInlineRail =
    variant === 'inline-rail' && !forceFullDeck && !quizInteractivePrompt?.active;

  return (
    <section
      id="pedalLeverBay"
      className="luthier-surface overflow-hidden"
      aria-label={isLapNeck ? 'Lap Steel Bar, Slants and Behind-Bar Pulls Bay' : 'Pedal and Knee Lever Bay'}
      data-testid="pedal-knee-lever-bay"
      data-bay-variant={showDesktopInlineRail ? 'inline-rail' : variant}
      data-instrument-family={isLapNeck ? 'lap' : 'pedal'}
    >
      {/* Compact Single-Row Inline Instrument Rail (Desktop >= 768px in inline-rail variant) */}
      {showDesktopInlineRail ? (
        <div
          className="hidden md:flex items-center justify-between gap-2 px-3 py-1.5"
          data-testid="pedal-inline-rail"
        >
          {isLapNeck ? (
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <span
                className="text-[10.5px] font-semibold uppercase tracking-[0.11em] whitespace-nowrap"
                style={{ color: 'var(--pg-text-muted)' }}
              >
                Bar &amp; Pulls
              </span>
              <div className="inline-flex items-center gap-1 rounded-md p-0.5 border border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] text-[11px] font-medium">
                {(
                  [
                    { id: 'straight', label: 'Straight', slants: false, span: 1, tip: 'Straight Bar only' },
                    { id: 'slant1', label: '±1F', slants: true, span: 1, tip: 'Include ±1-fret bar slants' },
                    { id: 'slant2', label: '±2F', slants: true, span: 2, tip: 'Include ±2-fret bar slants' },
                    { id: 'slant3', label: '±3F', slants: true, span: 3, tip: 'Include ±3-fret bar slants' }
                  ] as const
                ).map(opt => {
                  const isSelected =
                    opt.slants === false ? !includeSlants : Boolean(includeSlants && maxSlantSpan === opt.span);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`lap-slant-btn-${opt.id}`}
                      title={opt.tip}
                      onClick={() => {
                        onToggleSlants?.(opt.slants);
                        onMaxSlantSpanChange?.(opt.span);
                      }}
                      className={`px-2 py-0.5 rounded transition-colors cursor-pointer whitespace-nowrap ${
                        isSelected
                          ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] font-bold'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              {psg.allMechanisms.length > 0 && (
                <>
                  <span aria-hidden="true" className="h-4 w-px bg-[var(--pg-border)] shrink-0" />
                  <div className="flex items-center gap-1 flex-wrap">
                    {psg.allMechanisms.map(mech => {
                      const isEngaged = Boolean(psg.actuated[mech]);
                      const changes = psg.pedals[mech] || {};
                      const pullTokens = Object.entries(changes)
                        .filter(([, delta]) => typeof delta === 'number' && delta !== 0)
                        .map(([sKey, delta]) => `S${Number(sKey) + 1}${Number(delta) > 0 ? `↑+${delta}` : `↓${delta}`}`)
                        .join(' ');
                      return (
                        <button
                          key={mech}
                          type="button"
                          data-testid={`lap-pull-btn-${mech}`}
                          onClick={() => onPedalToggle(mech)}
                          title={hideFunctions ? `Toggle ${mech}` : `${mech}: ${pullTokens || 'Open'}`}
                          className={`px-2 py-0.5 rounded-md border text-[11px] font-mono font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            isEngaged
                              ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                              : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] hover:border-[var(--pg-border-bright)] text-slate-200'
                          }`}
                        >
                          {mech}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
              <span
                className="text-[10.5px] font-semibold uppercase tracking-[0.11em] mr-0.5 whitespace-nowrap"
                style={{ color: 'var(--pg-text-muted)' }}
                data-testid="rack-engaged-summary"
              >
                {rack.engagedCount > 0 ? rack.engagedSummaryLabel : 'Pedals'}
              </span>

              {/* Floor Pedals Compact Chips */}
              <div className="inline-flex items-center gap-1 flex-wrap">
                {rack.pedals.map(item => {
                  const isFull = item.actuationState === 'full';
                  const isHalf = item.actuationState === 'half';
                  return (
                    <button
                      key={item.baseId}
                      type="button"
                      data-testid={`inline-pedal-btn-${item.baseId}`}
                      aria-pressed={isFull || isHalf}
                      onClick={() => onPedalToggle(resolveRackMechanismToggleKey(item, 'cycle'))}
                      title={
                        hideFunctions
                          ? `Pedal ${item.displayLabel}`
                          : `Pedal ${item.displayLabel}: ${item.pullSummary || 'None'}`
                      }
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-mono text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        isFull || isHalf
                          ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                          : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] hover:border-[var(--pg-border-bright)] text-slate-200'
                      }`}
                    >
                      <span>{item.shortCode}{isHalf ? '½' : ''}</span>
                    </button>
                  );
                })}
              </div>

              {rack.levers.length > 0 && (
                <>
                  <span aria-hidden="true" className="h-4 w-px bg-[var(--pg-border)] mx-0.5 shrink-0" />
                  <div className="inline-flex items-center gap-1 flex-wrap">
                    {rack.levers.map(item => {
                      const isFull = item.actuationState === 'full';
                      const isHalf = item.actuationState === 'half';
                      return (
                        <button
                          key={item.baseId}
                          type="button"
                          data-testid={`inline-lever-btn-${item.baseId}`}
                          aria-pressed={isFull || isHalf}
                          onClick={() => onPedalToggle(resolveRackMechanismToggleKey(item, 'cycle'))}
                          title={
                            hideFunctions
                              ? `Knee Lever ${item.displayLabel}`
                              : `Knee Lever ${item.displayLabel}: ${item.pullSummary || 'None'}`
                          }
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-mono text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            isFull || isHalf
                              ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)] border-transparent'
                              : 'border-[var(--pg-border)] bg-[var(--pg-bg-recessed)] hover:border-[var(--pg-border-bright)] text-sky-300'
                          }`}
                        >
                          <span>{item.shortCode}{isHalf ? '½' : ''}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {currentNeck === 'u12' && u12B6Lever && (
                <button
                  type="button"
                  onClick={() => onPedalToggle(u12B6Lever)}
                  className={`px-2 py-0.5 rounded-md text-[10.5px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isU12B6Locked
                      ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)]'
                      : 'luthier-btn text-[10.5px]'
                  }`}
                  title="Engage U12 B6 Mode Lever"
                >
                  B6 Lock
                </button>
              )}
            </div>
          )}

          {/* Right Compact Inline Controls: Release, Gliss/JI subtle switches, Pedal Deck expand */}
          <div className="flex items-center gap-1.5 shrink-0 font-ui text-[11px]">
            <button
              type="button"
              onClick={onReleaseAllMechs}
              disabled={rack.engagedCount === 0}
              className={`release-all-btn inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-semibold whitespace-nowrap shrink-0 transition-colors ${
                rack.engagedCount > 0
                  ? 'border-[var(--pg-accent-amber)] text-amber-300 hover:bg-amber-500/15 cursor-pointer'
                  : 'border-[var(--pg-border)] text-slate-500 cursor-not-allowed opacity-60'
              }`}
              title="Release all engaged pedals and knee levers"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Release{rack.engagedCount > 0 ? ` (${rack.engagedCount})` : ''}</span>
            </button>

            {onToggleGlissando && !hideFunctions && (
              <button
                id="pedalBayGlissToggle"
                type="button"
                onClick={onToggleGlissando}
                data-testid="pedal-bay-gliss-toggle"
                className={`px-2 py-0.5 rounded-md border font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  bendGlissando
                    ? 'border-[var(--pg-border-bright)] text-emerald-300 bg-emerald-500/10'
                    : 'border-[var(--pg-border)] text-slate-400 hover:text-white'
                }`}
                title="Toggle realistic pitch-bend glissando"
              >
                Gliss
              </button>
            )}

            {onToggleJustIntonation && !hideFunctions && (
              <button
                id="pedalBayTemperamentBadge"
                type="button"
                onClick={onToggleJustIntonation}
                data-testid="pedal-bay-ji-toggle"
                className={`px-2 py-0.5 rounded-md border font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  useJustIntonation
                    ? 'border-[var(--pg-border-bright)] text-amber-300 bg-amber-500/10'
                    : 'border-[var(--pg-border)] text-slate-400 hover:text-white'
                }`}
                title="Toggle Equal Temperament (ET 440Hz) and Sweetened Just Intonation (JI)"
              >
                {useJustIntonation ? 'JI' : 'ET'}
              </button>
            )}

            {onOpenCopedentStudio && (
              <button
                type="button"
                data-testid="pedal-bay-edit-btn"
                onClick={onOpenCopedentStudio}
                className="luthier-btn px-2 py-0.5 text-[11px] whitespace-nowrap"
                title={isLapNeck ? 'Open Tuning Studio' : 'Open Copedent Studio'}
              >
                <Sliders className="w-3 h-3" />
                <span>{isLapNeck ? 'Tuning' : 'Setup'}</span>
              </button>
            )}

            <button
              type="button"
              data-testid="pedal-bay-open-deck-btn"
              onClick={() => setForceFullDeck(true)}
              className="luthier-btn px-2 py-0.5 text-[11px] whitespace-nowrap"
              title="Expand full mechanical floor pedals and knee levers diagram"
            >
              <ChevronDown className="w-3.5 h-3.5" />
              <span>{isLapNeck ? 'Geometry' : 'Pedal Deck'}</span>
            </button>
          </div>
        </div>
      ) : (
        /* Top Control & Status Bar (Mechanical Variant, Desktop >= 768px) */
        <div
          className="hidden md:flex px-3.5 py-2 border-b flex-wrap items-center justify-between gap-2"
          style={{
            borderColor: 'var(--pg-border)',
            backgroundColor: 'var(--pg-bg-recessed)'
          }}
        >
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="text-[11px] font-semibold uppercase tracking-[0.12em]"
              style={{ color: 'var(--pg-text-muted)' }}
            >
              {isLapNeck ? 'Bar, Slants & Pulls' : 'Pedals & Knee Levers'}
            </span>
            <span aria-hidden="true" style={{ color: 'var(--pg-border-bright)' }}>·</span>
            <span
              className={`font-mono text-xs font-semibold px-2 py-0.5 rounded border ${
                rack.engagedCount > 0
                  ? 'bg-orange-500/20 text-orange-300 border-orange-500/40'
                  : 'border-[var(--pg-border)] text-slate-300'
              }`}
              data-testid="rack-engaged-summary"
            >
              {lapSummaryLabel}
            </span>
            {hideFunctions && (
              <span
                data-testid="pedal-bay-blind-badge"
                className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/40 text-[10px] font-mono font-bold text-amber-300"
              >
                Functions Hidden (Quiz Mode)
              </span>
            )}
          </div>

          {/* Right Controls: Copedent Preset Selector, Release All, Setup Button, Compact/Hide */}
          <div className="flex items-center gap-1.5 flex-wrap text-xs">
            <select
              value={activePresetKey}
              data-testid="pedal-bay-preset-select"
              onChange={e => onSelectPresetKey(e.target.value)}
              className="min-w-[165px] max-w-[270px] py-1 px-2 rounded-md border text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--pg-bg-card)',
                borderColor: 'var(--pg-border)',
                color: 'var(--pg-text-main)'
              }}
              aria-label={isLapNeck ? 'Lap Steel Tuning Preset' : 'Copedent Artist Preset'}
            >
              {activePresetKey === 'custom' && (
                <option value="custom">
                  Custom {isLapNeck ? 'Tuning' : 'Copedent'} ({psg.notes.length}-String)
                </option>
              )}
              {presetsForNeck.map(([k, p]) => (
                <option key={k} value={k}>
                  {p.label}
                </option>
              ))}
            </select>

            {currentNeck === 'u12' && u12B6Lever && (
              <button
                type="button"
                onClick={() => onPedalToggle(u12B6Lever)}
                className={`px-2 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isU12B6Locked
                    ? 'bg-[var(--pg-accent-amber)] text-[var(--pg-accent-amber-ink)]'
                    : 'luthier-btn text-[11px]'
                }`}
                title="Engage the U12 B6 Mode Lever"
              >
                B6 Lock ({u12B6Lever})
              </button>
            )}

            <button
              type="button"
              onClick={onReleaseAllMechs}
              disabled={rack.engagedCount === 0}
              className={`release-all-btn inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                rack.engagedCount > 0
                  ? 'border-[var(--pg-accent-amber)] text-amber-300 hover:bg-amber-500/15 cursor-pointer'
                  : 'border-[var(--pg-border)] text-slate-500 cursor-not-allowed opacity-60'
              }`}
              title={isLapNeck ? 'Release all engaged behind-bar string pulls' : 'Release all engaged pedals and knee levers'}
            >
              <RotateCcw className="w-3 h-3" />
              <span>{rack.engagedCount > 0 ? `Release (${rack.engagedCount})` : 'Release'}</span>
            </button>

            {onToggleGlissando && !hideFunctions && (
              <button
                id="pedalBayGlissToggle"
                type="button"
                onClick={onToggleGlissando}
                data-testid="pedal-bay-gliss-toggle"
                className={`hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  bendGlissando
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'border-[var(--pg-border)] text-slate-400 hover:text-white'
                }`}
                title="Toggle realistic pitch-bend glissando when engaging pulls, pedals, and levers"
              >
                <span>Gliss {bendGlissando ? 'ON' : 'OFF'}</span>
              </button>
            )}

            {onToggleJustIntonation && !hideFunctions && (
              <button
                id="pedalBayTemperamentBadge"
                type="button"
                onClick={onToggleJustIntonation}
                data-testid="pedal-bay-ji-toggle"
                className={`hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  useJustIntonation
                    ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                    : 'border-[var(--pg-border)] text-slate-300 hover:text-white'
                }`}
                title="Switch between Equal Temperament (440 Hz ET) and Sweetened Just Intonation (JI)"
              >
                <span>{useJustIntonation ? 'JI Sweetened' : 'ET 440Hz'}</span>
              </button>
            )}

            {onOpenCopedentStudio && (
              <button
                type="button"
                data-testid="pedal-bay-edit-btn"
                onClick={onOpenCopedentStudio}
                className="luthier-btn px-2 py-1 text-[11px]"
                title={
                  isLapNeck
                    ? 'Open Tuning Studio to customize open string tunings (6–10 strings) and behind-bar pulls'
                    : 'Open Copedent Studio to customize pedals, knee levers, half-stops, and string pulls'
                }
              >
                <Sliders className="w-3 h-3" />
                <span className="hidden md:inline">{isLapNeck ? 'Tuning' : 'Copedent'}</span>
              </button>
            )}

            {variant === 'inline-rail' && forceFullDeck ? (
              <button
                type="button"
                data-testid="pedal-bay-collapse-rail-btn"
                onClick={() => setForceFullDeck(false)}
                className="luthier-btn px-2 py-1 text-[11px]"
                title="Return to Compact 1-Row Inline Pedal Rail"
              >
                <ChevronUp className="w-3.5 h-3.5" />
                <span>Compact Rail</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsCollapsed(prev => !prev)}
                className="luthier-btn px-2 py-1 text-[11px]"
                title={isCollapsed ? 'Expand Bay' : 'Collapse Bay'}
              >
                {isCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                <span>{isCollapsed ? 'Show' : 'Hide'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Active Quiz Interactive Pedal/Lever Submission Banner */}
      {quizInteractivePrompt?.active && (
        <div
          data-testid="pedal-bay-quiz-interactive-banner"
          className="px-3.5 py-2 bg-orange-950/35 border-b border-orange-500/40 flex flex-wrap items-center justify-between gap-2 font-mono text-xs"
        >
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2 py-0.5 rounded bg-orange-500 text-slate-950 font-extrabold text-[11px]">
              {isLapNeck ? 'PULL INPUT ACTIVE' : 'PEDAL BAY INPUT ACTIVE'}
            </span>
            <span className="text-orange-200 font-bold">
              {quizInteractivePrompt.promptLabel}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-300 text-[11px]">
              Selected:{' '}
              <strong className="text-amber-300">
                {quizInteractivePrompt.engagedMechs.length > 0
                  ? quizInteractivePrompt.engagedMechs.join(' + ')
                  : 'None (Open)'}
              </strong>
            </span>
            {quizInteractivePrompt.canSubmit && (
              <button
                type="button"
                data-testid="pedal-bay-quiz-submit-btn"
                onClick={quizInteractivePrompt.onSubmitMechs}
                className="luthier-btn-live inline-flex items-center gap-1.5 px-3 py-1 text-xs shadow cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Submit Selection</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Unified Physical Stage (Mobile 1-line strip always visible; Desktop collapsible / conditional on inline-rail) */}
      {isLapNeck ? (
        !isCollapsed && !showDesktopInlineRail && (
          <>
            <div id="pedalAndLeverGrid" style={{ display: 'none' }} aria-hidden="true" />
            <div
              id="lapSteelSlantBar"
              className="px-3 py-2.5 sm:px-5 sm:py-3 console-well m-2 flex flex-wrap items-center justify-between gap-3 font-mono text-xs"
              data-testid="lap-steel-slant-and-pull-stage"
            >
              {/* Left: Bar Technique & Slant Span Controls */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-sky-400 mr-1">
                  Bar Geometry:
                </span>
                {(
                  [
                    { id: 'straight', label: 'Straight Bar', slants: false, span: 1, tip: 'Straight Bar only (single fret across all strings)' },
                    { id: 'slant1', label: '⟋⟍ Slants (±1F)', slants: true, span: 1, tip: 'Include Forward (⟋) and Reverse (⟍) 1-fret bar slants' },
                    { id: 'slant2', label: '⟋⟍ Slants (±2F)', slants: true, span: 2, tip: 'Include Forward (⟋) and Reverse (⟍) 1- and 2-fret bar slants' },
                    { id: 'slant3', label: '⟋⟍ Extended (±3F)', slants: true, span: 3, tip: 'Include wide 3-fret bar slants' }
                  ] as const
                ).map(opt => {
                  const isSelected =
                    opt.slants === false
                      ? !includeSlants
                      : Boolean(includeSlants && maxSlantSpan === opt.span);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`lap-slant-btn-${opt.id}`}
                      title={opt.tip}
                      onClick={() => {
                        onToggleSlants?.(opt.slants);
                        onMaxSlantSpanChange?.(opt.span);
                      }}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-sky-600 text-white border-sky-400 shadow-xs'
                          : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* Right: Behind-Bar String Pulls & Benders */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 mr-1">
                  Behind-Bar Pulls:
                </span>
                {psg.allMechanisms.length === 0 ? (
                  <span className="text-[11px] text-slate-500">None configured</span>
                ) : (
                  psg.allMechanisms.map(mech => {
                    const isEngaged = Boolean(psg.actuated[mech]);
                    const changes = psg.pedals[mech] || {};
                    const pullTokens = Object.entries(changes)
                      .filter(([, delta]) => typeof delta === 'number' && delta !== 0)
                      .map(([sKey, delta]) => {
                        const sNum = Number(sKey) + 1;
                        const dNum = Number(delta);
                        return `S${sNum}${dNum > 0 ? `↑+${dNum}` : `↓${dNum}`}`;
                      })
                      .join(' ');
                    return (
                      <button
                        key={mech}
                        type="button"
                        data-testid={`lap-pull-btn-${mech}`}
                        onClick={() => onPedalToggle(mech)}
                        title={
                          hideFunctions
                            ? `Toggle Behind-Bar Pull ${mech}`
                            : `Behind-Bar Pull ${mech}: ${pullTokens || 'No pull'}`
                        }
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all cursor-pointer ${
                          isEngaged
                            ? 'bg-amber-500 text-slate-950 border-amber-300 shadow-[0_0_10px_rgba(245,158,11,0.4)]'
                            : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
                        }`}
                      >
                        <span>{mech}</span>
                        {!hideFunctions && pullTokens && (
                          <span
                            className={`text-[10px] px-1 py-0.2 rounded ${
                              isEngaged
                                ? 'bg-slate-950/20 text-slate-950 font-extrabold'
                                : 'bg-slate-950 text-amber-300'
                            }`}
                          >
                            {pullTokens}
                          </span>
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </>
        )
      ) : (
        <div id="pedalAndLeverGrid">
          {/* Docked 1-Line Mobile Touch Strip Directly Under the Fingerboard (< 768px) */}
          <div
            className="contents md:hidden"
            data-testid="mobile-compact-pedal-lever-strip"
          >
            {rack.pedals.map(item => {
              const isFull = item.actuationState === 'full';
              const isHalf = item.actuationState === 'half';
              return (
                <button
                  key={item.baseId}
                  type="button"
                  data-testid={`mobile-pedal-pill-${item.baseId}`}
                  onClick={() => onPedalToggle(resolveRackMechanismToggleKey(item, 'cycle'))}
                  className={`pedal-btn pg-pedal-pill font-mono border transition-colors cursor-pointer ${
                    isFull
                      ? 'bg-orange-500 border-orange-300 text-slate-950 shadow'
                      : isHalf
                      ? 'bg-amber-400 border-amber-200 text-slate-950 shadow'
                      : 'bg-slate-900 border-slate-700 text-slate-100'
                  }`}
                  title={`${item.displayLabel}: ${item.pullSummary || 'None'}`}
                >
                  <span>{item.shortCode}{isHalf ? '½' : ''}</span>
                </button>
              );
            })}
            {rack.levers.length > 0 && (
              <>
                <span aria-hidden="true" className="text-slate-500 font-mono font-bold text-xs px-0.5 select-none">
                  ·
                </span>
                {rack.levers.map(item => {
                  const isFull = item.actuationState === 'full';
                  const isHalf = item.actuationState === 'half';
                  return (
                    <button
                      key={item.baseId}
                      type="button"
                      data-testid={`mobile-lever-pill-${item.baseId}`}
                      onClick={() => onPedalToggle(resolveRackMechanismToggleKey(item, 'cycle'))}
                      className={`lever-btn pg-lever-pill font-mono border transition-colors cursor-pointer ${
                        isFull
                          ? 'bg-orange-500 border-orange-300 text-slate-950 shadow'
                          : isHalf
                          ? 'bg-amber-400 border-amber-200 text-slate-950 shadow'
                          : 'bg-slate-900 border-slate-700 text-sky-200'
                      }`}
                      title={`${item.displayLabel}: ${item.pullSummary || 'None'}`}
                    >
                      <span>{item.shortCode}{isHalf ? '½' : ''}</span>
                    </button>
                  );
                })}
              </>
            )}
            <span aria-hidden="true" className="text-slate-500 font-mono font-bold text-xs px-0.5 select-none">
              ·
            </span>
            <button
              type="button"
              data-testid="mobile-pedal-release-all-btn"
              onClick={onReleaseAllMechs}
              className={`release-all-btn font-mono inline-flex items-center justify-center gap-1 border transition-colors cursor-pointer ${
                rack.engagedCount > 0
                  ? 'bg-amber-500/25 border-amber-400 text-amber-200'
                  : 'bg-slate-900 border-slate-700 text-slate-300'
              }`}
              title="Release all engaged pedals and knee levers (Open Neck)"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Open{rack.engagedCount > 0 ? ` (${rack.engagedCount})` : ''}</span>
            </button>
          </div>

          {/* Full Physical Stage (Desktop >= 768px) */}
          {!isCollapsed && !showDesktopInlineRail && (
            <div className="hidden md:block px-3 py-2 sm:px-6 sm:py-2.5 console-well m-2 overflow-x-auto">
              <div className="min-w-[680px] flex flex-col gap-1.5">
              {/* UPPER TIER: KNEE LEVERS (Left Knee Cluster towards Left, Right Knee Cluster towards Right) */}
              {rack.levers.length > 0 && (
                <div
                  className="grid grid-cols-12 items-start px-2 sm:px-4"
                  data-testid="rack-knee-levers-tier"
                >
                  {/* LEFT KNEE CLUSTER: Positioned towards the left portion of the fingerboard diagram */}
                  <div className="col-span-6 flex flex-col gap-1 shrink-0">
                    <div
                      className="text-[9.5px] font-mono text-slate-400 px-1 flex items-center gap-1.5 select-none"
                      title="Left Knee Levers: LKL = Left Knee Left · LKV = Left Knee Vertical (Upward) · LKR = Left Knee Right"
                    >
                      <span className="font-bold text-sky-400 uppercase">Left Knee:</span>
                      <span>← LKL ↑ LKV → LKR</span>
                    </div>
                    <div
                      className="flex items-start gap-1 shrink-0"
                      data-testid="rack-left-knee-cluster"
                    >
                      {/* Extra LKL (to the left of LKL, rendered only when called for in copedent) */}
                      <KneeSlotContainer
                        items={kneeZones.leftOfLkl}
                        onToggle={onPedalToggle}
                        reserveWhenEmpty={false}
                        hideFunctions={hideFunctions}
                      />
                      {/* Fixed LKL Slot (starts vertical, moves left) */}
                      <KneeSlotContainer
                        items={kneeZones.lkl}
                        onToggle={onPedalToggle}
                        reserveWhenEmpty={true}
                        hideFunctions={hideFunctions}
                      />
                      {/* Fixed LKV Slot (starts horizontal, moves upward) */}
                      <KneeSlotContainer
                        items={kneeZones.lkv}
                        onToggle={onPedalToggle}
                        reserveWhenEmpty={true}
                        hideFunctions={hideFunctions}
                      />
                      {/* Fixed LKR Slot (starts vertical, moves right) */}
                      <KneeSlotContainer
                        items={kneeZones.lkr}
                        onToggle={onPedalToggle}
                        reserveWhenEmpty={true}
                        hideFunctions={hideFunctions}
                      />
                      {/* Extra LKR (to the right of LKR, rendered only when called for in copedent) */}
                      <KneeSlotContainer
                        items={kneeZones.rightOfLkr}
                        onToggle={onPedalToggle}
                        reserveWhenEmpty={false}
                        hideFunctions={hideFunctions}
                      />
                    </div>
                  </div>

                  {/* RIGHT KNEE CLUSTER: Positioned towards the right portion of the fingerboard diagram */}
                  <div className="col-span-6 flex flex-col gap-1 shrink-0 pl-4 sm:pl-12">
                    <div
                      className="text-[9.5px] font-mono text-slate-400 px-1 flex items-center gap-1.5 select-none"
                      title="Right Knee Levers: RKL = Right Knee Left · RKV = Right Knee Vertical (Upward) · RKR = Right Knee Right"
                    >
                      <span className="font-bold text-amber-400 uppercase">Right Knee:</span>
                      <span>← RKL ↑ RKV → RKR</span>
                    </div>
                    <div
                      className="flex items-start gap-1 shrink-0"
                      data-testid="rack-right-knee-cluster"
                    >
                      {/* Extra RKL (to the left of RKL, rendered only when called for in copedent) */}
                      <KneeSlotContainer
                        items={kneeZones.leftOfRkl}
                        onToggle={onPedalToggle}
                        reserveWhenEmpty={false}
                        hideFunctions={hideFunctions}
                      />
                      {/* Fixed RKL Slot (starts vertical, moves left) */}
                      <KneeSlotContainer
                        items={kneeZones.rkl}
                        onToggle={onPedalToggle}
                        reserveWhenEmpty={true}
                        hideFunctions={hideFunctions}
                      />
                      {/* Fixed RKV Slot (starts horizontal, moves upward) */}
                      <KneeSlotContainer
                        items={kneeZones.rkv}
                        onToggle={onPedalToggle}
                        reserveWhenEmpty={true}
                        hideFunctions={hideFunctions}
                      />
                      {/* Fixed RKR Slot (starts vertical, moves right) */}
                      <KneeSlotContainer
                        items={kneeZones.rkr}
                        onToggle={onPedalToggle}
                        reserveWhenEmpty={true}
                        hideFunctions={hideFunctions}
                      />
                      {/* Extra RKR (to the right of RKR, rendered only when called for in copedent) */}
                      <KneeSlotContainer
                        items={kneeZones.rightOfRkr}
                        onToggle={onPedalToggle}
                        reserveWhenEmpty={false}
                        hideFunctions={hideFunctions}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* LOWER TIER: FLOOR PEDALS (Leftmost pedal aligned directly under LKL / LKL extra, progressing towards center) */}
              {rack.pedals.length > 0 && (
                <div
                  className="flex items-start gap-1.5 pl-4 sm:pl-6 pr-2 pt-1 border-t border-slate-800/50"
                  data-testid="rack-floor-pedals-tier"
                >
                  {rack.pedals.map(item => (
                    <FloorPedalUnit
                      key={item.baseId}
                      item={item}
                      onToggle={onPedalToggle}
                      hideFunctions={hideFunctions}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
          )}
        </div>
      )}
    </section>
  );
};
