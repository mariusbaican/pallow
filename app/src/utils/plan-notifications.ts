import { addDays, daysBetween, formatDay, fromDay, weekday, type Day } from './dates';

export type Nudge = { key: string; day: Day; title: string; body: string; personId: number; weight: number; /** How it reads when told on an earlier day. */ early: string };
export type Planned = { day: Day; title: string; body: string; personId: number | null };

export type PlanSource = {
  reminders: { id: number; due: Day; title: string; person: { id: number; name: string } }[];
  birthdays: { day: Day; age: number | null; gifts: string[]; person: { id: number; name: string } }[];
};

const nudges = ({ reminders, birthdays }: PlanSource, from: Day): Nudge[] => {
  const list: Nudge[] = [];
  for (const r of reminders) {
    if (r.due >= from) list.push({ key: `r${r.id}`, day: r.due, title: r.person.name, body: r.title, personId: r.person.id, weight: 2, early: `${weekday(r.due)}, ${r.person.name}: ${r.title}` });
  }
  for (const b of birthdays) {
    const name = b.person.name;
    list.push({ key: `b${b.person.id}`, day: b.day, title: `It’s ${name}’s birthday`, body: b.age ? `Turning ${b.age} today.` : 'A few words from you would make their day.', personId: b.person.id, weight: 3, early: '' });
    const ahead = addDays(b.day, -7);
    if (ahead >= from) {
      list.push({ key: `a${b.person.id}`, day: ahead, title: `${name}’s birthday is in a week`, body: b.gifts.length ? `You noted: ${b.gifts.join(', ')}.` : 'Time to think of something nice.', personId: b.person.id, weight: 1, early: `${name}’s birthday is on ${formatDay(b.day, from)}` });
    }
  }
  return list;
};

/** Monday of the week a day is in. */
const weekOf = (day: Day) => addDays(day, -((fromDay(day).getDay() + 6) % 7));

const join = (day: Day, items: Nudge[]): Planned => {
  const sorted = [...items].sort((a, b) => Number(a.day > day) - Number(b.day > day) || (a.day === b.day ? b.weight - a.weight : a.day < b.day ? -1 : 1));
  if (sorted.length === 1) return { day, title: sorted[0].title, body: sorted[0].body, personId: sorted[0].personId };
  const lines = sorted.map((n) => (n.day > day ? n.early : n.weight === 2 ? `${n.title}: ${n.body}` : n.title));
  return { day, title: 'A few things for your people', body: lines.join('\n'), personId: null };
};

/**
 * Turns everything coming up into notifications, starting with day `from`. A birthday is always
 * told on the day. With `perWeek` set, the rest of a week is gathered into that many: its first
 * day and the most important ones keep theirs, and the others are told with the one before,
 * never later than they're due. Nothing the person saved is dropped.
 */
export const planNotifications = (source: PlanSource, from: Day, perWeek: number | null, days = 60): Planned[] => {
  const byDay = new Map<Day, Nudge[]>();
  for (const n of nudges(source, from)) if (n.day >= from && daysBetween(from, n.day) <= days) byDay.set(n.day, [...(byDay.get(n.day) ?? []), n]);
  const weight = (d: Day) => Math.max(...byDay.get(d)!.map((n) => n.weight));
  const weeks = new Map<Day, Day[]>();
  for (const d of [...byDay.keys()].sort()) weeks.set(weekOf(d), [...(weeks.get(weekOf(d)) ?? []), d]);
  const out: Planned[] = [];
  for (const all of weeks.values()) {
    const birthdays = all.filter((d) => weight(d) === 3);
    const others = all.filter((d) => weight(d) < 3);
    const chosen = perWeek === null ? others : [...others.slice(0, 1), ...others.slice(1).sort((a, b) => weight(b) - weight(a) || (a < b ? -1 : 1)).slice(0, perWeek - 1)];
    const kept = [...birthdays, ...chosen].sort();
    for (const d of kept) {
      const extra = all.filter((x) => !kept.includes(x) && kept.filter((k) => k < x).at(-1) === d);
      out.push(join(d, [...byDay.get(d)!, ...extra.flatMap((x) => byDay.get(x)!)]));
    }
  }
  return out.sort((a, b) => (a.day < b.day ? -1 : 1));
};
