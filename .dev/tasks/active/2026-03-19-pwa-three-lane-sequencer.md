# Task: Re-scope musicbox into a stripped-down PWA sequencer

## TL;DR
Replace the current desktop-first workstation surface with a browser-installable PWA that focuses only on a simple drum sequencer: kick, snare, hi-hat, 16 horizontal steps, tempo, `4/4` or `3/4`, kit selection, save/load, and play/stop. Missing info is limited to one non-blocking assumption: save/load means named browser-local sessions rather than file export/import.

## Task Definition
Implement a browser-first PWA slice that reduces the existing app to the minimum product surface requested by the user.

Scope:
- ship an installable PWA with manifest and service-worker registration
- reduce the sequencer model to `kick`, `snare`, and `hiHat`
- keep a `16`-step horizontal grid
- support `tempo`, `4/4`, and `3/4`
- in `3/4`, keep the grid at `16` steps while only steps `1-12` are active
- support bundled kit switching using the existing acoustic/electronic sample assets
- support explicit play/stop controls
- support named local save/load for sequencer sessions

Non-goals:
- no arranger/song mode
- no AI generation
- no MIDI mapping
- no imported samples
- no backend/native diagnostics UI
- no deep Tauri cleanup beyond removing it from the active runtime path

## Files Likely Affected
- `index.html`
- `package.json`
- `README.md`
- `vite.config.ts`
- `src/main.tsx`
- `src/app/App.tsx`
- `src/app/styles.css`
- `src/features/sequencer/*`
- `src/features/audio/*`
- `public/*`
- `.dev/*`

## Context
- The current branch runtime is still oriented around a much larger Tauri desktop product.
- The existing frontend already has deterministic step scheduling, local browser storage, and factory-kit sample assets.
- The requested product is materially simpler than the current app, so the safest path is a direct reduction of the browser runtime rather than incremental hiding of unused features.

## Constraints
- Keep changes small and reversible where practical.
- Preserve the existing bundled acoustic/electronic sample assets.
- Default to the horizontal sequencer layout on desktop widths and degrade cleanly on smaller screens.
- Avoid introducing new runtime dependencies if the PWA shell can be implemented with static assets and native browser APIs.

## Acceptance Criteria
- [ ] The app is installable as a PWA.
- [x] The main surface exposes only kick, snare, and hi-hat lanes.
- [x] The sequencer stays `16` steps wide and renders horizontally by default.
- [x] Users can set tempo and switch between `4/4` and `3/4`.
- [x] In `3/4`, playback and highlighting ignore steps `13-16`.
- [x] Users can switch between at least two bundled kits.
- [x] Users can play and stop the sequence.
- [x] Users can save named sessions locally and load them later.
- [x] The runtime no longer depends on AI, arranger, MIDI, or native-backend UI paths.

## Validation/Test Plan
- `L1`: reducer/model tests for step toggling, meter behavior, and save/load state handling
- `L1`: audio engine tests for playback-event generation under `4/4` and `3/4`
- `L2`: browser build validation plus a manual PWA smoke test for installability/offline reload

## Branch Recommendation
Current branch is acceptable for this approved slice.

## Missing Info
- Non-blocking assumption: save/load means named browser-local sessions, not file export/import.

## Approval Gate
- [x] Thinker output completed and presented
- [x] Explicit human approval received in a subsequent turn
- [x] Builder started

## Definition of Done
- [x] PWA sequencer implementation complete
- [x] Validation evidence captured
- [x] Review passed
- [x] `CURRENT` updated
- [x] `LOG` updated

## Implementation Notes
- Replaced the prior workstation runtime with a browser-first single-pattern sequencer UI.
- Reduced the state/model/audio path to `kick`, `snare`, and `hiHat` only.
- Added browser-local named save/load, PWA manifest, service worker registration, and bundled app icons.
- Left legacy Tauri/native files in the repo but out of the active runtime path.
- Added per-lane FX opened from the lane badges, with independent `volume`, `delay`, `reverb`, and `distortion` state that persists through save/load.
- Removed the idle `Loop ready` transport status and kept step feedback visible only while playback is active.
- Expanded lane FX into a typed editor with lane-local `drive`, `delay`, `reverb`, and `delay time`, plus persistent save/load restore.
- Replaced the shared auxiliary FX routing with per-lane typed Web Audio chains so each drum can keep its own delay/reverb/drive profile without affecting the others.

## Validation Evidence
- Passed: `npm test`
- Passed: `npm run build`
- Partial: `npm run test:e2e` did not complete cleanly through the existing Playwright web-server flow in this environment; the first run failed with `ERR_CONNECTION_REFUSED` on `http://127.0.0.1:1420/`.
- Passed manually: `npm run dev` starts Vite successfully at `http://127.0.0.1:1420/`, which narrows the remaining gap to Playwright harness/bootstrap behavior plus manual install/offline smoke.
- Passed manually: follow-up iPhone 14 viewport emulation now fits the full app in one screen with `scrollHeight === innerHeight === 664` and `scrollWidth === innerWidth === 390`, with kits/save-load moved behind compact overlay panels.
- Passed: `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`
- Passed manually: final iPhone 14 landscape width-first render keeps `scrollHeight === innerHeight === 390`, the sequencer stage at roughly `97%` of the app-frame width, and the first step target at roughly `43px x 85px`.
- Passed: lane FX reducer/audio/UI integration with `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`
- Passed manually: final iPhone 14 landscape lane-FX popover fits without internal scrolling (`clientHeight === scrollHeight === 279`) while keeping the panel width compact and the main shell at `scrollHeight === innerHeight === 390`.
- Passed: typed full-screen lane FX editor integration with `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`
- Passed manually: iPhone 14 landscape full-screen lane FX editor keeps all three effect columns visible within the viewport while preserving the widened sequencer shell behind it.
- Passed: contextual lane-FX pane redesign with `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`
- Passed manually: iPhone 14 landscape lane FX now opens as a right-side translucent pane that preserves the sequencer context instead of replacing the whole screen.
- Passed: widened lane-FX pane plus persistent lane `mute` / `solo` controls with `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`
- Passed: live transport continuity fix with `npm test` and `npm run build`; step/FX/mix edits no longer restart the running beat because the scheduler now reads mutable lane state through refs instead of recreating the interval.
- Passed: widened near-full-width FX pane plus upgraded lane DSP (`pitch`, `3-band EQ`, stronger delay/reverb, revised drive) with `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`
- Passed: explicit `delay mix` / `delay feedback`, `reverb mix` / `room size`, `sample cut`, and master output metering with `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`
- Passed: DSP correction pass with parallel drive, stronger wet scaling, block-level audio test coverage, master volume, and LAN/Tailscale dev exposure via `npm test`, `npm run build`, `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`, plus direct HTTP checks on `192.168.0.151:1420` and `100.108.3.63:1420`
- Passed: phone-orientation polish with a portrait rotate gate, tighter landscape safe-area fit, and refreshed PWA/home-screen icon assets via `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`
- Passed: low-height toolbar cleanup, selective live lane-FX routing updates to preserve unrelated wet tails, and drag-to-paint step editing via `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`
- Passed: explicit visible build label (`v0.1.0-r16`) plus fresh dev-server relaunch verification via `npm test`, `npm run build`, `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`, and a cold Vite restart on `0.0.0.0:1420`
- Passed: touch-safe drag painting fix plus build-badge bump to `v0.1.0-r17` via `npm test` and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`
- Passed: tap-versus-drag step-input fix plus build-badge bump to `v0.1.0-r18` via `npm test` and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`
- Passed: final tap/drag input reconciliation using native click for taps plus build-badge bump to `v0.1.0-r20` via `npm test`, `npm run build`, and `npx playwright test tests/e2e/musicbox.spec.ts --project=chromium`

## Follow-up Slice
- The user required the iPhone 14 portrait view to fit entirely within one screen with no page scrolling.
- Implemented a compact mobile shell, reduced lane density, hid non-essential copy on phone widths, and moved kits plus save/load into overlay panels so the three-lane grid remains fully visible.
- Additional landscape follow-up: redesigned `iPhone 14` landscape into a true two-column layout with a fixed control rail and a full-height sequencer stage, instead of stretching the portrait shell sideways.
- In landscape, kits and save/load stay visible as compact rail actions while the sequencer occupies the full right side of the screen.
- Final landscape optimization pass: removed the permanent rail entirely in low-height landscape, collapsed transport into a shallow top toolbar, hid decorative stage furniture, and let the sequencer reclaim nearly the entire width so the step targets become materially larger.
- Per-lane FX follow-up: lane badges now open a stage-scoped translucent pane with typed `drive`, `delay`, and `reverb`, lane-local `delay time`, and per-lane Web Audio routing that preserves the one-screen mobile UX and keeps the sequencer visible while editing.
- Lane mix follow-up: the FX pane now claims more of the right-side stage width and includes lane-local `Mute` / `Solo`, with saved-session persistence and transport filtering so soloed lanes suppress non-solo lanes during playback.
- Transport follow-up: the playing scheduler no longer restarts on ordinary sequencer edits; it keeps the current playhead while reading updated lane steps, FX, tempo, and mix state live.
- DSP follow-up: lane FX now includes per-lane `pitch`, `low`, `mid`, and `high` controls; delay and reverb sends were made materially stronger; drive shaping was upgraded with type-specific transfer curves plus post-tone filtering; and the FX pane now uses almost the entire landscape stage while leaving a visible sequencer brim.
- Metering follow-up: the step counter was replaced with a live master output meter and clip indicator, delay/reverb now expose separate mix and size/feedback controls, and each lane can truncate the source sample before the DSP chain with a `sample cut` slider.
- Validation follow-up: the audio test suite now includes block-level checks for drive neutrality at zero amount, harmonic generation under drive, delay repeat tails, reverb length changes with room size, sample-cut duration math, and master-volume scaling.
- Orientation follow-up: portrait phones now show a deliberate rotate-to-landscape gate instead of the squeezed shell, the active landscape shell uses tighter safe-area padding to eliminate wasted side gutters, and the app icon set was replaced with a custom sequencer mark for PWA install and iPhone home-screen saves.
- Interaction follow-up: step buttons now support pointer-drag painting across a lane, and live FX updates only touch changed lanes so one lane’s reverb/delay tail is not disturbed when another lane is edited.
- Interaction follow-up: step buttons now support touch-safe drag painting across a lane using move-time hit testing, and live FX updates only touch changed lanes so one lane’s reverb/delay tail is not disturbed when another lane is edited.
- Interaction follow-up: the step-input model now distinguishes single-tap toggles from drag-paint gestures, so taps still flip a step normally while finger drags paint across adjacent steps.
- Interaction follow-up: the final step-input model leaves single taps on the browser’s native click path while custom pointer logic only engages once a drag threshold is crossed, which keeps taps reliable and drag painting intact.
- Iteration follow-up: the live shell now exposes a visible build badge so the user can confirm they are on the latest cold-relaunched iteration during phone testing; current label is `v0.1.0-r20`.

## Test Level Expectation
`L1 + L2` with rationale: this is a browser-side product re-scope with deterministic logic, audio scheduling, and install/offline behavior that needs focused automated coverage plus a manual PWA smoke check.
