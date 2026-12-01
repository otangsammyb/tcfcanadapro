/**
 * Tiny Supabase keep-alive worker (~40 lines, zero dependencies).
 * Queries a lightweight public table so Supabase registers real DB activity every few days.
 * Works directly via Node 18+ / GitHub Actions (`node keep-alive.mjs`) or Cloudflare Workers.
 */
const SUPABASE_URL = 'https://gxcvosxnqneadcrkegzq.supabase.co';
const SUPABASE_KEY = 'sb_publishable_Jzba85Xz72A5Ofa3jVX0jA_CN-w3ASo';

export async function pingSupabase(env = {}) {
  const url = `${env.SUPABASE_URL || SUPABASE_URL}/rest/v1/site_settings?select=key&limit=1`;
  const key = env.SUPABASE_KEY || SUPABASE_KEY;

  const res = await fetch(url, {
    method: 'GET',
    headers: { apikey: key, Authorization: `Bearer ${key}` }
  });

  if (!res.ok) {
    throw new Error(`Supabase ping failed: HTTP ${res.status} ${await res.text()}`);
  }
  const rows = await res.json();
  console.log(`[${new Date().toISOString()}] Supabase alive (rows=${rows.length})`);
  return rows;
}

// Optional Cloudflare Workers entry points (Cron Trigger or HTTP check)
export default {
  async scheduled(_event, env) {
    await pingSupabase(env);
  },
  async fetch(_req, env) {
    await pingSupabase(env);
    return new Response('OK', { status: 200 });
  }
};

// Direct execution under Node 18+ / GitHub Actions
if (typeof process !== 'undefined' && process.argv?.[1]?.endsWith('keep-alive.mjs')) {
  pingSupabase(process.env).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
