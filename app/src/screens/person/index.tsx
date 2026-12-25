import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import Animated, { Easing, FadeOutRight, LinearTransition, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { useRouter } from '@/hooks/use-router';
import { Button, IconButton } from '@/components/button';
import { Cushion } from '@/components/cushion';
import { Icon, type IconName } from '@/components/icon';
import { PartyHat } from '@/components/party-hat';
import { Patch } from '@/components/patch';
import { Press } from '@/components/press';
import { Card, Footer, Line, Gone, Screen, TopBar } from '@/components/screen';
import { Scroll } from '@/components/scroll';
import { Squish } from '@/components/squish';
import { Text } from '@/components/text';
import { Tick, useTickOff } from '@/components/tick';
import { countNotesFor, factsFor, getPerson, groupsFor, notesFor, openRemindersFor, pastFactsFor, setReminderDone, updatePerson, type Fact, type Note } from '@/db/queries';
import { useLive } from '@/hooks/use-live';
import { EDGE, useTheme } from '@/theme';
import { daysBetween, formatBirthday, formatDay, friendlyDay, nextBirthday, toDay, today, turningAge } from '@/utils/dates';
import { FIELD, SECTIONS, type SectionKey } from '@/utils/fields';
import { firstName } from '@/utils/names';

/** Longer lists fold here. */
const FEW = 6;

type Detail = { key: string; icon: IconName; label: string; /** Several things at once, each its own small label. */ many: Fact[] | null; value: string; onPress: () => void };

const Labels = ({ label, facts }: { label: string; facts: Fact[] }) => {
  const router = useRouter();
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const newest = [...facts].reverse();
  /** "1 more" takes as much room as simply showing it. */
  const folds = facts.length > FEW + 1;
  const shown = open || !folds ? newest : newest.slice(0, FEW);
  return (
    <View style={styles.labels}>
      {shown.map((f) => (
        <Press key={f.id} accessibilityLabel={`${label}: ${f.value}`} accessibilityHint="Opens it to edit" hitSlop={3.5} onPress={() => router.push(`/fact?id=${f.id}`)} style={[styles.sewn, { backgroundColor: theme.label }]}>
          <Text v="strong" style={styles.sewnText}>{f.value}</Text>
        </Press>
      ))}
      {folds ? (
        <Press onPress={() => setOpen(!open)} style={styles.sewn}>
          <Text v="strong" color="soft" style={styles.sewnText}>{open ? 'Show fewer' : `${facts.length - FEW} more`}</Text>
        </Press>
      ) : null}
    </View>
  );
};

/** A piece of coloured cloth with the details that belong together, each under its own patch. */
const Cloth = ({ kind, title, lines }: { kind: SectionKey; title: string; lines: Detail[] }) => {
  const theme = useTheme();
  const { bg, patch } = theme.cloth[kind];
  return (
    <View style={[styles.cloth, { backgroundColor: bg }]}>
      <View pointerEvents="none" style={[styles.seam, { borderColor: patch }]} />
      <Text v="heading" style={styles.clothTitle}>{title}</Text>
      {lines.map((l) => {
        const label = l.label === title ? null : <Text v="small">{l.label}</Text>;
        return l.many ? (
          <View key={l.key} style={styles.line}>
            <Patch icon={l.icon} color={patch} />
            <View style={{ flex: 1, gap: 6 }}>
              {label}
              <Labels label={l.label} facts={l.many} />
            </View>
          </View>
        ) : (
          <Press key={l.key} row tint={theme.label} onPress={l.onPress} accessibilityLabel={`${l.label}: ${l.value}`} style={[styles.line, { alignItems: 'center' }]}>
            <Patch icon={l.icon} color={patch} />
            <View style={{ flex: 1 }}>
              {label}
              <Text v="strong">{l.value}</Text>
            </View>
          </Press>
        );
      })}
    </View>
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

const LEAVE = FadeOutRight.duration(200);
const CLOSE = LinearTransition.duration(220).easing(Easing.bezier(0.23, 1, 0.32, 1));

const Ahead = ({ icon, title, when, onPress, onDone }: { icon: IconName; title: string; when: string; onPress: () => void; onDone?: () => void }) => {
  const theme = useTheme();
  const [ticked, tick] = useTickOff(() => onDone?.());
  return (
    <Animated.View exiting={LEAVE} layout={CLOSE} style={[styles.ahead, { backgroundColor: theme.notice }]}>
      <Press onPress={onPress} accessibilityLabel={`${title}, ${when}`} style={styles.aheadMain}>
        <Icon name={icon} color={theme.butter} size={22} />
        <View style={{ flex: 1, opacity: ticked ? 0.6 : 1 }}>
          <Text v="strong" color="onNotice" style={ticked && { textDecorationLine: 'line-through' }}>{title}</Text>
          <Text v="small" style={{ color: theme.butter }}>{when}</Text>
        </View>
      </Press>
      {onDone ? (
        <Press accessibilityRole="checkbox" accessibilityState={{ checked: ticked }} accessibilityLabel={`Mark done: ${title}`} onPress={tick} style={styles.box}>
          <Tick on={ticked} size={28} border="rgba(255,255,255,0.7)" />
        </Press>
      ) : null}
    </Animated.View>
  );
};

export const PersonPage = ({ id }: { id: number }) => {
  const router = useRouter();
  const theme = useTheme();
  const [showPast, setShowPast] = useState(false);
  const still = useReducedMotion();
  /** A little jump when they're given a place on the sofa. */
  const hop = useSharedValue(0);
  const pop = useAnimatedStyle(() => ({ transform: [{ translateY: hop.get() * -9 }, { rotate: `${hop.get() * -9}deg` }] }));
  const data = useLive(() => {
    const person = getPerson(id);
    return person && { person, facts: factsFor(id), past: pastFactsFor(id), notes: notesFor(id, { limit: 3 }), noteCount: countNotesFor(id), reminders: openRemindersFor(id), groups: groupsFor(id) };
  }, [id]);

  if (!data) {
    return (
      <Gone />
    );
  }
  const { person, facts, past, notes, noteCount, reminders, groups } = data;
  const name = firstName(person);
  const now = today();
  const next = person.birthday ? nextBirthday(person.birthday, now) : null;
  const birthdaySoon = next && daysBetween(now, next) <= 30;
  const age = person.birthday && next ? turningAge(person.birthday, next) : null;

  const editPerson = () => router.push(`/person/edit?id=${id}`);
  const isBirthday = next === now;
  const pin = () => {
    updatePerson(id, { pinned: !person.pinned });
    if (person.pinned) return;
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    if (!still) hop.set(withSequence(withTiming(1, { duration: 150, easing: Easing.out(Easing.quad) }), withSpring(0, { duration: 500, dampingRatio: 0.4 })));
  };
  const cloths = SECTIONS.map(({ key, title, fields }) => {
    const lines: Detail[] = [];
    for (const field of fields) {
      const { icon, single } = FIELD[field];
      if (field === 'birthday') {
        if (person.birthday) lines.push({ key: field, icon, label: 'Birthday', many: null, value: formatBirthday(person.birthday), onPress: editPerson });
        continue;
      }
      const own = facts.filter((f) => f.field === field);
      for (const label of new Set(own.map((f) => f.label))) {
        const these = own.filter((f) => f.label === label);
        lines.push({
          key: `${field}-${label}`, icon, label: label ?? FIELD[field].label, value: these[0].value,
          many: single || these.length === 1 ? null : these,
          onPress: () => router.push(`/fact?id=${these[0].id}`),
        });
      }
    }
    if (key === 'days' && person.phone) lines.push({ key: 'phone', icon: 'phone', label: 'Phone', many: null, value: person.phone, onPress: () => void Linking.openURL(`tel:${person.phone}`) });
    return { key, title, lines };
  }).filter((c) => c.lines.length);
  const under = [person.nickname ? `“${person.nickname}”` : null, ...groups.map((g) => g.name)].filter(Boolean).join(' · ');

  return (
    <Screen>
      <TopBar
        right={
          <>
            <IconButton name="sofa" label={person.pinned ? `Take ${name} off the sofa` : `Keep ${name} on the sofa`} bg={person.pinned ? theme.accent : undefined} color={person.pinned ? '#20234F' : theme.ink} onPress={pin} />
            <IconButton name="pencil" label={`Edit ${name}`} onPress={() => router.push(`/person/edit?id=${id}`)} />
          </>
        }
      />
      <Scroll contentContainerStyle={[styles.page, isBirthday && styles.hatRoom]}>
        <View style={styles.who}>
          <Animated.View style={pop}>
            <Squish feathers>
              <Cushion name={person.name} design={person.cushion} size={64} />
              {isBirthday ? <PartyHat size={34} /> : null}
            </Squish>
          </Animated.View>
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

        {cloths.length ? (
          <View style={{ gap: 12 }}>{cloths.map((c) => <Cloth key={c.key} kind={c.key} title={c.title} lines={c.lines} />)}</View>
        ) : (
          <Text color="soft">Nothing about {name} yet. Say what you know, or fill it in yourself.</Text>
        )}
        <View style={styles.adds}>
          <Button title="Add detail" kind="quiet" icon="plus" onPress={() => router.push(`/fact?person=${id}`)} style={styles.add} />
          <Button title="Remind me" kind="quiet" icon="bell" onPress={() => router.push(`/reminder?person=${id}`)} style={styles.add} />
        </View>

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
                  <View key={f.id}>
                    {i ? <Line inset={74} /> : null}
                    <Press row tint={theme.wash} onPress={() => router.push(`/fact?id=${f.id}`)} style={[styles.line, { alignItems: 'center' }]}>
                      <Patch icon={FIELD[f.field].icon} color={theme.line} />
                      <View style={{ flex: 1 }}>
                        <Text v="small">{f.label ?? FIELD[f.field].label}, until {formatDay(toDay(new Date(f.replaced_at!)))}</Text>
                        <Text>{f.value}</Text>
                      </View>
                    </Press>
                  </View>
                ))}
              </Card>
            ) : null}
          </View>
        ) : null}
      </Scroll>
      <Footer>
        <Button title={`Add a note about ${name}`} icon="mic" onPress={() => router.push(`/note?about=${id}`)} />
      </Footer>
    </Screen>
  );
};

const styles = StyleSheet.create({
  // The space on top is for the cushion's hop, and on a birthday for the hat.
  page: { paddingHorizontal: EDGE, paddingTop: 14, paddingBottom: 24, gap: 20 },
  hatRoom: { paddingTop: 30 },
  who: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  ahead: { borderRadius: 18, flexDirection: 'row', alignItems: 'center' },
  aheadMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: 16, paddingVertical: 12, minHeight: 60 },
  box: { width: 60, height: 60, alignItems: 'center', justifyContent: 'center' },
  cloth: { borderRadius: 24, paddingVertical: 14, overflow: 'hidden' },
  seam: { position: 'absolute', left: 5, top: 5, right: 5, bottom: 5, borderRadius: 19, borderWidth: 1.5, borderStyle: 'dashed' },
  clothTitle: { paddingHorizontal: 18, paddingBottom: 4, fontSize: 18 },
  line: { flexDirection: 'row', gap: 14, paddingHorizontal: 18, paddingVertical: 8 },
  labels: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginLeft: -3 },
  sewn: { borderRadius: 12, paddingHorizontal: 12, minHeight: 37, paddingVertical: 7, justifyContent: 'center' },
  sewnText: { fontSize: 15.5, lineHeight: 21 },
  note: { paddingHorizontal: 18, paddingVertical: 14, gap: 6 },
  headRow: { flexDirection: 'row', alignItems: 'center', minHeight: 32, paddingHorizontal: 2 },
  adds: { flexDirection: 'row', gap: 10 },
  add: { flex: 1, minHeight: 50, paddingHorizontal: 10 },
});
