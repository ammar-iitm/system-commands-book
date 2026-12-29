/* ================= Terminal =================
   makeTerm(host, {sh, onRun(cmd, result, term), hello, reset}) draws a terminal in host and returns
   { sh, type(cmd), run(cmd), say(html), focus() }. Typing happens in a real text box laid over the prompt line, so
   selecting, pasting and phone keyboards work as everywhere else. */
const cmdLog = store.get('hist', []);
// Is this only the first part of a command? Then the shell shows > and waits for more, as Bash does.
function unfinished(src) {
  let q = '', depth = 0, word = '', head = true; const open = [], here = [];
  const end = () => {
    if (word && head) {
      if (/^(if|case|for|while|until|select)$/.test(word)) open.push(word); else if (word === '{') open.push('{');
      else if (word === 'fi' || word === 'esac' || word === 'done' || word === '}') open.pop();
    }
    if (word) head = /^(then|do|else|elif|if|while|until|!|\{)$/.test(word) && head; word = '';
  };
  const ls = src.split('\n');
  for (let i = 0; i < ls.length; i++) {
    if (here.length) { if (ls[i].trim() === here[0]) here.shift(); continue; }
    const l = ls[i];
    for (let j = 0; j < l.length; j++) {
      const c = l[j];
      if (q === "'") { if (c === "'") q = ''; continue; }
      if (c === '\\') { if (j === l.length - 1 && i === ls.length - 1) return true; j++; word += 'x'; continue; }
      if (q === '"') { if (c === '"') q = ''; continue; }
      if (c === "'" || c === '"') { q = c; word += 'x'; continue; }
      if (c === '#' && !word) break;
      const h = /^<<-?\s*(['"]?)([A-Za-z_]\w*)\1/.exec(l.slice(j)); if (h && l[j - 1] !== '<') { here.push(h[2]); j += h[0].length - 1; continue; }
      if (c === '(') { depth++; end(); head = true; } else if (c === ')') { depth--; end(); head = true; }
      else if (/[;&|]/.test(c)) { end(); head = true; } else if (/\s/.test(c)) end(); else word += c;
    }
    if (!q) { end(); if (i < ls.length - 1) head = true; }
  }
  return !!q || depth > 0 || open.length > 0 || here.length > 0 || /(\||&&)\s*$/.test(src);
}
function makeTerm(host, o) {
  const T = { sh: o.sh || freshShell() }; let buf = [], hi = cmdLog.length, draft = '', stdin = null, find = null, lastTab = '';
  host.classList.add('tt');
  host.innerHTML = `<div class="tt-bar"><b>student@linuxlab</b><span class="sp"></span><button type="button" data-t="files" aria-pressed="false">Files</button><button type="button" data-t="clear">Clear</button><button type="button" data-t="reset">Reset</button></div>
    <div class="tt-main"><div class="tt-scroll"><div class="tt-log" role="log" aria-live="polite"></div><div class="tt-in"><span class="tt-ps" aria-hidden="true"></span><textarea rows="1" aria-label="Terminal. Type a command and press Enter" spellcheck="false" autocomplete="off" autocapitalize="off" autocorrect="off"></textarea></div></div><aside class="tt-files" aria-label="Files" hidden></aside></div>
    <div class="tt-keys" aria-label="Extra keys">${['Tab', '↑', '↓', 'Ctrl C', '|', '>', '~', '/', '-', '$', '*', "'"].map(k => `<button type="button" data-k="${esc(k)}">${esc(k)}</button>`).join('')}</div>`;
  const scroll = $('.tt-scroll', host), log = $('.tt-log', host), box = $('.tt-in textarea', host), ps = $('.tt-ps', host), files = $('.tt-files', host);
  const down = () => { scroll.scrollTop = scroll.scrollHeight; };
  const prompt = () => { const p = T.sh.prompt(); return find !== null ? { t: `(search) ${find}: `, h: `<i>(search) ${esc(find)}:</i> ` } : stdin ? { t: stdin.label || '', h: esc(stdin.label || '') } : buf.length ? { t: '> ', h: '<i>&gt; </i>' } : { t: `${p.user}:${p.dir}$ `, h: `<b>${esc(p.user)}</b>:<em>${esc(p.dir)}</em>$ ` }; };
  const fit = () => { box.style.height = 'auto'; box.style.height = box.scrollHeight + 'px'; down(); };
  const ask = () => { const p = prompt(); ps.innerHTML = p.h; box.style.textIndent = p.t.length + 'ch'; fit(); };
  const put = (html, cls) => { const d = document.createElement('div'); d.className = cls || 'o'; d.innerHTML = html; log.appendChild(d); while (log.childNodes.length > 600) log.firstChild.remove(); };
  T.say = html => { put(html, 'say'); down(); };
  T.type = c => { box.value = c; fit(); box.focus(); box.setSelectionRange(c.length, c.length); };
  T.focus = () => box.focus({ preventScroll: true });

  // ls shows folders, links and programs in colour, as on a real system
  const paint = (cmd, out) => {
    const m = /^\s*(ls|ll|la)\b([^|>;&]*)$/.exec(cmd); if (!m) return esc(out);
    const arg = m[2].trim().split(/\s+/).filter(x => x && x[0] !== '-')[0], base = arg && (T.sh.get(arg) || {}).t === 'd' ? arg + '/' : '';
    const col = n => { const f = T.sh.get(base + n); return !f ? esc(n) : f.t === 'd' ? `<em>${esc(n)}</em>` : f.link ? `<u>${esc(n)}</u>` : f.m & 0o111 ? `<b>${esc(n)}</b>` : esc(n); };
    return out.split('\n').map(l => /^[dl-][rwx-]{9} /.test(l) ? l.replace(/(\S+)( -> .*)?$/, (_, n, k) => col(n) + esc(k || '')) : /^total /.test(l) ? esc(l) : l.split(/(\s{2,})/).map(col).join('')).join('\n');
  };
  function drawFiles(diff, before) {
    if (files.hidden) return;
    const rows = LEARN.treeRows(T.sh.fs, { cwd: T.sh.cwd, diff, before, pristine: pristine() }).filter(r => r.path.startsWith('/home/student') || r.cwd || r.state);
    files.innerHTML = `<h3>Your files</h3><ul>${rows.map(r => `<li class="${r.type} ${r.state} ${r.cwd ? 'here' : ''}" style="--d:${Math.max(0, r.depth - 2)}">${ICON(r.type === 'd' ? 'folder' : 'file')}<span>${esc(r.name)}</span>${r.cwd ? '<small>you are here</small>' : ''}</li>`).join('')}</ul>`;
  }
  T.run = cmd => {
    const p = T.sh.prompt(), head = `<b>${esc(p.user)}</b>:<em>${esc(p.dir)}</em>$ `;
    put(head + esc(cmd).replace(/\n/g, '\n<i>&gt; </i>'), 'c');
    if (cmd.trim()) { if (cmdLog[cmdLog.length - 1] !== cmd) cmdLog.push(cmd); while (cmdLog.length > 200) cmdLog.shift(); store.set('hist', cmdLog); }
    hi = cmdLog.length;
    const ed = /^\s*(?:sudo\s+)?(nano|vim?|emacs|pico|edit)\s+(?:-\S+\s+)*(\S+)\s*$/.exec(cmd);
    if (ed) return editor(T.sh.norm(ed[2].replace(/^~(?=\/|$)/, '/home/student')), ed[1]);
    const x = /^\s*explain\s+(.+)$/.exec(cmd); if (x) { put(explainText(x[1]), 'say'); return ask(); }
    // cat > file, and read, wait for the keyboard
    if (/^\s*cat\s*(>>?\s*\S+\s*)?$/.test(cmd)) { stdin = { cmd, lines: [] }; put('Type your text. Press Ctrl+D on an empty line to finish.', 'say'); return ask(); }
    if (/^\s*read\b[^;|&<]*$/.test(cmd)) { const w = / -p\s*(?:"([^"]*)"|'([^']*)'|(\S+))/.exec(cmd); stdin = { cmd, one: true, lines: [], label: w ? w[1] || w[2] || w[3] : '' }; return ask(); }
    exec(cmd, cmd);
  };
  function exec(cmd, shown) {
    const before = LEARN.flat(T.sh.fs), r = T.sh.run(cmd);
    if (r.clear) log.innerHTML = '';
    else { if (r.out) put(paint(shown, r.out.replace(/\n$/, ''))); if (r.err) { put(esc(r.err.replace(/\n$/, '')), 'e'); const h = G.hint(r.err, shown, Object.keys(T.sh.C)); if (h) put(`<b>${esc(h.title)}</b> ${esc(h.tip)}`, 'say'); } }
    drawFiles(LEARN.fsDiff(before, LEARN.flat(T.sh.fs)), before); ask();
    markActive(); if (o.onRun) o.onRun(shown, r, T);
  }
  const heredoc = ls => `<<'EOT_'\n${ls.join('\n')}${ls.length ? '\n' : ''}EOT_`;
  function enter(line) {
    if (find !== null) { find = null; }
    if (stdin) {
      const s = stdin; put(esc(s.label || '') + (esc(line) || '&nbsp;'), 'c'); s.lines.push(line); if (!s.one) return ask();
      stdin = null; return exec(s.cmd.replace(/ -p\s*("[^"]*"|'[^']*'|\S+)/, '') + ` <<< '${line.replace(/'/g, "'\\''")}'`, s.cmd);
    }
    buf.push(line); const all = buf.join('\n');
    if (all.trim() && unfinished(all)) { put(prompt0(buf.length) + esc(line), 'c wait'); return ask(); }
    $$('.wait', log).forEach(x => x.remove()); buf = []; T.run(all);
  }
  // presses Enter for a line that is typed but not sent yet
  T.send = () => { const v = box.value; if (!v.trim() || stdin || find !== null) return false; box.value = ''; enter(v); return true; };
  const prompt0 = n => { const p = T.sh.prompt(); return n === 1 ? `<b>${esc(p.user)}</b>:<em>${esc(p.dir)}</em>$ ` : '<i>&gt; </i>'; };
  const stop = () => { put(ps.innerHTML + esc(box.value) + '^C', 'c'); box.value = ''; $$('.wait', log).forEach(x => x.classList.remove('wait')); buf = []; stdin = null; find = null; hi = cmdLog.length; ask(); };
  const past = d => { if (hi === cmdLog.length) draft = box.value; const to = hi + d; if (to < 0 || to > cmdLog.length) return; hi = to; T.type(hi === cmdLog.length ? draft : cmdLog[hi]); };
  function complete() {
    const v = box.value, at = box.selectionStart, left = v.slice(0, at), word = /[^\s|;&<>()]*$/.exec(left)[0], first = !/\S/.test(left.slice(0, left.length - word.length).split(/[|;&(]/).pop());
    let c;
    if (first && !word.includes('/')) c = [...new Set([...Object.keys(T.sh.C), ...Object.keys(T.sh.aliases), ...Object.keys(T.sh.funcs)])].filter(x => x.startsWith(word) && /^[a-z]/i.test(x)).map(x => x + ' ');
    else { const i = word.lastIndexOf('/') + 1, dir = word.slice(0, i), d = T.sh.get(dir.replace(/^~(?=\/)/, '/home/student') || '.'), only = /^\s*(cd|rmdir)\s/.test(left); c = d && d.t === 'd' ? Object.keys(d.c).filter(x => x.startsWith(word.slice(i)) && (x[0] !== '.' || word.slice(i)[0] === '.') && (!only || d.c[x].t === 'd')).sort().map(x => dir + x.replace(/ /g, '\\ ') + (d.c[x].t === 'd' ? '/' : ' ')) : []; }
    if (!c.length) return;
    let p = c[0]; if (c.length > 1) for (const x of c) while (!x.startsWith(p)) p = p.slice(0, -1);
    if (p.length > word.length) { box.value = left.slice(0, left.length - word.length) + p + v.slice(at); const e = at - word.length + p.length; box.setSelectionRange(e, e); fit(); }
    else if (lastTab === v) { put(ps.innerHTML + esc(v), 'c'); put(esc(c.map(x => x.trim().replace(/^.*\/(?=.)/, '')).join('  '))); down(); }
    lastTab = box.value;
  }
  const cutTo = (a, b) => { const v = box.value; box.value = v.slice(0, a) + v.slice(b); box.setSelectionRange(a, a); fit(); };
  box.addEventListener('keydown', e => {
    const k = e.key, c = e.ctrlKey && !e.metaKey && !e.altKey, at = box.selectionStart, v = box.value;
    if (e.isComposing) return;
    if (k !== 'Tab') lastTab = '';
    if (find !== null) {
      const hit = q => { const f = [...cmdLog].reverse().find(x => x.includes(q)); if (f) box.value = f; };
      if (k === 'Escape' || (c && k === 'g')) { e.preventDefault(); find = null; box.value = ''; return ask(); }
      if (k === 'Backspace') { e.preventDefault(); find = find.slice(0, -1); hit(find); return ask(); }
      if (k.length === 1 && !c) { e.preventDefault(); find += k; hit(find); return ask(); }
      if (k !== 'Enter') { if (k.length > 1 && k !== 'Shift' && k !== 'Control') { find = null; ask(); } return; }
    }
    if (k === 'Enter' && !e.shiftKey) { e.preventDefault(); box.value = ''; enter(v); }
    else if (k === 'Tab' && !e.shiftKey && v.trim()) { e.preventDefault(); complete(); }
    else if (k === 'ArrowUp' && !v.slice(0, at).includes('\n')) { e.preventDefault(); past(-1); }
    else if (k === 'ArrowDown' && !v.slice(at).includes('\n')) { e.preventDefault(); past(1); }
    else if (c && k === 'l') { e.preventDefault(); log.innerHTML = ''; }
    else if (c && k === 'c' && box.selectionStart === box.selectionEnd && !String(getSelection())) { e.preventDefault(); stop(); }
    else if (c && k === 'd' && !v) { e.preventDefault(); if (stdin) { const s = stdin; stdin = null; exec(s.cmd + ' ' + heredoc(s.lines), s.cmd); } }
    else if (c && k === 'a') { e.preventDefault(); box.setSelectionRange(0, 0); }
    else if (c && k === 'e') { e.preventDefault(); box.setSelectionRange(v.length, v.length); }
    else if (c && k === 'u') { e.preventDefault(); cutTo(0, at); }
    else if (c && k === 'k') { e.preventDefault(); e.stopPropagation(); cutTo(at, v.length); }
    else if (c && k === 'w') { e.preventDefault(); cutTo(at - /\S*\s*$/.exec(v.slice(0, at))[0].length, at); }
    else if (c && k === 'r') { e.preventDefault(); find = ''; ask(); }
  });
  box.addEventListener('input', fit);
  // pasted lines run one after another, as in a real terminal; the last one waits for Enter
  box.addEventListener('paste', e => { const t = (e.clipboardData.getData('text') || '').replace(/\r/g, ''); if (!t.includes('\n')) return; e.preventDefault(); const ls = (box.value.slice(0, box.selectionStart) + t + box.value.slice(box.selectionEnd)).split('\n'); box.value = ''; const last = ls.pop(); ls.forEach(enter); T.type(last); });
  scroll.addEventListener('click', () => { if (!String(getSelection())) T.focus(); });
  const act = { files: b => { files.hidden = !files.hidden; b.setAttribute('aria-pressed', !files.hidden); store.set('files', !files.hidden); drawFiles(); }, clear: () => { log.innerHTML = ''; T.focus(); }, reset: () => { buf = []; stdin = null; T.sh = o.reset ? o.reset() : freshShell(); log.innerHTML = ''; T.say('Files are back to how they started.'); drawFiles(); ask(); T.focus(); if (o.onReset) o.onReset(T); } };
  $$('[data-t]', host).forEach(b => b.onclick = () => act[b.dataset.t](b));
  $$('[data-k]', host).forEach(b => { b.onpointerdown = e => e.preventDefault(); b.onclick = () => { const k = b.dataset.k; T.focus(); if (k === 'Tab') complete(); else if (k === '↑') past(-1); else if (k === '↓') past(1); else if (k === 'Ctrl C') stop(); else { box.setRangeText(k, box.selectionStart, box.selectionEnd, 'end'); fit(); } }; });

  // nano, vim and friends open a plain editor over the terminal
  function editor(path, name) {
    const n = T.sh.get(path); if (n && n.t === 'd') { put(`${esc(path)} is a folder`, 'e'); return ask(); }
    const el = document.createElement('div'), start = n ? n.s : ''; el.className = 'tt-edit';
    el.innerHTML = `<div class="tt-bar"><b>${esc(path.replace('/home/student', '~'))}</b><span class="sp"></span><button type="button" data-e="save">Save</button><button type="button" data-e="quit">Close</button></div><textarea spellcheck="false" autocapitalize="off" aria-label="Editing ${esc(path)}"></textarea><p>${name.startsWith('vi') ? 'Real vim has modes (chapter 2). Here you can type straight away. ' : ''}<span><kbd>Ctrl</kbd> <kbd>S</kbd> save, <kbd>Esc</kbd> close</span></p>`;
    host.appendChild(el); const a = $('textarea', el), tip = $('p span', el); a.value = start; codeKeys(a); let saved = start; a.focus(); a.setSelectionRange(0, 0);
    const write = () => { const before = LEARN.flat(T.sh.fs), bad = LABKIT.writeFile(T.sh, path, a.value && !a.value.endsWith('\n') ? a.value + '\n' : a.value); tip.textContent = bad || 'Saved.'; if (!bad) { saved = a.value; drawFiles(LEARN.fsDiff(before, LEARN.flat(T.sh.fs)), before); } };
    const quit = () => { if (a.value !== saved && !el.dataset.sure) { el.dataset.sure = 1; tip.textContent = 'Not saved yet. Save, or close again to lose the changes.'; return; } el.remove(); ask(); T.focus(); if (o.onRun) o.onRun(name + ' ' + path, { out: '', err: '' }, T); };
    a.addEventListener('input', () => { delete el.dataset.sure; });
    $('[data-e=save]', el).onclick = () => { write(); a.focus(); }; $('[data-e=quit]', el).onclick = quit;
    a.addEventListener('keydown', e => { const c = e.ctrlKey || e.metaKey; if (c && (e.key === 's' || e.key === 'o')) { e.preventDefault(); write(); } else if (e.key === 'Escape' || (c && e.key === 'x' && a.selectionStart === a.selectionEnd)) { e.preventDefault(); quit(); } });
  }
  if (o.hello) put(o.hello, 'say');
  if (store.get('files', false)) { files.hidden = false; $('[data-t=files]', host).setAttribute('aria-pressed', 'true'); }
  drawFiles(); ask();
  return T;
}
let flat0 = null; const pristine = () => flat0 || (flat0 = LEARN.flat(VirtualShell().fs));
// Tab indents and a new line keeps the indent of the line above
function codeKeys(a) {
  a.addEventListener('keydown', e => {
    if (e.key === 'Tab' && !e.shiftKey) { e.preventDefault(); a.setRangeText('  ', a.selectionStart, a.selectionEnd, 'end'); a.dispatchEvent(new Event('input')); }
    else if (e.key === 'Enter' && !e.ctrlKey) { const l = a.value.slice(0, a.selectionStart).split('\n').pop(), ind = /^\s*/.exec(l)[0] + (/(\bthen|\bdo|\{)\s*$/.test(l) ? '  ' : ''); if (ind) { e.preventDefault(); a.setRangeText('\n' + ind, a.selectionStart, a.selectionEnd, 'end'); a.dispatchEvent(new Event('input')); } }
  });
}
