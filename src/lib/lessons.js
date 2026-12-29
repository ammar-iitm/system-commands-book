/* Reads the lesson files in src/lessons/*.html and attaches each lesson to its chapter section. No DOM, runs under Node.
   One lesson looks like this. Every part except <h>, <sum>, <notes> and <take> is optional.

   <lesson id="chapter/section">
     <h>Title</h>  <sum>One-line summary</sum>
     <picture>An everyday comparison</picture>
     <notes> …HTML… </notes>
     <worked><goal>The task</goal>
       <step><cmd>ls -l</cmd>What it does and what to look at</step>            runs in the sandbox, output is live
       <step><cmd fails>cat nope</cmd>…</step>                                  the same, but an error is expected
       <step><cmd>ssh lab</cmd><out>typical output</out>…</step>                not run: shows the given output
       <step><keys>dd</keys><out>…</out>…</step>                                keys pressed in a program, no $ prompt
     </worked>
     <trap><bad>x = 5</bad><good>x=5</good>Why</trap>
     <take>The lesson in one line</take>
     <ask><q>Question</q><opt>Wrong</opt><opt ok>Right</opt><why>Reason</why></ask>
   </lesson> */
(function (root) {
  'use strict';
  const plain = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const find = (src, tag) => [...src.matchAll(new RegExp(`<${tag}((?:\\s[^>]*)?)>([\\s\\S]*?)</${tag}>`, 'g'))].map(m => ({ attr: m[1].trim(), body: m[2], raw: m[0] }));
  const one = (src, tag) => (find(src, tag)[0] || { body: '' }).body.trim();
  const rest = (raw, tags) => tags.reduce((s, t) => s.replace(new RegExp(`<${t}(?:\\s[^>]*)?>[\\s\\S]*?</${t}>`, 'g'), ''), raw).trim();

  function parseLesson(id, src) {
    const worked = one(src, 'worked');
    return {
      id, h: plain(one(src, 'h')), sum: one(src, 'sum'), picture: one(src, 'picture'), html: one(src, 'notes'), take: one(src, 'take'),
      worked: worked ? {
        goal: one(worked, 'goal'),
        steps: find(worked, 'step').map(({ body }) => {
          const cmd = find(body, 'cmd')[0], keys = find(body, 'keys')[0], out = find(body, 'out')[0];
          return { cmd: plain((cmd || keys || { body: '' }).body.trim()), keys: !!keys, fails: !!cmd && cmd.attr === 'fails', out: out ? plain(out.body.replace(/^\n|\s+$/g, '')) : null, say: rest(body, ['cmd', 'keys', 'out']) };
        })
      } : null,
      traps: find(src, 'trap').map(({ body }) => ({ bad: plain(one(body, 'bad')), good: plain(one(body, 'good')), why: rest(body, ['bad', 'good']) })),
      checks: find(src, 'ask').map(({ body }) => {
        const opts = find(body, 'opt');
        return { q: plain(one(body, 'q')), o: opts.map(x => plain(x.body.trim())), a: opts.findIndex(x => x.attr === 'ok'), e: plain(one(body, 'why')) };
      })
    };
  }
  const parse = src => find(src, 'lesson').map(({ attr, body }) => parseLesson((/id="([^"]+)"/.exec(attr) || [])[1], body));

  // Returns the ids that did not match a section, so the tests can report a typo.
  function attach(chapters, sources) {
    const unknown = [];
    sources.flatMap(parse).forEach(l => {
      const [c, s] = l.id.split('/'), sec = ((chapters.find(x => x.id === c) || {}).sections || []).find(x => x.id === s);
      if (!sec) { unknown.push(l.id); return; }
      const { id, ...parts } = l; Object.assign(sec, parts);
    });
    return unknown;
  }

  // Runs a worked example from the first step to the last in one shell and returns the text to show under each command.
  function runWorked(sh, worked) {
    return worked.steps.map(st => {
      if (st.keys || st.out !== null) return { out: st.out || '', err: '', live: false };
      const r = sh.run(st.cmd);
      return { out: (r.out || '').replace(/\n$/, ''), err: (r.err || '').replace(/\n$/, ''), live: true };
    });
  }

  /* ---------- Progress: a chapter is complete when all of its lessons are ---------- */
  const key = (c, s) => c.id + '/' + s.id;
  const lessonDone = (prog, c, s) => !!(prog.done[c.id] || (prog.les || {})[key(c, s)]);
  const lessonsDone = (prog, c) => c.sections.filter(s => lessonDone(prog, c, s)).length;
  function markLesson(prog, c, s, on) {
    prog.les = prog.les || {};
    if (prog.done[c.id]) c.sections.forEach(x => { prog.les[key(c, x)] = true; });
    if (on) prog.les[key(c, s)] = true; else delete prog.les[key(c, s)];
    prog.done[c.id] = c.sections.every(x => prog.les[key(c, x)]);
  }
  function markChapter(prog, c, on) {
    prog.les = prog.les || {};
    c.sections.forEach(s => { if (on) prog.les[key(c, s)] = true; else delete prog.les[key(c, s)]; });
    prog.done[c.id] = on;
  }

  const L = { parse, attach, runWorked, lessonDone, lessonsDone, markLesson, markChapter };
  root.LESSONS = L;
  if (root.CH && root.LESSON_SRC) attach(root.CH, root.LESSON_SRC);
  if (typeof module !== 'undefined' && module.exports) module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);
