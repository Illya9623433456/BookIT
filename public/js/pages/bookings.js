import { api } from '../api.js';
import { t } from '../i18n.js';
import {
  confirmDialog, emptyState, escapeHtml, formatDate, formatShortDay, icon, renderHeader, requireLogin, toast, withLoading,
} from '../ui.js';

const isActive = (booking) => ['pending', 'confirmed'].includes(booking.status);
const isUpcoming = (booking) => isActive(booking) && new Date(booking.event.startsAt) > new Date();
const bookingRef = (id) => `#BK-${1000 + id}`;
const statusLabel = (status) => t(`bookings.status.${status}`);

function formatCountdown(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = String(Math.floor(total / 60)).padStart(2, '0');
  const seconds = String(total % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

function bookingActions(booking) {
  const similar = `/?category=${encodeURIComponent(booking.event.category)}`;
  switch (booking.status) {
    case 'pending': {
      const timer = `<span class="countdown" data-expires="${booking.expiresAt}">--:--</span>`;
      return `
        <p class="booking-note danger">${icon('clock')} <span>${t('bookings.leftToConfirm', { time: timer })}</span></p>
        <button class="btn btn-primary btn-block" data-action="confirm" data-id="${booking.id}">${t('bookings.confirm')}</button>
        <button class="link-btn" data-action="cancel" data-id="${booking.id}">${t('bookings.cancelReservation')}</button>`;
    }
    case 'confirmed':
      return `
        <p class="booking-note">${icon('check')} ${t('bookings.onList')}</p>
        <button class="btn btn-outline btn-block" data-action="cancel" data-id="${booking.id}">${t('bookings.cancelBooking')}</button>`;
    default:
      return `
        <p class="booking-note">${t(`bookings.${booking.status}On`, { date: formatShortDay(booking.updatedAt) })}</p>
        <a class="btn btn-outline btn-block" href="${similar}">${t('bookings.similar')}</a>`;
  }
}

function bookingItem(booking, index = 0) {
  const fromWaitlist = booking.fromWaitlist ? `<span class="badge badge-waitlist">${t('waitlist.fromBadge')}</span>` : '';
  return `
    <article class="card booking-item ${isActive(booking) ? '' : 'inactive'}" style="--i: ${index}">
      <div class="booking-info">
        <div class="badge-row"><span class="badge badge-${booking.status}">${statusLabel(booking.status)}</span>${fromWaitlist}</div>
        <h3><a href="/event.html?id=${booking.event.id}">${escapeHtml(booking.event.title)}</a></h3>
        <p class="meta">${icon('calendar')} ${formatDate(booking.event.startsAt)}</p>
        <p class="meta">${icon('pin')} ${escapeHtml(booking.event.location)}</p>
        <p class="booking-ref">${t('bookings.seatsRef', { count: booking.seats, ref: bookingRef(booking.id) })}</p>
      </div>
      <div class="booking-side">${bookingActions(booking)}</div>
    </article>`;
}

function waitlistItem(entry, index = 0) {
  return `
    <article class="card booking-item waitlist-item" style="--i: ${index}">
      <div class="booking-info">
        <div class="badge-row"><span class="badge badge-waitlist">${t('waitlist.badge')}</span></div>
        <h3><a href="/event.html?id=${entry.event.id}">${escapeHtml(entry.event.title)}</a></h3>
        <p class="meta">${icon('calendar')} ${formatDate(entry.event.startsAt)}</p>
        <p class="meta">${icon('pin')} ${escapeHtml(entry.event.location)}</p>
        <p class="booking-ref">${t('waitlist.positionShort', { position: entry.position, count: entry.seats })}</p>
      </div>
      <div class="booking-side">
        <p class="booking-note">${icon('users')} ${t('waitlist.autoNote')}</p>
        <button class="btn btn-outline btn-block" data-leave="${entry.eventId}">${t('waitlist.leave')}</button>
      </div>
    </article>`;
}

function init() {
  const listEl = document.querySelector('#bookings');
  const filterButtons = document.querySelectorAll('[data-filter]');
  let bookings = [];
  let waitlist = [];
  let filter = 'all';

  function render() {
    const visible = filter === 'upcoming' ? bookings.filter(isUpcoming) : bookings;
    const waitlistHtml = waitlist.length
      ? `<h2 class="list-heading">${t('waitlist.heading')}</h2>${waitlist.map(waitlistItem).join('')}
         <h2 class="list-heading">${t('waitlist.bookingsHeading')}</h2>`
      : '';
    if (bookings.length === 0 && waitlist.length) {
      listEl.innerHTML = waitlistHtml.replace(/<h2 class="list-heading">[^<]*<\/h2>$/, '');
      return;
    }
    if (bookings.length === 0) {
      listEl.innerHTML = emptyState({ title: t('bookings.emptyTitle'), text: t('bookings.emptyText') });
      return;
    }
    if (visible.length === 0) {
      listEl.innerHTML = waitlistHtml + emptyState({
        title: t('bookings.noUpcomingTitle'),
        text: t('bookings.noUpcomingText'),
        iconName: 'calendar',
      });
      return;
    }
    listEl.innerHTML = waitlistHtml + visible.map(bookingItem).join('');
    tick();
  }

  async function load() {
    try {
      [bookings, waitlist] = await Promise.all([api('/bookings/me'), api('/waitlist/me')]);
      render();
    } catch (error) {
      listEl.innerHTML = emptyState({ title: t('bookings.loadError'), text: error.message, iconName: 'alert', actionHref: '' });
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
    const key = booking.status === 'pending' ? 'bookings.cancelPending' : 'bookings.cancelConfirmed';
    return confirmDialog({
      title: t(`${key}.title`),
      message: t(`${key}.message`, { title: booking.event.title }),
      confirmLabel: t(`${key}.confirm`),
      cancelLabel: t(`${key}.cancel`),
    });
  }

  listEl.addEventListener('click', async (e) => {
    const leaveButton = e.target.closest('[data-leave]');
    if (leaveButton) {
      const entry = waitlist.find((w) => w.eventId === Number(leaveButton.dataset.leave));
      const confirmed = await confirmDialog({
        title: t('waitlist.leaveDialog.title'),
        message: t('waitlist.leaveDialog.message', { title: entry?.event.title ?? '' }),
        confirmLabel: t('waitlist.leaveDialog.confirm'),
        cancelLabel: t('waitlist.leaveDialog.cancel'),
      });
      if (!confirmed) return;
      await withLoading(leaveButton, async () => {
        try {
          await api(`/events/${leaveButton.dataset.leave}/waitlist`, { method: 'DELETE' });
          toast(t('waitlist.left'));
        } catch (error) {
          toast(error.message, 'error');
        }
        await load();
      });
      return;
    }

    const button = e.target.closest('[data-action]');
    if (!button) return;
    const { action, id } = button.dataset;
    const booking = bookings.find((b) => b.id === Number(id));
    if (action === 'cancel' && !(await askToCancel(booking))) return;

    withLoading(button, async () => {
      try {
        await api(`/bookings/${id}/${action}`, { method: 'POST' });
        toast(action === 'confirm' ? t('bookings.confirmedToast') : t('bookings.cancelledToast'));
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