import { View } from 'react-native';

import { Button } from '@/components/button';
import { Icon } from '@/components/icon';
import { Card, Footer, Line, TopBar } from '@/components/screen';
import { Scroll } from '@/components/scroll';
import { Text } from '@/components/text';
import { EDGE, useTheme } from '@/theme';
import { AI_COMPANY } from '@/utils/about';

/** Asked once, before the first note ever leaves the phone. */
export const AskFirst = ({ onBack, onAnswer }: { onBack: () => void; onAnswer: (yes: boolean) => void }) => {
  const theme = useTheme();
  const lines = [
    ['note', 'What’s sent', 'The words of your note, and the names of friends it may be about.'],
    ['people', 'Who reads it', `Our server passes it to ${AI_COMPANY}, an AI service, which sends back a list for you to check.`],
    ['lock', 'What stays here', 'Your friends, past notes and everything saved about them stay on this phone.'],
  ] as const;
  return (
    <>
      <TopBar onBack={onBack} />
      <Scroll contentContainerStyle={{ paddingHorizontal: EDGE, paddingBottom: 24, gap: 18 }}>
        <Text v="title">Can Pallow sort your notes for you?</Text>
        <Card>
          {lines.map(([icon, title, body], i) => (
            <View key={title}>
              {i ? <Line inset={56} /> : null}
              <View style={{ flexDirection: 'row', gap: 16, padding: 18 }}>
                <Icon name={icon} color={theme.ink} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text v="strong">{title}</Text>
                  <Text color="soft">{body}</Text>
                </View>
              </View>
            </View>
          ))}
        </Card>
        <Text color="soft">If you’d rather not, notes are kept under the friends you choose, and you add details yourself. You can change this in Settings.</Text>
      </Scroll>
      <Footer>
        <Button title="Yes, sort my notes" onPress={() => onAnswer(true)} />
        <Button title="No, keep notes on my phone" kind="quiet" onPress={() => onAnswer(false)} />
      </Footer>
    </>
  );
};
