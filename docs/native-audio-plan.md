# Musicbox Native Audio V1 Plan

This document turns the audio-architecture discussion into an implementation roadmap for the native iOS rebuild.

It is intentionally practical and plain-language.
It should guide the first audio milestones without forcing premature decisions on later instruments.

## Purpose
- Define the first audio architecture for Musicbox native.
- Keep the plan musician-friendly rather than engineer-heavy.
- Make room for future instruments, recording, sampling, and looping.
- Avoid custom DSP work unless it clearly earns its keep.

## Non-Goals
- This is not a final forever architecture.
- This does not commit Musicbox to AUv3 plugin hosting.
- This does not require building custom synths or effects immediately.
- This does not lock the final Juno implementation yet.

## Decisions Already Made

### Core Engine
- Start with one unified engine.
- Use Apple's native audio stack first.
- The baseline assumption is `AVAudioEngine` plus Apple audio units and sampler support.

Plain-language meaning:
- One audio machine runs the app at first.
- We are not splitting playback and background rendering into separate engines yet.
- If that later becomes necessary, it can be added as an optimization step rather than as the starting point.

### Caching
- Start with memory cache first.
- Do not commit to disk cache yet.

Plain-language meaning:
- When Musicbox has already baked a section or loop, keep that baked result in memory for reuse.
- Do not introduce file-cache management until there is a real need for it.

### Playback Strategy
- Editing should stay live.
- Arrangement playback should reuse cached audio where practical.
- Leaving an edit flow should be allowed to trigger a background re-render of the edited section.
- While editing one instrument or section, the user should be able to hear the rest of the arrangement or solo the edited target.

Plain-language meaning:
- While shaping one instrument or section, the user should hear the current live sound.
- The rest of the arrangement can be played from already-baked audio so playback stays efficient.
- When the user steps out of editing, that section can quietly "freeze" into a fresh cached version.
- Edit mode must support both:
  - hearing the section in arrangement context
  - isolating it through solo-style monitoring when desired

### Effects Strategy
- Use Apple-ready effects first where they are good enough.
- If Apple is clearly not enough, AudioKit is the first fallback layer.
- Superpowered is out for now.

Implication:
- Reverb, delay, EQ, distortion/drive, sampler playback, and likely dynamics processing should be attempted with Apple-native units first.
- If a later effect or instrument needs more character or flexibility, look to AudioKit before considering heavier external SDKs.

### AUv3 Hosting
- Do not make Musicbox a third-party AUv3 host in v1.
- Keep the option open for later.

Implication:
- Musicbox should not depend on outside plugin apps to function.
- A later spike may explore hosting something like `Synth One J6`, but that is not the product foundation.

### Drum Strategy
- Drums are hybrid.
- The first version is sample-first with shaping.

Plain-language meaning:
- Drum sounds will mostly come from samples.
- Musicbox will still shape them musically with tuning, filtering, drive, envelope/cut, and effects.
- We are not building a custom drum synth as the starting point.

### Juno Strategy
- Keep all three Juno paths alive on the roadmap:
  - run a `Synth One J6` hosting evaluation spike later
  - build a sampled preset instrument
  - build a preset-first synth path
- Do not choose the final Juno path yet.

Why:
- Juno is important to the product.
- Samples alone may be acceptable as a temporary step, but they are unlikely to be the ideal long-term answer.
- A direct comparison spike is a better decision tool than abstract discussion.

### Instrument Philosophy
- Musicbox should be preset-first.
- It should not assume the user wants deep synthesis programming.

Implication:
- Instruments should sound good out of the box.
- Parameter surfaces can stay compact and musical.
- "Knob-twisting" depth can remain secondary to strong presets and simple macro shaping.

### Sample Sourcing Policy
- For now, open/free sample libraries are acceptable for testing and private use.
- Use clearly licensed sources whenever possible.
- Do not load a giant permanent sample corpus up front.
- Evaluate libraries instrument by instrument when each lane is built.
- If the app later moves toward distribution, any risky libraries can be disabled or replaced.

Working policy:
- Prefer `CC0`, `Public Domain`, or clearly redistributable sources where available.
- Keep a note of sources used per instrument so they can be swapped later if needed.

### Supported Source Formats
- Plain audio files are acceptable and useful.
- Structured sampler formats are also useful when we want mapped instruments and presets.

Practical split:
- `wav`, `aiff`, and `caf` are good for drums, one-shots, recorded material, voice clips, and loop content.
- `sf2`, `sfz`, `dls`, Apple sampler presets, and similar formats are useful when we want reusable preset instruments.

### Recording Future
- The architecture should leave room for:
  - voice module
  - sampler
  - looper
  - microphone recording

Implication:
- Do not make early engine choices that assume playback-only forever.
- Keep the core app responsible for recording features rather than planning around plugin-host recording.

### Gain Staging Philosophy
- Internal gain staging should be carefully managed.
- The user-facing experience should stay musical and simple.
- Avoid heavy hidden auto-mixing behavior that changes the user's intended balance.

Practical rule:
- The engine should know when lanes or the master get hot or clip.
- The UI should communicate simple hotness at meaningful points in the chain instead of exposing detailed engineering meters everywhere.
- A small status treatment is enough:
  - `green`: healthy
  - `orange`: borderline / hot
  - `red`: clipping
- The app should preserve user-set gain relationships rather than constantly auto-correcting them.
- Defaults, sensible headroom, and a final output safety net should do most of the protection work.

Practical signal-flow example:
- `Kick lane` -> `kick shaping/fx` -> `drum instrument bus` -> `arrangement bus` -> `master`
- The kick sample should start with built-in headroom rather than near full scale.
- Each stage should expose a simple hotness state so the user can see where the signal is getting risky.
- Example:
  - kick source healthy: `green`
  - after drive/EQ: `orange`
  - drum instrument bus: `orange`
  - arrangement bus: `orange`
  - master: `red` only if the full mix actually clips
- This gives the user a readable mental model of the chain without forcing full engineer-style metering.

## Preferred Technology Stack

### First Layer: Apple Native
- `AVAudioEngine`
- Apple audio units for common effects
- `AVAudioUnitSampler` and related sampler-loading support
- Native mixers, taps, meters, and rendering support

Use this first for:
- transport and routing
- sample playback
- sampler-backed preset instruments
- basic effects
- metering/analysis
- offline or manual rendering when caching is introduced

### Second Layer: AudioKit
- Use when Apple-native tools are clearly not enough.

Most likely reasons:
- synth building blocks
- more characterful modulation effects such as chorus
- musical instrument layers that would be expensive to build from scratch

### Deferred / Not In V1 Foundation
- third-party AUv3 plugin hosting
- Superpowered
- large custom DSP effort
- custom drum synth as the default drum engine

## Candidate Free / Open Sample Sources

These are candidates to evaluate instrument by instrument rather than bulk-import immediately.

### Good First Candidates
- `VCSL`
- `Virtuosity Drums`
- `SFZ Instruments` catalog entries with clear open licenses

### Use With Caution
- Libraries that are "free" but unclear about redistribution
- Libraries that restrict repackaging as sampler content

### Practical Policy
- Keep a simple source ledger for each instrument:
  - source name
  - license type
  - redistribution status
  - attribution requirement
  - whether the source is test-only
  - intended use
  - whether it is safe for future distribution

## First Audio Milestones

### Milestone A: Audio Foundations
Goal:
- Stand up the unified engine and prove the app can play sound cleanly.

In scope:
- audio session setup
- master output path
- one basic sample player path
- simple transport timing foundation
- master meter / clip awareness
- basic lane/bus/master hotness state plumbing for future UI

Not yet:
- arrangement caching
- instrument editor audio
- recording
- polished effects

### Milestone B: Drum Lane V1
Goal:
- Make the first real instrument playable.

In scope:
- sample-first drum playback
- per-hit tuning/cut/shaping
- kit loading from plain sample files
- simple per-lane mute/solo
- live preview playback for the drum editor
- edit-in-context monitoring so the edited target can be heard with the rest of the arrangement, or isolated when soloed

Not yet:
- drum synth
- fully finished FX rack
- arrangement-level baking

### Milestone C: Arrangement Playback Hybrid
Goal:
- Let arrangement playback stay efficient while editing still feels immediate.

In scope:
- cached bar rendering in memory
- re-render edited sections when needed
- arrangement playback from cached audio where practical
- keep live auditioning for the section currently being edited

This is the milestone where the "live while editing, cached while arranging" model really becomes real.

### Milestone D: First Melodic Instrument
Goal:
- Prove the instrument strategy beyond drums.

Most likely first candidate:
- a Juno-flavored instrument

Roadmap paths to compare:
- J6 hosting evaluation spike
- sampled preset instrument
- preset-first built-in synth path

The purpose of this milestone is to learn what gives the best sound-per-effort ratio for future melodic lanes.

### Milestone E: Recording-Capable Expansion
Goal:
- leave the playback-only era behind without rebuilding the engine.

In scope later:
- sampler recording input
- voice module
- looper
- recorded audio handling and monitoring

## Juno Roadmap

Juno is important enough that it should not be treated as an afterthought.

### Path 1: J6 Hosting Spike
Use case:
- fastest way to hear a high-quality Juno-like result

Pros:
- fast sound target
- strong preset orientation

Cons:
- depends on external AUv3 plugin/app
- not a clean standalone foundation
- should be treated as an evaluation path, not as the core product foundation

### Path 2: Sampled Preset Instrument
Use case:
- quickest self-contained Juno-like starter instrument

Pros:
- simple
- preset-friendly
- reusable sampler infrastructure

Cons:
- likely less alive than a real synth-based solution

### Path 3: Preset-First Synth Path
Use case:
- strongest long-term Juno direction without assuming deep sound design UI

Pros:
- better chance of real Juno-style movement and character
- reusable direction for future synth-style instruments

Cons:
- more work than a sampled preset instrument

## Open Questions Intentionally Left Open
- Whether memory cache alone is enough once arrangements become dense
- When, if ever, disk cache should be introduced
- Whether the first Juno milestone should be sampled, hosted, or synth-based
- How much lane-level diagnostics should be shown outside advanced views
- Which specific open sample sources survive later distribution review
- Which Apple-native effects are good enough as shipped, and which need AudioKit help

## What We Are Not Doing Yet
- Choosing the final Juno implementation
- Choosing the final long-term cache strategy
- Building a plugin-host architecture
- Building custom compressor, reverb, delay, or chorus DSP from scratch
- Bulk-importing sample libraries before there is an actual instrument to build

## Practical Next Step After This Plan
The next audio-adjacent work should not be broad DSP implementation.

It should be:
1. lock the first audio milestone scope in engineering terms
2. define the initial drum-kit file layout and loading approach
3. choose the smallest Apple-native effect set to stand up first
4. keep the Juno comparison paths on the roadmap rather than forcing a decision early
