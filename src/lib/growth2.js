/* Second batch of DOM-free logic: story missions, streaks, daily picks, badges, role paths, pipeline share links.
   Extends window.GROW (growth.js must load first). */
(function (root) {
  'use strict';
  const G = root.GROW || (typeof require !== 'undefined' ? require('./growth.js') : null);
  const norm = s => String(s || '').replace(/\s+/g, ' ').trim();

  /* ---------- Story missions ---------- */
  function prepareMission(sh, m) {
    const home = sh.env.HOME || '/home/student';
    Object.keys(m.files || {}).forEach(rel => {
      const path = home + '/' + rel, i = path.lastIndexOf('/');
      sh.run('mkdir -p ' + path.slice(0, i));
      sh.run('touch ' + path);
      const n = sh.get(path); n.s = m.files[rel]; if ('sz' in n) n.sz = n.s.length;
    });
    sh.cwd = m.cwd ? home + '/' + m.cwd : home;
    return sh;
  }
  function missionExpected(makeShell, m) {
    const sh = prepareMission(makeShell(), m), r = sh.run(m.sol);
    return m.mode === 'out' ? norm(r.out) : m.expect;
  }
  // r = result of the student's command; probe = a copy of the live sandbox (for state missions)
  function missionPass(m, expected, r, probe) {
    if (r.err && m.mode === 'out') return false;
    if (m.mode === 'out') return norm(r.out) === expected && expected !== '';
    const v = probe.run(m.verify);
    return !v.err && (v.out || '').replace(/\n+$/, '') === m.expect;
  }
  const allMissions = list => list.flatMap(s => s.missions.map(m => ({ ...m, story: s.id })));

  /* ---------- Streaks ---------- */
  const dayNum = iso => { const [y, m, d] = iso.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };
  function streakNext(st, iso) {
    st = st || { last: null, count: 0, best: 0, days: 0 };
    if (st.last === iso) return st;
    const gap = st.last ? dayNum(iso) - dayNum(st.last) : null;
    const count = gap === 1 ? st.count + 1 : 1;
    return { last: iso, count, best: Math.max(st.best || 0, count), days: (st.days || 0) + 1 };
  }
  function streakNow(st, iso) { if (!st || !st.last) return 0; const gap = dayNum(iso) - dayNum(st.last); return gap <= 1 ? st.count : 0; }

  /* ---------- Daily picks (same for everyone on the same date) ---------- */
  function dailyIndex(iso, n, salt) { return parseInt(G.hash(iso + '|' + (salt || '')), 16) % n; }
  function dailyCommand(chapters, iso) {
    const pool = [];
    chapters.forEach(c => c.sections.forEach(s => (s.cmds || []).forEach(k => { if (/^[a-z]/.test(k[0]) && k[0].length <= 40 && k[1]) pool.push({ cmd: k[0], desc: k[1], ch: c.title, chId: c.id }); })));
    return pool[dailyIndex(iso, pool.length, 'cmd')];
  }
  function dailyQuestion(chapters, iso) {
    const pool = chapters.flatMap(c => c.quiz.map(q => ({ ...q, _c: c.title })));
    return pool[dailyIndex(iso, pool.length, 'q')];
  }

  /* ---------- Badges ---------- */
  // key = what is printed on the key; now/of = how far along. w = width of the key.
  const one = () => 1;
  const BADGES = [
    { id: 'esc', key: 'Esc', t: 'Bug hunter', d: 'Repair 5 broken commands in the labs.', now: s => s.fix, of: () => 5 },
    { id: 'f1', key: 'F1', t: 'Case opened', d: 'Solve one lab from the cases.', now: s => s.cases, of: one },
    { id: 'f3', key: 'F3', t: 'Three in a row', d: 'Study on 3 days in a row.', now: s => s.bestStreak, of: () => 3, unit: ' days' },
    { id: 'f7', key: 'F7', t: 'A full week', d: 'Study on 7 days in a row.', now: s => s.bestStreak, of: () => 7, unit: ' days' },
    { id: 'f12', key: 'F12', t: 'Case closed', d: 'Solve every lab in the cases.', now: s => s.cases, of: s => s.casesAll || 1 },
    { id: 'f30', key: 'F30', t: 'A habit', d: 'Study on 30 days in a row.', now: s => s.bestStreak, of: () => 30, unit: ' days' },
    { id: 'ins', key: 'Ins', t: 'Builder', d: 'Finish one mini project on a real machine.', now: s => s.projects, of: one },
    { id: 'del', key: 'Del', t: 'Mind reader', d: 'Predict 5 outputs correctly.', now: s => s.pred, of: () => 5 },
    { id: 'tab', key: 'Tab', t: 'Getting serious', d: 'Finish 5 chapters.', now: s => s.chaptersDone, of: () => 5, unit: ' chapters', w: 1.5 },
    { id: 'ctrl', key: 'Ctrl', t: 'Lab regular', d: 'Solve 10 labs.', now: s => s.labs, of: () => 10, unit: ' labs', w: 1.75 },
    { id: 'enter', key: 'Enter', t: 'First steps', d: 'Finish the set called Your first commands.', now: s => s.first, of: s => s.firstAll || 1, unit: ' labs', w: 2.25 },
    { id: 'shift', key: 'Shift', t: 'Lab master', d: 'Solve every lab.', now: s => s.labs, of: s => s.labsAll || 1, unit: ' labs', w: 2.25 },
    { id: 'pgup', key: 'PgUp', t: 'Exam ready', d: 'Score 80% or more on a mock exam.', now: s => s.examBest, of: () => 80, unit: '%', w: 1.75 },
    { id: 'quiz', key: '?', t: 'Quiz taker', d: 'Finish a chapter quiz.', now: s => s.quizzes, of: one, w: 1.25 },
    { id: 'space', key: 'Space', t: 'Cover to cover', d: 'Finish every chapter of the course.', now: s => s.chaptersDone, of: s => s.chapters || 1, unit: ' chapters', w: 5.5 },
    { id: 'end', key: 'End', t: 'Flawless', d: 'Get every answer right in a chapter quiz.', now: s => s.perfectQuiz, of: one, w: 1.25 }
  ];
  const earned = stats => BADGES.filter(b => b.now(stats) >= b.of(stats));

  /* ---------- Role paths ("Linux for X") ---------- */
  const PATHS = [
    { id: 'exam', title: 'Exam-only student', for: 'You need to pass SE2001 / CS1102 and want the shortest sensible route.', icon: 'clipboard',
      steps: [
        { t: 'Learn the shell basics', go: 'ch/essentials', ch: 'essentials' }, { t: 'Redirection and pipes', go: 'ch/streams', ch: 'streams' }, { t: 'Patterns, grep, sed and awk', go: 'ch/pattern', ch: 'pattern' },
        { t: 'Shell variables and scripting', go: 'ch/scripting', ch: 'scripting' }, { t: 'Predict outputs', go: 'predict' }, { t: 'Solve the labs', go: 'labs' }, { t: 'Take a mock exam', go: 'exam' } ] },
    { id: 'ds', title: 'Data science and AI', for: 'You live in notebooks today and want to be comfortable on servers and GPUs.', icon: 'cpu',
      steps: [
        { t: 'Shell basics', go: 'ch/essentials', ch: 'essentials' }, { t: 'Pipes for quick data work', go: 'ch/streams', ch: 'streams' }, { t: 'awk for CSV and logs', go: 'ch/awk', ch: 'awk' },
        { t: 'SSH into remote machines', go: 'ch/network', ch: 'network' }, { t: 'Processes and background jobs', go: 'ch/process', ch: 'process' }, { t: 'Linux for AI/ML', go: 'ch/aiml', ch: 'aiml' }, { t: 'Solve the cases in the labs', go: 'labs' } ] },
    { id: 'web', title: 'Web and backend developer', for: 'You ship apps and need to run, debug and deploy them on Linux.', icon: 'code',
      steps: [
        { t: 'Shell basics', go: 'ch/essentials', ch: 'essentials' }, { t: 'Processes, jobs and signals', go: 'ch/process', ch: 'process' }, { t: 'Networking and SSH', go: 'ch/network', ch: 'network' },
        { t: 'Shell scripting', go: 'ch/scripting', ch: 'scripting' }, { t: 'Utilities: find, tar, cron', go: 'ch/utils', ch: 'utils' }, { t: 'Deploy a Flask app (mini project)', go: 'projects/flask' }, { t: 'Interview questions', go: 'interview' } ] }
  ];
  const pathProgress = (path, prog) => { const withCh = path.steps.filter(s => s.ch), done = withCh.filter(s => prog.done[s.ch]).length; return { done, total: withCh.length }; };

  /* ---------- Share-a-pipeline links ---------- */
  function enc(s) { return encodeURIComponent(s).replace(/%/g, '~'); }
  function dec(s) { try { return decodeURIComponent(String(s || '').replace(/~/g, '%')); } catch (e) { return ''; } }

  Object.assign(G, { norm, prepareMission, missionExpected, missionPass, allMissions, dayNum, streakNext, streakNow, dailyIndex, dailyCommand, dailyQuestion, BADGES, earned, PATHS, pathProgress, enc, dec });
  if (typeof module !== 'undefined' && module.exports) module.exports = G;
})(typeof window !== 'undefined' ? window : globalThis);
