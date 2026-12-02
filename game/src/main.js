// Ember Nova — boot and loop. One clear job: own the canvas, the frame loop
// and the transitions between title, play and game over. Game rules live in
// world.js; pixels live in render.js; staged scenes live in shots.js.
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, startGame, updateWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const input = createInput(canvas);
const audio = createAudio();
const world = createWorld();
window.__emberNova = { world };

let paused = false;
let last = performance.now();
let announced = '';

function announce(text) {
  if (text !== announced) {
    announced = text;
    statusEl.textContent = text;
  }
}

// Staged screenshot scenes: ?shot=cover|action|overdrive|over renders one
// frozen tableau from the game's own state, for the maker's screenshots.
const shot = new URLSearchParams(window.location.search).get('shot');
if (shot) {
  stageShot(world, shot);
  // Aim the staged moth up-right, away from its own body, so the reticle
  // and the bullet streams read clearly in the screenshot.
  input.mouse.x = 920;
  input.mouse.y = 250;
  world.player.angle = Math.atan2(250 - world.player.y, 920 - world.player.x);
  document.title = `Ember Nova — ${shot}`;
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  if (world.mode === 'title') {
    world.time += dt;
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.mouse.clicked) {
      audio.unlock();
      startGame(world);
    }
  } else if (world.mode === 'playing') {
    if (input.wasPressed('KeyP')) paused = !paused;
    if (input.wasPressed('KeyM')) audio.toggleMute();
    if (!paused) updateWorld(world, input, dt, audio);
    announce(`Score ${world.score}. Wave ${world.wave}. Lives ${world.lives}.`);
  } else if (world.mode === 'over') {
    world.time += dt;
    if (input.wasPressed('KeyR') || input.mouse.clicked) {
      audio.unlock();
      startGame(world);
    }
  }

  draw(ctx, world, input);
  if (paused && world.mode === 'playing') {
    ctx.fillStyle = 'rgba(7, 3, 15, 0.6)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#fff7e8';
    ctx.font = '900 56px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED — press P to resume', canvas.width / 2, canvas.height / 2);
  }
  input.endFrame();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
