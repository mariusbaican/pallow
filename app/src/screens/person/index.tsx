import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';

import { Button, IconButton } from '@/components/button';
import { Cushion } from '@/components/cushion';
import { Icon, type IconName } from '@/components/icon';
import { Press } from '@/components/press';
import { Card, Footer, Line, Screen, TopBar } from '@/components/screen';
import { Text } from '@/components/text';
import { countNotesFor, factsFor, getPerson, groupsFor, notesFor, openRemindersFor, pastFactsFor, setReminderDone, updatePerson, type Fact, type Note } from '@/db/queries';
import { useLive } from '@/hooks/use-live';
import { EDGE, useTheme } from '@/theme';
import { daysBetween, formatBirthday, formatDay, friendlyDay, nextBirthday, toDay, today, turningAge } from '@/utils/dates';
import { FIELD, FIELD_ORDER, type Field } from '@/utils/fields';
import { firstName } from '@/utils/names';

const FEW = 3;

const Row = ({ label, onPress, children, first }: { label: string; onPress: () => void; children: React.ReactNode; first?: boolean }) => {
  const theme = useTheme();
  return (
    <>
      {first ? null : <Line />}
      <Press row tint={theme.wash} onPress={onPress} style={styles.fact}>
        <Text v="small" style={styles.label}>{label}</Text>
        <View style={{ flex: 1 }}>{children}</View>
      </Press>
    </>
  );
};

/** One kind of thing about someone. Long lists fold after three. */
const FactGroup = ({ label, facts, first }: { label: string; facts: Fact[]; first: boolean }) => {
  const router = useRouter();
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const newest = [...facts].reverse();
  const shown = open ? newest : newest.slice(0, FEW);
  return (
    <>
      {first ? null : <Line />}
      <View style={styles.group}>
        <Text v="small" style={[styles.label, { paddingTop: 11 }]}>{label}</Text>
        <View style={{ flex: 1 }}>
          {shown.map((f) => (
            <Press key={f.id} row tint={theme.wash} accessibilityLabel={`${label}: ${f.value}`} accessibilityHint="Opens it to edit" onPress={() => router.push(`/fact?id=${f.id}`)} style={styles.value}>
              <Text v="strong">{f.value}</Text>
            </Press>
          ))}
          {facts.length > FEW ? (
            <Press row tint={theme.wash} onPress={() => setOpen(!open)} style={styles.value}>
              <Text v="small">{open ? 'Show fewer' : `${facts.length - FEW} more`}</Text>
            </Press>
          ) : null}
        </View>
      </View>
    </>
  );
};

export const NoteRow = ({ note, first }: { note: Note; first?: boolean }) => {
  const router = useRouter();
  const theme = useTheme();
  return (
    <>
      {first ? null : <Line />}
      <Press row tint={theme.wash} onPress={() => router.push(`/saved-note?id=${note.id}`)} style={styles.note}>
        <Text numberOfLines={3} style={{ fontSize: 15.5, lineHeight: 22 }}>{note.body}</Text>
        <Text v="tiny">{friendlyDay(toDay(new Date(note.created_at)))}</Text>
      </Press>
    </>
  );
};

const Ahead = ({ icon, title, when, onPress, onDone }: { icon: IconName; title: string; when: string; onPress: () => void; onDone?: () => void }) => {
  const theme = useTheme();
  return (
    <View style={[styles.ahead, { backgroundColor: theme.notice }]}>
      <Press onPress={onPress} accessibilityLabel={`${title}, ${when}`} style={styles.aheadMain}>
        <Icon name={icon} color={theme.butter} size={22} />
        <View style={{ flex: 1 }}>
          <Text v="strong" color="onNotice">{title}</Text>
          <Text v="small" style={{ color: theme.butter }}>{when}</Text>
        </View>
      </Press>
      {onDone ? <IconButton name="check" label={`Mark done: ${title}`} color="#FFFFFF" onPress={onDone} /> : null}
    </View>
  );
};

export const PersonPage = ({ id }: { id: number }) => {
  const router = useRouter();
  const theme = useTheme();
  const [showPast, setShowPast] = useState(false);
  const data = useLive(() => {
    const person = getPerson(id);
    return person && { person, facts: factsFor(id), past: pastFactsFor(id), notes: notesFor(id, { limit: 3 }), noteCount: countNotesFor(id), reminders: openRemindersFor(id), groups: groupsFor(id) };
  }, [id]);

  if (!data) {
    return (
      <Screen>
        <TopBar />
        <Text v="heading" center style={{ paddingTop: 80 }}>This friend isn’t here any more</Text>
      </Screen>
    );
  }
  const { person, facts, past, notes, noteCount, reminders, groups } = data;
  const name = firstName(person);
  const now = today();
  const next = person.birthday ? nextBirthday(person.birthday, now) : null;
  const birthdaySoon = next && daysBetween(now, next) <= 30;
  const age = person.birthday && next ? turningAge(person.birthday, next) : null;

  const rows: { key: string; label: string; facts: Fact[] }[] = [];
  for (const field of FIELD_ORDER) {
    const own = facts.filter((f) => f.field === field);
    const labels = [...new Set(own.map((f) => f.label))];
    for (const label of labels) rows.push({ key: `${field}-${label}`, label: label ?? FIELD[field as Field].label, facts: own.filter((f) => f.label === label) });
  }
  const under = [person.nickname ? `“${person.nickname}”` : null, ...groups.map((g) => g.name)].filter(Boolean).join(' · ');

  return (
    <Screen>
      <TopBar
        right={
          <>
            <IconButton name="sofa" label={person.pinned ? `Take ${name} off the sofa` : `Keep ${name} on the sofa`} bg={person.pinned ? theme.accent : undefined} color={person.pinned ? '#20234F' : theme.ink} onPress={() => updatePerson(id, { pinned: !person.pinned })} />
            <IconButton name="pencil" label={`Edit ${name}`} onPress={() => router.push(`/person/edit?id=${id}`)} />
          </>
        }
      />
      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.who}>
          <Cushion name={person.name} design={person.cushion} size={64} />
          <View style={{ flex: 1 }}>
            <Text v="title" numberOfLines={2}>{person.name}</Text>
            {under ? <Text v="small" numberOfLines={2}>{under}</Text> : null}
          </View>
        </View>

        {birthdaySoon || reminders.length ? (
          <View style={{ gap: 8 }}>
            {birthdaySoon ? <Ahead icon="cake" title={age ? `Turning ${age}` : 'Birthday'} when={friendlyDay(next)} onPress={() => router.push(`/person/edit?id=${id}`)} /> : null}
            {reminders.slice(0, 4).map((r) => (
              <Ahead key={r.id} icon="bell" title={r.title} when={friendlyDay(r.due)} onPress={() => router.push(`/reminder?id=${r.id}`)} onDone={() => setReminderDone(r.id, true)} />
            ))}
          </View>
        ) : null}

        <Card>
          {person.birthday ? (
            <Row first label="Birthday" onPress={() => router.push(`/person/edit?id=${id}`)}>
              <Text v="strong">{formatBirthday(person.birthday)}</Text>
            </Row>
          ) : null}
          {rows.map((r, i) => <FactGroup key={r.key} label={r.label} facts={r.facts} first={i === 0 && !person.birthday} />)}
          {person.phone ? (
            <Row label="Phone" first={!rows.length && !person.birthday} onPress={() => void Linking.openURL(`tel:${person.phone}`)}>
              <Text v="strong">{person.phone}</Text>
            </Row>
          ) : null}
          {rows.length || person.birthday || person.phone ? <Line inset={0} /> : (
            <Text color="soft" style={{ padding: 18, paddingBottom: 4 }}>Nothing about {name} yet. Say what you know, or fill it in yourself.</Text>
          )}
          <View style={styles.adds}>
            <Press onPress={() => router.push(`/fact?person=${id}`)} style={styles.add}>
              <Icon name="plus" color={theme.ink} size={18} weight={2.4} />
              <Text v="strong">Add detail</Text>
            </Press>
            <Press onPress={() => router.push(`/reminder?person=${id}`)} style={styles.add}>
              <Icon name="bell" color={theme.ink} size={18} weight={2.2} />
              <Text v="strong">Remind me</Text>
            </Press>
          </View>
        </Card>

        {notes.length ? (
          <View style={{ gap: 10 }}>
            <View style={styles.headRow}>
              <Text v="heading" style={{ flex: 1 }}>Notes</Text>
              {noteCount > notes.length ? (
                <Press onPress={() => router.push(`/person/notes?id=${id}`)} hitSlop={12} accessibilityLabel={`See all ${noteCount} notes`}>
                  <Text v="strong">See all {noteCount}</Text>
                </Press>
              ) : null}
            </View>
            <Card>{notes.map((n, i) => <NoteRow key={n.id} note={n} first={i === 0} />)}</Card>
          </View>
        ) : null}

        {past.length ? (
          <View style={{ gap: 10 }}>
            <Press onPress={() => setShowPast(!showPast)} style={styles.headRow} accessibilityState={{ expanded: showPast }}>
              <Text v="heading" style={{ flex: 1 }}>Before</Text>
              <View style={{ transform: [{ rotate: showPast ? '180deg' : '0deg' }] }}><Icon name="down" color={theme.soft} size={20} /></View>
            </Press>
            {showPast ? (
              <Card>
                {past.map((f, i) => (
                  <Row key={f.id} first={i === 0} label={f.label ?? FIELD[f.field].label} onPress={() => router.push(`/fact?id=${f.id}`)}>
                    <Text>{f.value}</Text>
                    <Text v="tiny">until {formatDay(toDay(new Date(f.replaced_at!)))}</Text>
                  </Row>
                ))}
              </Card>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
      <Footer>
        <Button title={`Add a note about ${name}`} icon="mic" onPress={() => router.push(`/note?about=${id}`)} />
      </Footer>
    </Screen>
  );
};

const styles = StyleSheet.create({
  page: { paddingHorizontal: EDGE, paddingTop: 4, paddingBottom: 24, gap: 20 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  ahead: { borderRadius: 18, flexDirection: 'row', alignItems: 'center', paddingRight: 8 },
  aheadMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 16, paddingVertical: 12, minHeight: 60 },
  fact: { flexDirection: 'row', gap: 12, paddingHorizontal: 18, paddingVertical: 13 },
  group: { flexDirection: 'row', gap: 12, paddingLeft: 18, paddingVertical: 3 },
  value: { paddingVertical: 9, paddingRight: 18, minHeight: 40, justifyContent: 'center' },
  label: { width: 96, paddingTop: 1 },
  note: { paddingHorizontal: 18, paddingVertical: 14, gap: 6 },
  headRow: { flexDirection: 'row', alignItems: 'center', minHeight: 32, paddingHorizontal: 2 },
  adds: { flexDirection: 'row' },
  add: { flex: 1, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', minHeight: 54 },
});
