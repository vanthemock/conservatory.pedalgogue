# UI/UX Improvement & Progressive Disclosure Plan

## Core Objective
Address tester feedback that Pedalgogue is *"very comprehensive but a bit intimidating at first glance"* while **retaining 100% of existing features, engines, copedents, and workflows**.

---

## 1. Information Architecture: 3 Intuitive Workflow Pillars
Instead of presenting 8 flat, undifferentiated tabs in the header, group all 8 modes into **3 logical musical pillars** so new users immediately understand the studio progression while power users retain 1-click access to every mode:
1. **Explore Neck**: `Chords` · `Scales` · `Grip Lab`
2. **Arrange & Score**: `Progression Lab` · `Chart Writer` · `Tab Writer`
3. **Practice & Ear**: `Picking Drills` · `Trainer`

---

## 2. Progressive Disclosure: "Focused" vs. "Full Studio" Density Modes
- **Focused Mode (Default for Approachability)**:
  - Keeps the interactive **Fretboard** and **Primary Voicings / Active Workspace** immediately visible above the fold.
  - Defaults the **3-Bay Hardware Console** to a clean **2-Bay Split (Harmony + Pedals)** in `Chords`/`Scales` (moving Bay 3's tuning/temperament readout into a collapsible drawer) and a **1-Line Compact Ribbon** in `Grip Lab`, `Progression Lab`, `Chart Writer`, `Tab Writer`, and `Picking Drills`.
  - Collapses secondary power-user matrices by default (such as the 3-row *Song Key Chord Family & Secondary Dominants* matrix in Chords View and the 6-tab *Studio Keypad* in Chart Writer) behind clear, 1-click expandable module headers.
- **Full Studio Mode (1-Click Power User Toggle)**:
  - Expands all 3 hardware console bays and secondary studio inspectors simultaneously.

---

## 3. Interactive Quick-Start & Command Bar (`Ctrl+K`)
- **4 Goal-Driven Quick-Start Cards**: Replace the dense 8-box wall of text with 4 actionable workflow cards (*"Find Chords & Pedal Grips"*, *"Explore Scales & 5-Fret Pockets"*, *"Write a Nashville Chart or Tab"*, *"Ear Training & Picking Drills"*) that configure the workspace in a single click.
- **Instant Studio Command & Jump Palette (`Ctrl+K` / `Quick Find`)**: Search any chord (e.g., `G7`, `Cmaj9`), scale (`D dorian`), fret position (`Fret 7`), copedent artist preset, or workstation mode from anywhere in the app.

---

## 4. Workspace Customizer & Ergonomic Console Modes
- **3-Mode Hardware Console Switcher**: Switch effortlessly between **Compact Ribbon (1-Line)**, **2-Bay Split (Harmony + Pedals)**, and **Full 3-Bay Rack** directly from the console header.
- **Workspace Layout Customizer Popover**: Toggle visibility of the Fretboard, Hardware Console, Cross-Mode Pipeline Bar, Pedal Dock, and Quick-Start Bar, or reset module ordering at any time.

---

## 5. Horizontal Integrations: Cross-Mode Workflow Pipeline Bar
- **Contextual Workflow Pipeline Bar**: At the top of every workspace, display the active selection context alongside 1-click horizontal handoff buttons (*Inspect in Grip Lab*, *Send to Progression Lab*, *Stamp to Chart Writer*, *Append to Tab Writer*) with live item badges so musical ideas flow seamlessly across modes.
