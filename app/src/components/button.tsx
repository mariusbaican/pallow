import { ActivityIndicator, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';

import { Icon, type IconName } from './icon';
import { Press } from './press';
import { Text } from './text';

type Props = {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'outline' | 'quiet' | 'danger';
  icon?: IconName;
  busy?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
};

export const Button = ({ title, onPress, kind = 'primary', icon, busy, disabled, style }: Props) => {
  const theme = useTheme();
  const color = kind === 'primary' ? theme.onPrimary : kind === 'danger' ? theme.danger : theme.ink;
  return (
    <Press
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityLabel={title}
      style={[
        styles.base,
        kind === 'primary' && { backgroundColor: theme.primary },
        kind === 'outline' && { borderWidth: 2, borderColor: theme.ink },
        kind === 'quiet' && { backgroundColor: theme.wash },
        (disabled || busy) && { opacity: 0.45 },
        style,
      ]}>
      {busy ? <ActivityIndicator color={color} /> : icon ? <Icon name={icon} size={21} color={color} weight={2.3} /> : null}
      <Text v="heading" style={{ color, fontSize: 18 }} accessibilityRole="none" numberOfLines={1}>
        {title}
      </Text>
    </Press>
  );
};

export const IconButton = ({ name, label, onPress, color, bg, size = 44 }: { name: IconName; label: string; onPress: () => void; color?: string; bg?: string; size?: number }) => {
  const theme = useTheme();
  return (
    <Press onPress={onPress} accessibilityLabel={label} hitSlop={6} style={{ width: size, height: size, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: bg }}>
      <Icon name={name} color={color ?? theme.ink} size={23} />
    </Press>
  );
};

const styles = StyleSheet.create({
  base: { minHeight: 56, borderRadius: 20, paddingHorizontal: 22, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' },
});
