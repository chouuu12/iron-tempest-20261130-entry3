// IRON TEMPEST — fight engine: physics, attacks, blocks, parries, the Tempest
// meter, projectiles, rounds and the timer. Pure simulation, no drawing here,
// so the same code drives live play, the attract-mode demo and screenshots.
import { ARENA_LEFT, ARENA_RIGHT, FIGHTERS, GROUND_Y, ROUNDS_TO_WIN, ROUND_TIME, STAGES, STEP } from './config.js';

export const PARRY_WINDOW = 8;      // frames after pressing block that a parry counts
export const PARRY_STAGGER = 34;    // frames the attacker is frozen after being parried
export const METER_MAX = 100;
export const GRAVITY = 0.55;

let particleId = 0;

/** A fresh fighter state for `def` (a FIGHTERS entry) on `side` (-1 left, 1 right). */
export function makeFighter(def, side, x) {
  return {
    def, side, x, y: GROUND_Y, vx: 0, vy: 0,
    facing: side === -1 ? 1 : -1,
    hp: def.hp, maxHp: def.hp, meter: 0,
    roundsWon: 0,
    state: 'idle', stateT: 0,
    attack: null, attackHasHit: false,
    blocking: false, blockPressedAt: -999,
    hitstun: 0, stagger: 0, ko: false,
    walkPhase: 0, flash: 0, parryFlash: 0,
    superFlash: 0, dashLeft: 0,
  };
}

/** A fresh match: two fighter ids, a stage id. */
export function makeMatch(p1Id, p2Id, stageId) {
  const p1 = makeFighter(FIGHTERS.find((f) => f.id === p1Id), -1, 420);
  const p2 = makeFighter(FIGHTERS.find((f) => f.id === p2Id), 1, 860);
  return {
    p1, p2,
    stage: STAGES.find((s) => s.id === stageId) ?? STAGES[0],
    round: 1, timer: ROUND_TIME, timerTick: 0,
    phase: 'intro', phaseT: 0,
    winner: null, matchWinner: null,
    projectiles: [], particles: [], floaters: [],
    hitstop: 0, shake: 0, shakeMag: 0,
    lightning: 0, lightningT: 0,
    banner: '', bannerSub: '', bannerT: 0,
    time: 0, rainSeed: 0,
  };
}

export function resetRound(match) {
  const { p1, p2 } = match;
  for (const [f, x, side] of [[p1, 420, -1], [p2, 860, 1]]) {
    f.x = x; f.y = GROUND_Y; f.vx = 0; f.vy = 0;
    f.facing = side === -1 ? 1 : -1;
    f.hp = f.def.hp; f.state = 'idle'; f.stateT = 0;
    f.attack = null; f.hitstun = 0; f.stagger = 0; f.ko = false;
    f.blocking = false;
  }
  match.timer = ROUND_TIME;
  match.projectiles = [];
  match.phase = 'intro'; match.phaseT = 0;
  match.winner = null;
  setBanner(match, `ROUND ${match.round}`, 'First to two rounds takes the match', 75);
}

export function setBanner(match, text, sub, frames) {
  match.banner = text; match.bannerSub = sub || ''; match.bannerT = frames;
}

function spawnSparks(match, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = (Math.PI * 2 * i) / count + Math.random() * 0.6;
    const v = speed * (0.4 + Math.random() * 0.8);
    match.particles.push({
      id: particleId++, kind: 'spark', x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5,
      life: 14 + Math.random() * 14, maxLife: 28, color, size: 2 + Math.random() * 3,
    });
  }
}

function spawnRing(match, x, y, color) {
  match.particles.push({ id: particleId++, kind: 'ring', x, y, vx: 0, vy: 0, life: 22, maxLife: 22, color, size: 8 });
}

function addFloater(match, x, y, text, color) {
  match.floaters.push({ x, y, text, color, life: 45, maxLife: 45 });
}

function startAttack(f, move) {
  f.state = 'attack'; f.stateT = 0; f.attack = move; f.attackHasHit = false;
  if (move.kind === 'dash' || move.kind === 'lunge') f.dashLeft = 14;
}

function tryHit(match, attacker, defender, mv) {
  if (attacker.attackHasHit) return;
  const dir = attacker.facing;
  const reach = mv.range;
  const front = attacker.x + dir * (attacker.def.width / 2);
  const dFront = defender.x - dir * (defender.def.width / 2);
  const gap = (dFront - front) * dir;
  const verticalOk = defender.y > GROUND_Y - 120 || mv.kind === 'cleave' || mv.kind === 'quake';
  if (gap > reach || gap < -defender.def.width) return;
  if (!verticalOk) return;
  attacker.attackHasHit = true;
  landHit(match, attacker, defender, mv);
}

/** Resolve one landed blow: parry, block, grab or clean hit. */
function landHit(match, attacker, defender, mv) {
  const blocked = defender.blocking && defender.state !== 'attack' && mv.kind !== 'grab';
  // Parry is measured in frames: blockPressedAt stores the match time in
  // seconds; a block pressed within PARRY_WINDOW frames of the hit parries.
  const framesSinceBlock = (match.time - defender.blockPressedAt) * 60;
  const isParry = blocked && framesSinceBlock >= 0 && framesSinceBlock <= PARRY_WINDOW;

  if (isParry) {
    attacker.state = 'stagger'; attacker.stateT = 0; attacker.stagger = PARRY_STAGGER;
    attacker.attack = null;
    defender.meter = Math.min(METER_MAX, defender.meter + 22);
    defender.parryFlash = 18;
    match.hitstop = 6; match.shake = 6; match.shakeMag = 5;
    spawnSparks(match, defender.x, defender.y - defender.def.height * 0.6, '#ffd700', 22, 7);
    spawnRing(match, defender.x, defender.y - defender.def.height * 0.6, '#ffd700');
    addFloater(match, defender.x, defender.y - defender.def.height - 52, 'PARRY!', '#ffd700');
    setBanner(match, 'PARRY!', `${defender.def.name} turns the blow aside — strike back!`, 45);
    return;
  }
  if (blocked) {
    const chip = mv.kind === 'super' || mv.kind === 'quake' || mv.kind === 'cleave' ? Math.ceil(mv.dmg / 2) : 0;
    defender.hp = Math.max(0, defender.hp - chip);
    defender.vx = attacker.facing * 2.5;
    defender.meter = Math.min(METER_MAX, defender.meter + mv.dmg * 0.5);
    match.hitstop = 2; match.shake = 3; match.shakeMag = 2;
    spawnSparks(match, defender.x - attacker.facing * defender.def.width / 2, defender.y - defender.def.height * 0.6, '#9fb7ff', 8, 4);
    if (chip > 0) addFloater(match, defender.x, defender.y - defender.def.height - 20, `CHIP ${chip}`, '#9fb7ff');
    checkKo(match, defender, attacker);
    return;
  }
  // Clean hit.
  defender.hp = Math.max(0, defender.hp - mv.dmg);
  defender.state = 'hit'; defender.stateT = 0;
  defender.hitstun = 10 + mv.dmg;
  defender.vx = attacker.facing * mv.push;
  defender.vy = mv.kind === 'quake' || mv.kind === 'cleave' ? -4 : 0;
  defender.flash = 8;
  defender.meter = Math.min(METER_MAX, defender.meter + mv.dmg * 1.3);
  attacker.meter = Math.min(METER_MAX, attacker.meter + mv.dmg * 0.45);
  match.hitstop = mv.hitstop; match.shake = 5 + mv.dmg; match.shakeMag = 3 + mv.dmg * 0.35;
  const hx = defender.x - attacker.facing * defender.def.width / 2;
  const hy = defender.y - defender.def.height * (0.55 + Math.random() * 0.2);
  spawnSparks(match, hx, hy, attacker.def.spark, 12 + mv.dmg, 4 + mv.dmg * 0.3);
  spawnRing(match, hx, hy, attacker.def.spark);
  addFloater(match, defender.x, defender.y - defender.def.height - 24, `-${mv.dmg}`, attacker.def.spark);
  checkKo(match, defender, attacker);
}

function checkKo(match, defender, attacker) {
  if (defender.hp > 0 || match.phase !== 'fight') return;
  defender.ko = true; defender.state = 'ko'; defender.stateT = 0;
  match.phase = 'roundEnd'; match.phaseT = 0;
  match.winner = attacker;
  attacker.roundsWon += 1;
  match.shake = 18; match.shakeMag = 9;
  spawnSparks(match, defender.x, defender.y - 60, attacker.def.spark, 30, 8);
  setBanner(match, 'K.O.!', `${attacker.def.name} takes round ${match.round}`, 110);
  if (attacker.roundsWon >= ROUNDS_TO_WIN) {
    match.matchWinner = attacker;
    setBanner(match, 'K.O.!', `${attacker.def.name} WINS THE MATCH`, 140);
  }
}

function fireProjectile(match, f, mv) {
  const dir = f.facing;
  const count = mv.kind === 'chain' ? 3 : 1;
  for (let i = 0; i < count; i += 1) {
    match.projectiles.push({
      x: f.x + dir * (f.def.width / 2 + 20),
      y: f.y - f.def.height * 0.62,
      vx: dir * (9 + i * 1.5), vy: 0,
      dmg: mv.kind === 'chain' ? 8 : mv.dmg,
      color: f.def.spark, owner: f, life: 150, delay: i * 12,
      radius: mv.kind === 'chain' ? 13 : 11,
    });
  }
  f.attackHasHit = true;
}

function applySuper(match, f, mv) {
  if (mv.kind === 'quake') {
    match.shake = 16; match.shakeMag = 10;
    spawnRing(match, f.x, GROUND_Y, f.def.spark);
    // Shockwave: hits the opponent anywhere on the ground after a beat.
    match.projectiles.push({
      x: f.x, y: GROUND_Y - 12, vx: f.facing * 7, vy: 0,
      dmg: mv.dmg, color: f.def.spark, owner: f, life: 120, delay: 6,
      radius: 26, wave: true,
    });
  } else if (mv.kind === 'flurry') {
    f.dashLeft = 22;
    f.attack = { ...mv, range: 70 };
  } else if (mv.kind === 'cleave') {
    // Wide arc handled by the normal hit check with its big range.
  }
  f.superFlash = 20;
  spawnSparks(match, f.x, f.y - f.def.height * 0.7, f.def.spark, 26, 7);
}

/** One fixed step. `in1`, `in2` are input snapshots {left,right,jump,block,jab,heavy,special,super,pressed:{...}}. */
export function stepMatch(match, in1, in2) {
  match.time += STEP;
  if (match.bannerT > 0) match.bannerT -= 1;
  if (match.lightningT > 0) match.lightningT -= 1;
  if (match.stage.id === 'gantry' && Math.random() < 0.004) {
    match.lightning = 10; match.lightningT = 10;
  }
  if (match.lightning > 0) match.lightning -= 1;

  // Hit-stop freezes the fighters but particles still drift.
  if (match.hitstop > 0) {
    match.hitstop -= 1;
    updateParticles(match);
    return;
  }
  if (match.shake > 0) match.shake -= 1;

  if (match.phase === 'intro') {
    match.phaseT += 1;
    if (match.phaseT >= 80) { match.phase = 'fight'; match.phaseT = 0; setBanner(match, 'FIGHT!', '', 40); }
    updateParticles(match);
    return;
  }
  if (match.phase === 'roundEnd') {
    match.phaseT += 1;
    updateParticles(match);
    updateFloaters(match);
    stepFighterPhysics(match.p1);
    stepFighterPhysics(match.p2);
    if (match.phaseT >= 130) {
      if (match.matchWinner) { match.phase = 'matchEnd'; match.phaseT = 0; }
      else { match.round += 1; resetRound(match); }
    }
    return;
  }
  if (match.phase === 'matchEnd') {
    match.phaseT += 1;
    updateParticles(match);
    return;
  }

  // Fight phase: timer.
  match.timerTick += 1;
  if (match.timerTick >= 60) { match.timerTick = 0; match.timer -= 1; }
  if (match.timer <= 0) {
    match.timer = 0;
    const a = match.p1, b = match.p2;
    if (a.hp === b.hp) { // draw round: nobody scores, replay it
      match.phase = 'roundEnd'; match.phaseT = 0; match.winner = null;
      setBanner(match, 'DRAW', 'The round is replayed', 100);
      a.roundsWon = a.roundsWon; // no change
      // Undo the round-end advance: next round replays the same number.
      match._replay = true;
    } else {
      const winner = a.hp > b.hp ? a : b;
      const loser = winner === a ? b : a;
      loser.ko = true; loser.state = 'ko'; loser.stateT = 0;
      match.phase = 'roundEnd'; match.phaseT = 0;
      match.winner = winner;
      winner.roundsWon += 1;
      setBanner(match, 'TIME UP!', `${winner.def.name} takes round ${match.round}`, 110);
      if (winner.roundsWon >= ROUNDS_TO_WIN) {
        match.matchWinner = winner;
        setBanner(match, 'TIME UP!', `${winner.def.name} WINS THE MATCH`, 140);
      }
    }
    return;
  }

  stepFighter(match, match.p1, in1, match.p2);
  stepFighter(match, match.p2, in2, match.p1);
  stepProjectiles(match);
  updateParticles(match);
  updateFloaters(match);

  // Keep fighters from walking through each other.
  const a = match.p1, b = match.p2;
  const minGap = (a.def.width + b.def.width) / 2 - 6;
  const overlap = minGap - Math.abs(a.x - b.x);
  if (Math.abs(a.y - b.y) < 60 && overlap > 0) {
    const push = overlap / 2;
    const dir = a.x < b.x ? -1 : 1;
    a.x = clamp(a.x + dir * push, ARENA_LEFT, ARENA_RIGHT);
    b.x = clamp(b.x - dir * push, ARENA_LEFT, ARENA_RIGHT);
  }
}

function stepFighter(match, f, input, foe) {
  if (f.flash > 0) f.flash -= 1;
  if (f.parryFlash > 0) f.parryFlash -= 1;
  if (f.superFlash > 0) f.superFlash -= 1;
  f.stateT += 1;

  // Face the opponent while grounded and free.
  if (f.state === 'idle' || f.state === 'walk') {
    f.facing = foe.x >= f.x ? 1 : -1;
  }

  const onGround = f.y >= GROUND_Y;
  const busy = f.state === 'attack' || f.state === 'hit' || f.state === 'stagger' || f.state === 'ko';

  // Block: hold the key; a fresh press starts the parry window.
  const wasBlocking = f.blocking;
  f.blocking = !!input.block && onGround && !busy;
  if (f.blocking && !wasBlocking) f.blockPressedAt = match.time;

  if (f.state === 'hit') {
    if (f.stateT >= f.hitstun) { f.state = 'idle'; f.stateT = 0; }
  } else if (f.state === 'stagger') {
    if (f.stateT >= f.stagger) { f.state = 'idle'; f.stateT = 0; }
  } else if (f.state === 'attack') {
    const mv = f.attack;
    const total = mv.startup + mv.active + mv.recovery;
    if (f.dashLeft > 0) {
      f.x = clamp(f.x + f.facing * (mv.kind === 'flurry' ? 9 : 7), ARENA_LEFT, ARENA_RIGHT);
      f.dashLeft -= 1;
    }
    if (mv.kind === 'bolt' || mv.kind === 'chain') {
      if (f.stateT === mv.startup && !f.attackHasHit) fireProjectile(match, f, mv);
    } else if (mv.kind === 'quake') {
      if (f.stateT === mv.startup && !f.attackHasHit) { applySuper(match, f, mv); f.attackHasHit = true; }
    } else if (f.stateT >= mv.startup && f.stateT < mv.startup + mv.active) {
      if (mv.kind === 'flurry') {
        // Multi-hit dash: can land several times during the active window.
        const gap = (foe.x - f.x) * f.facing;
        if (gap < 90 && gap > -foe.def.width && f.stateT % 4 === 0) {
          foe.hp = Math.max(0, foe.hp - 4);
          foe.meter = Math.min(METER_MAX, foe.meter + 5);
          spawnSparks(match, foe.x, foe.y - foe.def.height * 0.6, f.def.spark, 8, 5);
          foe.flash = 5; match.hitstop = 2; match.shake = 3; match.shakeMag = 3;
          if (foe.hp <= 0) checkKo(match, foe, f);
        }
      } else {
        tryHit(match, f, foe, mv);
      }
    }
    if (f.stateT >= total) { f.state = 'idle'; f.stateT = 0; f.attack = null; }
  } else if (f.state === 'ko') {
    // Down. Nothing to do.
  } else {
    // Free: walk, jump, or start an attack.
    if (onGround) {
      if (input.jump && f.state !== 'jump') {
        f.vy = -f.def.jump; f.y -= 1; f.state = 'jump'; f.stateT = 0;
      } else if (input.left || input.right) {
        const dir = input.left ? -1 : 1;
        f.x = clamp(f.x + dir * f.def.walk, ARENA_LEFT, ARENA_RIGHT);
        f.state = 'walk'; f.walkPhase += 0.35;
      } else {
        f.state = 'idle';
      }
      if (input.pressed.jab) startAttack(f, f.def.moves.jab);
      else if (input.pressed.heavy) startAttack(f, f.def.moves.heavy);
      else if (input.pressed.special) startAttack(f, f.def.moves.special);
      else if (input.pressed.super && f.meter >= METER_MAX) {
        f.meter = 0;
        startAttack(f, f.def.moves.super);
        applySuper(match, f, f.def.moves.super);
      }
    } else {
      // Airborne: allow a jab.
      if (input.pressed.jab && f.state !== 'attack') startAttack(f, f.def.moves.jab);
    }
  }

  stepFighterPhysics(f);
}

function stepFighterPhysics(f) {
  if (f.y < GROUND_Y || f.vy !== 0) {
    f.vy += GRAVITY;
    f.y += f.vy;
    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y; f.vy = 0;
      if (f.state === 'jump') { f.state = 'idle'; f.stateT = 0; }
    }
  }
  if (f.vx !== 0) {
    f.x = clamp(f.x + f.vx, ARENA_LEFT, ARENA_RIGHT);
    f.vx *= 0.82;
    if (Math.abs(f.vx) < 0.3) f.vx = 0;
  }
}

function stepProjectiles(match) {
  for (const pr of match.projectiles) {
    if (pr.delay > 0) { pr.delay -= 1; continue; }
    pr.x += pr.vx;
    pr.life -= 1;
    if (Math.random() < 0.5) {
      match.particles.push({
        id: particleId++, kind: 'spark', x: pr.x, y: pr.y,
        vx: (Math.random() - 0.5) * 2, vy: (Math.random() - 0.5) * 2,
        life: 10, maxLife: 10, color: pr.color, size: 2,
      });
    }
    const foe = pr.owner === match.p1 ? match.p2 : match.p1;
    const dx = Math.abs(pr.x - foe.x);
    const dy = Math.abs(pr.y - (foe.y - foe.def.height / 2));
    if (dx < foe.def.width / 2 + pr.radius && dy < foe.def.height / 2 + pr.radius) {
      pr.life = 0;
      landHit(match, pr.owner, foe, {
        name: pr.wave ? 'Shockwave' : 'Bolt', range: 0, dmg: pr.dmg,
        push: 7, hitstop: 5, kind: pr.wave ? 'quake' : 'bolt',
      });
    }
    if (pr.x < 20 || pr.x > 1260) pr.life = 0;
  }
  match.projectiles = match.projectiles.filter((p) => p.life > 0);
}

function updateParticles(match) {
  for (const p of match.particles) {
    p.x += p.vx; p.y += p.vy;
    if (p.kind === 'spark') p.vy += 0.25;
    if (p.kind === 'ring') p.size += 6;
    p.life -= 1;
  }
  match.particles = match.particles.filter((p) => p.life > 0);
}

function updateFloaters(match) {
  for (const f of match.floaters) { f.y -= 0.8; f.life -= 1; }
  match.floaters = match.floaters.filter((f) => f.life > 0);
}

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}
