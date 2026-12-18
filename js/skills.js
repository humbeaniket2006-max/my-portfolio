import { tools, toolGroups } from '../data/tools.js';
import { projects } from '../data/projects.js';
import { openProject } from './project-modal.js';
import { esc } from './helpers.js';

// Each tool shows its official logo in ink; the logo takes its brand colour when the tile is active.
// Image logos are grey until then. Tools without any logo show their name as a wordmark instead.
const projectsOf = tool => [].concat(tool.project || []);

function renderTool(tool) {
  const mark = tool.path
    ? `<svg class="tool-logo" viewBox="0 0 24 24" aria-hidden="true"><path d="${tool.path}"/></svg>`
    : tool.logo
    ? `<img class="tool-logo${tool.wide ? ' tool-wide' : ''}" src="assets/images/logos/${tool.logo}" alt="" loading="lazy" decoding="async">`
    : `<span class="tool-word" aria-hidden="true">${esc(tool.name)}</span>`;
  const used = projectsOf(tool);
  const more = used.length > 1 ? ` +${used.length - 1}` : '';
  const proj = used.length ? `<span class="tool-proj" aria-hidden="true">${esc(used[0].split(/[,:]/)[0] + more)} &#8599;</span>` : '';
  const body = `<span class="tool-glow"></span>${mark}<span class="tool-name">${esc(tool.short || tool.name)}</span>${proj}`;
  const style = tool.color ? ` style="--brand:${tool.color}"` : '';
  if (!used.length) return `<div class="tool"${style}>${body}</div>`;
  return `<a class="tool" href="#proj-wrapper"${style} data-tool="${esc(tool.name)}" aria-label="${esc(tool.name)}, used in ${esc(used.join(' and '))}">${body}</a>`;
}

export function renderSkills() {
  const grid = document.getElementById('sklist');
  const tones = ['ink', 'accent', 'cream', 'ink'];
  grid.innerHTML = toolGroups.map((group, i) => {
    const items = tools.filter(t => t.tag === group);
    return `<div class="sk-row t-${tones[i % tones.length]}"><div class="sk-lbl"><b>0${i + 1}</b><span>${esc(group)}</span><sup>${items.length} tools</sup></div><div class="sk-tools">${items.map(renderTool).join('')}</div></div>`;
  }).join('');
  grid.querySelectorAll('a.tool').forEach(link => {
    link.addEventListener('click', e => {
      const used = projectsOf(tools.find(t => t.name === link.dataset.tool)).map(title => projects.find(p => p.title === title)).filter(Boolean);
      if (!used.length) return;
      e.preventDefault();
      openProject(used[0], used.length > 1 ? used : undefined);
    });
  });
}
