/* ============================================
   HABITS.JS - Habit Tracker
   ============================================ */

function getLast7Days() {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    days.push(d.toISOString().split('T')[0]);
  }
  return days;
}

function getDayLabel(dateStr) {
  const days = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  const d = new Date(dateStr);
  return d.getDate() === new Date().getDate() ? 'Today' : days[d.getDay()];
}

function addHabit() {
  const text = document.getElementById('habit-input')?.value.trim();
  if (!text) { App.toast('Enter a habit name', 'error'); return; }
  const emoji = document.getElementById('habit-emoji')?.value.trim() || '✅';
  SD.pushTo(SD.KEYS.HABITS, { id: SD.genId(), name: text, emoji, checks: {}, streak: 0 });
  document.getElementById('habit-input').value = '';
  renderHabits();
  App.toast('Habit added!', 'success');
}

function toggleHabitCheck(id, date) {
  const habits = SD.getArray(SD.KEYS.HABITS);
  const habit = habits.find(h => h.id === id);
  if (!habit) return;
  if (!habit.checks) habit.checks = {};
  habit.checks[date] = !habit.checks[date];
  habit.streak = calcStreak(habit.checks);
  SD.set(SD.KEYS.HABITS, habits);
  renderHabits();
  if (typeof updateProductivityScore === 'function') updateProductivityScore();
}

function calcStreak(checks) {
  let streak = 0;
  const today = new Date();
  for (let i = 0; i < 365; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split('T')[0];
    if (checks[key]) streak++;
    else break;
  }
  return streak;
}

function deleteHabit(id) {
  App.confirm('This will delete this habit and all its history.', 'Delete Habit?', () => {
    SD.removeFrom(SD.KEYS.HABITS, id);
    renderHabits();
    App.toast('Habit deleted', 'warning');
  });
}

function renderHabits() {
  const container = document.getElementById('habits-list');
  if (!container) return;
  const habits = SD.getArray(SD.KEYS.HABITS);
  const last7 = getLast7Days();
  const today = SD.today();

  if (habits.length === 0) {
    container.innerHTML = `<div class="empty-state" style="padding:24px 0;"><i class="fas fa-fire"></i><p>Add habits to track your daily consistency</p></div>`;
    return;
  }

  // Header row with day labels
  let html = `
  <div style="display:flex;align-items:center;gap:16px;padding:0 16px;margin-bottom:8px;">
    <div style="flex:1;"></div>
    <div style="display:flex;gap:8px;">
      ${last7.map(d => `<div style="width:32px;text-align:center;font-size:10px;color:var(--text-muted);font-weight:600;">${getDayLabel(d)}</div>`).join('')}
    </div>
    <div style="min-width:70px;text-align:center;font-size:10px;color:var(--text-muted);font-weight:600;">STREAK</div>
    <div style="width:36px;"></div>
  </div>`;

  html += habits.map(h => {
    const totalDone = Object.values(h.checks || {}).filter(Boolean).length;
    const todayDone = (h.checks || {})[today];
    return `
    <div class="habit-row">
      <div class="habit-name">
        <span style="font-size:1.2rem;">${h.emoji}</span> ${h.name}
        <div style="font-size:0.75rem;color:var(--text-muted);">Total: ${totalDone} days</div>
      </div>
      <div class="habit-days">
        ${last7.map(d => {
          const checked = (h.checks || {})[d];
          const isToday = d === today;
          return `<div class="habit-day ${checked ? 'checked' : ''} ${isToday && !checked ? 'today' : ''}" onclick="toggleHabitCheck('${h.id}','${d}')" title="${d}">
            ${checked ? '✓' : isToday ? '•' : ''}
          </div>`;
        }).join('')}
      </div>
      <div class="habit-streak">🔥 ${h.streak || 0}d</div>
      <button class="btn-icon" onclick="deleteHabit('${h.id}')" style="color:var(--color-danger);"><i class="fas fa-trash"></i></button>
    </div>`;
  }).join('');

  container.innerHTML = html;
}

document.addEventListener('DOMContentLoaded', renderHabits);
