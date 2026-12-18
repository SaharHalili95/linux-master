// Browsers and the service worker keep each asset by its URL. So when an asset's content changes, its ?v= must
// change too, to a version the base branch never served, or some devices keep the old copy under that URL.
// Two branches that both bump a file to the same next number merge without a conflict, which hides the clash.
// Usage: node versions.js <base>   (CI passes the PR's base branch, or HEAD~1 on main)
const { execFileSync } = require('child_process');
const path = require('path');

const REFERRERS = ['index.html', 'legal.html', 'sw.js', 'course-start.js', 'classic/index.html', 'app.js'];
const STATIC = /([\w./-]+\.(?:js|css|png|json|webmanifest))\?v=(\w+)/g;
// app.js loads the trivia data by name: ['content', 'content.en'].map(name => ... `data/${name}.js?v=N`).
const BY_NAME = /\[([^\]]*)\]\.map\(name =>[^`]*`data\/\$\{name\}\.js\?v=(\w+)`/g;
const HEADER = /^(\+\+\+|---) (a\/|b\/|\/dev\/null)/;

function refs(text, from) {
  const out = [...text.matchAll(STATIC)].map(m => ({ file: path.posix.join(path.posix.dirname(from), m[1]), v: m[2] }));
  for (const m of text.matchAll(BY_NAME)) for (const name of m[1].match(/[\w.]+/g) || []) out.push({ file: `data/${name}.js`, v: m[2] });
  return out;
}

function check(root, base, head = 'HEAD') {
  const git = (...args) => execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const show = (ref, file) => { try { return git('show', `${ref}:${file}`); } catch { return ''; } };
  const blob = (ref, file) => { try { return git('rev-parse', `${ref}:${file}`).trim(); } catch { return ''; } };
  const collect = (map, list) => { for (const { file, v } of list) (map.get(file) || map.set(file, new Set()).get(file)).add(v); };
  const served = new Map(), before = new Map(), now = new Map();
  for (const from of REFERRERS) {
    // The base branch's own line of history, with what each merge changed, since a merge can bump a version too.
    const log = git('log', '-p', '--first-parent', '--diff-merges=first-parent', '--format=', '-G[?]v=', base, '--', from);
    for (const line of log.split('\n')) if (/^[-+]/.test(line) && !HEADER.test(line)) collect(served, refs(line, from));
    collect(before, refs(show(base, from), from));
    collect(now, refs(show(head, from), from));
  }
  const problems = [];
  for (const [file, versions] of now) {
    if (versions.size > 1) problems.push(`${file} is loaded as ${[...versions].map(v => `?v=${v}`).join(' and ')}. Give it one version.`);
    if (blob(head, file) === blob(base, file)) continue;
    for (const v of versions) {
      if (before.get(file)?.has(v)) problems.push(`${file} changed, but still has ?v=${v}. Give it a new version.`);
      else if (served.get(file)?.has(v)) problems.push(`${file} changed and has ?v=${v}, which ${base} already served. Pick a version it never used.`);
    }
  }
  return problems;
}

if (require.main === module) {
  const base = process.argv[2];
  if (!base) { console.error('Usage: node versions.js <base>'); process.exit(2); }
  const problems = check(path.join(__dirname, '..'), base);
  for (const problem of problems) console.log(problem);
  console.log(problems.length ? `${problems.length} asset version problem(s) against ${base}` : `Asset versions are fine against ${base}`);
  process.exit(problems.length ? 1 : 0);
}

module.exports = { check };
