const GITHUB_USER = 'nabeelmusthafawork';
const DEFAULT_RELEASE_REPO = `${GITHUB_USER}/${GITHUB_USER}.github.io`;
const PLATFORM_LABELS = {
  android: 'Android',
  windows: 'Windows',
  linux: 'Linux',
};

// Cover art for current public GitHub repositories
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
  releaseCache: new Map(),
  deckIndex: 0,
  lenis: null,
  scrollVelocity: 0,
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

function formatBytes(bytes) {
  if (!bytes || Number.isNaN(bytes)) return '';
  const units = ['B', 'KB', 'MB', 'GB'];
  let n = bytes;
  let i = 0;
  while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
  return `${n.toFixed(n >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

function initials(name) {
  return (name || 'NM')
    .replace(/[-_]+/g, ' ')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || '')
    .join('')
    .toUpperCase();
}

function resolveDownloadUrl(app, dl) {
  if (dl.url) return dl.url;
  const repo = app.releaseRepo || DEFAULT_RELEASE_REPO;
  if (!app.tag || !dl.file) return `https://github.com/${repo}/releases`;
  return `https://github.com/${repo}/releases/download/${encodeURIComponent(app.tag)}/${encodeURIComponent(dl.file)}`;
}

/* =========================
   DEDICATED APPS GRID
   ========================= */
function renderApps() {
  const grid = document.getElementById('apps-grid');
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
    grid.innerHTML = `<div class="projects-empty">First ${escapeHtml(label)} coming soon.</div>`;
    return;
  }

  grid.innerHTML = filtered
    .map((app) => {
      const platforms = [...new Set((app.downloads || []).map((d) => d.platform))];
      const cat = [platforms.map((p) => PLATFORM_LABELS[p] || p).join(' · '), app.category].filter(Boolean).join(' · ');
      const badge = app.version ? `APK · ${app.version}` : 'APP';
      return `
        <article class="project-card" data-app-slug="${escapeHtml(app.slug)}" tabindex="0" role="button" aria-label="Download ${escapeHtml(app.name)}">
          <div class="project-art">
            <img src="${escapeHtml(app.cover || 'assets/app-ember.svg')}" alt="${escapeHtml(app.name)} cover" loading="lazy" />
            <span class="project-badge-top">${escapeHtml(badge)}</span>
          </div>
          <div class="project-detail">
            <div class="project-meta-left">
              <div class="project-icon" aria-hidden="true">${escapeHtml(initials(app.name))}</div>
              <div style="min-width:0">
                <h3 class="project-name">${escapeHtml(app.name)}</h3>
                <p class="project-cat">${escapeHtml(cat)}</p>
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
      `;
    })
    .join('');

  if (typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined') {
    window.gsap.from('#apps-grid .project-card', {
      y: 34,
      opacity: 0,
      scale: 0.96,
      duration: 0.65,
      stagger: 0.08,
      ease: 'back.out(1.6)',
      clearProps: 'transform,opacity',
    });
  }
}

/* =========================
   DEDICATED REPOS GRID
   ========================= */
function renderRepos() {
  const grid = document.getElementById('repos-grid');
  document.getElementById('repos-count').textContent = String(state.repos.length).padStart(2, '0');
  const q = state.repoQuery.trim().toLowerCase();

  const filtered = state.repos.filter((repo) => {
    if (!q) return true;
    const hay = `${repo.name} ${repo.description || ''} ${repo.language || ''}`.toLowerCase();
    return hay.includes(q);
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="projects-empty">No matching repositories.</div>`;
    return;
  }

  grid.innerHTML = filtered
    .map((repo) => {
      const art = REPO_ART[repo.name];
      const thumb = art?.img
        ? `<img src="${escapeHtml(art.img)}" alt="${escapeHtml(repo.name)}" loading="lazy" />`
        : escapeHtml(initials(repo.name));
      const updated = new Date(repo.pushed_at).toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
      const tags = [repo.language || art?.tag || 'Repo', `Updated ${updated}`];
      if (repo.stargazers_count > 0) tags.push(`★ ${repo.stargazers_count}`);
      return `
        <a class="repo-card" href="${escapeHtml(repo.html_url)}" target="_blank" rel="noopener">
          <div class="repo-thumb">${thumb}</div>
          <div class="repo-info">
            <h3 class="repo-name">${escapeHtml(repo.name)}</h3>
            <p class="repo-desc">${escapeHtml(repo.description || 'Public GitHub repository by Nabeel Musthafa.')}</p>
            <div class="repo-tags">${tags.map((t) => `<span>${escapeHtml(t)}</span>`).join('<span>·</span>')}</div>
          </div>
          <div class="project-arrow" aria-hidden="true">
            <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M4 12L12 4M6 4h6v6" />
            </svg>
          </div>
        </a>
      `;
    })
    .join('');
}

/* =========================
   APP DOWNLOAD MODAL
   ========================= */
async function fetchReleaseMeta(repo, tag) {
  const key = `${repo}@${tag}`;
  if (state.releaseCache.has(key)) return state.releaseCache.get(key);
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases/tags/${encodeURIComponent(tag)}`);
    if (!res.ok) return null;
    const data = await res.json();
    const map = new Map();
    for (const asset of data.assets || []) {
      map.set(asset.name, { size: asset.size, downloads: asset.download_count, url: asset.browser_download_url });
    }
    state.releaseCache.set(key, map);
    return map;
  } catch {
    return null;
  }
}

async function openAppModal(app) {
  const modal = document.getElementById('app-modal');
  document.getElementById('modal-title').textContent = app.name;
  document.getElementById('modal-meta').textContent = [app.version, app.category].filter(Boolean).join(' · ') || 'Release';
  document.getElementById('modal-desc').textContent = app.description || app.summary || '';

  const dlWrap = document.getElementById('modal-downloads');
  const renderRows = (assetMap) => {
    const ordered = [...(app.downloads || [])].sort((a, b) => {
      if (a.platform === state.detectedOS) return -1;
      if (b.platform === state.detectedOS) return 1;
      return 0;
    });
    dlWrap.innerHTML = ordered
      .map((dl) => {
        const meta = assetMap && dl.file ? assetMap.get(dl.file) : null;
        const url = meta?.url || resolveDownloadUrl(app, dl);
        const bits = [dl.label || dl.file || 'Direct file'];
        if (meta?.size) bits.push(formatBytes(meta.size));
        if (typeof meta?.downloads === 'number') bits.push(`${meta.downloads} downloads`);
        const isYourOS = dl.platform === state.detectedOS ? ' (your OS)' : '';
        return `
          <div class="dl-row">
            <div>
              <strong>${escapeHtml((PLATFORM_LABELS[dl.platform] || dl.platform) + isYourOS)}</strong>
              <span>${escapeHtml(bits.join(' · '))}</span>
            </div>
            <a class="dl-btn" href="${escapeHtml(url)}">Download</a>
          </div>
        `;
      })
      .join('');
  };
  renderRows(null);

  const repo = app.releaseRepo || DEFAULT_RELEASE_REPO;
  const links = [];
  if (app.tag) {
    const [o, n] = repo.split('/');
    links.push(`<a href="https://github.com/${encodeURIComponent(o)}/${encodeURIComponent(n)}/releases/tag/${encodeURIComponent(app.tag)}" target="_blank" rel="noopener">Release notes ↗</a>`);
  }
  if (app.sourceUrl) {
    links.push(`<a href="${escapeHtml(app.sourceUrl)}" target="_blank" rel="noopener">Source code ↗</a>`);
  }
  document.getElementById('modal-links').innerHTML = links.join('');
  modal.showModal();

  if (app.tag) {
    const assetMap = await fetchReleaseMeta(repo, app.tag);
    if (assetMap) renderRows(assetMap);
  }
}

/* =========================
   VELOCITY-REACTIVE SHOWCASE MARQUEE
   ========================= */
function initShowcaseMarquee() {
  const track = document.getElementById('showcase-track');
  if (!track) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Duplicate slides once for seamless infinite loop
  track.innerHTML += track.innerHTML;
  let x = 0;
  let paused = false;
  track.addEventListener('mouseenter', () => { paused = true; });
  track.addEventListener('mouseleave', () => { paused = false; });

  function tick() {
    const half = track.scrollWidth / 2;
    const baseSpeed = paused ? 0.2 : 0.75;
    const boost = Math.max(-6, Math.min(6, state.scrollVelocity * 0.14));
    x -= baseSpeed + boost;
    if (x <= -half) x += half;
    if (x > 0) x -= half;
    track.style.transform = `translate3d(${x}px, 0, 0)`;
    state.scrollVelocity *= 0.9;
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

/* =========================
   THROW-AWAY INTERACTIVE CARD DECK
   ========================= */
function initDeck() {
  const stack = document.getElementById('deck-stack');
  const shell = document.getElementById('deck-shell');
  const cursor = document.getElementById('deck-cursor');
  const dotsWrap = document.getElementById('deck-dots');
  const cards = [...stack.querySelectorAll('.deck-card')];
  const angles = [0, -3.5, 3, -2];
  let busy = false;

  dotsWrap.innerHTML = cards.map((_, i) => `<span class="deck-dot${i === 0 ? ' active' : ''}"></span>`).join('');
  const dots = [...dotsWrap.querySelectorAll('.deck-dot')];

  function restack(useGsap = true) {
    const total = cards.length;
    cards.forEach((card, i) => {
      const pos = (i - state.deckIndex + total) % total;
      const rot = pos === 0 ? 0 : angles[pos % angles.length];
      const y = pos * 10;
      const scale = 1 - pos * 0.04;
      const opacity = pos > 3 ? 0 : 1 - pos * 0.08;
      card.style.zIndex = String(total - pos);
      if (useGsap && typeof window.gsap !== 'undefined') {
        window.gsap.to(card, { x: 0, y, rotation: rot, scale, opacity, duration: 0.55, ease: 'back.out(1.8)' });
      } else {
        card.style.transform = `translateY(${y}px) rotate(${rot}deg) scale(${scale})`;
        card.style.opacity = String(opacity);
      }
    });
    dots.forEach((d, i) => d.classList.toggle('active', i === state.deckIndex));
  }

  function next() {
    if (busy) return;
    const topCard = cards[state.deckIndex];
    const dir = Math.random() > 0.5 ? 1 : -1;
    state.deckIndex = (state.deckIndex + 1) % cards.length;
    if (typeof window.gsap !== 'undefined') {
      busy = true;
      window.gsap.to(topCard, {
        x: dir * 420,
        y: -40,
        rotation: dir * 18,
        opacity: 0,
        duration: 0.34,
        ease: 'power2.in',
        onComplete: () => {
          restack(true);
          busy = false;
        },
      });
    } else {
      restack(false);
    }
  }

  restack(false);
  shell.addEventListener('click', next);
  shell.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); }
  });

  if (cursor) {
    shell.addEventListener('mouseenter', () => cursor.classList.add('is-visible'));
    shell.addEventListener('mouseleave', () => cursor.classList.remove('is-visible'));
    shell.addEventListener('mousemove', (e) => {
      cursor.style.left = `${e.clientX}px`;
      cursor.style.top = `${e.clientY}px`;
    });
  }
}

/* =========================
   FAQ CHAT-BUBBLE ACCORDION
   ========================= */
function initFaq() {
  const items = [...document.querySelectorAll('.faq-item')];
  items.forEach((item) => {
    const btn = item.querySelector('.question-bubble');
    btn.addEventListener('click', () => {
      const willOpen = !item.classList.contains('is-open');
      items.forEach((other) => {
        other.classList.remove('is-open');
        other.querySelector('.question-bubble').setAttribute('aria-expanded', 'false');
      });
      if (willOpen) {
        item.classList.add('is-open');
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  });
}

/* =========================
   CURVED HERO MARQUEE LOOP
   ========================= */
function initHeroMarquee() {
  const tp = document.getElementById('marquee-textpath');
  if (!tp || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let offset = 0;
  function tick() {
    offset -= 0.045 + Math.abs(state.scrollVelocity) * 0.004;
    if (offset < -50) offset = 0;
    tp.setAttribute('startOffset', `${offset}%`);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

/* =========================
   ABOUT WORD-BY-WORD LIGHT UP
   ========================= */
function initAboutWords() {
  const el = document.getElementById('about-statement');
  if (!el) return;
  const words = el.textContent.trim().split(/\s+/);
  el.innerHTML = words.map((w) => `<span class="word">${escapeHtml(w)}</span>`).join(' ');
  const spans = [...el.querySelectorAll('.word')];

  function update() {
    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight;
    const progress = Math.min(1, Math.max(0, (vh * 0.82 - rect.top) / (rect.height + vh * 0.2)));
    const litCount = Math.round(progress * spans.length);
    spans.forEach((s, i) => s.classList.toggle('is-lit', i < litCount));
  }
  window.addEventListener('scroll', update, { passive: true });
  update();
}

/* =========================
   LENIS + GSAP CHOREOGRAPHY
   ========================= */
function initMotion() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const loader = document.getElementById('loader');

  // Lenis buttery smooth scroll
  if (!reduced && typeof window.Lenis !== 'undefined') {
    const lenis = new window.Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    state.lenis = lenis;
    lenis.on('scroll', (e) => {
      state.scrollVelocity = e.velocity || 0;
      if (typeof window.ScrollTrigger !== 'undefined') window.ScrollTrigger.update();
    });
    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }
    requestAnimationFrame(raf);
  }

  // Smooth anchor jumps through Lenis
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (e) => {
      const id = link.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (target && state.lenis) {
        e.preventDefault();
        state.lenis.scrollTo(target, { offset: -20 });
      }
    });
  });

  if (reduced || typeof window.gsap === 'undefined') {
    if (loader) loader.style.display = 'none';
    return;
  }

  const g = window.gsap;
  if (typeof window.ScrollTrigger !== 'undefined') {
    g.registerPlugin(window.ScrollTrigger);
  }

  // 1. Snappy playful curtain intro -> Hero choreography
  const tl = g.timeline();
  if (loader) {
    tl.to('.loader-word', { scale: 1.12, duration: 0.28, ease: 'back.out(2)' })
      .to('.loader-band', { yPercent: -100, duration: 0.42, ease: 'power3.inOut' }, '+=0.05')
      .to(loader, { yPercent: -100, duration: 0.5, ease: 'power3.inOut', onComplete: () => { loader.style.display = 'none'; } }, '-=0.22');
  }

  tl.from('.h1-line', {
    yPercent: 110,
    duration: 0.8,
    stagger: 0.09,
    ease: 'power4.out',
    clearProps: 'transform',
  }, '-=0.28')
  .from('.hero-pill', {
    scale: 0,
    opacity: 0,
    duration: 0.65,
    stagger: 0.08,
    ease: 'back.out(2.6)',
    clearProps: 'opacity',
  }, '-=0.5')
  .from('.hero-art-wrap', {
    y: 42,
    opacity: 0,
    scale: 0.94,
    duration: 0.85,
    ease: 'back.out(1.4)',
    clearProps: 'transform,opacity',
  }, '-=0.55');

  // Side loop ribbon draw-in
  document.querySelectorAll('.draw-stroke').forEach((p) => {
    const len = p.getTotalLength();
    g.set(p, { strokeDasharray: len, strokeDashoffset: len });
    g.to(p, { strokeDashoffset: 0, duration: 1.5, ease: 'power2.out', delay: 0.35 });
  });

  if (typeof window.ScrollTrigger === 'undefined') return;

  // 2. Winding orange services path scrubbed to scroll
  const sPath = document.getElementById('services-path-active');
  if (sPath) {
    const len = sPath.getTotalLength();
    g.set(sPath, { strokeDasharray: len, strokeDashoffset: len });
    g.to(sPath, {
      strokeDashoffset: 0,
      ease: 'none',
      scrollTrigger: {
        trigger: '.services-stage',
        start: 'top 72%',
        end: 'bottom 80%',
        scrub: 0.6,
      },
    });
  }

  // 3. Staggered bouncy reveals for sections
  g.utils.toArray('.service-item').forEach((item, i) => {
    const fromX = i % 2 === 0 ? 50 : -50;
    g.from(item, {
      x: fromX,
      opacity: 0,
      scale: 0.92,
      duration: 0.75,
      ease: 'back.out(2)',
      scrollTrigger: { trigger: item, start: 'top 84%', once: true },
    });
  });

  g.utils.toArray('.dual-heading').forEach((hd) => {
    g.from(hd, {
      y: 38,
      opacity: 0,
      scale: 0.94,
      duration: 0.7,
      ease: 'back.out(1.8)',
      scrollTrigger: { trigger: hd, start: 'top 86%', once: true },
    });
  });

  // 4. Footer giant NABEEL wordmark scroll-stretch
  const giant = document.getElementById('footer-giant-word');
  if (giant) {
    g.fromTo(giant,
      { scaleY: 0.45, y: 60 },
      {
        scaleY: 1,
        y: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: '.footer',
          start: 'top 85%',
          end: 'bottom bottom',
          scrub: 0.8,
        },
      }
    );
  }
}

/* =========================
   UI EVENTS & DATA LOADING
   ========================= */
function initUI() {
  const ham = document.getElementById('ham-btn');
  const drawer = document.getElementById('mobile-drawer');
  const toggleDrawer = (open) => {
    drawer.classList.toggle('is-open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    ham.setAttribute('aria-expanded', String(open));
  };
  ham.addEventListener('click', () => toggleDrawer(!drawer.classList.contains('is-open')));
  drawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => toggleDrawer(false)));

  const overlay = document.getElementById('contact-overlay');
  document.querySelectorAll('[data-open-contact]').forEach((btn) => {
    btn.addEventListener('click', () => {
      toggleDrawer(false);
      overlay.classList.add('is-open');
      overlay.setAttribute('aria-hidden', 'false');
    });
  });
  document.getElementById('contact-close').addEventListener('click', () => {
    overlay.classList.remove('is-open');
    overlay.setAttribute('aria-hidden', 'true');
  });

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

  document.getElementById('app-search').addEventListener('input', (e) => {
    state.appQuery = e.target.value;
    renderApps();
  });

  document.getElementById('repo-search').addEventListener('input', (e) => {
    state.repoQuery = e.target.value;
    renderRepos();
  });

  document.getElementById('apps-grid').addEventListener('click', (e) => {
    const card = e.target.closest('.project-card[data-app-slug]');
    if (!card) return;
    const app = state.apps.find((a) => a.slug === card.dataset.appSlug);
    if (app) openAppModal(app);
  });

  const modal = document.getElementById('app-modal');
  document.getElementById('modal-close').addEventListener('click', () => modal.close());
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.close();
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
  } catch {
    // Graceful offline fallback
  }
  renderApps();
  renderRepos();
}

initUI();
initDeck();
initFaq();
initHeroMarquee();
initShowcaseMarquee();
initAboutWords();
loadData();
window.addEventListener('load', initMotion);
