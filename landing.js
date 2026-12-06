/* global Shell, ShellUnsupported */
// The live terminal on a certification page. The course's own simulator loads only when the visitor starts typing.
(() => {
  const term = document.querySelector('.term'), dataTag = document.getElementById('term-data');
  if (!term || !dataTag) return;
  const data = JSON.parse(dataTag.textContent), screen = term.querySelector('.term-screen'), form = term.querySelector('.term-input');
  const input = form.querySelector('input'), ps1 = form.querySelector('.ps1'), tries = term.querySelector('.term-try');
  const shellSrc = document.currentScript?.dataset.shell;
  const promptFor = cwd => `user@linux:${cwd.startsWith('/home/user') ? '~' + cwd.slice(10) : cwd}$ `;
  const say = (key, values) => data.says[key].replace(/\{(\w+)\}/g, (_, k) => values[k]);
  let sh, loading;

  const load = () => loading ||= new Promise((done, fail) => {
    const script = document.createElement('script');
    script.src = shellSrc; script.onload = done; script.onerror = fail;
    document.head.append(script);
  }).then(() => { sh = new Shell(data.fixture); for (const cmd of data.setup) sh.run(cmd); });

  const line = (cls, text) => { const el = document.createElement(cls === 'term-out' ? 'pre' : 'div'); el.className = cls; el.textContent = text; return el; };
  function run(cmd) {
    const row = line('term-line', ''), ps = document.createElement('span'), typed = document.createElement('span');
    ps.className = 'ps1'; ps.textContent = promptFor(sh.cwd); typed.className = 'typed'; typed.textContent = cmd;
    row.append(ps, typed); screen.append(row);
    let text;
    try { const r = sh.run(cmd); text = (r.out + r.err).replace(/\n$/, ''); } catch (err) {
      // Anything the simulator can't run, including a command it fails on, gets the app's "not available here" line, never a script error.
      const name = cmd.split(/\s+/)[0], known = err instanceof ShellUnsupported, opt = known && err.message.match(/^option (\S+)$/)?.[1], missing = known && err.message.match(/^command (\S+)$/)?.[1];
      text = opt ? say('unsupportedOpt', { name, opt }) : missing && !data.known.includes(missing) ? `bash: ${missing}: command not found` : say('unsupported', { name });
    }
    if (text) screen.append(line('term-out', text));
    ps1.textContent = promptFor(sh.cwd);
    screen.scrollTop = screen.scrollHeight;
  }

  async function submit(cmd) {
    cmd = cmd.replace(/[“”„]/g, '"').replace(/[‘’]/g, "'").trim();
    if (!cmd) return;
    try { await load(); } catch { loading = null; return; }
    run(cmd);
  }
  form.hidden = false; tries.hidden = false;
  input.addEventListener('focus', () => { load().catch(() => { loading = null; }); }, { once: true });
  form.addEventListener('submit', e => { e.preventDefault(); const cmd = input.value; input.value = ''; submit(cmd); });
  for (const button of tries.querySelectorAll('button')) button.addEventListener('click', () => submit(button.textContent));
})();
