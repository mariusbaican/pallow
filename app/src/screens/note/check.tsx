import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/button';
import { Chip } from '@/components/chip';
import { Cushion } from '@/components/cushion';
import { Icon } from '@/components/icon';
import { Input } from '@/components/input';
import { PeoplePicker } from '@/components/people-picker';
import { Press } from '@/components/press';
import { Card, Footer, Line, TopBar } from '@/components/screen';
import { Text } from '@/components/text';
import { factsFor, getPerson, recentFirst, type KeepGroup } from '@/db/queries';
import { EDGE, useTheme } from '@/theme';
import { formatBirthday, onDay, parseBirthday } from '@/utils/dates';
import { FIELD } from '@/utils/fields';
import type { CheckGroup, CheckItem } from '@/utils/resolve';

/** More friends than this with one name, and the rest are a tap away in the full list. */
const FEW = 5;

type Props = { note: string; groups: CheckGroup[]; mentioned: number[]; onBack: () => void; onKeep: (groups: KeepGroup[], alsoAbout: number[]) => void };

const Tick = ({ on }: { on: boolean }) => {
  const theme = useTheme();
  return (
    <View style={[styles.tick, on ? { backgroundColor: theme.primary } : { borderWidth: 2, borderColor: theme.soft }]}>
      {on ? <Icon name="check" color={theme.accent === theme.primary ? theme.onPrimary : theme.accent} size={20} weight={3} /> : null}
    </View>
  );
};

const ItemRow = ({ item, was, onToggle, onChange }: { item: CheckItem; was: string | null; onToggle: () => void; onChange: (value: string) => void }) => {
  const theme = useTheme();
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState(item.value);
  const label = item.kind === 'reminder' ? `Remind you ${onDay(item.date!)}` : FIELD[item.field].label;
  const value = item.birthday ? formatBirthday(item.birthday) : item.value;
  if (editing) {
    const done = () => setEditing(null);
    // Kept as it's typed, so the button below never saves the old words.
    const type = (next: string) => {
      setDraft(next);
      if (next.trim()) onChange(next.trim());
    };
    return (
      <View style={{ padding: 14, gap: 10 }}>
        <Input label={editing} value={draft} onChangeText={type} autoFocus onSubmitEditing={done} returnKeyType="done" maxLength={240} />
        <Button title="Done" kind="quiet" onPress={done} style={{ minHeight: 46 }} />
      </View>
    );
  }
  return (
    <View style={styles.item}>
      <Press row tint={theme.wash} accessibilityRole="checkbox" accessibilityState={{ checked: item.on }} accessibilityLabel={`${label}: ${value}`} onPress={onToggle} style={styles.toggle}>
        <Tick on={item.on} />
        <View style={{ flex: 1, opacity: item.on ? 1 : 0.5 }}>
          <Text v="small">{label}</Text>
          <Text v="strong" style={!item.on && { textDecorationLine: 'line-through' }}>{value}</Text>
          {was && item.on ? <Text v="small">Now saved: {was}</Text> : null}
        </View>
      </Press>
      <Press onPress={() => {
        setDraft(item.value);
        setEditing(label);
      }} accessibilityLabel={`Change ${value}`} style={styles.edit}>
        <Icon name="pencil" color={theme.soft} size={20} />
      </Press>
    </View>
  );
};

export const Check = ({ note, groups: found, mentioned, onBack, onKeep }: Props) => {
  const [groups, setGroups] = useState(() => found.map((g) => ({ ...g, options: recentFirst(g.options) })));
  const [without, setWithout] = useState<number[]>([]);
  const [choosing, setChoosing] = useState<string | null>(null);
  const change = (key: string, fn: (g: CheckGroup) => CheckGroup) => setGroups((all) => all.map((g) => (g.key === key ? fn(g) : g)));
  const changeItem = (key: string, item: string, fn: (i: CheckItem) => CheckItem) => change(key, (g) => ({ ...g, items: g.items.map((i) => (i.key === item ? fn(i) : i)) }));

  const kept = groups.filter((g) => g.items.some((i) => i.on));
  const count = kept.reduce((n, g) => n + g.items.filter((i) => i.on).length, 0);
  const unsure = kept.filter((g) => !g.personId && !g.isNew);
  // Friends the note names without anything new still get the note itself, unless the name was unclear.
  const inGroups = new Set([...found, ...groups].flatMap((g) => [...(g.personId ? [g.personId] : []), ...g.options]));
  const also = mentioned.filter((id) => !inGroups.has(id));
  const alsoAbout = also.filter((id) => !without.includes(id));
  const birthdayAtFirst = new Set(found.flatMap((g) => g.items.filter((i) => i.birthday).map((i) => i.key)));

  const words = ['', 'this', 'both', 'all three', 'all four', 'all five', 'all six'];
  const total = groups.reduce((n, g) => n + g.items.length, 0);
  const title = count === 0 ? 'Keep just the note' : unsure.length ? `Which ${unsure[0].name}?` : count === total ? `Keep ${words[count] ?? `all ${count}`}` : `Keep ${count}`;

  const keep = () =>
    onKeep(
      kept.map((g) => ({
        personId: g.personId,
        newName: g.personId ? null : g.name,
        items: g.items.filter((i) => i.on).map(({ kind, field, value, date, birthday }) => ({ kind, field, value, date, birthday })),
      })),
      count === 0 ? mentioned.filter((id) => !without.includes(id)) : alsoAbout,
    );

  const picking = groups.find((g) => g.key === choosing);
  if (picking) {
    return (
      <PeoplePicker
        title={`Who is ${picking.name}?`}
        newName={picking.name}
        likely={picking.options}
        onBack={() => setChoosing(null)}
        onPick={(id) => {
          change(picking.key, (g) => ({ ...g, personId: id, isNew: id === null }));
          setChoosing(null);
        }}
      />
    );
  }

  return (
    <>
      <TopBar onBack={onBack} />
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <View style={{ gap: 4 }}>
          <Text v="title">{groups.length ? 'Worth keeping' : 'Nothing to file'}</Text>
          <Text color="soft">{groups.length ? 'Tap anything you don’t want to keep.' : 'No new details in this one. You can still keep the note itself.'}</Text>
        </View>
        {groups.length ? (
          groups.map((g) => {
            const person = g.personId ? getPerson(g.personId) : null;
            const facts = person ? factsFor(person.id) : [];
            const was = (i: CheckItem) => {
              if (i.birthday) return person?.birthday && formatBirthday(person.birthday) !== formatBirthday(i.birthday) ? formatBirthday(person.birthday) : null;
              return i.kind === 'fact' && FIELD[i.field].single ? (facts.find((f) => f.field === i.field && f.value !== i.value)?.value ?? null) : null;
            };
            return (
              <Card key={g.key}>
                {person || g.isNew || !g.options.length ? (
                  <Press onPress={() => setChoosing(g.key)} accessibilityLabel={`${person?.name ?? g.name}. Change who this is about`} style={styles.head}>
                    {person ? <Cushion name={person.name} design={person.cushion} size={46} /> : null}
                    <View style={{ flex: 1 }}>
                      <Text v="heading" accessibilityRole="none">{person?.name ?? g.name}</Text>
                      {g.isNew ? <Text v="small">New friend</Text> : null}
                    </View>
                    <Text v="small">Change</Text>
                  </Press>
                ) : (
                  <View style={styles.which}>
                    <Text v="heading">Which {g.name}?</Text>
                    <View style={styles.chips}>
                      {g.options.slice(0, FEW).map((id) => (
                        <Chip key={id} title={getPerson(id)?.name ?? ''} onPress={() => change(g.key, (x) => ({ ...x, personId: id }))} />
                      ))}
                      <Chip title="A new friend" icon="plus" onPress={() => change(g.key, (x) => ({ ...x, personId: null, isNew: true }))} />
                      <Chip title="Someone else" onPress={() => setChoosing(g.key)} />
                    </View>
                  </View>
                )}
                {g.items.map((i) => (
                  <View key={i.key}>
                    <Line inset={62} />
                    <ItemRow
                      item={i}
                      was={was(i)}
                      onToggle={() => changeItem(g.key, i.key, (x) => ({ ...x, on: !x.on }))}
                      onChange={(value) => changeItem(g.key, i.key, (x) => {
                        const isBirthday = birthdayAtFirst.has(x.key);
                        const birthday = isBirthday ? parseBirthday(value) : null;
                        return { ...x, value, on: true, birthday, field: isBirthday ? (birthday ? 'birthday' : 'other') : x.field };
                      })}
                    />
                  </View>
                ))}
              </Card>
            );
          })
        ) : (
          <Card style={{ padding: 18 }}><Text>{note}</Text></Card>
        )}
        {also.length ? (
          <View style={{ gap: 10 }}>
            <Text v="small">{groups.length ? 'The note is also kept with' : 'The note is kept with'}</Text>
            <View style={styles.chips}>
              {also.map((id) => (
                <Chip key={id} title={getPerson(id)?.name ?? ''} on={!without.includes(id)} onPress={() => setWithout((all) => (all.includes(id) ? all.filter((x) => x !== id) : [...all, id]))} />
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>
      <Footer>
        <Button title={title} disabled={unsure.length > 0} onPress={keep} />
      </Footer>
    </>
  );
};

const styles = StyleSheet.create({
  page: { paddingHorizontal: EDGE, paddingBottom: 24, gap: 16 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 12, minHeight: 64 },
  which: { padding: 16, gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  item: { flexDirection: 'row', alignItems: 'stretch' },
  toggle: { flex: 1, flexDirection: 'row', gap: 14, alignItems: 'center', paddingLeft: 18, paddingVertical: 11, minHeight: 60 },
  edit: { width: 54, alignItems: 'center', justifyContent: 'center' },
  tick: { width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
