// Ember Nova — drawing. One clear job: turn world state into pixels on the
// canvas, including the HUD, the title screen and the game-over screen.
// Nothing here changes the world; it only reads it.
import { ARENA, COLORS, ENEMIES, GAME_SUBTITLE, GAME_TITLE, PLAYER, VIEW_H, VIEW_W } from './config.js';
import { makeRng, range } from './random.js';

const stars = [];
{
  const rng = makeRng(77);
  for (let i = 0; i < 130; i++) {
    stars.push({ x: range(rng, 0, VIEW_W), y: range(rng, 0, VIEW_H), r: range(rng, 0.6, 2.2), tw: range(rng, 0, 6.28) });
  }
}

function heart(ctx, x, y, s, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 16, s / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-11, -4, -6, -12, 0, -6);
  ctx.bezierCurveTo(6, -12, 11, -4, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff5d7a' : 'rgba(255,93,122,0.22)';
  ctx.fill();
  ctx.strokeStyle = filled ? '#ffd166' : 'rgba(255,93,122,0.5)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawMoth(ctx, p, time) {
  const flap = Math.sin(time * 14) * 0.55;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  // Wings.
  ctx.fillStyle = 'rgba(255, 179, 71, 0.85)';
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.rotate(side * (0.5 + flap * 0.4));
    ctx.beginPath();
    ctx.ellipse(-4, side * 13, 15, 8, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Glow.
  ctx.shadowColor = COLORS.ember;
  ctx.shadowBlur = 18;
  ctx.fillStyle = COLORS.emberHot;
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  // Eyes + antennae.
  ctx.fillStyle = '#2a1600';
  ctx.beginPath();
  ctx.arc(9, -3.5, 2.2, 0, Math.PI * 2);
  ctx.arc(9, 3.5, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = COLORS.ember;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(10, -4);
  ctx.quadraticCurveTo(18, -10, 22, -8);
  ctx.moveTo(10, 4);
  ctx.quadraticCurveTo(18, 10, 22, 8);
  ctx.stroke();
  ctx.restore();
}

function drawEnemy(ctx, e, time) {
  const def = ENEMIES[e.kind];
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.shadowColor = def.color;
  ctx.shadowBlur = e.hitFlash > 0 ? 26 : 12;
  ctx.fillStyle = e.hitFlash > 0 ? '#ffffff' : def.color;
  ctx.strokeStyle = def.color;
  if (e.kind === 'wisp') {
    // A drifting ghost-flame with two eyes.
    const wob = Math.sin(time * 5 + e.wobble) * 3;
    ctx.beginPath();
    ctx.moveTo(0, -e.radius);
    ctx.quadraticCurveTo(e.radius, -e.radius * 0.6, e.radius * 0.8, e.radius * 0.4);
    ctx.quadraticCurveTo(e.radius * 0.4 + wob, e.radius, 0, e.radius * 0.7);
    ctx.quadraticCurveTo(-e.radius * 0.4 + wob, e.radius, -e.radius * 0.8, e.radius * 0.4);
    ctx.quadraticCurveTo(-e.radius, -e.radius * 0.6, 0, -e.radius);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#1c0b33';
    ctx.beginPath();
    ctx.arc(-6, -4, 3, 0, Math.PI * 2);
    ctx.arc(6, -4, 3, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'bat') {
    const flap = Math.sin(time * 18 + e.wobble) * 0.5;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(10, 8);
    ctx.lineTo(0, 4);
    ctx.lineTo(-10, 8);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6, 0);
    ctx.lineTo(-20, -8 - flap * 10);
    ctx.lineTo(-14, 6);
    ctx.closePath();
    ctx.moveTo(6, 0);
    ctx.lineTo(20, -8 - flap * 10);
    ctx.lineTo(14, 6);
    ctx.closePath();
    ctx.fill();
  } else if (e.kind === 'golem') {
    // Rocky hexagon, cracked and ember-lit, with a health ring.
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + time * 0.2;
      const r = e.radius * (i % 2 === 0 ? 1 : 0.88);
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-10, -6);
    ctx.lineTo(0, 2);
    ctx.lineTo(8, -8);
    ctx.stroke();
    ctx.fillStyle = '#2a1600';
    ctx.beginPath();
    ctx.arc(-8, -8, 3, 0, Math.PI * 2);
    ctx.arc(8, -8, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, e.radius + 6, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * e.hp) / 5);
    ctx.stroke();
  } else {
    // mite: small spiky urchin.
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + e.wobble;
      const r = e.radius * (i % 2 === 0 ? 1.5 : 1);
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawHud(ctx, w) {
  // Top bar.
  ctx.fillStyle = 'rgba(8, 4, 20, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, 84);
  ctx.strokeStyle = 'rgba(150, 120, 255, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 84);
  ctx.lineTo(VIEW_W, 84);
  ctx.stroke();

  // Wave, top-left.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.cyan;
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(`WAVE ${w.wave}`, 28, 34);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText(`${w.enemies.length + w.spawnQueue.length} foes left`, 28, 62);

  // Score, top-centre, big.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.white;
  ctx.font = '800 46px system-ui, sans-serif';
  ctx.fillText(String(w.score).padStart(6, '0'), VIEW_W / 2, 36);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('S C O R E', VIEW_W / 2, 68);

  // Lives, top-right, as hearts.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dim;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('LIVES', VIEW_W - 28, 18);
  for (let i = 0; i < PLAYER.maxLives; i++) {
    heart(ctx, VIEW_W - 44 - i * 40, 44, 30, i < w.lives);
  }

  // Combo meter under the score.
  if (w.combo > 1) {
    const frac = w.comboTimer / 2.5;
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.emberHot;
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText(`COMBO x${w.combo}`, VIEW_W / 2, 104);
    ctx.fillStyle = 'rgba(255, 221, 102, 0.25)';
    ctx.fillRect(VIEW_W / 2 - 70, 116, 140, 6);
    ctx.fillStyle = COLORS.emberHot;
    ctx.fillRect(VIEW_W / 2 - 70, 116, 140 * frac, 6);
  }

  // Overdrive bar, tucked under the combo meter so it never crowds the
  // arena floor or the bottom edge of the frame.
  if (w.player.overdrive > 0) {
    const frac = w.player.overdrive / PLAYER.overdriveSeconds;
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.cyan;
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillText('OVERDRIVE', VIEW_W / 2, 146);
    ctx.fillStyle = 'rgba(126, 240, 212, 0.25)';
    ctx.fillRect(VIEW_W / 2 - 110, 156, 220, 7);
    ctx.fillStyle = COLORS.cyan;
    ctx.fillRect(VIEW_W / 2 - 110, 156, 220 * frac, 7);
  }
}

function drawTitle(ctx, w) {
  ctx.fillStyle = 'rgba(7, 3, 15, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.emberHot;
  ctx.shadowColor = COLORS.ember;
  ctx.shadowBlur = 30;
  ctx.font = '900 92px system-ui, sans-serif';
  ctx.fillText(GAME_TITLE, VIEW_W / 2, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.white;
  ctx.font = '600 24px system-ui, sans-serif';
  ctx.fillText(GAME_SUBTITLE, VIEW_W / 2, 262);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText('WASD / arrows to fly  •  mouse to aim  •  hold click or SPACE to shoot', VIEW_W / 2, 340);
  ctx.fillText('Catch ember shards. Chain kills for COMBO. Close kills pay BRAVE bonus.', VIEW_W / 2, 372);
  ctx.fillText('Survive the waves — 3 lives, no mercy, instant restarts.', VIEW_W / 2, 404);
  ctx.fillStyle = COLORS.cyan;
  ctx.font = '800 30px system-ui, sans-serif';
  const blink = 0.7 + Math.sin(w.time * 4) * 0.3;
  ctx.globalAlpha = blink;
  ctx.fillText('CLICK OR PRESS ENTER TO START', VIEW_W / 2, 480);
  ctx.globalAlpha = 1;
  if (w.best > 0) {
    ctx.fillStyle = COLORS.dim;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText(`BEST SCORE  ${w.best}`, VIEW_W / 2, 530);
  }
  ctx.fillStyle = COLORS.dim;
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText('P pause   •   M mute   •   an original game: art, code, sound and music made for Ember Nova', VIEW_W / 2, 660);
}

function drawGameOver(ctx, w) {
  ctx.fillStyle = 'rgba(10, 2, 8, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d7a';
  ctx.shadowColor = '#ff5d7a';
  ctx.shadowBlur = 28;
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.fillText('GAME OVER', VIEW_W / 2, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.white;
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText(w.deathCause || 'The light went out.', VIEW_W / 2, 248);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW_W / 2, 310);
  ctx.fillStyle = COLORS.emberHot;
  ctx.font = '900 72px system-ui, sans-serif';
  ctx.fillText(String(w.score), VIEW_W / 2, 380);
  ctx.fillStyle = COLORS.white;
  ctx.font = '700 24px system-ui, sans-serif';
  ctx.fillText(`WAVE ${w.wave}  •  ${w.kills} FOES DOWN  •  ${w.shardsGot} SHARDS  •  BEST ${w.best}`, VIEW_W / 2, 448);
  ctx.fillStyle = COLORS.cyan;
  ctx.font = '800 28px system-ui, sans-serif';
  const blink = 0.7 + Math.sin(w.time * 4) * 0.3;
  ctx.globalAlpha = blink;
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', VIEW_W / 2, 520);
  ctx.globalAlpha = 1;
}

export function draw(ctx, w, input) {
  ctx.save();
  if (w.shake > 0) {
    ctx.translate((Math.random() - 0.5) * w.shake, (Math.random() - 0.5) * w.shake);
  }
  // Background.
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, COLORS.bgTop);
  g.addColorStop(1, COLORS.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(-20, -20, VIEW_W + 40, VIEW_H + 40);
  for (const s of stars) {
    const a = 0.35 + Math.abs(Math.sin(w.time * 0.8 + s.tw)) * 0.65;
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfc4f5';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Arena.
  ctx.strokeStyle = COLORS.arenaLine;
  ctx.lineWidth = 2;
  ctx.strokeRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  ctx.fillStyle = 'rgba(150, 120, 255, 0.05)';
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);

  // Shards.
  for (const s of w.shards) {
    const bob = Math.sin(s.t * 4) * 2;
    ctx.save();
    ctx.translate(s.x, s.y + bob);
    ctx.rotate(Math.PI / 4);
    ctx.shadowColor = COLORS.ember;
    ctx.shadowBlur = 10;
    ctx.fillStyle = COLORS.emberHot;
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
  }

  // Overdrive pickups.
  for (const u of w.pickups) {
    const pulse = 1 + Math.sin(u.t * 6) * 0.15;
    ctx.save();
    ctx.translate(u.x, u.y);
    ctx.scale(pulse, pulse);
    ctx.shadowColor = COLORS.cyan;
    ctx.shadowBlur = 16;
    ctx.fillStyle = COLORS.cyan;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#06332b';
    ctx.font = '900 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⚡', 0, 1);
    ctx.restore();
  }

  // Enemies, bullets, player, particles, texts.
  for (const e of w.enemies) drawEnemy(ctx, e, w.time);
  ctx.lineCap = 'round';
  for (const b of w.bullets) {
    ctx.strokeStyle = COLORS.emberHot;
    ctx.shadowColor = COLORS.ember;
    ctx.shadowBlur = 8;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.016, b.y - b.vy * 0.016);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.shadowBlur = 0;
  if (w.mode !== 'over') {
    const blink = w.player.invuln > 0 && Math.floor(w.time * 12) % 2 === 0;
    if (!blink) drawMoth(ctx, w.player, w.time);
  }
  for (const pt of w.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const t of w.texts) {
    ctx.globalAlpha = Math.min(1, t.life);
    ctx.fillStyle = t.color;
    ctx.font = t.big ? '800 26px system-ui, sans-serif' : '700 19px system-ui, sans-serif';
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;

  // Aim reticle.
  if (w.mode === 'playing' && input) {
    ctx.strokeStyle = 'rgba(255, 247, 232, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(input.mouse.x, input.mouse.y, 12, 0, Math.PI * 2);
    ctx.moveTo(input.mouse.x - 18, input.mouse.y);
    ctx.lineTo(input.mouse.x - 7, input.mouse.y);
    ctx.moveTo(input.mouse.x + 7, input.mouse.y);
    ctx.lineTo(input.mouse.x + 18, input.mouse.y);
    ctx.moveTo(input.mouse.x, input.mouse.y - 18);
    ctx.lineTo(input.mouse.x, input.mouse.y - 7);
    ctx.moveTo(input.mouse.x, input.mouse.y + 7);
    ctx.lineTo(input.mouse.x, input.mouse.y + 18);
    ctx.stroke();
  }

  // Wave banner.
  if (w.bannerTimer > 0 && w.mode === 'playing') {
    ctx.globalAlpha = Math.min(1, w.bannerTimer);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.white;
    ctx.shadowColor = COLORS.violet;
    ctx.shadowBlur = 18;
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillText(w.banner, VIEW_W / 2, VIEW_H / 2 - 120);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  drawHud(ctx, w);
  if (w.mode === 'title') drawTitle(ctx, w);
  if (w.mode === 'over') drawGameOver(ctx, w);
  ctx.restore();
}
