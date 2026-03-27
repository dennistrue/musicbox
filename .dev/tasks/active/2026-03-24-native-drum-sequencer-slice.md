# Task: Add first native drum sequencer slice

## TL;DR
Add the first fake-data native drum editor, wire it to drum sections in the arrangement shell, and make it reviewable through export artifacts plus a simulator fixture.

## Task Definition
Implement the approved first-pass drum sequencer slice for the native restart.

Scope:
- add a dedicated fake-data drum editor view with a compact tool row and three visible drum rows
- let drum sections in the arrangement shell open that editor and return via an in-editor action
- add export coverage and simulator-fixture support for the drum editor
- move the annotated review map onto the drum-editor slice
- update regression/view/state docs for the new editor surface

Non-goals:
- no real sequencing logic
- no playback or transport implementation
- no real lane FX behavior or kit loading behavior yet
- no persistence or DSP behavior

## Acceptance Criteria
- [x] A dedicated fake-data drum editor view exists and is reachable from the arrangement shell.
- [x] The editor keeps three visible rows, step labels, and compact top controls within the iPhone 14 landscape review baseline.
- [x] The review export set includes a drum editor image and the simulator can launch directly into it.
- [x] The annotated review surface and docs now point at the drum slice instead of the previous lane-control slice.

## Validation/Test Plan
- `L1`: build `MusicboxNative` for simulator `806D5C8C-E7B7-40CE-A160-FF75BC743198`
- `L1`: build `MusicboxNativeReviewExport` for macOS
- `L1`: run the built review exporter into `docs/native-review-exports/latest/`
- `L1`: install and launch `MusicboxNative` with `--arrangement-fixture=drum-sequencer`
- `L1`: capture one live simulator screenshot and inspect `14-drum-sequencer.png`

## Constraints
- Keep the slice fake-data only.
- Preserve the accepted arrangement shell direction.
- Keep the global right rail present inside the editor per the saved rebuild spec.

## Approval Gate
- [x] Plan presented
- [x] Explicit human approval received in a later turn

## Definition of Done
- [x] Drum editor view implemented
- [x] Arrangement entry/exit path wired
- [x] Export and simulator fixture added
- [x] Annotated review page and docs updated
- [x] CURRENT updated

## Outcome Notes
- The native branch now has a first drum-editor home state with a compact `Arrangement` back action, kit affordance, loop title, and three visible sequencer rows.
- Drum sections in the arrangement shell now route into that editor, while the persistent right global rail remains visible as required by the rebuild spec.
- The runtime root can now boot directly into the editor with `--arrangement-fixture=drum-sequencer`, and the export set now includes [14-drum-sequencer.png](/Users/dennistrue/musicbox/docs/native-review-exports/latest/14-drum-sequencer.png).
- The latest follow-up adds an in-session `Add Piece` affordance that appends extra fake-data kit rows, and the visible sequencer rows now span much farther horizontally toward the right rail.
- The latest follow-up keeps the full 16-step row visible before the rail footprint, moves the kit-row list into a dedicated vertical scroll region, and caps the fake-data editor at 8 total rows.
- The latest follow-up also equalizes the left and right row gutters and converts the editor to a fixed 8-slot kit stack so the first 3 rows are occupied and the remaining 5 are visible empty placeholders from the start.
- The latest follow-up removes the redundant row params glyph, keeps row-header taps as the lane-controls entry point, and makes the drum grid locally editable with tap-toggle, drag-paint, and a simple playhead.
- The latest follow-up re-centers that playhead against the shared slot math, so the indicator now aligns with both the numbered step header and the row cells instead of reading as offset from the grid.
- The latest follow-up keeps the header playhead alignment, but shifts the row playhead to a per-step envelope so the current step is fully wrapped and clearly visible on every visible row.
- The latest follow-up turns the fixed eight-slot stack into a real management surface: empty slots now open a piece picker, occupied rows can be replaced or removed from the lane pane, and lane cards can be dragged to reorder the occupied stack.
- The latest follow-up simplifies the empty-slot copy back to a KIT-plus treatment, shortens the piece picker so it clears the bottom of the editor, and replaces the earlier non-working drag target path with a live reorder flow that accepts drops on both occupied and empty slots.
- The latest follow-up replaces that reorder flow with a local drag model so the editor can show insertion guides, auto-scroll toward lower empty slots during drag, and use a taller piece-picker pane again without bringing back the old bottom cut-off.
- The latest follow-up keeps ordinary vertical row-list scrolling usable by replacing the old zero-distance step drag with tap plus direction-filtered drag-paint, and it now preserves exact slot semantics when adding a new piece into an empty slot or dropping an occupied lane onto an empty target.
- The latest follow-up tightens lane-card gesture arbitration so row controls open on tap again, while reordering only starts after a short hold and ordinary drag continues to behave like scroll until that hold threshold is met.
- The latest follow-up extends that scroll-first rule across the occupied lane cards and loop area, and adds a visible armed ring on the lane icon so the reorder state is obvious once the short hold has activated it.
- The first `Build iOS Apps: SwiftUI UI Patterns` pass now extracts a dedicated `DrumEditorLayoutMetrics` value, centralizes transient lane/paint/reorder state into a single interaction struct, and moves the slot-stack rendering into a dedicated SwiftUI section view so further gesture fixes can stay localized instead of continuing to expand the root editor body.
- The validation-baseline follow-up now clears those unrelated blockers: the arrangement shell compiles again, the drum-editor metrics no longer depend on a nonisolated main-actor safe-area call, the simulator target no longer depends on the launch storyboard, and both `MusicboxNativeReviewExport` plus the `MusicboxNative` iPhone simulator target build cleanly again.
- The rebuilt `drum-piece-picker` fixture is installed and relaunched on the booted `MB2 Musicbox iPhone 14` simulator, so the first `SwiftUI UI Patterns` pass is back on a trustworthy runtime baseline for fresh interaction review rather than remaining blocked on environment issues.
- The first `Build iOS Apps: SwiftUI View Refactor` pass now follows through on that structural cleanup by extracting dedicated subviews for the drum toolbar and lane-controls header chrome, while the arrangement shell control rail has also been split into explicit rail/background view types instead of staying as large computed-view helpers.
- That refactor pass is build-validated for both `MusicboxNativeReviewExport` and the simulator `MusicboxNative` target; runtime interaction testing is intentionally deferred until the remaining one-skill-at-a-time plugin passes are complete.
- The latest interaction-fix pass now gives the kits, piece-picker, and lane-controls panes outside-tap dismissal, prevents the short-hold reorder arm from sticking when the user releases without dragging, and adds direct iOS preview states for the default, kits, piece-picker, and lane-controls drum-editor surfaces.
- Local simulator validation is currently gated by the workstation environment rather than the repo: Xcode exposes the `iOS 26.4` simulator SDK here, but only `iOS 26.3` simulator runtimes are installed, so a fresh matching runtime is needed before the simulator build loop can be rechecked on this machine.
