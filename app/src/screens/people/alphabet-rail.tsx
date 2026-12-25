import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { Text } from '@/components/text';
import { useTheme } from '@/theme';

const STEP = 17;

/** Slide along the edge to jump through a long list. */
export const AlphabetRail = ({ letters, onLetter }: { letters: string[]; onLetter: (index: number) => void }) => {
  const theme = useTheme();
  const [at, setAt] = useState<number | null>(null);
  const last = useSharedValue(-1);
  const count = letters.length;

  const go = (i: number) => {
    setAt(i);
    void Haptics.selectionAsync();
    onLetter(i);
  };
  // Only a change of letter reaches React, not every movement of the finger.
  const move = (y: number) => {
    'worklet';
    const i = Math.max(0, Math.min(count - 1, Math.floor(y / STEP)));
    if (last.get() === i) return;
    last.set(i);
    scheduleOnRN(go, i);
  };
  const slide = Gesture.Pan()
    .minDistance(0)
    .onBegin((e) => move(e.y))
    .onUpdate((e) => move(e.y))
    .onFinalize(() => {
      last.set(-1);
      scheduleOnRN(setAt, null);
    });

  return (
    <View style={styles.holder} pointerEvents="box-none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {at !== null ? (
        <View style={[styles.bubble, { backgroundColor: theme.primary }]}>
          <Text v="title" color="onPrimary">{letters[at]}</Text>
        </View>
      ) : null}
      <GestureDetector gesture={slide}>
        <View style={styles.rail}>
          {letters.map((l, i) => (
            <Text key={l} v="tiny" allowFontScaling={false} style={[styles.letter, at === i && { color: theme.ink }]}>{l}</Text>
          ))}
        </View>
      </GestureDetector>
    </View>
  );
};

const styles = StyleSheet.create({
  holder: { position: 'absolute', right: 0, top: 0, bottom: 0, justifyContent: 'center', flexDirection: 'row', alignItems: 'center' },
  rail: { width: 28, alignItems: 'center' },
  letter: { height: STEP, lineHeight: STEP, fontSize: 11 },
  bubble: { width: 60, height: 60, borderRadius: 20, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
});
