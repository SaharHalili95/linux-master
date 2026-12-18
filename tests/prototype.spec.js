const { test, expect } = require('./course-loaded');
const fs = require('fs');
const path = require('path');

const SHOTS = process.env.PROTO_SHOTS;
// The language button is labelled in the other language on purpose; everything else must match the UI language.
// Every region is laid out first: the ones far down the path are skipped (content-visibility) and have no innerText.
const hebrewOnScreen = () => {
  const regions = [...document.querySelectorAll('#path .region')];
  for (const r of regions) r.style.contentVisibility = 'visible';
  const text = document.body.innerText;
  for (const r of regions) r.style.contentVisibility = '';
  return text.replace(document.getElementById('langBtn').innerText, '').match(/[\u0590-\u05ff]+/g);
};

// Answers the current exercise correctly by reading the lesson state, the way a learner who knows the answer would.
async function solve(page, lang = 'he') {
  if (lang === 'en') expect(await page.evaluate(hebrewOnScreen), 'Hebrew in English UI').toBeNull();
  const ex = await page.evaluate(() => ({ type: L.ex.type, plain: L.ex.plain, answer: L.ex.answer, solution: L.ex.solution, before: L.ex.before, uid: L.ex.uid, boss: L.ex.boss && { word: L.ex.boss.word, dir: L.ex.boss.hideIn } }));
  if (ex.type === 'teach') { await page.click('#checkBtn'); return ex; }
  if (ex.type === 'choice' || ex.type === 'output') await page.evaluate(v => [...document.querySelectorAll('.opt')].find(b => b.dataset.value === v).click(), ex.type === 'output' ? ex.solution : ex.plain ? '0' : ex.answer);
  if (ex.type === 'sentence') await page.locator('.chips .tile').filter({ hasText: new RegExp(`^${ex.answer.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).click();
  if (ex.type === 'fill') await page.locator('.chips .tile', { hasText: ex.answer }).click();
  if (ex.type === 'tiles') for (const word of ex.answer.split(' ')) await page.locator('.bank .tile', { hasText: word }).filter({ hasText: new RegExp(`^${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).first().click();
  if (ex.type === 'match') {
    const pairs = await page.evaluate(() => L.ex.pairs.map(p => p[0]));
    for (const key of pairs) { await page.locator(`.pair.cmd[data-key="${key}"]`).click(); await page.locator(`.pair.mean[data-key="${key}"]`).click(); }
  }
  if (ex.type === 'terminal') {
    for (const c of await page.evaluate(() => L.ex.solve)) { await page.fill('.term-input textarea', c); await page.press('.term-input textarea', 'Enter'); }
    if (await page.evaluate(() => !!L.ex.ask)) await page.locator(`[data-ask="${await page.evaluate(() => L.expected)}"]`).click();
  }
  if (ex.type === 'scenario') await page.fill('#scenarioCmd', await page.evaluate(() => L.ex.accept[0]));
  if (ex.type === 'boss') {
    for (const c of [`ls -a ${ex.boss.dir}`, `cat ${ex.boss.dir}/.code`]) { await page.fill('.term-input textarea', c); await page.press('.term-input textarea', 'Enter'); }
    await expect(page.locator('.goals li.done')).toHaveCount(2);
    await expect(page.locator('.term')).toContainText(`The password is: ${ex.boss.word}`);
    await expect(page.locator('#exPrompt')).toContainText(`cat ${ex.boss.dir}/.code`);
    await page.fill('#codeWord', ex.boss.word);
  }
  if (SHOTS && ex.type !== 'match') await page.screenshot({ path: `${SHOTS}/ex-${ex.uid}-${ex.type}.png` });
  if (ex.type !== 'match') await page.click('#checkBtn');
  await expect(page.locator('#foot')).toHaveClass(/good|saved/);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/ex-${ex.uid}-${ex.type}-good.png` });
  await page.click('#checkBtn');
  return ex;
}

for (const lang of ['he', 'en']) test(`prototype: play the whole unit, chest and boss, with streak, XP and quests (${lang})`, async ({ page }) => {
  test.setTimeout(240_000);
  const errors = [];
  // WebKit reports a first-visit offline fetch that a navigation cancelled; that fetch is retried on the next visit.
  page.on('pageerror', e => { if (!String(e).includes('Fetch API cannot load')) errors.push(String(e)); });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await page.evaluate(l => { localStorage.clear(); localStorage.setItem('lang', l); }, lang);
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('dir', lang === 'he' ? 'rtl' : 'ltr');
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/path-start-${lang}.png` });

  for (const node of ['L0', 'L1', 'c1', 'L2', 'L3', 'boss']) {
    await page.locator('.node.current').click();
    await page.locator('#pop .btn').click();
    if (node === 'c1') continue;
    while (await page.locator('#lesson').isVisible()) await solve(page, lang);
    await expect(page.locator('#end')).toBeVisible();
    if (SHOTS && node === 'L0') await page.screenshot({ path: `${SHOTS}/end-L0-${lang}.png` });
    await page.click('#endBtn');
    if (node === 'L0') { await expect(page.locator('#streakScreen')).toBeVisible(); if (SHOTS) await page.screenshot({ path: `${SHOTS}/streak.png` }); await page.click('#streakBtn'); }
  }
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('linux-master-proto')));
  expect(state.done).toEqual(['L0', 'L1', 'c1', 'L2', 'L3', 'boss']);
  expect(state.streak).toBe(1);
  expect(state.xp).toBe(4 * 15 + 25);
  expect(state.gems).toBe(15 + 30);
  await expect(page.locator('.node.boss.done')).toHaveCount(1);
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/path-done.png`, fullPage: true });
  await page.click('[data-tab="quests"]');
  await expect(page.locator('.quest.done')).toHaveCount(3);
  if (lang === 'en') expect(await page.evaluate(hebrewOnScreen)).toBeNull();
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/quests-${lang}.png` });
  expect(errors).toEqual([]);
});

test('prototype: a wrong answer turns the bar red, comes back at the end, and lands in practice', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.locator('.node.current').click();
  await page.locator('#pop .btn').click();
  await page.click('#checkBtn');
  await page.locator('.opt[data-value="ls"]').click();
  await page.click('#checkBtn');
  await expect(page.locator('#foot')).toHaveClass(/bad/);
  await expect(page.locator('#fbDetail')).toContainText('ls מציגה מה יש בתיקייה');
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/wrong.png` });
  await page.click('#checkBtn');
  const tail = await page.evaluate(() => L.queue.at(-1));
  expect(tail).toMatchObject({ uid: 'L0.1', retry: true });
  expect(await page.evaluate(() => S.mistakes)).toEqual(['L0.1']);
});

const AxeBuilder = require('@axe-core/playwright').default;
for (const scheme of ['light', 'dark']) {
  test(`prototype: accessibility of path, lesson, feedback and end screens (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: scheme });
    await page.goto('./');
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    const axe = async name => {
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      return r.violations.map(v => `${name}: ${v.id} ${v.nodes.slice(0, 2).map(n => n.target.join(' ')).join(', ')}`);
    };
    const problems = [...await axe('path')];
    await page.locator('.node.current').click();
    problems.push(...await axe('popover'));
    await page.locator('#pop .btn').click();
    problems.push(...await axe('teach'));
    await page.click('#checkBtn');
    problems.push(...await axe('choice'));
    await page.locator('.opt[data-value="ls"]').click();
    await page.click('#checkBtn');
    problems.push(...await axe('wrong'));
    for (const tab of ['practice', 'quests', 'profile']) { await page.evaluate(() => closeOverlays()); await page.click(`[data-tab="${tab}"]`); problems.push(...await axe(tab)); }
    expect(problems).toEqual([]);
  });
}

test('the app opens in Learn mode with no Trivia switch, and the old Trivia address still works', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveURL(/:\d+\/$/);
  await expect(page.locator('.node.current')).toBeVisible();
  await expect(page.locator('.mode-switch')).toHaveCount(0);
  await page.goto('./?mode=trivia');
  await expect(page.locator('.level-card')).toHaveCount(8);
  await page.goto('./');
  await expect(page.locator('.node.current')).toBeVisible();
});

test('the old Trivia page links to Learn mode, with no beta card left', async ({ page }) => {
  await page.goto('./?mode=trivia');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator('.beta-card')).toHaveCount(0);
  await page.click('#langBtn');
  await expect(page.locator('.mode-switch .mode.on')).toHaveText('🎯 Trivia');
  await page.click('#modeLearn');
  await expect(page).toHaveURL(/:\d+\/$/);
  await expect(page.locator('.node.current')).toBeVisible();
});

test('visiting classic Trivia does not replace the main page in the offline cache', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright WebKit does not support service workers');
  await page.goto('./');
  await page.waitForFunction(() => window.learnKept, null, { timeout: 30000 });
  await page.goto('./classic/');
  await expect(page.locator('.level-card')).toHaveCount(8);
  await context.setOffline(true);
  await page.goto('./');
  await expect(page.locator('.node.current')).toBeVisible();
  await page.goto('./classic/');
  await expect(page.locator('.level-card')).toHaveCount(8);
  await context.setOffline(false);
});

test('Learn mode works offline after a first visit, fonts and every unit included', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright WebKit does not support service workers');
  await page.goto('./');
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await page.waitForFunction(() => window.learnKept);
  expect(await page.evaluate(() => localStorage.getItem('learnOffline')), 'one visit is enough').toBe('1');
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('.node.current')).toBeVisible();
  expect(await page.evaluate(() => COURSE.length)).toBeGreaterThanOrEqual(83);
  const artCached = await page.evaluate(async () => Promise.all(window.worldCharacterCatalog.assetPaths().map(async path => (await fetch(path)).ok)));
  expect(artCached).toEqual(Array(6).fill(true));
  const faces = await page.evaluate(async () => [...await document.fonts.load('700 16px Rubik', 'שלום'), ...await document.fonts.load('16px "JetBrains Mono"', 'ls')].map(f => `${f.family} ${f.status}`));
  expect(faces).toEqual(expect.arrayContaining(['Rubik loaded', 'JetBrains Mono loaded']));
  await page.goto('./');
  await expect(page).toHaveURL(/:\d+\/$/);
  await page.click('.node.current'); await page.locator('#pop .btn').click();
  await expect(page.locator('#lesson')).toBeVisible();
  await expect(page.locator('#exBody')).not.toBeEmpty();
  await context.setOffline(false);
});

test('the path never scrolls sideways, even with a popover open on the outermost node', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('linux-master-proto', JSON.stringify({ done: ['L0', 'L1'] })); });
  await page.reload();
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(await overflow()).toBeLessThanOrEqual(0);
  await page.locator('.node.current').click();
  await expect(page.locator('#pop')).toBeVisible();
  expect(await overflow()).toBeLessThanOrEqual(0);
  const box = await page.locator('#pop').boundingBox(), width = page.viewportSize().width;
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(width);
});

test('the language button switches Learn mode and the choice is remembered', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator('.tabbar [data-tab="learn"]')).toContainText('לימוד');
  await page.click('#langBtn');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  await expect(page.locator('.tabbar [data-tab="learn"]')).toContainText('Learn');
  await expect(page.locator('.unit-banner h2').first()).toHaveText('Where am I?');
  await page.reload();
  await expect(page.locator('#langBtn')).toHaveText('עב');
  await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
});

for (const lang of ['he', 'en']) test(`the top bar fits a small phone, with streak and gems visible (${lang})`, async ({ page }) => {
  await page.goto('./');
  await page.evaluate(l => { localStorage.clear(); localStorage.setItem('lang', l); }, lang);
  await page.reload();
  const width = page.viewportSize().width;
  for (const sel of ['#livesChip', '#langBtn', '.chip.streak', '.chip.gems']) {
    const box = await page.locator(sel).boundingBox();
    expect(box.x, sel).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, sel).toBeLessThanOrEqual(width);
  }
});

for (const lang of ['he', 'en']) test(`match tiles form an even grid on a phone (${lang})`, async ({ page }) => {
  await page.goto('./');
  await page.evaluate(l => { localStorage.clear(); localStorage.setItem('lang', l); }, lang);
  await page.reload();
  const boxes = await page.evaluate(() => COURSE[0].lessons.flatMap(l => l.exercises).filter(e => e.type === 'match').map(ex => {
    startLesson('layout', [ex]);
    return [...document.querySelectorAll('.pair')].map(b => { const r = b.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; });
  }));
  const width = page.viewportSize().width;
  for (const tiles of boxes) {
    expect(new Set(tiles.map(t => `${t.w}x${t.h}`)).size).toBe(1);
    expect(new Set(tiles.map(t => t.x)).size).toBe(2);
    expect(new Set(tiles.map(t => t.y)).size).toBe(tiles.length / 2);
    for (const t of tiles) expect(t.x + t.w).toBeLessThanOrEqual(width);
  }
});

test('"what will it print?" shows the files the command reads, and nothing for made-up files', async ({ page }) => {
  await page.goto('./');
  const seen = await page.evaluate(() => COURSE.filter(u => !u.locked && !u.exam).flatMap(unit => withFixture(unit, unit.lessons.flatMap(l => l.exercises))).filter(ex => ex.type === 'output').map(ex => {
    startLesson('peek', [ex]);
    return { cmd: ex.cmd, files: [...document.querySelectorAll('.file-peek-h')].map(h => h.textContent) };
  }));
  const of = cmd => seen.find(s => s.cmd === cmd).files;
  expect(of('cat todo.txt')).toEqual([expect.stringContaining('todo.txt')]);
  expect(of('cat readme.txt')).toEqual([expect.stringContaining('readme.txt')]);
  expect(of('grep ERROR logs/app.log | wc -l')).toEqual([expect.stringContaining('logs/app.log')]);
  expect(of('cat nothing.txt')).toEqual([]);
  expect(of('cat x.txt')).toEqual([]);
});

test('every exercise fits the screen width, with no sideways scrolling', async ({ page }) => {
  test.setTimeout(360_000);
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const wide = await page.evaluate(() => COURSE.filter(u => !u.locked && !u.exam).flatMap(unit => withFixture(unit, [...unit.lessons.flatMap(l => l.exercises), ...(unit.boss.exercises || [])])).flatMap(ex => {
    startLesson('layout', [ex]);
    if (ex.type === 'teach') $('checkBtn').click();
    const main = $('lessonMain');
    return main.scrollWidth > main.clientWidth || document.documentElement.scrollWidth > innerWidth ? [tr(ex.prompt) || ex.cmd] : [];
  }));
  expect(wide).toEqual([]);
});

test('the start bubble never covers the finished lesson above it', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('linux-master-proto', JSON.stringify({ done: ['L0'] })); });
  await page.reload();
  const tip = await page.locator('.start-tip').boundingBox();
  const above = await page.locator('.node-row:has(.start-tip)').locator('xpath=preceding-sibling::*[1]').locator('.node').boundingBox();
  expect(tip.y).toBeGreaterThanOrEqual(above.y + above.height);
});

test('saved progress survives new units, and the path opens scrolled to the current lesson', async ({ page }) => {
  await page.goto('./');
  const keys = await page.evaluate(() => { const open = COURSE.filter(u => !u.locked); return open.slice(0, -1).flatMap(unitNodes).map(n => n.key); });
  await page.evaluate(done => { localStorage.clear(); localStorage.setItem('linux-master-proto', JSON.stringify({ done })); }, keys);
  await page.reload();
  await expect(page.locator('.node.current')).toBeInViewport();
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('linux-master-proto')));
  expect(state.done).toEqual(keys);
});

test('mock exams sit in part 12, the last part, and keep saved progress', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('linux-master-proto', JSON.stringify({ sound: false, done: ['u78-exam'] })); });
  await page.reload();
  const parts = await page.evaluate(() => ({ last: Math.max(...COURSE.map(u => u.section)), exams: [...new Set(COURSE.filter(u => u.exam).map(u => u.section))] }));
  expect(parts).toEqual({ last: 12, exams: [12] });
  await expect(page.locator('.region[data-part="12"] .unit-banner[data-unit="78"] + .nodes .node.exam')).toHaveClass(/\bdone\b/);
});

test('every part gets one header, in order, and units show their exams', async ({ page }) => {
  await page.goto('./');
  const parts = await page.evaluate(() => [...new Set(COURSE.map(u => u.section))]);
  await expect(page.locator('.part-header')).toHaveCount(parts.length);
  const order = await page.evaluate(() => COURSE.map(u => [u.section, u.unit]));
  expect(order, 'units read in order inside each part').toEqual([...order].sort((a, b) => a[0] - b[0] || a[1] - b[1]));
  expect(await page.locator('.part-header').evaluateAll(els => els.map(e => Number(e.dataset.part)))).toEqual(parts);
  await expect(page.locator('.unit-banner').first().locator('.exam-chip', { hasText: 'LPIC' })).toHaveCount(1);
});

test('a recorded output card shows the command, where it was recorded, and the real output as the answer', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => startLesson('rec-test', [{ type: 'output', prompt: WHAT, rec: 'ubuntu-uname-m', wrongText: ['arm64', 'i386'] }]));
  await expect(page.locator('.rec-label')).toHaveCount(0);
  await expect(page.locator('.term')).toContainText('uname -m');
  await page.locator('.opt', { hasText: 'x86_64' }).click();
  await page.click('#checkBtn');
  await expect(page.locator('#foot')).toHaveClass(/good/);
});

test('a scenario accepts any listed command, however it is spaced, and rejects others', async ({ page }) => {
  await page.goto('./');
  const ex = { type: 'scenario', prompt: { he: 'בדקו את nginx', en: 'Check nginx' }, rec: 'ubuntu-uname', accept: ['systemctl status nginx', 'systemctl status nginx.service'] };
  await page.evaluate(ex => startLesson('scenario-test', [ex]), ex);
  await expect(page.locator('.rec-label')).toHaveCount(0);
  await expect(page.locator('.term #scenarioCmd')).toBeVisible();
  await page.fill('#scenarioCmd', '  systemctl   status nginx.service ');
  await page.press('#scenarioCmd', 'Enter');
  await expect(page.locator('#foot')).toHaveClass(/good/);
  await page.evaluate(ex => startLesson('scenario-test', [ex]), ex);
  await page.fill('#scenarioCmd', 'systemctl start nginx');
  await page.click('#checkBtn');
  await expect(page.locator('#foot')).toHaveClass(/bad/);
  await expect(page.locator('#fbDetail')).toContainText('systemctl status nginx');
});

test('a typed command that means the same is accepted: long options, --opt=value, flag order, merged flags, sudo, quotes', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => window.courseReady);
  const verdicts = await page.evaluate(() => {
    const scenarios = COURSE.flatMap(u => [...(u.lessons || []).flatMap(l => l.exercises), ...(u.boss?.exercises || [])]).filter(e => e.type === 'scenario');
    const judge = (answer, typed) => { const ex = scenarios.find(e => e.accept.includes(answer)); return CHECK.scenario({ ...ex, fx: ex.fx || unitFixture }, typed).ok; };
    return {
      right: [['journalctl -b -1', 'journalctl --boot=-1'], ['journalctl -b -1', 'journalctl --boot -1'], ['chage -M 60 -W 10 dana', 'chage --maxdays 60 --warndays 10 dana'], ['chage -M 60 -W 10 dana', 'sudo chage -W10 -M60 dana'], ['firewall-cmd --add-service=cockpit', 'firewall-cmd --add-service cockpit'], ['logger -t deploy "deploy done"', "logger  -t deploy  'deploy done'"]].map(([a, typed]) => [typed, judge(a, typed)]),
      wrong: [['journalctl -b -1', 'journalctl -b 1'], ['journalctl -b -1', 'journalctl -b'], ['chage -M 60 -W 10 dana', 'chage -M 10 -W 60 dana'], ['firewall-cmd --add-service=cockpit', 'firewall-cmd --add-service=http']].map(([a, typed]) => [typed, judge(a, typed)]),
      // Every listed answer still passes, and a command that does something else never does.
      listed: scenarios.flatMap(ex => ex.accept.filter(a => !CHECK.scenario({ ...ex, fx: ex.fx || unitFixture }, a).ok)),
      loose: scenarios.filter(ex => ['ls', 'echo hi', 'true', 'pwd'].some(c => !ex.accept.some(a => a.trim() === c) && CHECK.scenario({ ...ex, fx: ex.fx || unitFixture }, c).ok)).map(ex => ex.accept[0]),
    };
  });
  for (const [typed, ok] of verdicts.right) expect(ok, typed).toBe(true);
  for (const [typed, ok] of verdicts.wrong) expect(ok, typed).toBe(false);
  expect(verdicts.listed).toEqual([]);
  expect(verdicts.loose).toEqual([]);
});

test('a mistake stays in practice after the lesson retries it, leaves only when practice gets it right, and light practice adds none', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.evaluate(() => { const u = COURSE.find(x => x.unit === 1); startLesson('L0', withFixture(u, u.lessons[0].exercises)); onFootButton(); });
  expect(await page.evaluate(() => L.ex.uid)).toBe('L0.1');
  await page.evaluate(() => { answer(false, 'pwd'); L.ex = { ...L.ex, retry: true }; answer(true, 'pwd'); });
  expect(await page.evaluate(() => S.mistakes)).toEqual(['L0.1']);
  await page.evaluate(() => closeOverlays());
  await page.click('[data-tab="practice"]');
  await expect(page.locator('#mistakesCount')).toContainText('1');
  await page.click('#practiceMistakes');
  expect(await page.evaluate(() => L.ex.uid)).toBe('L0.1');
  await page.evaluate(() => { answer(true, 'pwd'); });
  expect(await page.evaluate(() => S.mistakes)).toEqual([]);
  await page.evaluate(async () => { closeOverlays(); await loadTrivia(); startLesson('trivia', triviaExercises(1), { practice: true }); answer(false, 'x'); });
  expect(await page.evaluate(() => S.mistakes)).toEqual([]);
});

test('every mock exam can be opened from the start, and the hands-on exams say the real one is practical', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => window.courseReady);
  await expect(page.locator('.node.exam.open')).toHaveCount(6);
  const notes = [];
  for (const i of [0, 1, 2]) {
    await page.locator('.node.exam').nth(i).click();
    await expect(page.locator('#pop .btn.primary')).toBeVisible();
    notes.push(await page.locator('#pop .pop-lead').count());
    await page.evaluate(() => closePop());
  }
  expect(notes, 'LPIC-1 has no note; RHCSA and LFCS do').toEqual([0, 1, 1]);
  await page.locator('.node.exam').first().click();
  await page.locator('#pop .btn.primary').click();
  await expect(page.locator('#exTag')).toContainText('1');
});

// One test per part, each starting where the earlier parts end, so CI can play the parts side by side.
for (let part = 1; part <= 12; part++) test(`part ${part} can be played to the end, unit after unit @content @part${part}`, async ({ page }) => {
  test.setTimeout(600_000);
  const errors = [];
  // WebKit reports a first-visit offline fetch that a navigation cancelled; that fetch is retried on the next visit.
  page.on('pageerror', e => { if (!String(e).includes('Fetch API cannot load')) errors.push(String(e)); });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  const [before, nodes] = await page.evaluate(p => { const open = COURSE.filter(u => !u.locked); return [open.filter(u => u.section < p).flatMap(unitNodes).map(n => n.key), open.filter(u => u.section === p).flatMap(unitNodes).length]; }, part);
  test.skip(!nodes, `part ${part} has no units yet`);
  await page.evaluate(done => { localStorage.clear(); localStorage.setItem('linux-master-proto', JSON.stringify({ sound: false, done })); }, before);
  await page.reload();
  for (let n = 0; n < nodes; n++) {
    await page.locator('.node.current').click();
    await page.locator('#pop .btn').click();
    if (!(await page.locator('#lesson').isVisible())) continue;
    while (await page.locator('#lesson').isVisible()) await solve(page);
    await page.click('#endBtn');
    if (await page.locator('#streakScreen').isVisible()) await page.click('#streakBtn');
  }
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('linux-master-proto')));
  expect(state.done).toHaveLength(before.length + nodes);
  expect(state.mistakes).toEqual([]);
  expect(errors).toEqual([]);
});

// Checks every exercise against the simulator itself, so a typo in a lesson fails here instead of on a learner's phone.
test('every exercise in every unit is answerable and fully translated @content', () => {
  const vm = require('vm');
  const root = path.join(__dirname, '..');
  const parts = fs.readdirSync(path.join(root, 'parts')).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1))).map(f => `parts/${f}`);
  const recs = fs.readdirSync(path.join(root, 'recorded')).sort().map(f => `recorded/${f}`);
  const src = ['shell.js', 'i18n.js', 'units.js', 'lessons.js', 'recorded.js', ...recs, ...parts].map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
  const ctx = vm.createContext({ localStorage: { getItem: () => null }, location: { search: '' }, URLSearchParams });
  vm.runInContext(`${src}\nthis.out = { COURSE, Shell, RECORDED };`, ctx);
  const { COURSE, Shell, RECORDED } = ctx.out;
  for (const [id, r] of Object.entries(RECORDED)) expect(r.out.trim(), `recording ${id} is empty`).toBeTruthy();
  const run = (fx, setup, cmd) => { const sh = new Shell(fx()); for (const c of setup || []) sh.run(c); const r = sh.run(cmd); return (r.out + r.err).replace(/\n$/, ''); };
  const texts = [];
  const walk = v => { if (v && typeof v === 'object') { if ('he' in v && 'en' in v) texts.push(v); else Object.values(v).forEach(walk); } };
  let count = 0;
  const nums = COURSE.map(u => u.unit);
  expect(new Set(nums).size, 'unit numbers are unique').toBe(nums.length);
  expect(nums.filter(n => n <= 80), 'units 1-80 in order').toEqual(Array.from({ length: 80 }, (_, i) => i + 1));
  const taught = new Set(COURSE.flatMap(u => u.exams || []));
  const lpic = JSON.parse(fs.readFileSync(path.join(root, 'materials/objectives/lpic1.json'), 'utf8'));
  expect(lpic.filter(o => !taught.has(`L${o.id}`)).map(o => o.id), 'LPIC-1 objectives no unit teaches').toEqual([]);
  // Every file, term and utility LPI lists must appear somewhere in the course (an exercise, or a recording it shows).
  // A few terms are taught under another spelling; the alias says what to look for.
  const corpus = [];
  const collect = v => { if (typeof v === 'string') { corpus.push(v); if (RECORDED[v]) corpus.push(RECORDED[v].cmd, RECORDED[v].out); } else if (v && typeof v === 'object') Object.values(v).forEach(collect); };
  COURSE.forEach(u => { collect(u.lessons || []); collect(u.boss || {}); });
  const text = corpus.join('\n').toLowerCase();
  const ALIAS = { 'Quoting': 'quotes', 'bootloader': 'boot loader', 'regex(7)': 'man 7 regex', '/, ?': '/search', 'h,j,k,l': 'h j k l', 'i, o, a': 'i a o', '.': 'source', 'X': 'x11', 'Subnetting': 'cidr', '/usr/bin/locale': 'locale', 'Sticky/Repeat keys.': 'sticky', 'Slow/Bounce/Toggle keys.': 'bounce', 'Gestures.': 'gesture', 'SysVinit': 'sysvinit', 'systemd.socket': '.socket', '&': ' &' };
  const missing = lpic.flatMap(o => o.terms.filter(term => {
    const want = (ALIAS[term] || term).toLowerCase().replace(/\(.*?\)/g, '').split(/,| and /).map(s => s.trim().replace(/\*/g, '').replace(/\/$/, '')).filter(s => s.length > 0);
    return !want.some(w => text.includes(w.split(' ')[0]) || text.includes(w));
  }).map(term => `${o.id}: ${term}`));
  expect(missing, 'LPIC-1 terms the course never mentions').toEqual([]);
  // The three newer maps are checked word for word: each listed command, file or term must really be in the course.
  for (const file of ['linux-essentials.json', 'suse-sca.json', 'linux-plus.json']) {
    const map = JSON.parse(fs.readFileSync(path.join(root, 'materials/objectives', file), 'utf8'));
    expect(map.flatMap(o => o.terms.filter(term => !text.includes(term.toLowerCase())).map(term => `${o.id}: ${term}`)), `${file} terms the course never mentions`).toEqual([]);
  }
  for (const unit of COURSE.filter(u => u.exam)) {
    expect(['L', 'R', 'F', 'E', 'S', 'C', 'A'], `unit ${unit.unit}`).toContain(unit.exam.tag);
    expect(COURSE.filter(u => !u.locked && !u.exam && u.exams?.some(e => e.startsWith(unit.exam.tag))).length, `unit ${unit.unit} has units to draw from`).toBeGreaterThan(0);
    walk(unit);
  }
  const unnamed = [];
  for (const unit of COURSE.filter(u => !u.locked && !u.exam)) {
    const fx = unit.fixture || ctx.unitFixture || (() => vm.runInContext('unitFixture()', ctx));
    const exercises = [...unit.lessons.flatMap((l, li) => l.exercises.map((ex, i) => [`${unit.unit}/L${li}.${i}`, ex])), ...(unit.boss.exercises || []).map((ex, i) => [`${unit.unit}/boss.${i}`, ex])];
    expect(unit.lessons, `unit ${unit.unit}`).toHaveLength(4);
    walk(unit);
    for (const [id, ex] of exercises) {
      count++;
      if (ex.demo) run(fx, ex.demo[0], ex.demo[1]);
      if (ex.type === 'scenario') {
        expect(ex.accept?.length, `${id} needs accepted commands`).toBeGreaterThan(0);
        if (ex.rec) { expect(RECORDED[ex.rec], `${id}: recording ${ex.rec}`).toBeTruthy(); expect(ex.accept, `${id} shows its own answer`).not.toContain(RECORDED[ex.rec].cmd); }
      }
      if (ex.type === 'output' && ex.rec) {
        for (const r of [ex.rec, ...(ex.wrongRec || [])]) expect(RECORDED[r], `${id}: recording ${r}`).toBeTruthy();
        const real = RECORDED[ex.rec].out;
        expect(new Set([...(ex.wrongRec || []).map(r => RECORDED[r].out), ...(ex.wrongText || [])].filter(w => w !== real)).size, `${id} needs wrong options`).toBeGreaterThanOrEqual(2);
      } else if (ex.type === 'output') {
        const real = run(fx, ex.setup, ex.cmd);
        const wrong = new Set([...(ex.wrongCmds || []).map(c => run(fx, ex.setup, c)), ...(ex.wrongText || [])].filter(w => w !== real));
        expect(wrong.size, `${id} needs wrong options`).toBeGreaterThanOrEqual(2);
      }
      if (ex.type === 'choice' && !ex.plain) { expect(ex.options, id).toContain(ex.answer); for (const k of Object.keys(ex.why || {})) expect(ex.options, id).toContain(k); }
      if (ex.type === 'choice' && ex.plain) expect(ex.why, id).toHaveLength(ex.options.length);
      if (ex.type === 'fill') expect(ex.options, id).toContain(ex.answer);
      if (ex.type === 'sentence') { expect(ex.options, id).toContain(ex.answer); for (const l of ['he', 'en']) expect(ex.text[l].split('___'), id).toHaveLength(2); }
      if (ex.type === 'tiles') { const bank = [...ex.tiles]; for (const w of ex.answer.split(' ')) { expect(bank, `${id}: ${w}`).toContain(w); bank.splice(bank.indexOf(w), 1); } }
      if (ex.type === 'match') { expect(new Set(ex.pairs.map(p => p[0])).size, id).toBe(ex.pairs.length); for (const [k] of ex.pairs) expect(k, `${id}: match keys go in a CSS selector`).not.toMatch(/[\\"\n]/); }
      // The owner's rule: a task names the data file its answer reads, so the learner never has to guess it.
      if (['terminal', 'tiles', 'fill'].includes(ex.type)) {
        const answer = ex.type === 'terminal' ? (ex.solve || []).join(' ') : ex.type === 'tiles' ? ex.answer : ex.before + ex.answer + ex.after;
        const data = answer.split(/[\s|;&<>()"']+/).filter(w => /\.(txt|log|csv|ini)$/.test(w) || /^\/etc\/[\w.-]+$/.test(w)).filter(w => !w.startsWith('./') && !w.startsWith('/home/') && !/[*?{]/.test(w));
        for (const f of data) if (!(ex.prompt?.he || '').includes(f.split('/').pop())) unnamed.push(`${id}: ${f} | ${ex.prompt?.he}`);
      }
      if (ex.type === 'terminal') {
        const sh = new Shell(fx()); for (const c of ex.setup || []) sh.run(c);
        expect(ex.goal(sh, []), `${id} is solved before typing anything`).toBe(false);
        const log = ex.solve.map(cmd => { const r = sh.run(cmd); return { cmd, out: (r.out + r.err).replace(/\n$/, '') }; });
        expect(ex.goal(sh, log), `${id} solve does not reach the goal`).toBe(true);
      }
    }
  }
  expect(count).toBeGreaterThan(100);
  expect(unnamed, 'tasks that do not say which file to use').toEqual([]);
  for (const v of texts) { expect(v.he, JSON.stringify(v)).toBeTruthy(); expect(v.en, JSON.stringify(v)).toBeTruthy(); expect(v.en, v.en).not.toMatch(/[\u0590-\u05ff]/); }
});

test('corrupted saved progress does not break Learn mode', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => { if (!String(e).includes('Fetch API cannot load')) errors.push(String(e)); });
  for (const bad of ['{not json', 'null', '"text"', JSON.stringify({ done: 'L0', days: 5, mistakes: [1, null], quests: null, xp: 'lots', gems: -3, streak: {} })]) {
    await page.goto('./');
    await page.evaluate(v => { localStorage.clear(); localStorage.setItem('linux-master-proto', v); }, bad);
    await page.reload();
    await expect(page.locator('.node.current')).toBeVisible();
    await page.click('[data-tab="quests"]');
    await expect(page.locator('.quest')).toHaveCount(3);
    await page.click('[data-tab="profile"]');
    await expect(page.locator('#pXp')).toHaveText('0');
  }
  expect(errors).toEqual([]);
});

test('every official exam objective maps to a real unit, and every unit teaches some objective', () => {
  const root = path.join(__dirname, '..');
  const load = f => JSON.parse(fs.readFileSync(path.join(root, 'materials/objectives', f), 'utf8'));
  const [lpic, rhcsa, lfcs, essentials, suse, linuxPlus, rhce] = ['lpic1.json', 'rhcsa.json', 'lfcs.json', 'linux-essentials.json', 'suse-sca.json', 'linux-plus.json', 'rhce-ansible.json'].map(load);
  expect(essentials).toHaveLength(19);
  expect(essentials.reduce((s, o) => s + o.weight, 0), 'Linux Essentials weights are its 40 questions').toBe(40);
  expect(linuxPlus).toHaveLength(29);
  expect(suse).toHaveLength(18);
  expect(rhce, 'one entry per top-level EX294 study point').toHaveLength(14);
  const units = [...fs.readFileSync(path.join(root, 'materials/curriculum.md'), 'utf8').matchAll(/^\| (\d+) \|/gm)].map(m => Number(m[1]));
  expect([...units].sort((a, b) => a - b)).toEqual(Array.from({ length: 113 }, (_, i) => i + 1));
  expect(lpic).toHaveLength(42);
  for (const exam of ['101-500', '102-500']) expect(lpic.filter(o => o.exam === exam).reduce((s, o) => s + o.weight, 0), exam).toBe(60);
  const mapped = new Set();
  for (const o of [...lpic, ...rhcsa, ...lfcs, ...essentials, ...suse, ...linuxPlus, ...rhce]) { expect(o.units.length, o.id).toBeGreaterThan(0); for (const u of o.units) { expect(units, o.id).toContain(u); mapped.add(u); } }
  for (const u of units.filter(n => n <= 77 || (n >= 81 && n <= 96) || (n >= 100 && n <= 112))) expect(mapped.has(u), `unit ${u} teaches no objective`).toBe(true);
});

test('each certification track keeps exactly the units its official objectives map to, plus its mock exam', async ({ page }) => {
  const root = path.join(__dirname, '..');
  await page.goto('./');
  const tags = await page.evaluate(() => Object.fromEntries(COURSE.map(u => [u.unit, u.exams || []])));
  // A unit the curriculum still lists as planned is not in the course yet.
  const planned = new Set([...fs.readFileSync(path.join(root, 'materials/curriculum.md'), 'utf8').matchAll(/^\| (\d+) \|.*\| planned \|$/gm)].map(m => Number(m[1])));
  for (const u of planned) expect(tags[u], `unit ${u} is in the course, mark it live in curriculum.md`).toBeUndefined();
  for (const [tag, file] of [['L', 'lpic1.json'], ['R', 'rhcsa.json'], ['F', 'lfcs.json'], ['E', 'linux-essentials.json'], ['S', 'suse-sca.json'], ['C', 'linux-plus.json'], ['A', 'rhce-ansible.json']])
    for (const o of JSON.parse(fs.readFileSync(path.join(root, 'materials/objectives', file), 'utf8')))
      for (const u of o.units.filter(n => !planned.has(n))) {
        const want = tag === 'E' || tag === 'C' ? `${tag}${o.id}` : tag === 'S' || tag === 'A' ? o.id : tag;
        // A1 must not pass on a tag A10.
        const has = tag === 'A' ? tags[u].includes(want) : tags[u].some(e => e.startsWith(want));
        expect(has, `unit ${u} teaches ${o.id} but is not tagged ${want}`).toBe(true);
      }
});

test('choosing a certification track hides the other units and keeps progress', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('linux-master-proto', JSON.stringify({ sound: false, done: ['L0', 'L1', 'c1', 'L2', 'L3', 'boss'] })); });
  await page.reload();
  // textContent: regions far down the path are not laid out yet (content-visibility), so their innerText is empty.
  const kickers = () => page.locator('.unit-kicker').allTextContents().then(k => k.map(x => Number(x.match(/\d+$/)[0])));
  expect(await kickers()).toHaveLength(await page.evaluate(() => COURSE.length));
  await page.click('#trackBtn');
  await expect(page.locator('.track-pick [data-track="R"]')).toContainText('56');
  await page.click('.track-pick [data-track="R"]');
  await expect(page.locator('#trackSheet')).toBeHidden();
  await expect(page.locator('#trackName')).toHaveText('RHCSA');
  const rhcsa = await kickers();
  expect(rhcsa).toContain(79);
  for (const u of [2, 6, 78, 80]) expect(rhcsa).not.toContain(u);
  await expect(page.locator('.node.current').first()).toHaveAttribute('aria-label', /.+/);
  expect(await page.evaluate(() => document.querySelector('.node.current').closest('ol').previousElementSibling.querySelector('.unit-kicker').textContent)).toMatch(/ 3$/);
  await page.reload();
  expect(await kickers()).toEqual(rhcsa);
  await page.click('#trackBtn');
  await expect(page.locator('.track-pick [data-track="R"]')).toHaveAttribute('aria-pressed', 'true');
  await page.click('.track-pick [data-track=""]');
  expect(await kickers()).toHaveLength(await page.evaluate(() => COURSE.length));
  await page.evaluate(() => scrollTo(0, 0));
  await page.click('#toHereBtn');
  await expect(page.locator('.node.current')).toBeInViewport();
  await page.click('#toTopBtn');
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('linux-master-proto')).done)).toContain('boss');
});

test('a link from a certification page opens its track in its language, keeps progress and leaves a clean address', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('linux-master-proto', JSON.stringify({ sound: false, done: ['L0', 'L1'] })); });
  await page.goto('./?track=rhcsa&lang=en#top');
  await expect(page.locator('#trackName')).toHaveText('RHCSA');
  expect(await page.evaluate(() => [LANG, document.documentElement.lang, localStorage.getItem('lang'), JSON.parse(localStorage.getItem('linux-master-proto')).track, location.search, location.hash])).toEqual(['en', 'en', 'en', 'R', '', '#top']);
  expect(await page.evaluate(() => S.done)).toEqual(['L0', 'L1']);
  await page.reload();
  await expect(page.locator('#trackName')).toHaveText('RHCSA');
  for (const [slug, name] of [['lpic-1', 'LPIC-1'], ['lfcs', 'LFCS'], ['linux-essentials', 'Essentials'], ['suse-sca', 'SUSE SCA'], ['linux-plus', 'Linux+']]) {
    await page.goto(`./?lang=he&track=${slug}`);
    await expect(page.locator('#trackName')).toHaveText(name);
  }
  await page.goto('./?track=lpic&lang=fr&x=1');
  expect(await page.evaluate(() => [S.track, LANG, location.search])).toEqual(['C', 'he', '?x=1']);
});

test('a mock exam draws its questions only from tagged units, with no teach cards or live terminals', async ({ page }) => {
  await page.goto('./');
  const r = await page.evaluate(() => { const qs = buildExam('L', 60); const tagged = new Set(COURSE.filter(u => u.exams?.some(e => e.startsWith('L'))).map(u => tr(u.title))); return { n: qs.length, types: [...new Set(qs.map(q => q.type))], foreign: qs.filter(q => !tagged.has(tr(q.topic))).length }; });
  expect(r.n).toBe(60);
  expect(r.types).not.toContain('teach');
  expect(r.types).not.toContain('terminal');
  expect(r.foreign).toBe(0);
});

test('quitting a mock exam halfway leaves progress and mistakes untouched', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('linux-master-proto', JSON.stringify({ sound: false })); });
  await page.reload();
  await page.evaluate(() => startExam(COURSE.find(u => u.unit === 79), 'u79-exam', 5));
  await expect(page.locator('#exTag')).toContainText('1');
  page.on('dialog', d => d.accept());
  await page.click('#quitBtn');
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('linux-master-proto')));
  expect(state.done || []).not.toContain('u79-exam');
  expect(state.mistakes || []).toEqual([]);
});

test('a mock exam reveals nothing until the end, then shows the score and what to review', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('linux-master-proto', JSON.stringify({ sound: false })); });
  await page.reload();
  // Matching exercises check themselves as you pair them, so this test uses questions with a check button.
  await page.evaluate(() => { const u = COURSE.find(x => x.unit === 80); startLesson('u80-exam', buildExam('F', 20).filter(q => q.type !== 'match').slice(0, 3), { exam: u.exam, results: [] }); });
  // Answer the first question wrongly on purpose (an empty scenario or the first option), the rest right.
  for (let i = 0; i < 3; i++) {
    if (i === 0) await page.evaluate(() => { L.value = '__wrong__'; L.ex.solution = L.ex.solution ?? '__right__'; onFootButton(); });
    else await solve(page);
    if (i === 0) { await expect(page.locator('#foot')).toHaveClass(/saved/); await expect(page.locator('#fbDetail')).toBeEmpty(); await page.click('#checkBtn'); }
  }
  await expect(page.locator('#end')).toBeVisible();
  await expect(page.locator('#endAcc')).toHaveText('67%');
  await expect(page.locator('#endQuests')).not.toBeEmpty();
});

test('the owner can fix a question\'s spacing only, see it at once, send it to be applied, and keep notes as reports', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('linux-master-proto', JSON.stringify({ sound: false })); });
  await page.reload();
  await page.evaluate(() => { window.open = u => { window.opened = u; }; const ex = UNIT_5.lessons[0].exercises.find(e => e.type === 'choice'); startLesson('u5-L0', [{ ...ex, fx: homeFixture }]); });
  await page.click('#editBtn');
  const original = await page.inputValue('#edText');
  await page.fill('#edText', original.replace(' ', '\n'));
  await expect(page.locator('#edHint')).toBeHidden();
  await page.fill('#edText', original.slice(1));
  await expect(page.locator('#edHint')).toBeVisible();
  expect(await page.inputValue('#edText')).toBe(original.replace(' ', '\n'));
  await page.fill('#edNote', 'line breaks look wrong');
  await page.click('#edSave');
  await expect(page.locator('#editor')).toBeHidden();
  expect(await page.locator('#exPrompt').innerText()).toContain('\n');
  const url = await page.evaluate(() => window.opened);
  expect(url).toContain('labels=question-report');
  const body = new URL(url).searchParams.get('body');
  expect(body).toContain('<!-- layout-fix -->');
  expect(body).not.toContain('line breaks look wrong');
  expect(JSON.parse(body.match(/```json\n([\s\S]*?)\n```/)[1])).toMatchObject({ original, layout: original.replace(' ', '\n') });
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('linux-master-proto')));
  expect(Object.values(saved.layout)[0]).toBe(original.replace(' ', '\n'));
  expect(saved.reports).toEqual([expect.objectContaining({ note: 'line breaks look wrong' })]);
  await page.evaluate(() => { window.opened = null; });
  await page.click('#editBtn');
  await expect(page.locator('#edShare')).toContainText('(1)');
  await page.click('#edSave');
  expect(await page.evaluate(() => window.opened)).toBeNull();
});

test('the terminal completes names with Tab, brings commands back, and can start over', async ({ page, isMobile }) => {
  await page.goto('./');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('linux-master-proto', JSON.stringify({ sound: false })); });
  await page.reload();
  await page.evaluate(() => { startLesson('u6-boss', [{ ...UNIT_6.boss.exercises[1], fx: homeFixture }]); });
  const input = page.locator('.term-input textarea');
  const keys = page.locator('.term-key.kb');
  if (isMobile) await expect(keys).toHaveCount(3); else await expect(keys.first()).toBeHidden();
  await input.fill('cat lo');
  if (isMobile) await keys.nth(0).click(); else await input.press('Tab');
  await expect(input).toHaveValue('cat logs/');
  await input.press('Tab');
  await expect(input).toHaveValue('cat logs/app.log ');
  await input.fill('cat p');
  await input.press('Tab');
  await expect(input).toHaveValue('cat p');
  const restart = page.locator('.term-key.restart');
  await expect(restart).toBeHidden();
  await input.fill('cd logs');
  await input.press('Enter');
  await expect(input).toHaveValue('');
  await expect(page.locator('.term-input .ps1')).toContainText('logs');
  if (isMobile) await keys.nth(1).click(); else await input.press('ArrowUp');
  await expect(input).toHaveValue('cd logs');
  await expect(input).toBeFocused();
  await input.press('ArrowDown');
  await expect(input).toHaveValue('');
  await restart.click();
  await expect(page.locator('.term-input .ps1')).not.toContainText('logs');
  await expect(page.locator('.term-scroll')).toBeEmpty();
  await expect(restart).toBeHidden();
  await expect(page.locator('#checkBtn')).toBeDisabled();
});

test('progress can be saved to a backup file and restored on a fresh device', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('linux-master-proto', JSON.stringify({ sound: false, xp: 345, done: ['L0', 'L1'], streak: 3, lastDay: dayKey(), avatarStyle: 'violet', avatarUpdatedAt: 20, avatarForm: 'guardian', avatarFormUpdatedAt: 30 })); });
  await page.reload();
  await page.click('[data-tab="profile"]');
  await page.evaluate(() => { navigator.canShare = () => true; navigator.share = async ({ files }) => { window.shared = { name: files[0].name, text: await files[0].text() }; }; });
  await page.click('#backupBtn');
  const shared = await page.waitForFunction(() => window.shared).then(h => h.jsonValue());
  expect(shared.name).toMatch(/^linux-master-learn-\d{4}-\d\d-\d\d\.json$/);
  const file = { name: shared.name, mimeType: 'application/json', buffer: Buffer.from(shared.text) };
  expect(JSON.parse(shared.text)).toMatchObject({ app: 'linux-master-learn', format: 1, state: { xp: 345, done: ['L0', 'L1'] } });

  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('linux-master-proto', JSON.stringify({ sound: false })); });
  await page.reload();
  await page.click('[data-tab="profile"]');
  await expect(page.locator('#pXp')).toHaveText('0');
  page.once('dialog', d => d.accept());
  await Promise.all([page.waitForEvent('load'), page.setInputFiles('#restoreFile', file)]);
  await page.click('[data-tab="profile"]');
  await expect(page.locator('#pXp')).toHaveText('345');
  await expect(page.locator('#avatarPicker input[value="violet"]')).toBeChecked();
  await expect(page.locator('#avatarForm input[value="guardian"]')).toBeChecked();

  const [refused] = await Promise.all([page.waitForEvent('dialog'), page.setInputFiles('#restoreFile', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"app":"other"}') })]);
  expect(refused.message()).toContain('Linux Master');
  await refused.accept();
  await expect(page.locator('#pXp')).toHaveText('345');
});

test('Hebrew text keeps a leading dot or colon inside its command, and sentence punctuation outside', async ({ page }) => {
  await page.goto('./');
  const runs = text => page.evaluate(t => { const d = document.createElement('div'); d.append(bidi(t)); return [...d.querySelectorAll('bdi')].map(b => b.textContent); }, text);
  expect(await runs('חבילה בסיומת .deb מותקנת כך')).toEqual(['.deb']);
  expect(await runs('שומרים ויוצאים עם :wq או בלי לשמור עם :q!')).toEqual([':wq', ':q!']);
  expect(await runs('עברו אל ../logs ואז הריצו ./run.sh.')).toEqual(['../logs', './run.sh']);
  expect(await runs('הפקודה: ls -l.')).toEqual(['ls -l']);
  expect(await runs('השעה 10:30 בדיוק')).toEqual(['10:30']);
  expect(await runs('הסימן + אומר "פעם אחת". ap+le מוצאת')).toEqual(['+', 'ap+le']);
  expect(await runs('התבנית "ERROR|WARN" מוצאת')).toEqual(['"ERROR|WARN"']);
  expect(await runs('הריצו grep -E "^a|b$" a.txt עכשיו')).toEqual(['grep -E "^a|b$" a.txt']);
  expect(await runs('התבנית ^08:1 מוצאת')).toEqual(['^08:1']);
  expect(await runs('חלק מהמערכת (builtin), alias, או קובץ')).toEqual(['builtin', 'alias']);
  expect(await runs('הריצו $(date) עכשיו')).toEqual(['$(date)']);
  expect(await runs('ב־todo.txt (2 שורות) יש')).toEqual(['todo.txt', '2']);
  expect(await runs('כונן "D" אין')).toEqual(['"D"']);
  expect(await runs('לכן ap?le מוצאת')).toEqual(['ap?le']);
  expect(await runs('מה עושה grep -c? ומה עוד')).toEqual(['grep -c']);
  expect(await runs('התבנית "[0-9]" ו־"*.txt"')).toEqual(['"[0-9]"', '"*.txt"']);
  expect(await runs('הקיצור !! מריץ שוב, ו־!5 מריץ את פקודה 5. למשל !sh מתוך less. כל הכבוד!')).toEqual(['!5', '5', '!sh', 'less']);
});

test('a sentence blank stays on the line of the word before it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('./');
  await page.evaluate(() => startLesson('blank-test', [{ type: 'sentence', prompt: READ, text: T('קבצים ששמם מתחיל בנקודה מוסתרים. כדי לראות גם אותם כותבים ls ___.', 'x ls ___.'), options: ['-a', '-l'], answer: '-a' }]));
  const glued = await page.evaluate(() => { const g = document.querySelector('.sentence .glued'); return { text: g.textContent.replace(/\s+/g, ' ').trim(), lines: g.getClientRects().length }; });
  expect(glued.text).toMatch(/^ls .*\.$/);
  expect(glued.lines, 'the word, the blank and the period share one line').toBe(1);
});

test('merging two devices keeps everything the learner earned', async ({ page }) => {
  await page.goto('./');
  const mac = { xp: 300, gems: 10, done: ['L0', 'L1'], days: ['2026-11-01'], mistakes: ['a'], lastDay: '2026-11-01', streak: 4, track: 'R', quests: { day: '2026-11-01', xp: 5, perfect: 0, combo: 1, claimed: ['q1'] } };
  const phone = { xp: 120, gems: 40, done: ['L1', 'c1'], days: ['2026-11-02'], mistakes: ['b'], lastDay: '2026-11-02', streak: 1, track: 'C', quests: { day: '2026-11-02', xp: 9, perfect: 1, combo: 0, claimed: [] } };
  const merged = await page.evaluate(([a, b]) => [mergeProgress(a, b), mergeProgress(b, a), mergeProgress(a, { ...a, xp: 1, streak: 9, quests: { day: a.quests.day, xp: 7, perfect: 0, combo: 0, claimed: ['q2'] } }), mergeProgress({}, a), loadState(JSON.stringify(mergeProgress(a, b))).done.length], [mac, phone]);
  expect(merged[0]).toMatchObject({ xp: 300, gems: 40, lastDay: '2026-11-02', streak: 1, track: 'C', quests: phone.quests });
  expect(merged[0].done.sort()).toEqual(['L0', 'L1', 'c1']);
  expect(merged[0].days.sort()).toEqual(['2026-11-01', '2026-11-02']);
  expect(merged[0].mistakes.sort()).toEqual(['a', 'b']);
  expect({ ...merged[1], done: [...merged[1].done].sort(), days: [...merged[1].days].sort(), mistakes: [...merged[1].mistakes].sort() }, 'the order of the devices does not matter').toEqual({ ...merged[0], done: [...merged[0].done].sort(), days: [...merged[0].days].sort(), mistakes: [...merged[0].mistakes].sort() });
  expect(merged[2]).toMatchObject({ xp: 300, streak: 9, quests: { xp: 7, claimed: ['q1', 'q2'] } });
  expect(merged[3]).toMatchObject({ xp: 300, done: ['L0', 'L1'], streak: 4, track: 'R' });
  expect(merged[4]).toBe(3);
});

test('at phone width no exercise scrolls sideways and no command run carries half a pair @content', async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('./');
  const found = await page.evaluate(async () => {
    const out = { wide: [], broken: [] };
    const half = t => t.length > 1 && ((t.match(/\(/g) || []).length !== (t.match(/\)/g) || []).length || (t.match(/"/g) || []).length % 2 === 1);
    for (const u of COURSE.filter(x => !x.exam && !x.locked)) for (const [id, ex] of [...u.lessons.flatMap((l, li) => l.exercises.map((e, i) => [`${u.unit}/L${li}.${i}`, e])), ...(u.boss.exercises || []).map((e, i) => [`${u.unit}/boss.${i}`, e])]) {
      for (const v of [ex.prompt, ex.text, ex.hint, ...(ex.options || [])]) { const t = tr(v); if (typeof t !== 'string') continue; const d = document.createElement('div'); d.append(bidi(t)); for (const b of d.querySelectorAll('bdi')) if (half(b.textContent)) out.broken.push(`${id}: ${b.textContent}`); }
      startLesson('scan', [{ ...ex, fx: u.fixture || unitFixture }]);
      await new Promise(r => setTimeout(r, 0));
      const m = document.getElementById('lessonMain');
      if (m.scrollWidth > m.clientWidth + 1) out.wide.push(`${id} +${m.scrollWidth - m.clientWidth}`);
    }
    return out;
  });
  expect(found.wide, 'exercises that scroll sideways').toEqual([]);
  expect(found.broken, 'command runs with half a pair').toEqual([]);
});

test('a long command wraps in the terminal, Enter runs it, and typing keeps the terminal above the keyboard', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => startLesson('u6-boss', [{ ...UNIT_6.boss.exercises[1], fx: homeFixture }]));
  const input = page.locator('.term-input textarea');
  await input.fill('grep -E "(full|timeout)$" logs/app.log | sort | uniq -c | head -n 20 | tail -n 5 | cat');
  await expect.poll(() => input.evaluate(e => e.offsetHeight)).toBeGreaterThan(24);
  expect(await input.evaluate(e => e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight)).toBe(true);
  await input.focus();
  await page.evaluate(() => { Object.defineProperty(window, 'visualViewport', { value: { height: 400, offsetTop: 0, scale: 1, addEventListener() {} }, configurable: true }); fitLesson(); });
  await expect(page.locator('#lesson')).toHaveClass(/typing/);
  const gap = await page.evaluate(() => 400 - document.querySelector('.term.live').getBoundingClientRect().bottom);
  expect(gap).toBeLessThan(40);
  await input.press('Enter');
  await expect(input).toHaveValue('');
  await expect(page.locator('.term-scroll .term-line')).toHaveCount(1);
  for (let i = 0; i < 6; i++) { await input.fill('cat logs/app.log'); await input.press('Enter'); }
  const seen = await page.evaluate(() => { const q = document.getElementById('exPrompt').getBoundingClientRect(), f = document.querySelector('.term-input').getBoundingClientRect(); return q.top >= 0 && f.bottom <= 400; });
  expect(seen).toBe(true);
  await input.fill('echo \u201chello\u201d'); await input.press('Enter');
  await expect(page.locator('.term-scroll .term-out').last()).toHaveText('hello');
});

test('a hint explains in words and never hands over the answer', async ({ page }) => {
  await page.goto('./');
  const bad = await page.evaluate(() => {
    const out = [], esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    for (const u of COURSE) for (const l of [...(u.lessons || []), ...(u.boss ? [u.boss] : [])]) for (const ex of l.exercises || []) {
      if (!ex.hint) continue;
      const he = ex.hint.he ?? String(ex.hint), en = ex.hint.en ?? he;
      if (!/[\u0590-\u05ff]/.test(he)) out.push(`bare: ${he}`);
      for (const a of [...(ex.solve || []), ...(ex.accept || [])]) if (new RegExp(`(^|[^\\w-])${esc(a.trim())}($|[^\\w-])`).test(`${he} ${en}`)) out.push(`shows ${a}: ${he}`);
    }
    return out;
  });
  expect(bad).toEqual([]);
});

test('no exercise says its output was recorded on a real machine', async ({ page }) => {
  await page.goto('./');
  const said = await page.evaluate(() => COURSE.flatMap(u => [...(u.lessons || []), ...(u.boss ? [u.boss] : [])].flatMap(l => l.exercises || [])).filter(e => e?.prompt).map(e => `${e.prompt.he} ${e.prompt.en}`).filter(x => /הוקלט|recorded on|real (Linux|Ubuntu)|(Ubuntu|לינוקס) אמיתי/.test(x)));
  expect(said).toEqual([]);
});

test('a grep task that needs an anchor rejects the same command without it', async ({ page }) => {
  await page.goto('./');
  const weak = await page.evaluate(() => {
    const out = [];
    const passes = (ex, cmds) => { const sh = new Shell((ex.fx || homeFixture)()); for (const c of ex.setup || []) sh.run(c); return ex.goal(sh, cmds.map(cmd => { const r = sh.run(cmd); return { cmd, out: (r.out + r.err).replace(/\n$/, '') }; })); };
    for (const u of COURSE) for (const l of [...(u.lessons || []), ...(u.boss ? [u.boss] : [])]) for (const ex of l.exercises || []) {
      if (ex.type !== 'terminal' || !ex.solve) continue;
      ex.solve.forEach((c, i) => { if (!/\bgrep\b/.test(c)) return; const m = c.replace(/\$(["')])/g, '$1').replace(/(["'(|])\^/g, '$1'); if (m !== c && passes(ex, ex.solve.map((x, j) => (j === i ? m : x)))) out.push(c); });
    }
    return out;
  });
  expect(weak).toEqual([]);
});

test('every region has its name, text and scene, and readable colors', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.region')).toHaveCount(await page.evaluate(() => new Set(COURSE.map(u => u.section)).size));
  await expect(page.locator('#stage .region-scene')).toHaveCount(1);
  await expect.poll(() => page.locator('#pathField').evaluate(c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data.some(v => v > 0))).toBe(true);
  await expect(page.locator('#stage .topbar #livesChip')).toBeVisible();
  const last = await page.evaluate(() => +[...document.querySelectorAll('.region')].at(-1).dataset.part);
  await expect(async () => { // The path also scrolls itself to the current step while fonts load.
    await page.evaluate(() => [...document.querySelectorAll('.region')].at(-1).scrollIntoView());
    await expect(page.locator('#stage')).toHaveAttribute('data-part', String(last), { timeout: 500 });
  }).toPass();
  expect(await page.locator('#stage').evaluate(e => e.getBoundingClientRect().top)).toBe(0);
  await page.locator('.tabbar button[data-tab="profile"]').click();
  await expect(page.locator('.app > .topbar #livesChip')).toBeVisible();
  const pairs = await page.evaluate(() => Object.entries(REGIONS).flatMap(([p, r]) => [[`${p} text`, REGION_INK, r.ground, 4.5], [`${p} soft text`, REGION_MUTE, r.panel, 4.5], [`${p} on accent`, REGION_ON_ACCENT, r.accent, 4.5], [`${p} accent`, r.accent, r.ground, 3]]));
  const lum = hex => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  for (const [name, a, b, min] of pairs) { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); expect((x + 0.05) / (y + 0.05), name).toBeGreaterThanOrEqual(min); }
});

test('the hero earns ranks, a lesson gives a power, and the win screen shows the moon', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('linux-master-proto', JSON.stringify({ sound: false, xp: 995 })); });
  await page.reload();
  await expect(page.locator('.hero-rank')).toContainText('4');
  expect(await page.evaluate(() => [rankOf(0).level, rankOf(99).level, rankOf(100).level, rankOf(999999).level, rankOf(999999).to])).toEqual([1, 1, 2, 12, null]);
  await page.evaluate(() => { const u = COURSE.find(x => x.unit === 22); startLesson('u22-L0', [{ ...u.lessons[0].exercises.find(e => e.type === 'choice'), fx: u.fixture || homeFixture }]); L.correct = 1; finishLesson(); });
  await expect(page.locator('#endMoon svg')).toBeVisible();
  await expect(page.locator('#endRank')).toContainText(await page.evaluate(() => rankOf(S.xp).name));
  expect(await page.evaluate(() => getComputedStyle(document.getElementById('end')).backgroundColor)).toBe('rgb(20, 26, 82)');
});

test('lives are lost on wrong answers, come back with time, and can be bought or earned', async ({ page }) => {
  await page.goto('./');
  const set = v => page.evaluate(x => { localStorage.setItem('linux-master-proto', JSON.stringify({ sound: false, ...x })); }, v);
  await set({ gems: 25, lives: 1, livesAt: Date.now() });
  await page.reload();
  await expect(page.locator('#livesN')).toHaveText('1');
  await page.evaluate(() => { const ex = { type: 'choice', prompt: T('x', 'x'), options: ['a', 'b'], answer: 'a', fx: unitFixture }; startLesson('u2-L0', [ex, ex]); answer(false, 'a', ''); });
  expect(await page.evaluate(() => S.lives)).toBe(0);
  await page.evaluate(() => closeOverlays());
  await page.locator('.node.current').click();
  await page.locator('#pop .btn').click();
  await expect(page.locator('#livesSheet')).toBeVisible();
  await expect(page.locator('#lesson')).toBeHidden();
  await page.click('#buyLife');
  await expect(page.locator('#livesCount')).toHaveText('1 / 5');
  expect(await page.evaluate(() => S.gems)).toBe(5);
  await expect(page.locator('#buyLife')).toBeDisabled();
  await set({ lives: 2, livesAt: Date.now() - 65 * 60 * 1000 });
  await page.reload();
  await expect(page.locator('#livesN')).toHaveText('4');
  await page.evaluate(() => { startLesson('practice', [{ type: 'choice', prompt: T('x', 'x'), options: ['a', 'b'], answer: 'a', fx: unitFixture }], { practice: true }); answer(false, 'a', ''); });
  expect(await page.evaluate(() => S.lives), 'practice never costs a life').toBe(4);
});

test('light practice uses the old Trivia questions and can earn a life', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => { localStorage.setItem('linux-master-proto', JSON.stringify({ sound: false, lives: 2, livesAt: Date.now() })); });
  await page.reload();
  await page.click('#livesChip');
  await page.click('#earnLife');
  await expect(page.locator('#lesson')).toBeVisible();
  const n = await page.evaluate(() => { const all = triviaExercises(500); return [all.length, L.total, all.every(q => q.options.includes(q.answer) && q.options.length >= 2 && new Set(q.options).size === q.options.length)]; });
  expect(n[0]).toBe(121); expect(n[1]).toBe(5); expect(n[2]).toBe(true);
  // The owner's layout fix (reports 100, 101): the description sits on its own line under the question.
  const byName = await page.evaluate(() => triviaExercises(500).filter(q => q.prompt.he.startsWith('איזו פקודה עושה את זה?')).map(q => [q.prompt.he, q.prompt.en]));
  expect(byName.length).toBeGreaterThan(20);
  for (const [he, en] of byName) { expect(he).toMatch(/^איזו פקודה עושה את זה\?\n\S/); expect(en).toMatch(/^Which command does this\?\n\S/); }
  await page.evaluate(() => { L.correct = 3; finishLesson(); });
  await expect(page.locator('#endQuests')).not.toBeEmpty();
  expect(await page.evaluate(() => S.lives)).toBe(3);
});

test('the character gains upgrades as its rank rises', async ({ page }) => {
  await page.goto('./');
  const parts = await page.evaluate(() => [1, 2, 4, 6, 8, 10, 12].map(l => { const d = document.createElement('div'); d.innerHTML = mascot('happy', l); return d.querySelectorAll('svg > *').length; }));
  for (let i = 1; i < 6; i++) expect(parts[i], `tier ${i}`).toBeGreaterThan(parts[i - 1]);
  expect(parts[6]).toBeGreaterThan(parts[0]);
});

test('Pages deploys every file Learn mode loads', () => {
  const root = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const local = [...html.matchAll(/(?:src|href)="([^"#:]+?)(?:\?[^"]*)?"/g)].map(m => m[1]).filter(f => !f.startsWith('..') && f !== './');
  const yml = fs.readFileSync(path.join(root, '.github/workflows/pages.yml'), 'utf8');
  const deploy = [...yml.matchAll(/^\s*cp (?:-r )?(.*) _site\/$/gm)].flatMap(m => m[1].split(/\s+/));
  expect(local.length).toBeGreaterThan(3);
  for (const file of local) expect(deploy, file).toContain(file.split('/')[0]);
});

test('character: the new hero keeps rank upgrades and reacts to feedback without revealing exam answers', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.hero-face .character-hero')).toBeVisible();
  const tiers = await page.evaluate(() => [1, 4, 8, 12].map(level => {
    const node = document.createElement('div'); node.innerHTML = mascot('happy', level);
    return { rank: node.querySelector('svg').dataset.rank, equipment: node.querySelectorAll('[data-equipment]').length };
  }));
  expect(tiers.map(x => x.rank)).toEqual(['1', '4', '8', '12']);
  for (let i = 1; i < tiers.length; i++) expect(tiers[i].equipment).toBeGreaterThan(tiers[i - 1].equipment);
  await page.locator('.node.current').click(); await page.locator('#pop .btn').click();
  await page.click('#checkBtn');
  await page.locator('.opt[data-value="ls"]').click(); await page.click('#checkBtn');
  await expect(page.locator('#fbBox .character-hero')).toHaveAttribute('data-mood', 'sad');
  await page.evaluate(() => setFoot('good', 'Correct'));
  await expect(page.locator('#fbBox .character-hero')).toHaveAttribute('data-mood', 'happy');
  await page.evaluate(() => setFoot('saved', 'Answer saved'));
  await expect(page.locator('#fbBox .character-hero')).toHaveAttribute('data-mood', 'idle');
});

test('character: original moon and animated backgrounds stay intact on iPhone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('./');
  await expect(page.locator('#pathField')).toBeAttached();
  await expect(page.locator('#pathBolts')).toBeAttached();
  await expect(page.locator('.stage-moon')).toBeVisible();
  await expect(page.locator('.hero-face .character-hero')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  const before = await page.locator('.stage').boundingBox();
  await page.evaluate(() => { document.querySelectorAll('.character-hero').forEach(e => e.style.visibility = 'hidden'); });
  expect(await page.locator('.stage').boundingBox()).toEqual(before);
});

for (const pixelRatio of [1.25, 3]) test(`retina background clears its full surface after a canvas state reset (${pixelRatio}x)`, async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, viewport: { width: 390, height: 844 }, deviceScaleFactor: pixelRatio, reducedMotion: 'no-preference' });
  const page = await context.newPage();
  try {
    await page.goto('./');
    // WebKit on Linux can hold back animation frames from a page that has had no input yet, and this test only waits on
    // frames. In CI's image a stalled page restarted on the first mouse move, as a real page does once someone touches it.
    await page.mouse.move(1, 1);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(dpr => ['pathField', 'pathBolts'].every(id => { const c = document.getElementById(id); return c.width >= Math.floor(390 * dpr) && c.height >= Math.floor(844 * dpr); }), pixelRatio);
    for (const id of ['pathField', 'pathBolts']) {
      await page.evaluate(id => {
        const c = document.getElementById(id), ctx = c.getContext('2d');
        ctx.resetTransform(); ctx.fillStyle = '#ff00ff'; ctx.fillRect(c.width - 10, c.height - 10, 10, 10);
        FIELD.tint('#ffb347');
      }, id);
      // The test checks what the redraw clears, not how fast it comes: on a loaded CI runner the first frame after the
      // tint arrived 0.5-5.5 s late in CI's image, and the old 1.5 s limit failed a page that cleared correctly.
      await expect.poll(() => page.evaluate(id => {
        const c = document.getElementById(id);
        return [...c.getContext('2d').getImageData(c.width - 5, c.height - 5, 1, 1).data];
      }, id), { timeout: 10000 }).not.toEqual([255, 0, 255, 255]);
      await expect.poll(() => page.evaluate(id => {
        const c = document.getElementById(id), m = c.getContext('2d').getTransform(), box = c.getBoundingClientRect();
        return Math.abs(m.a - c.width / box.width) < 0.000001 && Math.abs(m.d - c.height / box.height) < 0.000001;
      }, id)).toBe(true);
    }
  } finally { await context.close(); }
});

// The course loads after the service worker takes over the page, and page.route cannot hold back what the worker fetches.
test.describe(() => {
  test.use({ serviceWorkers: 'block' });

  test('loading: the first lesson works before later course files finish and stays open afterward', async ({ page }) => {
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    await page.route('**/parts/p1.js?*', async route => { await gate; await route.continue(); });
    const navigation = page.goto('./');
    try {
      await expect(page.locator('.stage-moon')).toBeVisible({ timeout: 5000 });
      await expect(page.locator('.node.current')).toBeVisible();
      expect(await page.evaluate(() => COURSE.length)).toBe(6);
      await page.locator('.node.current').click(); await page.locator('#pop .btn').click();
      await expect(page.locator('#lesson')).toBeVisible();
      await expect(page.locator('#exBody')).toContainText('pwd');
    } finally { release(); await navigation; }
    await expect(page.locator('#lesson')).toBeVisible();
    await expect(page.locator('#exBody')).toContainText('pwd');
    expect(await page.evaluate(() => COURSE.length)).toBeGreaterThanOrEqual(83);
    await page.evaluate(() => closeOverlays());
    await expect(page.locator('.unit-banner')).toHaveCount(await page.evaluate(() => COURSE.length));
  });

  test('loading: saved progress beyond the first six units resumes without changing it', async ({ page }) => {
    await page.addInitScript(() => {
      const done = Array.from({ length: 6 }, (_, i) => ['L0', 'L1', 'c1', 'L2', 'L3', 'boss'].map(k => i ? `u${i + 1}-${k}` : k)).flat();
      localStorage.setItem('linux-master-proto', JSON.stringify({ done, xp: 300, gems: 80 }));
    });
    await page.goto('./');
    await expect(page.locator('.node.current')).toHaveAttribute('aria-label', await page.evaluate(() => t('lessonN', 1, tr(COURSE.find(u => u.unit === 7).lessons[0].title))));
    expect(await page.evaluate(() => ({ xp: S.xp, gems: S.gems, completed: S.done.length }))).toEqual({ xp: 300, gems: 80, completed: 36 });
  });

  test('loading: partially downloaded later units stay unavailable in the path and practice', async ({ page }) => {
    let release; const gate = new Promise(resolve => { release = resolve; });
    await page.route('**/parts/p11.js?*', async route => { await gate; await route.continue(); });
    const navigation = page.goto('./');
    try {
      await page.waitForFunction(() => typeof COURSE !== 'undefined' && COURSE.some(u => u.unit === 11));
      await page.click('[data-tab="profile"]'); await page.click('[data-tab="learn"]');
      await expect(page.locator('.unit-banner')).toHaveCount(6);
      expect(await page.evaluate(() => allExercises().some(ex => /^u(?:[7-9]|\d{2,})-/.test(ex.uid)))).toBe(false);
    } finally { release(); await navigation; }
    await expect(page.locator('.unit-banner')).toHaveCount(await page.evaluate(() => COURSE.length));
  });

  test('loading: finishing the download preserves the visible first world', async ({ page }) => {
    let release; const gate = new Promise(resolve => { release = resolve; });
    await page.route('**/parts/p1.js?*', async route => { await gate; await route.continue(); });
    const navigation = page.goto('./');
    try {
      await expect(page.locator('.stage-moon')).toBeVisible();
      await page.evaluate(() => { window.firstStage = document.getElementById('stage'); });
    } finally { release(); await navigation; }
    expect(await page.evaluate(() => window.firstStage === document.getElementById('stage'))).toBe(true);
  });

  for (const file of ['parts/p1.js', 'course-ready.js']) test(`loading: a failed ${file} keeps the starter playable and never claims offline readiness`, async ({ page }) => {
    await page.route(`**/${file}?*`, route => route.abort());
    await page.goto('./');
    await expect(page.locator('#toast')).toContainText(await page.evaluate(() => t('triviaFailed')));
    await expect(page.locator('.node.current')).toBeVisible();
    expect(await page.evaluate(() => window.courseReady)).toBe(false);
    expect(await page.evaluate(() => !!window.learnKept)).toBe(false);
    await page.locator('.node.current').click(); await page.locator('#pop .btn').click();
    await expect(page.locator('#lesson')).toBeVisible();
  });

  test('loading: the path shows before the simulator arrives, and a lesson opened early waits for it', async ({ page }) => {
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    await page.route('**/shell.js?*', async route => { await gate; await route.continue(); });
    const navigation = page.goto('./');
    try {
      await expect(page.locator('.node.current')).toBeVisible({ timeout: 5000 });
      expect(await page.evaluate(() => typeof Shell)).toBe('undefined');
      await page.locator('.node.current').click(); await page.locator('#pop .btn').click();
      await expect(page.locator('#lesson')).toBeVisible();
      await expect(page.locator('#exBody')).toHaveText(await page.evaluate(() => t('lessonLoading')));
    } finally { release(); await navigation; }
    await expect(page.locator('#exBody')).toContainText('pwd');
  });

  test('loading: a failed simulator closes the lesson and says so', async ({ page }) => {
    await page.route('**/shell.js?*', route => route.abort());
    await page.goto('./');
    await page.locator('.node.current').click(); await page.locator('#pop .btn').click();
    await expect(page.locator('#toast')).toContainText(await page.evaluate(() => t('lessonFailed')));
    await expect(page.locator('#lesson')).toBeHidden();
  });
});

test('world characters match the first six learning topics without replacing the learner', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.hero-face .character-hero')).toBeVisible();
  const characters = await page.locator('.path-mascot img').evaluateAll(nodes => nodes.slice(0, 6).map(node => node.getAttribute('src')));
  expect(characters).toHaveLength(6);
  expect(new Set(characters).size).toBe(6);
});

test('character catalog covers the course independently of lesson text', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => window.courseReady);
  const result = await page.evaluate(() => {
    const catalog = window.worldCharacterCatalog;
    const units = COURSE.map(unit => ({
      unit: unit.unit,
      role: catalog.roleFor(unit),
      renamedRole: catalog.roleFor({ ...unit, title: { en: 'Different wording' }, subtitle: { en: 'Different wording' } })
    }));
    return { units, roles: Object.keys(catalog.characters), assets: catalog.assetPaths(), unknown: catalog.roleFor({ unit: 10000, section: 1 }) };
  });
  // Every unit the curriculum lists as live is in the course; planned units are not built yet.
  const curriculum = fs.readFileSync(path.join(__dirname, '..', 'materials/curriculum.md'), 'utf8');
  expect(result.units).toHaveLength(curriculum.match(/^\| \d+ \|/gm).length - (curriculum.match(/^\| \d+ \|.*\| planned \|$/gm) || []).length);
  for (const unit of result.units) {
    expect(result.roles).toContain(unit.role);
    expect(unit.role).toBe(unit.renamedRole);
  }
  expect(result.assets).toHaveLength(result.roles.length);
  expect(new Set(result.assets).size).toBe(result.roles.length);
  expect(result.roles).toContain(result.unknown);
  expect(Object.fromEntries(result.units.filter(unit => [1, 2, 3, 4, 5, 6, 22, 35, 50, 51, 62, 69, 78].includes(unit.unit)).map(unit => [unit.unit, unit.role]))).toEqual({ 1: 'explorer', 2: 'reader', 3: 'courier', 4: 'scout', 5: 'engineer', 6: 'analyst', 22: 'scout', 35: 'scout', 50: 'engineer', 51: 'scout', 62: 'engineer', 69: 'scout', 78: 'reader' });
});

test('a missing character asset never marks a first visit offline-ready', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright WebKit does not support service workers');
  await page.addInitScript(() => {
    const originalFetch = window.fetch;
    window.fetch = (input, ...options) => {
      if (String(input).includes('/character-art/analyst.webp')) {
        window.missingCharacterAsset = true;
        return Promise.resolve(new Response('', { status: 404 }));
      }
      return originalFetch(input, ...options);
    };
  });
  await page.goto('./');
  await page.waitForFunction(() => window.missingCharacterAsset);
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => [!!window.learnKept, localStorage.getItem('learnOffline')])).toEqual([false, null]);
});

test('a teach card with an example lets the learner go on typing in the same terminal', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => { const ex = UNIT_9.lessons[1].exercises.find(e => e.cmd === 'img{1..3}'); startLesson('u9-L1', [{ ...ex, fx: homeFixture }]); });
  const term = page.locator('.teach-card .term.live'), input = term.locator('textarea');
  await expect(term).toContainText('year2025');
  expect(await page.evaluate(() => document.activeElement.tagName), 'a teach card must not open the keyboard by itself').not.toBe('TEXTAREA');
  await expect(page.locator('#checkBtn')).toBeEnabled();
  await input.fill('echo a{1..3}.txt'); await input.press('Enter');
  await expect(term).toContainText('a1.txt a2.txt a3.txt');
  await input.fill('mkdir -v demo'); await input.press('Enter');
  await expect(term).toContainText('-v');
  await expect(term).not.toContainText('הפקודה לא זמינה');
  await term.locator('.restart').click();
  await expect(term).toContainText('year2025');
  await expect(term).not.toContainText('a1.txt');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('a pattern that opens with question marks stays one left-to-right run, and unit 9 teaches text next to braces before asking for it', async ({ page }) => {
  await page.goto('./');
  const runs = await page.evaluate(() => [...bidi('התבנית ?????.txt מתאימה').querySelectorAll('bdi')].map(b => b.textContent));
  expect(runs).toEqual(['?????.txt']);
  expect(await page.evaluate(() => [...bidi('מה ידפיס ls?').querySelectorAll('bdi')].map(b => b.textContent))).toEqual(['ls']);
  const order = await page.evaluate(() => { const list = UNIT_9.lessons[1].exercises; return [list.findIndex(e => e.type === 'teach' && /^\w+\{/.test(e.cmd)), list.findIndex(e => e.type === 'terminal' && e.solve[0] === 'mkdir projects/v{1..3}')]; });
  expect(order[0]).toBeGreaterThan(-1);
  expect(order[0]).toBeLessThan(order[1]);
});

const freshCourse = async page => {
  await page.goto('./');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('linux-master-proto', JSON.stringify({ sound: false })); });
  await page.reload();
  await page.waitForFunction(() => window.courseReady);
};

test('a jump test at the start of a later part marks the earlier stages as skipped, and they stay open to learn', async ({ page }) => {
  test.setTimeout(180000);
  await freshCourse(page);
  await expect(page.locator('.region').first().locator('.skip-btn')).toHaveCount(0);
  const target = await page.evaluate(() => { const x = skipTarget(3); return { units: x.units.length, keys: x.keys.length, count: x.count, parts: x.parts }; });
  expect(target.count).toBe(12);
  await page.locator('.region[data-part="3"] .skip-btn').click();
  await expect(page.locator('#pop')).toContainText(String(target.count));
  await page.locator('#pop .btn.primary').click();
  await expect(page.locator('#comboTag')).toBeEmpty();
  for (let i = 0; i < target.count; i++) {
    await expect(page.locator('.hint-link')).toHaveCount(0);
    await solve(page);
  }
  await expect(page.locator('#end')).toBeVisible();
  await expect(page.locator('#endTitle')).toContainText(String(target.keys));
  await expect(page.locator('#endXp')).toHaveText(String(30 * target.parts));
  await expect(page.locator('#endAlt')).toBeHidden();
  await page.click('#endBtn');
  const state = await page.evaluate(() => ({ ...JSON.parse(localStorage.getItem('linux-master-proto')), part: document.querySelector('.node.current').closest('.region').dataset.part }));
  expect(state.skipped.length).toBe(target.keys);
  expect(state.done.length).toBe(target.keys);
  expect(state.lives ?? 5).toBe(5);
  expect(state.part).toBe('3');
  await expect(page.locator('.region[data-part="3"] .skip-btn')).toHaveCount(0);
  await expect(page.locator('.node.skipped')).toHaveCount(target.keys);
  // A skipped lesson is still a full lesson: learning it removes the mark.
  await page.locator('.node.lesson.skipped').first().click();
  await expect(page.locator('#pop')).toContainText('דילגתם');
  await page.locator('#pop .btn.primary').click();
  while (await page.locator('#lesson').isVisible()) await solve(page);
  expect(await page.evaluate(() => S.skipped.includes('L0'))).toBe(false);
  expect(await page.evaluate(() => S.done.includes('L0'))).toBe(true);
});

test('a failed jump test changes nothing, names what to review, and the retry asks other questions', async ({ page }) => {
  await freshCourse(page);
  await page.evaluate(() => startSkip(2));
  const asked = async () => page.evaluate(() => [L.ex, ...L.queue].map(ex => tr(ex.prompt)));
  const first = await asked();
  expect(first.length).toBe(12);
  for (let i = 0; i < 12; i++) { await page.evaluate(() => answer(false)); await expect(page.locator('#fbDetail')).toBeEmpty(); await page.click('#checkBtn'); }
  await expect(page.locator('#end')).toBeVisible();
  await expect(page.locator('#endXp')).toHaveText('0');
  await expect(page.locator('#endQuests')).not.toBeEmpty();
  await expect(page.locator('#endAlt')).toBeVisible();
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('linux-master-proto')));
  expect(state.done || []).toEqual([]);
  expect(state.skipped || []).toEqual([]);
  expect(state.mistakes || []).toEqual([]);
  expect(state.lives ?? 5).toBe(5);
  await page.click('#endBtn');
  await expect(page.locator('#lesson')).toBeVisible();
  const second = await asked();
  expect(second.filter(q => first.includes(q))).toEqual([]);
  page.on('dialog', d => d.accept());
  await page.click('#quitBtn');
  await expect(page.locator('#endAlt')).toBeHidden();
});

test('any stage ahead offers a jump: the test asks only about the stages before it, and passing opens that stage', async ({ page }) => {
  await freshCourse(page);
  // The stage right after the current one skips a single lesson, so the test is short and asks only about that lesson.
  const near = await page.evaluate(() => { const x = skipTarget('L1'), own = COURSE[0].lessons[0].exercises.map(ex => tr(ex.prompt)); const qs = buildSkip(x.units, x.count, x.keys); return { keys: x.keys, count: x.count, n: qs.length, foreign: qs.filter(q => !own.includes(tr(q.prompt))).length }; });
  expect(near.keys).toEqual(['L0']);
  expect(near.count).toBe(4);
  expect(near.n).toBeGreaterThan(0);
  expect(near.foreign).toBe(0);
  // A lesson in the middle of the second unit: everything before it is skipped, the rest of the unit is not.
  const key = await page.evaluate(() => unitNodes(COURSE.filter(u => inTrack(u) && !u.locked)[1])[3].key);
  const target = await page.evaluate(k => { const x = skipTarget(k); return { keys: x.keys, count: x.count }; }, key);
  expect(target.keys.length).toBe(9);
  const node = page.locator('.node.open:not(.exam)').nth(8);
  await node.click();
  await page.click('#pop .btn.ghost');
  await expect(page.locator('#pop.jump')).toContainText(String(target.count));
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('#pop .btn.primary').click();
  while (await page.locator('#lesson').isVisible()) await solve(page);
  await expect(page.locator('#end')).toBeVisible();
  await expect(page.locator('#endTitle')).toContainText('9');
  await page.click('#endBtn');
  const state = await page.evaluate(() => ({ done: S.done, skipped: S.skipped, current: unitNodes(COURSE.filter(u => inTrack(u) && !u.locked)[1])[3].key, xp: S.xp }));
  expect([...state.done].sort()).toEqual([...target.keys].sort());
  expect(state.skipped.length).toBe(9);
  expect(state.xp).toBe(30);
  await expect(page.locator('.node.current')).toHaveAttribute('aria-label', await page.evaluate(k => { const u = unitOfKey(k); return t('lessonN', 3, tr(u.lessons[2].title)); }, key));
  await expect(page.locator('.node.current')).toBeInViewport();
});

test('every built stage is open; one ahead runs as practice and leaves the done marks and the current stage alone', async ({ page }) => {
  await freshCourse(page);
  await page.evaluate(() => { S.done = ['L0']; save(); renderPath(); });
  const current = await page.locator('.node.current').getAttribute('aria-label');
  expect(await page.locator('.node.done').count()).toBe(1);
  expect(await page.evaluate(() => [...document.querySelectorAll('.node.locked')].every(b => b.closest('.region').querySelector('.unit-banner.locked')))).toBe(true);
  const ahead = page.locator('.node.open.lesson').nth(4);
  await ahead.click();
  await expect(page.locator('#pop .pop-lead')).toHaveText(await page.evaluate(() => t('aheadText')));
  await expect(page.locator('#pop .btn.primary')).toHaveText(await page.evaluate(() => t('aheadBtn')));
  await expect(page.locator('#pop .btn.ghost')).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.querySelector('#pop .btn.ghost').getBoundingClientRect().bottom <= document.querySelector('.tabbar').getBoundingClientRect().top)).toBe(true);
  const before = await page.evaluate(() => ({ xp: S.xp, lives: S.lives }));
  await page.click('#pop .btn.primary');
  expect(await page.evaluate(() => L.opts.practice)).toBe(true);
  while (await page.locator('#lesson').isVisible()) await solve(page);
  await expect(page.locator('#end')).toBeVisible();
  await page.click('#endBtn');
  await page.click('#streakBtn');
  const after = await page.evaluate(() => ({ done: S.done, skipped: S.skipped, xp: S.xp, lives: S.lives }));
  expect(after.done).toEqual(['L0']);
  expect(after.skipped).toEqual([]);
  expect(after.xp - before.xp).toBe(5);
  expect(after.lives).toBe(before.lives);
  await expect(page.locator('.node.current')).toHaveAttribute('aria-label', current);
  expect(await page.locator('.node.done').count()).toBe(1);
  // A boss ahead is practice too, so it pays the practice 5 XP and marks nothing; a chest ahead stays shut.
  await page.locator('.node.open.boss').first().click();
  await expect(page.locator('#pop .pop-lead')).toBeVisible();
  await page.click('#pop .btn.primary');
  expect(await page.evaluate(() => L.opts.practice && L.opts.boss)).toBe(true);
  page.once('dialog', d => d.accept());
  await page.click('#quitBtn');
  await page.locator('.node.open.chest').first().click();
  await expect(page.locator('#pop .btn.primary')).toHaveCount(0);
  await expect(page.locator('#pop .pop-lead')).toHaveText(await page.evaluate(() => t('chestAhead')));
  expect(await page.evaluate(() => S.done)).toEqual(['L0']);
});

test('a jump test covers every skipped unit of the chosen track, with live terminals, and its mark survives a sync', async ({ page }) => {
  await freshCourse(page);
  const r = await page.evaluate(() => {
    const far = skipTarget(10), qs = buildSkip(far.units, far.count);
    S.track = 'R'; const track = skipTarget(10);
    const merged = mergeProgress({ done: ['L0'], skipped: ['L0'] }, { done: ['L1'], skipped: ['L1'] });
    return { count: far.count, n: qs.length, types: [...new Set(buildSkip(far.units, 99999).map(q => q.type))], topics: new Set(qs.map(q => tr(q.topic))).size,
      foreign: track.units.filter(u => !u.exams?.some(e => e.startsWith('R'))).length, fewer: track.units.length < far.units.length,
      merged: merged.skipped, loaded: loadState(JSON.stringify({ skipped: ['L0', 7] })).skipped };
  });
  expect(r.count).toBeLessThanOrEqual(40);
  expect(r.n).toBe(r.count);
  expect(r.topics).toBe(r.count);
  expect(r.types).toContain('terminal');
  expect(r.types).not.toContain('teach');
  expect(r.types).not.toContain('boss');
  expect(r.foreign).toBe(0);
  expect(r.fewer).toBe(true);
  expect(r.merged.sort()).toEqual(['L0', 'L1']);
  expect(r.loaded).toEqual(['L0']);
});

test('the terminal draws its own caret on the typing line, and it follows the text across wrapped lines', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => { const ex = UNIT_10.boss.exercises[1]; startLesson('u10-boss', [{ ...ex, fx: homeFixture }]); });
  const input = page.locator('.term.live textarea'), caret = page.locator('.term-caret');
  await input.focus();
  await expect(caret).toBeVisible();
  const at = () => page.evaluate(() => {
    const c = document.querySelector('.term-caret').getBoundingClientRect(), i = document.querySelector('.term.live textarea').getBoundingClientRect(), p = document.querySelector('.term-input .ps1').getBoundingClientRect();
    return { x: c.left - p.right, top: c.top - i.top, bottom: i.bottom - c.bottom };
  });
  await page.evaluate(() => document.fonts.ready); await expect.poll(async () => (await at()).x, 'the caret starts right after the prompt').toBeGreaterThan(4);
  const empty = await at();
  expect(empty.x, 'the caret starts right after the prompt').toBeGreaterThan(4); expect(empty.x).toBeLessThan(14);
  expect(empty.top, 'the caret sits inside the typing line, not under it').toBeGreaterThanOrEqual(0); expect(empty.bottom).toBeGreaterThanOrEqual(0);
  await input.pressSequentially('cd docs');
  const typed = await at();
  const wide = await page.evaluate(() => { const c = document.createElement('canvas').getContext('2d'); c.font = getComputedStyle(document.querySelector('.term.live textarea')).font; return c.measureText('cd docs').width; });
  expect(Math.abs(typed.x - empty.x - wide), 'the caret moves with the typed text').toBeLessThan(3);
  await input.evaluate(f => f.setSelectionRange(0, 0)); await expect.poll(async () => (await at()).x).toBeLessThan(empty.x + 1);
  await input.fill('echo ' + 'word '.repeat(30));
  const wrapped = await at();
  expect(wrapped.top, 'on a wrapped command the caret is on the last line').toBeGreaterThan(20); expect(wrapped.bottom).toBeGreaterThanOrEqual(0);
  await input.blur(); await expect(caret).toBeHidden();
});

test('an alias that is not set answers like bash, and the task passes only once the alias works in this shell', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => { const ex = UNIT_10.boss.exercises[1]; startLesson('u10-boss', [{ ...ex, fx: homeFixture }]); });
  const term = page.locator('.term.live'), input = term.locator('textarea');
  const run = async c => { await input.fill(c); await input.press('Enter'); };
  await run('cd docs'); await run('up');
  await expect(term).toContainText('bash: up: command not found');
  await run('vim notes.txt');
  await expect(term, 'a real command the simulator lacks still says so').toContainText(await page.evaluate(() => t('unsupported', 'vim')));
  await run('cd ..');
  expect(await page.evaluate(() => { return !!L.ex.goal(L.term.sh, L.term.log); }), 'walking home with cd is not the task').toBe(false);
  await run('ll');
  await expect(term, 'the alias already in .bashrc works, as in a shell that read it').toContainText('readme.txt');
  await run(`echo 'alias up="cd .."' >> .bashrc`); await run('source .bashrc'); await run('cd docs'); await run('up');
  expect(await page.evaluate(() => { return !!L.ex.goal(L.term.sh, L.term.log); }), 'loading .bashrc again is a right answer too').toBe(true);
});

test('a card that explains a repeat sign shows that sign at work in its own example', async ({ page }) => {
  await freshCourse(page);
  const cards = await page.evaluate(() => [UNIT_7, UNIT_11].flatMap(u => withFixture(u, u.lessons.flatMap(l => l.exercises)))
    .filter(ex => ex.type === 'teach' && ['+', '?', '{3}'].includes(ex.cmd))
    .map(ex => { const r = new Shell(ex.fx()).run(ex.demo[1]); return { cmd: ex.cmd, demo: ex.demo[1], out: r.out.trim().split('\n'), he: ex.text.he }; }));
  expect(cards.map(c => c.cmd)).toEqual(['+', '?', '+', '?', '{3}']);
  for (const c of cards) expect(c.demo.replace(/\[0-9\]/g, ''), c.demo).toContain(c.cmd === '{3}' ? '{3}' : c.cmd);
  expect(cards.map(c => c.out)).toEqual([['aple', 'apple'], ['ale', 'aple'], ['dana: 050-1234567', 'yossi: 054-1112223'], ['dana: 050-1234567'],
    ['dana: 050-1234567', 'omer: 052-7654321', 'yossi: 054-1112223']]);
  for (const c of cards) for (const other of ['+', '?', '{'].filter(s => !c.cmd.startsWith(s))) expect(c.he.replace(/grep -E/g, ''), c.cmd).not.toContain(other);
});

test('a near miss in the terminal names the word that differs and marks it in the answer', async ({ page }) => {
  await freshCourse(page);
  const ex = await page.evaluate(() => { const ex = withFixture(UNIT_11, UNIT_11.lessons.flatMap(l => l.exercises)).find(e => e.type === 'terminal' && e.solve[0] === 'grep -E "GET /[a-z]+\\.html" access.log'); startLesson('x', [ex]); return ex.solve[0]; });
  expect(ex).toBeTruthy();
  const input = page.locator('.term.live textarea');
  await input.fill('grep -E "GAT /[a-z]+\\.html" access.log'); await input.press('Enter');
  await page.locator('#checkBtn').click();
  await expect(page.locator('.fb-note')).toContainText('GAT');
  await expect(page.locator('.fb-note')).toContainText('GET');
  await expect(page.locator('.fb-sol mark.fb-diff')).toHaveText('GET');
  await expect(page.locator('.fb-sol pre')).toHaveText(ex);

  expect(await page.evaluate(() => [
    typoIn(['grep -E "GET /[a-z]+.html" access.log'], ['grep -E "GET /[a-z]+\\.html" access.log']),
    typoIn(['ls -la /etc'], ['grep -E "GET /[a-z]+\\.html" access.log']),
    typoIn(['cd docs', 'up'], ['cd docs', 'up']),
  ])).toEqual([{ got: '/[a-z]+.html', want: '/[a-z]+\\.html', line: 0, at: [13, 26] }, null, null]);
});

test('the live coach says after each command what happened, without naming the right command', async ({ page }) => {
  await freshCourse(page);
  await page.evaluate(() => { const ex = withFixture(UNIT_3, UNIT_3.boss.exercises).find(e => e.type === 'terminal' && e.solve[0] === 'rm photos/*.jpg'); startLesson('x', [ex]); });
  const input = page.locator('.term.live textarea'), coach = page.locator('.coach');
  const run = async cmd => { await input.fill(cmd); await input.press('Enter'); };
  await expect(coach).toBeHidden();

  await run('cat beach.png');
  await expect(coach).toContainText('אין קובץ או תיקייה בשם הזה');
  await run('rm foto/*.jpg');
  await expect(coach).toContainText('foto');
  await run('rn photos/*.jpg');
  await expect(coach).toContainText('rn');
  await expect(coach).not.toContainText('rm');
  await run('rm photos//*.jpg');
  await expect(coach).toHaveText(/המשימה בוצעה.*לא מדפיסה כלום/);
  await run('rm photos/*.jpg');
  await expect(page.locator('.term-out').last()).toContainText('No such file or directory');
  await expect(coach).toContainText('המשימה כבר בוצעה בפקודה קודמת');

  await page.locator('.term-key.restart').click();
  await expect(coach).toBeHidden();
  await run('ls');
  await expect(coach, 'looking around is not a wrong command').toContainText('טוב שבדקתם מה יש');
  await run('echo hi');
  await expect(coach).toContainText('המשימה עוד לא בוצעה. קראו שוב');
  await run('rm notes.txt');
  await expect(coach).toContainText('זו הפקודה הנכונה');
  await expect(coach).not.toContainText('jpg');

  await page.evaluate(() => startSkip(2));
  await page.evaluate(() => { const ex = withFixture(UNIT_3, UNIT_3.boss.exercises).find(e => e.type === 'terminal' && e.solve[0] === 'rm photos/*.jpg'); const body = $('exBody'); body.replaceChildren(); RENDER.terminal(body, ex); return !!L.opts.exam; }).then(exam => expect(exam).toBe(true));
  await run('rm photos//*.jpg');
  await expect(page.locator('.coach')).toHaveCount(0);
});

test('a wrong typed command is explained: another command and what it does, or the part that is missing', async ({ page }) => {
  await freshCourse(page);
  const flat = s => s.replace(/[\u200e\u200f]/g, '');
  const start = (accept = ['head -n 3 notes.txt']) => page.evaluate(accept => {
    startLesson('x', [{ uid: 'coach-scenario', type: 'scenario', prompt: 'x', accept, rec: true, fx: homeFixture }]); return accept[0];
  }, accept);
  const answerWith = async v => { await page.locator('#scenarioCmd').fill(v); await page.locator('#checkBtn').click(); };

  const want = await start(), [, , n, file] = want.split(' ');
  await expect(page.locator('#exBody .demo-label'), 'a typed answer says it does not run (report 98)').toHaveText('כאן כותבים את הפקודה בלי להריץ אותה, ו"בדיקה" משווה אותה לתשובה.');
  await answerWith(`cat ${file}`);
  const note = flat(await page.locator('.fb-note').textContent());
  expect(note).toContain('כתבתם את הפקודה cat, וכאן צריך את head.');
  expect(note).toContain('מה cat עושה: היא מדפיסה את כל התוכן של קובץ למסך.');
  await expect(page.locator('.fb-sol mark.fb-diff')).toHaveText('head');

  await start();
  await answerWith(`head ${file}`);
  expect(flat(await page.locator('.fb-note').textContent())).toBe(`הפקודה head נכונה. חסר: -n ${n}.`);
  await expect(page.locator('.fb-sol mark.fb-diff')).toHaveText(`-n ${n}`);

  await start();
  await answerWith(`hed -n ${n} ${file}`);
  expect(flat(await page.locator('.fb-note').textContent())).toContain('כמעט! כתבתם hed');

  await start([':wq']);
  await answerWith('save');
  await expect(page.locator('.fb-note')).toHaveCount(0);
  await expect(page.locator('.fb-sol pre')).toHaveText(':wq');

  await page.evaluate(() => startLesson('x', [withFixture(UNIT_3, UNIT_3.boss.exercises).find(e => e.solve[0] === 'rm photos/*.jpg')]));
  const input = page.locator('.term.live textarea'); await input.fill('ls photos'); await input.press('Enter');
  await page.locator('#checkBtn').click();
  expect(flat(await page.locator('.fb-note').textContent())).toContain('כתבתם את הפקודה ls, וכאן צריך את rm.');

  expect(await page.evaluate(() => explainMiss(['blah x'], ['head -n 3 x']).note.replace(/[\u200e]/g, ''))).toBe('אין בלינוקס פקודה בשם blah. בדקו איך כותבים אותה.');

  // The owner made the alias and pressed Check without running it (reports 114, 128): the note names the step left out.
  await page.evaluate(() => startLesson('x', [withFixture(UNIT_10, UNIT_10.lessons[1].exercises).find(e => e.solve?.[1] === 'logs')]));
  await input.fill("alias logs='tail -n 3 logs/app.log'"); await input.press('Enter');
  await page.locator('#checkBtn').click();
  expect(flat(await page.locator('.fb-note').textContent())).toBe('שכחתם להריץ את logs.');
  await expect(page.locator('.fb-sol mark.fb-diff')).toHaveText('logs');
  const steps = await page.evaluate(() => [explainMiss(['alias logs="tail -n 3 logs/app.log"', 'log'], ['alias logs="tail -n 3 logs/app.log"', 'logs']), explainMiss(['cd photos'], ['cd photos', 'pwd'])].map(m => [m.kind, m.line, m.note.replace(/[\u200e]/g, '')]));
  expect(steps[0].slice(0, 2), 'a near try at the missing step is still a typo').toEqual(['typo', 1]);
  expect(steps[1]).toEqual(['step', 1, 'שכחתם להריץ את pwd.']);
});

// GNU find treats a lone - as a path (checked on ubuntu:24.04, findutils 4.9.0), so "find . - name cv.pdf" lists
// everything with three errors instead of being unsupported, and the task still wants find to name the file (report 33).
test('a lone - after find is a path, and the cv.pdf task accepts only output that names the file', async ({ page }) => {
  await freshCourse(page);
  const r = await page.evaluate(() => {
    const ex = withFixture(UNIT_4, UNIT_4.lessons[2].exercises).find(e => e.solve?.[0] === 'find . -name cv.pdf');
    const run = cmd => { const sh = new Shell(ex.fx()), x = sh.run(cmd); return { sh, x, log: [{ cmd, out: (x.out + x.err).replace(/\n$/, '') }] }; };
    const [typo, all, right] = ['find . - name cv.pdf', 'find .', 'find . -name cv.pdf'].map(run);
    return { listed: typo.x.out.includes('./docs/cv.pdf'), err: typo.x.err, goals: [typo, all, right].map(t => ex.goal(t.sh, t.log)) };
  });
  expect(r.listed).toBe(true);
  expect(r.err).toBe("find: '-': No such file or directory\nfind: 'name': No such file or directory\nfind: 'cv.pdf': No such file or directory\n");
  expect(r.goals).toEqual([false, false, true]);
});

test('after a test the learner sees each question they got wrong, what they answered and the right answer', async ({ page }) => {
  await freshCourse(page);
  await page.evaluate(() => startSkip(2));
  const plan = [];
  for (let i = 0; i < 12; i++) {
    plan.push(await page.evaluate(i => {
      const ex = L.ex, wrong = i % 3 === 0;
      if (!CHECK[ex.type] || !['choice', 'sentence', 'fill'].includes(ex.type)) { answer(!wrong, CHECK[ex.type]?.(ex, '').solution || ''); return { wrong, q: tr(ex.prompt) }; }
      L.value = ex.plain ? (wrong ? '1' : '0') : wrong ? ex.options.find(o => o !== ex.answer) : ex.answer;
      const r = CHECK[ex.type](ex, L.value); answer(r.ok, r.solution, r.why);
      return { wrong: !r.ok, q: tr(ex.prompt), given: ex.plain ? tr(ex.options[1]) : L.value, solution: r.solution };
    }, i));
    await expect(page.locator('#fbDetail')).toBeEmpty();
    await page.click('#checkBtn');
  }
  await expect(page.locator('#end')).toBeVisible();
  const wrong = plan.filter(p => p.wrong), right = plan.filter(p => !p.wrong);
  await expect(page.locator('.end-review .rv.bad')).toHaveCount(wrong.length);
  await expect(page.locator('.end-review .rv-more')).not.toHaveAttribute('open', '');
  await expect(page.locator('.end-review .rv-more .rv.ok')).toHaveCount(right.length);
  const shown = await page.locator('.end-review .rv.bad').allInnerTexts();
  for (const [i, p] of wrong.entries()) {
    const flat = s => s.replace(/[\s‎‏]+/g, '');
    if (p.given) expect(flat(shown[i])).toContain(flat(p.given));
    if (p.solution) expect(flat(shown[i])).toContain(flat(p.solution));
  }
  const hebrewAnswer = page.locator('.end-review .rv.bad pre.rv-code').filter({ hasText: /[֐-׿]/ });
  await expect(hebrewAnswer).toHaveCount(0);

  await page.click('#endBtn');
  await page.evaluate(() => { const ex = L.ex; L.queue = []; L.total = 1; answer(true); });
  await page.click('#checkBtn');
  await expect(page.locator('.end-review .rv-more')).toHaveAttribute('open', '');
});
