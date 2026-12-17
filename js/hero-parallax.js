import { lerp, prefersReducedMotion } from './helpers.js';

// Mouse parallax on the hero layers. Runs only with a real pointer, only while
// the hero is on screen, and the loop stops once everything has settled.
export function initHeroParallax() {
  const hero = document.getElementById('hero');
  const video = document.getElementById('hImg');
  pauseOffscreen(hero, video);

  if (!matchMedia('(hover:hover) and (pointer:fine)').matches || prefersReducedMotion()) return;

  // [element, x reach, y reach, ease, prefix]
  const layers = [
    [document.getElementById('hLayer1'), 8, 5, .055, ''],
    [document.getElementById('hLayer2'), 18, 12, .065, ''],
    [document.getElementById('hLayer3'), 10, 7, .06, ''],
    [video, -12, -8, .05, 'scale(1.06) '],
  ].map(([el, rx, ry, ease, prefix]) => ({ el, rx, ry, ease, prefix, x: 0, y: 0 }));

  let targetX = 0, targetY = 0, raf = 0, visible = true;

  function frame() {
    let moving = false;
    layers.forEach(l => {
      const tx = targetX * l.rx, ty = targetY * l.ry;
      l.x = lerp(l.x, tx, l.ease);
      l.y = lerp(l.y, ty, l.ease);
      if (Math.abs(l.x - tx) + Math.abs(l.y - ty) > .05) moving = true; else { l.x = tx; l.y = ty; }
      l.el.style.transform = `${l.prefix}translate(${l.x.toFixed(2)}px,${l.y.toFixed(2)}px)`;
    });
    raf = moving && visible ? requestAnimationFrame(frame) : 0;
  }
  const kick = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };

  hero.addEventListener('pointermove', e => {
    targetX = (e.clientX / innerWidth - 0.5) * 2;
    targetY = (e.clientY / innerHeight - 0.5) * 2;
    kick();
  }, { passive: true });
  hero.addEventListener('pointerleave', () => { targetX = 0; targetY = 0; kick(); });

  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; kick(); }).observe(hero);
}

// The background video only decodes while someone can see it.
function pauseOffscreen(hero, video) {
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) { const p = video.play(); if (p && p.catch) p.catch(() => {}); } else video.pause();
  }).observe(hero);
}
