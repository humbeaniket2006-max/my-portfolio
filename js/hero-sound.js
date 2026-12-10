// Hero video plays muted (browsers block autoplay with sound).
// This button lets a visitor restart the intro with sound, and mutes it again
// when they scroll away from the hero.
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
      video.muted = false;
      video.currentTime = 0;
      const p = video.play();
      if (p && p.catch) p.catch(() => { video.muted = true; setState(false); });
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
