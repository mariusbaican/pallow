import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

const Feather = ({ angle, reach, turn, size, late }: { angle: number; reach: number; turn: number; size: number; late: number }) => {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withTiming(1, { duration: 1500 + late, easing: Easing.linear }));
  }, [late, t]);
  const style = useAnimatedStyle(() => {
    const p = t.get();
    // Out with a puff, then down slowly, swaying.
    const puff = 1 - (1 - Math.min(1, p * 3.2)) ** 3;
    const drift = Math.max(0, p - 0.18);
    return {
      opacity: p === 0 || p === 1 ? 0 : Math.min(1, (1 - p) * 2.6),
      transform: [
        { translateX: Math.cos(angle) * reach * puff + Math.sin(p * 9 + angle) * 9 * Math.min(1, drift * 4) },
        { translateY: Math.sin(angle) * reach * puff + drift * drift * 150 },
        { rotate: `${turn + Math.sin(p * 9 + angle) * 38}deg` },
      ],
    };
  });
  return (
    <Animated.View style={[styles.feather, style]}>
      <Svg width={size} height={size * 0.52} viewBox="0 0 30 16" fill="none">
        <Path d="M2 13C6 3 17-1 28 3 27 11 15 16 5 13.500L2 13z" fill="#FFFFFF" stroke="#262A66" strokeOpacity={0.22} strokeWidth={1} />
        <Path d="M1 14C9 11 16 8 24 5" stroke="#A9C8F0" strokeWidth={1.4} strokeLinecap="round" />
      </Svg>
    </Animated.View>
  );
};

/** A few feathers from a squashed cushion. Goes off each time `burst` goes up. Put it where they come from. */
export const Feathers = ({ burst, count = 3, reach = 46 }: { burst: number; count?: number; reach?: number }) => {
  const still = useReducedMotion();
  if (still) return null;
  return (
    <View pointerEvents="none" style={styles.from} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {[burst - 2, burst - 1, burst].filter((b) => b > 0).map((b) =>
        Array.from({ length: count }, (_, i) => {
          // Looks random, but every burst is its own and never flickers.
          const mix = Math.abs(Math.sin(b * 12.9 + i * 78.2));
          return <Feather key={`${b}-${i}`} angle={-Math.PI * (0.12 + (0.76 * (i + mix)) / count)} reach={reach * (0.8 + mix * 0.6)} turn={mix * 140 - 70} size={24 + mix * 10} late={mix * 400} />;
        }),
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  from: { position: 'absolute', left: '50%', top: '16%', width: 0, height: 0 },
  feather: { position: 'absolute', left: -14, top: -7 },
});
