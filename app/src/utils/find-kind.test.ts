import { FIELD, FIELDS, QUICK, SECTIONS } from './fields';
import { findKinds } from './find-kind';

const names = (q: string, own: string[] = []) => findKinds(q, own).kinds.map((k) => k.label ?? k.field);

test('finds a detail by its name, the start of it, or another word for it', () => {
  expect(names('pet')[0]).toBe('pet');
  expect(names('dog')).toEqual(['pet']);
  expect(names('husb')).toEqual(['partner']);
  expect(names('shoe size')[0]).toBe('shoes');
  expect(names('COLOR')).toEqual(['colour']);
  expect(names('cant stand')[0]).toBe('dislike');
});

test('offers to make a new one only when nothing has that name', () => {
  expect(findKinds('tattoos', []).create).toBe('Tattoos');
  expect(findKinds('  star   sign ', []).create).toBe('Star sign');
  expect(findKinds('job', []).create).toBeNull();
  expect(findKinds('Tattoos', ['tattoos']).create).toBeNull();
  expect(findKinds('   ', [])).toEqual({ kinds: [], create: null });
  expect(findKinds('!!!', [])).toEqual({ kinds: [], create: null });
});

test('finds the ones made before', () => {
  expect(names('tat', ['Tattoos', 'Star sign'])).toEqual(['Tattoos']);
});

test('every detail sits in exactly one section', () => {
  const placed = SECTIONS.flatMap((s) => s.fields as readonly string[]);
  expect([...placed].sort()).toEqual([...FIELDS].sort());
  expect(QUICK.every((f) => FIELD[f])).toBe(true);
});
