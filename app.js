const GITHUB_USER = 'nabeelmusthafawork';
const DEFAULT_RELEASE_REPO = `${GITHUB_USER}/${GITHUB_USER}.github.io`;
const PLATFORM_LABELS = {
  android: 'Android',
  windows: 'Windows',
  linux: 'Linux',
};

// Curated cover illustrations for featured public repositories
const REPO_ART = {
  visionmodelreplacer: { img: 'assets/showcase-vision.jpg', cat: 'Python · AI Vision' },
  flagvault: { img: 'assets/showcase-vault.jpg', cat: 'Security · VM Range' },
  'flagvault-machines': { img: 'assets/showcase-tools.jpg', cat: 'Security · Releases' },
  'veridian-wasteline-ctf': { img: 'assets/showcase-vault.jpg', cat: 'CTF · VirtualBox Lab' },
  'kerala-resorts-data': { img: 'assets/showcase-kerala.jpg', cat: 'Dataset · 7,813 Resorts' },
  'kerala-resorts-scraper': { img: 'assets/showcase-kerala.jpg', cat: 'Python · Scraper' },
  filesync: { img: 'assets/showcase-filesync.jpg', cat: 'Python · File Sync' },
  v4: { img: 'assets/showcase-mobile.jpg', cat: 'Python · Project' },
};

const state = {
  apps: [],
  repos: [],
  filter: 'all',
  query: '',
  detectedOS: detectOS(),
  releaseCache: new Map(),
  deckIndex: 0,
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
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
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

function buildItems() {
  const appItems = state.apps.map((app) => {
    const platforms = [...new Set((app.downloads || []).map((d) => d.platform))];
    return {
      kind: 'app',
      id: `app:${app.slug}`,
      slug: app.slug,
      name: app.name,
      cat: `${platforms.map((p) => PLATFORM_LABELS[p] || p).join(' · ') || 'App'}${app.version ? ` · ${app.version}` : ''}`,
      desc: app.description || app.summary || '',
      platforms,
      img: app.cover || app.icon || 'assets/showcase-mobile.jpg',
      badge: app.version ? `APK · ${app.version}` : 'APK',
      raw: app,
    };
  });

  const tones = ['tone-black', 'tone-orange', 'tone-cream'];
  const repoItems = state.repos.map((repo, idx) => {
    const art = REPO_ART[repo.name];
    return {
      kind: 'repo',
      id: `repo:${repo.name}`,
      name: repo.name,
      cat: art?.cat || repo.language || 'Open Source',
      desc: repo.description || 'Public GitHub repository by Nabeel Musthafa.',
      platforms: ['repo'],
      img: art?.img || null,
      tone: tones[idx % tones.length],
      idx: String(idx + 1).padStart(2, '0'),
      badge: repo.language || 'REPO',
      url: repo.html_url,
      raw: repo,
    };
  });

  return [...appItems, ...repoItems];
}

function renderGrid() {
  const grid = document.getElementById('projects-grid');
  const q = state.query.trim().toLowerCase();
  const items = buildItems().filter((item) => {
    const matchFilter =
      state.filter === 'all' ||
      (state.filter === 'repo' ? item.kind === 'repo' : item.platforms.includes(state.filter));
    const hay = `${item.name} ${item.cat} ${item.desc}`.toLowerCase();
    return matchFilter && (!q || hay.includes(q));
  });

  if (items.length === 0) {
    const msg =
      state.filter !== 'all' && state.filter !== 'repo' && state.apps.length === 0
        ? `First ${PLATFORM_LABELS[state.filter] || state.filter} builds coming soon.`
        : 'No matching apps or repos.';
    grid.innerHTML = `<div class="projects-empty">${escapeHtml(msg)}</div>`;
    return;
  }

  grid.innerHTML = items
    .map((item) => {
      const cover = item.img
        ? `<img src="${escapeHtml(item.img)}" alt="${escapeHtml(item.name)}" loading="lazy" />`
        : `<div class="project-fallback-cover ${item.tone}"><span class="fallback-idx">${item.idx}</span><span class="fallback-name">${escapeHtml(item.name)}</span></div>`;
      const iconCls = item.kind === 'app' ? 'project-icon is-app' : 'project-icon';
      return `
        <article class="project-card" data-item-id="${escapeHtml(item.id)}" tabindex="0" role="button" aria-label="Open ${escapeHtml(item.name)}">
          <div class="project-art">
            ${cover}
            <span class="project-badge-top">${escapeHtml(item.badge)}</span>
          </div>
          <div class="project-detail">
            <div class="project-meta-left">
              <div class="${iconCls}" aria-hidden="true">${escapeHtml(initials(item.name))}</div>
              <div style="min-width:0">
                <h3 class="project-name">${escapeHtml(item.name)}</h3>
                <p class="project-cat">${escapeHtml(item.cat)}</p>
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
}

async function fetchReleaseMeta(repo, tag) {
  const key = `${repo}@${tag}`;
  if (state.releaseCache.has(key)) return state.releaseCache.get(key);
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases/tags/${encodeURIComponent(tag)}`);
    if (!res.ok) return null;
    const data = await res.json();
    const map = new Map();
    for (const asset of data.assets || []) {
      map.set(asset.name, {
        size: asset.size,
        downloads: asset.download_count,
        url: asset.browser_download_url,
      });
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

/* Interactive Card Deck */
function initDeck() {
  const stack = document.getElementById('deck-stack');
  const shell = document.getElementById('deck-shell');
  const dotsWrap = document.getElementById('deck-dots');
  const cards = [...stack.querySelectorAll('.deck-card')];
  const angles = [0, -3.5, 3, -2];

  dotsWrap.innerHTML = cards.map((_, i) => `<span class="deck-dot${i === 0 ? ' active' : ''}"></span>`).join('');
  const dots = [...dotsWrap.querySelectorAll('.deck-dot')];

  function layout() {
    const total = cards.length;
    cards.forEach((card, i) => {
      const pos = (i - state.deckIndex + total) % total;
      const rot = pos === 0 ? 0 : angles[pos % angles.length];
      const y = pos * 10;
      const scale = 1 - pos * 0.04;
      card.style.zIndex = String(total - pos);
      card.style.opacity = pos > 3 ? '0' : String(1 - pos * 0.08);
      card.style.transform = `translateY(${y}px) rotate(${rot}deg) scale(${scale})`;
    });
    dots.forEach((d, i) => d.classList.toggle('active', i === state.deckIndex));
  }

  function next() {
    state.deckIndex = (state.deckIndex + 1) % cards.length;
    layout();
  }

  layout();
  shell.addEventListener('click', next);
  shell.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      next();
    }
  });
}

/* FAQ Chat-Bubble Accordion */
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

/* Curved Hero Marquee Scroll Loop */
function initMarquee() {
  const tp = document.getElementById('marquee-textpath');
  if (!tp) return;
  let offset = 0;
  function tick() {
    offset -= 0.045;
    if (offset < -50) offset = 0;
    tp.setAttribute('startOffset', `${offset}%`);
    requestAnimationFrame(tick);
  }
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    requestAnimationFrame(tick);
  }
}

/* About Kinetic Word Highlight */
function initAboutWords() {
  const el = document.getElementById('about-statement');
  if (!el) return;
  const words = el.textContent.trim().split(/\s+/);
  el.innerHTML = words.map((w) => `<span class="word">${escapeHtml(w)}</span>`).join(' ');
  const spans = [...el.querySelectorAll('.word')];

  function update() {
    const rect = el.getBoundingClientRect();
    const vh = window.innerHeight;
    const progress = Math.min(1, Math.max(0, (vh * 0.82 - rect.top) / (rect.height + vh * 0.25)));
    const litCount = Math.round(progress * spans.length);
    spans.forEach((s, i) => s.classList.toggle('is-lit', i < litCount));
  }
  window.addEventListener('scroll', update, { passive: true });
  update();
}

/* Services Winding Orange Path Draw */
function initServicesPath() {
  const path = document.getElementById('services-path-active');
  const stage = document.querySelector('.services-stage');
  if (!path || !stage) return;
  const len = path.getTotalLength();
  path.style.strokeDasharray = String(len);
  path.style.strokeDashoffset = String(len);

  function update() {
    const rect = stage.getBoundingClientRect();
    const vh = window.innerHeight;
    const p = Math.min(1, Math.max(0, (vh * 0.72 - rect.top) / Math.max(1, rect.height * 0.85)));
    path.style.strokeDashoffset = String(len * (1 - p));
  }
  window.addEventListener('scroll', update, { passive: true });
  update();
}

/* GSAP Entrance Polish (gracefully optional) */
function initGsap() {
  if (typeof window.gsap === 'undefined') return;
  const g = window.gsap;
  g.from('.h1-line', {
    y: 44,
    opacity: 0,
    duration: 0.75,
    stagger: 0.1,
    ease: 'power3.out',
    clearProps: 'transform,opacity',
  });
  g.from('.hero-pill', {
    scale: 0.6,
    opacity: 0,
    duration: 0.6,
    stagger: 0.08,
    delay: 0.28,
    ease: 'back.out(2)',
    clearProps: 'opacity',
  });
  g.from('.hero-art', {
    y: 28,
    opacity: 0,
    duration: 0.8,
    delay: 0.2,
    ease: 'power2.out',
    clearProps: 'transform,opacity',
  });

  document.querySelectorAll('.draw-stroke').forEach((p) => {
    const len = p.getTotalLength();
    g.set(p, { strokeDasharray: len, strokeDashoffset: len });
    g.to(p, { strokeDashoffset: 0, duration: 1.4, ease: 'power2.out', delay: 0.15 });
  });
}

/* Navigation, Drawer, Contact Overlay & Modals */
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

  document.getElementById('filter-pills').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-filter]');
    if (!btn) return;
    state.filter = btn.dataset.filter;
    document.querySelectorAll('.filter-pill').forEach((p) => {
      const active = p === btn;
      p.classList.toggle('active', active);
      p.setAttribute('aria-selected', String(active));
    });
    renderGrid();
  });

  document.getElementById('work-search').addEventListener('input', (e) => {
    state.query = e.target.value;
    renderGrid();
  });

  document.getElementById('projects-grid').addEventListener('click', (e) => {
    const card = e.target.closest('.project-card');
    if (!card) return;
    const id = card.dataset.itemId;
    if (id.startsWith('app:')) {
      const slug = id.slice(4);
      const app = state.apps.find((a) => a.slug === slug);
      if (app) openAppModal(app);
    } else if (id.startsWith('repo:')) {
      const name = id.slice(5);
      const repo = state.repos.find((r) => r.name === name);
      if (repo?.html_url) window.open(repo.html_url, '_blank', 'noopener');
    }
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
  renderGrid();
}

initUI();
initDeck();
initFaq();
initMarquee();
initAboutWords();
initServicesPath();
loadData();
window.addEventListener('load', initGsap);
