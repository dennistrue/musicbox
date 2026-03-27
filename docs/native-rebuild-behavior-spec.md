# Musicbox Native Rebuild Behavior Spec

This document captures the current behavior-and-sound specification from the planning discussion on 2026-03-22.

Treat it as a baseline behavior contract for the fresh-start native app effort.
It is intentionally strong on product behavior, state, interaction, DSP, and regression acceptance.
It should not be treated as a locked visual-design mandate if the new native effort intentionally adopts a different design language.
The current audio implementation roadmap that supports this behavior spec lives in [native-audio-plan.md](/Users/dennistrue/musicbox/docs/native-audio-plan.md).

## Summary
Musicbox is a landscape-first mobile workstation with two permanent working modes: `Arrangement View`, where the user structures a bar-based sketch across assignable lanes, and `Instrument View`, where the user edits one reusable instrument in detail. It should feel like a compact hardware groovebox translated onto a phone screen: clean, tactile, dense, reliable under touch, and built around rhythm-first composition rather than menu-driven editing.

This spec is complete only if it preserves the current behavioral contract represented by [docs/regression-suite.md](/Users/dennistrue/musicbox/docs/regression-suite.md), [docs/regression-inventory.md](/Users/dennistrue/musicbox/docs/regression-inventory.md), and [docs/view-checklist.md](/Users/dennistrue/musicbox/docs/view-checklist.md). The numbered suite is the acceptance source of truth.

## Product Truths And Defaults
- The app is phone-landscape first. Portrait shows a rotate gate instead of the workstation.
- The arrangement starts at `16` bars and can grow up to `32`.
- The default visible horizontal window favors bars `1-8`; later bars are reached by horizontal swipe.
- Arrangement View exposes exactly `8` lane slots.
- Only `4` lane slots are visible at once in the default iPhone 14 landscape viewport.
- Lane slots are empty by default until the user assigns an instrument.
- Tapping an empty lane icon opens an instrument-selection dialog.
- Instrument View always exposes exactly three drum rows:
  `Kick`
  `Snare`
  `Hi-Hat`
- Meter is only `4/4` or `3/4`.
- In `3/4`, the full 16-step surface remains visible, but only steps `1-12` are active; steps `13-16` are visibly disabled and inert.
- Arrangement playback and loop-preview playback are separate modes.
- Starting one transport stops the other.
- Global controls overlay the arranger in Arrangement View and remain visually attached to the upper-right edge of the screen.
- Drum kit choice is global across all drum loops.
- New loops inherit the current global drum kit.

Startup defaults:
- Tempo `118`
- Master volume `100`
- Master balance `0`
- Meter `4/4`
- Metronome volume `56`
- Metronome disabled by default
- Arrangement opens in `Arrangement View`
- `Loop 1` exists on first launch
- Arrangement bar `1` contains `Loop 1`
- The initially open loop is `Loop 1`
- The initially selected cell is drums bar `1`

Starter beat in `Loop 1`:
- Kick on steps `1, 5, 9, 13`
- Snare on steps `5, 13`
- Hi-hat on steps `1, 3, 5, 7, 9, 11, 13, 15`

Normalization rules:
- Song notes are trimmed to `32` characters
- Loop names are trimmed to `32` characters
- Saved arrangement names are trimmed to `40` characters
- Blank arrangement names normalize to `Arrangement N`
- Same-name saves overwrite the existing arrangement with that name
- Reload should restore current view, current open loop, and current selected arrangement bar when that state is valid

## Visual Language And Motion
The app should feel like a boutique portable sketchpad, not a generic control panel.
- Background: pale cream and sand tones, soft radial blooms, faint grid texture.
- Surfaces: frosted glass-over-paper cards with rounded corners, soft borders, blur, and restrained shadows.
- Accent palette: warm orange, amber, teal, lagoon, mint, rose, and muted violet.
- Typography: compact, legible, modern, slightly hardware-like. Small uppercase labels and bold numeric values.
- Build badge: always visible, visually demoted, never a focal point.

Motion rules:
- Global rail panes slide out from the right rail and feel attached to it.
- Stage panes slide over the stage and leave visible context behind them.
- Stage scrims are pale and misty, not dark blackout sheets.
- Pane open/close should feel fast and crisp, around `180ms` of noticeable motion.
- Tempo pulse animates only while transport is running.
- Selection changes should be immediate, not dramatic.
- Current-step and current-bar highlights must be obvious without becoming strobe-like.

Low-height landscape rules:
- Target baseline is iPhone 14 landscape.
- The right rail stays compact and visually secondary to the stage.
- Tempo-ring BPM and meter text must stay fully inside the compact ring button.
- The arrangement mixer’s first control card must fit completely in the visible pane.
- The drum editor toolbar must not overlap the grid or push it downward.
- All three drum rows must remain visible together.
- Save/load cards must remain readable, with clear separation between summary text and actions.

## Arrangement View
Arrangement View is the song map and the app’s home surface.

### Layout
- The arranger fills the main view rather than sitting as a narrow inset card.
- A compact vertical control stack overlays the arranger near the upper-right edge, similar to the way FaceTime controls sit on top of live content.
- The arrangement stage supports horizontal and vertical scrolling.
- Horizontal scroll moves fluidly through bars `1-16` by default and later through any added bars up to `32`.
- Vertical scroll moves through the `8` lane slots, with `4` visible at once in the baseline viewport.
- The right side should hint that content continues beneath the control overlay rather than pretending the arrangement ends at the controls.
- Arrangement scroll should feel like direct swiping across one continuous surface, not page stepping.

### Lanes
- All `8` arrangement lanes start empty.
- An empty lane shows a compact lane icon affordance and empty section cells.
- Tapping the empty lane icon opens a selection dialog for assigning the lane.
- Assigned lanes keep their instrument icon, short label, and tint.
- Empty sections should remain structurally visible, not hidden, so the arranger still reads as a grid before content is added.

### Arrangement Interaction Model
- Tap an empty lane icon: open lane assignment.
- Tap a section in an assigned lane: select that section.
- Horizontal scroll exposes bars beyond the first `8`.
- Vertical scroll exposes the lower lane slots beyond the first `4`.
- A tall `+` bar on the right side of the arranger indicates that the arrangement can extend beyond the default `16` bars, up to `32`.

### Linked Loop Family Rules
These are core product semantics.
- Copying creates a new loop object, not a second reference to the same id.
- The copied loop initially joins the same family as the source.
- Editing a family root updates all linked members of that family.
- Editing a linked copy detaches only that copy into a new unique family with a new family color.
- Deleting a linked copy removes only that copy.
- Deleting a family root removes the whole family from the arrangement everywhere.
- Loop-family identity and visual state must survive save/load and reload.
- Orphaned loops should not linger invisibly once an operation completes.

### Arrangement Sliding Pane: Drums Mixer
This pane opens from the drums lane header and feels like a channel strip attached to the stage.
- It slides over the stage, not from the rail.
- It leaves enough of the arrangement visible to preserve context.
- It uses the drums lane tint.
- It includes a swipe handle.
- It closes by `Close`, scrim tap, or left swipe.

Content:
- Lane identity
- `Mute`
- `Solo`
- `Close`
- Live lane meter card
- Lane state text:
  `Live`
  `Muted`
  `Solo focus`
- Controls:
  `Level`
  `Balance`
  `Compression`
  `Low`
  `Mid`
  `High`

### Arrangement Sliding Pane: Song Note Editor
This pane opens from a note bar and stays stage-attached.
- It includes note identity, bar label, short helper copy, and a multiline text field.
- The text field must be visible immediately.
- It closes by `Close`, scrim tap, or left swipe.
- The arrangement remains partially visible behind it.

## Instrument View
Instrument View is the focused drum-loop editor.

### Layout
- The same right global rail remains present.
- The stage becomes a three-row sequencer.
- A compact tool row sits at the top with `Back` and `Kit`.
- There must be no dead band above the step grid.
- All three rows remain visible in low-height landscape.

### Drum Rows
Each row contains:
- A lane meta button
- A 16-step grid

Lane meta content:
- Drum icon
- Short code and full name
- FX-active indicator if the lane is not dry
- Mute/solo badge if engaged

If one lane FX pane is open:
- That row becomes foregrounded
- Other rows may soften slightly
- The row and pane should feel visually linked

### Step Grid
- Each step is a compact rounded button labeled `1-16`
- Active steps are lane-colored
- The current preview step gets a strong outline
- Beat structure is visible through divider styling
- In `4/4`, dividers read in groups of 4
- In `3/4`, dividers read in groups of 3
- Steps `13-16` remain visible in `3/4` but are disabled

### Instrument Interaction Model
- Tap a step: toggle it
- Drag across steps in the same row: paint a consistent on/off value
- Keyboard `Enter` or `Space` toggles a focused step where keyboard input exists
- Press `Back`: return to Arrangement View
- Press `Kit`: open the kit selector
- Press a lane header: open that lane’s FX pane
- Press global play: preview only the current loop

Drag-paint calibration:
- Painting commits after about `10px` of movement
- Drag paint only applies within the originating drum row
- Disabled `3/4` steps ignore paint
- Once a drag-paint gesture has committed, the later release must not also fire a click toggle

Continuity rules:
- Step edits during playback must not restart the transport
- FX changes during playback must take effect live
- Lane mute/solo changes during playback must take effect live
- Global tempo and meter changes must affect live timing without destabilizing playback

### Instrument Sliding Pane: Lane FX
This is the densest stage-attached pane in the app.
- It opens from a lane meta button
- It slides over the stage while leaving a visible sequencer brim
- It uses the active drum lane tint
- It includes a swipe handle
- It closes by `Close`, scrim tap, or left swipe

Header:
- Drum icon
- Drum name
- `FX On` or `Dry`

Actions:
- `Mute`
- `Solo`
- `Reset`
- `Close`

Sections:
- `Level and tuning`
  `Level`
  `Pitch`
  `Cut`
- `Three-band EQ`
  `Low`
  `Mid`
  `High`
- `Drive`
  `Warm`
  `Crunch`
  `Fuzz`
  amount
- `Delay`
  `Tight`
  `Tape`
  `Dub`
  `Mix`
  `Feedback`
  `1/16`
  `1/8`
  `3/16`
- `Reverb`
  `Room`
  `Plate`
  `Hall`
  `Mix`
  `Room size`

Behavior:
- `Reset` restores that lane to dry defaults only
- Pane controls should be immediately touchable and visually compact
- The first controls should be visible without instant scrolling in low-height landscape

### Kit Selector
This is a compact stage overlay.
- It opens from `Kit`
- It includes `Clear` and `Close`
- It lists exactly two factory kits:
  `Loft Acoustic`
  `Neon Circuit`
- The active kit is visibly selected
- One tap selects a new kit and closes the chooser

Behavior:
- `Clear` wipes only the current loop pattern
- Choosing a kit updates every drum loop in the workstation
- Newly created loops inherit that kit

## Global Controls
The right rail is the permanent control spine.

### Shared Rail Composition
Top to bottom:
- `Play / Stop`
- `MSTR`
- `Tempo`
- `CPU`
- `Save / Load`

The rail should stay narrow, thumb-reachable, and visually stable.

### Play / Stop
This is view-dependent.

In Arrangement View:
- Plays or stops arrangement traversal
- Current-bar highlight advances through bars `1-16`
- Playback wraps from `16` back to `1`

In Instrument View:
- Plays or stops live preview of the open loop
- Current preview step highlights in the grid

Shared behavior:
- Starting arrangement playback stops loop preview
- Starting loop preview stops arrangement playback
- The user should always feel the button controls the visible working surface

### Master Control
Global in both views.
- Ring reflects actual output level
- Ring turns clip-red when clipping has recently occurred
- Opens a rail pane, not a stage pane

Pane content:
- Output meter
- Clip indicator
- Master volume
- Master balance
- 16-band spectrum
- Peak-hold lines

View difference:
- Same pane in both views
- Always reports on the currently active transport

### Tempo Control
Global in both views.
- Ring always shows BPM and meter
- Ring pulses only while transport is playing
- Ring remains visually idle while stopped

Pane content:
- BPM/meter hero
- `Tap tempo`
- Metronome toggle
- Tempo slider
- Metronome volume slider
- Meter toggle

Tap tempo contract:
- Uses taps from the last `2500ms`
- Requires at least two taps
- Averages intervals
- Clamps to `60-180 BPM`

Metronome contract:
- Audible only while enabled and transport is playing
- Follows whichever transport is active
- Beat `1` is accented
- Enabled state persists locally
- Metronome volume persists in workstation state and named saves

### CPU / Headroom Control
This is a user-facing diagnostics pane, not hidden dev tooling.
- Rail button shows a numeric headroom score
- Ring color communicates `safe`, `caution`, or `hot`

Pane content:
- Headroom score
- Headroom status
- Plain-language helper copy
- Metrics:
  `Screen draw`
  `Timing drift`
  `Loop render`
  `Active FX`
  `Audio graph`
  `Peak output`
- Crash log list
- `Clear` crash log

View difference:
- Same pane in both views
- Always reports on the active transport
- In Arrangement View, loop render cost is especially meaningful because loop bars are prerendered objects

Crash pane retention rules:
- Crash list stores newest first
- Retain at most `24` crash records
- Show the latest `4` in the pane
- Each crash record includes recent breadcrumbs
- Breadcrumb history stored into each crash is capped to the latest `12`

### Save / Load Control
This pane saves and restores the entire workstation.
- It opens from the rail in either view
- It includes name field, `Save arrangement`, and save list
- Each save card shows:
  name
  updated time
  `Load`
  `Delete`

Behavior:
- Saving in either view saves the same full workstation object
- Loading stops any active transport before restoring
- Blank names normalize to `Arrangement N`
- Saving with an existing name overwrites only that named arrangement
- Save cards must remain readable in low-height landscape

### Pane Behavior Shared By All Rail Panes
- Only one global rail pane can be open at a time
- Tapping the main stage dismisses the active rail pane
- Global panes should read as more opaque and self-contained than stage panes
- They must feel like short slide-outs from the rail rather than floating popovers

## Persistence, Recovery, Diagnostics, And Shell Behavior
These are visible behaviors and must not be treated as optional implementation detail.

### Autosave And Named Saves
- Ordinary edits autosave the full workstation
- Reload restores the autosaved workstation
- Named saves persist the entire workstation
- Saves preserve:
  arrangement bars
  song notes
  loop content
  loop families and linked states
  arrangement mixer state
  drum FX and lane mute/solo
  drum kit choice
  tempo
  meter
  master volume
  master balance
  metronome volume
  selected/open loop and valid current view

### Recovery And Migration
- Legacy single-pattern data restores into arrangement bar `1` as an imported loop instead of being discarded
- Restored workstations normalize to one preferred/global drum kit across all loops
- Metronome enabled state persists separately from the workstation snapshot
- Crash records persist locally

### Crash Logging And Breadcrumbs
- Capture runtime errors
- Capture rejected promises
- Persist crash log locally
- Include recent action breadcrumbs such as play/stop, save/load, metronome changes, and tap tempo
- Crash logging must never destabilize the main shell

### Shell Rules
- Portrait shows rotate gate only
- No active workstation controls should remain exposed behind the gate
- Zoom is disabled
- Page bounce is suppressed
- Text selection is suppressed across interactive music surfaces
- On compatible devices, the app should prefer landscape orientation where possible

## DSP And Sound Design Specification
The sound should feel musical, lively, and slightly characterful, not sterile.

## Transport Sound Model
There are two audible modes that must remain sonically aligned.
- `Arrangement playback`: reusable loop objects rendered as one-bar buffers and sequenced across bars
- `Instrument preview`: the open loop played live, hit by hit, through its per-lane processing

The user should hear them as the same loop identity in two contexts, not as two different engines.

## Gain, Pan, Timing, And Core Mappings
- Volume `0-100` maps from roughly `-24dB` to `0dB`
- Volume `100-150` maps from `0dB` to roughly `+6dB`
- Master balance and arrangement balance map to stereo pan from full left to full right
- Pitch uses semitone playback-rate transposition: `2^(semitones/12)`
- Sample cut is literal playback truncation after pitch-adjusted duration
- One step duration is `60 / tempo / 4`
- In `4/4`, loop preview runs 16 active steps
- In `3/4`, loop preview runs 12 active steps

Live hit-gain feel:
- Kick and snare preview hits should feel firmer, around the current `0.7` live-gain feel
- Hi-hat should sit lighter, around the current `0.48` live-gain feel

## Drive
Drive types must be audibly distinct.

### Warm
- Softest mode
- Use a biased soft clip, such as `tanh`
- Slight nonlinear bloom before clipping
- Normalize afterward
- Tone target is fuller body, mild saturation, almost analog-like rounding
- Post-drive tone is the brightest of the three, around the current `6.4kHz` feel

### Crunch
- More assertive mid attack
- Use a medium-hard transfer such as `atan`
- More transient bite than Warm
- Tone target is snappier and more percussive
- Post-drive tone sits lower than Warm, around the current `4.9kHz` feel

### Fuzz
- Wildest and most synthetic
- Use harder clipping followed by a musical reshape, such as clip then sine-like transfer
- Tone target is obvious harmonic density and aggressive character
- Post-drive tone is darkest of the three, around the current `3.6kHz` feel

Shared drive rules:
- Oversample the nonlinear stage, matching the current 4x character target
- Apply post-drive tone shaping
- Apply makeup gain after drive
- Keep output bounded at extreme settings
- Snare should tolerate the strongest drive, kick next, hi-hat the least

Current balancing target by drum:
- Snare supports the hottest drive ceiling
- Kick supports slightly less
- Hi-hat supports the most restrained drive ceiling

## EQ
Broad and musical, not surgical.
- Low shelf for weight
- Mid bell for presence
- High shelf for brightness
- Strong enough to matter, but intended for shaping rather than repair

## Delay
Character delay with tempo sync.

### Tight
- Brightest repeats
- Shortest-feeling repeat color
- Cleanest rhythmic support
- Current tone target around `6.4kHz`

### Tape
- Darker repeats
- More bloom
- Softer, more atmospheric
- Current tone target around `3.8kHz`

### Dub
- Darkest and wettest
- Longest-feeling tail
- Most dramatic motion without runaway instability
- Current tone target around `2.6kHz`

Delay rules:
- Time choices are `1/16`, `1/8`, `3/16`
- Mix should rise nonlinearly so low settings stay subtle
- Feedback must remain capped below self-oscillation
- Tone filtering belongs in the feedback loop
- Kick delay send is slightly trimmed
- Hi-hat delay send is also slightly trimmed
- Snare is the most permissive wet-delay lane

## Reverb
Procedural, light, and musically shaped.

### Room
- Tightest and shortest
- Best for glue
- Base tail around the current `1.25s` feel

### Plate
- Brighter and denser
- Slight sheen
- Base tail around the current `1.8s` feel

### Hall
- Longest and most diffuse
- Strongest bloom
- Base tail around the current `2.7s` feel

Reverb rules:
- Use generated structure rather than relying only on fixed impulse assets
- Include early reflections
- Use seeded noise and shaped decay to keep the tail alive
- Room size should scale both tail length and pre-delay
- Current room-size feel spans roughly from tight small-space behavior to about `1.48x` the base body length
- Current pre-delay feel spans roughly `8-52ms`
- Kick and hi-hat receive slightly less wet send than snare

## Arrangement Playback DSP
Arrangement playback must be object-based.
- Each referenced drum loop is rendered as a full bar of audio using its current pattern, kit, per-lane FX, per-lane mix, tempo, and meter
- Those bar renders are cached until the loop’s sound signature changes
- Arrangement playback then sequences those bar objects across bars `1-16`
- The arrangement drums lane applies its own level, balance, EQ, compression, mute, solo, and metering on top

This distinction is essential to the product:
- Instrument View is loop editing
- Arrangement View is loop-object sequencing and lane mixing

## Metering, Spectrum, And Headroom
- Output meters should reflect actual peak output
- Clip state should linger long enough to read
- Spectrum is broad-band and visual, not forensic
- Peak-hold lines should decay slowly enough to remain readable
- Headroom should respond to:
  frame draw cost
  scheduler jitter
  loop render cost
  active FX count
  audio graph size
  recent clipping and peak level

## Metronome
- Simple, bright, timing-first click
- Only sounds while enabled and a transport is running
- Beat `1` is accented by higher pitch and stronger level
- Current feel target:
  bright triangle-like click
  accented beat around `1480Hz`
  non-accent beat around `1120Hz`
  very short attack
  quick decay around the current `85ms` feel
- Meter changes the accent cycle
- Enabled state persists locally
- Volume persists with the workstation

## Test And Acceptance Contract
This spec inherits the numbered regression suite as its acceptance contract. A rebuild is not complete unless it satisfies the suite in [docs/regression-suite.md](/Users/dennistrue/musicbox/docs/regression-suite.md).

### Visual Layout Validation
Must verify:
- portrait rotate gate
- no portrait overflow or hidden active controls
- dominant arrangement stage and compact rail
- bars `1-8` visible first
- bars `9-16` reachable
- vertical scroll reaches notes and placeholder lanes
- lane meta remains aligned while vertically scrolling
- drum editor has no dead band above the grid
- `Back` and `Kit` do not push down the grid
- all global panes fit cleanly
- mixer, note, FX, and kit overlays fit cleanly
- build badge stays visible and unobtrusive
- rail icons stay centered
- tempo ring text stays inside button
- mixer first card fits
- toolbar never overlaps the grid

### Arrangement Interaction Validation
Must verify:
- autosave restore
- legacy restore into bar `1`
- persistence with pane closed
- persistence with pane open
- create loop from empty bar
- open loop from filled bar
- note editing and persistence
- long-press selection
- tap-copy to empty bar
- drag-move to empty bar
- drag-move to occupied bar with shift-right
- family-root delete removes family everywhere
- selection updates after destructive actions
- invalid drags do nothing
- rapid repeated operations do not corrupt state
- arrangement playback advances and wraps
- arrangement playback remains distinct from loop preview
- arrangement playback stays live while panes are open and the stage is scrolled

### Instrument Interaction Validation
Must verify:
- return to arrangement
- kit selector open
- global kit change across all loops
- new loops inherit current kit
- clear current loop only
- tap toggle
- drag paint
- deterministic paint in both directions
- disabled `3/4` steps remain inactive
- meter switching preserves active-step behavior
- editing under playback does not restart transport
- FX pane open and close routes
- lane mute/solo persistence
- FX reset to dry defaults
- no text selection during drag
- zoom disabled

### Global Controls Validation
Must verify:
- play semantics differ correctly by view
- stage-tap dismissal of global panes
- tap tempo updates tempo cleanly
- metronome toggle and volume behavior
- crash-log clear action
- save/load readability in low-height landscape
- load restores exact snapshot and stops active transport

### Gesture Arbitration Validation
Must verify:
- arrangement long-press does not misfire during normal scroll
- long-press cancels after meaningful early movement
- drag-move suppresses accidental open
- step-paint suppresses accidental click-toggle
- swipe-dismiss ignores short taps
- vertical-first movement does not become swipe-dismiss
- pane controls do not trigger swipe-dismiss unless the swipe handle is used
- leftward swipe thresholds behave as designed

### DSP Unit Validation
Must verify:
- clamping and normalization
- dry defaults neutral
- drive neutral at zero
- warm/crunch/fuzz spectral distinction
- drive boundedness
- audible delay repeats
- feedback materially changes tail
- delay mix and feedback independent
- reverb length grows with room size
- reverb mix and size independent
- sample cut corner cases
- pitch-duration consistency
- master volume mapping
- master balance mapping
- valid event scheduling in `4/4`
- steps `13-16` ignored in `3/4`
- mid-state meter changes remain valid
- peak and clipping analysis
- spectrum and peak-hold behavior
- headroom score transitions
- crash-record serialization and cap behavior
- mute/solo routing logic
- audio-node estimate scaling

### Full-System Audio Validation
Must verify:
- full loop render non-silent and bounded
- repeated arrangement bars render consistently
- arrangement render respects master, mixer, lane FX, tempo, and meter
- stress render remains finite and bounded
- persistence round-trip preserves rendered output materially
- live edits under playback preserve continuity and meter stability
- visual-plus-audio smoke keeps playback, panes, scroll, and metering alive together

### Regression Execution Method
Every significant change should run:
- logic/state tests
- DSP tests
- build
- browser or simulator UI tests
- per-view screenshot and geometry sweep
- full-system audio render tests

The screenshot sweep should remain a hard fail for:
- tempo text escaping the compact ring button
- mixer first-card overflow
- editor toolbar overlap with the step grid

## Locked Defaults
- Landscape-first phone workflow remains intact
- Arrangement remains exactly 16 bars
- Initial viewport favors bars `1-8`
- Only drums are playable in this version
- Song Notes remain editable and persistent
- Placeholder lanes remain visible
- There are exactly two factory kits
- Global defaults remain:
  tempo `118`
  master volume `100`
  master balance `0`
  metronome volume `56`
  metronome off by default
- Bar `1` starts with `Loop 1`
- `Loop 1` starts with the current starter beat
- Loop copies use linked-family copy-on-write semantics
- Kit changes are global across all drum loops
- The numbered regression suite remains the acceptance source of truth
