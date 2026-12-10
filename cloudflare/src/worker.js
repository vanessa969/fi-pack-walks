// Fi Pack Walks on Cloudflare: serves the page from ./public and saves sign-ups.
// Sign-ups go to D1 first, then are relayed to the Apps Script web app, which writes the Google Sheet
// and sends the confirmation email. GET /api/sync re-sends any rows the relay missed.
import WALK_IDS from './walk-ids.json';

const LEAD_IDS = ['buddy', 'request'];
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
const clean = (v, max = 200) => String(v ?? '').trim().slice(0, max);

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === '/api/signup' && request.method === 'POST') return signup(request, env, ctx);
    if (url.pathname === '/api/sync' && request.method === 'POST') {
      if (request.headers.get('x-relay-secret') !== env.RELAY_SECRET) return json({ ok: false }, 401);
      return json(await syncPending(env));
    }
    const res = await env.ASSETS.fetch(request);
    const h = new Headers(res.headers);
    h.set('X-Robots-Tag', 'noindex'); // keep it out of search until launch
    return new Response(res.body, { status: res.status, headers: h });
  },
  // Every 5 minutes: re-send any sign-up that hasn't reached the Google Sheet yet (safe to repeat; the sheet skips duplicates).
  async scheduled(event, env, ctx) {
    ctx.waitUntil(syncPending(env));
  },
};

async function signup(request, env, ctx) {
  let d;
  try { d = await request.json(); } catch { return json({ ok: false, error: 'Something went wrong. Please try again.' }, 400); }
  if (clean(d.website)) return json({ ok: true }); // honeypot

  const walkId = clean(d.walkId, 40);
  const lead = LEAD_IDS.includes(walkId);
  const first = clean(d.firstName, 60), last = clean(d.lastName, 60), email = clean(d.email, 120).toLowerCase();
  const userCity = clean(d.userCity, 80), zip = clean(d.zip, 10), signature = clean(d.signature, 120);

  if (!lead && !WALK_IDS.includes(walkId)) return json({ ok: false, error: 'Please pick a walk.' });
  if (!first) return json({ ok: false, error: 'Please add your first name.' });
  if (!lead && !last) return json({ ok: false, error: 'Please add your last name.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ ok: false, error: 'Please enter a valid email address.' });
  if (lead && (!userCity || !/^\d{5}$/.test(zip))) return json({ ok: false, error: 'Please add your city and 5-digit ZIP code.' });
  if (!lead && d.waiver !== true) return json({ ok: false, error: 'Please read and accept the waiver to join a walk.' });
  if (!lead && !signature) return json({ ok: false, error: 'Please type your full name to sign the waiver.' });

  const type = lead ? (walkId === 'buddy' ? 'Buddy walk' : 'Walk request') : 'Walk sign-up';
  const r = await env.DB.prepare(`INSERT OR IGNORE INTO signups
    (type, walk_id, first_name, last_name, email, phone, dog_names, dog_count, has_fi, heard, user_city, zip,
     wants_to_host, waiver_accepted, waiver_signature, waiver_version, media_consent)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(
    type, walkId, first, last, email, clean(d.phone, 30), clean(d.dogNames, 120), clean(d.dogCount, 5),
    clean(d.hasFi, 20), clean(d.heard, 60), lead ? userCity : '', lead ? zip : '', d.host === true ? 1 : 0,
    lead ? 0 : 1, lead ? '' : signature, lead ? '' : env.WAIVER_VERSION, d.media === true ? 1 : 0).run();

  if (!r.meta.changes) return json({ ok: true, duplicate: true });
  const id = r.meta.last_row_id;
  ctx.waitUntil(relay(env, id, { ...d, walkId, firstName: first, lastName: last, email, userCity, zip, signature, optIn: true }));
  return json({ ok: true });
}

async function relay(env, id, signup) {
  if (!env.SHEET_RELAY_URL || !env.RELAY_SECRET) return;
  let result;
  try {
    const res = await fetch(env.SHEET_RELAY_URL, { method: 'POST', redirect: 'follow',
      headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ secret: env.RELAY_SECRET, signup }) });
    result = await res.text();
  } catch (e) { result = 'error: ' + e.message; }
  const ok = /"ok":\s*true/.test(result);
  await env.DB.prepare('UPDATE signups SET sheet_synced = ?, sheet_result = ? WHERE id = ?').bind(ok ? 1 : 0, result.slice(0, 300), id).run();
}

async function syncPending(env) {
  const { results } = await env.DB.prepare("SELECT * FROM signups WHERE sheet_synced = 0 AND created_at > datetime('now', '-3 days') ORDER BY id LIMIT 10").all();
  for (const r of results) {
    await relay(env, r.id, { walkId: r.walk_id, firstName: r.first_name, lastName: r.last_name, email: r.email, phone: r.phone,
      dogNames: r.dog_names, dogCount: r.dog_count, hasFi: r.has_fi, heard: r.heard, userCity: r.user_city, zip: r.zip,
      host: !!r.wants_to_host, waiver: !!r.waiver_accepted, signature: r.waiver_signature, media: !!r.media_consent, optIn: true });
  }
  return { ok: true, tried: results.length };
}
