import { api } from '../api.js';
import {
  CATEGORIES, confirmDialog, escapeHtml, eventCard, formatDate, getParam, icon, renderHeader, requireLogin,
  showFieldErrors, toast, withLoading,
} from '../ui.js';
import { datePicker, timePicker } from '../pickers.js';

const DRAFT_KEY = 'bookit_event_draft';
const EDIT_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
const TRASH_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/></svg>';
const FIELDS = ['title', 'description', 'category', 'location', 'startsAt', 'startTime', 'totalSeats'];

const TEXT = {
  create: {
    title: 'Create an event',
    subtitle: "Bring people together. We'll take care of the seats.",
    note: 'All fields are required unless marked optional.',
    button: 'Save event',
  },
  edit: {
    title: 'Edit your event',
    subtitle: 'Keep the details fresh for your next full house.',
    button: 'Save changes',
  },
};

function toIso(date, time) {
  if (!date) return '';
  const value = new Date(`${date}T${time || '00:00'}`);
  return Number.isNaN(value.getTime()) ? '' : value.toISOString();
}

function fromIso(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, '0');
  return {
    date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  };
}

function init() {
  const form = document.querySelector('#event-form');
  const tableBody = document.querySelector('#events-table');
  const countEl = document.querySelector('#events-count');
  const submit = document.querySelector('#form-submit');
  const saveDraft = document.querySelector('#save-draft');
  const cancelEdit = document.querySelector('#form-cancel');
  const alertBox = document.querySelector('#form-alert');
  const preview = document.querySelector('#preview');
  const formNote = document.querySelector('#form-note');
  let events = [];
  let editing = null; 

  document.querySelector('#category-picker').innerHTML = Object.entries(CATEGORIES)
    .map(
      ([key, c], i) => `
        <label class="category-option">
          <input type="radio" name="category" value="${key}" ${i === 0 ? 'checked' : ''} />
          <span>${icon(c.icon)} ${c.label}</span>
        </label>`
    )
    .join('');
  const dateField = datePicker(document.querySelector('#date-picker'));
  const timeField = timePicker(document.querySelector('#time-picker'));
  const backText = document.querySelector('#back-text');

  function renderPreview() {
    const total = Number(form.totalSeats.value) || 50;
    const booked = editing ? editing.totalSeats - editing.availableSeats : 0;
    const inWeek = new Date(Date.now() + 7 * 86_400_000);
    const fallbackDate = toIso(fromIso(inWeek.toISOString()).date, form.startTime.value);
    preview.innerHTML = eventCard({
      id: editing?.id ?? 1,
      title: form.title.value.trim() || 'Your event title',
      category: form.category.value,
      location: form.location.value.trim() || 'Location',
      startsAt: toIso(form.startsAt.value, form.startTime.value) || fallbackDate,
      totalSeats: total,
      availableSeats: Math.max(0, total - booked),
    });
  }
  form.addEventListener('input', renderPreview);
  function setMode(event) {
    editing = event;
    const text = event ? TEXT.edit : TEXT.create;
    document.querySelector('#page-title').textContent = text.title;
    document.querySelector('#page-subtitle').textContent = text.subtitle;
    formNote.textContent = event
      ? `Published · ${event.totalSeats - event.availableSeats} seats booked · Changes are visible immediately.`
      : TEXT.create.note;
    submit.innerHTML = `${text.button} ${icon('arrowRight')}`;
    saveDraft.hidden = Boolean(event);
    cancelEdit.hidden = !event;
    alertBox.innerHTML = '';
    showFieldErrors(form, []);
    backText.textContent = event ? 'Back to manage events' : 'Back to events';
    highlightEditedRow();
    history.replaceState(null, '', event ? `?edit=${event.id}` : location.pathname);
  }

  function fillForm(values) {
    for (const name of FIELDS) {
      if (values[name] !== undefined) form[name].value = values[name];
    }
    dateField.refresh();
    timeField.refresh();
    renderPreview();
  }

  function resetToCreate() {
    form.reset();
    form.startsAt.value = '';
    form.startTime.value = '19:00';
    dateField.refresh();
    timeField.refresh();
    setMode(null);
    renderPreview();
  }

  function startEdit(event) {
    const { date, time } = fromIso(event.startsAt);
    form.reset();
    fillForm({
      title: event.title,
      description: event.description,
      category: event.category,
      location: event.location,
      startsAt: date,
      startTime: time,
      totalSeats: event.totalSeats,
    });
    setMode(event);
    renderPreview(); 
    window.scrollTo({ top: 0, behavior: 'smooth' });
    form.title.focus({ preventScroll: true });
  }

  saveDraft.addEventListener('click', () => {
    const draft = Object.fromEntries(FIELDS.map((name) => [name, form[name].value]));
    localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    toast('Draft saved on this device.', 'info');
  });

  function restoreDraft() {
    try {
      const draft = JSON.parse(localStorage.getItem(DRAFT_KEY));
      if (draft) {
        fillForm(draft);
        toast('Your saved draft was restored.', 'info');
      }
    } catch {
      localStorage.removeItem(DRAFT_KEY);
    }
  }

  function highlightEditedRow() {
    tableBody.querySelectorAll('tr[data-id]').forEach((row) => {
      row.classList.toggle('editing', Number(row.dataset.id) === editing?.id);
    });
  }

  function renderTable() {
    countEl.textContent = `${events.length} event${events.length === 1 ? '' : 's'}`;
    if (events.length === 0) {
      tableBody.innerHTML = '<tr><td colspan="4" class="table-empty">No events yet – create the first one above.</td></tr>';
      return;
    }
    tableBody.innerHTML = events
      .map((event, index) => {
        const booked = event.totalSeats - event.availableSeats;
        const percent = Math.round((booked / event.totalSeats) * 100);
        const full = event.availableSeats === 0;
        return `
          <tr data-id="${event.id}" style="--i: ${index}">
            <td class="title-cell">${escapeHtml(event.title)}</td>
            <td class="col-date">${formatDate(event.startsAt)}</td>
            <td>
              <span class="seats-count">${booked} / ${event.totalSeats}</span>
              <div class="seats ${full ? 'low' : ''}"><div class="seats-bar mini-bar"><span style="width: ${percent}%"></span></div></div>
            </td>
            <td class="col-actions">
              <div class="row-actions">
                <button type="button" class="btn-action" data-edit="${event.id}" aria-label="Edit ${escapeHtml(event.title)}">
                  ${EDIT_ICON}<span>Edit</span>
                </button>
                <button type="button" class="btn-action danger" data-delete="${event.id}" aria-label="Delete ${escapeHtml(event.title)}">
                  ${TRASH_ICON}<span>Delete</span>
                </button>
              </div>
            </td>
          </tr>`;
      })
      .join('');
    highlightEditedRow();
  }

  async function load() {
    try {
      const { data } = await api('/events?limit=50');
      events = data;
      renderTable();
    } catch (error) {
      toast(error.message, 'error');
    }
  }

  // ---------- zapis ----------
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    alertBox.innerHTML = '';
    showFieldErrors(form, []);

    const body = {
      title: form.title.value,
      description: form.description.value,
      category: form.category.value,
      location: form.location.value,
      totalSeats: Number(form.totalSeats.value),
      startsAt: toIso(form.startsAt.value, form.startTime.value),
    };

    withLoading(submit, async () => {
      try {
        if (editing) {
          await api(`/events/${editing.id}`, { method: 'PATCH', body });
          toast('Changes saved.');
        } else {
          await api('/events', { method: 'POST', body });
          localStorage.removeItem(DRAFT_KEY);
          toast('Event published! It is now visible in Explore.');
        }
        resetToCreate();
        await load();
      } catch (error) {
        const details = error.details.map((d) =>
          d.field === 'startsAt' ? { ...d, message: 'Pick a date and time in the future.' } : d
        );
        if (details.length) showFieldErrors(form, details);
        else alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(error.message)}</div>`;
      }
    });
  });

  cancelEdit.addEventListener('click', resetToCreate);
  document.querySelector('#back-link').addEventListener('click', (e) => {
    if (!editing) return;
    e.preventDefault();
    resetToCreate();
    document.querySelector('#events-section').scrollIntoView({ behavior: 'smooth' });
  });

  tableBody.addEventListener('click', async (e) => {
    const editButton = e.target.closest('[data-edit]');
    const deleteButton = e.target.closest('[data-delete]');

    if (editButton) {
      const event = events.find((ev) => ev.id === Number(editButton.dataset.edit));
      if (event) startEdit(event);
    }

    if (deleteButton) {
      const event = events.find((ev) => ev.id === Number(deleteButton.dataset.delete));
      if (!event) return;
      const confirmed = await confirmDialog({
        title: 'Delete this event?',
        message: `"${event.title}" and all of its bookings will be removed. Guests will lose their seats. This can't be undone.`,
        confirmLabel: 'Delete event',
        cancelLabel: 'Keep event',
      });
      if (!confirmed) return;
      await withLoading(deleteButton, async () => {
        try {
          await api(`/events/${event.id}`, { method: 'DELETE' });
          toast('Event deleted.');
          if (editing?.id === event.id) resetToCreate();
          await load();
        } catch (error) {
          toast(error.message, 'error');
        }
      });
    }
  });

  const editId = Number(getParam('edit')); 
  setMode(null);
  renderPreview();
  load().then(() => {
    const toEdit = events.find((ev) => ev.id === editId);
    if (toEdit) startEdit(toEdit);
    else restoreDraft();
  });
}

const user = requireLogin({ role: 'admin' });
if (user) {
  renderHeader('admin');
  init();
}