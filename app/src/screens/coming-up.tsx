import { useRouter } from 'expo-router';
import { SectionList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { Cushion } from '@/components/cushion';
import { Icon } from '@/components/icon';
import { Press } from '@/components/press';
import { Text } from '@/components/text';
import { comingUp, countPeople, setReminderDone, type Upcoming } from '@/db/queries';
import { useLive } from '@/hooks/use-live';
import { PlansCard } from '@/screens/plans-card';
import { EDGE, useTheme } from '@/theme';
import { daysBetween, friendlyDay, monthName, today, type Day } from '@/utils/dates';
import { firstName } from '@/utils/names';

const sectionOf = (day: Day, now: Day) => {
  if (day < now) return 'Still to do';
  const n = daysBetween(now, day);
  if (n < 7) return 'This week';
  if (n < 14) return 'Next week';
  const [y, m] = day.split('-').map(Number);
  return `${monthName(m)}${y === Number(now.slice(0, 4)) ? '' : ` ${y}`}`;
};

const Row = ({ item }: { item: Upcoming }) => {
  const router = useRouter();
  const theme = useTheme();
  const name = firstName(item.person);
  const birthday = item.kind === 'birthday';
  const title = birthday ? `${name}’s birthday` : item.title;
  const detail = birthday
    ? [friendlyDay(item.day), item.age ? `turning ${item.age}` : null, item.gifts?.length ? `idea: ${item.gifts[0]}` : null].filter(Boolean).join(' · ')
    : `${item.person.name} · ${friendlyDay(item.day)}`;
  return (
    <View style={styles.row}>
      <Press row tint={theme.wash} accessibilityLabel={`${title}. ${detail}`} onPress={() => router.push(birthday ? `/person/${item.person.id}` : `/reminder?id=${item.reminderId}`)} style={styles.main}>
        <Cushion name={item.person.name} design={item.person.cushion} size={48} />
        <View style={{ flex: 1 }}>
          <Text v="strong" numberOfLines={2}>{title}</Text>
          <Text v="small" numberOfLines={1}>{detail}</Text>
        </View>
      </Press>
      {birthday ? (
        <View style={styles.end}><Icon name="cake" color={theme.soft} size={22} /></View>
      ) : (
        <Press accessibilityRole="checkbox" accessibilityState={{ checked: false }} accessibilityLabel={`Mark done: ${title}`} onPress={() => setReminderDone(item.reminderId!, true)} style={styles.end}>
          <View style={[styles.box, { borderColor: theme.soft }]} />
        </Press>
      )}
    </View>
  );
};

export const ComingUp = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const now = today();
  const items = useLive(() => comingUp(120), [now]);
  const people = useLive(countPeople);

  const sections: { title: string; data: Upcoming[] }[] = [];
  for (const item of items) {
    const title = sectionOf(item.day, now);
    if (sections.at(-1)?.title === title) sections.at(-1)!.data.push(item);
    else sections.push({ title, data: [item] });
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <View style={[styles.band, { backgroundColor: theme.band, paddingTop: insets.top + 10 }]}>
        <Text v="title" color="onBand">Coming up</Text>
      </View>
      <SectionList
        sections={sections}
        keyExtractor={(i) => i.key}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingBottom: 48, flexGrow: 1 }}
        ListHeaderComponent={people ? <PlansCard /> : undefined}
        renderSectionHeader={({ section }) => <Text v="heading" style={styles.section}>{section.title}</Text>}
        renderItem={({ item }) => <Row item={item} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text v="heading" center>Nothing coming up</Text>
            <Text center color="soft">Birthdays and things to ask about will wait for you here.</Text>
          </View>
        }
        ListFooterComponent={
          <View style={{ padding: EDGE, gap: 10, paddingTop: 26 }}>
            {people ? <Button kind="quiet" icon="bell" title="Add a reminder" onPress={() => router.push('/reminder')} /> : null}
            {people ? <Button kind="quiet" icon="heart" title="Your people this month" onPress={() => router.push('/month')} /> : null}
          </View>
        }
      />
    </View>
  );
};


const styles = StyleSheet.create({
  band: { paddingHorizontal: EDGE, paddingBottom: 16 },
  section: { paddingHorizontal: EDGE, paddingTop: 22, paddingBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center' },
  main: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: EDGE, paddingVertical: 9, minHeight: 64 },
  end: { width: 64, height: 56, alignItems: 'center', justifyContent: 'center' },
  box: { width: 28, height: 28, borderRadius: 9, borderWidth: 2 },
  empty: { padding: 40, gap: 6 },
});
