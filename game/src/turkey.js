// The turkey: physics, animation state and hitbox. One job: how the
// bird moves and what shape it is right now. Rendering lives in render.js.
import { GROUND_Y, PLAYER } from './config.js';

export function createTurkey() {
  return {
    x: PLAYER.x,
    y: GROUND_Y - PLAYER.height,
    vy: 0,
    grounded: true,
    ducking: false,
    // Invulnerability window after a hit (seconds).
    invulnerable: 0,
    // Run-cycle phase, advanced by distance travelled.
    runPhase: 0,
    // Wing flap / squash for juice.
    squash: 0,
    // Current vertical speed as a fraction, for the renderer.
    fallSpeed: 0,

    get width() {
      return PLAYER.width;
    },
    get height() {
      return this.ducking && this.grounded ? PLAYER.duckHeight : PLAYER.height;
    },

    jump() {
      if (!this.grounded) return false;
      this.vy = PLAYER.jumpVelocity;
      this.grounded = false;
      this.ducking = false;
      this.squash = 1;
      return true;
    },

    setDuck(on) {
      if (this.grounded) this.ducking = on;
    },

    update(dt, speedPx) {
      if (!this.grounded) {
        this.vy = Math.min(this.vy + PLAYER.gravity * dt, PLAYER.maxFall);
        this.y += this.vy * dt;
        if (this.y >= GROUND_Y - this.height) {
          this.y = GROUND_Y - this.height;
          this.vy = 0;
          this.grounded = true;
          this.squash = 1;
        }
      }
      this.fallSpeed = this.vy / PLAYER.maxFall;
      if (this.grounded) {
        this.runPhase += (speedPx * dt) / 34;
      }
      if (this.squash > 0) this.squash = Math.max(0, this.squash - dt * 5);
      if (this.invulnerable > 0) this.invulnerable -= dt;
    },

    // AABB of the bird, for collision checks.
    box() {
      return {
        x: this.x - this.width / 2 + 8,
        y: this.y + 4,
        w: this.width - 16,
        h: this.height - 8,
      };
    },
  };
}
