import { useEffect, useMemo, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeInDown, LinearTransition, useReducedMotion } from 'react-native-reanimated';

import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { Cushion } from '@/components/cushion';
import { DayPicker } from '@/components/day-picker';
import { Icon } from '@/components/icon';
import { Input } from '@/components/input';
import { Patch } from '@/components/patch';
import { PeoplePicker } from '@/components/people-picker';
import { Press } from '@/components/press';
import { Card, Footer, Line, TopBar } from '@/components/screen';
import { Scroll } from '@/components/scroll';
import { Text } from '@/components/text';
import { Tick } from '@/components/tick';
import { countPeople, factsFor, getPerson, recentFirst } from '@/db/queries';
import { EDGE, useTheme } from '@/theme';
import { formatBirthday, friendlyDay, parseBirthday, type Day } from '@/utils/dates';
import { FIELD, SECTION_OF } from '@/utils/fields';
import { listNames } from '@/utils/names';
import type { CheckGroup, CheckItem, Home } from '@/utils/resolve';
import { joining, onlyMentioned, toKeep, type KeepGroup } from '@/utils/settle';

/** More friends than this with one name, and the rest are a tap away in the full list. */
const FEW = 5;
const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);
const MAKE_ROOM = LinearTransition.duration(200).easing(EASE_OUT);

type Props = { note: string; groups: CheckGroup[]; mentioned: number[]; onBack: () => void; onKeep: (groups: KeepGroup[], alsoAbout: number[]) => void };

const ItemRow = ({ item, was, of, onToggle, onChange, onDay }: { item: CheckItem; was: string | null; /** Someone only mentioned: it's filed under another friend, with this name in front. */ of: string | null; onToggle: () => void; onChange: (value: string) => void; onDay: (day: Day) => void }) => {
  const theme = useTheme();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.value);
  /** Without a day in the note, the choice is there from the start. */
  const [choosing, setChoosing] = useState(item.dayless);
  const reminder = item.kind === 'reminder';
  const field = of ? 'other' : item.field;
  const label = reminder ? 'Remind you' : FIELD[field].label;
  const plainValue = item.birthday ? `${of ? 'Birthday ' : ''}${formatBirthday(item.birthday)}` : item.value;
  const value = of ? `${of}: ${plainValue}` : plainValue;
  if (editing) {
    const done = () => setEditing(false);
    // Kept as it's typed, so the button below never saves the old words.
    const type = (next: string) => {
      setDraft(next);
      if (next.trim()) onChange(next.trim());
    };
    return (
      <View style={{ padding: 14, gap: 10 }}>
        <Input label={label} value={draft} onChangeText={type} autoFocus onSubmitEditing={done} returnKeyType="done" maxLength={240} />
        <Button title="Done" kind="quiet" onPress={done} style={{ minHeight: 46 }} />
      </View>
    );
  }
  return (
    <View>
      <View style={styles.item}>
        <Press row tint={theme.wash} accessibilityRole="checkbox" accessibilityState={{ checked: item.on }} accessibilityLabel={`${label}${reminder ? ` ${friendlyDay(item.date!)}` : ''}: ${value}`} onPress={onToggle} style={styles.toggle}>
          <Tick on={item.on} />
          <View style={{ flex: 1, gap: 2, opacity: item.on ? 1 : 0.5 }}>
            <View style={styles.kind}>
              <Patch size={23} icon={reminder ? 'bell' : FIELD[field].icon} color={reminder ? theme.butter : theme.cloth[SECTION_OF[field]].patch} />
              <Text v="small">{label}</Text>
            </View>
            <Text v="strong" style={!item.on && { textDecorationLine: 'line-through' }}>{value}</Text>
            {was && item.on ? <Text v="small">Now saved: {was}</Text> : null}
          </View>
        </Press>
        <Press
          onPress={() => {
            setDraft(item.value);
            setEditing(true);
          }}
          accessibilityLabel={`Change ${value}`}
          style={styles.edit}>
          <Icon name="pencil" color={theme.soft} size={20} />
        </Press>
      </View>
      {reminder && item.on ? (
        <View style={styles.when}>
          {item.dayless ? (
            <Text v="small">Your note doesn’t say when. Pick a day:</Text>
          ) : (
            <Press onPress={() => setChoosing(!choosing)} accessibilityLabel={`${friendlyDay(item.date!)}. Change the day`} accessibilityState={{ expanded: choosing }} style={[styles.day, { backgroundColor: theme.wash }]}>
              <Icon name="calendar" color={theme.ink} size={17} weight={2.2} />
              <Text v="strong" style={{ fontSize: 15 }}>{friendlyDay(item.date!)}</Text>
              <View style={{ transform: [{ rotate: choosing ? '180deg' : '0deg' }] }}><Icon name="down" color={theme.soft} size={15} weight={2.6} /></View>
            </Press>
          )}
          {choosing ? <DayPicker day={item.date!} onDay={onDay} /> : null}
        </View>
      ) : null}
    </View>
  );
};

export const Check = ({ note, groups: found, mentioned, onBack, onKeep }: Props) => {
  const theme = useTheme();
  const still = useReducedMotion();
  const [groups, setGroups] = useState(() => found.map((g) => ({ ...g, options: recentFirst(g.options) })));
  const [without, setWithout] = useState<number[]>([]);
  /** The full list of friends is open, to say who a part of the list is about or whose page it goes on. */
  const [choosing, setChoosing] = useState<{ key: string; what: 'who' | 'home' } | null>(null);
  const [anyone] = useState(() => countPeople() > 0);
  const change = (key: string, fn: (g: CheckGroup) => CheckGroup) => setGroups((all) => all.map((g) => (g.key === key ? fn(g) : g)));
  const changeItem = (key: string, item: string, fn: (i: CheckItem) => CheckItem) => change(key, (g) => ({ ...g, items: g.items.map((i) => (i.key === item ? fn(i) : i)) }));

  // Friends the note names without anything new still get the note itself, unless the name was unclear.
  const inGroups = new Set([...found, ...groups].flatMap((g) => [...(g.personId ? [g.personId] : []), ...g.options]));
  const also = mentioned.filter((id) => !inGroups.has(id));
  const alsoAbout = also.filter((id) => !without.includes(id));

  /** Friends from this note whose page could take the news of someone who was only mentioned. */
  const homesFor = (g: CheckGroup): { name: string; home: Home }[] => [
    ...groups.filter((x) => x.key !== g.key && !onlyMentioned(x) && (x.personId || x.isNew)).map((x) => ({ name: (x.personId && getPerson(x.personId)?.name) || x.name, home: { group: x.key } })),
    ...also.map((id) => ({ name: getPerson(id)?.name ?? '', home: { person: id } })),
  ];
  const same = (a: Home | null, b: Home) => JSON.stringify(a) === JSON.stringify(b);

  const kept = toKeep(groups);
  const count = kept.reduce((n, g) => n + g.items.length, 0);
  const unsure = groups.filter((g) => !g.personId && !g.isNew && g.items.some((i) => i.on));
  const birthdayAtFirst = useMemo(() => new Set(found.flatMap((g) => g.items.filter((i) => i.birthday).map((i) => i.key))), [found]);

  const words = ['', 'this', 'both', 'all three', 'all four', 'all five', 'all six'];
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const fresh = groups.filter(joining).map((g) => g.name);
  const title = unsure.length ? `Which ${unsure[0].name}?` : count === 0 ? (fresh.length ? `Add ${listNames(fresh)}` : 'Keep just the note') : count === total ? `Keep ${words[count] ?? `all ${count}`}` : `Keep ${count}`;

  const keep = () => {
    const withNews = new Set(kept.map((g) => g.personId));
    onKeep(kept, (count === 0 && !kept.length ? mentioned.filter((id) => !without.includes(id)) : alsoAbout).filter((id) => !withNews.has(id)));
  };

  /** Only mentioned: with one other friend in the note, it's almost always about them. */
  const toggleFriend = (g: CheckGroup) => {
    const homes = homesFor(g);
    change(g.key, (x) => ({ ...x, adding: !x.adding, goesTo: x.adding ? (homes.length === 1 ? homes[0].home : x.goesTo) : x.goesTo }));
  };

  useEffect(() => {
    if (!choosing) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setChoosing(null);
      return true;
    });
    return () => sub.remove();
  }, [choosing]);

  const picking = groups.find((g) => g.key === choosing?.key);
  if (picking && choosing) {
    const who = choosing.what === 'who';
    return (
      <PeoplePicker
        title={who ? `Who is ${picking.name}?` : `Whose page does ${picking.name} go on?`}
        newName={who ? picking.name : undefined}
        likely={who ? picking.options : mentioned}
        onBack={() => setChoosing(null)}
        onPick={(id) => {
          change(picking.key, (g) => (who ? { ...g, personId: id, isNew: id === null, adding: true } : { ...g, goesTo: id ? { person: id } : null }));
          setChoosing(null);
        }}
      />
    );
  }

  return (
    <>
      <TopBar onBack={onBack} />
      <Scroll contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 4 }}>
          <Text v="title">{groups.length ? 'Worth keeping' : 'Nothing to file'}</Text>
          <Text color="soft">{groups.length ? 'Untick anything you don’t want to keep.' : 'No new details in this one. You can still keep the note itself.'}</Text>
        </View>
        {groups.length ? (
          groups.map((g, index) => {
            const person = g.personId ? getPerson(g.personId) : null;
            const facts = person ? factsFor(person.id) : [];
            const was = (i: CheckItem) => {
              if (i.birthday) return person?.birthday && formatBirthday(person.birthday) !== formatBirthday(i.birthday) ? formatBirthday(person.birthday) : null;
              return i.kind === 'fact' && FIELD[i.field].single ? (facts.find((f) => f.field === i.field && f.value !== i.value)?.value ?? null) : null;
            };
            const aside = onlyMentioned(g);
            const homes = aside ? homesFor(g) : [];
            const elsewhere = aside && g.goesTo && 'person' in g.goesTo && !homes.some((h) => same(g.goesTo, h.home)) ? getPerson(g.goesTo.person) : null;
            const placed = aside && (!!elsewhere || homes.some((h) => same(g.goesTo, h.home)));
            return (
              <Animated.View key={g.key} entering={still ? undefined : FadeInDown.duration(260).delay([0, 60, 105, 140][Math.min(index, 3)]).easing(EASE_OUT)} layout={still ? undefined : MAKE_ROOM}>
                <Card>
                  {person || g.isNew || !g.options.length ? (
                    <View style={styles.item}>
                      {person ? (
                        <View style={styles.head}>
                          <Cushion name={person.name} design={person.cushion} size={46} />
                          <Text v="heading" accessibilityRole="none" style={{ flex: 1 }}>{person.name}</Text>
                        </View>
                      ) : (
                        <Press row tint={theme.wash} accessibilityRole="checkbox" accessibilityState={{ checked: g.adding }} accessibilityLabel={`Add ${g.name} as a new friend`} onPress={() => toggleFriend(g)} style={[styles.toggle, { minHeight: 68 }]}>
                          <Tick on={g.adding} />
                          <View style={{ flex: 1 }}>
                            <Text v="heading" accessibilityRole="none">{g.name}</Text>
                            <Text v="small">{g.adding ? 'New friend' : 'Only mentioned, not added'}</Text>
                          </View>
                        </Press>
                      )}
                      {g.adding ? (
                        <Press onPress={() => setChoosing({ key: g.key, what: 'who' })} accessibilityLabel={`${person?.name ?? g.name}. Change who this is about`} style={styles.change}>
                          <Text v="small">Change</Text>
                        </Press>
                      ) : null}
                    </View>
                  ) : (
                    <View style={styles.which}>
                      <Text v="heading">Which {g.name}?</Text>
                      <View style={styles.chips}>
                        {g.options.slice(0, FEW).map((id) => (
                          <Chip key={id} title={getPerson(id)?.name ?? ''} onPress={() => change(g.key, (x) => ({ ...x, personId: id }))} />
                        ))}
                        <Chip title="A new friend" icon="plus" onPress={() => change(g.key, (x) => ({ ...x, personId: null, isNew: true }))} />
                        <Chip title="Someone else" onPress={() => setChoosing({ key: g.key, what: 'who' })} />
                      </View>
                    </View>
                  )}
                  {aside ? (
                    <View style={styles.home}>
                      <Text v="small">{homes.length || anyone ? `Put this on whose page?` : `${g.name} won’t be saved.`}</Text>
                      <View style={styles.chips}>
                        {homes.map((h) => <Chip key={JSON.stringify(h.home)} title={h.name} on={same(g.goesTo, h.home)} onPress={() => change(g.key, (x) => ({ ...x, goesTo: same(x.goesTo, h.home) ? null : h.home }))} />)}
                        {elsewhere ? <Chip title={elsewhere.name} on onPress={() => change(g.key, (x) => ({ ...x, goesTo: null }))} /> : null}
                        {anyone ? <Chip title={homes.length ? 'Someone else' : 'Choose a friend'} icon="search" onPress={() => setChoosing({ key: g.key, what: 'home' })} /> : null}
                      </View>
                    </View>
                  ) : null}
                  {aside && !placed
                    ? null
                    : g.items.map((i) => (
                        <View key={i.key}>
                          <Line inset={62} />
                          <ItemRow
                            item={i}
                            was={aside ? null : was(i)}
                            of={aside ? g.name : null}
                            onToggle={() => changeItem(g.key, i.key, (x) => ({ ...x, on: !x.on }))}
                            onDay={(date) => changeItem(g.key, i.key, (x) => ({ ...x, date }))}
                            onChange={(value) => changeItem(g.key, i.key, (x) => {
                              const isBirthday = birthdayAtFirst.has(x.key);
                              const birthday = isBirthday ? parseBirthday(value) : null;
                              return { ...x, value, on: true, birthday, field: isBirthday ? (birthday ? 'birthday' : 'other') : x.field };
                            })}
                          />
                        </View>
                      ))}
                </Card>
              </Animated.View>
            );
          })
        ) : (
          <Card style={{ padding: 18 }}><Text>{note}</Text></Card>
        )}
        {also.length ? (
          <Animated.View layout={still ? undefined : MAKE_ROOM} style={{ gap: 10 }}>
            <Text v="small">{groups.length ? 'The note is also kept with' : 'The note is kept with'}</Text>
            <View style={styles.chips}>
              {also.map((id) => (
                <Chip key={id} title={getPerson(id)?.name ?? ''} on={!without.includes(id)} onPress={() => setWithout((all) => (all.includes(id) ? all.filter((x) => x !== id) : [...all, id]))} />
              ))}
            </View>
          </Animated.View>
        ) : null}
      </Scroll>
      <Footer>
        <Button title={title} disabled={unsure.length > 0} onPress={keep} />
      </Footer>
    </>
  );
};

const styles = StyleSheet.create({
  page: { paddingHorizontal: EDGE, paddingBottom: 24, gap: 16 },
  head: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 16, paddingVertical: 12, minHeight: 68 },
  change: { paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  which: { padding: 16, gap: 12 },
  home: { paddingHorizontal: 18, paddingBottom: 16, gap: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  item: { flexDirection: 'row', alignItems: 'stretch' },
  toggle: { flex: 1, flexDirection: 'row', gap: 14, alignItems: 'center', paddingLeft: 18, paddingVertical: 11, minHeight: 60 },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  edit: { width: 54, alignItems: 'center', justifyContent: 'center' },
  when: { paddingLeft: 62, paddingRight: 16, paddingBottom: 14, gap: 12 },
  day: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, paddingHorizontal: 13, borderRadius: 13 },
});
