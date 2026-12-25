import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

import { Button, IconButton } from '@/components/button';
import { Chip } from '@/components/chip';
import { Input } from '@/components/input';
import { Press } from '@/components/press';
import { Card, Footer, Screen, TopBar } from '@/components/screen';
import { Text } from '@/components/text';
import { addFact, deleteFact, factsFor, getFact, getNote, getPerson, updateFact } from '@/db/queries';
import { EDGE, useTheme } from '@/theme';
import { formatDay, toDay } from '@/utils/dates';
import { FIELD, FIELD_ORDER, type Field } from '@/utils/fields';
import { firstName } from '@/utils/names';

export default function FactScreen() {
  const params = useLocalSearchParams<{ id?: string; person?: string }>();
  const router = useRouter();
  const theme = useTheme();
  const [fact] = useState(() => (params.id ? getFact(Number(params.id)) : null));
  const personId = fact?.person_id ?? Number(params.person);
  const [person] = useState(() => getPerson(personId));
  const [source] = useState(() => (fact?.note_id ? getNote(fact.note_id) : null));
  const [taken] = useState(() => new Set(factsFor(personId).map((f) => f.field)));
  const [field, setField] = useState<Field>(fact?.field ?? FIELD_ORDER.find((f) => !taken.has(f)) ?? 'other');
  const [value, setValue] = useState(fact?.value ?? '');
  const [label, setLabel] = useState(fact?.label ?? '');
  if (!person) return <Screen><TopBar close /></Screen>;

  const save = () => {
    if (fact) updateFact(fact.id, value, label);
    else addFact(personId, field, value, { label: field === 'other' ? label : null });
    router.back();
  };
  const replaces = !fact && FIELD[field].single ? factsFor(personId).find((f) => f.field === field) : null;
  return (
    <Screen>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <TopBar close title={firstName(person)} right={fact ? <IconButton name="trash" label="Delete this detail" color={theme.danger} onPress={() => { deleteFact(fact.id); router.back(); }} /> : undefined} />
        <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
          {fact ? null : (
            <View style={styles.chips}>
              {FIELD_ORDER.map((f) => <Chip key={f} title={FIELD[f].label} on={f === field} onPress={() => setField(f)} />)}
            </View>
          )}
          {field === 'other' ? <Input label="Label, if you like" value={label} onChangeText={setLabel} placeholder="Shoe size" maxLength={30} /> : null}
          <Input
            label={field === 'other' && label.trim() ? label : FIELD[field].label}
            value={value}
            onChangeText={setValue}
            placeholder={FIELD[field].hint}
            autoFocus
            multiline
            maxLength={400}
            hint={replaces ? `This takes the place of “${replaces.value}”, which moves to Before.` : undefined}
          />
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
        </ScrollView>
        <Footer><Button title="Save" disabled={!value.trim()} onPress={save} /></Footer>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: EDGE, paddingVertical: 8, gap: 22 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
