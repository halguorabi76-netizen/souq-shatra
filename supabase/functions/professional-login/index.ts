// Credentials are verified by Supabase Auth; lookup never exposes account emails.
const origins = new Set(['https://halguorabi76-netizen.github.io', 'https://souq-shatra.halguorabi76.workers.dev', 'http://localhost', 'https://localhost', 'capacitor://localhost']);
// The visitor's own internet address as the network in front of this function saw it, never as the visitor wrote it.
export const clientIp = req => {
 const ip = req.headers.get('cf-connecting-ip')?.trim() || req.headers.get('x-real-ip')?.trim() || req.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown';
 // One home or phone owns a whole block of the long (IPv6) addresses: count the block, not each address.
 return ip.includes(':') ? ip.split(':').slice(0, 4).join(':') : ip;
};
export function createHandler({ url, anonKey, serviceKey, fetcher = fetch, hash = async value => {
 const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
 return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
} }) {
 const service = { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey };
 const owns = async (path) => { const r = await fetcher(url + '/rest/v1/' + path, { headers: service }); if (!r.ok) throw new Error('lookup'); return (await r.json()).length > 0; };
 // A seller, driver or admin account; customers choosing «زبون» never land in one of these.
 const professional = async (id) => await owns('profiles?select=id&role=eq.admin&id=eq.' + id) || await owns('stores?select=id&limit=1&owner_id=eq.' + id) || await owns('delivery_workers?select=user_id&limit=1&user_id=eq.' + id) || await owns('driver_profiles?select=user_id&limit=1&user_id=eq.' + id);
 return async req => {
  const origin = req.headers.get('Origin');
  const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Vary': 'Origin',
   'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
  if (origin && origins.has(origin)) headers['Access-Control-Allow-Origin'] = origin;
  const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers });
  if (origin && !origins.has(origin)) return reply({ code: 'forbidden' }, 403);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (req.method !== 'POST') return reply({ code: 'method_not_allowed' }, 405);
  try {
   const text = await req.text();
   if (text.length > 4096) return reply({ code: 'invalid_credentials' }, 400);
   const body = JSON.parse(text), username = typeof body.username === 'string' ? body.username.trim().replace(/^@/, '').toLowerCase() : '';
   // Phone number + password, for customers, sellers and delivery workers alike.
   if (typeof body.phone === 'string') {
    if (!/^[0-9+\s-]{10,18}$/.test(body.phone) || !['buyer', 'seller', 'driver'].includes(body.role) || typeof body.password !== 'string' || body.password.length < 6 || body.password.length > 1024) return reply({ code: 'invalid_credentials' }, 400);
    const clientKey = await hash(clientIp(req));
    const lookup = await fetcher(url + '/rest/v1/rpc/prepare_phone_login', { method: 'POST', headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_phone: body.phone, p_role: body.role, p_client_key: clientKey }) });
    if (!lookup.ok) return reply({ code: 'temporarily_unavailable' }, 503);
    const found = await lookup.json();
    if (found.limited) return reply({ code: 'rate_limited' }, 429);
    // Unknown numbers still cost one Auth check, so both failures look the same.
    const emails = Array.isArray(found.emails) && found.emails.length ? found.emails.slice(0, 3) : ['missing-' + crypto.randomUUID() + '@example.invalid'];
    // The chosen account type decides which account opens, so one number may keep a customer
    // account and a seller or driver account even with the same password.
    let professionalOnly = false;
    for (const email of emails) {
     const auth = await fetcher(url + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: body.password }) });
     if (auth.status === 429) return reply({ code: 'rate_limited' }, 429);
     if (!auth.ok) continue;
     const session = await auth.json();
     if (body.role === 'buyer' && session.user?.id && await professional(session.user.id)) { professionalOnly = true; continue; }
     if (found.emails?.includes(email) && session.access_token && session.refresh_token) return reply({ access_token: session.access_token, refresh_token: session.refresh_token });
    }
    return reply({ code: professionalOnly ? 'professional_account' : 'invalid_credentials' }, 401);
   }
   if (!/^[a-z][a-z0-9_]{2,29}$/.test(username) || !['seller', 'driver'].includes(body.role) || typeof body.password !== 'string' || body.password.length < 6 || body.password.length > 1024) return reply({ code: 'invalid_credentials' }, 400);
   const clientKey = await hash(clientIp(req));
   const lookup = await fetcher(url + '/rest/v1/rpc/prepare_professional_login', { method: 'POST', headers: { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_username: username, p_role: body.role, p_client_key: clientKey }) });
   if (!lookup.ok) return reply({ code: 'temporarily_unavailable' }, 503);
   const account = await lookup.json();
   if (account.limited) return reply({ code: 'rate_limited' }, 429);
   // Perform Auth verification for unknown names too; return one generic failure.
   const email = account.email || 'missing-' + crypto.randomUUID() + '@example.invalid';
   const auth = await fetcher(url + '/auth/v1/token?grant_type=password', { method: 'POST', headers: { apikey: anonKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password: body.password }) });
   if (!auth.ok) return reply({ code: auth.status === 429 ? 'rate_limited' : 'invalid_credentials' }, auth.status === 429 ? 429 : 401);
   const session = await auth.json();
   if (!account.email || !session.access_token || !session.refresh_token) return reply({ code: 'invalid_credentials' }, 401);
   return reply({ access_token: session.access_token, refresh_token: session.refresh_token });
  } catch { return reply({ code: 'temporarily_unavailable' }, 503); }
 };
}
if (typeof Deno !== 'undefined') Deno.serve(createHandler({url:Deno.env.get('SUPABASE_URL'),anonKey:Deno.env.get('SUPABASE_ANON_KEY'),serviceKey:Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}));
