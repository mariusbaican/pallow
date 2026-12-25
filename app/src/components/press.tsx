import { useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { cubicBezier, useReducedMotion } from 'react-native-reanimated';

const EASE_OUT = cubicBezier(0.23, 1, 0.32, 1);
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, 'style' | 'children'> & { style?: StyleProp<ViewStyle>; children: React.ReactNode; row?: boolean; tint?: string };

/** Buttons sink a little; full-width rows tint instead, so the page doesn't seem to squish. */
export const Press = ({ style, children, row, tint, onPressIn, onPressOut, disabled, ...props }: Props) => {
  const [down, setDown] = useState(false);
  const reduced = useReducedMotion();
  return (
    <AnimatedPressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      {...props}
      onPressIn={(e) => { setDown(true); onPressIn?.(e); }}
      onPressOut={(e) => { setDown(false); onPressOut?.(e); }}
      style={[
        style,
        row
          ? { backgroundColor: down ? tint : 'transparent' }
          : { transform: [{ scale: down && !reduced ? 0.97 : 1 }], ...(down && reduced ? { opacity: 0.7 } : null), transitionProperty: ['transform', 'opacity'], transitionDuration: 130, transitionTimingFunction: EASE_OUT },
      ]}>
      {children}
    </AnimatedPressable>
  );
};
