import { expect, test } from "@playwright/test";

async function gotoApp(page: Parameters<typeof test>[0]["page"]) {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => {
    pageErrors.push(error.message);
  });

  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Create drum loop at bar 2" })).toBeVisible();
  await expect(page.locator("[data-build-label='true']").first()).toContainText("v0.2.0-r30");
  await expect(page.getByRole("button", { name: "Open save and load" })).toBeVisible();
  await page.waitForFunction(() => Boolean(window.__musicboxDebug));

  return {
    pageErrors,
  };
}

async function snapshotState(page: Parameters<typeof test>[0]["page"]) {
  return page.evaluate(() => {
    const debugApi = window.__musicboxDebug;
    if (!debugApi) {
      throw new Error("Musicbox debug snapshot API was not available.");
    }

    return debugApi.snapshot();
  });
}

async function snapshotTransport(page: Parameters<typeof test>[0]["page"]) {
  return page.evaluate(() => {
    const debugApi = window.__musicboxDebug;
    if (!debugApi) {
      throw new Error("Musicbox debug transport API was not available.");
    }

    return debugApi.transportSnapshot();
  });
}

async function setRangeValue(
  page: Parameters<typeof test>[0]["page"],
  label: string,
  value: number,
) {
  await page.getByLabel(label).evaluate((element, nextValue) => {
    const input = element as HTMLInputElement;
    const descriptor = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      "value",
    );

    descriptor?.set?.call(input, String(nextValue));
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }, value);
}

async function longPress(
  page: Parameters<typeof test>[0]["page"],
  locator: ReturnType<Parameters<typeof test>[0]["page"]["locator"]>,
) {
  const box = await locator.boundingBox();
  if (!box) {
    throw new Error("Target for long press was not available.");
  }

  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
  await page.mouse.down();
  await page.waitForTimeout(360);
  await page.mouse.up();
}

async function dragBetween(
  page: Parameters<typeof test>[0]["page"],
  source: ReturnType<Parameters<typeof test>[0]["page"]["locator"]>,
  target: ReturnType<Parameters<typeof test>[0]["page"]["locator"]>,
) {
  const sourceBox = await source.boundingBox();
  const targetBox = await target.boundingBox();
  if (!sourceBox || !targetBox) {
    throw new Error("Drag source or target was not available.");
  }

  await page.mouse.move(sourceBox.x + sourceBox.width * 0.5, sourceBox.y + sourceBox.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(targetBox.x + targetBox.width * 0.5, targetBox.y + targetBox.height * 0.5, {
    steps: 12,
  });
  await page.mouse.up();
}

async function dispatchTouchDrag(
  page: Parameters<typeof test>[0]["page"],
  start: { x: number; y: number },
  moves: Array<{ x: number; y: number }>,
  pointerId = 17,
) {
  await page.evaluate(
    ({ startPoint, dragMoves, dragPointerId }) => {
      const baseInit = {
        bubbles: true,
        cancelable: true,
        composed: true,
        isPrimary: true,
        pointerId: dragPointerId,
        pointerType: "touch",
      };

      window.dispatchEvent(
        new PointerEvent("pointerdown", {
          ...baseInit,
          clientX: startPoint.x,
          clientY: startPoint.y,
        }),
      );

      for (const move of dragMoves) {
        window.dispatchEvent(
          new PointerEvent("pointermove", {
            ...baseInit,
            buttons: 1,
            clientX: move.x,
            clientY: move.y,
          }),
        );
      }

      const finalPoint = dragMoves.at(-1) ?? startPoint;
      window.dispatchEvent(
        new PointerEvent("pointerup", {
          ...baseInit,
          clientX: finalPoint.x,
          clientY: finalPoint.y,
        }),
      );
    },
    {
      startPoint: start,
      dragMoves: moves,
      dragPointerId: pointerId,
    },
  );
}

test("iphone portrait shows a rotate gate instead of the arrangement shell", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "maxTouchPoints", {
      configurable: true,
      get: () => 5,
    });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Turn your phone sideways." })).toBeVisible();
  await expect(page.getByRole("button", { name: "Play" })).toHaveCount(0);

  const layout = await page.evaluate(() => {
    const gate = document.querySelector(".rotate-gate")?.getBoundingClientRect();
    const device = document.querySelector(".rotate-gate-device")?.getBoundingClientRect();

    return {
      deviceBottom: device?.bottom ?? 0,
      deviceRight: device?.right ?? 0,
      gateWidth: gate?.width ?? 0,
      gateHeight: gate?.height ?? 0,
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      scrollWidth: document.scrollingElement?.scrollWidth ?? 0,
      scrollHeight: document.scrollingElement?.scrollHeight ?? 0,
    };
  });

  expect(layout.gateWidth).toBeGreaterThan(layout.innerWidth * 0.9);
  expect(layout.gateHeight).toBeGreaterThan(layout.innerHeight * 0.75);
  expect(layout.deviceRight).toBeLessThanOrEqual(layout.innerWidth);
  expect(layout.deviceBottom).toBeLessThanOrEqual(layout.innerHeight);
  expect(layout.scrollWidth).toBeLessThanOrEqual(layout.innerWidth);
  expect(layout.scrollHeight).toBeLessThanOrEqual(layout.innerHeight);
  await expect(page.locator("meta[name='viewport']")).toHaveAttribute(
    "content",
    /user-scalable=no/,
  );
});

test("human flow: shape a loop, save it, copy/move/delete it, then restore the arrangement", async ({ page }) => {
  const { pageErrors } = await gotoApp(page);

  await page.getByRole("button", { name: "Create drum loop at bar 2" }).click();
  await expect(page.getByRole("button", { name: /^Kick step 1$/ })).toBeVisible();

  await page.getByRole("button", { name: "Kick step 2" }).click();
  await page.getByRole("button", { name: "Open Kick processing" }).click();
  const editor = page.getByRole("dialog", { name: "Kick FX editor" });
  await editor.getByRole("button", { name: "Tape" }).click();
  await editor.getByRole("button", { name: "Hall" }).click();
  await setRangeValue(page, "Kick level", 112);
  await setRangeValue(page, "Kick drive amount", 22);

  const swipeHandle = editor.locator("[data-swipe-handle='true']");
  const handleBox = await swipeHandle.boundingBox();
  if (!handleBox) {
    throw new Error("Kick FX editor swipe handle was not available.");
  }
  const startX = handleBox.x + handleBox.width * 0.8;
  const startY = handleBox.y + handleBox.height * 0.5;
  await swipeHandle.evaluate(
    (handle, gesture) => {
      const pane = handle.closest("[role='dialog']");
      if (!pane) {
        throw new Error("Kick FX editor pane was not found.");
      }

      pane.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          cancelable: true,
          composed: true,
          clientX: gesture.startX,
          clientY: gesture.startY,
          isPrimary: true,
          pointerId: 11,
          pointerType: "touch",
        }),
      );
    },
    { startX, startY },
  );
  await page.evaluate(() => new Promise((resolve) => window.requestAnimationFrame(() => resolve(true))));
  await page.evaluate(
    (gesture) => {
      const eventInit = {
        bubbles: true,
        cancelable: true,
        composed: true,
        isPrimary: true,
        pointerId: 11,
        pointerType: "touch",
      };

      window.dispatchEvent(
        new PointerEvent("pointermove", {
          ...eventInit,
          buttons: 1,
          clientX: gesture.startX - 180,
          clientY: gesture.startY,
        }),
      );
      window.dispatchEvent(
        new PointerEvent("pointerup", {
          ...eventInit,
          clientX: gesture.startX - 180,
          clientY: gesture.startY,
        }),
      );
    },
    { startX, startY },
  );
  await expect(page.getByRole("dialog", { name: "Kick FX editor" })).toHaveCount(0);

  await page.getByRole("button", { name: "Return to arrangement" }).click();
  await page.getByRole("button", { name: "Edit note at bar 2" }).click();
  await page.getByLabel("Song note 2").fill("Verse A");
  await page.getByRole("button", { name: "Close note editor" }).click();

  await page.getByRole("button", { name: "Open save and load" }).click();
  await page.getByLabel("Arrangement name").fill("Regression Alpha");
  await page.getByRole("button", { name: "Save arrangement" }).click();
  await page.getByRole("button", { name: "Close" }).click();

  const loopAtBar2 = page.getByRole("button", { name: "Drum loop at bar 2" });
  await longPress(page, loopAtBar2);
  await page.getByRole("button", { name: "Create drum loop at bar 6" }).click();

  let state = await snapshotState(page);
  expect(state.arrangement.drumSteps[1]).toBe("loop-2");
  expect(state.arrangement.drumSteps[5]).toBe("loop-3");
  expect(state.arrangement.loops["loop-3"]?.familyRootLoopId).toBe("loop-2");

  await dragBetween(
    page,
    page.getByRole("button", { name: "Drum loop at bar 6", exact: true }),
    page.getByRole("button", { name: "Drum loop at bar 1", exact: true }),
  );

  state = await snapshotState(page);
  expect(state.arrangement.drumSteps[0]).toBe("loop-3");
  expect(state.arrangement.drumSteps[1]).toBe("loop-1");
  expect(state.arrangement.drumSteps[2]).toBe("loop-2");

  await page.getByRole("button", { name: "Delete selected loop" }).click();
  state = await snapshotState(page);
  expect(state.arrangement.loops["loop-3"]).toBeUndefined();
  expect(state.arrangement.drumSteps.includes("loop-3")).toBe(false);

  await page.getByRole("button", { name: "Open save and load" }).click();
  await page.getByRole("button", { name: "Load" }).first().click();

  state = await snapshotState(page);
  expect(state.arrangement.drumSteps[0]).toBe("loop-1");
  expect(state.arrangement.drumSteps[1]).toBe("loop-2");
  expect(state.arrangement.drumSteps[5]).toBeNull();
  expect(state.arrangement.loops["loop-2"]?.laneSteps.kick[1]).toBe(true);
  expect(state.arrangement.loops["loop-2"]?.laneFx.kick.delayType).toBe("tape");
  expect(state.arrangement.loops["loop-2"]?.laneFx.kick.reverbType).toBe("hall");
  expect(state.arrangement.loops["loop-2"]?.laneFx.kick.volume).toBe(112);
  expect(state.arrangement.songNotes[1]).toBe("Verse A");
  expect(pageErrors).toEqual([]);
});

test("linked drum copies detach on edit and update their visual link state", async ({ page }) => {
  const { pageErrors } = await gotoApp(page);

  await page.getByRole("button", { name: "Create drum loop at bar 2" }).click();
  await page.getByRole("button", { name: "Return to arrangement" }).click();

  await longPress(page, page.getByRole("button", { name: "Drum loop at bar 2", exact: true }));
  await page.getByRole("button", { name: "Create drum loop at bar 6" }).click();

  await expect(page.locator("[data-step-index='1'][data-loop-link-state='master']")).toBeVisible();
  await expect(page.locator("[data-step-index='5'][data-loop-link-state='copy']")).toBeVisible();

  let state = await snapshotState(page);
  expect(state.arrangement.drumSteps[1]).toBe("loop-2");
  expect(state.arrangement.drumSteps[5]).toBe("loop-3");
  expect(state.arrangement.loops["loop-3"]?.familyRootLoopId).toBe("loop-2");

  await page.getByRole("button", { name: "Drum loop at bar 6" }).click();
  await page.getByRole("button", { name: "Kick step 2" }).click();
  await page.getByRole("button", { name: "Return to arrangement" }).click();

  state = await snapshotState(page);
  expect(state.arrangement.loops["loop-2"]?.laneSteps.kick[1]).toBe(false);
  expect(state.arrangement.loops["loop-3"]?.laneSteps.kick[1]).toBe(true);
  expect(state.arrangement.loops["loop-3"]?.familyRootLoopId).toBe("loop-3");
  expect(state.arrangement.loops["loop-3"]?.linkedFromLoopId).toBeNull();
  expect(state.arrangement.loops["loop-3"]?.familyIndex).not.toBe(
    state.arrangement.loops["loop-2"]?.familyIndex,
  );

  await expect(page.locator("[data-step-index='1'][data-loop-link-state='unique']")).toBeVisible();
  await expect(page.locator("[data-step-index='5'][data-loop-link-state='unique']")).toBeVisible();
  expect(pageErrors).toEqual([]);
});

test("human flow: master and mixer panes update routing and global mix state", async ({ page }) => {
  const { pageErrors } = await gotoApp(page);

  await page.getByRole("button", { name: "Open master controls" }).click();
  await expect(page.getByRole("heading", { name: "Master" })).toBeVisible();
  await setRangeValue(page, "Master volume", 114);
  await setRangeValue(page, "Master balance", -22);
  await expect(page.getByText("16-band monitor")).toHaveCount(0);

  const masterGeometry = await page.evaluate(() => {
    const stage = document.querySelector(".workstation-stage")?.getBoundingClientRect();
    const panel = document.querySelector(".global-rail-panel")?.getBoundingClientRect();
    const surface = document.querySelector("[data-global-pane-surface='true']") as HTMLElement | null;
    const masterButton = document.querySelector("[aria-label='Open master controls']")?.getBoundingClientRect();
    const masterText = document.querySelector("[aria-label='Open master controls'] .global-rail-label")?.getBoundingClientRect();
    const styles = surface ? window.getComputedStyle(surface) : null;

    return {
      animationName: styles?.animationName ?? "",
      masterButtonHeight: masterButton?.height ?? 0,
      masterButtonWidth: masterButton?.width ?? 0,
      masterButtonCenter: masterButton ? masterButton.left + masterButton.width / 2 : 0,
      masterTextCenter: masterText ? masterText.left + masterText.width / 2 : 0,
      panelWidth: panel?.width ?? 0,
      paneBackground: styles?.backgroundColor ?? "",
      stageWidth: stage?.width ?? 0,
      panelLeft: panel?.left ?? 0,
      stageRight: stage?.right ?? 0,
    };
  });

  expect(masterGeometry.panelWidth).toBeLessThanOrEqual(masterGeometry.stageWidth * 0.42);
  expect(masterGeometry.panelLeft).toBeLessThan(masterGeometry.stageRight);
  expect(masterGeometry.animationName).toBe("global-pane-slide-in");
  expect(masterGeometry.paneBackground).not.toBe("rgba(0, 0, 0, 0)");
  expect(masterGeometry.masterButtonWidth).toBeLessThanOrEqual(56);
  expect(masterGeometry.masterButtonHeight).toBeLessThanOrEqual(56);
  expect(Math.abs(masterGeometry.masterButtonCenter - masterGeometry.masterTextCenter)).toBeLessThanOrEqual(2);
  await page.getByRole("button", { name: "Dismiss global panel" }).click();
  await expect(page.getByRole("heading", { name: "Master" })).toHaveCount(0);

  await page.getByRole("button", { name: "Open master controls" }).click();
  await expect(page.locator("[data-global-pane-surface='true']")).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();

  await page.getByRole("button", { name: "Open tempo controls" }).click();
  await expect(page.getByRole("heading", { name: "Tempo" })).toBeVisible();
  await expect(page.locator(".tempo-hero-card.is-pulsing")).toHaveCount(0);
  for (let tap = 0; tap < 4; tap += 1) {
    await page.getByRole("button", { name: "Tap tempo" }).click();
    if (tap < 3) {
      await page.waitForTimeout(360);
    }
  }
  let state = await snapshotState(page);
  expect(state.tempo).toBeGreaterThanOrEqual(124);
  expect(state.tempo).toBeLessThanOrEqual(180);
  await setRangeValue(page, "Metronome volume", 37);
  state = await snapshotState(page);
  expect(state.metronomeVolume).toBe(37);
  await page.getByRole("button", { name: "Metronome off" }).click();
  await expect(page.getByRole("button", { name: "Metronome on" })).toBeVisible();
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.locator(".tempo-hero-card.is-pulsing")).toBeVisible({ timeout: 2000 });
  await page.getByRole("button", { name: "Stop" }).click();
  const tempoGeometry = await page.evaluate(() => {
    const hero = document.querySelector(".tempo-hero-card")?.getBoundingClientRect();
    const slider = document.querySelector(".global-rail-panel input[aria-label='Tempo']")?.getBoundingClientRect();
    const sliderInput = document.querySelector(".global-rail-panel input[aria-label='Tempo']");
    const tempoButton = document.querySelector("[aria-label='Open tempo controls']")?.getBoundingClientRect();
    const tempoText = document.querySelector("[aria-label='Open tempo controls'] .global-rail-tempo-text")?.getBoundingClientRect();
    const meterText = document.querySelector("[aria-label='Open tempo controls'] .global-rail-meter-text")?.getBoundingClientRect();
    return {
      heroBottom: hero?.bottom ?? 0,
      heroTop: hero?.top ?? 0,
      sliderTop: slider?.top ?? 0,
      sliderUsesCustomClass: sliderInput?.classList.contains("lane-effect-slider") ?? false,
      tempoMeterGap: tempoText && meterText ? meterText.top - tempoText.bottom : 0,
      tempoButtonLeft: tempoButton?.left ?? 0,
      tempoButtonRight: tempoButton?.right ?? 0,
      tempoButtonTop: tempoButton?.top ?? 0,
      tempoButtonBottom: tempoButton?.bottom ?? 0,
      tempoTextLeft: tempoText?.left ?? 0,
      tempoTextRight: tempoText?.right ?? 0,
      meterTextLeft: meterText?.left ?? 0,
      meterTextRight: meterText?.right ?? 0,
      meterTextTop: meterText?.top ?? 0,
      meterTextBottom: meterText?.bottom ?? 0,
      pageOverflowY: (document.scrollingElement?.scrollHeight ?? 0) - window.innerHeight,
    };
  });
  expect(tempoGeometry.heroBottom).toBeLessThanOrEqual(tempoGeometry.sliderTop);
  expect(tempoGeometry.sliderUsesCustomClass).toBe(true);
  expect(tempoGeometry.tempoMeterGap).toBeGreaterThanOrEqual(0);
  expect(tempoGeometry.tempoTextLeft).toBeGreaterThanOrEqual(tempoGeometry.tempoButtonLeft + 3);
  expect(tempoGeometry.tempoTextRight).toBeLessThanOrEqual(tempoGeometry.tempoButtonRight - 3);
  expect(tempoGeometry.meterTextLeft).toBeGreaterThanOrEqual(tempoGeometry.tempoButtonLeft + 3);
  expect(tempoGeometry.meterTextRight).toBeLessThanOrEqual(tempoGeometry.tempoButtonRight - 3);
  expect(tempoGeometry.meterTextBottom).toBeLessThanOrEqual(tempoGeometry.tempoButtonBottom - 3);
  expect(tempoGeometry.meterTextTop).toBeGreaterThanOrEqual(tempoGeometry.tempoButtonTop + 10);
  expect(tempoGeometry.pageOverflowY).toBeLessThanOrEqual(0);
  await page.getByRole("button", { name: "Close" }).click();

  await page.getByRole("button", { name: "Open drums arrangement mixer" }).click();
  const mixer = page.getByRole("dialog", { name: "Drums mixer" });
  const mixerGeometry = await page.evaluate(() => {
    const header = document.querySelector(".mixer-pane .fx-pane-header")?.getBoundingClientRect();
    const grid = document.querySelector(".mixer-pane .fx-pane-grid")?.getBoundingClientRect();
    const firstCard = document.querySelector(".mixer-pane .lane-effect-card")?.getBoundingClientRect();

    return {
      firstCardBottom: firstCard?.bottom ?? 0,
      firstCardTop: firstCard?.top ?? 0,
      gridBottom: grid?.bottom ?? 0,
      headerBottom: header?.bottom ?? 0,
      gridTop: grid?.top ?? 0,
    };
  });
  expect(mixerGeometry.headerBottom).toBeLessThanOrEqual(mixerGeometry.gridTop);
  expect(mixerGeometry.headerBottom).toBeLessThanOrEqual(mixerGeometry.firstCardTop);
  expect(mixerGeometry.firstCardBottom).toBeLessThanOrEqual(mixerGeometry.gridBottom + 1);
  await setRangeValue(page, "Drums lane level", 114);
  await setRangeValue(page, "Drums lane balance", -22);
  await setRangeValue(page, "Drums lane compression", 48);
  await setRangeValue(page, "Drums lane low EQ", 4);
  await setRangeValue(page, "Drums lane mid EQ", -3);
  await setRangeValue(page, "Drums lane high EQ", 5);
  await mixer.getByRole("button", { name: "Mute" }).click();
  await mixer.getByRole("button", { name: "Solo" }).click();
  await mixer.getByRole("button", { name: "Close mixer pane" }).click();

  await page.getByRole("button", { name: "Open performance controls" }).click();
  await expect(page.getByRole("heading", { name: "CPU" })).toBeVisible();
  await expect(page.getByText("Crash log")).toBeVisible();
  await expect(page.getByText(/Room for more|Getting busy|Near limit/)).toBeVisible();
  await page.evaluate(() => {
    window.dispatchEvent(new ErrorEvent("error", { message: "e2e boom" }));
    const rejectionEvent = new Event("unhandledrejection");
    Object.defineProperty(rejectionEvent, "reason", {
      configurable: true,
      value: "e2e rejection",
    });
    window.dispatchEvent(rejectionEvent);
  });
  await expect(page.getByText("e2e boom")).toBeVisible();
  await page.getByRole("button", { name: "Clear" }).click();
  await expect(page.getByText("No captured crashes.")).toBeVisible();
  await page.getByRole("button", { name: "Close" }).click();

  await page.getByRole("button", { name: "Open save and load" }).click();
  await expect(page.getByRole("heading", { name: "Save / Load" })).toBeVisible();
  await page.getByLabel("Arrangement name").fill("Stored View");
  await page.getByRole("button", { name: "Save arrangement" }).click();
  const storageGeometry = await page.evaluate(() => {
    const field = document.querySelector(".field")?.getBoundingClientRect();
    const saveButton = Array.from(document.querySelectorAll("button")).find(
      (node) => node.textContent?.trim() === "Save arrangement",
    )?.getBoundingClientRect();
    const firstItem = document.querySelector(".saved-arrangement-item")?.getBoundingClientRect();
    const firstCopy = document.querySelector(".saved-arrangement-item .saved-arrangement-copy")?.getBoundingClientRect();
    const firstActions = document.querySelector(".saved-arrangement-item .saved-arrangement-actions")?.getBoundingClientRect();

    return {
      copyBottom: firstCopy?.bottom ?? 0,
      fieldBottom: field?.bottom ?? 0,
      firstActionsTop: firstActions?.top ?? 0,
      firstItemTop: firstItem?.top ?? 0,
      pageOverflowY: (document.scrollingElement?.scrollHeight ?? 0) - window.innerHeight,
      saveButtonBottom: saveButton?.bottom ?? 0,
    };
  });
  expect(storageGeometry.pageOverflowY).toBeLessThanOrEqual(0);
  expect(storageGeometry.fieldBottom).toBeLessThanOrEqual(storageGeometry.saveButtonBottom);
  expect(storageGeometry.saveButtonBottom).toBeLessThanOrEqual(storageGeometry.firstItemTop);
  expect(storageGeometry.copyBottom).toBeLessThanOrEqual(storageGeometry.firstActionsTop);
  await expect(page.locator(".saved-arrangement-copy")).toHaveCount(1);
  await page.getByRole("button", { name: "Delete" }).first().click();
  await expect(page.getByText("Stored View")).toHaveCount(0);
  await page.getByRole("button", { name: "Close" }).click();

  const finalState = await snapshotState(page);
  expect(finalState.masterVolume).toBe(114);
  expect(finalState.masterBalance).toBe(-22);
  expect(finalState.arrangement.laneMixers.drums.level).toBe(114);
  expect(finalState.arrangement.laneMixers.drums.balance).toBe(-22);
  expect(finalState.arrangement.laneMixers.drums.compression).toBe(48);
  expect(finalState.arrangement.laneMixers.drums.low).toBe(4);
  expect(finalState.arrangement.laneMixers.drums.mid).toBe(-3);
  expect(finalState.arrangement.laneMixers.drums.high).toBe(5);
  expect(finalState.arrangement.laneMixers.drums.muted).toBe(true);
  expect(finalState.arrangement.laneMixers.drums.soloed).toBe(true);
  expect(pageErrors).toEqual([]);
});

test("iphone 14 landscape fits the arrangement shell without page overflow and with internal scrolling", async ({ page }) => {
  const { pageErrors } = await gotoApp(page);

  const layout = await page.evaluate(() => {
    const frame = document.querySelector(".app-frame")?.getBoundingClientRect();
    const stage = document.querySelector(".stage-shell")?.getBoundingClientRect();
    const rail = document.querySelector(".transport-card")?.getBoundingClientRect();
    const scrollRegion = document.querySelector(".arrangement-scroll-region") as HTMLElement | null;
    const firstLoop = document.querySelector(".loop-cell")?.getBoundingClientRect();
    const firstMeta = document.querySelector(".lane-meta")?.getBoundingClientRect();
    const selection = window.getSelection?.()?.toString() ?? "";

    return {
      innerHeight: window.innerHeight,
      innerWidth: window.innerWidth,
      scrollHeight: document.scrollingElement?.scrollHeight ?? 0,
      scrollWidth: document.scrollingElement?.scrollWidth ?? 0,
      frameWidth: frame?.width ?? 0,
      frameLeft: frame?.left ?? 0,
      frameRight: frame?.right ?? 0,
      stageBottom: stage?.bottom ?? 0,
      railWidth: rail?.width ?? 0,
      scrollClientWidth: scrollRegion?.clientWidth ?? 0,
      scrollWidthInternal: scrollRegion?.scrollWidth ?? 0,
      scrollClientHeight: scrollRegion?.clientHeight ?? 0,
      scrollHeightInternal: scrollRegion?.scrollHeight ?? 0,
      firstLoopWidth: firstLoop?.width ?? 0,
      firstLoopHeight: firstLoop?.height ?? 0,
      firstMetaWidth: firstMeta?.width ?? 0,
      selection,
    };
  });

  expect(layout.innerWidth).toBe(844);
  expect(layout.scrollHeight).toBeLessThanOrEqual(layout.innerHeight);
  expect(layout.scrollWidth).toBeLessThanOrEqual(layout.innerWidth);
  expect(layout.frameWidth).toBeGreaterThan(layout.innerWidth * 0.985);
  expect(layout.frameLeft).toBeLessThanOrEqual(6);
  expect(layout.innerWidth - layout.frameRight).toBeLessThanOrEqual(6);
  expect(layout.railWidth).toBeGreaterThanOrEqual(56);
  expect(layout.railWidth).toBeLessThanOrEqual(86);
  expect(layout.scrollWidthInternal).toBeGreaterThan(layout.scrollClientWidth);
  expect(layout.scrollHeightInternal).toBeGreaterThan(layout.scrollClientHeight);
  expect(layout.firstLoopWidth).toBeGreaterThanOrEqual(80);
  expect(layout.firstLoopHeight).toBeGreaterThanOrEqual(40);
  expect((layout.scrollClientWidth - layout.firstMetaWidth) / layout.firstLoopWidth).toBeLessThanOrEqual(8.6);
  expect((layout.scrollClientWidth - layout.firstMetaWidth) / layout.firstLoopWidth).toBeGreaterThanOrEqual(7.3);
  expect(layout.selection).toBe("");
  await expect(page.locator("[data-build-label='true']").last()).toBeVisible();

  const scrollState = await page.evaluate(() => {
    const scrollRegion = document.querySelector(".arrangement-scroll-region") as HTMLElement | null;
    if (!scrollRegion) {
      return null;
    }

    const maxLeft = scrollRegion.scrollWidth - scrollRegion.clientWidth;
    const maxTop = scrollRegion.scrollHeight - scrollRegion.clientHeight;

    scrollRegion.scrollLeft = maxLeft + 400;
    scrollRegion.scrollTop = maxTop + 400;
    const rightClamp = scrollRegion.scrollLeft;
    const bottomClamp = scrollRegion.scrollTop;

    const lastLoop = document.querySelector("[data-lane-id='drums'][data-step-index='15']")?.getBoundingClientRect();
    const scrollBox = scrollRegion.getBoundingClientRect();
    const noteMeta = document.querySelector(".arrangement-note-meta")?.getBoundingClientRect();
    const noteCell = document.querySelector(".arrangement-lane-row-notes .loop-cell")?.getBoundingClientRect();
    const toolkitCell = document.querySelector("[data-lane-id='toolkit'][data-step-index='0']") as HTMLElement | null;
    const toolkitMeta = toolkitCell
      ?.closest(".arrangement-lane-row")
      ?.querySelector(".lane-meta")
      ?.getBoundingClientRect();
    const toolkitCellRect = toolkitCell?.getBoundingClientRect();
    const rowAlignments = Array.from(document.querySelectorAll(".arrangement-lane-row")).map((row) => {
      const meta = row.querySelector(".lane-meta")?.getBoundingClientRect();
      const cell = row.querySelector(".loop-cell")?.getBoundingClientRect();
      return Math.abs((meta?.top ?? 0) - (cell?.top ?? 0));
    });

    scrollRegion.scrollLeft = -200;
    scrollRegion.scrollTop = -200;

    return {
      bottomClamp,
      maxLeft,
      maxTop,
      noteAlignment: Math.abs((noteMeta?.top ?? 0) - (noteCell?.top ?? 0)),
      rowAlignments,
      toolkitAlignment: Math.abs((toolkitMeta?.top ?? 0) - (toolkitCellRect?.top ?? 0)),
      rightClamp,
      scrollBoxRight: scrollBox.right,
      scrollLeftReset: scrollRegion.scrollLeft,
      scrollTopReset: scrollRegion.scrollTop,
      step16Right: lastLoop?.right ?? 0,
    };
  });

  expect(scrollState).not.toBeNull();
  expect(scrollState?.rightClamp).toBeGreaterThanOrEqual((scrollState?.maxLeft ?? 0) - 2);
  expect(scrollState?.bottomClamp).toBeGreaterThanOrEqual((scrollState?.maxTop ?? 0) - 2);
  expect(scrollState?.scrollLeftReset).toBe(0);
  expect(scrollState?.scrollTopReset).toBe(0);
  expect(scrollState?.step16Right).toBeLessThanOrEqual((scrollState?.scrollBoxRight ?? 0) + 2);
  expect(scrollState?.noteAlignment).toBeLessThanOrEqual(8);
  expect(scrollState?.toolkitAlignment).toBeLessThanOrEqual(8);
  expect(scrollState?.rowAlignments.every((delta) => delta <= 8)).toBe(true);
  expect(pageErrors).toEqual([]);
});

test("iphone 14 landscape keeps the drum editor and FX pane vertically balanced", async ({ page }) => {
  const { pageErrors } = await gotoApp(page);

  await page.getByRole("button", { name: "Create drum loop at bar 2" }).click();
  await expect(page.getByRole("button", { name: "Open Kick processing" })).toBeVisible();
  await expect(page.locator("[data-build-label='true']").last()).toBeVisible();

  const editorGeometry = await page.evaluate(() => {
    const stage = document.querySelector(".workstation-stage")?.getBoundingClientRect();
    const toolbar = document.querySelector(".editor-stage-tools")?.getBoundingClientRect();
    const firstStep = document.querySelector("[aria-label='Kick step 1']")?.getBoundingClientRect();
    const laneGrid = document.querySelector(".lane-grid")?.getBoundingClientRect();

    return {
      stageTop: stage?.top ?? 0,
      stageHeight: stage?.height ?? 0,
      toolbarBottom: toolbar?.bottom ?? 0,
      firstStepTop: firstStep?.top ?? 0,
      laneGridHeight: laneGrid?.height ?? 0,
    };
  });

  expect(editorGeometry.firstStepTop - editorGeometry.stageTop).toBeLessThanOrEqual(76);
  expect(editorGeometry.toolbarBottom).toBeLessThanOrEqual(editorGeometry.firstStepTop - 4);
  expect(editorGeometry.laneGridHeight).toBeGreaterThan(editorGeometry.stageHeight * 0.62);

  await page.getByRole("button", { name: "Open kit selector" }).click();
  await expect(page.getByLabel("Kit panel")).toBeVisible();
  await page.getByLabel("Kit panel").getByRole("button", { name: "Close" }).click();
  await expect(page.getByLabel("Kit panel")).toHaveCount(0);
  await page.getByRole("button", { name: "Open kit selector" }).click();
  await page.getByRole("button", { name: "Neon Circuit" }).click();
  let state = await snapshotState(page);
  expect(Object.values(state.arrangement.loops).every((loop) => loop.activeKitId === "kit-electronic-neon")).toBe(true);
  await page.getByRole("button", { name: "Return to arrangement" }).click();
  await page.getByRole("button", { name: "Create drum loop at bar 6" }).click();
  state = await snapshotState(page);
  expect(Object.values(state.arrangement.loops).every((loop) => loop.activeKitId === "kit-electronic-neon")).toBe(true);

  await dragBetween(
    page,
    page.getByRole("button", { name: "Kick step 1", exact: true }),
    page.getByRole("button", { name: "Kick step 3", exact: true }),
  );
  state = await snapshotState(page);
  expect(state.arrangement.loops[state.arrangement.openLoopId ?? ""]?.laneSteps.kick.slice(0, 3)).toEqual([
    true,
    true,
    true,
  ]);

  await dragBetween(
    page,
    page.getByRole("button", { name: "Kick step 1", exact: true }),
    page.getByRole("button", { name: "Kick step 3", exact: true }),
  );
  state = await snapshotState(page);
  expect(state.arrangement.loops[state.arrangement.openLoopId ?? ""]?.laneSteps.kick.slice(0, 3)).toEqual([
    false,
    false,
    false,
  ]);

  await page.getByRole("button", { name: "Open tempo controls" }).click();
  await page.getByRole("button", { name: "3/4" }).click();
  await page.getByRole("button", { name: "Close" }).click();
  await dragBetween(
    page,
    page.getByRole("button", { name: "Hi-Hat step 12", exact: true }),
    page.getByRole("button", { name: "Hi-Hat step 16", exact: true }),
  );
  state = await snapshotState(page);
  expect(state.arrangement.loops[state.arrangement.openLoopId ?? ""]?.laneSteps.hiHat.slice(11, 16)).toEqual([
    true,
    false,
    false,
    false,
    false,
  ]);

  await page.getByRole("button", { name: "Open Kick processing" }).click();
  const fxGeometry = await page.evaluate(() => {
    const header = document.querySelector(".fx-pane .fx-pane-header")?.getBoundingClientRect();
    const grid = document.querySelector(".fx-pane .fx-pane-grid")?.getBoundingClientRect();
    const actions = document.querySelector(".fx-pane .fx-pane-actions")?.getBoundingClientRect();

    return {
      actionsBottom: actions?.bottom ?? 0,
      headerBottom: header?.bottom ?? 0,
      gridTop: grid?.top ?? 0,
    };
  });

  expect(fxGeometry.headerBottom).toBeLessThanOrEqual(fxGeometry.gridTop);
  expect(fxGeometry.actionsBottom).toBeLessThanOrEqual(fxGeometry.gridTop);
  await expect(page.locator("[data-build-label='true']").last()).toBeVisible();

  const editor = page.getByRole("dialog", { name: "Kick FX editor" });
  await editor.getByRole("button", { name: "Close" }).click();
  await expect(editor).toHaveCount(0);

  await page.getByRole("button", { name: "Open Kick processing" }).click();
  await page.getByRole("button", { name: "Dismiss lane processing" }).evaluate((button) => {
    (button as HTMLButtonElement).click();
  });
  await expect(page.getByRole("dialog", { name: "Kick FX editor" })).toHaveCount(0);

  await page.getByRole("button", { name: "Open Kick processing" }).click();
  const swipeHandle = page.locator("[data-swipe-handle='true']");
  const handleBox = await swipeHandle.boundingBox();
  if (!handleBox) {
    throw new Error("Kick FX editor swipe handle was not available.");
  }

  await swipeHandle.evaluate(
    (handle, gesture) => {
      const pane = handle.closest("[role='dialog']");
      if (!pane) {
        throw new Error("Kick FX editor pane was not found.");
      }

      pane.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          cancelable: true,
          composed: true,
          clientX: gesture.startX,
          clientY: gesture.startY,
          isPrimary: true,
          pointerId: 21,
          pointerType: "touch",
        }),
      );
    },
    {
      startX: handleBox.x + handleBox.width * 0.75,
      startY: handleBox.y + handleBox.height * 0.5,
    },
  );
  await dispatchTouchDrag(
    page,
    {
      x: handleBox.x + handleBox.width * 0.75,
      y: handleBox.y + handleBox.height * 0.5,
    },
    [
      {
        x: handleBox.x + handleBox.width * 0.75 - 40,
        y: handleBox.y + handleBox.height * 0.5,
      },
    ],
    21,
  );
  await expect(page.getByRole("dialog", { name: "Kick FX editor" })).toBeVisible();

  await dispatchTouchDrag(
    page,
    {
      x: handleBox.x + handleBox.width * 0.75,
      y: handleBox.y + handleBox.height * 0.5,
    },
    [
      {
        x: handleBox.x + handleBox.width * 0.75,
        y: handleBox.y + handleBox.height * 0.5 + 64,
      },
    ],
    22,
  );
  await expect(page.getByRole("dialog", { name: "Kick FX editor" })).toBeVisible();

  await page.getByRole("button", { name: "Close FX pane" }).click();
  await page.getByRole("button", { name: "Open kit selector" }).click();
  await page.getByRole("button", { name: "Clear current loop" }).click();
  state = await snapshotState(page);
  expect(state.arrangement.loops[state.arrangement.openLoopId ?? ""]?.activeKitId).toBe(
    "kit-electronic-neon",
  );
  expect(
    state.arrangement.loops[state.arrangement.openLoopId ?? ""]?.laneSteps.kick.some(Boolean),
  ).toBe(false);
  expect(pageErrors).toEqual([]);
});

test("arrangement edge interactions keep selection and transport stable", async ({ page }) => {
  const { pageErrors } = await gotoApp(page);

  await page.getByRole("button", { name: "Create drum loop at bar 6" }).click();
  await page.getByRole("button", { name: "Return to arrangement" }).click();

  const loopAtBar1 = page.getByRole("button", { name: "Drum loop at bar 1", exact: true });
  const loop1Box = await loopAtBar1.boundingBox();
  if (!loop1Box) {
    throw new Error("Drum loop at bar 1 was not available.");
  }

  await loopAtBar1.evaluate(
    (button, gesture) => {
      button.dispatchEvent(
        new PointerEvent("pointerdown", {
          bubbles: true,
          cancelable: true,
          composed: true,
          clientX: gesture.startX,
          clientY: gesture.startY,
          isPrimary: true,
          pointerId: 31,
          pointerType: "touch",
        }),
      );
    },
    {
      startX: loop1Box.x + loop1Box.width * 0.5,
      startY: loop1Box.y + loop1Box.height * 0.5,
    },
  );
  await page.evaluate(() => {
    const scrollRegion = document.querySelector(".arrangement-scroll-region") as HTMLElement | null;
    if (scrollRegion) {
      scrollRegion.scrollLeft = 180;
    }
  });
  await dispatchTouchDrag(
    page,
    {
      x: loop1Box.x + loop1Box.width * 0.5,
      y: loop1Box.y + loop1Box.height * 0.5,
    },
    [
      {
        x: loop1Box.x + loop1Box.width * 0.5 - 90,
        y: loop1Box.y + loop1Box.height * 0.5,
      },
    ],
    31,
  );
  await page.waitForTimeout(380);
  await expect(page.getByRole("button", { name: "Delete selected loop" })).toHaveCount(0);
  await page.evaluate(() => {
    const scrollRegion = document.querySelector(".arrangement-scroll-region") as HTMLElement | null;
    if (scrollRegion) {
      scrollRegion.scrollLeft = 0;
    }
  });

  await longPress(page, loopAtBar1);
  await expect(page.getByRole("button", { name: "Delete selected loop" })).toBeVisible();
  await page.getByRole("button", { name: "Drum loop at bar 6", exact: true }).click();

  let state = await snapshotState(page);
  expect(state.arrangement.view).toBe("arrangement");
  expect(state.arrangement.selectedCell).toMatchObject({ laneId: "drums", stepIndex: 5 });
  await page.getByRole("button", { name: "Drum loop at bar 6", exact: true }).click();
  state = await snapshotState(page);
  expect(state.arrangement.view).toBe("drum-editor");
  expect(state.arrangement.openLoopId).toBe("loop-2");
  await page.getByRole("button", { name: "Return to arrangement" }).click();

  await longPress(page, loopAtBar1);
  state = await snapshotState(page);
  const beforeDrag = [...state.arrangement.drumSteps];
  await page.mouse.move(loop1Box.x + loop1Box.width * 0.5, loop1Box.y + loop1Box.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(8, 8, { steps: 8 });
  await page.mouse.up();
  state = await snapshotState(page);
  expect(state.arrangement.drumSteps).toEqual(beforeDrag);

  await page.getByRole("button", { name: "Play" }).click();
  await page.waitForFunction(() => {
    const snapshot = window.__musicboxDebug?.transportSnapshot();
    return Boolean(snapshot && snapshot.arrangement.currentStep !== null && snapshot.arrangement.currentStep >= 1);
  }, undefined, {
    timeout: 3000,
  });
  const transport = await snapshotTransport(page);
  expect(transport.isArrangementPlaying).toBe(true);
  expect(transport.arrangement.currentStep).not.toBeNull();
  expect(transport.preview.currentStep).toBeNull();
  await page.getByRole("button", { name: "Stop" }).click();
  await page.waitForFunction(() => window.__musicboxDebug?.transportSnapshot().arrangement.currentStep === null);
  expect(pageErrors).toEqual([]);
});

test("hard reload preserves workstation edits with panes closed and open", async ({ page }) => {
  const { pageErrors } = await gotoApp(page);

  await page.getByRole("button", { name: "Create drum loop at bar 3" }).click();
  await dragBetween(
    page,
    page.getByRole("button", { name: "Kick step 1", exact: true }),
    page.getByRole("button", { name: "Kick step 3", exact: true }),
  );
  await page.getByRole("button", { name: "Return to arrangement" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
  await page.waitForFunction(() => Boolean(window.__musicboxDebug));

  let state = await snapshotState(page);
  expect(state.arrangement.drumSteps[2]).toBe("loop-2");
  expect(state.arrangement.loops["loop-2"]?.laneSteps.kick.slice(0, 3)).toEqual([true, true, true]);

  await page.getByRole("button", { name: "Open master controls" }).click();
  await setRangeValue(page, "Master volume", 111);
  await page.reload();
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
  await page.waitForFunction(() => Boolean(window.__musicboxDebug));

  state = await snapshotState(page);
  expect(state.masterVolume).toBe(111);
  expect(state.arrangement.drumSteps[2]).toBe("loop-2");
  expect(pageErrors).toEqual([]);
});

test("playback stays live while panes are open and the arrangement scrolls", async ({ page }) => {
  const { pageErrors } = await gotoApp(page);

  await page.getByRole("button", { name: "Play" }).click();
  await page.waitForFunction(() => {
    const snapshot = window.__musicboxDebug?.transportSnapshot();
    return Boolean(
      snapshot &&
        snapshot.isArrangementPlaying &&
        snapshot.arrangement.currentStep !== null &&
        snapshot.arrangement.outputLevel > 0.005,
    );
  }, undefined, {
    timeout: 4000,
  });

  await page.getByRole("button", { name: "Open master controls" }).click();
  await setRangeValue(page, "Master volume", 109);
  await page.evaluate(() => {
    const scrollRegion = document.querySelector(".arrangement-scroll-region") as HTMLElement | null;
    if (!scrollRegion) {
      return;
    }

    scrollRegion.scrollLeft = scrollRegion.scrollWidth;
    scrollRegion.scrollTop = scrollRegion.scrollHeight;
  });
  await page.waitForFunction(() => {
    const snapshot = window.__musicboxDebug?.transportSnapshot();
    return Boolean(snapshot && snapshot.isArrangementPlaying && snapshot.arrangement.currentStep !== null);
  });

  const transportWhileOpen = await snapshotTransport(page);
  expect(transportWhileOpen.isArrangementPlaying).toBe(true);
  expect(transportWhileOpen.arrangement.currentStep).not.toBeNull();
  expect(transportWhileOpen.arrangement.outputLevel).toBeGreaterThanOrEqual(0);
  expect(transportWhileOpen.arrangement.outputLevel).toBeLessThanOrEqual(1);

  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Open drums arrangement mixer" }).click();
  await expect(page.getByRole("dialog", { name: "Drums mixer" })).toBeVisible();
  await setRangeValue(page, "Drums lane level", 108);
  await setRangeValue(page, "Drums lane balance", -18);

  const transportInMixer = await snapshotTransport(page);
  expect(transportInMixer.isArrangementPlaying).toBe(true);
  expect(transportInMixer.arrangement.currentStep).not.toBeNull();
  expect(transportInMixer.arrangement.outputLevel).toBeGreaterThanOrEqual(0);
  expect(transportInMixer.arrangement.outputLevel).toBeLessThanOrEqual(1);

  await page.getByRole("button", { name: "Close mixer pane" }).click();
  await page.getByRole("button", { name: "Stop" }).click();
  await page.waitForFunction(() => window.__musicboxDebug?.transportSnapshot().arrangement.currentStep === null);
  expect(pageErrors).toEqual([]);
});

test("arrangement playback survives live step, FX, and mixer edits", async ({ page }) => {
  const { pageErrors } = await gotoApp(page);

  await page.getByRole("button", { name: "Play" }).click();
  await page.waitForFunction(() => {
    const snapshot = window.__musicboxDebug?.transportSnapshot();
    return Boolean(
      snapshot &&
        snapshot.isArrangementPlaying &&
        snapshot.arrangement.currentStep !== null &&
        snapshot.arrangement.outputLevel > 0.005,
    );
  }, undefined, {
    timeout: 4000,
  });

  const beforeEditor = await snapshotTransport(page);
  await page.getByRole("button", { name: "Drum loop at bar 1", exact: true }).click();
  await expect(page.getByRole("button", { name: /^Kick step 1$/ })).toBeVisible();
  await page.getByRole("button", { name: "Kick step 2", exact: true }).click();
  await expect(page.getByRole("button", { name: "Open Kick processing" })).toBeVisible();
  await page.getByRole("button", { name: "Open Kick processing" }).evaluate((button) => {
    (button as HTMLButtonElement).click();
  });
  await setRangeValue(page, "Kick drive amount", 26);
  await page.getByRole("button", { name: "Close FX pane" }).click();
  await page.getByRole("button", { name: "Return to arrangement" }).click();

  await page.waitForTimeout(1200);
  const afterEditor = await snapshotTransport(page);
  expect(afterEditor.isArrangementPlaying).toBe(true);
  expect(afterEditor.arrangement.currentStep).not.toBeNull();
  expect(afterEditor.arrangement.outputLevel).toBeGreaterThanOrEqual(0);
  expect(afterEditor.arrangement.outputLevel).toBeLessThanOrEqual(1);
  expect(afterEditor.arrangement.schedulerJitterMs).toBeGreaterThanOrEqual(0);
  expect(beforeEditor.isArrangementPlaying).toBe(true);

  await page.getByRole("button", { name: "Open drums arrangement mixer" }).click();
  await setRangeValue(page, "Drums lane level", 112);
  await setRangeValue(page, "Drums lane balance", -16);

  const afterMixer = await snapshotTransport(page);
  expect(afterMixer.isArrangementPlaying).toBe(true);
  expect(afterMixer.arrangement.currentStep).not.toBeNull();
  expect(afterMixer.arrangement.outputLevel).toBeGreaterThanOrEqual(0);
  expect(afterMixer.arrangement.outputLevel).toBeLessThanOrEqual(1);

  await page.getByRole("button", { name: "Close mixer pane" }).click();
  await page.getByRole("button", { name: "Stop" }).click();
  await page.waitForFunction(() => window.__musicboxDebug?.transportSnapshot().arrangement.currentStep === null);
  expect(pageErrors).toEqual([]);
});
