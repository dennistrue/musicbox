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
4. `implemented` Arrangement home shows a compact right rail and a dominant main stage with correct width ratio.
5. `implemented` Arrangement horizontal scroll exposes bars `1-8` first and can reach bars `9-16`.
6. `implemented` Arrangement horizontal scroll clamps correctly at both ends and does not reveal broken empty gutters.
7. `implemented` Arrangement vertical scroll reaches all dummy lanes and the notes lane.
8. `implemented` Arrangement lane meta remains aligned with scrolled content during vertical scrolling.
9. `implemented` Drum editor home uses the stage vertically with no oversized empty band above the grid.
10. `implemented` Drum editor floating `Arrangement` and `Kits` controls do not push the sequencer grid downward.
11. `implemented` `MSTR` pane opens without page overflow.
12. `implemented` `MSTR` pane header, meter, sliders, and spectrum do not overlap.
13. `implemented` `Tempo` pane opens without page overflow.
14. `implemented` `Tempo` pane hero card, meter toggles, and slider fit without clipping or oversized title chrome.
15. `implemented` `CPU` pane opens without page overflow.
16. `implemented` `CPU` pane stats grid and crash-log section fit without collisions or truncated action buttons.
17. `implemented` `Save / Load` pane opens without page overflow.
18. `implemented` `Save / Load` pane shows field, save action, and at least one saved item without overlap.
19. `implemented` Arrangement mixer overlay opens and stays attached to the stage visually.
20. `implemented` Arrangement mixer header, action chips, and first control card do not collide.
21. `implemented` Note editor overlay opens and keeps textarea plus close action visible.
22. `implemented` Drum FX overlay opens and preserves a visible sequencer brim.
23. `implemented` Drum FX overlay header and action row do not overlap or wrap into unreadability.
24. `implemented` Kit selector opens and closes cleanly in the drum editor.
25. `implemented` Build badge remains visible but unobtrusive across arrangement, editor, and overlay states.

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
