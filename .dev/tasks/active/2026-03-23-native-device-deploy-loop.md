# Task: Make the tethered iPhone deploy loop terminal-driven

## TL;DR
Persist the working native signing state into the XcodeGen source and add a repo-local helper that rebuilds, installs, and launches the native app on the tethered iPhone without requiring a manual Xcode `Run`.

## Task Definition
Implement a terminal-driven native device loop for the current Musicbox native branch.

Scope:
- persist the working native development team into [project.yml](/Users/dennistrue/musicbox/native/ios/project.yml)
- add a repo script that regenerates the project, builds for a connected iPhone, installs the app, and launches it
- validate the helper against the tethered iPhone on this machine
- update runtime and handoff docs

Non-goals:
- no shell redesign
- no new native product behavior
- no screenshot automation rewrite
- no audio work

## Acceptance Criteria
- [x] The working development team is no longer transient GUI-only state.
- [x] A repo-local command can build, install, and launch the native app on the tethered iPhone.
- [x] The flow is validated against the currently connected phone.

## Validation/Test Plan
- `L1`: run the helper script against the tethered phone
- `L1`: confirm the app builds successfully for `iphoneos`
- `L1`: confirm `devicectl` install succeeds
- `L1`: confirm app launch succeeds after install

## Constraints
- Keep the slice small and reversible.
- Preserve the accepted arrangement-shell baseline and existing review flow.
- Do not reopen audio or shell architecture work.

## Approval Gate
- [x] Plan presented
- [x] Explicit human approval received in a later turn

## Definition of Done
- [x] Team persisted into the native project source
- [x] Device run helper added
- [x] CURRENT updated

## Outcome Notes
- The native XcodeGen source now persists the working team id used by the current device build.
- [run-native-device.sh](/Users/dennistrue/musicbox/scripts/run-native-device.sh) now handles project generation, device build, install, and launch for one connected wired iPhone.
- Screenshot capture remains possible through the existing WDA/Appium path, but it is still separate from the repo-local deploy helper.
