const cmdDesc = (() => { const m = {}; CHAPTERS.forEach(c => c.sections.forEach(s => (s.cmds || []).forEach(k => { const w = k[0].split(/\s+/)[0]; if (!m[w] || k[0] === w) m[w] = k[1]; }))); return m; })();
const lowerFirst = s => s ? s.charAt(0).toLowerCase() + s.slice(1) : s;
const extraDesc = (() => { const m = {}; for (const k in cmdDesc) m[k] = lowerFirst(cmdDesc[k]); return m; })();

/* ---------- Start here ---------- */
let pickAns = store.get('pick', []);
function vStart(m, r) {
  const sel = G.INSTALL.some(x => x.id === r.a) ? r.a : (store.get('inst', null) || G.INSTALL[0].id);
  m.innerHTML = `<div class="page wide start"><h1>Install Linux</h1>
    <p class="lede">You do not need to give up Windows or buy anything. Pick a safe way to try Linux and choose a distribution in two minutes. The labs here need no installation at all.</p>
    <div class="why">
      <div><b>${ICON('cpu')} It runs the internet</b><span>Most servers, phones (Android) and cloud machines run Linux.</span></div>
      <div><b>${ICON('flask')} Data and AI live here</b><span>Training jobs, GPUs, containers and remote machines are all driven from a Linux shell.</span></div>
      <div><b>${ICON('target')} Your courses need it</b><span>System Commands (SE2001) and Linux and Programming (CS1102) are hands-on Linux.</span></div></div>
    <h2 class="sh">1. Pick a way to try it</h2>
    <div class="chips" id="instTabs" role="tablist">${G.INSTALL.map(x => `<button class="chip2 ${x.id === sel ? 'on' : ''}" data-id="${x.id}" role="tab">${esc(x.title)}</button>`).join('')}</div>
    <div id="instBody" class="instbody"></div>
    <h2 class="sh">2. Which distribution suits you?</h2>
    <p class="lede sm">Five quick questions. A distribution is a flavour of Linux: same kernel and commands, different desktop and defaults.</p>
    <div id="picker"></div>
    <h2 class="sh">3. Take your first steps</h2>
    <ul class="cards">${card('labs/first', ICON('terminal'), 'Your first commands', 'Nine short commands, checked as you type them')}${card('ch/essentials', ICON('book'), 'Chapter 1: Essentials', 'What Linux and the shell are')}${card('labs', ICON('target'), 'All labs', 'Small tasks with instant checking')}</ul></div>`;
  const drawInst = id => {
    const x = G.INSTALL.find(y => y.id === id), done = x.steps.filter((_, i) => prog.inst[id + ':' + i]).length;
    $('#instBody').innerHTML = `<div class="inst"><div class="row"><span class="badge ok">${esc(x.tag)}</span><span class="badge">${ICON('play')} ${esc(x.time)}</span><span class="badge">Risk: ${esc(x.risk)}</span></div>
      <p class="forwho">${esc(x.for)}</p>
      <ol class="steps">${x.steps.map((s, i) => `<li><label><input type="checkbox" data-s="${i}" ${prog.inst[id + ':' + i] ? 'checked' : ''}><span>${esc(s)}</span></label></li>`).join('')}</ol>
      <div class="instfoot"><span class="tiny">${done} of ${x.steps.length} steps done</span></div>
      <div class="tipbox"><b>Tip</b> ${esc(x.tip)}</div></div>`;
    $$('#instBody input').forEach(c => c.onchange = () => { prog.inst[id + ':' + c.dataset.s] = c.checked; save(); drawInst(id); });
  };
  const pickTab = id => { store.set('inst', id); $$('#instTabs .chip2').forEach(b => b.classList.toggle('on', b.dataset.id === id)); drawInst(id); };
  $$('#instTabs .chip2').forEach(b => b.onclick = () => pickTab(b.dataset.id)); drawInst(sel);
  const drawPicker = () => {
    const all = G.PICKER.every((_, i) => pickAns[i] !== undefined && pickAns[i] !== null);
    let html = G.PICKER.map((q, i) => `<div class="pq"><b>${i + 1}. ${esc(q.q)}</b><div class="pqo">${q.o.map((o, j) => `<button class="pk ${pickAns[i] === j ? 'on' : ''}" data-q="${i}" data-j="${j}">${esc(o.t)}</button>`).join('')}</div></div>`).join('');
    if (all) {
      const p = G.pickDistro(pickAns), st = G.INSTALL.find(x => x.id === p.start);
      html += `<div class="pres"><h3>${esc(p.top.name)}</h3><p>${esc(p.top.blurb)}</p><p class="tiny"><b>Best for:</b> ${esc(p.top.best)}</p>
        <p class="tiny"><b>Also consider:</b> ${p.next.map(n => esc(n.name)).join(', ')}</p>
        <p class="tiny"><b>Your first step:</b> <a href="#/start/${p.start}">${esc(st.title)}</a>. Try it before changing anything on your computer.</p>
        <button class="btn ghost" id="pkReset">Retake</button></div>`;
    }
    $('#picker').innerHTML = html;
    $$('#picker .pk').forEach(b => b.onclick = () => { pickAns[+b.dataset.q] = +b.dataset.j; store.set('pick', pickAns); drawPicker(); });
    const rs = $('#pkReset'); if (rs) rs.onclick = () => { pickAns = []; store.set('pick', pickAns); drawPicker(); };
  };
  drawPicker();
}

/* ---------- Command explainer + friendly errors ---------- */
function explainHTML(cmd) {
  const e = G.explain(cmd, extraDesc);
  return `<div class="xp"><p class="xsum">${esc(e.summary)}</p>${e.parts.map(p => `<div class="xrow"><code class="k-${p.kind}">${esc(p.text)}</code><span>${esc(p.desc)}</span></div>`).join('')}</div>`;
}
function explainText(cmd) {
  const e = G.explain(cmd, extraDesc);
  return e.parts.map(p => `<span class="p">${esc(p.text)}</span>  ${esc(p.desc)}`).join('\n') + '\n' + esc(e.summary);
}
/* ---------- Share card (PNG) ---------- */
const MONO = '"SF Mono",Menlo,Consolas,"DejaVu Sans Mono",monospace', SANS = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
function drawCard(info) {
  const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 630; const c = cv.getContext('2d');
  const t = G.cardText(info), p = info.score / info.total;
  const g = c.createLinearGradient(0, 0, 1200, 630); g.addColorStop(0, '#2c001e'); g.addColorStop(1, '#5e2750'); c.fillStyle = g; c.fillRect(0, 0, 1200, 630);
  c.fillStyle = 'rgba(233,84,32,.08)'; for (let i = 0; i < 12; i++) c.fillRect(0, 52 * i + 20, 1200, 1);
  rr(c, 60, 60, 1080, 510, 22); c.fillStyle = '#300a24'; c.fill(); c.strokeStyle = '#54294a'; c.lineWidth = 2; c.stroke();
  ['#ff5f57', '#febc2e', '#28c840'].forEach((k, i) => { c.beginPath(); c.arc(100 + i * 28, 98, 8, 0, 7); c.fillStyle = k; c.fill(); });
  c.fillStyle = '#bda4b4'; c.font = '22px ' + MONO; c.fillText('student@linuxlab: ~', 200, 106);
  c.fillStyle = '#8ae234'; c.font = 'bold 30px ' + MONO; c.fillText(info.cmd || '$ quiz --result', 100, 180);
  c.fillStyle = '#f4ecf1'; c.font = 'bold 40px ' + SANS; wrapText(c, t.title, 100, 245, 1000, 48, 2);
  c.fillStyle = '#8ae234'; c.font = 'bold 150px ' + MONO; c.fillText(t.big, 100, 440);
  const bx = Math.max(540, 100 + c.measureText(t.big).width + 50), bw = 1100 - bx;
  c.fillStyle = '#f4ecf1'; c.font = 'bold 40px ' + SANS; wrapText(c, t.pct + ', ' + t.grade, bx, 372, bw, 46, 2);
  rr(c, bx, 462, bw, 20, 10); c.fillStyle = '#4a1f3d'; c.fill(); rr(c, bx, 462, Math.max(20, bw * p), 20, 10); c.fillStyle = '#8ae234'; c.fill();
  c.fillStyle = '#bda4b4'; c.font = '24px ' + SANS; c.fillText('System Commands, by Ammar Hashmi, IIT Madras BS', 100, 530); c.textAlign = 'right'; c.fillText(t.date, 1100, 530); c.textAlign = 'left';
  return cv;
}
function wrapText(c, text, x, y, maxW, lh, maxLines) {
  const words = String(text).split(' '); let line = '', n = 0;
  for (let i = 0; i < words.length; i++) {
    const test = line ? line + ' ' + words[i] : words[i];
    if (c.measureText(test).width > maxW && line) { if (++n >= maxLines) { c.fillText(line + '…', x, y); return; } c.fillText(line, x, y); line = words[i]; y += lh; } else line = test;
  }
  c.fillText(line, x, y);
}
const todayISO = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
function download(cv, name) { cv.toBlob(b => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/png'); }
function shareModal(info) {
  info = { date: todayISO(), ...info };
  const old = $('#shareModal'); if (old) old.remove();
  const cv = drawCard(info), text = info.caption || G.shareText(info);
  const el = document.createElement('div'); el.id = 'shareModal'; el.className = 'modal'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Share your result');
  el.innerHTML = `<div class="mbox"><div class="mhead"><b>Share your result</b><button class="iconbtn" id="shX" aria-label="Close">×</button></div><div class="mcv"></div>
    <div class="row"><button class="btn" id="shDl">Download image</button><button class="btn ghost" id="shCp">Copy caption</button><button class="btn ghost" id="shSh" hidden>Share…</button></div><p class="tiny" id="shMsg" aria-live="polite">Post the image with the caption on X, LinkedIn or Instagram.</p></div>`;
  document.body.appendChild(el); $('.mcv', el).appendChild(cv);
  const close = () => { el.remove(); document.removeEventListener('keydown', esc2); }, esc2 = e => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', esc2); el.onclick = e => { if (e.target === el) close(); }; $('#shX').onclick = close;
  $('#shDl').onclick = () => download(cv, 'system-commands-result.png');
  $('#shCp').onclick = () => { const done = ok => { $('#shMsg').textContent = ok ? 'Caption copied.' : 'Select and copy: ' + text; }; try { navigator.clipboard.writeText(text).then(() => done(true), () => done(false)); } catch (e) { done(false); } };
  if (navigator.share) { const b = $('#shSh'); b.hidden = false; b.onclick = () => { cv.toBlob(bl => { const f = new File([bl], 'result.png', { type: 'image/png' }); const data = navigator.canShare && navigator.canShare({ files: [f] }) ? { files: [f], text } : { text }; navigator.share(data).catch(() => {}); }); }; }
  $('#shDl').focus();
}
