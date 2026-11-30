// IRON TEMPEST — screenshot scenes behind ?shot=fight|select|parry|ko.
// Each scene is staged by playing the real engine forward from a fresh
// match with the autopilot (or a short scripted input plan), so the frame
// the browser captures is a real render of the game's own code and rules —
// never a mock-up. The same seed always gives the same frame.
import { FIGHTERS, STAGES } from './config.js';
import { makeMatch, resetRound, setBanner, stepMatch } from './engine.js';
import { autopilot, makeBrain } from './ai.js';

function runAi(match, seconds, brain1, brain2) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i += 1) {
    if (match.phase === 'matchEnd') break;
    stepMatch(match, autopilot(match, match.p1, match.p2, brain1), autopilot(match, match.p2, match.p1, brain2));
  }
}

function emptyInput() {
  return { left: false, right: false, jump: false, block: false, jab: false, heavy: false, special: false, super: false, pressed: { jab: false, heavy: false, special: false, super: false } };
}

function press(input, key) {
  input[key] = true;
  input.pressed[key] = true;
  return input;
}

/**
 * Stage a scene. Returns { screen, match, select } for main.js to draw:
 *  - 'fight': mid-bout on the Foundry floor, sparks flying.
 *  - 'select': the fighter + stage select screen.
 *  - 'parry': Kestrel parries Bram's hammer on the Rain Gantry.
 *  - 'ko': Volta's bolt finishes Kestrel on the Foundry floor.
 */
export function stageShot(name) {
  if (name === 'select') {
    return {
      screen: 'select',
      match: null,
      select: { p1: 2, p2: 1, stage: 1, p1Locked: true, p2Locked: true },
    };
  }
  if (name === 'parry') {
    const match = makeMatch('bram', 'kestrel', 'gantry');
    resetRound(match);
    // Walk them together, then Bram swings his hammer while Kestrel taps block.
    runAi(match, 2.2, makeBrain(0.1), makeBrain(0.1));
    match.p1.x = match.p2.x - 150;
    match.p1.facing = 1; match.p2.facing = -1;
    match.p1.y = 600; match.p2.y = 600;
    match.p1.hp = 96; match.p2.hp = 88;
    match.p1.meter = 55; match.p2.meter = 70;
    // Bram heavy: 15 startup frames. Kestrel presses block 4 frames before impact.
    for (let i = 0; i < 40; i += 1) {
      const in1 = emptyInput();
      const in2 = emptyInput();
      if (i === 0) press(in1, 'heavy');
      if (i === 11) in2.block = true;
      if (i >= 11 && i < 20) in2.block = true;
      stepMatch(match, in1, in2);
      if (match.p1.state === 'stagger') break;
    }
    // Let the parry flash and banner read for a few frames.
    for (let i = 0; i < 6; i += 1) stepMatch(match, emptyInput(), emptyInput());
    match.phase = 'fight';
    match.p1.flash = 0; match.p2.flash = 0;
    return { screen: 'fight', match, select: null };
  }
  if (name === 'ko') {
    const match = makeMatch('volta', 'kestrel', 'foundry');
    resetRound(match);
    runAi(match, 3.0, makeBrain(0.4), makeBrain(0.2));
    match.p2.hp = 6; // Kestrel one bolt from defeat.
    match.p1.x = 380; match.p2.x = 900;
    match.p1.facing = 1; match.p2.facing = -1;
    match.p1.meter = 100; match.p2.meter = 40;
    // Volta fires a bolt point-blank; it crosses and lands the K.O.
    // Keep pressing special until the bolt is actually in the air (Volta
    // may be mid-move when the scene starts), then let it fly.
    for (let i = 0; i < 240; i += 1) {
      const in1 = emptyInput();
      if (match.projectiles.length === 0 && match.p1.state !== 'attack') press(in1, 'special');
      stepMatch(match, in1, emptyInput());
      if (match.phase === 'roundEnd') break;
    }
    for (let i = 0; i < 25; i += 1) stepMatch(match, emptyInput(), emptyInput());
    match.p2.flash = 0; // the fallen fighter in their own colours, not hit-flash white
    return { screen: 'fight', match, select: null };
  }
  // Default: 'fight' — Bram vs Seren, mid-bout on the Foundry floor.
  // Retry shorter runs if the bout already ended (a K.O. leaves a body
  // on the floor — not the mid-fight frame this shot wants).
  let match = null;
  for (const seconds of [6.5, 4.0, 2.5]) {
    const m = makeMatch('bram', 'seren', 'foundry');
    resetRound(m);
    runAi(m, seconds, makeBrain(0.45), makeBrain(0.35));
    match = m;
    if (m.phase === 'fight' && m.p1.hp > 0 && m.p2.hp > 0) break;
  }
  // Centre the bout in front of the furnace and freeze a mid-exchange frame:
  // both fighters mid-swing, sparks still in the air.
  match.p1.x = 500; match.p2.x = 640;
  match.p1.facing = 1; match.p2.facing = -1;
  for (let i = 0; i < 15; i += 1) {
    const in1 = emptyInput();
    const in2 = emptyInput();
    if (i === 0) { press(in1, 'jab'); press(in2, 'heavy'); }
    stepMatch(match, in1, in2);
  }
  match.phase = 'fight';
  // Freeze the frame clean: no white hit-flash, no stale damage numbers.
  match.p1.flash = 0; match.p2.flash = 0;
  match.floaters = [];
  return { screen: 'fight', match, select: null };
}
