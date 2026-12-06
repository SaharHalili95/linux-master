// Fills the app's web folder with exactly the files the website publishes, read from the Pages workflow, so the app
// and the site never drift apart when a file is added.
const fs = require('fs');
const path = require('path');

const TAG = '<script src="native.js"></script>';
const hidden = src => path.basename(src).startsWith('.');

function deployed(root) {
  const yml = fs.readFileSync(path.join(root, '.github/workflows/pages.yml'), 'utf8');
  const list = [...yml.matchAll(/^\s*cp (?:-r )?(.*) _site\/$/gm)].flatMap(m => m[1].split(/\s+/));
  if (!list.includes('index.html')) throw new Error('pages.yml: the list of published files was not found');
  return list;
}

function buildWeb({ root = path.join(__dirname, '..'), out = path.join(__dirname, 'www') } = {}) {
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  // Every file is already inside the app, so the service worker has nothing to keep, and without it none is registered.
  const files = deployed(root).filter(f => f !== 'sw.js');
  for (const f of files) fs.cpSync(path.join(root, f), path.join(out, f), { recursive: true, filter: src => !hidden(src) });
  fs.copyFileSync(path.join(__dirname, 'native.js'), path.join(out, 'native.js'));
  for (const page of ['index.html', 'legal.html']) {
    const file = path.join(out, page), html = fs.readFileSync(file, 'utf8');
    if (html.includes('native.js') || html.split('</body>').length !== 2) throw new Error(`${page}: cannot add native.js before </body>`);
    fs.writeFileSync(file, html.replace('</body>', `${TAG}</body>`));
  }
  return { files: [...files, 'native.js'] };
}

module.exports = { buildWeb };
if (require.main === module) console.log(`www: ${buildWeb().files.length} entries`);
