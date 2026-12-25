/** What the phone and the sorting service say to each other. Shared by both, so they can't drift. */
import { isDay, type Day } from './dates';
import { isField, type Field } from './fields';

export const MAX_NOTE = 4000;
export const MAX_PEOPLE = 40;

export type SortRequest = {
  note: string;
  today: Day;
  /** Only friends whose name might be in the note. `id` is a throwaway label such as "p1". */
  people: { id: string; name: string; nickname?: string }[];
  /** Set when the note was started from a friend's page, so "she" has an answer. */
  about?: string;
};

export type SortedChange = {
  person_id: string | null;
  /** The name as the note uses it. */
  name: string;
  kind: 'fact' | 'reminder';
  field: Field;
  value: string;
  /** For reminders, the day to bring it up. Null when the note doesn't say, and the person picks one. */
  date: Day | null;
};

export type SortResponse = { changes: SortedChange[] };

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');

export const readRequest = (body: unknown): SortRequest | null => {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  const note = typeof b.note === 'string' ? b.note.trim() : '';
  if (!note || note.length > MAX_NOTE || !isDay(b.today) || !Array.isArray(b.people) || b.people.length > MAX_PEOPLE) return null;
  const people = b.people.flatMap((p: any) => {
    const id = text(p?.id, 12);
    const name = text(p?.name, 80);
    const nickname = text(p?.nickname, 40);
    return id && name ? [{ id, name, ...(nickname ? { nickname } : {}) }] : [];
  });
  const about = people.find((p) => p.id === b.about)?.id;
  return { note, today: b.today, people, ...(about ? { about } : {}) };
};

/** Keeps only well-formed changes. Anything the model invents outside the contract is dropped here. */
export const readResponse = (body: unknown, people: { id: string }[]): SortResponse | null => {
  const list = (body as any)?.changes;
  if (!Array.isArray(list)) return null;
  const ids = new Set(people.map((p) => p.id));
  const seen = new Set<string>();
  const changes = list.flatMap((c: any): SortedChange[] => {
    const name = text(c?.name, 80);
    const value = text(c?.value, 240);
    const kind = c?.kind === 'reminder' ? 'reminder' : 'fact';
    const date = isDay(c?.date) ? c.date : null;
    if (!name || !value) return [];
    const field = isField(c?.field) ? c.field : 'other';
    const key = [name.toLowerCase(), kind, field, value.toLowerCase(), date].join('|');
    if (seen.has(key)) return [];
    seen.add(key);
    return [{ person_id: ids.has(c?.person_id) ? c.person_id : null, name, kind, field, value, date: kind === 'reminder' ? date : null }];
  });
  return { changes: changes.slice(0, 40) };
};
