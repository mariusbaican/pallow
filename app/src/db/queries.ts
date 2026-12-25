import { CUSHION_NAMES, isCushion, type CushionName } from '@/utils/cushions';
import { addDays, daysBetween, nextBirthday, today, turningAge, type Birthday, type Day } from '@/utils/dates';
import { FIELD, FIELDS, PRIVATE, type Field } from '@/utils/fields';
import { plain } from '@/utils/names';
import { related } from '@/utils/related';
import type { KeepGroup } from '@/utils/settle';

import { all, first, run, write } from './client';

/* ---- Shapes ---- */

export type Person = {
  id: number;
  name: string;
  nickname: string | null;
  cushion: CushionName;
  pinned: boolean;
  birthday: Birthday | null;
  phone: string | null;
  created_at: number;
  updated_at: number;
};
export type PersonLine = Person & { line: string | null; last_note: number | null };
export type Fact = {
  id: number;
  person_id: number;
  field: Field;
  label: string | null;
  value: string;
  note_id: number | null;
  replaced_at: number | null;
  created_at: number;
  updated_at: number;
};
export type Note = { id: number; body: string; voice: number; waiting: number; created_at: number };
export type Reminder = { id: number; person_id: number; title: string; due: Day; done_at: number | null; note_id: number | null; created_at: number };
export type Group = { id: number; name: string; count: number };

type Row = Record<string, any>;
const toPerson = <T extends Row>(r: T): Person & T =>
  ({
    ...r,
    pinned: !!r.pinned,
    cushion: isCushion(r.cushion) ? r.cushion : CUSHION_NAMES[r.id % CUSHION_NAMES.length],
    birthday: r.birth_month ? { month: r.birth_month, day: r.birth_day, year: r.birth_year ?? null } : null,
  }) as any;

/* ---- People ---- */

/** The latest thing noted, but never health: the list is read with other people around. */
const LINE = `
  (SELECT f.value FROM facts f WHERE f.person_id = p.id AND f.replaced_at IS NULL AND f.field NOT IN (${PRIVATE.map((f) => `'${f}'`).join(', ')}) ORDER BY f.field = 'met', f.updated_at DESC, f.id DESC LIMIT 1) AS line,
  (SELECT max(n.created_at) FROM note_people np JOIN notes n ON n.id = np.note_id WHERE np.person_id = p.id) AS last_note`;

export const listPeople = (sort: 'name' | 'recent' = 'name', groupId?: number | null): PersonLine[] =>
  all<Row>(
    `SELECT p.*, ${LINE} FROM people p
     ${groupId ? 'JOIN person_groups pg ON pg.person_id = p.id AND pg.group_id = ?' : ''}
     ORDER BY ${sort === 'name' ? 'p.name COLLATE NOCASE' : 'coalesce(last_note, p.created_at) DESC'}, p.id`,
    ...(groupId ? [groupId] : []),
  ).map(toPerson) as PersonLine[];

/** Accents sort next to their plain letter, which SQLite's NOCASE doesn't do. */
export const byName = (a: { name: string }, b: { name: string }) => {
  const x = plain(a.name);
  const y = plain(b.name);
  return x < y ? -1 : x > y ? 1 : 0;
};

export const allNames = () => all<{ id: number; name: string; nickname: string | null; cushion: string }>('SELECT id, name, nickname, cushion FROM people').map(toPerson) as Pick<Person, 'id' | 'name' | 'nickname' | 'cushion'>[];
/** The friends you've written about most recently, first. */
export const recentFirst = (ids: number[]): number[] =>
  ids.length < 2
    ? ids
    : all<{ id: number }>(
        `SELECT p.id FROM people p WHERE p.id IN (${ids.map(() => '?').join(', ')})
         ORDER BY (SELECT max(n.created_at) FROM note_people np JOIN notes n ON n.id = np.note_id WHERE np.person_id = p.id) DESC, p.updated_at DESC`,
        ...ids,
      ).map((r) => r.id);
export const countPeople = () => first<{ n: number }>('SELECT count(*) AS n FROM people')!.n;
export const getPerson = (id: number): Person | null => {
  const r = first<Row>('SELECT * FROM people WHERE id = ?', id);
  return r ? toPerson(r) : null;
};

const nextCushion = (): CushionName => {
  const used = new Map(all<{ cushion: string; n: number }>('SELECT cushion, count(*) AS n FROM people GROUP BY cushion').map((r) => [r.cushion, r.n]));
  return CUSHION_NAMES.reduce((best, c) => ((used.get(c) ?? 0) < (used.get(best) ?? 0) ? c : best));
};

export type PersonInput = { name: string; nickname?: string | null; cushion?: CushionName; birthday?: Birthday | null; phone?: string | null };

export const addPerson = (p: PersonInput, noteId: number | null = null) =>
  write(() => {
    const now = Date.now();
    return run(
      `INSERT INTO people (name, nickname, cushion, birth_month, birth_day, birth_year, phone, from_note, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      p.name.trim(), p.nickname?.trim() || null, p.cushion ?? nextCushion(),
      p.birthday?.month ?? null, p.birthday?.day ?? null, p.birthday?.year ?? null, p.phone ?? null, noteId, now, now,
    ).lastInsertRowId;
  });

export const updatePerson = (id: number, p: Partial<PersonInput> & { pinned?: boolean }) =>
  write(() => {
    const set: [string, string | number | null][] = [];
    if (p.name !== undefined) set.push(['name', p.name.trim()]);
    if (p.nickname !== undefined) set.push(['nickname', p.nickname?.trim() || null]);
    if (p.cushion !== undefined) set.push(['cushion', p.cushion]);
    if (p.phone !== undefined) set.push(['phone', p.phone || null]);
    if (p.pinned !== undefined) set.push(['pinned', p.pinned ? 1 : 0]);
    if (p.birthday !== undefined) {
      set.push(['birth_month', p.birthday?.month ?? null], ['birth_day', p.birthday?.day ?? null], ['birth_year', p.birthday?.year ?? null]);
    }
    set.push(['updated_at', Date.now()]);
    run(`UPDATE people SET ${set.map(([k]) => `${k} = ?`).join(', ')} WHERE id = ?`, ...set.map(([, v]) => v), id);
  });

/** Notes that were only about this person go with them. Shared notes stay for the others. */
export const deletePerson = (id: number) =>
  write(() => {
    run(
      `DELETE FROM notes WHERE id IN (SELECT note_id FROM note_people WHERE person_id = ?1)
       AND id NOT IN (SELECT note_id FROM note_people WHERE person_id <> ?1)`,
      id,
    );
    run('DELETE FROM people WHERE id = ?', id);
  });

/* ---- Facts ---- */

export const factsFor = (personId: number) => all<Fact>('SELECT * FROM facts WHERE person_id = ? AND replaced_at IS NULL ORDER BY created_at, id', personId);
export const pastFactsFor = (personId: number) => all<Fact>('SELECT * FROM facts WHERE person_id = ? AND replaced_at IS NOT NULL ORDER BY replaced_at DESC', personId);
export const getFact = (id: number) => first<Fact>('SELECT * FROM facts WHERE id = ?', id);

/** Names given to details that Pallow has no name for, most used first. */
export const ownLabels = () =>
  all<{ label: string }>("SELECT label FROM facts WHERE field = 'other' AND label IS NOT NULL GROUP BY label COLLATE NOCASE ORDER BY COUNT(*) DESC, MAX(updated_at) DESC").map((r) => r.label);

export const addFact = (personId: number, field: Field, value: string, opts: { label?: string | null; noteId?: number | null } = {}) =>
  write(() => {
    const now = Date.now();
    const clean = value.trim();
    const current = all<Fact>('SELECT * FROM facts WHERE person_id = ? AND field = ? AND replaced_at IS NULL', personId, field);
    const same = current.find((f) => plain(f.value) === plain(clean) && (f.label ?? '') === (opts.label ?? ''));
    if (same) return same.id;
    const id = run(
      'INSERT INTO facts (person_id, field, label, value, note_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      personId, field, opts.label?.trim() || null, clean, opts.noteId ?? null, now, now,
    ).lastInsertRowId;
    if (FIELD[field].single) {
      run('UPDATE facts SET replaced_at = ?, replaced_by = ? WHERE person_id = ? AND field = ? AND replaced_at IS NULL AND id <> ?', now, id, personId, field, id);
    }
    run('UPDATE people SET updated_at = ? WHERE id = ?', now, personId);
    return id;
  });

export const updateFact = (id: number, value: string, label?: string | null) =>
  write(() => run('UPDATE facts SET value = ?, label = ?, updated_at = ? WHERE id = ?', value.trim(), label?.trim() || null, Date.now(), id));
export const deleteFact = (id: number) => write(() => run('DELETE FROM facts WHERE id = ?', id));

/* ---- Notes ---- */

export type NoteWithPeople = Note & { people: Pick<Person, 'id' | 'name' | 'cushion'>[] };

const withPeople = (notes: Note[]): NoteWithPeople[] => {
  if (!notes.length) return [];
  const rows = all<Row>(
    `SELECT np.note_id, p.id, p.name, p.cushion FROM note_people np JOIN people p ON p.id = np.person_id
     WHERE np.note_id IN (${notes.map(() => '?').join(',')}) ORDER BY np.id`,
    ...notes.map((n) => n.id),
  );
  const by = new Map<number, any[]>();
  for (const r of rows) by.set(r.note_id, [...(by.get(r.note_id) ?? []), toPerson(r)]);
  return notes.map((n) => ({ ...n, people: by.get(n.id) ?? [] }));
};

export const notesFor = (personId: number, opts: { limit?: number; query?: string } = {}) => {
  const q = opts.query ? ftsQuery(opts.query) : null;
  return withPeople(
    all<Note>(
      `SELECT n.* FROM note_people np JOIN notes n ON n.id = np.note_id
       WHERE np.person_id = ? ${q ? 'AND np.id * 10 + 4 IN (SELECT rowid FROM search WHERE search MATCH ?)' : ''}
       ORDER BY n.created_at DESC, n.id DESC LIMIT ?`,
      personId, ...(q ? [q] : []), opts.limit ?? 1000,
    ),
  );
};
export const countNotesFor = (personId: number) => first<{ n: number }>('SELECT count(*) AS n FROM note_people WHERE person_id = ?', personId)!.n;
export const waitingNotes = () => withPeople(all<Note>('SELECT * FROM notes WHERE waiting = 1 ORDER BY created_at DESC'));
export const getNote = (id: number): NoteWithPeople | null => {
  const n = first<Note>('SELECT * FROM notes WHERE id = ?', id);
  return n ? withPeople([n])[0] : null;
};
export const fromNote = (noteId: number) => ({
  facts: all<Fact & { person: string }>('SELECT f.*, p.name AS person FROM facts f JOIN people p ON p.id = f.person_id WHERE f.note_id = ? ORDER BY f.id', noteId),
  reminders: all<Reminder & { person: string }>('SELECT r.*, p.name AS person FROM reminders r JOIN people p ON p.id = r.person_id WHERE r.note_id = ? ORDER BY r.id', noteId),
});

export const addNote = (body: string, peopleIds: number[], opts: { voice?: boolean; waiting?: boolean } = {}) =>
  write(() => {
    const id = run('INSERT INTO notes (body, voice, waiting, created_at) VALUES (?, ?, ?, ?)', body.trim(), opts.voice ? 1 : 0, opts.waiting ? 1 : 0, Date.now()).lastInsertRowId;
    linkNote(id, peopleIds);
    return id;
  });
export const linkNote = (noteId: number, peopleIds: number[]) =>
  write(() => new Set(peopleIds).forEach((p) => run('INSERT OR IGNORE INTO note_people (note_id, person_id) VALUES (?, ?)', noteId, p)));
export const updateNote = (id: number, body: string) => write(() => run('UPDATE notes SET body = ? WHERE id = ?', body.trim(), id));
/** Removes what a note gave, and puts back what it replaced, unless something newer has replaced that since. */
const dropFrom = (noteId: number) => {
  let more = true;
  while (more) {
    more = run(
      `UPDATE facts SET (replaced_at, replaced_by) = (SELECT f.replaced_at, f.replaced_by FROM facts f WHERE f.id = facts.replaced_by)
       WHERE replaced_by IN (SELECT id FROM facts WHERE note_id = ?)`,
      noteId,
    ).changes > 0;
  }
  run('DELETE FROM facts WHERE note_id = ?', noteId);
  run('DELETE FROM reminders WHERE note_id = ?', noteId);
};
/** A note sorted or filed later: its new words, and whether it still waits. */
export const refileNote = (id: number, body: string, waiting: boolean) => write(() => run('UPDATE notes SET body = ?, waiting = ? WHERE id = ?', body.trim(), waiting ? 1 : 0, id));
export const deleteNote = (id: number, alsoFacts = false) =>
  write(() => {
    if (alsoFacts) {
      dropFrom(id);
    }
    run('DELETE FROM notes WHERE id = ?', id);
  });

/* ---- Keeping what a note turned up ---- */

export type Receipt = { noteId: number; people: Pick<Person, 'id' | 'name' | 'cushion'>[]; added: number[]; birthdays: { id: number; before: Birthday | null }[]; reopened: { id: number; body: string; people: number[] } | null };

export const keepNote = (note: { body: string; voice: boolean; waitingId?: number | null }, groups: KeepGroup[], alsoAbout: number[] = []): Receipt =>
  write(() => {
    const reopened = note.waitingId ? getNote(note.waitingId) : null;
    const noteId = reopened ? reopened.id : addNote(note.body, [], { voice: note.voice });
    if (reopened) run('UPDATE notes SET waiting = 0, body = ? WHERE id = ?', note.body.trim(), noteId);
    const added: number[] = [];
    const birthdays: Receipt['birthdays'] = [];
    const ids: number[] = [];
    for (const g of groups) {
      const id = g.personId ?? addPerson({ name: g.newName! }, noteId);
      if (!g.personId) added.push(id);
      ids.push(id);
      for (const item of g.items) {
        if (item.kind === 'reminder' && item.date) addReminder(id, item.value, item.date, noteId);
        else if (item.birthday) {
          const before = getPerson(id)?.birthday ?? null;
          birthdays.push({ id, before });
          // "Her birthday is 19 May" doesn't mean the year is forgotten.
          const sameDay = before && before.month === item.birthday.month && before.day === item.birthday.day;
          updatePerson(id, { birthday: { ...item.birthday, year: item.birthday.year ?? (sameDay ? before.year : null) } });
        } else addFact(id, item.field, item.value, { noteId });
      }
    }
    linkNote(noteId, [...ids, ...alsoAbout]);
    const people = [...new Set([...ids, ...alsoAbout])].map((id) => getPerson(id)!).map(({ id, name, cushion }) => ({ id, name, cushion }));
    return { noteId, people, added, birthdays, reopened: reopened ? { id: reopened.id, body: reopened.body, people: reopened.people.map((p) => p.id) } : null };
  });

/** Puts everything back as it was before `keepNote`. */
export const undoKeep = (r: Receipt) =>
  write(() => {
    r.birthdays.toReversed().forEach((b) => updatePerson(b.id, { birthday: b.before }));
    if (r.reopened) {
      const before = r.reopened;
      dropFrom(before.id);
      run(`DELETE FROM note_people WHERE note_id = ? AND person_id NOT IN (${before.people.map(() => '?').join(',')})`, before.id, ...before.people);
      run('UPDATE notes SET waiting = 1, body = ? WHERE id = ?', before.body, before.id);
    } else deleteNote(r.noteId, true);
    r.added.forEach((id) => run('DELETE FROM people WHERE id = ?', id));
  });

/* ---- Reminders and what's coming up ---- */

export const addReminder = (personId: number, title: string, due: Day, noteId: number | null = null) =>
  write(() => {
    const same = openRemindersFor(personId).find((r) => r.due === due && plain(r.title) === plain(title.trim()));
    return same?.id ?? run('INSERT INTO reminders (person_id, title, due, note_id, created_at) VALUES (?, ?, ?, ?, ?)', personId, title.trim(), due, noteId, Date.now()).lastInsertRowId;
  });
export const updateReminder = (id: number, title: string, due: Day) => write(() => run('UPDATE reminders SET title = ?, done_at = CASE WHEN due = ? THEN done_at END, due = ? WHERE id = ?', title.trim(), due, due, id));
export const setReminderDone = (id: number, done: boolean) => write(() => run('UPDATE reminders SET done_at = ? WHERE id = ?', done ? Date.now() : null, id));
export const deleteReminder = (id: number) => write(() => run('DELETE FROM reminders WHERE id = ?', id));
export const getReminder = (id: number) => first<Reminder>('SELECT * FROM reminders WHERE id = ?', id);
export const openRemindersFor = (personId: number) => all<Reminder>('SELECT * FROM reminders WHERE person_id = ? AND done_at IS NULL ORDER BY due', personId);

export type Upcoming = {
  key: string;
  kind: 'birthday' | 'reminder';
  day: Day;
  title: string;
  person: Pick<Person, 'id' | 'name' | 'cushion'>;
  reminderId?: number;
  age?: number | null;
  gifts?: string[];
};

export const comingUp = (days = 60, from: Day = today()): Upcoming[] => {
  const until = addDays(from, days);
  const reminders = all<Row>(
    `SELECT r.*, p.name, p.cushion FROM reminders r JOIN people p ON p.id = r.person_id WHERE r.done_at IS NULL AND r.due <= ? ORDER BY r.due`,
    until,
  ).map((r): Upcoming => ({ key: `r${r.id}`, kind: 'reminder', day: r.due, title: r.title, reminderId: r.id, person: toPerson({ id: r.person_id, name: r.name, cushion: r.cushion }) }));
  const birthdays = (all<Row>('SELECT * FROM people WHERE birth_month IS NOT NULL').map(toPerson) as Person[]).flatMap((p): Upcoming[] => {
    const day = nextBirthday(p.birthday!, from);
    if (daysBetween(from, day) > days) return [];
    const gifts = all<{ value: string }>(`SELECT value FROM facts WHERE person_id = ? AND field = 'gift' AND replaced_at IS NULL ORDER BY id DESC LIMIT 3`, p.id).map((g) => g.value);
    return [{ key: `b${p.id}`, kind: 'birthday', day, title: 'Birthday', person: { id: p.id, name: p.name, cushion: p.cushion }, age: turningAge(p.birthday!, day), gifts }];
  });
  return [...reminders, ...birthdays].sort((a, b) => (a.day < b.day ? -1 : a.day > b.day ? 1 : a.kind === 'birthday' ? -1 : 1));
};

/* ---- Groups ---- */

export const listGroups = () => all<Group>('SELECT g.*, (SELECT count(*) FROM person_groups pg WHERE pg.group_id = g.id) AS count FROM groups g ORDER BY g.name COLLATE NOCASE');
export const groupsFor = (personId: number) => all<{ id: number; name: string }>('SELECT g.* FROM groups g JOIN person_groups pg ON pg.group_id = g.id WHERE pg.person_id = ? ORDER BY g.name COLLATE NOCASE', personId);
export const addGroup = (name: string) =>
  write(() => {
    run('INSERT OR IGNORE INTO groups (name) VALUES (?)', name.trim());
    return first<{ id: number }>('SELECT id FROM groups WHERE name = ? COLLATE NOCASE', name.trim())!.id;
  });
export const renameGroup = (id: number, name: string) => write(() => run('UPDATE OR IGNORE groups SET name = ? WHERE id = ?', name.trim(), id));
export const deleteGroup = (id: number) => write(() => run('DELETE FROM groups WHERE id = ?', id));
export const setGroups = (personId: number, groupIds: number[]) =>
  write(() => {
    run('DELETE FROM person_groups WHERE person_id = ?', personId);
    groupIds.forEach((g) => run('INSERT OR IGNORE INTO person_groups (person_id, group_id) VALUES (?, ?)', personId, g));
  });

/* ---- Search ---- */

const FILLER = new Set('who whos has have had is are was the a an of my in on at to for with and or does do did what whats which whose when where that this their his her s'.split(' '));

const searchWords = (text: string): string[] => {
  const tokens: string[] = plain(text).match(/[\p{L}\p{N}]+/gu) ?? [];
  const useful = tokens.filter((t) => !FILLER.has(t));
  return (useful.length ? useful : tokens).slice(0, 8);
};
const exactly = (word: string) => `"${word}"*`;
/** dog → dog*, or any kind of dog. */
const widely = (word: string) => `(${[exactly(word), ...related(word).map((w) => `"${w}"`)].join(' OR ')})`;

/** "Who has the dog?" → dog*, or beagle, or poodle… Every remaining word must match, by its beginning. */
export const ftsQuery = (text: string): string | null => searchWords(text).map(widely).join(' AND ') || null;

const synonyms = (text: string): Field[] => {
  const tokens: string[] = plain(text).match(/[\p{L}]+/gu) ?? [];
  return FIELDS.filter((f) => FIELD[f].also.split(' ').some((w) => tokens.includes(w)));
};

export type Hit = { person: Person; kind: 'name' | 'fact' | 'note' | 'reminder'; text: string; label: string | null };

/** One line per friend: the best reason they match. The words typed come before related ones; then names, facts and notes. */
export const searchPeople = (text: string, limit = 60): Hit[] => {
  const words = searchWords(text);
  if (!words.length) return [];
  const find = (match: string) =>
    all<Row>(
      `SELECT s.person_id, s.kind, s.label, s.body, snippet(search, 0, '', '', '…', 14) AS snip, bm25(search) AS score
       FROM search s LEFT JOIN facts f ON s.kind = 'fact' AND f.id = s.ref
       WHERE search MATCH ? AND (s.kind <> 'fact' OR f.replaced_at IS NULL) ORDER BY score LIMIT 600`,
      match,
    );
  const rank = { name: 0, fact: 1, reminder: 2, note: 3 } as Record<string, number>;
  const inOrder = (list: Row[]) => list.sort((a, b) => rank[a.kind] - rank[b.kind] || a.score - b.score);
  // Someone called Kitty isn't a cat, so related words don't look at names.
  const search = (join: string) => {
    const exact = inOrder(find(words.map(exactly).join(join)));
    return words.some((w) => related(w).length) ? [...exact, ...inOrder(find(words.map(widely).join(join)).filter((r) => r.kind !== 'name'))] : exact;
  };
  let rows = search(' AND ');
  if (!rows.length && words.length > 1) rows = search(' OR ');
  if (!rows.length) {
    const fields = synonyms(text);
    if (fields.length) rows = all<Row>(`SELECT person_id, 'fact' AS kind, field AS label, value AS snip, 0 AS score FROM facts WHERE replaced_at IS NULL AND field IN (${fields.map(() => '?').join(',')}) LIMIT 200`, ...fields);
  }
  const best = new Map<number, Row>();
  for (const r of rows) if (!best.has(r.person_id)) best.set(r.person_id, r);
  return [...best.values()].slice(0, limit).flatMap((r) => {
    const person = getPerson(r.person_id);
    return person ? [{ person, kind: r.kind, text: r.snip, label: r.label?.trim() || null }] : [];
  });
};

/* ---- Looking back ---- */

export const monthInNotes = (from: number, to: number) => ({
  notes: first<{ n: number }>('SELECT count(*) AS n FROM notes WHERE created_at >= ? AND created_at < ?', from, to)!.n,
  learned: first<{ n: number }>('SELECT count(*) AS n FROM facts WHERE created_at >= ? AND created_at < ?', from, to)!.n,
  people: all<Row>(
    `SELECT p.*, count(*) AS n FROM note_people np JOIN notes n ON n.id = np.note_id JOIN people p ON p.id = np.person_id
     WHERE n.created_at >= ? AND n.created_at < ? GROUP BY p.id ORDER BY n DESC, max(n.created_at) DESC LIMIT 12`,
    from, to,
  ).map(toPerson) as (Person & { n: number })[],
  met: all<Row>('SELECT * FROM people WHERE created_at >= ? AND created_at < ? ORDER BY created_at DESC LIMIT 12', from, to).map(toPerson) as Person[],
  facts: all<Fact & { person: string }>(
    `SELECT f.*, p.name AS person FROM facts f JOIN people p ON p.id = f.person_id
     WHERE f.created_at >= ? AND f.created_at < ? AND f.replaced_at IS NULL ORDER BY f.created_at DESC LIMIT 5`,
    from, to,
  ),
});

/* ---- Settings ---- */

export const getSetting = (key: string) => first<{ value: string }>('SELECT value FROM settings WHERE key = ?', key)?.value ?? null;
export const setSetting = (key: string, value: string | null) =>
  write(() => (value === null ? run('DELETE FROM settings WHERE key = ?', key) : run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', key, value)));

export const deleteEverything = () =>
  write(() => {
    for (const t of ['reminders', 'facts', 'note_people', 'person_groups', 'groups', 'people', 'notes', 'settings']) run(`DELETE FROM ${t}`);
  });
