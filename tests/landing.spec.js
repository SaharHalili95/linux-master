// The certification pages (he/<exam>/, en/<exam>/): built from tests/landing/pages.js and the course, found by
// search engines, accessible, and one tap from the app on the exam's track.
const { test, expect } = require('@playwright/test');
const { default: AxeBuilder } = require('@axe-core/playwright');
const fs = require('fs');
const path = require('path');
const { build, ROOT } = require('./landing/build');
const { SITE, CERTS } = require('./landing/pages');

const PAGES = CERTS.flatMap(cert => ['he', 'en'].map(lang => ({ cert, lang, path: `${lang}/${cert.slug}/` })));
const axe = page => new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  .then(r => r.violations.map(v => `${v.id} (${v.impact}): ${v.nodes.length}x ${v.nodes.slice(0, 2).map(n => n.target.join(' ')).join(', ')}`));

// What visitors see must match the course: units, titles, objectives, moons, the app's wording. The terminal's data
// and the ?v= of shared files may lag until the next build, so a new teach card or version bump doesn't fail here.
test('the certification pages are current with pages.js and the course', () => {
  const steady = text => text.replace(/<script type="application\/json" id="term-data">[\s\S]*?<\/script>/, '').replace(/\?v=[\w.-]+/g, '?v=');
  const stale = [...build().files].filter(([file, text]) => !fs.existsSync(path.join(ROOT, file)) || steady(fs.readFileSync(path.join(ROOT, file), 'utf8')) !== steady(text)).map(([file]) => file);
  expect(stale, 'run `node tests/landing/build.js` and commit what it writes').toEqual([]);
});

test('every certification page has a 1200 by 630 share image', () => {
  for (const { cert, lang } of PAGES) {
    const jpg = fs.readFileSync(path.join(ROOT, 'og', `${cert.slug}-${lang}.jpg`));
    let at = 2;
    while (at < jpg.length && !(jpg[at + 1] >= 0xc0 && jpg[at + 1] <= 0xc2)) at += 2 + jpg.readUInt16BE(at + 2);
    expect([jpg.readUInt16BE(at + 7), jpg.readUInt16BE(at + 5)], `og/${cert.slug}-${lang}.jpg`).toEqual([1200, 630]);
  }
});

test('the sitemap lists every page, robots.txt points to it and the deploy publishes them all', () => {
  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
  expect(urls).toEqual([SITE, `${SITE}legal.html`, ...PAGES.map(p => SITE + p.path)]);
  expect(fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf8')).toContain(`Sitemap: ${SITE}sitemap.xml`);
  const copied = fs.readFileSync(path.join(ROOT, '.github', 'workflows', 'pages.yml'), 'utf8').match(/^\s*cp .*$/gm).flatMap(line => line.trim().split(/\s+/));
  for (const f of ['landing.css', 'landing.js', 'sitemap.xml', 'robots.txt', 'he', 'en', 'og']) expect(copied, f).toContain(f);
});

for (const { cert, lang, path: at } of PAGES) {
  test(`${at}: search tags, links and accessibility`, async ({ page, baseURL }) => {
    const outside = [], failed = [], errors = [];
    page.on('request', r => { if (new URL(r.url()).origin !== new URL(baseURL).origin) outside.push(r.url()); });
    page.on('response', r => { if (r.status() >= 400) failed.push(`${r.status()} ${r.url()}`); });
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`./${at}`);
    const url = SITE + at, other = lang === 'he' ? 'en' : 'he';

    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.locator('html')).toHaveAttribute('dir', lang === 'he' ? 'rtl' : 'ltr');
    await expect(page.locator('h1')).toHaveCount(1);
    expect((await page.title()).length).toBeLessThanOrEqual(70);
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description.length, description).toBeGreaterThan(70);
    expect(description.length, description).toBeLessThanOrEqual(160);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', url);
    for (const [hreflang, href] of [['he', `${SITE}he/${cert.slug}/`], ['en', `${SITE}en/${cert.slug}/`], ['x-default', `${SITE}en/${cert.slug}/`]])
      await expect(page.locator(`link[rel="alternate"][hreflang="${hreflang}"]`)).toHaveAttribute('href', href);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', url);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', `${SITE}og/${cert.slug}-${lang}.jpg`);
    const ld = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
    expect(ld).toMatchObject({ '@type': 'Course', name: await page.locator('h1').textContent(), url, inLanguage: lang, description });

    // Every start button opens the app on this exam's track, in this page's language.
    const ctas = await page.locator('a.cta').evaluateAll(links => links.map(a => a.getAttribute('href')));
    expect(ctas).toEqual([`../../?track=${cert.slug}&lang=${lang}`, `../../?track=${cert.slug}&lang=${lang}`]);
    await expect(page.locator('a.lang')).toHaveAttribute('href', `../../${other}/${cert.slug}/`);
    const links = await page.locator('a[href]').evaluateAll(as => [...new Set(as.map(a => a.href).filter(h => h.startsWith(location.origin)))]);
    for (const link of links) expect((await page.request.get(link)).status(), link).toBe(200);

    // Every font the page draws with is preloaded and optional: ready for the first paint and never swapped in later.
    // On CI's Linux fonts, JetBrains Mono without a preload swapped in after the first paint and moved the hero.
    const fonts = await page.evaluate(() => ({
      used: [...new Set(performance.getEntriesByType('resource').filter(r => r.name.endsWith('.woff2')).map(r => r.name))],
      preloaded: [...document.querySelectorAll('link[rel="preload"][as="font"]')].map(l => l.href),
      swapping: [...document.fonts].filter(f => f.display !== 'optional').map(f => `${f.family} ${f.unicodeRange}`),
    }));
    expect(fonts.used.length).toBeGreaterThan(0);
    expect(fonts.used.filter(u => !fonts.preloaded.includes(u)), 'fonts loaded without a preload').toEqual([]);
    expect(fonts.swapping, 'fonts that could swap in after the first paint').toEqual([]);

    expect(await axe(page)).toEqual([]);
    expect(outside, 'the page loads only its own files').toEqual([]);
    expect(failed).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('the page terminal runs the course simulator in the page language', async ({ page }) => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  for (const [at, unsupported] of [['en/lpic-1/', "ps: this command isn't available in the simulated terminal"], ['he/rhcsa/', 'ps: הפקודה לא זמינה בטרמינל המדומה']]) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`./${at}`);
    const input = page.locator('#term-cmd'), screen = page.locator('.term-screen');
    await expect(input).toBeVisible();
    await input.fill('ls');
    await input.press('Enter');
    await expect(screen.locator('.term-out').last()).toContainText('notes.txt');
    await input.fill('cd docs');
    await input.press('Enter');
    await expect(page.locator('.term-input .ps1')).toHaveText('user@linux:~/docs$ ');
    await input.fill('gerp x');
    await input.press('Enter');
    await expect(screen.locator('.term-out').last()).toHaveText('bash: gerp: command not found');
    // A command the simulator can't run gets the app's own words, never a script error.
    await input.fill('ps');
    await input.press('Enter');
    await expect(screen.locator('.term-out').last()).toHaveText(unsupported);
    await page.locator('.term-try button').first().click();
    await expect(screen.locator('.typed').last()).toHaveText(await page.locator('.term-try button').first().textContent());
    await page.evaluate(() => document.querySelectorAll('details').forEach(d => { d.open = true; }));
    expect(await axe(page), at).toEqual([]);
  }
  expect(errors).toEqual([]);
});

test('the start button opens the app on the exam track in the page language', async ({ page }) => {
  for (const [at, name, lang] of [['he/rhcsa/', 'RHCSA', 'he'], ['en/linux-plus/', 'Linux+', 'en']]) {
    await page.goto(`./${at}`);
    await page.evaluate(() => localStorage.clear());
    await page.locator('a.cta').first().click();
    await expect(page.locator('#trackName')).toHaveText(name);
    expect(await page.evaluate(() => [LANG, location.search])).toEqual([lang, '']);
  }
});

// The typing line and suggestions are laid out before the first paint. If landing.js added them, a Hebrew hero, short
// enough to show its land on a phone, would grow and push the land down when the script arrived.
test('the hero does not move when the page script arrives late', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'only Chromium reports layout shifts');
  await page.setViewportSize({ width: 412, height: 823 });
  await page.route(/landing\.js/, async route => { await new Promise(done => setTimeout(done, 1000)); await route.continue(); });
  await page.addInitScript(() => { window.shifts = []; new PerformanceObserver(list => { window.shifts.push(...list.getEntries().map(e => e.value)); }).observe({ type: 'layout-shift', buffered: true }); });
  await page.goto('./he/lfcs/');
  await expect(page.locator('#term-cmd')).toBeVisible();
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.shifts)).toEqual([]);
});
