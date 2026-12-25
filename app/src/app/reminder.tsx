import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

import { useRouter } from '@/hooks/use-router';
import { Button, IconButton } from '@/components/button';
import { Cushion } from '@/components/cushion';
import { DayPicker } from '@/components/day-picker';
import { Icon } from '@/components/icon';
import { Input } from '@/components/input';
import { PeoplePicker } from '@/components/people-picker';
import { Press } from '@/components/press';
import { Card, Footer, Gone, Screen, TopBar } from '@/components/screen';
import { Scroll } from '@/components/scroll';
import { Text } from '@/components/text';
import { addReminder, deleteReminder, getPerson, getReminder, setReminderDone, updateReminder } from '@/db/queries';
import { offerNotifications } from '@/services/notify';
import { EDGE, useTheme } from '@/theme';
import { addDays, today } from '@/utils/dates';

export default function ReminderScreen() {
  const params = useLocalSearchParams<{ id?: string; person?: string }>();
  const router = useRouter();
  const theme = useTheme();
  const [saved] = useState(() => (params.id ? getReminder(Number(params.id)) : null));
  const [personId, setPersonId] = useState<number | null>(saved?.person_id ?? (params.person ? Number(params.person) : null));
  const [title, setTitle] = useState(saved?.title ?? '');
  const [due, setDue] = useState(saved?.due ?? addDays(today(), 1));
  const [picking, setPicking] = useState(false);
  const person = personId ? getPerson(personId) : null;

  if (params.id && !saved) return <Gone />;
  if (picking || (!person && !saved)) {
    return <PeoplePicker title="Who is it about?" onBack={() => (picking ? setPicking(false) : router.back())} onPick={(id) => { setPersonId(id); setPicking(false); }} />;
  }
  if (!person) return <Gone />;

  const save = () => {
    if (saved) updateReminder(saved.id, title, due);
    else addReminder(person.id, title, due);
    void offerNotifications().catch(() => {});
    router.back();
  };
  return (
    <Screen>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <TopBar close title={saved ? 'Reminder' : 'New reminder'} right={saved ? <IconButton name="trash" label="Delete reminder" color={theme.danger} onPress={() => { deleteReminder(saved.id); router.back(); }} /> : undefined} />
        <Scroll contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
          <Card>
            <Press row tint={theme.wash} disabled={!!saved} onPress={() => setPicking(true)} accessibilityLabel={`About ${person.name}`} style={styles.person}>
              <Cushion name={person.name} design={person.cushion} size={46} />
              <Text v="strong" style={{ flex: 1 }}>{person.name}</Text>
              {saved ? null : <Icon name="next" color={theme.soft} size={18} />}
            </Press>
          </Card>
          <Input label="What should you remember?" value={title} onChangeText={setTitle} placeholder="Ask how the exam went" autoFocus={!saved} maxLength={140} multiline />
          <View style={{ gap: 10 }}>
            <Text v="small">When</Text>
            <DayPicker day={due} onDay={setDue} />
          </View>
        </Scroll>
        <Footer>
          {saved ? <Button title="Done, I did this" kind="quiet" icon="check" onPress={() => { setReminderDone(saved.id, true); router.back(); }} /> : null}
          <Button title="Save" disabled={!title.trim()} onPress={save} />
        </Footer>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: EDGE, paddingVertical: 8, gap: 22 },
  person: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 11, minHeight: 64 },
});
