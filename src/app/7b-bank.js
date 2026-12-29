/* ================= Question bank: End Term papers, by week, by year, or against the clock =================
   Addresses: bank | bank/week-4 | bank/paper-2026-05 | bank/week-4~paper-2026-05 | bank/topic-4a | bank/cmd-awk | bank/all
   bank/mistakes | bank/saved | bank/find-<words>, each with /<question>. Also bank/notes/4a, bank/timed, bank/result/<paper>, bank/score/<week>. */
const BK = window.BANKKIT;
let bankData = null, lastSet = { id: '', qs: [] };
const bank = () => bankData || (bankData = BK.read(window.BANK_SRC));
// done: marked answers. draft: chosen but not checked yet. run: a timed paper that is still going.
const bs = Object.assign({ done: {}, draft: {}, miss: {}, saved: {}, res: {}, run: null, last: '', min: 90, list: false }, store.get('bank', {}));
const saveBank = () => store.set('bank', bs);
const numb = n => String(+(+n).toFixed(2)), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const doneIn = qs => qs.filter(q => bs.done[q.key]).length;
const WORDS = { ok: 'Correct', part: 'Partly correct', no: 'Not correct', shown: 'Answer shown' }, MARKS = { ok: 'check', part: 'minus', no: 'close', shown: 'eye' };
const stateOf = q => (bs.done[q.key] || {}).s || '', stateIcon = s => ({ ok: ICON('check'), no: ICON('close'), part: '<b class="half">½</b>', shown: ICON('eye') }[s] || '');
const learn = (q, s) => { if (s === 'ok') delete bs.miss[q.key]; else if (s !== 'shown') bs.miss[q.key] = 1; };
const clockText = s => { s = Math.max(0, Math.floor(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, z = n => String(n).padStart(2, '0'); return (h ? h + ':' + z(m) : m) + ':' + z(s % 60); };

/* ---------- Which questions ---------- */
function bankSet(id) {
  const b = bank(), byTopic = Object.keys(b.topics), sorted = l => l.slice().sort((x, y) => byTopic.indexOf(x.topic.id) - byTopic.indexOf(y.topic.id));
  const set = { id, qs: b.all, names: [], week: null, paper: null, topic: null };
  for (const part of id.split('~')) {
    const i = part.indexOf('-'), k = i < 0 ? part : part.slice(0, i); let own, v = i < 0 ? '' : part.slice(i + 1); try { v = decodeURIComponent(v); } catch (e) {}
    if (k === 'week' && (own = b.weeks.find(w => w.n === v))) { set.week = own; set.names.push('Week ' + own.n); set.qs = sorted(set.qs.filter(q => q.week === own)); }
    else if (k === 'topic' && (own = b.topics[v])) { set.topic = own; set.names.push(own.t); set.qs = set.qs.filter(q => q.topic === own); }
    else if (k === 'paper' && (own = b.papers.find(p => p.id === v))) { set.paper = own; set.names.push(own.t); set.qs = set.qs.filter(q => q.paper === own); }
    else if (k === 'cmd') { set.names.push(v); set.qs = set.qs.filter(q => q.commands.includes(v)); }
    else if (k === 'all') { set.names.push('All questions'); set.qs = sorted(set.qs); }
    // these two stay as they were when you opened them, so a question does not vanish the moment you get it right
    else if (k === 'mistakes' || k === 'saved') { set.names.push(k === 'saved' ? 'Saved' : 'Mistakes'); const keep = lastSet.id === id ? lastSet.keys : null; set.qs = sorted(set.qs.filter(q => keep ? keep.includes(q.key) : bs[k === 'saved' ? 'saved' : 'miss'][q.key])); }
    else if (k === 'find') { set.find = v; set.names.push(`“${v}”`); set.qs = BK.find(set.qs, v); }
    else return null;
  }
  lastSet = { id, keys: set.qs.map(q => q.key) };
  return set;
}
const setLink = (id, q) => `#/bank/${id}${q ? '/' + q.key : ''}`;

function vBank(m, r) {
  if (r.a !== 'timed' && !/^(mistakes|saved)/.test(r.a || '')) lastSet = { id: '', keys: [] };
  if (!r.a) return bankHome(m);
  if (r.a === 'notes') return bankNotes(m, bank().topics[r.b] || Object.values(bank().topics)[0]);
  if (r.a === 'result' && bs.res[r.b]) return bankResult(m, r.b);
  if (r.a === 'score') return bankScore(m, bank().weeks.find(w => w.n === r.b) || bank().weeks[0]);
  if (r.a === 'timed') { if (bs.run) return bankPage(m, { id: 'timed', qs: bs.run.keys.map(k => bank().byKey[k]).filter(Boolean), names: ['Timed paper'], paper: bank().papers.find(p => p.id === bs.run.p) }, r, true); history.replaceState(null, '', '#/bank'); return render(); }
  const set = bankSet(r.a);
  if (!set) { history.replaceState(null, '', '#/bank'); return render(); }
  if (!set.qs.length) {
    const why = set.find ? [`Nothing matches “${esc(set.find)}”`, 'Try a shorter word, or the name of a command.'] : /mistakes/.test(set.id) ? ['No mistakes to practise', 'Questions you get wrong are collected here until you answer them right.'] : /saved/.test(set.id) ? ['Nothing saved yet', 'Press the bookmark next to a question to keep it here.'] : ['No questions here', 'This paper has none from that week.'];
    m.innerHTML = cover(why[0], why[1], '', `<div class="row"><a class="btn" href="#/bank">Question bank</a></div>`); document.body.classList.remove('full'); return;
  }
  bankPage(m, set, r, false);
}

/* ---------- One question ---------- */
const chosen = (q, run) => (run ? bs.run.ans : bs.draft)[q.key];
function askSide(q, set, run) {
  const d = run ? null : bs.done[q.key], i = set.qs.indexOf(q);
  return `<div class="qmeta"><h2>Question ${i + 1} <small>/ ${set.qs.length}</small></h2><i></i><div>
      ${run ? `<button type="button" class="tool ${bs.run.flag[q.key] ? 'on' : ''}" data-do="flag" aria-pressed="${!!bs.run.flag[q.key]}">${ICON('flag')}Review later</button>` : `<button type="button" class="tool" data-do="notes">${ICON('bulb')}Notes</button><button type="button" class="tool ${bs.saved[q.key] ? 'on' : ''}" data-do="save" aria-pressed="${!!bs.saved[q.key]}" title="Keep this question under Saved">${ICON('bookmark')}<span class="sr">${bs.saved[q.key] ? 'Saved' : 'Save'}</span></button>`}</div><p>${run ? '' : `<a href="${setLink('paper-' + q.paper.id, q)}" title="All questions of this paper">${q.paper.t}</a>, `}${many(+numb(q.marks), 'mark')}</p></div>
    ${q.shared ? `<details class="shared" open><summary>Information for this question</summary><div class="qtext">${BK.draw(q.shared)}</div></details>` : ''}
    <div class="qtext">${BK.draw(q.body)}</div>${d ? feedback(q, d) : ''}`;
}
function feedback(q, d) {
  const right = q.options.length ? q.answer.join(', ') : q.answer.join(' or ');
  return `<section class="fb ${d.s}" aria-label="Feedback"><h2>${stateIcon(d.s)}${WORDS[d.s]}<span>${d.s === 'shown' ? 'not scored' : `${numb(BK.earned(q, d.a))} of ${many(+numb(q.marks), 'mark')}`}</span></h2>
    <div class="fb-in"><h3>${esc(q.title)}</h3><p class="right">Answer: <b>${esc(right)}</b></p>${BK.draw(q.why)}${q.notes.map(n => `<div class="care1">${BK.draw(n)}</div>`).join('')}
    <div class="tags"><a class="chip2" href="#/bank/topic-${q.topic.id}">${esc(q.topic.t)}</a>${q.commands.map(c => `<a class="chip" href="#/bank/cmd-${encodeURIComponent(c)}">${esc(c)} <i>${bank().all.filter(x => x.commands.includes(c)).length}</i></a>`).join('')}</div>
    ${q.like.length ? `<p class="near">Similar questions: ${q.like.map(x => `<a href="${setLink('week-' + x.week.n, x)}" title="${esc(x.title)}">${x.paper.t}${stateOf(x) ? ` ${stateIcon(stateOf(x))}` : ''}</a>`).join('')}</p>` : ''}</div></section>`;
}
function pickSide(q, run) {
  const d = run ? null : bs.done[q.key], a = d ? d.a : chosen(q, run);
  if (!q.options.length) return `<p class="how">${d ? 'Your answer' : 'Type your answer'}</p><div class="typed ${d ? d.s : ''}"><input data-typed autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Your answer" value="${esc(a || '')}" ${d ? 'readonly' : ''}></div>${d && d.s !== 'ok' ? `<p class="how">Right answer</p><div class="typed ok"><input readonly aria-label="Right answer" value="${esc(q.answer[0])}"></div>` : ''}`;
  const mine = a || [];
  return `<p class="how">${d ? (d.s === 'shown' ? 'The right answer is marked' : 'Your answer') : q.several ? 'Choose every right answer. There may be more than one.' : 'Choose one answer'}</p>
    <div class="picks" role="group" aria-label="Answers">${q.options.map((o, i) => { const L = BK.LETTERS[i], on = mine.includes(L), good = q.answer.includes(L), cls = d ? good ? 'right' : on ? 'wrong' : 'rest' : ''; return `<button type="button" class="pick ${cls} ${on ? 'on' : ''}" data-pick="${L}" aria-pressed="${on}" ${d ? 'disabled' : ''}><i class="${q.several ? 'sq' : ''}">${L}</i><span class="${o.code ? 'mono' : ''}">${o.code ? esc(o.text) : BK.inline(o.text)}</span>${d && (good || on) ? `<em>${good ? on ? 'Yours, right' : 'Right answer' : 'Yours'}</em>` : ''}</button>`; }).join('')}</div>`;
}
const actSide = q => { const d = bs.done[q.key]; return d ? '<button type="button" class="btn ghost" data-do="again">Try again</button>' : `<button type="button" class="btn" data-do="check" ${BK.has(chosen(q)) ? '' : 'disabled'}>Check answer</button><button type="button" class="btn ghost" data-do="show">Show answer</button>`; };

/* ---------- The page: numbers on top, question and feedback on the left, answers on the right ---------- */
function bankPage(m, set, r, run) {
  document.body.classList.add('full');
  const b = bank(), list = bs.list && !run, firstOpen = set.qs.find(q => run ? !BK.has(bs.run.ans[q.key]) : !bs.done[q.key]);
  let q = b.byKey[r.b]; if (!q || !set.qs.includes(q)) q = (run && b.byKey[bs.run.at]) || firstOpen || set.qs[0];
  if (r.b !== q.key) history.replaceState(null, '', setLink(set.id, q));
  if (run) bs.run.at = q.key; else bs.last = `${set.id}/${q.key}`;
  saveBank();
  const at = set.qs.indexOf(q), base = set.id.split('~'), wholeWeek = !run && set.week && base.length === 1, tools = $('#tools');
  const pill = x => `<li><a href="${setLink(set.id, x)}" data-at="${x.key}" ${x === q ? 'aria-current="page"' : ''}></a></li>`;
  // the top bar: what you are looking at is in the path, what you can do with it is on the right
  tools.innerHTML = run ? `<span class="strip-n"></span><span class="clock">${ICON('clock')}<b></b></span><button type="button" class="btn" data-do="hand">Submit<span> paper</span></button>`
    : `<span class="strip-n"></span><div class="course view" role="group" aria-label="View"><button type="button" data-list="" aria-pressed="${!list}" title="One question at a time">${ICON('file')}<span class="lg">One</span></button><button type="button" data-list="1" aria-pressed="${list}" title="All questions below each other">${ICON('list')}<span class="lg">All</span></button></div>${wholeWeek ? '<button type="button" class="btn ghost" data-do="week">Submit<span> week</span></button>' : ''}`;
  m.innerHTML = `<div class="lab bankq${list ? ' stack' : ''}">${numberBar('Questions', set.qs.map(pill).join(''))}
    ${list ? `<div class="pile">${set.qs.map(x => `<article class="oneq" data-q="${x.key}" id="q-${x.key}"><section class="ask"></section><section class="work"></section><div class="acts row"></div></article>`).join('')}</div>`
      : `<div class="split" data-q="${q.key}"><section class="ask" aria-label="Question and feedback"></section><div class="divider" role="separator" tabindex="0" aria-orientation="vertical" aria-label="Resize the two sides" aria-valuemin="28" aria-valuemax="68"></div><section class="work" aria-label="Answers"></section></div>
    <div class="labbar">${at ? `<a class="btn ghost" rel="prev" href="${setLink(set.id, set.qs[at - 1])}">${ICON('left')}<span>Previous</span></a>` : '<span></span>'}<div class="row acts"></div>${at < set.qs.length - 1 ? `<a class="btn ghost" rel="next" href="${setLink(set.id, set.qs[at + 1])}"><span>Next</span>${ICON('right')}</a>` : run ? '<button type="button" class="btn ghost" data-do="hand">Submit paper</button>' : wholeWeek ? '<button type="button" class="btn ghost" data-do="week">Submit week</button>' : `<a class="btn ghost" href="#/bank"><span>All sets</span>${ICON('right')}</a>`}</div>`}</div><h1 class="sr">Question ${at + 1}, ${esc(set.names.join(', '))}</h1>`;
  const pills = () => {
    set.qs.forEach((x, i) => {
      const a = $(`.strip [data-at="${x.key}"]`, m), s = run ? '' : stateOf(x), ans = BK.has(chosen(x, run)), fl = run && bs.run.flag[x.key], sv = !run && bs.saved[x.key];
      a.className = `${s} ${!s && ans ? 'ans' : ''} ${x === q && !list ? 'on' : ''}`; a.innerHTML = `${i + 1}${fl ? ICON('flag', 'mk') : sv ? ICON('bookmark', 'mk') : ''}`;
      const says = `Question ${i + 1}${s ? ', ' + WORDS[s].toLowerCase() : ans ? ', answered' : ''}${fl ? ', marked for review' : ''}${sv ? ', saved' : ''}`; a.setAttribute('aria-label', says); a.title = says;
    });
    $('.strip-n', tools).textContent = run ? `${set.qs.filter(x => BK.has(bs.run.ans[x.key])).length} of ${set.qs.length} answered` : `${doneIn(set.qs)} of ${set.qs.length} done`;
  };
  const paint = (x, box) => {
    box = box || $(`[data-q="${x.key}"]`, m); const v = bs.done[x.key];
    $('.ask', box).innerHTML = askSide(x, set, run); $('.work', box).innerHTML = pickSide(x, run);
    const acts = list ? $('.acts', box) : $('.labbar .acts', m); acts.innerHTML = run ? `<button type="button" class="btn ghost" data-do="wipe" ${BK.has(chosen(x, true)) ? '' : 'disabled'}>Clear answer</button>` : actSide(x);
    if (v && !run) $('.ask', box).classList.add('told');
  };
  const put = (x, a) => { const o = run ? bs.run.ans : bs.draft; if (BK.has(a)) o[x.key] = a; else delete o[x.key]; saveBank(); pills(); const btn = (list ? $(`[data-q="${x.key}"]`, m) : m).querySelector('[data-do=check],[data-do=wipe]'); if (btn) btn.disabled = !BK.has(a); };
  const settle = (x, s, a) => { bs.done[x.key] = { s, a }; delete bs.draft[x.key]; learn(x, s); saveBank(); paint(x); pills(); renderSide(); const f = $(`[data-q="${x.key}"] .fb`, m); if (f && !list) f.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  const pick = (x, L) => {
    if (!run && bs.done[x.key]) return; const was = chosen(x, run) || [], a = x.several ? was.includes(L) ? was.filter(k => k !== L) : [...was, L].sort() : [L];
    put(x, a); $$(`[data-q="${x.key}"] [data-pick]`, m).forEach(p => { const on = a.includes(p.dataset.pick); p.classList.toggle('on', on); p.setAttribute('aria-pressed', on); });
  };
  const act = (name, x) => {
    if (name === 'check') { const a = bs.draft[x.key]; if (BK.has(a)) settle(x, BK.mark(x, a), a); }
    else if (name === 'show') settle(x, 'shown', bs.draft[x.key] || (x.options.length ? [] : ''));
    else if (name === 'again') { delete bs.done[x.key]; delete bs.draft[x.key]; saveBank(); paint(x); pills(); renderSide(); const i = $(`[data-q="${x.key}"] [data-typed]`, m); if (i) i.focus(); }
    else if (name === 'wipe') { put(x, null); paint(x); }
    else if (name === 'save') { if (bs.saved[x.key]) delete bs.saved[x.key]; else bs.saved[x.key] = 1; saveBank(); const t = $(`[data-q="${x.key}"] [data-do=save]`, m), on = !!bs.saved[x.key]; t.classList.toggle('on', on); t.setAttribute('aria-pressed', on); $('span', t).textContent = on ? 'Saved' : 'Save'; pills(); renderSide(); }
    else if (name === 'flag') { if (bs.run.flag[x.key]) delete bs.run.flag[x.key]; else bs.run.flag[x.key] = 1; saveBank(); paint(x); pills(); }
    else if (name === 'notes') peek(x.topic);
    else if (name === 'week') handWeek(set.week);
    else if (name === 'hand') handPaper();
  };
  m.onclick = e => { const t = e.target.closest('[data-pick],[data-do]'); if (!t || t.disabled) return; const box = t.closest('[data-q]'), x = box ? b.byKey[box.dataset.q] : q; t.dataset.pick ? pick(x, t.dataset.pick) : act(t.dataset.do, x); };
  m.oninput = e => { if (e.target.matches('[data-typed]')) put(b.byKey[e.target.closest('[data-q]').dataset.q], e.target.value); };
  tools.onclick = e => { const t = e.target.closest('button'); if (!t) return; if (t.dataset.do) return act(t.dataset.do, q); bs.list = !!t.dataset.list; saveBank(); render(); };
  wireBar(m);
  const keys = e => {
    if (e.ctrlKey || e.metaKey || e.altKey || $('dialog[open]')) return;
    const el = document.activeElement, typed = el && el.matches('[data-typed]');
    if (e.key === 'Enter' && typed) { e.preventDefault(); if (!run) act('check', b.byKey[el.closest('[data-q]').dataset.q]); return; }
    if (list || typed || /INPUT|SELECT|TEXTAREA/.test(el.tagName) || el.matches('.divider')) return;
    const L = e.key.length === 1 ? /[1-8]/.test(e.key) ? BK.LETTERS[e.key - 1] : e.key.toUpperCase() : '';
    if (L && BK.LETTERS.indexOf(L) >= 0 && BK.LETTERS.indexOf(L) < q.options.length) pick(q, L);
    else if (e.key === 'Enter' && !run && !el.matches('a,button,summary') && !bs.done[q.key]) act('check', q);
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const x = set.qs[at + (e.key === 'ArrowRight' ? 1 : -1)]; if (x) location.hash = setLink(set.id, x); }
  };
  document.addEventListener('keydown', keys);
  let stop = () => {};
  if (run) stop = startClock($('.clock', tools));
  spy = () => { document.removeEventListener('keydown', keys); m.onclick = m.oninput = tools.onclick = null; stop(); };
  if (list) { set.qs.forEach(x => paint(x, $('#q-' + CSS.escape(x.key), m))); $$('.strip [data-at]', m).forEach(a => a.addEventListener('click', e => { e.preventDefault(); $('#q-' + CSS.escape(a.dataset.at), m).scrollIntoView({ block: 'start' }); })); if (at) setTimeout(() => { const o = $('#q-' + CSS.escape(q.key), m); if (o) o.scrollIntoView({ block: 'start', behavior: 'instant' }); }); }
  else { paint(q); wireSplit(m, 'bankSplit', 52); const i = $('[data-typed]', m); if (i && !i.readOnly && innerWidth >= 900) i.focus({ preventScroll: true }); }
  pills(); const on = $('.strip .on', m); if (on) on.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' });
}

/* ---------- Small windows on top of the page ---------- */
function pop(html, cls) {
  const d = document.createElement('dialog'); d.className = 'pop ' + (cls || ''); d.innerHTML = html; document.body.append(d);
  d.addEventListener('close', () => d.remove()); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-shut]') || e.target.closest('a')) d.close(); });
  d.showModal(); return d;
}
function sure(title, text, yes, no, fn) { const d = pop(`<h2>${title}</h2><p>${text}</p><div class="row">${no ? `<button type="button" class="btn ghost" data-shut>${no}</button>` : ''}<button type="button" class="btn" data-yes ${no ? '' : 'data-shut'}>${yes}</button></div>`); const y = $('[data-yes]', d); y.focus(); if (fn) y.onclick = () => { d.close(); fn(); }; }
const lessonLinks = t => { const own = t.lessons.map(l => EVERY.find(x => `${x.c.id}/${x.s.id}` === l)).filter(Boolean); return own.length ? `<p class="near">Lessons on this: ${own.map(x => `<a href="#/${x.go}">${esc(x.s.h)}</a>`).join('')}</p>` : ''; };
const peek = t => pop(`<header><h2>${esc(t.t)}</h2><button type="button" class="ib" data-shut aria-label="Close">${ICON('close')}</button></header><div class="pop-in note">${BK.draw(t.notes)}${lessonLinks(t)}</div>`, 'side');

/* ---------- Submit a week ---------- */
function handWeek(w) {
  const open = w.qs.filter(q => !bs.done[q.key] && BK.has(bs.draft[q.key])), n = open.length + doneIn(w.qs), t = w.qs.length;
  const hand = () => { open.forEach(q => { const a = bs.draft[q.key], s = BK.mark(q, a); bs.done[q.key] = { s, a }; delete bs.draft[q.key]; learn(q, s); }); saveBank(); go('bank/score/' + w.n); };
  if (!n) return sure('Nothing to submit yet', `Answer a few questions of week ${w.n} first.`, 'Close');
  n < t && open.length ? sure(`Submit week ${w.n}?`, `${n} of ${t} answered. The ${t - n} left blank can still be answered later.`, 'Submit week', 'Keep going', hand) : hand();
}

/* ---------- Results: one look for a timed paper and for a week ---------- */
function resultPage(m, x) {
  const count = s => x.qs.filter(q => x.state(q) === s).length, sum = (l, f) => l.reduce((n, q) => n + f(q), 0), got = q => x.state(q) === 'shown' ? 0 : BK.earned(q, x.answer(q));
  const parts = x.parts.map(p => ({ ...p, g: sum(p.qs, got), t: sum(p.qs, q => q.marks) })).filter(p => p.t), low = parts.filter(p => p.g < p.t && p.qs.some(q => x.state(q))).sort((a, b) => (b.t - b.g) - (a.t - a.g))[0], total = sum(x.qs, q => q.marks), g = sum(x.qs, got);
  m.innerHTML = cover(`${numb(g)} of ${numb(total)} marks`, x.lede, `<a href="#/bank">Question bank</a>`, `<div class="row">${x.buttons}</div>`) + `<div class="wrap page">
    <dl class="tally">${[['ok', 'Correct'], ['part', 'Partly'], ['no', 'Wrong'], ['shown', 'Answer shown'], ['', 'Blank']].filter(([s]) => s !== 'shown' || count(s)).map(([s, t]) => `<div class="${s || 'blank'}"><dt>${t}</dt><dd>${count(s)}</dd></div>`).join('')}${x.time ? `<div><dt>Time</dt><dd>${x.time}</dd></div>` : ''}</dl>
    <section><h2>Every question</h2><ol class="grid">${x.qs.map((q, i) => { const s = x.state(q); return `<li><a class="${s}" href="${setLink(x.set, q)}" aria-label="Question ${i + 1}, ${s ? WORDS[s] : 'blank'}">${i + 1}${stateIcon(s)}</a></li>`; }).join('')}</ol></section>
    <section><h2>${x.partsName}</h2>${low ? `<p class="sub">Most marks are waiting in ${esc(low.t0)}. <a href="#/bank/${low.go}">Practise it</a> or <a href="#/bank/notes/${low.note}">read the notes</a>.</p>` : ''}<ul class="bars">${parts.map(p => `<li><a href="#/bank/${p.go}">${esc(p.t0)}</a><i style="--g:${p.g / p.t}"></i><b>${numb(p.g)} / ${numb(p.t)}</b></li>`).join('')}</ul></section></div>`;
}
function bankScore(m, w) {
  const nx = bank().weeks[bank().weeks.indexOf(w) + 1], bad = w.qs.find(q => /^(no|part)$/.test(stateOf(q))), blank = w.qs.find(q => !stateOf(q));
  resultPage(m, { qs: bankSet('week-' + w.n).qs, set: 'week-' + w.n, state: stateOf, answer: q => bs.done[q.key] && bs.done[q.key].a, lede: `Week ${w.n}: ${esc(w.t)}`, partsName: 'Marks by topic', parts: w.topics.map(t => ({ t0: t.t, qs: t.qs, go: 'topic-' + t.id, note: t.id })),
    buttons: `${bad ? `<a class="btn" href="${setLink('week-' + w.n, bad)}">Review mistakes</a>` : blank ? `<a class="btn" href="${setLink('week-' + w.n, blank)}">Do the blank ones</a>` : ''}<button type="button" class="btn ghost" id="redo">Start this week again</button>${nx ? `<a class="plain" href="#/bank/week-${nx.n}">Next: week ${nx.n}</a>` : ''}` });
  $('#redo').onclick = () => sure(`Start week ${w.n} again?`, 'This clears your answers for this week only.', 'Clear and start', 'Cancel', () => { w.qs.forEach(q => { delete bs.done[q.key]; delete bs.draft[q.key]; }); saveBank(); go('bank/week-' + w.n); });
}

/* ---------- A whole paper against the clock ---------- */
const timeLeft = () => bs.run.min ? bs.run.min * 60 - bs.run.used : bs.run.used;
function startClock(el) {
  let last = performance.now(), n = 0; const tick = () => { const now = performance.now(); bs.run.used += (now - last) / 1000; last = now; };
  const draw = () => { $('b', el).textContent = clockText(timeLeft()); el.classList.toggle('low', !!bs.run.min && timeLeft() <= 300); el.title = bs.run.min ? 'Time left' : 'Time used'; };
  const beat = setInterval(() => { tick(); if (bs.run.min && timeLeft() <= 0) return endPaper(true); draw(); if (++n % 5 === 0) saveBank(); }, 1000), leave = () => { tick(); saveBank(); };
  draw(); addEventListener('pagehide', leave);
  return () => { clearInterval(beat); removeEventListener('pagehide', leave); if (bs.run) leave(); };
}
function setUpPaper(id) {
  const p = bank().papers.find(x => x.id === id), halves = [...new Set(p.qs.map(q => q.half))].map(h => p.qs.filter(q => q.half === h)), one = halves.find(l => !l.some(q => bs.done[q.key])) || halves[0], sum = l => numb(l.reduce((n, q) => n + q.marks, 0)), radio = (name, v, on, t, small) => `<label><input type="radio" name="${name}" value="${v}" ${on ? 'checked' : ''}><span>${t}${small ? `<small>${small}</small>` : ''}</span></label>`;
  const d = pop(`<form method="dialog"><h2>${p.t}</h2><p>Answers and explanations stay hidden until you submit.</p>${bs.run ? '<p class="care1">You have an unfinished paper. Starting this one replaces it.</p>' : ''}
    ${halves.length > 1 ? `<fieldset><legend>Questions</legend>${radio('len', 'one', true, 'As long as the exam', `${one.length} questions, ${sum(one)} marks`)}${radio('len', 'all', false, 'Both sets together', `${p.qs.length} questions, ${sum(p.qs)} marks`)}</fieldset>` : `<p>${p.qs.length} questions, ${sum(p.qs)} marks.</p>`}
    <fieldset class="short"><legend>Time</legend>${[45, 60, 90, 120, 180, 0].map(n => radio('min', n, n === bs.min, n ? n + ' min' : 'No limit')).join('')}</fieldset><p class="tiny">If you leave the page, the clock stops and you can go on later.</p><div class="row"><button type="button" class="btn ghost" data-shut>Cancel</button><button class="btn" value="go">Start</button></div></form>`);
  d.addEventListener('close', () => { if (d.returnValue !== 'go') return; const f = new FormData($('form', d)), qs = f.get('len') === 'one' ? one : p.qs; bs.min = +f.get('min'); bs.run = { p: id, keys: qs.map(q => q.key), min: bs.min, used: 0, ans: {}, flag: {}, at: qs[0].key }; saveBank(); go('bank/timed'); });
}
function handPaper() { const n = Object.keys(bs.run.ans).length, t = bs.run.keys.length, f = Object.keys(bs.run.flag).length; sure('Submit this paper?', `${n} of ${t} answered${t - n ? `, ${t - n} left blank` : ''}${f ? `, ${f} marked for review` : ''}.`, 'Submit paper', 'Keep going', () => endPaper(false)); }
function endPaper(late) {
  if (spy) { spy(); spy = null; } $$('dialog[open]').forEach(d => d.close());
  const x = bs.run, qs = x.keys.map(k => bank().byKey[k]), score = qs.reduce((n, q) => n + BK.earned(q, x.ans[q.key]), 0), total = qs.reduce((n, q) => n + q.marks, 0), old = bs.res[x.p];
  qs.forEach(q => { const a = x.ans[q.key]; delete bs.draft[q.key]; if (BK.has(a)) { const s = BK.mark(q, a); bs.done[q.key] = { s, a }; learn(q, s); } }); // left blank: what you answered before, while practising, stays
  bs.res[x.p] = { keys: x.keys, ans: x.ans, used: Math.round(x.used), late, best: Math.round(Math.max(score / total * 100, old ? old.best : 0)) }; bs.run = null; saveBank(); go('bank/result/' + x.p);
}
function bankResult(m, id) {
  const r = bs.res[id], b = bank(), p = b.papers.find(x => x.id === id), qs = r.keys.map(k => b.byKey[k]).filter(Boolean), state = q => BK.has(r.ans[q.key]) ? BK.mark(q, r.ans[q.key]) : '';
  resultPage(m, { qs, set: 'paper-' + id, state, answer: q => r.ans[q.key], time: clockText(r.used), lede: `${p.t}, timed paper${r.late ? '. It was submitted when the time ran out' : ''}. Your best so far is ${r.best}%.`, partsName: 'Marks by week', parts: b.weeks.map(w => ({ t0: `Week ${w.n}: ${w.t}`, qs: qs.filter(q => q.week === w), go: 'week-' + w.n, note: w.topics[0].id })), buttons: `<a class="btn" href="#/bank/paper-${id}">Review with answers</a><button type="button" class="btn ghost" data-paper="${id}">Take it again</button>` });
  $$('[data-paper]', m).forEach(x => x.onclick = () => setUpPaper(x.dataset.paper));
}

/* ---------- Short notes ---------- */
function bankNotes(m, t) {
  const all = bank().weeks.flatMap(w => w.topics), i = all.indexOf(t), a = all[i - 1], z = all[i + 1];
  m.innerHTML = cover(esc(t.t), '', `Week ${t.w.n}: ${esc(t.w.t)}`, `<div class="row"><a class="btn" href="#/bank/topic-${t.id}">Practise ${many(t.qs.length, 'question')}</a></div>`) + `<div class="wrap page note">${BK.draw(t.notes)}${lessonLinks(t)}</div>`;
  if (a || z) setFoot({ go: 'bank/notes/' + (a || t).id, t: (a || t).t }, { go: 'bank/notes/' + (z || t).id, t: (z || t).t });
}

/* ---------- First page of the bank ---------- */
function bankHome(m) {
  const b = bank(), n = doneIn(b.all);
  const cmds = {}; b.all.forEach(q => q.commands.forEach(c => { cmds[c] = (cmds[c] || 0) + 1; }));
  const main = bs.run ? `<a class="btn" href="#/bank/timed">Go on with the timed paper, ${clockText(timeLeft())} ${bs.run.min ? 'left' : 'used'}</a>` : bs.last && n ? `<a class="btn" href="#/bank/${bs.last}">Continue where you stopped${ICON('right')}</a>` : `<a class="btn" href="#/bank/week-1">Start with week 1${ICON('right')}</a>`;
  m.innerHTML = cover('Question bank', `${b.all.length} questions from ${b.papers.length} End Term papers, each with an explanation.`, '', `<form class="bfind" role="search">${ICON('search')}<input aria-label="Search the questions" placeholder="Search the questions: uniq, crontab, exit status" autocomplete="off"><button class="btn">Search</button></form><div class="row">${main}<a class="plain" href="#/bank/all">All questions</a></div>`) + `<div class="wrap page bankhome">
    <section><h2>By week</h2><ol class="wkgrid">${b.weeks.map(w => { const d = doneIn(w.qs); return `<li><a href="#/bank/week-${w.n}"><span class="n">${w.n}</span><b>${esc(w.t)}</b><small>${d ? `${d} of ${w.qs.length} done` : many(w.qs.length, 'question')}</small>${d ? `<i class="fillbar" style="width:${d / w.qs.length * 100}%"></i>` : ''}</a></li>`; }).join('')}</ol></section>
    <section><h2>By year</h2><ul class="papers">${b.papers.map(p => { const d = doneIn(p.qs), r = bs.res[p.id], on = bs.run && bs.run.p === p.id, [mon, yr] = p.t.split(' '); return `<li><a class="ptop" href="#/bank/paper-${p.id}"><span><small>${mon}</small><b>${yr}</b></span><span class="pinfo">${d ? `${d} of ${many(p.qs.length, 'question')} done` : many(p.qs.length, 'question')}</span>${d ? `<i class="fillbar" style="width:${d / p.qs.length * 100}%"></i>` : ''}</a><div><a href="#/bank/paper-${p.id}">Practise</a>${on ? '<a href="#/bank/timed">Continue</a>' : `<button type="button" data-paper="${p.id}" title="Sit this paper against the clock">${ICON('clock')}Timed</button>`}</div>${r ? `<a class="best" href="#/bank/result/${p.id}">Best result ${r.best}%</a>` : ''}</li>`; }).join('')}</ul></section>
    <section><h2>By command</h2><div class="tags">${Object.entries(cmds).sort((x, y) => y[1] - x[1]).slice(0, 10).map(([c, k]) => `<a class="chip" href="#/bank/cmd-${encodeURIComponent(c)}">${esc(c)} <i>${k}</i></a>`).join('')}</div></section>
    ${n || Object.keys(bs.draft).length || Object.keys(bs.res).length ? '<p class="tiny"><button type="button" class="link" id="bankWipe">Clear all my answers in the question bank</button></p>' : ''}</div>`;
  $('.cover', m).classList.add('tight');
  const f = $('.bfind', m); f.onsubmit = e => { e.preventDefault(); const v = $('input', f).value.trim(); if (v) go('bank/find-' + encodeURIComponent(v).replace(/~/g, '%7E')); };
  $$('[data-paper]', m).forEach(x => x.onclick = () => setUpPaper(x.dataset.paper));
  const wipe = $('#bankWipe'); if (wipe) wipe.onclick = () => sure('Clear all answers?', 'Answers, mistakes and results in the question bank are removed. Saved questions stay.', 'Clear', 'Cancel', () => { Object.assign(bs, { done: {}, draft: {}, miss: {}, res: {}, run: null, last: '' }); saveBank(); render(); });
}

/* ---------- Side column ---------- */
function bankRail() {
  const b = bank(), row = (id, icon, t) => `<li class="set"><a href="#/bank/${id}" data-go-to="${id}">${ICON(icon)}<span class="nm">${t}</span><span class="cnt" data-bank="${id}"></span></a></li>`;
  return `<nav class="sets" aria-label="Question bank"><p class="group">End Term questions</p><ol>${row('all', 'layers', 'All questions')}${row('notes', 'bulb', 'Short notes')}${row('mistakes', 'reset', 'Mistakes')}${row('saved', 'bookmark', 'Saved')}</ol>
    <p class="group gap">Week by week</p><ol>${b.weeks.map(w => `<li class="set"><button type="button" data-week="${w.n}" aria-expanded="false">${ICON('folder', 'shut')}${ICON('open', 'open')}<span class="nm"><small>Week ${w.n}</small>${esc(w.t)}</span><span class="cnt" data-bank="week-${w.n}"></span></button><div class="fold"><div><ol class="files"><li><a href="#/bank/week-${w.n}" data-go-to="week-${w.n}">Whole week</a></li>${w.topics.map(t => `<li><a href="#/bank/topic-${t.id}" data-go-to="topic-${t.id}">${esc(t.t)}</a></li>`).join('')}</ol></div></div></li>`).join('')}</ol>
    <p class="group gap">Year by year</p><ol>${b.papers.map(p => row('paper-' + p.id, 'clipboard', p.t)).join('')}</ol></nav>`;
}
function markBank(box, r) {
  const b = bank(), set = (id, n, t) => { const c = $(`[data-bank="${id}"]`, box); if (!c) return; const full = t && n === t; c.textContent = full ? '✓' : t === undefined ? n || '' : n ? `${n}/${t}` : t; c.classList.toggle('full', !!full); };
  set('all', doneIn(b.all), b.all.length); set('mistakes', Object.keys(bs.miss).length); set('saved', Object.keys(bs.saved).length);
  b.weeks.forEach(w => set('week-' + w.n, doneIn(w.qs), w.qs.length)); b.papers.forEach(p => set('paper-' + p.id, doneIn(p.qs), p.qs.length));
  const parts = (r.a || '').split('~'), w = parts.map(p => p.startsWith('week-') ? p.slice(5) : p.startsWith('topic-') && b.topics[p.slice(6)] ? b.topics[p.slice(6)].w.n : r.a === 'notes' && b.topics[r.b] ? b.topics[r.b].w.n : '').find(Boolean);
  if (!shown || shown.a !== r.a || shown.view !== r.view) openWeek = w || openWeek || '';
  $$('[data-go-to]', box).forEach(a => { if (a.closest('.files')) return; a.parentElement.classList.toggle('here', a.classList.contains('on')); });
  foldWeeks(box);
}
function bankRoute(r) {
  const b = bank(), out = []; if (!r.a) return out;
  if (r.a === 'notes') { const n = b.topics[r.b]; out.push(seg(n ? n.t : 'Short notes', Object.values(b.topics).map(x => ({ go: 'bank/notes/' + x.id, t: x.t, here: x === n })))); return out; }
  if (r.a === 'timed') { const p = bs.run && b.papers.find(x => x.id === bs.run.p); out.push(seg1(p ? `${p.t}, timed` : 'Timed paper')); return out; }
  if (r.a === 'score' || r.a === 'result') { out.push(seg1('Result')); return out; }
  // two lists, the week and the year. Choosing in one keeps what the other says.
  const parts = r.a.split('~'), own = parts.find(p => /^(week|topic)-/.test(p)), pap = parts.find(p => p.startsWith('paper-')), t = own && own.startsWith('topic') ? b.topics[own.slice(6)] : null, w = t ? t.w : own && b.weeks.find(x => 'week-' + x.n === own), paper = pap && b.papers.find(x => 'paper-' + x.id === pap);
  const rest = parts.filter(p => p !== own && p !== pap && p !== 'all'), mix = (...ids) => 'bank/' + ([...rest, ...ids].filter(Boolean).join('~') || 'all');
  if (rest.length) { let q = rest[0]; try { q = decodeURIComponent(q); } catch (e) {} out.push(seg1({ mistakes: 'Mistakes', saved: 'Saved' }[q] || (q.startsWith('cmd-') ? q.slice(4) : `“${q.replace(/^find-/, '')}”`))); }
  out.push(seg(t ? t.t : w ? 'Week ' + w.n : 'All weeks', [{ go: mix(pap), t: 'All weeks', n: '', here: !w }, ...b.weeks.map(x => ({ go: mix('week-' + x.n, pap), t: x.t, n: x.n, done: doneIn(x.qs) === x.qs.length, here: x === w }))], 'p-pick'));
  out.push(seg(paper ? paper.t : 'All years', [{ go: mix(own), t: 'All years', here: !paper }, ...b.papers.map(x => ({ go: mix(own, 'paper-' + x.id), t: x.t, here: x === paper }))], 'p-pick'));
  return out;
}
