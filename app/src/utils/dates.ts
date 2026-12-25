/** Days are plain "YYYY-MM-DD" strings in the phone's own time zone, so nothing shifts when travelling. */
export type Day = string;

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const pad = (n: number) => String(n).padStart(2, '0');

export const monthName = (month: number) => MONTHS[month - 1] ?? '';
export const toDay = (d: Date): Day => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = (): Day => toDay(new Date());

/** Noon avoids daylight saving edges. */
export const fromDay = (day: Day): Date => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
};

export const isDay = (value: unknown): value is Day => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return toDay(fromDay(value)) === value;
};

export const addDays = (day: Day, n: number): Day => {
  const d = fromDay(day);
  d.setDate(d.getDate() + n);
  return toDay(d);
};

export const daysBetween = (from: Day, to: Day) => Math.round((fromDay(to).getTime() - fromDay(from).getTime()) / 86400000);

export const daysInMonth = (month: number, year = 2024) => new Date(year, month, 0).getDate();

export type Birthday = { month: number; day: number; year: number | null };

/** The next time this birthday comes round, counting today. 29 February falls back to the 28th. */
export const nextBirthday = (b: Pick<Birthday, 'month' | 'day'>, from: Day = today()): Day => {
  const year = Number(from.slice(0, 4));
  for (const y of [year, year + 1]) {
    const day = `${y}-${pad(b.month)}-${pad(Math.min(b.day, daysInMonth(b.month, y)))}`;
    if (day >= from) return day;
  }
  return from;
};

export const turningAge = (b: Birthday, on: Day) => {
  if (!b.year) return null;
  const age = Number(on.slice(0, 4)) - b.year;
  return age > 0 && age < 130 ? age : null;
};

export const formatBirthday = (b: Birthday) => `${b.day} ${monthName(b.month)}${b.year ? ` ${b.year}` : ''}`;

export const formatDay = (day: Day, from: Day = today()) => {
  const [y, m, d] = day.split('-').map(Number);
  return `${d} ${monthName(m)}${y === Number(from.slice(0, 4)) ? '' : ` ${y}`}`;
};

export const weekday = (day: Day) => WEEKDAYS[fromDay(day).getDay()];

/** "Fri 25 Dec", which stays true whenever it is read. */
export const shortDay = (day: Day) => {
  const [, m, d] = day.split('-').map(Number);
  return `${weekday(day).slice(0, 3)} ${d} ${monthName(m).slice(0, 3)}`;
};

/** "Today", "Tomorrow", "Tuesday", "12 March". */
export const friendlyDay = (day: Day, from: Day = today()) => {
  const n = daysBetween(from, day);
  if (n === 0) return 'Today';
  if (n === 1) return 'Tomorrow';
  if (n === -1) return 'Yesterday';
  if (n > 1 && n < 7) return weekday(day);
  return formatDay(day, from);
};

/** The same, inside a sentence: "today", "on Tuesday", "on 12 March". */
export const onDay = (day: Day, from: Day = today()) => {
  const n = daysBetween(from, day);
  return n >= -1 && n <= 1 ? friendlyDay(day, from).toLowerCase() : `on ${friendlyDay(day, from)}`;
};

/** "in 3 days", for the second line of something coming up. */
export const inDays = (day: Day, from: Day = today()) => {
  const n = daysBetween(from, day);
  if (n < 0) return n === -1 ? '1 day ago' : `${-n} days ago`;
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n < 14) return `in ${n} days`;
  if (n < 60) return `in ${Math.round(n / 7)} weeks`;
  return `in ${Math.round(n / 30.4)} months`;
};

/** Reads "19 May", "May 19th, 1994", "19.05", "1994-05-19", "05-19". Returns null rather than guess. */
export const parseBirthday = (text: string): Birthday | null => {
  const s = text.trim().toLowerCase();
  const ok = (month: number, day: number, year: number | null): Birthday | null =>
    month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(month) && (year === null || (year > 1900 && year <= new Date().getFullYear()))
      ? { month, day, year }
      : null;
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return ok(+m[2], +m[3], +m[1]);
  m = s.match(/^(?:--)?(\d{2})-(\d{2})$/);
  if (m) return ok(+m[1], +m[2], null);
  m = s.match(/^(\d{1,2})[./](\d{1,2})(?:[./](\d{4}))?$/);
  if (m) return ok(+m[2], +m[1], m[3] ? +m[3] : null);
  const month = MONTHS.findIndex((name) => new RegExp(`\\b${name.slice(0, 3).toLowerCase()}`).test(s)) + 1;
  const day = s.match(/\b(\d{1,2})(?:st|nd|rd|th)?\b/);
  const year = s.match(/\b(19\d{2}|20\d{2})\b/);
  return month && day ? ok(month, +day[1], year ? +year[1] : null) : null;
};

/**
 * A reminder can't be for a day that's gone. Asked in December about "25 January", a sorting
 * service may answer with the January just past, so that becomes the next one. Only days ago
 * means it's due now.
 */
export const comingDay = (day: Day, now: Day = today()): Day => {
  if (day >= now) return day;
  if (daysBetween(day, now) <= 7) return now;
  const [, month, date] = day.split('-').map(Number);
  return nextBirthday({ month, day: date }, now);
};
