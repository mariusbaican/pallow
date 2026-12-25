import { firstName, listNames } from './names';

/** One short, warm line after keeping a note. Picked by the note's id, so it never flickers. */
export const thanksLine = (people: { name: string }[], seed: number, isNew = false): string => {
  const names = people.map(firstName);
  if (!names.length) return 'Kept safe on your phone.';
  const who = names.length > 3 ? `${names.slice(0, 2).join(', ')} and ${names.length - 2} others` : listNames(names);
  const one = names.length === 1;
  const lines = isNew && one
    ? [`Nice to meet you, ${who}.`, `${who} has a place on the sofa.`]
    : [
        `${who} ${one ? 'is' : 'are'} lucky to have you.`,
        `You’ll remember this about ${who}.`,
        `${who} ${one ? 'has' : 'have'} a good friend in you.`,
        `That’s the kind of thing ${who} will love you for.`,
      ];
  return lines[seed % lines.length];
};
