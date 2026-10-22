import React from 'react';
import {
  EngravedRhythmEvent,
  TabRhythmBeamInfo,
  RHYTHM_FIGURE_STAMPS,
  resolveMeasureRhythmEvents,
  getChromaticDegreeMeta
} from '../utils/chartStudioEngine';
import { TabStep } from '../types/pedalSteel';
import { Note } from '../utils/musicTheory';
import { midiToStaffCoordinates, StaffClefMode } from '../utils/notationEngravingEngine';

/**
 * Renders an authentic, real-world accurate engraved rest glyph for any duration ('w', 'h', 'q', '8', '16')
 * centered around (cx, midY) inside an SVG <g>.
 * - Whole Rest ('w'): solid block hanging BELOW the 4th staff line
 * - Half Rest ('h'): solid block sitting ON TOP OF the 3rd (middle) staff line
 * - Quarter Rest ('q'): calligraphic engraved Z-crook with lower C-hook
 * - Eighth Rest ('8'): diagonal slash stem with 1 curved hook & round bulb
 * - Sixteenth Rest ('16'): diagonal slash stem with 2 stacked curved hooks & round bulbs
 */
const renderEngravedRestGlyph = (
  cx: number,
  stemTopY: number,
  headY: number,
  duration: 'w' | 'h' | 'q' | '8' | '16',
  color: string,
  dotted?: boolean,
  dotColor?: string
) => {
  const midY = (stemTopY + headY) / 2;
  const dColor = dotColor || color;

  if (duration === 'w') {
    // Whole Rest: hangs directly underneath the upper reference staff line
    const upperLineY = midY - 3.5;
    const lowerLineY = midY + 4.5;
    return (
      <g>
        {/* Subtle staff reference lines so hanging vs sitting rest is unmistakable */}
        <line
          x1={cx - 8.5}
          y1={lowerLineY}
          x2={cx + 8.5}
          y2={lowerLineY}
          stroke={color}
          strokeOpacity="0.28"
          strokeWidth="1"
        />
        <line
          x1={cx - 8.5}
          y1={upperLineY}
          x2={cx + 8.5}
          y2={upperLineY}
          stroke={color}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <rect x={cx - 5.2} y={upperLineY} width={10.4} height={4.8} fill={color} rx="0.5" />
        {dotted && <circle cx={cx + 8.5} cy={upperLineY + 2.4} r={1.6} fill={dColor} />}
      </g>
    );
  }

  if (duration === 'h') {
    // Half Rest: sits directly ON TOP OF the middle reference staff line ("hat")
    const upperLineY = midY - 4.5;
    const middleLineY = midY + 3.5;
    return (
      <g>
        <line
          x1={cx - 8.5}
          y1={upperLineY}
          x2={cx + 8.5}
          y2={upperLineY}
          stroke={color}
          strokeOpacity="0.28"
          strokeWidth="1"
        />
        <line
          x1={cx - 8.5}
          y1={middleLineY}
          x2={cx + 8.5}
          y2={middleLineY}
          stroke={color}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <rect x={cx - 5.2} y={middleLineY - 4.8} width={10.4} height={4.8} fill={color} rx="0.5" />
        {dotted && <circle cx={cx + 8.5} cy={middleLineY - 2.4} r={1.6} fill={dColor} />}
      </g>
    );
  }

  if (duration === '8') {
    // Eighth Rest: diagonal stem with 1 curved hook & round terminal bulb
    return (
      <g>
        <line
          x1={cx + 3.6}
          y1={stemTopY + 3.2}
          x2={cx - 1.8}
          y2={headY - 1}
          stroke={color}
          strokeWidth="1.85"
          strokeLinecap="round"
        />
        <path
          d={`M ${cx - 2.4} ${stemTopY + 5.8} Q ${cx + 0.6} ${stemTopY + 8.2} ${cx + 3.2} ${stemTopY + 4.4}`}
          fill="none"
          stroke={color}
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <circle cx={cx - 2.6} cy={stemTopY + 5.3} r={2.1} fill={color} />
        {dotted && <circle cx={cx + 6.8} cy={stemTopY + 6.5} r={1.6} fill={dColor} />}
      </g>
    );
  }

  if (duration === '16') {
    // Sixteenth Rest: diagonal slash with 2 distinct stacked hooks & terminal bulbs
    return (
      <g>
        <line
          x1={cx + 4.2}
          y1={stemTopY + 1.5}
          x2={cx - 2.4}
          y2={headY + 1.2}
          stroke={color}
          strokeWidth="1.85"
          strokeLinecap="round"
        />
        {/* Upper hook + bulb */}
        <path
          d={`M ${cx - 1.8} ${stemTopY + 3.8} Q ${cx + 1.2} ${stemTopY + 6.0} ${cx + 3.7} ${stemTopY + 2.7}`}
          fill="none"
          stroke={color}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <circle cx={cx - 2.1} cy={stemTopY + 3.4} r={1.95} fill={color} />
        {/* Lower hook + bulb */}
        <path
          d={`M ${cx - 3.6} ${stemTopY + 9.8} Q ${cx - 0.6} ${stemTopY + 12.0} ${cx + 1.8} ${stemTopY + 8.6}`}
          fill="none"
          stroke={color}
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <circle cx={cx - 3.8} cy={stemTopY + 9.4} r={1.95} fill={color} />
        {dotted && <circle cx={cx + 7.2} cy={stemTopY + 5.8} r={1.6} fill={dColor} />}
      </g>
    );
  }

  // Quarter Rest ('q'): classic calligraphic squiggle with thick middle bevel and lower C-hook
  return (
    <g>
      <path
        d={`M ${cx - 1.2} ${stemTopY + 1.0} L ${cx + 3.6} ${stemTopY + 6.5} L ${cx - 2.4} ${stemTopY + 11.8} L ${cx + 2.8} ${headY - 3.2} C ${cx - 2.0} ${headY - 3.8} ${cx - 3.8} ${headY + 0.6} ${cx - 0.2} ${headY + 2.4}`}
        fill="none"
        stroke={color}
        strokeWidth="2.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {dotted && <circle cx={cx + 6.8} cy={midY} r={1.6} fill={dColor} />}
    </g>
  );
};

/**
 * Renders authentic single ('8') or double ('16') flags on an unbeamed vertical stem.
 * - Eighth note ('8'): 1 prominent curved flag
 * - Sixteenth note ('16'): 2 clearly separated parallel curved flags
 */
const renderStemFlags = (
  stemX: number,
  stemTopY: number,
  duration: 'w' | 'h' | 'q' | '8' | '16',
  color: string
) => {
  if (duration !== '8' && duration !== '16') return null;

  return (
    <g>
      {/* First (Upper) Flag */}
      <path
        d={`M ${stemX} ${stemTopY} C ${stemX + 6.8} ${stemTopY + 2.0}, ${stemX + 8.2} ${stemTopY + 5.8}, ${stemX + 4.4} ${stemTopY + 10.2} C ${stemX + 6.0} ${stemTopY + 6.4}, ${stemX + 4.8} ${stemTopY + 3.4}, ${stemX} ${stemTopY + 2.4} Z`}
        fill={color}
      />
      {/* Second (Lower) Flag for 16th Note */}
      {duration === '16' && (
        <path
          d={`M ${stemX} ${stemTopY + 5.6} C ${stemX + 6.8} ${stemTopY + 7.6}, ${stemX + 8.2} ${stemTopY + 11.4}, ${stemX + 4.4} ${stemTopY + 15.8} C ${stemX + 6.0} ${stemTopY + 12.0}, ${stemX + 4.8} ${stemTopY + 9.0}, ${stemX} ${stemTopY + 8.0} Z`}
          fill={color}
        />
      )}
    </g>
  );
};

interface EngravedRhythmFigureSvgProps {
  events: EngravedRhythmEvent[];
  isPaper?: boolean;
  compact?: boolean;
}

/**
 * Renders a multi-note engraved rhythmic figure with stems, angled oval noteheads,
 * connected 8th/16th beams, single/double flags, augmentation dots, rests, ties, triplet brackets, and accents.
 */
export const EngravedRhythmFigureSvg: React.FC<EngravedRhythmFigureSvgProps> = ({
  events,
  isPaper = false,
  compact = false
}) => {
  const [domThemeLight, setDomThemeLight] = React.useState<boolean>(() =>
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('theme-light')
      : false
  );

  React.useEffect(() => {
    if (typeof document === 'undefined') return;
    const sync = () =>
      setDomThemeLight(document.documentElement.classList.contains('theme-light'));
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  if (!events || events.length === 0) return null;

  const isLight = isPaper || domThemeLight;
  const strokeColor = isLight ? '#000000' : '#38bdf8';
  const accentColor = isLight ? '#000000' : '#fbbf24';
  const tieColor = isLight ? '#000000' : '#34d399';

  const spacing = compact ? 19 : 22;
  const padX = 13;
  const width = Math.max(54, padX * 2 + (events.length - 1) * spacing);
  const height = compact ? 32 : 36;
  const headY = compact ? 23.5 : 26;
  const stemTopY = compact ? 4.8 : 5.5;

  // Group beamed notes by beamGroup
  const beamGroups = new Map<number, number[]>();
  events.forEach((ev, idx) => {
    if (ev.kind === 'note' && (ev.duration === '8' || ev.duration === '16') && ev.beamGroup) {
      const list = beamGroups.get(ev.beamGroup) || [];
      list.push(idx);
      beamGroups.set(ev.beamGroup, list);
    }
  });

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={`${compact ? 'h-6' : 'h-7'} w-auto inline-block overflow-visible select-none`}
      aria-label="Engraved rhythmic notation figure"
    >
      {/* Draw connected beams for beamGroups */}
      {Array.from(beamGroups.entries()).map(([gId, indices]) => {
        if (indices.length < 2) return null;
        const firstIdx = indices[0];
        const lastIdx = indices[indices.length - 1];
        const x1 = padX + firstIdx * spacing + 3.6;
        const x2 = padX + lastIdx * spacing + 3.6;
        const isTripletGroup = indices.some(i => events[i].triplet);

        return (
          <g key={`beam_${gId}`}>
            {/* Primary 8th-note beam */}
            <line
              x1={x1}
              y1={stemTopY}
              x2={x2}
              y2={stemTopY}
              stroke={strokeColor}
              strokeWidth="2.5"
              strokeLinecap="butt"
            />
            {/* Secondary 16th-note sub-beams */}
            {indices.map((idx, posInGroup) => {
              const ev = events[idx];
              if (ev.duration !== '16') return null;
              const nextIdx = indices[posInGroup + 1];
              const prevIdx = indices[posInGroup - 1];
              const stemX = padX + idx * spacing + 3.6;
              if (nextIdx !== undefined && events[nextIdx].duration === '16') {
                const nextStemX = padX + nextIdx * spacing + 3.6;
                return (
                  <line
                    key={`sub16_${idx}`}
                    x1={stemX}
                    y1={stemTopY + 4.4}
                    x2={nextStemX}
                    y2={stemTopY + 4.4}
                    stroke={strokeColor}
                    strokeWidth="2.2"
                  />
                );
              }
              if (prevIdx !== undefined && events[prevIdx].duration === '16') {
                return null;
              }
              // Fractional 16th stub (e.g. dotted 8th + 16th)
              const stubDir = posInGroup > 0 ? -6.5 : 6.5;
              return (
                <line
                  key={`stub16_${idx}`}
                  x1={stemX}
                  y1={stemTopY + 4.4}
                  x2={stemX + stubDir}
                  y2={stemTopY + 4.4}
                  stroke={strokeColor}
                  strokeWidth="2.2"
                />
              );
            })}
            {/* Triplet number above beam */}
            {isTripletGroup && (
              <text
                x={(x1 + x2) / 2}
                y={stemTopY - 2}
                textAnchor="middle"
                fill={accentColor}
                fontSize="7.5"
                fontWeight="900"
                fontFamily="serif"
                fontStyle="italic"
              >
                3
              </text>
            )}
          </g>
        );
      })}

      {/* Draw individual noteheads, stems, flags, dots, rests, accents & ties */}
      {events.map((ev, idx) => {
        const cx = padX + idx * spacing;
        const stemX = cx + 3.6;
        const isBeamed =
          ev.beamGroup !== undefined &&
          (beamGroups.get(ev.beamGroup)?.length || 0) >= 2 &&
          (ev.duration === '8' || ev.duration === '16');

        if (ev.kind === 'rest') {
          return (
            <g key={idx}>
              {renderEngravedRestGlyph(
                cx,
                stemTopY,
                headY,
                ev.duration,
                accentColor,
                ev.dotted,
                accentColor
              )}
            </g>
          );
        }

        const isOpenHead = ev.duration === 'w' || ev.duration === 'h';
        const hasStem = ev.duration !== 'w';

        return (
          <g key={idx}>
            {/* Notehead (Angled Engraved Oval, or Whole Note) */}
            <ellipse
              cx={cx}
              cy={headY}
              rx={ev.duration === 'w' ? 4.8 : 4.1}
              ry={ev.duration === 'w' ? 3.2 : 2.85}
              transform={ev.duration === 'w' ? undefined : `rotate(-22 ${cx} ${headY})`}
              fill={isOpenHead ? 'none' : strokeColor}
              stroke={strokeColor}
              strokeWidth={isOpenHead ? '2.0' : '1'}
            />

            {/* Vertical Stem */}
            {hasStem && (
              <line
                x1={stemX}
                y1={headY - 1}
                x2={stemX}
                y2={stemTopY}
                stroke={strokeColor}
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            )}

            {/* Unbeamed 8th (Single Flag) / 16th (Double Flag) */}
            {!isBeamed && renderStemFlags(stemX, stemTopY, ev.duration, strokeColor)}

            {/* Augmentation Dot */}
            {ev.dotted && (
              <circle
                cx={cx + 7.4}
                cy={headY - 1}
                r={1.6}
                fill={accentColor}
              />
            )}

            {/* Accent / Articulation above stem */}
            {ev.accent === 'caret' && (
              <path
                d={`M ${cx - 2.5} ${stemTopY - 2} L ${cx + 0.5} ${stemTopY - 6} L ${cx + 3.5} ${stemTopY - 2}`}
                fill="none"
                stroke={accentColor}
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
            {ev.accent === 'staccato' && (
              <circle cx={cx + 1} cy={stemTopY - 3.5} r={1.5} fill={accentColor} />
            )}
            {ev.accent === 'tenuto' && (
              <line
                x1={cx - 3}
                y1={stemTopY - 3}
                x2={cx + 4}
                y2={stemTopY - 3}
                stroke={accentColor}
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            )}

            {/* Curved Tie Arc to Next Rhythm Event */}
            {ev.tieNext && idx + 1 < events.length && (
              <path
                d={`M ${cx + 2} ${headY + 4} Q ${cx + spacing / 2} ${headY + 9.5} ${cx + spacing - 2} ${headY + 4}`}
                fill="none"
                stroke={tieColor}
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
};

interface EngravedTabStepRhythmSvgProps {
  step: TabStep;
  beamInfo: TabRhythmBeamInfo;
  isPaper?: boolean;
}

/**
 * Renders an engraved rhythmic stem, notehead, horizontal beam connector, single/double flag,
 * dot, rest, or triplet bracket for a single column in the Tab Writer staff.
 */
export const EngravedTabStepRhythmSvg: React.FC<EngravedTabStepRhythmSvgProps> = ({
  step,
  beamInfo,
  isPaper = false
}) => {
  const [domThemeLight, setDomThemeLight] = React.useState<boolean>(() =>
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('theme-light')
      : false
  );

  React.useEffect(() => {
    if (typeof document === 'undefined') return;
    const sync = () =>
      setDomThemeLight(document.documentElement.classList.contains('theme-light'));
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  const isLight = isPaper || domThemeLight;
  const noteStroke = isLight ? '#000000' : '#38bdf8';
  const restAndDotStroke = isLight ? '#000000' : '#fbbf24';
  const tieStroke = isLight ? '#000000' : '#34d399';

  if (step.type === 'bar') {
    return <div className="h-8 flex items-center justify-center text-slate-600 font-mono text-xs">|</div>;
  }

  const dur = step.duration || 'q';
  const isOpenHead = dur === 'w' || dur === 'h';
  const hasStem = dur !== 'w';
  const hasAnyTie =
    step.type === 'note' &&
    step.notes &&
    Object.values(step.notes).some(n => n?.tie || n?.art === 'tie');

  return (
    <div className="h-8 w-full flex items-center justify-center relative select-none">
      <svg
        viewBox="0 0 36 32"
        className="w-9 h-8 overflow-visible engraved-rhythm-svg"
        aria-label={`Rhythm ${dur}${step.dotted ? ' dotted' : ''}${step.triplet ? ' triplet' : ''}`}
      >
        {/* Triplet Bracket Across Top */}
        {beamInfo.tripletPos && (
          <g>
            {beamInfo.tripletPos === 'start' && (
              <path d="M 4 5 L 4 2 L 36 2" fill="none" stroke={restAndDotStroke} strokeWidth="1.2" />
            )}
            {beamInfo.tripletPos === 'mid' && (
              <>
                <line x1="0" y1="2" x2="12" y2="2" stroke={restAndDotStroke} strokeWidth="1.2" />
                <text x="18" y="4.5" textAnchor="middle" fill={restAndDotStroke} fontSize="7" fontWeight="900">
                  3
                </text>
                <line x1="24" y1="2" x2="36" y2="2" stroke={restAndDotStroke} strokeWidth="1.2" />
              </>
            )}
            {beamInfo.tripletPos === 'end' && (
              <path d="M 0 2 L 32 2 L 32 5" fill="none" stroke={restAndDotStroke} strokeWidth="1.2" />
            )}
            {beamInfo.tripletPos === 'single' && (
              <text x="18" y="5" textAnchor="middle" fill={restAndDotStroke} fontSize="7.5" fontWeight="900">
                3
              </text>
            )}
          </g>
        )}

        {step.type === 'rest' ? (
          renderEngravedRestGlyph(18, 5, 25, dur, restAndDotStroke, step.dotted, restAndDotStroke)
        ) : (
          <g>
            {/* Connected Left Beams */}
            {beamInfo.connectLeft >= 1 && (
              <line x1="-2" y1="5.5" x2="21.5" y2="5.5" stroke={noteStroke} strokeWidth="2.5" />
            )}
            {beamInfo.connectLeft === 2 && (
              <line x1="-2" y1="10" x2="21.5" y2="10" stroke={noteStroke} strokeWidth="2.2" />
            )}

            {/* Connected Right Beams */}
            {beamInfo.connectRight >= 1 && (
              <line x1="21.5" y1="5.5" x2="38" y2="5.5" stroke={noteStroke} strokeWidth="2.5" />
            )}
            {beamInfo.connectRight === 2 && (
              <line x1="21.5" y1="10" x2="38" y2="10" stroke={noteStroke} strokeWidth="2.2" />
            )}

            {/* Isolated 16th Stub when paired with an 8th note */}
            {dur === '16' &&
              beamInfo.connectLeft < 2 &&
              beamInfo.connectRight < 2 &&
              (beamInfo.connectLeft === 1 || beamInfo.connectRight === 1) && (
                <line
                  x1="21.5"
                  y1="10"
                  x2={beamInfo.connectLeft === 1 ? '14' : '29'}
                  y2="10"
                  stroke={noteStroke}
                  strokeWidth="2.2"
                />
              )}

            {/* Vertical Stem */}
            {hasStem && (
              <line
                x1="21.6"
                y1="24"
                x2="21.6"
                y2="5.5"
                stroke={noteStroke}
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            )}

            {/* Unbeamed 8th (Single Flag) / 16th (Double Flag) */}
            {beamInfo.connectLeft === 0 &&
              beamInfo.connectRight === 0 &&
              renderStemFlags(21.6, 5.5, dur, noteStroke)}

            {/* Angled Notehead */}
            <ellipse
              cx="18"
              cy="25"
              rx={dur === 'w' ? 4.8 : 4.2}
              ry={dur === 'w' ? 3.2 : 2.9}
              transform={dur === 'w' ? undefined : 'rotate(-22 18 25)'}
              fill={isOpenHead ? 'none' : noteStroke}
              stroke={noteStroke}
              strokeWidth={isOpenHead ? '2.0' : '1'}
            />

            {/* Augmentation Dot */}
            {step.dotted && <circle cx="25.5" cy="24" r="1.6" fill={restAndDotStroke} />}

            {/* Incoming Tie Arc */}
            {hasAnyTie && (
              <path
                d="M 2 26 Q 9 31 15 26"
                fill="none"
                stroke={tieStroke}
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            )}
          </g>
        )}
      </svg>
    </div>
  );
};

interface EngravedRhythmSvgProps {
  figureId?: string;
  duration?: 'w' | 'h' | 'q' | '8' | '16';
  dotted?: boolean;
  triplet?: boolean;
  isRest?: boolean;
  beamLeft?: 0 | 1 | 2;
  beamRight?: 0 | 1 | 2;
  width?: number;
  height?: number;
  className?: string;
}

/**
 * Universal Engraved Rhythm SVG renderer that accepts EITHER:
 * - Explicit single-step props (`duration`, `dotted`, `triplet`, `isRest`, `beamLeft`, `beamRight`), OR
 * - A `figureId` stamp/preset ID (e.g., 'r_eighth_flag', 'r_sixteenth_flag', 'r_rest_half', 'r_dotted_q_8th').
 */
export const EngravedRhythmSvg: React.FC<EngravedRhythmSvgProps> = ({
  figureId,
  duration,
  dotted = false,
  triplet = false,
  isRest = false,
  beamLeft = 0,
  beamRight = 0,
  width = 64,
  height = 24,
  className = ''
}) => {
  const cleanId = (figureId || '').trim();

  const resolveEvents = (): EngravedRhythmEvent[] => {
    if (duration && !cleanId) {
      return [
        {
          kind: isRest ? 'rest' : 'note',
          duration,
          dotted,
          triplet
        }
      ];
    }

    // Check RHYTHM_FIGURE_STAMPS first
    const stampFound = RHYTHM_FIGURE_STAMPS.find(s => s.id === cleanId);
    if (stampFound && stampFound.events.length > 0) {
      return stampFound.events;
    }

    // Check measure rhythm presets or text
    const presetEvents = resolveMeasureRhythmEvents(cleanId);
    if (presetEvents.length > 0) {
      return presetEvents;
    }

    if (cleanId === 'rest' || cleanId === 'r_rest_quarter') {
      return [{ kind: 'rest', duration: duration || 'q', dotted, triplet }];
    }
    if (cleanId === 'r_rest_whole') {
      return [{ kind: 'rest', duration: 'w', dotted, triplet }];
    }
    if (cleanId === 'r_rest_half') {
      return [{ kind: 'rest', duration: 'h', dotted, triplet }];
    }
    if (cleanId === 'r_rest_eighth') {
      return [{ kind: 'rest', duration: '8', dotted, triplet }];
    }
    if (cleanId === 'r_rest_sixteenth') {
      return [{ kind: 'rest', duration: '16', dotted, triplet }];
    }
    if (cleanId === 'r_eighth_flag') {
      return [{ kind: 'note', duration: '8', dotted, triplet }];
    }
    if (cleanId === 'r_sixteenth_flag') {
      return [{ kind: 'note', duration: '16', dotted, triplet }];
    }

    const parts = (cleanId || duration || 'q').split('_');
    const baseDur = (['w', 'h', 'q', '8', '16'].includes(parts[0]) ? parts[0] : 'q') as
      | 'w'
      | 'h'
      | 'q'
      | '8'
      | '16';
    const hasDot = dotted || parts.includes('dot');
    const hasTrip = triplet || parts.includes('3');
    return [{ kind: isRest ? 'rest' : 'note', duration: baseDur, dotted: hasDot, triplet: hasTrip }];
  };

  const events = resolveEvents();
  const spacing = events.length === 1 ? 0 : 19;
  const padX = events.length === 1 ? 15 : 12;
  const vbWidth = Math.max(30, padX * 2 + Math.max(0, events.length - 1) * spacing);
  const vbHeight = 32;
  const headY = 23.5;
  const stemTopY = 4.8;

  const beamGroups = new Map<number, number[]>();
  events.forEach((ev, idx) => {
    if (ev.kind === 'note' && (ev.duration === '8' || ev.duration === '16') && ev.beamGroup) {
      const list = beamGroups.get(ev.beamGroup) || [];
      list.push(idx);
      beamGroups.set(ev.beamGroup, list);
    }
  });

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${vbWidth} ${vbHeight}`}
      className={`inline-block overflow-visible select-none ${className}`}
      aria-label={`Engraved rhythm ${cleanId || duration || 'q'}`}
    >
      {/* Connected Beams for multi-note figure stamps */}
      {Array.from(beamGroups.entries()).map(([gId, indices]) => {
        if (indices.length < 2) return null;
        const firstIdx = indices[0];
        const lastIdx = indices[indices.length - 1];
        const x1 = padX + firstIdx * spacing + 3.6;
        const x2 = padX + lastIdx * spacing + 3.6;
        const isTripletGroup = indices.some(i => events[i].triplet);
        return (
          <g key={`b_${gId}`}>
            <line
              x1={x1}
              y1={stemTopY}
              x2={x2}
              y2={stemTopY}
              stroke="currentColor"
              strokeWidth="2.5"
            />
            {indices.map((idx, posInGroup) => {
              const ev = events[idx];
              if (ev.duration !== '16') return null;
              const nextIdx = indices[posInGroup + 1];
              const prevIdx = indices[posInGroup - 1];
              const stemX = padX + idx * spacing + 3.6;
              if (nextIdx !== undefined && events[nextIdx].duration === '16') {
                return (
                  <line
                    key={`s16_${idx}`}
                    x1={stemX}
                    y1={stemTopY + 4.4}
                    x2={padX + nextIdx * spacing + 3.6}
                    y2={stemTopY + 4.4}
                    stroke="currentColor"
                    strokeWidth="2.2"
                  />
                );
              }
              if (prevIdx !== undefined && events[prevIdx].duration === '16') {
                return null;
              }
              const stubDir = posInGroup > 0 ? -6.5 : 6.5;
              return (
                <line
                  key={`stub16_${idx}`}
                  x1={stemX}
                  y1={stemTopY + 4.4}
                  x2={stemX + stubDir}
                  y2={stemTopY + 4.4}
                  stroke="currentColor"
                  strokeWidth="2.2"
                />
              );
            })}
            {isTripletGroup && (
              <text
                x={(x1 + x2) / 2}
                y={stemTopY - 1.5}
                textAnchor="middle"
                fill="currentColor"
                fontSize="7.5"
                fontWeight="900"
              >
                3
              </text>
            )}
          </g>
        );
      })}

      {/* Individual Noteheads, Stems, Single/Double Flags, Dots, Accents & Rests */}
      {events.map((ev, idx) => {
        const cx = events.length === 1 ? vbWidth / 2 - (ev.dotted ? 2 : 0) : padX + idx * spacing;
        const stemX = cx + 3.6;
        const isGroupBeamed =
          ev.beamGroup !== undefined &&
          (beamGroups.get(ev.beamGroup)?.length || 0) >= 2 &&
          (ev.duration === '8' || ev.duration === '16');
        const isColBeamed = events.length === 1 && (beamLeft > 0 || beamRight > 0);
        const isBeamed = isGroupBeamed || isColBeamed;

        if (ev.kind === 'rest') {
          return (
            <g key={idx}>
              {renderEngravedRestGlyph(
                cx,
                stemTopY,
                headY,
                ev.duration,
                'currentColor',
                ev.dotted,
                'currentColor'
              )}
              {ev.triplet && (
                <text
                  x={cx}
                  y={stemTopY - 1}
                  textAnchor="middle"
                  fill="currentColor"
                  fontSize="7.5"
                  fontWeight="900"
                >
                  3
                </text>
              )}
            </g>
          );
        }

        const isOpenHead = ev.duration === 'w' || ev.duration === 'h';
        const hasStem = ev.duration !== 'w';

        return (
          <g key={idx}>
            {/* Connected Left/Right Tab Staff Beams if provided */}
            {events.length === 1 && beamLeft >= 1 && (
              <line x1={-4} y1={stemTopY} x2={stemX} y2={stemTopY} stroke="currentColor" strokeWidth="2.5" />
            )}
            {events.length === 1 && beamLeft === 2 && (
              <line x1={-4} y1={stemTopY + 4.4} x2={stemX} y2={stemTopY + 4.4} stroke="currentColor" strokeWidth="2.2" />
            )}
            {events.length === 1 && beamRight >= 1 && (
              <line x1={stemX} y1={stemTopY} x2={vbWidth + 4} y2={stemTopY} stroke="currentColor" strokeWidth="2.5" />
            )}
            {events.length === 1 && beamRight === 2 && (
              <line x1={stemX} y1={stemTopY + 4.4} x2={vbWidth + 4} y2={stemTopY + 4.4} stroke="currentColor" strokeWidth="2.2" />
            )}

            {/* Angled Notehead (or Whole-Note Oval) */}
            <ellipse
              cx={cx}
              cy={headY}
              rx={ev.duration === 'w' ? 4.6 : 4.0}
              ry={ev.duration === 'w' ? 3.1 : 2.8}
              transform={ev.duration === 'w' ? undefined : `rotate(-22 ${cx} ${headY})`}
              fill={isOpenHead ? 'none' : 'currentColor'}
              stroke="currentColor"
              strokeWidth={isOpenHead ? '1.95' : '1'}
            />

            {/* Vertical Stem */}
            {hasStem && (
              <line
                x1={stemX}
                y1={headY - 1}
                x2={stemX}
                y2={stemTopY}
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
              />
            )}

            {/* Unbeamed 8th (Single Flag) & 16th (Double Flag) */}
            {!isBeamed && renderStemFlags(stemX, stemTopY, ev.duration, 'currentColor')}

            {/* Augmentation Dot */}
            {ev.dotted && <circle cx={cx + 7.2} cy={headY - 1} r={1.6} fill="currentColor" />}

            {/* Accent / Articulation above stem */}
            {ev.accent === 'caret' && (
              <path
                d={`M ${cx - 2.2} ${stemTopY - 1.5} L ${cx + 0.5} ${stemTopY - 5.2} L ${cx + 3.2} ${stemTopY - 1.5}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* Triplet Numeral */}
            {ev.triplet && !isGroupBeamed && (
              <text
                x={cx + 1}
                y={stemTopY - 1}
                textAnchor="middle"
                fill="currentColor"
                fontSize="7.5"
                fontWeight="900"
              >
                3
              </text>
            )}

            {/* Tie Arc */}
            {ev.tieNext && idx + 1 < events.length && (
              <path
                d={`M ${cx + 2} ${headY + 3.5} Q ${cx + spacing / 2} ${headY + 8.5} ${cx + spacing - 2} ${headY + 3.5}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            )}
          </g>
        );
      })}
    </svg>
  );
};

export interface ParsedMelodyNotationToken {
  rawToken: string;
  degreeLabel: string;
  duration: NoteDuration;
  dotted: boolean;
  tuplet: boolean;
  isRest: boolean;
  midi: number;
  pitchName: string;
  accidental: '#' | 'b' | '';
  staffLineOffset: number;
  ledgerLines: number[];
  colorHex: string;
}

const DEGREE_SEMITONE_MAP: Record<string, number> = {
  '1': 0,
  '#1': 1,
  b2: 1,
  '2': 2,
  '#2': 3,
  b3: 3,
  '3': 4,
  '4': 5,
  '#4': 6,
  b5: 6,
  '5': 7,
  '#5': 8,
  b6: 8,
  '6': 9,
  '#6': 10,
  b7: 10,
  '7': 11
};

/**
 * Parses a melody notation string (e.g. "3 1↓ 3 1 6↓ 5↓" or "3:q 1↓:8 3:8 5:h.")
 * into full staff + rhythmic notation tokens in the specified keyRoot and clef.
 */
export function parseMelodyNotationTokens(
  melodyStr: string,
  keyRoot: string = 'G',
  clef: 'treble' | 'bass' = 'treble'
): ParsedMelodyNotationToken[] {
  if (!melodyStr || !melodyStr.trim()) return [];
  const rawList = melodyStr.trim().split(/\s+/).filter(Boolean);
  const keyPC = Note.pitchClassFromName(keyRoot || 'G');
  // Base octave: Treble clef centers around octave 4 (MIDI 60 + keyPC); Bass clef centers around octave 2-3 (MIDI 48 + keyPC)
  const baseRootMidi = (clef === 'bass' ? 48 : 60) + keyPC;

  return rawList.map((raw, idx) => {
    // Optional ":duration" suffix like "3:8", "1↓:q.", "5:16", "R:q"
    const [degPartRaw, durPartRaw] = raw.split(':');
    const degPart = degPartRaw || '1';
    let duration: NoteDuration = rawList.length >= 5 ? '8' : 'q';
    let dotted = false;
    let tuplet = false;

    if (durPartRaw) {
      const cleanDur = durPartRaw.replace(/[.t]/g, '');
      if (['w', 'h', 'q', '8', '16', '32'].includes(cleanDur)) {
        duration = cleanDur as NoteDuration;
      }
      if (durPartRaw.includes('.')) dotted = true;
      if (durPartRaw.includes('t')) tuplet = true;
    }

    const isRest = degPart.toUpperCase() === 'R' || degPart === '-';
    let octShift = 0;
    if (degPart.includes('↓')) octShift = -12;
    else if (degPart.includes('↑')) octShift = 12;

    const cleanDeg = degPart.replace(/[↓↑]/g, '');
    const semiOffset = DEGREE_SEMITONE_MAP[cleanDeg] ?? 0;
    const midi = baseRootMidi + semiOffset + octShift;
    const coords = midiToStaffCoordinates(midi, clef, cleanDeg.startsWith('b'));
    const meta = getChromaticDegreeMeta(cleanDeg === 'R' ? '1' : cleanDeg, '');

    return {
      rawToken: raw,
      degreeLabel: degPart,
      duration,
      dotted,
      tuplet,
      isRest,
      midi,
      pitchName: coords.pitchName,
      accidental: coords.accidental,
      staffLineOffset: coords.staffLineOffset,
      ledgerLines: coords.ledgerLines,
      colorHex: meta.colorHex
    };
  });
}

interface EngravedMelodyStaffSnippetSvgProps {
  melodyString: string;
  keyRoot?: string;
  clef?: 'treble' | 'bass' | 'grand' | 'nns_staff';
  isPaper?: boolean;
  paperMode?: boolean;
  compact?: boolean;
  showDegreeNumbers?: boolean;
}

/**
 * Renders a notation-driven melody & rhythm snippet on a Treble, Bass, or NNS Rhythm Staff
 * directly inside Chart Writer measures or chords.
 */
export const EngravedMelodyStaffSnippetSvg: React.FC<EngravedMelodyStaffSnippetSvgProps> = ({
  melodyString,
  keyRoot = 'G',
  clef = 'treble',
  isPaper = false,
  paperMode = false,
  compact = false,
  showDegreeNumbers = true
}) => {
  const effectiveClef: 'treble' | 'bass' = clef === 'bass' ? 'bass' : 'treble';
  const tokens = React.useMemo(
    () => parseMelodyNotationTokens(melodyString, keyRoot, effectiveClef),
    [melodyString, keyRoot, effectiveClef]
  );

  const [domThemeLight, setDomThemeLight] = React.useState<boolean>(() =>
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('theme-light')
      : false
  );

  React.useEffect(() => {
    if (typeof document === 'undefined') return;
    const sync = () =>
      setDomThemeLight(document.documentElement.classList.contains('theme-light'));
    sync();
    const obs = new MutationObserver(sync);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);

  if (tokens.length === 0) return null;

  const isLight = isPaper || paperMode || domThemeLight;
  const lineSpacing = compact ? 5.2 : 6.2;
  const stepSpacing = lineSpacing / 2;
  const topPad = compact ? 11 : 14;
  const staffHeight = lineSpacing * 4;
  const bottomLineY = topPad + staffHeight;
  const svgHeight = bottomLineY + (showDegreeNumbers ? (compact ? 14 : 17) : 8);

  const leftClefWidth = compact ? 22 : 26;
  const noteSpacing = compact ? 20 : 24;
  const svgWidth = Math.max(68, leftClefWidth + tokens.length * noteSpacing + 10);

  const staffColor = isLight ? '#000000' : '#64748b';
  const inkColor = isLight ? '#000000' : '#f8fafc';
  const beamColor = isLight ? '#000000' : '#38bdf8';

  const getOffsetY = (offset: number) => bottomLineY - offset * stepSpacing;

  return (
    <svg
      viewBox={`0 0 ${svgWidth} ${svgHeight}`}
      className={`${compact ? 'h-9' : 'h-12'} w-auto max-w-full inline-block overflow-visible select-none`}
      aria-label={`Engraved ${effectiveClef} clef melody notation`}
    >
      {/* 5 Staff Lines */}
      {[0, 2, 4, 6, 8].map(off => {
        const y = getOffsetY(off);
        return (
          <line
            key={off}
            x1={2}
            y1={y}
            x2={svgWidth - 2}
            y2={y}
            stroke={staffColor}
            strokeWidth={0.95}
          />
        );
      })}

      {/* Left Barline & Clef Glyph */}
      <line
        x1={2}
        y1={topPad}
        x2={2}
        y2={bottomLineY}
        stroke={inkColor}
        strokeWidth={1.3}
      />
      <text
        x={5}
        y={bottomLineY - (effectiveClef === 'treble' ? lineSpacing * 0.55 : lineSpacing * 0.8)}
        fontSize={compact ? 21 : 25}
        fill={inkColor}
        fontFamily="serif"
      >
        {effectiveClef === 'treble' ? '𝄞' : '𝄢'}
      </text>

      {/* Notes, Ledger Lines, Stems, Beams & Degree Labels */}
      {tokens.map((tok, idx) => {
        const cx = leftClefWidth + idx * noteSpacing + noteSpacing * 0.45;
        const ny = getOffsetY(tok.staffLineOffset);
        const isHollow = tok.duration === 'w' || tok.duration === 'h';
        const hasStem = tok.duration !== 'w';
        const stemUp = tok.staffLineOffset < 4;
        const stemX = stemUp ? cx + 3.4 : cx - 3.4;
        const stemTopY = stemUp ? ny - (compact ? 14 : 16.5) : ny + (compact ? 14 : 16.5);

        const nextTok = tokens[idx + 1];
        const prevTok = tokens[idx - 1];
        const isBeamable = !tok.isRest && (tok.duration === '8' || tok.duration === '16');
        const nextBeamable =
          nextTok && !nextTok.isRest && (nextTok.duration === '8' || nextTok.duration === '16');
        const prevBeamable =
          prevTok && !prevTok.isRest && (prevTok.duration === '8' || prevTok.duration === '16');

        // Pairwise beaming on even-indexed pairs (0->1, 2->3, etc.)
        const connectRight = isBeamable && nextBeamable && idx % 2 === 0;
        const connectedFromLeft = isBeamable && prevBeamable && idx % 2 === 1;

        return (
          <g key={idx}>
            {/* Ledger Lines */}
            {!tok.isRest &&
              tok.ledgerLines.map(lOff => {
                const ly = getOffsetY(lOff);
                return (
                  <line
                    key={lOff}
                    x1={cx - 6}
                    y1={ly}
                    x2={cx + 6}
                    y2={ly}
                    stroke={staffColor}
                    strokeWidth={1.1}
                  />
                );
              })}

            {tok.isRest ? (
              <text
                x={cx}
                y={topPad + staffHeight / 2 + 3}
                fontSize={10}
                fontWeight="800"
                fill={staffColor}
                textAnchor="middle"
              >
                𝄽
              </text>
            ) : (
              <>
                {/* Accidental */}
                {tok.accidental && (
                  <text
                    x={cx - 7.5}
                    y={ny + 2.8}
                    fontSize={compact ? 8.5 : 9.5}
                    fontWeight="800"
                    fill={inkColor}
                    fontFamily="serif"
                  >
                    {tok.accidental === '#' ? '♯' : '♭'}
                  </text>
                )}

                {/* Notehead */}
                <ellipse
                  cx={cx}
                  cy={ny}
                  rx={compact ? 3.3 : 3.8}
                  ry={compact ? 2.3 : 2.7}
                  transform={tok.duration === 'w' ? undefined : `rotate(-18 ${cx} ${ny})`}
                  fill={isHollow ? (isPaper ? '#ffffff' : '#0f172a') : isPaper ? inkColor : tok.colorHex}
                  stroke={isPaper ? inkColor : tok.colorHex}
                  strokeWidth={isHollow ? 1.5 : 0.9}
                />

                {/* Stem */}
                {hasStem && (
                  <line
                    x1={stemX}
                    y1={ny}
                    x2={stemX}
                    y2={stemTopY}
                    stroke={inkColor}
                    strokeWidth={1.25}
                  />
                )}

                {/* Beam to next note */}
                {connectRight && nextTok && (
                  <line
                    x1={stemX}
                    y1={stemTopY}
                    x2={leftClefWidth + (idx + 1) * noteSpacing + noteSpacing * 0.45 + (stemUp ? 3.4 : -3.4)}
                    y2={
                      (stemUp
                        ? getOffsetY(nextTok.staffLineOffset) - (compact ? 14 : 16.5)
                        : getOffsetY(nextTok.staffLineOffset) + (compact ? 14 : 16.5))
                    }
                    stroke={beamColor}
                    strokeWidth={2.3}
                  />
                )}

                {/* Unbeamed flag */}
                {isBeamable && !connectRight && !connectedFromLeft && (
                  <path
                    d={
                      stemUp
                        ? `M ${stemX} ${stemTopY} Q ${stemX + 5.5} ${stemTopY + 3}, ${stemX + 3.5} ${stemTopY + 8}`
                        : `M ${stemX} ${stemTopY} Q ${stemX + 5.5} ${stemTopY - 3}, ${stemX + 3.5} ${stemTopY - 8}`
                    }
                    fill="none"
                    stroke={beamColor}
                    strokeWidth={1.6}
                    strokeLinecap="round"
                  />
                )}

                {/* Dot */}
                {tok.dotted && (
                  <circle cx={cx + 6} cy={ny - 1.5} r={1.3} fill={inkColor} />
                )}
              </>
            )}

            {/* Scale Degree & Concert Pitch Micro-Caption underneath staff */}
            {showDegreeNumbers && (
              <text
                x={cx}
                y={bottomLineY + (compact ? 10.5 : 12.5)}
                fontSize={compact ? 7.5 : 8.5}
                fontWeight="800"
                fontFamily="monospace"
                fill={isPaper ? '#0f172a' : '#fde68a'}
                textAnchor="middle"
              >
                {tok.degreeLabel}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
};

