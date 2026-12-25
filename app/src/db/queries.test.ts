/* eslint-disable import/first, @typescript-eslint/no-require-imports -- mocks have to come before what they replace */
/** Runs the real SQL against Node's own SQLite. */
jest.mock('expo-sqlite', () => ({
  openDatabaseSync: () => {
    const { DatabaseSync } = require('node:sqlite');
    const d = new DatabaseSync(':memory:');
    const num = (a: any[]) => {
      // expo-sqlite accepts one array for ?1-style and ? placeholders alike.
      return a;
    };
    return {
      execSync: (s: string) => d.exec(s),
      getAllSync: (s: string, a: any[] = []) => d.prepare(s).all(...num(a)),
      getFirstSync: (s: string, a: any[] = []) => d.prepare(s).get(...num(a)) ?? null,
      runSync: (s: string, a: any[] = []) => {
        const r = d.prepare(s).run(...num(a));
        return { lastInsertRowId: Number(r.lastInsertRowid), changes: Number(r.changes) };
      },
      withTransactionSync: (fn: () => void) => {
        d.exec('BEGIN');
        try { fn(); d.exec('COMMIT'); } catch (e) { d.exec('ROLLBACK'); throw e; }
      },
    };
  },
}));

jest.mock('expo-document-picker', () => ({}));
jest.mock('expo-sharing', () => ({}));
jest.mock('expo-file-system', () => ({}));

import { makeBackup, readBackup, restoreBackup } from '@/services/backup';

import * as q from './queries';
import { all } from './client';

const searchRows = () => all<{ n: number }>('SELECT count(*) AS n FROM search')[0].n;
beforeEach(() => q.deleteEverything());

it('empties the search index along with everything else', () => {
  const id = q.addPerson({ name: 'Ana' });
  q.addFact(id, 'job', 'Vet');
  q.addNote('Saw Ana', [id]);
  q.addReminder(id, 'Call', '2027-01-01');
  expect(searchRows()).toBe(4);
  q.deleteEverything();
  expect(searchRows()).toBe(0);
});

it('finds friends by anything saved, ignoring accents and filler words', () => {
  const mihai = q.addPerson({ name: 'Mihai' });
  const stefan = q.addPerson({ name: 'Ștefan Pop' });
  q.addFact(mihai, 'pet', 'Pixel, a beagle');
  q.addNote('Stefan talked about ferry trips', [stefan]);
  expect(q.searchPeople('Who has the beagle?').map((h) => h.person.id)).toEqual([mihai]);
  expect(q.searchPeople('stef')[0]).toMatchObject({ kind: 'name' });
  expect(q.searchPeople('ferry')[0]).toMatchObject({ kind: 'note' });
  expect(q.searchPeople('dog')[0]?.person.id).toBe(mihai);
  expect(q.searchPeople('"; DROP')).toEqual([]);
});

it('finds every kind of dog when you look for a dog, the word itself first', () => {
  const mihai = q.addPerson({ name: 'Mihai' });
  const clara = q.addPerson({ name: 'Clara' });
  const omar = q.addPerson({ name: 'Omar' });
  const tom = q.addPerson({ name: 'Tom' });
  const kitty = q.addPerson({ name: 'Kitty' });
  q.addFact(mihai, 'pet', 'Pixel, a beagle');
  q.addFact(clara, 'pet', 'An old dog called Bruno');
  q.addNote('Omar is getting a labrador in Lisbon', [omar]);
  q.addFact(tom, 'pet', 'Two cats');
  const who = (text: string) => q.searchPeople(text).map((h) => h.person.id);
  expect(who('dog')).toEqual([clara, mihai, omar]);
  expect(who('Who has dogs?')).toHaveLength(3);
  expect(who('puppy')).toHaveLength(3);
  expect(who('dog lisbon')).toEqual([omar]);
  expect(who('beagle')).toEqual([mihai]);
  expect(who('pets').sort()).toEqual([mihai, clara, omar, tom].sort());
  expect(who('cat')).toEqual([tom]);
  expect(who('kitty')[0]).toBe(kitty);
  expect(q.notesFor(omar, { query: 'dog' })).toHaveLength(1);
});

it('replaces single facts, keeps the old one, and skips repeats', () => {
  const id = q.addPerson({ name: 'Ana' });
  q.addFact(id, 'job', 'Waiter');
  q.addFact(id, 'job', 'Architect');
  q.addFact(id, 'hobby', 'Climbing');
  q.addFact(id, 'hobby', 'climbing');
  expect(q.factsFor(id).map((f) => f.value)).toEqual(['Architect', 'Climbing']);
  expect(q.pastFactsFor(id).map((f) => f.value)).toEqual(['Waiter']);
  expect(q.searchPeople('waiter')).toEqual([]);
});

it('keeps a note for several friends, and undo restores everything', () => {
  const ana = q.addPerson({ name: 'Ana', birthday: { month: 1, day: 2, year: null } });
  q.addFact(ana, 'job', 'Waiter');
  const before = JSON.stringify([q.listPeople().map((p) => [p.name, p.birthday]), q.factsFor(ana).map((f) => f.value), searchRows()]);
  const receipt = q.keepNote({ body: 'Ana and Radu…', voice: false }, [
    { personId: ana, newName: null, items: [
      { kind: 'fact', field: 'job', value: 'Architect', date: null },
      { kind: 'fact', field: 'birthday', value: '3 March', date: null, birthday: { month: 3, day: 3, year: null } },
      { kind: 'reminder', field: 'other', value: 'Ask about the exam', date: '2027-01-05' },
    ] },
    { personId: null, newName: 'Radu', items: [{ kind: 'fact', field: 'job', value: 'Nurse', date: null }] },
  ]);
  expect(receipt.people.map((p) => p.name)).toEqual(['Ana', 'Radu']);
  expect(q.getPerson(ana)!.birthday).toEqual({ month: 3, day: 3, year: null });
  expect(q.notesFor(ana)).toHaveLength(1);
  q.undoKeep(receipt);
  expect(JSON.stringify([q.listPeople().map((p) => [p.name, p.birthday]), q.factsFor(ana).map((f) => f.value), searchRows()])).toBe(before);
});

it('sorts a waiting note later without duplicating it', () => {
  const ana = q.addPerson({ name: 'Ana' });
  const id = q.addNote('Ana got a cat', [ana], { waiting: true });
  expect(q.waitingNotes()).toHaveLength(1);
  const r = q.keepNote({ body: 'Ana got a cat', voice: false, waitingId: id }, [{ personId: ana, newName: null, items: [{ kind: 'fact', field: 'pet', value: 'A cat', date: null }] }]);
  expect(q.waitingNotes()).toHaveLength(0);
  expect(q.notesFor(ana)).toHaveLength(1);
  q.undoKeep(r);
  expect(q.waitingNotes()).toHaveLength(1);
  expect(q.factsFor(ana)).toHaveLength(0);
});

it('deletes a friend with their own notes but keeps shared ones', () => {
  const a = q.addPerson({ name: 'Ana' });
  const b = q.addPerson({ name: 'Mihai' });
  q.addNote('only ana', [a]);
  q.addNote('both', [a, b]);
  q.deletePerson(a);
  expect(q.notesFor(b).map((n) => n.body)).toEqual(['both']);
  expect(q.searchPeople('only')).toEqual([]);
  expect(all('SELECT * FROM notes')).toHaveLength(1);
});

it('lists what is coming up in order', () => {
  const a = q.addPerson({ name: 'Ana', birthday: { month: 1, day: 9, year: 1994 } });
  q.addFact(a, 'gift', 'Chalk bag');
  q.addReminder(a, 'Ask about the exam', '2026-12-29');
  q.addReminder(a, 'Far away', '2027-11-01');
  expect(q.comingUp(60, '2026-12-25').map((u) => [u.kind, u.day, u.age, u.gifts])).toEqual([
    ['reminder', '2026-12-29', undefined, undefined],
    ['birthday', '2027-01-09', 33, ['Chalk bag']],
  ]);
});

it('stays quick with 500 friends and 300 notes on one', () => {
  const { write } = require('./client');
  write(() => {
    for (let i = 0; i < 500; i++) {
      const id = q.addPerson({ name: `Friend ${i}` });
      for (let j = 0; j < 6; j++) q.addFact(id, 'hobby', `Hobby ${i}-${j}`);
    }
    for (let i = 0; i < 300; i++) q.addNote(`Note ${i} about sailing`, [1 + (all<{ id: number }>('SELECT min(id) AS id FROM people')[0].id - 1)]);
  });
  const t = performance.now();
  expect(q.listPeople()).toHaveLength(500);
  expect(q.searchPeople('sailing')).toHaveLength(1);
  expect(performance.now() - t).toBeLessThan(400);
});

it('does not add the same open reminder twice', () => {
  const id = q.addPerson({ name: 'Ana' });
  expect(q.addReminder(id, 'Ask about the exam', '2027-01-01')).toBe(q.addReminder(id, 'ask about the exam', '2027-01-01'));
  q.addReminder(id, 'Ask about the exam', '2027-01-02');
  expect(q.openRemindersFor(id)).toHaveLength(2);
});

it('never shows health on the list', () => {
  const id = q.addPerson({ name: 'Ana' });
  q.addFact(id, 'job', 'Vet');
  q.addFact(id, 'health', 'Knee surgery');
  expect(q.listPeople()[0].line).toBe('Vet');
});

it('saves a copy and brings back exactly the same thing', () => {
  const g = q.addGroup('Climbing');
  const receipt = q.keepNote({ body: 'Ana got a dog', voice: true }, [{ personId: null, newName: 'Ana', items: [{ kind: 'fact', field: 'pet', value: 'A dog', date: null, birthday: null }] }]);
  const ana = receipt.people[0].id;
  q.setGroups(ana, [g]);
  q.addFact(ana, 'job', 'Waiter');
  q.addFact(ana, 'job', 'Vet');
  q.addReminder(ana, 'Call', '2027-01-01');
  q.setSetting('welcomed', 'yes');
  const { saved, ...copy } = makeBackup();
  const text = JSON.stringify({ saved, ...copy });
  q.addPerson({ name: 'Someone added later' });
  restoreBackup(readBackup(text)!);
  const { saved: _, ...after } = makeBackup();
  expect(after).toEqual(copy);
  expect(q.getSetting('welcomed')).toBe('yes');
  expect(q.searchPeople('dog')).toHaveLength(1);
});

it('refuses files that are not a copy, and leaves everything alone when one is damaged', () => {
  expect(readBackup('hello')).toBeNull();
  expect(readBackup('{"app":"pallow","version":1}')).toBeNull();
  q.addPerson({ name: 'Ana' });
  const broken = makeBackup();
  broken.facts = [{ id: 1, person_id: 999, field: 'job', value: 'Vet', created_at: 1, updated_at: 1 }];
  expect(() => restoreBackup(broken)).toThrow();
  expect(q.listPeople().map((p) => p.name)).toEqual(['Ana']);
});

it('takes a waiting note off the wrong friend on undo', () => {
  const [a, b] = ['Ana Pop', 'Ana Marin'].map((name) => q.addPerson({ name }));
  const id = q.addNote('Ana moved', [], { waiting: true });
  const keep = (p: number) => q.keepNote({ body: 'Ana moved', voice: false, waitingId: id }, [{ personId: p, newName: null, items: [{ kind: 'fact', field: 'home', value: 'Lisbon', date: null }] }]);
  q.undoKeep(keep(a));
  keep(b);
  expect(q.getNote(id)!.people.map((p) => p.id)).toEqual([b]);
  expect(q.factsFor(a)).toHaveLength(0);
});

it('keeps the birth year when a note only gives the day', () => {
  const id = q.addPerson({ name: 'Ana', birthday: { month: 5, day: 19, year: 1994 } });
  const say = (birthday: { month: number; day: number; year: null }) => q.keepNote({ body: 'x', voice: false }, [{ personId: id, newName: null, items: [{ kind: 'fact', field: 'birthday', value: 'x', date: null, birthday }] }]);
  say({ month: 5, day: 19, year: null });
  expect(q.getPerson(id)!.birthday!.year).toBe(1994);
  say({ month: 6, day: 1, year: null });
  expect(q.getPerson(id)!.birthday).toEqual({ month: 6, day: 1, year: null });
});

it('never brings back an old detail that something newer replaced', () => {
  const id = q.addPerson({ name: 'Ana' });
  q.addFact(id, 'job', 'Student');
  const note = q.addNote('Vet now', [id]);
  q.addFact(id, 'job', 'Vet', { noteId: note });
  q.addFact(id, 'job', 'Baker');
  q.deleteNote(note, true);
  expect(q.factsFor(id).map((f) => f.value)).toEqual(['Baker']);
  const last = q.addNote('Pilot, no, chef', [id]);
  q.addFact(id, 'job', 'Pilot', { noteId: last });
  q.addFact(id, 'job', 'Chef', { noteId: last });
  q.deleteNote(last, true);
  expect(q.factsFor(id).map((f) => f.value)).toEqual(['Baker']);
});

it('wakes a finished reminder that gets a new day', () => {
  const id = q.addPerson({ name: 'Ana' });
  const r = q.addReminder(id, 'Call', '2027-01-01');
  q.setReminderDone(r, true);
  q.updateReminder(r, 'Call her', '2027-01-01');
  expect(q.openRemindersFor(id)).toHaveLength(0);
  q.updateReminder(r, 'Call her', '2027-02-01');
  expect(q.openRemindersFor(id)).toHaveLength(1);
});
