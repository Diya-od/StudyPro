/* ============================================
   TIMETABLE.JS - Smart Timetable Logic
   ============================================ */

const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

/* ── College schedule ──────────────────────────────────────────── */
const TIME_SLOTS = [
  { slot: '9:30-10:25',   label: '9:30 – 10:25',  period: 'Period 1', session: 'morning'   },
  { slot: '10:25-11:20',  label: '10:25 – 11:20', period: 'Period 2', session: 'morning'   },
  { slot: '11:20-12:20',  label: '11:20 – 12:20', period: 'Recess',   session: 'recess'    },
  { slot: '12:20-1:15',   label: '12:20 – 1:15',  period: 'Period 3', session: 'afternoon' },
  { slot: '1:15-2:10',    label: '1:15 – 2:10',   period: 'Period 4', session: 'afternoon' },
  { slot: '2:30-3:25',    label: '2:30 – 3:25',   period: 'Period 5', session: 'afternoon' },
  { slot: '3:25-4:20',    label: '3:25 – 4:20',   period: 'Period 6', session: 'afternoon' },
];
const TIME_SLOT_KEYS = TIME_SLOTS.map(t => t.slot);
const TODAY = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'][new Date().getDay()];
const TODAY_DATE = new Date().toISOString().split('T')[0];
const ATT_KEY = 'sd_tt_attendance'; // daily quick attendance

/* ── Multi-delete mode state ── */
let ttDeleteMode = false;
let ttSelectedKeys = new Set();

function getTimetable() { return SD.get(SD.KEYS.TIMETABLE) || {}; }

/* ---- Toggle multi-select delete mode ---- */
function toggleDeleteMode() {
  ttDeleteMode = !ttDeleteMode;
  ttSelectedKeys.clear();
  const bar = document.getElementById('tt-delete-bar');
  const btn = document.getElementById('tt-delete-mode-btn');
  if (bar) bar.style.display = ttDeleteMode ? 'flex' : 'none';
  if (btn) {
    btn.classList.toggle('active', ttDeleteMode);
    btn.innerHTML = ttDeleteMode
      ? '<i class="fas fa-times"></i> Cancel Selection'
      : '<i class="fas fa-trash-alt"></i> Select & Delete';
  }
  renderTimetable();
  updateDeleteSelectionCount();
}

/* ---- Toggle selection of a single lecture ---- */
function toggleLectureSelect(key) {
  if (ttSelectedKeys.has(key)) ttSelectedKeys.delete(key);
  else ttSelectedKeys.add(key);
  renderTimetable();
  updateDeleteSelectionCount();
}

/* ---- Update the "N selected" label ---- */
function updateDeleteSelectionCount() {
  const el = document.getElementById('tt-delete-count');
  if (el) el.textContent = ttSelectedKeys.size + ' selected';
  const delBtn = document.getElementById('tt-delete-selected-btn');
  if (delBtn) delBtn.disabled = ttSelectedKeys.size === 0;
}

/* ---- Delete all selected lectures ---- */
function deleteSelectedLectures() {
  if (ttSelectedKeys.size === 0) return;
  const count = ttSelectedKeys.size;

  const doDelete = () => {
    const tt = getTimetable();
    ttSelectedKeys.forEach(key => { delete tt[key]; });
    SD.set(SD.KEYS.TIMETABLE, tt);
    ttSelectedKeys.clear();
    ttDeleteMode = false;
    const bar = document.getElementById('tt-delete-bar');
    const btn = document.getElementById('tt-delete-mode-btn');
    if (bar) bar.style.display = 'none';
    if (btn) {
      btn.classList.remove('active');
      btn.innerHTML = '<i class="fas fa-trash-alt"></i> Select & Delete';
    }
    renderTimetable();
    renderAttendancePanel();
    if (window.App && App.toast) App.toast(`${count} lecture(s) deleted`, 'warning');
  };

  if (window.App && App.confirm) {
    App.confirm(`This will remove ${count} selected lecture(s) from your timetable.`, `Delete ${count} Lecture(s)?`, doDelete);
  } else {
    doDelete();
  }
}

/* ---- Get present/absent counts for a subject from the Attendance store ---- */
function getSubjectCounts(subjectName) {
  const records = SD.getArray(SD.KEYS.ATTENDANCE);
  const rec = records.find(r => (r.name || r.subject) === subjectName);
  if (!rec) return { attended: 0, total: 0, absent: 0 };
  const attended = rec.attended || 0;
  const total    = rec.total || 0;
  return { attended, total, absent: Math.max(0, total - attended) };
}

/* ---- Mark attendance directly from a timetable cell ---- */
/* Increments the subject's attendance record in the Attendance section */
function markClassAttendance(subjectName, code, status) {
  const records = SD.getArray(SD.KEYS.ATTENDANCE);
  let idx = records.findIndex(r => (r.name || r.subject) === subjectName);

  if (idx === -1) {
    // Create a new attendance record for this subject
    records.push({
      id:       SD.genId(),
      name:     subjectName,
      subject:  subjectName,
      code:     code || '',
      attended: status === 'present' ? 1 : 0,
      total:    1,
      target:   75
    });
  } else {
    const rec = records[idx];
    rec.total = (rec.total || 0) + 1;
    if (status === 'present') rec.attended = (rec.attended || 0) + 1;
    if (!rec.code && code) rec.code = code;
    records[idx] = rec;
  }

  SD.set(SD.KEYS.ATTENDANCE, records);
  renderTimetable();
  if (window.App && App.toast) {
    App.toast(
      status === 'present' ? `Marked Present for ${subjectName} ✅` : `Marked Absent for ${subjectName} ❌`,
      status === 'present' ? 'success' : 'warning'
    );
  }
}

/* ---- Get today's classes sorted by time ---- */
function getTodayClasses() {
  const tt = getTimetable();
  return Object.entries(tt)
    .filter(([key]) => key.startsWith(TODAY + '_'))
    .map(([key, entry]) => ({ key, slot: key.replace(TODAY + '_', ''), ...entry }))
    .sort((a, b) => a.slot.localeCompare(b.slot));
}

/* ---- Daily attendance storage ---- */
function getDailyAtt() {
  try { return JSON.parse(localStorage.getItem(ATT_KEY) || '{}'); } catch { return {}; }
}
function setDailyAtt(data) {
  localStorage.setItem(ATT_KEY, JSON.stringify(data));
}
function getTodayStatus(key) {
  const all = getDailyAtt();
  return all[TODAY_DATE]?.[key] ?? null; // null = not marked
}
function markAttendance(key, status) {
  const all = getDailyAtt();
  if (!all[TODAY_DATE]) all[TODAY_DATE] = {};
  all[TODAY_DATE][key] = status;
  setDailyAtt(all);
  // Also sync to SD attendance records for the subject
  syncToAttendanceRecord(key, status);
  renderAttendancePanel();
}
function syncToAttendanceRecord(key, status) {
  const tt    = getTimetable();
  const entry = tt[key];
  if (!entry) return;

  const subjectName = entry.subject;
  const records     = SD.getArray(SD.KEYS.ATTENDANCE);
  // Match on name (attendance.js uses r.name) — fall back to r.subject for old records
  let idx = records.findIndex(r => (r.name || r.subject) === subjectName);

  if (idx === -1) {
    // Create new attendance record with both name and subject fields
    records.push({
      id:       SD.genId(),
      name:     subjectName,
      subject:  subjectName,
      code:     entry.code || '',
      attended: status === 'present' ? 1 : 0,
      total:    1,
      target:   75
    });
    SD.set(SD.KEYS.ATTENDANCE, records);
    return;
  }

  // Prevent double-counting per slot per day
  const histKey  = `${TODAY_DATE}_${key}_counted`;
  const oldMark  = localStorage.getItem(histKey);
  const rec      = records[idx];

  // Also store code if it wasn't saved before
  if (!rec.code && entry.code) rec.code = entry.code;

  if (!oldMark) {
    // First mark today for this slot
    rec.total    = (rec.total    || 0) + 1;
    if (status === 'present') rec.attended = (rec.attended || 0) + 1;
    localStorage.setItem(histKey, status);
  } else if (oldMark !== status) {
    // Re-marking — flip the attended count
    if (status === 'present') {
      rec.attended = Math.min((rec.attended || 0) + 1, rec.total);
    } else {
      rec.attended = Math.max((rec.attended || 1) - 1, 0);
    }
    localStorage.setItem(histKey, status);
  }

  records[idx] = rec;
  SD.set(SD.KEYS.ATTENDANCE, records);
}

document.addEventListener('DOMContentLoaded', () => {
  renderTimetable();
  renderAttendancePanel();
});

/* ---- Live sync: refresh chip counts when attendance changes elsewhere ---- */
window.addEventListener('storage', function (e) {
  if (e.key === SD.KEYS.ATTENDANCE) {
    renderTimetable();
    renderAttendancePanel();
  }
});
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState === 'visible') {
    renderTimetable();
    renderAttendancePanel();
  }
});

function renderTimetable() {
  const grid = document.getElementById('tt-grid');
  if (!grid) return;
  const tt = getTimetable();

  /* Helper: parse "HH:MM" start into total minutes */
  const parseMin = s => {
    const start = (s || '').split('-')[0].trim();
    const [h, m] = start.split(':').map(Number);
    return (isNaN(h) ? 0 : h) * 60 + (isNaN(m) ? 0 : m);
  };

  /* Build ordered slot list: built-ins first, then custom */
  const builtInKeys    = new Set(TIME_SLOT_KEYS);
  const customSlotsMap = {};
  Object.keys(tt).forEach(key => {
    const sep  = key.indexOf('_');
    if (sep === -1) return;
    const slot = key.slice(sep + 1);
    // Skip merged-slot keys (handled separately)
    if (slot.startsWith('MERGE_')) return;
    if (!builtInKeys.has(slot)) customSlotsMap[slot] = true;
  });

  const customObjs = Object.keys(customSlotsMap)
    .sort((a, b) => parseMin(a) - parseMin(b))
    .map(slot => ({ slot, label: slot, period: '', session: parseMin(slot) < 12*60 ? 'morning' : 'afternoon', custom: true }));

  const allSlots = [...TIME_SLOTS.map(t => ({ ...t, custom: false }))];
  customObjs.forEach(cObj => {
    const mins = parseMin(cObj.slot);
    const idx  = allSlots.findIndex(t => parseMin(t.slot) > mins);
    if (idx === -1) allSlots.push(cObj);
    else allSlots.splice(idx, 0, cObj);
  });

  /* Build a Set of slots that are "absorbed" by a merged entry for each day
     e.g. if Monday has a MERGE entry covering slots A+B, both A and B show the merge chip */
  const mergeMap = {}; // "day_slot" -> mergeEntry
  Object.entries(tt).forEach(([key, entry]) => {
    const sep  = key.indexOf('_');
    if (sep === -1) return;
    const day  = key.slice(0, sep);
    const slot = key.slice(sep + 1);
    if (!slot.startsWith('MERGE_')) return;
    // slot = "MERGE_9:30-10:25+10:25-11:20"
    const merged = slot.slice(6).split('+'); // ["9:30-10:25","10:25-11:20"]
    merged.forEach((s, i) => {
      mergeMap[`${day}_${s}`] = { ...entry, mergeSlots: merged, mergeIndex: i, mergeKey: key };
    });
  });

  /* CSS grid needs explicit row numbers for spanning — compute row index */
  // Row 1 = header, row 2 = morning banner, then slot rows...
  // We'll use CSS grid-row on individual cells via inline style
  // Count actual rendered rows: header(1) + morning_banner(1) + slots + afternoon_banner(1)

  let html = '';

  /* ── Header row ── */
  html += '<div class="tt-head tt-time-head">Time</div>';
  DAYS.forEach(d => {
    const isToday = d === TODAY;
    html += `<div class="tt-head ${isToday ? 'today-col' : ''}">${d.slice(0,3)}${isToday ? ' 📍' : ''}</div>`;
  });

  /* ── Morning session banner ── */
  html += `<div class="tt-session-banner" style="grid-column:1 / -1;"><span>🌅 Morning Session</span></div>`;

  let shownAfternoon = false;

  allSlots.forEach(({ slot, label, period, session }) => {
    if (session === 'afternoon' && !shownAfternoon) {
      shownAfternoon = true;
      html += `<div class="tt-session-banner tt-session-afternoon" style="grid-column:1 / -1;"><span>🌤 Afternoon Session</span></div>`;
    }

    const isRecess = session === 'recess';

    html += `<div class="tt-time${isRecess ? ' tt-recess-time' : ''}">
      <div>${label}</div>
      ${period ? `<div class="tt-period-label">${period}</div>` : ''}
    </div>`;

    DAYS.forEach(day => {
      const isToday   = day === TODAY;
      const key       = `${day}_${slot}`;
      const entry     = tt[key];
      const mergeInfo = mergeMap[key]; // this slot is part of a merged entry

      if (isRecess) {
        html += `<div class="tt-cell tt-recess-cell ${isToday ? 'today-col' : ''}"><div class="recess-label">☕ Recess</div></div>`;
        return;
      }

      /* If this slot is the SECOND (or later) part of a merge — show empty placeholder */
      if (mergeInfo && mergeInfo.mergeIndex > 0) {
        html += `<div class="tt-cell tt-merged-hidden ${isToday ? 'today-col' : ''}" style="min-height:0;padding:0;border:none;"></div>`;
        return;
      }

      /* If this slot is the FIRST part of a merge — show the combined chip spanning 2 rows */
      if (mergeInfo && mergeInfo.mergeIndex === 0) {
        const bgColor = mergeInfo.color + '22';
        const spanCount = mergeInfo.mergeSlots.length;
        const mKey = mergeInfo.mergeKey;
        const isSelected = ttSelectedKeys.has(mKey);
        const clickAttr = ttDeleteMode
          ? `onclick="event.stopPropagation();toggleLectureSelect('${mKey}')"`
          : `onclick="event.stopPropagation();editTTClass(this.dataset.key)"`;
        html += `<div class="tt-cell tt-merged-cell ${isToday ? 'today-col' : ''}" style="grid-row:span ${spanCount};min-height:${120*spanCount}px;">
          <div class="subject-chip tt-lab-chip ${ttDeleteMode ? 'tt-selectable' : ''} ${isSelected ? 'tt-selected' : ''}" style="background:${bgColor};border-color:${mergeInfo.color};height:100%;" data-key="${mKey}" ${clickAttr}>
            ${ttDeleteMode ? `<span class="tt-select-check"><i class="fas ${isSelected ? 'fa-check-square' : 'fa-square'}"></i></span>` : ''}
            <div class="chip-lab-badge">🔬 Lab</div>
            <div class="chip-name">${mergeInfo.subject}</div>
            ${mergeInfo.code ? `<div class="chip-room">${mergeInfo.code}</div>` : ''}
            ${mergeInfo.room ? `<div class="chip-room"><i class="fas fa-door-open"></i> ${mergeInfo.room}</div>` : ''}
            <div class="chip-room" style="margin-top:4px;font-size:0.62rem;opacity:0.8;">
              ${mergeInfo.mergeSlots.join(' → ')}
            </div>
          </div>
        </div>`;
        return;
      }

      /* Normal single slot */
      html += `<div class="tt-cell ${isToday ? 'today-col' : ''}" data-day="${day}" data-slot="${slot}" data-key="${key}" onclick="handleCellClickFromEl(this)">`;
      if (entry) {
        const bgColor = entry.color + '22';
        const counts  = getSubjectCounts(entry.subject);
        const isSelected = ttSelectedKeys.has(key);
        if (ttDeleteMode) {
          html += `<div class="subject-chip tt-selectable ${isSelected ? 'tt-selected' : ''}" style="background:${bgColor};border-color:${entry.color};" data-key="${key}" onclick="event.stopPropagation();toggleLectureSelect('${key}')">
            <span class="tt-select-check"><i class="fas ${isSelected ? 'fa-check-square' : 'fa-square'}"></i></span>
            <div class="chip-name">${entry.subject}</div>
            ${entry.code ? `<div class="chip-room">${entry.code}</div>` : ''}
            ${entry.room ? `<div class="chip-room"><i class="fas fa-door-open"></i> ${entry.room}</div>` : ''}
          </div>`;
        } else {
          html += `<div class="subject-chip" style="background:${bgColor};border-color:${entry.color};" data-key="${key}">
            <div class="chip-top" onclick="event.stopPropagation();editTTClass('${key}')">
              <div class="chip-name">${entry.subject}</div>
              ${entry.code ? `<div class="chip-room">${entry.code}</div>` : ''}
              ${entry.room ? `<div class="chip-room"><i class="fas fa-door-open"></i> ${entry.room}</div>` : ''}
            </div>
            <div class="chip-att-count">
              <span class="chip-att-p" title="Present"><i class="fas fa-check"></i> ${counts.attended}</span>
              <span class="chip-att-a" title="Absent"><i class="fas fa-times"></i> ${counts.absent}</span>
            </div>
            <div class="chip-att-btns">
              <button class="chip-att-btn chip-att-btn-p" title="Mark Present"
                      onclick="event.stopPropagation();markClassAttendance('${entry.subject.replace(/'/g, "\\'")}','${entry.code || ''}','present')">
                <i class="fas fa-check"></i> P
              </button>
              <button class="chip-att-btn chip-att-btn-a" title="Mark Absent"
                      onclick="event.stopPropagation();markClassAttendance('${entry.subject.replace(/'/g, "\\'")}','${entry.code || ''}','absent')">
                <i class="fas fa-times"></i> A
              </button>
            </div>
          </div>`;
        }
      } else {
        html += `<div class="add-icon"><i class="fas fa-plus-circle"></i></div>`;
      }
      html += '</div>';
    });
  });

  grid.innerHTML = html;
  updateLegend();
}

/* ---- TODAY'S ATTENDANCE PANEL ---- */
function renderAttendancePanel() {
  const panel = document.getElementById('today-att-panel');
  const container = document.getElementById('today-att-list');
  if (!panel || !container) return;

  const classes = getTodayClasses();
  if (classes.length === 0) {
    panel.style.display = 'none';
    return;
  }

  panel.style.display = 'block';

  // Count marked
  const marked = classes.filter(c => getTodayStatus(c.key) !== null).length;
  const total   = classes.length;
  const pct     = total > 0 ? Math.round((marked / total) * 100) : 0;

  document.getElementById('att-progress-text').textContent = `${marked}/${total} marked`;
  const bar = document.getElementById('att-progress-bar');
  if (bar) bar.style.width = pct + '%';

  container.innerHTML = classes.map((cls, i) => {
    const status = getTodayStatus(cls.key);
    return `
    <div class="att-lecture-row" id="att-row-${i}" style="animation-delay:${i * 0.06}s">
      <div class="att-lecture-info">
        <div class="att-lecture-dot" style="background:${cls.color}"></div>
        <div>
          <div class="att-lecture-name">${cls.subject}${cls.code ? ` <span style="font-size:0.72rem;font-weight:500;color:var(--text-muted);">(${cls.code})</span>` : ''}</div>
          <div class="att-lecture-time"><i class="fas fa-clock"></i> ${cls.slot}${cls.room ? ' · ' + cls.room : ''}</div>
        </div>
      </div>
      <div class="att-lecture-actions">
        <button class="att-btn att-btn-present ${status === 'present' ? 'active' : ''}"
                onclick="markAttendance('${cls.key}','present')">
          <i class="fas fa-check"></i> Present
        </button>
        <button class="att-btn att-btn-absent ${status === 'absent' ? 'active' : ''}"
                onclick="markAttendance('${cls.key}','absent')">
          <i class="fas fa-times"></i> Absent
        </button>
        ${status !== null ? `<span class="att-status-badge ${status}">${status === 'present' ? '✅' : '❌'} ${status}</span>` : ''}
      </div>
    </div>`;
  }).join('');
}

function updateLegend() {
  const tt = getTimetable();
  const subjectColors = {};
  Object.values(tt).forEach(entry => {
    if (entry && !subjectColors[entry.subject]) subjectColors[entry.subject] = entry.color;
  });

  const legend = document.getElementById('color-legend');
  if (!legend) return;
  if (Object.keys(subjectColors).length === 0) {
    legend.innerHTML = '<span style="color:var(--text-muted);font-size:0.8rem;">No subjects added yet — click any cell to add!</span>';
    return;
  }
  legend.innerHTML = Object.entries(subjectColors).map(([sub, color]) =>
    `<span style="display:flex;align-items:center;gap:6px;font-size:0.8rem;padding:3px 10px;border-radius:20px;background:${color}22;border:1px solid ${color}44;">
      <span style="width:10px;height:10px;border-radius:50%;background:${color};display:inline-block;"></span>${sub}
    </span>`).join('');
}

function handleCellClickFromEl(el) {
  const day  = el.dataset.day;
  const slot = el.dataset.slot;
  handleCellClick(day, slot);
}

function handleCellClick(day, slot) {
  document.getElementById('tt-day').value         = day;
  document.getElementById('tt-time-slot').value   = slot;
  document.getElementById('tt-subject').value     = '';
  document.getElementById('tt-code').value        = '';
  document.getElementById('tt-room').value        = '';
  document.getElementById('tt-color').value       = '#6366F1';
  const manualWrap  = document.getElementById('manual-time-wrap');
  const manualInput = document.getElementById('tt-time-manual');
  if (manualWrap)  manualWrap.style.display  = 'none';
  if (manualInput) manualInput.value         = '';
  document.getElementById('tt-modal-title').textContent     = `Add Class — ${day} ${slot}`;
  document.getElementById('tt-modal-title').dataset.editKey = '';
  const delBtn = document.getElementById('tt-delete-btn');
  if (delBtn) delBtn.style.display = 'none';
  openModal('add-subject-tt-modal');
}

function editTTClass(key) {
  const tt    = getTimetable();
  const entry = tt[key];
  if (!entry) return;

  const sep  = key.indexOf('_');
  const day  = key.slice(0, sep);
  const slot = key.slice(sep + 1);

  document.getElementById('tt-day').value       = day;
  document.getElementById('tt-subject').value   = entry.subject;
  document.getElementById('tt-code').value      = entry.code || '';
  document.getElementById('tt-room').value      = entry.room || '';
  document.getElementById('tt-color').value     = entry.color || '#6366F1';

  /* If this is a merged slot key */
  const isMerge = slot.startsWith('MERGE_');
  if (isMerge) {
    const mergedSlots = slot.slice(6).split('+'); // ["9:30-10:25","10:25-11:20"]
    const firstSlot   = mergedSlots[0];
    const presetSel   = document.getElementById('tt-time-slot');
    const manualWrap  = document.getElementById('manual-time-wrap');
    const manualInput = document.getElementById('tt-time-manual');
    const presetOpts  = Array.from(presetSel.options).map(o => o.value);
    if (presetOpts.includes(firstSlot)) {
      presetSel.value = firstSlot;
      if (manualWrap)  manualWrap.style.display = 'none';
      if (manualInput) manualInput.value = '';
    } else {
      presetSel.value = 'custom';
      if (manualWrap)  manualWrap.style.display = 'block';
      if (manualInput) manualInput.value = firstSlot;
    }
    /* Pre-check combine and pre-select second slot */
    const combineEl = document.getElementById('tt-combine-slots');
    const combineWith = document.getElementById('tt-combine-with');
    if (combineEl) combineEl.checked = true;
    if (combineWith) {
      populateCombineOptions(day, firstSlot);
      combineWith.value = mergedSlots[1] || 'none';
    }
    toggleCombineOptions();
  } else {
    const presetSel   = document.getElementById('tt-time-slot');
    const manualWrap  = document.getElementById('manual-time-wrap');
    const manualInput = document.getElementById('tt-time-manual');
    const presetOpts  = Array.from(presetSel.options).map(o => o.value);
    if (presetOpts.includes(slot)) {
      presetSel.value = slot;
      if (manualWrap)  manualWrap.style.display = 'none';
      if (manualInput) manualInput.value = '';
    } else {
      presetSel.value = 'custom';
      if (manualWrap)  manualWrap.style.display = 'block';
      if (manualInput) manualInput.value = slot;
    }
    const combineEl = document.getElementById('tt-combine-slots');
    if (combineEl) combineEl.checked = false;
    toggleCombineOptions();
  }

  const title = document.getElementById('tt-modal-title');
  title.textContent     = `Edit — ${day} ${entry.time || slot}`;
  title.dataset.editKey = key;
  const delBtn = document.getElementById('tt-delete-btn');
  if (delBtn) delBtn.style.display = 'inline-flex';
  openModal('add-subject-tt-modal');
}

function saveTTClass() {
  const subject = document.getElementById('tt-subject').value.trim();
  if (!subject) { App.toast('Subject name required', 'error'); return; }

  const day   = document.getElementById('tt-day').value;
  const slot  = (typeof getTimeSlotValue === 'function')
    ? getTimeSlotValue()
    : document.getElementById('tt-time-slot').value;

  if (!slot || slot === 'custom') { App.toast('Please enter a valid time slot', 'error'); return; }

  /* Check if "Combine with next slot" is checked */
  const combineEl    = document.getElementById('tt-combine-slots');
  const combineWith  = document.getElementById('tt-combine-with')?.value;
  const shouldCombine = combineEl?.checked && combineWith && combineWith !== 'none';

  const code  = document.getElementById('tt-code')?.value.trim() || '';
  const room  = document.getElementById('tt-room').value.trim();
  const color = document.getElementById('tt-color').value;
  const tt    = getTimetable();

  if (shouldCombine) {
    /* Store as a MERGE key: {day}_MERGE_{slot1}+{slot2} */
    const mergeKey = `${day}_MERGE_${slot}+${combineWith}`;
    tt[mergeKey]   = { subject, code, room, color, time: `${slot} – ${combineWith}`, merged: true };
    /* Remove individual single-slot entries if they existed */
    delete tt[`${day}_${slot}`];
    delete tt[`${day}_${combineWith}`];
    SD.set(SD.KEYS.TIMETABLE, tt);
    App.toast(`Lab "${subject}" spans ${slot} → ${combineWith} ✅`, 'success');
  } else {
    const key = `${day}_${slot}`;
    tt[key]   = { subject, code, room, color, time: slot };
    SD.set(SD.KEYS.TIMETABLE, tt);

    /* Auto-create attendance record */
    const records = SD.getArray(SD.KEYS.ATTENDANCE);
    const exists  = records.find(r => (r.name || r.subject) === subject);
    if (!exists) {
      records.push({ id: SD.genId(), name: subject, subject, code, attended: 0, total: 0, target: 75 });
      SD.set(SD.KEYS.ATTENDANCE, records);
      App.toast(`Class saved! "${subject}" added to Attendance tracker.`, 'success');
    } else {
      App.toast('Class saved!', 'success');
    }
  }

  closeModal('add-subject-tt-modal');
  renderTimetable();
  renderAttendancePanel();
}

function deleteTTClass(key) {
  const tt = getTimetable();
  delete tt[key];
  SD.set(SD.KEYS.TIMETABLE, tt);
  closeModal('add-subject-tt-modal');
  renderTimetable();
  renderAttendancePanel();
  App.toast('Class removed', 'warning');
}

function clearTimetable() {
  App.confirm('This will clear your entire timetable.', 'Clear Timetable?', () => {
    SD.set(SD.KEYS.TIMETABLE, {});
    renderTimetable();
    renderAttendancePanel();
    App.toast('Timetable cleared', 'warning');
  });
}

function exportTimetable() {
  const tt = getTimetable();
  let text = 'WEEKLY TIMETABLE\n' + '='.repeat(50) + '\n\n';
  DAYS.forEach(day => {
    const dayEntries = Object.entries(tt).filter(([key]) => key.startsWith(day + '_'));
    if (dayEntries.length > 0) {
      text += `📅 ${day.toUpperCase()}\n`;
      dayEntries.sort(([a],[b]) => a.localeCompare(b)).forEach(([key, entry]) => {
        const slot = key.replace(day + '_', '');
        text += `  ${slot}: ${entry.subject}${entry.room ? ' (Room ' + entry.room + ')' : ''}\n`;
      });
      text += '\n';
    }
  });
  const blob = new Blob([text], { type: 'text/plain' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = 'timetable.txt';
  a.click(); URL.revokeObjectURL(url);
  App.toast('Timetable exported!', 'success');
}
