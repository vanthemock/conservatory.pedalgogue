export interface PatchNoteEntry {
  version: string;
  date: string;
  summary: string;
  notes: string[];
}

export const APP_VERSION = '5.0.0';

export const PATCH_NOTES: PatchNoteEntry[] = [
  {
    version: '5.0.0',
    date: '2026-12-09',
    summary: 'Master of Music Theory Curriculum — v2 Canonical Promotion (149 Credits)',
    notes: [
      'Upgraded the degree roadmap from v1 (141 credits, 24 courses) to v2 canon (149 credits, 26 courses across 5 tiers).',
      'Added two new courses with full digested lessons and pedal steel bridges: THEO 304 (Popular, Rock, NNS & Western Swing Steel) and THEO 404 (Acoustics, Electronic Synthesis & Interactive Audio).',
      'Expanded the Archive Library to 116+ verified texts, tagged with offline iPad folder paths ("Folder / Filename") for Wi-Fi-free study alongside Repertoire & Transcription Labs in Tiers 1–3.',
      'Upgraded THEO 401 (Hindemith Craft), THEO 402 (Salzer Structural Hearing), THEO 303 (George Russell & Slonimsky), and THEO 604 (Afro-Cuban Clave, 72-Melakarta Carnatic & Celtic modes).'
    ]
  },
  {
    version: '4.11.2',
    date: '2026-12-08',
    summary: 'Distinct Emerald & Gold iPad / PWA Conservatory Icon',
    notes: [
      'Replaced the generic PWA and iPad home-screen icons with a distinct emerald-green and gold Pedalgogue Conservatory crest.',
      'Updated apple-touch-icon (180×180), pwa-192x192, pwa-512x512, and maskable PWA icons.'
    ]
  },
  {
    version: '4.11.1',
    date: '2026-12-08',
    summary: 'Scrollbar-Free Mini Fretboard & Compact Pedal/Lever Strip',
    notes: [
      'Removed all scrollbars from the mini Floating Fretboard viewport so only the crisp neck is visible.',
      'Added a slim, interactive single-row pedal and knee-lever indicator strip at the bottom of the floating window that lights up live during playback and lets you toggle pulls directly.'
    ]
  },
  {
    version: '4.11.0',
    date: '2026-12-08',
    summary: '50%-Zoom Mini Floating Fretboard, Exclusive Mode & iPad Polish',
    notes: [
      'Made the Floating Fretboard mutually exclusive with the embedded lesson dock — opening Float Neck hides the inline dock, and re-docking restores it.',
      'Stripped extra chrome from the Floating Fretboard and defaulted it to a space-efficient 50% zoom mini reference (with smooth zoom-in/out from 35% to 110%).',
      'Tuned iPad touch targets, drag/resize handles, and tablet header spacing for crisp portrait and landscape use.'
    ]
  },
  {
    version: '4.10.0',
    date: '2026-12-08',
    summary: 'Zero-Bounce Playback & Draggable Floating Fretboard Window',
    notes: [
      'Locked status lines, sounding-grip readouts, and fret counters to fixed heights and tabular numerals so the fretboard never bounces during playback.',
      'Added a draggable, resizable Floating Fretboard Window ("Float Neck" in the top bar or "Float Window" on the dock) with live playback mirroring, quick S/M/L presets, minimize-to-pill, and toggleable pedals/levers.',
      'Saved floating window position and size locally so it stays where you place it across classroom sessions.'
    ]
  },
  {
    version: '4.9.0',
    date: '2026-12-08',
    summary: 'Live Playback Mirroring on the Embedded Fretboard',
    notes: [
      'Clicking Play on any lesson example, musical figure, progression, or sandbox now displays the playing notes and chords live on the embedded pedal steel fretboard.',
      'Multi-chord and arpeggiated figures step the bar fret, pedals/levers, and highlighted strings in real time as the audio plays.',
      'Added a live "Now Playing" badge on the instrument dock while keeping Book-Closed Ear Lab drills spoiler-free.'
    ]
  },
  {
    version: '4.8.1',
    date: '2026-12-08',
    summary: 'Fix Snap to Lesson Chord on Live Pedal Steel Dock',
    notes: [
      'Fixed "Snap to Lesson Chord" so it never silently fails on complex voicings or alternate necks, falling back cleanly to the Pedalgogue grip solver.',
      'Clicking "Snap to Lesson Chord" now cycles through all playable neck pockets (e.g., Open vs. A+B pedals), updates the bar/pedals/strings immediately, and shows the active pocket badge.',
      'Auto-synced the fretboard when switching lessons, keys, or necks, and expanded the visible fret range if a snapped voicing lands above fret 15.'
    ]
  },
  {
    version: '4.8.0',
    date: '2026-12-08',
    summary: 'Full Conservatory Pedal-Steel & Multi-Modal Compliance (Tiers 1–4)',
    notes: [
      'Upgraded Tier 1, Tier 2, Tier 3A (Post-Tonal/Serial/Messiaen), Tier 3B (Schenker/Adler/C-Clef), and Tier 4 (Tonnetz/Spectral/Global) labs with real staff + 10-string pedal steel tab figures.',
      'Wired Send to Pedalgogue menus, right-click/long-press context menus, and Live Steel Dock projection into Form & Reduction, Book-Closed Ear Lab, Listening From Afar, M.M. Capstone Thesis, SATB Studio, and Curriculum views.',
      'Shared the active pedal steel copedent (E9, C6, Universal) across the studio bus so every engraved figure automatically matches your selected neck.'
    ]
  },
  {
    version: '4.7.0',
    date: '2026-12-08',
    summary: 'Pedalgogue × Conservatory Synthesis & Tiers 0–2 Completion',
    notes: [
      'United the Conservatory classroom with all 8 Original Pedalgogue workstations in both Fullscreen and Split Studio Drawer modes.',
      'Replaced all classroom fretboard diagrams with the authentic Pedalgogue fretboard and pedal/knee-lever bay.',
      'Added real staff notation and 10-string pedal steel tab figures across lessons and sandboxes with key transposition.',
      'Added Send to Pedalgogue menus and right-click / long-press context menus on musical figures, chords, and scales.',
      'Completed interactive sandboxes across Tiers 0, 1, and 2 (overtone oscilloscope, metric modulation, Species 1–4, C6 essay, Schoenberg regions, Dobbins horn soli, and 16-bar Drop-In Blackout).'
    ]
  },
  {
    version: '4.6.0',
    date: '2026-12-07',
    summary: 'Hyperlinked Master of Music Curriculum & Classroom Architecture',
    notes: [
      'Added guided reading links and structured 4-stage lesson flow across all 5 curriculum tiers.',
      'Introduced the Live Pedal Steel Dock, Book-Closed Ear Lab, and Mastery Ledger tracking.'
    ]
  }
];
