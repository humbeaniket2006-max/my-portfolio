// Zero-gravity work gallery: project posters wind down a two-turn spiral around a centre
// slot (your cut-out) in 3D: over the head on the first turn, past the feet on the second.
// It opens with the twelve picks (pick: 1 to 12 in data/projects.js), six or seven of them in view at once. Drag or use the arrow keys to spin, click a card to open its details.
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
const PERSPECTIVE = 1500;     // .zg-stage in css/gallery.css
const BEHIND = -60;           // the photo sits at depth 0: cards pass behind it,
const AHEAD = 60;             // except the front card, which is always in front of it
const HOLD_MS = 3000;         // the orbit stays still this long after a project pop-up closes
const BOB = 22;
const thumbOf = p => p.thumb || `assets/images/work/thumbs/${slug(p)}.webp`;

const srcset = p => p.thumb || !slug(p) ? '' : ` srcset="${[480, 720].map(w => `assets/images/work/thumbs/${slug(p)}-${w}.webp ${w}w`).join(', ')}" sizes="(max-width:760px) min(60vw,280px), (pointer:coarse) 280px, 230px"`;
const picks = projects.filter(p => p.pick).sort((a, b) => a.pick - b.pick);
const inGroup = group => group === 'Picks' ? picks : projects.filter(p => p.group === group);

export function initProjectGallery() {
  const stage = document.getElementById('zgStage');
  const orbit = document.getElementById('zgOrbit');
  const holder = document.getElementById('zgCards');
  const label = document.getElementById('zgLabel');
  const counter = document.getElementById('zgCount');
  const nowTitle = document.getElementById('zgNow');
  const toggle = document.getElementById('zgGravity');
  const core = document.getElementById('zgCore');
  const view = document.getElementById('zgView');
  if (!stage || !orbit || !holder) return;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width:760px), (pointer:coarse)');

  let items = picks;
  let cards = [];
  let state = [];            // per-card animated values
  let rot = 0, vel = 0.0009; // orbit angle and spin speed (radians per ms)
  let target = null;         // angle to ease to for the arrow keys or a focused card
  let zeroG = true;
  let dragging = false, lastX = 0, lastT = 0, moved = 0;
  let tiltX = 0, tiltY = 0, wantTiltX = 0, wantTiltY = 0;
  let raf = 0, last = performance.now(), visible = false, front = -1;
  let clock = 0, energy = 1, restAt = 0; // drift time, how awake the drift is (0-1), when to settle
  let popup = false, holdUntil = 0; // a project pop-up is open, and when the pause after it ends
  let rect = null, stageW = 0, stageH = 0;
  let safeTop = 0, safeBottom = 0, cardH = 0; // cards stay between the nav and the bottom bar

  function flat() { return reduce.matches || narrow.matches; }

  function build() {
    holder.innerHTML = items.map((p, i) => {
      return `<button class="zg-card" type="button" data-i="${i}" aria-label="Open ${esc(p.title)}">
        <img src="${esc(thumbOf(p))}"${srcset(p)} width="960" height="540" data-fallback="${esc(p.image || '')}" alt="" loading="lazy" decoding="async" draggable="false">
        <span class="zg-num">${String(i + 1).padStart(2, '0')}</span>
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
        openProject(items[i], items);
      });
      card.addEventListener('pointerenter', e => { showLabel(i); placeLabel(e); });
      card.addEventListener('pointermove', placeLabel);
      card.addEventListener('pointerleave', hideLabel);
      // Only keyboard focus spins the ring. A pointer press also focuses the card,
      // and spinning there would snap a drag back to the card it started on.
      card.addEventListener('focus', () => { if (!flat() && !dragging && !popup) spinTo(i); });
    });
    // Scatter values so zero gravity looks random but stays stable between frames.
    state = items.map((_, i) => ({
      phase: Math.random() * Math.PI * 2,
      drift: 0.6 + Math.random() * 0.8,
      yOff: (Math.random() - 0.5) * 0.35,
      tumble: (Math.random() - 0.5) * 2,
      depth: 0.94 + Math.random() * 0.12,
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
  function measure() {
    stageW = stage.clientWidth; stageH = stage.clientHeight; rect = null;
    if (flat()) return;
    // How far the fixed nav reaches into the stage when the stage's bottom edge meets the window's.
    safeTop = Math.max(0, document.getElementById('nav').offsetHeight - Math.max(0, innerHeight - stageH)) + 8;
    safeBottom = view.parentElement.offsetTop + view.offsetTop - 8;
    cardH = cards[0] ? cards[0].offsetHeight : 0;
  }
  function wake() { restAt = performance.now() + REST_MS; if (!raf) start(); }

  // The spiral is two turns long. place() says where on it card i is now, from -PI to 3 PI: the
  // first turn faces the visitor at 0, the second at 2 PI. A card that reaches the end starts
  // again at the top, which happens at the back, where cards are hidden.
  const TURN = Math.PI * 2, LOOP = TURN * 2;
  function angleOf(i) { return (i / items.length) * LOOP; }
  function place(i) { return (((angleOf(i) + rot + Math.PI) % LOOP) + LOOP) % LOOP - Math.PI; }

  function spinTo(i) {
    // Shortest way that brings card i to the front of the lower turn.
    const d = (((TURN - angleOf(i) - rot) % LOOP) + LOOP + TURN) % LOOP - TURN;
    target = rot + d;
    vel = 0;
    holdUntil = 0;
    wake();
  }

  function step(dir) { spinTo(((front < 0 ? 0 : front) + dir + items.length) % items.length); }

  function updateFront(force) {
    // The card nearest the front of the lower turn is the one "in front".
    let best = 0, bestD = 9;
    for (let i = 0; i < items.length; i++) {
      const d = Math.abs(place(i) - TURN);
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
    const ringH = Math.min(h * 0.33, 280);
    const tilt = Math.sin(tiltX * Math.PI / 180);
    for (let i = 0; i < cards.length; i++) {
      const s = state[i];
      const at0 = place(i);
      const row = at0 < Math.PI ? -1 : 1;     // first turn over the head, second at the feet
      const a = at0 + (row < 0 ? 0.42 : 0);   // turned apart, so the two turns never line up
      const r = R * (zeroG ? s.depth : 1);
      // Push the ring back so the front cards are not blown up by perspective.
      const z0 = Math.cos(a) * r - r * 0.6;
      // Moved in depth to pass the photo on the right side, then scaled to look the size it would be at z0.
      const z = i === front ? AHEAD : Math.min(z0, BEHIND);
      const size = (PERSPECTIVE - z) / (PERSPECTIVE - z0);
      const x = Math.sin(a) * r * size;
      const bob = zeroG ? Math.sin(t * 0.0006 * s.drift + s.phase) * BOB : 0;
      // Top-row cards rise as they pass the middle, so they float over the head and never cover the face.
      const lift = row < 0 && Math.cos(a) > 0 ? Math.max(0, Math.cos(Math.min(Math.abs(x) / (w * 0.2), 1) * Math.PI) * 0.5 + 0.5) * h * 0.08 : 0;
      const rise = lift / (h * 0.08);
      const yRow = (zeroG ? s.yOff * ringH * 0.7 : 0) * (1 - rise);
      // Keep the card, at the size perspective draws it, clear of the nav and the bottom bar.
      const k = PERSPECTIVE / (PERSPECTIVE - z);
      const half = (cardH / 2 + 8) * k * size;
      const at = screenY => (screenY - h * 0.42) / k + h * 0.42 + z * tilt - h * 0.48;
      const rest = Math.max(at(safeTop + half) + BOB, Math.min(at(safeBottom - half) - BOB, ((row < 0 ? -0.72 : 0.86) + Math.sin(a) * 0.3) * ringH + yRow - lift));
      const y = rest + bob * (1 - rise * 0.5);
      const rz = zeroG ? Math.sin(t * 0.0004 * s.drift + s.phase) * 5 * s.tumble : 0;
      const ry = -Math.sin(a) * 30;
      const near = (Math.cos(a) + 1) / 2; // 0 back, 1 front
      const el = cards[i];
      el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,${z.toFixed(1)}px) rotateY(${ry.toFixed(1)}deg) rotateZ(${rz.toFixed(1)}deg) scale(${size.toFixed(3)})`;
      el.style.opacity = Math.max(0, Math.min(1, (near - 0.45) / 0.15)).toFixed(2); // the back half is hidden, which keeps the scene calm
      const off = near < 0.48; // a hidden card must not catch clicks
      if (s.off !== off) { s.off = off; el.style.pointerEvents = off ? 'none' : ''; }
      // This repaints, so it changes in steps, and only when the step changes.
      const depth = Math.round(near * 40);
      if (s.depthNow !== depth) { s.depthNow = depth; el.style.zIndex = String(depth); }
    }
    orbit.style.transform = `rotateX(${tiltX.toFixed(2)}deg) rotateY(${tiltY.toFixed(2)}deg)`;
    if (core) core.style.transform = `translate3d(-50%,calc(-50% + ${(zeroG ? Math.sin(t * 0.0008) * 10 : 0).toFixed(1)}px),0) rotateY(${(-tiltY).toFixed(2)}deg)`;
  }

  function frame(now) {
    const dt = Math.min(now - last, 50);
    last = now;
    const held = !dragging && target === null && now < holdUntil;
    if (held) energy = 0; // then the drift eases back in
    const awake = !held && (dragging || target !== null || now < restAt);
    energy += ((awake ? 1 : 0) - energy) * Math.min(1, dt * 0.0025);
    clock += dt * energy;
    if (!dragging && !held) {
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
    if (!held) {
      tiltX += (wantTiltX - tiltX) * Math.min(1, dt * 0.004);
      tiltY += (wantTiltY - tiltY) * Math.min(1, dt * 0.004);
    }
    updateFront();
    layout(clock, dt);
    const settled = !held && energy < 0.004 && Math.abs(wantTiltX - tiltX) + Math.abs(wantTiltY - tiltY) < 0.02;
    raf = visible && !flat() && !document.hidden && !popup && !settled ? requestAnimationFrame(frame) : 0;
  }

  function start() {
    cancelAnimationFrame(raf);
    raf = 0;
    if (flat()) {
      orbit.style.transform = '';
      cards.forEach(c => { c.style.transform = ''; c.style.opacity = ''; c.style.pointerEvents = ''; c.style.zIndex = ''; });
      state.forEach(s => { s.off = s.depthNow = undefined; });
      return;
    }
    if (!visible || document.hidden || popup) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  /* ---------- input ---------- */
  stage.addEventListener('pointerdown', e => {
    if (flat() || e.button !== 0) return;
    wake();
    dragging = true; moved = 0; lastX = e.clientX; lastT = performance.now(); target = null; holdUntil = 0;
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

  view.addEventListener('click', () => { if (items[front]) openProject(items[front], items); });

  /* ---------- pause for pop-ups ---------- */
  document.addEventListener('project:open', () => {
    popup = true; target = null;
    cancelAnimationFrame(raf); raf = 0;
  });
  document.addEventListener('project:close', () => {
    holdUntil = performance.now() + HOLD_MS;
    restAt = holdUntil + REST_MS;
    // Closing hands focus back to the card that was clicked, which must not spin the orbit.
    setTimeout(() => { popup = false; start(); }, 0);
  });

  /* ---------- filters ---------- */
  const buttons = document.querySelectorAll('#proj-wrapper .filter-btn');
  buttons.forEach(btn => {
    const group = btn.dataset.filter;
    const n = inGroup(group).length;
    btn.insertAdjacentHTML('beforeend', ` <sup>${n}</sup>`);
    btn.addEventListener('click', () => {
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
      items = inGroup(group);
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
  const resized = () => { measure(); if (visible) wake(); };
  new ResizeObserver(resized).observe(stage);
  addEventListener('resize', resized); // the window can change while the stage is at its height limit

  const relayout = () => { stage.classList.toggle('zg-flat', flat()); measure(); start(); };
  reduce.addEventListener('change', relayout);
  narrow.addEventListener('change', relayout);

  build();
  measure();
  if (!flat()) layout(0, 0); // a correct still frame before the loop first runs
}
