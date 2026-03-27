# Task: Replace arrowed annotation review with a hotspot review surface

## TL;DR
The first annotated PNG approach named the right shell parts, but it was visually noisy and awkward to maintain. This slice replaces it with a small HTML review surface that overlays compact stable ids on the clean native review exports and pairs them with a readable legend.

## Task Definition
Build a reusable hotspot-style review surface for native shell feedback.

Scope:
- replace the arrow-first annotated review page with a compact in-element chip overlay system
- render overview and detail views from the clean native review exports
- keep the visible ids short and stable so future feedback can refer to them directly
- pair the image overlay with a readable legend and highlight behavior
- update CURRENT so the new review surface is discoverable

Non-goals:
- no native shell UI changes
- no simulator/device behavior changes
- no audio work
- no broader design-system refactor

## Acceptance Criteria
- [x] The annotated review page no longer depends on baked arrow overlays as the primary feedback surface.
- [x] Overview and detail views show compact stable ids that stay visually restrained.
- [x] Every visible id maps to a readable legend entry with the full name and purpose.
- [x] Hovering or selecting a legend entry makes the matching region obvious.
- [x] The page remains usable as a local static artifact.

## Validation/Test Plan
- `L1`: inspect the generated HTML/CSS/JS and confirm the page uses the clean review exports as its image base
- `L1`: verify each hotspot id appears exactly once in the overlay data and once in the legend rendering
- `L1`: inspect the review page source and confirm the guidance/examples use the new compact ids

## Constraints
- Keep the slice tooling-only.
- Preserve the accepted shell and existing export workflow.

## Approval Gate
- [x] Plan presented
- [x] Explicit human approval received in a later turn

## Definition of Done
- [x] Hotspot review page implemented
- [x] Overlay data extracted into a reusable manifest
- [x] Handoff/CURRENT updated to point at the new review surface

## Outcome Notes
- [index.html](/Users/dennistrue/musicbox/docs/native-review-exports/annotated/index.html) now renders a compact hotspot review surface over the clean native export PNGs instead of presenting baked arrow annotations.
- [review-data.js](/Users/dennistrue/musicbox/docs/native-review-exports/annotated/review-data.js) now holds the stable ids, names, notes, and hotspot placement data for the overview and detail views.
- The review guidance now uses compact ids like `TB`, `R1`, and `P3` so future shell feedback can stay precise without reworking image overlays every pass.
