// Intro film: a generated drone flight over Marina Beach and Chennai, edited to
// 13.7s, that flies through a window into the IVB lounge. It ends on the hero video itself
// (framed like #hImg), so at the end the hero video is cued
// to HERO_CUE and the overlay is removed with no visible cut.
// See tools/intro-film/FLOW.md.
import { loadHero } from './media.js';

const SEEN_KEY = 'intro-seen';
const HERO_CUE = 4.267;        // the film's last frame is the hero at 4.233s; this is the next one

// Overlay timings, in film seconds. Shots: Chennai shoreline and skyline 0-5.8,
// dissolve to the building 5.8-6.3, through the window 6.3-9.5, slow landing on the real hero 10.2-13.7.
const CUES = { capIn: 0.5, capOut: 2.6, barsOff: 10.5 };
const LINES = [
  { text: 'Welcome.', t0: 0.6, t1: 2.6 },
  { text: "I'm Aniket Humbe.", t0: 3.0, t1: 5.2, em: true },
  { text: 'I build MCP servers and AI agents.', t0: 6.5, t1: 9.6, em: true, glow: true },
];
const FILM_LENGTH = 13.7;
const BUFFER_AHEAD = 3;        // seconds buffered before the film starts
const NUDGE_AT = 1500;         // ms after navigation: from here, call play() if the browser has stopped buffering (iOS)
const START_BY = 9000;         // ms after navigation: still not playing, so go straight in. The first frame shows meanwhile
const STALL_MS = 5000;         // film frozen this long: fade to the hero

// "Replay intro" in the footer: forget that the film was seen and start again from the top.
export function initReplay() {
  document.getElementById('replayIntro').addEventListener('click', () => {
    try { localStorage.removeItem(SEEN_KEY); } catch (e) {}
    history.scrollRestoration = 'manual';
    location.replace(location.pathname + location.search);
  });
}

export function runPreloader(onDone) {
  const html = document.documentElement;
  const root = document.getElementById('preloader');
  const film = document.getElementById('plfilm');
  const skip = document.getElementById('plskip');
  const cap = document.getElementById('plcap');
  const linesBox = document.getElementById('pllines');
  const shade = document.getElementById('plshade');
  const testMode = /[?&]introtest\b/.test(location.search);

  let done = false, leaving = false, raf = 0, started = false, asked = false;
  let hero = null, lastT = -1, movedAt = 0;

  // The boot script has already decided: seen before, reduced motion,
  // data saver or a 2g connection all go straight in.
  if (html.classList.contains('no-intro') && !testMode) { finish(); return; }

  skip.addEventListener('click', () => leave(false));
  addEventListener('keydown', onKey);
  document.addEventListener('visibilitychange', onVisible);
  const lineEls = LINES.map(buildLine);

  if (testMode) {
    window.__intro = { seek: t => { film.currentTime = t; film.classList.add('on'); overlays(t); } };
    return;
  }

  film.addEventListener('playing', onPlaying);
  film.addEventListener('ended', () => leave(true));
  film.addEventListener('error', () => leave(false));
  ['loadeddata', 'progress', 'canplay', 'canplaythrough'].forEach(e => film.addEventListener(e, tryStart));
  let nudge = setTimeout(nudgeOn, Math.max(0, NUDGE_AT - performance.now()));
  const giveUp = setTimeout(() => { if (!started) leave(false); }, Math.max(400, START_BY - performance.now()));
  if (film.error) leave(false); else tryStart();

  function tryStart() {
    const b = film.buffered;
    const ahead = b.length ? b.end(b.length - 1) : 0;
    if (film.readyState >= 4 || (film.readyState >= 3 && ahead >= BUFFER_AHEAD)) play();
  }

  // Still downloading: let it buffer, so the film does not stutter. Near the limit, play whatever there is.
  function nudgeOn() {
    if (film.networkState === 2 && performance.now() < START_BY - 2500) nudge = setTimeout(nudgeOn, 400);
    else play();
  }

  function play() {
    if (asked || leaving) return;
    asked = true;
    clearTimeout(nudge);
    const p = film.play(); if (p && p.catch) p.catch(() => { if (!document.hidden) leave(false); });
  }

  function onPlaying() {
    if (started || leaving) return;
    started = true;
    clearTimeout(giveUp);
    film.classList.add('on');
    movedAt = performance.now();
    raf = requestAnimationFrame(tick);
  }

  // Frames stop while the tab is hidden, so do not count that as a stall.
  function onVisible() {
    if (document.hidden) return;
    movedAt = performance.now();
    if (started && !leaving && film.paused) { const p = film.play(); if (p && p.catch) p.catch(() => {}); }
  }

  function tick(now) {
    const t = film.currentTime;
    const length = film.duration || FILM_LENGTH;
    if (t !== lastT) { lastT = t; movedAt = now; }
    else if (now - movedAt > STALL_MS) return leave(false);
    overlays(t);
    if (!hero && t >= length / 2) cueHero();
    if (t >= length - 0.04) return leave(true);
    raf = requestAnimationFrame(tick);
  }

  // Halfway through the film, fetch the hero and park it on the hand-off frame.
  function cueHero() {
    hero = loadHero();
    const park = () => { if (!leaving) hero.currentTime = HERO_CUE; };
    if (hero.readyState >= 1) park(); else hero.addEventListener('loadedmetadata', park, { once: true });
  }

  function overlays(t) {
    const length = film.duration || FILM_LENGTH;
    cap.classList.toggle('show', t > CUES.capIn && t < CUES.capOut);
    LINES.forEach((l, i) => {
      lineEls[i].classList.toggle('show', t >= l.t0);
      lineEls[i].classList.toggle('out', t >= l.t1 - 0.5);
    });
    root.classList.toggle('pl-bars-off', t >= CUES.barsOff);
    shade.style.opacity = Math.min(1, Math.max(0, (t - (length - 3)) / 2.8)).toFixed(3);
  }

  function buildLine(l) {
    const p = document.createElement('p');
    p.className = 'pl-line' + (l.em ? ' em' : '') + (l.small ? ' small' : '') + (l.glow ? ' glow' : '');
    p.setAttribute('aria-label', l.text);
    const words = l.text.split(/\s+/);
    words.forEach((w, i) => {
      const span = document.createElement('span');
      span.className = 'pl-word';
      span.setAttribute('aria-hidden', 'true');
      span.textContent = w;
      span.style.animationDelay = i * 90 + 'ms';
      p.appendChild(span);
      if (i < words.length - 1) p.appendChild(document.createTextNode(' '));
    });
    linesBox.appendChild(p);
    return p;
  }

  function onKey(e) { if (e.key === 'Enter' || e.key === 'Escape') leave(false); }

  // seamless: the film reached its last frame, which matches the hero at
  // HERO_CUE, so swap almost instantly. Otherwise (skip, error, stall) fade out.
  function leave(seamless) {
    if (done || leaving) return;
    leaving = true;
    cancelAnimationFrame(raf);
    clearTimeout(nudge);
    clearTimeout(giveUp);
    // Once it has played, save the time: index.html skips it for the next hour.
    // If it never started, save nothing, so the next load tries again.
    try { if (started) localStorage.setItem(SEEN_KEY, Date.now()); } catch (e) {}
    film.pause();
    if (!seamless) {
      hero = loadHero();
      try { hero.currentTime = 0; } catch (e) {}
      fade(520);
      return;
    }
    // The film holds its last frame until the hero has painted the same one.
    if (!hero) cueHero();
    root.classList.add('pl-handoff');
    let gone = false;
    const swap = () => { if (gone) return; gone = true; fade(260); };
    const ready = () => hero.readyState >= 2 && !hero.seeking && Math.abs(hero.currentTime - HERO_CUE) < 0.1;
    if (ready()) return swap();
    ['seeked', 'canplay'].forEach(e => hero.addEventListener(e, () => { if (ready()) swap(); }));
    hero.currentTime = HERO_CUE;
    setTimeout(swap, 1500);
  }

  function fade(ms) {
    playHero();
    root.classList.add('pl-gone');
    setTimeout(finish, ms);
  }

  function playHero() {
    hero = loadHero();
    const p = hero.play(); if (p && p.catch) p.catch(() => {});
  }

  function finish() {
    done = true;
    cancelAnimationFrame(raf);
    removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVisible);
    root.style.display = 'none';
    try { film.removeAttribute('src'); film.load(); } catch (e) {}
    if (!hero || hero.paused) playHero();
    document.body.classList.remove('loading');
    document.getElementById('nav').classList.add('vis');
    setTimeout(() => document.getElementById('hL1').classList.add('in'), 100);
    setTimeout(() => document.getElementById('hL2').classList.add('in'), 220);
    setTimeout(() => document.getElementById('hSub').classList.add('in'), 420);
    onDone();
  }
}
