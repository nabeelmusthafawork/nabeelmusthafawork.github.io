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
  if (!app.tag || !dl.file) return `https://github.com/${repo}/releases`;
  return `https://github.com/${repo}/releases/download/${encodeURIComponent(app.tag)}/${encodeURIComponent(dl.file)}`;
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

function buildCategoryFilters() {
  const wrap = document.getElementById('category-filters');
  const categories = [...new Set(state.apps.map((a) => a.category).filter(Boolean))].sort();
  if (categories.length <= 1) {
    wrap.innerHTML = '';
    return;
  }
  wrap.innerHTML = ['all', ...categories]
    .map((cat) => {
      const label = cat === 'all' ? 'All' : cat;
      const active = state.category === cat ? 'active' : '';
      return `<button type="button" class="cat-btn ${active}" data-category="${escapeHtml(cat)}">${escapeHtml(label)}</button>`;
    })
    .join('');
}

function renderApps() {
  const list = document.getElementById('apps-list');
  const count = state.apps.length;
  document.getElementById('apps-count').textContent = String(count);
  document.getElementById('meta-apps').textContent = `${count} ${count === 1 ? 'app' : 'apps'} published`;

  if (count === 0) {
    list.innerHTML = `<p class="empty-note">The first five releases are being prepared. Direct downloads for Android, Windows, and Linux will appear here as they ship.</p>`;
    return;
  }

  const q = state.appQuery.trim().toLowerCase();
  const filtered = state.apps.filter((app) => {
    const platforms = (app.downloads || []).map((d) => d.platform);
    const matchPlatform = state.platform === 'all' || platforms.includes(state.platform);
    const matchCategory = state.category === 'all' || app.category === state.category;
    const hay = `${app.name} ${app.summary || ''} ${app.category || ''} ${platforms.join(' ')}`.toLowerCase();
    return matchPlatform && matchCategory && (!q || hay.includes(q));
  });

  if (filtered.length === 0) {
    list.innerHTML = `<p class="empty-note">No apps match this filter.</p>`;
    return;
  }

  list.innerHTML = filtered
    .map((app, idx) => {
      const num = String(idx + 1).padStart(2, '0');
      const platforms = [...new Set((app.downloads || []).map((d) => d.platform))];
      const platformHtml = platforms
        .map((p) => {
          const cls = p === state.detectedOS ? 'match' : '';
          return `<span class="${cls}">${escapeHtml(PLATFORM_LABELS[p] || p)}</span>`;
        })
        .join('');
      const preferred = getPreferredDownload(app);
      const dlLink = preferred
        ? `<a class="row-link primary" href="${escapeHtml(resolveDownloadUrl(app, preferred))}">Download</a>`
        : '';
      return `
        <article class="app-row">
          <span class="row-index">${num}</span>
          <div class="app-info">
            <h3 class="app-name">${escapeHtml(app.name)}</h3>
            <p class="app-summary">${escapeHtml(app.summary || '')}</p>
          </div>
          <div class="app-platforms">${platformHtml}</div>
          <div class="row-actions">
            ${dlLink}
            <button type="button" class="row-link" data-open-app="${escapeHtml(app.slug)}">Details</button>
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
            <a class="btn btn-primary btn-sm" href="${escapeHtml(url)}">Download</a>
          </div>
        `;
      })
      .join('');
  };

  renderRows(null);

  const links = [];
  const repo = app.releaseRepo || DEFAULT_RELEASE_REPO;
  if (app.tag) {
    const [owner, name] = repo.split('/');
    links.push(`<a href="https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/releases/tag/${encodeURIComponent(app.tag)}" target="_blank" rel="noopener">Release notes</a>`);
  }
  if (app.sourceUrl) {
    links.push(`<a href="${escapeHtml(app.sourceUrl)}" target="_blank" rel="noopener">Source code</a>`);
  }
  document.getElementById('modal-links').innerHTML = links.join('');

  modal.showModal();

  if (app.tag) {
    const assetMap = await fetchReleaseMeta(repo, app.tag);
    if (assetMap) renderRows(assetMap);
  }
}

function renderRepos() {
  const list = document.getElementById('repos-list');
  const q = state.repoQuery.trim().toLowerCase();
  const filtered = state.repos.filter((repo) => {
    if (!q) return true;
    const hay = `${repo.name} ${repo.description || ''} ${repo.language || ''}`.toLowerCase();
    return hay.includes(q);
  });

  if (filtered.length === 0) {
    list.innerHTML = `<p class="empty-note">No repositories match "${escapeHtml(state.repoQuery)}".</p>`;
    return;
  }

  list.innerHTML = filtered
    .map((repo) => {
      const updated = new Date(repo.pushed_at).toLocaleDateString(undefined, {
        month: 'short',
        year: 'numeric',
      });
      const stars = repo.stargazers_count > 0 ? ` · ${repo.stargazers_count} stars` : '';
      return `
        <article class="repo-row">
          <div class="repo-top">
            <a class="repo-name" href="${escapeHtml(repo.html_url)}" target="_blank" rel="noopener">${escapeHtml(repo.name)}</a>
            <span class="repo-lang">${escapeHtml(repo.language || '')}</span>
          </div>
          ${repo.description ? `<p class="repo-desc">${escapeHtml(repo.description)}</p>` : ''}
          <span class="repo-meta">Updated ${escapeHtml(updated)}${stars}</span>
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
  buildCategoryFilters();
  renderApps();
}

async function loadRepos() {
  const list = document.getElementById('repos-list');
  try {
    const res = await fetch(`https://api.github.com/users/${GITHUB_USER}/repos?sort=pushed&per_page=100`);
    if (!res.ok) throw new Error('GitHub API error');
    const all = await res.json();
    state.repos = all.filter((r) => !r.fork && r.name !== `${GITHUB_USER}.github.io`);
    document.getElementById('repos-count').textContent = String(state.repos.length);
    renderRepos();
  } catch {
    document.getElementById('repos-count').textContent = '—';
    list.innerHTML = `<p class="empty-note">Could not load repositories right now. <a href="https://github.com/${GITHUB_USER}?tab=repositories" target="_blank" rel="noopener" style="color:var(--accent);">Open GitHub</a></p>`;
  }
}

function bindEvents() {
  document.getElementById('meta-os').textContent = state.detectedOS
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
    document.querySelectorAll('#platform-filters .tab').forEach((t) => {
      const active = t === btn;
      t.classList.toggle('active', active);
      t.setAttribute('aria-selected', String(active));
    });
    renderApps();
  });

  document.getElementById('category-filters').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-category]');
    if (!btn) return;
    state.category = btn.dataset.category;
    document.querySelectorAll('#category-filters .cat-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
    });
    renderApps();
  });

  document.getElementById('apps-list').addEventListener('click', (e) => {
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
