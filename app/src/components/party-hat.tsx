import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

/** Worn on the day itself. Sits on the corner of a cushion. */
export const PartyHat = ({ size }: { size: number }) => (
  <View pointerEvents="none" style={{ position: 'absolute', right: -size * 0.28, top: -size * 0.62, transform: [{ rotate: '24deg' }] }}>
    <Svg width={size} height={size * 1.15} viewBox="0 0 40 46" fill="none">
      <Path d="M20 8L35 41C26 45 14 45 5 41z" fill="#F4845F" stroke="#262A66" strokeWidth={2.4} strokeLinejoin="round" />
      <Path d="M15.500 18.500L25 19.500M11 28.500L30 31M7 37.500L25 42" stroke="#FFD65C" strokeWidth={3.4} strokeLinecap="round" />
      <Circle cx={20} cy={7} r={5} fill="#FFD65C" stroke="#262A66" strokeWidth={2.2} />
    </Svg>
  </View>
);
