/* ============================================
   POMODORO.JS - Timer + Goals Logic
   ============================================ */

let pomoTimer = null;
let pomoSeconds = 25 * 60;
let pomoTotalSeconds = 25 * 60;
let pomoRunning = false;
let pomoMode = 'work'; // work | short | long
let pomoCycle = 1;

const POMO_SOUNDS = {
  ding: () => {
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.frequency.value = 880;
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.4, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1);
      osc.start(); osc.stop(ctx.currentTime + 1);
    } catch(e) {}
  }
};

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('today-date').textContent = new Date().toLocaleDateString('en-IN', { weekday:'long', day:'numeric', month:'long' });
  updatePomoDisplay();
  renderPomoHistory();
  renderDailyGoals();
  renderWeeklyGoals();
  updateProductivityScore();

  // ESC to exit focus mode
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') exitFocusMode();
  });
});

function setPomoMode(mode, minutes) {
  pomoMode = mode;
  pomoSeconds = minutes * 60;
  pomoTotalSeconds = minutes * 60;
  pomoRunning = false;
  clearInterval(pomoTimer);
  updatePomoDisplay();
  const labels = { work: 'Work Session 🍅', short: 'Short Break ☕', long: 'Long Break 🛌' };
  document.getElementById('pomo-mode-label').textContent = labels[mode];
}

function togglePomodoro() {
  if (pomoRunning) {
    clearInterval(pomoTimer);
    pomoRunning = false;
    document.getElementById('pomo-btn-icon').className = 'fas fa-play';
    document.getElementById('pomo-status').textContent = 'Paused';
    const focusIcon = document.getElementById('focus-btn-icon');
    if (focusIcon) focusIcon.className = 'fas fa-play';
  } else {
    pomoRunning = true;
    document.getElementById('pomo-btn-icon').className = 'fas fa-pause';
    document.getElementById('pomo-status').textContent = pomoMode === 'work' ? 'Focus! 💪' : 'Rest...';
    const focusIcon = document.getElementById('focus-btn-icon');
    if (focusIcon) focusIcon.className = 'fas fa-pause';
    pomoTimer = setInterval(tickPomodoro, 1000);
  }
}

function tickPomodoro() {
  if (pomoSeconds <= 0) {
    clearInterval(pomoTimer);
    pomoRunning = false;
    POMO_SOUNDS.ding();
    onPomoComplete();
    return;
  }
  pomoSeconds--;
  updatePomoDisplay();
}

function onPomoComplete() {
  if (pomoMode === 'work') {
    const sessions = SD.get(SD.KEYS.POMODORO) || { sessions: [], today: SD.today(), todayCount: 0 };
    if (sessions.today !== SD.today()) { sessions.today = SD.today(); sessions.todayCount = 0; }
    sessions.todayCount = (sessions.todayCount || 0) + 1;
    sessions.sessions = sessions.sessions || [];
    sessions.sessions.unshift({ time: new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}), date: SD.today(), cycle: pomoCycle });
    SD.set(SD.KEYS.POMODORO, sessions);

    if (pomoCycle >= 4) { pomoCycle = 1; setPomoMode('long', 15); App.toast('🎉 4 sessions done! Take a long break.', 'success'); }
    else { pomoCycle++; setPomoMode('short', 5); App.toast('✅ Work session done! Short break time.', 'success'); }

    renderPomoHistory();
    updateProductivityScore();
  } else {
    setPomoMode('work', 25);
    App.toast('Break over! Time to work 💪', 'info');
  }
  document.getElementById('pomo-cycle').textContent = pomoCycle;
}

function resetPomodoro() {
  clearInterval(pomoTimer);
  pomoRunning = false;
  const mins = { work: 25, short: 5, long: 15 }[pomoMode];
  pomoSeconds = mins * 60;
  pomoTotalSeconds = mins * 60;
  updatePomoDisplay();
  document.getElementById('pomo-btn-icon').className = 'fas fa-play';
  document.getElementById('pomo-status').textContent = 'Ready';
}

function skipPomodoro() { onPomoComplete(); }

function updatePomoDisplay() {
  const m = Math.floor(pomoSeconds / 60);
  const s = pomoSeconds % 60;
  const timeStr = `${String(m).padStart(2,'0')}:${String(s).padStart(2,'0')}`;
  const timeEls = ['pomo-time','focus-time'];
  timeEls.forEach(id => { const el = document.getElementById(id); if (el) el.textContent = timeStr; });

  const progress = (1 - pomoSeconds / pomoTotalSeconds);
  const circumference = 553;
  const offset = circumference * (1 - progress);
  const rings = ['pomo-ring','focus-ring'];
  rings.forEach(id => { const el = document.getElementById(id); if (el) el.style.strokeDashoffset = offset; });

  const sessions = SD.get(SD.KEYS.POMODORO);
  const todayCount = (sessions?.today === SD.today()) ? (sessions.todayCount || 0) : 0;
  const el = document.getElementById('pomo-session-count');
  if (el) el.textContent = todayCount;
  const el2 = document.getElementById('pomo-cycle');
  if (el2) el2.textContent = pomoCycle;
}

function renderPomoHistory() {
  const container = document.getElementById('pomo-history');
  if (!container) return;
  const sessions = SD.get(SD.KEYS.POMODORO);
  const todaySessions = (sessions?.sessions || []).filter(s => s.date === SD.today());
  if (todaySessions.length === 0) {
    container.innerHTML = `<div class="empty-state" style="padding:24px 0;"><i class="fas fa-clock"></i><p>No sessions yet. Start your first Pomodoro!</p></div>`;
    return;
  }
  container.innerHTML = todaySessions.map((s,i) => `
    <div class="activity-item">
      <div class="activity-icon danger"><i class="fas fa-fire"></i></div>
      <div class="activity-content">
        <div class="activity-title">🍅 Work Session #${todaySessions.length - i}</div>
        <div class="activity-time">${s.time} · 25 minutes</div>
      </div>
    </div>`).join('');
}

/* ---- Daily Goals ---- */
function addDailyGoal() {
  const text = document.getElementById('daily-goal-input')?.value.trim();
  if (!text) return;
  const goals = getDailyGoals();
  goals.push({ id: SD.genId(), text, done: false, date: SD.today() });
  saveDailyGoals(goals);
  document.getElementById('daily-goal-input').value = '';
  renderDailyGoals();
  App.toast('Goal added!', 'success');
}

function getDailyGoals() {
  const all = SD.getArray(SD.KEYS.GOALS_DAILY);
  return all.filter(g => g.date === SD.today());
}

function saveDailyGoals(todayGoals) {
  const all = SD.getArray(SD.KEYS.GOALS_DAILY).filter(g => g.date !== SD.today());
  SD.set(SD.KEYS.GOALS_DAILY, [...all, ...todayGoals]);
}

function toggleDailyGoal(id) {
  const goals = getDailyGoals();
  const g = goals.find(g => g.id === id);
  if (g) g.done = !g.done;
  saveDailyGoals(goals);
  renderDailyGoals();
  updateProductivityScore();
}

function deleteDailyGoal(id) {
  saveDailyGoals(getDailyGoals().filter(g => g.id !== id));
  renderDailyGoals();
  updateProductivityScore();
}

function renderDailyGoals() {
  const container = document.getElementById('daily-goals-list');
  if (!container) return;
  const goals = getDailyGoals();
  if (goals.length === 0) {
    container.innerHTML = `<div class="empty-state" style="padding:24px 0;"><i class="fas fa-list-check"></i><p>Add your goals for today</p></div>`;
    return;
  }
  container.innerHTML = goals.map(g => `
    <div class="assignment-item ${g.done ? 'completed' : ''}" style="margin-bottom:8px;">
      <div class="assignment-checkbox ${g.done ? 'checked' : ''}" onclick="toggleDailyGoal('${g.id}')">${g.done ? '<i class="fas fa-check" style="font-size:10px;"></i>' : ''}</div>
      <div class="assignment-info"><div class="assignment-title" style="${g.done ? 'text-decoration:line-through;' : ''}">${g.text}</div></div>
      <button class="btn-icon" onclick="deleteDailyGoal('${g.id}')" style="color:var(--color-danger);"><i class="fas fa-times"></i></button>
    </div>`).join('');
}

/* ---- Weekly Goals ---- */
function addWeeklyGoal() {
  const text = document.getElementById('weekly-goal-input')?.value.trim();
  if (!text) return;
  SD.pushTo(SD.KEYS.GOALS_WEEKLY, { id: SD.genId(), text, done: false, addedAt: new Date().toISOString() });
  document.getElementById('weekly-goal-input').value = '';
  renderWeeklyGoals();
  App.toast('Weekly goal added!', 'success');
}

function toggleWeeklyGoal(id) {
  SD.updateIn(SD.KEYS.GOALS_WEEKLY, id, g => ({ ...g, done: !g.done }));
  renderWeeklyGoals();
  updateProductivityScore();
}

function renderWeeklyGoals() {
  const container = document.getElementById('weekly-goals-list');
  if (!container) return;
  const goals = SD.getArray(SD.KEYS.GOALS_WEEKLY);
  const done = goals.filter(g => g.done).length;
  const pct = goals.length > 0 ? Math.round((done / goals.length) * 100) : 0;
  const pEl = document.getElementById('weekly-progress-text');
  const pBar = document.getElementById('weekly-progress-bar');
  if (pEl) pEl.textContent = `${done} / ${goals.length}`;
  if (pBar) pBar.style.width = pct + '%';

  if (goals.length === 0) {
    container.innerHTML = `<div class="empty-state" style="padding:24px 0;"><i class="fas fa-bullseye"></i><p>Set your goals for this week</p></div>`;
    return;
  }
  container.innerHTML = goals.map(g => `
    <div class="assignment-item ${g.done ? 'completed' : ''}" style="margin-bottom:8px;">
      <div class="assignment-checkbox ${g.done ? 'checked' : ''}" onclick="toggleWeeklyGoal('${g.id}')">${g.done ? '<i class="fas fa-check" style="font-size:10px;"></i>' : ''}</div>
      <div class="assignment-info"><div class="assignment-title" style="${g.done ? 'text-decoration:line-through;' : ''}">${g.text}</div></div>
      <button class="btn-icon" onclick="SD.removeFrom(SD.KEYS.GOALS_WEEKLY,'${g.id}');renderWeeklyGoals();" style="color:var(--color-danger);"><i class="fas fa-times"></i></button>
    </div>`).join('');
}

/* ---- Productivity Score ---- */
function updateProductivityScore() {
  const sessions = SD.get(SD.KEYS.POMODORO);
  const pomodoroCount = (sessions?.today === SD.today()) ? (sessions.todayCount || 0) : 0;
  const dailyGoalsDone = getDailyGoals().filter(g => g.done).length;
  const habits = SD.getArray(SD.KEYS.HABITS);
  const today = SD.today();
  const habitsDone = habits.filter(h => (h.checks || {})[today]).length;

  const score = pomodoroCount * 20 + dailyGoalsDone * 15 + habitsDone * 10;
  const el = document.getElementById('prod-score');
  const label = document.getElementById('prod-score-label');
  if (el) el.textContent = score;
  if (label) {
    if (score === 0) label.textContent = 'Start working to build your score!';
    else if (score < 30) label.textContent = '👋 Good start, keep going!';
    else if (score < 60) label.textContent = '💪 Great progress today!';
    else if (score < 100) label.textContent = '🔥 You\'re on fire!';
    else label.textContent = '🏆 Outstanding productivity!';
  }
  const pEl = document.getElementById('score-pomodoros');
  const gEl = document.getElementById('score-goals');
  const hEl = document.getElementById('score-habits');
  if (pEl) pEl.textContent = pomodoroCount;
  if (gEl) gEl.textContent = dailyGoalsDone;
  if (hEl) hEl.textContent = habitsDone;
}

/* ---- Focus Mode ---- */
function enterFocusMode() {
  const overlay = document.getElementById('focus-overlay');
  if (overlay) { overlay.style.display = 'flex'; document.body.style.overflow = 'hidden'; }
}

function exitFocusMode() {
  const overlay = document.getElementById('focus-overlay');
  if (overlay) { overlay.style.display = 'none'; document.body.style.overflow = ''; }
}
