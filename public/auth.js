(function () {
  'use strict';

  const card = document.getElementById('authCard');
  const logoutBtn = document.getElementById('logoutBtn');
  const params = new URLSearchParams(location.search);
  const next = String(params.get('next') || 'index.html');

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showError(message) {
    const box = document.getElementById('authError');
    if (!box) return;
    box.textContent = message;
    box.hidden = false;
  }

  function renderForm() {
    card.innerHTML =
      '<div class="card-head"><h2 style="margin:0;font-size:20px;">Вхід або реєстрація</h2>'
      + '<span class="badge badge-free">Supabase Auth</span></div>'
      + '<div class="field" style="margin-top:18px;"><span>Email</span>'
      + '<input type="email" id="authEmail" placeholder="you@example.com" autocomplete="email"></div>'
      + '<div class="field" style="margin-top:12px;"><span>Пароль</span>'
      + '<input type="password" id="authPassword" placeholder="мінімум 6 символів" autocomplete="current-password"></div>'
      + '<div class="error-box" id="authError" hidden></div>'
      + '<div class="card-footer" style="margin-top:20px;">'
      + '<button class="btn btn-outline btn-sm" id="signupBtn" type="button">Створити акаунт</button>'
      + '<button class="btn btn-sm" id="loginBtn" type="button">Увійти</button>'
      + '</div>'
      + '<p class="lock-note" style="margin-top:16px;">Після входу ви зможете відкривати платні записи, якщо маєте доступ.</p>';

    document.getElementById('loginBtn').addEventListener('click', login);
    document.getElementById('signupBtn').addEventListener('click', signup);

    if (localStorage.getItem('sitegap_access_token')) {
      logoutBtn.style.display = 'block';
    }
  }

  async function getConfig() {
    const res = await fetch('/api/public-config');
    const data = await res.json().catch(function () { return {}; });
    if (!res.ok || !data.supabaseUrl || !data.publishableKey) {
      throw new Error(data.error || 'Не налаштовано SUPABASE_PUBLISHABLE_KEY у Netlify Environment.');
    }
    return data;
  }

  function credentials() {
    const email = String(document.getElementById('authEmail').value || '').trim();
    const password = String(document.getElementById('authPassword').value || '');
    if (!email || password.length < 6) {
      showError('Вкажіть email і пароль від 6 символів.');
      return null;
    }
    return { email: email, password: password };
  }

  async function authRequest(path, body, config) {
    const res = await fetch(config.supabaseUrl.replace(/\/+$/, '') + path, {
      method: 'POST',
      headers: {
        apikey: config.publishableKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    const text = await res.text();
    let data; try { data = text ? JSON.parse(text) : null; } catch { data = null; }
    if (!res.ok) {
      throw new Error((data && (data.msg || data.message || data.error_description)) || 'HTTP ' + res.status);
    }
    return data;
  }

  async function login() {
    const values = credentials();
    if (!values) return;
    try {
      const config = await getConfig();
      const data = await authRequest('/auth/v1/token?grant_type=password', values, config);
      localStorage.setItem('sitegap_access_token', data.access_token || '');
      localStorage.setItem('sitegap_user_email', values.email);
      location.href = next;
    } catch (error) {
      showError(error.message || 'Не вдалося увійти.');
    }
  }

  async function signup() {
    const values = credentials();
    if (!values) return;
    try {
      const config = await getConfig();
      const data = await authRequest('/auth/v1/signup', values, config);
      if (data && data.access_token) {
        localStorage.setItem('sitegap_access_token', data.access_token);
        localStorage.setItem('sitegap_user_email', values.email);
        location.href = next;
        return;
      }
      showError('Акаунт створено. Перевірте email для підтвердження, потім увійдіть.');
    } catch (error) {
      showError(error.message || 'Не вдалося створити акаунт.');
    }
  }

  logoutBtn.addEventListener('click', function () {
    localStorage.removeItem('sitegap_access_token');
    localStorage.removeItem('sitegap_user_email');
    logoutBtn.style.display = 'none';
    card.scrollIntoView({ behavior: 'smooth' });
  });

  renderForm();
})();
