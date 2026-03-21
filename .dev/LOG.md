# LOG

Append-only engineering run memory.

## 2026-03-20 21:05 CET | codex/debug/packaged-audio-reference-loop

### Task
Per-view regression sweep reporting

### Problem
The simulated screenshot harness was only writing final-frame geometry to `.tmp/regression-run/views/report.json`, which made the view sweep poor at catching per-state layout regressions.

### Findings
- `.tmp/regression-run/view-sweep.mjs` already captured all required screenshots, but it only ran `page.evaluate(...)` once after `11-kick-fx-open`.
- The old report shape was enough to prove the last FX view, but not enough to reason about arrangement scroll positions, global panes, or the kits overlay individually.
- A read-only subagent audit confirmed the smallest clean fix: collect geometry inside each `snap(name)` call and store it in a `views[]` array keyed by screenshot name.

### Decisions
- Keep the existing screenshot sequence and output directory.
- Upgrade the report schema to include `shots[]` plus `views[]`, with plain-object geometry for each named capture.
- Record common shell geometry on every view and add targeted selectors for arrangement scroll state, global panes, overlay panes, drum-editor tools, and the kits modal.
- Re-run the regression from step `1` after the harness change and log that run separately.

### Validation
- Passed: `bash .tmp/regression-run/run-regression.sh`
- Evidence: `R1-R5` all passed and the upgraded sweep now writes per-view geometry in `.tmp/regression-run/views/report.json`.

### Result
The simulated screenshot harness now produces named per-view geometry instead of a final-state-only dump, and the full timed regression passed again on `r27`.

## 2026-03-20 15:28 CET | codex/debug/packaged-audio-reference-loop

### Task
Diagnostics support tooling slice

### Problem
Add browser-runtime diagnostics helpers and a current regression inventory without disturbing the live workstation shell.

### Findings
- The active app surface is arrangement-first with a separate drum-editor preview path, so diagnostics can remain as standalone support modules.
- There was no existing diagnostics feature package in `src/features/`, which made a clean new module boundary feasible.
- The current shell already exposes enough stable interaction surface to document an exhaustive regression inventory for testing.

### Decisions
- Add `src/features/diagnostics/` with pure headroom telemetry helpers and crash logging helpers.
- Keep persistence helpers framework-light and browser-friendly, with injectable storage and event targets for tests.
- Put the regression inventory in `docs/regression-inventory.md` so it is easy to update alongside future shell slices.

### Validation
- Passed: `npx vitest run src/features/diagnostics/headroom.test.ts src/features/diagnostics/crash.test.ts`
- Passed: `npm run build`

### Result
Diagnostics support tooling landed without changing `App.tsx`, `styles.css`, or the arrangement/state model files.

## 2026-03-11 20:00 CET | main

### Task
2026-03-11-200049-bootstrap-thin-runtime.md

### Problem
Bootstrap repository into thin local runtime without copying full framework trees.

### Findings
- New repository detected; initialized git and thin runtime baseline.
- Thin bootstrap model keeps central framework outside product repo.
- Bootstrap now creates root `agent.md` as the repo entrypoint alongside `.dev/` runtime state.
- Approval gate remains mandatory before builder implementation in a subsequent turn.

### Decisions
- Create only the root `agent.md` entrypoint plus `.dev/` runtime artifacts in target repository.
- Archive completed bootstrap task.
- Keep next task separate and approval-gated before product work.

### Validation
- Tests run: bootstrap runtime structure checks.
- Evidence: `.dev` files created, bootstrap task archived, active thinker task present.

### External Reasoning
- Used: no
- Cost (USD): 0.0
- Evidence: n/a

### Result
Bootstrap finished in thin-runtime mode and stopped at approval gate.

### Next Step
Generate/confirm next task (2026-03-11-define-next-task.md), stop after thinker output, then wait for explicit approval in a subsequent turn before implementation.

### Process Report Summary
- Reasoning: high
- Duration: <auto bootstrap run>
- Branch: main

## 2026-03-11 20:01 CET | main

### Task
2026-03-11-define-next-task.md

### Problem
Bootstrap was approved, but the repository contains no product files or documentation from which to derive a safe implementation task.

### Findings
- The repository currently contains only `.dev/`, `.git/`, and `agent.md`.
- There is no `README.md`, source tree, package manifest, or executable product code.
- The user's `Approved` message is sufficient to continue past bootstrap, but it does not define product scope by itself.

### Decisions
- Convert the active task into an approval-ready thinker artifact for defining initial product scope.
- Do not start builder implementation or create speculative scaffolding.
- Keep work on `main` until a real product task is defined and approved.

### Validation
- Tests run: repository structure inspection.
- Evidence: confirmed empty repo state and updated runtime artifacts to reflect the missing-scope blocker.

### External Reasoning
- Used: no
- Cost (USD): 0.0
- Evidence: n/a

### Result
Thinker/task generation completed for an empty-repo scenario. Product implementation remains blocked pending a concrete scope definition and subsequent-turn approval.

### Next Step
Obtain the intended product goal, target platform/stack, and the smallest acceptable first deliverable, then create or approve the first implementation task.

### Process Report Summary
- Reasoning: high
- Duration: short repo-state assessment
- Branch: main

## 2026-03-11 20:11 CET | main

### Task
2026-03-11-desktop-drum-sequencer-v1.md

### Problem
Translate the user's product description into an approval-ready implementation task for a desktop drum sequencer with MIDI and AI-assisted composition.

### Findings
- The user wants a packaged application rather than a browser-hosted interface.
- Core requested capabilities are sequencer lanes per drum, arranger/song blocks, MIDI mapping, AI beat generation, built-in acoustic/electronic kits, and custom sample import.
- The repository still has no product code, so platform and architecture choices must be part of the task definition.
- Bundled sample packs need redistribution-safe licensing, particularly for the electronic factory kit.

### Decisions
- Recommend `Tauri 2 + React/TypeScript + Rust backend` for the first implementation pass.
- Split scope into Phase 1 core product work and Phase 2 prompt-driven sample/kit acquisition.
- Keep builder blocked pending explicit subsequent-turn approval.

### Validation
- Tests run: task-definition review and current-source checks for architecture/API/sample-source assumptions.
- Evidence: active task updated with scope, acceptance criteria, branch recommendation, and missing-info list.

### External Reasoning
- Used: no
- Cost (USD): 0.0
- Evidence: n/a

### Result
Approval-ready v1 task created for a desktop drum sequencer product. No implementation started.

### Next Step
Obtain explicit approval for `feature/desktop-drum-sequencer-v1`, then begin builder work on the desktop app foundation and sequencer core.

### Process Report Summary
- Reasoning: xhigh
- Duration: architecture and scope definition
- Branch: main

## 2026-03-11 20:17 CET | main

### Task
2026-03-11-desktop-drum-sequencer-v1.md

### Problem
Incorporate the user's scope clarifications and estimate the remaining delivery effort for the approved candidate task.

### Findings
- Phase 1 only needs to target macOS.
- A local OpenAI API key is already available in the `engineering_system` area for development use.
- A synthesized in-house electronic factory kit is explicitly not acceptable.
- The largest remaining uncertainty is sourcing and validating a third-party free electronic kit that is good enough to ship.

### Decisions
- Update the task to macOS-only scope for Phase 1.
- Treat the existing local OpenAI key as a development input only and keep secret handling in the native backend.
- Keep the electronic factory kit requirement strict: third-party, free, and redistribution-safe.

### Validation
- Tests run: none beyond runtime/task consistency checks.
- Evidence: task and current-state files updated with resolved assumptions and remaining risks.

### External Reasoning
- Used: no
- Cost (USD): 0.0
- Evidence: n/a

### Result
Task assumptions were narrowed and the remaining work is ready for approval, with sample licensing still the main non-code risk.

### Next Step
If approved, start `feature/desktop-drum-sequencer-v1` and implement the desktop foundation, beat model, sequencer UI, and native backend slice first.

### Process Report Summary
- Reasoning: high
- Duration: short scope refinement
- Branch: main

## 2026-03-11 20:49 CET | codex/feature/desktop-drum-sequencer-v1

### Task
2026-03-11-desktop-drum-sequencer-v1.md

### Problem
Execute the approved builder pass for the desktop drum sequencer and validate a runnable macOS application slice.

### Findings
- The machine initially lacked `rustc` and `cargo`, so native Tauri validation was blocked until Rust was installed.
- A full desktop app foundation was implemented: sequencer UI, arranger, factory kits, custom sample import, AI prompt panel, native backend diagnostics, and packaged macOS bundle generation.
- `Sample Pi` provides both acoustic drum hits and electronic one-shots, and its upstream README states the included samples are public-domain / CC0.
- File-name inspection in `engineering_system` did not reveal a concrete secret file path beyond `config.example.json`, so backend key discovery still relies on environment variables plus a small set of candidate paths.
- MIDI mode currently stops at mapping UI and native input discovery; live note capture is the main remaining product gap in this slice.

### Decisions
- Keep the shipped factory kits on `Sample Pi` rather than waiting for a second external pack, because it already satisfies the free third-party acoustic/electronic requirement with clearer licensing.
- Install Rust through Homebrew to unblock native validation in this builder pass.
- Persist imported samples through the native backend and mirror sequencer state to local storage so custom kits and arrangements survive reloads.
- Keep OpenAI access in the Rust backend only; frontend AI falls back to a deterministic local groove generator if native AI is unavailable.

### Validation
- Tests run: `npm test`
- Tests run: `npm run build`
- Tests run: `cargo check --manifest-path /Users/dennistrue/musicbox/src-tauri/Cargo.toml`
- Tests run: `npm exec tauri build -- --debug`
- Evidence: frontend tests passed, Vite production build succeeded, Rust backend compiled cleanly, and macOS debug bundle was produced at `src-tauri/target/debug/bundle/macos/Musicbox.app`.

### External Reasoning
- Used: no
- Cost (USD): 0.0
- Evidence: n/a

### Result
Implemented a runnable macOS-first drum sequencer foundation with native packaging, bundled kits, editable sequencing/arrangement, local custom-kit persistence, and backend AI wiring. Task remains open because live MIDI note capture is not yet wired into the sequencer model.

### Next Step
Decide whether the next slice should implement live MIDI capture/recording first or explicit end-user OpenAI key configuration first.

### Process Report Summary
- Reasoning: xhigh
- Duration: builder, validation, and toolchain unblocking
- Branch: codex/feature/desktop-drum-sequencer-v1

## 2026-03-11 20:56 CET | codex/feature/desktop-drum-sequencer-v1

### Task
2026-03-11-desktop-drum-sequencer-v1.md

### Problem
Integrate a local-only OpenAI key path without committing secrets, explain the remaining MIDI gap clearly, and publish the repository.

### Findings
- A git-ignored repo-root `.env.local` is the most direct safe path for local development key loading.
- The repository is already a local git repo; publishing means creating a remote GitHub repository, committing the current branch, and pushing it.
- `gh` is installed, authenticated as `dennistrue`, and the `dennistrue/musicbox` repository did not exist at the start of this run.

### Decisions
- Add `.env` and `.env.local` to `.gitignore`.
- Update the native backend to check repo-local env files before candidate `engineering_system` paths.
- Keep the provided key local-only and out of tracked files.

### Validation
- Tests run: `npm test`
- Tests run: `npm run build`
- Tests run: `cargo check --manifest-path /Users/dennistrue/musicbox/src-tauri/Cargo.toml`
- Evidence: validations passed after key-path changes and `.env.local` was created with restrictive permissions.

### External Reasoning
- Used: no
- Cost (USD): 0.0
- Evidence: n/a

### Result
Local key loading is now explicit and git-ignored. Repository publication proceeds from this state.

### Next Step
Create the initial commit, create the GitHub repository, and push the current branch.

### Process Report Summary
- Reasoning: high
- Duration: short publish-prep pass
- Branch: codex/feature/desktop-drum-sequencer-v1

## 2026-03-11 20:59 CET | codex/feature/desktop-drum-sequencer-v1

### Task
2026-03-11-desktop-drum-sequencer-v1.md

### Problem
Finalize repository publication after the initial desktop app implementation.

### Findings
- The local repository had no remote configured before publication.
- `gh` authentication was already valid for the `dennistrue` GitHub account.
- The repository name `dennistrue/musicbox` was available.

### Decisions
- Create the initial commit on the implementation branch.
- Create a public GitHub repository named `musicbox`.
- Push both `main` and `codex/feature/desktop-drum-sequencer-v1` so the repo has a conventional default branch and the active work branch.

## 2026-03-19 12:12 CET | codex/debug/packaged-audio-reference-loop

### Task
2026-03-19-pwa-three-lane-sequencer.md

### Problem
Expand the landscape-first PWA sequencer with a more capable per-lane FX experience: typed `drive`, `delay`, and `reverb`, a full-screen lane editor, and lane-local audio processing that still fits the iPhone 14 target.

### Findings
- The existing compact lane-FX popover was too constrained for additional type controls and was competing with sequencer width.
- The workspace had partial typed-FX edits already in flight, including a missing sequencer model file and divergent `driveType` / `distortionType` assumptions, so the first requirement was to normalize the model before validation.
- Per-lane typed FX require lane-local routing; a shared delay/reverb bus cannot represent different delay/reverb types for kick, snare, and hi-hat at the same time.

### Decisions
- Promote lane FX from a compact popover to a full-screen editor with a top bar, level strip, and three effect columns.
- Persist typed `drive`, `delay`, `delay time`, and `reverb` selections directly in sequencer session state so save/load restores the full sound.
- Replace the shared auxiliary FX routing with per-lane delay/reverb/drive chains in the Web Audio engine.
- Normalize legacy or mixed-case stored FX types back to the canonical lower-case runtime schema on restore.

### Validation
- Tests run: `npm test`
- Tests run: `npm run build`
- Tests run: `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`
- Evidence: reducer/model tests passed, audio-engine tests passed, production build succeeded, and the browser flow plus iPhone 14 landscape geometry assertions passed with the new full-screen editor.

### External Reasoning
- Used: yes
- Cost (USD): 0.0
- Evidence: internal sub-agent UX critique informed the full-screen editor layout before implementation.

### Result
The PWA sequencer now includes a full-screen typed lane-FX editor with per-lane `drive`, `delay`, `delay time`, and `reverb`, and the live/offline audio graph now preserves those choices independently for each drum lane.

### Next Step
Finish the remaining manual PWA install/offline smoke check on a real device or browser install target, then decide whether to tackle Playwright cold-start stability or legacy Tauri cleanup next.

### Process Report Summary
- Reasoning: high
- Duration: implementation, validation, and state reconciliation
- Branch: codex/debug/packaged-audio-reference-loop

## 2026-03-19 12:24 CET | codex/debug/packaged-audio-reference-loop

### Task
2026-03-19-pwa-three-lane-sequencer.md

### Problem
The new typed lane-FX editor worked functionally, but the full-screen takeover broke spatial continuity in iPhone 14 landscape and felt like leaving the sequencer instead of editing within it.

### Findings
- The prior FX editor used a full takeover layer, which visually replaced the sequencer and made the lane origin feel disconnected.
- The user wanted the editor to behave like a contextual pane with translucency and visible sequencer context.
- The cleanest fix was to scope the FX overlay to the sequencer stage and collapse the editor into a stacked pane layout rather than three full-height columns.

### Decisions
- Move lane FX from a full-screen takeover to a stage-scoped right-side slide-out pane.
- Keep the transport and left side of the sequencer visible while the pane is open.
- Replace the tall three-column editor layout with stacked effect cards and horizontal controls inside the pane.
- Keep live editing, outside-tap dismissal, and lane highlighting so the pane still feels anchored to the selected drum row.

### Validation
- Tests run: `npm test`
- Tests run: `npm run build`
- Tests run: `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`
- Evidence: all validations passed after updating the e2e geometry checks to wait for the pane slide-in animation to settle before measuring the final bounds.

### External Reasoning
- Used: yes
- Cost (USD): 0.0
- Evidence: two internal sub-agent UX critiques converged on the slide-out pane model before implementation.

### Result
Lane FX now opens as a translucent contextual pane that preserves sequencer context in iPhone 14 landscape while keeping typed lane processing and save/load behavior intact.

### Next Step
Manual PWA install/offline smoke on a real target device is still the main remaining product check.

### Process Report Summary
- Reasoning: high
- Duration: UX redesign, implementation, and revalidation
- Branch: codex/debug/packaged-audio-reference-loop

## 2026-03-11 22:02 CET | codex/debug/human-flow-e2e-bug-hunt

### Task
2026-03-11-audio-analysis-bug-hunt.md

### Problem
The user wants a deeper error-finding pass that goes beyond the existing single human-flow test and also inspects the actual sound output.

### Findings
- Current validations are still green: unit/reducer tests, Playwright human-flow test, frontend build, Rust compile, and Tauri debug bundle.
- The existing Playwright suite covers one main interaction path only.
- There is no automated verification of the rendered waveform or audible output.
- `src/features/audio/useTransport.ts` schedules playback directly to `AudioContext.destination` and currently suppresses sample fetch/decode failures in the preload path.
- Local `ffmpeg` support is available for audio-analysis-oriented filters including `astats`, `ebur128`, `silencedetect`, `volumedetect`, `showspectrumpic`, and `showwavespic`.

### Decisions
- Treat this as a new non-trivial debug slice and stop at thinker/task generation.
- Create an approval-ready task focused on broader user-flow coverage plus deterministic sound-output analysis.
- Recommend a new branch based on the current debug branch so the existing Playwright harness can be reused.

### Validation
- Tests run: repo/process inspection and audio-tooling capability check only.
- Evidence: `.dev` process rules confirmed approval gate requirements; `ffmpeg` analysis filters confirmed present locally.

### External Reasoning
- Used: no
- Cost (USD): 0.0
- Evidence: n/a

### Result
Approval-ready thinker/task output now exists for a broader UI/audio bug-hunt. No product implementation started in this run.

### Next Step
Obtain explicit approval for `codex/debug/audio-analysis-bug-hunt`, then perform the broader runtime/audio bug hunt and fixes in a subsequent turn.

### Process Report Summary
- Reasoning: high
- Duration: short investigation and task-generation pass
- Branch: codex/debug/human-flow-e2e-bug-hunt

## 2026-03-11 22:28 CET | codex/debug/audio-analysis-bug-hunt

### Task
2026-03-11-audio-analysis-bug-hunt.md

### Problem
Broaden the existing human-flow bug hunt and add actual sound-output analysis so audible defects stop escaping the automated checks.

### Findings
- The existing app still had no deterministic audio-analysis path even though the human-flow Playwright suite was already in place.
- A browser-side offline render of the default pattern showed a peak amplitude of `1.9378`, which is strong evidence of clipping risk in the original transport mix.
- Imported non-audio files could be accepted into custom-kit lanes, leaving the UI with a silent unusable sample instead of rejecting the import.
- Browser-preview transport-step animation was not reliable enough in headless Chromium to keep as a hard automated assertion, so the stable transport evidence remained button flow plus deterministic rendered-audio analysis.

### Decisions
- Add a shared audio engine helper for event timing, kit buffer loading, offline rendering, and waveform analysis.
- Add master-output headroom in the live transport and mirror that gain in offline analysis.
- Expose a dev-only debug audio hook so Playwright can analyze the current app state without forking playback logic.
- Validate imported files as decodable audio before accepting them into the custom kit.

### Validation
- Tests run: `npm test`
- Tests run: `npm run test:e2e`
- Tests run: `npm run build`
- Tests run: `cargo check --manifest-path /Users/dennistrue/musicbox/src-tauri/Cargo.toml`
- Tests run: `npm exec tauri build -- --debug`
- Evidence: human-flow E2E coverage now passes for transport controls, kit switching, arranger/AI flow, custom-sample persistence, invalid-import rejection, and browser-side audio analysis.
- Evidence: post-fix offline audio analysis of the default pattern reported `peak = 0.9689`, `clippedSamples = 0`, `heardEventCount = 17/17`, and `failedSampleUrls = []`.

### External Reasoning
- Used: no
- Cost (USD): 0.0
- Evidence: n/a

### Result
The broader UI/audio bug-hunt pass is complete. Two real defects were fixed: clipping-risk output from an unbounded live mix, and silent acceptance of invalid imported samples.

### Next Step
Choose the next product slice: release-time OpenAI key UX, more arranger/song-authoring depth, or another targeted manual-QA-driven bug pass.

### Process Report Summary
- Reasoning: high
- Duration: broader E2E/audio harness, bug reproduction, fixes, and full validation
- Branch: codex/debug/audio-analysis-bug-hunt

### Validation
- Tests run: `git commit -m "Initial Musicbox desktop sequencer foundation"`
- Tests run: `gh repo create dennistrue/musicbox --public --source=/Users/dennistrue/musicbox --remote=origin ...`
- Tests run: `git push -u origin main`
- Tests run: `git push -u origin codex/feature/desktop-drum-sequencer-v1`
- Evidence: repository published at `https://github.com/dennistrue/musicbox`.

### External Reasoning
- Used: no
- Cost (USD): 0.0
- Evidence: n/a

### Result
The project is now a published GitHub repository with both `main` and the active implementation branch pushed.

### Next Step
Continue product work on `codex/feature/desktop-drum-sequencer-v1`, with live MIDI input and release-time key UX as the main unresolved slices.

### Process Report Summary
- Reasoning: medium
- Duration: short publish pass
- Branch: codex/feature/desktop-drum-sequencer-v1

## 2026-03-11 21:31 CET | codex/feature/desktop-drum-sequencer-v1

### Task
2026-03-11-human-flow-bug-hunt.md

### Problem
Define an approval-ready testing and bug-fix slice that resembles a human using the app, because current automation is not catching reported runtime errors.

### Findings
- `npm test`, `npm run build`, `cargo check`, and `tauri build` all pass, so the current failures are likely outside the existing automated coverage.
- There is no current E2E harness for clicking through the rendered application.
- The user does not need controller/pad support, so the next bug-hunt slice should not spend time there.
- Official Tauri WebDriver desktop automation does not support macOS because there is no WKWebView driver tool.

### Decisions
- Propose a human-flow E2E bug-hunt task centered on rendered-UI automation plus post-fix native smoke checks.
- Exclude controller support from the next slice.
- Keep the current feature task active and add a separate approval-gated bug-hunt task.

### Validation
- Tests run: task-definition evidence review only
- Evidence: existing green checks plus official macOS Tauri WebDriver limitation support the proposed test strategy.

### External Reasoning
- Used: no
- Cost (USD): 0.0
- Evidence: n/a

### Result
Approval-ready human-flow bug-hunt task created. No new implementation started in this turn.

### Next Step
Obtain explicit approval for `codex/debug/human-flow-e2e-bug-hunt`, then add E2E coverage and fix the reproduced failures.

### Process Report Summary
- Reasoning: high
- Duration: short thinker pass
- Branch: codex/feature/desktop-drum-sequencer-v1

## 2026-03-11 21:38 CET | codex/debug/human-flow-e2e-bug-hunt

### Task
2026-03-11-human-flow-bug-hunt.md

### Problem
Add a human-like automated test that exercises the sequencer UI and use it to reproduce and fix actual runtime defects.

### Findings
- Existing green checks (`vitest`, `build`, `cargo check`, `tauri build`) did not exercise real interactive flows.
- A Playwright-driven human-flow test reproduced a real defect: after importing a sample and reloading, the custom kit still showed the sample label but the sample was no longer loadable.
- Root cause was browser-preview persistence storing imported samples as temporary blob URLs via `URL.createObjectURL(file)`, which do not survive reload.

### Decisions
- Add Playwright as the E2E harness and run it against the rendered app surface.
- Exclude E2E specs from Vitest so unit and browser tests do not conflict.
- Persist imported samples in browser-preview mode as data URLs instead of temporary blob URLs.
- Ignore `test-results/` and `playwright-report/` in git.

### Validation
- Tests run: `npm test`
- Tests run: `npm run test:e2e`
- Tests run: `npm run build`
- Tests run: `cargo check --manifest-path /Users/dennistrue/musicbox/src-tauri/Cargo.toml`
- Tests run: `npm exec tauri build -- --debug`
- Evidence: the E2E flow now passes through launch, step editing, arranger changes, AI generation/apply, sample import, and reload persistence without failure.

### External Reasoning
- Used: no
- Cost (USD): 0.0
- Evidence: n/a

### Result
Human-flow E2E coverage is in place and one real runtime persistence bug was fixed with regression coverage.

### Next Step
Either broaden the E2E matrix to cover more journeys or move to the next product slice, likely release-time OpenAI key UX.

### Process Report Summary
- Reasoning: high
- Duration: E2E harness, bug reproduction, fix, and validation
- Branch: codex/debug/human-flow-e2e-bug-hunt

## 2026-03-12 00:18 CET | codex/debug/audio-analysis-bug-hunt

### Task
2026-03-11-desktop-drum-sequencer-v1.md
2026-03-12-feature-regression-human-flows.md

### Problem
The umbrella v1 task was out of sync with the clarified product scope because it still implied controller-oriented MIDI work, and there was no dedicated subtask defining per-feature human-style regression coverage.

### Findings
- The active v1 task still had an unchecked acceptance criterion for external note/pad mapping even though the user explicitly said controller/pad support is out of scope.
- The current product surface is broader than the named regression flows already in the repo.
- The existing browser-side audio analysis and Playwright harness provide a usable base for a full current-surface regression subtask.

### Decisions
- Rewrite the active v1 task so it matches the clarified scope: no live controller/pad capture in v1.
- Keep the v1 task open for the remaining release work: key UX, packaged-app QA, and broader regression confidence.
- Create a new approval-ready subtask that defines the feature-by-feature human-flow regression matrix and implementation target.

### Validation
- Tests run: runtime/task artifact review only
- Evidence: active task now reflects current scope and a new active regression-coverage subtask exists.

### External Reasoning
- Used: no
- Cost (USD): 0.0
- Evidence: n/a

### Result
Task state is now aligned with the clarified product scope, and a dedicated per-feature human-flow regression subtask is ready for approval.

### Next Step
Obtain explicit approval for `codex/test/feature-regression-human-flows` if the next builder slice should implement the full current-surface regression matrix.

### Process Report Summary
- Reasoning: high
- Duration: short task-maintenance pass
- Branch: codex/debug/audio-analysis-bug-hunt

## 2026-03-12 11:27 CET | codex/test/feature-regression-human-flows

### Task
2026-03-12-feature-regression-human-flows.md

### Problem
Implement a feature-by-feature human-style regression matrix for the current `musicbox` product surface and update the umbrella task to reflect the clarified local-only OpenAI key model.

### Findings
- Local-only native backend key handling is acceptable for this personal-use app, so release-time key-entry UX is not required.
- The existing regression harness already covered import, AI, persistence, and audio sanity, but it did not yet map the full current feature surface to named human-style tests.
- The new regression matrix now covers launch/runtime, transport, tempo/swing, lane editing, pattern duplication independence, arranger edits/song mode, factory kit audio differences, custom sample import/rejection, persistence, AI apply/edit flow, MIDI mapping persistence, and browser-side audio sanity.
- The new failing paths uncovered during implementation were test-harness assumption issues rather than product defects: synthetic slider control did not move the React range inputs, one arranger selector targeted the wrong dropdown, and one pattern-count expectation came from a different flow.

### Decisions
- Rewrite the umbrella v1 task so local-only `.env.local` / environment key handling is accepted and no user-facing key UX remains in scope.
- Expand the Playwright suite into a feature-mapped human-flow matrix and reuse the existing browser-side audio-analysis hook.
- Document the feature-to-test mapping and remaining manual packaged-app checks in `README.md`.
- Archive the regression subtask after validation because its current-surface goals are complete.

### Validation
- Tests run: `npm test`
- Tests run: `npm run test:e2e`
- Tests run: `npm run build`
- Tests run: `cargo check --manifest-path /Users/dennistrue/musicbox/src-tauri/Cargo.toml`
- Tests run: `npm exec tauri build -- --debug`
- Evidence: all six Playwright human-flow scenarios passed after matrix completion; frontend build, Rust compile, and Tauri debug bundle all succeeded.

### External Reasoning
- Used: no
- Cost (USD): 0.0
- Evidence: n/a

### Result
The feature-by-feature regression subtask is complete and archived. The umbrella v1 task now reflects the clarified local-only key model, and the remaining open work is manual packaged-app QA plus any future follow-up tasks.

### Next Step
If more v1 confidence is needed, create and approve a dedicated packaged-app manual QA task. Otherwise, the next broad product step is a separate Phase 2 sample/kit-acquisition task.

### Process Report Summary
- Reasoning: xhigh
- Duration: branch switch, regression expansion, validation, and task-state closure
- Branch: codex/test/feature-regression-human-flows

## 2026-03-12 11:37 CET | codex/test/feature-regression-human-flows

### Task
2026-03-12-packaged-audio-reference-loop-verification.md

### Problem
The user reports that pressing play in the actual packaged app sounds "totally insane" and wants a simple drum loop defined and verified against expected playback.

### Findings
- Current browser-preview regression coverage and deterministic audio-analysis checks are green.
- Those checks still do not prove that the packaged app's live playback matches a simple expected drum loop as heard by the user.
- The live playback path still relies on real-time scheduling in `useTransport.ts`, which can diverge from offline-render assumptions.

### Decisions
- Treat this as a new non-trivial packaged-audio debugging slice.
- Create an approval-ready task centered on a sparse reference loop with an explicit hit table and expected audible result.
- Keep builder blocked until explicit subsequent-turn approval.

### Validation
- Tests run: task-definition and current-audio-path review only
- Evidence: active task created; current runtime state updated to reflect the new packaged-playback issue.

### External Reasoning
- Used: no
- Cost (USD): 0.0
- Evidence: n/a

### Result
Approval-ready packaged-audio verification task created. No implementation started in this run.

### Next Step
Obtain explicit approval for `codex/debug/packaged-audio-reference-loop`, then reproduce the live packaged-playback issue against the reference loop and fix it if confirmed.

### Process Report Summary
- Reasoning: xhigh
- Duration: short thinker pass
- Branch: codex/test/feature-regression-human-flows

## 2026-03-12 11:42 CET | codex/debug/packaged-audio-reference-loop

### Task
2026-03-12-packaged-audio-reference-loop-verification.md

### Problem
The packaged app reportedly sounded "totally insane" during live playback, so the playback path needed to be reduced to one sparse reference loop and checked against real scheduler behavior.

### Findings
- A new in-app `Load Reference Loop` path now resets the sequencer to a known 14-hit diagnostic groove at `120 BPM`, `0%` swing, acoustic kit, and pattern mode.
- Root cause was in live playback state flow: `App.tsx` rebuilt `playbackSequence` on every render, while `useTransport.ts` restarted the scheduler whenever `sequence` changed.
- Because the transport updates React state as it schedules, the unstable sequence identity could repeatedly restart playback from early steps, which matches the user's "totally insane" symptom.
- A live Playwright regression that loads the reference loop and waits for one full scheduler cycle now passes after the fix.

### Decisions
- Stabilize `playbackSequence` identity with `useMemo` so transport-state re-renders do not restart the live scheduler.
- Keep the sparse reference-loop control visible in the app so packaged debugging is easy to reproduce.
- Extend the existing E2E suite to assert live reference-loop scheduler matching, not just offline audio analysis.
- Keep the packaged-audio task active until the rebuilt macOS app is listened to on-device.

### Validation
- Tests run: `npm test`
- Tests run: `npm run test:e2e`
- Tests run: `npm run build`
- Tests run: `cargo check --manifest-path /Users/dennistrue/musicbox/src-tauri/Cargo.toml`
- Tests run: `npm exec tauri build -- --debug`
- Evidence: all automated checks passed; the reference-loop E2E now reaches `Live scheduler matched the expected 14-hit reference cycle.` and the debug macOS bundle rebuilt successfully.

### External Reasoning
- Used: no
- Cost (USD): 0.0
- Evidence: n/a

### Result
The live transport restart defect is fixed and covered by regression. The rebuilt packaged app is ready for the user to verify audibly with the new reference-loop control.

### Next Step
Have the user open the rebuilt app, click `Load Reference Loop`, press `Play`, and confirm whether the groove now sounds like a simple four-on-the-floor kick with backbeat snare and eighth-note hats.

### Process Report Summary
- Reasoning: xhigh
- Duration: diagnosis, fix, regression update, and rebuild
- Branch: codex/debug/packaged-audio-reference-loop

## 2026-03-19 09:20 CET | codex/debug/packaged-audio-reference-loop

### Task
2026-03-19-pwa-three-lane-sequencer.md

### Problem
Re-scope the current app into a stripped-down PWA sequencer that keeps only kick, snare, hi-hat, 16 horizontal steps, tempo, `4/4` or `3/4`, kit switching, named save/load, and play/stop.

### Findings
- The existing runtime already had reusable browser audio scheduling and bundled acoustic/electronic sample assets, but most of the UI/state surface was unrelated to the requested product.
- A direct reduction of the sequencer model and UI was lower-risk than trying to keep arranger, AI, MIDI, and native diagnostics dormant behind conditionals.
- A static manifest plus service worker was sufficient for a first PWA shell without adding new build dependencies.
- `tsc` still walked the legacy AI/native files after the surface rewrite, so those modules had to be flattened into compile-safe stubs to keep the browser build green.

### Decisions
- Rebuild the active runtime around a single three-lane step grid and a meter-aware loop model.
- Use browser-local named saves rather than file export/import for this slice.
- Keep `3/4` on the same 16-step visual grid while making only steps `1-12` active.
- Leave the legacy `src-tauri/` tree in place but out of the active runtime path.

### Validation
- Tests run: `npm test`
- Tests run: `npm run build`
- Tests run: `npm run test:e2e`
- Evidence: unit tests passed, the production Vite bundle built successfully, and the remaining validation gap is isolated to the Playwright web-server/bootstrap path because the first e2e run failed with `ERR_CONNECTION_REFUSED` on `http://127.0.0.1:1420/` while `npm run dev` starts successfully by hand.

### External Reasoning
- Used: no
- Cost (USD): 0.0
- Evidence: n/a

### Result
The app now ships a simplified browser-first PWA sequencer surface with only kick, snare, and hi-hat, plus kit switching, tempo/meter controls, play/stop, and browser-local named save/load.

### Next Step
Run a manual install/offline smoke pass and decide whether the next approved follow-up should stabilize Playwright’s server bootstrap or remove/archive more of the dormant native path.

### Process Report Summary
- Reasoning: high
- Duration: one implementation and validation pass
- Branch: codex/debug/packaged-audio-reference-loop

## 2026-03-19 09:55 CET | codex/debug/packaged-audio-reference-loop

### Task
2026-03-19-pwa-three-lane-sequencer.md

### Problem
The user required the app to fit entirely within an `iPhone 14` portrait viewport without page scrolling, even if that meant hiding secondary controls behind menus.

### Findings
- The first PWA re-scope removed page scrolling but still clipped the third lane inside the fixed-height shell.
- On `iPhone 14` emulation the main issue was vertical budget: hero/header copy, visible secondary controls, and lane metadata consumed too much height.
- Moving kits and save/load into overlay panels was enough to keep the core sequencer visible while preserving functionality.

### Decisions
- Rebuild the mobile shell around one fixed-height app frame instead of the previous stacked-card layout.
- Hide non-essential mobile copy and remove the mobile footer from the active viewport budget.
- Keep the desktop layout usable, but optimize the active shell specifically for `390 x 664` CSS pixels in phone emulation.

### Validation
- Tests run: `npm run build`
- Tests run: manual Playwright iPhone 14 emulation against the local dev server
- Evidence: build passed, and the emulated viewport reported `scrollHeight === innerHeight === 664`, `scrollWidth === innerWidth === 390`, with the last lane row fully inside the sequencer stage.

### External Reasoning
- Used: no
- Cost (USD): 0.0
- Evidence: n/a

### Result
The updated app now fits the full three-lane sequencer plus compact controls into one iPhone 14 portrait screen, with kits and save/load available from overlay panels instead of the main viewport.

### Next Step
Open the updated iPhone 14 emulation for direct interaction and complete manual install/offline smoke validation.

### Process Report Summary
- Reasoning: high
- Duration: focused mobile-fit redesign and validation
- Branch: codex/debug/packaged-audio-reference-loop

## 2026-03-19 10:10 CET | codex/debug/packaged-audio-reference-loop

### Task
2026-03-19-pwa-three-lane-sequencer.md

### Problem
The landscape version still behaved like a stretched portrait shell, wasting width and clipping controls. The user wanted a better landscape UX analysis, a stronger design, and a real horizontal presentation for `iPhone 14`.

### Findings
- Direct measurement of the earlier landscape shell showed the top bar and control stack consuming most of the available height while the sequencer overflowed below the fold.
- Two sub-agent design reviews converged on the same fix: treat landscape as a different layout problem, not a scaled portrait layout.
- The best use of space was a fixed left control rail plus a full-height right sequencer stage, with utilities demoted behind compact actions or overlays.
- A dedicated landscape media query was necessary to change both hierarchy and component density without losing the existing visual style.

### Decisions
- Implement a landscape-specific two-column shell: control rail on the left, sequencer stage on the right.
- Keep Play/Stop, tempo, and meter always visible in the rail.
- Keep the current warm/glass visual language while compressing labels, badges, and spacing.
- Leave the sequencer dominant and move low-frequency actions behind compact rail buttons and overlays.

### Validation
- Tests run: `npm test`
- Tests run: `npm run build`
- Tests run: manual Playwright iPhone 14 landscape emulation against the local dev server
- Evidence: automated checks passed, `scrollHeight === innerHeight === 390`, the control rail and sequencer stage both fit within the frame, and the last lane row bottom stayed above the stage bottom in the final landscape render.

### External Reasoning
- Used: yes
- Cost (USD): 0.0
- Evidence: two local explorer sub-agents used for independent UX critique and layout proposal synthesis

### Result
Landscape now uses the screen intentionally: the left rail carries transport and compact actions, and the right stage shows the full three-lane step grid without clipping.

### Next Step
Open the updated iPhone 14 landscape emulation for direct interaction and complete manual install/offline smoke validation.

### Process Report Summary
- Reasoning: high
- Duration: UX analysis, redesign, and validation pass
- Branch: codex/debug/packaged-audio-reference-loop

## 2026-03-19 10:36 CET | codex/debug/packaged-audio-reference-loop

### Task
2026-03-19-pwa-three-lane-sequencer.md

### Problem
The improved landscape shell still spent too much horizontal budget on the permanent control rail. The user wanted the sequencer itself to fill the width so each step target could become larger and easier to hit on `iPhone 14` landscape.

### Findings
- The two-column rail layout fit cleanly, but the rail still consumed roughly a third of the available width before the step grid began.
- A width-first landscape layout did not require new product features; it required demoting low-frequency controls out of the persistent left column.
- The most effective fix was to flatten the rail into a shallow top toolbar and let the stage reclaim the rest of the frame width.
- During validation, the existing Playwright flows also exposed brittle selectors that depended on hidden heading text and partial button-name matches.

### Decisions
- Replace the permanent landscape rail with a compact transport toolbar spanning the full top edge.
- Hide brand and decorative stage furniture in low-height landscape while preserving the warm glass styling.
- Keep `Play`, tempo, meter, `Kits`, and `Save / Load` in the toolbar, with the three-lane sequencer consuming the rest of the viewport.
- Tighten the Playwright selectors and add landscape geometry assertions so the wider-target layout stays protected.

### Validation
- Tests run: `npm test`
- Tests run: `npm run build`
- Tests run: `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`
- Tests run: manual Playwright iPhone 14 landscape emulation against the local dev server
- Evidence: all automated checks passed; the landscape viewport reported `scrollHeight === innerHeight === 390`, stage width around `802px` inside an `824px` frame, toolbar height about `56px`, and a first step target around `43px x 85px`.

### External Reasoning
- Used: yes
- Cost (USD): 0.0
- Evidence: prior explorer sub-agent UX critique informed the toolbar-first, full-width sequencer direction for this pass

### Result
Landscape now prioritizes the sequencer correctly: the controls are compressed into a shallow top toolbar and the step grid takes almost the full width of the device, producing visibly larger buttons without re-styling the product.

### Next Step
Keep the live iPhone 14 landscape emulation open for user interaction and finish manual install/offline PWA smoke validation on target hardware.

### Process Report Summary
- Reasoning: high
- Duration: width-first landscape redesign, test hardening, and validation
- Branch: codex/debug/packaged-audio-reference-loop

## 2026-03-19 11:38 CET | codex/debug/packaged-audio-reference-loop

### Task
2026-03-19-pwa-three-lane-sequencer.md

### Problem
The user wanted lane-level drum processing without losing the clean one-screen sequencer UX. The lane controls needed to feel musical and compact, and the idle `Loop ready` transport status needed to be removed.

### Findings
- The existing lane column and width-first landscape shell could not support inline FX controls without shrinking the step targets again.
- Independent UX and DSP passes converged on a compact lane-popover model with a deliberately small control surface.
- A persistent per-lane Web Audio graph was the right implementation shape because it lets live playback and offline render share the same routing and parameter mapping.
- The first lane-FX UI pass fit the viewport but still required internal scrolling, so the landscape popover had to be compacted further into a denser header and two-column effect-card layout.

### Decisions
- Add per-lane `volume`, `delay`, `reverb`, and `distortion` controls opened by tapping the lane badge.
- Persist those lane FX settings in top-level state and saved sessions, with backward-compatible restore behavior for older local data.
- Remove the idle `Loop ready` chip and only show step progress while transport is running.
- Keep the popover visually within the existing warm glass system, with subtle lane-color tinting and small active indicators on non-dry lane badges.

### Validation
- Tests run: `npm test`
- Tests run: `npm run build`
- Tests run: `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`
- Tests run: manual Playwright iPhone 14 landscape emulation against the local dev server
- Evidence: all automated checks passed; the browser flow now covers opening lane FX, editing controls, and save/load persistence; and the final lane-FX panel fits in iPhone 14 landscape without internal scroll (`clientHeight === scrollHeight === 279`) while the page still reports `scrollHeight === innerHeight === 390`.

### External Reasoning
- Used: yes
- Cost (USD): 0.0
- Evidence: explorer sub-agents used for control-set and DSP design; worker sub-agents used for disjoint sequencer-state and audio-engine implementation slices

### Result
The sequencer now supports per-lane processing from the lane badges with compact FX popovers, preserved mobile-first layout discipline, save/load persistence for the lane sound, and a cleaner transport header without the idle loop chip.

### Next Step
Keep the live iPhone 14 landscape emulation open for user interaction and finish manual install/offline PWA smoke validation when network access on the target phone is free.

### Process Report Summary
- Reasoning: high
- Duration: design synthesis, parallel implementation, UX refinement, and full validation
- Branch: codex/debug/packaged-audio-reference-loop
# 2026-03-19
- Corrected the DSP topology: drive now runs in a parallel wet branch so zero drive is neutral and added harmonics sit on top of the clean signal; delay/reverb wet scaling was increased; sample cut now stops playback in audible time with a short fade; master volume was added below tempo; and the dev server now listens on `0.0.0.0` for LAN/Tailscale phone access.
- Added block-level audio validation for drive neutrality/harmonics, delay repeat tails, reverb room-size response, sample-cut timing, and master-volume scaling.
- Validation passed with `npm test`, `npm run build`, `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`, and direct HTTP checks on `http://192.168.0.151:1420/` plus `http://100.108.3.63:1420/`.
- Added explicit `delay mix` / `delay feedback`, `reverb mix` / `room size`, lane-local `sample cut`, and replaced the step counter with live master output metering and a clip indicator.
- Validation passed with `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`.
- Overhauled lane DSP: delay and reverb were rebalanced to be clearly audible, drive shaping was upgraded with type-specific waveshapers and tone filtering, and per-lane `pitch` plus `3-band EQ` were added. The FX pane now expands to nearly the full landscape stage while leaving a sequencer brim visible.
- Validation passed with `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`.
- Fixed the live transport so editing steps, lane FX, mute/solo, or tempo while playback is running no longer resets the beat; the scheduler now stays alive and reads mutable playback inputs through refs.
- Validation passed with `npm test` and `npm run build`.
- Widened the stage-scoped lane-FX pane in iPhone 14 landscape and added persistent per-lane `Mute` / `Solo` controls, including save/load restore and transport audibility filtering.
- Validation passed with `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`.
- Removed the broken active portrait-phone shell in favor of a rotate-to-landscape gate, added best-effort mobile orientation locking, tightened safe-area padding so the landscape shell uses nearly the full phone width, and replaced the PWA/home-screen icon assets with a custom sequencer logo (`app-icon.svg`, refreshed PNG icons, and Apple touch icon wiring).
- Validation passed with `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`.
- Cleaned up the low-height landscape toolbar layout, added row-level drag painting for step activation, and changed live FX syncing so only the edited lane gets re-applied, preventing unrelated delay/reverb tails from being disturbed.
- Validation passed with `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`.
- Added a visible build badge (`v0.1.0-r16`) to the live mobile shell, updated browser coverage to assert it, and cold-restarted the Vite dev server so the Tailscale target clearly serves the new iteration.
- Validation passed with `npm test`, `npm run build`, `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`, and a fresh `npm run dev` relaunch on `0.0.0.0:1420`.
- Fixed drag-to-paint for real touch devices by replacing the hover-dependent path with pointer-move hit testing via `elementFromPoint(...)`, and bumped the visible build badge to `v0.1.0-r17`.
- Validation passed with `npm test` and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`.
- Refined the step-input state machine so single taps toggle normally again while drag gestures still paint across a row, and bumped the visible build badge to `v0.1.0-r18`.
- Validation passed with `npm test` and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`.
- Finalized the step-input reconciliation by keeping taps on the browser’s native click path, reserving custom pointer logic for drag painting after a movement threshold, and bumped the visible build badge to `v0.1.0-r20`.
- Validation passed with `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`.
- Added the first arrangement foundation slice: a new arrangement-first workstation state model and reducer, `16` arrangement bars, reusable drum loop entities with stable color families, a song-notes lane, arrangement copy/move/delete flow, and a drums-lane mixer pane.
- Added a dedicated arrangement transport that pre-renders referenced drum loops and schedules them as whole-bar buffers through a live arrangement lane bus, leaving the existing drum loop preview transport intact.
- Replaced the app shell with an arrangement master view plus drum-editor subview, preserved the mobile landscape-first behavior, and bumped the visible build badge to `v0.2.0-r21`.
- Validation passed with `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`.
- Fixed the arrangement/editor top-shell regression after a review pass: the workstation screens no longer inherit the old low-height transport-card grid or utility-action layout, compact stage headers are visible again in landscape, and the build badge is now `v0.2.0-r22`.
- Validation passed again with `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`.
- Did a razor-pass shell reduction across the arrangement and drum editor: removed explanatory titles and stage headers, collapsed loop/kits/clear actions into settings popovers, demoted the notes lane, disabled zoom, suppressed text selection on the live shell, and bumped the build badge to `v0.2.0-r24`.
- Validation passed again with `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`.
- Rebuilt the workstation shell around a dominant main stage plus a thumb-reach left global rail: play/stop, animated volume ring, animated tempo ring, and expandable global settings now live in the rail, while arrangement and drum-editor utility actions moved into the rail expansion.
- Converted the arrangement mixer, note editor, and lane FX surfaces into stage overlays with swipe-left dismissal, and hardened the pane gesture path for touch by moving swipe tracking onto global pointer listeners plus a dedicated swipe handle.
- Validation passed again with `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`; the visible build badge is now `v0.2.0-r25`.
- Expanded the arrangement state slice with six layout-only instrument lanes, explicit 16-bar and 8-bar viewport constants, selection-based loop copy/move/delete reducers, and occupied-cell shifting behavior for direct loop placement while keeping the legacy clipboard actions as compatibility paths.
- Validation passed with `npx vitest run src/features/arrangement/model.test.ts src/features/arrangement/state.test.ts src/features/arrangement/useArrangementTransport.test.ts`.
- Rebuilt the workstation shell around a dominant arrangement/main stage plus a right-side global rail: `MSTR`, `Tempo`, `CPU`, and `Save/Load` now open specialized panes, the arrangement shows 8 bars in-frame with horizontal/vertical internal scrolling, the loop labels/bar numbers were removed, and six dummy instrument lanes were added to judge density.
- Added browser-runtime diagnostics and persistence affordances: master spectrum + peak-hold monitor, headroom/performance pane, crash logging with breadcrumbs, arrangement save/load UI, and an explicit regression inventory in `docs/regression-inventory.md`.
- Corrected the direct-manipulation trash behavior so deleting a selected loop discards that loop family everywhere in the arrangement, matching the intended long-press / copy / drag / trash model.
- Validation passed again with `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`; the visible build badge is now `v0.2.0-r26`.
- Repaired the low-height landscape composition after manual screenshot review: the expanded right rail now overlays instead of widening the shell, the drum editor stage fills vertically again, and the master/mixer/FX pane headers were compressed so they stop colliding with their controls.
- Added geometry assertions to the Playwright suite for rail width, pane header/grid separation, and editor stage usage, so the class of layout regressions shown in the screenshots now fails automatically.
- Validation passed with `npm test -- src/features/arrangement/state.test.ts src/features/audio/useTransport.test.ts`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`; the visible build badge is now `v0.2.0-r27`.
- Added `docs/view-checklist.md` and ran a fresh iPhone 14 landscape screenshot sweep against `r27`. That pass initially exposed remaining visual defects that the geometry assertions still missed: the drum editor still carried a large empty band above the grid, and the arrangement mixer header was still too crowded.
- Added `docs/regression-suite.md` as the numbered regression source of truth and updated `AGENTS.md` so every future feature, layout, DSP, persistence, or interaction change must keep that suite current.
- Ran the simulated-browser regression under restart-on-failure discipline. The first run stopped at `R5` because the view-sweep harness referenced an undefined `shots` variable; after fixing the harness and the stage/mixer layout defects, the regression restarted from `R1` and passed through the unit bundles, build, Playwright e2e suite, and documented iPhone 14 landscape screenshot/scroll review in `docs/regression-runs/2026-03-20-r27-simulated.md`.
- Added a deterministic pure full-system audio render harness in `src/features/audio/system-render.ts` and a new system-audio regression test file for items `101-107`, with only the combined visual-plus-audio smoke case left as partial coverage.
- Validation passed with `npm test` and `npm run build`.
# 2026-03-20
- Finalized the current regression slice after the arrangement/workstation rewrite.
- Added `src/features/arrangement/storage.ts` plus pure storage round-trip tests for autosave and named arrangement persistence.
- Expanded `tests/e2e/musicbox.spec.ts` to cover hard reload persistence, swipe-dismiss thresholds, kit open/close, crash-log clear, lane mixer mutation, and playback staying live while panes are open and the arrangement scrolls.
- Added deterministic full-system audio regression helpers in `src/features/audio/system-render.ts` and `src/features/audio/system-render.test.ts`.
- Updated `docs/regression-suite.md` so the remaining uncovered cases are now only `8`, `49`, and `107`.
- Logged the canonical timed regression restart in `docs/regression-runs/2026-03-20-r27-expanded.md`.
- Closed the last remaining suite gaps: strengthened arrangement row/meta alignment coverage, validated multi-lane arrangement mute/solo helper behavior, and fixed the app so opening the drum editor no longer stops arrangement playback.
- Added the browser regression `arrangement playback survives live step, FX, and mixer edits`, fixed the full-suite timeout in `system-render.test.ts`, and logged the restart-on-failure closure run in `docs/regression-runs/2026-03-20-r27-gap-closure.md`.
- Tightened the right-side global rail and pane UX: compact centered rail icons, opaque slide-out global panes with stage-tap dismissal, cleaner save/load cards, slower peak-hold decay, clearer CPU wording, and a visible build bump to `v0.2.0-r28`.
- Added tempo-pane tap tempo and a persisted metronome toggle, and changed linked drum-loop copies to copy-on-write with explicit `master` / `copy` / `unique` arrangement states plus detach-on-edit behavior.
- Expanded browser regression coverage for linked-copy detachment, global-pane animation and dismissal, save/load card readability, and tempo/metronome interactions; the per-view sweep was also repaired to dismiss global panes before opening arrangement overlays.
- The first restarted regression attempt failed at `R5` because the global-pane scrim blocked the mixer click in `.tmp/regression-run/view-sweep.mjs`; after fixing the harness, the canonical restart passed and was logged in `docs/regression-runs/2026-03-20-r28-ux-polish.md`.
- Tightened the right-rail/global-pane follow-up again for `r30`: drum-kit selection is now global across all drum loops and persists through autosave/named save round-trips, newly created loops inherit the current workstation kit, and metronome volume is now persisted and clamped in workstation state.
- Hardened the low-height shell against the latest visual regressions by shrinking and re-centering the rail internals, compacting the tempo and mixer pane controls, and making the per-view sweep fail if tempo-button copy escapes its bounds, the mixer’s first card overflows the visible overlay grid, or the editor toolbar overlaps the first step row.
- Added numbered regression-suite items for global drum-kit behavior, metronome-volume persistence, compact tempo-button bounds, mixer first-card fit, and hard-failing per-view screenshot geometry.
- The first exploratory browser/view pass failed because the tempo-button copy still used full-width spans; after fixing the rail text layout and rerunning, the canonical full regression restart passed and was logged in `docs/regression-runs/2026-03-21-r30-global-kit-and-rail-fit.md`.
