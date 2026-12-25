/** Looking for a kind of detail to add: the ones Pallow knows, the ones you've made, or a new one. */
import { FIELD, FIELDS, type Field } from './fields';
import { plain } from './names';

export type Kind = { field: Field; label: string | null };
export type Found = { kinds: Kind[]; /** What to call a new one, if nothing has that name yet. */ create: string | null };

const words = (s: string) => plain(s.replace(/['’]/g, '')).match(/[\p{L}\p{N}]+/gu) ?? [];

/** Every word typed has to begin some word of the name or its synonyms. Names come before synonyms. */
export const findKinds = (query: string, own: string[]): Found => {
  const typed = words(query);
  if (!typed.length) return { kinds: [], create: null };
  const score = (label: string, also: string) => {
    const name = words(label);
    const more = [...name, ...words(also)];
    if (!typed.every((t) => more.some((w) => w.startsWith(t)))) return null;
    if (plain(label).startsWith(plain(query.trim()))) return 0;
    return typed.every((t) => name.some((w) => w.startsWith(t))) ? 1 : 2;
  };
  const all: Kind[] = [...FIELDS.map((field) => ({ field, label: null })), ...own.map((label) => ({ field: 'other' as const, label }))];
  const kinds = all
    .map((k) => ({ k, s: score(k.label ?? FIELD[k.field].label, k.label ? '' : FIELD[k.field].also) }))
    .filter((x): x is { k: Kind; s: number } => x.s !== null)
    .sort((a, b) => a.s - b.s)
    .map((x) => x.k);
  const name = query.trim().replace(/\s+/g, ' ').slice(0, 30);
  const taken = kinds.some((k) => plain(k.label ?? FIELD[k.field].label) === plain(name));
  return { kinds, create: taken ? null : name[0].toUpperCase() + name.slice(1) };
};
