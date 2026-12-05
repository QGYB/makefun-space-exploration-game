const held = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
const actions = new Set(['Enter', 'KeyP', 'KeyE', 'KeyC', 'KeyR', 'KeyM', 'BracketLeft', 'BracketRight']);

export function bindFlightInput(canvas, act, point, scroll) {
  const keys = new Set();
  window.addEventListener('keydown', event => {
    if (!held.has(event.code) && !actions.has(event.code)) return;
    event.preventDefault();
    if (held.has(event.code)) keys.add(event.code);
    if (!event.repeat && actions.has(event.code)) act(event.code);
  });
  window.addEventListener('keyup', event => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());
  canvas.addEventListener('pointerdown', event => {
    const box = canvas.getBoundingClientRect();
    point((event.clientX - box.left) * canvas.width / box.width, (event.clientY - box.top) * canvas.height / box.height);
  });
  canvas.addEventListener('wheel', event => {
    const box = canvas.getBoundingClientRect();
    if ((event.clientX - box.left) * canvas.width / box.width < 940) return;
    event.preventDefault();
    scroll(Math.sign(event.deltaY));
  }, { passive: false });
  return keys;
}
