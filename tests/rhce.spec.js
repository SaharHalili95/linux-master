// Guards for the RHCE in Ansible units (100-112): YAML and Jinja2 inside Hebrew text, option spellings,
// YAML goals and the lab files. See docs/superpowers/plans/2026-12-06-rhce-ansible.md, "Review Focus".
const { test, expect } = require('./course-loaded');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
// The course as the content test in prototype.spec.js loads it, without a browser.
function course() {
  const parts = fs.readdirSync(path.join(root, 'parts')).sort((a, b) => parseInt(a.slice(1)) - parseInt(b.slice(1))).map(f => `parts/${f}`);
  const recs = fs.readdirSync(path.join(root, 'recorded')).sort().map(f => `recorded/${f}`);
  const src = ['shell.js', 'i18n.js', 'units.js', 'lessons.js', 'recorded.js', ...recs, ...parts].map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
  const ctx = vm.createContext({ localStorage: { getItem: () => null }, location: { search: '' }, URLSearchParams });
  vm.runInContext(`${src}\nthis.out = { COURSE, Shell, lab: typeof p16Lab === 'function' ? p16Lab : null };`, ctx);
  return ctx.out;
}
const rhce = COURSE => COURSE.filter(u => u.unit >= 100 && u.unit <= 112 && !u.exam)
  .flatMap(u => [...u.lessons.flatMap(l => l.exercises), ...u.boss.exercises].map(ex => ({ ...ex, unit: u })));

test('the Ansible project the learner reads is the one the recordings ran @content', () => {
  const { lab } = course();
  test.skip(!lab, 'unit 100 is not written yet');
  const files = new Map(lab().files), dir = path.join(__dirname, 'sandbox/lab/ansible');
  for (const e of fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter(f => f.isFile())) {
    const name = path.relative(dir, path.join(e.parentPath, e.name));
    expect(files.get(`/home/user/ansible/${name}`)?.content, name).toBe(fs.readFileSync(path.join(dir, name), 'utf8'));
  }
});

test('Jinja2 and YAML keys inside Hebrew text stay one left-to-right run @content', async ({ page }) => {
  await page.goto('./');
  const split = await page.evaluate(() => {
    const keys = ['hosts', 'tasks', 'name', 'become', 'vars', 'vars_files', 'handlers', 'notify', 'loop', 'when', 'register', 'block', 'rescue', 'always', 'roles', 'gather_facts', 'state', 'remote_user', 'become_method', 'become_user', 'ignore_errors', 'failed_when', 'changed_when', 'tags', 'collections'];
    const code = new RegExp(`\\{\\{[^}]*\\}\\}|(?<![\\w.-])(?:${keys.join('|')}):(?=\\s|$)`, 'g');
    const texts = [];
    const walk = v => { if (v && typeof v === 'object') { if (typeof v.he === 'string' && 'en' in v) texts.push(v.he); else Object.values(v).forEach(walk); } };
    for (const u of COURSE.filter(x => x.unit >= 100 && x.unit <= 112)) walk([u.lessons, u.boss]);
    const out = [];
    for (const he of texts) {
      const box = document.createElement('div'); box.append(bidi(he));
      const runs = [...box.querySelectorAll('bdi')].map(b => b.textContent);
      for (const [want] of he.matchAll(code)) if (!runs.some(r => r.includes(want))) out.push(`${want} | ${he}`);
    }
    return out;
  });
  expect(split).toEqual([]);
});

test('a scenario that accepts one spelling of an option accepts the other @content', () => {
  const { COURSE } = course();
  const pairs = [['-m stdout', '--mode stdout'], ['-C', '--check'], ['-K', '--ask-become-pass'], ['-J', '--ask-vault-pass'], ['-b', '--become'], ['-e', '--extra-vars']];
  const missing = [];
  for (const ex of rhce(COURSE).filter(e => e.type === 'scenario')) for (const a of ex.accept) for (const [x, y] of pairs) for (const [from, to] of [[x, y], [y, x]]) {
    const re = new RegExp(`(^| )${from.replace(/[.*+?^${}()|[\]\\-]/g, '\\$&')}(?= |$)`);
    if (re.test(a) && !ex.accept.includes(a.replace(re, `$1${to}`))) missing.push(`${ex.unit.unit}: ${a} needs ${a.replace(re, `$1${to}`)}`);
  }
  expect(missing).toEqual([]);
});

test('a goal that checks a YAML file fails when its indentation is lost @content', () => {
  const { COURSE, Shell } = course();
  const weak = [];
  for (const ex of rhce(COURSE).filter(e => e.type === 'terminal')) {
    const fx = ex.fixture || ex.unit.fixture, start = new Shell(fx()), sh = new Shell(fx());
    for (const c of ex.setup || []) { start.run(c); sh.run(c); }
    const log = ex.solve.map(cmd => { const r = sh.run(cmd); return { cmd, out: (r.out + r.err).replace(/\n$/, '') }; });
    for (const [file, f] of sh.files) {
      if (!/\.ya?ml$/.test(file) || f.content === start.files.get(file)?.content || !/^ +\S/m.test(f.content)) continue;
      const kept = f.content; f.content = kept.replace(/^ +/gm, '');
      if (ex.goal(sh, log)) weak.push(`${ex.unit.unit}: ${ex.prompt.en} (${file})`);
      f.content = kept;
    }
  }
  expect(weak).toEqual([]);
});
