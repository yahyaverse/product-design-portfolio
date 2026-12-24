// Moves between pages: the white pill slides to the link you pressed while this page clears
// to white, then the next page opens and fades in. The look is in styles.css, under
// BETWEEN PAGES. Without this file, links simply open.
{
  const root = document.documentElement;
  const memory = { set: () => { try { sessionStorage.setItem('page-fade', '1'); } catch {} }, take: () => { try { const v = sessionStorage.getItem('page-fade'); sessionStorage.removeItem('page-fade'); return v; } catch { return null; } } };
  // This page was opened by the click below, so start from white. It runs before the page is drawn.
  if (memory.take()) root.classList.add('arriving');

  const time = (name) => parseFloat(getComputedStyle(root).getPropertyValue(name)) || 0;
  let timer = 0;

  // Slide the pill under another link. Without a link, it returns to its own.
  function slide(link) {
    const nav = document.querySelector('.site-nav'), here = nav?.querySelector('[aria-current]');
    nav?.querySelector('.next')?.classList.remove('next');
    if (!here) return;
    if (!link || link === here || !nav.contains(link)) { here.style.removeProperty('--pill-left'); here.style.removeProperty('--pill-right'); return; }
    // A pressed link is slightly smaller for a moment, so measure from its middle at full size.
    const a = here.getBoundingClientRect(), b = link.getBoundingClientRect(), size = new DOMMatrixReadOnly(getComputedStyle(link).transform).a || 1;
    const middle = (b.left + b.right) / 2, half = b.width / size / 2;
    here.style.setProperty('--pill-left', `${middle - half - a.left}px`);
    here.style.setProperty('--pill-right', `${a.right - middle - half}px`);
    link.classList.add('next');
  }
  function stay() { clearTimeout(timer); timer = 0; slide(null); root.classList.remove('leaving'); }

  document.addEventListener('click', (event) => {
    const link = event.target.closest?.('a[href]');
    // Leave new tabs, downloads, email, other sites and jumps within the page to the browser.
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if ((link.target && link.target !== '_self') || link.hasAttribute('download') || link.origin !== location.origin) return;
    if (link.pathname === location.pathname && link.search === location.search) {
      if (timer) { event.preventDefault(); stay(); }      // Changed your mind before the page left.
      return;
    }
    event.preventDefault();
    clearTimeout(timer);
    slide(link);
    root.classList.add('leaving');
    timer = setTimeout(() => { memory.set(); location.href = link.href; }, Math.max(time('--duration-leave'), time('--duration-slide')));
  });
  // The Back button can bring this page back exactly as it was left, so undo the leaving.
  addEventListener('pageshow', (event) => { if (event.persisted) { memory.take(); stay(); } });
}
