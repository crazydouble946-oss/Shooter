const Input = { keys: {}, dx: 0, locked: false, onLockChange: null };
addEventListener('keydown', e => {
  Input.keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { Input.keys[e.code] = false; });
addEventListener('blur', () => { Input.keys = {}; });
document.addEventListener('mousemove', e => { if (Input.locked) Input.dx += e.movementX; });
document.addEventListener('pointerlockchange', () => {
  Input.locked = document.pointerLockElement === document.getElementById('screen');
  Input.dx = 0;
  if (Input.onLockChange) Input.onLockChange(Input.locked);
});
