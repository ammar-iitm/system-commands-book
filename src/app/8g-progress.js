/* ================= Progress =================
   Everything here is read from what the other pages save on this device (localStorage, names starting with nl2026:).
   Nothing is sent anywhere, so a file is the way to take it to another device. */
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
// The last sixteen weeks, one column a week, Monday on top.
function dayGrid() {
  const now = new Date(), first = new Date(now), cells = []; first.setDate(now.getDate() - (now.getDay() + 6) % 7 - 15 * 7);
  // a streak from before the days were kept still counts
  const known = { ...days }; if (streak && streak.last) for (let i = 0; i < (streak.n || streak.count || 1); i++) { const d = new Date(streak.last + 'T12:00'); d.setDate(d.getDate() - i); known[iso(d)] = 1; }
  for (const d = new Date(first); iso(d) <= iso(now); d.setDate(d.getDate() + 1)) cells.push(`<i class="${known[iso(d)] ? 'on' : ''} ${iso(d) === iso(now) ? 'now' : ''}" title="${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long' })}${known[iso(d)] ? ', studied' : ''}"></i>`);
  return { n: Object.keys(known).length, html: `<div class="days" role="img" aria-label="${many(Object.keys(known).length, 'day')} with something done">${cells.join('')}</div>` };
}
function vProgress(m) {
  const labs = SETS.flatMap(s => s.labs), b = bank(), read = ALL.filter(lessonDone).length, nx = nextLesson(), d = dayGrid(), run = G.streakNow(streak, todayISO());
  const rows = [['lessons', 'Lessons read', read, ALL.length], ['labs', 'Labs solved', labs.filter(solved).length, labs.length], ['bank', 'Exam questions done', doneIn(b.all), b.all.length]], begun = rows.some(r => r[2]);
  m.innerHTML = cover('Progress', !begun ? 'Nothing here yet. Read one lesson, and this page starts to fill.' : nx ? `Next is “${esc(nx.s.h)}”, in ${weekName(nx.w).toLowerCase()}.` : 'Every lesson is read. Now the labs and the exam questions.', '', `<div class="row"><a class="btn" href="#/${nx ? nx.go : 'bank'}">${begun ? 'Continue' : 'Start with the first lesson'}${ICON('right')}</a></div>`) + `<div class="wrap page prog">
    <section aria-label="Overall"><ul class="three">${rows.map(([go, t, n, of]) => `<li><a href="#/${go}"><i class="fillbar" style="width:${n / of * 100}%"></i><b>${n}</b><span>${t}<small>of ${of}</small></span></a></li>`).join('')}</ul></section>
    <section><h2>Week by week</h2><p class="sub">One line for every lesson. A full line is a lesson you have read.</p><ol class="wkprog">${WEEKS.map(w => { const own = ALL.filter(x => x.w === w), n = own.filter(lessonDone).length, bw = b.weeks.find(x => x.n === w.n), q = bw ? doneIn(bw.qs) : 0; return `<li><span class="n">${w.n}</span><div><b>${esc(w.t)}</b><p class="ticks">${own.map(x => `<a class="${lessonDone(x) ? 'done' : ''}" href="#/${x.go}" title="${esc(x.s.h)}${lessonDone(x) ? ', read' : ''}"><span class="sr">${esc(x.s.h)}</span></a>`).join('')}</p></div><small>${n} of ${own.length}${q ? `<br>${many(q, 'exam question')}` : ''}</small></li>`; }).join('')}</ol></section>
    <section><h2>Days you studied</h2><p class="sub">${d.n ? `${many(d.n, 'day')} so far${run > 1 ? `, ${run} of them in a row` : ''}.` : 'A day fills when you read, solve or answer something.'} The last sixteen weeks:</p>${d.html}</section>
    <section><h2>Your keyboard</h2><p class="sub">Every key is a badge. Finish a chapter and its key lights up.</p>${keyboardHTML()}</section>
    <section class="keep"><h2>Saved on this device</h2><p>Your progress stays in this browser and is not sent anywhere. It is lost if you clear the data of this site, so keep a copy now and then. With the same file you can go on studying on another device.</p>
      <div class="row"><button type="button" class="btn ghost" id="pgSave">Download a copy</button><button type="button" class="btn ghost" id="pgLoad">Open a copy</button><button type="button" class="link" id="pgWipe">Start from zero</button><input type="file" id="pgFile" accept=".json,application/json" hidden></div><p id="pgSay" role="status"></p></section></div>`;
  wireKeyboard(m);
  const say = t => { $('#pgSay').textContent = t; }, mine = () => Object.keys(localStorage).filter(k => k.startsWith('nl2026:'));
  $('#pgSave').onclick = () => {
    const file = { app: 'system-commands-book', saved: todayISO(), data: Object.fromEntries(mine().map(k => [k, localStorage.getItem(k)])) }, a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(file)], { type: 'application/json' })); a.download = `system-commands-progress-${todayISO()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e3); say('Saved to your downloads.');
  };
  $('#pgLoad').onclick = () => $('#pgFile').click();
  $('#pgFile').onchange = async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return; const got = readCopy(await f.text());
    if (!got) return say('This is not a copy made by this book. Choose the file named system-commands-progress.');
    sure('Use this copy?', `It is from ${esc(got.saved)}. It replaces the progress on this device.`, 'Use the copy', 'Cancel', () => { mine().forEach(k => localStorage.removeItem(k)); Object.entries(got.data).forEach(([k, v]) => localStorage.setItem(k, v)); location.reload(); });
  };
  $('#pgWipe').onclick = () => sure('Start from zero?', 'Lessons, labs, answers, badges and settings on this device are removed. This cannot be undone.', 'Remove everything', 'Cancel', () => { mine().forEach(k => localStorage.removeItem(k)); location.reload(); });
}
// A copy is only used when every entry in it is one of ours and can be read.
function readCopy(text) {
  try {
    const f = JSON.parse(text); if (f.app !== 'system-commands-book' || !f.data || !/^\d{4}-\d\d-\d\d$/.test(f.saved)) return null;
    return Object.entries(f.data).every(([k, v]) => k.startsWith('nl2026:') && typeof v === 'string' && JSON.parse(v) !== undefined) ? f : null;
  } catch (e) { return null; }
}
