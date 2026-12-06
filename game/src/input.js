// Keyboard and mouse input: WASD or arrows thrust, Space (or holding the mouse
// button) scans and mines, Enter/Space confirms, P or Esc pauses. A mouse click
// sets an autopilot target the ship steers toward; any thrust key clears it.
import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let target = null;

  function keyOf(event) {
    return event.key.length === 1 ? event.key.toLowerCase() : event.key;
  }

  window.addEventListener('keydown', (event) => {
    if ([' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) event.preventDefault();
    const key = keyOf(event);
    if (!event.repeat) {
      if (key === ' ' || key === 'Enter') actions |= ACTION_CONFIRM;
      if (key === 'p' || key === 'P' || key === 'Escape') actions |= ACTION_PAUSE;
    }
    keys.add(key);
    if (['w', 'a', 's', 'd', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(key)) target = null;
  });
  window.addEventListener('keyup', (event) => keys.delete(keyOf(event)));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scaleX = FIELD.width / rect.width;
    const scaleY = FIELD.height / rect.height;
    target = {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  });

  function direction() {
    let x = 0;
    let y = 0;
    if (keys.has('a') || keys.has('ArrowLeft')) x -= 1;
    if (keys.has('d') || keys.has('ArrowRight')) x += 1;
    if (keys.has('w') || keys.has('ArrowUp')) y -= 1;
    if (keys.has('s') || keys.has('ArrowDown')) y += 1;
    return { x, y };
  }

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  function workHeld() {
    return keys.has(' ');
  }

  function takeTarget() {
    const taken = target;
    return taken;
  }

  function clearTarget() {
    target = null;
  }

  return { direction, takeActions, workHeld, takeTarget, clearTarget };
}
