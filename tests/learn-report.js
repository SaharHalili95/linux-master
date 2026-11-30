// The nightly learning report: which exercises learners get wrong most, from the anonymous counts sent by
// learn-data.js. It prints Markdown for the run's summary page and never writes to the repository.
const { spawn } = require('child_process');
const path = require('path');

const FIELDS = ['tries', 'right', 'typo', 'forgot', 'wrong', 'helped'];
const pct = (a, b) => `${Math.round((a / Math.max(1, b)) * 100)}%`;
const cell = s => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
const place = uid => { const m = /^(?:u(\d+)-)?L(\d+)\.(\d+)$/.exec(uid); return m ? `יחידה ${m[1] || 1} · שיעור ${+m[2] + 1} · תרגיל ${+m[3] + 1}` : uid; };

// rows: what the table holds. names: exercise id to its prompt. An exercise needs enough tries to be ranked.
function summarize(rows, names = {}, minTries = 10) {
  const by = {}, cmds = {};
  for (const r of rows) {
    const uid = String(r.uid).replace(/^fix:/, ''), e = (by[uid] ||= { uid, cmds: {}, ...Object.fromEntries(FIELDS.map(f => [f, 0])) });
    for (const f of FIELDS) e[f] += r[f] | 0;
    for (const c of r.cmds || []) { e.cmds[c] = (e.cmds[c] || 0) + 1; cmds[c] = (cmds[c] || 0) + 1; }
  }
  const all = Object.values(by), tries = all.reduce((n, e) => n + e.tries, 0), right = all.reduce((n, e) => n + e.right, 0);
  const hard = all.filter(e => e.tries >= minTries).sort((a, b) => (b.tries - b.right) / b.tries - (a.tries - a.right) / a.tries || b.tries - a.tries).slice(0, 25);
  const top = o => Object.entries(o).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const days = new Set(rows.map(r => r.day));
  return [
    '# דוח למידה', '',
    `${days.size} ימים, ${all.length} תרגילים, ${tries} תשובות, ${pct(right, tries)} נכונות.`, '',
    '## התרגילים שהכי קשים', '',
    `רק תרגילים שנענו לפחות ${minTries} פעמים. "שכחו" = כתבו פקודה אחרת, "הקלדה" = טעות כתיב, "עזרה" = פתחו רמז או נתקעו.`, '',
    '| תרגיל | מה נשאל | תשובות | שגויות | שכחו | הקלדה | אחר | עזרה | פקודות שגויות |', '| --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    ...hard.map(e => `| ${place(e.uid)} | ${cell(names[e.uid] || '')} | ${e.tries} | ${pct(e.tries - e.right, e.tries)} | ${e.forgot} | ${e.typo} | ${e.wrong} | ${e.helped} | ${top(e.cmds).slice(0, 3).map(([c]) => `\`${cell(c)}\``).join(' ')} |`),
    ...(hard.length ? [] : ['| עדיין אין מספיק תשובות | | | | | | | | |']), '',
    '## הפקודות השגויות הנפוצות', '',
    ...(top(cmds).length ? top(cmds).slice(0, 15).map(([c, n]) => `- \`${c}\` (${n})`) : ['- אין עדיין']), '',
  ].join('\n');
}

async function fetchRows(url, key, since) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const res = await fetch(`${url}/rest/v1/coach_events?select=day,uid,tries,right,typo,forgot,wrong,helped,cmds&day=gte.${since}&order=id`, { headers: { apikey: key, Authorization: `Bearer ${key}`, Range: `${from}-${from + 999}` } });
    if (!res.ok) throw new Error(`Supabase answered ${res.status}`);
    const page = await res.json(); rows.push(...page);
    if (page.length < 1000) return rows;
  }
}

// The exercise ids are named by loading the course in a browser, so the names always match the current lessons.
async function exerciseNames() {
  const port = 8796, server = spawn('node', [path.join(__dirname, 'serve.js'), String(port)], { stdio: 'ignore' });
  let browser;
  try {
    const { chromium } = require('@playwright/test');
    browser = await chromium.launch(); const page = await browser.newPage();
    for (let i = 0; ; i++) { try { await page.goto(`http://localhost:${port}/`); break; } catch (e) { if (i > 20) throw e; await new Promise(r => setTimeout(r, 250)); } }
    await page.waitForFunction(() => window.courseReady && typeof allExercises === 'function', null, { timeout: 60000 });
    return await page.evaluate(() => Object.fromEntries(allExercises().map(e => [e.uid, [tr(e.prompt) || tr(e.text), e.cmd].filter(Boolean).join(' · ').replace(/[‎‏]/g, '').slice(0, 80)])));
  } catch { return {}; } finally { await browser?.close(); server.kill(); }
}

async function main() {
  const url = process.env.LEARN_DATA_URL, key = process.env.LEARN_DATA_READ_KEY;
  if (!url || !key) { console.log('# דוח למידה\n\nהדוח עוד לא מחובר: חסרים LEARN_DATA_URL ו-LEARN_DATA_READ_KEY.'); return; }
  const since = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
  console.log(summarize(await fetchRows(url, key, since), await exerciseNames()));
}

if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
module.exports = { summarize, exerciseNames };
