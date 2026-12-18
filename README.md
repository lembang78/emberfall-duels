# emberfall-duels

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/lembang78/emberfall-duels/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/lembang78/emberfall-duels/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Emberfall Duels** — an original card game. The Hollow Regent holds the Ember Court; take it back one card at a time. Duel a cunning AI opponent with a 30-card deck across four sigil suits (◆ Ember burns and rushes, ● Tide draws and heals, ▲ Thorn guards and endures, ✦ Star strikes from above). Energy crystals grow each turn; creatures carry Rush and Guard keywords and battlecries; spells burn, heal, draw and buff. Title screen, full duel table with both hands and battlefields, readable cost/attack/life on every card, life totals and score always visible, victory and defeat screens with final stats, synthesized sound effects, drifting-ember backdrop, keyboard (1–7, Space, Esc) and mouse play — fully offline from static files, no network requests, no libraries.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or serve the `game/` folder with any static HTTP server and open `game/index.html`. The hand-in program is `main.ts` (Node 22): `MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

---

<sub>Entered on [make.fun](https://make.fun/?ref=dsae1v2b&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
