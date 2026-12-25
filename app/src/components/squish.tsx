import * as Haptics from 'expo-haptics';
import { useState, type ReactNode } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';

import { Feathers } from './feathers';

type Props = Omit<PressableProps, 'style' | 'children'> & { children: ReactNode; style?: StyleProp<ViewStyle>; /** Loses a feather or two when pressed. */ feathers?: boolean };

/** Something soft: it gives under the finger and wobbles back. Without `onPress` it's only for fun, so screen readers skip it. */
export const Squish = ({ children, style, feathers, onPress, onPressIn, onPressOut, ...props }: Props) => {
  const still = useReducedMotion();
  const squash = useSharedValue(0);
  const [burst, setBurst] = useState(0);
  const soft = useAnimatedStyle(() => {
    const s = squash.get();
    return { transformOrigin: 'bottom', transform: [{ scaleX: 1 + s * 0.08 }, { scaleY: 1 - s * 0.13 }] };
  });
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessible={!!onPress}
      importantForAccessibility={onPress ? 'auto' : 'no-hide-descendants'}
      {...props}
      style={style}
      onPressIn={(e) => {
        if (!still) squash.set(withTiming(1, { duration: 90 }));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        squash.set(withSpring(0, { duration: 550, dampingRatio: 0.35 }));
        onPressOut?.(e);
      }}
      onPress={(e) => {
        if (feathers) {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setBurst(burst + 1);
        }
        onPress?.(e);
      }}>
      <Animated.View style={soft}>{children}</Animated.View>
      {feathers ? <Feathers burst={burst} count={2} /> : null}
    </Pressable>
  );
};
