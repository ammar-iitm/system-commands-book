/* The question bank. The questions are plain text files in src/bank, one for each paper, and notes.txt holds the weeks,
   the topics and the short notes. This file reads them, draws their simple markup and marks answers.
   How to write a question is explained in README.md. */
(function () {
  const LETTERS = 'ABCDEFGH', esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- Reading the files ---------- */
  function question(block) {
    const lines = block.split('\n'), key = lines.shift().slice(1).trim(), q = { key, title: '', topic: '', marks: 0, answer: [], several: false, commands: [], like: [], with: '', body: [], options: [], why: [], notes: [] };
    while (lines.length && lines[0].trim()) { const [, k, v] = lines.shift().match(/^(\w+):\s*(.*)$/) || []; if (k === 'answer') q.raw = v; else if (k === 'pick') q.several = true; else if (k === 'marks') q.marks = +v; else if (k === 'commands' || k === 'like') q[k] = v.split(' ').filter(Boolean); else if (k) q[k] = v; }
    let at = q.body, fence = false;
    for (const l of lines) {
      if (at === q.body && l.startsWith('```')) fence = !fence;
      const o = !fence && !q.why.length && l.match(/^([A-H])(:|\)) (.*)$/);
      if (o && o[1] === LETTERS[q.options.length]) { at = [o[3]]; q.options.push({ code: o[2] === ':', lines: at }); }
      else if (!fence && l.startsWith('> ')) { at = q.why; at.push(l.slice(2)); }
      else if (q.why.length && l.startsWith('! ')) { at = null; q.notes.push(l.slice(2)); }
      else if (at) at.push(l);
    }
    const join = a => a.join('\n').replace(/^\n+|\s+$/g, '');
    q.body = join(q.body); q.why = join(q.why); q.options.forEach(o => { o.text = o.lines.join('\n').replace(/\s+$/, ''); delete o.lines; });
    q.answer = q.options.length ? (q.raw || '').split(' ').filter(Boolean) : (q.raw || '').split(' or '); delete q.raw;
    if (q.answer.length > 1 && q.options.length) q.several = true;
    return q;
  }
  function read(src) {
    const weeks = [], topics = {}, papers = [], shared = {}, all = [], byKey = {};
    let w = null, t = null;
    src.notes.split('\n').forEach(l => {
      let m; if ((m = l.match(/^# (\S+) (.*)$/))) weeks.push(w = { n: m[1], t: m[2], topics: [], qs: [] });
      else if ((m = l.match(/^## (\S+) (.*)$/))) { t = topics[m[1]] = { id: m[1], t: m[2], w, notes: '', lessons: [], qs: [] }; w.topics.push(t); }
      else if ((m = l.match(/^lessons: (.*)$/)) && !t.notes) t.lessons = m[1].split(' ');
      else if (t) t.notes += l + '\n';
    });
    Object.keys(src.papers).sort().reverse().forEach(id => {
      const text = src.papers[id], p = { id, t: (text.match(/^# (.*)$/m) || [])[1] || id, qs: [], marks: 0 }; papers.push(p);
      text.split(/^(?=@)/m).slice(1).forEach(b => {
        if (b.startsWith('@@')) { const i = b.indexOf('\n'); shared[b.slice(2, i).trim()] = b.slice(i).trim(); return; }
        const q = question(b), tp = topics[q.topic]; q.paper = p; q.no = p.qs.length + 1; q.half = q.key.split('-')[0];
        if (tp) { q.topic = tp; q.week = tp.w; tp.qs.push(q); tp.w.qs.push(q); }
        p.qs.push(q); p.marks += q.marks; all.push(q); byKey[q.key] = q;
      });
    });
    all.forEach(q => { q.like = q.like.map(k => byKey[k]).filter(Boolean); if (q.with) q.shared = shared[q.with]; });
    return { weeks, topics, papers, all, byKey };
  }

  /* ---------- Markup: ``` code, `code`, **bold**, lists, tables and headings ---------- */
  const inline = s => s.split(/(`[^`]+`)/).map((p, i) => i % 2 ? `<code>${esc(p.slice(1, -1))}</code>` : esc(p).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')).join('').replace(/^\*([^*<]+)\*$/, '<em>$1</em>');
  const runBox = text => `<div class="ran">${text.split('\n').map(l => l.startsWith('$ ') ? `<b>${esc(l.slice(2))}</b>` : l.startsWith('> ') ? `<b class="more">${esc(l.slice(2))}</b>` : `<samp>${esc(l) || ' '}</samp>`).join('')}</div>`;
  function draw(text) {
    const L = text.split('\n'), out = []; let i = 0, para = [];
    const flush = () => { if (para.length) out.push(`<p>${inline(para.join(' '))}</p>`); para = []; };
    const cells = l => l.trim().slice(1, -1).split(/(?<!\\)\|/).map(c => c.trim().replace(/\\\|/g, '|'));
    const list = (re, tag) => { flush(); const items = []; while (i < L.length && re.test(L[i])) items.push(L[i++].replace(re, '')); out.push(`<${tag}>${items.map(x => `<li>${inline(x)}</li>`).join('')}</${tag}>`); };
    while (i < L.length) {
      const l = L[i];
      if (l.startsWith('```')) { flush(); const code = []; i++; while (i < L.length && !L[i].startsWith('```')) code.push(L[i++]); i++; out.push(l === '```run' ? runBox(code.join('\n')) : `<pre>${esc(code.join('\n'))}</pre>`); }
      else if (/^\|.*\|\s*$/.test(l)) { flush(); let rows = []; while (i < L.length && /^\|.*\|\s*$/.test(L[i])) rows.push(L[i++]); const head = rows[1] && /^\|[\s:|-]+\|$/.test(rows[1]); if (head) rows.splice(1, 1); out.push(`<div class="tb"><table>${rows.map((r, k) => `<tr>${cells(r).map(c => head && !k ? `<th>${inline(c)}</th>` : `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</table></div>`); }
      else if (/^- /.test(l)) list(/^- /, 'ul');
      else if (/^\d+\. /.test(l)) list(/^\d+\. /, 'ol');
      else if (/^### /.test(l)) { flush(); out.push(`<h3>${inline(l.slice(4))}</h3>`); i++; }
      else if (/^! /.test(l)) { flush(); const w = []; while (i < L.length && /^! /.test(L[i])) w.push(L[i++].slice(2)); out.push(`<ul class="care">${w.map(x => `<li>${inline(x)}</li>`).join('')}</ul>`); }
      else if (!l.trim()) { flush(); i++; } else { para.push(l); i++; }
    }
    flush(); return out.join('');
  }

  /* ---------- Marking ---------- */
  const has = a => Array.isArray(a) ? a.length > 0 : !!String(a == null ? '' : a).trim();
  const tidy = s => String(s).trim().replace(/\s+/g, ' ').toLowerCase();
  // 'ok', 'part' (only right options, but not all of them) or 'no'
  function mark(q, a) {
    if (!q.options.length) return q.answer.some(x => tidy(x) === tidy(a) || (tidy(a) !== '' && !isNaN(x) && !isNaN(tidy(a)) && +x === +tidy(a))) ? 'ok' : 'no';
    const wrong = a.filter(x => !q.answer.includes(x)).length; return wrong || !a.length ? 'no' : a.length === q.answer.length ? 'ok' : 'part';
  }
  const earned = (q, a) => { if (!has(a)) return 0; const r = mark(q, a); return r === 'ok' ? q.marks : r === 'part' ? q.marks * a.length / q.answer.length : 0; };
  const words = q => q.words || (q.words = [q.title, q.body, q.shared || '', q.options.map(o => o.text).join(' '), q.commands.join(' '), q.topic.t, q.paper.t].join(' ').toLowerCase());
  const find = (list, text) => { const w = text.toLowerCase().split(/\s+/).filter(Boolean); return list.filter(q => w.every(x => words(q).includes(x))); };

  const kit = { words, read, draw, inline, mark, earned, has, find, LETTERS };
  if (typeof module !== 'undefined' && module.exports) module.exports = kit; else window.BANKKIT = kit;
})();
