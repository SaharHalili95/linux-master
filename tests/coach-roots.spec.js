// Review stages on a root cause, the learner's own day, and accessibility of every coach screen.
const { test, expect } = require('./course-loaded');
const { default: AxeBuilder } = require('@axe-core/playwright');

const fresh = async page => {
  await page.goto('./');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('linux-master-proto', JSON.stringify({ sound: false })); });
  await page.reload();
  await page.waitForFunction(() => window.courseReady && typeof Shell === 'function' && typeof coachRecheckItems === 'function');
};

test('a command line names the root causes it practises', async ({ page }) => {
  await fresh(page);
  const read = await page.evaluate(() => Object.fromEntries(['cd docs', 'cat docs/todo.txt', 'ls ..', 'chmod 600 notes.txt', 'ls -l notes.txt', 'ls -a', 'grep "server started" logs/app.log', 'cp notes.txt b.txt', 'echo hi', 'grep -E "GET /[a-z]+" access.log'].map(l => [l, coachRootsOf(l).sort()])));
  expect(read).toEqual({
    'cd docs': ['path'], 'cat docs/todo.txt': ['path'], 'ls ..': ['path'], 'chmod 600 notes.txt': ['perm'], 'ls -l notes.txt': ['perm'], 'ls -a': [],
    'grep "server started" logs/app.log': ['path', 'quote'], 'cp notes.txt b.txt': ['args'], 'echo hi': [], 'grep -E "GET /[a-z]+" access.log': ['quote'],
  });
});

test('a learner whose commands fail on paths gets a full stage on paths, and typing paths right strengthens them', async ({ page }) => {
  await fresh(page);
  const r = await page.evaluate(() => {
    const d = coachDay();
    S.done = ['L0', 'L1', 'c1', 'L2', 'L3', 'boss', 'u2-L0', 'u2-L1']; S.confuse = {}; S.slips = []; S.mistakes = [];
    S.skill = { path: [4, 0, 0, 3, 0, 0, d, 0] };
    const focus = coachFocus(), where = reviewPool();
    const items = coachBuild(focus, { ...where, extras: coachExtras(focus, where), rand: () => 0.3 });
    const work = items.filter(e => e.type !== 'teach');
    const before = S.skill.path.slice();
    coachRecord(COACH_BANK.find(e => e.accept[0] === 'cat docs/todo.txt'), { ok: true, roots: [] });
    coachRecord({ type: 'scenario', accept: ['cat notes.txt'], prompt: 'x' }, { ok: false, kind: 'forgot' });
    return { focus, size: work.length, onPaths: work.filter(e => coachTouches(e, 'path')).length, before, after: S.skill.path };
  });
  expect(r.focus).toEqual(['path']);
  expect(r.size).toBeGreaterThanOrEqual(8);
  expect(r.onPaths, 'every exercise in a paths stage works on paths').toBe(r.size);
  expect(r.after[1], 'a path typed right counts').toBe(r.before[1] + 1);
  expect(r.after[7]).toBe(r.before[7] + 1);
  expect(r.after[3], 'a miss with no path error is not blamed on paths').toBe(r.before[3]);
});

test("the coach's day turns over at the learner's own midnight", async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-29T23:30:00+02:00'));
  await page.emulateMedia({});
  await fresh(page);
  const r = await page.evaluate(() => ({ late: coachDay(new Date(2026, 10, 29, 23, 30).getTime()), early: coachDay(new Date(2026, 10, 30, 0, 30).getTime()), noon: coachDay(new Date(2026, 10, 29, 12, 0).getTime()) }));
  expect(r.early - r.late, 'half past midnight is the next day').toBe(1);
  expect(r.late, 'noon and half past eleven are the same day').toBe(r.noon);
});

for (const scheme of ['light', 'dark']) {
  test(`accessibility of the coach's screens (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: scheme });
    await fresh(page);
    const axe = async name => (await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()).violations.map(v => `${name}: ${v.id} ${v.nodes.slice(0, 2).map(n => n.target.join(' ')).join(', ')}`);
    await page.evaluate(() => {
      const d = coachDay();
      S.done = ['L0', 'L1', 'c1', 'L2', 'L3', 'boss', 'u2-L0']; S.skill = { 'cmd:head': [4, 0, 2, 0, 0, 0, d, 0], 'cmd:ls': [5, 5, 0, 0, 0, 0, d, 3] }; S.confuse = { 'cat>head': 2 };
      S.slips = [{ uid: 'bank:0', got: 'cat notes.txt', c: 'cmd:head', day: d }]; S.recheck = { 'cmd:tail': { due: d + 1, step: 0 } };
      S.review = { key: 'review-x', day: d, concepts: ['cmd:head'], at: 'u2-L1', variant: 0, done: false, mastered: [] };
      save(); renderPath();
    });
    const problems = [...await axe('path with a review stage')];
    await page.locator('.node.review').scrollIntoViewIfNeeded(); await page.locator('.node.review').click();
    problems.push(...await axe('review stage window'));
    await page.evaluate(() => { closePop(); const fix = coachExtras(['cmd:head'], reviewPool()).produce.find(e => e.fix); startLesson('review-x', [fix], { review: true, practice: true }); });
    problems.push(...await axe('find the mistake'));
    await page.evaluate(() => { closeOverlays(); const u = availableCourse().find(x => x.unit === 2); S.recheck = { 'cmd:head': { due: coachDay(), step: 0 } }; startLesson('u2-L1', withFixture(u, u.lessons[1].exercises)); L.queue = L.queue.filter(e => e.recheck); next(); });
    problems.push(...await axe('check again'));
    await page.evaluate(() => { closeOverlays(); showTab('profile'); });
    await page.locator('#coachKnows').scrollIntoViewIfNeeded();
    problems.push(...await axe('what the coach knows'));
    expect(problems).toEqual([]);
  });
}
