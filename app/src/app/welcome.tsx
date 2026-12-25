import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Cushion } from '@/components/cushion';
import { Press } from '@/components/press';
import { Sofa } from '@/components/sofa';
import { Text } from '@/components/text';
import { setSetting } from '@/db/queries';
import { FONT, useTheme } from '@/theme';

/** One screen, then straight into a first note. */
export default function Welcome() {
  const router = useRouter();
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const ink = theme.dark ? '#FFFFFF' : '#20234F';
  const sofa = Math.min(width * 0.84, height * 0.42, 360);
  const u = sofa / 360;
  const enter = (first: boolean) => {
    setSetting('welcomed', 'yes');
    if (first) setTimeout(() => router.push('/note'), 60);
  };
  return (
    <View style={{ flex: 1, backgroundColor: theme.dark ? theme.indigo : theme.butter }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 28 }}>
        <View style={{ alignItems: 'center', paddingHorizontal: 28, gap: 2, flexGrow: 1 }}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={1.1} style={{ fontFamily: FONT.display, fontSize: Math.min(92, width * 0.225), lineHeight: Math.min(112, width * 0.275), color: ink }}>Pallow</Text>
          <Text center style={{ color: ink, fontSize: 20, lineHeight: 28, fontFamily: FONT.medium, maxWidth: 320 }}>Say what’s new with a friend. Pallow remembers it for you.</Text>
        </View>
        <View style={[styles.floor, { backgroundColor: theme.floor, paddingBottom: insets.bottom + 14, marginTop: sofa * 0.72 + 24 }]}>
          <View style={{ position: 'absolute', alignSelf: 'center', top: -sofa * 0.72 }}>
            <Sofa width={sofa}>
              <View style={{ position: 'absolute', left: 58 * u, top: 92 * u, transform: [{ rotate: '-7deg' }] }}><Cushion name="Ana" design="rose-stripe" size={112 * u} /></View>
              <View style={{ position: 'absolute', left: 192 * u, top: 92 * u, transform: [{ rotate: '7deg' }] }}><Cushion name="Tom" design="sky-line" size={112 * u} /></View>
              <View style={{ position: 'absolute', left: 124 * u, top: 102 * u }}><Cushion name="Mihai" design="ink-gingham" size={114 * u} /></View>
            </Sofa>
          </View>
          <View style={{ height: sofa * 0.2 }} />
          <Text center style={{ color: ink, fontSize: 15.5 }}>No account. Your friends stay on your phone.</Text>
          <Button title="Tell it about a friend" onPress={() => enter(true)} />
          <Press onPress={() => enter(false)} style={styles.look}><Text v="strong" style={{ color: ink }}>Look around first</Text></Press>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  floor: { paddingHorizontal: 20, gap: 12, justifyContent: 'flex-end' },
  look: { alignSelf: 'center', minHeight: 44, paddingHorizontal: 20, justifyContent: 'center' },
});
