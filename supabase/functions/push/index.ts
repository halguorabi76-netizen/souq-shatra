// Phone notifications with Web Push (RFC 8030, 8188, 8291, 8292): no paid service, no outside account.
// GET  → the public key a browser needs before it can subscribe.
// POST → called only by the database trigger, with the shared secret, for one row of account_notifications.
const origins = new Set(['https://halguorabi76-netizen.github.io', 'https://souq-shatra.halguorabi76.workers.dev', 'http://localhost', 'https://localhost']);
const enc = new TextEncoder();
export const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64 = (text) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const join = (...parts) => { const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { out.set(p, at); at += p.length; } return out; };
function sameText(a, b) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; }
// Only the browsers' own notification services, so a saved address can never point this function elsewhere.
export function pushHost(endpoint) {
 try {
  const u = new URL(endpoint);
  return u.protocol === 'https:' && !u.port && !u.username && (/^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com)$/.test(u.hostname) || /\.(push\.apple\.com|notify\.windows\.com|push\.services\.mozilla\.com)$/.test(u.hostname)) ? u.origin : null;
 } catch { return null; }
}
async function hkdf(salt, ikm, info, length) {
 const key = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
 return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8));
}
// The message is encrypted for that one phone: the notification service cannot read it.
export async function encrypt(p256dh, auth, text) {
 const theirs = unb64(p256dh), secret = unb64(auth), salt = crypto.getRandomValues(new Uint8Array(16));
 const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
 const mine = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey));
 const peer = await crypto.subtle.importKey('raw', theirs, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
 const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: peer }, pair.privateKey, 256));
 const ikm = await hkdf(secret, shared, join(enc.encode('WebPush: info\0'), theirs, mine), 32);
 const key = await crypto.subtle.importKey('raw', await hkdf(salt, ikm, enc.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
 const nonce = await hkdf(salt, ikm, enc.encode('Content-Encoding: nonce\0'), 12);
 const body = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, key, join(enc.encode(text), new Uint8Array([2]))));
 return join(salt, new Uint8Array([0, 0, 16, 0, mine.length]), mine, body);
}
export async function vapid(audience, publicKey, privateJwk, subject) {
 const part = o => b64(enc.encode(JSON.stringify(o)));
 const data = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part({ aud: audience, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject });
 const key = await crypto.subtle.importKey('jwk', privateJwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
 return 'vapid t=' + data + '.' + b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(data))) + ', k=' + publicKey;
}
// Where a tap on the notification goes: the conversation, or the notifications list.
export function target(row) {
 const chat = /^chat:((?:used|order|store|driver):[0-9a-f-]{36}:[0-9a-f-]{36})$/i.exec(row.event_key || '');
 return chat ? './?chat=' + encodeURIComponent(chat[1]) : './?notices=1';
}
export function createHandler({ url, serviceKey, site = 'https://souq-shatra.halguorabi76.workers.dev', fetcher = fetch }) {
 const service = { apikey: serviceKey, Authorization: 'Bearer ' + serviceKey, 'Content-Type': 'application/json' };
 const call = async (method, path, body) => {
  const r = await fetcher(url + '/rest/v1/' + path, { method, headers: service, ...(body ? { body: JSON.stringify(body) } : {}) });
  if (!r.ok) throw new Error(method + ' ' + path.split('?')[0] + ' ' + r.status);
  return method === 'DELETE' ? null : r.json();
 };
 const config = async () => {
  const saved = await call('POST', 'rpc/push_config', {});
  if (saved?.public_key) return saved;
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const pub = b64(await crypto.subtle.exportKey('raw', pair.publicKey)), jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
  return call('POST', 'rpc/push_config_keys', { p_public: pub, p_private: { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y, d: jwk.d } });
 };
 return async (req) => {
  const origin = req.headers.get('Origin'), headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', Vary: 'Origin', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'GET, OPTIONS' };
  if (origin && origins.has(origin)) headers['Access-Control-Allow-Origin'] = origin;
  const reply = (body, status = 200) => new Response(JSON.stringify(body), { status, headers });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  try {
   if (req.method === 'GET') return reply({ key: (await config()).public_key });
   if (req.method !== 'POST') return reply({ code: 'method_not_allowed' }, 405);
   const cfg = await config();
   if (!cfg.hook_secret || !sameText(req.headers.get('x-push-secret') || '', cfg.hook_secret)) return reply({ code: 'forbidden' }, 403);
   const { id } = await req.json();
   if (!/^[0-9a-f-]{36}$/i.test(id || '')) return reply({ code: 'invalid' }, 400);
   const [row] = await call('GET', 'account_notifications?select=recipient_id,event_key,title,body,read_at&id=eq.' + id);
   if (!row || row.read_at) return reply({ sent: 0 });
   const phones = await call('GET', 'push_subscriptions?select=id,endpoint,p256dh,auth&user_id=eq.' + row.recipient_id);
   const message = JSON.stringify({ title: row.title, body: row.body, tag: row.event_key, url: target(row) });
   const results = await Promise.all(phones.map(async (phone) => {
    const audience = pushHost(phone.endpoint);
    if (!audience) { await call('DELETE', 'push_subscriptions?id=eq.' + phone.id); return false; }
    const r = await fetcher(phone.endpoint, { method: 'POST', headers: { TTL: '86400', Urgency: 'high', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Authorization: await vapid(audience, cfg.public_key, cfg.private_jwk, site) }, body: await encrypt(phone.p256dh, phone.auth, message) }).catch(() => null);
    // The person removed the site or turned notifications off: forget that phone.
    if (r && (r.status === 404 || r.status === 410)) await call('DELETE', 'push_subscriptions?id=eq.' + phone.id);
    return !!r?.ok;
   }));
   return reply({ sent: results.filter(Boolean).length });
  } catch (error) { console.log(JSON.stringify({ failed: String(error?.message || error).slice(0, 80) })); return reply({ code: 'temporarily_unavailable' }, 503); }
 };
}
if (typeof Deno !== 'undefined') Deno.serve(createHandler({ url: Deno.env.get('SUPABASE_URL'), serviceKey: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') }));
