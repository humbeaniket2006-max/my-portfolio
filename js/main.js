import { renderMarquees } from './marquee.js';
import { renderJourney } from './journey.js';
import { renderSkills } from './skills.js';
import { renderAwards } from './awards.js';
import { renderContact } from './contact.js';
import { initProjectModal } from './project-modal.js';
import { initProjectGallery } from './project-gallery.js';
import { addProjectSchema } from './project-schema.js';
import { initToolTilt } from './tool-tilt.js';
import { initMobileNav, initNavScrollState } from './nav.js';
import { runPreloader } from './preloader.js';
import { initHeroParallax } from './hero-parallax.js';
import { initReveals } from './reveals.js';
import { initAboutStats } from './about-stats.js';
import { initHeroSound } from './hero-sound.js';

renderMarquees();
renderJourney();
renderSkills();
renderAwards();
renderContact();

initProjectModal();
initProjectGallery();
addProjectSchema();
initToolTilt();
initMobileNav();

runPreloader(() => {
  initNavScrollState();
  initHeroParallax();
  initReveals();
  initAboutStats();
  initHeroSound();
  document.getElementById('footer-year').textContent = '© ' + new Date().getFullYear() + ' Aniket Humbe';
});
