/* ============================================
   CGPA.JS - CGPA Calculator
   ============================================ */

const GRADE_POINTS = { 'O': 10, 'A+': 9, 'A': 8, 'B+': 7, 'B': 6, 'P': 5, 'F': 0 };

function getCGPAData() {
  return SD.get(SD.KEYS.CGPA) || { semesters: [], target: 8.5 };
}

function saveCGPAData(data) {
  SD.set(SD.KEYS.CGPA, data);
}

document.addEventListener('DOMContentLoaded', () => {
  const data = getCGPAData();
  const targetInput = document.getElementById('cgpa-target-input');
  if (targetInput && data.target) targetInput.value = data.target;
  renderCGPA();
});

function calcSGPA(subjects) {
  if (!subjects || subjects.length === 0) return 0;
  const totalPoints = subjects.reduce((s, sub) => s + (GRADE_POINTS[sub.grade] || 0) * sub.credits, 0);
  const totalCredits = subjects.reduce((s, sub) => s + sub.credits, 0);
  return totalCredits > 0 ? parseFloat((totalPoints / totalCredits).toFixed(2)) : 0;
}

function calcCGPA(semesters) {
  if (!semesters || semesters.length === 0) return 0;
  let totalPoints = 0, totalCredits = 0;
  semesters.forEach(sem => {
    (sem.subjects || []).forEach(sub => {
      totalPoints += (GRADE_POINTS[sub.grade] || 0) * sub.credits;
      totalCredits += sub.credits;
    });
  });
  return totalCredits > 0 ? parseFloat((totalPoints / totalCredits).toFixed(2)) : 0;
}

function gradeLabel(cgpa) {
  if (cgpa >= 9) return '🏆 Outstanding';
  if (cgpa >= 8) return '🌟 Excellent';
  if (cgpa >= 7) return '✅ Very Good';
  if (cgpa >= 6) return '👍 Good';
  if (cgpa >= 5) return '⚠️ Average';
  return '❌ Below Average';
}

function renderCGPA() {
  const data = getCGPAData();
  const cgpa = calcCGPA(data.semesters);
  const target = parseFloat(data.target) || 8.5;
  const progress = Math.min(100, Math.round((cgpa / target) * 100));

  const el = id => document.getElementById(id);
  if (el('cgpa-display')) el('cgpa-display').textContent = data.semesters.length > 0 ? cgpa.toFixed(2) : '--';
  if (el('cgpa-grade')) el('cgpa-grade').textContent = data.semesters.length > 0 ? gradeLabel(cgpa) : 'Add semesters to calculate';
  if (el('cgpa-progress')) el('cgpa-progress').style.width = progress + '%';
  if (el('cgpa-target-text')) el('cgpa-target-text').textContent = `${cgpa.toFixed(2)} / ${target} (${progress}%)`;

  // Render SGPA trend chart
  renderSGPAChart(data.semesters);

  const container = document.getElementById('semesters-list');
  if (!container) return;

  if (!data.semesters || data.semesters.length === 0) {
    container.innerHTML = `<div class="empty-state"><i class="fas fa-graduation-cap"></i><h5>No semesters added</h5><p>Add a semester above to start calculating CGPA</p></div>`;
    return;
  }

  container.innerHTML = data.semesters.map(sem => {
    const sgpa = calcSGPA(sem.subjects || []);
    const sgpaColor = sgpa >= 9 ? '#10B981' : sgpa >= 7 ? '#6366F1' : sgpa >= 5 ? '#F59E0B' : '#EF4444';
    const barW = Math.round((sgpa / 10) * 100);

    return `
    <div class="card" style="margin-bottom:20px;" data-aos="fade-up">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:12px;">
        <div style="flex:1;min-width:0;">
          <h4 style="margin-bottom:4px;">${sem.name}</h4>
          <div style="font-size:0.85rem;color:var(--text-muted);">${(sem.subjects||[]).length} subjects · ${sem.subjects?.reduce((s,x)=>s+x.credits,0)||0} total credits</div>
        </div>
        <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
          <!-- Mini SGPA gauge -->
          <div style="text-align:center;min-width:80px;">
            <div style="font-size:1.8rem;font-weight:800;font-family:var(--font-heading);color:${sgpaColor};">${sgpa || '--'}</div>
            <div style="font-size:0.72rem;color:var(--text-muted);font-weight:600;text-transform:uppercase;letter-spacing:0.5px;">SGPA</div>
            <!-- Mini bar -->
            <div style="height:4px;background:var(--bg-tertiary);border-radius:2px;margin-top:4px;overflow:hidden;">
              <div style="height:100%;width:${barW}%;background:${sgpaColor};border-radius:2px;transition:width 0.6s ease;"></div>
            </div>
          </div>
          <button class="btn btn-primary btn-sm" onclick="openAddSubjectModal('${sem.id}')"><i class="fas fa-plus"></i> Subject</button>
          <button class="btn-icon" onclick="deleteSemester('${sem.id}')" style="color:var(--color-danger);"><i class="fas fa-trash"></i></button>
        </div>
      </div>
      ${(sem.subjects||[]).length > 0 ? `
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:0.85rem;">
          <thead>
            <tr style="border-bottom:1px solid var(--border-color);">
              <th style="padding:8px;text-align:left;color:var(--text-muted);">Subject</th>
              <th style="padding:8px;text-align:center;color:var(--text-muted);">Credits</th>
              <th style="padding:8px;text-align:center;color:var(--text-muted);">Grade</th>
              <th style="padding:8px;text-align:center;color:var(--text-muted);">Points</th>
              <th style="padding:8px;text-align:center;color:var(--text-muted);">Action</th>
            </tr>
          </thead>
          <tbody>
            ${(sem.subjects||[]).map(sub => {
              const gp = GRADE_POINTS[sub.grade] || 0;
              const cls = gp >= 9 ? 'success' : gp >= 7 ? 'primary' : gp >= 5 ? 'warning' : 'danger';
              return `<tr style="border-bottom:1px solid rgba(99,102,241,0.1);">
                <td style="padding:8px;">${sub.name}</td>
                <td style="padding:8px;text-align:center;">${sub.credits}</td>
                <td style="padding:8px;text-align:center;"><span class="badge badge-${cls}">${sub.grade}</span></td>
                <td style="padding:8px;text-align:center;font-weight:700;">${gp * sub.credits}</td>
                <td style="padding:8px;text-align:center;"><button class="btn-icon" onclick="deleteSubject('${sem.id}','${sub.id}')" style="color:var(--color-danger);"><i class="fas fa-times"></i></button></td>
              </tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>` : `<p style="color:var(--text-muted);font-size:0.85rem;text-align:center;padding:16px;">No subjects added. Click "+ Subject" to add.</p>`}
    </div>`;
  }).join('');
}

/* ---- SGPA Trend Chart (pure SVG, no library) ---- */
function renderSGPAChart(semesters) {
  const card = document.getElementById('sgpa-chart-card');
  const wrap = document.getElementById('sgpa-chart-wrap');
  if (!card || !wrap) return;

  if (!semesters || semesters.length < 1) {
    card.style.display = 'none';
    return;
  }
  card.style.display = 'block';

  const sgpas = semesters.map(s => calcSGPA(s.subjects || []));
  const labels = semesters.map(s => s.name);
  const n = sgpas.length;

  const W = Math.max(320, n * 90);   // chart width grows with semesters
  const H = 180;
  const PAD_L = 40, PAD_R = 20, PAD_T = 20, PAD_B = 50;
  const cW = W - PAD_L - PAD_R;
  const cH = H - PAD_T - PAD_B;

  const xStep = n > 1 ? cW / (n - 1) : cW / 2;
  const toX = i => PAD_L + (n > 1 ? i * xStep : cW / 2);
  const toY = v => PAD_T + cH - (v / 10) * cH;

  /* Y grid lines */
  let gridLines = '';
  [0, 2, 4, 6, 8, 10].forEach(v => {
    const y = toY(v);
    gridLines += `<line x1="${PAD_L}" y1="${y}" x2="${W - PAD_R}" y2="${y}"
      stroke="rgba(99,102,241,0.12)" stroke-width="1" stroke-dasharray="4,4"/>
      <text x="${PAD_L - 6}" y="${y + 4}" text-anchor="end"
        font-size="10" fill="var(--text-muted)">${v}</text>`;
  });

  /* Line path */
  const pts = sgpas.map((v, i) => `${toX(i)},${toY(v)}`).join(' ');
  const linePath = n > 1
    ? `<polyline points="${pts}" fill="none" stroke="url(#cgLineGrad)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`
    : '';

  /* Area fill */
  let areaPath = '';
  if (n > 1) {
    const aBottom = PAD_T + cH;
    areaPath = `<polygon points="${toX(0)},${aBottom} ${pts} ${toX(n-1)},${aBottom}"
      fill="url(#cgAreaGrad)" opacity="0.25"/>`;
  }

  /* Dots + labels */
  let dots = '';
  sgpas.forEach((v, i) => {
    const cx = toX(i), cy = toY(v);
    const color = v >= 9 ? '#10B981' : v >= 7 ? '#6366F1' : v >= 5 ? '#F59E0B' : '#EF4444';
    // X-axis label (semester name — short)
    const shortName = labels[i].replace(/semester/i, 'Sem').replace(/sem /i, 'S');
    dots += `
      <circle cx="${cx}" cy="${cy}" r="5" fill="${color}" stroke="var(--bg-secondary)" stroke-width="2"/>
      <text x="${cx}" y="${cy - 10}" text-anchor="middle" font-size="11" font-weight="700" fill="${color}">${v.toFixed(1)}</text>
      <text x="${cx}" y="${H - 10}" text-anchor="middle" font-size="10" fill="var(--text-muted)">${shortName}</text>`;
  });

  wrap.innerHTML = `
  <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block;min-width:${W}px;">
    <defs>
      <linearGradient id="cgLineGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#6366F1"/>
        <stop offset="100%" stop-color="#06B6D4"/>
      </linearGradient>
      <linearGradient id="cgAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#6366F1" stop-opacity="0.5"/>
        <stop offset="100%" stop-color="#6366F1" stop-opacity="0"/>
      </linearGradient>
    </defs>
    ${gridLines}
    ${areaPath}
    ${linePath}
    ${dots}
  </svg>`;
}

function addSemester() {
  const name = document.getElementById('sem-name').value.trim() || `Semester ${getCGPAData().semesters.length + 1}`;
  const data = getCGPAData();
  data.semesters.push({ id: SD.genId(), name, subjects: [] });
  saveCGPAData(data);
  document.getElementById('sem-name').value = '';
  renderCGPA();
  App.toast('Semester added!', 'success');
}

function deleteSemester(id) {
  App.confirm('This will delete the semester and all its subjects.', 'Delete Semester?', () => {
    const data = getCGPAData();
    data.semesters = data.semesters.filter(s => s.id !== id);
    saveCGPAData(data);
    renderCGPA();
    App.toast('Semester deleted', 'warning');
  });
}

function openAddSubjectModal(semId) {
  document.getElementById('ss-sem-id').value = semId;
  document.getElementById('ss-name').value = '';
  document.getElementById('ss-credits').value = 3;
  document.getElementById('ss-grade').value = 'A+';
  openModal('add-sem-subject-modal');
}

function saveSemSubject() {
  const semId = document.getElementById('ss-sem-id').value;
  const name = document.getElementById('ss-name').value.trim();
  const credits = parseInt(document.getElementById('ss-credits').value) || 3;
  const grade = document.getElementById('ss-grade').value;
  if (!name) { App.toast('Subject name required', 'error'); return; }

  const data = getCGPAData();
  const sem = data.semesters.find(s => s.id === semId);
  if (!sem) return;
  if (!sem.subjects) sem.subjects = [];
  sem.subjects.push({ id: SD.genId(), name, credits, grade });
  saveCGPAData(data);
  closeModal('add-sem-subject-modal');
  renderCGPA();
  App.toast('Subject added!', 'success');
}

function deleteSubject(semId, subId) {
  const data = getCGPAData();
  const sem = data.semesters.find(s => s.id === semId);
  if (!sem) return;
  sem.subjects = sem.subjects.filter(s => s.id !== subId);
  saveCGPAData(data);
  renderCGPA();
  App.toast('Subject removed', 'warning');
}

function saveCGPATarget() {
  const target = parseFloat(document.getElementById('cgpa-target-input').value) || 8.5;
  const data = getCGPAData();
  data.target = target;
  saveCGPAData(data);
  renderCGPA();
}
