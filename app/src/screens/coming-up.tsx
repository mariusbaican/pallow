import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, LinearTransition, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useRouter } from '@/hooks/use-router';
import { Button } from '@/components/button';
import { Cushion } from '@/components/cushion';
import { Icon } from '@/components/icon';
import { PartyHat } from '@/components/party-hat';
import { Press } from '@/components/press';
import { renderScroll } from '@/components/scroll';
import { Text } from '@/components/text';
import { Tick, useTickOff } from '@/components/tick';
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
  const still = useReducedMotion();
  const [ticked, tick] = useTickOff(() => setReminderDone(item.reminderId!, true));
  // Seen ticked for a moment, then it slides away and the rows below close up.
  const away = useSharedValue(0);
  useEffect(() => {
    away.set(ticked ? withDelay(480, withTiming(1, { duration: 170, easing: Easing.bezier(0.23, 1, 0.32, 1) })) : withTiming(0, { duration: 120 }));
  }, [away, ticked]);
  const leaving = useAnimatedStyle(() => ({ opacity: 1 - away.get(), transform: [{ translateX: still ? 0 : away.get() * 60 }] }));
  return (
    <Animated.View style={[styles.row, leaving]}>
      <Press row tint={theme.wash} accessibilityLabel={`${title}. ${detail}`} onPress={() => router.push(birthday ? `/person/${item.person.id}` : `/reminder?id=${item.reminderId}`)} style={styles.main}>
        <View>
          <Cushion name={item.person.name} design={item.person.cushion} size={48} />
          {birthday && item.day === today() ? <PartyHat size={26} /> : null}
        </View>
        <View style={{ flex: 1, opacity: ticked ? 0.55 : 1 }}>
          <Text v="strong" numberOfLines={2} style={ticked && { textDecorationLine: 'line-through' }}>{title}</Text>
          <Text v="small" numberOfLines={1}>{detail}</Text>
        </View>
      </Press>
      {birthday ? (
        <View style={styles.end}><Icon name="cake" color={theme.soft} size={22} /></View>
      ) : (
        <Press accessibilityRole="checkbox" accessibilityState={{ checked: ticked }} accessibilityLabel={`Mark done: ${title}`} onPress={tick} style={styles.end}>
          <Tick on={ticked} size={28} />
        </Press>
      )}
    </Animated.View>
  );
};

type Item = { key: string; title: string } | Upcoming;
const CLOSE = LinearTransition.duration(220).easing(Easing.bezier(0.23, 1, 0.32, 1));

export const ComingUp = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const now = today();
  const items = useLive(() => comingUp(120), [now]);
  const people = useLive(countPeople);

  const list: Item[] = [];
  let last = '';
  for (const item of items) {
    const title = sectionOf(item.day, now);
    if (title !== last) list.push({ key: title, title });
    last = title;
    list.push(item);
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <View style={[styles.band, { backgroundColor: theme.band, paddingTop: insets.top + 10 }]}>
        <Text v="title" color="onBand">Coming up</Text>
      </View>
      <Animated.FlatList
        data={list}
        keyExtractor={(i) => i.key}
        itemLayoutAnimation={CLOSE}
        renderScrollComponent={renderScroll}
        contentContainerStyle={{ paddingBottom: 48, flexGrow: 1 }}
        ListHeaderComponent={people ? <PlansCard /> : undefined}
        renderItem={({ item }) => ('kind' in item ? <Row item={item} /> : <Text v="heading" style={styles.section}>{item.title}</Text>)}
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
  empty: { padding: 40, gap: 6 },
});
