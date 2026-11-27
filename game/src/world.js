// The world: level generation, obstacles, collectibles and collisions.
// One job: what is in the turkey's path and what happens when it touches
// it. Rendering lives in render.js; tuning lives in config.js.
import {
  GROUND_Y, PLAYER, PX_PER_M, RUN_LENGTH_M, SPAWN, SPEED, STAGES, VIEW_W,
} from './config.js';
import { makeRng, pick, range } from './random.js';

// Obstacle shapes: {w, h, y (top, relative to ground), duck (must duck),
// kind}.
function obstacleSpec(kind) {
  switch (kind) {
    case 'fence': return { w: 46, h: 74, yOff: 0, duck: false };
    case 'haybale': return { w: 96, h: 92, yOff: 0, duck: false };
    case 'branch': return { w: 70, h: 46, yOff: 60, duck: true };
    case 'oven': return { w: 140, h: 118, yOff: 0, duck: false, hot: true };
    case 'knife': return { w: 34, h: 150, yOff: 0, duck: false, swing: true };
    case 'puddle': return { w: 150, h: 14, yOff: 0, duck: false, slow: true };
    default: return { w: 50, h: 70, yOff: 0, duck: false };
  }
}

export function stageFor(distanceM) {
  for (const s of STAGES) if (distanceM < s.to) return s;
  return STAGES[STAGES.length - 1];
}

export function createWorld(seed) {
  const rng = seed === undefined ? Math.random : makeRng(seed);
  return {
    rng,
    scrolled: 0, // px travelled
    speed: SPEED.start,
    entities: [], // {kind, x (world px), y, w, h, taken, phase, ...}
    nextSpawnX: VIEW_W + 400,
    slowed: false,
    stage: STAGES[0],
    stageIndex: 0,

    get distanceM() {
      return this.scrolled / PX_PER_M;
    },

    get screenSpeed() {
      return this.slowed ? this.speed * 0.62 : this.speed;
    },

    spawnGroup() {
      const stage = this.stage;
      const x = this.nextSpawnX;
      const kind = pick(this.rng, stage.hazards);
      const spec = obstacleSpec(kind);
      const ent = {
        kind,
        x,
        y: GROUND_Y - spec.h - spec.yOff,
        w: spec.w,
        h: spec.h,
        yOff: spec.yOff,
        duck: spec.duck,
        hot: !!spec.hot,
        slow: !!spec.slow,
        swing: !!spec.swing,
        phase: this.rng() * Math.PI * 2,
        taken: false,
        passed: false,
      };
      this.entities.push(ent);

      // Corn: an arc over jumpable hazards, a line on the ground otherwise.
      if (this.rng() < SPAWN.cornArcChance) {
        const golden = this.rng() < SPAWN.goldenChance;
        const n = 5;
        for (let i = 0; i < n; i++) {
          const cx = x + 10 + i * 26;
          const arcY = spec.duck || kind === 'puddle'
            ? GROUND_Y - 46
            : GROUND_Y - 150 - Math.sin((i / (n - 1)) * Math.PI) * 90;
          this.entities.push({
            kind: golden && i === 2 ? 'golden' : 'corn',
            x: cx, y: arcY, w: 26, h: 26, taken: false,
          });
        }
      }
      // A pumpkin slice occasionally restores a feather.
      if (this.rng() < SPAWN.pumpkinChance) {
        this.entities.push({
          kind: 'pumpkin', x: x + 220, y: GROUND_Y - 52, w: 44, h: 44, taken: false,
        });
      }

      const gap = range(this.rng, SPAWN.minGapPx, SPAWN.maxGapPx)
        * (1 + this.speed / 1400);
      this.nextSpawnX = x + spec.w + gap;
    },

    update(dt, time) {
      const stage = stageFor(this.distanceM);
      if (stage !== this.stage) {
        this.stage = stage;
        this.stageIndex = STAGES.indexOf(stage);
      }
      this.speed = Math.min(SPEED.max, SPEED.start + time * SPEED.rampPerSecond);
      this.scrolled += this.screenSpeed * dt;

      // Spawn ahead of the right edge.
      while (this.nextSpawnX < this.scrolled + VIEW_W + 500) this.spawnGroup();
      // Drop what fell behind.
      this.entities = this.entities.filter((e) => e.x + e.w > this.scrolled - 300);

      return this.distanceM >= RUN_LENGTH_M;
    },

    // Screen x of a world entity.
    screenX(entity) {
      return PLAYER.x + (entity.x - this.scrolled);
    },

    // Knife blades swing like a pendulum from a branch above: near
    // vertical they block the path (duck under, or time the swing);
    // swung aside the path is clear.
    knifeBox(entity, time) {
      const angle = Math.sin(time * 2.4 + entity.phase) * 0.96; // ±55°
      if (Math.abs(angle) > 0.44) return null;
      return {
        x: entity.x,
        y: GROUND_Y - 190,
        w: entity.w,
        h: 150,
        angle,
      };
    },

    // Check the turkey against everything. Returns event flags.
    collide(turkey, time) {
      const box = turkey.box();
      const events = { hit: null, corn: 0, golden: 0, pumpkin: false };
      this.slowed = false;
      for (const e of this.entities) {
        if (e.taken) continue;
        const sx = this.screenX(e);
        if (sx > VIEW_W + 100 || sx + e.w < -100) continue;
        if (e.kind === 'corn' || e.kind === 'golden' || e.kind === 'pumpkin') {
          const cx = sx + e.w / 2;
          const cy = e.y + e.h / 2;
          if (cx > box.x && cx < box.x + box.w && cy > box.y && cy < box.y + box.h) {
            e.taken = true;
            if (e.kind === 'corn') events.corn += 1;
            else if (e.kind === 'golden') events.golden += 1;
            else events.pumpkin = true;
          }
          continue;
        }
        let eb;
        if (e.swing) {
          const kb = this.knifeBox(e, time);
          if (!kb) continue; // blade swung aside: path clear
          eb = { x: PLAYER.x + (kb.x - this.scrolled), y: kb.y, w: kb.w, h: kb.h };
        } else {
          eb = { x: sx, y: e.y, w: e.w, h: e.h };
        }
        if (e.slow) {
          if (this.overlaps(box, eb)) this.slowed = true;
          continue;
        }
        if (turkey.invulnerable > 0) continue;
        if (this.overlaps(box, eb)) {
          events.hit = e.kind;
          e.taken = true; // one hit per obstacle, even after invulnerability ends
          break;
        }
      }
      return events;
    },

    overlaps(a, b) {
      return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    },
  };
}
