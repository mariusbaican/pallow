import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

import { Button, IconButton } from '@/components/button';
import { Chip } from '@/components/chip';
import { Cushion } from '@/components/cushion';
import { Icon } from '@/components/icon';
import { Input } from '@/components/input';
import { PeoplePicker } from '@/components/people-picker';
import { Press } from '@/components/press';
import { Card, Footer, Gone, Screen, TopBar } from '@/components/screen';
import { Text } from '@/components/text';
import { addReminder, deleteReminder, getPerson, getReminder, setReminderDone, updateReminder } from '@/db/queries';
import { offerNotifications } from '@/services/notify';
import { EDGE, useTheme } from '@/theme';
import { addDays, formatDay, fromDay, inDays, toDay, today, weekday } from '@/utils/dates';

export default function ReminderScreen() {
  const params = useLocalSearchParams<{ id?: string; person?: string }>();
  const router = useRouter();
  const theme = useTheme();
  const [saved] = useState(() => (params.id ? getReminder(Number(params.id)) : null));
  const [personId, setPersonId] = useState<number | null>(saved?.person_id ?? (params.person ? Number(params.person) : null));
  const [title, setTitle] = useState(saved?.title ?? '');
  const [due, setDue] = useState(saved?.due ?? addDays(today(), 1));
  const [picking, setPicking] = useState(false);
  const [calendar, setCalendar] = useState(false);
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
  const now = today();
  const quick = [['Tomorrow', addDays(now, 1)], ['In a week', addDays(now, 7)], ['In a month', addDays(now, 30)]] as const;
  return (
    <Screen>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <TopBar close title={saved ? 'Reminder' : 'New reminder'} right={saved ? <IconButton name="trash" label="Delete reminder" color={theme.danger} onPress={() => { deleteReminder(saved.id); router.back(); }} /> : undefined} />
        <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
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
            <View style={styles.chips}>
              {quick.map(([name, day]) => <Chip key={name} title={name} on={due === day} onPress={() => setDue(day)} />)}
              <Chip title="Pick a day" icon="calendar" on={!quick.some(([, d]) => d === due)} onPress={() => setCalendar(true)} />
            </View>
            <Text v="strong">{weekday(due)}, {formatDay(due)}<Text color="soft">  {inDays(due)}</Text></Text>
          </View>
        </ScrollView>
        {calendar ? (
          <DateTimePicker
            value={fromDay(due)}
            mode="date"
            presentation="dialog"
            minimumDate={new Date()}
            accentColor={theme.dark ? theme.butter : theme.indigo}
            onValueChange={(_, date) => { setCalendar(false); if (date) setDue(toDay(date)); }}
            onDismiss={() => setCalendar(false)}
          />
        ) : null}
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
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
