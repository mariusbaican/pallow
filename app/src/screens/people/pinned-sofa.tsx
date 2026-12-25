import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Cushion } from '@/components/cushion';
import { Press } from '@/components/press';
import { EDGE, useTheme } from '@/theme';
import type { Person } from '@/db/queries';

/** The friends someone keeps closest, always one tap away. */
export const PinnedSofa = ({ people }: { people: Pick<Person, 'id' | 'name' | 'cushion'>[] }) => {
  const router = useRouter();
  const theme = useTheme();
  return (
    <View style={[styles.back, { backgroundColor: theme.sofa }]}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.friends}>
        {people.map((p) => (
          <Press key={p.id} accessibilityLabel={p.name} onPress={() => router.push(`/person/${p.id}`)}>
            <Cushion name={p.name} design={p.cushion} size={people.length > 4 ? 78 : 84} />
          </Press>
        ))}
      </ScrollView>
      <View style={[styles.seat, { backgroundColor: theme.seat }]}>
        <View style={styles.stitch} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  back: { marginHorizontal: EDGE, borderTopLeftRadius: 30, borderTopRightRadius: 30, borderBottomLeftRadius: 14, borderBottomRightRadius: 14, overflow: 'hidden', paddingTop: 14 },
  friends: { paddingHorizontal: 14, gap: 3, flexGrow: 1 },
  seat: { height: 22, marginTop: -3 },
  stitch: { marginTop: 4, marginHorizontal: 14, borderTopWidth: 2, borderStyle: 'dashed', borderColor: '#6E74C8' },
});
