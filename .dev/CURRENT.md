# CURRENT

## Branch
`codex/debug/packaged-audio-reference-loop`

## Current Focus
This branch has now moved beyond the stripped-down three-lane sequencer into the first approved workstation expansion slice: an arrangement-first Musicbox shell with `16` bars, an `8`-bar viewport assumption, six layout-only instrument lanes beyond drums and notes, a reusable drums lane, a song-notes lane, arrangement playback, loop-family colors, selection-based long-press / copy / drag-move / trash loop handling, arrangement save/load, a drums-lane mixer pane, and a right-side global rail with dedicated `MSTR`, `Tempo`, `CPU`, and `Save/Load` panes. The existing drum sequencer remains in place as the first instrument editor, with local loop preview transport, kits, lane FX, and the current mobile-first landscape interaction model preserved. The arrangement transport renders referenced drum loops as whole-bar buffers and schedules them through a live arrangement lane bus so arrangement playback stays distinct from the editor preview path. Supporting diagnostics now add browser-runtime headroom telemetry, crash logging, spectrum/peak-hold monitoring, a tap-tempo + metronome-capable tempo pane with persisted metronome volume, copy-on-write linked drum loops with explicit `master` / `copy` / `unique` visual states, and a numbered regression source of truth in [docs/regression-suite.md](/Users/dennistrue/musicbox/docs/regression-suite.md) with documented simulated-browser runs in [docs/regression-runs/2026-03-20-r27-simulated.md](/Users/dennistrue/musicbox/docs/regression-runs/2026-03-20-r27-simulated.md), [docs/regression-runs/2026-03-20-r27-expanded.md](/Users/dennistrue/musicbox/docs/regression-runs/2026-03-20-r27-expanded.md), [docs/regression-runs/2026-03-20-r27-gap-closure.md](/Users/dennistrue/musicbox/docs/regression-runs/2026-03-20-r27-gap-closure.md), [docs/regression-runs/2026-03-20-r27-per-view-report.md](/Users/dennistrue/musicbox/docs/regression-runs/2026-03-20-r27-per-view-report.md), [docs/regression-runs/2026-03-20-r28-ux-polish.md](/Users/dennistrue/musicbox/docs/regression-runs/2026-03-20-r28-ux-polish.md), and [docs/regression-runs/2026-03-21-r30-global-kit-and-rail-fit.md](/Users/dennistrue/musicbox/docs/regression-runs/2026-03-21-r30-global-kit-and-rail-fit.md). The latest repair pass tightened the global rail icon geometry again, made drum-kit changes global across all drum loops, added persisted metronome volume, compacted the low-height tempo and mixer panes, and made the per-view screenshot sweep fail automatically on tempo-button escape, mixer-card overflow, or editor-toolbar overlap. The simulated screenshot harness now records per-view geometry in [report.json](/Users/dennistrue/musicbox/.tmp/regression-run/views/report.json) and treats those critical layout regressions as hard failures. The current visible build label is `v0.2.0-r30`. The audio regression surface now has a deterministic full-system render helper plus full coverage for the current numbered suite through the new rail/global-kit polish items.

## Active Problems
- Manual validation of the new right-rail ergonomics, stage-tap dismissal feel, and thumb-reach behavior is still outstanding on the target phone.
- The low-height shell is now functionally repaired and regression-hardened, but future visual polish is still worthwhile for the right rail and the remaining dummy-lane arrangement density.
- The current numbered regression suite has full coverage for the current simulated-browser product surface after the gap-closure pass.
- The diagnostics code now exists in both `src/features/diagnostics/runtime.ts` and separate `crash.ts` / `headroom.ts` helpers, so a consolidation pass would reduce duplicate concepts.
- Legacy Tauri/native and AI modules remain in the repository but are still outside the active runtime path.

## Constraints
- Follow thin runtime model: root-level `agent.md` plus `.dev/` runtime artifacts only.
- Keep framework rules/process/templates/handles/reasoning central in engineering_system.
- Parallelize only large, independent chunks after approval.
- If infra is blocked, propose infra task and wait for approval.
- Keep the active product surface browser-first and mobile-first.
- Preserve the existing bundled acoustic/electronic sample assets.
- Expand the new workstation in slices, with drums as instrument one and arrangement as the master view.

## Open Questions
- What should the new loop-based save/load/export story look like now that the old single-pattern session UI has been displaced?
- Which instrument slice should land next after the arrangement foundation: Juno synth, bass synth, sampler, looper, voice, toolkit, or theremin?
- Does the installed PWA still behave correctly offline on the user’s target device(s) after the arrangement rewrite?

## Active Tasks
- `./.dev/tasks/active/2026-03-19-arrangement-foundation.md`
- `./.dev/tasks/active/2026-03-19-pwa-three-lane-sequencer.md`
- `./.dev/tasks/active/2026-03-11-desktop-drum-sequencer-v1.md`
- `./.dev/tasks/active/2026-03-12-packaged-audio-reference-loop-verification.md`
