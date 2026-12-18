// Emberfall Duels — game engine: state, rules and the Hollow Regent's AI.
// Pure logic, no DOM: render.js draws what this returns, main.js feeds it input.

import { cardById, buildDeck } from "./cards.js";

export const MAX_LIFE = 30;
export const MAX_BOARD = 5;
export const MAX_HAND = 7;
export const MAX_ENERGY = 10;

let uid = 1;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makePlayer(name, rng) {
  return {
    name, life: MAX_LIFE, deck: buildDeck(rng), hand: [], board: [],
    energy: 0, maxEnergy: 0, fatigue: 0,
  };
}

export function newGame(seed = (Math.random() * 2 ** 31) | 0) {
  const rng = mulberry32(seed);
  const state = {
    rng, seed, round: 0, turn: "you", over: null,
    you: makePlayer("You", rng), foe: makePlayer("The Hollow Regent", rng),
    stats: { cardsPlayed: 0, damageDealt: 0, creaturesSlain: 0, spellsCast: 0 },
    log: [],
  };
  draw(state, state.you, 4);
  draw(state, state.foe, 4);
  startTurn(state, "you");
  return state;
}

export function draw(state, player, n) {
  const drawn = [];
  for (let i = 0; i < n; i++) {
    if (player.deck.length === 0) {
      player.fatigue += 1;
      hurtHero(state, player, player.fatigue, "fatigue");
      continue;
    }
    const id = player.deck.pop();
    if (player.hand.length < MAX_HAND) { player.hand.push(id); drawn.push(id); }
  }
  return drawn;
}

export function startTurn(state, who) {
  const p = state[who];
  state.turn = who;
  if (who === "you") state.round += 1;
  p.maxEnergy = Math.min(MAX_ENERGY, p.maxEnergy + 1);
  p.energy = p.maxEnergy;
  for (const c of p.board) c.ready = true;
  draw(state, p, 1);
}

export function summon(state, player, cardId) {
  const def = cardById(cardId);
  const creature = {
    uid: uid++, cardId, atk: def.atk, hp: def.hp, maxHp: def.hp,
    kw: def.kw || null, ready: def.kw === "rush",
  };
  player.board.push(creature);
  return creature;
}

// A spell or battlecry that needs a chosen target.
export function needsTarget(def) {
  if (def.kind === "spell") return def.effect === "damage" || def.effect === "mend";
  return def.battlecry?.effect === "damage";
}

export function legalTargets(state, player, def) {
  const foe = player === state.you ? state.foe : state.you;
  const effect = def.kind === "spell" ? def.effect : def.battlecry.effect;
  if (effect === "mend") return player.board.map((c) => ({ type: "creature", owner: player, creature: c }));
  return [
    { type: "hero", owner: foe },
    ...foe.board.map((c) => ({ type: "creature", owner: foe, creature: c })),
    ...player.board.map((c) => ({ type: "creature", owner: player, creature: c })),
  ];
}

function hurtHero(state, player, amount, why) {
  player.life -= amount;
  state.log.push({ kind: "hero-damage", who: player === state.you ? "you" : "foe", amount, why });
  if (player.life <= 0 && !state.over) {
    state.over = player === state.you ? "loss" : "win";
  }
}

function damageCreature(state, owner, creature, amount) {
  creature.hp -= amount;
  state.log.push({ kind: "creature-damage", uid: creature.uid, amount });
  if (creature.hp <= 0) {
    owner.board = owner.board.filter((c) => c !== creature);
    state.log.push({ kind: "creature-death", uid: creature.uid, cardId: creature.cardId });
    if (owner === state.foe) state.stats.creaturesSlain += 1;
  }
}

function applyEffect(state, player, effect, amount, target) {
  const foe = player === state.you ? state.foe : state.you;
  switch (effect) {
    case "damage":
      if (target?.type === "hero") {
        hurtHero(state, target.owner, amount, "spell");
        if (player === state.you) state.stats.damageDealt += amount;
      } else if (target?.creature) damageCreature(state, target.owner, target.creature, amount);
      break;
    case "nova":
    case "damage-all-foes":
      for (const c of [...foe.board]) damageCreature(state, foe, c, amount);
      break;
    case "heal":
      player.life = Math.min(MAX_LIFE, player.life + amount);
      state.log.push({ kind: "heal", who: player === state.you ? "you" : "foe", amount });
      break;
    case "draw":
      draw(state, player, amount);
      break;
    case "mend":
      if (target?.creature) {
        target.creature.atk += 2;
        target.creature.hp += amount;
        target.creature.maxHp += amount;
      }
      break;
  }
}

// Play hand[index] for `player`; target as from legalTargets (or null).
// Returns { ok, reason } — the caller renders state.log events.
export function playCard(state, player, index, target = null) {
  const cardId = player.hand[index];
  if (!cardId) return { ok: false, reason: "no card" };
  const def = cardById(cardId);
  if (def.cost > player.energy) return { ok: false, reason: "not enough energy" };
  if (def.kind === "creature" && player.board.length >= MAX_BOARD)
    return { ok: false, reason: "board is full" };
  if (needsTarget(def) && !target) return { ok: false, reason: "needs a target" };

  player.energy -= def.cost;
  player.hand.splice(index, 1);
  if (player === state.you) {
    state.stats.cardsPlayed += 1;
    if (def.kind === "spell") state.stats.spellsCast += 1;
  }
  state.log.push({ kind: "play", who: player === state.you ? "you" : "foe", cardId });

  if (def.kind === "creature") {
    summon(state, player, cardId);
    if (def.battlecry) applyEffect(state, player, def.battlecry.effect, def.battlecry.amount, target);
  } else {
    applyEffect(state, player, def.effect, def.amount, target);
  }
  return { ok: true };
}

export function attackTargets(state, player) {
  const foe = player === state.you ? state.foe : state.you;
  const guards = foe.board.filter((c) => c.kw === "guard");
  if (guards.length) return guards.map((c) => ({ type: "creature", owner: foe, creature: c }));
  return [
    { type: "hero", owner: foe },
    ...foe.board.map((c) => ({ type: "creature", owner: foe, creature: c })),
  ];
}

export function attack(state, player, creature, target) {
  if (!creature.ready || creature.atk <= 0) return { ok: false, reason: "not ready" };
  creature.ready = false;
  state.log.push({ kind: "attack", uid: creature.uid, targetUid: target.creature?.uid ?? null });
  if (target.type === "hero") {
    hurtHero(state, target.owner, creature.atk, "attack");
    if (player === state.you) state.stats.damageDealt += creature.atk;
  } else {
    const defender = target.creature;
    const counter = defender.atk;
    damageCreature(state, target.owner, defender, creature.atk);
    if (counter > 0 && player.board.includes(creature)) {
      damageCreature(state, player, creature, counter);
    }
  }
  return { ok: true };
}

export function score(state) {
  const s = state.stats;
  return s.damageDealt * 10 + s.creaturesSlain * 25 + s.cardsPlayed * 5
    + Math.max(0, state.you.life) * 2 + (state.over === "win" ? 500 : 0);
}

// --- The Hollow Regent: greedy but not perfect. Returns a list of actions
// for the UI to animate one by one: {type:"play",index,target} / {type:"attack",uid,target}
export function planFoeTurn(state) {
  const actions = [];
  const foe = state.foe;
  // Play the most expensive affordable cards first; spells aimed sensibly.
  let guard = 0;
  while (guard++ < 12) {
    let best = -1, bestCost = -1;
    foe.hand.forEach((id, i) => {
      const def = cardById(id);
      if (def.cost > foe.energy) return;
      if (def.kind === "creature" && foe.board.length >= MAX_BOARD) return;
      if (def.kind === "spell" && def.effect === "mend" && foe.board.length === 0) return;
      if (def.kind === "spell" && def.effect === "nova" && state.you.board.length === 0) return;
      if (def.kind === "spell" && def.effect === "heal" && foe.life > MAX_LIFE - 4) return;
      if (def.cost > bestCost) { bestCost = def.cost; best = i; }
    });
    if (best < 0) break;
    const def = cardById(foe.hand[best]);
    let target = null;
    if (needsTarget(def)) target = chooseSpellTarget(state, foe, def);
    const before = foe.hand.length;
    const res = playCard(state, foe, best, target);
    if (!res.ok || foe.hand.length === before) break;
    actions.push({ type: "play", cardId: def.id });
    if (state.over) return actions;
  }
  // Attack: trade into guards / killable creatures, else go for the hero.
  for (const creature of [...foe.board]) {
    if (state.over) break;
    if (!creature.ready || creature.atk <= 0 || !foe.board.includes(creature)) continue;
    const targets = attackTargets(state, foe);
    const killable = targets.find((t) => t.creature && t.creature.hp <= creature.atk && t.creature.atk >= 3);
    const hero = targets.find((t) => t.type === "hero");
    const target = killable || hero || targets[0];
    if (!target) continue;
    attack(state, foe, creature, target);
    actions.push({ type: "attack", cardId: creature.cardId });
  }
  return actions;
}

function chooseSpellTarget(state, player, def) {
  const foe = player === state.you ? state.foe : state.you;
  const amount = def.kind === "spell" ? def.amount : def.battlecry.amount;
  const effect = def.kind === "spell" ? def.effect : def.battlecry.effect;
  if (effect === "mend") {
    const best = [...player.board].sort((a, b) => b.atk - a.atk)[0];
    return best ? { type: "creature", owner: player, creature: best } : null;
  }
  if (foe.life <= amount) return { type: "hero", owner: foe };
  const killable = foe.board.filter((c) => c.hp <= amount).sort((a, b) => b.atk - a.atk)[0];
  if (killable) return { type: "creature", owner: foe, creature: killable };
  const biggest = [...foe.board].sort((a, b) => b.atk - a.atk)[0];
  if (biggest && biggest.atk >= 4) return { type: "creature", owner: foe, creature: biggest };
  return { type: "hero", owner: foe };
}
