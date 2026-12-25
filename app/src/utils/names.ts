/** Finding saved friends in what someone wrote or said, entirely on the phone. */

export type Named = { id: number; name: string; nickname?: string | null };

export const plain = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

const words = (s: string): string[] => plain(s).replace(/['’]s\b/g, '').match(/[\p{L}\p{N}]+/gu) ?? [];

/**
 * Romanian bends names (Ana: Anei, Radu: Radului, Mihai: Mihaiului) and German adds an s.
 * An added "a" is never an ending: Dan and Dana, Paul and Paula are different people. Nor is
 * anything that makes another name: Maria and Mario, Andra and Andrei.
 */
export const sameName = (word: string, name: string) => {
  if (word === name) return true;
  if (name.length < 3 || word.length < 3) return false;
  if (name.endsWith('a')) {
    const stem = name.slice(0, -1);
    return word !== 'andrei' && ['ei', 'ii', 'iei', ...(stem.endsWith('ee') ? ['i'] : [])].some((e) => word === stem + e);
  }
  const stem = name.replace(/u$/, '');
  return word === `${name}s` || ['ul', 'ului', 'lui', 'ule'].some((e) => word === stem + e || word === name + e);
};

/** Anna and Ana, Philip and Filip, Eric and Erik: the same name to a microphone. */
const sound = (s: string) => s.replace(/ph/g, 'f').replace(/y/g, 'i').replace(/c(?=[^eih]|$)/g, 'k').replace(/(.)\1+/g, '$1');

/** Same sound, or one slip in a longer name, since speech recognition spells names its own way. */
const nearName = (a: string, b: string) => {
  if (Math.min(a.length, b.length) >= 3 && sound(a) === sound(b)) return true;
  if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  const rest = (x: string, n: number) => x.slice(i + n);
  return rest(a, 1) === rest(b, 1) || rest(a, 1) === rest(b, 0) || rest(a, 0) === rest(b, 1);
};

/** One slip apart is only a guess: Daniel and Daniela sound alike and are two people, so the app asks. */
export const surelyNamed = (name: string, p: Named) => {
  const word = words(name)[0] ?? '';
  return handles(p).some((h) => sameName(word, h) || (Math.min(word.length, h.length) >= 3 && sound(word) === sound(h)));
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
 * The full name anywhere in the note settles it ("Ana Pop … Ana said"), but a surname next to
 * someone else doesn't: "Ana Pop and Mihai" says nothing about which Mihai.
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
  const bySurname = found.filter((p) =>
    tokens.some((t, i) => handles(p).some((h) => sameName(t, h)) && words(p.name).slice(1).some((n) => (tokens[i + 1] && sameName(tokens[i + 1], n)) || tokens[i - 1] === n)),
  );
  return bySurname.length === 1 ? bySurname : found;
};

/** Capitalised words that can follow a first name without being part of it. */
const NOT_SURNAMES = new Set('i monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december christmas easter'.split(' '));

/**
 * Friends the note names beyond doubt, so it can be kept with them without asking.
 * Capital letters matter here, or "will" and "may" would count as friends.
 */
export const clearlyNamed = <T extends Named>(note: string, people: T[]): T[] => {
  const raw = [...note.matchAll(/[\p{L}\p{N}]+/gu)];
  const lazy = !/\p{Lu}/u.test(note);
  const found = new Map<number, T>();
  raw.forEach(({ 0: word, index }, i) => {
    if (!lazy && !/^\p{Lu}/u.test(word)) return;
    const token = plain(word);
    if (!people.some((p) => handles(p).some((h) => sameName(token, h)))) return;
    const meant = whoIsMeant(word, note, people);
    if (meant.length !== 1) return;
    // "Ana Marin" is not Ana Pop, even if she's the only Ana saved.
    const next = raw[i + 1];
    const surname = next && /^\p{Lu}/u.test(next[0]) && /^[ -]$/.test(note.slice(index + word.length, next.index)) ? plain(next[0]) : null;
    const own = words(`${meant[0].name} ${meant[0].nickname ?? ''}`);
    if (surname && own.length > 1 && !own.some((w) => sameName(surname, w)) && !NOT_SURNAMES.has(surname)) return;
    found.set(meant[0].id, meant[0]);
  });
  return [...found.values()];
};

export const initials = (name: string) => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letter = (s?: string) => (s ? [...s][0].toUpperCase() : '');
  return parts.length ? letter(parts[0]) + (parts.length > 1 ? letter(parts[parts.length - 1]) : '') : '?';
};

export const listNames = (names: string[]) =>
  names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
