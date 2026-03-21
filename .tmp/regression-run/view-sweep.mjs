import { chromium, devices } from '@playwright/test';
import fs from 'node:fs/promises';

const outDir = '.tmp/regression-run/views';
await fs.mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  ...devices['iPhone 14'],
  viewport: { width: 844, height: 390 },
  screen: { width: 844, height: 390 },
  isMobile: true,
  hasTouch: true,
});
const page = await context.newPage();
await page.goto('http://127.0.0.1:1420/', { waitUntil: 'networkidle' });
const shots = [];
const views = [];

async function captureGeometry(name) {
  const geometry = await page.evaluate((viewName) => {
    const toRect = (element) => {
      if (!element) {
        return null;
      }

      const rect = element.getBoundingClientRect();
      return {
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      };
    };

    const queryRect = (selector) => toRect(document.querySelector(selector));
    const documentElement = document.documentElement;
    const stage = document.querySelector('.workstation-stage');
    const rail = document.querySelector('.workstation-transport');
    const scrollRegion = document.querySelector('.arrangement-scroll-region');
    const scrollRect = toRect(scrollRegion);
    const arrangementCells = scrollRegion
      ? Array.from(scrollRegion.querySelectorAll("[data-arrangement-step='true']"))
      : [];
    const visibleArrangementCells = scrollRect
      ? arrangementCells.filter((element) => {
          const rect = element.getBoundingClientRect();
          return (
            rect.right > scrollRect.left &&
            rect.left < scrollRect.right &&
            rect.bottom > scrollRect.top &&
            rect.top < scrollRect.bottom
          );
        })
      : [];
    const firstVisibleCell = visibleArrangementCells[0] ?? null;
    const lastVisibleCell = visibleArrangementCells[visibleArrangementCells.length - 1] ?? null;
    const toolkitAnchor = document.querySelector("[data-lane-id='toolkit']");
    const toolkitLaneMeta = toolkitAnchor?.closest('.arrangement-lane-row')?.querySelector('.lane-meta') ?? null;
    const openPanel = document.querySelector('.global-rail-panel');
    const panelContent = openPanel?.querySelector('.global-pane-content') ?? null;
    const panelHeader = panelContent?.querySelector('.panel-header') ?? null;
    const masterButton = document.querySelector("[aria-label='Open master controls']");
    const tempoButton = document.querySelector("[aria-label='Open tempo controls']");
    const overlayPane = document.querySelector('.stage-fx-overlay .fx-pane');
    const overlayGrid = overlayPane?.querySelector('.fx-pane-grid') ?? null;
    const overlayFirstCard = overlayGrid?.querySelector('.lane-effect-card, .note-editor-field') ?? null;

    return {
      name: viewName,
      viewport: {
        innerWidth: window.innerWidth,
        innerHeight: window.innerHeight,
      },
      page: {
        scrollWidth: documentElement.scrollWidth,
        scrollHeight: documentElement.scrollHeight,
      },
      overflow: {
        horizontal: documentElement.scrollWidth > window.innerWidth + 1,
        vertical: documentElement.scrollHeight > window.innerHeight + 1,
      },
      buildBadge: queryRect('.build-badge[data-build-label="true"]'),
      stage: toRect(stage),
      rail: toRect(rail),
      openPanel: toRect(openPanel),
      arrangementScroll: scrollRegion
        ? {
            rect: scrollRect,
            scrollLeft: scrollRegion.scrollLeft,
            scrollTop: scrollRegion.scrollTop,
            clientWidth: scrollRegion.clientWidth,
            scrollWidth: scrollRegion.scrollWidth,
            clientHeight: scrollRegion.clientHeight,
            scrollHeight: scrollRegion.scrollHeight,
          }
        : null,
      firstLaneMeta: queryRect('.arrangement-lane-row .lane-meta'),
      noteLaneMeta: queryRect('.arrangement-lane-row-notes .lane-meta'),
      toolkitLaneMeta: toRect(toolkitLaneMeta),
      firstVisibleCell: toRect(firstVisibleCell),
      lastVisibleCell: toRect(lastVisibleCell),
      panelHeader: toRect(panelHeader),
      panelContent: toRect(panelContent),
      panelActions: queryRect('.global-pane-content .panel-header .fx-pane-chip'),
      masterButton: toRect(masterButton),
      masterButtonText: queryRect("[aria-label='Open master controls'] .global-rail-label"),
      tempoButton: toRect(tempoButton),
      tempoButtonText: queryRect("[aria-label='Open tempo controls'] .global-rail-tempo-text"),
      tempoButtonMeter: queryRect("[aria-label='Open tempo controls'] .global-rail-meter-text"),
      masterMeterCard: queryRect('.global-pane-content .output-meter-chip'),
      tempoHeroCard: queryRect('.tempo-hero-card'),
      cpuStatsCard: queryRect('.performance-stat-grid'),
      crashLogCard: queryRect('.crash-log-card'),
      storageField: queryRect('.global-pane-content .field'),
      storageSaveButton: queryRect('.global-pane-content .button-primary'),
      storageListCard: queryRect('.saved-arrangement-list'),
      modalPanel: queryRect('.overlay-panel'),
      modalHeader: queryRect('.overlay-panel .panel-header'),
      modalBody: queryRect('.overlay-panel .kit-stack'),
      overlayHeader: queryRect('.stage-fx-overlay .fx-pane-header'),
      overlayActions: queryRect('.stage-fx-overlay .fx-pane-actions'),
      overlayGrid: toRect(overlayGrid),
      overlayFirstCard: toRect(overlayFirstCard),
      editorTools: queryRect('.editor-stage-tools'),
      laneGrid: queryRect('.lane-grid'),
      firstStep: queryRect("[aria-label='Kick step 1']"),
    };
  }, name);

  views.push(geometry);
}

async function snap(name) {
  await page.screenshot({ path: `${outDir}/${name}.png` });
  shots.push(name);
  await captureGeometry(name);
}

async function dismissGlobalPaneIfOpen() {
  const scrim = page.getByRole('button', { name: 'Dismiss global panel' });
  if (await scrim.count()) {
    await scrim.click();
    await page.waitForTimeout(180);
  }
}

await snap('01-arrangement-home');
await page.locator('.arrangement-scroll-region').evaluate((element) => {
  element.scrollLeft = element.scrollWidth - element.clientWidth;
});
await page.waitForTimeout(120);
await snap('02-arrangement-scroll-x');
await page.locator('.arrangement-scroll-region').evaluate((element) => {
  element.scrollLeft = 0;
  element.scrollTop = element.scrollHeight - element.clientHeight;
});
await page.waitForTimeout(120);
await snap('03-arrangement-scroll-y');
await page.locator('.arrangement-scroll-region').evaluate((element) => {
  element.scrollTop = 0;
});
await page.getByRole('button', { name: 'Open master controls' }).click();
await page.waitForTimeout(120);
await snap('04-master-open');
await page.getByRole('button', { name: 'Open tempo controls' }).click();
await page.waitForTimeout(120);
await snap('05-tempo-open');
await page.getByRole('button', { name: 'Open performance controls' }).click();
await page.waitForTimeout(120);
await snap('06-cpu-open');
await page.getByRole('button', { name: 'Open save and load' }).click();
await page.waitForTimeout(120);
await snap('07-storage-open');
await dismissGlobalPaneIfOpen();
await page.getByRole('button', { name: 'Open drums arrangement mixer' }).click();
await page.waitForTimeout(120);
await snap('08-mixer-open');
await page.getByRole('button', { name: 'Close mixer pane' }).click();
await page.getByRole('button', { name: 'Create drum loop at bar 2' }).click();
await page.waitForTimeout(120);
await snap('09-drum-editor');
await page.getByRole('button', { name: 'Open kit selector' }).click();
await page.waitForTimeout(120);
await snap('10-kits-open');
await page.getByRole('button', { name: 'Close panel' }).click();
await page.getByRole('button', { name: 'Open Kick processing' }).click();
await page.waitForTimeout(120);
await snap('11-kick-fx-open');
const report = {
  generatedAt: new Date().toISOString(),
  shots,
  views,
};

const failures = [];
for (const view of views) {
  if (view.overflow.horizontal || view.overflow.vertical) {
    failures.push(`${view.name}: page overflow`);
  }

  if (
    view.name === '05-tempo-open' &&
    view.tempoButton &&
    view.tempoButtonText &&
    view.tempoButtonMeter
  ) {
    if (
      view.tempoButtonText.left < view.tempoButton.left + 3 ||
      view.tempoButtonText.right > view.tempoButton.right - 3 ||
      view.tempoButtonMeter.left < view.tempoButton.left + 3 ||
      view.tempoButtonMeter.right > view.tempoButton.right - 3 ||
      view.tempoButtonMeter.bottom > view.tempoButton.bottom - 3
    ) {
      failures.push(`${view.name}: tempo rail copy escapes button bounds`);
    }
  }

  if (
    view.name === '08-mixer-open' &&
    view.overlayGrid &&
    view.overlayFirstCard &&
    view.overlayFirstCard.bottom > view.overlayGrid.bottom + 1
  ) {
    failures.push(`${view.name}: mixer first card overflows grid`);
  }

  if (
    view.name === '09-drum-editor' &&
    view.editorTools &&
    view.firstStep &&
    view.editorTools.bottom > view.firstStep.top - 4
  ) {
    failures.push(`${view.name}: editor toolbar overlaps grid`);
  }
}

report.failures = failures;
await fs.writeFile('.tmp/regression-run/views/report.json', JSON.stringify(report, null, 2));
await browser.close();
if (failures.length > 0) {
  console.error(JSON.stringify(report, null, 2));
  process.exit(1);
}
console.log(JSON.stringify(report, null, 2));
