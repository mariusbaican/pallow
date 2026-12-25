import { useTheme } from '@/theme';

import { Icon, type IconName } from './icon';
import { Press } from './press';
import { Text } from './text';

export const Chip = ({ title, on, onPress, icon, small }: { title: string; on?: boolean; onPress: () => void; icon?: IconName; small?: boolean }) => {
  const theme = useTheme();
  const color = on ? theme.onPrimary : theme.ink;
  return (
    <Press
      onPress={onPress}
      accessibilityLabel={title}
      accessibilityState={{ selected: !!on }}
      hitSlop={{ top: 6, bottom: 6 }}
      style={{ flexDirection: 'row', gap: 6, alignItems: 'center', minHeight: small ? 36 : 40, paddingHorizontal: 15, borderRadius: 13, backgroundColor: on ? theme.primary : theme.wash }}>
      {icon ? <Icon name={icon} size={16} color={color} weight={2.4} /> : null}
      <Text v="small" style={{ color, fontSize: 15 }} numberOfLines={1}>
        {title}
      </Text>
    </Press>
  );
};
