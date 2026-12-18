// Zero-gravity work gallery: project thumbnails orbit a centre slot (your cut-out)
// in 3D. Drag or use the arrow keys to spin, click a card to open its details.
// Touch screens and reduced-motion visitors get a flat swipe strip of the same cards.
// The 3D loop runs only while the stage is on screen and has something to do: after
// REST_MS without a pointer or key the drift eases to a stop until the next visit.
import { projects } from '../data/projects.js';
import { openProject } from './project-modal.js';
import { esc } from './helpers.js';

const slug = p => (p.image || '').split('/').pop().replace(/-720\.webp$|\.webp$/, '');
// New poster thumbnails live in assets/images/work/thumbs/<slug>.webp (exported from Canva, 960x540).
// Until a file exists there, the card falls back to the project's current image.
const REST_MS = 9000;
const thumbOf = p => p.thumb || `assets/images/work/thumbs/${slug(p)}.webp`;

const srcset = p => p.thumb || !slug(p) ? '' : ` srcset="${[480, 720].map(w => `assets/images/work/thumbs/${slug(p)}-${w}.webp ${w}w`).join(', ')}" sizes="(max-width:760px) min(60vw,280px), (pointer:coarse) 280px, 170px"`;

export function initProjectGallery() {
  const stage = document.getElementById('zgStage');
  const orbit = document.getElementById('zgOrbit');
  const holder = document.getElementById('zgCards');
  const label = document.getElementById('zgLabel');
  const counter = document.getElementById('zgCount');
  const nowTitle = document.getElementById('zgNow');
  const toggle = document.getElementById('zgGravity');
  const core = document.getElementById('zgCore');
  if (!stage || !orbit || !holder) return;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width:760px), (pointer:coarse)');

  let items = projects.slice();
  let cards = [];
  let state = [];            // per-card animated values
  let rot = 0, vel = 0.0009; // orbit angle and spin speed (radians per ms)
  let target = null;         // angle to ease to after a click on a side card
  let zeroG = true;
  let dragging = false, lastX = 0, lastT = 0, moved = 0;
  let tiltX = 0, tiltY = 0, wantTiltX = 0, wantTiltY = 0;
  let raf = 0, last = performance.now(), visible = false, front = -1;
  let clock = 0, energy = 1, restAt = 0; // drift time, how awake the drift is (0-1), when to settle
  let rect = null, stageW = 0, stageH = 0;

  function flat() { return reduce.matches || narrow.matches; }

  function build() {
    holder.innerHTML = items.map((p, i) => {
      const idx = projects.indexOf(p);
      return `<button class="zg-card" type="button" data-i="${i}" aria-label="Open ${esc(p.title)}">
        <img src="${esc(thumbOf(p))}"${srcset(p)} width="960" height="540" data-fallback="${esc(p.image || '')}" alt="" loading="lazy" decoding="async" draggable="false">
        <span class="zg-num">${String(idx + 1).padStart(2, '0')}</span>
      </button>`;
    }).join('');
    cards = Array.from(holder.children);
    cards.forEach((card, i) => {
      const img = card.querySelector('img');
      img.addEventListener('error', () => {
        const fb = img.dataset.fallback;
        if (fb && img.src.indexOf(fb) === -1) { img.removeAttribute('srcset'); img.src = fb; }
      }, { once: true });
      card.addEventListener('click', e => {
        if (moved > 6) { e.preventDefault(); return; }
        if (!flat() && i !== front) return spinTo(i);
        openProject(items[i], items);
      });
      card.addEventListener('pointerenter', e => { showLabel(i); placeLabel(e); });
      card.addEventListener('pointermove', placeLabel);
      card.addEventListener('pointerleave', hideLabel);
      // Only keyboard focus spins the ring. A pointer press also focuses the card,
      // and spinning there would snap a drag back to the card it started on.
      card.addEventListener('focus', () => { if (!flat() && !dragging) spinTo(i); });
    });
    // Scatter values so zero gravity looks random but stays stable between frames.
    state = items.map((_, i) => ({
      phase: Math.random() * Math.PI * 2,
      drift: 0.6 + Math.random() * 0.8,
      yOff: (Math.random() - 0.5),
      tumble: (Math.random() - 0.5) * 2,
      depth: 0.82 + Math.random() * 0.3,
    }));
    stage.classList.toggle('zg-flat', flat());
    updateFront(true);
  }

  function showLabel(i) {
    const p = items[i];
    if (!p) return;
    label.innerHTML = `<strong>${esc(p.title)}</strong><span>${esc(p.outcome || '')}</span>`;
    label.classList.add('on');
  }
  function hideLabel() { label.classList.remove('on'); }
  function placeLabel(e) {
    const r = bounds();
    const x = Math.min(e.clientX - r.left + 18, r.width - 300);
    label.style.left = x + 'px';
    label.style.top = (e.clientY - r.top + 18) + 'px';
  }

  // Stage position, measured once per scroll or resize instead of on every move.
  function bounds() { return rect || (rect = stage.getBoundingClientRect()); }
  function wake() { restAt = performance.now() + REST_MS; if (!raf) start(); }

  function angleOf(i) { return (i / items.length) * Math.PI * 2; }

  function spinTo(i) {
    // Shortest turn that brings card i to the front (angle 0).
    const band = items.length > 8 ? i % 3 : 1;
    let want = -(angleOf(i) + (band - 1) * 0.35);
    let d = ((want - rot) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
    target = rot + d;
    vel = 0;
    wake();
  }

  function step(dir) { spinTo(((front < 0 ? 0 : front) + dir + items.length) % items.length); }

  function updateFront(force) {
    // The card closest to angle 0 is the one "in front".
    let best = 0, bestD = 9;
    for (let i = 0; i < items.length; i++) {
      const band = items.length > 8 ? i % 3 : 1;
      const a = angleOf(i) + rot + (band - 1) * 0.35;
      const d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      if (d < bestD) { bestD = d; best = i; }
    }
    if (best !== front || force) {
      if (cards[front]) cards[front].classList.remove('is-front');
      front = best;
      if (cards[front]) cards[front].classList.add('is-front');
      counter.textContent = `${String(front + 1).padStart(2, '0')} / ${String(items.length).padStart(2, '0')}`;
      nowTitle.textContent = items[front] ? items[front].title : '';
    }
  }

  function layout(t, dt) {
    const w = stageW, h = stageH;
    const R = Math.min(w * 0.43, 640);
    const ringH = Math.min(h * 0.27, 215);
    const bands = items.length > 8 ? 3 : 1;
    for (let i = 0; i < cards.length; i++) {
      const s = state[i];
      const band = bands === 3 ? i % 3 : 1;
      // Stagger the bands so cards above and below never line up.
      const a = angleOf(i) + rot + (band - 1) * 0.35;
      const r = R * (zeroG ? s.depth : 1);
      const x = Math.sin(a) * r;
      // Push the ring back so the front cards are not blown up by perspective.
      const z = Math.cos(a) * r - r * 0.6;
      const bob = zeroG ? Math.sin(t * 0.0006 * s.drift + s.phase) * 22 : 0;
      // Top-row cards rise as they pass the middle, so they float over the head and never cover the face.
      const lift = bands === 3 && band === 0 && Math.cos(a) > 0 ? Math.max(0, Math.cos(Math.min(Math.abs(x) / (w * 0.2), 1) * Math.PI) * 0.5 + 0.5) * h * 0.08 : 0;
      const yRow = (zeroG ? s.yOff * ringH * 0.7 : 0) * (1 - lift / (h * 0.08));
      const y = (band - 1) * ringH + yRow + bob * (lift ? 0.5 : 1) - lift;
      const rz = zeroG ? Math.sin(t * 0.0004 * s.drift + s.phase) * 5 * s.tumble : 0;
      const ry = -Math.sin(a) * 30;
      const near = (Math.cos(a) + 1) / 2; // 0 back, 1 front
      const el = cards[i];
      el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateY(${ry.toFixed(1)}deg) rotateZ(${rz.toFixed(1)}deg)`;
      el.style.opacity = (0.12 + near * 0.88).toFixed(2); // far cards nearly vanish, which keeps the scene calm
      // Both of these repaint, so they change in steps, and only when the step changes.
      const depth = Math.round(near * 40);
      if (s.depthNow !== depth) { s.depthNow = depth; el.style.zIndex = String(depth); }
      const soft = near < 0.12 ? 2 : near < 0.3 ? 1 : 0;
      if (s.soft !== soft) { s.soft = soft; el.style.filter = soft ? `blur(${soft}px)` : ''; }
    }
    orbit.style.transform = `rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg)`;
    if (core) core.style.transform = `translate3d(-50%,calc(-50% + ${(zeroG ? Math.sin(t * 0.0008) * 10 : 0).toFixed(1)}px),0) rotateY(${(-tiltY).toFixed(2)}deg)`;
  }

  function frame(now) {
    const dt = Math.min(now - last, 50);
    last = now;
    const awake = dragging || target !== null || now < restAt;
    energy += ((awake ? 1 : 0) - energy) * Math.min(1, dt * 0.0025);
    clock += dt * energy;
    if (!dragging) {
      if (target !== null) {
        rot += (target - rot) * Math.min(1, dt * 0.008);
        if (Math.abs(target - rot) < 0.001) { rot = target; target = null; vel = 0.00025; }
      } else {
        // Coast after a drag, settling to a slow idle spin.
        const idle = zeroG ? 0.00012 : 0.00006;
        vel += (Math.sign(vel || 1) * idle - vel) * Math.min(1, dt * 0.002);
        rot += vel * dt * energy;
      }
    }
    tiltX += (wantTiltX - tiltX) * Math.min(1, dt * 0.004);
    tiltY += (wantTiltY - tiltY) * Math.min(1, dt * 0.004);
    layout(clock, dt);
    updateFront();
    const settled = energy < 0.004 && Math.abs(wantTiltX - tiltX) + Math.abs(wantTiltY - tiltY) < 0.02;
    raf = visible && !flat() && !document.hidden && !settled ? requestAnimationFrame(frame) : 0;
  }

  function start() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (flat()) {
      orbit.style.transform = '';
      cards.forEach(c => { c.style.transform = ''; c.style.opacity = ''; c.style.filter = ''; c.style.zIndex = ''; });
      return;
    }
    if (!visible || document.hidden) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  /* ---------- input ---------- */
  stage.addEventListener('pointerdown', e => {
    if (flat() || e.button !== 0) return;
    wake();
    dragging = true; moved = 0; lastX = e.clientX; lastT = performance.now(); target = null;
    stage.classList.add('drag');
  });
  stage.addEventListener('pointermove', e => {
    if (flat()) return;
    const r = bounds();
    wantTiltY = ((e.clientX - r.left) / r.width - 0.5) * 8;
    wantTiltX = -((e.clientY - r.top) / r.height - 0.5) * 6;
    wake();
  }, { passive: true });
  addEventListener('scroll', () => { rect = null; }, { passive: true });
  addEventListener('pointermove', e => {
    if (!dragging) return;
    const now = performance.now();
    const dx = e.clientX - lastX;
    moved += Math.abs(dx);
    rot += dx * 0.005;
    vel = (dx * 0.005) / Math.max(now - lastT, 1);
    lastX = e.clientX; lastT = now;
  });
  const end = () => { if (!dragging) return; dragging = false; stage.classList.remove('drag'); setTimeout(() => { moved = 0; }, 0); };
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);

  stage.addEventListener('keydown', e => {
    if (flat()) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); step(-1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); step(1); }
    // preventDefault: otherwise the same key press also clicks the modal's Close button
    if (e.key === 'Enter' && e.target === stage && items[front]) { e.preventDefault(); openProject(items[front], items); }
  });

  toggle.addEventListener('click', () => {
    zeroG = !zeroG;
    toggle.setAttribute('aria-checked', String(zeroG));
    stage.classList.toggle('zg-off', !zeroG);
    wake();
  });

  document.getElementById('zgView').addEventListener('click', () => { if (items[front]) openProject(items[front], items); });

  /* ---------- filters ---------- */
  const buttons = document.querySelectorAll('#proj-wrapper .filter-btn');
  buttons.forEach(btn => {
    const group = btn.dataset.filter;
    const n = group === 'All' ? projects.length : projects.filter(p => p.group === group).length;
    btn.insertAdjacentHTML('beforeend', ` <sup>${n}</sup>`);
    btn.addEventListener('click', () => {
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      items = group === 'All' ? projects.slice() : projects.filter(p => p.group === group);
      rot = 0; target = null;
      stage.classList.add('zg-swap');
      setTimeout(() => { build(); start(); stage.classList.remove('zg-swap'); }, 220);
    });
  });

  const intro = document.getElementById('zgTotal');
  if (intro) intro.textContent = String(projects.length);

  // Pause the loop while the section is off screen.
  new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (visible) wake(); else { cancelAnimationFrame(raf); raf = 0; }
  }).observe(stage);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && visible) wake(); });
  new ResizeObserver(() => { stageW = stage.clientWidth; stageH = stage.clientHeight; rect = null; if (visible) wake(); }).observe(stage);

  const relayout = () => { stage.classList.toggle('zg-flat', flat()); start(); };
  reduce.addEventListener('change', relayout);
  narrow.addEventListener('change', relayout);

  build();
  stageW = stage.clientWidth; stageH = stage.clientHeight;
  if (!flat()) layout(0, 0); // a correct still frame before the loop first runs
}
