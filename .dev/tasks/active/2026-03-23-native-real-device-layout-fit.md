# Task: Adapt the native shell to narrower real-device landscape widths

## TL;DR
Preserve the accepted iPhone 14 review baseline while scaling the shell down proportionally on narrower phones so the live device run no longer feels oversized and boxed in.

## Task Definition
Implement a real-device layout fit pass for the native shell.

Scope:
- keep the accepted arrangement shell direction and geometry model
- scale arranger and overlay metrics down when the real device is smaller than the review baseline
- keep the iPhone 14 export baseline visually unchanged
- update runtime and handoff docs

Non-goals:
- no shell redesign
- no new panes
- no persistence
- no transport
- no audio implementation

## Acceptance Criteria
- [x] The shell keeps the accepted baseline at `844x390`.
- [x] On narrower real-device landscape widths, the arranger and overlay controls scale down proportionally instead of rendering at one rigid size.
- [x] The slice does not reopen shell direction or introduce deeper workstation behavior.

## Validation/Test Plan
- `L1`: run `./scripts/export-native-review.sh`
- `L1`: confirm the export build still succeeds at the fixed baseline
- `L1`: recommend a tethered-phone recheck after the adaptive pass lands

## Constraints
- Keep the slice small and reversible.
- Preserve the accepted arrangement-shell baseline.
- Preserve the export-first review workflow.

## Approval Gate
- [x] Plan presented
- [x] Explicit human approval received in a later turn

## Definition of Done
- [x] Adaptive shell metrics implemented
- [x] CURRENT updated

## Outcome Notes
- The shell now derives a device-fit scale from the live viewport in [ArrangementShellScreen.swift](/Users/dennistrue/musicbox/native/ios/Sources/Features/Arrangement/ArrangementShellScreen.swift).
- The accepted iPhone 14 export baseline remains the reference size, but narrower phones no longer force identical metrics.
- The live-device path now also reduces blur/material cost and trims the overlay rail further so tethered-phone dragging should be less expensive than the first on-device pass.
