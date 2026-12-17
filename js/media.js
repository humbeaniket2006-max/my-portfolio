// Which video files this screen gets. The boot script in index.html makes the
// choice once (900px or narrower takes the -m crops) so the film, the hero and
// the framing CSS always agree, even if the phone is rotated mid-film.
const root = document.documentElement;
export const small = root.classList.contains('is-m');
const m = small ? '-m' : '';

export const FILM_SRC = `assets/video/intro-film${m}.mp4`;
export const HERO_SRC = `assets/video/hero-ivb${m}.mp4`;
export const HERO_POSTER = `assets/video/hero${m}-poster.webp`;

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
