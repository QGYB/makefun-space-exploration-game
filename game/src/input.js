
const axes = [
  ['KeyA', 'ArrowLeft'], ['KeyD', 'ArrowRight'],
  ['KeyW', 'ArrowUp'], ['KeyS', 'ArrowDown'],
];

export function bindPilot(canvas, onKey, onMap) {
  const held = new Set();
  const controls = new Set([...axes.flat(), 'Space', 'Enter', 'KeyP', 'Escape', 'KeyE', 'KeyB', 'KeyV', 'KeyR',
    'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5']);
  addEventListener('keydown', event => {
    if (!controls.has(event.code) || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target instanceof HTMLButtonElement && (event.code === 'Enter' || event.code === 'Space')) return;
    event.preventDefault();
    held.add(event.code);
    if (!event.repeat) onKey(event.code, event.shiftKey);
  });
  addEventListener('keyup', event => held.delete(event.code));
  addEventListener('blur', () => held.clear());
  canvas.addEventListener('pointerdown', event => onMap(event.clientX, event.clientY));
  return () => {
    const [left, right, up, down] = axes.map(keys => Number(keys.some(key => held.has(key))));
    return { x: right - left, y: down - up, brake: held.has('Space') };
  };
}
