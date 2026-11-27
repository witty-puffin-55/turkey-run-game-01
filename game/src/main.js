// Turkey Run — game loop and state machine. One job: wire the modules
// together (input → turkey/world/farmer → render → audio) and own the
// title / play / paused / caught / escaped states. Shot mode renders one
// deterministic frame for screenshots and stops.
import { GROUND_Y, RUN_LENGTH_M, SCORE, STAGES, VIEW_H, VIEW_W } from './config.js';
import { createAudio } from './audio.js';
import { createFarmer } from './farmer.js';
import { createInput } from './input.js';
import {
  drawBackground, drawCaught, drawEntity, drawEscaped, drawFarmer,
  drawHUD, drawPaused, drawTitle, drawTurkey,
} from './render.js';
import { buildShot } from './shots.js';
import { createTurkey } from './turkey.js';
import { createWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || 1);

const audio = createAudio();

function bestScore() {
  try {
    return Number(window.localStorage.getItem('turkey-run-best') || 0);
  } catch {
    return 0;
  }
}
function saveBest(score) {
  try {
    if (score > bestScore()) window.localStorage.setItem('turkey-run-best', String(score));
  } catch { /* storage unavailable: best score is session-only */ }
}

function freshRun() {
  return {
    state: 'title',
    time: 0,
    scoreFloat: 0,
    score: 0,
    combo: 0,
    comboTimer: 0,
    feathers: SCORE.maxFeathers,
    turkey: createTurkey(),
    farmer: createFarmer(),
    world: createWorld(),
    banner: null,
    best: bestScore(),
  };
}

let game = freshRun();

function startRun() {
  const best = game.best;
  game = freshRun();
  game.best = best;
  game.state = 'play';
  audio.unlock();
  audio.stage();
}

function endRun(escaped) {
  game.state = escaped ? 'escaped' : 'caught';
  saveBest(game.score);
  game.best = bestScore();
  if (escaped) audio.win();
  else audio.caught();
}

function applyHit(kind) {
  game.feathers -= 1;
  game.combo = 0;
  game.comboTimer = 0;
  game.farmer.hit();
  game.turkey.invulnerable = 1.5;
  audio.hit();
  if (kind === 'oven') audio.sizzle();
  if (game.feathers <= 0 || game.farmer.caught) endRun(false);
}

function update(dt) {
  game.time += dt;
  if (game.state !== 'play') return;

  const prevStage = game.world.stage;
  const escaped = game.world.update(dt, game.time);
  if (game.world.stage !== prevStage) {
    game.banner = { text: game.world.stage.banner, alpha: 1, t: 0 };
    audio.stage();
  }
  if (game.banner) {
    game.banner.t += dt;
    game.banner.alpha = Math.max(0, 1 - game.banner.t / 2.6);
    if (game.banner.alpha <= 0) game.banner = null;
  }

  game.turkey.update(dt, game.world.screenSpeed);
  game.turkey.setDuck(input.isDuckHeld());

  // Distance score accrues continuously.
  game.scoreFloat += (game.world.screenSpeed * dt) / 50;
  game.score = Math.floor(game.scoreFloat);

  // Combo decays without corn.
  if (game.comboTimer > 0) {
    game.comboTimer -= dt;
    if (game.comboTimer <= 0) game.combo = 0;
  }

  const events = game.world.collide(game.turkey, game.time);
  if (events.corn > 0) {
    game.combo = Math.min(game.combo + events.corn, 8);
    game.comboTimer = 2.5;
    game.scoreFloat += events.corn * SCORE.corn * game.combo;
    game.score = Math.floor(game.scoreFloat);
    audio.corn(game.combo);
  }
  if (events.golden > 0) {
    game.scoreFloat += events.golden * SCORE.goldenCorn;
    game.score = Math.floor(game.scoreFloat);
    audio.golden();
  }
  if (events.pumpkin) {
    game.feathers = Math.min(SCORE.maxFeathers, game.feathers + 1);
    audio.golden();
  }

  let clean = true;
  if (events.hit) {
    applyHit(events.hit);
    clean = false;
  }
  if (game.state === 'play') {
    game.farmer.update(dt, clean);
    if (game.farmer.isDanger && game.farmer.shouting) {
      // Shout once per close approach; the flag resets when the gap recovers.
      audio.shout();
      game.farmer.shouting = false;
    }
  }
  if (escaped) endRun(true);
}

function render() {
  const stage = game.world.stage;
  drawBackground(ctx, stage, game.world.scrolled, game.time);
  for (const e of game.world.entities) {
    const sx = game.world.screenX(e);
    if (sx + e.w < -120 || sx > VIEW_W + 120) continue;
    drawEntity(ctx, e, sx, game.time);
  }
  drawFarmer(ctx, game.farmer, game.turkey, game.time);
  drawTurkey(ctx, game.turkey, game.time);

  if (game.state === 'play' || game.state === 'paused') {
    drawHUD(ctx, {
      score: game.score,
      combo: game.combo,
      feathers: game.feathers,
      distanceM: game.world.distanceM,
      stage,
      stageIndex: game.world.stageIndex,
      farmer: game.farmer,
      muted: audio.isMuted(),
      banner: game.banner,
    });
  }
  if (game.state === 'title') drawTitle(ctx, game.best);
  else if (game.state === 'caught') drawCaught(ctx, game.score, game.world.distanceM);
  else if (game.state === 'escaped') drawEscaped(ctx, game.score);
  else if (game.state === 'paused') drawPaused(ctx);
}

const input = createInput(canvas, {
  onJump() {
    if (game.state === 'title') {
      startRun();
      return;
    }
    if (game.state === 'caught' || game.state === 'escaped') {
      startRun();
      return;
    }
    if (game.state === 'play' && game.turkey.jump()) audio.jump();
  },
  onJumpRelease() {},
  onDuck(on) {
    if (game.state === 'play') game.turkey.setDuck(on);
  },
  onRestart() {
    if (game.state === 'caught' || game.state === 'escaped') startRun();
  },
  onPause() {
    if (game.state === 'play') game.state = 'paused';
    else if (game.state === 'paused') game.state = 'play';
  },
  onMute() {
    audio.toggleMute();
  },
  onStart() {
    if (game.state === 'title') startRun();
  },
});

if (shotName) {
  // Screenshot mode: one deterministic frame, no loop, no audio.
  buildShot(game, shotName, shotSeed);
  render();
  window.__shotReady = true;
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
