import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useRouter } from '@/hooks/use-router';
import { Button } from '@/components/button';
import { Cushion } from '@/components/cushion';
import { Press } from '@/components/press';
import { Text } from '@/components/text';
import { factsFor, openRemindersFor, setSetting } from '@/db/queries';
import { useSetting } from '@/hooks/use-live';
import { allowCalendar, plansWithFriends, type Plan } from '@/services/calendar';
import { EDGE, useTheme } from '@/theme';
import { friendlyDay } from '@/utils/dates';
import { PRIVATE, type Field } from '@/utils/fields';
import { firstName, listNames } from '@/utils/names';

const two = (n: number) => String(n).padStart(2, '0');

/** Surprises, private matters and what never changes don't belong here. */
const NOT_NOW = new Set<Field>([...PRIVATE, 'gift', 'met', 'clothes', 'shoes', 'ring', 'address', 'email', 'car']);

/** Up to two things worth having in mind before seeing someone: what to ask, then what's newest. */
const inMind = (id: number) => {
  const ask = openRemindersFor(id).slice(0, 1).map((r) => r.title);
  const facts = factsFor(id).filter((f) => !NOT_NOW.has(f.field)).sort((a, b) => b.updated_at - a.updated_at).map((f) => f.value);
  return [...ask, ...facts].slice(0, 2);
};

const PlanRow = ({ plan, over }: { plan: Plan; over: boolean }) => {
  const theme = useTheme();
  const router = useRouter();
  const names = listNames(plan.people.slice(0, 3).map(firstName));
  const when = plan.allDay ? friendlyDay(plan.day) : `${friendlyDay(plan.day)}, ${two(plan.start.getHours())}:${two(plan.start.getMinutes())}`;
  return (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      <Press onPress={() => router.push(`/person/${plan.people[0].id}`)} accessibilityLabel={`${plan.title}, ${when}`} style={styles.head}>
        <Cushion name={plan.people[0].name} design={plan.people[0].cushion} size={48} />
        <View style={{ flex: 1 }}>
          <Text v="strong" numberOfLines={2}>{over ? `How was it with ${names}?` : plan.title}</Text>
          <Text v="small" numberOfLines={1}>{over ? plan.title : when}</Text>
        </View>
      </Press>
      {over ? (
        <Button title="Add a note" kind="quiet" icon="mic" onPress={() => router.push(plan.people.length === 1 ? `/note?about=${plan.people[0].id}` : '/note')} style={{ minHeight: 48 }} />
      ) : (
        plan.people.slice(0, 2).map((p) => {
          const lines = inMind(p.id);
          return lines.length ? (
            <Text key={p.id} v="small" color="ink">
              <Text v="small" color="soft">{firstName(p)}: </Text>
              {lines.join(' · ')}
            </Text>
          ) : null;
        })
      )}
    </View>
  );
};

export const PlansCard = () => {
  const theme = useTheme();
  const state = useSetting('calendar');
  const [plans, setPlans] = useState<{ plan: Plan; over: boolean }[]>([]);

  useFocusEffect(
    useCallback(() => {
      let here = true;
      if (state === 'yes') plansWithFriends().then((all) => here && setPlans(all.map((plan) => ({ plan, over: plan.end.getTime() < Date.now() })))).catch(() => here && setPlans([]));
      return () => {
        here = false;
      };
    }, [state]),
  );

  if (state === null) {
    return (
      <View style={[styles.card, { backgroundColor: theme.card, marginTop: 16 }]}>
        <Text v="strong">Seeing someone soon?</Text>
        <Text v="small">Pallow can spot friends’ names in your calendar and remind you what’s new with them. It reads your calendar on this phone only.</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button title="Use my calendar" onPress={async () => setSetting('calendar', (await allowCalendar()) ? 'yes' : 'no')} style={{ minHeight: 48, flex: 1 }} />
          <Button title="No thanks" kind="quiet" onPress={() => setSetting('calendar', 'no')} style={{ minHeight: 48 }} />
        </View>
      </View>
    );
  }
  if (state !== 'yes' || !plans.length) return null;
  return (
    <View style={{ gap: 10, paddingTop: 4 }}>
      <Text v="heading" style={{ paddingHorizontal: EDGE, paddingTop: 18 }}>Seeing people</Text>
      {plans.slice(0, 4).map(({ plan, over }) => <PlanRow key={plan.id} plan={plan} over={over} />)}
    </View>
  );
};

const styles = StyleSheet.create({
  card: { marginHorizontal: EDGE, borderRadius: 20, padding: 16, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14 },
});
