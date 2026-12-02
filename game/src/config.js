// Ember Nova — tuning and identity. One clear job: every number the game
// balances on, in one place, so a wave can be retuned without touching logic.
export const GAME_TITLE = 'EMBER NOVA';
export const GAME_SUBTITLE = 'a tiny moth against the dying of the light';
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const ARENA = { x: 24, y: 96, w: 1232, h: 600 };

export const PLAYER = {
  radius: 16,
  speed: 340,
  fireInterval: 0.16,
  bulletSpeed: 720,
  maxLives: 3,
  invulnSeconds: 2.0,
  overdriveSeconds: 8,
};

export const SCORING = {
  wisp: 50,
  bat: 80,
  golem: 200,
  mite: 30,
  shard: 25,
  braveBonus: 100,
  braveRange: 170,
  waveClear: 250,
  maxCombo: 8,
  comboWindow: 2.5,
};

export const ENEMIES = {
  wisp: { radius: 18, hp: 1, speed: 78, score: 50, color: '#b388ff' },
  bat: { radius: 14, hp: 1, speed: 185, score: 80, color: '#ff5d8f' },
  golem: { radius: 30, hp: 5, speed: 42, score: 200, color: '#ff9e4f' },
  mite: { radius: 9, hp: 1, speed: 235, score: 30, color: '#7ef0d4' },
};

// Wave table: how each wave is composed. Count grows, mix shifts toward
// faster, tougher foes; every 5th wave is a golem-heavy "ember storm".
export function waveComposition(wave) {
  const n = 6 + wave * 3;
  const comp = { wisp: 0, bat: 0, golem: 0, mite: 0 };
  comp.wisp = Math.max(2, Math.round(n * 0.5));
  comp.bat = wave >= 2 ? Math.round(n * 0.25) : 0;
  comp.mite = wave >= 3 ? Math.round(n * 0.2) : 0;
  comp.golem = wave % 5 === 0 ? 2 + Math.floor(wave / 5) : wave >= 4 ? 1 : 0;
  return comp;
}

export const COLORS = {
  bgTop: '#150a2e',
  bgBottom: '#07030f',
  arenaLine: 'rgba(150, 120, 255, 0.35)',
  ember: '#ffb347',
  emberHot: '#ffdd66',
  cyan: '#7ef0d4',
  magenta: '#ff5d8f',
  violet: '#b388ff',
  white: '#fff7e8',
  dim: '#a89cc9',
};

export const KEYS = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
};
