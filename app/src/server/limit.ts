/** A plain guard against someone hammering the server: so many notes per address in ten minutes. Kept in memory only. */
const WINDOW = 10 * 60 * 1000;
const seen = new Map<string, { count: number; until: number }>();

export const tooMany = (request: Request, now = Date.now()) => {
  const max = Number(process.env.PALLOW_LIMIT ?? 40);
  const from = request.headers.get('x-forwarded-for')?.split(',')[0].trim();
  // Without an address everyone would share one limit, so there is none.
  if (!from) return false;
  if (seen.size > 5000) for (const [key, s] of seen) if (s.until < now) seen.delete(key);
  const s = seen.get(from);
  if (!s || s.until < now) {
    seen.set(from, { count: 1, until: now + WINDOW });
    return false;
  }
  s.count += 1;
  return s.count > max;
};
