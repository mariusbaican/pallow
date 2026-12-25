import { addDays, daysBetween, fromDay, type Day } from './dates';

export type Nudge = { key: string; day: Day; title: string; body: string; personId: number; weight: number };
export type Planned = { day: Day; title: string; body: string; personId: number | null };

export type PlanSource = {
  reminders: { id: number; due: Day; title: string; person: { id: number; name: string } }[];
  birthdays: { day: Day; age: number | null; gifts: string[]; person: { id: number; name: string } }[];
};

const nudges = ({ reminders, birthdays }: PlanSource, from: Day): Nudge[] => {
  const list: Nudge[] = [];
  for (const r of reminders) {
    if (r.due >= from) list.push({ key: `r${r.id}`, day: r.due, title: r.person.name, body: r.title, personId: r.person.id, weight: 2 });
  }
  for (const b of birthdays) {
    const name = b.person.name;
    list.push({ key: `b${b.person.id}`, day: b.day, title: `It’s ${name}’s birthday`, body: b.age ? `Turning ${b.age} today.` : 'A few words from you would make their day.', personId: b.person.id, weight: 3 });
    const ahead = addDays(b.day, -7);
    if (ahead >= from) {
      list.push({ key: `a${b.person.id}`, day: ahead, title: `${name}’s birthday is in a week`, body: b.gifts.length ? `You noted: ${b.gifts.join(', ')}.` : 'Time to think of something nice.', personId: b.person.id, weight: 1 });
    }
  }
  return list;
};

/** Monday of the week a day is in. */
const weekOf = (day: Day) => addDays(day, -((fromDay(day).getDay() + 6) % 7));

const join = (day: Day, items: Nudge[]): Planned => {
  const sorted = [...items].sort((a, b) => b.weight - a.weight || (a.day < b.day ? -1 : 1));
  if (sorted.length === 1) return { day, title: sorted[0].title, body: sorted[0].body, personId: sorted[0].personId };
  const lines = sorted.map((n) => (n.weight === 2 ? `${n.title}: ${n.body}` : n.title));
  return { day, title: 'A few things for your people', body: lines.join('\n'), personId: null };
};

/**
 * Turns everything coming up into notifications. With `perWeek` set, a week never gets more
 * than that: the most important days keep theirs, and the rest join the notification before
 * them (or the first one after, if there is none). Nothing the person saved is dropped.
 */
export const planNotifications = (source: PlanSource, from: Day, perWeek: number | null, days = 60): Planned[] => {
  const list = nudges(source, from).filter((n) => daysBetween(from, n.day) <= days);
  const weeks = new Map<Day, Map<Day, Nudge[]>>();
  for (const n of list) {
    const week = weeks.get(weekOf(n.day)) ?? new Map<Day, Nudge[]>();
    week.set(n.day, [...(week.get(n.day) ?? []), n]);
    weeks.set(weekOf(n.day), week);
  }
  const out: Planned[] = [];
  for (const week of weeks.values()) {
    const all = [...week.keys()].sort();
    const weight = (d: Day) => Math.max(...week.get(d)!.map((n) => n.weight));
    const kept = perWeek === null ? all : [...all].sort((a, b) => weight(b) - weight(a) || (a < b ? -1 : 1)).slice(0, perWeek).sort();
    for (const d of kept) {
      const extra = all.filter((x) => !kept.includes(x) && (kept.filter((k) => k <= x).at(-1) ?? kept[0]) === d);
      out.push(join(d, [...week.get(d)!, ...extra.flatMap((x) => week.get(x)!)]));
    }
  }
  return out.sort((a, b) => (a.day < b.day ? -1 : 1));
};
