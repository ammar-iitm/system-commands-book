/* ================= Batch 2: streaks, missions, projects ================= */
prog.iv = prog.iv || {};
const CORE = CHAPTERS.filter(c => c.weeks !== 'Bonus');
let streak = store.get('streak', null); const days = store.get('days', {}); // the days on which something was done
const streakHTML = () => { const n = G.streakNow(streak, todayISO()); return `<div class="streakline" id="streakLine">${n ? `<b>${n}</b> day streak · best ${streak.best}` : 'No streak yet. Do one thing today.'}</div>`; };
function markActive() {
  const n = G.streakNext(streak, todayISO()); if (!days[todayISO()]) { days[todayISO()] = 1; store.set('days', days); }
  if (n !== streak) { streak = n; store.set('streak', streak); const el = $('#streakLine'); if (el) el.outerHTML = streakHTML(); }
}
/* ---------- Real-world mini projects ---------- */
const projDone = p => p.steps.every((_, i) => prog.proj[p.id + ':s' + i]) && p.check.every((_, i) => prog.proj[p.id + ':c' + i]);
const projCount = p => p.steps.filter((_, i) => prog.proj[p.id + ':s' + i]).length + p.check.filter((_, i) => prog.proj[p.id + ':c' + i]).length;
function vProjects(m, r) {
  const P = window.PROJECTS, p = P.find(x => x.id === r.a);
  if (!p) {
    m.innerHTML = `<div class="page"><h1>Mini projects</h1>
      <p class="lede">Four guided projects that use what the chapters teach. They run on a real Linux machine (WSL, a virtual machine or a server), so do the risky ones on a test machine.</p>
      <ul class="cards">${P.map(x => card('projects/' + x.id, ICON(x.icon), x.title, `${x.goal} ${x.level}, ${x.time}.${projDone(x) ? ' Done.' : ''}`, projCount(x) / (x.steps.length + x.check.length) * 100)).join('')}</ul>
      <p class="tiny" style="margin-top:16px">New to Linux? Start with <a href="#/start">Install Linux</a> to get a machine to practise on.</p></div>`;
    return;
  }
  const total = p.steps.length + p.check.length, i0 = P.indexOf(p), next = P[i0 + 1];
  m.innerHTML = `<div class="page projpage"><p class="crumb"><a href="#/projects">Mini projects</a>, ${esc(p.level)}, ${esc(p.time)}</p><h1>${esc(p.title)}</h1>
    <p class="lede">${esc(p.goal)}</p><p class="tiny"><b>Skills:</b> ${esc(p.skills)}</p>
    <div class="tipbox"><b>Real machine needed.</b> These commands run on actual Linux (WSL, a VM or a server), not in the labs here. Replace words in CAPITALS such as YOURNAME with your own values.</div>
    <div class="ring"><i id="pjBar" style="width:${Math.round(projCount(p) / total * 100)}%"></i></div><p class="tiny" id="pjProg">${projCount(p)} of ${total} done</p>
    ${p.steps.map((s, i) => `<section class="pstep"><label class="pshead"><input type="checkbox" data-k="s${i}" ${prog.proj[p.id + ':s' + i] ? 'checked' : ''}><span class="psn">${i + 1}</span><b>${esc(s.t)}</b></label><p>${esc(s.why)}</p><div class="codebox"><button class="copy" aria-label="Copy commands">Copy</button><pre>${esc(s.code)}</pre></div></section>`).join('')}
    <h2 class="sh">Done when</h2><ul class="chk">${p.check.map((c, i) => `<li><label><input type="checkbox" data-k="c${i}" ${prog.proj[p.id + ':c' + i] ? 'checked' : ''}><span>${esc(c)}</span></label></li>`).join('')}</ul>
    <div class="row" style="margin-top:18px"><a class="btn ghost" href="#/projects">All projects</a>${next ? `<a class="btn" href="#/projects/${next.id}">Next: ${esc(next.title)}</a>` : ''}</div></div>`;
  $$('input[data-k]', m).forEach(c => c.onchange = () => {
    prog.proj[p.id + ':' + c.dataset.k] = c.checked; save();
    const n = projCount(p); $('#pjProg').textContent = n + ' of ' + total + ' done' + (n === total ? '. Project complete!' : ''); $('#pjBar').style.width = Math.round(n / total * 100) + '%';
  });
}
document.addEventListener('click', e => {
  const b = e.target.closest('button.copy'); if (!b) return;
  const t = $('pre', b.parentElement).textContent, done = ok => { b.textContent = ok ? 'Copied' : 'Select and copy'; setTimeout(() => { b.textContent = 'Copy'; }, 1500); };
  try { navigator.clipboard.writeText(t).then(() => done(true), () => done(false)); } catch (err) { done(false); }
});

/* ---------- Interview prep ---------- */
let ivTopic = 'All', ivSearch = '', ivMode = 'list', ivCur = null, ivShown = false;
const ivKey = i => G.hash(i.q);
function vInterview(m) {
  const IV = window.INTERVIEW, topics = ['All', ...new Set(IV.map(i => i.t))], known = () => IV.filter(i => prog.iv[ivKey(i)]).length;
  const pickNext = () => { const pool = IV.filter(i => (ivTopic === 'All' || i.t === ivTopic) && !prog.iv[ivKey(i)]), all = IV.filter(i => ivTopic === 'All' || i.t === ivTopic); const src = pool.length ? pool : all; ivCur = src[Math.floor(Math.random() * src.length)]; ivShown = false; };
  const head = () => `<div class="page"><h1>Interview prep</h1><p class="lede">${IV.length} Linux questions that come up in DevOps, backend, SRE and campus placement interviews. Read the answer, say it out loud in your own words, then mark it as known.</p>
    <div class="row noprint"><span class="badge ok" id="ivKnown">${known()} of ${IV.length} known</span><button class="btn ${ivMode === 'list' ? '' : 'ghost'}" data-mode="list">Browse</button><button class="btn ${ivMode === 'quiz' ? '' : 'ghost'}" data-mode="quiz">Quiz me</button></div>
    <div class="chips" style="margin:12px 0">${topics.map(t => `<button class="chip2 ${t === ivTopic ? 'on' : ''}" data-t="${esc(t)}">${esc(t)}</button>`).join('')}</div>`;
  const draw = () => {
    let body;
    if (ivMode === 'list') {
      const q = ivSearch.toLowerCase(), list = IV.filter(i => (ivTopic === 'All' || i.t === ivTopic) && (!q || (i.q + ' ' + i.a).toLowerCase().includes(q)));
      body = `<input id="ivSearch" class="ivsearch" type="search" placeholder="Search questions and answers" value="${esc(ivSearch)}" aria-label="Search interview questions">
        <div class="ivlist">${list.map(i => `<details class="ivq ${prog.iv[ivKey(i)] ? 'known' : ''}"><summary><span>${esc(i.q)}</span><em>${esc(i.t)}</em></summary><div class="iva"><p>${esc(i.a)}</p><label class="ivk"><input type="checkbox" data-k="${ivKey(i)}" ${prog.iv[ivKey(i)] ? 'checked' : ''}> I can explain this</label></div></details>`).join('') || '<p class="lede sm">No matches.</p>'}</div>`;
    } else {
      if (!ivCur || (ivTopic !== 'All' && ivCur.t !== ivTopic)) pickNext();
      body = `<div class="q ivcard"><div class="qtop"><span>${esc(ivCur.t)}</span></div><p>${esc(ivCur.q)}</p>
        ${ivShown ? `<div class="iva"><p>${esc(ivCur.a)}</p></div><div class="row"><button class="btn" id="ivYes">I knew it</button><button class="btn ghost" id="ivNo">Still learning</button></div>` : '<div class="row"><button class="btn" id="ivShow">Show answer</button><button class="btn ghost" id="ivSkip">Skip</button></div>'}</div>`;
    }
    m.innerHTML = head() + body + '</div>';
    $$('[data-mode]', m).forEach(b => b.onclick = () => { ivMode = b.dataset.mode; draw(); });
    $$('[data-t]', m).forEach(b => b.onclick = () => { ivTopic = b.dataset.t; if (ivMode === 'quiz') pickNext(); draw(); });
    const s = $('#ivSearch'); if (s) { s.oninput = () => { ivSearch = s.value; const pos = s.selectionStart; draw(); const n = $('#ivSearch'); n.focus(); n.setSelectionRange(pos, pos); }; }
    $$('.ivq input[data-k]', m).forEach(c => c.onchange = () => { prog.iv[c.dataset.k] = c.checked; save(); c.closest('.ivq').classList.toggle('known', c.checked); $('#ivKnown').textContent = known() + ' of ' + IV.length + ' known'; });
    const on = (id, f) => { const b = $(id, m); if (b) b.onclick = f; };
    on('#ivShow', () => { ivShown = true; draw(); }); on('#ivSkip', () => { pickNext(); draw(); });
    on('#ivYes', () => { prog.iv[ivKey(ivCur)] = true; save(); pickNext(); draw(); }); on('#ivNo', () => { pickNext(); draw(); });
  };
  draw();
}

/* ---------- Daily command + question, badges, paths ---------- */
function vDaily(m) {
  const t = todayISO(), cmd = G.dailyCommand(CH, t), q = G.dailyQuestion(CH, t); let d = store.get('daily', {});
  if (d.date !== t) d = { date: t, cmd: false, q: false, pick: null };
  const sv = () => store.set('daily', d), n = G.streakNow(streak, t), done = (d.cmd ? 1 : 0) + (d.q ? 1 : 0);
  m.innerHTML = `<div class="page"><h1>Daily practice</h1>
    <div class="stats"><div><b>${n}</b><span>day streak</span></div><div><b>${streak ? streak.best : 0}</b><span>best streak</span></div><div><b>${streak ? streak.days : 0}</b><span>days practised</span></div><div><b>${done}/2</b><span>done today</span></div></div>
    <p class="lede sm">Any real activity keeps your streak alive: a quiz, a lab, or the two small things below. Two minutes is enough.</p>
    <h2 class="sh">Command of the day</h2><div class="dcard"><code class="dcmd">${esc(cmd.cmd)}</code><p>${esc(cmd.desc)}</p><p class="tiny">From <a href="#/ch/${cmd.chId}">${esc(cmd.ch)}</a></p>
      <div class="row"><button class="btn" id="dTry">Try it in the terminal</button><button class="btn ghost" id="dExp">Explain it</button><button class="btn ${d.cmd ? 'ghost' : ''}" id="dDone">${d.cmd ? '✓ Done' : 'I tried it'}</button></div><div id="dExpBox"></div></div>
    <h2 class="sh">Question of the day</h2><div class="q dcard"><div class="qtop"><span>${esc(q._c)}</span></div><p>${esc(q.q)}</p>${q.code ? `<pre class="qcode">${esc(q.code)}</pre>` : ''}<div class="opts">${q.o.map((o, j) => `<button class="opt" data-j="${j}">${esc(o)}</button>`).join('')}</div><div class="why" hidden></div></div></div>`;
  $('#dTry').onclick = () => setInput(cmd.cmd);
  $('#dExp').onclick = () => { const b = $('#dExpBox'); b.innerHTML = b.innerHTML ? '' : explainHTML(cmd.cmd); };
  $('#dDone').onclick = () => { d.cmd = true; sv(); markActive(); vDaily(m); };
  const lock = j => { $$('.opt', m).forEach((x, k) => { x.disabled = true; if (k === q.a) x.classList.add('right'); if (k === j && j !== q.a) x.classList.add('wrong'); }); const w = $('.why', m); w.hidden = false; w.textContent = (j === q.a ? '✔ ' : '✘ ') + q.e; };
  if (d.q && d.pick !== null) lock(d.pick);
  $$('.opt', m).forEach(b => b.onclick = () => { if (d.q) return; d.q = true; d.pick = +b.dataset.j; sv(); markActive(); lock(d.pick); $$('.stats b', m)[3].textContent = ((d.cmd ? 1 : 0) + 1) + '/2'; });
}
