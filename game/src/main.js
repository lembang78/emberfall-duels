// Emberfall Duels — input and flow. Mouse: click cards and targets.
// Keyboard: 1-7 pick a hand card, Space/Enter ends the turn, Esc cancels,
// Tab cycles attack targets when a creature is selected.

import { cardById } from "./cards.js";
import {
  newGame, playCard, attack, attackTargets, legalTargets, needsTarget,
  startTurn, planFoeTurn, summon, MAX_BOARD,
} from "./engine.js";
import { render, setMessage, showScreen, renderEnd, startEmbers, floaterOn } from "./render.js";
import { sfx, setMuted, isMuted } from "./audio.js";

const $ = (id) => document.getElementById(id);
let state = null;
let ui = freshUi();
let busy = false;

function freshUi() {
  return { selectedUid: null, selectedHand: null, targetUids: new Set(), targetHero: null, pending: null };
}

function draw() { if (state) render(state, ui, handlers); }

function say(text) { setMessage(text); }

function clearSelection() { ui = freshUi(); }

function describeEvents(events) {
  for (const e of events) {
    if (e.kind === "hero-damage") {
      floaterOn(e.who === "foe" ? "#foe-hero" : "#you-hero", `-${e.amount} ♥`, "dmg");
      sfx.hurt();
    } else if (e.kind === "creature-damage") {
      floaterOn(`[data-uid="${e.uid}"]`, `-${e.amount}`, "dmg");
    } else if (e.kind === "creature-death") {
      sfx.death();
    } else if (e.kind === "heal") {
      floaterOn(e.who === "foe" ? "#foe-hero" : "#you-hero", `+${e.amount} ♥`, "heal");
      sfx.heal();
    }
  }
}

function drainLog() {
  const events = state.log.splice(0);
  describeEvents(events);
  return events;
}

function checkEnd() {
  if (!state.over) return false;
  draw();
  setTimeout(() => {
    renderEnd(state);
    showScreen("end");
    if (state.over === "win") sfx.win(); else sfx.loss();
  }, 1100);
  return true;
}

const handlers = {
  onHandCard(index) {
    if (busy || state.turn !== "you" || state.over) return;
    const def = cardById(state.you.hand[index]);
    if (def.cost > state.you.energy) {
      say(`${def.name} costs ${def.cost} energy — you have ${state.you.energy}.`);
      sfx.error();
      return;
    }
    if (def.kind === "creature" && state.you.board.length >= MAX_BOARD) {
      say("Your field is full (5 creatures).");
      sfx.error();
      return;
    }
    if (needsTarget(def)) {
      const targets = legalTargets(state, state.you, def);
      if (targets.length === 0) { say(`${def.name} has no valid target.`); sfx.error(); return; }
      clearSelection();
      ui.selectedHand = index;
      ui.pending = { type: "play", index };
      ui.targetUids = new Set(targets.filter((t) => t.creature).map((t) => t.creature.uid));
      ui.targetHero = targets.some((t) => t.type === "hero") ? "foe" : null;
      say(`${def.name}: choose a target (Esc to cancel).`);
      draw();
      return;
    }
    doPlay(index, null);
  },

  onCreature(owner, creature) {
    if (busy || state.turn !== "you" || state.over) return;
    // A pending spell/battlecry or attack is waiting for this target.
    if (ui.pending && ui.targetUids.has(creature.uid)) {
      resolvePending({ type: "creature", owner, creature });
      return;
    }
    if (owner === state.you) {
      if (!creature.ready) {
        say(`${cardById(creature.cardId).name} is still gathering strength — it can attack next turn.`);
        return;
      }
      clearSelection();
      ui.selectedUid = creature.uid;
      const targets = attackTargets(state, state.you);
      ui.targetUids = new Set(targets.filter((t) => t.creature).map((t) => t.creature.uid));
      ui.targetHero = targets.some((t) => t.type === "hero") ? "foe" : null;
      ui.pending = { type: "attack", uid: creature.uid };
      say(ui.targetHero
        ? `${cardById(creature.cardId).name} ready — click an enemy or the Regent.`
        : `A Guard blocks the way — ${cardById(creature.cardId).name} must strike it first.`);
      draw();
    }
  },
};

function resolvePending(target) {
  const pending = ui.pending;
  clearSelection();
  if (pending.type === "play") {
    doPlay(pending.index, target);
  } else if (pending.type === "attack") {
    const creature = state.you.board.find((c) => c.uid === pending.uid);
    if (!creature) { draw(); return; }
    sfx.attack();
    attack(state, state.you, creature, target);
    drainLog();
    say(target.type === "hero"
      ? `${cardById(creature.cardId).name} strikes the Hollow Regent!`
      : `${cardById(creature.cardId).name} clashes with ${cardById(target.creature.cardId).name}!`);
    draw();
    checkEnd();
  }
}

function doPlay(index, target) {
  const def = cardById(state.you.hand[index]);
  const res = playCard(state, state.you, index, target);
  if (!res.ok) { say(`Cannot play ${def.name}: ${res.reason}.`); sfx.error(); draw(); return; }
  if (def.kind === "creature") sfx.summon(); else sfx.spell();
  drainLog();
  say(def.kind === "creature" ? `${def.name} joins your field.` : `You cast ${def.name}.`);
  draw();
  checkEnd();
}

async function endTurn() {
  if (busy || state.turn !== "you" || state.over) return;
  clearSelection();
  busy = true;
  startTurn(state, "foe");
  say("The Hollow Regent considers the board…");
  draw();
  await wait(950);
  const actions = planFoeTurn(state);
  drainLog();
  if (actions.length) {
    sfx.attack();
    const names = actions.map((a) => cardById(a.cardId).name);
    say(`The Regent plays: ${[...new Set(names)].join(", ")}.`);
  } else {
    say("The Regent passes, watching.");
  }
  draw();
  if (checkEnd()) { busy = false; return; }
  await wait(950);
  startTurn(state, "you");
  sfx.turn();
  say(`Round ${state.round} — your move, Knight. Energy ${state.you.energy}.`);
  busy = false;
  draw();
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function startDuel(seed) {
  state = newGame(seed);
  clearSelection();
  busy = false;
  showScreen("table");
  say("Your move, Knight. Play a card, or end your turn.");
  draw();
}

// --- screenshot staging: ?shot=title|play|win|loss&seed=n renders a real,
// deterministic moment of the game for the entry's screenshots.
function stageShot(kind, seed) {
  if (kind === "title") { showScreen("title"); return; }
  state = newGame(seed);
  clearSelection();
  showScreen("table");
  const you = state.you, foe = state.foe;
  you.hand = ["pyre-knight", "starfall", "tide-oracle", "thornback", "kindle"];
  foe.hand = ["ash-runner", "wildfire", "briar-pup"];
  you.board = []; foe.board = [];
  summon(state, you, "forge-brute");
  summon(state, you, "thornback");
  summon(state, you, "comet-rider");
  summon(state, foe, "reef-warden");
  summon(state, foe, "ash-runner");
  summon(state, foe, "void-herald");
  for (const c of [...you.board, ...foe.board]) c.ready = true;
  you.board[0].hp = 2; // battle-worn
  foe.board[2].hp = 4;
  you.life = 24; foe.life = 17;
  you.maxEnergy = you.energy = 6;
  foe.maxEnergy = foe.energy = 6;
  state.round = 6;
  state.stats = { cardsPlayed: 11, damageDealt: 13, creaturesSlain: 3, spellsCast: 2 };
  if (kind === "play") {
    say("Round 6 — your move, Knight. The Regent's Guard holds the gate.");
    draw();
  } else if (kind === "win") {
    foe.life = 0; state.over = "win";
    state.stats.damageDealt = 30; state.stats.creaturesSlain = 6; state.round = 9;
    renderEnd(state); showScreen("end");
  } else if (kind === "loss") {
    you.life = 0; state.over = "loss"; you.life = 0;
    state.stats.damageDealt = 19; state.stats.creaturesSlain = 4; state.round = 11;
    renderEnd(state); showScreen("end");
  }
}

function init() {
  startEmbers();
  $("start-btn").addEventListener("click", () => { sfx.play(); startDuel(); });
  $("how-btn").addEventListener("click", () => { $("how-panel").hidden = !$("how-panel").hidden; });
  $("again-btn").addEventListener("click", () => startDuel());
  $("menu-btn").addEventListener("click", () => showScreen("title"));
  $("end-turn-btn").addEventListener("click", endTurn);
  $("mute-btn").addEventListener("click", (e) => {
    setMuted(!isMuted());
    e.currentTarget.textContent = isMuted() ? "♪ Sound off" : "♪ Sound on";
  });
  $("foe-hero").addEventListener("click", () => {
    if (ui.pending && ui.targetHero === "foe") resolvePending({ type: "hero", owner: state.foe });
  });

  addEventListener("keydown", (e) => {
    if (!$("title-screen").hidden && (e.key === "Enter" || e.key === " ")) { startDuel(); return; }
    if (!$("end-screen").hidden && e.key === "Enter") { startDuel(); return; }
    if (!state || $("table-screen").hidden) return;
    if (e.key === "Escape") { clearSelection(); say("Selection cleared."); draw(); }
    else if (e.key === " " || e.key === "Enter") { e.preventDefault(); endTurn(); }
    else if (/^[1-7]$/.test(e.key)) {
      const i = Number(e.key) - 1;
      if (i < state.you.hand.length) handlers.onHandCard(i);
    }
  });

  const params = new URLSearchParams(location.search);
  const shot = params.get("shot");
  if (shot) stageShot(shot, Number(params.get("seed") || 1));
  else showScreen("title");
}

init();
