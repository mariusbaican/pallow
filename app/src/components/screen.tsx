import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useRouter } from '@/hooks/use-router';
import { EDGE, useTheme } from '@/theme';

import { IconButton } from './button';
import type { IconName } from './icon';
import { Text } from './text';

/** The bar on every inner page: back or close on the left, up to a few actions on the right. */
export const TopBar = ({ title, close, onBack, right }: { title?: string; close?: boolean; onBack?: () => void; right?: React.ReactNode }) => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const back = () => (onBack ? onBack() : router.canGoBack() ? router.back() : router.replace('/'));
  return (
    <View style={[styles.bar, { paddingTop: insets.top + 6 }]}>
      <IconButton name={close ? 'close' : 'back'} label={close ? 'Close' : 'Back'} onPress={back} />
      <Text v="heading" numberOfLines={1} style={styles.title}>
        {title ?? ''}
      </Text>
      <View style={styles.right}>{right}</View>
    </View>
  );
};

export const Screen = ({ children }: { children: React.ReactNode }) => {
  const theme = useTheme();
  return <View style={{ flex: 1, backgroundColor: theme.bg }}>{children}</View>;
};

/** Sits at the bottom of a page and clears the system bar. */
export const Footer = ({ children }: { children: React.ReactNode }) => {
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  return <View style={[styles.footer, { paddingBottom: insets.bottom + 14, backgroundColor: theme.bg }]}>{children}</View>;
};

export const Card = ({ children, style }: { children: React.ReactNode; style?: object }) => {
  const theme = useTheme();
  return <View style={[{ backgroundColor: theme.card, borderRadius: 20, overflow: 'hidden' }, style]}>{children}</View>;
};

export const Line = ({ inset = 18 }: { inset?: number }) => {
  const theme = useTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: theme.line, marginLeft: inset }} />;
};

export type { IconName };

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: EDGE - 12, paddingBottom: 6 },
  title: { flex: 1, paddingLeft: 2 },
  right: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  footer: { paddingHorizontal: EDGE, paddingTop: 10, gap: 10 },
});

/** For an old notification or link that points at something since deleted. */
export const Gone = () => (
  <Screen>
    <TopBar close />
    <Text v="heading" center style={{ paddingTop: 80 }}>This isn’t here any more</Text>
  </Screen>
);
