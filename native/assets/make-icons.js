// Draws the store icon, Android's adaptive icon layers and the splash from the mascot of icon-512.png, so they match
// the site's icon and stay sharp at 1024. Run: node native/assets/make-icons.js
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', '..');
const { chromium } = require(require.resolve('@playwright/test', { paths: [path.join(root, 'tests')] }));
const NAVY = '#081129';
// The happy mascot as icon-512.png was drawn from it (prototype/app.js and styles.css of commit b6a9505), with the
// colours written in, so later changes to the app's mascot styles cannot change the icon.
const MASCOT = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" overflow="visible">'
  + '<rect x="12" y="18" width="76" height="66" rx="18" fill="#2b3a33" stroke="#9be46d" stroke-width="3"/>'
  + '<rect x="12" y="18" width="76" height="16" rx="8" fill="#3a4d44"/>'
  + '<circle cx="24" cy="26" r="2.6" fill="#ff6b6b"/><circle cx="32" cy="26" r="2.6" fill="#f7c531"/><circle cx="40" cy="26" r="2.6" fill="#58c43b"/>'
  + '<circle cx="37" cy="50" r="7" fill="#fff"/><circle cx="63" cy="50" r="7" fill="#fff"/>'
  + '<circle cx="38.5" cy="51" r="3.4" fill="#1d2421"/><circle cx="64.5" cy="51" r="3.4" fill="#1d2421"/>'
  + '<path d="M38 64 Q50 76 62 64" fill="none" stroke="#9be46d" stroke-width="4" stroke-linecap="round"/>'
  + '<rect x="20" y="84" width="14" height="8" rx="4" fill="#2b3a33"/><rect x="66" y="84" width="14" height="8" rx="4" fill="#2b3a33"/>'
  + '</svg>';

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 2732, height: 2732 } });
  const draw = async (size, box, background) => {
    await page.setContent(`<body style="margin:0;background:transparent"><div style="position:relative;width:${size}px;height:${size}px;background:${background};overflow:hidden">`
      + `<div style="position:absolute;left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.w}px">${MASCOT.replace('<svg ', '<svg width="100%" height="100%" ')}</div></div></body>`);
    return page.screenshot({ clip: { x: 0, y: 0, width: size, height: size }, omitBackground: background === 'transparent' });
  };
  const lab = await browser.newPage();
  // The bounds of everything that is not background, the farthest drawn pixel from the centre, and the mean
  // channel difference from a second image of the same size.
  const measure = (png, other) => lab.evaluate(async ({ a, b }) => {
    const pixels = async b64 => {
      const bmp = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))]));
      const c = new OffscreenCanvas(bmp.width, bmp.height), g = c.getContext('2d');
      g.drawImage(bmp, 0, 0);
      return g.getImageData(0, 0, bmp.width, bmp.height);
    };
    const A = await pixels(a), n = A.width, d = A.data;
    let x0 = n, y0 = n, x1 = -1, y1 = -1, far = 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4;
      if (d[i + 3] > 8 && d[i] + d[i + 1] + d[i + 2] > 24) {
        x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
        far = Math.max(far, Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2));
      }
    }
    let diff = null;
    if (b) { const B = (await pixels(b)).data; let s = 0; for (let i = 0; i < d.length; i++) if (i % 4 !== 3) s += Math.abs(d[i] - B[i]); diff = s / (d.length * 0.75); }
    return { x0, y0, x1, y1, far, diff };
  }, { a: png.toString('base64'), b: other ? other.toString('base64') : null });

  // 1. Fit the mascot onto icon-512.png: match the drawn bounds, then nudge to the smallest difference.
  const target = fs.readFileSync(path.join(root, 'icon-512.png'));
  const want = await measure(target), got = await measure(await draw(512, { x: 0, y: 0, w: 512 }, '#000'));
  const k = (want.x1 - want.x0) / (got.x1 - got.x0);
  let best = { box: { x: want.x0 - got.x0 * k, y: want.y0 - got.y0 * k, w: 512 * k } };
  best.diff = (await measure(await draw(512, best.box, '#000'), target)).diff;
  for (const step of [2, 1, 0.5, 0.25]) {
    for (let moved = true; moved;) {
      moved = false;
      for (const [dx, dy, dw] of [[step, 0, 0], [-step, 0, 0], [0, step, 0], [0, -step, 0], [0, 0, step], [0, 0, -step]]) {
        const box = { x: best.box.x + dx, y: best.box.y + dy, w: best.box.w + dw };
        const { diff } = await measure(await draw(512, box, '#000'), target);
        if (diff < best.diff) { best = { box, diff }; moved = true; }
      }
    }
  }
  console.log(`fit to icon-512.png: box ${JSON.stringify(best.box)}, mean channel difference ${best.diff.toFixed(2)}`);
  if (best.diff >= 3) throw new Error('the drawn icon does not match icon-512.png closely enough');
  const out = name => path.join(__dirname, name);
  fs.writeFileSync(out('icon-only.png'), await draw(1024, { x: best.box.x * 2, y: best.box.y * 2, w: best.box.w * 2 }, '#000'));

  // 2. Android's adaptive foreground: everything drawn stays inside the 66 dp circle of the 108 dp layer.
  const full = await measure(await draw(1024, { x: 0, y: 0, w: 1024 }, 'transparent'));
  const safe = 1024 * 33 / 108, f = (safe - 6) / full.far;
  const fgPng = await draw(1024, { x: 512 - 512 * f, y: 512 - 512 * f, w: 1024 * f }, 'transparent');
  console.log(`adaptive foreground: farthest pixel ${(await measure(fgPng)).far.toFixed(1)} px from the centre, safe radius ${safe.toFixed(1)} px`);
  fs.writeFileSync(out('icon-foreground.png'), fgPng);
  await page.setContent('<body style="margin:0;background:#000"></body>');
  fs.writeFileSync(out('icon-background.png'), await page.screenshot({ clip: { x: 0, y: 0, width: 1024, height: 1024 } }));

  // 3. The splash: the mascot in the middle, on the app's background, about half a phone's width when shown.
  const s = 760, splash = await draw(2732, { x: (2732 - s) / 2, y: (2732 - s) / 2, w: s }, NAVY);
  fs.writeFileSync(out('splash.png'), splash);
  fs.writeFileSync(out('splash-dark.png'), splash);
  await browser.close();
}

main().catch(err => { console.error(err.message); process.exit(1); });
