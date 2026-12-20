// The hero plays a short silent loop. This button swaps in the full intro, starts it
// with sound, and mutes it again when the visitor scrolls away from the hero.
import { HERO_FULL, HERO_SRC } from './media.js';

export function initHeroSound() {
  const video = document.getElementById('hImg');
  const btn = document.getElementById('hSound');
  if (!video || !btn) return;
  const label = btn.querySelector('.h-sound-lbl');

  function setState(on) {
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    label.textContent = on ? 'Mute intro' : 'Hear my 60s intro';
  }

  btn.addEventListener('click', () => {
    if (video.muted) {
      if (!video.src.endsWith(HERO_FULL)) video.src = HERO_FULL;
      video.muted = false;
      video.currentTime = 0;
      const p = video.play();
      if (p && p.catch) p.catch(() => {
        video.muted = true;
        setState(false);
        if (video.error) { video.src = HERO_SRC; video.play().catch(() => {}); } // full intro did not load: back to the loop
      });
      setState(true);
    } else {
      video.muted = true;
      setState(false);
    }
  });

  const hero = document.getElementById('hero');
  new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting && !video.muted) { video.muted = true; setState(false); }
  }, { threshold: .15 }).observe(hero);

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && !video.muted) { video.muted = true; setState(false); }
  });
}
