import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

import { useRouter } from '@/hooks/use-router';
import { Button, IconButton } from '@/components/button';
import { Cushion } from '@/components/cushion';
import { Input } from '@/components/input';
import { Press } from '@/components/press';
import { Card, Footer, Gone, Line, Screen, TopBar } from '@/components/screen';
import { Scroll } from '@/components/scroll';
import { Text } from '@/components/text';
import { deleteNote, fromNote, getNote, updateNote } from '@/db/queries';
import { useLive } from '@/hooks/use-live';
import { EDGE, useTheme } from '@/theme';
import { formatDay, onDay, toDay } from '@/utils/dates';
import { FIELD } from '@/utils/fields';
import { firstName } from '@/utils/names';
import { Alert } from '@/utils/alert';

export default function SavedNote() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const router = useRouter();
  const theme = useTheme();
  const data = useLive(() => {
    const note = getNote(id);
    return note && { note, ...fromNote(id) };
  }, [id]);
  const [draft, setDraft] = useState<string | null>(null);
  if (!data) return <Gone />;
  const { note, facts, reminders } = data;
  const found = [
    ...facts.map((f) => ({ key: `f${f.id}`, who: f.person, label: f.label ?? FIELD[f.field].label, value: f.value, open: () => router.push(`/fact?id=${f.id}`) })),
    ...reminders.map((r) => ({ key: `r${r.id}`, who: r.person, label: `Reminder ${onDay(r.due)}`, value: r.title, open: () => router.push(`/reminder?id=${r.id}`) })),
  ];

  const remove = () =>
    Alert.alert('Delete this note?', found.length ? `It also gave you ${found.length === 1 ? '1 detail' : `${found.length} details`}. Keep ${found.length === 1 ? 'it' : 'them'}?` : 'This can’t be undone.', [
      { text: 'Cancel', style: 'cancel' },
      ...(found.length ? [{ text: 'Delete everything', style: 'destructive' as const, onPress: () => { deleteNote(id, true); router.back(); } }] : []),
      { text: found.length ? 'Delete note only' : 'Delete', style: 'destructive', onPress: () => { deleteNote(id); router.back(); } },
    ]);

  return (
    <Screen>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <TopBar
          title={formatDay(toDay(new Date(note.created_at)))}
          right={
            <>
              {draft === null ? <IconButton name="pencil" label="Edit note" onPress={() => setDraft(note.body)} /> : null}
              <IconButton name="trash" label="Delete note" color={theme.danger} onPress={remove} />
            </>
          }
        />
        <Scroll contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
          {draft === null ? <Text selectable style={{ fontSize: 18, lineHeight: 28 }}>{note.body}</Text> : <Input value={draft} onChangeText={setDraft} multiline autoFocus style={{ minHeight: 180 }} accessibilityLabel="Note" />}
          {note.people.length ? (
            <View style={styles.people}>
              {note.people.map((p) => (
                <Press key={p.id} accessibilityLabel={p.name} onPress={() => router.push(`/person/${p.id}`)} style={[styles.person, { backgroundColor: theme.card }]}>
                  <Cushion name={p.name} design={p.cushion} size={34} />
                  <Text v="strong">{firstName(p)}</Text>
                </Press>
              ))}
            </View>
          ) : null}
          {found.length ? (
            <View style={{ gap: 10 }}>
              <Text v="heading">Saved from this note</Text>
              <Card>
                {found.map((f, i) => (
                  <View key={f.key}>
                    {i ? <Line /> : null}
                    <Press row tint={theme.wash} onPress={f.open} style={styles.found}>
                      <Text v="small">{firstName({ name: f.who })} · {f.label}</Text>
                      <Text v="strong">{f.value}</Text>
                    </Press>
                  </View>
                ))}
              </Card>
            </View>
          ) : null}
        </Scroll>
        {draft !== null ? (
          <Footer><Button title="Save" disabled={!draft.trim()} onPress={() => { updateNote(id, draft); setDraft(null); }} /></Footer>
        ) : note.waiting ? (
          <Footer><Button title="Sort it now" onPress={() => router.replace(`/note?waiting=${id}`)} /></Footer>
        ) : null}
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: EDGE, paddingTop: 8, paddingBottom: 28, gap: 24 },
  people: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingLeft: 9, paddingRight: 15, minHeight: 46, borderRadius: 15 },
  found: { paddingHorizontal: 18, paddingVertical: 12, gap: 1 },
});
