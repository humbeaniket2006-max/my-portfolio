// The six projects shown first in the Work section (featured: 1 to 6 in data/projects.js),
// and the button that opens the zero-gravity gallery with every project below them.
import { projects } from '../data/projects.js';
import { openProject } from './project-modal.js';
import { initProjectGallery } from './project-gallery.js';
import { esc } from './helpers.js';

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

  // The gallery builds its cards, loads its images and starts moving only once it is opened.
  const more = document.getElementById('fpMore');
  const all = document.getElementById('allWork');
  let built = false;
  const label = () => { more.textContent = all.hidden ? `See all ${projects.length} projects` : 'Hide the full gallery'; };
  label();
  more.addEventListener('click', () => {
    all.hidden = !all.hidden;
    more.setAttribute('aria-expanded', String(!all.hidden));
    label();
    if (all.hidden) return;
    if (!built) { built = true; initProjectGallery(); }
    document.getElementById('projects-title').focus();
  });
}
