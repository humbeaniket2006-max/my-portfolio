// CSS animations (marquees, pulses, drifting headlines) pause while their
// section is off screen or the tab is hidden. See .asleep in css/base.css.
export function initSleep() {
  const blocks = document.querySelectorAll('section, .marq');
  const observer = new IntersectionObserver(entries => {
    entries.forEach(e => e.target.classList.toggle('asleep', !e.isIntersecting));
  }, { rootMargin: '80px 0px' });
  blocks.forEach(b => observer.observe(b));
  const tab = () => document.documentElement.classList.toggle('tab-hidden', document.hidden);
  document.addEventListener('visibilitychange', tab);
}
