const GITHUB_USER = 'nabeelmusthafawork';
const DEFAULT_RELEASE_REPO = `${GITHUB_USER}/${GITHUB_USER}.github.io`;
const PLATFORM_LABELS = {
  android: 'Android',
  windows: 'Windows',
  linux: 'Linux',
};

const state = {
  apps: [],
  repos: [],
  platform: 'all',
  category: 'all',
  appQuery: '',
  repoQuery: '',
  detectedOS: detectOS(),
  releaseCache: new Map(),
};

function detectOS() {
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('android')) return 'android';
  if (ua.includes('win')) return 'windows';
  if (ua.includes('linux')) return 'linux';
  return null;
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

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function resolveDownloadUrl(app, dl) {
  if (dl.url) return dl.url;
  const repo = app.releaseRepo || DEFAULT_RELEASE_REPO;
  const tag = app.tag;
  const file = dl.file;
  if (!tag || !file) return `https://github.com/${repo}/releases`;
  return `https://github.com/${repo}/releases/download/${encodeURIComponent(tag)}/${encodeURIComponent(file)}`;
}

function renderIcon(app) {
  if (app.icon) {
    return `<img src="${escapeHtml(app.icon)}" alt="${escapeHtml(app.name)} icon" loading="lazy" />`;
  }
  const initials = (app.name || 'AP')
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || '')
    .join('')
    .toUpperCase();
  return escapeHtml(initials);
}

function buildCategoryChips() {
  const wrap = document.getElementById('category-filters');
  const categories = [...new Set(state.apps.map((a) => a.category).filter(Boolean))].sort();
  if (categories.length <= 1) {
    wrap.innerHTML = '';
    return;
  }
  const items = ['all', ...categories];
  wrap.innerHTML = items
    .map((cat) => {
      const label = cat === 'all' ? 'All categories' : cat;
      const active = state.category === cat ? 'active' : '';
      return `<button type="button" class="chip ${active}" data-category="${escapeHtml(cat)}">${escapeHtml(label)}</button>`;
    })
    .join('');
}

function getPreferredDownload(app) {
  const downloads = app.downloads || [];
  if (!downloads.length) return null;
  if (state.detectedOS) {
    const match = downloads.find((d) => d.platform === state.detectedOS);
    if (match) return match;
  }
  return downloads[0];
}

function renderApps() {
  const grid = document.getElementById('apps-grid');
  document.getElementById('stat-apps').textContent = String(state.apps.length);

  if (state.apps.length === 0) {
    grid.innerHTML = `
      <div class="empty-card">
        <h3>First 5 apps are being packaged</h3>
        <p>This store is ready for up to 50+ Android, Windows, and Linux apps. Add an entry to <code>apps.json</code> and upload your build with <code>./add-app.sh</code> to publish instantly.</p>
      </div>
    `;
    return;
  }

  const q = state.appQuery.trim().toLowerCase();
  const filtered = state.apps.filter((app) => {
    const platforms = (app.downloads || []).map((d) => d.platform);
    const matchPlatform = state.platform === 'all' || platforms.includes(state.platform);
    const matchCategory = state.category === 'all' || app.category === state.category;
    const hay = `${app.name} ${app.summary || ''} ${app.category || ''} ${platforms.join(' ')}`.toLowerCase();
    const matchQuery = !q || hay.includes(q);
    return matchPlatform && matchCategory && matchQuery;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="empty-card">
        <h3>No matching apps</h3>
        <p>Try clearing the search or switching the platform filter.</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered
    .map((app) => {
      const platforms = [...new Set((app.downloads || []).map((d) => d.platform))];
      const badges = platforms
        .map((p) => {
          const hl = p === state.detectedOS ? 'highlight' : '';
          return `<span class="badge ${hl}">${escapeHtml(PLATFORM_LABELS[p] || p)}</span>`;
        })
        .join('');
      const preferred = getPreferredDownload(app);
      const dlBtn = preferred
        ? `<a class="btn btn-primary" href="${escapeHtml(resolveDownloadUrl(app, preferred))}">Download (${escapeHtml(PLATFORM_LABELS[preferred.platform] || preferred.platform)})</a>`
        : '';
      return `
        <article class="card">
          <div class="app-head">
            <div class="app-icon">${renderIcon(app)}</div>
            <div>
              <h3 class="app-title">${escapeHtml(app.name)}</h3>
              <p class="app-meta">${escapeHtml(app.version || 'v1.0.0')}${app.category ? ` · ${escapeHtml(app.category)}` : ''}</p>
            </div>
          </div>
          <p class="card-desc">${escapeHtml(app.summary || '')}</p>
          <div class="badges">${badges}</div>
          <div class="card-actions">
            ${dlBtn}
            <button type="button" class="btn btn-secondary" data-open-app="${escapeHtml(app.slug)}">Details</button>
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

async function openAppModal(slug) {
  const app = state.apps.find((a) => a.slug === slug);
  if (!app) return;

  const modal = document.getElementById('app-modal');
  document.getElementById('modal-icon').innerHTML = renderIcon(app);
  document.getElementById('modal-title').textContent = app.name;
  document.getElementById('modal-meta').textContent = [app.version, app.category].filter(Boolean).join(' · ');
  document.getElementById('modal-desc').textContent = app.description || app.summary || '';

  const dlWrap = document.getElementById('modal-downloads');
  const renderRows = (assetMap) => {
    dlWrap.innerHTML = (app.downloads || [])
      .map((dl) => {
        const meta = assetMap && dl.file ? assetMap.get(dl.file) : null;
        const url = meta?.url || resolveDownloadUrl(app, dl);
        const bits = [dl.label || dl.file || 'Direct download'];
        if (meta?.size) bits.push(formatBytes(meta.size));
        if (typeof meta?.downloads === 'number') bits.push(`${meta.downloads} downloads`);
        return `
          <div class="dl-row">
            <div>
              <strong>${escapeHtml(PLATFORM_LABELS[dl.platform] || dl.platform)}</strong>
              <span>${escapeHtml(bits.join(' · '))}</span>
            </div>
            <a class="btn btn-primary" href="${escapeHtml(url)}">Download</a>
          </div>
        `;
      })
      .join('');
  };

  renderRows(null);

  const links = [];
  const repo = app.releaseRepo || DEFAULT_RELEASE_REPO;
  if (app.tag) {
    links.push(`<a href="https://github.com/${encodeURIComponent(repo.split('/')[0])}/${encodeURIComponent(repo.split('/')[1])}/releases/tag/${encodeURIComponent(app.tag)}" target="_blank" rel="noopener">Release notes ↗</a>`);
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

function renderRepos() {
  const grid = document.getElementById('repos-grid');
  const q = state.repoQuery.trim().toLowerCase();
  const filtered = state.repos.filter((repo) => {
    if (!q) return true;
    const hay = `${repo.name} ${repo.description || ''} ${repo.language || ''}`.toLowerCase();
    return hay.includes(q);
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<p class="status-msg">No repositories match "${escapeHtml(state.repoQuery)}".</p>`;
    return;
  }

  grid.innerHTML = filtered
    .map((repo) => {
      const updated = new Date(repo.pushed_at).toLocaleDateString(undefined, {
        month: 'short',
        year: 'numeric',
      });
      return `
        <article class="card">
          <div class="repo-head">
            <a class="repo-name" href="${escapeHtml(repo.html_url)}" target="_blank" rel="noopener">${escapeHtml(repo.name)}</a>
            <span class="badge">${escapeHtml(repo.language || 'Code')}</span>
          </div>
          <p class="card-desc">${escapeHtml(repo.description || 'No description provided.')}</p>
          <div class="repo-foot">
            <span>★ ${repo.stargazers_count}</span>
            <span>Updated ${escapeHtml(updated)}</span>
          </div>
        </article>
      `;
    })
    .join('');
}

async function loadApps() {
  try {
    const res = await fetch('apps.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('Failed to load apps.json');
    const data = await res.json();
    state.apps = Array.isArray(data.apps) ? data.apps : [];
  } catch {
    state.apps = [];
  }
  buildCategoryChips();
  renderApps();
}

async function loadRepos() {
  const grid = document.getElementById('repos-grid');
  try {
    const res = await fetch(`https://api.github.com/users/${GITHUB_USER}/repos?sort=pushed&per_page=100`);
    if (!res.ok) throw new Error('GitHub API error');
    const all = await res.json();
    state.repos = all.filter((r) => !r.fork && r.name !== `${GITHUB_USER}.github.io`);
    document.getElementById('stat-repos').textContent = String(state.repos.length);
    renderRepos();
  } catch {
    document.getElementById('stat-repos').textContent = '—';
    grid.innerHTML = `<p class="status-msg">Could not load repositories right now. <a href="https://github.com/${GITHUB_USER}?tab=repositories" target="_blank" rel="noopener" style="color:var(--accent);text-decoration:underline;">View on GitHub ↗</a></p>`;
  }
}

function bindEvents() {
  document.getElementById('stat-os').textContent = state.detectedOS
    ? PLATFORM_LABELS[state.detectedOS]
    : 'Web';

  document.getElementById('app-search').addEventListener('input', (e) => {
    state.appQuery = e.target.value;
    renderApps();
  });

  document.getElementById('repo-search').addEventListener('input', (e) => {
    state.repoQuery = e.target.value;
    renderRepos();
  });

  document.getElementById('platform-filters').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-platform]');
    if (!btn) return;
    state.platform = btn.dataset.platform;
    document.querySelectorAll('#platform-filters .chip').forEach((c) => {
      c.classList.toggle('active', c === btn);
    });
    renderApps();
  });

  document.getElementById('category-filters').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-category]');
    if (!btn) return;
    state.category = btn.dataset.category;
    document.querySelectorAll('#category-filters .chip').forEach((c) => {
      c.classList.toggle('active', c === btn);
    });
    renderApps();
  });

  document.getElementById('apps-grid').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-open-app]');
    if (btn) openAppModal(btn.dataset.openApp);
  });

  const modal = document.getElementById('app-modal');
  document.getElementById('modal-close').addEventListener('click', () => modal.close());
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.close();
  });
}

bindEvents();
loadApps();
loadRepos();
