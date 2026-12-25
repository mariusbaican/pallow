import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Cushion } from '@/components/cushion';
import { Feathers } from '@/components/feathers';
import { Press } from '@/components/press';
import { ABOVE_FLOOR, seating, SeatShadow, Sofa } from '@/components/sofa';
import { Squish } from '@/components/squish';
import { Text } from '@/components/text';
import type { Receipt } from '@/db/queries';
import { EDGE, useTheme } from '@/theme';
import type { CushionName } from '@/utils/cushions';
import { thanksLine } from '@/utils/lines';

const FALL = 430;
const GAP = 170;
const START = 180;

/** Notes are kept many times, so the cushions don't always arrive the same way. */
type Way = 'drop' | 'bounce' | 'toss';
const WAYS: Way[] = ['drop', 'toss', 'bounce'];

type DropProps = { name: string; design: CushionName; size: number; x: number; y: number; tilt: number; order: number; from: number; way: Way };

/** Arrives, squashes against the seat, loses a feather or two, and settles. After that it can be poked. */
const Drop = ({ name, design, size, x, y, tilt, order, from, way }: DropProps) => {
  const reduced = useReducedMotion();
  /** 0 in the air, 1 on the seat. */
  const down = useSharedValue(reduced ? 1 : 0);
  const again = useSharedValue(0);
  const squash = useSharedValue(0);
  const show = useSharedValue(reduced ? 0 : 1);
  const [landed, setLanded] = useState(0);
  const side = order % 2 ? 1 : -1;
  useEffect(() => {
    if (reduced) {
      show.set(withDelay(order * 90, withTiming(1, { duration: 250 })));
      return;
    }
    const wait = START + order * GAP;
    const squish = (much: number) => withSequence(withTiming(much, { duration: 90 }), withSpring(0, { duration: 650, dampingRatio: 0.35 }));
    // Gravity: the one place a movement should speed up. A throw keeps its sideways speed.
    down.set(withDelay(wait, withTiming(1, { duration: FALL, easing: way === 'toss' ? Easing.linear : Easing.in(Easing.quad) })));
    if (way === 'bounce') {
      again.set(withDelay(wait + FALL + 60, withTiming(1, { duration: 360, easing: Easing.linear })));
      squash.set(withDelay(wait + FALL, withSequence(withTiming(1, { duration: 60 }), withTiming(0, { duration: 120 }), withDelay(230, squish(0.6)))));
    } else squash.set(withDelay(wait + FALL, squish(1)));
    const thud = setTimeout(() => {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setLanded(1);
    }, wait + FALL);
    return () => clearTimeout(thud);
  }, [again, down, order, reduced, show, squash, way]);

  const style = useAnimatedStyle(() => {
    const p = down.get();
    const s = squash.get();
    const hop = again.get() * (1 - again.get()) * 4 * size * 0.32;
    const toss = way === 'toss';
    return {
      opacity: show.get(),
      transformOrigin: 'bottom',
      transform: [
        { translateX: toss ? side * from * 0.62 * (1 - p) : 0 },
        { translateY: (toss ? -from * 0.3 * (1 - p * p) - from * 0.55 * p * (1 - p) : -from * (1 - p)) - hop },
        { rotate: `${tilt + (toss ? side * 170 : -14) * (1 - p)}deg` },
        { scaleX: 1 + s * 0.14 },
        { scaleY: 1 - s * 0.2 },
      ],
    };
  });
  const shade = useAnimatedStyle(() => ({ opacity: show.get() * down.get() ** 3, transform: [{ scale: 0.5 + down.get() * 0.5 }] }));
  return (
    <>
      <Animated.View style={[{ position: 'absolute', left: x, top: y, width: size, height: size }, shade]}><SeatShadow size={size} /></Animated.View>
      <Animated.View style={[{ position: 'absolute', left: x, top: y }, style]}>
        <Squish feathers>
          <Cushion name={name} design={design} size={size} />
        </Squish>
      </Animated.View>
      <View pointerEvents="none" style={{ position: 'absolute', left: x, top: y, width: size, height: size }}><Feathers burst={landed} count={3} reach={size * 0.55} /></View>
    </>
  );
};

type Props = { receipt: Receipt; waiting: boolean; onDone: () => void; onAnother: () => void; onUndo: () => void };

export const Saved = ({ receipt, waiting, onDone, onAnother, onUndo }: Props) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const { width, height } = useWindowDimensions();
  // Whatever is left between the words and the floor.
  const sofa = Math.min(width - 16, 430, (height * 0.63 - insets.top - 165) / ABOVE_FLOOR);

  const friends = receipt.people.slice(0, 5);
  const n = friends.length;
  const seats = seating(n, sofa, [150, 150, 128, 100, 86, 78]);
  const way = WAYS[receipt.noteId % WAYS.length];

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
        <Animated.View style={[{ position: 'absolute', alignSelf: 'center', top: -sofa * ABOVE_FLOOR }, sofaStyle]}>
          <Sofa width={sofa}>
            {friends.map((p, i) => (
              <Drop key={p.id} order={i} name={p.name} design={p.cushion} {...seats[i]} from={height * 0.62} way={way} />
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
