export interface PatchNoteEntry {
  version: string;
  date: string;
  summary: string;
  notes: string[];
}

export const APP_VERSION = '4.7.0';

export const PATCH_NOTES: PatchNoteEntry[] = [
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
