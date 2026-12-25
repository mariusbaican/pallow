import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useRouter } from '@/hooks/use-router';
import { Button } from '@/components/button';
import { Cushion } from '@/components/cushion';
import { Press } from '@/components/press';
import { Scroll } from '@/components/scroll';
import { ABOVE_FLOOR, seating, SeatShadow, Sofa } from '@/components/sofa';
import { Squish } from '@/components/squish';
import { Text } from '@/components/text';
import { setSetting } from '@/db/queries';
import { FONT, useTheme } from '@/theme';
import type { CushionName } from '@/utils/cushions';

const HELLO: [string, CushionName][] = [['Ana', 'rose-stripe'], ['Mihai', 'ink-gingham'], ['Tom', 'sky-line']];

/** One screen, then straight into a first note. */
export default function Welcome() {
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const ink = theme.dark ? '#FFFFFF' : '#20234F';
  const sofa = Math.min(width * 0.94, height * 0.5, 430);
  const seats = seating(3, sofa, [0, 0, 0, 100]);
  const enter = (first: boolean) => {
    setSetting('welcomed', 'yes');
    if (first) setTimeout(() => router.push('/note'), 60);
  };
  return (
    <View style={{ flex: 1, backgroundColor: theme.dark ? theme.indigo : theme.butter }}>
      <Scroll contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 28 }}>
        <View style={{ alignItems: 'center', paddingHorizontal: 28, gap: 2, flexGrow: 1 }}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={1.1} style={{ fontFamily: FONT.display, fontSize: Math.min(92, width * 0.225), lineHeight: Math.min(112, width * 0.275), color: ink }}>Pallow</Text>
          <Text center style={{ color: ink, fontSize: 20, lineHeight: 28, fontFamily: FONT.medium, maxWidth: 320 }}>Say what’s new with a friend. Pallow remembers it for you.</Text>
        </View>
        <View style={[styles.floor, { backgroundColor: theme.floor, paddingBottom: insets.bottom + 14, marginTop: sofa * ABOVE_FLOOR + 24 }]}>
          <View style={{ position: 'absolute', alignSelf: 'center', top: -sofa * ABOVE_FLOOR }}>
            <Sofa width={sofa}>
              {HELLO.map(([name, design], i) => (
                <View key={name} style={{ position: 'absolute', left: seats[i].x, top: seats[i].y }}>
                  <SeatShadow size={seats[i].size} />
                  <Squish feathers style={{ transform: [{ rotate: `${[-6, 1, 6][i]}deg` }] }}><Cushion name={name} design={design} size={seats[i].size} /></Squish>
                </View>
              ))}
            </Sofa>
          </View>
          <View style={{ height: sofa * 0.12 }} />
          <Text center style={{ color: ink, fontSize: 15.5 }}>No account. Your friends stay on your phone.</Text>
          <Button title="Tell it about a friend" onPress={() => enter(true)} />
          <Press onPress={() => enter(false)} style={styles.look}><Text v="strong" style={{ color: ink }}>Look around first</Text></Press>
        </View>
      </Scroll>
    </View>
  );
}

const styles = StyleSheet.create({
  floor: { paddingHorizontal: 20, gap: 12, justifyContent: 'flex-end' },
  look: { alignSelf: 'center', minHeight: 44, paddingHorizontal: 20, justifyContent: 'center' },
});
