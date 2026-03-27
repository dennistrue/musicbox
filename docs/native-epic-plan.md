# Musicbox Native Epic Plan

## Goal
Rebuild Musicbox as a native iPhone app in small accepted slices, using the saved behavior contract in [native-rebuild-behavior-spec.md](/Users/dennistrue/musicbox/docs/native-rebuild-behavior-spec.md) while intentionally replacing the current PWA visual language with a cleaner Apple-like direction.

## Repo Strategy
- Keep the work in this repository so the current PWA, audio assets, behavior spec, and regression docs remain easy reference points.
- Do not build on top of the current web runtime in `src/`.
- Do not reuse `src-tauri/` as a native foundation.
- Build the native app in a separate subtree under `native/ios/`.
- Use a dedicated branch or worktree for the native effort so the PWA remains intact as a reference surface.

## Working Model
- One visible slice at a time.
- Each slice ends in human review and acceptance before the next slice.
- Use fake data until the visual shell is accepted.
- Use exported review artifacts and `SwiftUI` previews as the default visual review loop.
- Use the full iPhone simulator only at milestone boundaries and for occasional integration checks.
- Delay deep regression and transport work until the native shell and interaction model settle.
- Prefer one-command review flows over “open Xcode and find the right preview.”

## Milestones
1. Native shell and arrangement skeleton.
2. Apple-like global controls and arrangement-side panes, still fake-data only.
3. Arrangement local state and gestures, still no audio.
4. Instrument skeleton and lane FX layout.
5. Shared workstation state, persistence, and linked-loop semantics.
6. Loop preview transport.
7. Arrangement transport and arrangement mixer audio path.
8. Diagnostics, metering, and regression hardening.

## Audio Planning
- The first native audio roadmap now lives in [native-audio-plan.md](/Users/dennistrue/musicbox/docs/native-audio-plan.md).
- Current audio direction:
  - unified engine first
  - memory cache first
  - live while editing, cached where practical during arrangement playback
  - drums are hybrid and sample-first with shaping
  - Apple-native audio first, AudioKit as the first fallback layer
  - Juno remains a three-path roadmap item rather than a locked implementation choice

## Step 1
Build only the native arrangement skeleton.

In scope:
- native app target and folder structure
- fixed `iPhone 14` landscape baseline (`844x390`) for early review
- landscape-first root shell
- full-bleed arrangement stage
- FaceTime-like overlaid global controls
- `8` total assignable lanes, with `4` visible at a time
- `16` default bars, with `8` visible at a time and an extendable ceiling of `32`
- empty-lane default state with mocked lane-picker dialog
- fake data
- multiple `SwiftUI` previews for key states

Out of scope:
- audio
- persistence
- linked-loop behavior
- real transport
- instrument editor
- regression porting

## Validation Style
- `./scripts/export-native-review.sh` for default, selected, and expanded-pane review states at the fixed `iPhone 14` landscape baseline
- `SwiftUI` previews remain available when direct canvas work is useful
- one compile/build check for the native target
- no deep simulator loop in the first slice

## Visual Direction
- Use Apple Human Interface Guidelines as the baseline interaction grammar.
- Use Apple Design Resources and SF Symbols for visual reference.
- Keep the shell clean, modern, and system-like.
- Use the saved behavior spec for structure and semantics, not for preserving the old warm/frosted visual language.
