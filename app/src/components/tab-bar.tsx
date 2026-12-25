import { Image } from 'expo-image';
import * as Haptics from 'expo-haptics';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useRouter } from '@/hooks/use-router';
import { useTheme } from '@/theme';

import { Icon, type IconName } from './icon';
import { Press } from './press';
import { Squish } from './squish';
import { Text } from './text';

const TABS: Record<string, { label: string; icon: IconName }> = {
  index: { label: 'People', icon: 'people' },
  'coming-up': { label: 'Coming up', icon: 'calendar' },
};

type Props = {
  state: { index: number; routes: { key: string; name: string }[] };
  emitter: { emit: (e: { type: 'tabPress'; target: string; canPreventDefault: true }) => { defaultPrevented: boolean } };
  navigateToTab: (key: string) => void;
};

export const TabBar = ({ state, emitter, navigateToTab }: Props) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const tab = (route: { key: string; name: string }, i: number) => {
    const on = state.index === i;
    const info = TABS[route.name];
    const color = on ? theme.ink : theme.soft;
    return (
      <Press
        key={route.key}
        accessibilityRole="tab"
        accessibilityLabel={info.label}
        accessibilityState={{ selected: on }}
        onPress={() => {
          const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!on && !e.defaultPrevented) navigateToTab(route.key);
        }}
        style={styles.tab}>
        <Icon name={info.icon} color={color} weight={on ? 2.4 : 1.9} />
        <Text v="tiny" maxFontSizeMultiplier={1.3} style={{ color }}>
          {info.label}
        </Text>
      </Press>
    );
  };
  return (
    <View style={[styles.bar, { paddingBottom: insets.bottom, backgroundColor: theme.card, borderTopColor: theme.line }]}>
      {tab(state.routes[0], 0)}
      <View style={styles.middle}>
        <Squish
          accessibilityLabel="Add a note"
          accessibilityHint="Hold to start speaking right away"
          onPress={() => router.push('/note')}
          onLongPress={() => {
            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
            router.push('/note?speak=1');
          }}
          delayLongPress={280}
          style={styles.plus}>
          <Image source={theme.dark ? require('@/assets/images/plus-dark.png') : require('@/assets/images/plus.png')} style={{ width: 88, height: 79 }} />
        </Squish>
      </View>
      {tab(state.routes[1], 1)}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, height: 64, alignItems: 'center', justifyContent: 'center', gap: 3 },
  middle: { width: 104, alignItems: 'center' },
  plus: { marginTop: -26 },
});
