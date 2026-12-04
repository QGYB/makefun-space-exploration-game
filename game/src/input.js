const KEYS = {
  left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'],
  up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'],
};

export function bindInput(canvas, onAction) {
  const pressed = new Set();
  const recognized = new Set([...Object.values(KEYS).flat(), 'Space', 'KeyE', 'Escape', 'KeyP', 'Enter']);
  window.addEventListener('keydown', (event) => {
    if (!recognized.has(event.code) || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.target instanceof HTMLButtonElement && ['Enter', 'Space'].includes(event.code)) return;
    event.preventDefault();
    pressed.add(event.code);
    if (!event.repeat) onAction(event.code);
  });
  window.addEventListener('keyup', (event) => pressed.delete(event.code));
  window.addEventListener('blur', () => pressed.clear());
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    const box = canvas.getBoundingClientRect();
    onAction('plot', {
      x: (event.clientX - box.left) * canvas.width / box.width,
      y: (event.clientY - box.top) * canvas.height / box.height,
    });
  });
  const held = (direction) => Number(KEYS[direction].some((key) => pressed.has(key)));
  return () => ({
    x: held('right') - held('left'), y: held('down') - held('up'),
    brake: pressed.has('Space'), scan: pressed.has('KeyE'),
  });
}
