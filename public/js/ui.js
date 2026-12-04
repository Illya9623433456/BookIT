import { session } from './api.js';
import { applyTranslations, getLang, locale, setLang, t } from './i18n.js';

const CATEGORY_STYLES = {
  music: { icon: 'music', gradients: ['#7c3aed, #4f46e5', '#db2777, #7c3aed'] },
  tech: { icon: 'code', gradients: ['#2563eb, #06b6d4', '#475569, #94a3b8'] },
  workshop: { icon: 'cap', gradients: ['#f97362, #f6c177', '#be4b8c, #f4a3a8'] },
  sport: { icon: 'globe', gradients: ['#059669, #5eead4'] },
  other: { icon: 'sparkles', gradients: ['#64748b, #a5b4fc'] },
};

export const CATEGORIES = Object.fromEntries(
  Object.entries(CATEGORY_STYLES).map(([key, style]) => [
    key,
    { ...style, label: t(`categories.${key}.label`), tagline: t(`categories.${key}.tagline`) },
  ])
);

export const category = (key) => CATEGORIES[key] ?? CATEGORIES.other;

const ICON_PATHS = {
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  pin: '<path d="M12 22s-8-6.5-8-12a8 8 0 0 1 16 0c0 5.5-8 12-8 12z"/><circle cx="12" cy="10" r="3"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  arrowLeft: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
  arrowRight: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  ticket: '<path d="M3 9a3 3 0 0 0 0 6v3a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3a3 3 0 0 0 0-6V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z"/><path d="M13 5v2M13 17v2M13 11v2"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24M1 1l22 22"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  music: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  code: '<path d="m16 18 6-6-6-6M8 6l-6 6 6 6M14 4l-4 16"/>',
  cap: '<path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2.5 9 2.5 12 0v-5"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 4 10 15 15 0 0 1-4 10 15 15 0 0 1-4-10 15 15 0 0 1 4-10z"/>',
  sparkles: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 3v4M17 5h4"/>',
};

export const icon = (name) =>
  `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICON_PATHS[name] ?? ''}</svg>`;

export const coverStyle = (event) => {
  const { gradients } = category(event.category);
  const variant = Math.floor((Math.max(1, event.id) - 1) / 3) % gradients.length;
  const gradient = `linear-gradient(120deg, ${gradients[variant]})`;
  if (!event.imageUrl) return `background: ${gradient}`;
  const shade = 'linear-gradient(180deg, rgba(15, 23, 42, 0.35), rgba(15, 23, 42, 0) 45%, rgba(15, 23, 42, 0.25))';
  return `background: ${shade}, url('${event.imageUrl}') center / cover no-repeat, ${gradient}`;
};

export const coverIcon = (key) =>
  `<svg class="cover-icon" viewBox="0 0 24 24" aria-hidden="true">${ICON_PATHS[category(key).icon]}</svg>`;

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
}

const dateFormatter = new Intl.DateTimeFormat(locale(), { weekday: 'short', month: 'short', day: 'numeric' });
const dateYearFormatter = new Intl.DateTimeFormat(locale(), { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
const longDateFormatter = new Intl.DateTimeFormat(locale(), { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
const shortDayFormatter = new Intl.DateTimeFormat(locale(), { month: 'short', day: 'numeric' });
const timeFormatter = new Intl.DateTimeFormat(locale(), { hour: 'numeric', minute: '2-digit' });

export const formatDate = (iso) => {
  const date = new Date(iso);
  const day = date.getFullYear() === new Date().getFullYear() ? dateFormatter : dateYearFormatter;
  return `${day.format(date)} · ${timeFormatter.format(date)}`;
};

export const formatDateLong = (iso) => `${longDateFormatter.format(new Date(iso))} · ${timeFormatter.format(new Date(iso))}`;

export const formatShortDay = (iso) => shortDayFormatter.format(new Date(iso));

export const getParam = (name) => new URLSearchParams(window.location.search).get(name);

export const isLowOnSeats = (event) =>
  event.availableSeats > 0 && (event.availableSeats <= 12 || event.availableSeats / event.totalSeats <= 0.25);

export function eventCard(event, index = 0) {
  const cat = category(event.category);
  const soldOut = event.availableSeats === 0;
  const leftPercent = Math.round((event.availableSeats / event.totalSeats) * 100);
  const low = isLowOnSeats(event);
  const url = `/event.html?id=${event.id}`;

  return `
    <article class="card event-card" style="--i: ${index}">
      <a href="${url}" class="event-cover ${event.imageUrl ? 'has-photo' : ''}" style="${coverStyle(event)}" aria-label="${escapeHtml(event.title)}">
        <span class="cover-tag">${cat.label}</span>
        ${event.imageUrl ? '' : coverIcon(event.category)}
      </a>
      <div class="card-body">
        <h3><a href="${url}">${escapeHtml(event.title)}</a></h3>
        <p class="meta">${icon('calendar')} ${formatDate(event.startsAt)}</p>
        <p class="meta">${icon('pin')} ${escapeHtml(event.location)}</p>
        <div class="seats ${low ? 'low' : ''}">
          <span class="seats-text">${soldOut ? t('card.noSeats') : t('card.seatsLeft', { count: event.availableSeats, total: event.totalSeats })}</span>
          <div class="seats-bar" role="progressbar" aria-valuenow="${leftPercent}" aria-valuemin="0" aria-valuemax="100" aria-label="${t('card.seatsAria')}">
            <span style="width: ${leftPercent}%"></span>
          </div>
        </div>
        ${
          soldOut
            ? `<button class="btn btn-soldout btn-block" disabled>${t('card.soldOut')}</button>`
            : `<a class="btn btn-primary btn-block" href="${url}">${t('card.book')}</a>`
        }
      </div>
    </article>`;
}

export function emptyState({ title, text, actionLabel = t('common.browseEvents'), actionHref = '/', iconName = 'ticket' }) {
  return `
    <div class="empty card">
      <div class="empty-icon">${icon(iconName)}</div>
      <h2>${escapeHtml(title)}</h2>
      <p>${escapeHtml(text)}</p>
      ${actionHref ? `<a class="btn btn-primary btn-sm" href="${actionHref}">${escapeHtml(actionLabel)} ${icon('arrowRight')}</a>` : ''}
    </div>`;
}

const THEME_KEY = 'bookit_theme';

function currentTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function toggleTheme() {
  const next = currentTheme() === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = next;
  localStorage.setItem(THEME_KEY, next);
  renderThemeButton();

  const button = document.querySelector('[data-theme-toggle]');
  button.classList.remove('spin');
  void button.offsetWidth;
  button.classList.add('spin');
}

function renderThemeButton() {
  const button = document.querySelector('[data-theme-toggle]');
  if (!button) return;
  const dark = currentTheme() === 'dark';
  button.innerHTML = icon(dark ? 'sun' : 'moon');
  button.setAttribute('aria-label', dark ? t('theme.toLight') : t('theme.toDark'));
}

export function renderHeader(activePage) {
  const user = session.getUser();
  const isAdmin = user?.role === 'admin';
  const link = (href, page, label) =>
    `<a href="${href}" class="${activePage === page ? 'active' : ''}">${label}</a>`;

  const links = [
    link('/', 'events', t('nav.explore')),
    user && !isAdmin ? link('/bookings.html', 'bookings', t('nav.bookings')) : '',
    isAdmin ? link('/admin.html', 'admin', t('nav.manage')) : '',
  ].filter(Boolean);

  const accountMenu = user
    ? `<div class="account">
         <button class="btn btn-outline btn-sm account-btn" type="button" aria-haspopup="true" aria-expanded="false">
           ${icon('user')} ${isAdmin ? t('nav.admin') : t('nav.myAccount')}
         </button>
         <div class="account-menu" role="menu" hidden>
           <div class="account-head">
             <span class="avatar" aria-hidden="true">${escapeHtml(user.name.charAt(0).toUpperCase())}</span>
             <div>
               <strong>${escapeHtml(user.name)}</strong>
               <span>${escapeHtml(user.email ?? '')}</span>
             </div>
           </div>
           <a href="/" role="menuitem">${icon('search')} ${t('nav.explore')}</a>
           ${
             isAdmin
               ? `<a href="/admin.html" role="menuitem">${icon('grid')} ${t('nav.manage')}</a>`
               : `<a href="/bookings.html" role="menuitem">${icon('ticket')} ${t('nav.bookings')}</a>`
           }
           <button type="button" role="menuitem" data-logout>${icon('logout')} ${t('nav.logout')}</button>
         </div>
       </div>`
    : `<a class="btn btn-outline btn-sm" href="/login.html?next=${encodeURIComponent(location.pathname + location.search)}">${t('nav.login')}</a>`;

  const header = document.createElement('header');
  header.className = 'site-header';
  header.innerHTML = `
    <div class="container header-inner">
      <a href="/" class="logo">
        <span class="logo-mark"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${ICON_PATHS.ticket}</svg></span>
        BookIt
      </a>
      <nav class="main-nav" aria-label="${t('nav.main')}">${links.join('')}</nav>
      <div class="header-actions">
        <button class="lang-btn" type="button" data-lang-toggle aria-label="${t('lang.switch')}">
          ${icon('globe')}<span>${getLang().toUpperCase()}</span>
        </button>
        <button class="icon-btn" type="button" data-theme-toggle></button>
        ${accountMenu}
      </div>
    </div>`;
  document.body.prepend(header);

  renderThemeButton();
  header.querySelector('[data-theme-toggle]').addEventListener('click', toggleTheme);
  header.querySelector('[data-lang-toggle]').addEventListener('click', () => setLang(getLang() === 'pl' ? 'en' : 'pl'));

  const accountBtn = header.querySelector('.account-btn');
  const menu = header.querySelector('.account-menu');
  if (accountBtn) {
    const setOpen = (open) => {
      menu.hidden = !open;
      accountBtn.setAttribute('aria-expanded', String(open));
    };
    accountBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setOpen(menu.hidden);
    });
    document.addEventListener('click', (e) => {
      if (!menu.hidden && !menu.contains(e.target)) setOpen(false);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') setOpen(false);
    });
  }

  header.querySelector('[data-logout]')?.addEventListener('click', () => {
    session.clear();
    window.location.href = '/';
  });

  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const footer = document.createElement('footer');
  footer.className = 'site-footer';
  footer.innerHTML = `
    <div class="container footer-inner">
      <span>BookIt © ${new Date().getFullYear()} <span class="dot">·</span> ${t('footer.tagline')}</span>
      <nav class="footer-links" aria-label="Footer">
        <a href="/api/docs">${t('footer.api')}</a><span class="dot">·</span><a href="#">${t('footer.help')}</a><span class="dot">·</span><a href="#">${t('footer.privacy')}</a><span class="dot">·</span><a href="#">${t('footer.terms')}</a>
      </nav>
    </div>`;
  document.body.append(footer);
  applyTranslations();
}

export function requireLogin({ role } = {}) {
  const user = session.getUser();
  if (!user) {
    window.location.href = `/login.html?next=${encodeURIComponent(location.pathname + location.search)}`;
    return null;
  }
  if (role && user.role !== role) {
    window.location.href = '/';
    return null;
  }
  return user;
}

const TOAST_ICONS = { success: 'check', error: 'alert', info: 'info' };

export function toast(message, type = 'success') {
  let stack = document.querySelector('.toast-stack');
  if (!stack) {
    stack = document.createElement('div');
    stack.className = 'toast-stack';
    stack.setAttribute('role', 'status');
    document.body.append(stack);
  }
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.innerHTML = `${icon(TOAST_ICONS[type] ?? 'info')}<span>${escapeHtml(message)}</span>`;
  stack.append(el);
  setTimeout(() => {
    el.classList.add('leaving');
    el.addEventListener('animationend', () => el.remove(), { once: true });
    setTimeout(() => el.remove(), 400);
  }, 3500);
}

export function showFieldErrors(form, details = []) {
  form.querySelectorAll('.field').forEach((field) => field.classList.remove('has-error'));
  form.querySelectorAll('.field-error').forEach((el) => el.remove());
  for (const { field, message } of details) {
    const input = form.querySelector(`[name="${field}"]`);
    const wrapper = input?.closest('.field');
    if (!wrapper) continue;
    wrapper.classList.add('has-error');
    wrapper.insertAdjacentHTML('beforeend', `<span class="field-error">${escapeHtml(message)}</span>`);
  }
}

export async function withLoading(button, fn) {
  button.classList.add('loading');
  button.disabled = true;
  try {
    return await fn();
  } finally {
    button.classList.remove('loading');
    button.disabled = false;
  }
}

export function confirmDialog({ title, message, confirmLabel = t('common.confirm'), cancelLabel = t('common.goBack'), danger = true }) {
  return new Promise((resolve) => {
    const dialog = document.createElement('dialog');
    dialog.className = 'confirm-dialog';
    dialog.innerHTML = `
      <div class="confirm-icon ${danger ? 'danger' : ''}">${icon('alert')}</div>
      <h2>${escapeHtml(title)}</h2>
      <p>${escapeHtml(message)}</p>
      <div class="confirm-actions">
        <button type="button" class="btn btn-outline" data-answer="no">${escapeHtml(cancelLabel)}</button>
        <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-answer="yes">${escapeHtml(confirmLabel)}</button>
      </div>`;
    document.body.append(dialog);

    const close = (answer) => {
      dialog.close();
      dialog.remove();
      resolve(answer);
    };
    dialog.addEventListener('click', (e) => {
      const button = e.target.closest('[data-answer]');
      if (button) close(button.dataset.answer === 'yes');
      else if (e.target === dialog) close(false);
    });
    dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      close(false);
    });

    dialog.showModal();
    dialog.querySelector('[data-answer="no"]').focus();
  });
}