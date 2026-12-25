import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

import { useRouter } from '@/hooks/use-router';
import { Button, IconButton } from '@/components/button';
import { Input } from '@/components/input';
import { Patch } from '@/components/patch';
import { Press } from '@/components/press';
import { Card, Footer, Gone, Screen, TopBar } from '@/components/screen';
import { Scroll } from '@/components/scroll';
import { Text } from '@/components/text';
import { addFact, deleteFact, factsFor, getFact, getNote, getPerson, ownLabels, updateFact, updatePerson } from '@/db/queries';
import { KindPicker } from '@/screens/kind-picker';
import { offerNotifications } from '@/services/notify';
import { EDGE, useTheme } from '@/theme';
import { formatBirthday, formatDay, parseBirthday, toDay } from '@/utils/dates';
import { FIELD, SECTION_OF, type Field } from '@/utils/fields';
import type { Kind } from '@/utils/find-kind';
import { firstName } from '@/utils/names';

export default function FactScreen() {
  const params = useLocalSearchParams<{ id?: string; person?: string }>();
  const router = useRouter();
  const theme = useTheme();
  const [fact] = useState(() => (params.id ? getFact(Number(params.id)) : null));
  const personId = fact?.person_id ?? Number(params.person);
  const [person] = useState(() => getPerson(personId));
  const [source] = useState(() => (fact?.note_id ? getNote(fact.note_id) : null));
  const [taken] = useState(() => {
    const has = new Map<Field, string>(factsFor(personId).filter((f) => FIELD[f.field].single).map((f) => [f.field, f.value]));
    if (person?.birthday) has.set('birthday', formatBirthday(person.birthday));
    return has;
  });
  const [own] = useState(ownLabels);
  const [kind, setKind] = useState<Kind | null>(fact ? { field: fact.field, label: fact.label } : null);
  const [value, setValue] = useState(fact?.value ?? '');
  const [label, setLabel] = useState(fact?.label ?? '');
  if (!person) return <Gone />;

  const isBirthday = kind?.field === 'birthday';
  const birthday = isBirthday ? parseBirthday(value) : null;
  const save = () => {
    if (!kind) return;
    if (fact) updateFact(fact.id, value, fact.field === 'other' ? label : fact.label);
    else if (birthday) {
      updatePerson(personId, { birthday });
      void offerNotifications().catch(() => {});
    } else addFact(personId, kind.field, value, { label: kind.label });
    router.back();
  };
  const now = !fact && kind ? taken.get(kind.field) : null;
  const hint = isBirthday
    ? value.trim().length > 4 && !birthday ? 'Write a day and a month, like 19 May.' : now ? `This takes the place of ${now}.` : undefined
    : now ? `This takes the place of “${now}”, which moves to Before.` : undefined;
  const name = kind ? (kind.label ?? FIELD[kind.field].label) : '';
  return (
    <Screen>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <TopBar close title={firstName(person)} right={fact ? <IconButton name="trash" label="Delete this detail" color={theme.danger} onPress={() => { deleteFact(fact.id); router.back(); }} /> : undefined} />
        <Scroll contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
          {!kind ? (
            <>
              <Text v="title">What’s it about?</Text>
              <KindPicker taken={taken} own={own} onPick={setKind} />
            </>
          ) : (
            <>
              <View style={styles.kind}>
                <Patch icon={FIELD[kind.field].icon} color={theme.cloth[SECTION_OF[kind.field]].patch} size={50} />
                <Text v="title" style={{ flex: 1, fontSize: 26, lineHeight: 32 }}>{fact?.field === 'other' ? label.trim() || FIELD.other.label : name}</Text>
                {fact ? null : <Press onPress={() => setKind(null)} accessibilityLabel={`${name}. Choose something else`} style={styles.change}><Text v="small">Change</Text></Press>}
              </View>
              {fact?.field === 'other' ? <Input label="Name of this detail" value={label} onChangeText={setLabel} placeholder={FIELD.other.label} maxLength={30} /> : null}
              <Input
                key={name}
                accessibilityLabel={name}
                value={value}
                onChangeText={setValue}
                placeholder={kind.label ? 'What would you like to remember?' : FIELD[kind.field].hint}
                autoFocus
                multiline={!isBirthday}
                maxLength={400}
                hint={hint}
              />
            </>
          )}
          {source ? (
            <View style={{ gap: 8 }}>
              <Text v="small">From your note on {formatDay(toDay(new Date(source.created_at)))}</Text>
              <Card>
                <Press row tint={theme.wash} onPress={() => router.push(`/saved-note?id=${source.id}`)} style={{ padding: 18 }}>
                  <Text numberOfLines={5}>{source.body}</Text>
                </Press>
              </Card>
            </View>
          ) : null}
        </Scroll>
        {kind ? <Footer><Button title="Save" disabled={!value.trim() || (isBirthday && !birthday)} onPress={save} /></Footer> : null}
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: EDGE, paddingTop: 8, paddingBottom: 48, gap: 22 },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  change: { minHeight: 44, paddingHorizontal: 8, justifyContent: 'center' },
});
