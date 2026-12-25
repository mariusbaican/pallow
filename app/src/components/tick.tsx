import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/theme';

import { Icon } from './icon';

/** A tick box. The tick springs in, so a tap is felt as well as seen. */
export const Tick = ({ on, size = 30, border }: { on: boolean; size?: number; border?: string }) => {
  const theme = useTheme();
  const still = useReducedMotion();
  const show = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    if (still) show.set(on ? 1 : 0);
    else show.set(on ? withSpring(1, { duration: 320, dampingRatio: 0.55 }) : withTiming(0, { duration: 110 }));
  }, [on, show, still]);
  const filled = useAnimatedStyle(() => ({ opacity: Math.min(1, show.get() * 2), transform: [{ scale: 0.6 + show.get() * 0.4 }] }));
  const radius = size / 3;
  return (
    <View style={{ width: size, height: size, borderRadius: radius, borderWidth: 2, borderColor: on ? 'transparent' : (border ?? theme.soft) }}>
      <Animated.View style={[styles.fill, { borderRadius: radius, backgroundColor: theme.primary }, filled]}>
        <Icon name="check" color={theme.dark ? theme.onPrimary : theme.accent} size={size * 0.66} weight={3} />
      </Animated.View>
    </View>
  );
};

/**
 * Ticking something off: the tick is seen for a moment before the line goes. Leaving the page
 * in that moment still counts.
 */
export const useTickOff = (onDone: () => void) => {
  const [ticked, setTicked] = useState(false);
  const save = useRef(onDone);
  const wait = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    save.current = onDone;
  });
  useEffect(
    () => () => {
      if (!wait.current) return;
      clearTimeout(wait.current);
      save.current();
    },
    [],
  );
  const tick = () => {
    if (wait.current) {
      // Tapped by mistake: a second tap takes it back.
      clearTimeout(wait.current);
      wait.current = null;
      return setTicked(false);
    }
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setTicked(true);
    wait.current = setTimeout(() => {
      wait.current = null;
      save.current();
    }, 650);
  };
  return [ticked, tick] as const;
};

const styles = StyleSheet.create({ fill: { position: 'absolute', left: -2, top: -2, right: -2, bottom: -2, alignItems: 'center', justifyContent: 'center' } });
