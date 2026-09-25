/* ============================================
   CALENDAR.JS - FullCalendar Integration
   ============================================ */

const EVENT_COLORS = {
  Assignment: '#6366F1',
  Exam:       '#EF4444',
  Event:      '#10B981',
  Reminder:   '#F59E0B',
};

let calendar;

document.addEventListener('DOMContentLoaded', () => {
  initCalendar();
});

function getAllEvents() {
  const custom = SD.getArray(SD.KEYS.CALENDAR);

  // Pull assignments with due dates
  const assignments = SD.getArray(SD.KEYS.ASSIGNMENTS)
    .filter(a => !a.completed && a.dueDate)
    .map(a => ({
      id: 'asn_' + a.id,
      title: 'ðŸ“‹ ' + a.title,
      start: a.dueDate,
      color: EVENT_COLORS.Assignment,
      extendedProps: { type: 'Assignment', source: 'assignments' }
    }));

  // Pull exams
  const exams = SD.getArray(SD.KEYS.EXAMS)
    .filter(e => !e.completed && e.date)
    .map(e => ({
      id: 'exam_' + e.id,
      title: 'ðŸ“ ' + (e.name || e.subject),
      start: e.date + (e.time ? 'T' + e.time : ''),
      color: EVENT_COLORS.Exam,
      extendedProps: { type: 'Exam', source: 'exams' }
    }));

  return [...custom, ...assignments, ...exams];
}

function initCalendar() {
  const el = document.getElementById('calendar');
  if (!el || typeof FullCalendar === 'undefined') return;

  const isMobile = window.innerWidth <= 640;

  calendar = new FullCalendar.Calendar(el, {
    // On mobile default to list view â€” much more readable on small screens
    initialView: isMobile ? 'listMonth' : 'dayGridMonth',

    headerToolbar: isMobile
      ? {
          left:   'prev,next',
          center: 'title',
          right:  'dayGridMonth,listMonth'
        }
      : {
          left:   'prev,next today',
          center: 'title',
          right:  'dayGridMonth,timeGridWeek,listMonth'
        },

    // Re-render with appropriate view on window resize
    windowResize: function(view) {
      const nowMobile = window.innerWidth <= 640;
      if (nowMobile && calendar.view.type === 'timeGridWeek') {
        calendar.changeView('listMonth');
      }
      calendar.setOption('headerToolbar', nowMobile
        ? { left: 'prev,next', center: 'title', right: 'dayGridMonth,listMonth' }
        : { left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek,listMonth' }
      );
    },

    events: getAllEvents(),
    editable: false,

    eventClick: (info) => {
      if (info.event.extendedProps.source === 'assignments' || info.event.extendedProps.source === 'exams') {
        App.toast(`${info.event.extendedProps.type}: ${info.event.title.replace(/^[^\w]+/, '')}`, 'info');
        return;
      }
      const evId = info.event.id;
      App.confirm(
        `"${info.event.title}" on ${info.event.startStr}`,
        'Delete Event?',
        () => {
          SD.removeFrom(SD.KEYS.CALENDAR, evId);
          calendar.getEventById(evId)?.remove();
          App.toast('Event deleted', 'warning');
        }
      );
      document.getElementById('confirm-ok').textContent = 'Delete';
    },

    dateClick: (info) => {
      document.getElementById('ev-date').value = info.dateStr;
      document.getElementById('ev-edit-id').value = '';
      document.getElementById('event-modal-title').textContent = 'Add Event';
      openModal('add-event-modal');
    },

    height: 'auto',
    // Don't fix aspect ratio â€” let it flow naturally
    aspectRatio: isMobile ? 1.2 : 1.8,
    dayMaxEvents: isMobile ? 2 : 3,
    moreLinkClick: 'popover',
    nowIndicator: true,

    // Mobile: show abbreviated day names
    dayHeaderFormat: isMobile
      ? { weekday: 'narrow' }
      : { weekday: 'short' },

    // Slightly bigger touch targets for event dots
    eventMinHeight: 20,
  });

  calendar.render();
}

function saveEvent() {
  const title = document.getElementById('ev-title')?.value.trim();
  const date = document.getElementById('ev-date')?.value;
  if (!title || !date) { App.toast('Title and date required', 'error'); return; }

  const type = document.getElementById('ev-type')?.value || 'Event';
  const time = document.getElementById('ev-time')?.value;
  const endDate = document.getElementById('ev-end')?.value;
  const editId = document.getElementById('ev-edit-id')?.value;

  const event = {
    id: editId || SD.genId(),
    title,
    start: time ? `${date}T${time}` : date,
    end: endDate || undefined,
    color: EVENT_COLORS[type] || EVENT_COLORS.Event,
    extendedProps: { type, desc: document.getElementById('ev-desc')?.value || '' }
  };

  if (editId) {
    SD.updateIn(SD.KEYS.CALENDAR, editId, event);
    App.toast('Event updated!', 'success');
  } else {
    SD.pushTo(SD.KEYS.CALENDAR, event);
    App.toast('Event added!', 'success');
  }

  if (calendar) {
    const existing = calendar.getEventById(event.id);
    if (existing) existing.remove();
    calendar.addEvent(event);
  }

  document.getElementById('ev-title').value = '';
  document.getElementById('ev-date').value = '';
  document.getElementById('ev-end').value = '';
  document.getElementById('ev-time').value = '';
  document.getElementById('ev-desc').value = '';
  document.getElementById('ev-edit-id').value = '';
  closeModal('add-event-modal');
}
