import { FlashList } from '@shopify/flash-list';
import { useLocalSearchParams } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { View } from 'react-native';

import { Input } from '@/components/input';
import { Screen, TopBar } from '@/components/screen';
import { renderScroll } from '@/components/scroll';
import { Text } from '@/components/text';
import { getPerson, notesFor } from '@/db/queries';
import { useLive } from '@/hooks/use-live';
import { NoteRow } from '@/screens/person';
import { EDGE, useTheme } from '@/theme';
import { monthName } from '@/utils/dates';
import { firstName } from '@/utils/names';

const monthOf = (at: number) => {
  const d = new Date(at);
  return `${monthName(d.getMonth() + 1)} ${d.getFullYear()}`;
};

export default function NotesRoute() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const search = useDeferredValue(query.trim());
  const person = useLive(() => getPerson(id), [id]);
  const notes = useLive(() => notesFor(id, { query: search }), [id, search]);
  return (
    <Screen>
      <TopBar title={person ? `Notes about ${firstName(person)}` : 'Notes'} />
      <View style={{ paddingHorizontal: EDGE, paddingVertical: 8 }}>
        <Input value={query} onChangeText={setQuery} placeholder="Search these notes" returnKeyType="search" autoCorrect={false} />
      </View>
      <FlashList
        data={notes}
        renderScrollComponent={renderScroll}
        keyExtractor={(n) => String(n.id)}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingBottom: 48 }}
        renderItem={({ item, index }) => {
          const month = monthOf(item.created_at);
          const starts = index === 0 || monthOf(notes[index - 1].created_at) !== month;
          return (
            <View>
              {starts ? <Text v="heading" style={{ paddingHorizontal: EDGE, paddingTop: 18, paddingBottom: 4 }}>{month}</Text> : null}
              <View style={{ paddingHorizontal: EDGE - 18, backgroundColor: theme.bg }}><NoteRow note={item} first={starts} /></View>
            </View>
          );
        }}
        ListEmptyComponent={<Text center color="soft" style={{ padding: 40 }}>{search ? 'No note says that.' : 'No notes yet.'}</Text>}
      />
    </Screen>
  );
}
