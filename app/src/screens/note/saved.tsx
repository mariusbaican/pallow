import * as Haptics from 'expo-haptics';
import { useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Cushion } from '@/components/cushion';
import { Press } from '@/components/press';
import { Sofa } from '@/components/sofa';
import { Text } from '@/components/text';
import type { Receipt } from '@/db/queries';
import { EDGE, useTheme } from '@/theme';
import type { CushionName } from '@/utils/cushions';
import { thanksLine } from '@/utils/lines';

const FALL = 430;
const GAP = 170;
const START = 180;

type DropProps = { name: string; design: CushionName; size: number; x: number; y: number; tilt: number; order: number; from: number };

/** Falls, squashes against the seat, and settles. */
const Drop = ({ name, design, size, x, y, tilt, order, from }: DropProps) => {
  const reduced = useReducedMotion();
  const fall = useSharedValue(reduced ? 0 : -from);
  const squash = useSharedValue(0);
  const turn = useSharedValue(reduced ? tilt : tilt - 14);
  const show = useSharedValue(reduced ? 0 : 1);
  useEffect(() => {
    if (reduced) {
      show.set(withDelay(order * 90, withTiming(1, { duration: 250 })));
      return;
    }
    const wait = START + order * GAP;
    // Gravity: the one place a movement should speed up.
    fall.set(withDelay(wait, withTiming(0, { duration: FALL, easing: Easing.in(Easing.quad) })));
    turn.set(withDelay(wait, withTiming(tilt, { duration: FALL })));
    squash.set(withDelay(wait + FALL, withSequence(withTiming(1, { duration: 90 }), withSpring(0, { duration: 650, dampingRatio: 0.35 }))));
    const thud = setTimeout(() => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light), wait + FALL);
    return () => clearTimeout(thud);
  }, [fall, order, reduced, show, squash, tilt, turn]);
  const style = useAnimatedStyle(() => {
    const s = squash.get();
    return {
      opacity: show.get(),
      transform: [{ translateY: fall.get() + s * size * 0.09 }, { rotate: `${turn.get()}deg` }, { scaleX: 1 + s * 0.14 }, { scaleY: 1 - s * 0.18 }],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', left: x, top: y }, style]}>
      <Cushion name={name} design={design} size={size} />
    </Animated.View>
  );
};

type Props = { receipt: Receipt; waiting: boolean; onDone: () => void; onAnother: () => void; onUndo: () => void };

export const Saved = ({ receipt, waiting, onDone, onAnother, onUndo }: Props) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { width, height } = useWindowDimensions();
  // Whatever is left between the words and the floor.
  const sofa = Math.min(width - 24, 380, (height * 0.63 - insets.top - 165) / 0.76);
  const unit = sofa / 360;

  const friends = receipt.people.slice(0, 5);
  const n = friends.length;
  const size = [150, 150, 124, 104, 92, 84][n] * unit;
  const room = 246 * unit;
  const step = n > 1 ? Math.min(size * 0.88, (room - size) / (n - 1)) : 0;
  const left = (sofa - (size + step * (n - 1))) / 2;
  const seat = 204 * unit;

  const title = waiting ? 'Kept for later' : 'All settled in';
  const line = waiting ? 'It’s waiting on your People page.' : thanksLine(receipt.people, receipt.noteId, receipt.added.length === receipt.people.length && n === 1);

  const words = useSharedValue(0);
  const dip = useSharedValue(0);
  const landed = START + Math.max(0, n - 1) * GAP + FALL;
  useEffect(() => {
    words.set(withDelay(reduced ? 0 : landed - 120, withTiming(1, { duration: 280, easing: Easing.bezier(0.23, 1, 0.32, 1) })));
    if (!reduced) {
      dip.set(withDelay(START + FALL, withSequence(withTiming(6, { duration: 90 }), withSpring(0, { duration: 600, dampingRatio: 0.45 }))));
    }
    AccessibilityInfo.announceForAccessibility(`${title}. ${line}`);
    // Plays once, for this note.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const wordStyle = useAnimatedStyle(() => ({ opacity: words.get(), transform: [{ translateY: reduced ? 0 : (1 - words.get()) * 14 }] }));
  const sofaStyle = useAnimatedStyle(() => ({ transform: [{ translateY: dip.get() }] }));

  const ground = theme.dark ? '#262A66' : theme.butter;
  const ink = theme.dark ? '#FFFFFF' : '#20234F';
  return (
    <View style={{ flex: 1, backgroundColor: ground, paddingTop: insets.top }}>
      <Animated.View style={[styles.words, wordStyle]}>
        <Text v="title" center style={{ color: ink, fontSize: 38, lineHeight: 42 }}>{title}</Text>
        <Text center style={{ color: ink, fontSize: 18, lineHeight: 25 }}>{line}</Text>
      </Animated.View>
      <View style={[styles.floor, { backgroundColor: theme.floor, paddingBottom: insets.bottom + 14 }]}>
        <Animated.View style={[{ position: 'absolute', alignSelf: 'center', top: -sofa * 0.76 }, sofaStyle]}>
          <Sofa width={sofa}>
            {friends.map((p, i) => (
              <Drop key={p.id} order={i} name={p.name} design={p.cushion} size={size} x={left + step * i} y={seat - size * 0.88} tilt={n === 1 ? -3 : (i % 2 ? 1 : -1) * 4} from={height * 0.62} />
            ))}
          </Sofa>
        </Animated.View>
        <View style={styles.actions}>
          <Press onPress={onUndo} style={styles.undo} accessibilityLabel="Undo">
            <Text v="strong" style={{ color: ink }}>Undo</Text>
          </Press>
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <Button title="Add another" kind="outline" onPress={onAnother} style={{ flex: 1, paddingHorizontal: 8 }} />
            <Button title="Done" onPress={onDone} style={{ flex: 1 }} />
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  words: { flex: 1, paddingHorizontal: 32, paddingTop: 56, gap: 8 },
  floor: { height: '37%', justifyContent: 'flex-end' },
  actions: { paddingHorizontal: EDGE, gap: 6 },
  undo: { alignSelf: 'center', minHeight: 44, paddingHorizontal: 24, justifyContent: 'center' },
});
