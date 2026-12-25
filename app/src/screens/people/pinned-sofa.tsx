import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';

import { useRouter } from '@/hooks/use-router';
import { Cushion } from '@/components/cushion';
import { SeatShadow } from '@/components/sofa';
import { Squish } from '@/components/squish';
import type { Person } from '@/db/queries';
import { EDGE } from '@/theme';

const HEIGHT = 126;
const SEAT = 92;
const SIZE = 78;
const ARM = { width: 50, height: 99 };
const C = { body: '#4E56B8', light: '#6A73D6', shade: '#3D449C', deep: '#2B307C', thread: '#FFD65C', leg: '#C98549' };

/** A sofa as wide as it needs to be: soft humps along the back, a seat and a base. The arms go on top, over the cushions. */
const Frame = ({ width: w }: { width: number }) => {
  const from = 22;
  const to = w - 22;
  const humps = Math.max(2, Math.round((to - from) / 110));
  const step = (to - from) / humps;
  const seams = Array.from({ length: humps - 1 }, (_, i) => from + step * (i + 1));
  const top = Array.from({ length: humps }, (_, i) => `Q${from + step * (i + 0.5)} ${i === 0 || i === humps - 1 ? 1 : 3} ${from + step * (i + 1)} ${i === humps - 1 ? 18 : 12}`).join('');
  return (
    <Svg width={w} height={HEIGHT} style={StyleSheet.absoluteFill}>
      <Path d={`M38 112v11M${w - 38} 112v11`} stroke={C.leg} strokeWidth={9} strokeLinecap="round" />
      <Path d={`M${from} 18${top}V104H${from}z`} fill={C.body} />
      {seams.map((x) => <Path key={x} d={`M${x} 13Q${x - 3} 48 ${x} 84`} stroke={C.shade} strokeWidth={2.5} strokeLinecap="round" fill="none" />)}
      <Rect x={26} y={82} width={w - 52} height={22} rx={10} fill={C.light} />
      <Path d={`M46 95.500H${w - 46}`} stroke={C.thread} strokeWidth={1.8} strokeDasharray={[6, 5]} strokeLinecap="round" />
      <Rect x={22} y={102} width={w - 44} height={14} rx={6} fill={C.deep} />
    </Svg>
  );
};

const Seat = ({ person, drop }: { person: Pick<Person, 'id' | 'name' | 'cushion'>; drop: boolean }) => {
  const router = useRouter();
  const still = useReducedMotion();
  const up = useSharedValue(0);
  const squash = useSharedValue(0);
  useEffect(() => {
    if (!drop || still) return;
    up.set(withSequence(withTiming(1, { duration: 0 }), withDelay(260, withTiming(0, { duration: 300, easing: Easing.in(Easing.quad) }))));
    squash.set(withDelay(560, withSequence(withTiming(1, { duration: 80 }), withSpring(0, { duration: 550, dampingRatio: 0.35 }))));
  }, [drop, squash, still, up]);
  const style = useAnimatedStyle(() => ({
    opacity: 1 - up.get() ** 4,
    transformOrigin: 'bottom',
    transform: [{ translateY: -up.get() * 130 }, { rotate: `${up.get() * -12}deg` }, { scaleX: 1 + squash.get() * 0.12 }, { scaleY: 1 - squash.get() * 0.18 }],
  }));
  return (
    <View>
      <SeatShadow size={SIZE} />
      <Animated.View style={style}>
        <Squish accessibilityLabel={person.name} onPress={() => router.push(`/person/${person.id}`)}>
          <Cushion name={person.name} design={person.cushion} size={SIZE} />
        </Squish>
      </Animated.View>
    </View>
  );
};

/** The friends someone keeps closest, always one tap away. */
export const PinnedSofa = ({ people }: { people: Pick<Person, 'id' | 'name' | 'cushion'>[] }) => {
  const [width, setWidth] = useState(0);
  /** Pinned on their page, they drop onto the sofa when you come back to it. */
  const [fresh, setFresh] = useState<number[]>([]);
  const seen = useRef<number[] | null>(null);
  const ids = people.map((p) => p.id).join();
  useFocusEffect(
    useCallback(() => {
      const here = ids.split(',').map(Number);
      if (seen.current) setFresh(here.filter((id) => !seen.current!.includes(id)));
      seen.current = here;
    }, [ids]),
  );
  return (
    <View style={styles.sofa} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width ? <Frame width={width} /> : null}
      <ScrollView horizontal overScrollMode="never" showsHorizontalScrollIndicator={false} style={styles.seats} contentContainerStyle={styles.friends}>
        {people.map((p) => <Seat key={p.id} person={p} drop={fresh.includes(p.id)} />)}
      </ScrollView>
      <Image source={require('@/assets/images/sofa-arm.webp')} style={[styles.arm, { left: 0 }]} pointerEvents="none" />
      <Image source={require('@/assets/images/sofa-arm.webp')} style={[styles.arm, { right: 0, transform: [{ scaleX: -1 }] }]} pointerEvents="none" />
    </View>
  );
};

const styles = StyleSheet.create({
  sofa: { marginHorizontal: EDGE, height: HEIGHT },
  seats: { position: 'absolute', left: 30, right: 30, top: 0, height: SEAT + 6 },
  friends: { flexGrow: 1, justifyContent: 'center', alignItems: 'flex-end', paddingHorizontal: 18, paddingBottom: 0, gap: 1 },
  arm: { position: 'absolute', bottom: HEIGHT - 118, ...ARM },
});
