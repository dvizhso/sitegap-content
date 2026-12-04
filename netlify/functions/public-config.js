const HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Content-Type': 'application/json; charset=utf-8',
};

export async function handler() {
  return {
    statusCode: 200,
    headers: HEADERS,
    body: JSON.stringify({
      supabaseUrl: process.env.SUPABASE_URL || '',
      publishableKey: process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || '',
      freeFirst: Math.max(0, Number(process.env.FREE_FIRST_N || 20)),
    }),
  };
}
