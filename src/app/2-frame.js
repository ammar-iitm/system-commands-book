/* The frame: top bar with the path, side column, colour menu. */
let spy = null, shown = null;
function render(opts) {
  let r = route();
  const to = path => { history.replaceState(null, '', '#/' + path); r = route(); };
  if (MOVED[r.view]) to(MOVED[r.view]);
  // a link into the other course changes the course
  if ((r.view === 'ch' && CHAPTERS.some(c => c.id === r.a) && !CH.some(c => c.id === r.a)) || (r.view === 'labs' && r.a && !labSet(r.a) && ALL_SETS.some(s => s.id === r.a)) || TOOLS.some(g => g.items.some(t => !inCourse(t) && t.go === r.view))) chooseCourse('linux');
  // a chapter without a lesson, or a lesson that does not exist, opens the first unread lesson of that chapter
  if (r.view === 'ch' && r.b !== 'quiz' && !ALL.some(x => x.c.id === r.a && x.s.id === r.b)) { const own = ALL.filter(x => x.c.id === r.a), x = own.find(y => !lessonDone(y)) || own[0] || ALL[0]; to(x.go); }
  const m = main(), y = window.scrollY, keep = opts && opts.keepScroll;
  if (spy) { spy(); spy = null; }
  $('#tools').innerHTML = ''; document.body.classList.toggle('inbank', r.view === 'bank');
  document.body.classList.toggle('full', (r.view === 'labs' && !!r.a) || (r.view === 'bank' && !!r.a && !/^(notes|result|score)$/.test(r.a))); document.body.classList.toggle('reading', r.view === 'ch');
  // a new page fades in; redrawing the same page in place does not
  document.body.classList.toggle('still', !!keep);
  renderSide(r); renderRoute(r); setFoot(); closeDrawer();
  m.innerHTML = '';
  ({ home: vHome, lessons: vLessons, practice: vPractice, ch: vChapter, map: vMap, playground: vPlayground, cards: vCards, cheat: vCheat, quiz: vQuiz, pipes: vPipes, predict: vPredict, start: vStart, exam: vExam, projects: vProjects, interview: vInterview, daily: vDaily, paths: vPaths, labs: vLabs, bank: vBank, progress: vProgress }[r.view] || vHome)(m, r);
  dress(m);
  const h = $('h1', m); document.title = (r.view === 'home' || !h ? '' : h.textContent + ' | ') + course.t; shown = r;
  window.scrollTo({ top: keep ? y : 0, behavior: 'instant' });
}
/* Every page starts with a header. Views that only write <h1> and .lede get it here. */
const cover = (h1, lede, crumb, more) => `<header class="cover"><div class="wrap">${crumb ? `<p class="crumb">${crumb}</p>` : ''}<h1>${h1}</h1>${lede ? `<p class="lede">${lede}</p>` : ''}${more || ''}</div></header>`;
function dress(m) {
  const page = $('.page', m), h1 = page && $('h1', page); if (!h1 || $('.cover', m)) return;
  const lede = h1.nextElementSibling && h1.nextElementSibling.matches('.lede') ? h1.nextElementSibling : null, crumb = $('.crumb', page);
  page.insertAdjacentHTML('beforebegin', cover(h1.innerHTML, lede ? lede.innerHTML : '', crumb ? crumb.innerHTML : ''));
  [h1, lede, crumb].forEach(x => x && x.remove()); page.classList.add('wrap');
}
// The thin strip along the bottom: the page before and the page after.
function setFoot(prev, next) {
  $('#foot').innerHTML = prev ? `<nav class="pn" aria-label="Pages before and after"><a href="#/${prev.go}" rel="prev" title="${esc(prev.t)}">${ICON('left')}<span>Previous</span></a><a href="#/${next.go}" rel="next" class="nx"><i>Next</i><b>${esc(next.t)}</b>${ICON('right')}</a></nav>` : '';
}

/* ================= Side column =================
   Built once and then only updated, so opening a week and moving from lesson to lesson is smooth. */
let railKind = '', openWeek = null;
/* The switch in the top bar: which course is being read. */
function chooseCourse(id) { setCourse(id); store.set('course', course.id); railKind = ''; index = null; drawCourse(); }
function drawCourse() {
  const el = $('#course'); $('.brand').textContent = course.t;
  if (!el.children.length) {
    el.innerHTML = COURSES.map(c => `<button type="button" data-course="${c.id}" title="${c.t} (${c.code})">${ICON(c.icon)}<span>${c.short}</span></button>`).join('');
    $$('button', el).forEach(b => b.onclick = () => {
      if (b.dataset.course === course.id) return;
      chooseCourse(b.dataset.course); const r = route();
      const gone = (r.view === 'ch' && !CH.some(c => c.id === r.a)) || (r.view === 'labs' && r.a && r.a !== 'free' && !labSet(r.a)) || TOOLS.some(g => g.items.some(t => !inCourse(t) && t.go === r.view));
      if (gone) go('home'); else render({ keepScroll: r.view === 'ch' });
    });
  }
  $$('button', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.course === course.id));
}
function renderSide(r) {
  r = r || route(); drawBar(r);
  const box = $('#railBox'), kind = ['labs', 'bank'].includes(r.view) ? r.view : 'lessons';
  if (kind !== railKind) {
    railKind = kind;
    box.innerHTML = `<nav aria-label="Main"><ul class="places">${PLACES.map(p => `<li><a href="#/${p.go}" aria-label="${p.t}" aria-description="${p.d}">${ICON(p.icon)}<span>${p.t}</span></a></li>`).join('')}</ul></nav>${{ labs: labRail, bank: bankRail, lessons: lessonRail }[kind]()}`;
    $$('[data-week]', box).forEach(b => b.onclick = () => { openWeek = openWeek === b.dataset.week ? null : b.dataset.week; foldWeeks(box); });
    openWeek = null; wireTips(box);
  }
  const mark = (a, on) => { a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); };
  $$('.places a', box).forEach((a, i) => mark(a, PLACES[i].on(r)));
  $$('[data-go-to]', box).forEach(a => mark(a, kind === 'bank' ? (r.a || '').split('~').includes(a.dataset.goTo) : a.dataset.goTo === (kind === 'labs' ? r.a : r.a + '/' + r.b)));
  if (kind === 'labs') return markLabs(box);
  if (kind === 'bank') return markBank(box, r);
  const at = r.view === 'ch' ? ALL.find(x => x.c.id === r.a && (x.s.id === r.b || r.b === 'quiz')) : nextLesson() || ALL[0];
  if (!shown || shown.a + shown.b + shown.view !== r.a + r.b + r.view || openWeek === null) openWeek = ['ch', 'lessons'].includes(r.view) ? at.w.n : ''; // elsewhere the weeks stay folded
  WEEKS.forEach(w => { const own = ALL.filter(x => x.w === w), n = own.filter(lessonDone).length, c = $(`[data-count="${w.n}"]`, box); c.textContent = n === own.length ? '✓' : n ? `${n}/${own.length}` : ''; c.classList.toggle('full', n === own.length); });
  $$('.files a[data-go-to]', box).forEach(a => { const [c, s] = a.dataset.goTo.split('/'); a.parentElement.classList.toggle('done', s === 'quiz' ? !!prog.quiz[c] : ALL.some(x => x.c.id === c && x.s.id === s && lessonDone(x))); });
  foldWeeks(box);
  const on = $('.files a.on', box);
  if (on) setTimeout(() => { const a = on.getBoundingClientRect(), b = box.getBoundingClientRect(); if (a.top < b.top + 40 || a.bottom > b.bottom - 40) box.scrollTo({ top: box.scrollTop + a.top - b.top - b.height / 3, behavior: 'smooth' }); }, 240);
}
// Pointing at a place in the side column, or reaching it with Tab, opens a small overview next to it.
function wireTips(box) {
  let tip = $('#tip'), wait; if (!tip) { tip = document.createElement('div'); tip.id = 'tip'; tip.setAttribute('aria-hidden', 'true'); tip.hidden = true; document.body.append(tip); }
  const hide = () => { clearTimeout(wait); tip.hidden = true; };
  const open = (a, p) => { const b = a.getBoundingClientRect(); tip.innerHTML = `<b>${p.t}</b><p>${p.d}</p>${p.n ? `<small>${p.n()}</small>` : ''}`; tip.hidden = false; tip.style.left = $('#rail').getBoundingClientRect().right + 10 + 'px'; tip.style.top = Math.max(8, Math.min(innerHeight - tip.offsetHeight - 8, b.top + b.height / 2 - 24)) + 'px'; };
  $$('.places a', box).forEach((a, i) => {
    a.onpointerenter = e => { if (e.pointerType !== 'mouse' || innerWidth < 900) return; clearTimeout(wait); if (tip.hidden) wait = setTimeout(() => open(a, PLACES[i]), 220); else open(a, PLACES[i]); };
    a.onfocus = () => { if (a.matches(':focus-visible') && innerWidth >= 900) open(a, PLACES[i]); };
    a.onpointerleave = () => { clearTimeout(wait); wait = setTimeout(hide, 90); }; a.onblur = a.onclick = hide;
  });
  box.onscroll = hide;
}
function foldWeeks(box) { $$('[data-week]', box).forEach(b => { const on = b.dataset.week === openWeek; b.setAttribute('aria-expanded', on); b.parentElement.classList.toggle('open', on); $('.fold', b.parentElement).dataset.open = on; }); }
const weekName = w => w.n === '+' ? 'Further' : 'Week ' + w.n;
function lessonRail() {
  return `<nav class="sets" aria-label="Weeks and lessons"><p class="group">Weeks</p><ol>${WEEKS.map(w => `<li class="set"><button type="button" data-week="${w.n}" aria-expanded="false">${ICON('folder', 'shut')}${ICON('open', 'open')}<span class="nm"><small>${weekName(w)}</small>${esc(w.t)}</span><span class="cnt" data-count="${w.n}"></span></button>
    <div class="fold"><div>${topicsOf(w).map(p => `${topicsOf(w).length > 1 ? `<p class="topic">${esc(p.t)}</p>` : ''}<ol class="files">${p.lessons.map(x => `<li><a href="#/${x.go}" data-go-to="${x.c.id}/${x.s.id}">${esc(x.s.h)}</a></li>`).join('')}${p.quiz ? `<li><a href="#/ch/${p.c.id}/quiz" data-go-to="${p.c.id}/quiz">Quiz</a></li>` : ''}</ol>`).join('')}</div></div></li>`).join('')}</ol></nav>`;
}
// Where you are, written as a path. Each part with a dashed line opens a list of what is beside it.
const seg = (name, list, cls) => `<li class="menu ${cls || ''}"><button type="button" aria-expanded="false"><span>${esc(name)}</span></button><div class="drop" hidden><ol>${list.map(x => `<li class="${x.done ? 'done' : ''} ${x.here ? 'here' : ''}"><a href="#/${x.go}">${x.n !== undefined ? `<i>${esc(x.n)}</i>` : ''}<span>${esc(x.t)}</span></a></li>`).join('')}</ol></div></li>`;
const seg1 = (name, href) => `<li>${href ? `<a href="#/${href}" title="Home">${esc(name)}</a>` : `<b>${esc(name)}</b>`}</li>`;
// The first part is the section you are in. Its list goes to any other section, from every page.
const placeSeg = pl => `<li class="menu p-place"><button type="button" aria-expanded="false" aria-label="${pl.t}: go to another section">${ICON(pl.icon)}<span>${pl.t}</span></button><div class="drop" hidden><ol>${PLACES.map(p => `<li class="${p === pl ? 'here' : ''}"><a href="#/${p.go}">${ICON(p.icon)}<span>${p.t}</span></a></li>`).join('')}</ol></div></li>`;
const weekList = at => WEEKS.map(w => { const own = ALL.filter(x => x.w === w), first = own.find(x => !lessonDone(x)) || own[0]; return { go: first.go, t: w.t, n: w.n, done: own.every(lessonDone), here: w === at }; });
function renderRoute(r) {
  const el = $('#route'), place = PLACES.find(x => x.on(r)), out = [seg1('~', 'home'), placeSeg(place || PLACES[0])];
  if (r.view === 'ch') {
    const x = ALL.find(y => y.c.id === r.a && y.s.id === r.b) || ALL.filter(y => y.c.id === r.a).pop(), quiz = r.b === 'quiz', tops = topicsOf(x.w), p = tops.find(q => q.lessons.includes(x));
    out.push(seg(weekName(x.w), weekList(x.w), 'p-week'));
    out.push(tops.length > 1 ? seg(p.t, tops.map(q => ({ go: q.lessons[0].go, t: q.t, done: q.lessons.every(lessonDone), here: q === p })), 'p-topic') : `<li class="p-topic"><b>${esc(p.t)}</b></li>`);
    out.push(seg(quiz ? 'Quiz' : x.s.h, p.lessons.map(y => ({ go: y.go, t: y.s.h, done: lessonDone(y), here: !quiz && y === x })).concat(p.quiz ? [{ go: `ch/${p.c.id}/quiz`, t: 'Quiz', done: !!prog.quiz[p.c.id], here: quiz }] : [])));
  } else if (r.view === 'labs') {
    const st = labSet(r.a);
    if (r.a) out.push(seg(st ? st.t : 'Free terminal', [{ go: 'labs/free', t: 'Free terminal', here: r.a === 'free' }].concat(SETS.map(x => ({ go: 'labs/' + x.id, t: x.t, done: x.labs.every(solved), here: x.id === r.a })))));
  } else if (r.view === 'bank') out.push(...bankRoute(r));
  else if (r.view === 'home' || r.view === 'lessons') out.push(seg('Weeks', weekList()));
  else { const tool = TOOLS.flatMap(g => g.items).find(t => t.go.split('/')[0] === r.view); if (tool) out.push(seg(tool.t, TOOLS.flatMap(g => g.items).filter(inCourse).map(t => ({ go: t.go, t: t.t, here: t === tool })))); else if (!place) out.push(seg1('Install Linux')); }
  el.innerHTML = `<span class="ps" aria-hidden="true">$ cd</span><ol>${out.join('')}</ol>`;
  wireMenu(el);
}
// A button with a drop-down under it. Pressing outside, choosing something or Escape closes it.
function wireMenu(host) {
  $$('.menu', host).forEach(w => {
    const b = $('button', w), d = $('.drop', w);
    const set = on => { d.hidden = !on; b.setAttribute('aria-expanded', on); if (on) { const h = $('.here', d); if (h) d.scrollTop = h.offsetTop - d.clientHeight / 2; } };
    b.onclick = () => set(d.hidden);
    w.addEventListener('keydown', e => { if (e.key === 'Escape' && !d.hidden) { set(false); b.focus(); } });
    // the arrow keys walk through the list
    w.addEventListener('keydown', e => { const k = { ArrowDown: 1, ArrowUp: -1 }[e.key], l = $$('a', d); if (!k || !l.length) return; e.preventDefault(); if (d.hidden) { set(true); return ($('.here a', d) || l[0]).focus(); } l[(l.indexOf(document.activeElement) + k + l.length) % l.length].focus(); });
    d.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
    w._away = set;
  });
}
document.addEventListener('pointerdown', e => $$('.menu').forEach(w => { if (w._away && !w.contains(e.target)) w._away(false); }));
function closeDrawer() { document.body.classList.remove('drawer'); }

/* ---------- The name of the author closes every page ---------- */
function footer() {
  const link = (go, t) => `<a class="tw:text-muted tw:no-underline tw:hover:text-accent" href="#/${go}">${t}</a>`;
  $('#credit').innerHTML = `<div class="wrap tw:flex tw:flex-wrap tw:items-center tw:gap-x-8 tw:gap-y-3 tw:border-t tw:border-line tw:py-5 tw:text-[.95rem]">
    <p class="tw:m-0 tw:mr-auto tw:leading-snug"><b class="tw:font-semibold">Ammar Hashmi</b><br><span class="tw:text-muted">IIT Madras BS, for students of System Commands and Linux</span></p>
    <nav class="tw:flex tw:flex-wrap tw:gap-x-6" aria-label="Footer">${link('lessons', 'Lessons')}${link('labs', 'Labs')}${link('bank', 'Question bank')}${link('cheat', 'Cheat sheet')}${link('start', 'Install Linux')}</nav></div>`;
}

/* ---------- Settings: style, mode and text size ---------- */
const STYLES = [['ubuntu', 'Ubuntu', '#2c001e', '#e95420'], ['fedora', 'Fedora', '#294172', '#51a2da'], ['academic', 'Academic', '#2b3563', '#a52a40'], ['mono', 'Monochrome', '#141414', '#b5b5b5']];
const LOOKS = [['light', 'Light', 'sun'], ['dark', 'Dark', 'moon'], ['reading', 'Reading', 'book']], SIZES = [90, 100, 110, 125];
const look = { style: store.get('style', 'ubuntu'), theme: store.get('theme', null) || (matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light'), size: store.get('size', 100) };
function applyLook() {
  const d = document.documentElement; d.dataset.theme = look.theme; d.dataset.style = look.style; d.style.setProperty('--read', look.size / 100);
  const t = $('meta[name=theme-color]'); if (t) t.content = getComputedStyle(d).getPropertyValue('--bar').trim();
}
function displayMenu() {
  const el = $('#display'), press = (at, k) => $$(`[data-${at}]`, el).forEach(b => b.setAttribute('aria-pressed', b.dataset[at] === look[k]));
  el.innerHTML = `<div class="menu"><button type="button" aria-expanded="false" aria-label="Settings" title="Settings">${ICON('settings')}<span>Settings</span></button><div class="drop look" hidden>
    <h2>Style</h2><div class="styles" role="group" aria-label="Style">${STYLES.map(x => `<button type="button" data-style="${x[0]}"><i style="--a:${x[2]};--b:${x[3]}"></i>${x[1]}</button>`).join('')}</div>
    <h2>Mode</h2><div class="looks" role="group" aria-label="Mode">${LOOKS.map(x => `<button type="button" data-look="${x[0]}"><i class="lk-${x[0]}">${ICON(x[2])}</i>${x[1]}</button>`).join('')}</div>
    <h2>Text size</h2><div class="size" role="group" aria-label="Text size"><button type="button" data-step="-1" aria-label="Smaller text">−</button><output></output><button type="button" data-step="1" aria-label="Larger text">+</button></div></div></div>`;
  wireMenu(el);
  const show = () => { press('style', 'style'); press('look', 'theme'); $('output', el).textContent = look.size + '%'; $$('[data-step]', el).forEach(b => { b.disabled = !SIZES[SIZES.indexOf(look.size) + +b.dataset.step]; }); };
  const set = (k, v) => { look[k] = v; store.set(k, v); applyLook(); show(); };
  $$('[data-style]', el).forEach(b => b.onclick = () => set('style', b.dataset.style));
  $$('[data-look]', el).forEach(b => b.onclick = () => set('theme', b.dataset.look));
  $$('[data-step]', el).forEach(b => b.onclick = () => set('size', SIZES[SIZES.indexOf(look.size) + +b.dataset.step]));
  show();
}
