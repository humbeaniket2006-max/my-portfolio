// The six projects shown first in the Work section (featured: 1 to 6 in data/projects.js),
// and below them the zero-gravity spiral with the rest.
import { projects } from '../data/projects.js';
import { openProject } from './project-modal.js';
import { initProjectGallery } from './project-gallery.js';
import { esc, whenNear } from './helpers.js';

const thumb = (p, size = '') => p.image.replace('/work/', '/work/thumbs/').replace('-720.webp', `${size}.webp`);

function card(p) {
  return `<li class="fp-card">
    <img src="${thumb(p)}" srcset="${thumb(p, '-480')} 480w, ${thumb(p, '-720')} 720w, ${thumb(p)} 960w" sizes="(max-width:600px) 92vw, (max-width:1100px) 46vw, 30vw" width="960" height="540" alt="" loading="lazy" decoding="async">
    <h3><button type="button" aria-haspopup="dialog">${esc(p.title)}</button></h3>
    <p>${esc(p.outcome)}</p>
  </li>`;
}

export function initFeatured() {
  const six = projects.filter(p => p.featured).sort((a, b) => a.featured - b.featured);
  const grid = document.getElementById('fpGrid');
  grid.innerHTML = six.map(card).join('');
  grid.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => openProject(six[i], six)));

  // The spiral builds its cards and loads its images shortly before it scrolls into view.
  whenNear(document.getElementById('allWork'), initProjectGallery);
}
