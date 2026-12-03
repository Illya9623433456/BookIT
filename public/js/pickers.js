import { locale, t } from './i18n.js';
import { icon } from './ui.js';

const pad = (n) => String(n).padStart(2, '0');
const toKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

const monthFormatter = new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric' });
const dateLabelFormatter = new Intl.DateTimeFormat(locale(), { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
const timeLabelFormatter = new Intl.DateTimeFormat(locale(), { hour: 'numeric', minute: '2-digit' });
const WEEKDAYS = t('picker.weekdays');
const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

function popover(root, onOpen) {
  const trigger = root.querySelector('.picker-trigger');
  const panel = root.querySelector('.picker-panel');

  const close = () => {
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
  };
  const open = () => {
    document.dispatchEvent(new CustomEvent('picker:open', { detail: root }));
    onOpen();
    panel.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
  };

  trigger.addEventListener('click', () => (panel.hidden ? open() : close()));
  document.addEventListener('picker:open', (e) => e.detail !== root && close());
  document.addEventListener('click', (e) => {
    if (!panel.hidden && !e.composedPath().includes(root)) close();
  });
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) {
      e.stopPropagation();
      close();
      trigger.focus();
    }
  });

  return { trigger, panel, close };
}

function setInputValue(input, value) {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

export function datePicker(root) {
  const input = root.querySelector('input[type="hidden"]');
  let view = startOfDay(new Date());

  const { trigger, panel, close } = popover(root, () => {
    const base = input.value ? fromKey(input.value) : new Date();
    view = new Date(base.getFullYear(), base.getMonth(), 1);
    renderPanel();
  });

  function renderTrigger() {
    trigger.innerHTML = input.value
      ? `<span>${dateLabelFormatter.format(fromKey(input.value))}</span>${icon('calendar')}`
      : `<span class="placeholder">${t('picker.pickDate')}</span>${icon('calendar')}`;
  }

  function renderPanel() {
    const today = startOfDay(new Date());
    const first = new Date(view.getFullYear(), view.getMonth(), 1);
    const offset = (first.getDay() + 6) % 7;
    const days = Array.from({ length: 42 }, (_, i) => new Date(first.getFullYear(), first.getMonth(), 1 - offset + i));
    const canGoBack = first > new Date(today.getFullYear(), today.getMonth(), 1);

    panel.innerHTML = `
      <div class="cal-head">
        <button type="button" class="cal-nav" data-nav="-1" aria-label="${t('picker.prevMonth')}" ${canGoBack ? '' : 'disabled'}>${icon('arrowLeft')}</button>
        <strong>${capitalize(monthFormatter.format(first))}</strong>
        <button type="button" class="cal-nav" data-nav="1" aria-label="${t('picker.nextMonth')}">${icon('arrowRight')}</button>
      </div>
      <div class="cal-grid">
        ${WEEKDAYS.map((d) => `<span class="cal-weekday">${d}</span>`).join('')}
        ${days
          .map((d) => {
            const key = toKey(d);
            const classes = ['cal-day'];
            if (d.getMonth() !== first.getMonth()) classes.push('outside');
            if (key === toKey(today)) classes.push('today');
            if (key === input.value) classes.push('selected');
            return `<button type="button" class="${classes.join(' ')}" data-day="${key}" ${d < today ? 'disabled' : ''}
                      aria-label="${dateLabelFormatter.format(d)}">${d.getDate()}</button>`;
          })
          .join('')}
      </div>
      <div class="cal-foot">
        <button type="button" class="link-btn" data-quick="clear">${t('picker.clear')}</button>
        <button type="button" class="link-btn" data-quick="today">${t('picker.today')}</button>
      </div>`;
  }

  panel.addEventListener('click', (e) => {
    const nav = e.target.closest('[data-nav]');
    const day = e.target.closest('[data-day]');
    const quick = e.target.closest('[data-quick]');
    if (nav) {
      view = new Date(view.getFullYear(), view.getMonth() + Number(nav.dataset.nav), 1);
      renderPanel();
      return;
    }
    if (day) setInputValue(input, day.dataset.day);
    else if (quick) setInputValue(input, quick.dataset.quick === 'today' ? toKey(new Date()) : '');
    else return;
    renderTrigger();
    close();
    trigger.focus();
  });

  renderTrigger();
  return { refresh: renderTrigger };
}

export function timePicker(root, { step = 15 } = {}) {
  const input = root.querySelector('input[type="hidden"]');
  const times = Array.from({ length: (24 * 60) / step }, (_, i) => {
    const minutes = i * step;
    return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
  });
  const label = (value) => {
    const [h, m] = value.split(':').map(Number);
    return timeLabelFormatter.format(new Date(2000, 0, 1, h, m));
  };

  const { trigger, panel, close } = popover(root, () => {
    panel.innerHTML = `<div class="time-list" role="listbox">
      ${times.map((time) => `<button type="button" class="time-option ${time === input.value ? 'selected' : ''}" data-time="${time}">${label(time)}</button>`).join('')}
    </div>`;
    requestAnimationFrame(() => {
      const list = panel.querySelector('.time-list');
      const selected = list.querySelector('.selected') ?? list.querySelector('[data-time="19:00"]');
      if (selected) list.scrollTop = selected.offsetTop - list.clientHeight / 2 + selected.offsetHeight / 2;
    });
  });

  function renderTrigger() {
    trigger.innerHTML = input.value
      ? `<span>${label(input.value)}</span>${icon('clock')}`
      : `<span class="placeholder">${t('picker.pickTime')}</span>${icon('clock')}`;
  }

  panel.addEventListener('click', (e) => {
    const option = e.target.closest('[data-time]');
    if (!option) return;
    setInputValue(input, option.dataset.time);
    renderTrigger();
    close();
    trigger.focus();
  });

  renderTrigger();
  return { refresh: renderTrigger };
}