// Ember Nova — keyboard + mouse. One clear job: turn raw DOM events into
// the questions the game asks every frame (held keys, aim point, clicks).
import { KEYS } from './config.js';

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  const mouse = { x: 640, y: 360, down: false, clicked: false };

  function toGame(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * canvas.width,
      y: ((e.clientY - r.top) / r.height) * canvas.height,
    };
  }

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toGame(e);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });

  function axis(neg, pos) {
    let v = 0;
    for (const c of KEYS[neg]) if (keys.has(c)) v -= 1;
    for (const c of KEYS[pos]) if (keys.has(c)) v += 1;
    return v;
  }

  return {
    mouse,
    moveX() { return axis('left', 'right'); },
    moveY() { return axis('up', 'down'); },
    firing() { return mouse.down || keys.has('Space'); },
    wasPressed(code) { return pressed.has(code); },
    endFrame() { pressed.clear(); mouse.clicked = false; },
  };
}
