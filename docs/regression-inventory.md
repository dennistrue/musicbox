# Musicbox Regression Inventory

## Product surfaces
- Portrait phone rotate gate
- Arrangement master view
- Drum loop editor
- Global right rail
- Global panes: `MSTR`, `Tempo`, `CPU`, `Save/Load`
- Arrangement overlays: drums mixer, note editor
- Drum editor overlays: lane FX, kit selector

## Core state and persistence
- Restore workstation state from autosave local storage
- Restore legacy single-pattern state into arrangement loop 1
- Persist full workstation state after edits
- Save named arrangements
- Load named arrangements
- Delete named arrangements
- Preserve arrangement loops, notes, mixer settings, lane FX, kit choice, meter, tempo, master volume, and master balance across reload/load
- Preserve metronome volume across autosave and named arrangement saves

## Arrangement interactions
- Render 16 bars total
- Show roughly 8 bars in-frame by default
- Horizontal scroll across bars 1-16
- Vertical scroll across visible instrument lanes
- Drums lane row
- Song notes lane row
- Six placeholder/dummy instrument lanes
- Current arrangement playhead highlight
- Selected arrangement cell highlight
- Long-press a drum loop to select it
- Tap empty drum cell while a loop is selected to copy the selected loop reference
- Copied drum loops initially remain linked to their family root
- Linked drum loops show `master` / `copy` / `unique` visual states
- Editing a linked copy detaches it into a unique loop with a new family color
- Drag a selected drum loop to move it
- Move into occupied drum cell shifts subsequent cells right
- Trash selected loop family from the arrangement everywhere
- Tap filled drum cell with no selected loop opens drum editor
- Tap empty drum cell with no selected loop creates a new loop and opens drum editor
- Drum kit changes apply globally across all drum loops
- New drum loops inherit the currently selected global drum kit
- Tap note cell opens note editor
- Edit and persist note text
- Open drums arrangement mixer from lane icon

## Arrangement transport
- Play arrangement traversal across bars
- Stop arrangement traversal
- Arrangement playback uses arrangement tempo and meter
- Arrangement playback is distinct from drum loop preview playback
- Arrangement output metering and clipping indication
- Arrangement spectrum monitoring

## Arrangement mixer
- Open mixer overlay
- Close mixer overlay by button
- Close mixer overlay by scrim
- Close mixer overlay by swipe-left
- Lane level
- Lane balance
- Lane EQ: low, mid, high
- Lane compression
- Lane mute
- Lane solo
- Live lane level meter

## Drum editor interactions
- Return from editor to arrangement
- Open kit selector
- Change kit
- Clear current loop
- Tap step toggles it
- Drag across steps paints them
- Keyboard toggle still works where supported
- `4/4` and `3/4` active-step behavior
- Current preview playhead highlight
- Lane icon opens FX overlay

## Drum lane FX
- Open/close FX overlay
- Close by swipe-left
- Close by scrim
- Per-lane mute
- Per-lane solo
- Reset lane FX
- Volume
- Pitch
- Sample cut
- EQ: low, mid, high
- Drive: type + amount
- Delay: type + mix + feedback + time
- Reverb: type + mix + room size

## Global right rail
- Play/stop button
- Rail icons remain centered and proportionate in the compact rail
- `MSTR` icon ring reacts to output level
- `MSTR` ring turns clipping-red
- Tempo icon pulses with beat
- Tempo icon shows BPM and meter
- Tempo icon keeps BPM and meter copy inside the compact button bounds
- CPU icon reflects headroom state
- Save/Load icon opens arrangement persistence pane
- Tapping the stage dismisses an open global pane
- Global panes slide out as opaque/tinted surfaces instead of transparent overlays

## Master pane
- Open/close master pane
- Output meter
- Clip indicator
- Master volume slider
- Master balance slider
- 16-band spectrum monitor
- Peak-hold lines

## Tempo pane
- Open/close tempo pane
- Tempo slider
- Metronome volume slider
- Meter toggle
- Beat hero pulse while transport is playing
- Tap tempo
- Metronome toggle

## CPU / headroom pane
- Open/close performance pane
- Headroom score
- Headroom status
- Frame timing stat
- Scheduler jitter stat
- Render cost stat
- FX count
- Audio-node estimate
- Peak output
- Crash log list
- Clear crash log

## Crash logging
- Capture `window.onerror`
- Capture `unhandledrejection`
- Persist crash log locally
- Include recent action breadcrumbs in crash entries

## Install/runtime shell
- Viewport zoom disabled
- Interactive shell suppresses accidental text selection
- Landscape-first mobile shell
- No page overflow in active landscape layout
- Build badge visible

## High-risk regression areas
- Playback continuity while editing
- Swipe-to-dismiss overlays
- Touch drag-paint vs tap toggle
- Arrangement long-press selection vs horizontal/vertical scrolling
- Linked-loop copy-on-write detach behavior
- Save/load round-trip integrity
- Low-height readability of save/load cards
- Low-height mixer first-card fit inside the visible overlay
- Low-height tempo-ring copy staying within the compact rail button
- Legacy restore migration
- Metering/spectrum/headroom telemetry staying live without destabilizing audio
- Pure full-system audio render harness for regression items 101-107
- Visual-plus-audio smoke on the simulated browser staying stable as the shell changes
