import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

/** The drawing is 400 x 292. Cushions stand on the seat, between the arms. */
export const SOFA = { width: 400, height: 292, seat: 203, room: 264 };
/** How much of the drawing stands above the line where wall meets floor, as a share of its width. */
export const ABOVE_FLOOR = 0.64;

/** The big sofa. Whatever is passed as children sits on the seat, behind the arms. */
export const Sofa = ({ width, children }: { width: number; children?: React.ReactNode }) => (
  <View style={{ width, height: (width * SOFA.height) / SOFA.width }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Image source={require('@/assets/images/sofa-back.webp')} style={StyleSheet.absoluteFill} />
    {children}
    <Image source={require('@/assets/images/sofa-front.webp')} style={StyleSheet.absoluteFill} pointerEvents="none" />
  </View>
);

/** Where cushions go: side by side, overlapping only as much as it takes to fit. */
export const seating = (count: number, sofa: number, sizes: number[]) => {
  const u = sofa / SOFA.width;
  const size = (sizes[count] ?? sizes[sizes.length - 1]) * u;
  const room = SOFA.room * u;
  const step = count > 1 ? Math.min(size * 0.9, (room - size) / (count - 1)) : 0;
  const left = (sofa - (size + step * (count - 1))) / 2;
  return Array.from({ length: count }, (_, i) => ({ size, x: left + step * i, y: SOFA.seat * u - size * 0.86, tilt: count === 1 ? -3 : (i % 2 ? 1 : -1) * 4 }));
};

/** The soft shadow under a cushion on the seat. */
export const SeatShadow = ({ size }: { size: number }) => (
  <View style={{ position: 'absolute', left: size * 0.09, top: size * 0.82, width: size * 0.82, height: size * 0.11, borderRadius: size, backgroundColor: '#262A66', opacity: 0.32 }} />
);
