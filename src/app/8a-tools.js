/* Quiz widget, playground, flashcards, pipe viewer and the Predict page. Part of app.js (see build.py). */
function cidr(s) {
  const m = /^(\d+)\.(\d+)\.(\d+)\.(\d+)\/(\d+)$/.exec(s.trim()); if (!m) return 'Enter an address like 10.0.0.0/8';
  const o = m.slice(1, 5).map(Number), n = +m[5]; if (o.some(x => x > 255) || n > 32) return 'Invalid address';
  const ip = ((o[0] << 24) | (o[1] << 16) | (o[2] << 8) | o[3]) >>> 0; const mask = n === 0 ? 0 : (0xFFFFFFFF << (32 - n)) >>> 0; const net = (ip & mask) >>> 0, bc = (net | (~mask >>> 0)) >>> 0;
  const f = x => [x >>> 24, (x >>> 16) & 255, (x >>> 8) & 255, x & 255].join('.');
  const hosts = n >= 31 ? (n === 32 ? 1 : 2) : Math.pow(2, 32 - n) - 2;
  return `Network    ${f(net)}/${n}\nMask       ${f(mask)}\nBroadcast  ${f(bc)}\nUsable     ${n >= 31 ? f(net) + ' …' : f(net + 1) + ' – ' + f(bc - 1)}\nHosts      ${hosts.toLocaleString()}`;
}

/* ---------- Quiz widget ---------- */
function buildQuiz(host, qs, onFinish, title) {
  let i = 0, score = 0;
  const show = () => {
    if (i >= qs.length) {
      host.innerHTML = `<div class="qdone"><div class="score">${score} / ${qs.length}</div><p class="lede" style="margin:.4em auto 1em">${score === qs.length ? 'Perfect score.' : score >= qs.length * .7 ? 'Solid. Review the ones you missed in the chapter.' : 'Re-read the chapter, run its examples, then try again.'}</p><button class="btn" id="qs">Share result</button> <button class="btn ghost" id="qr">Try again</button></div>`;
      $('#qr', host).onclick = () => buildQuiz(host, qs, onFinish, title);
      $('#qs', host).onclick = () => shareModal({ title: title || 'Linux quiz', score, total: qs.length });
      onFinish && onFinish({ score, total: qs.length }); markActive();
      return;
    }
    const q = qs[i];
    host.innerHTML = `<div class="qtop"><span>Question ${i + 1} of ${qs.length}</span><span class="qbar"><i style="width:${i / qs.length * 100}%"></i></span><span>${score} correct</span></div>
      <div class="q"><p>${esc(q.q)}</p>${q.code ? `<pre class="qcode">${esc(q.code)}</pre>` : ''}<div class="opts">${q.o.map((o, j) => `<button class="opt" data-j="${j}">${esc(o)}</button>`).join('')}</div><div class="why" hidden></div><div class="row" style="margin-top:12px"><button class="btn" id="qn" hidden>${i + 1 === qs.length ? 'See score' : 'Next question'}</button></div></div>`;
    $$('.opt', host).forEach(b => b.onclick = () => {
      const j = +b.dataset.j; $$('.opt', host).forEach((x, k) => { x.disabled = true; if (k === q.a) x.classList.add('right'); });
      if (j === q.a) score++; else b.classList.add('wrong');
      const w = $('.why', host); w.hidden = false; w.textContent = (j === q.a ? '✔ ' : '✘ ') + q.e;
      const n = $('#qn', host); n.hidden = false; n.focus(); n.onclick = () => { i++; show(); };
    });
  };
  show();
}

/* ---------- Playground ---------- */
const SAMPLE = {
  text: 'apple pie 12\nbanana split 7\ncherry tart 25\nAPPLE crumble 3\nemail: alice@example.com\nphone: 98765-43210\nroll: 23f1000123\n',
  csv: 'name,subject,marks\nAsha,Maths,82\nBilal,Maths,67\nChitra,Physics,91\nDev,Physics,74\nEsha,Maths,95\n',
  log: '192.168.1.10 GET /index.html 200 1043\n10.0.0.5 POST /login 302 0\n192.168.1.10 GET /missing 404 128\n10.0.0.5 GET /dashboard 200 2048\n192.168.1.11 GET /api/data 500 64\n'
};
const PG = {
  regex: { pats: [['[0-9]+', 'digits'], ['^[a-z]+', 'starts with lower-case word'], ['([a-z]+)@([a-z.]+)', 'email groups'], ['[[:upper:]]+', 'POSIX class'], ['\\b[0-9]{2}f[0-9]{7}\\b', 'roll number']] },
  sed: { presets: [["s/apple/mango/g", 'replace'], ["-n '2,3p'", 'print range'], ["/banana/d", 'delete matches'], ["-E 's/([a-z]+)@([a-z.]+)/\\2 <- \\1/'", 'swap groups'], ["1i\\HEADER", 'insert header'], ["$a\\-- END --", 'append footer'], ["y/abc/ABC/", 'transliterate']] },
  awk: { presets: [['{print $1, $NF}', 'first & last'], ['NR>1 {s+=$3} END{print "total", s}', 'sum column 3'], ['$3>20', 'filter on number'], ['{c[$1]++} END{for(k in c) print k, c[k]}', 'count by field'], ['BEGIN{OFS=","}{$1=$1}1', 'whitespace → CSV'], ['{printf "%-10s|%5d\\n", $1, $3}', 'printf']] },
  grep: {}
};
function vPlayground(m, r) {
  const kind = r.a || 'regex';
  m.innerHTML = `<div class="page wide"><h1>Playground</h1><p class="lede">Edit the sample input, change the expression, and see the result instantly. Everything runs in your browser.</p>
  <div class="tabs">${['regex', 'sed', 'awk', 'grep'].map(k => `<button class="tab ${k === kind ? 'on' : ''}" data-k="${k}">${k === 'regex' ? 'Regex tester' : k + ' playground'}</button>`).join('')}</div><div id="pgbody"></div></div>`;
  $$('.tab', m).forEach(t => t.onclick = () => go('playground/' + t.dataset.k));
  const body = $('#pgbody');
  const sampleBtns = `<div class="chips"><span class="chip" style="border:0">Sample input:</span><button class="chip" data-s="text">text</button><button class="chip" data-s="csv">CSV</button><button class="chip" data-s="log">log</button></div>`;
  const wire = (fn) => { $$('input,textarea,select', body).forEach(el => el.addEventListener('input', fn)); $$('[data-s]', body).forEach(b => b.onclick = () => { $('#pgin').value = SAMPLE[b.dataset.s]; fn(); }); $$('[data-p]', body).forEach(b => b.onclick = () => { $('#pgexp').value = b.dataset.p; fn(); }); fn(); };
  if (kind === 'regex') {
    body.innerHTML = `<div class="pg"><div><label>Pattern</label><input type="text" id="pgexp" value="[0-9]+" spellcheck="false"><div class="chips">${PG.regex.pats.map(p => `<button class="chip" data-p="${esc(p[0])}" title="${esc(p[1])}">${esc(p[0])}</button>`).join('')}</div>
      <label>Flavor</label><select id="pgfl"><option value="bre">BRE — grep / sed</option><option value="ere" selected>ERE — grep -E / sed -E / awk</option><option value="pcre">PCRE / JavaScript — grep -P</option></select><label><span class="chk"><input type="checkbox" id="pgi"> ignore case</span></label>
      <label>Test text</label>${sampleBtns}<textarea id="pgin">${esc(SAMPLE.text)}</textarea></div>
      <div><label>Matches highlighted</label><div class="out" id="pgout"></div><label>Match list</label><div class="out" id="pgout2" style="min-height:90px"></div></div></div>`;
    wire(() => {
      const pat = $('#pgexp').value, fl = $('#pgfl').value, ic = $('#pgi').checked, txt = $('#pgin').value; const o = $('#pgout'), o2 = $('#pgout2');
      let re; try { re = fl === 'pcre' ? new RegExp(pat, 'g' + (ic ? 'i' : '')) : new RegExp(posixToJS(pat, fl === 'ere'), 'g' + (ic ? 'i' : '')); } catch (e) { o.innerHTML = '<span class="e">' + esc('Invalid regex: ' + e.message) + '</span>'; o2.textContent = ''; return; }
      let html = '', list = [], total = 0;
      txt.split('\n').forEach((line, i) => { let last = 0, h = ''; re.lastIndex = 0; let mm; let guard = 0; while ((mm = re.exec(line)) && guard++ < 500) { if (mm[0] === '') { re.lastIndex++; continue; } h += esc(line.slice(last, mm.index)) + '<mark>' + esc(mm[0]) + '</mark>'; last = mm.index + mm[0].length; total++; list.push(`line ${i + 1}: “${mm[0]}”` + (mm.length > 1 ? '  groups: ' + mm.slice(1).map((g, k) => `\\${k + 1}=${g === undefined ? '∅' : '“' + g + '”'}`).join(' ') : '')); } html += h + esc(line.slice(last)) + '\n'; });
      o.innerHTML = html; o2.textContent = total ? total + ' match' + (total > 1 ? 'es' : '') + '\n' + list.join('\n') : 'No matches';
    });
  } else if (kind === 'sed') {
    body.innerHTML = `<div class="pg"><div><label>sed expression (include -n / -E options if needed)</label><input type="text" id="pgexp" value="s/apple/mango/g" spellcheck="false"><div class="chips">${PG.sed.presets.map(p => `<button class="chip" data-p="${esc(p[0])}" title="${esc(p[1])}">${esc(p[0])}</button>`).join('')}</div><label>Input</label>${sampleBtns}<textarea id="pgin">${esc(SAMPLE.text)}</textarea></div><div><label>Output</label><div class="out" id="pgout"></div><div class="why" id="pgcmd"></div></div></div>`;
    wire(() => {
      let e = $('#pgexp').value.trim(); let n = false, ere = false; let guard = 0;
      while (/^-[nEr]+\s+/.test(e) && guard++ < 3) { const mm = /^-([nEr]+)\s+/.exec(e); if (mm[1].includes('n')) n = true; if (/[Er]/.test(mm[1])) ere = true; e = e.slice(mm[0].length); }
      if ((e.startsWith("'") && e.endsWith("'")) || (e.startsWith('"') && e.endsWith('"'))) e = e.slice(1, -1);
      try { $('#pgout').textContent = sedRun(e, $('#pgin').value, { n, ere }) || '(empty output)'; } catch (err) { $('#pgout').innerHTML = '<span class="e">' + esc('sed: ' + err.message) + '</span>'; }
      $('#pgcmd').innerHTML = `Equivalent: <code>sed ${n ? '-n ' : ''}${ere ? '-E ' : ''}'${esc(e)}' file</code>`;
    });
  } else if (kind === 'awk') {
    body.innerHTML = `<div class="pg"><div><label>awk program</label><textarea id="pgexp" style="min-height:90px" spellcheck="false">{print $1, $NF}</textarea><div class="chips">${PG.awk.presets.map(p => `<button class="chip" data-p="${esc(p[0])}" title="${esc(p[1])}">${esc(p[1])}</button>`).join('')}</div><label>Field separator (-F)</label><input type="text" id="pgfs" value="" placeholder="default: whitespace — e.g. , or :" spellcheck="false"><label>Input</label>${sampleBtns}<textarea id="pgin">${esc(SAMPLE.text)}</textarea></div><div><label>Output</label><div class="out" id="pgout"></div><div class="why" id="pgcmd"></div></div></div>`;
    wire(() => { const prog_ = $('#pgexp').value, fs = $('#pgfs').value; try { const r = awkRun(prog_, $('#pgin').value, { FS: fs || ' ' }); $('#pgout').textContent = r.out || '(empty output)'; } catch (err) { $('#pgout').innerHTML = '<span class="e">' + esc('awk: ' + err.message) + '</span>'; } $('#pgcmd').innerHTML = `Equivalent: <code>awk ${fs ? '-F' + esc(fs) + ' ' : ''}'${esc(prog_)}' file</code>`; });
  } else {
    body.innerHTML = `<div class="pg"><div><label>Pattern</label><input type="text" id="pgexp" value="apple" spellcheck="false"><label>Options</label><div>${[['i', 'ignore case'], ['v', 'invert'], ['n', 'line numbers'], ['c', 'count'], ['o', 'only matching'], ['w', 'whole word'], ['E', 'extended regex']].map(o => `<label class="chk" style="display:inline-flex;text-transform:none;letter-spacing:0;font:inherit"><input type="checkbox" data-o="${o[0]}"> -${o[0]} <span style="color:var(--ink2)">${o[1]}</span></label>`).join('')}</div><label>Input</label>${sampleBtns}<textarea id="pgin">${esc(SAMPLE.text)}</textarea></div><div><label>Output</label><div class="out" id="pgout"></div><div class="why" id="pgcmd"></div></div></div>`;
    wire(() => { const opts = $$('[data-o]', body).filter(x => x.checked).map(x => '-' + x.dataset.o); const pat = $('#pgexp').value; const g = VirtualShell(); const r = g.C.grep([...opts, pat], $('#pgin').value, 'grep'); $('#pgout').innerHTML = esc(r.out || '') + (r.err ? '<span class="e">' + esc(r.err) + '</span>' : '') || '(no matches — exit status 1)'; $('#pgcmd').innerHTML = `Equivalent: <code>grep ${opts.join(' ')} '${esc(pat)}' file</code>  → exit status ${r.code || 0}`; });
  }
}

/* ---------- Flashcards ---------- */
let deck = [], di = 0, deckCh = 'all';
function vCards(m) {
  const all = []; CH.forEach(c => c.sections.forEach(s => (s.cmds || []).forEach(k => all.push({ ch: c.id, f: k[0], b: k[1], sec: s.h }))));
  const mk = () => { deck = all.filter(x => deckCh === 'all' || x.ch === deckCh); di = 0; };
  mk();
  m.innerHTML = `<div class="page"><h1>Command flashcards</h1><p class="lede">${all.length} cards. Flip with <kbd>Space</kbd>, mark with <kbd>→</kbd> (got it) or <kbd>←</kbd> (again).</p>
  <div class="row"><select id="deckCh" style="width:auto"><option value="all">All chapters</option>${CH.map(c => `<option value="${c.id}" ${deckCh === c.id ? 'selected' : ''}>${c.n}. ${esc(c.title)}</option>`).join('')}</select><label class="chk"><input type="checkbox" id="hideKnown"> hide known</label><button class="btn ghost" id="shuf">Shuffle</button><span class="badge" id="fcStat"></span></div>
  <div class="fc-wrap"><div class="fc" id="fc"><div class="fc-in"><div class="fc-face fc-front"><small>command</small><code id="fcF"></code></div><div class="fc-face fc-back"><small>what it does</small><div id="fcB"></div></div></div></div></div>
  <div class="row" style="justify-content:center"><button class="btn ghost" id="fcAgain">← Again</button><button class="btn ghost" id="fcFlip">Flip</button><button class="btn" id="fcKnow">Got it </button></div></div>`;
  const show = () => { const hide = $('#hideKnown').checked; let d = deck.filter(x => !hide || !prog.cards[x.f]); if (!d.length) { $('#fcF').textContent = 'All cards known'; $('#fcB').textContent = 'Uncheck “hide known” to review again.'; $('#fcStat').textContent = ''; return; } di = ((di % d.length) + d.length) % d.length; const c = d[di]; $('#fc').classList.remove('flip'); $('#fcF').textContent = c.f; $('#fcB').innerHTML = esc(c.b) + `<div style="font:.75rem var(--sans);color:var(--ink2);margin-top:12px">${esc(c.sec)}</div>`; $('#fcStat').textContent = `${di + 1}/${d.length} · known ${deck.filter(x => prog.cards[x.f]).length}/${deck.length}`; show.cur = c; show.len = d.length; };
  $('#fc').onclick = () => $('#fc').classList.toggle('flip'); $('#fcFlip').onclick = () => $('#fc').classList.toggle('flip');
  $('#fcKnow').onclick = () => { if (show.cur) { prog.cards[show.cur.f] = true; save(); } if (!$('#hideKnown').checked) di++; show(); };
  $('#fcAgain').onclick = () => { if (show.cur) { delete prog.cards[show.cur.f]; save(); } di++; show(); };
  $('#deckCh').onchange = e => { deckCh = e.target.value; mk(); show(); }; $('#hideKnown').onchange = () => { di = 0; show(); };
  $('#shuf').onclick = () => { deck = shuffle(deck); di = 0; show(); };
  window.__fckey = e => { if (route().view !== 'cards' || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return; if (e.code === 'Space') { e.preventDefault(); $('#fc').classList.toggle('flip'); } else if (e.key === 'ArrowRight') $('#fcKnow').click(); else if (e.key === 'ArrowLeft') $('#fcAgain').click(); };
  show();
}
document.addEventListener('keydown', e => window.__fckey && window.__fckey(e));

/* ---------- Mixed quiz ---------- */
let mixN = 10;
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function vQuiz(m) {
  m.innerHTML = `<div class="page"><h1>Mixed quiz</h1><p class="lede">Random questions drawn from every chapter.</p><div class="row noprint">${[10, 20, 30].map(n => `<button class="btn ${n === mixN ? '' : 'ghost'}" data-n="${n}">${n} questions</button>`).join('')}<button class="btn ghost" id="again">Reshuffle</button></div><div id="mq" class="quiz"></div></div>`;
  const pool = CH.flatMap(c => c.quiz.map(q => ({ ...q, _c: c.title })));
  const qs = shuffle(pool).slice(0, mixN);
  buildQuiz($('#mq'), qs, res => { const b = store.get('best', {}); b['n' + mixN] = Math.max(b['n' + mixN] || 0, res.score); store.set('best', b); }, 'Mixed quiz (' + mixN + ' questions)');
  $$('[data-n]', m).forEach(b => b.onclick = () => { mixN = +b.dataset.n; vQuiz(m); }); $('#again').onclick = () => vQuiz(m);
}

/* ================= Pipe visualizer ================= */
const pipeShell = freshShell;
const KIND = { source: 'starts the flow', same: 'passes the text through unchanged', reorder: 'reorders the lines', filter: 'keeps some lines', transform: 'rewrites the text', empty: 'prints nothing' };
const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');
function pipeStage(s, last) {
  const tag = s.kind === 'filter' ? `keeps ${s.outLines} of ${s.inLines} lines` : KIND[s.kind];
  const cnt = (s.inLines === null ? plural(s.outLines, 'line') : `${s.inLines} → ${plural(s.outLines, 'line')}`) + (s.code ? ' · exit ' + s.code : '');
  const L = LEARN.lines(s.output);
  const body = L.slice(0, 200).map((l, i) => `<span class="ln">${i + 1}</span>${esc(l)}`).join('\n') + (L.length > 200 ? `\n… ${L.length - 200} more lines` : '');
  const err = s.err ? `<span class="e">${esc(s.err.replace(/\n$/, ''))}</span>` : '';
  const none = !body && !err ? `<span class="none">${/>/.test(s.cmd) ? '(output was redirected to a file)' : '(no output)'}</span>` : '';
  const drop = s.dropped.length ? `<details class="pv-drop"><summary>${plural(s.dropped.length, 'line')} dropped here</summary><pre>${s.dropped.slice(0, 100).map(l => `<s>${esc(l)}</s>`).join('\n')}</pre></details>` : '';
  return `<div class="pv-st ${last ? 'last' : ''}"><div class="pv-h"><span class="pv-n">${s.i + 1}</span><code>${esc(s.cmd)}</code><span class="pv-tag k-${s.kind}">${esc(tag)}</span><span class="pv-cnt">${cnt}</span></div><pre class="pv-out">${[body, err].filter(Boolean).join('\n') || none}</pre>${drop}</div>`;
}
function mountPipe(host, cmd) {
  const res = LEARN.pipeSteps(pipeShell, cmd);
  if (res.error) { host.innerHTML = `<div class="pv"><p class="pv-help" style="margin:0">${esc(res.error)}</p></div>`; return; }
  const steps = res.steps, n = steps.length; let shown = 1, timer = null;
  const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
  const draw = (scroll) => {
    if (shown >= n) stop();
    const short = c => c.length > 30 ? c.slice(0, 29) + '…' : c;
    host.innerHTML = `<div class="pv"><div class="pv-flow">${steps.map((s, i) => `${i ? '<span class="pv-pipe">|</span>' : ''}<button class="pv-chip ${i < shown ? '' : 'wait'} ${i === shown - 1 ? 'on' : ''}" data-i="${i}" title="${esc(s.cmd)}"><span>${esc(short(s.cmd))}</span><small>${i < shown ? plural(s.outLines, 'line') : 'waiting'}</small></button>`).join('')}</div>
      <div class="pv-ctl"><button class="btn" data-a="step" ${shown >= n ? 'disabled' : ''}>Step ▶</button><button class="btn ghost" data-a="play" ${shown >= n ? 'disabled' : ''}>${timer ? 'Pause' : 'Play'}</button><button class="btn ghost" data-a="all" ${shown >= n ? 'disabled' : ''}>Show all</button><button class="btn ghost" data-a="reset">Restart</button></div>
      ${steps.slice(0, shown).map((s, i) => pipeStage(s, shown >= n && i === n - 1)).join('')}
      <p class="pv-help">${n === 1 ? 'This command has no pipe, so there is only one stage. Add | and another command to see data flow between programs.' : shown < n ? `${plural(n - shown, 'stage')} still to run. Each | hands the text on its left to the program on its right as its input.` : 'This is the final output, what you would see in the terminal. Error messages do not travel through a pipe: they go straight to the screen.'}</p></div>`;
    if (scroll) { const st = host.querySelectorAll('.pv-st'); if (st.length) st[st.length - 1].scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  };
  host.onclick = e => {
    const chip = e.target.closest('.pv-chip'), b = e.target.closest('[data-a]');
    if (chip) { stop(); shown = +chip.dataset.i + 1; draw(); return; }
    if (!b || b.disabled) return;
    const a = b.dataset.a;
    if (a === 'step') { stop(); shown = Math.min(n, shown + 1); draw(true); }
    else if (a === 'all') { stop(); shown = n; draw(true); }
    else if (a === 'reset') { stop(); shown = 1; draw(); }
    else if (a === 'play') { if (timer) { stop(); draw(); } else { timer = setInterval(() => { if (!host.isConnected) return stop(); shown = Math.min(n, shown + 1); draw(true); }, 1200); draw(); } }
  };
  draw();
}
let plLast = (window.PRACTICE.PIPES || [])[0] || 'cat fruits.txt | sort | uniq -c';
function vPipes(m, r) {
  if (r && r.a) { const pre = G.dec(r.a); if (pre) plLast = pre; }
  m.innerHTML = `<div class="page"><h1>Pipe viewer</h1>
    <p class="lede">Type a pipeline, then step through it. You see the exact text each program receives and what it passes on.</p>
    <div class="term-in"><input id="plIn" aria-label="Pipeline to visualize" value="${esc(plLast)}" spellcheck="false" autocomplete="off" autocapitalize="off"><button class="btn" id="plGo">Visualize</button><button class="btn ghost" id="plShare" title="Copy a link that opens this pipeline">Copy link</button></div>
    <div class="chips" id="plChips">${(window.PRACTICE.PIPES || []).map(c => `<button class="chip" data-c="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <div id="plHost"></div></div>`;
  const run = () => { plLast = $('#plIn').value; mountPipe($('#plHost'), plLast); };
  $('#plShare').onclick = () => { const url = location.href.split('#')[0] + '#/pipes/' + G.enc($('#plIn').value.trim()), b = $('#plShare'), done = ok => { b.textContent = ok ? 'Link copied' : 'Copy failed'; setTimeout(() => { b.textContent = 'Copy link'; }, 1600); }; try { navigator.clipboard.writeText(url).then(() => done(true), () => done(false)); } catch (e) { done(false); } };
  $('#plGo').onclick = run; $('#plIn').onkeydown = e => { if (e.key === 'Enter') run(); };
  $('#plChips').onclick = e => { const b = e.target.closest('.chip'); if (b) { $('#plIn').value = b.dataset.c; run(); } };
  run();
}

// marks a predicted output and returns the HTML to show; used by the Predict page and by chapter examples
function predictVerdict(guess, actual, why) {
  const c = LEARN.compareAnswer(guess, actual);
  const line = (t, bad) => `<span class="cl ${bad ? 'bad' : ''}">${t === null ? '<i>(nothing)</i>' : esc(t) || '&nbsp;'}</span>`;
  const head = c.verdict === 'exact' ? '<div class="verdict ok">✔ Exactly right.</div>'
    : c.verdict === 'spacing' ? '<div class="verdict ok">✔ Right text. Only the gaps between words are different.</div>'
    : `<div class="verdict no">Not quite. You expected ${plural(c.guessLines, 'line')}; it printed ${plural(c.actualLines, 'line')}. Differences are marked.</div>`;
  const cmp = c.ok ? '' : `<div class="cmp"><div><span class="lab">You expected</span><pre>${c.rows.map(r => line(r.got, !r.same)).join('')}</pre></div><div><span class="lab">It printed</span><pre>${c.rows.map(r => line(r.want, !r.same)).join('')}</pre></div></div>`;
  return { ok: c.ok, html: head + cmp + (why ? `<div class="why"><b>Why:</b> ${esc(why)}</div>` : '') };
}
function vPredict(m) {
  const PD = window.PRACTICE.PREDICT, solvedN = () => PD.filter(x => prog.pred[x.id]).length;
  m.innerHTML = `<div class="page"><h1>Predict the output</h1>
    <p class="lede">Read the command and type what you think it prints before you run it. Then the terminal runs it and marks your answer. Guessing first is what makes the surprises stick. Leave the box empty if you think nothing is printed. <b id="prCount">${solvedN()}/${PD.length}</b> predicted correctly.</p>
    ${PD.map((it, i) => `<div class="pcard ${prog.pred[it.id] ? 'done' : ''}" data-id="${it.id}"><div class="num">${prog.pred[it.id] ? '✓' : i + 1}</div><div class="pb">
      <p class="pt">What does this print?</p><div class="cmdline"><code>${esc(it.c)}</code></div>
      <textarea class="prin" rows="${Math.max(2, it.expect.trim().split('\n').length)}" placeholder="Type the output you expect" aria-label="Your predicted output" spellcheck="false"></textarea>
      <div class="row"><button class="btn prrun">Run and compare</button><span class="badge">${esc(chTitle(it.ch))}</span></div><div class="pres prres"></div></div></div>`).join('')}</div>`;
  $$('.pcard', m).forEach(card => {
    const it = PD.find(x => x.id === card.dataset.id);
    $('.prrun', card).onclick = () => {
      const s = freshShell(), r = s.run(it.c), v = predictVerdict($('.prin', card).value, (r.out || '') + (r.err || ''), it.why);
      $('.prres', card).innerHTML = v.html;
      if (v.ok) { card.classList.add('done'); $('.num', card).textContent = '✓'; if (!prog.pred[it.id]) { prog.pred[it.id] = true; save(); $('#prCount').textContent = solvedN() + '/' + PD.length; } }
    };
  });
}
