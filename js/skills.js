import { tools, toolGroups } from '../data/tools.js';
import { projects } from '../data/projects.js';
import { openProject } from './project-modal.js';
import { esc } from './helpers.js';

// Each tool shows its official logo in ink; the logo takes its brand colour when the tile is active.
// Tools without a logo in Simple Icons show their name as a wordmark instead.
function renderTool(tool) {
  const mark = tool.path
    ? `<svg class="tool-logo" viewBox="0 0 24 24" aria-hidden="true"><path d="${tool.path}"/></svg>`
    : `<span class="tool-word" aria-hidden="true">${esc(tool.name)}</span>`;
  const proj = tool.project ? `<span class="tool-proj" aria-hidden="true">${esc(tool.project.split(',')[0])} &#8599;</span>` : '';
  const body = `<span class="tool-glow"></span>${mark}<span class="tool-name">${esc(tool.short || tool.name)}</span>${proj}`;
  const style = tool.color ? ` style="--brand:${tool.color}"` : '';
  if (!tool.project) return `<div class="tool"${style}>${body}</div>`;
  return `<a class="tool" href="#proj-wrapper"${style} data-proj="${esc(tool.project)}" aria-label="${esc(tool.name)}, used in ${esc(tool.project)}">${body}</a>`;
}

export function renderSkills() {
  const grid = document.getElementById('sklist');
  const tones = ['ink', 'red', 'green', 'cream'];
  grid.innerHTML = toolGroups.map((group, i) => {
    const items = tools.filter(t => t.tag === group);
    return `<div class="sk-row t-${tones[i % tones.length]}"><div class="sk-lbl"><b>0${i + 1}</b><span>${esc(group)}</span><sup>${items.length} tools</sup></div><div class="sk-tools">${items.map(renderTool).join('')}</div></div>`;
  }).join('');
  grid.querySelectorAll('[data-proj]').forEach(link => {
    link.addEventListener('click', e => {
      const project = projects.find(p => p.title === link.dataset.proj);
      if (!project) return;
      e.preventDefault();
      openProject(project);
    });
  });
}
