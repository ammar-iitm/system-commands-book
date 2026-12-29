/* Shared helpers, saved progress and routing. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CHAPTERS = window.CH, COURSES = window.COURSES, LECT = window.LECT, LESSONS = window.LESSONS, G = window.GROW, SITE = 'System Commands';
const mem = {};
const store = {
  get(k, d) { try { const v = localStorage.getItem('nl2026:' + k); return v ? JSON.parse(v) : (mem[k] ?? d); } catch (e) { return mem[k] ?? d; } },
  set(k, v) { mem[k] = v; try { localStorage.setItem('nl2026:' + k, JSON.stringify(v)); } catch (e) {} }
};
const prog = store.get('prog', { done: {}, quiz: {}, lect: {}, cards: {}, chal: {} });
const save = () => { store.set('prog', prog); markActive(); };
['les', 'fix', 'pred', 'mis', 'proj', 'inst', 'lab', 'chal'].forEach(k => { prog[k] = prog[k] || {}; });
const ALL_SETS = window.LABKIT.build(window);
window.LABKIT.migrate(prog, ALL_SETS);
const strip = h => h.replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ');
const chTitle = id => (CHAPTERS.find(c => c.id === id) || {}).title || '';
const fmtOut = (out, err) => { const o = (out || '').replace(/\n$/, ''), e = (err || '').replace(/\n$/, ''); return (o ? esc(o) : '') + (o && e ? '\n' : '') + (e ? `<span class="e">${esc(e)}</span>` : ''); };

/* ================= The simulated shell, with stand-ins for tools it does not have ================= */
const freshShell = () => { const s = VirtualShell(); stubs(s); return s; };

/* ================= Routing ================= */
function route() { const h = location.hash.replace(/^#\/?/, '').split('/'); return { view: h[0] || 'home', a: h[1], b: h[2] }; }
function go(path) { location.hash = '#/' + path; }
window.addEventListener('hashchange', () => render());
const main = () => $('#main');
const MOVED = { challenges: 'labs', missions: 'labs', fix: 'labs', certificate: 'home', badges: 'progress' };
// Every lesson in course order: week by week, topic by topic. A lesson without text yet is left out.
const lessonsOf = weeks => weeks.flatMap(w => w.parts.flatMap((p, pi) => { const c = CHAPTERS.find(x => x.id === p[0]); return (p[1] || c.sections.map(s => s.id)).map(id => ({ w, pi, c, s: c.sections.find(s => s.id === id), go: `ch/${c.id}/${id}` })); })).filter(x => x.s && x.s.h && x.s.html);
const EVERY = lessonsOf(window.WEEKS);
/* The course being read decides which weeks, chapters and labs there are. Progress belongs to the lesson, so it counts in both. */
let course, CH, WEEKS, ALL, SETS;
function setCourse(id) {
  course = COURSES.find(c => c.id === id) || COURSES[0];
  const mine = x => !x.only || x.only === course.id;
  WEEKS = window.WEEKS.filter(w => mine(w) && EVERY.some(x => x.w === w)); ALL = EVERY.filter(x => WEEKS.includes(x.w));
  CH = CHAPTERS.filter(c => ALL.some(x => x.c === c)); SETS = ALL_SETS.filter(s => CH.some(c => c.id === s.id) || !CHAPTERS.some(c => c.id === s.id));
}
setCourse(store.get('course', 'sc'));
const inCourse = x => !x.only || x.only === course.id;
// The topics of a week. The quiz of a chapter follows its last lesson.
const topicsOf = w => w.parts.map((p, pi) => { const lessons = ALL.filter(x => x.w === w && x.pi === pi), c = CH.find(x => x.id === p[0]), last = ALL.filter(x => x.c === c).pop(); return { t: p[2], c, lessons, quiz: lessons.includes(last) }; }).filter(p => p.lessons.length);
const lessonDone = x => LESSONS.lessonDone(prog, x.c, x.s);
const nextLesson = () => ALL.find(x => !lessonDone(x)) || null;
const doneCount = () => CH.filter(c => prog.done[c.id]).length;

/* The main places, in the order of the side column. d and n are the overview that opens when you point at one: what it is for, and how far you are. */
const PLACES = [
  { go: 'home', icon: 'home', t: 'Home', d: 'Pick up where you stopped, and find everything else.', on: r => r.view === 'home' },
  { go: 'lessons', icon: 'book', t: 'Lessons', d: 'Understand each command. Short pages with a picture, week by week.', n: () => `${ALL.filter(lessonDone).length} of ${ALL.length} lessons read`, on: r => ['lessons', 'ch'].includes(r.view) },
  { go: 'labs', icon: 'terminal', t: 'Labs', d: 'Solve tasks in a terminal. Test cases show if your answer works, like on the course page.', n: () => { const l = SETS.flatMap(s => s.labs); return `${l.filter(solved).length} of ${l.length} tasks solved`; }, on: r => r.view === 'labs' },
  { go: 'bank', icon: 'exam', t: 'Question bank', d: 'Real End Term questions. Go by week, by year, or sit a timed paper.', n: () => `${doneIn(bank().all)} of ${bank().all.length} questions done`, on: r => r.view === 'bank' },
  { go: 'practice', icon: 'cards', t: 'Quick revision', d: 'Flashcards, short quizzes and guess-the-output, for when you have five minutes.', on: r => r.view === 'practice' || TOOLS.some(g => g.items.some(t => t.go.split('/')[0] === r.view)) },
  { go: 'cheat', icon: 'table', t: 'Cheat sheet', d: 'Look up what a command does, or find the command for a job.', n: () => `${cheatList().length} commands`, on: r => r.view === 'cheat' },
  { go: 'map', icon: 'eye', t: 'Lecture finder', d: 'Search a topic to see which lecture video explains it, and at what minute.', on: r => r.view === 'map' },
  { go: 'progress', icon: 'chart', t: 'Progress', d: 'How far you are, the days you studied, and your badges. Saved on this device.', on: r => r.view === 'progress' }
];
