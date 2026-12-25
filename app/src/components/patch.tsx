import Svg, { G, Path } from 'react-native-svg';

import { cushionPath } from '@/utils/cushion-path';

import { PATHS, type IconName } from './icon';

const OUT = cushionPath(0, 0, 50, 46, 0.62);
const SEAM = cushionPath(4.5, 4.5, 41, 37, 0.58);

/** A sewn-on patch with a picture of what it's about. */
export const Patch = ({ icon, color, size = 42 }: { icon: IconName; color: string; size?: number }) => (
  <Svg width={size} height={size * 0.92} viewBox="0 0 50 46" fill="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Path d={OUT} fill={color} />
    {size > 30 ? <Path d={SEAM} stroke="#262A66" strokeOpacity={0.45} strokeWidth={1.5} strokeDasharray={[3.6, 3.2]} strokeLinecap="round" /> : null}
    <G transform={size > 30 ? 'translate(13.6 11.6) scale(0.95)' : 'translate(9.4 7.4) scale(1.3)'}>
      <Path d={PATHS[icon]} stroke="#20234F" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" />
    </G>
  </Svg>
);
