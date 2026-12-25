import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { useDeferredValue, useRef, useState } from 'react';
import { ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useRouter } from '@/hooks/use-router';
import { IconButton } from '@/components/button';
import { Chip } from '@/components/chip';
import { Icon } from '@/components/icon';
import { Press } from '@/components/press';
import { renderScroll } from '@/components/scroll';
import { Text } from '@/components/text';
import { byName, comingUp, listGroups, listPeople, searchPeople, waitingNotes, type PersonLine, type Upcoming } from '@/db/queries';
import { useLive } from '@/hooks/use-live';
import { EDGE, FONT, useTheme } from '@/theme';
import { friendlyDay, onDay, today } from '@/utils/dates';
import { firstName, plain } from '@/utils/names';

import { AlphabetRail } from './alphabet-rail';
import { EmptyPeople } from './empty';
import { PersonRow } from './person-row';
import { PinnedSofa } from './pinned-sofa';

type Item =
  | { type: 'letter'; key: string; letter: string }
  | { type: 'person'; key: string; person: PersonLine; line: string | null; soon: boolean };

const letterOf = (name: string) => {
  const c = plain(name.trim())[0]?.toUpperCase() ?? '#';
  return /[A-Z]/.test(c) ? c : '#';
};

/** What the next few days hold for a friend beats the last thing noted about them. */
const soonLines = (up: Upcoming[]) => {
  const map = new Map<number, string>();
  for (const u of up) {
    if (!map.has(u.person.id)) map.set(u.person.id, u.kind === 'birthday' ? `Birthday ${onDay(u.day)}` : u.title);
  }
  return map;
};

export const People = () => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const list = useRef<FlashListRef<Item>>(null);
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<number | null>(null);
  const [sort, setSort] = useState<'name' | 'recent'>('name');
  const search = useDeferredValue(query.trim());
  /** The alphabet appears once the sofa and group chips have scrolled away, so it never covers them. */
  const headerHeight = useRef(0);
  const [pastHeader, setPastHeader] = useState(false);

  const groups = useLive(listGroups);
  const active = groups.some((g) => g.id === group) ? group : null;
  const people = useLive(() => (sort === 'name' ? listPeople('name', active).sort(byName) : listPeople('recent', active)), [sort, active]);
  const total = useLive(() => (active ? listPeople('name').length : people.length), [active, people.length]);
  const soon = useLive(() => comingUp(7).filter((u) => u.day >= today()));
  const waiting = useLive(() => waitingNotes().length);
  const hits = useLive(() => (search ? searchPeople(search) : []), [search]);

  const lines = soonLines(soon);
  const lettered = sort === 'name' && people.length > 12;
  const items: Item[] = [];
  const letters: { letter: string; index: number }[] = [];
  if (search) {
    for (const h of hits) {
      const why = h.kind === 'name' ? null : h.kind === 'note' ? `In a note: ${h.text}` : h.text;
      items.push({ type: 'person', key: `h${h.person.id}`, person: { ...h.person, line: why, last_note: null }, line: why, soon: false });
    }
  } else {
    let last = '';
    for (const p of people) {
      const letter = letterOf(p.name);
      if (lettered && letter !== last) {
        letters.push({ letter, index: items.length });
        items.push({ type: 'letter', key: `l${letter}`, letter });
        last = letter;
      }
      items.push({ type: 'person', key: `p${p.id}`, person: p, line: lines.get(p.id) ?? p.line, soon: lines.has(p.id) });
    }
  }
  const next = soon[0];
  const pinned = people.filter((p) => p.pinned);

  const header = search ? null : (
    <View style={{ gap: 14, paddingTop: 14, paddingBottom: lettered ? 0 : 8 }} onLayout={(e) => { headerHeight.current = e.nativeEvent.layout.height; }}>
      {waiting > 0 ? (
        <Press onPress={() => router.push('/settings?show=waiting')} accessibilityLabel={`${waiting} notes to sort`} style={[styles.notice, { backgroundColor: theme.wash }]}>
          <Icon name="note" color={theme.ink} size={21} />
          <Text v="strong" style={{ flex: 1 }}>{waiting === 1 ? '1 note to sort' : `${waiting} notes to sort`}</Text>
          <Icon name="next" color={theme.soft} size={18} />
        </Press>
      ) : null}
      {next ? (
        <Press onPress={() => router.push(`/person/${next.person.id}`)} style={[styles.notice, { backgroundColor: theme.notice }]}>
          <Icon name={next.kind === 'birthday' ? 'cake' : 'bell'} color={theme.butter} size={22} />
          <Text v="strong" color="onNotice" style={{ flex: 1 }} numberOfLines={3}>
            {next.kind === 'birthday' ? `${firstName(next.person)}’s birthday` : `${firstName(next.person)}: ${next.title}`}
          </Text>
          <Text v="small" style={{ color: theme.butter }}>{friendlyDay(next.day)}</Text>
        </Press>
      ) : null}
      {pinned.length && !active ? <PinnedSofa people={pinned} /> : null}
      {total > 5 || groups.length ? (
        <ScrollView horizontal overScrollMode="never" showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: EDGE, gap: 8 }} keyboardShouldPersistTaps="handled">
          <Chip small title={sort === 'name' ? 'A to Z' : 'Recent'} icon="down" onPress={() => setSort(sort === 'name' ? 'recent' : 'name')} />
          {groups.length ? <Chip small title="Everyone" on={!active} onPress={() => setGroup(null)} /> : null}
          {groups.map((g) => (
            <Chip key={g.id} small title={g.name} on={active === g.id} onPress={() => setGroup(active === g.id ? null : g.id)} />
          ))}
        </ScrollView>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <View style={[styles.band, { backgroundColor: theme.band, paddingTop: insets.top + 10 }]}>
        <View style={styles.row}>
          <Text v="title" color="onBand" style={{ flex: 1 }}>Your people</Text>
          <IconButton name="plus" label="Add a friend" color={theme.onBand} onPress={() => router.push('/person/edit')} />
          <IconButton name="gear" label="Settings" color={theme.onBand} onPress={() => router.push('/settings')} />
        </View>
        {total ? (
          <View style={[styles.search, { backgroundColor: theme.bandField }]}>
            <Icon name="search" color={theme.dark ? theme.soft : '#565A85'} size={21} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search anything, like “beagle”"
              placeholderTextColor={theme.dark ? theme.soft : '#565A85'}
              accessibilityLabel="Search your people"
              returnKeyType="search"
              autoCorrect={false}
              cursorColor={theme.ink}
              selectionColor={theme.dark ? theme.butter : theme.sofa}
              maxFontSizeMultiplier={1.4}
              style={[styles.input, { color: theme.ink }]}
            />
            {query ? <IconButton name="close" label="Clear search" size={36} color={theme.soft} onPress={() => setQuery('')} /> : null}
          </View>
        ) : null}
      </View>
      {total === 0 ? (
        <EmptyPeople />
      ) : (
        <View style={{ flex: 1 }}>
          <FlashList
            ref={list}
            data={items}
            renderScrollComponent={renderScroll}
            keyExtractor={(i) => i.key}
            getItemType={(i) => i.type}
            renderItem={({ item }) =>
              item.type === 'letter' ? (
                <Text v="tiny" style={styles.letter}>{item.letter}</Text>
              ) : (
                <PersonRow id={item.person.id} name={item.person.name} cushion={item.person.cushion} line={item.line} soon={item.soon} />
              )
            }
            ListHeaderComponent={header}
            ListEmptyComponent={
              <View style={{ padding: 40, gap: 6 }}>
                <Text v="heading" center>{search ? 'No match' : 'No one here yet'}</Text>
                <Text v="small" center>{search ? 'Try a name, a place, a pet or a word from a note.' : 'Add friends to this group from their page.'}</Text>
              </View>
            }
            contentContainerStyle={{ paddingBottom: 48 }}
            onScroll={(e) => setPastHeader(e.nativeEvent.contentOffset.y > headerHeight.current - 40)}
            scrollEventThrottle={64}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
          />
          {!search && pastHeader && letters.length > 7 ? (
            <AlphabetRail letters={letters.map((l) => l.letter)} onLetter={(i) => list.current?.scrollToIndex({ index: letters[i].index, animated: false, viewOffset: 0 })} />
          ) : null}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  band: { paddingHorizontal: EDGE, paddingBottom: 14, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', marginRight: -10 },
  search: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 16, minHeight: 50, paddingLeft: 15, paddingRight: 7 },
  input: { flex: 1, fontFamily: FONT.medium, fontSize: 16.5, paddingVertical: 10 },
  notice: { marginHorizontal: EDGE, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 13, minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 12 },
  letter: { paddingHorizontal: EDGE, paddingTop: 16, paddingBottom: 2, fontSize: 13.5 },
});
