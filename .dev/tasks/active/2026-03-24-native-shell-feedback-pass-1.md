# Task: Apply first native shell feedback round

## TL;DR
Translate the first structured shell feedback round into a focused native pass: improve review context, tighten vertical spacing, fix left-band scrolling behavior, rebalance the control cluster, and expand the review/export set to show the states the feedback discussion now depends on.

## Task Definition
Implement the first approved shell feedback pass for the native arrangement review slice.

Scope:
- make the review tooling show the next review states clearly without clutter or fake device framing
- reduce vertical spacing between lane rows and grid rows without redesigning the shell
- let vertical dragging that starts on the pinned left band move the arrangement too
- center the control cluster vertically and even out its outer inset treatment
- quiet the utility button stroke treatment
- strengthen the master pane with sliders and a more labeled EQ treatment
- add review/export coverage for assigned lanes, instrument picker, selected section, and the control pane gallery
- add per-section feedback notes to the annotated review map and then refocus it on assigned-lane, picker, and selected-section inspection
- correct the control-cluster inner padding so button-to-rail margin reads evenly on all sides
- keep only the current feedback round in the annotated review map rather than carrying stale notes forward
- slightly reduce the now-even rail inset and pivot the next review slice to movement states
- keep runtime content inside the iPhone 14 landscape safe area, align row/cell corner radii, remove the bright top-band separator line, and lock panes to rail height with internal scrolling
- replace the boxed runtime shell treatment with a full-screen edge model that uses safe interior positioning plus left/right runoff instead of visible side clipping

Non-goals:
- no transport, persistence, or audio work
- no major shell redesign
- no new lane or instrument behavior beyond removing unclear assigned-lane highlight affordance
- no tethered-phone-only polish pass

## Acceptance Criteria
- [x] The review surface now includes the requested assigned-lane, picker, selected-section, and pane states without relying on fake phone framing.
- [x] Vertical drag starting on the pinned left band now feeds the arrangement scroll state instead of feeling inert.
- [x] Lane-card and row spacing are tighter without breaking the accepted shell direction.
- [x] The control cluster sits centered on the screen with more even outer spacing and quieter utility button chrome.
- [x] The master pane now shows a stronger control treatment with sliders and labeled EQ structure.

## Validation/Test Plan
- `L1`: build `MusicboxNativeReviewExport` from the checked-in Xcode project
- `L1`: run the built review exporter directly into `docs/native-review-exports/latest/`
- `L1`: build `MusicboxNative` for the specific iPhone 14 simulator UDID
- `L1`: inspect the exported PNGs for default, picker, assigned-lanes, selected-section, and pane states

## Constraints
- Keep the slice small and reversible.
- Preserve the accepted arrangement-shell direction.
- Keep the export-first review workflow intact even when the helper script is blocked by missing `xcodegen`.

## Approval Gate
- [x] Plan presented
- [x] Explicit human approval received in a later turn

## Definition of Done
- [x] Shell spacing/control updates implemented
- [x] Left-band drag behavior updated in source
- [x] Review map and export states expanded
- [x] CURRENT and review docs updated

## Outcome Notes
- The shell now centers the control cluster vertically, softens the top-band treatment, tightens vertical row spacing, and drops the unnecessary assigned-lane selection highlight.
- The pinned left band now participates in vertical drag scrolling through the shared arrangement scroll state.
- The export set now includes a dedicated selected-section state at [12-selected-section.png](/Users/dennistrue/musicbox/docs/native-review-exports/latest/12-selected-section.png).
- The hotspot review map now keeps to simulator/export imagery, shows previous feedback under each section title, and surfaces an assignment-and-selection gallery built from the clean export images.
- The control-cluster follow-up fixed the inner rail padding so the utility buttons no longer crowd the top and bottom edge relative to the side inset.
- The review map now replaces the old feedback notes each round, and the current round focuses only on the rail-padding issue plus the assigned-instrument and picker review states.
- The latest pass trims the rail inset slightly and repoints the annotated review map at the movement-heavy arrangement states so the next feedback round can judge the shell under use.
- The simulator-feedback pass keeps runtime content clear of the iPhone 14 sensor housing, removes the stray bright separator line, aligns row and section radii, and makes the global panes match rail height with internal scrolling when needed.
- The runtime edge-treatment follow-up removes the rigid inset-shell feel by letting the shell visuals bleed back toward the device edges while keeping interactive content inside the safe interior frame.
- The latest orientation pass adds stronger side-specific clearance for the pinned left lane content and the floating rail so landscape-left and landscape-right no longer let the sensor-housing side clip those interactive edges.
- The latest rail-offset tweak sharply reduces the extra trailing buffer again, leaving only a small mirrored visual gap around the control cluster instead of pulling it deep into the shell.
- The latest balance tweak cuts the left instrument-side gutter back down and scales the rail system up so the control cluster feels larger and more deliberate without retreating from the screen edge.
- The latest runtime-fill tweak reduces the left instrument-side gutter again and makes the visible lane cards and section rows occupy much more of the landscape height so the shell no longer leaves a broad unused band at the bottom.
- The latest orientation-and-proportion tweak keeps the lane band tighter when the unsafe edge is on the trailing side and restores a bit more horizontal stretch to the loop sections so they do not read as squeezed after the bottom-fill pass.
- The latest follow-up pulls the trailing-unsafe lane side in tighter again and widens the loop sections further so the grid reads more horizontal without undoing the current full-screen shell balance.
- The latest stronger geometry follow-up makes that lane-side pull-in and loop-width gain visibly obvious in Simulator after the prior tweak changed the numbers but still read as unchanged.
- The latest explicit-override follow-up confirms the real issue was the prior left-side inset bottoming out at zero; the runtime now uses a stronger trailing-unsafe override so the lane side and loop width both change visibly in Simulator.
- The next accepted slice now adds a first compact lane-control pane for assigned instruments, with fake-data level, balance, EQ, and FX treatment that opens from the lane side and is reviewable in export plus simulator runtime.
- The follow-up repo-wide `Build iOS Apps: SwiftUI UI Patterns` pass now carries the arrangement shell through the same structural cleanup as the drum editor: the shell background, pinned bands, lane cards, and overlay host are now split into explicit subviews, and the arrangement canvas routes picker/lane-pane behavior through narrow helper methods instead of keeping those flows inline.
- That arrangement-side UI-patterns pass is build-validated for both `MusicboxNativeReviewExport` and the simulator `MusicboxNative` target; live simulator testing remains intentionally deferred until the one-skill-at-a-time plugin sweep is complete.
