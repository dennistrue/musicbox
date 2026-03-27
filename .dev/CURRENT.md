# CURRENT

## Branch
`codex/native-fresh-start`

## Current Focus
This branch is a fresh native iOS restart for Musicbox. The work is intentionally isolated from the existing PWA runtime and lives under [native/ios/](/Users/dennistrue/musicbox/native/ios/). The immediate goal is not a full native port; it is the first approved slice from [docs/native-epic-plan.md](/Users/dennistrue/musicbox/docs/native-epic-plan.md): an export-first arrangement skeleton with fake data, a fixed `iPhone 14` landscape baseline (`844x390`), and a cleaner Apple-like control language that can be iterated in small accepted steps.

The saved behavior baseline for the rebuild is [docs/native-rebuild-behavior-spec.md](/Users/dennistrue/musicbox/docs/native-rebuild-behavior-spec.md). That document remains the source of truth for product semantics, transport separation, linked-loop rules, persistence expectations, DSP intent, and test coverage. Its old PWA-flavored visual language is not binding on this branch.

The current implemented slice now includes:
- a standalone native iOS subtree and generated Xcode project in [native/ios/](/Users/dennistrue/musicbox/native/ios/)
- a SwiftUI `ArrangementShellScreen` that opens directly into an arrangement-first fake-data shell
- a fixed iPhone-14 arrangement viewport showing `8` of `16` default bars at a time
- a full-bleed arranger surface with compact FaceTime-like overlay controls instead of a detached side rail
- `8` total arrangement lane slots with `4` visible at a time
- empty-by-default lane rows with lane-icon assignment affordances and an in-session picker that now updates local lane state
- live local horizontal and vertical arrangement dragging inside the accepted shell geometry
- a visible `+` extension affordance indicating that the arrangement can grow beyond `16` bars up to `32`
- tap-to-extend arrangement growth from `16` to `24` to `32` bars through the existing far-right plus bar
- an adaptive shell-metric pass that now compresses the accepted iPhone-14 baseline for narrower real-device landscape widths instead of rendering the shell at one rigid size
- a reduced-effects real-device path that now lightens the blur/material load during live phone use while keeping the export baseline look intact
- a native iOS scroll-backed arrangement viewport that now replaces the earlier custom `DragGesture` shell path on phone while keeping the fixed export baseline for review
- a graphics-polish pass that now gives the shell denser blue-slate atmosphere, stronger pinned-chrome separation, cleaner lane/cell surfaces, and a more intentional graphite rail on hardware
- a device-shell alignment pass that now keeps the live iPhone runtime edge-to-edge, hides the visible landscape status bar, and stops safe-area-driven shell padding plus top-trailing scene alignment from boxing or right-shoving the accepted export baseline on phone
- pinned top and left arranger chrome that now soften the handoff into scrolling content with edge fades instead of hard clipping
- empty lane icons that show only a plus affordance, plus a titleless lane picker that dismisses by outside tap
- a local lane-assignment pass that now updates lane icon/tint styling immediately without adding persistence
- widened, darker overlay menus that keep compact labels and chips on one line
- a preview/export catalog for default, lane-picker, expanded-pane, scrolled-right, scrolled-down, and extended-bars states at the fixed `iPhone 14` landscape baseline
- an expanded review/export catalog that now also includes all four global-control pane states and a fully extended `32`-bar state for shell review
- the latest shell pass now pushes the far-right extension and `32`-bar review states fully outside the control stack, separates the lane cards from the scroll field, and aligns/slims the overlaid controls against the top bar band
- the left-side shell geometry now uses a shared gutter so the bar numbers, lane cards, and first arranger column align to the same inset model
- a dedicated review surface in [ArrangementReviewGallery.swift](/Users/dennistrue/musicbox/native/ios/Sources/Features/Arrangement/ArrangementReviewGallery.swift) for fast visual iteration in Xcode canvas
- a no-Xcode review export flow at [scripts/export-native-review.sh](/Users/dennistrue/musicbox/scripts/export-native-review.sh) that writes browser-friendly PNG and HTML artifacts to [docs/native-review-exports/latest/](/Users/dennistrue/musicbox/docs/native-review-exports/latest/)
- a fixed-port phone-review server at [scripts/serve-native-review.sh](/Users/dennistrue/musicbox/scripts/serve-native-review.sh) that keeps the Tailscale review URL stable
- a terminal device-run helper at [scripts/run-native-device.sh](/Users/dennistrue/musicbox/scripts/run-native-device.sh) that now regenerates the native project, builds for a tethered iPhone, installs, and launches the app without a manual Xcode `Run`
- a terminal simulator-run helper at [scripts/run-native-simulator.sh](/Users/dennistrue/musicbox/scripts/run-native-simulator.sh) that now boots the dedicated iPhone simulator, installs and launches the native app, forces Simulator landscape, normalizes the status bar, and captures both raw and rotated runtime screenshots for review
- the simulator helper now also prints a stage-by-stage timing breakdown, and current review-ready latency is about `8-9s` on a warm build versus about `20s` when a rebuild is needed
- a corrected native runtime baseline that now uses a proper launch storyboard plus a plain UIKit-root hosting controller, which moves the simulator out of compatibility mode and restores the real `844x390` iPhone 14 landscape viewport instead of the broken `480x320` letterboxed runtime
- a simulator-baseline alignment pass that now reuses the accepted review-shell metrics whenever the live runtime viewport is effectively the same `844x390` baseline, so the corrected simulator build matches the exported arrangement proportions instead of recalculating a wider left band and shifted control spacing
- a control-cluster hierarchy pass that now gives the runtime and export rail a more deliberate primary-action play button, clearer secondary-button states, a subtler divider, and denser pane materials without changing the accepted shell geometry
- a simulator-annotation pass that now writes nomenclature-labeled review images under [docs/native-review-exports/annotated/](/Users/dennistrue/musicbox/docs/native-review-exports/annotated/) so shell feedback can refer to named layout parts instead of ad hoc descriptions
- a hotspot-based native review map at [docs/native-review-exports/annotated/index.html](/Users/dennistrue/musicbox/docs/native-review-exports/annotated/index.html) backed by [review-data.js](/Users/dennistrue/musicbox/docs/native-review-exports/annotated/review-data.js), so shell feedback can use stable compact ids without cluttered arrow overlays
- the reusable hand-off prompt at [docs/native-thread-handoff-prompt.md](/Users/dennistrue/musicbox/docs/native-thread-handoff-prompt.md) now points future threads at that review map instead of the older arrowed annotation PNGs
- a first shell-feedback pass that now adds assigned-lane / picker / selected-section / pane-gallery review cards, centers the control cluster vertically with quieter utility button chrome, softens the top-band haze, tightens row spacing, removes the unclear assigned-lane selected state, and lets vertical dragging from the pinned left band feed the arrangement scroll path too
- the hotspot review map now stays grounded in simulator/export imagery only, carries the previous feedback notes directly under each section title, and surfaces an assignment-and-selection gallery first so the next review pass can focus on assigned instruments, the instrument picker, and highlighted loop sections
- a follow-up rail pass now evens the control-cluster button padding against the rail body so the top/bottom inset matches the side inset more closely without undoing the centered placement
- the annotated review map now replaces stale notes each round instead of accumulating them, and the latest pass keeps only the current control-cluster/picker feedback while making the assigned-instrument and picker states explicit in the index
- the latest rail adjustment now trims that even inset slightly, and the annotated review map now foregrounds the next movement-focused review slice: scrolled-right, scrolled-down, and full-32-bar arrangement states
- the latest simulator-feedback pass now keeps runtime shell content inside the iPhone 14 landscape safe area, halves the rail inset again, removes the bright fixed top-band separator line, aligns arrangement row and section corner radii, and keeps every global control pane locked to the rail height with internal scrolling when needed
- a follow-up runtime edge-treatment pass now restores full-screen occupancy by letting the shell visuals bleed back toward the iPhone edges, while keeping tappable content in a safe interior frame and using left/right runoff instead of a visibly clipped inset box
- an orientation-clearance follow-up now gives the pinned left lane content and the floating right control rail stronger per-side runtime clearance so the sensor-housing edge no longer clips either side when the iPhone 14 is rotated
- a rail-offset follow-up now pulls the control cluster back toward the device edge again, keeping only a minimal mirrored runtime gap instead of the heavier inward offset from the first orientation-clearance pass
- a follow-up shell-balance pass now trims the left instrument-side runtime gutter back down and enlarges the full control cluster so the rail reads more intentional without losing the current near-edge placement
- the latest runtime-fill pass now uses much more of the landscape height for the four visible rows and trims the instrument-side gutter again so the shell makes fuller use of the iPhone screen
- the latest orientation-and-proportion pass now keeps the lane side tighter when the sensor-housing edge sits on the right and restores a bit more horizontal stretch to the loop cells without backing out the stronger bottom-fill treatment
- the latest follow-up pulls the trailing-unsafe lane side in tighter again and widens the loop sections further so they read clearly more horizontal without moving the rail side back inward
- the latest stronger geometry pass now makes that trailing-unsafe lane pull-in visibly more aggressive and gives the loop cells a clearly wider aspect, after the previous values proved too subtle to register in Simulator
- an explicit runtime override now replaces the earlier bottomed-out safe-area math for the trailing-unsafe orientation, making the left lane side visibly narrower and the loop cells visibly wider in the simulator runtime
- the next native slice now adds a first per-instrument lane-control pane, so assigned lanes can open compact fake-data controls for level, balance, EQ, and FX directly from the arrangement shell
- the next native slice now adds a first fake-data drum sequencer editor, so drum sections can open a compact three-row step editor with persistent global rail chrome
- the latest drum-editor follow-up now lets the user add extra fake-data kit rows in-session and stretches the sequencer rows much farther toward the right rail
- the latest drum-editor follow-up now keeps all 16 steps clear of the rail, makes the row stack vertically scrollable, and caps the fake-data kit list at 8 rows
- the latest drum-editor follow-up now keeps the lane-side and rail-side row gaps symmetrical and shows a fixed 8-slot kit stack with the first 3 rows occupied and the remaining 5 slots empty
- the latest drum-editor follow-up now removes the redundant row params glyph, makes drum steps editable by tap and drag-paint, adds a simple playhead, and keeps row-header taps as the lane-controls entry point
- the latest drum-editor follow-up now re-centers the playhead over the shared step-slot geometry so the moving indicator lines up with both the numbered header positions and the active row steps
- the latest drum-editor follow-up now keeps the header playhead centered while turning the row playhead into a per-step envelope, so the active step reads clearly and consistently across every visible drum row
- the latest drum-editor follow-up now promotes the fixed 8-slot stack into a real lane-management surface, with empty-slot piece picking, replace/remove actions in the lane pane, and drag reordering on the lane cards
- the latest drum-editor follow-up now keeps empty slots on a simpler KIT-plus treatment, shortens the piece picker so it clears the bottom edge, and switches row reordering to a working occupied-slot drag/drop path for both empty and occupied targets
- the latest drum-editor follow-up now replaces that drag/drop path with a local reorder gesture, so the editor can show insertion guides, support empty-slot drops directly, auto-scroll toward lower targets, and let the piece picker grow taller again without returning to the old bottom clip
- the latest drum-editor follow-up now keeps ordinary row-list scrolling intact by moving step editing onto a tap plus direction-filtered drag, while exact-slot add-piece and occupied-to-empty reorder semantics keep rows in the specific slot the user targeted instead of collapsing them upward
- the latest drum-editor follow-up now narrows lane-card gesture arbitration so tap opens lane controls again, while reorder only arms after a short intentional hold and no longer captures ordinary list drag before that hold threshold
- the latest drum-editor follow-up now pushes that same scroll-first rule through the occupied lane cards and loop area, and shows a visible armed ring on the lane icon once the short-hold reorder threshold has been reached
- the first `Build iOS Apps: SwiftUI UI Patterns` pass now extracts drum-editor layout metrics, centralizes transient drum interaction state, and splits the slot-list rendering into a dedicated SwiftUI section so future gesture fixes do not keep spreading state across the root editor body
- the follow-up repo-wide `Build iOS Apps: SwiftUI UI Patterns` pass now applies the same cleanup pressure to the arrangement shell: the stage background, pinned top band, pinned left band, and arrangement overlay host are now dedicated view types, while lane-card tapping and instrument-choice flows are routed through narrower helpers instead of remaining inline in the main arrangement canvas
- the follow-up validation-baseline pass now clears the unrelated native blockers around that refactor: `ArrangementShellScreen.swift` has been decomposed enough to compile cleanly again, the drum editor no longer calls main-actor safe-area helpers from nonisolated metrics code, the app target no longer depends on the simulator-blocking launch storyboard, and both the macOS review exporter plus the iPhone simulator target now build cleanly again
- the drum `drum-piece-picker` fixture is back on a real simulator baseline after the UI-patterns pass, with the rebuilt app installed and relaunched on the booted `MB2 Musicbox iPhone 14` simulator for renewed interaction review
- the first repo-wide `Build iOS Apps: SwiftUI View Refactor` pass now extracts dedicated SwiftUI subviews for the arrangement control rail plus the drum editor toolbar and lane-pane header chrome, replacing large computed-view clusters with smaller explicit view types while keeping behavior unchanged
- the runtime root now accepts `--arrangement-fixture=<name>` for targeted simulator review, and `lane-controls` plus `drum-sequencer` are now the primary fixture-specific validation paths
- the latest drum-editor polish pass now makes the kits, piece-picker, and lane-controls panes dismiss by outside tap, auto-clears the short-hold reorder arm if the user releases without dragging, and adds direct iOS previews for the default, kits, piece-picker, and lane-controls states
- a built-in runtime probe mode in [MusicboxRuntimeRootView.swift](/Users/dennistrue/musicbox/native/ios/Sources/App/MusicboxRuntimeRootView.swift) so the app foundation can be validated without the arrangement shell when needed
- a corrected export path that now captures the actual arrangement lane content instead of only the stage chrome
- a dedicated transition brief at [native-thread-handoff.md](/Users/dennistrue/musicbox/docs/native-thread-handoff.md) for handing this work to a new thread without losing context
- a written native audio roadmap in [docs/native-audio-plan.md](/Users/dennistrue/musicbox/docs/native-audio-plan.md) that captures the first audio implementation direction before any engine work begins

The current visible native build is still intentionally narrow. There is no real transport, persistence, linked-loop logic, instrument editor, or audio path yet, but the arrangement shell now reflects the new product direction: a full-bleed arranger, overlaid global controls, assignable empty lanes, and a default `16`-bar song surface that can expand up to `32`. The latest passes removed the old paging indicators, shifted the arrangement exports to continuous horizontal and vertical offsets, strengthened overlay-menu contrast, moved the extension affordance into the scroll field, pinned the top and left chrome bands while content scrolls beneath them, switched the lane picker to outside-tap dismissal, made lane assignment real as local in-session shell state, added local arrangement scrolling plus tap-to-extend bar growth, scaled the shell down proportionally on narrower real phones instead of forcing the exact export baseline metrics, lightened the live-device effect stack, replaced the original custom drag path with a native iPhone scroll container, and then tightened the shell graphics with denser contrast, more defined pinned chrome, and more deliberate lane/rail materials.

## Active Problems
- The simulator-first landscape review loop is now available, the runtime baseline is corrected there, and the accepted shell metrics now match that baseline; the tethered phone still needs a fresh recheck against this corrected foundation before larger shell work resumes.
- This machine currently has the `iOS 26.4` simulator SDK installed but only `iOS 26.3` simulator runtimes available, so simulator validation may fail locally until the matching runtime is installed even though the repo scripts and target path remain in place.
- The current arrangement skeleton establishes proportion and design direction, but not yet the final typography or information density language for the global cluster panes.
- The native branch now carries lightweight local arranger scroll/extend behavior with a real iOS scroll container on phone, but not yet persistence, full gesture semantics, or transport behavior from the saved rebuild spec.
- The terminal-driven install/launch loop is now available for the tethered iPhone, but screenshot capture still depends on the separate WDA/Appium path rather than a single repo-local script.
- The simulator screenshot helper still emits a portrait-native PNG, so the rotated artifact remains the practical review image for landscape shell inspection.
- The first native drum editor home now exists and can grow with extra fake-data rows, and it now has fake-data kit and lane-control panes, but real kit loading, audible playback semantics, and transport-backed drum behavior are still unimplemented.
- The `SwiftUI UI Patterns` skill has now covered both the drum editor and the arrangement shell structurally, but it still needs a fresh live interaction review to confirm the scroll-first gesture model and arrangement-shell flows still feel right after the broader refactor.
- The first `SwiftUI View Refactor` pass is build-validated across the main native targets, but the broader skill sweep is still in progress, so simulator testing is intentionally deferred until the remaining approved skill passes are complete.
- Appium/WDA can currently attach to the installed native app, but automated screenshot capture still hits Apple’s UI-testing authorization wall on this phone, so final visual confirmation may still require a direct human glance.
- The existing web/PWA code remains the practical reference surface for behavior, assets, and regression intent.

## Constraints
- Keep the native work isolated from `src/` and the existing browser runtime.
- Work in small accepted slices with explicit visual approval before larger behavior or audio work.
- Prefer exported review artifacts and `SwiftUI` previews for static shell work, then use the simulator for runtime layout/orientation checks before falling through to the tethered phone.
- Keep early slices fake-data only until the shell direction is approved.
- Preserve the saved behavior contract in [docs/native-rebuild-behavior-spec.md](/Users/dennistrue/musicbox/docs/native-rebuild-behavior-spec.md) unless a later decision explicitly changes it.

## Open Questions
- What exact Apple-like visual system should anchor the right-side control cluster once the first shell is reviewed?
- Should the next slice focus on stage-attached arrangement-side panes or on richer assigned-lane section behavior inside the grid once the real-device shell fit is accepted?
- Do we want a dedicated design-reference board or asset folder in-repo before expanding the native shell further?
- The initial audio-discovery subagent run has completed at the tradeoff/open-question stage and is waiting for user-directed follow-up before any architecture recommendation is finalized.
- The first audio plan is now written, but no audio implementation has begun yet; the next audio-adjacent step should be choosing the smallest concrete implementation milestone from that plan.

## Active Tasks
- `./.dev/tasks/active/2026-03-22-native-fresh-start-step-1.md`
- `./.dev/tasks/active/2026-03-22-native-review-export.md`
- `./.dev/tasks/active/2026-03-23-native-audio-v1-plan.md`
- `./.dev/tasks/active/2026-03-23-native-lane-assignment-shell.md`
- `./.dev/tasks/active/2026-03-23-native-arrangement-scroll-and-extend.md`
- `./.dev/tasks/active/2026-03-23-native-real-device-layout-fit.md`
- `./.dev/tasks/active/2026-03-23-native-device-deploy-loop.md`
- `./.dev/tasks/active/2026-03-23-native-device-drag-fit-followup.md`
- `./.dev/tasks/active/2026-03-23-native-scroll-container-replacement.md`
- `./.dev/tasks/active/2026-03-23-native-gfx-polish.md`
- `./.dev/tasks/active/2026-03-23-native-device-shell-baseline-alignment.md`
- `./.dev/tasks/active/2026-03-23-native-simulator-review-loop.md`
- `./.dev/tasks/active/2026-03-23-native-runtime-root-simulator-pass.md`
- `./.dev/tasks/active/2026-03-23-native-runtime-baseline-reset.md`
- `./.dev/tasks/active/2026-03-24-native-annotation-tightening.md`
- `./.dev/tasks/active/2026-03-24-native-hotspot-review-surface.md`
- `./.dev/tasks/active/2026-03-24-native-shell-feedback-pass-1.md`
- `./.dev/tasks/active/2026-03-24-native-drum-sequencer-slice.md`
