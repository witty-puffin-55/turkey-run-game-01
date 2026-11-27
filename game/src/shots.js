// Screenshot states: deterministic frozen frames for the entry's
// screenshots. One job: given a shot name, pose the game (score, stage,
// farmer gap, hand-placed obstacles) so a single render shows the game
// at its best. These are real renders of the game's own code — the shot
// only chooses the state, the renderer draws it.
import { GROUND_Y, PX_PER_M, STAGES } from './config.js';

function obstacle(kind, worldX, spec) {
  const shapes = {
    fence: { w: 46, h: 74, yOff: 0 },
    haybale: { w: 96, h: 92, yOff: 0 },
    branch: { w: 70, h: 46, yOff: 60 },
    oven: { w: 140, h: 118, yOff: 0 },
    knife: { w: 34, h: 150, yOff: 0 },
    puddle: { w: 150, h: 14, yOff: 0 },
  };
  const s = shapes[kind];
  return {
    kind, x: worldX, y: GROUND_Y - s.h - s.yOff, w: s.w, h: s.h,
    yOff: s.yOff, duck: kind === 'branch', hot: kind === 'oven',
    slow: kind === 'puddle', swing: kind === 'knife',
    phase: spec && spec.phase !== undefined ? spec.phase : 0,
    taken: false,
  };
}

function cornAt(worldX, y, golden) {
  return { kind: golden ? 'golden' : 'corn', x: worldX, y, w: 26, h: 26, taken: false };
}

export function buildShot(game, name, seed) {
  const world = game.world;
  const S = (m) => m * PX_PER_M; // metres → world px
  world.entities = [];

  if (name === 'start') {
    game.state = 'title';
    world.scrolled = S(12);
    world.stage = STAGES[0];
    world.stageIndex = 0;
    world.entities.push(obstacle('fence', S(12) + 620, {}));
    world.entities.push(obstacle('haybale', S(12) + 900, {}));
    for (let i = 0; i < 4; i++) {
      world.entities.push(cornAt(S(12) + 700 + i * 26, GROUND_Y - 46, false));
    }
    game.turkey.y = GROUND_Y - game.turkey.height;
    game.turkey.grounded = true;
    game.turkey.runPhase = 1.2;
    return;
  }

  if (name === 'play') {
    game.state = 'play';
    game.scoreFloat = 1230;
    game.score = 1230;
    game.combo = 3;
    game.comboTimer = 2.0;
    game.feathers = 3;
    world.scrolled = S(742);
    world.stage = STAGES[1];
    world.stageIndex = 1;
    world.entities.push(obstacle('haybale', S(742) + 150, {}));
    world.entities.push(obstacle('fence', S(742) + 380, {}));
    for (let i = 0; i < 5; i++) {
      const arc = Math.sin((i / 4) * Math.PI) * 90;
      world.entities.push(cornAt(S(742) + 390 + i * 26, GROUND_Y - 150 - arc, i === 2));
    }
    world.entities.push(obstacle('knife', S(742) + 800, { phase: 1.1 }));
    // Turkey mid-jump over the fence, farmer just visible at the left edge.
    game.turkey.y = GROUND_Y - game.turkey.height - 96;
    game.turkey.grounded = false;
    game.turkey.vy = -260;
    game.turkey.runPhase = 2.5;
    game.farmer.gapM = 8.5;
    game.banner = { text: STAGES[1].banner, alpha: 1, t: 0 };
    return;
  }

  if (name === 'danger') {
    game.state = 'play';
    game.scoreFloat = 2480;
    game.score = 2480;
    game.combo = 0;
    game.feathers = 1;
    // +130 px scroll nudges the background trees off the ducking turkey.
    world.scrolled = S(1340) + 130;
    world.stage = STAGES[2];
    world.stageIndex = 2;
    world.entities.push(obstacle('knife', S(1340) + 300, { phase: 0 }));
    world.entities.push(obstacle('oven', S(1340) + 560, {}));
    world.entities.push(obstacle('puddle', S(1340) + 900, {}));
    for (let i = 0; i < 4; i++) {
      world.entities.push(cornAt(S(1340) + 1000 + i * 26, GROUND_Y - 46, false));
    }
    // Turkey ducking under the swinging knife, farmer closing in.
    game.turkey.y = GROUND_Y - game.turkey.height;
    game.turkey.grounded = true;
    game.turkey.ducking = true;
    game.turkey.runPhase = 4.1;
    game.farmer.gapM = 3.2;
    game.farmer.lunge = 0.4;
    game.farmer.shouting = true;
    game.banner = { text: STAGES[2].banner, alpha: 1, t: 0 };
    return;
  }

  if (name === 'end') {
    game.state = 'escaped';
    game.scoreFloat = 3120;
    game.score = 3120;
    game.feathers = 2;
    world.scrolled = S(1800);
    world.stage = STAGES[2];
    world.stageIndex = 2;
    world.entities.push(obstacle('fence', S(1800) + 700, {}));
    for (let i = 0; i < 4; i++) {
      world.entities.push(cornAt(S(1800) + 780 + i * 26, GROUND_Y - 46, i === 2));
    }
    game.turkey.y = GROUND_Y - game.turkey.height;
    game.turkey.grounded = true;
    game.turkey.runPhase = 0.6;
    return;
  }

  // Unknown shot name: fall back to the title screen.
  game.state = 'title';
}
