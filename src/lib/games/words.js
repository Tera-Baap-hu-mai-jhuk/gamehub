export const WORDS = [
  { w: "PLANET", h: "A world orbiting a star" },
  { w: "GARDEN", h: "Where you grow flowers" },
  { w: "RIVER", h: "Water flowing to the sea" },
  { w: "WINTER", h: "The coldest season" },
  { w: "ORANGE", h: "A citrus fruit and a colour" },
  { w: "PENCIL", h: "A writer with a rubber tip" },
  { w: "CASTLE", h: "A stone home for royalty" },
  { w: "ROCKET", h: "It launches into space" },
  { w: "FOREST", h: "A lot of trees together" },
  { w: "SILVER", h: "A shiny grey metal" },
  { w: "ISLAND", h: "Land surrounded by water" },
  { w: "DRAGON", h: "A fire-breathing legend" },
  { w: "MIRROR", h: "It shows you yourself" },
  { w: "BRIDGE", h: "It carries you over water" },
  { w: "CANDLE", h: "Wax with a flame" },
  { w: "MONKEY", h: "A climbing primate" },
  { w: "GUITAR", h: "Six strings and a neck" },
  { w: "MARBLE", h: "A glass ball for games" },
  { w: "BASKET", h: "A woven holder with a handle" },
  { w: "FLOWER", h: "A plant's colourful bloom" },
  { w: "SUMMER", h: "The warmest season" },
  { w: "DESERT", h: "A very dry place" },
  { w: "FALCON", h: "A fast hunting bird" },
  { w: "PUZZLE", h: "Pieces that fit together" },
  { w: "RIBBON", h: "A thin strip for tying" },
  { w: "SHADOW", h: "It follows you in the sun" },
  { w: "SPIDER", h: "An eight-legged web maker" },
  { w: "TUNNEL", h: "A passage through a hill" },
  { w: "VALLEY", h: "Low land between hills" },
  { w: "WIZARD", h: "A magic worker with a hat" },
  { w: "ANCHOR", h: "It holds a boat in place" },
  { w: "BOTTLE", h: "A container with a neck" },
  { w: "ENGINE", h: "It turns fuel into motion" },
  { w: "HAMMER", h: "A tool for nails" },
  { w: "JUNGLE", h: "A dense tropical forest" },
  { w: "KETTLE", h: "It boils water" },
  { w: "LADDER", h: "Steps you can carry" },
  { w: "MAGNET", h: "It pulls metal toward it" },
  { w: "OCEAN", h: "The biggest kind of water" },
  { w: "PARROT", h: "A bird that repeats words" },
  { w: "RABBIT", h: "A hopping animal with long ears" },
  { w: "SAILOR", h: "A person who works on ships" },
  { w: "TIGER", h: "A striped big cat" },
  { w: "VIOLIN", h: "A small stringed instrument" },
  { w: "WALNUT", h: "A wrinkled nut in a shell" },
  { w: "ZEBRA", h: "A striped African horse" },
  { w: "BREEZE", h: "A gentle wind" },
  { w: "DOLPHIN", h: "A clever sea mammal" },
  { w: "FEATHER", h: "A bird's light covering" },
  { w: "LANTERN", h: "A portable light" },
];

export function scramble(word, rng = Math.random) {
  const letters = word.split("");
  if (letters.length < 2) return word;
  for (let attempt = 0; attempt < 30; attempt++) {
    for (let i = letters.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [letters[i], letters[j]] = [letters[j], letters[i]];
    }
    const out = letters.join("");
    if (out !== word) return out;
  }
  return letters.reverse().join("");
}

export function normalize(text) {
  return String(text).trim().toUpperCase();
}