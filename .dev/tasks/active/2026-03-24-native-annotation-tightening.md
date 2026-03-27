# Task: Tighten the native annotated review callouts

## TL;DR
The first annotated review PNGs named the right shell parts, but several arrows landed loosely enough that the images were not reliable reference material. This slice rebuilds the annotation set from the clean review exports with tighter, reproducible callouts.

## Task Definition
Tighten and regenerate the annotated native shell review artifacts.

Scope:
- rebuild the three canonical annotated review PNGs from clean source review images
- tighten arrow placement so each callout clearly lands on the intended shell part
- add a reproducible generator so future annotation tweaks do not require opaque manual PNG edits
- remove stale or inconsistent annotated artifacts from the surfaced set

Non-goals:
- no native shell UI changes
- no simulator/runtime behavior changes
- no phone-review pass
- no audio work

## Acceptance Criteria
- [x] The overview, rail-detail, and pane-detail PNGs are regenerated from clean source images.
- [x] Each visible arrowhead lands cleanly on the intended shell region or control.
- [x] The annotation source is kept in-repo so the assets can be regenerated deliberately.
- [x] The annotated review folder and HTML page reference only the canonical artifact set.

## Validation/Test Plan
- `L1`: run `swift scripts/generate-native-review-annotations.swift`
- `L1`: open the generated PNGs and confirm the callouts land on the intended regions
- `L1`: inspect `docs/native-review-exports/annotated/index.html` and confirm it references the canonical files only

## Constraints
- Keep the slice documentation/review oriented only.
- Preserve the accepted shell and the existing review page structure.

## Approval Gate
- [x] Plan presented
- [x] Explicit human approval received in a later turn

## Definition of Done
- [x] Reproducible generator added
- [x] Canonical annotated PNGs regenerated
- [x] Annotated folder cleaned to the canonical surfaced set
- [x] CURRENT updated

## Outcome Notes
- This interim arrow-tightening pass has since been superseded by the hotspot review surface in [docs/native-review-exports/annotated/index.html](/Users/dennistrue/musicbox/docs/native-review-exports/annotated/index.html).
- The durable review path now lives in [review-data.js](/Users/dennistrue/musicbox/docs/native-review-exports/annotated/review-data.js) plus the hotspot-driven HTML page rather than in baked arrow annotations.
