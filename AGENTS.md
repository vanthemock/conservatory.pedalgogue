---
description: Mandatory workspace architecture & pedagogy rules for Pedalgogue Conservatory (Pedal-Steel-First Multi-Modal Integration)
---

# Pedalgogue Conservatory — Mandatory Engineering & Pedagogy Mandate

The overarching goal of this application is **graduate-level music theory mastery**, anchored to the student's primary instrument: **the pedal steel guitar** (E9, C6, Universal, and custom copedents).

**In ALL future additions, expansions, refactors, and modifications (ANY change to lessons, tiers, sandboxes, demos, exercises, drills, or UI), you MUST actively tie every theory concept and practice workflow back to the pedal steel guitar by leveraging the existing, multi-modal Original Pedalgogue toolset.**

Never build isolated, static, prose-only, or instrument-agnostic widgets when an existing Pedalgogue workstation, engraver, or fretboard component can power the concept directly.

---

## 1. Authentic Instrument & Engraving Rule (No Counterfeit Widgets)

- **Fretboard Diagrams**: NEVER create custom HTML tables, CSS grids, or bespoke wireframe SVGs to represent a pedal steel neck. ALWAYS use `AuthenticSteelFretboard` (`src/classroom/components/AuthenticSteelFretboard.tsx`), which wraps the authentic OG `Fretboard` (`src/components/Fretboard.tsx`) and `PedalKneeLeverBay` (`src/components/PedalKneeLeverBay.tsx`), wired to the active `PedalSteelGuitar` copedent and mechanical state.
- **Staff & 10-String Tab Notation**: Every musical example, derivation, cadence, suspension, counterpoint phrase, progression, scale, or exercise MUST render real engraved notation + pedal steel tab using:
  - `ConservatoryMusicalFigure` (`src/classroom/components/ConservatoryMusicalFigure.tsx`) — preferred all-in-one figure with staff, 10-string tab, key transposition, live dock projection, `ConceptSendMenu`, and right-click context support.
  - `StandardStaffEngraver` (`src/components/StandardStaffEngraver.tsx`), `StudioLedgerTabEngraver` (`src/components/StudioLedgerTabEngraver.tsx`), and `SatbGrandStaffEngraver` (`src/components/SatbGrandStaffEngraver.tsx`) for specialized embedded editors/displays.
- **Real Copedent & Enharmonic Math**: Always compute grips, frets, strings, pedals, and knee levers from real `PedalSteelGuitar` instances (`src/utils/musicTheory.ts`, `DEFAULT_E9_COPEDENT` / `DEFAULT_C6_COPEDENT` in `src/constants/copedents.ts`). Always transpose dynamically to `activeKey` and spell pitches enharmonically via `spellMidiInKey` (`src/theory/spelledPitch.ts`) — never hardcode C-major note names or fake fret numbers.

---

## 2. Mandatory Horizontal Integration with All 8 Original Pedalgogue Tools

Every concept, example, exercise, demo, or sandbox output MUST be horizontally transferrable into the relevant Original Pedalgogue workstation(s) via the shared concept bus (`src/classroom/conservatoryConceptBus.ts` + `src/types/studioBridge.ts`):

| Pedalgogue Target (`mode`) | Use When Implementing… |
| :--- | :--- |
| `chord` (**Chord Atlas**) | Chords, voicings, inversions, upper structures, Barry Harris 6th-diminished/diminished drops, chromatic/altered sonorities, polychords, set-class voicings |
| `scale` (**Scale Maps**) | Scales, modes, symmetrical/Slonimsky patterns, synthetic/bebop/octatonic/hexatonic/post-tonal pitch-class collections mapped across the neck |
| `grip` (**Grip Lab / Chord Identifier**) | Specific fret/string/pedal/lever grips, ergonomic E9/C6 realizations, same-fret voice-leading pivots, bar slants, interval-role identification |
| `progression` (**Voice Leading / Progression Studio**) | Progressions, cadences, turnarounds, tritone subs, modulations, Schoenberg regions, partimento realizations, horn-soli chord chains |
| `chart` (**Nashville Charts / Chart Writer**) | Musical form studies (Period, Sentence, Blues, Rhythm Changes, AABA), harmonic reductions, song-form skeletons, gig-ready NNS/Roman charts |
| `tab` (**Tab & Staff Studio**) | Melodies, species/invertible counterpoint, suspensions, fugue expositions, linear exercises, polyphonic pedal steel transcriptions |
| `drills` (**Picking & Pedal Drills**) | Right-hand picking/blocking patterns, pedal/lever mechanical coordination, rhythmic/metric modulation drills, polyrhythm studies |
| `trainer` (**Ear & Neck Trainer**) | Neck-anchored ear and fretboard recall drills *(keep Conservatory's Book-Closed Ear Lab `EarLabView.tsx` separate in navigation, while still allowing transfers into `trainer`)* |

### Required Transfer Mechanisms on Every Interactive Concept
1. **Explicit Transfer Menu**: Include `<ConceptSendMenu />` (`src/classroom/components/ConceptSendMenu.tsx`) offering both **Split Studio Drawer** (side-by-side with the lesson) and **Fullscreen Workstation** launches.
2. **Right-Click / Long-Press Context Menu**: Attach `...conceptToContextAttrs(payload)` (`src/classroom/conservatoryConceptBus.ts`) to every musical figure, chord chip, progression slot, scale pill, and sandbox card so `<ConservatoryContextMenu />` (`src/classroom/components/ConservatoryContextMenu.tsx`) works globally on desktop and touch.
3. **Live Dock Projection**: Wherever a concept has playable pitches or chords, wire one-click audio playback (`soundEngine`) and projection onto the live authentic steel fretboard (`LivePedalSteelDock` / `useConservatoryStudioBus().projectToDock`).
4. **Canonical Normalization**: Route chord qualities through `normalizeQualityForChordAtlas`, scale names through `normalizeScaleForScaleMaps`, MIDI clusters through `buildGripCandidateFromMidis`, and chord sequences through `buildTabStepsFromMidiChords` / `midisToSatbVoices` so transferred payloads always hydrate cleanly in Original Pedalgogue with zero broken states.

---

## 3. Pre-Completion Verification Checklist (Required for Every Change)

Before completing any feature, tier expansion (including Tiers 3 & 4), lesson upgrade, or refactor:

1. **Steel-First Audit**: Confirm every new example, demo, and exercise ties back to the pedal steel guitar using authentic OG Pedalgogue tools (no text-only theory bullet lists or counterfeit fretboard diagrams).
2. **Multi-Modal Transfer Audit**: Confirm `<ConceptSendMenu />`, `conceptToContextAttrs(...)`, and `bridgeApiRef.current.openConcept(...)` work for all relevant destinations in both Split Drawer and Fullscreen modes.
3. **Key & Copedent Audit**: Confirm transposition works across all 12 keys with strict enharmonic spelling and real `PedalSteelGuitar` copedent math (E9 & C6 where applicable).
4. **Build & Test Gate**: Run the full verification pipeline (cleaning macOS AppleDouble `._*` files on external volumes first):
   ```bash
   find src -name "._*" -delete && npm run lint && npm test && npm run build
   ```
   All typechecks (`tsc --noEmit`), unit tests (`tsx --test`), and production bundle (`vite build`) must pass with 0 errors.

---

## 4. Semantic Versioning & Patch Notes Mandate

For **every** change shipped to the application, you MUST:
1. **Bump the Semantic Version** (`MAJOR.MINOR.PATCH`) in both `package.json` (`"version"`) and `src/constants/changelog.ts` (`APP_VERSION`):
   - **PATCH** (`x.y.Z`): Bug fixes, visual tweaks, test fixes, or small polish.
   - **MINOR** (`x.Y.0`): New features, new sandboxes, tier expansions, or new Pedalgogue integrations.
   - **MAJOR** (`X.0.0`): Breaking architecture/data-model changes or major milestone releases.
2. **Add Succinct, Plain-English Patch Notes** to `PATCH_NOTES` at the top of `src/constants/changelog.ts` (short title + 2–5 plain-English bullet points explaining what changed for the user). These power the subtle version pill (`VersionPatchNotesPill`) in the bottom of the app shell.

