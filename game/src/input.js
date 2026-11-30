// IRON TEMPEST — keyboard and mouse input.
// P1: A/D move, W jump, S block, F jab, G heavy, H special, T Tempest super.
// P2: arrows move/jump/block, Numpad 1 jab, 2 heavy, 3 special, 0 super
//     (comma / period / slash are alternates for keyboards without a numpad).
// Mouse: title, fighter select, stage select and rematch buttons.
// The live state is edge-triggered: `pressed` is true only on the frame a
// key goes down, so attacks never auto-repeat while a key is held.
const P1_KEYS = {
  KeyA: 'left', KeyD: 'right', KeyW: 'jump', KeyS: 'block',
  KeyF: 'jab', KeyG: 'heavy', KeyH: 'special', KeyT: 'super',
};
const P2_KEYS = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ArrowDown: 'block',
  Numpad1: 'jab', Numpad2: 'heavy', Numpad3: 'special', Numpad0: 'super',
  Comma: 'jab', Period: 'heavy', Slash: 'special', ShiftRight: 'super',
};

export function makeInput() {
  return {
    p1: blankPad(),
    p2: blankPad(),
    mouse: { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 },
    anyKey: false,
  };
}

function blankPad() {
  return {
    held: { left: false, right: false, jump: false, block: false, jab: false, heavy: false, special: false, super: false },
    pressed: { jab: false, heavy: false, special: false, super: false, jump: false },
  };
}

/** Snapshot a pad into the shape the engine reads, then clear its edges. */
export function padSnapshot(pad) {
  const snap = {
    left: pad.held.left, right: pad.held.right, jump: pad.held.jump,
    block: pad.held.block, jab: pad.held.jab, heavy: pad.held.heavy,
    special: pad.held.special, super: pad.held.super,
    pressed: { ...pad.pressed },
  };
  pad.pressed = { jab: false, heavy: false, special: false, super: false, jump: false };
  return snap;
}

export function attachKeyboard(input, onAnyKey) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    const p1 = P1_KEYS[e.code];
    const p2 = P2_KEYS[e.code];
    if (p1) {
      if (!input.p1.held[p1]) input.p1.pressed[p1] = true;
      input.p1.held[p1] = true;
    }
    if (p2) {
      if (!input.p2.held[p2]) input.p2.pressed[p2] = true;
      input.p2.held[p2] = true;
    }
    if (e.code === 'Enter' || e.code === 'Space') input.anyKey = true;
    if (onAnyKey) onAnyKey(e.code);
  });
  window.addEventListener('keyup', (e) => {
    const p1 = P1_KEYS[e.code];
    const p2 = P2_KEYS[e.code];
    if (p1) input.p1.held[p1] = false;
    if (p2) input.p2.held[p2] = false;
  });
  window.addEventListener('blur', () => {
    input.p1.held = blankPad().held;
    input.p2.held = blankPad().held;
  });
}

export function attachMouse(input, canvas) {
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - r.left) / r.width) * 1280;
    input.mouse.y = ((e.clientY - r.top) / r.height) * 720;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = ((e.clientX - r.left) / r.width) * 1280;
    input.mouse.y = ((e.clientY - r.top) / r.height) * 720;
    input.mouse.clicked = true;
    input.mouse.clickX = input.mouse.x;
    input.mouse.clickY = input.mouse.y;
  });
}

export function consumeClick(input) {
  const c = input.mouse.clicked;
  input.mouse.clicked = false;
  return c;
}
