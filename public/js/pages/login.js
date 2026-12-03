import { api, session } from '../api.js';
import { t } from '../i18n.js';
import { escapeHtml, getParam, icon, renderHeader, showFieldErrors, toast, withLoading } from '../ui.js';

function safeNext() {
  const next = getParam('next');
  return next && next.startsWith('/') && !next.startsWith('//') ? next : '/';
}

function init() {
  renderHeader('login');

  const form = document.querySelector('#auth-form');
  const tabs = document.querySelectorAll('[data-mode]');
  const submit = document.querySelector('#auth-submit');
  const alertBox = document.querySelector('#form-alert');
  const passwordInput = form.password;
  const togglePassword = document.querySelector('#toggle-password');
  let mode = getParam('mode') === 'register' ? 'register' : 'login';

  function setMode(newMode) {
    mode = newMode;
    tabs.forEach((tab) => tab.classList.toggle('active', tab.dataset.mode === mode));
    form.querySelectorAll('[data-only]').forEach((el) => (el.hidden = el.dataset.only !== mode));
    document.querySelector('#auth-title').textContent = t(`auth.${mode}.title`);
    document.querySelector('#auth-subtitle').textContent = t(`auth.${mode}.subtitle`);
    submit.innerHTML = `${t(`auth.${mode}.button`)} ${icon('arrowRight')}`;
    passwordInput.placeholder = t(`auth.${mode}.placeholder`);
    passwordInput.autocomplete = mode === 'login' ? 'current-password' : 'new-password';
    alertBox.innerHTML = '';
    showFieldErrors(form, []);
  }

  function renderToggle() {
    const visible = passwordInput.type === 'text';
    togglePassword.innerHTML = icon(visible ? 'eyeOff' : 'eye');
    togglePassword.setAttribute('aria-label', visible ? t('auth.hidePassword') : t('auth.showPassword'));
  }
  togglePassword.addEventListener('click', () => {
    passwordInput.type = passwordInput.type === 'password' ? 'text' : 'password';
    renderToggle();
    passwordInput.focus();
  });
  renderToggle();

  document.querySelector('#forgot').addEventListener('click', (e) => {
    e.preventDefault();
    toast(t('auth.forgotToast'), 'info');
  });

  tabs.forEach((tab) => tab.addEventListener('click', () => setMode(tab.dataset.mode)));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    alertBox.innerHTML = '';
    showFieldErrors(form, []);

    const body = { email: form.email.value, password: passwordInput.value };
    if (mode === 'register') body.name = form.name.value;

    withLoading(submit, async () => {
      try {
        const result = await api(`/auth/${mode}`, { method: 'POST', body });
        session.save(result);
        window.location.href = safeNext();
      } catch (error) {
        if (error.details.length) {
          showFieldErrors(form, error.details);
        } else {
          alertBox.innerHTML = `<div class="alert alert-error">${escapeHtml(error.message)}</div>`;
        }
      }
    });
  });

  setMode(mode);
}

if (session.getUser()) {
  window.location.replace(safeNext());
} else {
  init();
}