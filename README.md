# Musicbox

`musicbox` is a browser-first loop workstation PWA built with `React + TypeScript + Vite`.

Current scope in this branch:
- installable PWA shell
- arrangement-first master view with `16` bars
- reusable drum-loop lane plus a song-notes lane
- arrangement `play/stop`, tempo, master volume, and `4/4` or `3/4`
- arrangement loop `copy`, `move`, and `delete`
- drums-lane mixer with `level`, `balance`, `EQ`, `compression`, `mute`, `solo`, and meter
- drum-loop editor with `kick`, `snare`, and `hi-hat`
- bundled acoustic and electronic kits
- per-lane FX with typed `drive`, `delay`, and `reverb`

## Source Layout

- `src/`: React UI, arrangement/sequencer state, and browser audio transport
- `public/`: bundled sample assets plus PWA manifest and service worker
- `.dev/`: engineering runtime and task state
- `src-tauri/`: previous native shell artifacts, currently out of the active runtime path

## Development

Install frontend dependencies:

```bash
npm install
```

Run the app locally:

```bash
npm run dev
```

Run unit tests:

```bash
npm test
```

Build the production PWA bundle:

```bash
npm run build
```

Run the browser smoke tests:

```bash
npm run test:e2e
```

## Notes

- `3/4` keeps the full `16`-bar or `16`-step surfaces visible while only the first `12` positions are active.
- Arrangement cells for drums are loop references, so matching bars share the same color family and the same underlying loop.
- The current foundation only includes the drums instrument editor; additional instruments are planned on top of the arrangement layer.
- The bundled acoustic/electronic audio in `public/samples` comes from the same `Sample Pi` material already present in the repo.
