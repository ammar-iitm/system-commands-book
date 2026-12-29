/* ================= The moving picture that opens Home =================
   System Commands: a pipe you can switch on piece by piece. The lines of a file move, join and grow into a chart.
   Linux: the folders of a Linux machine as a small map. Choose one and the prompt walks there.
   Both play by themselves until you touch them, and stop when they are out of sight. */
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
// Calls step(i) again and again until the visitor takes over or leaves the page.
function selfPlay(host, ms, step) {
  let i = 0, seen = true, id = setInterval(() => { if (seen && !document.hidden) step(i++); }, ms);
  const look = new IntersectionObserver(e => { seen = e[0].isIntersecting; }); look.observe(host);
  const stop = () => { clearInterval(id); id = 0; look.disconnect(); }; if (calm()) stop();
  return stop;
}

/* ---------- A pipe that does what the real commands do ---------- */
const PIPE = [['sort', 'sort'], ['uniq', 'uniq -c'], ['top', 'sort -rn'], ['head', 'head -n 3']];
const byText = (a, b) => a < b ? -1 : a > b ? 1 : 0;
// Rows are {id, t: the text, n: how many lines it stands for once uniq -c has counted}. Joined rows remember who they came from.
function pipeRows(words, on) {
  let rows = words.map((t, id) => ({ id, t, n: 0, from: [id] }));
  if (on.sort) rows.sort((a, b) => byText(a.t, b.t) || a.id - b.id);
  if (on.uniq) rows = rows.reduce((out, r) => { const z = out[out.length - 1]; if (z && z.t === r.t) { z.n++; z.from.push(r.id); } else out.push({ ...r, n: 1, from: [r.id] }); return out; }, []);
  if (on.top) rows.sort((a, b) => b.n - a.n || byText(b.t, a.t) || a.id - b.id);
  return on.head ? rows.slice(0, 3) : rows;
}
function pipeSay(on, k) {
  if (!k) return 'Nine lines, just as they are in the file.';
  if (!on[k]) return 'Taken out again. Watch what is missing now.';
  if (k === 'sort') return 'Equal lines now stand next to each other.';
  if (k === 'uniq') return on.sort ? 'Neighbours that are equal become one line, with a count.' : 'It only joins neighbours. Without sort, equal lines that stand apart are counted apart.';
  if (k === 'top') return on.uniq ? 'The biggest count comes first.' : 'There are no numbers yet, so this only turns the alphabet around.';
  return 'Only the first three lines get through.';
}
function heroPipe(host) {
  const words = freshShell().run('cat fruits.txt').out.trim().split('\n'), kinds = [...new Set(words)].sort(), on = {};
  host.innerHTML = `<div class="hp-line"><span class="hp-cat">cat fruits.txt</span>${PIPE.map(([k, t]) => `<button type="button" data-k="${k}" aria-pressed="false"><i aria-hidden="true">|</i>${t}</button>`).join('')}</div>
    <div class="hp-rows" role="img" aria-label="The lines that come out of the pipe">${words.map((w, i) => `<div data-i="${i}" style="--h:${kinds.indexOf(w)}"><u></u><b></b><span>${esc(w)}</span></div>`).join('')}</div><p class="hp-say" aria-live="polite"></p>`;
  const say = $('.hp-say', host), els = $$('[data-i]', host);
  const draw = k => {
    const rows = pipeRows(words, on); $$('[data-k]', host).forEach(b => b.setAttribute('aria-pressed', !!on[b.dataset.k]));
    // a line that was joined slides under the one that counts it; a line that was cut off falls away
    els.forEach((el, i) => { const at = rows.findIndex(r => r.from.includes(i)), lead = at >= 0 && rows[at].id === i; el.style.setProperty('--y', at < 0 ? words.length : at); el.style.setProperty('--n', lead ? rows[at].n : 0); el.classList.toggle('gone', !lead); $('b', el).textContent = lead && rows[at].n ? rows[at].n : ''; });
    host.classList.toggle('counted', !!on.uniq); say.textContent = pipeSay(on, k);
  };
  draw();
  const stop = selfPlay(host, 2600, i => { const s = i % 6; if (s < 4) { on[PIPE[s][0]] = true; draw(PIPE[s][0]); } else if (s === 5) { PIPE.forEach(p => { on[p[0]] = false; }); draw(); } });
  $$('[data-k]', host).forEach(b => b.onclick = () => { stop(); on[b.dataset.k] = !on[b.dataset.k]; draw(b.dataset.k); });
  return stop;
}

/* ---------- The folders as a map ---------- */
// name, the folder it is in, where it sits (0 to 100), what it is for
const PLACE = [
  ['/', '', 46, 52, 'The root. Every path starts here.'],
  ['home', '/', 30, 35, 'One folder for each person who uses the machine.'], ['student', '/home', 14, 25, 'Your own folder. Its short name is ~.'], ['notes', '/home/student', 8, 7, 'A folder you made yourself. Here you may do anything.'],
  ['etc', '/', 65, 29, 'Settings of the system, as plain text files.'], ['ssh', '/etc', 87, 18, 'How this machine accepts logins from others.'],
  ['usr', '/', 71, 55, 'Installed programs and what they need.'], ['bin', '/usr', 93, 48, 'The commands themselves. ls and grep live here.'],
  ['var', '/', 60, 77, 'Files that keep growing while the system runs.'], ['log', '/var', 81, 90, 'What happened, and when. Look here when something breaks.'],
  ['tmp', '/', 35, 84, 'Scratch space. It is cleaned out regularly.'], ['dev', '/', 13, 63, 'Your disks, screen and keyboard, shown as files.'], ['proc', '/', 48, 12, 'The running programs, one numbered folder each.']
];
const folderPath = ([t, up]) => up === '' ? '/' : (up === '/' ? '' : up) + '/' + t;
// The walk from where you stand to a folder, as pieces {n, a, b}: along the line that ends in folder n, from a to b (0 is the parent's end).
// You may stand in the middle of a line, so a new choice never makes the dot jump. up[n] is the parent of n, the root has none.
function mapWalk(up, at, to) {
  const goal = []; for (let n = to; n >= 0; n = up[n]) goal.unshift(n);
  const way = []; let { n, u } = at;
  if (goal.includes(n)) { if (u < 1) way.push({ n, a: u, b: 1 }); }
  else while (!goal.includes(n)) { way.push({ n, a: u, b: 0 }); n = up[n]; u = 1; }
  return [...way, ...goal.slice(goal.indexOf(n) + 1).map(n => ({ n, a: 0, b: 1 }))];
}
function heroMap(host) {
  const nodes = PLACE.map((p, i) => ({ i, t: p[0], x: p[2], y: p[3], d: p[4], path: folderPath(p), ox: 0, oy: 0, vx: 0, vy: 0 })), of = p => nodes.find(n => n.path === p);
  const up = PLACE.map(p => p[1] === '' ? -1 : of(p[1]).i), kid = nodes.map(n => up.indexOf(n.i)), deep = i => up[i] < 0 ? 0 : deep(up[i]) + 1, still = calm();
  host.innerHTML = `<div class="hm-map"><svg aria-hidden="true">${['hm-line', 'hm-lit'].map(c => `<g class="${c}">${nodes.slice(1).map(n => `<path pathLength="1" style="--d:${deep(n.i)}"/>`).join('')}</g>`).join('')}<g class="hm-you"><circle class="ring" r="13"/><circle class="glow" r="13"/><circle r="5"/></g></svg>${nodes.map(n => `<button type="button" class="${n.i ? '' : 'root'}" style="--d:${deep(n.i)}" aria-label="Go to ${n.path}"><i>${n.i ? '' : '/'}</i>${n.i ? `<span>${n.t}</span>` : ''}</button>`).join('')}</div>
    <div class="hm-say"><p class="hm-cmd"><b>$</b> cd <code></code></p><p aria-live="polite"></p></div>`;
  const map = $('.hm-map', host), svg = $('svg', map), btn = $$('button', map), line = [null, ...$$('.hm-line path', map)], lit = [null, ...$$('.hm-lit path', map)], you = $('.hm-you', map), text = $('.hm-say p:last-child', host);
  let W = 0, H = 0, P = [], C = [], pos = { n: of('/home/student').i, u: 1 }, way = [], v = 0, raf = 0, last = 0, seen = true, mouse = null, gone = false;

  // One curve for each line. It leaves a folder in the direction in which it arrived there, so a longer path is one flowing stroke.
  function curves() {
    P = nodes.map(n => [n.x / 100 * W + n.ox, n.y / 100 * H + n.oy]);
    const unit = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
    const into = i => { const p = P[up[i]], a = unit(p, P[i]); if (kid[i] > 0) return unit(p, P[kid[i]]); const k = i % 2 ? .3 : -.3; return [a[0] - a[1] * k, a[1] + a[0] * k]; };
    C = nodes.map((n, i) => { if (!i) return null; const a = P[up[i]], b = P[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) * .38, o = up[i] ? into(up[i]) : unit(a, b), e = into(i), c = [a, [a[0] + o[0] * l, a[1] + o[1] * l], [b[0] - e[0] * l, b[1] - e[1] * l], b]; c.len = 0; c.at = [0]; let q = a; for (let k = 1; k <= 32; k++) { const z = point(c, k / 32); c.len += Math.hypot(z[0] - q[0], z[1] - q[1]); c.at.push(c.len); q = z; } return c; });
  }
  const point = (c, t) => { const s = 1 - t, w = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t]; return [0, 1].map(k => c.reduce((n, p, i) => n + p[k] * w[i], 0)); };
  // the point after a share u of the length, so the speed is even along the curve
  const along = (c, u) => { const d = u * c.len; let k = 1; while (k < 32 && c.at[k] < d) k++; return point(c, (k - 1 + (d - c.at[k - 1]) / (c.at[k] - c.at[k - 1] || 1)) / 32); };

  // Each name goes to the side of its dot where lines, dots and other names are farthest away.
  function names() {
    const dots = C.flatMap(c => c ? Array.from({ length: 33 }, (_, k) => point(c, k / 32)) : []), boxes = [];
    nodes.slice(1).forEach(n => {
      const el = $('span', btn[n.i]), w = el.offsetWidth, h = el.offsetHeight * .72, [x, y] = P[n.i]; let best = null;
      for (let k = 0; k < 24; k++) {
        const a = k * Math.PI / 12, dx = Math.cos(a) * (11 + w / 2), dy = Math.sin(a) * (11 + h / 2), cx = x + dx, cy = y + dy, off = (px, py, pw = 0, ph = 0) => Math.hypot(Math.max(0, Math.abs(px - cx) - (w + pw) / 2), Math.max(0, Math.abs(py - cy) - (h + ph) / 2));
        const out = Math.max(0, w / 2 - cx, cx + w / 2 - W, h / 2 - cy, cy + h / 2 - H), room = Math.min(16, ...dots.map(p => off(...p)), ...P.filter((_, i) => i !== n.i).map(p => off(...p) - 6), ...boxes.map(b => off(...b))) - out * 4 + (k % 6 ? 0 : 1.5);
        if (!best || room > best.room) best = { room, dx, dy, box: [cx, cy, w, h] };
      }
      boxes.push(best.box); el.style.transform = `translate(calc(-50% + ${best.dx.toFixed(1)}px),calc(-50% + ${best.dy.toFixed(1)}px))`;
    });
  }
  function draw() {
    curves();
    const on = []; for (let i = pos.n; i >= 0; i = up[i]) on.push(i);
    nodes.forEach((n, i) => {
      btn[i].style.transform = `translate(${P[i][0].toFixed(2)}px,${P[i][1].toFixed(2)}px)`; btn[i].classList.toggle('way', on.includes(i) && (i !== pos.n || pos.u > .97)); if (!i) return;
      const d = 'M' + C[i].map(p => p[0].toFixed(2) + ' ' + p[1].toFixed(2)).join(' ').replace(/^(\S+ \S+) /, '$1C'), share = i === pos.n ? pos.u : on.includes(i) ? 1 : 0;
      line[i].setAttribute('d', d); lit[i].setAttribute('d', d); lit[i].style.strokeDasharray = `${share} 2`; lit[i].style.visibility = share > .001 ? 'visible' : 'hidden';
    });
    const p = pos.n ? along(C[pos.n], pos.u) : P[0]; you.setAttribute('transform', `translate(${p[0].toFixed(2)} ${p[1].toFixed(2)})`);
  }
  function frame(t) {
    raf = 0; if (gone) return; const dt = Math.min(.05, Math.max(.001, (t - last) / 1000)); last = t; let busy = false;
    // near dots lean a little towards the mouse, and swing back softly
    nodes.forEach(n => { let tx = 0, ty = 0; if (mouse && n.i) { const dx = mouse[0] - n.x / 100 * W, dy = mouse[1] - n.y / 100 * H, d = Math.hypot(dx, dy) || 1, f = Math.max(0, 1 - d / 110); tx = dx / d * f * Math.min(7, d); ty = dy / d * f * Math.min(7, d); } n.vx += ((tx - n.ox) * 90 - n.vx * 17) * dt; n.vy += ((ty - n.oy) * 90 - n.vy * 17) * dt; n.ox += n.vx * dt; n.oy += n.vy * dt; if (Math.abs(n.vx) + Math.abs(n.vy) + Math.abs(tx - n.ox) + Math.abs(ty - n.oy) > .05) busy = true; });
    if (way.length) {
      // one speed for the whole walk: it gathers, keeps going through every folder, and slows down only before the last one
      const rest = way.reduce((s, w) => s + Math.abs(w.b - w.a) * C[w.n].len, 0); v = Math.min(v + 1100 * dt, 430, rest * 4.5 + 6);
      let step = v * dt; while (way.length && step > 0) { const w = way[0], l = C[w.n].len, left = Math.abs(w.b - w.a) * l; if (step >= left) { step -= left; w.a = w.b; way.shift(); pos = w.b || up[w.n] < 0 ? { n: w.n, u: w.b } : { n: up[w.n], u: 1 }; } else { w.a += Math.sign(w.b - w.a) * step / l; pos = { n: w.n, u: w.a }; step = 0; } }
      busy = true; if (!way.length) v = 0;
    }
    draw(); if (busy && seen) raf = requestAnimationFrame(frame);
  }
  const wake = () => { if (!raf && !gone && W) { last = performance.now(); raf = requestAnimationFrame(frame); } };
  const goTo = n => {
    const was = way[0]; way = mapWalk(up, pos, n.i); if (still) { way = []; pos = { n: n.i, u: 1 }; }
    if (was && way[0] && (was.b > was.a) !== (way[0].b > way[0].a)) v = 0;
    btn.forEach((b, i) => { b.classList.toggle('on', i === n.i); b.setAttribute('aria-current', i === n.i ? 'location' : 'false'); }); $('.hm-cmd code', host).textContent = n.path; text.textContent = n.d; if (!still) text.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: 'ease-out' }); wake();
  };
  const size = () => { if (gone || !map.clientWidth) return; W = map.clientWidth; H = map.clientHeight; svg.setAttribute('viewBox', `0 0 ${W} ${H}`); draw(); names(); }, grow = new ResizeObserver(size), look = new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen) wake(); });
  size(); grow.observe(map); look.observe(host); document.fonts.ready.then(size);
  if (!still) { map.onpointermove = e => { if (e.pointerType !== 'mouse') return; const b = map.getBoundingClientRect(); mouse = [e.clientX - b.left, e.clientY - b.top]; wake(); }; map.onpointerleave = () => { mouse = null; wake(); }; }
  goTo(nodes[pos.n]);
  const tour = ['/var/log', '/usr/bin', '/etc/ssh', '/home/student/notes', '/proc', '/tmp', '/home/student'], stop = selfPlay(host, 4200, i => goTo(of(tour[i % tour.length])));
  btn.forEach((b, i) => b.onclick = () => { stop(); goTo(nodes[i]); });
  return () => { gone = true; stop(); look.disconnect(); grow.disconnect(); cancelAnimationFrame(raf); };
}
