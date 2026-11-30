// The anonymous learning counts: what is counted, what is never sent, and that turning it off stops it.
const { test, expect } = require('./course-loaded');
const { summarize } = require('./learn-report');

// In WebKit a page run by the service worker sends its requests past the test's mock server.
test.use({ serviceWorkers: 'block' });

const fresh = async page => {
  await page.goto('./');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('linux-master-proto', JSON.stringify({ sound: false })); });
  await page.reload();
  await page.waitForFunction(() => window.courseReady && typeof Shell === 'function' && typeof learnCount === 'function');
};
// Answers one typed exercise with each line in turn, pressing Check and Continue.
const answerWith = (page, lines) => page.evaluate(lines => {
  const ex = COACH_BANK[0];
  startLesson('x', [ex]); L.ex.uid = ex.uid;
  for (const line of lines) { L.value = line; onFootButton(); if (L.answered) onFootButton(); }
  closeOverlays();
  return ex.uid;
}, lines);
const box = page => page.evaluate(() => JSON.parse(localStorage.getItem('linux-master-learn-data') || 'null'));

test('nothing is counted or sent until the site is given an address', async ({ page }) => {
  const sent = []; page.on('request', r => { if (/supabase/.test(r.url())) sent.push(r.url()); });
  await fresh(page);
  await answerWith(page, ['cat notes.txt']);
  expect(await box(page)).toBeNull();
  expect(await page.evaluate(() => learnSend(Date.now() + 2 * 86400000))).toBe(false);
  expect(sent).toEqual([]);
});

test('a finished day is sent once, with counts and plain commands only', async ({ page }) => {
  await fresh(page);
  const posts = [];
  // Supabase answers cross-origin requests with these headers; WebKit checks them even for a mocked answer.
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'apikey, authorization, content-type, prefer', 'Access-Control-Allow-Methods': 'POST' };
  await page.route('https://demo.supabase.co/**', async route => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    posts.push({ body: route.request().postDataJSON(), headers: route.request().headers() });
    await route.fulfill({ status: 201, headers: cors, body: '' });
  });
  await page.evaluate(() => Object.assign(LEARN_DATA, { url: 'https://demo.supabase.co', key: 'public-key' }));
  const uid = await answerWith(page, ['cat notes.txt', 'echo sahar@mail.com', 'call 0541234567', 'שלום', 'cat notes.txt', 'cat notes.txt']);
  const today = await page.evaluate(() => coachDay());
  const row = (await box(page)).days[today][uid];
  expect(row.tries).toBe(6);
  expect(row.cmds, 'an address, a long number or Hebrew text never leaves the device').toEqual(['cat notes.txt']);

  expect(await page.evaluate(() => learnSend()), 'today is still going, so it waits').toBe(false);
  expect(await page.evaluate(() => learnSend(Date.now() + 86400000))).toBe(true);
  expect(await page.evaluate(() => learnSend(Date.now() + 86400000)), 'once a day').toBe(false);
  expect(posts.length).toBe(1);
  const [sentRow] = posts[0].body;
  expect(Object.keys(sentRow).sort()).toEqual(['cmds', 'day', 'forgot', 'helped', 'right', 'tries', 'typo', 'uid', 'wrong']);
  expect(sentRow).toMatchObject({ uid, tries: 6, right: 0, cmds: ['cat notes.txt'] });
  expect(sentRow.day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(posts[0].headers.apikey).toBe('public-key');
  expect((await box(page)).days[today], 'a sent day is removed').toBeUndefined();
});

test('a day that fails to send waits, and is dropped after two weeks', async ({ page }) => {
  await fresh(page);
  await page.route('https://demo.supabase.co/**', route => route.fulfill({ status: 500, body: '' }));
  await page.evaluate(() => Object.assign(LEARN_DATA, { url: 'https://demo.supabase.co', key: 'public-key' }));
  const uid = await answerWith(page, ['cat notes.txt']);
  const today = await page.evaluate(() => coachDay());
  expect(await page.evaluate(() => learnSend(Date.now() + 86400000))).toBe(false);
  expect((await box(page)).days[today][uid].tries).toBe(1);
  await page.evaluate(() => learnSend(Date.now() + 16 * 86400000));
  expect((await box(page)).days[today]).toBeUndefined();
});

test('turning sharing off in the profile deletes what was not sent and stops counting', async ({ page }) => {
  await fresh(page);
  await page.evaluate(() => Object.assign(LEARN_DATA, { url: 'https://demo.supabase.co', key: 'public-key' }));
  await answerWith(page, ['cat notes.txt']);
  expect(await box(page)).not.toBeNull();
  await page.evaluate(() => showTab('profile'));
  const toggle = page.locator('#shareToggle');
  await expect(toggle).toBeChecked();
  await expect(page.locator('#shareHelp')).toContainText('בלי שם, חשבון או מזהה');
  await toggle.uncheck();
  expect(await box(page)).toBeNull();
  await answerWith(page, ['cat notes.txt']);
  expect(await box(page)).toBeNull();
  await page.reload();
  await page.waitForFunction(() => typeof learnCount === 'function');
  expect(await page.evaluate(() => S.shareData), 'the choice is kept').toBe(false);
});

test('the nightly report ranks the exercises learners get wrong most', () => {
  const rows = [
    { day: '2026-12-01', uid: 'u2-L1.3', tries: 8, right: 2, typo: 1, forgot: 4, wrong: 1, helped: 2, cmds: ['cat logs/app.log'] },
    { day: '2026-12-02', uid: 'fix:u2-L1.3', tries: 4, right: 1, typo: 0, forgot: 3, wrong: 0, helped: 0, cmds: ['cat logs/app.log', 'tail logs/app.log'] },
    { day: '2026-12-02', uid: 'L0.1', tries: 20, right: 19, typo: 1, forgot: 0, wrong: 0, helped: 0, cmds: [] },
    { day: '2026-12-02', uid: 'L0.2', tries: 3, right: 0, typo: 0, forgot: 3, wrong: 0, helped: 0, cmds: [] },
  ];
  const md = summarize(rows, { 'u2-L1.3': 'show the first lines of app.log' });
  const table = md.split('\n').filter(l => l.startsWith('| יחידה'));
  expect(table[0]).toBe('| יחידה 2 · שיעור 2 · תרגיל 4 | show the first lines of app.log | 12 | 75% | 7 | 1 | 1 | 2 | `cat logs/app.log` `tail logs/app.log` |');
  expect(table[1]).toContain('יחידה 1 · שיעור 1 · תרגיל 2');
  expect(table.length, 'too few answers to rank').toBe(2);
  expect(md).toContain('2 ימים, 3 תרגילים, 35 תשובות, 63% נכונות.');
  expect(md).toContain('- `cat logs/app.log` (2)');
});
