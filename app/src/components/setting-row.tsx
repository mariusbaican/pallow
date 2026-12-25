import { StyleSheet, Switch, useWindowDimensions, View } from 'react-native';

import { useTheme } from '@/theme';

import { Icon, type IconName } from './icon';
import { Press } from './press';
import { Text } from './text';

type Props = { icon?: IconName; title: string; detail?: string; value?: string; danger?: boolean; onPress?: () => void; on?: boolean; onToggle?: (on: boolean) => void };

export const SettingRow = ({ icon, title, detail, value, danger, onPress, on, onToggle }: Props) => {
  const theme = useTheme();
  // With large text there's no room for both on one line.
  const stacked = useWindowDimensions().fontScale > 1.3;
  const isSwitch = onToggle !== undefined;
  const color = danger ? theme.danger : theme.ink;
  return (
    <Press
      row
      tint={theme.wash}
      accessibilityRole={isSwitch ? 'switch' : 'button'}
      accessibilityState={isSwitch ? { checked: on } : undefined}
      accessibilityLabel={[title, value, detail].filter(Boolean).join('. ')}
      onPress={() => (isSwitch ? onToggle(!on) : onPress?.())}
      style={styles.row}>
      {icon ? <Icon name={icon} color={color} size={22} /> : null}
      <View style={{ flex: 1, gap: 1 }}>
        <Text v="strong" style={{ color }}>{title}</Text>
        {detail ? <Text v="small">{detail}</Text> : null}
        {value && stacked ? <Text v="small">{value}</Text> : null}
      </View>
      {value && !stacked ? <Text v="small">{value}</Text> : null}
      {isSwitch ? (
        <Switch
          value={on}
          onValueChange={onToggle}
          trackColor={{ true: theme.dark ? theme.butter : theme.sofa, false: theme.line }}
          thumbColor={theme.dark ? (on ? '#262A66' : theme.soft) : '#FFFFFF'}
          importantForAccessibility="no"
          accessibilityElementsHidden
        />
      ) : onPress && !danger ? <Icon name="next" color={theme.soft} size={17} /> : null}
    </Press>
  );
};

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center', gap: 15, paddingHorizontal: 18, paddingVertical: 12, minHeight: 58 } });
