import { api, session } from '../api.js';
import {
  category, coverIcon, coverStyle, emptyState, escapeHtml, formatDateLong, getParam, icon,
  isLowOnSeats, renderHeader, toast, withLoading,
} from '../ui.js';

renderHeader('events');
const MAX_SEATS = 10;
const GOOD_TO_KNOW = ['All ages welcome', 'Free entry – no payment needed', 'Cancel anytime before the event starts'];
const content = document.querySelector('#event-content');
const eventId = getParam('id');

function renderNotFound(message = 'This event does not exist or was removed.') {
  content.innerHTML = emptyState({ title: 'Event not found', text: message });
}

const paragraphs = (text) =>
  (text || 'No description yet.')
    .split(/\n\s*\n/)
    .map((p) => `<p>${escapeHtml(p.trim())}</p>`)
    .join('');

function organizerBox(event) {
  const booked = event.totalSeats - event.availableSeats;
  const percent = Math.round((booked / event.totalSeats) * 100);
  return `
    <aside class="card booking-box">
      <h2>Organizer tools</h2>
      <p class="seats-available">${booked} of ${event.totalSeats} seats booked</p>
      <div class="seats ${event.availableSeats === 0 ? 'low' : ''}"><div class="seats-bar"><span style="width: ${percent}%"></span></div></div>
      <hr class="divider" />
      <a class="btn btn-primary btn-block" href="/admin.html?edit=${event.id}">${icon('grid')} Edit event</a>
      <p class="hold-sub">Organizer accounts manage events. Guests book seats from their own accounts.</p>
    </aside>`;
}

function bookingBox(event) {
  const user = session.getUser();
  if (user?.role === 'admin') return organizerBox(event);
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
        <h2>About this event</h2>
        <div class="description">${paragraphs(event.description)}</div>
        <h3>Good to know</h3>
        <ul class="bullets">${GOOD_TO_KNOW.map((item) => `<li>${item}</li>`).join('')}</ul>
      </section>
      ${bookingBox(event)}
    </div>`;

  // Licznik miejsc (− 1 +)
  const max = Math.min(MAX_SEATS, event.availableSeats);
  let seats = 1;
  const output = content.querySelector('#seats');
  const minus = content.querySelector('#minus');
  const plus = content.querySelector('#plus');
  const update = () => {
    output.textContent = seats;
    minus.disabled = seats <= 1;
    plus.disabled = seats >= max;
    // animacja "podskoku" liczby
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
        toast(`${seats} seat${seats > 1 ? 's' : ''} reserved! Confirm within 10 minutes.`);
        setTimeout(() => (window.location.href = '/bookings.html'), 900);
      } catch (error) {
        toast(error.message, 'error');
        if (error.status === 401) {
          setTimeout(() => (window.location.href = `/login.html?next=${encodeURIComponent(location.pathname + location.search)}`), 900);
        } else {
          load();
        }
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