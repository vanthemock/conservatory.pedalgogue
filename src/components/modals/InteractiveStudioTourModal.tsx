import React from 'react';
import {
  Compass,
  Volume2,
  Sliders,
  Layers,
  FileSpreadsheet,
  Music,
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  X,
  Sparkles
} from 'lucide-react';
import { NeckType, WorkstationMode } from '../../types/pedalSteel';

export interface TourLiveDemoPayload {
  neck?: NeckType;
  mode?: WorkstationMode;
  rootNote?: string;
  chordType?: string;
  fret?: number;
  mechs?: string[];
  strum?: boolean;
  toastText?: string;
}

interface InteractiveStudioTourModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentStepIdx: number;
  onStepChange: (idx: number) => void;
  onTriggerLiveDemo: (payload: TourLiveDemoPayload) => void;
}

interface TourLessonSpec {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  highlights: { heading: string; body: string }[];
  proTip: string;
  demos: {
    label: string;
    description: string;
    payload: TourLiveDemoPayload;
  }[];
}

const TOUR_LESSONS: TourLessonSpec[] = [
  {
    id: 'neck_and_smart_keys',
    badge: '1 / 5 · Neck & Keys',
    title: '24-Fret Neck, Suit Landmarks & Smart Key Signatures',
    subtitle: 'Navigate by harmonic intervals, suit inlays, and automatic flat/sharp key spelling.',
    icon: <Compass className="w-5 h-5 text-sky-400" />,
    highlights: [
      {
        heading: 'Smart Flat & Sharp Keys',
        body: 'Flat keys (F, Bb, Eb, Ab, Db) automatically spell all notes, tunings, and chords with flats (b).'
      },
      {
        heading: 'Suit Inlay Landmarks',
        body: 'Fret 3 ♦ (b3), Fret 5 ♠ (4th / IV), Fret 7 ♣ (5th / V), Fret 9 ♥ (6th / vi), Fret 12 ♠♠ (Octave).'
      },
      {
        heading: 'Audition & Mute',
        body: 'Click any fret header (0–24) to strum the grip, click a cell to pluck a string, or mute strings on the left.'
      }
    ],
    proTip: 'Use [ and ] to slide the bar down/up 1 fret, or press Space to strum.',
    demos: [
      {
        label: 'Load Key of Bb Major (2b Flat Spelling)',
        description: 'Switches to Key of Bb so notes across the neck and grip cards spell with flats.',
        payload: {
          mode: 'chord',
          rootNote: 'Bb',
          chordType: 'M',
          fret: 6,
          mechs: [],
          strum: true,
          toastText: 'Loaded Bb Major (2b Flat Key)!'
        }
      },
      {
        label: 'Load Key of G Major @ Fret 3♦',
        description: 'Jumps to Fret 3 (Diamond Inlay ♦) in Key of G (1# Sharp Key).',
        payload: {
          mode: 'chord',
          rootNote: 'G',
          chordType: 'M',
          fret: 3,
          mechs: [],
          strum: true,
          toastText: 'Loaded G Major (1# Sharp Key) at Fret 3♦!'
        }
      }
    ]
  },
  {
    id: 'pedals_and_knee_levers',
    badge: '2 / 5 · Pedals & Levers',
    title: 'Floor Pedals, Knee Levers & Stationary Pivots',
    subtitle: 'Bend specific strings by ±1 or ±2 semitones to morph chords without moving the bar.',
    icon: <Sliders className="w-5 h-5 text-amber-400" />,
    highlights: [
      {
        heading: 'E9, C6 & U12 Copedents',
        body: 'Switch between C6 (swing/jazz), E9 (Nashville country), and U12 (universal) in the top header.'
      },
      {
        heading: 'Stationary Pedal Pivots',
        body: 'On E9, engaging Pedals A + B turns an open I chord into a IV chord at the exact same fret.'
      },
      {
        heading: 'Dual-Pedal Combos',
        body: 'Click combo buttons like A+B or P5+P6 to engage adjacent floor pedals with one click.'
      }
    ],
    proTip: 'Toggle "Gliss" in Roles & Tuning to hear smooth pitch bends as pedals engage.',
    demos: [
      {
        label: 'Hear E9 Pedals A+B Pivot (C → F @ Fret 8)',
        description: 'Switches to E9 at Fret 8 and engages Pedals A + B to morph C Major into F Major.',
        payload: {
          neck: 'e9',
          mode: 'chord',
          rootNote: 'F',
          chordType: 'M',
          fret: 8,
          mechs: ['A', 'B'],
          strum: true,
          toastText: 'E9 Neck @ Fret 8 with Pedals A+B engaged!'
        }
      },
      {
        label: 'Hear C6 Swing Pedals P5+P6 @ Fret 5♠',
        description: 'Switches to C6 at Fret 5 and engages P5 + P6 for a Western Swing 6/9 change.',
        payload: {
          neck: 'c6',
          mode: 'chord',
          rootNote: 'F',
          chordType: '6',
          fret: 5,
          mechs: ['P5', 'P6'],
          strum: true,
          toastText: 'C6 Neck @ Fret 5♠ with P5+P6 engaged!'
        }
      }
    ]
  },
  {
    id: 'grips_and_grip_lab',
    badge: '3 / 5 · Voicings & Chord Identifier',
    title: 'Available Grips, Bar Slants & Chord Identifier Bass Context',
    subtitle: 'Inspect vertical fretboard slices, stamp chords, or analyze upper-structure triads.',
    icon: <Layers className="w-5 h-5 text-emerald-400" />,
    highlights: [
      {
        heading: 'Vertical Fretboard Slices',
        body: 'Each grip card shows exact strings, interval roles (R, 3, 5, b7), and active pedal pulls.'
      },
      {
        heading: '1-Click Stamping',
        body: 'Send any grip straight into Voice-Leading Studio, Tab & Staff Studio, or Nashville Charts.'
      },
      {
        heading: 'Bass Root Context',
        body: 'In Chord Identifier, pick a Bass Root (C–B) to hear how a 3-string grip functions as a rootless 9th or 13th chord.'
      }
    ],
    proTip: 'Toggle "By Fret" in Chord Atlas to list every chord playable at your active fret.',
    demos: [
      {
        label: 'Explore Eb Major7 Voicings in Chord Atlas',
        description: 'Loads EbMaj7 (3b Flat Key) in Chord Atlas to audition and stamp grip cards.',
        payload: {
          mode: 'chord',
          rootNote: 'Eb',
          chordType: 'M7',
          fret: 3,
          mechs: [],
          strum: true,
          toastText: 'Loaded EbMaj7 Available Grips!'
        }
      },
      {
        label: 'Open Chord Identifier',
        description: 'Switches to Chord Identifier where you can click strings on the neck and test Bass Roots.',
        payload: {
          mode: 'gripanalyzer',
          rootNote: 'C',
          fret: 0,
          mechs: [],
          strum: true,
          toastText: 'Opened Chord Identifier!'
        }
      }
    ]
  },
  {
    id: 'progression_chart_and_tab',
    badge: '4 / 5 · Arrange & Compose',
    title: 'Voice-Leading Studio, Nashville Charts & Tab Engraving',
    subtitle: 'Solve minimal-bar-travel chord paths, write Nashville charts, and engrave staff + tab.',
    icon: <FileSpreadsheet className="w-5 h-5 text-indigo-400" />,
    highlights: [
      {
        heading: 'Voice-Leading Studio',
        body: 'Computes the smoothest voice-led path across the neck with per-slot Solo/Mute toggles.'
      },
      {
        heading: 'Nashville Charts',
        body: 'Build 1–7 Nashville Number charts that transpose instantaneously and support draggable grip stamps.'
      },
      {
        heading: 'Tab & Staff Studio',
        body: 'Edit 10/12-string pedal steel tab alongside standard staff notation in Scroll or Page views.'
      }
    ],
    proTip: 'During playback, a synchronized playhead tracks the WebAudio clock across the neck and score.',
    demos: [
      {
        label: 'Open Voice-Leading Studio',
        description: 'Switches to Voice-Leading Studio to audition and edit voice-led chord sequences.',
        payload: {
          mode: 'progression',
          rootNote: 'C',
          toastText: 'Opened Voice-Leading Studio!'
        }
      },
      {
        label: 'Open Nashville Charts',
        description: 'Switches to Nashville Charts to edit Nashville Number measures and grip stamps.',
        payload: {
          mode: 'nnschart',
          rootNote: 'G',
          toastText: 'Opened Nashville Charts!'
        }
      },
      {
        label: 'Open Tab & Staff Studio',
        description: 'Switches to Tab & Staff Studio with synchronized Grand Staff engraving.',
        payload: {
          mode: 'tabwriter',
          rootNote: 'C',
          toastText: 'Opened Tab & Staff Studio!'
        }
      }
    ]
  },
  {
    id: 'trainer_and_picking_drills',
    badge: '5 / 5 · Practice & Ear',
    title: 'Ear & Neck Trainer, Same-Fret Pivots & Picking Studio',
    subtitle: 'Master neck geometry, stationary pedal pivots, cadential ear training, and rolls.',
    icon: <Award className="w-5 h-5 text-rose-400" />,
    highlights: [
      {
        heading: 'Ear Training & Applied Steel',
        body: 'Practice cadence-primed scale degrees, NNS progressions, copedent pulls, and same-fret pivots.'
      },
      {
        heading: 'Interactive Neck & Pedal Drills',
        body: 'Answer Applied Steel prompts directly on the fretboard or pedal bay with blind anti-spoiler masking.'
      },
      {
        heading: 'Picking Studio & Metronome',
        body: 'Practice T·I·M·R rolls and string-skipping permutations with subdivided metronome auto-advance.'
      }
    ],
    proTip: 'In Ear & Neck Trainer, use the sticky bar to replay audio or hear a I–IV–V–I cadence anytime.',
    demos: [
      {
        label: 'Open Ear & Neck Trainer',
        description: 'Switches to Ear & Neck Trainer with Ear Training and Applied Steel drills.',
        payload: {
          mode: 'quiz',
          toastText: 'Opened Ear & Neck Trainer!'
        }
      },
      {
        label: 'Open Picking Studio',
        description: 'Switches to Picking Studio to practice rolls with subdivided metronome clicks.',
        payload: {
          mode: 'righthand',
          toastText: 'Opened Picking Studio!'
        }
      }
    ]
  }
];

export const InteractiveStudioTourModal: React.FC<InteractiveStudioTourModalProps> = ({
  isOpen,
  onClose,
  currentStepIdx,
  onStepChange,
  onTriggerLiveDemo
}) => {
  if (!isOpen) return null;

  const safeIdx = Math.max(0, Math.min(TOUR_LESSONS.length - 1, currentStepIdx));
  const lesson = TOUR_LESSONS[safeIdx];

  return (
    <div
      className="fixed inset-0 z-[9990] flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="studio-tour-modal-title"
      data-testid="interactive-studio-tour-modal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl rounded-2xl bg-slate-900 border border-sky-500/40 shadow-[0_0_40px_rgba(14,165,233,0.2)] overflow-hidden text-slate-100 flex flex-col max-h-[90dvh]"
        onClick={e => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-slate-950 via-slate-900 to-sky-950/50 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-sky-500/15 border border-sky-400/40 text-sky-300">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2
                  id="studio-tour-modal-title"
                  className="text-base sm:text-lg font-console font-bold text-white tracking-tight"
                >
                  Pedalgogue Interactive Studio Walkthrough
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 font-mono text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                  {lesson.badge}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Hands-on guide to C6, E9 &amp; U12 pedal steel harmony, copedent pulls, and arrangement tools
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            data-testid="close-studio-tour-modal-btn"
            aria-label="Close Interactive Tour"
            className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Lesson Step Tabs */}
        <div
          className="px-5 py-2 bg-slate-950/80 border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto"
          role="tablist"
          aria-label="Tour Lessons"
        >
          {TOUR_LESSONS.map((item, idx) => {
            const isActive = idx === safeIdx;
            const isDone = idx < safeIdx;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-testid={`tour-lesson-tab-${idx + 1}`}
                onClick={() => onStepChange(idx)}
                className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 border ${
                  isActive
                    ? 'bg-sky-500 text-slate-950 border-sky-300 shadow-xs'
                    : isDone
                    ? 'bg-emerald-950/40 text-emerald-300 border-emerald-500/30 hover:bg-emerald-900/40'
                    : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-white hover:border-slate-700'
                }`}
              >
                {isDone ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <span className="font-extrabold">{idx + 1}.</span>
                )}
                <span>
                  {idx === 0
                    ? 'Neck & Smart Keys'
                    : idx === 1
                    ? 'Pedals & Levers'
                    : idx === 2
                    ? 'Grips & Identifier'
                    : idx === 3
                    ? 'Prog, Chart & Tab'
                    : 'Trainer & Drills'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Lesson Content Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 shrink-0 mt-0.5">
              {lesson.icon}
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-console font-bold text-white">
                {lesson.title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-300 mt-0.5">{lesson.subtitle}</p>
            </div>
          </div>

          {/* 3 Feature Cards (Scannable Bullets on Mobile, 3 Cards on Desktop) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 sm:gap-3">
            {lesson.highlights.map((hl, i) => (
              <div
                key={i}
                className="p-3 sm:p-3.5 rounded-xl bg-slate-950/90 border border-slate-800/90 space-y-1 flex flex-col justify-between"
              >
                <div className="space-y-1">
                  <div className="text-xs font-console font-bold text-amber-300">
                    • {hl.heading}
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{hl.body}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Interactive "Try It Live on the Neck" Action Deck */}
          <div className="p-4 rounded-xl bg-gradient-to-r from-sky-950/40 via-slate-950 to-emerald-950/30 border border-sky-500/30 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 text-xs font-mono font-extrabold uppercase tracking-wider text-sky-300">
                <Volume2 className="w-4 h-4 text-emerald-400" />
                <span>► Try It Live — Load &amp; Hear on the Workspace</span>
              </div>
              <span className="text-[11px] font-mono text-slate-400">
                Clicking a demo configures the neck, engages the pedals, and plays the audio live:
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {lesson.demos.map((demo, dIdx) => (
                <button
                  key={dIdx}
                  type="button"
                  data-testid={`tour-live-demo-btn-${safeIdx + 1}-${dIdx + 1}`}
                  onClick={() => {
                    onTriggerLiveDemo(demo.payload);
                    if (typeof window !== 'undefined' && window.innerWidth < 768) {
                      onClose();
                    }
                  }}
                  className="p-3 rounded-xl bg-slate-900/95 hover:bg-sky-950/60 border border-sky-500/40 hover:border-sky-400 text-left transition-all cursor-pointer group flex flex-col justify-between gap-1.5 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-extrabold text-amber-300 group-hover:text-white">
                      ► {demo.label}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 font-mono text-[10px] font-bold text-emerald-300 shrink-0">
                      Try It Live
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-snug">{demo.description}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Pro Tip Callout */}
          <div className="px-3.5 py-2.5 rounded-lg bg-amber-950/25 border border-amber-500/30 flex items-center gap-2.5 text-xs font-mono text-amber-200">
            <Music className="w-4 h-4 text-amber-400 shrink-0" />
            <div>
              <strong className="text-amber-300 uppercase">Studio Shortcut: </strong>
              <span>{lesson.proTip}</span>
            </div>
          </div>
        </div>

        {/* Footer Navigation */}
        <div className="px-5 py-3 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
          <div className="text-slate-400">
            Lesson <strong className="text-white">{safeIdx + 1}</strong> of{' '}
            <strong className="text-white">{TOUR_LESSONS.length}</strong> · Reopen anytime via{' '}
            <strong className="text-sky-300">Tour</strong> in the top header
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safeIdx === 0}
              onClick={() => onStepChange(Math.max(0, safeIdx - 1))}
              data-testid="tour-prev-lesson-btn"
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border font-bold cursor-pointer ${
                safeIdx === 0
                  ? 'bg-slate-900 border-slate-800 text-slate-600 cursor-not-allowed'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
              }`}
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>

            {safeIdx < TOUR_LESSONS.length - 1 ? (
              <button
                type="button"
                onClick={() => onStepChange(safeIdx + 1)}
                data-testid="tour-next-lesson-btn"
                className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold cursor-pointer shadow-xs"
              >
                <span>Next Lesson</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                data-testid="tour-finish-btn"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold cursor-pointer shadow-xs"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Start Playing in Studio</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
