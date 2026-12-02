import { api } from '../api.js';
import {
  confirmDialog, emptyState, escapeHtml, formatDate, formatShortDay, icon, renderHeader, requireLogin, toast, withLoading,
} from '../ui.js';

const STATUS_LABELS = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  cancelled: 'Cancelled',
  expired: 'Expired',
};

const isActive = (booking) => ['pending', 'confirmed'].includes(booking.status);
const isUpcoming = (booking) => isActive(booking) && new Date(booking.event.startsAt) > new Date();
const bookingRef = (id) => `#BK-${1000 + id}`;

function formatCountdown(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = String(Math.floor(total / 60)).padStart(2, '0');
  const seconds = String(total % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function bookingActions(booking) {
  const similar = `/?category=${encodeURIComponent(booking.event.category)}`;
  switch (booking.status) {
    case 'pending':
      return `
        <p class="booking-note danger">${icon('clock')} <span><span class="countdown" data-expires="${booking.expiresAt}">--:--</span> left to confirm</span></p>
        <button class="btn btn-primary btn-block" data-action="confirm" data-id="${booking.id}">Confirm booking</button>
        <button class="link-btn" data-action="cancel" data-id="${booking.id}">Cancel reservation</button>`;
    case 'confirmed':
      return `
        <p class="booking-note">${icon('check')} You're on the list</p>
        <button class="btn btn-outline btn-block" data-action="cancel" data-id="${booking.id}">Cancel booking</button>`;
    default: 
      return `
        <p class="booking-note">${STATUS_LABELS[booking.status]} on ${formatShortDay(booking.updatedAt)}</p>
        <a class="btn btn-outline btn-block" href="${similar}">Browse similar events</a>`;
  }
}

function bookingItem(booking, index = 0) {
  return `
    <article class="card booking-item ${isActive(booking) ? '' : 'inactive'}" style="--i: ${index}">
      <div class="booking-info">
        <span class="badge badge-${booking.status}">${STATUS_LABELS[booking.status]}</span>
        <h3><a href="/event.html?id=${booking.event.id}">${escapeHtml(booking.event.title)}</a></h3>
        <p class="meta">${icon('calendar')} ${formatDate(booking.event.startsAt)}</p>
        <p class="meta">${icon('pin')} ${escapeHtml(booking.event.location)}</p>
        <p class="booking-ref">${booking.seats} seat${booking.seats > 1 ? 's' : ''} · Booking ${bookingRef(booking.id)}</p>
      </div>
      <div class="booking-side">${bookingActions(booking)}</div>
    </article>`;
}

function init() {
  const listEl = document.querySelector('#bookings');
  const filterButtons = document.querySelectorAll('[data-filter]');
  let bookings = [];
  let filter = 'all';

  function render() {
    const visible = filter === 'upcoming' ? bookings.filter(isUpcoming) : bookings;
    if (bookings.length === 0) {
      listEl.innerHTML = emptyState({
        title: 'No bookings yet',
        text: 'Your next great plan is waiting. Find an event you love and save your seat.',
      });
      return;
    }
    if (visible.length === 0) {
      listEl.innerHTML = emptyState({
        title: 'No upcoming plans',
        text: 'Your pending and confirmed bookings for future events will show up here.',
        iconName: 'calendar',
      });
      return;
    }
    listEl.innerHTML = visible.map(bookingItem).join('');
    tick();
  }

  async function load() {
    try {
      bookings = await api('/bookings/me');
      render();
    } catch (error) {
      listEl.innerHTML = emptyState({ title: 'Could not load bookings', text: error.message, iconName: 'alert', actionHref: '' });
    }
  }

  filterButtons.forEach((button) =>
    button.addEventListener('click', () => {
      filter = button.dataset.filter;
      filterButtons.forEach((b) => b.classList.toggle('active', b === button));
      render();
    })
  );

  let reloading = false;
  function tick() {
    for (const el of listEl.querySelectorAll('.countdown')) {
      const left = new Date(el.dataset.expires) - Date.now();
      el.textContent = formatCountdown(left);
      el.closest('.booking-note')?.classList.toggle('urgent', left < 60_000); 
      if (left <= 0 && !reloading) {
        reloading = true;
        setTimeout(() => load().finally(() => (reloading = false)), 1500);
      }
    }
  }
  setInterval(tick, 1000);

  function askToCancel(booking) {
    const title = booking.event.title;
    return booking.status === 'pending'
      ? confirmDialog({
          title: 'Cancel this reservation?',
          message: `Your held seats for "${title}" will be released for other guests.`,
          confirmLabel: 'Cancel reservation',
          cancelLabel: 'Keep it',
        })
      : confirmDialog({
          title: 'Cancel your booking?',
          message: `You will lose your spot at "${title}". This can't be undone.`,
          confirmLabel: 'Cancel booking',
          cancelLabel: 'Keep my booking',
        });
  }

  listEl.addEventListener('click', async (e) => {
    const button = e.target.closest('[data-action]');
    if (!button) return;
    const { action, id } = button.dataset;
    const booking = bookings.find((b) => b.id === Number(id));
    if (action === 'cancel' && !(await askToCancel(booking))) return;

    withLoading(button, async () => {
      try {
        await api(`/bookings/${id}/${action}`, { method: 'POST' });
        toast(action === 'confirm' ? "Booking confirmed. You're on the list!" : 'Booking cancelled.');
      } catch (error) {
        toast(error.message, 'error');
      }
      await load();
    });
  });

  load();
}

const user = requireLogin();
if (user?.role === 'admin') {
  window.location.replace('/admin.html'); 
} else if (user) {
  renderHeader('bookings');
  init();
}