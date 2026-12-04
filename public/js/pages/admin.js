import { api } from '../api.js';
import { t } from '../i18n.js';
import {
  CATEGORIES, confirmDialog, escapeHtml, eventCard, formatDate, formatShortDay, getParam, icon, renderHeader, requireLogin,
  showFieldErrors, toast, withLoading,
} from '../ui.js';
import { datePicker, timePicker } from '../pickers.js';

const DRAFT_KEY = 'bookit_event_draft';
const FIELDS = ['title', 'description', 'category', 'location', 'startsAt', 'startTime', 'totalSeats'];

const EDIT_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
const GUESTS_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
const CLOSE_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
const TRASH_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/></svg>';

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

function renderGuests({ event, summary, bookings }) {
  const stats = [
    [summary.confirmedSeats, t('admin.guests.confirmed')],
    [summary.pendingSeats, t('admin.guests.pending')],
    [event.availableSeats, t('admin.guests.free')],
    [summary.guests, t('admin.guests.people')],
  ];
  const waitingHtml = summary.waiting
    ? `<p class="guest-waiting">${GUESTS_ICON} ${t('admin.guests.waiting', { count: summary.waiting })}</p>`
    : '';
  const statsHtml = `<div class="guest-stats">${stats
    .map(([value, label]) => `<div class="guest-stat"><strong>${value}</strong><span>${label}</span></div>`)
    .join('')}</div>${waitingHtml}`;
    

  if (bookings.length === 0) {
    return `${statsHtml}
      <div class="guest-empty">
        <div class="empty-icon">${GUESTS_ICON}</div>
        <h3>${t('admin.guests.emptyTitle')}</h3>
        <p>${t('admin.guests.emptyText')}</p>
      </div>`;
  }

  return `${statsHtml}
    <ul class="guest-list">
      ${bookings
        .map(
          (booking, index) => `
            <li class="guest-row ${['pending', 'confirmed'].includes(booking.status) ? '' : 'inactive'}" style="--i: ${index}">
              <span class="avatar" aria-hidden="true">${escapeHtml(booking.guest.name.charAt(0).toUpperCase())}</span>
              <div class="guest-info">
                <strong>${escapeHtml(booking.guest.name)}</strong>
                <span>${escapeHtml(booking.guest.email)} · ${t('admin.guests.bookedAt', { date: formatShortDay(booking.createdAt) })}</span>
              </div>
              <div class="guest-meta">
                <span class="guest-seats">${t('admin.guests.seats', { count: booking.seats })}</span>
                <span class="badge badge-${booking.status}">${t(`bookings.status.${booking.status}`)}</span>
              </div>
            </li>`
        )
        .join('')}
    </ul>`;
}

async function openGuests(event) {
  const dialog = document.createElement('dialog');
  dialog.className = 'guests-dialog';
  dialog.innerHTML = `
    <div class="guests-head">
      <div>
        <p class="eyebrow">${t('admin.guests.title')}</p>
        <h2>${escapeHtml(event.title)}</h2>
        <p class="meta">${icon('calendar')} ${formatDate(event.startsAt)}</p>
      </div>
      <button type="button" class="icon-btn" data-close aria-label="${t('admin.guests.close')}">${CLOSE_ICON}</button>
    </div>
    <div class="guests-body"><p class="muted-note">${t('admin.guests.loading')}</p></div>`;
  document.body.append(dialog);

  const close = () => {
    dialog.close();
    dialog.remove();
  };
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target.closest('[data-close]')) close();
  });
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    close();
  });
  dialog.showModal();

  const body = dialog.querySelector('.guests-body');
  try {
    body.innerHTML = renderGuests(await api(`/events/${event.id}/bookings`));
  } catch (error) {
    body.innerHTML = `<div class="alert alert-error">${escapeHtml(error.message)}</div>`;
  }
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
  const backText = document.querySelector('#back-text');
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

  function renderPreview() {
    const total = Number(form.totalSeats.value) || 50;
    const booked = editing ? editing.totalSeats - editing.availableSeats : 0;
    const inWeek = new Date(Date.now() + 7 * 86_400_000);
    const fallbackDate = toIso(fromIso(inWeek.toISOString()).date, form.startTime.value);
    preview.innerHTML = eventCard({
      id: editing?.id ?? 1,
      title: form.title.value.trim() || t('admin.previewTitle'),
      category: form.category.value,
      location: form.location.value.trim() || t('admin.previewLocation'),
      startsAt: toIso(form.startsAt.value, form.startTime.value) || fallbackDate,
      totalSeats: total,
      availableSeats: Math.max(0, total - booked),
    });
  }
  form.addEventListener('input', renderPreview);

  function highlightEditedRow() {
    tableBody.querySelectorAll('tr[data-id]').forEach((row) => {
      row.classList.toggle('editing', Number(row.dataset.id) === editing?.id);
    });
  }

  function setMode(event) {
    editing = event;
    const mode = event ? 'edit' : 'create';
    document.querySelector('#page-title').textContent = t(`admin.${mode}.title`);
    document.querySelector('#page-subtitle').textContent = t(`admin.${mode}.subtitle`);
    formNote.textContent = event
      ? t('admin.edit.note', { count: event.totalSeats - event.availableSeats })
      : t('admin.create.note');
    submit.innerHTML = `${t(`admin.${mode}.button`)} ${icon('arrowRight')}`;
    saveDraft.hidden = Boolean(event);
    cancelEdit.hidden = !event;
    alertBox.innerHTML = '';
    showFieldErrors(form, []);
    backText.textContent = event ? t('admin.backManage') : t('admin.backEvents');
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
    toast(t('admin.draftSaved'), 'info');
  });

  function restoreDraft() {
    try {
      const draft = JSON.parse(localStorage.getItem(DRAFT_KEY));
      if (draft) {
        fillForm(draft);
        toast(t('admin.draftRestored'), 'info');
      }
    } catch {
      localStorage.removeItem(DRAFT_KEY);
    }
  }

  function renderTable() {
    countEl.textContent = t('events.count', { count: events.length });
    if (events.length === 0) {
      tableBody.innerHTML = `<tr><td colspan="4" class="table-empty">${t('admin.noEvents')}</td></tr>`;
      return;
    }
    tableBody.innerHTML = events
      .map((event, index) => {
        const booked = event.totalSeats - event.availableSeats;
        const percent = Math.round((booked / event.totalSeats) * 100);
        const full = event.availableSeats === 0;
        const title = escapeHtml(event.title);
        return `
          <tr data-id="${event.id}" style="--i: ${index}">
            <td class="title-cell">${title}</td>
            <td class="col-date">${formatDate(event.startsAt)}</td>
            <td>
              <span class="seats-count">${booked} / ${event.totalSeats}</span>
              <div class="seats ${full ? 'low' : ''}"><div class="seats-bar mini-bar"><span style="width: ${percent}%"></span></div></div>
            </td>
            <td class="col-actions">
              <div class="row-actions">
                <button type="button" class="btn-action" data-guests="${event.id}" aria-label="${t('admin.guests.aria', { title })}">
                  ${GUESTS_ICON}<span>${t('admin.guests.action')}</span>
                </button>
                <button type="button" class="btn-action" data-edit="${event.id}" aria-label="${t('admin.editAria', { title })}">
                  ${EDIT_ICON}<span>${t('admin.editAction')}</span>
                </button>
                <button type="button" class="btn-action danger" data-delete="${event.id}" aria-label="${t('admin.deleteAria', { title })}">
                  ${TRASH_ICON}<span>${t('admin.deleteAction')}</span>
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
          toast(t('admin.saved'));
        } else {
          await api('/events', { method: 'POST', body });
          localStorage.removeItem(DRAFT_KEY);
          toast(t('admin.published'));
        }
        resetToCreate();
        await load();
      } catch (error) {
        if (error.details.length) showFieldErrors(form, error.details);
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
    const guestsButton = e.target.closest('[data-guests]');
    const editButton = e.target.closest('[data-edit]');
    const deleteButton = e.target.closest('[data-delete]');

    if (guestsButton) {
      const event = events.find((ev) => ev.id === Number(guestsButton.dataset.guests));
      if (event) openGuests(event);
    }

    if (editButton) {
      const event = events.find((ev) => ev.id === Number(editButton.dataset.edit));
      if (event) startEdit(event);
    }

    if (deleteButton) {
      const event = events.find((ev) => ev.id === Number(deleteButton.dataset.delete));
      if (!event) return;
      const confirmed = await confirmDialog({
        title: t('admin.deleteDialog.title'),
        message: t('admin.deleteDialog.message', { title: event.title }),
        confirmLabel: t('admin.deleteDialog.confirm'),
        cancelLabel: t('admin.deleteDialog.cancel'),
      });
      if (!confirmed) return;
      await withLoading(deleteButton, async () => {
        try {
          await api(`/events/${event.id}`, { method: 'DELETE' });
          toast(t('admin.deleted'));
          if (editing?.id === event.id) resetToCreate();
          await load();
        } catch (error) {
          toast(error.message, 'error');
        }
      });
    }
  });

  const editId = Number(getParam('edit'));
  const guestsId = Number(getParam('guests'));
  setMode(null);
  renderPreview();
  load().then(() => {
    const toEdit = events.find((ev) => ev.id === editId);
    if (toEdit) startEdit(toEdit);
    else restoreDraft();
    const toShow = events.find((ev) => ev.id === guestsId);
    if (toShow) openGuests(toShow);
  });
}

const user = requireLogin({ role: 'admin' });
if (user) {
  renderHeader('admin');
  init();
}