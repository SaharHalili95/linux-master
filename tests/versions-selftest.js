// node --test versions-selftest.js: the asset version check, on a small repository made for each case.
const { test } = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const { check } = require('./versions');

function repo() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'versions-'));
  const git = (...args) => execFileSync('git', ['-C', root, '-c', 'user.name=test', '-c', 'user.email=test@example.com', ...args], { encoding: 'utf8' });
  const write = files => { for (const [file, text] of Object.entries(files)) fs.writeFileSync(path.join(root, file), text); };
  const commit = (files, message) => { write(files); git('add', '-A'); git('commit', '-q', '-m', message); };
  git('init', '-q', '-b', 'main');
  return { root, git, write, commit };
}
const page = v => `<script src="app.js?v=${v}"></script>\n`;

test('a changed asset with a new version passes', () => {
  const r = repo();
  r.commit({ 'index.html': page('p1'), 'app.js': 'one' }, 'base');
  r.git('branch', 'base');
  r.commit({ 'index.html': page('p2'), 'app.js': 'two' }, 'change');
  assert.deepStrictEqual(check(r.root, 'base'), []);
});

test('a changed asset that keeps its version fails', () => {
  const r = repo();
  r.commit({ 'index.html': page('p1'), 'app.js': 'one' }, 'base');
  r.git('branch', 'base');
  r.commit({ 'app.js': 'two' }, 'change');
  assert.deepStrictEqual(check(r.root, 'base'), ['app.js changed, but still has ?v=p1. Give it a new version.']);
});

test('a version the base branch served before fails', () => {
  const r = repo();
  r.commit({ 'index.html': page('p1'), 'app.js': 'one' }, 'first');
  r.commit({ 'index.html': page('p2'), 'app.js': 'two' }, 'second');
  r.git('branch', 'base');
  r.commit({ 'index.html': page('p1'), 'app.js': 'three' }, 'change');
  assert.deepStrictEqual(check(r.root, 'base'), ['app.js changed and has ?v=p1, which base already served. Pick a version it never used.']);
});

// Main moves by merges, so what it served is what each merge changed on main, not every commit on every branch.
function mergeSide(r, side, files, versionOnMerge) {
  r.git('checkout', '-q', '-b', side);
  r.commit(files, `${side} change`);
  r.git('checkout', '-q', 'main');
  r.git('merge', '-q', '--no-ff', '--no-commit', side);
  if (versionOnMerge) r.write({ 'index.html': page(versionOnMerge) });
  r.git('commit', '-q', '-am', `merge ${side}`);
}

test('a version main only ever got from a merge counts as served', () => {
  const r = repo();
  r.commit({ 'index.html': page('p1'), 'app.js': 'one' }, 'first');
  mergeSide(r, 'a', { 'app.js': 'two' }, 'p2');
  mergeSide(r, 'b', { 'app.js': 'three' }, 'p3');
  r.git('branch', 'base');
  r.commit({ 'index.html': page('p2'), 'app.js': 'four' }, 'change');
  assert.deepStrictEqual(check(r.root, 'base'), ['app.js changed and has ?v=p2, which base already served. Pick a version it never used.']);
});

test('a version a merged branch used and then renumbered was never served, so it is free', () => {
  const r = repo();
  r.commit({ 'index.html': page('p1'), 'app.js': 'one' }, 'first');
  r.git('checkout', '-q', '-b', 'side');
  r.commit({ 'index.html': page('p2'), 'app.js': 'two' }, 'side takes p2');
  r.commit({ 'index.html': page('p3') }, 'side renumbers to p3');
  r.git('checkout', '-q', 'main');
  r.git('merge', '-q', '--no-ff', '--no-edit', 'side');
  r.git('branch', 'base');
  r.commit({ 'index.html': page('p2'), 'app.js': 'three' }, 'change');
  assert.deepStrictEqual(check(r.root, 'base'), []);
});

test('one asset loaded with two versions fails', () => {
  const r = repo();
  r.commit({ 'index.html': page('p1'), 'sw.js': "const FILES = ['./app.js?v=p1'];\n", 'app.js': 'one' }, 'base');
  r.git('branch', 'base');
  r.commit({ 'index.html': page('p2'), 'sw.js': "const FILES = ['./app.js?v=p3'];\n", 'app.js': 'two' }, 'change');
  assert.deepStrictEqual(check(r.root, 'base'), ['app.js is loaded as ?v=p2 and ?v=p3. Give it one version.']);
});

test('the trivia data that app.js loads by name is checked too', () => {
  const r = repo();
  fs.mkdirSync(path.join(r.root, 'data'));
  const trivia = v => "load(['content', 'content.en'].map(name => script(`data/${name}.js?v=" + v + '`)));\n';
  r.commit({ 'app.js': trivia(31), 'data/content.js': 'one', 'data/content.en.js': 'one' }, 'base');
  r.git('branch', 'base');
  r.commit({ 'data/content.en.js': 'two' }, 'change');
  assert.deepStrictEqual(check(r.root, 'base'), ['data/content.en.js changed, but still has ?v=31. Give it a new version.']);
});
