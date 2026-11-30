// The feedback names only the differences that change the result, checked in the simulator.
const { test, expect } = require('./course-loaded');

test('feedback names only what made the answer wrong, and a command typed without Enter still runs on Check', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('linux-master-proto', JSON.stringify({ sound: false })); });
  await page.reload();
  await page.waitForFunction(() => window.courseReady && typeof Shell === 'function' && typeof coachExtras === 'function');
  const r = await page.evaluate(() => {
    const ex = withFixture(UNIT_3, [...UNIT_3.lessons.flatMap(l => l.exercises), ...UNIT_3.boss.exercises]).find(e => e.solve?.[0] === 'echo go > plan.txt');
    const run = c => { const i = document.querySelector('.term.live textarea'); i.value = c; i.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); return document.querySelector('.coach')?.textContent; };
    const note = () => document.querySelector('.fb-note').textContent.replace(/‎/g, '');
    const out = {};
    S.skill = {};
    startLesson('x', [ex]); out.looked = run('ls'); run('echo "go" >> file.txt'); onFootButton();
    out.wrongFile = note(); out.mark = document.querySelector('.fb-sol mark')?.textContent; out.blamed = Object.keys(S.skill).filter(c => S.skill[c][3] > 0);
    closeOverlays(); startLesson('x', [ex]); run('ls'); document.querySelector('.term.live textarea').value = 'echo "go" >> plan.txt'; onFootButton();
    out.pending = document.querySelector('#foot').className;
    closeOverlays(); startLesson('x', [ex]); run('cat notes.txt'); out.cat = document.querySelector('.coach').textContent;
    const scen = { type: 'scenario', prompt: 'x', accept: ['grep -c ERROR logs/app.log'], fx: homeFixture };
    closeOverlays(); startLesson('x', [scen]); L.value = 'grep -c "ERROR" logs/app.log'; onFootButton(); out.quoted = document.querySelector('#foot').className;
    closeOverlays(); startLesson('x', [scen]); L.value = 'grep -v ERROR logs/app.log'; onFootButton(); out.option = note();
    return out;
  });
  expect(r.looked).toBe('טוב שבדקתם מה יש. עכשיו בצעו את המשימה.');
  expect(r.wrongFile, 'quotes around go and >> on a new file change nothing, so only the file name is named').toBe('הפקודה echo נכונה. כתבתם file.txt במקום plan.txt.');
  expect(r.mark).toBe('plan.txt');
  expect(r.blamed, 'a wrong file name is not blamed on a concept').toEqual([]);
  expect(r.pending, 'typed then Check: it runs first, and >> with quotes is accepted').toContain('good');
  expect(r.cat, 'cat is a real mix-up, not looking around').not.toContain('טוב שבדקתם');
  expect(r.quoted).toContain('good');
  expect(r.option).toBe('הפקודה grep נכונה. כתבתם -v במקום -c.');
});
