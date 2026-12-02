# Ember Nova

An original arcade survival game for the make.fun best-arcade-game bounty.

**Pip the ember-moth** is the last light in a dark arena. Fly with **WASD / arrows**,
aim with the **mouse**, hold **click or SPACE** to shoot ember bolts. Cinder Wisps,
Spark Bats, Ash Golems and Void Mites close in wave after wave. Catch ember shards,
chain kills into a **COMBO** (up to x8), and kill up close for a **BRAVE bonus**.
Grab the lightning pickup for 8 seconds of **OVERDRIVE** triple fire. Three lives.
Instant restarts.

- Score at the top, lives as hearts top-right, wave number top-left.
- Game over shows the final score, wave reached, foes down and shards caught.
- All art is drawn in code on canvas; all sound and music is synthesized live
  with WebAudio. No network requests, no downloaded assets.

## Play

Open `game/index.html` in desktop Chrome (or serve `game/` with any static
server). No build step.

## Screenshots

The four screenshots in `screenshots/` are real renders of this game's own
code in a browser, staged with `?shot=cover|action|overdrive|over` — the
tableaus are built from the game's world state and drawn by its renderer.

## Hand-in

`main.ts` copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```
