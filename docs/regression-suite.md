# Musicbox Regression Suite

This is the numbered source of truth for regression coverage. Update this list whenever features, interactions, visuals/layout, DSP behavior, persistence, or test surfaces change.

Status key:
- `implemented`: covered by current automated tests or by a documented simulated-browser regression run in `docs/regression-runs/`
- `partial`: some coverage exists, but not at the level described
- `planned`: not yet implemented in the current framework

Supporting docs:
- [View Checklist](/Users/dennistrue/musicbox/docs/view-checklist.md)
- [Regression Inventory](/Users/dennistrue/musicbox/docs/regression-inventory.md)

Artifact note:
- The simulated screenshot sweep writes per-view geometry and scroll state to [report.json](/Users/dennistrue/musicbox/.tmp/regression-run/views/report.json) alongside the screenshots in `.tmp/regression-run/views/`.

## Views And Visual Layout
1. `implemented` Portrait rotate gate appears on phone portrait and blocks the workstation shell.
2. `implemented` Portrait rotate gate has no page overflow, no clipped artwork, and no hidden active controls behind it.
3. `implemented` Arrangement home in iPhone 14 landscape has no dead zones large enough to suggest broken composition.
4. `implemented` Arrangement home uses a full-bleed arranger surface with compact upper-right overlay controls instead of a detached side rail.
5. `implemented` Arrangement horizontal scroll exposes bars `1-8` first and then moves fluidly across later bars beyond `16` when the arrangement is extended, up to `32`.
6. `implemented` Arrangement horizontal scroll clamps correctly at both ends and does not reveal broken empty gutters.
7. `implemented` Arrangement vertical scroll reaches all `8` lane slots, with only `4` visible in the baseline viewport.
8. `implemented` Arrangement lane icons remain aligned with scrolled content during vertical scrolling.
9. `implemented` Arrangement home keeps the overlaid control stack readable without falsely implying the arranger ends beneath it.
10. `implemented` Arrangement home makes horizontal continuation beyond bar `8` and vertical continuation beyond the fourth visible lane obvious before the user scrolls, without using page indicators.
11. `implemented` Empty lanes render as assignable slots with a single plus affordance and open a lane-selection dialog from the lane icon.
12. `implemented` The extension affordance for bars beyond `16` renders as a full-height plus bar at the far-right edge of the scroll field, after the last bar with normal bar spacing rather than overlapping it or floating in the header.
13. `implemented` The lane-selection dialog dismisses by tapping outside it and does not require a dedicated close button.
14. `implemented` The pinned top bar band and left lane band soften scroll transitions with fades rather than hard clipping where content passes underneath.
15. `implemented` Overlay control panes keep labels and chips on one line without awkward word breaks in the compact layout.
16. `implemented` Once the arrangement reaches `32` bars, the extension affordance disappears and the far-right review state shows only bars `25-32`.
17. `implemented` Dragging across the arrangement surface updates horizontal and vertical shell scroll locally without moving the pinned top and left chrome.
18. `implemented` Tapping the far-right plus bar extends the arrangement from `16` to `24` to `32` bars in-session and then removes the plus bar at the ceiling.
19. `implemented` Drum editor home uses the stage vertically with no oversized empty band above the grid.
20. `implemented` Drum editor floating `Arrangement` and `Kits` controls do not push the sequencer grid downward.
21. `implemented` `MSTR` pane opens without page overflow.
22. `implemented` `MSTR` pane header, meter, sliders, and spectrum do not overlap.
23. `implemented` `Tempo` pane opens without page overflow.
24. `implemented` `Tempo` pane hero card, meter toggles, and slider fit without clipping or oversized title chrome.
25. `implemented` `CPU` pane opens without page overflow.
26. `implemented` `CPU` pane stats grid and crash-log section fit without collisions or truncated action buttons.
27. `implemented` `Save / Load` pane opens without page overflow.
28. `implemented` `Save / Load` pane shows field, save action, and at least one saved item without overlap.
29. `implemented` Arrangement mixer overlay opens and stays attached to the stage visually.
30. `implemented` Arrangement mixer header, action chips, and first control card do not collide.
31. `implemented` Note editor overlay opens and keeps textarea plus close action visible.
32. `implemented` Drum FX overlay opens and preserves a visible sequencer brim.
33. `implemented` Drum FX overlay header and action row do not overlap or wrap into unreadability.
34. `implemented` Kit selector opens and closes cleanly in the drum editor.
35. `implemented` Build badge remains visible but unobtrusive across arrangement, editor, and overlay states.
36. `implemented` Choosing an instrument from the lane-selection dialog immediately updates the lane card and arranger row styling in-session without reopening or redesigning the shell.
37. `partial` Arrangement home on narrower real-device landscape widths scales arranger and overlay metrics down proportionally instead of forcing the full iPhone 14 baseline at all sizes.
38. `partial` On iPhone, the arrangement now scrolls through a native scroll container instead of the earlier custom drag path, and pinned top/left chrome still tracks that scroll correctly on hardware, including vertical drags that begin on the pinned left band.
39. `partial` The polished native shell keeps clearer visual separation between background atmosphere, arranger surface, pinned chrome, lane cards, and the graphite control rail on hardware without washing into one pale layer.
40. `partial` On a tethered iPhone in landscape, the live shell should fill the screen edge-to-edge without black safe-area gutters, a visible left-side status-bar strip, or a root-alignment shift that shoves the arrangement baseline away from the export review geometry.
41. `implemented` The simulator-first runtime review loop boots the dedicated iPhone simulator, forces landscape, and writes raw plus rotated screenshots so orientation and root-shell mismatches can be caught before tethered-phone review.
42. `implemented` The native runtime baseline now launches at the proper `844x390` iPhone 14 landscape viewport in Simulator instead of a `480x320` compatibility-mode letterbox, so the arrangement shell and probe both render against the real phone-class canvas.
43. `implemented` On the corrected `844x390` simulator runtime, the live arrangement shell now reuses the accepted baseline metrics closely enough that the left lane band, pinned header, and overlay control spacing match the export review baseline instead of drifting at the same viewport.
44. `implemented` The compact control cluster now preserves a clearer hierarchy between the primary play button, quieter secondary rail buttons, and expanded pane surfaces while sitting more evenly centered in the landscape shell.
45. `implemented` On iPhone 14 landscape runtime, interactive arrangement content now stays inside the safe area instead of underlapping the sensor housing while the atmospheric background still fills edge-to-edge.
46. `implemented` The control-cluster pill keeps even button padding after inset changes, without the play or save buttons collapsing into the rail body.
47. `implemented` Arrangement row backgrounds and section cells now share the same corner-radius language, so the first visible section no longer clashes with the row slab behind it.
48. `implemented` Global rail panes now match the control-cluster height and use internal vertical scrolling when pane content exceeds that fixed height.
49. `implemented` The pinned top-band treatment no longer throws a bright fixed horizontal separator line across the arrangement shell during scrolling.
50. `partial` On iPhone 14 landscape runtime, the shell should feel full-screen at the left and right edges, with lane-band and rail visuals running naturally into safe-zone runoff/fades instead of reading as a clipped inset box.
51. `partial` On iPhone 14 landscape runtime, both landscape orientations keep the left assigned-lane content and the right control cluster fully clear of the sensor-housing side while leaving only a minimal mirrored edge gap instead of pulling the rail far inward.
52. `partial` The left assigned-lane edge now sits close enough to the device edge to avoid a broad gutter, and the right control cluster reads about one size step larger without losing its current edge placement.
53. `partial` The four visible runtime rows now use most of the available vertical space instead of leaving a broad unused lower band, while the left instrument side stays close to the edge without clipping.
54. `partial` When the iPhone 14 sensor housing is on the trailing side, the left lane band should still sit tight to the opposite edge instead of leaving a noticeable dead gutter, and the visible loop sections should keep enough horizontal stretch that they do not read as vertically squeezed.
55. `partial` In the trailing-unsafe landscape orientation, the left lane side should sit nearly flush to the outer edge with only a tiny remaining buffer, and the visible loop sections should read materially wider than the post-bottom-fill pass instead of approaching square proportions.
56. `partial` Assigned instrument lanes now open a compact lane-control pane with level, balance, EQ, and FX treatment that stays attached to the arrangement shell instead of becoming a full-screen modal.
57. `partial` The native review/export set now includes a first fake-data drum editor home with a compact top tool row, three visible drum rows, a 16-step grid, and the persistent right rail still present.
58. `partial` The first native drum editor now exposes a real empty-slot picker for adding pieces, and the sequencer rows stretch materially farther toward the right rail instead of stopping early.
59. `partial` In the drum editor, a full downward scroll should bring the last fixed kit slot fully into view, `Settings` should sit beside `Arrangement` in the top-left chrome, and the left-side lane headers must stay clear of the sensor housing in the landscape orientation where that unsafe edge moves left.
59. `partial` In the native drum editor, all 16 steps now remain fully visible before the rail footprint, and the kit-piece stack scrolls vertically once rows extend beyond the visible editor height, up to 8 total rows.
60. `partial` In the native drum editor, the sequencer-to-rail gap now matches the lane-header-to-sequencer gap, and the editor always shows 8 total kit-piece slots with only the first 3 occupied by default.
61. `partial` In the native drum editor, the eight-slot stack now scrolls all the way to the final placeholder rows, the rail-side gutter is tighter than the lane-side gutter, and `Kits` plus `Clear` now live inside a separate settings menu away from the control cluster.
62. `partial` In the native drum editor, the loop title should stay visually centered after the toolbar move, and `Settings -> Kits` should open a sliding top-left kit pane that feels attached to the editor without crowding the persistent right rail.
63. `partial` In the native drum editor, tapping an individual drum row should open a lane-specific controls pane with fake-data level, tone, FX, EQ, and replace/remove actions that stays attached to the left editor chrome without overwhelming the visible sequencer.
64. `partial` In the native drum editor, row headers should open lane controls without a redundant params glyph, drum steps should toggle on tap and paint consistently on drag, and a simple playhead should remain visible without overwhelming the grid.
65. `partial` In the native drum editor, the header playhead should stay centered on the matching numbered positions, while the row playhead should fully wrap the active step cell and remain clearly visible across all visible rows.
66. `partial` In the native drum editor, empty slots should keep the plus-affordance `KIT` treatment, the piece picker should use most of the available pane height without bottom clipping, and dragging lane cards should show an insertion guide while supporting both occupied-slot and empty-slot drops without corrupting step data.
67. `partial` In the native drum editor, ordinary vertical scrolling should still feel normal while the step grid remains paintable, long-press reorder should not hijack scroll, choosing a piece into an empty slot should keep that row in the exact tapped slot, dragging a filled lane onto an empty slot should land in that exact slot, and drag-near-edge auto-scroll should reveal lower targets.
68. `partial` In the native drum editor, tapping a filled lane card should still open its lane-controls pane, while lane reorder only arms after a short hold and does not suppress ordinary row-list scrolling before that hold threshold is reached.
69. `partial` In the native drum editor, vertical scrolling should also work naturally when started over the loop grid and occupied lane cards, once lane reorder is armed by the hold threshold the active lane icon should show a clear visual ring before the drag is released, and that armed state should clear again if the user releases without starting a real reorder drag.
70. `partial` In the native drum editor, the kits pane, piece picker, and lane-controls pane should dismiss cleanly by tapping outside the pane without mutating the underlying sequencer rows behind them.

## Core Features, Actions, And Gestures
26. `implemented` Restore autosaved workstation state on reload.
27. `implemented` Restore legacy single-pattern save into arrangement loop `1`.
28. `implemented` Persist full workstation after edits across a hard reload while a pane is closed.
29. `implemented` Persist full workstation after edits across a hard reload while a pane is open.
30. `implemented` Create a drum loop from an empty arrangement bar.
31. `implemented` Open an existing drum loop from a filled arrangement bar.
32. `implemented` Edit a song note from the notes lane and persist it.
33. `implemented` Long-press a drum loop to select it.
34. `implemented` Tap an empty drum bar while a loop is selected to copy it there.
35. `implemented` Drag a selected loop to an empty bar to move it there.
36. `implemented` Drag a selected loop onto an occupied bar and shift subsequent bars right.
37. `implemented` Trash a selected loop and remove that loop family everywhere in the arrangement.
38. `implemented` Long-press threshold does not accidentally trigger during ordinary horizontal scrolling.
39. `implemented` Selected-loop copy does not trigger when tapping another filled loop; it should only reselect/open as designed.
40. `implemented` Selected-loop state clears or updates correctly after delete, move, and editor open.
41. `implemented` Dragging a selected loop outside valid targets does not mutate arrangement state.
42. `implemented` Repeated rapid long-press/copy/move/delete cycles do not corrupt loop order or selected cell state.
43. `implemented` Play arrangement traversal and stop it.
44. `implemented` Arrangement playhead highlight advances correctly through bars `1-16`.
45. `implemented` Arrangement playhead wraps correctly from bar `16` to bar `1`.
46. `implemented` Arrangement playback stays distinct from drum-loop preview playback.
47. `implemented` Open drums arrangement mixer from the lane icon.
48. `implemented` Mixer controls mutate level, balance, EQ, compression, mute, and solo.
49. `implemented` Mixer mute and solo combinations behave correctly with other lanes left at defaults.
50. `implemented` Return from drum editor to arrangement.
51. `implemented` Change kits in the drum editor.
52. `implemented` Clear current loop in the drum editor.
53. `implemented` Tap a step to toggle it.
54. `implemented` Drag across steps to paint them.
55. `implemented` Drag painting from inactive-to-active and active-to-inactive behaves deterministically.
56. `implemented` Drag painting across disabled `3/4` steps does not activate steps `13-16`.
57. `implemented` Toggle `4/4` and `3/4` and keep active-step behavior correct.
58. `implemented` Editing during live playback does not restart the transport.
59. `implemented` Open lane FX from the lane icon.
60. `implemented` Close lane FX by button, scrim, and swipe-left.
61. `implemented` Lane mute and solo persist and affect playback correctly.
62. `implemented` Lane FX reset restores dry defaults.
63. `implemented` Swipe-dismiss threshold does not close panes on short taps or vertical drags.
64. `implemented` Zoom is disabled in the app shell.
65. `implemented` No text selection appears during drag interactions.
66. `implemented` Crash logging captures `window.onerror`, `unhandledrejection`, and breadcrumb context without breaking the shell.
67. `implemented` Crash log clear action removes persisted crash entries and updates the UI.
68. `implemented` Save named arrangements.
69. `implemented` Load named arrangements.
70. `implemented` Delete named arrangements.
71. `partial` In the native shell, tapping a drums section now opens the first fake-data drum editor and the `Arrangement` action returns to the arrangement shell.
72. `partial` In the native drum editor, tapping an empty kit slot opens a piece picker that fits fully in the viewport, and choosing a piece fills that slot immediately without leaving the editor.
73. `partial` In the native drum editor, the lane-controls pane can replace or remove the active piece without corrupting the remaining slot order.
74. `partial` In the native drum editor, dragging a lane card onto another row or empty slot reorders the fixed 8-slot kit stack while preserving per-row step data, without leaving dead gaps, and with enough auto-scroll to reach lower empty targets.
75. `partial` The native drum editor now has direct preview coverage for default, kits, piece-picker, and lane-controls states so layout regressions can be caught without depending only on the simulator route.
71. `implemented` Save/load round-trip preserves arrangement bars, notes, mixer state, lane FX, kit, meter, tempo, master volume, and master balance.
72. `implemented` Save/load round-trip preserves selected loop color families and loop reuse relationships.
73. `implemented` Empty or whitespace-only arrangement names are handled predictably.
74. `implemented` Saving with an existing name overwrites only the intended saved arrangement.
75. `implemented` Loading while the current draft is heavily edited restores the saved snapshot exactly.

## DSP Unit Tests
76. `implemented` Clamp and normalize lane FX into safe ranges.
77. `implemented` Dry default lane FX state is neutral.
78. `implemented` Drive type is neutral at zero drive.
79. `implemented` Drive adds harmonic content instead of only reducing level.
80. `implemented` Each drive type produces distinct overtone distributions under the same input tone.
81. `implemented` Drive output remains bounded and does not explode peak level at extreme settings.
82. `implemented` Delay kernel produces audible repeats.
83. `implemented` Delay feedback changes tail length materially.
84. `implemented` Delay mix and feedback are independently effective across low, medium, and max settings.
85. `implemented` Reverb kernel gets longer with room size.
86. `implemented` Reverb mix and room size are independently effective across low, medium, and max settings.
87. `implemented` Sample cut helper computes expected durations.
88. `implemented` Sample cut at `0`, `1`, `50`, and `100` percent behaves correctly, including corner clamping.
89. `implemented` Pitch changes playback duration and playback rate consistently with sample cut.
90. `implemented` Master volume helper produces expected gain scaling.
91. `implemented` Master balance helper maps center, hard left, and hard right correctly.
92. `implemented` Event builder schedules 4/4 steps correctly.
93. `implemented` Event builder ignores steps `13-16` in `3/4`.
94. `implemented` Meter change mid-state does not create illegal event windows or out-of-range step scheduling.
95. `implemented` Peak/clipping analysis from channel data behaves correctly.
96. `implemented` Spectrum-band and peak-hold helpers behave correctly on representative inputs.
97. `implemented` Headroom scoring reacts correctly to safe, caution, and hot timing/load inputs.
98. `implemented` Crash-record helpers serialize, restore, and cap retained entries correctly.
99. `implemented` Lane mute/solo audibility logic handles key mute/solo routing cases.
100. `implemented` Arrangement audio-node estimate stays stable for identical state and increases predictably with added load.

## Full-System Audio Tests
101. `implemented` Full drum-loop offline render with kick, snare, hat, lane FX, and master controls produces non-silent output and expected peak envelope.
102. `implemented` Full arrangement offline render with reused loop references across multiple bars produces consistent repeated audio and correct bar traversal.
103. `implemented` Full arrangement render with master volume, master balance, mixer EQ/compression, lane FX, and transport meter settings preserves audibility and channel balance within expected bounds.
104. `implemented` Stress render with maximum practical bells and whistles enabled at once: active kick/snare/hat pattern, non-zero FX on all lanes, master balance offset, arrangement mixer tweaks, arrangement traversal, and note/mixer/UI state persisted around it.
105. `implemented` Stress render above asserts no NaN/Infinity samples, bounded peak level, non-zero tail energy, and measurable harmonic/spectral change versus the dry baseline.
106. `implemented` Full-system persistence round-trip saves a complex arrangement, reloads it, renders again, and keeps render metrics materially equivalent.
107. `implemented` Full-system live-edit continuity under playback preserves scheduler continuity and stable output metering while steps, FX, and mixer settings change.
108. `implemented` Full-system visual-plus-audio smoke keeps metering, playback, scroll, and pane state live together without breaking the shell.

## Rail And Linked-Loop Polish
109. `implemented` Global rail icons stay visually centered and proportionate inside the compact right rail.
110. `implemented` Opening a global rail tool renders an opaque/tinted pane surface with slide-out animation instead of a transparent pop.
111. `implemented` Tapping the main stage dismisses an open global rail pane.
112. `implemented` Tempo pulse visuals remain idle while transport is stopped and only pulse during playback.
113. `implemented` Repeated tap-tempo presses update the arrangement tempo from the tempo pane.
114. `implemented` Tempo pane exposes a metronome toggle that flips cleanly between on and off states.
115. `implemented` Linked drum loop references show distinct `master`, `copy`, and `unique` visual states in the arrangement grid.
116. `implemented` Editing a linked drum copy detaches it into a unique loop with a new color family while the source family remains linked.
117. `implemented` Save/load cards remain readable in low-height landscape with separated summary copy and action rows.
118. `implemented` Changing the drum kit updates every drum loop in the workstation and new drum loops inherit the current global drum kit.
119. `implemented` Metronome volume persists through autosave and named arrangement save/load snapshots.
120. `implemented` Tempo-rail BPM and meter copy remain fully inside the compact ring button in low-height landscape.
121. `implemented` The arrangement mixer’s first control card fits entirely inside the visible overlay grid in low-height landscape.
122. `implemented` The per-view screenshot sweep fails automatically when tempo-rail copy escapes button bounds, the mixer first card overflows, or the editor toolbar overlaps the grid.
