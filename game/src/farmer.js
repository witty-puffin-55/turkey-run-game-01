// The farmer: the chase. One job: the gap model — how far behind the
// farmer is, and when he catches the turkey. The renderer draws him
// from the gap (visible only when close).
import { FARMER } from './config.js';

export function createFarmer() {
  return {
    gapM: FARMER.startGapM,
    // Lunge animation timer when he nearly grabs the turkey.
    lunge: 0,
    // True while he is shouting (warning banner timing).
    shouting: false,

    hit() {
      this.gapM = Math.max(0, this.gapM - FARMER.hitCostM);
      this.lunge = 0.6;
      this.shouting = true;
    },

    update(dt, runningClean) {
      if (this.lunge > 0) this.lunge -= dt;
      if (runningClean && this.gapM < FARMER.startGapM) {
        this.gapM = Math.min(FARMER.startGapM, this.gapM + FARMER.recoverMps * dt);
      }
      if (this.gapM > FARMER.warnGapM + 2) this.shouting = false;
    },

    get caught() {
      return this.gapM <= 0;
    },

    get isClose() {
      return this.gapM <= FARMER.visibleGapM;
    },

    get isDanger() {
      return this.gapM <= FARMER.warnGapM;
    },

    // Screen x of the farmer, from the gap: 18 m = off-screen left,
    // 0 m = on top of the turkey.
    screenX(turkeyX) {
      const t = 1 - this.gapM / FARMER.visibleGapM;
      return turkeyX - 170 - (1 - t) * 260 + this.lunge * 60;
    },
  };
}
