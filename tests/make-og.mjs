// Renders og.jpg (the link preview picture for WhatsApp) from the project's own fonts.
import { chromium } from 'playwright-core';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const font = f => pathToFileURL(path.join(ROOT, 'fonts', f)).href;
const html = `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:CD;src:url(${font('cinzel-decorative-700.woff2')})}
@font-face{font-family:Ci;src:url(${font('cinzel-600.woff2')})}
@font-face{font-family:Co;src:url(${font('cormorant-500i.woff2')});font-style:italic}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;overflow:hidden;background:radial-gradient(circle at 50% 30%,#f7dc8c 0,#b98a2e 14%,#3a2f6e 38%,#101744 62%,#060a22 100%);font-family:Co,serif;color:#fdf3d6;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;position:relative}
body::before{content:"";position:absolute;left:50%;top:30%;width:1700px;height:1700px;margin:-850px;border-radius:50%;background:repeating-conic-gradient(from 3deg,rgba(255,236,170,.26) 0 4deg,rgba(255,236,170,0) 4deg 12deg);-webkit-mask:radial-gradient(circle,#000 6%,transparent 62%)}
svg{position:relative;width:330px;height:187px;filter:drop-shadow(0 8px 18px rgba(0,0,20,.5))}
.k{position:relative;font-family:Ci;font-size:27px;letter-spacing:.4em;text-indent:.4em;color:#ffe9a8;text-shadow:0 2px 8px rgba(0,0,20,.8)}
h1{position:relative;font-family:CD;font-size:76px;line-height:1.05;text-align:center;background:linear-gradient(100deg,#d9a441,#ffe9a8 25%,#fffbe6 45%,#e9b850 65%,#c08d2c);-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 4px 10px rgba(0,0,20,.75))}
p{position:relative;font-style:italic;font-size:40px;text-shadow:0 2px 10px rgba(0,0,20,.9)}
</style>
<svg viewBox="-45 -14 290 164"><defs>
<linearGradient id="w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".65" stop-color="#f6f1e2"/><stop offset="1" stop-color="#e3d2a2"/></linearGradient>
<radialGradient id="s" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#e8503f"/><stop offset="1" stop-color="#7a1010"/></radialGradient>
<g id="wing"><path d="M4,48 C8,22 34,4 70,2 C82,1 92,3 98,8 C92,10 88,14 84,18 C90,19 94,22 96,26 C88,27 82,30 78,34 C83,36 86,39 87,43 C79,43 73,45 68,48 C72,51 74,54 74,58 C66,57 60,58 55,60 C57,63 58,66 57,70 C50,67 44,67 39,68 C40,71 39,74 38,77 C26,72 8,66 4,48 Z" fill="url(#w)" stroke="#d9c58c" stroke-width="1.2"/></g></defs>
<g transform="translate(26,46) scale(-.66,.66)"><use href="#wing"/></g><g transform="translate(174,46) scale(.66,.66)"><use href="#wing"/></g>
<ellipse cx="100" cy="1" rx="32" ry="8" fill="none" stroke="#ffd978" stroke-opacity=".4" stroke-width="7"/><ellipse cx="100" cy="1" rx="32" ry="8" fill="none" stroke="#fff3c2" stroke-width="2.6"/>
<rect x="20" y="36" width="160" height="104" rx="5" fill="#fbf1d2" stroke="#d9b76a" stroke-width="2"/>
<path d="M21,38 L94,96 Q100,101 106,96 L179,38" fill="#fff8e2" stroke="#d9b76a" stroke-width="2" stroke-linejoin="round"/>
<circle cx="100" cy="97" r="17" fill="url(#s)" stroke="#5c0b0b"/><path d="M100,85 L102,95 L112,97 L102,99 L100,109 L98,99 L88,97 L98,95 Z" fill="#f6d77a"/></svg>
<div class="k">Eilpost vom Himmel</div>
<h1>Eine Botschaft<br>vom Christkind</h1>
<p>Markus’ Weihnachtswunschzettel 2026</p>`;
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--allow-file-access-from-files'] });
const pg = await (await b.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })).newPage();
const tmp = path.join(ROOT, 'shots', 'og.html'); fs.mkdirSync(path.dirname(tmp), { recursive: true }); fs.writeFileSync(tmp, html);
await pg.goto(pathToFileURL(tmp).href); await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(300);
await pg.screenshot({ path: path.join(ROOT, 'og.jpg'), type: 'jpeg', quality: 86 });
await b.close(); console.log('og.jpg written');
