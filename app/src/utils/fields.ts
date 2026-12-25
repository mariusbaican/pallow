import type { IconName } from '@/components/icon';

type Info = {
  label: string;
  icon: IconName;
  /** Only one can be true at a time, so a new one replaces the old. */
  single: boolean;
  hint: string;
  /** Extra words that should find it in search. */
  also: string;
  /** What the sorting service is told, where the name alone could be misread. */
  means?: string;
};

const CATALOGUE = {
  // Day to day
  birthday: { label: 'Birthday', icon: 'cake', single: true, hint: '19 May', also: 'birthday born age' },
  job: { label: 'Job', icon: 'job', single: true, hint: 'Architect at a small studio', also: 'job work works career company office' },
  school: { label: 'Studies', icon: 'school', single: true, hint: 'Law, second year', also: 'school university college degree course studies student' },
  home: { label: 'Lives in', icon: 'home', single: true, hint: 'Lisbon, near the river', also: 'home lives moved city house flat', means: 'where they live now' },
  origin: { label: 'Grew up in', icon: 'pin', single: true, hint: 'A village near Sibiu', also: 'hometown from country born nationality', means: 'where they grew up' },
  address: { label: 'Address', icon: 'pin', single: true, hint: '12 Rose Street, third floor', also: 'address street postcode' },
  language: { label: 'Languages', icon: 'globe', single: false, hint: 'Learning Portuguese', also: 'language speaks' },
  reach: { label: 'Best time to reach', icon: 'clock', single: true, hint: 'Evenings, after eight', also: 'call time available schedule hours', means: 'when it is best to call or write' },
  email: { label: 'Email', icon: 'mail', single: true, hint: 'ana@example.com', also: 'email mail contact' },
  social: { label: 'Social media', icon: 'at', single: false, hint: '@ana.draws', also: 'instagram facebook tiktok linkedin handle username website' },
  car: { label: 'Car', icon: 'car', single: true, hint: 'Old blue Skoda', also: 'car drives vehicle bike' },
  // Their people
  partner: { label: 'Partner', icon: 'heart', single: true, hint: 'Radu, a nurse', also: 'partner husband wife boyfriend girlfriend married dating' },
  wedding: { label: 'Anniversary', icon: 'ring', single: true, hint: '12 June', also: 'anniversary wedding married' },
  kids: { label: 'Children', icon: 'balloon', single: false, hint: 'Mara, 4', also: 'children kids son daughter baby pregnant expecting', means: 'children, or a baby on the way' },
  parents: { label: 'Parents', icon: 'family', single: false, hint: 'Mum just retired', also: 'parents mother father mum mom dad' },
  siblings: { label: 'Brothers and sisters', icon: 'people', single: false, hint: 'Ioana, two years younger', also: 'brother sister siblings twin' },
  family: { label: 'Family', icon: 'family', single: false, hint: 'Aunt Viorica, two nephews', also: 'family grandmother grandfather aunt uncle cousin nephew niece relatives', means: 'other relatives' },
  friend: { label: 'Friends', icon: 'smile', single: false, hint: 'Close with Tom since school', also: 'friend friends flatmate roommate neighbour colleague' },
  pet: { label: 'Pets', icon: 'paw', single: false, hint: 'Pixel, a beagle', also: 'pet pets dog cat animal' },
  // Likes and dislikes
  hobby: { label: 'Hobbies', icon: 'palette', single: false, hint: 'Film photography', also: 'hobby hobbies likes interests', means: 'interests that fit nothing below' },
  sport: { label: 'Sport', icon: 'ball', single: false, hint: 'Climbing on Thursdays', also: 'sport team football running gym climbing exercise', means: 'sport they do or follow' },
  music: { label: 'Music', icon: 'music', single: false, hint: 'Anything by Björk', also: 'music band singer concert plays instrument song' },
  show: { label: 'Films and series', icon: 'film', single: false, hint: 'Rewatches The Office', also: 'film films movie movies series show tv cinema', means: 'films and series' },
  book: { label: 'Books', icon: 'book', single: false, hint: 'Reads crime novels', also: 'book books reading author novel' },
  game: { label: 'Games', icon: 'dice', single: false, hint: 'Always up for Catan', also: 'game games board video console', means: 'board and video games' },
  travel: { label: 'Travel', icon: 'plane', single: false, hint: 'Dreams of Japan', also: 'travel trip holiday vacation places', means: 'trips and places' },
  food: { label: 'Food', icon: 'food', single: false, hint: 'Vegetarian, loves miso', also: 'food eats restaurant vegetarian vegan cooking drink', means: 'food they like, or a diet' },
  drink: { label: 'Usual order', icon: 'cup', single: true, hint: 'Flat white, oat milk', also: 'coffee tea drink order beer wine', means: 'their usual drink or coffee order' },
  dislike: { label: 'Can’t stand', icon: 'no', single: false, hint: 'Coriander, surprise parties', also: 'dislikes hates avoid', means: 'anything they dislike, food included' },
  colour: { label: 'Favourite colour', icon: 'drop', single: true, hint: 'Dark green', also: 'color colour favorite favourite' },
  flower: { label: 'Flowers', icon: 'flower', single: false, hint: 'Peonies, never lilies', also: 'flower flowers plant plants' },
  // Gifts
  gift: { label: 'Gift ideas', icon: 'gift', single: false, hint: 'That ramen cookbook', also: 'gift gifts present ideas wants wish', means: 'something they would like to get' },
  clothes: { label: 'Clothes size', icon: 'shirt', single: true, hint: 'M, or 38', also: 'size clothes shirt dress trousers' },
  shoes: { label: 'Shoe size', icon: 'shoe', single: true, hint: '39', also: 'size shoe shoes feet' },
  ring: { label: 'Ring size', icon: 'ring', single: true, hint: '52', also: 'size ring jewellery jewelry' },
  // Good to know
  met: { label: 'How you met', icon: 'met', single: true, hint: 'In line for a concert, 2019', also: 'met how first introduced', means: 'how or where you met' },
  allergy: { label: 'Allergies', icon: 'alert', single: false, hint: 'Walnuts', also: 'allergy allergic allergies intolerant' },
  health: { label: 'Health', icon: 'health', single: false, hint: 'Bad knee since the marathon', also: 'health illness surgery injury medicine', means: 'only if stated' },
  rough: { label: 'Going through', icon: 'rain', single: false, hint: 'A hard year at work', also: 'worry worries problem hard difficult sad stress', means: 'something hard they are going through' },
  dream: { label: 'Dreams and goals', icon: 'star', single: false, hint: 'Wants to open a bakery', also: 'dream dreams goal goals wants hope' },
  plan: { label: 'Plans', icon: 'flag', single: false, hint: 'Moving in together in spring', also: 'plan plans project soon' },
  lent: { label: 'Lent and borrowed', icon: 'swap', single: false, hint: 'Has my tent', also: 'lent borrowed owes return money', means: 'things lent or borrowed between you' },
  joke: { label: 'Inside jokes', icon: 'smile', single: false, hint: '“Mind the goose”', also: 'joke jokes funny memory' },
  other: { label: 'Good to know', icon: 'bulb', single: false, hint: 'Prefers voice messages', also: 'note else', means: 'anything else' },
} as const satisfies Record<string, Info>;

export type Field = keyof typeof CATALOGUE;
export const FIELD: Record<Field, Info> = CATALOGUE;
export const FIELDS = Object.keys(CATALOGUE) as Field[];

/** A friend page is a handful of coloured pieces of cloth, each with the details that belong together. */
export const SECTIONS = [
  { key: 'days', title: 'Day to day', fields: ['birthday', 'job', 'school', 'home', 'origin', 'address', 'language', 'reach', 'email', 'social', 'car'] },
  { key: 'people', title: 'Their people', fields: ['partner', 'wedding', 'kids', 'parents', 'siblings', 'family', 'friend', 'pet'] },
  { key: 'likes', title: 'Likes and dislikes', fields: ['hobby', 'sport', 'music', 'show', 'book', 'game', 'travel', 'food', 'drink', 'dislike', 'colour', 'flower'] },
  { key: 'gifts', title: 'For gifts', fields: ['gift', 'clothes', 'shoes', 'ring'] },
  { key: 'know', title: 'Good to know', fields: ['met', 'allergy', 'health', 'rough', 'dream', 'plan', 'lent', 'joke', 'other'] },
] as const satisfies { key: string; title: string; fields: Field[] }[];
export type SectionKey = (typeof SECTIONS)[number]['key'];

export const SECTION_OF = Object.fromEntries(SECTIONS.flatMap((s) => s.fields.map((f) => [f, s.key]))) as Record<Field, SectionKey>;

/** Offered first when adding a detail: what people note most. */
export const QUICK: Field[] = ['job', 'birthday', 'pet', 'hobby', 'partner', 'gift', 'food', 'home', 'kids', 'music', 'allergy', 'met'];

/** Never shown in lists that others might see over your shoulder. */
export const PRIVATE: Field[] = ['health', 'rough'];

export const isField = (v: unknown): v is Field => typeof v === 'string' && Object.hasOwn(CATALOGUE, v);
