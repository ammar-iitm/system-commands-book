/* ---------- Exam prep mode ---------- */
let exam = null, examTimer = null;
function vExam(m) {
  clearInterval(examTimer);
  if (exam && !exam.res) return examRun(m);
  if (exam && exam.res) return examResult(m);
  const best = store.get('exam', {});
  m.innerHTML = `<div class="page"><h1>Timed quiz</h1>
    <p class="lede">Questions are drawn evenly from every chapter and the clock runs like a real sitting. You can flag questions and jump around. Answers are revealed only when you submit.</p>
    <div class="xcards">${G.EXAMS.map(x => `<div class="panel xcard"><b>${esc(x.name)}</b><span>${x.n} questions, ${x.mins} minutes. ${esc(x.note)}</span>
      <div class="meta">${best[x.id] ? `<span class="badge ok">best ${best[x.id].pct}%</span>` : '<span class="badge">not attempted</span>'}</div><button class="btn" data-id="${x.id}">Start</button></div>`).join('')}</div>
    <p class="tiny" style="margin-top:18px">Tip: finish the chapter quizzes first, then use the full mock one or two days before your exam. The result screen points you to your weakest chapters.</p></div>`;
  $$('.xcard .btn', m).forEach(b => b.onclick = () => {
    const cfg = G.EXAMS.find(x => x.id === b.dataset.id), qs = G.buildExam(CH, cfg.n, Date.now() & 0xffffffff);
    exam = { cfg, qs, ans: new Array(qs.length).fill(null), flags: {}, i: 0, start: Date.now(), end: Date.now() + cfg.mins * 60000, res: null };
    vExam(m);
  });
}
function examRun(m) {
  const e = exam, N = e.qs.length;
  const submit = (auto) => {
    const left = e.ans.filter(a => a === null).length;
    if (!auto && left && !e.warned) { e.warned = true; const sb = $('#xSub'); sb.textContent = 'Submit anyway (' + left + ' blank)'; return; }
    clearInterval(examTimer); e.res = G.gradeExam(e.qs, e.ans); e.took = Math.min(Date.now(), e.end) - e.start;
    const best = store.get('exam', {}); if (!best[e.cfg.id] || best[e.cfg.id].pct < e.res.pct) best[e.cfg.id] = { pct: e.res.pct, date: todayISO() }; store.set('exam', best); markActive();
    examResult(m);
  };
  const draw = () => {
    e.warned = false; const q = e.qs[e.i], answered = e.ans.filter(a => a !== null).length;
    m.innerHTML = `<div class="page xrun"><div class="xbar"><span class="xt" id="xTimer" aria-live="off">--:--</span><span class="xprog">Answered ${answered} of ${N}</span><button class="btn" id="xSub">Submit</button></div>
      <div class="q"><div class="qtop"><span>Question ${e.i + 1} of ${N}</span><span class="tiny">${esc(q._c)}</span><button class="flagb ${e.flags[e.i] ? 'on' : ''}" id="xFlag" aria-pressed="${!!e.flags[e.i]}">${e.flags[e.i] ? 'Flagged' : 'Flag for review'}</button></div>
        <p>${esc(q.q)}</p>${q.code ? `<pre class="qcode">${esc(q.code)}</pre>` : ''}
        <div class="opts">${q.o.map((o, j) => `<button class="opt ${e.ans[e.i] === j ? 'sel' : ''}" data-j="${j}">${esc(o)}</button>`).join('')}</div>
        <div class="row" style="margin-top:12px"><button class="btn ghost" id="xPrev" ${e.i === 0 ? 'disabled' : ''}>Previous</button><button class="btn ghost" id="xNext" ${e.i === N - 1 ? 'disabled' : ''}>Next</button><button class="btn ghost" id="xClear" ${e.ans[e.i] === null ? 'disabled' : ''}>Clear answer</button></div></div>
      <div class="xgrid" role="navigation" aria-label="Question navigator">${e.qs.map((_, i) => `<button class="xn ${i === e.i ? 'cur' : ''} ${e.ans[i] !== null ? 'ans' : ''} ${e.flags[i] ? 'flg' : ''}" data-i="${i}" aria-label="Question ${i + 1}${e.ans[i] !== null ? ', answered' : ''}${e.flags[i] ? ', flagged' : ''}">${i + 1}</button>`).join('')}</div></div>`;
    $$('.opt', m).forEach(b => b.onclick = () => { e.ans[e.i] = +b.dataset.j; draw(); });
    $('#xPrev').onclick = () => { e.i--; draw(); }; $('#xNext').onclick = () => { e.i++; draw(); };
    $('#xClear').onclick = () => { e.ans[e.i] = null; draw(); }; $('#xFlag').onclick = () => { e.flags[e.i] = !e.flags[e.i]; draw(); };
    $$('.xn', m).forEach(b => b.onclick = () => { e.i = +b.dataset.i; draw(); });
    $('#xSub').onclick = () => submit(false); tick();
  };
  const tick = () => {
    if (route().view !== 'exam') { clearInterval(examTimer); return; }
    const left = e.end - Date.now(), t = $('#xTimer'); if (!t) return;
    if (left <= 0) { submit(true); return; }
    t.textContent = G.fmtTime(left / 1000); t.classList.toggle('low', left < 60000);
  };
  draw(); examTimer = setInterval(tick, 1000);
}
function examResult(m) {
  const e = exam, r = e.res;
  m.innerHTML = `<div class="page"><h1>${esc(e.cfg.name)}</h1>
    <div class="xres"><div class="score">${r.score} / ${r.total}</div><div><b class="xg">${r.pct}%, ${esc(r.grade)}</b><p class="tiny">Time used ${G.fmtTime(e.took / 1000)} of ${e.cfg.mins}:00</p></div></div>
    <div class="row noprint"><button class="btn" id="xShare">Share result</button><button class="btn ghost" id="xNew">New exam</button></div>
    <h2 class="sh">By chapter</h2><div class="xch">${Object.keys(r.byChapter).map(t => { const b = r.byChapter[t], p = Math.round(b.ok / b.total * 100); return `<div class="xcr"><span>${esc(t)}</span><span class="qbar"><i style="width:${p}%"></i></span><span>${b.ok}/${b.total}</span></div>`; }).join('')}</div>
    ${r.weak.length ? `<h2 class="sh">Revise these first</h2><div class="row">${r.weak.map(w => { const c = CH.find(x => x.title === w.t); return `<a class="btn ghost" href="#/ch/${c.id}">${esc(w.t)}</a>`; }).join('')}</div>` : '<p class="lede sm">No weak chapters. Nice work.</p>'}
    <h2 class="sh">Review your answers${r.wrong.length ? ` (${r.wrong.length} to learn from)` : ''}</h2>
    ${r.wrong.length ? r.wrong.map(i => { const q = e.qs[i]; return `<div class="q xrev"><span class="tiny">Question ${i + 1}, ${esc(q._c)}</span><p>${esc(q.q)}</p>${q.code ? `<pre class="qcode">${esc(q.code)}</pre>` : ''}<p class="xyou">Your answer: ${e.ans[i] === null ? '<i>left blank</i>' : esc(q.o[e.ans[i]])}</p><p class="xok">Correct: ${esc(q.o[q.a])}</p><p class="tiny">${esc(q.e)}</p></div>`; }).join('') : '<p class="lede sm">You answered everything correctly.</p>'}</div>`;
  $('#xNew').onclick = () => { exam = null; vExam(m); };
  $('#xShare').onclick = () => shareModal({ title: e.cfg.name + ' (mock exam)', score: r.score, total: r.total });
}
