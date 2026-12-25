import { tooMany } from '@/server/limit';
import { SortError, sortNote } from '@/server/sort';
import { readRequest } from '@/utils/contract';

const headers = { 'Cache-Control': 'no-store' };

/** Takes one note, returns what's worth keeping, and forgets both. */
export async function POST(request: Request) {
  if (Number(request.headers.get('content-length') ?? 0) > 60_000) return Response.json({ error: 'too_long' }, { status: 413, headers });
  if (tooMany(request)) return Response.json({ error: 'busy' }, { status: 429, headers });
  const req = readRequest(await request.json().catch(() => null));
  if (!req) return Response.json({ error: 'bad_request' }, { status: 400, headers });
  try {
    return Response.json(await sortNote(req), { headers });
  } catch (e) {
    const code = e instanceof SortError ? e.code : 'failed';
    // Only the kind of failure is recorded, never the note.
    console.warn(`sort: ${code}`);
    return Response.json({ error: code }, { status: code === 'busy' ? 503 : 502, headers });
  }
}
