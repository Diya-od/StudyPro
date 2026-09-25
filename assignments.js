/* ============================================
   ASSIGNMENTS.JS - Assignment Tracker Logic
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {
  populateSubjectFilter();
  renderAssignments();
});

function getSubjects() {
  const all = SD.getArray(SD.KEYS.ASSIGNMENTS);
  return [...new Set(all.map(a => a.subject).filter(Boolean))];
}

function populateSubjectFilter() {
  const sel = document.getElementById('filter-subject');
  const datalist = document.getElementById('subject-suggestions');
  if (!sel) return;
  const subjects = getSubjects();
  subjects.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s; opt.textContent = s;
    sel.appendChild(opt);
    if (datalist) {
      const dopt = document.createElement('option');
      dopt.value = s; datalist.appendChild(dopt);
    }
  });
}

function renderAssignments() {
  let assignments = SD.getArray(SD.KEYS.ASSIGNMENTS);
  const subjectFilter = document.getElementById('filter-subject')?.value || '';
  const priorityFilter = document.getElementById('filter-priority')?.value || '';
  const statusFilter = document.getElementById('filter-status')?.value || 'pending';

  // Progress stats
  const total = assignments.length;
  const completed = assignments.filter(a => a.completed).length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const progressText = document.getElementById('progress-text');
  const progressBar = document.getElementById('completion-bar');
  if (progressText) progressText.textContent = `${completed} of ${total} completed`;
  if (progressBar) progressBar.style.width = pct + '%';

  // Apply filters
  if (subjectFilter) assignments = assignments.filter(a => a.subject === subjectFilter);
  if (priorityFilter) assignments = assignments.filter(a => a.priority === priorityFilter);
  if (statusFilter === 'pending') assignments = assignments.filter(a => !a.completed);
  else if (statusFilter === 'completed') assignments = assignments.filter(a => a.completed);

  // Sort: overdue first, then by due date
  assignments.sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    const da = a.dueDate ? new Date(a.dueDate) : new Date('9999-12-31');
    const db = b.dueDate ? new Date(b.dueDate) : new Date('9999-12-31');
    return da - db;
  });

  const container = document.getElementById('assignments-list');
  if (!container) return;

  if (assignments.length === 0) {
    container.innerHTML = `<div class="empty-state"><i class="fas fa-clipboard-check"></i><h5>No assignments found</h5><p>Add your first assignment to get started</p><button class="btn btn-primary" onclick="openModal('add-assignment-modal')" style="margin-top:16px;"><i class="fas fa-plus"></i> Add Assignment</button></div>`;
    return;
  }

  container.innerHTML = assignments.map(a => buildAssignmentHTML(a)).join('');
}

function buildAssignmentHTML(a) {
  const isOverdue = !a.completed && a.dueDate && new Date(a.dueDate) < new Date();
  const colors = { High: 'danger', Medium: 'warning', Low: 'success' };
  const pColor = colors[a.priority] || 'primary';
  const dueDiff = a.dueDate ? Math.ceil((new Date(a.dueDate) - new Date()) / 86400000) : null;
  let dueLabel = a.dueDate || 'No due date';
  if (a.dueDate && !a.completed) {
    if (dueDiff < 0) dueLabel = `<span style="color:var(--color-danger)">⚠️ Overdue by ${Math.abs(dueDiff)}d</span>`;
    else if (dueDiff === 0) dueLabel = `<span style="color:var(--color-warning)">⚡ Due Today!</span>`;
    else if (dueDiff <= 3) dueLabel = `<span style="color:var(--color-warning)">📅 In ${dueDiff} days</span>`;
    else dueLabel = a.dueDate;
  }

  return `
  <div class="assignment-item ${isOverdue ? 'overdue' : ''} ${a.completed ? 'completed' : ''}" id="asn-${a.id}" data-aos="fade-up">
    <div class="assignment-checkbox ${a.completed ? 'checked' : ''}" onclick="toggleComplete('${a.id}')">
      ${a.completed ? '<i class="fas fa-check" style="font-size:10px;"></i>' : ''}
    </div>
    <div class="assignment-info">
      <div class="assignment-title">${a.title}</div>
      <div class="assignment-meta">
        ${a.subject ? `<span><i class="fas fa-book"></i> ${a.subject}</span>` : ''}
        <span><i class="fas fa-calendar"></i> ${dueLabel}</span>
        <span class="badge badge-${pColor}">${a.priority || 'Medium'}</span>
        ${a.type ? `<span class="badge badge-accent">${a.type}</span>` : ''}
      </div>
      ${a.notes ? `<div style="font-size:0.8rem;color:var(--text-muted);margin-top:6px;"><i class="fas fa-sticky-note"></i> ${a.notes}</div>` : ''}
    </div>
    <div class="assignment-actions">
      <button class="btn-icon" onclick="editAssignment('${a.id}')" title="Edit"><i class="fas fa-edit"></i></button>
      <button class="btn-icon" onclick="deleteAssignment('${a.id}')" title="Delete" style="color:var(--color-danger);"><i class="fas fa-trash"></i></button>
    </div>
  </div>`;
}

function toggleComplete(id) {
  SD.updateIn(SD.KEYS.ASSIGNMENTS, id, a => ({ ...a, completed: !a.completed, completedAt: !a.completed ? new Date().toISOString() : null }));
  renderAssignments();
  App.toast('Assignment updated!', 'success');
}

function editAssignment(id) {
  const a = SD.getArray(SD.KEYS.ASSIGNMENTS).find(x => x.id === id);
  if (!a) return;
  document.getElementById('a-title').value = a.title || '';
  document.getElementById('a-subject').value = a.subject || '';
  document.getElementById('a-priority').value = a.priority || 'Medium';
  document.getElementById('a-due').value = a.dueDate || '';
  document.getElementById('a-type').value = a.type || 'Assignment';
  document.getElementById('a-notes').value = a.notes || '';
  document.getElementById('a-edit-id').value = id;
  document.getElementById('assignment-modal-title').textContent = 'Edit Assignment';
  openModal('add-assignment-modal');
}

function saveAssignment() {
  const title = document.getElementById('a-title').value.trim();
  if (!title) { App.toast('Please enter a title', 'error'); return; }

  const editId = document.getElementById('a-edit-id').value;
  const assignment = {
    id: editId || SD.genId(),
    title,
    subject: document.getElementById('a-subject').value.trim(),
    priority: document.getElementById('a-priority').value,
    dueDate: document.getElementById('a-due').value,
    type: document.getElementById('a-type').value,
    notes: document.getElementById('a-notes').value.trim(),
    completed: false,
    createdAt: new Date().toISOString()
  };

  if (editId) {
    const existing = SD.getArray(SD.KEYS.ASSIGNMENTS).find(x => x.id === editId);
    if (existing) assignment.completed = existing.completed;
    SD.updateIn(SD.KEYS.ASSIGNMENTS, editId, assignment);
    App.toast('Assignment updated!', 'success');
  } else {
    SD.pushTo(SD.KEYS.ASSIGNMENTS, assignment);
    App.toast('Assignment added!', 'success');
  }

  // Reset form
  document.getElementById('a-title').value = '';
  document.getElementById('a-subject').value = '';
  document.getElementById('a-priority').value = 'Medium';
  document.getElementById('a-due').value = '';
  document.getElementById('a-notes').value = '';
  document.getElementById('a-edit-id').value = '';
  document.getElementById('assignment-modal-title').textContent = 'Add Assignment';

  closeModal('add-assignment-modal');
  populateSubjectFilter();
  renderAssignments();
}

function deleteAssignment(id) {
  App.confirm('This will permanently delete this assignment.', 'Delete Assignment?', () => {
    SD.removeFrom(SD.KEYS.ASSIGNMENTS, id);
    renderAssignments();
    App.toast('Assignment deleted', 'warning');
  });
}
