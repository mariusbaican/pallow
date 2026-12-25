import { useMemo } from 'react';

import { useDbVersion } from '@/db/client';

/** Runs a query now and again after every write. Pass everything the query depends on. */
export const useLive = <T>(read: () => T, deps: unknown[] = []): T => {
  'use no memo';
  const version = useDbVersion();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(read, [version, ...deps]);
};

export const useSetting = (key: string): string | null => {
  'use no memo';
  const { getSetting } = require('@/db/queries') as typeof import('@/db/queries');
  return useLive(() => getSetting(key), [key]);
};
