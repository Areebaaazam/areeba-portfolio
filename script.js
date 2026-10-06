/* ══════════════════════════════════════════════════════════
   AREEBA AZAM PORTFOLIO — script.js
   ══════════════════════════════════════════════════════════ */

/* ── Loader ─────────────────────────────────────────────── */
const loader     = document.getElementById('loader');
const loaderFill = document.getElementById('loader-fill');

window.addEventListener('DOMContentLoaded', () => {
  loaderFill.style.width = '100%';
  setTimeout(() => {
    loader.classList.add('done');
    document.body.style.overflow = '';
    initAll();
  }, 1200);
});

document.body.style.overflow = 'hidden';

function initAll() {
  initCursor();
  initNav();
  initHeroCanvas();
  initOrbitTags();
  initTerminal();
  initCounters();
  initReveal();
  initCardGlow();
  initAchievementHover();
  initLangBars();
  initSmoothScroll();
}

/* ── Custom Cursor ──────────────────────────────────────── */
function initCursor() {
  if (window.innerWidth <= 768) return;
  const cursor   = document.getElementById('cursor');
  const follower = document.getElementById('cursor-follower');
  let fx = 0, fy = 0, mx = 0, my = 0;

  document.addEventListener('mousemove', e => {
    mx = e.clientX; my = e.clientY;
    cursor.style.left = mx + 'px';
    cursor.style.top  = my + 'px';
  });

  function followCursor() {
    fx += (mx - fx) * 0.1;
    fy += (my - fy) * 0.1;
    follower.style.left = fx + 'px';
    follower.style.top  = fy + 'px';
    requestAnimationFrame(followCursor);
  }
  followCursor();
}

/* ── Nav ────────────────────────────────────────────────── */
function initNav() {
  const nav      = document.getElementById('main-nav');
  const links    = document.querySelectorAll('.nav-link');
  const sections = document.querySelectorAll('section[id]');
  const burger   = document.getElementById('hamburger');
  const menu     = document.getElementById('mobile-menu');

  window.addEventListener('scroll', () => {
    nav.classList.toggle('scrolled', window.scrollY > 40);

    let current = '';
    sections.forEach(s => {
      if (window.scrollY >= s.offsetTop - 120) current = s.id;
    });
    links.forEach(l => {
      l.classList.remove('active');
      if (l.getAttribute('href') === '#' + current) l.classList.add('active');
    });
  }, { passive: true });

  burger.addEventListener('click', () => {
    const open = menu.classList.toggle('open');
    burger.classList.toggle('open', open);
  });
  document.querySelectorAll('.mobile-link').forEach(l => {
    l.addEventListener('click', () => {
      menu.classList.remove('open');
      burger.classList.remove('open');
    });
  });
}

/* ── Hero Canvas — particle network ────────────────────── */
function initHeroCanvas() {
  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W, H, particles = [], mouse = { x: -999, y: -999 };

  function resize() {
    W = canvas.width  = canvas.offsetWidth;
    H = canvas.height = canvas.offsetHeight;
  }
  resize();
  window.addEventListener('resize', () => { resize(); spawnParticles(); });

  canvas.addEventListener('mousemove', e => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
  });

  class Particle {
    constructor() { this.reset(); }
    reset() {
      this.x = Math.random() * W;
      this.y = Math.random() * H;
      this.vx = (Math.random() - .5) * .5;
      this.vy = (Math.random() - .5) * .5;
      this.r  = Math.random() * 1.5 + .5;
      this.alpha = Math.random() * .4 + .1;
    }
    update() {
      this.x += this.vx; this.y += this.vy;
      if (this.x < 0 || this.x > W) this.vx *= -1;
      if (this.y < 0 || this.y > H) this.vy *= -1;

      // mouse repel
      const dx = this.x - mouse.x, dy = this.y - mouse.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 100) {
        const force = (100 - dist) / 100 * .8;
        this.vx += (dx / dist) * force;
        this.vy += (dy / dist) * force;
      }
      this.vx *= .998; this.vy *= .998;
    }
    draw() {
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(124,106,247,${this.alpha})`;
      ctx.fill();
    }
  }

  function spawnParticles() {
    const count = Math.floor((W * H) / 14000);
    particles = Array.from({ length: count }, () => new Particle());
  }
  spawnParticles();

  function connectParticles() {
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const d  = Math.sqrt(dx*dx + dy*dy);
        if (d < 120) {
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = `rgba(124,106,247,${(1 - d/120) * .15})`;
          ctx.lineWidth = .6;
          ctx.stroke();
        }
      }
    }
  }

  function loop() {
    ctx.clearRect(0, 0, W, H);
    particles.forEach(p => { p.update(); p.draw(); });
    connectParticles();
    requestAnimationFrame(loop);
  }
  loop();
}

/* ── Orbit Tags ─────────────────────────────────────────── */
function initOrbitTags() {
  const ring = document.querySelector('.profile-ring');
  const tags = document.querySelectorAll('.orbit-tag');
  if (!ring || !tags.length) return;

  const RADIUS = 155;           // px from center
  const SPEED  = 0.0004;        // radians per ms
  const count  = tags.length;
  let   start  = null;

  // evenly space tags around the circle
  const offsets = Array.from(tags).map((_, i) => (i / count) * Math.PI * 2);

  function frame(ts) {
    if (!start) start = ts;
    const angle = (ts - start) * SPEED;

    tags.forEach((tag, i) => {
      const a = angle + offsets[i];
      const x = Math.cos(a) * RADIUS;   // px relative to center
      const y = Math.sin(a) * RADIUS;
      // top/left are 50%/50% (center of ring); translate moves from there
      tag.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
    });

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

/* ── Terminal Typewriter ────────────────────────────────── */
function initTerminal() {
  const cmdEl = document.getElementById('t-cmd');
  const outEl = document.getElementById('t-output');
  if (!cmdEl || !outEl) return;

  const sequence = [
    {
      cmd: 'trustlens analyze "You won $1,000,000!"',
      delay: 800,
      output: [
        { html: '<span class="t-key">risk_level</span>: <span class="t-warn">⚠ HIGH (0.94)</span>', d: 200 },
        { html: '<span class="t-key">flags</span>: <span class="t-val">["urgency", "prize_claim", "no_sender"]</span>', d: 300 },
        { html: '<span class="t-key">red_flags</span>: <span class="t-val">3 detected</span>', d: 400 },
        { html: '<span class="t-key">action</span>: <span class="t-info">DO NOT click any links</span>', d: 500 },
        { html: '<span class="t-key">evidence</span>: <span class="t-val">"Lottery scam pattern match 94%"</span>', d: 600 },
        { html: '<span class="t-key">roast</span>: <span class="t-warn">"Sir, even spam filters pity you."</span> 🔥', d: 800 },
        { html: '<span class="t-info">✓ Analysis complete — stay safe!</span>', d: 1000 },
      ]
    }
  ];

  let charIndex = 0;
  const cmd = sequence[0].cmd;
  const cursor = document.querySelector('.t-cursor');

  function typeCmd() {
    if (charIndex < cmd.length) {
      cmdEl.textContent += cmd[charIndex++];
      setTimeout(typeCmd, 45 + Math.random() * 30);
    } else {
      cursor.style.display = 'none';
      setTimeout(showOutput, 400);
    }
  }

  function showOutput() {
    sequence[0].output.forEach((line, i) => {
      setTimeout(() => {
        const div = document.createElement('div');
        div.innerHTML = line.html;
        div.style.opacity = '0';
        div.style.transform = 'translateX(-8px)';
        div.style.transition = 'opacity .3s, transform .3s';
        outEl.appendChild(div);
        requestAnimationFrame(() => {
          div.style.opacity = '1';
          div.style.transform = 'none';
        });
      }, line.d);
    });

    // restart after 6s
    setTimeout(() => {
      cmdEl.textContent = '';
      outEl.innerHTML = '';
      cursor.style.display = 'inline';
      charIndex = 0;
      typeCmd();
    }, 7000);
  }

  // start when terminal is visible
  const obs = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
      setTimeout(typeCmd, 600);
      obs.disconnect();
    }
  }, { threshold: .3 });

  const terminal = document.querySelector('.terminal');
  if (terminal) obs.observe(terminal);
}

/* ── Counter Animation ──────────────────────────────────── */
function initCounters() {
  const nums = document.querySelectorAll('.stat-num[data-count]');

  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const el  = e.target;
      const end = parseInt(el.dataset.count);
      let current = 0;
      const step = end / 40;
      const timer = setInterval(() => {
        current = Math.min(current + step, end);
        el.textContent = Math.floor(current);
        if (current >= end) { el.textContent = end; clearInterval(timer); }
      }, 30);
      obs.unobserve(el);
    });
  }, { threshold: .5 });

  nums.forEach(n => obs.observe(n));
}

/* ── Scroll Reveal ──────────────────────────────────────── */
function initReveal() {
  const els = document.querySelectorAll('.reveal-up');

  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const delay = parseInt(e.target.dataset.delay || 0);
      setTimeout(() => e.target.classList.add('visible'), delay);
      obs.unobserve(e.target);
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  els.forEach(el => obs.observe(el));
}

/* ── Card glow on mouse move ────────────────────────────── */
function initCardGlow() {
  document.querySelectorAll('.proj-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', ((e.clientX - rect.left) / rect.width * 100) + '%');
      card.style.setProperty('--my', ((e.clientY - rect.top)  / rect.height * 100) + '%');
    });
  });
}

/* ── Achievement card tilt ──────────────────────────────── */
function initAchievementHover() {
  document.querySelectorAll('.ach-tile[data-hover]').forEach(tile => {
    tile.addEventListener('mousemove', e => {
      const rect = tile.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width  - .5;
      const y = (e.clientY - rect.top)  / rect.height - .5;
      tile.style.transform = `scale(1.02) translateY(-4px) rotateX(${-y*8}deg) rotateY(${x*8}deg)`;
    });
    tile.addEventListener('mouseleave', () => {
      tile.style.transform = '';
    });
  });
}

/* ── Language bars animate in ───────────────────────────── */
function initLangBars() {
  const bars = document.querySelectorAll('.lb-fill');
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('animated');
        obs.unobserve(e.target);
      }
    });
  }, { threshold: .3 });
  bars.forEach(b => obs.observe(b));
}

/* ── Smooth scroll with nav offset ─────────────────────── */
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 76;
      window.scrollTo({ top, behavior: 'smooth' });
    });
  });
}
