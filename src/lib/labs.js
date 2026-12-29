/* Labs: every hands-on task in the site, in one shape, and the rules for checking it. DOM-free, runs under Node.
   A lab: { id, t (short title), brief, task, kind, sol, alt, hint, why, files, cwd, setup, start }
   kind 'out'     a command must print exactly what `sol` prints
        'type'    a command must match `re` (the first guided steps)
        'fix'     `start` is a broken command; the repaired one must give the same result as `sol` (`check` runs after both)
        'state'   the files must end up right: `verify` runs on a copy of the sandbox and must print `expect`
                  `tests` of these: case 1 is the sandbox as it is, the others come from LAB_MORE (src/data/labs-course.js)
        'script'  write `name`; it is run once per entry of `tests` ({args, input, files, setup, pre}) and compared with the script `sol`.
                  `one` means a single command line, `run` another way to run it, `after` a command that looks at the files afterwards */
(function (root) {
  'use strict';
  const L = root.LEARN || (typeof require !== 'undefined' ? require('./learn.js') : null);
  const home = sh => sh.env.HOME || '/home/student';
  const squash = s => String(s || '').split('\n').map(l => l.trim().replace(/\s+/g, ' ')).join('\n').trim();

  function writeFile(sh, path, text) {
    const i = path.lastIndexOf('/'); if (i > 0) sh.exec(`mkdir -p '${path.slice(0, i)}'`);
    const r = sh.exec(`touch '${path}'`), n = sh.get(path); if (!n || n.t !== 'f') return (r.err || `${path}: cannot write`).trim();
    n.s = text; if ('sz' in n) n.sz = text.length; return '';
  }
  function prepare(sh, lab) {
    Object.keys(lab.files || {}).forEach(p => writeFile(sh, home(sh) + '/' + p, lab.files[p]));
    if (lab.cwd) sh.exec(`mkdir -p '${home(sh)}/${lab.cwd}'`);
    if (lab.setup) sh.exec(lab.setup);
    if (lab.cwd) sh.cwd = home(sh) + '/' + lab.cwd;
    return sh;
  }
  // The whole visible result of one command in a fresh, prepared shell.
  function tryOut(mk, lab, cmd) {
    const sh = prepare(mk(), lab), r = sh.run(cmd); let chk = '';
    if (lab.check) { const q = sh.run(lab.check); chk = (q.out || '') + (q.err || ''); }
    return { out: r.out || '', err: r.err || '', chk, text: L.normOut((r.out || '') + (r.err || '') + (lab.check ? '\n--\n' + chk : '')) };
  }
  // Test cases: each one runs in a fresh shell. The first two are shown to the student, the others are hidden.
  const SHOWN = 2, isPublic = (lab, i) => i < SHOWN;
  const caseLab = (lab, t) => ({ files: { ...(lab.files || {}), ...(t.files || {}) }, setup: [lab.setup, t.setup].filter(Boolean).join('; '), cwd: lab.cwd });
  const place = (lab, sh) => lab.one ? '/tmp/' + lab.name : sh.cwd + '/' + lab.name;
  const callOf = (lab, t) => lab.one ? 'your command' : lab.run ? lab.run.split(';')[0].replace(/ > \/dev\/null| &&.*/g, '') : (t.pre ? t.pre + ' ' : '') + 'bash ' + lab.name + (t.args ? ' ' + t.args : '');
  function runTests(mk, lab, text, only) {
    const one = (code, t) => {
      const sh = prepare(mk(), caseLab(lab, t)); let err = '';
      const go = c => { const r = sh.exec(c); err += r.err || ''; return r.out || ''; };
      writeFile(sh, place(lab, sh), code.replace(/\n*$/, '\n')); if (t.input !== undefined) writeFile(sh, '/tmp/in', t.input);
      let out = go(lab.one ? `source ${place(lab, sh)}` : (t.pre ? t.pre + ' ' : '') + (lab.run || 'bash ' + lab.name) + (t.args ? ' ' + t.args : '') + (t.input !== undefined ? ' < /tmp/in' : ''));
      if (lab.after) out += `$ ${lab.after}\n` + go(lab.after);
      return { out, err };
    };
    return lab.tests.map((t, i) => ({ t, i, shown: isPublic(lab, i) })).filter(x => !only || only(x)).map(x => { const want = one(lab.sol, x.t).out, got = one(text, x.t); return { ...x, want, got: got.out, err: got.err, ok: squash(want) === squash(got.out) }; });
  }
  /* The same for the short labs, where the answer is typed into the terminal.
     now = { sh, cmd, before, res }: the live sandbox, the last command, the commands before it, and what the last one printed. */
  function runQuick(mk, lab, now, only) {
    const box = t => { const sh = prepare(mk(), caseLab(lab, t)); (lab.chain || []).forEach(c => sh.exec(c)); return sh; };
    const see = (sh, r, t) => { let out = r.out || ''; if (lab.kind === 'fix') out += r.err || ''; const look = t.look || lab.check; if (look) { const q = sh.run(look); out += (out && !out.endsWith('\n') ? '\n' : '') + (t.look ? '' : `$ ${look}\n`) + (q.out || '') + (q.err || ''); } return { out, err: lab.kind === 'fix' ? '' : r.err || '' }; };
    const inCase = (t, cmd, before) => { const sh = box(t); (before || []).forEach(c => sh.run(c)); return see(sh, sh.run(cmd), t); };
    return lab.tests.map((t, i) => ({ t, i, shown: isPublic(lab, i) })).filter(x => !only || only(x)).map(x => {
      if (lab.kind === 'state') { const a = box(x.t); a.run(lab.sol); const want = see(a, {}, x.t).out, got = now ? see(L.cloneState(now.sh, mk()), {}, x.t) : null; return { ...x, want, got: got ? got.out : '', err: '', ok: !!got && squash(got.out) === squash(want) }; }
      const want = inCase(x.t, lab.sol).out; if (!now || !now.cmd) return { ...x, want, got: '', err: '', ok: false };
      if (lab.kind === 'type') return { ...x, want, got: now.res.out || '', err: now.res.err || '', ok: passes(mk, lab, now.sh, now.cmd, now.res) };
      const good = g => !g.err && squash(g.out) === squash(want); let got = inCase(x.t, now.cmd);
      if (!good(got) && now.before.length) { const again = inCase(x.t, now.cmd, now.before); if (good(again)) got = again; }
      return { ...x, want, got: got.out, err: got.err, ok: good(got) };
    });
  }
  // r is what the student's command printed in the live sandbox. Returns true when the lab is solved.
  function passes(mk, lab, sh, cmd, r) {
    if (lab.kind === 'type') return new RegExp(lab.re).test(cmd) && !r.err;
    if (lab.kind === 'fix') return tryOut(mk, lab, cmd).text === tryOut(mk, lab, lab.sol).text;
    if (lab.kind === 'state') { const v = L.cloneState(sh, mk()).run(lab.verify); return !v.err && (v.out || '').replace(/\n+$/, '') === lab.expect; }
    if (lab.kind === 'out') { const want = squash(tryOut(mk, lab, lab.sol).out); return !r.err && want !== '' && squash(r.out) === want; }
    return false;
  }

  /* ---------- One list from the older practice sets ---------- */
  const NAMES = { 1: 'Where am I?', 2: 'See everything', 3: 'The last three lines', 4: 'Count the lines', 5: 'Rank the fruits', 6: 'A column without its header', 7: 'Count the 404s', 8: 'Lines without an a', 9: 'Valid roll numbers', 10: 'Shout it', 11: 'A range of lines', 12: 'Swap a word', 13: 'Two deletions', 14: 'Add up the salaries', 15: 'Well-paid engineers', 16: 'Average per subject', 17: 'First time only', 18: 'Is it there?', 19: 'Squares in a loop', 20: 'The busiest visitor' };
  function build(src) {
    const sets = [], add = (id, n, t, d, labs) => { if (labs.length) sets.push({ id, n, t, d, labs }); };
    const G = src.GROW || root.GROW;
    add('first', '1st', 'Your first commands', 'Nine tiny steps for someone who has never opened a terminal.',
      G.TOUR.map((s, i) => ({ id: 'first-' + (i + 1), kind: 'type', t: s.say, task: `Type ${s.cmd} and press Enter.`, code: s.cmd, re: s.re, sol: s.cmd, hint: 'Type it exactly as shown, with the spaces.', why: s.why, chain: G.TOUR.slice(0, i).map(x => x.cmd) })));
    const extra = src.LAB_TASKS || [];
    src.CH.forEach(c => add(c.id, String(c.n), c.title, c.weeks, [
      ...src.CHALLENGES.filter(x => x.ch === c.id).map(x => ({ id: 'c' + x.id, old: ['chal', x.id], kind: 'out', t: NAMES[x.id] || 'Lab', task: x.t, sol: x.sol, hint: x.hint, why: x.why || '' })),
      ...src.PRACTICE.FIX.filter(x => x.ch === c.id).map(x => ({ id: 'f-' + x.id, old: ['fix', x.id], kind: 'fix', t: 'Find the bug', brief: 'This command has one mistake. It is already typed in the terminal: run it, see what goes wrong, then repair it.', task: x.t, start: x.broken, setup: x.setup, sol: x.sol, alt: x.alt, check: x.check, hint: x.hint, why: x.why })),
      ...extra.filter(x => x.ch === c.id)
    ]));
    src.MISSIONS.forEach(s => add(s.id, '?', s.title, s.blurb, s.missions.map(m => ({ id: 'm-' + m.id, old: ['mis', m.id], kind: m.mode, t: m.t, brief: m.brief, task: m.task, files: m.files, cwd: m.cwd, sol: m.sol, verify: m.verify, expect: m.expect, hint: m.hint, why: m.learn, story: true }))));
    const more = src.LAB_MORE || {};
    sets.forEach(s => s.labs.forEach(l => { if (!l.tests) l.tests = l.kind === 'state' ? more[l.id] || [{ look: l.verify }] : [{}, ...(more[l.id] || [])]; }));
    return sets;
  }
  // Work saved before there were labs still counts.
  function migrate(prog, sets) { prog.lab = prog.lab || {}; sets.forEach(s => s.labs.forEach(l => { if (l.old && (prog[l.old[0]] || {})[l.old[1]]) prog.lab[l.id] = 'ok'; })); }

  const API = { build, caseLab, place, callOf, isPublic, prepare, writeFile, tryOut, runTests, runQuick, passes, migrate, squash };
  root.LABKIT = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
