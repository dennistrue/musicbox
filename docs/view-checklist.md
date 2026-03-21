# Musicbox View Checklist

Use this as the manual visual pass after layout-heavy changes. Target device is `iPhone 14` in landscape unless noted otherwise.
The simulated sweep now captures per-view geometry alongside the screenshots in [report.json](/Users/dennistrue/musicbox/.tmp/regression-run/views/report.json), so use the report to confirm layout ratios and scroll state before relying on eyeballing alone.

## Base shell
- Portrait rotate gate
  - gate centered
  - no app chrome behind it
  - no page overflow
- Arrangement home
  - main stage dominates
  - right rail stays compact
  - rail icons look centered and not oversized
  - no large dead zones
  - build badge visible but unobtrusive
- Arrangement horizontal scroll
  - bars `1-8` visible initially
  - bars `9-16` reachable by horizontal swipe
  - no clipping/cutoff at the stage edges
- Arrangement vertical scroll
  - about 4 lanes visible at once
  - lower dummy lanes reachable by vertical swipe
  - lane meta stays readable

## Global rail panes
- `MSTR` open
  - pane animates in instead of popping
  - pane surface reads as opaque/tinted, not see-through
  - pane width stays proportional
  - no header/control collisions
  - meter, volume, balance, and spectrum all visible without awkward dead space
  - peak-hold lines linger long enough to read
- `Tempo` open
  - BPM hero, meter toggles, and slider all fit cleanly
  - no oversized title block
  - BPM and meter copy stay centered inside the compact rail button
  - pulse stays idle when transport is stopped
  - tap tempo and metronome controls fit clearly
  - metronome volume slider fits without pushing meter controls offscreen
- `CPU` open
  - stats grid readable in plain language
  - crash log fits without overlapping controls
- `Save / Load` open
  - name field, save action, and saved entries fit without crowding
  - saved-entry summary copy and actions stay visually separated
  - tapping the stage dismisses the pane

## Arrangement overlays
- Drums mixer open
  - header stays single-layer and readable
  - controls start below header
  - close/mute/solo row does not collide with title
  - first control card fits fully inside the visible overlay height
- Note editor open
  - textarea visible immediately
  - close action reachable
  - pane still feels attached to arrangement stage

## Drum editor
- Drum editor home
  - no empty band above the sequencer
  - floating `Arrangement` and `Kits` buttons do not push the grid down
  - all 3 lanes visible
- Drum editor with lane FX open
  - pane width feels balanced against visible sequencer brim
  - header does not overlap actions
  - first controls visible without immediate scroll
- Drum editor with kits open
  - kit choices fit the viewport
  - close action stays reachable

## Interaction sanity
- Arrangement horizontal scroll still works with rail closed and open
- Arrangement vertical scroll still works with rail closed
- Linked copies show distinct master/copy states before editing
- Editing a linked copy detaches it into a unique loop
- Changing the drum kit updates all drum loops, not just the current loop
- Swipe-dismiss works for mixer, note, and lane FX panes
- No text selection appears while dragging on sequencer surfaces
- No zooming or page bounce in the app shell
