// Emberfall Duels — the card pool. Four sigil suits, all names and art original:
//   ember ◆ burns and rushes · tide ● draws and heals
//   thorn ▲ guards and endures · star ✦ strikes from above
// kind: "creature" (atk/hp, optional kw: "rush" | "guard", optional battlecry)
//       "spell"    (effect: damage | heal | draw | nova | mend, amount)

export const SUITS = {
  ember: { glyph: "◆", label: "Ember" },
  tide:  { glyph: "●", label: "Tide" },
  thorn: { glyph: "▲", label: "Thorn" },
  star:  { glyph: "✦", label: "Star" },
};

export const CARDS = [
  // --- Ember: fast, fragile, fiery ---
  { id: "cinder-whelp", name: "Cinder Whelp", suit: "ember", kind: "creature", cost: 1, atk: 2, hp: 1, kw: "rush", art: "♨", text: "Rush. Born already running." },
  { id: "ash-runner", name: "Ash Runner", suit: "ember", kind: "creature", cost: 2, atk: 3, hp: 2, kw: "rush", art: "♞", text: "Rush. It outruns its own shadow." },
  { id: "forge-brute", name: "Forge Brute", suit: "ember", kind: "creature", cost: 4, atk: 5, hp: 4, art: "⚒", text: "The forge never cooled. Neither did he." },
  { id: "pyre-knight", name: "Pyre Knight", suit: "ember", kind: "creature", cost: 5, atk: 6, hp: 5, kw: "rush", art: "♜", text: "Rush. His oath is a lit fuse." },
  { id: "ember-dragon", name: "Ember Dragon", suit: "ember", kind: "creature", cost: 8, atk: 8, hp: 8, art: "♛", text: "The court's first and final argument.", battlecry: { effect: "damage-all-foes", amount: 2 } },
  { id: "kindle", name: "Kindle", suit: "ember", kind: "spell", cost: 1, art: "✺", effect: "damage", amount: 2, text: "Deal 2 damage to any target." },
  { id: "wildfire", name: "Wildfire", suit: "ember", kind: "spell", cost: 4, art: "☀", effect: "nova", amount: 3, text: "Deal 3 damage to all enemy creatures." },

  // --- Tide: card draw, healing, patience ---
  { id: "mist-sprite", name: "Mist Sprite", suit: "tide", kind: "creature", cost: 1, atk: 1, hp: 2, art: "☁", text: "Battlecry: draw a card.", battlecry: { effect: "draw", amount: 1 } },
  { id: "tide-oracle", name: "Tide Oracle", suit: "tide", kind: "creature", cost: 3, atk: 2, hp: 5, art: "☾", text: "Battlecry: draw a card. She reads tomorrow in the foam.", battlecry: { effect: "draw", amount: 1 } },
  { id: "reef-warden", name: "Reef Warden", suit: "tide", kind: "creature", cost: 4, atk: 3, hp: 6, kw: "guard", art: "⚓", text: "Guard. The reef decides who passes." },
  { id: "storm-leviathan", name: "Storm Leviathan", suit: "tide", kind: "creature", cost: 7, atk: 7, hp: 9, art: "≋", text: "Battlecry: draw 2 cards.", battlecry: { effect: "draw", amount: 2 } },
  { id: "second-wind", name: "Second Wind", suit: "tide", kind: "spell", cost: 2, art: "♡", effect: "heal", amount: 6, text: "Restore 6 life to your hero." },
  { id: "deep-insight", name: "Deep Insight", suit: "tide", kind: "spell", cost: 3, art: "◉", effect: "draw", amount: 2, text: "Draw 2 cards." },

  // --- Thorn: guards and big bodies ---
  { id: "briar-pup", name: "Briar Pup", suit: "thorn", kind: "creature", cost: 1, atk: 1, hp: 3, kw: "guard", art: "❀", text: "Guard. Small. Pointy. Brave." },
  { id: "thornback", name: "Thornback", suit: "thorn", kind: "creature", cost: 3, atk: 3, hp: 5, kw: "guard", art: "♣", text: "Guard. Every hug is a negotiation." },
  { id: "grove-elder", name: "Grove Elder", suit: "thorn", kind: "creature", cost: 6, atk: 5, hp: 9, kw: "guard", art: "♠", text: "Guard. Battlecry: restore 4 life.", battlecry: { effect: "heal", amount: 4 } },
  { id: "worldroot", name: "The Worldroot", suit: "thorn", kind: "creature", cost: 9, atk: 9, hp: 12, kw: "guard", art: "✿", text: "Guard. The court was built around it. It remembers." },
  { id: "overgrowth", name: "Overgrowth", suit: "thorn", kind: "spell", cost: 3, art: "❧", effect: "mend", amount: 3, text: "Give a friendly creature +2/+3." },

  // --- Star: precise strikes ---
  { id: "star-squire", name: "Star Squire", suit: "star", kind: "creature", cost: 2, atk: 2, hp: 3, art: "☆", text: "Polishes armor. Dreams in constellations." },
  { id: "comet-rider", name: "Comet Rider", suit: "star", kind: "creature", cost: 4, atk: 4, hp: 4, kw: "rush", art: "☄", text: "Rush. Arrives before the sound does." },
  { id: "void-herald", name: "Void Herald", suit: "star", kind: "creature", cost: 6, atk: 6, hp: 6, art: "☽", text: "Battlecry: deal 3 damage to any target.", battlecry: { effect: "damage", amount: 3 } },
  { id: "starfall", name: "Starfall", suit: "star", kind: "spell", cost: 5, art: "✦", effect: "damage", amount: 5, text: "Deal 5 damage to any target." },
  { id: "eclipse", name: "Eclipse", suit: "star", kind: "spell", cost: 7, art: "●", effect: "nova", amount: 5, text: "Deal 5 damage to all enemy creatures." },
];

const byId = new Map(CARDS.map((c) => [c.id, c]));
export const cardById = (id) => byId.get(id);

// A 30-card deck: two copies of most cards, one of each legend, tuned curve.
export function buildDeck(rng) {
  const recipe = [
    ["cinder-whelp", 2], ["ash-runner", 2], ["forge-brute", 2], ["pyre-knight", 1],
    ["ember-dragon", 1], ["kindle", 2], ["wildfire", 1],
    ["mist-sprite", 2], ["tide-oracle", 2], ["reef-warden", 1], ["storm-leviathan", 1],
    ["second-wind", 1], ["deep-insight", 1],
    ["briar-pup", 2], ["thornback", 2], ["grove-elder", 1], ["worldroot", 1], ["overgrowth", 1],
    ["star-squire", 2], ["comet-rider", 1], ["void-herald", 1], ["starfall", 1],
  ];
  const deck = [];
  for (const [id, n] of recipe) for (let i = 0; i < n; i++) deck.push(id);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
