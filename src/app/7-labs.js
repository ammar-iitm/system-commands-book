/* ================= Labs ================= */
const LABKIT = window.LABKIT;
const labSet = id => SETS.find(s => s.id === id);
const solved = l => prog.lab[l.id] === 'ok';
const freeTerm = { sh: null, log: '', next: '' };
// Anywhere in the site, "open this command" goes to the free terminal with the command typed in, ready for Enter.
function setInput(cmd) { freeTerm.next = cmd; if (route().view === 'labs' && route().a === 'free') render(); else go('labs/free'); }

function labRail() {
  const row = s => `<li class="set"><a href="#/labs/${s.id}" data-go-to="${s.id}">${ICON('folder', 'shut')}${ICON('open', 'open')}<span class="nm">${esc(s.t)}</span><span class="cnt"></span></a></li>`;
  const story = s => s.labs[0].story;
  return `<nav class="sets" aria-label="Labs"><p class="group">Labs</p><ol><li class="set"><a href="#/labs/free" data-go-to="free">${ICON('terminal')}<span class="nm">Free terminal</span></a></li>${SETS.filter(s => !story(s)).map(row).join('')}</ol><p class="group gap">Cases to solve</p><ol>${SETS.filter(story).map(row).join('')}</ol></nav>`;
}
function markLabs(box) {
  $$('.set a', box).forEach(a => { const s = labSet(a.dataset.goTo); a.parentElement.classList.toggle('open', a.classList.contains('on')); a.parentElement.classList.toggle('here', a.classList.contains('on')); if (!s) return; const n = s.labs.filter(solved).length, t = s.labs.length, c = $('.cnt', a); c.textContent = n === t ? '✓' : n ? `${n}/${t}` : t; c.classList.toggle('full', n === t); });
}
function vLabs(m, r) {
  if (r.a === 'free') return vFree(m);
  const st = labSet(r.a); if (st) return vLab(m, st, r);
  const all = SETS.flatMap(s => s.labs), n = all.filter(solved).length, nx = SETS.find(s => !s.labs.every(solved)) || SETS[0];
  const cards = list => `<ul class="cards">${list.map(s => { const k = s.labs.filter(solved).length, t = s.labs.length; return card('labs/' + s.id, s.n === '?' ? ICON('eye') : s.n, s.t, `${t} labs${k ? `, ${k} solved` : ''}`, k / t * 100); }).join('')}</ul>`;
  m.innerHTML = cover('Labs', 'A task on one side, a terminal on the other. Every lab has test cases, like on the course page: public ones you can read, and private ones that run when you submit.', '', `<div class="row"><a class="btn" href="#/labs/${nx.id}">${n ? 'Continue: ' + esc(nx.t) : 'Start with the basics'}${ICON('right')}</a><a class="plain" href="#/labs/free">Just open a terminal</a></div>`) +
    `<div class="wrap page"><section><h2>By chapter</h2>${cards(SETS.filter(s => !s.labs[0].story))}</section><section><h2>Cases to solve</h2><p class="sub">Longer stories. Each one gives you its own files to investigate.</p>${cards(SETS.filter(s => s.labs[0].story))}</section></div>`;
}
function vFree(m) {
  m.innerHTML = '<h1 class="sr">Free terminal</h1><div class="lab free"><div class="tt-host"></div></div>';
  const T = makeTerm($('.tt-host', m), { sh: freeTerm.sh || undefined, hello: freeTerm.log ? '' : 'A simulated Bash with its own files. Nothing here can touch your computer. Try ls, or explain ls -l to have a command explained.' });
  if (freeTerm.log) { $('.tt-log', m).innerHTML = freeTerm.log; }
  freeTerm.sh = T.sh; spy = () => { freeTerm.sh = T.sh; freeTerm.log = $('.tt-log', m) ? $('.tt-log', m).innerHTML : freeTerm.log; };
  if (freeTerm.next) { T.type(freeTerm.next); freeTerm.next = ''; } else if (innerWidth >= 900) T.focus();
  const s = $('.tt-scroll', m); s.scrollTop = s.scrollHeight;
}
const clampSplit = n => Math.min(68, Math.max(28, n));
// The bar between the two sides of a lab or a question. Drag it, use the arrow keys, or double-click to reset.
function wireSplit(m, key = 'split', first = 42) {
  const split = $('.split', m), bar = $('.divider', m), set = (x, keep) => { const v = clampSplit(x); split.style.setProperty('--split', v + '%'); bar.setAttribute('aria-valuenow', Math.round(v)); if (keep) store.set(key, v); };
  set(store.get(key, first));
  bar.onpointerdown = e => { e.preventDefault(); bar.setPointerCapture(e.pointerId); };
  bar.onpointermove = e => { if (!bar.hasPointerCapture(e.pointerId)) return; const b = split.getBoundingClientRect(); set((e.clientX - b.left) / b.width * 100, true); };
  bar.onkeydown = e => { const d = { ArrowLeft: -2, ArrowRight: 2 }[e.key]; if (d) { e.preventDefault(); e.stopPropagation(); set(+bar.getAttribute('aria-valuenow') + d, true); } };
  bar.ondblclick = () => set(first, true);
}
// The numbers of the questions, with an arrow at each end when they do not fit. The mouse wheel moves them too.
const numberBar = (label, items) => `<div class="strip"><button type="button" class="ib" data-move="-1" aria-label="Earlier numbers">${ICON('left')}</button><ol aria-label="${label}">${items}</ol><button type="button" class="ib" data-move="1" aria-label="Later numbers">${ICON('right')}</button></div>`;
function wireBar(m) {
  const strip = $('.strip', m), ol = $('ol', strip), fit = () => strip.classList.toggle('long', ol.scrollWidth > ol.clientWidth + 2); fit(); new ResizeObserver(fit).observe(strip);
  $$('[data-move]', strip).forEach(b => b.onclick = () => ol.scrollBy({ left: b.dataset.move * ol.clientWidth * .8, behavior: 'smooth' }));
  ol.onwheel = e => { if (ol.scrollWidth > ol.clientWidth && !e.shiftKey && !e.deltaX) { e.preventDefault(); ol.scrollLeft += e.deltaY; } };
}
/* One lab. Left: the question, its test cases, and the solution. Right: the terminal, and for longer questions an editor above it. */
function vLab(m, st, r) {
  const n = st.labs.length, firstLeft = st.labs.findIndex(l => !solved(l)), at = Math.min(n - 1, Math.max(0, r.b ? +r.b - 1 || 0 : firstLeft < 0 ? 0 : firstLeft)), l = st.labs[at], si = SETS.indexOf(st);
  const script = l.kind === 'script', mk = freshShell, ready = () => { const s = LABKIT.prepare(mk(), script ? { ...LABKIT.caseLab(l, l.tests[0]), cwd: l.cwd } : l); (l.chain || []).forEach(c => s.exec(c)); return s; };
  const pub = l.tests.filter((_, i) => LABKIT.isPublic(l, i)).length, hid = l.tests.length - pub, counts = `${pub} public${hid ? `, ${hid} private` : ''}`;
  const answer = `<div class="paper">${l.sol.includes('\n') ? `<pre>${esc(l.sol)}</pre>` : `<div class="cmdl"><code>${esc(l.sol)}</code></div>`}</div>`;
  $('#tools').innerHTML = `<span class="strip-n"></span>${CH.some(c => c.id === st.id) ? tl(ALL.find(x => x.c.id === st.id).go, 'book', 'Read the lesson') : ''}${tl('cheat', 'table', 'Cheat sheet')}`; const tally = () => { $('#tools .strip-n').textContent = `${st.labs.filter(solved).length} of ${n} solved`; };
  m.innerHTML = `<div class="lab">${numberBar('Labs in ' + esc(st.t), st.labs.map((x, i) => `<li><a href="#/labs/${st.id}/${i + 1}" class="${solved(x) ? 'ok' : ''} ${i === at ? 'on' : ''}"${i === at ? ' aria-current="page"' : ''} aria-label="Lab ${i + 1}${solved(x) ? ', solved' : ''}" title="${esc(x.t)}">${i + 1}</a></li>`).join(''))}
    <div class="split"><section class="ask" aria-label="Task"><div class="tabs" role="tablist"><button type="button" role="tab" data-tab="tabTask" aria-selected="true">Question</button><button type="button" role="tab" data-tab="tabCases" aria-selected="false">Test cases <span id="caseN">${l.tests.length}</span></button><button type="button" role="tab" data-tab="tabSol" aria-selected="false">Solution</button></div>
        <div id="tabTask" role="tabpanel" aria-label="Question"><p class="labno"><b>Lab ${at + 1}</b> of ${n}</p><h1>${esc(l.t)}</h1>${l.brief ? `<p>${esc(l.brief)}</p>` : ''}<p class="task">${esc(l.task)}</p>${l.code ? `<div class="paper"><div class="cmdl"><code>${esc(l.code)}</code></div></div>` : ''}
          <button type="button" class="casebar" data-tab="tabCases">${ICON('flask')}<span><b>Test cases</b><small></small></span><i></i>${ICON('right')}</button>
          <details><summary>Hint</summary><p>${esc(l.hint)}</p></details>
          <div class="verdict" aria-live="polite"></div></div>
        <div id="tabCases" role="tabpanel" aria-label="Test cases" hidden></div>
        <div id="tabSol" role="tabpanel" aria-label="Solution" hidden></div></section>
      <div class="divider" role="separator" tabindex="0" aria-orientation="vertical" aria-label="Resize the two sides" aria-valuemin="28" aria-valuemax="68"></div>
      <section class="work" aria-label="${script ? 'Your script and terminal' : 'Terminal'}">${script ? `<div class="code${l.one ? ' one' : ''}"><div class="tt-bar"><b>${l.one ? 'Your command' : esc(l.name)}</b><span class="sp"></span><span class="tt-note">${l.one ? 'Ctrl+Enter runs the tests' : 'Saved as you type'}</span></div><textarea id="codeBox" spellcheck="false" autocapitalize="off" aria-label="${l.one ? 'Your command' : 'Your script'}"></textarea></div>` : ''}<div class="tt-host"></div></section></div>
    <div class="labbar">${at || si ? `<a class="btn ghost" href="#/labs/${at ? `${st.id}/${at}` : SETS[si - 1].id}">${ICON('left')}<span>Previous</span></a>` : '<span></span>'}<div class="row"><button type="button" class="btn ghost" id="labTry" title="Tries the public test cases">Run tests</button><button type="button" class="btn" id="labCheck" title="Tries all test cases">Submit</button></div><a class="btn ghost" id="labNext" href="#/labs/${at < n - 1 ? `${st.id}/${at + 2}` : si < SETS.length - 1 ? SETS[si + 1].id : ''}"><span>${at < n - 1 ? 'Next' : 'Next set'}</span>${ICON('right')}</a></div></div>`;
  tally();
  const verdict = $('.verdict', m), sayV = (ok, html) => { verdict.className = 'verdict ' + (ok ? 'ok' : 'no'); verdict.innerHTML = html; verdict.scrollIntoView({ block: 'nearest' }); };
  const tab = id => { $$('.tabs [data-tab]', m).forEach(b => { const on = b.dataset.tab === id; b.setAttribute('aria-selected', on); $('#' + b.dataset.tab).hidden = !on; }); $('.ask', m).scrollTop = 0; };
  $$('[data-tab]', m).forEach(b => b.onclick = () => tab(b.dataset.tab));

  /* what the student did: the last command, and everything typed before it since the files were reset */
  let last = null, before = [];
  const now = T => last && { sh: T.sh, cmd: last.cmd, before, res: last.res };
  const results = only => script ? LABKIT.runTests(mk, l, code.value, only) : LABKIT.runQuick(mk, l, l.kind === 'state' ? { sh: T.sh } : now(T), only);
  const win = () => {
    const was = prog.lab[l.id]; prog.lab[l.id] = 'ok'; save(); tally();
    if (was !== 'ok') { $$('.strip a', m)[at].classList.add('ok', 'new'); renderSide(); }
    tab('tabTask'); drawSol(true); const same = (script ? code.value : last ? last.cmd : '').trim() === l.sol.trim();
    sayV(true, `<b>${ICON('check')}Solved.</b> ${l.tests.length > 1 ? `All ${l.tests.length} test cases pass.` : 'The test case passes.'}${l.why ? `<p>${esc(l.why)}</p>` : ''}${l.kind !== 'type' && !same ? '<p><button type="button" class="link" data-sol>Compare with the solution</button></p>' : ''}`);
    const c = $('[data-sol]', verdict); if (c) c.onclick = () => tab('tabSol'); $('#labNext').classList.remove('ghost');
  };
  const T = makeTerm($('.tt-host', m), { sh: ready(), reset: ready, onReset: () => { before = []; last = null; if (!script) drawCases([]); }, onRun: (cmd, res) => {
    if (last) before.push(last.cmd); last = { cmd, res }; if (script) return sync();
    const rs = results(); if (rs.every(x => x.ok)) { drawCases(rs); return win(); } drawCases(rs.filter(x => x.shown));
    if (solved(l)) return; if (rs[0].ok && l.kind !== 'state') { const bad = rs.find(x => !x.ok); return sayV(false, `<b>Right here, but not everywhere.</b> <p>Your command gives the right result for these files. With other files, ${bad.shown ? `as in case ${bad.i + 1},` : 'as in a private case,'} it does not. Write it so that it works for any content.</p>`); }
    verdict.className = 'verdict'; verdict.innerHTML = '';
  } });
  const code = $('#codeBox'), key = 'code:' + l.id, filePath = () => T.sh.env.HOME + '/' + (l.cwd ? l.cwd + '/' : '') + l.name;
  const sync = () => { if (l.one) return; const f = T.sh.get(filePath()); if (f && f.s !== code.value) { code.value = f.s; store.set(key, code.value); } };
  if (script) { const blank = l.starter ?? '#!/bin/bash\n'; code.value = store.get(key, blank); if (code.value.trim() === '#!/bin/bash') code.value = blank; codeKeys(code); const put = () => { if (!l.one) LABKIT.writeFile(T.sh, filePath(), code.value); }; put(); code.oninput = () => { put(); store.set(key, code.value); drawCases([]); }; code.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); e.stopPropagation(); test(false); } else if (e.key === 'Enter' && l.one) e.preventDefault(); }); }

  /* ---------- Test cases: the public ones can be read, the private ones only say how many pass ---------- */
  const given = script ? [] : [...new Set(l.sol.match(/[\w./-]+/g) || [])].filter(p => { const f = LABKIT.prepare(mk(), l).get(p); return f && f.t === 'f'; });
  const want = (script ? LABKIT.runTests(mk, l, l.sol, x => x.shown) : LABKIT.runQuick(mk, l, null, x => x.shown)).map(x => x.want), box = pre => pre.replace(/\n$/, '');
  let open = 0, shownRs = [], shownNote = null;
  const files = t => {
    const all = { ...(l.files || {}), ...(t.files || {}) }; if (!script) { const s = LABKIT.prepare(mk(), LABKIT.caseLab(l, t)); given.forEach(p => { const f = s.get(p); if (f && f.t === 'f') all[(l.cwd ? l.cwd + '/' : '') + p] = f.s; }); }
    return Object.entries(all).map(([p, s]) => { const ls = box(s).split('\n'), more = ls.length - 14; return `<li><code>${esc(l.cwd && p.startsWith(l.cwd + '/') ? p.slice(l.cwd.length + 1) : p)}</code>${s.trim() === 'x' ? '' : `<pre>${s ? esc(ls.slice(0, 14).join('\n')) + (more > 0 ? `\n<i>and ${many(more, 'more line')}</i>` : '') : '<i>empty</i>'}</pre>`}</li>`; }).join('');
  };
  const io = (t, body, copy) => `<section class="io"><h3>${t}${copy ? copyBtn(copy) : ''}</h3>${body}</section>`;
  const caseBox = (t, i, x) => {
    const f = files(t), rows = [l.one || !script ? '' : `<dt>Run as</dt><dd><code>${esc(LABKIT.callOf(l, t))}</code></dd>`, t.look ? `<dt>We run</dt><dd><code>${esc(t.look)}</code></dd>` : '', t.input !== undefined ? `<dt>Typed in</dt><dd><pre>${esc(box(t.input))}</pre></dd>` : '', t.setup ? `<dt>First</dt><dd><code>${esc(t.setup)}</code></dd>` : '', f ? `<dt>Files</dt><dd><ul>${f}</ul></dd>` : ''].join('');
    return io('Input', rows ? `<dl>${rows}</dl>` : '<p class="none">No input. The command is run as it is.</p>', t.input) + io('Expected output', `<pre>${esc(box(want[i])) || '<i>nothing</i>'}</pre>`, want[i]) + io('Your output', x ? `<pre class="${x.ok ? 'good' : 'bad'}">${fmtOut(x.got, x.err) || '<i>nothing</i>'}</pre>` : '<p class="none">Run the tests to see it here.</p>');
  };
  const meter = (ok, all) => `<i class="cm" style="--g:${all ? ok / all : 0}"></i>`, score = rs => `<span class="cs"><b class="good">${ICON('check')}${rs.filter(x => x.ok).length}</b><b class="bad">${ICON('close')}${rs.filter(x => !x.ok).length}</b></span>`;
  function drawCases(rs, note, keep) {
    shownRs = rs; shownNote = note; const vis = want.map((_, i) => rs.find(x => x.i === i)), priv = rs.filter(x => !x.shown), ran = vis.some(Boolean), ok = rs.filter(x => x.ok).length, c = $('#caseN');
    const bad = vis.findIndex(x => x && !x.ok); if (bad >= 0 && !keep) open = bad;
    c.textContent = rs.length === l.tests.length ? `${ok}/${rs.length}` : l.tests.length; c.className = rs.length === l.tests.length ? ok === rs.length ? 'pass' : 'fail' : '';
    $('.casebar small', m).textContent = ran ? `${vis.filter(x => x && x.ok).length} of ${pub} public ${pub === 1 ? 'case passes' : 'cases pass'}${priv.length ? `, ${priv.filter(x => x.ok).length} of ${hid} private` : ''}` : `${counts}. See the input and the expected output.`;
    $('.casebar i', m).innerHTML = l.tests.map((_, i) => { const x = rs.find(y => y.i === i); return `<s class="${x ? x.ok ? 'good' : 'bad' : ''}"></s>`; }).join('');
    $('#tabCases').innerHTML = `${note ? `<p class="case-note ${note[0] ? 'ok' : 'no'}" role="status">${note[1]}</p>` : ''}<header class="ch-h"><h2>Public test cases</h2>${ran ? score(vis.filter(Boolean)) : `<span class="cs">${pub}</span>`}</header>${meter(vis.filter(x => x && x.ok).length, pub)}
      <div class="cpick">${pub > 1 ? `<button type="button" class="ib" data-step="-1" aria-label="Case before">${ICON('left')}</button>` : ''}${want.map((_, i) => `<button type="button" class="cp1 ${vis[i] ? vis[i].ok ? 'good' : 'bad' : ''}" data-case="${i}" aria-pressed="${i === open}">Case ${i + 1}${vis[i] ? ICON(vis[i].ok ? 'check' : 'close') : ''}</button>`).join('')}${pub > 1 ? `<button type="button" class="ib" data-step="1" aria-label="Case after">${ICON('right')}</button>` : ''}</div>${caseBox(l.tests[open], open, vis[open])}
      ${hid ? `<header class="ch-h"><h2>Private test cases</h2>${priv.length ? score(priv) : `<span class="cs">${hid}</span>`}</header>${meter(priv.filter(x => x.ok).length, hid)}<p class="none">These run when you press Submit. They use other values, so an answer made only for the public cases is not enough.</p>` : ''}`;
  }
  $('#tabCases').addEventListener('click', e => {
    const b = e.target.closest('[data-case],[data-step]'), side = $('.ask', m), y = side.scrollTop; if (!b) return;
    open = b.dataset.case ? +b.dataset.case : (open + +b.dataset.step + pub) % pub; drawCases(shownRs, shownNote, true); side.scrollTop = y;
  });
  drawCases([]);
  function test(all) {
    if (!script && T.send()) { if (solved(l) && verdict.classList.contains('ok')) return; }
    if (!script && l.kind !== 'state' && !last) { tab('tabTask'); sayV(false, '<b>Nothing to test yet.</b> Type your command in the terminal first.'); return T.focus(); }
    if (script && !code.value.replace('#!/bin/bash', '').trim()) { tab('tabTask'); sayV(false, `<b>Nothing to test yet.</b> Write your ${l.one ? 'command' : 'script'} in the box on the right first.`); return code.focus(); }
    const rs = results(all ? undefined : x => x.shown), good = rs.filter(x => x.ok).length, seen = rs.filter(x => x.shown), priv = rs.filter(x => !x.shown);
    if (good === rs.length && (all || !hid)) { drawCases(rs); return win(); }
    drawCases(rs, good === rs.length ? [1, `${pub === 1 ? 'It passes' : 'All public cases pass'}. Press Submit to try the private ones too.`] : seen.every(x => x.ok) ? [0, `The public cases pass, but ${priv.filter(x => !x.ok).length} of ${hid} private ${hid === 1 ? 'one does' : 'ones do'} not. Think of unusual values: nothing at all, a space in a name, zero, a negative number.`] : [0, `${good} of ${rs.length} pass. Compare the expected output with yours.`]); tab('tabCases');
  }
  $('#labTry').onclick = () => test(false); $('#labCheck').onclick = () => test(true);

  /* ---------- Solution ---------- */
  function drawSol(show) {
    const host = $('#tabSol'); if (!show) { host.innerHTML = `<p class="none">Try it first, with the hint if you need one. You learn more from a wrong attempt than from reading the answer.</p><button type="button" class="btn ghost">${ICON('eye')}Show the solution</button>`; $('button', host).onclick = () => { if (!prog.lab[l.id]) { prog.lab[l.id] = 'seen'; save(); } drawSol(true); }; return; }
    host.innerHTML = `<h2>One way to do it</h2>${answer}${l.why ? `<p>${esc(l.why)}</p>` : ''}${solved(l) ? '' : '<p class="none">Now type it yourself. The lab counts as solved when the test cases pass.</p>'}`;
  }
  drawSol(solved(l));
  wireSplit(m); wireBar(m);
  const on = $('.strip .on', m); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  if (l.start) T.type(l.start); else if (innerWidth >= 900) { if (script) { code.focus(); code.setSelectionRange(code.value.length, code.value.length); } else T.focus(); }
}
