/**
 * Card decks. Symbols are standard Unicode emoji rendered by the player's own
 * system font: no image files to download and no third-party art licence.
 * Only emoji from Emoji 11 or older are used, so they render on older phones,
 * and no emoji that needs a variation selector (those can render as plain text).
 * Within a deck, symbols are chosen to be clearly distinguishable.
 */

export interface CardSymbol {
  readonly glyph: string;
  /** Used for screen readers and tests. */
  readonly name: string;
}

export interface Deck {
  readonly id: string;
  readonly title: string;
  /** Hue (0–360) for the card backs of this deck. */
  readonly hue: number;
  readonly symbols: readonly CardSymbol[];
}

const s = (glyph: string, name: string): CardSymbol => ({ glyph, name });

export const DECKS: readonly Deck[] = [
  {
    id: "fruits",
    title: "Fruit Garden",
    hue: 12,
    symbols: [
      s("🍎", "apple"), s("🍐", "pear"), s("🍊", "orange"), s("🍋", "lemon"),
      s("🍌", "banana"), s("🍉", "watermelon"), s("🍇", "grapes"), s("🍓", "strawberry"),
      s("🍒", "cherries"), s("🍑", "peach"), s("🥭", "mango"), s("🍍", "pineapple"),
      s("🥥", "coconut"), s("🥝", "kiwi"), s("🍅", "tomato"), s("🥕", "carrot"),
    ],
  },
  {
    id: "animals",
    title: "Friendly Animals",
    hue: 32,
    symbols: [
      s("🐶", "dog"), s("🐱", "cat"), s("🐭", "mouse"), s("🐹", "hamster"),
      s("🐰", "rabbit"), s("🦊", "fox"), s("🐻", "bear"), s("🐼", "panda"),
      s("🐨", "koala"), s("🐯", "tiger"), s("🦁", "lion"), s("🐮", "cow"),
      s("🐷", "pig"), s("🐸", "frog"), s("🐵", "monkey"), s("🐧", "penguin"),
    ],
  },
  {
    id: "ocean",
    title: "Deep Blue",
    hue: 200,
    symbols: [
      s("🐳", "whale"), s("🐬", "dolphin"), s("🐟", "fish"), s("🐠", "tropical fish"),
      s("🐡", "blowfish"), s("🦈", "shark"), s("🐙", "octopus"), s("🦑", "squid"),
      s("🦀", "crab"), s("🦞", "lobster"), s("🦐", "shrimp"), s("🐚", "shell"),
      s("🐢", "turtle"), s("⚓", "anchor"), s("⛵", "sailboat"), s("🌊", "wave"),
    ],
  },
  {
    id: "nature",
    title: "Into the Wild",
    hue: 140,
    symbols: [
      s("🌻", "sunflower"), s("🌹", "rose"), s("🌷", "tulip"), s("🌵", "cactus"),
      s("🌲", "fir tree"), s("🍄", "mushroom"), s("🍁", "maple leaf"), s("🌈", "rainbow"),
      s("🌙", "moon"), s("⭐", "star"), s("🌸", "blossom"), s("🍀", "clover"),
      s("🌴", "palm tree"), s("🐝", "bee"), s("🦋", "butterfly"), s("🐞", "ladybug"),
    ],
  },
  {
    id: "food",
    title: "Snack Time",
    hue: 45,
    symbols: [
      s("🍕", "pizza"), s("🍔", "burger"), s("🍟", "fries"), s("🌭", "hot dog"),
      s("🌮", "taco"), s("🍣", "sushi"), s("🍩", "doughnut"), s("🍪", "cookie"),
      s("🎂", "birthday cake"), s("🍦", "ice cream"), s("🍫", "chocolate"), s("🍿", "popcorn"),
      s("🥐", "croissant"), s("🥨", "pretzel"), s("🧀", "cheese"), s("🥞", "pancakes"),
    ],
  },
  {
    id: "travel",
    title: "On the Road",
    hue: 260,
    symbols: [
      s("🚗", "car"), s("🚌", "bus"), s("🚲", "bicycle"), s("🚀", "rocket"),
      s("🚁", "helicopter"), s("🚂", "locomotive"), s("🚢", "ship"), s("🏰", "castle"),
      s("🗼", "tower"), s("🗽", "statue"), s("🎡", "ferris wheel"), s("⛺", "tent"),
      s("🏠", "house"), s("🚜", "tractor"), s("🚒", "fire engine"), s("🛸", "flying saucer"),
    ],
  },
  {
    id: "games",
    title: "Game Night",
    hue: 330,
    symbols: [
      s("⚽", "football"), s("🏀", "basketball"), s("🏈", "rugby ball"), s("⚾", "baseball"),
      s("🎾", "tennis ball"), s("🏐", "volleyball"), s("🎱", "pool ball"), s("🏓", "table tennis"),
      s("🏸", "badminton"), s("🥊", "boxing glove"), s("🎯", "dart board"), s("🎳", "bowling"),
      s("🎲", "dice"), s("🧩", "puzzle piece"), s("🏆", "trophy"), s("🎮", "game controller"),
    ],
  },
  {
    id: "studio",
    title: "Music & Hobbies",
    hue: 290,
    symbols: [
      s("🎸", "guitar"), s("🎹", "piano"), s("🎺", "trumpet"), s("🎻", "violin"),
      s("🥁", "drum"), s("🎷", "saxophone"), s("🎤", "microphone"), s("🎧", "headphones"),
      s("📷", "camera"), s("🎨", "paint palette"), s("🧶", "yarn"), s("📚", "books"),
      s("🔭", "telescope"), s("🎈", "balloon"), s("🎁", "gift"), s("🧸", "teddy bear"),
    ],
  },
];

export function getDeck(id: string): Deck {
  const deck = DECKS.find((d) => d.id === id);
  if (!deck) throw new Error(`Unknown deck: ${id}`);
  return deck;
}
