import { useState } from 'react';

import { Button } from '@/components/button';
import { PeoplePicker } from '@/components/people-picker';
import { recentFirst } from '@/db/queries';

const SAY = {
  offline: ['Who is this about?', 'You’re offline, so the note is kept as it is. You can sort it later.'],
  busy: ['Who is this about?', 'Sorting isn’t working right now, so the note is kept as it is. You can sort it later.'],
  off: ['Who is this about?', undefined],
  none: ['Who is this about?', 'Pick a friend, so you can find this note on their page.'],
} as const;

type Props = {
  why: 'offline' | 'busy' | 'off' | 'none';
  mentioned: number[];
  likely: number[];
  onBack: () => void;
  onRetry?: () => void;
  onKeep: (people: number[], waiting: boolean, newNames: string[]) => void;
};

/** When a note can't be sorted, it's still never lost. */
export const ChoosePeople = ({ why, mentioned, likely, onBack, onRetry, onKeep }: Props) => {
  const [picked, setPicked] = useState(mentioned);
  const [names, setNames] = useState<string[]>([]);
  const [title, note] = SAY[why];
  return (
    <PeoplePicker
      title={title}
      note={note}
      onBack={onBack}
      picked={picked}
      likely={[...new Set([...mentioned, ...recentFirst(likely)])]}
      onToggle={(id) => setPicked((all) => (all.includes(id) ? all.filter((x) => x !== id) : [...all, id]))}
      fresh={{ names, onAdd: (name) => setNames((all) => [...all, name]), onRemove: (name) => setNames((all) => all.filter((x) => x !== name)) }}
      extra={onRetry ? <Button kind="quiet" title="Try sorting again" onPress={onRetry} /> : undefined}
      done={{ title: 'Keep the note', onPress: () => onKeep(picked, why === 'offline' || why === 'busy' || !(picked.length + names.length), names) }}
    />
  );
};
