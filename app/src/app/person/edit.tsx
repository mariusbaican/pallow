import { Contact, ContactField } from 'expo-contacts';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { PermissionsAndroid, Platform, StyleSheet, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';

import { useRouter } from '@/hooks/use-router';
import { Button, IconButton } from '@/components/button';
import { Chip } from '@/components/chip';
import { Cushion } from '@/components/cushion';
import { Input } from '@/components/input';
import { Press } from '@/components/press';
import { Footer, Gone, Screen, TopBar } from '@/components/screen';
import { Scroll } from '@/components/scroll';
import { Squish } from '@/components/squish';
import { Text } from '@/components/text';
import { addGroup, addPerson, allNames, deletePerson, getPerson, groupsFor, listGroups, setGroups, updatePerson } from '@/db/queries';
import { useLive } from '@/hooks/use-live';
import { offerNotifications } from '@/services/notify';
import { EDGE, useTheme } from '@/theme';
import { CUSHION_NAMES } from '@/utils/cushions';
import { daysInMonth, monthName, type Birthday } from '@/utils/dates';
import { firstName, plain } from '@/utils/names';
import { Alert } from '@/utils/alert';

const digits = (s: string, n: number) => s.replace(/\D/g, '').slice(0, n);

export default function EditPerson() {
  const params = useLocalSearchParams<{ id?: string }>();
  const id = params.id ? Number(params.id) : null;
  const router = useRouter();
  const theme = useTheme();
  const [start] = useState(() => (id ? getPerson(id) : null));
  const [name, setName] = useState(start?.name ?? '');
  const [nickname, setNickname] = useState(start?.nickname ?? '');
  const [phone, setPhone] = useState(start?.phone ?? '');
  const [day, setDay] = useState(start?.birthday ? String(start.birthday.day) : '');
  const [month, setMonth] = useState<number | null>(start?.birthday?.month ?? null);
  const [year, setYear] = useState(start?.birthday?.year ? String(start.birthday.year) : '');
  const [cushion, setCushion] = useState(() => start?.cushion ?? CUSHION_NAMES[allNames().length % CUSHION_NAMES.length]);
  const [mine, setMine] = useState<number[]>(() => (id ? groupsFor(id).map((g) => g.id) : []));
  const [newGroup, setNewGroup] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const groups = useLive(listGroups);

  if (id && !start) return <Gone />;
  const d = Number(day);
  const y = Number(year);
  const dateProblem =
    !day && !month && !year ? null
      : !day || !month ? 'Add both a day and a month.'
        : d < 1 || d > daysInMonth(month, year.length === 4 ? y : 2024) ? `${monthName(month)} doesn’t have a day ${d}.`
          : year && (year.length !== 4 || y < 1900 || y > new Date().getFullYear()) ? 'Check the year, or leave it empty.' : null;
  const birthday: Birthday | null = day && month && !dateProblem ? { day: d, month, year: year ? y : null } : null;
  const twin = !id && name.trim() ? allNames().find((p) => plain(p.name) === plain(name.trim())) : null;

  const pick = async () => {
    try {
      const contact = await Contact.presentPicker();
      if (!contact) return;
      // Android shows its picker freely, but only hands over the details with permission. Reading is all we ask for.
      if (Platform.OS === 'android' && (await PermissionsAndroid.request('android.permission.READ_CONTACTS')) !== 'granted') {
        return Alert.alert('Contacts are off', 'Allow contacts in your phone’s settings to pick someone, or type their name instead.');
      }
      const c = await contact.getDetails([ContactField.GIVEN_NAME, ContactField.FAMILY_NAME, ContactField.PHONES, ContactField.DATES]).catch(() => null) as any;
      const full = c ? [c.givenName, c.familyName].filter(Boolean).join(' ') : await contact.getFullName();
      if (full) setName(full);
      const number = c?.phones?.[0]?.number;
      if (number) setPhone(number);
      const b = c?.dates?.find((x: any) => /birthday/i.test(x.label ?? ''))?.date;
      if (b?.day && b?.month) {
        setDay(String(b.day));
        setMonth(b.month);
        setYear(b.year ? String(b.year) : '');
      }
    } catch {
      Alert.alert('Couldn’t read that contact', 'You can type their name instead.');
    }
  };

  const saveGroup = () => {
    if (newGroup?.trim()) {
      const g = addGroup(newGroup);
      setMine((m) => (m.includes(g) ? m : [...m, g]));
    }
    setNewGroup(null);
  };

  const save = () => {
    const input = { name, nickname, phone, cushion, birthday };
    const pid = id ?? addPerson(input);
    if (id) updatePerson(id, input);
    // A group name still being typed counts too.
    setGroups(pid, newGroup?.trim() ? [...new Set([...mine, addGroup(newGroup)])] : mine);
    if (birthday) void offerNotifications().catch(() => {});
    if (id) router.back();
    else router.replace(`/person/${pid}`);
  };

  const remove = () =>
    Alert.alert(`Delete ${start?.name}?`, 'Everything saved about them goes too, including notes that are only about them. This can’t be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => { deletePerson(id!); router.dismissTo('/'); } },
    ]);

  const designs = all ? CUSHION_NAMES : [cushion, ...CUSHION_NAMES.filter((c) => c !== cushion)].slice(0, 5);
  return (
    <Screen>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <TopBar close title={id ? `Edit ${firstName(start!)}` : 'Add a friend'} right={id ? <IconButton name="trash" label={`Delete ${start?.name}`} color={theme.danger} onPress={remove} /> : undefined} />
        <Scroll contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: 'center', paddingVertical: 4 }}><Squish feathers><Cushion name={name || '?'} design={cushion} size={112} /></Squish></View>
          <View style={{ gap: 12 }}>
            <Input label="Name" value={name} onChangeText={setName} autoFocus={!id} autoCapitalize="words" autoCorrect={false} maxLength={80} placeholder="Ana Pop" hint={twin ? `You already have a friend called ${twin.name}.` : undefined} />
            {!id ? <Button title="Pick from contacts" kind="quiet" icon="phone" onPress={() => void pick()} style={{ minHeight: 48 }} /> : null}
          </View>
          <Input label="Nickname" value={nickname} onChangeText={setNickname} autoCapitalize="words" autoCorrect={false} maxLength={40} />

          <View style={{ gap: 10 }}>
            <Text v="small">Birthday</Text>
            <View style={styles.months}>
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <Press key={m} accessibilityLabel={monthName(m)} accessibilityState={{ selected: month === m }} onPress={() => setMonth(month === m ? null : m)} style={[styles.month, { backgroundColor: month === m ? theme.primary : theme.wash }]}>
                  <Text v="small" maxFontSizeMultiplier={1.2} color={month === m ? 'onPrimary' : 'ink'}>{monthName(m).slice(0, 3)}</Text>
                </Press>
              ))}
            </View>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1 }}><Input value={day} onChangeText={(t) => setDay(digits(t, 2))} keyboardType="number-pad" placeholder="Day" accessibilityLabel="Birthday, day" /></View>
              <View style={{ flex: 1.4 }}><Input value={year} onChangeText={(t) => setYear(digits(t, 4))} keyboardType="number-pad" placeholder="Year, if you know" accessibilityLabel="Birthday, year, optional" /></View>
            </View>
            {dateProblem ? <Text v="small" color="danger">{dateProblem}</Text> : null}
          </View>

          <View style={{ gap: 10 }}>
            <Text v="small">Groups</Text>
            <View style={styles.chips}>
              {groups.map((g) => (
                <Chip key={g.id} title={g.name} on={mine.includes(g.id)} onPress={() => setMine((m) => (m.includes(g.id) ? m.filter((x) => x !== g.id) : [...m, g.id]))} />
              ))}
              {newGroup === null ? <Chip title="New group" icon="plus" onPress={() => setNewGroup('')} /> : null}
            </View>
            {newGroup !== null ? (
              <Input value={newGroup} onChangeText={setNewGroup} autoFocus placeholder="Climbing, work, family…" returnKeyType="done" onSubmitEditing={saveGroup} onBlur={saveGroup} maxLength={30} accessibilityLabel="New group name" />
            ) : null}
          </View>

          <View style={{ gap: 10 }}>
            <Text v="small">Cushion</Text>
            <View style={styles.designs}>
              {designs.map((c) => (
                <Press key={c} accessibilityLabel={`${c.replace('-', ' ')} cushion`} accessibilityState={{ selected: c === cushion }} onPress={() => setCushion(c)} style={[styles.design, { borderColor: c === cushion ? theme.primary : 'transparent' }]}>
                  <Cushion name={name || '?'} design={c} size={50} />
                </Press>
              ))}
            </View>
            {!all ? <Button title="All cushions" kind="quiet" onPress={() => setAll(true)} style={{ minHeight: 46 }} /> : null}
          </View>
          <Input label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={30} />
        </Scroll>
        <Footer><Button title={id ? 'Save' : 'Add friend'} disabled={!name.trim() || !!dateProblem} onPress={save} /></Footer>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: EDGE, paddingBottom: 28, gap: 24 },
  months: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  month: { width: '14.6%', flexGrow: 1, minHeight: 44, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  designs: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, justifyContent: 'space-between' },
  design: { padding: 5, borderRadius: 16, borderWidth: 2 },
});
