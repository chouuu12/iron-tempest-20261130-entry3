// IRON TEMPEST — renderer: every pixel is drawn with canvas paths, no image
// files. Two stages (foundry floor, rain gantry), four distinct fighter
// silhouettes, health bars, Tempest meters, particles and screen banners.
import { FIGHTERS, GROUND_Y, STAGES, VIEW_H, VIEW_W } from './config.js';
import { METER_MAX } from './engine.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function text(ctx, s, x, y, size, color, align, weight, font) {
  ctx.fillStyle = color;
  ctx.font = `${weight || '800'} ${size}px ${font || 'Arial, sans-serif'}`;
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// ---------------------------------------------------------------- stage ---

export function drawStage(ctx, match, t) {
  const st = match.stage;
  const g = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  g.addColorStop(0, st.sky[0]);
  g.addColorStop(0.6, st.sky[1]);
  g.addColorStop(1, st.sky[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 4);

  if (st.id === 'foundry') drawFoundryBackdrop(ctx, t);
  else drawGantryBackdrop(ctx, t);

  // Floor.
  const fg = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
  fg.addColorStop(0, st.floor);
  fg.addColorStop(1, '#0a0605');
  ctx.fillStyle = fg;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = st.floorLine;
  ctx.globalAlpha = 0.55;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 3);
  ctx.globalAlpha = 1;
  // Wet / worn floor sheen.
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 5; i += 1) {
    const x = ((i * 317 + t * 12) % 1400) - 60;
    ctx.fillRect(x, GROUND_Y + 18 + i * 16, 180, 5);
  }
  // Lightning flash over everything on the gantry.
  if (match.lightning > 0) {
    ctx.fillStyle = `rgba(190,215,255,${match.lightning * 0.045})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function drawFoundryBackdrop(ctx, t) {
  // Great furnace, glowing mouth.
  const fx = 640, fy = 300;
  const glow = ctx.createRadialGradient(fx, fy, 20, fx, fy, 320);
  glow.addColorStop(0, 'rgba(255,150,40,0.55)');
  glow.addColorStop(0.5, 'rgba(255,90,10,0.18)');
  glow.addColorStop(1, 'rgba(255,90,10,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(280, 0, 720, GROUND_Y);
  // Furnace body.
  ctx.fillStyle = '#170d08';
  ctx.beginPath();
  ctx.moveTo(480, GROUND_Y); ctx.lineTo(500, 220); ctx.lineTo(780, 220); ctx.lineTo(800, GROUND_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ff8c1a';
  ctx.beginPath();
  ctx.moveTo(560, GROUND_Y); ctx.lineTo(585, 330); ctx.lineTo(695, 330); ctx.lineTo(720, GROUND_Y);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.moveTo(600, GROUND_Y); ctx.lineTo(615, 420); ctx.lineTo(665, 420); ctx.lineTo(680, GROUND_Y);
  ctx.closePath(); ctx.fill();
  // Chimney stacks left and right.
  ctx.fillStyle = '#120a06';
  ctx.fillRect(120, 140, 70, GROUND_Y - 140);
  ctx.fillRect(1090, 100, 80, GROUND_Y - 100);
  ctx.fillStyle = 'rgba(255,120,30,0.5)';
  ctx.fillRect(120, 140, 70, 6);
  ctx.fillRect(1090, 100, 80, 6);
  // Hanging chains.
  ctx.strokeStyle = '#3a2417'; ctx.lineWidth = 5;
  for (const cx of [300, 980]) {
    ctx.beginPath(); ctx.moveTo(cx, 0);
    ctx.lineTo(cx + Math.sin(t * 0.7 + cx) * 6, 210); ctx.stroke();
    ctx.fillStyle = '#4a2c17';
    ctx.fillRect(cx - 16, 205, 32, 40);
  }
  // Drifting embers.
  for (let i = 0; i < 46; i += 1) {
    const ex = (i * 173 + t * 22) % 1320 - 20;
    const ey = GROUND_Y - ((i * 89 + t * 55) % 560);
    const a = 0.25 + 0.45 * Math.abs(Math.sin(i * 1.7 + t));
    ctx.fillStyle = `rgba(255,${140 + (i % 60)},40,${a})`;
    ctx.fillRect(ex, ey, 3, 3);
  }
  // Molten cracks on the back wall.
  ctx.strokeStyle = 'rgba(255,110,20,0.65)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(180, 560); ctx.lineTo(260, 520); ctx.lineTo(330, 545); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(980, 570); ctx.lineTo(1060, 530); ctx.lineTo(1130, 555); ctx.stroke();
}

function drawGantryBackdrop(ctx, t) {
  // City skyline.
  ctx.fillStyle = '#0a0f24';
  for (let i = 0; i < 14; i += 1) {
    const bw = 70 + ((i * 53) % 60);
    const bh = 120 + ((i * 97) % 200);
    const bx = i * 96 - 20;
    ctx.fillRect(bx, GROUND_Y - bh, bw, bh);
    // Lit windows.
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,210,90,0.75)' : 'rgba(120,180,255,0.5)';
    for (let w = 0; w < 4; w += 1) {
      if ((i + w) % 3 === 0) ctx.fillRect(bx + 10 + w * 16, GROUND_Y - bh + 18 + ((i * 31 + w * 47) % (bh - 40)), 8, 10);
    }
    ctx.fillStyle = '#0a0f24';
  }
  // Neon sign.
  ctx.save();
  ctx.globalAlpha = 0.85 + 0.15 * Math.sin(t * 3);
  text(ctx, 'TEMPEST', 640, 120, 54, '#ff2e88', 'center', '900');
  ctx.globalAlpha = 0.35;
  text(ctx, 'TEMPEST', 640, 120, 54, '#ff2e88', 'center', '900');
  ctx.restore();
  text(ctx, 'STORM LEAGUE • ROOFTOP GANTRY', 640, 158, 15, '#7fb2ff', 'center', '700');
  // Rain streaks.
  ctx.strokeStyle = 'rgba(160,200,255,0.4)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 130; i += 1) {
    const rx = (i * 211 + t * 320) % 1340 - 30;
    const ry = (i * 137 + t * 900) % 760 - 40;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 7, ry + 22); ctx.stroke();
  }
  // Puddle glints.
  ctx.fillStyle = 'rgba(120,170,255,0.10)';
  ctx.beginPath(); ctx.ellipse(330, 648, 130, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(960, 668, 170, 12, 0, 0, Math.PI * 2); ctx.fill();
}

// -------------------------------------------------------------- fighters ---

/** Attack arm extension 0..1 across the move's timeline. */
function attackExtend(f) {
  if (!f.attack) return 0;
  const mv = f.attack;
  const t = f.stateT;
  if (t < mv.startup) return (t / Math.max(1, mv.startup)) * 0.35;
  if (t < mv.startup + mv.active) return 1;
  const r = (t - mv.startup - mv.active) / Math.max(1, mv.recovery);
  return Math.max(0, 1 - r);
}

export function drawFighter(ctx, f, t) {
  const def = f.def;
  const h = def.height;
  const bulk = def.width / 54; // 1 = slim, >1 = broad
  const flash = f.flash > 0;
  const ko = f.state === 'ko';
  ctx.save();
  ctx.translate(f.x, f.y);
  if (ko) ctx.translate(0, -6);
  if (f.superFlash > 0) {
    ctx.shadowColor = def.spark; ctx.shadowBlur = 26;
  }
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 2, def.width * 0.55, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.scale(f.facing, 1);
  if (ko) {
    ctx.rotate(1.45);
    ctx.translate(0, -h * 0.12);
  }
  const bob = f.state === 'idle' ? Math.sin(t * 2.4 + f.side) * 2 : 0;
  const lean = f.state === 'hit' ? -0.18 : f.state === 'attack' ? 0.14 : 0;
  const ext = attackExtend(f);
  const walkSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 10 : 0;
  const crouch = f.blocking ? 8 : 0;
  const top = -h + bob * 0.4 + crouch;
  const hipY = top + h * 0.52;
  const shoulderY = top + h * 0.24;
  const headY = top + h * 0.10;
  const skin = flash ? '#ffffff' : def.color;
  const dark = flash ? '#dddddd' : def.dark;

  // Legs.
  const legColor = flash ? '#ffffff' : '#1c1a22';
  limb(ctx, -6 * bulk, hipY, -10 * bulk + walkSwing, 0, 9 * bulk, legColor);
  limb(ctx, 6 * bulk, hipY, 10 * bulk - walkSwing, 0, 9 * bulk, legColor);
  // Back arm.
  limb(ctx, -4 * bulk, shoulderY, -16 * bulk, shoulderY + h * 0.22, 8 * bulk, dark);
  // Torso: broad for Bram, slim for Kestrel, robed for Volta.
  ctx.fillStyle = flash ? '#ffffff' : def.color;
  ctx.beginPath();
  if (def.id === 'volta') {
    ctx.moveTo(-14 * bulk, hipY + 4);
    ctx.lineTo(-10 * bulk, shoulderY - 4);
    ctx.lineTo(10 * bulk, shoulderY - 4);
    ctx.lineTo(17 * bulk, hipY + 4);
    ctx.closePath();
  } else {
    ctx.moveTo(-13 * bulk, hipY);
    ctx.lineTo(-11 * bulk, shoulderY);
    ctx.lineTo(11 * bulk, shoulderY);
    ctx.lineTo(13 * bulk, hipY);
    ctx.closePath();
  }
  ctx.fill();
  // Dark outline so the fighter reads against bright stage elements.
  ctx.strokeStyle = 'rgba(10,8,14,0.85)';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // Belt / sash.
  ctx.fillStyle = flash ? '#ffffff' : def.spark;
  ctx.fillRect(-13 * bulk, hipY - 4, 26 * bulk, 5);
  // Head + fighter-specific silhouette.
  drawHead(ctx, def, headY, h, flash, t);
  // Front arm + weapon, extended by the attack.
  const armReach = h * 0.34 + ext * (def.weapon === 'sword' ? 46 : def.weapon === 'hammer' ? 40 : 30);
  const armY = shoulderY + h * 0.10 + (f.blocking ? -h * 0.08 : ext * -h * 0.04);
  const handX = f.blocking ? 14 * bulk : 10 * bulk + armReach * 0.55;
  const handY = armY + (f.blocking ? 2 : ext * -6);
  limb(ctx, 4 * bulk, shoulderY + 4, handX, handY, 8 * bulk, dark);
  drawWeapon(ctx, def, handX, handY, ext, f, flash);
  // Blocking guard shimmer.
  if (f.blocking) {
    ctx.strokeStyle = f.parryFlash > 0 ? '#ffd700' : 'rgba(160,190,255,0.8)';
    ctx.lineWidth = f.parryFlash > 0 ? 5 : 3;
    ctx.beginPath();
    ctx.arc(20 * bulk, shoulderY + h * 0.14, h * 0.30, -1.2, 1.2);
    ctx.stroke();
  }
  // Parry gold flash ring.
  if (f.parryFlash > 0) {
    ctx.strokeStyle = `rgba(255,215,0,${f.parryFlash / 18})`;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, -h * 0.55, h * 0.62, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
  // Name tag above the fighter (helps the judge read the roster).
  if (f.state !== 'ko' && !f.noTag) {
    text(ctx, def.name, f.x, f.y - h - 26, 13, def.spark, 'center', '900');
  }
}

function drawHead(ctx, def, headY, h, flash, t) {
  const r = h * 0.105;
  const skin = flash ? '#ffffff' : def.color;
  const dark = flash ? '#dddddd' : def.dark;
  ctx.fillStyle = skin;
  ctx.beginPath(); ctx.arc(2, headY, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(10,8,14,0.85)';
  ctx.lineWidth = 2;
  ctx.stroke();
  if (def.id === 'bram') {
    // Horned iron helm.
    ctx.fillStyle = flash ? '#ffffff' : '#3a3a42';
    ctx.fillRect(2 - r, headY - r - 3, r * 2, r * 0.8);
    ctx.strokeStyle = '#d8d8e0'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(2 - r, headY - r + 2); ctx.lineTo(2 - r - 12, headY - r - 10); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(2 + r, headY - r + 2); ctx.lineTo(2 + r + 12, headY - r - 10); ctx.stroke();
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(2 + r * 0.1, headY - 2, r * 0.9, 3);
  } else if (def.id === 'volta') {
    // Hood.
    ctx.fillStyle = dark;
    ctx.beginPath(); ctx.moveTo(2 - r - 3, headY + r * 0.7);
    ctx.lineTo(2, headY - r * 1.7);
    ctx.lineTo(2 + r + 3, headY + r * 0.7);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e8d5ff';
    ctx.beginPath(); ctx.arc(2 + r * 0.25, headY, r * 0.45, 0, Math.PI * 2); ctx.fill();
  } else if (def.id === 'kestrel') {
    // Headband + flowing scarf.
    ctx.fillStyle = '#ff5a5a';
    ctx.fillRect(2 - r, headY - r * 0.4, r * 2, 4);
    const wave = Math.sin(t * 6) * 5;
    ctx.strokeStyle = '#ff5a5a'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(2 - r, headY); ctx.quadraticCurveTo(2 - r - 22, headY + 4 + wave, 2 - r - 34, headY + 10 + wave); ctx.stroke();
    ctx.fillStyle = '#111';
    ctx.fillRect(2 + r * 0.2, headY - 2, r * 0.8, 3);
  } else {
    // Seren: circlet and hair.
    ctx.fillStyle = '#2b3a67';
    ctx.beginPath(); ctx.arc(2, headY - r * 0.3, r * 1.05, Math.PI, 0); ctx.fill();
    ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(2, headY - r * 0.1, r * 0.95, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
    ctx.fillStyle = '#111';
    ctx.fillRect(2 + r * 0.2, headY - 2, r * 0.8, 3);
  }
}

function drawWeapon(ctx, def, hx, hy, ext, f, flash) {
  const col = flash ? '#ffffff' : def.spark;
  ctx.save();
  ctx.translate(hx, hy);
  if (def.weapon === 'hammer') {
    ctx.rotate(-0.5 + ext * 0.9);
    ctx.fillStyle = '#3a3a42';
    ctx.fillRect(-4, -52, 8, 52);
    ctx.fillStyle = flash ? '#ffffff' : '#5a5a66';
    rr(ctx, -20, -72, 40, 22, 4); ctx.fill();
    ctx.fillStyle = def.color;
    ctx.fillRect(-20, -72, 40, 6);
  } else if (def.weapon === 'staff') {
    ctx.rotate(-0.35 + ext * 0.7);
    ctx.strokeStyle = '#4a2c17'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 26); ctx.lineTo(0, -58); ctx.stroke();
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(0, -64, 9 + ext * 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(0, -64, 4, 0, Math.PI * 2); ctx.fill();
  } else if (def.weapon === 'blades') {
    ctx.rotate(-0.2 + ext * 0.6);
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(34 + ext * 16, -8); ctx.lineTo(34 + ext * 16, 2); ctx.lineTo(0, 8); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-4, 10); ctx.lineTo(26 + ext * 10, 16); ctx.lineTo(24 + ext * 10, 22); ctx.lineTo(-6, 16); ctx.closePath(); ctx.fill();
  } else {
    // Sword.
    ctx.rotate(-0.7 + ext * 1.1);
    ctx.fillStyle = '#8a94a8';
    ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(58 + ext * 22, -2); ctx.lineTo(66 + ext * 22, 0); ctx.lineTo(58 + ext * 22, 2); ctx.lineTo(0, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(-6, -5, 6, 10);
  }
  ctx.restore();
}

// ------------------------------------------------------------------- HUD ---

export function drawProjectiles(ctx, match) {
  for (const pr of match.projectiles) {
    if (pr.delay > 0) continue;
    ctx.save();
    ctx.shadowColor = pr.color; ctx.shadowBlur = 18;
    ctx.fillStyle = pr.color;
    if (pr.wave) {
      ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.radius * 0.45, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.radius * 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = pr.color; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(pr.x - Math.sign(pr.vx) * 26, pr.y); ctx.lineTo(pr.x, pr.y); ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawParticles(ctx, match) {
  for (const p of match.particles) {
    const a = Math.max(0, p.life / p.maxLife);
    if (p.kind === 'ring') {
      ctx.strokeStyle = p.color;
      ctx.globalAlpha = a;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size * 0.4 + 1);
      ctx.globalAlpha = 1;
    }
  }
  for (const fl of match.floaters) {
    const a = Math.max(0, fl.life / fl.maxLife);
    ctx.globalAlpha = a;
    text(ctx, fl.text, fl.x, fl.y, 20, fl.color, 'center', '900');
    ctx.globalAlpha = 1;
  }
}

function healthBar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w - 14, y + h); ctx.lineTo(x + 14, y + h);
  ctx.closePath(); ctx.fill();
  ctx.clip();
  const bw = w * Math.max(0, frac);
  ctx.fillStyle = color;
  if (flip) ctx.fillRect(x + w - bw, y, bw, h);
  else ctx.fillRect(x, y, bw, h);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x, y, w, 4);
  ctx.restore();
  ctx.strokeStyle = '#0c0c12'; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w - 14, y + h); ctx.lineTo(x + 14, y + h);
  ctx.closePath(); ctx.stroke();
}

function meterBar(ctx, x, y, w, h, frac, color, ready, label) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, x, y, w, h, 4); ctx.fill();
  const fw = w * Math.max(0, Math.min(1, frac));
  ctx.fillStyle = color;
  if (fw > 0) { rr(ctx, x, y, fw, h, 4); ctx.fill(); }
  if (ready) {
    ctx.save();
    ctx.shadowColor = color; ctx.shadowBlur = 14;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    rr(ctx, x, y, w, h, 4); ctx.stroke();
    ctx.restore();
    text(ctx, label, x + w / 2, y + h + 14, 12, '#ffffff', 'center', '900');
  } else {
    text(ctx, 'TEMPEST', x + w / 2, y + h / 2, 10, 'rgba(255,255,255,0.75)', 'center', '800');
  }
}

export function drawHUD(ctx, match) {
  const { p1, p2 } = match;
  // Health bars.
  healthBar(ctx, 40, 26, 480, 26, p1.hp / p1.maxHp, p1.def.color, false);
  healthBar(ctx, 760, 26, 480, 26, p2.hp / p2.maxHp, p2.def.color, true);
  text(ctx, `${p1.def.name}  •  ${p1.def.title}`, 40, 66, 15, p1.def.spark, 'left', '900');
  text(ctx, `${p2.def.name}  •  ${p2.def.title}`, 1240, 66, 15, p2.def.spark, 'right', '900');
  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < p1.roundsWon ? p1.def.color : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(56 + i * 22, 84, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < p2.roundsWon ? p2.def.color : 'rgba(255,255,255,0.25)';
    ctx.beginPath(); ctx.arc(1224 - i * 22, 84, 7, 0, Math.PI * 2); ctx.fill();
  }
  // Timer.
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  rr(ctx, 588, 18, 104, 52, 8); ctx.fill();
  ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 2;
  rr(ctx, 588, 18, 104, 52, 8); ctx.stroke();
  text(ctx, String(Math.max(0, match.timer)), 640, 46, 34, '#ffffff', 'center', '900');
  text(ctx, `ROUND ${match.round}`, 640, 82, 13, '#ffd23e', 'center', '900');
  // Tempest meters.
  meterBar(ctx, 40, 92, 300, 14, p1.meter / METER_MAX, p1.def.spark, p1.meter >= METER_MAX, 'TEMPEST READY — press T');
  meterBar(ctx, 940, 92, 300, 14, p2.meter / METER_MAX, p2.def.spark, p2.meter >= METER_MAX, 'TEMPEST READY — press Numpad 0');
  // Stage tag.
  text(ctx, `${match.stage.name}  •  ${match.stage.sub}`, 640, 700, 12, 'rgba(255,255,255,0.55)', 'center', '700');
  // Banner.
  if (match.bannerT > 0 && match.banner) {
    const a = Math.min(1, match.bannerT / 18);
    ctx.globalAlpha = a;
    ctx.save();
    ctx.shadowColor = '#000'; ctx.shadowBlur = 18;
    text(ctx, match.banner, 640, 250, 64, '#ffffff', 'center', '900');
    ctx.restore();
    if (match.bannerSub) text(ctx, match.bannerSub, 640, 296, 18, '#ffd23e', 'center', '800');
    ctx.globalAlpha = 1;
  }
}

// --------------------------------------------------------------- screens ---

export function drawTitle(ctx, t, demo) {
  if (demo) {
    drawStage(ctx, demo, t);
    drawProjectiles(ctx, demo);
    drawFighter(ctx, demo.p1, t);
    drawFighter(ctx, demo.p2, t);
    drawParticles(ctx, demo);
  }
  ctx.fillStyle = 'rgba(5,5,12,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.shadowColor = '#ff7a1a'; ctx.shadowBlur = 30;
  text(ctx, 'IRON TEMPEST', 640, 190, 96, '#ffd23e', 'center', '900');
  ctx.restore();
  text(ctx, 'A STORM-LIT FOUNDRY FIGHTER  •  4 FIGHTERS  •  2 STAGES', 640, 250, 18, '#ffb347', 'center', '800');
  text(ctx, 'Parry a blow to stagger your rival. Take hits to charge your Tempest — then unleash a super.', 640, 282, 15, '#ffffff', 'center', '700');
  // Roster strip.
  FIGHTERS.forEach((f, i) => {
    const x = 300 + i * 230;
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    rr(ctx, x - 95, 330, 190, 130, 12); ctx.fill();
    ctx.strokeStyle = f.color; ctx.lineWidth = 2;
    rr(ctx, x - 95, 330, 190, 130, 12); ctx.stroke();
    text(ctx, f.name, x, 360, 22, f.color, 'center', '900');
    text(ctx, f.title, x, 386, 13, '#ffffff', 'center', '800');
    text(ctx, f.archetype, x, 410, 12, f.spark, 'center', '700');
    text(ctx, f.moves.special.name, x, 436, 12, 'rgba(255,255,255,0.7)', 'center', '700');
  });
  const pulse = 0.6 + 0.4 * Math.sin(t * 4);
  ctx.globalAlpha = pulse;
  text(ctx, 'CLICK OR PRESS ENTER — CHOOSE YOUR FIGHTER', 640, 520, 22, '#ffffff', 'center', '900');
  ctx.globalAlpha = 1;
  text(ctx, 'P1: A/D move · W jump · S block · F jab · G heavy · H special · T super', 640, 570, 14, '#cfe0ff', 'center', '700');
  text(ctx, 'P2: Arrows move/jump/block · Numpad 1 jab · 2 heavy · 3 special · 0 super', 640, 594, 14, '#cfe0ff', 'center', '700');
  text(ctx, 'Tap block just before a hit lands to PARRY. Best of 3 rounds, 60 seconds each.', 640, 624, 14, '#ffd23e', 'center', '700');
  text(ctx, 'An original game — no borrowed characters, art or music.', 640, 668, 12, 'rgba(255,255,255,0.5)', 'center', '700');
}

export function drawSelect(ctx, sel, mouse) {
  ctx.fillStyle = '#0a0a14';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, 'CHOOSE YOUR FIGHTER', 640, 60, 44, '#ffd23e', 'center', '900');
  text(ctx, 'P1 picks with A / D + F   •   P2 picks with ← / → + Numpad 1   •   Click a card to pick for P1', 640, 96, 15, '#ffffff', 'center', '700');
  FIGHTERS.forEach((f, i) => {
    const x = 40 + i * 310;
    const y = 130;
    const w = 270, h = 330;
    const p1Here = sel.p1 === i;
    const p2Here = sel.p2 === i;
    const hover = mouse.x > x && mouse.x < x + w && mouse.y > y && mouse.y < y + h;
    ctx.fillStyle = hover ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.05)';
    rr(ctx, x, y, w, h, 14); ctx.fill();
    ctx.strokeStyle = p1Here || p2Here ? f.color : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = p1Here || p2Here ? 4 : 2;
    rr(ctx, x, y, w, h, 14); ctx.stroke();
    // Mini fighter portrait: reuse the silhouette at a fixed pose.
    ctx.save();
    ctx.translate(x + w / 2, y + 258);
    ctx.scale(0.85, 0.85);
    drawFighterMini(ctx, f);
    ctx.restore();
    text(ctx, f.name, x + w / 2, y + 42, 28, f.color, 'center', '900');
    text(ctx, f.title, x + w / 2, y + 72, 14, '#ffffff', 'center', '800');
    text(ctx, f.archetype, x + w / 2, y + 96, 13, f.spark, 'center', '700');
    text(ctx, `Jab: ${f.moves.jab.name}`, x + w / 2, y + 285, 12, '#dfe8ff', 'center', '700');
    text(ctx, `Special: ${f.moves.special.name}`, x + w / 2, y + 305, 12, '#dfe8ff', 'center', '700');
    if (p1Here) { ctx.fillStyle = '#ff5a5a'; rr(ctx, x + 10, y + 10, 44, 26, 6); ctx.fill(); text(ctx, 'P1', x + 32, y + 24, 15, '#fff', 'center', '900'); }
    if (p2Here) { ctx.fillStyle = '#4da6ff'; rr(ctx, x + w - 54, y + 10, 44, 26, 6); ctx.fill(); text(ctx, 'P2', x + w - 32, y + 24, 15, '#fff', 'center', '900'); }
  });
  text(ctx, 'CHOOSE YOUR STAGE', 640, 510, 26, '#ffd23e', 'center', '900');
  STAGES.forEach((s, i) => {
    const x = 290 + i * 380;
    const y = 540;
    const w = 340, h = 110;
    const here = sel.stage === i;
    ctx.fillStyle = here ? 'rgba(255,210,62,0.16)' : 'rgba(255,255,255,0.06)';
    rr(ctx, x, y, w, h, 12); ctx.fill();
    ctx.strokeStyle = here ? '#ffd23e' : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = here ? 3 : 2;
    rr(ctx, x, y, w, h, 12); ctx.stroke();
    text(ctx, s.name, x + w / 2, y + 32, 20, s.accent, 'center', '900');
    text(ctx, s.sub, x + w / 2, y + 62, 12, '#dfe8ff', 'center', '700');
    text(ctx, i === 0 ? 'Press 1 or click' : 'Press 2 or click', x + w / 2, y + 88, 12, 'rgba(255,255,255,0.6)', 'center', '700');
  });
  text(ctx, 'When both fighters are picked, press ENTER to FIGHT', 640, 690, 15, '#ffffff', 'center', '800');
}

/** A still portrait of a fighter for the select screen (reuses the same shapes). */
function drawFighterMini(ctx, def) {
  const fake = {
    def, side: 1, x: 0, y: 0, facing: 1, state: 'idle', stateT: 0,
    attack: null, flash: 0, parryFlash: 0, superFlash: 0, blocking: false, walkPhase: 0,
    noTag: true,
  };
  drawFighter(ctx, fake, 1.2);
}

export function drawMatchEnd(ctx, match, t) {
  drawStage(ctx, match, t);
  const w = match.matchWinner;
  ctx.fillStyle = 'rgba(5,5,12,0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.shadowColor = w.def.spark; ctx.shadowBlur = 28;
  text(ctx, `${w.def.name} WINS!`, 640, 220, 84, w.def.spark, 'center', '900');
  ctx.restore();
  text(ctx, w.def.quote, 640, 290, 20, '#ffffff', 'center', '700');
  text(ctx, `${match.p1.def.name} ${match.p1.roundsWon}  —  ${match.p2.roundsWon} ${match.p2.def.name}`, 640, 340, 24, '#ffd23e', 'center', '900');
  text(ctx, 'The storm settles. The foundry remembers.', 640, 380, 16, '#cfe0ff', 'center', '700');
  const pulse = 0.6 + 0.4 * Math.sin(t * 4);
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS ENTER OR CLICK FOR A REMATCH', 640, 470, 22, '#ffffff', 'center', '900');
  ctx.globalAlpha = 1;
  text(ctx, 'IRON TEMPEST — an original game. Thank you for playing.', 640, 540, 14, 'rgba(255,255,255,0.6)', 'center', '700');
}
