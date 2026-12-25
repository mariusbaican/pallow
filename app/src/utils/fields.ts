export const FIELDS = ['birthday', 'job', 'home', 'partner', 'family', 'pet', 'hobby', 'food', 'gift', 'met', 'health', 'other'] as const;
export type Field = (typeof FIELDS)[number];

type Info = {
  label: string;
  /** Only one can be true at a time, so a new one replaces the old. */
  single: boolean;
  hint: string;
  /** Extra words that should find it in search. */
  also: string;
};

export const FIELD: Record<Field, Info> = {
  birthday: { label: 'Birthday', single: true, hint: '19 May', also: 'birthday born' },
  job: { label: 'Job', single: true, hint: 'Architect at a small studio', also: 'job work works career' },
  home: { label: 'Lives in', single: true, hint: 'Lisbon, near the river', also: 'home lives moved city' },
  partner: { label: 'Partner', single: true, hint: 'Radu, a nurse', also: 'partner husband wife boyfriend girlfriend married' },
  family: { label: 'Family', single: false, hint: 'Sister Ioana, two nephews', also: 'family kids children parents brother sister' },
  pet: { label: 'Pets', single: false, hint: 'Pixel, a beagle', also: 'pet pets dog cat animal' },
  hobby: { label: 'Hobbies', single: false, hint: 'Climbing on Thursdays', also: 'hobby hobbies likes sport music' },
  food: { label: 'Food and drink', single: false, hint: 'Can’t stand coriander', also: 'food drink eats allergy allergic restaurant' },
  gift: { label: 'Gift ideas', single: false, hint: 'That ramen cookbook', also: 'gift gifts present ideas' },
  met: { label: 'How you met', single: true, hint: 'In line for a concert, 2019', also: 'met how first' },
  health: { label: 'Health', single: false, hint: 'Allergic to penicillin', also: 'health allergy allergic illness' },
  other: { label: 'Good to know', single: false, hint: 'Prefers voice messages', also: 'note' },
};

/** The order a friend page shows them in. */
export const FIELD_ORDER: Field[] = ['job', 'home', 'partner', 'family', 'pet', 'hobby', 'food', 'gift', 'met', 'health', 'other'];

export const isField = (v: unknown): v is Field => FIELDS.includes(v as Field);
