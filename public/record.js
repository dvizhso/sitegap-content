(function () {
  'use strict';

  const card = document.getElementById('recordCard');
  const params = new URLSearchParams(location.search);
  const slug = String(params.get('slug') || '');

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function render(data) {
    const badge = data.locked
      ? '<span class="badge badge-locked">🔒 Платно</span>'
      : '<span class="badge badge-free">✓ Доступний</span>';

    const body = data.locked
      ? '<p class="excerpt excerpt-blurred">' + escapeHtml(data.excerpt) + '</p>' +
        '<p class="lock-note">Повний текст доступний після оплати.</p>' +
        '<a class="btn" href="pricing.html" style="margin-top:16px;">Відкрити повний доступ</a>'
      : '<p class="lock-note">' + escapeHtml(data.excerpt) + '</p>' +
        '<div class="excerpt" style="white-space:pre-wrap;margin-top:16px;">' + escapeHtml(data.content) + '</div>';

    card.innerHTML =
      '<div class="card-head"><h1 style="font-size:26px;">' + escapeHtml(data.title) + '</h1>' + badge + '</div>' +
      '<div class="category">' + escapeHtml(data.category || 'Без категорії') + '</div>' +
      body;
  }

  async function load() {
    if (!slug) {
      card.innerHTML = '<div class="error-box">Не вказано запис.</div>';
      return;
    }

    const token = String(localStorage.getItem('sitegap_access_token') || '');
    const headers = { Accept: 'application/json' };
    if (token) headers.Authorization = 'Bearer ' + token;

    try {
      const response = await fetch('/api/record?slug=' + encodeURIComponent(slug), { headers });
      const data = await response.json().catch(function () { return {}; });
      if (!response.ok) throw new Error(data.error || 'HTTP ' + response.status);
      render(data);
      document.title = data.title + ' — SiteGap Content';
    } catch (error) {
      card.innerHTML = '<div class="error-box">' + escapeHtml(error.message || 'Помилка завантаження') + '</div>';
    }
  }

  load();
})();
