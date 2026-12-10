import { prefersReducedMotion } from './helpers.js';

export function initAboutStats() {
  const grid = document.getElementById('abtGrid');
  if (!grid || prefersReducedMotion()) return;

  const numbers = grid.querySelectorAll('.abt-n');
  grid.classList.add('abt-ready');
  numbers.forEach(n => { n.textContent = '0'; });

  function countUp() {
    const start = performance.now() + 250;
    const duration = 1200;
    function tick(now) {
      const t = Math.min(Math.max((now - start) / duration, 0), 1);
      const eased = 1 - Math.pow(1 - t, 3);
      numbers.forEach(n => { n.textContent = Math.round(+n.dataset.to * eased); });
      if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  const observer = new IntersectionObserver(entries => {
    if (!entries.some(e => e.isIntersecting)) return;
    observer.disconnect();
    grid.classList.add('abt-go');
    countUp();
    setTimeout(() => grid.classList.add('abt-done'), 1400);
  }, { threshold: .3 });
  observer.observe(grid);
}
