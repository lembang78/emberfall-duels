// Emberfall Duels — DOM rendering. Cards are real DOM so values, suits and
// costs stay crisp and readable at any size; the ember backdrop is canvas.

import { cardById, SUITS } from "./cards.js";
import { MAX_LIFE, score } from "./engine.js";

const $ = (id) => document.getElementById(id);

export function cardElement(cardId, { creature = null, keyHint = null } = {}) {
  const def = cardById(cardId);
  const el = document.createElement("div");
  el.className = `card suit-${def.suit}${def.kind === "spell" ? " spell" : ""}`;
  el.dataset.cardId = cardId;
  if (creature) el.dataset.uid = creature.uid;
  const atk = creature ? creature.atk : def.atk;
  const hp = creature ? creature.hp : def.hp;
  const hurt = creature && creature.hp < creature.maxHp;
  el.innerHTML = `
    <div class="cost" title="Energy cost">${def.cost}</div>
    ${def.kw ? `<div class="kw">${def.kw.toUpperCase()}</div>` : ""}
    <div class="art" aria-hidden="true">${def.art}</div>
    <div class="name">${def.name}</div>
    <div class="kind">${SUITS[def.suit].glyph} ${SUITS[def.suit].label} ${def.kind}</div>
    <div class="text">${def.text}</div>
    ${def.kind === "creature"
      ? `<div class="stats"><span class="atk">${atk} ⚔</span><span class="hp${hurt ? " hurt" : ""}">${hp} ♥</span></div>`
      : `<div class="stats"><span class="atk">✦ spell</span><span class="hp">${def.amount ? def.amount : ""}</span></div>`}
    ${keyHint ? `<div class="key-hint">${keyHint}</div>` : ""}`;
  el.title = `${def.name} — cost ${def.cost}. ${def.text}`;
  return el;
}

// ui: { selectedUid, targetUids:Set, targetHero:"foe"|"you"|null, selectedHand }
export function render(state, ui, handlers) {
  const { you, foe } = state;
  $("foe-life").textContent = `${Math.max(0, foe.life)} ♥`;
  $("you-life").textContent = `${Math.max(0, you.life)} ♥`;
  $("foe-life-fill").style.width = `${Math.max(0, foe.life / MAX_LIFE) * 100}%`;
  $("you-life-fill").style.width = `${Math.max(0, you.life / MAX_LIFE) * 100}%`;
  $("foe-energy").textContent = `◆ ${foe.energy}/${foe.maxEnergy} energy`;
  $("you-energy").textContent = `◆ ${you.energy}/${you.maxEnergy} energy`;
  $("foe-deck").textContent = `▦ ${foe.deck.length} in deck`;
  $("you-deck").textContent = `▦ ${you.deck.length} in deck`;
  $("round-label").textContent = `Round ${state.round}`;
  $("score-label").textContent = `Score ${score(state)}`;
  $("turn-label").textContent = state.over
    ? (state.over === "win" ? "Victory!" : "Defeat")
    : state.turn === "you" ? "Your turn" : "Regent's turn";

  // Opponent hand as card backs.
  const foeHand = $("foe-hand");
  foeHand.replaceChildren(...foe.hand.map(() => {
    const back = document.createElement("div");
    back.className = "card-back";
    back.textContent = "✦";
    return back;
  }));

  renderBoard($("foe-board"), foe, state, ui, handlers, false);
  renderBoard($("you-board"), you, state, ui, handlers, true);

  $("foe-hero").classList.toggle("targetable", ui.targetHero === "foe");
  $("you-hero").classList.toggle("targetable", ui.targetHero === "you");

  // Your hand, fanned with number-key hints.
  const hand = $("hand");
  hand.replaceChildren(...you.hand.map((cardId, i) => {
    const def = cardById(cardId);
    const el = cardElement(cardId, { keyHint: i + 1 });
    if (def.cost > you.energy || state.turn !== "you" || state.over) el.classList.add("unaffordable");
    if (ui.selectedHand === i) el.classList.add("selected");
    el.addEventListener("click", () => handlers.onHandCard(i));
    return el;
  }));

  // Energy orbs.
  const orbs = $("energy-orbs");
  orbs.replaceChildren();
  const label = document.createElement("div");
  label.className = "energy-label";
  label.textContent = `Energy ${you.energy} / ${you.maxEnergy}`;
  const orbRow = document.createElement("div");
  orbRow.className = "orbs";
  for (let i = 0; i < you.maxEnergy; i++) {
    const orb = document.createElement("div");
    orb.className = `orb${i < you.energy ? "" : " spent"}`;
    orbRow.append(orb);
  }
  orbs.append(label, orbRow);

  $("end-turn-btn").disabled = state.turn !== "you" || !!state.over;
}

function renderBoard(el, player, state, ui, handlers, mine) {
  el.replaceChildren(...player.board.map((creature) => {
    const card = cardElement(creature.cardId, { creature });
    if (mine && state.turn === "you" && creature.ready && !state.over) card.classList.add("ready");
    if (mine && !creature.ready) card.classList.add("sleeping");
    if (ui.selectedUid === creature.uid) card.classList.add("selected");
    if (ui.targetUids.has(creature.uid)) card.classList.add("targetable");
    card.addEventListener("click", () => handlers.onCreature(player, creature));
    return card;
  }));
}

export function setMessage(text) {
  $("message").textContent = text;
}

export function floater(text, kind, x, y) {
  const el = document.createElement("div");
  el.className = `floater ${kind}`;
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  $("floaters").append(el);
  setTimeout(() => el.remove(), 1150);
}

export function floaterOn(selector, text, kind) {
  const target = document.querySelector(selector);
  if (!target) return;
  const r = target.getBoundingClientRect();
  floater(text, kind, r.left + r.width / 2, r.top + r.height / 3);
}

export function showScreen(name) {
  for (const id of ["title-screen", "table-screen", "end-screen"]) {
    $(id).hidden = id !== `${name}-screen`;
  }
}

export function renderEnd(state) {
  const win = state.over === "win";
  const screen = $("end-screen");
  screen.classList.toggle("loss", !win);
  $("end-sigil").textContent = win ? "✦" : "☽";
  $("end-title").textContent = win ? "VICTORY" : "THE COURT FALLS SILENT";
  $("end-text").textContent = win
    ? "The Hollow Regent's crown hits the marble. The Ember Court burns bright again — and it is yours."
    : "The Regent keeps the Ember Court tonight. Shuffle up, Knight: the embers remember you.";
  const stats = [
    [score(state), "Final score"],
    [state.round, "Rounds"],
    [state.stats.damageDealt, "Damage dealt"],
    [state.stats.creaturesSlain, "Creatures slain"],
    [Math.max(0, state.you.life), "Life left"],
  ];
  $("end-stats").replaceChildren(...stats.map(([value, label]) => {
    const box = document.createElement("div");
    box.className = "stat-box";
    box.innerHTML = `<b>${value}</b><span>${label}</span>`;
    return box;
  }));
}

// Drifting embers behind everything.
export function startEmbers() {
  const canvas = $("embers");
  const ctx = canvas.getContext("2d");
  let w, h;
  const resize = () => { w = canvas.width = innerWidth; h = canvas.height = innerHeight; };
  resize();
  addEventListener("resize", resize);
  const motes = Array.from({ length: 90 }, () => ({
    x: Math.random(), y: Math.random(), r: 0.8 + Math.random() * 2.2,
    vy: 0.0004 + Math.random() * 0.0012, vx: (Math.random() - 0.5) * 0.0004,
    hue: 24 + Math.random() * 26, phase: Math.random() * Math.PI * 2,
  }));
  const tick = (t) => {
    ctx.clearRect(0, 0, w, h);
    for (const m of motes) {
      m.y -= m.vy; m.x += m.vx + Math.sin(t / 1600 + m.phase) * 0.0003;
      if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
      const glow = 0.35 + 0.3 * Math.sin(t / 700 + m.phase);
      ctx.beginPath();
      ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
      ctx.fillStyle = `hsla(${m.hue}, 95%, 62%, ${glow})`;
      ctx.shadowColor = `hsla(${m.hue}, 95%, 55%, .9)`;
      ctx.shadowBlur = 9;
      ctx.fill();
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
