/* ================= Look things up: the cheat sheet and the lecture finder ================= */
// Shows the words you searched for inside a text.
const lit = (t, words) => words.length ? t.split(new RegExp('(' + words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'ig')).map((p, i) => i % 2 ? `<mark>${esc(p)}</mark>` : esc(p)).join('') : esc(t);
const wordsIn = q => q.toLowerCase().split(/\s+/).filter(Boolean);
async function copyText(t, b) { let ok = true; try { await navigator.clipboard.writeText(t); } catch (e) { ok = false; } if (!b) return; b.classList.add(ok ? 'copied' : 'nocopy'); b.setAttribute('aria-label', ok ? 'Copied' : 'Could not copy'); setTimeout(() => { b.classList.remove('copied', 'nocopy'); b.setAttribute('aria-label', 'Copy'); }, 1200); }
const copyBtn = t => `<button type="button" class="ib cp" data-copy="${esc(t)}" aria-label="Copy" title="Copy">${ICON('copy')}${ICON('check')}</button>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-copy]'); if (b) { e.preventDefault(); copyText(b.dataset.copy, b); } });

/* ---------- Cheat sheet ---------- */
let cheatAll = null, cheatFor = '';
// every command of the lessons once, with the lesson that explains it
function cheatList() {
  if (cheatAll && cheatFor === course.id) return cheatAll;
  const seen = new Set(); cheatFor = course.id; cheatAll = [];
  ALL.forEach(x => (x.s.cmds || []).forEach(([c, d]) => { if (seen.has(c)) return; seen.add(c); cheatAll.push({ c, d, x, low: `${c} ${d}`.toLowerCase(), all: `${c} ${d} ${x.s.h} ${x.c.title}`.toLowerCase() }); }));
  return cheatAll;
}
// Best matches first: the name of the command, then its text, then the lesson it belongs to.
function cheatFind(q) {
  const w = wordsIn(q); if (!w.length) return [];
  const rank = k => w.reduce((n, t) => n + (k.c.toLowerCase().split(/[\s|]+/)[0] === t ? 20 : k.c.toLowerCase().startsWith(t) ? 9 : k.c.toLowerCase().includes(t) ? 4 : k.low.includes(t) ? 2 : 0), 0);
  let hit = cheatList().filter(k => w.every(t => k.all.includes(t)));
  if (!hit.length) hit = cheatList().filter(k => w.some(t => t.length > 2 && k.low.includes(t)));
  return hit.map((k, i) => ({ k, n: rank(k), i })).sort((a, b) => b.n - a.n || a.i - b.i).map(o => o.k);
}
const cheatRow = (k, w, where) => `<li><code>${lit(k.c, w)}</code><span>${lit(k.d, w)}${where ? ` <a href="#/${k.x.go}">${esc(k.x.s.h)}</a>` : ''}</span>${copyBtn(k.c)}</li>`;
const cheatBox = hint => `<form class="bfind cheatq noprint" role="search">${ICON('search')}<input type="search" aria-label="Search the cheat sheet" placeholder="Try: ${hint}" autocomplete="off" spellcheck="false"></form>`;
const COMMON = ['grep', 'chmod', 'find', 'sort', 'awk', 'sed', 'tar', 'crontab'];
function homeCheat(m) {
  const box = $('#homeCheat', m), input = $('.cheatq input', m), first = COMMON.map(c => cheatList().find(k => k.c.split(' ')[0] === c)).filter(Boolean).slice(0, 6);
  const draw = () => { const q = input.value.trim(), w = wordsIn(q), hit = q ? cheatFind(q) : first, list = hit.slice(0, 8); box.innerHTML = hit.length ? `<ul class="ch">${list.map(k => cheatRow(k, w, true)).join('')}</ul><a class="plain" href="#/cheat${q ? '/' + encodeURIComponent(q) : ''}">${q && hit.length > list.length ? `See all ${hit.length} matches` : `Open the whole cheat sheet, ${cheatList().length} commands`}</a>` : `<p class="sub none">Nothing matches “${esc(q)}”. Try one word, such as copy or size.</p>`; };
  input.oninput = draw; $('.cheatq', m).onsubmit = e => { e.preventDefault(); const q = input.value.trim(); if (q) go('cheat/' + encodeURIComponent(q)); }; draw();
}
function vCheat(m, r) {
  const list = cheatList(), chs = CH.filter(c => list.some(k => k.x.c === c)); let q = ''; try { q = decodeURIComponent(r.a || ''); } catch (e) {} let only = q ? '' : chs[0].id;
  m.innerHTML = cover('Cheat sheet', `${list.length} commands from the lessons. Search by name, or by what you want to do.`, '', `${cheatBox('delete folder')}<div class="picktop noprint" role="group" aria-label="Topic"><button type="button" class="chip2 on" data-only="">All</button>${chs.map(c => `<button type="button" class="chip2" data-only="${c.id}">${esc(c.title)}</button>`).join('')}</div>`) + `<div class="wrap page"><div class="cheatbar noprint"><p id="cheatN" aria-live="polite"></p><button type="button" class="btn ghost" id="prn">Print or save as PDF</button></div><div id="cheat"></div></div>`;
  const input = $('.cheatq input', m); input.value = q;
  let had = !!q; const draw = () => {
    q = input.value.trim(); if (q && !had) only = ''; had = !!q; const w = wordsIn(q), base = (q ? cheatFind(q) : list).filter(k => !only || k.x.c.id === only);
    $$('[data-only]', m).forEach(b => { b.classList.toggle('on', b.dataset.only === only); b.setAttribute('aria-pressed', b.dataset.only === only); });
    $('#cheatN', m).textContent = q ? base.length ? `${base.length} ${base.length === 1 ? 'match' : 'matches'}, best first` : `Nothing matches “${q}”${only ? ' in this topic' : ''}. Try one word, such as copy or size.` : `${base.length} commands`;
    if (q) $('#cheat', m).innerHTML = `<ul class="ch wide">${base.map(k => cheatRow(k, w, true)).join('')}</ul>`;
    else $('#cheat', m).innerHTML = chs.filter(c => !only || c.id === only).map(c => { const own = base.filter(k => k.x.c === c), les = [...new Set(own.map(k => k.x))]; return `<section class="chs"><h2>${esc(c.title)}</h2><div class="cols">${les.map(x => `<div class="grp"><h3><a href="#/${x.go}">${esc(x.s.h)}</a></h3><ul class="ch">${own.filter(k => k.x === x).map(k => cheatRow(k, [])).join('')}</ul></div>`).join('')}</div></section>`; }).join('');
    history.replaceState(null, '', '#/cheat' + (q ? '/' + encodeURIComponent(q) : ''));
  };
  input.oninput = draw; $('.cheatq', m).onsubmit = e => e.preventDefault();
  $$('[data-only]', m).forEach(b => b.onclick = () => { only = b.dataset.only; draw(); }); $('#prn', m).onclick = () => window.print(); draw(); if (innerWidth >= 900) input.focus({ preventScroll: true });
}

/* ---------- Lecture finder: which video explains a topic, and at what minute ---------- */
const lecToCh = t => { t = t.toLowerCase(); if (/launching|command line env|simple commands/.test(t)) return 'essentials'; if (/editor/.test(t)) return 'editors'; if (/network/.test(t)) return 'network'; if (/process/.test(t)) return 'process'; if (/combining|redirection/.test(t)) return 'streams'; if (/software/.test(t)) return 'software'; if (/pattern/.test(t)) return 'pattern'; if (/variable|hell/.test(t)) return 'vars'; if (/utilities|automating/.test(t)) return 'utils'; if (/shell script|bash script/.test(t)) return 'scripting'; if (/sed/.test(t)) return 'sed'; if (/awk/.test(t)) return 'awk'; return 'extras'; };
const seconds = t => t.split(':').reduce((n, x) => n * 60 + +x, 0);
function vMap(m) {
  const lecs = LECT.flatMap(w => w.lectures.map((l, i) => { const c = CHAPTERS.find(x => x.id === lecToCh(l.title)); return { ...l, w: w.week, no: i + 1, key: `w${w.week}-${i}`, c, x: ALL.find(x => x.c === c), long: Math.max(60, ...l.items.map(it => seconds(it.t))) }; }));
  const code = t => /^[a-z$.\\!\[%\/~-][\w .\-'"$|<>=&@{}()\[\]*+?\\/,:;~^]*$/i.test(t) && t.length < 60 && !/ (to|using|of|for|in|the) /.test(t), name = (t, w) => code(t) ? `<code>${lit(t, w)}</code>` : lit(t, w);
  const read = l => l.x ? `<a href="#/${l.x.go}">Lessons on ${esc(l.c.title)}</a>` : '', seen = l => `<label class="seen"><input type="checkbox" data-k="${l.key}" ${prog.lect[l.key] ? 'checked' : ''}>Watched</label>`;
  m.innerHTML = cover('Lecture finder', 'Forgot where something was explained? Search a topic. You get the lecture video and the minute to skip to.', '', `<form class="bfind" role="search">${ICON('search')}<input id="mapQ" type="search" aria-label="Search the lectures" placeholder="Try: chmod, regex, arrays" autocomplete="off" spellcheck="false"></form>`) + `<div class="wrap page"><div id="found"></div></div>`;
  const box = $('#found', m), draw = () => {
    const q = $('#mapQ', m).value.trim(), w = wordsIn(q);
    if (!q) {
      box.innerHTML = LECT.map(k => { const own = lecs.filter(l => l.w === k.week), n = own.filter(l => prog.lect[l.key]).length; return `<section class="lw"><header><h2>Week ${k.week}</h2><p>${n ? `${n} of ${own.length} watched` : many(own.length, 'lecture')}</p></header><div>${own.map(l => `<details class="lc"><summary><b>${esc(l.title)}</b><small>${many(l.items.length, 'topic')}</small>${ICON('down')}</summary><ol class="times">${l.items.map(it => `<li><time>${esc(it.t)}</time><span>${name(it.x, [])}</span></li>`).join('')}</ol><p class="lc-f">${seen(l)}${read(l)}</p></details>`).join('')}</div></section>`; }).join(''); return;
    }
    const hit = lecs.map(l => ({ l, items: l.items.filter(it => w.every(t => (it.x + ' ' + l.title).toLowerCase().includes(t))) })).filter(h => h.items.length), n = hit.reduce((s, h) => s + h.items.length, 0);
    box.innerHTML = n ? `<p class="sub">${many(n, 'place')} in ${many(hit.length, 'lecture')}</p>${hit.map(({ l, items }) => `<article class="lhit"><header><h2>${lit(l.title, w)}</h2><p>Week ${l.w}, lecture ${l.no}. ${read(l)}</p></header><div class="reel" aria-hidden="true">${items.map(it => `<i style="left:${Math.min(99, seconds(it.t) / l.long * 98 + .5)}%"></i>`).join('')}</div><ol class="times">${items.map(it => `<li><time>${esc(it.t)}</time><span>${name(it.x, w)}</span></li>`).join('')}</ol></article>`).join('')}` : `<p class="sub">No lecture lists “${esc(q)}”. Try the name of a command.</p>`;
  };
  $('#mapQ', m).oninput = draw; $('.bfind', m).onsubmit = e => e.preventDefault();
  box.onchange = e => { const k = e.target.dataset.k; if (k) { prog.lect[k] = e.target.checked; save(); } }; draw();
}
