import { experience, education, leadership } from '../data/journey.js';

function renderLogo(logo) {
  if (!logo) return '';
  const style = `style="background:${logo.bg || 'var(--card)'}"`;
  if (logo.svg) return `<span class="jlogo" ${style}>${logo.svg}</span>`;
  if (logo.src) return `<span class="jlogo" ${style}><img src="${logo.src}" alt="" width="128" height="128" loading="lazy" decoding="async"></span>`;
  const size = logo.mono.length > 2 ? ' jlogo-sm' : '';
  return `<span class="jlogo jlogo-mono${size}" aria-hidden="true">${logo.mono}</span>`;
}

function renderCard(item, kind) {
  const now = /present/i.test(item.dates);
  const certificate = item.certificate
    ? `<a href="${item.certificate.href}" target="_blank" rel="noopener" class="jcert-link">${item.certificate.label.replace(/\s*(↗|&#8599;)\s*$/, '')} <span aria-hidden="true">&#8599;</span></a>`
    : '';
  const org = item.org ? `<div class="jorg">${item.org}</div>` : '';
  const logo = renderLogo(item.logo);
  const tag = kind === 'experience' ? 'li' : 'div';
  return `<${tag} class="jcard j-${kind}${now ? ' is-now' : ''}${logo ? ' has-logo' : ''}">
    ${logo}
    <div class="jbody">
      <div class="jmeta"><span class="jdate">${item.dates}</span>${now ? '<span class="jnow">Now</span>' : ''}</div>
      <div class="jtitle">${item.title}</div>${org}
      <div class="jsub">${item.summary}</div>${certificate}
    </div>
  </${tag}>`;
}

export function renderJourney() {
  const columns = { experience, education, leadership };
  Object.entries(columns).forEach(([name, items]) => {
    document.querySelector(`[data-journey="${name}"]`)
      .insertAdjacentHTML('beforeend', items.map(it => renderCard(it, name)).join(''));
  });
}
