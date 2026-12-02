// Mouse + keyboard input for Willowdale. Clicks are translated into garden
// coordinates and handed to main.js; keys select tools, move Mabel and act.
import { VIEW } from './config.js';

export function makeInput(canvas, handlers) {
  const input = {
    mouse: { x: 0, y: 0, down: false },
    keys: new Set(),
  };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = VIEW.width / rect.width;
    const scaleY = VIEW.height / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    if (handlers.onHover) handlers.onHover(p.x, p.y);
  });
  canvas.addEventListener('pointerdown', (event) => {
    const p = toLogical(event);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = true;
    if (handlers.onClick) handlers.onClick(p.x, p.y, event.button);
  });
  window.addEventListener('pointerup', () => { input.mouse.down = false; });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.keys.add(event.key.toLowerCase());
    if (handlers.onKey) handlers.onKey(event.key.toLowerCase(), event);
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.key.toLowerCase());
  });

  return input;
}
