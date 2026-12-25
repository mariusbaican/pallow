/** What the checked list comes down to when it's kept: who gets what. No database here, so it's easy to test. */
import type { Birthday, Day } from './dates';
import { formatBirthday } from './dates';
import type { Field } from './fields';
import type { CheckGroup, CheckItem } from './resolve';

export type KeepItem = { kind: 'fact' | 'reminder'; field: Field; value: string; date: Day | null; birthday?: Birthday | null };
export type KeepGroup = { personId: number | null; newName: string | null; items: KeepItem[] };

/** Someone new who was only mentioned, so they don't get a page of their own. */
export const onlyMentioned = (g: CheckGroup) => g.isNew && !g.personId && !g.adding;
/** A new friend about to be added. */
export const joining = (g: CheckGroup) => g.isNew && !g.personId && g.adding;

const plainItem = ({ kind, field, value, date, birthday }: CheckItem): KeepItem => ({ kind, field, value, date, birthday });

/** On someone else's page a detail has to say who it's about: "Radu: Moved to Cluj". */
const aboutSomeone = (name: string, i: CheckItem): KeepItem => ({
  kind: i.kind,
  field: 'other',
  value: `${name}: ${i.birthday ? `Birthday ${formatBirthday(i.birthday)}` : i.value}`,
  date: i.date,
  birthday: null,
});

/** Everything ticked, under the friend it belongs to. New friends come along even with nothing else ticked. */
export const toKeep = (groups: CheckGroup[]): KeepGroup[] => {
  const kept: (KeepGroup & { key: string })[] = [];
  for (const g of groups) {
    if (onlyMentioned(g)) continue;
    const items = g.items.filter((i) => i.on).map(plainItem);
    if (items.length || joining(g)) kept.push({ key: g.key, personId: g.personId, newName: g.personId ? null : g.name, items });
  }
  for (const g of groups.filter(onlyMentioned)) {
    const to = g.goesTo;
    if (!to) continue;
    const items = g.items.filter((i) => i.on).map((i) => aboutSomeone(g.name, i));
    if ('person' in to) {
      const there = kept.find((k) => k.personId === to.person);
      if (there) there.items.push(...items);
      else kept.push({ key: g.key, personId: to.person, newName: null, items });
      continue;
    }
    const host = groups.find((x) => x.key === to.group);
    if (!host || onlyMentioned(host)) continue;
    const there = kept.find((k) => k.key === to.group || (host.personId && k.personId === host.personId));
    if (there) there.items.push(...items);
    else if (host.personId) kept.push({ key: host.key, personId: host.personId, newName: null, items });
  }
  return kept.map(({ key: _, ...k }) => k);
};
