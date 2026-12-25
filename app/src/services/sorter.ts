import * as Network from 'expo-network';

import { allNames, getSetting } from '@/db/queries';
import { MAX_PEOPLE, readResponse, type SortRequest } from '@/utils/contract';
import { today } from '@/utils/dates';
import { clearlyNamed, possiblePeople } from '@/utils/names';
import { toGroups, type CheckGroup } from '@/utils/resolve';

/** Set when the app is built. Without it, notes are simply kept on the phone. */
const SERVER = process.env.EXPO_PUBLIC_PALLOW_SERVER?.replace(/\/$/, '') ?? '';

/** `mentioned` are friends the note certainly names, `likely` everyone it might. */
export type SortResult = { ok: true; groups: CheckGroup[]; mentioned: number[] } | { ok: false; why: 'offline' | 'busy' | 'off'; mentioned: number[]; likely: number[] };

export const canSort = () => !!SERVER && getSetting('ai') === 'yes';
export const hasServer = !!SERVER;

/** Sends the note's words and the names that might be in it. Nothing else leaves the phone. */
export const sortNote = async (note: string, about: number | null, signal: AbortSignal): Promise<SortResult> => {
  const everyone = allNames();
  const own = about ? [about] : [];
  const likely = [...new Set([...own, ...possiblePeople(note, everyone).map((p) => p.id)])];
  const mentioned = [...new Set([...own, ...clearlyNamed(note, everyone).map((p) => p.id)])];
  if (!canSort()) return { ok: false, why: 'off', mentioned, likely };
  const net = await Network.getNetworkStateAsync().catch(() => null);
  // A server on this computer (during testing) works without internet.
  if (net && net.isConnected === false && !/localhost|127\.0\.0\.1|10\.0\.2\.2/.test(SERVER)) return { ok: false, why: 'offline', mentioned, likely };

  const send = everyone.filter((p) => likely.includes(p.id)).sort((a, b) => Number(b.id === about) - Number(a.id === about)).slice(0, MAX_PEOPLE);
  const labels = new Map(send.map((p, i) => [`p${i + 1}`, p.id]));
  const people = send.map((p, i) => ({ id: `p${i + 1}`, name: p.name, ...(p.nickname ? { nickname: p.nickname } : {}) }));
  const aboutLabel = people.find((p) => labels.get(p.id) === about)?.id;
  const body: SortRequest = { note, today: today(), people, ...(aboutLabel ? { about: aboutLabel } : {}) };

  const timer = new AbortController();
  const stop = () => timer.abort();
  signal.addEventListener('abort', stop);
  const clock = setTimeout(stop, 50000);
  try {
    const res = await fetch(`${SERVER}/api/sort`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: timer.signal });
    if (!res.ok) return { ok: false, why: 'busy', mentioned, likely };
    const answer = readResponse(await res.json(), people);
    if (!answer) return { ok: false, why: 'busy', mentioned, likely };
    return { ok: true, groups: toGroups(answer.changes, note, everyone, (l) => labels.get(l) ?? null, about), mentioned };
  } catch {
    return { ok: false, why: 'busy', mentioned, likely };
  } finally {
    clearTimeout(clock);
    signal.removeEventListener('abort', stop);
  }
};
