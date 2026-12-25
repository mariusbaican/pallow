/** Saved answers for building and testing without calling a model (PALLOW_AI=sample). All made up. */
import { readResponse, type SortRequest, type SortResponse } from '@/utils/contract';
import { addDays, fromDay } from '@/utils/dates';

const next = (today: string, weekday: number) => {
  const gap = (weekday - fromDay(today).getDay() + 7) % 7 || 7;
  return addDays(today, gap);
};

/** A date makes it a reminder; `null` is one without a day. */
type Line = [name: string, field: string, value: string, date?: string | null];

const SAMPLES: { when: RegExp; lines: (today: string) => Line[] }[] = [
  {
    when: /architecture studio/i,
    lines: (t) => [
      ['Ana', 'job', 'Started at an architecture studio'],
      ['Ana', 'other', 'Ask how the exam went', next(t, 2)],
      ['Mihai', 'pet', 'Pixel, a beagle'],
      ['Mihai', 'food', 'Can’t stand coriander'],
    ],
  },
  {
    when: /book back/i,
    lines: () => [
      ['Mihai', 'other', 'Give him his book back', null],
      ['Radu', 'home', 'Moved to Cluj'],
      ['Radu', 'other', 'Ask how the interview went', null],
    ],
  },
  { when: /19th|the 19/i, lines: () => [['Ioana', 'birthday', '19 May'], ['Ioana', 'partner', 'Radu, a nurse']] },
  { when: /lisbon/i, lines: () => [['Ana', 'home', 'Moving to Lisbon in March'], ['Mihai', 'hobby', 'Took up climbing']] },
  { when: /editură|editura/i, lines: (t) => [['Ioana', 'job', 'S-a angajat la o editură'], ['Ioana', 'other', 'Întreabă cum a fost interviul pentru viză', next(t, 3)], ['Ioana', 'pet', 'Mango, o pisică']] },
];

export const sampleAnswer = async (req: SortRequest): Promise<SortResponse> => {
  await new Promise((r) => setTimeout(r, 1200));
  const sample = SAMPLES.find((s) => s.when.test(req.note));
  const changes = (sample?.lines(req.today) ?? []).map(([name, field, value, date]) => ({
    person_id: req.people.find((p) => p.name.split(' ')[0] === name)?.id ?? null,
    name, kind: date === undefined ? 'fact' : 'reminder', field, value, date: date ?? null,
  }));
  return readResponse({ changes }, req.people)!;
};
