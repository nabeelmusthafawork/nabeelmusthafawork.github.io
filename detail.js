const GITHUB_USER = 'nabeelmusthafawork';
const DEFAULT_RELEASE_REPO = `${GITHUB_USER}/${GITHUB_USER}.github.io`;
const PLATFORM_LABELS = { android: 'Android', windows: 'Windows', linux: 'Linux' };

const PLAIN_REPO_COPY = {
  visionmodelreplacer: {
    title: 'Vision Model Replacer',
    desc: 'Lets an AI model with no vision capability see, control, and interact with your desktop or laptop screen. It turns screenshots into plain readable text with exact positions, then performs real clicks and typing locally on your computer without needing a GPU or cloud service.',
    img: 'assets/showcase-vision.webp',
  },
  'flagvault-machines': {
    title: 'Practice Lab Machines',
    desc: 'Stores ready-to-download practice security lab machines split into easy download parts so you can grab them directly without waiting on slow mirrors or bloated installers.',
    img: 'assets/showcase-tools.webp',
  },
  'veridian-wasteline-ctf': {
    title: 'Veridian Security Lab',
    desc: 'A self-contained two-layer security puzzle lab you import once into VirtualBox. It packs a second hidden machine inside the first, four flags to capture, and a plain step-by-step walkthrough PDF.',
    img: 'assets/showcase-vault.webp',
  },
  filesync: {
    title: 'File Sync',
    desc: 'A shared folder that automatically stays in sync across all your devices on the same Wi-Fi. It finds your other devices by itself, watches for changes, and gives you a simple live page to see what synced.',
    img: 'assets/showcase-filesync.webp',
  },
};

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
  let n = bytes, i = 0;
  while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
  return `${n.toFixed(n >= 10 || i === 0 ? 0 : 1)} ${units[i]}`;
}

function detectOS() {
  const ua = navigator.userAgent.toLowerCase();
  if (ua.includes('android')) return 'android';
  if (ua.includes('win')) return 'windows';
  if (ua.includes('linux')) return 'linux';
  return null;
}

function resolveDownloadUrl(app, dl) {
  if (dl.url) return dl.url;
  const repo = app.releaseRepo || DEFAULT_RELEASE_REPO;
  if (!app.tag || !dl.file) return `https://github.com/${repo}/releases`;
  return `https://github.com/${repo}/releases/download/${encodeURIComponent(app.tag)}/${encodeURIComponent(dl.file)}`;
}

function renderMarkdown(md) {
  const esc = escapeHtml(md);
  const blocks = [];
  const text = esc.replace(/```[^\n]*\n([\s\S]*?)```/g, (_, code) => {
    const idx = blocks.push(`<pre><code>${code.trimEnd()}</code></pre>`) - 1;
    return `@@CODE_${idx}@@`;
  });

  const fmtInline = (s) =>
    s
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\*([^*]+)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');

  const lines = text.split('\n');
  const out = [];
  let inList = false;

  const parseRow = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
  const isSep = (r) => /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(r.trim());

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trimEnd();
    if (/^@@CODE_\d+@@$/.test(line.trim())) {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(line.trim());
    } else if (line.includes('|') && i + 1 < lines.length && isSep(lines[i + 1])) {
      if (inList) { out.push('</ul>'); inList = false; }
      const headers = parseRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        rows.push(parseRow(lines[i]));
        i++;
      }
      i--;
      const thead = `<thead><tr>${headers.map((h) => `<th>${fmtInline(h)}</th>`).join('')}</tr></thead>`;
      const tbody = `<tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${fmtInline(c)}</td>`).join('')}</tr>`).join('')}</tbody>`;
      out.push(`<div class="table-wrap"><table>${thead}${tbody}</table></div>`);
    } else if (/^###\s+/.test(line)) {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<h3>${fmtInline(line.replace(/^###\s+/, ''))}</h3>`);
    } else if (/^##\s+/.test(line)) {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<h2>${fmtInline(line.replace(/^##\s+/, ''))}</h2>`);
    } else if (/^#\s+/.test(line)) {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<h1>${fmtInline(line.replace(/^#\s+/, ''))}</h1>`);
    } else if (/^---+$/.test(line.trim())) {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push('<hr />');
    } else if (/^[-*]\s+/.test(line)) {
      if (!inList) { out.push('<ul>'); inList = true; }
      out.push(`<li>${fmtInline(line.replace(/^[-*]\s+/, ''))}</li>`);
    } else if (!line.trim()) {
      if (inList) { out.push('</ul>'); inList = false; }
    } else {
      if (inList) { out.push('</ul>'); inList = false; }
      out.push(`<p>${fmtInline(line)}</p>`);
    }
  }
  if (inList) out.push('</ul>');
  return out.join('\n').replace(/@@CODE_(\d+)@@/g, (_, i) => blocks[Number(i)] || '');
}

function bindCtaHover(root = document) {
  // Subtle magnetic pull only; black->orange fill and arrow rotation are unified in CSS.
  if (typeof window.gsap === 'undefined') return;
  const g = window.gsap;
  root.querySelectorAll('.cta-btn').forEach((btn) => {
    if (btn.dataset.ctaBound) return;
    btn.dataset.ctaBound = '1';
    const text = btn.querySelector('.cta-text');
    let curX = 0, curY = 0;
    btn.addEventListener('mousemove', (e) => {
      const r = btn.getBoundingClientRect();
      const ox = r.left - curX + r.width / 2;
      const oy = r.top - curY + r.height / 2;
      const dx = e.clientX - ox;
      const dy = e.clientY - oy;
      curX = dx * 0.28;
      curY = dy * 0.28;
      g.to(btn, { x: curX, y: curY, duration: 0.28, ease: 'power2.out', overwrite: true });
      if (text) g.to(text, { x: dx * 0.1, y: dy * 0.1, duration: 0.28, ease: 'power2.out', overwrite: true });
    });
    btn.addEventListener('mouseleave', () => {
      curX = 0; curY = 0;
      g.to(btn, { x: 0, y: 0, duration: 0.65, ease: 'elastic.out(1.05, 0.45)', overwrite: true });
      if (text) g.to(text, { x: 0, y: 0, duration: 0.65, ease: 'elastic.out(1.05, 0.45)', overwrite: true });
    });
  });
}

function initCommonMotion() {
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && typeof window.Lenis !== 'undefined') {
    const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const lenis = new window.Lenis({
      lerp: isTouch ? 0.055 : 0.045,
      wheelMultiplier: 0.14,
      touchMultiplier: 0.24,
      smoothWheel: true,
      syncTouch: isTouch,
      syncTouchLerp: 0.045,
    });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
  }
  if (typeof window.gsap !== 'undefined') {
    const g = window.gsap;
    g.from('.product-media, .product-info > *', {
      y: 26,
      opacity: 0,
      scale: 0.96,
      duration: 0.65,
      stagger: 0.06,
      ease: 'back.out(1.5)',
      clearProps: 'transform,opacity',
    });
    bindCtaHover(document);
  }
}

/* =========================
   DEDICATED APP PAGE (app.html?id=...)
   ========================= */
async function initAppPage() {
  const params = new URLSearchParams(window.location.search);
  const slug = params.get('id');
  const os = detectOS();

  try {
    const res = await fetch('apps.json', { cache: 'no-store' });
    const data = await res.json();
    const apps = Array.isArray(data.apps) ? data.apps : [];
    const app = apps.find((a) => a.slug === slug) || apps[0];
    if (!app) {
      document.getElementById('prod-title').textContent = 'App not found';
      return;
    }

    document.title = `${app.name} — Nabeel Musthafa`;
    document.getElementById('crumb-name').textContent = app.name;
    document.getElementById('prod-logo').src = app.cover || 'assets/app-ember.svg';
    document.getElementById('prod-logo').alt = `${app.name} logo`;
    document.getElementById('prod-title').textContent = app.name;
    document.getElementById('prod-summary').textContent = app.summary || '';
    document.getElementById('prod-desc').textContent = app.description || '';

    const whatsNew = Array.isArray(app.whatsNew) ? app.whatsNew.filter(Boolean) : [];
    if (whatsNew.length) {
      const section = document.getElementById('whats-new-section');
      section.hidden = false;
      document.getElementById('whats-new-date').textContent = app.whatsNewDate || 'Latest update';
      document.getElementById('whats-new-list').innerHTML = whatsNew.map((item) => `<li>${escapeHtml(item)}</li>`).join('');
    }

    const platforms = [...new Set((app.downloads || []).map((d) => d.platform))];
    document.getElementById('prod-badges').innerHTML = [
      app.version ? `<span class="detail-badge">${escapeHtml(app.version)}</span>` : '',
      app.category ? `<span class="detail-badge">${escapeHtml(app.category)}</span>` : '',
      ...platforms.map((p) => `<span class="detail-badge is-accent">${escapeHtml(PLATFORM_LABELS[p] || p)}</span>`),
    ].join('');

    const dlWrap = document.getElementById('prod-downloads');
    const renderDls = (assetMap) => {
      const ordered = [...(app.downloads || [])].sort((a, b) => (a.platform === os ? -1 : b.platform === os ? 1 : 0));
      dlWrap.innerHTML = ordered
        .map((dl) => {
          if (dl.pending) {
            return `
              <div class="product-dl-row is-pending">
                <div>
                  <strong>${escapeHtml((PLATFORM_LABELS[dl.platform] || dl.platform) + (dl.platform === os ? ' · Your device' : ''))}</strong>
                  <span>${escapeHtml(dl.label || 'Coming soon')}</span>
                </div>
                <span class="detail-pending-pill">Coming soon</span>
              </div>`;
          }
          const meta = assetMap && dl.file ? assetMap.get(dl.file) : null;
          const url = meta?.url || resolveDownloadUrl(app, dl);
          const bits = [dl.label || dl.file || 'Direct download'];
          if (meta?.size) bits.push(formatBytes(meta.size));
          if (typeof meta?.downloads === 'number') bits.push(`${meta.downloads} downloads`);
          return `
            <div class="product-dl-row">
              <div>
                <strong>${escapeHtml((PLATFORM_LABELS[dl.platform] || dl.platform) + (dl.platform === os ? ' · Your device' : ''))}</strong>
                <span>${escapeHtml(bits.join(' · '))}</span>
              </div>
              <a class="cta-btn cta-large" href="${escapeHtml(url)}">
                <span class="cta-hover-fill" aria-hidden="true"></span>
                <span class="cta-text">Download</span>
                <span class="cta-arrow" aria-hidden="true">
                  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v8M4 8l4 4 4-4M3 14h10" /></svg>
                </span>
              </a>
            </div>`;
        })
        .join('');
      bindCtaHover(dlWrap);
    };
    renderDls(null);

    const repo = app.releaseRepo || DEFAULT_RELEASE_REPO;
    const links = [];
    if (app.tag) {
      const [o, n] = repo.split('/');
      links.push(`<a href="https://github.com/${encodeURIComponent(o)}/${encodeURIComponent(n)}/releases/tag/${encodeURIComponent(app.tag)}" target="_blank" rel="noopener">Release notes on GitHub ↗</a>`);
    }
    if (app.sourceUrl) links.push(`<a href="${escapeHtml(app.sourceUrl)}" target="_blank" rel="noopener">Source code ↗</a>`);
    document.getElementById('prod-links').innerHTML = links.join('');

    // Fetch live file sizes & download counts
    if (app.tag) {
      fetch(`https://api.github.com/repos/${repo}/releases/tags/${encodeURIComponent(app.tag)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!data?.assets) return;
          const map = new Map();
          data.assets.forEach((a) => map.set(a.name, { size: a.size, downloads: a.download_count, url: a.browser_download_url }));
          renderDls(map);
        })
        .catch(() => {});
    }

    // More apps strip
    const others = apps.filter((a) => a.slug !== app.slug);
    document.getElementById('more-apps-grid').innerHTML = others
      .map(
        (a) => `
        <a class="more-card" href="app.html?id=${encodeURIComponent(a.slug)}">
          <img src="${escapeHtml(a.cover || 'assets/app-ember.svg')}" alt="${escapeHtml(a.name)}" />
          <div>
            <strong>${escapeHtml(a.name)}</strong>
            <span>${escapeHtml(a.category || 'App')}</span>
          </div>
        </a>`
      )
      .join('');
  } catch {
    document.getElementById('prod-title').textContent = 'Could not load app';
  }
  initCommonMotion();
}

/* =========================
   DEDICATED PROJECT PAGE (project.html?repo=...)
   ========================= */
async function initProjectPage() {
  const params = new URLSearchParams(window.location.search);
  const repoName = params.get('repo') || 'visionmodelreplacer';
  const plain = PLAIN_REPO_COPY[repoName];
  const ghUrl = `https://github.com/${GITHUB_USER}/${encodeURIComponent(repoName)}`;

  document.title = `${plain?.title || repoName} — Nabeel Musthafa`;
  document.getElementById('proj-crumb-name').textContent = plain?.title || repoName;
  document.getElementById('proj-title').textContent = plain?.title || repoName;
  document.getElementById('proj-desc').textContent = plain?.desc || '';
  document.getElementById('proj-thumb').src = plain?.img || 'assets/showcase-tools.webp';
  document.getElementById('proj-thumb').alt = plain?.title || repoName;
  document.getElementById('proj-slug').textContent = `${GITHUB_USER}/${repoName}`;
  document.getElementById('proj-gh-btn').href = ghUrl;
  document.getElementById('proj-nav-gh').href = ghUrl;

  // Tabs
  document.querySelectorAll('.repo-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      document.querySelectorAll('.repo-tab').forEach((t) => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });
      document.getElementById('tab-readme').classList.toggle('is-active', target === 'readme');
      document.getElementById('tab-files').classList.toggle('is-active', target === 'files');
      if (typeof window.gsap !== 'undefined') {
        window.gsap.fromTo(
          document.getElementById(target === 'readme' ? 'tab-readme' : 'tab-files'),
          { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: 0.36, ease: 'back.out(1.5)', clearProps: 'transform,opacity' }
        );
      }
    });
  });

  async function loadFiles(path = '') {
    const crumb = document.getElementById('proj-crumb');
    const list = document.getElementById('proj-files');
    const parts = path ? path.split('/').filter(Boolean) : [];
    crumb.innerHTML = [
      `<button type="button" class="crumb-btn" data-path="">${escapeHtml(repoName)}</button>`,
      ...parts.map((p, i) => `<span>/</span><button type="button" class="crumb-btn" data-path="${escapeHtml(parts.slice(0, i + 1).join('/'))}">${escapeHtml(p)}</button>`),
    ].join('');
    list.innerHTML = `<div class="file-row"><span class="file-row-name">Loading files…</span></div>`;
    try {
      const res = await fetch(`https://api.github.com/repos/${GITHUB_USER}/${encodeURIComponent(repoName)}/contents/${path}`);
      if (!res.ok) throw new Error('err');
      const items = await res.json();
      items.sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === 'dir' ? -1 : 1));
      list.innerHTML = items
        .map((it) =>
          it.type === 'dir'
            ? `<button type="button" class="file-row" data-dir="${escapeHtml(it.path)}"><span class="file-row-name">📁 ${escapeHtml(it.name)}</span><span class="file-row-size">folder</span></button>`
            : `<a class="file-row" href="${escapeHtml(it.html_url)}" target="_blank" rel="noopener"><span class="file-row-name">📄 ${escapeHtml(it.name)}</span><span class="file-row-size">${escapeHtml(formatBytes(it.size))}</span></a>`
        )
        .join('');
      if (typeof window.gsap !== 'undefined') {
        window.gsap.fromTo(list.querySelectorAll('.file-row'),
          { opacity: 0, x: -12 },
          { opacity: 1, x: 0, duration: 0.3, stagger: 0.025, ease: 'power2.out', clearProps: 'transform,opacity' }
        );
      }
    } catch {
      list.innerHTML = `<div class="file-row"><span class="file-row-name">Could not load files right now.</span></div>`;
    }
  }

  document.getElementById('proj-crumb').addEventListener('click', (e) => {
    const b = e.target.closest('.crumb-btn');
    if (b) loadFiles(b.dataset.path || '');
  });
  document.getElementById('proj-files').addEventListener('click', (e) => {
    const d = e.target.closest('[data-dir]');
    if (d) loadFiles(d.dataset.dir);
  });

  // Repo meta + README + Files + More repos
  try {
    const [repoRes, readmeRes, allRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${GITHUB_USER}/${encodeURIComponent(repoName)}`),
      fetch(`https://api.github.com/repos/${GITHUB_USER}/${encodeURIComponent(repoName)}/readme`),
      fetch(`https://api.github.com/users/${GITHUB_USER}/repos?sort=pushed&per_page=100`),
    ]);
    if (repoRes.ok) {
      const r = await repoRes.json();
      const updated = new Date(r.pushed_at).toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
      document.getElementById('proj-badges').innerHTML = [
        r.language ? `<span class="detail-badge is-accent">${escapeHtml(r.language)}</span>` : '<span class="detail-badge is-accent">Open Source</span>',
        `<span class="detail-badge">Updated ${escapeHtml(updated)}</span>`,
        r.stargazers_count > 0 ? `<span class="detail-badge">★ ${r.stargazers_count}</span>` : '',
      ].join('');
      if (!plain?.desc && r.description) document.getElementById('proj-desc').textContent = r.description;
    }
    if (readmeRes.ok) {
      const d = await readmeRes.json();
      const binary = atob((d.content || '').replace(/\n/g, ''));
      const md = new TextDecoder('utf-8').decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
      document.getElementById('proj-readme').innerHTML = renderMarkdown(md);
    } else {
      document.getElementById('proj-readme').innerHTML = `<p>${escapeHtml(plain?.desc || 'No README file found for this repository yet.')}</p>`;
    }
    if (allRes.ok) {
      const all = await allRes.json();
      const others = all.filter((r) => !r.fork && r.name !== `${GITHUB_USER}.github.io` && r.name !== repoName);
      document.getElementById('more-repos-grid').innerHTML = others
        .map((r) => {
          const p = PLAIN_REPO_COPY[r.name];
          return `
            <a class="more-card" href="project.html?repo=${encodeURIComponent(r.name)}">
              <img src="${escapeHtml(p?.img || 'assets/showcase-tools.webp')}" alt="${escapeHtml(p?.title || r.name)}" />
              <div>
                <strong>${escapeHtml(p?.title || r.name)}</strong>
                <span>${escapeHtml(r.language || 'Project')}</span>
              </div>
            </a>`;
        })
        .join('');
    }
  } catch { /* graceful fallback */ }

  loadFiles('');
  initCommonMotion();
}

window.addEventListener('load', () => {
  if (document.getElementById('app-detail-main')) initAppPage();
  else if (document.getElementById('project-detail-main')) initProjectPage();
});
