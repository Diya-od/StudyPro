/* ============================================
   ATTENDANCE.JS - Attendance Calculator
   ============================================ */

document.addEventListener('DOMContentLoaded', renderAttendance);

/* ---- Live sync: refresh when attendance data changes elsewhere ---- */
// Fires when another tab/page (e.g. Timetable) updates localStorage
window.addEventListener('storage', function (e) {
  if (e.key === SD.KEYS.ATTENDANCE) {
    renderAttendance();
  }
});

// Refresh when the user switches back to this tab (same-tab edits from timetable)
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState === 'visible') {
    renderAttendance();
  }
});

// Refresh when window regains focus
window.addEventListener('focus', renderAttendance);

function renderAttendance() {
  const subjects = SD.getArray(SD.KEYS.ATTENDANCE);
  const container = document.getElementById('subjects-list');
  if (!container) return;

  // Overall stats
  const totalPresent = subjects.reduce((s, sub) => s + (sub.attended || 0), 0);
  const totalClasses = subjects.reduce((s, sub) => s + (sub.total || 0), 0);
  const overallPct = totalClasses > 0 ? Math.round((totalPresent / totalClasses) * 100) : 0;
  const lowCount = subjects.filter(s => calcPct(s) < 75).length;
  const totalBunkable = subjects.reduce((s, sub) => s + Math.max(0, calcBunkable(sub)), 0);

  const el = id => document.getElementById(id);
  if (el('overall-pct')) el('overall-pct').textContent = totalClasses > 0 ? overallPct + '%' : '--%';
  if (el('subject-count')) el('subject-count').textContent = subjects.length;
  if (el('low-count')) el('low-count').textContent = lowCount;
  if (el('bunk-count')) el('bunk-count').textContent = totalBunkable;

  if (subjects.length === 0) {
    container.innerHTML = `<div class="empty-state"><i class="fas fa-user-times"></i><h5>No subjects added</h5><p>Add your subjects to start tracking attendance</p><button class="btn btn-primary" onclick="openModal('add-subject-modal')" style="margin-top:16px;"><i class="fas fa-plus"></i> Add Subject</button></div>`;
    return;
  }

  container.innerHTML = subjects.map(s => buildSubjectCard(s)).join('');
}

function calcPct(s) {
  return s.total > 0 ? Math.round((s.attended / s.total) * 100) : 0;
}

/* ---- Check if a subject is scheduled in the timetable ---- */
function isInTimetable(subjectName) {
  const tt = SD.get(SD.KEYS.TIMETABLE) || {};
  return Object.values(tt).some(entry => entry && entry.subject === subjectName);
}

function calcBunkable(s) {
  // How many more can be missed while staying above target%
  const target = (s.target || 75) / 100;
  // attended / (total + extra) >= target → solve for extra
  // Can bunk x more if: attended / (total + x) >= target
  // attended >= target * (total + x)
  // x <= (attended - target * total) / target
  const bunkable = Math.floor((s.attended - target * s.total) / target);
  return bunkable;
}

function calcNeeded(s) {
  // How many consecutive to attend to reach target%
  const target = (s.target || 75) / 100;
  // (attended + x) / (total + x) >= target
  // attended + x >= target * total + target * x
  // x(1 - target) >= target * total - attended
  if (calcPct(s) >= (s.target || 75)) return 0;
  const needed = Math.ceil((target * s.total - s.attended) / (1 - target));
  return Math.max(0, needed);
}

function buildSubjectCard(s) {
  const pct      = calcPct(s);
  const target   = s.target || 75;
  const cls      = pct < 75 ? 'danger' : pct < target ? 'warning' : 'success';
  const bunkable = calcBunkable(s);
  const needed   = calcNeeded(s);
  const barColor = cls === 'danger' ? 'var(--color-danger)' : cls === 'warning' ? 'var(--color-warning)' : 'var(--color-success)';

  const infoHtml = bunkable > 0
    ? `<span class="att-info-text" style="color:var(--color-success);">
         <i class="fas fa-couch"></i> Can bunk <strong>${bunkable}</strong> more class${bunkable !== 1 ? 'es' : ''}
       </span>`
    : `<span class="att-info-text" style="color:var(--color-danger);">
         <i class="fas fa-exclamation-circle"></i> Attend next <strong>${needed}</strong> class${needed !== 1 ? 'es' : ''} to reach ${target}%
       </span>`;

  const linked = isInTimetable(s.name);

  return `
  <div class="att-card ${cls}">
    <div class="att-card-top">
      <div class="att-card-meta">
        <div class="att-card-name">
          ${s.name}
          ${linked ? `<span class="att-linked-badge" title="Synced with your Timetable — mark Present/Absent from any lecture chip"><i class="fas fa-link"></i> Timetable</span>` : ''}
        </div>
        <div class="att-card-sub">
          <i class="fas fa-check-square"></i> ${s.attended} attended &nbsp;·&nbsp;
          <i class="fas fa-calendar"></i> ${s.total} total &nbsp;·&nbsp;
          Target: ${target}%
        </div>
      </div>
      <div class="att-card-right">
        <div class="att-pct ${cls}">${pct}%</div>
        <button class="btn-icon" onclick="editSubject('${s.id}')" title="Edit">
          <i class="fas fa-edit"></i>
        </button>
        <button class="btn-icon" onclick="deleteSubject('${s.id}')" style="color:var(--color-danger);" title="Delete">
          <i class="fas fa-trash"></i>
        </button>
      </div>
    </div>

    <div class="att-progress">
      <div class="att-progress-fill" style="width:${Math.min(pct,100)}%;background:${barColor};"></div>
    </div>

    <div class="att-card-bottom">
      ${infoHtml}
      <div class="att-mark-btns">
        <button class="att-mark-btn att-mark-present" onclick="markAttendance('${s.id}', true)">
          <i class="fas fa-check"></i> Present
        </button>
        <button class="att-mark-btn att-mark-absent" onclick="markAttendance('${s.id}', false)">
          <i class="fas fa-times"></i> Absent
        </button>
      </div>
    </div>
  </div>`;
}

function markAttendance(id, present) {
  SD.updateIn(SD.KEYS.ATTENDANCE, id, s => ({
    ...s,
    attended: present ? s.attended + 1 : s.attended,
    total: s.total + 1
  }));
  renderAttendance();
  App.toast(present ? 'Marked Present ✅' : 'Marked Absent ❌', present ? 'success' : 'warning');
}

function editSubject(id) {
  const s = SD.getArray(SD.KEYS.ATTENDANCE).find(x => x.id === id);
  if (!s) return;
  document.getElementById('s-name').value = s.name || '';
  document.getElementById('s-attended').value = s.attended || 0;
  document.getElementById('s-total').value = s.total || 0;
  document.getElementById('s-target').value = s.target || 75;
  document.getElementById('s-edit-id').value = id;
  document.getElementById('subject-modal-title').textContent = 'Edit Subject';
  openModal('add-subject-modal');
}

function saveSubject() {
  const name = document.getElementById('s-name').value.trim();
  const attended = parseInt(document.getElementById('s-attended').value) || 0;
  const total = parseInt(document.getElementById('s-total').value) || 0;
  const target = parseInt(document.getElementById('s-target').value) || 75;

  if (!name) { App.toast('Subject name required', 'error'); return; }
  if (total < attended) { App.toast('Total classes must be ≥ attended', 'error'); return; }
  if (total < 1) { App.toast('Total classes must be at least 1', 'error'); return; }

  const editId = document.getElementById('s-edit-id').value;
  const subject = { id: editId || SD.genId(), name, attended, total, target };

  if (editId) {
    SD.updateIn(SD.KEYS.ATTENDANCE, editId, subject);
    App.toast('Subject updated!', 'success');
  } else {
    SD.pushTo(SD.KEYS.ATTENDANCE, subject);
    App.toast('Subject added!', 'success');
  }

  document.getElementById('s-name').value = '';
  document.getElementById('s-attended').value = '';
  document.getElementById('s-total').value = '';
  document.getElementById('s-target').value = 75;
  document.getElementById('s-edit-id').value = '';
  document.getElementById('subject-modal-title').textContent = 'Add Subject';
  closeModal('add-subject-modal');
  renderAttendance();
}

function deleteSubject(id) {
  App.confirm('This will delete this subject and its attendance data.', 'Delete Subject?', () => {
    SD.removeFrom(SD.KEYS.ATTENDANCE, id);
    renderAttendance();
    App.toast('Subject deleted', 'warning');
  });
}
