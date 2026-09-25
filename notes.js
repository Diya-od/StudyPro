/* ============================================
   NOTES.JS - Notes & Knowledge Base
   ============================================ */

const NOTE_COLORS = ['#6366F1','#10B981','#F59E0B','#EF4444','#06B6D4','#8B5CF6','#EC4899'];

// File type config
const FILE_TYPES = {
  'application/pdf':                                                  { icon: 'fa-file-pdf',       color: '#EF4444', label: 'PDF'  },
  'application/vnd.ms-powerpoint':                                    { icon: 'fa-file-powerpoint', color: '#F59E0B', label: 'PPT'  },
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': { icon: 'fa-file-powerpoint', color: '#F59E0B', label: 'PPTX' },
  'application/vnd.ms-excel':                                         { icon: 'fa-file-excel',     color: '#10B981', label: 'XLS'  },
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':{ icon: 'fa-file-excel',     color: '#10B981', label: 'XLSX' },
  'application/msword':                                               { icon: 'fa-file-word',      color: '#3B82F6', label: 'DOC'  },
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': { icon: 'fa-file-word', color: '#3B82F6', label: 'DOCX' },
  'image/png':  { icon: 'fa-file-image', color: '#8B5CF6', label: 'PNG'  },
  'image/jpeg': { icon: 'fa-file-image', color: '#8B5CF6', label: 'JPG'  },
  'image/gif':  { icon: 'fa-file-image', color: '#8B5CF6', label: 'GIF'  },
  'image/webp': { icon: 'fa-file-image', color: '#8B5CF6', label: 'WEBP' },
  'text/plain': { icon: 'fa-file-alt',   color: '#94A3B8', label: 'TXT'  },
};

function getFileTypeInfo(mimeType) {
  return FILE_TYPES[mimeType] || { icon: 'fa-file', color: '#6366F1', label: mimeType.split('/')[1]?.toUpperCase() || 'FILE' };
}

document.addEventListener('DOMContentLoaded', () => {
  populateSubjectFilter();
  renderNotes();
  loadQuickNote();
  setupFileDrop();
});

function setupFileDrop() {
  const dropZone = document.getElementById('n-file-dropzone');
  if (!dropZone) return;
  dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('drag-over'); });
  dropZone.addEventListener('dragleave', () => dropZone.classList.remove('drag-over'));
  dropZone.addEventListener('drop', e => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    handleFileSelection(e.dataTransfer.files);
  });
  document.getElementById('n-file-input')?.addEventListener('change', e => handleFileSelection(e.target.files));
}

function handleFileSelection(files) {
  if (!files || files.length === 0) return;
  const preview = document.getElementById('n-file-preview');
  if (!preview) return;

  Array.from(files).forEach(file => {
    const maxMB = 5;
    if (file.size > maxMB * 1024 * 1024) {
      App.toast(`${file.name} exceeds ${maxMB}MB limit`, 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = e => {
      const fileData = { name: file.name, type: file.type, size: file.size, data: e.target.result, addedAt: new Date().toISOString() };
      // Store in temp pending list
      if (!window._pendingFiles) window._pendingFiles = [];
      window._pendingFiles.push(fileData);
      renderFilePreviews();
    };
    reader.readAsDataURL(file);
  });
}

function renderFilePreviews() {
  const preview = document.getElementById('n-file-preview');
  if (!preview) return;
  const files = window._pendingFiles || [];
  // Also show existing files if editing
  const editId = document.getElementById('n-edit-id')?.value;
  const existingFiles = editId
    ? (SD.getArray(SD.KEYS.NOTES).find(n => n.id === editId)?.files || [])
    : [];

  const allFiles = [...existingFiles, ...files];
  if (allFiles.length === 0) { preview.innerHTML = ''; return; }

  preview.innerHTML = allFiles.map((f, i) => {
    const info = getFileTypeInfo(f.type);
    const isExisting = i < existingFiles.length;
    const sizeKB = Math.round(f.size / 1024);
    return `<div class="file-chip" data-idx="${i}" data-existing="${isExisting}">
      <i class="fas ${info.icon}" style="color:${info.color};font-size:1.1rem;"></i>
      <div style="flex:1;min-width:0;">
        <div style="font-size:0.78rem;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${f.name}</div>
        <div style="font-size:0.68rem;color:var(--text-muted);">${info.label} Â· ${sizeKB}KB</div>
      </div>
      <button type="button" onclick="removeFile(${i},${isExisting})" style="background:none;border:none;color:var(--color-danger);cursor:pointer;padding:2px 4px;font-size:0.8rem;flex-shrink:0;"><i class="fas fa-times"></i></button>
    </div>`;
  }).join('');
}

function removeFile(idx, isExisting) {
  if (!isExisting) {
    if (window._pendingFiles) window._pendingFiles.splice(idx - (document.querySelectorAll('.file-chip[data-existing="true"]').length || 0), 1);
  } else {
    const editId = document.getElementById('n-edit-id')?.value;
    if (editId) {
      const notes = SD.getArray(SD.KEYS.NOTES);
      const noteIdx = notes.findIndex(n => n.id === editId);
      if (noteIdx !== -1) {
        notes[noteIdx].files = (notes[noteIdx].files || []).filter((_, i) => i !== idx);
        SD.set(SD.KEYS.NOTES, notes);
      }
    }
  }
  renderFilePreviews();
}

function populateSubjectFilter() {
  const sel = document.getElementById('notes-filter-subject');
  if (!sel) return;
  const subjects = [...new Set(SD.getArray(SD.KEYS.NOTES).map(n => n.subject).filter(Boolean))];
  subjects.forEach(s => { const o = document.createElement('option'); o.value = s; o.textContent = s; sel.appendChild(o); });
}

function renderNotes() {
  let notes = SD.getArray(SD.KEYS.NOTES);
  const search        = document.getElementById('notes-search')?.value.toLowerCase() || '';
  const subjectFilter = document.getElementById('notes-filter-subject')?.value || '';
  const typeFilter    = document.getElementById('notes-filter-type')?.value || '';
  const favOnly       = document.getElementById('notes-favorites-only')?.checked || false;

  if (search) notes = notes.filter(n =>
    n.title?.toLowerCase().includes(search) ||
    n.content?.toLowerCase().includes(search) ||
    (n.tags||[]).some(t => t.toLowerCase().includes(search)) ||
    n.subject?.toLowerCase().includes(search) ||
    (n.files||[]).some(f => f.name.toLowerCase().includes(search))
  );
  if (subjectFilter) notes = notes.filter(n => n.subject === subjectFilter);
  if (typeFilter) notes = notes.filter(n => typeFilter === 'file' ? (n.files||[]).length > 0 : n.type === typeFilter);
  if (favOnly) notes = notes.filter(n => n.favorite);

  notes.sort((a, b) => (b.favorite ? 1 : 0) - (a.favorite ? 1 : 0) || new Date(b.createdAt) - new Date(a.createdAt));

  const container = document.getElementById('notes-grid');
  if (!container) return;

  if (notes.length === 0) {
    container.innerHTML = `<div class="empty-state" style="grid-column:1/-1;"><i class="fas fa-sticky-note"></i><h5>No notes found</h5><p>Create your first note to get started</p><button class="btn btn-primary" onclick="openModal('note-editor-modal')" style="margin-top:16px;"><i class="fas fa-plus"></i> New Note</button></div>`;
    return;
  }
  container.innerHTML = notes.map(n => buildNoteCard(n)).join('');
}

function buildNoteCard(n) {
  const preview = n.type === 'code'
    ? (n.code || '').slice(0, 120)
    : (n.content || '').replace(/<[^>]+>/g,'').slice(0, 150);
  const bgStyle  = n.color ? `background:${n.color};` : '';
  const tags     = (n.tags || []).filter(t => t.trim());
  const files    = n.files || [];

  return `
  <div class="note-card card-hover-glow" style="${bgStyle}" data-aos="fade-up">
    <div class="note-card-header">
      <div class="note-card-title">${n.type === 'code' ? 'ðŸ’» ' : files.length > 0 ? 'ðŸ“Ž ' : 'ðŸ“ '}${n.title}</div>
      <div style="display:flex;gap:6px;align-items:center;margin-left:8px;">
        <button onclick="toggleFavorite('${n.id}')" style="background:none;border:none;cursor:pointer;font-size:1rem;padding:0;" title="${n.favorite?'Unfavorite':'Favorite'}">${n.favorite ? 'â­' : 'â˜†'}</button>
        <button class="btn-icon" onclick="editNote('${n.id}')" style="width:28px;height:28px;"><i class="fas fa-edit" style="font-size:11px;"></i></button>
        <button class="btn-icon" onclick="deleteNote('${n.id}')" style="width:28px;height:28px;color:var(--color-danger);"><i class="fas fa-trash" style="font-size:11px;"></i></button>
      </div>
    </div>
    <div class="note-card-body" ${n.type === 'code' ? 'style="font-family:monospace;font-size:0.8rem;background:rgba(0,0,0,0.2);padding:8px;border-radius:6px;"' : ''}>
      ${preview || '<em style="color:var(--text-muted)">Empty note</em>'}${preview.length >= 120 ? '...' : ''}
    </div>
    ${files.length > 0 ? `
    <div style="margin-top:8px;display:flex;flex-wrap:wrap;gap:6px;">
      ${files.map(f => {
        const info = getFileTypeInfo(f.type);
        return `<button onclick="downloadFile('${n.id}','${f.name}')" class="file-badge" title="Download ${f.name}" style="border-color:${info.color}22;">
          <i class="fas ${info.icon}" style="color:${info.color};"></i> ${f.name.length > 16 ? f.name.slice(0,14)+'â€¦' : f.name}
        </button>`;
      }).join('')}
    </div>` : ''}
    <div class="note-card-footer">
      ${n.subject ? `<span class="badge badge-primary">${n.subject}</span>` : ''}
      ${n.type === 'code' && n.lang ? `<span class="badge badge-accent">${n.lang}</span>` : ''}
      ${tags.map(t => `<span class="badge badge-secondary">#${t}</span>`).join('')}
      <span style="font-size:10px;color:var(--text-muted);margin-left:auto;">${new Date(n.createdAt).toLocaleDateString()}</span>
    </div>
  </div>`;
}

function downloadFile(noteId, fileName) {
  const note = SD.getArray(SD.KEYS.NOTES).find(n => n.id === noteId);
  if (!note) return;
  const file = (note.files || []).find(f => f.name === fileName);
  if (!file) return;
  const a = document.createElement('a');
  a.href = file.data;
  a.download = file.name;
  a.click();
}

function toggleFavorite(id) {
  SD.updateIn(SD.KEYS.NOTES, id, n => ({ ...n, favorite: !n.favorite }));
  renderNotes();
}

function editNote(id) {
  const n = SD.getArray(SD.KEYS.NOTES).find(x => x.id === id);
  if (!n) return;
  window._pendingFiles = [];
  document.getElementById('n-title').value     = n.title || '';
  document.getElementById('n-subject').value   = n.subject || '';
  document.getElementById('n-tags').value      = (n.tags || []).join(', ');
  document.getElementById('n-type').value      = n.type || 'note';
  document.getElementById('n-color').value     = n.color || '';
  document.getElementById('n-favorite').checked= n.favorite || false;
  document.getElementById('n-edit-id').value   = id;
  document.getElementById('note-modal-title').textContent = 'Edit Note';
  if (n.type === 'code') {
    document.getElementById('n-code').value = n.code || '';
    document.getElementById('n-lang').value = n.lang || '';
  } else {
    document.getElementById('n-content').innerHTML = n.content || '';
  }
  toggleNoteType();
  renderFilePreviews();
  openModal('note-editor-modal');
}

function toggleNoteType() {
  const type = document.getElementById('n-type')?.value;
  const noteWrap = document.getElementById('n-content-wrap');
  const codeWrap = document.getElementById('n-code-wrap');
  if (noteWrap && codeWrap) {
    noteWrap.style.display = type === 'code' ? 'none' : 'block';
    codeWrap.style.display = type === 'code' ? 'block' : 'none';
  }
}

function saveNote() {
  const title = document.getElementById('n-title').value.trim();
  if (!title) { App.toast('Note title required', 'error'); return; }

  const type   = document.getElementById('n-type').value;
  const tags   = document.getElementById('n-tags').value.split(',').map(t => t.trim()).filter(Boolean);
  const editId = document.getElementById('n-edit-id').value;

  // Combine existing files with pending new files
  const existing = editId ? (SD.getArray(SD.KEYS.NOTES).find(n => n.id === editId)?.files || []) : [];
  const newFiles  = window._pendingFiles || [];
  const allFiles  = [...existing, ...newFiles];

  const note = {
    id: editId || SD.genId(),
    title, type,
    subject:   document.getElementById('n-subject').value.trim(),
    tags,
    color:     document.getElementById('n-color').value,
    favorite:  document.getElementById('n-favorite').checked,
    content:   type === 'note' ? document.getElementById('n-content').innerHTML : '',
    code:      type === 'code' ? document.getElementById('n-code').value : '',
    lang:      type === 'code' ? document.getElementById('n-lang').value : '',
    files:     allFiles,
    createdAt: editId ? (SD.getArray(SD.KEYS.NOTES).find(n => n.id === editId)?.createdAt || new Date().toISOString()) : new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  if (editId) { SD.updateIn(SD.KEYS.NOTES, editId, note); App.toast('Note updated!', 'success'); }
  else        { SD.pushTo(SD.KEYS.NOTES, note);            App.toast('Note saved!', 'success'); }

  // Reset
  window._pendingFiles = [];
  document.getElementById('n-title').value     = '';
  document.getElementById('n-content').innerHTML = '';
  document.getElementById('n-code').value      = '';
  document.getElementById('n-tags').value      = '';
  document.getElementById('n-subject').value   = '';
  document.getElementById('n-edit-id').value   = '';
  document.getElementById('n-file-preview').innerHTML = '';
  if (document.getElementById('n-file-input')) document.getElementById('n-file-input').value = '';
  document.getElementById('note-modal-title').textContent = 'New Note';
  document.getElementById('n-favorite').checked = false;
  closeModal('note-editor-modal');
  renderNotes();
}

function deleteNote(id) {
  App.confirm('This will permanently delete this note.', 'Delete Note?', () => {
    SD.removeFrom(SD.KEYS.NOTES, id);
    renderNotes();
    App.toast('Note deleted', 'warning');
  });
}

/* ---- Quick Note ---- */
function toggleQuickNote() {
  const panel = document.getElementById('quick-note-panel');
  if (panel) panel.classList.toggle('open');
}

function loadQuickNote() {
  const saved = localStorage.getItem('sd_quick_note');
  const el = document.getElementById('quick-note-text');
  if (el && saved) el.value = saved;
}

document.getElementById('quick-note-text')?.addEventListener('input', e => {
  localStorage.setItem('sd_quick_note', e.target.value);
});

function saveQuickNote() {
  const text = document.getElementById('quick-note-text')?.value.trim();
  if (!text) return;
  SD.pushTo(SD.KEYS.NOTES, {
    id: SD.genId(), title: 'Quick Note - ' + new Date().toLocaleDateString(),
    type: 'note', content: text.replace(/\n/g,'<br>'),
    tags: ['quick'], subject: '', favorite: false, color: '', files: [],
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
  });
  localStorage.removeItem('sd_quick_note');
  document.getElementById('quick-note-text').value = '';
  toggleQuickNote();
  renderNotes();
  App.toast('Quick note saved!', 'success');
}

function clearQuickNote() {
  document.getElementById('quick-note-text').value = '';
  localStorage.removeItem('sd_quick_note');
}