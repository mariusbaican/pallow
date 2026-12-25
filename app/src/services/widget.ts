import { onChange } from '@/db/client';
import { comingUp, getSetting } from '@/db/queries';
import { addDays, fromDay, shortDay } from '@/utils/dates';
import { firstName } from '@/utils/names';
import ComingUpWidget from '@/widgets/coming-up';

export const refreshWidget = () => {
  const hidden = getSetting('lock') === 'yes';
  const items = comingUp(60).slice(0, 12).map((u) => ({
    // A real date, because "Tomorrow" would be wrong the day after.
    when: shortDay(u.day),
    gone: u.kind === 'birthday' ? fromDay(addDays(u.day, 1)).setHours(0) : 0,
    title: u.kind === 'birthday' ? `${firstName(u.person)}’s birthday` : `${firstName(u.person)}: ${u.title}`,
  }));
  ComingUpWidget.updateSnapshot(hidden ? { items: [], empty: 'Open Pallow to see your people.' } : { items, empty: 'Nothing coming up soon.' });
};

export const keepWidgetFresh = () => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const later = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        refreshWidget();
      } catch (e) {
        // The widget is a nicety. It must never take the app down with it.
        if (__DEV__) console.warn('Widget not updated:', e);
      }
    }, 800);
  };
  later();
  const off = onChange(later);
  return () => {
    clearTimeout(timer);
    off();
  };
};
