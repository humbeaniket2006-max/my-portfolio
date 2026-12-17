export function initMobileNav() {
  const menu = document.getElementById('nav-mobile');
  const toggle = document.getElementById('nav-toggle');

  function setOpen(open) {
    menu.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  }

  toggle.addEventListener('click', () => setOpen(!menu.classList.contains('open')));
  menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setOpen(false)));
}

export function initNavScrollState() {
  const nav = document.getElementById('nav');
  const progress = document.getElementById('scroll-prog');
  let max = 0, raf = 0, scrolled = null;

  // Page height is measured when it changes, not on every scroll event.
  const measure = () => { max = document.body.scrollHeight - innerHeight; queue(); };

  function update() {
    raf = 0;
    const y = scrollY;
    const past = y > innerHeight * 0.75;
    if (past !== scrolled) { scrolled = past; nav.classList.toggle('scrolled', past); }
    progress.style.transform = `scaleX(${max > 0 ? Math.min(1, y / max).toFixed(4) : 0})`;
  }
  function queue() { if (!raf) raf = requestAnimationFrame(update); }

  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', measure, { passive: true });
  new ResizeObserver(measure).observe(document.body);
}
