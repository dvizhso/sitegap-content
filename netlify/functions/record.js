const HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Content-Type': 'application/json; charset=utf-8',
};

function respond(statusCode, body) {
  return { statusCode, headers: HEADERS, body: JSON.stringify(body) };
}

function getBearer(event) {
  const raw = String((event.headers && (event.headers.authorization || event.headers.Authorization)) || '');
  const match = /^Bearer\s+(.+)$/i.exec(raw);
  return match ? match[1].trim() : '';
}

async function supabaseFetch(url, key, path, token) {
  const headers = {
    apikey: key,
    Accept: 'application/json',
  };
  if (token) headers.Authorization = 'Bearer ' + token;
  else headers.Authorization = 'Bearer ' + key;

  const res = await fetch(url.replace(/\/+$/, '') + path, { headers });
  const text = await res.text();
  if (!res.ok) throw new Error('Supabase HTTP ' + res.status + ': ' + text.slice(0, 160));
  return text ? JSON.parse(text) : null;
}

function hasAccess(entitlements) {
  if (!Array.isArray(entitlements)) return false;
  const now = Date.now();
  return entitlements.some(function (row) {
    if (row.type === 'lifetime') return true;
    if (row.type === 'subscription') {
      if (!row.expires_at) return true;
      const until = new Date(row.expires_at).getTime();
      return Number.isFinite(until) ? until > now : true;
    }
    return false;
  });
}

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: HEADERS, body: '' };
  }
  if (event.httpMethod !== 'GET') {
    return respond(405, { error: 'Method not allowed' });
  }

  const url = new URL(event.rawUrl || 'https://sitegap.local' + event.path);
  const slug = String(url.searchParams.get('slug') || '').trim().slice(0, 120);
  if (!slug) return respond(400, { error: 'Не вказано slug.' });

  const supabaseUrl = String(process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  const serviceKey = String(
    process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  ).trim();
  const publishableKey = String(
    process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || serviceKey
  ).trim();

  if (!supabaseUrl || !serviceKey) {
    return respond(500, { error: 'SUPABASE_URL або SUPABASE_SECRET_KEY не задано.' });
  }

  const freeFirst = Math.max(0, Number(process.env.FREE_FIRST_N || 20));

  try {
    const rows = await supabaseFetch(
      supabaseUrl,
      serviceKey,
      '/rest/v1/records?select=id,slug,title,excerpt,content,category,is_free,sort&order=sort.asc,id.asc&limit=1000'
    );

    const list = Array.isArray(rows) ? rows : [];
    const index = list.findIndex(function (row) { return row.slug === slug; });
    if (index < 0) return respond(404, { error: 'Запис не знайдено.' });

    const row = list[index];
    const isFree = row.is_free === true || index < freeFirst;

    const base = {
      id: row.id,
      slug: row.slug,
      title: row.title,
      category: row.category || '',
    };

    if (isFree) {
      return respond(200, Object.assign(base, {
        locked: false,
        excerpt: row.excerpt || '',
        content: row.content || '',
      }));
    }

    const token = getBearer(event);
    let entitled = false;

    if (token) {
      try {
        const user = await supabaseFetch(supabaseUrl, publishableKey, '/auth/v1/user', token);
        const userId = user && user.id;
        if (userId) {
          const rights = await supabaseFetch(
            supabaseUrl,
            serviceKey,
            '/rest/v1/entitlements?select=type,expires_at&user_id=eq.' + encodeURIComponent(userId)
          );
          entitled = hasAccess(rights);
        }
      } catch (error) {
        // Невалідний токен не дає доступу, але не ламає відповідь.
        entitled = false;
      }
    }

    if (entitled) {
      return respond(200, Object.assign(base, {
        locked: false,
        excerpt: row.excerpt || '',
        content: row.content || '',
      }));
    }

    return respond(200, Object.assign(base, {
      locked: true,
      excerpt: String(row.excerpt || '').slice(0, 180),
    }));
  } catch (error) {
    return respond(502, { error: String(error && error.message ? error.message : error) });
  }
}
