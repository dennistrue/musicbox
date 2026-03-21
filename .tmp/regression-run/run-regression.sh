#!/bin/bash
set -euo pipefail
LOG_FILE=".tmp/regression-run/run.log"
: > "$LOG_FILE"
run_step() {
  local id="$1"
  local title="$2"
  shift 2
  local start_epoch start_human end_epoch end_human duration status
  start_epoch=$(date +%s)
  start_human=$(date '+%Y-%m-%d %H:%M:%S %Z')
  echo "STEP $id | START | $start_human | $title" | tee -a "$LOG_FILE"
  if "$@"; then
    status="PASS"
  else
    status="FAIL"
  fi
  end_epoch=$(date +%s)
  end_human=$(date '+%Y-%m-%d %H:%M:%S %Z')
  duration=$((end_epoch - start_epoch))
  echo "STEP $id | END | $end_human | ${duration}s | $status | $title" | tee -a "$LOG_FILE"
  if [ "$status" != "PASS" ]; then
    exit 1
  fi
}
run_step "R1" "State, model, and storage regression bundle" npm test -- src/features/sequencer/state.test.ts src/features/arrangement/model.test.ts src/features/arrangement/state.test.ts src/features/arrangement/storage.test.ts
run_step "R2" "DSP, transport, diagnostics, and full-system audio regression bundle" npm test -- src/features/audio/engine.test.ts src/features/audio/useTransport.test.ts src/features/audio/system-render.test.ts src/features/arrangement/useArrangementTransport.test.ts src/features/diagnostics/runtime.test.ts src/features/diagnostics/crash.test.ts src/features/diagnostics/headroom.test.ts
run_step "R3" "Production build" npm run build
run_step "R4" "Browser simulated e2e regression" npm exec playwright test tests/e2e/musicbox.spec.ts --project=chromium
run_step "R5" "Simulated view capture sweep" node .tmp/regression-run/view-sweep.mjs
