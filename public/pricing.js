(function () {
  'use strict';

  const grid = document.getElementById('plansGrid');
  const payments = (window.SITEGAP_CONFIG && window.SITEGAP_CONFIG.PAYMENTS) || {};

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function card(title, description, label, price) {
    const article = document.createElement('article');
    article.className = 'card';
    article.innerHTML =
      '<span class="eyebrow">' + escapeHtml(label) + '</span>' +
      '<h2 style="margin:0 0 8px;font-size:24px;">' + escapeHtml(title) + '</h2>' +
      '<p class="category">' + escapeHtml(description) + '</p>' +
      '<div style="font-size:34px;font-weight:800;letter-spacing:-.04em;margin:14px 0 18px;">'
        + escapeHtml(price) + '</div>' +
      '<div class="card-footer">' +
        '<span class="lock-note">Без абонплати</span>' +
        '<a class="btn" href="auth.html?next=pricing.html">Продовжити</a>' +
      '</div>';
    return article;
  }

  grid.textContent = '';

  const lifetime = payments.lifetime;
  if (lifetime && lifetime.enabled) {
    grid.appendChild(card(
      lifetime.label,
      lifetime.description || '',
      'Одна оплата',
      '€79'
    ));
  }

  const subscription = payments.subscription;
  if (subscription && subscription.enabled) {
    (subscription.plans || []).forEach(function (plan) {
      grid.appendChild(card(
        subscription.label + ' · ' + plan.label,
        'Скасування в будь-який момент.',
        'Підписка',
        plan.priceLabel || ''
      ));
    });
  }

  if (!grid.children.length) {
    grid.innerHTML = '<div class="empty">Тарифи тимчасово недоступні.</div>';
  }
})();
