(function () {
  'use strict';

  const grid = document.getElementById('cardsGrid');
  const searchInput = document.getElementById('searchInput');
  const categorySelect = document.getElementById('categorySelect');
  const resetBtn = document.getElementById('resetBtn');
  const loader = document.getElementById('loader');
  const errorBox = document.getElementById('errorBox');
  const statsText = document.getElementById('statsText');

  const config = window.SITEGAP_CONFIG || { FREE_FIRST_N: 20 };
  const FREE_FIRST_N = Number(config.FREE_FIRST_N || 20);

  let timer = null;

  function escapeHtml(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showError(message) {
    errorBox.textContent = message;
    errorBox.hidden = false;
  }

  function renderCards(items) {
    grid.textContent = '';

    if (!items.length) {
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.textContent = 'Нічого не знайдено. Спробуйте інший запит або скиньте фільтри.';
      grid.appendChild(empty);
      return;
    }

    items.forEach(function (item) {
      const card = document.createElement('article');
      card.className = 'card';

      const head = document.createElement('div');
      head.className = 'card-head';

      const title = document.createElement('h3');
      title.textContent = item.title;

      const badge = document.createElement('span');
      badge.className = 'badge ' + (item.locked ? 'badge-locked' : 'badge-free');
      badge.textContent = item.locked ? '🔒 Платно' : '✓ Безкоштовно';

      head.appendChild(title);
      head.appendChild(badge);

      const category = document.createElement('div');
      category.className = 'category';
      category.textContent = item.category || 'Без категорії';

      const excerpt = document.createElement('p');
      excerpt.className = 'excerpt' + (item.locked ? ' excerpt-blurred' : '');
      excerpt.textContent = item.excerpt || '';

      const footer = document.createElement('div');
      footer.className = 'card-footer';

      if (item.locked) {
        const note = document.createElement('span');
        note.className = 'lock-note';
        note.textContent = 'Повний текст після оплати';

        const btn = document.createElement('a');
        btn.className = 'btn btn-outline btn-sm';
        btn.href = 'pricing.html';
        btn.textContent = 'Купити доступ';

        footer.appendChild(note);
        footer.appendChild(btn);
      } else {
        const note = document.createElement('span');
        note.className = 'lock-note';
        note.textContent = 'Повний запис доступний';

        const btn = document.createElement('a');
        btn.className = 'btn btn-sm';
        btn.href = 'record.html?slug=' + encodeURIComponent(item.slug || '');
        btn.textContent = 'Читати';

        footer.appendChild(note);
        footer.appendChild(btn);
      }

      card.appendChild(head);
      card.appendChild(category);
      card.appendChild(excerpt);
      card.appendChild(footer);
      grid.appendChild(card);
    });
  }

  async function loadRecords() {
    loader.hidden = false;
    errorBox.hidden = true;

    const params = new URLSearchParams({ limit: '100' });
    const q = String(searchInput.value || '').trim();
    const category = String(categorySelect.value || '');
    if (q) params.set('q', q);
    if (category) params.set('category', category);

    try {
      const response = await fetch('/api/records?' + params.toString(), {
        headers: { Accept: 'application/json' },
      });
      const data = await response.json().catch(function () { return {}; });

      if (!response.ok) {
        throw new Error(data.error || 'HTTP ' + response.status);
      }

      const items = Array.isArray(data.items) ? data.items : [];

      renderCards(items);

      statsText.textContent = 'Записів: ' + (data.total || items.length)
        + ' · безкоштовних: ' + Math.min(FREE_FIRST_N, data.total || 0)
        + ' · платних: ' + (data.lockedCount || 0);

      const categories = Array.from(new Set(items.map(function (i) { return i.category; }).filter(Boolean)));
      const current = categorySelect.value;
      categorySelect.textContent = '';
      const all = document.createElement('option');
      all.value = '';
      all.textContent = 'Усі';
      categorySelect.appendChild(all);
      categories.forEach(function (name) {
        const option = document.createElement('option');
        option.value = name;
        option.textContent = name;
        categorySelect.appendChild(option);
      });
      categorySelect.value = categories.indexOf(current) >= 0 ? current : '';
    } catch (error) {
      statsText.textContent = 'Помилка завантаження';
      showError(error && error.message ? error.message : 'Не вдалося завантажити каталог.');
      grid.textContent = '';
      const empty = document.createElement('div');
      empty.className = 'empty';
      empty.textContent = 'Спробуйте оновити сторінку пізніше.';
      grid.appendChild(empty);
    } finally {
      loader.hidden = true;
    }
  }

  searchInput.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(loadRecords, 300);
  });

  categorySelect.addEventListener('change', loadRecords);
  resetBtn.addEventListener('click', function () {
    searchInput.value = '';
    categorySelect.value = '';
    loadRecords();
  });

  loadRecords();
})();
