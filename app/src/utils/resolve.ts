/** Turns the sorting service's answer into the checklist, deciding locally who each line is about. */
import type { SortedChange } from './contract';
import { addDays, comingDay, parseBirthday, today, type Birthday, type Day } from './dates';
import type { Field } from './fields';
import { firstName, plain, surelyNamed, whoIsMeant, type Named } from './names';

export type CheckItem = {
  key: string;
  kind: 'fact' | 'reminder';
  field: Field;
  value: string;
  date: Day | null;
  /** The note gave no day for this reminder, so the one above is only a starting point. */
  dayless: boolean;
  birthday: Birthday | null;
  on: boolean;
};
export type CheckGroup = {
  key: string;
  /** The name as written in the note. */
  name: string;
  personId: number | null;
  /** More than one friend fits: the person has to choose. */
  options: number[];
  isNew: boolean;
  /** For someone new: add them as a friend, or were they only mentioned? */
  adding: boolean;
  /** Only mentioned: whose page their news goes to. Another part of this list, or a friend already saved. */
  goesTo: Home | null;
  items: CheckItem[];
};
export type Home = { group: string } | { person: number };

/** Without a day in the note, a reminder starts here until someone picks another. */
export const DAYLESS = 7;

const title = (s: string) => s.replace(/(^|[\s-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());

/**
 * The service only suggests. If the name in the note fits two friends, we ask, even when the
 * service sounded sure; if it named someone the note doesn't, we go by the name.
 */
export const toGroups = <T extends Named>(changes: SortedChange[], note: string, people: T[], idOf: (label: string) => number | null, about: number | null = null): CheckGroup[] => {
  const groups = new Map<string, CheckGroup>();
  changes.forEach((c, i) => {
    let matches = whoIsMeant(c.name, note, people);
    // From Ana Pop's page, "Ana" means her.
    if (about && matches.length > 1 && matches.some((m) => m.id === about)) matches = matches.filter((m) => m.id === about);
    const suggested = c.person_id ? idOf(c.person_id) : null;
    let personId: number | null = null;
    let options: number[] = [];
    if (matches.length === 1 && surelyNamed(c.name, matches[0])) personId = matches[0].id;
    else if (matches.length) options = matches.map((m) => m.id);
    else if (suggested && suggested === about) personId = about;
    else if (suggested) {
      // No match by name ("my sister got a job"): trust the hint only if that friend is in the note at all.
      const hinted = people.find((p) => p.id === suggested);
      if (hinted && whoIsMeant(firstName(hinted), note, people).length === 1 && plain(note).includes(plain(firstName(hinted)).slice(0, 3))) personId = suggested;
    }
    const key = personId ? `p${personId}` : `n${plain(c.name)}`;
    const group = groups.get(key) ?? { key, name: title(c.name), personId, options, isNew: !personId && !options.length, adding: true, goesTo: null, items: [] };
    const birthday = c.kind === 'fact' && c.field === 'birthday' ? parseBirthday(c.value) : null;
    const dayless = c.kind === 'reminder' && !c.date;
    group.items.push({
      key: `${i}`, kind: c.kind, value: c.value.replace(/^\p{Ll}/u, (l) => l.toUpperCase()), dayless, birthday, on: true,
      date: dayless ? addDays(today(), DAYLESS) : c.date && comingDay(c.date),
      // A birthday we can't read as a date is still worth keeping as a plain note.
      field: c.field === 'birthday' && !birthday ? 'other' : c.field,
    });
    groups.set(key, group);
  });
  return [...groups.values()];
};
