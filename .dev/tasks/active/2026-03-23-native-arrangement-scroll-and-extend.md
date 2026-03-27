# Task: Add local arrangement dragging and bar extension to the native shell

## TL;DR
Turn the accepted shell's mocked scroll positions and extension affordance into real in-session arrangement interaction, without adding persistence, transport, or audio.

## Task Definition
Implement the next approved native shell slice.

Scope:
- keep the accepted arrangement shell geometry and overlay layout
- make the arranger respond to local horizontal and vertical drag scrolling
- make the far-right plus bar extend the arrangement in-session up to `32` bars
- preserve the pinned top/left bands and existing export review flow
- update runtime and handoff docs

Non-goals:
- no persistence
- no linked-loop behavior
- no transport
- no audio implementation
- no shell redesign

## Acceptance Criteria
- [x] The arrangement surface supports local horizontal and vertical drag scrolling in-session.
- [x] The far-right plus bar extends the arrangement in-session up to `32` bars.
- [x] The pinned chrome remains intact while the scroll field moves beneath it.
- [x] The slice stays local to the native shell and does not introduce persistence or audio work.

## Validation/Test Plan
- `L1`: run `./scripts/export-native-review.sh`
- `L1`: verify the export catalog still includes scrolled, extended, and full-`32` review states
- `L1`: confirm the native review export build succeeds

## Constraints
- Keep the slice small and reversible.
- Preserve the accepted arrangement-shell baseline.
- Preserve the export-first review workflow.

## Approval Gate
- [x] Plan presented
- [x] Explicit human approval received in a later turn

## Definition of Done
- [x] Local arrangement dragging implemented
- [x] Local bar extension implemented
- [x] CURRENT updated

## Outcome Notes
- The shell now stores live local bar count and scroll offsets in [ArrangementShellScreen.swift](/Users/dennistrue/musicbox/native/ios/Sources/Features/Arrangement/ArrangementShellScreen.swift).
- The far-right plus bar now extends the arrangement in-session up to the existing `32`-bar ceiling.
- Runtime and handoff docs now reflect that dragging and extension are local shell interactions only, with persistence, linked-loop behavior, transport, and audio still out of scope.
