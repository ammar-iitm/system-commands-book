/* ================= Home ================= */
const card = (href, big, t, d, pct) => `<li><a class="card" href="#/${href}"><span class="big">${big}</span><span><b>${esc(t)}</b><small>${esc(d)}</small></span>${pct ? `<i class="fillbar" style="width:${pct}%"></i>` : ''}</a></li>`;
function vHome(m) {
  const nx = nextLesson(), begun = ALL.some(lessonDone), nLabs = SETS.reduce((a, s) => a + s.labs.length, 0);
  m.innerHTML = `<header class="cover home"><div class="wrap"><div>
      <h1>${course.t}</h1><p class="tag">Understand what the shell does, not just what to type.</p>
      <p class="lede">The command line for ${course.code}, in ${ALL.length} short lessons. Each one shows you what happens, step by step, before it asks you to remember anything.</p>
      <div class="row"><a class="btn" href="#/${nx ? nx.go : 'labs'}">${!nx ? 'All lessons done. Go to the labs' : begun ? 'Continue: ' + esc(nx.s.h) : 'Start learning'}${ICON('right')}</a><a class="plain" href="#/start">New to Linux?</a></div></div>
      <div class="hero" id="hero"></div></div>
    </div></header>
    <div class="wrap page">
      <section><h2>Learn, week by week</h2><p class="sub">${course.d}</p><ul class="cards">${WEEKS.map(w => { const own = ALL.filter(x => x.w === w), n = own.filter(lessonDone).length; return card((own.find(x => !lessonDone(x)) || own[0]).go, w.n, w.t, `${own.length} lessons${n ? `, ${n} done` : ''}`, n / own.length * 100); }).join('')}</ul></section>
      <section class="lookup"><h2>Cheat sheet</h2><p class="sub">Type a command, or say what you want to do.</p>${cheatBox('count lines')}<div id="homeCheat" class="cheatlist"></div></section>
      <section><h2>Practise what you read</h2><ul class="cards two">${card('labs', ICON('terminal'), 'Labs', `${nLabs} tasks in a terminal, each with test cases`)}${card('bank', ICON('exam'), 'Question bank', `${bank().all.length} End Term questions, by week and by year`)}${card('practice', ICON('cards'), 'Quick revision', 'Flashcards, short quizzes and guess-the-output')}${card('map', ICON('eye'), 'Lecture finder', 'The lecture video and the minute for any topic')}</ul></section>
      <details class="panel fold-d"><summary>About this site ${ICON('down')}</summary><div class="pad"><p>${SITE} covers System Commands (SE2001) and Linux and Programming (CS1102) in the IIT Madras BS degree. It runs entirely in your browser, works offline, and keeps your progress on this device only.</p><p>The terminal in the labs is a simulated Bash with its own small file system. Nothing you type there can touch your computer.</p></div></details>
    </div>`;
  spy = (course.id === 'linux' ? heroMap : heroPipe)($('#hero')); homeCheat(m);
}

/* ================= Quick revision ================= */
const TOOLS = [
  { t: 'Remember the commands', items: [
    { go: 'cards', t: 'Flashcards', d: 'A command on the front, its meaning on the back.', icon: 'cards' },
    { go: 'quiz', t: 'Mixed quiz', d: 'Ten random questions from all lessons, marked as you go.', icon: 'help' },
    { go: 'exam', t: 'Timed quiz', d: 'The same kind of questions with a clock and a review at the end.', icon: 'clock' },
    { go: 'daily', t: 'Daily practice', d: 'One command and one question a day.', icon: 'sun' }] },
  { t: 'See what a command does', items: [
    { go: 'predict', t: 'Predict the output', d: 'Say what a command prints before you see it.', icon: 'eye', n: () => `${window.PRACTICE.PREDICT.filter(x => prog.pred[x.id]).length} of ${window.PRACTICE.PREDICT.length} right` },
    { go: 'pipes', t: 'Pipe viewer', d: 'Step through a pipeline and see the text after every stage.', icon: 'pipe' },
    { go: 'playground/regex', t: 'Playground', d: 'Try regex, sed, awk and grep on your own text.', icon: 'flask' }] },
  { t: 'Set up and go further', items: [
    { go: 'start', t: 'Install Linux', d: 'Safe ways to try it, and which distribution to pick.', icon: 'flag' },
    { go: 'paths', t: 'Learning paths', d: 'A route for exams, data science or web work.', icon: 'map', only: 'linux' },
    { go: 'projects', t: 'Mini projects', d: 'Backups, cron, SSH hardening and a Flask deployment.', icon: 'wrench', only: 'linux' },
    { go: 'interview', t: 'Interview prep', d: 'Common Linux questions with answers.', icon: 'book', only: 'linux' }] }
];
// All lessons on one page, grouped by week.
function vLessons(m) {
  const at = nextLesson();
  m.innerHTML = `<div class="page"><h1>Lessons</h1><p class="lede">${course.t} (${course.code}). ${course.d}</p>
    <nav class="jump" aria-label="Weeks">${WEEKS.map(w => { const own = ALL.filter(x => x.w === w); return `<button type="button" data-jump="${w.n}" class="${own.every(lessonDone) ? 'done' : ''} ${at && at.w === w ? 'now' : ''}" aria-label="${weekName(w)}">${w.n}</button>`; }).join('')}</nav>
    ${WEEKS.map(w => { const own = ALL.filter(x => x.w === w), n = own.filter(lessonDone).length; return `<section class="wk" id="wk-${w.n === '+' ? 'bonus' : w.n}"><header><p>${weekName(w)}</p><h2>${esc(w.t)}</h2><p class="tiny">${n === own.length ? 'All read' : n ? `${n} of ${own.length} lessons read` : `${own.length} lessons`}</p></header>
      <div>${topicsOf(w).map(p => `${topicsOf(w).length > 1 ? `<h3>${esc(p.t)}</h3>` : ''}<ul>${p.lessons.map(x => `<li class="${lessonDone(x) ? 'done' : ''} ${x === at ? 'now' : ''}"><a href="#/${x.go}"><b>${esc(x.s.h)}</b><span>${esc(x.s.sum)}</span></a></li>`).join('')}</ul><p class="wk-more">${p.quiz ? `<a href="#/ch/${p.c.id}/quiz">Quiz</a>` : ''}<a href="#/labs/${p.c.id}">Labs</a></p>`).join('')}</div></section>`; }).join('')}</div>`;
  $$('[data-jump]', m).forEach(b => b.onclick = () => $('#wk-' + (b.dataset.jump === '+' ? 'bonus' : b.dataset.jump), m).scrollIntoView());
}
function vPractice(m) {
  m.innerHTML = `<div class="page"><h1>Quick revision</h1><p class="lede">Small things to do when you have five minutes. For tasks in a terminal, open the <a href="#/labs">labs</a>. For exam questions, open the <a href="#/bank">question bank</a>.</p>${TOOLS.map(g => `<section><h2>${g.t}</h2><ul class="cards">${g.items.filter(inCourse).map(x => card(x.go, ICON(x.icon), x.t, x.d + (x.n ? ' ' + x.n() + '.' : ''))).join('')}</ul></section>`).join('')}</div>`;
}

