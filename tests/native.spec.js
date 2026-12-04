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
