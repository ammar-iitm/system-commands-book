/* ================= Start ================= */
function boot() {
  applyLook(); displayMenu();
  $$('[data-i]').forEach(el => { el.outerHTML = ICON(el.dataset.i); });
  fold(store.get('mini', false));
  $('#foldBtn').onclick = () => fold(document.documentElement.dataset.nav !== 'mini');
  $('#menuBtn').onclick = () => document.body.classList.add('drawer');
  $('#closeBtn').onclick = $('#shade').onclick = closeDrawer;
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeDrawer(); });
  initFocus(); drawCourse(); initSearch(); initGrip(); footer(); render(); growthBoot();
}
document.addEventListener('DOMContentLoaded', boot);
