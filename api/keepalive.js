// ============================================================
// GET /api/keepalive — run once a day by the Vercel cron in vercel.json.
// Free Supabase projects pause after about a week without traffic, and a
// project left paused too long can't be restored. When that happens sync
// stops and every device silently keeps its own copy. One tiny read a day
// keeps the project active. It returns only a status, never any data.
// Env vars: SUPABASE_URL, SUPABASE_ANON_KEY (the same ones /api/config uses).
// ============================================================
export default async function handler(req, res) {
  const url = process.env.SUPABASE_URL || '';
  const key = process.env.SUPABASE_ANON_KEY || '';
  res.setHeader('Cache-Control', 'no-store');
  if (!url || !key) return res.status(200).json({ ok: false, reason: 'SUPABASE_URL / SUPABASE_ANON_KEY not set' });
  try {
    const r = await fetch(url.replace(/\/+$/, '') + '/rest/v1/app_state?select=key&limit=1', {
      headers: { apikey: key, Authorization: 'Bearer ' + key },
    });
    return res.status(r.ok ? 200 : 502).json({ ok: r.ok, status: r.status });
  } catch (e) {
    return res.status(502).json({ ok: false, reason: 'unreachable' });
  }
}
