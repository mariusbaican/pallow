import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useRouter } from '@/hooks/use-router';
import { Cushion } from '@/components/cushion';
import { Press } from '@/components/press';
import { Text } from '@/components/text';
import { EDGE, useTheme } from '@/theme';
import type { CushionName } from '@/utils/cushions';

type Props = { id: number; name: string; cushion: CushionName; line: string | null; soon?: boolean };

export const PersonRow = memo(({ id, name, cushion, line, soon }: Props) => {
  const router = useRouter();
  const theme = useTheme();
  return (
    <Press row tint={theme.wash} accessibilityLabel={line ? `${name}. ${line}` : name} onPress={() => router.push(`/person/${id}`)} style={styles.row}>
      <Cushion name={name} design={cushion} size={48} />
      <View style={{ flex: 1 }}>
        <Text v="strong" numberOfLines={1} style={{ fontSize: 17 }}>{name}</Text>
        {line ? (
          <Text v="small" numberOfLines={1} color={soon ? 'ink' : 'soft'}>{line}</Text>
        ) : null}
      </View>
      {soon ? <View style={[styles.dot, { backgroundColor: theme.dark ? theme.butter : theme.rose }]} /> : null}
    </Press>
  );
});
PersonRow.displayName = 'PersonRow';

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: EDGE, paddingRight: EDGE + 12, paddingVertical: 8, minHeight: 62 },
  dot: { width: 9, height: 9, borderRadius: 5 },
});
