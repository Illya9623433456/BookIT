import { api } from '../api.js';
import { locale, t } from '../i18n.js';
import {
  CATEGORIES, confirmDialog, coverStyle, escapeHtml, eventCard, formatDate, formatShortDay, getParam, icon, renderHeader, requireLogin,
  showFieldErrors, toast, withLoading,
} from '../ui.js';
import { datePicker, timePicker } from '../pickers.js';

const DRAFT_KEY = 'bookit_event_draft';
const FIELDS = ['title', 'description', 'category', 'location', 'startsAt', 'startTime', 'totalSeats'];

const EDIT_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>';
const GUESTS_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
const CLOSE_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
const TRASH_ICON = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/></svg>';

const TICKET_CODE = /BK-\d{4,}-[A-Za-z0-9_-]{12}/;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const IMAGE_MAX_SIDE = 1600;
const formatTime = (iso) => new Date(iso).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });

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
  const checkedInSeats = bookings.filter((b) => b.checkedInAt).reduce((sum, b) => sum + b.seats, 0);
  const waitingHtml = [
    checkedInSeats ? `<p class="guest-waiting guest-arrived">${icon('check')} ${t('admin.guests.checkedIn', { count: checkedInSeats })}</p>` : '',
    summary.waiting ? `<p class="guest-waiting">${GUESTS_ICON} ${t('admin.guests.waiting', { count: summary.waiting })}</p>` : '',
  ].join('');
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
                ${
                  booking.checkedInAt
                    ? `<span class="badge badge-arrived">${t('admin.guests.arrived', { time: formatTime(booking.checkedInAt) })}</span>`
                    : `<span class="badge badge-${booking.status}">${t(`bookings.status.${booking.status}`)}</span>`
                }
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

function ticketResult(ticket, justAdmitted = false) {
  const { booking, status } = ticket;
  const headline = {
    valid: t('tickets.scan.valid'),
    used: justAdmitted ? t('tickets.scan.admitted') : t('tickets.scan.used', { time: formatTime(booking.checkedInAt ?? booking.updatedAt) }),
    invalid: t('tickets.scan.invalid'),
  }[status];
  const tone = justAdmitted ? 'admitted' : status;
  return `
    <div class="ticket-check ticket-check-${tone}">
      <div class="ticket-check-icon">${icon(status === 'invalid' || (status === 'used' && !justAdmitted) ? 'alert' : 'check')}</div>
      <div class="ticket-check-info">
        <strong>${headline}</strong>
        <p>${icon('user')} ${escapeHtml(booking.guest.name)} · ${escapeHtml(booking.guest.email)}</p>
        <p>${icon('calendar')} ${escapeHtml(booking.event.title)} · ${formatDate(booking.event.startsAt)}</p>
        <p>${icon('ticket')} ${t('admin.guests.seats', { count: booking.seats })} · #BK-${1000 + booking.id}</p>
      </div>
      ${
        status === 'valid'
          ? `<button type="button" class="btn btn-primary btn-block" data-admit>${icon('check')} ${t('tickets.scan.admit', { count: booking.seats })}</button>`
          : ''
      }
    </div>`;
}

function openScanner({ initialCode = '', onChange } = {}) {
  const canUseCamera = 'BarcodeDetector' in window && Boolean(navigator.mediaDevices?.getUserMedia);
  const dialog = document.createElement('dialog');
  dialog.className = 'guests-dialog scan-dialog';
  dialog.innerHTML = `
    <div class="guests-head">
      <div>
        <p class="eyebrow">${t('tickets.scan.eyebrow')}</p>
        <h2>${t('tickets.scan.title')}</h2>
      </div>
      <button type="button" class="icon-btn" data-close aria-label="${t('admin.guests.close')}">${CLOSE_ICON}</button>
    </div>
    <div class="guests-body">
      <form class="scan-form" novalidate>
        <label class="field-label" for="ticket-code">${t('tickets.scan.codeLabel')}</label>
        <div class="scan-row">
          <input class="input" id="ticket-code" name="code" placeholder="BK-1234-…" autocomplete="off" autocapitalize="off" spellcheck="false" />
          <button type="submit" class="btn btn-primary">${t('tickets.scan.check')}</button>
        </div>
        ${canUseCamera ? `<button type="button" class="btn btn-outline btn-block" data-camera>${icon('eye')} <span>${t('tickets.scan.camera')}</span></button>` : ''}
        <video class="scan-video" playsinline muted hidden></video>
        <p class="hold-sub">${t('tickets.scan.tip')}</p>
      </form>
      <div class="scan-result" aria-live="polite"></div>
    </div>`;
  document.body.append(dialog);

  const form = dialog.querySelector('.scan-form');
  const input = form.code;
  const result = dialog.querySelector('.scan-result');
  const video = dialog.querySelector('.scan-video');
  const cameraButton = dialog.querySelector('[data-camera]');
  let stream = null;
  let current = null;

  function stopCamera() {
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    video.hidden = true;
    if (cameraButton) cameraButton.querySelector('span').textContent = t('tickets.scan.camera');
  }

  const close = () => {
    stopCamera();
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

  async function check(raw) {
    const code = (String(raw).match(TICKET_CODE) ?? [String(raw).trim()])[0];
    if (!code) return;
    input.value = code;
    result.innerHTML = `<p class="muted-note">${t('admin.guests.loading')}</p>`;
    try {
      current = await api(`/tickets/${encodeURIComponent(code)}`);
      result.innerHTML = ticketResult(current);
    } catch (error) {
      current = null;
      result.innerHTML = `<div class="alert alert-error">${escapeHtml(error.message)}</div>`;
    }
  }

  async function scanLoop(detector) {
    if (!stream) return;
    try {
      const [found] = await detector.detect(video);
      if (found) {
        stopCamera();
        await check(found.rawValue);
        return;
      }
    } catch {}
    setTimeout(() => scanLoop(detector), 250);
  }

  cameraButton?.addEventListener('click', async () => {
    if (stream) return stopCamera();
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      video.srcObject = stream;
      video.hidden = false;
      await video.play();
      cameraButton.querySelector('span').textContent = t('tickets.scan.stopCamera');
      scanLoop(new window.BarcodeDetector({ formats: ['qr_code'] }));
    } catch {
      stopCamera();
      toast(t('tickets.scan.cameraError'), 'error');
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    check(input.value);
  });

  result.addEventListener('click', (e) => {
    const admitButton = e.target.closest('[data-admit]');
    if (!admitButton || !current) return;
    withLoading(admitButton, async () => {
      try {
        current = await api(`/tickets/${encodeURIComponent(current.code)}/check-in`, { method: 'POST' });
        result.innerHTML = ticketResult(current, true);
        toast(t('tickets.scan.admitted'));
        onChange?.();
      } catch (error) {
        toast(error.message, 'error');
        await check(current.code);
      }
    });
  });

  dialog.showModal();
  if (initialCode) check(initialCode);
  else input.focus();
}

async function prepareImage(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, IMAGE_MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const quality of [0.85, 0.7, 0.55]) {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (blob && blob.size <= 1.8 * 1024 * 1024) return blob;
  }
  throw new Error(t('admin.imageInvalid'));
}

function imageField(container, onChange) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = IMAGE_TYPES.join(',');
  input.hidden = true;
  let state = { file: null, previewUrl: null, remove: false, existingUrl: null };

  function render() {
    const url = state.previewUrl ?? (state.remove ? null : state.existingUrl);
    container.classList.toggle('has-image', Boolean(url));
    container.innerHTML = url
      ? `<div class="image-preview" style="background-image: url('${url}')"></div>
         <div class="image-actions">
           ${state.file ? `<span class="image-note">${t('admin.imageNew')}</span>` : ''}
           <button type="button" class="btn-action" data-pick>${icon('grid')}<span>${t('admin.imageChange')}</span></button>
           <button type="button" class="btn-action danger" data-clear>${CLOSE_ICON}<span>${t('admin.imageRemove')}</span></button>
         </div>`
      : `<button type="button" class="image-drop" data-pick>
           ${icon('sparkles')}
           <span>${t('admin.imageDrop')}</span>
         </button>`;
    container.append(input);
    onChange();
  }

  async function useFile(file) {
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) {
      toast(t('admin.imageInvalid'), 'error');
      return;
    }
    try {
      const blob = await prepareImage(file);
      if (state.previewUrl) URL.revokeObjectURL(state.previewUrl);
      state = { ...state, file: blob, previewUrl: URL.createObjectURL(blob), remove: false };
      render();
    } catch {
      toast(t('admin.imageInvalid'), 'error');
    }
  }

  container.addEventListener('click', (e) => {
    if (e.target.closest('[data-pick]')) input.click();
    if (e.target.closest('[data-clear]')) {
      if (state.previewUrl) URL.revokeObjectURL(state.previewUrl);
      state = { ...state, file: null, previewUrl: null, remove: Boolean(state.existingUrl) };
      render();
    }
  });
  input.addEventListener('change', () => {
    useFile(input.files[0]);
    input.value = '';
  });
  container.addEventListener('dragover', (e) => {
    e.preventDefault();
    container.classList.add('dragging');
  });
  container.addEventListener('dragleave', () => container.classList.remove('dragging'));
  container.addEventListener('drop', (e) => {
    e.preventDefault();
    container.classList.remove('dragging');
    useFile(e.dataTransfer.files[0]);
  });

  return {
    reset(existingUrl = null) {
      if (state.previewUrl) URL.revokeObjectURL(state.previewUrl);
      state = { file: null, previewUrl: null, remove: false, existingUrl };
      render();
    },
    previewUrl: () => state.previewUrl ?? (state.remove ? null : state.existingUrl),
    async save(eventId) {
      if (state.file) return api(`/events/${eventId}/image`, { method: 'PUT', body: state.file });
      if (state.remove) return api(`/events/${eventId}/image`, { method: 'DELETE' });
      return null;
    },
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
  const image = imageField(document.querySelector('#image-field'), () => renderPreview());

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
      imageUrl: image.previewUrl(),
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
    image.reset();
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
    image.reset(event.imageUrl);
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
            <td class="title-cell"><div class="title-with-thumb"><div class="table-thumb" style="${coverStyle(event)}"></div><div>${title}</div></div></td>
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
      let saved;
      try {
        saved = editing
          ? await api(`/events/${editing.id}`, { method: 'PATCH', body })
          : await api('/events', { method: 'POST', body });
      } catch (error) {
        if (error.details.length) showFieldErrors(form, error.details);
        else alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(error.message)}</div>`;
        return;
      }
      try {
        await image.save(saved.id);
      } catch (error) {
        toast(t('admin.imageUploadFailed', { error: error.message }), 'error');
      }
      if (editing) {
        toast(t('admin.saved'));
      } else {
        localStorage.removeItem(DRAFT_KEY);
        toast(t('admin.published'));
      }
      resetToCreate();
      await load();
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
  const ticketCode = getParam('ticket');
  const scanButton = document.querySelector('#scan-ticket');
  scanButton.innerHTML = `${icon('ticket')}<span>${t('tickets.scan.open')}</span>`;
  scanButton.addEventListener('click', () => openScanner({ onChange: load }));
  image.reset();
  setMode(null);
  renderPreview();
  load().then(() => {
    const toEdit = events.find((ev) => ev.id === editId);
    if (toEdit) startEdit(toEdit);
    else restoreDraft();
    const toShow = events.find((ev) => ev.id === guestsId);
    if (toShow) openGuests(toShow);
    if (ticketCode) openScanner({ initialCode: ticketCode, onChange: load });
  });
}

const user = requireLogin({ role: 'admin' });
if (user) {
  renderHeader('admin');
  init();
}