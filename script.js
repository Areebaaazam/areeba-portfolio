/* ─────────────────────────────────────────────────────────
   AREEBA AZAM PORTFOLIO — script.js
   ───────────────────────────────────────────────────────── */

/* ── Active nav on scroll ───────────────────────────────── */
const nav       = document.getElementById('main-nav');
const navLinks  = document.querySelectorAll('.nav-link');
const sections  = document.querySelectorAll('section[id], header[id]');

function updateNav() {
  // scrolled class for shadow
  nav.classList.toggle('scrolled', window.scrollY > 20);

  // active link
  let current = '';
  sections.forEach(sec => {
    if (window.scrollY >= sec.offsetTop - 100) current = sec.id;
  });
  navLinks.forEach(link => {
    link.classList.remove('active');
    if (link.getAttribute('href') === '#' + current) link.classList.add('active');
  });
}

window.addEventListener('scroll', updateNav, { passive: true });
updateNav();

/* ── Hamburger ───────────────────────────────────────────── */
const hamburger  = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobile-menu');

hamburger.addEventListener('click', () => {
  const open = mobileMenu.classList.toggle('open');
  hamburger.classList.toggle('open', open);
  hamburger.setAttribute('aria-expanded', open);
});

// close on link click
document.querySelectorAll('.mobile-link').forEach(link => {
  link.addEventListener('click', () => {
    mobileMenu.classList.remove('open');
    hamburger.classList.remove('open');
  });
});

/* ── Scroll reveal ───────────────────────────────────────── */
const revealEls = document.querySelectorAll(
  '.project-card, .research-card, .ach-card, .hero-badge, .side-card, .contact-item, .lang-item'
);

revealEls.forEach(el => el.classList.add('reveal'));

const observer = new IntersectionObserver(
  entries => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        // stagger within the same parent grid
        const siblings = Array.from(entry.target.parentElement.children);
        const delay    = siblings.indexOf(entry.target) * 80;
        setTimeout(() => entry.target.classList.add('visible'), delay);
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);

revealEls.forEach(el => observer.observe(el));

/* ── Smooth anchor scroll (offset for fixed nav) ────────── */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', e => {
    const target = document.querySelector(anchor.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    const top = target.getBoundingClientRect().top + window.scrollY - 72;
    window.scrollTo({ top, behavior: 'smooth' });
  });
});

/* ── Year in footer (keep it current) ───────────────────── */
const yearEls = document.querySelectorAll('.footer-year');
yearEls.forEach(el => { el.textContent = new Date().getFullYear(); });
