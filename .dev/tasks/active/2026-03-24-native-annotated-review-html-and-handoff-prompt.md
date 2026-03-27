# Task: Package annotated shell review into HTML and create a reusable hand-off prompt

## TL;DR
The annotated simulator images are useful, but they still require manual file hopping. This slice packages them into a single quick-review HTML page and writes a reusable thread hand-off prompt that points the next Codex thread at the right native context.

## Task Definition
Create a lightweight review page and a reusable hand-off prompt for the native arrangement shell work.

Scope:
- create a local HTML page that presents the annotated review images together
- keep the annotated review artifacts in their current folder
- create a reusable hand-off prompt file for starting a new native thread
- update CURRENT so both artifacts are discoverable

Non-goals:
- no UI changes
- no simulator or phone behavior changes
- no new feature work
- no audio implementation work

## Acceptance Criteria
- [x] The annotated images are available through a single local HTML page for fast review.
- [x] The HTML page links directly to the annotated PNG files.
- [x] A reusable hand-off prompt exists in the repo and reflects the current native baseline.
- [x] CURRENT points at both artifacts.

## Validation/Test Plan
- `L1`: inspect the generated HTML source and confirm it references the expected annotated PNGs
- `L1`: inspect the hand-off prompt file and confirm it references the current hand-off doc and annotated review page

## Constraints
- Keep the slice documentation/tooling-only.
- Preserve the current shell and review workflow.

## Approval Gate
- [x] User explicitly requested the work

## Definition of Done
- [x] Annotated review HTML created
- [x] Hand-off prompt file created
- [x] CURRENT updated

## Outcome Notes
- The quick review page lives at [docs/native-review-exports/annotated/index.html](/Users/dennistrue/musicbox/docs/native-review-exports/annotated/index.html).
- The reusable prompt lives at [docs/native-thread-handoff-prompt.md](/Users/dennistrue/musicbox/docs/native-thread-handoff-prompt.md).
