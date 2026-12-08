const { test, expect } = require('./course-loaded');

// Renders every question of every level, in both answer modes and both languages, and
// checks that nothing makes the page scroll sideways. Runs on the narrowest phones.
for (const lang of ['he', 'en']) {
  test(`every question fits the screen (${lang})`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    await page.goto('./?mode=trivia');
    await page.evaluate(l => { localStorage.clear(); localStorage.setItem('lang', l); }, lang);
    await page.reload();
    await page.waitForFunction(() => typeof startQuiz === 'function');
    const overflow = await page.evaluate(() => {
      const bad = [];
      const width = () => document.documentElement.scrollWidth - document.documentElement.clientWidth;
      for (const mode of ['choice', 'type']) {
        setAnswerMode(mode);
        for (const level of Object.keys(levelQuiz)) {
          selectLevel(level);
          for (const id of levelQuiz[level].ids()) {
            quizQuestions = [makeEntry(level, id, {})]; quizIndex = 0; showScreen('quiz'); renderQuestion();
            if (width() > 0) bad.push(`${mode} ${level} #${id} +${width()}px`);
            const first = document.querySelector('.answer');
            if (first) { first.click(); clearTimeout(questionTimer); if (width() > 0) bad.push(`${mode} ${level} #${id} feedback +${width()}px`); }
          }
        }
      }
      return bad;
    });
    expect(overflow).toEqual([]);
    expect(errors).toEqual([]);
  });
}

// The page runs edge to edge (viewport-fit=cover), as in the iPhone app and a home-screen web app, so its first line
// must start below a notch and its end stay above the home indicator. Without a notch it keeps its usual spacing.
test('the legal page keeps clear of a notch and the home indicator', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'safe areas are emulated through the Chromium devtools protocol');
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto('./legal.html');
  expect((await page.locator('.back').boundingBox()).y).toBe(40);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34, left: 0, right: 0 } });
  await page.reload();
  expect((await page.locator('.back').boundingBox()).y).toBe(40 + 59);
  expect(await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector('main')).paddingBottom))).toBe(72 + 34);
});
