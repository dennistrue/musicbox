# Task: Start fresh native iOS rebuild with arrangement skeleton

## TL;DR
Create a clean native iOS app subtree in this repository and implement only the first accepted slice: a fake-data arrangement skeleton with an Apple-like control language, preview-first workflow, and no audio or persistence yet.

## Task Definition
Implement the first slice of the native restart.

Scope:
- save the epic plan in repo docs
- create a fresh native iOS app subtree under `native/ios/`
- use `SwiftUI` and preview-first iteration
- build a landscape-first arrangement shell with:
  - arrangement stage
  - bar headers
  - drums row
  - notes row
  - placeholder rows
  - Apple-like right-side control cluster
- keep all state fake/local for now
- add preview states for default, selected, and expanded controls at the `iPhone 14` landscape baseline

Non-goals:
- no audio
- no persistence
- no linked-loop semantics
- no instrument editor yet
- no transport logic yet
- no deep regression harness yet

## Acceptance Criteria
- [x] A separate native iOS app subtree exists and builds independently of the web app.
- [x] The native app opens directly into an arrangement skeleton screen.
- [x] The arrangement skeleton shows the correct overall workstation proportions in phone-landscape sizing.
- [x] The right-side global control cluster has a cleaner Apple-like direction instead of reusing the old PWA shell styling.
- [x] At least four preview states exist: default, selected, controls expanded, and low-height.
- [x] The slice is fake-data only and small enough for quick visual iteration.

## Validation/Test Plan
- `L1`: generate the Xcode project and compile the native app target
- `L1`: review the preview states for the arrangement shell

## Constraints
- Keep the native work isolated from the existing web runtime.
- Keep the first slice small and reversible.
- Prefer previews over simulator-driven iteration.
- Treat [docs/native-rebuild-behavior-spec.md](/Users/dennistrue/musicbox/docs/native-rebuild-behavior-spec.md) as the behavior baseline, but allow a new visual language.

## Approval Gate
- [x] Plan presented
- [x] Explicit human approval received in a later turn

## Definition of Done
- [x] Native skeleton implemented
- [x] Build validation run
- [x] `CURRENT` updated

## Outcome Notes
- Epic plan saved in [docs/native-epic-plan.md](/Users/dennistrue/musicbox/docs/native-epic-plan.md).
- Behavior baseline saved in [docs/native-rebuild-behavior-spec.md](/Users/dennistrue/musicbox/docs/native-rebuild-behavior-spec.md).
- Native app subtree created in [native/ios/](/Users/dennistrue/musicbox/native/ios/).
- Arrangement shell previews now cover default, selected, and expanded-pane states for quick visual review at the `iPhone 14` landscape baseline without depending on the simulator.
- Dedicated gallery review file added at [ArrangementReviewGallery.swift](/Users/dennistrue/musicbox/native/ios/Sources/Features/Arrangement/ArrangementReviewGallery.swift).
- No-Xcode export flow added at [scripts/export-native-review.sh](/Users/dennistrue/musicbox/scripts/export-native-review.sh) with output in [docs/native-review-exports/latest/](/Users/dennistrue/musicbox/docs/native-review-exports/latest/).
- Arrangement selection is now lane-specific and exposes a simplified floating selected-loop delete action for drum selections.
- Arrangement rows are now visually denser, with richer lane headers and more built-out drum, note, and placeholder bar cells for review.
- Redundant lane and cell copy has been stripped back, bar numbers are aligned to the visible bar cells, and the global control spine now renders as a fixed right-edge column in exported review images.
- Lane cells now occupy more of each row height, center-dot loop markers are gone, lane mode chips are removed, and the lane meta cards have enough left padding to avoid icon clipping.
- Lane-meta cards are now slimmer, bar labels are centered again, and the drums row now distinguishes `empty`, `unique`, `master`, and `copy` through shape and accent treatment rather than text badges.
- Lane icons now have more balanced horizontal breathing room, the master left spine is removed, and the small top-left section accents are gone so the arrangement rows read cleaner.
- The export catalog now includes explicit mocked arrangement-scroll states for later bars and lower lanes, so horizontal and vertical arrangement viewport behavior can be reviewed without real gestures yet.
- The outer arrangement shell has been removed so the inner surface is now the single arranger window, with cleaner spacing between that window and the right-side control spine.
- The arranger window is now capped and spaced so it has visible air both to the left screen edge and to the right control spine, instead of pressing against either side.
- The arrangement viewport metrics were tightened so the visible 8-bar content fits fully inside the arranger window and no longer bleeds under the control spine.
- The arranger/control spacing has now been brought back to a tighter visual relationship, while preserving panel separation and adding explicit cues that the arrangement continues horizontally beyond bar `8` and vertically beyond the visible lane stack.
- The arrangement shell has now pivoted to a full-bleed arranger with FaceTime-like overlaid controls, `8` total lane slots with `4` visible at once, empty-by-default lane assignment affordances, a mocked lane-picker dialog, and a default `16`-bar timeline that visibly signals extension up to `32`.
- The arrangement review states now model fluid swipe-style scrolling through continuous horizontal and vertical offsets, with no page indicators, stronger overlay-pane contrast, and a tall plus bar inside the arranger to signal extension beyond `16` bars.
- The scroll/content boundary treatment now uses pinned top and left chrome bands with soft edge fades instead of sharp clipping, and the lane picker dismisses by outside tap rather than an explicit close button.
- Empty lane icons now use only the plus affordance instead of redundant slot labels, the lane picker no longer shows a redundant title, and the overlay panes keep labels/chips on one line in the compact layout.
- The extension affordance is now treated as a far-right scroll-surface column, after the last bar with normal spacing, rather than a default-state header hint.
- The review export set now includes all global-control pane variants (`MSTR`, `Tempo`, `CPU`, `Save`) plus a fully extended `32`-bar state with no plus affordance remaining.
- The shell geometry is now tightened so lane cards have visible separation from the scroll field, the global-control stack aligns lower against the top bar band, and the far-right extension / `32`-bar review states sit outside the control stack instead of disappearing under it.
- The left-side gutter is now shared between the top bar band and the scroll field, so bar numbers, lane cards, and the first arranger column line up consistently instead of drifting apart.
- Stable phone-review serving is available through [scripts/serve-native-review.sh](/Users/dennistrue/musicbox/scripts/serve-native-review.sh).
- A dedicated transition brief is now saved at [native-thread-handoff.md](/Users/dennistrue/musicbox/docs/native-thread-handoff.md), including the accepted native-shell baseline, review/export workflow, repo process rules, and preserved audio-planning subagent continuity for seamless handoff to a new thread.
