#!/usr/bin/env node
// Comprehensive live Playwright visual & geometry audit for dsh-y2k-themes.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const PW_PATH = process.env.PLAYWRIGHT_PATH || 'playwright';
const CHROMIUM_BIN = process.env.CHROMIUM_BIN || undefined;
const { chromium } = require(PW_PATH);

const URL = process.env.DSH_QA_URL;
const OUT = process.env.DSH_QA_OUT || path.resolve(__dirname, '../screenshots');
if (!URL) throw new Error('DSH_QA_URL env var is required');
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ headless: true, executablePath: CHROMIUM_BIN });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, locale: 'zh-CN' });
const page = await ctx.newPage();

const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

await page.goto(URL, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(2400);
const cont = page.getByRole('button', { name: '继续' });
if (await cont.count()) {
  await cont.first().click();
  await page.waitForTimeout(400);
}

async function pick(tid, mode) {
  await page.click('#y2k-dsh-sw-btn');
  await page.waitForTimeout(160);
  if (mode) {
    await page.click(`#y2k-dsh-sw-panel .y2k-sw-mode button[data-mode="${mode}"]`);
    await page.waitForTimeout(240);
  }
  await page.click(`#y2k-dsh-sw-panel .y2k-sw-item[data-tid="${tid}"]`);
  await page.waitForTimeout(320);
}

async function audit(label) {
  return await page.evaluate((lbl) => {
    const r = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), right: Math.round(b.right), bottom: Math.round(b.bottom) };
    };
    const prof = r('#y2k-dsh-profile');
    const newSess = r('[class*="_newSessionRow"] button');
    const group = r('[role="treeitem"][data-row-key^="workspace:"]');
    const hdr = r('header[class*="_header"]');
    const sideTop = r('[class*="_sidebarCol"] [class*="_logoRow"]');
    const ib = r('#y2k-dsh-infobar');
    const sw = r('#y2k-dsh-switcher');
    const corner = r('header[class*="_header"] [data-conversation-header-corner]');
    const rightbar = r('[data-rightbar-col]');
    const profAvSrc = document.querySelector('#y2k-dsh-profile .y2k-av')?.getAttribute('src') || '';
    const firstRowAvSrc = document.querySelector('.y2k-dsh-row-av')?.getAttribute('src') || '';
    const hydrated = profAvSrc.startsWith('data:image/jpeg;base64,') || profAvSrc.startsWith('data:image/png;base64,');
    return {
      label: lbl,
      hydrated,
      dupTopAvatar: Boolean(profAvSrc && firstRowAvSrc && profAvSrc === firstRowAvSrc),
      sidebarAlign: prof && newSess && group ? {
        profX: prof.x, newSessX: newSess.x, groupX: group.x,
        profW: prof.w, newSessW: newSess.w, groupW: group.w,
      } : null,
      seamDelta: (sideTop && hdr) ? (sideTop.bottom - Math.min(hdr.bottom, 42)) : null,
      infobarGap: (ib && hdr) ? (ib.y - hdr.bottom) : null,
      swRight: sw?.right ?? null,
      cornerLeft: corner?.x ?? null,
      swCornerGap: (sw && corner) ? (corner.x - sw.right) : null,
      rightbarX: rightbar?.x ?? null,
      swClearOfRightbar: (sw && rightbar && rightbar.w > 0) ? (sw.right < rightbar.x) : true,
    };
  }, label);
}

const report = [];

// 1. QQ2006 Light + verify hydrated assets + sidebar alignment + active composer typing!
await pick('qq2006-classic', 'light');
await page.click('[data-composer-input="true"]');
await page.keyboard.type('帮我把 2026 的代码写回 2008 年网吧');
await page.waitForTimeout(250);
report.push(await audit('qq2006-light-typed'));
await page.screenshot({ path: path.join(OUT, 'v2-qq2006-light.png') });
await page.keyboard.press('Meta+A');
await page.keyboard.press('Backspace');

// 2. Test remaining 4 themes we haven't seen yet!
await pick('qq2007-hualun', 'light');
await page.screenshot({ path: path.join(OUT, 'v2-hualun-light.png') });

await pick('fzl-candy', 'light');
await page.screenshot({ path: path.join(OUT, 'v2-candy-light.png') });

await pick('qq2007-zangai-goth', 'dark');
await page.screenshot({ path: path.join(OUT, 'v2-goth-dark.png') });

await pick('qq2008-zangai-pink', 'dark');
await page.screenshot({ path: path.join(OUT, 'v2-pink-dark.png') });

// 3. Test collapsed sidebar state!
await pick('qq2006-classic', 'light');
const toggleBtn = page.locator('[data-sidebar-toggle]').first();
if (await toggleBtn.count()) {
  await toggleBtn.click();
  await page.waitForTimeout(450);
  report.push(await audit('collapsed-sidebar'));
  await page.screenshot({ path: path.join(OUT, 'v2-collapsed.png') });
  // Expand back
  const opener = page.locator('[data-sidebar-toggle], [data-sidebar-opener]').first();
  if (await opener.count()) {
    await opener.click();
    await page.waitForTimeout(450);
  }
}

// 4. Test Right Sidebar open + switcher non-overlap!
const cornerBtn = page.locator('header[class*="_header"] [data-conversation-header-corner] button').first();
if (await cornerBtn.count()) {
  await cornerBtn.click();
  await page.waitForTimeout(500);
  report.push(await audit('rightbar-open'));
  await page.screenshot({ path: path.join(OUT, 'v2-rightbar.png') });
  // Close right sidebar via its top-right collapse button
  const rbClose = page.locator('[data-dockkit-pane] > div:first-child button').last();
  if (await rbClose.count()) {
    await rbClose.click();
    await page.waitForTimeout(350);
  }
}

// 5. Test Dropdown / Menu popover (permission selector)
const permBtn = page.locator('[data-composer-card="true"] [class*="_modes"] button').first();
if (await permBtn.count()) {
  await permBtn.click();
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(OUT, 'v2-menu.png') });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
}

// 6. Test Settings -> General (with 3x3 mini-preview cards & Mars-text button!)
const moreFoot = page.locator('[class*="_footArea"] button').first();
if (await moreFoot.count()) {
  await moreFoot.click();
  await page.waitForTimeout(300);
  const settingsItem = page.getByText('设置', { exact: true }).first();
  if (await settingsItem.count()) {
    await settingsItem.click();
    await page.waitForTimeout(500);
    // Scroll Settings content to our Y2K section so all 9 cards + Mars button are clearly visible
    await page.evaluate(() => {
      document.querySelector('.y2k-set-wrap')?.scrollIntoView({ block: 'center' });
    });
    await page.waitForTimeout(250);
    await page.screenshot({ path: path.join(OUT, 'v2-settings.png') });
  }
}

console.log('Page errors:', errors.length, errors);
console.log('Audit report:', JSON.stringify(report, null, 2));
await browser.close();
