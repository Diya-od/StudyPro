/* ============================================
   ANALYTICS.JS - Chart.js Analytics
   ============================================ */

const CHART_COLORS = {
  primary: '#6366F1', secondary: '#8B5CF6', accent: '#06B6D4',
  success: '#10B981', warning: '#F59E0B', danger: '#EF4444',
  blue: '#3B82F6', pink: '#EC4899'
};

const chartDefaults = {
  color: '#F8FAFC',
  font: { family: 'Inter' },
};

let charts = {};

document.addEventListener('DOMContentLoaded', () => {
  Chart.defaults.color = '#94A3B8';
  Chart.defaults.font.family = 'Inter';
  Chart.defaults.plugins.legend.labels.color = '#94A3B8';

  loadStudyHours();
  renderAnalyticsSGPAChart();
  initCharts();
  buildExamPrepInputs();
});

/* ---- Study Hours ---- */
function getStudyHoursData() {
  return SD.get(SD.KEYS.STUDY_HOURS) || {};
}

function getLast7DatesLabels() {
  return Array.from({length:7}, (_,i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d.toISOString().split('T')[0];
  });
}

function loadStudyHours() {
  const data   = getStudyHoursData();
  const today  = SD.today();
  const dates  = getLast7DatesLabels();
  const days   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

  // Update quick-log "today" display
  const todayEl = document.getElementById('today-hours');
  if (todayEl) todayEl.textContent = data[today] || 0;

  // Build per-day editable rows
  const container = document.getElementById('study-hours-rows');
  if (!container) return;

  container.innerHTML = dates.map(dateStr => {
    const d       = new Date(dateStr);
    const isToday = dateStr === today;
    const dayName = isToday
      ? 'Today'
      : dateStr === (() => { const y = new Date(); y.setDate(y.getDate()-1); return y.toISOString().split('T')[0]; })()
        ? 'Yesterday'
        : days[d.getDay()];
    const dateLabel = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    const val   = data[dateStr] || 0;
    const barW  = Math.min(100, Math.round((val / 12) * 100)); // max 12h = 100%
    const color = val >= 6 ? 'var(--color-success)' : val >= 3 ? 'var(--color-primary)' : val > 0 ? 'var(--color-warning)' : 'var(--bg-tertiary)';

    return `
    <div style="display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;background:var(--glass-bg);border:1px solid var(--glass-border);flex-wrap:wrap;">
      <div style="min-width:80px;">
        <div style="font-size:0.82rem;font-weight:600;color:${isToday ? 'var(--color-primary)' : 'var(--text-primary)'};">${dayName}</div>
        <div style="font-size:0.7rem;color:var(--text-muted);">${dateLabel}</div>
      </div>
      <div style="flex:1;min-width:100px;">
        <div style="height:6px;background:var(--bg-tertiary);border-radius:3px;overflow:hidden;">
          <div style="height:100%;width:${barW}%;background:${color};border-radius:3px;transition:width 0.4s ease;"></div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:6px;flex-shrink:0;">
        <input type="number" min="0" max="24" step="0.5" value="${val}"
               style="width:64px;padding:5px 8px;font-size:0.82rem;text-align:center;"
               onchange="saveHoursForDate('${dateStr}', this.value)"
               placeholder="0" />
        <span style="font-size:0.8rem;color:var(--text-muted);">h</span>
        ${val > 0 ? `<button onclick="saveHoursForDate('${dateStr}',0)" style="background:none;border:none;color:var(--color-danger);cursor:pointer;padding:2px 4px;font-size:0.8rem;" title="Clear"><i class="fas fa-times"></i></button>` : ''}
      </div>
    </div>`;
  }).join('');
}

function saveHoursForDate(dateStr, val) {
  const hours = parseFloat(val) || 0;
  const data  = getStudyHoursData();
  if (hours <= 0) {
    delete data[dateStr];
  } else {
    data[dateStr] = hours;
  }
  SD.set(SD.KEYS.STUDY_HOURS, data);
  loadStudyHours();
  if (charts.studyHours) updateStudyHoursChart();
  App.toast(hours > 0 ? `${hours}h saved for ${dateStr}` : 'Entry cleared', 'success');
}

function logStudyHours() {
  const hours = parseFloat(document.getElementById('study-hours-input')?.value);
  if (isNaN(hours) || hours < 0) { App.toast('Enter valid hours', 'error'); return; }
  const data = getStudyHoursData();
  data[SD.today()] = hours;
  SD.set(SD.KEYS.STUDY_HOURS, data);
  document.getElementById('study-hours-input').value = '';
  loadStudyHours();
  if (charts.studyHours) { updateStudyHoursChart(); }
  App.toast(`${hours}h logged!`, 'success');
}

function deleteStudyHoursToday() {
  const data = getStudyHoursData();
  const today = SD.today();
  if (!data[today]) { App.toast("No hours logged for today yet.", 'info'); return; }
  delete data[today];
  SD.set(SD.KEYS.STUDY_HOURS, data);
  loadStudyHours();
  if (charts.studyHours) { updateStudyHoursChart(); }
  App.toast("Today's study hours deleted.", 'warning');
}

function resetStudyHoursWeek() {
  App.confirm(
    "This will reset study hours for the last 7 days to zero. All-time history outside this week is kept.",
    "Reset This Week?",
    () => {
      const data  = getStudyHoursData();
      const dates = getLast7DatesLabels();
      dates.forEach(d => { delete data[d]; });
      SD.set(SD.KEYS.STUDY_HOURS, data);
      loadStudyHours();
      if (charts.studyHours) { updateStudyHoursChart(); }
      App.toast("This week's study hours have been reset.", 'warning');
    }
  );
}

function updateStudyHoursChart() {
  const dates = getLast7DatesLabels();
  const data = getStudyHoursData();
  const values = dates.map(d => data[d] || 0);
  const labels = dates.map(d => new Date(d).toLocaleDateString('en-IN',{weekday:'short'}));
  if (charts.studyHours) {
    charts.studyHours.data.labels = labels;
    charts.studyHours.data.datasets[0].data = values;
    charts.studyHours.update();
  }
}

/* ---- Init All Charts ---- */
function initCharts() {
  initStudyHoursChart();
  initAttendanceChart();
  initGoalChart();
  initSubjectRadarChart();
  initProductivityChart();
  initExamPrepChart();
}

function initStudyHoursChart() {
  const dates = getLast7DatesLabels();
  const data = getStudyHoursData();
  const values = dates.map(d => data[d] || 0);
  const labels = dates.map(d => new Date(d).toLocaleDateString('en-IN',{weekday:'short'}));

  const ctx = document.getElementById('studyHoursChart')?.getContext('2d');
  if (!ctx) return;
  charts.studyHours = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Study Hours',
        data: values,
        backgroundColor: 'rgba(99,102,241,0.6)',
        borderColor: '#6366F1',
        borderWidth: 2,
        borderRadius: 8,
        borderSkipped: false,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, max: 12, grid: { color: 'rgba(99,102,241,0.1)' }, ticks: { stepSize: 2 } },
        x: { grid: { display: false } }
      },
      animation: { duration: 1000, easing: 'easeOutQuart' }
    }
  });
}

function initAttendanceChart() {
  const subjects = SD.getArray(SD.KEYS.ATTENDANCE);
  const ctx = document.getElementById('attendanceChart')?.getContext('2d');
  if (!ctx) return;

  const labels = subjects.length > 0 ? subjects.map(s => s.name) : ['Add subjects in Attendance page'];
  const values = subjects.length > 0 ? subjects.map(s => s.total > 0 ? Math.round((s.attended/s.total)*100) : 0) : [0];
  const bgColors = subjects.map((_,i) => Object.values(CHART_COLORS)[i % 8] + 'CC');

  charts.attendance = new Chart(ctx, {
    type: 'doughnut',
    data: { labels, datasets: [{ data: values, backgroundColor: bgColors, borderWidth: 2, borderColor: '#1E293B' }] },
    options: {
      responsive: true, maintainAspectRatio: true, cutout: '65%',
      plugins: { legend: { position: 'right', labels: { padding: 12, font: { size: 11 } } } },
      animation: { duration: 1200, easing: 'easeOutBounce' }
    }
  });
}

function initGoalChart() {
  const dates = getLast7DatesLabels();
  const allGoals = SD.getArray(SD.KEYS.GOALS_DAILY);
  const values = dates.map(d => {
    const dayGoals = allGoals.filter(g => g.date === d);
    return dayGoals.length > 0 ? Math.round((dayGoals.filter(g=>g.done).length / dayGoals.length) * 100) : 0;
  });
  const labels = dates.map(d => new Date(d).toLocaleDateString('en-IN',{weekday:'short'}));

  const ctx = document.getElementById('goalChart')?.getContext('2d');
  if (!ctx) return;
  charts.goals = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Goal Completion %',
        data: values,
        borderColor: '#06B6D4',
        backgroundColor: 'rgba(6,182,212,0.1)',
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        pointBackgroundColor: '#06B6D4',
        pointRadius: 5
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { min: 0, max: 100, grid: { color: 'rgba(99,102,241,0.1)' }, ticks: { callback: v => v + '%' } },
        x: { grid: { display: false } }
      },
      animation: { duration: 1000 }
    }
  });
}

function initSubjectRadarChart() {
  const subjects = SD.getArray(SD.KEYS.ATTENDANCE);
  const labels = subjects.length > 0 ? subjects.map(s => s.name) : ['DSA','OS','DBMS','CN','SE','TOC'];
  const values = subjects.length > 0 ? subjects.map(s => s.total > 0 ? Math.round((s.attended/s.total)*100) : 0) : [80,65,90,75,85,70];

  const ctx = document.getElementById('subjectRadarChart')?.getContext('2d');
  if (!ctx) return;
  charts.radar = new Chart(ctx, {
    type: 'radar',
    data: {
      labels,
      datasets: [{
        label: 'Attendance %',
        data: values,
        borderColor: '#8B5CF6',
        backgroundColor: 'rgba(139,92,246,0.2)',
        borderWidth: 2,
        pointBackgroundColor: '#8B5CF6'
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: true,
      plugins: { legend: { display: false } },
      scales: { r: { min: 0, max: 100, ticks: { stepSize: 25, font: { size: 10 } }, grid: { color: 'rgba(99,102,241,0.2)' }, pointLabels: { font: { size: 10 } } } },
      animation: { duration: 1200 }
    }
  });
}

function initProductivityChart() {
  const dates = getLast7DatesLabels();
  const allGoals = SD.getArray(SD.KEYS.GOALS_DAILY);
  const habits = SD.getArray(SD.KEYS.HABITS);
  const pomoData = SD.get(SD.KEYS.POMODORO) || {};

  const values = dates.map(d => {
    const dayGoals = allGoals.filter(g => g.date === d && g.done).length;
    const dayHabits = habits.filter(h => (h.checks||{})[d]).length;
    return dayGoals * 15 + dayHabits * 10;
  });
  const labels = dates.map(d => new Date(d).toLocaleDateString('en-IN',{weekday:'short'}));

  const ctx = document.getElementById('productivityChart')?.getContext('2d');
  if (!ctx) return;
  charts.productivity = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: 'Productivity Score',
        data: values,
        borderColor: '#F59E0B',
        backgroundColor: 'rgba(245,158,11,0.1)',
        borderWidth: 2,
        fill: true,
        tension: 0.4,
        pointBackgroundColor: '#F59E0B',
        pointRadius: 5
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { beginAtZero: true, grid: { color: 'rgba(99,102,241,0.1)' } },
        x: { grid: { display: false } }
      }
    }
  });
}

function buildExamPrepInputs() {
  const exams = SD.getArray(SD.KEYS.EXAMS).filter(e => !e.completed);
  const container = document.getElementById('exam-prep-inputs');
  if (!container) return;
  const prepData = SD.get('sd_exam_prep') || {};

  if (exams.length === 0) {
    container.innerHTML = '<p style="font-size:0.8rem;color:var(--text-muted);">Add exams to track preparation status</p>';
    return;
  }

  container.innerHTML = exams.slice(0,5).map(e => `
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;font-size:0.8rem;">
      <span style="min-width:100px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${e.subject}</span>
      <input type="range" min="0" max="100" value="${prepData[e.id]||0}" style="flex:1;" oninput="updateExamPrep('${e.id}',this.value,this)" />
      <span style="min-width:35px;text-align:right;" id="prep-val-${e.id}">${prepData[e.id]||0}%</span>
    </div>`).join('');

  initExamPrepChart();
}

function updateExamPrep(id, val, input) {
  const el = document.getElementById('prep-val-' + id);
  if (el) el.textContent = val + '%';
  const prepData = SD.get('sd_exam_prep') || {};
  prepData[id] = parseInt(val);
  SD.set('sd_exam_prep', prepData);

  if (charts.examPrep) {
    const exams = SD.getArray(SD.KEYS.EXAMS).filter(e => !e.completed).slice(0,5);
    charts.examPrep.data.datasets[0].data = exams.map(e => prepData[e.id] || 0);
    charts.examPrep.update();
  }
}

function initExamPrepChart() {
  const exams = SD.getArray(SD.KEYS.EXAMS).filter(e => !e.completed).slice(0,5);
  const prepData = SD.get('sd_exam_prep') || {};
  const labels = exams.length > 0 ? exams.map(e => e.subject) : ['Add exams'];
  const values = exams.length > 0 ? exams.map(e => prepData[e.id] || 0) : [0];

  const ctx = document.getElementById('examPrepChart')?.getContext('2d');
  if (!ctx) return;
  if (charts.examPrep) { charts.examPrep.destroy(); }
  charts.examPrep = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Preparation %',
        data: values,
        backgroundColor: values.map(v => v >= 80 ? 'rgba(16,185,129,0.7)' : v >= 50 ? 'rgba(245,158,11,0.7)' : 'rgba(239,68,68,0.7)'),
        borderRadius: 6
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true, maintainAspectRatio: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { min: 0, max: 100, grid: { color: 'rgba(99,102,241,0.1)' }, ticks: { callback: v => v + '%' } },
        y: { grid: { display: false } }
      }
    }
  });
}

/* ---- SGPA Trend Chart (same SVG engine as CGPA page) ---- */
function renderAnalyticsSGPAChart() {
  const wrap = document.getElementById('analytics-sgpa-wrap');
  if (!wrap) return;

  const cgpaData   = SD.get(SD.KEYS.CGPA) || { semesters: [] };
  const semesters  = cgpaData.semesters || [];

  if (semesters.length === 0) return; // leave the placeholder text

  /* Reuse grade-points logic inline (no dependency on cgpa.js) */
  const GP = { 'O': 10, 'A+': 9, 'A': 8, 'B+': 7, 'B': 6, 'P': 5, 'F': 0 };
  const calcSGPALocal = subjects => {
    if (!subjects || !subjects.length) return 0;
    const pts = subjects.reduce((s, x) => s + (GP[x.grade] || 0) * x.credits, 0);
    const cr  = subjects.reduce((s, x) => s + x.credits, 0);
    return cr > 0 ? parseFloat((pts / cr).toFixed(2)) : 0;
  };

  const sgpas  = semesters.map(s => calcSGPALocal(s.subjects || []));
  const labels = semesters.map(s => s.name);
  const n      = sgpas.length;
  const cgpa   = n > 0
    ? parseFloat((semesters.reduce((acc, s) => {
        const pts = (s.subjects||[]).reduce((a,x) => a + (GP[x.grade]||0)*x.credits, 0);
        const cr  = (s.subjects||[]).reduce((a,x) => a + x.credits, 0);
        return { pts: acc.pts + pts, cr: acc.cr + cr };
      }, { pts:0, cr:0 })).pts /
      Math.max(1, semesters.reduce((a,s) =>
        a + (s.subjects||[]).reduce((b,x) => b + x.credits, 0), 0)
      )).toFixed(2)
    : 0;

  /* SVG dimensions */
  const W     = Math.max(360, n * 100);
  const H     = 210;
  const PL = 44, PR = 20, PT = 24, PB = 54;
  const cW = W - PL - PR;
  const cH = H - PT - PB;

  const xStep = n > 1 ? cW / (n - 1) : cW / 2;
  const toX   = i => PL + (n > 1 ? i * xStep : cW / 2);
  const toY   = v => PT + cH - (v / 10) * cH;

  /* Grid */
  let grid = '';
  [0, 2, 4, 6, 8, 10].forEach(v => {
    const y = toY(v);
    grid += `<line x1="${PL}" y1="${y}" x2="${W-PR}" y2="${y}" stroke="rgba(99,102,241,0.12)" stroke-width="1" stroke-dasharray="4,3"/>
             <text x="${PL-6}" y="${y+4}" text-anchor="end" font-size="10" fill="#64748B">${v}</text>`;
  });

  /* CGPA target line */
  const cgpaNum = parseFloat(cgpa);
  if (cgpaNum > 0) {
    const cy = toY(cgpaNum);
    grid += `<line x1="${PL}" y1="${cy}" x2="${W-PR}" y2="${cy}"
      stroke="rgba(245,158,11,0.55)" stroke-width="1.5" stroke-dasharray="6,3"/>
      <text x="${W-PR+2}" y="${cy+4}" font-size="9" fill="#F59E0B">CGPA ${cgpaNum}</text>`;
  }

  /* Area + line */
  const pts = sgpas.map((v,i) => `${toX(i)},${toY(v)}`).join(' ');
  const aBottom = PT + cH;
  const area = n > 1
    ? `<polygon points="${toX(0)},${aBottom} ${pts} ${toX(n-1)},${aBottom}" fill="url(#sgAreaG)" opacity="0.28"/>`
    : '';
  const line = n > 1
    ? `<polyline points="${pts}" fill="none" stroke="url(#sgLineG)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>`
    : '';

  /* Dots */
  let dots = '';
  sgpas.forEach((v, i) => {
    const cx    = toX(i), cy = toY(v);
    const color = v >= 9 ? '#10B981' : v >= 7 ? '#6366F1' : v >= 5 ? '#F59E0B' : '#EF4444';
    const short = labels[i].replace(/semester/i,'Sem').replace(/sem /i,'S');
    dots += `
      <circle cx="${cx}" cy="${cy}" r="5.5" fill="${color}" stroke="var(--bg-secondary,#1E293B)" stroke-width="2"/>
      <text x="${cx}" y="${cy-11}" text-anchor="middle" font-size="11" font-weight="700" fill="${color}">${v.toFixed(1)}</text>
      <text x="${cx}" y="${H-8}" text-anchor="middle" font-size="10" fill="#64748B">${short}</text>`;
  });

  wrap.innerHTML = `
  <svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" style="display:block;min-width:${W}px;">
    <defs>
      <linearGradient id="sgLineG" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="#6366F1"/>
        <stop offset="100%" stop-color="#06B6D4"/>
      </linearGradient>
      <linearGradient id="sgAreaG" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#6366F1" stop-opacity="0.6"/>
        <stop offset="100%" stop-color="#6366F1" stop-opacity="0"/>
      </linearGradient>
    </defs>
    ${grid}${area}${line}${dots}
  </svg>
  <div style="display:flex;justify-content:center;align-items:center;gap:20px;margin-top:8px;flex-wrap:wrap;font-size:0.72rem;color:#64748B;">
    <span style="display:flex;align-items:center;gap:5px;"><span style="width:10px;height:3px;background:linear-gradient(90deg,#6366F1,#06B6D4);border-radius:2px;display:inline-block;"></span>SGPA</span>
    <span style="display:flex;align-items:center;gap:5px;"><span style="width:10px;height:2px;background:#F59E0B;border-radius:1px;display:inline-block;"></span>Overall CGPA</span>
    <span style="display:flex;align-items:center;gap:5px;"><span style="width:8px;height:8px;background:#10B981;border-radius:50%;display:inline-block;"></span>≥9 Outstanding</span>
    <span style="display:flex;align-items:center;gap:5px;"><span style="width:8px;height:8px;background:#6366F1;border-radius:50%;display:inline-block;"></span>≥7 Good</span>
    <span style="display:flex;align-items:center;gap:5px;"><span style="width:8px;height:8px;background:#F59E0B;border-radius:50%;display:inline-block;"></span>≥5 Average</span>
    <span style="display:flex;align-items:center;gap:5px;"><span style="width:8px;height:8px;background:#EF4444;border-radius:50%;display:inline-block;"></span>Below avg</span>
  </div>`;
}
