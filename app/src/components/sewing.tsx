import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { G, Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { cushionPath, walk } from '@/utils/cushion-path';

import { PATHS, type IconName } from './icon';

const W = 132;
const H = 118;
const OUTLINE = cushionPath(0, 0, W, H, 1.2);
const CLOTH = cushionPath(6, 6, W - 12, H - 12, 1.15);
const SEAM = cushionPath(15, 15, W - 30, H - 30, 1.1);
const STEPS = 120;
const { length: LENGTH, xs: XS, ys: YS } = walk(SEAM, STEPS);

/** What Pallow looks for in a note, one cushion at a time. */
const KINDS: { icon: IconName; color: string }[] = [
  { icon: 'heart', color: '#F59BAD' },
  { icon: 'cake', color: '#FFD65C' },
  { icon: 'job', color: '#A9C8F0' },
  { icon: 'paw', color: '#92D3AF' },
  { icon: 'gift', color: '#BDB0F2' },
  { icon: 'food', color: '#F4845F' },
];

const Cover = Animated.createAnimatedComponent(Path);

/** Sews one cushion after another for as long as the sorting takes. */
export const Sewing = () => {
  const still = useReducedMotion();
  const [at, setAt] = useState(0);
  const sewn = useSharedValue(still ? 1 : 0);
  const hop = useSharedValue(0);
  const kind = KINDS[at % KINDS.length];

  useEffect(() => {
    if (still) {
      const t = setInterval(() => setAt((n) => n + 1), 1600);
      return () => clearInterval(t);
    }
    const next = () => setAt((n) => n + 1);
    sewn.set(0);
    hop.set(at ? withSequence(withTiming(1, { duration: 80 }), withSpring(0, { duration: 500, dampingRatio: 0.4 })) : 0);
    sewn.set(withDelay(at ? 180 : 60, withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.quad) }, (done) => {
      if (done) scheduleOnRN(next);
    })));
  }, [at, hop, sewn, still]);

  // The thread is there from the start under a strip of the same cloth, which pulls back as the needle passes.
  const cover = useAnimatedProps(() => ({ strokeDashoffset: -sewn.get() * LENGTH }));
  const needle = useAnimatedStyle(() => {
    const p = sewn.get() * STEPS;
    const i = Math.min(STEPS - 1, Math.floor(p));
    const x = XS[i] + (XS[i + 1] - XS[i]) * (p - i);
    const y = YS[i] + (YS[i + 1] - YS[i]) * (p - i);
    const dip = Math.sin(sewn.get() * Math.PI * 26);
    return { opacity: sewn.get() > 0 && sewn.get() < 1 ? 1 : 0, transform: [{ translateX: x }, { translateY: y }, { rotate: `${38 + dip * 9}deg` }] };
  });
  const body = useAnimatedStyle(() => ({ transformOrigin: 'bottom', transform: [{ scaleX: 1 + hop.get() * 0.1 }, { scaleY: 1 - hop.get() * 0.16 }] }));

  return (
    <View style={{ width: W, height: H }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Animated.View style={body}>
        <Svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} fill="none">
          <Path d={OUTLINE} fill="#262A66" />
          <Path d={CLOTH} fill={kind.color} />
          <Path d={SEAM} stroke="#262A66" strokeWidth={2.6} strokeDasharray={[7, 5.5]} strokeLinecap="round" />
          <Cover d={SEAM} stroke={kind.color} strokeWidth={6} strokeDasharray={[LENGTH + 2, LENGTH + 2]} animatedProps={cover} />
          <G transform="translate(42 35) scale(2)">
            <Path d={PATHS[kind.icon]} stroke="#20234F" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          </G>
        </Svg>
      </Animated.View>
      {still ? null : (
        <Animated.View style={[styles.needle, needle]}>
          <Svg width={12} height={46} viewBox="0 0 12 46" fill="none">
            <Path d="M6 46C4.500 34 3 18 3.500 7a2.500 2.500 0 0 1 5 0C9 18 7.500 34 6 46z" fill="#E9EBF6" stroke="#262A66" strokeWidth={1.6} strokeLinejoin="round" />
            <Path d="M6 6v5" stroke="#262A66" strokeWidth={1.8} strokeLinecap="round" />
          </Svg>
        </Animated.View>
      )}
    </View>
  );
};

/** The needle turns around its point, which is what follows the seam. */
const styles = StyleSheet.create({ needle: { position: 'absolute', left: -6, top: -46, width: 12, height: 46, transformOrigin: 'bottom' } });
