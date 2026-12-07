// Builds the certification landing pages from pages.js and from the course itself: regions, moons, units,
// objectives, the simulator's output and the app's own wording. Run it after changing pages.js or the course:
//   node tests/landing/build.js         the pages, sitemap.xml, robots.txt and index.html's own links
//   node tests/landing/build.js --og    also the share images in og/ (needs the tests' Playwright browsers)
// The pages are plain HTML, so the site still has no build step: the output is committed, and a test checks it is current.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');
const { SITE, PRICE_CATEGORY, UI, CERTS } = require('./pages');

const ROOT = path.resolve(__dirname, '..', '..');
const LANGS = ['he', 'en'];
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const versionOf = (file, html = read('index.html')) => html.match(new RegExp(`${file.replace('.', '\\.')}\\?v=([\\w.-]+)`))?.[1];
// The app's fonts, inlined with font-display: optional. A preloaded optional font is either ready for the first paint or
// never swapped in, so no text reflows under the reader: a late swap of Secular One used to move the heading and the start button.
const fontFaces = () => read('fonts.css').replace(/\/\*[\s\S]*?\*\//g, '').replace(/font-display: swap/g, 'font-display: optional').replace(/url\(fonts\//g, 'url(../../fonts/')
  .replace(/\s+/g, ' ').replace(/ ?([{};:,]) ?/g, '$1').trim();

// The app's scripts share one global scope in the page; here they share one vm context.
function loadCourse() {
  const ctx = vm.createContext({ console, URLSearchParams, location: { search: '' }, localStorage: { getItem: () => null, setItem() {} } });
  const later = JSON.parse(read('course-start.js').match(/const COURSE_FILES = (\[[^\]]*\])/)[1].replace(/'/g, '"')).map(f => f.split('?')[0]).filter(f => f !== 'course-ready.js');
  for (const file of ['i18n.js', 'shell.js', 'units.js', 'lessons.js', 'world.js', ...later]) vm.runInContext(read(file), ctx, { filename: file });
  vm.runInContext('COURSE.sort((a, b) => a.section - b.section || a.unit - b.unit)', ctx);
  return { ctx, ...vm.runInContext('({ COURSE, REGIONS, I18N, SCENES, Shell, homeFixture, moonSvg, seeded })', ctx) };
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Names like LPIC-1 or 101-500 never break at their hyphen.
const nb = s => esc(s).replace(/[A-Za-z0-9+]+(?:-[A-Za-z0-9.+]+)+/g, m => `<span class="nb">${m}</span>`);
// Hebrew text with Latin names in it. A name ending in + (Linux+, A+) would show its + on the wrong side, so a
// left-to-right mark follows it. Two names split by punctuation ("CompTIA. RHCSA", "LPI, Red Hat") would read as one
// left-to-right run, in reverse order, so a right-to-left mark follows the punctuation.
const hebrewBidi = s => s.replace(/([A-Za-z0-9]\+)(?![A-Za-z0-9+])/g, '$1\u200e').replace(/([A-Za-z0-9]\+?\u200e?[.,:;]) (?=[A-Za-z0-9])/g, '$1\u200f ');
const deep = (v, f) => typeof v === 'string' ? f(v) : Array.isArray(v) ? v.map(x => deep(x, f)) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x, f)])) : v;
const words = (lang, v) => lang === 'he' ? deep(v, hebrewBidi) : v;
const pageUrl = (lang, slug) => `${SITE}${lang}/${slug}/`;
const inTrack = (unit, track) => unit.exams?.some(e => e.startsWith(track));
const trackUnits = (c, cert) => c.COURSE.filter(u => inTrack(u, cert.track));
const promptFor = cwd => `user@linux:${cwd.startsWith('/home/user') ? '~' + cwd.slice(10) : cwd}$ `;

// The moon of a region, drawn alone in its own square, the way the path draws it in the sky.
function moon(c, part, size, tag) {
  const svg = c.moonSvg(part, 100, 100, 50, tag).replace(/<circle cx="[\d.]+" cy="[\d.]+" r="[\d.]+" fill="#fff" opacity="[\d.]+"\/>/g, '');
  return `<svg class="moon" width="${size}" height="${size}" viewBox="0 0 200 200" aria-hidden="true" focusable="false">${svg}</svg>`;
}
// The sky over the hero: the region's stars and its moon, larger, on the side the app puts it.
function sky(c, part, lang) {
  return `<svg class="sky" viewBox="0 0 390 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${c.moonSvg(part, lang === 'he' ? 92 : 298, 136, 66, 'h')}</svg>`;
}
// The region's land, mirrored tile after tile so a wide screen gets one unbroken landscape.
function land(c, part, cls = 'land') {
  const region = c.REGIONS[part], tile = c.SCENES[region.scene](c.seeded(part * 7919 + 13), region);
  const tiles = [0, 1, 2, 3].map(i => i % 2 ? `<g transform="translate(${(i + 1) * 390} 0) scale(-1 1)">${tile}</g>` : `<g transform="translate(${i * 390} 0)">${tile}</g>`).join('');
  return `<svg class="${cls}" viewBox="0 0 1560 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">${tiles}</svg>`;
}
// Each region used on a page gets a class carrying its colors, so the markup itself has no inline styles.
const regionStyle = (c, parts) => `<style>${[...new Set(parts)].sort((a, b) => a - b).map(p => { const r = c.REGIONS[p]; return `.r${p}{--ground:${r.ground};--panel:${r.panel};--accent:${r.accent}}`; }).join('')}</style>`;

function terminalDemo(c, cert, lang, ui, known) {
  const sh = new c.Shell(c.homeFixture()), ps = promptFor(sh.cwd), r = sh.run(cert.demo.cmd), out = (r.out + r.err).replace(/\n$/, '');
  if (!out) throw new Error(`${cert.slug}: the demo command prints nothing`);
  for (const cmd of cert.demo.tries) { const t = new c.Shell(c.homeFixture()).run(cmd); if (!(t.out + t.err).trim()) throw new Error(`${cert.slug}: "${cmd}" prints nothing`); }
  const i18n = c.I18N[lang];
  const data = { fixture: c.homeFixture(), setup: [cert.demo.cmd], known, says: { unsupported: i18n.unsupported('{name}'), unsupportedOpt: i18n.unsupportedOpt('{name}', '{opt}') } };
  return `<figure class="term" aria-labelledby="term-cap">
        <figcaption id="term-cap">${esc(ui.termCaption)}</figcaption>
        <div class="term-box" dir="ltr">
          <div class="term-screen" role="log" aria-live="polite" aria-labelledby="term-cap" tabindex="0">
            <div class="term-line"><span class="ps1">${esc(ps)}</span><span class="typed">${esc(cert.demo.cmd)}</span></div>
            <pre class="term-out">${esc(out)}</pre>
          </div>
          <form class="term-input"><label class="sr" for="term-cmd">${esc(ui.termLabel)}</label><span class="ps1" aria-hidden="true">${esc(ps)}</span><input id="term-cmd" type="text" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="send"><button class="term-run" type="submit" aria-label="${esc(ui.termRun)}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M19 5v6a3 3 0 0 1-3 3H6m4-4-4 4 4 4"/></svg></button></form>
        </div>
        <div class="term-try"><span>${esc(ui.termTry)}</span>${cert.demo.tries.map(t => `<button type="button" dir="ltr">${esc(t)}</button>`).join('')}</div>
        <script type="application/json" id="term-data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
      </figure>`;
}

// The coach's real answer to a misspelled command, as the app words it.
function coachDemo(c, lang) {
  const sh = new c.Shell(c.homeFixture()), cmd = 'gerp ERROR logs/app.log';
  return `<div class="term-small" dir="ltr">
          <div class="term-line"><span class="ps1">${esc(promptFor(sh.cwd))}</span><span class="typed">${esc(cmd)}</span></div>
          <pre class="term-out">bash: gerp: command not found</pre>
        </div>
        <p class="coach-says"><span class="coach-tag">${lang === 'he' ? 'המאמן' : 'Coach'}</span>${esc(c.I18N[lang].missNoCmd('gerp').replace(/[\u200e\u200f]/g, ''))}</p>`;
}

// The official objectives with the units that teach each one, in the exam body's own groups.
function objectivesList(cert, ui, copy) {
  const all = JSON.parse(read(`materials/objectives/${cert.objectives}`)), groups = new Map();
  for (const o of all) { const g = cert.groupBy ? cert.groupBy(o) : ''; if (!groups.has(g)) groups.set(g, []); groups.get(g).push(o); }
  const row = o => `<li>${cert.showIds ? `<span class="obj-id" dir="ltr">${esc(o.id)}</span>` : ''}<span class="obj-title" lang="en" dir="ltr">${esc(o.title || o.task)}</span><span class="obj-units">${esc(o.units.length === 1 ? ui.unitLabel : ui.unitsLabel)} ${[...o.units].sort((a, b) => a - b).join(', ')}${cert.weights === 'objective' ? ` · ${esc(ui.weightLabel)} ${o.weight}` : ''}</span></li>`;
  const head = (g, list) => {
    if (!copy.groups[g]) throw new Error(`${cert.slug}: no name for the group "${g}"`);
    return `<h3>${cert.groupIds ? `<span dir="ltr">${esc(g)}</span> ` : ''}${nb(copy.groups[g])}${cert.weights === 'group' ? ` · ${list[0].weight}%` : ''}</h3>`;
  };
  return [...groups].map(([g, list]) => `${g ? head(g, list) : ''}<ul class="objs${cert.showIds ? '' : ' plain'}">${list.map(row).join('')}</ul>`).join('');
}

function page(c, cert, lang, known, landingV) {
  const ui = words(lang, UI[lang]), copy = words(lang, cert[lang]), other = ui.otherLang, region = c.REGIONS[cert.region];
  const units = trackUnits(c, cert), mock = units.find(u => u.exam);
  const parts = [...new Set(units.map(u => u.section))];
  const description = copy.description.replace('{units}', units.length);
  const app = `../../?track=${cert.slug}&amp;lang=${lang}`;
  const links = cert.sources.map(s => `<a href="${esc(s.url)}" rel="noopener">${esc(s[lang])}</a>`);
  const sources = links.length < 3 ? links.join(ui.and) : `${links.slice(0, -1).join(', ')}${ui.and}${links.at(-1)}`;
  const ld = {
    '@context': 'https://schema.org', '@type': 'Course', name: copy.h1, description, url: pageUrl(lang, cert.slug), inLanguage: lang,
    provider: { '@type': 'Organization', name: 'Linux Master', url: SITE },
    offers: [{ '@type': 'Offer', category: PRICE_CATEGORY }],
    hasCourseInstance: [{ '@type': 'CourseInstance', courseMode: 'Online' }],
    about: { '@type': 'Thing', name: cert.name },
    syllabusSections: parts.map(p => ({ '@type': 'Syllabus', name: c.REGIONS[p].name[lang], description: units.filter(u => u.section === p).map(u => u.title[lang]).join(', ') })),
  };
  const others = CERTS.filter(o => o !== cert);
  return `<!DOCTYPE html>
<html lang="${lang}" dir="${lang === 'he' ? 'rtl' : 'ltr'}" class="r${cert.region}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <script>document.documentElement.classList.add('js'); addEventListener('submit', e => e.preventDefault());</script>
  <title>${esc(copy.title)}</title>
  <meta name="description" content="${esc(description)}">
  <link rel="canonical" href="${pageUrl(lang, cert.slug)}">
  <link rel="alternate" hreflang="he" href="${pageUrl('he', cert.slug)}">
  <link rel="alternate" hreflang="en" href="${pageUrl('en', cert.slug)}">
  <link rel="alternate" hreflang="x-default" href="${pageUrl('en', cert.slug)}">
  <meta name="theme-color" content="${region.ground}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Linux Master">
  <meta property="og:locale" content="${ui.locale}">
  <meta property="og:locale:alternate" content="${UI[other].locale}">
  <meta property="og:title" content="${esc(copy.h1)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:url" content="${pageUrl(lang, cert.slug)}">
  <meta property="og:image" content="${SITE}og/${cert.slug}-${lang}.jpg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${esc(copy.h1)}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="../../icon-192.png" type="image/png">
  <link rel="apple-touch-icon" href="../../icon-180.png?v=${versionOf('icon-180.png')}">
  ${(lang === 'he' ? ['secularone-hebrew', 'secularone-latin', 'rubik-hebrew', 'rubik-latin', 'jetbrainsmono-latin'] : ['secularone-latin', 'rubik-latin', 'rubik-hebrew', 'jetbrainsmono-latin']).map(f => `<link rel="preload" href="../../fonts/${f}.woff2" as="font" type="font/woff2" crossorigin="anonymous">`).join('\n  ')}
  <style>${fontFaces()}</style>
  <link rel="stylesheet" href="../../landing.css?v=${landingV}">
  ${regionStyle(c, [cert.region, ...parts, mock.section, ...others.map(o => o.region)])}
  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body>
  <header class="bar">
    <a class="brand" href="../../"><span class="mark" dir="ltr">$_</span><span>Linux Master</span></a>
    <a class="lang" href="../../${other}/${cert.slug}/" hreflang="${other}" lang="${other}">${esc(ui.other)}</a>
  </header>
  <main>
    <section class="hero">
      ${sky(c, cert.region, lang)}
      ${land(c, cert.region)}
      <div class="hero-inner">
        <div class="hero-copy">
          <h1>${nb(copy.h1)}</h1>
          <p class="lede">${nb(copy.lede)}</p>
          <p class="cta-row"><a class="cta" href="${app}"><span>${nb(copy.cta)}</span></a><span class="cta-note">${esc(ui.ctaNote)}</span></p>
        </div>
        ${terminalDemo(c, cert, lang, ui, known)}
      </div>
    </section>

    <section class="exam" aria-labelledby="exam-h">
      <h2 id="exam-h">${esc(ui.examHeading)}</h2>
      <dl class="facts">${copy.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${nb(v)}</dd></div>`).join('')}</dl>
      <p class="source">${ui.source(sources, esc(cert.checked[lang]))}</p>
    </section>

    <section class="route" aria-labelledby="route-h">
      <div class="route-head">
        <h2 id="route-h">${esc(ui.routeHeading(units.length))}</h2>
        <p>${esc(ui.routeText)}</p>
      </div>
      <ol class="regions">
        ${parts.map(p => { const r = c.REGIONS[p], list = units.filter(u => u.section === p); return `<li class="band r${p}">
          <div class="band-head">${moon(c, p, 44, `b${p}`)}<h3>${esc(r.name[lang])}</h3><span class="count">${esc(ui.unitCount(list.length))}</span></div>
          <p class="blurb">${esc(r.blurb[lang])}</p>
          <ol class="units">${list.map(u => `<li><span class="num">${u.unit}</span>${esc(u.title[lang])}</li>`).join('')}</ol>
        </li>`; }).join('\n        ')}
      </ol>
    </section>

    <section class="coverage" aria-labelledby="cover-h">
      <h2 id="cover-h">${nb(copy.coverageHeading)}</h2>
      <p>${nb(copy.coverageText)}</p>
      <details><summary>${nb(copy.coverageSummary)}</summary>${objectivesList(cert, ui, copy)}</details>
    </section>

    <section class="how" aria-labelledby="how-h">
      <h2 id="how-h">${esc(ui.howHeading)}</h2>
      <div class="how-row">
        <h3>${esc(ui.coachHeading)}</h3>
        <p>${esc(ui.coachText)}</p>
        ${coachDemo(c, lang)}
      </div>
      <div class="how-row">
        <h3>${esc(mock.exam.minutes ? ui.mockHeadingTimed : ui.mockHeading)}</h3>
        <p class="ticket r${mock.section}"><span class="ticket-name">${esc(mock.title[lang])}</span><span>${esc(c.I18N[lang].examInfo(mock.exam.count, mock.exam.minutes, +(mock.exam.pass * 100).toFixed(1)))}</span></p>
        ${cert.handsOn ? `<p class="fine">${esc(c.I18N[lang].examHandsOn)}</p>\n        ` : ''}<p class="fine">${esc(ui.mockNote)}</p>
      </div>
      <div class="how-row">
        <h3>${esc(ui.offlineHeading)}</h3>
        <p>${esc(ui.offlineText)}</p>
      </div>
    </section>

    <section class="faq" aria-labelledby="faq-h">
      <h2 id="faq-h">${esc(ui.faqHeading)}</h2>
      ${copy.faq.map(([q, a]) => `<details><summary>${nb(q)}</summary><p>${nb(a)}</p></details>`).join('\n      ')}
    </section>

    <nav class="more" aria-labelledby="more-h">
      <h2 id="more-h">${esc(ui.moreHeading)}</h2>
      <ul>${others.map(o => `<li class="r${o.region}"><a href="../${o.slug}/">${moon(c, o.region, 28, `m${o.region}`)}<span class="more-name">${esc(words(lang, o.name))}</span><span class="more-count">${esc(ui.unitCount(trackUnits(c, o).length))}</span></a></li>`).join('')}</ul>
    </nav>

    <section class="final" aria-labelledby="final-h">
      ${moon(c, cert.region, 120, 'f')}
      <h2 id="final-h">${esc(ui.finalHeading)}</h2>
      <p class="cta-row"><a class="cta" href="${app}"><span>${nb(copy.cta)}</span></a><span class="cta-note">${esc(ui.ctaNote)}</span></p>
    </section>
  </main>
  <footer class="foot">
    <p>${nb(words(lang, ui.footer(cert.marks)))}</p>
    <p><a href="../../legal.html">${esc(ui.legal)}</a> · <a href="../../${other}/${cert.slug}/" hreflang="${other}" lang="${other}">${esc(ui.other)}</a> · <span class="nb" dir="ltr">© 2026 Sahar Halili</span></p>
  </footer>
  <script defer src="../../landing.js?v=${landingV}" data-shell="../../shell.js?v=${versionOf('shell.js', read('course-start.js'))}"></script>
</body>
</html>
`;
}

// The share image: the page's region, its moon and its heading, at 1200 by 630.
function ogPage(c, cert, lang) {
  const ui = words(lang, UI[lang]), copy = words(lang, cert[lang]);
  const fonts = read('fonts.css').replace(/url\(fonts\/([\w-]+\.woff2)\)/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(ROOT, 'fonts', f)).toString('base64')})`);
  return `<!DOCTYPE html>
<html lang="${lang}" dir="${lang === 'he' ? 'rtl' : 'ltr'}">
<head><meta charset="utf-8"><style>${fonts}
${regionStyle(c, [cert.region]).replace(/<\/?style>/g, '').replace(`.r${cert.region}{`, ':root{')}
html, body { margin: 0; }
body { position: relative; width: 1200px; height: 630px; overflow: hidden; background: var(--ground); color: #f5f8ff; font-family: Rubik, sans-serif; -webkit-font-smoothing: antialiased; }
.sky { position: absolute; inset: 0; width: 1200px; height: 630px; }
.land { position: absolute; inset: auto 0 0; width: 1200px; height: 250px; }
.fade { position: absolute; inset: auto 0 0; height: 150px; background: linear-gradient(to top, var(--ground) 15%, transparent); }
.copy { position: absolute; top: 58px; inset-inline-start: 76px; width: 640px; }
.brand { display: flex; align-items: center; gap: 14px; font: 400 30px 'Secular One', Rubik, sans-serif; }
.mark { display: grid; place-items: center; width: 62px; height: 48px; border: 3px solid #ffffff66; border-radius: 14px; background: #00000040; font: 700 21px 'JetBrains Mono', monospace; }
h1 { margin: 64px 0 0; font: 400 ${copy.h1.length > 34 ? 68 : copy.h1.length > 24 ? 72 : 80}px/1.04 'Secular One', Rubik, sans-serif; text-wrap: balance; }
.note { display: inline-block; margin-top: 30px; padding: 12px 22px; border-radius: 12px; background: var(--accent); color: #0a0d1a; font: 400 28px 'Secular One', Rubik, sans-serif; }
.nb { white-space: nowrap; }
</style></head>
<body>
  ${sky(c, cert.region, lang).replace('class="sky"', 'class="sky" width="1200" height="630"')}
  ${land(c, cert.region)}
  <div class="fade"></div>
  <div class="copy">
    <div class="brand"><span class="mark" dir="ltr">$_</span><span>Linux Master</span></div>
    <h1>${nb(copy.h1)}</h1>
    <p class="note">${esc(ui.ctaNote)}</p>
  </div>
</body>
</html>`;
}

// Everything the build writes, as file name and text. The landing test compares it with what is committed.
function build() {
  const c = loadCourse();
  // Names the terminal should call unavailable rather than misspelled: what the simulator runs, what the course teaches,
  // and the real commands the app knows.
  const known = [...new Set([
    ...Object.keys(vm.runInContext('COMMANDS', c.ctx)),
    ...c.COURSE.flatMap(u => (u.lessons || []).flatMap(l => l.exercises.filter(e => e.type === 'teach').flatMap(e => String(e.cmd || '').split(/\s+/)))),
    ...read('app.js').match(/const REAL_COMMANDS = new Set\('([^']+)'/)[1].split(' '),
  ].filter(n => /^[a-z][\w.+-]*$/.test(n)))].sort();
  const landingV = crypto.createHash('sha1').update(read('landing.css') + read('landing.js')).digest('hex').slice(0, 8);
  const files = new Map();
  for (const cert of CERTS) for (const lang of LANGS) files.set(`${lang}/${cert.slug}/index.html`, page(c, cert, lang, known, landingV).replace(/[ \t]+$/gm, ''));

  const urls = [SITE, `${SITE}legal.html`, ...CERTS.flatMap(cert => LANGS.map(lang => pageUrl(lang, cert.slug)))];
  files.set('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  files.set('robots.txt', `User-agent: *\nAllow: /\n\nSitemap: ${SITE}sitemap.xml\n`);

  // index.html keeps its own address in step with SITE. Its canonical link also folds ?track= links into one page.
  const canonical = `<link rel="canonical" href="${SITE}">`, index = read('index.html');
  files.set('index.html', (index.includes('<link rel="canonical"') ? index.replace(/<link rel="canonical" href="[^"]*">/, canonical) : index.replace(/(<meta name="description" content="[^"]*">)/, `$1\n  ${canonical}`))
    .replace(/(<meta property="og:url" content=")[^"]*(">)/, `$1${SITE}$2`)
    .replace(/(<meta property="og:image" content=")[^"]*?(og\.jpg">)/, `$1${SITE}$2`));
  return { course: c, files };
}

async function renderOg(c) {
  const { chromium } = require('@playwright/test');
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  fs.mkdirSync(path.join(ROOT, 'og'), { recursive: true });
  const written = [];
  for (const cert of CERTS) for (const lang of LANGS) {
    await page.setContent(ogPage(c, cert, lang), { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const file = `og/${cert.slug}-${lang}.jpg`;
    await page.screenshot({ path: path.join(ROOT, file), type: 'jpeg', quality: 82 });
    written.push(file);
  }
  await browser.close();
  return written;
}

if (require.main === module) {
  const { course, files } = build();
  const written = [];
  for (const [file, text] of files) {
    if (fs.existsSync(path.join(ROOT, file)) && read(file) === text) continue;
    fs.mkdirSync(path.dirname(path.join(ROOT, file)), { recursive: true });
    fs.writeFileSync(path.join(ROOT, file), text);
    written.push(file);
  }
  (process.argv.includes('--og') ? renderOg(course) : Promise.resolve([])).then(images => console.log([...written, ...images].join('\n') || 'Everything is current.'));
}

module.exports = { build, ROOT };
