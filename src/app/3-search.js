/* ================= Search, in place ================= */
let index = null;
function buildIndex() {
  index = [];
  const put = (k, t, sub, go, txt) => index.push({ k, t, sub, go, txt: (t + ' ' + (txt || '') + ' ' + sub).toLowerCase() });
  ALL.forEach(({ w, pi, s, go }) => { put('Lessons', s.h, `${weekName(w)}, ${w.parts[pi][2]}`, go, strip([s.sum, s.html, s.take].filter(Boolean).join(' '))); (s.cmds || []).forEach(k => put('Commands', k[0], k[1], go)); });
  SETS.forEach(st => st.labs.forEach((l, i) => put('Labs', l.t === 'Find the bug' ? l.task : l.t, st.t, `labs/${st.id}/${i + 1}`, l.task)));
  bank().all.forEach(q => put('Exam questions', q.title, `${q.paper.t}, week ${q.week.n}: ${q.topic.t}`, `bank/week-${q.week.n}/${q.key}`, BK.words(q)));
  PLACES.slice(1).forEach(p => put('Pages', p.t, p.d, p.go));
  TOOLS.forEach(g => g.items.filter(inCourse).forEach(x => put('Pages', x.t, x.d, x.go)));
  LECT.forEach(w => w.lectures.forEach(l => l.items.forEach(it => put('Lecture topics', it.x, `Week ${w.week}, ${l.title}, at ${it.t}`, 'map'))));
}
function initSearch() {
  const form = $('#search'), input = $('#q'), box = $('#results'); let sel = 0;
  const close = () => { box.hidden = true; input.setAttribute('aria-expanded', 'false'); };
  const draw = () => {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean); $('#qx').hidden = !input.value;
    if (!words.length) return close();
    if (!index) buildIndex();
    const rank = e => { const t = e.t.toLowerCase(); return words.reduce((n, w) => n + (t === w ? 12 : t.startsWith(w) ? 6 : t.includes(w) ? 3 : 0), 0); };
    const hits = index.filter(e => words.every(w => e.txt.includes(w))).map(e => ({ e, n: rank(e) })).sort((a, b) => b.n - a.n), max = { Lessons: 5, Commands: 5, Labs: 4, 'Exam questions': 4, Pages: 2, 'Lecture topics': 3 };
    const html = ['Lessons', 'Commands', 'Labs', 'Exam questions', 'Pages', 'Lecture topics'].map(k => { const list = hits.filter(h => h.e.k === k).slice(0, max[k]); return list.length ? `<h2>${k}</h2>${list.map(({ e }) => `<a href="#/${e.go}" role="option">${k === 'Commands' ? `<code>${esc(e.t)}</code>` : `<b>${esc(e.t)}</b>`}<small>${esc(e.sub)}</small></a>`).join('')}` : ''; }).join('');
    box.innerHTML = html || `<p>Nothing matches “${esc(input.value)}”. Try a shorter word.</p>`; box.hidden = false; box.scrollTop = 0; input.setAttribute('aria-expanded', 'true'); mark(0);
  };
  const mark = i => { const a = $$('a', box); if (!a.length) return; sel = (i + a.length) % a.length; a.forEach((x, k) => x.classList.toggle('sel', k === sel)); a[sel].scrollIntoView({ block: 'nearest' }); };
  const leave = () => { input.value = ''; draw(); input.blur(); };
  input.oninput = draw; input.onfocus = () => { if (input.value) draw(); };
  $('#qx').onclick = () => { input.value = ''; draw(); input.focus(); };
  form.onsubmit = e => { e.preventDefault(); const a = $$('a', box)[sel]; if (a && !box.hidden) { const h = a.getAttribute('href'); leave(); location.hash = h; } };
  box.addEventListener('click', e => { if (e.target.closest('a')) leave(); });
  form.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); mark(sel + (e.key === 'ArrowDown' ? 1 : -1)); } else if (e.key === 'Escape') { if (input.value) leave(); else input.blur(); } });
  document.addEventListener('pointerdown', e => { if (!form.contains(e.target)) close(); });
  const reveal = () => { if (innerWidth < 900) document.body.classList.add('drawer'); else fold(false); setTimeout(() => { input.focus(); input.select(); }, 60); };
  $('#miniSearch').onclick = reveal;
  document.addEventListener('keydown', e => { const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName); if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && !document.activeElement.closest('.tt')) || (e.key === '/' && !typing)) { e.preventDefault(); reveal(); } });
}
function fold(on) { document.documentElement.dataset.nav = on ? 'mini' : ''; store.set('mini', !!on); const b = $('#foldBtn'); b.setAttribute('aria-expanded', !on); b.title = on ? 'Unfold the side column' : 'Fold the side column'; b.setAttribute('aria-label', b.title); }
/* The width of the side column. Drag its edge: at most a quarter of the window, and when it gets very narrow it folds to its icons. */
function setSide(px) { const el = document.documentElement; if (px) el.style.setProperty('--side-w', px + 'px'); else el.style.removeProperty('--side-w'); }
function initGrip() {
  const g = $('#grip'), rem = () => parseFloat(getComputedStyle(document.documentElement).fontSize), min = () => 13.5 * rem(), max = () => Math.max(min(), innerWidth / 4);
  const size = x => { const small = x < min() * .72, w = Math.round(Math.min(max(), Math.max(min(), x))); if (small !== (document.documentElement.dataset.nav === 'mini')) fold(small); if (!small) { setSide(w); store.set('side', w); } g.setAttribute('aria-valuenow', small ? 0 : w); };
  setSide(store.get('side', 0));
  g.onpointerdown = e => { e.preventDefault(); g.setPointerCapture(e.pointerId); document.body.classList.add('sizing'); };
  g.onpointermove = e => { if (g.hasPointerCapture(e.pointerId)) size(e.clientX); };
  g.onpointerup = g.onpointercancel = () => document.body.classList.remove('sizing');
  g.ondblclick = () => { fold(false); setSide(0); store.set('side', 0); };
  g.onkeydown = e => { const d = { ArrowLeft: -20, ArrowRight: 20 }[e.key]; if (!d) return; e.preventDefault(); const mini = document.documentElement.dataset.nav === 'mini', w = $('#rail').offsetWidth; size(mini ? (d > 0 ? min() : 0) : w <= min() + 1 && d < 0 ? 0 : w + d); };
}
