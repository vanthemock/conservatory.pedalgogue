import React from 'react';
import {
  EngravedRhythmEvent,
  TabRhythmBeamInfo,
  RHYTHM_FIGURE_STAMPS,
  resolveMeasureRhythmEvents,
  getChromaticDegreeMeta
} from '../utils/chartStudioEngine';
import { TabStep, NoteDuration, NnsMelodyNoteEvent } from '../types/pedalSteel';
import { Note } from '../utils/musicTheory';
import {
  midiToStaffCoordinates,
  StaffClefMode,
  StaffAccidentalInputMode,
  getKeySignatureSpec,
  staffLineOffsetToMidi
} from '../utils/notationEngravingEngine';
import { useIsLightTheme } from '../contexts/StudioContexts';

/**
 * Converts Chart Writer Engraver events (`NnsMelodyNoteEvent[]`) into `EngravedRhythmEvent[]`
 * with accurate rest detection, durations, dots, triplets, ties, articulations, and automatic 8th/16th beaming.
 */
export function convertBuilderEventsToRhythmEvents(
  evs: NnsMelodyNoteEvent[]
): EngravedRhythmEvent[] {
  if (!evs || evs.length === 0) return [];

  const durationToQuarters = (ev: NnsMelodyNoteEvent): number => {
    const baseMap: Record<string, number> = { w: 4, h: 2, q: 1, '8': 0.5, '16': 0.25, '32': 0.125 };
    let q = baseMap[ev.duration] ?? 1;
    if (ev.dotted) q *= 1.5;
    if (ev.tuplet) q *= 2 / 3;
    return q;
  };

  let runningBeat = 0;
  let currentGroup = 1;
  let prevWasBeamable = false;
  let prevBeatBucket = -1;

  return evs.map(ev => {
    const isRest = Boolean(ev.isRest || ev.degree === 'R' || ev.degree === '-');
    const cleanDur = (['w', 'h', 'q', '8', '16'].includes(ev.duration) ? ev.duration : 'q') as
      | 'w'
      | 'h'
      | 'q'
      | '8'
      | '16';
    const durQ = durationToQuarters(ev);
    const beatBucket = Math.floor((runningBeat + 0.0001) / 1.0);
    const isBeamable = !isRest && (cleanDur === '8' || cleanDur === '16');

    let beamGroup: number | undefined = undefined;
    if (isBeamable) {
      if (!prevWasBeamable || beatBucket !== prevBeatBucket) {
        currentGroup++;
      }
      beamGroup = currentGroup;
      prevWasBeamable = true;
      prevBeatBucket = beatBucket;
    } else {
      prevWasBeamable = false;
    }

    runningBeat += durQ;

    let accent: 'caret' | 'staccato' | 'tenuto' | undefined = undefined;
    if (
      ev.articulation === 'accent' ||
      ev.articulation === 'marcato' ||
      ev.articulation === 'bend'
    ) {
      accent = 'caret';
    } else if (ev.articulation === 'staccato') {
      accent = 'staccato';
    } else if (
      ev.articulation === 'fermata' ||
      ev.articulation === 'slide' ||
      ev.articulation === 'vibrato'
    ) {
      accent = 'tenuto';
    }

    return {
      kind: isRest ? 'rest' : 'note',
      duration: cleanDur,
      dotted: Boolean(ev.dotted),
      triplet: Boolean(ev.tuplet),
      tieNext: Boolean(ev.tieNext || ev.tied),
      accent,
      beamGroup
    };
  });
}

/**
 * Renders an authentic, real-world accurate engraved rest glyph for any duration ('w', 'h', 'q', '8', '16')
 * centered around (cx, midY) inside an SVG <g>.
 * - Whole Rest ('w'): solid block hanging BELOW the 4th staff line
 * - Half Rest ('h'): solid block sitting ON TOP OF the 3rd (middle) staff line
 * - Quarter Rest ('q'): calligraphic engraved Z-crook with lower C-hook
 * - Eighth Rest ('8'): diagonal slash stem with 1 curved hook & round bulb
 * - Sixteenth Rest ('16'): diagonal slash stem with 2 stacked curved hooks & round bulbs
 */
export const renderEngravedRestGlyph = (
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
  paperMode?: boolean;
  compact?: boolean;
  interactive?: boolean;
  selectedIdx?: number | null;
  onSelectEvent?: (idx: number) => void;
  onAddBeatClick?: () => void;
}

/**
 * Renders a multi-note engraved rhythmic figure with stems, angled oval noteheads,
 * connected 8th/16th beams, single/double flags, augmentation dots, rests, ties, triplet brackets, and accents.
 */
export const EngravedRhythmFigureSvg: React.FC<EngravedRhythmFigureSvgProps> = ({
  events,
  isPaper = false,
  paperMode = false,
  compact = false,
  interactive = false,
  selectedIdx = null,
  onSelectEvent,
  onAddBeatClick
}) => {
  const domThemeLight = useIsLightTheme();

  if (!events || events.length === 0) return null;

  const isLight = isPaper || paperMode || domThemeLight;
  const strokeColor = isLight ? '#000000' : '#38bdf8';
  const accentColor = isLight ? '#000000' : '#fbbf24';
  const tieColor = isLight ? '#000000' : '#34d399';

  const spacing = compact ? 19 : 24;
  const padX = 14;
  const extraAddCol = interactive && onAddBeatClick ? 1 : 0;
  const width = Math.max(54, padX * 2 + Math.max(0, events.length + extraAddCol - 1) * spacing);
  const height = compact ? 32 : 38;
  const headY = compact ? 23.5 : 26;
  const stemTopY = compact ? 4.8 : 6.0;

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
      className={`${compact ? 'h-6' : 'h-8'} w-auto inline-block overflow-visible select-none`}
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
        const isSel = interactive && selectedIdx === idx;

        return (
          <g
            key={idx}
            onClick={
              interactive && onSelectEvent
                ? e => {
                    e.stopPropagation();
                    onSelectEvent(idx);
                  }
                : undefined
            }
            className={interactive ? 'cursor-pointer' : undefined}
            data-testid={interactive ? `slash-event-col-${idx}` : undefined}
          >
            {isSel && (
              <rect
                x={cx - 9}
                y={1}
                width={18}
                height={height - 2}
                rx={3}
                fill="rgba(245, 158, 11, 0.18)"
                stroke="#f59e0b"
                strokeWidth="1"
              />
            )}

            {ev.kind === 'rest' ? (
              <g>
                {renderEngravedRestGlyph(
                  cx,
                  stemTopY,
                  headY,
                  ev.duration,
                  accentColor,
                  ev.dotted,
                  accentColor
                )}
                {ev.triplet && (
                  <text
                    x={cx}
                    y={stemTopY - 1.5}
                    textAnchor="middle"
                    fill={accentColor}
                    fontSize="7.5"
                    fontWeight="900"
                  >
                    3
                  </text>
                )}
              </g>
            ) : (
              <g>
                {/* Notehead (Angled Engraved Oval, or Whole Note) */}
                <ellipse
                  cx={cx}
                  cy={headY}
                  rx={ev.duration === 'w' ? 4.8 : 4.1}
                  ry={ev.duration === 'w' ? 3.2 : 2.85}
                  transform={ev.duration === 'w' ? undefined : `rotate(-22 ${cx} ${headY})`}
                  fill={ev.duration === 'w' || ev.duration === 'h' ? 'none' : strokeColor}
                  stroke={strokeColor}
                  strokeWidth={ev.duration === 'w' || ev.duration === 'h' ? '2.0' : '1'}
                />

                {/* Vertical Stem */}
                {ev.duration !== 'w' && (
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
                {ev.dotted && <circle cx={cx + 7.4} cy={headY - 1} r={1.6} fill={accentColor} />}

                {/* Unbeamed Triplet Numeral */}
                {ev.triplet && !isBeamed && (
                  <text
                    x={cx + 1}
                    y={stemTopY - 1.5}
                    textAnchor="middle"
                    fill={accentColor}
                    fontSize="7.5"
                    fontWeight="900"
                  >
                    3
                  </text>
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
            )}
          </g>
        );
      })}

      {/* Interactive "+Beat" Clickable Column in Slash Engraver Mode */}
      {interactive && onAddBeatClick && (
        <g
          className="cursor-pointer"
          data-testid="slash-engraver-add-col"
          onClick={e => {
            e.stopPropagation();
            onAddBeatClick();
          }}
        >
          <rect
            x={padX + events.length * spacing - 9}
            y={2}
            width={18}
            height={height - 4}
            rx={3}
            fill="rgba(56, 189, 248, 0.1)"
            stroke="#38bdf8"
            strokeDasharray="2 2"
            strokeWidth="1"
          />
          <text
            x={padX + events.length * spacing}
            y={height / 2 + 3}
            textAnchor="middle"
            fill="#38bdf8"
            fontSize="10"
            fontWeight="900"
            fontFamily="monospace"
          >
            +
          </text>
        </g>
      )}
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
  const domThemeLight = useIsLightTheme();

  const isLight = isPaper || domThemeLight;
  const noteStroke = isLight ? '#000000' : '#38bdf8';
  const restAndDotStroke = isLight ? '#000000' : '#fbbf24';
  const tieStroke = isLight ? '#000000' : '#34d399';

  if (step.type === 'bar') {
    return <div className="h-8 flex items-center justify-center text-slate-600 font-mono text-xs">|</div>;
  }

  const dur = (['w', 'h', 'q', '8', '16'].includes(step.duration || 'q')
    ? step.duration || 'q'
    : 'q') as 'w' | 'h' | 'q' | '8' | '16';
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
  tieNext: boolean;
  articulation?: string;
  pedalLabel?: string;
  isRest: boolean;
  midi: number;
  pitchName: string;
  letter: string;
  accidental: '#' | 'b' | '';
  displayAccidental: '#' | 'b' | 'n' | '';
  staffLineOffset: number;
  diatonicStep: number;
  ledgerLines: number[];
  colorHex: string;
}

const LETTER_TO_STEP: Record<string, number> = {
  C: 0,
  D: 1,
  E: 2,
  F: 3,
  G: 4,
  A: 5,
  B: 6
};
const STEP_TO_LETTER = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const DIATONIC_STEP_SEMITONES = [0, 2, 4, 5, 7, 9, 11];

/**
 * Computes the base tonic diatonic step and MIDI pitch for a given Key Signature Root and Clef.
 * Ensures degree 1 sits naturally in the lower-to-middle staff register of the selected key.
 */
export function getKeyTonicStaffAnchor(
  keyRoot: string = 'G',
  clef: 'treble' | 'bass' = 'treble'
): {
  keySpec: ReturnType<typeof getKeySignatureSpec>;
  tonicLetter: string;
  tonicStepInOctave: number;
  baseTonicDiatonicStep: number;
  baseTonicMidi: number;
  bottomLineStep: number;
} {
  const keySpec = getKeySignatureSpec(keyRoot);
  const tonicLetter = (keySpec.root[0] || 'C').toUpperCase();
  const tonicStepInOctave = LETTER_TO_STEP[tonicLetter] ?? 0;
  const tonicKeyAlt = keySpec.root.includes('#') ? 1 : keySpec.root.includes('b') ? -1 : 0;

  // Treble bottom line is E4 (step 30). Octave 4 places C4..B4 at steps 28..34 (offsets -2..+4).
  // Bass bottom line is G2 (step 18). Octave 3 for C..E (steps 21..23) and Octave 2 for F..B (steps 17..20).
  const baseTonicOctave =
    clef === 'bass' ? (tonicStepInOctave <= 2 ? 3 : 2) : 4;
  const baseTonicDiatonicStep = baseTonicOctave * 7 + tonicStepInOctave;
  const baseTonicMidi =
    (baseTonicOctave + 1) * 12 + DIATONIC_STEP_SEMITONES[tonicStepInOctave] + tonicKeyAlt;
  const bottomLineStep = clef === 'bass' ? 18 : 30;

  return {
    keySpec,
    tonicLetter,
    tonicStepInOctave,
    baseTonicDiatonicStep,
    baseTonicMidi,
    bottomLineStep
  };
}

/**
 * Converts a clicked staff line/space offset (`staffLineOffset`) + accidental mode (`'key' | -1 | 0 | 1`)
 * into a Chart Writer scale-degree note event in `keyRoot`.
 */
export function staffOffsetToKeyDegreeEvent(
  clef: 'treble' | 'bass',
  staffLineOffset: number,
  accidentalInput: StaffAccidentalInputMode = 'key',
  keyRoot: string = 'G'
): {
  degree: string;
  accidental: '#' | 'b' | '';
  octaveShift: -1 | 0 | 1;
  midi: number;
  staffLineOffset: number;
  pitchName: string;
} {
  const roundedOffset = Math.round(staffLineOffset);
  const { baseTonicDiatonicStep, baseTonicMidi, bottomLineStep } = getKeyTonicStaffAnchor(
    keyRoot,
    clef
  );
  const { midi, pitchName } = staffLineOffsetToMidi(
    clef,
    roundedOffset,
    accidentalInput,
    keyRoot
  );

  const diatonicStep = bottomLineStep + roundedOffset;
  const relSteps = diatonicStep - baseTonicDiatonicStep;
  const degIdx = ((relSteps % 7) + 7) % 7;
  const degNum = degIdx + 1;
  const rawOctaveShift = Math.floor(relSteps / 7);

  const expectedDiatonicMidi =
    baseTonicMidi + DIATONIC_STEP_SEMITONES[degIdx] + rawOctaveShift * 12;
  const semiDiff = midi - expectedDiatonicMidi;

  let degPrefix: '#' | 'b' | '' = '';
  if (semiDiff > 0) degPrefix = '#';
  else if (semiDiff < 0) degPrefix = 'b';

  const clampedOct = Math.max(-1, Math.min(1, rawOctaveShift)) as -1 | 0 | 1;

  return {
    degree: `${degPrefix}${degNum}`,
    accidental: degPrefix,
    octaveShift: clampedOct,
    midi,
    staffLineOffset: roundedOffset,
    pitchName
  };
}

/**
 * Parses a melody notation string (e.g. "3 1↓ 3 1 6↓ 5↓" or "3:q 1↓:8 3:8 5:h.")
 * OR an explicit array of `NnsMelodyNoteEvent[]` into full key-signature-aware staff + rhythmic tokens
 * with contextual accidentals (`♯`, `♭`, `♮`) and exact diatonic staff placement in `keyRoot`.
 */
export function parseMelodyNotationTokens(
  melodyStr: string,
  keyRoot: string = 'G',
  clef: 'treble' | 'bass' = 'treble',
  explicitEvents?: NnsMelodyNoteEvent[]
): ParsedMelodyNotationToken[] {
  const { keySpec, baseTonicDiatonicStep, baseTonicMidi, bottomLineStep } =
    getKeyTonicStaffAnchor(keyRoot, clef);

  // Build normalized intermediate items from explicitEvents if provided, else parse melodyStr
  interface RawEventSpec {
    rawToken: string;
    degPart: string;
    duration: NoteDuration;
    dotted: boolean;
    tuplet: boolean;
    tieNext: boolean;
    articulation?: string;
    pedalLabel?: string;
    isRest: boolean;
    octShiftSteps: number;
    explicitMidi?: number;
    explicitStaffOffset?: number;
  }

  let specs: RawEventSpec[] = [];

  if (explicitEvents && explicitEvents.length > 0) {
    specs = explicitEvents.map(ev => {
      const isRest = Boolean(ev.isRest || ev.degree === 'R' || ev.degree === '-');
      const cleanDegBase = (ev.degree || '1').replace(/[↓↑]/g, '');
      const fullDeg =
        ev.accidental &&
        ev.accidental !== 'n' &&
        !cleanDegBase.startsWith('#') &&
        !cleanDegBase.startsWith('b')
          ? `${ev.accidental}${cleanDegBase}`
          : cleanDegBase;
      const octShift =
        typeof ev.octaveShift === 'number'
          ? ev.octaveShift
          : (ev.degree || '').includes('↓')
          ? -1
          : (ev.degree || '').includes('↑')
          ? 1
          : 0;
      const octChar = octShift < 0 ? '↓' : octShift > 0 ? '↑' : '';
      return {
        rawToken: isRest ? 'R' : `${fullDeg}${octChar}`,
        degPart: isRest ? 'R' : `${fullDeg}${octChar}`,
        duration: (['w', 'h', 'q', '8', '16', '32'].includes(ev.duration)
          ? ev.duration
          : 'q') as NoteDuration,
        dotted: Boolean(ev.dotted),
        tuplet: Boolean(ev.tuplet),
        tieNext: Boolean(ev.tieNext || ev.tied),
        articulation: ev.articulation,
        pedalLabel: ev.pedalLabel,
        isRest,
        octShiftSteps: octShift * 7,
        explicitMidi: ev.midi,
        explicitStaffOffset: ev.staffLineOffset
      };
    });
  } else {
    if (!melodyStr || !melodyStr.trim()) return [];
    const rawList = melodyStr.trim().split(/\s+/).filter(Boolean);
    specs = rawList.map(raw => {
      // Extract optional [pedalLabel] like "6[A+B]:q" or "6:q[A+B]"
      let working = raw;
      let pedalLabel: string | undefined = undefined;
      const pedalMatch = working.match(/\[([^\]]+)\]/);
      if (pedalMatch) {
        pedalLabel = pedalMatch[1];
        working = working.replace(/\[[^\]]+\]/g, '');
      }

      const [degPartRaw, durPartRaw] = working.split(':');
      const degPart = (degPartRaw || '1').replace(/~/g, '');
      let duration: NoteDuration = rawList.length >= 5 ? '8' : 'q';
      let dotted = false;
      let tuplet = false;
      let tieNext = working.includes('~');

      if (durPartRaw) {
        const cleanDur = durPartRaw.replace(/[.t~]/g, '');
        if (['w', 'h', 'q', '8', '16', '32'].includes(cleanDur)) {
          duration = cleanDur as NoteDuration;
        }
        if (durPartRaw.includes('.')) dotted = true;
        if (durPartRaw.includes('t')) tuplet = true;
        if (durPartRaw.includes('~')) tieNext = true;
      }

      const isRest = degPart.toUpperCase() === 'R' || degPart === '-';
      let octShift = 0;
      if (degPart.includes('↓')) octShift = -1;
      else if (degPart.includes('↑')) octShift = 1;

      return {
        rawToken: raw,
        degPart,
        duration,
        dotted,
        tuplet,
        tieNext,
        pedalLabel,
        isRest,
        octShiftSteps: octShift * 7
      };
    });
  }

  // Track VexFlow contextual accidentals across the snippet per diatonicStep
  const measureAccidentalState: Record<number, '#' | 'b' | ''> = {};

  return specs.map(sp => {
    if (sp.isRest) {
      return {
        rawToken: sp.rawToken,
        degreeLabel: 'R',
        duration: sp.duration,
        dotted: sp.dotted,
        tuplet: sp.tuplet,
        tieNext: sp.tieNext,
        articulation: sp.articulation,
        pedalLabel: undefined,
        isRest: true,
        midi: baseTonicMidi,
        pitchName: 'Rest',
        letter: 'B',
        accidental: '',
        displayAccidental: '',
        staffLineOffset: 4,
        diatonicStep: bottomLineStep + 4,
        ledgerLines: [],
        colorHex: '#94a3b8'
      };
    }

    const cleanDeg = sp.degPart.replace(/[↓↑]/g, '');
    const degAlteration = cleanDeg.startsWith('#')
      ? 1
      : cleanDeg.startsWith('b')
      ? -1
      : 0;
    const degNumStr = cleanDeg.replace(/^[#b]/, '') || '1';
    const degIdx = Math.max(0, Math.min(6, (parseInt(degNumStr, 10) || 1) - 1));

    let diatonicStep: number;
    let staffLineOffset: number;
    let midi: number;

    if (sp.explicitStaffOffset !== undefined) {
      staffLineOffset = Math.round(sp.explicitStaffOffset);
      diatonicStep = bottomLineStep + staffLineOffset;
      const octDiffSteps = diatonicStep - (baseTonicDiatonicStep + degIdx);
      const octDiffSemitones = Math.round(octDiffSteps / 7) * 12;
      midi =
        sp.explicitMidi !== undefined
          ? sp.explicitMidi
          : baseTonicMidi + DIATONIC_STEP_SEMITONES[degIdx] + degAlteration + octDiffSemitones;
    } else {
      diatonicStep = baseTonicDiatonicStep + degIdx + sp.octShiftSteps;
      staffLineOffset = diatonicStep - bottomLineStep;
      const octShiftSemitones = Math.round(sp.octShiftSteps / 7) * 12;
      midi =
        sp.explicitMidi !== undefined
          ? sp.explicitMidi
          : baseTonicMidi + DIATONIC_STEP_SEMITONES[degIdx] + degAlteration + octShiftSemitones;
    }

    const stepInOctave = ((diatonicStep % 7) + 7) % 7;
    const letter = STEP_TO_LETTER[stepInOctave] || 'C';
    const octave = Math.floor(diatonicStep / 7);
    const naturalStepMidi = (octave + 1) * 12 + DIATONIC_STEP_SEMITONES[stepInOctave];
    const accDiff = midi - naturalStepMidi;

    const noteAccidental: '#' | 'b' | '' =
      accDiff >= 1 ? '#' : accDiff <= -1 ? 'b' : '';

    // Contextual accidental relative to active Key Signature + earlier notes in this bar
    const defaultKeyAcc = keySpec.alteredLetters[letter] || '';
    const activeStepAcc =
      measureAccidentalState[diatonicStep] !== undefined
        ? measureAccidentalState[diatonicStep]
        : defaultKeyAcc;

    let displayAccidental: '#' | 'b' | 'n' | '' = '';
    if (noteAccidental !== activeStepAcc) {
      displayAccidental = noteAccidental === '' ? 'n' : noteAccidental;
      measureAccidentalState[diatonicStep] = noteAccidental;
    } else {
      displayAccidental = '';
    }

    const ledgerLines: number[] = [];
    if (staffLineOffset <= -2) {
      for (let l = -2; l >= staffLineOffset; l -= 2) {
        ledgerLines.push(l);
      }
    } else if (staffLineOffset >= 10) {
      for (let l = 10; l <= staffLineOffset; l += 2) {
        ledgerLines.push(l);
      }
    }

    const meta = getChromaticDegreeMeta(cleanDeg === 'R' ? '1' : cleanDeg, '');
    const accSym = noteAccidental === '#' ? '#' : noteAccidental === 'b' ? 'b' : '';
    const pitchName = `${letter}${accSym}${octave}`;
    const labelWithPedal = sp.pedalLabel ? `${sp.degPart}[${sp.pedalLabel}]` : sp.degPart;

    return {
      rawToken: sp.rawToken,
      degreeLabel: labelWithPedal,
      duration: sp.duration,
      dotted: sp.dotted,
      tuplet: sp.tuplet,
      tieNext: sp.tieNext,
      articulation: sp.articulation,
      pedalLabel: sp.pedalLabel,
      isRest: false,
      midi,
      pitchName,
      letter,
      accidental: noteAccidental,
      displayAccidental,
      staffLineOffset,
      diatonicStep,
      ledgerLines,
      colorHex: meta.colorHex
    };
  });
}

/**
 * Renders a crisp vector SVG accidental ('#', 'b', or 'n') for staff key signatures and noteheads.
 */
const renderStaffVectorAccidental = (
  accType: '#' | 'b' | 'n',
  cx: number,
  cy: number,
  color: string,
  scale = 1.0,
  keyOrId?: string
) => {
  if (accType === '#') {
    return (
      <g key={keyOrId} data-testid={keyOrId} transform={`translate(${cx}, ${cy}) scale(${scale})`} pointerEvents="none">
        <line x1={-1.4} y1={-4.6} x2={-1.4} y2={4.6} stroke={color} strokeWidth={1.1} />
        <line x1={1.4} y1={-4.9} x2={1.4} y2={4.3} stroke={color} strokeWidth={1.1} />
        <line x1={-3.0} y1={-1.0} x2={3.0} y2={-2.2} stroke={color} strokeWidth={1.65} />
        <line x1={-3.0} y1={2.2} x2={3.0} y2={1.0} stroke={color} strokeWidth={1.65} />
      </g>
    );
  }
  if (accType === 'b') {
    return (
      <g key={keyOrId} data-testid={keyOrId} transform={`translate(${cx}, ${cy}) scale(${scale})`} pointerEvents="none">
        <line x1={-1.7} y1={-6.0} x2={-1.7} y2={2.6} stroke={color} strokeWidth={1.15} strokeLinecap="round" />
        <path
          d="M -1.7 -0.8 C 2.2 -2.5, 2.5 1.4, -1.7 2.6"
          fill="none"
          stroke={color}
          strokeWidth={1.3}
          strokeLinejoin="round"
        />
      </g>
    );
  }
  // Natural ('n')
  return (
    <g key={keyOrId} data-testid={keyOrId} transform={`translate(${cx}, ${cy}) scale(${scale})`} pointerEvents="none">
      <line x1={-1.5} y1={-4.8} x2={-1.5} y2={2.3} stroke={color} strokeWidth={1.1} />
      <line x1={1.5} y1={-2.3} x2={1.5} y2={4.8} stroke={color} strokeWidth={1.1} />
      <line x1={-1.7} y1={-1.2} x2={1.7} y2={-2.2} stroke={color} strokeWidth={1.6} />
      <line x1={-1.7} y1={2.2} x2={1.7} y2={1.2} stroke={color} strokeWidth={1.6} />
    </g>
  );
};

interface EngravedMelodyStaffSnippetSvgProps {
  melodyString: string;
  events?: NnsMelodyNoteEvent[];
  keyRoot?: string;
  clef?: 'treble' | 'bass' | 'grand' | 'nns_staff' | 'none';
  isPaper?: boolean;
  paperMode?: boolean;
  compact?: boolean;
  showDegreeNumbers?: boolean;
  interactive?: boolean;
  selectedBeatIdx?: number | null;
  accidentalInput?: StaffAccidentalInputMode;
  onSelectBeat?: (beatIdx: number) => void;
  onClickStaffPosition?: (beatIdx: number, staffLineOffset: number, clef: 'treble' | 'bass') => void;
}

/**
 * Renders a key-signature-accurate melody & rhythm snippet on a Treble or Bass Staff
 * with authentic Key Signature sharps/flats, contextual accidentals (♯, ♭, ♮),
 * diatonic note placement in `keyRoot`, and optional interactive click-on-staff note entry.
 */
export const EngravedMelodyStaffSnippetSvg: React.FC<EngravedMelodyStaffSnippetSvgProps> = ({
  melodyString,
  events,
  keyRoot = 'G',
  clef = 'treble',
  isPaper = false,
  paperMode = false,
  compact = false,
  showDegreeNumbers = true,
  interactive = false,
  selectedBeatIdx = null,
  accidentalInput = 'key',
  onSelectBeat,
  onClickStaffPosition
}) => {
  const effectiveClef: 'treble' | 'bass' = clef === 'bass' ? 'bass' : 'treble';
  const keySpec = React.useMemo(() => getKeySignatureSpec(keyRoot), [keyRoot]);

  const tokens = React.useMemo(
    () => parseMelodyNotationTokens(melodyString, keyRoot, effectiveClef, events),
    [melodyString, keyRoot, effectiveClef, events]
  );

  const [hoverTarget, setHoverTarget] = React.useState<{
    colIdx: number;
    offset: number;
  } | null>(null);

  const domThemeLight = useIsLightTheme();

  if (tokens.length === 0 && !interactive) return null;

  const isLight = isPaper || paperMode || domThemeLight;
  const lineSpacing = interactive ? 7.5 : compact ? 5.2 : 6.2;
  const stepSpacing = lineSpacing / 2;
  const topPad = interactive ? 22 : compact ? 12 : 15;
  const staffHeight = lineSpacing * 4;
  const bottomLineY = topPad + staffHeight;
  const svgHeight =
    bottomLineY + (showDegreeNumbers ? (interactive ? 22 : compact ? 14 : 17) : 10);

  const keySigOffsets =
    effectiveClef === 'treble' ? keySpec.trebleOffsets : keySpec.bassOffsets;
  const keySigSpacing = interactive ? 6.2 : compact ? 4.5 : 5.2;
  const keySigWidth = keySigOffsets.length * keySigSpacing + (keySigOffsets.length > 0 ? 4 : 0);

  const baseClefWidth = interactive ? 26 : compact ? 20 : 24;
  const leftHeaderWidth = baseClefWidth + keySigWidth;
  const noteSpacing = interactive ? 44 : compact ? 21 : 25;
  const totalCols = interactive ? Math.max(tokens.length + 1, 6) : tokens.length;
  const svgWidth = Math.max(
    interactive ? 320 : 72,
    leftHeaderWidth + totalCols * noteSpacing + 12
  );

  const staffColor = isLight ? '#000000' : '#64748b';
  const inkColor = isLight ? '#000000' : '#f8fafc';
  const beamColor = isLight ? '#000000' : '#38bdf8';
  const keySigColor = isLight ? '#000000' : '#fbbf24';
  const activeHoverColor = isLight ? '#0284c7' : '#38bdf8';

  const getOffsetY = (offset: number) => bottomLineY - offset * stepSpacing;

  const interactiveOffsets = [-3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

  // Precompute metric beat-bucket beaming & VexFlow unified stem geometry
  const beatDurMap: Record<NoteDuration, number> = {
    w: 4,
    h: 2,
    q: 1,
    '8': 0.5,
    '16': 0.25,
    '32': 0.125
  };
  interface SnippetBeamMeta {
    beamCount: number;
    stemUp: boolean;
    stemX: number;
    stemTopY: number;
    groupId: number | null;
    isGroupStart: boolean;
    isGroupEnd: boolean;
    groupEndStemX: number;
    groupEndStemY: number;
    connectNextSecondary: boolean;
    fractionalStubDir: 'left' | 'right' | null;
  }
  const stemDx = interactive ? 4.0 : 3.4;
  const stemLen = interactive ? 19 : compact ? 14 : 16.5;
  const minStemLen = compact ? 11 : 14;
  let runQ = 0;
  const tokenTiming = tokens.map((tok, idx) => {
    const q =
      (beatDurMap[tok.duration] ?? 1) *
      (tok.dotted ? 1.5 : 1) *
      (tok.tuplet ? 2 / 3 : 1);
    const barIdx = Math.floor((runQ + 0.0001) / 4);
    const startInBar = runQ - barIdx * 4;
    const beatBucket = Math.floor((startInBar + 0.0001) / 1.0);
    runQ += q;
    const cx = leftHeaderWidth + idx * noteSpacing + noteSpacing * 0.48;
    const ny = getOffsetY(tok.staffLineOffset);
    const beamCount =
      !tok.isRest &&
      (tok.duration === '8' || tok.duration === '16' || tok.duration === '32')
        ? tok.duration === '32'
          ? 3
          : tok.duration === '16'
          ? 2
          : 1
        : 0;
    const defaultUp = tok.staffLineOffset < 4;
    return {
      tok,
      idx,
      barIdx,
      beatBucket,
      cx,
      ny,
      beamCount,
      stemUp: defaultUp,
      stemX: cx + (defaultUp ? stemDx : -stemDx),
      stemTopY: ny + (defaultUp ? -stemLen : stemLen),
      groupId: null as number | null,
      groupIndices: null as number[] | null
    };
  });

  // Partition into contiguous metric beam groups
  let nextGrp = 1;
  let scanIdx = 0;
  while (scanIdx < tokenTiming.length) {
    const startItem = tokenTiming[scanIdx];
    if (startItem.beamCount === 0) {
      scanIdx++;
      continue;
    }
    const grpIndices = [scanIdx];
    let look = scanIdx + 1;
    while (look < tokenTiming.length) {
      const cand = tokenTiming[look];
      if (cand.beamCount === 0 || cand.barIdx !== startItem.barIdx) break;
      const sameTriplet = Boolean(startItem.tok.tuplet && cand.tok.tuplet && grpIndices.length < 3);
      if (cand.beatBucket !== startItem.beatBucket && !sameTriplet) break;
      grpIndices.push(look);
      look++;
    }
    if (grpIndices.length >= 2) {
      const gId = nextGrp++;
      const minOff = Math.min(...grpIndices.map(i => tokenTiming[i].tok.staffLineOffset));
      const maxOff = Math.max(...grpIndices.map(i => tokenTiming[i].tok.staffLineOffset));
      const groupStemUp = !(maxOff - 4 >= 4 - minOff);
      const grpItems = grpIndices.map(i => {
        const it = tokenTiming[i];
        it.stemUp = groupStemUp;
        it.stemX = it.cx + (groupStemUp ? stemDx : -stemDx);
        it.stemTopY = it.ny + (groupStemUp ? -stemLen : stemLen);
        it.groupId = gId;
        it.groupIndices = grpIndices;
        return it;
      });
      const firstIt = grpItems[0];
      const lastIt = grpItems[grpItems.length - 1];
      const dx = Math.max(1, lastIt.stemX - firstIt.stemX);
      const rawSlope = (lastIt.stemTopY - firstIt.stemTopY) / dx;
      const slope = Math.max(-0.15, Math.min(0.15, rawSlope));
      let baseY = firstIt.stemTopY;
      grpItems.forEach(it => {
        const yOnLine = baseY + slope * (it.stemX - firstIt.stemX);
        if (groupStemUp) {
          const maxAllowedY = it.ny - minStemLen;
          if (yOnLine > maxAllowedY) baseY -= yOnLine - maxAllowedY;
        } else {
          const minAllowedY = it.ny + minStemLen;
          if (yOnLine < minAllowedY) baseY += minAllowedY - yOnLine;
        }
      });
      grpItems.forEach(it => {
        it.stemTopY = baseY + slope * (it.stemX - firstIt.stemX);
      });
    }
    scanIdx = look;
  }

  const beamMetaByIdx: SnippetBeamMeta[] = tokenTiming.map((it, idx) => {
    const gIndices = it.groupIndices;
    if (!gIndices || gIndices.length < 2) {
      return {
        beamCount: it.beamCount,
        stemUp: it.stemUp,
        stemX: it.stemX,
        stemTopY: it.stemTopY,
        groupId: null,
        isGroupStart: false,
        isGroupEnd: false,
        groupEndStemX: it.stemX,
        groupEndStemY: it.stemTopY,
        connectNextSecondary: false,
        fractionalStubDir: null
      };
    }
    const posInGrp = gIndices.indexOf(idx);
    const prevGrpItem = posInGrp > 0 ? tokenTiming[gIndices[posInGrp - 1]] : null;
    const nextGrpItem = posInGrp < gIndices.length - 1 ? tokenTiming[gIndices[posInGrp + 1]] : null;
    const connectNextSecondary = Boolean(it.beamCount >= 2 && nextGrpItem && nextGrpItem.beamCount >= 2);
    const prevConnectedSec = Boolean(it.beamCount >= 2 && prevGrpItem && prevGrpItem.beamCount >= 2);
    let fractionalStubDir: 'left' | 'right' | null = null;
    if (it.beamCount >= 2 && !connectNextSecondary && !prevConnectedSec) {
      fractionalStubDir = posInGrp === 0 ? 'right' : 'left';
    }
    const endItem = tokenTiming[gIndices[gIndices.length - 1]];
    return {
      beamCount: it.beamCount,
      stemUp: it.stemUp,
      stemX: it.stemX,
      stemTopY: it.stemTopY,
      groupId: it.groupId,
      isGroupStart: posInGrp === 0,
      isGroupEnd: posInGrp === gIndices.length - 1,
      groupEndStemX: endItem.stemX,
      groupEndStemY: endItem.stemTopY,
      connectNextSecondary,
      fractionalStubDir
    };
  });

  return (
    <svg
      viewBox={`0 0 ${svgWidth} ${svgHeight}`}
      data-testid={interactive ? 'chart-interactive-staff-svg' : 'chart-stamped-staff-svg'}
      data-key-root={keySpec.root}
      data-key-sig-count={keySpec.count}
      className={`${
        interactive ? 'h-28' : compact ? 'h-9' : 'h-12'
      } w-auto max-w-full inline-block overflow-visible select-none`}
      aria-label={`Engraved ${effectiveClef} clef melody notation in Key of ${keySpec.root}`}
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
            strokeWidth={interactive ? 1.05 : 0.95}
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
        x={4}
        y={bottomLineY - (effectiveClef === 'treble' ? lineSpacing * 0.55 : lineSpacing * 0.8)}
        fontSize={interactive ? 28 : compact ? 20 : 24}
        fill={inkColor}
        fontFamily="serif"
      >
        {effectiveClef === 'treble' ? '𝄞' : '𝄢'}
      </text>

      {/* Authentic Vector Key Signature Sharps / Flats for keyRoot */}
      {keySigOffsets.map((kOff, kIdx) => {
        const kx = baseClefWidth + kIdx * keySigSpacing;
        const ky = getOffsetY(kOff);
        return renderStaffVectorAccidental(
          keySpec.type === '#' ? '#' : 'b',
          kx,
          ky,
          keySigColor,
          interactive ? 0.95 : compact ? 0.72 : 0.82,
          `chart-ks-${effectiveClef}-${kIdx}`
        );
      })}

      {/* Header separator in interactive mode */}
      {interactive && (
        <line
          x1={leftHeaderWidth - 2}
          y1={topPad}
          x2={leftHeaderWidth - 2}
          y2={bottomLineY}
          stroke={staffColor}
          strokeOpacity={0.5}
          strokeWidth={1}
        />
      )}

      {/* Beat Columns: Existing Tokens + Interactive Clickable Ghost Columns */}
      {Array.from({ length: totalCols }).map((_, idx) => {
        const tok = tokens[idx];
        const bMeta = beamMetaByIdx[idx];
        const isGhostCol = !tok;
        const colLeftX = leftHeaderWidth + idx * noteSpacing;
        const cx = colLeftX + noteSpacing * 0.48;
        const isSelectedCol = interactive && selectedBeatIdx === idx;

        const ny = tok ? getOffsetY(tok.staffLineOffset) : getOffsetY(4);
        const isHollow = tok ? tok.duration === 'w' || tok.duration === 'h' : false;
        const hasStem = tok ? tok.duration !== 'w' : true;
        const stemUp = bMeta ? bMeta.stemUp : tok ? tok.staffLineOffset < 4 : true;
        const stemX = bMeta ? bMeta.stemX : stemUp ? cx + stemDx : cx - stemDx;
        const stemTopY = bMeta ? bMeta.stemTopY : stemUp ? ny - stemLen : ny + stemLen;
        const nextBMeta = beamMetaByIdx[idx + 1];
        const isBeamable = Boolean(bMeta && bMeta.beamCount > 0);
        const isUnbeamedFlag = isBeamable && bMeta.groupId === null;

        return (
          <g key={idx}>
            {/* Interactive Column Highlight & Beat Header */}
            {interactive && (
              <g>
                {isSelectedCol && (
                  <rect
                    x={colLeftX + 2}
                    y={3}
                    width={noteSpacing - 4}
                    height={svgHeight - 6}
                    rx={4}
                    fill="rgba(245, 158, 11, 0.14)"
                    stroke="#f59e0b"
                    strokeWidth={1}
                  />
                )}
                {isGhostCol && (
                  <rect
                    x={colLeftX + 3}
                    y={topPad - 3}
                    width={noteSpacing - 6}
                    height={staffHeight + 6}
                    rx={3}
                    fill="rgba(30, 41, 59, 0.25)"
                    stroke="rgba(71, 85, 105, 0.5)"
                    strokeDasharray="2 2"
                    strokeWidth={0.9}
                  />
                )}
                <text
                  x={cx}
                  y={11}
                  fontSize={8}
                  fontWeight="800"
                  fontFamily="monospace"
                  fill={isSelectedCol ? '#fbbf24' : isGhostCol ? '#64748b' : '#94a3b8'}
                  textAnchor="middle"
                  className="cursor-pointer"
                  onClick={e => {
                    e.stopPropagation();
                    if (!isGhostCol && onSelectBeat) onSelectBeat(idx);
                  }}
                >
                  {isGhostCol ? `+B${idx + 1}` : `B${idx + 1}`}
                </text>
              </g>
            )}

            {/* Ledger Lines */}
            {tok &&
              !tok.isRest &&
              tok.ledgerLines.map(lOff => {
                const ly = getOffsetY(lOff);
                return (
                  <line
                    key={lOff}
                    x1={cx - (interactive ? 7.5 : 6)}
                    y1={ly}
                    x2={cx + (interactive ? 7.5 : 6)}
                    y2={ly}
                    stroke={staffColor}
                    strokeWidth={1.1}
                  />
                );
              })}

            {/* Rendered Note or Rest if column has a token */}
            {tok &&
              (tok.isRest ? (
                <g>
                  {renderEngravedRestGlyph(
                    cx,
                    topPad + 2,
                    bottomLineY - 2,
                    (['w', 'h', 'q', '8', '16'].includes(tok.duration)
                      ? tok.duration
                      : 'q') as 'w' | 'h' | 'q' | '8' | '16',
                    isLight ? '#000000' : '#fbbf24',
                    tok.dotted,
                    isLight ? '#000000' : '#fbbf24'
                  )}
                </g>
              ) : (
                <>
                  {/* Contextual Accidental (♯, ♭, or ♮ Natural) */}
                  {tok.displayAccidental &&
                    renderStaffVectorAccidental(
                      tok.displayAccidental,
                      cx - (interactive ? 9.5 : 7.5),
                      ny,
                      inkColor,
                      interactive ? 1.0 : compact ? 0.78 : 0.88,
                      `note-acc-${idx}`
                    )}

                  {/* Notehead */}
                  <ellipse
                    cx={cx}
                    cy={ny}
                    rx={interactive ? 4.4 : compact ? 3.3 : 3.8}
                    ry={interactive ? 3.1 : compact ? 2.3 : 2.7}
                    transform={tok.duration === 'w' ? undefined : `rotate(-18 ${cx} ${ny})`}
                    fill={
                      isHollow
                        ? isLight
                          ? '#ffffff'
                          : '#0f172a'
                        : isLight
                        ? inkColor
                        : tok.colorHex
                    }
                    stroke={isLight ? inkColor : tok.colorHex}
                    strokeWidth={isHollow ? 1.6 : 0.9}
                  />

                  {/* Stem */}
                  {hasStem && (
                    <line
                      x1={stemX}
                      y1={ny}
                      x2={stemX}
                      y2={stemTopY}
                      stroke={inkColor}
                      strokeWidth={1.3}
                    />
                  )}

                  {/* Continuous Primary Beam across Entire Metric Group */}
                  {bMeta?.isGroupStart && (
                    <line
                      x1={stemX}
                      y1={stemTopY}
                      x2={bMeta.groupEndStemX}
                      y2={bMeta.groupEndStemY}
                      stroke={beamColor}
                      strokeWidth={2.5}
                      strokeLinecap="butt"
                    />
                  )}

                  {/* Secondary 16th Beam Between Contiguous 16th/32nd Notes */}
                  {bMeta?.connectNextSecondary && nextBMeta && (
                    <line
                      x1={stemX}
                      y1={stemUp ? stemTopY + 3.6 : stemTopY - 3.6}
                      x2={nextBMeta.stemX}
                      y2={stemUp ? nextBMeta.stemTopY + 3.6 : nextBMeta.stemTopY - 3.6}
                      stroke={beamColor}
                      strokeWidth={1.9}
                      strokeLinecap="butt"
                    />
                  )}

                  {/* Fractional Secondary Stub (e.g., dotted-8th + 16th) */}
                  {bMeta?.fractionalStubDir && (
                    <line
                      x1={stemX}
                      y1={stemUp ? stemTopY + 3.6 : stemTopY - 3.6}
                      x2={stemX + (bMeta.fractionalStubDir === 'right' ? 7 : -7)}
                      y2={stemUp ? stemTopY + 3.6 : stemTopY - 3.6}
                      stroke={beamColor}
                      strokeWidth={1.9}
                      strokeLinecap="butt"
                    />
                  )}

                  {/* Unbeamed flag (single for 8th, double for 16th) */}
                  {isUnbeamedFlag && (
                    <g>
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
                      {tok.duration === '16' && (
                        <path
                          d={
                            stemUp
                              ? `M ${stemX} ${stemTopY + 4.2} Q ${stemX + 5.5} ${stemTopY + 7.2}, ${stemX + 3.5} ${stemTopY + 12.2}`
                              : `M ${stemX} ${stemTopY - 4.2} Q ${stemX + 5.5} ${stemTopY - 7.2}, ${stemX + 3.5} ${stemTopY - 12.2}`
                          }
                          fill="none"
                          stroke={beamColor}
                          strokeWidth={1.6}
                          strokeLinecap="round"
                        />
                      )}
                    </g>
                  )}

                  {/* Augmentation Dot */}
                  {tok.dotted && (
                    <circle
                      cx={cx + (interactive ? 6.8 : 5.8)}
                      cy={ny - 1.5}
                      r={interactive ? 1.5 : 1.3}
                      fill={inkColor}
                    />
                  )}

                  {/* Triplet numeral */}
                  {tok.tuplet && (
                    <text
                      x={cx}
                      y={stemUp ? stemTopY - 2.5 : ny - 5.5}
                      fontSize={compact ? 7 : 8}
                      fontWeight="900"
                      fill={keySigColor}
                      textAnchor="middle"
                    >
                      3
                    </text>
                  )}

                  {/* Tie Arc to Next Note */}
                  {tok.tieNext && (
                    <path
                      d={`M ${cx + 3} ${ny + (stemUp ? 3.5 : -3.5)} Q ${cx + noteSpacing / 2} ${
                        ny + (stemUp ? 9 : -9)
                      } ${cx + noteSpacing - 3} ${ny + (stemUp ? 3.5 : -3.5)}`}
                      fill="none"
                      stroke={keySigColor}
                      strokeWidth={1.4}
                      strokeLinecap="round"
                    />
                  )}
                </>
              ))}

            {/* Interactive Hit Zones for Clicking Any Staff Line or Space (Like Tab Writer) */}
            {interactive && onClickStaffPosition && (
              <g>
                {interactiveOffsets.map(off => {
                  const hy = getOffsetY(off);
                  const isHovered =
                    hoverTarget?.colIdx === idx && hoverTarget?.offset === off;
                  let previewLabel = '';
                  if (isHovered) {
                    const preview = staffOffsetToKeyDegreeEvent(
                      effectiveClef,
                      off,
                      accidentalInput,
                      keyRoot
                    );
                    const octIcon =
                      preview.octaveShift === -1
                        ? '↓'
                        : preview.octaveShift === 1
                        ? '↑'
                        : '';
                    previewLabel = `${preview.pitchName} (${preview.degree}${octIcon})`;
                  }

                  return (
                    <g key={`hit-${idx}-${off}`}>
                      {isHovered && (
                        <g pointerEvents="none">
                          {(off <= -2 || off >= 10) && (
                            <line
                              x1={cx - 8}
                              y1={hy}
                              x2={cx + 8}
                              y2={hy}
                              stroke={activeHoverColor}
                              strokeWidth={1.1}
                              strokeDasharray="2 1"
                            />
                          )}
                          <ellipse
                            cx={cx}
                            cy={hy}
                            rx={4.5}
                            ry={3.1}
                            transform={`rotate(-18 ${cx} ${hy})`}
                            fill={activeHoverColor}
                            fillOpacity={0.48}
                            stroke={activeHoverColor}
                            strokeWidth={1.1}
                          />
                          {previewLabel && (
                            <g transform={`translate(${cx}, ${Math.max(11, hy - 9)})`}>
                              <rect
                                x={-28}
                                y={-8.5}
                                width={56}
                                height={11}
                                rx={2.5}
                                fill="#0f172a"
                                stroke={activeHoverColor}
                                strokeWidth={0.8}
                              />
                              <text
                                x={0}
                                y={-0.5}
                                fontSize={7.2}
                                fontWeight="800"
                                fontFamily="monospace"
                                fill="#38bdf8"
                                textAnchor="middle"
                              >
                                {previewLabel}
                              </text>
                            </g>
                          )}
                        </g>
                      )}
                      <rect
                        x={colLeftX + 2}
                        y={hy - stepSpacing / 2}
                        width={noteSpacing - 4}
                        height={stepSpacing}
                        fill="transparent"
                        className="cursor-pointer"
                        data-testid={`chart-staff-hit-b${idx}-off${off}`}
                        onMouseEnter={() => setHoverTarget({ colIdx: idx, offset: off })}
                        onMouseLeave={() => setHoverTarget(null)}
                        onClick={e => {
                          e.stopPropagation();
                          onClickStaffPosition(idx, off, effectiveClef);
                        }}
                      />
                    </g>
                  );
                })}
              </g>
            )}

            {/* Scale Degree & Concert Pitch Micro-Caption underneath staff */}
            {showDegreeNumbers && tok && (
              <text
                x={cx}
                y={bottomLineY + (interactive ? 13 : compact ? 10.5 : 12.5)}
                fontSize={interactive ? 8.5 : compact ? 7.5 : 8.5}
                fontWeight="800"
                fontFamily="monospace"
                fill={isLight ? '#0f172a' : '#fde68a'}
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


