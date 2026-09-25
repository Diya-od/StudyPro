/* ============================================
   CODING-TRACKER.JS - DSA, LeetCode, Projects
   ============================================ */

const DSA_TOPICS = [
  { name: 'Arrays & Strings', total: 50 },
  { name: 'Two Pointers', total: 20 },
  { name: 'Sliding Window', total: 15 },
  { name: 'Linked Lists', total: 25 },
  { name: 'Stacks & Queues', total: 20 },
  { name: 'Binary Search', total: 25 },
  { name: 'Trees & BST', total: 40 },
  { name: 'Graphs & BFS/DFS', total: 35 },
  { name: 'Dynamic Programming', total: 50 },
  { name: 'Greedy Algorithms', total: 20 },
  { name: 'Backtracking', total: 15 },
  { name: 'Heaps & Priority Queue', total: 20 },
  { name: 'Tries', total: 10 },
  { name: 'Segment Trees', total: 8 },
  { name: 'Bit Manipulation', total: 15 },
];

const RESUME_ITEMS = [
  '✅ At least 2 strong projects',
  '✅ Internship / Work Experience',
  '✅ Competitive Programming ratings',
  '✅ GitHub profile active',
  '✅ LinkedIn profile complete',
  '✅ Skills section (Languages, Frameworks)',
  '✅ Relevant coursework listed',
  '✅ Achievements / Awards',
  '✅ Open source contributions',
  '✅ Certifications (if any)',
  '✅ Clean 1-page format',
  '✅ ATS-friendly formatting',
];

function getCodingData() { return SD.get(SD.KEYS.CODING) || {}; }
function saveCodingData(data) { SD.set(SD.KEYS.CODING, data); }

document.addEventListener('DOMContentLoaded', () => {
  loadLCProgress();
  renderDSATopics();
  renderContests();
  renderProjects();
  renderCompanies();
  renderResumeChecklist();
});

/* ---- LeetCode ---- */
function loadLCProgress() {
  const data = getCodingData();
  const lc = data.leetcode || { easy: {solved:0,total:840}, medium: {solved:0,total:1760}, hard: {solved:0,total:740} };
  ['easy','medium','hard'].forEach(d => {
    const s = document.getElementById(`lc-${d}-solved`);
    const t = document.getElementById(`lc-${d}-total`);
    if (s) s.value = lc[d]?.solved || 0;
    if (t) t.value = lc[d]?.total || { easy:840, medium:1760, hard:740 }[d];
    updateLCRing(d, lc[d]?.solved || 0, lc[d]?.total || 1);
    const countEl = document.getElementById(`lc-${d}-count`);
    if (countEl) countEl.textContent = lc[d]?.solved || 0;
  });
}

function updateLCRing(difficulty, solved, total) {
  const arc = document.getElementById(`lc-${difficulty}-arc`);
  if (!arc) return;
  const pct = total > 0 ? solved / total : 0;
  const circumference = 314;
  arc.style.strokeDashoffset = circumference * (1 - pct);
}

function saveLCProgress() {
  const data = getCodingData();
  data.leetcode = {
    easy:   { solved: parseInt(document.getElementById('lc-easy-solved')?.value)||0, total: parseInt(document.getElementById('lc-easy-total')?.value)||840 },
    medium: { solved: parseInt(document.getElementById('lc-med-solved')?.value)||0,  total: parseInt(document.getElementById('lc-med-total')?.value)||1760 },
    hard:   { solved: parseInt(document.getElementById('lc-hard-solved')?.value)||0, total: parseInt(document.getElementById('lc-hard-total')?.value)||740 }
  };
  saveCodingData(data);
  loadLCProgress();
  App.toast('LeetCode progress saved!', 'success');
}

/* ---- DSA Tracker ---- */
function renderDSATopics() {
  const container = document.getElementById('dsa-topics-list');
  if (!container) return;
  const data = getCodingData();
  const solved = data.dsa || {};

  container.innerHTML = DSA_TOPICS.map(topic => {
    const done = solved[topic.name] || 0;
    const pct = Math.round((done / topic.total) * 100);
    const cls = pct === 100 ? 'success' : pct >= 50 ? 'primary' : 'warning';
    return `
    <div style="margin-bottom:12px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <span style="font-size:0.85rem;font-weight:500;">${topic.name}</span>
        <div style="display:flex;align-items:center;gap:8px;">
          <input type="number" min="0" max="${topic.total}" value="${done}" style="width:55px;padding:2px 6px;font-size:0.8rem;" onchange="updateDSA('${topic.name}',this.value)" />
          <span style="font-size:0.8rem;color:var(--text-muted);">/${topic.total}</span>
          <span class="badge badge-${cls}" style="min-width:45px;justify-content:center;">${pct}%</span>
        </div>
      </div>
      <div class="progress-bar-wrap" style="height:6px;">
        <div class="progress-bar" style="width:${pct}%;background:var(--color-${cls});"></div>
      </div>
    </div>`;
  }).join('');
}

function updateDSA(topic, value) {
  const data = getCodingData();
  if (!data.dsa) data.dsa = {};
  data.dsa[topic] = parseInt(value) || 0;
  saveCodingData(data);
  renderDSATopics();
}

/* ---- Contests ---- */
function addContest() {
  const name = document.getElementById('contest-name')?.value.trim();
  const platform = document.getElementById('contest-platform')?.value.trim();
  if (!name || !platform) { App.toast('Platform and contest name required', 'error'); return; }

  const contest = {
    id: SD.genId(), platform, name,
    date: document.getElementById('contest-date')?.value || '',
    rank: parseInt(document.getElementById('contest-rank')?.value) || null,
    solved: parseInt(document.getElementById('contest-solved')?.value) || 0,
  };

  const data = getCodingData();
  if (!data.contests) data.contests = [];
  data.contests.unshift(contest);
  saveCodingData(data);

  ['contest-name','contest-platform','contest-date','contest-rank','contest-solved'].forEach(id => {
    const el = document.getElementById(id); if (el) el.value = '';
  });
  renderContests();
  App.toast('Contest logged!', 'success');
}

function renderContests() {
  const container = document.getElementById('contests-list');
  if (!container) return;
  const contests = getCodingData().contests || [];
  if (contests.length === 0) {
    container.innerHTML = `<div class="empty-state" style="padding:24px 0;"><i class="fas fa-trophy"></i><p>No contests logged yet. Add your first contest!</p></div>`;
    return;
  }
  const platformColors = { Codeforces: 'danger', LeetCode: 'warning', CodeChef: 'accent', HackerRank: 'success', AtCoder: 'primary' };
  container.innerHTML = contests.map(c => `
    <div class="assignment-item" style="margin-bottom:8px;">
      <div class="assignment-info">
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="badge badge-${platformColors[c.platform]||'primary'}">${c.platform}</span>
          <span style="font-weight:600;">${c.name}</span>
        </div>
        <div class="assignment-meta" style="margin-top:6px;">
          ${c.date ? `<span><i class="fas fa-calendar"></i> ${c.date}</span>` : ''}
          ${c.rank ? `<span>🏅 Rank: <strong>${c.rank}</strong></span>` : ''}
          <span>✅ Solved: <strong>${c.solved}</strong></span>
        </div>
      </div>
      <button class="btn-icon" onclick="deleteContest('${c.id}')" style="color:var(--color-danger);"><i class="fas fa-trash"></i></button>
    </div>`).join('');
}

function deleteContest(id) {
  const data = getCodingData();
  data.contests = (data.contests||[]).filter(c => c.id !== id);
  saveCodingData(data);
  renderContests();
}

/* ---- Projects ---- */
function saveProject() {
  const name = document.getElementById('proj-name')?.value.trim();
  if (!name) { App.toast('Project name required', 'error'); return; }
  const project = {
    id: SD.genId(), name,
    status: document.getElementById('proj-status')?.value || 'Idea',
    tech: document.getElementById('proj-tech')?.value || '',
    github: document.getElementById('proj-github')?.value || '',
    desc: document.getElementById('proj-desc')?.value || '',
  };
  const data = getCodingData();
  if (!data.projects) data.projects = [];
  data.projects.unshift(project);
  saveCodingData(data);
  closeModal('add-project-modal');
  renderProjects();
  App.toast('Project saved!', 'success');
}

function renderProjects() {
  const container = document.getElementById('projects-list');
  if (!container) return;
  const projects = getCodingData().projects || [];
  if (projects.length === 0) {
    container.innerHTML = `<div class="empty-state" style="padding:24px 0;"><i class="fas fa-rocket"></i><p>No projects yet. Add your first project!</p></div>`;
    return;
  }
  const statusColors = { 'Idea': 'accent', 'In Progress': 'warning', 'Done': 'success', 'Paused': 'secondary' };
  container.innerHTML = projects.map(p => `
    <div class="assignment-item" style="margin-bottom:8px;">
      <div class="assignment-info">
        <div style="display:flex;align-items:center;gap:8px;">
          <span class="badge badge-${statusColors[p.status]||'primary'}">${p.status}</span>
          <span style="font-weight:700;">${p.name}</span>
          ${p.github ? `<a href="${p.github}" target="_blank" rel="noopener" style="font-size:0.8rem;"><i class="fab fa-github"></i></a>` : ''}
        </div>
        <div class="assignment-meta" style="margin-top:4px;">
          ${p.tech ? `<span><i class="fas fa-layer-group"></i> ${p.tech}</span>` : ''}
          ${p.desc ? `<span>${p.desc.slice(0,80)}</span>` : ''}
        </div>
      </div>
      <button class="btn-icon" onclick="deleteProject('${p.id}')" style="color:var(--color-danger);"><i class="fas fa-trash"></i></button>
    </div>`).join('');
}

function deleteProject(id) {
  const data = getCodingData();
  data.projects = (data.projects||[]).filter(p => p.id !== id);
  saveCodingData(data);
  renderProjects();
}

/* ---- Companies ---- */
function addCompany() {
  const name = document.getElementById('company-name')?.value.trim();
  if (!name) { App.toast('Company name required', 'error'); return; }
  const company = {
    id: SD.genId(), name,
    tier: document.getElementById('company-tier')?.value || 'Wishlist',
    status: document.getElementById('company-status')?.value || 'Wishlist',
  };
  const data = getCodingData();
  if (!data.companies) data.companies = [];
  data.companies.push(company);
  saveCodingData(data);
  document.getElementById('company-name').value = '';
  renderCompanies();
  App.toast('Company added!', 'success');
}

function renderCompanies() {
  const container = document.getElementById('companies-list');
  if (!container) return;
  const companies = getCodingData().companies || [];
  if (companies.length === 0) {
    container.innerHTML = `<div class="empty-state" style="padding:24px 0;"><i class="fas fa-building"></i><p>Add your dream companies!</p></div>`;
    return;
  }
  const tierColors = { FAANG: 'danger', Product: 'primary', Service: 'accent', Startup: 'warning' };
  const statusColors = { Wishlist: 'secondary', Applied: 'primary', OA: 'accent', Interview: 'warning', Offer: 'success', Rejected: 'danger' };
  container.innerHTML = companies.map(c => `
    <div class="assignment-item" style="margin-bottom:8px;">
      <div class="assignment-info">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span style="font-weight:700;">${c.name}</span>
          <span class="badge badge-${tierColors[c.tier]||'primary'}">${c.tier}</span>
          <select style="width:auto;font-size:0.8rem;padding:2px 6px;" onchange="updateCompanyStatus('${c.id}',this.value)">
            ${['Wishlist','Applied','OA','Interview','Offer','Rejected'].map(s => `<option value="${s}" ${c.status===s?'selected':''}>${s}</option>`).join('')}
          </select>
        </div>
      </div>
      <button class="btn-icon" onclick="deleteCompany('${c.id}')" style="color:var(--color-danger);"><i class="fas fa-trash"></i></button>
    </div>`).join('');
}

function updateCompanyStatus(id, status) {
  const data = getCodingData();
  const c = (data.companies||[]).find(x => x.id === id);
  if (c) c.status = status;
  saveCodingData(data);
}

function deleteCompany(id) {
  const data = getCodingData();
  data.companies = (data.companies||[]).filter(c => c.id !== id);
  saveCodingData(data);
  renderCompanies();
}

/* ---- Resume Checklist ---- */
function renderResumeChecklist() {
  const container = document.getElementById('resume-checklist');
  if (!container) return;
  const data = getCodingData();
  const checks = data.resumeChecks || {};
  const done = RESUME_ITEMS.filter((_,i) => checks[i]).length;

  let html = `
  <div style="margin-bottom:16px;">
    <div style="display:flex;justify-content:space-between;font-size:0.85rem;margin-bottom:6px;"><span>Completion</span><span>${done}/${RESUME_ITEMS.length}</span></div>
    <div class="progress-bar-wrap"><div class="progress-bar" style="width:${Math.round((done/RESUME_ITEMS.length)*100)}%"></div></div>
  </div>`;

  html += RESUME_ITEMS.map((item, i) => `
    <div class="assignment-item" style="margin-bottom:8px;">
      <div class="assignment-checkbox ${checks[i] ? 'checked' : ''}" onclick="toggleResumeItem(${i})">
        ${checks[i] ? '<i class="fas fa-check" style="font-size:10px;"></i>' : ''}
      </div>
      <div class="assignment-info">
        <div style="font-size:0.9rem;${checks[i]?'text-decoration:line-through;color:var(--text-muted);':''}">${item}</div>
      </div>
    </div>`).join('');

  container.innerHTML = html;
}

function toggleResumeItem(index) {
  const data = getCodingData();
  if (!data.resumeChecks) data.resumeChecks = {};
  data.resumeChecks[index] = !data.resumeChecks[index];
  saveCodingData(data);
  renderResumeChecklist();
}

/* ============================================================
   GITHUB + LEETCODE LIVE DATA INTEGRATION
   ============================================================ */

const CH_KEY = 'sd_coding_hub_profiles';

function getCHProfiles() {
  try { return JSON.parse(localStorage.getItem(CH_KEY) || '{}'); } catch { return {}; }
}
function saveCHProfiles(data) { localStorage.setItem(CH_KEY, JSON.stringify(data)); }

document.addEventListener('DOMContentLoaded', function () {
  const profiles = getCHProfiles();
  if (profiles.leetcode) restoreLeetCodeUI(profiles.leetcode);
  if (profiles.github)   restoreGitHubUI(profiles.github);
});

/* ════════════════════════════════════════════════════════
   LEETCODE  — multi-API fallback chain
   API 1: leetcode-stats-api.herokuapp.com  (most reliable)
   API 2: lcid.vercel.app                   (backup)
   API 3: alfa-leetcode-api.onrender.com    (backup)
   ════════════════════════════════════════════════════════ */

async function tryFetchLeetCode(username) {
  const apis = [
    {
      url: `https://leetcode-stats-api.herokuapp.com/${encodeURIComponent(username)}`,
      map: d => ({
        totalSolved:  d.totalSolved,
        easySolved:   d.easySolved,
        mediumSolved: d.mediumSolved,
        hardSolved:   d.hardSolved,
        ranking:      d.ranking,
        streak:       d.streak || 0,
        recentAC:     d.recentSubmissions || [],
        totalEasy:    d.totalEasy   || 840,
        totalMedium:  d.totalMedium || 1760,
        totalHard:    d.totalHard   || 740
      }),
      validate: d => d && typeof d.totalSolved === 'number'
    },
    {
      url: `https://alfa-leetcode-api.onrender.com/${encodeURIComponent(username)}`,
      map: d => ({
        totalSolved:  d.totalSolved,
        easySolved:   d.easySolved,
        mediumSolved: d.mediumSolved,
        hardSolved:   d.hardSolved,
        ranking:      d.ranking,
        streak:       d.streak || 0,
        recentAC:     d.recentAcSubmissionList || [],
        totalEasy:    840,
        totalMedium:  1760,
        totalHard:    740
      }),
      validate: d => d && typeof d.totalSolved === 'number'
    },
    {
      // Third fallback: lcid.vercel.app
      url: `https://lcid.vercel.app/userProfile/${encodeURIComponent(username)}`,
      map: d => ({
        totalSolved:  d.totalSolved || (d.submitStats?.acSubmissionNum?.[0]?.count || 0),
        easySolved:   d.easySolved  || (d.submitStats?.acSubmissionNum?.[1]?.count || 0),
        mediumSolved: d.mediumSolved || (d.submitStats?.acSubmissionNum?.[2]?.count || 0),
        hardSolved:   d.hardSolved  || (d.submitStats?.acSubmissionNum?.[3]?.count || 0),
        ranking:      d.profile?.ranking || d.ranking || 0,
        streak:       0,
        recentAC:     [],
        totalEasy:    840, totalMedium: 1760, totalHard: 740
      }),
      validate: d => d && (d.totalSolved !== undefined || d.submitStats)
    }
  ];

  let lastErr = null;
  for (const api of apis) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000); // 8s timeout per API
      const resp = await fetch(api.url, { signal: ctrl.signal });
      clearTimeout(timer);
      if (!resp.ok) { lastErr = `HTTP ${resp.status}`; continue; }
      const raw = await resp.json();
      if (!api.validate(raw)) { lastErr = 'Invalid response shape'; continue; }
      return api.map(raw); // success
    } catch (e) {
      lastErr = e.name === 'AbortError' ? 'Timeout' : e.message;
    }
  }
  throw new Error(lastErr || 'All LeetCode APIs failed');
}

function connectLeetCode() {
  const username = (document.getElementById('lc-username-input')?.value || '').trim();
  if (!username) { App.toast('Enter your LeetCode username', 'error'); return; }

  const btn     = document.getElementById('lc-connect-btn');
  const loadEl  = document.getElementById('lc-loading-msg');  // spinner — separate from stat elements
  const liveEl  = document.getElementById('lc-live-stats');
  const formEl  = document.getElementById('lc-connect-form');

  btn.disabled  = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Fetching…';

  // Show spinner WITHOUT touching lc-live-stats innerHTML
  if (loadEl) loadEl.style.display = 'flex';
  if (liveEl) liveEl.style.display = 'none'; // hide stale data while loading

  tryFetchLeetCode(username)
    .then(stats => {
      btn.disabled  = false;
      btn.innerHTML = '<i class="fas fa-link"></i> Connect';
      if (loadEl) loadEl.style.display = 'none';

      const profile = { username, ...stats, fetchedAt: Date.now() };
      const profiles = getCHProfiles();
      profiles.leetcode = profile;
      saveCHProfiles(profiles);

      // Hide connect form, populate elements, show live stats
      if (formEl) formEl.style.display = 'none';
      restoreLeetCodeUI(profile);

      App.toast(`LeetCode @${username} connected! ✅`, 'success');

      if (window.StudyNotif) {
        StudyNotif.send('LeetCode Connected 🎯',
          `${username} — Rank #${Number(stats.ranking).toLocaleString()}`,
          'coding-hub.html');
      }
    })
    .catch(err => {
      btn.disabled  = false;
      btn.innerHTML = '<i class="fas fa-link"></i> Connect';
      if (loadEl) loadEl.style.display = 'none';
      // Restore cached data if available
      const cached = getCHProfiles().leetcode;
      if (cached) restoreLeetCodeUI(cached);
      showLCError('⚠️ ' + (err.message || 'Could not fetch data') + '. Check username or try again later.');
    });
}

function fetchLeetCodeData() {
  const profiles = getCHProfiles();
  if (!profiles.leetcode?.username) return;
  document.getElementById('lc-username-input').value = profiles.leetcode.username;
  connectLeetCode();
}

function disconnectLeetCode() {
  const profiles = getCHProfiles();
  delete profiles.leetcode;
  saveCHProfiles(profiles);

  const formEl  = document.getElementById('lc-connect-form');
  const liveEl  = document.getElementById('lc-live-stats');
  const loadEl  = document.getElementById('lc-loading-msg');
  const statusEl= document.getElementById('lc-connect-status');
  const inputEl = document.getElementById('lc-username-input');
  const rankEl  = document.getElementById('lc-ranking');
  const linkEl  = document.getElementById('lc-profile-link');
  const fetchEl = document.getElementById('lc-last-fetched');
  const recEl   = document.getElementById('lc-recent-problems');

  if (formEl)   formEl.style.display   = '';
  if (liveEl)   liveEl.style.display   = 'none';
  if (loadEl)   loadEl.style.display   = 'none';
  if (statusEl) statusEl.textContent   = 'Not connected';
  if (inputEl)  inputEl.value          = '';
  if (rankEl)   rankEl.textContent     = '—';
  if (linkEl)   { linkEl.href = 'https://leetcode.com'; linkEl.style.pointerEvents = 'none'; linkEl.style.opacity = '0.4'; }
  if (fetchEl)  fetchEl.textContent    = '';
  if (recEl)    recEl.innerHTML        = '';

  ['lc-refresh-btn','lc-disconnect-btn'].forEach(id => {
    const el = document.getElementById(id); if (el) el.style.display = 'none';
  });
  App.toast('LeetCode disconnected', 'warning');
}

function restoreLeetCodeUI(p) {
  const formEl = document.getElementById('lc-connect-form');
  const liveEl = document.getElementById('lc-live-stats');
  if (formEl) formEl.style.display = 'none';
  if (liveEl) liveEl.style.display = 'block';

  // Show refresh + disconnect buttons
  ['lc-refresh-btn','lc-disconnect-btn'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.style.display = 'inline-flex';
  });

  // Connected status badge
  const statusEl = document.getElementById('lc-connect-status');
  if (statusEl) statusEl.innerHTML =
    `<span class="pc-connected-tag"><i class="fas fa-check-circle"></i> @${p.username}</span>`;

  // Global Rank — the only stat displayed
  const rankEl = document.getElementById('lc-ranking');
  if (rankEl) {
    rankEl.textContent = p.ranking && Number(p.ranking) > 0
      ? '#' + Number(p.ranking).toLocaleString()
      : '—';
  }

  // "View LeetCode Profile" link — set real URL and enable it
  const linkEl = document.getElementById('lc-profile-link');
  if (linkEl && p.username) {
    // LeetCode profile URL — works for all accounts (old + new)
    linkEl.href              = 'https://leetcode.com/' + encodeURIComponent(p.username) + '/';
    linkEl.style.pointerEvents = 'auto';
    linkEl.style.opacity       = '1';
  }

  // Last fetched timestamp
  const fetchedEl = document.getElementById('lc-last-fetched');
  if (fetchedEl) fetchedEl.textContent = p.fetchedAt ? 'Updated ' + timeSince(p.fetchedAt) : '';

  // Recent accepted submissions
  const recentEl = document.getElementById('lc-recent-problems');
  if (recentEl) recentEl.innerHTML = buildRecentLC(p.recentAC || []);

  // Sync problem counts into the progress rings below
  const cd = getCodingData();
  cd.leetcode = {
    easy:   { solved: p.easySolved   || 0, total: p.totalEasy   || 840  },
    medium: { solved: p.mediumSolved || 0, total: p.totalMedium || 1760 },
    hard:   { solved: p.hardSolved   || 0, total: p.totalHard   || 740  }
  };
  saveCodingData(cd);
  loadLCProgress();
}

function buildRecentLC(list) {
  const items = (list || []).slice(0, 5);
  if (!items.length) return '';
  const rows = items.map(r => {
    const slug  = r.titleSlug || (r.title || '').toLowerCase().replace(/\s+/g,'-');
    const title = r.title || r.titleSlug || 'Problem';
    const date  = r.timestamp ? new Date(r.timestamp * 1000).toLocaleDateString() : '';
    return `<div class="pc-recent-item">
      <i class="fas fa-check-circle" style="color:var(--color-success);flex-shrink:0;font-size:0.75rem;"></i>
      <a href="https://leetcode.com/problems/${slug}" target="_blank" rel="noopener">${title}</a>
      <span style="font-size:0.7rem;color:var(--text-muted);flex-shrink:0;">${date}</span>
    </div>`;
  }).join('');
  return `<div style="margin-top:12px;">
    <div style="font-size:0.75rem;font-weight:700;color:var(--text-muted);margin-bottom:6px;text-transform:uppercase;letter-spacing:0.5px;">Recent Accepted</div>
    ${rows}
  </div>`;
}

function showLCError(msg) {
  const form = document.getElementById('lc-connect-form');
  if (!form) return;
  let err = document.getElementById('lc-error-msg');
  if (!err) { err = document.createElement('div'); err.id = 'lc-error-msg'; err.className = 'pc-error'; form.appendChild(err); }
  err.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${msg}`;
  setTimeout(() => err?.remove(), 8000);
}

/* ════════════════════════════════════════════════
   GITHUB  — public REST API, no auth needed
   ════════════════════════════════════════════════ */

function connectGitHub() {
  const username = (document.getElementById('gh-username-input')?.value || '').trim();
  if (!username) { App.toast('Enter your GitHub username', 'error'); return; }

  const btn = document.getElementById('gh-connect-btn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Fetching…';

  const ctrl   = new AbortController();
  const timer  = setTimeout(() => ctrl.abort(), 10000);
  const userUrl  = `https://api.github.com/users/${encodeURIComponent(username)}`;
  const reposUrl = `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`;

  Promise.all([
    fetch(userUrl,  { signal: ctrl.signal }),
    fetch(reposUrl, { signal: ctrl.signal })
  ])
    .then(async ([uRes, rRes]) => {
      clearTimeout(timer);
      if (!uRes.ok) throw new Error(uRes.status === 404 ? 'GitHub user not found.' : `GitHub error ${uRes.status}`);
      const user  = await uRes.json();
      const repos = rRes.ok ? await rRes.json() : [];
      btn.disabled = false; btn.innerHTML = '<i class="fas fa-link"></i> Connect';

      const totalStars = Array.isArray(repos) ? repos.reduce((s,r) => s + (r.stargazers_count||0), 0) : 0;
      const topRepos   = Array.isArray(repos)
        ? repos.filter(r => !r.fork).sort((a,b) => (b.stargazers_count||0)-(a.stargazers_count||0)).slice(0,5)
              .map(r => ({ name: r.name, url: r.html_url, stars: r.stargazers_count, lang: r.language }))
        : [];

      const profile = {
        username: user.login, name: user.name||user.login, bio: user.bio||'',
        avatar: user.avatar_url||'', repos: user.public_repos||0,
        followers: user.followers||0, following: user.following||0,
        totalStars, topRepos, profileUrl: user.html_url, fetchedAt: Date.now()
      };

      const profiles = getCHProfiles();
      profiles.github = profile;
      saveCHProfiles(profiles);
      restoreGitHubUI(profile);
      App.toast(`GitHub @${username} connected! ✅`, 'success');

      if (window.StudyNotif) {
        StudyNotif.send('GitHub Connected 🐙',
          `${user.name || username} — ${user.public_repos} repos, ${user.followers} followers`,
          'coding-hub.html');
      }
    })
    .catch(err => {
      clearTimeout(timer);
      btn.disabled = false; btn.innerHTML = '<i class="fas fa-link"></i> Connect';
      showGHError(err.name === 'AbortError' ? 'Request timed out. Try again.' : (err.message || 'Could not fetch GitHub data.'));
    });
}

function fetchGitHubData() {
  const p = getCHProfiles().github;
  if (!p?.username) return;
  document.getElementById('gh-username-input').value = p.username;
  connectGitHub();
}

function disconnectGitHub() {
  const profiles = getCHProfiles();
  delete profiles.github;
  saveCHProfiles(profiles);
  ['gh-connect-form'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = ''; });
  ['gh-live-stats'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = 'none'; });
  const st = document.getElementById('gh-connect-status'); if (st) st.textContent = 'Not connected';
  ['gh-refresh-btn','gh-disconnect-btn'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = 'none'; });
  const inp = document.getElementById('gh-username-input'); if (inp) inp.value = '';
  App.toast('GitHub disconnected', 'warning');
}

function restoreGitHubUI(p) {
  const formEl = document.getElementById('gh-connect-form');
  const liveEl = document.getElementById('gh-live-stats');
  if (formEl) formEl.style.display = 'none';
  if (liveEl) liveEl.style.display = 'block';
  ['gh-refresh-btn','gh-disconnect-btn'].forEach(id => { const el = document.getElementById(id); if (el) el.style.display = 'inline-flex'; });

  const statusEl = document.getElementById('gh-connect-status');
  if (statusEl) statusEl.innerHTML = `<span class="pc-connected-tag"><i class="fas fa-check-circle"></i> @${p.username}</span>`;

  const avatarEl = document.getElementById('gh-avatar');
  if (avatarEl && p.avatar) avatarEl.src = p.avatar;
  ['gh-name','gh-bio','gh-repos','gh-followers','gh-following','gh-stars'].forEach((id,i) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = [p.name, p.bio, p.repos, p.followers, p.following, p.totalStars][i];
  });

  const linkEl = document.getElementById('gh-profile-link');
  if (linkEl) linkEl.href = p.profileUrl;

  const reposEl = document.getElementById('gh-repos-list');
  if (reposEl && p.topRepos?.length) {
    reposEl.innerHTML = `<div style="font-size:0.75rem;font-weight:700;color:var(--text-muted);margin-bottom:6px;text-transform:uppercase;letter-spacing:0.5px;">Top Repos</div>`
      + p.topRepos.map(r => `
        <div class="pc-recent-item">
          <i class="fab fa-github" style="color:var(--text-muted);flex-shrink:0;font-size:0.75rem;"></i>
          <a href="${r.url}" target="_blank" rel="noopener">${r.name}</a>
          ${r.lang ? `<span style="font-size:0.68rem;color:var(--text-muted);flex-shrink:0;">${r.lang}</span>` : ''}
          <span style="font-size:0.68rem;color:var(--color-warning);flex-shrink:0;">⭐ ${r.stars}</span>
        </div>`).join('');
  }

  const fetEl = document.getElementById('gh-last-fetched');
  if (fetEl) fetEl.textContent = p.fetchedAt ? 'Updated ' + timeSince(p.fetchedAt) : '';
}

function showGHError(msg) {
  const form = document.getElementById('gh-connect-form');
  if (!form) return;
  let err = document.getElementById('gh-error-msg');
  if (!err) { err = document.createElement('div'); err.id = 'gh-error-msg'; err.className = 'pc-error'; form.appendChild(err); }
  err.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${msg}`;
  setTimeout(() => err?.remove(), 8000);
}

function timeSince(ts) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return Math.floor(s/60) + 'm ago';
  if (s < 86400) return Math.floor(s/3600) + 'h ago';
  return Math.floor(s/86400) + 'd ago';
}


/* ──────────────── On page load ──────────────── */
document.addEventListener('DOMContentLoaded', function () {
  const profiles = getCHProfiles();
  if (profiles.leetcode) restoreLeetCodeUI(profiles.leetcode);
  if (profiles.github)   restoreGitHubUI(profiles.github);
});

/* ════════════════════════════════════════════════
   LEETCODE
   Uses the free public proxy: alfa-leetcode-api.onrender.com
   Endpoint: /userProfile/{username}  — no auth required
   ════════════════════════════════════════════════ */

function connectLeetCode() {
  const username = (document.getElementById('lc-username-input')?.value || '').trim();
  if (!username) { App.toast('Enter your LeetCode username', 'error'); return; }

  const btn = document.getElementById('lc-connect-btn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Fetching…';

  // Use alfa-leetcode-api (public, CORS-friendly proxy)
  const url = `https://alfa-leetcode-api.onrender.com/${username}`;

  fetch(url)
    .then(r => { if (!r.ok) throw new Error('User not found'); return r.json(); })
    .then(data => {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-link"></i> Connect';
      if (data.errors || data.message) throw new Error(data.errors?.[0]?.message || data.message);

      const profile = {
        username,
        totalSolved:  data.totalSolved        || 0,
        easySolved:   data.easySolved          || 0,
        mediumSolved: data.mediumSolved        || 0,
        hardSolved:   data.hardSolved          || 0,
        ranking:      data.ranking             || '—',
        streak:       data.streak              || 0,
        recentAC:     data.recentAcSubmissionList || [],
        fetchedAt:    Date.now()
      };

      const profiles = getCHProfiles();
      profiles.leetcode = profile;
      saveCHProfiles(profiles);
      restoreLeetCodeUI(profile);
      App.toast('LeetCode connected! ✅', 'success');
    })
    .catch(err => {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-link"></i> Connect';
      showLCError(err.message || 'Could not fetch LeetCode data. Check the username.');
    });
}

function fetchLeetCodeData() {
  const profiles = getCHProfiles();
  if (!profiles.leetcode?.username) return;
  document.getElementById('lc-username-input').value = profiles.leetcode.username;
  connectLeetCode();
}

function disconnectLeetCode() {
  const profiles = getCHProfiles();
  delete profiles.leetcode;
  saveCHProfiles(profiles);
  // Reset UI
  document.getElementById('lc-connect-form').style.display  = '';
  document.getElementById('lc-live-stats').style.display    = 'none';
  document.getElementById('lc-connect-status').textContent  = 'Not connected';
  document.getElementById('lc-refresh-btn').style.display   = 'none';
  document.getElementById('lc-disconnect-btn').style.display= 'none';
  document.getElementById('lc-username-input').value        = '';
  App.toast('LeetCode disconnected', 'warning');
}

function restoreLeetCodeUI(p) {
  document.getElementById('lc-connect-form').style.display   = 'none';
  document.getElementById('lc-live-stats').style.display     = 'block';
  document.getElementById('lc-refresh-btn').style.display    = 'inline-flex';
  document.getElementById('lc-disconnect-btn').style.display = 'inline-flex';

  document.getElementById('lc-connect-status').innerHTML =
    `<span class="pc-connected-tag"><i class="fas fa-check-circle"></i> @${p.username}</span>`;

  const lcLink = document.getElementById('lc-profile-link');
  if (lcLink) lcLink.href = `https://leetcode.com/u/${p.username}/`;

  // Sync into manual progress rings too
  const data = getCodingData();
  data.leetcode = {
    easy:   { solved: p.easySolved,   total: data.leetcode?.easy?.total   || 840  },
    medium: { solved: p.mediumSolved, total: data.leetcode?.medium?.total || 1760 },
    hard:   { solved: p.hardSolved,   total: data.leetcode?.hard?.total   || 740  }
  };
  saveCodingData(data);
  loadLCProgress();

  // Recent problems
  const recentEl = document.getElementById('lc-recent-problems');
  const recent = (p.recentAC || []).slice(0, 5);
  if (recent.length > 0) {
    recentEl.innerHTML = `<div style="font-size:0.78rem;font-weight:600;color:var(--text-muted);margin-bottom:6px;text-transform:uppercase;letter-spacing:0.5px;">Recent Accepted</div>`
      + recent.map(r => `
        <div class="pc-recent-item">
          <i class="fas fa-check-circle" style="color:var(--color-success);flex-shrink:0;font-size:0.75rem;"></i>
          <a href="https://leetcode.com/problems/${r.titleSlug || ''}" target="_blank" rel="noopener">
            ${r.title || r.titleSlug || 'Problem'}
          </a>
          <span style="font-size:0.7rem;color:var(--text-muted);flex-shrink:0;">${r.timestamp ? new Date(r.timestamp*1000).toLocaleDateString() : ''}</span>
        </div>`).join('');
  } else {
    recentEl.innerHTML = '';
  }

  const ago = p.fetchedAt ? timeSince(p.fetchedAt) : '';
  document.getElementById('lc-last-fetched').textContent = ago ? `Last updated ${ago}` : '';
}

function showLCError(msg) {
  const form = document.getElementById('lc-connect-form');
  let err = document.getElementById('lc-error-msg');
  if (!err) {
    err = document.createElement('div');
    err.id = 'lc-error-msg';
    err.className = 'pc-error';
    form.appendChild(err);
  }
  err.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${msg}`;
  setTimeout(() => err?.remove(), 6000);
}

/* ════════════════════════════════════════════════
   GITHUB
   Uses the public GitHub REST API — no auth, no CORS issue
   GET https://api.github.com/users/{username}
   GET https://api.github.com/users/{username}/repos
   ════════════════════════════════════════════════ */

function connectGitHub() {
  const username = (document.getElementById('gh-username-input')?.value || '').trim();
  if (!username) { App.toast('Enter your GitHub username', 'error'); return; }

  const btn = document.getElementById('gh-connect-btn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Fetching…';

  const userUrl  = `https://api.github.com/users/${encodeURIComponent(username)}`;
  const reposUrl = `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`;

  Promise.all([fetch(userUrl), fetch(reposUrl)])
    .then(async ([uRes, rRes]) => {
      if (!uRes.ok) throw new Error(uRes.status === 404 ? 'GitHub user not found.' : 'GitHub API error.');
      const user  = await uRes.json();
      const repos = rRes.ok ? await rRes.json() : [];

      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-link"></i> Connect';

      const totalStars = Array.isArray(repos)
        ? repos.reduce((s, r) => s + (r.stargazers_count || 0), 0)
        : 0;

      const topRepos = Array.isArray(repos)
        ? repos
            .filter(r => !r.fork)
            .sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0))
            .slice(0, 5)
        : [];

      const profile = {
        username:   user.login,
        name:       user.name || user.login,
        bio:        user.bio  || '',
        avatar:     user.avatar_url || '',
        repos:      user.public_repos || 0,
        followers:  user.followers || 0,
        following:  user.following || 0,
        totalStars,
        topRepos:   topRepos.map(r => ({ name: r.name, url: r.html_url, stars: r.stargazers_count, lang: r.language })),
        profileUrl: user.html_url,
        fetchedAt:  Date.now()
      };

      const profiles = getCHProfiles();
      profiles.github = profile;
      saveCHProfiles(profiles);
      restoreGitHubUI(profile);
      App.toast('GitHub connected! ✅', 'success');
    })
    .catch(err => {
      btn.disabled = false;
      btn.innerHTML = '<i class="fas fa-link"></i> Connect';
      showGHError(err.message || 'Could not fetch GitHub data. Check the username.');
    });
}

function fetchGitHubData() {
  const profiles = getCHProfiles();
  if (!profiles.github?.username) return;
  document.getElementById('gh-username-input').value = profiles.github.username;
  connectGitHub();
}

function disconnectGitHub() {
  const profiles = getCHProfiles();
  delete profiles.github;
  saveCHProfiles(profiles);
  document.getElementById('gh-connect-form').style.display   = '';
  document.getElementById('gh-live-stats').style.display     = 'none';
  document.getElementById('gh-connect-status').textContent   = 'Not connected';
  document.getElementById('gh-refresh-btn').style.display    = 'none';
  document.getElementById('gh-disconnect-btn').style.display = 'none';
  document.getElementById('gh-username-input').value         = '';
  App.toast('GitHub disconnected', 'warning');
}

function restoreGitHubUI(p) {
  document.getElementById('gh-connect-form').style.display   = 'none';
  document.getElementById('gh-live-stats').style.display     = 'block';
  document.getElementById('gh-refresh-btn').style.display    = 'inline-flex';
  document.getElementById('gh-disconnect-btn').style.display = 'inline-flex';

  document.getElementById('gh-connect-status').innerHTML =
    `<span class="pc-connected-tag"><i class="fas fa-check-circle"></i> @${p.username}</span>`;

  const avatarEl = document.getElementById('gh-avatar');
  if (avatarEl && p.avatar) avatarEl.src = p.avatar;
  document.getElementById('gh-name').textContent      = p.name;
  document.getElementById('gh-bio').textContent       = p.bio;
  document.getElementById('gh-repos').textContent     = p.repos;
  document.getElementById('gh-followers').textContent = p.followers;
  document.getElementById('gh-following').textContent = p.following;
  document.getElementById('gh-stars').textContent     = p.totalStars;

  const linkEl = document.getElementById('gh-profile-link');
  if (linkEl) linkEl.href = p.profileUrl;

  // Top repos
  const reposEl = document.getElementById('gh-repos-list');
  if (reposEl && p.topRepos?.length > 0) {
    reposEl.innerHTML = `<div style="font-size:0.78rem;font-weight:600;color:var(--text-muted);margin-bottom:6px;text-transform:uppercase;letter-spacing:0.5px;">Top Repos</div>`
      + p.topRepos.map(r => `
        <div class="pc-recent-item">
          <i class="fab fa-github" style="color:var(--text-muted);flex-shrink:0;font-size:0.75rem;"></i>
          <a href="${r.url}" target="_blank" rel="noopener">${r.name}</a>
          ${r.lang ? `<span style="font-size:0.68rem;color:var(--text-muted);flex-shrink:0;">${r.lang}</span>` : ''}
          <span style="font-size:0.68rem;color:var(--color-warning);flex-shrink:0;">⭐ ${r.stars}</span>
        </div>`).join('');
  }

  const ago = p.fetchedAt ? timeSince(p.fetchedAt) : '';
  document.getElementById('gh-last-fetched').textContent = ago ? `Last updated ${ago}` : '';
}

function showGHError(msg) {
  const form = document.getElementById('gh-connect-form');
  let err = document.getElementById('gh-error-msg');
  if (!err) {
    err = document.createElement('div');
    err.id = 'gh-error-msg';
    err.className = 'pc-error';
    form.appendChild(err);
  }
  err.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${msg}`;
  setTimeout(() => err?.remove(), 6000);
}

/* ── Utility: human-readable time since ── */
function timeSince(ts) {
  const secs = Math.floor((Date.now() - ts) / 1000);
  if (secs < 60)   return 'just now';
  if (secs < 3600) return Math.floor(secs/60) + 'm ago';
  if (secs < 86400) return Math.floor(secs/3600) + 'h ago';
  return Math.floor(secs/86400) + 'd ago';
}
