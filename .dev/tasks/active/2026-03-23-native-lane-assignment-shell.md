# Task: Add local lane assignment to the native arrangement shell

## TL;DR
Turn the accepted lane picker from a visual mock into a real in-session shell interaction, without adding persistence, transport, or audio.

## Task Definition
Implement the smallest approved post-shell slice.

Scope:
- keep the existing arrangement shell design and review flow
- make lane picker choices mutate local shell state
- reflect assigned instrument icon/tint styling in the lane card and row state
- add a review/export state that shows assigned lanes
- update runtime and regression docs

Non-goals:
- no persistence
- no transport
- no linked-loop behavior
- no audio implementation
- no shell redesign

## Acceptance Criteria
- [x] Picking an instrument from the lane picker updates the lane in local in-memory state.
- [x] The assigned lane immediately shows assigned icon/tint styling in the shell.
- [x] The change stays local to the native shell and does not introduce persistence or audio work.
- [x] The export review catalog includes an assigned-lane state.

## Validation/Test Plan
- `L1`: run `./scripts/export-native-review.sh`
- `L1`: verify the export catalog includes the assigned-lane state
- `L1`: confirm the native review export build succeeds

## Constraints
- Keep the slice small and reversible.
- Preserve the accepted arrangement-shell baseline.
- Preserve the export-first review workflow.

## Approval Gate
- [x] Plan presented
- [x] Explicit human approval received in a later turn

## Definition of Done
- [x] Local lane assignment implemented
- [x] Review/export fixtures updated
- [x] CURRENT updated

## Outcome Notes
- The lane picker now mutates local in-session shell state in [ArrangementShellScreen.swift](/Users/dennistrue/musicbox/native/ios/Sources/Features/Arrangement/ArrangementShellScreen.swift).
- The review catalog now includes an assigned-lane export state in [ArrangementReviewFixtures.swift](/Users/dennistrue/musicbox/native/ios/Sources/Features/Arrangement/ArrangementReviewFixtures.swift).
- Runtime and handoff docs now reflect that lane assignment is real locally, while persistence, gestures, transport, and audio remain out of scope.
