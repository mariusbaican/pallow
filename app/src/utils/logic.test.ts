import { readRequest, readResponse } from './contract';
import { addDays, comingDay, friendlyDay, isDay, nextBirthday, parseBirthday, today, turningAge } from './dates';
import { clearlyNamed, listNames, possiblePeople, sameName, whoIsMeant } from './names';
import { planNotifications, type PlanSource } from './plan-notifications';
import { toGroups } from './resolve';
import { toKeep } from './settle';

const P = (id: number, name: string, nickname?: string) => ({ id, name, nickname });
const ana = P(1, 'Ana Pop'), mihai = P(2, 'Mihai'), ana2 = P(4, 'Ana Marin'), dan = P(5, 'Dan'), stefan = P(6, 'Ștefan', 'Fane');

describe('dates', () => {
  it('reads birthdays people actually write', () => {
    expect(parseBirthday('19 May')).toEqual({ month: 5, day: 19, year: null });
    expect(parseBirthday('May 19th, 1994')).toEqual({ month: 5, day: 19, year: 1994 });
    expect(parseBirthday('19.05.1994')).toEqual({ month: 5, day: 19, year: 1994 });
    expect(parseBirthday('1994-05-19')).toEqual({ month: 5, day: 19, year: 1994 });
    expect(parseBirthday('31 February')).toBeNull();
    expect(parseBirthday('sometime in spring')).toBeNull();
  });
  it('finds the next birthday, including today and leap days', () => {
    expect(nextBirthday({ month: 12, day: 25 }, '2026-12-25')).toBe('2026-12-25');
    expect(nextBirthday({ month: 1, day: 9 }, '2026-12-25')).toBe('2027-01-09');
    expect(nextBirthday({ month: 2, day: 29 }, '2027-01-01')).toBe('2027-02-28');
    expect(turningAge({ month: 5, day: 19, year: 1994 }, '2027-05-19')).toBe(33);
  });
  it('never reminds in the past', () => {
    expect(comingDay('2026-01-25', '2026-12-25')).toBe('2027-01-25');
    expect(comingDay('2025-12-29', '2026-12-25')).toBe('2026-12-29');
    expect(comingDay('2026-12-24', '2026-12-25')).toBe('2026-12-25');
    expect(comingDay('2027-02-02', '2026-12-25')).toBe('2027-02-02');
    expect(comingDay('2024-02-29', '2026-12-25')).toBe('2027-02-28');
  });
  it('speaks plainly', () => {
    expect(friendlyDay('2026-12-26', '2026-12-25')).toBe('Tomorrow');
    expect(friendlyDay('2026-12-29', '2026-12-25')).toBe('Tuesday');
    expect(friendlyDay('2027-01-09', '2026-12-25')).toBe('9 January 2027');
    expect(isDay('2026-02-30')).toBe(false);
  });
});

describe('names', () => {
  it('understands endings', () => {
    expect(sameName('anei', 'ana')).toBe(true);
    expect(sameName('mihaiului', 'mihai')).toBe(true);
    expect(sameName('andrei', 'andreea')).toBe(false);
    expect(sameName('ion', 'ioana')).toBe(false);
  });
  it('offers everyone a note might mean', () => {
    expect(possiblePeople('Dinner with Ana’s sister and Stefan', [ana, mihai, ana2, stefan]).map((p) => p.id)).toEqual([1, 4, 6]);
    expect(possiblePeople('Fane called', [stefan])).toHaveLength(1);
    expect(possiblePeople('Lunch with Mihay', [mihai])).toHaveLength(1);
  });
  it('asks when two friends fit, unless a surname settles it', () => {
    expect(whoIsMeant('Ana', 'Ana moved', [ana, ana2])).toHaveLength(2);
    expect(whoIsMeant('Ana', 'Ana Pop came. Ana moved', [ana, ana2])).toEqual([ana]);
    expect(whoIsMeant('Ana Marin', 'Ana Marin moved', [ana, ana2])).toEqual([ana2]);
    expect(whoIsMeant('Dana', 'Dana called', [dan, P(9, 'Dana')])).toEqual([P(9, 'Dana')]);
  });
  it('joins names', () => expect(listNames(['Ana', 'Mihai', 'Tom'])).toBe('Ana, Mihai and Tom'));
});

describe('checklist', () => {
  const fact = (name: string, person_id: string | null, value = 'x') => ({ person_id, name, kind: 'fact' as const, field: 'job' as const, value, date: null });
  const idOf = (l: string) => Number(l.slice(1));
  it('never trusts the service over two matching friends', () => {
    const [g] = toGroups([fact('Ana', 'p1')], 'Ana moved', [ana, ana2], idOf);
    expect(g).toMatchObject({ personId: null, options: [1, 4], isNew: false });
  });
  it('takes the page the note was started from into account', () => {
    expect(toGroups([fact('Ana', 'p4')], 'Ana moved', [ana, ana2], idOf, 4)[0].personId).toBe(4);
    expect(toGroups([fact('she', 'p2')], 'She moved', [ana, mihai], idOf, 2)[0].personId).toBe(2);
    expect(toGroups([fact('she', 'p2')], 'She moved', [ana, mihai], idOf)[0].personId).toBeNull();
  });
  it('ignores an id that contradicts the name', () => {
    const [g] = toGroups([fact('Mihai', 'p1')], 'Mihai moved', [ana, mihai], idOf);
    expect(g.personId).toBe(2);
  });
  it('treats unknown names as new friends and groups lines', () => {
    const g = toGroups([fact('radu', null, 'a'), fact('Radu', null, 'b')], 'met Radu', [ana], idOf);
    expect(g).toHaveLength(1);
    expect(g[0]).toMatchObject({ name: 'Radu', isNew: true });
    expect(g[0].items).toHaveLength(2);
  });
});

describe('contract', () => {
  it('drops anything malformed', () => {
    const r = readResponse({ changes: [
      { person_id: 'p9', name: 'Ana', kind: 'fact', field: 'shoe size', value: ' 38 ', date: null },
      { person_id: null, name: '', kind: 'fact', field: 'job', value: 'x' },
      { person_id: null, name: 'Ana', kind: 'reminder', field: 'other', value: 'Ask', date: 'Tuesday' },
      { person_id: null, name: 'Ana', kind: 'fact', field: 'job', value: 'Vet' },
      { person_id: null, name: 'ana', kind: 'fact', field: 'job', value: 'vet' },
    ] }, [{ id: 'p1' }]);
    expect(r!.changes).toEqual([
      { person_id: null, name: 'Ana', kind: 'fact', field: 'other', value: '38', date: null },
      // A day it can't read is a day to ask about, not a reason to lose the reminder.
      { person_id: null, name: 'Ana', kind: 'reminder', field: 'other', value: 'Ask', date: null },
      { person_id: null, name: 'Ana', kind: 'fact', field: 'job', value: 'Vet', date: null },
    ]);
    expect(readResponse({ nope: 1 }, [])).toBeNull();
    expect(readRequest({ note: ' ', today: '2026-12-25', people: [] })).toBeNull();
  });
});

describe('notifications', () => {
  const r = (id: number, due: string) => ({ id, due, title: `T${id}`, person: { id, name: `N${id}` } });
  const src = (days: string[], birthdays: PlanSource['birthdays'] = []): PlanSource => ({ reminders: days.map((d, i) => r(i + 1, d)), birthdays });
  it('keeps to two a week and loses nothing', () => {
    const plan = planNotifications(src(['2026-12-28', '2026-12-29', '2026-12-31', '2027-01-02']), '2026-12-25', 2);
    expect(plan).toHaveLength(2);
    const text = plan.map((p) => `${p.title} ${p.body}`).join(' ');
    for (const t of ['T1', 'T2', 'T3', 'T4']) expect(text).toContain(t);
  });
  it('gives birthdays their own day', () => {
    const b = { day: '2027-01-01', age: 30, gifts: [], person: { id: 9, name: 'Ioana' } };
    const plan = planNotifications(src(['2026-12-28', '2026-12-29', '2026-12-30'], [b]), '2026-12-27', 2);
    expect(plan.map((p) => p.day)).toContain('2027-01-01');
  });
  it('sends every one when asked to', () => {
    expect(planNotifications(src(['2026-12-28', '2026-12-29', '2026-12-31']), '2026-12-25', null)).toHaveLength(3);
  });
  it('mentions gift ideas a week ahead', () => {
    const b = { day: '2027-01-09', age: null, gifts: ['Chalk bag'], person: { id: 9, name: 'Sara' } };
    expect(planNotifications(src([], [b]), '2026-12-25', 2)[0]).toMatchObject({ day: '2027-01-02', body: 'You noted: Chalk bag.' });
  });
});

describe('who a note is kept with', () => {
  const mihaiPop = P(7, 'Mihai Pop'), mihaiMarin = P(8, 'Mihai Marin'), will = P(9, 'Will');
  const people = [ana, ana2, mihaiPop, mihaiMarin, will, dan];
  const ids = (note: string) => clearlyNamed(note, people).map((p) => p.id).sort();
  it('never guesses between two friends', () => {
    expect(ids('Coffee with Ana and Dan')).toEqual([5]);
    expect(ids('Coffee with Ana Pop and Dan')).toEqual([1, 5]);
  });
  it('does not let one friend’s surname decide another', () => {
    expect(whoIsMeant('Mihai', 'Dinner with Ana Pop and Mihai', people)).toHaveLength(2);
    expect(whoIsMeant('Mihai', 'Dinner with Mihai Marin. Mihai is well', people)).toEqual([mihaiMarin]);
  });
  it('knows words from names', () => {
    expect(ids('Dan says it will rain')).toEqual([5]);
    expect(ids('dan is well')).toEqual([5]);
  });
});

it('matches names the way a microphone spells them', () => {
  const erik = P(10, 'Erik'), filip = P(11, 'Filip'), annaB = P(12, 'Anna Berg');
  expect(whoIsMeant('Anna', 'Dinner with Anna', [ana, dan])).toEqual([ana]);
  expect(whoIsMeant('Eric', 'Eric called', [erik, dan])).toEqual([erik]);
  expect(whoIsMeant('Philip', 'Philip called', [filip, dan])).toEqual([filip]);
  expect(whoIsMeant('Anna', 'Dinner with Anna', [ana, annaB])).toEqual([annaB]);
  expect(whoIsMeant('Dana', 'Dana called', [dan])).toEqual([]);
});

describe('never files one person under another', () => {
  const idOf = (l: string) => Number(l.slice(1));
  const about = (name: string) => ({ person_id: null, name, kind: 'fact' as const, field: 'job' as const, value: 'Vet', date: null });
  it.each([['Daniela', 'Daniel'], ['Gabriela', 'Gabriel'], ['Adriana', 'Adrian'], ['Alexandra', 'Alexandru'], ['Maria', 'Mario'], ['Mario', 'Maria'], ['Martin', 'Marin'], ['Andrei', 'Andra'], ['Andrei', 'Andrea']])(
    '%s is not %s',
    (said, saved) => {
      const [g] = toGroups([about(said)], `${said} is a vet`, [P(1, saved)], idOf);
      expect(g.personId).toBeNull();
      expect(clearlyNamed(`${said} is a vet`, [P(1, saved)])).toEqual([]);
    },
  );
  it('still knows the same name spelled or bent another way', () => {
    for (const [said, saved] of [['Anna', 'Ana'], ['Anei', 'Ana'], ['Radului', 'Radu'], ['Eric', 'Erik']]) {
      expect(toGroups([about(said)], `${said} is a vet`, [P(1, saved)], idOf)[0].personId).toBe(1);
    }
  });
  it('reads a different surname as a different person', () => {
    expect(clearlyNamed('Met Ana Marin, she is pregnant', [ana])).toEqual([]);
    expect(clearlyNamed('Dinner with Ana Pop', [ana])).toEqual([ana]);
    expect(clearlyNamed('Lunch with Ana Friday', [ana])).toEqual([ana]);
    expect(clearlyNamed('Saw Ana. Tom was late', [ana])).toEqual([ana]);
  });
});

describe('gathered notifications', () => {
  const b = (id: number, day: string) => ({ day, age: null, gifts: [], person: { id, name: `B${id}` } });
  const r = (id: number, due: string) => ({ id, due, title: `T${id}`, person: { id, name: `N${id}` } });
  it('tells every birthday on its day', () => {
    const plan = planNotifications({ reminders: [], birthdays: [b(1, '2026-12-29'), b(2, '2026-12-31'), b(3, '2027-01-02')] }, '2026-12-28', 2);
    expect(plan.map((p) => [p.day, p.title])).toEqual([['2026-12-29', 'It’s B1’s birthday'], ['2026-12-31', 'It’s B2’s birthday'], ['2027-01-02', 'It’s B3’s birthday']]);
  });
  it('never tells anything late, and says when it is', () => {
    const plan = planNotifications({ reminders: [r(1, '2026-12-28'), r(2, '2026-12-30'), r(3, '2026-12-31'), r(4, '2027-01-02')], birthdays: [] }, '2026-12-28', 2);
    expect(plan.map((p) => p.day)).toEqual(['2026-12-28', '2026-12-30']);
    expect(plan[1].body).toBe('N2: T2\nThursday, N3: T3\nSaturday, N4: T4');
  });
});

it('keeps two reminders with the same words on different days', () => {
  const c = (date: string) => ({ person_id: null, name: 'Ana', kind: 'reminder', field: 'other', value: 'Call', date });
  expect(readResponse({ changes: [c('2027-01-01'), c('2027-02-01'), c('2027-01-01')] }, [])!.changes).toHaveLength(2);
});

describe('reminders without a day', () => {
  const ask = (date: string | null) => [{ person_id: null, name: 'Ana', kind: 'reminder' as const, field: 'other' as const, value: 'Give the book back', date }];
  it('start a week from now and say so', () => {
    const [g] = toGroups(ask(null), 'Give Ana the book back', [ana], () => null);
    expect(g.items[0]).toMatchObject({ dayless: true, date: addDays(today(), 7) });
  });
  it('leave a day from the note alone', () => {
    const day = addDays(today(), 3);
    expect(toGroups(ask(day), 'Give Ana the book back', [ana], () => null)[0].items[0]).toMatchObject({ dayless: false, date: day });
  });
});

describe('someone who was only mentioned', () => {
  const say = (name: string, value: string, more: object = {}) => ({ person_id: null, name, kind: 'fact' as const, field: 'home' as const, value, date: null, ...more });
  const start = () => toGroups([say('Ana', 'Lisbon'), say('Radu', 'Moved to Cluj'), say('Radu', '19 May', { field: 'birthday' })], 'Ana’s colleague Radu moved', [ana], () => null);
  it('is added while ticked, even with nothing else kept', () => {
    const groups = start().map((g) => ({ ...g, items: g.items.map((i) => ({ ...i, on: false })) }));
    expect(toKeep(groups)).toEqual([{ personId: null, newName: 'Radu', items: [] }]);
  });
  it('goes on a friend’s page with their name in front', () => {
    const [a, r] = start();
    const kept = toKeep([a, { ...r, adding: false, goesTo: { group: a.key } }]);
    expect(kept).toHaveLength(1);
    expect(kept[0]).toMatchObject({ personId: 1, newName: null });
    expect(kept[0].items.map((i) => [i.field, i.value])).toEqual([['home', 'Lisbon'], ['other', 'Radu: Moved to Cluj'], ['other', 'Radu: Birthday 19 May']]);
  });
  it('can go to a friend the note doesn’t name, or to one being added', () => {
    const [a, r] = start();
    expect(toKeep([{ ...r, adding: false, goesTo: { person: 9 } }])).toMatchObject([{ personId: 9, items: [{ value: 'Radu: Moved to Cluj' }, {}] }]);
    const fresh = { ...a, key: 'nana', personId: null, isNew: true };
    expect(toKeep([fresh, { ...r, adding: false, goesTo: { group: 'nana' } }])).toMatchObject([{ personId: null, newName: 'Ana', items: [{}, {}, {}] }]);
  });
  it('is left out when they go nowhere', () => {
    const [a, r] = start();
    expect(toKeep([a, { ...r, adding: false }])).toHaveLength(1);
    expect(toKeep([{ ...a, isNew: true, personId: null, adding: false }, { ...r, adding: false, goesTo: { group: a.key } }])).toEqual([]);
  });
});
