// Ember Nova — staged scenes. One clear job: build the exact frozen tableaus
// the screenshots are taken from, using only the game's own world state and
// renderer. Nothing here draws pixels itself; it places enemies, bullets,
// shards and scores, then the normal renderer draws them.
import { ARENA, PLAYER, VIEW_H, VIEW_W } from './config.js';
import { addText, burst, spawnEnemy } from './world.js';
import { makeRng, range } from './random.js';

function placeRing(w, kinds, cx, cy, rMin, rMax) {
  for (const kind of kinds) {
    const a = range(w.rng, 0, Math.PI * 2);
    const r = range(w.rng, rMin, rMax);
    spawnEnemy(w, kind, cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
}

function scatterShards(w, n, cx, cy, spread) {
  for (let i = 0; i < n; i++) {
    w.shards.push({
      x: cx + range(w.rng, -spread, spread),
      y: cy + range(w.rng, -spread, spread),
      vx: 0, vy: 0, t: range(w.rng, 0, 6),
    });
  }
}

function scatterBullets(w, n) {
  const p = w.player;
  for (let i = 0; i < n; i++) {
    const a = p.angle + range(w.rng, -0.5, 0.5);
    const d = range(w.rng, 60, 420);
    w.bullets.push({
      x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d,
      vx: Math.cos(a) * 720, vy: Math.sin(a) * 720, life: 1,
    });
  }
}

function baseScene(w, seed) {
  w.rng = makeRng(seed);
  w.mode = 'playing';
  w.frozen = true;
  w.time = 12.5;
  w.bullets = [];
  w.enemies = [];
  w.shards = [];
  w.pickups = [];
  w.particles = [];
  w.texts = [];
  w.spawnQueue = [];
  w.player.x = VIEW_W / 2;
  w.player.y = VIEW_H / 2 + 30;
  w.player.angle = -0.5;
  w.player.invuln = 0;
  w.player.overdrive = 0;
  w.banner = '';
  w.bannerTimer = 0;
  w.shake = 0;
}

// Cover: busy mid-game, wave 3, healthy lives, combo running.
function stageCover(w) {
  baseScene(w, 301);
  w.wave = 3;
  w.score = 1250;
  w.lives = 3;
  w.combo = 4;
  w.comboTimer = 2.0;
  w.kills = 23;
  w.shardsGot = 12;
  placeRing(w, ['wisp', 'wisp', 'wisp', 'bat', 'bat', 'wisp', 'mite', 'mite', 'bat', 'wisp', 'golem', 'mite'], 640, 400, 130, 420);
  scatterShards(w, 9, 640, 400, 300);
  scatterBullets(w, 7);
  burst(w, 880, 300, '#b388ff', 16, 260);
  burst(w, 420, 520, '#ff5d8f', 12, 240);
  addText(w, 880, 268, '+200', '#ffdd66', true);
  addText(w, 420, 488, '+80', '#ffdd66');
}

// Action: wave 5 ember storm, two lives left, overdrive burning.
function stageAction(w) {
  baseScene(w, 505);
  w.wave = 5;
  w.score = 3420;
  w.lives = 2;
  w.combo = 6;
  w.comboTimer = 2.2;
  w.kills = 61;
  w.shardsGot = 30;
  w.player.overdrive = 5.2;
  w.banner = 'WAVE 5 — EMBER STORM';
  w.bannerTimer = 1.6;
  placeRing(w, ['golem', 'golem', 'wisp', 'wisp', 'bat', 'bat', 'bat', 'mite', 'mite', 'mite', 'mite', 'wisp', 'bat', 'golem'], 640, 400, 120, 440);
  scatterShards(w, 12, 640, 400, 320);
  scatterBullets(w, 12);
  burst(w, 950, 260, '#ff9e4f', 22, 300);
  burst(w, 340, 560, '#7ef0d4', 16, 260);
  burst(w, 640, 220, '#b388ff', 14, 240);
  addText(w, 1020, 330, '+200 BRAVE!', '#ffdd66', true);
  addText(w, 340, 528, '+160', '#ffdd66');
}

// Overdrive: wave 4, max combo, a swarm closing in.
function stageOverdrive(w) {
  baseScene(w, 404);
  w.wave = 4;
  w.score = 2180;
  w.lives = 3;
  w.combo = 8;
  w.comboTimer = 2.4;
  w.kills = 44;
  w.shardsGot = 21;
  w.player.overdrive = 6.8;
  placeRing(w, ['mite', 'mite', 'mite', 'mite', 'mite', 'bat', 'bat', 'bat', 'wisp', 'wisp', 'wisp', 'golem'], 640, 400, 110, 350);
  scatterShards(w, 8, 640, 400, 280);
  scatterBullets(w, 10);
  burst(w, 760, 330, '#7ef0d4', 18, 280);
  addText(w, 760, 296, '+400', '#ffdd66', true);
}

// Game over: the final screen, with a real final score and run stats.
function stageOver(w) {
  baseScene(w, 606);
  w.mode = 'over';
  w.frozen = true;
  w.score = 4860;
  w.best = 4860;
  w.wave = 6;
  w.lives = 0;
  w.kills = 87;
  w.shardsGot = 41;
  w.deathCause = 'Caught by an Ash Golem!';
  placeRing(w, ['wisp', 'bat', 'mite', 'wisp'], 640, 400, 220, 420);
  burst(w, 640, 430, '#ffb347', 30, 380);
}

export function stageShot(w, name) {
  if (name === 'cover') stageCover(w);
  else if (name === 'action') stageAction(w);
  else if (name === 'overdrive') stageOverdrive(w);
  else if (name === 'over') stageOver(w);
  else stageCover(w);
  // Keep the player visible in the arena centre for every scene.
  w.player.x = VIEW_W / 2;
  w.player.y = VIEW_H / 2 + 30;
}
