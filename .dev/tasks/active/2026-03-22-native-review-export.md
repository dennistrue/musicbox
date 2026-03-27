# Task: Add no-Xcode native review export flow

## TL;DR
Create a one-command export flow that renders the native arrangement review states to PNGs and an HTML index without using the iPhone simulator or opening Xcode.

## Task Definition
Implement a review-export helper for the fresh native branch.

Scope:
- add a macOS-native export target that can render the SwiftUI arrangement review states directly
- keep the export flow simulator-free
- write review PNGs to a predictable output folder
- generate a lightweight HTML index for browser review
- expose the flow through a single script command

Non-goals:
- no simulator automation
- no interaction recording
- no audio
- no persistence
- no new product behavior

## Acceptance Criteria
- [x] One shell command exports the native arrangement review states without using the simulator.
- [x] The export output lands in a predictable folder and is easy to inspect outside Xcode.
- [x] The output includes PNGs for the key arrangement review states plus an HTML index.
- [x] The export flow reuses the same arrangement review states as the SwiftUI review gallery.
- [x] Generated review output stays out of normal git noise.

## Validation/Test Plan
- `L1`: run `./scripts/export-native-review.sh`
- `L1`: verify `docs/native-review-exports/latest/` contains PNGs plus `index.html`
- `L1`: compile the export target via the script-driven build

## Constraints
- No simulator.
- Keep the flow small and local.
- Prefer direct rendering from shared SwiftUI review cases.

## Approval Gate
- [x] Plan presented
- [x] Explicit human approval received in a later turn

## Definition of Done
- [x] Export target implemented
- [x] Export script implemented
- [x] Review output generated successfully
- [x] Runtime docs updated

## Outcome Notes
- The export renderer now captures the actual arrangement lane content instead of only the outer stage chrome.
- The native review viewport is currently fixed to the first 8 visible bars of the iPhone 14 landscape baseline so the exported PNGs match the intended design target.
