import { api } from '../api.js';
import { t } from '../i18n.js';
import { CATEGORIES, escapeHtml, eventCard, icon, renderHeader } from '../ui.js';

renderHeader('events');

const PAGE_SIZE = 12;
const listEl = document.querySelector('#events');
const chipsEl = document.querySelector('#chips');
const paginationEl = document.querySelector('#pagination');
const searchEl = document.querySelector('#search');
const countEl = document.querySelector('#events-count');
const titleEl = document.querySelector('.section-head h2');

const params = new URLSearchParams(location.search);
const state = {
  search: params.get('search') ?? '',
  category: params.get('category') ?? '',
  page: Number(params.get('page')) || 1,
};
searchEl.value = state.search;

function syncUrl() {
  const query = new URLSearchParams();
  if (state.search) query.set('search', state.search);
  if (state.category) query.set('category', state.category);
  if (state.page > 1) query.set('page', state.page);
  history.replaceState(null, '', query.size ? `?${query}` : location.pathname);
}

function renderChips() {
  const chips = [['', t('events.all')], ...Object.entries(CATEGORIES).map(([key, c]) => [key, c.label])];
  chipsEl.innerHTML = chips
    .map(([key, label]) => `<button type="button" class="chip ${state.category === key ? 'active' : ''}" data-category="${key}">${label}</button>`)
    .join('');
}

function renderSkeletons() {
  listEl.innerHTML = Array.from({ length: 8 }, () => `
    <div class="card event-card skeleton-card" aria-hidden="true">
      <div class="event-cover skeleton"></div>
      <div class="card-body">
        <div class="skeleton skeleton-line" style="width: 70%; height: 18px"></div>
        <div class="skeleton skeleton-line" style="width: 55%"></div>
        <div class="skeleton skeleton-line" style="width: 40%"></div>
        <div class="skeleton" style="height: 40px; margin-top: 12px; border-radius: 10px"></div>
      </div>
    </div>`).join('');
}

function renderPagination({ page, totalPages }) {
  if (totalPages <= 1) {
    paginationEl.innerHTML = '';
    return;
  }
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
  paginationEl.innerHTML = `
    <button type="button" data-page="${page - 1}" ${page === 1 ? 'disabled' : ''} aria-label="${t('events.prevPage')}">${icon('arrowLeft')}</button>
    ${pages.map((p) => `<button type="button" data-page="${p}" class="${p === page ? 'active' : ''}" ${p === page ? 'aria-current="page"' : ''}>${p}</button>`).join('')}
    <button type="button" data-page="${page + 1}" ${page === totalPages ? 'disabled' : ''} aria-label="${t('events.nextPage')}">${icon('arrowRight')}</button>`;
}

const emptyBlock = (iconName, title, text) => `
  <div class="empty" style="grid-column: 1 / -1">
    <div class="empty-icon">${icon(iconName)}</div>
    <h2>${title}</h2>
    <p>${escapeHtml(text)}</p>
  </div>`;

async function loadEvents() {
  syncUrl();
  renderChips();
  renderSkeletons();
  titleEl.textContent = t('events.finding');
  countEl.textContent = t('events.loading');

  const query = new URLSearchParams({ page: state.page, limit: PAGE_SIZE });
  if (state.search) query.set('search', state.search);
  if (state.category) query.set('category', state.category);

  try {
    const { data, pagination } = await api(`/events?${query}`);
    titleEl.textContent = t('events.discover');
    countEl.textContent = t('events.count', { count: pagination.total });
    listEl.innerHTML = data.length
      ? data.map(eventCard).join('')
      : emptyBlock('search', t('events.emptyTitle'), t('events.emptyText'));
    renderPagination(pagination);
  } catch (error) {
    titleEl.textContent = t('events.discover');
    countEl.textContent = '';
    listEl.innerHTML = emptyBlock('alert', t('events.errorTitle'), error.message);
    paginationEl.innerHTML = '';
  }
}

let debounceTimer;
searchEl.addEventListener('input', () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    state.search = searchEl.value.trim();
    state.page = 1;
    loadEvents();
  }, 300);
});

chipsEl.addEventListener('click', (e) => {
  const chip = e.target.closest('[data-category]');
  if (!chip) return;
  state.category = chip.dataset.category;
  state.page = 1;
  loadEvents();
});

paginationEl.addEventListener('click', (e) => {
  const button = e.target.closest('[data-page]');
  if (!button || button.disabled) return;
  state.page = Number(button.dataset.page);
  loadEvents();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

loadEvents();