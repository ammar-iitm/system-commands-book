function badgeStats() {
  const qz = CHAPTERS.map(c => prog.quiz[c.id]).filter(Boolean), labs = ALL_SETS.flatMap(x => x.labs), n = f => labs.filter(f).length, cases = labs.filter(l => l.story);
  return { first: SETS[0].labs.filter(solved).length, firstAll: SETS[0].labs.length, quizzes: qz.length, perfectQuiz: qz.filter(x => x.score === x.total).length, chaptersDone: CORE.filter(c => prog.done[c.id]).length, chapters: CORE.length,
    labs: n(solved), labsAll: labs.length, fix: n(l => l.kind === 'fix' && solved(l)), pred: window.PRACTICE.PREDICT.filter(x => prog.pred[x.id]).length, cases: cases.filter(solved).length, casesAll: cases.length,
    bestStreak: streak ? streak.best : 0, examBest: Math.max(0, ...Object.values(store.get('exam', {})).map(x => x.pct)), projects: window.PROJECTS.filter(projDone).length };
}
/* The badges are the keys of one keyboard: a letter key for every chapter, the keys around them for things you do,
   and the space bar for finishing the whole course. */
const CHKEY = { essentials: 'ls', editors: ':wq', network: 'ssh', process: '&', software: 'apt', streams: '|', pattern: '.*', grep: 'grep', vars: '$x', scripting: '#!', sed: 's///', awk: '$1', utils: 'tar', extras: 'git', aiml: 'gpu' };
let keyList = [];
function keyboardHTML() {
  const st = badgeStats(), B = {}; G.BADGES.forEach(b => { B[b.id] = { key: b.key, t: b.t, d: b.d, n: Math.min(b.now(st), b.of(st)), of: b.of(st), unit: b.unit || '', w: b.w }; });
  const ch = CHAPTERS.map(c => ({ key: CHKEY[c.id] || c.id, t: c.title, d: 'Finish every lesson of chapter ' + c.n + '.', n: LESSONS.lessonsDone(prog, c), of: c.sections.length, unit: ' lessons', go: 'ch/' + c.id, ch: true }));
  const rows = [['esc', 'f1', 'f3', 'f7', 'f12', 'f30', 'ins', 'del'].map(k => B[k]), [B.tab, ...ch.slice(0, 7)], [B.ctrl, ...ch.slice(7, 11), B.enter], [B.shift, ...ch.slice(11), B.pgup], [B.quiz, B.space, B.end]];
  keyList = rows.flat(); let i = 0; const got = keyList.filter(k => k.n >= k.of).length;
  return `<div class="kbd-wrap"><div class="kb" role="group" aria-label="Badges">${rows.map(r => `<div class="kb-row">${r.map(k => `<button type="button" class="key ${k.n >= k.of ? 'got' : ''} ${k.ch ? 'chk-key' : ''}" style="--w:${k.w || 1};--p:${Math.round(k.n / k.of * 100)}%" data-key="${i++}" aria-label="${esc(k.t)}, ${k.n >= k.of ? 'earned' : `${k.n} of ${k.of}`}"><span>${esc(k.key)}</span></button>`).join('')}</div>`).join('')}</div><div class="kb-info" id="kbInfo" aria-live="polite"></div><p class="sub">${got} of ${keyList.length} keys earned.</p></div>`;
}
function wireKeyboard(m) {
  const show = i => { const k = keyList[i], ok = k.n >= k.of; $$('.key', m).forEach((b, j) => b.classList.toggle('sel', j === i)); $('#kbInfo').innerHTML = `<b>${esc(k.t)}</b><span>${esc(k.d)}</span><span class="${ok ? 'okc' : ''}">${ok ? 'Earned' : `${k.n} of ${k.of}${k.unit}`}</span>${k.go && !ok ? `<a href="#/${k.go}">Open the chapter</a>` : ''}`; };
  $$('.key', m).forEach(b => b.onclick = () => show(+b.dataset.key));
  const first = keyList.findIndex(k => k.n < k.of); show(first < 0 ? 0 : first);
}
function vPaths(m) {
  m.innerHTML = `<div class="page"><h1>Learning paths</h1><p class="lede">You do not have to read everything in order. Pick the route that matches your goal. Ticks show chapters you have completed.</p>
    ${G.PATHS.map(p => { const pp = G.pathProgress(p, prog); return `<div class="pathcard"><div class="row"><div><b class="ptitle">${esc(p.title)}</b><span class="tiny">${esc(p.for)}</span></div><span class="badge">${pp.done}/${pp.total} chapters</span></div>
      <ol class="pathsteps">${p.steps.map(s => `<li class="${s.ch && prog.done[s.ch] ? 'done' : ''}"><a href="#/${s.go}">${esc(s.t)}</a>${s.ch && prog.done[s.ch] ? ' <span class="ptick">✓</span>' : ''}</li>`).join('')}</ol></div>`; }).join('')}</div>`;
}
