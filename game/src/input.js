// EMBER CANYON POST — keyboard + mouse. One job: turn hands into the sim's
// input shape {roll, pitch, throttle, drop, divert} plus discrete actions.
export function createInput(canvas, onAction) {
  const keys = new Set();
  const mouse = { x: 0.5, y: 0.5, active: false, wheel: 0 };
  const press = (a) => onAction(a);

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    if (e.repeat) return;
    keys.add(k);
    if (k === ' ') press('drop');
    else if (k === 'x') press('divert');
    else if (k === 'p' || k === 'escape') press('pause');
    else if (k === 'r') press('restart');
    else if (k === 't') press('assist');
    else if (k === 'enter') press('enter');
    else if (k === '-' || k === '_') press('fuelDown');
    else if (k === '=' || k === '+') press('fuelUp');
    else if (['1', '2', '3', '4'].includes(k)) press('digit' + k);
    else if (k === 'arrowup' || k === 'arrowdown') press(k === 'arrowup' ? 'up' : 'down');
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) / r.width; mouse.y = (e.clientY - r.top) / r.height; mouse.active = true;
  });
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    press({ click: [(e.clientX - r.left) / r.width * 1280, (e.clientY - r.top) / r.height * 720] });
  });
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); mouse.wheel += e.deltaY < 0 ? 0.35 : -0.35; }, { passive: false });

  return {
    // Continuous flight input. Keys win; mouse position steers when no key is held.
    flight() {
      let roll = 0, pitch = 0, throttle = 0;
      if (keys.has('arrowleft') || keys.has('a')) roll -= 1;
      if (keys.has('arrowright') || keys.has('d')) roll += 1;
      if (keys.has('arrowup') || keys.has('w')) pitch += 1;
      if (keys.has('arrowdown') || keys.has('s')) pitch -= 1;
      if (keys.has('shift')) throttle += 1;
      if (keys.has('control')) throttle -= 1;
      if (!roll && !pitch && mouse.active) {
        roll = Math.max(-1, Math.min(1, (mouse.x - 0.5) * 2.6));
        pitch = Math.max(-1, Math.min(1, (0.52 - mouse.y) * 2.4));
        if (Math.abs(roll) < 0.08) roll = 0;
        if (Math.abs(pitch) < 0.08) pitch = 0;
      }
      throttle += mouse.wheel; mouse.wheel *= 0.6;
      return { roll, pitch, throttle: Math.max(-1, Math.min(1, throttle)), drop: false, divert: false };
    },
  };
}
