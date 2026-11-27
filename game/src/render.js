// Rendering: every pixel the game draws. One job: turn game state into
// a readable picture — background parallax, the turkey, the farmer,
// obstacles, HUD and screens. No logic, no input, no audio.
import { GROUND_Y, VIEW_H, VIEW_W } from './config.js';

// Deterministic decor hash: stable pseudo-random from a tile index.
function hash(n) {
  let x = (n * 2654435761) >>> 0;
  x ^= x >>> 13;
  x = Math.imul(x, 0x5bd1e995);
  x ^= x >>> 15;
  return (x >>> 0) / 4294967296;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBackground(ctx, stage, scrolled, time) {
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, stage.skyTop);
  sky.addColorStop(1, stage.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y);

  // Sun with a slow pulse.
  const pulse = 1 + Math.sin(time * 0.8) * 0.02;
  ctx.fillStyle = stage.sun;
  ctx.beginPath();
  ctx.arc(1080, 110, 52 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.arc(1080, 110, 66 * pulse, 0, Math.PI * 2);
  ctx.fill();

  // Clouds (parallax 0.15).
  ctx.fillStyle = 'rgba(255,250,240,0.85)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 340 - scrolled * 0.15) % (VIEW_W + 400) + VIEW_W + 400) % (VIEW_W + 400) - 200;
    const cy = 60 + hash(i) * 120;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 45, cy + 6, 50, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far hills (parallax 0.35).
  ctx.fillStyle = stage.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW_W; x += 40) {
    const wx = x + scrolled * 0.35;
    ctx.lineTo(x, GROUND_Y - 90 - Math.sin(wx * 0.004) * 46 - Math.sin(wx * 0.013) * 18);
  }
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Near hills + trees / barn silhouettes (parallax 0.6).
  ctx.fillStyle = stage.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW_W; x += 40) {
    const wx = x + scrolled * 0.6;
    ctx.lineTo(x, GROUND_Y - 34 - Math.sin(wx * 0.006 + 2) * 26);
  }
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Trees and the occasional barn, placed by tile hash so they are stable.
  for (let i = 0; i < 12; i++) {
    const tile = Math.floor((scrolled * 0.6) / 260) + i;
    const tx = tile * 260 - scrolled * 0.6;
    if (tx < -160 || tx > VIEW_W + 160) continue;
    const baseY = GROUND_Y - 30 - Math.sin((tx + scrolled * 0.6) * 0.006 + 2) * 26;
    if (hash(tile) < 0.22) {
      // Barn silhouette.
      ctx.fillStyle = '#7a3b26';
      ctx.fillRect(tx, baseY - 86, 120, 86);
      ctx.beginPath();
      ctx.moveTo(tx - 8, baseY - 86);
      ctx.lineTo(tx + 60, baseY - 128);
      ctx.lineTo(tx + 128, baseY - 86);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f6d9a8';
      ctx.fillRect(tx + 44, baseY - 44, 32, 44);
    } else {
      // Autumn tree.
      ctx.fillStyle = '#6e452c';
      ctx.fillRect(tx + 14, baseY - 64, 10, 64);
      ctx.fillStyle = hash(tile + 50) < 0.5 ? '#c96a2e' : '#d99a2b';
      ctx.beginPath();
      ctx.arc(tx + 19, baseY - 84, 34, 0, Math.PI * 2);
      ctx.arc(tx - 6, baseY - 64, 24, 0, Math.PI * 2);
      ctx.arc(tx + 44, baseY - 64, 24, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Ground.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = stage.grass;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 10);
  // Dirt speckles + fallen leaves, stable per tile.
  for (let i = 0; i < 40; i++) {
    const tile = Math.floor(scrolled / 90) + i;
    const lx = tile * 90 - scrolled;
    if (lx < -20 || lx > VIEW_W + 20) continue;
    ctx.fillStyle = hash(tile) < 0.5 ? 'rgba(0,0,0,0.18)' : stage.accent;
    ctx.beginPath();
    ctx.ellipse(lx + hash(tile + 7) * 60, GROUND_Y + 18 + hash(tile + 3) * 84, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawTurkey(ctx, turkey, time) {
  const { x, y } = turkey;
  const w = turkey.width;
  const h = turkey.height;
  const ducking = turkey.ducking && turkey.grounded;
  const squashY = 1 - turkey.squash * 0.12;
  const squashX = 1 + turkey.squash * 0.1;
  // Blink while invulnerable.
  if (turkey.invulnerable > 0 && Math.floor(time * 14) % 2 === 0) {
    ctx.globalAlpha = 0.35;
  }
  ctx.save();
  ctx.translate(x, y + h);
  ctx.scale(squashX, squashY);
  ctx.translate(0, -h);

  const legSwing = turkey.grounded ? Math.sin(turkey.runPhase) * 14 : 8;
  const airTilt = turkey.grounded ? 0 : Math.max(-0.18, Math.min(0.22, turkey.fallSpeed * 0.35));
  ctx.rotate(airTilt);

  if (ducking) {
    // Crouched: low body, tail flat, head tucked.
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(0, -18, 34, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a06a33';
    ctx.beginPath();
    ctx.ellipse(26, -22, 12, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e2703a';
    ctx.beginPath();
    ctx.moveTo(36, -26);
    ctx.lineTo(48, -22);
    ctx.lineTo(36, -18);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(28, -26, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(29, -26, 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#c94f2e';
    ctx.beginPath();
    ctx.ellipse(32, -16, 4, 6, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Tail fan.
    for (let i = -2; i <= 2; i++) {
      ctx.save();
      ctx.translate(-26, -34);
      ctx.rotate(i * 0.42 + Math.sin(time * 3 + i) * 0.03);
      ctx.fillStyle = i % 2 === 0 ? '#7a4a22' : '#5e3a1a';
      ctx.beginPath();
      ctx.ellipse(0, -26, 9, 30, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8a06a';
      ctx.beginPath();
      ctx.ellipse(0, -46, 5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Legs (two-step run cycle).
    ctx.strokeStyle = '#e8a06a';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -14);
    ctx.lineTo(-6 + legSwing, 0);
    ctx.moveTo(8, -14);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();
    // Body.
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(0, -34, 30, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a06a33';
    ctx.beginPath();
    ctx.ellipse(4, -30, 20, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing.
    ctx.fillStyle = '#6e452c';
    ctx.beginPath();
    ctx.ellipse(-4, -32, 18, 12, -0.4 + (turkey.grounded ? Math.sin(turkey.runPhase) * 0.08 : -0.5), 0, Math.PI * 2);
    ctx.fill();
    // Neck + head.
    ctx.fillStyle = '#c94f2e';
    ctx.beginPath();
    ctx.ellipse(24, -62, 8, 16, 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8b48a';
    ctx.beginPath();
    ctx.arc(30, -76, 11, 0, Math.PI * 2);
    ctx.fill();
    // Beak, wattle, eye.
    ctx.fillStyle = '#e2703a';
    ctx.beginPath();
    ctx.moveTo(38, -78);
    ctx.lineTo(52, -74);
    ctx.lineTo(38, -70);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.ellipse(34, -66, 4, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(32, -80, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#222';
    ctx.beginPath();
    ctx.arc(33, -80, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}

export function drawFarmer(ctx, farmer, turkey, time) {
  if (!farmer.isClose) return;
  const x = farmer.screenX(turkey.x);
  const y = GROUND_Y;
  const bob = Math.abs(Math.sin(time * 9)) * 6;
  const lunge = farmer.lunge > 0 ? farmer.lunge * 40 : 0;
  ctx.save();
  ctx.translate(x + lunge, y - bob);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, bob, 46, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs mid-stride.
  ctx.strokeStyle = '#3a3a5e';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  const stride = Math.sin(time * 9) * 18;
  ctx.beginPath();
  ctx.moveTo(-8, -52);
  ctx.lineTo(-8 + stride, 0);
  ctx.moveTo(10, -52);
  ctx.lineTo(10 - stride, 0);
  ctx.stroke();
  // Overalls + shirt.
  ctx.fillStyle = '#c94f2e';
  ctx.beginPath();
  ctx.moveTo(-24, -96);
  ctx.lineTo(24, -96);
  ctx.lineTo(18, -52);
  ctx.lineTo(-18, -52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3a5a8c';
  ctx.fillRect(-20, -96, 40, 34);
  ctx.fillStyle = '#f6d9a8';
  ctx.fillRect(-20, -78, 40, 6);
  // Reaching arms.
  ctx.strokeStyle = '#e8b48a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(14, -88);
  ctx.lineTo(44 + lunge * 0.5, -72);
  ctx.moveTo(14, -80);
  ctx.lineTo(40 + lunge * 0.5, -58);
  ctx.stroke();
  // Head + hat.
  ctx.fillStyle = '#e8b48a';
  ctx.beginPath();
  ctx.arc(0, -112, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5e3a1a';
  ctx.fillRect(-17, -128, 34, 8);
  ctx.fillRect(-11, -146, 22, 20);
  // Angry eyes + moustache.
  ctx.fillStyle = '#222';
  ctx.fillRect(-10, -116, 7, 3);
  ctx.fillRect(3, -116, 7, 3);
  ctx.fillStyle = '#5e3a1a';
  ctx.fillRect(-9, -104, 18, 4);
  // Pitchfork in the trailing hand.
  ctx.strokeStyle = '#8a6a3a';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-30, -60);
  ctx.lineTo(-44, -140);
  ctx.stroke();
  ctx.strokeStyle = '#d9d9d9';
  ctx.lineWidth = 3;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(-44 + i * 7, -140);
    ctx.lineTo(-44 + i * 7, -158);
    ctx.stroke();
  }
  ctx.restore();

  if (farmer.isDanger) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    roundRect(ctx, VIEW_W / 2 - 250, 118, 500, 44, 10);
    ctx.fill();
    ctx.fillStyle = '#ff6b5e';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    const blink = 0.7 + Math.sin(time * 8) * 0.3;
    ctx.globalAlpha = blink;
    ctx.fillText("HE'S RIGHT BEHIND YOU!", VIEW_W / 2, 150);
    ctx.restore();
  }
}

export function drawEntity(ctx, e, sx, time) {
  ctx.save();
  switch (e.kind) {
    case 'fence': {
      ctx.fillStyle = '#7a4a22';
      ctx.fillRect(sx, e.y + 26, e.w, 10);
      ctx.fillRect(sx, e.y + 52, e.w, 10);
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(sx + 4, e.y, 8, e.h);
      ctx.fillRect(sx + e.w - 12, e.y, 8, e.h);
      break;
    }
    case 'haybale': {
      ctx.fillStyle = '#d99a2b';
      ctx.beginPath();
      ctx.arc(sx + e.w / 2, e.y + e.h / 2, e.h / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b07a1e';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(sx + e.w / 2, e.y + e.h / 2, e.h / 2 - 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(sx + e.w / 2, e.y + e.h / 2, e.h / 2 - 18, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'branch': {
      ctx.fillStyle = '#5e3a1a';
      ctx.fillRect(sx, e.y, e.w, 14);
      ctx.fillStyle = '#c96a2e';
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.ellipse(sx + 8 + i * 14, e.y + 26, 10, 12, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#8a5a2b';
      ctx.beginPath();
      ctx.moveTo(sx + e.w / 2 - 6, e.y);
      ctx.lineTo(sx + e.w / 2 + 6, e.y);
      ctx.lineTo(sx + e.w / 2 + 3, e.y - 26);
      ctx.lineTo(sx + e.w / 2 - 3, e.y - 26);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'oven': {
      // Body.
      ctx.fillStyle = '#4a4a52';
      roundRect(ctx, sx, e.y, e.w, e.h, 8);
      ctx.fill();
      ctx.fillStyle = '#2e2e36';
      roundRect(ctx, sx + 14, e.y + 16, e.w - 28, 56, 6);
      ctx.fill();
      // Fire glow in the door.
      const flicker = 0.7 + Math.sin(time * 11 + sx) * 0.3;
      ctx.fillStyle = `rgba(255,${Math.floor(90 + flicker * 60)},20,${0.75 * flicker + 0.25})`;
      roundRect(ctx, sx + 20, e.y + 22, e.w - 40, 44, 4);
      ctx.fill();
      // Chimney + smoke.
      ctx.fillStyle = '#3a3a42';
      ctx.fillRect(sx + e.w - 34, e.y - 34, 22, 34);
      ctx.fillStyle = 'rgba(230,230,230,0.7)';
      for (let i = 0; i < 3; i++) {
        const sy = e.y - 44 - i * 18 - ((time * 22 + i * 30) % 18);
        ctx.beginPath();
        ctx.arc(sx + e.w - 23 + Math.sin(time * 2 + i) * 6, sy, 9 - i * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Danger sign.
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HOT!', sx + e.w / 2, e.y + e.h - 12);
      break;
    }
    case 'knife': {
      // Rope + pivot.
      const angle = Math.sin(time * 2.4 + e.phase) * 0.96;
      const px = sx + e.w / 2;
      const py = GROUND_Y - 190;
      ctx.strokeStyle = '#8a6a3a';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, py);
      ctx.stroke();
      // Blade, rotated around the pivot.
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angle);
      ctx.fillStyle = '#d9d9d9';
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.lineTo(9, 0);
      ctx.lineTo(4, 128);
      ctx.lineTo(0, 150);
      ctx.lineTo(-4, 128);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#8a5a2b';
      roundRect(ctx, -7, -24, 14, 26, 4);
      ctx.fill();
      // Glint.
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillRect(-4, 20, 3, 90);
      ctx.restore();
      break;
    }
    case 'puddle': {
      ctx.fillStyle = 'rgba(90,140,200,0.75)';
      ctx.beginPath();
      ctx.ellipse(sx + e.w / 2, e.y + e.h / 2, e.w / 2, e.h / 2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.ellipse(sx + e.w / 2 - 20, e.y + e.h / 2 - 2, 22, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'corn':
    case 'golden': {
      const gold = e.kind === 'golden';
      ctx.fillStyle = gold ? '#ffd166' : '#f6c453';
      ctx.beginPath();
      ctx.ellipse(sx + 13, e.y + 13, 11, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = gold ? '#fff3b0' : '#ffe9a8';
      for (let r = 0; r < 3; r++) {
        ctx.beginPath();
        ctx.arc(sx + 7 + r * 6, e.y + 7 + (r % 2) * 10, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#7fae4c';
      ctx.beginPath();
      ctx.moveTo(sx + 13, e.y + 1);
      ctx.lineTo(sx + 20, e.y - 7);
      ctx.lineTo(sx + 13, e.y - 3);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'pumpkin': {
      ctx.fillStyle = '#e2703a';
      ctx.beginPath();
      ctx.ellipse(sx + 22, e.y + 24, 22, 19, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b85a26';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(sx + 22, e.y + 24, 12, 19, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#5e8c3a';
      ctx.fillRect(sx + 19, e.y - 2, 6, 8);
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

export function drawHUD(ctx, game) {
  const { score, combo, feathers, distanceM, stage, stageIndex, farmer, muted, banner } = game;
  ctx.save();
  ctx.textAlign = 'left';
  // Score.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, 18, 16, 280, 64, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(String(score).padStart(5, '0'), 34, 50);
  ctx.font = 'bold 15px sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('SCORE', 34, 70);
  if (combo > 1) {
    ctx.fillStyle = '#ff5d3a';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`COMBO x${combo}`, 185, 50);
  }
  // Stage + progress bar (centre top).
  const stageProgress = Math.min(1, (distanceM - stage.from) / (stage.to - stage.from));
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, VIEW_W / 2 - 220, 16, 440, 64, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${stage.name}  ·  ${Math.floor(distanceM)} m / 1800 m`, VIEW_W / 2, 42);
  ctx.fillStyle = 'rgba(255,255,255,0.3)';
  roundRect(ctx, VIEW_W / 2 - 200, 54, 400, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#7fae4c';
  roundRect(ctx, VIEW_W / 2 - 200, 54, 400 * stageProgress, 12, 6);
  ctx.fill();
  // Feathers (lives) top right, on a dark pill so they read against the sky.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, VIEW_W - 235, 16, 145, 40, 8);
  ctx.fill();
  for (let i = 0; i < 3; i++) {
    const fx = VIEW_W - 215 + i * 40;
    const fy = 40;
    ctx.save();
    ctx.translate(fx, fy);
    if (i >= feathers) ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#e2703a';
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 16, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f6d9a8';
    ctx.beginPath();
    ctx.ellipse(0, -6, 4, 7, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  // Mute corner.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, VIEW_W - 78, 16, 66, 40, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(muted ? 'MUTE' : 'SOUND', VIEW_W - 45, 41);
  // Farmer gap meter (bottom left).
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  roundRect(ctx, 18, VIEW_H - 58, 330, 40, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('FARMER', 30, VIEW_H - 32);
  const gapT = farmer.gapM / 18;
  ctx.fillStyle = farmer.isDanger ? '#c0392b' : '#7fae4c';
  roundRect(ctx, 110, VIEW_H - 46, 180 * gapT, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(`${farmer.gapM.toFixed(1)} m`, 300, VIEW_H - 32);
  // Stage banner.
  if (banner) {
    ctx.globalAlpha = Math.min(1, banner.alpha);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(banner.text, VIEW_W / 2, 210);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function overlay(ctx, title, lines, accent, footer) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,12,8,0.52)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText(title, VIEW_W / 2, 250);
  ctx.fillStyle = '#fff';
  ctx.font = '24px sans-serif';
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 310 + i * 38));
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(footer, VIEW_W / 2, 310 + lines.length * 38 + 40);
  ctx.restore();
}

export function drawTitle(ctx, best) {
  overlay(
    ctx,
    'TURKEY RUN',
    [
      'Thanksgiving is coming — and YOU are the main course.',
      'Outrun the farmer, dodge the oven and the carving knife,',
      'grab the corn and reach the forest gate. 1800 m to freedom.',
      '',
      'SPACE / CLICK — jump      ↓ / S — duck      P — pause      M — mute',
    ],
    '#ffd166',
    best > 0 ? `BEST SCORE ${best}  ·  PRESS SPACE TO RUN` : 'PRESS SPACE TO RUN',
  );
}

export function drawCaught(ctx, score, distanceM) {
  overlay(
    ctx,
    'CAUGHT!',
    [
      'The farmer got you. Thanksgiving dinner is served…',
      `You ran ${Math.floor(distanceM)} m and scored ${score}.`,
    ],
    '#ff5d3a',
    'PRESS R TO RUN AGAIN',
  );
}

export function drawEscaped(ctx, score) {
  overlay(
    ctx,
    'ESCAPED!',
    [
      'You made it to the forest — no Thanksgiving dinner this year!',
      `Final score: ${score}. The turkey lives to gobble another day.`,
    ],
    '#7fae4c',
    'PRESS R TO RUN AGAIN',
  );
}

export function drawPaused(ctx) {
  overlay(ctx, 'PAUSED', ['Take a breath. The farmer waits for no turkey.'], '#fff', 'PRESS P TO RESUME');
}
