/* ================= Right side of the top bar =================
   Home has the course switch. Every other page has what you need next on that page.
   Labs and the question bank fill the bar themselves (7-labs.js, 7b-bank.js). */
const tl = (go, icon, t, title) => `<a class="tl" href="#/${go}" title="${title || t}">${ICON(icon)}<span>${t}</span></a>`;
function lessonBar(r) {
  const x = ALL.find(y => y.c.id === r.a && y.s.id === r.b) || ALL.filter(y => y.c.id === r.a).pop(), quiz = r.b === 'quiz', done = !quiz && lessonDone(x), w = bank().weeks.some(k => k.n === x.w.n);
  return `${labSet(x.c.id) ? tl('labs/' + x.c.id, 'terminal', 'Labs', 'Labs on ' + esc(x.c.title)) : ''}${w ? tl('bank/week-' + x.w.n, 'exam', 'Exam questions', 'End Term questions of week ' + x.w.n) : ''}${quiz ? '' : `<button type="button" class="tl mark ${done ? 'on' : ''}" data-bar="done" aria-pressed="${done}">${ICON('check')}<span>${done ? 'Read' : 'Mark as read'}</span></button>`}`;
}
function pageBar(r) {
  const say = t => `<span class="strip-n">${t}</span>`, nx = nextLesson(), labs = SETS.flatMap(s => s.labs);
  if (r.view === 'home') return '';
  if (r.view === 'ch') return lessonBar(r);
  if (r.view === 'lessons') return say(`${ALL.filter(lessonDone).length} of ${ALL.length} read`) + (nx ? tl(nx.go, 'play', 'Continue', esc(nx.s.h)) : '');
  if (r.view === 'labs') return r.a === 'free' ? tl('cheat', 'table', 'Cheat sheet') + tl('labs', 'terminal', 'All labs') : say(`${labs.filter(solved).length} of ${labs.length} solved`) + tl('labs/free', 'terminal', 'Free terminal');
  if (r.view === 'bank') {
    const b = bank(), miss = Object.keys(bs.miss).length, saved = Object.keys(bs.saved).length, t = r.a === 'notes' && (b.topics[r.b] || Object.values(b.topics)[0]);
    if (t) return say(`${doneIn(t.qs)} of ${t.qs.length} done`) + tl('bank/topic-' + t.id, 'exam', 'Questions', 'Questions on ' + esc(t.t));
    return say(`${doneIn(b.all)} of ${b.all.length} done`) + (miss ? tl('bank/mistakes', 'reset', many(miss, 'mistake'), 'Practise what went wrong') : '') + (saved ? tl('bank/saved', 'bookmark', `${saved} saved`, 'Questions you saved') : '') + tl('bank/notes', 'bulb', 'Short notes');
  }
  if (r.view === 'cheat') return tl('cards', 'cards', 'Flashcards', 'Learn these commands by heart') + tl('labs/free', 'terminal', 'Free terminal', 'Try a command');
  return tl('cheat', 'table', 'Cheat sheet') + tl('bank', 'exam', 'Question bank');
}
function drawBar(r) {
  document.body.classList.toggle('athome', r.view === 'home'); if (document.body.classList.contains('full') && r.a !== 'free') return;
  const el = $('#tools'); el.innerHTML = pageBar(r);
  el.onclick = e => { if (e.target.closest('[data-bar=done]')) $('#lesDone').click(); };
}

/* ---------- Focus: only the page. The button, or the key F, turns it on and off; Escape leaves it ---------- */
function setFocus(on) { document.documentElement.toggleAttribute('data-focus', on); $('#focusBtn').setAttribute('aria-pressed', on); $('#focusBtn').title = on ? 'Leave focus (F or Esc)' : 'Focus: only the page (F)'; }
function initFocus() {
  const on = () => document.documentElement.hasAttribute('data-focus'); $('#focusBtn').onclick = () => setFocus(!on());
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input,textarea,select,[contenteditable],dialog') || $('dialog[open]')) return;
    if (e.key === 'f' || e.key === 'F') setFocus(!on()); else if (e.key === 'Escape' && on() && !$('.menu [aria-expanded=true]')) setFocus(false);
  });
}
