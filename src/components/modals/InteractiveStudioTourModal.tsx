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
    badge: 'Lesson 1 of 5 · Neck & Smart Keys',
    title: 'The 24-Fret Neck, Suit Landmarks & Smart Key Signatures',
    subtitle:
      'Navigate the steel guitar fretboard by harmonic intervals, suit inlays, and intelligent flat/sharp key signatures.',
    icon: <Compass className="w-5 h-5 text-sky-400" />,
    highlights: [
      {
        heading: 'Smart Flat & Sharp Key Signatures',
        body: 'Selecting traditional flat keys (F, Bb, Eb, Ab, Db, Gb) in the Key/Root bar automatically spells all note names, open tunings, chord symbols, and Nashville degrees with flats (b) system-wide.'
      },
      {
        heading: 'Playing-Card Suit Inlay Landmarks',
        body: 'Pedal steel necks use card suits to mark harmonic intervals above the nut: Fret 3 ♦ (Minor 3rd), Fret 5 ♠ (Perfect 4th / IV), Fret 7 ♣ (Perfect 5th / V), Fret 9 ♥ (Major 6th / vi), and Fret 12 ♠♠ (Octave).'
      },
      {
        heading: 'Direct Fret Audition & String Muting',
        body: 'Click any fret column header (0–24) to slide the tone bar and strum the active grip, or click any individual string/fret cell to pluck that single voice.'
      }
    ],
    proTip:
      'Use the [ and ] keys on your keyboard to slide the steel bar down or up 1 fret at any time, or press Space to strum the active fret.',
    demos: [
      {
        label: 'Load Key of Bb Major (2b Flat Spelling)',
        description: 'Switches to Key of Bb so notes across the entire neck and grip cards spell with flats (Bb, Eb, D, F).',
        payload: {
          mode: 'chord',
          rootNote: 'Bb',
          chordType: 'M',
          fret: 6,
          mechs: [],
          strum: true,
          toastText: 'Loaded Bb Major (2b Flat Key) — notice flat note spellings across the neck!'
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
    badge: 'Lesson 2 of 5 · Pedals & Levers',
    title: 'Floor Pedals, Knee Levers & Stationary Voice-Leading Pivots',
    subtitle:
      'Bend specific strings by +1, +2, -1, or -2 semitones to morph chords without moving the tone bar.',
    icon: <Sliders className="w-5 h-5 text-amber-400" />,
    highlights: [
      {
        heading: 'E9 Nashville vs. C6 Texas Swing Copedents',
        body: 'Switch between C6 (10-string swing/jazz), E9 (10-string Nashville country), and U12 (12-string universal) in the top header. Each neck loads its authentic floor pedals and knee levers.'
      },
      {
        heading: 'Stationary Pedal Pivots (Zero Bar Travel)',
        body: 'On E9, engaging Pedals A + B raises Strings 5 & 10 (+2st) and Strings 3 & 6 (+1st), turning an open I chord into a IV chord at the exact same fret.'
      },
      {
        heading: 'Adjacent Dual-Pedal Combos & Half-Stops',
        body: 'Click combo pills like A+B or B+C (or P5+P6 on C6) to engage two adjacent pedals with one foot, or toggle ½-stop levers where supported.'
      }
    ],
    proTip:
      'Enable "Pedal Bend Gliss: On" in the Roles & Tuning drawer below the pedal bay to hear the smooth pitch bend as pedals engage.',
    demos: [
      {
        label: 'Hear E9 Pedals A+B Pivot (C → F @ Fret 8)',
        description: 'Switches to E9 Neck at Fret 8 and engages Pedals A + B to morph C Major into F Major.',
        payload: {
          neck: 'e9',
          mode: 'chord',
          rootNote: 'F',
          chordType: 'M',
          fret: 8,
          mechs: ['A', 'B'],
          strum: true,
          toastText: 'E9 Neck @ Fret 8 with Pedals A+B engaged (F Major IV Pivot)!'
        }
      },
      {
        label: 'Hear C6 Swing Pedals P5+P6 @ Fret 5♠',
        description: 'Switches to C6 Neck at Fret 5 and engages P5 + P6 for a rich Western Swing 6/9 change.',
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
    badge: 'Lesson 3 of 5 · Voicings & Grip Lab',
    title: 'Available Grips, Bar Slants & Grip Lab Bass Context',
    subtitle:
      'Inspect vertical fretboard slices, stamp chords to your arrangement, or analyze upper-structure triads over a bass player.',
    icon: <Layers className="w-5 h-5 text-emerald-400" />,
    highlights: [
      {
        heading: 'Vertical Fretboard Slice Cards',
        body: 'Every card in Available Grips shows the exact strings (S1–S10), harmonic interval roles (R, M3, P5, m7), and active pedal pulls (+2A, -1LKR). Click any card to latch it onto the neck and hear it.'
      },
      {
        heading: '1-Click Stamping (+ Prog, + Tab, + Chart)',
        body: 'Each grip card has dedicated action buttons at the bottom: send the voicing straight into Progression Lab (+ Prog), Tab Writer (+ Tab), or Chart Writer (+ Chart).'
      },
      {
        heading: 'Grip Lab Bass / Rhythm Section Context',
        body: 'In Grip Lab, pick an underlying Bass Root (C–B) to see how a simple 3-string triad on the steel functions as a lush rootless 9th, 11th, or Maj7 chord over the band.'
      }
    ],
    proTip:
      'Toggle "Reverse Fret Scan" in the Chords bar to list every chord playable at your current fret with your currently engaged pedals.',
    demos: [
      {
        label: 'Explore Eb Major7 Voicings in Chords Explorer',
        description: 'Loads EbMaj7 (3♭ Flat Key) in Chords Explorer so you can audition and stamp grip cards.',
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
        label: 'Open Grip Lab Analyzer',
        description: 'Switches to Grip Lab where you can click any strings on the neck and test Bass Context roots.',
        payload: {
          mode: 'gripanalyzer',
          rootNote: 'C',
          fret: 0,
          mechs: [],
          strum: true,
          toastText: 'Opened Grip Lab — try selecting a Bass Root under the neck!'
        }
      }
    ]
  },
  {
    id: 'progression_chart_and_tab',
    badge: 'Lesson 4 of 5 · Arrange & Write',
    title: 'Progression Lab, Nashville Chart Writer & Tab Engraving',
    subtitle:
      'Solve minimal-bar-movement chord paths, write Nashville Number charts, and engrave synchronized staff & tablature.',
    icon: <FileSpreadsheet className="w-5 h-5 text-indigo-400" />,
    highlights: [
      {
        heading: 'Progression Lab (Minimal Bar Travel Solver)',
        body: 'Enter any chord sequence or load a classic turnaround. Pedalgogue computes the smoothest voice-led path across the neck, complete with per-card Solo/Mute toggles and a synchronized neck playhead.'
      },
      {
        heading: 'Nashville Number Chart Writer (Drag-and-Drop Grips)',
        body: 'Build 1–7 Nashville Number charts that transpose instantaneously to any key. Stamp chord grips into measures and drag-and-drop grip cards freely from measure to measure.'
      },
      {
        heading: 'Tablature & Grand Staff Engraver (Scroll & Page Views)',
        body: 'View and edit 10/12-string pedal steel tab alongside standard staff notation. Toggle between continuous Horizontal Scroll and Paginated 4-bar printed system views.'
      }
    ],
    proTip:
      'During Tab or Progression playback, a high-contrast playhead tracks the hardware WebAudio clock so the fretboard and score stay locked in sync.',
    demos: [
      {
        label: 'Open Progression Lab',
        description: 'Switches to Progression Lab to audition and edit voice-led chord sequences.',
        payload: {
          mode: 'progression',
          rootNote: 'C',
          toastText: 'Opened Progression Lab — click Play Progression to watch the neck follow each chord!'
        }
      },
      {
        label: 'Open Nashville Chart Writer',
        description: 'Switches to Chart Writer to edit Nashville Number measures and draggable grip stamps.',
        payload: {
          mode: 'nnschart',
          rootNote: 'G',
          toastText: 'Opened Nashville Number Chart Writer!'
        }
      },
      {
        label: 'Open Tab & Staff Writer',
        description: 'Switches to Tab Writer with synchronized Grand Staff engraving and Scroll/Page view toggle.',
        payload: {
          mode: 'tabwriter',
          rootNote: 'C',
          toastText: 'Opened Tab & Staff Writer!'
        }
      }
    ]
  },
  {
    id: 'trainer_and_picking_drills',
    badge: 'Lesson 5 of 5 · Practice & Ear',
    title: 'Woodshed Trainer, Same-Fret Pivots & Picking Drills',
    subtitle:
      'Master blind neck geometry, stationary pedal/lever pivots, cadential ear training, and right-hand rolls.',
    icon: <Award className="w-5 h-5 text-rose-400" />,
    highlights: [
      {
        heading: 'Sticky Trainer HUD & 5 Curriculum Worlds',
        body: 'Launch progressive drills covering Open String Geometry,Copendent Pulls, Same-Fret Voice-Leading Pivots, Nashville Number fluency, and Cadential Ear Training.'
      },
      {
        heading: 'Verified Same-Fret Voice-Leading Pivot Drills',
        body: 'See a starting grip on the neck and engage the exact floor pedals or knee levers required to morph the highlighted strings into the target chord.'
      },
      {
        heading: 'Right-Hand Picking Drills & Subdivided Metronome',
        body: 'Practice 3-finger rolls, blocking, and string-skipping permutations with Quarter, Eighth, or Triplet metronome subdivisions and queued string-group switching.'
      }
    ],
    proTip:
      'In Trainer mode, use the sticky top HUD bar to replay question audio or hear a I–IV–V–I cadential anchor in your active key at any time.',
    demos: [
      {
        label: 'Open Woodshed Trainer & Quiz',
        description: 'Switches to Trainer mode with the sticky Quiz HUD and 5 curriculum worlds.',
        payload: {
          mode: 'quiz',
          toastText: 'Opened Woodshed Trainer — pick a Curriculum World or launch a session!'
        }
      },
      {
        label: 'Open Right-Hand Picking Drills',
        description: 'Switches to Picking Drills to practice rolls and permutations with subdivided metronome clicks.',
        payload: {
          mode: 'righthand',
          toastText: 'Opened Right-Hand Picking Drills!'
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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/85 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="studio-tour-modal-title"
      data-testid="interactive-studio-tour-modal"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl rounded-2xl bg-slate-900 border border-sky-500/40 shadow-2xl overflow-hidden text-slate-100 flex flex-col max-h-[90vh]"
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
                    ? 'Grips & Grip Lab'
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

          {/* 3 Feature Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {lesson.highlights.map((hl, i) => (
              <div
                key={i}
                className="p-3.5 rounded-xl bg-slate-950/90 border border-slate-800/90 space-y-1.5 flex flex-col justify-between"
              >
                <div className="space-y-1">
                  <div className="text-xs font-console font-bold text-amber-300">
                    {hl.heading}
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
                <span>Try It Live — Load &amp; Hear on the Workspace</span>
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
                  onClick={() => onTriggerLiveDemo(demo.payload)}
                  className="p-3 rounded-xl bg-slate-900/95 hover:bg-sky-950/60 border border-sky-500/40 hover:border-sky-400 text-left transition-all cursor-pointer group flex flex-col justify-between gap-1.5 shadow-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-extrabold text-amber-300 group-hover:text-white">
                      ▶ {demo.label}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 font-mono text-[10px] font-bold text-emerald-300 shrink-0">
                      Load &amp; Hear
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
