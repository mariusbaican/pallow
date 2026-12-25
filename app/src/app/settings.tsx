import Constants from 'expo-constants';
import * as LocalAuthentication from 'expo-local-authentication';
import { getLocales } from 'expo-localization';
import { useLocalSearchParams } from 'expo-router';
import { Linking, StyleSheet, View } from 'react-native';

import { useRouter } from '@/hooks/use-router';
import { Card, Line, Screen, TopBar } from '@/components/screen';
import { Scroll } from '@/components/scroll';
import { SettingRow } from '@/components/setting-row';
import { Text } from '@/components/text';
import { countPeople, deleteEverything, setSetting, waitingNotes } from '@/db/queries';
import { useLive, useSetting } from '@/hooks/use-live';
import { NoteRow } from '@/screens/person';
import { pickBackup, restoreBackup, shareBackup } from '@/services/backup';
import { allowCalendar } from '@/services/calendar';
import { allowNotifications, offerNotifications } from '@/services/notify';
import { hasServer } from '@/services/sorter';
import { EDGE } from '@/theme';
import { Alert } from '@/utils/alert';

const Section = ({ title, children }: { title: string; children: React.ReactNode[] }) => (
  <View style={{ gap: 8 }}>
    <Text v="small" style={{ paddingLeft: 4 }}>{title}</Text>
    <Card>
      {children.filter(Boolean).map((c, i) => (
        <View key={i}>
          {i ? <Line inset={55} /> : null}
          {c}
        </View>
      ))}
    </Card>
  </View>
);

const SPEECH: [string | null, string][] = [[null, 'Same as phone'], ['en-US', 'English'], ['ro-RO', 'Română'], ['de-DE', 'Deutsch'], ['fr-FR', 'Français'], ['es-ES', 'Español'], ['it-IT', 'Italiano'], ['pt-PT', 'Português'], ['nl-NL', 'Nederlands'], ['pl-PL', 'Polski']];

const openPhoneSettings = (what: string) =>
  Alert.alert(`${what} is off`, 'You can allow it in your phone’s settings.', [
    { text: 'Not now', style: 'cancel' },
    { text: 'Open settings', onPress: () => void Linking.openSettings() },
  ]);

export default function Settings() {
  const router = useRouter();
  const { show } = useLocalSearchParams<{ show?: string }>();
  const ai = useSetting('ai') === 'yes';
  const lock = useSetting('lock') === 'yes';
  const notify = useSetting('notify') === 'yes';
  const every = useSetting('notify-all') === 'yes';
  const hour = Number(useSetting('notify-hour') ?? 10);
  const calendar = useSetting('calendar') === 'yes';
  const speech = useSetting('speech');
  const waiting = useLive(waitingNotes);
  const people = useLive(countPeople);

  if (show === 'waiting') {
    return (
      <Screen>
        <TopBar title="Notes to sort" />
        <Scroll contentContainerStyle={styles.page}>
          {waiting.length ? (
            <>
              <Text color="soft">These are safe. Open one to sort it into details.</Text>
              <Card>{waiting.map((n, i) => <NoteRow key={n.id} note={n} first={i === 0} />)}</Card>
            </>
          ) : <Text center color="soft" style={{ paddingTop: 60 }}>All sorted.</Text>}
        </Scroll>
      </Screen>
    );
  }
  if (show === 'speech') {
    return (
      <Screen>
        <TopBar title="Spoken language" />
        <Scroll contentContainerStyle={styles.page}>
          <Card>
            {SPEECH.map(([tag, name], i) => (
              <View key={name}>
                {i ? <Line /> : null}
                <SettingRow title={name} detail={tag ? undefined : (getLocales()[0]?.languageTag ?? undefined)} value={speech === tag ? 'Chosen' : undefined} onPress={() => { setSetting('speech', tag); router.back(); }} />
              </View>
            ))}
          </Card>
        </Scroll>
      </Screen>
    );
  }

  const toggleLock = async (on: boolean) => {
    const none = (await LocalAuthentication.getEnrolledLevelAsync()) === LocalAuthentication.SecurityLevel.NONE;
    if (none && !on) return setSetting('lock', 'no');
    if (none) {
      return Alert.alert('Your phone has no lock yet', 'Set a PIN, pattern or fingerprint in your phone’s settings first. Pallow uses the same one.');
    }
    const ok = await LocalAuthentication.authenticateAsync({ promptMessage: on ? 'Lock Pallow' : 'Turn off the lock' });
    if (ok.success) setSetting('lock', on ? 'yes' : 'no');
  };
  const toggleNotify = async (on: boolean) => {
    if (!on) return setSetting('notify', 'no');
    if (!(await allowNotifications())) openPhoneSettings('Notifications');
  };
  const toggleCalendar = async (on: boolean) => {
    if (!on) return setSetting('calendar', 'no');
    const ok = await allowCalendar();
    setSetting('calendar', ok ? 'yes' : 'no');
    if (!ok) openPhoneSettings('Calendar access');
  };
  const restore = async () => {
    const backup = await pickBackup().catch(() => 'unreadable' as const);
    if (backup === 'cancelled') return;
    if (backup === 'unreadable') return Alert.alert('That file isn’t a Pallow copy', 'Choose the .json file you saved from Pallow.');
    const go = () => {
      try {
        restoreBackup(backup);
        Alert.alert('Everyone’s back', `${backup.people.length} friends and ${backup.notes.length} notes restored.`, [{ text: 'OK', onPress: () => void offerNotifications().catch(() => {}) }]);
      } catch {
        Alert.alert('That copy is damaged', 'Nothing on this phone was changed.');
      }
    };
    if (!people) return go();
    Alert.alert('Replace what’s here?', `This phone has ${people} friends. They’ll be replaced by the ${backup.people.length} in the copy.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Replace', style: 'destructive', onPress: go },
    ]);
  };
  const wipe = () =>
    Alert.alert('Delete everything?', `All ${people} friends, their details and your notes will be gone from this phone. This can’t be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Save a copy first', onPress: () => void shareBackup() },
      { text: 'Delete everything', style: 'destructive', onPress: () => deleteEverything() },
    ]);

  return (
    <Screen>
      <TopBar title="Settings" />
      <Scroll contentContainerStyle={styles.page}>
        <Section title="Notes">
          {[
            waiting.length ? <SettingRow key="w" icon="note" title="Notes to sort" value={String(waiting.length)} onPress={() => router.push('/settings?show=waiting')} /> : null,
            hasServer ? <SettingRow key="a" icon="check" title="Sort my notes for me" detail="Sends the note’s words to an AI service" on={ai} onToggle={(on) => setSetting('ai', on ? 'yes' : 'no')} /> : null,
            <SettingRow key="s" icon="mic" title="Spoken language" value={SPEECH.find(([t]) => t === speech)?.[1]} onPress={() => router.push('/settings?show=speech')} />,
          ]}
        </Section>
        <Section title="Reminders">
          {[
            <SettingRow key="n" icon="bell" title="Notifications" detail="Birthdays and things you asked to remember" on={notify} onToggle={(on) => void toggleNotify(on)} />,
            notify ? <SettingRow key="e" icon="heart" title="Gather busy weeks" detail="About two notifications a week, plus birthdays" on={!every} onToggle={(on) => setSetting('notify-all', on ? 'no' : 'yes')} /> : null,
            notify ? <SettingRow key="h" icon="calendar" title="Time of day" value={`${String(hour).padStart(2, '0')}:00`} onPress={() => setSetting('notify-hour', String([8, 10, 12, 18, 20].find((h) => h > hour) ?? 8))} /> : null,
            <SettingRow key="c" icon="calendar" title="Look in my calendar" detail="Spots plans with friends, on this phone only" on={calendar} onToggle={(on) => void toggleCalendar(on)} />,
          ]}
        </Section>
        <Section title="Your people">
          {[
            <SettingRow key="g" icon="people" title="Groups" onPress={() => router.push('/groups')} />,
            <SettingRow key="x" icon="share" title="Save a copy" detail="A file with everything, yours to keep" onPress={() => void shareBackup().catch(() => Alert.alert('Couldn’t save the copy', 'Check that your phone has free space and try again.'))} />,
            <SettingRow key="r" icon="folder" title="Restore a copy" onPress={() => void restore()} />,
          ]}
        </Section>
        <Section title="Privacy">
          {[
            <SettingRow key="l" icon="lock" title="Lock Pallow" detail="With your phone’s PIN, fingerprint or face" on={lock} onToggle={(on) => void toggleLock(on)} />,
            <SettingRow key="p" icon="note" title="What happens to your notes" onPress={() => router.push('/privacy')} />,
            <SettingRow key="d" icon="trash" title="Delete everything" danger onPress={wipe} />,
          ]}
        </Section>
        <Text v="small" center>Pallow {Constants.expoConfig?.version}</Text>
      </Scroll>
    </Screen>
  );
}

const styles = StyleSheet.create({ page: { paddingHorizontal: EDGE, paddingTop: 6, paddingBottom: 48, gap: 24 } });
