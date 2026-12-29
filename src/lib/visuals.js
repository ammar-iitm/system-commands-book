/* Pictures for the lessons. A lesson picture is plain data (src/visuals/*.js); this file turns it into HTML.
   Every picture is a small stepper: the student moves through it and one thing changes at a time, with a sentence
   that says why. Rendering is DOM-free, so the tests can draw every step of every picture under Node.

   VIS['chapter/lesson'] = one picture or a list of them. Fields shared by all: type, cap (caption).
   type      data
   cmd       parts:[[text, meaning], …]                          one command, taken apart
   flow      nodes:[name | [name, small text], …], steps:[{at:[i,…], go:[from,to], msg, bad, say}]
   pipe      run:'a | b | c', say:[…]                            text after every stage, really run
   tree      steps:[{cmd, say}], root:'/home/student', setup     folders before and after every command, really run
   match     lines:[…], glob, steps:[{p:'regex', say, flags}]    what a pattern matches
   trace     code:'…', steps:[{at:line, v:{name:value}, out, say}]   a script, one line at a time; v:{'Scope':{…}} for several boxes
   fields    lines:[…], sep, steps:[{hi:[n], row, say}], names   a line cut into numbered fields
   lanes     lanes:[name,…], span, steps:[{bars:[[lane,from,to,label,tone]], at, say}]   things over time
   stack     cols:[{t, items:[…]}], steps:[{hi:['item'], say}]   layers on top of each other
   perm      start:'755'                                         nine switches, letters and digits */
(function (root) {
  'use strict';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const L = () => root.LEARN || (typeof require !== 'undefined' ? require('./learn.js') : null);
  const linesOf = s => String(s || '').replace(/\n$/, '').split('\n');
  const T = {};

  /* ---------- one command, taken apart ---------- */
  T.cmd = {
    steps: v => v.parts.filter(p => p[1]).map((p, i) => ({ say: `<code>${esc(p[0])}</code> ${p[1]}`, i })),
    draw(v, k) {
      let n = -1;
      return `<div class="v-cmd">${v.parts.map(p => { if (!p[1]) return `<span class="gap">${esc(p[0])}</span>`; n++; return `<button type="button" data-to="${n}" class="${n === k ? 'on' : ''}"><code>${esc(p[0])}</code>${p[2] ? `<small>${esc(p[2])}</small>` : ''}</button>`; }).join('')}</div>`;
    }
  };

  /* ---------- boxes joined by arrows ---------- */
  T.flow = {
    steps: v => v.steps,
    draw(v, k) {
      const s = v.steps[k], at = new Set(s.at || []), go = s.go || [], lo = Math.min(...go), hi = Math.max(...go), back = go.length && go[0] > go[1];
      return `<div class="v-flow" style="--n:${v.nodes.length}">${v.nodes.map((n, i) => {
        const [name, sub] = Array.isArray(n) ? n : [n], on = at.has(i) || go.includes(i), on2 = go.length && i >= lo && i < hi;
        return `<div class="node ${on ? 'on' : ''} ${s.bad && at.has(i) ? 'bad' : ''}"><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>${i < v.nodes.length - 1 ? `<div class="edge ${on2 ? 'on' : ''} ${on2 && back ? 'back' : ''} ${on2 && s.bad ? 'bad' : ''}">${on2 && i === lo && s.msg ? `<span>${esc(s.msg)}</span>` : ''}</div>` : ''}`;
      }).join('')}</div>${s.note ? `<pre class="v-note">${esc(s.note)}</pre>` : ''}`;
    }
  };

  /* ---------- a real pipeline, one stage at a time ---------- */
  T.pipe = {
    prep(v, mk) { const r = L().pipeSteps(() => { const s = mk(); if (v.setup) s.run(v.setup); return s; }, v.run); if (r.error) throw new Error(r.error); v._ = r.steps; },
    steps: v => v._.map((s, i) => ({ say: (v.say || [])[i] || '' })),
    draw(v, k) {
      const st = v._[k], out = linesOf(st.output), inp = st.input === null ? null : linesOf(st.input), max = v.max || 9;
      const col = (ls, other, tone) => { const left = other ? other.slice() : null; return ls.slice(0, max).map(l => { let c = ''; if (left) { const i = left.indexOf(l); if (i < 0) c = tone; else left.splice(i, 1); } return `<li class="${c}">${esc(l) || '&nbsp;'}</li>`; }).join('') + (ls.length > max ? `<li class="more">and ${ls.length - max} more</li>` : ''); };
      const keeps = st.kind === 'filter';
      return `<div class="v-stages">${v._.map((s, i) => `<button type="button" data-to="${i}" class="${i === k ? 'on' : i < k ? 'past' : ''}"><code>${esc(s.cmd)}</code></button>`).join('<i aria-hidden="true">|</i>')}</div>
        <div class="v-io ${inp ? '' : 'one'}">${inp ? `<div><span class="v-l">Comes in</span><ul class="v-lines">${col(inp, keeps ? out : null, 'gone')}</ul></div><div class="v-arrow" aria-hidden="true"></div>` : ''}<div><span class="v-l">Goes out</span><ul class="v-lines out">${st.output ? col(out, inp && !keeps && st.kind !== 'reorder' ? inp : null, 'new') : '<li class="more">nothing</li>'}</ul></div></div>`;
    }
  };

  /* ---------- folders, before and after each command ---------- */
  T.tree = {
    prep(v, mk) {
      const F = L(), sh = mk(); if (v.setup) sh.run(v.setup);
      const root0 = v.root || '/home/student', keep = v.only;
      v._ = v.steps.map(s => {
        const before = F.flat(sh.fs), r = s.cmd ? sh.run(s.cmd) : { out: '', err: '' }, diff = F.fsDiff(before, F.flat(sh.fs));
        const open = new Map(); (v.open || []).forEach(p => open.set(p, true)); (v.shut || []).forEach(p => open.set(p, false));
        let rows = F.treeRows(sh.fs, { cwd: sh.cwd, diff, before, open }).filter(x => x.path === root0 || x.path.startsWith(root0 === '/' ? '/' : root0 + '/'));
        const base = rows.length ? rows[0].depth : 0;
        if (keep) rows = rows.filter(x => x.cwd || x.path === root0 || x.state || keep.some(q => x.path === q || x.path.startsWith(q + '/') || q.startsWith(x.path + '/')));
        return { rows: rows.map(x => ({ ...x, depth: x.depth - base })), out: (r.out || '').replace(/\n$/, ''), err: (r.err || '').replace(/\n$/, '') };
      });
    },
    steps: v => v.steps,
    draw(v, k) {
      const s = v._[k], word = { new: 'new', gone: 'removed', mod: 'changed', mode: 'permissions changed' };
      return `${v.steps[k].cmd ? `<div class="v-run"><code>$ ${esc(v.steps[k].cmd)}</code>${s.out || s.err ? `<pre>${esc(s.out)}${s.err ? `<span class="e">${esc(s.err)}</span>` : ''}</pre>` : ''}</div>` : ''}
        <ul class="v-tree">${s.rows.map(r => `<li class="${r.type} ${r.state} ${r.cwd ? 'here' : ''}" style="--d:${r.depth}"><span>${esc(r.depth === 0 && r.path !== '/' ? r.path : r.name)}${r.type === 'd' && r.name !== '/' ? '/' : ''}${r.link ? ` <em>points to ${esc(r.link)}</em>` : ''}</span>${r.cwd ? '<b>you are here</b>' : ''}${r.state ? `<b>${word[r.state]}</b>` : ''}</li>`).join('')}</ul>`;
    }
  };

  /* ---------- what a pattern matches ---------- */
  function marks(line, p, flags, glob) {
    if (!p) return { hit: false, html: esc(line) };
    if (glob) { const re = new RegExp('^' + p.replace(/[.+^$()|\\{}]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.').replace(/\[!/g, '[^') + '$'), hit = re.test(line) && !(line[0] === '.' && p[0] !== '.'); return { hit, html: hit ? `<mark>${esc(line)}</mark>` : esc(line) }; }
    const re = new RegExp(p, 'g' + (flags || '')); let out = '', at = 0, hit = false, m;
    while ((m = re.exec(line))) { hit = true; if (m[0] === '') { re.lastIndex++; if (re.lastIndex > line.length) break; continue; } out += esc(line.slice(at, m.index)) + `<mark>${esc(m[0])}</mark>`; at = m.index + m[0].length; }
    return { hit, html: out + esc(line.slice(at)) };
  }
  T.match = {
    steps: v => v.steps,
    draw(v, k) {
      const s = v.steps[k], ls = s.lines || v.lines;
      return `<div class="v-pat"><span class="v-l">${esc(v.label || (v.glob ? 'Pattern' : 'Regex'))}</span><code>${esc(s.show || s.p) || 'none yet'}</code></div><ul class="v-lines wide">${ls.map(l => { const r = marks(l, s.p, s.flags, v.glob), hit = s.inv ? !r.hit : r.hit; return `<li class="${hit ? 'hit' : s.p ? 'gone' : ''}">${s.inv ? esc(l) : r.html}</li>`; }).join('')}</ul>`;
    }
  };

  /* ---------- a script, one line at a time ---------- */
  T.trace = {
    steps: v => v.steps,
    draw(v, k) {
      const s = v.steps[k], code = linesOf(s.code || v.code), on = new Set([].concat(s.at === undefined ? [] : s.at));
      let vars = {}, prev = {}, out = [];
      for (let i = 0; i <= k; i++) { const x = v.steps[i]; if (i === k) prev = vars; if (x.v) vars = x.set ? x.v : merge(vars, x.v); if (x.out !== undefined) out.push([x.out, i === k]); }
      const scoped = Object.values(vars).some(x => x && typeof x === 'object');
      const box = (t, o, p) => `<div class="v-box"><span class="v-l">${esc(t)}</span>${Object.keys(o).length ? `<dl>${Object.keys(o).map(n => `<div class="${!p || p[n] !== o[n] ? 'new' : ''}"><dt>${esc(n)}</dt><dd>${esc(o[n]) || '<i>empty</i>'}</dd></div>`).join('')}</dl>` : '<p>nothing yet</p>'}</div>`;
      const any = v.steps.some(x => x.v), prints = v.steps.some(x => x.out !== undefined);
      return `<div class="v-trace ${any || prints ? '' : 'one'}"><ol class="v-code">${code.map((l, i) => `<li class="${on.has(i + 1) ? 'on' : ''}"><code>${esc(l) || '&nbsp;'}</code></li>`).join('')}</ol>${any || prints ? `<div class="v-state">${any ? (scoped ? Object.keys(vars).map(n => box(n, vars[n] || {}, prev[n])).join('') : box(v.vars || 'Variables', vars, prev)) : ''}${prints ? `<div class="v-box"><span class="v-l">Printed</span><pre class="v-out">${out.map(o => `<span class="${o[1] ? 'new' : ''}">${esc(o[0])}</span>`).join('\n') || '<i>nothing yet</i>'}</pre></div>` : ''}</div>` : ''}</div>`;
    }
  };
  function merge(a, b) { const o = { ...a }; for (const k in b) o[k] = b[k] && typeof b[k] === 'object' ? { ...(a[k] || {}), ...b[k] } : b[k]; return o; }

  /* ---------- a line cut into fields ---------- */
  T.fields = {
    steps: v => v.steps,
    draw(v, k) {
      const s = v.steps[k], hi = new Set(s.hi || []), rows = v.lines.map(l => v.sep === undefined ? l.trim().split(/\s+/) : l.split(v.sep)), n = Math.max(...rows.map(r => r.length)), pre = v.pre === undefined ? '$' : v.pre;
      const last = r => r.length;
      return `<div class="v-scroll"><table class="v-fields"><thead><tr>${v.nr ? '<th>NR</th>' : ''}${Array.from({ length: n }, (_, i) => `<th class="${hi.has(i + 1) ? 'on' : ''}">${pre}${i + 1}${v.names && v.names[i] ? `<small>${esc(v.names[i])}</small>` : ''}</th>`).join('')}</tr></thead><tbody>${rows.map((r, j) => { const dead = s.row !== undefined && ![].concat(s.row).includes(j + 1); return `<tr class="${dead ? 'dim' : ''}">${v.nr ? `<td class="nr">${j + 1}</td>` : ''}${Array.from({ length: n }, (_, i) => `<td class="${!dead && (hi.has(i + 1) || (hi.has('NF') && i + 1 === last(r))) ? 'on' : ''}">${esc(r[i])}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div>${s.out !== undefined ? `<div class="v-box"><span class="v-l">Printed</span><pre class="v-out">${esc(s.out) || '<i>nothing</i>'}</pre></div>` : ''}`;
    }
  };

  /* ---------- things over time ---------- */
  T.lanes = {
    steps: v => v.steps,
    draw(v, k) {
      const s = v.steps[k], span = v.span || 10;
      return `<div class="v-lanes">${v.lanes.map((n, i) => `<div class="lane"><b>${esc(n)}</b><div class="track">${s.bars.filter(b => b[0] === i).map(b => `<span class="bar-${b[4] || 'run'}" style="left:${b[1] / span * 100}%;width:${(b[2] - b[1]) / span * 100}%">${esc(b[3] || '')}</span>`).join('')}${s.at !== undefined ? `<i style="left:${s.at / span * 100}%"></i>` : ''}</div></div>`).join('')}</div>${s.note ? `<pre class="v-note">${esc(s.note)}</pre>` : ''}`;
    }
  };

  /* ---------- layers ---------- */
  T.stack = {
    steps: v => v.steps,
    draw(v, k) {
      const s = v.steps[k], hi = new Set(s.hi || []), off = new Set(s.off || []);
      return `<div class="v-stack" style="--n:${v.cols.length}">${v.cols.map(c => `<div><span class="v-l">${esc(c.t)}</span><ul>${c.items.map(x => { const [t, sub] = Array.isArray(x) ? x : [x]; return `<li class="${hi.has(t) ? 'on' : ''} ${off.has(t) ? 'off' : ''}"><b>${esc(t)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</li>`; }).join('')}</ul></div>`).join('')}</div>`;
    }
  };

  /* ---------- permissions: nine switches ---------- */
  T.perm = {
    steps: () => [{ say: '' }],
    draw(v) {
      const m = parseInt(v.start || '755', 8), who = ['User (owner)', 'Group', 'Others'];
      return `<div class="v-perm">${who.map((w, g) => { const d = (m >> ((2 - g) * 3)) & 7; return `<fieldset><legend>${w}</legend>${[['r', 4, 'read'], ['w', 2, 'write'], ['x', 1, 'run']].map(([l, b, t]) => `<label><input type="checkbox" data-g="${g}" data-b="${b}" ${d & b ? 'checked' : ''}><b>${l}</b><span>${t}</span><i>${b}</i></label>`).join('')}<output data-g="${g}">${d}</output></fieldset>`; }).join('')}</div><p class="v-permout" aria-live="polite"></p>`;
    },
    wire(host) {
      const upd = () => {
        const d = [0, 0, 0]; host.querySelectorAll('input').forEach(c => { if (c.checked) d[+c.dataset.g] += +c.dataset.b; });
        host.querySelectorAll('output').forEach(o => { o.textContent = d[+o.dataset.g]; });
        host.querySelector('.v-permout').innerHTML = `<code>chmod ${d.join('')} file</code> gives <code>${d.map(permStr).join('')}</code>`;
      };
      host.querySelectorAll('input').forEach(c => { c.onchange = upd; }); upd();
    }
  };
  const permStr = d => (d & 4 ? 'r' : '-') + (d & 2 ? 'w' : '-') + (d & 1 ? 'x' : '-');

  const listFor = id => [].concat((root.VIS || {})[id] || []);
  function prepare(v, mk) { const t = T[v.type]; if (!t) throw new Error('unknown picture type ' + v.type); if (t.prep && !v._) t.prep(v, mk); return t.steps(v); }
  const draw = (v, k) => T[v.type].draw(v, k);

  function mount(host, v, mk) {
    const steps = prepare(v, mk), many = steps.length > 1; let k = 0;
    host.className = 'vis'; host.innerHTML = `${v.cap ? `<figcaption>${v.cap}</figcaption>` : ''}<div class="v-stage"></div>${many || steps[0].say ? `<div class="v-foot"><p class="v-say" aria-live="polite"></p>${many ? '<div class="v-ctl"><button type="button" class="v-back" aria-label="Previous step"></button><span class="v-n"></span><button type="button" class="v-next">Next step</button></div>' : ''}</div>` : ''}`;
    const q = s => host.querySelector(s), stage = q('.v-stage');
    const show = (n, moved) => {
      k = n; stage.innerHTML = draw(v, k); if (T[v.type].wire) T[v.type].wire(stage);
      if (q('.v-say')) q('.v-say').innerHTML = steps[k].say || '';
      if (many) { q('.v-n').textContent = `${k + 1} of ${steps.length}`; q('.v-back').disabled = k === 0; q('.v-next').textContent = k === steps.length - 1 ? 'Start again' : 'Next step'; }
      if (moved) stage.classList.remove('still');
    };
    if (many) {
      q('.v-next').onclick = () => show(k === steps.length - 1 ? 0 : k + 1, true); q('.v-back').onclick = () => show(k - 1, true);
      stage.addEventListener('click', e => { const b = e.target.closest('[data-to]'); if (b) show(+b.dataset.to, true); });
      // the picture keeps the height of its tallest step, so the buttons stay under the pointer
      let tall = 0; for (let i = 0; i < steps.length; i++) { stage.innerHTML = draw(v, i); tall = Math.max(tall, stage.offsetHeight); } stage.style.minHeight = tall + 'px';
    }
    stage.classList.add('still'); show(0);
  }
  const VISUALS = { types: T, listFor, prepare, draw, mount, permStr };
  root.VISUALS = VISUALS;
  if (typeof module !== 'undefined' && module.exports) module.exports = VISUALS;
})(typeof window !== 'undefined' ? window : globalThis);
