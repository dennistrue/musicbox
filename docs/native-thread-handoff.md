# Musicbox Native Restart Thread Handoff

This document is the transition brief for handing the native iOS rebuild to a new thread.

It is intended to prevent context loss.
It should be read before proposing the next slice of work.

## Repo And Branch
- Repo root: [musicbox](/Users/dennistrue/musicbox)
- Active branch: `codex/native-fresh-start`
- Native app subtree: [native/ios/](/Users/dennistrue/musicbox/native/ios/)

This native work is intentionally isolated from the existing PWA/browser structure.
Do not build the native app on top of `src/`.
Do not restart from a new repo or a different branch unless the user explicitly asks.

## Read First
Before meaningful work in the next thread, read:
- [CURRENT.md](/Users/dennistrue/musicbox/.dev/CURRENT.md)
- [2026-03-22-native-fresh-start-step-1.md](/Users/dennistrue/musicbox/.dev/tasks/active/2026-03-22-native-fresh-start-step-1.md)

Then read:
- [native-epic-plan.md](/Users/dennistrue/musicbox/docs/native-epic-plan.md)
- [native-rebuild-behavior-spec.md](/Users/dennistrue/musicbox/docs/native-rebuild-behavior-spec.md)
- [regression-suite.md](/Users/dennistrue/musicbox/docs/regression-suite.md)
- [view-checklist.md](/Users/dennistrue/musicbox/docs/view-checklist.md)

## What This Project Is
This is a fresh native iOS rebuild of Musicbox.

The current completed slice is an arrangement-first shell built in SwiftUI with fake data plus local in-session lane assignment only.
The shell exists to lock the visual direction, geometry, and review workflow before real workstation behavior is added.

This is not yet a functioning music app.
There is currently no real transport, persistence, linked-loop logic, instrument editor, or audio engine implementation.

## Core Product Direction Already Chosen
These are current accepted decisions and should not be casually reopened:

- The native app lives inside this repo under [native/ios/](/Users/dennistrue/musicbox/native/ios/).
- The working baseline device is `iPhone 14` in landscape.
- The arranger is full-bleed, not a detached centered panel.
- The global controls sit over the arranger, FaceTime-style.
- The control cluster is compact, Apple-like, and system-adjacent rather than custom-PWA-like.
- The arrangement defaults to `16` bars and can extend up to `32`.
- Only `8` bars are visible at once in the shell baseline.
- There are `8` lane slots total and `4` visible at a time.
- Lanes are empty by default.
- Empty lane icons are the conceptual affordance for assigning instruments.
- The lane picker now updates local in-session lane state only.
- Arrangement dragging is now locally interactive in both axes.
- The shell now scales down its accepted baseline metrics on narrower real-device landscape widths instead of forcing one rigid review size.
- The live iPhone shell now uses a native scroll container for arranger movement instead of the original custom `DragGesture` path.
- The shell visuals now lean harder into blue-slate atmosphere, clearer pinned-chrome separation, and a denser graphite rail instead of the earlier washed pale look.
- The live iPhone runtime now hides the visible landscape status bar and keeps the shell edge-to-edge instead of feeding device safe-area insets back into the accepted export geometry.
- The lane picker has no title and no close button; it dismisses by outside tap.
- Empty lane icons show only a plus affordance.
- The top bar-number band is pinned.
- The left lane band is pinned.
- Scrolling is conceptually fluid, not paged.
- The pinned bands use soft fades rather than hard clipping.
- Extension beyond `16` bars is shown as a far-right full-height plus bar.
- Once the arrangement reaches `32` bars, the plus bar disappears.

The current arrangement shell is considered good enough for this slice.
Do not redesign it from scratch in the next thread unless the user explicitly requests a redesign.

## What Has Been Implemented
Key native shell files:
- [ArrangementShellScreen.swift](/Users/dennistrue/musicbox/native/ios/Sources/Features/Arrangement/ArrangementShellScreen.swift)
- [ArrangementSkeletonModels.swift](/Users/dennistrue/musicbox/native/ios/Sources/Features/Arrangement/ArrangementSkeletonModels.swift)
- [ArrangementReviewFixtures.swift](/Users/dennistrue/musicbox/native/ios/Sources/Features/Arrangement/ArrangementReviewFixtures.swift)
- [ArrangementReviewGallery.swift](/Users/dennistrue/musicbox/native/ios/Sources/Features/Arrangement/ArrangementReviewGallery.swift)

Review/export tooling:
- [export-native-review.sh](/Users/dennistrue/musicbox/scripts/export-native-review.sh)
- [serve-native-review.sh](/Users/dennistrue/musicbox/scripts/serve-native-review.sh)
- [run-native-simulator.sh](/Users/dennistrue/musicbox/scripts/run-native-simulator.sh)
- [run-native-device.sh](/Users/dennistrue/musicbox/scripts/run-native-device.sh)

Review artifacts live in:
- [docs/native-review-exports/latest/](/Users/dennistrue/musicbox/docs/native-review-exports/latest/)

Important exported review states:
- [01-default.png](/Users/dennistrue/musicbox/docs/native-review-exports/latest/01-default.png)
- [02-lane-picker.png](/Users/dennistrue/musicbox/docs/native-review-exports/latest/02-lane-picker.png)
- [03-assigned-lanes.png](/Users/dennistrue/musicbox/docs/native-review-exports/latest/03-assigned-lanes.png)
- [04-expanded-master.png](/Users/dennistrue/musicbox/docs/native-review-exports/latest/04-expanded-master.png)
- [05-expanded-tempo.png](/Users/dennistrue/musicbox/docs/native-review-exports/latest/05-expanded-tempo.png)
- [06-expanded-cpu.png](/Users/dennistrue/musicbox/docs/native-review-exports/latest/06-expanded-cpu.png)
- [07-expanded-save.png](/Users/dennistrue/musicbox/docs/native-review-exports/latest/07-expanded-save.png)
- [08-scrolled-right.png](/Users/dennistrue/musicbox/docs/native-review-exports/latest/08-scrolled-right.png)
- [09-scrolled-down.png](/Users/dennistrue/musicbox/docs/native-review-exports/latest/09-scrolled-down.png)
- [10-extended-bars.png](/Users/dennistrue/musicbox/docs/native-review-exports/latest/10-extended-bars.png)
- [11-full-32-bars.png](/Users/dennistrue/musicbox/docs/native-review-exports/latest/11-full-32-bars.png)

## What Is Deliberately Not Implemented Yet
- Real arrangement state mutations
- Instrument editor implementation
- Transport
- Persistence
- Linked-loop semantics
- Audio engine
- DSP/effects implementation
- Mixer logic
- Native regression automation beyond build/export review

## Review Workflow That Worked
The current workflow is important and should be preserved:

1. Make a small change.
2. Run [export-native-review.sh](/Users/dennistrue/musicbox/scripts/export-native-review.sh).
3. Review the PNG exports in [docs/native-review-exports/latest/](/Users/dennistrue/musicbox/docs/native-review-exports/latest/).
4. Use direct PNG links when reviewing remotely.
5. Use the simulator after previews/exports when runtime orientation, safe-area behavior, or root-shell composition is part of the question.

For simulator runtime review, the repo now also has a dedicated helper at [run-native-simulator.sh](/Users/dennistrue/musicbox/scripts/run-native-simulator.sh) that boots the preferred iPhone simulator, installs and launches the app, forces the Simulator UI to landscape, normalizes the status bar, and writes both a raw `simctl` screenshot plus a rotated artifact for landscape review.

The helper now also prints stage timings.
Current observed review-ready latency is about `8-9s` on a warm build and about `20s` when a rebuild is needed.

The raw `simctl io screenshot` artifact is still portrait-native even after rotation.
For actual shell review, use the rotated PNG that the helper writes.

The major runtime-foundation correction was adding a real launch storyboard.
Before that fix, the simulator was running the app in a letterboxed compatibility mode at `480x320`, which made the shell look fundamentally wrong and made the side status strip diagnosis misleading.
After the launch-screen fix, the simulator runtime now reports the proper `844x390` viewport and the side strip issue disappears there.
The next mismatch after that fix was metric drift inside the shell itself: the runtime path still recalculated a wider lane band and different control spacing even at the same `844x390` viewport. That has now been corrected by reusing the accepted baseline shell metrics whenever the live runtime is effectively on the baseline viewport.
After that baseline alignment, the next approved visual slice was a control-cluster hierarchy pass only. The rail now gives the play button more primary weight, the secondary buttons have clearer active/inactive states, and the expanded panes use denser materials, but the shell geometry itself was left unchanged.

The remote phone-review path is for viewing, not for everyday implementation iteration.
For tethered phone iteration, the repo now also has a terminal build/install/launch helper so Xcode `Run` is no longer required for each pass once signing is working on this machine.

## Important Process Rules
These repo rules still apply in the next thread:

- Follow `AGENTS.md`.
- Before meaningful work, read [CURRENT.md](/Users/dennistrue/musicbox/.dev/CURRENT.md) and the active task.
- For non-trivial work, present a plan with acceptance and validation and wait for approval.
- Keep changes small and reversible.
- Update [CURRENT.md](/Users/dennistrue/musicbox/.dev/CURRENT.md) and the active task when work completes.
- Update [regression-suite.md](/Users/dennistrue/musicbox/docs/regression-suite.md) and [view-checklist.md](/Users/dennistrue/musicbox/docs/view-checklist.md) when visuals, interactions, or features change.

## What Must Not Be Redone
- Do not restart the shell design from scratch.
- Do not revert to a detached side rail.
- Do not reintroduce page-based scrolling indicators.
- Do not re-add picker title text.
- Do not re-add a picker close `x`.
- Do not reintroduce safe-area-driven shell boxing or whole-scene top-trailing alignment on phone.
- Do not broaden work into audio or persistence implementation without an explicit plan.
- Do not assume the old PWA visual language is binding.
- Do not ignore the existing export-first review flow.

## Audio Continuity
Audio is intentionally not implemented yet.
Audio architecture is considered important enough that it should not be improvised during a normal feature slice.

### Preserved Subagent
- Agent ID: `019d1713-c941-7b83-9a57-ea74287854b0`
- Nickname: `Ohm`

### What The Preserved Subagent Means
The preserved subagent already performed the initial audio discovery pass.
The user is preserving that subagent and is using it to continue the audio-planning thread.
Specifically, the user is having that preserved subagent write the audio implementation plan.

That means:
- the next thread must acknowledge that audio planning is already in progress through the preserved subagent
- the next thread should not restart audio architecture discovery from scratch
- the next thread should incorporate the preserved subagent handoff when the user provides it

### Existing Audio Planning Doc
There is already a draft audio planning document at:
- [native-audio-plan.md](/Users/dennistrue/musicbox/docs/native-audio-plan.md)

Treat that file as existing context, not as a final immutable decision record, unless the user says otherwise.
The preserved subagent remains the continuity source for the audio planning stream.

### Topics Already Covered By Audio Discovery
The audio discovery work already explored:
- `AVAudioEngine` graph-shape options
- live preview vs arrangement playback separation
- built-in Apple audio units for v1
- sample vs synth vs hybrid drums
- future melodic instrument implications
- offline rendering and cache opportunities
- CPU and multicore realities on iPhone
- tradeoffs and open questions

### Audio Topics Still Open
These are still open and should not be treated as decided:
- whether arrangement playback should be mostly cached, fully live, or hybrid
- how far to lean on Apple-native units vs fallback layers
- exact drum source strategy for v1
- how soon melodic instruments should share sampler infrastructure
- how cache artifacts should be stored

## Practical Next-Thread Posture
The next thread should start from these assumptions:
- the arrangement shell baseline is accepted
- local lane assignment now exists only as in-session shell state, without persistence or deeper arrangement behavior
- local arrangement dragging and plus-bar extension now exist only as shell-level interaction, without persistence or linked-loop semantics
- the latest real-device pass also tightened outer padding and rail size on phone
- the latest follow-up replaces the iPhone drag path with a native scroll container, so future performance work should build on that instead of reviving the old gesture-driven shell
- the latest gfx pass did not change shell direction, but it did change contrast/material treatment enough that future polish should preserve the newer denser visual hierarchy instead of reverting to the flatter pale version
- the latest device-baseline pass moved the shell back to a top-leading edge-to-edge phone layout and hid the visible status bar, so future phone-fit work should not treat live safe-area insets as shell padding again
- the accepted shell baseline still needs real-device acceptance, even after the adaptive metric pass
- the export-first review loop is working
- the simulator-first landscape loop is now also working and should be used before the tethered phone whenever runtime orientation/layout questions arise
- the simulator loop is fast enough for ordinary runtime inspection, and the current simulator-side runtime foundation is now corrected through the launch-screen fix
- the corrected simulator runtime now also matches the accepted shell baseline closely, so future shell visual changes should be judged against simulator runtime and export artifacts together instead of assuming they are separate geometry worlds
- the next phone check should be done against that corrected runtime baseline, not against the older compatibility-mode result
- audio planning is already ongoing through the preserved subagent
- the next job is not to rediscover context
- the next job is to pick the next highest-value slice without breaking the disciplined workflow

## Recommended First Actions In The New Thread
1. Read the files listed in the `Read First` section.
2. Summarize the current accepted shell and what must not be redone.
3. Confirm that audio planning is already in progress through the preserved subagent.
4. Propose the next smallest high-value slice.
5. If audio is discussed, coordinate with the preserved subagent stream rather than launching a fresh independent audio discovery effort.

## Short Summary
The seamless handoff depends on preserving five things:
- the accepted arrangement shell direction
- the export-first review workflow
- the repo process rules
- the distinction between current shell work and not-yet-implemented workstation behavior
- the preserved subagent as the continuity source for audio planning
