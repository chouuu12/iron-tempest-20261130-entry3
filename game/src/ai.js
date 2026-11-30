// IRON TEMPEST — autopilot: a simple but readable AI that plays either side.
// Used for the attract-mode demo behind the title screen and to stage the
// screenshot scenes by playing the real engine forward. It reads the fight,
// closes distance, attacks in range, blocks sometimes, and fires specials
// and supers when they make sense.
import { METER_MAX } from './engine.js';

function emptyInput() {
  return { left: false, right: false, jump: false, block: false, jab: false, heavy: false, special: false, super: false, pressed: { jab: false, heavy: false, special: false, super: false } };
}

/**
 * Decide one step of input for `me` against `foe`.
 * `brain` is a small persistent object { aggression, patience, nextThink } so
 * the two pilots differ from each other.
 */
export function autopilot(match, me, foe, brain) {
  const out = emptyInput();
  if (match.phase !== 'fight') return out;
  if (me.state === 'hit' || me.state === 'stagger' || me.state === 'ko' || me.state === 'attack') return out;

  const dist = Math.abs(foe.x - me.x);
  const toward = foe.x > me.x;
  const facing = me.facing;
  const inRange = (r) => dist <= r;
  const foeAttacking = foe.state === 'attack' && foe.attack && foe.stateT >= foe.attack.startup - 2;
  const foeClose = dist < 130;

  // Sometimes block an incoming attack — and sometimes parry it by tapping.
  if (foeAttacking && foeClose && Math.random() < brain.caution) {
    out.block = true;
    if (Math.random() < 0.3) out.block = true;
    return out;
  }

  // Super when the Tempest meter is full and the foe is reachable.
  if (me.meter >= METER_MAX && dist < 420 && Math.random() < 0.5) {
    out.pressed.super = true; out.super = true;
    return out;
  }

  // Zoners keep their distance and throw bolts.
  if (me.def.id === 'volta') {
    if (dist < 200) {
      out.left = toward ? false : true;
      out.right = toward ? true : false;
      // Walk away from the foe.
      out.left = foe.x > me.x; out.right = foe.x < me.x;
    } else if (Math.random() < 0.25) {
      out.pressed.special = true; out.special = true;
    } else if (inRange(95) && Math.random() < 0.4) {
      out.pressed.heavy = true; out.heavy = true;
    }
    return out;
  }

  // Grappler: walk in, grab up close, hammer at mid range.
  if (me.def.id === 'bram') {
    if (inRange(66)) {
      if (Math.random() < 0.55) { out.pressed.special = true; out.special = true; }
      else { out.pressed.jab = true; out.jab = true; }
      return out;
    }
    if (inRange(105) && Math.random() < 0.5) { out.pressed.heavy = true; out.heavy = true; return out; }
    out.left = !toward; out.right = toward;
    if (Math.random() < 0.02) { out.jump = true; }
    return out;
  }

  // Rushdown: stay glued to the foe, jab fast, dash in from mid range.
  if (me.def.id === 'kestrel') {
    if (inRange(58)) {
      const r = Math.random();
      if (r < 0.55) { out.pressed.jab = true; out.jab = true; }
      else if (r < 0.85) { out.pressed.heavy = true; out.heavy = true; }
      else { out.pressed.special = true; out.special = true; }
      return out;
    }
    if (dist < 260 && Math.random() < 0.35) { out.pressed.special = true; out.special = true; return out; }
    out.left = !toward; out.right = toward;
    return out;
  }

  // Swordfighter: hold the long spacing, poke and lunge.
  if (inRange(100)) {
    const r = Math.random();
    if (r < 0.5) { out.pressed.jab = true; out.jab = true; }
    else if (r < 0.8) { out.pressed.heavy = true; out.heavy = true; }
    else { out.pressed.special = true; out.special = true; }
    return out;
  }
  if (dist < 300 && Math.random() < 0.2) { out.pressed.special = true; out.special = true; return out; }
  out.left = !toward; out.right = toward;
  if (Math.random() < 0.015) out.jump = true;
  return out;
}

export function makeBrain(caution) {
  return { caution: caution ?? 0.35 };
}
