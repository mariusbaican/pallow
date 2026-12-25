import { AppState } from 'react-native';

import { onChange } from '@/db/client';

/**
 * Runs `job` a moment after the database settles. Android stops timers once the app is left,
 * so anything still waiting runs right then, not the next time Pallow is opened.
 */
export const afterChanges = (job: () => void, wait: number) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const run = () => {
    clearTimeout(timer);
    timer = undefined;
    job();
  };
  const later = () => {
    clearTimeout(timer);
    timer = setTimeout(run, wait);
  };
  later();
  const off = onChange(later);
  const left = AppState.addEventListener('change', (state) => {
    if (state !== 'active' && timer) run();
  });
  return () => {
    clearTimeout(timer);
    off();
    left.remove();
  };
};
