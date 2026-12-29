/* ================= Lesson ================= */
const shot = (cmd, r, o) => `<div class="paper"><div class="cmdl ${o && o.keys ? 'keys' : ''}"><code>${esc(cmd)}</code></div>${r ? `<pre>${r}</pre>` : ''}</div>`;
function workedHTML(w) {
  const res = LESSONS.runWorked(freshShell(), w);
  return `<div class="panel worked"><p class="goal">${w.goal}</p><ol>${w.steps.map((st, i) => `<li><div class="say">${st.say}</div>${shot(st.cmd, fmtOut(res[i].out, res[i].err), st)}</li>`).join('')}</ol></div>`;
}
// Commands from the lesson, each with what it prints. Nothing to run here: the labs are for that.
function moreHTML(ex) { return `<div class="panel more">${ex.map(e => { const r = freshShell().run(e.c); return `<div><p>${esc(e.n || '')}</p>${shot(e.c, fmtOut(r.out, r.err))}</div>`; }).join('')}</div>`; }
function quickCheck(host, qs) {
  host.innerHTML = qs.map((q, i) => `<div class="panel q" data-i="${i}"><p>${esc(q.q)}</p><div class="opts">${q.o.map((o, j) => `<button class="opt" data-j="${j}"><i>${'ABCDE'[j]}</i><span>${esc(o)}</span></button>`).join('')}</div><p class="ans" aria-live="polite" hidden></p></div>`).join('');
  host.onclick = e => {
    const b = e.target.closest('.opt'); if (!b || b.disabled) return;
    const box = b.closest('.q'), q = qs[+box.dataset.i], ok = +b.dataset.j === q.a, a = $('.ans', box);
    $$('.opt', box).forEach((x, k) => { x.disabled = true; if (k === q.a) x.classList.add('right'); }); if (!ok) b.classList.add('wrong');
    a.hidden = false; a.innerHTML = `<b>${ok ? 'Correct.' : 'Not quite.'}</b> ${esc(q.e)}`; markActive();
  };
}
function vChapter(m, r) {
  const c = CH.find(x => x.id === r.a) || CH[0], s = c.sections.find(x => x.id === r.b), mine = ALL.filter(x => x.c === c), lastL = mine[mine.length - 1], nc = ALL[ALL.indexOf(lastL) + 1];
  if (s) return vLesson(m, c, s);
  m.innerHTML = `<div class="page"><p class="crumb">${weekName(lastL.w)}, ${esc(c.title)}</p><h1>Quiz: ${esc(c.title)}</h1><p class="lede">${c.quiz.length} questions. Each answer comes with its reason.</p><div class="quiz" id="quizHost"></div></div>`;
  buildQuiz($('#quizHost'), c.quiz, res => { prog.quiz[c.id] = res; save(); renderSide(); }, c.title);
  setFoot({ go: lastL.go, t: lastL.s.h }, nc ? { go: nc.go, t: nc.s.h } : { go: 'bank', t: 'Question bank' });
}
function vLesson(m, c, s) {
  const at = ALL.findIndex(x => x.s === s && x.c === c), me = ALL[at], prev = ALL[at - 1], top = topicsOf(me.w).find(p => p.lessons.includes(me)), i = top.lessons.indexOf(me), end = top.quiz && i === top.lessons.length - 1, next = ALL[at + 1], first = ALL.find(x => x.c === c) === me, pics = window.VISUALS.listFor(c.id + '/' + s.id), st = SETS.find(x => x.id === c.id);
  const parts = [['picture', 'See it', pics.length], ['notes', 'Notes', true], ['example', 'Worked example', s.worked], ['more', 'More commands', s.ex && s.ex.length], ['mistakes', 'Common mistakes', s.traps && s.traps.length], ['check', 'Check yourself', s.checks && s.checks.length], ['commands', 'Command list', s.cmds && s.cmds.length], ['labs', 'Labs', st]].filter(p => p[2]);
  const sec = (id, body) => { const p = parts.find(x => x[0] === id); return p ? `<section class="sec" id="s-${id}">${id === 'notes' ? '' : `<h2>${p[1]}</h2>`}${body()}</section>` : ''; };
  m.innerHTML = `<header class="cover lead"><div class="wrap"><div class="lead-l">
      <ol class="steps noprint" aria-label="Lessons in ${esc(top.t)}">${top.lessons.map(x => `<li class="${lessonDone(x) ? 'done' : ''} ${x === me ? 'on' : ''}"><a href="#/${x.go}" title="${esc(x.s.h)}"${x === me ? ' aria-current="page"' : ''}><span class="sr">${esc(x.s.h)}</span></a></li>`).join('')}</ol>
      <p class="crumb">Lesson ${i + 1} of ${top.lessons.length}</p><h1>${esc(s.h)}</h1><p class="lede">${s.sum || ''}</p></div>
      ${s.picture ? `<div class="alike"><h2>Think of it like this</h2><p>${s.picture}</p></div>` : ''}</div></header>
<div class="wrap lessonwrap"><article class="page lesson">
      ${sec('picture', () => pics.map((_, k) => `<figure class="vis" data-v="${k}"></figure>`).join(''))}
      ${sec('notes', () => `<div class="prose">${s.html || ''}</div>`)}
      ${sec('example', () => workedHTML(s.worked))}
      ${sec('more', () => moreHTML(s.ex))}
      ${sec('mistakes', () => `<ul class="traps panel">${s.traps.map(t => `<li>${t.bad ? `<div class="bg"><span class="bad"><span class="sr">Wrong: </span><code>${esc(t.bad)}</code></span>${t.good ? `<span class="good"><span class="sr">Right: </span><code>${esc(t.good)}</code></span>` : ''}</div>` : ''}<p>${t.why}</p></li>`).join('')}</ul>`)}
      ${s.take ? `<section class="take" aria-label="In one line"><p>In one line</p><p>${s.take}</p></section>` : ''}
      ${sec('check', () => '<div id="checkHost"></div>')}
      ${sec('commands', () => `<div class="panel"><table class="t cmdt">${s.cmds.map(k => `<tr><td><code>${esc(k[0])}</code></td><td>${esc(k[1])}</td></tr>`).join('')}</table></div>`)}
      ${st ? `<section class="panel cta" id="s-labs"><div><h2>Now do it yourself</h2><p>${st.labs.length} ${st.labs.length === 1 ? 'lab' : 'labs'} on ${esc(c.title)}, in a terminal that checks your work.</p></div><div class="row"><a class="btn" href="#/labs/${c.id}">Open the labs</a><a class="plain" href="#/cards">Flashcards</a></div></section>` : ''}
      <p><label class="chk"><input type="checkbox" id="lesDone" ${lessonDone(ALL[at]) ? 'checked' : ''}> I have finished this lesson</label></p>
    </article><nav class="toc" aria-label="On this page"><h2>On this page</h2>${parts.map(p => `<button type="button" data-sec="${p[0]}">${p[1]}</button>`).join('')}</nav></div>`;
  $$('.vis', m).forEach(f => window.VISUALS.mount(f, pics[+f.dataset.v], freshShell));
  const mark = on => { LESSONS.markLesson(prog, c, s, on); save(); $('#lesDone').checked = on; renderSide(); };
  $('#lesDone').onchange = e => mark(e.target.checked);
  if ($('#checkHost')) quickCheck($('#checkHost'), s.checks);
  const cin = $('#cidrIn'); if (cin) { const upd = () => { $('#cidrOut').textContent = cidr(cin.value); }; cin.oninput = upd; upd(); }
  $$('[data-go]', m).forEach(a => a.onclick = e => { e.preventDefault(); go(a.dataset.go.replace(':', '/')); });
  setFoot(prev ? { go: prev.go, t: prev.s.h } : { go: 'home', t: 'Home' }, end ? { go: `ch/${c.id}/quiz`, t: 'Quiz: ' + c.title } : next ? { go: next.go, t: next.s.h } : { go: 'labs', t: 'Labs' });
  $('#foot .nx').onclick = () => { if (!lessonDone(ALL[at])) { LESSONS.markLesson(prog, c, s, true); save(); } };
  if (first) chapterSummary($('.lesson', m), c);
  // the outline marks the part being read
  const secs = parts.map(p => $('#s-' + p[0])), tocs = $$('.toc button', m);
  tocs.forEach((b, k) => b.onclick = () => secs[k].scrollIntoView());
  const watch = () => { const line = innerHeight * .3; let k = 0; secs.forEach((x, j) => { if (x.getBoundingClientRect().top <= line) k = j; }); if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) k = secs.length - 1; tocs.forEach((b, j) => b.classList.toggle('on', j === k)); };
  window.addEventListener('scroll', watch, { passive: true }); spy = () => window.removeEventListener('scroll', watch); watch();
}
