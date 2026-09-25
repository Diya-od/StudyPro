/* ============================================
   EXAMS.JS - Exam Countdown Timers
   ============================================ */

let countdownInterval = null;

document.addEventListener('DOMContentLoaded', () => {
  renderExams();
  startCountdownUpdater();
});

function renderExams() {
  let exams = SD.getArray(SD.KEYS.EXAMS);
  exams.sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    return new Date(a.date + ' ' + (a.time||'09:00')) - new Date(b.date + ' ' + (b.time||'09:00'));
  });

  const urgent = exams.filter(e => !e.completed && getDays(e) <= 3).length;
  const soon   = exams.filter(e => !e.completed && getDays(e) > 3 && getDays(e) <= 7).length;
  const safe   = exams.filter(e => !e.completed && getDays(e) > 7).length;
  const done   = exams.filter(e => e.completed).length;

  const el = id => document.getElementById(id);
  if (el('urgent-count')) el('urgent-count').textContent = urgent;
  if (el('soon-count'))   el('soon-count').textContent   = soon;
  if (el('safe-count'))   el('safe-count').textContent   = safe;
  if (el('done-count'))   el('done-count').textContent   = done;

  const container = document.getElementById('exams-list');
  if (!container) return;

  if (exams.length === 0) {
    container.innerHTML = `<div class="empty-state"><i class="fas fa-calendar-times"></i><h5>No exams added</h5><p>Add your exam schedule to see live countdowns</p><button class="btn btn-primary" onclick="openModal('add-exam-modal')" style="margin-top:16px;"><i class="fas fa-plus"></i> Add Exam</button></div>`;
    return;
  }

  container.innerHTML = exams.map(e => buildExamCard(e)).join('');
}

function getDays(e) {
  return Math.ceil((new Date(e.date) - new Date()) / 86400000);
}

function buildExamCard(e) {
  const daysLeft = getDays(e);
  const cls = e.completed ? 'safe' : daysLeft <= 3 ? 'urgent' : daysLeft <= 7 ? 'soon' : 'safe';
  const badgeCls = e.completed ? 'success' : cls === 'urgent' ? 'danger' : cls === 'soon' ? 'warning' : 'success';

  const examDate = new Date(e.date + 'T' + (e.time || '09:00'));
  const now = new Date();
  const totalSec = Math.max(0, Math.floor((examDate - now) / 1000));
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;

  return `
  <div class="countdown-card ${cls}" data-exam-id="${e.id}" data-aos="fade-up">
    <div style="display:flex;justify-content:space-between;align-items:flex-start;">
      <div>
        <div style="font-size:1.1rem;font-weight:700;margin-bottom:4px;">${e.name}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
          <span class="badge badge-${badgeCls}">${e.subject}</span>
          <span class="badge badge-accent">${e.type || 'Exam'}</span>
          <span style="font-size:0.8rem;color:var(--text-muted);"><i class="fas fa-calendar"></i> ${e.date}${e.time ? ' at ' + e.time : ''}</span>
        </div>
        ${e.notes ? `<div style="font-size:0.8rem;color:var(--text-muted);margin-top:6px;">${e.notes}</div>` : ''}
      </div>
      <div style="display:flex;gap:8px;align-items:center;">
        ${!e.completed ? `<button class="btn btn-sm btn-success" onclick="markExamDone('${e.id}')"><i class="fas fa-check"></i> Done</button>` : `<span class="badge badge-success"><i class="fas fa-check"></i> Completed</span>`}
        <button class="btn-icon" onclick="editExam('${e.id}')"><i class="fas fa-edit"></i></button>
        <button class="btn-icon" onclick="deleteExam('${e.id}')" style="color:var(--color-danger);"><i class="fas fa-trash"></i></button>
      </div>
    </div>
    ${!e.completed ? `
    <div class="countdown-display" id="cd-${e.id}">
      <div class="countdown-unit"><div class="countdown-value cd-d">${d}</div><div class="countdown-label">Days</div></div>
      <div class="countdown-sep">:</div>
      <div class="countdown-unit"><div class="countdown-value cd-h">${String(h).padStart(2,'0')}</div><div class="countdown-label">Hours</div></div>
      <div class="countdown-sep">:</div>
      <div class="countdown-unit"><div class="countdown-value cd-m">${String(m).padStart(2,'0')}</div><div class="countdown-label">Mins</div></div>
      <div class="countdown-sep">:</div>
      <div class="countdown-unit"><div class="countdown-value cd-s">${String(s).padStart(2,'0')}</div><div class="countdown-label">Secs</div></div>
    </div>` : ''}
  </div>`;
}

function startCountdownUpdater() {
  if (countdownInterval) clearInterval(countdownInterval);
  countdownInterval = setInterval(() => {
    const exams = SD.getArray(SD.KEYS.EXAMS).filter(e => !e.completed);
    exams.forEach(e => {
      const cd = document.getElementById('cd-' + e.id);
      if (!cd) return;
      const examDate = new Date(e.date + 'T' + (e.time || '09:00'));
      const totalSec = Math.max(0, Math.floor((examDate - new Date()) / 1000));
      cd.querySelector('.cd-d').textContent = Math.floor(totalSec / 86400);
      cd.querySelector('.cd-h').textContent = String(Math.floor((totalSec % 86400) / 3600)).padStart(2,'0');
      cd.querySelector('.cd-m').textContent = String(Math.floor((totalSec % 3600) / 60)).padStart(2,'0');
      cd.querySelector('.cd-s').textContent = String(totalSec % 60).padStart(2,'0');
    });
  }, 1000);
}

function markExamDone(id) {
  SD.updateIn(SD.KEYS.EXAMS, id, e => ({ ...e, completed: true }));
  renderExams();
  App.toast('Exam marked as completed! 🎉', 'success');
}

function editExam(id) {
  const e = SD.getArray(SD.KEYS.EXAMS).find(x => x.id === id);
  if (!e) return;
  document.getElementById('e-name').value = e.name || '';
  document.getElementById('e-subject').value = e.subject || '';
  document.getElementById('e-date').value = e.date || '';
  document.getElementById('e-time').value = e.time || '09:00';
  document.getElementById('e-type').value = e.type || 'End Semester';
  document.getElementById('e-notes').value = e.notes || '';
  document.getElementById('e-edit-id').value = id;
  document.getElementById('exam-modal-title').textContent = 'Edit Exam';
  openModal('add-exam-modal');
}

function saveExam() {
  const name = document.getElementById('e-name').value.trim();
  const subject = document.getElementById('e-subject').value.trim();
  const date = document.getElementById('e-date').value;
  if (!name || !subject || !date) { App.toast('Name, subject and date required', 'error'); return; }

  const editId = document.getElementById('e-edit-id').value;
  const exam = {
    id: editId || SD.genId(),
    name, subject, date,
    time: document.getElementById('e-time').value,
    type: document.getElementById('e-type').value,
    notes: document.getElementById('e-notes').value.trim(),
    completed: false
  };

  if (editId) {
    const existing = SD.getArray(SD.KEYS.EXAMS).find(x => x.id === editId);
    if (existing) exam.completed = existing.completed;
    SD.updateIn(SD.KEYS.EXAMS, editId, exam);
    App.toast('Exam updated!', 'success');
  } else {
    SD.pushTo(SD.KEYS.EXAMS, exam);
    App.toast('Exam added!', 'success');
  }

  document.getElementById('e-name').value = '';
  document.getElementById('e-subject').value = '';
  document.getElementById('e-date').value = '';
  document.getElementById('e-edit-id').value = '';
  document.getElementById('exam-modal-title').textContent = 'Add Exam';
  closeModal('add-exam-modal');
  renderExams();
  startCountdownUpdater();
}

function deleteExam(id) {
  App.confirm('This will permanently delete this exam.', 'Delete Exam?', () => {
    SD.removeFrom(SD.KEYS.EXAMS, id);
    renderExams();
    App.toast('Exam deleted', 'warning');
  });
}
