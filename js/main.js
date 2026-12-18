import { renderMarquees } from './marquee.js';
import { renderJourney } from './journey.js';
import { renderSkills } from './skills.js';
import { renderAwards } from './awards.js';
import { renderContact } from './contact.js';
import { initProjectModal } from './project-modal.js';
import { initProjectGallery } from './project-gallery.js';
import { initFeatured } from './featured.js';
import { addProjectSchema } from './project-schema.js';
import { initToolTilt } from './tool-tilt.js';
import { initMobileNav, initNavScrollState } from './nav.js';
import { runPreloader } from './preloader.js';
import { initHeroParallax } from './hero-parallax.js';
import { initReveals } from './reveals.js';
import { initAboutStats } from './about-stats.js';
import { initHeroSound } from './hero-sound.js';
import { initSleep } from './sleep.js';
import { initAnalytics } from './analytics.js';
import { idle, whenNear } from './helpers.js';

// The full stylesheet loads without blocking the first paint. Anything that
// measures or observes sections waits for it (or 4s, if it never arrives).
const styled = new Promise(resolve => {
  const link = document.getElementById('site-css');
  if (!link || link.dataset.ready) return resolve();
  link.addEventListener('load', resolve, { once: true });
  setTimeout(resolve, 4000);
});

// Sections below the hero are filled in one idle slice at a time, so no
// single task holds up the film or the first tap.
const jobs = [
  initMobileNav, renderMarquees, renderJourney, renderSkills, renderAwards, renderContact,
  initProjectModal, initFeatured, initProjectGallery,
];
const ready = styled.then(() => new Promise(resolve => {
  (function next() {
    const job = jobs.shift();
    if (!job) return resolve();
    job();
    idle(next, 100);
  })();
}));

// Open the site once the intro is over and the sections exist.
const opened = new Promise(resolve => {
  // If the intro ever breaks, its timers still open the page, so carry on regardless.
  try { runPreloader(resolve); } catch (e) { console.error(e); setTimeout(resolve, 3000); }
});

Promise.all([ready, opened]).then(() => {
  initNavScrollState();
  initHeroParallax();
  initHeroSound();
  document.getElementById('footer-year').textContent = '© ' + new Date().getFullYear() + ' Aniket Humbe';
  idle(() => {
    initReveals();
    initAboutStats();
    initSleep();
    whenNear(document.getElementById('skills'), initToolTilt);
    // Lay out the sections in small steps, so nav links land exactly where they should.
    const sections = [...document.querySelectorAll('section:not(#hero)')];
    (function nextSection() {
      const s = sections.shift();
      if (s) { s.classList.add('laid-out'); idle(nextSection, 200); }
    })();
    const later = () => idle(() => { addProjectSchema(); initAnalytics(); }, 5000);
    if (document.readyState === 'complete') later(); else addEventListener('load', later, { once: true });
  }, 300);
});
