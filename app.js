const GITHUB_USER = 'nabeelmusthafawork';
const PLATFORM_LABELS = { android: 'Android', windows: 'Windows', linux: 'Linux' };

const REPO_ART = {
  visionmodelreplacer: { img: 'assets/showcase-vision.jpg', tag: 'AI Vision' },
  'flagvault-machines': { img: 'assets/showcase-tools.jpg', tag: 'OVA Releases' },
  'veridian-wasteline-ctf': { img: 'assets/showcase-vault.jpg', tag: 'CTF Lab' },
  filesync: { img: 'assets/showcase-filesync.jpg', tag: 'File Sync' },
};

const state = {
  apps: [],
  repos: [],
  platform: 'all',
  appQuery: '',
  repoQuery: '',
  detectedOS: detectOS(),
  lenis: null,
  heroTl: null,
};

function detectOS() {
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('android')) return 'android';
  if (ua.includes('win')) return 'windows';
  if (ua.includes('linux')) return 'linux';
  return null;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function initials(name) {
  return (name || 'NM').replace(/[-_]+/g, ' ').split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();
}

/* Helper: wrap element children into masked spans when SplitText is absent */
function wrapLineMasks(el, cls = 'split-line-mask') {
  if (typeof window.SplitText !== 'undefined') {
    const st = new window.SplitText(el, { type: 'lines' });
    st.lines.forEach((line) => {
      const m = document.createElement('span');
      m.className = cls;
      line.parentNode.insertBefore(m, line);
      m.appendChild(line);
      line.style.display = 'block';
    });
    return st.lines;
  }
  const m = document.createElement('span');
  m.className = cls;
  while (el.firstChild) m.appendChild(el.firstChild);
  el.appendChild(m);
  return [m];
}

/* Helper: split link text into bouncy chars */
function splitChars(el) {
  if (el.dataset.charsSplit) return [...el.querySelectorAll('.bounce-char')];
  const txt = el.textContent;
  el.textContent = '';
  const chars = [];
  for (const ch of txt) {
    const s = document.createElement('span');
    s.className = 'bounce-char';
    s.textContent = ch === ' ' ? '\u00A0' : ch;
    el.appendChild(s);
    chars.push(s);
  }
  el.dataset.charsSplit = '1';
  return chars;
}

/* =========================
   REUSABLE CURVED ARC CAROUSEL CONTROLLER
   ========================= */
function createArcController({ viewport, prevBtn, nextBtn, counterEl, cardSelector, isRepo = false, onActivate }) {
  let cards = [];
  let index = 0;       // continuous float index for smooth drag & lerp
  let targetIndex = 0; // snapped integer target
  let dragging = false;
  let dragStartX = 0;
  let dragStartIdx = 0;
  let movedPx = 0;
  let rafId = null;

  const clampIdx = (v) => {
    if (!cards.length) return 0;
    return Math.max(0, Math.min(cards.length - 1, v));
  };

  function updateCounter() {
    if (!counterEl) return;
    if (!cards.length) { counterEl.textContent = '00 / 00'; return; }
    const cur = String(Math.round(clampIdx(targetIndex)) + 1).padStart(2, '0');
    const tot = String(cards.length).padStart(2, '0');
    counterEl.textContent = `${cur} / ${tot}`;
  }

  function layout() {
    const mobile = window.innerWidth < 768;
    const spacingX = isRepo ? (mobile ? 280 : 395) : (mobile ? 265 : 355);
    const arcDrop = isRepo ? (mobile ? 32 : 42) : (mobile ? 38 : 52);
    const rotStep = isRepo ? 7.5 : 8.5;

    cards.forEach((card, i) => {
      const offset = i - index;
      const absOff = Math.abs(offset);
      const x = offset * spacingX;
      // Convex circular arc drop + tilt
      const y = absOff * absOff * arcDrop;
      const rot = offset * rotStep;
      const scale = Math.max(0.76, 1.03 - absOff * 0.11);
      const opacity = absOff > 2.8 ? 0 : Math.max(0.28, 1 - absOff * 0.24);
      const zIndex = Math.round(100 - absOff * 10);

      card.style.zIndex = String(zIndex);
      card.style.opacity = String(opacity);
      card.style.pointerEvents = absOff > 2.4 ? 'none' : 'auto';
      card.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${rot}deg) scale(${scale})`;
      card.classList.toggle('is-active', absOff < 0.35);
    });
  }

  function tick() {
    if (!dragging) {
      index += (targetIndex - index) * 0.14;
      if (Math.abs(targetIndex - index) < 0.001) {
        index = targetIndex;
      }
    }
    layout();
    if (!dragging && index === targetIndex) {
      rafId = null;
      return;
    }
    rafId = requestAnimationFrame(tick);
  }

  function kick() {
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  function goTo(i) {
    targetIndex = clampIdx(i);
    updateCounter();
    kick();
  }

  function refresh() {
    cards = [...viewport.querySelectorAll(cardSelector)];
    index = Math.min(index, Math.max(0, cards.length - 1));
    targetIndex = Math.min(targetIndex, Math.max(0, cards.length - 1));
    // Start nicely centered when multiple cards exist
    if (cards.length >= 3 && index === 0 && !viewport.dataset.arcInited) {
      index = 1;
      targetIndex = 1;
      viewport.dataset.arcInited = '1';
    }
    updateCounter();
    layout();
    kick();
  }

  function resetToStart() {
    cards = [...viewport.querySelectorAll(cardSelector)];
    const startIdx = cards.length >= 3 ? 1 : 0;
    index = startIdx;
    targetIndex = startIdx;
    updateCounter();
    layout();
    kick();
  }

  // Pointer drag / touch swipe
  viewport.addEventListener('pointerdown', (e) => {
    if (!cards.length) return;
    dragging = true;
    movedPx = 0;
    dragStartX = e.clientX;
    dragStartIdx = index;
    viewport.classList.add('is-dragging');
    kick();
  });

  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - dragStartX;
    movedPx = Math.max(movedPx, Math.abs(dx));
    const unit = window.innerWidth < 768 ? 250 : 340;
    const raw = dragStartIdx - dx / unit;
    // Gentle rubber-band overscroll at ends
    if (raw < 0) index = raw * 0.25;
    else if (raw > cards.length - 1) index = cards.length - 1 + (raw - (cards.length - 1)) * 0.25;
    else index = raw;
  });

  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    viewport.classList.remove('is-dragging');
    goTo(Math.round(index));
  };
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('pointercancel', endDrag);

  // Horizontal wheel/trackpad gesture support
  viewport.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 6) {
      e.preventDefault();
      targetIndex = clampIdx(targetIndex + (e.deltaX > 0 ? 1 : -1));
      updateCounter();
      kick();
    }
  }, { passive: false });

  // Card click: side card swings to center; center card follows link or calls onActivate
  viewport.addEventListener('click', (e) => {
    if (movedPx > 8) { e.preventDefault(); return; }
    const card = e.target.closest(cardSelector);
    if (!card) return;
    const i = cards.indexOf(card);
    if (i < 0) return;
    if (Math.round(targetIndex) !== i) {
      e.preventDefault();
      goTo(i);
      return;
    }
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    if (onActivate) {
      e.preventDefault();
      onActivate(card);
    }
  });

  if (prevBtn) prevBtn.addEventListener('click', () => goTo(targetIndex - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => goTo(targetIndex + 1));
  window.addEventListener('resize', layout);

  return { refresh, resetToStart, goTo };
}

const PLAIN_REPO_COPY = {
  visionmodelreplacer: {
    title: 'Vision Model Replacer',
    desc: 'Lets an AI model with no vision capability see, control, and interact with your desktop or laptop screen. It turns screenshots into plain readable text with exact positions, then performs real clicks and typing locally on your computer without needing a GPU or cloud service.',
    img: 'assets/showcase-vision.jpg',
  },
  'flagvault-machines': {
    title: 'Practice Lab Machines',
    desc: 'Stores ready-to-download practice security lab machines split into easy download parts so you can grab them directly without waiting on slow mirrors or bloated installers.',
    img: 'assets/showcase-tools.jpg',
  },
  'veridian-wasteline-ctf': {
    title: 'Veridian Security Lab',
    desc: 'A self-contained two-layer security puzzle lab you import once into VirtualBox. It packs a second hidden machine inside the first, four flags to capture, and a plain step-by-step walkthrough PDF.',
    img: 'assets/showcase-vault.jpg',
  },
  filesync: {
    title: 'File Sync',
    desc: 'A shared folder that automatically stays in sync across all your devices on the same Wi-Fi. It finds your other devices by itself, watches for changes, and gives you a simple live page to see what synced.',
    img: 'assets/showcase-filesync.jpg',
  },
};

/* =========================
   WEAR OS ROTARY 3-ITEM DIAL CONTROLLER
   ========================= */
function createDialController({ viewport, ticksEl, onActivate }) {
  let items = [];
  let ticks = [];
  let index = 0;
  let targetIndex = 0;
  let dragging = false;
  let startY = 0;
  let startIdx = 0;
  let moved = 0;
  let rafId = null;

  const clamp = (v) => (!items.length ? 0 : Math.max(0, Math.min(items.length - 1, v)));

  function updateTicks() {
    if (!ticksEl) return;
    const active = Math.round(clamp(targetIndex));
    ticks.forEach((t, i) => {
      const isAct = i === active;
      t.classList.toggle('active', isAct);
      t.setAttribute('aria-selected', String(isAct));
    });
  }

  function renderTicks() {
    if (!ticksEl) return;
    ticksEl.innerHTML = items
      .map((_, i) => `<button type="button" class="dial-tick" role="tab" aria-label="Show item ${i + 1}" data-tick="${i}"></button>`)
      .join('');
    ticks = [...ticksEl.querySelectorAll('.dial-tick')];
    ticks.forEach((t) => {
      t.addEventListener('click', () => goTo(Number(t.dataset.tick)));
    });
    updateTicks();
  }

  function layout() {
    const mobile = window.innerWidth < 768;
    const stepY = mobile ? 162 : 242;
    const bulgeX = mobile ? 14 : 36;

    items.forEach((el, i) => {
      const offset = i - index;
      const abs = Math.abs(offset);
      // Right-side focus point: active item pulls furthest LEFT; neighbors tuck RIGHT toward focus point!
      const x = -bulgeX * Math.max(0, 1 - abs * abs * 0.9);
      const y = offset * stepY;
      const scale = Math.max(0.8, 1 - abs * 0.14);
      // Exactly 3 visible at a time (offset -1, 0, +1)
      let opacity = 0;
      if (abs <= 1) opacity = 1 - abs * 0.48;
      else if (abs < 1.65) opacity = Math.max(0, (1.65 - abs) / 0.65 * 0.52);

      el.style.zIndex = String(Math.round(50 - abs * 10));
      el.style.opacity = String(opacity);
      el.style.pointerEvents = abs < 1.35 ? 'auto' : 'none';
      el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
      el.classList.toggle('is-active', abs < 0.35);
    });
  }

  function tick() {
    if (!dragging) {
      index += (targetIndex - index) * 0.16;
      if (Math.abs(targetIndex - index) < 0.001) index = targetIndex;
    }
    layout();
    if (!dragging && index === targetIndex) { rafId = null; return; }
    rafId = requestAnimationFrame(tick);
  }

  function kick() {
    if (!rafId) rafId = requestAnimationFrame(tick);
  }

  function goTo(i) {
    targetIndex = clamp(i);
    updateTicks();
    kick();
  }

  function reset() {
    items = [...viewport.querySelectorAll('.dial-item')];
    const start = items.length >= 3 ? 1 : 0;
    index = start;
    targetIndex = start;
    renderTicks();
    layout();
    kick();
  }

  viewport.addEventListener('pointerdown', (e) => {
    if (!items.length) return;
    dragging = true;
    moved = 0;
    startY = e.clientY;
    startIdx = index;
    viewport.classList.add('is-dragging');
    kick();
  });

  window.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const dy = e.clientY - startY;
    moved = Math.max(moved, Math.abs(dy));
    const raw = startIdx - dy / 86;
    if (raw < 0) index = raw * 0.25;
    else if (raw > items.length - 1) index = items.length - 1 + (raw - (items.length - 1)) * 0.25;
    else index = raw;
  });

  const end = () => {
    if (!dragging) return;
    dragging = false;
    viewport.classList.remove('is-dragging');
    goTo(Math.round(index));
  };
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);

  // Wheel rotates the dial unless already at edge (lets page scroll smoothly past!)
  viewport.addEventListener('wheel', (e) => {
    if (!items.length) return;
    const dir = e.deltaY > 0 ? 1 : -1;
    const next = clamp(targetIndex + dir);
    if (next !== targetIndex) {
      e.preventDefault();
      e.stopPropagation();
      goTo(next);
    }
  }, { passive: false });

  viewport.addEventListener('click', (e) => {
    if (moved > 8) { e.preventDefault(); return; }
    const el = e.target.closest('.dial-item');
    if (!el) return;
    const i = items.indexOf(el);
    if (i < 0) return;
    if (Math.round(targetIndex) !== i) {
      e.preventDefault();
      goTo(i);
      return;
    }
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return;
    if (onActivate) {
      e.preventDefault();
      onActivate(el);
    }
  });

  window.addEventListener('resize', layout);

  return { reset, goTo };
}

let featuredArc = null;
let appsDial = null;
let reposDial = null;

/* =========================
   1. RENDER FEATURED ARC + PLAIN-ENGLISH WATCH LISTINGS
   ========================= */
function renderFeatured() {
  const grid = document.getElementById('featured-grid');
  if (!grid) return;

  if (!state.apps.length) {
    grid.innerHTML = `<div class="arc-empty">Featured picks coming soon.</div>`;
    if (featuredArc) featuredArc.resetToStart();
    return;
  }

  grid.innerHTML = state.apps
    .map((app) => {
      return `
        <a class="arc-card" href="app.html?id=${encodeURIComponent(app.slug)}" data-app-slug="${escapeHtml(app.slug)}" draggable="false" aria-label="View ${escapeHtml(app.name)}">
          <article class="project-card">
            <div class="project-art">
              <img src="${escapeHtml(app.cover || 'assets/app-ember.svg')}" alt="${escapeHtml(app.name)}" draggable="false" />
              <span class="project-badge-top">${escapeHtml(app.category || 'Featured')}</span>
            </div>
            <div class="project-detail">
              <div class="project-meta-left">
                <div class="project-icon" aria-hidden="true">${escapeHtml(initials(app.name))}</div>
                <div style="min-width:0">
                  <h3 class="project-name">${escapeHtml(app.name)}</h3>
                  <p class="project-summary">${escapeHtml(app.summary || '')}</p>
                </div>
              </div>
              <div class="project-arrow" aria-hidden="true">
                <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M4 12L12 4M6 4h6v6" />
                </svg>
              </div>
            </div>
          </article>
        </a>
      `;
    })
    .join('');

  if (featuredArc) featuredArc.resetToStart();
}

function renderApps() {
  const list = document.getElementById('apps-list');
  document.getElementById('apps-count').textContent = String(state.apps.length).padStart(2, '0');
  const q = state.appQuery.trim().toLowerCase();

  const filtered = state.apps.filter((app) => {
    const platforms = (app.downloads || []).map((d) => d.platform);
    const matchPlatform = state.platform === 'all' || platforms.includes(state.platform);
    const hay = `${app.name} ${app.category || ''} ${app.summary || ''} ${app.description || ''}`.toLowerCase();
    return matchPlatform && (!q || hay.includes(q));
  });

  if (filtered.length === 0) {
    const label = state.platform === 'all' ? 'apps' : `${PLATFORM_LABELS[state.platform] || state.platform} apps`;
    list.innerHTML = `<div class="watch-empty">No ${escapeHtml(label)} yet.</div>`;
    return;
  }

  list.innerHTML = filtered
    .map(
      (app) => `
      <a class="dial-item" href="app.html?id=${encodeURIComponent(app.slug)}" data-app-slug="${escapeHtml(app.slug)}" draggable="false" aria-label="View ${escapeHtml(app.name)}">
        <div class="dial-thumb"><img src="${escapeHtml(app.cover || 'assets/app-ember.svg')}" alt="${escapeHtml(app.name)}" draggable="false" /></div>
        <div class="dial-copy">
          <h3 class="dial-title">${escapeHtml(app.name)}</h3>
          <p class="dial-desc">${escapeHtml(app.description || app.summary || '')}</p>
        </div>
        <div class="dial-arrow" aria-hidden="true">
          <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 12L12 4M6 4h6v6" />
          </svg>
        </div>
      </a>`
    )
    .join('');
  if (appsDial) appsDial.reset();
}

function renderRepos() {
  const list = document.getElementById('repos-list');
  document.getElementById('repos-count').textContent = String(state.repos.length).padStart(2, '0');
  const q = state.repoQuery.trim().toLowerCase();

  const filtered = state.repos.filter((repo) => {
    const plain = PLAIN_REPO_COPY[repo.name];
    const hay = `${plain?.title || repo.name} ${plain?.desc || repo.description || ''}`.toLowerCase();
    return !q || hay.includes(q);
  });

  if (filtered.length === 0) {
    list.innerHTML = `<div class="watch-empty">No matching projects.</div>`;
    return;
  }

  list.innerHTML = filtered
    .map((repo) => {
      const plain = PLAIN_REPO_COPY[repo.name];
      const title = plain?.title || repo.name.replace(/[-_]+/g, ' ');
      const desc = plain?.desc || repo.description || 'A public project shared on GitHub.';
      const img = plain?.img || REPO_ART[repo.name]?.img || 'assets/showcase-tools.jpg';
      return `
        <a class="dial-item" href="project.html?repo=${encodeURIComponent(repo.name)}" data-repo-name="${escapeHtml(repo.name)}" draggable="false" aria-label="View ${escapeHtml(title)}">
          <div class="dial-thumb"><img src="${escapeHtml(img)}" alt="${escapeHtml(title)}" draggable="false" /></div>
          <div class="dial-copy">
            <h3 class="dial-title">${escapeHtml(title)}</h3>
            <p class="dial-desc">${escapeHtml(desc)}</p>
          </div>
          <div class="dial-arrow" aria-hidden="true">
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 12L12 4M6 4h6v6" />
            </svg>
          </div>
        </a>`;
    })
    .join('');
  if (reposDial) reposDial.reset();
}

function renderContextualReel() {}

/* =========================
   3. EXACT TWO26 GSAP ANIMATION MODULES
   ========================= */

/* A. Dual-Stroke Curtain Loader -> Releases Hero */
function initPageLoader(onReady) {
  const loader = document.getElementById('loader');
  const word = document.getElementById('loader-word');
  const orange = document.getElementById('loader-orange');
  const pink = document.getElementById('loader-pink');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const seen = sessionStorage.getItem('nm_loader_seen') === '1';

  if (!loader || reduced || seen || typeof window.gsap === 'undefined') {
    if (loader) loader.style.display = 'none';
    onReady();
    return;
  }

  sessionStorage.setItem('nm_loader_seen', '1');
  const g = window.gsap;
  const hasDraw = typeof window.DrawSVGPlugin !== 'undefined';
  if (hasDraw) g.set([orange, pink], { drawSVG: '0% 100%', strokeWidth: 3000 });
  g.set(word, { scale: 0.7, opacity: 0 });

  const tl = g.timeline({
    onComplete: () => {
      loader.style.display = 'none';
      if (typeof window.ScrollTrigger !== 'undefined') window.ScrollTrigger.refresh();
    },
  });

  tl.to(word, { scale: 1, opacity: 1, duration: 0.45, ease: 'back.out(2.8)' })
    .to({}, { duration: 0.16 })
    .add('sweep')
    .to(pink, hasDraw
      ? { drawSVG: '50% 100%', strokeWidth: 1000, y: 1800, x: 900, duration: 0.65, ease: 'power2.inOut' }
      : { opacity: 0, y: 400, duration: 0.5, ease: 'power2.inOut' }, 'sweep')
    .to(word, { opacity: 0, scale: 0.9, duration: 0.18, ease: 'power1.out' }, 'sweep+=0.12')
    .to(orange, hasDraw
      ? { drawSVG: '50% 100%', strokeWidth: 1000, y: 1800, x: -900, duration: 0.65, ease: 'power2.inOut' }
      : { opacity: 0, y: -400, duration: 0.5, ease: 'power2.inOut' }, 'sweep+=0.16')
    .call(onReady, [], 'sweep+=0.35');
}

/* B. Navbar Pill Scribble Draw Hover */
function initNavbarBtns() {
  if (typeof window.gsap === 'undefined') return;
  const g = window.gsap;
  const hasDraw = typeof window.DrawSVGPlugin !== 'undefined';
  document.querySelectorAll('.nav-pill').forEach((btn) => {
    const path = btn.querySelector('.pill-scribble path');
    if (!path) return;
    if (hasDraw) {
      g.set(path, { drawSVG: '0%', strokeWidth: 0 });
      const tl = g.timeline({ paused: true }).to(path, {
        drawSVG: '100%', strokeWidth: 24, duration: 0.5, ease: 'power1.inOut',
      });
      btn.addEventListener('mouseenter', () => tl.timeScale(1).play());
      btn.addEventListener('mouseleave', () => tl.timeScale(1.4).reverse());
    }
  });
}

/* C. Magnetic CTA Buttons + Looping Arrow Tilt + Elastic Snap */
function initCTAButtons() {
  if (typeof window.gsap === 'undefined') return;
  const g = window.gsap;
  document.querySelectorAll('.cta-btn').forEach((btn) => {
    const fill = btn.querySelector('.cta-hover-fill');
    const text = btn.querySelector('.cta-text');
    const arrow = btn.querySelector('.cta-arrow');
    let arrowLoop = null;
    let curX = 0, curY = 0;

    btn.addEventListener('mouseenter', () => {
      if (fill) g.to(fill, { scale: 12, duration: 0.55, ease: 'power2.out', overwrite: 'auto' });
      if (arrow) {
        g.set(arrow, { transformOrigin: 'center center' });
        arrowLoop = g.timeline({ repeat: -1, repeatDelay: 0.2 })
          .to(arrow, { rotation: -25, duration: 0.22, ease: 'power2.out' })
          .to(arrow, { rotation: 0, duration: 0.4, ease: 'back.out(2.5)' });
      }
    });

    btn.addEventListener('mousemove', (e) => {
      const r = btn.getBoundingClientRect();
      const ox = r.left - curX + r.width / 2;
      const oy = r.top - curY + r.height / 2;
      const dx = e.clientX - ox;
      const dy = e.clientY - oy;
      curX = dx * 0.35;
      curY = dy * 0.35;
      g.to(btn, { x: curX, y: curY, duration: 0.3, ease: 'power2.out', overwrite: 'auto' });
      g.to([text, arrow].filter(Boolean), { x: dx * 0.15, y: dy * 0.15, duration: 0.3, ease: 'power2.out', overwrite: 'auto' });
    });

    btn.addEventListener('mouseleave', () => {
      if (arrowLoop) arrowLoop.kill();
      curX = 0; curY = 0;
      if (arrow) g.to(arrow, { rotation: 0, duration: 0.35, ease: 'power2.out' });
      g.to(btn, { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1.1, 0.4)' });
      g.to([text, arrow].filter(Boolean), { x: 0, y: 0, duration: 0.8, ease: 'elastic.out(1.1, 0.4)' });
      if (fill) g.to(fill, { scale: 0, duration: 0.45, ease: 'power2.out' });
    });
  });
}

/* D. Hero Entrance (Two26 timeScale 0.75 + pills + drawSVG side strokes) */
function initHeroAnimation() {
  if (typeof window.gsap === 'undefined') return null;
  const g = window.gsap;
  const hasDraw = typeof window.DrawSVGPlugin !== 'undefined';
  const h1 = document.getElementById('hero-h1');
  const lines = wrapLineMasks(h1);
  const pills = [...document.querySelectorAll('.hero-pill')];
  const paths = [...document.querySelectorAll('.hero-draw')];

  g.set(lines, { y: '115%', opacity: 0 });
  pills.forEach((p) => {
    g.set(p, { opacity: 0, scale: 0.4, y: 20, transformOrigin: 'center center' });
    const inner = p.querySelector('.hero-pill-text');
    if (inner) g.set(inner, { y: '105%', opacity: 0 });
  });
  paths.forEach((p) => {
    if (hasDraw) g.set(p, { drawSVG: '0%', strokeWidth: 0 });
  });

  const tl = g.timeline({ paused: true }).timeScale(0.78);
  tl.to(lines, { y: '0%', opacity: 1, duration: 0.85, stagger: 0.12, ease: 'back.out(1.4)' }, 0);

  const totalLinesTime = lines.length * 0.12 + 0.5;
  pills.forEach((p, i) => {
    const start = 0.2 + (i / Math.max(1, pills.length)) * totalLinesTime * 0.7;
    tl.to(p, { opacity: 1, scale: 1, y: 0, duration: 0.55, ease: 'back.out(2.5)' }, start);
    const inner = p.querySelector('.hero-pill-text');
    if (inner) tl.to(inner, { y: '0%', opacity: 1, duration: 0.5, ease: 'back.out(1.6)' }, start + 0.15);
  });

  paths.forEach((p, i) => {
    const start = totalLinesTime * 0.35 + i * 0.15;
    if (hasDraw) {
      tl.to(p, { drawSVG: '100%', strokeWidth: 30, duration: 0.9, ease: 'power2.out' }, start);
    }
  });
  return tl;
}

/* E. Hero Curved Marquee (Right-to-Left DrawSVG + Infinite textPath) */
function initHeroMarquee() {
  if (typeof window.gsap === 'undefined') return;
  const g = window.gsap;
  const bg = document.getElementById('hero-marquee-bg');
  const tp = document.getElementById('hero-marquee-textpath');
  const unit = document.getElementById('marquee-unit');
  if (bg && typeof window.DrawSVGPlugin !== 'undefined') {
    g.fromTo(bg, { drawSVG: '100% 100%' }, { drawSVG: '0% 100%', duration: 1.3, ease: 'power2.out', delay: 0.2 });
  }
  if (tp && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const len = unit ? unit.getComputedTextLength() : 1400;
    g.to(tp, { attr: { startOffset: -len }, duration: len / 75, ease: 'none', repeat: -1 });
  }
}

/* F. Pinned Kinetic About Manifesto (Exact 3-Stage Letter Pop!) */
function initAboutPinned() {
  if (typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') return;
  const g = window.gsap;
  const section = document.querySelector('.section-about');
  const para = document.getElementById('about-statement');
  const pills = [...document.querySelectorAll('.about-pill')];
  if (!section || !para) return;

  let chars = [];
  if (typeof window.SplitText !== 'undefined') {
    const st = new window.SplitText(para, { type: 'chars, words', charsClass: 'about-char' });
    chars = st.chars;
  } else {
    chars = para.textContent.trim().split('').map((c) => {
      const s = document.createElement('span');
      s.className = 'about-char';
      s.textContent = c === ' ' ? '\u00A0' : c;
      return s;
    });
    para.textContent = '';
    chars.forEach((c) => para.appendChild(c));
  }

  g.set(chars, { color: 'rgba(255, 84, 0, 0.45)', scale: 1, rotation: 0, textShadow: '0px 0px 0px rgba(255,84,0,0)' });
  g.set(pills, { opacity: 0, scale: 0.6, y: 24 });

  const pinDist = () => (window.innerWidth < 480 ? 1100 : window.innerWidth < 992 ? 1500 : 2100);
  const tl = g.timeline({
    scrollTrigger: {
      trigger: section,
      start: 'top top',
      end: () => `+=${pinDist()}`,
      pin: section,
      pinSpacing: true,
      scrub: window.innerWidth < 992 ? 1.1 : 1.3,
      anticipatePin: 1,
      invalidateOnRefresh: true,
    },
  });

  const total = chars.length;
  chars.forEach((ch, i) => {
    const t = (i / total) * 85;
    tl.to(ch, {
      color: '#FF5400',
      scale: 1.12,
      rotation: g.utils.random(-4, 4),
      textShadow: '0.6px 0.6px 0 #FF5400, -0.6px -0.6px 0 #FF5400, 0.6px -0.6px 0 #FF5400, -0.6px 0.6px 0 #FF5400',
      duration: 3.5,
      ease: 'power1.out',
    }, t)
    .to(ch, {
      color: '#000000',
      scale: 1,
      rotation: 0,
      textShadow: '0px 0px 0px rgba(0,0,0,0)',
      duration: 3.5,
      ease: 'power1.inOut',
    }, t + 3.5);
  });

  const stops = [35, 72, 96];
  pills.forEach((pill, i) => {
    tl.to(pill, { opacity: 1, scale: 1, y: 0, duration: 6, ease: 'back.out(2)' }, stops[i] ?? 80);
  });
}

/* G. Velocity-Reactive Direction-Flipping Reel + Center-Proximity Scale */
function initShowcaseMarqueePhysics(track, itemCount) {
  if (typeof window.gsap === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const g = window.gsap;
  const wrapper = track.parentElement;
  const BASE = 2.0;
  let currentX = 0;
  let currentDir = -1;
  let targetDir = -1;
  let boost = 0;

  if (typeof window.ScrollTrigger !== 'undefined') {
    window.ScrollTrigger.create({
      trigger: document.body,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        const dir = self.direction === 1 ? -1 : 1;
        targetDir = dir;
        const vel = Math.abs(self.getVelocity() || 0);
        boost = Math.min(vel / 220, 14) * dir;
      },
    });
  }

  const cards = [...track.querySelectorAll('.reel-card')];
  g.ticker.add(() => {
    const first = cards[0];
    if (!first) return;
    const setWidth = (first.offsetWidth + 16) * itemCount;
    if (!setWidth) return;

    currentDir += (targetDir - currentDir) * 0.06;
    boost *= 0.92;
    currentX += BASE * currentDir + boost;
    while (currentX <= -setWidth) currentX += setWidth;
    while (currentX > 0) currentX -= setWidth;
    g.set(track, { x: currentX });

    // Center-proximity inverse scale (0.94 center -> 1.0 edges)
    const wr = wrapper.getBoundingClientRect();
    const center = wr.left + wr.width / 2;
    const half = wr.width * 0.45 || 400;
    cards.forEach((c) => {
      const r = c.getBoundingClientRect();
      if (r.right < -60 || r.left > wr.right + 60) return;
      const dist = Math.min(1, Math.abs(r.left + r.width / 2 - center) / half);
      g.set(c, { scale: 0.94 + 0.06 * dist });
    });
  });
}

/* H. 3D Clip-Mask Reveal + Elastic Arrow Hover on App Cards */
function initProjectCardAnimations() {
  if (typeof window.gsap === 'undefined') return;
  const g = window.gsap;
  const clips = [...document.querySelectorAll('#apps-grid .project-card-clip')];

  clips.forEach((clip, idx) => {
    const card = clip.querySelector('.project-card');
    const arrowSvg = clip.querySelector('.project-arrow svg');
    if (typeof window.ScrollTrigger !== 'undefined') {
      g.set(clip, { clipPath: 'inset(42.5% 42.5% 42.5% 42.5%)', borderRadius: '36px' });
      g.set(card, { scale: 1.4, rotationX: 22, rotationY: idx % 2 === 0 ? -14 : 14, rotation: idx % 2 === 0 ? -3 : 3, transformPerspective: 800 });

      const tl = g.timeline({
        scrollTrigger: { trigger: clip, start: 'top 88%', toggleActions: 'play none none reverse' },
      });
      tl.to(clip, { clipPath: 'inset(0% 0% 0% 0%)', borderRadius: '20px', duration: 1.15, ease: 'power3.out' }, 0)
        .to(card, { scale: 1, rotationX: 0, rotationY: 0, rotation: 0, duration: 1.15, ease: 'power3.out' }, 0);
    }

    if (arrowSvg) {
      const hoverTl = g.timeline({ paused: true })
        .to(arrowSvg, { rotation: -45, duration: 0.28, ease: 'power2.out' }, 0)
        .to(arrowSvg, { rotation: 0, duration: 0.65, ease: 'elastic.out(1.15, 0.35)' }, 0.28);
      card.addEventListener('mouseenter', () => hoverTl.timeScale(1).play(0));
      card.addEventListener('mouseleave', () => hoverTl.timeScale(1.3).reverse());
    }
  });
}

/* I. Projects-End Statement Reveal */
function initProjectsEnd() {
  if (typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') return;
  const g = window.gsap;
  const wrap = document.getElementById('projects-end');
  if (!wrap) return;
  const lines = wrapLineMasks(wrap.querySelector('.projects-end-para'));
  const pills = [...wrap.querySelectorAll('.end-pill')];
  const btn = wrap.querySelector('.cta-btn');

  g.set(lines, { y: '115%', opacity: 0 });
  g.set(pills, { opacity: 0, scale: 0.4, y: 20 });
  if (btn) g.set(btn, { opacity: 0, scale: 0.4, y: 20 });

  const tl = g.timeline({
    scrollTrigger: { trigger: wrap, start: 'top 80%', once: true },
  }).timeScale(0.78);

  tl.to(lines, { y: '0%', opacity: 1, duration: 0.85, stagger: 0.12, ease: 'back.out(1.4)' }, 0);
  pills.forEach((p, i) => tl.to(p, { opacity: 1, scale: 1, y: 0, duration: 0.55, ease: 'back.out(2.5)' }, 0.2 + i * 0.14));
  if (btn) tl.to(btn, { opacity: 1, scale: 1, y: 0, duration: 0.55, ease: 'back.out(2.5)' }, 0.65);
}

/* J. Magnetic Dual-Layer Headings */
function initMagneticHeadings() {
  if (typeof window.gsap === 'undefined') return;
  const g = window.gsap;
  document.querySelectorAll('[data-magnetic-heading]').forEach((wrap) => {
    const shadow = wrap.querySelector('.shadow-layer');
    if (!shadow) return;
    wrap.addEventListener('mousemove', (e) => {
      const r = wrap.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      const ny = ((e.clientY - r.top) / r.height - 0.5) * 2;
      g.to(shadow, { x: 5 + nx * 5, y: 5 + ny * 5, duration: 0.2, ease: 'power1.out', overwrite: 'auto' });
    });
    wrap.addEventListener('mouseleave', () => {
      g.to(shadow, { x: 5, y: 5, duration: 0.6, ease: 'elastic.out(1.1, 0.4)' });
    });
  });
}

/* K. Exact Two26 Winding Orange Path + Inline Width-Expanding Icons + Bubble Pops */
function initServicesPath() {
  if (typeof window.gsap === 'undefined' || typeof window.ScrollTrigger === 'undefined') return;
  const g = window.gsap;
  const section = document.querySelector('.section-services-body');
  if (!section) return;

  const desktopPath = document.getElementById('services-path-active');
  const mobilePath = document.getElementById('services-path-mobile-active');
  const paths = [desktopPath, mobilePath].filter(Boolean);
  const layers = [...section.querySelectorAll('.service-layer')];
  const hasDraw = typeof window.DrawSVGPlugin !== 'undefined';

  // Initial dark path state
  paths.forEach((p) => {
    if (hasDraw) {
      g.set(p, { drawSVG: '0%' });
    } else {
      const len = p.getTotalLength();
      g.set(p, { strokeDasharray: len, strokeDashoffset: len });
    }
  });

  // Measure natural width of each inline icon, then collapse to 0 so words push apart on scroll!
  const specs = layers.map((layer) => {
    const block = layer.querySelector('.service-block');
    const svgWrap = block.querySelector('.service-svg');
    const para = block.querySelector('.service-block-para-wrapper');
    let targetW = 0;
    if (svgWrap) {
      targetW = svgWrap.getBoundingClientRect().width || parseFloat(getComputedStyle(svgWrap).width) || 88;
      g.set(svgWrap, { width: 0, scale: 0, opacity: 0, overflow: 'hidden', margin: 0 });
    }
    if (para) {
      g.set(para, { scale: 0, rotation: 0, opacity: 0 });
    }
    return { svgWrap, para, targetW };
  });

  const isMobile = window.innerWidth <= 520;

  if (isMobile) {
    // Mobile: sleek thumb-scrubbed river line + crisp per-row pop-in & icon expansion
    const mp = mobilePath;
    if (mp) {
      const mTl = g.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top 78%',
          end: 'bottom 72%',
          scrub: 1.1,
          invalidateOnRefresh: true,
        },
      });
      if (hasDraw) {
        mTl.to(mp, { drawSVG: '100%', ease: 'none', duration: 1 }, 0);
      } else {
        mTl.to(mp, { strokeDashoffset: 0, ease: 'none', duration: 1 }, 0);
      }
    }

    layers.forEach((layer, idx) => {
      const block = layer.querySelector('.service-block');
      const { svgWrap, targetW } = specs[idx];
      const fromX = idx % 2 === 0 ? 36 : -36;
      const rTl = g.timeline({
        scrollTrigger: {
          trigger: layer,
          start: 'top 84%',
          toggleActions: 'play none none reverse',
        },
      });
      rTl.from(block, { x: fromX, opacity: 0, duration: 0.5, ease: 'back.out(1.8)' }, 0);
      if (svgWrap) {
        rTl.to(svgWrap, {
          width: targetW || 42,
          scale: 1,
          opacity: 1,
          duration: 0.52,
          ease: 'back.out(3.2)',
        }, 0.14);
      }
    });
    return;
  }

  const tl = g.timeline({
    scrollTrigger: {
      trigger: section,
      start: 'top 70%',
      end: 'bottom 70%',
      scrub: 1.2,
      invalidateOnRefresh: true,
    },
  });

  // Scrub desktop winding path from 0% -> 100%
  if (desktopPath) {
    if (hasDraw) {
      tl.to(desktopPath, { drawSVG: '100%', ease: 'none', duration: 1 }, 0);
    } else {
      tl.to(desktopPath, { strokeDashoffset: 0, ease: 'none', duration: 1 }, 0);
    }
  }

  // Pop each inline icon open between the two words + tilted description bubble as line reaches it
  specs.forEach(({ svgWrap, para, targetW }, idx) => {
    const point = idx / Math.max(1, specs.length - 1);
    const startTime = Math.max(0, point - 0.04);
    if (svgWrap) {
      tl.to(svgWrap, {
        width: targetW,
        scale: 1,
        opacity: 1,
        duration: 0.14,
        ease: 'back.out(3.5)',
      }, startTime);
    }
    if (para) {
      tl.to(para, {
        scale: 1,
        rotation: -5,
        opacity: 1,
        duration: 0.14,
        ease: 'back.out(3.5)',
      }, startTime + 0.02);
    }
  });
}

/* L. Two26 Rotating Card Deck + Top/Bottom Throw + quickTo Cursor Arrow */
function initDeck() {
  const shell = document.getElementById('deck-shell');
  const stack = document.getElementById('deck-stack');
  const cursor = document.getElementById('deck-cursor');
  const dotsWrap = document.getElementById('deck-dots');
  const cards = [...stack.querySelectorAll('.deck-card')];
  const angles = [-7.5, 6.8, -5.5, 8.2, -8.5, 6.2];
  const rotations = cards.map((_, i) => angles[i % angles.length]);
  let order = cards.map((_, i) => i);
  let busy = false;

  dotsWrap.innerHTML = cards.map((_, i) => `<span class="deck-dot"></span>`).join('');
  const dots = [...dotsWrap.querySelectorAll('.deck-dot')];

  function applyLayout(animate = true) {
    const g = window.gsap;
    order.forEach((cardIdx, pos) => {
      const card = cards[cardIdx];
      const rot = pos === 0 ? 0 : rotations[cardIdx];
      card.style.zIndex = String(cards.length - pos);
      if (animate && g) {
        g.to(card, { rotation: rot, yPercent: 0, duration: 0.35, ease: 'power2.out' });
      } else {
        card.style.transform = `rotate(${rot}deg)`;
      }
    });
    const activeIdx = order[0];
    dots.forEach((d, i) => {
      if (g) g.to(d, { width: i === activeIdx ? 34 : 14, opacity: i === activeIdx ? 1 : 0.35, duration: 0.35, ease: 'power2.out' });
    });
  }

  function step(dir = 1) {
    if (busy || typeof window.gsap === 'undefined') return;
    busy = true;
    const g = window.gsap;
    if (dir === 1) {
      const outIdx = order[0];
      const outCard = cards[outIdx];
      const tilt = outIdx % 2 === 0 ? 9 : -9;
      order.push(order.shift());
      g.to(cards[order[0]], { rotation: 0, duration: 0.35, ease: 'power2.out' });
      g.to(outCard, {
        yPercent: -140, rotation: rotations[outIdx] + tilt, duration: 0.38, ease: 'power2.inOut',
        onComplete: () => {
          outCard.style.zIndex = '1';
          g.to(outCard, { yPercent: 0, rotation: rotations[outIdx], duration: 0.38, ease: 'power2.out', onComplete: () => { applyLayout(true); busy = false; } });
        },
      });
    } else {
      const prevIdx = order[order.length - 1];
      const prevCard = cards[prevIdx];
      const curCard = cards[order[0]];
      const tilt = prevIdx % 2 === 0 ? 8 : -8;
      g.to(curCard, { rotation: rotations[order[0]], duration: 0.35, ease: 'power2.out' });
      g.to(prevCard, {
        yPercent: 120, rotation: rotations[prevIdx] + tilt, duration: 0.38, ease: 'power2.inOut',
        onComplete: () => {
          order.unshift(order.pop());
          prevCard.style.zIndex = String(cards.length + 10);
          g.to(prevCard, { yPercent: 0, rotation: 0, duration: 0.38, ease: 'power2.out', onComplete: () => { applyLayout(true); busy = false; } });
        },
      });
    }
  }

  applyLayout(false);

  shell.addEventListener('click', (e) => {
    const r = shell.getBoundingClientRect();
    const isTop = e.clientY - r.top < r.height / 2;
    step(isTop ? 1 : -1);
  });

  shell.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); step(1); }
  });

  // Lagged custom cursor arrow via gsap.quickTo
  if (cursor && typeof window.gsap !== 'undefined' && window.innerWidth >= 992) {
    const g = window.gsap;
    g.set(cursor, { scale: 0, opacity: 0, xPercent: -50, yPercent: -50 });
    const qx = g.quickTo(cursor, 'x', { duration: 0.15, ease: 'power2.out' });
    const qy = g.quickTo(cursor, 'y', { duration: 0.15, ease: 'power2.out' });
    shell.addEventListener('mouseenter', (e) => {
      const r = shell.getBoundingClientRect();
      g.set(cursor, { x: e.clientX, y: e.clientY, rotation: e.clientY - r.top < r.height / 2 ? 0 : 180 });
      g.to(cursor, { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(2)' });
    });
    shell.addEventListener('mousemove', (e) => {
      qx(e.clientX); qy(e.clientY);
      const r = shell.getBoundingClientRect();
      g.to(cursor, { rotation: e.clientY - r.top < r.height / 2 ? 0 : 180, duration: 0.25, ease: 'power2.out' });
    });
    shell.addEventListener('mouseleave', () => g.to(cursor, { scale: 0, opacity: 0, duration: 0.2, ease: 'power2.in' }));
  }
}

/* M. Exact Two26 FAQ Width-Morph Accordion */
function initFaqAccordion() {
  const items = [...document.querySelectorAll('.faq-item')];
  let active = null;
  const g = window.gsap;

  function openItem(item, instant = false) {
    const q = item.querySelector('.question-bubble');
    const btm = item.querySelector('.faq-btm');
    const av = item.querySelector('.faq-avatar');
    const ans = item.querySelector('.faq-answer-text');
    const targetW = window.innerWidth >= 992 ? '50%' : '75%';
    q.setAttribute('aria-expanded', 'true');
    btm.style.display = 'flex';
    if (!g || instant) {
      q.style.width = targetW;
      q.style.borderWidth = '1px';
      btm.style.height = 'auto';
      btm.style.opacity = '1';
      av.style.transform = 'scale(1)';
      ans.style.opacity = '1';
      return;
    }
    g.timeline()
      .to(q, { width: targetW, borderWidth: '1px', duration: 0.45, ease: 'power2.out' }, 0)
      .fromTo(btm, { height: 0, scale: 0, opacity: 0 }, { height: 'auto', scale: 1, opacity: 1, duration: 0.5, ease: 'back.out(1.6)', onComplete: () => { btm.style.overflow = 'visible'; } }, 0.05)
      .fromTo(av, { scale: 0 }, { scale: 1, duration: 0.45, ease: 'back.out(2)' }, 0.15)
      .fromTo(ans, { opacity: 0, y: 15 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }, 0.35);
  }

  function closeItem(item) {
    const q = item.querySelector('.question-bubble');
    const btm = item.querySelector('.faq-btm');
    const av = item.querySelector('.faq-avatar');
    const ans = item.querySelector('.faq-answer-text');
    q.setAttribute('aria-expanded', 'false');
    if (!g) {
      q.style.width = '100%';
      q.style.borderWidth = '0px';
      btm.style.display = 'none';
      return;
    }
    btm.style.overflow = 'hidden';
    g.timeline()
      .to(ans, { opacity: 0, y: 15, duration: 0.22, ease: 'power2.in' }, 0)
      .to(av, { scale: 0, duration: 0.25, ease: 'power2.in' }, 0.12)
      .to(btm, { scale: 0, height: 0, opacity: 0, duration: 0.4, ease: 'power2.inOut', onComplete: () => { btm.style.display = 'none'; } }, 0.15)
      .to(q, { width: '100%', borderWidth: '0px', duration: 0.45, ease: 'power2.out' }, 0.18);
  }

  items.forEach((item) => {
    item.querySelector('.question-bubble').addEventListener('click', () => {
      if (active === item) return;
      if (active) closeItem(active);
      active = item;
      openItem(item, false);
    });
  });

  if (items[0]) {
    active = items[0];
    openItem(items[0], true);
  }
}

/* N. Footer Wordmark Scroll-Stretch + Per-Char Bounce + textShadow */
function initFooter() {
  if (typeof window.gsap === 'undefined') return;
  const g = window.gsap;

  // Per-character hover ripple
  document.querySelectorAll('.char-bounce').forEach((link) => {
    const chars = splitChars(link);
    link.addEventListener('mouseenter', () => {
      chars.forEach((ch, idx) => {
        g.to(ch, {
          scale: 1.14,
          rotation: g.utils.random(-7, 7),
          textShadow: '0.4px 0.4px 0 currentColor, -0.4px -0.4px 0 currentColor, 0.4px -0.4px 0 currentColor, -0.4px 0.4px 0 currentColor',
          duration: 0.38,
          delay: idx * 0.032,
          ease: 'back.out(1.8)',
          onComplete: () => g.to(ch, { scale: 1, rotation: 0, textShadow: '0px 0px 0px rgba(0,0,0,0)', duration: 0.5, ease: 'power2.out' }),
        });
      });
    });
    link.addEventListener('mouseleave', () => {
      g.to(chars, { scale: 1, rotation: 0, textShadow: '0px 0px 0px rgba(0,0,0,0)', duration: 0.35, stagger: 0.015, ease: 'power2.out' });
    });
  });

  if (typeof window.ScrollTrigger === 'undefined') return;
  const giant = document.getElementById('footer-giant-word');
  const footer = document.querySelector('.footer');
  if (giant && footer) {
    let released = false;
    g.set(giant, { scaleY: 0.15, transformOrigin: 'bottom center' });
    window.ScrollTrigger.create({
      trigger: footer,
      start: 'top bottom',
      end: 'bottom bottom',
      onUpdate: (self) => {
        if (self.progress >= 0.9) {
          if (!released) {
            released = true;
            g.to(giant, { scaleY: 1, duration: 1.4, ease: 'elastic.out(1.2, 0.35)' });
          }
          return;
        }
        released = false;
        const vel = Math.min(Math.abs(self.getVelocity() || 0) / 1500, 0.25);
        const target = Math.max(0.15, Math.min(1.4, self.direction === 1 ? 0.15 + self.progress * 1.15 + vel : 0.15 + self.progress * 0.95));
        g.to(giant, { scaleY: target, duration: 0.1, ease: 'power1.out', overwrite: 'auto' });
      },
      onLeaveBack: () => {
        released = false;
        g.to(giant, { scaleY: 0.15, duration: 0.25, ease: 'power2.out' });
      },
    });
  }
}

/* O. Contact Full-Screen Orange SVG Stroke Wipe */
function initContactOverlay() {
  const overlay = document.getElementById('contact-overlay');
  const wipe = document.getElementById('contact-wipe-path');
  const content = overlay.querySelector('.contact-content');
  const heading = document.getElementById('contact-title');
  const closeBtn = document.getElementById('contact-close');
  let isOpen = false;
  let headingChars = null;

  function open() {
    if (isOpen) return;
    isOpen = true;
    overlay.classList.add('is-open');
    overlay.setAttribute('aria-hidden', 'false');
    if (typeof window.gsap === 'undefined') return;
    const g = window.gsap;
    const len = wipe.getTotalLength();
    g.set(wipe, { strokeDasharray: len, strokeDashoffset: len, strokeWidth: '0px' });
    g.set(content, { opacity: 0, y: 20 });
    g.to(wipe, { strokeDashoffset: 0, strokeWidth: '1600px', duration: 0.85, ease: 'power2.inOut' });
    g.to(content, { opacity: 1, y: 0, duration: 0.55, delay: 0.35, ease: 'power2.out' });

    if (!headingChars) headingChars = splitChars(heading);
    g.fromTo(headingChars,
      { opacity: 0, scale: 0.5 },
      { opacity: 1, scale: 1, duration: 0.45, stagger: 0.02, delay: 0.42, ease: 'back.out(2)' }
    );
  }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    if (typeof window.gsap === 'undefined') {
      overlay.classList.remove('is-open');
      overlay.setAttribute('aria-hidden', 'true');
      return;
    }
    const g = window.gsap;
    const len = wipe.getTotalLength();
    g.to(content, { opacity: 0, y: -15, duration: 0.25, ease: 'power2.in' });
    g.to(wipe, {
      strokeDashoffset: len, strokeWidth: '0px', duration: 0.45, delay: 0.08, ease: 'power2.in',
      onComplete: () => {
        overlay.classList.remove('is-open');
        overlay.setAttribute('aria-hidden', 'true');
      },
    });
  }

  document.querySelectorAll('[data-open-contact]').forEach((b) => b.addEventListener('click', open));
  closeBtn.addEventListener('click', close);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen) close(); });
}

/* =========================
   4. LENIS + EVENT WIRING
   ========================= */
function initLenis() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || typeof window.Lenis === 'undefined') return;
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const easeInOutSine = (t) => -(Math.cos(Math.PI * t) - 1) / 2;
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const lenis = new window.Lenis({
    duration: isTouch ? 1.7 : 2.35,
    wheelMultiplier: 0.55,
    touchMultiplier: 0.85,
    easing: easeInOutSine,
    smoothWheel: true,
    syncTouch: isTouch,
    syncTouchLerp: 0.055,
  });
  state.lenis = lenis;
  if (typeof window.ScrollTrigger !== 'undefined') {
    lenis.on('scroll', window.ScrollTrigger.update);
  }
  if (typeof window.gsap !== 'undefined') {
    window.gsap.ticker.add((t) => lenis.raf(t * 1000));
    window.gsap.ticker.lagSmoothing(0);
  } else {
    function raf(time) { lenis.raf(time); requestAnimationFrame(raf); }
    requestAnimationFrame(raf);
  }
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const id = link.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (target) {
        e.preventDefault();
        lenis.scrollTo(target, { offset: -20, duration: 2.2, easing: easeInOutCubic });
      }
    });
  });
}

function initUI() {
  const ham = document.getElementById('ham-btn');
  const drawer = document.getElementById('mobile-drawer');
  const toggleDrawer = (open) => {
    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    ham.setAttribute('aria-expanded', String(open));
    if (typeof window.gsap !== 'undefined') {
      const g = window.gsap;
      if (open) {
        g.to(drawer, { opacity: 1, duration: 0.35, ease: 'power2.out' });
        g.fromTo('.mobile-nav-link', { x: -35, y: 40, scale: 0.5, rotation: () => g.utils.random(-8, 8), opacity: 0 }, { x: 0, y: 0, scale: 1, rotation: 0, opacity: 1, duration: 0.65, stagger: 0.08, ease: 'back.out(2.2)' });
      } else {
        g.to(drawer, { opacity: 0, duration: 0.25, ease: 'power2.in' });
      }
    } else {
      drawer.style.opacity = open ? '1' : '0';
    }
  };
  ham.addEventListener('click', () => toggleDrawer(!drawer.classList.contains('is-open')));
  drawer.querySelectorAll('a, button').forEach((el) => el.addEventListener('click', () => toggleDrawer(false)));

  document.getElementById('app-filters').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-platform]');
    if (!btn) return;
    state.platform = btn.dataset.platform;
    document.querySelectorAll('#app-filters .filter-pill').forEach((p) => {
      const active = p === btn;
      p.classList.toggle('active', active);
      p.setAttribute('aria-selected', String(active));
    });
    renderApps();
  });

  document.getElementById('app-search').addEventListener('input', (e) => { state.appQuery = e.target.value; renderApps(); });
  document.getElementById('repo-search').addEventListener('input', (e) => { state.repoQuery = e.target.value; renderRepos(); });

  featuredArc = createArcController({
    viewport: document.getElementById('featured-grid'),
    prevBtn: document.getElementById('featured-prev'),
    nextBtn: document.getElementById('featured-next'),
    counterEl: document.getElementById('featured-counter'),
    cardSelector: '.arc-card',
  });

  appsDial = createDialController({
    viewport: document.getElementById('apps-list'),
    ticksEl: document.getElementById('apps-ticks'),
  });

  reposDial = createDialController({
    viewport: document.getElementById('repos-list'),
    ticksEl: document.getElementById('repos-ticks'),
  });
}

async function loadData() {
  try {
    const [appsRes, reposRes] = await Promise.all([
      fetch('apps.json', { cache: 'no-store' }),
      fetch(`https://api.github.com/users/${GITHUB_USER}/repos?sort=pushed&per_page=100`),
    ]);
    if (appsRes.ok) {
      const data = await appsRes.json();
      state.apps = Array.isArray(data.apps) ? data.apps : [];
    }
    if (reposRes.ok) {
      const all = await reposRes.json();
      state.repos = all.filter((r) => !r.fork && r.name !== `${GITHUB_USER}.github.io`);
    }
  } catch { /* graceful fallback */ }
  renderFeatured();
  renderApps();
  renderRepos();
}

window.addEventListener('load', () => {
  if (typeof window.gsap !== 'undefined') {
    const plugins = [window.ScrollTrigger, window.SplitText, window.DrawSVGPlugin].filter(Boolean);
    if (plugins.length) window.gsap.registerPlugin(...plugins);
  }
  initUI();
  initNavbarBtns();
  initCTAButtons();
  initMagneticHeadings();
  initContactOverlay();
  initDeck();
  initFaqAccordion();
  initLenis();
  const heroTl = initHeroAnimation();
  initHeroMarquee();
  initAboutPinned();
  initProjectsEnd();
  initServicesPath();
  initFooter();
  loadData();
  initPageLoader(() => {
    if (heroTl) heroTl.play();
  });
});
