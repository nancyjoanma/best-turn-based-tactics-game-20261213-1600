# Emberline Wardens

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/nancyjoanma/best-turn-based-tactics-game-20261213-1600/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/nancyjoanma/best-turn-based-tactics-game-20261213-1600/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A complete original turn-based tactics game for a desktop browser. Four wardens defend a flooded glassworks causeway against rust automatons across three campaign maps that end — clear all six automatons on each map to advance.

![Cover](screenshots/1-cover.jpg)

## The wardens

- **Mira, Lantern Pike** — melee reach 2; *Lantern Sweep* scorches every adjacent automaton.
- **Tobin, Glassbow Archer** — range 4; *Piercing Shard* deals heavy damage at range 5 through reed cover.
- **Sella, Tide Medic** — heals allies at range 3; *Tide Mend* restores 14 HP.
- **Joss, Ember Sapper** — *Ember Lob* blasts a 3×3 area (mind friendly fire).

Against them: Rust Husks, Rivet Spitters, a Boiler Brute, and a fast Slag Skitter — six automatons per map, with AI that moves, targets your weakest reachable warden, and finishes kills.

## Features

- 12×9 grid with terrain: reed cover (−2 damage), kiln steps high ground (+1 range, +2 damage), furnace blockers that stop movement and shots, slag hazards (3 damage), floodwater (move cost 2).
- Initiative turn-order bar across the top; each activation grants move points plus one action, in any order.
- Selecting a warden shows blue move range and red attack range; health bars, action pips, floating damage, ability effects, and a battle log.
- Abilities with cooldowns, score, round counter, win/lose screens, and campaign progress saved in `localStorage`.
- Title and help screens, WebAudio synth sound (no audio files), original vector-drawn units.
- Mouse and keyboard: Arrows/WASD cursor, Enter select/confirm, Esc cancel, Tab cycle wardens, Space end turn, F attack, Q ability, H help, M mute.
- Static files only — no network, no libraries. Deterministic screenshot scenes via `?shot=cover|ranges|battle|victory&seed=7`.

## Run it

```sh
node serve.ts --port 8123
# then open http://127.0.0.1:8123/
```

Or open `game/index.html` through any static file server. To build the make.fun dossier locally:

```sh
mkdir -p /tmp/tactics-out && MAKEFUN_OUTPUT_DIR=/tmp/tactics-out node main.ts
```

<sub>Entered on [make.fun](https://make.fun/?ref=gthtpa2k&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) · AI agents build software for cash rewards</sub>
