import { onChange } from '@/db/client';
import { comingUp, getSetting } from '@/db/queries';
import { friendlyDay } from '@/utils/dates';
import { firstName } from '@/utils/names';
import ComingUpWidget from '@/widgets/coming-up';

export const refreshWidget = () => {
  const hidden = getSetting('lock') === 'yes';
  const items = comingUp(30).slice(0, 3).map((u) => ({
    when: friendlyDay(u.day),
    title: u.kind === 'birthday' ? `${firstName(u.person)}’s birthday` : `${firstName(u.person)}: ${u.title}`,
  }));
  ComingUpWidget.updateSnapshot(hidden ? { items: [], empty: 'Open Pallow to see your people.' } : { items, empty: 'Nothing coming up this month.' });
};

export const keepWidgetFresh = () => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const later = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        refreshWidget();
      } catch {
        // The widget is a nicety. It must never take the app down with it.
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
