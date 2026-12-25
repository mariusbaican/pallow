import { getCalendars, listEvents } from 'expo-calendar';
import * as Calendar from 'expo-calendar';
import { PermissionsAndroid, Platform } from 'react-native';

import { allNames, getSetting, type Person } from '@/db/queries';
import { today, toDay, type Day } from '@/utils/dates';
import { possiblePeople } from '@/utils/names';

export type Plan = { id: string; title: string; start: Date; end: Date; allDay: boolean; day: Day; people: Pick<Person, 'id' | 'name' | 'cushion'>[] };

/** Read access only. The library's own request also asks to change the calendar, which Pallow never does. */
export const allowCalendar = async (): Promise<boolean> => {
  if (Platform.OS === 'android') return (await PermissionsAndroid.request('android.permission.READ_CALENDAR')) === 'granted';
  return (await Calendar.requestCalendarPermissions()).granted;
};

const allowed = async () =>
  Platform.OS === 'android' ? PermissionsAndroid.check('android.permission.READ_CALENDAR') : (await Calendar.getCalendarPermissions()).granted;

/** Plans from yesterday to three days ahead whose title or guests name a saved friend. Nothing is stored. */
export const plansWithFriends = async (): Promise<Plan[]> => {
  if (getSetting('calendar') !== 'yes' || !(await allowed())) return [];
  const calendars = await getCalendars();
  if (!calendars.length) return [];
  const from = new Date(Date.now() - 24 * 3600e3);
  const to = new Date(Date.now() + 3 * 24 * 3600e3);
  const events = await listEvents(calendars, from, to);
  const names = allNames();
  const seen = new Set<string>();
  return events
    .flatMap((e): Plan[] => {
      const title = e.title ?? '';
      // Birthday calendars would repeat what Pallow already knows.
      if (!title || /birthday|zi de naștere|ziua de naștere/i.test(title)) return [];
      const people = possiblePeople(title, names);
      const start = new Date(e.startDate as string | Date);
      const key = `${title}|${start.getTime()}`;
      if (!people.length || people.length > 6 || seen.has(key)) return [];
      seen.add(key);
      return [{ id: key, title, start, end: new Date(e.endDate as string | Date), allDay: !!e.allDay, day: toDay(start), people }];
    })
    .filter((p) => p.day >= today() || p.end.getTime() > from.getTime())
    .sort((a, b) => a.start.getTime() - b.start.getTime());
};
