import { api, session } from '../api.js';
import { t } from '../i18n.js';
import {
  category, coverIcon, coverStyle, emptyState, escapeHtml, formatDateLong, getParam, icon,
  isLowOnSeats, renderHeader, toast, withLoading,
} from '../ui.js';

renderHeader('events');

const MAX_SEATS = 10;

const content = document.querySelector('#event-content');
const eventId = getParam('id');

function renderNotFound(message = t('event.notFoundText')) {
  content.innerHTML = emptyState({ title: t('event.notFoundTitle'), text: message });
}

const paragraphs = (text) =>
  (text || t('event.noDescription'))
    .split(/\n\s*\n/)
    .map((p) => `<p>${escapeHtml(p.trim())}</p>`)
    .join('');

const loginUrl = () => `/login.html?next=${encodeURIComponent(location.pathname + location.search)}`;

function organizerBox(event) {
  const booked = event.totalSeats - event.availableSeats;
  const percent = Math.round((booked / event.totalSeats) * 100);
  return `
    <aside class="card booking-box">
      <h2>${t('organizer.title')}</h2>
      <p class="seats-available">${t('organizer.booked', { booked, total: event.totalSeats })}</p>
      <div class="seats ${event.availableSeats === 0 ? 'low' : ''}"><div class="seats-bar"><span style="width: ${percent}%"></span></div></div>
      <hr class="divider" />
      <a class="btn btn-primary btn-block" href="/admin.html?edit=${event.id}">${icon('grid')} ${t('organizer.edit')}</a>
      <a class="btn btn-outline btn-block organizer-guests" href="/admin.html?guests=${event.id}">${icon('users')} ${t('organizer.guests')}</a>
      <p class="hold-sub">${t('organizer.note')}</p>
    </aside>`;
}

function bookingBox(event) {
  const user = session.getUser();
  if (user?.role === 'admin') return organizerBox(event);
  const started = new Date(event.startsAt) <= new Date();
  const soldOut = event.availableSeats === 0;
  const max = Math.min(MAX_SEATS, event.availableSeats);
  const canPick = !started && !soldOut;

  let badge = '';
  if (started) badge = `<span class="badge badge-muted">${t('booking.started')}</span>`;
  else if (soldOut) badge = `<span class="badge badge-muted">${t('booking.soldOut')}</span>`;
  else if (isLowOnSeats(event)) badge = `<span class="badge badge-hot">${t('booking.onlyLeft', { count: event.availableSeats })}</span>`;

  let action;
  if (!canPick) action = `<button class="btn btn-soldout btn-block" disabled>${started ? t('booking.closed') : t('booking.soldOut')}</button>`;
  else if (!user) action = `<a class="btn btn-primary btn-block" href="${loginUrl()}">${t('booking.loginToBook')} ${icon('arrowRight')}</a>`;
  else action = `<button class="btn btn-primary btn-block" id="reserve">${t('booking.reserve')} ${icon('arrowRight')}</button>`;

  return `
    <aside class="card booking-box">
      <h2>${t('booking.title')}</h2>
      ${badge}
      ${
        canPick
          ? `<p class="field-label">${t('booking.seats')}</p>
             <div class="counter">
               <button type="button" id="minus" aria-label="${t('booking.fewer')}">−</button>
               <output id="seats" aria-live="polite">1</output>
               <button type="button" id="plus" aria-label="${t('booking.more')}" ${max <= 1 ? 'disabled' : ''}>+</button>
             </div>`
          : ''
      }
      <p class="seats-available">${t('booking.available', { available: event.availableSeats, total: event.totalSeats })}</p>
      <hr class="divider" />
      <div class="total-row"><span>${t('booking.total')}</span><strong>${t('booking.free')}</strong></div>
      ${action}
      <p class="hold-note">${icon('clock')} ${t('booking.hold')}</p>
      <p class="hold-sub">${t('booking.holdSub')}</p>
    </aside>`;
}

function render(event) {
  const cat = category(event.category);
  document.title = `${event.title} – BookIt`;
  content.innerHTML = `
    <article class="card event-hero">
      <div class="details-cover" style="${coverStyle(event)}">
        <span class="cover-tag">${cat.label}</span>
        ${coverIcon(event.category)}
      </div>
      <div class="event-hero-body">
        <span class="tag">${cat.label}</span>
        <h1>${escapeHtml(event.title)}</h1>
        <p class="tagline">${escapeHtml(cat.tagline)}</p>
      </div>
    </article>

    <div class="details-layout">
      <section class="card details-card">
        <p class="meta">${icon('calendar')} ${formatDateLong(event.startsAt)}</p>
        <p class="meta">${icon('pin')} ${escapeHtml(event.location)}</p>
        <hr class="divider" />
        <h2>${t('event.about')}</h2>
        <div class="description">${paragraphs(event.description)}</div>
        <h3>${t('event.goodToKnow')}</h3>
        <ul class="bullets">${t('event.goodToKnowItems').map((item) => `<li>${item}</li>`).join('')}</ul>
      </section>
      ${bookingBox(event)}
    </div>`;

  const max = Math.min(MAX_SEATS, event.availableSeats);
  let seats = 1;
  const output = content.querySelector('#seats');
  const minus = content.querySelector('#minus');
  const plus = content.querySelector('#plus');
  const update = () => {
    output.textContent = seats;
    minus.disabled = seats <= 1;
    plus.disabled = seats >= max;
    output.classList.remove('bump');
    void output.offsetWidth;
    output.classList.add('bump');
  };
  if (output) {
    minus.disabled = true;
    minus.addEventListener('click', () => { seats = Math.max(1, seats - 1); update(); });
    plus.addEventListener('click', () => { seats = Math.min(max, seats + 1); update(); });
  }

  content.querySelector('#reserve')?.addEventListener('click', (e) =>
    withLoading(e.currentTarget, async () => {
      try {
        await api('/bookings', { method: 'POST', body: { eventId: event.id, seats } });
        toast(t('booking.reserved', { count: seats }));
        setTimeout(() => (window.location.href = '/bookings.html'), 900);
      } catch (error) {
        toast(error.message, 'error');
        if (error.status === 401) setTimeout(() => (window.location.href = loginUrl()), 900);
        else load();
      }
    })
  );
}

async function load() {
  if (!eventId) return renderNotFound();
  try {
    render(await api(`/events/${encodeURIComponent(eventId)}`));
  } catch (error) {
    renderNotFound(error.status === 404 ? undefined : error.message);
  }
}

load();