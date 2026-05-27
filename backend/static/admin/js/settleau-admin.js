// SettleAU admin enhancements

(function () {
  // ── Sidebar scroll persistence ─────────────────────────────────────
  // Unfold's sidebar resets to scrollTop=0 on every navigation. Save the
  // scroll position to sessionStorage on navigation and restore it on load.
  const SCROLL_KEY = 'settleau-admin-sidebar-scroll';

  function getScroller() {
    const sidebar = document.getElementById('nav-sidebar');
    if (!sidebar) return null;
    // SimpleBar wraps the scrollable content; fall back to the sidebar itself.
    return sidebar.querySelector('.simplebar-content-wrapper') || sidebar;
  }

  function saveScroll() {
    const el = getScroller();
    if (el) {
      try { sessionStorage.setItem(SCROLL_KEY, String(el.scrollTop)); } catch (_) {}
    }
  }

  function restoreScroll() {
    const el = getScroller();
    if (!el) return;
    let v;
    try { v = sessionStorage.getItem(SCROLL_KEY); } catch (_) { return; }
    if (v === null) return;
    const top = parseInt(v, 10);
    if (Number.isFinite(top) && top > 0) {
      el.scrollTop = top;
    }
  }

  function initSidebarScroll() {
    // SimpleBar initializes async — retry a few times so we land after it.
    restoreScroll();
    setTimeout(restoreScroll, 50);
    setTimeout(restoreScroll, 200);
    setTimeout(restoreScroll, 500);

    // Save before navigating away via any sidebar link.
    document.addEventListener('click', function (e) {
      const link = e.target && e.target.closest
        ? e.target.closest('#nav-sidebar a')
        : null;
      if (link) saveScroll();
    }, true);

    // Save on scroll inside the sidebar (capture-phase, throttled).
    let timer = null;
    document.addEventListener('scroll', function (e) {
      const t = e.target;
      if (!t || !t.classList) return;
      const isSidebar = t.id === 'nav-sidebar'
        || t.classList.contains('simplebar-content-wrapper')
        || (t.closest && t.closest('#nav-sidebar'));
      if (!isSidebar) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(saveScroll, 80);
    }, true);

    // Final safety net.
    window.addEventListener('beforeunload', saveScroll);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSidebarScroll);
  } else {
    initSidebarScroll();
  }
})();
