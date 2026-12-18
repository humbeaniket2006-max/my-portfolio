import { awards } from '../data/awards.js';

const tone = org => /google/i.test(org) ? 'green' : /ibm/i.test(org) ? 'ink' : /simplilearn/i.test(org) ? 'red' : 'cream';
const tilt = [-1.2, .8, -.6, 1, -.9, .6, -.5, 1.1, -.8];

function renderAward(a, i) {
  const image = a.image ? `assets/images/certs/${a.image}` : '';
  // if the image fails to load, the card falls back to text only
  const thumb = image
    ? `<span class="cert-img"><img src="${image}" alt="${a.name}, certificate from ${a.org}" loading="lazy" decoding="async" onerror="this.parentNode.remove()"></span>`
    : '';
  return `<a class="cert t-${tone(a.org)}" href="${a.href || image}" target="_blank" rel="noopener" style="--r:${tilt[i % tilt.length]}deg">${thumb}
    <div class="cert-top"><span class="cert-org">${a.org}</span><span class="cert-yr">${a.year}</span></div>
    <div class="cert-nm">${a.name}</div>
    <div class="cert-sb">${a.note}</div>
    <span class="cert-go">${a.href ? 'Verify' : 'View certificate'} <span aria-hidden="true">&#8599;</span></span>
  </a>`;
}

export function renderAwards() {
  document.getElementById('awardsGrid').innerHTML = awards.map(renderAward).join('');
  const count = document.getElementById('awCount');
  if (count) count.textContent = String(awards.length).padStart(2, '0');
}
