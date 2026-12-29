/* ---------- Chapter summaries in other languages ---------- */
let lang = store.get('lang', 'en');
// The first lesson of a chapter can show the chapter summary in the reader's own language.
function chapterSummary(page, c) {
  const opts = [['en', 'English']].concat(Object.keys(window.I18N).map(k => [k, window.I18N[k].name]));
  page.insertAdjacentHTML('beforeend', `<div class="langbar noprint"><label>Chapter summary in <select id="langSel">${opts.map(o => `<option value="${o[0]}" ${o[0] === lang ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select></label><div id="langBox"></div></div>`);
  const draw = () => { const L = lang !== 'en' && window.I18N[lang]; $('#langBox').innerHTML = L ? `<div class="lbox" lang="${L.lang.slice(0, 2)}"><b>${esc(L.label)}</b><p>${esc(L.ch[c.id] || '')}</p><small>${esc(L.note)}</small></div>` : ''; };
  $('#langSel').onchange = e => { lang = e.target.value; store.set('lang', lang); draw(); }; draw();
}

/* ---------- Install as an app ---------- */
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; installButton(); });
window.addEventListener('appinstalled', () => { deferredInstall = null; installButton(); });
function installButton() { const b = $('#installBtn'); b.hidden = !deferredInstall; b.onclick = () => { const p = deferredInstall; deferredInstall = null; installButton(); p.prompt(); }; }
function growthBoot() {
  // offline copy, except while working on the site locally, where it would show the previous build
  if (!/^https?:$/.test(location.protocol) || !('serviceWorker' in navigator)) return;
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) navigator.serviceWorker.getRegistrations().then(rs => rs.forEach(r => r.unregister())).catch(() => {});
  else navigator.serviceWorker.register('sw.js').catch(() => {});
}
