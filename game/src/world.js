// Ember Nova — the world. One clear job: everything that lives, moves,
// collides and scores. Rendering never touches these rules; it only draws.
import { ARENA, COLORS, ENEMIES, PLAYER, SCORING, VIEW_H, VIEW_W, waveComposition } from './config.js';
import { angleTo, clamp, dist2, makeRng, pick, range } from './random.js';

export function createWorld() {
  return {
    mode: 'title',
    time: 0,
    score: 0,
    best: 0,
    lives: PLAYER.maxLives,
    wave: 1,
    combo: 0,
    comboTimer: 0,
    kills: 0,
    shardsGot: 0,
    player: freshPlayer(),
    bullets: [],
    enemies: [],
    shards: [],
    pickups: [],
    particles: [],
    texts: [],
    spawnQueue: [],
    spawnTimer: 0,
    betweenTimer: 0,
    shake: 0,
    banner: '',
    bannerTimer: 0,
    deathCause: '',
    frozen: false,
    rng: makeRng(20261202),
  };
}

export function freshPlayer() {
  return {
    x: VIEW_W / 2, y: VIEW_H / 2 + 40,
    angle: -Math.PI / 2, fireTimer: 0,
    invuln: 0, overdrive: 0, trail: 0,
  };
}

export function startGame(w) {
  w.mode = 'playing';
  w.score = 0;
  w.lives = PLAYER.maxLives;
  w.wave = 1;
  w.combo = 0;
  w.comboTimer = 0;
  w.kills = 0;
  w.shardsGot = 0;
  w.player = freshPlayer();
  w.bullets = [];
  w.enemies = [];
  w.shards = [];
  w.pickups = [];
  w.particles = [];
  w.texts = [];
  w.deathCause = '';
  w.frozen = false;
  queueWave(w, 1);
  showBanner(w, 'WAVE 1 — THE WISPS WAKE');
}

export function queueWave(w, wave) {
  const comp = waveComposition(wave);
  const q = [];
  for (const [kind, n] of Object.entries(comp)) for (let i = 0; i < n; i++) q.push(kind);
  // Shuffle the queue so the wave arrives mixed, not sorted by kind.
  for (let i = q.length - 1; i > 0; i--) {
    const j = Math.floor(w.rng() * (i + 1));
    [q[i], q[j]] = [q[j], q[i]];
  }
  w.spawnQueue = q;
  w.spawnTimer = 0.4;
}

export function spawnEnemy(w, kind, x, y) {
  const def = ENEMIES[kind];
  const e = {
    kind, x, y, hp: def.hp, radius: def.radius,
    speed: def.speed * range(w.rng, 0.9, 1.15),
    wobble: range(w.rng, 0, Math.PI * 2),
    hitFlash: 0, born: w.time,
  };
  w.enemies.push(e);
  return e;
}

function spawnFromEdge(w, kind) {
  const side = Math.floor(w.rng() * 4);
  let x, y;
  if (side === 0) { x = range(w.rng, ARENA.x, ARENA.x + ARENA.w); y = ARENA.y + 8; }
  else if (side === 1) { x = range(w.rng, ARENA.x, ARENA.x + ARENA.w); y = ARENA.y + ARENA.h - 8; }
  else if (side === 2) { x = ARENA.x + 8; y = range(w.rng, ARENA.y, ARENA.y + ARENA.h); }
  else { x = ARENA.x + ARENA.w - 8; y = range(w.rng, ARENA.y, ARENA.y + ARENA.h); }
  return spawnEnemy(w, kind, x, y);
}

function showBanner(w, text) {
  w.banner = text;
  w.bannerTimer = 2.2;
}

export function addText(w, x, y, text, color, big) {
  w.texts.push({ x, y, text, color: color || COLORS.white, life: 1.1, big: !!big });
}

export function burst(w, x, y, color, n, speed) {
  for (let i = 0; i < (n || 14); i++) {
    const a = range(w.rng, 0, Math.PI * 2);
    const s = range(w.rng, 40, speed || 260);
    w.particles.push({
      x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
      life: range(w.rng, 0.35, 0.8), maxLife: 0.8,
      size: range(w.rng, 2, 5), color,
    });
  }
}

function addScore(w, base, x, y, label) {
  const mult = Math.max(1, w.combo);
  const pts = base * mult;
  w.score += pts;
  addText(w, x, y, `+${pts}${label ? ' ' + label : ''}`, COLORS.emberHot, mult >= 4);
  return pts;
}

function dropShard(w, x, y) {
  w.shards.push({ x: clamp(x, ARENA.x + 10, ARENA.x + ARENA.w - 10), y: clamp(y, ARENA.y + 10, ARENA.y + ARENA.h - 10), vx: range(w.rng, -40, 40), vy: range(w.rng, -40, 40), t: range(w.rng, 0, 6) });
}

function dropPickup(w, x, y) {
  w.pickups.push({ x, y, kind: 'overdrive', t: 0 });
}

function killEnemy(w, e, audio, brave) {
  const def = ENEMIES[e.kind];
  burst(w, e.x, e.y, def.color, e.kind === 'golem' ? 26 : 14, 300);
  addScore(w, def.score + (brave ? SCORING.braveBonus : 0), e.x, e.y - 18, brave ? 'BRAVE!' : '');
  w.kills++;
  w.combo = Math.min(SCORING.maxCombo, w.combo + 1);
  w.comboTimer = SCORING.comboWindow;
  if (w.rng() < 0.55) dropShard(w, e.x, e.y);
  if (e.kind === 'golem') {
    spawnEnemy(w, 'mite', e.x - 24, e.y);
    spawnEnemy(w, 'mite', e.x + 24, e.y);
    addText(w, e.x, e.y + 26, 'IT SPLITS!', COLORS.cyan);
  }
  if (w.rng() < 0.06) dropPickup(w, e.x, e.y);
  if (audio) audio.boom();
}

function hurtPlayer(w, cause, audio) {
  const p = w.player;
  if (p.invuln > 0 || w.mode !== 'playing') return;
  w.lives--;
  p.invuln = PLAYER.invulnSeconds;
  w.shake = 14;
  w.combo = 0;
  w.comboTimer = 0;
  burst(w, p.x, p.y, '#ff5d5d', 22, 320);
  if (audio) audio.hurt();
  if (w.lives <= 0) {
    w.mode = 'over';
    w.deathCause = cause;
    w.best = Math.max(w.best, w.score);
    burst(w, p.x, p.y, COLORS.ember, 40, 420);
    if (audio) audio.gameOver();
  } else {
    addText(w, p.x, p.y - 30, cause, '#ff8d8d', true);
  }
}

function fireBullets(w, input, audio) {
  const p = w.player;
  p.fireTimer -= 1 / 60;
  if (!input.firing() || p.fireTimer > 0) return;
  p.fireTimer = w.player.overdrive > 0 ? PLAYER.fireInterval * 0.55 : PLAYER.fireInterval;
  const spread = w.player.overdrive > 0 ? [-0.16, 0, 0.16] : [0];
  for (const off of spread) {
    const a = p.angle + off;
    w.bullets.push({
      x: p.x + Math.cos(a) * 22, y: p.y + Math.sin(a) * 22,
      vx: Math.cos(a) * PLAYER.bulletSpeed, vy: Math.sin(a) * PLAYER.bulletSpeed,
      life: 1.1,
    });
  }
  if (audio) audio.shoot();
}

export function updateWorld(w, input, dt, audio) {
  if (w.frozen || w.mode !== 'playing') return;
  w.time += dt;
  const p = w.player;

  // --- movement: WASD / arrows, clamped to the arena ---
  const mx = input.moveX();
  const my = input.moveY();
  const len = Math.hypot(mx, my) || 1;
  p.x = clamp(p.x + (mx / len) * PLAYER.speed * dt * (mx || my ? 1 : 0), ARENA.x + 18, ARENA.x + ARENA.w - 18);
  p.y = clamp(p.y + (my / len) * PLAYER.speed * dt * (mx || my ? 1 : 0), ARENA.y + 18, ARENA.y + ARENA.h - 18);
  p.angle = angleTo(p.x, p.y, input.mouse.x, input.mouse.y);
  p.trail += dt;
  if (p.trail > 0.05) {
    p.trail = 0;
    w.particles.push({ x: p.x, y: p.y, vx: range(w.rng, -15, 15), vy: range(w.rng, -15, 15), life: 0.35, maxLife: 0.35, size: 3, color: COLORS.ember });
  }
  if (p.invuln > 0) p.invuln -= dt;
  if (p.overdrive > 0) p.overdrive -= dt;
  if (w.comboTimer > 0) {
    w.comboTimer -= dt;
    if (w.comboTimer <= 0) w.combo = 0;
  }
  if (w.bannerTimer > 0) w.bannerTimer -= dt;
  if (w.shake > 0) w.shake = Math.max(0, w.shake - dt * 40);

  fireBullets(w, input, audio);

  // --- spawning: trickle the queued wave in from the edges ---
  if (w.spawnQueue.length > 0) {
    w.spawnTimer -= dt;
    if (w.spawnTimer <= 0) {
      spawnFromEdge(w, w.spawnQueue.shift());
      w.spawnTimer = Math.max(0.25, 0.9 - w.wave * 0.05);
    }
  } else if (w.enemies.length === 0) {
    // Wave cleared: bonus, then the next wave after a breather.
    if (w.betweenTimer <= 0) {
      w.betweenTimer = 2.0;
      w.score += SCORING.waveClear;
      addText(w, VIEW_W / 2, VIEW_H / 2 - 60, `WAVE ${w.wave} CLEAR  +${SCORING.waveClear}`, COLORS.cyan, true);
      if (audio) audio.waveHorn();
    }
    w.betweenTimer -= dt;
    if (w.betweenTimer <= 0) {
      w.wave++;
      queueWave(w, w.wave);
      showBanner(w, w.wave % 5 === 0 ? `WAVE ${w.wave} — EMBER STORM` : `WAVE ${w.wave}`);
      if (audio) audio.waveHorn();
    }
  }

  // --- bullets ---
  for (let i = w.bullets.length - 1; i >= 0; i--) {
    const b = w.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
    if (b.life <= 0 || b.x < 0 || b.x > VIEW_W || b.y < 0 || b.y > VIEW_H) w.bullets.splice(i, 1);
  }

  // --- enemies: steer, wobble, collide with the player ---
  for (let i = w.enemies.length - 1; i >= 0; i--) {
    const e = w.enemies[i];
    e.wobble += dt * 3;
    if (e.hitFlash > 0) e.hitFlash -= dt;
    const a = angleTo(e.x, e.y, p.x, p.y);
    let vx = Math.cos(a) * e.speed;
    let vy = Math.sin(a) * e.speed;
    if (e.kind === 'wisp') {
      vx += Math.cos(e.wobble) * 46;
      vy += Math.sin(e.wobble * 1.3) * 46;
    } else if (e.kind === 'bat') {
      const perp = a + Math.PI / 2;
      vx += Math.cos(perp) * Math.sin(e.wobble * 2) * 130;
      vy += Math.sin(perp) * Math.sin(e.wobble * 2) * 130;
    } else if (e.kind === 'mite') {
      vx += Math.cos(e.wobble * 2.4) * 60;
      vy += Math.sin(e.wobble * 2.4) * 60;
    }
    e.x = clamp(e.x + vx * dt, ARENA.x + e.radius, ARENA.x + ARENA.w - e.radius);
    e.y = clamp(e.y + vy * dt, ARENA.y + e.radius, ARENA.y + ARENA.h - e.radius);

    // Bullet hits.
    for (let j = w.bullets.length - 1; j >= 0; j--) {
      const b = w.bullets[j];
      if (dist2(b.x, b.y, e.x, e.y) < (e.radius + 6) * (e.radius + 6)) {
        w.bullets.splice(j, 1);
        e.hp--;
        e.hitFlash = 0.12;
        burst(w, b.x, b.y, COLORS.emberHot, 4, 140);
        if (e.hp <= 0) {
          const brave = dist2(p.x, p.y, e.x, e.y) < SCORING.braveRange * SCORING.braveRange;
          killEnemy(w, e, audio, brave);
          w.enemies.splice(i, 1);
        }
        break;
      }
    }
    if (i >= w.enemies.length) continue;
    // Touching the player hurts.
    if (dist2(e.x, e.y, p.x, p.y) < (e.radius + PLAYER.radius - 4) * (e.radius + PLAYER.radius - 4)) {
      hurtPlayer(w, `Caught by a ${e.kind === 'wisp' ? 'Cinder Wisp' : e.kind === 'bat' ? 'Spark Bat' : e.kind === 'golem' ? 'Ash Golem' : 'Void Mite'}!`, audio);
      if (w.mode !== 'playing') return;
      w.enemies.splice(i, 1);
      burst(w, e.x, e.y, e.kind ? ENEMIES[e.kind].color : '#fff', 10, 200);
    }
  }

  // --- shards drift toward the player when close, and score on pickup ---
  for (let i = w.shards.length - 1; i >= 0; i--) {
    const s = w.shards[i];
    s.t += dt;
    const d2 = dist2(s.x, s.y, p.x, p.y);
    if (d2 < 130 * 130) {
      const a = angleTo(s.x, s.y, p.x, p.y);
      s.x += Math.cos(a) * 320 * dt;
      s.y += Math.sin(a) * 320 * dt;
    } else {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.98;
      s.vy *= 0.98;
    }
    if (d2 < (PLAYER.radius + 12) * (PLAYER.radius + 12)) {
      w.shards.splice(i, 1);
      w.shardsGot++;
      w.score += SCORING.shard * Math.max(1, w.combo);
      if (audio) audio.pickup();
    }
  }

  // --- overdrive pickups ---
  for (let i = w.pickups.length - 1; i >= 0; i--) {
    const u = w.pickups[i];
    u.t += dt;
    if (dist2(u.x, u.y, p.x, p.y) < (PLAYER.radius + 16) * (PLAYER.radius + 16)) {
      w.pickups.splice(i, 1);
      p.overdrive = PLAYER.overdriveSeconds;
      addText(w, p.x, p.y - 34, 'OVERDRIVE!', COLORS.cyan, true);
      if (audio) audio.overdrive();
    } else if (u.t > 9) w.pickups.splice(i, 1);
  }

  // --- particles and floating texts decay ---
  for (let i = w.particles.length - 1; i >= 0; i--) {
    const pt = w.particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.96;
    pt.vy *= 0.96;
    pt.life -= dt;
    if (pt.life <= 0) w.particles.splice(i, 1);
  }
  for (let i = w.texts.length - 1; i >= 0; i--) {
    const t = w.texts[i];
    t.y -= 34 * dt;
    t.life -= dt;
    if (t.life <= 0) w.texts.splice(i, 1);
  }
}
