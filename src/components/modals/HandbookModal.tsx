import React from 'react';

interface HandbookModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRestoreWelcomeTip: () => void;
}

export const HandbookModal: React.FC<HandbookModalProps> = ({
  isOpen,
  onClose,
  onRestoreWelcomeTip
}) => {
  const [activeChap, setActiveChap] = React.useState<string>('all');
  const [searchQuery, setSearchQuery] = React.useState<string>('');

  if (!isOpen) return null;

  const chapters = [
    {
      id: 'basics',
      title: '1. Fretboard Navigation, Animated Pedal/Lever Pulls & Modular Layout',
      content: (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div className="space-y-1.5">
            <p>
              <strong className="text-white">Interactive 10/12-String Fretboard &amp; Animated Changer Pulls:</strong>{' '}
              Click any note cell to hear its exact pitch through the built-in synthesizer. Whenever you engage or disengage floor pedals (<code className="text-amber-300">P1–P8 / A, B, C</code>) or knee levers (<code className="text-amber-300">LKL, LKR, LKV, RKL, RKR</code>), affected strings and rack buttons animate with real-time pitch-shift badges (<code className="text-emerald-300">↑+2</code> / <code className="text-rose-300">↓-1</code>) and kinetic glow transitions.
            </p>
            <p>
              <strong className="text-white">String Muting (S1–S12):</strong> Click any string row header on the left edge of the fretboard to mute or unmute that string from chord voicings and strums.
            </p>
          </div>
          <div className="space-y-1.5">
            <p>
              <strong className="text-white">Global Collapsible &amp; Drag-and-Drop Reorderable Modules:</strong>{' '}
              Every module across the workstation features a header bar with a collapse toggle (<code className="text-sky-300">▼ / ▶</code>), vertical reorder buttons (<code className="text-sky-300">↑ / ↓</code>), and a drag handle (<code className="text-sky-300">⋮⋮</code>) so you can freely rearrange modules up and down the screen or use <strong className="text-amber-300">Expand All / Collapse All / Reset Order</strong>.
            </p>
            <p>
              <strong className="text-white">Audio, Glissando &amp; Sweetened Tuning:</strong> In Bay 3, toggle <strong className="text-emerald-300">GLISS On/Off</strong> to hear pedal bends glide into pitch, or switch between <strong className="text-sky-300">ET 440 Hz</strong> and <strong className="text-amber-300">Cabinet-Drop / Sweetened Just Intonation</strong>.
            </p>
          </div>
        </div>
      )
    },
    {
      id: 'copedent',
      title: '2. 53 Artist & Historical Copedent Presets (E9, C6 & U12 Universal)',
      content: (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div className="space-y-1.5">
            <p>
              <strong className="text-white">Expanded 53-Preset Artist Library:</strong> Switch instantly in Bay 2 between standard studio copedents and 53 authentic artist setups across E9th, C6th, and Universal necks, or customize every open pitch, pedal, knee lever, and split tuning in <strong className="text-amber-300">Copedent Studio</strong>.
            </p>
            <p>
              <strong className="text-white">Featured E9th &amp; Extended Artist Setups:</strong> Buddy Emmons, Jimmy Day, Paul Franklin, Lloyd Green, Ralph Mooney, Weldon Myrick, Hal Rugg, <strong className="text-emerald-300">Al Perkins</strong> (Flying Burrito Bros), <strong className="text-emerald-300">Pete Drake</strong> (Nashville Hit-Maker), <strong className="text-emerald-300">Tom Brumley</strong> (&quot;Together Again&quot;), <strong className="text-emerald-300">Doug Jernigan</strong>, <strong className="text-emerald-300">Don Helms</strong> (Hank Williams E-Tuning), <strong className="text-emerald-300">Jimmie Crawford</strong> (12-String Extended E9), <strong className="text-emerald-300">Susan Alcorn</strong> (Avant-Garde E9), and <strong className="text-emerald-300">Rusty Young</strong> (Poco E9).
            </p>
          </div>
          <div className="space-y-1.5">
            <p>
              <strong className="text-white">Featured C6th &amp; Universal Artist Setups:</strong> Buddy Emmons C6, Curley Chalker, Johnny Cox, Paul Franklin C6, Joaquin Murphy, Bobbe Seymour, <strong className="text-sky-300">Herb Steiner</strong> (Western Swing C6), <strong className="text-sky-300">Susan Alcorn C6</strong>, <strong className="text-purple-300">Maurice Anderson (Reece)</strong> 12-String Bb6 Universal, <strong className="text-purple-300">Bill Stafford</strong> 12-String C6/A7, <strong className="text-purple-300">Thijs Kappen</strong> Jan Visser U-10 Universal, Jeff Newman U12, and Larry Bell U12.
            </p>
            <p>
              <strong className="text-white">Half-Stops &amp; Tunable Splits:</strong> Levers with physical half-stops (<code className="text-amber-300">½</code> and <code className="text-amber-300">Full</code>) and string split tunings are calculated accurately across all chord, scale, tab, and chart engines.
            </p>
          </div>
        </div>
      )
    },
    {
      id: 'chords_grips_prog',
      title: '3. Chords, Scales, Streamlined Grip Lab & Clickable Progression Lab',
      content: (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div className="space-y-1.5">
            <p>
              <strong className="text-white">Chords &amp; 5-Fret Scale Pockets:</strong> Explore 30 chord qualities, bar slants (<code className="text-purple-300">±1 to ±2 frets</code>), Reverse Fret Lookup, 25 scales/modes in 5-fret stationary pockets, and harmonized dyad/triad pathways on E9, C6, and U12.
            </p>
            <p>
              <strong className="text-white">Streamlined Grip Lab:</strong> Click notes directly on the fretboard to build any custom grip. The <strong className="text-emerald-300">Selected Grip Voices</strong> panel presents a clean vertical fretboard slice and interval summary without cluttering the screen with redundant horizontal voice cards.
            </p>
          </div>
          <div className="space-y-1.5">
            <p>
              <strong className="text-white">Progression Lab — Clickable Chord Cards &amp; Cadence Assistant:</strong>{' '}
              Click any chord card inside the Progression Slots (or in the Optimal Voice-Leading Path) to immediately focus that step, latch its pedals on the neck, and audition the grip. The collapsible <strong className="text-amber-300">Functional Harmony Cadence Assistant</strong> sits directly beneath the <strong className="text-sky-300">Optimal Voice-Leading Path</strong> module (and can be reordered via drag-and-drop).
            </p>
          </div>
        </div>
      )
    },
    {
      id: 'engraving_tab',
      title: '4. Notation Engraving Core, Bi-Directional Staff Input & Grand Staff Export',
      content: (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div className="space-y-1.5">
            <p>
              <strong className="text-white">Publication-Grade Standard &amp; Grand Staff Engraver:</strong>{' '}
              Our vector notation engine (<code className="text-sky-300">StandardStaffEngraver</code>) renders Treble Clef, Bass Clef, or full <strong className="text-emerald-300">Grand Staff (Treble + Bass with system brace)</strong> with automatic voice separation (Treble ≥ C4, Bass &lt; C4), ledger lines, smart stem direction, multi-note beamed 8th/16th groups, tuplets, accidentals, ties, and pedal/lever annotations above the staff.
            </p>
            <p>
              <strong className="text-white">Bi-Directional Staff-to-Tab Input:</strong> In the Tab Writer, click directly on any line or space of the interactive Standard Staff (and choose Natural, <code className="text-amber-300">♯ Sharp</code>, or <code className="text-amber-300">♭ Flat</code>). The engine automatically solves for the best ergonomic Pedal Steel String + Fret + Pedal/Lever position on your active neck and writes it into the active tab beat!
            </p>
          </div>
          <div className="space-y-1.5">
            <p>
              <strong className="text-white">Grand Staff Score Export &amp; Printing:</strong> Click <strong className="text-emerald-300">Print / Grand Staff Export</strong> in the Tab Writer to preview and print publication-ready sheet music featuring the full Grand Staff (Treble + Bass), synchronized Pedal Steel Tablature with rhythmic stems, ASCII Tab, and your Copedent Reference Table.
            </p>
            <p>
              <strong className="text-white">Cross-App Notation Integration:</strong> Standard staff notation is integrated horizontally across the Tab Writer, Chart Writer (stamped measure/row tablature and melodic snippets), and Trainer Mode sight-reading drills.
            </p>
          </div>
        </div>
      )
    },
    {
      id: 'nnschart',
      title: '5. Chart Writer — Library Management, JSON I/O, Paper Mode & Melody Stamping',
      content: (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div className="space-y-1.5">
            <p>
              <strong className="text-white">New / Clear Chart &amp; Local Storage Chart Library:</strong>{' '}
              Click <strong className="text-rose-300">New / Clear</strong> in the Chart Writer toolbar to start a fresh blank 16-bar Nashville chart. Click <strong className="text-emerald-300">Save</strong> or open the <strong className="text-amber-300">Library &amp; JSON</strong> drawer to organize saved charts in browser localStorage.
            </p>
            <p>
              <strong className="text-white">JSON Import &amp; Export (Single Chart or Full Library):</strong>{' '}
              Export the active chart as a <code className="text-sky-300">.json</code> file, export your entire Chart Library backup, or import any <code className="text-sky-300">.json</code> file (via file upload or raw JSON paste).
            </p>
          </div>
          <div className="space-y-1.5">
            <p>
              <strong className="text-white">Paper Mode Light-Contrast Engine:</strong> Toggle <strong className="text-amber-300">Paper Mode</strong> to preview and print your chart on crisp studio white paper—all elements, including vertical fretboard grip slices (<code className="text-sky-300">VerticalGripSlice</code>) and staff snippets, automatically render in high-contrast light mode with zero dark-mode boxes.
            </p>
            <p>
              <strong className="text-white">Notation-Driven Melody &amp; Clef Stamping (Tab 6 / F6):</strong>{' '}
              Open Tab 6 (<strong className="text-emerald-300">6. Melody, Lyrics &amp; Steel</strong>) in the Studio Inspector to stamp rhythmic scale-degree melodies (<code className="text-amber-300">1:8 2:8 3:q 5:h</code>) with <strong className="text-sky-300">Treble Clef, Bass Clef, Grand Staff, or Rhythm</strong> engraving onto either a <strong className="text-white">Full Measure Line</strong> or <strong className="text-white">Inside Individual Chords</strong>.
            </p>
          </div>
        </div>
      )
    },
    {
      id: 'trainer_ear',
      title: '6. Complete Ear Trainer Academy & 12 Pedagogical Recall Modules',
      content: (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div className="space-y-1.5">
            <p>
              <strong className="text-white">Complete Ear Trainer Regimen (4 Conservatory Worlds + Mix):</strong>{' '}
              Switch to <strong className="text-emerald-300">Trainer</strong> mode to practice our ground-up Ear Training Academy:
              <br />• <strong className="text-emerald-300">World 1 (Intervals):</strong> Ascending, descending, harmonic, and pedal-bend glissando intervals (m2 to Octave).
              <br />• <strong className="text-sky-300">World 2 (Chords):</strong> Major, Minor, Dom7, Maj7, m7, Maj6, m7b5, Dim7, and Augmented voicings played on the neck.
              <br />• <strong className="text-amber-300">World 3 (Melodic Dictation):</strong> Play the Tonic key reference, then identify 4-note Nashville scale-degree melodic contours with engraved staff reveal.
              <br />• <strong className="text-purple-300">World 4 (NNS Cadences):</strong> Identify 4-chord voice-led pedal steel progressions (<code className="text-amber-300">1–4–5–1</code>, <code className="text-amber-300">1–6-–4–5</code>, <code className="text-amber-300">2-–57–1</code>, <code className="text-amber-300">1–4–4-–1</code>) by ear.
            </p>
          </div>
          <div className="space-y-1.5">
            <p>
              <strong className="text-white">Cross-Mode Pedagogical Recall Modules (12 Total):</strong>{' '}
              Draws directly from every tool in the workstation: <strong className="text-white">Fretboard Note Radar</strong>, <strong className="text-white">String Target Finder</strong>, <strong className="text-white">Copedent Changer &amp; Split Mechanics</strong>, <strong className="text-white">Chord Grip Anatomy</strong>, <strong className="text-white">Same-Fret Voice-Leading Pivots</strong>, <strong className="text-white">Harmonized Pairs &amp; Scale Pockets</strong>, <strong className="text-white">Nashville Number &amp; Borrowed Harmony</strong>, and <strong className="text-white">Standard Staff to Pedal Steel Tab Sight-Reading</strong>.
            </p>
          </div>
        </div>
      )
    },
    {
      id: 'shortcuts',
      title: '7. Studio Keyboard Shortcuts & Quick-Start Reference',
      content: (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <div className="space-y-1.5">
            <p>
              <strong className="text-white">Global Workstation Shortcuts:</strong> Press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-amber-300 font-mono">Alt+1</kbd> through <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-amber-300 font-mono">Alt+8</kbd> to switch instantly between Chords, Scales, Grip Lab, Progression Lab, Chart Writer, Tab Writer, Picking Drills, and Trainer. Press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 text-amber-300 font-mono">?</kbd> to toggle this Handbook.
            </p>
            <p>
              <strong className="text-white">Chart Writer Shortcuts:</strong> <kbd className="px-1 py-0.5 rounded bg-slate-800 text-sky-300 font-mono">1–7</kbd> Set scale degree · <kbd className="px-1 py-0.5 rounded bg-slate-800 text-sky-300 font-mono">- / M</kbd> Toggle Minor · <kbd className="px-1 py-0.5 rounded bg-slate-800 text-sky-300 font-mono">D</kbd> Diamond (&lt;&gt;) · <kbd className="px-1 py-0.5 rounded bg-slate-800 text-sky-300 font-mono">P</kbd> Push (^) · <kbd className="px-1 py-0.5 rounded bg-slate-800 text-sky-300 font-mono">S</kbd> Split Bar (+Chord) · <kbd className="px-1 py-0.5 rounded bg-slate-800 text-sky-300 font-mono">←/→/↑/↓</kbd> Navigate · <kbd className="px-1 py-0.5 rounded bg-slate-800 text-sky-300 font-mono">Space</kbd> Play/Stop · <kbd className="px-1 py-0.5 rounded bg-slate-800 text-sky-300 font-mono">C / V</kbd> Copy/Paste Bar · <kbd className="px-1 py-0.5 rounded bg-slate-800 text-sky-300 font-mono">F1–F6</kbd> Switch Keypad Tabs · <kbd className="px-1 py-0.5 rounded bg-slate-800 text-sky-300 font-mono">Ctrl+Z / Y</kbd> Undo/Redo.
            </p>
          </div>
          <div className="space-y-1.5">
            <p>
              <strong className="text-white">Tab Writer &amp; Staff Engraver Shortcuts:</strong> <kbd className="px-1 py-0.5 rounded bg-slate-800 text-emerald-300 font-mono">1–5</kbd> Select Note Duration (Whole, Half, Quarter, 8th, 16th) · <kbd className="px-1 py-0.5 rounded bg-slate-800 text-emerald-300 font-mono">.</kbd> Toggle Dotted · <kbd className="px-1 py-0.5 rounded bg-slate-800 text-emerald-300 font-mono">G</kbd> Triplet · <kbd className="px-1 py-0.5 rounded bg-slate-800 text-emerald-300 font-mono">R</kbd> Insert Rest · <kbd className="px-1 py-0.5 rounded bg-slate-800 text-emerald-300 font-mono">B</kbd> Insert Barline · <kbd className="px-1 py-0.5 rounded bg-slate-800 text-emerald-300 font-mono">T</kbd> Carry Tied (+Morph) · <kbd className="px-1 py-0.5 rounded bg-slate-800 text-emerald-300 font-mono">M</kbd> Morph Pedals · <kbd className="px-1 py-0.5 rounded bg-slate-800 text-emerald-300 font-mono">←/→</kbd> Step Cursor · <kbd className="px-1 py-0.5 rounded bg-slate-800 text-emerald-300 font-mono">Space</kbd> Play/Stop.
            </p>
          </div>
        </div>
      )
    }
  ];

  const filteredChapters = chapters.filter(chap => {
    if (activeChap !== 'all' && chap.id !== activeChap) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return chap.title.toLowerCase().includes(q) || chap.id.toLowerCase().includes(q);
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-950 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="text-lg">📖</span>
            <div>
              <h2 className="text-base font-extrabold text-white">
                PEDALGOGUE — Comprehensive Studio Handbook &amp; Walkthrough
              </h2>
              <p className="text-[11px] text-slate-400">
                Updated guide to 53 Artist Copedents, Bi-Directional Grand Staff Engraving, Nashville Chart Library, Complete Ear Trainer &amp; Modular UI
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-1 sm:flex-initial justify-end">
            <input
              type="search"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search handbook topics (e.g. grand staff, ear, library, copedent)..."
              className="w-full sm:w-64 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-500"
            />
            <button
              type="button"
              onClick={onRestoreWelcomeTip}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-sky-300 whitespace-nowrap cursor-pointer"
            >
              Restore Tutorial Splash Bar
            </button>
            <button
              type="button"
              data-testid="modal-close-btn"
              aria-label="Close modal"
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center text-lg font-bold leading-none shrink-0 cursor-pointer"
            >
              &times;
            </button>
          </div>
        </div>

        {/* Chapter Tabs */}
        <div className="px-5 py-2 bg-slate-900 border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto studio-scroll">
          <button
            type="button"
            onClick={() => setActiveChap('all')}
            className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
              activeChap === 'all' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300 hover:text-white'
            }`}
          >
            All Chapters (1–7)
          </button>
          {chapters.map(c => (
            <button
              key={c.id}
              type="button"
              onClick={() => setActiveChap(c.id)}
              className={`px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer ${
                activeChap === c.id ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              {c.title.split('.')[0]}
            </button>
          ))}
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto studio-scroll space-y-4 text-xs text-slate-300 leading-relaxed flex-1">
          {filteredChapters.map(chap => (
            <section key={chap.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <h3 className="text-sm font-extrabold text-sky-400">{chap.title}</h3>
              {chap.content}
            </section>
          ))}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-800 bg-slate-950 flex items-center justify-between text-xs">
          <span className="text-slate-400">
            Tip: Press <strong className="text-amber-300 font-mono">?</strong> anytime to toggle this Handbook, or{' '}
            <strong className="text-amber-300 font-mono">Alt+1..8</strong> to switch workstation modes.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 font-bold text-white cursor-pointer"
          >
            Close Handbook
          </button>
        </div>
      </div>
    </div>
  );
};
