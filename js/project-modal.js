import { projects } from '../data/projects.js';
import { placeholder } from './project-card.js';
import { esc } from './helpers.js';

const modal = document.getElementById('projModal');
const card = modal.querySelector('.proj-modal-card');
const visual = document.getElementById('projModalVisual');
const group = document.getElementById('projModalGroup');
const count = document.getElementById('projModalCount');
const title = document.getElementById('projModalTitle');
const outcome = document.getElementById('projModalOutcome');
const tags = document.getElementById('projModalTags');
const side = document.getElementById('projModalSide');
const psr = document.getElementById('projModalPsr');
const flow = document.getElementById('projModalFlow');
const flowWrap = document.getElementById('projModalFlowWrap');
const prevBtn = document.getElementById('projModalPrev');
const nextBtn = document.getElementById('projModalNext');
const closeButton = document.getElementById('projModalClose');

let list = projects;
let current = 0;
let lastFocus = null;

const slug = p => (p.image || '').split('/').pop().replace(/-720\.webp$|\.webp$|\.png$|\.jpe?g$/, '');
const posterOf = p => p.thumb || (slug(p) ? `assets/images/work/thumbs/${slug(p)}.webp` : '');

function modalVisual(project) {
  if (project.demoClip) {
    return `<video src="${esc(project.demoClip)}" autoplay muted loop playsinline aria-label="${esc(project.title)} demo clip"></video>`;
  }
  const poster = posterOf(project);
  if (poster) {
    const fallback = project.image ? ` onerror="this.onerror=null;this.removeAttribute('srcset');this.src='${esc(project.image)}'"` : '';
    const set = project.thumb ? '' : ` srcset="${esc(poster.replace('.webp', '-720.webp'))} 720w, ${esc(poster)} 960w" sizes="(max-width:980px) 94vw, 980px"`;
    return `<img src="${esc(poster)}"${set} width="960" height="540" decoding="async" alt="${esc(project.title)} poster"${fallback}>`;
  }
  return placeholder(project, projects.indexOf(project));
}

function summaryOf(project) {
  if (project.outcome) return project.outcome;
  const first = (project.result || project.solution || '').match(/^.*?[.!?](?=\s|$)/);
  return first ? first[0] : '';
}

function render(project) {
  visual.innerHTML = modalVisual(project);
  group.textContent = project.group || 'Project';
  count.textContent = `${String(current + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
  title.textContent = project.title;

  const summary = summaryOf(project);
  outcome.innerHTML = summary ? `<span>${esc(summary)}</span>` : '';
  outcome.hidden = !summary;

  tags.innerHTML = (project.tags || []).map(t => `<span class="pm-tag">${esc(t)}</span>`).join('');

  if (project.link) {
    const label = project.linkLabel || (/github\.com/.test(project.link) ? 'GitHub' : 'Open project');
    side.innerHTML = `<a class="pm-cta" href="${esc(project.link)}" target="_blank" rel="noopener">${esc(label)} <span aria-hidden="true">&#8599;</span></a>`;
  } else {
    side.innerHTML = `<p class="pm-private">No public link for this one. Happy to walk through it on a call.</p>`;
  }

  psr.innerHTML = [['Problem', project.problem], ['Solution', project.solution], ['Result', project.result]]
    .filter(([, text]) => text)
    .map(([label, text], i) => `<article><h4><b>0${i + 1}</b>${label}</h4><p>${esc(text)}</p></article>`)
    .join('');

  const steps = (project.diagram || []).filter(Boolean);
  flow.innerHTML = steps.map(s => `<li><span>${esc(s)}</span></li>`).join('');
  flowWrap.hidden = steps.length < 2;

  const prev = list[(current - 1 + list.length) % list.length];
  const next = list[(current + 1) % list.length];
  prevBtn.innerHTML = `<small>&larr; Previous</small><strong>${esc(prev.title)}</strong>`;
  nextBtn.innerHTML = `<small>Next &rarr;</small><strong>${esc(next.title)}</strong>`;
  prevBtn.parentElement.hidden = list.length < 2;

  card.style.animation = 'none';
  void card.offsetWidth;
  card.style.animation = '';
  modal.scrollTop = 0;
}

export function openProject(project, from) {
  list = Array.isArray(from) && from.includes(project) ? from : projects;
  current = Math.max(0, list.indexOf(project));
  const opening = !modal.classList.contains('open');
  if (opening) lastFocus = document.activeElement;
  render(project);
  modal.classList.add('open');
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('proj-modal-lock');
  closeButton.focus({ preventScroll: true });
  if (opening) document.dispatchEvent(new Event('project:open'));
}

function step(dir) {
  current = (current + dir + list.length) % list.length;
  render(list[current]);
}

// While the modal is open, Tab and Shift+Tab cycle through its own controls
// (close, project link, Previous, Next) and never reach the page behind it.
const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, video[controls], [tabindex]:not([tabindex="-1"])';

function focusables() {
  return [...card.querySelectorAll(FOCUSABLE)].filter(el => !el.closest('[hidden]') && el.getClientRects().length);
}

function trapFocus(e) {
  const items = focusables();
  if (!items.length) { e.preventDefault(); return; }
  const first = items[0];
  const last = items[items.length - 1];
  const inside = card.contains(document.activeElement);
  if (e.shiftKey && (!inside || document.activeElement === first)) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (!inside || document.activeElement === last)) {
    e.preventDefault();
    first.focus();
  }
}

function closeProject() {
  modal.classList.remove('open');
  modal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('proj-modal-lock');
  visual.innerHTML = '';
  document.dispatchEvent(new Event('project:close'));
  if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
}

export function initProjectModal() {
  closeButton.addEventListener('click', closeProject);
  prevBtn.addEventListener('click', () => step(-1));
  nextBtn.addEventListener('click', () => step(1));
  modal.addEventListener('click', e => {
    if (e.target === modal) closeProject();
  });
  document.addEventListener('keydown', e => {
    if (!modal.classList.contains('open')) return;
    if (e.key === 'Tab') trapFocus(e);
    else if (e.key === 'Escape') closeProject();
    else if (e.key === 'ArrowRight') step(1);
    else if (e.key === 'ArrowLeft') step(-1);
  });
}
