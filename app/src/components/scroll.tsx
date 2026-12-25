import type { Ref } from 'react';
import { Platform, StyleSheet, View, type LayoutChangeEvent, type ScrollView, type ScrollViewProps } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedReaction, useAnimatedRef, useAnimatedStyle, useReducedMotion, useScrollOffset, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

/** The most a page moves past its end, and how quickly it's back. */
const GIVE = 22;
const BACK = { duration: 180, dampingRatio: 1 };

/**
 * A page that scrolls. Android stretches everything on it at the top and bottom, and takes its time
 * about it. Here the page gives a little under the finger and is straight back. iPhones have their own.
 */
export const Scroll = ({ ref, onLayout, onContentSizeChange, ...props }: ScrollViewProps & { ref?: Ref<ScrollView> }) => {
  const own = useAnimatedRef<Animated.ScrollView>();
  const offset = useScrollOffset(own);
  const still = useReducedMotion();
  const y = useSharedValue(0);
  const room = useSharedValue(0);
  const size = useSharedValue({ view: 0, content: 0 });
  const held = useSharedValue(false);
  /** Where the finger was when the page ran out. */
  const from = useSharedValue(0);
  const last = useSharedValue(0);

  const measure = (next: { view?: number; content?: number }) => {
    const all = { ...size.get(), ...next };
    size.set(all);
    room.set(all.content - all.view);
  };

  const native = Gesture.Native();
  const pull = Gesture.Pan()
    .activeOffsetY([-6, 6])
    .onStart(() => {
      held.set(true);
      from.set(0);
    })
    .onUpdate((e) => {
      const top = offset.get() <= 0.5 && e.translationY > from.get();
      const end = offset.get() >= room.get() - 0.5 && e.translationY < from.get();
      if (room.get() <= 1 || (!top && !end)) {
        from.set(e.translationY);
        if (y.get() !== 0) y.set(0);
        return;
      }
      const past = e.translationY - from.get();
      y.set(Math.sign(past) * GIVE * (1 - Math.exp(-Math.abs(past) / 110)));
    })
    .onFinalize(() => {
      held.set(false);
      if (y.get() !== 0) y.set(withSpring(0, BACK));
    });

  // Flung into an end, it nudges once instead of stopping dead.
  useAnimatedReaction(
    () => offset.get(),
    (now, before) => {
      const speed = before === null ? 0 : now - before;
      const hit = !held.get() && room.get() > 1 && Math.abs(last.get()) > 9 && ((now <= 0.5 && speed <= 0) || (now >= room.get() - 0.5 && speed >= 0));
      if (hit && y.get() === 0) y.set(withSequence(withTiming(Math.max(-10, Math.min(10, -last.get() * 0.25)), { duration: 60, easing: Easing.out(Easing.quad) }), withSpring(0, BACK)));
      last.set(hit ? 0 : speed);
    },
  );
  const moved = useAnimatedStyle(() => ({ transform: [{ translateY: y.get() }] }));

  const scroll = (
    <Animated.ScrollView
      {...props}
      ref={(node: any) => {
        own(node);
        if (typeof ref === 'function') ref(node);
        else if (ref) ref.current = node;
      }}
      overScrollMode="never"
      onLayout={(e: LayoutChangeEvent) => {
        measure({ view: e.nativeEvent.layout.height });
        onLayout?.(e);
      }}
      onContentSizeChange={(w: number, h: number) => {
        measure({ content: h });
        onContentSizeChange?.(w, h);
      }}
    />
  );
  if (Platform.OS !== 'android' || still) return scroll;
  return (
    <View style={styles.frame}>
      <Animated.View style={[styles.frame, moved]}>
        <GestureDetector gesture={Gesture.Simultaneous(pull, native)}>{scroll}</GestureDetector>
      </Animated.View>
    </View>
  );
};

/** The same for long lists, which take their scroll view as a function. */
export const renderScroll = (props: ScrollViewProps) => <Scroll {...props} />;

const styles = StyleSheet.create({ frame: { flex: 1, overflow: 'hidden' } });
