/* global S, coachDay, isCommand */
// Anonymous counts of how each exercise goes, so the lessons that trip learners up can be made clearer.
// Nothing here tells learners apart: no id, no name, no time of day, and a wrong command only when it is plainly one.
// The publish workflow fills in the address and the public key; until then nothing is counted or sent.
const LEARN_DATA = { url: '', key: '' };
const LEARN_KEY = 'linux-master-learn-data';
const LEARN_FIELDS = ['tries', 'right', 'typo', 'forgot', 'wrong', 'helped'];
const learnOn = () => !!(LEARN_DATA.url && LEARN_DATA.key && S.shareData !== false);
function learnBox() {
  try { const b = JSON.parse(localStorage.getItem(LEARN_KEY) || '{}'); if (b && typeof b.days === 'object' && b.days) return b; } catch { /* a broken box starts over */ }
  return { days: {} };
}
function learnKeep(b) { try { localStorage.setItem(LEARN_KEY, JSON.stringify(b)); } catch { /* private mode: nothing is kept */ } }
// A wrong command is kept only when it is short, plain ASCII, starts with a real command and holds no address or
// long number, so a name, an email or a phone number typed by mistake never leaves the device.
function learnSafeCmd(line) {
  const s = String(line || '').trim().replace(/\s+/g, ' ');
  return s.length <= 60 && /^[\x20-\x7e]+$/.test(s) && !/@|\d{5,}|:\/\//.test(s) && /^[a-z][\w.+-]*$/.test(s.split(' ')[0]) && isCommand(s.split(' ')[0]) ? s : '';
}
function learnCount(ex, r, typed) {
  if (!learnOn() || !ex || ex.type === 'teach' || !/^[\w:.-]{1,40}$/.test(String(ex.uid ?? ''))) return;
  const b = learnBox(), day = (b.days[coachDay()] ||= {}), row = (day[ex.uid] ||= { tries: 0, right: 0, typo: 0, forgot: 0, wrong: 0, helped: 0, cmds: [] });
  row.tries++;
  if (r.ok) row.right++; else row[['typo', 'forgot'].includes(r.kind) ? r.kind : 'wrong']++;
  if (r.helped) row.helped++;
  const cmd = !r.ok && learnSafeCmd(typed);
  if (cmd && row.cmds.length < 3 && !row.cmds.includes(cmd)) row.cmds.push(cmd);
  learnKeep(b);
}
// Days that are over are sent once, together. A day that fails to send waits for the next day, for two weeks at most.
async function learnSend(now = Date.now()) {
  if (!learnOn()) return false;
  const b = learnBox(), today = coachDay(now);
  if (b.tried === today) return false;
  const days = Object.keys(b.days).map(Number).filter(d => d < today);
  for (const d of days) if (d < today - 14) delete b.days[d];
  const send = days.filter(d => b.days[d]);
  if (!send.length) { learnKeep(b); return false; }
  b.tried = today; learnKeep(b);
  const rows = send.flatMap(d => Object.entries(b.days[d]).map(([uid, row]) => ({
    day: new Date(d * 86400000).toISOString().slice(0, 10), uid,
    ...Object.fromEntries(LEARN_FIELDS.map(f => [f, Math.min(200, row[f] | 0)])), cmds: (row.cmds || []).slice(0, 3),
  }))).slice(0, 500);
  try {
    const res = await fetch(`${LEARN_DATA.url}/rest/v1/coach_events`, { method: 'POST', headers: { apikey: LEARN_DATA.key, Authorization: `Bearer ${LEARN_DATA.key}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(rows) });
    if (!res.ok) return false;
  } catch { return false; }
  const after = learnBox(); for (const d of send) delete after.days[d]; learnKeep(after);
  return true;
}
function learnStop() { try { localStorage.removeItem(LEARN_KEY); } catch { /* nothing to clear */ } }
setTimeout(() => learnSend(), 4000);
