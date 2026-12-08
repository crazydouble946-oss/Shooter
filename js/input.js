const Input = { keys: {}, dx: 0, locked: false, mouse: false, rclick: false, onLockChange: null };
addEventListener('keydown', e => {
  Input.keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { Input.keys[e.code] = false; });
addEventListener('blur', () => { Input.keys = {}; Input.mouse = false; });
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('mousemove', e => { if (Input.locked) Input.dx += e.movementX; });
document.addEventListener('mousedown', e => {
  if (!Input.locked) return;
  if (e.button === 0) Input.mouse = true; else if (e.button === 2) Input.rclick = true;
});
document.addEventListener('mouseup', e => { if (e.button === 0) Input.mouse = false; });
document.addEventListener('pointerlockchange', () => {
  Input.locked = document.pointerLockElement === document.getElementById('screen');
  Input.dx = 0; Input.mouse = false; Input.rclick = false;
  if (Input.onLockChange) Input.onLockChange(Input.locked);
});
