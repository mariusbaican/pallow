import { useLocalSearchParams } from 'expo-router';

import { NoteFlow } from '@/screens/note';

export default function NoteRoute() {
  const { about, speak, waiting } = useLocalSearchParams<{ about?: string; speak?: string; waiting?: string }>();
  return <NoteFlow about={about ? Number(about) : null} speak={speak === '1'} waitingId={waiting ? Number(waiting) : null} />;
}
