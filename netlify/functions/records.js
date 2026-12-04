import { createClient } from '@supabase/supabase-js';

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

  const supabaseUrl = process.env.SUPABASE_URL;
  // Supabase теперь выдаёт secret key вида sb_secret_...;
  // старый service_role тоже продолжает работать.
  const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) {
    return respond(500, { error: 'SUPABASE_URL або SUPABASE_SECRET_KEY не задано.' });
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let query = supabase
    .from('records')
    .select('id, slug, title, excerpt, content, category, is_free, sort')
    .order('sort', { ascending: true })
    .order('id', { ascending: true })
    .limit(1000);

  if (q) query = query.ilike('title', '%' + q + '%');
  if (category) query = query.eq('category', category);

  const { data, error } = await query;

  if (error) {
    return respond(502, { error: 'Supabase: ' + error.message });
  }

  const freeFirst = Math.max(0, Number(process.env.FREE_FIRST_N || 20));

  const items = (data || []).map(function (row, index) {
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

    // Платная запись: наружу только заголовок и короткий тизер.
    // Поле content НЕ попадает в ответ — проверка доступа на сервере.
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
