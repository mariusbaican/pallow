import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { onChange } from '@/db/client';
import { comingUp, getSetting, setSetting } from '@/db/queries';
import { fromDay, today } from '@/utils/dates';
import { planNotifications } from '@/utils/plan-notifications';

const CHANNEL = 'reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

/** Asked for when the first reminder is saved, never at the start. */
export const allowNotifications = async (): Promise<boolean> => {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Birthdays and reminders', importance: AndroidImportance.DEFAULT, sound: null, vibrationPattern: null });
  }
  const now = await Notifications.getPermissionsAsync();
  const { granted } = now.granted ? now : await Notifications.requestPermissionsAsync();
  setSetting('notify', granted ? 'yes' : 'no');
  return granted;
};

/** For moments that need notifications. Someone who already said no isn't asked again; Settings has the switch. */
export const offerNotifications = async () => {
  if (getSetting('notify') === null) await allowNotifications();
};

export const notifyHour = () => Number(getSetting('notify-hour') ?? 10);

/** Rebuilds the next two months of notifications from what's saved. */
export const reschedule = async () => {
  if (getSetting('notify') !== 'yes') {
    await Notifications.cancelAllScheduledNotificationsAsync();
    return;
  }
  const up = comingUp(67);
  const plan = planNotifications(
    {
      reminders: up.filter((u) => u.kind === 'reminder').map((u) => ({ id: u.reminderId!, due: u.day, title: u.title, person: u.person })),
      birthdays: up.filter((u) => u.kind === 'birthday').map((u) => ({ day: u.day, age: u.age ?? null, gifts: u.gifts ?? [], person: u.person })),
    },
    today(),
    getSetting('notify-all') === 'yes' ? null : 2,
  );
  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const n of plan.slice(0, 60)) {
    const date = fromDay(n.day);
    date.setHours(notifyHour(), 0, 0, 0);
    if (date.getTime() <= Date.now()) continue;
    await Notifications.scheduleNotificationAsync({
      content: { title: n.title, body: n.body, data: { url: n.personId ? `/person/${n.personId}` : '/coming-up' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL },
    });
  }
};

/** Keeps notifications in step with the database, without redoing them on every keystroke. */
export const keepNotificationsFresh = () => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const later = () => {
    clearTimeout(timer);
    timer = setTimeout(() => void reschedule().catch(() => {}), 1500);
  };
  later();
  const off = onChange(later);
  return () => {
    clearTimeout(timer);
    off();
  };
};
