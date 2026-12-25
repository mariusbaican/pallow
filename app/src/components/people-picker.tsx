import { FlashList } from '@shopify/flash-list';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';

import { allNames, byName } from '@/db/queries';
import { useLive } from '@/hooks/use-live';
import { EDGE, useTheme } from '@/theme';
import { plain } from '@/utils/names';

import { Button } from './button';
import { Cushion } from './cushion';
import { Icon } from './icon';
import { Input } from './input';
import { Press } from './press';
import { Footer, Screen, TopBar } from './screen';
import { Text } from './text';

type Props = {
  title: string;
  onBack: () => void;
  /** One tap picks. `null` means the new friend. */
  onPick?: (id: number | null) => void;
  newName?: string;
  /** Likely friends, listed before everyone else. */
  likely?: number[];
  /** Or several can be ticked. */
  picked?: number[];
  onToggle?: (id: number) => void;
  done?: { title: string; onPress: () => void };
  note?: string;
  extra?: React.ReactNode;
};

export const PeoplePicker = ({ title, onBack, onPick, newName, likely, picked, onToggle, done, note, extra }: Props) => {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  // The phone's back button closes this list, not the page underneath it.
  const goBack = useRef(onBack);
  useEffect(() => {
    goBack.current = onBack;
  });
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      goBack.current();
      return true;
    });
    return () => sub.remove();
  }, []);
  const people = useLive(() => allNames().sort(byName));
  const q = plain(query.trim());
  const chosen = new Set(picked);
  const [order] = useState(() => new Map((likely ?? picked ?? []).map((id, i) => [id, i])));
  const rank = (id: number) => order.get(id) ?? Infinity;
  const shown = people
    .filter((p) => !q || plain(`${p.name} ${p.nickname ?? ''}`).split(/\s+/).some((w) => w.startsWith(q)) || plain(p.name).startsWith(q))
    .sort((a, b) => (q ? 0 : rank(a.id) < rank(b.id) ? -1 : rank(a.id) > rank(b.id) ? 1 : 0));
  return (
    <Screen>
      <TopBar onBack={onBack} />
      <View style={{ paddingHorizontal: EDGE, gap: 12, paddingBottom: 6 }}>
        <Text v="title">{title}</Text>
        {note ? <Text color="soft">{note}</Text> : null}
        {people.length > 7 ? <Input value={query} onChangeText={setQuery} placeholder="Find a friend" autoCorrect={false} /> : null}
      </View>
      <FlashList
        data={shown}
        extraData={picked}
        keyExtractor={(p) => String(p.id)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 24 }}
        ListHeaderComponent={
          newName && onPick ? (
            <Press row tint={theme.wash} onPress={() => onPick(null)} style={styles.row}>
              <View style={[styles.plus, { backgroundColor: theme.accent }]}><Icon name="plus" color="#20234F" size={22} weight={2.6} /></View>
              <Text v="strong" style={{ flex: 1 }}>{newName}, a new friend</Text>
            </Press>
          ) : null
        }
        renderItem={({ item }) => {
          const on = chosen.has(item.id);
          return (
            <Press
              row
              tint={theme.wash}
              accessibilityLabel={item.name}
              accessibilityRole={picked ? 'checkbox' : 'button'}
              accessibilityState={picked ? { checked: on } : undefined}
              onPress={() => (onToggle ? onToggle(item.id) : onPick?.(item.id))}
              style={styles.row}>
              <Cushion name={item.name} design={item.cushion} size={46} />
              <Text v="strong" style={{ flex: 1 }} numberOfLines={1}>{item.name}</Text>
              {picked ? (
                <View style={[styles.tick, on ? { backgroundColor: theme.primary } : { borderWidth: 2, borderColor: theme.soft }]}>
                  {on ? <Icon name="check" color={theme.onPrimary} size={18} weight={3} /> : null}
                </View>
              ) : null}
            </Press>
          );
        }}
        ListEmptyComponent={people.length ? <Text center color="soft" style={{ padding: 32 }}>No friend by that name.</Text> : null}
        ListFooterComponent={extra ? <View style={{ paddingHorizontal: EDGE, paddingTop: 16 }}>{extra}</View> : null}
      />
      {done ? <Footer><Button title={done.title} onPress={done.onPress} /></Footer> : null}
    </Screen>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: EDGE, paddingVertical: 7, minHeight: 58 },
  plus: { width: 46, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  tick: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
});
