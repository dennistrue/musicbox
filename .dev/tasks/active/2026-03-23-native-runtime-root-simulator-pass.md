# Task: Time and tighten the simulator-first runtime root pass

## TL;DR
Use the simulator as the primary runtime gate, measure how long review-ready startup actually takes, and try the smallest root-level orientation/status-bar corrections before escalating to a deeper controller rewrite.

## Task Definition
Implement a simulator-focused runtime root pass for the native shell.

Scope:
- keep the simulator as the primary runtime review tier
- time the simulator boot/build/install/launch/rotate/screenshot loop
- try the smallest root/status-bar ownership corrections that do not redesign the shell
- validate through the simulator loop and inspect the resulting runtime artifact
- update state docs with the timing and remaining blocker

Non-goals:
- no shell redesign
- no new product behavior
- no tethered-phone-first iteration
- no audio work

## Acceptance Criteria
- [x] The simulator helper reports a timing breakdown.
- [x] Review-ready latency is measured and documented.
- [ ] The side status strip disappears in simulator landscape.
- [x] The remaining blocker is isolated clearly enough to choose the next attack.

## Validation/Test Plan
- `L1`: run `./scripts/run-native-simulator.sh`
- `L1`: run `NORMALIZE_STATUS_BAR=0 ./scripts/run-native-simulator.sh`
- `L1`: inspect the rotated simulator screenshot artifact under `.tmp/native-simulator-run/latest/`

## Constraints
- Keep the slice small and reversible.
- Preserve the accepted arrangement shell direction.
- Prefer a deeper root-controller follow-up over more blind shell polish if the status strip remains.

## Approval Gate
- [x] Plan presented
- [x] Explicit human approval received in a later turn

## Definition of Done
- [x] Simulator timing breakdown added
- [x] Warm and rebuild-path review latency observed
- [x] Remaining runtime blocker documented
- [x] CURRENT and handoff updated

## Outcome Notes
- [run-native-simulator.sh](/Users/dennistrue/musicbox/scripts/run-native-simulator.sh) now prints stage timings.
- Observed review-ready latency is about `14s` on the first warm-host pass, about `8-9s` on later warm runs, and about `20s` when a rebuild is needed.
- The current runtime path now goes through [LandscapeRuntimeHost.swift](/Users/dennistrue/musicbox/native/ios/Sources/App/LandscapeRuntimeHost.swift) again, with [MusicboxNativeApp.swift](/Users/dennistrue/musicbox/native/ios/Sources/App/MusicboxNativeApp.swift) requesting hidden system overlays at the scene level, but the simulator still shows the side landscape status strip.
- A deeper UIKit-root/controller attack was attempted and then reverted because it launched to black, which is worse than the current known-good runtime state.
- The next correction should be treated as a deeper root-controller/status-bar pass, not more shell polish.
