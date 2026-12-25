import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { FONT } from '@/theme';
import { CUSHIONS, type CushionName } from '@/utils/cushions';
import { firstName, initials } from '@/utils/names';

import { Text } from './text';

/** A friend's cushion. Small ones carry initials; from 72 up, the sewn-on tag has room for a first name. */
export const Cushion = ({ name, design, size = 44 }: { name: string; design: CushionName; size?: number }) => {
  const big = size >= 72;
  const label = big ? firstName({ name }) : initials(name);
  const font = big ? Math.min(size * 0.17, (size * 0.92) / Math.max(4, label.length)) * 1.05 : size * 0.29;
  return (
    <View style={{ width: size, height: size * 0.9 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={CUSHIONS[design]} style={StyleSheet.absoluteFill} contentFit="contain" recyclingKey={design} />
      <View style={styles.center}>
        <View style={{ backgroundColor: '#FFFFFF', borderRadius: size * 0.075, paddingHorizontal: size * 0.07, paddingVertical: size * 0.022, maxWidth: size * 0.78 }}>
          <Text allowFontScaling={false} numberOfLines={1} accessibilityRole="none" style={{ fontFamily: FONT.bold, fontSize: font, lineHeight: font * 1.28, color: '#20234F' }}>
            {label}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({ center: { position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' } });
