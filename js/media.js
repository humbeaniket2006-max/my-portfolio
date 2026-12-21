// The boot script in index.html chooses the video size once (900px or narrower takes
// the -m crops), so the film, the hero and the framing CSS always agree, even if the
// phone is rotated mid-film. Its videoUrl() adds the size and the ?v= version.
// The hero plays the first 18.7s of the intro, silent.
const HERO_SRC = window.videoUrl('hero-loop', '.mp4');
const HERO_POSTER = window.videoUrl('hero', '-poster.webp');

// Gives the hero video its source the first time it is needed.
export function loadHero() {
  const hero = document.getElementById('hImg');
  if (hero && !hero.getAttribute('src')) {
    hero.poster = HERO_POSTER;
    hero.preload = 'auto';
    hero.src = HERO_SRC;
  }
  return hero;
}
