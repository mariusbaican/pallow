/* Saves the email addresses of people who want to hear when Pallow is out. Every other address on the site is a plain file. */

const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>".]{2,}$/;
const say = (status, headers) => new Response(null, { status, headers });

const join = async (request, env) => {
  if (request.method !== 'POST') return say(405, { Allow: 'POST' });
  // Browsers don't let other websites send this type here, so nobody can sign people up from elsewhere.
  if (!request.headers.get('Content-Type')?.startsWith('application/json')) return say(415);
  if (!(Number(request.headers.get('Content-Length') ?? NaN) <= 1000)) return say(413);
  const { success } = await env.TRIES.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'unknown' });
  if (!success) return say(429);
  const sent = await request.json().catch(() => null);
  const email = typeof sent?.email === 'string' ? sent.email.trim().toLowerCase() : '';
  if (email.length > 254 || !EMAIL.test(email)) return say(400);
  // Someone who is already on the list gets the same answer, so it can't be used to find out who is.
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS waiting (email TEXT PRIMARY KEY, added TEXT NOT NULL)'),
    env.DB.prepare('INSERT INTO waiting (email, added) VALUES (?, ?) ON CONFLICT DO NOTHING').bind(email, new Date().toISOString().slice(0, 10)),
  ]);
  return say(204);
};

export default {
  fetch: (request, env) => (new URL(request.url).pathname === '/api/join' ? join(request, env) : env.ASSETS.fetch(request)),
};
