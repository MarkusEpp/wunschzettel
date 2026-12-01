// Tap through the whole presentation in an emulated phone and save screenshots.
//   node tests/tap-through.mjs [--device pixel|small|land|desk] [--reduced] [--watchdog] [--throttle 4] [--nogl] [--url https://...] [--out name] [--dsf 1]
import { chromium } from 'playwright-core';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const DEV = { pixel: { width: 412, height: 839 }, small: { width: 360, height: 640 }, land: { width: 839, height: 412 }, desk: { width: 1280, height: 720 } };
const device = arg('device', 'pixel'), vp = DEV[device], throttle = +arg('throttle', 0), outName = arg('out', device + (throttle ? '-slow' : '') + (arg('nogl') ? '-nogl' : '') + (arg('reduced') ? '-reduced' : ''));
const OUT = path.join(ROOT, 'shots', outName);
fs.mkdirSync(OUT, { recursive: true });

const TYPES = { '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png', '.js': 'text/javascript' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end('404'); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = arg('url', `http://127.0.0.1:${server.address().port}/`);
const qs = ['nofs', arg('reduced') ? '' : 'motion', arg('nogl') ? 'nogl' : (arg('watchdog') ? '' : 'gl=force')].filter(Boolean).join('&');

/* sample the loudest output sample continuously, to spot clipping */
const PEAK = () => page.evaluate(() => { const v = window.__pk || 0; window.__pk = 0; return v; });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] });
const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: +arg('dsf', 1), isMobile: true, hasTouch: true, locale: 'de-DE', reducedMotion: arg('reduced') ? 'reduce' : 'no-preference' });
const page = await ctx.newPage();
const errors = [];
page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('requestfailed', r => errors.push('requestfailed: ' + r.url()));
if (throttle) { const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle }); }

let n = 0; const results = [];
const shot = async name => { const f = path.join(OUT, String(n++).padStart(2, '0') + '-' + name + '.png'); await page.screenshot({ path: f }); return f; };
const st = () => page.evaluate(() => ({ cur: __wz.S.cur, busy: __wz.S.busy, lit: __wz.S.hueLit, gl: __wz.SKY.webgl, scale: __wz.SKY.scale, lvl: __wz.AU.level(), au: __wz.AU.state, parts: __wz.FX.count }));
const idle = (cur, extra = '') => page.waitForFunction(([c, x]) => __wz.S.cur === c && !__wz.S.busy && (x ? eval(x) : true), [cur, extra], { timeout: 30000 });
const tap = (fx = .6, fy = .5) => page.touchscreen.tap(vp.width * fx, vp.height * fy);
const fps = async (label, ms) => { const v = await page.evaluate(ms => new Promise(res => { let c = 0; const t0 = performance.now(); const f = t => { c++; t - t0 < ms ? requestAnimationFrame(f) : res(Math.round(c * 1000 / (t - t0))); }; requestAnimationFrame(f); }), ms); results.push(`fps ${label}: ${v}`); return v; };
const check = (ok, msg) => { results.push((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) process.exitCode = 1; };
/* tap, then take screenshots at the given moments of the transition, then wait for the next scene */
const step = async (name, next, times, tapAt = [.6, .5]) => {
  let peak = 0; await tap(...tapAt); const t0 = Date.now();
  for (const [ms, label] of times) { const w = ms - (Date.now() - t0); if (w > 0) await page.waitForTimeout(w); await shot(name + '-' + label); peak = Math.max(peak, (await st()).lvl); }
  await idle(next); await page.waitForTimeout(700); await shot(name + '-done'); peak = Math.max(peak, (await st()).lvl);
  results.push(`${name}: reached scene ${next} after ${Date.now() - t0} ms, audio rms ${peak.toFixed(3)}, loudest sample ${(await PEAK()).toFixed(2)}`);
};

await page.addInitScript(() => { window.__pk = 0; setInterval(() => { try { const v = __wz.AU.peak(); if (v > window.__pk) window.__pk = v; } catch (e) {} }, 15); });
await page.goto(base + '?' + qs);
await page.waitForFunction(() => document.body.classList.contains('ready') && !__wz.S.busy, null, { timeout: 15000 });
await page.waitForTimeout(2600);
await shot('intro');
await fps('intro', 1500);
await step('t0-gate', 1, [[700, 'a'], [1700, 'b'], [2600, 'c'], [4200, 'd']]);
await fps('title', 1500);
await step('t1-comet', 2, [[500, 'dust'], [1500, 'comet'], [2400, 'burst'], [3200, 'packs']]);
await page.waitForTimeout(1200); await shot('booster-spin'); await fps('booster', 1500);
await step('t2-cards', 3, [[1300, 'hero'], [1800, 'tear'], [2300, 'fly'], [2900, 'fly2'], [3500, 'wall'], [4000, 'flip'], [4500, 'flip2'], [6000, 'fly-in']]);
await fps('letters', 1500);
check(await page.evaluate(() => document.querySelector('#num').textContent === '15'), 'counter shows 15');
await step('t3-cut', 4, [[700, 'enter'], [1500, 'cut'], [2300, 'cut2'], [2800, 'split'], [3200, 'fall'], [3700, 'fall2']]);
await fps('scissors', 1500);
/* back and forth: left quarter tap goes back, then forward again via crossfade is not possible, so use the real transition again */
await tap(.1, .5); await idle(3); check((await st()).cur === 3, 'left tap goes back to scene 3'); await page.waitForTimeout(400); await shot('back-to-3');
await step('t3-again', 4, [[2900, 'split']]);
await step('t4-dark', 5, [[500, 'rise'], [1000, 'black']]);
await page.waitForTimeout(1800); await shot('dark-ready');
await tap(.7, .85); await page.waitForTimeout(500);
check(!(await st()).lit && (await st()).cur === 5, 'tap beside the switch does not advance');
const hb = await page.locator('#hueBtn').boundingBox();
await page.touchscreen.tap(hb.x + hb.width / 2, hb.y + hb.height / 2);
for (const [ms, l] of [[300, 'flash'], [700, 'flash2'], [1400, 'fiat'], [2600, 'hue'], [3600, 'hue2']]) { await page.waitForTimeout(ms === 300 ? 300 : 500); await shot('light-' + l); }
await idle(5, '__wz.S.hueLit'); await page.waitForTimeout(600); await shot('light-done'); check((await st()).lit, 'switch turns the light on'); results.push('light on: loudest sample ' + (await PEAK()).toFixed(2));
await fps('hue lit', 1500);
await page.touchscreen.tap(hb.x + hb.width / 2, hb.y + hb.height / 2); await page.waitForTimeout(800); await shot('light-colour');
await step('t5-glass', 6, [[600, 'crystal'], [1300, 'crystal2'], [1900, 'wall'], [2700, 'shrink'], [3500, 'shrink2'], [4100, 'window']], [.7, .9]);
await fps('finale', 1500);
await tap(.3, .3); await page.waitForTimeout(250); await shot('finale-sparkle');
check((await st()).cur === 6, 'tap in finale stays in finale');
await page.locator('#mute').tap(); check(await page.evaluate(() => __wz.AU.muted), 'mute button mutes'); await page.locator('#mute').tap();
await page.waitForTimeout(3000); await shot('finale-later');
await page.locator('#again').tap(); await idle(1); await page.waitForTimeout(500); await shot('again-title'); check((await st()).cur === 1, '"Noch einmal" restarts at the title');
const s = await st();
results.push(`webgl=${s.gl} shaderScale=${s.scale.toFixed(2)} audio=${s.au}`);
check(errors.length === 0, 'no console or page errors' + (errors.length ? ':\n  ' + errors.join('\n  ') : ''));
console.log(`\n=== ${outName} (${vp.width}x${vp.height}${throttle ? ', CPU x' + throttle : ''}) ===\n` + results.join('\n') + `\nshots: ${OUT}`);
await browser.close(); server.close();
