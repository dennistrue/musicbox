import { chromium, devices } from '@playwright/test';
import fs from 'node:fs/promises';

const outDir = '.tmp/view-check-r27';
const device = devices['iPhone 14'];
const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  ...device,
  viewport: { width: 844, height: 390 },
  screen: { width: 844, height: 390 },
  isMobile: true,
  hasTouch: true,
});
const page = await context.newPage();
await page.goto('http://127.0.0.1:1420/', { waitUntil: 'networkidle' });

async function snap(name) {
  await page.screenshot({ path: `${outDir}/${name}.png` });
}

await snap('01-arrangement-home');

await page.locator('.arrangement-scroll-region').evaluate((element) => {
  element.scrollLeft = element.scrollWidth - element.clientWidth;
});
await page.waitForTimeout(150);
await snap('02-arrangement-scroll-x');

await page.locator('.arrangement-scroll-region').evaluate((element) => {
  element.scrollLeft = 0;
  element.scrollTop = element.scrollHeight - element.clientHeight;
});
await page.waitForTimeout(150);
await snap('03-arrangement-scroll-y');

await page.locator('.arrangement-scroll-region').evaluate((element) => {
  element.scrollTop = 0;
});
await page.getByRole('button', { name: 'Open master controls' }).click();
await page.waitForTimeout(150);
await snap('04-master-open');

await page.getByRole('button', { name: 'Open tempo controls' }).click();
await page.waitForTimeout(150);
await snap('05-tempo-open');

await page.getByRole('button', { name: 'Open performance controls' }).click();
await page.waitForTimeout(150);
await snap('06-cpu-open');

await page.getByRole('button', { name: 'Open save and load' }).click();
await page.waitForTimeout(150);
await snap('07-storage-open');

await page.getByRole('button', { name: 'Open drums arrangement mixer' }).click();
await page.waitForTimeout(150);
await snap('08-mixer-open');
await page.getByRole('button', { name: 'Close mixer pane' }).click();

await page.getByRole('button', { name: 'Create drum loop at bar 2' }).click();
await page.waitForTimeout(150);
await snap('09-drum-editor');

await page.getByRole('button', { name: 'Open kit selector' }).click();
await page.waitForTimeout(150);
await snap('10-kits-open');
await page.getByRole('button', { name: 'Close kits panel' }).click();

await page.getByRole('button', { name: 'Open Kick processing' }).click();
await page.waitForTimeout(150);
await snap('11-kick-fx-open');

const report = await page.evaluate(() => {
  const scrollRegion = document.querySelector('.arrangement-scroll-region');
  const stage = document.querySelector('.workstation-stage')?.getBoundingClientRect();
  const rail = document.querySelector('.workstation-transport')?.getBoundingClientRect();
  const panel = document.querySelector('.global-rail-panel')?.getBoundingClientRect();
  const editorStep = document.querySelector("[aria-label='Kick step 1']")?.getBoundingClientRect();
  const fxHeader = document.querySelector('.fx-pane .fx-pane-header')?.getBoundingClientRect();
  const fxGrid = document.querySelector('.fx-pane .fx-pane-grid')?.getBoundingClientRect();
  return {
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
    scrollRegion: scrollRegion ? {
      clientWidth: scrollRegion.clientWidth,
      scrollWidth: scrollRegion.scrollWidth,
      clientHeight: scrollRegion.clientHeight,
      scrollHeight: scrollRegion.scrollHeight,
    } : null,
    stage: stage ? { width: stage.width, height: stage.height, top: stage.top } : null,
    rail: rail ? { width: rail.width } : null,
    panel: panel ? { width: panel.width } : null,
    editorStep: editorStep ? { top: editorStep.top } : null,
    fx: fxHeader && fxGrid ? { headerBottom: fxHeader.bottom, gridTop: fxGrid.top } : null,
  };
});

await fs.writeFile(`${outDir}/report.json`, JSON.stringify(report, null, 2));
await browser.close();
console.log(`saved screenshots to ${outDir}`);
