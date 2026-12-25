/** Finding saved friends in what someone wrote or said, entirely on the phone. */

export type Named = { id: number; name: string; nickname?: string | null };

export const plain = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const words = (s: string): string[] => plain(s).replace(/['’]s\b/g, '').match(/[\p{L}\p{N}]+/gu) ?? [];

/** Endings that Romanian (and a few others) add to a name: Anei, Mihaiului, Andreea → Andreei. */
const ENDINGS = new Set(['', 'a', 'e', 'i', 'ei', 'ii', 'iei', 'u', 'ul', 'ului', 'lui', 'o', 's']);

export const sameName = (word: string, name: string) => {
  if (word === name) return true;
  if (name.length < 3 || word.length < 3) return false;
  const stem = name.replace(/[aeu]$/, '');
  return stem.length >= 2 && word.startsWith(stem) && ENDINGS.has(word.slice(stem.length)) && word.length >= name.length;
};

/** One slip allowed in longer names, since speech recognition spells names its own way. */
const nearName = (a: string, b: string) => {
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const rest = (x: string, n: number) => x.slice(i + n);
  return rest(a, 1) === rest(b, 1) || rest(a, 1) === rest(b, 0) || rest(a, 0) === rest(b, 1);
};

export const firstName = (p: Pick<Named, 'name'>) => p.name.trim().split(/\s+/)[0];

const handles = (p: Named): string[] => [...words(p.name).slice(0, 1), ...(p.nickname ? words(p.nickname) : [])];

/** Everyone the note might be about. Deliberately generous: these are only offered as possibilities. */
export const possiblePeople = <T extends Named>(text: string, people: T[]): T[] => {
  const tokens = [...new Set(words(text))];
  return people.filter((p) => handles(p).some((h) => tokens.some((t) => sameName(t, h) || nearName(t, h))));
};

/**
 * Friends that `name` could mean, given the whole note. More than one means we must ask.
 * A surname anywhere in the note settles it ("Ana Pop … Ana said").
 */
export const whoIsMeant = <T extends Named>(name: string, note: string, people: T[]): T[] => {
  const asked = words(name);
  if (!asked.length) return [];
  // Exact spelling wins, so "Dana" never means Dan when both are saved.
  let found = people.filter((p) => handles(p).includes(asked[0]));
  if (!found.length) found = people.filter((p) => handles(p).some((h) => sameName(asked[0], h)));
  if (!found.length) found = people.filter((p) => handles(p).some((h) => nearName(asked[0], h)));
  if (asked.length > 1) {
    const full = found.filter((p) => asked.slice(1).every((w) => words(p.name).slice(1).some((n) => sameName(w, n) || n.startsWith(w))));
    return full;
  }
  if (found.length < 2) return found;
  const tokens = words(note);
  const bySurname = found.filter((p) => words(p.name).slice(1).some((n) => tokens.includes(n)));
  return bySurname.length === 1 ? bySurname : found;
};

export const initials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letter = (s?: string) => (s ? [...s][0].toUpperCase() : '');
  return parts.length ? letter(parts[0]) + (parts.length > 1 ? letter(parts[parts.length - 1]) : '') : '?';
};

export const listNames = (names: string[]) =>
  names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
