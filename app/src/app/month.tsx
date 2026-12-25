import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { IconButton } from '@/components/button';
import { Cushion } from '@/components/cushion';
import { Press } from '@/components/press';
import { Card, Line, Screen, TopBar } from '@/components/screen';
import { Sofa } from '@/components/sofa';
import { Text } from '@/components/text';
import { monthInNotes } from '@/db/queries';
import { useLive } from '@/hooks/use-live';
import { EDGE, useTheme } from '@/theme';
import { monthName } from '@/utils/dates';
import { firstName, listNames } from '@/utils/names';

/** A look back, without scores or streaks. */
export default function Month() {
  const router = useRouter();
  const theme = useTheme();
  const { width } = useWindowDimensions();
  const [back, setBack] = useState(0);
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth() - back, 1);
  const to = new Date(now.getFullYear(), now.getMonth() - back + 1, 1);
  const m = useLive(() => monthInNotes(from.getTime(), to.getTime()), [back]);
  const name = `${monthName(from.getMonth() + 1)}${from.getFullYear() === now.getFullYear() ? '' : ` ${from.getFullYear()}`}`;
  const sofa = Math.min(width - EDGE * 2, 360);
  const top = m.people.slice(0, 3);
  const size = [0, 130, 116, 100][top.length] * (sofa / 360);
  const step = size * 0.84;
  const left = (sofa - (size + step * (top.length - 1))) / 2;
  const met = m.met.filter((p) => p.created_at >= from.getTime());
  return (
    <Screen>
      <TopBar title="Looking back" />
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.head}>
          <IconButton name="back" label="Earlier month" onPress={() => setBack(back + 1)} />
          <Text v="title" style={{ flex: 1 }} center>{name}</Text>
          {back ? <IconButton name="next" label="Later month" onPress={() => setBack(back - 1)} /> : <View style={{ width: 44 }} />}
        </View>
        <View style={{ alignItems: 'center' }}>
          <Sofa width={sofa}>
            {top.map((p, i) => (
              <View key={p.id} style={{ position: 'absolute', left: left + step * i, top: (204 * sofa) / 360 - size * 0.88, transform: [{ rotate: `${(i % 2 ? 1 : -1) * 4}deg` }] }}>
                <Cushion name={p.name} design={p.cushion} size={size} />
              </View>
            ))}
          </Sofa>
        </View>
        <Text center style={{ fontSize: 18, lineHeight: 26 }}>
          {m.notes
            ? `${m.notes === 1 ? 'One note' : `${m.notes} notes`} about ${m.people.length > 3 ? `${listNames(top.map(firstName))} and others` : listNames(top.map(firstName)) || 'your people'}.`
            : 'A quiet month in here. Your people are still around.'}
        </Text>
        {m.facts.length ? (
          <View style={{ gap: 10 }}>
            <Text v="heading">New things you learned</Text>
            <Card>
              {m.facts.map((f, i) => (
                <View key={f.id}>
                  {i ? <Line /> : null}
                  <Press row tint={theme.wash} onPress={() => router.push(`/person/${f.person_id}`)} style={{ paddingHorizontal: 18, paddingVertical: 12 }}>
                    <Text v="small">{firstName({ name: f.person })}</Text>
                    <Text v="strong">{f.value}</Text>
                  </Press>
                </View>
              ))}
            </Card>
          </View>
        ) : null}
        {met.length ? (
          <View style={{ gap: 10 }}>
            <Text v="heading">New on the sofa</Text>
            <View style={styles.met}>
              {met.map((p) => <Press key={p.id} accessibilityLabel={p.name} onPress={() => router.push(`/person/${p.id}`)}><Cushion name={p.name} design={p.cushion} size={78} /></Press>)}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: EDGE, paddingBottom: 48, gap: 22 },
  head: { flexDirection: 'row', alignItems: 'center' },
  met: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
