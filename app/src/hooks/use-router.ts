import { useRouter as useExpoRouter, type Href } from 'expo-router';
import { useMemo } from 'react';

let last = { to: '', at: 0 };

/** Expo's router, except that a quick double tap opens a page once instead of twice. */
export const useRouter = () => {
  const router = useExpoRouter();
  return useMemo(
    () => ({
      ...router,
      push: (href: Href) => {
        const to = JSON.stringify(href);
        const now = Date.now();
        if (to === last.to && now - last.at < 700) return;
        last = { to, at: now };
        router.push(href);
      },
    }),
    [router],
  );
};
