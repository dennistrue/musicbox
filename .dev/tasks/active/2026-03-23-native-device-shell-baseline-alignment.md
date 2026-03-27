# Task: Align the live iPhone shell with the export baseline

## TL;DR
The tethered-phone build looked bonkers because the live shell was still treating landscape system chrome as layout input and was also aligning the whole scene from the trailing edge. This slice restores an edge-to-edge top-leading phone shell without reopening the accepted arrangement direction.

## Task Definition
Implement a device-shell baseline-alignment pass for the native arrangement shell.

Scope:
- keep the accepted arrangement shell direction and fixed export baseline
- remove root-level safe-area-driven shell boxing on phone
- stop the root scene from shoving the arranger right when the live viewport is wider than the shell content
- hide the visible iPhone landscape status bar so the runtime view matches the export baseline more closely
- validate through export and a tethered-phone deploy
- update runtime and regression docs

Non-goals:
- no shell redesign
- no interaction redesign
- no new panes
- no persistence, transport, or audio work

## Acceptance Criteria
- [x] The accepted `844x390` export baseline remains coherent.
- [x] The live iPhone shell no longer uses landscape safe-area insets as shell padding.
- [x] The root shell anchors from the leading edge instead of whole-scene top-trailing alignment.
- [ ] The tethered-phone visual result is confirmed after install.

## Validation/Test Plan
- `L1`: run `./scripts/export-native-review.sh`
- `L1`: run `./scripts/run-native-device.sh`
- `L1`: attempt a fresh tethered-phone screenshot or equivalent on-device confirmation

## Constraints
- Keep the slice small and reversible.
- Preserve the accepted arrangement-shell baseline and the new native scroll container.
- Preserve the export-first review workflow.

## Approval Gate
- [x] Plan presented
- [x] Explicit human approval received in a later turn

## Definition of Done
- [x] Root phone shell no longer feeds safe-area insets back into baseline padding
- [x] Overlay controls no longer require whole-scene top-trailing alignment
- [x] Export build passes
- [x] Tethered-phone build/install/launch passes
- [x] Runtime and regression docs updated

## Outcome Notes
- [ArrangementShellScreen.swift](/Users/dennistrue/musicbox/native/ios/Sources/Features/Arrangement/ArrangementShellScreen.swift) now uses fixed shell padding again, anchors the scene from the top-leading corner, and layers the overlay controls via an explicit trailing overlay instead of whole-scene alignment.
- [MusicboxNativeApp.swift](/Users/dennistrue/musicbox/native/ios/Sources/App/MusicboxNativeApp.swift) now hides the visible iPhone status bar and lets the native shell ignore safe-area boxing at the app root.
- Validation passed through [export-native-review.sh](/Users/dennistrue/musicbox/scripts/export-native-review.sh) and [run-native-device.sh](/Users/dennistrue/musicbox/scripts/run-native-device.sh).
- Automated screenshot capture is still blocked by Apple’s UI-testing authorization requirement on this tethered phone, so final visual confirmation remains a human phone glance unless that authorization is cleared.
