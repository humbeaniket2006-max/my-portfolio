import { awards } from '../data/awards.js';

const tone = org => /google/i.test(org) ? 'green' : /ibm/i.test(org) ? 'ink' : /simplilearn/i.test(org) ? 'red' : 'cream';
const tilt = [-1.2, .8, -.6, 1, -.9, .6, -.5, 1.1, -.8];

function renderAward(a, i) {
  return `<a class="cert t-${tone(a.org)}" href="${a.href}" target="_blank" rel="noopener" style="--r:${tilt[i % tilt.length]}deg">
    <div class="cert-top"><span class="cert-org">${a.org}</span><span class="cert-yr">${a.year}</span></div>
    <div class="cert-nm">${a.name}</div>
    <div class="cert-sb">${a.note}</div>
    <span class="cert-go">Verify <span aria-hidden="true">&#8599;</span></span>
  </a>`;
}

export function renderAwards() {
  document.getElementById('awardsGrid').innerHTML = awards.map(renderAward).join('');
  const count = document.getElementById('awCount');
  if (count) count.textContent = String(awards.length).padStart(2, '0');
}
