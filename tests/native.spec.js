const { test, expect } = require('./course-loaded');
const fs = require('fs');
const os = require('os');
const path = require('path');

const root = path.join(__dirname, '..');
const deployed = () => {
  const yml = fs.readFileSync(path.join(root, '.github/workflows/pages.yml'), 'utf8');
  return [...yml.matchAll(/^\s*cp (?:-r )?(.*) _site\/$/gm)].flatMap(m => m[1].split(/\s+/));
};
const filesUnder = dir => fs.readdirSync(dir, { recursive: true }).filter(f => !f.split(path.sep).some(p => p.startsWith('.')) && fs.statSync(path.join(dir, f)).isFile()).sort();
const TAG = '<script src="native.js"></script>';

test.describe('native build', () => {
  let out;
  test.beforeAll(() => {
    const { buildWeb } = require('../native/build-web.js');
    out = fs.mkdtempSync(path.join(os.tmpdir(), 'lm-www-'));
    buildWeb({ root, out });
  });
  test.afterAll(() => { if (out) fs.rmSync(out, { recursive: true, force: true }); });

  test('native build ships what Pages deploys, without the service worker', () => {
    expect(fs.readdirSync(out).sort()).toEqual([...deployed().filter(f => f !== 'sw.js'), 'native.js'].sort());
    for (const dir of deployed().filter(f => fs.statSync(path.join(root, f)).isDirectory())) expect(filesUnder(path.join(out, dir)), dir).toEqual(filesUnder(path.join(root, dir)));
    for (const file of deployed().filter(f => f !== 'sw.js' && !f.endsWith('.html') && fs.statSync(path.join(root, f)).isFile())) expect(fs.readFileSync(path.join(out, file)).equals(fs.readFileSync(path.join(root, file))), file).toBe(true);
  });

  test('native build keeps learning data off', () => {
    expect(fs.readFileSync(path.join(out, 'learn-data.js'), 'utf8')).toContain("const LEARN_DATA = { url: '', key: '' };");
  });

  test('native build loads native.js on both pages', () => {
    for (const page of ['index.html', 'legal.html']) {
      const html = fs.readFileSync(path.join(out, page), 'utf8'), source = fs.readFileSync(path.join(root, page), 'utf8');
      expect(html.split(TAG).length - 1, page).toBe(1);
      expect(html.replace(TAG, ''), page).toBe(source);
      expect(html.indexOf(TAG), page).toBeLessThan(html.indexOf('</body>'));
      expect(source, page).not.toContain('native.js');
    }
  });
});

// Stands in for the app shell: records what native.js asks of it, and lets a test press Android's back button.
function fakeApp() {
  const log = window.nativeLog = { calls: [], back: [], cancel: false, downloads: 0 };
  const click = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (this.download) log.downloads++; return click.call(this); };
  window.Capacitor = {
    isNativePlatform: () => true,
    getPlatform: () => 'android',
    Plugins: {
      App: { addListener: async (event, fn) => { if (event === 'backButton') log.back.push(fn); return { remove: async () => {} }; }, minimizeApp: async () => { log.calls.push(['minimizeApp']); } },
      Filesystem: { writeFile: async options => { log.calls.push(['writeFile', options]); return { uri: `file:///cache/${options.path}` }; } },
      Share: { share: async options => { log.calls.push(['share', options]); if (log.cancel) throw new Error('Share canceled'); return {}; } },
    },
  };
}
const nativeJs = path.join(root, 'native/native.js');
async function openApp(page, url = './') {
  await page.addInitScript(fakeApp);
  await page.goto(url);
  await page.addScriptTag({ path: nativeJs });
}
const back = page => page.evaluate(() => Promise.all(window.nativeLog.back.map(fn => fn({ canGoBack: history.length > 1 }))));
const calls = (page, name) => page.evaluate(n => window.nativeLog.calls.filter(c => c[0] === n).map(c => c[1] ?? null), name);
async function startLesson(page) {
  await page.locator('.node.current').click();
  await page.locator('#pop .btn').click();
  await expect(page.locator('#lesson')).toBeVisible();
}

test.describe('inside the app', () => {
  test('back closes the editor and keeps the lesson', async ({ page }) => {
    await openApp(page);
    await page.evaluate(() => { const ex = UNIT_5.lessons[0].exercises.find(e => e.type === 'choice'); startLesson('u5-L0', [{ ...ex, fx: homeFixture }]); });
    await page.locator('#editBtn').click();
    await expect(page.locator('#editor')).toBeVisible();
    await back(page);
    await expect(page.locator('#editor')).toBeHidden();
    await expect(page.locator('#lesson')).toBeVisible();
  });

  test('back closes the track sheet', async ({ page }) => {
    await openApp(page);
    await page.locator('#trackBtn').click();
    await expect(page.locator('#trackSheet')).toBeVisible();
    await back(page);
    await expect(page.locator('#trackSheet')).toBeHidden();
    expect(await calls(page, 'minimizeApp')).toEqual([]);
  });

  test('back closes the lives sheet', async ({ page }) => {
    await openApp(page);
    await page.locator('#livesChip').click();
    await expect(page.locator('#livesSheet')).toBeVisible();
    await back(page);
    await expect(page.locator('#livesSheet')).toBeHidden();
  });

  test('back closes the unit pop', async ({ page }) => {
    await openApp(page);
    await page.locator('.node.current').click();
    await expect(page.locator('#pop')).toBeVisible();
    await back(page);
    await expect(page.locator('#pop')).toHaveCount(0);
    expect(await calls(page, 'minimizeApp')).toEqual([]);
  });

  test('back on the streak screen continues like its button', async ({ page }) => {
    await openApp(page);
    await page.evaluate(() => { document.getElementById('streakScreen').hidden = false; });
    await back(page);
    await expect(page.locator('#streakScreen')).toBeHidden();
  });

  test('back on the end screen takes the way back to the path when there is one', async ({ page }) => {
    await openApp(page);
    await page.evaluate(() => { document.getElementById('end').hidden = false; endButtons(() => {}, 'stay', closeOverlays); });
    await back(page);
    await expect(page.locator('#end')).toBeHidden();
    await page.evaluate(() => { document.getElementById('end').hidden = false; endButtons(closeOverlays); });
    await back(page);
    await expect(page.locator('#end')).toBeHidden();
  });

  test('back leaves a lesson with no answers yet', async ({ page }) => {
    await openApp(page);
    await startLesson(page);
    await back(page);
    await expect(page.locator('#lesson')).toBeHidden();
  });

  test('back in a lesson with answers asks first', async ({ page }) => {
    await openApp(page);
    await startLesson(page);
    await page.evaluate(() => { L.correct = 1; });
    let asked = '';
    page.once('dialog', dialog => { asked = dialog.type(); dialog.dismiss(); });
    await back(page);
    expect(asked).toBe('confirm');
    await expect(page.locator('#lesson')).toBeVisible();
  });

  test('back on another tab returns to Learn, and on Learn leaves the app', async ({ page }) => {
    await openApp(page);
    await page.locator('.tabbar button[data-tab="profile"]').click();
    await back(page);
    await expect(page.locator('#learn')).toHaveClass(/active/);
    expect(await calls(page, 'minimizeApp')).toEqual([]);
    await back(page);
    expect(await calls(page, 'minimizeApp')).toHaveLength(1);
  });

  test('back on the legal page goes to the course', async ({ page }) => {
    await openApp(page, './legal.html');
    await back(page);
    await expect(page.locator('#learn')).toBeVisible();
  });

  test('backup goes through the share sheet', async ({ page }) => {
    await openApp(page);
    await page.locator('.tabbar button[data-tab="profile"]').click();
    await page.locator('#backupBtn').click();
    await expect.poll(() => calls(page, 'share')).toHaveLength(1);
    const [written] = await calls(page, 'writeFile'), [shared] = await calls(page, 'share');
    expect(written.path).toMatch(/^linux-master-learn-\d{4}-\d{2}-\d{2}\.json$/);
    expect([written.directory, written.encoding]).toEqual(['CACHE', 'utf8']);
    expect(JSON.parse(written.data)).toMatchObject({ app: 'linux-master-learn', format: 1 });
    expect(shared.files).toEqual([`file:///cache/${written.path}`]);
    expect(await page.evaluate(() => window.nativeLog.downloads)).toBe(0);
  });

  test('a closed share sheet ends quietly', async ({ page }) => {
    await openApp(page);
    await page.evaluate(() => { window.nativeLog.cancel = true; });
    await page.locator('.tabbar button[data-tab="profile"]').click();
    await page.locator('#backupBtn').click();
    await expect.poll(() => calls(page, 'share')).toHaveLength(1);
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.nativeLog.downloads)).toBe(0);
  });

  test('question reports are shared as text', async ({ page }) => {
    await openApp(page);
    await page.evaluate(() => { S.reports = [{ uid: 'u1-L0-1', type: 'layout', lang: 'he', text: 'x', note: 'y' }]; return shareReports(); });
    const [shared] = await calls(page, 'share');
    expect(shared.text).toContain('u1-L0-1');
    expect(shared.files).toBeUndefined();
  });

  test('outside the app native.js changes nothing', async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto('./');
    const before = await page.evaluate(() => [navigator.share, navigator.canShare].map(f => typeof f));
    await page.evaluate(() => { window.shareBefore = navigator.share; });
    await page.addScriptTag({ path: nativeJs });
    expect(await page.evaluate(() => [navigator.share, navigator.canShare].map(f => typeof f))).toEqual(before);
    expect(await page.evaluate(() => navigator.share === window.shareBefore)).toBe(true);
    expect(errors).toEqual([]);
  });
});
