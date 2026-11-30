// IRON TEMPEST — main: screen flow (title → fighter/stage select → fight →
// match end), the fixed-step loop, the attract-mode demo behind the title,
// and the ?shot= staging hook that freezes a real frame for screenshots.
import { FIGHTERS, STAGES, VIEW_H, VIEW_W } from './config.js';
import { makeMatch, resetRound, stepMatch } from './engine.js';
import { attachKeyboard, attachMouse, consumeClick, makeInput, padSnapshot } from './input.js';
import { autopilot, makeBrain } from './ai.js';
import { drawFighter, drawHUD, drawMatchEnd, drawParticles, drawProjectiles, drawSelect, drawStage, drawTitle } from './render.js';
import { ensureAudio, sfx, startMusic, stopMusic } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');

const input = makeInput();
let screen = 'title';
let match = null;
let demo = null;
let demoBrain1 = makeBrain(0.4);
let demoBrain2 = makeBrain(0.3);
let select = { p1: 0, p2: 1, stage: 0, p1Locked: false, p2Locked: false };
let time = 0;
let lastHitstop = 0;
let lastBanner = '';
let audioStarted = false;

function startDemo() {
  const a = FIGHTERS[Math.floor(Math.random() * FIGHTERS.length)];
  let b = FIGHTERS[Math.floor(Math.random() * FIGHTERS.length)];
  if (b.id === a.id) b = FIGHTERS[(FIGHTERS.indexOf(a) + 1) % FIGHTERS.length];
  demo = makeMatch(a.id, b.id, STAGES[Math.floor(Math.random() * STAGES.length)].id);
  resetRound(demo);
  demoBrain1 = makeBrain(0.4);
  demoBrain2 = makeBrain(0.3);
}

function startFight() {
  const p1 = FIGHTERS[select.p1];
  const p2 = FIGHTERS[select.p2];
  const stage = STAGES[select.stage];
  match = makeMatch(p1.id, p2.id, stage.id);
  resetRound(match);
  screen = 'fight';
  lastBanner = '';
  if (audioStarted) startMusic(stage.id);
}

function unlockAudio() {
  if (audioStarted) return;
  audioStarted = true;
  ensureAudio();
  if (match) startMusic(match.stage.id);
}

attachKeyboard(input, (code) => {
  unlockAudio();
  if (screen === 'title' && (code === 'Enter' || code === 'Space')) {
    screen = 'select';
    sfx.select();
  } else if (screen === 'select') {
    if (code === 'KeyA') { select.p1 = (select.p1 + FIGHTERS.length - 1) % FIGHTERS.length; sfx.select(); }
    if (code === 'KeyD') { select.p1 = (select.p1 + 1) % FIGHTERS.length; sfx.select(); }
    if (code === 'KeyF') { select.p1Locked = true; sfx.select(); }
    if (code === 'ArrowLeft') { select.p2 = (select.p2 + FIGHTERS.length - 1) % FIGHTERS.length; sfx.select(); }
    if (code === 'ArrowRight') { select.p2 = (select.p2 + 1) % FIGHTERS.length; sfx.select(); }
    if (code === 'Numpad1') { select.p2Locked = true; sfx.select(); }
    if (code === 'Digit1') { select.stage = 0; sfx.select(); }
    if (code === 'Digit2') { select.stage = 1; sfx.select(); }
    if (code === 'Enter' && select.p1Locked && select.p2Locked) startFight();
  } else if (screen === 'fight' && match && match.phase === 'matchEnd' && code === 'Enter') {
    rematch();
  }
});
attachMouse(input, canvas);

function rematch() {
  if (!match) return;
  match.p1.roundsWon = 0; match.p2.roundsWon = 0;
  match.round = 1;
  match.p1.meter = 0; match.p2.meter = 0;
  resetRound(match);
  screen = 'fight';
}

function handleClicks() {
  if (!consumeClick(input)) return;
  unlockAudio();
  const { x, y } = input.mouse;
  if (screen === 'title') { screen = 'select'; sfx.select(); return; }
  if (screen === 'select') {
    FIGHTERS.forEach((f, i) => {
      const cx = 40 + i * 310;
      if (x > cx && x < cx + 270 && y > 130 && y < 460) { select.p1 = i; select.p1Locked = true; sfx.select(); }
    });
    STAGES.forEach((s, i) => {
      const sx = 290 + i * 380;
      if (x > sx && x < sx + 340 && y > 540 && y < 650) { select.stage = i; sfx.select(); }
    });
    return;
  }
  if (screen === 'fight' && match && match.phase === 'matchEnd') rematch();
}

function playFightSounds() {
  if (!match || !audioStarted) return;
  if (match.hitstop > 0 && lastHitstop === 0) {
    if (match.banner === 'PARRY!' && lastBanner !== 'PARRY!') sfx.parry();
    else sfx.hit(8);
  }
  if (match.banner !== lastBanner) {
    if (match.banner === 'FIGHT!') sfx.bell();
    if (match.banner.startsWith('K.O.')) sfx.ko();
    if (match.banner.startsWith('ROUND')) sfx.bell();
  }
  lastHitstop = match.hitstop;
  lastBanner = match.banner;
}

function step(dt) {
  time += dt;
  handleClicks();
  if (screen === 'title') {
    if (!demo) startDemo();
    if (demo.phase === 'matchEnd' && demo.phaseT > 60) startDemo();
    if (demo.phase === 'fight' || demo.phase === 'intro' || demo.phase === 'roundEnd') {
      stepMatch(demo, autopilot(demo, demo.p1, demo.p2, demoBrain1), autopilot(demo, demo.p2, demo.p1, demoBrain2));
    }
  } else if (screen === 'fight' && match) {
    stepMatch(match, padSnapshot(input.p1), padSnapshot(input.p2));
    playFightSounds();
    if (match.phase === 'matchEnd') screen = 'fight'; // match-end is drawn over the fight
  }
}

function draw() {
  ctx.save();
  const shakeX = match && match.shake > 0 ? (Math.random() - 0.5) * match.shakeMag : 0;
  const shakeY = match && match.shake > 0 ? (Math.random() - 0.5) * match.shakeMag : 0;
  ctx.translate(shakeX, shakeY);
  if (screen === 'title') {
    drawTitle(ctx, time, demo);
  } else if (screen === 'select') {
    drawSelect(ctx, select, input.mouse);
  } else if (screen === 'fight' && match) {
    drawStage(ctx, match, time);
    drawProjectiles(ctx, match);
    drawFighter(ctx, match.p1, time);
    drawFighter(ctx, match.p2, time);
    drawParticles(ctx, match);
    drawHUD(ctx, match);
    if (match.phase === 'matchEnd') drawMatchEnd(ctx, match, time);
  }
  ctx.restore();
}

// Screenshot mode: stage one real frame, draw it once, stop. The browser's
// --screenshot captures exactly this frame.
if (shotName) {
  const staged = stageShot(shotName);
  screen = staged.screen;
  match = staged.match;
  select = staged.select || select;
  time = 3.7;
  draw();
} else {
  startDemo();
  let last = performance.now();
  let acc = 0;
  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    let n = 0;
    while (acc >= 1 / 60 && n < 5) {
      step(1 / 60);
      acc -= 1 / 60;
      n += 1;
    }
    draw();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
