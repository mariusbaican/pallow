/** General words and the particular ones they cover: looking for "dog" should find the beagle, but looking for "beagle" shouldn't find every dog. */
const FAMILIES: [general: string, particular: string][] = [
  ['dog dogs doggy puppy puppies pup hound', 'beagle labrador labradoodle retriever poodle cockapoo cavapoo goldendoodle dachshund corgi husky malamute samoyed akita shiba collie sheepdog shepherd spaniel terrier westie schnauzer bulldog pug chihuahua pomeranian maltese bichon shih-tzu rottweiler doberman dalmatian greyhound whippet vizsla pointer setter mastiff mongrel mutt newfoundland bernese havanese pekingese weimaraner'],
  ['cat cats kitty kitten kittens', 'tabby siamese ragdoll sphynx maine-coon tomcat british-shorthair bengal'],
  ['bird birds', 'parrot budgie canary cockatiel parakeet macaw cockatoo'],
  ['pet pets animal animals', 'dog dogs puppy cat cats kitten bird parrot budgie canary cockatiel rabbit bunny hamster gerbil guinea-pig ferret horse pony tortoise turtle lizard gecko goldfish'],
  ['kid kids child children', 'baby babies toddler newborn son sons daughter daughters twins'],
  ['baby babies', 'newborn pregnant expecting'],
  ['instrument instruments', 'guitar piano violin cello bass drums flute saxophone trumpet clarinet ukulele accordion harp viola'],
  ['nut nuts', 'walnut walnuts peanut peanuts almond almonds hazelnut hazelnuts cashew cashews pistachio pistachios pecan pecans'],
  ['doctor doctors', 'surgeon gp paediatrician pediatrician cardiologist dermatologist psychiatrist'],
  ['car cars', 'skoda dacia volkswagen toyota renault peugeot audi bmw mercedes volvo tesla fiat hyundai kia'],
];

const COVERS = new Map<string, Set<string>>();
for (const [general, particular] of FAMILIES) {
  const names = general.split(' ');
  for (const g of names) COVERS.set(g, new Set([...(COVERS.get(g) ?? []), ...names, ...particular.split(' ').map((w) => w.replace('-', ' '))]));
}
// "pet" covers "dog", and so everything "dog" covers too.
for (const all of COVERS.values()) for (const w of all) COVERS.get(w)?.forEach((x) => all.add(x));

/** Other words that also answer this one. `word` is lower case, without accents. */
export const related = (word: string): string[] => [...(COVERS.get(word) ?? [])].filter((w) => w !== word);
