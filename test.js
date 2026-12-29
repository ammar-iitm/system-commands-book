// Regression tests for the simulated shell and the book content.
// Run with:  node test.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const { VirtualShell } = require('./src/lib/engine.js');

let failed = 0;
const check = (name, got, want) => {
  if (got !== want) { failed++; console.log(`FAIL ${name}\n  want ${JSON.stringify(want)}\n  got  ${JSON.stringify(got)}`); }
};
const run = cmd => { const s = VirtualShell(); const r = s.run(cmd); return { out: r.out || '', err: r.err || '', last: s.last }; };

// ---- shell behaviour (expected values are what GNU bash prints) ----
const cases = [
  // redirection order and file descriptors
  ['echo err >&2', '', 'err\n'],
  ['{ echo err >&2; echo out; } 2>/dev/null', 'out\n', ''],
  ['echo hi &>f; cat f', 'hi\n', ''],
  ['ls /nope >f 2>&1; cat f', "ls: cannot access '/nope': No such file or directory\n", ''],
  ['> g; ls g', 'g\n', ''],
  // subshells, pipelines, exit status
  ['(exit 3); echo $?', '3\n', ''],
  ['echo "a b" | read p q; echo "[$p]"', '[]\n', ''],
  ['false && echo A || echo B', 'B\n', ''],
  // set -e / set -u
  ['set -e; false; echo after', '', ''],
  ['set -e; false || true; echo ok', 'ok\n', ''],
  ['set -e; if false; then echo y; fi; echo ok', 'ok\n', ''],
  ['set -u; echo $nope', '', 'bash: nope: unbound variable\n'],
  // output of ls depends on whether stdout is a terminal
  ['mkdir d; touch d/a d/b; ls d | wc -l', '2\n', ''],
  ['mkdir d; touch d/a d/b; ls d', 'a  b\n', ''],
  ['mkdir d; touch d/a d/b; ls -1 d', 'a\nb\n', ''],
  // arithmetic with spaces
  ['echo $(( 7 / 2 )) $(( -7 / 2 )) $(( -7 % 3 ))', '3 -3 -1\n', ''],
  ['i=2; echo $(( i + 1 ))', '3\n', ''],
  // assignment from a multi-line command substitution is not word-split
  ['x=$(printf "a\\nb"); echo "$x"', 'a\nb\n', ''],
  // printf
  ["printf '%x %05d %+d|%-4s|\\n' 255 42 7 ab", 'ff 00042 +7|ab  |\n', ''],
  ["printf '%s-%s\\n' a b c", 'a-b\nc-\n', ''],
  // grep
  ["printf 'foo bar\\n' | grep -o 'o*'", 'oo\n', ''],
  ["printf 'one\\ntwo\\nthree\\n' | grep -e one -e three", 'one\nthree\n', ''],
  // sed -i.bak keeps a backup
  ['echo hi > f; sed -i.bak "s/hi/yo/" f; cat f f.bak', 'yo\nhi\n', ''],
  // xargs, paste, sha256sum, readonly, getopts
  ["echo 'a b c' | xargs -n1", 'a\nb\nc\n', ''],
  ["printf 'a\\nb\\n' | paste -sd,", 'a,b\n', ''],
  ['echo -n abc | sha256sum', 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad  -\n', ''],
  ['readonly PI=3; PI=4; echo $PI', '3\n', 'bash: PI: readonly variable\n'],
  ['set -- -a 1 -v rest; while getopts :a:v o; do echo $o $OPTARG; done; shift $((OPTIND-1)); echo $@', 'a 1\nv\nrest\n', ''],
  // tar / gzip round trip
  ['mkdir -p t/s; echo hi > t/s/a; tar -czf t.tgz t; rm -r t; tar -xzf t.tgz; cat t/s/a', 'hi\n', ''],
  ['echo hello > f; gzip f; gunzip f.gz; cat f', 'hello\n', ''],
  // the status of x=$(command), and { a; b; } after && or ||
  ['x=$(false); echo $?', '1\n', ''],
  ['p=$(false) && echo yes || echo no', 'no\n', ''],
  ['x=5; [ $x -gt 3 ] && { echo big; echo more; } || echo small', 'big\nmore\n', ''],
  ['f() { [ $# -eq 0 ] && { echo none; return 3; }; echo has; }; f; echo $?; f 1', 'none\n3\nhas\n', ''],
  ['false || { echo a; echo b; } > f; cat f', 'a\nb\n', ''],
  // patterns and regular expressions inside [[ ]]
  ['n=abc; [[ $n == [[:lower:]]* ]] && echo low; [[ Zed == [[:lower:]]* ]] || echo up', 'low\nup\n', ''],
  ['for v in 3.5 -2 .5 x 1.2.3; do [[ $v =~ ^[+-]?([0-9]+\\.?[0-9]*|\\.[0-9]+)$ ]] && echo $v; done', '3.5\n-2\n.5\n', ''],
];
for (const [cmd, out, err] of cases) { const r = run(cmd); check(cmd, r.out, out); check(cmd + ' (stderr)', r.err, err); }

// ---- book content ----
const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
const src = (...p) => path.join(__dirname, 'src', ...p), read = f => fs.readFileSync(f, 'utf8'), list = d => fs.readdirSync(src(d)).sort().map(f => src(d, f));
ctx.LESSON_SRC = list('lessons').map(read);
for (const f of ['lib/engine', 'lib/learn', 'lib/growth', 'lib/growth2', 'data/content1', 'data/content2', 'data/content3', 'data/content4', 'data/weeks', 'lib/lessons', 'data/quiz_extra', 'data/practice', 'data/labs-cases', 'data/labs-course', 'data/missions', 'data/projects', 'data/interview', 'data/i18n', 'lib/visuals'].map(f => src(f + '.js')).concat(list('pictures'), src('lib/labs.js')))
  vm.runInContext(read(f), ctx, { filename: f });
for (const c of ctx.CH) {
  for (const s of c.sections) for (const e of s.ex || []) {
    if (e.c.startsWith('nosuchcmd')) continue; // deliberate "command not found" demo
    const r = VirtualShell().run(e.c);
    if (/command not found|not simulate|syntax error|invalid/i.test(r.err || '')) { failed++; console.log(`FAIL example ${c.id}/${s.id}: ${e.c}\n  ${r.err.trim()}`); }
  }
  c.quiz.forEach((q, i) => {
    if (q.a < 0 || q.a >= q.o.length) { failed++; console.log(`FAIL quiz ${c.id}#${i}: answer index out of range`); }
    if (new Set(q.o).size !== q.o.length) { failed++; console.log(`FAIL quiz ${c.id}#${i}: duplicate options`); }
    if (q.chk !== undefined && !/empty directory/.test(q.q)) { // quiz snippets carry the output they should produce
      const r = VirtualShell().run(q.code);
      check(`quiz ${c.id}#${i} snippet`, ((r.out || '') + '').split(/\s+/).filter(Boolean).join(' '), q.chk);
    }
  });
}

// ---- learning tools (src/lib/learn.js) ----
const LEARN = require('./src/lib/learn.js');
const sp = c => { const r = LEARN.splitPipeline(c); return r.error ? 'ERR' : r.stages.join(' // '); };
check('split simple', sp('cat f | sort | uniq -c'), 'cat f // sort // uniq -c');
check('split quoted pipe', sp("echo 'a | b' | wc -w"), "echo 'a | b' // wc -w");
check('split pipe inside double quotes', sp('grep -E "a|b" f | wc -l'), 'grep -E "a|b" f // wc -l');
check('split || is not a pipe', sp('a || b'), 'ERR');
check('split && list', sp('a && b | c'), 'ERR');
check('split semicolon list', sp('a; b | c'), 'ERR');
check('split $( ) keeps its pipe', sp('echo $(a | b) | wc'), 'echo $(a | b) // wc');
check('split &> redirect', sp('cmd &> f | wc'), 'cmd &> f // wc');
check('split 2>&1 redirect', sp('ls 2>&1 | wc -l'), 'ls 2>&1 // wc -l');
check('split loop is refused', sp('for i in 1; do echo $i; done | wc'), 'ERR');
check('split empty stage', sp('a | '), 'ERR');
check('split comment', sp('echo hi | wc # | no'), 'echo hi // wc');
check('split awk braces', sp("awk '{print $1}' f | sort"), "awk '{print $1}' f // sort");

const mk = () => VirtualShell();
{ // stepping through a pipeline
  const r = LEARN.pipeSteps(mk, 'cat fruits.txt | sort | uniq -c | sort -rn | head -n 3');
  check('pipeSteps kinds', r.steps.map(s => s.kind).join(','), 'source,reorder,transform,reorder,filter');
  check('pipeSteps head drops 3 lines', r.steps[4].dropped.length, 3);
  check('pipeSteps line counts', r.steps.map(s => s.outLines).join(','), '9,9,6,6,3');
  const e = LEARN.pipeSteps(mk, 'cat nope.txt | wc -l');
  check('pipeSteps error belongs to stage 1', e.steps[0].err !== '' && e.steps[1].err === '' && e.steps[0].code === 1, true);
  check('pipeSteps ls is piped', LEARN.pipeSteps(mk, 'ls | wc -l').steps[0].output.split('\n').length > 5, true);
  check('pipeSteps refuses lists', !!LEARN.pipeSteps(mk, 'a; b').error, true);
  check('classify filter', LEARN.classify('a\nb\nc\n', 'b\n'), 'filter');
  check('classify same', LEARN.classify('a\nb\n', 'a\nb\n'), 'same');
  check('classify empty', LEARN.classify('a\n', ''), 'empty');
}

// ---- file system diff and tree ----
const diffOf = (setup, cmd) => { const s = VirtualShell(); if (setup) s.run(setup); const a = LEARN.flat(s.fs); s.run(cmd); const b = LEARN.flat(s.fs); return { s, a, b, d: LEARN.fsDiff(a, b) }; };
const H = '/home/student';
{
  let t = diffOf('', 'mkdir -p x/y; touch x/y/z');
  check('diff mkdir+touch', t.d.added.join(), `${H}/x,${H}/x/y,${H}/x/y/z`);
  check('describe lists only the top new directory', LEARN.describeDiff(t.d, t.a, t.b, H).map(x => x.text).join(), 'created ~/x/');
  t = diffOf('', 'rm fruits.txt'); check('diff rm', t.d.removed.join(), `${H}/fruits.txt`);
  t = diffOf('', 'mv fruits.txt docs/'); check('diff mv', t.d.removed.join() + ' > ' + t.d.added.join(), `${H}/fruits.txt > ${H}/docs/fruits.txt`);
  t = diffOf('', 'chmod 600 notes.txt');
  check('diff chmod', LEARN.describeDiff(t.d, t.a, t.b, H).map(x => x.text).join(), 'permissions of ~/notes.txt: -rw-r--r-- → -rw-------');
  t = diffOf('', 'echo x >> notes.txt'); check('diff append', t.d.changed.join(), `${H}/notes.txt`);
  check('diff ls is empty', LEARN.isEmptyDiff(diffOf('', 'ls').d), true);
  check('diff cd is empty', LEARN.isEmptyDiff(diffOf('', 'cd docs').d), true);
  const rowOf = (rows, p) => rows.find(r => r.path === p);
  t = diffOf('', 'touch new.txt'); let rows = LEARN.treeRows(t.s.fs, { cwd: t.s.cwd, diff: t.d, before: t.a, pristine: LEARN.flat(VirtualShell().fs) });
  check('tree starts at /', rows[0].path, '/');
  check('tree marks new file', rowOf(rows, `${H}/new.txt`).state, 'new');
  check('tree flags the cwd', rows.filter(r => r.cwd).map(r => r.path).join(), H);
  check('tree keeps /etc closed', rowOf(rows, '/etc').open, false);
  t = diffOf('', 'rm fruits.txt'); rows = LEARN.treeRows(t.s.fs, { cwd: t.s.cwd, diff: t.d, before: t.a });
  check('tree shows a ghost for a removed file', rowOf(rows, `${H}/fruits.txt`).state, 'gone');
  t = diffOf('', 'touch /etc/foo'); rows = LEARN.treeRows(t.s.fs, { cwd: t.s.cwd, diff: t.d, before: t.a, pristine: LEARN.flat(VirtualShell().fs) });
  check('tree opens a changed directory outside home', rowOf(rows, '/etc').open, true);
}

// ---- marking a predicted answer ----
check('answer exact', LEARN.compareAnswer('a\nb\n', 'a\nb').verdict, 'exact');
check('answer ignores trailing spaces and blank edges', LEARN.compareAnswer('\n a  \nb\n\n', ' a\nb').verdict, 'exact');
check('answer keeps leading spaces on a line', LEARN.compareAnswer('a\n b', 'a\nb').verdict, 'spacing');
check('answer spacing only', LEARN.compareAnswer('3 apple', '      3 apple').verdict, 'spacing');
check('answer wrong', LEARN.compareAnswer('a\nc', 'a\nb').ok, false);
check('answer wrong rows', JSON.stringify(LEARN.compareAnswer('a\nc', 'a\nb').rows.map(r => r.same)), '[true,false]');
check('answer empty equals empty', LEARN.compareAnswer('', '\n').verdict, 'exact');
check('answer missing line', LEARN.compareAnswer('a', 'a\nb').rows[1].got, null);

// ---- practice sets (src/practice.js) ----
{
  const chIds = new Set(ctx.CH.map(c => c.id)), P = ctx.PRACTICE;
  const judge = (it, cmd) => { const s = VirtualShell(); if (it.setup) s.run(it.setup); const r = s.run(cmd); let t = (r.out || '') + (r.err || ''); if (it.check) { const q = s.run(it.check); t += '\n--check--\n' + (q.out || '') + (q.err || ''); } return LEARN.normOut(t); };
  for (const [name, set] of [['fix', P.FIX], ['predict', P.PREDICT]]) {
    check(`${name}: ids are unique`, new Set(set.map(x => x.id)).size, set.length);
    for (const it of set) {
      if (!chIds.has(it.ch)) { failed++; console.log(`FAIL ${name} ${it.id}: unknown chapter ${it.ch}`); }
      if (!it.why || !it.why.trim()) { failed++; console.log(`FAIL ${name} ${it.id}: missing explanation`); }
    }
  }
  for (const it of P.FIX) {
    if (!it.t || !it.hint || !it.bug) { failed++; console.log(`FAIL fix ${it.id}: missing text`); }
    const want = judge(it, it.sol);
    if (judge(it, it.broken) === want) { failed++; console.log(`FAIL fix ${it.id}: the broken command already gives the right result`); }
    for (const a of it.alt || []) check(`fix ${it.id} alternative: ${a}`, judge(it, a), want);
  }
  for (const it of P.PREDICT) {
    const s = VirtualShell(); const r = s.run(it.c); const got = (r.out || '') + (r.err || '');
    check(`predict ${it.id}: the sandbox prints what real bash prints`, LEARN.compareAnswer(it.expect, got).verdict, 'exact');
  }
  // the Pipe lab presets all run cleanly and print something
  for (const c of P.PIPES) {
    const r = LEARN.pipeSteps(mk, c), last = r.steps && r.steps[r.steps.length - 1];
    check(`pipe preset runs: ${c}`, !r.error && r.steps.every(s => !s.err) && last.output.trim() !== '', true);
  }
  // every pipeline example in the chapters can be stepped through, and the last stage equals a normal run
  for (const c of ctx.CH) for (const s of c.sections) for (const e of s.ex || []) {
    const sp2 = LEARN.splitPipeline(e.c); if (sp2.error || sp2.stages.length < 2) continue;
    const r = LEARN.pipeSteps(mk, e.c), full = VirtualShell().run(e.c);
    check(`pipeSteps final stage = real run: ${e.c}`, r.steps[r.steps.length - 1].output, full.out || '');
  }
}

// ---- onboarding + growth (src/lib/growth.js) ----
{
  const GROW = require('./src/lib/growth.js');
  const ids = GROW.INSTALL.map(x => x.id); check('install ids unique', new Set(ids).size, ids.length);
  GROW.INSTALL.forEach(x => check(`install ${x.id} has steps`, x.steps.length >= 3 && !!x.tip, true));
  // picker: every answer combination yields a match; a total beginner is never sent to Arch
  let combos = 0, bad = 0;
  const rec = (i, a) => { if (i === GROW.PICKER.length) { combos++; const p = GROW.pickDistro(a); if (!p.top || !GROW.DISTROS[p.top.id] || (a[1] === 0 && p.top.id === 'arch')) bad++; return; } GROW.PICKER[i].o.forEach((_, j) => rec(i + 1, a.concat(j))); };
  rec(0, []); check(`picker over ${combos} answer sets`, bad, 0);
  check('picker: mac users start with the mac path', GROW.pickDistro([3, 0, 0, 0, 0]).start, 'mac');
  // explainer
  const ex = c => GROW.explain(c).parts.map(p => p.kind + ':' + p.text).join(' ');
  check('explain pipeline', ex("grep -rn 'x' a.log | sort | uniq -c > o.txt"), "cmd:grep flag:-rn arg:'x' file:a.log op:| cmd:sort op:| cmd:uniq flag:-c op:> file:o.txt");
  check('explain 2>&1', ex('ls nothing > out 2>&1'), 'cmd:ls arg:nothing op:> file:out op:2>&1');
  check('explain && / ;', ex('mkdir a && cd a; ls'), 'cmd:mkdir arg:a op:&& cmd:cd arg:a op:; cmd:ls');
  check('explain combined flags', GROW.explain('ls -la').parts[1].desc.includes('long format') && GROW.explain('ls -la').parts[1].desc.includes('hidden'), true);
  for (const c of ctx.CH) for (const s of c.sections) for (const e of s.ex || []) {
    const r = GROW.explain(e.c); if (!r.parts.length || r.parts.some(p => !p.desc)) { failed++; console.log('FAIL explain example: ' + e.c); }
  }
  // friendly hints
  const names = Object.keys(VirtualShell().C);
  check('hint: typo suggests ls', /ls/.test((GROW.hint('bash: lss: command not found', 'lss', names) || {}).tip), true);
  check('hint: missing file', !!GROW.hint('cat: x: No such file or directory', 'cat x', names), true);
  check('hint: unknown error is silent', GROW.hint('weird', 'x', names), null);
  // guided tour: every step really works, in order, in the simulator
  { const sh = VirtualShell(); GROW.TOUR.forEach((s, i) => { const r = sh.run(s.cmd); check(`tour step ${i + 1} (${s.cmd}) matches and runs`, GROW.tourMatch(i, s.cmd) && !r.err, true); if (i === GROW.TOUR.length - 1) check('tour final output', (r.out || '').trim(), '1'); }); }
  check('tour does not match the wrong step', GROW.tourMatch(0, 'ls'), false);
  // exam builder + grader
  const pool = ctx.CH.reduce((a, c) => a + c.quiz.length, 0);
  GROW.EXAMS.forEach(x => {
    const e = GROW.buildExam(ctx.CH, x.n, 42), e2 = GROW.buildExam(ctx.CH, x.n, 42);
    check(`exam ${x.id}: size`, e.length, Math.min(x.n, pool));
    check(`exam ${x.id}: same seed gives same paper`, JSON.stringify(e), JSON.stringify(e2));
    check(`exam ${x.id}: no duplicate questions`, new Set(e.map(q => q.q + '|' + (q.code || ''))).size, e.length);
    check(`exam ${x.id}: answers stay correct after shuffling`, e.every(q => { const src = ctx.CH.flatMap(c => c.quiz).find(o => o.q === q.q && (o.code || '') === (q.code || '')); return src && q.o[q.a] === src.o[src.a] && q.o.length === src.o.length; }), true);
  });
  const e1 = GROW.buildExam(ctx.CH, 15, 7), perfect = GROW.gradeExam(e1, e1.map(q => q.a)), none = GROW.gradeExam(e1, e1.map(() => null));
  check('grade: perfect', perfect.score === 15 && perfect.pct === 100 && perfect.weak.length === 0, true);
  check('grade: blank', none.score === 0 && none.wrong.length === 15 && none.weak.length > 0, true);
  check('exam covers many chapters', new Set(e1.map(q => q._c)).size >= 10, true);
  check('fmtTime', GROW.fmtTime(75) + ' ' + GROW.fmtTime(600), '1:15 10:00');
}

// ---- missions, streaks, badges, paths, projects, interview, languages ----
{
  const GROW = require('./src/lib/growth.js'); require('./src/lib/growth2.js');
  const ms = GROW.allMissions(ctx.MISSIONS);
  check('mission ids unique', new Set(ms.map(m => m.id)).size, ms.length);
  ms.forEach(m => {
    check(`mission ${m.id} has text`, !!(m.t && m.brief && m.task && m.hint && m.learn && m.sol), true);
    const exp = GROW.missionExpected(VirtualShell, m);
    if (m.mode === 'out') {
      const sh = GROW.prepareMission(VirtualShell(), m), r = sh.run(m.sol);
      check(`mission ${m.id}: solution prints something`, !r.err && exp !== '', true);
      const wrong = GROW.prepareMission(VirtualShell(), m).run('ls');
      check(`mission ${m.id}: ls is not accepted`, GROW.missionPass(m, exp, wrong, null), false);
      check(`mission ${m.id}: solution is accepted`, GROW.missionPass(m, exp, r, null), true);
    } else {
      const before = GROW.prepareMission(VirtualShell(), m).run(m.verify);
      check(`mission ${m.id}: starts unsolved`, (before.out || '').replace(/\n+$/, '') !== m.expect, true);
      const sh = GROW.prepareMission(VirtualShell(), m), r = sh.run(m.sol);
      check(`mission ${m.id}: solution runs clean`, !r.err, true);
      const probe = LEARN.cloneState(sh, VirtualShell());
      check(`mission ${m.id}: solution is accepted`, GROW.missionPass(m, exp, r, probe), true);
      const fresh = GROW.prepareMission(VirtualShell(), m);
      check(`mission ${m.id}: untouched sandbox is not accepted`, GROW.missionPass(m, exp, { out: '', err: '' }, LEARN.cloneState(fresh, VirtualShell())), false);
    }
  });
  // streaks
  let st = GROW.streakNext(null, '2026-11-01'); check('streak starts at 1', st.count, 1);
  st = GROW.streakNext(st, '2026-11-01'); check('same day does not double count', st.count + '/' + st.days, '1/1');
  st = GROW.streakNext(st, '2026-11-02'); st = GROW.streakNext(st, '2026-11-03'); check('consecutive days grow', st.count + '/' + st.best, '3/3');
  check('streak across month end', GROW.streakNext({ last: '2026-10-31', count: 4, best: 4, days: 4 }, '2026-11-01').count, 5);
  const broken = GROW.streakNext(st, '2026-11-06'); check('gap resets count but keeps best', broken.count + '/' + broken.best, '1/3');
  check('streakNow shows yesterday as alive', GROW.streakNow(st, '2026-11-04'), 3);
  check('streakNow expires after a missed day', GROW.streakNow(st, '2026-11-05'), 0);
  // daily
  const d1 = GROW.dailyCommand(ctx.CH, '2026-11-08'), d2 = GROW.dailyCommand(ctx.CH, '2026-11-08');
  check('daily command is stable for a date', d1.cmd + d1.desc, d2.cmd + d2.desc);
  const set = new Set(); for (let i = 1; i <= 28; i++) set.add(GROW.dailyCommand(ctx.CH, '2026-12-' + String(i).padStart(2, '0')).cmd);
  check('daily command varies across 28 days', set.size >= 15, true);
  check('daily question has a valid answer', (q => q.a >= 0 && q.a < q.o.length)(GROW.dailyQuestion(ctx.CH, '2026-11-08')), true);
  // badges
  const none = { first: 0, firstAll: 9, quizzes: 0, perfectQuiz: 0, chaptersDone: 0, chapters: 15, labs: 0, labsAll: 60, fix: 0, pred: 0, cases: 0, casesAll: 10, bestStreak: 0, examBest: 0, projects: 0 };
  check('no badges at the start', GROW.earned(none).length, 0);
  const all = { first: 9, firstAll: 9, quizzes: 5, perfectQuiz: 1, chaptersDone: 15, chapters: 15, labs: 60, labsAll: 60, fix: 21, pred: 27, cases: 10, casesAll: 10, bestStreak: 30, examBest: 90, projects: 4 };
  check('every badge is reachable', GROW.earned(all).length, GROW.BADGES.length);
  check('badge ids unique', new Set(GROW.BADGES.map(b => b.id)).size, GROW.BADGES.length);
  // role paths
  const chIds = new Set(ctx.CH.map(c => c.id)), routes = new Set(['predict', 'exam', 'interview', 'pipes', 'labs']);
  GROW.PATHS.forEach(p => p.steps.forEach(s => check(`path ${p.id}: "${s.t}" goes somewhere real`, s.go.startsWith('ch/') ? chIds.has(s.go.slice(3)) && s.ch === s.go.slice(3) : s.go.startsWith('projects/') ? ctx.PROJECTS.some(x => x.id === s.go.slice(9)) : routes.has(s.go), true)));
  // projects, interview, languages, new chapter
  check('4 projects with steps and checklists', ctx.PROJECTS.length === 4 && ctx.PROJECTS.every(p => p.steps.length >= 5 && p.check.length >= 4 && p.steps.every(s => s.t && s.why && s.code)), true);
  check('50 interview questions, unique, with answers', ctx.INTERVIEW.length >= 50 && new Set(ctx.INTERVIEW.map(i => i.q)).size === ctx.INTERVIEW.length && ctx.INTERVIEW.every(i => i.t && i.q.length > 10 && i.a.length > 40), true);
  for (const k of Object.keys(ctx.I18N)) check(`language ${k} covers every chapter`, ctx.CH.filter(c => !ctx.I18N[k].ch[c.id]).map(c => c.id).join(','), '');
  check('chapter ids unique', new Set(ctx.CH.map(c => c.id)).size, ctx.CH.length);
  check('AI/ML chapter present with quiz', ctx.CH.some(c => c.id === 'aiml' && c.quiz.length >= 8), true);
  check('share link round-trips', GROW.dec(GROW.enc("grep -c 'a b' f | sort")), "grep -c 'a b' f | sort");
}

// ---- lessons (src/lessons) and their pictures (src/pictures) ----
{
  const inWeeks = ctx.WEEKS.flatMap(w => w.parts.flatMap(p => (p[1] || ctx.CH.find(c => c.id === p[0]).sections.map(s => s.id)).map(id => p[0] + '/' + id))).sort().join(), inChapters = ctx.CH.flatMap(c => c.sections.map(s => c.id + '/' + s.id)).sort().join();
  check('every lesson belongs to exactly one week', inWeeks, inChapters);
  // a course shows every week that is not marked for another one, and the marks name real courses
  const only = ctx.WEEKS.filter(w => w.only).map(w => w.only); check('weeks are marked with real courses', only.every(id => ctx.COURSES.some(c => c.id === id)), true);
  check('System Commands has its ten weeks', ctx.WEEKS.filter(w => !w.only || w.only === 'sc').length, 10);
  const K = ctx.LESSONS, V = ctx.VISUALS, mk = () => VirtualShell(), all = ctx.CH.flatMap(c => c.sections.map(s => ({ id: c.id + '/' + s.id, s })));
  const known = new Set(all.map(x => x.id)); ctx.LESSON_SRC.flatMap(K.parse).forEach(l => check(`lesson ${l.id} belongs to a section`, known.has(l.id), true));
  all.forEach(({ id, s }) => {
    const need = ['h', 'sum', 'html', 'take'].filter(k => !s[k]); if (need.length) { failed++; console.log(`FAIL lesson ${id}: no ${need.join(', ')}`); return; }
    (s.checks || []).forEach((q, i) => check(`lesson ${id} question ${i + 1}`, q.a >= 0 && q.o.length >= 2 && new Set(q.o).size === q.o.length && !!q.e, true));
    if (s.worked) K.runWorked(mk(), s.worked).forEach((r, i) => { const st = s.worked.steps[i]; if (r.live) check(`lesson ${id} step ${i + 1} (${st.cmd}) ${st.fails ? 'fails' : 'works'} as told`, !!r.err, st.fails); });
    if (!V.listFor(id).length) { failed++; console.log(`FAIL lesson ${id}: no picture`); }
  });
  for (const id of Object.keys(ctx.VIS)) {
    check(`picture ${id} belongs to a lesson`, known.has(id), true);
    V.listFor(id).forEach((v, i) => {
      const at = `picture ${id} #${i + 1}`; let steps; try { steps = V.prepare(v, mk); steps.forEach((st, k) => { const h = V.draw(v, k); if (!h || /undefined|NaN|\[object/.test(h + st.say)) throw new Error('step ' + (k + 1) + ' draws undefined'); }); } catch (e) { failed++; console.log(`FAIL ${at}: ${e.message}`); return; }
      if (v.type !== 'perm') check(at + ' says something at every step', steps.every(x => x.say), true);
      if (v.type === 'pipe') check(at + ' has one sentence per stage', v.say.length, steps.length);
      if (v.type === 'tree') v._.forEach((r, k) => check(`${at}: ${v.steps[k].cmd}`, r.err !== '', !!v.steps[k].fails));
    });
  }
}

// ---- labs ----
{
  const T = ctx.LABKIT, sets = T.build(ctx), mk = () => VirtualShell(), labs = sets.flatMap(s => s.labs);
  check('lab ids unique', new Set(labs.map(l => l.id)).size, labs.length);
  labs.forEach(l => {
    check(`lab ${l.id} has text`, !!(l.t && l.task && l.hint && l.sol), true);
    if (l.kind === 'script') { const r = T.runTests(mk, l, l.sol); check(`lab ${l.id}: the answer passes and prints something`, r.every(x => x.ok && x.want.trim() && !x.err), true); check(`lab ${l.id}: an empty script does not pass`, T.runTests(mk, l, l.starter || '').every(x => x.ok), false); return; }
    const sh = T.prepare(mk(), l); (l.chain || []).forEach(c => sh.exec(c)); const r = sh.run(l.sol); check(`lab ${l.id}: the answer is accepted`, T.passes(mk, l, sh, l.sol, r), true);
    if (l.kind === 'fix') { const s2 = T.prepare(mk(), l); check(`lab ${l.id}: the broken command is not accepted`, T.passes(mk, l, s2, l.start, s2.run(l.start)), false); }
    if (l.kind === 'out' || l.kind === 'state') { const s2 = T.prepare(mk(), l); check(`lab ${l.id}: doing nothing useful is not accepted`, T.passes(mk, l, s2, 'true', s2.run('true')), false); }
  });
}

// ---- test cases: every lab has them, and its own answer passes them all ----
{
  vm.runInContext('(function(){' + read(src('app', '1b-stubs.js')) + '\n;window.stubs = stubs; })()', ctx);
  const K = ctx.LABKIT, fresh = () => { const s = vm.runInContext('VirtualShell()', ctx); ctx.stubs(s); return s; };
  for (const l of K.build(ctx).flatMap(s => s.labs)) {
    let rs;
    if (l.kind === 'script') rs = K.runTests(fresh, l, l.sol);
    else { const sh = K.prepare(fresh(), l); (l.chain || []).forEach(c => sh.exec(c)); const res = sh.run(l.sol); rs = K.runQuick(fresh, l, { sh, cmd: l.sol, before: [], res }); }
    check(`lab ${l.id} has a public test case`, rs.some(x => x.shown), true);
    check(`lab ${l.id} answer passes its test cases`, rs.filter(x => !x.ok).map(x => x.i + 1).join(), '');
  }
}

// ---- the moving pictures on Home show what the commands really print ----
{
  const [words, rowsOf, places, walk] = vm.runInNewContext(read(src('app', '4b-hero.js')) + '\n;[PIPE, pipeRows, PLACE, mapWalk]', {}), fruits = run('cat fruits.txt').out.trim().split('\n');
  for (let bits = 0; bits < 16; bits++) {
    const on = {}, cmd = ['cat fruits.txt', ...words.filter(([k], i) => (on[k] = !!(bits >> i & 1))).map(x => x[1])].join(' | ');
    check('hero: ' + cmd, rowsOf(fruits, on).map(r => (r.n ? String(r.n).padStart(7) + ' ' : '') + r.t).join('\n') + '\n', run(cmd).out);
  }
  const paths = new Set(places.map(([t, up]) => up === '' ? '/' : (up === '/' ? '' : up) + '/' + t));
  check('hero: every folder hangs under another one', places.every(p => !p[1] || paths.has(p[1])), true);
  const ups = [-1, 0, 1, 0], steps = (n, u, to) => walk(ups, { n, u }, to).map(w => `${w.n}:${w.a}-${w.b}`).join(' ');
  check('hero: up one branch and down the other', steps(2, 1, 3), '2:1-0 1:1-0 3:0-1');
  check('hero: a new choice halfway goes on from there', [steps(1, .5, 2), steps(1, .5, 3), steps(2, 1, 2)].join(' / '), '1:0.5-1 2:0-1 / 1:0.5-0 3:0-1 / ');
}

// ---- question bank ----
{
  const K = require('./src/lib/bank.js'), papers = {}; fs.readdirSync(src('bank')).filter(f => f !== 'notes.txt').forEach(f => papers[f.slice(0, -4)] = read(src('bank', f)));
  const B = K.read({ notes: read(src('bank', 'notes.txt')), papers });
  check('bank keys unique', new Set(B.all.map(q => q.key)).size, B.all.length);
  for (const q of B.all) {
    const say = `bank ${q.key}`;
    check(say + ' has a question, a reason and a topic', !!(q.body && q.why && q.topic), true);
    check(say + ' answer is one of the options', q.answer.length > 0 && (!q.options.length || q.answer.every(a => K.LETTERS.indexOf(a) < q.options.length && K.LETTERS.indexOf(a) >= 0)), true);
    check(say + ' right answer is marked right', K.mark(q, q.options.length ? q.answer : q.answer[0]), 'ok');
  }
}

console.log(failed ? `\n${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
