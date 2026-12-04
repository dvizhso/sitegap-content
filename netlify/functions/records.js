// Серверная функция каталога SiteGap Content.
// Использует прямой REST-запрос к Supabase PostgREST — без npm-зависимостей
// и без требования Node 22 (нет Realtime/WebSocket).

const HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Content-Type': 'application/json; charset=utf-8',
};

function respond(statusCode, body) {
  return { statusCode, headers: HEADERS, body: JSON.stringify(body) };
}

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: HEADERS, body: '' };
  }
  if (event.httpMethod !== 'GET') {
    return respond(405, { error: 'Method not allowed' });
  }

  const url = new URL(event.rawUrl || 'https://sitegap.local' + event.path);
  const q = String(url.searchParams.get('q') || '').trim().slice(0, 80);
  const category = String(url.searchParams.get('category') || '').trim().slice(0, 80);
  const limit = Math.max(1, Math.min(100, Number(url.searchParams.get('limit')) || 20));
  const offset = Math.max(0, Number(url.searchParams.get('offset')) || 0);

  const supabaseUrl = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = String(
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  ).trim();

  if (!supabaseUrl || !key) {
    return respond(500, { error: 'SUPABASE_URL або SUPABASE_SECRET_KEY не задано в Netlify Environment.' });
  }

  const params = new URLSearchParams({
    select: 'id,slug,title,excerpt,content,category,is_free,sort',
    order: 'sort.asc,id.asc',
    limit: '1000',
  });
  if (q) params.set('title', 'ilike.*' + q + '*');
  if (category) params.set('category', 'eq.' + category);

  let rows;
  try {
    const res = await fetch(supabaseUrl + '/rest/v1/records?' + params.toString(), {
      headers: {
        apikey: key,
        Authorization: 'Bearer ' + key,
        Accept: 'application/json',
      },
    });
    const text = await res.text();
    if (!res.ok) {
      return respond(502, { error: 'Supabase REST HTTP ' + res.status + ': ' + text.slice(0, 200) });
    }
    rows = JSON.parse(text);
  } catch (error) {
    return respond(502, { error: 'Supabase запит: ' + String(error && error.message || error) });
  }

  const freeFirst = Math.max(0, Number(process.env.FREE_FIRST_N || 20));

  const items = (Array.isArray(rows) ? rows : []).map(function (row, index) {
    const base = {
      id: row.id,
      slug: row.slug,
      title: row.title,
      category: row.category || '',
      sort: row.sort || 0,
    };

    const isFree = row.is_free === true || index < freeFirst;

    if (isFree) {
      return Object.assign(base, {
        locked: false,
        excerpt: row.excerpt || '',
        content: row.content || '',
      });
    }

    // Платная запись: только заголовок и короткий тизер.
    // content НЕ уходит в ответе — доступ проверяется на сервере.
    return Object.assign(base, {
      locked: true,
      excerpt: String(row.excerpt || '').slice(0, 180),
    });
  });

  return respond(200, {
    items: items.slice(offset, offset + limit),
    total: items.length,
    freeFirst: freeFirst,
    lockedCount: items.filter(function (item) { return item.locked; }).length,
  });
}
