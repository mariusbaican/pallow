import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

/** The big sofa. Whatever is passed as children sits between its back and its seat. */
export const Sofa = ({ width, children }: { width: number; children?: React.ReactNode }) => {
  const height = (width * 302) / 360;
  return (
    <View style={{ width, height }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={require('@/assets/images/sofa-back.webp')} style={StyleSheet.absoluteFill} />
      {children}
      <Image source={require('@/assets/images/sofa-front.webp')} style={StyleSheet.absoluteFill} pointerEvents="none" />
    </View>
  );
};
