import { Linking, View } from 'react-native';

import { Button } from '@/components/button';
import { Screen, TopBar } from '@/components/screen';
import { Scroll } from '@/components/scroll';
import { Text } from '@/components/text';
import { hasServer } from '@/services/sorter';
import { EDGE } from '@/theme';
import { AI_COMPANY, CONTACT } from '@/utils/about';

const PARTS = [
  ['Your friends live on your phone', 'Names, birthdays, details, notes and reminders are saved in the app on this phone. There’s no account, and we have no copy. If your phone backs up its apps, that backup goes to your own Google or Apple account.'],
  ...(hasServer
    ? [['When a note is sorted', `If you’ve said yes to sorting, the words of that one note and the names it may refer to go to our server, which asks ${AI_COMPANY} what’s in it. Our server doesn’t save them. The list comes back for you to check, and nothing is kept until you say so.`]]
    : []),
  ['When you speak', 'Your phone’s own speech service turns your voice into text. Depending on your phone and language, that service may use the internet. Pallow never keeps the recording.'],
  ['Contacts and calendar', 'Pallow sees only the contact you pick. If you let it look in your calendar, it does that on your phone and stores nothing from it.'],
  ['Your friends’ privacy', 'You’re writing about real people. Keep what helps you be a good friend, and think twice about things they told you in confidence. You can delete anyone, with everything about them, from their page.'],
  ['No ads, no tracking', 'Pallow doesn’t measure what you do, and doesn’t sell anything about you or your friends.'],
] as const;

export default function Privacy() {
  return (
    <Screen>
      <TopBar title="What happens to your notes" />
      <Scroll contentContainerStyle={{ paddingHorizontal: EDGE, paddingTop: 8, paddingBottom: 48, gap: 24 }}>
        {PARTS.map(([title, body]) => (
          <View key={title} style={{ gap: 5 }}>
            <Text v="heading">{title}</Text>
            <Text>{body}</Text>
          </View>
        ))}
        <Button title="Ask us something" kind="quiet" onPress={() => void Linking.openURL(`mailto:${CONTACT}`).catch(() => {})} />
      </Scroll>
    </Screen>
  );
}
